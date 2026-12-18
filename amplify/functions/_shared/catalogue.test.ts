import { describe, expect, it } from 'vitest'
import { DESTINATIONS } from '../../../shared/catalogue/destinations'
import { ACHIEVEMENTS } from '../../../shared/game/achievements'
import { BUNDLED, catalogueFromRows } from './catalogue'

const destRow = <T extends { id: string }>(d: T) => ({ pk: `destination#${d.id}`, kind: 'destination', body: JSON.stringify(d) })
const badgeRow = <T extends { id: string }>(a: T) => ({ pk: `achievement#${a.id}`, kind: 'achievement', body: JSON.stringify(a) })

describe('catalogueFromRows', () => {
  it('falls back to the bundled catalogue when the table has no valid destinations', () => {
    expect(catalogueFromRows([])).toBe(BUNDLED)
    expect(catalogueFromRows([{ pk: 'destination#x', kind: 'destination', body: '{not json' }])).toBe(BUNDLED)
  })

  it('reads destinations and badges, skipping invalid rows', () => {
    const warnings: string[] = []
    const rows = [
      ...DESTINATIONS.slice(0, 3).map(destRow),
      destRow({ ...DESTINATIONS[3], lat: 51.5 }), // outside India
      badgeRow(ACHIEVEMENTS[0]),
      badgeRow({ ...ACHIEVEMENTS[1], rarity: 'MYTHIC' }),
    ]
    const c = catalogueFromRows(rows, (m) => warnings.push(m))
    expect(c.source).toBe('table')
    expect(c.destinations.map((d) => d.id)).toEqual(DESTINATIONS.slice(0, 3).map((d) => d.id).sort())
    expect(c.achievements.map((a) => a.id)).toEqual([ACHIEVEMENTS[0].id])
    expect(warnings).toHaveLength(2)
  })

  it('uses the bundled badge rules that still make sense when the table has none', () => {
    const c = catalogueFromRows(DESTINATIONS.filter((d) => d.id !== 'taj-mahal').map(destRow))
    expect(c.achievements.length).toBeGreaterThan(0)
    // Golden Triangle needs the Taj Mahal, which this catalogue doesn't have.
    expect(c.achievementById.has('golden-triangle')).toBe(false)
    expect(c.achievementById.has('first-stamp')).toBe(true)
  })
})
