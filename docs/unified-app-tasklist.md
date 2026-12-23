# Codefield app cohesion tasklist

Status: active (18 December 2026)

Scope: behaviour, routes, state, content, and checks. No card owns layout, CSS,
spacing, breakpoints, or visual polish; Astra 6.3 keeps that work. Keep the
completed shell contracts in [unified-app.md](unified-app.md), and do not redo
completed core work.

Use one owner per card. Take a card only when its `Needs` cards are done. Split
an L card before starting if it needs more than five focused days.

## Progress

| ID | Card | Size | Needs | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| U01 | One surface map and route rule | M | — | Foundation only | `tools/surface-catalog.js`, `tools/surface-map-check.mjs`, `docs/surface-map.md`, `tests/surface-map.test.js` |
| U02 | One language capability registry | M | — | Foundation only | `app/capability-registry.js`, `tools/capability-check.mjs`, `docs/capability-matrix.md`, `tests/capability-registry.test.js` |
| U03 | One learner state and progress ledger | L | U01 | Partial adoption (Learn, Practice, Playground resume, Ruby Trail, Original track, Bug Hunt, Learning Lab, Learning Paths, Book Studio, Problem Trails, and Rustlings lab use the ledger; other pages use old keys) | `app/learner-state.js`, `app/learner-state-migrate.js`, `docs/learner-state.md`, `tests/learner-state.test.js`, `tests/bug-hunt.test.js`, `tests/learn-hub.test.js`, `tests/rustlings-lab-state.test.js` |
| U04 | One session context and URL rule | M | U01 | Partial (wired flow uses narrow flow-context; Learn hub uses full contract) | `app/flow-context.js`, `app/session-context.js`, `app/context-route.js`, `app/resume.js`, `docs/session-context.md`, `tests/session-context.test.js` |
| U05 | One run result and diagnostics contract | L | U02, U04 | Done (every named run surface uses the contract; browser run not done in this pass) | `app/run-result.js`, `app/run-text.js`, `docs/run-contract.md`, `tests/run-output.test.js` |
| T01 | Trace v1 release gate | L | U02, U05 | Goldens + panel model (browser panel/parity open) | `tests/trace-goldens.test.js`, `tests/fixtures/trace/goldens/`, `src/trace-view.js` |
| C01 | One Learn hub | L | U01, U03, U04 | Partial (Learn, Ruby Trail, Original track, Bug Hunt, Learning Lab, Learning Paths, Book Studio, Problem Trails, and Rustlings lab use the ledger; other tracks keep old keys) | `app/learn-hub.js`, `docs/learn-hub.md`, `tests/learn-hub.test.js`, `tools/learn-hub-check.mjs`; Ruby Trail and Original Track next controls use `nextLessonStep` |
| C02 | One Practice and problem loop | L | U02, U03, U04, U05 | Partial (LC06 finder wired; LC10 open) | `app/practice-loop.js`, `docs/practice-loop.md`, `tests/practice-loop.test.js`, `tools/practice-loop-check.mjs` |
| R01 | One storage, backup, and recovery path | L | U03 | Partial (Files backup/restore browser pass; quota dialog wired) | `app/backup.js`, `app/storage-recovery.js`, `app/projects.js`, `docs/storage-recovery.md`, `tools/storage-recovery-check.mjs`, `tools/journey-browser.mjs` |
| R02 | One empty, error, and degraded-state rule | M | U02, U05 | Partial (Playground note wired; stale note browser check passed; other R02 states not browser-tested) | `app/status-message.js`, `app/status-view.js`, `docs/state-rule.md`, `tests/state-rule.test.js`, `tools/status-rule-check.mjs`, `tools/journey-browser.mjs` |
| R04 | Language and content truth audit | L | U02 | Partial (remote fallback checked for Rust, C++, C#; Nick review open) | `tools/language-content-check.mjs`, `docs/language-parity.md`, `tests/language-content.test.js`; dated remote fallback evidence added to docs/language-parity.md |
| S01 | One start, continue, and next-step flow | M | U01, U03, U04 | Partial (wired flow only: Playground start/Continue and Learn/Practice nextAction; browser pass) | `app/next-step.js`, `app/resume.js`, `docs/start-flow.md`, `tests/next-step.test.js`, `tools/journey-browser.mjs` |
| Q01 | One journey gate and claims check | L | all cards above | Contract/source and built-app browser journey gates pass | `tools/journey-gate.mjs`, `tools/journey-browser.mjs`, `tools/claims-check.mjs`, `docs/acceptance-matrix.md`, `tests/journey-gate.test.js` |

Status labels: **Foundation/contract** means the module, doc, and checks exist but page adoption is still open. **Partial** means the listed pages use it, while other pages still wait. **Goldens/model** means the test-level gate passes, not the browser UI. See [acceptance-matrix.md](acceptance-matrix.md) for what is verified and what remains.

All 13 cards now have their contract, check, doc, or tests in place where the
card is still active. Do not read that as full product completion: most Done
criteria still need page wiring. Some cards wire real pages (C01 Learn, C02
Practice credit, S01 Playground start/Continue and Learn/Practice next actions,
R02 status messages on Learn, Practice, and Files, R01 Files backup/restore and
quota recovery dialogs). `docs/acceptance-matrix.md` lists exactly what is
verified and what remains open per card. The contract/source journey gate and
the built-app browser journey gate pass for the seeded profile (5/5 contract
steps, 46 checks; 6/6 browser steps, 35 checks, 0 console errors, 0 failed
local requests). Browser visual checks (Astra), LC10, full RUN07 browser
evidence, VIS06, optional assistant/voice UI, quota/R02 states, non-JS runtimes,
other viewports, cross-browser/OS/assistive checks, and live extension/AI
hardware checks are still not tested, so this tasklist does not claim a finished
browser release.

U01 lists the non-canonical routes that still have shared-navigation links.
U02 gives one read API for capabilities. U03 is the shared learner ledger.
U04 is the session context and link rule. U05 is the narrow run result core.
Cards that still read old keys or draw their own messages/runs keep their
existing code until the listed page adoption is done. The acceptance matrix
records each remaining gap.

## Next work (18 December 2026)

- **Keep first:** the browser journey gate, U02 capability registry, U03 learner
  ledger, S01 Playground start/Continue and Learn/Practice next action, R01
  backup/restore, R02 messages on wired pages, and the T01 trace core.
- **2.0 pass (18 December):** the U03 ledger now also carries `learning.evidence`
  events. The learning graph, prediction lock, Today panel, Recall v2 evidence
  cards, trace disclosure, hint ladder, learning report, Open Learning Pack v2
  and the BookBot and Fix-It packs shipped. See
  [codefield-2.0-implementation.md](codefield-2.0-implementation.md) for the
  shipped list and remaining gaps; the browser journey still covers the seeded
  core flow, not the new 2.0 controls.
- **Done in this pass:** S01 now covers only Playground, Learn, and Practice
  (trail, board, scene, Files, book, and end-state rules removed); the wired
  flow uses the narrow `app/flow-context.js` core with file, language, lesson,
  and problem, while the full `app/session-context.js` stays for the Learn hub
  and frozen contracts. Unused compatibility helper exports were removed, and
  URL/route normalization is shared in `app/context-route.js`. This is an
  internal trim: U04 total source is still larger than before the split, and
  U02 capability lookup in `next-step.js` still loads `runtime-registry.js`.
- **Done in this pass (size cut):** removed the unused U06 command registry,
  C03 lab contract, C04 project-file model, and R03 assistant contract, plus
  their tests, checks, and docs. U05 now keeps only the narrow
  `app/run-result.js` core and shared `app/run-text.js`; the frozen state
  machine and compatibility barrel are gone. R01 dropped the unused
  `workspace-store` migration prototype and keeps backup and quota recovery.
  R02 keeps only the seven states the three wired pages render (12 seeded
  scenarios); unused public helpers were removed across the active modules.
  Vendored Prism and Acorn code is compact, and dead test-only helpers were
  removed.
- **Simplify next:** no new contract surface. Add states, fields, or helpers
  only when a wired page needs them.

## 1. Foundation contracts

### U01 · One surface map and route rule — M

- **Owns:** `tools/surface-catalog.js`, `tools/surface-map-check.mjs`, `docs/surface-map.md`, `tests/surface-map.test.js`.
- **Gap:** There are 41 HTML routes, including nested pages under `app/roadmap/` and `app/iron-engine/`. The same learner job has more than one page. Labs, demos, and internal boards sit beside learner work. New routes have no rule.
- **Work:** List every route with its job, main action, state (canonical, alias, lab, utility, internal), and owner. Pick one canonical route for each job. Keep old URLs valid, and check alias HTML still redirects to its canonical target. Report non-canonical nav links for later cards.
- **Done:** The check fails on an unlisted route, a missing app file, an alias with a bad target or job, an alias page whose redirect or canonical link is wrong, or a second route for one job. The primary rail uses only canonical routes. No nav link points to an alias or an unlisted route. `npm run check:surface-map` passes.
- **Status:** Foundation only. The map, alias check, and nav exposure list pass; later cards still own page adoption.

### U02 · One language capability registry — M

- **Owns:** `app/capability-registry.js`, `tools/capability-check.mjs`, `docs/capability-matrix.md`, `tests/capability-registry.test.js`.
- **Gap:** The runtime registry covers execution only. Trace, live values, methods, practice, diagnostics, translation, and lesson examples have no shared status. Pages can offer actions that fail.
- **Work:** One table per language and feature: `ready`, `limited`, `unavailable`, or `planned`, with a reason, next step, and evidence. Export lookup helpers for surfaces. Check the table against the source modules, evidence files, and the Playground picker.
- **Done:** `npm run check:capabilities` passes. The matrix matches the source modules and the picker. Evidence files exist. `capabilityWorks` tells whether any working path exists; `capabilityReady` gates a normal action or picker entry, so the Trace picker stays closed until T01 passes. Adoption by each surface is part of C01, C02, T01, R02, R03, and R04.
- **Status:** Foundation only. Matrix check passes; surfaces adopt it per card (R04 guards the Practice and Language path pickers).

### U03 · One learner state and progress ledger — L

- **Owns:** `app/learner-state.js`, `app/learner-state-migrate.js`, `docs/learner-state.md`, `tests/learner-state.test.js`.
- **Gap:** Progress and drafts live in separate modules: Learn, checkpoints, Practice, resume, Book Studio, Ruby Trail, Rustlings, and the workspace library. Work done on one surface may not count on another. Backup does not cover all of it.
- **Work:** Add one versioned local store for activity, progress, draft pointers, recent items, and resume data. Give each surface one adapter. Migrate current keys without loss. Add two queries: `continue` and `next step for this context`.
- **Done:** Old data migrates without loss. One lesson completion shows once in Learn, Practice, and Trail. Reload and backup restore give the same state. A repeated event gives no double credit.
- **Status:** Partial. Learn, Practice, Playground resume, Ruby Trail, Original track, Bug Hunt, Learning Lab, Learning Paths, Book Studio, Problem Trails, and Rustlings lab use the ledger; other pages still write old keys. Rustlings lab momentum, labs, retrieval answers, awards, XP and combos migrate once from `codefield.learn.v1` through `rustlingsLabSnapshot` / `updateRustlingsLabState`, and the ledger wins after that; Learning Lab state migrates once from `codefield.learninglab.v1` and writes only `codefield.learner.v1`; Learning Paths reads attempts, completions, and its recall snapshot from `learningPathsSnapshot` after migration instead of old Practice and Learn keys; Book Studio migrates `codefield.books.progress.v1` once, trusts the ledger after that, and never writes the old key; Problem Trails migrates its old Practice/trails keys once and reads/writes only the ledger; the Learn catalog and shared path picker read active and completed lesson state through `learnCatalogSnapshot` after migration instead of reading `codefield.learn.v1` directly; Learn itself reads completed lessons, drafts and resume state through `learnProgressSnapshot` and writes drafts and resume through `saveLearnDraft` / `saveLearnResume`, so it no longer writes `codefield.learn.v1`. See `docs/learner-state.md`.
- **Needs:** U01.

### U04 · One session context and URL rule — M

- **Owns:** `app/flow-context.js`, `app/session-context.js`, `app/context-route.js`, `docs/session-context.md`, `tests/session-context.test.js`.
- **Gap:** Each page asks again for language, project, file, lesson, and problem. Some links lose context. Refresh or Back can reset it. Learn → Practice is the only full handoff.
- **Work:** Define one context: project, file, language, runtime, lesson, problem, and view. Read it in this order: URL, saved session, defaults. Links carry what they need. Bad or deleted IDs show a recovery message.
- **Done:** One file and language survive Playground → Learn → Practice → Playground. Refresh, Back, and a shared URL restore the same context. A missing ID offers recovery and does not reset silently. `npm run check:session-context` passes.
- **Status:** Partial. The wired Playground/Learn/Practice flow uses `app/flow-context.js` with file, language, lesson, problem, and page mode links; `app/resume.js` and `app/next-step.js` no longer load full `session-context.js`. U02 capability lookup in `next-step.js` still loads `runtime-registry.js`. The Learn hub and frozen assistant/lab contracts still use the full compatibility contract, and frozen surfaces are not wired to it yet. Other pages still read URL fields directly. Unused compatibility helper exports were removed, and URL/route normalization is shared in `app/context-route.js`. This is an internal trim; total U04 source is still larger than before the split. See `docs/session-context.md`.
- **Needs:** U01.

### U05 · One run result and diagnostics contract — L

- **Owns:** `app/run-result.js`, `app/run-text.js`, `app/run-lifecycle.js`, `app/run-output.js`, `app/error-guidance.js`, `docs/run-contract.md`, `tests/run-output.test.js`.
- **Gap:** Playground, Practice, Learn checkpoints, Book Studio, and Voice show different run states and error text. Timeout, stop, stale, and unsupported states differ. Inline diagnostics appear in some places only. Output follow rules differ.
- **Work:** Define one result object: revision, status, output, diagnostics, timing, and optional trace ref. Every run path uses it. Each diagnostic has line, column, severity, plain cause, next action, and raw text.
- **Done:** Every run surface uses the same result object. Tests cover success, error, timeout, and stale fields. JS, Python, and Rust errors show the same fields. RUN03, RUN04, and RUN08 checks pass.
- **Status:** Done (every named run surface uses the contract; browser run not done in this pass). `app/run-result.js` feeds active status and output code (`app/status-message.js`, `app/run-output.js`), and `app/run-text.js` shares text helpers. Ruby Trail uses `runPageCall` and `runStatusText`; Playground wraps manual run outcomes with `withRunContract`; Practice wraps every manual and live lifecycle outcome; Learn wraps checkpoint lifecycle outcomes, lesson lab Run and Check results, and lesson snippet runs; Voice wraps preview and manual outcomes; Book Studio wraps run, trace, thrown failure, and stale outcomes. All keep the legacy display fields beside the canonical contract. The state machine, compatibility barrel, and diagnostics bundle were removed. No browser run was done for this card, so rendered states are not browser-verified. See `docs/run-contract.md`.
- **Needs:** U02, U04.

## 2. Trace gate and merged surfaces

### T01 · Trace v1 release gate — L

- **Owns:** `src/trace-*.js`, `app/trace*.js`, `app/python-record.py`, `app/ruby-value-history.js`, `app/record-trace.js`, `app/practice-trace.js`, `tests/trace*.test.js`.
- **Gap:** Trace 2.0 has an envelope, formatter, diff, and story. No environment passes the v1 gate yet. JS, Python, and Ruby lack the six goldens, structured frames, and full return pairing. The Trace panel lacks stale, truncated, error, and no-change states.
- **Work:** Add the six core fixtures and goldens: `loop-mutate-array`, `map-set-delete`, `call-return`, `recursion-factorial`, `exception`, and `output-interleave`. Emit frames and return pairs from each adapter. Build one Trace panel with all states. Run the app and extension parity check.
- **Done:** JS, Python, and Ruby pass all six goldens and the shared panel check. The picker offers Trace only where U02 says it is ready. Inferred steps are labelled. An edited source never shows an old trace.
- **Status:** Goldens pass for JS, Python, and Ruby, and the panel model matches all 18 recorded goldens (states, stale-wins, inferred count, changes and calls filters). Open gap: goldens keep output as one `trace.output` string with no step-level `outputDelta`, so the output filter has no golden match. Browser panel/extension parity, VIS06, and the open Trace picker remain open. See `docs/acceptance-matrix.md`.
- **Needs:** U02, U05.

### C01 · One Learn hub — L

- **Owns:** `app/learn.js`, `app/learn-hub.js`, `app/learning-paths.js`, `app/learning-lab*.js`, `app/original-track.js`, `app/ruby-trail.js`, `app/rustlings.js`, `app/bug-hunt.js`, and their routes.
- **Gap:** Legacy Learn v2, Beginner, and First Problem URLs redirect to Learn. Separate track pages keep their own catalog, progress, and next step.
- **Work:** Use one learner-facing Learn route. Load the others as track views, or redirect them to it with query and hash kept. Use one catalog and the U03 progress store. Add one next-lesson rule and one “Practice this” handoff. Keep a lab only if it has a distinct job and a link back.
- **Done:** Default navigation has one Learn entry. Old URLs resolve. One completion updates one shared meter. No track ID is duplicated. No second progress path exists.
- **Status:** Partial. Learn uses the hub route, next-lesson helper, U03 ledger, and Practice handoff; Ruby Trail reads/writes the U03 ledger, Original track migrates once and reads solved challenges from `solvedProblemKeys` (old Practice attempts fallback removed), Bug Hunt migrates `codefield.bughunts.v1` once and reads/writes drafts and solved hunts through the U03 ledger, Learning Lab migrates `codefield.learninglab.v1` once and reads/writes its state through the U03 ledger, and Learning Paths migrates old Practice/Learn/Recall keys once and reads attempts, completions, and its recall snapshot from the ledger. Rustlings lab state reads and writes the U03 ledger through `rustlingsLabSnapshot` / `updateRustlingsLabState`, and Learn reads and writes its completed lessons, drafts and resume state through the U03 ledger without writing `codefield.learn.v1`. Other track/lab pages keep old keys and controls. See `docs/learn-hub.md`.
- **Needs:** U01, U03, U04.

### C02 · One Practice and problem loop — L

- **Owns:** `app/practice.js`, `app/problems.js`, `app/field-problems.js`, `app/problem-trails.js`, `app/problem-set.js`, `app/practice-drafts.js`, `app/practice-score.js`, `app/judge.js`, `app/result-links.js`, and their routes.
- **Gap:** Practice, Problems v2, and Problem Trails split the loop. LC06 (find next challenge), LC07 (retry loop), LC08 (extension round trip), LC09 (trail credit), and LC10 (signoff) are open.
- **Work:** Use one Practice route and one flow: find → read → code → run → judge → fix → next. Add one finder with language, track, status, and difficulty filters; return to the same place. Show “public examples pass” and “accepted” as different results. Use U03 for credit and U04 for extension handoff.
- **Done:** A learner moves to the next problem without reopening the workspace. A failed case shows the first mismatch and a keyboard retry path. An extension tab round trip keeps the draft. One solve gives one credit. Ten sampled problems pass LC10.
- **Status:** Partial. Practice uses the loop model, credits U03 once, keeps keyboard retry/next, and wires Language and Track finder controls through `filterPracticeProblems` (source-verified); LC08 browser round trip and LC10 ten-problem browser signoff are open. See `docs/practice-loop.md`.
- **Needs:** U02, U03, U04, U05.

## 3. Close the holes

### R01 · One storage, backup, and recovery path — L

- **Owns:** `app/backup.js`, `app/storage-recovery.js`, `app/projects.js`, `docs/storage-recovery.md`, `tools/storage-recovery-check.mjs`.
- **Gap:** DB03 (quota), DB06 (portable backup, partial), and DB07 (recovery drill) are open. Backup misses data. Quota failures have no single recovery path.
- **Work:** Use one backup format for files, versions, pins, settings, and learner state. Show a preview before restore and ask how to resolve conflicts. On quota failure, show usage, cleanup, export, and retry. Add one redacted “copy details” action.
- **Done:** Quota recovery works and retry clears the warning. Export to a fresh profile and restore returns all data. A bad backup is rejected and existing data stays unchanged. FS07, DB03, DB06, and DB07 pass.
- **Status:** Partial (Files backup/restore browser pass; quota dialog wired). Files wires backup export, restore preview/conflict choices, and quota recovery. The built-app browser journey gate passes Files save, backup export/download, restore preview, Keep both conflict choice, conflict copy, and reload. Quota recovery dialog browser click-through remains open. The unused workspace-store migration prototype was removed. See `docs/storage-recovery.md`.
- **Needs:** U03.

### R02 · One empty, error, and degraded-state rule — M

- **Owns:** `docs/state-rule.md`, `app/status-message.js`, `app/status-view.js`, `tools/status-rule-check.mjs`, `tests/state-rule.test.js`.
- **Gap:** Empty, loading, failed, offline, quota, stale, and unsupported states differ by page. Some end in a blank pane or dead end (UI08). Users see raw text in some places and no cause in others.
- **Work:** Define one message shape: what happened, why, one main action, and one way out. Use it for empty lists, failed loads, missing files, offline runtimes, quota, stale source, unsupported features, and no results. Retry keeps input. “Copy details” uses the redacted U05 data.
- **Done:** A seeded check opens every main surface in each state and finds a message, a working action, and an escape. No dead-end page remains. The same failure reads the same on each surface. Copied details contain no keys or private paths.
- **Status:** Partial. Learn, Practice, Files, and Playground render the shared message through `app/status-view.js`; Playground wires the failed, offline, and stale runtime note states, and the active table keeps only the seven states those pages render (15 seeded scenarios). The journey browser check now covers the Playground note in source but was not run here. The seeded check still flags the dirty `app/learn.js` tree (Learn renders `failed` only), a pre-existing mismatch. The `unsupported` state with its U02 capability lookup was removed because no wired page uses them. Do not expand the matrix until a wired page needs a new state. See `docs/state-rule.md`.
- **Needs:** U02, U05.

### R04 · Language and content truth audit — L

- **Owns:** `app/curriculum.js`, lesson and problem content modules, `app/problem-starter.js`, `app/compiled-starter.js`, `docs/language-parity.md`, `tools/language-content-check.mjs`.
- **Gap:** The app offers many languages, but lesson examples, checkpoints, starters, and problem harnesses do not cover all of them. Parity notes name gaps for Ruby, Python, C#, Go, Elixir, Java, C, and others. Some options lead to a weak or read-only editor without a clear label.
- **Work:** Check every lesson example, checkpoint, and problem starter by offered language with the real harness. Fix wrong examples and solutions. Mark read-only or non-runnable examples and explain why. Remove language options that do not work for that item. Publish one coverage table from U02. Add the missing C entry points.
- **Done:** Every runnable checkpoint has a starter and a solution that passes its expected result. No offered language opens an empty editor or a failing harness. The coverage table matches U02. Ten sample items per priority language are reviewed.
- **Status:** Check and docs pass. JS checkpoint/example execution and content coverage checks pass with 0 warnings; non-JS solutions are checked for presence, not executed. See `docs/language-parity.md`.
- **Needs:** U02.

## 4. Make it simple and prove it

### S01 · One start, continue, and next-step flow — M

- **Owns:** `app/next-step.js` (new), `app/resume.js`, `app/learning-loop.js`, `app/index-deferred.tpl`, `app/playground-workspace.css`.
- **Gap:** A new learner lands in a large workspace and must guess where to start. Many pages end with no clear next action. “Continue” works on some pages only.
- **Work:** On first use, offer three choices: learn from zero, practice a problem, or build in the Playground. Ask for one language. Save the choice. Show one Continue item from U03 and one next action for the current page. At every end state, show one next step and one way back. Keep Playground as the home route; add no dashboard.
- **Done:** A new profile reaches a first lesson or first run in two choices or less. Reload shows one Continue item. Each main surface has one main next action and one back link. No end state has zero actions.
- **Status:** Partial. The wired flow covers only Playground start/Continue and Learn/Practice next actions. Playground start/Continue uses first-use choices and Continue mounted in the dedicated `#start-flow-host`; Learn footer and Practice next-problem call `nextAction`. Trail, board, scene, Files, book, and generic end-state rules were removed from S01. The built-app browser gate confirms the visible host, language saving, Learn next action, Practice next problem, one visible Continue after reload, and the legacy practice-key Resume fallback. See `docs/start-flow.md`.
- **Needs:** U01, U03, U04.

### Q01 · One journey gate and claims check — L

- **Owns:** `tools/journey-gate.mjs` (new), `tools/journey-browser.mjs` (new), `tools/claims-check.mjs` (new), `docs/acceptance-matrix.md`, README and release claim lines.
- **Gap:** Many checks pass for one surface or one feature. No gate proves every claimed feature on every main surface. RUN07, LC10, DOC10, and G01 evidence is still open. Docs can claim more than the build can do.
- **Work:** Build one seeded-profile gate: start → Learn checkpoint → Practice problem → Playground trace → Files save and restore → optional voice or AI. Check each claimed feature on each main surface and language with U02. Fail if a page offers an unavailable feature. Check docs and README claims against U02. Record tested, failed, and not-tested items. Layout checks stay with Astra 6.3.
- **Done:** The gate passes on the built app with zero console errors and zero failed local requests. An unsupported action makes it fail. A stale claim line makes it fail. RUN07, LC10, DOC10, and G01 have linked results. The report lists what was and was not tested.
- **Status:** Contract/source gate passes with 0 warnings (5 steps, 46 checks). The built-app browser gate passes 6/6 steps (35 checks) with 0 console errors and 0 failed local requests on the local server and records 7 not-tested items. LC10 ten-problem signoff, full RUN07 browser evidence, VIS06, optional assistant/voice UI, quota/R02 states, non-JS runtimes, other viewports, cross-browser/OS/assistive checks, live AI/voice hardware, and Astra visual checks remain open. See `docs/acceptance-matrix.md`.
- **Needs:** all cards above.
