import { GetCommand, QueryCommand, TransactWriteCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb'
import type { AppSyncResolverEvent } from 'aws-lambda'
import { STATE_BY_CODE } from '../../../shared/catalogue/states'
import { ACHIEVEMENT_BY_ID } from '../../../shared/game/achievements'
import { SHOWCASE_MAX, type PublicBadge, type PublicProfile, type PublicStamp, type Rarity } from '../../../shared/types'
import { loadCatalogue } from '../_shared/catalogue'
import { callerSub, db, isConditionalFailure, modelItem, tables } from '../_shared/db'

// Resolves saveProfile and getPublicProfile.

export const HANDLE_RE = /^[a-z0-9_]{3,20}$/
const RESERVED = new Set(['admin', 'charted', 'demo', 'me', 'support', 'settings', 'api', 'null', 'undefined'])

type SaveArgs = {
  handle?: string | null
  displayName: string
  homeState?: string | null
  bio?: string | null
  isPublic: boolean
  /** undefined keeps the stored value; null clears it. */
  avatarBadgeId?: string | null
  /** undefined (or null) keeps the stored value. */
  showcaseIds?: string[] | null
}
type SaveResult = { ok: boolean; error?: string | null }

const RARITY_RANK: Record<Rarity, number> = { LEGENDARY: 5, EPIC: 4, RARE: 3, UNCOMMON: 2, COMMON: 1 }

/**
 * Checks the avatar and showcase picks against the badges this user has unlocked. Returns the
 * cleaned showcase (duplicates removed, order kept) or null when a pick is not allowed.
 */
export function checkBadgeChoice(
  unlocked: ReadonlySet<string>,
  avatarBadgeId: string | null | undefined,
  showcaseIds: readonly string[] | null | undefined,
): { showcase: string[] | undefined } | null {
  if (avatarBadgeId != null && !unlocked.has(avatarBadgeId)) return null
  if (showcaseIds == null) return { showcase: undefined }
  const showcase = [...new Set(showcaseIds)]
  if (showcase.length > SHOWCASE_MAX || showcase.some((id) => !unlocked.has(id))) return null
  return { showcase }
}

/** Unlocked badges with their names, rarest first, newest first within a rarity. */
export function publicBadges(unlocked: readonly { achievementId: string; unlockedAt?: string }[]): PublicBadge[] {
  return unlocked
    .flatMap((u) => {
      const a = ACHIEVEMENT_BY_ID.get(u.achievementId)
      return a ? [{ badge: { id: a.id, name: a.name, rarity: a.rarity }, at: u.unlockedAt ?? '' }] : []
    })
    .sort((x, y) => RARITY_RANK[y.badge.rarity] - RARITY_RANK[x.badge.rarity] || y.at.localeCompare(x.at))
    .map((x) => x.badge)
}

async function unlockedIds(userId: string): Promise<Set<string>> {
  const res = await db.send(new QueryCommand({
    TableName: tables.achievement,
    KeyConditionExpression: 'userId = :u',
    ExpressionAttributeValues: { ':u': userId },
    ProjectionExpression: 'achievementId',
  }))
  return new Set((res.Items ?? []).map((a) => a.achievementId as string))
}

async function saveProfile(userId: string, args: SaveArgs): Promise<SaveResult> {
  const displayName = args.displayName.trim()
  const bio = args.bio?.trim() || null
  const homeState = args.homeState || null
  if (!displayName || displayName.length > 40 || (bio && bio.length > 160) || (homeState && !STATE_BY_CODE.has(homeState))) {
    return { ok: false, error: 'INVALID_INPUT' }
  }

  const nowIso = new Date().toISOString()
  const existing = await db.send(new GetCommand({ TableName: tables.profile, Key: { userId }, ProjectionExpression: 'userId, isDemo', ConsistentRead: true }))
  // The shared demo cannot accept profile edits, including privacy and badge choices.
  if (existing.Item?.isDemo) return { ok: false, error: 'INVALID_INPUT' }
  if (existing.Item) {
    const sets = ['displayName = :n', 'homeState = :h', 'bio = :b', 'isPublic = :p', 'updatedAt = :now']
    const values: Record<string, unknown> = { ':n': displayName, ':h': homeState, ':b': bio, ':p': args.isPublic, ':now': nowIso }
    if (args.avatarBadgeId !== undefined || args.showcaseIds != null) {
      const choice = checkBadgeChoice(await unlockedIds(userId), args.avatarBadgeId, args.showcaseIds)
      if (!choice) return { ok: false, error: 'INVALID_BADGE' }
      if (args.avatarBadgeId !== undefined) {
        sets.push('avatarBadgeId = :av')
        values[':av'] = args.avatarBadgeId
      }
      if (choice.showcase) {
        sets.push('showcaseIds = :sc')
        values[':sc'] = choice.showcase
      }
    }
    // The handle can't change after onboarding: share links depend on it.
    await db.send(new UpdateCommand({
      TableName: tables.profile,
      Key: { userId },
      UpdateExpression: 'SET ' + sets.join(', '),
      ExpressionAttributeValues: values,
    }))
    return { ok: true }
  }

  const handle = (args.handle ?? '').trim().toLowerCase()
  if (!HANDLE_RE.test(handle) || RESERVED.has(handle)) return { ok: false, error: 'INVALID_HANDLE' }

  try {
    await db.send(new TransactWriteCommand({
      TransactItems: [
        {
          Put: {
            TableName: tables.handle,
            Item: modelItem('Handle', { handle, userId }, nowIso),
            ConditionExpression: 'attribute_not_exists(handle)',
          },
        },
        {
          Put: {
            TableName: tables.profile,
            Item: modelItem('UserProfile', {
              userId, handle, displayName, homeState, bio, isPublic: args.isPublic, isDemo: false,
              xp: 0, level: 1, stampCount: 0, stateCount: 0,
            }, nowIso),
            ConditionExpression: 'attribute_not_exists(userId)',
          },
        },
      ],
    }))
  } catch (err) {
    if (isConditionalFailure(err, 0)) return { ok: false, error: 'HANDLE_TAKEN' }
    if (isConditionalFailure(err, 1)) return { ok: true } // created by a concurrent call
    throw err
  }
  return { ok: true }
}

async function getPublicProfile(viewer: string | null, rawHandle: string): Promise<PublicProfile | null> {
  const handle = rawHandle.trim().toLowerCase()
  if (!HANDLE_RE.test(handle)) return null
  const h = await db.send(new GetCommand({ TableName: tables.handle, Key: { handle } }))
  const userId = h.Item?.userId as string | undefined
  if (!userId) return null

  const p = (await db.send(new GetCommand({ TableName: tables.profile, Key: { userId } }))).Item
  if (!p || (!p.isPublic && viewer !== userId)) return null

  const [visits, achievements, catalogue] = await Promise.all([
    db.send(new QueryCommand({ TableName: tables.visit, KeyConditionExpression: 'userId = :u', ExpressionAttributeValues: { ':u': userId } })),
    db.send(new QueryCommand({ TableName: tables.achievement, KeyConditionExpression: 'userId = :u', ExpressionAttributeValues: { ':u': userId } })),
    loadCatalogue(),
  ])

  // Explicit field lists: nothing else (no anti-cheat state, no distances) leaves the server.
  // A place's name is public once this user has discovered it.
  const stamps: PublicStamp[] = (visits.Items ?? []).flatMap((v) => {
    const d = catalogue.destinationById.get(v.destinationId)
    return d ? [{
      destinationId: v.destinationId, stateCode: v.stateCode, category: v.category, rarity: v.rarity,
      visitedAt: v.visitedAt, xpAwarded: v.xpAwarded, source: v.source, name: d.name, locality: d.locality,
    }] : []
  })
  stamps.sort((a, b) => a.visitedAt.localeCompare(b.visitedAt))

  const unlocked = (achievements.Items ?? []) as { achievementId: string; unlockedAt?: string }[]
  const unlockedSet = new Set(unlocked.map((a) => a.achievementId))
  // A stored pick is only shown while it is still an unlocked badge.
  const avatarBadgeId = typeof p.avatarBadgeId === 'string' && unlockedSet.has(p.avatarBadgeId) ? p.avatarBadgeId : null
  const showcaseIds = (Array.isArray(p.showcaseIds) ? (p.showcaseIds as string[]) : []).filter((id) => unlockedSet.has(id))

  return {
    handle: p.handle, displayName: p.displayName, homeState: p.homeState ?? null, bio: p.bio ?? null,
    isDemo: !!p.isDemo, xp: p.xp, level: p.level, stampCount: p.stampCount, stateCount: p.stateCount,
    joinedAt: p.createdAt, stamps, achievementIds: unlocked.map((a) => a.achievementId),
    badges: publicBadges(unlocked), showcaseIds, avatarBadgeId, isOwner: viewer === userId,
  }
}

// Amplify's function resolver puts fieldName at the top level of the event, not under `info`
// as the AppSync types suggest; accept both.
type ResolverEvent = AppSyncResolverEvent<Record<string, unknown>> & { fieldName?: string }

export const handler = async (event: ResolverEvent) => {
  const sub = callerSub(event.identity)
  const fieldName = event.fieldName ?? event.info?.fieldName
  switch (fieldName) {
    case 'saveProfile':
      if (!sub) throw new Error('Unauthorized')
      return saveProfile(sub, event.arguments as unknown as SaveArgs)
    case 'getPublicProfile':
      return getPublicProfile(sub, String(event.arguments.handle ?? ''))
    default:
      throw new Error(`Unknown field ${fieldName}`)
  }
}
