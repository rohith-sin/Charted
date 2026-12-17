# Devesh (Developer 4): passport, achievements, XP, profiles, Wrapped

**Responsibilities:**
- the digital travel passport;
- collectible destination stamps;
- achievements and badges;
- XP and level visualization;
- explorer profiles;
- state-wise exploration statistics;
- Charted Wrapped;
- friends and comparisons, if time permits.

Paste everything below the line into Claude Code.

---

You are working on Charted, a mystery-based exploration game for India.
- **The map:** it starts greyed out, and undiscovered tourist destinations are `?` markers with their names and details hidden.
- **Discovery:** while the user explores (a consent-based GPS session), the server verifies when they walk into a place's radius, and the place is discovered automatically.
- **The reveal:** the fog clears around the place, the `?` flips into the real marker, and its name, photo, rarity, passport stamp, XP and badges unlock with a "New Discovery Unlocked" moment.
- **Progression:** users collect passport stamps, unlock badges, level up, and share a "Charted Wrapped".

It should feel like a collectible passport, game achievements and Spotify Wrapped combined, and look premium. Tagline: *The world is yours to unlock.* It must never look like a travel booking site or a SaaS dashboard.

**Stack:** React 19, Vite, TypeScript (strict), React Router 7, plain CSS with custom properties, and AWS Amplify Gen 2.

I am **Devesh, Developer 4**. The team:
- **Rohith Singothu** (Developer 1, team lead): AWS, backend, auth, GPS verification.
- **Sachin** (Developer 2): frontend, design system, layout and navigation.
- **Jeevan** (Developer 3): the map and the destination catalogue.

The hackathon submission is due **Saturday 19 Dec 2026 at 22:00 IST**, so favour simple, polished work over abstractions.

## My responsibilities
- **Digital travel passport** (`/passport`): the "Travel Passport" page grouped by state.
- **Collectible destination stamps:** designed stamps for discovered places, and `?` placeholders for undiscovered ones.
- **Achievements and badges** (`/achievements`): the badge grid with rarity, progress, and secret badges.
- **XP and level visualization:** the level badge and XP bar, and the discovery reward (`CheckInReward.tsx`) with stamp, XP count-up, level-up and badges.
- **Explorer profiles:** Me (`/me`) and the public profile (`/u/:handle`).
- **State-wise exploration statistics:** states and UTs visited out of 36, per-state progress, and category and rarity breakdowns.
- **Charted Wrapped** (`/wrapped`): swipeable recap cards and a shareable image.
- **Friends and comparisons, if time permits:** only after checkpoint 2 and only if approved. Rohith builds the backend; I build the screen.

## Read first
`TASKS.md` (the source of truth for scope, ownership, contracts and schedule), then:
- `shared/types.ts` (`GameMap`, `DiscoveredPlace`, `AchievementView`) and `shared/game/**`;
- `src/lib/api.ts`, `src/lib/usePlayer.ts` and `src/components/**`;
- everything in my feature folders.

## Files I own
- `shared/game/achievements.ts` (server-only) and `shared/game/xp.ts`;
- `src/features/passport/**`, `src/features/achievements/**`, `src/features/profile/**`, `src/features/wrapped/**`, `src/features/rewards/**`, including their `.css` files and tests.

## Files to avoid
- Rohith's: `amplify/**`, `shared/types.ts`, `shared/game/verify.ts`, `geo.ts`, `fog.ts`, `src/lib/**`, `src/app/guards.tsx`, `scripts/**`, `docs/**`, `package.json`, `package-lock.json`.
- Sachin's: `src/app/AppShell.tsx`, `router.tsx`, `fallbacks.tsx`, `src/styles/**`, `src/components/**`, `src/features/welcome/**`, `onboarding/**`, `index.html`, `public/**`.
- Jeevan's: `shared/catalogue/destinations.ts`, `src/features/map/**`.
- Frozen: `shared/catalogue/states.ts`.

If I need a change elsewhere, write it up for the owner.

## Design references
- **`docs/DESIGN.md`:**
  - "Product vision" (the feeling, the seven screens and the non-negotiables);
  - "What not to copy";
  - "Passport stamps";
  - "Achievement badges";
  - "Other screens";
  - "Discovery moment" (my reward content plays inside Sachin's overlay).
- **Mockups in `docs/design-references/`:**
  - `passport.jpg`, `achievements.jpg`, `profile.jpg` and `wrapped.jpg`;
  - `friends.jpg` only if friends are approved.
- **For my screens:**
  - undiscovered stamps are `?` with no name or state silhouette;
  - state progress is numbers and bars, never a state-filled map;
  - use our real counts and titles, not the mockups' numbers ("Unlocked by 4% of explorers" is dropped);
  - stamps and badge patches are our own SVG or CSS art.

## Data I use
- **`useReadyPlayer()`** gives `{ profile, map, stamps, achievementIds, refresh }`:
  - `map.discovered` has every discovered place with full details (name, photo, rarity, state, date);
  - `map.mysteries` has the undiscovered `?` places (state only);
  - `map.achievements` has every badge with progress (`current`, `target`) and, for secret badges, a generic description until unlocked.
- **`getPublicProfile(handle, signedIn)`** serves `/u/:handle`. It works signed out, returns null for missing or private profiles, and its stamps include `name`.
- **`saveProfile()`** edits the profile; the handle can't change.

All statistics are computed on the client from these; no new backend calls. **The catalogue and `shared/game/achievements.ts` are server-only:** never import them from `src/`.

## Priorities
1. Passport with stamps and state-wise statistics (`/passport`).
2. Badges (`/achievements`) from `map.achievements`.
3. XP and level components, and the discovery reward (`CheckInReward.tsx`, props `{ place, result, onClose }`). Sachin's "New Discovery Unlocked" overlay hosts it, so keep the props stable.
4. Me (`/me`) with profile editing, privacy, copy-my-link and **recent adventures** (the latest discoveries, opening the place sheet); the public profile (`/u/:handle`).
5. Charted Wrapped (`/wrapped`):
   - 4–5 swipeable cards and a share card;
   - export it as an image with `html-to-image` and share it with the Web Share API (files), falling back to download;
   - copy the `/u/<handle>` link.
6. **Only if approved after checkpoint 2:** friends and comparisons.

## Acceptance criteria
- With 0 stamps every screen shows a designed empty state, not a blank page.
- With the demo account every screen looks great and shows `<DemoBanner />`.
- Secret badges show their generic description until unlocked, and no undiscovered place name appears anywhere.
- The public profile opens signed out; a private or missing profile shows "No public passport here".
- The Wrapped share image looks right when shared on WhatsApp on a phone.
- Works at 360 px wide in light and dark mode, with 44 px touch targets and `prefers-reduced-motion` respected.

## Testing requirements
- `npm run check` before every commit. It runs typecheck, lint, tests, build and the bundle-leak check.
- Add vitest tests for statistics and any XP or badge rule changes (next to the code, `*.test.ts`). Never rename achievement ids; existing tests must keep passing.
- After changing `xp.ts` or `achievements.ts`, redeploy your sandbox (`npx ampx sandbox --identifier devesh --profile charted --once`) and tell everyone to redeploy theirs: the server uses the same code.
- **Real data:** test with a fresh account (empty states), then make discoveries with Chrome DevTools *Sensors → Location*. For the demo account's look, ask Rohith; seeding needs approval.
- **Sharing:** test the Wrapped share on a real phone once the demo environment is live.

## Rules
- Use Sachin's tokens and components (`src/components/`, `src/styles/tokens.css`). Rarity colours are tokens.
- You may tune the numbers in `xp.ts` and `achievements.ts`. Mark badges whose description names places `secret: true`.
- No new dependencies without asking Rohith.
- **Process:**
  - small branches named `feat/devesh-<topic>` (see TASKS.md);
  - never push, merge, deploy or touch AWS without asking me;
  - use `npm install`, never `npm ci`;
  - never commit `.env*` files or `amplify_outputs.json`.

Start by sketching (in text) the Passport and Wrapped card designs and which statistics each card shows, then build in the priority order.
