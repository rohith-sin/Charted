import { ACHIEVEMENT_XP, levelForXp } from '../../shared/game/xp'
import type { GameMap } from '../../shared/types'
import type { MyProfile } from './api'
import type { Discovery } from './useExploration'

// Only replay the latest seeded visit. Never create a CheckInResult or write to player data.
export function demoReplay(profile: Pick<MyProfile, 'isDemo' | 'xp'>, map: Pick<GameMap, 'discovered' | 'achievements'>): Discovery | null {
  const place = map.discovered.at(-1)
  if (!profile.isDemo || place?.source !== 'DEMO_SEED') return null
  const badges = map.achievements.filter(b => b.unlocked && b.unlockedAt === place.visitedAt)
  const xpGained = badges.reduce((sum, b) => sum + ACHIEVEMENT_XP[b.rarity], place.xpAwarded)
  const level = levelForXp(profile.xp)
  return {
    preview: true,
    place,
    result: {
      xpGained, totalXp: profile.xp, level,
      leveledUp: level > levelForXp(profile.xp - xpGained),
      unlockedAchievementIds: badges.map(b => b.id),
    },
  }
}
