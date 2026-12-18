import { describe, expect, it } from 'vitest'
import type { DiscoveredPlace, MysteryMarker } from '../../../shared/types'
import { adventureBadges, badgeLine, isWinterSeason } from './adventure'

const place = (p: Partial<DiscoveredPlace>): DiscoveredPlace => ({
  markerId: 'm', id: 'x', name: 'X', stateCode: 'HP', locality: 'L', lat: 32, lng: 77, radiusM: 300,
  category: 'HERITAGE', rarity: 'RARE', blurb: 'b', unesco: false, image: null,
  visitedAt: '2026-01-01T00:00:00Z', xpAwarded: 10, source: 'GPS', ...p,
})
const DEC = new Date('2026-12-18T12:00:00')
const JUL = new Date('2026-07-01T12:00:00')

describe('adventure badges', () => {
  it('uses the catalogue tags in a fixed order', () => {
    expect(adventureBadges(place({ adventure: ['SEASONAL', 'SNOW'] }), DEC)).toEqual(['SNOW', 'SEASONAL'])
  })
  it('shows Winter Special only in winter', () => {
    const p = place({ adventure: ['SNOW', 'WINTER_SPECIAL'] })
    expect(adventureBadges(p, DEC)).toEqual(['SNOW', 'WINTER_SPECIAL'])
    expect(adventureBadges(p, new Date('2027-02-10T12:00:00'))).toContain('WINTER_SPECIAL')
    expect(adventureBadges(p, JUL)).toEqual(['SNOW'])
  })
  it('falls back to the category when the backend sends no tags', () => {
    expect(adventureBadges(place({ category: 'MOUNTAIN' }), JUL)).toEqual(['TREK'])
    expect(adventureBadges(place({ category: 'MOUNTAIN', adventure: [] }), JUL)).toEqual([])
    expect(adventureBadges(place({}), JUL)).toEqual([])
  })
  it('never badges a mystery', () => {
    const m: MysteryMarker = { markerId: 'm', lat: 32, lng: 77, radiusM: 1500, stateCode: 'HP' } as MysteryMarker
    expect(adventureBadges(m, DEC)).toEqual([])
  })
  it('knows the season and formats a line', () => {
    expect([isWinterSeason(DEC), isWinterSeason(JUL)]).toEqual([true, false])
    expect(badgeLine(['TREK'])).toBe('🥾 Trekking Spot')
  })
})
