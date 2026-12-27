# Final Package Plan (Post-Win)

This slice is the reference and technical proof. The final package will be
delivered in the same public repository, without the internal proposal,
pricing basis or platform material.

## Deliverable map

| Final path | Contents | Status |
| --- | --- | --- |
| `task/REQUIREMENT.md` | Self-contained R1–R12 task, scope, constraints, deliverable list | Draft in `docs/TASK_DRAFT.md` |
| `starter/` | PlayCanvas 2.25.0 + Vite starter: room, camera, hotspots, HUD, evidence data, TODO contracts, expected-failing tests | To build |
| `reference/` | The playable completed game (current `src/`, `index.html`, tests and docs refined) | Current slice |
| `environment/README.md` | Node ≥20.19 (tested 24.14.0), npm, Chrome/Edge, PlayCanvas 2.25.0, Vite 8.4.6, playwright-core 1.66.1, lockfile, run/test commands | Draft in `README.md` |
| `acceptance/` | R1–R12 matrix; Node + browser results; starter negative control; preset operation list | Partial |
| `playtest/AGENT_PLAYTEST.md` | Blind brief, controls, 30-minute/2-attempt budget, 0–100 rubric, raw record | Draft in `docs/PLAYTEST.md` |
| `docs/SOURCES.md` / `LICENSE*` / `THIRD_PARTY_NOTICES.md` | Per-file provenance, license, AI training permission, no real data | Present |
| `docs/DESIGN_LOG.md`, `docs/AI_TRACE.md` | Design revisions and AI development trace | Present |
| `evidence/` | Raw command output, machine-readable E2E report, screenshot hashes | Present |

## Work sequence and estimates

1. **Task and acceptance matrix (2.5 h).** Turn the draft into R1–R12 with
   pass/fail conditions, scope and a requirement-to-deliverable table.
2. **Starter split (3 h).** Keep the PlayCanvas scene, camera, hotspots, HUD,
   evidence data and procedural textures. Remove the safe check, answer
   validation, conclusion state and result transitions; leave TODO contracts
   and tests that fail for the expected reasons.
3. **Reference finalization (1.5 h).** Align the reference with R1–R12; retain
   the current evidence; add any small clarity fixes from the starter split.
4. **Acceptance expansion (3 h).** Node and Chromium tests on the reference;
   negative control on the starter; hidden/private verifier if the buyer wants
   blind acceptance; preset operation sequence and raw report.
5. **Agent playtest (2.5 h).** Prepare a solution-free brief, run one
   independent agent with the 30-minute/2-attempt budget, capture actions,
   screenshots and state, score the 0–100 rubric, record failures and changes.
6. **Documentation and provenance (1.5 h).** Per-file source/license manifest,
   design log, AI trace, environment notes, README.
7. **Final regression and one revision (1.5 h).** `npm ci`, `npm test`, build,
   E2E, package manifest, buyer-feedback revision within the allowed window.

Effective total: about 15 hours, within the 72-hour order window. The current
slice's build/test cost is already sunk and is not charged again; the quote
covers the post-win package and one acceptance revision.

## Scope boundaries

- One case, one room, one reference game, one starter, one acceptance suite.
- No second case, no audio, no save, no back-end, no multiplayer, no
  mobile-specific layout, no paid assets, no real data.
- If the buyer wants a hidden verifier or private repository for blind
  acceptance, that can be delivered through the platform/private channel; the
  public repository keeps the public acceptance tests.
- If the buyer wants a human expert review or a real commercial license beyond
  the project's original content, that requires a separate scope and is not
  claimed here.

## Publication boundary

The public repository may include: task, starter, reference, tests, docs,
screenshots, evidence, license and source manifest. It must exclude:
`submission.json`, pricing basis, platform messages, customer identity,
credentials and any unverified third-party material.
