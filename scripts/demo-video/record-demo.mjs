// Records a real walkthrough of Charted in a 390 × 844 mobile browser, tests each feature as it
// goes, and cuts the result into a full video, per-feature clips and a 2–3 minute highlight.
// See scripts/demo-video/README.md. Nothing here is mocked: it drives the real app against the real
// backend, signed in with sessions you created by hand (passwords are never typed by this script
// and never recorded).
//
//   node scripts/demo-video/record-demo.mjs login demo     # sign in by hand as @charted_demo, saved
//   node scripts/demo-video/record-demo.mjs login test     # optional: a normal test account
//   node scripts/demo-video/record-demo.mjs record         # record, test and cut the videos
//
// Env: BASE_URL (default http://localhost:5173), PUBLIC_HANDLE (default charted_demo),
//      HEADED=1 to watch, FFMPEG=path\to\ffmpeg.exe if ffmpeg is not on PATH.

import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, renameSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { chromium } from 'playwright'

const BASE = (process.env.BASE_URL ?? 'http://localhost:5173').replace(/\/$/, '')
const PUBLIC_HANDLE = process.env.PUBLIC_HANDLE ?? 'charted_demo'
const AUTH_DIR = resolve('.demo-video')
const VIEW = { width: 390, height: 844 }
const SCALE = 2
// An emulated position far (40+ km) from every destination's discovery radius, so exploring there
// can never discover or store anything: it only shows the distance to the nearest search area.
const EMULATED = { latitude: 23.2599, longitude: 77.4126, accuracy: 12 } // Bhopal city centre

const [mode, account] = process.argv.slice(2)
const pause = (ms) => new Promise((r) => setTimeout(r, ms))

// ---------------------------------------------------------------- feature checklist
const FEATURES = [
  'Welcome screen and branding', 'Registration (sign-up form)', 'Login screen', 'Onboarding',
  'Interactive 3D globe', 'Zoom into India and states', 'District view (Coimbatore atlas)',
  'Destination search', 'Status and category filters', 'Start Exploration and location consent',
  'Nearby exploration and mystery markers', 'Demo replay (Preview discovery)', 'Demo simulation: discovery and fog clearing',
  'Destination reveal and celebration', 'XP rewards and level progression', 'Discoveries list',
  'Destination details', 'Digital Travel Passport', 'State-wise travel progress',
  'Locked and unlocked achievements', 'Badge rarity filters', 'User profile', 'Profile editing',
  'Privacy controls (public passport toggle)', 'Public passport (signed out)', 'Charted Wrapped',
  'Sharing (profile link / Wrapped)', 'Reset demo simulation',
]
const results = new Map(FEATURES.map((f) => [f, { status: 'UNTESTED', note: '' }]))
const mark = (feature, status, note = '') => {
  const prev = results.get(feature)
  if (prev?.status === 'FAIL' && status === 'PASS') return // a failure elsewhere stays visible
  results.set(feature, { status, note })
}

// ---------------------------------------------------------------- in-page helpers (recorded)
// A soft circle where each tap lands, so viewers can follow the interaction, plus an optional caption.
const OVERLAY = `
  addEventListener('touchstart', (e) => {
    for (const t of e.changedTouches) {
      const d = document.createElement('div')
      d.style.cssText = 'position:fixed;z-index:2147483647;pointer-events:none;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:50%;background:rgba(255,255,255,.35);border:2px solid rgba(255,255,255,.85);transition:transform .45s ease-out,opacity .45s ease-out;left:' + t.clientX + 'px;top:' + t.clientY + 'px'
      document.documentElement.append(d)
      requestAnimationFrame(() => { d.style.transform = 'scale(1.6)'; d.style.opacity = '0' })
      setTimeout(() => d.remove(), 600)
    }
  }, { capture: true, passive: true })
  window.__demoCaption = (text) => {
    let c = document.getElementById('__demo-caption')
    if (!text) { c?.remove(); return }
    if (!c) { c = document.createElement('div'); c.id = '__demo-caption'; document.documentElement.append(c) }
    c.style.cssText = 'position:fixed;z-index:2147483646;left:50%;bottom:calc(96px + env(safe-area-inset-bottom));transform:translateX(-50%);max-width:92vw;padding:8px 14px;border-radius:999px;background:rgba(20,20,24,.88);color:#fff;font:600 13px/1.3 system-ui,sans-serif;text-align:center;pointer-events:none;border:1px solid rgba(255,255,255,.25)'
    c.textContent = text
  }
`

function helpers(page) {
  const h = {
    page,
    async tap(locator, wait = 800) {
      const l = locator.first()
      await l.waitFor({ state: 'visible', timeout: 10_000 })
      await l.scrollIntoViewIfNeeded()
      await pause(250)
      await l.tap()
      await pause(wait)
    },
    async type(locator, text) {
      const l = locator.first()
      await h.tap(l, 300)
      await l.pressSequentially(text, { delay: 95 })
      await pause(900)
    },
    async scroll(px, wait = 1100) {
      await page.evaluate((y) => window.scrollBy({ top: y, behavior: 'smooth' }), px)
      await pause(wait)
    },
    async scrollIn(locator, px, wait = 1100) {
      await locator.first().evaluate((el, y) => el.scrollBy({ top: y, behavior: 'smooth' }), px)
      await pause(wait)
    },
    async top() { await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' })); await pause(300) },
    caption: (text) => page.evaluate((t) => window.__demoCaption?.(t), text).catch(() => {}),
    nav: (label) => h.tap(page.getByRole('navigation').getByRole('link', { name: label, exact: true }), 1600),
    async drag(from, to, steps = 30) {
      await page.mouse.move(from.x, from.y)
      await page.mouse.down()
      await page.mouse.move(to.x, to.y, { steps })
      await page.mouse.up()
      await pause(900)
    },
    visible: (locator, timeout = 1500) => locator.first().isVisible({ timeout }).catch(() => false),
  }
  return h
}

// ---------------------------------------------------------------- sessions
async function session(name, { auth, geolocation } = {}, body) {
  const dir = join(OUT, 'raw')
  mkdirSync(dir, { recursive: true })
  const browser = await chromium.launch({
    headless: !process.env.HEADED,
    // WebGL in headless mode, for the MapLibre globe.
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars'],
  })
  const context = await browser.newContext({
    viewport: VIEW, screen: VIEW, deviceScaleFactor: SCALE, isMobile: true, hasTouch: true,
    locale: 'en-IN', timezoneId: 'Asia/Kolkata', acceptDownloads: true,
    storageState: auth, geolocation,
    permissions: ['clipboard-read', 'clipboard-write', ...(geolocation ? ['geolocation'] : [])],
    recordVideo: { dir, size: { width: VIEW.width * SCALE, height: VIEW.height * SCALE } },
  })
  await context.addInitScript(OVERLAY)
  const page = await context.newPage()
  const t0 = Date.now()
  page.on('console', (m) => { if (m.type() === 'error') log.console.push(`[${name}] ${m.text().slice(0, 300)}`) })
  page.on('pageerror', (e) => log.console.push(`[${name}] pageerror: ${e.message.slice(0, 300)}`))
  page.on('requestfailed', (r) => log.network.push(`[${name}] ${r.failure()?.errorText} ${r.method()} ${r.url().slice(0, 160)}`))
  page.on('response', (r) => { if (r.status() >= 400) log.network.push(`[${name}] HTTP ${r.status()} ${r.request().method()} ${r.url().slice(0, 160)}`) })

  const scenes = []
  const h = helpers(page)
  let start = 0
  // A scene calls h.ready() once its page has loaded, so clips skip the loading screen.
  h.ready = () => { start = (Date.now() - t0) / 1000 }
  h.scene = async (id, title, features, fn, highlight = 0) => {
    start = (Date.now() - t0) / 1000
    console.log(`  ▶ ${id}: ${title}`)
    try {
      await fn()
      for (const f of features) mark(f, 'PASS')
    } catch (e) {
      const msg = String(e?.message ?? e).split('\n')[0].slice(0, 200)
      console.log(`    ✗ ${msg}`)
      for (const f of features) mark(f, 'FAIL', msg)
      await page.screenshot({ path: join(OUT, `fail-${id}.png`) }).catch(() => {})
    }
    await h.caption('')
    scenes.push({ id, title, start, end: (Date.now() - t0) / 1000, highlight })
  }
  console.log(`\n● Session "${name}"`)
  try {
    await body(h)
  } finally {
    const video = page.video()
    await context.close()
    await browser.close()
    const file = join(dir, `${name}.webm`)
    if (video) renameSync(await video.path(), file)
    sessions.push({ name, file, scenes })
  }
}

// ---------------------------------------------------------------- the walkthrough
async function signedOut(h) {
  const { page } = h
  await h.scene('01-welcome', 'Welcome screen and branding', ['Welcome screen and branding'], async () => {
    await page.goto(BASE + '/welcome')
    await page.getByRole('button', { name: /next slide/i }).waitFor({ timeout: 20_000 })
    h.ready()
    await pause(3500)
    for (let i = 0; i < 3; i++) {
      const next = page.getByRole('button', { name: /next slide/i })
      if (!(await h.visible(next))) break
      await h.tap(next, 2600)
    }
    await pause(1500)
  }, 14)

  await h.scene('02-auth', 'Sign-up and login screens', ['Login screen', 'Registration (sign-up form)'], async () => {
    await page.goto(BASE + '/signin')
    await page.getByRole('tab').first().waitFor({ timeout: 20_000 })
    h.ready()
    await pause(2000)
    const create = page.getByRole('tab', { name: /create account/i })
    if (await h.visible(create)) await h.tap(create, 2500)
    else throw new Error('No "Create Account" tab on the sign-in page')
    await h.tap(page.getByRole('tab', { name: /sign in/i }), 1500)
  }, 7)

  await h.scene('03-public-passport', 'Public passport, signed out', ['Public passport (signed out)'], async () => {
    await page.goto(`${BASE}/u/${PUBLIC_HANDLE}`)
    await page.getByText(`@${PUBLIC_HANDLE}`).first().waitFor({ timeout: 20_000 })
    h.ready()
    await pause(2500)
    await h.scroll(500); await h.scroll(600); await h.scroll(600)
    await h.top()
    await pause(800)
  }, 12)
}

async function demoAccount(h) {
  const { page } = h
  const search = page.getByRole('searchbox', { name: /search destinations/i })

  await h.scene('04-globe', 'Interactive 3D globe', ['Interactive 3D globe'], async () => {
    await page.goto(BASE + '/')
    await search.waitFor({ timeout: 30_000 })
    h.ready()
    await pause(6500) // the opening descent from the globe to India
    await h.tap(page.getByRole('button', { name: 'World', exact: true }), 3000)
    const box = await page.locator('canvas.maplibregl-canvas').boundingBox()
    if (!box) throw new Error('The map did not load (check the map key in .env.local)')
    const mid = { x: box.x + box.width / 2, y: box.y + box.height * 0.45 }
    await h.drag(mid, { x: mid.x - 150, y: mid.y + 20 })
    await h.drag(mid, { x: mid.x + 110, y: mid.y - 30 })
    await pause(1200)
  }, 12)

  await h.scene('05-zoom', 'Zoom into India and a state', ['Zoom into India and states'], async () => {
    const filters = page.getByRole('button', { name: /^Filters/ })
    await h.tap(filters, 900)
    await page.getByRole('group', { name: 'Filters' }).locator('select').selectOption({ label: 'Kerala' })
    await pause(700)
    await h.tap(page.getByRole('button', { name: 'Done', exact: true }), 3500)
    await h.tap(filters, 800)
    await page.getByRole('group', { name: 'Filters' }).locator('select').selectOption({ index: 0 }) // All India
    await pause(500)
    await h.tap(page.getByRole('button', { name: 'Done', exact: true }), 3000)
  }, 12)

  await h.scene('06-search', 'Destination search', ['Destination search'], async () => {
    await h.type(search, 'Fort')
    await pause(2200)
    await search.fill('')
    await pause(900)
  }, 7)

  await h.scene('07-filters', 'Status and category filters', ['Status and category filters'], async () => {
    const filters = page.getByRole('button', { name: /^Filters/ })
    await h.tap(filters, 900)
    const panel = page.getByRole('group', { name: 'Filters' })
    await h.tap(panel.getByRole('button', { name: 'Visited', exact: true }), 1000)
    await h.tap(panel.getByRole('button', { name: /heritage/i }), 1000)
    await h.tap(page.getByRole('button', { name: 'Done', exact: true }), 2500)
    await h.tap(page.getByRole('button', { name: /^Filters/ }), 900)
    await h.tap(page.getByRole('group', { name: 'Filters' }).getByRole('button', { name: 'Clear all' }), 700)
    await h.tap(page.getByRole('button', { name: 'Done', exact: true }), 1500)
  }, 9)

  await h.scene('08-district', 'Coimbatore district atlas', ['District view (Coimbatore atlas)'], async () => {
    await h.tap(page.getByRole('button', { name: /Explore Coimbatore district/i }), 4000)
    const sheet = page.getByRole('dialog').filter({ hasText: /Tamil Nadu/ })
    if (await h.visible(sheet, 4000)) {
      await h.scrollIn(sheet.locator('section, .sheet-body, div').first(), 350, 1500)
      await page.keyboard.press('Escape')
    }
    await pause(1200)
  }) // full walkthrough only: left out of the highlight to keep it under 3 minutes

  await h.scene('09-preview', 'Demo replay: Preview discovery', ['Demo replay (Preview discovery)'], async () => {
    // The shared demo account can't explore (the server refuses its discoveries); it replays its
    // latest stamp instead, with no GPS and no rewards.
    await h.tap(page.getByRole('button', { name: 'Preview discovery' }), 1500)
    const replay = page.getByRole('dialog', { name: /demo replay/i })
    await replay.waitFor({ timeout: 10_000 })
    await pause(5500)
    await h.tap(replay.getByRole('button', { name: /^Continue/ }), 1500)
  }, 10)

  await h.scene('10-simulate', 'Demo simulation: walk, discovery, celebration', ['Demo simulation: discovery and fog clearing', 'Destination reveal and celebration', 'XP rewards and level progression'], async () => {
    const sim = page.getByRole('button', { name: 'Simulate Discovery' })
    if (!(await h.visible(sim, 3000))) throw new Error('No "Simulate Discovery" button: run the claude/demo-video-recording branch locally (not deployed yet)')
    await h.tap(sim, 1500)
    await h.tap(page.getByRole('dialog', { name: 'Simulate Discovery' }).getByRole('button', { name: /Kerala coast/ }), 1000)
    const reveal = page.getByRole('dialog', { name: /new discovery unlocked/i })
    await reveal.waitFor({ timeout: 30_000 })
    await pause(7500) // fog clears → name → stamp inks → XP counts up → badge lands
    await h.tap(reveal.getByRole('button', { name: /^Continue/ }), 4500) // the map clears its fog
  }, 30)

  await h.scene('11-discoveries', 'Discoveries and destination details', ['Discoveries list', 'Destination details'], async () => {
    await h.nav('Discoveries')
    await pause(1200)
    await h.scroll(450)
    await h.scroll(500)
    const card = page.getByRole('main').last().locator('[aria-label*=", "]').filter({ has: page.locator('h3, h2, strong') }).first()
    if (await h.visible(card, 2000)) {
      await h.tap(card, 2500)
      await page.keyboard.press('Escape')
      await pause(900)
    }
    await h.top()
  }, 12)

  await h.scene('12-passport', 'Digital Travel Passport and state progress', ['Digital Travel Passport', 'State-wise travel progress'], async () => {
    await h.nav('Passport')
    await pause(1500)
    await h.tap(page.getByRole('button', { name: /State Progress/i }), 1500)
    await h.scroll(450)
    await h.scroll(600)
    await h.scroll(700)
    await h.top()
  }, 14)

  await h.scene('13-achievements', 'Achievements and badge rarity', ['Locked and unlocked achievements', 'Badge rarity filters'], async () => {
    await h.nav('Achievements')
    await pause(1500)
    const chips = page.getByRole('group', { name: /Filter badges by rarity/i })
    for (const r of ['Rare', 'Epic', 'Legendary', 'All']) {
      const chip = chips.getByRole('button', { name: new RegExp(`^${r}`) })
      if (await h.visible(chip)) await h.tap(chip, 1200)
    }
    await h.scroll(500)
    await h.scroll(700)
    await h.top()
  }, 12)

  await h.scene('14-profile', 'Profile, editing and sharing', ['User profile', 'Sharing (profile link / Wrapped)'], async () => {
    await h.nav('Profile')
    await pause(1500)
    await h.scroll(450)
    await h.scroll(500)
    // The demo account is shared with judges: open the editor but don't save, and never make it private.
    await h.top()
    await h.tap(page.getByRole('button', { name: 'Edit profile' }), 2000)
    await page.getByRole('button', { name: /cancel/i }).or(page.getByRole('button', { name: /close/i })).first().tap().catch(() => page.keyboard.press('Escape'))
    await pause(900)
    const share = page.getByRole('button', { name: /Share Explorer Profile/i })
    await h.tap(share, 2200)
  }, 12)

  await h.scene('15-wrapped', 'Charted Wrapped', ['Charted Wrapped'], async () => {
    await h.tap(page.getByRole('region', { name: 'Charted Wrapped' }).getByRole('link'), 2500)
    const next = page.locator('.c4-wrapped-nav-btn').last()
    for (let i = 0; i < 8 && (await next.isEnabled().catch(() => false)); i++) await h.tap(next, 2300)
    await pause(1200)
    const copy = page.locator('.c4-wrapped-link-btn')
    if (await h.visible(copy)) await h.tap(copy, 1800) // share: copies the public passport link
    await h.tap(page.getByRole('link', { name: 'Close Wrapped' }), 1500)
  }, 20)

  await h.scene('16-reset', 'Reset the demo simulation', ['Reset demo simulation'], async () => {
    await h.nav('Explore')
    const reset = page.getByRole('button', { name: 'Reset', exact: true })
    if (!(await h.visible(reset, 3000))) throw new Error('No Reset button (simulation not run)')
    await h.tap(reset, 1500)
  })
}

async function testAccount(h) {
  const { page } = h
  await page.goto(BASE + '/')
  await page.waitForLoadState('networkidle').catch(() => {})
  await pause(2500)
  if (new URL(page.url()).pathname.startsWith('/onboarding')) {
    await h.scene('17-onboarding', 'Onboarding a new explorer', ['Onboarding'], async () => {
      const handle = 'explorer' + Math.floor(Math.random() * 9000 + 1000)
      await h.type(page.getByLabel(/display name/i), 'Winter Explorer')
      await page.getByLabel(/handle/i).first().fill('')
      await h.type(page.getByLabel(/handle/i), handle)
      const state = page.getByLabel(/home state/i)
      if (await h.visible(state)) { await state.selectOption({ label: 'Kerala' }); await pause(700) }
      await h.tap(page.getByRole('button', { name: /continue/i }), 2500)
      for (let i = 0; i < 3 && new URL(page.url()).pathname.startsWith('/onboarding'); i++) {
        await h.tap(page.getByRole('button', { name: /continue|explore/i }).last(), 2500)
      }
      if (new URL(page.url()).pathname.startsWith('/onboarding')) throw new Error('Still on onboarding (handle taken?)')
    }, 18)
  } else {
    mark('Onboarding', 'UNTESTED', 'The test account had already finished onboarding')
  }

  await h.scene('18-explore', 'Start Exploration with an emulated location', ['Start Exploration and location consent', 'Nearby exploration and mystery markers'], async () => {
    await h.nav('Explore')
    await h.caption('Emulated location (Bhopal) · nothing nearby, no discovery possible')
    await h.tap(page.getByRole('button', { name: /^Explore$/ }), 1500)
    const allow = page.getByRole('button', { name: /allow and start/i })
    await allow.waitFor({ timeout: 8000 })
    await pause(2500) // the consent sheet: how location is used
    await h.tap(allow, 7000)
    const live = page.locator('.ex-session-live, .ex-session-note').first()
    await live.waitFor({ timeout: 15_000 })
    await pause(2500)
    await h.tap(page.getByRole('button', { name: /stop exploring/i }), 1500)
  }, 14)

  await h.scene('19-profile-edit', 'Profile editing and privacy (test account)', ['Profile editing', 'Privacy controls (public passport toggle)'], async () => {
    await h.nav('Profile')
    await pause(1200)
    await h.tap(page.getByRole('button', { name: 'Edit profile' }), 1500)
    const bio = page.getByLabel(/bio/i).first()
    await bio.fill('')
    await h.type(bio, 'Chasing every corner of India, one stamp at a time.')
    await h.tap(page.getByRole('button', { name: /^save/i }), 2500)
    const sw = page.getByRole('switch').first()
    await h.tap(sw, 2000)
    await h.tap(sw, 2000) // back to how it was
  }, 14)
}

// ---------------------------------------------------------------- video post-processing
function findFfmpeg() {
  for (const cmd of [process.env.FFMPEG, 'ffmpeg'].filter(Boolean)) {
    if (spawnSync(cmd, ['-version']).status === 0) return cmd
  }
  return null
}
function ff(bin, args) {
  const r = spawnSync(bin, ['-hide_banner', '-loglevel', 'error', '-y', ...args], { stdio: 'inherit' })
  if (r.status !== 0) throw new Error('ffmpeg failed: ' + args.join(' '))
}
const ENC = ['-r', '30', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an']

function cut(bin) {
  const clips = join(OUT, 'clips')
  mkdirSync(clips, { recursive: true })
  const parts = []
  for (const s of sessions) {
    const mp4 = join(OUT, 'raw', `${s.name}.mp4`)
    ff(bin, ['-i', s.file, ...ENC, mp4])
    for (const sc of s.scenes) {
      const clip = join(clips, `${sc.id}.mp4`)
      ff(bin, ['-ss', sc.start.toFixed(2), '-to', sc.end.toFixed(2), '-i', mp4, ...ENC, clip])
      if (sc.highlight) parts.push({ clip, len: Math.min(sc.highlight, sc.end - sc.start) })
    }
  }
  const concat = (files, out) => {
    const list = join(OUT, `${out}.txt`)
    writeFileSync(list, files.map((f) => `file '${resolve(f).replace(/\\/g, '/')}'`).join('\n'))
    ff(bin, ['-f', 'concat', '-safe', '0', '-i', list, ...ENC, join(OUT, `${out}.mp4`)])
  }
  concat(sessions.map((s) => join(OUT, 'raw', `${s.name}.mp4`)), 'charted-full-walkthrough')
  // The highlight: the first N seconds of each key scene, scaled to fit 2:50.
  const total = parts.reduce((a, p) => a + p.len, 0)
  const k = Math.min(1, 170 / total)
  const trimmed = parts.map((p, i) => {
    const out = join(clips, `_hl-${String(i).padStart(2, '0')}.mp4`)
    ff(bin, ['-t', (p.len * k).toFixed(2), '-i', p.clip, ...ENC, out])
    return out
  })
  concat(trimmed, 'charted-demo-highlight')
  return Math.round(total * k)
}

// ---------------------------------------------------------------- main
let OUT = ''
const sessions = []
const log = { console: [], network: [] }

if (mode === 'login') {
  const who = account ?? 'demo'
  mkdirSync(AUTH_DIR, { recursive: true })
  const browser = await chromium.launch({ headless: false })
  const context = await browser.newContext({ viewport: VIEW, deviceScaleFactor: SCALE, isMobile: true, hasTouch: true })
  const page = await context.newPage()
  await page.goto(BASE + '/signin')
  console.log(`\nSign in by hand as your ${who} account in the window that opened.\nThis is NOT recorded. Waiting up to 10 minutes…`)
  await page.waitForURL((u) => !/^\/(signin|welcome)/.test(new URL(u).pathname), { timeout: 600_000 })
  await pause(4000)
  await context.storageState({ path: join(AUTH_DIR, `auth-${who}.json`) })
  console.log(`Saved the ${who} session to ${join(AUTH_DIR, `auth-${who}.json`)} (git-ignored; delete it after recording).`)
  await browser.close()
} else if (mode === 'record') {
  const demoAuth = join(AUTH_DIR, 'auth-demo.json')
  const testAuth = join(AUTH_DIR, 'auth-test.json')
  if (!existsSync(demoAuth)) {
    console.error('Run "node scripts/demo-video/record-demo.mjs login demo" first.')
    process.exit(1)
  }
  OUT = resolve('demo-video-output', new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19))
  mkdirSync(OUT, { recursive: true })
  console.log(`Recording ${BASE} → ${OUT}`)
  // ONLY=1,2 records just those sessions (1 signed out, 2 demo account, 3 test account).
  const only = (n) => !process.env.ONLY || process.env.ONLY.split(',').includes(String(n))
  if (only(1)) await session('1-signed-out', {}, signedOut)
  if (only(2)) await session('2-demo-account', { auth: demoAuth }, demoAccount)
  if (!only(3)) { /* skipped */ } else if (existsSync(testAuth)) await session('3-test-account', { auth: testAuth, geolocation: EMULATED }, testAccount)
  else for (const f of ['Onboarding', 'Profile editing', 'Privacy controls (public passport toggle)', 'Start Exploration and location consent', 'Nearby exploration and mystery markers']) mark(f, 'UNTESTED', 'No test account session (run "login test")')

  let summary = 'ffmpeg not found: the raw .webm recordings are in raw/. Install ffmpeg (or set FFMPEG) and re-run to get MP4s.'
  const bin = findFfmpeg()
  if (bin) {
    try { summary = `MP4s written. Highlight ≈ ${cut(bin)} s.` } catch (e) { summary = String(e.message) }
  }
  const rows = [...results].map(([f, r]) => `| ${f} | ${r.status} | ${r.note.replace(/\|/g, '/')} |`)
  writeFileSync(join(OUT, 'checklist.md'), [
    `# Charted feature checklist`, '', `Recorded against ${BASE} on ${new Date().toISOString()}.`, '',
    '| Feature | Result | Note |', '| --- | --- | --- |', ...rows, '',
    `## Console errors (${log.console.length})`, '', ...log.console.map((l) => `- ${l}`), '',
    `## Failed network requests (${log.network.length})`, '', ...log.network.map((l) => `- ${l}`), '',
  ].join('\n'))
  writeFileSync(join(OUT, 'scenes.json'), JSON.stringify(sessions, null, 2))
  console.log(`\n${summary}`)
  console.log(`Checklist: ${join(OUT, 'checklist.md')}`)
  for (const [f, r] of results) console.log(`  ${r.status.padEnd(9)} ${f}${r.note ? '  · ' + r.note : ''}`)
  console.log(readdirSync(OUT).map((f) => '  ' + f).join('\n'))
} else {
  console.log('Usage: node scripts/demo-video/record-demo.mjs login [demo|test] | record   (see scripts/demo-video/README.md)')
}
