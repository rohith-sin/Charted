# Charted hackathon tasks

**Deadline:** submission closes Sunday 20 Dec 2026, 00:00 IST (Saturday midnight). We submit by **Saturday 19 Dec, 22:00 IST**.

Four lanes work in parallel. Each lane owns its folders, so pull requests rarely touch the same file. The approved plan: https://claude.ai/artifact/4BrkrTf93z6qPRCgtsVpeF (scope changes are listed below and take precedence).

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

**Optional, only once the MVP is done:** friends.

**Not in this hackathon:** district statistics, trip planning, Bedrock or any AI, our own boundary shapes.

## Rules that keep us out of each other's way

1. **Stay in your folders** (table below). To change a file you don't own, ask its owner, or open a tiny PR they review.
2. **Shared contracts** (`shared/types.ts`, `src/lib/api.ts`, the Amplify schema) change only through a small PR from Developer 1. Merge it first, then everyone rebases.
3. **No new dependencies without asking Developer 1.** Everything we need is installed. A new package means a one-line PR so `package-lock.json` changes once.
4. **Branches:** `feat/<name>-<topic>`, one feature each, merged within a day. Rebase on `main` every morning and before opening a PR. Squash-merge. Nobody pushes to `main` directly.
5. **Before every PR:** `npm run check` (typecheck, lint, tests, build) must pass.
6. **Use `npm install`, never `npm ci`** (an Amplify packaging bug breaks `npm ci`).
7. **Never commit** `.env`, `.env.local`, `amplify_outputs.json` or anything with keys.
8. **AWS:** always `--profile charted`, region `ap-southeast-2`. Ask Rohith before creating any AWS resource other than your own sandbox. No Bedrock.
9. **Maps:** only Amazon Location's base map with `political-view=IND`. **Never add our own state or district boundary shapes or GeoJSON**, and never draw a political boundary.
10. **Demo:** the seeded demo account is the only simulated data. It is labelled on screen. There is no GPS or sign-in bypass anywhere in the code.

## File ownership

| Path | Owner |
|------|-------|
| `amplify/**` (schema, auth, functions, `backend.ts`) | Developer 1 (Rohith) |
| `shared/types.ts`, `shared/game/verify.ts`, `shared/game/geo.ts` | Developer 1 |
| `src/lib/**` (API wrappers, player data, GPS, config, check-in messages) | Developer 1 |
| `src/app/guards.tsx`, `scripts/**`, `docs/**` | Developer 1 |
| `package.json`, `package-lock.json` | Developer 1 (merges dependency PRs) |
| `src/app/AppShell.tsx`, `src/app/router.tsx`, `src/app/fallbacks.tsx` | Developer 2 |
| `src/styles/**`, `src/components/**`, `index.html`, `public/**` | Developer 2 |
| `src/features/welcome/**`, `src/features/onboarding/**` | Developer 2 |
| `shared/catalogue/destinations.ts` | Developer 3 |
| `src/features/map/**` | Developer 3 |
| `shared/game/achievements.ts`, `shared/game/xp.ts` | Developer 4 |
| `src/features/passport/**`, `achievements/**`, `profile/**`, `wrapped/**`, `rewards/**` | Developer 4 |
| `shared/catalogue/states.ts` | Frozen (all 36 states and UTs) |

Feature styles live next to the feature (for example `src/features/map/map.css`, imported by `MapPage.tsx`). Only Developer 2 edits `src/styles/`.

## Contracts everyone codes against

- **Types:** `shared/types.ts`: `Destination`, `Stamp`, `CheckInInput`, `CheckInResult`, `CheckInStatus`, `PublicProfile`, `Rarity`, `Category`.
- **Backend calls:** only through `src/lib/api.ts`: `loadPlayer`, `checkIn`, `saveProfile`, `getPublicProfile`. Screens never call `generateClient`.
- **Signed-in data:** `useReadyPlayer()` from `src/lib/usePlayer.ts` gives `{ profile, stamps, achievementIds, refresh }` on any page behind `RequireProfile`. Call `refresh()` after anything that changes them.
- **Check-in flow:** `bestPosition()` → `checkIn(toCheckInInput(id, pos))` → if `VERIFIED`, `refresh()` then render `<CheckInReward destination result onClose />`; otherwise show `checkInMessage(result)`.
- **Game rules:** `shared/game/xp.ts` (XP, levels, titles), `shared/game/achievements.ts` (`ACHIEVEMENTS`, `achievementProgress`, `evaluateAchievements`). The server awards with the same functions.
- **Map:** `mapStyleUrl()`, `INDIA_BOUNDS`, `MAP_MIN_ZOOM` and `MAP_MAX_ZOOM` in `src/lib/config.ts`.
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

**Redeploy your sandbox** only when `amplify/` changes on `main` (same command). Delete it after the hackathon with `npm run sandbox:delete -- --identifier <yourname> --profile charted`.

---

## Developer 1 (Rohith): AWS, schema, backend, GPS verification

**Branches:** `feat/foundation` (this one), then `feat/rohith-demo-seed`, `feat/rohith-hardening`, `feat/rohith-hosting`.

**Already done in the foundation:** schema and authorization rules; `checkIn` and `profile` functions; shared types; verification, XP and achievement logic with tests; API wrappers; player data provider; GPS helper.

### Tasks
1. ~~Deploy the foundation to the `rohith` sandbox~~ **Done 17 Dec.** `node scripts/smoke-test.mjs --confirm` runs 45 end-to-end checks (all pass); rerun it after every backend change.
2. ~~Create the shared map API key~~ **Done 17 Dec:** `charted-maps`, `geo-maps:GetTile` only, referers `localhost:5173`, `127.0.0.1:5173` and `*.amplifyapp.com`, expires 31 Jan 2027.
3. **Security check** (the smoke test covers most of this; review the rest by hand): signed in as user A, try to read user B's `Visit`, `UserProfile` and `UserAchievement` rows, and to call create, update or delete on any model. All must be denied. A private profile must return `null` from `getPublicProfile` to everyone except its owner.
4. **Demo seed script** `scripts/seed-demo.ts`: creates one demo Cognito user, a profile with `isDemo: true`, and about 12 visits with `source: 'DEMO_SEED'` spread over 2026 and several states. XP, level and achievements are computed with `shared/game`. It runs only against the environment named on the command line and refuses to run without `--confirm`.
5. **Hardening:** check-in error states end to end (too far, low accuracy, stale, rate-limited, already collected); CloudWatch log retention script after each deploy.
6. **Demo environment** (Saturday morning, approval needed): Amplify Hosting connected to `main`, environment variable `VITE_LOCATION_API_KEY` set, seed the demo account there.
7. **Optional, only after checkpoint 2:** friends (`Friendship` model plus `sendFriendRequest` and `respondFriendRequest`).

### Done when
- Every rule in `shared/game/verify.ts` is enforced on the server, and a client can't write any model directly.
- `npm run check` passes; the sandbox deploy is clean; the demo account shows its banner everywhere.
- No raw user coordinates are stored or logged anywhere.

---

## Developer 2: design, layout, navigation

**Branches:** `feat/<name>-design-system`, `feat/<name>-shell`, `feat/<name>-onboarding`, `feat/<name>-welcome`.

### Tasks
1. **By Friday 10:00 (others depend on it):** design tokens, type scale and a small set of components in `src/components/`: `Button`, `Card`, `Sheet` (bottom sheet: draggable or fixed, closes on Escape and backdrop, focus-trapped), `Icon` (inline SVG, no icon library), `ProgressBar`, `EmptyState`. Keep `RarityBadge` and `DemoBanner`.
2. **App shell:** bottom tab bar with icons and active state, safe-area insets, a side rail from 900 px wide, page transitions that respect reduced motion.
3. **Welcome page:** a premium first impression that explains the loop in one screen.
4. **Sign in:** theme the Amplify `Authenticator` to match (colours, fonts, radius); keep the component.
5. **Onboarding:** two steps (handle and name → home state, privacy and a short location explainer). Keep the `saveProfile` call and the error messages.
6. **Fallbacks:** splash, 404 and error screens in the brand style.

### Done when
- Works at 360 px wide with no sideways scroll, and at desktop width; light and dark mode both look intentional.
- Every control has a visible focus state and a 44 px target; text contrast meets WCAG AA.
- Other lanes can build their screens using only your components and tokens.

---

## Developer 3: maps and destination catalogue

**Branches:** `feat/<name>-catalogue`, `feat/<name>-map`, `feat/<name>-destination-sheet`.

### Tasks
1. **Catalogue (first, by Friday 13:00):** grow `shared/catalogue/destinations.ts` to **30–50 destinations across at least 15 states and UTs**.
   - Copy coordinates from each place's Wikidata item (property P625, public domain) and fill `wikidataId`. Re-check the 10 seed entries the same way.
   - Write blurbs ourselves (one or two sentences). Don't copy Wikipedia or travel sites.
   - Rarity mix of about 40% common, 25% uncommon, 20% rare, 10% epic and 5% legendary (at least one legendary).
   - Include at least 2 coast, 2 mountain and some Northeast destinations so badges like *Coast Chaser* and *Peak Seeker* are achievable.
   - Keep ids stable. `npm test` must pass (it validates every entry).
2. **Map:** replace the temporary list in `MapPage.tsx` with MapLibre GL:
   - style from `mapStyleUrl()`, which uses the India political view; light or dark following the system;
   - `maxBounds: INDIA_BOUNDS`, zoom limits from config, keep the attribution visible;
   - destinations as a GeoJSON layer coloured by rarity, with collected pins filled and uncollected pins outlined;
   - a friendly message if `VITE_LOCATION_API_KEY` is missing.
3. **Destination sheet:** tap a pin to open Developer 2's `Sheet` with name, state, rarity, XP and blurb, plus the check-in button. Keep the existing flow (`bestPosition` → `checkIn` → `refresh` → `CheckInReward`) and its error messages.
4. **Near me and list view:** a "near me" button that centres on the user (only after they tap it), plus a list toggle for accessibility.

### Done when
- The map opens on India within about 3 seconds on a normal 4G phone and can't be panned far outside India.
- No boundary GeoJSON or drawn borders anywhere: the base map provides them.
- A check-in works end to end from the map using a DevTools location override.

---

## Developer 4: achievements, passport, XP, profiles, Wrapped

**Branches:** `feat/<name>-passport`, `feat/<name>-badges`, `feat/<name>-reward`, `feat/<name>-profiles`, `feat/<name>-wrapped`.

### Tasks
1. **Passport** (`/passport`): collected stamps as designed stamps (name, date, rarity colour), a "states and UTs visited out of 36" headline, a progress bar for each state that has destinations, and a breakdown by category and rarity.
2. **Badges** (`/achievements`): grid grouped by rarity, unlocked versus locked, progress from `achievementProgress()`.
3. **XP and levels:** a level badge and XP bar component (in your folders) used on Me, Passport and the reward screen; titles from `titleForLevel()`.
4. **Check-in reward** (`CheckInReward.tsx`, props fixed): stamp animation, XP count-up, level-up moment and unlocked badges. Respect reduced motion.
5. **Me** (`/me`): header with level and XP, stats, edit profile and privacy (via `saveProfile`), copy my public link, sign out.
6. **Public profile** (`/u/:handle`, works signed out): public passport with stamps, badges and states; a "Start your own passport" call to action; the demo banner when `isDemo`.
7. **Charted Wrapped** (`/wrapped`): 4–5 swipeable cards (stamps, states, top category, rarest stamp, badges) and a final share card. Share as an image with `html-to-image` and the Web Share API, falling back to download; plus copy the `/u/<handle>` link.
8. You may tune the numbers in `xp.ts` and `achievements.ts` (keep ids stable; tests must pass). Tell Rohith: the server uses them too, so his sandbox needs a redeploy.

### Done when
- With 0 stamps every screen shows a designed empty state, not a blank page.
- With the demo account every screen looks great and shows the demo banner.
- The Wrapped share image looks right when shared on WhatsApp on a phone.

---

## Integration checklist (Saturday 14:00)
- [ ] New user: sign up → onboarding → map → check in (DevTools location) → reward → passport, badges and Me all updated
- [ ] Public profile opens signed out; a private profile shows "No public passport here"
- [ ] Wrapped shares an image and a link
- [ ] Demo account seeded on the demo environment and labelled on every screen
- [ ] `npm run check` passes on `main`
- [ ] AWS spend checked in Billing; unused sandboxes deleted after the demo
