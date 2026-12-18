import { milestones } from '../catalogue/atlas'
import { DESTINATION_BY_ID } from '../catalogue/destinations'
import type { Category, Destination, Rarity, Stamp, StateCode } from '../types'

// Owned by Developer 4. Achievements are data: the backend awards them with
// evaluateAchievements() and sends the app each badge's progress through getMap, so the two can
// never disagree. SERVER-ONLY: rules name destinations, so never import this file from src/
// (npm run check fails if a destination name reaches the app bundle). Never rename an id.
// Mark a badge `secret` when its description gives away undiscovered places: the app shows a
// generic description until it is unlocked.

export type AchievementRule =
 | {kind:'region';destinationIds:string[];min:number}
  | { kind: 'stamps'; min: number }
  | { kind: 'states'; min: number }
  | { kind: 'category'; category: Category; min: number }
  | { kind: 'rarity'; rarity: Rarity; min: number }
  | { kind: 'unesco'; min: number }
  /** Every listed destination. */
  | { kind: 'allOf'; destinationIds: string[] }
  /** At least one stamp in each listed state. */
  | { kind: 'eachState'; stateCodes: StateCode[] }

export interface Achievement {
  id: string
  name: string
  description: string
  rarity: Rarity
  rule: AchievementRule
  secret?: boolean
}

export const ACHIEVEMENTS: readonly Achievement[] = [
  { id: 'first-stamp', name: 'First Steps', description: 'Collect your first stamp.', rarity: 'COMMON', rule: { kind: 'stamps', min: 1 } },
  ...milestones.map(({id,title,label,threshold,ids,min}):Achievement=>({
    id,name:title+' · '+label,description:'Visit '+threshold+'% of tracked attractions in '+label+'.',
    rarity:threshold===100?'EPIC':'UNCOMMON',rule:{kind:'region',destinationIds:ids,min}
  })),
  { id: 'five-stamps', name: 'Stamp Collector', description: 'Collect 5 stamps.', rarity: 'UNCOMMON', rule: { kind: 'stamps', min: 5 } },
  { id: 'state-hopper', name: 'State Hopper', description: 'Collect stamps in 3 states or union territories.', rarity: 'UNCOMMON', rule: { kind: 'states', min: 3 } },
  { id: 'coast-chaser', name: 'Coast Chaser', description: 'Collect 2 coast stamps.', rarity: 'UNCOMMON', rule: { kind: 'category', category: 'COAST', min: 2 } },
  { id: 'dilli-darshan', name: 'Dilli Darshan', description: 'India Gate and Qutub Minar.', rarity: 'UNCOMMON', secret: true, rule: { kind: 'allOf', destinationIds: ['india-gate', 'qutub-minar'] } },
  { id: 'heritage-hunter', name: 'Heritage Hunter', description: 'Collect 3 UNESCO World Heritage stamps.', rarity: 'RARE', rule: { kind: 'unesco', min: 3 } },
  { id: 'peak-seeker', name: 'Peak Seeker', description: 'Collect 2 mountain stamps.', rarity: 'RARE', rule: { kind: 'category', category: 'MOUNTAIN', min: 2 } },
  { id: 'golden-triangle', name: 'Golden Triangle', description: 'Delhi, Agra and Jaipur: Qutub Minar, Taj Mahal and Hawa Mahal.', rarity: 'RARE', secret: true, rule: { kind: 'allOf', destinationIds: ['qutub-minar', 'taj-mahal', 'hawa-mahal'] } },
  { id: 'rare-find', name: 'Rare Find', description: 'Collect a rare stamp.', rarity: 'RARE', rule: { kind: 'rarity', rarity: 'RARE', min: 1 } },
  { id: 'ten-states', name: 'Subcontinental', description: 'Collect stamps in 10 states or union territories.', rarity: 'EPIC', rule: { kind: 'states', min: 10 } },
  { id: 'epic-find', name: 'Epic Find', description: 'Collect an epic stamp.', rarity: 'EPIC', rule: { kind: 'rarity', rarity: 'EPIC', min: 1 } },
  { id: 'legend-hunter', name: 'Legend Hunter', description: 'Collect a legendary stamp.', rarity: 'LEGENDARY', rule: { kind: 'rarity', rarity: 'LEGENDARY', min: 1 } },
  { id: 'pan-india', name: 'Pan-India', description: 'Collect stamps in 20 states or union territories.', rarity: 'LEGENDARY', rule: { kind: 'states', min: 20 } },
]

export const ACHIEVEMENT_BY_ID: ReadonlyMap<string, Achievement> = new Map(ACHIEVEMENTS.map((a) => [a.id, a]))

type StampLike = Pick<Stamp, 'destinationId' | 'stateCode' | 'category' | 'rarity'>

/**
 * Progress towards one badge. `destinationById` defaults to the bundled catalogue; the backend
 * passes the catalogue it loaded (which may come from the Catalogue table).
 */
export function achievementProgress(
  a: Achievement,
  stamps: readonly StampLike[],
  destinationById: ReadonlyMap<string, Pick<Destination, 'unesco'>> = DESTINATION_BY_ID,
): { current: number; target: number } {
  const r = a.rule
  switch (r.kind) {
    case 'stamps':
      return { current: stamps.length, target: r.min }
    case 'states':
      return { current: new Set(stamps.map((s) => s.stateCode)).size, target: r.min }
    case 'category':
      return { current: stamps.filter((s) => s.category === r.category).length, target: r.min }
    case 'rarity':
      return { current: stamps.filter((s) => s.rarity === r.rarity).length, target: r.min }
    case 'unesco':
      return { current: stamps.filter((s) => destinationById.get(s.destinationId)?.unesco).length, target: r.min }
    case 'region':
    case 'allOf': {
      const have = new Set(stamps.map((s) => s.destinationId))
      return { current: r.destinationIds.filter((id) => have.has(id)).length, target: r.kind==='region'?r.min:r.destinationIds.length }
    }
    case 'eachState': {
      const have = new Set(stamps.map((s) => s.stateCode))
      return { current: r.stateCodes.filter((c) => have.has(c)).length, target: r.stateCodes.length }
    }
  }
}

/** Ids of every achievement the stamps satisfy. */
export function evaluateAchievements(
  stamps: readonly StampLike[],
  achievements: readonly Achievement[] = ACHIEVEMENTS,
  destinationById: ReadonlyMap<string, Pick<Destination, 'unesco'>> = DESTINATION_BY_ID,
): string[] {
  return achievements.filter((a) => {
    const p = achievementProgress(a, stamps, destinationById)
    return p.current >= p.target
  }).map((a) => a.id)
}
