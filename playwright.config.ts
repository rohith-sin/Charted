import { defineConfig, devices } from '@playwright/test'

// End-to-end tests (T4). Two suites in e2e/:
// - public.e2e.ts: signed-out app, PWA and routing. Runs against `vite preview` of a build made
//   with the stub amplify_outputs.json (CI), so it needs no AWS backend.
// - discovery.e2e.ts: the real loop with emulated GPS against a deployed environment. Runs only
//   when E2E_BASE_URL, E2E_EMAIL and E2E_PASSWORD are set (see docs/TESTING.md).
const external = process.env.E2E_BASE_URL

export default defineConfig({
  testDir: 'e2e',
  testMatch: /.*\.e2e\.ts$/,
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: external ?? 'http://localhost:4173',
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'phone', use: { ...devices['Pixel 7'] } }],
  webServer: external
    ? undefined
    : {
        command: 'npm run preview -- --port 4173 --strictPort',
        url: 'http://localhost:4173',
        reuseExistingServer: !process.env.CI,
      },
})
