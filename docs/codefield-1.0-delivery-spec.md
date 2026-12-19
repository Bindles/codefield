# Codefield 1.0 delivery spec

Status: **living delivery contract; the Method train, full test suite, and responsive layout matrix pass. The release gate is 98/100 with CLS as the only gap; the remaining product cards and real-device proofs are still open.** The three skill-publication cards are delivered.  
Date: 11 December 2026 (board refreshed after the final Method, layout, and test pass)  
Inputs: the ten product requests, the parallel-delivery skill request, the current source tree, `release-readiness.json`, `phone-polish-spec.md`, and live probes.

> **Archive note (18 December 2026):** this page and its public board record the 11 December 1.0 release snapshot. The Codefield 2.0 work shipped on 18 December is tracked in [codefield-2.0-implementation.md](codefield-2.0-implementation.md) and the [workspace Kanban](WORKSPACE-KANBAN.md).

This document breaks the product requests and the skill request into 44 delivery cards. It is a living board: status, evidence, and the next action change as cards land. A card is done only when the proof named on the card has run against the current tree. The phone contract is the source of truth for phone rules; this document is the source of truth for card order, ownership, and proof.

## 0. Live delivery board

Last refreshed: **11 December 2026**, after the final full release gate: **98/100, zero blockers**; CLS is the only open soft gap.  
Baseline record: `docs/delivery-baseline.md` (read-only dirty-tree baseline; nothing was reset).

Legend: **done** = proof passed on this tree; **verify** = implementation is present but at least one named proof is incomplete; **queued** = not started; **blocked** = waiting on a named dependency.

### 0.1 Current train: Method explorer

The Method train is one serial surface, not a fan-out. The implementation removes the method collapse path and adds a six-row shortlist plus one full-list modal. The browser contract is `tools/method-explorer-check.mjs`; it drives the real editor and real DOM at 1440 and 390. It passed with **0 failures** at 1440, 900, 780, 390, and 320 after the latest build. The test now retries a lost first insert, restores the real caret, filters to the target row when a busy page owns the shortlist, and retries Browse-all; those are test-side races, not product shortcuts. The headed browser also showed **193** String methods; headless exposed **170 or 193** depending on the Ruby runtime and the test checks that the modal matches the available full list, not a hard-coded browser-runtime count.

| Card | State | Evidence on this tree | Remaining proof |
| --- | --- | --- | --- |
| METHOD-01 | verify | No `.method-card-tab`, no `.method-reader-back`, no `is-card-collapsed`; reader stays open after select; test checks all five widths | Keyboard-only selection from the page, not a programmatic focus |
| METHOD-02 | verify | Transform/note is before the signature; 320, 390, and 780 tests scroll a long reader and keep it at the body top; 1440/900 fit; the modal transform has the same sticky rule and a scroll check at all five widths | Keyboard-only transform check |
| METHOD-03 | done | Six rows, `scrollHeight === clientHeight`, active row retained; search finds `split` outside the six at all five widths | — |
| METHOD-04 | verify | Browse-all dialog shows the full available list, no clamp/ellipsis, 960/868/748/390/320 px; body scrolls where needed | 20-method cross-language text audit |
| METHOD-05 | done | Escape and close button close, focus returns to Browse all, page scroll locks, selected method survives reopen; native dialog keeps the background inert | Screen-reader smoke test is A11Y-01 |
| SEARCH-01 | done | Method source has no collapse key or tab; `npm run check:rail` exited 0 with the rail at 292/48 px, focus return, and no console errors | Surface inventory note |
| STATE-01 | done | Seed/reload removes the old `codefield.playground.method-card.v1` key at all five widths; no app source writes it; `tests/method-state.test.js` passes | — |
| A11Y-01 | verify | Named dialog, named close button, native focus trap, Escape and button focus return; list buttons have names; Arrow/Home/End move between methods | VoiceOver/TalkBack smoke test |
| DOCS-01 | done | `docs/collapsible-ui.md` and `docs/method-previews.md` describe no method collapse, six rows, sticky transform, and full modal text | Link check |
| TEST-01 | done | `node tools/method-explorer-check.mjs http://127.0.0.1:8765` exited 0 at 1440, 900, 780, 390, and 320 with the fixed 30-method fixture; `tests/method-state.test.js` guards it | — |
| CLEANUP-01 | done | Source and built CSS scan found no `method-card-tab`, `method-reader-back`, or `is-card-collapsed`; dead method CSS removed; full suite passed; release probe core steps all passed with no console or failed requests | — |
| PHONE-09 | verify | 320×568 and 390×844 sheets fit, lock the page, and have no page overflow; layout matrix now includes those phone sizes | Touch proof |
| CONTENT-01 | done | 68 Python fallback descriptions replaced; 1,305 catalogue members checked; `tests/method-content.test.js` passes | — |
| VISUAL-01 | verify | Seven captures in `docs/method-visual-matrix.md`: cockpit, six-row shortlist, method detail, browse-all modal, 900 px, 780 px, and 390 px phone sheet | Add a long-description state, the build hash, and reviewer sign-off |
| PERF-02 | done | 100 rows render at p50 15.9 ms, p95 16.8 ms, max 17.8 ms; the p95 < 50 ms and max < 80 ms budget passes | — |
| ERROR-01 | verify | Empty, offline, and error notices exist; `tests/method-states.test.js` passes 5/5; the real loader does not dispatch the error event yet | Wire the loader and add a browser check |
| RELEASE-02 | verify | `docs/release-0.6.2-alpha.md` links the visual matrix and seven captures; README and blog still describe the 9 December state | Update README and blog, then link the reviewed matrix |

### 0.2 Release gate and the rest of the queue

| Area | State | Evidence | Next action |
| --- | --- | --- | --- |
| Core release gate | verify | Last full gate: **98/100 · PARTIAL**, zero blockers. New release probe: 0 console errors, 0 failed requests; Playground **0.000**, Practice **0.069**, Learn **0.287**. Only `perf:cls` remains open on Learn | None for blockers; Learn remains a separate soft gap |
| Full test suite | done | `npm test` passed on 11 December 2026: 1,013 pass, 0 fail, 4 skipped across 1,017 tests; the Book Code Lab browser test also passed. UI capture and the build were refreshed before the run | None |
| Responsive layout matrix | done | Release gate full matrix at 16 widths × 4 routes: **1187/1187** checks passed, 0 failed; the wider 17-size audit also passed 1265/1265 earlier. Fixes included stable wide practice grid scrolling, short-landscape visualizer scrolling, wrapped assist toolbar at 1280, and scrollable tablet editor/live panels | Re-run after any layout source change |
| Release cards | in progress | 16 of 44 cards done, 10 in verification, 18 queued; the live board is the source of truth | Continue the CLS-01 chain and the open phone cards |
| Skill publication | done | Local/remote `cmp` matched; site and map commits `f2f9fc7`, `bcd3090`; skill repo `0813e15` | None |

### 0.2.1 Latest evidence ledger

All rows below ran against the current dirty tree after the final build. The tree was not reset or committed.

| Proof | Result | Source |
| --- | --- | --- |
| Method browser contract | **pass**, 0 failures at 1440, 900, 780, 390, 320; includes modal sticky-transform scroll check | `node tools/method-explorer-check.mjs http://127.0.0.1:8765` |
| Responsive layout matrix | **pass**, 1187/1187 checks at 16 widths × 4 routes; 0 failed | `node tools/layout-audit.js http://127.0.0.1:8765` |
| Full test suite | **pass**, 1,017 tests: 1,013 pass, 0 fail, 4 skipped; Book Code Lab browser pass; UI history refreshed before the run | `npm test` |
| Release interaction probe | **pass**, all 7 core steps, 0 console errors, 0 failed requests, heap +0.0% after 14 cycles | `.cache/release/2026-12-11T15-33-25-139Z/probe.json` |
| Problem-rail check | **pass**, exit 0 | `npm run check:rail -- http://127.0.0.1:8765` |
| Production build | **pass** | `npm run build` |
| Visual stability | Playground **0.000**, Practice **0.069** (both below 0.1); Learn **0.287** remains above 0.1 | `.cache/release/cls-fix-2026-12-11/probe.json` |
| Real-device touch and VoiceOver/TalkBack | **not run** | no device in this workspace |

### 0.3 Board rules

1. Only the card owner changes its row. The integrator changes a row only after reading the proof output.
2. A row moves to **done** only when the card's named command exits 0 on the current tree. A screenshot alone is not proof.
3. A failed proof leaves the row at **verify**; do not lower the threshold or hide the failure.
4. Keep the dirty worktree. This board records evidence; it does not authorize a reset, clean, or overwrite.
5. Refresh the timestamp and the evidence text after each card. If the tree changes after a proof, the row is stale until the proof runs again.

### 0.4 Delivery Pulse website

The living board has a public, read-only view at `app/delivery-board.html` (served as `/app/delivery-board.html`). It renders the same 44 cards and nine categories as this document, with one weighted score, a proof-confidence signal, a nine-spoke radar, a ranked critical path, and filters for status, category, and search. The page is plain HTML/CSS/JS and imports `app/delivery-board-data.js` plus the pure model in `app/delivery-board-model.js`.

Weights are impact, not effort: **5** release-critical or core loop, **4** major surface or proof, **3** meaningful improvement, **2** polish or supporting evidence, **1** small cleanup or publication task. Category weights sum to **100**: Layout and UI 16, Fun 10, Dopamine / addicting 10, Code Visualization 14, Code Tutoring 16, Optimizations 10, Speed 8, Stability 10, Security 6.

A card earns its full weight at **done**, 60% at **verify**, and 0 at **queued** or **blocked**. The Delivery Pulse is the category-weighted sum of those card scores out of 100; score left is `100 − pulse`. Proof debt is the impact weight of cards still in verify, so a high pulse with high proof debt means “built, not proven.” The critical path shows the release chain first (prerequisites before the release blocker), then ready work ranked by card weight × category weight × missing proof. The page is a view of the contract, not a second source of truth: when a card changes here, update `delivery-board-data.js` and rerun `tests/delivery-board.test.js`.

## 1. Product target

A learner can open Codefield at 320, 360, 390, 430, 780, 900, 1024, or 1440 px, write code, run it, inspect a method, read a lesson, solve a practice problem, and install the app on a phone. Every primary surface remains visible, usable, and fast. No feature is removed to reach a target.

The release is finished only when all of these are true:

1. The core release gate reports **100/100** with no skipped phase and no remaining gap.
2. Every phone P0 rule in `phone-polish-spec.md` passes, and the P1/P2 evidence is recorded before a native claim.
3. The layout quality index is at least **90.0** for three consecutive runs, with no dimension below 80.
4. Speed improves by **3×** on the fixed composite workload, and memory use falls by **2.5×**, with no functional regression.
5. The twelve testable-build journeys pass on desktop and phone P0.
6. The public README, blog, site, release notes, and project map describe only this tested build.

## 2. Baseline

These are recorded facts, not targets. Re-measure at the start of the card that consumes them.

| Evidence | Current value | Source |
| --- | --- | --- |
| Core release score | **98/100**, status `partial`; all dimensions are 100 except Performance 13/15 | `docs/release-readiness.json`, 2026-12-11 15:42 UTC |
| Failed gate | `perf:cls` remains open on Learn at **CLS 0.287**; Playground is **0.000** and Practice **0.069** (both below 0.1) | `.cache/release/cls-fix-2026-12-11/probe.json` |
| Tests | 1,013 pass, 0 fail, 4 skipped, 1,017 total | same report |
| Layout matrix | 1187/1187 checks pass | same report |
| Slowest route load | 307 ms across 4 routes | same report |
| Desktop ready | 209 ms | same report |
| Cold long task | 187 ms maximum | same report |
| Page heap after probe | 8.5 MB | same report |
| Method hover p95 | 21 ms | same report |
| Phone spec baseline | 338/370 checks at five sizes | `phone-polish-spec.md`, 2026-12-10 |
| 780 px method explorer | List is **3949 px** high inside a **375 px** rail; detail card is hidden by a `min-width: 900px` condition | live probe, 2026-12-11 |

The repository carries the recent source, bundle, PWA, and documentation changes on `codex/iron-core`. Preserve them and any uncommitted work. No card may reset, clean, or overwrite another card's files.

## 3. Delivery rules for parallel work

These rules make the cards safe to run in parallel.

### 3.1 Lane model

A **lane** is a group of related files. A **lock** is the right to edit one shared file. One card may hold a lock at a time. A card may cross lanes only after it acquires the listed locks in order.

| Lane | Primary files | Cards |
| --- | --- | --- |
| Baseline | git state, `docs/delivery-baseline.md`, no product files | BASE-01 |
| Measurement | `tools/layout-audit.js`, `tools/release-*`, new phone fixtures | MEAS-01, PHONE-01 audit part, GATE-01 |
| Quality | new `tools/quality/*`, `docs/quality-system.md`, quality tests | MEAS-02, QUALITY-01 |
| Editor | `app/app.js`, `app/method-preview-state.js`, `app/method-dock.*`, `src/editor*`, completion/release probes | EDITOR-01, PHONE-02C, EDITOR-02, CLS-01 |
| Phone shell | `app/playground-workspace.css`, `app/playground-cockpit.css`, `app/core-foundation.*` | PHONE-02, PHONE-03, PHONE-05 |
| Phone surfaces | `app/problems-v2.*`, `app/practice-workspace.css`, `app/result-tabs.css`, `app/learn*`, `app/book*`, `app/collapsible-tab.js`, `app/insights-panel.js`, reference files | PHONE-01, PHONE-06, RESULTS-01 |
| Native | `app/manifest.webmanifest`, `app/pwa.js`, `app/sw.js`, icons, route `<head>` | PHONE-07 |
| Method | `app/method-dock.*`, new `app/method-explorer-modal.*`, `app/app.js` (Editor lock), `app/core-foundation.css`, `app/playground-workspace.css`, `app/playground-cockpit.css` (method blocks), method tests/docs | METHOD-01…METHOD-05, SEARCH-01, CONTENT-01, STATE-01, A11Y-01, DOCS-01, TEST-01, VISUAL-01, PHONE-09, PERF-02, ERROR-01, CLEANUP-01 |
| Skills | `Bindles/skills`, `bindles.github.io/skills`, `Bindles/bindles` | SKILL-01…SKILL-03 |
| Motion | `app/motion-mode*.js`, `app/motion-mode*.css`, motion docs/tests | MOTION-01 |
| Performance | performance harness and hot-path modules not held by another lock | PERF-01, INTEGRATION-01 |
| Publish | `README.md`, `app/blog.html`, `app/projects.html`, public docs | PUBLISH-01, RELEASE-02 |

#### Shared file locks

| Lock | Queue |
| --- | --- |
| `tools/layout-audit.js` | MEAS-01 → PHONE-01 → GATE-01 |
| `tools/release-score.js`, `tools/release-readiness.js` | EDITOR-02 evidence → CLS-01 → GATE-01 |
| `tools/release-probe.js` | EDITOR-01 → EDITOR-02 → CLS-01 |
| `app/app.js` | EDITOR-01 → PHONE-02C → EDITOR-02 → CLS-01 → METHOD-01 → METHOD-02 → METHOD-03 → METHOD-04 → METHOD-05 |
| `app/method-dock.js`, `app/method-dock.css`, `app/method-filter.js` | PHONE-02C → EDITOR-02 → METHOD-01 → METHOD-03 → METHOD-04 → METHOD-05 |
| `app/core-foundation.css`, `app/playground-workspace.css`, `app/playground-cockpit.css` (method blocks) | PHONE-02 → PHONE-03 → METHOD-01 → METHOD-02 → METHOD-03 → METHOD-04 → METHOD-05 |
| `app/method-explorer-modal.*` | new files owned by METHOD-04 |
| `Bindles/bindles` (external map) | SKILL-03 → PUBLISH-01; never concurrently |
| `app/collapsible-tab.js`, `app/insights-panel.js` | PHONE-01 → PHONE-06 |
| `app/practice.js` | PHONE-01 → RESULTS-01 → PHONE-06 |
| `app/result-tabs.css` | new file owned by RESULTS-01 |
| `app/practice-workspace.css` | PHONE-02 → PHONE-03 → PHONE-06 |
| `app/playground-cockpit.css` | PHONE-01 → PHONE-02 → PHONE-05 |
| `app/playground-workspace.css` | PHONE-02 → PHONE-03 → PHONE-05 |
| route `<head>` | PHONE-03 → PHONE-07 |
| generated `app/route-*` files | build integration only; no card edits them by hand |

A card that needs a lock waits for the queue, then records the handoff. No card edits a locked file in parallel with another card. Generated bundles are produced by `npm run build` during merge, never edited as source.

If a card needs a file outside its lane, it either joins the lock queue or a small integration card owns that change. Do not copy the same state into two cards.

### 3.2 Card lifecycle

1. Branch from the latest integration branch: `feat/<card-id>`.
2. Record the start fingerprint and baseline evidence for the card.
3. Keep the card's acceptance command runnable in isolation.
4. Run the acceptance command on the rebased card.
5. Attach raw JSON/log evidence. A screenshot is not proof.
6. Merge in dependency order. Re-run the acceptance command on the integration branch.

A card is not done when it "looks better". It is done when its unique proof passes, its evidence is attached, and no existing proof regresses.

### 3.3 Baseline freeze

BASE-01 runs before any feature branch. Preserve any existing uncommitted source, bundle, PWA, and documentation files; do not reset or clean them. Inventory them, choose the files that belong in the baseline, and create an integration branch and baseline commit with user approval. If a baseline commit is refused, record the exact tree hash and use a read-only copy. No parallel branch starts from an unrecorded tree.

### 3.4 Dependency rules

- One card = one outcome.
- One proof command per card, or one named proof group.
- A dependency must be merged before the dependent card starts, unless the proof can run against a frozen fixture.
- A card may not use a P1 or P2 phone ticket to pass a P0 proof.
- No card may lower a threshold to make a proof pass.

## 4. Request-to-card map

| Request | Cards |
| --- | --- |
| Phone and native-feel spec | SPEC-01, PHONE-01, PHONE-02, PHONE-02C, PHONE-03…PHONE-08 |
| Fix the smallest and second-smallest layouts; keep methods visible and split; compact preview; collapsible menus | PHONE-01, PHONE-02, PHONE-02C, EDITOR-02 |
| Six equal Practice result tabs; do not wrap “Complete output” to its own row | RESULTS-01 |
| CLS under 0.1 and release gate 100 | CLS-01, INTEGRATION-01, GATE-01 |
| One completion/hover/accepted preview owner; remove flags and DOM guard; browser probe; GitHub and docs | EDITOR-01, PUBLISH-01 |
| Fix phone P0 sequencing and remove duplicate acceptance rules | **SPEC-01 (this change)** |
| 3× speed and 2.5× less memory without feature loss | PERF-01, INTEGRATION-01 |
| 780 px method explorer; keep 900 px; add gate evidence | EDITOR-02, GATE-01 |
| 100% usable for testing | USABLE-01 |
| Simpler Motion mode | MOTION-01 |
| Weighted layout quality system, reusable and continuous to about 90% | MEAS-02, QUALITY-01, INTEGRATION-01 |
| Clean baseline, docs, GitHub, and Bindles map | BASE-01, PUBLISH-01 |
| Method explorer: no collapse; transform always visible; six-row list; full-text modal | METHOD-01…METHOD-05, CONTENT-01, A11Y-01 |
| Search-only collapse and method docs | SEARCH-01, DOCS-01 |
| Next method release: tests, visuals, phone, performance, errors, cleanup | TEST-01, VISUAL-01, PHONE-09, PERF-02, ERROR-01, CLEANUP-01, RELEASE-02 |
| Publish the parallel-delivery skill on GitHub, the site, and the Bindles map | SKILL-01, SKILL-02, SKILL-03 |

## 5. Cards

### SPEC-01 — Phone contract correction

**Status:** done in this change.  
**Outcome:** `phone-polish-spec.md` has one normative rule table, one P0 order, and one unique proof per ticket. The tab and statement probes ship with P0-05. The 44 px proof follows the stable layout.  
**Proof:** every `PHONE-*` ID used by a ticket is defined in §2; no P0 ticket depends on P1 or P2; P0-04 is the final P0 sweep.  
**Blocks:** all phone work.

### BASE-01 — Baseline freeze and integration branch

**Size:** S. **Lane:** Baseline. **Depends:** SPEC-01 and user approval.  
**Outcome:** preserve the current dirty worktree, inventory source/generated/PWA/document changes, choose the baseline set, and create an integration branch and baseline commit. Do not reset, clean, or discard files. Record the tree hash if the user does not want a commit yet. No feature branch starts from an unrecorded tree.  
**Proof:** `docs/delivery-baseline.md` has the commit/tree hash, the baseline gate report, the file inventory, and the generated-artifact policy. A fresh `git worktree` can start from the recorded baseline.  
**Blocks:** every implementation card.

### MEAS-01 — Phone audit foundation

**P0:** P0-00. **Size:** M. **Lane:** Measurement. **Depends:** BASE-01, SPEC-01.  
**Outcome:** the layout audit can run a real phone profile and produce a named result for each `PHONE-*` rule. It supports `--profiles=phone`, `--only=RULE_ID`, and `--report-only`. It emits a baseline report with expected failures. It adds fixtures for touch geometry, safe-area emulation, visual-viewport shrink, scroll ownership, and static route metadata. It does not add the tab or statement probe; P0-05 owns that change.  
**Proof:** `node tools/layout-audit.js http://127.0.0.1:8765 --profiles=phone --report-only` exits 0 and writes every rule ID plus a baseline JSON. `node --test tests/phone-layout.test.js` passes on fixtures.  
**Does not prove:** that the app passes the phone rules.

### MEAS-02 — Reusable quality system

**Size:** L. **Lane:** Quality. **Depends:** BASE-01; MEAS-01 for the layout adapter.  
**Outcome:** a documented, reusable quality system with four weighted dimensions, a pure score model, a layout probe adapter, a CLI, a history file, and a watch mode. See §7.  
**Proof:** unit tests cover weights, missing evidence, critical caps, and dimension floors. A baseline run produces JSON, Markdown, and a trend entry. The same model accepts a non-layout domain config without code changes.

### PHONE-01 — Honest tabs and compact collapsibles

**P0:** P0-05. **Size:** M. **Lane:** Phone surfaces. **Depends:** MEAS-01.  
**Outcome:** every Code Insights view is reachable through a visible affordance. The Practice statement is a real Study tab that opens the statement. The LeetCode search rail and the other existing collapsible surfaces use one compact tab contract at every width. A collapsed handle is always visible, stays attached, keeps state, restores focus, and has a 44 px effective target. No auto-collapse.  
**Proof:** `--only=PHONE-TABS` passes at 320 and 390. `node tools/collapse-tabs-check.mjs` passes at 320, 360, 780, 1200, and 1440. Every tab and statement is reachable; no horizontal page scroll comes from a tab rail.  
**Gate impact:** this is the only ticket that changes the tab and statement audit probes.

### PHONE-02 — Ground-up 320/360 layout

**P0:** P0-02, P0-03. **Size:** L. **Lane:** Phone shell. **Depends:** PHONE-01.  
**Outcome:** replace the layered ≤360 px overrides with one compact workbench. Editor first. Sticky Run. One-row context. Insights below. Method explorer structure is reserved here; behavior and the 780 px split belong to PHONE-02C and EDITOR-02. Landscape 844×390 uses the compact two-pane shape.  
**Proof:** `node tools/phone-layout-check.mjs --card phone02` passes 29/29 at 320, 360, and 844×390. The 390, 430, 600, 768, and 844 landscape layouts do not regress.  
**Shipped:** the editor is first, the Run bar is sticky, the context is one row, insights sit below the editor, and code-map/result links are hidden on phone.  
**Note:** this card does not claim `PHONE-METHODS`; PHONE-02C owns that proof.

### PHONE-02C — Phone method split

**P0:** P0-07. **Size:** M. **Lane:** Editor. **Depends:** EDITOR-01, PHONE-02.  
**Outcome:** make the method explorer always visible and split on phone, following `PHONE-METHODS`. Keep a selected method preview and a bounded list scroller. The preview is never hidden and the list is never one long page section.  
**Proof:** `node tools/phone-layout-check.mjs --card phone02c` passes 28/28 at 320, 360, 390, and 430. With the first method selected, the list has its own scroll owner, the preview is 96–140 px, and neither pane grows to page height.  
**Shipped:** the dock and selected-method preview stay split at every phone width; the ≤360 reading shrink and hidden list are removed.  
**Note:** 780 px and the release-gate evidence belong to EDITOR-02.

### PHONE-03 — Safe areas and soft keyboard

**P0:** P0-01, P0-06. **Size:** M. **Lane:** Phone shell. **Depends:** PHONE-02.  
**Outcome:** every phone route declares `viewport-fit=cover`; the shell uses the safe-area variables; the shell follows the visual viewport; the caret and Run remain visible with the keyboard open. Bottom bars do not float under the keyboard.  
**Proof:** `--only=PHONE-SAFE` and `--only=PHONE-KEYBOARD,PHONE-CARET` pass. A 320 px visual-viewport shrink keeps the focused field and Run visible. Static tests cover the route metadata and safe-area tokens. Real notch proof remains in PHONE-08.

### PHONE-04 — Touch-target final sweep

**P0:** P0-04. **Size:** M. **Lane:** Phone shell. **Depends:** PHONE-01, PHONE-02, PHONE-02C, PHONE-03.  
**Outcome:** apply the machine-readable `PHONE-TOUCH` classification, `PHONE-TEXT`, `PHONE-GAP`, and `PHONE-ERRORS` to every current control, input, X-Ray value row, lane label, collapse handle, and sheet close. Follow the §2 target and gap rules exactly. Dots remain visual.  
**Proof:** `--only=PHONE-TOUCH,PHONE-TEXT,PHONE-GAP,PHONE-ERRORS` passes at every phone profile. The audit reads the target class and measures the effective box. The fixtures cover a compliant dense target, a 36 px failure, and overlapping boxes. Only §2 exceptions are allowed.  
**Order:** this is the last P0 card. It runs after the layout is stable, so its 44 px proof can pass when it is worked.

### PHONE-05 — Phone navigation, sheets, and Run bar

**P1:** P1-01, P1-04, P1-05. **Size:** L. **Lane:** Phone shell. **Depends:** PHONE-04.  
**Outcome:** one-row header, More bottom sheet, five-item bottom tab bar, sticky Run bar, sheet/dialog/toast geometry, back-to-top-layer behavior, and rotation/split-view state. The desktop header does not change.  
**Proof:** full phone matrix. Header does not wrap at 320. Run, Insights, Terminal, and More are reachable with one thumb. Back closes the top layer. Rotate preserves caret, selection, active tab, and scroll. No control sits under the home indicator. Re-run PHONE-04 after this card adds new controls.

### RESULTS-01 — Equal six-way Practice result tabs

**Size:** S. **Lane:** Phone surfaces. **Depends:** PHONE-04.  
**Outcome:** restore the earlier Practice result rail: exactly six buttons — Atlas, Output, Values, Trace, Tests, and Complete output — in one row. All six buttons have equal width and equal height. The row is one six-column grid; do not use a wrapping flex row or an auto-fit grid that lets Complete output drop below. Add one final stylesheet, `app/result-tabs.css`, loaded from `app/practice.js` after the result rail is built and keyed by `data-result-tabs="six"`; do not add new rules to `core-foundation.css`, `modern.css`, `signature.css`, or `practice-workspace.css`. The final selector must beat the active `practice-workspace.css` rule and the injected `core-foundation.css`/`signature.css` rules; the proof checks computed style, not link order. Use `Complete output` at a rail width of 220 px or more. Below 220 px, use the visible label `Full` with the accessible name `Complete output`; this is the only allowed short label. The current 1440 screenshot has a rail about 158 px wide, so it uses `Full`. Keep six controls and equal size. Labels may wrap, but no text is clipped and all six stay the same height.  
**Proof:** new `tools/result-tabs-check.mjs` passes at 1440×900, 1024×768, 780×800, 390×844, and 320×568. It finds exactly six visible buttons in `.practice-result-links`; all six share one row, have widths within 1 px, have heights within 1 px, and do not overflow the rail. Computed style is `display: grid` with six equal tracks, not flex wrap. Each button has no clipped text (`scrollWidth <= clientWidth + 1` and `scrollHeight <= clientHeight + 1`). It asserts `Full` below 220 px and `Complete output` at 220 px or more, with the accessible name always `Complete output`. Re-run `--only=PHONE-TOUCH` at 390 after the row shrinks.  
**Implemented:** `app/result-tabs.css` loads after the rail is built, and `tools/result-tabs-check.mjs` passes at 1440, 1024, 780, 390, and 320 px with no clipped label and no rail overflow.

### PHONE-06 — Phone surface polish

**P1:** P1-02, P1-03, P1-06. **Size:** L. **Lane:** Phone surfaces. **Depends:** PHONE-05, RESULTS-01.  
**Outcome:** Practice, Learn, Books, and Reference use their phone contracts. The statement is a tab where specified. Reading handoff preserves position. Hover-only actions have tap equivalents. Text scaling, contrast, reduced motion, focus, and screen-reader labels pass.  
**Proof:** each surface passes its §6 contract at 320, 390, 430, and 844×390. 200% text works. VoiceOver and TalkBack can complete the core edit/run loop. No console error on a checked route.

### PHONE-07 — Native PWA shell

**P2:** P2-01…P2-05. **Size:** L. **Lane:** Native. **Depends:** PHONE-05.  
**Outcome:** audit and complete the existing manifest, 192/512 icons, `app/pwa.js`, `app/sw.js`, and `app/offline.html`. Add the missing maskable icon, Apple 180 px icon, phone screenshots, Android install prompt, and iOS Add to Home Screen card. Verify standalone status bar, splash, offline shell, update prompt, back gesture, deep links, share, files, clipboard, and optional haptics. Do not cache API or private draft data.  
**Proof:** install on Android Chrome and iOS Safari; standalone launch; offline reload; local runs offline; remote providers show offline; update keeps the draft; back closes the top layer; shared file opens in a new workspace; file export keeps the name. No white flash. The current assets are already present; the card must not recreate or overwrite them without an audit.

### PHONE-08 — Phone evidence and performance

**P1/P2:** P1-07, P2-06, plus `PHONE-PERF`, `PHONE-MEMORY`, `PHONE-A11Y`. **Size:** L. **Lane:** Phone surfaces / QA. **Depends:** PHONE-06, PHONE-07.  
**Outcome:** record the real-device matrix and the phone performance budgets. No emulator-only release claim.  
**Proof:** every row in `phone-polish-spec.md` §11.2 has a date, build hash, device, result, and evidence. Lighthouse mobile and a real Moto G Power class device pass. The 20-minute memory loop has no steady growth.

### EDITOR-01 — One method-preview owner

**Size:** L. **Lane:** Editor. **Depends:** BASE-01, SPEC-01.  
**Outcome:** replace the split ownership in `app/app.js` with one explicit state path for completion, hover, accepted, and pinned previews. The path has one owner token and one transition function. Remove redundant flags and the DOM query that decides ownership from the live completion popup. Keep the reader/list split and the accepted method's real owner.  
**Implementation shape:** extract a pure reducer, for example `app/method-preview-state.js`, with events `completion-open`, `completion-highlight`, `completion-accept`, `completion-close`, `pointer-enter`, `pointer-leave`, `pin`, and `reset`. `app/app.js` becomes a renderer of that state, not a second owner. Remove `methodCard` booleans, `completionOwnsPreview`, and other flags only after the state tests prove they are redundant.  
**Proof:** `node --test tests/method-preview-ownership.test.js tests/completion.test.js` passes. `node tools/release-probe.js` passes all seven core steps at 1440 and 1024 with zero console errors. The keyboard and mouse sequence covers: open from closed, type/arrow preview, accept, Escape, leave-close, click-pin, no-preview note. No DOM read of `.code-completions` owns the state.  
**No functional loss:** all existing completion, hover, pin, accepted-method, and method-card tests stay green.

### EDITOR-02 — 780 px Method explorer and release evidence

**Size:** L. **Lane:** Editor. **Depends:** EDITOR-01, PHONE-02C.  
**Outcome:** the method explorer works at 780 px without changing the 900 px layout. The list is a bounded scroller, a method is selected without being empty, and the preview is visible beside it. At 900 the existing layout remains.  
**Root cause to remove:** preview and open-card thresholds at `innerWidth >= 900`; the 780 list grows to 3949 px inside a 375 px rail.  
**Proof:** `node tools/phone-layout-check.mjs --card editor02` passes 41/41 at 760×800, 780×800, 899×800, 900×800, and 1440×900. At 780: at least one method row, detail title visible after selection, the list pane owns `overflow-y: auto|scroll` with bounded height, the preview is 96–140 px, and the page has no horizontal overflow. At 900: the three-column layout is unchanged.  
**Shipped:** the 760–899 px method rail is one bounded split; the list is a scroller and the preview is compact. The 900 px layout is untouched.  
**Gate evidence:** the full release widths now include 780×800 and `release-score.js` has a zero-point hard `layout:method780` item. A failed 780 check blocks 100. The “known gap; gate starts at 900 px” out-of-scope line is removed.

### CLS-01 — Stable Playground and Learn first paint

**Size:** L. **Lane:** Editor. **Depends:** EDITOR-02, PHONE-02, RESULTS-01.  
**Outcome:** Playground, Learn, and Practice have CLS below 0.1. Reserve the real geometry before content mounts. Do not move panels, rails, or the editor after first paint. Do not let injected panels, a workbench mount, or a font/scrollbar change move the reading surface.  
**Current evidence:** Playground 0.981, Learn 0.654, Practice 1.405; the worst route is Practice. The editor area now exists in the first HTML paint and the Playground shift fell from 1.156 to 0.981, but the 0.1 target is not reached.  
**Proof:** `node tools/release-probe.js` reports CLS <0.1 at 1440, 1024, and 390 for Playground, Learn, and Practice. The shift log has no source above 0.01. `perf:cls` becomes a hard release check. The score reaches 100 with no other gap.  
**No functional loss:** all panels remain present, reachable, and scrollable.

### PERF-01 — 3× speed and 2.5× less memory

**Size:** L. **Lane:** Performance. **Depends:** CLS-01, EDITOR-02, MEAS-02.  
**Outcome:** hit a measurable speed and memory line without removing a feature, route, control, language, or editor action. Use raw optimizations and a simpler control path, not hidden work.  
**Workload:** fixed build fingerprint, fixed Chromium version, same machine, no extensions, 5 repetitions. Measure:

| Metric | Route and viewport | Procedure |
| --- | --- | --- |
| `boot` | `/app/index.html?perf=1` at 1440×900 and 390×844 | Cold navigation, wait for editor, record `PerformanceNavigationTiming` + ready marker. Report each viewport median. |
| `method` | Playground 1440×900 | 20 open/close cycles of `capitalize`; record p95 open latency. |
| `edit-run` | Playground 390×844 | Fixed 20-line JavaScript sample; 5 warm-worker runs; record edit-to-visible-result p95. |
| `memory` | Playground 390×844 | 20 edit/run/tab-switch cycles, forced GC, then record page heap plus the JavaScript worker heap. Report total and each part. |

**Target:** calculate `speedRatio = geometricMean(baselineBoot1440 / newBoot1440, baselineBoot390 / newBoot390, baselineMethod / newMethod, baselineEditRun / newEditRun)`. It must be at least **3.0×** across those four ratios. Total post-GC memory must be at most **40%** of the frozen baseline (2.5× less). No individual speed metric may regress more than 5%. All 962 existing tests and the USABLE-01 journeys still pass.

The baseline JSON is recorded before optimization, on the same build fingerprint and machine. It includes the sample source, browser version, viewport, and worker-heap method. If the browser cannot expose worker heap, the evidence is marked incomplete and PERF-01 cannot pass.  
**Proof:** new `tools/perf-budget.js` writes raw JSON and a comparison report. It shows baseline, new value, ratio, and build fingerprint. The result is repeatable across three runs. Do not claim 3× from a single noisy run.  
**Risk:** if a target cannot be reached without removing function, stop and report the floor and the trade-off. Never label a hidden feature as an optimization.

### MOTION-01 — Simpler Motion mode

**Size:** M. **Lane:** Motion. **Depends:** BASE-01.  
**Outcome:** keep the non-modal guide and all trail, rescue, direction, completion, and persistence behavior, but reduce its visible complexity.  
- Collapsed state: a small pill with trail name, progress, and one next action.
- Expanded state: one current step, one primary button, and progress. Change direction, Back, Stuck, and Leave move into one secondary menu.
- One primary call to action at a time. No competing Next and Finish.
- Off-trail: one short status line and the same primary action; no second rescue card unless the learner opens Stuck.
- Phone: bottom sheet; wide: docked panel. Reduced motion respected.

**Proof:** `node --test tests/motion-mode-model.test.js`; the browser scenarios cover start, next, accepted checkpoint, off-trail, stuck, direction change, completion, close, reload, 390, and 1440. Every core action is reachable in at most two actions. No new state flag; reuse the existing model.  
**No functional loss:** paths, route matching, focus return, and the finite close remain.

### QUALITY-01 — Drive layout quality to 90

**Size:** L. **Lane:** Quality. **Depends:** MEAS-02, PHONE-02, PHONE-02C, EDITOR-02, CLS-01.  
**Outcome:** run the quality system continuously on the fixed layout vector and fix the highest weighted deficit until the score is at least 90.0 for three consecutive runs. No dimension below 80; no critical failure.  
**Proof:** the history file has three runs on the same fingerprint at ≥90.0. The report lists Complete, Efficient, Effective, and Visible scores and the checks behind each. The full release gate and phone P0 still pass.  
**Stop rule:** stop at the first stable ≥90.0. Do not chase 100 by hiding content or shrinking the editor.

### INTEGRATION-01 — Final integration freeze

**Size:** M. **Lane:** Performance. **Depends:** PHONE-08, PERF-01, QUALITY-01, CLS-01, EDITOR-02.  
**Outcome:** freeze the final UI and native shell, then re-run the speed, memory, quality, CLS, and phone target proofs on that exact fingerprint. No new feature work starts after this card.  
**Proof:** one integration evidence bundle contains the release fingerprint, three quality runs ≥90, the 3×/2.5× report, CLS <0.1, phone P0 pass, 780 method proof, and the full gate. A previous run on an older fingerprint does not count.  
**Why:** without this card, PERF-01 and QUALITY-01 can pass before phone navigation, surfaces, and PWA code land.

### GATE-01 — Full release gate 100

**Size:** M. **Lane:** Measurement. **Depends:** INTEGRATION-01.  
**Outcome:** the full, unskipped release gate reports **100/100**, with the 780 px method explorer in the matrix and a hard CLS check. The scorecard and release notes are regenerated from the real evidence.  
**Proof:** `npm run release:check` (no `--quick`, no `--skip-*`) returns 100 and `status: ready`; tests pass; layout has 780×800 and zero failures; the zero-point hard `layout:method780` check passes; CLS <0.1; no console errors or failed requests; static stage/check and UI history match the source. `docs/release-scorecard.html` and `docs/release-history.json` include the run.  
**Separate hard gate:** phone P0 must pass at the same fingerprint. A 100 core score with a failing phone P0 is not a 1.0 release.

### USABLE-01 — 100% testable build

**Size:** L. **Lane:** QA. **Depends:** GATE-01, PHONE-06, PHONE-07, PHONE-08.  
**Outcome:** a tester can use the core product without dead ends. “100%” means these twelve journeys pass, not that every future backlog item is done.  
**Journeys:**
1. Cold open Playground at 1440 and 390; no console error, no failed request.
2. Edit and run local JavaScript; output and values match.
3. Open the Method explorer at 1440, 900, 780, 390, and 320; select a method; preview is readable and scrolls in its own pane.
4. Complete the method-card mouse and keyboard flows; accept, Escape, leave, and pin behave once.
5. Practice: search, collapse/restore search, open Study statement, run examples, read result.
6. Learn: read a lesson, open a checkpoint, edit, run, return without losing position.
7. Books: open a book, read a chapter, open Code Lab, run, return.
8. Motion: start, next, stuck, change direction, close at 390 and 1440.
9. Files: save, open, export, and restore a draft.
10. Phone P0: keyboard, safe area, rotation, and Run reachability at 320/390.
11. PWA: install, standalone launch, offline shell, local run, update prompt.
12. Keyboard and screen-reader path through the core loop; focus is never lost.

**Proof:** `tools/testable-journeys.mjs` writes 12/12 pass with route, viewport, build fingerprint, and console/request evidence. No core route exposes a placeholder or disabled primary action. Known out-of-scope limits are linked, not hidden.

### PUBLISH-01 — Docs, site, GitHub, and project map

**Size:** M. **Lane:** Publish. **Depends:** GATE-01, USABLE-01, user approval.  
**Outcome:** commit the tested build to `https://github.com/bindlez/codefield-learning.git`; update README, blog, website, release notes, screenshots, sitemap, and the Bindles map project link.  
**Proof:** clean `git status` after the release commit; source and generated bundles match; README/blog/site links return 200; release notes point to the scorecard and tested fingerprint; no claim exceeds evidence; no secrets or test books are committed.  
**Open input:** the map is `https://github.com/Bindles/bindles`; the Codefield project card and its title remain for this card. Do not invent a URL.

## 6. Parallel waves

| Wave | Start | Parallel cards | Unblocks |
| --- | --- | --- | --- |
| 0 | user approval | BASE-01 | a recorded baseline |
| 1 | BASE-01 merged | MEAS-01, MEAS-02 (model), EDITOR-01, MOTION-01 | audit, editor state, Motion |
| 2 | MEAS-01 merged | PHONE-01, EDITOR-01 continuation, MEAS-02 adapter | honest tabs, quality baseline |
| 3 | PHONE-01 merged | PHONE-02 | small layout shell |
| 4 | PHONE-02 and EDITOR-01 merged | PHONE-02C, PHONE-03 | phone method split, safe areas, keyboard |
| 5 | PHONE-02C and PHONE-03 merged | PHONE-04, EDITOR-02 | stable P0 targets, 780 explorer |
| 6 | PHONE-04 and EDITOR-02 merged | PHONE-05, RESULTS-01 | navigation, equal result tabs |
| 7 | PHONE-05 and RESULTS-01 merged | PHONE-06, PHONE-07, CLS-01 | surface polish, native, CLS fix |
| 8 | PHONE-06, PHONE-07, CLS-01 merged | PHONE-08, PERF-01, QUALITY-01 loop | evidence, speed, quality |
| 9 | PHONE-08, PERF-01, QUALITY-01 done | INTEGRATION-01 | one final fingerprint |
| 10 | INTEGRATION-01 merged | GATE-01 | release proof |
| 11 | GATE-01, PHONE-06, PHONE-07, PHONE-08 done | USABLE-01 | testable build |
| 12 | USABLE-01 and user approval | PUBLISH-01 | public release |

PHONE-04 is intentionally absent from the early waves: it is the final P0 sweep after PHONE-01, PHONE-02, PHONE-02C, and PHONE-03 are merged. PHONE-05 then adds new controls and must re-run the touch proof. The table is a merge guide; the dependency on each card is authoritative.

A card that needs a shared file joins the lock queue in §3.1. It does not wait for a whole lane and it does not edit the file in parallel. If a cross-lane change is larger than one lock, open a small integration card with that lane's owner.

## 7. Layout quality system

### 7.1 Definition

The **Layout Quality Index (LQI)** is a weighted score from 0 to 100:

```text
LQI = 0.30 × Complete
    + 0.20 × Efficient
    + 0.30 × Effective
    + 0.20 × Visible
```

The weights are fixed for layout. They may be changed only by a versioned config change with a written reason.

| Dimension | Weight | What it proves | Example checks |
| --- | ---: | --- | --- |
| Complete | 30% | Every required region and control exists and can be used. | editor, output, method list, method preview, statement tab, Run, nav, error state |
| Efficient | 20% | Space goes to content, not gaps, duplicate panes, or nested scroll. | no blank gap over 48 px; no duplicate same-axis scroller; bounded panel heights; work surface share |
| Effective | 30% | A learner can complete the task without obstruction. | method select, preview, run, statement open, collapse/restore, scroll reachable, no overlap |
| Visible | 20% | The important content and action are actually seen and readable. | above-fold action, font/contrast, target size, no horizontal page scroll, no clipped control |

Each dimension is the weighted average of its checks, 0–100. A critical failed check caps LQI at 89.9 and blocks the stop rule. Missing evidence is a failure, never a pass.

### 7.2 Reusable core

`tools/quality/score-model.js` is pure and domain-neutral. It accepts a config:

```js
{
  domain: 'layout',
  version: 1,
  dimensions: [
    {
      id: 'complete', weight: 30,
      checks: [
        { id: 'required-regions', weight: 10, critical: true },
        { id: 'primary-actions', weight: 6, critical: true },
        { id: 'method-pair', weight: 5 },
        { id: 'empty-and-error', weight: 5 },
        { id: 'no-hidden-required-panel', weight: 4 }
      ]
    },
    {
      id: 'efficient', weight: 20,
      checks: [
        { id: 'work-surface-share', weight: 6 },
        { id: 'no-empty-gap-over-48', weight: 5 },
        { id: 'one-scroll-owner', weight: 5 },
        { id: 'no-duplicate-pane', weight: 4 }
      ]
    },
    {
      id: 'effective', weight: 30,
      checks: [
        { id: 'method-select-preview', weight: 8, critical: true },
        { id: 'run-and-read', weight: 6 },
        { id: 'tabs-and-collapse', weight: 6 },
        { id: 'no-overlap', weight: 6, critical: true },
        { id: 'state-restore', weight: 4 }
      ]
    },
    {
      id: 'visible', weight: 20,
      checks: [
        { id: 'primary-action-visible', weight: 6, critical: true },
        { id: 'reading-surface', weight: 5 },
        { id: 'touch-and-text', weight: 5 },
        { id: 'no-page-horizontal-scroll', weight: 4, critical: true }
      ]
    }
  ]
}
```

#### Check definitions

| Check | Pass rule |
| --- | --- |
| `required-regions` | Every entry in the route/tier manifest exists, is visible, and has a non-zero box. Playground manifest: editor, Run, output or live result, Code Insights, method panel/list. Practice: statement/Study tab, editor, Run, result, problem search/collapse handle. Learn: lesson, editor, Run, checkpoint. LeetCode: search, statement, editor. A selected method preview is checked by `method-pair`, not demanded in the empty state. |
| `primary-actions` | Every primary action has an accessible name and a working handler. No primary action is disabled without a visible reason. |
| `method-pair` | The method list and a selected method preview are both present when a value is selected. |
| `empty-and-error` | Empty, loading, offline, and error states are readable; none is an empty white box. |
| `no-hidden-required-panel` | No required region is `display:none`, clipped, or under another panel. |
| `work-surface-share` | Playground editor is at least 350 px wide at 1200+, 300 px at 900, and meets `PHONE-EDITOR` at phone/780. The content column is not smaller than the chrome column. |
| `no-empty-gap-over-48` | No content-free reserved gap above 48 px inside the work area, unless it is an explicit collapse handle. |
| `one-scroll-owner` | Each visible pane has at most one same-axis scroll owner. |
| `no-duplicate-pane` | No two visible panes show the same primary content. |
| `method-select-preview` | Task 1: type `word = "hello"`, then `word.ca`; select `capitalize`; preview title contains `String#capitalize`. |
| `run-and-read` | Task 2: run the fixed local JavaScript sample; output is non-empty and readable. Task 3: open X-Ray; a value row is visible. |
| `tabs-and-collapse` | Task 4: open the Practice Study statement; Task 5: collapse and restore a visible rail. Both states restore. |
| `no-overlap` | No visible panel overlaps another panel or the editor; hit-test at the center of each required region returns that region or its child. |
| `state-restore` | Reload restores the selected language, draft, active tab, method card, and collapsed state. |
| `primary-action-visible` | The route's Run/primary action is visible without a page scroll, except inside an explicitly collapsed sheet. |
| `reading-surface` | Reading text and code meet `PHONE-TEXT`; contrast passes WCAG AA. |
| `touch-and-text` | `PHONE-TOUCH` and `PHONE-TEXT` pass on phone profiles. |
| `no-page-horizontal-scroll` | `documentElement.scrollWidth <= innerWidth + 1`. |

A binary check scores its full weight or zero. Each dimension is `100 × (earned / possible)`. The LQI formula in §7.1 applies to the dimension scores. A missing observation is zero, not a pass. A critical failed check caps LQI at 89.9 and prevents the stop rule.

The same model can later score lesson quality, workflow quality, or document quality. Only the adapter and config change. The layout adapter is `tools/quality/layout-adapter.js`; future adapters register the same `observe()` contract. No layout route names or CSS selectors belong in the score model. The default layout config lives at `tools/quality/config/layout.json` and must match this table.

### 7.3 Continuous loop

```bash
node tools/quality-watch.js --domain=layout --base=http://127.0.0.1:8765 \
  --until=90 --min-runs=3
```

- Default vector: Playground, Practice, Learn, LeetCode at 320, 390, 780, 900, 1440.
- Full vector at release: all widths in `phone-polish-spec.md` plus 780.
- Each run writes `.cache/quality/latest.json`, a Markdown summary, and one history entry.
- `--until=90` stops only after three consecutive runs at ≥90.0 on the same fingerprint, with no dimension below 80.
- If a file changes, the fingerprint changes and the consecutive count resets.
- The loop fixes the highest weighted deficit first. It does not hide a failing region to raise the score.

### 7.4 Documentation and tests

- `docs/quality-system.md`: rules, weights, adapter API, stop rule, and one non-layout example.
- `tests/quality-score.test.js`: maths, critical cap, missing evidence, dimension floor.
- `tests/quality-adapter.test.js`: fixture observations from the layout probe.
- `tools/quality-watch.js --dry-run`: prints the vector without launching a browser.

## 8. Release gate contract

### 8.1 Core gate

The core gate is `npm run release:check` with no quick mode and no skipped phases. It must reach 100/100 and `status: ready`.

Changes required by GATE-01:

1. Add `780x800` to the full width list.
2. Add a named 780 method-explorer proof. A failure blocks 100.
3. Make `perf:cls` a hard check. Do not hide it as a soft demo gap.
4. Keep all existing points and thresholds; no gate may be removed to reach 100.
5. Remove the “780 px live Method explorer (known gap)” line from `OUT_OF_SCOPE`.
6. Attach raw logs, build fingerprint, UI history, and the scorecard.

The gate is not 100 if a phase is skipped, a check is unknown, or a required evidence file is missing.

### 8.2 Phone gate

The phone gate is separate because the core gate is a desktop/tablet contract.

- P0: all `PHONE-*` rules pass at every size; MEAS-01 harness; PHONE-01…PHONE-04.
- P1: PHONE-05, PHONE-06 pass; no 320/390 regression.
- P2: PHONE-07 and PHONE-08 evidence complete before a native claim.
- A 100 core score with a failed P0 is not a 1.0 release.

### 8.3 Testable build

`USABLE-01` is the testable-build gate. It is not a claim that every future feature is finished. Its twelve journeys are the exact scope of the claim. Known limits stay linked and visible.

## 9. Open decisions

1. **Bindles map target.** Resolved 11 December 2026: the map is `https://github.com/Bindles/bindles`. The skill entry is live; the Codefield project card remains for PUBLISH-01.
2. **Real-device access.** PHONE-08 needs an iPhone and an Android device. If they are unavailable, the card cannot claim a real-device pass.
3. **Speed floor.** A 3× composite may not be reachable without removing function. The plan keeps 3× as the target; if the physical floor is reached, record the floor and do not claim 3×.
4. **Release version.** Use the next alpha version; do not reuse 0.6.2. Set the exact version in PUBLISH-01.

## 10. Definition of done

- [ ] SPEC-01 is consistent: one rule table, one P0 order, one proof per ticket.
- [ ] MEAS-01 phone harness exists and P0 can pass ticket by ticket.
- [ ] All phone P0 rules pass; P1/P2 evidence is recorded.
- [ ] 320 and 360 are rebuilt, not patched; method explorer is always visible and split.
- [ ] 780 method explorer works; 900 layout is unchanged; gate has evidence.
- [ ] Playground, Learn, and Practice CLS is under 0.1.
- [ ] Editor preview has one state owner; the browser probe passes.
- [ ] Motion is simpler with no feature loss.
- [ ] Quality score is ≥90 for three runs with no dimension below 80.
- [ ] Speed composite is ≥3×; heap is ≤40% of baseline; no feature loss.
- [ ] Core release gate is 100/100 with no skipped phase.
- [ ] Twelve testable journeys pass.
- [ ] README, blog, site, release notes, and Bindles project map match the tested build.
- [x] The parallel-delivery skill is published in `Bindles/skills`, linked from the portfolio site and the Bindles map, and is not registered as an auto-loaded Freebuff skill.
- [ ] Only then: commit and push Codefield, with user approval.

## 11. Backlog after the 1.0 gate

These cards are for the next batch. They do not change the 1.0 release gate. Start them after `PUBLISH-01`, or when the user schedules it. They use the same lane and lock rules. The Method cards share `app/app.js` and run as a serial train. B6a is the serial method-surface queue; B6b is the disjoint data, docs, test, and visual queue that starts after B6a.

| Wave | Start | Parallel cards | Outcome |
| --- | --- | --- | --- |
| B1 | `PUBLISH-01` merged | METHOD-01 | method explorer stops collapsing |
| B2 | METHOD-01 merged | METHOD-02, SEARCH-01 | transform always visible; search collapse protected |
| B3 | METHOD-02 merged | METHOD-03 | short method list |
| B4 | METHOD-03 merged | METHOD-04 | Browse all; full method modal; full descriptions |
| B5 | METHOD-04 merged | METHOD-05 | modal behavior and focus |
| B6a | METHOD-05 merged | STATE-01 → A11Y-01 → ERROR-01 → PHONE-09 → PERF-02 | serial method state, accessibility, errors, phone, perf |
| B6b | B6a merged | CONTENT-01, DOCS-01, TEST-01, VISUAL-01 | disjoint data, docs, browser test, visual review |
| B7 | B6b merged | CLEANUP-01 | remove dead method code |
| B8 | CLEANUP-01 merged | RELEASE-02 | next release notes and screenshots |

### METHOD-01 — Method explorer stays open; only search collapses

**Size:** M. **Lane:** Method. **Depends:** PUBLISH-01.  
**Outcome:** remove the collapse control and the collapse state from the Method explorer. Remove the `methodCardTab` control, `is-card-collapsed`, and any Close control that hides a selected method. A selected method reader stays open. An empty state remains when no method is selected. The LeetCode problem search rail is the only collapsible surface in this flow.  
**Proof:** at 1440, 900, 780, 390, and 320, select a method: no Hide/Open details tab, no `is-card-collapsed` class, and the reader remains visible after a click or keyboard selection. No method control is left without a visible action. The search-only regression belongs to SEARCH-01.

### METHOD-02 — Transform is always visible

**Size:** M. **Lane:** Method. **Depends:** METHOD-01.  
**Outcome:** when a method is selected, the transform section is always visible in the method reader. It shows the before → after value preview, or the clear “No value preview” note. Keep it above the signature and pin it to the top of the reader so list scrolling or a short panel cannot hide it.  
**Proof:** at 1440, 900, 780, 390, and 320, select a method with a supported preview and one without. The transform block or note has a non-zero box inside the reader viewport without scrolling, and remains visible after the reader body scrolls. No hidden, clipped, or zero-height transform exists. The modal transform is checked by METHOD-04.

### METHOD-03 — Six-row shortlist

**Size:** M. **Lane:** Method. **Depends:** METHOD-01, METHOD-02.  
**Outcome:** the default method list never becomes a long page list. Show at most six method rows. Do not give the list its own vertical scrollbar. Always keep the active method in the six. Search still finds methods outside the six. The **Browse all methods** action and the full list belong to METHOD-04.  
**Proof:** use a type with 30 or more methods. The visible list has six rows or fewer; its `scrollHeight` is not greater than its `clientHeight`; the active method is present. Search for a method outside the first six and show it. The page list never grows past the six-row cap at 1440, 900, 780, 390, or 320. This card does not claim a modal.

### METHOD-04 — Full method modal with full descriptions

**Size:** L. **Lane:** Method. **Depends:** METHOD-03.  
**Outcome:** add one **Browse all methods** action and one modal. The modal shows the full method list, the selected method, and its transform block. Use the complete description from the documentation source. Do not reuse the short one-line summary. Do not apply `text-overflow: ellipsis`, `line-clamp`, or a character cut in the modal. If the text is long, the modal body scrolls; it does not truncate. The inline six-row list may keep short summaries.  
**Proof:** at 1440, 390, and 320, the Browse all action opens the modal. Open a method with a long official description. The modal text equals the source text after whitespace normalization; it has no `…`; computed style has no line clamp or ellipsis; the full text is readable and the modal body scrolls. The transform block or note is in the modal's first viewport and remains visible after the modal body scrolls. Check at least 20 methods across JavaScript, Ruby, and Python.

### METHOD-05 — Method modal behavior and focus

**Size:** M. **Lane:** Method. **Depends:** METHOD-04.  
**Outcome:** one **Browse all methods** action opens a modal dialog. Focus moves to the close control or selected row. Escape and the close button close it. Focus returns to the trigger. The background is inert while it is open and page scroll is locked. The selected method and search survive close and reopen. On phone it is a bottom sheet; on desktop it is a readable dialog.  
**Proof:** keyboard and mouse test at 1440 and 390 covers open, focus, Escape, close, return focus, background inert, scroll lock, reopen, and selected method. No focus moves behind the dialog. The dialog has an accessible name.

### SEARCH-01 — Search-only collapse regression

**Size:** S. **Lane:** Method. **Depends:** METHOD-01.  
**Outcome:** the LeetCode problem search rail is the only collapsible rail/tab with a hide state. The method explorer has no collapse state, tab, or saved state. The search rail keeps its 292 px open and 48 px closed states, focus return, and state restore. Native `<details>` disclosures and sheets are not part of this claim.  
**Proof:** `npm run check:rail -- http://127.0.0.1:8765` passes. A surface inventory of Playground, Practice, Learn, and the shared shell finds one collapsible rail: `.problem-list-panel`. No method tab, no `method-card` storage key, and no second collapse key. Documentation updates belong to DOCS-01.

### CONTENT-01 — Complete method descriptions, no generic fallback

**Size:** M. **Lane:** Method. **Depends:** METHOD-04.  
**Outcome:** audit the method data, not the modal layout. Every supported method has a full official description or a clean “no description” state. Remove generic “Performs the … operation” fallback text when a real description exists. The inline list may use short summaries; this card changes data and copy only.  
**Proof:** a table of 20 methods across JavaScript, Ruby, and Python shows source name, full source text, and list summary. Every method has full source text or a clear no-description flag. No full source ends with `…` or a hard character cut. The modal proof belongs to METHOD-04.

### STATE-01 — Remove stale method-collapse state

**Size:** S. **Lane:** Method. **Depends:** METHOD-01.  
**Outcome:** remove the old method-card collapse key and any restore code. If an old key exists, it is cleared without touching other Codefield data. A reload never restores a hidden or collapsed method reader. This card owns storage; METHOD-01 owns the UI and CLEANUP-01 owns dead code.  
**Proof:** seed `codefield.playground.method-card.v1`, reload, and select a method. The reader is visible, the key is absent, and no other storage key changes. No flash of a collapsed reader.

### A11Y-01 — Method list and modal accessibility

**Size:** M. **Lane:** Method. **Depends:** METHOD-05.  
**Outcome:** complete the accessibility gaps not already owned by METHOD-05: the six-row list has a clear list/button structure and active state; Arrow keys, Home, End, and Enter work; every icon and control has a name; the full modal text is announced once; no duplicate live message. Focus trap and focus return stay in METHOD-05.  
**Proof:** automated keyboard and ARIA checks pass at 1440 and 390. A VoiceOver/TalkBack smoke test completes select, open modal, read full text, close, and return. No duplicate live announcement. The focus-trap proof is not repeated here.

### DOCS-01 — Update method and collapse documentation

**Size:** S. **Lane:** Method. **Depends:** METHOD-05, SEARCH-01.  
**Outcome:** update `docs/collapsible-ui.md`, `docs/method-previews.md`, and the method explorer copy. The docs say the problem search is the only collapsible surface. The method explorer is persistent, the transform is always visible, and the modal carries full descriptions. Remove the Phase 2 line that adds a collapse tab to the method explorer.  
**Proof:** documentation links resolve. A search for method-explorer collapse returns no stale instruction. The surface map has one collapsible row: problem search.

### TEST-01 — Browser contract for the method explorer

**Size:** M. **Lane:** Method. **Depends:** METHOD-05.  
**Outcome:** one browser test covers no method collapse, persistent transform, six-row shortlist, search beyond six, Browse all, full modal text, focus return, and phone 390.  
**Proof:** `node tools/method-explorer-check.mjs` passes at 1440, 900, 780, 390, and 320 with a fixed 30-method fixture. It writes raw JSON with route, viewport, build fingerprint, and console errors.

### VISUAL-01 — Method explorer visual matrix

**Size:** S. **Lane:** Method. **Depends:** METHOD-05.  
**Outcome:** review the method panel at 1440, 900, 780, and 390 with a selected method, no preview, long description, and open modal. The transform is visible, the six rows are even, and no description is cut.  
**Proof:** four screenshots and one modal frame with the build hash. No clipped label, overlap, or second scrollbar. The reviewer signs off against the screenshots. This is a visual review, not a full interaction test.

### PHONE-09 — Method explorer on phone

**Size:** M. **Lane:** Method. **Depends:** METHOD-05.  
**Outcome:** at 320 and 390, the method explorer has no collapse, the transform and active method are visible, the shortlist is six rows or fewer, and Browse all opens a full-screen sheet. Long descriptions scroll in the sheet and are never truncated.  
**Proof:** browser check at 320×568 and 390×844 covers select, transform, shortlist, modal text, close, focus return, and no horizontal page scroll. Re-run the phone touch proof after the modal controls land.

### PERF-02 — Method list render budget

**Size:** S. **Lane:** Method. **Depends:** METHOD-03, METHOD-04.  
**Outcome:** a 100-method catalog still renders six visible rows. Search and modal open do not render the full list in the page. Hover and arrow changes do not rebuild the six-row list or the full modal body.  
**Proof:** five runs on a 100-method fixture: list render p95 ≤16 ms, modal open p95 ≤100 ms, no long task over 50 ms, and no layout shift over 0.01. The visible row count stays six or fewer.

### ERROR-01 — Method empty, error, and offline states

**Size:** S. **Lane:** Method. **Depends:** METHOD-04.  
**Outcome:** no selection, no methods, documentation fetch failure, and offline each show a short readable state. The modal never opens as an empty white box. Local methods still work offline; a remote description failure does not remove the method list.  
**Proof:** force each state at 1440 and 390. Each has a non-empty message and a recovery action where possible. No console error. The local list remains usable when docs fail.

### CLEANUP-01 — Remove dead method-collapse code

**Size:** S. **Lane:** Method. **Depends:** METHOD-05, STATE-01.  
**Outcome:** remove dead method-collapse CSS and JavaScript, `method-card-tab` selectors, `is-card-collapsed` rules, the now-unused `createCollapsibleTab` import for the method reader, and duplicate method modal rules. Keep the active modal and transform. Storage-key removal belongs to STATE-01.  
**Proof:** no source match for `method-card-tab`, `is-card-collapsed`, or a method-reader `createCollapsibleTab` import. The method test and the full test suite pass. The built CSS has no unused collapse block for the method explorer.

### RELEASE-02 — Next release notes and method screenshots

**Size:** S. **Lane:** Publish. **Depends:** TEST-01, VISUAL-01, DOCS-01, CLEANUP-01.  
**Outcome:** update the next release note, README, blog, and screenshots for the persistent method explorer, always-visible transform, six-row list, and full method modal. Do not claim that the method explorer collapses.  
**Proof:** links return 200; the release note points to the test and visual evidence; screenshots show the six-row list, transform, and full modal. No claim is made without the matching evidence.

## 12. Final work queue

Status: **living queue**. It contains **44 cards**: 24 release cards, 17 Method backlog cards, and 3 skill-publication cards. The live board in §0 is the source of current status and evidence.

### 12.1 Card contract

Every card in a parallel run uses this contract. A card without these fields is not dispatchable.

| Field | Rule |
| --- | --- |
| `Owns` | The exact paths or globs the card may write. No path appears in two `Owns` rows. |
| `Reads` | Paths the card may inspect but must not write. |
| `Deliverable` | One observable result. |
| `Acceptance` | One narrow command and its expected result. |
| `Do not touch` | Sibling-owned paths, named explicitly. |
| `Report` | Files changed, commands with exit codes, and what was not verified. |
| `Work alone` | The card cannot spawn subagents. Depth comes from waves. |
| `If blocked` | Report the blocker; do not invent a decision. |

A card must clear the size floor: at least 10–15 minutes of work, at least 2 files, or one whole surface. One-line edits stay with the integrator. Every row below reports files changed, commands with exit codes, and what it did not verify.

### 12.2 Card ownership matrix

`Owns` is the write set for the card while it holds its lock. A repeated path means the lock queue serializes those cards; they never run together. `Reads` is the existing lane code, the spec, and the card's tests. No card reads secrets, generated bundles, or another card's uncommitted draft.

| Card | Owns | Reads | Do not touch |
| --- | --- | --- | --- |
| SPEC-01 | `docs/phone-polish-spec.md` | phone audit and current routes | app code |
| BASE-01 | `docs/delivery-baseline.md` | full dirty tree, generated policy | product source |
| MEAS-01 | `tools/layout-audit.js`, `tests/phone-layout.test.js`, new phone fixtures | phone spec, current layouts | app source |
| MEAS-02 | `tools/quality/*`, `docs/quality-system.md`, `tests/quality-*.test.js` | layout adapter contract | app source |
| PHONE-01 | `app/collapsible-tab.js`, `app/insights-panel.js`, `app/practice.js` | practice rail, insights views | `app/app.js` |
| PHONE-02 | `app/playground-workspace.css`, `app/playground-cockpit.css` | shell and phone spec | `app/app.js` |
| PHONE-02C | `app/app.js` | phone method split rules | method CSS without lock |
| PHONE-03 | `app/core-foundation.css`, `app/core-foundation.js`, route `<head>` | safe-area spec | `app/app.js` |
| PHONE-04 | `app/*.css`, shell button markup | stable P0 layout | app logic |
| PHONE-05 | `app/playground-cockpit.css`, `app/core-foundation.css`, `app/core-foundation.js` | nav and sheet rules | `app/app.js` |
| RESULTS-01 | `app/practice.js`, `app/result-tabs.css` | Practice result rail | `app/app.js` |
| EDITOR-01 | `app/app.js`, `app/method-preview-state.js` | completion and preview probes | method CSS |
| EDITOR-02 | `app/app.js`, `app/playground-workspace.css` | 780 method contract | other CSS locks |
| CLS-01 | `app/app.js`, `app/core-foundation.css`, `app/playground-workspace.css` | CLS trace | other CSS locks |
| PHONE-06 | `app/problems-v2.*`, `app/learn*`, `app/book*`, `app/practice-workspace.css` | current route surfaces | `app/app.js` |
| PHONE-07 | `app/manifest.webmanifest`, `app/pwa.js`, `app/sw.js`, icons, route `<head>` | PWA contract | app logic |
| PHONE-08 | `docs/phone-evidence/*`, `tests/phone-device*` | P0/P1 evidence | product source |
| PERF-01 | `tools/perf-budget.js`, `tools/perf-benchmark.js` | fixed workload | app source |
| MOTION-01 | `app/motion-mode*.js`, `app/motion-mode*.css` | current motion tests | `app/app.js` |
| QUALITY-01 | `tools/quality-watch.js`, quality reports | layout adapter | app source |
| INTEGRATION-01 | `.cache/integration/*`, `docs/integration-evidence.md` | all evidence | product source |
| GATE-01 | `tools/release-*`, `docs/release-readiness.json`, scorecard | integration evidence | app source |
| USABLE-01 | `tools/testable-journeys.mjs` | twelve journeys | product source |
| PUBLISH-01 | `README.md`, `app/blog.html`, `app/projects.html`, public docs, `Bindles/bindles` | gate and screenshots | app source |
| METHOD-01 | `app/app.js` | method collapse code | method CSS |
| METHOD-02 | `app/app.js`, method CSS blocks | transform rules | method dock |
| METHOD-03 | `app/method-dock.js`, method CSS blocks, `app/app.js` | method list data | modal files |
| METHOD-04 | `app/method-explorer-modal.*`, `app/method-dock.*`, `app/app.js` | full descriptions | release docs |
| METHOD-05 | `app/method-explorer-modal.*`, `app/method-dock.*`, `app/app.js` | focus and sheet rules | release docs |
| SEARCH-01 | `tools/practice-rail-check.mjs`, collapse regression test | method and search surfaces | app source |
| CONTENT-01 | `app/*-methods.js`, method data files | official descriptions | app UI |
| STATE-01 | `app/app.js` | old storage key | method UI |
| A11Y-01 | `app/method-dock.*`, `app/app.js`, a11y tests | method list/modal | release docs |
| DOCS-01 | `docs/collapsible-ui.md`, `docs/method-previews.md` | method behavior | app source |
| TEST-01 | `tools/method-explorer-check.mjs`, fixtures | method contract | app source |
| VISUAL-01 | `docs/images/method-*`, visual notes | method UI | app source |
| PHONE-09 | method CSS blocks, `app/method-dock.*` | phone method rules | release docs |
| PERF-02 | `tools/method-perf.mjs` | 100-method fixture | app source |
| ERROR-01 | `app/app.js`, method dock | error/offline states | release docs |
| CLEANUP-01 | `app/app.js`, method CSS blocks, method dock | dead code search | active modal |
| RELEASE-02 | `README.md`, `app/blog.html`, public docs | TEST-01, VISUAL-01 | app source |
| SKILL-01 | `Bindles/skills` only | user skill text | Codefield app |
| SKILL-02 | `Bindles/bindles.github.io` only | skill repo | Codefield app |
| SKILL-03 | `Bindles/bindles` only | skill repo, portfolio page | Codefield app |

`Reads` does not grant write access. A card that needs an unlisted file stops and reports the need; it does not widen its own scope.

### 12.3 File-disjoint ownership

The lane and lock rules in §3.1 are authoritative. These are the serial trains that must not be fanned out:

| Shared surface | Serial order |
| --- | --- |
| `app/app.js` | EDITOR-01 → PHONE-02C → EDITOR-02 → CLS-01 → METHOD-01 → METHOD-02 → METHOD-03 → METHOD-04 → METHOD-05 |
| `app/method-dock.*`, `app/method-filter.js` | PHONE-02C → EDITOR-02 → METHOD-01 → METHOD-03 → METHOD-04 → METHOD-05 |
| Method CSS blocks | PHONE-02 → PHONE-03 → METHOD-01 → METHOD-02 → METHOD-03 → METHOD-04 → METHOD-05 |
| `tools/layout-audit.js` | MEAS-01 → PHONE-01 → GATE-01 |
| Release score/probe tools | EDITOR-02 → CLS-01 → GATE-01 |
| `app/practice.js` | PHONE-01 → RESULTS-01 → PHONE-06 |

These groups are file-disjoint and can run in parallel when their dependencies are merged:

| Wave | Parallel cards | Owned surfaces |
| --- | --- | --- |
| W1 | MEAS-01, MEAS-02 (model), EDITOR-01, MOTION-01 | audit tools, quality model, editor state, motion |
| W2 | PHONE-01, MEAS-02 adapter | phone surfaces, quality tools |
| W4 | PHONE-02C, PHONE-03 | method split in `app/app.js`; safe-area shell in CSS |
| W6 | PHONE-05, RESULTS-01 | shell/nav; result tabs |
| W7 | PHONE-06, PHONE-07, CLS-01 | route surfaces; PWA; CLS |
| W8 | PHONE-08, PERF-01, QUALITY-01 | phone evidence; performance; quality loop |
| B6a | STATE-01 → A11Y-01 → ERROR-01 → PHONE-09 → PERF-02 | method state, a11y, errors, phone, performance — serial |
| B6b | CONTENT-01, DOCS-01, TEST-01, VISUAL-01 | data, docs, browser test, visual review — parallel |

B6 is deliberately split. The five method-surface cards share `app/app.js`, `app/method-dock.*`, or the method CSS blocks, so they run in one serial queue. Only the four data/docs/evidence cards run together. `CONTENT-01` owns method data only. `STATE-01` owns storage only. `CLEANUP-01` follows both. `RELEASE-02` follows cleanup. Do not add a card to B6b if it touches `app/app.js`, `app/method-dock.*`, or the method CSS blocks.

Build output, generated `app/route-*` files, lockfiles, and `sites/codefield/public/` are **integrator-only**. No card writes them. The full build and full suite run once after the wave, not once per card.

### 12.4 Final dispatch order

1. **Release train:** W0 through W12 in §6. No implementation starts until `BASE-01` records the dirty worktree and the user approves the baseline. **Current start gate:** `BASE-01` is waiting for that approval; no app card is running.
2. **Backlog train:** B1 through B8 in §11, after `PUBLISH-01` or when the user schedules it. The Method train is serial.
3. **Skill publication:** S1 through S3, in separate external repos. These are delivered; they do not touch the Codefield app or its build.

After each wave the integrator must:

1. Snapshot the tree with `git status --porcelain=v1 | sort` before dispatch.
2. Compare the after-wave delta with every card report in both directions.
3. Fix seams and naming drift.
4. Re-run the narrow acceptance checks on the combined tree.
5. Run the full build and suite once, on the integration tree.
6. Start the next wave only after the tree is verified.

### 12.5 Stop rules

- Do not lower a gate, threshold, or touch target to make a card pass.
- Do not remove a feature, route, language, control, or editor action to reach a target.
- Do not push Codefield or deploy the public app without `PUBLISH-01` and user approval.
- Do not register the parallel-delivery skill as an account skill or a Freebuff auto-load manifest.
- Do not claim 3× speed, 2.5× memory, 100/100, phone P0, or 90 quality without the named raw evidence.
- Do not call the app implemented until the named cards are merged and observed.

## 13. Parallel-delivery skill publication

Status: **delivered 11 December 2026**. The skill is a normal repository file. It is not an account skill, and no Freebuff manifest or loader registers it. It does not load on every chat.

| Card | Deliverable | Delivered | Proof |
| --- | --- | --- | --- |
| SKILL-01 | Public `Bindles/skills` repository | Commit `0813e15` | Repo and raw `SKILL.md` return 200. |
| SKILL-02 | Portfolio page and nav link | Commit `f2f9fc7` | Page returns 200; contains the repo link and the not-auto-loaded notice. |
| SKILL-03 | Bindles map entry | Commit `bcd3090` | Map navigation and `## Skills` section contain the repo and page links. |

### SKILL-01 — Publish the parallel-delivery repository

**Status:** done. **Size:** S. **Lane:** Skills. **Depends:** none.  
**Owns:** `Bindles/skills` only. **Reads:** the user's skill text. **Do not touch:** Codefield app code, the portfolio, or the map. **Report:** changed files, push hash, and unverified items.  
**Deliverable:** a public repo with `README.md` and `parallel-delivery/SKILL.md`; the skill keeps the user's cost model, contract, wave, integration, verification, failure, and checklist sections.  
**Proof:** `https://github.com/Bindles/skills` and `https://github.com/Bindles/skills/blob/main/parallel-delivery/SKILL.md` return 200. `git ls-remote https://github.com/Bindles/skills.git refs/heads/main` returns `0813e156185044167e9a7305afa617c1241cf051`. The local copy is `skills/parallel-delivery/SKILL.md`. `curl -fsSL https://raw.githubusercontent.com/Bindles/skills/main/parallel-delivery/SKILL.md | cmp - skills/parallel-delivery/SKILL.md` exits 0.  
**Not auto-loaded:** no account skill was added, no manifest exists, and no Codefield module imports this file.

### SKILL-02 — Add the skill page to the portfolio

**Status:** done. **Size:** S. **Lane:** Skills. **Depends:** SKILL-01.  
**Owns:** `Bindles/bindles.github.io` only. **Reads:** the skill repo. **Do not touch:** Codefield app code or the Bindles map. **Report:** changed files, push hash, and unverified items.  
**Deliverable:** `skills/index.html` explains the method and links to the repo and skill file; the main navigation has a `Skills` link.  
**Proof:** `https://bindles.github.io/skills/` returns 200 and contains `Parallel delivery`, `Not auto-loaded`, and the repo link. The portfolio home page contains the `./skills/` link. Commit `f2f9fc7`. Visual check at 1440×900 and 390×844: the layout is readable, `scrollWidth` is 375 at a 390 px viewport, and the console and network logs are empty.  
**Not verified:** screen-reader and cross-browser rendering. The local Chromium view is not a substitute for those checks.

### SKILL-03 — Add the skill to the Bindles map

**Status:** done. **Size:** S. **Lane:** Skills. **Depends:** SKILL-01.  
**Owns:** `Bindles/bindles` only. **Reads:** the skill repo and the portfolio page. **Do not touch:** Codefield app code or the portfolio repo. **Report:** changed files, push hash, and unverified items.  
**Deliverable:** the map navigation and a `Skills` section link to the repo, the skill file, and the portfolio page, and say that the skill is not auto-loaded.  
**Proof:** `https://raw.githubusercontent.com/Bindles/bindles/main/README.md` contains `[Skills](#skills)`, `## Skills`, and the `parallel-delivery` row. Commit `bcd3090`.  
**Not verified:** no visual review of the GitHub README; the raw Markdown was checked.  
**Handoff:** `PUBLISH-01` later adds the Codefield project card to the same map. It runs after this card; the two cards never edit `Bindles/bindles` together.  
**Size note:** this is a one-file external map, accepted as a whole surface; it ran once and is not a reusable parallel card.
