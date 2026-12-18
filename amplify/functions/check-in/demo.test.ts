import { afterAll, beforeEach, expect, it, vi } from 'vitest'
import { BUNDLED } from '../_shared/catalogue'

// The demo account is shared by every judge: discover and checkIn must refuse it before writing anything.

const send = vi.hoisted(() => vi.fn())
vi.mock('../_shared/db', async (real) => ({
  ...(await real<typeof import('../_shared/db')>()),
  db: { send },
}))
vi.mock('../_shared/catalogue', async (real) => ({
  ...(await real<typeof import('../_shared/catalogue')>()),
  loadCatalogue: async () => BUNDLED,
}))

const { handler } = await import('./handler')

const env = { PROFILE_TABLE: 'p', VISIT_TABLE: 'v', ACHIEVEMENT_TABLE: 'a', HANDLE_TABLE: 'h', MARKER_SECRET: 'test-secret' }
const saved = { ...process.env }
Object.assign(process.env, env)
afterAll(() => { process.env = saved })
vi.spyOn(console, 'log').mockImplementation(() => {})

const gate = BUNDLED.destinations.find((d) => d.name === 'India Gate')!
const at = { lat: gate.lat, lng: gate.lng, accuracyM: 10, positionTimestamp: Date.now() }
const call = (fieldName: string, extra: Record<string, unknown> = {}) =>
  handler({ fieldName, identity: { sub: 'user-1' }, arguments: { ...at, positionTimestamp: Date.now(), ...extra } } as never)
const profile = (isDemo: boolean) => ({ userId: 'user-1', isDemo, xp: 5450, level: 10, stampCount: 12, stateCount: 12 })

beforeEach(() => send.mockReset())

it.each(['discover', 'checkIn'])('%s refuses the demo account and writes nothing', async (field) => {
  send.mockResolvedValueOnce({ Item: profile(true) })
  const out = await call(field, field === 'checkIn' ? { destinationId: gate.id } : {})
  expect(out).toMatchObject({ status: 'DEMO_READ_ONLY', xpGained: 0, totalXp: 5450, level: 10 })
  expect(send).toHaveBeenCalledTimes(1) // the profile read, and nothing after it
})

it('lets an ordinary account through the demo check', async () => {
  send.mockResolvedValueOnce({ Item: profile(false) })
  send.mockResolvedValue({ Items: [] })
  const out = (await call('discover')) as { status: string }
  expect(out.status).not.toBe('DEMO_READ_ONLY')
  expect(send.mock.calls.length).toBeGreaterThan(1)
})
