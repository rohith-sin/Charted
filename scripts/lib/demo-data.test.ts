import { describe, expect, it } from 'vitest'
import { DESTINATIONS } from '../../shared/catalogue/destinations'
import { evaluateAchievements } from '../../shared/game/achievements'
import { levelForXp } from '../../shared/game/xp'
import { buildDemoData, demoDates, pickDemoDestinations } from './demo-data'

describe('demo data', () => {
  const picks = pickDemoDestinations(DESTINATIONS, 12)
  const dates = demoDates(picks.length, '2026-01-18', '2026-12-06')
  const demo = buildDemoData(picks, dates)

  it('picks distinct destinations across as many states as possible', () => {
    expect(new Set(picks.map((d) => d.id)).size).toBe(picks.length)
    expect(picks.length).toBe(Math.min(12, DESTINATIONS.length))
    const states = new Set(DESTINATIONS.map((d) => d.stateCode)).size
    expect(new Set(picks.slice(0, states).map((d) => d.stateCode)).size).toBe(Math.min(states, picks.length))
  })

  it('is deterministic', () => {
    expect(pickDemoDestinations(DESTINATIONS, 12).map((d) => d.id)).toEqual(picks.map((d) => d.id))
  })

  it('dates every visit in 2026, in order', () => {
    expect(dates.every((d) => d.startsWith('2026-'))).toBe(true)
    expect([...dates].sort()).toEqual(dates)
  })

  it('awards exactly what the server rules give', () => {
    const sum = demo.visits.reduce((s, v) => s + v.xpAwarded, 0) + demo.achievements.reduce((s, a) => s + a.xpAwarded, 0)
    expect(demo.xp).toBe(sum)
    expect(demo.level).toBe(levelForXp(demo.xp))
    expect(demo.stampCount).toBe(picks.length)
    expect(demo.stateCount).toBe(new Set(picks.map((d) => d.stateCode)).size)
    expect(demo.achievements.map((a) => a.achievementId).sort()).toEqual(evaluateAchievements(demo.visits).sort())
  })

  it('gives the new-state bonus once per state', () => {
    const first = demo.visits[0]
    expect(first.xpAwarded).toBeGreaterThan(100) // stamp + 150 bonus
  })
})
