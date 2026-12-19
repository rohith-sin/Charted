import type { Category, Rarity, StateCode } from '../../../shared/types'

// Demo Simulation Mode only. Fictional places for recording the discovery experience on the shared
// demo account without travelling. None of these exist in the real catalogue: names, ids and
// coordinates are made up and kept well away from every real destination (simulation.test.ts
// checks this), so nothing here hints at where a hidden place is. Never sent to the server.

export interface MockDestination {
  id: string
  name: string
  stateCode: StateCode
  locality: string
  lat: number
  lng: number
  radiusM: number
  category: Category
  rarity: Rarity
  blurb: string
  /** Shown in the picker instead of the name, so the reveal isn't spoiled on camera. */
  hint: string
}

export const MOCK_DESTINATIONS: MockDestination[] = [
  {
    id: 'demo-sim-lantern-cove',
    name: 'Lantern Cove Lighthouse',
    stateCode: 'KL',
    locality: 'Malabar coast',
    lat: 11.62,
    lng: 75.56,
    radiusM: 300,
    category: 'COAST',
    rarity: 'RARE',
    blurb: 'A striped lighthouse on a laterite headland, where fishing boats come home at dusk.',
    hint: 'A headland on the Kerala coast',
  },
  {
    id: 'demo-sim-mistveil-terraces',
    name: 'Mistveil Tea Terraces',
    stateCode: 'ML',
    locality: 'West Khasi Hills',
    lat: 25.47,
    lng: 91.18,
    radiusM: 500,
    category: 'MOUNTAIN',
    rarity: 'EPIC',
    blurb: 'Terraced tea gardens that vanish into cloud each afternoon and reappear at sunset.',
    hint: 'A hillside in Meghalaya',
  },
  {
    id: 'demo-sim-sunstone-stepwell',
    name: 'Sunstone Stepwell',
    stateCode: 'RJ',
    locality: 'Marwar',
    lat: 26.08,
    lng: 72.62,
    radiusM: 200,
    category: 'HERITAGE',
    rarity: 'LEGENDARY',
    blurb: 'Thirteen storeys of sandstone steps falling to a still green pool, cool even in May.',
    hint: 'A desert village in Rajasthan',
  },
]
