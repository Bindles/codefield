Now: A1 U03: learner state on the remaining pages

- [ ] Read rules/RULES.md, docs/unified-app-tasklist.md row U03, docs/learner-state.md and docs/AGENT-WORKFLOW.md.
- [ ] List which pages still use old storage keys (grep the page scripts for old key names).
- [ ] Pick the smallest remaining page and wire its read to app/learner-state.js.
- [ ] Wire its write and add the one-time migration from the old key.
- [ ] Add a test in tests/learner-state.test.js for the migration and the page read.
- [ ] Run `node --test tests/learner-state.test.js`.
- [ ] Run `node tools/surface-map-check.mjs` if the page route changed.
- [ ] Update docs/learner-state.md and the U03 row in docs/unified-app-tasklist.md.
- [ ] Tick this card A1 in rules/ROADMAP.md and move card A2 steps into rules/TASKS.md.
