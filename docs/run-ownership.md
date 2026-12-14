# One run owner (RUN02)

Card: **RUN02 — Unify run ownership.** Manual Run cancels pending auto work, and
stale responses never replace newer output in 100 reordered runs.

Status: delivered on both surfaces. One pure module decides every apply, and a
late result from a changed source is dropped instead of painted.

## The model

`app/run-owner.js` holds one current run per surface:

| Rule | Behaviour |
| --- | --- |
| A manual run starts | Any pending auto run is cancelled with reason `manual`. |
| An auto run tries to start | It gets `null` while a manual run is pending, so it never starts. |
| A newer run starts | The older pending run is cancelled with reason `superseded`. |
| A result wants to apply | Only when its id is current, it was not cancelled, and the editor revision equals the revision it started on. |
| A run settles | It cannot apply again. |
| The editor changed | The revision check fails and the result is released as `superseded`. |

The Playground and Practice both call one owner. Practice keeps its existing
`state.runToken` as a second guard; the owner is the shared decision.

## What changed

| File | Change |
| --- | --- |
| `app/run-owner.js` | New pure module. No DOM, timers or network. A 100-entry log for evidence. |
| `app/app.js` | `emitRunState` begins and settles the owner; manual start stops the live preview; manual, compile, timeout and worker results call `runStillApplies` before they paint. A stale run shows `STALE` and a one-line note, and keeps no history entry. |
| `app/practice.js` | The journal helpers also begin, settle or cancel the owner. Auto Live trace cannot start over a manual run. |
| `tools/run-ownership-check.mjs` | 100 reordered completions plus two real browser cases. |
| `tests/run-ownership.test.js` | 9 deterministic tests, including the 100-round reorder. |

## How to run

```bash
node tools/build-routes.js
node --test tests/run-ownership.test.js
node tools/run-ownership-check.mjs
```

The browser part needs the app at `http://127.0.0.1:8765` and opens both pages
with `?debug=run`. Evidence goes to `.cache/qa/run-ownership.json`.

## The 100 reordered runs

Each round starts an auto run, then a manual run that cancels it, then a newer
manual run that supersedes the first. The three completions arrive in a seeded
random order, and the first manual run sometimes reports a newer revision. The
check requires exactly one apply per round, always the newest manual run.

Measured: **100 rounds, 100 applies, 0 failures**.

## Browser cases

| Case | Expected | Result |
| --- | --- | --- |
| Playground, edit during a slow run | The old result never reaches the pane; status shows `STALE` | passed |
| Practice, edit during a slow run | The run ends as `superseded`, not applied | passed |

## Limits and gaps

- The Playground now drops a result when the source changed. RUN01 recorded that
  case as a labelled old result; this card chose to drop it. `docs/run-races.md`
  still describes the old behaviour and must be updated by its owner.
- The browser part runs one sample per surface in headless Edge. Repeated runs
  and other browsers belong to RUN07 and QA03.
- Practice keeps `state.runToken`. Removing it is a larger refactor and is not
  needed for this acceptance.
- A manual run that starts while another manual run is still executing is still
  blocked by the existing Run button guard. The owner supports replacement, but
  the UI never asks for it.
