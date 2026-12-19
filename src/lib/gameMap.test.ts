import { expect, it } from 'vitest'
import { normalizeMap } from './gameMap'
import { applyDiscovery } from './applyDiscovery'
import type { PlayerData } from './api'
import type { CheckInResult, DiscoveredPlace } from '../../shared/types'

it('defaults stateTotals when the response predates the field (old outputs or sandbox)', () => {
  const map = normalizeMap({ mysteries: [], discovered: [], achievements: [], revealRadiusM: 2000, scoped: false })
  expect(map.stateTotals).toEqual([])
  expect(map.revealRadiusM).toBe(2000)
})

it('turns a missing or null response into an empty map', () => {
  for (const raw of [null, undefined]) {
    expect(normalizeMap(raw)).toEqual({
      mysteries: [], discovered: [], achievements: [], stateTotals: [], revealRadiusM: 0, scoped: false,
    })
  }
})

it('replaces null lists and drops null entries', () => {
  const map = normalizeMap({
    mysteries: null, discovered: [null], achievements: undefined,
    stateTotals: [{ stateCode: 'KL', total: 2, discovered: 1 }, null], revealRadiusM: null, scoped: true,
  })
  expect(map).toEqual({
    mysteries: [], discovered: [], achievements: [],
    stateTotals: [{ stateCode: 'KL', total: 2, discovered: 1 }], revealRadiusM: 0, scoped: true,
  })
})

it('keeps a complete response as it is', () => {
  const raw = {
    mysteries: [], discovered: [], achievements: [], revealRadiusM: 1500,
    stateTotals: [{ stateCode: 'DL', total: 3, discovered: 0 }], scoped: false,
  }
  expect(normalizeMap(raw)).toEqual(raw)
})

it('applies a discovery to player data without stateTotals instead of throwing', () => {
  const data = {
    profile: null, stamps: [], achievementIds: [],
    map: { mysteries: [], discovered: [], achievements: [], revealRadiusM: 0, scoped: false },
  } as unknown as PlayerData
  const place = { id: 'p1', stateCode: 'KL', visitedAt: '2026-12-18T00:00:00Z' } as DiscoveredPlace
  const result = { status: 'VERIFIED', place, unlockedAchievementIds: [], totalXp: 10, level: 1 } as unknown as CheckInResult
  const next = applyDiscovery(data, result)
  expect(next.map.discovered).toHaveLength(1)
  expect(next.map.stateTotals).toEqual([])
})
