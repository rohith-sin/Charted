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
 * Slowly breathes the ice glow under trekking pins and the rings round mystery markers. Steps at
 * 10 fps (not every frame) and only while one of them is on screen and the page is visible;
 * static under reduced motion. Returns stop().
 */
export function pulseGlow(map: Map, isActive: () => boolean) {
  if (reducedMotion()) return () => {}
  const start = performance.now()
  let tick = 0
  const visible = { 'trek-glow': false, 'mystery-pulse': false }
  let moving = false
  const timer = setInterval(() => {
    if (!map.style) return
    if (document.hidden || !isActive()) {
      // Paused (hidden, mid-gesture, idle, or a device that can't afford it): leave the rings
      // as their still selves, not frozen half-faded, and draw nothing more.
      if (moving) settle(map)
      moving = false
      return
    }
    moving = true
    if (tick++ % 10 === 0)
      for (const id of Object.keys(visible) as (keyof typeof visible)[])
        visible[id] = !!map.getLayer(id) && map.queryRenderedFeatures({ layers: [id] }).length > 0
    const t = performance.now() - start
    if (visible['trek-glow']) {
      const k = 0.5 - 0.5 * Math.cos((t / 2600) * 2 * Math.PI)
      map.setPaintProperty('trek-glow', 'circle-opacity', 0.5 + 0.4 * k)
      map.setPaintProperty('trek-glow', 'circle-radius', 20 + 9 * k)
    }
    if (visible['mystery-pulse']) {
      // A ring that swells and fades, then starts again.
      const k = (t % 2400) / 2400
      map.setPaintProperty('mystery-pulse', 'circle-radius', ['interpolate', ['linear'], ['zoom'], 2.5, 3 + 7 * k, 8, 7 + 12 * k])
      map.setPaintProperty('mystery-pulse', 'circle-stroke-opacity', 0.75 * (1 - k))
    }
  }, 100)
  return () => clearInterval(timer)
}

/** The rings' still look: the paint they were added with in updateLayers. */
function settle(map: Map) {
  if (map.getLayer('trek-glow')) {
    map.setPaintProperty('trek-glow', 'circle-opacity', 0.75)
    map.setPaintProperty('trek-glow', 'circle-radius', 24)
  }
  if (map.getLayer('mystery-pulse')) {
    map.setPaintProperty('mystery-pulse', 'circle-radius', ['interpolate', ['linear'], ['zoom'], 2.5, 6, 8, 12])
    map.setPaintProperty('mystery-pulse', 'circle-stroke-opacity', 0.55)
  }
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
          rarity: 'name' in p ? p.rarity : null,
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
  // Undiscovered places as points, for the pulsing markers at mid zoom. A mystery's point is the
  // centre of its search area, which the server offsets from the place: never the place itself.
  const mysteries = {
    type: 'FeatureCollection' as const,
    features: places
      .filter((p) => !('name' in p))
      .map((p) => ({
        type: 'Feature' as const,
        properties: { id: p.markerId },
        geometry: { type: 'Point' as const, coordinates: [p.lng, p.lat] },
      })),
  }
  const src = map.getSource<GeoJSONSource>('charted')
  if (src) {
    map.getSource<GeoJSONSource>('areas')?.setData(areas)
    map.getSource<GeoJSONSource>('mystery-points')?.setData(mysteries)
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
  map.addSource('mystery-points', { type: 'geojson', data: mysteries })
  const rarity = (name: string, fallback: string) => token(name, fallback)
  const rarityColor = [
    'match', ['get', 'rarity'],
    'LEGENDARY', rarity('--r-legendary', '#f0c674'),
    'EPIC', rarity('--r-epic', '#ff8a5c'),
    'RARE', rarity('--r-rare', '#4fc3d6'),
    'UNCOMMON', rarity('--r-uncommon', '#6fd39a'),
    rarity('--r-common', '#9aa4bd'),
  ]
  // Explored ground: a soft light under each discovery at country zoom, so charted regions glow.
  map.addLayer({
    id: 'charted-glow',
    source: 'charted',
    type: 'circle',
    minzoom: 2,
    maxzoom: 9,
    filter: ['==', ['get', 'visited'], true],
    paint: {
      'circle-color': token('--sage-ink', '#93d4c0'),
      'circle-radius': ['interpolate', ['linear'], ['zoom'], 2, 8, 5, 18, 8, 34],
      'circle-opacity': ['interpolate', ['linear'], ['zoom'], 2, 0.3, 8, 0.18],
      'circle-blur': 1,
    },
  })
  // Mystery markers from the India view down to zoom 8: a pulsing ring and a "?". From zoom 8 the
  // dashed search-area circle takes over.
  map.addLayer({
    id: 'mystery-pulse',
    source: 'mystery-points',
    type: 'circle',
    minzoom: 2.5,
    maxzoom: 8,
    paint: {
      'circle-radius': ['interpolate', ['linear'], ['zoom'], 2.5, 6, 8, 12],
      'circle-color': 'rgba(0,0,0,0)',
      'circle-stroke-color': terracotta,
      'circle-stroke-width': 1.5,
      'circle-stroke-opacity': 0.55,
    },
  })
  map.addLayer({
    id: 'mystery-dot',
    source: 'mystery-points',
    type: 'circle',
    minzoom: 2.5,
    maxzoom: 8,
    paint: {
      // Hollow, so a mystery never looks like a discovered (solid, rarity-coloured) place.
      'circle-radius': ['interpolate', ['linear'], ['zoom'], 2.5, 2.5, 8, 4.5],
      'circle-color': '#0b1230',
      'circle-stroke-color': terracotta,
      'circle-stroke-width': 1.75,
    },
  })
  // Discovered places from the India view down to zoom 8, coloured by rarity. Then 'pins' takes over.
  map.addLayer({
    id: 'pins-far',
    source: 'charted',
    type: 'circle',
    minzoom: 2.5,
    maxzoom: 8,
    filter: ['==', ['get', 'visited'], true],
    paint: {
      'circle-radius': ['interpolate', ['linear'], ['zoom'], 2.5, 3.5, 5, 5.5, 8, 7],
      'circle-color': rarityColor as never,
      'circle-stroke-color': '#fffaf1',
      'circle-stroke-width': 1.5,
    },
  })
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
      'circle-color': ['case', ['get', 'visited'], '#4C197F', '#fffaf1'],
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

/**
 * The map half of a discovery: a disc of fog over the place that dissolves outward, its edge
 * glowing as it goes, then a soft charted glow where it was. Drawn in its own source above the
 * search areas and below the pins, so the new pin shows through. About 30 fps for `ms`, then
 * the layers are removed. Under reduced motion it does nothing (the pin is simply there).
 * Returns stop(), which also removes the layers.
 */
export function revealFog(map: Map, at: { lat: number; lng: number }, radiusM: number, ms = 2200) {
  if (reducedMotion() || !map.style) return () => {}
  const outer = radiusM * 1.35
  const ringAt = (r: number) => {
    const ring = circlePoints(at.lat, at.lng, Math.max(1, r))
    return [...ring, ring[0]]
  }
  const shape = (k: number) => {
    const hole = outer * k
    const fog: number[][][] = [ringAt(outer)]
    if (hole > 1) fog.push([...ringAt(hole)].reverse())
    return {
      type: 'FeatureCollection' as const,
      features: [
        { type: 'Feature' as const, properties: { part: 'fog' }, geometry: { type: 'Polygon' as const, coordinates: fog } },
        { type: 'Feature' as const, properties: { part: 'edge' }, geometry: { type: 'LineString' as const, coordinates: ringAt(Math.max(hole, 1)) } },
      ],
    }
  }
  stopReveal(map)
  const before = map.getLayer('pins-far') ? 'pins-far' : map.getLayer('pins') ? 'pins' : undefined
  map.addSource('reveal', { type: 'geojson', data: shape(0) })
  map.addLayer({
    id: 'reveal-fog', type: 'fill', source: 'reveal', filter: ['==', ['get', 'part'], 'fog'],
    paint: { 'fill-color': '#c9d3e6', 'fill-opacity': 0.8, 'fill-antialias': true },
  }, before)
  map.addLayer({
    id: 'reveal-edge', type: 'line', source: 'reveal', filter: ['==', ['get', 'part'], 'edge'],
    paint: { 'line-color': token('--ice', '#8fd3ff'), 'line-width': 3, 'line-blur': 2, 'line-opacity': 0.9 },
  }, before)
  const start = performance.now()
  let done = false
  const timer = setInterval(() => {
    if (!map.getSource('reveal')) return finish()
    const k = Math.min(1, (performance.now() - start) / ms)
    const eased = 1 - (1 - k) ** 3
    map.getSource<GeoJSONSource>('reveal')?.setData(shape(eased))
    map.setPaintProperty('reveal-fog', 'fill-opacity', 0.8 * (1 - k) ** 1.5)
    map.setPaintProperty('reveal-edge', 'line-opacity', 0.9 * (1 - k))
    if (k >= 1) finish()
  }, 33)
  function finish() {
    if (done) return
    done = true
    clearInterval(timer)
    stopReveal(map)
  }
  return finish
}

function stopReveal(map: Map) {
  if (!map.style) return
  for (const id of ['reveal-edge', 'reveal-fog']) if (map.getLayer(id)) map.removeLayer(id)
  if (map.getSource('reveal')) map.removeSource('reveal')
}
