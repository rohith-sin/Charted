# Recording the Charted demo video

`record-demo.mjs` drives the **real app** in a 390 × 844 mobile browser (Chromium, touch, 2× pixels),
records it, tests each feature as it goes, and writes:

- `charted-demo-highlight.mp4`: under 3 minutes, the submission cut (narrate it with `VOICEOVER.md`)
- `charted-full-walkthrough.mp4`: everything, uncut
- `clips/NN-feature.mp4`: one clip per feature
- `checklist.md`: PASS / FAIL / UNTESTED per feature, plus console errors and failed requests
- `fail-*.png`: a screenshot wherever a step failed

The video holds only the app viewport (no browser controls). Taps show as a soft white circle.
Passwords are **never** typed by the script or recorded: you sign in by hand in a separate, unrecorded
`login` step, and the script reuses that saved session.

## What is real and what is labelled

- Everything is the real app against your real backend.
- **Discoveries** use the clearly labelled *Demo Mode — Simulated Discovery* (demo account only;
  nothing is saved; reset at the end).
- **Start Exploration** uses an *emulated* location in Bhopal, more than 40 km from every discovery
  radius, so it can't discover or store anything. A caption on screen says so.
- The shared demo account is never edited (the editor opens and closes without saving) and never
  made private. Exploring, profile editing and the privacy toggle run only on the optional test account
  (the demo account shows "Preview discovery" instead of Explore).

## One-time setup (Windows, PowerShell, in the Charted folder)

```powershell
git fetch origin claude/demo-video-recording
git checkout claude/demo-video-recording
npm install
npx playwright install chromium
winget install --id Gyan.FFmpeg -e     # for MP4 output; reopen PowerShell afterwards
```

Use the backend that has the `@charted_demo` account. For the live one, your `amplify_outputs.json`
must point at it (`npx ampx generate outputs --branch main --app-id d3pw425ybb5a2q`).
`.env.local` needs `VITE_LOCATION_API_KEY` for the map.

## Record

Record a **production build**: `npm run dev` adds developer-only controls ("Simulate visit") that
must not appear in the video.

```powershell
npm run build
npm run preview                # serves http://localhost:4173; leave it running, open a 2nd window
```

In the second window:

```powershell
$env:BASE_URL = 'http://localhost:4173'
node scripts/demo-video/record-demo.mjs login demo   # a window opens: sign in as @charted_demo
node scripts/demo-video/record-demo.mjs login test   # optional: a NEW normal test account
node scripts/demo-video/record-demo.mjs record       # about 6 minutes, no window
```

For the test account: create it in the `login test` window (Create Account, confirm the code), and
stop once you reach the onboarding screen. The recording then shows onboarding, profile editing and
the privacy toggle on that account.

Output goes to `demo-video-output\<date-time>\`. Re-run `record` as often as you like: the demo
simulation resets itself. To watch it run, set `$env:HEADED = '1'`. To redo one part, set
`$env:ONLY = '2'` (1 signed out, 2 demo account, 3 test account).

Afterwards, delete the saved sessions: `Remove-Item -Recurse .demo-video`.

## Notes

- Playwright records about 25 frames a second; the MP4s are written at 30 fps (frames repeated).
- If a scene fails, the rest still record; check `checklist.md` and `fail-*.png`.
- The real browser location prompt can't appear in automation; the app's own consent sheet
  ("Allow and start") is what's shown and tapped.
