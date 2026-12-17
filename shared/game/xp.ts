import type { Rarity } from '../types'

/** XP for collecting a destination stamp of each rarity. */
export const STAMP_XP: Record<Rarity, number> = {
  COMMON: 50,
  UNCOMMON: 100,
  RARE: 200,
  EPIC: 400,
  LEGENDARY: 1000,
}

/** XP for unlocking an achievement of each rarity. */
export const ACHIEVEMENT_XP: Record<Rarity, number> = {
  COMMON: 50,
  UNCOMMON: 100,
  RARE: 250,
  EPIC: 500,
  LEGENDARY: 1000,
}

/** Bonus for the first stamp in a state or union territory. */
export const NEW_STATE_BONUS_XP = 150

/** Total XP needed to reach a level: each level needs 100 XP more than the one before. */
export function xpForLevel(level: number): number {
  return 50 * level * (level - 1)
}

export function levelForXp(xp: number): number {
  if (!(xp > 0)) return 1
  return Math.max(1, Math.floor((1 + Math.sqrt(1 + 0.08 * xp)) / 2))
}

/** Progress through the current level, 0 to 1, for XP bars. */
export function levelProgress(xp: number): { level: number; into: number; needed: number; ratio: number } {
  const level = levelForXp(xp)
  const start = xpForLevel(level)
  const needed = xpForLevel(level + 1) - start
  const into = Math.max(0, xp - start)
  return { level, into, needed, ratio: needed > 0 ? into / needed : 0 }
}

export function titleForLevel(level: number): string {
  if (level >= 30) return 'Legend'
  if (level >= 20) return 'Trailblazer'
  if (level >= 15) return 'Pathfinder'
  if (level >= 10) return 'Voyager'
  if (level >= 5) return 'Explorer'
  return 'Wanderer'
}
