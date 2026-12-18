import { expect, it } from 'vitest'
import { normalize } from './districts'
import { stateProgress } from './stateProgress'
import { attractions, palette, progressFor } from '../../../shared/catalogue/atlas'

const districts = normalize({
  type: 'FeatureCollection',
  features: ['Coimbatore', 'B', 'C', 'D', 'E', 'B'].map((DISTRICT, i) => ({
    type: 'Feature',
    properties: { DISTRICT },
    geometry: {
      type: 'Polygon',
      coordinates: [
        [
          [i, 0],
          [i + 1, 0],
          [i + 1, 1],
          [i, 1],
          [i, 0],
        ],
      ],
    },
  })),
})
const visit = (i: number) => ({ stateCode: 'TN', id: 'site-' + i, lat: 0.5, lng: i + 0.5 })
it('counts all six Coimbatore sites as one of five districts at 20%', () => {
  expect(stateProgress(districts, [...attractions, ...attractions], 'TN')).toEqual({
    total: 5,
    count: 1,
    percent: 20,
    color: '#CDA6FA',
  })
})
it('uses distinct districts across the state including older GPS-only attractions', () => {
  for (let n = 0; n <= 5; n++) {
    const visits = Array.from({ length: n }, (_, i) => visit(i))
    expect(stateProgress(districts, visits, 'TN')).toEqual({
      total: 5,
      count: n,
      percent: n * 20,
      color: palette[n === 0 ? 0 : n + 1],
    })
  }
  expect(
    stateProgress(districts, [visit(1), visit(5), visit(30), { ...visit(2), stateCode: 'KL' }], 'TN').count,
  ).toBe(1)
})
it('excludes holes and includes disconnected parts of a district', () => {
  const outer = [
    [0, 0],
    [3, 0],
    [3, 3],
    [0, 3],
    [0, 0],
  ]
  const hole = [
    [1, 1],
    [2, 1],
    [2, 2],
    [1, 2],
    [1, 1],
  ]
  const island = [
    [4, 0],
    [5, 0],
    [5, 1],
    [4, 1],
    [4, 0],
  ]
  const result = stateProgress(
    {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          properties: { id: 'one' },
          geometry: { type: 'MultiPolygon', coordinates: [[outer, hole], [island]] },
        },
      ],
    },
    [visit(4)],
    'TN',
  )
  expect(result.percent).toBe(100)
  expect(
    stateProgress(
      {
        type: 'FeatureCollection',
        features: [
          {
            type: 'Feature',
            properties: { id: 'one' },
            geometry: { type: 'Polygon', coordinates: [outer, hole] },
          },
        ],
      },
      [{ ...visit(1), lat: 1.5 }],
      'TN',
    ).percent,
  ).toBe(0)
  expect(stateProgress({ type: 'FeatureCollection', features: [] }, [], 'TN').color).toBeNull()
})
it('changes shades only at exact band boundaries', () => {
  const ids = Array.from({ length: 100 }, (_, i) => String(i))
  for (const [value, index] of [
    [0, 0],
    [1, 1],
    [19, 1],
    [20, 2],
    [39, 2],
    [40, 3],
    [59, 3],
    [60, 4],
    [79, 4],
    [80, 5],
    [99, 5],
    [100, 6],
  ]) {
    expect(progressFor(ids, new Set(ids.slice(0, value))).color).toBe(palette[index])
  }
})
