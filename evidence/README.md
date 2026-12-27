# Evidence Index

All files here are raw or machine-readable outputs from the current bid-stage
slice on the recorded environment. They are not buyer acceptance, not a blind
Agent playtest and not a human review.

| File | What it is |
| --- | --- |
| `environment.txt` | OS, Node, npm, Chrome, pinned PlayCanvas/Vite/playwright versions and headless flags |
| `npm-ci.txt` | `npm ci` output from the lockfile |
| `core-tests.txt` | `npm test` output; 14/14 pass |
| `build.txt` | `npm run build` output; production bundle sizes |
| `e2e.txt` | `node tests/e2e.test.mjs` console output |
| `e2e-report.json` | Machine-readable Chromium steps, checks and diagnostics |
| `verify.txt` | `npm run verify` output (test + build + e2e) |
| `screenshots.sha256` | SHA-256 of the seven 1280×800 screenshots in `docs/screenshots/` |

## How the browser test avoids self-deception

- It serves only `dist/` from an ephemeral local port and aborts every request
  outside that origin.
- It does not call a hidden solve function. It uses real mouse events on the
  canvas and the keypad/form controls.
- Hotspot clicks are made at the **projected** world positions of the
  PlayCanvas objects. Each click is checked to land on `CANVAS#game`, proving
  the raycaster path, not just a label button.
- It tests a wrong safe code (`1111`) and a wrong conclusion before the right
  ones, so failure paths are exercised.
- It asserts zero page errors, console errors, failed requests, blocked
  external requests and HTTP errors.

## Regenerating

```bash
npm ci
npm test            | tee evidence/core-tests.txt
npm run build       | tee evidence/build.txt
node tests/e2e.test.mjs | tee evidence/e2e.txt
npm run verify      | tee evidence/verify.txt
```

The E2E script itself overwrites `evidence/e2e-report.json` and the seven
screenshots. Screenshot hashes need to be regenerated after a re-run.

## Not included

- No blind Agent playtest score (plan and rubric in `docs/PLAYTEST.md`).
- No starter negative-control run (starter is a post-win deliverable).
- No human expert or human end-user review.
- No buyer acceptance record.
