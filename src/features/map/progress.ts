import type { GameMap, DiscoveredPlace, MysteryMarker } from '../../../shared/types'
import { STATE_BY_CODE } from '../../../shared/catalogue/states'
export type Place = DiscoveredPlace | MysteryMarker
export const stateName = (code: string) => STATE_BY_CODE.get(code)?.name ?? code
/**
 * Places and discoveries per state. Uses the server's stateTotals when present (correct even when
 * getMap was limited to a bounding box); otherwise counts the markers it was given.
 */
export function progress(map: Pick<GameMap, 'discovered' | 'mysteries'> & Partial<Pick<GameMap, 'stateTotals'>>) {
  const states = new Map<string, { total: number; count: number }>()
  if (map.stateTotals?.length) {
    for (const t of map.stateTotals) states.set(t.stateCode, { total: t.total, count: t.discovered })
  } else {
    for (const d of [...map.discovered, ...map.mysteries]) {
      const group = states.get(d.stateCode) ?? { total: 0, count: 0 }
      group.total++
      if ('name' in d) group.count++
      states.set(d.stateCode, group)
    }
  }
  const total = [...states.values()].reduce((s, g) => s + g.total, 0)
  return { states, total, charted: [...states.values()].filter((s) => s.count).length }
}
/**
 * The share of destinations discovered, as a percentage with one decimal: discovered / total × 100.
 * This counts places, not ground covered, so the UI says "of destinations", never "of India".
 */
export function explorationPercent(discovered: number, total: number): string {
  if (total <= 0) return '0.0'
  return ((Math.min(discovered, total) / total) * 100).toFixed(1)
}
/** Category names as the Explore filters and lists show them. */
export const CATEGORY_LABEL: Record<string, string> = {
  HERITAGE: 'Heritage',
  MOUNTAIN: 'Peaks',
  COAST: 'Coast',
  SPIRITUAL: 'Spiritual',
  CITY: 'City',
  WILDLIFE: 'Wildlife',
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
/** The newest stamps first (or the first places, before any stamp): `count` of them. */
export function previewCards(results: Place[], count = 2) {
  const stamps = results.filter(d => 'name' in d)
  return stamps.length ? stamps.slice(-count).reverse() : results.slice(0, count)
}
