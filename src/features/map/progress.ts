import type { GameMap, DiscoveredPlace, MysteryMarker } from '../../../shared/types'
import { STATE_BY_CODE } from '../../../shared/catalogue/states'
export type Place = DiscoveredPlace | MysteryMarker
export const stateName = (code: string) => STATE_BY_CODE.get(code)?.name ?? code
export function progress(map: Pick<GameMap, 'discovered' | 'mysteries'>) {
  const states = new Map<string, { total: number; count: number }>()
  for (const d of [...map.discovered, ...map.mysteries]) {
    const group = states.get(d.stateCode) ?? { total: 0, count: 0 }
    group.total++
    if ('name' in d) group.count++
    states.set(d.stateCode, group)
  }
  return { states, charted: [...states.values()].filter((s) => s.count).length }
}
export type Filter = 'All' | 'Visited' | 'Undiscovered'
export function matches(d: Place, query: string, category: string, filter: Filter) {
  const known = 'name' in d
  if (filter !== 'All' && (filter === 'Visited') !== known) return false
  if (category && (known ? d.category : d.kind) !== category) return false
  const fields = [stateName(d.stateCode)]
  if (!known && d.label) fields.push(d.label)
  if (known) fields.push(d.name, d.locality)
  return fields.some((s) => s.toLowerCase().includes(query.trim().toLowerCase()))
}
export function visibleState(visible: readonly Place[], zoom: number) {
  if (zoom < 6 || !visible.length) return ''
  return visible.every((d) => d.stateCode === visible[0].stateCode) ? visible[0].stateCode : ''
}

/** getMap returns stamps oldest first. Keep mysteries available for new explorers. */
export function previewCards(results: Place[]) {
  const stamps = results.filter(d => 'name' in d)
  return stamps.length ? stamps.slice(-2).reverse() : results.slice(0, 2)
}
