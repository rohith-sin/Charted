import { createHash } from 'node:crypto'
import { ACHIEVEMENTS, achievementProgress } from '../../../shared/game/achievements'
import { REVEAL_RADIUS_M } from '../../../shared/game/fog'
import type { AchievementView, Destination, DiscoveredPlace, GameMap, MysteryMarker, Stamp } from '../../../shared/types'

// Builds what the app may know (owned by Developer 1). Pure, so the redaction rules are unit
// tested: an undiscovered place is a "?" with an opaque id, never its name, rarity or photo.

/** Opaque, stable marker id. Not reversible without guessing the destination id. */
export function markerId(destinationId: string): string {
  return createHash('sha256').update(`charted-marker:${destinationId}`).digest('base64url').slice(0, 12)
}

export const SECRET_DESCRIPTION = 'Discover the right places to reveal this badge.'

export type VisitRow = Pick<Stamp, 'destinationId' | 'stateCode' | 'category' | 'rarity' | 'visitedAt' | 'xpAwarded' | 'source'>
export interface AchievementRow {
  achievementId: string
  unlockedAt: string
}

export function discoveredPlace(d: Destination, v: Pick<VisitRow, 'visitedAt' | 'xpAwarded' | 'source'>): DiscoveredPlace {
  return {
    markerId: markerId(d.id), id: d.id, name: d.name, stateCode: d.stateCode, locality: d.locality,
    lat: d.lat, lng: d.lng, radiusM: d.radiusM, category: d.category, rarity: d.rarity, blurb: d.blurb,
    unesco: !!d.unesco, image: d.image ?? null, visitedAt: v.visitedAt, xpAwarded: v.xpAwarded, source: v.source,
  }
}

export function mysteryMarker(d: Destination): MysteryMarker {
  // Explicit fields only: adding a field to Destination must never leak it here.
  return { markerId: markerId(d.id), lat: d.lat, lng: d.lng, radiusM: d.radiusM, stateCode: d.stateCode }
}

export function buildGameMap(
  destinations: readonly Destination[],
  visits: readonly VisitRow[],
  achievements: readonly AchievementRow[],
): GameMap {
  const byDest = new Map(visits.map((v) => [v.destinationId, v]))
  const discovered: DiscoveredPlace[] = []
  const mysteries: MysteryMarker[] = []
  for (const d of destinations) {
    const v = byDest.get(d.id)
    if (v) discovered.push(discoveredPlace(d, v))
    else mysteries.push(mysteryMarker(d))
  }
  discovered.sort((a, b) => a.visitedAt.localeCompare(b.visitedAt))

  const unlockedAt = new Map(achievements.map((a) => [a.achievementId, a.unlockedAt]))
  const views: AchievementView[] = ACHIEVEMENTS.map((a) => {
    const at = unlockedAt.get(a.id) ?? null
    const p = achievementProgress(a, visits)
    const secret = !!a.secret
    return {
      id: a.id, name: a.name, rarity: a.rarity, secret, unlocked: at !== null, unlockedAt: at,
      description: secret && at === null ? SECRET_DESCRIPTION : a.description,
      current: at !== null ? p.target : Math.min(p.current, p.target), target: p.target,
    }
  })

  return { mysteries, discovered, achievements: views, revealRadiusM: REVEAL_RADIUS_M }
}
