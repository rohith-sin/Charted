import { distanceM } from '../../../shared/game/geo'
import { ACHIEVEMENT_XP, NEW_STATE_BONUS_XP, STAMP_XP, levelForXp } from '../../../shared/game/xp'
import type { CheckInResult, DiscoveredPlace } from '../../../shared/types'
import type { MyProfile, PlayerData } from '../../lib/api'
import type { LivePosition } from '../../lib/useExploration'
import type { MockDestination } from './mockDestinations'

// Demo Simulation Mode: pure helpers, no I/O. Builds the same CheckInResult the server would return
// for a verified discovery, from mock data only, so the app's existing reveal, passport and badge
// screens can play it. The result is applied on this device only (PlayerProvider keeps it in
// memory) and is never sent to the backend, which refuses demo-account check-ins anyway.

/** Only the shared @charted_demo account (profile.isDemo, set by the seed script) may simulate. */
export function canSimulate(profile: Pick<MyProfile, 'isDemo'> | null | undefined): boolean {
  return profile?.isDemo === true
}

/** How far from the place the simulated walk starts, in metres. */
export const APPROACH_START_M = 850

/**
 * The verified result for discovering `mock`, as if the server had awarded it. `run` makes the
 * marker id unique per attempt, so after a reset the map plays its fog-clearing reveal again.
 */
export function simulatedResult(mock: MockDestination, data: PlayerData, run: number, now = new Date()): CheckInResult {
  const before = data.profile?.xp ?? 0
  const newState = !data.map.discovered.some((d) => d.stateCode === mock.stateCode)
  // One badge to show off: the visible (non-secret) locked badge closest to completion.
  const badge = data.map.achievements
    .filter((a) => !a.unlocked && !a.secret)
    .sort((a, b) => b.current / Math.max(1, b.target) - a.current / Math.max(1, a.target))[0]
  // The same sum the server awards: the stamp, a first-in-state bonus, and the badge's XP.
  const stampXp = STAMP_XP[mock.rarity] + (newState ? NEW_STATE_BONUS_XP : 0)
  const xpGained = stampXp + (badge ? ACHIEVEMENT_XP[badge.rarity] : 0)
  const totalXp = before + xpGained
  const level = levelForXp(totalXp)
  const place: DiscoveredPlace = {
    markerId: `${mock.id}:${run}`,
    id: mock.id,
    name: mock.name,
    stateCode: mock.stateCode,
    locality: mock.locality,
    lat: mock.lat,
    lng: mock.lng,
    radiusM: mock.radiusM,
    category: mock.category,
    rarity: mock.rarity,
    blurb: mock.blurb,
    unesco: false,
    adventure: null,
    image: null,
    visitedAt: now.toISOString(),
    xpAwarded: stampXp,
    // Marked as demo data everywhere a stamp's source is shown: never a GPS-verified stamp.
    source: 'DEMO_SEED',
  }
  return {
    status: 'VERIFIED',
    distanceM: 0,
    allowedM: mock.radiusM,
    xpGained,
    totalXp,
    level,
    leveledUp: level > levelForXp(before),
    unlockedAchievementIds: badge ? [badge.id] : [],
    place,
  }
}

/** The simulated walker's position `t` (0 to 1) of the way from the start point to the place. */
export function approachPosition(mock: MockDestination, t: number): LivePosition {
  const k = Math.min(1, Math.max(0, t))
  // Start due south-west of the place; 1° of latitude is about 111 km.
  const d = (APPROACH_START_M / 111_320) * (1 - k)
  return {
    lat: mock.lat - d * 0.7,
    lng: mock.lng - (d * 0.7) / Math.cos((mock.lat * Math.PI) / 180),
    accuracyM: 8,
    at: Date.now(),
  }
}

export function remainingM(mock: MockDestination, p: LivePosition): number {
  return distanceM(p.lat, p.lng, mock.lat, mock.lng)
}
