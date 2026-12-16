# Core readiness task board

**Status:** evidence checked · 15 December 2026  
**Scope:** the shared editor, Playground, Learn, LeetCode practice, and the voice drop-in surface  
**Goal:** a learner can use the core for hours without a dead end, a hidden result, a broken link, or a lost draft. The editor and Playground are ready for a drop-in voice client.

> The five P0 IDs are unchanged. Every file and line below was checked against the current tree on 15 December 2026. Cards that shipped or did not serve a core loop were removed from the backlog; section 7 records them.

Related: [next pass](next-pass.md) · [first-demo gate](demo-readiness.md) · [release notes](release-0.6.2-alpha.md) · [voice coding](voice-coding.md) · [Lyra handoff](lyra-integration-handoff.md)

---

## 1. What “core ready” means

“AAA style done-ish” here means the core feels finished to a tester. It does not mean every language, every LeetCode problem, or the production security model is complete.

The core is ready when all five statements are true:

1. **Learn Code.** A learner can choose a path, read a lesson, run an example, complete a checkpoint, see progress, and continue. No offered language gives an empty editor. A reading-only lesson can be completed without a fake run.
2. **Play with Code.** A learner can write code, see live values, auto-run it, open the Atlas, inspect methods, save a version, reload, and get the same draft back. Every run has a visible state and a visible result.
3. **Do LeetCode problems.** A learner can open a known problem, a new problem by number/slug/URL, or a problem they made. They can run published examples, see pass/fail per case, and move to the next problem without reopening the workspace.
4. **Voice drop-in.** An external voice client can wait for the core, read a snapshot, insert or replace text, run the current code, and observe when the run settles. No command throws because a module is missing.
5. **Quality.** No console errors, no failed same-origin requests, no horizontal scroll on the three entry pages, no stale values after a failed run, and no silent local-save failure.

### Done checklist

- [x] Learn: 16 tracks and 253 lessons load. All 226 runnable checkpoints have a starter and a solution.
- [x] Learn: reading-only lessons mark complete before any run. The mark survives reload and updates the track.
- [x] Play: Explore is the default; Write hides analysis and keeps the run output. Atlas opens.
- [x] Voice: the Playground ready promise and run work. The voice page, Learn checkpoints and Practice runs emit the run and selection lifecycle (CORE-14).
- [x] Play: the draft survives reload and New session keeps the old code in versions.
- [x] Practice: a standalone pass offers a next problem. Custom problems are visible in the Practice list.
- [x] Voice: `run code` starts one run, the ready promise resolves, and run events fire.
- [x] The three entry pages have no broken same-origin links, console errors, or failed local requests.
- [x] `npm run check:core` passes.
- [x] Explore shows value history and method peek at 1440 and 1024.

---

## 2. Current picture

Last verified: 15 December 2026. This is a code and browser inspection, not a release run.

| Loop | Works now | Remaining core gap | Tasks |
| --- | --- | --- | --- |
| Learn | 16 tracks, 253 lessons, 236 content-pack lessons. Runnable checkpoints have starters and solutions. Reading checkpoints mark done before a run. The main meter is path-local. | None for the core loop. | — |
| Play | Explore/Write mounts immediately after the editor. Atlas opens. Draft restore, per-language drafts, New session, versions, and save failure states work. Auto-run uses one instrumented execution. Explore shows value history and method peek at 1440 and 1024. | None for the core loop. | — |
| LeetCode | Catalog search and import, published-example judge, next-step card, custom problems in Practice, degraded-catalog retry, and Learn-to-Practice language handoff. | None for the core loop. | — |
| Voice | On the Playground, `run code` works, a second immediate run is rejected, the ready promise resolves, and manual/auto runs emit start and settle events. The voice page, Learn checkpoints and Practice runs emit the same lifecycle through `app/run-lifecycle.js`. Replace and select are in the command surface. | None for the core loop. | — |
| Quality | `check:core` passes 177 of 177 checks, including the three-page link crawl and the Explore panel checks at 900, 1024, 1279, 1280 and 1440. `npm run test:unit` passes 1411 tests with 4 skipped. | The full audit was not rerun in this pass; an earlier full run had 13 older layout failures outside these cards. | — |

### The five P0 blockers

These are the shortest path to “the core is not broken”:

1. **CORE-01** — Restore Explore/Write and the Atlas launch, and mount insights with the editor. **Done.** Value history and method peek are visible in Explore at 1440 and 1024.
2. **CORE-02** — Repair voice `run code` and add a core-ready handshake. **Done.**
3. **CORE-03** — Restore the last draft on reload; add an explicit New session. **Done.**
4. **CORE-04** — Stop offering Learning checkpoints that have no starter or solution. **Done.**
5. **CORE-05** — Let reading-only lessons complete without a no-op run. **Done.**

---

## 3. Task map

Priority: **P0** blocks a core loop. The five P0 IDs remain; the P1 voice follow-up is done.

| ID | Task | Priority | Size | Lane | Status |
| --- | --- | --- | --- | --- | --- |
| CORE-01 | Mount Explore/Write + Atlas launch; show insights at once | P0 | M | A | Done |
| CORE-02 | Fix voice `run code`; add `codefield:core-ready` | P0 | S | B | Done |
| CORE-03 | Restore the last draft on reload; add New session | P0 | M | A | Done |
| CORE-04 | Learn checkpoint language integrity | P0 | S | C | Done |
| CORE-05 | Complete self-check lessons without a run | P0 | S | C | Done |
| CORE-14 | Emit the voice run and selection lifecycle on the voice page and the two learning surfaces | P1 | S | B | Done |

---

## 4. P0 task cards

### CORE-01 · Mount Explore/Write and the Atlas launch; show insights at once

**Priority:** P0 · **Size:** M · **Lane:** A · **Status:** DONE

**Why:** The unified shell lost its view switch and Atlas launch on a fresh load. The insights panel also stayed blank until the learner clicked or typed. Those controls now mount immediately after the editor. Two earlier analysis surfaces remain suppressed by the Playground layout.

**Current evidence:**
- `app/workspace-editor.js:575-660` builds the view control and Atlas launch after the insights module exists.
- `app/workspace-editor.js:474` mounts the optional modules immediately after the editor. `mountViewControls()` runs after those modules resolve. The pointer/key/focus/scroll listeners only retry a failed import or a host that is not attached yet.
- `app/workspace-editor.js:593` finds the toolbar through `host.closest('.editor-panel')`.
- `app/workspace-editor.js:628` lists the Write-hidden surfaces: code map, insights, method rail, and live preview. `app/workspace-editor.js:642` opens the Run output tab in Write.
- `app/app.js:195-199` moves the mounted insights panel into the editor area.
- `app/workspace-frame.css:580-710` owns the Playground Explore grid (base >=900 px plus 900-1279 and >=1280 width variants); `app/signature.css` no longer carries Explore panel layout rules. `app/workspace-frame.css:150-157` hides the view switch below 1100 px, then the tablet block shows it again from 760 to 1099 px.
- `app/workspace-frame.css:75-78` hides `.method-peek` and `.value-history-panel` below 900 px and in Write. The frame-layer block at lines 580-710 shows both in Explore at >=900 px: from 900-1279 px the code editor spans the top row and history | peek sit side by side below it; from 1280 px the layout is history | code | peek. A closed peek (`[hidden]`) stays hidden. A 14 December probe at 1440 and 1024 had measured both at `display: none`.

**What shipped:**
1. `mountViewControls()` runs after `mountOptional()` resolves, when `insights?.element` exists.
2. The toolbar is found with `host.closest('.editor-panel')?.querySelector('.editor-tools')`.
3. The Playground mounts optional modules immediately after the editor, not only on intent.
4. Explore is the resting state. Write is session-only and is not persisted.
5. Write keeps the run output visible.
6. Explore shows the value history and method peek at 1440 and 1024. Write and phone widths hide both. The core gate measures both panels inside the editor panel at 1440 and 1024.

**Acceptance:**
- [x] 1440×900 Playground on first paint: both buttons are visible, Explore is pressed, and the code map, current value, method rail, and Code Insights are visible without input.
- [x] Write hides those surfaces and expands the editor. Explore restores them. Write keeps the output visible.
- [x] The Atlas launch opens the Atlas. The rail Atlas tab still works.
- [x] No console errors in the core gate.
- [x] At 1024 px, the switch is visible and working. At 390 px, it is hidden by design and the editor keeps current value.
- [x] Value history and method peek are visible at 1440 and 1024. The core gate measures both panels inside the editor panel with no overlap. A hidden peek (`[hidden]`), Write, and phone widths <=759 px stay hidden.

**Resolved 15 December 2026:** the remaining work is done. Explore shows `.value-history-panel` and `.method-peek` at 1440 and 1024 without page overflow; Write and phone hide both.

**Check:** `npm run check:core -- http://127.0.0.1:8765` covers the switch, insights, code map, current value, method rail, Atlas, Write output, reload, and the two Explore panel checks (`Explore shows value history and method peek at 1440` and `Explore shows value history and method peek at 1024`).

---

### CORE-02 · Repair voice `run code` and add a core-ready handshake

**Priority:** P0 · **Size:** S · **Lane:** B · **Status:** DONE

**Why:** The voice surface called an undefined `executeCoreCommand`, so its most important spoken action threw. An external client also had no reliable way to know when `window.codefieldCore` existed.

**Current evidence:**
- `app/core-commands.js:129-145` is the shared command dispatcher. It returns `{ok, error?}` and never throws for a normal unavailable action.
- `app/core-commands.js:95-115` guards every run handler with a 300 ms window. A second call returns `{ok: false, error: 'A run was just requested.'}`.
- `app/core-commands.js:152-170` creates `window.codefieldCoreReady`, sets `window.codefieldCore` first, then resolves and fires `codefield:core-ready` once.
- `app/core-foundation.js:29` publishes `{version: 1, execute, spoken}` through `markCoreReady`.
- `app/voice-core-bridge.js:10` imports the shared dispatcher. Lines 63 and 96 send the spoken run to it.
- `app/voice.html:3` creates the early ready promise before the core module loads.
- `app/unified-nav.js:35-43` still idle-loads the core, so the ready promise is the supported wait.

**Acceptance:**
- [x] `window.codefieldCore.spoken.apply('run code')` returns `{ok: true}` and clicks the visible Run action.
- [x] A second immediate call is rejected and does not start a second run.
- [x] `await window.codefieldCoreReady` resolves. The ready event fires once with version 1.
- [x] No `ReferenceError` appears in the console.
- [x] The core gate covers the run and readiness paths.

**Check:** `node --test tests/voice-core.test.js` passes 5 of 5. `npm run check:core` covers the browser path: one run start, second rejection, one ready event, no console errors.

---

### CORE-03 · Restore the last draft on reload; add New session

**Priority:** P0 · **Size:** M · **Lane:** A · **Status:** DONE

**Why:** A reload used to replace the open code with the starter and bury the old draft as a version. The workspace now opens the saved draft and names its source.

**Current evidence:**
- `app/app.js:83-103` loads the full state and the small draft key, then restores the saved language and code.
- `app/app.js:363-399` writes the draft on a 350 ms debounce, flushes it on `pagehide` and hidden visibility, and shows `Draft saved`, `Draft not saved`, or `Saved locally`.
- `app/app.js:2272` shows `Draft restored` or `Starter` on boot.
- `app/app.js:2029` is the New session handler. It captures `Before reset` when the code differs from the starter, resets the current language, and saves.
- `app/index.html:67` labels the control **New session** and gives it the reset behavior.

**Acceptance:**
- [x] Type code, wait for the local save, reload: the same code is open.
- [x] Switch language and back: each language keeps its own draft.
- [x] New session resets the current language and leaves the old code in versions.
- [x] A full local-storage failure shows `Draft not saved` or `Local save unavailable`, not a false `Saved locally`.
- [x] Typing does not write the full history and versions payload on every key.

**Check:** `npm run check:core` covers reload, source label, New session, version capture, and failed-save status at 1440.

---

### CORE-04 · Stop offering Learning checkpoints without a starter or solution

**Priority:** P0 · **Size:** S · **Lane:** C · **Status:** DONE

**Why:** A learner could switch a core lesson to Crystal or Elixir and get an empty checkpoint editor and no solution. Core lessons now keep one working language, and the checkpoint never mounts empty.

**Current evidence:**
- `app/learn.js:138-152` defines `fixedLanguageFor()`. A path track keeps its fixed language. Core and reflective lessons use JavaScript. A lesson with one authored language keeps that language.
- `app/learn.js:1587-1594` shows the locked language note instead of a live picker.
- `app/learn.js:1815` builds the checkpoint. `app/learn.js:1909-1916` returns a non-empty starter and falls back to a language-appropriate comment.
- `app/learn.js:1917-1919` resolves the solution. `app/learn.js:1952-1955` hides **Show solution** when no real solution exists.

**Data check:** 236 checkpoints. 226 are runnable. 0 runnable checkpoints have an empty starter. 0 have an empty solution.

**Acceptance:**
- [x] Every language offered for a lesson has a non-empty starter.
- [x] Run works in the selected language, or the UI says the example is read-only.
- [x] Show solution shows a real solution or is hidden.
- [x] No lesson opens an empty editor.

**Check:** `npm run check:core` checks a JavaScript core lesson and a Rust path lesson. A Node scan of the merged content packs checks starters and solutions.

---

### CORE-05 · Let reading-only lessons complete without a run

**Priority:** P0 · **Size:** S · **Lane:** C · **Status:** DONE

**Why:** The Learning to Learn checkpoints use `expect.kind: 'self'`, but the mark action used to appear only after Run & check. The learner had to run an empty program to finish a reading lesson.

**Current evidence:**
- `app/learn.js:1860-1890` creates **Mark this lesson done** before any run when `expect.kind === 'self'`.
- The click calls `markComplete`, captures the checkpoint outcome, updates the recall event, and disables the button.
- `app/learn.js:2112-2115` keeps Run & check as optional practice and shows “Reviewed by you or the coach.”

**Acceptance:**
- [x] One click marks a reading lesson complete.
- [x] Completion survives reload and appears in the track count.
- [x] The button is not shown twice after a run.
- [x] The action is reachable at 390 px.

**Check:** `npm run check:core` covers `ltl-01-loop`: mark before run, track `0/10 → 1/10`, meter update, one mark button after an optional run, reload, and 390 px.

---

## 5. P1 follow-up

### CORE-14 · Emit the run and selection lifecycle outside the Playground

**Priority:** P1 · **Size:** S · **Lane:** B · **Status:** DONE

**Why:** The v1 surface is wired on the Playground. An external voice client on the separate voice page can wait for the core, read a snapshot, insert text, and click Run, but it cannot observe when the run starts or settles. Learn and Practice have the same gap.

**Current evidence:**
- `app/app.js:1394-1401` is the only source that dispatches `codefield:run-state` and `codefield:run-complete`.
- `app/app.js:305` is the only source that dispatches `codefield:selection-change`.
- `app/voice.html:12` loads the voice bundle (`voice.js`) without `app.js`. A source search found no run or selection emitter in `app/voice.js`, `app/learn.js`, or `app/practice.js`.
- `app/core-commands.js:129-145` dispatches `codefield:command-complete`, but the command does not start a page-level run lifecycle.

**What shipped (15 December 2026):**
- New `app/run-lifecycle.js` emits `codefield:run-state`, `codefield:run-complete` and `codefield:selection-change` with the same detail shape and guards as the Playground. One start, one settle/error and one complete per run; cancelled, superseded and stale runs are silent. `ok` reports execution success (the program ran without a compile or runtime error); a wrong answer stays `settle` with `ok: true` and its verdict in `output`.
- `app/voice.js` emits the lifecycle for manual runs (including the JavaScript problem judge path, which now settles `error` if the runner throws) and auto previews, and binds selection changes on the voice editor. Compiler errors in voice output mark every failing editor line.
- `app/learn.js` emits the lifecycle for a checkpoint run and selection changes. A run whose code or lesson changes before it settles is cancelled silently instead of emitting a stale complete.
- `app/practice.js` emits the lifecycle for manual runs on both the judge and general paths, for auto live-trace runs, and for selection changes. Thrown runner runs settle `error`; stale run tokens and trace revisions suppress stale completes. Lab and Practice compiler errors mark every failing editor line.
- `tests/voice-core-browser.check.mjs` covers the Playground CORE-02 contract, the voice page (manual and auto preview lifecycles plus stale-run cancellation), a Learn checkpoint and a Practice example run, including one start + one settle + one complete and selection events.

**Acceptance:**
- [x] On `app/voice.html`, `await window.codefieldCoreReady` resolves, Run starts one run, and the page emits one start and one settle event.
- [x] The same lifecycle fires on a Learn checkpoint and a Practice example run.
- [x] `codefield:run-complete` carries the result and does not fire for stale code.
- [x] No command steals focus.

**Check:** `node --test tests/run-lifecycle.test.js tests/voice-core.test.js` passes 15 of 15. `node tests/voice-core-browser.check.mjs http://127.0.0.1:8765` covers the voice page, Learn checkpoint and Practice example run, and passes.

---

## 6. Voice drop-in contract

The v1 surface is implemented on the Playground. The same names are kept here for the voice client. All three surfaces emit the lifecycle rows through `app/run-lifecycle.js` (CORE-14).

```js
// Wait before use.
await window.codefieldCoreReady; // resolves after window.codefieldCore is set

window.codefieldCore = {
  version: 1,
  execute(command, payload),      // {ok, ...} or {ok: false, error}
  spoken: {
    schema: 1,
    providers(), register(provider), unregister(id),
    listen(providerId, options), stop(), speak(text), cancelSpeech(),
    readOutput(), plan(transcript), apply(transcript, options)
  }
};
```

### Commands

| Command | Payload | Result |
| --- | --- | --- |
| `snapshot` | — | `{language, code, selection, range}` |
| `insert` | `{text}` | Inserts at the caret through normal undo |
| `replace` | `{text, range?}` | Replaces the selection or range; large edits need confirmation |
| `select` | `{range}` or `{expression}` | Selects the range or expression |
| `find` | `{text}` | Selects the next match |
| `undo` / `redo` | — | Normal editor history |
| `focus` | — | Focuses the active editor |
| `run` | — | Clicks the visible, enabled Run action |
| `stop` | — | Clicks the visible Stop action when present |

### Events

| Event | Detail | When |
| --- | --- | --- |
| `codefield:core-ready` | `{version}` | After `window.codefieldCore` is set |
| `codefield:command-complete` | `{command, ok, error}` | After a command dispatch |
| `codefield:run-state` | `{state, language, source}` | `start`, `settle`, or `error` from manual and auto runs |
| `codefield:run-complete` | `{ok, output, value, error, durationMs, language, source}` | One settle result per run |
| `codefield:selection-change` | `{text, range, language}` | When the active selection changes |

**Source:** `app/core-commands.js:129-170` owns dispatch and readiness. `app/app.js:1394-1401` emits the run events on the Playground. `app/app.js:305` emits selection changes there. `app/run-lifecycle.js` emits the same run and selection events on the voice page, Learn checkpoints and Practice runs. `app/core-foundation.js:29` publishes the core.

**Rules:**
- A transcript is text, not code. The deterministic grammar decides the action.
- A destructive or large edit needs explicit confirmation.
- Edits use the editor’s normal insert/undo path.
- A command does not steal focus unless the learner asked for `focus`.
- A stale run must not emit `run-complete` for newer code.

---

## 7. Removed cards

The following IDs are no longer on the board. “Shipped” means the behavior is in the current tree. “Cut” means the work does not unblock a core loop.

| ID | Disposition | Evidence | Reason |
| --- | --- | --- | --- |
| CORE-06 | Shipped | `app/signature.css:625-637` shows the status on phones and tablets (max-width 979 px); the gate checks it at 1440. | The status is no longer hidden below 1100 px. |
| CORE-07 | Shipped | `app/app.js:1907-1925` records one instrumented execution and reuses its trace. | Auto-run no longer runs the program twice. |
| CORE-08 | Shipped | `app/app.js:1717-1735` clears old values when a run has no observations; gate checks clear the history and insight. | No stale values after a failed run. |
| CORE-09 | Cut | Gate: `practice lab checks an auto-run without a manual Run`. | The custom lab is outside the three core loops. |
| CORE-10 | Shipped | `app/learn.js:589-624` counts the active track, not all 253 lessons. | The main meter is path-local. |
| CORE-11 | Shipped | `app/practice.js:1839-1860`; gate: `a standalone practice pass shows a next step`. | A pass has a next action. |
| CORE-12 | Shipped | `app/practice.js:878-879,950` merges authored questions and adds the **My problems** scope. | Custom problems are discoverable. |
| CORE-13 | Shipped | `app/learn.js:1441-1446`; `app/practice.js:1599-1602`. | The lesson language and return link survive the handoff. |
| CORE-15 | Folded into CORE-01 | `app/workspace-frame.css:154-157` shows the switch from 760 to 1099 px. | The tablet controls work; the hidden surfaces are the CORE-01 gap. |
| CORE-16 | Shipped | `package.json:32`; the gate contains the three-page same-origin link crawl. | The fast core gate exists. |
| CORE-17 | Cut; partial | `app/practice.js:1529-1553` shows the banner and Retry; `app/practice.js:2037-2040` only toasts when there are no examples and leaves Run enabled. | The banner and retry work, but the card’s “no dead Check action” is not met. This edge case is outside the core loops. |
| CORE-18 | Cut | `.cache/core/soak-*.json` holds smoke runs only. | A 30-minute soak belongs to release verification, not the core build. |
| CORE-19 | Partly shipped; cut | `app/app.js:363-399` debounces the draft and flushes on page hide. | Typing no longer saves the full payload; splitting every key is not needed for the core. |
| CORE-20 | Shipped | `app/learn.html:136-148`; `app/learn.js:2278-2284`. | The path dialog has search and opens on the current lesson. |
| CORE-21 | Shipped | `app/problem-maker.js:21-22`. | Problem Maker states the JavaScript limit. |
| CORE-22 | Cut | No verified pass is recorded. | The broad keyboard, focus, and reduced-motion pass is release polish, not a core-loop blocker. |
| CORE-23 | Partly shipped; cut | Gate: `backup export/import controls are present` and `backup keeps work and excludes sign-in and API keys`. Import handler: `app/app.js:2098-2106`. The gate does not run an import round-trip. | Export is verified and import code exists; a full round-trip is not core. |
| CORE-24 | Shipped | Gate: `the Playground problem picker loads the catalog` and `closing a Playground problem restores the free-play draft`. | The picker is wired. |

---

## 8. Wave record — 15 December 2026

Parallel-delivery wave W1 (3 cards, disjoint file ownership, one integration pass):

| Card | Owns | Deliverable | Result |
| --- | --- | --- | --- |
| `explore-panels` | `app/workspace-frame.css`, `tools/core-workflow.js` | CORE-01 gap: show value history and method peek in Explore at 1440 and 1024 | Done. Both panels measured inside the editor panel at 1440 (173px / 187px wide) and 1024 (289×144 each under the code editor), no overlap, no page overflow. Write, closed peek and <=759 px stay hidden. |
| `voice-lifecycle` | `app/run-lifecycle.js`, `app/voice.js`, `app/learn.js`, `app/practice.js`, `tests/voice-core-browser.check.mjs`, `tests/run-lifecycle.test.js` | CORE-14 run and selection lifecycle outside the Playground | Done. 10 helper tests + voice core tests pass; browser check passes on voice, Learn and Practice. |
| `compiler-ui` | `app/compiler-baseline-view.js`, `app/run-output.js`, `app/compact-error.js`, `app/error-lines.js`, `src/editor.js`, `src/editor.css`, `app/app.js`, compiler/editor tests | Visible compile status + inline editor markers | Done. `Compiled · N ms` / `Cached build · 0 ms` status and multi-line `.code-error-line` markers. Integrator kept `compileMs` in `app/run-pipeline.js` normalization, moved the status text/node to one owner (`app/build-status.js`), and extended multi-line markers to voice, Learn labs and Practice. Browser probe: GCC error on lines 2 and 3 marked both lines; first C run `Compiled · 458 ms`, repeat `Cached build · 0 ms`, markers cleared on success, no console errors. |

Shared build, docs and integration were owned by the integrator. No path appeared in two card Owns rows; no card ran the build or edited `app/route-*`.

After the wave audit, the integrator also fixed the lifecycle contract gaps: Learn cancels a stale checkpoint run on code or lesson change and reports execution success (`ok`) for a wrong answer; Voice and Practice settle `error` when a judge runner throws; Voice, Learn labs and Practice mark all compiler error lines; the build-status node has one owner in `app/build-status.js`; and the browser check now covers voice auto preview and stale-run cancellation. The full unit suite was rerun after these fixes.

Polish pass (15 December 2026): the Explore rules moved into one >=900 px base block plus the 900-1279 and >=1280 width blocks in `app/workspace-frame.css`, and the now-dead Playground hide/layout rules for `.value-history-panel` and `.method-peek` were removed from `core-foundation.css`, `signature.css`, `playground-cockpit.css`, `playground-workspace.css` and `playground-phone.css`, along with the duplicate Write-mode hides in `workspace-bootstrap.css` and `trace-atlas.css`. Five profiled stylesheets dropped from 451,274 to 444,941 bytes; built CSS dropped 5,153 bytes (`route-index-full`), 3,604 bytes (`route-index` split), 87 bytes (`route-index-deferred`) and 4,160 bytes (`route-learn`). `errorLinesFor` moved to the leaf module `app/error-lines.js`; Voice, Learn, Practice and the Playground import it directly, `compact-error.js` no longer imports or re-exports it, and `markRunError` no longer loads the compact-error module. Only one built chunk contains the function; the Voice/Learn/Lab closures no longer reach the compact-error chunk group (15,624 bytes across 4 chunks, down from 16,079), and the index closure is 4,311,876 bytes (down 114). The compiler baseline view no longer removes the old status twice, and the editor marker path reuses marker nodes when the line list is unchanged and counts lines without allocating a split array. The core gate now checks Explore at 900, 1024, 1279, 1280 and 1440 px, verifies history stays visible with the peek closed, and checks that repeated identical marker lists keep the same nodes.

## 9. Verification

Last run: 15 December 2026 on `http://127.0.0.1:8765`.

| Check | Result |
| --- | --- |
| `npm run build` | Pass. 28 route entries built (320 JS files, 31 CSS files); UI history rebundled. |
| `npm run test:unit` | 1415 tests: 1411 passed, 0 failed, 4 skipped. |
| `npm run check:core -- http://127.0.0.1:8765` | 177 of 177 checks passed (`--core-only`), including Explore panel checks at 900, 1024, 1279, 1280 and 1440 px and the editor marker reuse check. |
| `node tests/voice-core-browser.check.mjs http://127.0.0.1:8765` | Passed: Playground CORE-02 contract, voice page (manual run, auto preview lifecycle, and stale-run cancellation with 1 start and 0 completes), Learn checkpoint and Practice example run each emitted one start, one settle/error and one complete; selection events observed; no console errors. |
| `node tools/layout-audit.js http://127.0.0.1:8765` | 1315 passed, 0 failed. |
| `npm run perf:budget` | Passed all 6 measures on final build `route-index.068C0FADFF.bundle.js` (five cold samples): load 467 ms median, LCP 280 ms, heap 1.2 MB, transfer 161.4 KiB, 28 requests, longest task 153 ms. |
| Ad-hoc Explore boundary probe after CSS cleanup | Passed 11 states: 390, 760 and 899 px hidden; 900, 1024, 1100, 1279, 1280, 1440 and 1920 px shown with no overlap or page overflow; closed peek hidden; Write hides and Explore restores; 1100 px JavaScript keeps the method peek visible (history is not mounted for JavaScript); no console errors. |
| `tools/playground-preview-check.mjs`, `tools/collapse-tabs-check.mjs` | Preview passed; collapse tabs 21/21. |
| `npm run check:rail`, `npm run check:playground-rail -- http://127.0.0.1:8765` | Practice rail passed; playground rail 19/19. |
| `node tools/check-files.mjs` | Passed. |
| `node tools/build-repro-check.mjs` | 40 routes, 119 files, two builds identical. |
| Compiler/status browser probes | Two GCC errors marked on lines 2 and 3; compile status shown; repeat run shows `Cached build · 0 ms`; markers clear; after the single-owner status refactor, one `.run-build-status` per history card and `Cached build · 0 ms` on repeat; no console errors. |
| `check:core:full` | Not rerun in this pass; an earlier full run had 13 older layout failures outside these cards. |

---

*This board records the current core state. CORE-01 and CORE-14 are verified done as of 15 December 2026.*
