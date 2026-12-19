import { describe, expect, it } from 'vitest'
import { nameSizeClass, pickShowcase, sortBadges } from './profileLogic'

const badges = sortBadges([
  { id: 'a', name: 'A', rarity: 'COMMON' as const, unlockedAt: '2026-01-01' },
  { id: 'b', name: 'B', rarity: 'EPIC' as const, unlockedAt: '2026-01-02' },
  { id: 'c', name: 'C', rarity: 'RARE' as const, unlockedAt: '2026-01-03' },
  { id: 'd', name: 'D', rarity: 'RARE' as const, unlockedAt: '2026-01-04' },
])

describe('pickShowcase', () => {
  it('shows the rarest three when nothing is pinned', () => {
    expect(pickShowcase(badges, []).map((b) => b.id)).toEqual(['b', 'd', 'c'])
  })

  it('shows pinned badges in the chosen order and ignores ones no longer unlocked', () => {
    expect(pickShowcase(badges, ['a', 'gone', 'c']).map((b) => b.id)).toEqual(['a', 'c'])
  })
})

describe('nameSizeClass', () => {
  it('leaves ordinary names at full size', () => {
    expect(nameSizeClass('Asha Rao')).toBe('')
  })

  it('steps down for long words and long names', () => {
    expect(nameSizeClass('Venkataraman')).toBe('c4-name--long')
    expect(nameSizeClass('Chakravartinarayan')).toBe('c4-name--xl')
  })
})
