import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { Map, Marker, NavigationControl, LngLatBounds, type GeoJSONSource } from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import type { GameMap, MysteryMarker } from '../../../shared/types'
import type { LivePosition } from '../../lib/useExploration'
import { INDIA_BOUNDS, MAP_MIN_ZOOM, MAP_MAX_ZOOM, mapStyleUrl } from '../../lib/config'
import { updateLayers, updatePosition } from './layers'
import { visibleState, type Place } from './progress'

export type Camera = { state: string } | { place: MysteryMarker } | { position: [number, number] }

interface Props {
  places: Place[]
  game: GameMap
  position: LivePosition | null
  selected?: string
  camera: Camera
  onSelect: (d: MysteryMarker) => void
  onRegion: (code: string) => void
  onFailure: () => void
}

export default function MapCanvas({
  places,
  game,
  position,
  selected,
  camera,
  onSelect,

  onRegion,
  onFailure,
}: Props) {
  const root = useRef<HTMLDivElement>(null)
  const [ready, setReady] = useState<Map>()
  const choose = useEffectEvent(onSelect)
  const all = useEffectEvent(() => [...game.discovered, ...game.mysteries])
  const region = useEffectEvent(onRegion)
  const fail = useEffectEvent(onFailure)

  useEffect(() => {
    const scheme = matchMedia('(prefers-color-scheme: dark)')
    const style = () => mapStyleUrl(scheme.matches ? 'Dark' : 'Light')
    let map: Map
    try {
      map = new Map({
        container: root.current!,
        style: style(),
        center: [82, 22],
        zoom: MAP_MIN_ZOOM,
        maxBounds: INDIA_BOUNDS,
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
      observer.disconnect()
      scheme.removeEventListener('change', change)
      map.remove()
    }
  }, [])

  useEffect(() => {
    if (ready) updateLayers(ready, places, game, selected)
  }, [ready, places, game, selected])
  useEffect(() => {
    if (ready) updatePosition(ready, position)
  }, [ready, position])
  const previous = useRef(game)
  useEffect(() => {
    const unlocked = game.discovered.find((p) =>
      previous.current.mysteries.some((m) => m.markerId === p.markerId),
    )
    previous.current = game
    if (!ready || !unlocked) return
    const center: [number, number] = [unlocked.lng, unlocked.lat]
    ready.easeTo({ center, zoom: 12 })
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const element = document.createElement('div')
    const face = document.createElement('div')
    face.className = 'atlas-flip'
    face.textContent = '?'
    element.append(face)
    const marker = new Marker({ element, anchor: 'bottom' }).setLngLat(center).addTo(ready)
    const flip = setTimeout(() => (face.textContent = '✓'), 300)
    const finish = setTimeout(() => marker.remove(), 750)
    return () => {
      clearTimeout(flip)
      clearTimeout(finish)
      marker.remove()
    }
  }, [ready, game])

  useEffect(() => {
    if (!ready) return
    if ('position' in camera) {
      ready.flyTo({ center: camera.position, zoom: 12 })
      return
    }
    if ('place' in camera) {
      ready.flyTo({
        center: [camera.place.lng, camera.place.lat],
        zoom: 13,
        offset: [0, -ready.getContainer().clientHeight * 0.17],
      })
    } else if (camera.state) {
      const bounds = new LngLatBounds()
      all()
        .filter((d) => d.stateCode === camera.state)
        .forEach((d) => bounds.extend([d.lng, d.lat]))
      ready.fitBounds(bounds, { padding: 48, maxZoom: 9 })
    } else {
      ready.fitBounds(INDIA_BOUNDS, { duration: 0 })
    }
  }, [ready, camera])

  return <div className="atlas-map" ref={root} aria-label="India destination map" />
}
