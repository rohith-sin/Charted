# Claude Code prompts

One prompt per developer. Start Claude Code in your clone of the repo (on an up-to-date `main`) and paste everything below the line in your file as the first message. Each prompt points Claude at `TASKS.md`, which is the source of truth for ownership, contracts and deadlines.

| Developer | Lane | Prompt |
|-----------|------|--------|
| 1. Rohith Singothu (team lead) | AWS, backend, database, auth, GPS verification, security and integration testing | [rohith-backend.md](rohith-backend.md) |
| 2. Sachin | Frontend, UI/UX, design system, layout and navigation, onboarding, GPS consent controls, discovery animations | [sachin-design.md](sachin-design.md) |
| 3. Jeevan | MapLibre map, Amazon Location, `?` markers, fog of war, live GPS, destination catalogue and photos, destination details | [jeevan-maps.md](jeevan-maps.md) |
| 4. Devesh | Passport and stamps, achievements, XP and levels, profiles, state statistics, Wrapped, friends (if time permits) | [devesh-progression.md](devesh-progression.md) |

Every prompt has the same sections: responsibilities, files owned, files to avoid, design references, priorities, acceptance criteria and testing requirements. They also share the ground rules:
- stay in your own folders;
- don't deploy, push or create AWS resources without asking;
- use the `charted` profile in `ap-southeast-2`;
- run `npm run check` before each PR.

**Vision:** [`docs/DESIGN.md`'s "Product vision"](../DESIGN.md#product-vision) is the shared brief: *The world is yours to unlock.* Automatic GPS discovery, real data only, and never a booking site or a SaaS dashboard.

**Design:** every prompt points to [`docs/DESIGN.md`](../DESIGN.md) and the seven mockups in [`docs/design-references/`](../design-references/). Read DESIGN.md's "What not to copy" first: the mockups predate automatic discovery, so **no manual check-in button is ever built**.
