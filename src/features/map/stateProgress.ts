import type { FeatureCollection, Position } from 'geojson'
import type { DiscoveredPlace } from '../../../shared/types'
import { attractions, progressFor } from '../../../shared/catalogue/atlas'

export const DISTRICT_ZOOM = 6.5
export const STATE_ZOOM = 2.5
type Visit = Pick<DiscoveredPlace, 'id' | 'stateCode' | 'lat' | 'lng'>

function inRing([x, y]: Position, ring: Position[]) {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i],
      [xj, yj] = ring[j]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}
function contains(point: Position, [outer, ...holes]: Position[][]) {
  return !!outer && inRing(point, outer) && !holes.some((hole) => inRing(point, hole))
}

// Count the full state, independent of viewport and filters. Older sites have no district ID.
export function stateProgress(data: FeatureCollection, visits: readonly Visit[], stateCode: string) {
  const ids = new Set<string>()
  for (const f of data.features) if (f.properties?.id) ids.add(f.properties.id)
  const visited = new Set<string>()
  for (const site of visits) {
    if (site.stateCode !== stateCode) continue
    const known = attractions.find((a) => a.id === site.id)?.districtId
    if (known && ids.has(known)) {
      visited.add(known)
      continue
    }
    const point = [site.lng, site.lat]
    const district = data.features.find(({ geometry: g }) =>
      g.type === 'Polygon'
        ? contains(point, g.coordinates)
        : g.type === 'MultiPolygon' && g.coordinates.some((p) => contains(point, p)),
    )
    const id = district?.properties?.id
    if (id) visited.add(id)
  }
  return progressFor(ids, visited)
}
export type StateProgress = ReturnType<typeof stateProgress>
