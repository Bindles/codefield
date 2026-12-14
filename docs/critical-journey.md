# Critical journey (QA02)

Card: **QA02 · Automate the critical journey.** Capture trace, screenshot, console errors and failed requests for edit, run, save, restore and retry.

Status: automated on both surfaces. One fresh browser run covers 12 steps; all 12 passed. Screenshots, per-step console and network evidence, and a Chrome trace for each page phase are written under `.cache/qa/journey/`.

## Run it

Start the app, then:

```bash
node tools/critical-journey.mjs
node --test tests/critical-journey.test.js
```

The tool opens a fresh headless Edge profile at 1280×900 and uses `http://127.0.0.1:8765`. Set `CODEFIELD_URL` for another host. It exits non-zero when any critical step fails.

Evidence:

| File | Content |
| --- | --- |
| `.cache/qa/journey/latest.json` | Full report: steps, times, console errors, failed requests, trace paths |
| `.cache/qa/journey/<timestamp>/NN-step.png` | One screenshot per step, 12 in a clean run |
| `.cache/qa/journey/<timestamp>/<phase>-trace.json` | Chrome trace for each page phase |
| `tests/critical-journey.test.js` | 8 pure tests for the step list and pass rule |

`.cache/` is git-ignored, so the evidence is local and regenerated on each run.

## Journey

The run uses a unique marker, `journey-<base36 time>`, so a pass cannot come from an old output or an old draft.

| # | Step | What must be true |
| --- | --- | --- |
| 1 | `playground.open` | The editor exists and shows a known save status |
| 2 | `playground.edit` | The editor holds the marker and the status reaches `Draft saved` |
| 3 | `playground.run` | The output pane shows the marker |
| 4 | `playground.save` | A stored value holds the marker |
| 5 | `playground.reload` | The page reloads and the editor is usable |
| 6 | `playground.restore` | The marker survives the reload |
| 7 | `playground.break` | Broken Ruby produces a diagnostic, not a silent pass |
| 8 | `playground.retry` | The fixed program prints the marker again |
| 9 | `practice.open` | Two Sum opens in JavaScript with a usable editor |
| 10 | `practice.run` | The examples report a pass |
| 11 | `practice.break` | Broken code reports a failure, not a pass |
| 12 | `practice.retry` | The fixed solution passes again |

Each step records its screenshot, its console errors, its failed requests and its duration. A network failure is matched to its request URL through `Network.requestWillBeSent`, so the report names the file that failed.

## Measured result

Run on 14 December 2026, Node v26.13.0, headless Microsoft Edge, 1280×900, `http://127.0.0.1:8765`.

| Step | Time |
| --- | ---: |
| playground.open | 93 ms |
| playground.edit | 534 ms |
| playground.run | 420 ms |
| playground.save | 99 ms |
| playground.reload | 74 ms |
| playground.restore | 84 ms |
| playground.break | 1,166 ms |
| playground.retry | 546 ms |
| practice.open | 80 ms |
| practice.run | 817 ms |
| practice.break | 654 ms |
| practice.retry | 792 ms |

Summary: 12/12 steps passed, the journey is complete, 0 console errors and 0 failed requests.

Each phase writes its own trace file in the evidence folder. The traces use the `devtools.timeline` and `blink.user_timing` categories and can be opened in the Chrome or Edge DevTools Performance panel.

## What it proves

- An edit reaches storage before a reload, and the reload restores it.
- A run prints the new source, not a cached result.
- A syntax error produces a diagnostic on both surfaces.
- A retry after the error passes again.
- The Practice judge separates a pass from a failure.

It does not prove the hidden LeetCode judge, a clean first visit with no runtime cache, or behavior on a physical phone. Those stay open in LC10, RUN07 and the device matrix.

## Limits and gaps

- One sample per step in one browser. Variance and p95 belong to PF01.
- Headless Edge only, with an emulated 1280×900 viewport. Chrome, Firefox, Safari and Android are not covered.
- The editor is changed with a real `input` event on the textarea, not a physical keyboard or an IME.
- The Chrome trace adds overhead, so the step times above are upper bounds, not a performance baseline.
- No network throttling, quota pressure or concurrent tab.
- The Playground save step checks that a stored value holds the marker. It does not prove which key wins on the next boot; QA01 fixtures cover the boot order.
- A failed step stops the rest of its journey. The report still records the failed step, its screenshot and its evidence.

## Findings

No console error and no failed request appeared in the clean run. The break step on Playground shows the Ruby syntax error in the output pane, and the retry clears it. The Practice break step shows `Could not run. Read the error below.` with the syntax error in the results pane, and the retry returns to a pass.
