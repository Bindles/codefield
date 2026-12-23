# Roadmap: Codefield

Goal: close the open page-adoption gaps in docs/unified-app-tasklist.md and docs/codefield-2.0-implementation.md.
Hours: 0 of 10 done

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

- [ ] A4 R02: Playground status note and browser check
  Use the shared status messages in Playground and extend the browser journey check.
  files: app/status-message.js, app/status-view.js, tools/status-rule-check.mjs, tools/journey-browser.mjs
  done when: `node --test tests/state-rule.test.js` passes and the journey browser check covers the Playground note.

- [ ] A5 T01: trace panel parity evidence
  Compare the trace panel model with the recorded goldens and record what is still open.
  files: src/trace-view.js, tests/trace-goldens.test.js, docs/acceptance-matrix.md
  done when: `node --test tests/trace-goldens.test.js` passes and acceptance-matrix.md names the panel result.

- [ ] A6 C01: Learn old tracks on learner state
  Make the old track pages use the Learn hub keys and progress ledger.
  files: app/learn-hub.js, tests/learn-hub.test.js, docs/learn-hub.md
  done when: tests prove track checkpoints move into the shared ledger; `node --test tests/learn-hub.test.js` passes.

- [ ] A7 R04: non-JS execution and fallback evidence
  Check the missing-toolchain fallback end to end against the remote services, with a compile error and a timeout.
  files: tests/execution-local.test.js, docs/language-parity.md, tools/language-content-check.mjs
  done when: a dated evidence line with exact commands is in language-parity.md and `node --test tests/language-content.test.js` passes.

- [ ] A8 Build and claims gate
  Run the full checks after the adoption cards and update the acceptance matrix.
  files: docs/acceptance-matrix.md, tests/
  done when: `npm test` and `npm run build` pass and acceptance-matrix.md matches the tree.
