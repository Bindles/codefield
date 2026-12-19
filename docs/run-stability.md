# Stable run results (RUN03)

Card: **RUN03 — Keep results stable.** Preserve previous output while busy,
show stale status, announce completion once, film without blank frames.

Status: delivered on Playground and Practice. A rerun keeps the previous result
on screen, marks it stale, and swaps in the new result only after the run ends.
One live region announces completion; old output never goes blank in the film.

## Behaviour

| Moment | Playground | Practice |
| --- | --- | --- |
| Manual rerun starts with old output | Old entry stays visible. `#output` gets `aria-busy="true"` and `data-stale="true"`. Status reads `/ RUNNING · PREVIOUS OUTPUT STALE`; stage badge reads `RUNNING`. | Old `#results` stays visible. `#results` gets `aria-busy="true"` and `data-stale="true"`. Banner reads `RUNNING · PREVIOUS RESULT IS STALE`; stage footer reads `Running · previous result is stale`. |
| Run finishes | New entry appends to history; oldest output stays in the log. Busy and stale clear. Status `/ READY`; stage `READY`. | Results replace in one frame swap. Busy and stale clear; banner hides. Stage settles to `PASS`/`FAIL` and footer announces completion. |
| Draft edited after a result | Old output stays shown. Status `/ STALE`; stage `STALE`; note says the draft changed. Repeated edits do not repeat the note or a live message. | Old results stay shown. Banner reads `STALE · PREVIOUS RESULT IS FROM AN EARLIER DRAFT`; badge `STALE`; footer `Stale · draft changed`. Repeated edits keep the same footer text without another live-region mutation. |
| Run superseded by an edit | The late result is dropped (RUN02). Status `/ STALE`; stage `STALE`. One announcement says the result was dropped. | The late result is dropped and the journal marks it `superseded`. Banner and stage show stale. No completion is announced. |
| Clear | Empty log; `/ IDLE`, stage `IDLE`, fresh execution note, stale cleared. A busy run is stopped and its late result is discarded. | Empty placeholder; `Results cleared` in the stage and status, stage `IDLE`, banner hidden, stale cleared. A busy run is cancelled, its journal entry becomes `cancelled`, and its late result is discarded. |
| Language change, variant switch, new problem | Output clears; stale state clears. | Results pane resets; stale state clears and the banner hides. |
| New run starts after a stale draft | Stage begins from `RUNNING`; execution note returns to the fresh-session wording; completion replaces the stale note. | Stage begins with `Running · previous result is stale` or `Running…`; completion replaces the stale footer with the completion message. |

Completion is announced once:

- Playground: `#run-announce` (sr-only, `role="status"`, `aria-live="polite"`, `aria-atomic="true"`). `#output` and `#output-status` are `aria-live="off"` so entries are not read twice. Success text: `Run complete. Program finished.`. Failure text: `Run failed. <first line>`.
- Practice: the run stage footer `.run-stage-status` (`role="status"`, `aria-atomic="true"`) is the only completion announcer. `#results`, the result header, live values and strict review are `aria-live="off"`. Success text: `Run complete. 5 of 5 examples passed.`; failure text: `Run failed. <first line>`.

Stale states use amber border and status colours; stale Playground entries are
dimmed in History view. The Playground stage stale paint does not switch the
drawer away from Live result.

## Files

| File | Change |
| --- | --- |
| `app/run-stability.js` | New pure helper module: status labels, stale banner text, completion and stale announcements, `shortReason`, stale notes. |
| `app/run-stage.js` | Added `stale` state and label, `begin(text)`, `aria-atomic` on the stage status, and skipping identical badge/status writes so live regions do not repeat. |
| `app/run-stage-adapters.js` | Compact runner supports `STALE` and a paint-only `stale(text)`; Practice stage accepts an `onClear` owner callback. |
| `app/app.js` | Keeps `#output` during busy and stale states, one `#run-announce` region, stale announcement on dropped results, fresh execution note on every run/clear, Clear cancels a busy run and resets status, stage and note. |
| `app/practice.js` | Preserves `#results` while busy or stale, adds `.practice-stale-banner`, stage stale/footer messages, one completion announcer, central `clearPracticeResults` that cancels pending work and resets state, clears on reset/variant/problem/language change. |
| `app/compact-runner.css`, `app/modern.css`, `app/board-ui.css` | Busy and stale styles for output, stage, results and banner. |
| `tests/run-stability.test.js` | 8 pure tests for labels, banners, announcements and reason trimming. |
| `tools/run-stability-check.mjs` | Real-browser check for both surfaces, rAF film sampler, Clear/note/repeated-edit regressions and evidence file. |

## How to run

```bash
node tools/build-routes.js
node --test tests/run-stability.test.js
node tools/run-stability-check.mjs
```

The browser check needs the app at `http://127.0.0.1:8765` and writes
`.cache/qa/run-stability.json`.

## Evidence

Checked on 17 December 2026 with headless Edge at 1360 × 920, fresh profile.

| Check | Result |
| --- | --- |
| `tests/run-stability.test.js` | 8 / 8 passed |
| `tools/run-stability-check.mjs` | 27 / 27 passed, 0 console errors |
| Playground rerun film | 103 animation frames, 0 blank output frames |
| Practice rerun film | 175 animation frames, 0 blank result frames |
| Playground completion announcements | 1: `Run complete. Program finished.` |
| Practice completion announcements | 1: `Run complete. 5 of 5 examples passed.` (stage start and settle only) |
| Playground stale announcement | 1: `Run result dropped because the code changed. The previous output is stale.` |
| Practice stale announcement | 1: `Stale · draft changed`; no completion announced |
| Playground fresh note after stale draft | `Ruby runs in your browser. State lasts until reset or reload.` |
| Playground Clear after stale draft | `/ IDLE`, stage `IDLE`, fresh note, 0 entries |
| Playground Clear during a run | 0 entries, `/ IDLE`, stage `IDLE`, no completion announcement |
| Practice repeated stale edits | 0 new live-region mutations; stage stays `Stale · draft changed` |
| Practice Clear during a run | empty pane, banner hidden, stage `IDLE`, `Results cleared`, journal `cancelled`, no completion announcement |
| `tools/run-ownership-check.mjs` | 100 reordered rounds, 100 applied, 0 failures; 2 / 2 browser cases; 0 console errors |
| `tools/run-race-check.mjs` | 9 / 9 guarded, 0 races, 0 incomplete, 0 console errors |

The film sampler records every `requestAnimationFrame` during a slow rerun and
stops after completion. A frame is blank when the output element is hidden,
has zero size, or has no visible text. Both surfaces had 0 blank frames.

## Limits and gaps

- The film is a DOM and visibility sample in headless Edge on one viewport, not
  a video recording. Other browsers and viewports belong to QA03 and RUN07.
- Screen-reader speech was not heard. The check observes live-region changes and
  confirms that competing result containers have `aria-live="off"`.
- Practice completion text reports the pass count; a wrong answer is a `fail`
  stage state with the same `Run complete. X of Y examples passed.` wording, not
  `Run failed.` (`Run failed.` is kept for execution errors).
- The play/run examples in the check use slow loops to hold the busy state long
  enough to edit or sample frames. Real workloads finish faster.
