import { expect, it } from 'vitest'
import { exploredNames, highlightStates } from './basemap'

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

it('does not crash when stateTotals is missing (a response from older outputs or sandbox)', () => {
  expect(exploredNames(undefined)).toEqual([])
  expect(exploredNames(null, null)).toEqual([])
})

it('falls back to the states of discovered places when stateTotals is missing', () => {
  const names = exploredNames(undefined, [{ stateCode: 'KL' }])
  expect(names).toEqual(expect.arrayContaining(['KL', 'Kerala']))
  expect(names).not.toContain('DL')
})

it('lights a state that has a discovery even if its totals lag behind', () => {
  expect(exploredNames([{ stateCode: 'DL', total: 3, discovered: 0 }], [{ stateCode: 'DL' }])).toContain('Delhi')
})

it('highlightStates paints labels without stateTotals instead of throwing', () => {
  const painted: unknown[] = []
  const map = {
    getLayer: () => ({}),
    getPaintProperty: () => undefined,
    setPaintProperty: (_l: string, _p: string, v: unknown) => painted.push(v),
  } as unknown as Parameters<typeof highlightStates>[0]
  expect(() => highlightStates(map, undefined, [{ stateCode: 'KL' }])).not.toThrow()
  expect(JSON.stringify(painted)).toContain('Kerala')
})
