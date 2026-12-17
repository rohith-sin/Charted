import type { Destination, Stamp } from '../../../shared/types'
import { STATE_BY_CODE } from '../../../shared/catalogue/states'

export const stateName = (code: string) => STATE_BY_CODE.get(code)?.name ?? code

export function progress(places: readonly Destination[], stamps: readonly Pick<Stamp, 'destinationId'>[]) {
  const visited = new Set(stamps.map((s) => s.destinationId))
  const states = new Map<string, { total: number; count: number }>()
  for (const d of places) {
    const group = states.get(d.stateCode) ?? { total: 0, count: 0 }
    group.total++
    if (visited.has(d.id)) group.count++
    states.set(d.stateCode, group)
  }
  return { visited, states, charted: [...states.values()].filter((s) => s.count).length }
}

export type Progress = ReturnType<typeof progress>

export function shade(count: number, total: number) {
  const ratio = count / total
  if (!count || !total) return 'transparent'
  return ratio === 1
    ? '#344f36'
    : ratio > 0.75
      ? '#52734d'
      : ratio > 0.5
        ? '#7e9b70'
        : ratio > 0.25
          ? '#a9be99'
          : '#d5dfca'
}

// Charted uses its own codes for some states. Accept both old and current provider codes.
const aliases: Record<string, string[]> = { TS: ['TG'], OD: ['OR'], UK: ['UT'], CG: ['CT'], DH: ['DN', 'DD'] }
export function isoCodes(code: string) {
  return [code, ...(aliases[code] ?? [])].map((c) => 'IN-' + c)
}

export type Filter = 'All' | 'Visited' | 'Undiscovered'
export function matches(
  d: Destination,
  visited: Set<string>,
  query: string,
  category: string,
  filter: Filter,
) {
  return (
    (!category || d.category === category) &&
    (filter === 'All' || (filter === 'Visited') === visited.has(d.id)) &&
    [d.name, d.locality, stateName(d.stateCode)].some((s) =>
      s.toLowerCase().includes(query.trim().toLowerCase()),
    )
  )
}

export function visibleState(visible: readonly Destination[], zoom: number) {
  if (zoom < 6 || !visible.length) return ''
  const code = visible[0].stateCode
  return visible.every((d) => d.stateCode === code) ? code : ''
}
