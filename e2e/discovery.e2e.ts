import { expect, test, type Page } from '@playwright/test'
import { DESTINATIONS } from '../shared/catalogue/destinations'

// The core loop with emulated GPS, against a real deployed environment (sandbox or demo):
// sign in → Explore → stand at a destination → it's discovered → it's in the passport.
//
//   $env:E2E_BASE_URL = 'https://main.<app-id>.amplifyapp.com'   # or http://localhost:5173 + sandbox
//   $env:E2E_EMAIL = '<test user>'; $env:E2E_PASSWORD = '<password>'
//   npx playwright test e2e/discovery.e2e.ts
//
// The test user must have finished onboarding. Idempotent: if the place was discovered on an
// earlier run, the passport check still passes. E2E_DESTINATION picks the place (default India Gate).
// This drives the real server-side verification; there is no bypass.

const { E2E_BASE_URL, E2E_EMAIL, E2E_PASSWORD, E2E_DEMO_EMAIL, E2E_DEMO_PASSWORD } = process.env
const dest = DESTINATIONS.find((d) => d.id === (process.env.E2E_DESTINATION ?? 'india-gate'))!

test.use({
  permissions: ['geolocation'],
  geolocation: { latitude: dest.lat, longitude: dest.lng, accuracy: 10 },
})

async function signIn(page: Page, email: string, password: string) {
  await page.goto('/signin')
  await page.getByLabel(/email/i).first().fill(email)
  await page.getByLabel(/^password/i).first().fill(password)
  await page.getByRole('button', { name: /^sign in$/i }).click()
  await expect(page).toHaveURL(/\/$/, { timeout: 20_000 })
}

test(`walking to ${dest.name} discovers it`, async ({ page }) => {
  test.skip(!E2E_BASE_URL || !E2E_EMAIL || !E2E_PASSWORD, 'Set E2E_BASE_URL, E2E_EMAIL and E2E_PASSWORD')
  test.setTimeout(90_000)
  await signIn(page, E2E_EMAIL!, E2E_PASSWORD!)
  await page.getByRole('button', { name: /^Explore$/i }).first().click()
  const allow = page.getByRole('button', { name: /allow and start/i })
  // Each Playwright test starts with a fresh browser context.
  await allow.click()

  // Either the reveal plays now, or the place was already discovered on an earlier run.
  const overlay = page.getByRole('dialog', { name: /new discovery unlocked/i })
  const revealed = await overlay.waitFor({ timeout: 25_000 }).then(() => true, () => false)
  if (revealed) {
    await expect(overlay).toContainText(dest.name)
    await overlay.getByRole('button', { name: /continue/i }).click()
  }

  await page.getByRole('link', { name: /discoveries/i }).first().click()
  await expect(page.getByRole('button', { name: `${dest.name}, ${dest.locality}` }).first()).toBeVisible()
  await page.getByRole('link', { name: /passport/i }).first().click()
  await expect(page.getByRole('button', { name: `${dest.name}, ` }).first()).toBeVisible()
  await page.getByRole('link', { name: /achievements/i }).first().click()
  const firstBadge = page.getByRole('region', { name: 'Badges', exact: true })
    .getByRole('article').filter({ hasText: 'First Steps' })
  await expect(firstBadge).toHaveClass(/is-unlocked/)
  await page.getByRole('link', { name: /^Explore$/i }).first().click()
  await page.getByRole('button', { name: /Stop exploring/i }).first().click()
})

test('the shared demo replays a stamp without location access or profile edits', async ({ page }) => {
  test.skip(!E2E_BASE_URL || !E2E_DEMO_EMAIL || !E2E_DEMO_PASSWORD, 'Set the demo login to test replay')
  await page.addInitScript(() => {
    const unexpected = () => { document.documentElement.dataset.gpsRequested = 'yes'; return 0 }
    navigator.geolocation.watchPosition = unexpected
    navigator.geolocation.getCurrentPosition = unexpected
  })
  await signIn(page, E2E_DEMO_EMAIL!, E2E_DEMO_PASSWORD!)
  await page.getByRole('button', { name: 'Preview discovery' }).first().click()
  const replay = page.getByRole('dialog', { name: /Demo replay/i })
  await expect(replay).toBeVisible()
  await replay.getByRole('button', { name: /view in passport/i }).click()
  await expect(page.getByRole('heading', { name: 'Travel Passport' })).toBeVisible()
  await page.getByRole('link', { name: 'Profile', exact: true }).click()
  await expect(page.getByRole('link', { name: /View Recap/i })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Edit profile' })).toHaveCount(0)
  await expect(page.getByRole('switch', { name: /passport visibility/i })).toHaveCount(0)
  await expect(page.locator('html')).not.toHaveAttribute('data-gps-requested', 'yes')
})
