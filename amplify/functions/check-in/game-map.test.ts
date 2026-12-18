import { describe, expect, it } from 'vitest'
import { DESTINATIONS } from '../../../shared/catalogue/destinations'
import { ACHIEVEMENTS } from '../../../shared/game/achievements'
import { distanceM } from '../../../shared/game/geo'
import { ACCURACY_ALLOWANCE_CAP_M } from '../../../shared/game/verify'
import { BUNDLED } from '../_shared/catalogue'
import { MIN_SEARCH_RADIUS_M, SECRET_DESCRIPTION, buildGameMap, inAnySearchArea, markerId, searchArea, type VisitRow } from './game-map'

const SECRET = 'test-secret'

const visit = (destinationId: string, visitedAt: string): VisitRow => {
  const d = DESTINATIONS.find((x) => x.id === destinationId)!
  return { destinationId, stateCode: d.stateCode, category: d.category, rarity: d.rarity, visitedAt, xpAwarded: 50, source: 'GPS' }
}

describe('buildGameMap', () => {
  const visits = [visit('qutub-minar', '2026-12-02T00:00:00Z'), visit('india-gate', '2026-12-01T00:00:00Z')]
  const map = buildGameMap(BUNDLED, visits, [{ achievementId: 'first-stamp', unlockedAt: '2026-12-01T00:00:00Z' }], SECRET)

  it('splits the catalogue into discovered places and mysteries', () => {
    expect(map.discovered.map((p) => p.id)).toEqual(['india-gate', 'qutub-minar'])
    expect(map.mysteries).toHaveLength(DESTINATIONS.length - 2)
  })

  it('gives a mystery nothing that names it', () => {
    for (const m of map.mysteries) {
      expect(Object.keys(m).sort()).toEqual(['lat', 'lng', 'markerId', 'radiusM', 'stateCode'])
      expect(DESTINATIONS.some((d) => d.id === m.markerId)).toBe(false)
    }
    const text = JSON.stringify(map.mysteries)
    for (const d of DESTINATIONS.filter((x) => !['india-gate', 'qutub-minar'].includes(x.id))) {
      expect(text).not.toContain(d.name)
      expect(text).not.toContain(d.id)
    }
  })

  it('keeps marker ids stable, so a "?" can flip into its place', () => {
    const gate = map.discovered.find((p) => p.id === 'india-gate')!
    expect(gate.markerId).toBe(markerId('india-gate', SECRET))
    expect(new Set(DESTINATIONS.map((d) => markerId(d.id, SECRET))).size).toBe(DESTINATIONS.length)
  })

  it('makes marker ids depend on the secret, so they cannot be recomputed from guessed ids', () => {
    expect(markerId('india-gate', SECRET)).not.toBe(markerId('india-gate', 'another-secret'))
  })

  it('never sends a mystery true position', () => {
    for (const m of map.mysteries) {
      expect(DESTINATIONS.some((d) => d.lat === m.lat && d.lng === m.lng)).toBe(false)
    }
  })

  it('reports totals per state over the whole catalogue', () => {
    const dl = map.stateTotals.find((t) => t.stateCode === 'DL')!
    expect(dl).toEqual({ stateCode: 'DL', total: DESTINATIONS.filter((d) => d.stateCode === 'DL').length, discovered: 2 })
    expect(map.stateTotals.reduce((s, t) => s + t.total, 0)).toBe(DESTINATIONS.length)
    expect(map.scoped).toBe(false)
  })

  it('limits mysteries to a bounding box but keeps discoveries and totals', () => {
    const delhi = buildGameMap(BUNDLED, visits, [], SECRET, [76.8, 28.3, 77.5, 28.9])
    expect(delhi.scoped).toBe(true)
    expect(delhi.discovered).toHaveLength(2)
    expect(delhi.mysteries.length).toBeLessThan(map.mysteries.length)
    expect(delhi.stateTotals).toEqual(map.stateTotals)
    for (const m of delhi.mysteries) expect(m.lat > 27.5 && m.lat < 29.7).toBe(true)
  })

  it('unlocks everything about a discovered place', () => {
    const gate = map.discovered.find((p) => p.id === 'india-gate')!
    expect(gate).toMatchObject({ name: 'India Gate', stateCode: 'DL', rarity: 'COMMON', source: 'GPS', visitedAt: '2026-12-01T00:00:00Z' })
    expect(gate.blurb.length).toBeGreaterThan(0)
  })

  it('hides secret badge descriptions until unlocked and reports progress', () => {
    const view = (id: string) => map.achievements.find((a) => a.id === id)!
    expect(map.achievements).toHaveLength(ACHIEVEMENTS.length)
    expect(view('golden-triangle')).toMatchObject({ secret: true, unlocked: false, description: SECRET_DESCRIPTION, current: 1, target: 3 })
    expect(view('first-stamp')).toMatchObject({ unlocked: true, current: 1, target: 1 })
    const unlockedSecret = buildGameMap(BUNDLED, visits, [{ achievementId: 'dilli-darshan', unlockedAt: 'x' }], SECRET)
    expect(unlockedSecret.achievements.find((a) => a.id === 'dilli-darshan')!.description).toContain('India Gate')
  })
})

describe('searchArea', () => {
  it.each(DESTINATIONS.map((d) => [d.id, d] as const))('%s: contains the whole discovery zone, centred away from the place', (_id, d) => {
    const a = searchArea(d, SECRET)
    const off = distanceM(a.lat, a.lng, d.lat, d.lng)
    const reach = d.radiusM + ACCURACY_ALLOWANCE_CAP_M
    expect(a.radiusM).toBeGreaterThanOrEqual(MIN_SEARCH_RADIUS_M)
    // Every position that could discover the place is inside the circle.
    expect(off + reach).toBeLessThanOrEqual(a.radiusM)
    // The centre is never (close to) the answer.
    expect(off).toBeGreaterThan(0.25 * (a.radiusM - reach))
  })

  it('is stable for a secret and different for another', () => {
    const d = DESTINATIONS[0]
    expect(searchArea(d, SECRET)).toEqual(searchArea(d, SECRET))
    expect(searchArea(d, SECRET)).not.toEqual(searchArea(d, 'other'))
  })

  it('tells whether a position is inside the search area of an uncollected place', () => {
    const d = DESTINATIONS.find((x) => x.id === 'india-gate')!
    const a = searchArea(d, SECRET)
    expect(inAnySearchArea([d], a, new Set(), SECRET)).toBe(true)
    expect(inAnySearchArea([d], { lat: d.lat, lng: d.lng }, new Set(), SECRET)).toBe(true)
    expect(inAnySearchArea([d], a, new Set([d.id]), SECRET)).toBe(false)
    expect(inAnySearchArea([d], { lat: 20, lng: 75 }, new Set(), SECRET)).toBe(false)
  })
})
