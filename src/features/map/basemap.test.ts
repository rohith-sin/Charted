import { expect, it } from 'vitest'
import { exploredNames } from './basemap'

it('names only states with a discovery, by code, name and the base map’s other spellings', () => {
  const names = exploredNames([
    { stateCode: 'DL', total: 3, discovered: 1 },
    { stateCode: 'KL', total: 2, discovered: 0 },
    { stateCode: 'OD', total: 2, discovered: 2 },
  ])
  expect(names).toEqual(expect.arrayContaining(['DL', 'Delhi', 'National Capital Territory of Delhi', 'OD', 'Odisha', 'Orissa']))
  expect(names).not.toContain('KL')
  expect(names).not.toContain('Kerala')
})

it('names nothing before the first discovery', () => {
  expect(exploredNames([{ stateCode: 'DL', total: 3, discovered: 0 }])).toEqual([])
})
