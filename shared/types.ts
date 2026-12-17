// Shared contracts used by the web app (src/) and the backend functions (amplify/).
// Change these only in a small PR that every lane reviews: see TASKS.md.

export const RARITIES = ['COMMON', 'UNCOMMON', 'RARE', 'EPIC', 'LEGENDARY'] as const
export type Rarity = (typeof RARITIES)[number]

export const CATEGORIES = ['HERITAGE', 'MOUNTAIN', 'COAST', 'SPIRITUAL', 'WILDLIFE', 'CITY'] as const
export type Category = (typeof CATEGORIES)[number]

/** Internal two-letter code for one of India's 36 states and union territories (see shared/catalogue/states.ts). */
export type StateCode = string

export interface Destination {
  /** Stable kebab-case id. Never rename one after launch: visits reference it. */
  id: string
  name: string
  stateCode: StateCode
  /** Nearest town or district, display only. */
  locality: string
  lat: number
  lng: number
  /** Check-in radius in metres: about 150 for a monument, 300 default, up to 3000 for a park or beach. */
  radiusM: number
  category: Category
  rarity: Rarity
  /** One or two sentences, written by us. */
  blurb: string
  /** Wikidata item id (for example "Q9141") the coordinates were checked against. */
  wikidataId: string
  unesco?: boolean
}

/** What the checkIn mutation sends. Coordinates are used for verification only and never stored. */
export interface CheckInInput {
  destinationId: string
  lat: number
  lng: number
  /** GeolocationCoordinates.accuracy, metres. */
  accuracyM: number
  /** GeolocationPosition.timestamp, epoch milliseconds. */
  positionTimestamp: number
}

export const CHECK_IN_STATUSES = [
  'VERIFIED',
  'ALREADY_COLLECTED',
  'TOO_FAR',
  'LOW_ACCURACY',
  'STALE_POSITION',
  'IMPOSSIBLE_TRAVEL',
  'RATE_LIMITED',
  'UNKNOWN_DESTINATION',
  'NO_PROFILE',
] as const
export type CheckInStatus = (typeof CHECK_IN_STATUSES)[number]

/** What the checkIn mutation returns. Only VERIFIED awards anything. */
export interface CheckInResult {
  status: CheckInStatus
  /** Distance from the destination in metres, when it was computed. */
  distanceM?: number | null
  /** Largest distance that would have been accepted, for "get within X m" messages. */
  allowedM?: number | null
  xpGained: number
  totalXp: number
  level: number
  leveledUp: boolean
  /** Achievement ids unlocked by this check-in. */
  unlockedAchievementIds: string[]
}

/** A collected stamp as the app sees it. Mirrors the Visit model. */
export interface Stamp {
  destinationId: string
  stateCode: StateCode
  category: Category
  rarity: Rarity
  visitedAt: string
  xpAwarded: number
  /** GPS for real check-ins, DEMO_SEED for the clearly labelled demo account. */
  source: 'GPS' | 'DEMO_SEED'
}

/** Returned by getPublicProfile: everything a stranger may see. Never includes coordinates. */
export interface PublicProfile {
  handle: string
  displayName: string
  homeState: StateCode | null
  bio: string | null
  isDemo: boolean
  xp: number
  level: number
  stampCount: number
  stateCount: number
  stamps: Stamp[]
  achievementIds: string[]
  joinedAt: string
}
