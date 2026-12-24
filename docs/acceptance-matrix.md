# Acceptance matrix (Q01)

Status: contract/source gate passes after the Group D cards (23 December
2026): `npm test` passes 2154 tests with 0 failures and the browser check
passes, `npm run build` passes, `node tools/claims-check.mjs` passes, and
`node tools/journey-gate.mjs` passes. The five seeded journey contract steps
(46 checks) and the live-offer audit pass. The last built-app browser journey
run (23 December 2026) passed all six steps (35 checks, including the
Playground stale note check) against `http://127.0.0.1:8765` with 0 console
errors and 0 failed local requests after `npm run build` rebuilt the route
bundles; the local server was started for that check and stopped after it. Console error
capture covers page errors, `console.error`/`assert`, uncaught exceptions, and
browser log errors. The seeded
journey is start → Learn checkpoint → Practice problem → Playground trace and
draft reload → Files save, backup export, and conflict restore. Browser-only
items listed under **Not tested** still have no pass, including LC10, full
RUN07 evidence, VIS06, live AI/voice hardware, and Astra layout checks.

Run these checks:

```bash
node tools/claims-check.mjs
node tools/journey-gate.mjs
node tools/journey-gate.mjs --browser
node tools/journey-browser.mjs
node --test tests/journey-gate.test.js
```

Evidence files:

- `.cache/qa/claims.json` — README/doc claims and U02 agreement.
- `.cache/qa/journey-gate.json` — seeded journey, offers, warnings, browser
  report summary, not-tested list.
- `.cache/qa/journey-browser/latest.json` — six browser steps, checks,
  console errors, failed requests, screenshots, and remaining not-tested items.
- `.cache/qa/journey-browser/<timestamp>/report.json` — per-run browser report.

## Cards

| Card | Status | Evidence | What is verified | What remains |
| --- | --- | --- | --- | --- |
| U01 | Foundation only | `tools/surface-catalog.js`, `tools/surface-map-check.mjs` | 41 routes, alias HTML redirects, navigation exposure | Surface adoption stays in later cards |
| U02 | Foundation only | `app/capability-registry.js`, `tools/capability-check.mjs` | 88 cells match source and picker | Surface gating adoption stays in later cards |
| U03 | Partial adoption (Learn, Practice, Playground resume, Ruby Trail, Original track, Bug Hunt, Learning Lab, Learning Paths, Book Studio, Problem Trails, and Rustlings lab use the ledger; other pages use old keys) | `app/learner-state.js`, `app/learner-state-migrate.js`, `tests/learner-state.test.js`, `tests/bug-hunt.test.js`, `tests/learn-hub.test.js`, `tests/learning-lab.test.js`, `tests/book-progress.test.js` | Dedupe, shared credit, migration, backup round trip; Learn, Practice, Playground resume, Ruby Trail, Original track, Bug Hunt, Learning Lab, Learning Paths, Book Studio, and Problem Trails read it; Bug Hunt migrates `codefield.bughunts.v1` once and repeated solves earn one credit; Learning Lab migrates `codefield.learninglab.v1` once and writes only `codefield.learner.v1`; Learning Paths migrates old Practice/Learn/Recall keys once and reads ledger attempts, completions, and recall snapshot; Book Studio migrates `codefield.books.progress.v1` once, trusts ledger book records after that, and stops writing the old key; Problem Trails migrates its old Practice/trails keys once, marks trail migration, and reads/writes only the ledger; Learn catalog and shared path picker migrate old Learn progress once and read active/completed lesson state from the ledger through `learnCatalogSnapshot`; Rustlings lab state migrates old Learn momentum, labs, retrieval answers, awards and XP once through `rustlingsLabSnapshot` / `updateRustlingsLabState` and the ledger wins after that; Learn reads completed lessons, drafts and resume state through `learnProgressSnapshot` and writes drafts and resume through `saveLearnDraft` / `saveLearnResume`, with no `codefield.learn.v1` write | Other track/lab pages still keep their own progress keys |
| U04 | Partial (wired flow uses narrow flow-context; Learn hub uses full contract) | `app/flow-context.js`, `app/session-context.js`, `app/context-route.js`, `app/resume.js`, `docs/session-context.md`, `tests/session-context.test.js` | Wired flow core keeps file, language, lesson, problem and page modes; shared version-1 session key preserves extra fields; URL/session/default order; URL/route normalization shared in `app/context-route.js`; full compatibility contract still covers seven fields, recovery, and link handoff for Learn hub | Playground flow no longer loads full `session-context.js`, but U02 capability lookup still loads `runtime-registry.js` and the Learn hub still uses the full contract; unused compatibility helper exports removed; total U04 source is larger than before the split, so this is an internal trim; other pages still read URL fields directly |
| U05 | Done (every named run surface uses the contract; browser run not done in this pass) | `app/run-result.js`, `app/run-text.js`, `docs/run-contract.md`, `tests/run-output.test.js` | Narrow result and diagnostic core feeds active status/output; Ruby Trail page call uses `runPageCall` and `runStatusText`; Playground manual success, error, timeout and stale outcomes carry `contract` via `withRunContract` with canonical diagnostics; Practice wraps every manual and live lifecycle outcome (pass, wrong answer, error, timeout, stopped, stale); Learn wraps checkpoint, lesson lab and lesson snippet runs; Voice wraps preview and manual outcomes; Book Studio wraps run, trace, thrown failure and stale outcomes; journey gate checks result fields, failed diagnostics, and stale status mapping | No browser run was done in this pass, so rendered Voice, Book Studio, Learn, Practice and Playground states are not browser-verified; the frozen state machine and compatibility barrel were removed |
| T01 | Goldens + panel model (browser panel/parity open) | `tests/trace-goldens.test.js`, `tests/fixtures/trace/goldens/`, `src/trace-view.js` | Six core cases for JS, Python, and Ruby (18 recorded goldens), frames/returns; panel model checked against all 18 recorded goldens: ready for loop/map/output cases, no-change for call-return and recursion, error for exception, stale wins on edited source, Ruby inferred count 1, changes and calls filters match steps; open gap: goldens keep output as one `trace.output` string with no step-level `outputDelta`, so the output filter has no golden match | Browser panel/extension parity, step-level output interleave, and VIS06 visual gate not run; planned extension-tab draft round trip open; picker stays gated |
| C01 | Partial (Learn, Ruby Trail, Original track, Bug Hunt, Learning Lab, Learning Paths, Book Studio, Problem Trails, and Rustlings lab use the ledger; other tracks keep old keys) | `app/learn-hub.js`, `tools/learn-hub-check.mjs`, `tests/learn-hub.test.js`, `tests/learning-lab.test.js`, `tests/book-progress.test.js`, `tests/practice-loop.test.js` | Alias redirects, catalog, next lesson, Practice handoff, Learn ledger use; Original track migrates old Practice attempts once and reads solved challenges from `solvedProblemKeys`; Ruby Trail reads/writes the ledger; Bug Hunt migrates old drafts and solved hunts once and reads/writes the ledger; Learning Lab migrates old state once and reads/writes the ledger; Learning Paths migrates old keys once and reads ledger attempts, completions, and recall snapshot; Book Studio migrates old book progress once and reads/writes only the ledger; Problem Trails migrates old Practice/trails keys once and reads/writes only the ledger; Rustlings lab state reads and writes the ledger through `rustlingsLabSnapshot` / `updateRustlingsLabState`; Learn reads and writes its progress through `learnProgressSnapshot` / `saveLearnDraft` / `saveLearnResume` and no longer writes the old Learn key; Ruby Trail and Original Track next controls use `nextLessonStep` | Some lab pages still use old progress keys |
| C02 | Partial (LC06 finder wired; LC10 open) | `app/practice-loop.js`, `tools/practice-loop-check.mjs`, `tests/practice-loop.test.js` | Loop stages, finder filters (Language and Track controls wired through `filterPracticeProblems`), mismatch/retry, credit, draft round trip | LC10 ten-problem browser signoff not done; new finder controls not browser-clicked |
| R01 | Partial (Files backup/restore browser pass; quota dialog wired) | `app/backup.js`, `app/storage-recovery.js`, `app/projects.js`, `tools/storage-recovery-check.mjs`, `tools/journey-browser.mjs` | Preview restore, conflict choices, quota plan; Files backup, restore, and recovery dialogs wired; browser backup export/download, restore preview, Keep both conflict choice, conflict copy, and reload pass | Quota recovery dialog browser click-through remains open; the unused workspace-store migration prototype was removed |
| R02 | Partial (Playground note wired; stale note browser check passed; other R02 states not browser-tested) | `app/status-message.js`, `app/status-view.js`, `tools/status-rule-check.mjs`, `tests/state-rule.test.js`, `tools/journey-browser.mjs` | 7 states on 4 wired pages (15 seeded scenarios), page `renderStatus()` states checked against the seed map, retry input, U05 mapping, redaction; Learn, Practice, Files, and Playground degraded runtime note render messages through the adapter; Learn's path picker no-results state renders the shared status with Edit search; active status module no longer imports capability registry or full run contract; journey browser check asserts the Playground note and passed on 23 December 2026 (Playground step 7 browser checks, stale note `stale | Run again | ./problems-v2.html?mode=problem`; full browser journey 6/6, 0 console errors, 0 failed local requests) | Failed and offline Playground notes, quota/migration states, and full R02 state browser checks remain open; unsupported state/capability lookup removed from active table; 19-route × 8-state matrix intentionally not expanded |
| R04 | Partial (remote fallback checked for Rust, C++, C#; Nick review open) | `tools/language-content-check.mjs`, `docs/language-parity.md`, `tests/language-content.test.js` | Real JS checkpoints/examples, starter coverage, C entry points, U02 agreement; remote fallback through `runProgram` checked live on 23 December 2026 with good code, a compile error and a timeout for Rust Playground, Compiler Explorer C++ and C#; the local route was unreachable from Node in this run, so the fallback paths ran; deferral to the remote provider is also covered by `tests/execution-fallback.test.js` | Rust timeout arrives as HTTP 500 and is shown as `Execution service returned HTTP 500`; C# needs `using System;` on Compiler Explorer; C++/C# timeouts show the compiler's killed message; Nick review (card B5) open; Language path picker guarded by U02 |
| S01 | Partial (wired flow only: Playground start/Continue and Learn/Practice nextAction; browser pass) | `app/next-step.js`, `app/resume.js`, `app/learn.js`, `app/practice.js`, `app/index-deferred.tpl`, `app/playground-workspace.css`, `tests/next-step.test.js`, `tools/journey-browser.mjs` | Three goals, language picker with language-matched first lessons, Continue, next action, back link for Playground/Learn/Practice only; unwired trail/Files/board/scene routes fall back to Playground; Learn footer and Practice next-problem call nextAction; visible start choices, saved language context, next-lesson click, one visible Continue after reload, and legacy practice-key fallback pass in browser | Other pages keep local next-action controls; trail/board/scene/Files/end-state rules removed; Astra layout review remains open |
| Q01 | Contract/source and built-app browser journey gates pass | `tools/journey-gate.mjs`, `tools/journey-browser.mjs`, `tools/claims-check.mjs`, `docs/acceptance-matrix.md` | Seeded contract journey (5/5, 46 checks), built-app browser journey (6/6, 35 checks, 0 console errors, 0 failed local requests), claims check, source offer audit, not-tested record (7 items) | Practice Elixir offer fixed; Language path guarded by U02; LC10, full RUN07 browser evidence, VIS06, optional assistant/voice UI, quota/R02 states, non-JS runtimes, other viewports, cross-browser/OS/assistive checks, live AI/voice, and Astra layout checks remain open |

## Claims

- U02 facts: 11 offered languages; Run works in 10; Practice works in 10;
  Trace has 0 `ready` languages (9 `limited`); Lesson solutions work in 9.
- README claim fixed: "guided practice in 10 languages (Elixir is export-only)."
  The old line claimed 11 languages.
- README Practice example list (Ruby, Python, JavaScript, Rust, C++, C#, Java,
  Crystal) matches U02 `practice` works.
- Trace picker claim rule: no README sentence claims the picker offers Trace
  while U02 has 0 `ready` languages. `docs/trace2-language-coverage.md` states
  the picker stays closed.
- Every new contract doc must carry an honest status/limitation note; the
  acceptance matrix must list every card, record the built-app browser pass,
  and keep the remaining not-tested browser items visible.
- Passing contract tests do not mean page adoption. Removed contract-only
  layers (U06, C03, C04, R03) are no longer listed as checks.

## Tested

- Full test suite (`npm test`): 2176 tests, 2172 pass, 0 fail, 4 skipped,
  plus 1/1 browser check pass (23 December 2026, after the A4 browser run).
  Two earlier E7 full runs hit only transient process timeouts (rustlings
  browser page start, then one Python spawn); each affected suite passed on
  rerun. The 2 pre-existing failures were cleared by B1/B2.
- 2.0 Learn lesson-loop media (`D4`, 23 December 2026): `app/lesson-loop.js`
  normalizes pack `media[]` for the active lesson with bounds and rejects bad
  entries; `app/content-sdk.js` exposes pack media and reviews from
  `contentCurriculum`; `app/learn.js` passes the hydrated track media;
  `tests/lesson-loop.test.js` covers model, fake-DOM text-only render (alt,
  captions, transcript, no img/iframe) and source wiring. Reviews remain open
  for D5; rendered media in a browser was not part of this pass.
- 2.0 Learn lesson-loop reviews (`D5`, 23 December 2026): `app/lesson-loop.js`
  normalizes pack `review[]` cards for the active lesson with bounds and rejects
  bad entries; quiz cards gate reveal on a choice, open cards reveal directly,
  and pass/fail self-ratings record `source: recall` evidence in the shared
  ledger with retry-safe source ids; `app/learn.js` passes hydrated track
  reviews; `tests/lesson-loop.test.js` covers model, evidence helper, fake-DOM
  reveal/record flow and source wiring. Rendered reviews in a browser were not
  part of this pass.
- 2.0 JavaScript practice auto-check (`E3`, 23 December 2026):
  `app/practice-harness.js` supports JavaScript write, debug and extend items
  with tests alongside Python, picks the target function from authored or
  learner code, compares JSON test values strictly with key-order-free object
  equality and reports bounded results through the shared parser; the
  lesson-loop runner passes the harness language to the existing browser
  worker, with no new storage key. `tests/practice-harness.test.js` covers
  support, build, missing-function errors and real Node runs (pass, fail,
  exceptions, noisy output, strict values); `tests/lesson-loop.test.js` covers
  JavaScript write/debug/extend editor cards, `.js` filenames and recorded
  evidence. Rendered JavaScript cards in a browser were not part of this pass.
- 2.0 durable Recall question fingerprints (`E4`, 23 December 2026):
  `app/recall-model.js` adds `questionFingerprint` and stores a bounded
  8-character prompt fingerprint on content cards and saved card state through
  `captureQuizAnswer`, `recordRecallChoice` and `reviewRecallCard`;
  `reconcileRecallCards` migrates a legacy `lessonId::q<sectionIndex>` card to
  the card whose prompt fingerprint matches, stamps legacy cards in place and
  detaches mismatched records; `app/recall-deck.js` and `app/learn.js` pass
  fingerprints and reconcile on load. `tests/recall.test.js` covers fingerprint
  stability and bounds, save round trips, migration, in-place stamping,
  mismatch rejection and source wiring; `app/content/recall-index.js` and
  `app/offline-recall-index.js` were regenerated with `tools/build-content-index.js`
  so all 562 indexed cards carry the fingerprint. Rendered reorder behaviour in
  a browser was not part of this pass.
- 2.0 code-reading mistakes feed weak-concept evidence (`E5`, 23 December 2026):
  `app/recall-model.js` adds `recallEvidenceInput` and `recordRecallEvidence`,
  which turn a Recall answer on a concept card (wrong or right) into a
  `learning.evidence` event with `source: recall`, the card concept and level,
  and a duplicate-safe source id (`recall:<cardId>:<result>@<attempt>`);
  `app/recall-deck.js` records evidence for choice answers and for open-card
  ratings (Again = fail, other ratings = pass) in the shared ledger;
  `tests/recall.test.js` covers mapping, wrong and right evidence, dedupe and
  source wiring; `tests/learning-evidence.test.js` covers validation, dedupe
  and the corrected answer. A rendered deck flow in a browser was not part of
  this pass.
- 2.0 7 and 30 day delayed review measure (`E6`, 23 December 2026):
  `app/recall-model.js` adds a bounded review log (`RECALL_REVIEW_LOG_LIMIT =
  300`, newest kept) inside `codefield.recall.v2` with card id, time, result
  and rating, appended by `reviewRecallCard`; `app/recall-deck.js` passes the
  explicit correct/wrong result on rating; `app/learning-measure.js` adds
  `delayedReview7DayRate` and `delayedReview30DayRate` from reviews at least 7
  or 30 days after the previous review of the same card, uses the 7-day rate
  for `delayedReviewRate` when a log exists and keeps the old reviewed-card
  proxy when no log exists; `validateLearningReport` covers the new fields.
  `tests/recall.test.js` covers log append, result rules, normalization and the
  bound; `tests/learning-measure.test.js` covers 7/30-day rates, proxy
  fallback and validation. No browser run was part of this pass.
- C01 track pages share the next-lesson helper (`E7`, 23 December 2026):
  `app/ruby-trail.js` builds a synthetic id/title sequence per trail and calls
  `nextLessonStep` to find the target index for its Next control, keeping the
  previous control and lesson list; `app/original-track.js` calls
  `nextLessonStep` over `originalProblems` for its Next guide control, keeping
  the chapter list and `?problem=` navigation; `tests/learn-hub.test.js`
  covers source wiring, the sequence order for both pages and the null step at
  the end. No browser run was part of this pass.
- App build (`npm run build`): passed after B4 and rebuilt the route bundles
  (30 route entries, 430 JS files, 12860 KiB; 33 CSS files, 5436 KiB);
  `node --test tests/route-build.test.js`: 6/6 pass.
- `node tools/surface-map-check.mjs`: 43 routes (19 canonical, 4 alias, 7 lab,
  7 utility, 6 internal), 0 errors.
- Built-app browser journey gate (`node tools/journey-gate.mjs --browser` and
  `node tools/journey-browser.mjs`): 6/6 steps, 35 checks, 0 console errors,
  0 failed local requests on local Edge headless at 1280×900 against
  `http://127.0.0.1:8765`:
  - `start` (8 checks): built Playground hydrates; dedicated
    `#start-flow-host` is visible while the old `.learning-shortcuts` bar stays
    hidden; visible three-goal start choices; Learn language choices appear;
    JavaScript choice saves goal and language to the ledger, stores language in
    the narrow U04 flow context, and opens Learn.
  - `learn` (5 checks): Welcome lesson checkpoint draft passes with `Run & check`;
    completion saves once in the shared ledger; clicking the footer next action
    opens the next lesson.
  - `practice` (5 checks): Two Sum opens in JavaScript; solution passes all
    published examples; next unsolved action opens a new non-loading problem
    title and changed problem URL.
  - `playground` (6 checks): one visible Continue item; JavaScript run prints
    the marker; browser trace steps are recorded; draft and language restore
    after reload; Continue stays visible.
  - `files` (10 checks): Files saves an edit; Backup downloads valid JSON with
    the library; local edit creates a restore conflict; preview dialog opens;
    choosing Keep both restores the backup value, keeps the local edit in
    conflict copies, and closes the dialog.
  - `legacy` (1 check): old practice key shows one visible Resume link in the
    dedicated `#start-flow-host` while the old `.learning-shortcuts` bar stays
    hidden.
- Legacy critical journey (`node tools/critical-journey.mjs`): 12/12 steps
  (Playground edit, run, save, reload, restore, break, retry; Practice open,
  run, break, retry), 3 traces, 0 console errors, 0 failed requests. This run
  follows the hydration wait added to `tools/critical-journey.mjs` and the
  current `?p=` Practice query; evidence `.cache/qa/journey/latest.json`.
- R01/R02/S01 page wiring and browser checks: `node tools/status-rule-check.mjs`
  passes 15 seeded messages across the 4 wired pages and the 7 states they
  render with 0 errors, and records 4 pages using the status adapter
  (`index.html`, `learn.html`, `problems-v2.html`, `projects.html`);
  `node tools/storage-recovery-check.mjs` passes 28/28 checks including the
  Files backup/restore/recovery UI source checks and recovery export of the
  open editor edit; `node tools/claims-check.mjs`,
  `node tools/journey-gate.mjs`, `node tools/language-content-check.mjs`, and
  `node tools/perf-module-check.mjs` pass. The browser journey exercised the
  backup/restore dialogs; quota recovery and all R02 states were not clicked
  through.
- Performance polish: the `next-step` static source closure is 78,418 bytes
  in 7 files (down from 91,401), because the wired flow imports the narrow
  `app/flow-context.js` and shared `app/context-route.js` instead of full
  `app/session-context.js`. The `status-message` static closure is 49,827 bytes
  in 6 files (down from 78,117 bytes in 7 files), because it imports
  `app/run-result.js` and shared `app/run-text.js` and no longer loads the run
  state machine, capability registry, or runtime registry. The `run-output`
  closure is 58,792 bytes in 10 files (down from 65,161 bytes in 9 files).
  `node tools/perf-module-check.mjs` reports repeated legacy migration
  5.513 ms, `readHubLessonCompletions` 5.614 ms, first migration of a fresh
  legacy profile 2.086 ms, `updateLearnerState` 0.421 ms, and `pageFlow`
  1.770 ms on the 120-lesson model. Browser timings were not measured.
- Seeded journey contract steps: start (11 checks), Learn (7), Practice (7),
  Playground (9), Files (12) — all pass.
- `node tools/journey-gate.mjs` — seeded contract steps and source offer
  audit pass; exit code is 0. `node tools/journey-gate.mjs --browser` adds the
  browser report (`contract-source+browser`) and passes 5/5 contract steps and
  6/6 browser steps; exit code is 0.
- `node tools/claims-check.mjs` — README claim and doc disclosure rules pass
  after the README fix.
- `node --test tests/journey-gate.test.js` — claims drift, offer failure,
  seeded journey, real README/docs/matrix, browser report merge, and evidence
  shape pass.
- Card check scripts and tests listed in the table above ran in earlier waves
  of this work; each card doc records its own focused command and result. The
  polish pass re-ran the docs, claims, journey-gate, and language checks.

## Failed

- No failures in the contract/source or built-app browser gate after this pass.
- Resolved: `app/resume.js` mounted the first-use start choices and Continue
  link in `.learning-shortcuts`, but Playground density rules hid that slot
  and its `div` children after hydration. The browser gate caught the hidden
  choices. `app/resume.js` now mounts them in the dedicated `#start-flow-host`
  with compact rules in `app/playground-workspace.css`; the old shortcut bar
  stays hidden. The browser start step verifies the visible host, goal and
  language choices, and hidden old bar.
- Resolved: `app/problems-v2.html#practice-language` no longer offers Elixir,
  which U02 marks `unavailable` for Practice. `app/language-path.js` now filters
  its picker with `capabilityWorks(language, 'lessonExamples')`.

## 24 December 2026 additions

- Editor unification: lesson-loop auto-checked practice cards now mount the
  shared `createEditor` module instead of a private textarea/gutter/highlighter.
  The shared editor API gains `setDisabled(disabled)`, which locks input while
  Python tests run. `tools/editor-unification-check.mjs` passes 68 checks at
  390×844 and 1440×900 across lesson-loop, Playground, Practice, Documentation
  Lab, Ruby Trail and Voice. The capability matrix and authoring exceptions are
  in [editor-parity.md](editor-parity.md).
- VIEW02 compact landscape: in a short landscape window (for example the phone
  soft keyboard at 844×260), the live visualizer pushed `#live-preview-output`
  below the visible runner body. The compact phone-polish block now hides the
  visualizer at `max-height: 480px`, so the output owns the runner height.
  `tools/view02-dual-view-check.mjs` passes 373 checks, 0 failed.
- Shared learner ledger: independent-practice, first-session-audit,
  learn-first-loop, flow05 and core workflow checks read `codefield.learner.v1`
  (lesson completion in `progress.lessons`, drafts in `drafts["learn:<id>"]`)
  instead of the retired `codefield.learn.v1` mirror. Flow09 passes 82 checks
  and 14 destination link checks; first-session-audit passes 9/9 steps at 390
  and 1440 px with 0 console errors.
- Workflow checks aligned with the current layout: result tabs may wrap to an
  equal 2×3 or 3×2 grid in the narrow result rail; the Practice rail strip may
  include the inline workspace dock; the Playground rail check waits for the
  collapsed header handle after late hydration; the collapse-tabs check types
  into the hydrated shared editor; the core backup check waits for the async
  export to finish.
- LeetCode extension: `local-worker.js` now provides `observe.wrap` and
  `observe.throwError` to match the trace contract; extension tests pass 6/6 and
  the dist bundle was rebuilt with `node build.mjs`.
- Claim bounding after audit: "one editor" now names Codefield workspace
  surfaces, and the separate Iron UP lab (`app/iron-engine/index.html`, three
  local textareas) is explicitly listed as an exception in
  [editor-parity.md](editor-parity.md) and tracked as EDIT03. First-session
  friction found by the audit (Practice in the phone More menu; 3.7 s Resume
  delay) was closed by FLOW11 and FLOW12 (Done): the phone header shows
  Playground, Learn and Practice beside More, and the static Resume host shows
  the Continue link at first paint (35 ms at 390 px in the first-session audit).
  Script names in [WORKSPACE-READINESS.md](WORKSPACE-READINESS.md) now match
  the real files (`flow06-shell-check.mjs`, `flow08-guided-retry-check.mjs`,
  `view03-trace-details-check.mjs`).

## Not tested

- Astra layout, CSS, spacing, and responsive visual checks (owned by Astra 6.3).
  The browser gate checked functional visibility only, not visual design.
- Live AI model send, provider fallback over the network, microphone, and
  speaker hardware.
- Optional assistant/voice UI click-through.
- LC10 ten-problem browser signoff, RUN07 all-language browser trace evidence,
  and extension-tab draft round trip (these browser gates are not tested).
- VIS06 visual-truth comparison and app/extension trace parity browser check.
- Quota recovery dialog, all R02 retry states, non-JS runtime execution, and
  viewports other than 1280×900.
- Cross-browser, OS, and assistive-technology checks.

## Gate IDs

| ID | Evidence link | Result |
| --- | --- | --- |
| RUN07 | `docs/run-contract.md`, `.cache/qa/journey-gate.json` (Playground step), `.cache/qa/journey-browser/latest.json` | Result core and journey checks pass; seeded Playground browser run recorded a JavaScript trace; all-language trace browser evidence not tested |
| LC10 | `.cache/qa/practice-loop.json`, `.cache/qa/journey-gate.json` (Practice step) | Model checks pass; LC06 finder controls source-verified; browser Practice step passes one problem; ten-problem browser signoff recorded `not-run` |
| DOC10 | `.cache/qa/claims.json` | Claims check pass after README fix |
| G01 | `.cache/qa/journey-gate.json`, `.cache/qa/journey-browser/latest.json` | Seeded contract journey (5/5, 46 checks) and built-app browser journey (6/6, 35 checks) pass; remaining browser gates are in **Not tested** |

## Warnings

- No source-offer warnings remain. LC10, full RUN07 browser evidence, VIS06,
  optional assistant/voice UI click-through, quota/R02 states, non-JS runtimes,
  other viewports, cross-browser/OS/assistive checks, live AI/voice hardware,
  and Astra layout checks remain open as listed in **Not tested**.
