import { formatFullDate, formatStampMonth, indiaYear, stampDate } from '../../lib/visitDates'
import { expect, it } from 'vitest'
import type { AchievementView, DiscoveredPlace } from '../../../shared/types'
import { recap, recapYears } from './recap'

const last = '2025-12-31T18:29:59Z'
const first = '2025-12-31T18:30:00Z'
const visit: DiscoveredPlace = {
  id: 'one', markerId: 'm', stateCode: 'KA', locality: 'Town', lat: 12, lng: 77, radiusM: 200,
  name: 'Sample', blurb: '', category: 'CITY', unesco: false, source: 'GPS',
  image: null, rarity: 'COMMON', xpAwarded: 50, visitedAt: first,
}
const badge: AchievementView = {
  id: 'b', name: 'Badge', description: '', secret: false, unlocked: true, rarity: 'RARE',
  target: 1, current: 1, unlockedAt: first,
}

it('groups stamps by the Indian calendar and lists populated years newest first', () => {
  expect(indiaYear(last)).toBe('2025')
  expect(indiaYear(first)).toBe('2026')
  expect(recapYears([{ ...visit, visitedAt: last }, visit, visit])).toEqual(['2026', '2025'])
  expect(formatStampMonth(first)).toBe('JAN 2026')
  expect(stampDate(first)).toBe('01 JAN 2026')
  expect(formatFullDate(first)).toMatch(/1 Jan 2026/)
  expect(recapYears([{ ...visit, visitedAt: 'invalid' }])).toEqual([])
  expect(recapYears([])).toEqual([])
})

it('keeps other years out of the exported counts, photos, rankings and stamp XP', () => {
  const old: DiscoveredPlace = {
    ...visit, visitedAt: last, stateCode: 'TN', category: 'COAST', rarity: 'EPIC',
    xpAwarded: 400, image: { url: 'old', credit: '', license: 'CC BY', sourceUrl: 'source' },
  }
  const result = recap({
    discovered: [old, visit, { ...visit, id: 'two' }],
    achievements: [badge, { ...badge, rarity: 'LEGENDARY', unlockedAt: last }, { ...badge, unlockedAt: null, unlocked: false }],
  }, '2026')
  expect(result.places).toHaveLength(2)
  expect(result).toMatchObject({ stampXp: 100, stateCount: 1, topCategory: 'CITY', photos: [],
    rarestPlace: visit, rarestBadge: badge, unlockedBadges: [badge] })
})
