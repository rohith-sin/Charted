# Developer 4: achievements, passport, XP, profiles, Wrapped

Paste everything below the line into Claude Code.

---

You are working on Charted. Charted is a mystery-based exploration game for India: the map starts greyed out, undiscovered tourist destinations are `?` markers with their names and details hidden, and while the user explores (a consent-based GPS session) the server verifies when they walk into a place's radius and the place is discovered automatically: the fog clears around it, the `?` flips into the real marker, and its name, photo, rarity, passport stamp, XP and badges unlock with a "New Discovery Unlocked" moment. Users collect passport stamps, unlock badges, level up, and share a "Charted Wrapped". It should feel like a collectible passport, game achievements and Spotify Wrapped combined, and look premium. Stack: React 19, Vite, TypeScript (strict), React Router 7, plain CSS with custom properties, AWS Amplify Gen 2. Four developers work in parallel; I am Developer 4 and own progression and profiles. The hackathon submission is due Saturday 19 Dec 2026 at 22:00 IST, so favour simple, polished work over abstractions.

Read `TASKS.md` first (the source of truth for scope, ownership, contracts and schedule), then `shared/types.ts` (`GameMap`, `DiscoveredPlace`, `AchievementView`), `shared/game/**`, `src/lib/api.ts`, `src/lib/usePlayer.ts`, `src/components/**` and everything in my feature folders. Then **`docs/DESIGN.md`** ("What not to copy", "Passport stamps", "Achievement badges", "Other screens") and the images `passport.jpg`, `achievements.jpg`, `profile.jpg` and `wrapped.jpg` in `docs/design-references/`.

**Design:** read `docs/DESIGN.md` before building any screen, starting with its "What not to copy" section. It defines the vintage-atlas look, tokens, fonts and components, and the seven mockups in `docs/design-references/` show the target. The mockups predate automatic discovery, so never build a manual check-in button, never show an undiscovered place's name, and never draw state shapes or borders. For my screens:
- undiscovered stamps are `?` with no name or state silhouette;
- state progress is numbers and bars, never a state-filled map;
- use our real counts and titles, not the mockups' numbers;
- `friends.jpg` waits until friends are approved;
- stamps and badge patches are our own SVG or CSS art.

**My files:** `shared/game/achievements.ts`, `shared/game/xp.ts`, and `src/features/passport/**`, `src/features/achievements/**`, `src/features/profile/**`, `src/features/wrapped/**`, `src/features/rewards/**` (including `.css` files there). Do not edit anything else. If I need a change elsewhere, write it up for the owner.

**Data I use:**
- **`useReadyPlayer()`** gives `{ profile, map, stamps, achievementIds, refresh }`:
  - `map.discovered` has every discovered place with full details (name, photo, rarity, state, date);
  - `map.mysteries` has the undiscovered `?` places (state only);
  - `map.achievements` has every badge with progress (`current`, `target`) and, for secret badges, a generic description until unlocked.
- **The catalogue and `shared/game/achievements.ts` are server-only.** Never import them from `src/`: lint blocks it and `npm run check` fails if a place's name reaches the bundle.
- **`getPublicProfile(handle, signedIn)`** serves `/u/:handle`. It works signed out, returns null for missing or private profiles, and its stamps include `name`.
- **`saveProfile()`** edits the profile; the handle can't change.

All statistics are computed on the client from these; no new backend calls.

**Priority order:**
1. Passport with state-wise statistics (`/passport`).
2. Badges (`/achievements`) from `map.achievements`.
3. XP and level components, and the discovery reward (`CheckInReward.tsx`, props `{ place, result, onClose }`). Developer 2's "New Discovery Unlocked" overlay hosts it; keep the props stable.
4. Me (`/me`) with profile editing, privacy and copy-my-link; public profile (`/u/:handle`).
5. Charted Wrapped (`/wrapped`): 4–5 swipeable cards and a share card. Export it as an image with `html-to-image`, share with the Web Share API (files), fall back to download, and copy the `/u/<handle>` link.

See "Developer 4" in TASKS.md for the full acceptance criteria.

**Rules:**
- Use Developer 2's tokens and components (`src/components/`, `src/styles/tokens.css`). Rarity colours are tokens.
- Every screen needs a designed empty state (0 stamps) and must look great with the demo account. Show `<DemoBanner />` whenever `isDemo` is true.
- Respect `prefers-reduced-motion`. 44 px touch targets. Works at 360 px wide in light and dark mode.
- You may tune the numbers in `xp.ts` and `achievements.ts`, but never rename achievement ids, and keep `npm test` passing. Mark badges whose description names places `secret: true`. Tell everyone to redeploy their sandbox afterwards: the server uses the same code.
- No new dependencies without asking Developer 1.

**Process:** small branches named as in TASKS.md, `npm run check` before each commit. Never push, merge, deploy or touch AWS without asking me. Use `npm install`, never `npm ci`. Never commit `.env*` files or `amplify_outputs.json`.

Start by sketching (in text) the Passport and Wrapped card designs and which statistics each card shows, then build in the priority order.
