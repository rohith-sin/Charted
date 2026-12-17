import { generateClient } from 'aws-amplify/data'
import type { Schema } from '../../amplify/data/resource'
import type { CheckInInput, CheckInResult, PublicProfile, Stamp } from '../../shared/types'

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
  createdAt: string
}

export interface PlayerData {
  profile: MyProfile | null
  stamps: Stamp[]
  achievementIds: string[]
}

/** Everything about the signed-in user, in three parallel reads. profile is null before onboarding. */
export async function loadPlayer(userId: string): Promise<PlayerData> {
  const [p, v, a] = await Promise.all([
    client.models.UserProfile.get({ userId }),
    client.models.Visit.list({ userId, limit: 1000 }),
    client.models.UserAchievement.list({ userId, limit: 1000 }),
  ])
  for (const r of [p, v, a]) if (r.errors?.length) throw new ApiError(r.errors.map((e) => e.message).join('; '))
  const profile = p.data
    ? {
        userId: p.data.userId, handle: p.data.handle, displayName: p.data.displayName,
        homeState: p.data.homeState ?? null, bio: p.data.bio ?? null, isPublic: p.data.isPublic,
        isDemo: p.data.isDemo, xp: p.data.xp, level: p.data.level, stampCount: p.data.stampCount,
        stateCount: p.data.stateCount, createdAt: p.data.createdAt,
      }
    : null
  const stamps: Stamp[] = v.data
    .map((s) => ({
      destinationId: s.destinationId, stateCode: s.stateCode, category: s.category!, rarity: s.rarity!,
      visitedAt: s.visitedAt, xpAwarded: s.xpAwarded, source: s.source!,
    }))
    .sort((x, y) => x.visitedAt.localeCompare(y.visitedAt))
  return { profile, stamps, achievementIds: a.data.map((x) => x.achievementId) }
}

export async function checkIn(input: CheckInInput): Promise<CheckInResult> {
  return unwrap(await client.mutations.checkIn(input)) as CheckInResult
}

export type SaveProfileError = 'INVALID_HANDLE' | 'HANDLE_TAKEN' | 'INVALID_INPUT'

/** First call creates the profile (handle required); later calls update it (handle ignored). */
export async function saveProfile(input: {
  handle?: string
  displayName: string
  homeState?: string | null
  bio?: string | null
  isPublic: boolean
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
