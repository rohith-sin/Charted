import { watchDistricts, paintDistricts } from './districts'
import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { Map, NavigationControl, LngLatBounds } from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import type { GameMap, MysteryMarker } from '../../../shared/types'
import type { LivePosition } from '../../lib/useExploration'
import { MAP_MIN_ZOOM, MAP_MAX_ZOOM, mapStyleUrl } from '../../lib/config'
import { updateLayers, updatePosition } from './layers'
import { visibleState, type Place } from './progress'

export type Camera =
  | { district: readonly [number, number, number, number] }
  | { state: string }
  | { place: MysteryMarker }
  | { position: [number, number] }

interface Props {
  places: Place[]
  game: GameMap
  onDistrict: (id: string, name: string) => void
  onZoom: (z: number) => void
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
  onDistrict,
  onZoom,
  position,
  selected,
  camera,
  onSelect,

  onRegion,
  onFailure,
}: Props) {
  const district = useEffectEvent(onDistrict)
  const zoom = useEffectEvent(onZoom)
  const [warning, report] = useState('')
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
        center: [60, 16],
        zoom: MAP_MIN_ZOOM,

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
      zoom(map.getZoom())
      const bounds = map.getBounds()
      region(
        visibleState(
          all().filter((d) => bounds.contains([d.lng, d.lat])),
          map.getZoom(),
        ),
      )
    })
    map.on('click', (e) => {
      if (!map.getLayer('pins')) return
      const { x, y } = e.point
      const [hit] = map.queryRenderedFeatures(
        [
          [x - 8, y - 8],
          [x + 8, y + 8],
        ],
        { layers: ['pins'] },
      )
      if (!hit) {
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
      observer.disconnect()
      scheme.removeEventListener('change', change)
      map.remove()
    }
  }, [])

  useEffect(() => {
    if (ready) updateLayers(ready, places, selected)
  }, [ready, places, game, selected])
  useEffect(() => {
    if (ready) updatePosition(ready, position)
  }, [ready, position])

  useEffect(() => {
    if (!ready) return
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
      ready.flyTo({ center: [60, 16], zoom: 0 })
    }
  }, [ready, camera])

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
  useEffect(() => (ready ? watchDistricts(ready, report) : undefined), [ready])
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
      <div className="atlas-map" ref={root} aria-label="World travel atlas" />
      {warning && (
        <small className="atlas-warning" role="status">
          {warning}
        </small>
      )}
    </>
  )
}
