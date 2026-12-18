import { difference, union } from 'polyclip-ts'

// Fog of war (owned by Developer 1): the map is grey except a full-colour circle around every
// discovered place. Developer 3 draws fogOfWar() as one MapLibre fill layer placed BELOW the
// style's label layers, so road and place names stay readable everywhere.

import { REVEAL_RADIUS_M, circlePoints } from './circles'
export { REVEAL_RADIUS_M, circlePoints }

/**
 * Fog covers the whole Earth: the map is a globe you can zoom out from, so a regional box would
 * show its edge. (Web Mercator's latitude limit, about 85°, is as far as the map draws.)
 */
export const FOG_BOUNDS: [[number, number], [number, number]] = [[-180, -85], [180, 85]]

type Ring = [number, number][] // [lng, lat], closed (first point repeated last)

export interface FogFeature {
  type: 'Feature'
  properties: Record<string, never>
  geometry: { type: 'MultiPolygon'; coordinates: Ring[][] }
}



const close = (ring: [number, number][]): Ring => [...ring, ring[0]]

/** One circle as a closed polygon, for the clipping library. */
const circlePolygon = (p: { lat: number; lng: number }, radiusM: number): Ring[] => [close(circlePoints(p.lat, p.lng, radiusM))]

/**
 * The revealed areas: the exact union of the circles around discovered places, as polygons
 * ([outer ring, ...holes]). Overlapping circles merge into one shape, but nothing between two
 * circles is revealed unless a circle covers it (the old convex-hull merge over-revealed chains).
 */
export function revealedAreas(places: readonly { lat: number; lng: number }[], radiusM = REVEAL_RADIUS_M): Ring[][] {
  if (!places.length) return []
  const [first, ...rest] = places.map((p) => circlePolygon(p, radiusM))
  return union(first, ...rest) as Ring[][]
}

/**
 * GeoJSON for the fog: FOG_BOUNDS minus every revealed circle, as one MultiPolygon. Rings are
 * closed, outer rings counter-clockwise and holes clockwise, as RFC 7946 asks. A patch of fog
 * fully enclosed by revealed circles stays fog (it becomes its own polygon).
 */
export function fogOfWar(places: readonly { lat: number; lng: number }[], radiusM = REVEAL_RADIUS_M): FogFeature {
  const [[w, s], [e, n]] = FOG_BOUNDS
  const outer: Ring = [[w, s], [e, s], [e, n], [w, n], [w, s]]
  const coordinates = places.length
    ? (difference([outer], ...places.map((p) => circlePolygon(p, radiusM))) as Ring[][])
    : [[outer]]
  return { type: 'Feature', properties: {}, geometry: { type: 'MultiPolygon', coordinates } }
}
