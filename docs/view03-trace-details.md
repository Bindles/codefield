# VIEW03 · Show one change at a time with details on demand

Status: Done. Verified on the built shared app (`npm run build`, 30 route
entries, 429 JS files, 33 CSS files) served on `http://127.0.0.1:8766`:
browser check 226 checks, 0 failed at 390x844 and 1440x900 (2 fresh profiles).
Unit suite: 90/90 pass across the new VIEW03 tests and existing trace tests.
The earlier isolated preview run on port 8899 also passed 226/226.

## What changed

The shared trace inspect projection copies only recorded run data and keeps
every missing field explicit:

- `app/trace-disclosure-model.js` adds `buildTraceInspect(scene, options)`. It
  returns the active line/code, current observed values, the previous value
  (changed, added, removed or unknown), recorded call-stack frames and recorded
  output. Missing stack, output or previous-step data returns an explicit
  unavailable message; it never invents a frame, previous value or output.
- `app/execution-scene-model.js` now returns `previousVariables` alongside the
  raw step and previous step.
- `app/execution-scene.js` renders the Inspect drawer with explicit Previous
  value, Call stack and Output fields (`[data-inspect-field]`). The drawer stays
  closed until the learner opens "◇ Inspect this step". The canvas can take
  keyboard focus and Left/Right arrows step one recorded change at a time.
  Reduced motion follows `prefers-reduced-motion` and `data-motion="off"`.
- `app/execution-scene.css` styles the inspect fields, focus ring and explicit
  unavailable states, and disables animation/transition under both reduced
  motion signals.
- `app/trace-walkthrough-model.js` keeps the recorded stack, `outputDelta`,
  true raw trace index and the immediately preceding recorded step's variables
  on each beat. A final recorded step that printed output is kept even when its
  line was already shown, so the output is visible on demand.
- `app/trace-walkthrough.js` adds an on-demand `<details class="tw-inspect">`
  drawer (closed by default) that renders the same recorded-only fields. The
  player takes keyboard focus and Left/Right arrows step one beat; the Next
  button works with Enter/Space.
- `app/trace-walkthrough.css` adds the inspect drawer styling, focus ring and
  reduced-motion/motion-off rules.
- `tests/view03-trace-details.test.js` adds 8 unit tests for the inspect
  projection, unavailable states, added/removed/unknown previous values,
  one-step recorded trace stepping, walkthrough metadata (including repeated
  line output), and static keyboard/reduced-motion wiring.
- `tools/view03-trace-details-check.mjs` runs the fresh-profile browser check.

## Surface tested

The browser check opens the real Trace Walkthrough on the Learn lesson
`arrays-loops` (JavaScript):

```text
/app/learn.html?lesson=arrays-loops&language=javascript
```

The tool independently records the same lesson code in the page with
`instrumentPracticeJavaScript`, `runProgram` and `traceFromPracticeLogs`, then
builds the expected beats with `planWalkthrough`. It compares the UI step title,
active source line, displayed values, Inspect current values, previous value,
call stack and output against those raw recorded steps.

## Observed steps (both viewports)

The walkthrough recorded 5 beats from 16 real trace steps. Each step was
checked against the recorded run:

| Step | Active line | Event | Observed values | Previous value (Inspect) | Stack | Output |
| --- | ---: | --- | --- | --- | --- | --- |
| 1 | 1 | Start | none recorded (shown as empty, not invented) | Previous value unavailable: no earlier recorded step. | `solution · line 1` | No output was recorded at this step. |
| 2 | 2 | Assignment | `nums = [4, 8, 15, 16]`, `total = 0` | `total: previous value not recorded → 0` | `solution · line 1` | No output was recorded at this step. |
| 3 | 3 | Condition is true | `nums = [4, 8, 15, 16]`, `total = 0`, `i = 0` | `i: previous value not recorded → 0` | `solution · line 1` | No output was recorded at this step. |
| 4 | 4 | Assignment | `nums = [4, 8, 15, 16]`, `total = 4`, `i = 0` | `total: 0 → 4` | `solution · line 1` | No output was recorded at this step. |
| 5 | 3 | Condition is false | `nums = [4, 8, 15, 16]`, `total = 43`, `i = 4` | `i: 3 → 4` | `solution · line 1` | `43` |

## On-demand Inspect and keyboard

- Before opening: `.tw-inspect` is closed and contains zero
  `[data-inspect-field]` nodes.
- Keyboard focus moves to the Inspect summary; pressing Enter opens it and
  renders Previous value, Call stack and Output.
- Stepping uses keyboard input: Enter on Next advances one beat; focusing
  `.tw-player` and pressing ArrowRight advances one beat. Each advance updates
  the active line, values and open Inspect fields for the new recorded step.
- Closed Inspect stays empty; opening it after stepping shows the current beat.
- Every field stays inside the viewport at 390x844 and 1440x900; the trace
  container itself has no horizontal overflow with Inspect open.

## Missing-data behavior

- First recorded step: `Previous value unavailable: no earlier recorded step.`
  The field is marked `is-unavailable`.
- A changed/added variable with no recorded earlier value:
  `previous value not recorded`; no guessed old value.
- Removed binding: `<name>: <old> → removed`.
- Optimized-out/unknown binding: `previous or current value not recorded`; the
  raw text is not repeated as a value.
- No stack array/frames: `Call stack unavailable: no stack was recorded for
  this step.` (no synthetic `main` frame).
- Missing output field: `Output unavailable: no output was recorded for this
  step.` Empty recorded output: `No output was recorded at this step.`
- No value changes in a recorded previous step: `No value changed at this
  step.` No recorded values at all: `No values were recorded at this step.`

## Reduced motion

The check emulates `prefers-reduced-motion: reduce` with CDP and reloads the
lesson. It opens Inspect and asserts every `.tw, .tw *` computed style has
`animationName === 'none'` and all transition durations are 0, including the
Inspect open animation. Enter on Next still advances one beat. It then resets
the media emulation, sets `document.documentElement.dataset.motion = 'off'`
and asserts the same zero-motion computed styles while stepping still works.
The execution scene also disables canvas tweening and CSS motion for both
signals and observes `data-motion` changes.

## Commands and results

On the final source tree:

```text
node --test tests/view03-trace-details.test.js tests/execution-scene-model.test.js tests/trace-atlas.test.js tests/trace-disclosure.test.js tests/trace-walkthrough.test.js tests/record-trace.test.js tests/trace-goldens.test.js
# 90 tests, 90 pass, 0 fail; exit 0

node tools/view03-trace-details-check.mjs http://127.0.0.1:8766
# Trace details check finished: 226 checks, 0 failed, 2 fresh profiles.
# exit 0
```

The browser run used the built shared app (30 route entries) served on port
8766. The same check also passed during development against an isolated
temporary copy built with `node tools/build-routes.js` on port 8899; that copy
was removed after the run.

## Limits

- The browser check targets the Trace Walkthrough surface. The execution scene
  inspector received the same recorded-only fields and is covered by unit and
  static wiring tests, but the browser tool does not open a second trace
  surface.
- The check uses headless Edge/Chrome CDP at 390x844 and 1440x900, not physical
  devices or a screen reader. Screen-reader summary text is asserted populated,
  not voiced.
- The `arrays-loops` JavaScript trace is the tested recording. Other lessons,
  Python/Ruby/C++ structured traces and truncated traces use the same model and
  existing golden tests, but were not separately stepped in this browser run.
- Motion mode is exercised by setting `data-motion="off"`; the app's separate
  hand-holding "Motion mode" guide is a different feature and was not changed.

## Rollback

Revert the owned source edits in:

- `app/trace-disclosure-model.js` (remove `buildTraceInspect` and helpers)
- `app/execution-scene-model.js` (`previousVariables` addition)
- `app/execution-scene.js` (inspect fields, arrow stepping, motion observer)
- `app/execution-scene.css` (inspect styles and motion rules)
- `app/trace-walkthrough-model.js` (beat metadata and final output beat)
- `app/trace-walkthrough.js` (Inspect drawer, keyboard handler)
- `app/trace-walkthrough.css` (Inspect styles and motion rules)

Delete `tests/view03-trace-details.test.js`,
`tools/view03-trace-details-check.mjs` and this document. Rebuild routes and
rerun `tools/view03-trace-details-check.mjs`. No storage keys, routes,
dependencies or data migrations changed.
