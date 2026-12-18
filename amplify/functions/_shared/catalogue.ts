import { ScanCommand, type ScanCommandOutput } from '@aws-sdk/lib-dynamodb'
import { DESTINATIONS } from '../../../shared/catalogue/destinations'
import { achievementProblems, destinationProblems } from '../../../shared/catalogue/validate'
import { ACHIEVEMENTS, type Achievement } from '../../../shared/game/achievements'
import type { Destination } from '../../../shared/types'
import { db } from './db'

// The destination catalogue and badge rules as data (owned by Developer 1).
//
// Source of truth at runtime: the Catalogue DynamoDB table (amplify/backend.ts), filled by
// `scripts/sync-catalogue.ts`. Content can change without redeploying the functions. Each row is
//   { pk: "destination#<id>" | "achievement#<id>", kind, body: "<JSON of the entry>", updatedAt }
// and every row is validated before use: a bad row is skipped and logged, never served.
//
// Fallbacks keep the game working while a table is new or unreachable:
// - no table configured, or no valid destination rows → the catalogue bundled from shared/;
// - no valid achievement rows → the bundled badge rules;
// - a failed scan → the last good copy in this container, else the bundled catalogue.
// Loaded copies are cached per Lambda container for CACHE_MS.

export interface Catalogue {
  destinations: readonly Destination[]
  destinationById: ReadonlyMap<string, Destination>
  achievements: readonly Achievement[]
  achievementById: ReadonlyMap<string, Achievement>
  /** Where this copy came from, for logs. */
  source: 'table' | 'bundled'
}

const CACHE_MS = 5 * 60_000

export function makeCatalogue(destinations: readonly Destination[], achievements: readonly Achievement[], source: Catalogue['source']): Catalogue {
  return {
    destinations,
    destinationById: new Map(destinations.map((d) => [d.id, d])),
    achievements,
    achievementById: new Map(achievements.map((a) => [a.id, a])),
    source,
  }
}

export const BUNDLED: Catalogue = makeCatalogue(DESTINATIONS, ACHIEVEMENTS, 'bundled')

interface Row {
  pk?: unknown
  kind?: unknown
  body?: unknown
}

/** Pure: turns table rows into a catalogue, dropping invalid rows. Exported for tests. */
export function catalogueFromRows(rows: readonly Row[], warn: (msg: string) => void = () => {}): Catalogue {
  const parse = (r: Row): unknown => {
    try {
      return typeof r.body === 'string' ? JSON.parse(r.body) : undefined
    } catch {
      return undefined
    }
  }
  const destinations: Destination[] = []
  const rawAchievements: unknown[] = []
  for (const r of rows) {
    const entry = parse(r)
    if (r.kind === 'destination') {
      const problems = destinationProblems(entry)
      if (problems.length) warn(`skip ${String(r.pk)}: ${problems.join('; ')}`)
      else destinations.push(entry as Destination)
    } else if (r.kind === 'achievement') rawAchievements.push(entry)
  }
  if (!destinations.length) return BUNDLED

  // Stable order (by id) so markers and badge lists don't shuffle between loads.
  destinations.sort((a, b) => a.id.localeCompare(b.id))
  const ids = new Set(destinations.map((d) => d.id))
  const achievements: Achievement[] = []
  for (const a of rawAchievements) {
    const problems = achievementProblems(a, ids)
    if (problems.length) warn(`skip achievement ${String((a as { id?: unknown })?.id)}: ${problems.join('; ')}`)
    else achievements.push(a as Achievement)
  }
  // Badge rules that name destinations missing from this catalogue can't be earned: drop them.
  const fallbackAchievements = ACHIEVEMENTS.filter((a) => !achievementProblems(a, ids).length)
  return makeCatalogue(destinations, achievements.length ? achievements : fallbackAchievements, 'table')
}

let cached: { at: number; catalogue: Catalogue } | null = null

/** The current catalogue. Never throws: falls back as described above. */
export async function loadCatalogue(nowMs = Date.now()): Promise<Catalogue> {
  const table = process.env.CATALOGUE_TABLE
  if (!table) return BUNDLED
  if (cached && nowMs - cached.at < CACHE_MS) return cached.catalogue
  try {
    const rows: Row[] = []
    let start: Record<string, unknown> | undefined
    do {
      const page: ScanCommandOutput = await db.send(new ScanCommand({ TableName: table, ExclusiveStartKey: start }))
      rows.push(...((page.Items ?? []) as Row[]))
      start = page.LastEvaluatedKey
    } while (start)
    const catalogue = catalogueFromRows(rows, (msg) => console.warn(JSON.stringify({ evt: 'catalogue_skip', msg })))
    cached = { at: nowMs, catalogue }
    return catalogue
  } catch (err) {
    console.error(JSON.stringify({ evt: 'catalogue_load_failed', error: String(err) }))
    return cached?.catalogue ?? BUNDLED
  }
}

/** For tests. */
export function clearCatalogueCache() {
  cached = null
}
