import { describe, expect, it } from 'vitest'
import type { Destination } from '../types'
import { evaluateAchievements } from './achievements'
import { distanceM } from './geo'
import { verifyPosition } from './verify'
import { levelForXp, xpForLevel } from './xp'

const dest: Destination = {
  id: 'test', name: 'Test', stateCode: 'DL', locality: 'X', lat: 28.6129, lng: 77.2295,
  radiusM: 300, category: 'HERITAGE', rarity: 'COMMON', blurb: '', wikidataId: '',
}
const now = 1_766_000_000_000
const at = (lat: number, lng: number, accuracyM = 20, positionTimestamp = now) =>
  ({ destinationId: 'test', lat, lng, accuracyM, positionTimestamp })

describe('levels', () => {
  it('matches the published curve', () => {
    expect([1, 2, 3, 5, 10].map(xpForLevel)).toEqual([0, 100, 300, 1000, 4500])
    expect([0, 99, 100, 299, 300, 4500].map(levelForXp)).toEqual([1, 1, 2, 2, 3, 10])
  })
})

describe('distance', () => {
  it('is about 1.11 km per 0.01 degree of latitude', () => {
    expect(distanceM(28, 77, 28.01, 77)).toBeGreaterThan(1100)
    expect(distanceM(28, 77, 28.01, 77)).toBeLessThan(1120)
  })
})

describe('verifyPosition', () => {
  it('accepts a good fix on site', () => {
    expect(verifyPosition(dest, at(28.6129, 77.2295), now)).toMatchObject({ ok: true, distanceM: 0 })
  })
  it('rejects a fix outside radius plus capped accuracy', () => {
    const r = verifyPosition(dest, at(28.6170, 77.2295, 80), now) // about 456 m north
    expect(r).toMatchObject({ ok: false, status: 'TOO_FAR', allowedM: 350 })
  })
  it('rejects weak, invalid and stale fixes', () => {
    expect(verifyPosition(dest, at(28.6129, 77.2295, 101), now)).toMatchObject({ status: 'LOW_ACCURACY' })
    expect(verifyPosition(dest, at(28.6129, 77.2295, 0), now)).toMatchObject({ status: 'LOW_ACCURACY' })
    expect(verifyPosition(dest, at(Number.NaN, 77.2295), now)).toMatchObject({ status: 'LOW_ACCURACY' })
    expect(verifyPosition(dest, at(28.6129, 77.2295, 20, now - 121_000), now)).toMatchObject({ status: 'STALE_POSITION' })
  })
  it('rejects impossible travel and flags fast travel', () => {
    const mumbai = { lat: 18.922, lng: 72.8347 } // about 1150 km away
    expect(verifyPosition(dest, at(28.6129, 77.2295), now, { ...mumbai, atMs: now - 30 * 60_000 }))
      .toMatchObject({ ok: false, status: 'IMPOSSIBLE_TRAVEL' })
    expect(verifyPosition(dest, at(28.6129, 77.2295), now, { ...mumbai, atMs: now - 2 * 3_600_000 }))
      .toMatchObject({ ok: true, flags: ['FAST_TRAVEL'] })
    expect(verifyPosition(dest, at(28.6129, 77.2295), now, { ...mumbai, atMs: now - 24 * 3_600_000 }))
      .toMatchObject({ ok: true, flags: [] })
  })
})

describe('achievements', () => {
  it('unlocks from stamps', () => {
    const s = (destinationId: string, stateCode: string) =>
      ({ destinationId, stateCode, category: 'HERITAGE' as const, rarity: 'COMMON' as const })
    expect(evaluateAchievements([])).toEqual([])
    expect(evaluateAchievements([s('india-gate', 'DL')])).toEqual(['first-stamp'])
    expect(evaluateAchievements([s('india-gate', 'DL'), s('qutub-minar', 'DL')])).toContain('dilli-darshan')
  })
})
