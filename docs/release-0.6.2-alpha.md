# Codefield 0.6.2-alpha — cockpit notes

This release is about the moment after the code runs. The workspace had the features; this pass made the run, the method explorer, and the surrounding controls agree.

## 18 December 2.0 update

- **One learning graph and evidence ledger.** `app/learning-graph.js` defines 16 Stage 0–2 concepts with prerequisites and seven evidence levels. `app/learning-evidence.js` records prediction, recall, trace and practice results in the existing learner ledger with duplicate-safe IDs. See [the 2.0 implementation contract](./codefield-2.0-implementation.md).
- **Prediction lock, Today and Recall v2.** Learn mounts a prediction lock for `values-types` and `arrays-loops`, with fresh evidence on a later retry. The Today panel names a weak-concept next action. Evidence-derived Recall cards carry lesson links and close after a later passing check.
- **Trace disclosure, hint ladder and measurement.** Trace Walkthrough separates Now, State and Model with a screen-reader summary. `app/hint-ladder.js` adds a deterministic four-level hint ladder. `app/learning-measure.js` exports a local JSON learning report.
- **Open Learning Pack v2 and three packs.** The SDK and CLI accept versions 1 and 2 and validate concepts, steps, trace fixtures, practice, hints, projects, media, reviews and variants. The reference `learning-loop-v2`, `BookBot` and `Fix-It Pack` validate; the CLI runs expected-output trace fixtures in the local runtime.
- **Checks and limits.** Full unit suite: 1,903 tests (1,899 passed, 4 skipped, 0 failed) on the combined tree. Final focused suite after fixes: 158/158. Build: 28 route entries, 389 JS files (10,911 KiB), 33 CSS files (5,267 KiB). All 8 pack trace fixtures pass and `node tools/claims-check.mjs` passes. The browser journey gate passed 6/6 steps before the final fixes; a later full-suite/browser rerun hit a full system drive (0 bytes free), so those runs are not a final-tree pass. Honest gaps: packs are not in the default Learn catalog, the native adapter drops v2 `steps`/`traceFixtures`, Today passes no active project, the hint ladder is not wired into the coach UI, and Project Studio, visual SQL/Git/HTTP models, Tier B trace and Stage 3–8 content remain open.

## 16 December update

- **The Playground paints a static shell first.** Inline critical CSS mirrors the hydrated cockpit with one UI weight and four sizes (16,812 B raw); first paint requests 0 subresources and transfers 7.8 KiB including the document. Hidden markup lives in `app/index-deferred.tpl` and `app/index-shell.js`, the app hydrates on first intent or a fallback timer, and the full route sheet plus late CSS load after hydration. The final cold-load budget on build `route-index.94BB4E7749.bundle.js` passed 6/6: 73 ms load, 108 ms LCP, 0.6 MB heap, 7.7 KiB transfer, 0 resources and 0 ms longest long task. See [the performance notes](./performance-notes.md).
- **Typing and editor checks are faster.** The linear line painter in `src/editor-paint.js`, cached gutter/layout reads, completion fast rejects and one-frame value/preview coalescing cut the 144-key mean from 6.2 to 1.0 ms per key and the 90-line draft median from 28.4 to 5.2 ms per key. See [the performance notes](./performance-notes.md).
- **More repeat work is cached.** The service worker treats `route-chunk-*.js` as cache-first assets and warms current boot chunks once; Brotli sidecars serve current route/HTML first requests; and normal Practice LeetCode API reads now use `private, max-age=300` (list) and `private, max-age=900` (problem) while `refresh=1` and `live=1` stay `no-store`. On local Fast 3G, Practice repeat subresources fell 20.0 → 2.1 KiB and repeat LCP 836 → 528 ms in a 3-sample rerun.
- **Learn's deferred Study tools load on open.** The deferred CSS (8.1 KiB Brotli) and the recall deck, learning loop and study board mount when Study tools opens, or immediately for `?recall=1` (which now opens the disclosure). The Learn cold probe fell from 84 → 82 resources, 427.3 → 370.8 KiB including the document and 4,225 → 1,660 DOM nodes. The ten-step audit and follow-up records are in [the performance playbook](./performance-playbook.md).
- **Learn and Practice stop parsing panels they have not opened.** The active-editor registry moved to `src/active-editor.js`; the Library drawer/catalogue, Learn Study boards and checkpoint replay, Practice solution compare, strict-review engine and failed-run guidance load on first use, while Practice briefing labels and solution filenames use small leaf helpers. Same-tool boot graphs fell from 645.3 KiB / 27 files to 413.2 KiB / 19 files on Learn and from 790.2 KiB / 31 files to 609.9 KiB / 28 files on Practice; cold transfer fell 345.8 → 327.6 KiB and 472.8 → 462.9 KiB in 3-sample runs, with Library, Compare, Strict review and replay probes passing with 0 errors. Audit follow-ups hardened those lazy paths: Compare closes and answers Escape while loading and shows Try again on failure; the Library trigger keeps working until init succeeds and shows a retry status; Strict review, checkpoint replay and failed-run guidance report load failures and reject stale async results.
- **Portable backup and damaged-export checks.** `app/backup.js` writes v2 backups with a CRC32 checksum and excluded-data list, keeps v1 import, and damaged exports fail behind an import guard with clearer rejection messages. Browser round-trip and tampered-file checks pass; cross-browser and full path/version/pin round-trips remain open.
- **Pre-update snapshot saved and repaired.** The workspace snapshot `snapshots/codefield-freebuff-site-2026-12-16` holds 295 verified HTTP 200 responses (294 unique files; 62 HTML, 160 JS, 46 CSS; 20,414,519 response bytes) from the previous live deployment; 37 zero-byte bogus 404 entries from the first crawl were removed and the crawler fixed. The old 28-URL sitemap did not include `/app/program-board`, so it was not captured pre-update; the new deployment serves it (200) and the new sitemap has 29 URLs.

Checks on the final build: 28 route entries (349 JS files / 10,409 KiB; 33 CSS files / 5,135 KiB); full unit suite 1,457 tests (1,453 passed, 4 skipped, 0 failed); `check:core` 177/177; Learn first-paint browser test passed in isolation; layout audit 306/306 on Learn, Playground and Practice across 17 sizes; targeted lazy/metadata tests 48/48; `sites:check` 37/37; playbook tests 7/7; runtime registry 11 offered / 0 errors; and the final static cold-load budget 6/6 on `route-index.94BB4E7749.bundle.js` (73 ms load, 108 ms LCP, 0.6 MB heap, 7.7 KiB transfer, 0 resources, 0 ms longest long task). The stale runtime-registry parser now reads `app/index-deferred.tpl`; the live site target is `https://codefield.freebuff.site` (existing Codefield site `9728b7a6-4a60-4497-bd8a-2f0f389fd8fb`, preview `https://codefield-y3obq4-preview.freebuff.site`). Local headless results unless a deployed-site check is named; the full release gate was not rerun. The 16 December first wave deployed preview `14f0a81d-4adf-4c04-a469-271a0a5d129c` and production `4bf44c79-7e43-40ba-bd7d-27e587cb413e`; the earlier lazy-import wave deployed preview `ba97b5b8-8cae-49ca-8461-d4f42a184b4b` and production `4375d8df-ccb8-496b-9cce-c7f636cf6e9d`. The post-audit lazy-import build staged 1,114 public files (34.4 MiB, local runtime cache excluded; `sites:check` 37/37) and deployed preview `0b18c966-d024-4f0b-8c76-eee85e90ba2b` (request `6f2c1d7e-9a4b-4c73-8e1f-2b5a7d9c3f10`, 22:27 UTC) then production `76b05db0-e3ee-4415-afac-d08724973ca5` (request `b8e4a2c1-5d3f-4a96-9c7b-1e2f3a4b5c6d`, 22:27 UTC); production inspect reports published; preview /app/ returned 200 with the same index bundle. Live smoke passed 28/28: `/` and `/app` redirect 308 to `https://codefield.freebuff.site/app/`; `/app/` 200 with `route-index.94BB4E7749.bundle.js` and canonical origin; `/app/learn.html` and `/app/problems-v2.html` redirect 308 to clean URLs `/app/learn` and `/app/problems-v2`, which serve `route-learn.4DD89FA574.bundle.js` + `route-learn.92D20BA472.css` and `route-problems-v2.757F630AE9.bundle.js` + `route-problems-v2.25AC6B0C7E.css`; new index, Learn and Practice JS/CSS and `route-index-late.F5DEB33853.css` 200 with immutable caching; old `route-index.0F323DAA72.bundle.js`, `route-learn.68BC7DF865.bundle.js`, `route-problems-v2.E48C779315.bundle.js`, old Learn/Practice CSS and earlier bundles 404; all 89 dynamic route-chunk refs from the live Learn/Practice bundles 200; `/healthz` ok; `/robots.txt` allow plus production sitemap; `/sitemap.xml` 29 URLs with `lastmod` 2026-12-16; `/app/program-board` 200; `/app/roadmap/` 200 with the DB06 backup marker. See [the handoff](./next-work-handoff.md).

## 15 December update

- **Explore keeps values and methods visible.** The Playground keeps value history and method peek in Explore at 900 px and wider: 900–1279 px places history and peek side by side under the full-width code editor; 1280 px and wider uses history | code | peek. Write, closed peek (`[hidden]`) and widths below 900 px stay hidden. The frame layer in `app/workspace-frame.css` is the one owner; dead hide rules were removed from the older stylesheets. Five profiled stylesheets dropped from 451,274 to 444,941 bytes; built CSS dropped 5,153 bytes (`route-index-full`), 3,604 bytes (`route-index` split), 87 bytes (`route-index-deferred`) and 4,160 bytes (`route-learn`).
- **Compiler status and inline error lines.** Shared run output and Playground history show `Compiled · N ms` / `Cached build · N ms`, and the editor marks every failing line. `errorLinesFor` moved to `app/error-lines.js`; Voice, Learn and Practice import the leaf, and only one built chunk carries the function. Voice, Learn and the learning lab no longer load the compact-error chunk group (15,624 bytes across 4 chunks, down 455 bytes).
- **One run lifecycle for Voice, Learn and Practice.** `app/run-lifecycle.js` emits start, settle/error, cancel and selection events. A stale checkpoint run cancels when the lesson or code changes, a wrong Learn answer still reports execution success (`ok`), and a thrown Practice judge settles as an error.
- **Lighter startup and a responsive CSS split.** Nav page/motion enhancements, the Files dialog and workspace shell, editor actions/find, and the method modal and snippets load on first use. `tools/css-split.js` splits the index stylesheet into desktop (68,241 B brotli) and full (82,830 B) sheets behind one loader. On the final build, a five-sample local cold-load budget passed all six measures: median load 467 ms (limit 520 ms), LCP 280 ms, heap 1.2 MB, transfer 161.4 KiB, 28 requests, and longest task 153 ms. Against the previous recorded pass, heap, transfer and requests fell by roughly 2–2.5×; load stayed near the earlier pass and the 5× target was not reached. See [the performance notes](./performance-notes.md).
- **The Practice statement column folds.** The shared `app/collapsible-tab.js` helper folds the statement from 761 px up into a 44 px rail, remembers the choice, and keeps the Study/Code switch below that width. `node tools/collapse-tabs-check.mjs` covers the statement and the no-collapse contract for the Method explorer.

Checks on this pass: build passed with 28 route entries (320 JS files, 31 CSS files); the full unit suite passed 1,415 tests with 1,411 passing, 0 failing and 4 skipped; `check:core` passed 177/177 (Explore at 900, 1024, 1279, 1280 and 1440 px, closed peek and marker reuse); the layout audit passed 1,315/1,315; the Voice/Learn/Practice browser check passed; the final-build cold-load budget passed all 6 measures; Playground preview, collapse tabs, Playground rail (19/19) and practice rail passed; `check-files` passed; and two clean builds matched (40 routes, 119 files). These are local headless results, not a real-phone or hosted release run.

## 12 December update

- **Learn first paint.** `app/learn.html` carries a generated conditional `modulepreload` map for the saved path, the Rust entry point, and the full pack graph. An early inline preload script chooses the track from the URL and saved state; `app/learn-initial.js` applies the same rule to the first lesson. A focused browser test opens Rust Learn at 1440×900 and 320×568 and fails above 1,000 ms.
- **Account sync.** One email link signs in and syncs Playground drafts and named versions. Saves always write to the browser first; a per-item queue retries after an offline session. The browser talks to one Supabase table with a public publishable key; row-level security keeps rows private, and a last-write-wins function rejects older uploads. Signing out keeps the local copy, and a browser with another account's sync data pauses instead of uploading it. The static public site needs no account server. See [the account sync guide](./account-sync.md).
- **Program Board.** `app/program-board.html` attaches up to eight pure scripts to one source value, runs each step on every edit, stops on a failed guard, and copies the pipeline as pseudocode. Four presets cover request, order state, number branch, and retry. The model and code renderer are tested without a browser.
- **Compact errors.** Run failures render as one card with the code, a line and column that jump to the editor, the source line, and one short help line. The full diagnostic stays under a disclosure.
- **Phone workspace.** The Playground keeps a 60/40 editor/result split from 360 to 699 px. The live result is the default, a Live / Methods switch opens the explorer, code is 14 px at 430 px and below, and the compact gutter keeps three-digit line numbers inside the code column. The small-phone acceptance cards pass 28/28 and 29/29, the focused focus/layout probe passes 133/133, and the full layout matrix stays at 1,261/1,261. Safe-area and soft-keyboard work remains queued.
- **iPhone install.** On first open, a banner says **Install Codefield**. **Add** opens the Safari steps: Share → Add to Home Screen. **Not now** snoozes it for 30 days; the More menu keeps **Add to Home Screen** as the fallback and gives screen readers an “Install available” label. iOS Chrome, Firefox, and Edge get a **Use Safari** path with **Copy link**. The banner is hidden in standalone mode. Checked in Edge with an iPhone user agent at 390×844: the banner mounted automatically, had 44 px controls, no horizontal overflow, worked on Learn and Practice, persisted dismissal, and returned focus to More. A physical-iPhone check is still open.

## Account sync final — 13 December 2026

The first pass mixed a local server email-code API with the browser sync client. This pass makes the browser use one path and keeps the old local API for existing local clients.

- **One browser sign-in path.** The browser uses a Supabase email link and the public publishable key. The old `/api/account` and `/api/sync` routes and `server/account.js` remain for local clients that already call them; the current sheet does not call them. Do not mix the two stores.
- **One small data shape.** The account stores only `playground.draft.<language>` items and `playground.versions`. A batch is limited to 100 items, one value to 512 KiB, and a batch to 900 KiB.
- **One ownership rule.** Row-level security limits every row to `auth.uid() = user_id`. The push function is `security invoker` and applies last-write-wins on `updated_at`.
- **One local-first flow.** Every save lands in this browser first. The queue retries after offline, sign-out, or a failed request. A different account pauses rather than receives another learner's queue; **Use this browser for this account** clears the old queue after a confirmation if the learner chooses to switch.
- **One clear boundary.** The account code loads after idle, a draft change, or a link return. The editor first paint does not wait for it.

Setup, privacy, limits, and the manual check are in [the account sync guide](./account-sync.md). The transport and core tests use a fake endpoint and do not send email.

Checks on this pass: the account test files pass 15/15; the full unit suite passes 1,095 of 1,099 tests with 0 failures and 4 skipped; the build and stage complete; the Worker check passes 37/37; and a headless DOM check finds the Sync button and the email-link copy, with no old “10 minutes” claim.

## Playground

- The method explorer now stays on the receiver while completion is open. Typing `word.ch` keeps `String` methods visible and centers `chars` in the list.
- Accepting `chars` keeps the reader on `String#chars`, even though the result is an `Array`.
- Auto-run maps simple programs, not only loops and branches. `word.chars` gets a real Run Atlas.
- The Run Atlas and Live Result follow the same trace step instead of restarting at step zero.
- Short Atlas bands show a compact value line, or the value in the step header, instead of the false “No local values” note.
- The desktop code tools stay on one row. The full Download label remains on wide screens; narrower desktops use a compact icon.
- The desktop cockpit is taller. The editor and Code insights share the left column; Methods and Live Result run longer beside them. The full Run Atlas now snaps into the Live Result column, hidden behind an Auto-run / Run switch until the learner asks for it or starts a run. A successful run returns to Auto-run; a failed run keeps Run Output in front.
- The floating Brain pill no longer covers the Atlas on short desktop screens; Brain stays in the header.

## Learning and practice

- The live result, method path, and parent path keep the same step and owner through a run.
- The same fixes apply at 1440, 1366, 1024, and 390 widths. Medium and phone layouts keep their own structure.

## Method explorer proof

- The cockpit, six-row shortlist, method detail, browse-all modal, 900 px frame, 780 px frame, and 390 px phone sheet are captured in [the visual matrix](./method-visual-matrix.md).
- The five-width browser contract is in `tools/method-explorer-check.mjs`; it passes at 1440, 900, and 780, and the 390 px Browse-all dialog step remains open. The render budget is in `tools/method-render-budget.mjs`.
- The matrix is partial: a long-description state, the build hash, and reviewer sign-off remain open in `VISUAL-01`. Phone touch and screen-reader proof for the sheet is still open; the screenshots do not claim it.

## Hosting and performance

- The 15 pages that loaded the 37.8 KB workspace palette now load it only when Appearance or a saved light/custom theme needs it.
- The Playground loads its language runtime on the first editor keydown, editor focus, or Run, not on page paint.
- The Python reference worker releases its VM after a quiet minute, including after a failed lookup.
- The service worker registers after first paint and an idle window, and keeps the palette ready for offline Appearance.
- The production site adds `/robots.txt`, `/sitemap.xml`, and preview `noindex`.
- Content-hashed route bundles receive one-year immutable caching.
- HTML revalidates, so a new deploy is visible.
- The UI history gallery lazy-loads seven full-size captures with intrinsic dimensions.

Measurements and limits are in [the performance notes](./performance-notes.md).

## Checks (16 December update)

- Full unit suite: **1,457 tests, 1,453 passed, 4 skipped, 0 failed**.
- Build: **28 route entries, 349 JS files (10,409 KiB), 33 CSS files (5,135 KiB)**.
- `check:core`: **177/177**; Learn first-paint browser test: passed at 1440×900 and 320×568 on an isolated rerun; targeted lazy/metadata tests: **48/48**.
- Layout audit on Learn, Playground and Practice: **306/306** across 17 viewport sizes.
- Final static cold-load budget: **6/6** on `route-index.94BB4E7749.bundle.js` (73 ms load, 108 ms LCP, 0.6 MB heap, 7.7 KiB transfer, 0 resources, 0 ms longest long task).
- `sites:check`: **37/37**; runtime registry: **11 offered, 0 errors**; `tests/performance-playbook.test.js`: **7/7**.
- Learn follow-up probe: 84 → 82 resources, 427.3 → 370.8 KiB including document, 4,225 → 1,660 DOM nodes; Study tools open loads CSS and mounts the decks with 0 page errors.
- Practice local Fast 3G repeat: 20.0 → 2.1 KiB subresources, 78 → 80 of 87 cache hits, repeat LCP 836 → 528 ms (3-sample rerun; timings directional).
- Lazy-import wave: Learn boot graph 645.3 → 413.2 KiB (27 → 19 files), Practice 790.2 → 609.9 KiB (31 → 28 files); 3-sample cold transfer Learn 345.8 → 327.6 KiB (80 → 78 resources), Practice 472.8 → 462.9 KiB (90 → 89 resources). Probe opened Library (100 items), Compare (2 cards), Strict review (2 rows) and Learn replay (5 traced steps) with 0 page errors. Audit follow-ups added retry/error states and stale-result guards on those lazy paths and a metadata/filename consistency test, raising the unit suite to 1,457 tests.

## Checks (12 December update)

- Release gate: **100/100 READY**, exit 0.
- iPhone install: automatic banner at 390×844, 44 px controls, no horizontal overflow, 30-day snooze, More fallback, and Learn/Practice fit; a physical iPhone remains open.
- Layout matrix (12 December gate): **1,261/1,261** checks pass across 20 surfaces and five widths.
- Gate tests: **1,069 pass, 0 fail, 4 skipped**.
- UI history checks: **8/8**.
- Learn CLS: **0.053**.
- Normal 1440 measurements: default Learn loader clears in **359 ms** with **388 ms LCP**; arrays and loops **388 / 424 ms**; Rust **420 / 444 ms**.
- Throttled 150 ms / 1.2 Mbps: the selected pack starts at **174 ms** with the preload and **1,298 ms** without it. The loader clears at **1,491 ms** against **1,934 ms** with a saved Rust lesson, and **1,519 ms** against **1,944 ms** on the Rust URL.
- Result tabs: **35/35** checks pass at 1440, 1024, 780, 390, and 320.
- Motion mode: **22/22** checks pass at 1440 and 390.
- Method explorer: the browser contract passes at 1440, 900, and 780; the 390 px Browse-all dialog step remains open. The 100-row render budget passes; the seven captured states are in [the visual matrix](./method-visual-matrix.md).

These results are from local headless browsers. They do not prove real-phone, screen-reader, or security behavior; PWA install is checked in emulation only.

## Try it

<https://codefield.freebuff.site/app/> · [Program Board](https://codefield.freebuff.site/app/program-board) · [Launch story](../app/blog.html) · [Creation process](./creation-process.md)
