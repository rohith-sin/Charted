import { expect, it } from 'vitest'
import { attractions, progressFor, regionProgress, milestones, palette } from './atlas'
import { evaluateAchievements } from '../game/achievements'
import { verifyPosition } from '../game/verify'

const ids = attractions.map((d) => d.id)
it('counts unique visits for every level, ignoring unrelated stamps', () => {
  for (const [n, value] of [0, 16.67, 33.33, 50, 66.67, 83.33, 100].entries()) {
    const visited = new Set([...ids.slice(0, n), ...ids.slice(0, n), 'india-gate'])
    for (const id of ['world', 'IN', 'IN-TN', 'IN-TN-CBE']) {
      const result = regionProgress(id, visited)
      expect(Number(result.percent?.toFixed(2))).toBe(value)
      expect(result.color).toBe(palette[[0, 1, 2, 3, 4, 5, 6][n]])
    }
    expect(regionProgress('IN-TN-erode', visited).color).toBeNull()
  }
  expect(progressFor(['a', 'b', 'b', 'c', 'd'], new Set(['a'])).percent).toBe(25)
})
it('unlocks regional badges once at the first qualifying count', () => {
  const owned = new Set<string>()
  const counts: number[] = []
  for (const n of [1, 2, 3, 4, 5, 6, 6]) {
    const stamps = attractions.slice(0, n).map((d) => ({ ...d, destinationId: d.id }))
    const awards = evaluateAchievements([...stamps, ...stamps]).filter(
      (id) => id.startsWith('atlas-') && !owned.has(id),
    )
    awards.forEach((id) => owned.add(id))
    counts.push(awards.length)
  }
  expect(counts).toEqual([0, 1, 1, 0, 0, 3, 0])
  expect(owned.size).toBe(milestones.length)
})
it('rejects uncertain fixes beyond the configured site radius', () => {
  const d = attractions[0],
    now = Date.now()
  const fix = { lat: d.lat, lng: d.lng, positionTimestamp: now, accuracyM: 15 }
  expect(verifyPosition(d, fix, now).ok).toBe(true)
  expect(verifyPosition(d, { ...fix, lat: d.lat + 0.00085 }, now).ok).toBe(false)
})
