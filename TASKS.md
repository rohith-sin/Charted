# Charted hackathon tasks

**Deadline:** submission closes Sunday 20 Dec 2026, 00:00 IST (Saturday midnight). We submit by **Saturday 19 Dec, 22:00 IST**.

Four lanes work in parallel. Each lane owns its folders, so pull requests rarely touch the same file.

## Team

| Developer | Lane | Claude Code prompt |
|---|---|---|
| **1. Rohith Singothu** (team lead) | AWS infrastructure and deployment, backend architecture and database, authentication and authorization, GPS discovery verification, security and integration testing | [`rohith-backend.md`](docs/prompts/rohith-backend.md) |
| **2. Sachin** | Frontend and UI/UX, shared design system and components, layout and navigation, auth and onboarding screens, GPS consent and tracking controls, discovery celebration animations | [`sachin-design.md`](docs/prompts/sachin-design.md) |
| **3. Jeevan** | Interactive MapLibre map, Amazon Location integration, mystery `?` markers, Fog of War and colour reveal, live GPS visualization, destination catalogue and photographs, destination details | [`jeevan-maps.md`](docs/prompts/jeevan-maps.md) |
| **4. Devesh** | Digital travel passport, collectible stamps, achievements and badges, XP and level visualization, explorer profiles, state-wise statistics, Charted Wrapped, friends and comparisons (if time permits) | [`devesh-progression.md`](docs/prompts/devesh-progression.md) |

**Shared boundaries:**
- **GPS consent and tracking controls:** Sachin builds the consent sheet content and the "Exploring" indicator; Jeevan places the Start/Stop control on the map using them; Rohith owns the `useExploration` session logic behind both.
- **Discovery celebration:** Sachin's overlay hosts Devesh's reward content (`CheckInReward`). Jeevan's map plays the fog reveal and marker flip.
- **Friends:** Rohith builds the backend and Devesh the screen, only if approved after checkpoint 2. The approved plan: https://claude.ai/artifact/4BrkrTf93z6qPRCgtsVpeF (scope changes are listed below and take precedence).

**Design:** [`docs/DESIGN.md`](docs/DESIGN.md) is the official look: a vintage explorer's atlas with parchment, ink, terracotta and sage. It comes with seven reference mockups in [`docs/design-references/`](docs/design-references/):
- `explore-map.jpg`, `destination-details.jpg`
- `passport.jpg`, `achievements.jpg`, `profile.jpg`, `wrapped.jpg`
- `friends.jpg` (optional)

Read its **"What not to copy"** section first. The mockups predate automatic discovery: no check-in button, no names for undiscovered places, and no state shapes or borders drawn by us.

## Scope change (17 Dec): mystery exploration

The core loop is now **exploring, not checking in**. The map starts grey. Undiscovered destinations are `?` markers with no name, photo, rarity or description. During a consent-based exploration session the app watches GPS. When the user walks into a place's discovery radius, the server verifies the position and the place is discovered automatically: there's no check-in button. The fog clears in a 3 km circle around the place, the `?` flips into the real marker, and the name, photo, information, rarity, stamp, XP and badges unlock with a "New Discovery Unlocked" animation. Discoveries are the existing `Visit` rows, so they persist across devices.

It reuses the existing verification, database, achievement engine and map plan. There is no nationwide grid; reveals are per destination.

**The catalogue and badge rules never ship to the app.** The app learns about places only through `getMap`. `npm run check` fails if any destination name, id or blurb reaches `dist/`, and lint blocks importing `shared/catalogue/destinations` or `shared/game/achievements` from `src/`.

## Schedule (IST)

| When | Checkpoint |
|------|------------|
| Thu 17 Dec, 20:00 | Foundation merged to `main`. Everyone has their own sandbox and the map API key in `.env.local`. |
| Fri 18 Dec, 13:00 | **Checkpoint 1:** each lane's first feature on `main` (real map with pins, styled shell, catalogue of 30+, passport and badges with real data). |
| Fri 18 Dec, 22:00 | **Checkpoint 2:** the whole MVP works on `main`. Demo account seeded. |
| Sat 19 Dec, 14:00 | **Integration freeze.** Only fixes after this. Demo environment deployed (needs approval). |
| Sat 19 Dec, 14:00–20:00 | Bug bash on real phones, polish, demo video, README. |
| Sat 19 Dec, 22:00 | **Submit.** |

## Scope

**MVP (all of it ships):** onboarding and profiles; India map (Amazon Location + MapLibre); 30–50 curated destinations; server-verified GPS check-ins; digital passport with stamps; badges with rarity; XP and levels; state-wise statistics; public profiles; a simple shareable Charted Wrapped.

**Optional, only once the MVP is done:** friends and comparisons (Rohith: backend, Devesh: screen).

**Not in this hackathon:** district statistics, trip planning, Bedrock or any AI, our own boundary shapes.

## Rules that keep us out of each other's way

1. **Stay in your folders** (table below). To change a file you don't own, ask its owner, or open a tiny PR they review.
2. **Shared contracts** (`shared/types.ts`, `src/lib/api.ts`, the Amplify schema) change only through a small PR from Rohith. Merge it first, then everyone rebases.
3. **No new dependencies without asking Rohith.** Everything we need is installed. A new package means a one-line PR so `package-lock.json` changes once.
4. **Branches:** `feat/<name>-<topic>` (for example `feat/sachin-shell`, `feat/jeevan-map`, `feat/devesh-passport`), one feature each, merged within a day. Rebase on `main` every morning and before opening a PR. Squash-merge. Nobody pushes to `main` directly.
5. **Before every PR:** `npm run check` (typecheck, lint, tests, build) must pass.
6. **Use `npm install`, never `npm ci`** (an Amplify packaging bug breaks `npm ci`).
7. **Never commit** `.env`, `.env.local`, `amplify_outputs.json` or anything with keys.
8. **AWS:** always `--profile charted`, region `ap-southeast-2`. Ask Rohith before creating any AWS resource other than your own sandbox. No Bedrock.
9. **Maps:** only Amazon Location's base map with `political-view=IND`. **Never add our own state or district boundary shapes or GeoJSON**, and never draw a political boundary.
10. **Demo:** the seeded demo account is the only simulated data. It is labelled on screen. There is no GPS or sign-in bypass anywhere in the code.
11. **Design:** build to `docs/DESIGN.md` and its reference images. Where a mockup conflicts with these rules (manual check-in, undiscovered names, state fills or silhouettes, made-up numbers), the rules win.

## File ownership

| Path | Owner |
|------|-------|
| `amplify/**` (schema, auth, functions, `backend.ts`) | Developer 1: Rohith |
| `shared/types.ts`, `shared/game/verify.ts`, `shared/game/geo.ts`, `shared/game/fog.ts` | Developer 1: Rohith |
| `src/lib/**` (API wrappers, player data, exploration session, GPS, config, messages) | Developer 1: Rohith |
| `src/app/guards.tsx`, `scripts/**`, `docs/**`, `README.md`, `TASKS.md`, `amplify.yml`, `customHttp.yml` | Developer 1: Rohith |
| `package.json`, `package-lock.json` | Developer 1: Rohith (merges dependency PRs) |
| `src/app/AppShell.tsx`, `src/app/router.tsx`, `src/app/fallbacks.tsx` | Developer 2: Sachin |
| `src/styles/**`, `src/components/**`, `index.html`, `public/**` | Developer 2: Sachin |
| `src/features/welcome/**`, `src/features/onboarding/**` | Developer 2: Sachin |
| `shared/catalogue/destinations.ts` (server-only) | Developer 3: Jeevan |
| `src/features/map/**` | Developer 3: Jeevan |
| `shared/game/achievements.ts` (server-only), `shared/game/xp.ts` | Developer 4: Devesh |
| `src/features/passport/**`, `achievements/**`, `profile/**`, `wrapped/**`, `rewards/**` | Developer 4: Devesh |
| `shared/catalogue/states.ts` | Frozen (all 36 states and UTs) |

Feature styles live next to the feature (for example `src/features/map/map.css`, imported by `MapPage.tsx`). Only Sachin edits `src/styles/`.

## Contracts everyone codes against

- **Types:** `shared/types.ts`:
  - places: `MysteryMarker` (a `?`: `markerId`, state, and a **search area**: `lat`/`lng`/`radiusM` describe a circle of at least 1.5 km that contains the place, centred at a secret offset. **Never** the place's true position) and `DiscoveredPlace` (everything, including the true position, `image` and the same `markerId`);
  - `GameMap` (`mysteries`, `discovered`, `achievements`, `revealRadiusM`, `stateTotals` for per-state counts over the whole catalogue, and `scoped`) and `AchievementView` (badge with progress; secret ones have a generic description until unlocked). Count places per state with `stateTotals`, not by counting `mysteries`: `getMap` can be limited to a bounding box;
  - `CheckInResult` (now includes `place` when `VERIFIED`), `CheckInStatus`, `PublicProfile` (`PublicStamp` has `name`), `Rarity`, `Category`.
- **Backend calls:** only through `src/lib/api.ts`: `loadPlayer`, `discover`, `saveProfile`, `getPublicProfile` (`checkIn` remains for tests). Screens never call `generateClient`.
- **Signed-in data:** `useReadyPlayer()` from `src/lib/usePlayer.ts` gives `{ profile, map, stamps, achievementIds, refresh }` on any page behind `RequireProfile`. **`map` is the only source of place and badge details in the app.**
- **Exploration:** `useExploration()` from `src/lib/useExploration.ts`:
  - consent: `consented`, `giveConsent()`, `withdrawConsent()`;
  - session: `start()`, `stop()`, `status` (`idle` | `starting` | `tracking`), `position` (the user's dot, memory only), `nearestMysteryM` (to the edge of the nearest search area, 0 inside), `inSearchArea`, `verifying`, `notice`, `error`;
  - discoveries: `discoveries[0]` plus `dismissDiscovery()` drive the "New Discovery Unlocked" overlay.

  It handles GPS, the pre-check and calling `discover`; screens never call `watchPosition` themselves.
- **Fog:** `fogOfWar(map.discovered, map.revealRadiusM)` in `shared/game/fog.ts` returns one GeoJSON MultiPolygon: grey everywhere except the exact union of the circles around discovered places.
- **Player data:** `refresh()` never throws and never replaces loaded data with an error: on failure the last good data stays and `stale` is true. `applyDiscovery(result)` applies a verified discovery at once. The last good data is cached in IndexedDB per user and cleared on sign-out.
- **Catalogue as data:** the backend reads destinations and badge rules from the Catalogue table (`npm run sync:catalogue -- --env <name>`), falling back to the bundled `shared/` catalogue. See `amplify/functions/_shared/catalogue.ts`.
- **Game rules:** `shared/game/xp.ts` (XP, levels, titles) is shared. Badge rules (`shared/game/achievements.ts`) are server-only; the app reads badges and progress from `map.achievements`.
- **Map:** `mapStyleUrl()`, `INDIA_BOUNDS`, `INDIA_LOCK_ZOOM`, `MAP_MIN_ZOOM` and `MAP_MAX_ZOOM` in `src/lib/config.ts`.
- **Routes** (in `src/app/router.tsx`): `/welcome`, `/signin`, `/u/:handle` (public); `/onboarding`; `/` map, `/passport`, `/achievements`, `/me` (tab bar); `/wrapped` (full screen).

## Getting set up (each developer, once)

```powershell
git fetch origin; git switch main; git pull
npm install
npx ampx sandbox --identifier <yourname> --profile charted --once   # about 5 minutes
```

Then write the shared map key into `.env.local` (git-ignored). It's a browser key limited to map tiles from our own origins, and it expires on 31 Jan 2027:

```powershell
"VITE_LOCATION_API_KEY=$(aws location describe-key --key-name charted-maps --profile charted --region ap-southeast-2 --query Key --output text)" | Out-File -Encoding ascii .env.local
```

Then run `npm run dev` and open http://localhost:5173.

**Testing check-ins without travelling:** in Chrome DevTools, open *More tools → Sensors* and set *Location* to a destination's coordinates (for example India Gate: 28.6129, 77.2295). This exercises the real verification, exactly as the demo will. GPS only works on `https` or `localhost`, so real-phone testing happens on the demo environment on Saturday.

**Redeploy your sandbox** whenever `amplify/` **or `shared/`** changes on `main` (same command). The backend bundles the catalogue and game rules from `shared/` as a fallback. To change content without a redeploy, run `npm run sync:catalogue -- --env <yourname>` (dry run) and then add `--confirm`: the functions reload the Catalogue table within 5 minutes. Delete it after the hackathon with `npm run sandbox:delete -- --identifier <yourname> --profile charted`.

---

## Rohith Singothu (Developer 1, team lead): AWS, backend, auth, GPS verification, security

**Prompt:** [`docs/prompts/rohith-backend.md`](docs/prompts/rohith-backend.md)

**Branches:** `feat/foundation`, `feat/rohith-demo-seed` (both merged), `feat/rohith-discovery`, then `feat/rohith-hosting`.

**Already done in the foundation:** schema and authorization rules; `checkIn` and `profile` functions; shared types; verification, XP and achievement logic with tests; API wrappers; player data provider; GPS helper.

### Tasks
1. ~~Deploy the foundation to the `rohith` sandbox~~ **Done 17 Dec.** `node scripts/smoke-test.mjs --confirm` runs the end-to-end checks (58 since the discovery contract; all pass); rerun it after every backend change.
2. ~~Create the shared map API key~~ **Done 17 Dec:** `charted-maps`, `geo-maps:GetTile` only, expires 31 Jan 2027. **Narrowed 18 Dec** to `localhost:5173`, `127.0.0.1:5173` and `https://main.d3pw425ybb5a2q.amplifyapp.com` (other `*.amplifyapp.com` sites now get 403).
3. ~~Security check~~ **Done 17 Dec** (smoke test, plus the guest role allows only `getPublicProfile`).
4. ~~Demo seed script~~ **Done 17 Dec** (PR #4, seeded into `rohith`).
5. ~~Hardening~~ **Done 17 Dec** (all error states in the smoke test; log retention script).
6. **Mystery exploration contract** (`feat/rohith-discovery`, by Fri 09:00):
   - **Backend:** `getMap` and `discover`; `checkIn` kept.
   - **Shared code:** `fog.ts`, the discovery pre-check and nearest-place lookup.
   - **App:** `useExploration` and the exploration provider.
   - **Leak guards:** a server-only catalogue, a bundle-leak check and a lint import ban.
   - **Migration:** the placeholder screens.
   - Then a sandbox deploy (approval) and the smoke test, extended to discovery.
7. ~~Demo environment~~ **Done 18 Dec:** https://main.d3pw425ybb5a2q.amplifyapp.com (Amplify app `d3pw425ybb5a2q`, `ap-southeast-2`).
   - **Prepared** (hosting PR): `amplify.yml` (Node 22, `npm install` not `npm ci`), `customHttp.yml`, the SPA rewrite in `scripts/hosting/custom-rules.json`, and the step-by-step guide in [`docs/HOSTING.md`](docs/HOSTING.md).
   - ~~Amplify Hosting connected to `main`, with `VITE_LOCATION_API_KEY` set~~ **Done.** Builds 1–3 succeeded (latest `cf25cdd`); every push to `main` redeploys.
   - ~~SPA rewrite rule~~ **Done:** the live rule matches `scripts/hosting/custom-rules.json`; app routes and `/u/<handle>` survive a refresh, missing files return 404. Security headers from `customHttp.yml` verified.
   - ~~Narrow the map key's allowed origins to the app's URL~~ **Done** (task 2).
   - ~~7-day log retention~~ **Done:** all 8 Lambda log groups of the `main` stacks.
   - ~~Seed the demo account~~ **Done:** `@charted_demo`, 12 stamps in 12 states, 7 badges, 5,450 XP, level 10. Public profile verified signed out and after a refresh.
   - ~~Production smoke test~~ **Done:** 64 checks passed; demo account unchanged; no test users left.
   - **Still open:** sync the Catalogue table (`npm run sync:catalogue -- --env main`, dry run first; until then the bundled catalogue is used), the real-phone checks in task 8, and removing the temporary `charted-demo-setup` policy and `carted-claude` access keys.
8. **Integration and security testing (Saturday 14:00):** run the integration checklist below on real phones over HTTPS, and triage bugs to their owners.
9. **Optional, only after checkpoint 2:** friends (`Friendship` model plus `sendFriendRequest` and `respondFriendRequest`).

### Done when
- Every rule in `shared/game/verify.ts` is enforced on the server, and a client can't write any model directly.
- `npm run check` passes; the sandbox deploy is clean; the demo account shows its banner everywhere.
- No raw user coordinates are stored or logged anywhere.

---

## Sachin (Developer 2): frontend, design system, layout, navigation, exploration UI

**Prompt:** [`docs/prompts/sachin-design.md`](docs/prompts/sachin-design.md)

**Branches:** `feat/sachin-design-system`, `feat/sachin-shell`, `feat/sachin-onboarding`, `feat/sachin-welcome`.

**Design references:** all of `docs/DESIGN.md`. Every image shows the tab bar, chips, cards and type scale; the discovery overlay is specified in DESIGN.md's "Discovery moment".

### Tasks
1. **By Friday 10:00 (others depend on it):**
   - **Tokens and fonts** from `docs/DESIGN.md`: the parchment, ink, terracotta, sage, forest and gold palette with `-ink` text variants, earthy rarity colours, fog tokens, and Source Serif 4 with Inter. They replace the current maroon, marigold and teal.
   - **The component set** listed in DESIGN.md, in `src/components/`:
     - `Button`, `Chip`, `Card` (default, featured-stitched, dark);
     - `Sheet` (a bottom sheet on mobile, side panel on desktop; closes on Escape and the backdrop; focus-trapped);
     - `ProgressBar`, `StatBlock`, `XpBadge`;
     - `Icon` (inline SVG, no icon library), `EmptyState`, `ExploringIndicator`.
   - Keep `RarityBadge` and `DemoBanner`, restyled.
2. **App shell:** bottom tab bar with icons and active state, safe-area insets, a side rail from 900 px wide, page transitions that respect reduced motion.
3. **Welcome page:** a premium first impression that explains the loop in one screen.
4. **Sign in:** theme the Amplify `Authenticator` to match (colours, fonts, radius); keep the component.
5. **Onboarding:** two steps (handle and name → home state, privacy and a short location explainer). Keep the `saveProfile` call and the error messages.
6. **Fallbacks:** splash, 404 and error screens in the brand style.
7. **Exploration UI (by Friday 18:00):**
   - **"New Discovery Unlocked" overlay**, driven by `useExploration().discoveries[0]`, mounted once in `AppShell` so it shows on any tab:
     - the `?` flips into the real marker, then a card reveals the photo, name and rarity;
     - it hosts Devesh's `CheckInReward` content (stamp, XP, level, badges);
     - `dismissDiscovery()` on close; respects reduced motion.
   - **Tokens** for the fog colour (grey, about 55% opacity), the `?` marker and the "Exploring" indicator.
   - **Consent sheet** content (what's checked, that positions are never stored, that it runs only while the app is open), plus an always-visible tracking indicator with Stop.

### Done when
- Works at 360 px wide with no sideways scroll, and at desktop width; light and dark mode both look intentional.
- Every control has a visible focus state and a 44 px target; text contrast meets WCAG AA.
- Other lanes can build their screens using only your components and tokens.

---

## Jeevan (Developer 3): map, Amazon Location, fog of war, destinations

**Prompt:** [`docs/prompts/jeevan-maps.md`](docs/prompts/jeevan-maps.md)

**Branches:** `feat/jeevan-catalogue` (PR #8), `feat/jeevan-map`, `feat/jeevan-destination-sheet`.

**Design references:** `explore-map.jpg` and `destination-details.jpg`, plus DESIGN.md's "The map", "Grey unexplored areas", "Mystery `?` markers" and "Discovered markers". Don't build the mockup's check-in button or its state fills.

### Tasks
1. **Catalogue (first, by Friday 13:00):** grow `shared/catalogue/destinations.ts` to **30–50 destinations across at least 15 states and UTs**.
   - Copy coordinates from each place's Wikidata item (property P625, public domain) and fill `wikidataId`. Re-check the 10 seed entries the same way.
   - Write blurbs ourselves (one or two sentences). Don't copy Wikipedia or travel sites.
   - Rarity mix of about 40% common, 25% uncommon, 20% rare, 10% epic and 5% legendary (at least one legendary).
   - Include at least 2 coast, 2 mountain and some Northeast destinations so badges like *Coast Chaser* and *Peak Seeker* are achievable.
   - Keep ids stable. `npm test` must pass (it validates every entry).
2. **Photos:** add `image` to each destination from **Wikimedia Commons**: the Wikidata item's P18 image.
   - Fields: `url` (an upload.wikimedia.org thumbnail around 800 px), `sourceUrl` (its Commons page), `credit` and `license`.
   - Only CC0, public-domain, CC BY or CC BY-SA files. Check each file page and copy the author exactly.
   - Leave `image` out rather than use anything unclear. The catalogue is **server-only**: never import it from `src/`.
3. **Map:** replace the temporary list in `MapPage.tsx` with MapLibre GL:
   - **Base map:** the style from `mapStyleUrl()`, which uses the India political view; light or dark following the system. no `maxBounds`, so the globe can show the whole Earth, but from `INDIA_LOCK_ZOOM` in the map eases back inside `INDIA_BOUNDS`; zoom limits from config, keep the attribution visible.
   - **Fog:** `fogOfWar(map.discovered, map.revealRadiusM)` as a grey `fill` layer **inserted before the style's first `symbol` layer**, so road and place labels stay readable over the fog. Update its source when `map` changes.
   - **Markers:** `?` markers from `map.mysteries` and real rarity-coloured markers from `map.discovered`. On discovery, animate the marker with the same `markerId` from `?` to real.
   - **User dot:** `useExploration().position`, with an accuracy circle.
   - **Missing key:** a friendly message if `VITE_LOCATION_API_KEY` is missing.
4. **Exploration controls:**
   - **Start/Stop:** a Start exploring / Stop button, the consent sheet before the first start (Sachin's content), and `notice` / `error` messages.
   - **Remove the check-in button.** Discovery is automatic.
   - **Tapping a `?`:** a sheet with "Undiscovered place, get within about X m" and the distance from `position`, and nothing else.
   - **Tapping a discovered marker:** Sachin's `Sheet` with the photo and credit, name, state, rarity, XP, blurb and discovery date.
5. **List view:** a list toggle for accessibility, showing discovered places and `?` entries (state only).

### Done when
- The map opens on India within about 3 seconds on a normal 4G phone and can't be panned far outside India.
- No boundary GeoJSON or drawn borders anywhere: the base map provides them.
- Discovery works end to end: Start exploring, set a DevTools location (Sensors) next to a `?`, and the fog clears, the marker flips and the overlay appears.
- Road and place labels stay readable under the fog.

---

## Devesh (Developer 4): passport, stamps, achievements, XP, profiles, statistics, Wrapped

**Prompt:** [`docs/prompts/devesh-progression.md`](docs/prompts/devesh-progression.md)

**Branches:** `feat/devesh-passport`, `feat/devesh-badges`, `feat/devesh-reward`, `feat/devesh-profiles`, `feat/devesh-wrapped` (an existing `feat/Devesh-Progression` branch is fine too).

**Design references:** `passport.jpg`, `achievements.jpg`, `profile.jpg` and `wrapped.jpg` (and `friends.jpg` only if friends are approved), plus DESIGN.md's "Passport stamps", "Achievement badges" and "Other screens". Undiscovered stamps show `?`, never a name or a state silhouette.

### Tasks
1. **Passport** (`/passport`): stamps from `map.discovered` as designed stamps (name, date, rarity colour, photo), a "states and UTs visited out of 36" headline, a progress bar for each state that has destinations (`map.discovered` plus `map.mysteries` by state), and a breakdown by category and rarity.
2. **Badges** (`/achievements`): grid grouped by rarity from `map.achievements`, unlocked versus locked, with `current` and `target` progress. Secret badges show their generic description until unlocked.
3. **XP and levels:** a level badge and XP bar component (in your folders) used on Me, Passport and the reward screen; titles from `titleForLevel()`.
4. **Discovery reward** (`CheckInReward.tsx`, props `{ place, result, onClose }`): stamp animation, XP count-up, level-up moment and unlocked badges, with badge names from `map.achievements`. Sachin's overlay hosts it. Respect reduced motion.
5. **Me** (`/me`): header with level and XP, stats, edit profile and privacy (via `saveProfile`), copy my public link, sign out.
6. **Public profile** (`/u/:handle`, works signed out): public passport with stamps, badges and states; a "Start your own passport" call to action; the demo banner when `isDemo`.
7. **Charted Wrapped** (`/wrapped`): 4–5 swipeable cards (stamps, states, top category, rarest stamp, badges) and a final share card. Share as an image with `html-to-image` and the Web Share API, falling back to download; plus copy the `/u/<handle>` link.
8. You may tune the numbers in `xp.ts` and `achievements.ts` (keep ids stable; tests must pass). Mark a badge `secret: true` if its description names places. `achievements.ts` is server-only: don't import it from `src/`. Tell everyone to redeploy their sandbox afterwards.

### Done when
- With 0 stamps every screen shows a designed empty state, not a blank page.
- With the demo account every screen looks great and shows the demo banner.
- The Wrapped share image looks right when shared on WhatsApp on a phone.

---

## Integration checklist (Saturday 14:00)
- [ ] New user: sign up → onboarding → consent → Start exploring → DevTools location next to a `?` → fog clears, marker flips, discovery overlay → passport, badges and Me all updated
- [ ] Refresh and sign in on another device: discoveries and revealed areas are still there
- [x] `npm run check:bundle` passes: no destination names in the app bundle (local and in every production build, 18 Dec)
- [ ] Public profile opens signed out; a private profile shows "No public passport here" (signed-out `/u/charted_demo` verified 18 Dec; private profile not yet checked)
- [ ] Wrapped shares an image and a link
- [x] Demo account seeded on the demo environment (18 Dec)
- [ ] Demo banner shown on every signed-in screen (verified on the public profile so far)
- [x] `npm run check` passes on `main` (`cf25cdd`, 18 Dec: 174 tests; GitHub CI green)
- [ ] AWS spend checked in Billing; unused sandboxes deleted after the demo
