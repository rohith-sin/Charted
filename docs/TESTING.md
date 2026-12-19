# Testing

| Layer | Command | Needs a backend? | Runs in CI |
|---|---|---|---|
| Unit tests (game rules, redaction, search areas, fog, catalogue loader, local discovery) | `npm test` | No | Every push and PR |
| Everything CI checks: typecheck, lint, unit tests, build, bundle leak check | `npm run check` | No (see below) | Every push and PR |
| End to end, signed out: routing, 404, installable PWA, offline app shell, self-hosted fonts | `npx playwright test e2e/public.e2e.ts` | No | Every push and PR |
| End to end, the discovery loop with emulated GPS | `npx playwright test e2e/discovery.e2e.ts` | Yes | Manual run |
| Backend smoke test (58+ checks: verification, races, rate limits, redaction) | `node scripts/smoke-test.mjs --confirm` | Yes | Manual run |

## Without a backend

`npm run check` and the build import `amplify_outputs.json`, which only exists once you've deployed a sandbox. CI (and you, on a fresh clone) can use the stub instead:

```bash
cp scripts/ci/outputs.stub.json amplify_outputs.json   # git-ignored; delete it before running your sandbox
npx playwright install chromium                         # once
npm run check && npx playwright test e2e/public.e2e.ts
```

The stub points at nothing, so anything that signs in fails. That's expected: the public suite never signs in.

## The discovery loop (emulated GPS)

`e2e/discovery.e2e.ts` signs in as a test user, starts exploring with Playwright's geolocation set to a destination, and checks the place ends up in the passport. It goes through the real server-side verification: there is no bypass.

```powershell
$env:E2E_BASE_URL = 'https://main.<app-id>.amplifyapp.com'   # or http://localhost:5173 with your sandbox running
$env:E2E_EMAIL = '<test user email>'
$env:E2E_PASSWORD = '<its password>'
$env:E2E_DESTINATION = 'india-gate'                            # optional
npx playwright test e2e/discovery.e2e.ts
```

The user must have finished onboarding. The test is idempotent (a place discovered on an earlier run still passes), but every new discovery counts toward the 15-a-day cap.

The same command also checks **Preview discovery** when `E2E_DEMO_EMAIL` and `E2E_DEMO_PASSWORD` are set for the seeded demo account. The replay test checks that location stays unused and profile editing stays unavailable. The two tests skip independently when their credentials are absent.

## CI (`.github/workflows/ci.yml`)

- **check** runs on every push to `main` and every pull request. It needs no secrets.
- **e2e-backend** and **smoke** run only from *Actions → CI → Run workflow* with **backend** ticked. They never deploy anything. Repository secrets they need:

| Secret | Used by | What |
|---|---|---|
| `E2E_BASE_URL`, `E2E_EMAIL`, `E2E_PASSWORD` | e2e-backend | The deployed app and a test user |
| `AMPLIFY_OUTPUTS_JSON` | smoke | The target environment's `amplify_outputs.json` |
| `AWS_SMOKE_ROLE_ARN` | smoke | An IAM role GitHub can assume with OIDC, allowed to confirm and delete Cognito users and read and delete rows in that environment's tables |

Creating the OIDC role is an AWS change: ask Rohith first.
