# Charted

**The world is yours to unlock.**

Charted is a travel game across India. Pick a place on the globe, explore on foot and collect a passport stamp when you arrive. You can plan a trip around a named attraction or follow a search circle to find a place whose identity is still hidden.

[Open Charted](https://main.d3pw425ybb5a2q.amplifyapp.com) &middot; [View the demo passport without signing in](https://main.d3pw425ybb5a2q.amplifyapp.com/u/charted_demo) &middot; [Run locally](#getting-started)
<!-- Demo video: add " &middot; [Watch the demo](https://youtu.be/...)" to the line above once it's uploaded. -->

Built on AWS for **WeMakeDevs AWS Winter Hacks 2026**.

## What can you see before a visit?

| On the map | What you know | How to explore |
|---|---|---|
| **Listed attraction** | Name, category, location and visit radius | Search for it, open the place sheet and choose **Directions** to plan your route. |
| **Search area** | State and an approximate circle | Explore inside the circle. Its centre is deliberately offset from the destination. Entering the circle alone won't earn a stamp. |
| **Discovered place** | Name, location, story, rarity, visit date, XP and a photo where available | Revisit the place from the map, discovery history or passport. |

For example, you can find **Marudhamalai Temple** on the map before travelling to Coimbatore. Opening its directions doesn't count as a visit. For a hidden place, the app can tell you how far you are from the edge of the search area, but the exact location and name stay hidden until discovery.

## Make your first discovery

1. Open the app on your phone. Choose **Get started**, verify your email and set up your passport, or **Log in** to an existing account.
2. On **Explore**, search by destination, town or state. Use **Filters** to narrow the list, or open the places panel to browse nearby stops.
3. Tap **Explore**. On first use, choose **Allow and start** and grant browser location access. Keep Charted open while you walk.
4. When you get close enough, the server checks your location. A verified visit automatically adds a stamp, awards XP and unlocks any badges you earned. There's no manual check-in.
5. Watch the reveal or skip to the reward. Open **Passport** to see the stamp, or continue exploring. Tap **Stop exploring** when you're done.

### Read the map

The percentage depends on what you're looking at. Discovering two places in the same district can earn two stamps while adding only one district to your state total.

| View | What counts |
|---|---|
| India or a selected state | Destinations discovered out of the destinations in that scope |
| State shading | Districts visited out of the districts covered by the state layer |
| District shading | Tracked attractions visited out of the attractions in that district |

The [district pilot](docs/DISTRICT-ATLAS.md) covers **six listed attractions in Coimbatore, Tamil Nadu**. Open Coimbatore to see visited and remaining attractions, their visit radii and directions. District milestones unlock at 20%, 50% and 100%. Areas without tracked attractions have no completion score. Regional milestones cover the tracked catalogue only.

### Your travel record

- **Discoveries** shows your latest visit and a searchable history with category filters.
- **Passport** groups collectible stamps by state and union territory. Tap a stamp to revisit its story.
- **Achievements** shows unlocked patches, rarity filters and progress towards the next badge. Secret badge requirements stay hidden until earned.
- **Profile** shows your level, XP and travel stats. Choose whether to publish a read-only passport at `/u/<handle>`.
- **Charted Wrapped** groups stamps, stamp XP and badges by calendar year in India. Pick a year with visits and share or download the summary card.

## Try the demo

The [public demo passport](https://main.d3pw425ybb5a2q.amplifyapp.com/u/charted_demo) works without an account. Judges can also log in as `charted-demo@example.com` with the password in the submission form. Its 12 stamps are simulated. This shared account is read-only.

1. On **Explore**, choose **Preview discovery**. This replays the latest simulated stamp without requesting GPS, awarding XP or changing the passport.
2. Select **View in passport**. Open a collected stamp, then search for a named attraction. An unlisted search area keeps its destination and directions hidden.
3. Open **Achievements** to see badges. Go to **Profile → Charted Wrapped**, move to the last slide and select **Share Summary Card**. The image is marked as a demo.

### Demo Simulation Mode

Signed in as the demo account, tap **Simulate Discovery** on Explore to see the full discovery experience without travelling:

1. Pick one of three fictional places, described only by a hint so the reveal isn't spoiled.
2. A simulated position walks about 850 m to the place while the distance counts down.
3. The real celebration plays: the fog clears, the place is revealed, the stamp is inked, XP counts up and a badge unlocks. Passport, Achievements and the map update.
4. Tap **Reset** to put the account back exactly as it was.

Every step is labelled **Demo Mode — Simulated Discovery**. It runs only for the demo account and only on your device: the mock places are fictional and far from every real destination, nothing is sent to the server or saved, and real GPS verification is unchanged. Other accounts never see or download it.

### Test a discovery from a laptop

Use **your own test account**. Chrome's location override changes the position reported by the browser. The usual server checks still run, and a successful test saves a real stamp to that account.

1. Open Charted in Chrome and search for **Marudhamalai Temple** on Explore.
2. In DevTools, open **More tools > Sensors**. Under **Location**, choose **Other** and enter latitude `11.04655` and longitude `76.85174`. If an accuracy field is available, use `10` metres.
3. Start exploration and allow location access. Check that the new stamp appears in **Passport** and that the Coimbatore count changes.
4. Stop exploration and restore **No override** in Sensors.

If nothing unlocks, check that the account hasn't already collected the stamp. A stale or inaccurate location, an implausibly fast trip from a previous stamp or the daily limit of 15 stamps can also prevent a discovery.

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

- **Map data.** [getMap](amplify/functions/check-in/game-map.ts) returns labelled locations for [public atlas sites](shared/catalogue/atlas.ts). Unlisted places receive opaque IDs and offset search circles with a minimum radius of 1.5 km. The [bundle check](scripts/check-bundle.ts) scans production assets for unlisted catalogue details, secret badge descriptions and development-only visit controls.
- **Verification.** The [exploration session](src/lib/exploration.tsx) checks proximity on the device. It sends a candidate position, accuracy and timestamp to the server. The [discovery handler](amplify/functions/check-in/handler.ts) validates the visit and records the stamp and rewards together.
- **Privacy.** Live positions stay in memory. A saved visit identifies the destination and visit time. Charted does not save a GPS trail.
- **Connectivity.** Install Charted from a supported browser for quick access. Previously synced progress can be available offline. New discoveries require a server connection.

## Tech stack

| Layer | Choice |
|-------|--------|
| Frontend | React 19, Vite and TypeScript; MapLibre GL; an installable, mobile-first PWA |
| Auth | Amazon Cognito (email sign-up, plus guest access for public profiles) |
| API and data | AWS AppSync (GraphQL), Amazon DynamoDB, and two AWS Lambda functions (`check-in`, `profile`) |
| Maps | Amazon Location Service maps, through a referer-restricted API key |
| Infrastructure and hosting | AWS Amplify Gen 2 (CDK), Amplify Hosting, CloudWatch Logs |
| AWS open source | Amplify Gen 2 (`@aws-amplify/backend`, `ampx`), AWS CDK, Amplify JS (`aws-amplify`), Amplify UI React (`@aws-amplify/ui-react`), AWS SDK for JavaScript v3 |
| Testing | Vitest, Playwright, a backend smoke test, GitHub Actions |
| Region | `ap-southeast-2` (Sydney), the only Region our account allows ([why](docs/SETUP.md#region)) |

## Project layout

```
amplify/     backend definition (auth, data, functions)
src/         React frontend
public/      static assets
shared/      types, game rules and public atlas data and the server-side catalogue
scripts/     dev tooling (environment check, smoke test, demo seed, log retention, demo video recorder)
docs/        setup, design, hosting, testing, screenshots and per-developer prompts
```

## Getting started

Use Node.js 22 and the AWS CLI. Follow [the setup guide](docs/SETUP.md) to configure the team's `charted` profile in `ap-southeast-2`. Run the shell scripts in Bash or Git Bash.

1. Install dependencies and check your environment.

   ```bash
   npm install
   ./scripts/check-env.sh
   ```

2. Add the team's Amazon Location key to `.env.local` in the repository root.

   ```dotenv
   VITE_LOCATION_API_KEY=your_map_key
   ```

3. Deploy your personal Amplify sandbox if you need a backend. This creates AWS resources and writes `amplify_outputs.json`, which the frontend imports. Replace `yourname` with your assigned sandbox identifier. Keep both configuration files out of Git.

   ```bash
   aws login --profile charted
   npm run sandbox -- --identifier yourname --profile charted --once
   ```

4. Run `npm run dev` and open [localhost:5173](http://localhost:5173). Use the HTTPS deployment for GPS testing on a phone.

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
| 2 | **Sachin** ([@SachinS66](https://github.com/SachinS66)) | Frontend development and UI/UX, shared design system and components, application layout and navigation, authentication and onboarding screens, GPS consent and tracking controls, discovery celebration animations |
| 3 | **Jeevan** ([@jeevant08](https://github.com/jeevant08)) | Interactive MapLibre map, Amazon Location integration, attraction markers, search areas and regional progress, live GPS visualization, destination catalogue and photographs, destination details |
| 4 | **Devesh** ([@DEVOZZE](https://github.com/DEVOZZE)) | Digital travel passport, collectible destination stamps, achievements and badges, XP and level visualization, explorer profiles, state-wise exploration statistics, Charted Wrapped |

## What's next

- Friends, leaderboards and passport comparisons
- Seasonal and weather-based challenges
- District atlases beyond Coimbatore, and more destinations across India
- Community-suggested places and personalised recommendations
- Serving place photos from Amazon S3 ([plan](docs/PHOTOS-S3-PLAN.md))

## Documentation

| Document | What it covers |
|---|---|
| [TASKS.md](TASKS.md) | Scope, schedule, file ownership, contracts and each developer's tasks (the source of truth) |
| [docs/SETUP.md](docs/SETUP.md) | Tools, the shared AWS account, the `charted` profile, sandboxes and cost guardrails |
| [docs/DESIGN.md](docs/DESIGN.md) | Design guidance and the original atlas concept, with [seven reference mockups](docs/design-references/) |
| [docs/HOSTING.md](docs/HOSTING.md) | Amplify Hosting for `main`: build, environment variables, setup, errors and costs |
| [docs/DISTRICT-ATLAS.md](docs/DISTRICT-ATLAS.md) | Coimbatore pilot, coverage and coordinate sources |
| [docs/TESTING.md](docs/TESTING.md) | Unit tests, CI, Playwright end-to-end tests and the backend smoke test |
| [scripts/demo-video/](scripts/demo-video/README.md) | Recording and testing the demo walkthrough, with a [voiceover script](scripts/demo-video/VOICEOVER.md) |
| [docs/prompts/](docs/prompts/README.md) | Claude Code prompts: [Rohith](docs/prompts/rohith-backend.md), [Sachin](docs/prompts/sachin-design.md), [Jeevan](docs/prompts/jeevan-maps.md), [Devesh](docs/prompts/devesh-progression.md) |
