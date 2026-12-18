import type { GameMap } from '../../shared/types'

// Owned by Developer 1 (split out of api.ts so it can be tested without an Amplify client).

/** Lists that may arrive missing, as null, or with null entries; each becomes a clean array. */
const LISTS = ['mysteries', 'discovered', 'achievements', 'stateTotals'] as const

let warned = false

/**
 * Turns a getMap response into a complete GameMap. The Amplify client only asks for the fields
 * its amplify_outputs.json knows about, so outputs or a sandbox that predate a field (stateTotals
 * was added after launch) make it disappear from the response. Every list is therefore defaulted
 * here, at the one place the data enters the app, instead of crashing a screen that reads it.
 */
export function normalizeMap(raw: unknown): GameMap {
  const m = (raw && typeof raw === 'object' ? raw : {}) as Partial<Record<keyof GameMap, unknown>>
  const missing: string[] = []
  const list = <K extends (typeof LISTS)[number]>(key: K): GameMap[K] => {
    const v = m[key]
    if (!Array.isArray(v)) {
      if (raw) missing.push(key)
      return [] as GameMap[K]
    }
    return v.filter((x) => x != null) as GameMap[K]
  }
  const map: GameMap = {
    mysteries: list('mysteries'),
    discovered: list('discovered'),
    achievements: list('achievements'),
    stateTotals: list('stateTotals'),
    revealRadiusM: typeof m.revealRadiusM === 'number' ? m.revealRadiusM : 0,
    scoped: m.scoped === true,
  }
  if (missing.length && !warned) {
    warned = true
    console.warn(
      `getMap returned no ${missing.join(', ')}. amplify_outputs.json or the sandbox is older than the ` +
        'schema: run `npx ampx sandbox` (or regenerate the outputs) to pick up the current fields.',
    )
  }
  return map
}
