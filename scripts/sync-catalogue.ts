// Syncs the destination catalogue and badge rules from shared/ into one environment's Catalogue
// table (T3), so content changes go live without redeploying the backend functions (they reload
// the table every few minutes; see amplify/functions/_shared/catalogue.ts).
//
//   npx tsx scripts/sync-catalogue.ts --env rohith              # dry run: validates and prints the diff
//   npx tsx scripts/sync-catalogue.ts --env rohith --confirm    # writes new and changed entries
//   npx tsx scripts/sync-catalogue.ts --env rohith --confirm --prune   # also deletes entries not in shared/
//
// Targets the backend amplify_outputs.json points at, and only if it belongs to the sandbox or
// branch named by --env (same guard as seed-demo.ts). Refuses to write if any entry is invalid.
// Never rename a destination id: visits reference it. Owned by Developer 1.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DESTINATIONS } from '../shared/catalogue/destinations'
import { achievementProblems, destinationProblems } from '../shared/catalogue/validate'
import { ACHIEVEMENTS } from '../shared/game/achievements'

const PROFILE = 'charted'
const REGION = 'ap-southeast-2'
const arg = (name: string) => {
  const i = process.argv.indexOf(`--${name}`)
  return i > 0 ? process.argv[i + 1] ?? '' : ''
}
const confirm = process.argv.includes('--confirm')
const prune = process.argv.includes('--prune')
const env = arg('env')
if (!/^[A-Za-z0-9-]+$/.test(env)) {
  console.error('Name the target environment: --env <sandbox identifier or branch name>')
  process.exit(2)
}

const aws = (...args: string[]) =>
  execFileSync('aws', [...args, '--profile', PROFILE, '--region', REGION, '--output', 'json'], { encoding: 'utf8' })
const awsJson = <T>(...args: string[]): T => JSON.parse(aws(...args) || '{}') as T

// 1. Validate everything first.
const ids = new Set(DESTINATIONS.map((d) => d.id))
const problems = [
  ...DESTINATIONS.flatMap((d) => destinationProblems(d).map((p) => `destination ${d.id}: ${p}`)),
  ...ACHIEVEMENTS.flatMap((a) => achievementProblems(a, ids).map((p) => `achievement ${a.id}: ${p}`)),
]
if (ids.size !== DESTINATIONS.length) problems.push('duplicate destination ids')
if (problems.length) {
  console.error(`Refusing to sync: ${problems.length} problem(s)\n  ${problems.join('\n  ')}`)
  process.exit(1)
}

// 2. Find the target table and check it belongs to --env.
const outputs = JSON.parse(readFileSync('amplify_outputs.json', 'utf8'))
const table: string | undefined = outputs.custom?.catalogueTableName
if (!table) {
  console.error('amplify_outputs.json has no custom.catalogueTableName. Deploy this branch\'s backend first.')
  process.exit(2)
}
const api = awsJson<{ stack: string } | null>('appsync', 'list-graphql-apis', '--query',
  `graphqlApis[?uris.GRAPHQL=='${outputs.data.url}'] | [0].{stack: tags."aws:cloudformation:stack-name"}`)
if (!api?.stack || (!api.stack.includes(`-${env}-sandbox-`) && !api.stack.includes(`-${env}-branch-`))) {
  console.error(`amplify_outputs.json points at ${api?.stack ?? 'an unknown backend'}, not environment "${env}".`)
  process.exit(2)
}

// 3. Diff against what's there.
type Row = { pk: { S: string }; body?: { S: string } }
const wanted = new Map<string, { kind: string; body: string }>([
  ...DESTINATIONS.map((d) => [`destination#${d.id}`, { kind: 'destination', body: JSON.stringify(d) }] as const),
  ...ACHIEVEMENTS.map((a) => [`achievement#${a.id}`, { kind: 'achievement', body: JSON.stringify(a) }] as const),
])
const existing = new Map(
  awsJson<{ Items: Row[] }>('dynamodb', 'scan', '--table-name', table, '--projection-expression', 'pk, body').Items.map((r) => [r.pk.S, r.body?.S ?? '']),
)
const toPut = [...wanted].filter(([pk, w]) => existing.get(pk) !== w.body)
const extra = [...existing.keys()].filter((pk) => !wanted.has(pk))

console.log(`Target: ${env} (${api.stack}), table ${table}`)
console.log(`Catalogue: ${DESTINATIONS.length} destinations, ${ACHIEVEMENTS.length} badges; table has ${existing.size} rows`)
for (const [pk] of toPut) console.log(`  ${existing.has(pk) ? 'update' : 'add   '} ${pk}`)
for (const pk of extra) console.log(`  ${prune ? 'delete' : 'keep  '} ${pk}${prune ? '' : '  (not in shared/; pass --prune to delete)'}`)
if (!toPut.length && !(prune && extra.length)) {
  console.log('Already in sync.')
  process.exit(0)
}
if (!confirm) {
  console.log('\nDry run. Re-run with --confirm to write.')
  process.exit(0)
}

// 4. Write in batches of 25.
const now = new Date().toISOString()
const requests = [
  ...toPut.map(([pk, w]) => ({ PutRequest: { Item: { pk: { S: pk }, kind: { S: w.kind }, body: { S: w.body }, updatedAt: { S: now } } } })),
  ...(prune ? extra.map((pk) => ({ DeleteRequest: { Key: { pk: { S: pk } } } })) : []),
]
const dir = mkdtempSync(join(tmpdir(), 'charted-catalogue-'))
try {
  for (let i = 0; i < requests.length; i += 25) {
    const file = join(dir, `batch-${i}.json`)
    writeFileSync(file, JSON.stringify({ [table]: requests.slice(i, i + 25) }))
    const res = awsJson<{ UnprocessedItems: Record<string, unknown[]> }>('dynamodb', 'batch-write-item', '--request-items', `file://${file}`)
    if (Object.keys(res.UnprocessedItems ?? {}).length) throw new Error('Some rows were not written; re-run the script.')
  }
} finally {
  rmSync(dir, { recursive: true, force: true })
}
console.log(`Wrote ${requests.length} change(s). Functions pick them up within 5 minutes.`)
