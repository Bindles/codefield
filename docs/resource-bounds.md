# Bounded resource use (RUN04)

Card: **RUN04 — Bound resource use.** Loop, huge output, offline worker and
timeout each yield a stoppable run and successful retry.

Status: delivered on Playground and Practice. A learner can stop a busy run.
Huge output stops at 200,000 characters inside the worker. An offline worker
shows a clear error and the next Run retries. Timeouts reset the worker and the
next Run works.

## Limits

| Limit | Value | Where |
| --- | --- | --- |
| Output characters | 200,000 | JavaScript, Python and Ruby browser workers; Practice judge logs across all example tests; `app/run-pipeline.js` normalizes any result before display. |
| Playground run time | 10 s | `app/app.js` worker timer; timeout terminates the worker. |
| Runtime startup time | 60 s | `app/app.js` startup timer; timeout clears the pending run and worker. |
| Practice JavaScript run time | 8 s | `app/judge.js` judge worker timer; timeout terminates the worker. |
| Practice JS trace time | 2.5 s | `app/practice.js` trace runner. |
| Remote compile request | 45 s | `app/app.js` compile and preview abort timers. |

The constants and message builders live in `app/resource-bound.js`. The
browser workers keep their copy of the 200,000 character message because
`app/javascript-worker.js` is also executed through `runInNewContext` in the
unit tests and must not import page modules.

## Behaviour

| Case | Playground | Practice |
| --- | --- | --- |
| Busy run | `Stop` button appears before `Run`; `Run` is disabled and labelled `Running…`. | `Stop` button appears before `Run examples`; `Run examples` is disabled. |
| Learner presses Stop | Worker is terminated, queued work is dropped, status becomes `/ STOPPED`, stage badge `STOPPED`, note `Run stopped. Press Run to try again.`. Previous output stays and keeps its stale flag. | Run token is advanced, the judge worker or request is cancelled, the manual journal entry becomes `cancelled` with `applied:false`, and status becomes `Run stopped`. Old results stay visible with banner `STOPPED · PREVIOUS RESULT KEPT`, `data-stale="true"`, stage state `stopped`, and footer `Run stopped.`. |
| Stop announcement | `#run-announce` says `Run stopped.` once. | `.run-stage-status` says `Run stopped.` once; no completion message is sent. |
| Huge output | Worker throws `OutputLimitError`, posts the readable prefix with `outputLimited:true`, and the run ends with `Output limit reached (200,000 characters). Run stopped.`. Newline separators and empty console lines count toward the cap. Displayed output stays at or below the cap plus the truncation note. | Practice judge logs share one 200,000 character count across all example tests and throw `OutputLimitError` at the cap. Each line is at most 2,000 characters and each test keeps at most 200 lines. Other Practice runtimes use the same capped browser workers. |
| Offline worker | Worker load fails; status is `/ ERROR`, note says `Runtime unavailable. Run again to retry, or use the language menu to switch. Your draft is saved.`, stage badge is `ERROR`, and Run and Stop reset. The next Run loads a fresh worker. | Judge worker load fails with `The JavaScript runtime could not load. Check your connection, then run again.`; status is `Could not run. Read the error below.`, stage is `fail`, and Run and Stop reset. The next Run loads a fresh worker. |
| Timeout | After 10 s status is `/ TIMEOUT`, stage `ERROR`, the worker is reset, and the note tells the learner to press Run for a fresh session. Error text is `Execution timed out after 10 seconds.`. | Judge worker timeout at 8 s produces `Stopped after 8 seconds. Check for an infinite loop.`, stage `fail`, and re-enables Run. |
| Retry | A normal Run after Stop, output cap, offline failure or timeout ends `/ READY` with the new output. | A normal Run after Stop, offline failure or timeout passes all examples, clears the kept-result banner, and settles stage `pass`. |

The Playground core command `stop` uses the same guarded `stopActiveRun` path as
the Stop button. It does nothing when no run or preview is active. A failed
runtime startup settles the run journal as `error` before worker cleanup clears
owners and journals.

Ruby uses `CodefieldBoundedIO < StringIO`, so `puts` and `<<` raise
`CodefieldOutputLimitError` as soon as a write would pass the cap. Python raises
a JavaScript limit error inside the stdout/stderr writer; Pyodide surfaces it as
a Python `OSError`, and the worker maps the limited flag back to the clean
`OutputLimitError` message. JavaScript throws `OutputLimitError` from
`console.log` and counts each newline between lines.

## Files

| File | Change |
| --- | --- |
| `app/resource-bound.js` | New pure module: `RUN_LIMITS`, output/timeout/stopped messages and banner text. `outputLimitMessage` is used by the Practice judge cap. |
| `app/run-stage.js` | Added `stopped` label and `stopped(text)` stage method. |
| `app/run-stage-adapters.js` | Compact runner supports `STOPPED` and `stopped(text)`. |
| `app/app.js` | Adds `#stop-run`, stops workers and previews through one guarded `stopActiveRun` used by the button and the core `stop` command, uses shared limits, and handles worker startup failures through `failRuntimeStartup`, including queued runs. Failure paths settle the journal as `error` before cleanup. |
| `app/practice.js` | Adds `#stop-run`, module-owned `practiceRunBusy` state in `setPracticeRunBusy`, `stopPracticeRun`, aborts/cancels in-flight work on edit, language, problem, variant and clear, passes `{signal}` to non-JS runs, and passes `boundedLogs:true` to judge and trace workers. |
| `app/judge.js` | Adds `cancel(reason)`, resets the worker on timeout or error, enforces the shared 200,000 character log cap across bounded judge runs, and uses the shared Practice timeout message. |
| `app/javascript-worker.js` | Stops at the cap with `OutputLimitError`, counts newline separators (including empty console lines), and bounds formatted values. |
| `app/python-worker.js` | Stops at the cap in stdout/stderr writers, bounds joined output, and maps the Pyodide I/O error to `OutputLimitError`. |
| `app/ruby-worker.js` | Adds `CodefieldOutputLimitError` and `CodefieldBoundedIO` for stdout/stderr. |
| `app/compact-runner.css`, `app/modern.css`, `app/board-ui.css` | Stop button, `stopped` stage and compact runner state styles. |
| `tests/resource-bound.test.js` | 4 pure tests for limits, messages and banners. |
| `tools/resource-bound-check.mjs` | Headless browser check for both surfaces; evidence file `.cache/qa/resource-bounds.json`. |

## How to run

```bash
npm run build
node --test tests/resource-bound.test.js
node tools/resource-bound-check.mjs
```

The browser check needs the app at `http://127.0.0.1:8765`. It disables the
service worker in the test profile, uses CDP network emulation for the offline
worker case, and writes `.cache/qa/resource-bounds.json`.

## Evidence

Checked on 17 December 2026 with headless Edge at 1360 × 920 and a fresh profile.

| Check | Result |
| --- | --- |
| `tests/resource-bound.test.js` | 4 / 4 passed |
| Focused unit run (`resource-bound`, `run-stability`, `run-pipeline`, `judge`) | 39 / 39 passed |
| `tools/resource-bound-check.mjs` | 27 / 27 passed, 0 console errors |
| Playground loop Stop | `/ STOPPED`, stage `STOPPED`, note `Run stopped. Press Run to try again.`, one announcement `Run stopped.`, pending journal 0 |
| Playground loop retry | `/ READY` with `RETRY-OK` |
| Playground core `stop` command during a loop | `{ok:true}`, `/ STOPPED`, stage `STOPPED`, Stop hidden, Run enabled, one `Run stopped.` announcement |
| Playground huge JS output | `/ ERROR`, stage `ERROR`, output entry 200,256 characters (200,000 prefix + truncation note), limit message shown |
| Playground huge JS retry | `/ READY` with `AFTER-LIMIT-OK` |
| Playground blank console lines (`console.log("")`) | `/ ERROR`, stage `ERROR`, entry 200,934 characters, limit message shown |
| Playground huge Ruby output | `/ ERROR`, stage `ERROR`, output 200,275 characters, limit message shown |
| Playground huge Python output | `/ ERROR`, stage `ERROR`, output 200,129 characters, limit message shown |
| Playground offline worker | `/ ERROR`, stage `ERROR`, note `Runtime unavailable. Run again to retry, or use the language menu to switch. Your draft is saved.`, Stop hidden, Run enabled |
| Playground offline retry | `/ READY` with `OFFLINE-RETRY-OK` |
| Playground timeout | `/ TIMEOUT`, stage `ERROR`, note `Execution timed out after 10 seconds. The runtime was reset; press Run to start a fresh session.` |
| Playground timeout retry | `/ READY` with `TIMEOUT-RETRY-OK` |
| Practice offline worker | status `Could not run. Read the error below.`, stage `fail`, message `The JavaScript runtime could not load. Check your connection, then run again.` |
| Practice offline retry | `pass`, 5 of 5 examples passed |
| Practice loop Stop | banner `STOPPED · PREVIOUS RESULT KEPT`, stale `true`, stage state `stopped`, footer `Run stopped.`, status and badge `STOPPED`, Run label restored, Stop hidden, journal `cancelled` / `applied:false`, pending 0, one announcement `Run stopped.` |
| Practice loop retry | `pass`, banner cleared, stale cleared |
| Practice huge JS logs | stage `fail`, status `0/5 pass`, result text 200,397 characters, `Output limit reached (200,000 characters). Run stopped.` shown, Run re-enabled |
| Practice huge JS retry | `pass` |
| Practice timeout | status `Could not run. Read the error below.`, stage `fail`, footer `Run failed. Stopped after 8 seconds. Check for an infinite loop.`, pending 0 |
| Practice timeout retry | `pass` |
| `tools/run-ownership-check.mjs` | 100 rounds, 100 applied, 0 failures; Playground and Practice edit cases; 0 console errors |
| `tools/run-race-check.mjs` | 9 / 9 guarded, 0 races, 0 incomplete, 0 console errors |
| `tools/run-stability-check.mjs` | 27 / 27 passed, 0 console errors |
| `tools/practice-rail-check.mjs` | 28 / 28 passed |

## Limits and gaps

- The offline case uses CDP network emulation with the service worker disabled
  in the test profile. It proves the worker-load failure path, not a physical
  network adapter being unplugged.
- Screen-reader speech was not heard. The check observes live-region mutations.
- Playground compiled languages use remote compiler abort timers rather than a
  browser worker; their Stop path was not part of the browser check.
- The check runs on one headless browser and viewport. Cross-browser and phone
  matrix coverage belongs to RUN07 and QA03.
