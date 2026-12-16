# Codefield

[Delivery Kanban](app/roadmap/index.html) · [Agent handoff and 12-month plan](docs/WORKSPACE-KANBAN.md) · [Agent workflow and file locks](docs/AGENT-WORKFLOW.md) · [Workspace test plan and known limits](docs/WORKSPACE-READINESS.md) · [Demo readiness](docs/release-readiness.md)

Run `npm ci`, `npm run build` and `npm start` for a local workspace with bundled Ruby and Python runtimes. Open [Playground](http://127.0.0.1:8765/app/) and choose **More → Languages & runtimes**. In [Practice](http://127.0.0.1:8765/app/problems-v2.html?p=two-sum), **Run examples** checks public cases. Review the first mismatch or use **Methods → Explore** in Playground to inspect values and open the language guide.

Open [Files](http://127.0.0.1:8765/app/projects.html) and press **Ctrl/Cmd + P**. Search names, paths or code, then use arrows to preview and Enter to open. Try `lang:py in:src`, `is:pinned` or `"return sum"`. Folder import creates a local copy of supported text files (500 files, 2 MB total, 512 KB each). Check for private content before importing. Storage is local to the browser and origin. Use Export for backups. Trash keeps versions and uses space until permanently cleared. Exports exclude Trash.

[Live compiler](https://bindles.github.io/iron-core/#showcase) · [UP quick start](https://bindles.github.io/iron-core/#up) · [Practice lab](https://bindles.github.io/iron-core/#labs) · [Board](https://bindles.github.io/iron-core/#board) · [Native setup](https://github.com/Bindles/iron/tree/codex/iron-core/tools/iron-core)

Start with **Positive total**. Change the comparison in Ruby, follow it into UP and Rust, and play the branch trace. **Save test** exports the program, input and observed steps for regression checks. **Save Rust app** exports a standalone command-line program. For new edits outside the precompiled set, start `node preview.mjs` from Iron’s tools/iron-core directory. Coverage is limited to the [documented language subset](https://github.com/Bindles/iron/blob/codex/iron-core/tools/iron-core/AUDIT.md).

## Scene Lab and Project map

Start `node server.js` and open [Scene Lab](http://127.0.0.1:8765/app/scene-lab.html). Drag Energy onto Satellite to control a property with a Ruby method, scrub its history or change the generated plan. The original Board is independent. Use the Iron launcher for local Rust verification.

[Project map](http://127.0.0.1:8765/app/scene-project.html) opens an example drawn from Scene Lab itself. Select a caller, jump to an import and add a line-linked task. Choose a source folder to use your own code. Only supported files within the size limits enter the local index. Static edges can miss aliases, packages and dynamic imports. The browser never executes the imported project. Tasks persist per folder name and file list in this browser. Edits live in memory, so download a file or save a patch before leaving. Use Report to export a Markdown handoff. Ruby methods within the portable subset can open as components in Scene Lab.

## Learning workspace

**See your code think.**

Codefield is a local-first coding workspace for learning, experimenting, and practicing problems. It keeps the program visible: live values beside the source, a run atlas built from real trace steps, method previews at the cursor, and guided practice in 11 languages. The core works in the browser without an account. The optional Node server adds live imports, local model connections, and documentation proxying. Optional email-link account sync keeps Playground drafts and named versions across devices; every save still lands in this browser first.

![Codefield for LeetCode: editor, live values, trace, and method explorer](docs/images/leetcode-workspace.png)

**[Open the live cockpit](https://codefield-gz63gc.freebuff.site/app/)** · **[Read the launch story](https://codefield-gz63gc.freebuff.site/app/blog)** · **[Delivery Pulse](https://codefield-gz63gc.freebuff.site/app/delivery-board.html)** · **[Wave 1 Kanban](https://codefield-gz63gc.freebuff.site/app/delivery-board.html#wave)** · **[How it was made](docs/creation-process.md)** · **[Launch kit](docs/marketing/launch-kit.md)** · **[GitHub](https://github.com/bindlez/codefield-learning)**

**[What’s new](docs/release-0.6.2-alpha.md)** · **[Account sync guide](docs/account-sync.md)** · **[Install the LeetCode extension](leetcode-extension/README.md)** · **[Living UI map](app/ui-history.html)** · **[Language reference guide](docs/language-reference.md)** · **[Rustlings, rebuilt and preserved](docs/rustlings-rebuilt.md)** · **[Core task board](docs/core-ready-tasks.md)** · **[Next steps](docs/next-pass.md)**

**[Product specification and delivery plan](docs/product-spec-and-plan.md)** · **[Live visual hot-reload plan](docs/live-visual-plan.md)** · **[Phone polish and native-feel spec](docs/phone-polish-spec.md)**

## Start in 60 seconds

```bash
# Node.js 22 or newer
npm install
npm run build
npm start
```

Open <http://127.0.0.1:8765/>. The per-page bundles under `app/` ship with the app, so the static app can also be served without a build. Run `npm install` once because the LAN pairing QR uses `qrcode`.

### What it does

- **See the run.** Live values and a recorded Run Atlas show the line, the locals, the changes, and the next beat.
- **Learn in context.** The method explorer follows the receiver you are browsing, then keeps the method's real owner when you accept it.
- **Practice in the same editor.** LeetCode-style problems, published examples, local traces, and a free offline coach share one workspace.
- **Build a value pipeline.** Program Board attaches pure scripts to a live value, runs every step, stops on a failed guard, and copies the result as pseudocode.
- **Keep it local.** The core runs in browser workers, saves in this browser, and needs no account. Remote compilers and hosted models are opt-in. An optional email link syncs Playground drafts and named versions through Supabase; every save still lands in this browser first.

### Project map

| Path | What lives there |
| --- | --- |
| `app/` | Routed pages and their browser modules |
| `app/delivery-board.html` | Public weighted Delivery Pulse and the Wave 1 Kanban board |
| `app/program-board.html` | Visual value pipeline with presets, guards, traces, and copyable pseudocode |
| `src/` | Editor, tokenizers, inference, completion, trace model |
| `server/` | Optional local server: AI proxy, docs, imports, LAN pairing |
| `sites/codefield/` | Production Worker and Sites manifest |
| `tools/` | Route/content/UI-history builds and audits |
| `docs/` | Field guides, release notes, creation story, marketing kit |
| `tests/` | Node unit and browser-level checks |
| `leetcode-extension/` | Codefield for LeetCode extension |
| `sdk/` | Content SDK and Open Learning Pack tooling |

### How it works

1. The editor records a run through a browser worker or an opted-in local/remote runtime.
2. The trace adapter normalizes the run into canonical steps. The live result and the Run Atlas read the same model.
3. The method explorer resolves the receiver's methods from local catalogues. Preview and autocomplete never execute arbitrary source to make a suggestion.
4. Learn, Practice, Books, and the LeetCode panel reuse the editor and run stage, so a concept can move from reading to running without a new tool.

### What changed in the 15 December pass

- **Wide screens keep the work in view.** Learn caps its reading surface at 1540 px, Book Studio lets the guide lead and art share the masthead and turns the empty shelf into a wide row, and Practice caps its workspace at 1840 px on screens 2000 px and wider. A collapsed Practice search rail leaves a pulsing Search tab in the bottom strip. Checked at 1024, 1440, 1920, 2560 and 3440 px with no sideways scroll, and the header also fits at 320 px; see [docs/WORKSPACE-KANBAN.md](docs/WORKSPACE-KANBAN.md) (UI11).
- **AI workflow visualization has a spec.** [docs/ai-workflow-visualization.md](docs/ai-workflow-visualization.md) defines the event model, view, safety, rollout and 13 tasks for an experimental work view. It adds no feature code yet; see the board (AW01–AW13).
- **Explore keeps values and methods visible.** On the Playground, Explore shows value history and the method preview at 900 px and wider: side by side under the full-width code editor from 900 to 1279 px, then as left and right columns around the code from 1280 px. Write and phones keep both hidden, and a closed peek stays closed. The frame layer in `app/workspace-frame.css` owns the layout; old scattered hide rules were removed from the older stylesheets; see [docs/core-ready-tasks.md](docs/core-ready-tasks.md) (CORE-01).
- **Compiler status and error marks are visible.** Shared run output and Playground history show `Compiled · N ms` or `Cached build · N ms` beside compiler diagnostics, and the editor marks every failing line with `.code-error-line`, not only the first. `errorLinesFor` moved to the small leaf module `app/error-lines.js`, so Voice, Learn, and Practice do not load the compact-error diagnostic card just to find line numbers.
- **Voice, Learn, and Practice share one run lifecycle.** `app/run-lifecycle.js` emits start, settle/error, cancel, and selection events for the Voice page, Learn checkpoints, and Practice runs. A stale run cannot settle over newer code or a new run, and a judge that throws settles as an error; see `tests/voice-core-browser.check.mjs`.
- **Startup is lighter.** The nav shell, Files dialog and workspace shell, editor actions/find, and the method modal and snippets now load on first use. The index stylesheet splits into desktop and full sheets behind one responsive loader. On the final build, a five-sample local cold-load budget passed all six measures: median load 467 ms (limit 520 ms), LCP 280 ms, heap 1.2 MB, transfer 161.4 KiB (down from 400.7 KiB), 28 requests (down from 58), and longest task 153 ms. Load time stayed near the earlier pass and the 5× target was not reached; see [docs/performance-notes.md](docs/performance-notes.md).
- **The Practice statement column folds away.** Practice uses the shared collapsible tab helper for its statement column. From 761 px up it folds to a 44 px rail, remembers the choice, and gives the width to code; below 761 px the Study / Code switch still owns the pane. See [docs/collapsible-ui.md](docs/collapsible-ui.md).

### What changed in the 14 December pass

- **The plan and the work share one board.** `docs/WORKSPACE-KANBAN.md` holds 170 cards. The owner's live visual hot-reload sub-spec is woven into [docs/live-visual-plan.md](docs/live-visual-plan.md) and 17 new HV, PA and EC cards, with the gap to today's build stated in the open.
- **Parallel work cannot overwrite itself.** `tools/agent-work.mjs` claims the exact paths an agent will edit. A second agent gets a named conflict instead of a lost write. The rules are in [docs/AGENT-WORKFLOW.md](docs/AGENT-WORKFLOW.md); claims live in the git-ignored `.agents/` folder.
- **Runs have one owner.** `app/run-owner.js` cancels pending auto work when a manual run starts and rejects an older result. The journal proves it over 100 reordered completions; see [docs/run-ownership.md](docs/run-ownership.md).
- **A run can be shared.** The Playground has a **Share** action that copies a read-only link. The viewer shows the code and the trace step but has no editor, and the payload never leaves the URL hash; see [docs/share-snapshot.md](docs/share-snapshot.md).
- **Folder import shows the bill before it reads.** Files lists every candidate with size, exclusion reason and a sensitive-name flag, and reads only the files the reader keeps. Nothing is read before the confirm; see [docs/folder-preview.md](docs/folder-preview.md).
- **The paid plan has a matrix, not a promise.** `app/entitlements.js` maps 14 features to free or Pro with the card that enforces each gate. There is no billing code and no price change; see [docs/entitlements.md](docs/entitlements.md).
- **Builds are reproducible.** `node tools/build-repro-check.mjs --base http://127.0.0.1:8765` builds twice, compares every hashed route asset, fails on a stale bundle or a missing reference, and compares the served bytes; see [docs/build-reproducibility.md](docs/build-reproducibility.md).
- **Concurrent saves keep both edits.** The Files workspace merges a conflicting write, then runs one atomic repair. Two tabs at a barrier kept both revisions 100/100 times; see [docs/concurrent-saves.md](docs/concurrent-saves.md).
- **AI help starts free.** When no server model is ready, the coach opens on a keyless public model and rotates through several keyless public services, trying the route that answered last first. It keeps source code off until the learner opts in, and answers with the offline coach when every free route fails. The provider stays selected, so the next question tries free again. A first-visit **Free AI ready** chip in the header opens the coach. It stays in the header flow, so it never covers the editor, and opening or closing it is remembered; see [docs/free-ai-fallback.md](docs/free-ai-fallback.md).
- **Book import can build a free study guide.** Book Studio's guide builder now defaults to Free public AI: a keyless rotation of public services. Auto is available when a ready server model should win first. Standard import stays the default, and a **Free AI is ready** nudge switches to agent-guided import. The provider note and nudge say free public AI is public and rate-limited; the review card and reader status name the builder and its limits before excerpts are sent, Auto is re-resolved before each build, and a failed rebuild keeps a saved agent guide. Reader questions use the server or free public AI and fall back to the saved plan. The book text is never changed; see [docs/book-ai-guide.md](docs/book-ai-guide.md).
- **The runtime picker is registry-backed.** `app/runtime-registry.js` lists the provider, availability, documentation and recovery path for all 11 offered languages. The picker renders every record. `node tools/runtime-registry-check.mjs` checks the option list against the real run routes, and `node tools/runtime-picker-check.mjs` checks the rendered picker; see [docs/runtime-registry.md](docs/runtime-registry.md) (RUN05).
- **The browser matrix records five surfaces.** [docs/browser-matrix.md](docs/browser-matrix.md) gives each of Chrome, Edge, Firefox, Safari and Android a stable version, an owner, a next check date, a version source and an evidence note. Edge is the only installed browser, so the other four rows are vendor facts, not test results (QA03).
- **A snapshot embed fits an author's page.** The read-only viewer offers **Copy embed code**. The iframe is the same `snapshot.html` page with `?embed=1`, needs no account, and shows the same code, language and step at 320 to 1024 px; see [docs/snapshot-embed.md](docs/snapshot-embed.md) (HV03).
- **Batch file moves carry their children and can be undone.** Shift and Ctrl clicks, Shift+Arrow and Ctrl+A select a mixed set. **Move (n)** moves it, a folder carries its child, and a name collision gets `a-2.txt`. One **Undo move** puts the batch back; if an old name is taken by then, the move keeps the numeric suffix. See [docs/file-batches.md](docs/file-batches.md) (FS11).
- **Version compare shows a line diff.** The compare dialog numbers lines, marks added and removed rows, and states a Unicode rename when the saved version has a stored name. Restore keeps the current code as a version, and **Undo restore** puts it back; see [docs/version-compare.md](docs/version-compare.md) (FS12).
- **Method coverage is measured, not assumed.** `node tools/method-inventory.mjs` reads all 11 runtimes: seven static catalogues, Ruby's official documentation JSON, and the Go, C and Elixir operation tables. It finds 2,460 rows, of which 1,464 have a signature and 996 do not, 418 carry a source URL, none names a language version, and no signature is duplicated. It lists every row that still needs a contract in [docs/method-inventory.md](docs/method-inventory.md); `npm run check:method-inventory` fails when that page is stale.
- **The QA evidence is reproducible.** Cold and warm startup ([docs/startup-baseline.md](docs/startup-baseline.md)), the critical journey ([docs/critical-journey.md](docs/critical-journey.md)), storage fixtures ([docs/qa-fixtures.md](docs/qa-fixtures.md)), the writer audit ([docs/writer-audit.md](docs/writer-audit.md)), damage cases ([docs/damaged-exports.md](docs/damaged-exports.md)) and run races ([docs/run-races.md](docs/run-races.md)) each have a command and a measured result.

### What changed in the 12–13 December pass

- **Learn paints sooner.** `app/learn.html` now carries a generated conditional `modulepreload` map for the saved path, the Rust entry point, and every lesson track. An early inline preload script chooses the track from the URL and saved state; `app/learn-initial.js` applies the same rule to the first lesson. A focused real-browser test opens Rust Learn at 1440×900 and 320×568 and fails above 1,000 ms. On this machine the loader cleared at 359–444 ms normally and at 1,491–1,519 ms under a 150 ms / 1.2 Mbps profile, against 1,934–1,944 ms before the preload.
- **Drafts can follow the account.** One email link signs in and syncs Playground drafts and named versions. Each saved item has its own timestamp and a durable retry queue. The browser talks to one Supabase table with a public publishable key; row-level security keeps each account's rows private. Signing out keeps the local copy, and a browser with another account's work pauses instead of uploading it. The static public site needs no account server. Read [how account sync works](docs/account-sync.md).
- **The pipeline is visible.** `app/program-board.html` attaches up to eight pure scripts to one source value, runs each step on every edit, stops on a failed guard, and copies the pipeline as pseudocode. It has four presets and saves in this browser. The model and code renderer are tested without a browser.
- **Errors are compact.** Run failures become one card with the error code, a line and column that jump to the editor, the source line, and one short help line. The full diagnostic stays under a disclosure, and a generated wrapper never highlights an unrelated editor line.
- **The phone workspace is real.** Small phones keep a 60/40 editor/result split from 360 to 699 px, put the live result first, offer a Live / Methods switch, and use 14 px code at 430 px and below. An **Install Codefield** banner opens Safari’s Share → Add to Home Screen steps, snoozes for 30 days, and leaves an **Add to Home Screen** entry in More; iOS Chrome, Firefox, and Edge get a Copy link path. Tested in mobile emulation at 390×844; a physical-iPhone check is still open.

### Hosting and quality

The public site is static. [`sites/codefield/worker.js`](sites/codefield/worker.js) adds canonical redirects, `/robots.txt`, security headers, and one-year immutable caching for content-hashed route assets. `/sitemap.xml` is generated from the route catalog at stage time, so it cannot drift from the pages. HTML revalidates so a new deploy is visible. The UI history gallery lazy-loads its screenshots. Account sync is a browser feature: when configured, it talks directly to Supabase with a publishable key, so no Node account service runs on the public site. Setup and limits are in [the account sync guide](docs/account-sync.md).

This checkout is the source of truth. `sites/codefield/public/` is generated and git-ignored; `npm run sites:stage` rebuilds it from `app/`, `src/` and `tools/route-catalog.js` every time. `sites:check` compares the staged tree with the checkout byte for byte, so an edited public file fails the gate instead of shipping. The Worker, manifest and site id stay in `sites/codefield/`, next to the app they serve.

```bash
npm run build            # routes, UI history, book assets
npm run sites:stage      # app/ + src/ -> sites/codefield/public/ + sitemap.xml
npm run sites:check      # byte compare, then run the Worker against the result
```

Static assets are served before the Worker. Never stage a root `index.html` or a root page: it would shadow the `/` redirect. If an older deploy left root files behind, deploy an empty `assetsDirectory` once, then deploy `sites/codefield/` again.

Then deploy `sites/codefield/manifest.json` from this checkout with the Sites uploader: preview first, then publish production. Never deploy an unstaged `public/`; a deploy that skips `npm run sites:stage` can ship an old page. Check `/`, `/app/`, `/robots.txt`, `/sitemap.xml` and `/healthz` on the live host.

The separate host, `codefield-y3obq4.freebuff.site`, is a newer mirror owned by another account and is not updated by this checkout. Retire it or redirect it from that account.

```bash
node tools/layout-audit.js http://127.0.0.1:8765 --routes=playground
node --test tests/*.test.js
```

### Release gate

The first testable demo has one evidence-based gate:

```bash
npm run release:check
```

It builds the app, runs the full tests, checks the responsive matrix, measures phone load and memory, drives the real method/run path, and verifies the static tree. The score is 100 only when every measured gate passes. The 12 December gate reported **100/100 READY**, **1,261/1,261 layout checks**, **1,069 tests passing with 0 failures and 4 skipped**. The 15 December checks reported **177/177 core workflow checks**, **1,315/1,315 layout checks**, **1,415 unit tests (1,411 passed, 4 skipped, 0 failed)**, a final-build cold-load budget pass (all 6 measures inside limits), and two identical reproducible builds; the full release gate was not rerun after these changes. Read the [demo readiness contract](docs/demo-readiness.md) and the [live scorecard](docs/release-scorecard.html). A green gate covers the first demo, not PWA, real-phone or security work.

See the [creation process](docs/creation-process.md) for the architecture and the build history, and the [launch kit](docs/marketing/launch-kit.md) for positioning, copy, and channel plans.

### Phase One demo

`app/demo.html` is a recordable, 1:45 walkthrough of the editor's first phase. It mounts the real editor, runner, trace adapter, and execution scene; the lesson beat uses the same contract lesson as the app. Open `http://127.0.0.1:8765/app/demo.html?autoplay=1` to run it end to end, or add `&record=1` to hide the presenter controls for capture. The shot-by-shot script, narration, and recording checklist live in [docs/demo-video-1m45.md](docs/demo-video-1m45.md).

### Living UI map

`app/ui-history.html` is the visual record of the workspace itself: every route, the surface it belongs to, curated milestones, structural snapshots recorded by `npm run build`, and the clean visual frames captured with `npm run ui:capture`. The map is generated from the pages that ship and fails the build if a route disappears or is left off the map. Read [the UI history guide](docs/ui-history.md) for the ledger workflow.

### Algorithm Studio

`app/algorithm.html` is the plan-first coding lab. Write a canonical pseudocode plan, compare linked JavaScript and Python panes, add up to four languages, then translate real code back into the same plan and out to another language. The translator is deterministic browser code—there is no model call and no invented output. Five worked examples cover filtering, indexed lookup, counting, threshold predicates, and if/else branches; every generated line points back to its plan row. See the [Algorithm Studio guide](docs/algorithm-studio.md) for the supported grammar and translation flow.

### Codefield for LeetCode

1. Download the extension archive from the latest GitHub release and extract it.
2. Open Edge or Chrome extensions, enable developer mode, and choose **Load unpacked**. Select the extracted folder.
3. Open a LeetCode problem and select **Codefield**. Your draft saves automatically in this browser; **Save** files the solution under its problem and language, and **Files** opens the shared folder and version history.

The extension runs published examples automatically where supported. A green example result helps you check your work; submit on LeetCode for its official verdict and hidden tests.

## Codefield 0.6.2-alpha

To use the Codefield editor directly beside a problem on the LeetCode website, install the separate [Codefield for LeetCode extension](leetcode-extension/README.md). Its bundled local runners provide step replay for JavaScript, Ruby and Python without starting the app server.

This cockpit release keeps the completion explorer on the method's receiver, keeps the Run Atlas on the same step as the live result, shows values in short bands, and keeps the code tools on one row. The playground, practice and learning workspaces share the editor. The 12–13 December pass adds Learn pack preload and a first-paint test, optional email-link account sync, the Program Board, compact run errors, the phone and editor-split layout cards, and the iPhone Add to Home Screen guide. The 15 December pass adds Explore value and method panels, compiler status and inline error lines, a shared run lifecycle for Voice, Learn, and Practice, lighter lazy startup with a responsive CSS split, and the collapsible Practice statement column. The workspace palette and language runtime now load only when a learner needs them; see the performance notes for the measured request counts. See the [0.6.2 notes](docs/release-0.6.2-alpha.md), the [launch story](https://codefield-gz63gc.freebuff.site/app/blog), and the [next-pass backlog](docs/next-pass.md) for remaining work.

On Windows, double-click `Start Codefield.cmd` for this computer only, or `Start Codefield LAN.cmd` to pair a phone or another device on the same trusted network. To enable the website's **Start local server** link, run `Enable site launcher.ps1` once. The launcher uses the project directory containing that script. Rust, C, C++ and Go use an installed local toolchain when available and otherwise fall back to remote services. Java, Crystal and C# use remote services. Speech recognition depends on browser support and may require a network connection. A third-party recognizer such as Lyra can register through the voice provider contract; see [the Lyra SDK handoff](docs/lyra-integration-handoff.md), [boundaries](docs/lyra-boundaries.md), [status](docs/lyra-status.json), [tasklist](docs/lyra-tasklist.md) and [real-device test plan](docs/lyra-real-device-test-plan.md). The `1.1.0` Lyra canary loads on the voice page with `?lyra=1` or after you choose Lyra once. Browser speech remains the fallback. The canary is unreleased until the real-device plan passes.

Run `node server.js` with Node.js 22 or newer, then open http://127.0.0.1:8765/. The per-page bundles under `app/` are kept with the app, so no build is required to run it; run `npm install` once on a fresh checkout because the LAN pairing QR uses the `qrcode` package. To use a phone or another computer as the companion, start with `npm run start:lan` from a regular terminal on a trusted network, then open the LAN address it prints. A normal `node server.js` keeps the server on this computer only. After changing a page's modules, run `npm install` once and `npm run build` to refresh its minified bundle and scoped CSS; route module and stylesheet lists live in `tools/build-routes.js`. After changing lessons, problems or the bundled catalog, also run `node tools/build-content-index.js` to refresh Learn's lightweight metadata and recall index plus Learning Paths' compact catalog summary, then run `npm run build` again so the offline coach's generated lesson and recall corpus is included in its lazy route chunks. Run the checks with `node --test tests/*.test.js`. The bundles are content-hashed, so `npm run build` only writes files whose bytes changed; commit the refreshed bundles together with the source edit. For a browser-level check of the coach and Brain (it starts a headless Chrome or Edge), run `node tools/browser-smoke.js` against a running server.

- **Playground** includes the existing editor, saved work, language comparisons, generated practice sets and five interactive code challenges. Open **AI studio** to start a challenge, answer it, request a hint or reveal a walkthrough. **Second display** opens a companion window on a second monitor that shares edits with the workspace and runs code after you pause. Configure its placement, contents, size and window treatment from **More → Second display** or with **Alt + Shift + M**. On Windows, the local server places the window precisely across monitors and can make it borderless or always on top. Drag the grip to move it, or focus the grip and use the arrow keys; press Escape to close it. Browser and window-system support can vary.

  The same **Second display** panel can pair a phone or another computer on the local network. Choose **Pair a device** to get a QR code, link and six-character code; the other device opens the companion and joins. The link is a direct same-origin page, not a cloud relay: both devices must be on the same trusted network, the QR/link needs LAN mode, and Windows Firewall may ask once. Pairing lasts six hours while the hosting workspace page stays open; reloading that same page keeps the pairing. Navigating away disconnects the host, so the companion waits two minutes for it to return before ending, and abandoned sessions are released after 30 minutes. The companion hides the desktop-only grip and focus controls, keeps its phone-sized layout, and edits/display preferences sync both ways. To reverse the setup, enter the hosting screen's code under **Joining another workspace?** in the same panel; it opens the companion on this device. Nothing is sent to an external service, but anyone who can reach the LAN server can open the workspace, so do not use LAN mode on a network you do not trust.
- **Learn** is the single learning surface: twelve paths and 236 tutorials — **Ruby** (19), **Ruby Mastery** (30), **Rails** (11), **Rust** (12), **Rust Mastery** (30), **Rust: The Deep Path** (30), **Go** (12), **Go: The Deep Path** (36), **Learning to Learn** (10), **The Forge Line** (5), **Rustlings Rebuilt** (16), and the complete **Rustlings 6.5.0** port (25 topics covering 94 official exercises). The Ruby checkpoints run in the Ruby worker; Rails examples are honestly marked read-only, and each Rails lesson still has a small runnable Ruby checkpoint. Every path links into matching practice problems. The retired Beginner, Learn 2.0, and First problem routes redirect here.
- **Motion mode** is an opt-in guide for the whole workspace. Open it from the header or with **Alt + M**; choose First steps, Patterns, or Rust, then follow one concrete stop at a time — path map, lesson, lab or checkpoint, practice problem, and a finite close. The panel follows real routes, highlights the next target, restores your place after a reload, and shows an off-trail card plus an **I’m stuck** rescue list instead of a dead end. It is non-modal and never locks a destination; leave it at any time. See [the Motion mode guide](docs/motion-mode.md).
- **Recall Deck** turns the quiz in every lesson and tutorial into a locally scheduled memory card. Answer a card, rate how the recall felt, and it comes back with a spacing interval; a seven-day pulse and due count follow you from Learn into Learning Paths. Everything stays in this browser. See the [market scan and next-version ideas](docs/market-research-next-version.md).
- **Bug Hunt** adds five broken-code packs in JavaScript, Python and Ruby. Each pack has a plausible starter bug, real failing cases that run in the same local workers as practice, hints, a reference fix and a diagnosis field. The diagnosis is matched against a short list of reference ideas so the UI can say which ideas you named; it is not an AI grade. Solved hunts and failed runs become recall cards.
- **One memory ledger** feeds checkpoint results, bug-hunt outcomes and failed practice cases into the same `codefield.recall.v2` state as quiz cards. Open cards ask for the cause or the failing case, not just the answer. Existing v1 recall data is read on first load and migrated in place.
- **Next Best Action and Mastery Map** sit in Learn and Learning Paths. The next action names the due review, weak quiz, unfinished tutorial or next problem and explains why. The mastery map shows stage readiness from quizzes, reviews, checkpoints and problem attempts, with the evidence behind each signal. A stage with no evidence reads **Not started**, not 0%.
- **Trace Walkthrough** pauses three existing instrumented lessons (arrays and loops, hash maps, binary search) at real trace steps. Predict the next value, step through the recorded variables, or edit the code at a beat and trace your own version. Beats are selected from the existing trace pipeline; they are not a separate animation model.
- **Solution Compare** opens after a practice run or reveal. The ten built-in problems have two curated approaches with time, space and the invariant each protects; imported problems fall back to saved approaches, the current draft and the reference solution. It is a comparison, not a leaderboard.
- **Rustlings, compared** at `rustlings.html` puts the modern 16-mission course beside the complete official Rustlings 6.5.0 port. All 94 upstream exercises are represented in Learn: 91 run as editor labs and the three Clippy files are shown as source. The comparison maps all 25 official topics to the modern mission that extends them. Both paths also share **Repair Momentum** on repair labs: a prediction before editing, a confidence check with calibration feedback, first-error triage, recovery recognition, a finite three-repair daily goal with a clear done-for-today state, next-badge progress, earned badges, and an optional no-hint boss rematch that has an explicit exit. See the [Rustlings guide](docs/rustlings-rebuilt.md) for the harness, interaction design, attribution and coverage.
- **Language Reference** is a separate official-docs workspace for JavaScript, Python, Ruby, Go, Rust, C++, C#, Java, Crystal, Elixir and C. Each language has an original eight-section Codefield field guide, a searchable method index generated from the same catalogues as editor completion, curated runnable examples, and an official-documentation shelf. Rust adds **The Rust Atlas**: seven curated learning routes with 32 stops, a four-week plan, six build drills, nine runnable examples, and local stop progress with a next-stop nudge. Pick a page from the tree, read it in the sandboxed same-origin reader when the local server is available, click any code block to load it into the editor, then edit and run it. JavaScript, Python and Ruby run in local workers; Rust, C, C++ and Go prefer an installed local toolchain and otherwise use the playground's execution services; the remaining compiled languages use those services when Run is pressed. Elixir is edited without execution. The local server fetches only allowlisted official hosts, strips active content and rewrites links back through the reader; static hosting falls back to opening the original page in a new tab. Official documentation remains the property of its authors. See the [language reference guide](docs/language-reference.md) for the coverage table and limits.
- **Practice** is the canonical problem workspace at `problems-v2.html`; `practice.html` redirects there with its query string intact. It searches the live LeetCode problem catalog by title, difficulty and topic. Open a problem by number, slug or URL. The local server imports public statements and starters on demand and caches successful requests. Supported scalar and array function examples can also run in Ruby, Python, JavaScript, Rust, C++, C#, Java and Crystal. Unsupported signatures require custom test calls. Use **Open on LeetCode** for official submissions, hidden tests and account-gated material.
- **AI coach** shares one model connection across all three modes. With Ollama running, a loaded chat model is selected automatically. **Detect local model** checks Ollama, Strata, LM Studio and llama.cpp. For a second PC or custom server, select the provider and enter its address under **Connection**. Hosted OpenAI-compatible servers and Gemini can also be selected. Model preferences persist in this browser; provider keys entered in the UI are scoped to the tab session.
- **Offline coach (free)** is always available without an API key, model server, or network call. It has an explicit provider entry and is selected automatically when a fresh session has no key or ambient model; a hosted request that times out, hits a quota, or cannot reach its provider also falls back to it automatically and stays on the free coach for the next turn, with a **Retry with model** action that restores the previous connection. It reads only the bounded workspace context and uses the same strict analyzer and compiler/runtime parser as the rest of Codefield to explain visible code, interpret the latest failure, review local checks, list edge cases, estimate complexity from source shape, recap a session, or ask quiz questions. It is also a retrieval tutor over the workspace's own material: concept questions are answered from the authored lessons and language field guides, with links to the lesson, guided path and the matching practice problems; **Quiz me** draws a real recall card and checks the next answer; **Recommend a problem** ranks actual catalog problems and explains the stage. It never invents a definition or a URL, and it says when it has no local note. Its replies are labeled as local analysis and never claim that code ran; source and output stay in the browser.
- **Ambient AI** makes the coach usable before a learner chooses a provider. On a local server with any supported model running, the server selects it, applies a task-specific prompt for hints, diagnosis, review, explanation, briefings, recaps or quizzes, caches short repeatable guidance for ten minutes, and lets the existing coach and Brain use it with no browser key. The model picker stays on the server, **Include code** still removes source and output from the request, and the editor, tests, lessons and problems remain the source of truth. If no model is running, the existing connection flow is unchanged. See [the ambient AI notes](docs/ai-ambient.md) for the task contract, limits and provider order.
- **Static hosting** includes the bundled catalog index, ten built-in practice problems, lessons and playground. Other indexed problems open on LeetCode. Local-server mode adds live imports and proxied local AI. Static AI requests require the provider to allow the browser origin. The existing Pages bridge is available in `app/local-bridge.mjs`.
- Refresh the bundled public catalog metadata with `node server/refresh-catalog.js`. This updates titles, difficulty, tags and links. Ruby fetches its WebAssembly runtime on first use.

The workspace includes a dependency-free embeddable editor, experimental highlighting, interactive Ruby and JavaScript, Rust and C++ program execution, result inspection, method references, exercises, notes and local browser saves. Ruby values persist until the session is reset, times out, or the page reloads. History and notes survive in local storage, but live runtime objects are not restored. JavaScript runs in a persistent worker; use `var` or `globalThis` for bindings reused across submissions. Each visit starts with starter code. Prior drafts are kept as local versions when possible; users can also save named versions and restore or delete them. Up to 50 versions are stored on this browser, subject to local storage limits and clearing.

Only run code you trust. Browser workers are not security sandboxes; code can use browser APIs available to workers. The 10-second timeout stops runaway execution, but is not a security boundary. Rust, C, C++ and Go use a local compiler when one is installed; that code runs with your OS permissions and is not sandboxed. Successful local builds are cached under `.cache/execution` by language, compiler version, flags and source, so running the same program again skips compilation; `CODEFIELD_WARM_EXECUTION=0` skips the startup warm-up. Without a local toolchain, Rust uses the public Rust Playground and the others use Compiler Explorer: code is sent when Run is pressed or remote auto-run is explicitly enabled, and each run starts a fresh program. Python and C# are also available in the playground. Ruby highlighting is incomplete (including interpolation and heredocs). Auto-indent undo behavior, mobile input and screen-reader support require further testing.

Select a method to open its official documentation and browse adjacent methods. Ruby and Rust reference pages can be opened inside the workspace; other links open the provider's site. Links are best-effort, especially for inherited or dynamically defined methods. The official sources supply the documentation and may change or be unavailable.

The practice lab saves locally created problems in browser storage and compares the last run's printed output with an expected output. It is a basic output check, not an isolated test suite or full online judge. Tutor and translation requests use the shared model connection. Review generated code before running it.

Learning content is deliberately narrow and referenced. Ruby follows the official Ruby documentation and methods reference, Rails follows the Rails Guides, Rust follows *The Rust Programming Language*, and Go follows *The Go Programming Language*, *Effective Go*, and the official Go documentation. Rust Mastery follows the Book's chapter arc from the toolchain to unsafe code and async, then adds two original capstones. Rust: The Deep Path follows the same arc at greater depth, with 30 seminars, 48 problems, dedicated control-flow and architecture work, systems programming, and one shared interpreter-to-service capstone project in `examples/rust-deep-capstone`. Go: The Deep Path is the largest path: 36 seminars and 72 problems over 72 hours, from the memory model and escape analysis through generics, concurrency, services, operations, and a staged Stage 6 service capstone in `examples/go-deep-capstone` with handler tests and graceful shutdown. Tutorials use a predict → run → explain → apply loop, worked examples that fade into independent checkpoints, and retrieval questions; they do not copy the source tutorials. The [Content SDK guide](docs/content-sdk.md) documents the native authoring format, and the [Open Learning Pack specification](docs/learning-pack-format.md) documents the portable interchange format.

The learning studio includes named local files and snippets, independent comparison editors, an embedded reference browser, simple task progress, and a lexical code breakdown. Local browser data is best-effort and may be cleared. The breakdown is approximate, not a semantic parser. Some documentation sites block embedding and must be opened separately. Rust and C++ comparison runs send code to external execution services after the user clicks Run.

The method explorer follows the highlighted autocomplete suggestion and shows a separate explanation, examples, and inferred parent path. Every reference language has a searchable method index and local descriptions for its catalogued types; items outside the curated catalogue link to the official references. Instance suggestions omit static helpers, while properties that are read without parentheses stay bare. Rust snippets can be automatically wrapped in a visibly displayed `fn main()`; complete programs are sent unchanged. The opt-in live preview runs the entire Ruby or JavaScript editor in a fresh worker after typing pauses, separate from the main session. It may execute side effects and is not a security sandbox; it does not automatically send Rust or C++ code to remote services.

The playground Code Map presents statically inferred variables and expression steps as clickable chips. In the LeetCode extension, the map can also show values observed during the selected trace. Ruby completion recognizes simple multiline `map do ... end` chains, including `each_cons`; nested blocks and arbitrary Ruby syntax are not fully analyzed. Ruby method colors indicate inferred receiver types and are best-effort.

## Embed the editor

```html
<link rel="stylesheet" href="./src/editor.css">
<div id="editor"></div>
<script type="module">
  import { createEditor } from './src/editor.js';
  import { tokenizeRuby } from './src/languages/ruby.js';
  const editor = createEditor('#editor', {
    value: 'word = "hello"', tokenize: tokenizeRuby,
    onChange: value => console.log(value)
  });
</script>
```

See [the product specification](docs/product-spec.md) and [technology evaluation](docs/technology-evaluation.md). Ruby runtime: [ruby.wasm](https://github.com/ruby/ruby.wasm), loaded separately from the editor.

Method completion is available across the 11 reference languages from local type-based catalogues, with runtime methods added for Ruby and Python where their workers support them. Use arrow keys, Enter or Tab to accept, and Escape to dismiss. JavaScript supports string/array literals and globals such as `var` bindings. Completion does not execute typed expressions. Common Ruby chains such as `word.chars.tally` and `word.split(" ").last` are inferred. Simple unexecuted local assignments are supported; arbitrary chains, control flow, scopes, user-defined types and richer semantic analysis are not fully supported. The catalogues are curated learning references, not complete standard-library inventories; uncatalogued members still work in the language and can be found in the official documentation.

The editor includes line numbers, highlighting for the supported reference languages, bracket pairing, indentation preservation, find (Ctrl/Cmd+F while editing), copy, download, resizing, and method suggestions. Browser editing and accessibility support varies; automated cross-browser and assistive-technology verification is still needed.


Select a variable or supported expression to see its methods in the learning panel. Select a method name to explore the methods of its receiver and view the method guide when available.


Rust support includes syntax coloring, selected standard-library method suggestions, guides and real compile-and-run through the public Rust Playground. The Rust method list is curated, not exhaustive. Type inference never executes code, is heuristic, and marks guesses after unknown chain steps as tentative. Auto-detected Ruby String, Array and Hash methods come from the Ruby runtime. The editor should not be used to execute untrusted code.


Ruby's lightweight inference also follows string arrays produced by `split`, numeric indexing, and `for item in array` loops when element types are known. Indexed results are tentative because an index can return `nil`. Mixed arrays, mutations, dynamic values and other Ruby syntax can make inference uncertain or unavailable.

## Ruby Trail

Open **Ruby Trail** from the playground to explore Ruby lessons, a prediction review, and a guided tour of the official documentation. Progress and notebook entries stay in this browser. See the [Ruby Trail guide](docs/ruby-trail-guide.md) and [development journal](docs/ruby-trail-journal.md) for usage and current limits. The longer SDK-authored Ruby, Ruby Mastery, Rails, Rust, Rust Mastery, and Go paths live in **Learn**.

## Content SDK and Open Learning Pack

Add a problem, a tutorial, a problem set, or a whole learning path with one declarative pack. Validation catches missing ids, broken path references, bad quiz answers, and malformed tests before anything reaches the UI. Problems use the existing judge; tutorials render in Learn; paths become tracks with practice links.

- Read the [Content SDK guide](docs/content-sdk.md) for the native schema, a complete example, and an AI authoring prompt.
- Use the [Open Learning Pack format](docs/learning-pack-format.md) to import or export tutorials, LeetCode-style problems, timed problem sets, and paths in one standard `.learning-pack.json` file. The [agent brief](docs/learning-pack-agent-brief.md) is a copy-ready contract for another author or model.
- Run `node tools/learning-pack.js validate path/to/pack.learning-pack.json` to check a universal pack; `node tools/learning-pack.js convert ... --to content` produces a native pack.
- Run `npm run validate:content` to check every shipped native pack.
- Run `node tools/validate-content.js path/to/pack.js` to check one new native pack before adding it to `app/content/index.js`.

See the [small complete example pack](examples/learning-packs/python-arrays.learning-pack.json) for a demonstration with two tutorials, three problems, two problem sets, a glossary, and a staged path. The agent brief's course blueprint is larger (8–20 tutorials and 5–15-problem sets).

**Editor insights:** The shared editor's panel includes code overview, inferred bindings, chains, recorded trace navigation, a self-reported skills checklist, find/replace, line navigation, and appearance settings. In the LeetCode extension, select a live variable to browse available methods. Trace markers navigate recorded steps; they do not pause execution. Coverage varies by language and inference never evaluates source merely to show a suggestion.
In **Explore your code → Appearance**, choose a preset or adjust the syntax, text, background, gutter, caret, and selection colors. Edits apply immediately and the active palette is remembered locally. Enter a name and choose **Save** to keep a snapshot. Select a saved theme and choose **Load** to restore it. **Export current** downloads a JSON theme file. **Import** previews that file in another browser or in the extension, where you can save it under a new name. Browser data clearing removes local themes, so export any favorites you want to keep.

### Explore values and customize the workspace

Under the shared editor, open **Explore your code → Trace** after a run that records steps. The line-frequency bars jump to the next recorded visit to a line. The value comparison shows which bindings appeared, changed or left the snapshot. When a variable has at least two numeric readings, select its name to see its history. Use the slider to inspect a step. A gap means that step had no numeric reading for the selected variable.

In the type and method explorer, preview a string, a flat collection or a string-frequency tally to see its distribution alongside the actual before-and-after values. Bars show up to eight of the most frequent values. The full preview stays available above the chart.

Open **Explore your code → Appearance** to choose a preset or combine a light workspace with a dark editor. Under **Workspace colors**, search by component or hex value, or choose **Pick from page** and click the surface you want to change. Adjust RGB and opacity, or reset a swatch. Elements using the same swatch update together. Editor syntax, selection, caret and gutter have their own controls. Save named themes in this browser or export JSON to move one between the app and extension.
