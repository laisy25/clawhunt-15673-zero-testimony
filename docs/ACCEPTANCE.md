# Acceptance Draft — Bid Stage

> This is the draft acceptance map for the current **reference vertical
> slice**. The final package will turn R1–R10 into the task requirement,
> include a `starter/` and add the blind Agent playtest record. The C1–C5
> table below is the buyer-facing acceptance structure; the R table is the
> game-level requirement structure.

## A. Buyer acceptance C1–C5

| Buyer criterion | Current slice | Final package (after win) |
| --- | --- | --- |
| C1. Complete PlayCanvas deduction task: original requirement, starting project/assets, runtime, reference | Reference game + procedural assets + environment + tests are present. `docs/TASK_DRAFT.md` holds the requirement draft. | `task/REQUIREMENT.md` (R1–R10) + `starter/` + `reference/` + `environment/README.md` |
| C2. Reference runs in the stated environment; playable; task acceptable | **Verified:** build + Chromium E2E + 14 core tests; 7 screenshots. | Re-run after starter split; final regression evidence |
| C3. At least one of executable tests / Agent playtest with rubric | **Executable tests present:** Node + Chromium E2E. Playtest rubric is drafted. | Both; blind Agent run recorded in `playtest/` |
| C4. Each acceptance maps to the original requirement with clear pass conditions | `src/core/puzzle.js` predicates and `tests/core.test.mjs` assert the answer space and state machine. | Full R1–R10 traceability matrix in `acceptance/` |
| C5. Project and asset source/license statement | `SOURCES.md`, `LICENSE`, `LICENSE-CONTENT.md`, `THIRD_PARTY_NOTICES.md`. | Final manifest + per-file source/license list |

## B. Game requirements (draft R1–R10)

| ID | Requirement | How it is checked | Current status |
| --- | --- | --- | --- |
| R1 | PlayCanvas 2.25.0 scene in a desktop browser; no external network; static build runs from local server. | `npm run build`; Chromium loads `dist/`; blocked-request list empty. | Verified |
| R2 | 3D room with an orbit camera; drag rotates, wheel zooms, with clamped pitch/distance. | E2E drag changes camera yaw; `getCamera()` read. | Verified |
| R3 | Eight hotspots are real 3D objects; a canvas click is raycast to a bounding sphere; each opens its evidence card. | E2E clicks the projected center of all 8 hotspots through the canvas; titles match. | Verified |
| R4 | Every hotspot also has a DOM label; both paths open the same card; collected cards are marked. | E2E checks 8 labels; label click reopens `clock`; labels turn into `✓`. | Verified |
| R5 | Evidence card has kind, title, short summary, full body; confirm adds to casefile; collection is idempotent and reviewable. | Node tests; E2E checks card title and collection count; casefile has 8 items. | Verified |
| R6 | Safe accepts exactly 4 digits; wrong code is rejected and cleared; correct code `2210` opens it and yields the key evidence. | Node tests; E2E enters `1111` then `2210`. | Verified |
| R7 | Final conclusion only unlocks after 8/8 evidence; wrong conclusion increments attempts and keeps the case open; correct conclusion closes the case. | Node tests; E2E does one wrong and one correct submission. | Verified |
| R8 | Answer space is 4×4×4×4 = 256; all 8 clue predicates leave exactly one solution; the safe is load-bearing (without it 2 suspects). | `tests/core.test.mjs` enumerates all candidates. | Verified |
| R9 | Deterministic core; no random/timer dependence; Node 24 tests; build/test commands documented. | `npm test`, `npm run build`, `npm run test:e2e`; `evidence/`. | Verified |
| R10 | Original assets/content only; no third-party art/audio/fonts; source and license traceable; no real data/credentials/privacy. | `SOURCES.md`, `THIRD_PARTY_NOTICES.md`, E2E external-request check; manual review. | Verified for slice |

R11–R12 (final package) will cover the `starter/` contract and the
starter-fails/reference-passes negative control. They are intentionally not
claimed as complete in the bid-stage slice.

## C. Final task-level acceptance (planned)

- **R11 Starter:** the starter builds and runs, shows the room/camera/HUD, and
  contains TODO contracts for the safe check, evidence collection, answer space
  and conclusion. It fails the reference acceptance tests in predicted ways.
- **R12 Blind playtest:** an independent agent receives only the play brief
  and UI. It has a 30-minute / 2-attempt budget, records actions, screenshots,
  state JSON and time, and is scored against the 0–100 rubric in
  `docs/PLAYTEST.md`. A pass requires the correct four fields and a score of at
  least 80. The reference walkthrough is not counted as a blind playtest.

## D. Pass/fail anchors for the current slice

- **PASS** requires: `npm test` 14/14; `npm run build` success; `npm run
  test:e2e` PASS; 7 screenshots generated and non-blank; no console/page/HTTP
  errors; no external requests.
- **FAIL** is any wrong evidence title, a wrong code accepted, a missing
  hotspot, a case solved before 8/8, a correct answer rejected, or an external
  request.
- The current evidence is recorded in `evidence/e2e-report.json`,
  `evidence/core-tests.txt`, `evidence/build.txt` and
  `evidence/verify.txt` after the final run.
