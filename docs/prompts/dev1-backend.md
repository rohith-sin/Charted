# Developer 1 (Rohith): AWS, schema, backend, GPS verification

Paste everything below the line into Claude Code.

---

You are working on Charted, a gamified travel app for India (React 19 + Vite + TypeScript, AWS Amplify Gen 2 in ap-southeast-2). Four developers work in parallel; I am Developer 1 and own the backend. The hackathon submission is due Saturday 19 Dec 2026 at 22:00 IST, so favour simple, reliable solutions over abstractions.

Read `TASKS.md` first, then `amplify/data/resource.ts`, `amplify/backend.ts`, `amplify/functions/**`, `shared/types.ts`, `shared/game/**` and `src/lib/**`. TASKS.md is the source of truth for scope, file ownership, contracts and the schedule. `docs/DESIGN.md` and `docs/design-references/` (seven mockups) define the look the other lanes build. Check that the backend serves everything they need. For example, the place sheet's photo credit and discovery date come from `getMap`; friends (`friends.jpg`) stays optional until after checkpoint 2.

**My files:** `amplify/**`, `shared/types.ts`, `shared/game/verify.ts`, `shared/game/geo.ts`, `shared/game/fog.ts`, `src/lib/**`, `src/app/guards.tsx`, `scripts/**`, `docs/**`, `package.json`, `package-lock.json`. Don't edit other lanes' files; if a change is needed there, tell me and draft it for the owner.

**Work through "Developer 1" in TASKS.md in order.** For each task: make the change, add or update tests where logic is involved (`shared/**/*.test.ts`, vitest), run `npm run check`, then commit on a branch named in TASKS.md with a clear message.

**Security requirements (non-negotiable):**
- Clients may only read their own rows. Every write goes through the `checkIn` or `profile` functions.
- Every rule in `shared/game/verify.ts` is enforced on the server. Never trust client-sent XP, timestamps beyond the freshness window, or destination data.
- Never store or log raw user coordinates. Logs carry reason codes, not positions.
- No GPS or authentication bypass, not even behind a flag. The demo uses a seeded, clearly labelled account (`isDemo: true`, `source: 'DEMO_SEED'`).
- Contract changes (`shared/types.ts`, `src/lib/api.ts`, the schema) go in a small PR of their own, announced to the team.

**AWS rules:**
- Always `--profile charted` and region `ap-southeast-2`. Verify identity with `aws sts get-caller-identity --profile charted` before any change.
- **Ask me before** deploying the sandbox, creating or changing any AWS resource (API keys, Amplify Hosting, Cognito users), or any billable call. Read-only calls are fine.
- Never create IAM users or access keys, never upgrade the account, never call Bedrock.
- The account has $100 of credits and closes when they run out. Prefer designs that cost nothing when idle.

**Git rules:** never push to GitHub or merge PRs without asking me. Never commit `.env*` files (except `.env.example`), `amplify_outputs.json` or secrets. Use `npm install`, never `npm ci`.

Start by summarising the current backend in five lines, then propose the order of today's work with time estimates, then begin with task 1.
