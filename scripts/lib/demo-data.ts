import { ACHIEVEMENT_BY_ID, evaluateAchievements } from '../../shared/game/achievements'
import { ACHIEVEMENT_XP, NEW_STATE_BONUS_XP, STAMP_XP, levelForXp } from '../../shared/game/xp'
import type { Destination } from '../../shared/types'

// Pure builder for the seeded demo account (no AWS calls; unit-tested). The award rules are
// the same shared/game functions the checkIn function uses, so demo totals match what real
// check-ins would have produced. Every stamp is marked DEMO_SEED; the profile is isDemo.

export interface DemoVisit {
  destinationId: string
  stateCode: string
  category: Destination['category']
  rarity: Destination['rarity']
  visitedAt: string
  xpAwarded: number
}

export interface DemoAchievement {
  achievementId: string
  rarity: Destination['rarity']
  unlockedAt: string
  xpAwarded: number
}

export interface DemoData {
  visits: DemoVisit[]
  achievements: DemoAchievement[]
  xp: number
  level: number
  stampCount: number
  stateCount: number
  last: { lat: number; lng: number; at: string } | null
}

/**
 * Picks up to `count` destinations, one state at a time (round-robin over states sorted by
 * code), so the demo passport spans as many states as the catalogue allows. Deterministic.
 */
export function pickDemoDestinations(all: readonly Destination[], count: number): Destination[] {
  const byState = new Map<string, Destination[]>()
  for (const d of [...all].sort((a, b) => a.id.localeCompare(b.id))) {
    byState.set(d.stateCode, [...(byState.get(d.stateCode) ?? []), d])
  }
  const queues = [...byState.keys()].sort().map((k) => byState.get(k)!)
  const picked: Destination[] = []
  while (picked.length < count && queues.some((q) => q.length)) {
    for (const q of queues) {
      const d = q.shift()
      if (d && picked.length < count) picked.push(d)
    }
  }
  return picked
}

/** Spreads visits evenly between two dates (inclusive) at 10:30 IST, in the given order. */
export function demoDates(n: number, fromIso: string, toIso: string): string[] {
  const from = Date.parse(fromIso)
  const to = Date.parse(toIso)
  const step = n > 1 ? (to - from) / (n - 1) : 0
  return Array.from({ length: n }, (_, i) => {
    const day = new Date(from + step * i).toISOString().slice(0, 10)
    return `${day}T05:00:00.000Z` // 10:30 IST
  })
}

/** Replays the visits in order, awarding exactly as the checkIn function would. */
export function buildDemoData(destinations: readonly Destination[], dates: readonly string[]): DemoData {
  if (destinations.length !== dates.length) throw new Error('One date per destination')
  const visits: DemoVisit[] = []
  const achievements: DemoAchievement[] = []
  const owned = new Set<string>()
  let xp = 0

  destinations.forEach((d, i) => {
    const newState = !visits.some((v) => v.stateCode === d.stateCode)
    const stampXp = STAMP_XP[d.rarity] + (newState ? NEW_STATE_BONUS_XP : 0)
    visits.push({ destinationId: d.id, stateCode: d.stateCode, category: d.category, rarity: d.rarity, visitedAt: dates[i], xpAwarded: stampXp })
    xp += stampXp
    for (const id of evaluateAchievements(visits)) {
      if (owned.has(id)) continue
      owned.add(id)
      const rarity = ACHIEVEMENT_BY_ID.get(id)!.rarity
      achievements.push({ achievementId: id, rarity, unlockedAt: dates[i], xpAwarded: ACHIEVEMENT_XP[rarity] })
      xp += ACHIEVEMENT_XP[rarity]
    }
  })

  const lastDest = destinations.at(-1)
  return {
    visits,
    achievements,
    xp,
    level: levelForXp(xp),
    stampCount: visits.length,
    stateCount: new Set(visits.map((v) => v.stateCode)).size,
    last: lastDest ? { lat: lastDest.lat, lng: lastDest.lng, at: dates.at(-1)! } : null,
  }
}
