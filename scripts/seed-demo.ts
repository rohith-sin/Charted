// Seeds the clearly labelled demo account into one Amplify environment.
//
//   $env:DEMO_PASSWORD = '<password>'          # never commit it; share it with judges only
//   npx tsx scripts/seed-demo.ts --env rohith              # dry run: prints the target and the plan
//   npx tsx scripts/seed-demo.ts --env rohith --confirm    # writes
//
// Writes to the backend amplify_outputs.json points at (your sandbox, or the demo environment
// after `npx ampx generate outputs --branch main`), and only if that backend belongs to the
// sandbox or branch named by --env. Re-running replaces the demo account's stamps and badges.
// The account is isDemo (the app shows a banner) and every stamp is source DEMO_SEED. Nothing
// here goes through, or weakens, the checkIn function. Owned by Developer 1.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DESTINATIONS } from '../shared/catalogue/destinations'
import { buildDemoData, demoDates, pickDemoDestinations } from './lib/demo-data'

const PROFILE = 'charted'
const REGION = 'ap-southeast-2'
const arg = (name: string, fallback: string) => {
  const i = process.argv.indexOf(`--${name}`)
  return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : fallback
}
const confirm = process.argv.includes('--confirm')
const env = arg('env', '')
if (!/^[A-Za-z0-9-]+$/.test(env)) {
  console.error('Name the target environment: --env <sandbox identifier or branch name>')
  process.exit(2)
}
const email = arg('email', 'charted-demo@example.com')
const handle = arg('handle', 'charted_demo')
const count = Number(arg('stamps', '12'))

const aws = (...args: string[]) =>
  execFileSync('aws', [...args, '--profile', PROFILE, '--region', REGION, '--output', 'json'], { encoding: 'utf8' })
const awsJson = <T>(...args: string[]): T => JSON.parse(aws(...args) || '{}') as T

// Minimal DynamoDB JSON marshalling for the value types we write.
type Attr = { S: string } | { N: string } | { BOOL: boolean } | { L: Attr[] } | { NULL: true }
const m = (v: unknown): Attr => {
  if (v === null || v === undefined) return { NULL: true }
  if (typeof v === 'string') return { S: v }
  if (typeof v === 'number') return { N: String(v) }
  if (typeof v === 'boolean') return { BOOL: v }
  if (Array.isArray(v)) return { L: v.map(m) }
  throw new Error(`Can't marshal ${typeof v}`)
}
const item = (o: Record<string, unknown>) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined).map(([k, v]) => [k, m(v)]))

const outputs = JSON.parse(readFileSync('amplify_outputs.json', 'utf8'))
const poolId: string = outputs.auth.user_pool_id
const api = awsJson<{ apiId: string; stack: string } | null>('appsync', 'list-graphql-apis', '--query',
  `graphqlApis[?uris.GRAPHQL=='${outputs.data.url}'] | [0].{apiId: apiId, stack: tags."aws:cloudformation:stack-name"}`)
if (!api?.apiId) throw new Error('No AppSync API in this account matches amplify_outputs.json')
// Sandbox stacks are amplify-<app>-<identifier>-sandbox-…; branch stacks amplify-<appId>-<branch>-branch-…
if (!api.stack.includes(`-${env}-sandbox-`) && !api.stack.includes(`-${env}-branch-`)) {
  console.error(`amplify_outputs.json points at ${api.stack}, not environment "${env}". Regenerate outputs for "${env}" first.`)
  process.exit(2)
}
const apiId = api.apiId
const table = (model: string) => `${model}-${apiId}-NONE`

const picks = pickDemoDestinations(DESTINATIONS, count)
const dates = demoDates(picks.length, '2026-01-18', '2026-12-06')
const demo = buildDemoData(picks, dates)

console.log(`Target: environment ${env} (${api.stack}), region ${REGION}, profile ${PROFILE}`)
console.log(`Demo user ${email} (@${handle}): ${demo.stampCount} stamps in ${demo.stateCount} states, ` +
  `${demo.achievements.length} badges, ${demo.xp} XP, level ${demo.level}`)
for (const v of demo.visits) console.log(`  ${v.visitedAt.slice(0, 10)}  ${v.destinationId.padEnd(22)} ${v.rarity.padEnd(9)} +${v.xpAwarded}`)
console.log(`  badges: ${demo.achievements.map((a) => a.achievementId).join(', ') || 'none'}`)
if (!confirm) {
  console.log('\nDry run. Re-run with --confirm to write.')
  process.exit(0)
}

const password = process.env.DEMO_PASSWORD ?? ''
if (password.length < 8 || !/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/\d/.test(password) || !/[^A-Za-z0-9]/.test(password)) {
  throw new Error('Set DEMO_PASSWORD (8+ characters with upper and lower case, a digit and a symbol).')
}

// 1. Cognito user (created without sending email; password set as permanent).
let sub: string
try {
  const u = awsJson<{ UserAttributes: { Name: string; Value: string }[] }>('cognito-idp', 'admin-get-user', '--user-pool-id', poolId, '--username', email)
  sub = u.UserAttributes.find((a) => a.Name === 'sub')!.Value
  console.log('Demo user exists; reseeding.')
} catch {
  const u = awsJson<{ User: { Attributes: { Name: string; Value: string }[] } }>('cognito-idp', 'admin-create-user', '--user-pool-id', poolId,
    '--username', email, '--message-action', 'SUPPRESS', '--user-attributes', `Name=email,Value=${email}`, 'Name=email_verified,Value=true')
  sub = u.User.Attributes.find((a) => a.Name === 'sub')!.Value
  console.log('Demo user created.')
}
execFileSync('aws', ['cognito-idp', 'admin-set-user-password', '--user-pool-id', poolId, '--username', email, '--password', password,
  '--permanent', '--profile', PROFILE, '--region', REGION], { stdio: 'ignore' })

// 2. The handle must be free or already the demo user's.
const existingHandle = awsJson<{ Item?: Record<string, { S: string }> }>('dynamodb', 'get-item', '--table-name', table('Handle'),
  '--key', JSON.stringify({ handle: { S: handle } }))
if (existingHandle.Item && existingHandle.Item.userId.S !== sub) throw new Error(`Handle @${handle} belongs to someone else. Pass --handle.`)

// 3. Remove previous demo stamps and badges.
for (const [model, sk] of [['Visit', 'destinationId'], ['UserAchievement', 'achievementId']] as const) {
  const res = awsJson<{ Items: Record<string, { S: string }>[] }>('dynamodb', 'query', '--table-name', table(model),
    '--key-condition-expression', 'userId = :u', '--expression-attribute-values', JSON.stringify({ ':u': { S: sub } }), '--projection-expression', sk)
  for (const it of res.Items) {
    aws('dynamodb', 'delete-item', '--table-name', table(model), '--key', JSON.stringify({ userId: { S: sub }, [sk]: it[sk] }))
  }
}

// 4. Write profile, handle, stamps and badges.
const now = new Date().toISOString()
const sys = (typename: string, createdAt: string) => ({ __typename: typename, createdAt, updatedAt: now })
const puts = [
  ...demo.visits.map((v) => ({ t: table('Visit'), i: { ...v, userId: sub, distanceM: 0, accuracyM: 0, flags: ['DEMO_SEED'], source: 'DEMO_SEED', ...sys('Visit', v.visitedAt) } })),
  ...demo.achievements.map((a) => ({ t: table('UserAchievement'), i: { ...a, userId: sub, ...sys('UserAchievement', a.unlockedAt) } })),
  { t: table('Handle'), i: { handle, userId: sub, ...sys('Handle', '2026-01-01T05:00:00.000Z') } },
  {
    t: table('UserProfile'),
    i: {
      userId: sub, handle, displayName: 'Charted Demo', homeState: 'DL',
      bio: 'Demo account: these stamps are simulated for the hackathon demo, not GPS-verified.',
      isPublic: true, isDemo: true, xp: demo.xp, level: demo.level, stampCount: demo.stampCount, stateCount: demo.stateCount,
      lastStampLat: demo.last?.lat, lastStampLng: demo.last?.lng, lastStampAt: demo.last?.at,
      ...sys('UserProfile', '2026-01-01T05:00:00.000Z'),
    },
  },
]
const dir = mkdtempSync(join(tmpdir(), 'charted-seed-'))
try {
  for (let i = 0; i < puts.length; i += 25) {
    const batch: Record<string, { PutRequest: { Item: Record<string, Attr> } }[]> = {}
    for (const p of puts.slice(i, i + 25)) (batch[p.t] ??= []).push({ PutRequest: { Item: item(p.i) } })
    const file = join(dir, `batch-${i}.json`)
    writeFileSync(file, JSON.stringify(batch))
    const res = awsJson<{ UnprocessedItems: Record<string, unknown[]> }>('dynamodb', 'batch-write-item', '--request-items', `file://${file}`)
    if (Object.keys(res.UnprocessedItems ?? {}).length) throw new Error('Some items were not written; re-run the script.')
  }
} finally {
  rmSync(dir, { recursive: true, force: true })
}
console.log(`\nSeeded @${handle}. Sign in as ${email} with DEMO_PASSWORD. Public page: /u/${handle}`)
