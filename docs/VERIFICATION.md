# Verification Notes — Current Slice

Environment: Windows 11, Node v24.14.0, npm 11.9.0, Google Chrome
159.0.8154.113 (headless), PlayCanvas 2.25.0, Vite 8.4.6, playwright-core
1.66.1. The game runs with WebGL2 under Chrome/SwiftShader; no GPU is required
for the acceptance run.

## Commands

```bash
npm ci
npm test
npm run build
npm run test:e2e
npm run verify
```

## Expected current results

- `npm test`: 14 tests, 14 pass.
- `npm run build`: success; `dist/index.html` plus one CSS and one JS bundle;
  JS includes PlayCanvas and is roughly 2.14 MB (gzip roughly 553 KB).
- `npm run test:e2e`: PASS. It serves `dist/` on an ephemeral local port,
  launches Chromium headless, blocks every non-local request, and checks:
  - PlayCanvas 2.25.0, WebGL2 device, 8 hotspots;
  - title screen → HUD; 8 labels;
  - real mouse drag changes camera yaw;
  - real canvas clicks at the projected 3D hotspot centres open all 8 cards;
  - safe rejects `1111` and accepts `2210`;
  - all 8 cards collect; casefile shows 8; label reopens a collected card;
  - wrong conclusion increments attempts; correct conclusion reaches the result
    screen with the expected four fields;
  - restart returns to the title;
  - 7 screenshots are generated and non-blank;
  - no external requests, no console errors, no page errors, no bad HTTP
    responses.
- `npm run verify`: runs the three steps above in sequence.

## Raw evidence

- `evidence/core-tests.txt` — Node test output.
- `evidence/build.txt` — Vite build output.
- `evidence/e2e.txt` — browser test console output.
- `evidence/e2e-report.json` — machine-readable steps and diagnostics.
- `evidence/screenshots.sha256` — hashes of the seven screenshots.
- `evidence/verify.txt` — combined verification run.
- `docs/screenshots/` — the seven 1280×800 PNGs.

## What is intentionally not in this report

- No human expert review or human playtest.
- No blind Agent playtest yet; the rubric and protocol are in
  `docs/PLAYTEST.md`, and the blind run is a post-win deliverable.
- No final `task/`/`starter/` acceptance; see `docs/ACCEPTANCE.md`.
