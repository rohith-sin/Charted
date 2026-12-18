import { GetCommand, QueryCommand, TransactWriteCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb'
import type { AppSyncResolverEvent } from 'aws-lambda'
import { STATE_BY_CODE } from '../../../shared/catalogue/states'
import type { PublicProfile, PublicStamp } from '../../../shared/types'
import { loadCatalogue } from '../_shared/catalogue'
import { callerSub, db, isConditionalFailure, modelItem, tables } from '../_shared/db'

// Resolves saveProfile and getPublicProfile.

export const HANDLE_RE = /^[a-z0-9_]{3,20}$/
const RESERVED = new Set(['admin', 'charted', 'demo', 'me', 'support', 'settings', 'api', 'null', 'undefined'])

type SaveArgs = { handle?: string | null; displayName: string; homeState?: string | null; bio?: string | null; isPublic: boolean }
type SaveResult = { ok: boolean; error?: string | null }

async function saveProfile(userId: string, args: SaveArgs): Promise<SaveResult> {
  const displayName = args.displayName.trim()
  const bio = args.bio?.trim() || null
  const homeState = args.homeState || null
  if (!displayName || displayName.length > 40 || (bio && bio.length > 160) || (homeState && !STATE_BY_CODE.has(homeState))) {
    return { ok: false, error: 'INVALID_INPUT' }
  }

  const nowIso = new Date().toISOString()
  const existing = await db.send(new GetCommand({ TableName: tables.profile, Key: { userId }, ProjectionExpression: 'userId' }))
  if (existing.Item) {
    // The handle can't change after onboarding: share links depend on it.
    await db.send(new UpdateCommand({
      TableName: tables.profile,
      Key: { userId },
      UpdateExpression: 'SET displayName = :n, homeState = :h, bio = :b, isPublic = :p, updatedAt = :now',
      ExpressionAttributeValues: { ':n': displayName, ':h': homeState, ':b': bio, ':p': args.isPublic, ':now': nowIso },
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

  return {
    handle: p.handle, displayName: p.displayName, homeState: p.homeState ?? null, bio: p.bio ?? null,
    isDemo: !!p.isDemo, xp: p.xp, level: p.level, stampCount: p.stampCount, stateCount: p.stateCount,
    joinedAt: p.createdAt, stamps, achievementIds: (achievements.Items ?? []).map((a) => a.achievementId),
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
