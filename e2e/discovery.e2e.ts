import { expect, test } from '@playwright/test'
import { DESTINATIONS } from '../shared/catalogue/destinations'

// The core loop with emulated GPS, against a real deployed environment (sandbox or demo):
// sign in → Start Exploration → stand at a destination → it's discovered → it's in the passport.
//
//   $env:E2E_BASE_URL = 'https://main.<app-id>.amplifyapp.com'   # or http://localhost:5173 + sandbox
//   $env:E2E_EMAIL = '<test user>'; $env:E2E_PASSWORD = '<password>'
//   npx playwright test e2e/discovery.e2e.ts
//
// The test user must have finished onboarding. Idempotent: if the place was discovered on an
// earlier run, the passport check still passes. E2E_DESTINATION picks the place (default India Gate).
// This drives the real server-side verification; there is no bypass.

const { E2E_BASE_URL, E2E_EMAIL, E2E_PASSWORD } = process.env
const dest = DESTINATIONS.find((d) => d.id === (process.env.E2E_DESTINATION ?? 'india-gate'))!

test.skip(!E2E_BASE_URL || !E2E_EMAIL || !E2E_PASSWORD, 'Set E2E_BASE_URL, E2E_EMAIL and E2E_PASSWORD to run against a backend')

test.use({
  permissions: ['geolocation'],
  geolocation: { latitude: dest.lat, longitude: dest.lng, accuracy: 10 },
})

test(`walking to ${dest.name} discovers it`, async ({ page }) => {
  test.setTimeout(90_000)
  await page.goto('/signin')
  await page.getByLabel(/email/i).first().fill(E2E_EMAIL!)
  await page.getByLabel(/^password/i).first().fill(E2E_PASSWORD!)
  await page.getByRole('button', { name: /^sign in$/i }).click()
  await expect(page).toHaveURL(/\/$/, { timeout: 20_000 })

  await page.getByRole('button', { name: /start exploration/i }).first().click()
  const allow = page.getByRole('button', { name: /allow and start/i })
  if (await allow.isVisible({ timeout: 3_000 }).catch(() => false)) await allow.click()

  // Either the reveal plays now, or the place was already discovered on an earlier run.
  const overlay = page.getByRole('dialog', { name: /new discovery unlocked/i })
  const revealed = await overlay.waitFor({ timeout: 25_000 }).then(() => true, () => false)
  if (revealed) {
    await expect(overlay).toContainText(dest.name)
    await overlay.getByRole('button', { name: /continue/i }).click()
  }

  await page.getByRole('link', { name: /discoveries/i }).first().click()
  await expect(page.getByText(dest.name).first()).toBeVisible()
})
