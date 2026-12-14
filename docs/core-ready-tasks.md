# Core readiness task board

**Status:** evidence checked · 14 December 2026  
**Scope:** the shared editor, Playground, Learn, LeetCode practice, and the voice drop-in surface  
**Goal:** a learner can use the core for hours without a dead end, a hidden result, a broken link, or a lost draft. The editor and Playground are ready for a drop-in voice client.

> The five P0 IDs are unchanged. Every file and line below was checked against the current tree on 14 December 2026. Cards that shipped or did not serve a core loop were removed from the backlog; section 7 records them.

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
- [ ] Voice: the Playground ready promise and run work. The separate voice page does not emit run lifecycle events yet (CORE-14).
- [x] Play: the draft survives reload and New session keeps the old code in versions.
- [x] Practice: a standalone pass offers a next problem. Custom problems are visible in the Practice list.
- [x] Voice: `run code` starts one run, the ready promise resolves, and run events fire.
- [x] The three entry pages have no broken same-origin links, console errors, or failed local requests.
- [x] `npm run check:core` passes.
- [ ] Explore shows value history and method peek at 1440 and 1024. Both are still set to `display: none` in the Playground layout.

---

## 2. Current picture

Last verified: 14 December 2026. This is a code and browser inspection, not a release run.

| Loop | Works now | Remaining core gap | Tasks |
| --- | --- | --- | --- |
| Learn | 16 tracks, 253 lessons, 236 content-pack lessons. Runnable checkpoints have starters and solutions. Reading checkpoints mark done before a run. The main meter is path-local. | None for the core loop. | — |
| Play | Explore/Write mounts immediately after the editor. Atlas opens. Draft restore, per-language drafts, New session, versions, and save failure states work. Auto-run uses one instrumented execution. | Value history and method peek are hidden in Explore at 1440 and 1024. | CORE-01 |
| LeetCode | Catalog search and import, published-example judge, next-step card, custom problems in Practice, degraded-catalog retry, and Learn-to-Practice language handoff. | None for the core loop. | — |
| Voice | On the Playground, `run code` works, a second immediate run is rejected, the ready promise resolves, and manual/auto runs emit start and settle events. Replace and select are in the command surface. | The separate voice page and Learn/Practice do not emit the run lifecycle yet. | CORE-14 |
| Quality | `check:core` passes 171 of 171 checks, including the three-page link crawl. `npm test` passes 1101 tests with 4 skipped. | The full audit still has 13 older layout failures outside these five cards. | — |

### The five P0 blockers

These are the shortest path to “the core is not broken”:

1. **CORE-01** — Restore Explore/Write and the Atlas launch, and mount insights with the editor. **Partial:** controls, Atlas, code map, current value, method rail, and insights work. Value history and method peek are hidden.
2. **CORE-02** — Repair voice `run code` and add a core-ready handshake. **Done.**
3. **CORE-03** — Restore the last draft on reload; add an explicit New session. **Done.**
4. **CORE-04** — Stop offering Learning checkpoints that have no starter or solution. **Done.**
5. **CORE-05** — Let reading-only lessons complete without a no-op run. **Done.**

---

## 3. Task map

Priority: **P0** blocks a core loop. The five P0 IDs remain; one P1 voice follow-up is open.

| ID | Task | Priority | Size | Lane | Status |
| --- | --- | --- | --- | --- | --- |
| CORE-01 | Mount Explore/Write + Atlas launch; show insights at once | P0 | M | A | Partial |
| CORE-02 | Fix voice `run code`; add `codefield:core-ready` | P0 | S | B | Done |
| CORE-03 | Restore the last draft on reload; add New session | P0 | M | A | Done |
| CORE-04 | Learn checkpoint language integrity | P0 | S | C | Done |
| CORE-05 | Complete self-check lessons without a run | P0 | S | C | Done |
| CORE-14 | Emit the voice run and selection lifecycle on the voice page and the two learning surfaces | P1 | S | B | Open |

---

## 4. P0 task cards

### CORE-01 · Mount Explore/Write and the Atlas launch; show insights at once

**Priority:** P0 · **Size:** M · **Lane:** A · **Status:** PARTIAL

**Why:** The unified shell lost its view switch and Atlas launch on a fresh load. The insights panel also stayed blank until the learner clicked or typed. Those controls now mount immediately after the editor. Two earlier analysis surfaces remain suppressed by the Playground layout.

**Current evidence:**
- `app/workspace-editor.js:575-660` builds the view control and Atlas launch after the insights module exists.
- `app/workspace-editor.js:474` mounts the optional modules immediately after the editor. `mountViewControls()` runs after those modules resolve. The pointer/key/focus/scroll listeners only retry a failed import or a host that is not attached yet.
- `app/workspace-editor.js:593` finds the toolbar through `host.closest('.editor-panel')`.
- `app/workspace-editor.js:628` lists the Write-hidden surfaces: code map, insights, method rail, and live preview. `app/workspace-editor.js:642` opens the Run output tab in Write.
- `app/app.js:195-199` moves the mounted insights panel into the editor area.
- `app/signature.css:1788` opens the desktop Explore grid. `app/workspace-frame.css:149-155` hides the switch below 1100 px, then shows it again from 760 to 1099 px.
- `app/workspace-frame.css:72` hides `.method-peek` and `.value-history-panel` in the preview layout. `app/playground-cockpit.css:841` hides the value history again on the 760–1199 px layout. A 14 December probe at 1440 and 1024 measured both at `display: none`.

**What shipped:**
1. `mountViewControls()` runs after `mountOptional()` resolves, when `insights?.element` exists.
2. The toolbar is found with `host.closest('.editor-panel')?.querySelector('.editor-tools')`.
3. The Playground mounts optional modules immediately after the editor, not only on intent.
4. Explore is the resting state. Write is session-only and is not persisted.
5. Write keeps the run output visible.

**Acceptance:**
- [x] 1440×900 Playground on first paint: both buttons are visible, Explore is pressed, and the code map, current value, method rail, and Code Insights are visible without input.
- [x] Write hides those surfaces and expands the editor. Explore restores them. Write keeps the output visible.
- [x] The Atlas launch opens the Atlas. The rail Atlas tab still works.
- [x] No console errors in the core gate.
- [x] At 1024 px, the switch is visible and working. At 390 px, it is hidden by design and the editor keeps current value.
- [ ] Value history and method peek are visible at 1440 and 1024. Both are still `display: none`.

**Remaining work:** Either show `.value-history-panel` and `.method-peek` in Explore at 1440 and 1024, or change the card acceptance to say those two surfaces are intentionally absent. Do not mark the card done while the acceptance says they are visible.

**Check:** `npm run check:core -- http://127.0.0.1:8766` covers the switch, insights, code map, current value, method rail, Atlas, Write output, and reload. A viewport probe at 1440 and 1024 checks the two hidden surfaces.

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

**Priority:** P1 · **Size:** S · **Lane:** B · **Status:** OPEN

**Why:** The v1 surface is wired on the Playground. An external voice client on the separate voice page can wait for the core, read a snapshot, insert text, and click Run, but it cannot observe when the run starts or settles. Learn and Practice have the same gap.

**Current evidence:**
- `app/app.js:1394-1401` is the only source that dispatches `codefield:run-state` and `codefield:run-complete`.
- `app/app.js:305` is the only source that dispatches `codefield:selection-change`.
- `app/voice.html:12` loads the voice bundle (`voice.js`) without `app.js`. A source search found no run or selection emitter in `app/voice.js`, `app/learn.js`, or `app/practice.js`.
- `app/core-commands.js:129-145` dispatches `codefield:command-complete`, but the command does not start a page-level run lifecycle.

**Acceptance:**
- [ ] On `app/voice.html`, `await window.codefieldCoreReady` resolves, Run starts one run, and the page emits one start and one settle event.
- [ ] The same lifecycle fires on a Learn checkpoint and a Practice example run.
- [ ] `codefield:run-complete` carries the result and does not fire for stale code.
- [ ] No command steals focus.

**Check:** Extend `tests/voice-core-browser.check.mjs` to the voice page and add Learn/Practice browser cases.

---

## 6. Voice drop-in contract

The v1 surface is implemented on the Playground. The same names are kept here for the voice client. The lifecycle rows are the CORE-14 gap on the voice page.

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

**Source:** `app/core-commands.js:129-170` owns dispatch and readiness. `app/app.js:1394-1401` emits the run events on the Playground. `app/app.js:305` emits selection changes there. `app/core-foundation.js:29` publishes the core.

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
| CORE-06 | Shipped | `app/signature.css:2520-2526` shows the status on phones; the gate checks it at 1440. | The status is no longer hidden below 1100 px. |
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

## 8. Verification

Last run: 14 December 2026 on `http://127.0.0.1:8766`.

| Check | Result |
| --- | --- |
| `npm run build` | Pass. 28 route entries built; UI history rebundled. |
| `npm test` | 1105 tests: 1101 passed, 0 failed, 4 skipped. The book-code-lab browser check passed. |
| `npm run check:core -- http://127.0.0.1:8766` | 171 of 171 checks passed. |
| `node --test tests/voice-core.test.js` | 5 of 5 passed. |
| Content scan | 236 checkpoints; 226 runnable; 0 empty starters; 0 empty solutions. |
| Viewport probe | 1440 and 1024: switch visible, Explore pressed, code map/current value/method rail/insights visible. Value history and method peek: `display: none`. |
| `check:core:full` | 13 older layout checks still fail outside these five cards. |

---

*This board records the current core state. Do not mark CORE-01 done while value history and method peek remain hidden.*
