import { GetCommand, QueryCommand, TransactWriteCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb'
import type { AppSyncResolverEvent } from 'aws-lambda'
import { DESTINATIONS, DESTINATION_BY_ID } from '../../../shared/catalogue/destinations'
import { ACHIEVEMENT_BY_ID, evaluateAchievements } from '../../../shared/game/achievements'
import {
  FAILED_ATTEMPT_WINDOW_MS,
  MAX_FAILED_ATTEMPTS,
  MAX_STAMPS_PER_DAY,
  findDiscoveryTarget,
  verifyPosition,
} from '../../../shared/game/verify'
import { ACHIEVEMENT_XP, NEW_STATE_BONUS_XP, STAMP_XP, levelForXp } from '../../../shared/game/xp'
import type { CheckInResult, CheckInStatus, Destination, GameMap, PositionInput } from '../../../shared/types'
import { callerSub, db, isConditionalFailure, modelItem, tables } from '../_shared/db'
import { buildGameMap, discoveredPlace, type AchievementRow, type VisitRow } from './game-map'

// Owned by Developer 1. Three operations share this function:
// - discover(position): the exploration session's automatic attempt. The server picks the
//   nearest undiscovered place whose radius contains the position, then verifies and awards
//   exactly as checkIn does. The app never needs to know which place it is approaching.
// - checkIn(destinationId, position): the original explicit form, kept for tests and fallback.
// - getMap(): the caller's mysteries, discovered places and badge progress (see game-map.ts).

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

type Choice = { dest: Destination } | { status: 'ALREADY_COLLECTED' | 'NOTHING_NEARBY' }

/** Calendar day in India (UTC+5:30), for the daily stamp cap. */
const istDay = (ms: number) => new Date(ms + 330 * 60_000).toISOString().slice(0, 10)

// Amplify's function resolver puts fieldName at the top level of the event (see profile handler).
type ResolverEvent = AppSyncResolverEvent<Record<string, unknown>> & { fieldName?: string }

export const handler = async (event: ResolverEvent): Promise<CheckInResult | GameMap> => {
  const userId = callerSub(event.identity)
  if (!userId) throw new Error('Unauthorized')
  const args = event.arguments as unknown as PositionInput & { destinationId?: string }
  const position: PositionInput = { lat: args.lat, lng: args.lng, accuracyM: args.accuracyM, positionTimestamp: args.positionTimestamp }

  switch (event.fieldName ?? event.info?.fieldName) {
    case 'getMap':
      return getMap(userId)
    case 'discover':
      return attempt(userId, 'discover', position, (collected) => {
        const t = findDiscoveryTarget(DESTINATIONS, position, collected)
        if (t.kind === 'place') return { dest: t.place }
        return { status: t.kind === 'alreadyCollected' ? 'ALREADY_COLLECTED' : 'NOTHING_NEARBY' }
      })
    case 'checkIn': {
      const dest = DESTINATION_BY_ID.get(String(args.destinationId))
      if (!dest) return log(userId, 'checkIn', baseResult('UNKNOWN_DESTINATION'), position)
      return attempt(userId, 'checkIn', position, (collected) => (collected.has(dest.id) ? { status: 'ALREADY_COLLECTED' } : { dest }))
    }
    default:
      throw new Error('Unknown field')
  }
}

async function getMap(userId: string): Promise<GameMap> {
  const [visits, achievements] = await Promise.all([
    db.send(new QueryCommand({ TableName: tables.visit, KeyConditionExpression: 'userId = :u', ExpressionAttributeValues: { ':u': userId } })),
    db.send(new QueryCommand({ TableName: tables.achievement, KeyConditionExpression: 'userId = :u', ExpressionAttributeValues: { ':u': userId } })),
  ])
  return buildGameMap(DESTINATIONS, (visits.Items ?? []) as VisitRow[], (achievements.Items ?? []) as AchievementRow[])
}

function baseResult(status: CheckInStatus, p?: Pick<Profile, 'xp' | 'level'>, extra: Partial<CheckInResult> = {}): CheckInResult {
  return { status, xpGained: 0, totalXp: p?.xp ?? 0, level: p?.level ?? 1, leveledUp: false, unlockedAchievementIds: [], place: null, ...extra }
}

/** Structured log for spotting abuse. Never coordinates. */
function log(userId: string, op: string, out: CheckInResult, input: PositionInput, destinationId?: string): CheckInResult {
  console.log(JSON.stringify({
    evt: op === 'discover' ? 'discover' : 'check_in', status: out.status, userId, destinationId: destinationId ?? null,
    distanceM: out.distanceM ?? null, accuracyM: Number.isFinite(input.accuracyM) ? Math.round(input.accuracyM) : null, xpGained: out.xpGained,
  }))
  return out
}

async function attempt(
  userId: string,
  op: 'discover' | 'checkIn',
  input: PositionInput,
  choose: (collected: ReadonlySet<string>) => Choice,
): Promise<CheckInResult> {
  const nowMs = Date.now()
  const nowIso = new Date(nowMs).toISOString()
  let chosenId: string | undefined
  const done = (out: CheckInResult) => log(userId, op, out, input, chosenId)

  const profile = (await db.send(new GetCommand({
    TableName: tables.profile, Key: { userId }, ConsistentRead: true,
  }))).Item as Profile | undefined
  if (!profile) return done(baseResult('NO_PROFILE'))

  // Too many failed attempts recently, or the daily cap reached.
  const windowStart = profile.failedWindowStart ? Date.parse(profile.failedWindowStart) : 0
  const windowOpen = nowMs - windowStart < FAILED_ATTEMPT_WINDOW_MS
  if (windowOpen && (profile.failedAttempts ?? 0) >= MAX_FAILED_ATTEMPTS) return done(baseResult('RATE_LIMITED', profile))
  const today = istDay(nowMs)
  const stampsToday = profile.stampDay === today ? (profile.stampsToday ?? 0) : 0
  if (stampsToday >= MAX_STAMPS_PER_DAY) return done(baseResult('RATE_LIMITED', profile))

  const recordFailure = () => db.send(new UpdateCommand({
    TableName: tables.profile,
    Key: { userId },
    UpdateExpression: 'SET failedWindowStart = :ws, failedAttempts = :n, updatedAt = :now',
    ExpressionAttributeValues: {
      ':ws': windowOpen ? profile.failedWindowStart : nowIso,
      ':n': windowOpen ? (profile.failedAttempts ?? 0) + 1 : 1,
      ':now': nowIso,
    },
  }))

  const visitsRes = await db.send(new QueryCommand({
    TableName: tables.visit, KeyConditionExpression: 'userId = :u', ExpressionAttributeValues: { ':u': userId },
    ConsistentRead: true,
    ProjectionExpression: '#d, #s, #c, #r',
    ExpressionAttributeNames: { '#d': 'destinationId', '#s': 'stateCode', '#c': 'category', '#r': 'rarity' },
  }))
  const stamps = (visitsRes.Items ?? []) as Pick<VisitRow, 'destinationId' | 'stateCode' | 'category' | 'rarity'>[]
  const choice = choose(new Set(stamps.map((s) => s.destinationId)))
  if ('status' in choice) {
    if (choice.status === 'NOTHING_NEARBY') await recordFailure()
    return done(baseResult(choice.status, profile))
  }
  const dest = choice.dest
  chosenId = dest.id

  const last = profile.lastStampAt && profile.lastStampLat != null && profile.lastStampLng != null
    ? { lat: profile.lastStampLat, lng: profile.lastStampLng, atMs: Date.parse(profile.lastStampAt) }
    : undefined
  const verdict = verifyPosition(dest, input, nowMs, last)
  if (!verdict.ok) {
    await recordFailure()
    return done(baseResult(verdict.status, profile, { distanceM: verdict.distanceM, allowedM: verdict.allowedM }))
  }

  // Award: stamp XP, new-state bonus, and any achievements the new stamp completes.
  const achRes = await db.send(new QueryCommand({
    TableName: tables.achievement, KeyConditionExpression: 'userId = :u', ExpressionAttributeValues: { ':u': userId },
    ProjectionExpression: 'achievementId',
  }))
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
            // xp must still be what we read: a concurrent attempt makes this one retry.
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
    if (isConditionalFailure(err, 0)) return done(baseResult('ALREADY_COLLECTED', profile))
    if (isConditionalFailure(err)) throw new Error('Another check-in was in progress. Please try again.')
    throw err
  }

  return done(baseResult('VERIFIED', { xp: totalXp, level }, {
    distanceM: verdict.distanceM,
    allowedM: verdict.allowedM,
    xpGained: stampXp + achievementXp,
    leveledUp: level > profile.level,
    unlockedAchievementIds: unlocked,
    place: discoveredPlace(dest, { visitedAt: nowIso, xpAwarded: stampXp, source: 'GPS' }),
  }))
}
