import type { CheckInInput } from '../../shared/types'

// Owned by Developer 1 (it feeds verification). Browsers only allow GPS on https or localhost.

export type GeoErrorCode = 'UNSUPPORTED' | 'DENIED' | 'UNAVAILABLE' | 'TIMEOUT'

export class GeoError extends Error {
  readonly code: GeoErrorCode
  constructor(code: GeoErrorCode) {
    super(code)
    this.code = code
  }
}

/**
 * Watches GPS for up to `ms` and resolves with the most accurate reading. Stops early once a
 * reading is good to 20 m. Rejects with GeoError if no reading arrives.
 */
export function bestPosition(ms = 10_000): Promise<GeolocationPosition> {
  if (!('geolocation' in navigator)) return Promise.reject(new GeoError('UNSUPPORTED'))
  return new Promise((resolve, reject) => {
    let best: GeolocationPosition | null = null
    const finish = () => {
      navigator.geolocation.clearWatch(id)
      clearTimeout(timer)
      if (best) resolve(best)
      else reject(new GeoError('TIMEOUT'))
    }
    const id = navigator.geolocation.watchPosition(
      (pos) => {
        if (!best || pos.coords.accuracy < best.coords.accuracy) best = pos
        if (pos.coords.accuracy <= 20) finish()
      },
      (err) => {
        if (best) return finish()
        navigator.geolocation.clearWatch(id)
        clearTimeout(timer)
        reject(new GeoError(err.code === err.PERMISSION_DENIED ? 'DENIED' : err.code === err.TIMEOUT ? 'TIMEOUT' : 'UNAVAILABLE'))
      },
      { enableHighAccuracy: true, maximumAge: 0, timeout: ms },
    )
    const timer = setTimeout(finish, ms)
  })
}

export function toCheckInInput(destinationId: string, pos: GeolocationPosition): CheckInInput {
  return {
    destinationId,
    lat: pos.coords.latitude,
    lng: pos.coords.longitude,
    accuracyM: pos.coords.accuracy,
    positionTimestamp: pos.timestamp,
  }
}
