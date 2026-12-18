import { it, expect, vi } from 'vitest'
import { STATE_ZOOM, DISTRICT_ZOOM } from './stateProgress'
import { normalize, paintDistricts, watchDistricts } from './districts'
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

it('uses complementary zoom ranges and a single district source for Tamil Nadu', async () => {
  const addLayer = vi.fn()
  const loaded = vi.fn()
  const map = {
    on: vi.fn(),
    off: vi.fn(),
    getZoom: () => STATE_ZOOM,
    getBounds: () => ({ intersects: () => true }),
    getStyle: () => ({ layers: [] }),
    addSource: vi.fn(),
    addLayer,
  } as unknown as Map
  const data = {
    type: 'FeatureCollection',
    features: ['Coimbatore', 'Erode'].map((DISTRICT) => ({
      type: 'Feature',
      properties: { DISTRICT },
      geometry: { type: 'Polygon', coordinates: [] },
    })),
  }
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => ({ ok: true, headers: new Headers({ 'content-type': 'application/json' }), json: async () => data })),
  )
  const stop = watchDistricts(map, vi.fn(), loaded)
  try {
    await vi.waitFor(() => expect(loaded).toHaveBeenCalledOnce())
    expect(map.addSource).toHaveBeenCalledTimes(1)
    expect(addLayer.mock.calls[0][0]).toMatchObject({
      id: 'state-fill',
      source: 'districts',
      minzoom: STATE_ZOOM,
      maxzoom: DISTRICT_ZOOM,
    })
    expect(addLayer.mock.calls[1][0]).toMatchObject({
      id: 'district-fill',
      source: 'districts',
      minzoom: DISTRICT_ZOOM,
    })
  } finally {
    stop()
    vi.unstubAllGlobals()
  }
})
