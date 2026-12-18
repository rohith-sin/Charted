import type { CheckInStatus, PlaceGeometry, PositionInput } from '../types'
import { distanceM, isValidLatLng } from './geo'

// Server-side discovery rules (owned by Developer 1). The app runs the same pure functions as a
// pre-check so it only calls the server when a discovery would succeed, but only the server's
// verdict counts: it re-checks everything, including state the app doesn't have.

export const MAX_ACCURACY_M = 100
/** Big sites (radius >= 1 km) tolerate a weaker fix. */
export const MAX_ACCURACY_LARGE_SITE_M = 150
/** At most this much of the reported accuracy is added to the radius. */
export const ACCURACY_ALLOWANCE_CAP_M = 50
export const MAX_POSITION_AGE_MS = 2 * 60 * 1000
/** Faster than this since the last stamp is rejected. */
export const MAX_TRAVEL_KMH = 1000
/** Faster than this is accepted but flagged (excluded from any future leaderboard). */
export const FLAG_TRAVEL_KMH = 300
export const MAX_STAMPS_PER_DAY = 15
export const MAX_FAILED_ATTEMPTS = 10
export const FAILED_ATTEMPT_WINDOW_MS = 10 * 60 * 1000
/**
 * Probes: discover calls from inside a "?"'s search area that don't find the place yet. They
 * are the normal way to play (the app can't know where inside the circle the place is), so they
 * don't count as failures, but they are capped so nobody can sweep a circle with fake positions.
 */
export const MAX_PROBES_PER_WINDOW = 90
export const PROBE_WINDOW_MS = 60 * 60 * 1000

export interface LastStamp {
  lat: number
  lng: number
  atMs: number
}

export type VerifyOutcome =
  | { ok: true; distanceM: number; allowedM: number; flags: string[] }
  | { ok: false; status: Exclude<CheckInStatus, 'VERIFIED'>; distanceM?: number; allowedM?: number }

export function allowedDistanceM(dest: Pick<PlaceGeometry, 'radiusM'>, accuracyM: number): number {
  // For small sites the uncertainty circle must fit inside the site.
  if(dest.radiusM<=100) return Math.max(0,dest.radiusM-accuracyM)
  return dest.radiusM + Math.min(Math.max(accuracyM, 0), ACCURACY_ALLOWANCE_CAP_M)
}

/**
 * Decides whether a position proves a visit. Pure: the caller supplies the clock and the
 * user's previous stamp (its destination's coordinates, never the user's raw position).
 */
export function maxAccuracyM(dest: Pick<PlaceGeometry, 'radiusM'>): number {
  return dest.radiusM >= 1000 ? MAX_ACCURACY_LARGE_SITE_M : MAX_ACCURACY_M
}

export function verifyPosition(dest: PlaceGeometry, input: PositionInput, nowMs: number, last?: LastStamp): VerifyOutcome {
  const { lat, lng, accuracyM, positionTimestamp } = input

  if (!isValidLatLng(lat, lng) || !Number.isFinite(accuracyM) || accuracyM <= 0 || accuracyM > maxAccuracyM(dest)) {
    return { ok: false, status: 'LOW_ACCURACY' }
  }
  if (!Number.isFinite(positionTimestamp) || Math.abs(nowMs - positionTimestamp) > MAX_POSITION_AGE_MS) {
    return { ok: false, status: 'STALE_POSITION' }
  }

  const d = Math.round(distanceM(lat, lng, dest.lat, dest.lng))
  const allowed = Math.round(allowedDistanceM(dest, accuracyM))
  if (d > allowed) return { ok: false, status: 'TOO_FAR', distanceM: d, allowedM: allowed }

  const flags: string[] = []
  if (last) {
    const km = distanceM(last.lat, last.lng, dest.lat, dest.lng) / 1000
    // Floor elapsed time at one minute so two stamps a few seconds apart don't divide by ~0.
    const hours = Math.max(nowMs - last.atMs, 60_000) / 3_600_000
    const kmh = km / hours
    if (km > 1 && kmh > MAX_TRAVEL_KMH) return { ok: false, status: 'IMPOSSIBLE_TRAVEL', distanceM: d, allowedM: allowed }
    if (km > 1 && kmh > FLAG_TRAVEL_KMH) flags.push('FAST_TRAVEL')
  }

  return { ok: true, distanceM: d, allowedM: allowed, flags }
}

/**
 * The app's pre-check: would this position discover this place? Same rules as verifyPosition
 * except the travel-speed check, which needs server-side state. Used to avoid pointless calls.
 */
export function withinDiscoveryRange(place: PlaceGeometry, input: PositionInput, nowMs: number): boolean {
  const v = verifyPosition(place, input, nowMs)
  return v.ok
}

/**
 * The app's pre-check for a "?": is this fix inside its search area, and accurate and fresh
 * enough that asking the server could succeed? The server decides whether the place is found.
 */
export function inSearchArea(area: PlaceGeometry, input: PositionInput, nowMs: number): boolean {
  const { lat, lng, accuracyM, positionTimestamp } = input
  if (!isValidLatLng(lat, lng) || !Number.isFinite(accuracyM) || accuracyM <= 0 || accuracyM > MAX_ACCURACY_LARGE_SITE_M) return false
  if (!Number.isFinite(positionTimestamp) || Math.abs(nowMs - positionTimestamp) > MAX_POSITION_AGE_MS) return false
  return distanceM(lat, lng, area.lat, area.lng) <= area.radiusM
}

export type DiscoveryTarget<P extends PlaceGeometry> =
  | { kind: 'place'; place: P }
  /** Only already-discovered places are in range. Not a failure. */
  | { kind: 'alreadyCollected' }
  | { kind: 'nothingNearby' }

/**
 * Server side of discover: the nearest not-yet-collected place whose allowed distance contains
 * the position. Accuracy and freshness are checked afterwards by verifyPosition on that place.
 */
export function findDiscoveryTarget<P extends PlaceGeometry & { id: string }>(
  places: readonly P[],
  input: PositionInput,
  collectedIds: ReadonlySet<string>,
): DiscoveryTarget<P> {
  if (!isValidLatLng(input.lat, input.lng) || !Number.isFinite(input.accuracyM)) return { kind: 'nothingNearby' }
  let best: { place: P; d: number } | null = null
  let collectedInRange = false
  for (const place of places) {
    const d = distanceM(input.lat, input.lng, place.lat, place.lng)
    if (d > allowedDistanceM(place, input.accuracyM)) continue
    if (collectedIds.has(place.id)) {
      collectedInRange = true
      continue
    }
    if (!best || d < best.d) best = { place, d }
  }
  if (best) return { kind: 'place', place: best.place }
  return collectedInRange ? { kind: 'alreadyCollected' } : { kind: 'nothingNearby' }
}
