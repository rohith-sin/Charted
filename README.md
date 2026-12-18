# Charted

An AWS-powered, mystery-based travel exploration game for India.
- **Explore:** the map starts under a grey fog with `?` markers hiding real destinations. Start an exploration session and walk into a place's radius: the server verifies your GPS position and the place is **discovered automatically**. There's no check-in button.
- **The reveal:** the fog clears, the `?` flips into the real landmark, and its name, photo, passport stamp, XP and badges unlock.
- **Progress:** collect stamps across states, level up, and share your yearly **Charted Wrapped**.

Built for **WeMakeDevs AWS Winter Hacks 2026**.

## Tech stack

| Layer | Choice |
|-------|--------|
| Frontend | React 19 + Vite + TypeScript (installable PWA, mobile first) |
| Backend / infra | AWS Amplify Gen 2 (`amplify/`): Cognito auth, AppSync + DynamoDB data, S3 storage, Lambda functions |
| Language | TypeScript everywhere |
| Maps & geofences | Amazon Location Service |
| Hosting | Amplify Hosting |
| Region | `ap-southeast-2` (Sydney), the only Region our account allows ([why](docs/SETUP.md#region)) |

## Project layout

```
amplify/     backend definition (auth, data, storage, functions)
src/         React frontend
public/      static assets
shared/      types, game rules and the server-only destination catalogue
scripts/     dev tooling (environment check, smoke test, demo seed, log retention)
docs/        setup, design, hosting and per-developer prompts
```

## Getting started

1. Read [docs/SETUP.md](docs/SETUP.md). It covers the tools you need and how to set up your AWS profile.
2. Run the environment check:

   ```bash
   ./scripts/check-env.sh
   ```

3. Install dependencies and start the app:

   ```bash
   npm install
   npm run sandbox -- --identifier <yourname>   # terminal 1: your personal backend
   npm run dev                                  # terminal 2: frontend at http://localhost:5173
   ```

| Script | What it does |
|--------|--------------|
| `npm run dev` | Vite dev server |
| `npm run build` | Type-check and production build |
| `npm run typecheck` | Type-check the frontend and `amplify/` |
| `npm run lint` | oxlint |
| `npm run sandbox` | Deploy your personal backend sandbox (pass `-- --identifier <yourname>`) |
| `npm run sandbox:delete` | Delete your sandbox (do this at the end of each day) |
| `npm run check` | Typecheck, lint, unit tests, build and the bundle leak check (what CI runs) |
| `npm run test:e2e` | Playwright end-to-end tests ([docs/TESTING.md](docs/TESTING.md)) |
| `npm run sync:catalogue -- --env <name>` | Validate and sync `shared/` destinations and badges into an environment's Catalogue table (dry run; add `--confirm`) |
| `npm run icons` | Regenerate the app icons in `public/icons/` |

## Meet the team

Four developers, four days, and one shared AWS account with $100 in credits.

| | Developer | Responsibilities |
|---|---|---|
| 1 | **Rohith Singothu**, team lead ([@rohith-sin](https://github.com/rohith-sin)) | AWS infrastructure and deployment, backend architecture and database, authentication and authorization, GPS discovery verification, security and integration testing |
| 2 | **Sachin** | Frontend development and UI/UX, shared design system and components, application layout and navigation, authentication and onboarding screens, GPS consent and tracking controls, discovery celebration animations |
| 3 | **Jeevan** ([@jeevant08](https://github.com/jeevant08)) | Interactive MapLibre map, Amazon Location integration, mystery question-mark markers, Fog of War and colour reveal effects, live GPS visualization, destination catalogue and photographs, destination details |
| 4 | **Devesh** ([@DEVOZZE](https://github.com/DEVOZZE)) | Digital travel passport, collectible destination stamps, achievements and badges, XP and level visualization, explorer profiles, state-wise exploration statistics, Charted Wrapped, friends and comparisons (if time permits) |

## Documentation

| Document | What it covers |
|---|---|
| [TASKS.md](TASKS.md) | Scope, schedule, file ownership, contracts and each developer's tasks (the source of truth) |
| [docs/SETUP.md](docs/SETUP.md) | Tools, the shared AWS account, the `charted` profile, sandboxes and cost guardrails |
| [docs/DESIGN.md](docs/DESIGN.md) | The vintage-atlas design system, with [seven reference mockups](docs/design-references/) |
| [docs/HOSTING.md](docs/HOSTING.md) | Amplify Hosting for `main`: build, environment variables, setup, errors and costs |
| [docs/TESTING.md](docs/TESTING.md) | Unit tests, CI, Playwright end-to-end tests and the backend smoke test |
| [docs/prompts/](docs/prompts/README.md) | Claude Code prompts: [Rohith](docs/prompts/rohith-backend.md), [Sachin](docs/prompts/sachin-design.md), [Jeevan](docs/prompts/jeevan-maps.md), [Devesh](docs/prompts/devesh-progression.md) |
