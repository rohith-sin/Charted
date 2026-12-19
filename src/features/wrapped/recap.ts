import { indiaYear } from '../../lib/visitDates'
import type { Category, GameMap, Rarity } from '../../../shared/types'

const RARITY_RANK: Record<Rarity, number> = {
  LEGENDARY: 5,
  EPIC: 4,
  RARE: 3,
  UNCOMMON: 2,
  COMMON: 1,
}

export function recapYears(places: GameMap['discovered']) {
  return [...new Set(places.map(p => indiaYear(p.visitedAt)).filter(Boolean))].sort().reverse()
}

export function recap(map: Pick<GameMap, 'discovered' | 'achievements'>, year: string) {
  const places = map.discovered.filter(p => indiaYear(p.visitedAt) === year)
  const catCounts = new Map<Category, number>()
  for (const p of places) catCounts.set(p.category, (catCounts.get(p.category) ?? 0) + 1)
  const topCategory = [...catCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null

  const rarestPlace = [...places].sort(
    (a, b) => RARITY_RANK[b.rarity] - RARITY_RANK[a.rarity] || b.xpAwarded - a.xpAwarded,
  )[0] ?? null

  const unlockedBadges = map.achievements.filter((a) =>
    a.unlocked && a.unlockedAt && indiaYear(a.unlockedAt) === year,
  )
  const rarestBadge = [...unlockedBadges].sort(
    (a, b) => RARITY_RANK[b.rarity] - RARITY_RANK[a.rarity] || (b.unlockedAt ?? '').localeCompare(a.unlockedAt ?? ''),
  )[0] ?? null

  const photos = places.filter((p) => p.image?.url).slice(-2)
  const latestDate = places.at(-1)?.visitedAt
  const stateCount = new Set(places.map(p => p.stateCode)).size
  const stampXp = places.reduce((sum, p) => sum + p.xpAwarded, 0)

  return {
    places, stateCount, stampXp,
    topCategory,
    catCounts: [...catCounts.entries()].sort((a, b) => b[1] - a[1]),
    rarestPlace,
    unlockedBadges,
    rarestBadge,
    photos,
    latestDate,
  }
}
