import { generateClient } from 'aws-amplify/data'
import type { Schema } from '../../amplify/data/resource'
import type { Bbox, CheckInInput, CheckInResult, GameMap, PositionInput, PublicProfile, Stamp } from '../../shared/types'

// The only module that talks to the backend. Owned by Developer 1. Screens import these
// functions; they never call generateClient themselves.

const client = generateClient<Schema>()

export class ApiError extends Error {}

function unwrap<T>(res: { data?: T | null; errors?: readonly { message: string }[] }): T {
  if (res.errors?.length) throw new ApiError(res.errors.map((e) => e.message).join('; '))
  if (res.data == null) throw new ApiError('Empty response')
  return res.data
}

export interface MyProfile {
  userId: string
  handle: string
  displayName: string
  homeState: string | null
  bio: string | null
  isPublic: boolean
  isDemo: boolean
  xp: number
  level: number
  stampCount: number
  stateCount: number
  /** An unlocked badge shown instead of initials; null means initials. */
  avatarBadgeId: string | null
  /** Badges pinned to the showcase (at most 3); empty means "rarest first". */
  showcaseIds: string[]
  createdAt: string
}

export interface PlayerData {
  profile: MyProfile | null
  /** Unvisited attractions, discovered places (full details) and badge progress. */
  map: GameMap
  /** The discovered places as stamps, oldest first (same data as map.discovered). */
  stamps: Stamp[]
  /** Unlocked badge ids (same data as map.achievements). */
  achievementIds: string[]
}

const EMPTY_MAP: GameMap = { mysteries: [], discovered: [], achievements: [], revealRadiusM: 0, stateTotals: [], scoped: false }

/**
 * Everything about the signed-in user, in two parallel reads. profile is null before onboarding.
 * Pass a bbox to receive only the "?" markers around it (stateTotals still cover everything).
 */
export async function loadPlayer(userId: string, opts: { bbox?: Bbox } = {}): Promise<PlayerData> {
  const area = opts.bbox ? { west: opts.bbox[0], south: opts.bbox[1], east: opts.bbox[2], north: opts.bbox[3] } : {}
  const [p, m] = await Promise.all([client.models.UserProfile.get({ userId }), client.queries.getMap(area)])
  for (const r of [p, m]) if (r.errors?.length) throw new ApiError(r.errors.map((e) => e.message).join('; '))
  const profile = p.data
    ? {
        userId: p.data.userId, handle: p.data.handle, displayName: p.data.displayName,
        homeState: p.data.homeState ?? null, bio: p.data.bio ?? null, isPublic: p.data.isPublic,
        isDemo: p.data.isDemo, xp: p.data.xp, level: p.data.level, stampCount: p.data.stampCount,
        stateCount: p.data.stateCount, createdAt: p.data.createdAt,
        avatarBadgeId: p.data.avatarBadgeId ?? null,
        showcaseIds: (p.data.showcaseIds ?? []).filter((id): id is string => !!id),
      }
    : null
  const map = (m.data ?? EMPTY_MAP) as GameMap
  const stamps: Stamp[] = map.discovered.map((d) => ({
    destinationId: d.id, stateCode: d.stateCode, category: d.category, rarity: d.rarity,
    visitedAt: d.visitedAt, xpAwarded: d.xpAwarded, source: d.source,
  }))
  return { profile, map, stamps, achievementIds: map.achievements.filter((a) => a.unlocked).map((a) => a.id) }
}

/** Automatic discovery: sends a position only; the server works out which place it is. */
export async function discover(input: PositionInput): Promise<CheckInResult> {
  const { lat, lng, accuracyM, positionTimestamp } = input
  return unwrap(await client.mutations.discover({ lat, lng, accuracyM, positionTimestamp })) as CheckInResult
}

/** Explicit check-in at a known destination. Kept for tests; the app uses discover(). */
export async function checkIn(input: CheckInInput): Promise<CheckInResult> {
  return unwrap(await client.mutations.checkIn(input)) as CheckInResult
}

export type SaveProfileError = 'INVALID_HANDLE' | 'HANDLE_TAKEN' | 'INVALID_INPUT' | 'INVALID_BADGE'

/** First call creates the profile (handle required); later calls update it (handle ignored). */
export async function saveProfile(input: {
  handle?: string
  displayName: string
  homeState?: string | null
  bio?: string | null
  isPublic: boolean
  /** Omit to keep the current avatar; null switches back to initials. */
  avatarBadgeId?: string | null
  /** Omit to keep the current showcase. */
  showcaseIds?: string[]
}): Promise<{ ok: true } | { ok: false; error: SaveProfileError }> {
  const r = unwrap(await client.mutations.saveProfile(input))
  return r.ok ? { ok: true } : { ok: false, error: (r.error ?? 'INVALID_INPUT') as SaveProfileError }
}

/** Works signed out (guest access). Null if the handle doesn't exist or the profile is private. */
export async function getPublicProfile(handle: string, signedIn: boolean): Promise<PublicProfile | null> {
  const res = await client.queries.getPublicProfile({ handle }, { authMode: signedIn ? 'userPool' : 'identityPool' })
  if (res.errors?.length) throw new ApiError(res.errors.map((e) => e.message).join('; '))
  return (res.data ?? null) as PublicProfile | null
}
