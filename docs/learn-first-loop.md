# FLOW07 · Teach one concept through prediction and replay

Card: `FLOW07` (owner `buffy-flow07`). Scope: the first three consecutive
JavaScript lessons in Learn: `welcome` -> `reading-code` -> `values-types`.

## Before

- `Start here` held only `welcome` and `reading-code`; from `reading-code`,
  Next went to the next path instead of a third lesson.
- `values-types` lived in `Programming fundamentals` (`core`).
- No lesson showed prerequisites.
- `reading-code` had no prediction lock (its quiz question asked "what is x?",
  which the prediction fallback did not match). `welcome` fell back to an
  unrelated quiz question.
- The checkpoint replay showed expected vs actual output, but no dedicated
  observed-values block and no explicit change-one-and-rerun guidance.

## After

- `Start here` has three lessons: `welcome`, `reading-code`, `values-types`;
  `core` starts at `functions-scope`. The lesson `next` chain and footer Next
  button reach all three in order, and the path label reads `Start here · 1 of
  3`, `2 of 3`, `3 of 3`.
- Each of the three lessons has:
  1. **Prerequisites** (`prerequisites` metadata + `.lesson-prerequisites`
     callout). `welcome` states no prior lesson; `reading-code` links to
     `welcome`; `values-types` links to `reading-code`. Links use
     `./learn.html?lesson=<prior>&language=javascript` and switch lessons in
     place.
  2. **An explicit prediction** (`prediction` metadata, `choice` kind). The
     lock is visible before running, hides the answer until Lock/Reveal, and
     writes `learning.evidence` with level `predict` to the learner ledger
     (`codefield.learner.v1`).
  3. **Observed values** after Run & check. `learn-checkpoint-replay.js` keeps
     the expected-vs-actual grid and appends a full-width `OBSERVED VALUES`
     block (`[data-observed-values]`) with the real run output and, when the
     trace has them, the observed variable values (no invented values).
  4. **One change and rerun**. Each checkpoint has a `changeOne` object
     (`text`, `find`, `replace`, `expected`). The checkpoint header shows the
     suggested change; after a run the result shows a follow-up prompt; the
     editor stays editable, `Run & check` re-enables, the draft is saved before
     and during the run, and the rerun replay shows the new observed output.
- `app/prediction-lock.js` adds `data-prediction-id` and
  `data-prediction-kind` attributes for checks.
- Styling for the new callout, follow-up and observed variable chips is
  appended to `app/learn-redesign.css`.

### Lesson-by-lesson

| Lesson | Prerequisite | Prediction | First observed output | One change | Changed observed output |
| --- | --- | --- | --- | --- | --- |
| `welcome` | No prior lesson; start here. | What does `console.log('Ready to learn'); console.log('Lesson 1');` print? (choice) | `Ready to learn` / `Lesson 1` | Replace `Lesson 1` with `Lesson 2` | `Ready to learn` / `Lesson 2` (mismatch) |
| `reading-code` | Run a `console.log` line; link to `welcome`. | What does `let a = 3; let b = a + 2; a = b * 2; console.log(a + b);` print? (choice, `15`) | `15`; observed trace value `a = 10` | Replace `let a = 3;` with `let a = 4;` | `18` (mismatch) |
| `values-types` | Trace assignment and comparison; link to `reading-code`. | Existing explicit lock: what does `console.log('2' + 1)` print? (`21`) | `tea x 3 = 360`; observed values `item = "tea"`, `price = 120`, `count = 3` | Replace `const count = 3;` with `const count = 4;` | `tea x 4 = 480` (mismatch) |

## Repro and verification

Fresh browser profiles, 390x844 and 1440x900, start at
`/app/learn.html?lesson=welcome&language=javascript`. For each lesson the
browser check visits in order via the Next button, reads the prerequisite
callout/link, submits the correct prediction and checks the learner ledger,
runs the checkpoint solution, reads the observed-values replay, applies the
change-one edit, reruns, checks the changed observed output and saved draft,
and asserts no page-level horizontal overflow or runtime exception.

Commands and results on the final source tree:

- `node --test tests/learn-first-loop.test.js tests/learn-navigation.test.js tests/learn-hub.test.js tests/learn-initial.test.js tests/prediction-lock.test.js tests/lesson-loop.test.js`
  -> exit 0, 53 tests passed (5 new tests in `tests/learn-first-loop.test.js`).
- `node tools/learn-first-loop-check.mjs --source` -> exit 0, 6 lesson visits
  across 2 viewports: predictions recorded, observed outputs and changed
  outputs read, drafts saved, 0 console errors, 0 horizontal overflow. Evidence:
  `.cache/qa/learn-first-loop.json`.
- After the integration build: `node tools/learn-first-loop-check.mjs` (built
  app at `http://127.0.0.1:8766`) -> exit 0, same 6 visits, 0 console errors.
- `node --test tests/curriculum.test.js tests/briefings.test.js tests/trace-walkthrough.test.js tests/learning-graph.test.js tests/learning-evidence.test.js tests/learning-board.test.js`
  -> exit 0, 30 tests passed.
- `node --test tests/learn-first-paint-browser.test.js tests/learn-path-picker.test.js tests/learn-progress.test.js tests/learn-today.test.js tests/learning-loop.test.js tests/first-session-map.test.js tests/learn-hub.test.js`
  -> exit 0, 47 tests passed.
- `node tools/learn-hub-check.mjs` -> exit 0, 0 errors.

### Integrated build result

The integrator ran `npm run build` once (30 route entries). On the built app,
`node tools/learn-first-loop-check.mjs` exited 0 with 6 lesson visits across
390x844 and 1440x900: welcome, reading-code and values-types in order, each with
prerequisites, recorded prediction, observed values and changed rerun output;
0 console errors and 0 horizontal overflow. `tests/route-build.test.js` now
passes the Learn preload assertion (`values-types` maps to `start`). `--source`
remains only a pre-build helper.

## Limits

- Automated browser proxy only (headless Chrome, 390x844 and 1440x900); no
  human usability study and no real touch device.
- New CSS added to `app/learn-redesign.css` and the new hyphenated markup were
  not screenshot-reviewed; the DOM checks confirm visible boxes and text, and
  the integrator build will inline the CSS into the route bundle.
- `welcome` has no tracked variables in the execution trace, so its observed
  values block shows observed output only. `reading-code` and `values-types`
  also show observed variable values from the real trace.
- A committed prediction's UI state resets on remount/reload; its ledger
  evidence remains in `codefield.learner.v1` (existing prediction-lock
  behavior).
- `changeOne` output for the changed run is intentionally a mismatch against
  the original checkpoint expectation; the UI labels it `DIFF` / `Not yet` so
  the learner sees the effect of the one change.

## Rollback

Owned edits in this slice:

- `app/curriculum.js` (start/core track membership, prerequisites, explicit
  predictions, `changeOne` metadata)
- `app/learn.js` (prerequisite renderer, change-one guidance/follow-up,
  `saveDraft()` before run)
- `app/learn-checkpoint-replay.js` (observed-values block)
- `app/prediction-lock.js` (prediction data attributes)
- `app/learn-redesign.css` (FLOW07 styles at end of file)
- New: `tests/learn-first-loop.test.js`, `tools/learn-first-loop-check.mjs`,
  `docs/learn-first-loop.md`, `.cache/qa/learn-first-loop.json` (ignored)

Rollback these files to their pre-slice versions; do not revert unrelated
dirty work in the shared tree. Rebuild routes if the slice had already been
built.
