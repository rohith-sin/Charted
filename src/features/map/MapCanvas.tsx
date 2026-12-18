import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { Map, Marker, NavigationControl, LngLatBounds, Popup, type GeoJSONSource } from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import type { DiscoveredPlace, GameMap, MysteryMarker } from '../../../shared/types'
import type { LivePosition } from '../../lib/useExploration'
import { INDIA_BOUNDS, MAP_MIN_ZOOM, MAP_MAX_ZOOM, mapStyleUrl } from '../../lib/config'
import { circlePoints } from '../../../shared/game/fog'
import { dissolveFog, guardMysteries, poiLayerIds, pulseGlow, updateLayers, updatePosition } from './layers'
import { visibleState, type Place } from './progress'

export type Camera = { state: string } | { place: MysteryMarker } | { position: [number, number] }

interface Props {
  places: Place[]
  game: GameMap
  unlocked?: DiscoveredPlace
  position: LivePosition | null
  selected?: string
  camera: Camera
  onSelect: (d: MysteryMarker) => void
  onRegion: (code: string) => void
  onFailure: () => void
  /** False while the Explore tab is hidden (AppShell keeps it mounted): pauses animation. */
  active?: boolean
}

/** Space around the globe: an ice-blue atmosphere at the limb that fades out as you zoom in. */
const SKY = {
  'sky-color': '#0a1233',
  'horizon-color': '#6fa8ff',
  'fog-color': '#0b1638',
  'sky-horizon-blend': 0.7,
  'horizon-fog-blend': 0.6,
  'fog-ground-blend': 0.85,
  'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 1, 4, 0.8, 7, 0],
} as const

export default function MapCanvas({
  places,
  game,
  unlocked,
  position,
  selected,
  camera,
  onSelect,

  onRegion,
  onFailure,
  active = true,
}: Props) {
  const root = useRef<HTMLDivElement>(null)
  const [ready, setReady] = useState<Map>()
  const choose = useEffectEvent(onSelect)
  const all = useEffectEvent(() => [...game.discovered, ...game.mysteries])
  const mysteries = useEffectEvent(() => game.mysteries)
  // POI label layers of the current style (recomputed on every style load, e.g. dark mode).
  const pois = useRef<string[]>([])
  const region = useEffectEvent(onRegion)
  const fail = useEffectEvent(onFailure)
  const isActive = useRef(active)
  useEffect(() => {
    isActive.current = active
  }, [active])
  // The first "all of India" view flies in from orbit; later ones jump.
  const arrived = useRef(false)

  useEffect(() => {
    const scheme = matchMedia('(prefers-color-scheme: dark)')
    // The space theme is always night; the original atlas theme follows the system.
    const night = () => document.documentElement.dataset.theme === 'cosmos' || scheme.matches
    const style = () => mapStyleUrl(night() ? 'Dark' : 'Light')
    let map: Map
    try {
      map = new Map({
        container: root.current!,
        style: style(),
        center: [80, 18],
        zoom: MAP_MIN_ZOOM,
        // No maxBounds: on a globe you can zoom out to see the whole Earth in space.
        minZoom: MAP_MIN_ZOOM,
        maxZoom: MAP_MAX_ZOOM,
        renderWorldCopies: false,
      })
    } catch {
      fail()
      return
    }
    const timeout = window.setTimeout(() => fail(), 18000)
    map.addControl(new NavigationControl({ showZoom: false }), 'top-right')
    map.on('style.load', () => {
      clearTimeout(timeout)
      map.setProjection({ type: 'globe' })
      map.setSky(SKY as unknown as Parameters<Map['setSky']>[0])
      pois.current = poiLayerIds(map)
      guardMysteries(map, mysteries(), pois.current)
      setReady(map)
    })
    map.on('error', (e) => {
      if (!map.getSource('charted') && !('sourceId' in e)) fail()
    })
    const change = () => {
      setReady(undefined)
      map.setStyle(style(), { diff: false })
    }
    scheme.addEventListener('change', change)
    map.on('move', () => guardMysteries(map, mysteries(), pois.current))
    // Hover tooltips for trekking and snow places (pointer devices; a tap opens the sheet).
    const tip = new Popup({ closeButton: false, closeOnClick: false, className: 'trek-tip', offset: [0, -40], maxWidth: '260px' })
    map.on('mousemove', 'pins', (e) => {
      map.getCanvas().style.cursor = 'pointer'
      const f = e.features?.[0]
      if (!f?.properties.adventure || f.geometry.type !== 'Point') {
        tip.remove()
        return
      }
      const body = document.createElement('div')
      const name = document.createElement('strong')
      name.textContent = String(f.properties.name)
      const badges = document.createElement('span')
      badges.textContent = String(f.properties.badges)
      body.append(name, badges)
      tip.setLngLat(f.geometry.coordinates as [number, number]).setDOMContent(body).addTo(map)
    })
    map.on('mouseleave', 'pins', () => {
      map.getCanvas().style.cursor = ''
      tip.remove()
    })
    const stopGlow = pulseGlow(map, () => isActive.current)
    map.on('moveend', () => {
      const bounds = map.getBounds()
      region(
        visibleState(
          all().filter((d) => bounds.contains([d.lng, d.lat])),
          map.getZoom(),
        ),
      )
    })
    map.on('click', async (e) => {
      if (!map.getLayer('pins')) return
      const { x, y } = e.point
      const [hit] = map.queryRenderedFeatures(
        [
          [x - 8, y - 8],
          [x + 8, y + 8],
        ],
        { layers: ['pins', 'clusters'] },
      )
      // A tap inside a "?" search circle (not on a pin) selects that mystery.
      const [area] = hit ? [] : map.queryRenderedFeatures(e.point, { layers: ['areas-fill'] })
      if (area) {
        const m = all().find((p) => p.markerId === area.properties.id)
        if (m) choose(m)
        return
      }
      if (!hit || hit.geometry.type !== 'Point') return
      const d = all().find((p) => p.markerId === hit.properties.id)
      if (d) choose(d)
      else if (hit.properties.cluster) {
        const center = hit.geometry.coordinates as [number, number]
        const src = map.getSource<GeoJSONSource>('charted')
        if (!src) return
        const zoom = await src.getClusterExpansionZoom(hit.properties.cluster_id).catch(() => null)
        if (zoom && root.current) map.easeTo({ center, zoom })
      }
    })
    const observer = new ResizeObserver(() => map.resize())
    observer.observe(root.current!)
    return () => {
      clearTimeout(timeout)
      stopGlow()
      tip.remove()
      observer.disconnect()
      scheme.removeEventListener('change', change)
      map.remove()
    }
  }, [])

  useEffect(() => {
    if (!ready) return
    updateLayers(ready, places, game, selected)
    guardMysteries(ready, game.mysteries, pois.current)
  }, [ready, places, game, selected])
  useEffect(() => {
    if (ready) updatePosition(ready, position)
  }, [ready, position])

  useEffect(() => {
    if (!ready) return
    if ('position' in camera) {
      ready.flyTo({ center: camera.position, zoom: 12 })
      return
    }
    if ('place' in camera) {
      const p = camera.place
      if ('name' in p) {
        ready.flyTo({ center: [p.lng, p.lat], zoom: 13, offset: [0, -ready.getContainer().clientHeight * 0.17] })
      } else {
        // A "?": frame its search circle. Its centre is not the place, and POI labels stay
        // hidden while it is on screen (guardMysteries), so zooming in reveals nothing.
        const b = new LngLatBounds()
        for (const pt of circlePoints(p.lat, p.lng, p.radiusM, 16)) b.extend(pt)
        ready.fitBounds(b, { padding: { top: 48, left: 32, right: 32, bottom: ready.getContainer().clientHeight * 0.35 }, maxZoom: 14 })
      }
    } else if (camera.state) {
      const bounds = new LngLatBounds()
      all()
        .filter((d) => d.stateCode === camera.state)
        .forEach((d) => bounds.extend([d.lng, d.lat]))
      ready.fitBounds(bounds, { padding: 48, maxZoom: 9 })
    } else {
      const fly = !arrived.current && !matchMedia('(prefers-reduced-motion: reduce)').matches
      arrived.current = true
      ready.fitBounds(INDIA_BOUNDS, fly ? { duration: 3200, essential: true, padding: 16 } : { duration: 0, padding: 16 })
    }
  }, [ready, camera])

  useEffect(() => {
    if (!ready || !unlocked) return
    const center: [number, number] = [unlocked.lng, unlocked.lat]
    ready.easeTo({ center, zoom: 12 })
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const stopFog = dissolveFog(ready, unlocked, game.revealRadiusM)
    const element = document.createElement('div')
    const face = document.createElement('div')
    face.className = 'atlas-flip'
    face.textContent = '?'
    element.append(face)
    const marker = new Marker({ element, anchor: 'bottom' }).setLngLat(center).addTo(ready)
    const flip = setTimeout(() => (face.textContent = '✓'), 300)
    const finish = setTimeout(() => marker.remove(), 750)
    return () => {
      stopFog()
      clearTimeout(flip)
      clearTimeout(finish)
      marker.remove()
    }
  }, [ready, unlocked, game.revealRadiusM])

  return <div className="atlas-map" ref={root} aria-label="India destination map" />
}
