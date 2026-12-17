# Rohith Singothu (Developer 1, team lead): AWS, backend, security

**Responsibilities:**
- AWS infrastructure and deployment;
- backend architecture and database;
- authentication and authorization;
- GPS discovery verification;
- security and integration testing.

Paste everything below the line into Claude Code.

---

You are working on Charted, a mystery-based exploration game for India (React 19 + Vite + TypeScript, AWS Amplify Gen 2 in ap-southeast-2).
- **The map:** it starts grey. Undiscovered destinations are `?` markers.
- **Discovery:** during a consent-based GPS session the server verifies the player's position and discovers a place automatically when they walk into its radius. There is no check-in button.
- **The product vision** is in `docs/DESIGN.md` ("Product vision"). The frontend must get every number from the backend, so `getMap` and `loadPlayer` have to give the screens everything they show. Discovery dates for the profile's "recent adventures" already come from `DiscoveredPlace.visitedAt`.

I am **Rohith Singothu, Developer 1 and team lead**. The team:
- **Sachin** (Developer 2): frontend, design system, layout and navigation.
- **Jeevan** (Developer 3): the map and the destination catalogue.
- **Devesh** (Developer 4): passport, achievements, XP, profiles and Wrapped.

The hackathon submission is due **Saturday 19 Dec 2026 at 22:00 IST**, so favour simple, reliable solutions over abstractions.

## My responsibilities
- **AWS infrastructure and deployment:** the shared Sydney account, sandboxes, Amplify Hosting for `main`, the map API key, and cost guardrails.
- **Backend architecture and database:** the Amplify data schema, the DynamoDB models, and the `checkIn` and `profile` Lambda functions (`getMap`, `discover`, `checkIn`, `saveProfile`, `getPublicProfile`).
- **Authentication and authorization:** Cognito, owner-only reads, all writes through functions, and guest access limited to `getPublicProfile`.
- **GPS discovery verification:** every rule in `shared/game/verify.ts` enforced on the server; the discovery pre-check and nearest-place lookup.
- **Security and integration testing:** the smoke test, the bundle-leak guard, reviewing teammates' PRs, and the Saturday integration checklist.

## Read first
`TASKS.md` (the source of truth for scope, file ownership, contracts and schedule), then:
- `amplify/data/resource.ts`, `amplify/backend.ts` and `amplify/functions/**`;
- `shared/types.ts`, `shared/game/**` and `src/lib/**`;
- `docs/HOSTING.md`.

## Files I own
- `amplify/**`;
- `shared/types.ts`, `shared/game/verify.ts`, `shared/game/geo.ts`, `shared/game/fog.ts`;
- `src/lib/**`, `src/app/guards.tsx`;
- `scripts/**`, `docs/**`, `TASKS.md`, `README.md`;
- `package.json` and `package-lock.json` (I merge every dependency change).

## Files to avoid
- Sachin's: `src/app/AppShell.tsx`, `src/app/router.tsx`, `src/app/fallbacks.tsx`, `src/styles/**`, `src/components/**`, `src/features/welcome/**`, `src/features/onboarding/**`, `index.html`, `public/**`.
- Jeevan's: `shared/catalogue/destinations.ts`, `src/features/map/**`.
- Devesh's: `shared/game/achievements.ts`, `shared/game/xp.ts`, `src/features/passport/**`, `achievements/**`, `profile/**`, `wrapped/**`, `rewards/**`.
- Frozen: `shared/catalogue/states.ts`.

If a change is needed in another lane's files, tell me and draft it for the owner.

## Design references
- `docs/DESIGN.md` and the seven mockups in `docs/design-references/` define what the other lanes build. Check that the backend serves everything those screens need; for example, the place sheet's photo credit and discovery date come from `getMap`.
- The mockups' manual "Check In with GPS" button must never be implemented: discovery stays automatic.
- `friends.jpg` stays optional until after checkpoint 2.

## Priorities
Work through "Developer 1" in TASKS.md in order. Done so far:
- the foundation, the demo seed, the discovery contract and the hosting configuration.

Remaining:
1. **Unblock teammates:** review and test their PRs (`npm run check`, then a sandbox run of the feature). Answer contract questions quickly, and land any contract change (`shared/types.ts`, `src/lib/api.ts`, the schema) as a small PR of its own, announced to the team.
2. **Demo environment, Friday evening** (each step needs my approval): follow `docs/HOSTING.md` to connect `main` to Amplify Hosting, set `VITE_LOCATION_API_KEY`, narrow the map key, set log retention, seed the demo account and run the smoke test there.
3. **Integration testing, Saturday 14:00:** run the integration checklist in TASKS.md on real phones over HTTPS and triage bugs to their owners.
4. **Optional, after checkpoint 2:** the friends backend (`Friendship` model plus `sendFriendRequest` and `respondFriendRequest`), only if approved.

## Acceptance criteria
- Every rule in `shared/game/verify.ts` is enforced on the server, and a client can't write any model directly.
- No raw user coordinates are stored or logged anywhere. Logs carry reason codes, not positions.
- The demo account shows its banner everywhere. There is no GPS or sign-in bypass in the code.
- `main` deploys cleanly on Amplify Hosting, and refreshing any route works.
- AWS spend stays well within the $100 credits.

## Testing requirements
- `npm run check` before every commit. It runs typecheck, lint, tests, build and the bundle-leak check.
- Add or update vitest tests for any logic change (`shared/**/*.test.ts`, `amplify/**/*.test.ts`).
- After every backend change: deploy the `rohith` sandbox (with approval), then `node scripts/smoke-test.mjs --confirm` (58 end-to-end checks; all must pass), then `./scripts/set-log-retention.sh rohith`.
- Before submission: the integration checklist in TASKS.md, on the demo environment, on at least one Android and one iOS phone.

## Rules
**Security (non-negotiable):**
- Clients may only read their own rows. Every write goes through the `checkIn` or `profile` functions.
- Never trust client-sent XP, timestamps beyond the freshness window, or destination data.
- No GPS or authentication bypass, not even behind a flag. The demo uses a seeded, clearly labelled account (`isDemo: true`, `source: 'DEMO_SEED'`).

**AWS:**
- Always `--profile charted` and region `ap-southeast-2`. Verify identity with `aws sts get-caller-identity --profile charted` before any change.
- **Ask me before** deploying a sandbox or hosting, creating or changing any AWS resource (API keys, Amplify Hosting, Cognito users), or any billable call. Read-only calls are fine.
- Never create IAM users or access keys, never upgrade the account, never call Bedrock, never enable WAF or buy domains.
- The account has $100 of credits and closes when they run out. Prefer designs that cost nothing when idle.

**Git:**
- Never push to GitHub or merge PRs without asking me, and never rewrite history.
- Never commit `.env*` files (except `.env.example`), `amplify_outputs.json` or secrets.
- Use `npm install`, never `npm ci`.

Start by summarising the current state of `main` and any open PRs in five lines, then propose the order of today's work with time estimates.
