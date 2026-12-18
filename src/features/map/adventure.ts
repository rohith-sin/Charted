import type { AdventureTag, DiscoveredPlace } from '../../../shared/types'
import type { Place } from './progress'

/**
 * How each adventure tag (shared/types.ts ADVENTURE_TAGS) is shown. The tags come from the
 * catalogue through getMap, so a new trekking place needs only a catalogue entry, never a change here.
 */
export const ADVENTURE_BADGES: Record<AdventureTag, { emoji: string; label: string; hint: string }> = {
  WINTER_TREK: { emoji: '🏔️', label: 'Winter Trek', hint: 'A trek at its best in winter' },
  SNOW: { emoji: '❄️', label: 'Snow Adventure', hint: 'Snowbound in winter' },
  WINTER_SPECIAL: { emoji: '⛷️', label: 'Winter Special', hint: 'Part of this winter’s expedition' },
  TREK: { emoji: '🥾', label: 'Trekking Spot', hint: 'The last stretch is on foot' },
  SEASONAL: { emoji: '🌨️', label: 'Seasonal Destination', hint: 'Open or reachable only part of the year' },
}
const ORDER = Object.keys(ADVENTURE_BADGES) as AdventureTag[]

/** The winter season of the Winter Expedition: 1 December to the end of February. */
export function isWinterSeason(now = new Date()) {
  const m = now.getMonth()
  return m === 11 || m <= 1
}

/**
 * The adventure badges a place shows, most notable first. Mysteries have none (a "?" never hints at
 * what it hides). An older backend without tags falls back to the place's category: every
 * mountain is at least a trekking spot. Winter Special is an event: it appears only in winter.
 */
export function adventureBadges(place: Place | DiscoveredPlace, now = new Date()): AdventureTag[] {
  if (!('name' in place)) return []
  const tags = new Set<AdventureTag>(place.adventure ?? (place.category === 'MOUNTAIN' ? ['TREK'] : []))
  if (!isWinterSeason(now)) tags.delete('WINTER_SPECIAL')
  return ORDER.filter((t) => tags.has(t))
}

/** One line for tooltips and accessible names, for example "❄️ Snow Adventure · 🌨️ Seasonal Destination". */
export const badgeLine = (tags: readonly AdventureTag[]) =>
  tags.map((t) => `${ADVENTURE_BADGES[t].emoji} ${ADVENTURE_BADGES[t].label}`).join(' · ')
