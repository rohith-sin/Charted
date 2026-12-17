import { GetCommand, QueryCommand, TransactWriteCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb'
import type { Schema } from '../../data/resource'
import { DESTINATION_BY_ID } from '../../../shared/catalogue/destinations'
import { ACHIEVEMENT_BY_ID, evaluateAchievements } from '../../../shared/game/achievements'
import {
  FAILED_ATTEMPT_WINDOW_MS,
  MAX_FAILED_ATTEMPTS,
  MAX_STAMPS_PER_DAY,
  verifyPosition,
} from '../../../shared/game/verify'
import { ACHIEVEMENT_XP, NEW_STATE_BONUS_XP, STAMP_XP, levelForXp } from '../../../shared/game/xp'
import type { CheckInResult, CheckInStatus, Stamp } from '../../../shared/types'
import { callerSub, db, isConditionalFailure, modelItem, tables } from '../_shared/db'

type Profile = {
  userId: string
  xp: number
  level: number
  stampCount: number
  stateCount: number
  lastStampLat?: number
  lastStampLng?: number
  lastStampAt?: string
  stampDay?: string
  stampsToday?: number
  failedWindowStart?: string
  failedAttempts?: number
}

/** Calendar day in India (UTC+5:30), for the daily stamp cap. */
const istDay = (ms: number) => new Date(ms + 330 * 60_000).toISOString().slice(0, 10)

export const handler: Schema['checkIn']['functionHandler'] = async (event) => {
  const userId = callerSub(event.identity)
  if (!userId) throw new Error('Unauthorized')

  const input = event.arguments
  const nowMs = Date.now()
  const nowIso = new Date(nowMs).toISOString()

  const result = (status: CheckInStatus, p?: Profile, extra: Partial<CheckInResult> = {}): CheckInResult => {
    const out: CheckInResult = {
      status,
      xpGained: 0,
      totalXp: p?.xp ?? 0,
      level: p?.level ?? 1,
      leveledUp: false,
      unlockedAchievementIds: [],
      ...extra,
    }
    // Structured log for spotting abuse. No coordinates.
    console.log(JSON.stringify({
      evt: 'check_in', status, userId, destinationId: input.destinationId,
      distanceM: out.distanceM ?? null, accuracyM: Math.round(input.accuracyM), xpGained: out.xpGained,
    }))
    return out
  }

  const dest = DESTINATION_BY_ID.get(input.destinationId)
  if (!dest) return result('UNKNOWN_DESTINATION')

  const profile = (await db.send(new GetCommand({
    TableName: tables.profile, Key: { userId }, ConsistentRead: true,
  }))).Item as Profile | undefined
  if (!profile) return result('NO_PROFILE')

  // Too many failed attempts recently, or the daily cap reached.
  const windowStart = profile.failedWindowStart ? Date.parse(profile.failedWindowStart) : 0
  const windowOpen = nowMs - windowStart < FAILED_ATTEMPT_WINDOW_MS
  if (windowOpen && (profile.failedAttempts ?? 0) >= MAX_FAILED_ATTEMPTS) return result('RATE_LIMITED', profile)
  const today = istDay(nowMs)
  const stampsToday = profile.stampDay === today ? (profile.stampsToday ?? 0) : 0
  if (stampsToday >= MAX_STAMPS_PER_DAY) return result('RATE_LIMITED', profile)

  const existing = await db.send(new GetCommand({
    TableName: tables.visit, Key: { userId, destinationId: dest.id }, ProjectionExpression: 'userId',
  }))
  if (existing.Item) return result('ALREADY_COLLECTED', profile)

  const last = profile.lastStampAt && profile.lastStampLat != null && profile.lastStampLng != null
    ? { lat: profile.lastStampLat, lng: profile.lastStampLng, atMs: Date.parse(profile.lastStampAt) }
    : undefined
  const verdict = verifyPosition(dest, input, nowMs, last)

  if (!verdict.ok) {
    await db.send(new UpdateCommand({
      TableName: tables.profile,
      Key: { userId },
      UpdateExpression: 'SET failedWindowStart = :ws, failedAttempts = :n, updatedAt = :now',
      ExpressionAttributeValues: {
        ':ws': windowOpen ? profile.failedWindowStart : nowIso,
        ':n': windowOpen ? (profile.failedAttempts ?? 0) + 1 : 1,
        ':now': nowIso,
      },
    }))
    return result(verdict.status, profile, { distanceM: verdict.distanceM, allowedM: verdict.allowedM })
  }

  // Award: stamp XP, new-state bonus, and any achievements the new stamp completes.
  const [visitsRes, achRes] = await Promise.all([
    db.send(new QueryCommand({
      TableName: tables.visit, KeyConditionExpression: 'userId = :u', ExpressionAttributeValues: { ':u': userId },
      ProjectionExpression: '#d, #s, #c, #r',
      ExpressionAttributeNames: { '#d': 'destinationId', '#s': 'stateCode', '#c': 'category', '#r': 'rarity' },
    })),
    db.send(new QueryCommand({
      TableName: tables.achievement, KeyConditionExpression: 'userId = :u', ExpressionAttributeValues: { ':u': userId },
      ProjectionExpression: 'achievementId',
    })),
  ])
  const stamps = (visitsRes.Items ?? []) as Pick<Stamp, 'destinationId' | 'stateCode' | 'category' | 'rarity'>[]
  const owned = new Set((achRes.Items ?? []).map((i) => i.achievementId as string))
  const newState = !stamps.some((s) => s.stateCode === dest.stateCode)
  const allStamps = [...stamps, { destinationId: dest.id, stateCode: dest.stateCode, category: dest.category, rarity: dest.rarity }]
  const unlocked = evaluateAchievements(allStamps).filter((id) => !owned.has(id))

  const stampXp = STAMP_XP[dest.rarity] + (newState ? NEW_STATE_BONUS_XP : 0)
  const achievementXp = unlocked.reduce((sum, id) => sum + ACHIEVEMENT_XP[ACHIEVEMENT_BY_ID.get(id)!.rarity], 0)
  const totalXp = profile.xp + stampXp + achievementXp
  const level = levelForXp(totalXp)
  const stateCount = new Set(allStamps.map((s) => s.stateCode)).size

  try {
    await db.send(new TransactWriteCommand({
      TransactItems: [
        {
          Put: {
            TableName: tables.visit,
            Item: modelItem('Visit', {
              userId, destinationId: dest.id, stateCode: dest.stateCode, category: dest.category, rarity: dest.rarity,
              visitedAt: nowIso, xpAwarded: stampXp, distanceM: verdict.distanceM,
              accuracyM: Math.round(input.accuracyM), flags: verdict.flags, source: 'GPS',
            }, nowIso),
            ConditionExpression: 'attribute_not_exists(userId)',
          },
        },
        {
          Update: {
            TableName: tables.profile,
            Key: { userId },
            // xp must still be what we read: a concurrent check-in makes this one retry.
            ConditionExpression: 'xp = :oldXp',
            UpdateExpression:
              'SET xp = :xp, #lvl = :lvl, stampCount = stampCount + :one, stateCount = :sc, lastStampLat = :lat, ' +
              'lastStampLng = :lng, lastStampAt = :now, stampDay = :day, stampsToday = :today, updatedAt = :now',
            ExpressionAttributeNames: { '#lvl': 'level' },
            ExpressionAttributeValues: {
              ':oldXp': profile.xp, ':xp': totalXp, ':lvl': level, ':one': 1, ':sc': stateCount,
              ':lat': dest.lat, ':lng': dest.lng, ':now': nowIso, ':day': today, ':today': stampsToday + 1,
            },
          },
        },
        ...unlocked.map((achievementId) => {
          const rarity = ACHIEVEMENT_BY_ID.get(achievementId)!.rarity
          return {
            Put: {
              TableName: tables.achievement,
              Item: modelItem('UserAchievement', {
                userId, achievementId, rarity, unlockedAt: nowIso, xpAwarded: ACHIEVEMENT_XP[rarity],
              }, nowIso),
              ConditionExpression: 'attribute_not_exists(userId)',
            },
          }
        }),
      ],
    }))
  } catch (err) {
    if (isConditionalFailure(err, 0)) return result('ALREADY_COLLECTED', profile)
    if (isConditionalFailure(err)) throw new Error('Another check-in was in progress. Please try again.')
    throw err
  }

  return result('VERIFIED', { ...profile, xp: totalXp, level }, {
    distanceM: verdict.distanceM,
    allowedM: verdict.allowedM,
    xpGained: stampXp + achievementXp,
    leveledUp: level > profile.level,
    unlockedAchievementIds: unlocked,
  })
}
