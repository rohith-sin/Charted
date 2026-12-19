import { stateProgress, type StateProgress } from './stateProgress'
import { watchDistricts, paintDistricts, stateInView } from './districts'
import { memo, useEffect, useEffectEvent, useRef, useState } from 'react'
import { Map, Popup, NavigationControl, LngLatBounds } from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import type { DiscoveredPlace, GameMap, MysteryMarker } from '../../../shared/types'
import type { LivePosition } from '../../lib/useExploration'
import { INDIA_BOUNDS, INDIA_LOCK_ZOOM, MAP_MIN_ZOOM, MAP_MAX_ZOOM, mapStyleUrl } from '../../lib/config'
import { guardMysteries, poiLayerIds, pulseGlow, revealFog, updateLayers, updatePosition } from './layers'
import { REVEAL_RADIUS_M } from '../../../shared/game/circles'
import { highlightStates, tuneBasemap } from './basemap'
import { MapSkeleton } from './MapSkeleton'
import { visibleState, type Place } from './progress'
import { isDesktop, qualityFor, setMapQuality, useMapQuality, watchFrameRate } from './quality'

export type Camera =
  | { district: readonly [number, number, number, number] }
  | { state: string }
  | { place: MysteryMarker }
  | { position: [number, number] }
  | { world: true }

// A brighter blue rim of atmosphere round the globe, fading out as you zoom into India.
const SKY = {
  'sky-color': '#0a1233',
  'horizon-color': '#7fb8ff',
  'fog-color': '#0d1a40',
  'sky-horizon-blend': 0.6,
  'horizon-fog-blend': 0.5,
  'fog-ground-blend': 0.9,
  'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 1, 4, 0.85, 7, 0],
} as const

interface Props {
  active?: boolean
  places: Place[]
  game: GameMap
  onDistrict: (id: string, name: string) => void
  onStateProgress: (progress: StateProgress) => void
  onZoom?: (z: number) => void
  position: LivePosition | null
  selected?: string
  camera: Camera
  onSelect: (d: MysteryMarker) => void
  onRegion: (code: string) => void
  onFailure: () => void
  /** A place discovered since the map last showed it: fly there and clear its fog, then onRevealed(). */
  reveal?: DiscoveredPlace
  onRevealed?: (markerId: string) => void
}

export default memo(MapCanvas)

function MapCanvas({
  active = true,
  places,
  game,
  onDistrict,
  onZoom,
  onStateProgress,
  position,
  selected,
  camera,
  onSelect,

  onRegion,
  onFailure,
  reveal,
  onRevealed,
}: Props) {
  const revealed = useEffectEvent((id: string) => onRevealed?.(id))
  const privateAreas = useEffectEvent(() => game.mysteries.filter((m) => !m.label))
  const pois = useRef<string[]>([])
  const isActive = useRef(active)
  useEffect(() => {
    isActive.current = active
  }, [active])
  const district = useEffectEvent(onDistrict)
  const zoom = useEffectEvent((z: number) => onZoom?.(z))
  const [warning, report] = useState('')
  const root = useRef<HTMLDivElement>(null)
  const [ready, setReady] = useState<Map>()
  const choose = useEffectEvent(onSelect)
  const all = useEffectEvent(() => [...game.discovered, ...game.mysteries])
  const region = useEffectEvent(onRegion)
  const fail = useEffectEvent(onFailure)
  const here = useEffectEvent(() => position)
  // Rendering cost for this device (quality.ts): pixel ratio, globe or flat, animated or still.
  const level = useMapQuality()
  const quality = useRef(qualityFor(level))
  // The static Earth preview stays over the canvas until the first tiles have painted, then fades.
  const [painted, setPainted] = useState(false)
  const [faded, setFaded] = useState(false)
  // The real globe's size on screen, measured once the style loads, so the preview matches it.
  const [globe, setGlobe] = useState<number>()
  useEffect(() => {
    if (!painted) return
    const t = window.setTimeout(() => setFaded(true), 700)
    return () => clearTimeout(t)
  }, [painted])

  useEffect(() => {
    const scheme = matchMedia('(prefers-color-scheme: dark)')
    const style = () =>
      mapStyleUrl(document.documentElement.dataset.theme === 'cosmos' || scheme.matches ? 'Dark' : 'Light')
    let map: Map
    try {
      map = new Map({
        container: root.current!,
        style: style(),
        center: [60, 16],
        zoom: MAP_MIN_ZOOM,

        minZoom: MAP_MIN_ZOOM,
        maxZoom: MAP_MAX_ZOOM,
        renderWorldCopies: false,
        pixelRatio: quality.current.pixelRatio,
      })
    } catch {
      fail()
      return
    }
    const timeout = window.setTimeout(() => fail(), 18000)
    map.addControl(new NavigationControl({ showZoom: false }), 'top-right')
    // On phones MapLibre opens the compact attribution at start and folds it only after the user
    // drags; our camera moves are fly-tos, so it stayed open under the Explore button. Fold it as
    // soon as the map loads; the (i) button still shows the credits.
    const foldCredits = () => root.current?.querySelector('.maplibregl-compact-show')?.classList.remove('maplibregl-compact-show')
    map.once('load', foldCredits)
    map.once('moveend', foldCredits)
    map.on('style.load', () => {
      clearTimeout(timeout)
      map.setProjection({ type: quality.current.globe ? 'globe' : 'mercator' })
      map.setSky(SKY as unknown as Parameters<Map['setSky']>[0])
      tuneBasemap(map)
      pois.current = poiLayerIds(map)
      zoom(stateInView(map) ? map.getZoom() : 0)
      setReady(map)
      if (quality.current.globe) {
        // The globe's limb: points 90° either side of the centre, on the equator.
        const { lng } = map.getCenter()
        const width = map.project([lng + 89.9, 0]).x - map.project([lng - 89.9, 0]).x
        if (width > 40) setGlobe(Math.round(width))
      }
      // Fade the preview once the first view has tiles, or after 2.5 s whatever happens.
      const reveal = () => {
        if (!map.areTilesLoaded()) return
        map.off('render', reveal)
        setPainted(true)
      }
      map.on('render', reveal)
      window.setTimeout(() => setPainted(true), 2500)
    })
    map.on('error', (e) => {
      if (!map.getSource('charted') && !('sourceId' in e)) fail()
    })
    const change = () => {
      setReady(undefined)
      map.setStyle(style(), { diff: false })
    }
    scheme.addEventListener('change', change)
    map.on('move', () => guardMysteries(map, privateAreas(), pois.current))
    map.on('moveend', () => {
      keepOnIndia(map, here())
      zoom(stateInView(map) ? map.getZoom() : 0)
      const bounds = map.getBounds()
      region(
        visibleState(
          all().filter((d) => bounds.contains([d.lng, d.lat])),
          map.getZoom(),
        ),
      )
    })
    const tip = new Popup({
      closeButton: false,
      closeOnClick: false,
      className: 'trek-tip',
      offset: [0, -12],
      maxWidth: '260px',
    })
    map.on('mousemove', 'pins', (e) => {
      map.getCanvas().style.cursor = 'pointer'
      const f = e.features?.[0]
      if (!f?.properties.adventure || f.geometry.type !== 'Point') {
        tip.remove()
        return
      }
      const body = document.createElement('div')
      const name = document.createElement('strong')
      name.textContent = String(f.properties.label)
      const badges = document.createElement('span')
      badges.textContent = String(f.properties.badges)
      body.append(name, badges)
      tip
        .setLngLat(f.geometry.coordinates as [number, number])
        .setDOMContent(body)
        .addTo(map)
    })
    map.on('mouseleave', 'pins', () => {
      map.getCanvas().style.cursor = ''
      tip.remove()
    })
    // Rings pulse only where the device can afford it (desktop), never mid-gesture: each step is
    // a repaint of the whole globe. Elsewhere they stay still and an idle map draws nothing.
    // On desktop they also rest after 30 s with nobody touching the map, and wake on the next touch.
    let lastUse = performance.now()
    const used = () => void (lastUse = performance.now())
    const container = map.getContainer()
    for (const type of ['pointermove', 'pointerdown', 'wheel', 'keydown'] as const) container.addEventListener(type, used, { passive: true })
    map.on('movestart', used)
    const stopGlow = pulseGlow(
      map,
      () => isActive.current && quality.current.animate && !map.isMoving() && performance.now() - lastUse < 30000,
    )
    const stopWatch = watchFrameRate(map, () => quality.current.level, isDesktop(), setMapQuality)
    for (const id of ['pins-far', 'mystery-dot']) {
      map.on('mouseenter', id, () => (map.getCanvas().style.cursor = 'pointer'))
      map.on('mouseleave', id, () => (map.getCanvas().style.cursor = ''))
    }
    map.on('click', (e) => {
      if (!map.getLayer('pins')) return
      const { x, y } = e.point
      const [hit] = map.queryRenderedFeatures(
        [
          [x - 8, y - 8],
          [x + 8, y + 8],
        ],
        { layers: ['pins', 'pins-far', 'mystery-dot'].filter((id) => map.getLayer(id)) },
      )
      if (!hit) {
        const area = map.queryRenderedFeatures(e.point, { layers: ['areas-fill'] })[0]
        const target = area && all().find((p) => p.markerId === area.properties.id)
        if (target) {
          choose(target)
          return
        }
        if (map.getLayer('district-fill')) {
          const f = map.queryRenderedFeatures(e.point, { layers: ['district-fill'] })[0]
          if (f) district(f.properties.id, f.properties.name)
        }
        return
      }
      const d = all().find((p) => p.markerId === hit.properties.id)
      if (d) choose(d)
    })
    const observer = new ResizeObserver(() => map.resize())
    observer.observe(root.current!)
    return () => {
      clearTimeout(timeout)
      stopGlow()
      stopWatch()
      for (const type of ['pointermove', 'pointerdown', 'wheel', 'keydown'] as const) container.removeEventListener(type, used)
      tip.remove()
      observer.disconnect()
      scheme.removeEventListener('change', change)
      map.remove()
    }
  }, [])

  // A step down (measured slow frames): cheaper pixels first, then the flat map. Same instance.
  useEffect(() => {
    const next = qualityFor(level)
    const was = quality.current
    quality.current = next
    if (!ready) return
    if (next.pixelRatio !== was.pixelRatio) ready.setPixelRatio(next.pixelRatio)
    if (next.globe !== was.globe) ready.setProjection({ type: next.globe ? 'globe' : 'mercator' })
  }, [ready, level])

  useEffect(() => {
    if (ready) {
      updateLayers(ready, places, selected)
      guardMysteries(
        ready,
        game.mysteries.filter((m) => !m.label),
        pois.current,
      )
    }
  }, [ready, places, game, selected])
  useEffect(() => {
    if (ready) updatePosition(ready, position)
  }, [ready, position])

  // The opening move waits for the crossfade, so the still Earth hands over to a real globe of
  // the same size and the descent to India plays on screen, not behind the preview.
  useEffect(() => {
    if (!ready || !faded) return
    if ('district' in camera) {
      ready.fitBounds([...camera.district] as [number, number, number, number], {
        padding: 32,
        duration: 2100,
      })
      return
    }
    if ('position' in camera) {
      ready.flyTo({ center: camera.position, zoom: 15, duration: 3500 })
      return
    }
    if ('place' in camera) {
      ready.flyTo({
        center: [camera.place.lng, camera.place.lat],
        zoom:
          'name' in camera.place || camera.place.label
            ? 13
            : Math.min(13, Math.log2(6000000 / camera.place.radiusM)),
        offset: [0, -ready.getContainer().clientHeight * 0.17],
      })
    } else if ('world' in camera) {
      ready.flyTo({ center: [60, 16], zoom: 0, duration: 2200 })
    } else if (camera.state) {
      const bounds = new LngLatBounds()
      all()
        .filter((d) => d.stateCode === camera.state)
        .forEach((d) => bounds.extend([d.lng, d.lat]))
      ready.fitBounds(bounds, { padding: 48, maxZoom: 9 })
    } else {
      // All India frames India, not the whole globe; the World button shows the globe. A flight
      // (not a slide) reads as descending from space; MapLibre jumps instead under reduced motion.
      const india = ready.cameraForBounds(INDIA_BOUNDS, { padding: 24 })
      if (india) ready.flyTo({ ...india, duration: 2600, curve: 1.3 })
    }
  }, [ready, faded, camera])

  const located = useRef(false)
  useEffect(() => {
    if (!position) {
      located.current = false
      return
    }
    if (ready && !located.current) {
      located.current = true
      ready.flyTo({ center: [position.lng, position.lat], zoom: 15, duration: 3800 })
    }
  }, [ready, position])
  // The map half of the discovery moment. Plays only while the map is on screen; the overlay has
  // been dismissed by then (MapPage holds `reveal` back until it is), so the player sees it.
  // Keyed by id: a background refetch hands over a new object for the same place mid-flight.
  const revealId = reveal?.markerId
  const revealPlace = useEffectEvent(() => reveal)
  useEffect(() => {
    const reveal = revealPlace()
    if (!ready || !reveal || !active) return
    let stop: (() => void) | undefined
    let cancelled = false
    const play = () => {
      if (cancelled) return
      stop = revealFog(ready, reveal, REVEAL_RADIUS_M)
      // The new pin has replaced the "?" (applyDiscovery), so the fog lifts off the real place.
      window.setTimeout(() => !cancelled && revealed(reveal.markerId), 2300)
    }
    ready.flyTo({ center: [reveal.lng, reveal.lat], zoom: 11, duration: 2400, curve: 1.4, essential: false })
    // flyTo jumps under reduced motion, and revealFog then does nothing: the pin is just there.
    ready.once('moveend', play)
    return () => {
      cancelled = true
      ready.off('moveend', play)
      stop?.()
    }
  }, [ready, revealId, active])
  const [boundaries, setBoundaries] = useState<import('geojson').FeatureCollection>()
  // District outlines are large (several MB): load them after the first view has drawn, when
  // the browser is idle, so they never compete with the globe's own tiles and code.
  useEffect(() => {
    if (!ready) return
    let stop: (() => void) | undefined
    let cancel = () => {}
    const start = () => {
      stop = watchDistricts(ready, report, setBoundaries)
    }
    const later = () => {
      // Safari has no requestIdleCallback.
      if (typeof (window as Partial<Window>).requestIdleCallback === 'function') {
        const id = requestIdleCallback(start, { timeout: 2500 })
        cancel = () => cancelIdleCallback(id)
      } else {
        const id = window.setTimeout(start, 300)
        cancel = () => clearTimeout(id)
      }
    }
    if (ready.loaded()) later()
    else ready.once('idle', later)
    return () => {
      ready.off('idle', later)
      cancel()
      stop?.()
    }
  }, [ready])
  useEffect(() => {
    if (!ready || !boundaries || !ready.getLayer('state-fill')) return
    const progress = stateProgress(boundaries, game.discovered, 'TN')
    if (progress.color) ready.setPaintProperty('state-fill', 'fill-color', progress.color)
    onStateProgress(progress)
  }, [ready, boundaries, game.discovered, onStateProgress])
  useEffect(() => {
    if (!ready) return
    // Purely decorative: a style hiccup must never take the whole map (and route) down with it.
    try {
      highlightStates(ready, game.stateTotals, game.discovered)
    } catch (e) {
      console.warn('Could not highlight explored states', e)
    }
  }, [ready, game.stateTotals, game.discovered])
  useEffect(() => {
    if (!ready) return
    const visited = new Set(game.discovered.map((d) => d.id))
    let stop: (() => void) | undefined
    const paint = () => {
      stop?.()
      stop = paintDistricts(ready, visited)
    }
    ready.on('idle', paint)
    paint()
    return () => {
      stop?.()
      ready.off('idle', paint)
    }
  }, [ready, game.discovered])
  return (
    <>
      <div className={'atlas-map' + (painted ? ' is-painted' : '')} ref={root} aria-label="World travel atlas" />
      {!faded && <MapSkeleton fading={painted} size={globe} />}
      {warning && (
        <small className="atlas-warning" role="status">
          {warning}
        </small>
      )}
    </>
  )
}

/* No maxBounds, so the globe can still show the whole Earth when zoomed out. Zoomed in to
   country level, a map left outside India eases back to India's edge (and tiles stay on India),
   unless it is showing the player's own position: someone abroad can still see where they are. */
function keepOnIndia(map: Map, position: LivePosition | null) {
  if (map.getZoom() < INDIA_LOCK_ZOOM) return
  if (position && map.getBounds().contains([position.lng, position.lat])) return
  const [[west, south], [east, north]] = INDIA_BOUNDS
  const { lng, lat } = map.getCenter()
  const clamped: [number, number] = [Math.min(east, Math.max(west, lng)), Math.min(north, Math.max(south, lat))]
  if (Math.abs(clamped[0] - lng) > 1e-6 || Math.abs(clamped[1] - lat) > 1e-6) map.easeTo({ center: clamped, duration: 600 })
}
