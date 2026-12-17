# Claude Code prompts

One prompt per developer. Start Claude Code in your clone of the repo (on an up-to-date `main`) and paste your file's prompt as the first message. Each prompt points Claude at `TASKS.md`, which is the source of truth for ownership, contracts and deadlines.

| Developer | Prompt |
|-----------|--------|
| 1 (Rohith): AWS, schema, backend, GPS verification | [dev1-backend.md](dev1-backend.md) |
| 2: design, layout, navigation | [dev2-design.md](dev2-design.md) |
| 3: maps and destination catalogue | [dev3-maps.md](dev3-maps.md) |
| 4: achievements, passport, XP, profiles, Wrapped | [dev4-progression.md](dev4-progression.md) |

Every prompt carries the same ground rules: stay in your own folders, don't deploy, push or create AWS resources without asking, use the `charted` profile in `ap-southeast-2`, and run `npm run check` before each PR.

**Design:** every prompt points to [`docs/DESIGN.md`](../DESIGN.md) and the seven mockups in [`docs/design-references/`](../design-references/). Read DESIGN.md's "What not to copy" first: the mockups predate automatic discovery.
