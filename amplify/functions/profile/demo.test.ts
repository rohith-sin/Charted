import { afterEach, expect, it, vi } from 'vitest'

const send = vi.hoisted(() => vi.fn())
vi.mock('../_shared/db', async (real) => ({
  ...(await real<typeof import('../_shared/db')>()),
  db: { send },
}))
const { handler } = await import('./handler')

afterEach(() => {
  vi.unstubAllEnvs()
  send.mockReset()
})

it.each([true, false])('profile mutation respects isDemo=%s', async isDemo => {
  vi.stubEnv('PROFILE_TABLE', 'profiles')
  send.mockResolvedValueOnce({ Item: { userId: 'u', isDemo } })
  const result = await handler({
    identity: { sub: 'u' }, fieldName: 'saveProfile',
    arguments: { displayName: 'Explorer', isPublic: false },
  } as never)
  expect(result).toEqual(isDemo ? { ok: false, error: 'INVALID_INPUT' } : { ok: true })
  expect(send).toHaveBeenCalledTimes(isDemo ? 1 : 2)
  expect(send.mock.calls[0][0].input).toMatchObject({ Key: { userId: 'u' }, ConsistentRead: true })
})
