import type { Map, GeoJSONSource } from 'maplibre-gl'
import { RARITIES, type GameMap } from '../../../shared/types'
import { fogOfWar, circlePoints } from '../../../shared/game/fog'
import type { LivePosition } from '../../lib/useExploration'
import type { Place } from './progress'

function pin(color: string, filled: boolean) {
  const canvas = document.createElement('canvas')
  canvas.width = 64
  canvas.height = 84
  const pen = canvas.getContext('2d')!
  const path = new Path2D('M32 80 C26 67 5 46 5 31 A27 27 0 1 1 59 31 C59 46 38 67 32 80Z')
  pen.fillStyle = '#b8512e'
  pen.fill(path)
  pen.lineWidth = 4
  pen.strokeStyle = filled ? color : '#fff8e9'
  pen.stroke(path)
  if (!filled) {
    pen.font = 'bold 44px Georgia'
    pen.textAlign = 'center'
    pen.fillStyle = '#fff8e9'
    pen.fillText('?', 32, 46)
    return pen.getImageData(0, 0, 64, 84)
  }
  pen.beginPath()
  pen.arc(32, 31, 12, 0, 2 * Math.PI)
  pen.fillStyle = color
  pen.fill()
  pen.strokeStyle = filled ? '#fff8e9' : '#674635'
  pen.lineWidth = 3
  pen.stroke()
  return pen.getImageData(0, 0, 64, 84)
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
    'clusters',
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
  const fog = fogOfWar(game.discovered, game.revealRadiusM)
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
        },
      },
      map.getStyle().layers.find((l) => l.type === 'symbol')?.id,
    )
  }
  const data = {
    type: 'FeatureCollection' as const,
    features: places.map((d) => ({
      type: 'Feature' as const,
      geometry: { type: 'Point' as const, coordinates: [d.lng, d.lat] },
      properties: {
        id: d.markerId,
        name: 'name' in d ? d.name : '',
        visited: 'name' in d,
        selected: selected === d.markerId,
        icon: 'rarity' in d ? 'charted-' + d.rarity : 'mystery',
      },
    })),
  }
  const source = map.getSource<GeoJSONSource>('charted')
  if (source) {
    source.setData(data)
    return
  }
  const css = getComputedStyle(map.getContainer())
  for (const rarity of RARITIES) {
    const color = css.getPropertyValue('--r-' + rarity.toLowerCase()).trim()
    map.addImage('charted-' + rarity, pin(color, true), { pixelRatio: 2 })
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
      'circle-color': ['case', ['>', ['get', 'collected'], 0], '#40593a', '#924426'],
      'circle-stroke-color': '#fff8e9',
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
    paint: { 'text-color': '#ffffff' },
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
    paint: { 'text-color': '#302b20', 'text-halo-color': '#fff9e9', 'text-halo-width': 2 },
  })
}
