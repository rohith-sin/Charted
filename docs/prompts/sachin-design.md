# Sachin (Developer 2): frontend, UI/UX and design system

**Responsibilities:**
- frontend development and UI/UX;
- the shared design system and components;
- application layout and navigation;
- authentication and onboarding screens;
- GPS consent and tracking controls;
- discovery celebration animations.

Paste everything below the line into Claude Code.

---

You are working on Charted, a mystery-based exploration game for India.
- **The map:** it starts greyed out, and undiscovered tourist destinations are `?` markers with their names and details hidden.
- **Discovery:** while the user explores (a consent-based GPS session), the server verifies when they walk into a place's radius, and the place is discovered automatically.
- **The reveal:** the fog clears around the place, the `?` flips into the real marker, and its name, photo, rarity, passport stamp, XP and badges unlock with a "New Discovery Unlocked" moment.
- **Beyond discovery:** users also earn badges and XP and share a yearly "Wrapped".

It should feel like a vintage explorer's atlas, a collectible travel passport, game achievements and Spotify Wrapped combined, and look premium. Tagline: *The world is yours to unlock.* It must never look like a travel booking site or a SaaS dashboard.

**Stack:** React 19, Vite, TypeScript (strict), React Router 7, plain CSS with custom properties, and AWS Amplify UI for sign-in.

I am **Sachin, Developer 2**. The team:
- **Rohith Singothu** (Developer 1, team lead): AWS, backend, auth, GPS verification.
- **Jeevan** (Developer 3): the map and the destination catalogue.
- **Devesh** (Developer 4): passport, achievements, XP, profiles and Wrapped.

The hackathon submission is due **Saturday 19 Dec 2026 at 22:00 IST**, so favour simple, solid work over abstractions.

## My responsibilities
- **Frontend development and UI/UX:** the overall look, feel and accessibility of the app.
- **Shared design system and components:** the tokens, fonts and `src/components/`. Every other lane builds only with what I provide.
- **Application layout and navigation:** the app shell, tab bar, desktop side rail, routes, page transitions, and the splash, 404 and error screens.
- **Authentication and onboarding screens:** welcome, themed sign-in and two-step onboarding.
- **GPS consent and tracking controls:** the consent sheet content and the always-visible "Exploring" indicator with Stop, as components Jeevan uses on the map.
- **Discovery celebration animations:** the "New Discovery Unlocked" overlay, mounted once in `AppShell`, which hosts Devesh's reward content.

## Read first
1. `TASKS.md`: the source of truth for scope, ownership, contracts and schedule.
2. **`docs/DESIGN.md`**, starting with "Product vision", **and all seven images in `docs/design-references/`**: open each one.
3. `src/styles/**`, `src/components/**`, `src/app/**`, `src/lib/useExploration.ts`, `src/features/welcome/**` and `src/features/onboarding/**`.

## Files I own
- `src/app/AppShell.tsx`, `src/app/router.tsx`, `src/app/fallbacks.tsx`;
- `src/styles/**`, `src/components/**`;
- `src/features/welcome/**`, `src/features/onboarding/**`;
- `index.html`, `public/**`.

## Files to avoid
- Rohith's: `amplify/**`, `shared/types.ts`, `shared/game/verify.ts`, `geo.ts`, `fog.ts`, `src/lib/**` (read `useExploration.ts` but don't edit it), `src/app/guards.tsx`, `scripts/**`, `docs/**`, `package.json`, `package-lock.json`.
- Jeevan's: `shared/catalogue/destinations.ts`, `src/features/map/**`.
- Devesh's: `shared/game/achievements.ts`, `shared/game/xp.ts`, `src/features/passport/**`, `achievements/**`, `profile/**`, `wrapped/**`, `rewards/**`.

If I need a change elsewhere, write it up for the owner instead.

## Design references
- **All of `docs/DESIGN.md`**, starting with **"What not to copy"**. It defines the vintage-atlas look, colour tokens, typography, components, navigation, and the "Discovery moment" sequence I build.
- **All seven mockups** show the tab bar, chips, cards and type scale:
  - `explore-map.jpg`, `destination-details.jpg`;
  - `passport.jpg`, `achievements.jpg`, `profile.jpg`, `wrapped.jpg`;
  - `friends.jpg` (optional).
- The mockups predate automatic discovery: never build a manual check-in button, never show an undiscovered place's name, and never draw state shapes or borders.

## Priorities
1. **By Friday 10:00 IST** (Jeevan and Devesh depend on it; merge this PR first):
   - **Tokens and fonts** from DESIGN.md: the parchment, ink, terracotta, sage, forest and gold palette with `-ink` text variants, earthy rarity colours, fog tokens, and Source Serif 4 with Inter. They replace the old maroon, marigold and teal.
   - **Components** from TASKS.md:
     - `Button`, `Chip`, `Card`, `Sheet`;
     - `ProgressBar`, `StatBlock`, `XpBadge`;
     - `Icon`, `EmptyState`, `ExploringIndicator`.
   - Restyle `RarityBadge` and `DemoBanner`.
   - Keep the component APIs small and documented with a short comment.
2. **App shell:** a tab bar with inline SVG icons (Explore, Discoveries, Achievements, Profile), safe areas, and a side rail from 900 px wide.
3. **Welcome page, themed sign-in and two-step onboarding.** The welcome page leads with the tagline, *The world is yours to unlock.*, and makes people curious in one screen. Keep the `saveProfile` call and its error messages exactly as they work now.
4. **Splash, 404 and error screens.**
5. **By Friday 18:00 IST, the exploration UI** (TASKS.md, Developer 2 task 7):
   - the animated "New Discovery Unlocked" overlay, driven by `useExploration().discoveries[0]` and mounted once in `AppShell`;
   - the consent sheet content;
   - the "Exploring" indicator with Stop;
   - tokens for the fog and the `?` marker.

## Acceptance criteria
- Works at 360 px wide with no sideways scroll, and at desktop width. Light ("atlas") and dark ("night atlas") themes both look intentional.
- Every control has a visible focus state and a 44 px touch target. Text contrast meets WCAG AA (use the `-ink` tokens for small text).
- Jeevan and Devesh can build their screens using only my components and tokens.
- The discovery overlay plays the DESIGN.md sequence, queues multiple discoveries, is a focus-trapped dialog, and under `prefers-reduced-motion` shows a simple fade with everything visible.
- The consent sheet explains what is checked, that positions are never stored, and that tracking runs only while the app is open. The "Exploring" indicator is visible on every tab while tracking.

## Testing requirements
- `npm run check` before every commit. It runs typecheck, lint, tests, build and the bundle-leak check.
- **In Chrome DevTools:**
  - device mode at 360 px and at desktop width;
  - *Rendering → Emulate prefers-color-scheme* (light and dark) and *prefers-reduced-motion*;
  - keyboard-only navigation through every screen.
- **Contrast:** check text contrast with the DevTools colour picker.
- **The overlay end to end, against my sandbox:** Start exploring, then set *More tools → Sensors → Location* next to a `?` (for example India Gate, 28.6129, 77.2295).

## Rules
- Mobile first: design at 360–430 px, then scale up.
- No new dependencies (ask Rohith if one seems essential). Icons are inline SVG.
- Never draw maps or borders. That's Jeevan's lane, and it uses Amazon Location's base map only.
- **Process:**
  - small branches named `feat/sachin-<topic>` (see TASKS.md), with clear commit messages;
  - never push, merge, deploy or touch AWS without asking me;
  - use `npm install`, never `npm ci`;
  - never commit `.env*` files or `amplify_outputs.json`.

Start by summarising how you'll translate DESIGN.md into tokens and components (token names and values, the component list with props), then build priority 1.
