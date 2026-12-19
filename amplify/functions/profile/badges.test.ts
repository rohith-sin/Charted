import { describe, expect, it } from 'vitest'
import { checkBadgeChoice, publicBadges } from './handler'

// The avatar and showcase picks: only badges the user has unlocked, at most three on show.

const unlocked = new Set(['first-stamp', 'five-stamps', 'rare-find', 'legend-hunter'])

describe('checkBadgeChoice', () => {
  it('keeps the stored values when nothing is sent', () => {
    expect(checkBadgeChoice(unlocked, undefined, undefined)).toEqual({ showcase: undefined })
  })

  it('accepts null to go back to initials', () => {
    expect(checkBadgeChoice(unlocked, null, [])).toEqual({ showcase: [] })
  })

  it('accepts unlocked badges and drops duplicates in order', () => {
    expect(checkBadgeChoice(unlocked, 'rare-find', ['rare-find', 'first-stamp', 'rare-find'])).toEqual({
      showcase: ['rare-find', 'first-stamp'],
    })
  })

  it('refuses a badge the user has not unlocked', () => {
    expect(checkBadgeChoice(unlocked, 'pan-india', undefined)).toBeNull()
    expect(checkBadgeChoice(unlocked, undefined, ['pan-india'])).toBeNull()
  })

  it('refuses more than three showcase badges', () => {
    expect(checkBadgeChoice(unlocked, undefined, ['first-stamp', 'five-stamps', 'rare-find', 'legend-hunter'])).toBeNull()
  })
})

describe('publicBadges', () => {
  it('names unlocked badges, rarest first then newest, and skips unknown ids', () => {
    const out = publicBadges([
      { achievementId: 'first-stamp', unlockedAt: '2026-01-01' },
      { achievementId: 'five-stamps', unlockedAt: '2026-03-01' },
      { achievementId: 'state-hopper', unlockedAt: '2026-02-01' },
      { achievementId: 'legend-hunter', unlockedAt: '2026-01-05' },
      { achievementId: 'retired-badge', unlockedAt: '2026-04-01' },
    ])
    expect(out.map((b) => b.id)).toEqual(['legend-hunter', 'five-stamps', 'state-hopper', 'first-stamp'])
    expect(out[0]).toEqual({ id: 'legend-hunter', name: 'Legend Hunter', rarity: 'LEGENDARY' })
  })
})
