import type { Destination } from '../types'

// Owned by Developer 3 (maps and catalogue). Target: 30–50 destinations across many states.
//
// Rules:
// - ids are stable kebab-case; never rename one after launch.
// - Copy coordinates from the destination's Wikidata item (property P625, CC0) and put its
//   Q-id in wikidataId. The seeds below are approximate until that check is done.
// - Write blurbs ourselves; do not copy text from Wikipedia or travel sites.
// - Rarity reflects effort to get there: COMMON city landmark ... LEGENDARY remote and hard.
export const DESTINATIONS: readonly Destination[] = [
  {
    id: 'taj-mahal', name: 'Taj Mahal', stateCode: 'UP', locality: 'Agra',
    lat: 27.1751, lng: 78.0421, radiusM: 400, category: 'HERITAGE', rarity: 'UNCOMMON',
    blurb: 'The white marble mausoleum on the Yamuna, best seen at sunrise.',
    wikidataId: 'Q9141', unesco: true,
  },
  {
    id: 'india-gate', name: 'India Gate', stateCode: 'DL', locality: 'New Delhi',
    lat: 28.6129, lng: 77.2295, radiusM: 300, category: 'HERITAGE', rarity: 'COMMON',
    blurb: 'The war memorial arch at the end of Kartavya Path.',
    wikidataId: '',
  },
  {
    id: 'qutub-minar', name: 'Qutub Minar', stateCode: 'DL', locality: 'Mehrauli',
    lat: 28.5245, lng: 77.1855, radiusM: 250, category: 'HERITAGE', rarity: 'COMMON',
    blurb: 'A soaring brick minaret surrounded by the ruins of early Delhi.',
    wikidataId: '', unesco: true,
  },
  {
    id: 'gateway-of-india', name: 'Gateway of India', stateCode: 'MH', locality: 'Mumbai',
    lat: 18.922, lng: 72.8347, radiusM: 250, category: 'HERITAGE', rarity: 'COMMON',
    blurb: 'The basalt arch facing the Arabian Sea at Apollo Bunder.',
    wikidataId: '',
  },
  {
    id: 'hawa-mahal', name: 'Hawa Mahal', stateCode: 'RJ', locality: 'Jaipur',
    lat: 26.9239, lng: 75.8267, radiusM: 200, category: 'HERITAGE', rarity: 'COMMON',
    blurb: 'The pink sandstone Palace of Winds with 953 small windows.',
    wikidataId: '',
  },
  {
    id: 'golden-temple', name: 'Golden Temple', stateCode: 'PB', locality: 'Amritsar',
    lat: 31.62, lng: 74.8765, radiusM: 300, category: 'SPIRITUAL', rarity: 'UNCOMMON',
    blurb: 'Harmandir Sahib, gleaming in the middle of its sacred pool.',
    wikidataId: '',
  },
  {
    id: 'charminar', name: 'Charminar', stateCode: 'TS', locality: 'Hyderabad',
    lat: 17.3616, lng: 78.4747, radiusM: 200, category: 'HERITAGE', rarity: 'COMMON',
    blurb: 'Four minarets at the heart of old Hyderabad\'s bazaars.',
    wikidataId: '',
  },
  {
    id: 'victoria-memorial', name: 'Victoria Memorial', stateCode: 'WB', locality: 'Kolkata',
    lat: 22.5448, lng: 88.3426, radiusM: 300, category: 'HERITAGE', rarity: 'COMMON',
    blurb: 'A marble museum and gardens on the edge of the Maidan.',
    wikidataId: '',
  },
  {
    id: 'mysore-palace', name: 'Mysore Palace', stateCode: 'KA', locality: 'Mysuru',
    lat: 12.3052, lng: 76.6552, radiusM: 300, category: 'HERITAGE', rarity: 'UNCOMMON',
    blurb: 'The Wadiyar palace, lit by thousands of bulbs on Sunday evenings.',
    wikidataId: '',
  },
  {
    id: 'hampi', name: 'Hampi', stateCode: 'KA', locality: 'Vijayanagara',
    lat: 15.335, lng: 76.46, radiusM: 1500, category: 'HERITAGE', rarity: 'RARE',
    blurb: 'Boulder-strewn ruins of the Vijayanagara capital around the Virupaksha Temple.',
    wikidataId: '', unesco: true,
  },
]

export const DESTINATION_BY_ID: ReadonlyMap<string, Destination> = new Map(DESTINATIONS.map((d) => [d.id, d]))
