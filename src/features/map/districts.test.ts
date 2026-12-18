import { it, expect, vi } from 'vitest'
import { normalize, paintDistricts } from './districts'
import { attractions, palette } from '../../../shared/catalogue/atlas'
import type { Map } from 'maplibre-gl'

it('keeps polygons independent, even across duplicate tile fragments', () => {
  const features = normalize({
    type: 'FeatureCollection',
    features: ['COIMBATORE', 'Erode'].map((DISTRICT) => ({
      type: 'Feature',
      properties: { DISTRICT },
      geometry: { type: 'Polygon', coordinates: [] },
    })),
  }).features
  const setFeatureState = vi.fn()
  const map = {
    getSource: () => true,
    querySourceFeatures: () => [...features, features[0]].map((f) => ({ ...f, id: features.indexOf(f) })),
    getFeatureState: () => ({}),
    setFeatureState,
  } as unknown as Map
  paintDistricts(map, new Set([attractions[0].id]))
  expect(setFeatureState).toHaveBeenCalledTimes(1)
  expect(setFeatureState).toHaveBeenCalledWith({ source: 'districts', id: 0 }, { color: palette[1] }) // one site of the pilot district: the 1-19% shade
})
it('rejects an HTML fallback or a missing pilot', () => {
  expect(() => normalize({ type: 'FeatureCollection', features: [] })).toThrow()
})
