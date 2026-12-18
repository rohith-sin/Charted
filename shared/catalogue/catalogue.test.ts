import { describe, expect, it } from 'vitest'
import { ACHIEVEMENTS } from '../game/achievements'
import { CATEGORIES, RARITIES } from '../types'
import { DESTINATIONS, DESTINATION_BY_ID } from './destinations'
import { STATES, STATE_BY_CODE } from './states'
import { achievementProblems, destinationProblems } from './validate'

// Guards the catalogue that both the app and the checkIn function rely on.

describe('states', () => {
  it('lists 28 states and 8 union territories with unique codes', () => {
    expect(STATES.filter((s) => s.kind === 'STATE')).toHaveLength(28)
    expect(STATES.filter((s) => s.kind === 'UT')).toHaveLength(8)
    expect(STATE_BY_CODE.size).toBe(36)
  })
})

describe('destinations', () => {
  it('have unique, well-formed ids', () => {
    expect(DESTINATION_BY_ID.size).toBe(DESTINATIONS.length)
    for (const d of DESTINATIONS) expect(d.id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/)
  })

  it.each(DESTINATIONS.map((d) => [d.id, d] as const))('%s passes the shared validator', (_id, d) => {
    expect(destinationProblems(d)).toEqual([])
  })

  it.each(DESTINATIONS.map((d) => [d.id, d] as const))('%s is valid', (_id, d) => {
    expect(STATE_BY_CODE.has(d.stateCode)).toBe(true)
    expect(CATEGORIES).toContain(d.category)
    expect(RARITIES).toContain(d.rarity)
    // Inside India's bounding box (a sanity check, not a boundary).
    expect(d.lat).toBeGreaterThan(6)
    expect(d.lat).toBeLessThan(37.5)
    expect(d.lng).toBeGreaterThan(68)
    expect(d.lng).toBeLessThan(97.5)
    expect(d.radiusM).toBeGreaterThanOrEqual(100)
    expect(d.radiusM).toBeLessThanOrEqual(3000)
    expect(d.name.trim()).not.toBe('')
    expect(d.blurb.trim()).not.toBe('')
    if (d.wikidataId) expect(d.wikidataId).toMatch(/^Q\d+$/)
  })
})

describe('achievements', () => {
  it('have unique ids and reference real destinations and states', () => {
    expect(new Set(ACHIEVEMENTS.map((a) => a.id)).size).toBe(ACHIEVEMENTS.length)
    for (const a of ACHIEVEMENTS) {
      if (a.rule.kind === 'allOf') for (const id of a.rule.destinationIds) expect(DESTINATION_BY_ID.has(id), `${a.id}: ${id}`).toBe(true)
      if (a.rule.kind === 'eachState') for (const c of a.rule.stateCodes) expect(STATE_BY_CODE.has(c), `${a.id}: ${c}`).toBe(true)
      expect(achievementProblems(a, new Set(DESTINATION_BY_ID.keys())), a.id).toEqual([])
    }
  })

  it('validator rejects malformed entries', () => {
    expect(destinationProblems({ ...DESTINATIONS[0], lat: 51.5 })).toContain('lat outside India')
    expect(destinationProblems({ ...DESTINATIONS[0], stateCode: 'XX' })).toContain('unknown stateCode')
    expect(destinationProblems('nope')).toEqual(['not an object'])
    expect(achievementProblems({ ...ACHIEVEMENTS[0], rule: { kind: 'allOf', destinationIds: ['nowhere'] } }, new Set())).toContain('unknown destination nowhere')
  })
})
