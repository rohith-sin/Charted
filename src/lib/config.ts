// App-wide constants. Owned by Developer 1.

export const AWS_REGION = 'ap-southeast-2'

/** Shared Amazon Location API key (maps only), from the git-ignored .env.local. */
export const LOCATION_API_KEY: string = import.meta.env.VITE_LOCATION_API_KEY ?? ''

/**
 * Amazon Location "Standard" map style with India's political view. Required: Amazon
 * Location's docs say political views must be used to comply with local mapping law.
 * The atlas overlays published district geometry.
 */
export function mapStyleUrl(colorScheme: 'Light' | 'Dark' = 'Light'): string {
  const q = new URLSearchParams({ key: LOCATION_API_KEY, 'political-view': 'IND', 'color-scheme': colorScheme })
  return `https://maps.geo.${AWS_REGION}.amazonaws.com/v2/styles/Standard/descriptor?${q}`
}

/** Keeps the map (and tile spend) on India: [west, south], [east, north]. */
export const INDIA_BOUNDS: [[number, number], [number, number]] = [[66, 5], [99, 38]]
/** Zoomed out, the globe turns freely to show the Earth; from this zoom in, the map stays on India. */
export const INDIA_LOCK_ZOOM = 4
export const MAP_MIN_ZOOM = 0
export const MAP_MAX_ZOOM = 19
