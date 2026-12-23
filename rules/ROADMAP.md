# Roadmap: Codefield

Goal: close the open page-adoption gaps in docs/unified-app-tasklist.md and docs/codefield-2.0-implementation.md.
Hours: Groups A-C 10 of 10 done; Group D 10 of 10 done; Group E 10 of 10 done

## Cards

- [x] A1 U03: learner state on the remaining pages
  Move the remaining pages off old storage keys onto the shared learner-state ledger.
  files: app/learner-state.js, app/app.js, tests/learner-state.test.js
  done when: tests prove old keys migrate once and the remaining pages read and write the shared ledger; `node --test tests/learner-state.test.js` passes.

- [x] A2 U05: run result contract on the remaining pages
  Feed run status and output through the shared run-result contract instead of legacy results.
  files: app/run-result.js, app/run-text.js, tests/run-output.test.js
  done when: tests cover success, error and timeout results from a page call; `node --test tests/run-output.test.js` passes.

- [x] A3 C02: Practice loop UI (LC06) and LC10
  Wire the Practice loop model into the problem UI and record the LC10 evidence.
  files: app/practice-loop.js, tests/practice-loop.test.js, tools/practice-loop-check.mjs
  done when: `node --test tests/practice-loop.test.js` passes and the practice check reports the wired flow.

- [x] A4 R02: Playground status note and browser check
  Use the shared status messages in Playground and extend the browser journey check.
  files: app/status-message.js, app/status-view.js, tools/status-rule-check.mjs, tools/journey-browser.mjs
  done when: `node --test tests/state-rule.test.js` passes and the journey browser check covers the Playground note.

- [x] A5 T01: trace panel parity evidence
  Compare the trace panel model with the recorded goldens and record what is still open.
  files: src/trace-view.js, tests/trace-goldens.test.js, docs/acceptance-matrix.md
  done when: `node --test tests/trace-goldens.test.js` passes and acceptance-matrix.md names the panel result.

- [x] A6 C01: Learn old tracks on learner state
  Make the old track pages use the Learn hub keys and progress ledger.
  files: app/learn-hub.js, tests/learn-hub.test.js, docs/learn-hub.md
  done when: tests prove track checkpoints move into the shared ledger; `node --test tests/learn-hub.test.js` passes.

- [ ] A7 R04: non-JS execution and fallback evidence
  Check the missing-toolchain fallback end to end against the remote services, with a compile error and a timeout.
  files: tests/execution-local.test.js, docs/language-parity.md, tools/language-content-check.mjs
  done when: a dated evidence line with exact commands is in language-parity.md and `node --test tests/language-content.test.js` passes.

- [x] A8 Build and claims gate
  Run the full checks after the adoption cards and update the acceptance matrix.
  files: docs/acceptance-matrix.md, tests/
  done when: `npm test` and `npm run build` pass and acceptance-matrix.md matches the tree.

## Group B

Group B hours: 9 of 10 done

- [x] B1 Content index and language coverage truth pass (2h)
  Fix the stale content counts, regenerate the content indexes and the language coverage table, and align the tests and docs with the shipped tree.
  files: app/content/curriculum-index.js, app/content/recall-index.js, app/content/problem-index.js, app/content/path-index.js, docs/language-parity.md, tools/language-content-check.mjs, tests/content-sdk.test.js, tests/language-content.test.js
  done when: `node --test tests/content-sdk.test.js tests/language-content.test.js` passes and the 6 content/language failures leave `npm test` (8 failures down to 2).

- [x] B2 Learn sidebar and status regression (2h)
  Restore the Learn sidebar track-title text rendering and the Learn no-results status path so the remaining 2 `npm test` failures pass without bringing back unsafe HTML.
  files: app/learn.js, app/learn-path-picker.js, tests/untrusted-content.test.js, tests/state-rule.test.js, docs/state-rule.md
  done when: `node --test tests/untrusted-content.test.js tests/state-rule.test.js` passes, `node tools/status-rule-check.mjs` reports 0 errors, and `npm test` has 0 failures.

- [x] B3 Bug Hunt shared learner state (2h)
  Move Bug Hunt drafts and solved hunts onto the U03 learner ledger with a one-time migration from `codefield.bughunts.v1`, and update the C01 docs and tests.
  files: app/bug-hunt.js, app/learner-state-migrate.js, tests/bug-hunt.test.js, tests/learn-hub.test.js, docs/learn-hub.md, docs/unified-app-tasklist.md, docs/acceptance-matrix.md
  done when: `node --test tests/bug-hunt.test.js tests/learn-hub.test.js` passes with migration, ledger reads/writes and no double credit for a repeated solve.

- [x] B4 Playground shared run result (2h)
  Pass Playground run outcomes through the U05 shared run-result contract so success, error, timeout and stale results share one shape and diagnostics.
  files: app/app.js, app/run-result.js, tests/run-output.test.js, docs/run-contract.md, docs/unified-app-tasklist.md, docs/acceptance-matrix.md
  done when: `node --test tests/run-output.test.js` passes with Playground success, error, timeout and stale cases and `npm run build` passes.

- [ ] B5 A7 R04: remote fallback evidence (1h)
  Run the missing-toolchain fallback end to end against the remote services with a compile error and a timeout, and record dated evidence in language-parity.md.
  files: tests/execution-local.test.js, docs/language-parity.md, tools/language-content-check.mjs
  done when: a dated evidence line with exact commands is in language-parity.md and `node --test tests/language-content.test.js` passes; needs Nick: live network access to Compiler Explorer / Rust Playground and review of the remote fallback results.

- [x] B6 A8: build and claims gate (1h)
  Run the full checks after B1-B5, update the acceptance matrix and tasklist status rows to match the green tree, and record the remaining not-tested browser items.
  files: docs/acceptance-matrix.md, docs/unified-app-tasklist.md, tests/journey-gate.test.js
  done when: `npm test`, `npm run build`, `node tools/claims-check.mjs` and `node tools/journey-gate.mjs` pass and acceptance-matrix.md matches the tree.

## Group C

Group C hours: 10 of 10 done

- [x] C1 U03/C01: Learning Lab shared learner state (2h)
  Move the Learning Lab myth, interleave and planner state onto the U03 learner ledger with a one-time migration from `codefield.learninglab.v1`, and stop writing the old key.
  files: app/learning-lab-state.js, tests/learning-lab.test.js, docs/learner-state.md, docs/learn-hub.md, docs/unified-app-tasklist.md, docs/acceptance-matrix.md
  done when: `node --test tests/learning-lab.test.js` passes with migration, ledger reads/writes, old-key preservation and source wiring; closes the Learning Lab gap in U03 and C01; `node tools/surface-map-check.mjs`, `npm run build` and `npm test` pass.

- [x] C2 U03/C01: Learning Paths shared learner state (2h)
  Read Learning Paths attempts, lesson completions and recall state from the U03 learner ledger after one-time migration, instead of reading `codefield.practice.v1`, `codefield.learn.v1` and recall keys directly.
  files: app/learning-paths.js, app/recall-model.js, tests/learn-hub.test.js, docs/learn-hub.md, docs/learner-state.md, docs/unified-app-tasklist.md, docs/acceptance-matrix.md
  done when: `node --test tests/learn-hub.test.js` passes with migration, ledger-backed attempts/completions/recall and source wiring; closes the Learning Paths read gap in U03 and C01; `node tools/surface-map-check.mjs`, `npm run build` and `npm test` pass.

- [x] C3 U05: Practice shared run contract (2h)
  Pass every Practice manual and live run outcome through the U05 shared run-result contract so success, error, timeout, stopped and stale results share one shape and diagnostics.
  files: app/practice.js, tests/run-output.test.js, docs/run-contract.md, docs/unified-app-tasklist.md, docs/acceptance-matrix.md
  done when: `node --test tests/run-output.test.js` passes with Practice contract cases and source wiring; closes the Practice gap in U05; `node tools/surface-map-check.mjs`, `npm run build` and `npm test` pass.

- [x] C4 U05: Learn shared run contract (2h)
  Pass Learn checkpoint, lesson lab and lesson snippet run outcomes through the U05 shared run-result contract.
  files: app/learn.js, tests/run-output.test.js, docs/run-contract.md, docs/unified-app-tasklist.md, docs/acceptance-matrix.md
  done when: `node --test tests/run-output.test.js` passes with Learn contract cases and source wiring; closes the Learn gap in U05; `node tools/surface-map-check.mjs`, `npm run build` and `npm test` pass.

- [x] C5 U05: Voice and Book Studio shared run contract (2h)
  Pass Voice preview/manual outcomes and Book Studio code lab run outcomes through the U05 shared run-result contract, so every run surface named in U05 uses the same result object.
  files: app/voice.js, app/book-code-lab.js, tests/run-output.test.js, docs/run-contract.md, docs/unified-app-tasklist.md, docs/acceptance-matrix.md
  done when: `node --test tests/run-output.test.js` passes with Voice and Book Studio contract cases and source wiring; closes U05; `node tools/surface-map-check.mjs`, `npm run build` and `npm test` pass.

## Group D

Group D hours: 10 of 10 done

- [x] D1 U03/C01: Book Studio shared learner state (2h)
  Move Book Studio chapter/checkpoint progress onto the U03 learner ledger after one-time migration from `codefield.books.progress.v1`; stop writing the old key and keep it read-only for rollback.
  files: app/book-progress.js, tests/book-progress.test.js, docs/learner-state.md, docs/learn-hub.md, docs/unified-app-tasklist.md, docs/acceptance-matrix.md
  done when: `node --test tests/book-progress.test.js` passes with migration, ledger reads/writes, old-key preservation and source wiring; closes the Book Studio gap in `docs/learner-state.md` "Other bundled pages still write their old keys... Book Studio and Rustlings" and the `docs/learn-hub.md` C01 progress-key gap; `node tools/surface-map-check.mjs`, `npm run build` and `npm test` pass.

- [x] D2 U03/C01: Problem Trails shared learner state (2h)
  Move Problem Trails attempts, bookmarks, visited problems, achievements, trail labs, trail view, checkpoints and last-problem state onto the U03 learner ledger after one-time migration, and stop reading or writing the old keys directly.
  files: app/learner-state-migrate.js, app/learner-state.js, app/problem-trails.js, tools/practice-loop-check.mjs, tests/book-progress.test.js, tests/learn-hub.test.js, tests/journey-gate.test.js, docs/learner-state.md, docs/learn-hub.md, docs/unified-app-tasklist.md, docs/acceptance-matrix.md
  done when: `node --test tests/learn-hub.test.js` passes with migration, ledger reads/writes, old-key preservation and source wiring; closes the `docs/learner-state.md` honest gap "Other bundled pages still write their old keys" for Problem Trails and the `docs/learn-hub.md` / `docs/unified-app-tasklist.md` C01 gap "other track/lab pages keep old keys"; `node tools/surface-map-check.mjs`, `npm run build` and `npm test` pass.

- [x] D3 U03/C01: Learn catalog and path picker shared learner state (2h)
  Read active-lesson and completed-lesson state in `learn-catalog.js` and the shared path picker from the U03 learner ledger after one-time migration instead of reading `codefield.learn.v1` directly.
  files: app/learner-state-migrate.js, app/learn-catalog.js, app/learn-path-picker.js, tests/learn-path-picker.test.js, docs/learner-state.md, docs/learn-hub.md, docs/unified-app-tasklist.md, docs/acceptance-matrix.md
  done when: `node --test tests/learn-path-picker.test.js` passes with migration, ledger-backed active/completed reads, old-key preservation and source wiring; closes the `docs/learner-state.md` U03 adoption gap for Learn catalog reads and the `docs/learn-hub.md` honest gap on direct `codefield.learn.v1` reads; `node tools/surface-map-check.mjs`, `npm run build` and `npm test` pass.

- [x] D4 2.0: Learn lesson-loop media UI (2h)
  Normalize pack `media[]` into the lesson-loop model and render a dedicated Learn media section with type, alt text, caption, transcript and captions, without adding a new storage key or a browser-only render check.
  files: app/lesson-loop.js, app/content-sdk.js, app/learn.js, tests/lesson-loop.test.js, docs/codefield-2.0-implementation.md, docs/acceptance-matrix.md, README.md
  done when: `node --test tests/lesson-loop.test.js` passes with media normalization, bounds, rendered media evidence and source checks; closes the `docs/codefield-2.0-implementation.md` line "Media and reviews are kept in the data but still have no dedicated Learn UI" for media; `node tools/surface-map-check.mjs`, `npm run build` and `npm test` pass.

- [x] D5 2.0: Learn lesson-loop review UI (2h)
  Normalize pack `review[]` cards into the lesson-loop model and render a dedicated Learn review section with prompt, revealable answer/options, interval and evidence recording to the shared ledger, without adding a new storage key or a browser-only render check.
  files: app/lesson-loop.js, app/learn.js, tests/lesson-loop.test.js, docs/codefield-2.0-implementation.md, docs/acceptance-matrix.md, README.md
  done when: `node --test tests/lesson-loop.test.js` passes with review normalization, bounds, rendered review evidence and source checks; closes the `docs/codefield-2.0-implementation.md` line "Media and reviews are kept in the data but still have no dedicated Learn UI" for reviews; `node tools/surface-map-check.mjs`, `npm run build` and `npm test` pass.

## Group E

Group E hours: 10 of 10 done

- [x] E1 U03/C01: Rustlings lab shared learner state (2h)
  Move Rustlings momentum, lab checkpoints, retrieval answers, awards and XP off `codefield.learn.v1` onto the U03 learner ledger after one-time migration, and keep the old key read-only.
  files: app/learner-state-migrate.js, app/learn.js, app/learn-progress.js, app/rustlings-lab-state.js, tests/rustlings-lab-state.test.js, docs/learner-state.md, docs/learn-hub.md, docs/unified-app-tasklist.md, docs/acceptance-matrix.md
  done when: `node --test tests/rustlings-lab-state.test.js tests/learn-hub.test.js` passes with migration, ledger reads/writes, old-key preservation and source wiring; closes the `docs/learner-state.md` gap "Other bundled pages still write their old keys... Rustlings"; `node tools/surface-map-check.mjs`, `npm run build` and `npm test` pass.

- [x] E2 U03/C01: Retire the Learn legacy progress mirror (1h)
  Stop writing `codefield.learn.v1` from Learn after its completions, labs, retrieval answers, awards and Rustlings momentum live in the U03 ledger; keep the old key read-only for rollback.
  files: app/learn.js, app/learn-progress.js, app/learner-state-migrate.js, tests/learn-hub.test.js, tests/learn-path-picker.test.js, docs/learner-state.md, docs/learn-hub.md, docs/unified-app-tasklist.md, docs/acceptance-matrix.md
  done when: `node --test tests/learn-hub.test.js tests/learn-path-picker.test.js` passes and proves Learn no longer writes `codefield.learn.v1`, legacy profiles still migrate once, and ledger reads continue; closes the `docs/learn-hub.md` honest gap on the old Learn mirror; `node tools/surface-map-check.mjs`, `npm run build` and `npm test` pass.

- [x] E3 2.0: JavaScript practice auto-check in the lesson loop (2h)
  Extend the lesson-loop practice harness from Python to JavaScript write, debug and extend items with tests, so JavaScript pack practice gets real pass and fail checks instead of a self-check.
  files: app/practice-harness.js, app/lesson-loop.js, tests/practice-harness.test.js, tests/lesson-loop.test.js, docs/codefield-2.0-implementation.md, docs/acceptance-matrix.md, README.md
  done when: `node --test tests/practice-harness.test.js tests/lesson-loop.test.js` passes with JavaScript harness support, real JavaScript test runs, bounded results and lesson-loop wiring; closes the JavaScript part of the `docs/codefield-2.0-implementation.md` honest limit "Other languages need their own practice test harness"; `node tools/surface-map-check.mjs`, `npm run build` and `npm test` pass.

- [x] E4 2.0: Durable Recall question fingerprints (1h)
  Store a short prompt fingerprint with Recall cards and migrate a legacy `lessonId::q<sectionIndex>` card when the fingerprint matches, so reordering quiz sections no longer orphans saved progress.
  files: app/recall-model.js, app/recall-deck.js, app/learn.js, tests/recall.test.js, docs/market-research-next-version.md, docs/acceptance-matrix.md
  done when: `node --test tests/recall.test.js` passes with fingerprint save, matching legacy migration, mismatch rejection and source wiring; closes the durable question fingerprint gap in `docs/market-research-next-version.md`; `node tools/surface-map-check.mjs`, `npm run build` and `npm test` pass.

- [x] E5 2.0: Code-reading mistakes feed weak-concept evidence (1h)
  Record a wrong Recall spot-bug or code-reading answer as `learning.evidence` with the card concept and source, so Today and the review deck can show the weak concept, with duplicate-safe IDs.
  files: app/recall-model.js, app/recall-deck.js, app/learning-evidence.js, tests/recall.test.js, tests/learning-evidence.test.js, docs/market-research-next-version.md, docs/acceptance-matrix.md
  done when: `node --test tests/recall.test.js tests/learning-evidence.test.js` passes with wrong and right code-reading evidence, dedupe and source wiring; closes the code-reading mistakes gap in `docs/market-research-next-version.md`; `node tools/surface-map-check.mjs`, `npm run build` and `npm test` pass.

- [x] E6 2.0: 7 and 30 day delayed review measure (2h)
  Add a bounded review log to Recall state and compute real 7-day and 30-day delayed recall rates in the local learning report, keeping the old proxy fallback when no log exists.
  files: app/recall-model.js, app/recall-deck.js, app/learning-measure.js, tests/recall.test.js, tests/learning-measure.test.js, docs/learning-measure.md, docs/acceptance-matrix.md
  done when: `node --test tests/recall.test.js tests/learning-measure.test.js` passes with the log bound, 7 and 30 day rates, the proxy fallback, report validation and docs update; closes the `delayedReviewRate` honest gap in `docs/codefield-2.0-implementation.md`; `node tools/surface-map-check.mjs`, `npm run build` and `npm test` pass.

- [x] E7 C01: Track pages share the next-lesson helper (1h)
  Use the shared `nextLessonStep` helper for the previous and next lesson controls on the Ruby Trail and Original Track pages, so the separate track pages follow the same order and next-action rule as Learn.
  files: app/ruby-trail.js, app/original-track.js, app/learn-hub.js, tests/learn-hub.test.js, docs/learn-hub.md, docs/unified-app-tasklist.md, docs/acceptance-matrix.md
  done when: `node --test tests/learn-hub.test.js` passes and proves both track pages call `nextLessonStep` for their next control while keeping current navigation; closes the `docs/learn-hub.md` gap "the separate track pages keep their own previous/next controls"; `node tools/surface-map-check.mjs`, `npm run build` and `npm test` pass.
