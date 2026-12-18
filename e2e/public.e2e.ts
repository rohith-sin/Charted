import { expect, test } from '@playwright/test'

// Signed-out app shell: works against a build with stub Amplify outputs (no backend calls).

test('a signed-out visitor lands on the Earth, and Explore leads to sign in', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveURL(/\/welcome$/)
  // The landing screen is only the Earth (one canvas), space and the Explore button.
  await expect(page.locator('canvas.earth-canvas')).toBeVisible()
  await expect(page.locator('main.landing')).toHaveCSS('background-color', 'rgb(0, 0, 0)')
  await expect(page.getByRole('button')).toHaveCount(1)
  await expect(page.getByRole('link')).toHaveCount(0)
  await page.getByRole('button', { name: 'Explore' }).click()
  await expect(page).toHaveURL(/\/signin$/)
  await expect(page.getByText(/welcome back, explorer/i)).toBeVisible()
})

test('unknown routes show the 404 screen', async ({ page }) => {
  await page.goto('/no/such/page')
  await expect(page.getByRole('heading', { name: /off the map/i })).toBeVisible()
})

test('the app is installable: manifest with 192 and 512 px icons', async ({ page, request }) => {
  await page.goto('/welcome')
  const href = await page.locator('link[rel="manifest"]').getAttribute('href')
  expect(href).toBe('/manifest.webmanifest')
  const manifest = await (await request.get(href!)).json()
  expect(manifest).toMatchObject({ name: 'Charted', display: 'standalone', start_url: '/' })
  const sizes = manifest.icons.map((i: { sizes: string }) => i.sizes)
  expect(sizes).toEqual(expect.arrayContaining(['192x192', '512x512']))
  for (const icon of manifest.icons) expect((await request.get(icon.src)).ok(), icon.src).toBe(true)
})

test('the service worker installs and serves the app shell offline', async ({ page, context }) => {
  await page.goto('/welcome')
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  // Reload once so the page is controlled, then go offline.
  await page.reload()
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)
  await context.setOffline(true)
  await page.goto('/welcome')
  await expect(page.locator('#root')).not.toBeEmpty()
  await context.setOffline(false)
})

test('fonts are self-hosted (no third-party font requests)', async ({ page }) => {
  const external: string[] = []
  page.on('request', (r) => {
    if (/fonts\.(googleapis|gstatic)\.com/.test(r.url())) external.push(r.url())
  })
  await page.goto('/welcome')
  await page.waitForLoadState('networkidle')
  expect(external).toEqual([])
})
