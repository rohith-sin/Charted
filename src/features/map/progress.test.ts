import { it, expect } from 'vitest'
import { explorationPercent, matches, previewCards, progress, visibleState } from './progress'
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

it('previews the newest two stamps and preserves the complete list', () => {
  const second = { ...place, markerId: 'second' }
  const newest = { ...place, markerId: 'last' }
  const results = [place, second, newest, mystery]
  expect(previewCards(results)).toEqual([newest, second])
  expect(results[0]).toBe(place)
  expect(previewCards([mystery])).toEqual([mystery])
})

it('reports the share of destinations discovered, not area', () => {
  expect(explorationPercent(12, 46)).toBe('26.1')
  expect(explorationPercent(0, 46)).toBe('0.0')
  expect(explorationPercent(46, 46)).toBe('100.0')
  expect(explorationPercent(3, 0)).toBe('0.0')
  expect(explorationPercent(50, 46)).toBe('100.0')
})

it('allows search for listed attractions without revealing an unlisted marker', () => {
  const listed = { ...mystery, label: 'Hill Garden', kind: 'CITY' as const }
  expect(matches(listed, 'garden', '', 'Undiscovered')).toBe(true)
  expect(matches(listed, 'garden', '', 'Visited')).toBe(false)
  expect(matches(mystery, 'garden', '', 'Undiscovered')).toBe(false)
})
