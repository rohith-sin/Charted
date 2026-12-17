# Developer 3: maps and destination catalogue

Paste everything below the line into Claude Code.

---

You are working on Charted. Charted is a mystery-based exploration game for India: the map starts greyed out, undiscovered tourist destinations are `?` markers with their names and details hidden, and while the user explores (a consent-based GPS session) the server verifies when they walk into a place's radius and the place is discovered automatically: the fog clears around it, the `?` flips into the real marker, and its name, photo, rarity, passport stamp, XP and badges unlock with a "New Discovery Unlocked" moment. Stack: React 19, Vite, TypeScript (strict), MapLibre GL JS 5 with Amazon Location Service maps (region ap-southeast-2), AWS Amplify Gen 2. Four developers work in parallel; I am Developer 3 and own the map and the destination catalogue. The hackathon submission is due Saturday 19 Dec 2026 at 22:00 IST, so favour simple, reliable work.

Read `TASKS.md` first (the source of truth for scope, ownership, contracts and schedule; note the "Scope change" section), then:
- `shared/types.ts` (`MysteryMarker`, `DiscoveredPlace`, `GameMap`);
- `shared/catalogue/**`;
- `shared/game/fog.ts`;
- `src/lib/config.ts`, `src/lib/useExploration.ts`, `src/lib/usePlayer.ts`;
- `src/features/map/**` and `src/features/rewards/CheckInReward.tsx`;
- **`docs/DESIGN.md`** ("What not to copy", "The map", the fog, the markers, "Discovery moment") and the images `docs/design-references/explore-map.jpg` and `destination-details.jpg`.

**Design:** read `docs/DESIGN.md` before building any screen, starting with its "What not to copy" section. It defines the vintage-atlas look, tokens, fonts and components, and the seven mockups in `docs/design-references/` show the target. The mockups predate automatic discovery, so never build a manual check-in button, never show an undiscovered place's name, and never draw state shapes or borders. In particular, the mockup's "Check In with GPS" button, its pre-discovery name and photo, and its state colouring are not to be built.

**My files:** `shared/catalogue/destinations.ts` and `src/features/map/**` (including any `map.css` there). Do not edit anything else. If I need a change elsewhere (for example a new field in `shared/types.ts`), write it up for the owner.

**Priority order:**
1. **Catalogue, by Friday 13:00 IST:** 30–50 destinations across at least 15 states and UTs, following the rules at the top of `destinations.ts` and in TASKS.md. For each one, get coordinates from its Wikidata item (property P625, public domain) and record the Q-id. Re-check the 10 seed entries too. Write short original blurbs. Ensure the rarity mix and the coast, mountain and Northeast coverage TASKS.md asks for. `npm test` validates every entry. Never rename an id.
2. **Photos:** add `image` to each destination from Wikimedia Commons (the Wikidata item's P18 image). Only CC0, public-domain, CC BY or CC BY-SA files, with `url`, `sourceUrl`, `credit` and `license` copied from the file page. Leave `image` out when unsure.
3. **Mystery map:** replace the temporary list in `MapPage.tsx` with MapLibre.
   - **Base map:** `mapStyleUrl()` (Amazon Location Standard style with `political-view=IND`), `INDIA_BOUNDS` and the zoom limits from `src/lib/config.ts`.
   - **Fog:** `fogOfWar(map.discovered, map.revealRadiusM)` from `shared/game/fog.ts` as a grey `fill` layer inserted **before the style's first `symbol` layer**, so labels stay readable.
   - **Markers:** `?` markers from `map.mysteries` and rarity-coloured markers from `map.discovered` (same `markerId`, so animate the flip). The user's dot from `useExploration().position`.
   - **Attribution and key:** keep the attribution visible, and show a friendly message if `VITE_LOCATION_API_KEY` is empty.
   - **CSS:** import `maplibre-gl/dist/maplibre-gl.css` in this feature only.
4. **Controls:**
   - Start/Stop exploring with the consent sheet first (`useExploration`).
   - No check-in button.
   - Tapping a `?` shows only "Undiscovered place" and the distance; tapping a discovered marker opens Developer 2's `Sheet` with the photo and credit, name, state, rarity, blurb and date.
   - A list view toggle for accessibility.

**Hard rules:**
- **Never add state, district or country boundary data (GeoJSON, shapefiles, images) and never draw borders.** Borders come only from Amazon Location's India political view. This is a legal requirement.
- Don't fetch places, routes or geocoding from Amazon Location; only map tiles (they cost money; everything else comes from our catalogue).
- **Atlas styling** stays within Amazon Location's options: `terrain=Hillshade` and `contour-density` add tiles that cost money. Measure tile requests, then ask Developer 1 before enabling them. A graticule (latitude and longitude lines) and a compass rose are fine; boundaries are not.
- **The catalogue is server-only.** Never import `shared/catalogue/destinations` (or `shared/game/achievements`) from `src/`: lint blocks it and `npm run check` fails if a place's name reaches the bundle. The map gets everything from `useReadyPlayer().map`. After changing the catalogue, redeploy your sandbox so your backend knows the new places.
- No new dependencies without asking Developer 1.
- Test discovery with Start exploring plus Chrome DevTools → Sensors → Location set next to a `?`. Never add a bypass.

**Process:** small branches named as in TASKS.md, `npm run check` before each commit. Never push, merge, deploy or touch AWS without asking me. Use `npm install`, never `npm ci`. Never commit `.env*` files or `amplify_outputs.json`.

Start by listing the destinations you plan to add (name, state, category, rarity) for my review, then build.
