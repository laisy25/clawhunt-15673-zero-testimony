# Agent Playtest Plan (Draft)

> Status: **draft for the bid-stage slice**. The reference game is runnable and
> the scripted acceptance path has passed, but the independent blind playtest
> has **not** been run yet. It is a post-win deliverable. Do not present the
> scripted E2E run as a blind playtest score.

## 1. Goal

Measure whether a fresh agent can discover the evidence, solve the safe, and
submit the unique four-part conclusion using only the game's visible UI and a
short brief — without reading the reference source, test files, solution or
design notes.

## 2. Tester brief (what the agent receives)

The final package will include a one-page brief with:

1. The game URL or local launch command.
2. The goal: investigate the museum, collect the case file, find the safe code
   and submit the culprit, stash location, time and method.
3. Controls: drag to orbit, wheel to zoom, click glowing objects or their
   labels, click the collected evidence to open its card, click “收入案卷”,
   use the settlement form after 8/8.
4. Constraints: 30 minutes, at most 2 conclusion submissions, one browser
   window, no reading `src/`, `tests/`, `docs/RULES.md` or the reference
   solution. Screenshots and a short action log are required.
5. A field for every failed attempt: what the agent believed, which card it
   had not understood, and what it would change.

The brief must not include the safe code, the answer or the solution chain.

## 3. Environment and budget

- Desktop Chrome/Edge, 1280×800 or larger, WebGL2-capable.
- Local static build or the published GitHub Pages URL.
- One agent session, one 30-minute wall-clock budget, 2 final-submission
  attempts.
- The agent may use its own notes and may re-read evidence cards; it may not
  open developer tools, source, tests or the solution document.
- A separate harness records: timestamped actions, every opened card, safe
  attempts, final submission fields, result screen, screenshots and state JSON.

## 4. Scoring rubric (100 points)

| Dimension | Points | 0 | Half | Full |
| --- | ---: | --- | --- | --- |
| Case completion | 40 | Did not reach the result screen, or reached it by reading the solution | Reached the result with an incorrect conclusion or after >2 attempts | Correct four fields within 30 min and ≤2 attempts |
| Evidence coverage | 20 | Fewer than 6 cards collected | 6–7 cards, or all 8 but no casefile review | All 8 cards collected; casefile reviewed; safe opened |
| Deduction trace | 15 | Only names the answer without evidence | Explanation covers 2–3 of the four fields | Each field is tied to named evidence; the B-07/Su He red herring is explicitly rejected |
| Interaction and readability | 15 | Stuck on camera, labels, cards or keypad without a workaround | One interaction problem worked around | Orbit, labels, card collection, casefile, safe and conclusion form usable without assistance |
| Record quality | 10 | No screenshots/state/action record | Partial record | Complete action log, screenshots, final state and time |

**Pass:** correct four fields **and** total ≥ 80/100. **Borderline:** correct
answer but 60–79, or incorrect answer with strong trace. **Fail:** no case
closed, or any use of source/solution files during the blind run.

The score is diagnostic, not a completion gate for the package. A failure can
trigger a fix to discoverability, label placement, card wording or hinting;
the acceptance requirements are not lowered.

## 5. Probe questions to record

- Which object did the agent click first, and why?
- How long did it take to find the patrol board's pencil note?
- Did the agent confuse the central display case with the stash location?
- Did the agent treat B-07 / Su He as the culprit or method at any point?
- Did the agent notice the 3D labels, and did it use both label and canvas
  paths?
- Were the safe error message and casefile sufficient to recover from a wrong
  attempt?
- What was the exact final answer and reasoning?

## 6. Current evidence vs. playtest evidence

- **Already run:** Node 14/14; Chromium E2E PASS; 7 screenshots; real click
  path through all 8 hotspots; wrong and correct safe codes; wrong and correct
  conclusions; restart. See `evidence/e2e-report.json`.
- **Not yet run:** independent blind Agent playtest, 0–100 scoring, blind
  brief, failure diagnosis, any human review.
- **Final package after winning:** publish the brief in `playtest/`, run the
  test, retain raw logs/screenshots, record the score and any changes made.

## 7. Anti-cheating rules

- The playtest build must not ship the solution in the brief.
- The agent is told not to inspect `src/`, `tests/`, `docs/RULES.md` or the
  reference solution. If it does, the run is marked invalid and repeated.
- The reference walkthrough and the deterministic test are acceptance evidence,
  not blind-playtest scores.
- The test report must record the exact command, commit, browser and URL, so a
  reviewer can reproduce the environment.
