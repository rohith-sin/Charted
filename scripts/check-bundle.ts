// Fails if anything that would spoil an undiscovered place reached the built app (dist/).
// Runs as the last step of `npm run check`, after `vite build`. Owned by Developer 1.
//
// The app must learn about places only through getMap. If this fails, some file under src/
// imported shared/catalogue/destinations or shared/game/achievements (directly or through
// another module): remove that import and read the data from usePlayer().map instead.
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { DESTINATIONS } from '../shared/catalogue/destinations'
import { ACHIEVEMENTS } from '../shared/game/achievements'

const files = (dir: string): string[] =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f)
    return statSync(p).isDirectory() ? files(p) : /\.(js|css|html|json)$/.test(f) ? [p] : []
  })

const built = files('dist').map((f) => ({ f, text: readFileSync(f, 'utf8') }))
if (!built.some((b) => b.f.endsWith('.js'))) {
  console.error('check-bundle: no dist/*.js found. Run `npm run build` first.')
  process.exit(2)
}

const secrets: { what: string; value: string }[] = [
  { what: 'debug visit control', value: 'Simulate visit' },
  { what: 'debug storage', value: 'dev-atlas:' },
  ...DESTINATIONS.filter((d) => !('districtId' in d)).flatMap((d) => [
    { what: `${d.id}: name`, value: d.name },
    { what: `${d.id}: id`, value: `"${d.id}"` },
    { what: `${d.id}: blurb`, value: d.blurb },
    ...(d.image ? [{ what: `${d.id}: image`, value: d.image.url }] : []),
  ]),
  ...ACHIEVEMENTS.filter((a) => a.secret).map((a) => ({ what: `badge ${a.id}: description`, value: a.description })),
]

const leaks = secrets.flatMap((s) => built.filter((b) => b.text.includes(s.value)).map((b) => `${s.what} in ${b.f}`))
if (leaks.length) {
  console.error(`check-bundle: ${leaks.length} spoiler(s) found in the app bundle:\n  ${leaks.join('\n  ')}`)
  process.exit(1)
}
console.log(`check-bundle: OK (${secrets.length} catalogue strings checked across ${built.length} files)`)
