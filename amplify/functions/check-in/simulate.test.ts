import { makeCatalogue } from '../_shared/catalogue'
import { ACHIEVEMENTS } from '../../../shared/game/achievements'
import { expect, it, vi } from 'vitest'
import { preview, simulate } from '../../../src/features/map/simulate'
import { attractions } from '../../../shared/catalogue/atlas'
import { buildGameMap } from './game-map'
import type { PlayerData } from '../../../src/lib/api'

it('restores local visits per user and leaves the server snapshot intact', () => {
  const store = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => store.get(k),
    setItem: (k: string, v: string) => store.set(k, v),
  })
  try {
    const snapshot = (): PlayerData => ({
      profile: null,
      map: buildGameMap(makeCatalogue(attractions, ACHIEVEMENTS, 'bundled'), [], [], 'test-key'),
      stamps: [],
      achievementIds: [],
    })
    const id = attractions[0].id
    simulate('test', id)
    const first = preview(snapshot(), 'test')
    simulate('test', id)
    const restored = preview(snapshot(), 'test')
    expect(restored.stamps).toEqual(first.stamps)
    expect(restored.stamps).toHaveLength(1)
    expect(restored.achievementIds).toEqual(['first-stamp'])
    expect(preview(snapshot(), 'other').stamps).toHaveLength(0)
    for (const a of attractions) simulate('test', a.id)
    const full = preview(snapshot(), 'test')
    expect(full.map.mysteries).toHaveLength(0)
    expect(full.achievementIds).toContain('atlas-in-tn-cbe-100')
    expect(new Set(full.achievementIds).size).toBe(6)
    expect(snapshot().map.discovered).toHaveLength(0)
  } finally {
    vi.unstubAllGlobals()
  }
})
