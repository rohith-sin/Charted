// Shared contracts used by the web app (src/) and the backend functions (amplify/).
// Change these only in a small PR that every lane reviews: see TASKS.md.
//
// The API exposes labels and categories only for public district attractions.

export const RARITIES = ['COMMON', 'UNCOMMON', 'RARE', 'EPIC', 'LEGENDARY'] as const
export type Rarity = (typeof RARITIES)[number]

export const CATEGORIES = ['HERITAGE', 'MOUNTAIN', 'COAST', 'SPIRITUAL', 'WILDLIFE', 'CITY'] as const
export type Category = (typeof CATEGORIES)[number]

/**
 * Adventure and seasonal labels on a destination, shown as badges once it's discovered and used to
 * highlight trekking and snow places on the map. Facts about the place, never hints: a mystery
 * ("?") never carries them. TREK: reached on foot; WINTER_TREK: a trek done in winter; SNOW: snow
 * play or snowbound in winter; WINTER_SPECIAL: a seasonal event, shown only in winter (Dec-Feb);
 * SEASONAL: open or reachable only part of the year.
 */
export const ADVENTURE_TAGS = ['TREK', 'WINTER_TREK', 'SNOW', 'WINTER_SPECIAL', 'SEASONAL'] as const
export type AdventureTag = (typeof ADVENTURE_TAGS)[number]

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
  /** Adventure and seasonal badges (see ADVENTURE_TAGS). Leave out when none apply. */
  adventure?: AdventureTag[]
  /** Shown only after discovery. Leave out rather than use an image we can't license. */
  image?: DestinationImage
}

/**
 * A photo linked from Wikimedia Commons (no copies on our servers). Only CC0, public domain,
 * CC BY or CC BY-SA files; the credit and licence are shown next to the photo.
 */
export interface DestinationImage {
  /** upload.wikimedia.org URL, ideally a ~800 px thumbnail. */
  url: string
  /** The file's Commons page, linked from the credit. */
  sourceUrl: string
  /** Author as Commons states it, e.g. "Photo: Jane Doe". */
  credit: string
  /** e.g. "CC BY-SA 4.0" */
  license: string
}

/** Fields of a place that verification needs. Both markers and destinations have them. */
export interface PlaceGeometry {
  lat: number
  lng: number
  radiusM: number
}

/** Without a label, geometry describes a masked search area and must never be used for navigation. */
export interface MysteryMarker extends PlaceGeometry {
  label?: string
  kind?: Category
  /** Opaque and stable. Not the destination id. */
  markerId: string
  /** Lets the passport show "1 of 4 discovered in Delhi". */
  stateCode: StateCode
}

/** A discovered place: everything unlocked, plus when and how it was discovered. */
export interface DiscoveredPlace extends PlaceGeometry {
  /** Same markerId the place had as a mystery, so the "?" can flip in place. */
  markerId: string
  id: string
  name: string
  stateCode: StateCode
  locality: string
  category: Category
  rarity: Rarity
  blurb: string
  unesco: boolean
  /** The catalogue's adventure tags; null (or absent, from an older backend) when it has none listed. */
  adventure?: AdventureTag[] | null
  image: DestinationImage | null
  visitedAt: string
  xpAwarded: number
  source: 'GPS' | 'DEMO_SEED'
}

/** A badge as the app sees it. Secret badges keep their description hidden until unlocked. */
export interface AchievementView {
  id: string
  name: string
  description: string
  rarity: Rarity
  secret: boolean
  unlocked: boolean
  unlockedAt: string | null
  /** Progress towards the target; equals target once unlocked. */
  current: number
  target: number
}

/** Everything the map, passport and badge screens draw. Returned by getMap. */
export interface GameMap {
  mysteries: MysteryMarker[]
  /** Oldest first. */
  discovered: DiscoveredPlace[]
  achievements: AchievementView[]
  /** Radius of the full-colour area revealed around each discovered place. */
  revealRadiusM: number
  /** Places and discoveries per state, over the whole catalogue (even when `scoped`). */
  stateTotals: StateTotal[]
  /** True when `mysteries` was limited to a bounding box (getMap with bbox). */
  scoped: boolean
}

export interface StateTotal {
  stateCode: StateCode
  total: number
  discovered: number
}

/** [west, south, east, north] in degrees. */
export type Bbox = [number, number, number, number]

/** What the discover mutation sends: a position only. The server works out which place it is. */
export interface PositionInput {
  lat: number
  lng: number
  /** GeolocationCoordinates.accuracy, metres. */
  accuracyM: number
  /** GeolocationPosition.timestamp, epoch milliseconds. */
  positionTimestamp: number
}

/** What the checkIn mutation sends. Coordinates are used for verification only and never stored. */
export interface CheckInInput extends PositionInput {
  destinationId: string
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
  /** discover only: no place's discovery radius contains the position. */
  'NOTHING_NEARBY',
  /** The demo account is shared by every judge, so it can look around but never collects a stamp. */
  'DEMO_READ_ONLY',
] as const
export type CheckInStatus = (typeof CHECK_IN_STATUSES)[number]

/** What the checkIn and discover mutations return. Only VERIFIED awards anything. */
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
  /** The place, fully unlocked. Set when VERIFIED. */
  place?: DiscoveredPlace | null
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

/** A stamp on a public passport: the place's name is public once its owner discovered it. */
export interface PublicStamp extends Stamp {
  name: string
  locality: string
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
  stamps: PublicStamp[]
  achievementIds: string[]
  /** Every unlocked badge with its name, rarest first (the badge catalogue is server-only). */
  badges: PublicBadge[]
  /** Badges the owner pinned to their showcase (at most 3); empty means "rarest first". */
  showcaseIds: string[]
  /** The unlocked badge the owner uses as their avatar; null means initials. */
  avatarBadgeId: string | null
  /** True when the signed-in viewer owns this profile. */
  isOwner: boolean
  joinedAt: string
}

/** An unlocked badge as a public profile shows it. */
export interface PublicBadge {
  id: string
  name: string
  rarity: Rarity
}

/** At most this many badges can be pinned to a profile showcase. */
export const SHOWCASE_MAX = 3
