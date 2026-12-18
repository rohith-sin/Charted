import type { CheckInResult } from '../../shared/types'
import type { GeoErrorCode } from './geolocation'

// User-facing text for every check-in outcome. Owned by Developer 1; Developer 2 may reword.

export function checkInMessage(r: CheckInResult): string {
  switch (r.status) {
    case 'VERIFIED': return 'New discovery unlocked!'
    case 'ALREADY_COLLECTED': return 'You already have this stamp.'
    case 'TOO_FAR':
      return r.distanceM != null && r.allowedM != null
        ? `You're ${formatDistance(r.distanceM)} away. Get within ${formatDistance(r.allowedM)} to collect this stamp.`
        : "You're too far away to collect this stamp."
    case 'LOW_ACCURACY': return "Your GPS signal is too weak. Step outside or away from tall buildings and try again."
    case 'STALE_POSITION': return 'Your location reading was out of date. Try again.'
    case 'IMPOSSIBLE_TRAVEL': return "That's further than anyone could travel since your last stamp. Try again later."
    case 'RATE_LIMITED': return "You've hit the check-in limit for now. Try again later."
    case 'UNKNOWN_DESTINATION': return "This place isn't in the catalogue."
    case 'NO_PROFILE': return 'Finish setting up your profile first.'
    case 'NOTHING_NEARBY': return "There's nothing to discover right here. Keep exploring."
    case 'DEMO_READ_ONLY': return "The demo account is read-only, so it can't collect stamps. Create your own account to discover places."
  }
}

export function geoErrorMessage(code: GeoErrorCode): string {
  switch (code) {
    case 'DENIED': return 'Location is blocked. Allow location for Charted in your browser settings, then try again.'
    case 'UNSUPPORTED': return "This browser can't share your location."
    case 'TIMEOUT': return "Couldn't get a GPS fix. Step outside and try again."
    case 'UNAVAILABLE': return 'Your location is unavailable right now. Try again.'
  }
}

export function formatDistance(m: number): string {
  return m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(m < 10_000 ? 1 : 0)} km`
}
