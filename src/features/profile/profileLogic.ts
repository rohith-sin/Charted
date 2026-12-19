import { SHOWCASE_MAX, type Rarity } from '../../../shared/types'

// Pure helpers behind the profile pages (kept apart from the components for fast refresh).

export interface ProfileBadge {
  id: string
  name: string
  rarity: Rarity
}

const RARITY_RANK: Record<Rarity, number> = { LEGENDARY: 5, EPIC: 4, RARE: 3, UNCOMMON: 2, COMMON: 1 }

/** Rarest first, then newest first. */
export function sortBadges<T extends ProfileBadge & { unlockedAt?: string | null }>(badges: readonly T[]): T[] {
  return [...badges].sort(
    (a, b) => RARITY_RANK[b.rarity] - RARITY_RANK[a.rarity] || (b.unlockedAt ?? '').localeCompare(a.unlockedAt ?? ''),
  )
}

/** The pinned badges in their chosen order; with none pinned, the rarest (badges must be sorted). */
export function pickShowcase<T extends ProfileBadge>(sortedBadges: readonly T[], showcaseIds: readonly string[]): T[] {
  const byId = new Map(sortedBadges.map((b) => [b.id, b]))
  const pinned = showcaseIds.flatMap((id) => byId.get(id) ?? [])
  return (pinned.length ? pinned : sortedBadges).slice(0, SHOWCASE_MAX)
}

/**
 * The display name is set in giant type. A long unbroken word can't wrap, so it gets a smaller
 * size step instead of spilling off a phone screen.
 */
export function nameSizeClass(name: string): string {
  const longestWord = Math.max(0, ...name.trim().split(/\s+/).map((w) => w.length))
  if (longestWord > 14 || name.length > 28) return 'c4-name--xl'
  if (longestWord > 9 || name.length > 18) return 'c4-name--long'
  return ''
}
