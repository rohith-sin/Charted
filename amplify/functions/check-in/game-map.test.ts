import { describe, expect, it } from 'vitest'
import { DESTINATIONS } from '../../../shared/catalogue/destinations'
import { ACHIEVEMENTS } from '../../../shared/game/achievements'
import { SECRET_DESCRIPTION, buildGameMap, markerId, type VisitRow } from './game-map'

const visit = (destinationId: string, visitedAt: string): VisitRow => {
  const d = DESTINATIONS.find((x) => x.id === destinationId)!
  return { destinationId, stateCode: d.stateCode, category: d.category, rarity: d.rarity, visitedAt, xpAwarded: 50, source: 'GPS' }
}

describe('buildGameMap', () => {
  const visits = [visit('qutub-minar', '2026-12-02T00:00:00Z'), visit('india-gate', '2026-12-01T00:00:00Z')]
  const map = buildGameMap(DESTINATIONS, visits, [{ achievementId: 'first-stamp', unlockedAt: '2026-12-01T00:00:00Z' }])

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
    expect(gate.markerId).toBe(markerId('india-gate'))
    expect(new Set(DESTINATIONS.map((d) => markerId(d.id))).size).toBe(DESTINATIONS.length)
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
    const unlockedSecret = buildGameMap(DESTINATIONS, visits, [{ achievementId: 'dilli-darshan', unlockedAt: 'x' }])
    expect(unlockedSecret.achievements.find((a) => a.id === 'dilli-darshan')!.description).toContain('India Gate')
  })
})
