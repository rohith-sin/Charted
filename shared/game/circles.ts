/** Radius of the full-colour area around each discovered place. */
export const REVEAL_RADIUS_M = 3000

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
