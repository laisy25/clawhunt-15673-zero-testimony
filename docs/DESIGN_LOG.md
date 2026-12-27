# Design Log — ZERO TESTIMONY

This is the working design record for the bid-stage slice. It distinguishes
what was built and measured from what remains for the final package.

## 1. Constraints that drove the design

- Engine must be **PlayCanvas**; the game must be a real 3D scene, not a DOM
  façade with a decorative canvas.
- Genre is **deduction puzzle**; difficulty is **hard**; the deliverable is one
  complete task/game, not a collection.
- The reference must be runnable without an account or a remote service. The
  final package must also include an original requirement, a starting project
  or assets, a reproducible environment and acceptance materials.
- No third-party art/audio/fonts. No real data, real credentials or personal
  privacy. Source and license must be traceable and permit AI training,
  evaluation and modification.
- The acceptance path should be executable by a machine and explainable to a
  human: deterministic core rules, real browser interaction, screenshots and
  raw evidence.

## 2. From “a mystery” to a testable deduction core

**Initial idea:** an escape-room scene with a locked cabinet and a code.

**Change:** the code alone is a lookup, not a deduction. The case was moved to
a four-category answer (suspect, stash location, time, method), producing
`4 × 4 × 4 × 4 = 256` candidates. Eight evidence cards were written as
predicates over that answer space. The predicates live in
`src/core/puzzle.js`, separate from the prose, so the Node tests can enumerate
all 256 answers and prove exactly one remains.

**Why keep a safe?** A pure “read 8 cards, pick 4 options” puzzle is too
direct. The safe makes the key evidence (`safe`) conditional on a second,
diegetic deduction: the patrol board's pencil note says the code is the last
valid patrol time. The player must read 22:10 and convert it to `2210`. The
safe is load-bearing: without its evidence, the answer space still contains
two suspects (conservator and archivist). This is asserted by the test
“without it two suspects survive”.

## 3. Evidence and red herrings

The eight cards were audited against the solution:

- `clock` and `patrol` both constrain time (22:40), with the patrol board also
  supplying the safe code.
- `access` removes three of the four stash locations (sealed archive, sealed
  clock loft, powered-down freight lift) and plants the B-07 badge red herring.
- `case`, `key` and `bench` eliminate badge, key and power-cut methods.
- `roster` eliminates the curator and guard.
- `safe` identifies the R-07 conservator stamp and the 7-Λ wax formula. It is
  the only clue that removes the archivist as a suspect.

**Revision:** the location label was initially “地点” while the theft itself
is at the central display case. The intended question is where the clock was
**taken and hidden**, not the origin room. The category label was changed to
“藏匿地点”, the restoration log gained the round clock-box imprint in the
lower cabinet, and the result text now says the clock was moved from the
central case to the restoration bench. This removes a real ambiguity in the
draft.

## 4. 3D interaction

- **Camera:** orbit camera with yaw/pitch/distance clamps; drag rotates, wheel
  zooms. The title screen slowly auto-orbits; starting the investigation
  centres the view.
- **Picking:** each hotspot is a world-space bounding sphere. A click is
  converted to a camera ray via `screenToWorld`, and the nearest sphere hit is
  opened. The DOM labels and the canvas raycast call the same `inspect(id)`
  path, so neither is a dead-end fallback.
- **World:** one room, 18×12 m; the central case is empty; the room contains a
  wall clock, patrol board, access terminal, duty roster, key cabinet, safe,
  restoration bench, archive shelves, freight lift and procedural lamps.
- **Art:** all geometry is PlayCanvas primitives; all textures are drawn by
  Canvas 2D at runtime (floor, panel wall, rug, clock face, log boards,
  plaque). The clock face, patrol times and safe note are readable in-world,
  not only in DOM cards.
- **Accessibility:** every hotspot has a DOM label; all evidence is also
  available as text in cards; the casefile repeats the full text; Escape
  closes modals; Enter starts and restarts; the safe can be typed. System
  fonts only.
- **Performance:** no shadow maps; a fixed set of omni lights; primitive
  geometry. The acceptance run uses SwiftShader in headless Chromium and still
  renders all seven screenshots. The production bundle is ~2.14 MB
  (gzip ~553 KB) with PlayCanvas included.

## 5. Determinism and testability

- The core has no randomness, no timers and no renderer dependency. State is
  an explicit object: mode, collected IDs, safe flag, attempts, last answer.
- The browser test chooses the **real** path: mouse drag, canvas click at the
  projected 3D hotspot, keypad buttons, form selects and a submit button. It
  does not call a hidden “solve” function.
- The test first opens the safe with the wrong code `1111` (rejected) and then
  with `2210` (accepted). It submits one wrong conclusion before the correct
  one, proving attempts increment without closing the case.
- The E2E recorder logs every step; the JSON report is in
  `evidence/e2e-report.json`. The reference walkthrough is not presented as a
  blind playtest.

## 6. Visual direction

Dark maritime archive: deep ink/navy, amber brass, restrained teal. The room
is lit by a cool directional moon, a warm central lamp, case/bench/terminal
pools and a small safe glow. Evidence markers are amber spheres that turn teal
when collected; the safe marker is red until opened. The title screen uses a
heavy left gradient so the title reads while the 3D room remains visible on
the right.

**Revision:** the first pass was noticeably under-lit in headless screenshots;
ambient and warm point lights were raised and the text-bearing boards were
made unlit so the clue text, clock face and logs remain legible. The current
screenshots are the second pass.

## 7. What the slice deliberately does not claim

- It is not the final task package: `task/`, the `starter/` split and the
  blind Agent playtest are post-win deliverables.
- It has no audio, no persistence, no second case, no multiplayer and no
  mobile-specific layout.
- The current browser test is a scripted acceptance path; it is not an
  independent blind playtest and no human expert review has been performed.
- The project is AI-assisted and does not claim human professional
  qualifications, a real client or a prior accepted deliverable.

## 8. Next design steps after winning

1. Write the final self-contained task requirement (R1–R10) and the
   requirement-to-deliverable matrix.
2. Split the current reference into `starter/` (scene, camera, hotspots, HUD,
   data, TODO contracts, expected-failing tests) and `reference/`.
3. Add negative-control tests that the starter fails in the intended ways.
4. Run an independent Agent blind playtest with only the brief and UI; record
   actions, screenshots, state, time, attempts and failure reasons.
5. Freeze the final evidence set, regenerate screenshots and the manifest, and
   publish the final package in the same repository.
