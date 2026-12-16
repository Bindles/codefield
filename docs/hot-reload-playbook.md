# First paint, live swaps and Rust hot-reload notes

This page records the transferable lessons from the Playground speed work on
16 December 2026. It is written for a reader who wants to apply the same ideas
to a Rust hot-reload workflow (for example a Tauri/wry desktop app, a local web
server for a Rust tool, or a WASM front end that reloads itself). The measured
numbers come from this repository's local headless Edge benchmark; treat them
as a guide to where the time went, not as a promise for another stack.

## The measured findings

| Finding | Evidence in this repository |
| --- | --- |
| Cold-cache layout was dominated by font variety, not by bytes. | Under a fresh browser profile with `Network.clearBrowserCache`, the static shell with many font families, weights and sizes spent about 140–150 ms in layout and loaded in 173–185 ms. Reducing the critical CSS to one weight, four sizes, one UI family and one code family cut layout to about 41–49 ms and load to about 70 ms. The same HTML without the font override still spent about 33–37 ms in layout, so font setup plus the first layout was the floor. |
| Moving deferred markup out of the HTML cut first paint without slowing hydration. | `app/index-deferred.tpl` (11,424 B) moved from an inline `<template>` in `app/index.html` into a generated module inside the route bundle. The HTML fell from 52,355 to 39,597 B raw and from 11.7 to 9.3 KiB transferred; the first paint stayed at 0 subresources and hydration was 182 ms in the final flicker probe. |
| Duplicate stylesheet loading is easy to create and easy to miss. | The runtime route link marks `data-core-sources`, so `core-foundation.js` does not fetch the two source sheets already folded into the route CSS. Before that flag the hydrated page fetched three CSS files instead of one. |
| Layer order can break when a stylesheet is removed. | Removing the old route link during a media change let the `playground-cockpit` layer move ahead of `frame`, which collapsed the 1024 px value-history layout. Keeping both links in place preserves the cascade order. |
| A swap needs an atomic visual boundary. | Hydration runs inside `document.startViewTransition`: the old static snapshot stays on screen while the stylesheet activates, the template mounts and the bundle imports. Desktop and tablet use a 150 ms cross-fade; 699 px and below and `prefers-reduced-motion: reduce` use 1 ms so a phone does not see a double-exposure ghost. |
| Hydration time is style and layout work, not download time. | A CDP trace of hydration showed about 226 ms in `UpdateLayoutTree` across 24 recalcs and 163 ms in `Layout` across 13 layouts. A warm-cache prefetch probe did not reduce hydration time. The real cost was repeated style recalculation and layout during initialization, which is a separate target from transfer size. |
| Moving mount rules into a source module keeps the build honest. | `app/index-shell.js` now exports `mountShell`; `tools/build-routes.js` injects only the template text and a first import. `tests/route-build.test.js` checks that the shell mount code appears before the app entry marker and that fallback selectors read explicit link markers. |

## Ten rules that carried over

### 1. Paint before the application runs

The Playground serves a static shell with inlined critical CSS and no
subresources before interaction. The route CSS, the app bundle and the deferred
workspace template load only on the first trusted intent, with an idle
fallback. Everything a visitor can see first is in the document response.

For Rust hot reload: keep an owned, static shell (HTML plus critical CSS) that
does not depend on a fresh compilation. Compile templates and critical CSS at
build/watch time and serve them from memory or a small cache. Do not make the
first pixel wait for a WASM module, a full panel bundle or a dev-server
handshake. If the app is a desktop webview, the shell can be a local file or a
built-in response that never reloads during a code change.

### 2. Keep the critical layer small and font-simple

The shell has one font weight, four sizes and two families. Bold text on the
shell uses `text-shadow: .35px 0 0 currentColor` instead of a second font
weight. This avoids extra font faces and shaping work on a cold cache.

For Rust hot reload: do not ship a large font matrix in the reloadable shell,
and keep font files content-stable across rebuilds so the browser reuses its
font cache. When a CSS reload happens, only rules that actually change should
be replaced; a full swap of a hundred font variants forces a fresh layout.

### 3. Put the full stylesheet in a hidden state and swap it atomically

The route sheet is inserted with `media="print"`, which makes the browser
download it without applying it to the static shell. At hydration, `activate()`
sets `media="all"` and waits for the sheet to load. View Transitions hold the
old snapshot while the DOM and CSS change together.

For Rust hot reload: compile the new stylesheet off-screen, load it into a
hidden or inactive stylesheet handle (for example `media="print"`, a disabled
`<link>`, or a detached `CSSStyleSheet`), and swap it in one frame. Only after
the new sheet is ready should the old one be removed or disabled. This is the
browser equivalent of double-buffering a GPU resource: the visible state is
never a half-built one.

### 4. Treat cascade layer order as an invariant

The first stylesheet that declares `@layer` fixes the layer order for the page.
A later sheet cannot move a layer forward by declaring it again. Removing the
first sheet can therefore reorder the whole cascade. The Playground keeps
loaded route sheets in place across viewport changes and keeps the layer
wrappers in the folded core stylesheet.

For Rust hot reload: put a small, stable layer-order preamble at the top of the
page and never rebuild it as part of a hot change. If a new stylesheet must
declare layers, use the same order. If you swap a whole bundle, keep the old
sheet until after the new one is applied, then remove it. Test computed styles
of an element that depends on two layers, not just one screenshot.

### 5. Mark what is already loaded

The Playground's runtime route link carries `data-core-sources`; other route
links carry `data-sources` on the link itself. The fallback loaders in
`core-foundation.js` and `signature.js` read only those link markers and skip
files already inside the bundle. The inline split script keeps its
`data-sources` attribute for build-time discovery, but the runtime link no
longer copies the 420-byte source list into JavaScript, and `signature.js` no
longer accepts an unrelated `data-sources` element as a bundled link.

For Rust hot reload: have one asset manifest (JSON or an in-memory table) that
says which source files are folded into which bundle hash. The client and the
dev server must both read it, so a reload does not inject a second copy of a
module, CSS file or font that is already in the bundle. When the manifest
changes, publish the new hash in the same message as the reload event.

### 6. Move deferred markup out of the first response

Moving the 11,424-byte deferred template into a JS module cut the initial HTML
by about 24% and the transfer by 20%. The generated module still mounts the
markup before the app entry code runs, so no visible control is lost. The mount
rules live in `app/index-shell.js` (`mountShell`), not in a build-script string;
the build injects only the template text and a first import. The boot script
pays one local module parse on intent, not on first paint.

For Rust hot reload: split markup by when it is needed. Send only the shell at
startup; keep panels, dialogs and below-fold regions as deferred fragments.
Reload a fragment by replacing its container, not by reloading the document.
For server-rendered Rust templates (Askama, Maud, Tera, MiniJinja), a
hot-reload watcher can re-render only the changed template and send the new
fragment with a target id; the client swaps `innerHTML` or morphs the matching
nodes while keeping focus and state.

### 7. Model reload as a state machine with a generation token

Hydration has several asynchronous steps: download the sheet, wait for the
current viewport's sheet, mount the shell, import modules, set
`data-cf-hydrated`, and load post-hydration extras. Two races were fixed:
a resize while the sheet was pending must finish on the sheet for the new
viewport, and a first tap on the static `Run code` button must replay on the
hydrated `#run` button.

For Rust hot reload: assign a generation number to every build and every
reload request. If an edit arrives while a compile or restore is in flight,
keep only the newest request and discard stale results. Queue input events
that arrive during a swap, or make the swap synchronous within one frame.
A reload that fails should keep the last good asset and show an isolated error
overlay. The running UI should never be left in a "no stylesheet" or
"half-swapped" state.

### 8. Use content hashes, sidecars and immutable caching

`tools/build-routes.js` writes content-hashed route files and precompressed
Brotli q11 sidecars. Two consecutive builds must produce byte-identical
`app/index.html`. Hashed assets get `Cache-Control: immutable`; the local
server serves the sidecar bytes without recompressing on each process start.
The cold benchmark reads the build id from `data-bundle` in the HTML, because
the static first paint loads no bundle at all.

For Rust hot reload: hash each output with a fast stable hash (BLAKE3, xxHash
or SHA-256), include the hash in the URL, and cache compressed bodies on disk
or in memory. On a rebuild, write the new content to a temporary file and
rename it into place atomically, then update the manifest. If the hash did
not change, do not send a reload event. For development, keep the old hashed
URLs valid until connected clients have received the swap message.

### 9. Benchmark cold paint and warm reload separately

A cold-paint benchmark needs a fresh browser profile, disabled HTTP cache,
disabled or bypassed service worker, and a check that the build id matches the
tree. A warm-hydration or hot-reload benchmark needs a warm profile and a
measured edit-to-visible-paint interval. Mixing them hides regressions. The
local benchmark also calls `Network.clearBrowserCache`; that call clears the
browser's font and style caches, so the first layout is slower and exposes
font-cost regressions that a normal reload would hide.

For Rust hot reload: keep three separate stopwatches:

1. **Edit to artifact:** file change to finished rebuild (incremental compile,
   CSS bundle, asset hash, manifest write).
2. **Artifact to browser ready:** transport, download or local read, parse,
   compile and style load.
3. **Swap to stable frame:** DOM/style mutation, layout recalculation and the
   next painted frame.

Log these phases from the dev server and from the browser runtime. Optimize
whichever phase dominates; do not confuse a fast rebuild with a fast visual
swap. Keep a deterministic fixture and report medians, not single samples.

### 10. Keep the runtime honest under failures and hidden work

The Playground retries failed lazy imports, keeps state such as typed editor
text and focus across hydration, and only sets the hydrated flag after the
activation promise resolves. The service worker warms hashed boot assets once
after activation, bounded and de-duplicated. The static shell stays in the
DOM until the replacement nodes exist.

For Rust hot reload: make every reload step observable and reversible. Keep
the previous DOM/CSS available until the new version is fully mounted; if a
new WASM module or template fails to evaluate, roll back to the previous
generation. If you use a service worker or a local asset cache, skip warming
while a reload is pending and never let a cached old bundle overwrite a newer
manifest.

## Mapping to Codefield's live visual hot-reload (HV01)

`docs/live-visual-plan.md` records the product gap: live preview steps take
385–817 ms, and card HV01 targets under 50 ms per step. Rust, C, C++ and Go
try a local toolchain first and fall back to a hosted compiler; a cached local
Rust run measured 312 ms cold against 13 ms cached. The plan also notes that
current runs start a worker per run, which is a large fixed cost to remove.
Apply the findings above to that runner as follows:

1. **Keep the shell, CSS and fonts fixed during a re-run.** A live step should
   update only the result, value and trace regions. Do not reload the route
   stylesheet or change font faces on each edit; the cold-layout probe showed
   that font setup alone can cost tens of milliseconds. Swap only the data
   panels and reuse the existing DOM around them.
2. **Reuse a warm runtime and cache the compiled artifact.** Keep the Rust
   worker or local process alive between steps. Key the compile/run cache by
   language, source hash, compiler version and flags (the server already keeps
   a content-addressed local build cache). A 13 ms cache hit shows the runtime
   cost is small enough that the 385–817 ms gap is mostly process, compile,
   transfer and DOM work, not the language itself.
3. **Use a revision token and cancel stale work.** Increment a `revision` on
   every edit. If a run for revision *n−1* finishes after revision *n* starts,
   discard it and keep the last good result visible. Cancel the old compile
   when the runtime allows it; otherwise ignore its output at the boundary.
   This is the same race rule as resize-during-hydration and first-tap replay.
4. **Swap the result atomically and keep input alive.** Keep the editor,
   focus, caret and typed text untouched while a step runs. Queue or replay
   input that arrives during the swap (the static Run tap replay is the same
   pattern). If the trace is a stream, send deltas for one revision and mark
   the final delta; never mix two revisions in one panel.
5. **Measure edit-to-paint for HV01 directly.** Stamp `edit`, `compile start`,
   `artifact ready`, `DOM swap` and `next paint` (for example with
   `performance.mark` and a small fixture). Record the median and p95 on a warm
   runtime and report the cold path separately. Do not publish an under-50 ms
   claim until that measurement exists; the same rule applies to Rust host
   hot reload, where the watcher, compiler, transport and paint phases should
   be timed separately.
6. **Next target after first paint: fewer style/layout passes.** The hydration
   trace found 24 `UpdateLayoutTree` calls and 13 `Layout` calls. Add marks
   around app initialization phases, batch DOM reads before writes, and defer
   optional panel initialization that runs before `data-cf-hydrated` is set.
   The goal is a lower count of recalcs, not a smaller bundle alone.

## A small Rust hot-reload architecture that follows these rules

```
watcher (notify / cargo-watch)
  -> incremental builder
       Rust: cargo check/build or dylib/wasm rebuild
       CSS:  lightningcss / parcel_css / tailwind
       HTML: template render per changed fragment
  -> artifact store (content hash -> bytes + brotli/gzip sidecar)
  -> manifest.json (route -> hash, fragment -> hash, css layer list)
  -> dev server / desktop bridge
       GET /assets/<hash>  (immutable, precompressed)
       GET /__reload       (SSE or WebSocket: {generation, css?, fragments?, js?})
  -> browser runtime
       keep static shell + stable layer preamble
       preload new CSS hidden -> swap media/style handles after load
       apply DOM fragment updates in one task
       swap JS modules by generation; replay queued inputs
       set hydrated/latest marker only after all awaits resolve
```

A concrete message and client swap can stay small:

```rust
// Build/watch side: one atomic message per finished generation.
#[derive(Clone, serde::Serialize)]
struct Reload {
    generation: u64,
    css: Option<AssetRef>,       // { href, hash } for an immutable stylesheet
    fragment: Option<Fragment>,  // { id, href, hash } for one DOM region
}
// Debounce edits, build into a temp dir, hash with blake3, rename, publish the
// manifest, then send `Reload` over SSE or the desktop event bridge.
```

```js
// Browser side: keep the visible sheet until the new one has loaded.
async function swapSheet(oldLink, href) {
  const next = document.createElement('link');
  next.rel = 'stylesheet';
  next.media = 'print'; // fetch but do not apply
  next.href = href;
  await new Promise((resolve, reject) => {
    next.addEventListener('load', resolve, { once: true });
    next.addEventListener('error', reject, { once: true });
    document.head.append(next);
  });
  next.media = 'all';
  requestAnimationFrame(() => oldLink?.remove());
}
```

The swap rule is simple: prepare off-screen, verify the new generation,
swap in one task, and remove the old copy only after the replacement is live.

Practical details for each piece:

- **Watcher and builder.** Debounce bursts (50–150 ms) and coalesce changes.
  Build in a worker or background thread so the dev server keeps answering.
  Write outputs with a temporary name plus rename so the server never reads a
  half-written file. Keep a small in-memory map from content hash to bytes.
- **CSS.** Keep the layer-order preamble outside the hot-reloaded CSS. Compile
  to one hash per viewport or feature group, as this app does for desktop and
  phone. On reload, insert the new `<link>` with `media="print"`, wait for
  `load`, then set `media="all"` and remove the old link on the next frame.
  For CSSOM, `sheet.replaceSync(text)` can update an adopted sheet atomically,
  but keep the old sheet's rules until the replacement succeeds.
- **Markup and templates.** Give every reloadable region a stable id
  (`data-cf-region="method-rail"`). The server sends the rendered fragment and
  its generation. The client checks the generation, swaps the region's DOM,
  and restores focus/selection from the old node. Do not reload the whole page
  unless the change affects global state, routing or CSS layer order.
- **Rust/WASM logic.** Put the reloadable logic behind a narrow interface and
  keep owned state in Rust on the host side. In a Tauri app the Rust process
  can hold the state and send serialized snapshots to the webview; in a WASM
  app, swap the module instance and copy state through an explicit
  `export_state`/`import_state` boundary. Treat a failed instantiation as a
  failed generation and keep the previous instance usable.
- **Transport.** A same-origin dev server can use `EventSource` (SSE) for
  one-way reload notices; a desktop bridge can expose the same JSON messages
  over Tauri commands/events. Include `generation`, `reason`, and only the
  hashes that changed. The client acknowledges the generation so the server
  can retire old assets. During a rebuild burst, the server should keep the
  newest pending generation and send it after the current build finishes.
- **Caching.** Hash all immutable assets. In development, serve unhashed HTML
  and manifest with `no-store` or `no-cache`; in release, use immutable
  hashed files and long max-age. Precompute compressed sidecars once per hash
  and keep them across server restarts. In a desktop webview, serve from
  memory or a local file map to skip network framing entirely.
- **Testing.** Add three small checks around the hot path, not a full suite for
  every edit: (1) a computed-style check that spans two cascade layers after a
  swap; (2) a reload-during-input check that edits text, triggers a reload and
  asserts the text, selection and pending click survive; (3) a generation
  check that sends two reloads back to back and asserts only the newest one is
  visible. Measure cold first paint with the cache cleared and warm reload with
  the cache intact.

## Pitfalls seen in this work

- **Removing a stylesheet to "clean up" after a swap breaks cascade layers.**
  Keep it until the replacement is active, and keep the first layer declaration
  stable.
- **Prefetching the app CSS and bundle does not necessarily speed up
  hydration.** In the warm-up probe, parse, style recalculation and layout
  dominated; the network was already local and fast. Profile first.
- **`Network.clearBrowserCache` changes the font cost.** The cold benchmark
  deliberately clears the browser cache; that made the layout text-heavy and
  exposed the font-matrix cost. A normal reload can hide the same regression
  because the font cache is warm.
- **A large critical CSS is not automatically free.** Adding markup and styling
  to the static shell made first paint slower until typography was simplified.
  Measure layout time, not only transfer bytes.
- **Hand-written static shells can drift from the real UI.** The Playground
  keeps a focused layout audit and checks the static shell against the hydrated
  view at several viewport sizes. For a Rust app, add a test that renders the
  full component and the static shell from the same markup source where
  possible.
- **The build is part of the measurement contract.** The budget reads the build
  hash from the boot script (`data-bundle`), so a stale cold-load JSON file
  cannot silently certify a different build. Keep the same identity check in a
  hot-reload benchmark.

## Current measured state (16 December 2026)

Local headless Edge 159 at 1440×900, fresh profile, service worker disabled,
five cold samples on the final build `route-index.7987C564FF.bundle.js`: 73 ms
load (limit 130), 104 ms LCP (limit 170), 0.6 MB heap, 7.8 KiB transfer
(document only), 0 subresources and 0 ms long task. The earlier pass on
`route-index.CBDCCC5518.bundle.js` measured 63 ms load, 96 ms LCP and 0.56 MB
heap; timings move between runs, while bytes and requests stayed flat.
Hydration on first intent measured 182 ms in the earlier flicker probe with
0.021 CLS. Raw sizes on the final build: `app/index.html` 32,191 B,
`app/critical.css` 16,812 B, `app/index-deferred.tpl` 16,537 B, route-index
bundle 178,405 B, initial route CSS 351,859 B; the late sheet is
`app/route-index-late.F5DEB33853.css` (106,162 B raw). Run
`node tools/perf-budget.mjs --run --samples 5` to refresh
`.cache/perf/cold-load.json`; full change history and raw logs are in
`docs/performance-notes.md` and `.cache/perf/` (ignored by git).
