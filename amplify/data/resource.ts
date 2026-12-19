import { type ClientSchema, a, defineData } from '@aws-amplify/backend'
import { checkIn } from '../functions/check-in/resource'
import { profile } from '../functions/profile/resource'

// Owned by Developer 1. Security model:
// - Clients can only READ their own records (owner = Cognito sub). They cannot create,
//   update or delete any model directly.
// - Every write goes through a custom mutation backed by a Lambda function that validates
//   input and writes DynamoDB itself (see amplify/backend.ts for the table grants).
// - Other people's data is served only by getPublicProfile, which honours isPublic and
//   never returns coordinates.
// - Only public district sites expose labels and precise geometry. Other sites retain masked search areas.

const schema = a.schema({
  Rarity: a.enum(['COMMON', 'UNCOMMON', 'RARE', 'EPIC', 'LEGENDARY']),
  Category: a.enum(['HERITAGE', 'MOUNTAIN', 'COAST', 'SPIRITUAL', 'WILDLIFE', 'CITY']),
  StampSource: a.enum(['GPS', 'DEMO_SEED']),

  /** One per user: profile, totals and the anti-cheat state the checkIn function needs. */
  UserProfile: a
    .model({
      userId: a.id().required(),
      handle: a.string().required(),
      displayName: a.string().required(),
      homeState: a.string(),
      bio: a.string(),
      isPublic: a.boolean().required(),
      isDemo: a.boolean().required(),
      /** An unlocked badge shown instead of initials. */
      avatarBadgeId: a.string(),
      /** Up to 3 unlocked badges pinned to the profile showcase. */
      showcaseIds: a.string().array(),
      xp: a.integer().required(),
      level: a.integer().required(),
      stampCount: a.integer().required(),
      stateCount: a.integer().required(),
      // Anti-cheat state. lastStamp* are the last destination's coordinates, not the user's.
      lastStampLat: a.float(),
      lastStampLng: a.float(),
      lastStampAt: a.datetime(),
      stampDay: a.string(),
      stampsToday: a.integer(),
      failedWindowStart: a.datetime(),
      failedAttempts: a.integer(),
    })
    .identifier(['userId'])
    .authorization((allow) => [allow.ownerDefinedIn('userId').identityClaim('sub').to(['read'])]),

  /** One per user per destination: the key makes a second stamp impossible. */
  Visit: a
    .model({
      userId: a.id().required(),
      destinationId: a.string().required(),
      stateCode: a.string().required(),
      category: a.ref('Category').required(),
      rarity: a.ref('Rarity').required(),
      visitedAt: a.datetime().required(),
      xpAwarded: a.integer().required(),
      distanceM: a.integer().required(),
      accuracyM: a.integer().required(),
      flags: a.string().array(),
      source: a.ref('StampSource').required(),
    })
    .identifier(['userId', 'destinationId'])
    .authorization((allow) => [allow.ownerDefinedIn('userId').identityClaim('sub').to(['read'])]),

  UserAchievement: a
    .model({
      userId: a.id().required(),
      achievementId: a.string().required(),
      rarity: a.ref('Rarity').required(),
      unlockedAt: a.datetime().required(),
      xpAwarded: a.integer().required(),
    })
    .identifier(['userId', 'achievementId'])
    .authorization((allow) => [allow.ownerDefinedIn('userId').identityClaim('sub').to(['read'])]),

  /** Reserves handles; written with a condition so two users can never share one. */
  Handle: a
    .model({
      handle: a.string().required(),
      userId: a.id().required(),
    })
    .identifier(['handle'])
    .authorization((allow) => [allow.ownerDefinedIn('userId').identityClaim('sub').to(['read'])]),

  CheckInResult: a.customType({
    status: a.string().required(),
    distanceM: a.integer(),
    allowedM: a.integer(),
    xpGained: a.integer().required(),
    totalXp: a.integer().required(),
    level: a.integer().required(),
    leveledUp: a.boolean().required(),
    unlockedAchievementIds: a.string().required().array().required(),
    /** The discovered place, fully unlocked. Set when status is VERIFIED. */
    place: a.ref('DiscoveredPlace'),
  }),

  DestinationImage: a.customType({
    url: a.string().required(),
    sourceUrl: a.string().required(),
    credit: a.string().required(),
    license: a.string().required(),
  }),

  /** Unlabelled entries carry a masked search area. Labelled entries are public district sites. */
  MysteryMarker: a.customType({
    label: a.string(),
    kind: a.string(),
    markerId: a.string().required(),
    lat: a.float().required(),
    lng: a.float().required(),
    radiusM: a.integer().required(),
    stateCode: a.string().required(),
  }),

  DiscoveredPlace: a.customType({
    markerId: a.string().required(),
    id: a.string().required(),
    name: a.string().required(),
    stateCode: a.string().required(),
    locality: a.string().required(),
    lat: a.float().required(),
    lng: a.float().required(),
    radiusM: a.integer().required(),
    category: a.string().required(),
    rarity: a.string().required(),
    blurb: a.string().required(),
    unesco: a.boolean().required(),
    adventure: a.string().required().array(),
    image: a.ref('DestinationImage'),
    visitedAt: a.string().required(),
    xpAwarded: a.integer().required(),
    source: a.string().required(),
  }),

  AchievementView: a.customType({
    id: a.string().required(),
    name: a.string().required(),
    description: a.string().required(),
    rarity: a.string().required(),
    secret: a.boolean().required(),
    unlocked: a.boolean().required(),
    unlockedAt: a.string(),
    current: a.integer().required(),
    target: a.integer().required(),
  }),

  StateTotal: a.customType({
    stateCode: a.string().required(),
    total: a.integer().required(),
    discovered: a.integer().required(),
  }),

  GameMap: a.customType({
    mysteries: a.ref('MysteryMarker').required().array().required(),
    discovered: a.ref('DiscoveredPlace').required().array().required(),
    achievements: a.ref('AchievementView').required().array().required(),
    revealRadiusM: a.integer().required(),
    /** Per-state counts over the whole catalogue, so screens never depend on the full mystery list. */
    stateTotals: a.ref('StateTotal').required().array().required(),
    /** True when mysteries were limited to the requested bounding box. */
    scoped: a.boolean().required(),
  }),

  SaveProfileResult: a.customType({
    ok: a.boolean().required(),
    /** INVALID_HANDLE, HANDLE_TAKEN, INVALID_INPUT, INVALID_BADGE */
    error: a.string(),
  }),

  PublicStamp: a.customType({
    destinationId: a.string().required(),
    stateCode: a.string().required(),
    category: a.string().required(),
    rarity: a.string().required(),
    visitedAt: a.string().required(),
    xpAwarded: a.integer().required(),
    source: a.string().required(),
    name: a.string().required(),
    locality: a.string().required(),
  }),

  PublicBadge: a.customType({
    id: a.string().required(),
    name: a.string().required(),
    rarity: a.string().required(),
  }),

  PublicProfile: a.customType({
    handle: a.string().required(),
    displayName: a.string().required(),
    homeState: a.string(),
    bio: a.string(),
    isDemo: a.boolean().required(),
    xp: a.integer().required(),
    level: a.integer().required(),
    stampCount: a.integer().required(),
    stateCount: a.integer().required(),
    joinedAt: a.string().required(),
    stamps: a.ref('PublicStamp').required().array().required(),
    achievementIds: a.string().required().array().required(),
    badges: a.ref('PublicBadge').required().array().required(),
    showcaseIds: a.string().required().array().required(),
    avatarBadgeId: a.string(),
    isOwner: a.boolean().required(),
  }),

  checkIn: a
    .mutation()
    .arguments({
      destinationId: a.string().required(),
      lat: a.float().required(),
      lng: a.float().required(),
      accuracyM: a.float().required(),
      positionTimestamp: a.float().required(),
    })
    .returns(a.ref('CheckInResult'))
    .authorization((allow) => [allow.authenticated()])
    .handler(a.handler.function(checkIn)),

  /** Automatic discovery during an exploration session: a position only. Same rules as checkIn. */
  discover: a
    .mutation()
    .arguments({
      lat: a.float().required(),
      lng: a.float().required(),
      accuracyM: a.float().required(),
      positionTimestamp: a.float().required(),
    })
    .returns(a.ref('CheckInResult'))
    .authorization((allow) => [allow.authenticated()])
    .handler(a.handler.function(checkIn)),

  /**
   * The caller's map: "?" markers, discovered places and badge progress. Pass all four bounds
   * to get only the mysteries whose search area overlaps that box (for large catalogues).
   */
  getMap: a
    .query()
    .arguments({ west: a.float(), south: a.float(), east: a.float(), north: a.float() })
    .returns(a.ref('GameMap'))
    .authorization((allow) => [allow.authenticated()])
    .handler(a.handler.function(checkIn)),

  /** Creates the profile on first call (handle required), updates it afterwards (handle ignored). */
  saveProfile: a
    .mutation()
    .arguments({
      handle: a.string(),
      displayName: a.string().required(),
      homeState: a.string(),
      bio: a.string(),
      isPublic: a.boolean().required(),
      /** Omit to keep the current value; null clears it. Must be an unlocked badge. */
      avatarBadgeId: a.string(),
      /** Omit to keep the current value. Up to 3 unlocked badges, in display order. */
      showcaseIds: a.string().array(),
    })
    .returns(a.ref('SaveProfileResult'))
    .authorization((allow) => [allow.authenticated()])
    .handler(a.handler.function(profile)),

  /** Null when the handle doesn't exist or the profile is private (and not your own). */
  getPublicProfile: a
    .query()
    .arguments({ handle: a.string().required() })
    .returns(a.ref('PublicProfile'))
    .authorization((allow) => [allow.authenticated(), allow.guest()])
    .handler(a.handler.function(profile)),
})

export type Schema = ClientSchema<typeof schema>

export const data = defineData({
  schema,
  authorizationModes: {
    defaultAuthorizationMode: 'userPool',
  },
})
