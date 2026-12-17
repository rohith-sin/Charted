import type { Map, ExpressionSpecification, GeoJSONSource } from 'maplibre-gl'
import { RARITIES, type Destination } from '../../../shared/types'
import { isoCodes, shade, type Progress } from './progress'

function pin(color: string, filled: boolean) {
  const canvas = document.createElement('canvas')
  canvas.width = 64
  canvas.height = 84
  const pen = canvas.getContext('2d')!
  const path = new Path2D('M32 80 C26 67 5 46 5 31 A27 27 0 1 1 59 31 C59 46 38 67 32 80Z')
  pen.fillStyle = filled ? '#b8512e' : '#fff8e9'
  pen.fill(path)
  pen.lineWidth = 4
  pen.strokeStyle = '#593e2c'
  pen.stroke(path)
  pen.beginPath()
  pen.arc(32, 31, 12, 0, 2 * Math.PI)
  pen.fillStyle = color
  pen.fill()
  pen.strokeStyle = filled ? '#fff8e9' : '#674635'
  pen.lineWidth = 3
  pen.stroke()
  return pen.getImageData(0, 0, 64, 84)
}

// Reuse only provider fills with a state identifier. Preserve the original layer,
// including its filters, country view, labels and boundary lines.
function shadeProviderFills(map: Map, stats: Progress) {
  const palette = Object.fromEntries(
    [...stats.states].flatMap(([code, s]) => isoCodes(code).map((iso) => [iso, shade(s.count, s.total)])),
  )
  const colors: ExpressionSpecification = [
    'coalesce',
    [
      'get',
      ['to-string', ['coalesce', ['get', 'iso_3166_2'], ['get', 'iso_3166-2'], ['get', 'ISO_3166_2'], '']],
      ['literal', palette],
    ],
    'transparent',
  ]
  for (const layer of map.getStyle().layers) {
    if (layer.type !== 'fill' || layer.id.startsWith('charted-') || !layer['source-layer']) continue
    if (!/admin|state|province|region|boundary/i.test(layer.id + ' ' + layer['source-layer'])) continue
    const id = 'charted-' + layer.id
    if (map.getLayer(id)) map.setPaintProperty(id, 'fill-color', colors)
    else
      map.addLayer(
        { ...layer, id, paint: { 'fill-color': colors, 'fill-opacity': 0.58, 'fill-antialias': false } },
        map.getStyle().layers.find((l) => l.type === 'symbol')?.id,
      )
  }
}

export function updateLayers(map: Map, places: readonly Destination[], stats: Progress, selected?: string) {
  shadeProviderFills(map, stats)
  const data = {
    type: 'FeatureCollection' as const,
    features: places.map((d) => ({
      type: 'Feature' as const,
      geometry: { type: 'Point' as const, coordinates: [d.lng, d.lat] },
      properties: {
        id: d.id,
        name: d.name,
        visited: stats.visited.has(d.id),
        selected: selected === d.id,
        icon: 'charted-' + d.rarity + (stats.visited.has(d.id) ? '-filled' : '-open'),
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
    for (const filled of [true, false]) {
      map.addImage('charted-' + rarity + (filled ? '-filled' : '-open'), pin(color, filled), {
        pixelRatio: 2,
      })
    }
  }
  map.addSource('charted', {
    type: 'geojson',
    data,
    cluster: true,
    clusterRadius: 32,
    clusterMaxZoom: 8,
    clusterProperties: { collected: ['+', ['case', ['get', 'visited'], 1, 0]] },
  })
  map.addLayer({
    id: 'glow',
    source: 'charted',
    type: 'circle',
    filter: ['any', ['==', ['get', 'visited'], true], ['>', ['coalesce', ['get', 'collected'], 0], 0]],
    paint: { 'circle-radius': 44, 'circle-color': '#468047', 'circle-blur': 0.8, 'circle-opacity': 0.52 },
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
