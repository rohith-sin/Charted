import type { Map } from 'maplibre-gl'
import { STATES } from '../../../shared/catalogue/states'
import type { DiscoveredPlace, StateCode, StateTotal } from '../../../shared/types'

// Recolours layers of Amazon Location's own base map for the night globe. Nothing here draws a
// shape: borders and state names still come only from the India political view (TASKS.md rule 9).

type Paint = Parameters<Map['setPaintProperty']>[2]
function paint(map: Map, id: string, prop: string, value: Paint) {
  if (map.getLayer(id)) map.setPaintProperty(id, prop, value)
}

const NAVY_LAND = '#1a2338'
const NAVY_SEA = '#0c1830'
const LABEL = '#c9d4ee'
const LABEL_DIM = '#8d9abb'
const HALO = '#0b1230'
const EXPLORED = '#F2E7FF'

/** Navy land and sea, lighter borders and labels: easier to read against the starfield. */
export function tuneBasemap(map: Map) {
  paint(map, 'land', 'background-color', NAVY_LAND)
  for (const id of ['water_ocean', 'water_fill']) {
    paint(map, id, 'fill-color', NAVY_SEA)
    paint(map, id, 'fill-outline-color', NAVY_SEA)
  }
  paint(map, 'admin_country', 'line-color', 'rgba(170, 190, 240, 0.55)')
  paint(map, 'admin_region', 'line-color', 'rgba(150, 170, 225, 0.35)')
  paint(map, 'admin_label_country', 'text-color', LABEL)
  paint(map, 'admin_label_country', 'text-halo-color', HALO)
  paint(map, 'admin_label_region', 'text-color', LABEL_DIM)
  paint(map, 'admin_label_region', 'text-halo-color', HALO)
  // State names from zoom 3 (the desktop India view; the base map has none below 3) rather than 3.75.
  if (map.getLayer('admin_label_region')) map.setLayerZoomRange('admin_label_region', 3, 8)
}

/** Names the base map may use for a state, where they differ from ours. */
const ALIASES: Partial<Record<StateCode, string[]>> = {
  DL: ['National Capital Territory of Delhi', 'NCT of Delhi'],
  JK: ['Jammu & Kashmir'],
  AN: ['Andaman & Nicobar Islands'],
  DH: ['Dadra & Nagar Haveli and Daman & Diu'],
  PY: ['Pondicherry'],
  OD: ['Orissa'],
  UK: ['Uttaranchal'],
}

/**
 * Every name the base map might label an explored state with. Below zoom 4 its tiles carry only
 * a short code ("KL"), which for every Indian state is the same as ours; around India no other
 * region label uses these codes.
 */
export function exploredNames(
  totals: readonly StateTotal[] | null | undefined,
  discovered: readonly Pick<DiscoveredPlace, 'stateCode'>[] | null | undefined = [],
): string[] {
  // A state counts as explored when its totals say so or when a discovered place lies in it, so a
  // response without stateTotals (old outputs or sandbox) still lights up the right labels.
  const codes = new Set([
    ...(totals ?? []).filter((t) => t?.discovered > 0).map((t) => t.stateCode),
    ...(discovered ?? []).map((d) => d?.stateCode),
  ])
  return STATES.filter((s) => codes.has(s.code)).flatMap((s) => [s.code, s.name, ...(ALIASES[s.code] ?? [])])
}

/**
 * Lights up the base map's own name label of each state the player has discovered a place in.
 * Uses real progress (stateTotals), and draws no state shape.
 */
export function highlightStates(
  map: Map,
  totals: readonly StateTotal[] | null | undefined,
  discovered: readonly Pick<DiscoveredPlace, 'stateCode'>[] | null | undefined = [],
) {
  if (!map.getLayer('admin_label_region')) return
  const names = exploredNames(totals, discovered)
  const name = ['coalesce', ['get', 'name:en'], ['get', 'name']]
  const pick = (explored: string, other: string) =>
    (names.length ? ['match', name, names, explored, other] : other) as Paint
  paint(map, 'admin_label_region', 'text-color', pick(EXPLORED, LABEL_DIM))
  paint(map, 'admin_label_region', 'text-halo-color', pick('rgba(74, 28, 121, 0.55)', HALO))
}
