# How Codefield was made

Codefield is a local-first coding workspace that keeps the program visible while you learn, run, and practice. This document is the engineering story behind it: the constraints, the main loops, the parts that were hard, and the choices that made the result feel like one workspace instead of a pile of pages.

It is not a feature list. The [README](../README.md) covers what ships. This is how the pieces fit, and why they fit that way.

## The first constraint

The project began with a small, stubborn question: **what should a learner see while code runs?**

An output-only editor gives the answer after the interesting part has already gone. A full debugger gives every detail at once, which is excellent when you know what you are looking for and heavy when you do not. Codefield took the middle path. One beat of the program becomes the unit of attention: the active line, the values in scope, what changed, and what the next step will touch.

That choice shaped the architecture:

- The app must work without an account and without a server for the core loop.
- Recorded execution is the source of truth. The UI may summarize it, but it must not invent it.
- The editor, the lesson, the method explorer, and the run scene must share one model.
- Static hosting is a first-class target, not an afterthought.

## The build in six loops

### 1. Start with a dependency-free editor

`src/editor.js` is a plain browser editor: text input, line numbers, syntax highlighting, bracket pairing, indentation, find, selection, and completion. It has no framework runtime. The app can be served as static files, opened in a browser, and embedded without a build step.

`app/workspace-editor.js` turns that input layer into a workspace editor. It adds the method dock, value explorer, file tools, trace navigation, appearance controls, and the surfaces shared by the Playground, Learn, Practice, and the LeetCode panel. The goal is one editor with different layers, not one editor per page.

### 2. Run code where it can be seen

Ruby, JavaScript, and Python run in browser workers. The workers keep the main thread responsive and give each run a clear start, result, and stop point. The result is normalized before the UI sees it: output, error, value, observations, and timing have one shape.

Compiled languages are different. Rust, C, C++, and Go can use a local toolchain when one is installed. When it is not, the user can choose a remote execution service. The UI reports which path was used. Local browser workers are convenient, but they are not a security sandbox; this is stated in the product and in the README.

### 3. Make the trace canonical

The run scene is only as good as the trace below it. `app/record-trace.js` runs the instrumented program, parses the runtime output, and builds a normalized trace. `src/trace-normalize.js` is the boundary: raw observations become steps with a line, event, snapshot, and changes. The scene never parses raw output on its own.

The pieces are deliberately separate:

| Layer | Responsibility |
| --- | --- |
| Runtime worker | Execute and return output |
| `record-trace.js` | Instrument, run, parse, and build a trace |
| `trace-normalize.js` | Turn observations into canonical steps |
| `execution-scene-model.js` | Decide what one beat means |
| `execution-scene.js` | Draw that beat on a canvas |
| `live-insight.js` | Read the same beat as compact DOM |

This is why the Run Atlas and the live result can show the same step. They read one model. When they disagree, the bug is in the step hand-off, not in two separate animation systems.

### 4. Teach at the cursor

Autocomplete is the shortest path between “I know the idea” and “I know the method.” Codefield's completion uses local type catalogues, not a model call. For Ruby and Python, runtime methods can extend the catalogue where the workers can observe them.

The method explorer follows the highlighted suggestion. Its important rule is **receiver first**: if a learner types `word.ch`, the explorer stays on `String` and highlights `chars`. `chars` returns an `Array`, but the method belongs to `String`. Switching the list to `Array` too early hid the method the learner was actually choosing.

The same rule survives acceptance. After `word.chars`, the result is an array, but the method reader still says `String#chars` and explains that it returns an array of characters. The path chip carries the result type. The reader carries the truth.

The preview layer is intentionally bounded. It can show supported string, collection, and scalar transformations without executing arbitrary source. Guesses are labeled as guesses. The editor remains useful when inference stops.

### 5. Build a learning surface, not a course folder

Learn is a set of paths and tutorials built on the native content SDK. A tutorial has a predict → run → explain → apply loop, a runnable lab, a quiz, and a path position. A problem has examples, a starter, and a judge that can use the same editor. A path connects lessons and problems instead of listing them.

The learning layer adds:

- **Recall cards** from every quiz.
- **A local memory ledger** for reviews, failed cases, and checkpoints.
- **Next Best Action** that explains why a review or problem is next.
- **A mastery map** that says “Not started” when there is no evidence.
- **Rustlings Rebuilt** and a faithful Rustlings 6.5.0 port in the same workspace.

The content model is declarative. A pack can carry tutorials, problems, problem sets, and paths. Validation catches missing ids, broken references, and bad quiz answers before the UI sees them. The format is documented in [content-sdk.md](./content-sdk.md) and [learning-pack-format.md](./learning-pack-format.md).

### 6. Make the workspace feel like one place

The unified navigation, shared tokens, and common run rail came later than the features. They are not decoration. They reduce the cost of moving from a lesson to a problem to a reference page. The same editor and run stage mean a learner does not have to relearn the interface at every step.

The workspace now includes the Playground, Learn, Books, Web Lab, Practice, Programs, the Script Board, Voice, Language Reference, Algorithm Studio, Bug Hunt, Rustlings, and the living UI map. Book Studio imports a PDF or EPUB locally and keeps reading and code in one window. Web Lab previews a Sinatra or Rails app in the browser. Voice turns a small command language into editable code. Each surface is optional; the core loop stays the same.

## The cockpit pass

The final pass before launch was about consistency, not more surface area. Three problems were visible enough to slow a learner down:

1. **The method disappeared while choosing it.** The explorer switched to the result type too early. The fix was receiver-first browsing, a centered active row, and a clear “Choose a method” state instead of a Ruby error while the expression was incomplete.
2. **The run views disagreed.** The Run Atlas restarted playback at step zero after the live result had already selected the last beat. The fix was to stop restarting and seek the scene to the same step as the model.
3. **Short screens hid the values.** The compact band could not fit a value card, so it printed “No local values” even when the trace had a binding. The fix was a compact value line, and a value in the step header when even that line would not fit.

A fourth change was quieter: the desktop toolbar stays on one row. The full Download label remains on wide screens; narrower screens use a compact icon with a title. The floating help pill is hidden on short desktop screens because the header already exposes Brain and the pill covered the Atlas.

These are small changes. Together they remove the feeling that the cockpit is still a prototype.

## The December pass

The 12 December work was about the path into the workspace and the work that should survive leaving it.

- **Preload with a selected lesson.** The build writes a conditional `modulepreload` map into `learn.html` for the saved path, the Rust entry point, and every lesson track. The inline preload script chooses the track, and `learn-initial.js` uses the same rule for the first lesson. The test does not check an internal timing mark: it opens the real page at desktop and phone widths and requires the visible shell and lesson title within 1,000 ms.
- **Put the local store first.** Account sync has a pure core (`account-sync-core.js`) and a thin UI (`account-sync.js`). Each draft or version has its own timestamp; a durable queue holds items that have not reached the server. Pull, push, and reconciliation all keep a newer local edit. The owner check stops local work from one account being uploaded to another. One email link signs in, and the browser talks directly to one Supabase table with a publishable key. Row-level security and a server-side last-write-wins function protect each account's rows. The current browser path needs no account server; the older local JSON API remains for existing local clients. The full setup is in [the account sync guide](account-sync.md).
- **Give the pipeline a model.** The Program Board separates a pure script library and pipeline runner (`program-board-model.js`) from its source renderer (`program-board-code.js`) and its DOM. A guard can stop later steps, the trace keeps the before and after value, and the tests run the model without a browser.
- **Keep one error contract.** `compact-error.js` turns mapped compiler or runtime diagnostics into one card. It accepts a line only when that line exists in the current source, so an error inside a generated wrapper cannot highlight an unrelated line.
- **Prove the phone layout.** The phone and editor-split layout cards passed at their target widths. First-paint verification and safe-area work remain open. At the 12 December gate, the full layout matrix recorded 1,261 checks; the 15 December layout audit checks 1,315. These are headless browser results; a real phone is still a separate check.

## The 15 December pass

The 15 December work tightened ownership, finished the core workflow wave, and cut startup further.

- **One owner for Explore geometry.** The Playground preview layout used to hide and re-show value history and the method preview from several stylesheets with layered `!important` rules. Explore now owns that grid in the frame layer: one shared `>=900px` block, a 900–1279 px row with the code above the panels, and a `>=1280px` three-column layout of history | code | peek. Write, closed peek and widths below 900 px stay hidden. Removing the dead rules from the older stylesheets cut 6,333 bytes from the five measured source sheets; built route CSS dropped 5,153 bytes for the full index sheet, 3,604 for the split sheet and 4,160 for Learn.
- **Make compiler feedback one contract.** A run now shows `Compiled · N ms` or `Cached build · N ms` in shared run output and Playground history, while the editor marks every failing line instead of only the first. The status text and node have one owner in `build-status.js`; the compiler baseline view no longer removes the old status twice. `errorLinesFor` moved to the small leaf module `error-lines.js`, and the Playground, Voice, Learn and Practice import it directly. The Playground no longer loads the compact-error card just to find line numbers, Voice/Learn/Lab no longer reach its chunk group, and only one built chunk carries the function. The editor reuses marker nodes when the line list is unchanged and counts lines without allocating a split array.
- **Share the run lifecycle outside the Playground.** `run-lifecycle.js` gives Voice, Learn checkpoints and Practice runs one start, settle/error, cancel and selection contract. Learn cancels a stale checkpoint run when the lesson or code changes and still reports execution success for a wrong answer; a judge that throws settles as an error. The browser check drives all three surfaces.
- **Load less before the first keypress.** The nav shell, Files dialog and workspace shell, editor actions/find, and the method modal and snippets now load when needed. `tools/css-split.js` splits the index sheet into desktop and full variants behind one responsive loader. On the final build, the five-sample local cold-load budget passed all six measures: median load 467 ms (limit 520 ms), LCP 280 ms, heap 1.2 MB, transfer 161.4 KiB (down from 400.7 KiB), 28 requests (down from 58), and longest task 153 ms. Load time stayed near the earlier pass and the 5× target was not reached; navigation and host timing remain the next costs to measure.
- **Reuse the collapsible tab contract.** Practice's statement column now uses the shared `collapsible-tab.js` helper. From 761 px up it folds to a 44 px rail, stores the choice, and returns focus to the active tab; below 761 px the Study/Code switch owns the pane. The Method explorer still does not collapse, because it is a learning surface rather than a rail.

The checks for this pass were: 1,415 unit tests with 1,411 passing, 0 failing and 4 skipped; 177 core workflow checks (including Explore at 900, 1024, 1279, 1280 and 1440 px, closed peek and marker reuse); 1,315 layout checks; a browser check across Voice, Learn and Practice; a final-build cold-load budget pass (all 6 measures inside limits); and two identical reproducible builds. These are local headless browser results, not a real-phone or hosted release run.

## The 16 December pass

The 16 December work made the first paint static, the typing path linear and the repeat path cheaper, then closed two findings from a Practice/Learn audit.

- **Static Playground first paint.** Inline critical CSS mirrors the hydrated cockpit with one UI weight and four sizes; first paint requests 0 subresources and transfers 7.8 KiB including the document. Hidden markup moved to `app/index-deferred.tpl`, mounts through `app/index-shell.js`, and the app hydrates on first intent or a fallback timer. The route sheet and late CSS load after hydration; the service worker treats route chunks as cache-first; and Brotli sidecars serve current route/HTML first requests.
- **Editor and cache work.** `src/editor-paint.js` paints one HTML string per line and patches changed lines, cutting the 144-key typing mean from 6.2 to 1.0 ms and the 90-line draft median from 28.4 to 5.2 ms. The final static cold-load budget passed 6/6 on build `route-index.7987C564FF.bundle.js`.
- **Learn and Practice follow-ups.** Learn's Study tools disclosure now loads the deferred CSS (8.1 KiB Brotli) and recalls/boards only on open or `?recall=1` (which opens it): 84 → 82 resources, 427.3 → 370.8 KiB including document, 4,225 → 1,660 DOM nodes on the cold probe. Practice's local Node API reads use browser cache headers while `refresh=1` and `live=1` stay `no-store`: local Fast 3G repeat subresources fell 20.0 → 2.1 KiB and cache hits rose 78 → 80 of 87, with repeat LCP 836 → 528 ms in a 3-sample rerun.
- **Backup and export checks.** `app/backup.js` writes v2 backups with a CRC32 checksum and excluded-data list, keeps v1 import, and damaged exports fail behind an import guard; browser round-trip and tampered-file checks pass, with cross-browser and full path/version/pin round-trips still open.

The checks for this pass were: 1,456 unit tests (1,452 pass, 4 skipped, 0 fail); 28 route entries (346 JS files / 10,433 KiB; 33 CSS files / 5,162 KiB); 177 core workflow checks; 306 layout checks on Learn, Playground and Practice across 17 sizes; a passed Learn first-paint browser test; 37 Worker site checks; 11 offered runtimes with 0 registry errors; and a 6/6 final cold-load budget. The public site was redeployed to the existing Codefield target at `https://codefield.freebuff.site` after preview. These are local headless results unless a deployed check is named; the full release gate was not rerun.

## The 18 December 2.0 pass

The 18 December work started Codefield 2.0: one learning loop built on a shared concept graph, an evidence ledger, and portable packs.

- **One graph, one ledger.** `app/learning-graph.js` defines 16 Stage 0–2 concepts with prerequisites and seven evidence levels. `app/learning-evidence.js` writes `learning.evidence` events through `app/learner-state.js`, so prediction, recall, trace and practice results share the existing local ledger and duplicate events do not double-count.
- **Predict, then check.** `app/prediction-lock.js` mounts a prediction lock in authored Learn lessons. The learner commits an answer before the reveal, and a later retry records fresh evidence while repeated clicks dedupe.
- **Today and Recall v2.** `buildTodayModel` names one next action from weak concepts and due reviews, and the Learn Today panel shows it. Recall Deck v2 adds card kinds, source metadata, lesson links and evidence-derived cards; a later pass at the same or higher level closes an earlier failed card.
- **Open Learning Pack v2.** The SDK and CLI accept versions 1 and 2 and add concepts, lesson steps, trace fixtures, practice, hints, projects, media, reviews and variants. Three v2 packs ship: `learning-loop-v2`, `BookBot` and `Fix-It Pack`. The CLI runs expected-output trace fixtures in the local runtime and fails on a mismatch.
- **Trace, coach and measurement.** Trace Walkthrough separates Now, State and Model with a screen-reader summary. `app/hint-ladder.js` adds a deterministic four-level hint ladder. `app/learning-measure.js` exports a local JSON learning report.

The checks for this pass were: full unit suite 1,903 tests (1,899 passed, 4 skipped, 0 failed) on the combined tree; final focused suite after audit fixes 158/158; build 28 route entries, 389 JS files (10,911 KiB) and 33 CSS files (5,267 KiB); all three v2 packs validate with 8 trace fixtures; and `node tools/claims-check.mjs` passes. The built-app browser gate passed all 6 steps before the final evidence fixes. A later full-suite and browser rerun hit a full system drive (0 bytes free), so those runs are not a final-tree pass. These are local results; packs are not loaded into the default Learn catalog yet, Today passes no active project, and the hint ladder is not wired into the coach UI. See [codefield-2.0-implementation.md](codefield-2.0-implementation.md).

## The quality loop

The project uses checks that match the way the UI can break:

- **Unit tests** for inference, completion, trace normalization, content packs, execution results, and learning state.
- **Route build checks** for the generated HTML, content-hashed bundles, styles, and palette.
- **Layout audits** across viewport sizes. The 12 December gate matrix checked 1,261 conditions across 20 surfaces and five widths; the 15 December layout audit checks 1,315 conditions and passed 1,315/1,315. The playground audit alone still checks 330 conditions across its desktop, medium, and phone frames.
- **A first-paint check** for Learn at 1440×900 and 320×568, with a hard 1,000 ms limit and the real lesson text.
- **UI history** snapshots recorded by the build and clean browser captures of the shipped routes.
- **Browser smoke checks** for the coach and Brain on a running server.

Generated route bundles are content-hashed. The build only writes files whose bytes changed, so a clean rebuild does not invalidate every cache. The UI history tool records a structural snapshot only when the UI source changes. The 12 December gate reported 100/100, 1,261/1,261 layout checks, and 1,069 passing tests with 4 skipped.

## Hosting and performance

The public site is static. `sites/codefield/worker.js` serves the prebuilt `app/` and `src/` assets and adds the parts a production origin needs. Account sync is a browser feature: the client talks to Supabase directly, so the Worker needs no account route. The older local JSON API remains on the Node server for existing local clients. If the public project is not configured, sign-in says so and local work stays on the device.

- `/` and `/app` redirect to `/app/`.
- `/robots.txt` and `/sitemap.xml` describe the public app.
- Hashed route bundles receive a one-year immutable cache header.
- HTML revalidates on each request so a new deploy is visible.
- The live target is the existing Codefield site (`9728b7a6-4a60-4497-bd8a-2f0f389fd8fb`) at `https://codefield.freebuff.site`, with preview at `https://codefield-y3obq4-preview.freebuff.site`; `sites/codefield/site.json` and the Worker origin hold that target, and the staged sitemap uses it.
- Security headers set `nosniff`, a strict referrer policy, and HSTS.
- Preview hosts are marked `noindex`.

The UI history gallery used to request all of its full-size screenshots on page load. The images are now lazy and carry intrinsic dimensions, so the map and timeline paint before the gallery's 2.5 MB of captures is needed.

The app is a set of static modules and route bundles. The build uses esbuild for route code and PurgeCSS for route CSS. The initial route ships only what that route uses; the more specialized surfaces load through their own bundles. The goal is not a tiny demo. It is a workspace that opens quickly and stays responsive while the editor is doing real work.

The reusable lessons from the December 2026 performance campaign, including the dead ends and the numbers, are in [performance-playbook.md](performance-playbook.md). A machine-readable copy is in [performance-playbook.json](performance-playbook.json).

## What was hard

- **One truth across surfaces.** The scene, live insight, and trace navigation had to read the same canonical steps. Every “helpful” local interpretation made drift more likely.
- **Keeping inference honest.** Completion and previews are useful only if the UI distinguishes observed values from guesses. The wording, labels, and fallback states matter as much as the model.
- **Static hosting with a real app.** Relative worker paths, lazy route chunks, content hashing, and a Worker that only adds headers and redirects. The app stays portable because it does not depend on a server for its main loop.
- **Accessibility and width.** A cockpit at 1440, 1024, and 390 is three different products. The medium and phone layouts were kept intentionally different instead of shrinking the desktop view.

## What remains

Codefield is alpha software. The next work is not a secret roadmap; it is in the repository:

- Load the shipped v2 packs into the default Learn catalog and carry their steps and trace fixtures through the native adapter.
- Carry an active project into Today and wire the hint ladder into the coach UI.
- Build the Project Studio runner and Stage 3–8 content; add SQL, Git and HTTP visual models and Tier B trace transports.
- Mobile and screen-reader coverage.
- Deeper trace support for more languages.
- More comparison and review surfaces for practice.
- Stronger offline retention and export.
- Better performance measurement on real devices, not only build size.

The core promise is already in place: write code, see the run, inspect the method, and keep the lesson close.

## Run it

```bash
npm install
npm run build
npm start
```

Open `http://127.0.0.1:8765/` for the local server, or serve the static app for the core workspace. Node.js 22 or newer is recommended.

Read next: the [launch story](../app/blog.html), the [README](../README.md), and the [launch kit](./marketing/launch-kit.md).
