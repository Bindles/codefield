No active card. Group E is complete (E1-E7, 10 of 10 hours), A4 is done with its browser check, and A7 is done with dated remote fallback evidence. The only card left open in the roadmap is B5, which needs Nick's review of the remote fallback results listed below.

## Done: A7 R04: non-JS execution and fallback evidence

- [x] Read rules/RULES.md, docs/unified-app-tasklist.md row R04 and section, docs/language-parity.md, app/languages.js, tests/execution-fallback.test.js and tests/language-content.test.js.
- [x] Ran the missing-local-toolchain fallback in `app/languages.js` (`runProgram`) against live Rust Playground and Compiler Explorer on 23 December 2026 with good code, a compile error and a timeout for Rust, C++ and C#; recorded the date, exact commands, code and results in the new "Remote fallback evidence (23 December 2026)" section of docs/language-parity.md.
- [x] Results: Rust good and compile error pass and keep provider/phase; C++ and C# good and compile error pass and keep provider/phase/exit code; C++ and C# timeouts fail with the Compiler Explorer killed message (exit 143) after 20 s; Rust timeout fails after about 10 s with `Execution service returned HTTP 500` because Rust Playground returns HTTP 500 with `{"error":"The operation timed out: deadline has elapsed"}`; C# needs `using System;` on Compiler Explorer.
- [x] Ran `node --test tests/language-content.test.js tests/languages.test.js tests/execution-fallback.test.js tests/execution-local.test.js` (21 passed, 0 failed, 0 skipped), `node --test tests/language-content.test.js tests/languages.test.js` (10 passed), `node tools/journey-gate.mjs` (passed), `node tools/surface-map-check.mjs` (43 routes, 0 errors), `npm run build` (exit 0) and `npm test` (2176 tests, 2172 passed, 4 skipped, 0 failed; browser check 1 passed).
- [x] Updated docs/language-parity.md, the R04 rows in docs/unified-app-tasklist.md and docs/acceptance-matrix.md, and ticked A7 in rules/ROADMAP.md. B5 stays open for Nick's review (items listed below).

## Done: A4 R02: Playground status note and browser check

- [x] Read rules/RULES.md, docs/unified-app-tasklist.md row R02, docs/state-rule.md and docs/AGENT-WORKFLOW.md.
- [x] Found that Playground `#execution-note` used legacy plain text for stale, failed, and offline runtime notes, and `tools/journey-browser.mjs` did not assert the Playground note.
- [x] Wired `renderPlaygroundStatus` in `app/app.js` through `renderStatus` for stale, failed, and offline notes. Added a stale-note assertion to the Playground step in `tools/journey-browser.mjs`.
- [x] Added the test 'Playground renders the shared status message in its runtime note' and updated the seeded-check expectations in tests/state-rule.test.js to four wired pages.
- [x] Ran `node --test tests/state-rule.test.js` (13 passed, 0 failed; the earlier Learn dirty-tree failure is gone after B2) and `node tools/status-rule-check.mjs` (15 seeded messages, 4 wired pages, 7 states, 0 errors).
- [x] Started a local server on 23 December 2026 with `CODEFIELD_PORT=8765 node server.js` after `npm run build`, ran `node tools/journey-gate.mjs --browser`: passed, 6/6 browser steps, Playground step 7 browser checks including `Playground note uses the shared status message` (`stale | Run again | ./problems-v2.html?mode=problem`), 0 console errors, 0 failed local requests; evidence in `.cache/qa/journey-browser/latest.json` and `.cache/qa/journey-gate.json`; stopped the server after the check.
- [x] Ran `node --test tests/state-rule.test.js tests/journey-gate.test.js` (23 passed, 0 failed), `node tools/status-rule-check.mjs` (0 errors), `node tools/journey-gate.mjs` (passed), `node tools/claims-check.mjs` (passed) and `npm test` (2176 tests, 2172 passed, 4 skipped, 0 failed; browser check 1 passed).
- [x] Updated docs/state-rule.md and the R02 rows in docs/unified-app-tasklist.md and docs/acceptance-matrix.md; ticked A4 in rules/ROADMAP.md.


## Done: E7 C01: Track pages share the next-lesson helper

- [x] Read rules/RULES.md, docs/learn-hub.md next-lesson gap, app/learn-hub.js, app/ruby-trail.js, app/original-track.js and tests/learn-hub.test.js.
- [x] Added failing tests in tests/learn-hub.test.js for Ruby Trail and Original Track calling `nextLessonStep` for their next control while keeping current navigation; first run failed on the missing imports and own next controls.
- [x] Wired app/ruby-trail.js (`trailStep` with a synthetic id/title sequence) and app/original-track.js (`nextLessonStep` over `originalProblems`) next controls to `nextLessonStep` from app/learn-hub.js, keeping the Ruby Trail previous control and lesson list, and the Original Track chapter list and `?problem=` navigation.
- [x] Ran `node --test tests/learn-hub.test.js` (19 passed, 0 failed), `node tools/surface-map-check.mjs` (43 routes, 0 errors), `npm run build` (exit 0) and `npm test` (2176 tests, 4 skipped). Two full runs hit only transient process timeouts: run 1 had 10 rustlings browser tests fail on a 20 s page-start timeout and all 10 passed on rerun (10/10); run 2 had 1 `tests/backend-service-labs.test.js` Python spawn timeout and it passed standalone (2/2). The last full green run was E6 (2174 tests, 2170 passed, 0 failed).
- [x] Updated docs/learn-hub.md, docs/unified-app-tasklist.md and docs/acceptance-matrix.md; ticked E7 in rules/ROADMAP.md (Group E hours 10 of 10 done) and recorded that Group E is complete in rules/TASKS.md.

## Done: E6 2.0: 7 and 30 day delayed review measure

- [x] Read rules/RULES.md, docs/learning-measure.md, docs/codefield-2.0-implementation.md delayedReviewRate note, app/recall-model.js, app/recall-deck.js, app/learning-measure.js, tests/recall.test.js and tests/learning-measure.test.js.
- [x] Added failing tests for a bounded review log in Recall state, real 7 and 30 day delayed recall rates in the local learning report, the proxy fallback when no log exists and report validation; first run failed on the missing log and rates.
- [x] Added the bounded review log (`RECALL_REVIEW_LOG_LIMIT = 300`) to app/recall-model.js, passed the explicit result from app/recall-deck.js ratings and computed `delayedReview7DayRate` / `delayedReview30DayRate` in app/learning-measure.js with the old proxy fallback when no log exists; no new storage key.
- [x] Ran `node --test tests/recall.test.js tests/learning-measure.test.js` (33 passed, 0 failed), `node tools/learning-measure-check.mjs` (passed), `node tools/surface-map-check.mjs` (43 routes, 0 errors), `npm run build` (exit 0) and `npm test` (2174 tests, 2170 passed, 4 skipped, 0 failed; browser check 1 passed).
- [x] Updated docs/learning-measure.md, docs/codefield-2.0-implementation.md and docs/acceptance-matrix.md; ticked E6 in rules/ROADMAP.md (Group E hours 9 of 10 done) and moved card E7 steps into rules/TASKS.md.

## Done: E5 2.0: Code-reading mistakes feed weak-concept evidence

- [x] Read rules/RULES.md, docs/market-research-next-version.md code-reading gap, app/recall-model.js, app/recall-deck.js, app/learning-evidence.js, tests/recall.test.js and tests/learning-evidence.test.js.
- [x] Added failing tests for a wrong Recall spot-bug or code-reading answer recording `learning.evidence` with the card concept and source, a correct answer recording pass evidence, duplicate-safe ids and source wiring; first run failed on the missing helper.
- [x] Added `recallEvidenceInput` / `recordRecallEvidence` in app/recall-model.js and wired app/recall-deck.js choice answers and open-card ratings to record code-reading evidence in the shared ledger; no new storage key.
- [x] Ran `node --test tests/recall.test.js tests/learning-evidence.test.js` (31 passed, 0 failed), `node tools/surface-map-check.mjs` (43 routes, 0 errors), `npm run build` (exit 0) and `npm test` (2172 tests, 2168 passed, 4 skipped, 0 failed; browser check 1 passed; first full run hit 3 transient Python spawn timeouts that passed on rerun).
- [x] Updated docs/market-research-next-version.md and docs/acceptance-matrix.md; ticked E5 in rules/ROADMAP.md (Group E hours 7 of 10 done) and moved card E6 steps into rules/TASKS.md.

## Done: E4 2.0: Durable Recall question fingerprints

- [x] Read rules/RULES.md, docs/market-research-next-version.md fingerprint gap, app/recall-model.js, app/recall-deck.js, app/learn.js, tests/recall.test.js and docs/acceptance-matrix.md.
- [x] Added failing tests in tests/recall.test.js for saving a short prompt fingerprint with Recall cards, migrating a legacy `lessonId::q<sectionIndex>` card when the fingerprint matches, rejecting a mismatched fingerprint, and source wiring; first run failed on the missing fingerprint support.
- [x] Added the bounded prompt fingerprint to app/recall-model.js (`questionFingerprint`, saved on content cards and card state, `reconcileRecallCards` for migration, in-place stamping and mismatch rejection) and wired app/recall-deck.js and app/learn.js to pass fingerprints and reconcile on load; no new storage key.
- [x] Ran `node --test tests/recall.test.js` (21 passed, 0 failed), `node tools/surface-map-check.mjs` (43 routes, 0 errors), `npm run build` (exit 0) and `npm test` (2168 tests, 2164 passed, 4 skipped, 0 failed; browser check 1 passed). Regenerated app/content/recall-index.js and app/offline-recall-index.js with `node tools/build-content-index.js` (562 recall cards) so the generated index carries the new fingerprint field.
- [x] Updated docs/market-research-next-version.md and docs/acceptance-matrix.md; ticked E4 in rules/ROADMAP.md (Group E hours 6 of 10 done) and moved card E5 steps into rules/TASKS.md.

## Done: E3 2.0: JavaScript practice auto-check in the lesson loop

- [x] Read rules/RULES.md, docs/codefield-2.0-implementation.md practice auto-check section, app/practice-harness.js, app/lesson-loop.js, tests/practice-harness.test.js and tests/lesson-loop.test.js.
- [x] Added failing tests in tests/practice-harness.test.js and tests/lesson-loop.test.js for JavaScript write, debug and extend practice items with tests; first run failed on the Python-only support and harness output.
- [x] Extended app/practice-harness.js to build and parse JavaScript test runs (target function discovery, strict deep equality, marker output) and updated the app/lesson-loop.js runner comment; the runner already passes the harness language to the existing browser worker, so JavaScript items use the same editor, Run tests flow and evidence as Python; no new storage key.
- [x] Ran `node --test tests/practice-harness.test.js tests/lesson-loop.test.js` (41 passed, 0 failed), `node tools/surface-map-check.mjs` (43 routes, 0 errors), `npm run build` (exit 0) and `npm test` (2162 tests, 2158 passed, 4 skipped, 0 failed; browser check 1 passed).
- [x] Updated docs/codefield-2.0-implementation.md, docs/acceptance-matrix.md and README.md; ticked E3 in rules/ROADMAP.md (Group E hours 5 of 10 done) and moved card E4 steps into rules/TASKS.md.

## Done: E2 U03/C01: Retire the Learn legacy progress mirror

- [x] Read rules/RULES.md, docs/learn-hub.md, docs/learner-state.md, app/learn.js, app/learn-progress.js, app/learner-state-migrate.js, tests/learn-hub.test.js and tests/learn-path-picker.test.js.
- [x] Added failing tests in tests/learn-hub.test.js and tests/rustlings-lab-state.test.js for no `codefield.learn.v1` write from Learn after E1, one-time legacy migration and ledger reads; first run failed on the remaining old-key write. Updated tests/rustlings-lab-browser.test.js to reset the ledger in its seed and assert lab writes in the ledger instead of the old Learn key.
- [x] Added `learnProgressSnapshot`, `saveLearnDraft` and `saveLearnResume` in app/learner-state-migrate.js and wired app/learn.js to read completed lessons, drafts and resume state from the ledger and write drafts and resume there; removed `readLearnProgress` / `writeLearnProgress` from Learn so the old key stays read-only.
- [x] Ran `node --test tests/learn-hub.test.js tests/learn-path-picker.test.js tests/learner-state.test.js tests/rustlings-lab-state.test.js` (54 passed, 0 failed), `node tools/surface-map-check.mjs` (43 routes, 0 errors), `npm run build` (exit 0) and `npm test` (2157 tests, 2153 passed, 4 skipped, 0 failed; browser check 1 passed).
- [x] Updated docs/learner-state.md, docs/learn-hub.md, docs/unified-app-tasklist.md and docs/acceptance-matrix.md; ticked E2 in rules/ROADMAP.md (Group E hours 3 of 10 done) and moved card E3 steps into rules/TASKS.md.

## Done: E1 U03/C01: Rustlings lab shared learner state

- [x] Read rules/RULES.md, docs/learner-state.md, docs/learn-hub.md, app/learn-progress.js, app/learner-state-migrate.js, app/learn.js, app/rustlings-lab-state.js and tests/rustlings-lab-state.test.js.
- [x] Added failing tests in tests/rustlings-lab-state.test.js for one-time migration of Rustlings momentum, lab checkpoints, retrieval answers, awards and XP from `codefield.learn.v1` into the U03 ledger, ledger reads/writes, old-key preservation and source wiring; first run failed on the missing helpers and old-key writes.
- [x] Added `rustlingsLabSnapshot` and `updateRustlingsLabState` in app/learner-state-migrate.js, added `momentum` and `rustlingsLabMigrated` to the ledger, and wired app/learn.js to read and write Rustlings momentum, lab state, retrieval answers, awards and XP through the ledger; no new storage key.
- [x] Ran `node --test tests/rustlings-lab-state.test.js tests/learn-hub.test.js tests/learner-state.test.js tests/learn-path-picker.test.js tests/next-step.test.js` (67 passed, 0 failed), `node tools/surface-map-check.mjs` (43 routes, 0 errors), `npm run build` (exit 0) and `npm test` (2156 tests, 2152 passed, 4 skipped, 0 failed; browser check 1 passed).
- [x] Updated docs/learner-state.md, docs/learn-hub.md, docs/unified-app-tasklist.md and docs/acceptance-matrix.md; ticked E1 in rules/ROADMAP.md (Group E hours 2 of 10 done) and moved card E2 steps into rules/TASKS.md.

No active Group D card. All five safe Group D cards (D1-D5, 10 of 10 hours) are done. No other safe Group D card remains; cards needing Nick, live network, a browser-only render check or a push stay marked needs Nick.

## Done: D5 2.0: Learn lesson-loop review UI

- [x] Read rules/RULES.md, docs/codefield-2.0-implementation.md review fields, examples/learning-packs/learning-loop-2.0.learning-pack.json, app/lesson-loop.js, app/learn.js and tests/lesson-loop.test.js.
- [x] Added failing tests in tests/lesson-loop.test.js for pack `review[]` normalization (id, tutorialId, conceptId, kind, prompt, answer/options, intervalDays), bounds and invalid-entry rejection, rendered review section with prompt, revealable answer/options, interval and ledger evidence recording, and source checks; first run failed on missing model field, reviewEvidence export, render block and track wiring.
- [x] Added review normalization, an exported `reviewEvidence` helper that records `source: recall` evidence in the shared ledger, a safe review render block with choice-gated reveal and pass/fail rating, and hydrated track review wiring in `app/learn.js`; no new storage key or backend.
- [x] Ran `node --test tests/lesson-loop.test.js` (26 passed, 0 failed), `node tools/surface-map-check.mjs` (43 routes, 0 errors), `npm run build` (exit 0) and `npm test` (2154 tests, 2150 passed, 4 skipped, 0 failed; browser check 1 passed).
- [x] Updated docs/codefield-2.0-implementation.md, docs/acceptance-matrix.md and README.md; ticked D5 in rules/ROADMAP.md (Group D hours 10 of 10 done) and recorded that no safe Group D card remains in rules/TASKS.md.

## Done: D4 2.0: Learn lesson-loop media UI

- [x] Read rules/RULES.md, docs/codefield-2.0-implementation.md media/review fields, examples/learning-packs/learning-loop-2.0.learning-pack.json, app/lesson-loop.js, app/content-sdk.js, app/learn.js and tests/lesson-loop.test.js.
- [x] Added failing tests in tests/lesson-loop.test.js for pack `media[]` normalization (type, alt, caption, transcript, captions, tutorialId), bounds and invalid-entry rejection, rendered media section with transcript/captions/alt text, and source checks; first run failed on the missing model field, media options and track wiring.
- [x] Added media normalization and a text-only media render block to `lessonLoopModel` / `mountLessonLoop`; exposed pack media and review from `contentCurriculum` and passed hydrated track media from `app/learn.js`, with no new storage key or backend.
- [x] Ran `node --test tests/lesson-loop.test.js tests/content-sdk.test.js` (40 passed, 0 failed), `node tools/surface-map-check.mjs` (43 routes, 0 errors), `npm run build` (exit 0) and `npm test` (2150 tests, 2146 passed, 4 skipped, 0 failed; browser check 1 passed).
- [x] Updated docs/codefield-2.0-implementation.md, docs/acceptance-matrix.md and README.md; ticked D4 in rules/ROADMAP.md (Group D hours 8 of 10 done) and moved card D5 steps into rules/TASKS.md.

## Done: D3 U03/C01: Learn catalog and path picker shared learner state

- [x] Read rules/RULES.md, app/learn-catalog.js, app/learn-path-picker.js, app/learner-state-migrate.js, app/learn-progress.js, tests/learn-path-picker.test.js and docs/learner-state.md.
- [x] Added failing tests in tests/learn-path-picker.test.js for migration of `codefield.learn.v1` `lastId` and completions into the U03 ledger, ledger-backed `resolveActiveLessonId` and `completedLessonSet`, old-key preservation, and source wiring; first run failed on the missing helper and old-key reads.
- [x] Added `learnCatalogSnapshot(storage)` in app/learner-state-migrate.js and wired app/learn-catalog.js and app/learn-path-picker.js to it, keeping URL/session precedence and unknown/malformed handling. Legacy `lastId` migration now records the Learn resume without creating a fake completed lesson.
- [x] Ran `node --test tests/learn-path-picker.test.js tests/next-step.test.js tests/learn-hub.test.js tests/learner-state.test.js tests/route-build.test.js` (63 passed, 0 failed), `node tools/surface-map-check.mjs` (43 routes, 0 errors), `npm run build` (exit 0) and `npm test` (2146 tests, 2142 passed, 4 skipped, 0 failed; browser check 1 passed).
- [x] Updated docs/learner-state.md, docs/learn-hub.md, docs/unified-app-tasklist.md and docs/acceptance-matrix.md; ticked D3 in rules/ROADMAP.md (Group D hours 6 of 10 done) and moved card D4 steps into rules/TASKS.md.

## Done: D2 U03/C01: Problem Trails shared learner state

- [x] Read rules/RULES.md, app/problem-trails.js, app/learner-state-migrate.js, app/learner-state.js, tests/learn-hub.test.js and docs/learner-state.md.
- [x] Added failing tests in tests/learn-hub.test.js for the Problem Trails ledger snapshot/adapter: migration of attempts, drafts, visited, achievements, bookmarks, trail labs, trail view, checkpoints and last-problem state; ledger reads/writes; old-key preservation; source wiring; first run failed on missing exports.
- [x] Added `problemTrailsSnapshot` / `updateProblemTrailsState` and `progress.problemTrailsMigrated`; wired app/problem-trails.js to the ledger and its storage event, kept `creditTrailRound` and UI behaviour. Also fixed migration to copy `practice.visited`, let existing book records win as a whole, and added the trail migration marker so removed bookmarks are not resurrected.
- [x] Ran `node --test tests/learn-hub.test.js tests/learner-state.test.js tests/book-progress.test.js` (39 passed, 0 failed), `node tools/surface-map-check.mjs` (43 routes, 0 errors), `npm run build` (exit 0) and `npm test` (2145 tests, 2141 passed, 4 skipped, 0 failed; browser check 1 passed after updating the practice-loop source check and the U03 status assertion).
- [x] Updated docs/learner-state.md, docs/learn-hub.md, docs/unified-app-tasklist.md and docs/acceptance-matrix.md; ticked D2 in rules/ROADMAP.md (Group D hours 4 of 10 done) and moved card D3 steps into rules/TASKS.md.

## Done: D1 U03/C01: Book Studio shared learner state

- [x] Read rules/RULES.md, docs/learner-state.md, docs/learn-hub.md, app/book-progress.js, app/book-studio.js, app/learning-lab-state.js, app/learner-state-migrate.js and tests/book-progress.test.js.
- [x] Added failing tests in tests/book-progress.test.js for one-time migration from `codefield.books.progress.v1`, ledger reads/writes, old-key preservation, no old-key writes, toggle/setLastChapter chains and source wiring; first run failed on old-key reads and writes.
- [x] Wired app/book-progress.js to `migrateLearnerState` / `readLearnerState` / `writeLearnerState`, kept optional storage injection and `BOOK_PROGRESS_EVENT`, and stopped reading/writing `codefield.books.progress.v1` directly. Found and fixed a re-merge bug: once ledger book records exist they are trusted, so the old key cannot resurrect an unchecked chapter or checkpoint.
- [x] Ran `node --test tests/book-progress.test.js` (5 passed, 0 failed), `node tools/surface-map-check.mjs` (43 routes, 0 errors), `npm run build` (exit 0) and `npm test` (2144 tests, 2140 passed, 4 skipped, 0 failed; browser check 1 passed).
- [x] Updated docs/learner-state.md, docs/learn-hub.md, docs/unified-app-tasklist.md and docs/acceptance-matrix.md; ticked D1 in rules/ROADMAP.md (Group D hours 2 of 10 done) and moved card D2 steps into rules/TASKS.md.

No other safe Group C card remains. Group C is done (10 of 10 hours).

Waiting: B5 A7 R04: remote fallback evidence — needs Nick's review

- [x] Live remote fallback run done by the agent on 23 December 2026 for Rust, C++, C# with good code, a compile error and a timeout; dated evidence with exact commands is in docs/language-parity.md, and the language tests pass (21 passed).
- [ ] needs Nick: review these specific results in the "Remote fallback evidence (23 December 2026)" section of docs/language-parity.md and decide what to change:
  1. Rust timeout: Rust Playground returns HTTP 500 with body `{"error":"The operation timed out: deadline has elapsed"}`, but `app/languages.js` shows only `Execution service returned HTTP 500` and drops the provider. Decide whether to read the error body and map timeout text to `Execution timed out.`.
  2. C#: Compiler Explorer dotnet compile needs `using System;` (top-level `Console.WriteLine` fails with CS0103). Confirm this is acceptable user-facing behaviour.
  3. C++ and C# timeouts: the app shows Compiler Explorer's `Killed - execution timed out after 20s` text with exit code 143, not a generic timeout message. Confirm whether to keep that or map it.

No other safe Group B card remains.

## Done: C5 U05: Voice and Book Studio shared run contract

- [x] Read rules/RULES.md, docs/run-contract.md, docs/unified-app-tasklist.md U05, app/voice.js, app/book-code-lab.js, app/run-result.js and tests/run-output.test.js.
- [x] Added failing tests for Voice preview/manual and Book Studio run contract outcomes and source wiring in tests/run-output.test.js; first run failed on the missing imports and unwrapped Voice settles.
- [x] Wrapped Voice preview and manual outcomes (JS runner, browser run, thrown failures, and settle result) and Book Studio code lab run, trace, thrown failure, and stale outcomes with `withRunContract`.
- [x] Ran `node --test tests/run-output.test.js` (20 passed, 0 failed), `node tools/surface-map-check.mjs` (43 routes, 0 errors), `npm run build` (exit 0) and `npm test` (0 failures).
- [x] Updated docs/run-contract.md, docs/unified-app-tasklist.md (U05 done), docs/acceptance-matrix.md; ticked C5 in rules/ROADMAP.md (Group C hours 10 of 10 done) and recorded that no safe Group C card remains.

## Done: C4 U05: Learn shared run contract

- [x] Read rules/RULES.md, docs/run-contract.md, docs/unified-app-tasklist.md U05, app/learn.js, app/run-result.js and tests/run-output.test.js.
- [x] Added failing tests for Learn checkpoint, lesson lab and lesson snippet contract outcomes and Learn source wiring in tests/run-output.test.js; first run failed on the missing import and unwrapped lifecycle settles.
- [x] Wrapped Learn checkpoint lifecycle outcomes, lesson lab Run and Check `runProgram` results, and lesson snippet native/browser runs with `withRunContract` and language/source options.
- [x] Ran `node --test tests/run-output.test.js` (18 passed, 0 failed), `node tools/surface-map-check.mjs` (43 routes, 0 errors), `npm run build` (exit 0) and `npm test` (0 failures).
- [x] Updated docs/run-contract.md, docs/unified-app-tasklist.md (U05) and docs/acceptance-matrix.md; ticked C4 in rules/ROADMAP.md (Group C hours 8 of 10 done) and moved C5 steps into rules/TASKS.md.

## Done: C3 U05: Practice shared run contract

- [x] Read rules/RULES.md, docs/run-contract.md, docs/unified-app-tasklist.md U05, app/practice.js, app/run-result.js and tests/run-output.test.js.
- [x] Added failing tests for Practice pass, wrong-answer, error, timeout, stopped and stale contract outcomes and Practice source wiring in tests/run-output.test.js; first run failed on the missing import and unwrapped lifecycle settles.
- [x] Wrapped every Practice manual and live lifecycle settle with `withRunContract` with language and source revision options, keeping legacy display fields and draft-run records.
- [x] Ran `node --test tests/run-output.test.js` (16 passed, 0 failed), `node tools/surface-map-check.mjs` (43 routes, 0 errors), `npm run build` (exit 0) and `npm test` (0 failures).
- [x] Updated docs/run-contract.md, docs/unified-app-tasklist.md (U05) and docs/acceptance-matrix.md; ticked C3 in rules/ROADMAP.md (Group C hours 6 of 10 done) and moved C4 steps into rules/TASKS.md.

## Done: C2 U03/C01: Learning Paths shared learner state

- [x] Read rules/RULES.md, docs/learner-state.md, docs/learn-hub.md, docs/unified-app-tasklist.md, app/learning-paths.js, app/recall-model.js and tests/learn-hub.test.js.
- [x] Added failing tests for migration of Practice attempts, Learn completions and recall into the ledger, ledger-backed reads, and Learning Paths source wiring in tests/learn-hub.test.js; first run failed on the missing helper and old-key reads.
- [x] Added `learningPathsSnapshot(storage)` in app/learner-state-migrate.js and replaced the direct old-key reads in app/learning-paths.js with the migrated ledger snapshot and normalized recall from the ledger.
- [x] Ran `node --test tests/learn-hub.test.js` (15 passed, 0 failed), `node tools/surface-map-check.mjs` (43 routes, 0 errors), `npm run build` (exit 0) and `npm test` (0 failures after updating the U03 claims fixture).
- [x] Updated docs/learn-hub.md, docs/learner-state.md, docs/unified-app-tasklist.md (U03 and C01) and docs/acceptance-matrix.md; ticked C2 in rules/ROADMAP.md (Group C hours 4 of 10 done) and moved C3 steps into rules/TASKS.md.

## Done: C1 U03/C01: Learning Lab shared learner state

- [x] Read rules/RULES.md, docs/learner-state.md, docs/learn-hub.md, docs/unified-app-tasklist.md, app/learning-lab-state.js and tests/learning-lab.test.js.
- [x] Added failing tests for one-time migration from `codefield.learninglab.v1`, ledger reads/writes, old-key preservation and source wiring in tests/learning-lab.test.js; first run failed on the missing exports.
- [x] Wired app/learning-lab-state.js to `migrateLearnerState` / `readLearnerState` / `writeLearnerState`; myth, interleave and planner state now live in `codefield.learner.v1` and the old key is never written.
- [x] Ran `node --test tests/learning-lab.test.js` (16 passed, 0 failed), `node tools/surface-map-check.mjs` (43 routes, 0 errors), `npm run build` (exit 0) and `npm test` (2133 tests, 2129 passed, 0 failed; browser check 1 passed).
- [x] Updated docs/learner-state.md, docs/learn-hub.md, docs/unified-app-tasklist.md (U03 and C01) and docs/acceptance-matrix.md; ticked C1 in rules/ROADMAP.md (Group C hours 2 of 10 done) and moved C2 steps into rules/TASKS.md.

## Done: B6 A8: build and claims gate

- [x] Read rules/RULES.md, docs/acceptance-matrix.md, docs/unified-app-tasklist.md, tests/journey-gate.test.js, tools/claims-check.mjs and tools/journey-gate.mjs.
- [x] Ran `npm test` (2130 tests, 2126 passed, 0 failed; browser check 1 passed), `npm run build` (exit 0), `node tools/claims-check.mjs` (passed), `node tools/journey-gate.mjs` (passed, 5 contract steps, 6 not-tested items), and `node --test tests/journey-gate.test.js` (10 passed, 0 failed).
- [x] Updated the U03 and R02 status/evidence rows in docs/acceptance-matrix.md and docs/unified-app-tasklist.md, refreshed the current test/build/status counts, and updated the drifted U03 status assertion in tests/journey-gate.test.js. The built-app browser gate was not rerun in this pass; the remaining not-tested browser items stay listed.
- [x] Ticked B6 and A8 in rules/ROADMAP.md (Group B hours 9 of 10 done; only B5 remains, needs Nick).

## Done: B4 Playground shared run result

- [x] Read rules/RULES.md, app/app.js, app/run-result.js, tests/run-output.test.js, docs/run-contract.md, docs/unified-app-tasklist.md and docs/acceptance-matrix.md.
- [x] Added failing tests for Playground success, error, timeout and stale outcomes through the U05 contract, then added `withRunContract` in `app/run-result.js` and wrapped each manual Playground result in `app/app.js`; stale results emit no error diagnostic.
- [x] Ran `node --test tests/run-output.test.js` (14 passed, 0 failed), `node tools/surface-map-check.mjs` (0 errors), `npm run build` (exit 0), `node tools/claims-check.mjs` (passed), and `npm test` (2130 tests, 2126 passed, 0 failed; failure count stayed at 0).
- [x] Updated docs/run-contract.md, docs/unified-app-tasklist.md, and docs/acceptance-matrix.md; ticked B4 in rules/ROADMAP.md (Group B hours 8 of 10 done) and moved B5 (skipped, needs Nick) and B6 steps into rules/TASKS.md.

## Done: B3 Bug Hunt shared learner state

- [x] Read rules/RULES.md, app/bug-hunt.js, app/learner-state.js, tests/bug-hunt.test.js, tests/learn-hub.test.js and docs/learn-hub.md.
- [x] Added failing tests for the one-time migration from `codefield.bughunts.v1`, ledger draft/solve writes, and one credit for a repeated solve; then added the migration and `saveBugHuntDraft` / `recordBugHuntSolve` helpers in `app/learner-state-migrate.js` and wired `app/bug-hunt.js` to the U03 ledger.
- [x] Ran `node --test tests/bug-hunt.test.js tests/learn-hub.test.js` (24 passed, 0 failed), `node tools/surface-map-check.mjs` (0 errors), `npm run build` (exit 0), and `npm test` (2128 tests, 2124 passed, 0 failed; failure count stayed at 0).
- [x] Updated docs/learn-hub.md, docs/unified-app-tasklist.md, and docs/acceptance-matrix.md; ticked B3 in rules/ROADMAP.md (Group B hours 6 of 10 done) and moved card B4 steps into rules/TASKS.md.

## Done: B2 Learn sidebar and status regression

- [x] Read rules/RULES.md, app/learn.js, tests/untrusted-content.test.js, tests/state-rule.test.js and tools/status-rule-check.mjs.
- [x] Found the Learn sidebar moved to `app/learn-path-picker.js` in the dirty tree. Added a failing test for the shared no-results status, passed a `renderEmpty` renderer from `app/learn.js`, and updated the untrusted-content test to check the picker's text-only track title render.
- [x] Ran `node --test tests/untrusted-content.test.js tests/state-rule.test.js tests/learn-path-picker.test.js` (27 passed, 0 failed), `node tools/status-rule-check.mjs` (15 seeded messages, 0 errors), `node tools/surface-map-check.mjs` (0 errors), `npm run build` (exit 0), and `npm test` (2124 tests, 2120 passed, 0 failed; failure count dropped from 2 to 0).
- [x] Updated docs/state-rule.md, ticked B2 in rules/ROADMAP.md (Group B hours 4 of 10 done), and moved card B3 steps into rules/TASKS.md.

## Done: B1 Content index and language coverage truth pass

- [x] Read rules/RULES.md, docs/unified-app-tasklist.md rows R04 and C01, docs/language-parity.md and the failing tests.
- [x] Regenerated the content indexes with `node tools/build-content-index.js` (324 problems, 313 lessons, 562 recall cards) and the coverage table with `node tools/language-content-check.mjs --write`.
- [x] Updated `tests/content-sdk.test.js` and `tests/language-content.test.js` to the shipped tree (313 tutorials, 324 problems, current Boot.dev track lesson counts), fixed the tool's hard-coded 254 problem count, and updated the prose counts in `docs/language-parity.md`.
- [x] Ran `node --test tests/content-sdk.test.js tests/language-content.test.js` (26 passed, 0 failed), `node tools/surface-map-check.mjs` (43 routes, 0 errors), `npm run build` (exit 0), and `npm test` (2123 tests, 2117 passed, 2 failed - down from 8; the 2 left are B2).
- [x] Ticked B1 in rules/ROADMAP.md (Group B hours 2 of 10 done) and moved card B2 steps into rules/TASKS.md.

## Waiting: A8 Build and claims gate

- [ ] Run the full checks after the old dirty-tree failures are fixed: `npm test` still fails 8 pre-existing tests; `npm run build` passes.

## Done: A6 C01: Learn old tracks on learner state

- [x] Read rules/RULES.md, docs/unified-app-tasklist.md row C01 and section, docs/learn-hub.md and docs/AGENT-WORKFLOW.md.
- [x] Found that Original track (`app/original-track.js`) still read `codefield.practice.v1` attempts directly, while Ruby Trail already moved to U03 in A1. Picked Original track (smallest safe old track).
- [x] Wired `app/original-track.js` to call `migrateLearnerState(storage, {write: true})` at load, read `solvedProblemKeys(readLearnerState(storage))`, and watch `codefield.learner.v1` storage events. Removed the direct `codefield.practice.v1` read.
- [x] Added a test in tests/learn-hub.test.js for Original track source wiring and migration of legacy Practice attempts into solved ledger keys. First run failed; now 12 passed, 0 failed.
- [x] Ran `node --test tests/learn-hub.test.js`: 12 passed; `node tools/learn-hub-check.mjs`: 10 routes, 0 errors; `node tools/surface-map-check.mjs`: 0 errors; `node --test tests/journey-gate.test.js`: 10 passed; `npm run build`: exit 0; `npm test`: 2123 tests, 2111 passed, 8 failed — same 8 pre-existing failures, no new failure.
- [x] Updated docs/learn-hub.md and the C01 rows in docs/unified-app-tasklist.md and docs/acceptance-matrix.md.
- [x] Ticked this card A6 in rules/ROADMAP.md and moved card A7 steps into rules/TASKS.md.

## Done: A5 T01: trace panel parity evidence

- [x] Read rules/RULES.md, docs/unified-app-tasklist.md row T01, docs/acceptance-matrix.md T01 rows and docs/AGENT-WORKFLOW.md.
- [x] Compared `src/trace-view.js` with all 18 recorded goldens (6 core cases x JS/Python/Ruby). States matched; found that goldens keep output as one `trace.output` string and have no step-level `outputDelta`, so the output filter has no golden match (recorded as open).
- [x] Added panel evidence to `tests/trace-goldens.test.js` (no model change needed): all 18 goldens panel states, stale-wins, Ruby inferred count, changes/calls filters, and the output gap. Test first failed on the documentation assertion and an output-filter assumption; now passes.
- [x] Ran `node --test tests/trace-goldens.test.js`: 10 passed, 0 failed; `node tools/surface-map-check.mjs`: 0 errors; `node --test tests/journey-gate.test.js`: 10 passed; `npm run build`: exit 0; `npm test`: 2122 tests, 2110 passed, 8 failed — same 8 pre-existing failures, no new failure.
- [x] Updated `docs/acceptance-matrix.md` T01 row and the T01 section in `docs/unified-app-tasklist.md` with the panel result and the step-level output gap.
- [x] Ticked this card A5 in rules/ROADMAP.md and moved card A6 steps into rules/TASKS.md.

## Done: A3 C02: Practice loop UI (LC06) and LC10

- [x] Read rules/RULES.md, docs/unified-app-tasklist.md row C02, docs/practice-loop.md and docs/AGENT-WORKFLOW.md.
- [x] Found the gap: the Practice finder had no Language or Track controls, so `filterPracticeProblems` was only tested by the model tests. LC10 has no browser evidence; the check records it as `not-run` and does not fake a browser pass.
- [x] Wired the Practice finder to `filterPracticeProblems`: added Language and Track selects in `app/problems-v2.html`, populated Track from `structuredPaths`, passed `store.attempts` and track stops, and reset the new filters in `clearProblemFilters`. `tools/practice-loop-check.mjs` now adds the `finderControls` fact, reports LC06 as `source-verified`, and keeps the LC10 `not-run` warning. LC10 browser signoff still needs a browser run; it is not run here.
- [x] Added 2 tests in tests/practice-loop.test.js: finder source wiring (fails first on missing import/controls) and the check result (`finderControls`, LC06 `source-verified`, LC10 `not-run`, warning). First run failed; now 14 passed, 0 failed.
- [x] Ran `node --test tests/practice-loop.test.js`: 14 passed; `node tools/practice-loop-check.mjs`: 10/10 facts, 0 errors, 1 LC10 note; `node tools/surface-map-check.mjs`: 0 errors; `npm run build`: exit 0; `node --test tests/journey-gate.test.js`: 10 passed; `npm test`: 2120 tests, 2108 passed, 8 failed — same 8 pre-existing failures, no new failure.
- [x] Updated docs/practice-loop.md and the C02 row in docs/unified-app-tasklist.md and docs/acceptance-matrix.md.
- [x] Ticked this card A3 in rules/ROADMAP.md and moved card A4 steps into rules/TASKS.md.

## Done: A2 U05: run result contract on the remaining pages

- [x] Read rules/RULES.md, docs/unified-app-tasklist.md row U05, docs/run-contract.md and docs/AGENT-WORKFLOW.md.
- [x] Listed legacy run-result users: Playground/Practice/Learn still build legacy objects; Ruby Trail and Practice call `runOutputParts`. Picked Ruby Trail (smallest page that runs code) and fed its Run call through the contract.
- [x] Added `runPageCall(call, options)` to app/run-result.js (normalizes a page call, thrown error -> error result, aborted signal -> stopped) and `runStatusText(result)` to app/run-text.js; wired `app/ruby-trail.js` to use both with `runOutputParts`.
- [x] Added 3 tests in tests/run-output.test.js for success, error (returned and thrown) and timeout/stopped page calls. First run failed on missing exports; now 12 passed, 0 failed.
- [x] Ran `node --test tests/run-output.test.js`: 12 passed; `node tools/surface-map-check.mjs`: 0 errors; `npm run build`: exit 0; `node --test tests/journey-gate.test.js`: 10 passed; `npm test`: 2118 tests, 2106 passed, 8 failed — same 8 pre-existing failures as before, no new failure.
- [x] Updated docs/run-contract.md and the U05 rows in docs/unified-app-tasklist.md and docs/acceptance-matrix.md.
- [x] Ticked this card A2 in rules/ROADMAP.md and moved card A3 steps into rules/TASKS.md.

## Done: A1 U03: learner state on the remaining pages

- [x] Read rules/RULES.md, docs/unified-app-tasklist.md row U03, docs/learner-state.md and docs/AGENT-WORKFLOW.md.
- [x] List which pages still use old storage keys: Original Track (`codefield.practice.v1` read), Bug Hunt (`codefield.bughunts.v1`), Book Studio (IndexedDB), Rustlings (`rustlings-lab-state.js`), Ruby Trail (`codefield.ruby-trail.v1`). Picked Ruby Trail (smallest page with a read and a write).
- [x] Wired the Ruby Trail read to app/learner-state.js: `rubyTrailState(readLearnerState(storage))` after `migrateLearnerState(storage, {write:true})` at page load.
- [x] Wired its write: `saveRubyTrailState(storage, saved)` records one `trail.complete` event per done key (`ruby-trail:complete:<key>`) and keeps `progress.rubyTrail`; the old key is never written.
- [x] Added 3 tests in tests/learner-state.test.js (migration once + page read, page write into the ledger with no duplicate and safe full storage, page source import check). First run failed on missing exports; now 18 passed, 0 failed.
- [x] Ran `node --test tests/learner-state.test.js`: 18 passed, 0 failed. `node tools/surface-map-check.mjs`: 0 errors (route unchanged). `npm run build`: exit 0. `node --test tests/journey-gate.test.js`: 10 passed after updating the U03 status fixture. Full `npm test`: 2103 passed, 8 failed — all 8 are pre-existing failures in the already-dirty working tree (Learn packs/curriculum/sidebar/coverage), unrelated to this card.
- [x] Updated docs/learner-state.md, docs/unified-app-tasklist.md, docs/acceptance-matrix.md and the journey-gate U03 fixture.
- [x] Ticked this card A1 in rules/ROADMAP.md and moved card A2 steps into rules/TASKS.md.
