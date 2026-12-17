import type { CheckInInput, CheckInStatus, Destination } from '../types'
import { distanceM, isValidLatLng } from './geo'

// Server-side check-in rules (owned by Developer 1). The app imports the same constants to
// explain failures, but only the checkIn function's verdict counts.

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

export interface LastStamp {
  lat: number
  lng: number
  atMs: number
}

export type VerifyOutcome =
  | { ok: true; distanceM: number; allowedM: number; flags: string[] }
  | { ok: false; status: Exclude<CheckInStatus, 'VERIFIED'>; distanceM?: number; allowedM?: number }

export function allowedDistanceM(dest: Destination, accuracyM: number): number {
  return dest.radiusM + Math.min(Math.max(accuracyM, 0), ACCURACY_ALLOWANCE_CAP_M)
}

/**
 * Decides whether a position proves a visit. Pure: the caller supplies the clock and the
 * user's previous stamp (its destination's coordinates, never the user's raw position).
 */
export function verifyPosition(dest: Destination, input: CheckInInput, nowMs: number, last?: LastStamp): VerifyOutcome {
  const { lat, lng, accuracyM, positionTimestamp } = input
  const maxAccuracy = dest.radiusM >= 1000 ? MAX_ACCURACY_LARGE_SITE_M : MAX_ACCURACY_M

  if (!isValidLatLng(lat, lng) || !Number.isFinite(accuracyM) || accuracyM <= 0 || accuracyM > maxAccuracy) {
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
