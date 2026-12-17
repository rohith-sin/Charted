// Fog of war (owned by Developer 1): the map is grey except a full-colour circle around every
// discovered place. Developer 3 draws fogOfWar() as one MapLibre fill layer placed BELOW the
// style's label layers, so road and place names stay readable everywhere.

/** Radius of the full-colour area around each discovered place. */
export const REVEAL_RADIUS_M = 3000

/** Fog covers a little more than the map's maxBounds, so panning never shows an edge. */
export const FOG_BOUNDS: [[number, number], [number, number]] = [[60, 0], [105, 42]]

type Ring = [number, number][] // [lng, lat], closed (first point repeated last)

export interface FogFeature {
  type: 'Feature'
  properties: Record<string, never>
  geometry: { type: 'Polygon'; coordinates: Ring[] }
}

const M_PER_DEG_LAT = 111_320

/** A circle approximated by `steps` points, as [lng, lat], counter-clockwise, not closed. */
export function circlePoints(lat: number, lng: number, radiusM: number, steps = 48): [number, number][] {
  const dLat = radiusM / M_PER_DEG_LAT
  const dLng = radiusM / (M_PER_DEG_LAT * Math.cos((lat * Math.PI) / 180))
  return Array.from({ length: steps }, (_, i) => {
    const t = (2 * Math.PI * i) / steps
    return [lng + dLng * Math.cos(t), lat + dLat * Math.sin(t)] as [number, number]
  })
}

/** Convex hull (Andrew's monotone chain), counter-clockwise, not closed. */
function convexHull(points: [number, number][]): [number, number][] {
  const pts = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1])
  if (pts.length < 3) return pts
  const cross = (o: number[], a: number[], b: number[]) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
  const lower: [number, number][] = []
  for (const p of pts) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop()
    lower.push(p)
  }
  const upper: [number, number][] = []
  for (const p of [...pts].reverse()) {
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop()
    upper.push(p)
  }
  return [...lower.slice(0, -1), ...upper.slice(0, -1)]
}

function insideConvex(p: [number, number], hull: [number, number][]): boolean {
  for (let i = 0; i < hull.length; i++) {
    const a = hull[i]
    const b = hull[(i + 1) % hull.length]
    if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) < 0) return false
  }
  return true
}

const overlaps = (a: [number, number][], b: [number, number][]) => a.some((p) => insideConvex(p, b)) || b.some((p) => insideConvex(p, a))

/**
 * The revealed areas: one convex shape per group of overlapping circles (a slightly larger
 * reveal than the exact union, which is fine and keeps the polygon valid). Counter-clockwise.
 */
export function revealedAreas(places: readonly { lat: number; lng: number }[], radiusM = REVEAL_RADIUS_M): [number, number][][] {
  let shapes = places.map((p) => circlePoints(p.lat, p.lng, radiusM))
  for (let merged = true; merged; ) {
    merged = false
    outer: for (let i = 0; i < shapes.length; i++) {
      for (let j = i + 1; j < shapes.length; j++) {
        if (overlaps(shapes[i], shapes[j])) {
          shapes[i] = convexHull([...shapes[i], ...shapes[j]])
          shapes = shapes.filter((_, k) => k !== j)
          merged = true
          break outer
        }
      }
    }
  }
  return shapes
}

const close = (ring: [number, number][]): Ring => [...ring, ring[0]]

/**
 * GeoJSON for the fog: FOG_BOUNDS with a hole for each revealed area. Outer ring
 * counter-clockwise and holes clockwise, as RFC 7946 asks.
 */
export function fogOfWar(places: readonly { lat: number; lng: number }[], radiusM = REVEAL_RADIUS_M): FogFeature {
  const [[w, s], [e, n]] = FOG_BOUNDS
  const outer: Ring = [[w, s], [e, s], [e, n], [w, n], [w, s]]
  const holes = revealedAreas(places, radiusM).map((shape) => close([...shape].reverse()))
  return { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [outer, ...holes] } }
}
