# Developer 4: achievements, passport, XP, profiles, Wrapped

Paste everything below the line into Claude Code.

---

You are working on Charted, a gamified travel app for India: users visit real places, check in with GPS, collect passport stamps, unlock badges, level up, and share a "Charted Wrapped". It should feel like a collectible passport, game achievements and Spotify Wrapped combined, and look premium. Stack: React 19, Vite, TypeScript (strict), React Router 7, plain CSS with custom properties, AWS Amplify Gen 2. Four developers work in parallel; I am Developer 4 and own progression and profiles. The hackathon submission is due Saturday 19 Dec 2026 at 22:00 IST, so favour simple, polished work over abstractions.

Read `TASKS.md` first (the source of truth for scope, ownership, contracts and schedule), then `shared/types.ts`, `shared/game/**`, `shared/catalogue/**`, `src/lib/api.ts`, `src/lib/usePlayer.ts`, `src/components/**` and everything in my feature folders.

**My files:** `shared/game/achievements.ts`, `shared/game/xp.ts`, and `src/features/passport/**`, `src/features/achievements/**`, `src/features/profile/**`, `src/features/wrapped/**`, `src/features/rewards/**` (including `.css` files there). Do not edit anything else. If I need a change elsewhere, write it up for the owner.

**Data I use:** `useReadyPlayer()` gives `{ profile, stamps, achievementIds, refresh }` for the signed-in user. `getPublicProfile(handle, signedIn)` serves `/u/:handle` (works signed out; returns null for missing or private profiles). `saveProfile()` edits the profile (the handle can't change). Catalogue data is in `shared/catalogue/`; game rules in `shared/game/`. All statistics are computed on the client from these; no new backend calls.

**Priority order:**
1. Passport with state-wise statistics (`/passport`).
2. Badges (`/achievements`) using `achievementProgress()`.
3. XP and level components; the check-in reward celebration (`CheckInReward.tsx`). Its props are a contract with Developer 3: keep them as they are.
4. Me (`/me`) with profile editing, privacy and copy-my-link; public profile (`/u/:handle`).
5. Charted Wrapped (`/wrapped`): 4–5 swipeable cards and a share card. Export it as an image with `html-to-image`, share with the Web Share API (files), fall back to download, and copy the `/u/<handle>` link.

See "Developer 4" in TASKS.md for the full acceptance criteria.

**Rules:**
- Use Developer 2's tokens and components (`src/components/`, `src/styles/tokens.css`). Rarity colours are tokens.
- Every screen needs a designed empty state (0 stamps) and must look great with the demo account. Show `<DemoBanner />` whenever `isDemo` is true.
- Respect `prefers-reduced-motion`. 44 px touch targets. Works at 360 px wide in light and dark mode.
- You may tune the numbers in `xp.ts` and `achievements.ts`, but never rename achievement ids, and keep `npm test` passing. Tell Developer 1 when you change them: the server uses the same code.
- No new dependencies without asking Developer 1.

**Process:** small branches named as in TASKS.md, `npm run check` before each commit. Never push, merge, deploy or touch AWS without asking me. Use `npm install`, never `npm ci`. Never commit `.env*` files or `amplify_outputs.json`.

Start by sketching (in text) the Passport and Wrapped card designs and which statistics each card shows, then build in the priority order.
