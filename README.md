# Charted

**Explore India for real.** Charted is a mystery-based travel game: places across India hide under fog as `?` markers, and the only way to reveal one is to go there. When you arrive, the server verifies your GPS position and the place unlocks by itself: its name, photo, passport stamp, XP and badges.

Built on AWS for **WeMakeDevs AWS Winter Hacks 2026**.

## Try it

| | |
|---|---|
| **Live app** | https://main.d3pw425ybb5a2q.amplifyapp.com (installable on phones: *Add to Home Screen*) |
| **Demo passport**, no sign-in needed | https://main.d3pw425ybb5a2q.amplifyapp.com/u/charted_demo |
| **Demo login** | `charted-demo@example.com`. The password is in our submission form, not in this repo. |

The demo account's 12 stamps are **simulated** and labelled as such on every screen. Everything else is real: there is no GPS or sign-in bypass anywhere in the code.

### Discover a place without travelling

Discovery needs your real position, so to try it from a laptop, emulate one in Chrome:

1. Open the live app and choose **Create Account**. Cognito emails you a verification code; check spam if it doesn't arrive.
   > **If no code arrives:** sign-up emails come from Cognito's built-in sender, which allows only 50 emails a day across all users, so on a busy judging day the limit can run out. Sign in with the demo login above instead to look around every screen. Please don't discover new places with it: the demo account is shared by every judge, so its stamps would change for everyone.
2. Finish onboarding (a handle, a name and your home state).
3. Open DevTools, then **⋮ → More tools → Sensors**. Under *Location*, choose *Other…* and enter latitude `28.6129` and longitude `77.2295` (India Gate, New Delhi). If your Chrome version shows an *Accuracy* field, set it to `10`: Charted rejects a fix coarser than 100 m with "Your GPS signal is too weak".
4. On the map, tap **Start Exploration**, then **Allow and start**. Allow location if the browser asks.
5. Within a few seconds the server verifies the position: the place's `?` flips into a marker and **New Discovery Unlocked** plays. The stamp, XP and any badges appear in Discoveries, Achievements and Profile, and stay there on any device you sign in from.

The same verification runs for everyone, so the server's rules apply: the position must be recent and reasonably accurate, travel between stamps must be physically possible, and each account gets at most 15 stamps a day.

## Screenshots

| Welcome | Profile | Charted Wrapped |
|---|---|---|
| <img src="docs/screenshots/welcome.png" alt="Welcome screen: a fogged map with question-mark markers and the line The world is yours to unlock" width="260"> | <img src="docs/screenshots/profile.png" alt="Profile of the demo account: level 10, 12 places, 12 states, 7 badges and the Wrapped card" width="260"> | <img src="docs/screenshots/wrapped.png" alt="First Charted Wrapped card: 12 destinations, 12 states, level 10 Voyager, 5,450 XP" width="260"> |

<img src="docs/screenshots/public-profile.png" alt="Public passport of the demo account on a desktop browser, with the demo banner, stats, states explored and stamps" width="720">

## Features

- **Mystery map:** an Amazon Location base map of India with India's political view, fog of war and `?` markers. Undiscovered places reveal nothing: no name, photo, rarity or exact position.
- **Automatic, server-verified discovery:** start an exploration session and walk into a place's zone. There is no check-in button.
- **Reveal:** the fog clears in a 3 km circle, the marker flips and a celebration shows the photo, rarity, stamp and XP.
- **Passport:** stamps by state, progress across all 36 states and union territories, and filters for what's still undiscovered.
- **Achievements:** 13 badges in five rarities, with progress, some of them secret until unlocked.
- **XP and levels**, with explorer titles.
- **Public profiles** at `/u/<handle>`, which work signed out. Profiles can be made private.
- **Charted Wrapped:** a yearly recap, shareable as an image or a link.
- **Installable PWA:** works offline with the last synced passport.

## How it works

```mermaid
flowchart LR
  phone["Phone or browser<br/>React PWA"]
  hosting["Amplify Hosting<br/>HTTPS, CDN"]
  cognito["Amazon Cognito<br/>sign-up, sign-in, guest access"]
  appsync["AWS AppSync<br/>GraphQL API"]
  checkin["Lambda: check-in<br/>getMap, discover"]
  profile["Lambda: profile<br/>saveProfile, getPublicProfile"]
  ddb[("Amazon DynamoDB<br/>profiles, visits, badges,<br/>handles, catalogue")]
  location["Amazon Location Service<br/>map tiles, API key"]
  phone --> hosting
  phone --> cognito
  phone --> appsync
  phone --> location
  appsync --> checkin
  appsync --> profile
  checkin --> ddb
  profile --> ddb
```

- **The server decides.** The app sends only a position, its accuracy and a timestamp. The check-in function checks it against the hidden catalogue, the user's last stamp and rate limits, then writes the stamp and awards XP and badges in one transaction. Clients can't write any data model directly.
- **Mysteries stay mysterious.** The destination catalogue and badge rules never ship to the app. `getMap` returns each undiscovered place as an opaque id and a search area at least 1.5 km wide, centred at a secret offset, never its real position. The build fails if any destination name reaches the bundle.
- **Positions are never stored.** A position is used for one check and then discarded. A stamp records the place, not where you stood.
- **Infrastructure as code.** The whole backend is defined in TypeScript with AWS Amplify Gen 2 (`amplify/`). Every push to `main` builds, tests and deploys it with Amplify Hosting.

## Tech stack

| Layer | Choice |
|-------|--------|
| Frontend | React 19, Vite and TypeScript; MapLibre GL; an installable, mobile-first PWA |
| Auth | Amazon Cognito (email sign-up, plus guest access for public profiles) |
| API and data | AWS AppSync (GraphQL), Amazon DynamoDB, and two AWS Lambda functions (`check-in`, `profile`) |
| Maps | Amazon Location Service maps, through a referer-restricted API key |
| Infrastructure and hosting | AWS Amplify Gen 2 (CDK), Amplify Hosting, CloudWatch Logs |
| Testing | Vitest, Playwright, a backend smoke test, GitHub Actions |
| Region | `ap-southeast-2` (Sydney), the only Region our account allows ([why](docs/SETUP.md#region)) |

## Project layout

```
amplify/     backend definition (auth, data, functions)
src/         React frontend
public/      static assets
shared/      types, game rules and the server-only destination catalogue
scripts/     dev tooling (environment check, smoke test, demo seed, log retention)
docs/        setup, design, hosting, testing, screenshots and per-developer prompts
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
