Now: A2 U05: run result contract on the remaining pages

- [ ] Read rules/RULES.md, docs/unified-app-tasklist.md row U05, docs/run-contract.md and docs/AGENT-WORKFLOW.md.
- [ ] List which pages still build legacy run results or read legacy run status/output (grep the page scripts).
- [ ] Pick the smallest remaining page and feed its page call through app/run-result.js and app/run-text.js.
- [ ] Add tests in tests/run-output.test.js for success, error and timeout results from the page call.
- [ ] Run `node --test tests/run-output.test.js`, `node --test tests/*.test.js`, `npm test` and `npm run build`.
- [ ] Update docs/run-contract.md and the U05 row in docs/unified-app-tasklist.md.
- [ ] Tick this card A2 in rules/ROADMAP.md and move card A3 steps into rules/TASKS.md.

## Done: A1 U03: learner state on the remaining pages

- [x] Read rules/RULES.md, docs/unified-app-tasklist.md row U03, docs/learner-state.md and docs/AGENT-WORKFLOW.md.
- [x] List which pages still use old storage keys: Original Track (`codefield.practice.v1` read), Bug Hunt (`codefield.bughunts.v1`), Book Studio (IndexedDB), Rustlings (`rustlings-lab-state.js`), Ruby Trail (`codefield.ruby-trail.v1`). Picked Ruby Trail (smallest page with a read and a write).
- [x] Wired the Ruby Trail read to app/learner-state.js: `rubyTrailState(readLearnerState(storage))` after `migrateLearnerState(storage, {write:true})` at page load.
- [x] Wired its write: `saveRubyTrailState(storage, saved)` records one `trail.complete` event per done key (`ruby-trail:complete:<key>`) and keeps `progress.rubyTrail`; the old key is never written.
- [x] Added 3 tests in tests/learner-state.test.js (migration once + page read, page write into the ledger with no duplicate and safe full storage, page source import check). First run failed on missing exports; now 18 passed, 0 failed.
- [x] Ran `node --test tests/learner-state.test.js`: 18 passed, 0 failed. `node tools/surface-map-check.mjs`: 0 errors (route unchanged). `npm run build`: exit 0. `node --test tests/journey-gate.test.js`: 10 passed after updating the U03 status fixture. Full `npm test`: 2103 passed, 8 failed — all 8 are pre-existing failures in the already-dirty working tree (Learn packs/curriculum/sidebar/coverage), unrelated to this card.
- [x] Updated docs/learner-state.md, docs/unified-app-tasklist.md, docs/acceptance-matrix.md and the journey-gate U03 fixture.
- [x] Ticked this card A1 in rules/ROADMAP.md and moved card A2 steps into rules/TASKS.md.
