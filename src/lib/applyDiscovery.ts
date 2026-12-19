import type { CheckInResult } from '../../shared/types'
import type { PlayerData } from './api'

// Owned by Developer 1. Applies a verified discovery to the player's data on the device, so the
// reveal, passport and badges update at once, without waiting for (or depending on) a refetch.
// The server already stored everything; the next getMap simply confirms it. Pure and tested.

export function applyDiscovery(data: PlayerData, result: CheckInResult): PlayerData {
  const place = result.place
  if (result.status !== 'VERIFIED' || !place) return data
  if (data.map.discovered.some((d) => d.id === place.id)) return data

  const discovered = [...data.map.discovered, place]
  const unlocked = new Set(result.unlockedAchievementIds)
  const achievements = data.map.achievements.map((a) =>
    unlocked.has(a.id) && !a.unlocked ? { ...a, unlocked: true, unlockedAt: place.visitedAt, current: a.target } : a,
  )
  const stateTotals = (data.map.stateTotals ?? []).map((t) =>
    t.stateCode === place.stateCode ? { ...t, discovered: Math.min(t.total, t.discovered + 1) } : t,
  )
  const profile = data.profile && {
    ...data.profile,
    xp: result.totalXp,
    level: result.level,
    stampCount: data.profile.stampCount + 1,
    stateCount: new Set(discovered.map((d) => d.stateCode)).size,
  }

  return {
    profile,
    map: {
      ...data.map,
      discovered,
      mysteries: data.map.mysteries.filter((m) => m.markerId !== place.markerId),
      achievements,
      stateTotals,
    },
    stamps: [
      ...data.stamps,
      {
        destinationId: place.id, stateCode: place.stateCode, category: place.category, rarity: place.rarity,
        visitedAt: place.visitedAt, xpAwarded: place.xpAwarded, source: place.source,
      },
    ],
    achievementIds: achievements.filter((a) => a.unlocked).map((a) => a.id),
  }
}

// Only accept a refresh once both server reads reflect every locally verified visit.
export function confirmsVisits(data: PlayerData, pending: readonly CheckInResult[]) {
  return pending.every(result =>
    data.profile && data.profile.xp >= result.totalXp &&
    data.map.discovered.some(p => p.id === result.place?.id) &&
    result.unlockedAchievementIds.every(id => data.achievementIds.includes(id)),
  )
}
