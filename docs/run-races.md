# Manual and auto-run races (RUN01)

Card: **RUN01 — Reproduce manual and auto-run races.** Log run ID, revision and final output for a double click, a slow run, a rapid edit and a language change on both surfaces.

Status: reproduced on Playground and Practice. After RUN02, no case shows a stale apply, a duplicate, a late result or a pending entry. Case 3 used to be the one flag; the owner module now drops that result. The journal records every run, so a later check can compare against the same ids.

## Environment

| Item | Value |
| --- | --- |
| Date | 14 December 2026 |
| App | `http://127.0.0.1:8765/app/` and `/app/problems-v2.html?slug=two-sum&mode=problem` |
| Browser | Microsoft Edge, headless new mode, fresh temporary profile |
| Viewport | 1280 × 900 |
| Node | v26.13.0 |
| Build | `node tools/build-routes.js` before the check |

The machine has no Chrome binary. The check uses the Edge path found by `tools/lib/browser-session.mjs`.

## What was added

| File | Purpose |
| --- | --- |
| `app/run-journal.js` | Pure journal: `begin`, `settle`, `apply`, `release`, `snapshot`, capped at 200 runs. No DOM, timers or network. |
| `app/app.js` | Records a Playground run on `emitRunState('start')` and settles on `settle`/`error`. Cancels a record when `stop()` or `stopLivePreview()` aborts a run. |
| `app/practice.js` | Records each manual `runTests` at the run token, settles where results or output reach the pane, and releases a superseded, skipped or errored run so it cannot stay pending. Records the auto (Live trace) run at `queueTrace`. |
| `app/run-owner.js` | Added by RUN02. One owner per surface: a manual run cancels pending auto work, a newer run supersedes an older one, and a revision guard rejects a result for an old source. |
| `tools/run-race-check.mjs` | Drives the nine cases in a real browser and writes `.cache/qa/run-races.json`. |
| `tests/run-journal.test.js` | 10 deterministic tests for the ids, output cap and each violation flag. |

The journal is read-only for checks and needs the debug switch: add `?debug=run` to the page URL. Then `window.__codefieldRuns()` returns a snapshot and `window.__codefieldRunsReset()` clears it. Without the switch the page exposes nothing. Normal use sends nothing and shows no UI.

Run ids: `playground-m1`, `playground-a1`, `practice-m1`. `m` is manual, `a` is auto, and the number counts per surface and trigger, so the first manual run on a page is always `-m1`. Revisions are FNV-1a hashes of the editor text (`rev-001f9eaa`).

Flags in a snapshot:

- `stale-apply` — a result reached the screen while the editor held a different revision.
- `duplicate-apply` — one run settled twice with an applied result.
- `late-apply` — an older run applied after a newer run of the same surface.
- `auto-not-cancelled` — an auto result applied after a manual run had started.

## How to run

```bash
node tools/build-routes.js
node tools/run-race-check.mjs
node --test tests/run-journal.test.js
```

The check opens each page with `?debug=run`. It prints the detected races and writes `.cache/qa/run-races.json`. The runs before the audit fix found the same single stale apply but also left two Practice runs pending; this evidence comes from the fixed build, where every run ends. It exits 0 when no case is left pending, whatever race it finds. A case whose journal entry is still pending is reported as incomplete and sets exit code 1, so a dropped run cannot hide.

## Results

Both surfaces. Nine cases, nine completed, no console errors.

| # | Case | Journal | Result |
| --- | --- | --- | --- |
| 1 | Playground, double click Run | `playground-m1` manual, settle, `rev-001f9eaa` → `rev-001f9eaa` | One run. The button was disabled after the first click, so the second click did nothing. |
| 2 | Playground, slow run (25,000,000 Ruby iterations) | `playground-m1` manual, settle, same revision | One run, busy at 400 ms, about 1.9 s wall time. |
| 3 | Playground, rapid edit during the run | `playground-m1` manual, `superseded`, not applied | The run finished against `rev-001f9eaa` while the editor held `rev-80bac995`. The new result was dropped from the value history and the output status shows `STALE`. The old text stays behind the **View submitted code** control, so a reader can still tell which source it came from. |
| 4 | Playground, language change during the run | `playground-m1` manual, cancelled, not applied | The run stopped and the old result never appeared. |
| 5 | Playground, manual Run during auto-run | `playground-a1` auto cancelled; `playground-m2` manual settled | The manual Run stopped the preview. The auto result did not apply. |
| 6 | Practice, double click Run examples | `practice-m1` manual, settled, same revision | One run. The button was disabled after the first click. |
| 7 | Practice, slow run (heavy JavaScript loop) | `practice-m1` manual, settled, same revision | One run, busy at 300 ms, about 1.8 s wall time. |
| 8 | Practice, rapid edit during the run | `practice-m1` manual, `superseded`, not applied | The edit bumped `state.runToken`. The late result was dropped, the journal released the run, and the pane kept "Checking 5 examples…" until the next run. |
| 9 | Practice, language change during the run | `practice-m1` manual, `superseded`, not applied | The language switch incremented the token and cancelled the trace. The journal released the run. |

Counts: 0 flagged cases, 9 guarded cases, 0 incomplete cases, 0 duplicate applies, 0 late applies, 0 auto results after a manual start.

## The former flag, now guarded

Case 3 used to be the one journal violation:

```
id: playground-m1
surface: playground
trigger: manual
startedRevision: rev-001f9eaa   (total = 0 / 25_000_000.times … / puts total)
revisionAtDrop: rev-80bac995  (puts 2)
status: superseded
applied: false
```

Repro:

1. Open `/app/` in a fresh profile. Keep auto-run off.
2. Put the slow Ruby loop in the editor and press **Run code**.
3. After about 0.9 s, replace the editor text with `puts 2`.
4. Wait for `/ READY`.

Observed after RUN02: the output status reads `STALE`, the value history does not gain the old run, and the journal records the run as `superseded` with `applied: false`. The old text stays visible behind **View submitted code**, so it is a labelled past result, not a silent answer for the new source. Before RUN02 the journal marked it applied, which was the flag.

## Guards seen in the code

- Playground disables `#run` and sets `aria-busy` for the whole manual run, so a double click cannot start two runs.
- `app/run-owner.js` gives each surface one owner. A manual `begin` cancels the pending auto id, and `shouldApply` returns false for an older id or an older source revision.
- `runGuard` rejects a result whose id is not the active run.
- `stop()` and `stopLivePreview()` abort the worker or controller and release the journal record as cancelled.
- Practice increments `state.runToken` on edit, language change and problem change, then drops a result whose token or source no longer matches and releases its journal entry as `superseded`. The early Live trace exits release as `skipped`.
- Practice disables `#test-run` for the whole judge run.

## Limits and gaps

- The check uses DOM clicks and a programmatic textarea write. It does not use a real pointer, key repeat or IME input.
- The slow-run window is about 1.5 to 4 s. A machine under load can change it; the journal still records the order.
- Practice auto-run is the Live trace panel. The journal records its start, but this pass did not drive a manual Run during a live trace. Case 5 covers auto versus manual on Playground only. The release paths for a Live trace that is skipped or superseded are covered by the journal tests, not by a browser case.
- No network throttling, no mobile device and no Android 14 pass. The card does not require these, but RUN07 and the device matrix do.
- The result was checked twice in one session. A long soak belongs to RUN07.

## After RUN02

RUN02 replaced the ad hoc guards with `app/run-owner.js` and dropped the stale result. The model, the 100 reordered completions and the browser evidence are in [run-ownership.md](run-ownership.md). The next cards are FS07 (resolve divergent edits in the UI) and PA05 (assert intermediate visual state); both can now read the same ids and revisions.
