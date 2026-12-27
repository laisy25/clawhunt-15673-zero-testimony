# Task Requirement (Draft — bid stage)

> This is the draft brief for the game-development task that the final package
> will contain. The final `task/REQUIREMENT.md` will be self-contained, will
> ship with the starter and environment notes, and will not include any
> platform/customer internal text. The current reference game is the target
> behavior described here.

## One-line task

Build **零点证词 / TESTIMONY AT ZERO**, a PlayCanvas 2.25.0 3D deduction
investigation in which the player collects eight evidence cards in a fictional
clock museum, opens a 4-digit safe, and submits the unique suspect, stash
location, time and method for the theft of the zero-hour clock.

## Setting and content

- Fictional “雾港钟表馆 / Fog Harbor Clock Museum”, closed for the night.
- The zero-hour clock is missing from the central display case.
- Four on-duty people: curator 岑罗, conservator 闻栖, night guard 邵临,
  intern archivist 苏禾.
- Four stash locations: archive, restoration bench, freight lift, clock loft.
- Four times: 21:40, 22:10, 22:40, 23:10.
- Four methods: spare key, cloned badge, power cut, forged seal.
- Eight evidence records: wall clock, patrol board, access/lift log, display
  case/seal, spare-key cabinet, duty/phone log, safe/stamp, restoration log.
- The intended answer is the unique combination that satisfies all eight
  evidence records. The reference answer is in the starter/reference package;
  the task brief may omit the solution from the testee-facing copy if the
  package is used as a blind playtest.

## Required behavior

- **R1 Engine and environment.** PlayCanvas 2.25.0, a static Vite build, local
  static server, desktop browser with WebGL2. No external network, no accounts,
  no PlayCanvas editor account needed.
- **R2 Camera.** Orbit camera with yaw/pitch/distance clamps; drag rotates;
  wheel zooms. The title screen may slowly auto-orbit; starting the
  investigation centres the view.
- **R3 3D hotspots.** Eight evidence objects are real 3D objects. A canvas
  click is raycast against their world-space bounds and opens the matching
  evidence card. A DOM label per hotspot opens the same card.
- **R4 Evidence cards.** Each card shows kind, title, short summary and full
  body. “收入案卷” adds it; collection is idempotent; collected cards are
  reviewable in a casefile.
- **R5 Safe.** A 4-digit keypad. Wrong codes are rejected and cleared with a
  readable error. The correct code is `2210` (the last valid patrol time shown
  on the patrol board). Opening the safe yields the safe/stamp evidence.
- **R6 Deduction state.** The answer space is 4×4×4×4 = 256. The eight evidence
  predicates leave exactly one answer; removing the safe evidence leaves two
  suspects; removing the access log leaves four locations.
- **R7 Conclusion.** The conclusion form unlocks only after 8/8 evidence.
  Wrong submissions increment attempts and keep the case open. A correct
  submission closes the case and displays the four fields, the reasoning chain
  and the attempt count.
- **R8 Visuals and assets.** Original content only. 3D geometry from
  PlayCanvas primitives; textures generated at runtime; no third-party art,
  audio or font files; no real data, credentials or personal data. The
  reference uses a dark maritime archive palette (ink/navy, amber brass,
  restrained teal).
- **R9 Testability.** The deduction rules and answer space live in a
  renderer-independent module. Node tests enumerate the 256 candidates and
  check the state machine. A browser test performs real mouse drags, real canvas
  clicks on projected hotspots, keypad input, one wrong and one correct
  conclusion, and a restart. Runtime external requests must be zero.
- **R10 Source and license.** Code MIT; original prose/art/docs CC BY 4.0 (or a
  compatible license) with an explicit AI training/evaluation permission;
  third-party dependencies attributed; no unlicensed production assets.

## Deliverables

1. Original requirement (this brief, self-contained).
2. Starting project or assets (final `starter/`).
3. Reproducible runtime environment and lockfile.
4. Reference finished game.
5. Executable acceptance tests (Node + browser) and/or an Agent playtest plan
   with a 0–100 rubric.
6. Source/provenance and license statement; design log and AI development
   trace; playtest record (bonus).

## Out of scope for the single task

Another case, another room, audio, save slots, a level editor, a back-end,
online leaderboard, multiplayer, mobile-specific layout, localization beyond
Chinese/English labels, real client data, real credentials or third-party
production art. The final starter and blind playtest are post-win deliverables
for the current order.
