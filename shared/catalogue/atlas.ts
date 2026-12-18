import type { Destination } from '../types'

export const districts = [
  {
    id: 'IN-TN-CBE',
    name: 'Coimbatore',
    state: 'IN-TN',
    country: 'IN',
    stateName: 'Tamil Nadu',
    countryName: 'India',
    bounds: [76.65, 10.2, 77.3, 11.45],
  },
] as const

export type Attraction = Destination & { districtId: string }
function site(
  id: string,
  name: string,
  lat: number,
  lng: number,
  category: Destination['category'],
  blurb: string,
  radiusM = 100,
): Attraction {
  return {
    id,
    name,
    lat,
    lng,
    category,
    blurb,
    radiusM,
    districtId: 'IN-TN-CBE',
    stateCode: 'TN',
    locality: 'Coimbatore',
    rarity: 'COMMON',
    wikidataId: '',
  }
}
export const attractions: Attraction[] = [
  site(
    'marudhamalai',
    'Marudhamalai Temple',
    11.04655,
    76.85174,
    'SPIRITUAL',
    'A hill temple dedicated to Murugan above the western edge of Coimbatore.',
  ),
  site(
    'isha-adiyogi',
    'Adiyogi at Isha Yoga Center',
    10.972416,
    76.740602,
    'SPIRITUAL',
    'The Adiyogi sculpture faces the foothills of the Velliangiri range.',
  ),
  site(
    'perur-pateeswarar',
    'Perur Pateeswarar Temple',
    10.97583,
    76.91472,
    'HERITAGE',
    'A Shiva temple beside the Noyyal, known for its carved pillars.',
  ),
  site(
    'valparai',
    'Valparai',
    10.327556,
    76.955271,
    'MOUNTAIN',
    'The hill town at the heart of the Anamalai tea estates.',
  ),
  site(
    'aliyar-dam',
    'Aliyar Dam',
    10.4739,
    76.9728,
    'MOUNTAIN',
    'A reservoir at the foot of the winding road to Valparai.',
  ),
  site(
    'monkey-falls',
    'Kavi Aruvi (Monkey Falls)',
    10.45952,
    76.96828,
    'WILDLIFE',
    'A forest waterfall on the route from Aliyar to Valparai.',
  ),
]

/* 0%, then 1-19% … 100%. Each step is darker than the last, and 1-19% is clearly green, so a
   district's first discovery stands out from an untouched one, even at low opacity on the dark map. */
export const palette = ['#D9DDD8', '#B4DCA9', '#92C68C', '#6FB277', '#4E9A60', '#327D4A', '#1D5A35']
export function progressFor(ids: Iterable<string>, visited: Set<string>) {
  const unique = [...new Set(ids)]
  const total = unique.length
  const count = unique.filter((id) => visited.has(id)).length
  const percent = total ? (100 * count) / total : null
  return {
    count,
    total,
    percent,
    color: percent === null ? null : palette[percent === 0 ? 0 : 1 + Math.floor(percent / 20)],
  }
}
export function regionSites(id: string) {
  const members = new Set<string>(
    districts.filter((d) => [d.id, d.state, d.country, 'world'].includes(id)).map((d) => d.id),
  )
  return attractions.filter((a) => members.has(a.districtId))
}
export function regionProgress(id: string, visited: Set<string>) {
  return progressFor(
    regionSites(id).map((a) => a.id),
    visited,
  )
}
export const milestones = [
  ...districts.flatMap(
    (d) =>
      [
        [d.id, 20, 'Local Explorer'],
        [d.id, 50, 'Halfway There'],
        [d.id, 100, 'District Master'],
      ] as const,
  ),
  ...[...new Set(districts.map((d) => d.state))].map((id) => [id, 100, 'State Explorer'] as const),
  ...[...new Set(districts.map((d) => d.country))].map((id) => [id, 100, 'Country Explorer'] as const),
].flatMap(([region, threshold, title]) => {
  const ids = regionSites(region).map((a) => a.id)
  const d = districts.find((x) => [x.id, x.state, x.country].includes(region))!
  const label = region === d.id ? d.name : region === d.state ? d.stateName : d.countryName
  return ids.length
    ? [
        {
          id: 'atlas-' + region.toLowerCase() + '-' + threshold,
          region,
          threshold,
          title,
          label,
          ids,
          min: Math.ceil((ids.length * threshold) / 100),
        },
      ]
    : []
})
