import { describe, expect, it } from 'vitest'
import type { GameMap } from '../../../shared/types'
import type { PlayerData } from '../../lib/api'
import { applyDiscovery } from '../../lib/applyDiscovery'
import { MOCK_DESTINATIONS } from './mockDestinations'
import { APPROACH_START_M, approachPosition, canSimulate, remainingM, simulatedResult } from './simulation'

const map: GameMap = {
  mysteries: [{ markerId: 'real-1', lat: 28.61, lng: 77.21, radiusM: 1500, stateCode: 'DL' }],
  discovered: [],
  achievements: [
    { id: 'near', name: 'Near', description: 'd', rarity: 'RARE', secret: false, unlocked: false, unlockedAt: null, current: 4, target: 5 },
    { id: 'far', name: 'Far', description: 'd', rarity: 'COMMON', secret: false, unlocked: false, unlockedAt: null, current: 0, target: 5 },
    { id: 'hidden', name: 'Hidden', description: '???', rarity: 'EPIC', secret: true, unlocked: false, unlockedAt: null, current: 9, target: 10 },
  ],
  revealRadiusM: 3000,
  stateTotals: [{ stateCode: 'KL', total: 3, discovered: 0 }],
  scoped: false,
}

const demo: PlayerData = {
  profile: {
    userId: 'demo', handle: 'charted_demo', displayName: 'Demo', homeState: null, bio: null, isPublic: true, isDemo: true,
    avatarBadgeId: null, showcaseIds: [], xp: 5450, level: 10, stampCount: 12, stateCount: 12, createdAt: '2026-12-01T00:00:00Z',
  },
  map,
  stamps: [],
  achievementIds: [],
}

describe('Demo Simulation Mode', () => {
  it('is available only to the demo account', () => {
    expect(canSimulate(demo.profile)).toBe(true)
    expect(canSimulate({ isDemo: false })).toBe(false)
    expect(canSimulate(null)).toBe(false)
    expect(canSimulate(undefined)).toBe(false)
  })

  it('builds a verified-looking result marked as demo data, and updates passport and badges locally', () => {
    const mock = MOCK_DESTINATIONS[0]
    const result = simulatedResult(mock, demo, 1, new Date('2026-12-19T10:00:00Z'))
    expect(result.status).toBe('VERIFIED')
    expect(result.place?.source).toBe('DEMO_SEED')
    expect(result.place?.markerId).toBe(`${mock.id}:1`)
    // Rare stamp 200 + new state 150 + rare badge 250.
    expect(result.xpGained).toBe(600)
    expect(result.totalXp).toBe(5450 + 600)
    // The visible badge closest to completion; never a secret one.
    expect(result.unlockedAchievementIds).toEqual(['near'])

    const next = applyDiscovery(demo, result)
    expect(next.stamps.map((s) => s.destinationId)).toEqual([mock.id])
    expect(next.map.discovered.at(-1)?.name).toBe(mock.name)
    expect(next.profile?.xp).toBe(result.totalXp)
    expect(next.achievementIds).toEqual(['near'])
    // Real "?" markers are untouched, and the original data is not mutated.
    expect(next.map.mysteries).toEqual(map.mysteries)
    expect(demo.stamps).toHaveLength(0)
    expect(demo.map.discovered).toHaveLength(0)
  })

  it('walks from about 850 m away to the place', () => {
    const mock = MOCK_DESTINATIONS[1]
    expect(Math.abs(remainingM(mock, approachPosition(mock, 0)) - APPROACH_START_M)).toBeLessThan(25)
    expect(remainingM(mock, approachPosition(mock, 0.5))).toBeLessThan(APPROACH_START_M)
    expect(remainingM(mock, approachPosition(mock, 1))).toBeLessThan(1)
  })

  it('never talks to the backend', () => {
    const files = import.meta.glob<string>(['./*.ts', './*.tsx', '!./*.test.ts'], { query: '?raw', import: 'default', eager: true })
    expect(Object.keys(files).length).toBeGreaterThanOrEqual(3)
    for (const [f, code] of Object.entries(files)) {
      expect(code, f).not.toMatch(/import\s+\{[^}]*\}\s+from\s+'[./]*lib\/api'/)
      expect(code, f).not.toMatch(/aws-amplify|generateClient|\bdiscover\(|\bcheckIn\(/)
    }
  })
})
