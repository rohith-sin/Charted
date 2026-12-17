# Developer 3: maps and destination catalogue

Paste everything below the line into Claude Code.

---

You are working on Charted, a gamified travel app for India: users visit real places, check in with GPS, and collect passport stamps. Stack: React 19, Vite, TypeScript (strict), MapLibre GL JS 5 with Amazon Location Service maps (region ap-southeast-2), AWS Amplify Gen 2. Four developers work in parallel; I am Developer 3 and own the map and the destination catalogue. The hackathon submission is due Saturday 19 Dec 2026 at 22:00 IST, so favour simple, reliable work.

Read `TASKS.md` first (the source of truth for scope, ownership, contracts and schedule), then `shared/types.ts`, `shared/catalogue/**`, `src/lib/config.ts`, `src/lib/geolocation.ts`, `src/lib/checkInMessages.ts`, `src/features/map/**` and `src/features/rewards/CheckInReward.tsx`.

**My files:** `shared/catalogue/destinations.ts` and `src/features/map/**` (including any `map.css` there). Do not edit anything else. If I need a change elsewhere (for example a new field in `shared/types.ts`), write it up for the owner.

**Priority order:**
1. **Catalogue, by Friday 13:00 IST:** 30–50 destinations across at least 15 states and UTs, following the rules at the top of `destinations.ts` and in TASKS.md. For each one, get coordinates from its Wikidata item (property P625, public domain) and record the Q-id. Re-check the 10 seed entries too. Write short original blurbs. Ensure the rarity mix and the coast, mountain and Northeast coverage TASKS.md asks for. `npm test` validates every entry. Never rename an id.
2. **Map:** replace the temporary list in `MapPage.tsx` with MapLibre. Use `mapStyleUrl()` (Amazon Location Standard style with `political-view=IND`), `INDIA_BOUNDS` and the zoom limits from `src/lib/config.ts`. Destinations are a GeoJSON source with circle or symbol layers coloured by rarity tokens; collected pins filled, uncollected outlined. Keep the attribution visible. Show a friendly message if `VITE_LOCATION_API_KEY` is empty. Import `maplibre-gl/dist/maplibre-gl.css` in this feature only.
3. **Destination sheet:** tap a pin to open Developer 2's `Sheet` component with details and the check-in button. Keep the existing check-in flow unchanged: `bestPosition()` → `checkIn(toCheckInInput(...))` → on `VERIFIED` call `refresh()` and render `<CheckInReward destination result onClose />`, otherwise show `checkInMessage(result)`.
4. **Near me** (asks for location only when tapped) and a **list view** toggle for accessibility.

**Hard rules:**
- **Never add state, district or country boundary data (GeoJSON, shapefiles, images) and never draw borders.** Borders come only from Amazon Location's India political view. This is a legal requirement.
- Don't fetch places, routes or geocoding from Amazon Location; only map tiles (they cost money; everything else comes from our catalogue).
- No new dependencies without asking Developer 1.
- Test check-ins with Chrome DevTools → Sensors → Location set to a destination's coordinates. Never add a bypass.

**Process:** small branches named as in TASKS.md, `npm run check` before each commit. Never push, merge, deploy or touch AWS without asking me. Use `npm install`, never `npm ci`. Never commit `.env*` files or `amplify_outputs.json`.

Start by listing the destinations you plan to add (name, state, category, rarity) for my review, then build.
