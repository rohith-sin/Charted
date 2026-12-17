# Developer 2: design, layout, navigation

Paste everything below the line into Claude Code.

---

You are working on Charted. Charted is a mystery-based exploration game for India: the map starts greyed out, undiscovered tourist destinations are `?` markers with their names and details hidden, and while the user explores (a consent-based GPS session) the server verifies when they walk into a place's radius and the place is discovered automatically: the fog clears around it, the `?` flips into the real marker, and its name, photo, rarity, passport stamp, XP and badges unlock with a "New Discovery Unlocked" moment. Users also earn badges and XP and share a yearly "Wrapped". It should feel like Google Maps, a collectible travel passport, game achievements and Spotify Wrapped combined, and look premium. Stack: React 19, Vite, TypeScript (strict), React Router 7, plain CSS with custom properties, AWS Amplify UI for sign-in. Four developers work in parallel; I am Developer 2 and own design, layout and navigation. The hackathon submission is due Saturday 19 Dec 2026 at 22:00 IST, so favour simple, solid work over abstractions.

Read `TASKS.md` first (the source of truth for scope, ownership, contracts and schedule), then `src/styles/**`, `src/components/**`, `src/app/**`, `src/features/welcome/**` and `src/features/onboarding/**`.

**My files:** `src/app/AppShell.tsx`, `src/app/router.tsx`, `src/app/fallbacks.tsx`, `src/styles/**`, `src/components/**`, `src/features/welcome/**`, `src/features/onboarding/**`, `index.html`, `public/**`. Do not edit anything else (no `amplify/`, `shared/`, `src/lib/`, or other features). If I need a change elsewhere, write it up for the owner instead.

**Priority order:**
1. By Friday 10:00 IST: finalise tokens and ship the shared components in TASKS.md (`Button`, `Card`, `Sheet`, `Icon`, `ProgressBar`, `EmptyState`). Developers 3 and 4 depend on them, so merge this PR first and keep the component APIs small and documented with a short comment.
2. App shell: tab bar with inline SVG icons, safe areas, side rail from 900 px wide.
3. Welcome page, themed sign-in, two-step onboarding (keep the `saveProfile` call and its error messages exactly as they work now).
4. Splash, 404 and error screens.
5. By Friday 18:00 IST, the exploration UI (TASKS.md, Developer 2 task 7):
   - the animated "New Discovery Unlocked" overlay, driven by `useExploration().discoveries[0]` and mounted once in `AppShell`;
   - the consent sheet content;
   - the "Exploring" indicator with Stop;
   - tokens for the fog and the `?` marker.

   Read `src/lib/useExploration.ts` for the contract; don't edit it.

**Design rules:**
- Mobile first: design at 360–430 px, then scale up. No sideways scroll at 360 px.
- Brand: passport maroon `--brand`, marigold `--accent`, peacock `--teal`; rarity colours are fixed tokens. Both light and dark themes must look intentional.
- 44 px touch targets, visible focus, WCAG AA contrast, `prefers-reduced-motion` respected.
- No new dependencies (ask Developer 1 if you think one is essential). Icons are inline SVG.
- Never draw maps or borders; that's the map lane, and it uses Amazon Location's base map only.

**Process:** small branches named as in TASKS.md, `npm run check` before each commit, clear commit messages. Never push, merge, deploy or touch AWS without asking me. Use `npm install`, never `npm ci`. Never commit `.env*` files or `amplify_outputs.json`.

Start by proposing the visual direction in a few lines (type pairing, colour use, component list with props), then build task 1.
