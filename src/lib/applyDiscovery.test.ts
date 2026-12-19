import { demoReplay } from './demoReplay'
import { describe, expect, it } from 'vitest'
import type { CheckInResult, DiscoveredPlace, GameMap } from '../../shared/types'
import type { PlayerData } from './api'
import { applyDiscovery, confirmsVisits } from './applyDiscovery'

const place: DiscoveredPlace = {
  markerId: 'm1', id: 'p1', name: 'Somewhere', stateCode: 'DL', locality: 'Delhi', lat: 28.6, lng: 77.2, radiusM: 300,
  category: 'HERITAGE', rarity: 'COMMON', blurb: 'b', unesco: false, image: null, visitedAt: '2026-12-18T06:00:00Z',
  xpAwarded: 200, source: 'GPS',
}

const map: GameMap = {
  mysteries: [{ markerId: 'm1', lat: 28.61, lng: 77.21, radiusM: 1500, stateCode: 'DL' }, { markerId: 'm2', lat: 19, lng: 72.8, radiusM: 1500, stateCode: 'MH' }],
  discovered: [],
  achievements: [
    { id: 'first-stamp', name: 'First Stamp', description: 'd', rarity: 'COMMON', secret: false, unlocked: false, unlockedAt: null, current: 0, target: 1 },
    { id: 'five', name: 'Five', description: 'd', rarity: 'UNCOMMON', secret: false, unlocked: false, unlockedAt: null, current: 0, target: 5 },
  ],
  revealRadiusM: 3000,
  stateTotals: [{ stateCode: 'DL', total: 1, discovered: 0 }, { stateCode: 'MH', total: 1, discovered: 0 }],
  scoped: false,
}

const data: PlayerData = {
  profile: {
    userId: 'u', handle: 'h', displayName: 'H', homeState: null, bio: null, isPublic: true, isDemo: false, avatarBadgeId: null, showcaseIds: [],
    xp: 0, level: 1, stampCount: 0, stateCount: 0, createdAt: '2026-12-01T00:00:00Z',
  },
  map,
  stamps: [],
  achievementIds: [],
}

const verified: CheckInResult = {
  status: 'VERIFIED', xpGained: 250, totalXp: 250, level: 2, leveledUp: true, unlockedAchievementIds: ['first-stamp'], place,
}

describe('applyDiscovery', () => {
  it('moves the "?" into discoveries and updates profile, badges and totals', () => {
    const next = applyDiscovery(data, verified)
    expect(next.map.discovered.map((d) => d.id)).toEqual(['p1'])
    expect(next.map.mysteries.map((m) => m.markerId)).toEqual(['m2'])
    expect(next.profile).toMatchObject({ xp: 250, level: 2, stampCount: 1, stateCount: 1 })
    expect(next.map.achievements[0]).toMatchObject({ unlocked: true, current: 1, unlockedAt: place.visitedAt })
    expect(next.map.achievements[1].unlocked).toBe(false)
    expect(next.achievementIds).toEqual(['first-stamp'])
    expect(next.map.stateTotals[0]).toEqual({ stateCode: 'DL', total: 1, discovered: 1 })
    expect(next.stamps).toHaveLength(1)
  })

  it('ignores anything but a new verified place', () => {
    expect(applyDiscovery(data, { ...verified, status: 'TOO_FAR', place: null })).toBe(data)
    const once = applyDiscovery(data, verified)
    expect(applyDiscovery(once, verified)).toBe(once)
  })
})

it('does not accept a delayed map, badge or profile read after verification', () => {
  const next = applyDiscovery(data, verified)
  expect(confirmsVisits(next, [verified])).toBe(true)
  expect(confirmsVisits({ ...next, map }, [verified])).toBe(false)
  expect(confirmsVisits({ ...next, achievementIds: [] }, [verified])).toBe(false)
  expect(confirmsVisits({ ...next, profile: data.profile }, [verified])).toBe(false)
})

it('only replays seeded records on the demo account and leaves progress untouched', () => {
  const next = applyDiscovery(data, verified)
  const demo = { isDemo: true, xp: verified.totalXp }
  expect(demoReplay(demo, next.map)).toBeNull()
  const seeded = { ...next.map, discovered: [{ ...place, source: 'DEMO_SEED' as const }] }
  const before = structuredClone(seeded)
  expect(demoReplay({ ...demo, isDemo: false }, seeded)).toBeNull()
  expect(demoReplay(demo, map)).toBeNull()
  const replay = demoReplay(demo, seeded)
  expect(replay).toMatchObject({ preview: true, result: {
    xpGained: 250, totalXp: 250, unlockedAchievementIds: ['first-stamp'],
  } })
  expect(replay?.result).not.toHaveProperty('status')
  expect(seeded).toEqual(before)
})
