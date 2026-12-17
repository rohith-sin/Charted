import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { Map, Marker, NavigationControl, LngLatBounds, type GeoJSONSource } from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import { DESTINATIONS, DESTINATION_BY_ID } from '../../../shared/catalogue/destinations'
import type { Destination } from '../../../shared/types'
import { INDIA_BOUNDS, MAP_MIN_ZOOM, MAP_MAX_ZOOM, mapStyleUrl } from '../../lib/config'
import { updateLayers } from './layers'
import { isoCodes, visibleState, type Progress } from './progress'

export type Camera = { state: string } | { place: Destination } | { position: [number, number] }

interface Props {
  places: Destination[]
  stats: Progress
  selected?: string
  camera: Camera
  onSelect: (d: Destination) => void
  onState: (code: string) => void
  onRegion: (code: string) => void
  onFailure: () => void
}

export default function MapCanvas({
  places,
  stats,
  selected,
  camera,
  onSelect,
  onState,
  onRegion,
  onFailure,
}: Props) {
  const root = useRef<HTMLDivElement>(null)
  const [ready, setReady] = useState<Map>()
  const choose = useEffectEvent(onSelect)
  const chooseState = useEffectEvent(onState)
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
          DESTINATIONS.filter((d) => bounds.contains([d.lng, d.lat])),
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
      if (!hit) {
        const fills = map.getStyle().layers.filter((l) => l.type === 'fill' && l.id.startsWith('charted-'))
        if (!fills.length) return
        const features = map.queryRenderedFeatures(e.point, { layers: fills.map((l) => l.id) })
        for (const { properties: p } of features) {
          const iso = p.iso_3166_2 ?? p['iso_3166-2'] ?? p.ISO_3166_2
          const found = DESTINATIONS.find((d) => isoCodes(d.stateCode).includes(iso))
          if (found) {
            chooseState(found.stateCode)
            break
          }
        }
        return
      }
      if (hit.geometry.type !== 'Point') return
      const d = DESTINATION_BY_ID.get(hit.properties.id)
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
    if (ready) updateLayers(ready, places, stats, selected)
  }, [ready, places, stats, selected])

  useEffect(() => {
    if (!ready) return
    if ('position' in camera) {
      const marker = new Marker({ color: '#2775be' }).setLngLat(camera.position).addTo(ready)
      ready.flyTo({ center: camera.position, zoom: 12 })
      return () => {
        marker.remove()
      }
    }
    if ('place' in camera) {
      ready.flyTo({
        center: [camera.place.lng, camera.place.lat],
        zoom: 13,
        offset: [0, -ready.getContainer().clientHeight * 0.17],
      })
    } else if (camera.state) {
      const bounds = new LngLatBounds()
      DESTINATIONS.filter((d) => d.stateCode === camera.state).forEach((d) => bounds.extend([d.lng, d.lat]))
      ready.fitBounds(bounds, { padding: 48, maxZoom: 9 })
    } else {
      ready.fitBounds(INDIA_BOUNDS, { duration: 0 })
    }
  }, [ready, camera])

  return <div className="atlas-map" ref={root} aria-label="India destination map" />
}
