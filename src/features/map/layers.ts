import type { Map, GeoJSONSource } from 'maplibre-gl'
import { circlePoints } from '../../../shared/game/fog'
import type { LivePosition } from '../../lib/useExploration'
import type { Place } from './progress'

export function updatePosition(map: Map, position: LivePosition | null) {
  const ring = position ? circlePoints(position.lat, position.lng, Math.max(1, position.accuracyM)) : []
  const data = {
    type: 'FeatureCollection' as const,
    features: position
      ? [
          {
            type: 'Feature' as const,
            properties: {},
            geometry: { type: 'Point' as const, coordinates: [position.lng, position.lat] },
          },
          {
            type: 'Feature' as const,
            properties: {},
            geometry: { type: 'Polygon' as const, coordinates: [[...ring, ring[0]]] },
          },
        ]
      : [],
  }
  const src = map.getSource<GeoJSONSource>('live')
  if (src) {
    src.setData(data)
    return
  }
  map.addSource('live', { type: 'geojson', data })
  map.addLayer(
    {
      id: 'accuracy',
      source: 'live',
      type: 'fill',
      paint: { 'fill-color': '#2775be', 'fill-opacity': 0.16 },
    },
    'pins',
  )
  map.addLayer({
    id: 'location',
    source: 'live',
    type: 'circle',
    filter: ['==', ['geometry-type'], 'Point'],
    paint: {
      'circle-color': '#2775be',
      'circle-radius': 7,
      'circle-stroke-width': 2,
      'circle-stroke-color': 'white',
    },
  })
}

export function updateLayers(map: Map, places: Place[], selected?: string) {
  const data = {
    type: 'FeatureCollection' as const,
    features: places.map((p) => ({
      type: 'Feature' as const,
      properties: {
        id: p.markerId,
        visited: 'name' in p,
        label: 'name' in p ? p.name : p.label,
        selected: p.markerId === selected,
      },
      geometry: { type: 'Point' as const, coordinates: [p.lng, p.lat] },
    })),
  }
  const src = map.getSource<GeoJSONSource>('charted')
  if (src) {
    src.setData(data)
    return
  }
  map.addSource('charted', { type: 'geojson', data })
  map.addLayer({
    id: 'pins',
    source: 'charted',
    type: 'circle',
    minzoom: 8,
    paint: {
      'circle-radius': ['case', ['get', 'selected'], 10, 6],
      'circle-color': ['case', ['get', 'visited'], '#205C38', '#fffaf1'],
      'circle-stroke-color': ['case', ['get', 'visited'], '#fffaf1', '#925136'],
      'circle-stroke-width': 2,
    },
  })
  const fonts = map
    .getStyle()
    .layers.find(
      (l) =>
        l.type === 'symbol' &&
        Array.isArray(l.layout?.['text-font']) &&
        l.layout['text-font'].every((f) => typeof f === 'string'),
    )
  const font = fonts?.type === 'symbol' ? fonts.layout?.['text-font'] : undefined

  if (font)
    map.addLayer({
      id: 'site-labels',
      source: 'charted',
      type: 'symbol',
      minzoom: 10,
      layout: {
        'text-field': ['get', 'label'],
        'text-font': font,
        'text-size': 12,
        'text-offset': [0, 1],
        'text-anchor': 'top',
      },
      paint: { 'text-color': '#203e32', 'text-halo-color': '#fffaf1', 'text-halo-width': 1.5 },
    })
}
