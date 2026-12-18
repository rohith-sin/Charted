# District atlas pilot

The app runs in a mobile browser on Android. Use the setup in [SETUP.md](SETUP.md) and the existing Amazon Location key in .env.local. Deploy the branch's Amplify sandbox before testing so amplify_outputs.json, the getMap schema and the Lambda catalogue agree. Use the existing deployment instructions for MARKER_SECRET and sync the merged catalogue with npm run sync:catalogue after deployment. No additional paid API is required for the district overlay. Existing AWS usage charges still apply.

## Coverage

The tracked area is Coimbatore in Tamil Nadu, India. Only sites assigned to tracked districts count toward regional totals. Other catalogue entries remain available for the existing passport and stamp rewards. State and country badges describe completion of the current tracked subset. Adding more sites changes the denominator and leaves already earned awards in place.

The map requests [Tamil Nadu districts](https://github.com/datta07/INDIAN-SHAPEFILES/blob/master/STATES/TAMIL%20NADU/TAMIL%20NADU_DISTRICTS.geojson) only when a relevant viewport is reached. For a pinned deployment, review licensing and data vintage, download the GeoJSON to public/tn-districts.geojson and test it before publishing. The loader tries this file before the upstream copy. MapLibre simplifies and tiles the state dataset locally. A missing dataset leaves the progress sheet accessible. Tan districts have no catalogue. Do not interpret them as zero progress.

## Coordinate references

- [Marudhamalai Temple](https://mapcarta.com/W128976277) and [district tourism](https://coimbatore.nic.in/tourist-place/arulmigu-subramaniaswamy-temple-maruthamalai/)
- [Adiyogi at Isha Yoga Center](https://en.wikipedia.org/wiki/Adiyogi_Shiva_bust)
- [Perur Pateeswarar Temple](https://en.wikipedia.org/wiki/Perur_Pateeswarar_Temple)
- [Valparai town centre](https://en.wikipedia.org/wiki/Valparai)
- [Aliyar Dam](https://en.wikipedia.org/wiki/Aliyar_Reservoir) and [district tourism](https://coimbatore.nic.in/tourist-place/aliyar-dam/)
- [Monkey Falls](https://mapcarta.com/N4290499790) and [district tourism](https://coimbatore.nic.in/tourist-place/kavi-aruvi-monkey-falls/)

Mapcarta coordinates use OpenStreetMap contributor data. Check visitor access and safe entry points in the field before launch. The 100 m zones are point-based. Large attractions may need a different anchor or radius.

## Verification

1. Run npm run dev, sign in and open the Coimbatore shortcut. Simulate visit records a local timestamp without sending a GPS fix or writing an award to AWS. Reload to check persistence. Clear the dev-atlas: entry for the account in browser local storage to reset. This preview covers regional milestones and First Steps. It does not grant XP.
2. Confirm 16.67%, 33.33%, 50% and 100% at visits one, two, three and six. Check the achievements tab, the district outline, the adjacent untracked districts and the legend. Filter controls only change visible sites.
3. On HTTPS or localhost, allow GPS and start exploration. Check the continuous camera flight, gestures, recenter, denial and stopping when hidden. Use browser geolocation emulation with a test account to exercise the real backend. Existing speed and rate checks apply.
4. Build with npm run build and use npm run preview. Load once online, allow service worker installation and go offline. A valid cached sign-in and available browser storage are needed. Saved progress is read-only offline. Map tiles and new verifications require network access.
5. Run npm run check. The bundle scan rejects debug controls, simulator storage keys and private catalogue content.

## Main files

- shared/catalogue/atlas.ts holds the regional hierarchy, attraction data, thresholds and progress functions.
- shared/game/achievements.ts and verify.ts feed the existing transactional Lambda award path. Visit.visitedAt and UserAchievement.unlockedAt provide history.
- amplify/data/resource.ts and amplify/functions/check-in/game-map.ts publish names and categories for the pilot only through the existing unvisited marker field.
- src/features/map contains the MapLibre camera, district overlays, sheet, controls and dev simulation.
- src/lib/player.tsx restores account snapshots. src/pwa/sw.js and vite.config.ts cache the application shell.
