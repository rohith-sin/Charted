// End-to-end smoke test against a deployed sandbox (reads amplify_outputs.json).
//
//   node scripts/smoke-test.mjs --confirm
//
// Creates throwaway users (charted-smoke-*@example.com), runs the full flow with SIMULATED GPS
// positions (fixed coordinates sent through the real server-side verification: there is no
// bypass), then deletes the users and every row they created. Needs `aws login --profile charted`.
// Owned by Developer 1.
import { execFileSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { Amplify } from 'aws-amplify'
import { fetchAuthSession, signIn, signOut, signUp } from 'aws-amplify/auth'
import { generateClient } from 'aws-amplify/data'

if (!process.argv.includes('--confirm')) {
  console.error('Creates and deletes test users in the sandbox. Re-run with --confirm.')
  process.exit(2)
}

const PROFILE = 'charted'
const REGION = 'ap-southeast-2'
const outputs = JSON.parse(readFileSync('amplify_outputs.json', 'utf8'))
Amplify.configure(outputs)
const client = generateClient()
const poolId = outputs.auth.user_pool_id
const aws = (...args) => execFileSync('aws', [...args, '--profile', PROFILE, '--region', REGION], { encoding: 'utf8' })

let failures = 0
const ok = (cond, msg, detail) => {
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${msg}${!cond && detail !== undefined ? `  → ${JSON.stringify(detail)}` : ''}`)
  if (!cond) failures++
}

// Destinations (from shared/catalogue/destinations.ts)
const INDIA_GATE = { id: 'india-gate', lat: 28.6129, lng: 77.2295 }
const QUTUB = { id: 'qutub-minar', lat: 28.5245, lng: 77.1855 }
const GATEWAY = { id: 'gateway-of-india', lat: 18.922, lng: 72.8347 }

/** SIMULATED GPS: a fixed position near a destination, as a phone would report it. */
const simulated = (dest, at = dest, extra = {}) => ({
  ...(dest.id ? { destinationId: dest.id } : {}), lat: at.lat, lng: at.lng, accuracyM: 15, positionTimestamp: Date.now(), ...extra,
})
const checkIn = async (input) => {
  const r = await client.mutations.checkIn(input)
  if (r.errors?.length) return { error: r.errors.map((e) => e.message).join('; ') }
  return r.data
}
const save = async (args) => (await client.mutations.saveProfile(args)).data

const run = randomBytes(3).toString('hex')
const users = {}
async function makeUser(tag) {
  const email = `charted-smoke-${tag}-${run}@example.com`
  const password = `Sm0ke!${randomBytes(12).toString('base64url')}`
  const r = await signUp({ username: email, password, options: { userAttributes: { email } } })
  aws('cognito-idp', 'admin-confirm-sign-up', '--user-pool-id', poolId, '--username', email)
  users[tag] = { email, password, sub: r.userId }
  return users[tag]
}
async function as(tag, fn) {
  await signIn({ username: users[tag].email, password: users[tag].password })
  try { return await fn() } finally { await signOut() }
}

try {
  console.log(`Run ${run}. Positions below are SIMULATED GPS, verified by the real checkIn function.\n`)

  // 1. Registration and login
  const a = await makeUser('a')
  ok(!!a.sub, 'registration: signUp returns a user id (confirmed by admin, no inbox)')
  for (const t of ['b', 'c', 'd', 'e', 'f']) await makeUser(t)
  await signIn({ username: a.email, password: a.password })
  const session = await fetchAuthSession()
  ok(session.userSub === a.sub, 'login: signed in as user A')

  // 2. Before onboarding
  ok((await client.models.UserProfile.get({ userId: a.sub })).data === null, 'no profile before onboarding')
  ok((await checkIn(simulated(INDIA_GATE)))?.status === 'NO_PROFILE', 'check-in refused before onboarding')

  // 3. Onboarding and unique handles
  const handleA = `smoke_a_${run}`
  ok((await save({ handle: 'Bad Handle!', displayName: 'A', isPublic: true }))?.error === 'INVALID_HANDLE', 'invalid handle rejected')
  ok((await save({ handle: 'admin', displayName: 'A', isPublic: true }))?.error === 'INVALID_HANDLE', 'reserved handle rejected')
  ok((await save({ handle: handleA, displayName: 'Smoke A', homeState: 'DL', isPublic: true }))?.ok === true, 'onboarding creates profile A')
  ok((await save({ handle: 'ignored_change', displayName: 'Smoke A2', homeState: 'XX', isPublic: true }))?.error === 'INVALID_INPUT', 'unknown home state rejected')
  ok((await save({ handle: 'ignored_change', displayName: 'Smoke A2', homeState: 'DL', isPublic: true }))?.ok === true, 'profile update works')
  const profA = (await client.models.UserProfile.get({ userId: a.sub })).data
  ok(profA?.handle === handleA && profA.displayName === 'Smoke A2', 'handle cannot change after onboarding', profA?.handle)
  ok(profA?.xp === 0 && profA.level === 1, 'new profile starts at 0 XP, level 1')
  await signOut()

  await as('b', async () => {
    ok((await save({ handle: handleA, displayName: 'B', isPublic: false }))?.error === 'HANDLE_TAKEN', 'duplicate handle rejected')
    ok((await save({ handle: `smoke_b_${run}`, displayName: 'Smoke B', isPublic: false }))?.ok === true, 'onboarding creates private profile B')
  })

  // 4. Check-ins, stamps, XP, levels, achievements, anti-cheat
  await as('a', async () => {
    const tooFar = await checkIn(simulated(QUTUB, INDIA_GATE))
    ok(tooFar?.status === 'TOO_FAR' && tooFar.distanceM == null && tooFar.allowedM == null, 'too far: Qutub Minar from India Gate, with no distance (no trilateration)', tooFar)
    ok((await checkIn(simulated(INDIA_GATE, INDIA_GATE, { accuracyM: 500 })))?.status === 'LOW_ACCURACY', 'weak GPS fix rejected')
    ok((await checkIn(simulated(INDIA_GATE, INDIA_GATE, { positionTimestamp: Date.now() - 5 * 60_000 })))?.status === 'STALE_POSITION', 'stale position rejected')
    ok((await checkIn(simulated({ ...INDIA_GATE, id: 'atlantis' })))?.status === 'UNKNOWN_DESTINATION', 'unknown destination rejected')

    const first = await checkIn(simulated(INDIA_GATE, { lat: 28.6135, lng: 77.2300 })) // about 80 m away
    ok(first?.status === 'VERIFIED', 'SIMULATED GPS check-in at India Gate verified', first)
    // 50 stamp + 150 new state + 50 First Stamp badge = 250 XP → level 2
    ok(first?.xpGained === 250 && first.totalXp === 250, 'XP: stamp + new-state bonus + badge = 250', first)
    ok(first?.level === 2 && first.leveledUp === true, 'level up to 2', first)
    ok(JSON.stringify(first?.unlockedAchievementIds) === '["first-stamp"]', 'badge unlocked: First Stamp', first?.unlockedAchievementIds)

    const dup = await checkIn(simulated(INDIA_GATE))
    ok(dup?.status === 'ALREADY_COLLECTED' && dup.xpGained === 0 && dup.totalXp === 250, 'duplicate check-in gives nothing', dup)

    const second = await checkIn(simulated(QUTUB))
    // 50 stamp (same state, no bonus) + 100 Dilli Darshan badge = 150 → 400 XP → level 3 (starts at 300)
    ok(second?.status === 'VERIFIED' && second.xpGained === 150 && second.totalXp === 400 && second.level === 3 && second.leveledUp, 'second stamp: 150 XP, no new-state bonus, level 3', second)
    ok(second?.unlockedAchievementIds?.includes('dilli-darshan'), 'badge unlocked: Dilli Darshan')

    const jump = await checkIn(simulated(GATEWAY))
    ok(jump?.status === 'IMPOSSIBLE_TRAVEL', 'Delhi to Mumbai in seconds rejected', jump)

    const p = (await client.models.UserProfile.get({ userId: a.sub })).data
    const visits = (await client.models.Visit.list({ userId: a.sub })).data
    const badges = (await client.models.UserAchievement.list({ userId: a.sub })).data
    ok(p?.xp === 400 && p.stampCount === 2 && p.stateCount === 1 && p.level === 3, 'stored profile totals match', p && { xp: p.xp, stamps: p.stampCount, states: p.stateCount })
    ok(visits.length === 2 && visits.every((v) => v.source === 'GPS' && v.lat === undefined), 'two GPS visits stored, no user coordinates', visits.length)
    ok(badges.length === 2, 'two badges stored')

    // 5. Unauthorized writes: clients can't create, update or delete anything
    const tries = {
      'create Visit': await client.models.Visit.create({ userId: a.sub, destinationId: 'hampi', stateCode: 'KA', category: 'HERITAGE', rarity: 'RARE', visitedAt: new Date().toISOString(), xpAwarded: 9999, distanceM: 0, accuracyM: 1, source: 'GPS' }),
      'update own XP': await client.models.UserProfile.update({ userId: a.sub, xp: 999999 }),
      'create badge': await client.models.UserAchievement.create({ userId: a.sub, achievementId: 'pan-india', rarity: 'LEGENDARY', unlockedAt: new Date().toISOString(), xpAwarded: 1000 }),
      'delete own visit': await client.models.Visit.delete({ userId: a.sub, destinationId: 'india-gate' }),
      'claim a handle row': await client.models.Handle.create({ handle: 'stolen', userId: a.sub }),
    }
    for (const [what, r] of Object.entries(tries)) ok(!!r.errors?.length && !r.data, `unauthorized write blocked: ${what}`, r.errors?.[0]?.message)
    ok((await client.models.UserProfile.get({ userId: a.sub })).data?.xp === 400, 'XP unchanged after write attempts')

    // Cross-user reads
    ok((await client.models.UserProfile.get({ userId: users.b.sub })).data == null, "can't read another user's profile row")
    ok((await client.models.Visit.list({ userId: users.b.sub })).data.length === 0, "can't list another user's visits")
  })

  // 6. Public and private profiles
  await signOut().catch(() => {})
  const guestA = (await client.queries.getPublicProfile({ handle: handleA }, { authMode: 'identityPool' })).data
  ok(guestA?.handle === handleA && guestA.stampCount === 2 && guestA.stamps.length === 2 && guestA.achievementIds.length === 2, 'signed out: public profile A visible', guestA)
  ok(guestA?.stamps.some((s) => s.name === 'India Gate' && s.locality), 'public stamps carry the discovered place name', guestA?.stamps)
  ok(guestA && !JSON.stringify(guestA).match(/lastStamp|failedAttempts|distanceM|accuracyM|userId/), 'public profile leaks no anti-cheat state, distances or ids')
  ok((await client.queries.getPublicProfile({ handle: `smoke_b_${run}` }, { authMode: 'identityPool' })).data === null, 'signed out: private profile B hidden')
  await as('a', async () => {
    ok((await client.queries.getPublicProfile({ handle: `smoke_b_${run}` })).data === null, 'other user: private profile B hidden')
  })
  await as('b', async () => {
    ok((await client.queries.getPublicProfile({ handle: `smoke_b_${run}` })).data?.handle === `smoke_b_${run}`, 'owner can view own private profile')
  })

  // 7. Concurrency: parallel check-ins never double-award
  await as('c', async () => {
    await save({ handle: `smoke_c_${run}`, displayName: 'Smoke C', isPublic: true })
    const results = await Promise.all(Array.from({ length: 6 }, () => checkIn(simulated(INDIA_GATE))))
    const verified = results.filter((r) => r?.status === 'VERIFIED').length
    ok(verified === 1, `6 parallel identical check-ins → exactly 1 verified`, results.map((r) => r?.status ?? r?.error))
    const p = (await client.models.UserProfile.get({ userId: users.c.sub })).data
    const v = (await client.models.Visit.list({ userId: users.c.sub })).data
    ok(p?.xp === 250 && p.stampCount === 1 && v.length === 1, 'after the race: 1 stamp, 250 XP', p && { xp: p.xp, stamps: p.stampCount, visits: v.length })
  })
  await as('d', async () => {
    await save({ handle: `smoke_d_${run}`, displayName: 'Smoke D', isPublic: true })
    const results = await Promise.all([checkIn(simulated(INDIA_GATE)), checkIn(simulated(QUTUB))])
    const p = (await client.models.UserProfile.get({ userId: users.d.sub })).data
    const v = (await client.models.Visit.list({ userId: users.d.sub })).data
    const b = (await client.models.UserAchievement.list({ userId: users.d.sub })).data
    const awarded = v.reduce((s, x) => s + x.xpAwarded, 0) + b.reduce((s, x) => s + x.xpAwarded, 0)
    ok(p?.xp === awarded && p.stampCount === v.length, `2 parallel different check-ins → stored XP equals awards (${results.map((r) => r?.status ?? 'retry').join(', ')})`, { xp: p?.xp, awarded, stamps: p?.stampCount, visits: v.length })
  })

  // 8. Mystery map and automatic discovery (the exploration session's path)
  await as('f', async () => {
    await save({ handle: `smoke_f_${run}`, displayName: 'Smoke F', isPublic: true })
    const before = (await client.queries.getMap()).data
    ok(before?.discovered.length === 0 && before.mysteries.length >= 10 && before.revealRadiusM > 0, 'getMap: everything starts as a mystery', before && { m: before.mysteries.length, d: before.discovered.length })
    ok(before && !/India Gate|Taj Mahal|india-gate|blurb|rarity/.test(JSON.stringify(before.mysteries)), 'mysteries carry no names, ids, rarity or text')
    ok(before && !before.mysteries.some((m) => (m.lat === 28.6129 && m.lng === 77.2295) || (m.lat === 28.5245 && m.lng === 77.1855)),
      'mysteries are search areas, never the true coordinates')
    ok(before && before.mysteries.every((m) => m.radiusM >= 1500), 'every search area is at least 1.5 km')
    ok(before?.stateTotals?.some((t) => t.stateCode === 'DL' && t.total >= 2 && t.discovered === 0), 'getMap reports per-state totals')
    const scoped = (await client.queries.getMap({ west: 76.8, south: 28.3, east: 77.5, north: 28.9 })).data
    ok(scoped?.scoped && scoped.mysteries.length > 0 && scoped.mysteries.length < before.mysteries.length, 'getMap with a bbox returns only nearby mysteries', scoped && { n: scoped.mysteries.length })
    const gt = before?.achievements.find((a) => a.id === 'golden-triangle')
    ok(gt && gt.secret && !gt.unlocked && !/Taj|Hawa|Qutub/.test(gt.description), 'secret badge description hidden until unlocked', gt)

    ok((await client.mutations.discover(simulated({}, { lat: 20.5, lng: 78.9 }))).data?.status === 'NOTHING_NEARBY', 'discover in an empty field: nothing nearby')
    const gateArea = before?.mysteries.find((m) => Math.abs(m.lat - 28.6129) < 0.03 && Math.abs(m.lng - 77.2295) < 0.03)
    const metres = (a, b) => {
      const r = (x) => (x * Math.PI) / 180
      const h = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lng - a.lng) / 2) ** 2
      return 2 * 6_371_008.8 * Math.asin(Math.sqrt(h))
    }
    ok(gateArea && metres(gateArea, INDIA_GATE) + 350 <= gateArea.radiusM, "India Gate's discovery zone lies inside its search area", gateArea)
    // Only probe where it can't discover India Gate early (the next checks discover it on purpose).
    if (gateArea && metres(gateArea, INDIA_GATE) > 450) {
      // Inside a search area but not at the place: a probe, answered "keep looking".
      const probe = (await client.mutations.discover(simulated({}, { lat: gateArea.lat, lng: gateArea.lng }))).data
      ok(probe?.status === 'NOTHING_NEARBY', 'probe inside a search area: keep looking (not a failure)', probe?.status)
    }
    const far = (await client.mutations.discover(simulated({}, { lat: 28.6129, lng: 77.2295 }, { accuracyM: 500 }))).data
    ok(far?.status === 'LOW_ACCURACY', 'discover with a weak fix is rejected', far)

    const found = (await client.mutations.discover(simulated({}, { lat: 28.6133, lng: 77.2298 }))).data
    ok(found?.status === 'VERIFIED' && found.xpGained === 250 && found.place?.name === 'India Gate', 'SIMULATED GPS discover at India Gate: verified, place unlocked', found)
    ok(found?.place && before?.mysteries.some((m) => m.markerId === found.place.markerId), 'the "?" marker id matches the unlocked place')
    ok(JSON.stringify(found?.unlockedAchievementIds) === '["first-stamp"]', 'discovery awards badges automatically')

    const after = (await client.queries.getMap()).data
    ok(after?.discovered.length === 1 && after.mysteries.length === before.mysteries.length - 1 && after.discovered[0].blurb, 'getMap after: one place unlocked with details')
    const again = (await client.mutations.discover(simulated({}, { lat: 28.6129, lng: 77.2295 }))).data
    ok(again?.status === 'ALREADY_COLLECTED' && again.xpGained === 0, 'discovering it again awards nothing', again)

    const race = await Promise.all(Array.from({ length: 4 }, () => client.mutations.discover(simulated({}, { lat: 28.5245, lng: 77.1855 }))))
    const statuses = race.map((r) => r.data?.status ?? r.errors?.[0]?.message)
    ok(statuses.filter((x) => x === 'VERIFIED').length === 1, '4 parallel discoveries of one place → exactly 1 verified', statuses)
    const p = (await client.models.UserProfile.get({ userId: users.f.sub })).data
    ok(p?.stampCount === 2 && p.xp === 400, 'after the race: 2 stamps, 400 XP', p && { xp: p.xp, stamps: p.stampCount })
  })

  // 9. Rate limiting after repeated failures
  await as('e', async () => {
    await save({ handle: `smoke_e_${run}`, displayName: 'Smoke E', isPublic: true })
    for (let i = 0; i < 10; i++) await checkIn(simulated(QUTUB, INDIA_GATE))
    ok((await checkIn(simulated(INDIA_GATE)))?.status === 'RATE_LIMITED', '11th attempt after 10 failures is rate limited')
  })
} catch (e) {
  failures++
  console.error('ERROR', e)
} finally {
  await signOut().catch(() => {})
  // Cleanup through the AWS CLI: Cognito users and every row they created in this sandbox's tables.
  const apiId = aws('appsync', 'list-graphql-apis', '--query', `graphqlApis[?uris.GRAPHQL=='${outputs.data.url}'].apiId | [0]`, '--output', 'text').trim()
  const table = (model) => `${model}-${apiId}-NONE`
  const key = (o) => JSON.stringify(Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { S: v }])))
  for (const u of Object.values(users)) {
    for (const [model, sk] of [['Visit', 'destinationId'], ['UserAchievement', 'achievementId']]) {
      const ids = JSON.parse(aws('dynamodb', 'query', '--table-name', table(model), '--key-condition-expression', 'userId = :u',
        '--expression-attribute-values', JSON.stringify({ ':u': { S: u.sub } }), '--projection-expression', sk, '--output', 'json')).Items.map((i) => i[sk].S)
      for (const id of ids) aws('dynamodb', 'delete-item', '--table-name', table(model), '--key', key({ userId: u.sub, [sk]: id }))
    }
    const old = JSON.parse(aws('dynamodb', 'delete-item', '--table-name', table('UserProfile'), '--key', key({ userId: u.sub }), '--return-values', 'ALL_OLD', '--output', 'json') || '{}')
    const h = old.Attributes?.handle?.S
    if (h) aws('dynamodb', 'delete-item', '--table-name', table('Handle'), '--key', key({ handle: h }))
    aws('cognito-idp', 'admin-delete-user', '--user-pool-id', poolId, '--username', u.email)
  }
  console.log(`\nCleaned up ${Object.keys(users).length} test users and their data.`)
  console.log(failures ? `\n${failures} FAILED` : '\nALL PASSED')
  process.exit(failures ? 1 : 0)
}
