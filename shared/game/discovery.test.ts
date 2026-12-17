import { describe, expect, it } from 'vitest'
import { distanceM } from './geo'
import { REVEAL_RADIUS_M, circlePoints, fogOfWar, revealedAreas } from './fog'
import { findDiscoveryTarget, withinDiscoveryRange } from './verify'

const NOW = Date.parse('2026-12-18T06:00:00Z')
const at = (lat: number, lng: number, accuracyM = 15) => ({ lat, lng, accuracyM, positionTimestamp: NOW })

const GATE = { id: 'gate', lat: 28.6129, lng: 77.2295, radiusM: 300 }
const NEAR = { id: 'near', lat: 28.6150, lng: 77.2295, radiusM: 300 } // about 230 m north
const FAR = { id: 'far', lat: 27.1751, lng: 78.0421, radiusM: 400 }
const PLACES = [GATE, NEAR, FAR]

describe('findDiscoveryTarget', () => {
  it('picks the nearest uncollected place in range', () => {
    const t = findDiscoveryTarget(PLACES, at(28.6131, 77.2295), new Set())
    expect(t).toEqual({ kind: 'place', place: GATE })
  })

  it('skips collected places and falls back to the next one in range', () => {
    const t = findDiscoveryTarget(PLACES, at(28.6140, 77.2295), new Set(['gate']))
    expect(t).toEqual({ kind: 'place', place: NEAR })
  })

  it('reports already collected when only collected places are in range', () => {
    expect(findDiscoveryTarget(PLACES, at(28.6129, 77.2295), new Set(['gate', 'near'])).kind).toBe('alreadyCollected')
  })

  it('reports nothing nearby, including for invalid positions', () => {
    expect(findDiscoveryTarget(PLACES, at(20, 75), new Set()).kind).toBe('nothingNearby')
    expect(findDiscoveryTarget(PLACES, at(Number.NaN, 77), new Set()).kind).toBe('nothingNearby')
  })

  it('never stretches the radius by more than 50 m of accuracy', () => {
    // 360 m from GATE: outside 300 + 50 even with a 500 m accuracy claim.
    expect(findDiscoveryTarget([GATE], at(28.6129 + 360 / 111_320, 77.2295, 500), new Set()).kind).toBe('nothingNearby')
  })
})

describe('withinDiscoveryRange (the app pre-check)', () => {
  it('agrees with the server rules on distance, accuracy and freshness', () => {
    expect(withinDiscoveryRange(GATE, at(28.6131, 77.2295), NOW)).toBe(true)
    expect(withinDiscoveryRange(GATE, at(28.6200, 77.2295), NOW)).toBe(false)
    expect(withinDiscoveryRange(GATE, at(28.6131, 77.2295, 150), NOW)).toBe(false)
    expect(withinDiscoveryRange(GATE, { ...at(28.6131, 77.2295), positionTimestamp: NOW - 5 * 60_000 }, NOW)).toBe(false)
  })
})

describe('fog of war', () => {
  it('draws circles of the reveal radius', () => {
    for (const [lng, lat] of circlePoints(28.6, 77.2, 3000)) expect(Math.abs(distanceM(28.6, 77.2, lat, lng) - 3000)).toBeLessThan(30)
  })

  it('keeps distant places as separate holes and merges overlapping ones', () => {
    expect(revealedAreas([GATE, FAR])).toHaveLength(2)
    expect(revealedAreas([GATE, NEAR, FAR])).toHaveLength(2)
    expect(revealedAreas([])).toHaveLength(0)
  })

  it('merges chains that only overlap after an earlier merge', () => {
    const step = (2 * REVEAL_RADIUS_M - 500) / 111_320
    const chain = [0, 1, 2, 3].map((i) => ({ lat: 20 + i * step, lng: 80 }))
    expect(revealedAreas(chain)).toHaveLength(1)
  })

  it('produces a closed outer ring and clockwise, closed holes', () => {
    const f = fogOfWar([GATE, FAR])
    const [outer, ...holes] = f.geometry.coordinates
    const signedArea = (r: number[][]) => r.slice(0, -1).reduce((s, p, i) => s + p[0] * r[i + 1][1] - r[i + 1][0] * p[1], 0) / 2
    expect(holes).toHaveLength(2)
    for (const r of [outer, ...holes]) expect(r[0]).toEqual(r[r.length - 1])
    expect(signedArea(outer)).toBeGreaterThan(0)
    for (const h of holes) expect(signedArea(h)).toBeLessThan(0)
  })
})
