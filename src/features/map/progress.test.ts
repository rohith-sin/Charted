import { describe, expect, it } from 'vitest'
import { DESTINATIONS } from '../../../shared/catalogue/destinations'
import { RARITIES } from '../../../shared/types'
import { isoCodes, matches, progress, shade, visibleState } from './progress'
import { photos } from './photos'

const karnataka = DESTINATIONS.filter((d) => d.stateCode === 'KA')
const hampi = karnataka.find((d) => d.id === 'hampi')!
const stamp = { destinationId: 'hampi' }
const stats = progress(DESTINATIONS, [stamp, stamp])

describe('map catalogue', () => {
  it('covers the target regions and rarity mix with unique source items', () => {
    expect(stats.states.size).toBeGreaterThanOrEqual(20)
    expect(RARITIES.map((r) => DESTINATIONS.filter((d) => d.rarity === r).length)).toEqual([16, 10, 8, 4, 2])
    expect(new Set(DESTINATIONS.map((d) => d.wikidataId)).size).toBe(DESTINATIONS.length)
    for (const d of DESTINATIONS) {
      expect(d.wikidataId).toMatch(/^Q\d+$/)
      expect(photos[d.id]).toBeTruthy()
    }
    for (const c of ['COAST', 'MOUNTAIN'])
      expect(DESTINATIONS.filter((d) => d.category === c).length).toBeGreaterThanOrEqual(2)
    expect(stats.states.has('AS')).toBe(true)
  })
  it('counts distinct visits against the whole state even after filtering', () => {
    expect(stats.charted).toBe(1)
    expect(stats.states.get('KA')).toEqual({ total: karnataka.length, count: 1 })
    expect(progress(DESTINATIONS, []).charted).toBe(0)
    expect(
      progress(
        karnataka,
        karnataka.map((d) => ({ destinationId: d.id })),
      ).states.get('KA')?.count,
    ).toBe(karnataka.length)
  })
  it('supports state, town, name and status searches', () => {
    for (const q of ['Karnataka', ' vijayanagara ', 'HAMPI'])
      expect(matches(hampi, stats.visited, q, 'HERITAGE', 'Visited')).toBe(true)
    expect(matches(hampi, stats.visited, '', 'COAST', 'All')).toBe(false)
    expect(matches(hampi, stats.visited, '', '', 'Undiscovered')).toBe(false)
  })
  it('only infers a region for an unambiguous zoomed view', () => {
    expect(visibleState(karnataka, 7)).toBe('KA')
    expect(visibleState(karnataka, 4)).toBe('')
    expect(visibleState(DESTINATIONS, 9)).toBe('')
    expect(visibleState([], 9)).toBe('')
  })
  it('keeps unvisited states clear and shades progressively', () => {
    expect(shade(0, 4)).toBe('transparent')
    expect(new Set([1, 3, 5, 7, 8].map((n) => shade(n, 8))).size).toBe(5)
    expect(isoCodes('TS')).toContain('IN-TG')
  })
})
