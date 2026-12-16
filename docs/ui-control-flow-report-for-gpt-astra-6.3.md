# UI / Control-Flow Audit Report for GPT Astra 6.3

Date: 2026-12-16
App under test: local Codefield app at `http://127.0.0.1:8765`
Tree: current uncommitted working tree (left untouched)
Browser: headless Microsoft Edge, fresh temporary profiles, cache disabled
Viewports: desktop 1440×900 and phone 390×844; extra width sweeps listed below

This was a read-only audit. No app HTML, JS, CSS, tests, or generated assets were changed. New files are this report and helpers/logs/screenshots under `.cache/ui-audit/`.

---

## 1. Executive summary

- All **42 HTML routes** were loaded at desktop and phone widths (84 runs): 42/42 complete, 0 exceptions, 0 console errors, 0 failed requests, 0 bad HTTP responses, 0 horizontal page overflow. `index.html` is the progressive-hydration page (`html[data-cf-hydrated]`); the other 41 routes have no hydration flag and run their regular route scripts. Section 5 marks where the interactive control sweep was partial or aborted.
- A separate control sweep clicked summaries, tabs/toggles, selects, dialogs and safe buttons on all 42 routes at both widths (84 runs): **0 uncaught JS errors**. Raw heuristic flags (active tabs, re-rendered selects, empty/disabled buttons) were noisy and are listed as review notes, not all as defects.
- **Verified live UI/control-flow defects** are concentrated in three places:
  1. **Playground cold-load progressive hydration**: first tap is lost on AI coach and rail tabs; the More menu opens empty/closes during hydration; a saved collapsed rail renders open before hydration; and typing during hydration preserves text but leaves Method explorer and preview stale until the next keystroke. Value lens and method completion are likely affected by the same event loss (inferred from the timed-out checks, not captured directly in `early-typing.json`).
  2. **Practice results tabs CSS cascade**: six result tabs render as **3×2** at 1440 px and **2×3** at 390 px instead of six equal tabs in one row.
  3. **Core-workflow layout regressions**: help-offer pill overlaps output; local Rust-style failure guidance is absent; tutor at 800 px overlaps/overflows and never becomes a bottom sheet; Practice breakpoints at 430/700/900/1000 px fail tabs, single-scroll, toggle and fresh-load-statement checks.
- **Practice text search (UX risk, not a confirmed defect)**: it blanks the cached catalogue with “Searching… LeetCode answers may take a second.” while waiting on `/api/leetcode/problems`; one run was still blank after 1 s and failed 7 assertions, later runs answered in 4 ms and rendered local results by 400 ms. This is timing-dependent and needs a product decision (show cached local matches immediately vs waiting for remote).
- **Most failing browser tests are stale toward progressive hydration** (they click/assert before `html[data-cf-hydrated]` or wait for an element that now only exists after hydration). Those failures are separated from live defects in section 4. Do not “fix” tests in a way that hides the live defects H1–H12 below.
- Unit tests: **1423 pass, 1 fail, 4 skipped (1428)**. The single failure is a stale parser reading `app/index.html` for the language picker that now lives in `app/index-deferred.tpl`; the hydrated picker has all 11 languages in order.
- `core-workflow` full run: **181/191 pass, 10 fail**; `--core-only`: **177/177 pass**.
- `first-session-map`: **20/20 steps pass**. `scroll-audit` (390×844 and 1281×720): **exit 0**. `check-local-links`: **134 checked, 0 broken**. `book-code-lab-browser`: **1/1 pass**. `phone02c` **28/28**, `editor02` **41/41**; `phone02` **18/29** (stale pre-hydration measurements, see section 4).

---

## 2. Verified live defects and UX risks (for UI ownership)

Priority order: H1–H6 are high-impact verified defects (first interaction / visible layout); H7–H9 are verified core-workflow defects; H10 is a UX/product risk rather than a confirmed defect; H11–H12 are verified low-priority polish.

### H1 — Cold first tap on AI coach is lost
- Route: `/app/index.html` (Playground) and any cold load of the static shell.
- Steps: open `/app/` in a fresh profile; wait for `load` + ~190 ms (before auto-hydration at 3.5 s and before any pointer movement); single trusted mouse click on `#coach-toggle`.
- Observed: page hydrates, but `#coach` is still absent (`coachEl:false`, `coachOpenClass:false`, `coachVisible:false`, still closed after 2.2 s more wait). A **second** trusted click opens the coach panel (`coachOpenClass:true`, visible, title “Codefield Brain”, `aria-expanded:true`); close button closes it. No JS errors.
- Expected: the first tap opens the coach.
- Evidence: `.cache/ui-audit/key-flows.json` → `cold_coach_first_tap` (`.cache/ui-audit/key-shots/coach-after-second-tap.png`); also causes `free-ai-check` and `ai-run-chat-check` timeouts (JS `.click()` before hydration: `free-ai-check` clicks after its default ~900 ms settle on the second goto; `ai-run-chat-check` uses ~200 ms settle; both are before the 3.5 s auto-hydration fallback and the click is lost).
- Suspected area: `app/index.html` inline boot script (~line 24/5 area; `events=['pointerdown','keydown','touchstart','focusin','pointermove','wheel','click']`, async import + `startViewTransition`, only `data-static-run` has `pendingRun` replay); `app/unified-nav.js` moves/rebuilds header and attaches the coach listener after hydration; `app/lazy-coach.js` mounts `#coach` on demand only after hydration. The static shell has two JS-bound buttons: `#coach-toggle` in the header and `#playground-rail-tab` in the aside rail (the rail tab is not in the header).

### H2 — Cold first tap on Playground rail tab is lost
- Route: `/app/index.html`.
- Steps: fresh cold load as in H1; single trusted click on `#playground-rail-tab` (the visible “Hide menu” tab).
- Observed: `hydrated:true` after the tap, but rail stays `80px`, `aria-expanded:true`, body has no collapsed class. Second trusted click collapses it: body `playground-rail-collapsed playground-rail-calling`, rail width `1px` (collapsed), `aria-expanded:false`, label “Open menu”, storage `codefield.playground.rail.v1=1`.
- Expected: first tap toggles the rail.
- Evidence: `.cache/ui-audit/key-flows.json` → `cold_rail_first_tap_and_reload`.
- Suspected area: same boot/hydration path as H1; rail tab id/handler lives in static HTML, hydrated header replaces `.rail-tab` with `#workspace-switch` / updates listeners.

### H3 — “More” menu first tap is empty or lost during hydration
- Routes: `/app/index.html` cold load at 1440 and 390.
- Steps: fresh cold load; single trusted click on `.unified-more summary`.
- Observed desktop timeline: at 40 ms `open:true` but **0 links** and pop panel is 6 px tall (static `<details><summary>More</summary><div></div></details>` is empty); by 120 ms hydration has replaced the `<details>` node (`orig:false`), menu is closed (`open:false`, 0 links) and stays closed through 1.5 s. Second click after hydration opens a populated 21-link, 510×605 menu (Books, Web Lab, Program Board, … Offline playground).
- Observed phone (390): first tap produces no open menu (`open:false`, 0 links through 1.5 s; component replaced by hydration). Second click opens a 27-link, 374×768 scrollable menu at x=8,y=60 containing workspace links plus Playground/Learn/Practice/Programs/Board/Scene Lab; links lower in the list require scrolling the menu (not clipped horizontally).
- Expected: first tap opens the populated menu.
- Evidence: `.cache/ui-audit/followups.json` → `more_menu_timeline` (`.cache/ui-audit/key-shots/more-desktop-open.png`, `more-mobile-open.png`).
- Suspected area: static `.unified-more > div` is populated by `app/unified-nav.js` at hydration (around lines 260/365); header replacement drops the `<details>` open state; boot only replays `data-static-run`.

### H4 — Collapsed rail restore: pre-hydration visual/ARIA mismatch after reload
- Route: `/app/index.html` with saved `codefield.playground.rail.v1=1`.
- Steps: collapse rail (storage saved); reload; wait 800 ms without gesture; inspect. Then trigger hydration and inspect.
- Observed cold: `hydrated:false`, body has `playground-rail-collapsed`, tab `#playground-rail-tab` says `aria-expanded="false"` / “Open menu”, but rail is still **80 px open** and `#workspace-switch` is absent (`workspaceSwitchVisible:false`). After hydration: rail `1 px`, `#workspace-switch` exists and is visible. Visual jump + wrong initial state.
- Expected: saved collapsed state renders collapsed (0/1 px) before hydration, or the tab/rail state agrees.
- Evidence: `.cache/ui-audit/key-flows.json` → `cold_rail_first_tap_and_reload` (`reloadCold` vs `reloadHydrated`, screenshots `.cache/ui-audit/key-shots/rail-reload-cold.png`, `rail-reload-hydrated.png`). Also why `playground-rail-check` fails: it looks for `#workspace-switch` when body has `playground-rail-collapsed`, but that id only exists after hydration.
- Suspected area: early inline rail-state script sets body class/aria; CSS hides `.workspace-switch` under `html:not([data-cf-hydrated])`; collapsed rail width rule only applies after hydration; `#playground-rail-tab` vs `#workspace-switch` id swap at hydration.

### H5 — Typing during hydration preserves text but leaves methods and preview stale
- Route: `/app/index.html`.
- Steps: fresh cold load before hydration; focus/select static `.code-input`; type `word = "hello"\nword.ca` immediately (via `Input.insertText`) and dispatch input (same timing as `collapse-tabs-check`, `value-lens-check`, `playground-preview-check`).
- Observed: at 1000 ms after typing, page hydrated and editor value preserved (`word = "hello"\nword.ca`) but Method explorer has **0 buttons** and Live result still says “Idle — Run code or start typing to see output.” At 4000 ms still 0 methods, `capitalize:false`, preview Idle, active element `TEXTAREA: ruby code editor`. One later keystroke (`p`) recovers: value `word.cap`, methods list `all?, any?, append_as_bytes, capitalize`, preview shows String card for `word` (`5 chars, 4 unique, 1 repeat`). Direct observation in `early-typing.json` proves preserved text + 0 methods + Idle preview; value-lens and completion staleness are inferred from the timed-out `value-lens` / `playground-preview` checks via the same hydration swap, not directly captured in `early-typing.json`.
- Expected: after hydration adopts the draft, derived state (method list, completion, live preview/value lens) is computed from the adopted text.
- Evidence: `.cache/ui-audit/early-typing.json`, `.cache/ui-audit/early-typing.log`, `.cache/ui-audit/key-shots/early-typing-4000.png`, `early-typing-recovery.png`.
- Normal hydrated behavior (control): with page hydrated before typing, `word = "hello"\nword.ca` produces `capitalize` in 155 ms, reader open, `Browse all · 170`; `word = "hello"\nword` produces `Preview · word` STRING card (probe waited for `.flow-sample[data-kind="string"]` with caption “Preview · word”); `word = "hello"\nword.c` selects completion `chars` with description and method list includes `chars`. Evidence: `.cache/ui-audit/key-flows.json` (`method_explorer_after_hydration`, `value_lens_after_hydration`), `.cache/ui-audit/early-typing.json` (`completion` block; screenshots `method-after-hydration.png`, `completion-after-hydration.png`).
- Suspected area: static footer/input listeners vs hydration swap: the static textarea’s `input` event is not replayed on the hydrated editor; route-index bundle hydrates the shell and reads draft text without running inference/completion/live-preview scheduling. Related to failures of `collapse-tabs`, `playground-preview`, `value-lens`.

### H6 — Practice result tabs grid cascade is wrong at every width
- Route: `/app/problems-v2.html?mode=problem&p=two-sum`.
- Steps: open resolved problem; inspect `.practice-result-links` computed style/button rects; click all six tabs.
- Observed 1440: `display:grid; grid-template-columns:66px 66px 66px` → **3 columns × 2 rows** (links box 206×65; buttons Atlas/Output/Values on y=286, Trace/Tests/Full on y=320; buttons 66×30). At 390: `grid-template-columns:66.8281px 66.8281px` → **2 columns × 3 rows** (140×99; 67×30 buttons). No overflow. Clicking each tab works: `aria-selected` moves and the matching pane is visible (`practice-pane-atlas`, `-output`, `-values`, `-trace`, `-tests`, `-full`).
- Expected (per inline comment and `result-tabs-check`): six tabs equal in **one row of six** at all widths.
- Evidence: `.cache/ui-audit/key-flows.json` → `practice_result_tabs_layout_and_clicks` (`.cache/ui-audit/key-shots/practice-result-tabs-1440.png`, `-390.png`); `.cache/ui-audit/checks/result-tabs.log` (5 failures, one per tested width; computed `grid / 66px 66px 66px` at 1440/1024, `70.1562px 70.1562px` at 780, `66.8281px 66.8281px` at 390, `52.4688px 52.4844px` at 320).
- Suspected area: cascade-layer conflict. `problems-v2.html:4` loads `route-problems-v2.63363AFD80.css`, which bundles `@layer field` (`field-study.css:400` repeats 2 columns for `max-width` band) and `@layer practiceFrame` (`practice-frame.css:123` repeats 3 columns; `:153` repeats 6 at ≤999; `:173`/`:191` repeats 3). `problems-v2.html:7` declares `@layer phone-polish;` **after** the route stylesheet and `:305` defines `repeat(6,minmax(0,1fr))!important` under `phone-polish`. With `!important`, earlier-declared layers (`field`, `practiceFrame`) beat later `phone-polish`, so the intended six-column rule never wins. Check ownership between `app/practice-frame.css`, `app/field-study.css`, and inline `#practice-phone-polish`.

### H7 — Failure/help UI: help offer overlaps output; local Rust-style guidance missing
- Route/flow: Playground error flow measured by `tools/core-workflow.js`.
- Observed check 1 “the help offer is a visible pill that leaves the result untouched”: `found:true, insideResult:false, afterPanel:true, belowResult:false, outputH:604, tall:94, panelH:763, inViewport:true, overlapsOutput:true`, card title “✦ Walk through this error?”; test expected `overlapsOutput:false` and panel height unchanged.
- Observed check 2 “a failure gets a local Rust-style frame and a hint before AI”: `found:false, cards:0` (no `.next-move .debug-ladder`; code/frame/help/ask/hint/habit all absent because block missing).
- Expected: help offer sits below output without overlap; a failed run shows local Rust-style frame/hint ladder before AI is offered.
- Evidence: `.cache/ui-audit/core-workflow-full.log` failed array; check definitions `tools/core-workflow.js:640–695`. The adjacent checks “a failed run does not pop help immediately”, “typing cancels the pending help offer”, and “the help offer can be dismissed” passed.
- Suspected area: brain-nudge/help offer placement CSS and `.next-move` / `.debug-ladder` rendering from the failure pipeline. Check selectors in `tools/core-workflow.js` lines 648–695.

### H8 — Tutor overlaps editor at 800 px and never becomes a bottom sheet
- Route/flow: Playground coach open, viewport sweep in core-workflow.
- Observed at 800×900: `inside:true, overlap:6, margin:'0px', sheet:false, overflow:true, headerTop:0`; fails both “at 800px the tutor fits the screen without pushing the page” (page overflow true; expected fit or sheet) and “with no free column the tutor becomes a bottom sheet” (`sheet:false`; expected `html.coach-sheet`).
- Evidence: `.cache/ui-audit/core-workflow-full.log`; check definitions `tools/core-workflow.js:770–793`.
- Suspected area: coach layout/sheet breakpoint CSS/JS (`.coach`, `html.coach-sheet`, `#coach-peek` flow).

### H9 — Practice responsive layout failures at 430/700/900/1000 px
All measured by `core-workflow` `probePractice()` after clicking tabs and forcing animations to finish (detail JSON in `.cache/ui-audit/core-workflow-full.log`):

- **430 px**: `tab:"code", tabsShown:true, split:false, editor:[231,516], rail:[162,665], railMax:"100%", railOverflow:"auto", toggleHidden:true, pageScrolls:true` — fails “practice results stay one scroll container at 430px”: rail is an auto vertical scroller on phone (test requires not auto/scroll for width <761; page also scrolls).
- **700 px**: `tab:"study", tabsShown:false, split:false, statement:[678,634], editor:null, rail:[0,0], toggleHidden:true, pageScrolls:true` — fails “practice offers Study/Code at 700px” (`tabsShown:false`; expected Study/Code tabs shown below 761). After switching to Code: `tab:"code", editor:[384,449], rail:[269,570], railOverflow:"auto"` and fails “practice results stay one scroll container at 700px”.
- **900 px**: split is active with statement `[348,633]`, editor `[289,438]`, rail `[202,540]`, `railOverflow:"auto"`, `tabsShown:false`, `pageScrolls:true`. Fails “practice results stay one scroll container at 900px” (rail height 540 > 520). Toggle check fails “practice toggle works in the split at 900px”: collapsed `statement [44,633]`, restored `statement [348,633]`, but restored editor width is **289 px**, below the test’s >300 px threshold (tab remains `study`, `tabsShown:false`).
- **1000 px fresh load**: after opening from briefing at 1000×800, `tab:"code", tabsShown:false, split:true, statement:[381,599], editor:[315,362], rail:[222,501], toggleHidden:false, pageScrolls:true`; fails “a fresh 1000px load opens on the statement” because `body.dataset.practiceTab` is `code` (not `study`) even though the split shows the statement.
- Expected: below 761 px Study/Code tabs shown and result rail not a nested phone scroller; split bands keep editor usable (>300 px at 900) and a fresh 1000 px load opens on Study/statement.
- Suspected area: `app/practice-frame.css` / `app/field-study.css` / practice breakpoint rules around 761/900/999/1050, plus initial `data-practice-tab` state on fresh problem load (`app/practice.js`). Check function `tools/core-workflow.js:1030–1100` and `:1275–1290`.

### H10 — Practice search timing dependency (UX risk / product decision, not a confirmed defect)
- Route: `/app/problems-v2.html?p=two-sum`, rail search `#problem-search`.
- Observed: live follow-up typing “two”: at 50/200 ms value is `two` but marks=0 (list still shows 4,143 cached problems); `/api/leetcode/problems?limit=60&skip=0&source=all&query=two` returns 200 at t=336 ms (4 ms response in that run); by 400 ms list has 129 matches, 60 rendered items, 60 marks, count “129 problems · cached copy”. In the failed check run (`practice-rail`), 1 s after typing the app still showed **“Searching… LeetCode answers may take a second.”** with empty list (screenshot `.cache/rail-search.png`), so 7 assertions failed (search marks/items, arrow navigation, recent chips). Screenshot also shows “4,143 problems · cached copy” and “1 filter”.
- Product question for UI owner: should the local cached catalogue filter text queries immediately (or keep cached matches visible) while a remote search resolves, rather than sitting empty on “Searching…”? Current behavior is timing-dependent; it is recorded as a UX risk, not a confirmed defect.
- Evidence: `.cache/ui-audit/followups.json` → `practice_search_timeline` (`.cache/ui-audit/key-shots/practice-search-1000ms.png`); `.cache/ui-audit/checks/practice-rail.log` (21/28 passed; 7 failed, all cascading from empty search results); `.cache/rail-search.png`.
- Suspected area: `app/practice.js`: `clientFiltersActive()` (line ~983) checks only progress/free/sort, so `state.query` goes through `loadProblems()` server fetch (`/api/leetcode/problems`) instead of `loadCatalogProblems()`; placeholder set at line ~1080. Server/proxy latency or offline network makes this visibly slow.

### H11 — Missing `<h1>` on five routes
- Observed at desktop and mobile: `floating.html`, `index.html`, `scene-lab.html`, `scene-project.html`, `snapshot.html` have no `<h1>` (all other 37 routes do). `app/index.html` has runtime headings but none marked `<h1>` in loaded DOM.
- Evidence: `.cache/ui-audit/pages.json` (`state.noH1` true for both widths on those 5 routes); `.cache/ui-audit/page-sweep.log`.
- Suspected area: page shell/heading markup for those routes (route title elements are `<h2>`/`div` or absent).

### H12 — Small-screen / initial-state minor UI issues
- **Playground empty selects**: hydrated Playground at desktop shows two visible `<select>` controls with **0 options** in the Values panel: `aria-label="Inspect variable"` and `aria-label="Browse operations for this value"` (both `value:""`); `version-select` and `problem-select` each show 1 option (labels not captured in the sweep). Confirmed visually in the 1440 initial-load screenshot (blank dropdowns under Values). Evidence: `.cache/ui-audit/controls.json` desktop `index.html` selectIssues; `.cache/ui-audit/shots/desktop-index.png`.
- **320 px method list scrollbar**: `method-explorer-check` at 320×568 reports `{"scroll":154,"client":50}` for `#selected-methods` against check “list has no scrollbar”, i.e. list scrollHeight 154 > clientHeight 50. Other 114/120 method-explorer checks passed; only this and 5 pre-hydration old-key checks failed. Evidence: `.cache/ui-audit/checks/method-explorer.log`.

### Unverified observations (confirm manually before treating as defects)
- Control sweep flagged `.ai-activity` `<summary>Code challenge</summary>` as initially open and still open after click on hydrated Playground desktop (`before/after true`); possibly the test click was intercepted or the coach UI re-opens it. Evidence: `.cache/ui-audit/controls-digest.txt`.
- Raw control-sweep heuristics also flagged 27 of 159 tab-like clicks, 13 of 133 selects, and 70 of 247 safe-button clicks with no visible state change; almost all reviewed flags are active tabs, controls that re-render or navigate, placeholders, or visual-only handlers. Treat these as review leads, not confirmed defects.
- Page-sweep overlap/tiny/unlabeled heuristics were noisy (e.g. overlays such as “Open terminal” and inputs with real `<label>` elements); only missing `<h1>` was promoted to H11. The tiny-target and overlap counts were not individually verified.

---

## 3. What works (verified)

- **Language picker**: static shell has no `#language` (deferred template), but after hydration it has all 11 registry options in exact order (`ruby, javascript, rust, c, cpp, python, csharp, java, crystal, go, elixir`), labels included. Changing to `python` updates file name to `playground.py` and code to Python starter `word = "hello"\nprint(word.upper())`; switch back works. Evidence: `.cache/ui-audit/key-flows.json` → `language_picker_static_vs_hydrated`.
- **Normal hydrated Playground flows**: method explorer (`capitalize`, reader open, `Browse all · 170`), completion selected `chars` with description, value lens `Preview · word` string strip, run/break/retry, and share flow all work. Evidence: `.cache/ui-audit/key-flows.json`, `.cache/ui-audit/early-typing.json`, `.cache/ui-audit/followups.json` → `share_flow_after_hydration` (run ok, trace ok, Share builds `snapshot.html#…` URL in 3.5 s).
- **Share/run after hydration**: `share_flow_after_hydration` passes; this confirms `share-snapshot-check` failure is purely that the check clicks `#run` before hydration mounts it.
- **Practice result tab switching**: all six buttons switch panes and `aria-selected` correctly; only grid geometry is wrong. Evidence: H6.
- **Dialogs**: 11 dialog/sheet triggers across routes opened and closed cleanly in control sweep; no issues.
- **Native summaries**: 183 summary toggles tested, only 1 flagged (Code challenge note above).
- **Keyboard order on hydrated Playground**: first 14 Tab stops are visible and in viewport: Skip to content, workspace-switch, Codefield home, Playground, Learn, Practice, Programs, Board, Scene Lab, More, Brain/coach, Motion mode, App attributes, Hide menu. No hidden deferred field encountered. Evidence: `.cache/ui-audit/key-flows.json` → `playground_keyboard_tab_order`.
- **Scroll audits**: 7 pages at 390×844 and 7 at 1281×720 all `blocked=false`, no trapped/clipped scroll. Logs: `.cache/ui-audit/remaining-scroll-390.log`, `remaining-scroll-1281.log`; data `.cache/perf/scroll-audit.json`.
- **First-session map**: 20/20 steps pass across Playground/Practice, desktop/phone. Medians: Open app ~4.0 s desktop (3.9 s phone) for Playground, ~0.25 s Practice; Open problem ~3.8–4.0 s; Run ~0.5 s median; break/fix ~0.1–0.2 s. Evidence: `.cache/ui-audit/remaining-first-session-map.log`, `.cache/ux/first-session.json`.
- **Local links**: 134 checked, 0 broken (`.cache/ui-audit/remaining-local-links.log`).
- **Book Code Lab browser test**: 1/1 pass (`.cache/ui-audit/remaining-book-lab.log`).

---

## 4. Failing checks: live defect vs stale/flaky harness

### 4.1 Browser check batch (31 checks; 18 pass, 13 non-zero)

Run via `.cache/ui-audit/run-checks.sh` (each `timeout 150s`), summary in `.cache/ui-audit/checks-summary.log`, logs in `.cache/ui-audit/checks/<name>.log`.

**Passed (18):** `browser-smoke`, `runtime-picker`, `version-compare`, `files-batch`, `snapshot-embed`, `check-files`, `free-ai-nudge`, `motion-mode`, `folder-preview`, `run-ownership`, `run-race`, `ai-workflow`, `ai-run-demo`, `ai-run-detail`, `ai-run-view`, `ai-run-work-map`, `damaged-exports`, `book-ai`.

**Non-zero (13):**

Classification legend: **LIVE DEFECT** = reproduced product defect; **BOTH** = live defect plus stale pre-hydration test assumption; **STALE HARNESS** = test-only issue, live flow passes; **LIKELY TEST ARTIFACT** = non-product assertion/tolerance; **INCONCLUSIVE** = run did not finish or evidence insufficient; **TIMING / PRODUCT RISK** = observed behavior needing a product decision, not a confirmed defect.

| Check | Exit | What failed | Classification | Evidence / notes |
|---|---:|---|---|---|
| `collapse-tabs` | 1 | Timed out waiting for `#selected-methods button[data-method="capitalize"]` (line 220) after reload + immediate typing into static/just-hydrated editor; suite aborts before later assertions. | **LIVE DEFECT (H5)** | `.cache/ui-audit/checks/collapse-tabs.log`; H5 evidence. Normal hydrated typing passes in 155 ms. |
| `result-tabs` | 1 | 5 failures, one per width: computed grid has 3 columns at 1440/1024 (`66px 66px 66px`), 2 at 780/390, 2 at 320; expected 6 equal tabs; button widths/heights fit and no clipping. | **LIVE DEFECT (H6)** | `.cache/ui-audit/checks/result-tabs.log`; key-flow computed layout. |
| `check-workspace-layout` | 1 | `AssertionError: index drag 639.015625 to 638.3125` at line 32: drag delta 0.703125 px, apparently subpixel/tolerance assertion. | **LIKELY TEST ARTIFACT** | `.cache/ui-audit/checks/check-workspace-layout.log`. |
| `playground-preview` | 1 | Timed out waiting selected completion `chars` (line 51) after `goto` settle + typing in `workspace-browser` before hydration. | **BOTH — live H5 + stale hydration timing** | `.cache/ui-audit/checks/playground-preview.log`; completion works after hydration (`chars` selected in `.cache/ui-audit/early-typing.json`); tools/playground-preview-check.mjs:111–121. |
| `playground-rail` | 1 | `Error: tab missing` at `clickTab` after reload; test targets `#workspace-switch` because body has saved `playground-rail-collapsed`, but that id only exists after hydration. | **BOTH — stale selector + live H4** | `.cache/ui-audit/checks/playground-rail.log`; H2/H4 evidence. |
| `practice-rail` | 1 | 21/28 pass. 7 fail: search marks/items 0 after 1 s, down-arrow focus fails, recent chip/clear fails. | **TIMING / PRODUCT RISK (H10)** | Remaining assertions cascade from empty list. Live typing produced 129 local matches by 400 ms once server responded; failed run screenshot shows “Searching… LeetCode answers may take a second.” `.cache/ui-audit/checks/practice-rail.log`, `.cache/rail-search.png`; followup timeline. |
| `method-explorer` | 1 | 114/120 pass; 6 fail: 5× `seed/reload removes the old method collapse key` (`old:"seeded"` at all widths) + 1× 320 px `list has no scrollbar` (`scroll:154, client:50`). | **BOTH — stale old-key test + live H12 scrollbar** | Old key remains before hydration and is removed after hydration (`.cache/ui-audit/followups.json` → `retired_key_after_hydration`). `.cache/ui-audit/checks/method-explorer.log`; tools/method-explorer-check.mjs:233, 268. |
| `free-ai` | 1 | Timed out waiting `#coach.classList.contains('open')` after JS click before hydration (`free-ai-check` uses default ~900 ms settle on its second goto). | **BOTH — live H1 + pre-hydration test timing** | `.cache/ui-audit/checks/free-ai.log`; H1 evidence. |
| `value-lens` | 1 | Timed out waiting `.live-preview .flow-sample[data-kind=string]` caption “Preview · word” after typing post-`goto` without hydration; 8 s timeout. | **BOTH — live H5 + stale hydration timing** | `.cache/ui-audit/checks/value-lens.log`; lens works after hydration; preview stays Idle after early typing. |
| `concurrent-saves` | 124 | Killed by `timeout 150s` at `atomic 100/100`, `app 40/100`; no failure printed. | **INCONCLUSIVE — timeout** | Check needs >150 s; rerun with ≥300–400 s budget. `.cache/ui-audit/checks/concurrent-saves.log`. |
| `share-snapshot` | 1 | Timed out waiting `#editor.exploreTrace`; test clicked `#run` before hydration mounted live controls (click evaluated before app loaded; then auto-hydration mounts clean editor and wait never resolves). | **STALE HARNESS** | Live flow after hydration passes 3.5 s (`share_flow_after_hydration`). `.cache/ui-audit/checks/share-snapshot.log`; `.cache/ui-audit/followups.json`. |
| `ai-run-chat` | 1 | Timed out waiting coach open after JS click before hydration (`ai-run-chat-check` uses ~200 ms settle). | **BOTH — live H1 + pre-hydration test timing** | `.cache/ui-audit/checks/ai-run-chat.log`; H1 evidence. |
| `battle-room` | 1 | Host wait `[data-start]:disabled===false` timed out after 6 s (line 215). The log contains only this timeout; earlier guest join/match waits completed, but guest `check()` records are only in the unprinted results array, so their state is not confirmed from the log. | **INCONCLUSIVE / LIKELY TEST ARTIFACT** (hypothesis) | `app/battle-room.js:286–287` polls only `if (!document.hidden)` every 900 ms; creating the guest target makes the host tab hidden in headless, pausing host polling. Retest with two windows/devices or foreground host tab. `.cache/ui-audit/checks/battle-room.log`. |

### 4.2 Core workflow (`tools/core-workflow.js http://127.0.0.1:8765`)
- **191 checks, 181 pass, 10 fail** (full log `.cache/ui-audit/core-workflow-full.log`). `--core-only` on the same tree passed **177/177**.
- The 10 failures map to H7–H9:
  1. the help offer is a visible pill that leaves the result untouched (H7)
  2. a failure gets a local Rust-style frame and a hint before AI (H7)
  3. at 800px the tutor fits the screen without pushing the page (H8)
  4. with no free column the tutor becomes a bottom sheet (H8)
  5. practice results stay one scroll container at 430px (H9)
  6. practice offers Study/Code at 700px (H9)
  7. practice results stay one scroll container at 700px (H9)
  8. practice results stay one scroll container at 900px (H9)
  9. practice toggle works in the split at 900px (H9)
  10. a fresh 1000px load opens on the statement (H9)
- Check names/details are in the full log; definitions are at `tools/core-workflow.js:640–695`, `:770–793`, `:1030–1100`, `:1275–1290`.

### 4.3 Other tools / suites

| Tool / test | Result | Notes |
|---|---|---|
| `node --test tests/*.test.js` | 1423 pass, 1 fail, 4 skipped (1428) | Failure `tests/runtime-registry.test.js:19` “the real editor offers the 11 registry languages in order” (`0 !== 11`). `parseOffered()` (`tools/runtime-registry-check.mjs:30`) reads only `app/index.html`; `#language` now lives in `app/index-deferred.tpl`. Live hydrated picker has all 11 in order (H section 3). Stale test/parser; update parser target or feed deferred template. Log `.cache/perf/unit-all.log`. |
| `tools/critical-journey.mjs` | Exit 1, 0/1 steps | Fails immediately at `playground.open`: `TypeError: Cannot read properties of null (reading 'textContent')` for `#save-status` — `openBrowser` settles 900 ms, test waits only static `.code-input`, no hydration gesture; live `#save-status` exists after hydration. Stale harness progressive-hydration assumption. Log `.cache/ui-audit/remaining-critical-journey.log`; evidence `.cache/qa/journey/latest.json`. |
| `tools/first-session-map.mjs` | Exit 0, 20/20 | All Playground and Practice steps pass desktop 1280×800 and phone 390×844. Log `.cache/ui-audit/remaining-first-session-map.log`. |
| `tools/scroll-audit.js` 390×844 | Exit 0 | 7 pages, all `blocked=false`; log `.cache/ui-audit/remaining-scroll-390.log`. |
| `tools/scroll-audit.js` 1281×720 | Exit 0 | 7 pages, all `blocked=false`; log `.cache/ui-audit/remaining-scroll-1281.log`. |
| `tools/phone-layout-check.mjs --card=phone02` | Exit 1, 18/29 | 11 failures across 320×568, 360×800, 844×390: `Run is visible: null`, `context is one row: null`, `insights ... undefined`, and sticky Run under header failures. Cause: `openPlayground()` waits ~2.1 s total (< auto-hydration 3.5 s) and measures `#run`, `.editor-panel > .panel-bar`, `.insights-panel` that are not in the static shell. Stale harness, not evidence of live layout break; hydrated 390 page-sweep + key flows are clean. Log `.cache/ui-audit/remaining-phone02.log`. |
| `tools/phone-layout-check.mjs --card=phone02c` | Exit 0, 28/28 | Log `.cache/ui-audit/remaining-phone02c.log`. |
| `tools/phone-layout-check.mjs --card=editor02` | Exit 0, 41/41 | Log `.cache/ui-audit/remaining-editor02.log`. |
| `tools/check-local-links.js http://127.0.0.1:8765/` | Exit 0 | 134 checked, 0 broken; log `.cache/ui-audit/remaining-local-links.log`. |
| `node --test tests/book-code-lab-browser.check.mjs` | Exit 0, 1/1 | Log `.cache/ui-audit/remaining-book-lab.log`. |
| Earlier layout audit / build | Layout audit 1315/1315; perf budget 6/6; build converged | From earlier pass on the same unchanged tree, per prior audit state. |

### 4.4 Harness migration note (important for UI owner)
Many older browser scripts assume the pre-hydration DOM is the final DOM. After progressive hydration:
- Controls such as `#run`, `#save-status`, `#output-status`, `#language`, `#workspace-switch`, `#coach`, `.insights-panel`, `.editor-panel > .panel-bar` are mounted only after hydration or deferred-shell mount.
- Clicking via CDP `Input` starts hydration but the same click is often consumed before listeners exist; a second click or a short wait works. JS `.click()` on live ids can throw or do nothing pre-hydration.
- Scripts that seed localStorage then reload and assert key cleanup before hydration fail even though cleanup works after hydration (`retired_key_after_hydration`).
- Suggested harness rule: after navigation, either trigger one trusted gesture and wait for `document.documentElement.dataset.cfHydrated === '1'` (and deferred controls) before asserting/clicking, or explicitly test the cold-shell state. Do not change app code to satisfy stale pre-hydration assertions, except where the live UX bug in H1–H5 is the real issue.

---

## 5. Route coverage table (42 HTML pages, 84 runs)

Loaded via `.cache/ui-audit/page-sweep.mjs`; raw data `.cache/ui-audit/pages.json`; screenshots `.cache/ui-audit/shots/desktop-*.png` and `mobile-*.png`.
All runs: `ready=complete`, 0 load errors, 0 console errors, 0 failed/bad requests, 0 horizontal overflow, 0 duplicate ids. `index.html` uses the Playground progressive-hydration flag; the other routes run their regular route scripts. The two result columns below are load/sweep results, not full interaction coverage.

| Route under `/app/` | Load status | Desktop load result | Mobile load result |
|---|---|---|---|
| `ai-workflow.html` | complete/static-shell | ok | ok |
| `algorithm.html` | complete/static-shell | ok | ok |
| `beginner.html` | complete/static-shell | ok | ok |
| `blog.html` | complete/static-shell | ok | ok |
| `book-studio.html` | complete/static-shell | ok | ok |
| `bug-hunt.html` | complete/static-shell | ok | ok |
| `content-pack-maker.html` | complete/static-shell | ok | ok |
| `delivery-board.html` | complete/static-shell | ok | ok |
| `demo.html` | complete/static-shell | ok | ok |
| `doc-window.html` | complete/static-shell | ok | ok |
| `documentation-lab.html` | complete/static-shell | ok | ok |
| `first-problem.html` | complete/static-shell | ok | ok |
| `floating.html` | complete/static-shell | no-h1 | no-h1 |
| `index.html` | complete/hydrated | no-h1 | no-h1 |
| `iron-engine/index.html` | complete/static-shell | ok | ok |
| `language-reference.html` | complete/static-shell | ok | ok |
| `learn-v2.html` | complete/static-shell | ok | ok |
| `learn.html` | complete/static-shell | ok | ok |
| `learning-lab.html` | complete/static-shell | ok | ok |
| `learning-paths.html` | complete/static-shell | ok | ok |
| `offline.html` | complete/static-shell | ok | ok |
| `original-track.html` | complete/static-shell | ok | ok |
| `practice.html` | complete/static-shell | ok | ok |
| `problem-maker.html` | complete/static-shell | ok | ok |
| `problem-trails.html` | complete/static-shell | ok | ok |
| `problems-v2.html` | complete/static-shell | ok | ok |
| `program-board.html` | complete/static-shell | ok | ok |
| `project-map.html` | complete/static-shell | ok | ok |
| `projects.html` | complete/static-shell | ok | ok |
| `roadmap/index.html` | complete/static-shell | ok | ok |
| `ruby-trail.html` | complete/static-shell | ok | ok |
| `rustlings.html` | complete/static-shell | ok | ok |
| `scene-lab.html` | complete/static-shell | no-h1 | no-h1 |
| `scene-project.html` | complete/static-shell | no-h1 | no-h1 |
| `script-board.html` | complete/static-shell | ok | ok |
| `skill-explorer.html` | complete/static-shell | ok | ok |
| `snapshot.html` | complete/static-shell | no-h1 | no-h1 |
| `ui-history.html` | complete/static-shell | ok | ok |
| `visualization.html` | complete/static-shell | ok | ok |
| `voice-guide.html` | complete/static-shell | ok | ok |
| `voice.html` | complete/static-shell | ok | ok |
| `web-lab.html` | complete/static-shell | ok | ok |

### Interaction control sweep (all routes, both widths)
Data: `.cache/ui-audit/controls.json`, digest `.cache/ui-audit/controls-digest.txt`, log `.cache/ui-audit/control-sweep.log`.

**Per-route completion:** 32 routes completed the full control sweep at both widths. 9 routes were **partial** because an allowed click/select/tab intentionally navigated and the suite stopped: `bug-hunt.html`, `demo.html`, `documentation-lab.html`, `language-reference.html` (mobile completed), `learning-paths.html`, `original-track.html`, `problem-trails.html`, `projects.html`, `web-lab.html`. `iron-engine/index.html` was **aborted** at both widths (“Inspected target navigated or closed”) after a navigation/download-like action. See section 5 table for load results and section 4 for deep-flow check coverage.

**Coverage limitations:** headless Microsoft Edge only (no Firefox/Safari); no real touch device, screen reader, offline network emulation, or two-device/multi-window battle-room test. Control-sweep interactions are smoke-level, use JS `.click()`/event dispatch rather than trusted input, cap actions per page, and skip risky/destructive buttons by label. Deep interactive checks focus on Playground, Practice, Learn, and Book Code Lab; other routes received load sweeps, smoke interactions, link checks, and targeted checks named in section 4.

- 84 runs, **0 uncaught JS page errors**, 0 console/network errors captured.
- 183 visible `<details>/<summary>` toggles: 182 changed state; 1 flagged (`Code challenge` in `.ai-activity` stayed open; verify manually, see H12).
- 159 tab/toggle-like clicks: 27 flags, mostly active tabs already selected, body/role selector artifacts, or visual-only class changes not captured by signature; not treated as defects.
- 133 select changes: 13 flags; 2 real empty selects on Playground (H12: `aria-label="Inspect variable"`, `aria-label="Browse operations for this value"`, 0 options each); others were placeholder selects or selects that re-rendered/navigated during change; no errors.
- 11 dialog triggers: 11 opened and closed, 0 issues.
- 247 safe button clicks (denylist excluded delete/save/send/run/import/export/etc.): 70 no-visible-change flags (icons/visual-only buttons or duplicate handler behavior); 0 exceptions. Several pages stopped the suite when a button/select/tab intentionally navigated (`demo`, `bug-hunt`, `documentation-lab`, `language-reference`, `learning-paths`, `original-track`, `problem-trails`, `projects`, `web-lab`).
- `iron-engine/index.html` control suite aborted both widths with “Inspected target navigated or closed” after a button/download-like action; page-sweep loaded it clean at both widths.
- Limitations: control sweep uses JS `.click()`/value dispatch rather than trusted gestures, caps per page, and skips destructive/risky buttons by label; use it as smoke coverage, not proof of every flow. Deep flows are covered by the check suites and probes above.

---

## 6. Evidence map

All relative `.cache/...` paths in this report are under the tested repo root: `C:/Users/B1NDL/OneDrive/Documents/ChatGPT/Codepg/Codefield-Current`. The report is copied to both the tested repo `docs/` and the Freebuff workspace `docs/`; the `.cache` evidence exists under the tested repo root.

| Path | Contents |
|---|---|
| `.cache/ui-audit/page-sweep.mjs`, `pages.json`, `page-sweep.log`, `shots/` | 42-page desktop+mobile render sweep, states, missing h1, screenshots |
| `.cache/ui-audit/control-sweep.mjs`, `controls.json`, `control-sweep.log`, `controls-digest.txt` | 84-run control interaction sweep |
| `.cache/ui-audit/key-flows.mjs`, `key-flows.json`, `key-flows.log`, `key-shots/` | Cold coach/rail/More, language picker, method/value lens, practice tabs/search, keyboard order |
| `.cache/ui-audit/followups.mjs`, `followups.json`, `followups.log` | More menu timelines desktop/mobile, practice search timeline/requests, retired key after hydration, share flow after hydration. Note: `followups.json` still contains a superseded `fatal: SyntaxError` scenario (`early_typing_exact_and_completion`); use `early-typing.json` / `.cache/ui-audit/early-typing.mjs` for early-typing evidence. Likewise `key-flows.json`'s More scenario was superseded by the followup timeline. |
| `.cache/ui-audit/early-typing.mjs`, `early-typing.json`, `early-typing.log` | Exact early-typing state bug (text preserved, methods/preview stale) + normal hydrated completion |
| `.cache/ui-audit/core-workflow-full.log` | Full 191-check core workflow, 10 failures with details |
| `.cache/ui-audit/coverage-table.md` | Generated 42-route load/no-h1 table (same data as section 5) |
| `.cache/ui-audit/checks-summary.log`, `.cache/ui-audit/checks/<name>.log`, `.cache/ui-audit/run-checks.sh` | 31 existing browser checks batch, 18 pass / 13 non-zero |
| `.cache/ui-audit/remaining-summary.log`, `remaining-*.log`, `run-remaining.sh` | critical-journey, first-session-map, scroll audits, phone cards, local links, book-code-lab |
| `.cache/perf/unit-all.log` | Full unit test run (1 failure, 4 skipped) |
| `.cache/rail-search.png` | Failed practice-rail run screenshot stuck on “Searching… LeetCode answers may take a second.” |
| `.cache/ui-audit/key-shots/more-desktop-open.png`, `more-mobile-open.png`, `coach-after-second-tap.png`, `early-typing-4000.png`, `early-typing-recovery.png`, `completion-after-hydration.png`, `method-after-hydration.png`, `practice-result-tabs-1440.png`, `practice-result-tabs-390.png`, `rail-reload-cold.png`, `rail-reload-hydrated.png` | Key visual evidence |
| `.cache/ui-audit/shots/desktop-index.png`, `desktop-problems-v2.png`, `mobile-problems-v2.png`, `desktop-documentation-lab.png` | Initial Playground (empty selects visible), Practice desktop/mobile, docs lab |

---

## 7. Suggested order for GPT Astra 6.3

1. **Fix progressive-hydration first interaction (H1–H5)**. Replay/buffer first intent for `#coach-toggle` and rail tab, keep More menu open state/content during hydration (or avoid replacing the `<details>` node), render saved collapsed rail correctly before hydration, and recompute editor-derived state after adopting a typed draft.
2. **Resolve Practice result-tab grid ownership (H6)**. The cascade layers make `phone-polish` lose to `field`/`practiceFrame`; pick one owning rule set and verify 6 equal tabs at 1440/1024/780/430/390/320.
3. **Tackle the 10 core-workflow failures (H7–H9)** next: help offer placement, missing Rust-style failure ladder, tutor 800 px/bottom-sheet behavior, Practice 430/700/900/1000 layout and initial-tab state.
4. **Decide Practice search policy (H10, product decision)**: filter the cached catalogue immediately and let remote results replace/merge later, or clearly show waiting while keeping local cached matches; this also stabilizes `practice-rail` and 1 s search UX.
5. **Migrate stale test harnesses** (section 4.4) only after/alongside H1–H5 so real regressions stay caught: `runtime-registry.test.js`/`parseOffered`, `critical-journey`, `share-snapshot`, `free-ai`, `ai-run-chat`, `playground-rail`, `playground-preview`, `method-explorer` old-key assertions, `phone02` openPlayground; give `concurrent-saves` a >150 s timeout; retest `battle-room` with host tab visible; recheck `check-workspace-layout` subpixel tolerance.
6. **Low-priority cleanup (H11–H12)**: add `<h1>` to the 5 routes, hide/disable empty Playground selects until options exist, check 320 px method list height and the `Code challenge` disclosure.
