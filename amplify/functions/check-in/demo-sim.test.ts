import { expect, it } from 'vitest'
import { attractions } from '../../../shared/catalogue/atlas'
import { DESTINATIONS } from '../../../shared/catalogue/destinations'
import { distanceM } from '../../../shared/game/geo'
import { MOCK_DESTINATIONS } from '../../../src/features/demo/mockDestinations'

// Demo Simulation Mode's mock places live in the app bundle, so they must not reveal anything about
// the real (hidden) catalogue: no shared ids or names, and nowhere near a real destination.
// Here rather than in src/ because only server-side code may import the catalogue.
it('demo simulation uses only fictional places, far from every real destination', () => {
  const real = [...DESTINATIONS, ...attractions]
  expect(MOCK_DESTINATIONS.length).toBeGreaterThanOrEqual(2)
  for (const m of MOCK_DESTINATIONS) {
    expect(real.some((d) => d.id === m.id || d.name === m.name)).toBe(false)
    const nearest = Math.min(...real.map((d) => distanceM(m.lat, m.lng, d.lat, d.lng)))
    expect(nearest, `${m.id} is ${Math.round(nearest)} m from a real destination`).toBeGreaterThan(5_000)
  }
})
