import { DISTRICT_ZOOM, STATE_ZOOM } from './stateProgress'
import type { Map as Atlas } from 'maplibre-gl'
import { districts, regionProgress, palette } from '../../../shared/catalogue/atlas'

export const boundaryUrl =
  'https://raw.githubusercontent.com/datta07/INDIAN-SHAPEFILES/master/STATES/TAMIL%20NADU/TAMIL%20NADU_DISTRICTS.geojson'
export function normalize(data: import('geojson').FeatureCollection) {
  const features = data.features
    .filter((f) => ['Polygon', 'MultiPolygon'].includes(f.geometry?.type))
    .map((f) => {
      const props = f.properties ?? {}
      const name = String(
        Object.entries(props).find(
          ([k, v]) =>
            typeof v === 'string' &&
            /^(district(_n(ame)?)?|dt_?name|dist_?name|name(_2)?|dist|districtna|district_1)$/i.test(k),
        )?.[1] ?? '',
      ).trim()
      const region = districts.find((d) =>
        Object.values(props).some((v) => String(v).trim().toLowerCase() === d.name.toLowerCase()),
      )
      return {
        ...f,
        properties: {
          name: region?.name || name,
          id: region?.id || 'IN-TN-' + name.toLowerCase().replace(/ +/g, '-'),
        },
      }
    })
    .filter((f) => f.properties.name)
  if (!features.some((f) => f.properties.id === 'IN-TN-CBE') || features.length < 2)
    throw Error('Invalid district boundaries')
  return { type: 'FeatureCollection' as const, features }
}

// The upstream file is ~9 MB (3.4 MB gzipped) and GitHub lets browsers keep it for only five
// minutes, so a copy is kept in Cache Storage for a week rather than downloaded every visit.
const CACHE = 'charted-districts-v1'
const KEEP_MS = 7 * 864e5
async function fetchKept(url: string, signal: AbortSignal) {
  const store = 'caches' in globalThis ? await caches.open(CACHE).catch(() => undefined) : undefined
  const hit = await store?.match(url).catch(() => undefined)
  if (hit && Date.now() - Number(hit.headers.get('x-charted-saved') ?? 0) < KEEP_MS) return hit
  const res = await fetch(url, { signal })
  if (res.ok && store) {
    const body = await res.clone().blob()
    const headers = { 'content-type': 'application/json', 'x-charted-saved': String(Date.now()) }
    void store.put(url, new Response(body, { headers })).catch(() => {})
  }
  return res
}

async function load(signal: AbortSignal) {
  for (const url of ['/tn-districts.geojson', boundaryUrl]) {
    try {
      const res = url === boundaryUrl ? await fetchKept(url, signal) : await fetch(url, { signal })
      // A host with no local copy answers with the app's index.html: skip it without parsing.
      if (res.ok && !/html/.test(res.headers.get('content-type') ?? '')) return normalize(await res.json())
    } catch {
      if (signal.aborted) return
    }
  }
  throw Error('District boundaries unavailable')
}
export function stateInView(map: Atlas) {
  return map.getBounds().intersects([
    [76, 8],
    [80.5, 13.7],
  ])
}

export function watchDistricts(
  map: Atlas,
  report: (message: string) => void,
  onLoaded: (data: ReturnType<typeof normalize>) => void,
) {
  const controller = new AbortController()
  let busy = false
  function request() {
    if (busy || map.getZoom() < STATE_ZOOM || !stateInView(map)) return
    busy = true
    load(controller.signal)
      .then((data) => {
        if (!data || controller.signal.aborted) return
        const before = map
          .getStyle()
          .layers.find(
            (l) =>
              l.type === 'symbol' ||
              l.id === 'pins' ||
              (l.type === 'line' && /road|water|river|admin|transport|rail/i.test(l.id)),
          )?.id
        map.addSource('districts', {
          type: 'geojson',
          data,
          generateId: true,
          tolerance: 0.5,
          maxzoom: 13,
          attribution: 'Districts: datta07 / INDIAN-SHAPEFILES',
        })
        // Paint the state's districts as one continuous area at country scale.
        map.addLayer(
          {
            id: 'state-fill',
            source: 'districts',
            type: 'fill',
            minzoom: STATE_ZOOM,
            maxzoom: DISTRICT_ZOOM,
            paint: {
              'fill-color': palette[0],
              'fill-color-transition': { duration: 460 },
              'fill-antialias': false,
              'fill-opacity': 0.82,
            },
          },
          before,
        )
        map.addLayer(
          {
            id: 'district-fill',
            source: 'districts',
            type: 'fill',
            minzoom: DISTRICT_ZOOM,
            paint: {
              'fill-color': ['coalesce', ['feature-state', 'color'], '#B9B3A7'],
              'fill-opacity': [
                'interpolate',
                ['linear'],
                ['zoom'],
                DISTRICT_ZOOM,
                0.82,
                9,
                0.82,
                13,
                0.44,
                17,
                0.22,
              ],
            },
          },
          before,
        )
        map.addLayer(
          {
            id: 'district-edge',
            source: 'districts',
            type: 'line',
            minzoom: DISTRICT_ZOOM,
            paint: { 'line-color': '#54446B', 'line-width': 1, 'line-opacity': 0.7 },
          },
          before,
        )
        onLoaded(data)
        report('')
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          busy = false
          report('District outlines unavailable. Move the map to retry.')
        }
      })
  }
  map.on('moveend', request)
  request()
  return () => {
    controller.abort()
    map.off('moveend', request)
  }
}
export function paintDistricts(map: Atlas, visited: Set<string>) {
  if (!map.getSource('districts')) return
  const frames: number[] = []
  const seen = new Set<string | number>()
  for (const f of map.querySourceFeatures('districts')) {
    if (f.id === undefined || seen.has(f.id)) continue
    seen.add(f.id)
    const target = { source: 'districts', id: f.id }
    const color = regionProgress(f.properties.id, visited).color
    const from = map.getFeatureState(target).color as string | undefined
    if (!color || from === color) continue
    if (!from || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      map.setFeatureState(target, { color })
      continue
    }
    const start = performance.now()
    const tick = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - start) / 460))
      const blend = [1, 3, 5]
        .map((i) =>
          Math.round(parseInt(from.slice(i, i + 2), 16) * (1 - t) + parseInt(color.slice(i, i + 2), 16) * t)
            .toString(16)
            .padStart(2, '0'),
        )
        .join('')
      map.setFeatureState(target, { color: t === 1 ? color : '#' + blend })
      if (t < 1) frames.push(requestAnimationFrame(tick))
    }
    frames.push(requestAnimationFrame(tick))
  }
  return () => frames.forEach(cancelAnimationFrame)
}
