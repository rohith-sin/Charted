import type { Achievement } from '../game/achievements'
import { ADVENTURE_TAGS, CATEGORIES, RARITIES, type Destination } from '../types'
import { STATE_BY_CODE } from './states'

// Shape checks for catalogue entries, shared by the unit tests, the catalogue loader in the
// backend (entries read from DynamoDB are untrusted until checked) and scripts/sync-catalogue.ts.
// Each function returns a list of problems; an empty list means the entry is valid.

const ID_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const nonEmpty = (v: unknown) => typeof v === 'string' && v.trim() !== ''

export function destinationProblems(d: unknown): string[] {
  if (!isObject(d)) return ['not an object']
  const p: string[] = []
  if (typeof d.id !== 'string' || !ID_RE.test(d.id)) p.push('id must be kebab-case')
  if (!nonEmpty(d.name)) p.push('name is empty')
  if (!nonEmpty(d.blurb)) p.push('blurb is empty')
  if (typeof d.locality !== 'string') p.push('locality is missing')
  if (typeof d.stateCode !== 'string' || !STATE_BY_CODE.has(d.stateCode)) p.push('unknown stateCode')
  if (!(CATEGORIES as readonly unknown[]).includes(d.category)) p.push('unknown category')
  if (!(RARITIES as readonly unknown[]).includes(d.rarity)) p.push('unknown rarity')
  // Inside India's bounding box (a sanity check, not a boundary).
  if (typeof d.lat !== 'number' || !(d.lat > 6 && d.lat < 37.5)) p.push('lat outside India')
  if (typeof d.lng !== 'number' || !(d.lng > 68 && d.lng < 97.5)) p.push('lng outside India')
  if (typeof d.radiusM !== 'number' || !(d.radiusM >= 100 && d.radiusM <= 3000)) p.push('radiusM must be 100–3000')
  if (typeof d.wikidataId !== 'string' || (d.wikidataId !== '' && !/^Q\d+$/.test(d.wikidataId))) p.push('wikidataId must be Q<digits> or empty')
  if (d.unesco !== undefined && typeof d.unesco !== 'boolean') p.push('unesco must be boolean')
  if (d.adventure !== undefined) {
    const tags = d.adventure
    if (!Array.isArray(tags) || !tags.every((t) => (ADVENTURE_TAGS as readonly unknown[]).includes(t))) p.push('adventure must be a list of known tags')
    else if (new Set(tags).size !== tags.length) p.push('adventure has duplicate tags')
  }
  if (d.image !== undefined) {
    const i = d.image
    if (!isObject(i) || !nonEmpty(i.url) || !nonEmpty(i.sourceUrl) || !nonEmpty(i.credit) || !nonEmpty(i.license)) p.push('image needs url, sourceUrl, credit and license')
  }
  return p
}

export function achievementProblems(a: unknown, destinationIds: ReadonlySet<string>): string[] {
  if (!isObject(a)) return ['not an object']
  const p: string[] = []
  if (typeof a.id !== 'string' || !ID_RE.test(a.id)) p.push('id must be kebab-case')
  if (!nonEmpty(a.name)) p.push('name is empty')
  if (!nonEmpty(a.description)) p.push('description is empty')
  if (!(RARITIES as readonly unknown[]).includes(a.rarity)) p.push('unknown rarity')
  if (a.secret !== undefined && typeof a.secret !== 'boolean') p.push('secret must be boolean')
  const r = a.rule
  if (!isObject(r)) return [...p, 'rule is missing']
  const min = () => typeof r.min === 'number' && Number.isInteger(r.min) && r.min >= 1
  switch (r.kind) {
    case 'stamps':
    case 'states':
    case 'unesco':
      if (!min()) p.push('rule.min must be a positive integer')
      break
    case 'category':
      if (!min() || !(CATEGORIES as readonly unknown[]).includes(r.category)) p.push('rule needs a category and min')
      break
    case 'rarity':
      if (!min() || !(RARITIES as readonly unknown[]).includes(r.rarity)) p.push('rule needs a rarity and min')
      break
    case 'region':
    case 'allOf':
      if (r.kind === 'region' && (!min() || (Array.isArray(r.destinationIds) && Number(r.min) > new Set(r.destinationIds).size))) p.push('invalid region threshold')
      if (!Array.isArray(r.destinationIds) || !r.destinationIds.length) p.push('rule.destinationIds is empty')
      else for (const id of r.destinationIds) if (!destinationIds.has(id as string)) p.push(`unknown destination ${String(id)}`)
      break
    case 'eachState':
      if (!Array.isArray(r.stateCodes) || !r.stateCodes.length) p.push('rule.stateCodes is empty')
      else for (const c of r.stateCodes) if (!STATE_BY_CODE.has(c as string)) p.push(`unknown state ${String(c)}`)
      break
    default:
      p.push('unknown rule kind')
  }
  return p
}

/** Narrowing helpers for code that has already checked the problems. */
export const isDestination = (d: unknown): d is Destination => destinationProblems(d).length === 0
export const isAchievement = (a: unknown, ids: ReadonlySet<string>): a is Achievement => achievementProblems(a, ids).length === 0
