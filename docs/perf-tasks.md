# Performance task list — 12 December 2026

For the completed campaign retrospective, rules and dead ends, read [performance-playbook.md](performance-playbook.md) and [performance-playbook.json](performance-playbook.json).

Status: **performance pass 2 complete; the earlier card record is below**. This
page is the card table for the parallel delivery passes that implement the open
ranks in `docs/performance-ranking.md`.

Integrator: one actor owns the build, the measurement, and the integration pass.
Cards write only the source files named in `Owns`. No card runs `npm run build`,
because the build writes the shared `app/route-*` tree.

| Card | Owns (may write) | Reads only | Deliverable | Acceptance |
| --- | --- | --- | --- | --- |
| `startup` | `app/app.js` | `app/index.html`, `src/editor.js` | Non-visual Playground mounts run after first idle, not during the startup task | `node --check app/app.js` exits 0; Playground layout audit passes |
| `signature` | `app/signature.js` | `app/index.html`, `app/app.js`, the page HTML | The document-wide `MutationObserver` is gone; the same enhancements run from mount hooks and a bounded retry schedule | `node --check app/signature.js` exits 0; no `observe(document.body` remains |
| `paint` | `app/signature.css` | `app/index.html`, `app/*.js` | Below-fold panels skip paint until they approach the viewport | `node --check` not applicable; the browser layout audit stays green |
| `purge` | the route-index CSS sources in `app/index.html` (not `signature.css`) | `app/*.html`, `app/*.js`, `src/**` | Selectors that no page or script can match are removed, so the Playground ships less CSS | reported before/after bytes for the owned files; layout audit stays green |

Owner map: no path appears in two `Owns` rows. `signature.css` is in the core
bundle, the purge sources are in the route-index bundle, and `app.js` is the
Playground entry. The integrator alone folds them into `route-core.<HASH>.css`,
`route-index.<HASH>.css`, and the route bundles.

## Waves

- **W1** — `startup` (integrator), `signature`, `paint`, `purge`.
- **Integration** — read the delta, run `npm run build`, the unit suite, the
  layout audit, and `npm run perf:budget` on the combined tree.
- **W2** — only on a verified tree. Fix defects found in the integration pass.

## Outcome

| Card | Result | Evidence |
| --- | --- | --- |
| `startup` | Done. `mountSecondaryWorkspace()` builds the reader, studio shelf and reference drawer on intent | `node --check app/app.js` exit 0; layout audit `failed: []` |
| `startup-split` | Done. AI, practice and studio load on first intent; optional editor panels defer only in the Playground | `npm run perf:budget`: all six pass; boot JS 1.02 → 0.669 MB; long task 263 → 77 ms; 116/116 layout checks |
| `signature` | Done. Named mount hooks and four bounded retries replace the body-wide observer | `node --check app/signature.js` exit 0; zero `observe(document.body` matches |
| `paint` | Reverted. The three `content-visibility: auto` panels never skipped a painted pane | seven-sample A/B: Playground paint and layout flat within load noise; −501 B core CSS, −342 B Learn bundle; isolated Playground/Practice tree passes 116/116 layout checks |
| `purge` | Reverted. 61 dead rules cut 4,788 raw bytes but only 74 minified bytes, because the core shell sheet ships the same rules | `git checkout HEAD --` on the 15 owned sheets |

The startup-split follow-up did produce a timing change: the final five-sample
budget kept all six measures inside budget and cut the longest long task from
263 to 77 ms. The paint pass still has no timing claim; its two runs reported
393 ms and 444 ms of load. The budget guard exists so a later pass cannot make
this worse without failing.

## Done means

- `npm run build` is idempotent and the stale-file sweep leaves the tree clean.
- `npm run test:unit` passes.
- `npm run perf:budget` passes every measure in `docs/perf-budget.json`.
- The measured cold load is recorded in `docs/performance-notes.md` against the
  same machine, viewport, sample count, and build.

## Performance pass 4 — 15 December 2026

This pass continues the `parallel-delivery` board. One integrator owns the
build, the measurements and the integration pass. Cards write only the files in
`Owns`; no card runs `npm run build` or writes an `app/route-*` file.

| Card | Owns (may write) | Reads only | Deliverable | Acceptance |
| --- | --- | --- | --- | --- |
| `nav-shell` | `app/nav-lazy-pages.js`, `app/nav-lazy-motion.js`, `app/signature.js` | `app/app.js`, `app/index.html` | Page and motion enhancements load after the nav shell | `node --check` on the owned files exits 0; the shell still mounts on a cold load |
| `files-dialog` | `app/file-manager.js`, `app/file-manager-trigger.js`, `app/file-manager-dialog.js`, `app/lazy-workspace-file-shell.js`, `app/workspace-editor.js` | `app/workspace-library.js` | The Files trigger, dialog and workspace shell load on first use; `file-manager.js` keeps only the saved-file re-exports | `node --check` on the owned files exits 0; `node tools/check-files.mjs` passes; a close during load stays closed and Save/Import stay disabled until hydration |
| `editor-actions` | `src/editor.js`, `src/editor-lazy-actions.js`, `src/editor-lazy-find.js` | `src/completion.js`, `src/inference.js` | Editor actions and find load on first action; the editor paints without them | `node --check` on the owned files exits 0; the editor tests pass |
| `method-modal` | `app/lazy-app-method-modal.js`, `app/lazy-app-snippets.js` | `app/workspace-editor.js`, `app/method-info.js` | The method explorer modal and examples load when opened | `node --check` on the owned files exits 0; `node tools/playground-preview-check.mjs` passes |
| `css-split` | `app/index.html`, `tools/css-split.js`, `tools/build-routes.js`, `app/playground-phone.css` | `app/route-index*.css` | The index ships a desktop and full stylesheet behind one responsive loader | `node tools/layout-audit.js` passes; the split check loads the desktop sheet at 1440/1366 and the full sheet at 1512/390 |
| `nudge-360` | `app/free-ai-nudge.css`, `app/free-ai-nudge.js` | `app/projects.html` | The free-AI tip hides at 380 px so the 360 px header does not overflow | `node tools/check-files.mjs` passes at 360 |

No path appears in two `Owns` rows. Build output, shared route CSS, tests,
documentation and the measurement files belong to the integrator.

### Waves

- **W1** — the six cards above, dispatched in one flat call.
- **Integration** — take the pre-wave `git status` snapshot delta, run
  `npm run build`, the focused tests, the layout audit and the budget on the
  combined tree.
- **W2** — only on a verified tree; fix defects found in integration.

### Outcome — 15 December 2026

All six cards shipped. Integration fixed the 360 px header overflow, the Files
close-during-load lifecycle and inert controls, and the lazy-inference and
split-stylesheet test contracts.

| Card | Result | Evidence |
| --- | --- | --- |
| `nav-shell` | Done. Nav page/motion enhancements load after the shell | Boot graph 301.8 KiB; full suite 1,392/1,396 with 4 skipped |
| `files-dialog` | Done. Files trigger, dialog and shell load on first use; a close during load stays closed and Save/Import wait for hydration | `check-files` passed nine viewports, the dialog flow and the lazy close/loading checks |
| `editor-actions` | Done. Actions and find load on first action | Full suite; `check:core` 171/171 |
| `method-modal` | Done. Modal and snippets load when opened | `playground-preview-check` passed; rail 19/19 |
| `css-split` | Done. Desktop sheet 68,241 B brotli; full sheet 82,830 B | Layout audit 1,306/1,306; split check at 1440/1366/1512/390 |
| `nudge-360` | Done. The tip hides at 380 px | 360 px header no longer overflows |

Final budget on build `route-index.A00A5074DA.bundle.js`: load 355 ms, LCP
256 ms, heap 1.2 MB, transfer 171.8 KiB, 27 requests and a 122 ms longest long
task. Against pass 3 that is 1.23× faster load, 1.03× faster LCP, 2.42× lighter
heap, 2.33× lighter transfer and 2.15× fewer requests. The 5× target was not
reached. `build-repro-check` passed 40 routes / 119 files with two identical
builds. The separate method-explorer check now passes all five widths (120/120)
after the CSS split keeps the method-pane rules and the retired collapse
control is removed.

The full check and the measurements are recorded in
`docs/performance-notes.md` under “Lazy editor, Files dialog and responsive CSS
split”.

## Performance pass 3 — 14 December 2026

This pass continues the backlog board with the `parallel-delivery` skill. One
integrator owns the build, the measurements and the integration pass. Cards
write only the files in `Owns`; no card runs `npm run build` or writes an
`app/route-*` file.

| Card | Owns (may write) | Reads only | Deliverable | Acceptance |
| --- | --- | --- | --- | --- |
| `practice-boot` | `app/problems-v2.html`, `app/practice.js`, `app/field-study.css` | `app/practice-frame.css`, `app/practice-workspace.css` | The Practice shell paints at once; no `preparing-practice` visibility gate and no fixed 1.8 s fallback. The problem list keeps its own loading state | `node --check app/practice.js` exits 0; no `preparing-practice` remains in the owned files; `node --test tests/practice-completion.test.js tests/practice-resolver.test.js` passes |
| `learn-lazy` | `app/learn.js`, `app/learn.html` | `app/learning-board.js`, `app/recall-deck.js`, `app/learning-loop.js` | The path list (1,112 nodes) builds on the first open or search, not at boot. The five support stylesheets load only when a support panel mounts | `node --check app/learn.js` exits 0; `node --test tests/learn-initial.test.js tests/learn-navigation.test.js tests/learning-loop.test.js tests/learning-board.test.js` passes; the boot no longer calls `renderSidebar()` |
| `insights-wake` | `app/insights-panel.js` | `app/workspace-editor.js`, `app/index.html` | The 180 ms input re-render is skipped while the panel is hidden or offscreen, then runs once when it becomes visible | `node --check app/insights-panel.js` exits 0; `node --test tests/insights-overview.test.js` passes; the observer disconnects in `destroy()` |
| `files-maps` | `app/file-manager.js` | `app/workspace-library.js` | Folder paths and entries are mapped once per library snapshot; the folder select and file rows stop walking parents per item | `node --check app/file-manager.js` exits 0; `node --test tests/shared-files.test.js` passes |

No path appears in two `Owns` rows. Build output, shared route CSS, tests,
documentation and the measurement files belong to the integrator.

### Waves

- **W1** — the four cards above, dispatched in one flat call.
- **Integration** — take the pre-wave `git status` snapshot delta, run
  `npm run build`, the focused tests, the Practice/Learn browser checks, the
  layout audit and the cold-load benchmark on the combined tree.
- **W2** — only on a verified tree; fix defects found in integration.

### Outcome — 14 December 2026

All four cards shipped. Integration found one regression: the first lazy Learn
build removed the track rows from the closed path dialog, so the core reading
completion check could not update their counts. The fix moved the build to an
idle callback with a 300 ms timeout instead of removing it from the page.

| Card | Result | Evidence |
| --- | --- | --- |
| `practice-boot` | Done. The shell paints at once; no `preparing-practice` gate or 1.8 s fallback | Body has no gate class, shell `visibility: visible`, 60 rows, editor mounted; core 171/171 |
| `learn-lazy` | Done. Path list builds after first paint; three support sheets moved to a deferred link | 254 links and 17 groups after idle; modal handler 21 ms; deferred sheet 42,881 B off the 443,667 B total; Learn LCP 348 ms |
| `insights-wake` | Done. Input re-render skips when hidden and runs once on return | `node --check`; 6/6 overview tests; observer disconnected in `destroy()` |
| `files-maps` | Done. One id-to-entry/path map per library snapshot | `node --check`; `tests/shared-files.test.js` 1/1 |

The full check and the measurements are recorded in
`docs/performance-notes.md` under “Practice boot, Learn path and support CSS”.

## Performance pass 2 — 13 December 2026

This pass uses the `parallel-delivery` skill. The integrator owns the build,
the measurements, and the integration pass. Cards write only the source files
in `Owns`. No card runs `npm run build` or writes an `app/route-*` file.

Baseline on the same machine: 1440×900, cold profile, service worker disabled,
three samples per route, `tools/cold-load-benchmark.mjs` with a 2,000 ms settle.

| Route | Load (median) | LCP (median) | Heap (median) | Transfer | Longest long task |
| --- | ---: | ---: | ---: | ---: | ---: |
| `/app/` | 547 ms | 280 ms | 2.23 MB | 351.6 KiB | 193 ms |
| `/app/learn.html` | 457 ms | 684 ms | 2.60 MB | 495.4 KiB | 242 ms |
| `/app/problems-v2.html` | 445 ms | 836 ms | 2.94 MB | 533.5 KiB | 309 ms |
| `/app/problem-trails.html` | 628 ms | 428 ms | 5.64 MB | 324.4 KiB | 401 ms |
| `/app/learning-paths.html` | 700 ms | 728 ms | 1.98 MB | 378.8 KiB | 612 ms |

### Cards

| Card | Owns (may write) | Reads only | Deliverable | Acceptance |
| --- | --- | --- | --- | --- |
| `boot-problems` | `app/problems-v2.html` | `app/practice.js`, `app/field.css` | The Problems 2.0 shell paints without a full-page boot overlay; no content is hidden behind `cf-booting` | `grep` finds no `cf-booting` or `cf-boot` in the owned file; `node --check app/practice.js` exits 0 |
| `boot-learn` | `app/learn.html` | `app/learn.js`, `app/field.css` | The Learn shell paints without a full-page boot overlay; the optional reveal call stays safe | `grep` finds no `cf-learn-booting` or `cf-learn-boot` in the owned file; `node --check app/learn.js` exits 0 |
| `trails-catalog` | `app/problem-trails.js` | `app/problem-trails.html`, `app/catalog.json` | The catalog JSON and legacy path data load when the catalog is near the viewport or used, not during first paint | `node --check app/problem-trails.js` exits 0; no static import of `learning-paths-data.js` or `learning-paths-extra.js` remains; the tracks and lesson panel still render on a cold load |
| `paths-support` | `app/learning-paths.js` | `app/learning-paths.html`, `app/learning-board.js`, `app/recall-deck.js`, `app/learning-loop.js` | The below-fold recall deck, learning loop and study board load and mount when the support section approaches the viewport; `?recall=1` still opens the deck immediately | `node --check app/learning-paths.js` exits 0; no static import of the three support modules remains; the path stages still render on a cold load |
| `reference-manual` | `app/language-reference.js` | `app/language-reference.html`, `app/language-manuals.js` | The field-guide and method-index data load when a Codefield manual page opens, not with the reference shell | `node --check app/language-reference.js` exits 0; no static import of `language-manuals.js` remains; a manual page still renders after the lazy import |

No path appears in two `Owns` rows. The build output, the shared route CSS, the
test suite and the measurement files belong to the integrator.

### Waves

- **W1** — the five cards above, dispatched in one flat call.
- **Integration** — read the delta against a pre-wave `git status` snapshot,
  run `npm run build`, the focused tests, the layout audit and the five-route
  benchmark on the combined tree.
- **W2** — only on a verified tree; fix defects found in integration.

### Acceptance for integration

- No out-of-bounds path in the wave delta.
- `npm run build` leaves the tree clean on a second run.
- The focused route tests pass and the affected routes render on a cold load.
- The five-route table is rerun with the same method; record load, LCP, heap,
  transfer and longest long task. A change is a win only when the number moves
  outside the run-to-run range.

### Outcome — 13 December 2026

Four cards shipped. `reference-manual` was rejected during integration: the
reference route's `boot()` opens the field guide by default, so the manual data
was already part of the first paint. The lazy import did not remove a request,
and `app/language-reference.js` was reverted to `HEAD`.

| Card | Result | Evidence |
| --- | --- | --- |
| `boot-problems` | Done. The Practice shell paints without the overlay | no `cf-boot` or `cf-booting` node; `practice-shell` visible, 0 boot nodes, no console errors; LCP 836 → 640 ms |
| `boot-learn` | Done. Learn paints its shell and lesson without the overlay | 0 boot nodes; shell and lesson text ready within one second at 1440×900 and 320×568 (`tests/learn-first-paint-browser.test.js`); LCP 684 → 518 ms |
| `trails-catalog` | Done. The catalog and legacy path data wait for the catalog section | no static import of `learning-paths-data.js` or `learning-paths-extra.js`; before scroll: `Loading catalog…`, 0 rows, no catalog request; after scroll: 4,115 matches, 40 rows, 4 summary cards; `?browse=1` loads immediately; load 628 → 525 ms, heap 5.64 → 3.31 MB |
| `paths-support` | Done. Recall, loop and study board mount when the support section approaches | no static import of the three support modules; 0 children before scroll; after scroll: 1 recall child, 2 loop children, 1 study child; `?recall=1` opens the deck and removes the query parameter; load 700 → 421 ms, LCP 728 → 450 ms |
| `reference-manual` | Rejected. `boot()` defaults to the manual page, so the manual chunk is first-paint data | file restored to `HEAD`; no measurement claim |

Measured on the integrated tree, 1440×900, cold profile, service worker
disabled, 2,000 ms settle. Baseline: three samples per route. After: four
samples so the first sample could warm the new compressed assets. Load, LCP and
heap are medians; transfer and resources are medians; longest long task is the
worst sample. Heap is the benchmark's post-GC value. LCP ranges (before →
after): index 264–280 → 268–304 ms; Learn 676–724 → 512–572 ms; Problems
676–840 → 624–664 ms; Trails 424–448 → 236–264 ms; Paths 700–732 → 440–456 ms.

| Route | Load | LCP | Heap | Transfer | Resources | Longest long task |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `/app/` (control) | 547 → 506 ms | 280 → 284 ms | 2.23 → 2.23 MB | 351.6 → 351.6 KiB | 51 → 51 | 193 → 204 ms |
| `/app/learn.html` | 457 → 470 ms | 684 → 518 ms | 2.60 → 2.58 MB | 495.4 → 497.6 KiB | 64 → 66 | 242 → 249 ms |
| `/app/problems-v2.html` | 445 → 413 ms | 836 → 640 ms | 2.94 → 2.93 MB | 533.5 → 533.6 KiB | 85 → 85 | 309 → 263 ms |
| `/app/problem-trails.html` | 628 → 525 ms | 428 → 258 ms | 5.64 → 3.31 MB | 324.4 → 172.8 KiB | 31 → 29 | 401 → 251 ms |
| `/app/learning-paths.html` | 700 → 421 ms | 728 → 450 ms | 1.98 → 1.38 MB | 378.8 → 263.5 KiB | 36 → 33 | 612 → 279 ms |

The index is the control and stayed flat. Learn's claim is the 166 ms LCP cut;
its load moved +13 ms inside the overlapping baseline range. Problems' claim is
the 196 ms LCP cut; its load range also overlaps, so the pass does not claim a
load win there. Its LCP ranges also nearly touch—840–676 ms before and 624–664
ms after—so the 196 ms median cut is directional. The Trails and Paths load
ranges do not overlap: Trails went
628 → 525 ms with 2.33 MB less heap and 151.6 KiB less transfer; Paths went
700 → 421 ms with 0.60 MB less heap and 115.3 KiB less transfer.

The final five-sample budget on build `route-index.C8A7018E9C.bundle.js` kept
all six measures inside budget: load 220 ms, LCP 132 ms, heap 2.2 MB, transfer
351.6 KiB, 51 resources and a 94 ms longest long task. That run is faster than
the four-sample A/B table, so the table above is the comparison; the budget run
is the guard.

Checks on the integrated tree: `npm run build` ran twice with the same output
and no stale files; the final build has 28 route entries, 177 JS files and 30
CSS files. The full unit suite passed 1,086 of 1,090 tests with 0 failures and 4
skipped. `tests/learn-first-paint-browser.test.js` passes at desktop and
phone sizes. A headless CDP check confirmed the Trails catalog and Paths support
triggers, and `?recall=1`; Learn, Problems, Trails and Paths had no console
errors. The layout audit passed 1,303 of 1,306 checks. The three failures are
narrow-width overflow checks at Practice 900×800 (`.panel-bar` clipped by 10 px
with its actions 15 px wider than the bar) and Playground 761×900 (`.panel` has
16 px of horizontal overflow). Waiver: those three checks are accepted for this
pass because no CSS changed; a layout pass owns them. The audit review also
added an honest Learn loading state, a retry notice for a failed support chunk,
a catalog retry button and a parallel catalog fetch.

## Performance pass 5 — 16 December 2026 (speed wave)

This wave uses progressive hydration, static critical CSS, lazy content chunks,
search/sort caches, ETag/304 route caching, service-worker cache v10 and editor
hotspot fixes. The integrator owned the build, measurements and integration;
parallel cards wrote disjoint source files. Work was done on the existing
uncommitted tree on `codex/iron-core`; no commit or push was made.

### Outcome

| Area | Result | Evidence |
| --- | --- | --- |
| Static shell and critical CSS | Done. `app/critical.css` is 8,719 B raw in `@layer cf-critical`; `app/index.html` is 38,251 B raw (9,172 B Brotli) with inline critical CSS, deferred template and boot loader; pre-hydration typing is visible (highlight hidden until hydration) and no width blocks first paint on the full sheet | Post-audit probe at 1440, 1920 and 390 px: no route CSS before intent, visible typing, typed text survives hydration, no console errors |
| Progressive hydration | Done. Full CSS and bundle load on first trusted intent or `load + 3500 ms`; focus and selection are restored across `.editor-preview-layout` | `tools/core-workflow.js` and `tools/layout-audit.js` send trusted arrival intent in `goto()` |
| Static cold-load budget | Done. Final build `route-index.6704856E2F.bundle.js`: 73 ms load (range 68–74), 92 ms LCP (92–96), 0.56 MB heap, 14.3 KiB transfer including the navigation document (14,633 B), 4 resources, 0 ms long task | `node tools/perf-budget.mjs --run --samples 5` 6/6 pass on tightened limits; `tools/cold-load-benchmark.mjs` now counts the document; raw data `.cache/perf/cold-load.json` |
| Lazy content and caches | Done. Content and method-guide modules load on demand; catalog, practice and shared-completion reuse normalized fields and bounded query caches; server route-body cache/ETag/304, SW v10 and boot warming | `node tools/boot-graph.mjs`: 30 boot files, 264.9 KiB minified; focused tests pass |
| Catalog bundle fix | Done. `app/field-problems.js` stores explicit solver names; minified `fn.name` had become `$` and failed problem identifier validation | `node --test tests/problem-sdk.test.js tests/original-problems.test.js tests/learning-pack.test.js` pass; core picker check passes |
| Editor hotspots | Done. Listener cleanup, lazy editor actions and bounded indent cache | Covered by the unit and core checks |

### Checks and limits

The final checks passed: `check:core` 177/177, layout audit 1,315/1,315,
`tests/route-build.test.js` and the focused problem tests. An earlier full unit
run in this wave passed 1,422 of 1,427 tests (4 skipped, 1 failure in
`tests/learn-first-paint-browser.test.js` at 320×568 under suite contention);
its isolated rerun passed 1/1.

The post-audit pass made pre-hydration typing visible (`#cbd5e3` textarea text,
static highlight hidden until hydration), deferred the full design sheet at
every viewport by removing `document.write` from the responsive split, and
corrected `tools/cold-load-benchmark.mjs` to include the navigation document
in transfer. A probe at 1440, 1920 and 390 px confirmed no route CSS before
intent, visible typing, preserved typed text and the right stylesheet after
hydration, with no console errors. `check:core` (177/177) and
`tests/route-build.test.js` (4/4) passed again after these fixes.

The 5× load/heap/transfer result is for static first paint. A forced
hydrate-on-load probe measured 70 ms load, 388 ms LCP, 1.14 MB heap, 156.5 KiB
transfer, 27 resources and a 105–132 ms long task, so the fully hydrated app is
about 2.5× lighter, not 5×, and its LCP is slower than the old baseline. The
budget measures the static shell; both sets of numbers are recorded in
`docs/performance-notes.md`. No commit or push was made.

The same-day polish pass rewrote `app/critical.css` (20,081 B raw) so the
static shell mirrors the hydrated cockpit on desktop, tablet and phone. It
removes the pre-hydration `studio-layout.js`, manifest and external favicon
requests (inline SVG data URI icon; studio layout and manifest load after
hydration), keeps the full route stylesheet on `media="print"` until
activation, and wraps hydration in `document.startViewTransition` where it is
supported (150 ms cross-fade on desktop and tablet; 1 ms at 699 px and below
and under reduced motion, so the phone does not show a double-exposure ghost).
First paint now requests 0 subresources and transfers 11.7 KiB including the
document (11,951 B in the probe, down from 14,633 B and 4 subresources); the
five-sample budget passed 6/6 with 173 ms load, 212 ms LCP, 0.56 MB heap and
0 ms long task on build `route-index.F164139CF1.bundle.js` (the gate now reads
the build from the boot script's `data-bundle` attribute instead of printing
`unknown`). Timings moved with this busy local machine and are not a speedup
claim; the byte and request counts are the stable comparison. Hydrated pages
now fetch one route CSS file instead of three: the dynamic route link marks
`data-core-sources` and its `data-sources` list so `core-foundation.js` skips
the duplicate `core-foundation.css` and `playground-cockpit.css` fallbacks,
and the unused runtime layer-order style element was removed. Loaded route
sheets stay in place during a media change, which keeps the cascade layer
order and fixes the 1024 px value-history layout. The boot script now waits
for the stylesheet for the current viewport, including when the viewport
changes during a pending load, and replays a first tap on the static
`Run code` control on the hydrated `#run` button. Local probes verified both
fixes. Core workflow passes 177/177, layout audit 1,315/1,315, route and PWA
tests 10/10, and the build converges on two identical `app/index.html` hashes.
The phone Result tab now stretches across the result rail, so the full layout
audit covers that label. Details are in `docs/performance-notes.md`. No commit
or push was made.

The final same-day pass simplified `app/critical.css` typography to one weight,
four sizes and two families (19,864 B raw, later trimmed to 16,812 B) after a cold-cache layout probe
showed font setup was the main first-layout cost; layout fell from about
143–153 ms to 42.5 ms median and load from 173 to 70 ms. Deferred shell markup
moved to `app/index-deferred.tpl` (11,424 B) and mounts through
`app/index-shell.js` (`mountShell`), so `app/index.html` is 39,597 B raw
(9,200 B Brotli) and transfer is 9.3 KiB (9,500 B) with 0 subresources. The
runtime route link no longer duplicates the `data-sources` list;
`signature.js` and `core-foundation.js` check explicit link markers only.
`docs/perf-budget.json` limits were tightened to 130 ms load, 170 ms LCP, 1 MB
heap, 12 KiB transfer, 4 resources and 80 ms long task; the five-sample run
passed 6/6 on build `route-index.AB5888ACC1.bundle.js` with 70 ms load, 100 ms
LCP, 0.56 MB heap, 9.3 KiB transfer, 0 subresources and 0 ms long task.
Flicker probe measured 182 ms hydration, 0.021 CLS and one route CSS; hydration
trace shows repeated style recalculation/layout as the next target. Checks:
core workflow 177/177, layout audit 1,315/1,315, route and PWA tests 11/11,
first-tap/resize and hydration probes pass, two builds give identical
`app/index.html` hashes. Transferable lessons for Rust hot reload, including a
mapping to HV01, are in `docs/hot-reload-playbook.md`; details are in
`docs/performance-notes.md`.

The final 16 December pass made the Playground lighter again. Hidden
pre-hydration markup moved to `app/index-deferred.tpl` and mounts through
`app/index-shell.js`, cutting `app/index.html` from 39,529 B to 32,233 B raw
(Brotli q11 9,200 → 7,642 B). `tools/css-lazy-split.js` now splits purged
Playground CSS into an initial sheet (350,032 B raw / 48,060 B Brotli) and a
late sheet (106,162 B / 18,794 B) loaded by `window.__cfRouteStyles.ensureLazy()`
only when a gated feature or idle module runs; eager `.compact-error` rules stay
in the initial sheet. Manifest injection moved to hydration + 1500 ms, keeping
the manifest and icon out of the hydration window. Audit fixes make loaded late
links switch immediately on a resize round-trip, remove failed links for retry,
and remove the static `brain.js` import from `app/ai.js`. Cold-load budget on
build `route-index.CBDCCC5518.bundle.js`: 6/6 pass with 63 ms load, 96 ms LCP,
0.56 MB heap, 7.8 KiB transfer, 0 subresources and 0 ms long task (previously
70/100 ms, 9.3 KiB). Cold hydrated probe: 24 resources / 146,185 B vs 26 /
172,916 B (CSS 48,360 vs 63,013 B), 0.021 CLS, no late sheet requested;
hydration 184 ms. Checks: core workflow 177/177, layout audit 1,315/1,315 on the
final tree, route/PWA tests 11/11, hydration/first-tap/resize/View Transition
and lazy-loader probes pass, two builds converge on identical `app/index.html`
sha1 `6e8b4e1b9af2ab963721a2e2e0bc27cb73561991`. Local headless only; details are in
`docs/performance-notes.md`.
