import type { MysteryMarker } from '../../../shared/types'
import type { LngLatBounds } from 'maplibre-gl'
import { adventureBadges, badgeLine } from './adventure'
import type { Map, GeoJSONSource } from 'maplibre-gl'
import { circlePoints } from '../../../shared/game/circles'
import type { LivePosition } from '../../lib/useExploration'
import type { Place } from './progress'

function token(name: string, fallback: string) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback
}
const POI_LAYER =
  /poi|point[-_ ]?of[-_ ]?interest|landmark|attraction|tourism|monument|historic|place[-_]?of[-_]?worship/i

export function poiLayerIds(map: Map): string[] {
  return map
    .getStyle()
    .layers.filter(
      (l) =>
        l.type === 'symbol' &&
        POI_LAYER.test(`${l.id} ${'source-layer' in l ? (l['source-layer'] ?? '') : ''}`),
    )
    .map((l) => l.id)
}

/** Whether a search area overlaps the visible bounds. */
function areaInView(m: MysteryMarker, b: LngLatBounds) {
  const dLat = m.radiusM / 111_320
  const dLng = m.radiusM / (111_320 * Math.cos((m.lat * Math.PI) / 180))
  return (
    m.lat + dLat >= b.getSouth() &&
    m.lat - dLat <= b.getNorth() &&
    m.lng + dLng >= b.getWest() &&
    m.lng - dLng <= b.getEast()
  )
}

/** Hides POI labels while a mystery's search area is on screen; shows them otherwise. */
export function guardMysteries(map: Map, mysteries: readonly MysteryMarker[], poiIds: readonly string[]) {
  const bounds = map.getBounds()
  const hide = mysteries.some((m) => areaInView(m, bounds))
  const want = hide ? 'none' : 'visible'
  for (const id of poiIds) {
    // Runs on every camera frame: only touch the style when the value actually changes.
    if (map.getLayer(id) && (map.getLayoutProperty(id, 'visibility') ?? 'visible') !== want)
      map.setLayoutProperty(id, 'visibility', want)
  }
}

const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Slowly breathes the ice glow under trekking pins. Steps at 10 fps (not every frame) and only
 * while a glow is on screen and the page is visible; static under reduced motion. Returns stop().
 */
export function pulseGlow(map: Map, isActive: () => boolean) {
  if (reducedMotion()) return () => {}
  const start = performance.now()
  let tick = 0
  let visible = false
  const timer = setInterval(() => {
    if (document.hidden || !isActive() || !map.style || !map.getLayer('trek-glow')) return
    if (tick++ % 10 === 0) visible = map.queryRenderedFeatures({ layers: ['trek-glow'] }).length > 0
    if (!visible) return
    const k = 0.5 - 0.5 * Math.cos(((performance.now() - start) / 2600) * 2 * Math.PI)
    map.setPaintProperty('trek-glow', 'circle-opacity', 0.5 + 0.4 * k)
    map.setPaintProperty('trek-glow', 'circle-radius', 20 + 9 * k)
  }, 100)
  return () => clearInterval(timer)
}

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
    features: places
      .filter((p) => 'name' in p || p.label)
      .map((p) => ({
        type: 'Feature' as const,
        properties: {
          id: p.markerId,
          adventure: adventureBadges(p).length > 0,
          badges: badgeLine(adventureBadges(p)),
          visited: 'name' in p,
          label: 'name' in p ? p.name : p.label,
          selected: p.markerId === selected,
        },
        geometry: { type: 'Point' as const, coordinates: [p.lng, p.lat] },
      })),
  }
  const areas = {
    type: 'FeatureCollection' as const,
    features: places
      .filter((d) => !('name' in d) && !d.label)
      .map((d) => {
        const ring = circlePoints(d.lat, d.lng, d.radiusM)
        return {
          type: 'Feature' as const,
          properties: { id: d.markerId, selected: selected === d.markerId },
          geometry: { type: 'Polygon' as const, coordinates: [[...ring, ring[0]]] },
        }
      }),
  }
  const src = map.getSource<GeoJSONSource>('charted')
  if (src) {
    map.getSource<GeoJSONSource>('areas')?.setData(areas)
    src.setData(data)
    return
  }
  const terracotta = token('--terracotta', '#c95c33')
  map.addSource('areas', { type: 'geojson', data: areas })
  map.addLayer({
    id: 'areas-fill',
    type: 'fill',
    source: 'areas',
    minzoom: 8,
    paint: { 'fill-color': terracotta, 'fill-opacity': ['case', ['get', 'selected'], 0.16, 0.07] },
  })
  map.addLayer({
    id: 'areas-line',
    type: 'line',
    source: 'areas',
    minzoom: 8,
    paint: { 'line-color': terracotta, 'line-width': 1.5, 'line-dasharray': [3, 2], 'line-opacity': 0.8 },
  })
  map.addSource('charted', { type: 'geojson', data })
  map.addLayer({
    id: 'trek-glow',
    source: 'charted',
    type: 'circle',
    minzoom: 8,
    filter: ['==', ['get', 'adventure'], true],
    paint: {
      'circle-color': token('--ice', '#8fd3ff'),
      'circle-radius': 24,
      'circle-opacity': 0.75,
      'circle-blur': 1,
    },
  })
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
