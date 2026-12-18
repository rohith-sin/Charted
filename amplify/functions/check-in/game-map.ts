import { attractions } from '../../../shared/catalogue/atlas'
import { createHmac } from 'node:crypto'
import { achievementProgress } from '../../../shared/game/achievements'
import { REVEAL_RADIUS_M } from '../../../shared/game/circles'
import { distanceM } from '../../../shared/game/geo'
import { ACCURACY_ALLOWANCE_CAP_M } from '../../../shared/game/verify'
import type {
  AchievementView, Bbox, Destination, DiscoveredPlace, GameMap, MysteryMarker, PlaceGeometry, Stamp, StateTotal,
} from '../../../shared/types'
import type { Catalogue } from '../_shared/catalogue'

// Builds what the app may know (owned by Developer 1). Pure, so the redaction rules are unit
// tested. An unlisted, undiscovered place is a "?" with an opaque id and a SEARCH AREA: a circle that
// contains the place's whole discovery zone, centred at a secret, per-place offset. The app
// never receives a place's true coordinates, name, rarity or photo until it is discovered.
//
// `secret` comes from the MARKER_SECRET environment variable (amplify/backend.ts). Without it
// nobody can recompute marker ids or undo the offsets from the public destination ids.

/** Opaque, stable marker id: an HMAC, so it can't be reversed by hashing guessed ids. */
export function markerId(destinationId: string, secret: string): string {
  return createHmac('sha256', secret).update(`marker:${destinationId}`).digest('base64url').slice(0, 16)
}

/** Smallest search area, in metres: a walk of a few minutes from edge to centre. */
export const MIN_SEARCH_RADIUS_M = 1500
/** The search area is this many times the place's largest accepted distance. */
const SEARCH_FACTOR = 2.5
/** Room left for rounding the centre to 4 decimals (about 11 m). */
const ROUNDING_MARGIN_M = 20
const M_PER_DEG_LAT = 111_320

const round4 = (x: number) => Math.round(x * 1e4) / 1e4

/**
 * The circle shown instead of a "?"'s true position. Deterministic for a given secret, so it
 * doesn't move between loads (moving would let someone intersect many circles). Guarantees:
 * - every position that could discover the place (radius + accuracy allowance) lies inside it;
 * - the true position is at least 30% of the free room away from the centre, so the centre is
 *   never the answer.
 */
export function searchArea(d: PlaceGeometry & { id: string }, secret: string): PlaceGeometry {
  const reach = d.radiusM + ACCURACY_ALLOWANCE_CAP_M
  const radiusM = Math.max(MIN_SEARCH_RADIUS_M, Math.ceil((SEARCH_FACTOR * reach) / 50) * 50)
  const h = createHmac('sha256', secret).update(`area:${d.id}`).digest()
  const u1 = h.readUInt32BE(0) / 2 ** 32
  const u2 = h.readUInt32BE(4) / 2 ** 32
  const offset = (radiusM - reach - ROUNDING_MARGIN_M) * (0.3 + 0.7 * u1)
  const bearing = 2 * Math.PI * u2
  const lat = d.lat + (offset * Math.cos(bearing)) / M_PER_DEG_LAT
  const lng = d.lng + (offset * Math.sin(bearing)) / (M_PER_DEG_LAT * Math.cos((d.lat * Math.PI) / 180))
  return { lat: round4(lat), lng: round4(lng), radiusM }
}

/** Whether a position lies inside the search area of any not-yet-collected place. */
export function inAnySearchArea(
  destinations: readonly Destination[],
  pos: { lat: number; lng: number },
  collected: ReadonlySet<string>,
  secret: string,
): boolean {
  return destinations.some((d) => {
    if (collected.has(d.id)) return false
    const a = searchArea(d, secret)
    return distanceM(pos.lat, pos.lng, a.lat, a.lng) <= a.radiusM
  })
}

export const SECRET_DESCRIPTION = 'Discover the right places to reveal this badge.'

export type VisitRow = Pick<Stamp, 'destinationId' | 'stateCode' | 'category' | 'rarity' | 'visitedAt' | 'xpAwarded' | 'source'>
export interface AchievementRow {
  achievementId: string
  unlockedAt: string
}

export function discoveredPlace(d: Destination, v: Pick<VisitRow, 'visitedAt' | 'xpAwarded' | 'source'>, secret: string): DiscoveredPlace {
  return {
    markerId: markerId(d.id, secret), id: d.id, name: d.name, stateCode: d.stateCode, locality: d.locality,
    lat: d.lat, lng: d.lng, radiusM: d.radiusM, category: d.category, rarity: d.rarity, blurb: d.blurb,
    unesco: !!d.unesco, adventure: d.adventure ?? null, image: d.image ?? null, visitedAt: v.visitedAt, xpAwarded: v.xpAwarded, source: v.source,
  }
}

const publicSites = new Set(attractions.map(a => a.id))

export function mysteryMarker(d: Destination, secret: string): MysteryMarker {
  // Explicit fields only: adding a field to Destination must never leak it here.
  if (publicSites.has(d.id)) {
    return { label: d.name, kind: d.category, markerId: markerId(d.id, secret), lat: d.lat, lng: d.lng, radiusM: d.radiusM, stateCode: d.stateCode }
  }
  const area = searchArea(d, secret)
  return { markerId: markerId(d.id, secret), lat: area.lat, lng: area.lng, radiusM: area.radiusM, stateCode: d.stateCode }
}

/** Whether a search area overlaps a [west, south, east, north] box (checked on the box grown by the radius). */
function overlaps(area: PlaceGeometry, [w, s, e, n]: Bbox): boolean {
  const dLat = area.radiusM / M_PER_DEG_LAT
  const dLng = area.radiusM / (M_PER_DEG_LAT * Math.cos((area.lat * Math.PI) / 180))
  return area.lat >= s - dLat && area.lat <= n + dLat && area.lng >= w - dLng && area.lng <= e + dLng
}

export function buildGameMap(
  catalogue: Pick<Catalogue, 'destinations' | 'destinationById' | 'achievements'>,
  visits: readonly VisitRow[],
  achievements: readonly AchievementRow[],
  secret: string,
  bbox?: Bbox | null,
): GameMap {
  const byDest = new Map(visits.map((v) => [v.destinationId, v]))
  const discovered: DiscoveredPlace[] = []
  const mysteries: MysteryMarker[] = []
  const totals = new Map<string, StateTotal>()
  for (const d of catalogue.destinations) {
    const t = totals.get(d.stateCode) ?? { stateCode: d.stateCode, total: 0, discovered: 0 }
    t.total++
    totals.set(d.stateCode, t)
    const v = byDest.get(d.id)
    if (v) {
      t.discovered++
      discovered.push(discoveredPlace(d, v, secret))
      continue
    }
    const m = mysteryMarker(d, secret)
    if (!bbox || overlaps(m, bbox)) mysteries.push(m)
  }
  discovered.sort((a, b) => a.visitedAt.localeCompare(b.visitedAt))

  const unlockedAt = new Map(achievements.map((a) => [a.achievementId, a.unlockedAt]))
  const views: AchievementView[] = catalogue.achievements.map((a) => {
    const at = unlockedAt.get(a.id) ?? null
    const p = achievementProgress(a, visits, catalogue.destinationById)
    const secretBadge = !!a.secret
    return {
      id: a.id, name: a.name, rarity: a.rarity, secret: secretBadge, unlocked: at !== null, unlockedAt: at,
      description: secretBadge && at === null ? SECRET_DESCRIPTION : a.description,
      current: at !== null ? p.target : Math.min(p.current, p.target), target: p.target,
    }
  })

  return {
    mysteries,
    discovered,
    achievements: views,
    revealRadiusM: REVEAL_RADIUS_M,
    stateTotals: [...totals.values()].sort((a, b) => a.stateCode.localeCompare(b.stateCode)),
    scoped: !!bbox,
  }
}
