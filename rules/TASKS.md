Now: A4 R02: Playground status note and browser check

- [ ] Read rules/RULES.md, docs/unified-app-tasklist.md row R02, docs/state-rule.md and docs/AGENT-WORKFLOW.md.
- [ ] Find where Playground still shows its runtime note without the shared status message, and where tools/journey-browser.mjs stops before covering that note.
- [ ] Wire the shared status message into Playground and extend the browser journey check to cover the Playground note. If the browser check cannot run without starting the app or a browser, record the remaining evidence honestly and say what is still open.
- [ ] Add or update tests in tests/state-rule.test.js for the wired note (must fail first).
- [ ] Run `node --test tests/state-rule.test.js`, `node tools/status-rule-check.mjs`, `node tools/surface-map-check.mjs`, `npm run build` and `npm test` (failure count must not go up).
- [ ] Update docs/state-rule.md and the R02 row in docs/unified-app-tasklist.md and docs/acceptance-matrix.md.
- [ ] Tick this card A4 in rules/ROADMAP.md and move card A5 steps into rules/TASKS.md.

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
