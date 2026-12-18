import type { Map, GeoJSONSource, LngLatBounds } from 'maplibre-gl'
import { RARITIES, type DiscoveredPlace, type GameMap, type MysteryMarker } from '../../../shared/types'
import { fogOfWar, circlePoints, type FogFeature } from '../../../shared/game/fog'
import type { LivePosition } from '../../lib/useExploration'
import type { Place } from './progress'
import { adventureBadges, badgeLine } from './adventure'

/** A design token's value (DESIGN.md), with a fallback for when CSS hasn't loaded. */
function token(name: string, fallback: string) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback
}

// The fog only changes when discoveries change, not on every search keystroke.
const fogCache = new WeakMap<readonly DiscoveredPlace[], { radius: number; fog: FogFeature }>()
function fogFor(game: GameMap): FogFeature {
  const hit = fogCache.get(game.discovered)
  if (hit && hit.radius === game.revealRadiusM) return hit.fog
  const fog = fogOfWar(game.discovered, game.revealRadiusM)
  fogCache.set(game.discovered, { radius: game.revealRadiusM, fog })
  return fog
}

// P2: the base map's own point-of-interest labels would name a landmark sitting inside a "?"
// search area. These layers are hidden while any undiscovered search area is in view. Matched by
// layer id or source layer, since style layer names aren't a stable contract.
const POI_LAYER = /poi|point[-_ ]?of[-_ ]?interest|landmark|attraction|tourism|monument|historic|place[-_]?of[-_]?worship/i

export function poiLayerIds(map: Map): string[] {
  return map.getStyle().layers
    .filter((l) => l.type === 'symbol' && POI_LAYER.test(`${l.id} ${'source-layer' in l ? (l['source-layer'] ?? '') : ''}`))
    .map((l) => l.id)
}

/** Whether a search area overlaps the visible bounds. */
function areaInView(m: MysteryMarker, b: LngLatBounds) {
  const dLat = m.radiusM / 111_320
  const dLng = m.radiusM / (111_320 * Math.cos((m.lat * Math.PI) / 180))
  return m.lat + dLat >= b.getSouth() && m.lat - dLat <= b.getNorth() && m.lng + dLng >= b.getWest() && m.lng - dLng <= b.getEast()
}

/** Hides POI labels while a mystery's search area is on screen; shows them otherwise. */
export function guardMysteries(map: Map, mysteries: readonly MysteryMarker[], poiIds: readonly string[]) {
  const bounds = map.getBounds()
  const hide = mysteries.some((m) => areaInView(m, bounds))
  const want = hide ? 'none' : 'visible'
  for (const id of poiIds) {
    // Runs on every camera frame: only touch the style when the value actually changes.
    if (map.getLayer(id) && (map.getLayoutProperty(id, 'visibility') ?? 'visible') !== want) map.setLayoutProperty(id, 'visibility', want)
  }
}

function pin(color: string, filled: boolean) {
  const canvas = document.createElement('canvas')
  canvas.width = 64
  canvas.height = 84
  const pen = canvas.getContext('2d')!
  const path = new Path2D('M32 80 C26 67 5 46 5 31 A27 27 0 1 1 59 31 C59 46 38 67 32 80Z')
  const cream = token('--surface', '#fbf7ec')
  pen.fillStyle = token('--terracotta', '#c95c33')
  pen.fill(path)
  pen.lineWidth = 4
  pen.strokeStyle = filled ? color : cream
  pen.stroke(path)
  if (!filled) {
    pen.font = 'bold 44px Georgia'
    pen.textAlign = 'center'
    pen.fillStyle = cream
    pen.fillText('?', 32, 46)
    return pen.getImageData(0, 0, 64, 84)
  }
  pen.beginPath()
  pen.arc(32, 31, 12, 0, 2 * Math.PI)
  pen.fillStyle = color
  pen.fill()
  pen.strokeStyle = cream
  pen.lineWidth = 3
  pen.stroke()
  return pen.getImageData(0, 0, 64, 84)
}

/** A trekking or snow place: an ice-blue pin with a snow-capped mountain, ringed in its rarity colour. */
function trekPin(color: string) {
  const canvas = document.createElement('canvas')
  canvas.width = 64
  canvas.height = 84
  const pen = canvas.getContext('2d')!
  const path = new Path2D('M32 80 C26 67 5 46 5 31 A27 27 0 1 1 59 31 C59 46 38 67 32 80Z')
  const ice = pen.createLinearGradient(0, 4, 0, 60)
  ice.addColorStop(0, token('--snow', '#f2f9ff'))
  ice.addColorStop(1, token('--ice', '#8fd3ff'))
  pen.fillStyle = ice
  pen.fill(path)
  pen.lineWidth = 4
  pen.strokeStyle = color
  pen.stroke(path)
  const night = token('--night', '#0b1330')
  pen.fillStyle = night
  pen.fill(new Path2D('M13 44 L27 19 L35 32 L40 25 L51 44 Z'))
  pen.fillStyle = token('--snow', '#f2f9ff')
  pen.fill(new Path2D('M27 19 L31.6 27.3 L28.4 25.8 L25.6 28 L22.6 26.8 Z'))
  return pen.getImageData(0, 0, 64, 84)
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
      paint: { 'fill-color': token('--you', '#2f5d62'), 'fill-opacity': 0.16 },
    },
    'clusters',
  )
  map.addLayer({
    id: 'location',
    source: 'live',
    type: 'circle',
    filter: ['==', ['geometry-type'], 'Point'],
    paint: {
      'circle-color': token('--you', '#2f5d62'),
      'circle-radius': 7,
      'circle-stroke-width': 2,
      'circle-stroke-color': 'white',
    },
  })
}

// MapLibre needs a concrete colour with the token's alpha applied once.
function fogColor() {
  const pen = document.createElement('canvas').getContext('2d')!
  pen.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--fog').trim()
  return pen.fillStyle
}

// The refreshed map already has the full hole. Fade a temporary ring over it.
export function dissolveFog(map: Map, place: Place, radius: number) {
  const id = 'discovery-fog'
  function ring(r: number) {
    const points = circlePoints(place.lat, place.lng, r)
    return [...points, points[0]]
  }
  const outer = ring(radius)
  const data = (progress: number) => ({
    type: 'Polygon' as const,
    coordinates: [outer, ring(Math.max(1, radius * progress)).reverse()],
  })
  map.addSource(id, { type: 'geojson', data: data(0) })
  map.addLayer({
    id, source: id, type: 'fill',
    paint: { 'fill-color': fogColor(), 'fill-opacity-transition': { duration: 0, delay: 0 } },
  }, 'fog')
  const source = map.getSource<GeoJSONSource>(id)!
  const start = performance.now()
  const timer = setInterval(() => {
    const progress = (performance.now() - start) / 1100
    if (progress >= 1 || !map.style || map.getSource(id) !== source) return stop()
    source.setData(data(progress))
    map.setPaintProperty(id, 'fill-opacity', 1 - progress)
  }, 40)
  function stop() {
    clearInterval(timer)
    if (!map.style || map.getSource(id) !== source) return
    map.removeLayer(id)
    map.removeSource(id)
  }
  return stop
}

export function updateLayers(map: Map, places: Place[], game: GameMap, selected?: string) {
  const fog = fogFor(game)
  const existing = map.getSource<GeoJSONSource>('fog')
  if (existing) existing.setData(fog)
  else {
    map.addSource('fog', { type: 'geojson', data: fog })
    map.addLayer(
      {
        id: 'fog',
        type: 'fill',
        source: 'fog',
        paint: {
          'fill-color': fogColor(),
          // Thin from orbit, so the whole Earth reads as a planet; full strength once you're over India.
          'fill-opacity': ['interpolate', ['linear'], ['zoom'], 1.5, 0.3, 4.5, 1],
        },
      },
      map.getStyle().layers.find((l) => l.type === 'symbol')?.id,
    )
  }
  const data = {
    type: 'FeatureCollection' as const,
    features: places.map((d) => {
      const badges = adventureBadges(d)
      return {
        type: 'Feature' as const,
        geometry: { type: 'Point' as const, coordinates: [d.lng, d.lat] },
        properties: {
          id: d.markerId,
          name: 'name' in d ? d.name : '',
          visited: 'name' in d,
          selected: selected === d.markerId,
          adventure: badges.length > 0,
          badges: badgeLine(badges),
          icon: 'rarity' in d ? (badges.length ? 'trek-' : 'charted-') + d.rarity : 'mystery',
        },
      }
    }),
  }
  // "?" search areas: the place is somewhere inside each circle (never its true position).
  const areas = {
    type: 'FeatureCollection' as const,
    features: places.filter((d) => !('name' in d)).map((d) => {
      const ring = circlePoints(d.lat, d.lng, d.radiusM)
      return {
        type: 'Feature' as const,
        properties: { id: d.markerId, selected: selected === d.markerId },
        geometry: { type: 'Polygon' as const, coordinates: [[...ring, ring[0]]] },
      }
    }),
  }
  const areaSource = map.getSource<GeoJSONSource>('areas')
  const source = map.getSource<GeoJSONSource>('charted')
  if (source && areaSource) {
    areaSource.setData(areas)
    source.setData(data)
    return
  }
  const terracotta = token('--terracotta', '#c95c33')
  map.addSource('areas', { type: 'geojson', data: areas })
  map.addLayer({
    id: 'areas-fill', type: 'fill', source: 'areas', minzoom: 8,
    paint: { 'fill-color': terracotta, 'fill-opacity': ['case', ['get', 'selected'], 0.16, 0.07] },
  })
  map.addLayer({
    id: 'areas-line', type: 'line', source: 'areas', minzoom: 8,
    paint: { 'line-color': terracotta, 'line-width': 1.5, 'line-dasharray': [3, 2], 'line-opacity': 0.8 },
  })
  const css = getComputedStyle(map.getContainer())
  for (const rarity of RARITIES) {
    const color = css.getPropertyValue('--r-' + rarity.toLowerCase()).trim()
    map.addImage('charted-' + rarity, pin(color, true), { pixelRatio: 2 })
    map.addImage('trek-' + rarity, trekPin(color), { pixelRatio: 2 })
  }
  map.addImage('mystery', pin('', false), { pixelRatio: 2 })
  map.addSource('charted', {
    type: 'geojson',
    data,
    cluster: true,
    clusterRadius: 32,
    clusterMaxZoom: 8,
    clusterProperties: { collected: ['+', ['case', ['get', 'visited'], 1, 0]] },
  })
  map.addLayer({
    id: 'clusters',
    type: 'circle',
    source: 'charted',
    filter: ['has', 'point_count'],
    paint: {
      'circle-radius': 19,
      'circle-color': ['case', ['>', ['get', 'collected'], 0], token('--forest', '#404f3d'), token('--terracotta-ink', '#a94e2c')],
      'circle-stroke-color': token('--surface', '#fbf7ec'),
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
  const text = font ? { 'text-font': font } : {}
  map.addLayer({
    id: 'counts',
    type: 'symbol',
    source: 'charted',
    filter: ['has', 'point_count'],
    layout: {
      ...text,
      'text-field': '{point_count_abbreviated}',
      'text-size': 15,
      'text-allow-overlap': true,
    },
    paint: { 'text-color': token('--surface', '#fbf7ec') },
  })
  // Ice glow behind trekking and snow pins, centred on the pin's head (pins are bottom-anchored).
  map.addLayer({
    id: 'trek-glow',
    type: 'circle',
    source: 'charted',
    filter: ['all', ['!', ['has', 'point_count']], ['==', ['get', 'adventure'], true]],
    paint: {
      'circle-color': token('--ice', '#8fd3ff'),
      'circle-radius': 24,
      'circle-blur': 1,
      'circle-opacity': 0.75,
      'circle-pitch-alignment': 'viewport',
      'circle-translate': [0, -24],
      'circle-translate-anchor': 'viewport',
    },
  })
  map.addLayer({
    id: 'pins',
    type: 'symbol',
    source: 'charted',
    filter: ['!', ['has', 'point_count']],
    layout: {
      'icon-image': ['get', 'icon'],
      'icon-anchor': 'bottom',
      'icon-allow-overlap': true,
      'icon-size': ['case', ['get', 'selected'], 1.25, 0.82],
      'symbol-sort-key': ['case', ['get', 'selected'], 2, ['get', 'visited'], 1, 0],
    },
  })
  map.addLayer({
    id: 'names',
    type: 'symbol',
    source: 'charted',
    minzoom: 9,
    layout: {
      ...text,
      'text-field': ['get', 'name'],
      'text-anchor': 'top',
      'text-offset': [0, 0.3],
      'text-size': 14,
    },
    paint: { 'text-color': token('--ink', '#2e2e25'), 'text-halo-color': token('--surface', '#fbf7ec'), 'text-halo-width': 2 },
  })
}
