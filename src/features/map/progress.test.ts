import { it, expect } from 'vitest'
import { matches, progress, visibleState } from './progress'
import type { DiscoveredPlace } from '../../../shared/types'
const mystery = { markerId: 'm', stateCode: 'KA', lat: 13, lng: 77, radiusM: 300 }
const place: DiscoveredPlace = {
  ...mystery,
  markerId: 'p',
  id: 'sample',
  name: 'Sample',
  locality: 'Town',
  category: 'CITY',
  rarity: 'COMMON',
  unesco: false,
  blurb: '',
  image: null,
  visitedAt: '2026-12-17',
  xpAwarded: 50,
  source: 'GPS',
}
it('restricts mystery search to state names', () => {
  expect(matches(mystery, 'karnataka', '', 'Undiscovered')).toBe(true)
  expect(matches(mystery, '', 'CITY', 'All')).toBe(false)
  expect(matches(mystery, 'sample', '', 'All')).toBe(false)
  expect(matches(mystery, '', '', 'Visited')).toBe(false)
  expect(matches(place, 'town', 'CITY', 'Visited')).toBe(true)
})
it('counts discoveries against all markers in each state', () => {
  const stats = progress({
    discovered: [place],
    mysteries: [mystery, { ...mystery, stateCode: 'DL', markerId: 'd' }],
  })
  expect(stats.charted).toBe(1)
  expect(stats.states.get('KA')).toEqual({ total: 2, count: 1 })
  expect(stats.states.get('DL')).toEqual({ total: 1, count: 0 })
})
it('infers a state only for a zoomed, unambiguous view', () => {
  expect(visibleState([mystery, place], 8)).toBe('KA')
  expect(visibleState([mystery], 4)).toBe('')
  expect(visibleState([place, { ...mystery, stateCode: 'DL' }], 8)).toBe('')
})
