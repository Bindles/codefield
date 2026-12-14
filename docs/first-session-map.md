# First-session map (UX01)

**Status: automated proxy. Five real user sessions are still required.**

The card asks for five new users opening a project, running an example and
recovering from an error. No people were observed for this pass. Instead the
same journey runs in a fresh headless Edge profile, and every step is timed in
milliseconds. The ranking below shows where an automated first session loses
time. It does not replace the five-user study.

## What was measured

Two journeys, two viewports each (1280×800 and 390×844), one run per viewport:

| Journey | Path | Steps |
|---|---|---|
| Playground | `/app/` | start, find a problem, open it, run the starter, break it, recover |
| Practice | `/app/problems-v2.html?problem=two-sum&mode=problem` | start, run examples, break the code, recover |

Every interaction is a real click or keyboard insert on the page. The tool does
not call app internals. Each run uses a temporary browser profile, so the first
run is a true cold start.

## Command

```bash
node tools/first-session-map.mjs
node tools/first-session-map.mjs --journey practice
node --test tests/first-session-map.test.js
```

The tool writes `.cache/ux/first-session.json` and prints the ranked table.
It exits 0 only when every step passed.

## Environment

- Windows, Node 26, headless Microsoft Edge through the DevTools protocol.
- Local server at `http://127.0.0.1:8765`, already running.
- No network throttling and no physical phone. Phone numbers come from a
  390×844 emulated viewport, not a device.
- Each step includes one fixed 400 ms pause before the first click in the
  Playground picker. This stands in for the time a person needs to read the
  screen. Steps after that contain only interaction and wait time.

## Measured results

| Journey | View | Start app | Find problem | Open problem | Run example | Break code | Fix code | End to end |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| Playground | 1280×800 | 115 | 558 | 218 | 370 | 163 | 170 | 1,594 |
| Playground | 390×844 | 161 | 548 | 159 | 390 | 181 | 192 | 1,548 |
| Practice | 1280×800 | 314 | — | — | 102 | 95 | 288 | 799 |
| Practice | 390×844 | 228 | — | — | 94 | 79 | 206 | 607 |

All times are milliseconds. Practice has no picker step: the problem opens from
the URL, and its editor is visible only with `mode=problem`.

## Ranked friction

Sorted by median time lost across all runs.

| # | Step | Median | Mean | Max | Share | Runs |
|---|---|---:|---:|---:|---:|---:|
| 1 | Find a problem in the picker | 553 | 553 | 558 | 36.1% | 2 |
| 2 | Run the example and see a result | 236 | 239 | 390 | 15.6% | 4 |
| 3 | Fix the code and see success | 199 | 214 | 288 | 14.0% | 4 |
| 4 | Open the app and see a usable editor | 195 | 205 | 314 | 13.4% | 4 |
| 5 | Open the problem and read it | 189 | 189 | 218 | 12.4% | 2 |
| 6 | Break the code and see a diagnostic | 129 | 130 | 181 | 8.5% | 4 |

No step failed in the final run. The first pass lost one early picker click on
desktop because the button existed before its handler was ready. The tool now
clicks again after one second, and no retry was needed in the final run.

### 1. Finding a problem takes 553 ms

About 400 ms is the fixed human pause. The rest is click, dialog, focus, type,
wait for results and pick. The search field does not have focus when the dialog
opens, so the user must click twice before typing.

**Proposed fix:** focus the search field when the dialog opens, show three to
five recent problems before typing, and restore the last query when the dialog
reopens. Target: one click and no mouse move before typing.

### 2. The first run takes 236 ms, up to 390 ms on the phone view

The Ruby runtime starts on the first run. The phone view pays the most.

**Proposed fix:** start the default runtime when the editor receives focus, as
the output footer already promises. Show a named state ("Starting Ruby…") on
the Run button instead of a silent wait, and keep the runtime warm when the
user switches problems.

### 3. Recovering after an error takes 199 ms

The fix run waits for the runtime again after the syntax error. The recovery
hint sits in the output panel, away from the Run button.

**Proposed fix:** keep the worker alive after a syntax error, rerun with the
cached runtime, and put the one-line recovery hint beside the Run control.

## Limits and gaps

- No real user was watched. The five-session study in UX01 is open.
- One run per journey and viewport. Variance is unknown; the max column is a
  single sample, not a p95.
- Headless Edge only. Chrome, Firefox and Safari are not covered.
- The phone view is an emulated viewport. Soft keyboard, touch targets and
  Android 14 are not covered.
- No slow network or quota pressure.
- The 400 ms reading pause is an assumption, not a measurement of a person.
- Practice loads from a URL, so "find a problem" is only measured on the
  Playground surface.

## Next step for the card

Run five people through this script on a physical device: open the app, find
and open Two Sum, run the starter, break it, recover. Record time per step and
the first friction each person names. Add the results below. Close UX01 only
when the five sessions and the fixes above are reviewed.

### Observed sessions

| Session | Date | Device | Start app | Find problem | Run example | Recover | First friction named |
|---|---|---|---|---:|---:|---:|---|
| — | — | — | — | — | — | — | Not run yet |
