# Charted design system

The visual direction for every screen. The seven mockups in [`design-references/`](design-references/) are the target look. Match their mood, layout and detail, and follow this document where they disagree with it.

> **The references are illustrations, not specs.** They were drawn before the mystery-exploration loop was decided, so a few things in them must **not** be built. Read [What not to copy](#what-not-to-copy) first.

| Reference | Screen | Route | Owner |
|---|---|---|---|
| [`explore-map.jpg`](design-references/explore-map.jpg) | Explore (map home) | `/` | Jeevan, using Sachin's components |
| [`destination-details.jpg`](design-references/destination-details.jpg) | Place sheet over the map | `/` (sheet) | Jeevan |
| [`passport.jpg`](design-references/passport.jpg) | Travel Passport / Discoveries | `/passport` | Devesh |
| [`achievements.jpg`](design-references/achievements.jpg) | Achievements | `/achievements` | Devesh |
| [`profile.jpg`](design-references/profile.jpg) | Profile (Me) | `/me`, and `/u/:handle` for the public version | Devesh |
| [`wrapped.jpg`](design-references/wrapped.jpg) | Charted Wrapped | `/wrapped` | Devesh |
| [`friends.jpg`](design-references/friends.jpg) | Friends | none yet: **optional**, only after checkpoint 2 | Rohith (backend), Devesh (screen) |

Sachin (Developer 2) owns the tokens (`src/styles/tokens.css`) and the shared components (`src/components/`). Everyone else uses them and never hard-codes colours or fonts.

---

## What not to copy

These rules come from `TASKS.md` and override the mockups.

1. **No manual check-in.** The "Check In with GPS" button in `destination-details.jpg` is replaced by **automatic discovery** (see [Discovery moment](#discovery-moment)). The place sheet never has a check-in button.
2. **No names for undiscovered places, anywhere.**
   - `destination-details.jpg` shows "Hampi Ruins · Nearby · 140 m away" with a photo before it's collected. In Charted, an undiscovered place is a **`?`** with only "Undiscovered place" and the distance.
   - `passport.jpg` labels locked stamps "CHETTINAD" and "GOKARNA COAST". Locked stamps show **`?`** and the state name only.
   - Search, filters and lists never surface undiscovered places by name. The app doesn't even have the names: they arrive only through `getMap` after discovery.
3. **No boundary drawing of our own.** `explore-map.jpg`, `profile.jpg` and `friends.jpg` fill and outline Indian states, and `passport.jpg` uses state silhouettes. We **never** draw state, district or country shapes. That's a legal requirement: borders come only from Amazon Location's India political view.
   - Show state progress as **text, numbers and bars**: "Karnataka · 2/5", progress bars, chips.
   - Show places as **markers on the Amazon Location map**.
   - The profile's mini map becomes a small, non-interactive Amazon Location map with discovered markers, or a stats card without a map.
4. **Numbers in the mockups are made up**, including "180 destinations", "48 badges", "28 states", "Unlocked by 4% of explorers" and "Level 12 · Cartographer". Use our real data:
   - 30–50 destinations, 36 states and UTs;
   - badge names and counts from `map.achievements`;
   - titles from `titleForLevel()`.

   We have no global statistics, so drop "Unlocked by X% of explorers" or replace it with the badge's rarity.
5. **Friends and leaderboards are optional.** Don't build `friends.jpg` before checkpoint 2. Even then, no state-filled comparison maps (rule 3); compare with bars and numbers.
6. **The people in the mockups are fictional.** Don't reuse their faces or names. Use the user's initials in a circle; we don't store profile photos.
7. **Category chips:** the mockup shows Heritage, Peaks, Coast and Trails. Our categories are Heritage, Mountain, Coast, Spiritual, Wildlife and City. Label Mountain as "Peaks" if you like; there's no "Trails".

---

## Aesthetic: a vintage explorer's atlas

Charted should feel like a field atlas carried on a journey across India: **parchment pages, inked maps, embroidered patches, rubber passport stamps and hand-tinted photos**, but crisp and modern to use. It's warm, calm and tactile, never cartoonish or neon.

- **Paper, not glass.** Backgrounds are warm parchment, and cards are slightly lighter paper with a hairline border. No glassmorphism, no saturated gradients.
- **Ink and earth.** Text is dark olive-black ink. Accents are earth pigments: terracotta, sage, forest green and aged gold.
- **Cartographic details, used sparingly:**
  - faint latitude and longitude lines with small degree labels;
  - a compass rose;
  - topographic contour patterns on hero banners (`profile.jpg`'s Wrapped banner, `wrapped.jpg`'s background).
- **Crafted objects:**
  - badges look like **embroidered patches** (stitched rims, thread texture);
  - stamps look like **inked rubber stamps** (scalloped or postal edges, slight misregistration, a "VISITED" cancellation mark);
  - photos sit in **white-bordered prints**, slightly rotated and overlapping (`wrapped.jpg`, `passport.jpg`).
- **Calm motion** that feels physical: things are stamped, flipped, unfolded and revealed, never bounced or spun.

---

## Colour tokens

Sampled from the references. Sachin maps these into `src/styles/tokens.css`. The current token *names* can stay (`--bg`, `--surface`, `--ink`, ...); this table gives the new values plus a few new tokens. The old maroon, marigold and teal brand colours are replaced.

### Surfaces and ink

| Token | Light | Use | Sampled from |
|---|---|---|---|
| `--bg` (parchment) | `#F8F4E9` | Page background | every screen |
| `--surface` (paper) | `#FBF7EC` | Cards, sheets, tab bar | cards, tab bar |
| `--surface-2` (aged paper) | `#F4EBDA` | Featured or dashed cards, selected rows, chip fills | the "Recently unlocked" card |
| `--line` | `#D9D0BE` | Card borders, dividers | tile edges |
| `--stitch` | `#C0B6A3` | Dashed "stitched" borders | featured card |
| `--ink` | `#2E2E25` | Headings, body text | titles |
| `--ink-2` | `#6F6A5D` | Secondary text, captions | subtitles |
| `--track` | `#E7D9C6` | Progress bar track, active tab pill | XP bar track |

### Accents

| Token | Value | Use | Contrast |
|---|---|---|---|
| `--terracotta` | `#C95C33` | Primary buttons, `?` and discovered markers, XP chips, key numbers | White text on it is 4.15:1 (large or bold text only) |
| `--terracotta-ink` | `#A94E2C` | Terracotta **text** on parchment; button fill when text is small | 5.0:1 on parchment, 5.1:1 under cream text ✓ |
| `--terracotta-wash` | `#F4DCCE` | Reward chip background ("+250 XP"), selected filter | |
| `--sage` | `#7A8A67` | Progress fills, selected chips, "verified" ticks | Don't put small text on it |
| `--sage-ink` | `#5E6E4E` | Sage text; chip fill under white text | 5.0:1 / 5.5:1 ✓ |
| `--forest` | `#404F3D` | Hero backgrounds (Wrapped, the profile banner) | Cream text 7.8:1 ✓ |
| `--forest-2` | `#555E43` | Banner variant, topo-line tint | |
| `--gold` | `#BE934C` | Legendary accents, gold progress | Decorative only |
| `--gold-ink` | `#7A6331` | Legendary **text** | 5.2:1 on parchment ✓ |
| `--danger` | `#B3261E` | Errors | |

**Rule:** accents like terracotta, sage and gold are for shapes, fills and large numbers. Small text uses the matching `-ink` token. The mockups use the lighter versions for small text, which fails WCAG AA.

### Rarity (stamps, badges, marker rings)

Earthy, distinguishable, and each paired with a text label (never colour alone). These are **shape colours**: stamp ink, patch fills and marker rings. Only Rare (6.7:1) is dark enough for small text. Common (3.3:1), Uncommon (4.2:1) and Epic (4.4:1) need `--ink` or a darker shade for labels under 18 px.

| Rarity | Token | Value |
|---|---|---|
| Common | `--r-common` | `#8C8576` (pewter) |
| Uncommon | `--r-uncommon` | `#5E7D4F` (sage-green) |
| Rare | `--r-rare` | `#2F5D62` (deep teal-green, like the "Deccan" patch) |
| Epic | `--r-epic` | `#B5562F` (terracotta) |
| Legendary | `--r-legendary` | `#B08A3E` (aged gold) |

### Map and fog

| Token | Value | Use |
|---|---|---|
| `--fog` | `rgb(120 116 104 / 0.55)` | Fog over unexplored areas: warm grey, about 55% opaque |
| `--fog-edge` | `#8C8576` | Optional thin inner glow or dashed edge of a revealed circle |
| `--marker-mystery` | `--terracotta` | `?` marker fill |
| `--you` | `#2F5D62` | The user's location dot and accuracy ring |

### Dark mode ("night atlas")

The references are light only. Dark mode keeps the same pigments on a dark map-room palette:
- `--bg #1D211B`, `--surface #252A22`, `--surface-2 #2E3429`, `--line #3B4236`;
- `--ink #EFE8D8`, `--ink-2 #B8B09E`;
- the accents stay, but use `-wash` fills sparingly.

The map uses Amazon Location's `color-scheme=Dark`. Check contrast again for every pair.

---

## Typography

| Role | Font | Weight | Seen in |
|---|---|---|---|
| Display and headings | **Source Serif 4** (Google Fonts) | 600–700, `opsz` auto | "Travel Passport", "Achievements", place names, Wrapped titles |
| Body and UI | **Inter** (already loaded) | 400 / 500 / 600 | Labels, buttons, chips, numbers |
| Small caps labels | Inter 500, `letter-spacing: 0.08em`, uppercase | | "RECENTLY UNLOCKED", "CHARTED · 2026", "DESTINATIONS DISCOVERED" |

The mockups use a bookish transitional serif for headings and a clean sans for UI. Source Serif 4 is a free, close match. Sachin may choose another open-licence serif (for example Libre Caslon Text or Lora) but must keep the pairing: serif headings, sans UI. Replace `Outfit` in `index.html` and `--font-display`.

**Scale (mobile):**
- Display 34/40 serif 700: page titles.
- H2 26/32 serif 600: section titles ("Tamil Nadu · 8/12").
- H3 20/26 serif 600: card titles.
- Body 16/24 Inter.
- Small 14/20 Inter.
- Caption 12/16 Inter 500 caps.

Big statistics ("18", "34 Places") use serif 700 at 40–56 px, with `font-variant-numeric: tabular-nums` for counters.

---

## Surfaces, texture and detail

- **Parchment background:** a flat `--bg`, optionally with a very subtle paper-grain noise. That's an inline SVG `feTurbulence` or a tiny tiled PNG under 8 KB in `public/`, at 3–5% opacity. Never a large photo texture.
- **Cards:** `--surface`, a 1 px `--line` border, radius 14–16 px, and a soft shadow (`0 1px 2px rgb(46 46 37 / 0.06), 0 6px 18px rgb(46 46 37 / 0.06)`).
- **Featured card** ("Recently unlocked", the Wrapped badge card): `--surface-2` with an **inset dashed stitch border** (`outline: 1.5px dashed var(--stitch); outline-offset: -10px`).
- **Torn-paper card** (Wrapped stats): a deckled edge via an SVG mask or `clip-path`. Optional polish.
- **Topographic pattern** on dark hero surfaces: an inline SVG of contour lines at 10–15% opacity (`profile.jpg` banner, `wrapped.jpg`).
- **Photo prints:** a 6–8 px white border, a small shadow, rotated −3° to +4°, overlapping.
- **Postage-stamp detail:** a small scalloped "stamp" graphic in the corner of banners (`profile.jpg`).
- **Graticule:** faint latitude and longitude lines with degree labels (`20° N`, `76° E`) on the map. That's an optional MapLibre line layer generated in code: lines of latitude and longitude only, never boundaries.

---

## Navigation and layout

### Mobile (360–430 px, the primary target)
- **Bottom tab bar:** inline SVG line icons above labels; the active tab uses an ink icon with a soft `--track` pill behind it (`passport.jpg`, `friends.jpg`). Height 64 px plus the safe area.
- **Tabs for the MVP (4):**

  | Tab | Route | Icon |
  |---|---|---|
  | **Explore** | `/` | compass |
  | **Discoveries** | `/passport` | folded map |
  | **Achievements** | `/achievements` | rosette |
  | **Profile** | `/me` | person |

  Add **Friends** (people icon) between Achievements and Profile only if friends ship. Routes stay as they are; only the labels change.
- **Page header:** a large serif title on the left (34 px) with a subtitle line ("14 of 48 badges unlocked"); actions such as settings or "+ Invite" on the right as icons or text links.
- **Sheets:** the map screens use a bottom sheet with a grab handle (`explore-map.jpg`, `destination-details.jpg`).

### Desktop (≥ 900 px)
- **Side navigation:** the tab bar becomes a left side rail (icons and labels, 88 px) or a 240 px sidebar with the Charted wordmark.
- **Explore:** the map fills the remaining width. The bottom sheet becomes a **360–400 px panel** docked on the left of the map (or the right), scrolling independently.
- **Other pages:** content is centred at most 960 px wide. Grids widen: badges go 2 → 3–4 columns, stamps 3 → 5–6.
- **Wrapped:** a centred 9:16 card (at most about 420 px wide) on a forest background, with arrow-key and click navigation.

### Shared components (Sachin, `src/components/`)

| Component | Looks like | Used in |
|---|---|---|
| `Button` (primary, secondary, ghost) | Primary: a `--terracotta-ink` fill, cream text, 12 px radius, 48–52 px tall. Secondary: a paper fill with a `--line` border. | Everywhere |
| `Chip` (filter or toggle) | Pill, `--line` border; selected: a `--sage-ink` fill with white text, or `--terracotta-wash` | Achievements, Passport and Explore filters |
| `Card` (default, featured, dark) | See Surfaces | Everywhere |
| `Sheet` | A bottom sheet on mobile, side panel on desktop; grab handle, closes on Escape and the backdrop, focus-trapped | Map |
| `ProgressBar` | 8 px rounded, `--track` with a `--sage` fill (or a rarity colour) | XP, states, badge progress |
| `StatBlock` | A big serif number with a small label underneath; dividers between blocks | Profile, Explore sheet, Wrapped |
| `XpBadge` | Terracotta pill "LVL 12" with a rosette icon, plus a thin XP bar | Explore search row, Profile |
| `RarityBadge` | A rarity-coloured dot or text label | Badges, stamps, sheets |
| `Icon` | Inline SVG line icons, 1.75 px stroke, 24 px | Tabs, chips, actions |
| `EmptyState` | A small engraved-style illustration (compass or open map), a serif line and a button | Every list at 0 |
| `DemoBanner` | A slim forest-green strip: "Demo account: simulated discoveries" | Whenever `isDemo` |
| `ExploringIndicator` | A floating pill: pulsing sage dot, "Exploring", Stop | Map and all tabs while tracking |
| `DiscoveryOverlay` | See [Discovery moment](#discovery-moment) | Mounted once in `AppShell` |

---

## The map (Explore)

Reference: `explore-map.jpg`, `destination-details.jpg`.

- **Base map:** Amazon Location `Standard` with `political-view=IND`, through `mapStyleUrl()`.
  - For the atlas look, try `terrain=Hillshade` and `contour-density=Low` (both supported by the Standard style) and a light parchment colour adjustment in code.
  - Each option fetches extra tiles, so **check tile counts in DevTools first and ask Rohith before enabling**; tiles are billed.
  - Never replace the base map's borders or draw our own.
- **Top bar:** a search field ("Search your discoveries") that searches **discovered places only**, plus the `XpBadge`. Category chips underneath filter **discovered** markers; mysteries have no category.
- **Controls:** a round paper button for **north / compass** and one for **locate me** (bottom right), and a decorative compass rose (bottom left) at low zoom.
- **Bottom sheet:**
  - **Collapsed:** "**8 States Charted**" with "N of M places discovered", and two cards for the most recent discoveries (photo thumbnail, name, state, verified tick or "+XP" chip).
  - **Expanded:** the list view.
- **The user's location:** a `--you` dot with a translucent accuracy circle, shown only while exploring.

### Grey unexplored areas (the fog)
- **Source:** `fogOfWar(map.discovered, map.revealRadiusM)` from `shared/game/fog.ts`, one GeoJSON polygon. It's grey everywhere, with a clear 3 km circle around each discovered place.
- **Style:** a `fill` layer in `--fog` (warm grey, about 55% opacity). Insert it **before the style's first `symbol` layer**, so road names, place names and labels stay **readable on top of the fog**. Navigation must always work.
- **Edge (optional):** a `line` layer on the same source in `--fog-edge` at 1 px, 40% opacity, which gives revealed areas a crisp "cut out of the fog" edge.
- **Colour:** discovered areas show the base map in full colour, so the contrast between grey and colour is the reward.

### Mystery `?` markers
- **Shape:** a terracotta map pin (`--marker-mystery`) with a **cream serif "?"**, a thin cream ring and a soft shadow. It's the same silhouette as a discovered pin, so the flip reads clearly.
- **Idle:** a subtle "breathing" scale (1 → 1.06 → 1, 3 s), disabled under reduced motion.
- **Nearby:** when `nearestMysteryM` is under about 1 km for that marker, show a faint pulsing ring.
- **Tap:** a small sheet saying "**Undiscovered place**", the state name ("somewhere in Karnataka") and "**~420 m away**" (while exploring). Optionally a hint: "Explore within 300 m to discover it". **No name, photo, rarity, category or XP.**

### Discovered markers
- **Shape:** a terracotta pin with a white category glyph (temple, peak, wave, ...) and a **rarity-coloured ring**. A tiny ✓ is optional.
- **Tap:** opens the **place sheet** (`destination-details.jpg`, adapted):
  - a large photo with a credit line under it ("Photo: Author · CC BY-SA 4.0", linked to `sourceUrl`);
  - the serif name, then "Locality, State";
  - a stamp roundel on the right;
  - chips: rarity, category, "+XP earned";
  - "Discovered 12 Dec 2026";
  - the blurb;
  - **no buttons except Close and Share.**

---

## Discovery moment

This replaces the check-in flow and is the heart of the game. `useExploration().discoveries[0]` triggers it, the overlay is mounted once in `AppShell`, and Sachin owns the choreography.

**Sequence:** about 5 s, skippable by tapping anywhere or pressing **Skip**, then waits for Continue. Every time below lives in one table, `DISCOVERY_TIMELINE` (`src/lib/discoveryTimeline.ts`), which the overlay passes to CSS as `--t-*` custom properties and `CheckInReward` uses for the XP count.

| Step | Time | What happens |
|---|---|---|
| 1. Fog | 0.15–2.2 s | The paper card rises with the photo print under fog: drifting clouds and a faint `?`. The clouds part outward while the photo sharpens from a blurred, washed-out state. A haptic tap where supported (`navigator.vibrate?.(30)`). |
| 2. Landmark | 1.7–2.4 s | The print scales up slightly with a warm glow; "New landmark unlocked", the serif name, locality and state, the rarity and UNESCO chips, then the blurb fade in. |
| 3. Stamp | 2.55–3.2 s | The passport stamp is **inked** onto the card: a round entry stamp in the rarity colour with the name, the place, the category glyph and the date ("18 DEC 2026"), worn by an SVG ink filter, landing at scale 1.55 → 1 with a slight turn and an ink-bleed halo. |
| 4. XP | 3.15–4.1 s | `+250 XP` counts up while the total counts from the old value to the new one ("1,490 XP, was 1,240"), the level bar fills, then a single glow. |
| 5. Notification | 4.25–4.8 s | "**Destination discovered!**" drops in at the top (sticky, so it stays in view on phones) with a gold medal, a spark burst and one sheen: the name, the XP and any badges. The level-up line and each unlocked badge (as a patch) arrive with it. |
| 6. Actions | 4.8 s | **Continue** (focused) and **View in passport**. |
| 7. Map | after Continue | Back on the map, the camera flies to the place and a disc of fog over it **dissolves outward** (3 km, with a glowing edge) round the new pin. |

- **Rewards are never at stake:** the server stores the stamp and XP before the overlay opens and refuses a second award for a place already collected (`ALREADY_COLLECTED`); `applyDiscovery()` ignores a place already in the map. Skipping or closing early loses nothing.
- **Reduced motion:** no fog, thump, count-up or map fog. The card is simply there with everything visible.
- **Several discoveries at once:** they queue; Continue shows the next, and the map clears their fog one after another.
- **Off the map tab:** steps 1–6 now; the map's step 7 plays when Explore is next opened.
- **Accessibility:** the overlay is a focus-trapped dialog, announced as "New discovery unlocked: Taj Mahal, Uncommon, plus 250 XP".

---

## Passport stamps

Reference: `passport.jpg`. Route `/passport`, titled "Travel Passport". It's the "Discoveries" tab.

- **Page:** a parchment page with a stitched **binding edge** down the left (a dashed vertical line), and the title "Travel Passport" with "N of M stamps collected" and a progress bar.
- **Filters:** a search field over **discovered** places, and chips **All · Discovered · Undiscovered**.
- **Layout:**
  - grouped by state as "**Tamil Nadu · 2/5**" (serif H2), with real counts from `map.discovered` and `map.mysteries`;
  - a grid of 3 columns on mobile, 5–6 on desktop.
- **Discovered stamp:**
  - an inked rubber stamp in its **rarity colour**;
  - shape varies: round with a scalloped postal edge, rectangular with wavy cancellation lines, or square with a corner frame;
  - text set in caps around or inside it: name, state, month and year ("OCT 2026");
  - a small engraved line drawing of the category glyph in the middle;
  - a small tilted **photo print** overlapping its corner, plus an optional "VISITED" cancellation mark.
- **Undiscovered stamp:** a **dashed outline** box in `--stitch` with a lock icon, a big serif "**?**", and "Undiscovered" or "Explore to unlock". **No name and no state silhouette.**
- **Tap a stamp:** opens the same place sheet as the map.

Stamp art is built by us: SVG or CSS with the category glyphs. No copied stamp images.

---

## Achievement badges

Reference: `achievements.jpg`. Route `/achievements`.

- **Header:** "Achievements" with "N of M badges unlocked"; rarity filter chips **All · Common · Uncommon · Rare · Epic · Legendary**.
- **Featured card:** the most recently unlocked badge, as a featured dashed card. A large patch on the left, then "RECENTLY UNLOCKED", the serif name, a "+XP" chip and "Unlocked 3 days ago · Rarity".
- **Grid:** 2 columns on mobile, 3–4 on desktop. Each tile shows the patch, serif name, rarity label (in `-ink` colours) and either a ✓ "Unlocked" or a progress bar with "2 / 3 states".
- **Patch art:** embroidered **patches**, made by us as inline SVG:
  - a stitched rim (dashed stroke), a twill fill in the rarity colour and a simple emblem;
  - shapes vary by rarity: round for common and uncommon, shield for rare and epic, crest with laurels for legendary.
- **Locked badge:** a desaturated grey patch with a small lock, and the description from `map.achievements`.
- **Secret badge:** shows the generic description until unlocked (the server already redacts it). Don't add hints that name places.

---

## Other screens

- **Profile `/me`** (`profile.jpg`):
  - **Header:** an initials avatar in a ring, the serif name, then "Title · Level N" via `titleForLevel()`, and settings.
  - **Progress:** an XP bar showing "4,850 / 5,200 XP · 350 to Level 13".
  - **Wrapped banner:** a forest-green topo banner, "Charted Wrapped 2026", with a **View Recap** button.
  - **Stats card:** Places · States · Badges, without a state-filled map (see What not to copy).
  - **Achievement Showcase:** up to 3 patches.
  - **Avatar:** initials, or an unlocked badge the player picks (also shown in the top bar).
  - **Showcase:** up to 3 badges the player pins, in their order; with none pinned, the rarest.
  - **Wrapped banner before the first discovery:** a dashed, locked version ("Unlocks after your first discovery") linking to Explore.
  - **Rows:** Digital Travel Passport · N stamps; Passport Visibility (a one-tap switch that saves at once); Share Explorer Profile (the system share sheet on phones, copy link on desktop; while private it offers to make the passport public); Preview Public Passport. Sign out is a quiet text link below the rows.
  - **Visibility tag:** "Public passport" or "Private passport" is always shown under the name.
  - **Editing:** a side panel (a bottom sheet on phones) built on `Sheet`, with character counters, specific error messages, the avatar and showcase pickers, and a warning before unsaved changes are discarded.
  - **Long names:** the giant name steps down a size when a word is longer than 9 characters, and again past 14.
  - **Public `/u/:handle`:** the same header, stats and showcase (shared from `ProfileParts.tsx`), read-only, with `DemoBanner` when `isDemo`. Stamps use the passport's stamp art, states are a hairline grid, and the owner sees a "This is how other explorers see your passport · Edit profile" strip.
- **Wrapped `/wrapped`** (`wrapped.jpg`):
  - a forest-green, topo-patterned background with segmented progress bars at the top and "CHARTED · 2026" in small caps;
  - **cards:** destinations discovered, states explored, favourite category, rarest discovery, rarest badge, XP milestone, and a final share card;
  - the share button is a cream full-width "Share Summary Card" (`html-to-image` plus Web Share).
- **Friends** (`friends.jpg`, optional): compare with bars and numbers, recent discoveries of friends, and a friends-only leaderboard (This Month / All Time). Build it only if it's approved after checkpoint 2.

---

## Accessibility and quality bar

- WCAG AA contrast (use the `-ink` tokens for small text), visible focus rings (2 px `--terracotta-ink` with a 2 px offset), and touch targets of at least 44 px.
- Never rely on colour alone: rarity always has a text label, and locked versus unlocked has an icon plus text.
- `prefers-reduced-motion` turns off flips, count-ups, breathing markers and parallax.
- Layout works at 360 px with no sideways scroll, and from 900 px with the side rail.
- Images are lazy-loaded with an `alt` (the place name), and Commons credit lines are always visible under the photo.

## Assets and licensing

- The seven reference images are **internal design references only**. Never ship them in the app, use them as app images, or copy their artwork.
- **Destination photos:** only from Wikimedia Commons with a compatible licence and visible credit (see `TASKS.md`, Jeevan's lane).
- **Badges, stamps, icons, compass and topo patterns:** drawn by us as SVG or CSS. No icon library and no new dependency without Rohith.
- **Fonts:** Google Fonts with open licences (Source Serif 4 and Inter are both OFL).

## Theme: Cosmos (Space x Winter x Adventure)

The app ships with the **Cosmos** theme: `<html data-theme="cosmos">` in `index.html`. Every rule lives in `src/styles/cosmos.css` and is scoped to that attribute, and it works by overriding the tokens above. Remove the attribute and you get the original parchment atlas back, light and dark.

**Landing screen (`/welcome`) is outside the themes:** a photorealistic Earth on pure black space and one Explore button, nothing else. It's rendered by `features/welcome/EarthScene.tsx`, a single WebGL2 canvas whose shader is in `earthShader.ts`: NASA Blue Marble surface, clouds, sunlight with a day-night terminator, ocean glint, city lights on the night side, a thin atmosphere on the sunlit limb, and procedural stars. Image sources and licences are in `public/earth/CREDITS.md`. It turns slowly at about 30 fps, shows one still frame under reduced motion, and falls back to a still image without WebGL2. Explore goes to `/signin`, or to the map if you're already signed in.

- **Palette.** Deep space surfaces (`--bg` #070b1a, `--surface` #111a33), cool white ink, ice-blue (`--ice`) and cobalt-to-violet (`--primary`) accents. The warm terracotta stays as the beacon colour for "?" places. Every text pair is AA or better (most are above 7:1).
- **Space.** The Explore map uses MapLibre's **globe projection** with an ice-blue atmosphere at the limb. The first view flies in from orbit, and you can zoom out to see the whole Earth. Around the globe, `components/Starfield.tsx` draws nebula gradients (CSS) and a few hundred stars, painted once to a canvas and repainted only on resize, plus a handful of twinkling DOM stars. Nothing redraws every frame.
- **Winter.** `components/Snowfall.tsx` makes gentle snow using compositor-only transforms, never catching taps. It appears lightly over the map. Cards are frosted (a faint top highlight) and the fog of war is a frost veil. The **Winter Expedition** banner (`features/map/WinterBanner.tsx`) shows from 1 Dec to the end of February and can be dismissed for the season.
- **Glass and glow, used sparingly.** Glass is only for floating chrome: the tab bar, map panels, sheets and map controls. Glow is only for focus, the primary action, the active tab and trekking places.
- **Trekking and winter places.** A destination can carry `adventure` tags in the catalogue (`TREK`, `WINTER_TREK`, `SNOW`, `WINTER_SPECIAL`, `SEASONAL`; see `shared/types.ts`). Once discovered, it gets an ice-blue mountain pin with a slowly breathing glow, a hover tooltip, and badges in the place sheet and list (`features/map/adventure.ts`). Winter Special is an event badge and only appears in winter. Mysteries never show tags, since a "?" must not hint at what it hides. To badge a new place, add tags in `shared/catalogue/destinations.ts` and sync the catalogue; no UI change is needed.
- **Motion.** All of it stops under `prefers-reduced-motion`: no snow, static stars, no glow pulse, and no flight from orbit.

---

## Design: Expedition (the signed-in app)

The app after **Explore** wears this design. It is inspired by AdHoc Studio's direction (heavy uppercase display type with compressed leading, mono labels, a floating top bar whose labels flip in 3D, curtain page transitions, notched frames) but uses none of its branding, copy or layouts. It lives in `src/styles/expedition.css`, loaded after Cosmos.

**Scope and what is protected.** Everything hangs off the `.x-ui` class, which only the signed-in screens carry: `AppShell`, Wrapped, onboarding and public profiles. Three things stay exactly as they were:
- the Earth landing page (`WelcomePage`, `EarthScene`, `earthShader.ts`, the landing rules in `welcome.css`, `public/earth`), which sits outside `.x-ui`;
- the `:root` values of `--ease`, `--font-body` and `--pill`, which the landing page reads;
- the globe in the app (MapLibre, `layers.ts`, the Starfield behind it), whose colours come from `:root`.

Every rule is visual. No handler, route or calculation depends on this file.

| | |
|---|---|
| **Palette** | Space `#060606`, type `#f2efe8`, atmospheric blue `#7ba7d9` (Earth), electric cyan `#41e3ff` (interactive geography: selection, active nav, Start Exploration, progress), warm orange `#ff6b2c` (rewards: XP, level, badges, Wrapped). |
| **Type** | Archivo (variable width and weight) for display and navigation: 800–900, `font-stretch` 104–118%, uppercase, line-height 0.82–0.9, tracking −0.03 to −0.05em. Inter for supporting text (unchanged, the landing page uses it). Geist Mono for compact labels and numbers, uppercase, +0.04–0.08em. |
| **Shape** | Radii 4–6 px, no pills, hairline rules (`rgb(242 239 232 / .13)`) instead of shadowed cards, notched corners (the map stage and the Menu box). No glassmorphism, no gradients on chrome. |
| **Motion** | One ease, `cubic-bezier(.32,.72,0,1)`. Flip labels 0.4–0.55 s; route curtain 0.78 s; scroll reveals 0.9 s, staggered 70 ms; all off under reduced motion. |

**Top bar** (`src/app/TopBar.tsx`). A floating bar inset from the edges: the wordmark on the left; Explore, Discoveries and Achievements in the middle, numbered 01–03, with a cyan indicator that slides to the active one; the level and Profile (initials avatar) on the right. Labels flip on hover and focus (`FlipLabel`): the plain face tips away on the X axis and a cyan face tips in. The bar drops in when the app opens, turns solid once the page scrolls, tucks away while scrolling down and returns on the way up. Below 900 px the sections move into a notched **Menu** box that opens a full-screen curtain menu (a modal `<dialog>`: focus stays inside, Escape closes it). The fullscreen globe sits above the bar.

**Motion system.** On tab changes a black panel with curved edges sweeps up through the screen and the page rises in behind it (`.x-curtain` in `AppShell`). `useScrollReveal` (one IntersectionObserver, no library) reveals sections, cards, stamps and badges as they scroll in. Headings wipe up from a mask and photos open from a clipped strip.

**Compositions.** These keep the same components and data:
- Explore has an editorial row of giant stats, a notched globe frame, a huge headline and a numbered gallery of discoveries.
- Discoveries treats each state as a chapter (a rule, a big name, a mono count).
- Achievements has the latest badge as an orange block and every badge in one hairline grid.
- Profile has a giant name, a row of giant numbers, an orange recap block and editorial action rows.
