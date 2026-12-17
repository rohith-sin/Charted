# Jeevan (Developer 3): map, Amazon Location and destinations

**Responsibilities:**
- the interactive MapLibre map;
- Amazon Location integration;
- mystery question-mark markers;
- Fog of War and colour reveal effects;
- live GPS visualization;
- the destination catalogue and photographs;
- destination details.

Paste everything below the line into Claude Code.

---

You are working on Charted, a mystery-based exploration game for India.
- **The map:** it starts greyed out, and undiscovered tourist destinations are `?` markers with their names and details hidden.
- **Discovery:** while the user explores (a consent-based GPS session), the server verifies when they walk into a place's radius, and the place is discovered automatically.
- **The reveal:** the fog clears around the place, the `?` flips into the real marker, and its name, photo, rarity, passport stamp, XP and badges unlock with a "New Discovery Unlocked" moment.

It should feel like an open-world game's map: mysterious, then rewarding when the colour comes back. Tagline: *The world is yours to unlock.* It must never look like a travel booking site or a SaaS dashboard.

**Stack:** React 19, Vite, TypeScript (strict), MapLibre GL JS 5 with Amazon Location Service maps (region ap-southeast-2), and AWS Amplify Gen 2.

I am **Jeevan, Developer 3**. The team:
- **Rohith Singothu** (Developer 1, team lead): AWS, backend, auth, GPS verification.
- **Sachin** (Developer 2): frontend, design system, layout and navigation.
- **Devesh** (Developer 4): passport, achievements, XP, profiles and Wrapped.

The hackathon submission is due **Saturday 19 Dec 2026 at 22:00 IST**, so favour simple, reliable work.

## My responsibilities
- **Interactive MapLibre map:** the Explore screen at `/`, limited to India, with zoom limits and visible attribution.
- **Amazon Location integration:** the base map from `mapStyleUrl()` with the India political view, and map tiles only.
- **Mystery `?` markers:** from `map.mysteries`, plus the flip into the real rarity-coloured marker on discovery.
- **Fog of War and the colour reveal:** the grey fog layer with clear circles around discoveries, and the reveal animation when a new place is discovered.
- **Live GPS visualization:** the user's dot and accuracy circle from `useExploration().position`, the distance to `?` markers, and the Start/Stop exploring control (using Sachin's consent sheet and indicator).
- **Destination catalogue and photographs:** 30–50 verified destinations with Wikimedia Commons photos and credits.
- **Destination details:** the place sheet for discovered places, and the minimal sheet for `?` places.

## Read first
`TASKS.md` (the source of truth for scope, ownership, contracts and schedule; note the "Scope change" section), then:
- `shared/types.ts` (`MysteryMarker`, `DiscoveredPlace`, `GameMap`);
- `shared/catalogue/**` and `shared/game/fog.ts`;
- `src/lib/config.ts`, `src/lib/useExploration.ts`, `src/lib/usePlayer.ts`;
- `src/features/map/**` and `src/features/rewards/CheckInReward.tsx`.

## Files I own
- `shared/catalogue/destinations.ts` (server-only);
- `src/features/map/**`, including `map.css` and any tests there.

## Files to avoid
- Rohith's: `amplify/**`, `shared/types.ts`, `shared/game/verify.ts`, `geo.ts`, `fog.ts`, `src/lib/**`, `src/app/guards.tsx`, `scripts/**`, `docs/**`, `package.json`, `package-lock.json`.
- Sachin's: `src/app/AppShell.tsx`, `router.tsx`, `fallbacks.tsx`, `src/styles/**`, `src/components/**`, `src/features/welcome/**`, `onboarding/**`, `index.html`, `public/**`.
- Devesh's: `shared/game/achievements.ts`, `shared/game/xp.ts`, `src/features/passport/**`, `achievements/**`, `profile/**`, `wrapped/**`, `rewards/**`.
- Frozen: `shared/catalogue/states.ts`.

If I need a change elsewhere (for example a new field in `shared/types.ts`), write it up for the owner.

## Design references
- **`docs/DESIGN.md`:**
  - "Product vision" (the feeling, the seven screens and the non-negotiables);
  - "What not to copy";
  - "The map";
  - "Grey unexplored areas";
  - "Mystery `?` markers";
  - "Discovered markers";
  - "Discovery moment".
- **Mockups in `docs/design-references/`:** `explore-map.jpg` and `destination-details.jpg`.
- The mockups predate automatic discovery. **Never build:**
  - the "Check In with GPS" button;
  - the pre-discovery name and photo ("Hampi Ruins · Nearby");
  - the state colouring.

  Undiscovered places show only "Undiscovered place", the state and the distance.

## Priorities
1. **Catalogue, by Friday 13:00 IST:** 30–50 destinations across at least 15 states and UTs, following the rules at the top of `destinations.ts` and in TASKS.md.
   - Coordinates come from each place's Wikidata item (property P625, public domain); record the Q-id. Re-check the 10 seed entries too.
   - Write short original blurbs: what the place is, with a touch of its history.
   - Ensure the rarity mix and the coast, mountain and Northeast coverage TASKS.md asks for.
   - Never rename an id.
2. **Photos:** add `image` to each destination from Wikimedia Commons (the Wikidata item's P18 image).
   - Only CC0, public-domain, CC BY or CC BY-SA files.
   - Copy `url`, `sourceUrl`, `credit` and `license` from the file page. Leave `image` out when unsure.
3. **Mystery map:** replace the temporary list in `MapPage.tsx` with MapLibre.
   - **Base map:** `mapStyleUrl()`, `INDIA_BOUNDS` and the zoom limits from `src/lib/config.ts`.
   - **Fog:** `fogOfWar(map.discovered, map.revealRadiusM)` as a grey `fill` layer inserted **before the style's first `symbol` layer**, so labels stay readable.
   - **Markers:** `?` markers and discovered markers that share a `markerId`, so the flip can be animated.
   - **The user's dot** with its accuracy circle.
   - **Attribution and key:** keep the attribution visible, and show a friendly message if `VITE_LOCATION_API_KEY` is empty.
   - **CSS:** import `maplibre-gl/dist/maplibre-gl.css` in this feature only.
4. **Controls and details:**
   - Start/Stop exploring, with Sachin's consent sheet first.
   - No check-in button.
   - Tapping a `?` shows only "Undiscovered place" and the distance.
   - Tapping a discovered marker opens Sachin's `Sheet` with the photo and credit, name, state, rarity, XP, blurb and discovery date.
   - A list view toggle for accessibility.

## Acceptance criteria
- The map opens on India within about 3 seconds on a normal 4G phone and can't be panned far outside India.
- No boundary GeoJSON or drawn borders anywhere: the base map provides them.
- Discovery works end to end: Start exploring, then set a DevTools location next to a `?`. The fog clears, the marker flips and the overlay appears.
- Road and place labels stay readable under the fog.
- No destination name, id or blurb reaches the app bundle (`npm run check:bundle` passes).
- Every photo has a visible credit linked to its Commons page.

## Testing requirements
- `npm run check` before every commit. It runs typecheck, lint, tests, build and the bundle-leak check.
- `npm test` validates every catalogue entry (unique, well-formed ids; coordinates inside India's bounding box; valid state, category and rarity; radius 100–3000 m; non-empty name and blurb).
- After any catalogue change, **redeploy your sandbox** (`npx ampx sandbox --identifier jeevan --profile charted --once`) so your backend knows the new places.
- **Discovery end to end:** in Chrome DevTools, open *More tools → Sensors* and set *Location* next to a `?`. Never add a bypass.
- **Tile requests:** count them in the Network tab (filter `tiles`) during a typical session, and report the count before enabling hillshade or contours.

## Rules
- **Never add state, district or country boundary data (GeoJSON, shapefiles, images) and never draw borders.** Borders come only from Amazon Location's India political view. This is a legal requirement.
- **Map tiles only:** don't fetch places, routes or geocoding from Amazon Location. They cost money, and everything else comes from our catalogue.
- **Atlas styling** stays within Amazon Location's options. `terrain=Hillshade` and `contour-density` add billed tiles, so ask Rohith before enabling them. A graticule and a compass rose are fine; boundaries are not.
- **The catalogue is server-only.** Never import `shared/catalogue/destinations` (or `shared/game/achievements`) from `src/`. The map gets everything from `useReadyPlayer().map`.
- No new dependencies without asking Rohith.
- **Process:**
  - small branches named `feat/jeevan-<topic>` (see TASKS.md);
  - never push, merge, deploy or touch AWS without asking me;
  - use `npm install`, never `npm ci`;
  - never commit `.env*` files or `amplify_outputs.json`.

Start by listing the destinations you plan to add (name, state, category, rarity) for my review, then build.
