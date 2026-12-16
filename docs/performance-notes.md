# Performance notes

Local Windows run. The phone samples below use headless Chrome at 390×844; the cold-load baseline uses headless Edge at 1440×900. The local server is `127.0.0.1:8765`. The numbers are one cold sample per route unless noted. Treat LCP and heap as directional, not universal.

## Cold-load baseline (service worker disabled)

This is the repeatable baseline for future cold-load comparisons. It is separate from the 390×844 phone samples below.

Command: `npm run perf:cold` writes the raw samples to `.cache/perf/cold-load.json`.

Method: `tools/cold-load-benchmark.mjs` starts a new browser profile for each sample, disables the HTTP cache, removes the service worker API before app scripts run, and also asks CDP to bypass service workers. It checks that `navigator.serviceWorker` is absent and no `sw.js` request is made. Each sample starts after the previous browser closes. Each run loads `/app/` at 1440×900 in headless Edge 158.0.4370.61 on the local server. Seven samples, 2026-12-11. Build: `route-index.6900471865.bundle.js`.

| Measure | Median | Range |
| --- | ---: | ---: |
| Load (navigation start to load event) | 569 ms | 486–585 ms |
| LCP (largest contentful paint) | 288 ms | 272–336 ms |
| JS heap after forced GC | 3.23 MB | 3.23–3.24 MB |

The median uses every sample and is not a trimmed mean. Use the same command, viewport, sample count, browser, build, and local machine for comparisons. The local server removes wide-area network latency, so these numbers compare app work, not hosting.

## Clean-machine remeasurement (11 December 2026, later)

Earlier quality and phone checks had left about 2,000 headless Edge processes
running. They made the first seven-sample runs slow and noisy. After stopping
only the temporary `codefield-*` profiles, the unchanged build measured:

| Measure | Median | Range |
| --- | ---: | --- |
| Load | 287 ms | 274–302 ms |
| LCP | 396 ms | 372–420 ms |
| JS heap after GC | 3.27 MB | 3.27 MB |
| Long tasks | 114–139 ms | — |

This is the current comparison point. The older 569 ms / 288 ms table above
belongs to an earlier build and a different machine state; do not mix them.

## Learn pack preload — 12 December 2026

`app/learn.html` now carries a generated conditional `modulepreload` map for
the saved path, the Rust entry point, and every lesson track. The early inline
script chooses the track, and `learn-initial.js` uses the same rule for the first
lesson. A focused browser test
opens the real Rust lesson at 1440×900 and 320×568 and fails above 1,000 ms;
it checks the visible shell and the title "The first Rust program", not a
synthetic timing mark.

Normal 1440×900 samples, local headless Chrome on this machine:

| Lesson | Loader clear | LCP | CLS |
| --- | ---: | ---: | ---: |
| Default | 359 ms | 388 ms | 0.053 |
| Arrays and loops | 388 ms | 424 ms | 0.053 |
| Rust | 420 ms | 444 ms | 0.053 |

These are single local samples, not a hosting or real-phone claim.

Under a 150 ms / 1.2 Mbps profile, the selected pack started at **174 ms with
the preload** against **1,298 ms without it**. The loader cleared at **1,491 ms
against 1,934 ms** with a saved Rust lesson, and at **1,519 ms against
1,944 ms** on the Rust URL. The pack is not smaller; its request starts earlier
and the first lesson no longer waits for the page module to choose it.

Tested against the clean baseline:

| Idea | Load | LCP | Result |
| --- | ---: | ---: | --- |
| `content-visibility` on below-fold panels | 295 ms | 404 ms | No gain; reverted |
| Delay the body-wide watcher until load | 324 ms | 460 ms | Worse; reverted |
| Lazy method list (no 180 ms first-binding pass) | — | — | Heap 3.27 → 2.88 MB, but the tablet code map failed 3 layout checks; reverted |
| Remove board CSS from the Playground bundle | — | — | Failed 3 code-map layout checks; reverted |
| Static live-preview markup | — | — | No clean gain; reverted |

No application performance change was kept in that test pass. The only kept
change there is in `tools/cold-load-benchmark.mjs`: it now kills the full
browser process tree per sample on Windows, so later runs do not leak thousands
of Edge processes. The separate editor pass above is the change from this
session.

## Editor render — 12 December 2026

This is an isolated editor A/B test, not a full Playground or phone claim. The sample is 500 copies of one Ruby line (23,889 characters), larger than most
lessons and deliberately repeated. It stresses the same method chain, so it is a
worst case for the old per-method inference; it is not a general file. The same
local headless Edge 159.0.4402.55 opened a minimal editor page with the Ruby
tokenizer and rendered the source 5 times to warm up, then 50 times. Numbers are
medians. The before page used commit `f05a84d`; the after page used this working
tree. This was a one-off local A/B, not a committed benchmark command; treat the
numbers as directional.

Ranges below are from three runs; each run reports the median of 50 renders.

| Path | Before | After | Change |
| --- | ---: | ---: | ---: |
| Same text (caret-only render) | 588–603 ms | 27.6–27.8 ms | 21–22× faster |
| Changed text (typing render) | 599–602 ms | 106–107 ms | 5.6× faster |

The main cost was the Ruby tokenizer calling `inferContext` for every `.method`
token, and each call rescanned the file from the start. A 500-method file took
about 356 ms just to tokenize. The tokenizer now reuses a method colour for the
same receiver/chain while the line that assigns that receiver is unchanged; a
reassignment re-infers. The editor also reuses the token list when only the
caret moves, and reads computed style once per overlay pass instead of once per
overlay. Method colours and layout are unchanged in the focused tests,
including a reassignment case.

## Shell CSS bundle and byte budget — 12 December 2026

The Playground head imported five shared shell sheets with `@import`
(`workspace-frame`, `core-foundation`, `playground-cockpit`, `signature`,
`lyra`). That is a serial fetch chain of unminified files with `?v=` query
strings, so every visit revalidated five requests and rebuilt about 480 KiB of
CSS text. `tools/build-routes.js` now folds them into one minified,
content-hashed `route-core.<HASH>.css` that keeps the `layer(frame)` wrapper, so
the cascade order is unchanged. `app/core-foundation.js` and `app/signature.js`
read the new `link[data-core-sources]` as the "already in the head" signal
instead of the old inline block, so they no longer inject a second copy under a
different `?v=`.

Cold load of `/app/` at 1440×900, service worker disabled, five samples, local
server, build `route-index.9FEE7D8A68.bundle.js`:

| Measure | Before | After |
| --- | ---: | ---: |
| Transfer | 525.7 KiB | 498.3 KiB |
| Requests | 63 | 58 |
| Decoded bytes | 2,027 KiB | 1,904 KiB |
| Shell CSS | 5 requests, 87 KiB | 1 request, 46 KiB |
| Shell CSS cache | `no-cache`, revalidated | `immutable`, 1 year |

Load and LCP were measured with an interleaved A/B (A, B, A, B; five samples
each) to separate the change from machine drift. Load medians were 413/415 ms
before and 403/463 ms after; LCP medians were 584/608 ms before and 572/640 ms
after. The ranges overlap, so this pass claims the byte, request and caching
reduction and makes **no timing claim** on the local server, which has almost
no network cost.

The Playground boot gate now also clears on `DOMContentLoaded` as well as
`load`, because the route module has rendered the editor by then. This is a
fallback, not a measured change in LCP.

The local server compresses content-hashed route files with brotli quality 9
and gzip level 9 (and keeps quality 5 for files that can change), because the
result is cached per file and paid once.

`npm run perf:budget` measures five cold samples and fails when a median passes
the limits in `docs/perf-budget.json`: load 520 ms, LCP 700 ms, heap 4.2 MB,
transfer 560 KiB, 62 requests, longest long task 320 ms. The current build
reported 407 ms load, 580 ms LCP, 3.4 MB heap, 498.3 KiB transfer, 58 requests
and a 265 ms long task, so all six measures pass.

## Changes

1. Stopped loading `workspace-palette.js` eagerly on the 15 app pages that had it. The 37,803-byte minified colour index is now imported only when Appearance opens or a saved light/custom workspace needs it. Its source file is 41,417 bytes; the build minifies it.
2. The Playground no longer warms Ruby or JavaScript two frames after paint. The session worker starts on the first editor keydown, editor focus, or Run focus.
3. The Python method-reference worker closes after 60 seconds with no pending lookup and clears its method cache. A failed or timed-out lookup now starts the same idle countdown.
4. The service worker now registers after first paint and an idle window, so shell caching does not compete with the first route. It still caches the palette for offline Appearance.

## Playground

| Measure | Before | Final |
| --- | ---: | ---: |
| Cold resource entries | 64 | 60 |
| Palette request on first load | 1 | 0 |
| Language worker before intent | yes | no |
| JS heap after GC | 3.47 MB | 3.29–3.34 MB |

The palette request was exactly 37,803 bytes. A single byte total is not a fair before/after number here: the server compressed the final run and the dynamic import changed shared chunks. Use the request count and the network log instead.

LCP samples after the changes ranged from 204 ms to 364 ms on this busy local machine, so this pass makes no timing claim. A reader who does not touch the editor loads no language worker: a fresh Playground has zero `worker` resources until the first editor keydown or focus. A keydown then starts `ruby-worker.js` and the output reaches `READY`.

## Other routes

The 15 pages that loaded the palette dropped the same 37,803 bytes and one request. The other pages never loaded it. Learn and Practice timing samples moved in both directions between runs, so this pass makes no LCP claim for them. Learning Lab had 20 resources both before and after. Its bytes and timing did not change.

## Ranked next work

`docs/performance-ranking.md` uses this cold-load baseline to rank the next
five performance ideas by expected gain and effort. It is analysis only; no
application code changed for that ranking. The top item is the single 247 ms
startup long task, followed by lazy-mounting the method rail and code map.

## Budget check

`node tools/perf-benchmark.js --mode browser --base http://127.0.0.1:8765 --out .cache/perf/final-lazy-palette.json` passes. The method list render budget still passes in `tools/method-render-budget.mjs`.

The larger `PERF-01` target (3× speed, 2.5× less memory) is not met by this pass. The board keeps that card queued rather than claiming it.

## Startup, signature hooks and paint containment — 12 December 2026

This pass implements ranks 1–4 of `docs/performance-ranking.md` on the
Playground. The card table is in `docs/perf-tasks.md`.

1. **Startup split (`app/app.js`).** The hidden method reader, its collapsible
   card tab, the studio shelf and the reference drawer are now built by
   `mountSecondaryWorkspace()`. It runs at the first `pointerdown`, `keydown` or
   `focusin`, or from `requestIdleCallback` with a 900 ms timeout. Every other
   reader lookup was already null-safe, so the boot path does not wait for the
   deferred nodes. The reference rail link mounts the workspace first, then
   opens the drawer.
2. **Signature hooks (`app/signature.js`).** The `MutationObserver` on
   `document.body` is gone. Seven named mounts are observed with the narrowest
   options that catch their real replacement, an observer re-attaches when its
   container is replaced, and four bounded retries (120/500/1400/2600 ms) cover
   mounts that land late. The seven enhancement passes and the 60 ms resize
   handler are unchanged.
3. **Paint containment (`app/signature.css`) was measured and removed.** A
   seven-sample headless Edge A/B on 13 December 2026 compared the build with
   the three `content-visibility: auto` rules and the same build without them.
   The Playground was flat at 1440×900, 1366×768 and 390×844:

   | Playground size | Paint on | Paint off | Layout on | Layout off | Scroll on / off |
   | --- | ---: | ---: | ---: | ---: | ---: |
   | 1440×900 | 3.8 ms | 3.9 ms | 127.3 ms | 127.6 ms | 2,273 / 2,273 |
   | 1366×768 | 3.8 ms | 4.1 ms | 128.2 ms | 131.1 ms | 2,141 / 2,141 |
   | 390×844 | 1.8 ms | 1.8 ms | 102.9 ms | 102.7 ms | 1,308 / 1,308 |

   Paint and layout are the medians of the trace event sums for the load
   window. The two builds ran in separate blocks; the off block ran on a busier
   machine (Playground load 277 ms vs 206 ms at 1440×900), so read the small
   deltas as noise. The 390×844 scroll height was 1,308 in all seven samples in
   both blocks. The targets were not eligible to skip paint: the insights panel
   was on screen, the reference panel was 0×0, and the Practice output panel was
   hidden while the visible result pane was not targeted. Practice paint traces
   differed between the blocks, but the output panel was hidden in every sample,
   so the difference is not a deferred paint of that pane. Removing the rules cut
   501 bytes from the shell CSS (358,726 to 358,225). The Learn bundle also
   carried the insights and Practice rules (dead selectors); its sheet dropped
   342 bytes (424,905 to 424,563) and was rehashed.

   The first full build also refreshed unrelated route CSS and UI history; that
   refresh produced five layout-audit failures. I reverted it, kept only the new
   core sheet, the rehashed Learn sheet, and their two page links, and the
   isolated Playground/Practice tree passes 116 of 116 checks at the three
   sizes. The one-off harness and raw samples are in
   `.cache/paint-ab/` (`benchmark.mjs`, `on.json`, `off.json`); it is not a
   committed command. The live deploy at the time of the deployed-load
   measurement still included the rules.
4. **The CSS purge (rank 5) was measured and reverted.** Removing 61 rules that
   no page or script text can match cut 4,788 bytes of raw source but only 74
   bytes of minified `route-index` CSS, because the same rules also ship from
   the core shell sheet. No byte gain for a change that touches 15 shared sheets
   is not worth the risk on pages outside the audited set, so those sources are
   unchanged.

Two budget runs on the same build (`route-index.D8C9A22F80.bundle.js`, 1440×900,
five cold samples, local server) reported:

| Measure | Run 1 | Run 2 | Limit |
| --- | ---: | ---: | ---: |
| Load | 393 ms | 444 ms | 520 ms |
| LCP | 584 ms | 628 ms | 700 ms |
| JS heap | 3.4 MB | 3.4 MB | 4.2 MB |
| Transfer | 498.7 KiB | 498.7 KiB | 560 KiB |
| Requests | 58 | 58 | 62 |
| Longest long task | 243 ms | 245 ms | 320 ms |

The two runs differ by 51 ms of load and 44 ms of LCP, so this pass makes **no
timing claim**. That pass left the startup long task at 243–245 ms; the next
section splits the shared route graph that dominated it.

Checks on the combined tree: `npm run test:unit` ran 1,072 tests with 1,068
pass, 0 fail and 4 skipped; `tools/layout-audit.js` at 1512×950, 1440×900,
1024×768, 390×844 and 320×568 on the Playground and Practice reported
`failed: []`; `tools/browser-smoke.js` reported all checks passed;
`npm run perf:budget` kept all six measures inside budget; `npm run sites:stage`
and `npm run sites:check` matched 770 files and passed 37 worker checks.

The Playground frame in `app/ui-history/2026-12-12/` was re-captured after
these changes and still shows the rail tabs, method explorer, code insights and
studio. The deferred reader is not in that frame because no method is selected
there.

## Startup module split — 13 December 2026

The Playground boot graph parsed 1,023,561 bytes of minified JavaScript across
43 files. The largest optional groups were the 218 KB shared editor chunk
(method info, live values, insights, file manager and value explorer), the
106 KB content/language chunk, the 58 KB AI/offline chunk and the 48 KB
practice/judge chunk.

- `app/app.js`: the AI studio loads on the first click in `#ai-studio` or on
  `#editor-coach`/`#studio-connect`; the small `lazy-coach` facade still owns the
  header toggle. The practice lab loads on the first intent in `#practice` or
  `.toolkit`, and at boot only for a `?problem` handoff. The studio shelf loads on
  the first interaction; the idle mount is gone. The shelf imports `modelSettings`
  from `ai-studio`, so that first shelf interaction also loads the AI/offline
  chunk; a cold load does not.
- `app/workspace-editor.js`: on the Playground, insights, file manager, value
  explorer, type actions and the model panel mount immediately after the editor.
  The pointer/key/focus/scroll listeners only retry a failed import or a host
  that is not attached. Other editor surfaces mount them as before. The editor,
  code map and method rail stay eager.
- `app/style.css`: the selected-method rows get a 24 px minimum target.

Boot graph: 1,023,561 → 668,874 bytes (−354,687, 34.7%); 43 → 33 files. The
218 KB chunk split into 93,856 + 47,128 + 33,314 bytes; the 58 KB AI and 48 KB
practice chunks left the boot graph. The 106 KB content/language chunk stays
because `content.js` is first-paint data; its language operations and shared
completion are grouped with content in this build. The 93.8 KB chunk with
`method-info` and live values also stays: the code map and the automatic first
method detail use it. A future pass can split `method-info` and delay that
automatic detail.

Five-sample budget on the final tree (build
`route-index.C95FEA81BE.bundle.js`, 1440×900, local server):

| Measure | Before | After | Limit |
| --- | ---: | ---: | ---: |
| Load | 437 ms | 185 ms | 520 ms |
| LCP | 656 ms | 276 ms | 700 ms |
| JS heap | 3.5 MB | 2.7 MB | 4.2 MB |
| Transfer | 502.3 KiB | 395.4 KiB | 560 KiB |
| Resources | 60 | 52 | 62 |
| Longest long task | 263 ms | 77 ms | 320 ms |

All six measures pass. The long task is the maximum of five samples; the final
run gave 77 ms, while earlier runs on this machine gave 144–200 ms, so treat
the long-task change as noisy, not a precise point.

A pointer event mounted all five Playground editor panels; the coach opened from
`#studio-connect`; the practice bar mounted; no console errors. The layout audit
at 1440×900, 1366×768 and 390×844 passed 116/116.

The shared chunk graph was rebuilt, so every route module script was rehashed;
26 route HTML pages and 110 route JS files changed in this tree for that reason.
Route CSS links were restored to their pre-task hashes. The Playground route CSS
(`route-index.9C417C0B11.css`) is the build output from `style.css` and
`playground-workspace.css` with the 24 px selected-method target and a visible
desktop rail. Core `route-core.385D9449E3.css` and Learn
`route-learn.5EEB562B04.css` remain.

## Deployed cold, repeat and restart load — 13 December 2026

This measures the deployed site, not the local server. Command:
`npm run perf:deployed`, which writes `.cache/perf/deployed-load.json`. Target:
`https://codefield-gz63gc.freebuff.site/app/`, build
`route-index.D8C9A22F80.bundle.js`, 1440×900, five fresh profiles in headless
Edge 159.0.4402.55. The network shape is Lighthouse Fast 3G: 150 ms latency,
1600 kbps down, 750 kbps up, with no CPU throttle. Each sample clears the HTTP
cache and loads the route (cold). It then loads the same URL again with the
cache enabled (repeat, same session), closes the browser, reopens the same
profile and loads the URL once more (repeat after restart). The restart keeps
the disk cache but pays DNS, TLS and connection setup again. The service worker
API is removed before app scripts run, so this measures the HTTP cache, not the
offline shell.

| Measure | Cold | Repeat | Repeat after restart |
| --- | ---: | ---: | ---: |
| Load | 3,621 ms (3,606–3,819) | 433 ms (422–586) | 456 ms (443–610) |
| LCP | 3,816 ms (3,796–4,076) | 592 ms (580–844) | 560 ms (532–760) |
| TTFB | 218 ms (208–244) | 158 ms (156–165) | 217 ms (193–230) |
| HTML document | 9.1 KiB | 9.1 KiB | 9.1 KiB |
| Subresources | 548.7 KiB | 0.9 KiB | 0.9 KiB |
| Subresource requests | 60 | 59 | 59 |
| HTTP cache hits (CDP) | 0 of 61 | 56 of 60 | 56 of 60 |

The cache counts include the HTML navigation; the request row counts subresources
only.

Another five-sample run of the same build measured 3,776/433 ms, and a
one-sample re-check measured 3,512/310 ms for cold/same-session repeat, so read
the wall-clock medians with a range of about 0.3 s across runs and samples. The
final report and the re-check agree on 60 subresource requests and 56 of 60
cache hits, with subresource bytes within 0.5 KiB. These numbers come from this
machine's route to the Cloudflare edge, not a global claim.

The same-session repeat reuses 56 of 60 tracked responses from cache and saves
547.8 KiB. The restart keeps the same 56 of 60 and the same 0.9 KiB subresource
traffic. Its load is 456 ms against 3,621 ms cold, so the cache saving survives
the new process; the 217 ms TTFB includes DNS, TLS and connection setup again.
The three hashed shell files return with a 0-byte transfer and
`deliveryType: "cache"` in both repeat phases.

Four requests still go to the network: the HTML document (9.1 KiB,
`max-age=0, must-revalidate`), the web manifest, a Cloudflare RUM beacon, and
`ruby-official-docs.json`. The manifest and Ruby docs are revalidated, and the
RUM request is a 204 beacon. Each costs 300 bytes, 0.9 KiB together. The
measured repeat saves about 3.2 s of load on this profile.

About 515 KiB of that 547.8 KiB is the cached route assets, including the hashed
shell. The rest is the 32.9 KiB Ruby docs body that is revalidated instead of
downloaded again, so it is not an immutable-cache win.

Cold LCP is not set by the shell CSS. The largest route chunk (74.6 KiB) starts
at about 1.3 s and ends at about 3.2 s, then LCP lands at about 3.8 s. The shell
CSS and main bundle are already downloaded by about 1.4 s.

### Hashed shell CSS

The old head at `f05a84d` used five `@import` shell sheets. They are still
deployed at their source URLs, so both paths can be measured on the same edge.
The five sheets on today's deploy are not the exact files at `f05a84d`:
`app/signature.css` gained 40 lines in the paint-containment pass (removed from
this source tree on 13 December after the flat paint check; the live deploy
still has them), so this comparison slightly overstates what the old head would
have saved. Command:
`npm run perf:encodings`, which writes `.cache/perf/encodings.json`. It makes
three requests per encoding and reports the median. The browser receives zstd
for both paths:

| Shell path | Requests | zstd | brotli (edge) |
| --- | ---: | ---: | ---: |
| Five deployed source sheets | 5 | 85.7 KiB | 79.2 KiB |
| One hashed `route-core` sheet | 1 | 56.7 KiB | 51.6 KiB |

The single hashed sheet saves about 29 KiB (about 34%) and four requests on the
measured browser path, or about 27.5 KiB against the edge's brotli. The
comparison is the five-file source path against the new minified bundle, so it
measures the whole change, not bundling alone. It makes no wall-time claim for
the four missing requests. Edge zstd is not byte-identical for every request:
repeat requests measured the route-core sheet between 56.1 and 56.7 KiB and the
three shell files between 163.2 and 163.8 KiB, so treat the last 0.5 KiB in
these tables as noise.

### Immutable caching

The cold responses for `route-core`, `route-index` CSS and `route-index` JS
carry `Cache-Control: public, max-age=31536000, immutable` and arrived with
`CF-Cache-Status: HIT`. On both repeat phases the browser reports
`fromDiskCache: true` for all three, with 0 bytes. Their durations were 2–19 ms
in the same session (medians of 6–10 ms by file) and 5–10 ms after restart
(medians of 5–6 ms). Subresource transfer falls from 548.7 KiB to 0.9 KiB, and
load from 3,621 ms to 433 ms in the same session or 456 ms after a restart. The
HTML document is still downloaded at 9.1 KiB every time. The old five source
sheets are not content-hashed; they get one hour of caching, not one year of
immutability.

### Brotli 9 on the real edge

The deployed site is a Cloudflare Worker on `env.ASSETS`. `server.js` and its
brotli quality 9 encoder are not in that path. The browser offers
`gzip, deflate, br, zstd`, and the edge answers with zstd. A request that asks
for `br` or `gzip` gets that encoding instead, so the edge can serve all three.
`npm run perf:encodings` measured the three hashed shell files (two CSS, one JS)
with three requests per encoding and reports the median body size:

| Encoding | Compressed body | Versus actual |
| --- | ---: | ---: |
| zstd (served to the browser) | 163.8 KiB | — |
| brotli (edge) | 154.2 KiB | 9.5 KiB less |
| gzip (edge) | 149.0 KiB | 14.8 KiB less |
| brotli q9 (local encode) | 133.0 KiB | 30.8 KiB less |

The local q4 encode differed from the edge's brotli by 24–197 bytes per file in
this run, so the edge's output behaves like quality 4, not 9. Brotli 9 therefore
saves nothing on the deployed site today; the browser path does not use brotli
at all. A Safari or Firefox path can differ. If the deploy served the same bytes
at q9, the three files would be about 30 KiB smaller than the current zstd
responses. Repeat requests measured 30.2–30.8 KiB, because only the zstd side
moved.
These are byte comparisons, not a claim about wall time: the cold load shares
200 KB/s across parallel requests and is dominated by the route chunk. A
worker-side fix would need precompressed q9 assets; removing `zstd` from the
request would move the browser to the edge's brotli, not to quality 9. Neither
change is part of this measurement.

`npm run perf:budget` remains a local budget. Do not compare its 498.7 KiB with
the deployed 548.7 KiB: the local server uses q9 brotli, while the edge uses
zstd, and the deployed run has a Cloudflare RUM request and a 32.9 KiB Ruby docs
response that the local budget does not include line for line.

## Route-index CSS split — 13 December 2026

The Playground route-index stylesheet was one 283,034 B / 44,200 B brotli file.
`app/index.html` now asks `tools/build-routes.js` for two route-index groups.
The blocking sheet keeps 13 sources; the deferred sheet carries
`trace-atlas.css`, `studio.css`, `compact-runner.css` and
`space-workspace.css`. The deferred link has `data-deferred disabled`, so a cold
load does not fetch it. `loadDeferredWorkspaceCss()` in `app/app.js` removes
`disabled` and resolves when the sheet loads or errors. Every caller gets the
same pending promise, so two early intents cannot mount a panel before the CSS
arrives. The method reader, studio shelf, reference drawer, optional editor
panels and reference-rail click await it before they mount.

| Sheet | Raw | Brotli q11 (best case) | Gzip q9 (best case) | Served by local 8765 (br q5 / gzip q4) |
| --- | ---: | ---: | ---: | ---: |
| Blocking `route-index.02DF5104A9.css` | 252,279 B | 39,462 B | 48,029 B | 45,599 / 52,577 B |
| Deferred `route-index-deferred.5DD4E4CD37.css` | 30,756 B | 6,341 B | 7,163 B | 6,882 / 7,584 B |
| Both sheets | 283,035 B | 45,803 B | 55,192 B | 52,481 / 60,161 B |
| Single sheet before | 283,034 B | 44,200 B | not measured | not measured |

The q11/q9 columns are local best-case encodes, not what the running server
sends. The server at 127.0.0.1:8765 serves brotli q5 and gzip q4; the
five-sample budget below was measured against those bytes. At q11 the split
loses about 1.6 KiB of shared brotli if both sheets load; at the served q5 the
two files total 52,481 B, but the old single sheet's q5 total was not
re-measured. A cold reader fetches only the blocking sheet: 45,599 B (44.5 KiB)
served q5, or 39,462 B (38.5 KiB) at q11. The deferred sheet is 6,882 B (6.7
KiB) served / 6,341 B (6.2 KiB) q11, and appears on the first intent that needs
a late panel. At q11 the old single sheet was 44,200 B (43.2 KiB).

Five-sample `npm run perf:budget`, build
`route-index.043300B51B.bundle.js`, 1440×900, local server:

| Measure | Median | Limit |
| --- | ---: | ---: |
| Load | 438 ms | 520 ms |
| LCP | 604 ms | 700 ms |
| JS heap | 2.6 MB | 4.2 MB |
| Transfer | 387.9 KiB | 560 KiB |
| Resources | 52 | 62 |
| Longest long task | 246 ms | 320 ms |

All six measures pass. Transfer is 6.2 KiB below the 394.1 KiB run on this tree
before the split (395.4 KiB in the earlier startup-split run). Both budget runs
used the same 8765 server at its q5 brotli setting, so the delta is a
same-environment measurement. Load was 438 ms in the final run (417 ms in the
previous run) against 409 ms in the budget run before the split; this pass
claims the transfer cut, not a load-time win. The blocking sheet is still
252,279 B raw. The resource count stays 52 because the deferred sheet is not in
the cold log. The deferred CSS was force-enabled for a second audit; it did not
add a request to the cold path.

The Playground layout audit (`node tools/layout-audit.js ... --routes=playground`)
passes 59/59 at 1440×900, 1366×768 and 390×844, both with the deferred link
cold and with it force-enabled. The four failures in the pre-split tree were
unrelated to the split: the icon-only `.core-expand` button kept a hidden `⤢`
text for CSS, and the code map row was 50px against a 42px limit. The audit now
ignores an icon-only leaf only when it has an `aria-label`, a 0px font size and
a masked `::before` glyph; the Playground grid row is 40px in
`field-playground.css` (three row templates, including the insights and
expanded-insights variants).

`tests/route-build.test.js` now checks each route stylesheet, allows a critical
plus one disabled deferred sheet, and verifies both hashes and source lists. A
repeat `npm run build` is byte-identical; no stale route files remain.

## Cross-route first paint — 13 December 2026

This pass removed the full-page boot overlays on Learn and Problems 2.0, moved
the Problem trails catalog and legacy path data behind the catalog section, and
deferred the Learning paths support modules until their section approaches the
viewport. The reference-manual card was rejected: `boot()` opens the field
guide by default, so its manual chunk was already on the first paint. The file
was restored to `HEAD`.

Method: 1440×900, cold profile, service worker disabled, 2,000 ms settle,
`tools/cold-load-benchmark.mjs`. Baseline used three samples per route; the
after run used four so sample one could warm the new compressed assets. Load,
LCP and heap are medians; transfer and resources are medians; longest long task
is the worst sample. Heap is the benchmark's post-GC value.

| Route | Load | LCP | Heap | Transfer | Resources | Longest long task |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `/app/` (control) | 547 → 506 ms | 280 → 284 ms | 2.23 → 2.23 MB | 351.6 → 351.6 KiB | 51 → 51 | 193 → 204 ms |
| `/app/learn.html` | 457 → 470 ms | 684 → 518 ms | 2.60 → 2.58 MB | 495.4 → 497.6 KiB | 64 → 66 | 242 → 249 ms |
| `/app/problems-v2.html` | 445 → 413 ms | 836 → 640 ms | 2.94 → 2.93 MB | 533.5 → 533.6 KiB | 85 → 85 | 309 → 263 ms |
| `/app/problem-trails.html` | 628 → 525 ms | 428 → 258 ms | 5.64 → 3.31 MB | 324.4 → 172.8 KiB | 31 → 29 | 401 → 251 ms |
| `/app/learning-paths.html` | 700 → 421 ms | 728 → 450 ms | 1.98 → 1.38 MB | 378.8 → 263.5 KiB | 36 → 33 | 612 → 279 ms |

The index is the control and did not move beyond noise. Learn's claim is the
166 ms LCP cut; its load moved +13 ms inside the overlapping baseline range.
Problems' claim is the 196 ms LCP cut; its load range also overlaps, so this
pass does not claim a load win there. Its LCP samples ranged 676–840 ms before
and 624–664 ms after; the 12 ms gap makes the median cut directional. The
Trails and Paths load ranges do not overlap: Trails went 628 → 525 ms with 2.33
MB less heap and 151.6 KiB less transfer; Paths went 700 → 421 ms with 0.60 MB
less heap and 115.3 KiB less transfer. The Paths LCP cut is 278 ms and the
largest of the four routes.

A headless CDP check confirmed the lazy triggers. Problem trails stayed at
`Loading catalog…` with 0 rows until the catalog was scrolled into view, then
rendered 4,115 matches, 40 rows and 4 summary cards; `?browse=1` loaded it
immediately. Learning paths had 0 children in the recall, loop and study hosts
until the support section was scrolled into view, then mounted 1, 2 and 1
children; `?recall=1` opened the deck and removed the query parameter. Learn,
Problems, Trails and Paths had no console errors, and the Learn shell plus
lesson text were ready within one second at 1440×900 and 320×568.

The final five-sample budget on build `route-index.C8A7018E9C.bundle.js` passed
all six measures: load 220 ms, LCP 132 ms, heap 2.2 MB, transfer 351.6 KiB, 51
resources and a 94 ms longest long task. This is faster than the four-sample
A/B table, so treat the budget as the guard and the table as the comparison.

The post-audit review added a loading state to the Learn pane, a retry notice
for a failed support-module import, a visible Retry for a failed catalog fetch,
and a catalog fetch that starts with the two path imports. The Learn change
replaces the false “Pick a lesson” state that the removed overlay used to hide.

`npm run build` ran twice with the same output and no stale files. The full
unit suite passed 1,086 of 1,090 tests with 0 failures and 4 skipped. The layout
audit passed 1,303 of 1,306 checks. The three failures are narrow-width
overflow checks at Practice 900×800 (`.panel-bar` clipped by 10 px with its
actions 15 px wider than the bar) and Playground 761×900 (`.panel` has 16 px of
horizontal overflow). Waiver: those three checks are accepted for this pass
because no CSS changed; a layout pass owns them.

## Boot graph split and dependency ledger — 13 December 2026

Method: the production route graph is bundled with esbuild and the Playground
boot graph is every output statically reachable from `route-index.bundle.js`;
`npm run perf:boot` writes the result. Sizes are minified bytes, not
network transfer. Cold budget: `npm run perf:budget`, five samples, 1440×900,
headless Edge, service worker disabled, local server. Final build
`route-index.F0DAC1F76C.bundle.js`.

| Step | Boot graph | Entry bundle | Kept change |
| --- | ---: | ---: | --- |
| Before | 620.7 KiB | 139.4 KiB | — |
| Account sync on idle or first use | 593.3 KiB | 112.0 KiB | 28.1 KiB dynamic chunk |
| Completion catalogue on first method request | 558.8 KiB | 112.2 KiB | shared dynamic chunk |
| Doc reader on click | 554.0 KiB | 112.2 KiB | 4.9 KiB dynamic chunk |
| JSZip only for EPUB (Book Studio) | 553.6 KiB | 112.2 KiB | Book Studio only |

The Playground boot graph fell 67.1 KiB (−10.8%) and the entry fell 27.2 KiB
(−19.5%). The first three changes are first-use imports: a local, signed-out
learner still paints the editor without the account or completion code. A
browser probe typed a real Ruby chain after the split and passed hover,
keyboard, Enter, Escape, transform, run, accessibility and repeated-hover heap
growth checks. The account sheet also passed a mocked magic-link sign-in after
it moved behind idle. A post-audit pass made failed lazy imports retryable,
centralized doc-reader loading, corrected the magic-link rejection copy, and
accumulated every row from a push over 100 items. Neither browser check is a
real network or real-phone test.

Book Studio's static graph fell from 378.2 to 281.3 KiB (−96.9 KiB, −25.6%)
across three outputs. JSZip is now a 95.7 KiB dynamic chunk loaded only by
`parseEpub`; PDF.js remains a 436.3 KiB dynamic chunk loaded only by
`parsePdf`, and its 1.27 MiB worker is not requested by the route.

### Dependency ledger

All sizes are on disk unless noted. “Build” means the dependency never reaches
a browser bundle.

| Dependency | Version | Cost | Runtime path | Verdict |
| --- | --- | --- | --- | --- |
| `esbuild` | 0.28.2 | 157 KiB, dev | Build only | Keep. It builds 28 entries and 182 JS files with splitting and minification; no runtime bytes. |
| `purgecss` | 7.0.2 | 144 KiB, dev; about +3 s build | Build only | Keep. Route CSS measured 5,951.5 KiB unpurged and 4,237.3 KiB purged, a 1,714.2 KiB (−28.8%) cut. |
| `jszip` | 3.10.2 | 816 KiB on disk; 95.5 KiB minified | EPUB import only | Keep. It used to add 96.9 KiB to Book Studio's first paint; only an EPUB pays now. |
| `pdfjs-dist` | 6.5.438 | 38 MiB on disk; 436.3 KiB minified plus a 1.27 MiB worker | PDF import only | Keep. No Playground or Book Studio boot request; PDF text extraction needs it. |
| `qrcode` | 1.5.4 | 237 KiB on disk | Server only, dynamic | Keep. No browser bytes; it supports phone pairing. |

PurgeCSS is the only build dependency with a measured trade: +3 s of build
time for 1.7 MiB less route CSS. The other four are either build-only or paid
only by the feature that needs them, so removing them would remove a feature or
a build guarantee, not save first paint.

### Remaining boot costs

| Block | Boot bytes | Ability to improve | Cost or risk |
| --- | ---: | --- | --- |
| `app.js` | 84.6 KiB | Split by surface | High effort; it is the orchestrator for every Playground panel. |
| `src/inference.js` + `src/live-values.js` | 80.1 KiB | Load the code map on editor intent | High risk; the earlier lazy-method-list attempt failed three code-map layout checks. |
| `app/execution-scene.js` + `execution-scene-model.js` + `run-stage-adapters.js` | 63.4 KiB | Defer the run stage until the first run | Medium–high; the result panel would be blank for the first run or need a loading state. |
| `app/go-explorer.js` + `app/elixir-operations.js` + `app/c-operations.js` | 44.4 KiB | Load when Go, Elixir or C is chosen | Next best cut, about 8% of boot; medium effort because `documentationFor` is synchronous. |
| `src/editor.js` + `app/workspace-editor.js` | 47.2 KiB | None safe | First paint needs the editor. |
| `app/content.js` | 29.2 KiB | Split by language | Medium; content is shared by the code map and method guides. |
| `app/second-display.js` | 14.1 KiB | Open only with the popup | Low value and gesture-sensitive; leave it. |
| `app/unified-nav.js` + `app/signature.js` | 22.8 KiB | Leave in the shell | Navigation and mounted-panel hooks are first-paint UI. |

The biggest remaining block is no longer one module; it is the first-paint code
map and execution scene. The quiet-machine budget run used
`route-index.E4AF9F7790.bundle.js` and measured 219 ms load, 128 ms LCP and a
92 ms longest task. The final build `route-index.F0DAC1F76C.bundle.js` passed
all six measures: load 460 ms, LCP 280 ms, heap 2.3 MB, transfer 345.5 KiB, 55
resources and a 207 ms longest task. An earlier build on the same split,
`route-index.986F445DF1.bundle.js`, measured 521 ms load, 1 ms over the 520 ms
limit, on a busy desktop. The load median therefore moved by more than 300 ms
for the same graph while the other five measures stayed inside budget. I did
not raise the limit or claim a load win from the byte cuts; the byte cuts are
the repeatable result.

## Second first-paint split and the 4×/10× ceiling — 13 December 2026

This pass moved the remaining optional blocks off the Playground boot graph.
Build `route-index.FA7421F315.bundle.js`; method `npm run perf:boot` and five
cold samples of `npm run perf:budget` at 1440×900 on the local server.

| Step | Boot graph | Entry bundle | Kept change |
| --- | ---: | ---: | --- |
| Before this pass | 553.6 KiB | 112.2 KiB | — |
| Go, Elixir and C operations on language choice | 509.2 KiB | 112.2 KiB | 44.4 KiB dynamic chunk; `documentationFor` waits for it only when the doc is missing |
| Run-atlas scene after paint or first run | 472.4 KiB | 112.2 KiB | 36.8 KiB chunk; queued scene calls replay in order |
| Second display on hover/focus or click | 458.3 KiB | 112.2 KiB | 14.1 KiB chunk; the click still runs inside user activation |
| Brain after load | 448.5 KiB | 109.8 KiB | 9.8 KiB chunk; the nudge button appears after paint |
| Live insight and iteration card on first trace | 427.8 KiB | 109.8 KiB | 20.6 KiB step (live insight 3.3 + iteration card 3.8 + run model 14.0; shared bytes account for the difference); the value panel fills after the trace |

Boot fell 125.8 KiB (−22.7%) and the entry fell 2.4 KiB (−2.1%). The run-atlas
model left with the iteration card and live insight; the scene only loads its
own 36.8 KiB chunk. The boot graph is 30 files with 28 dynamic chunks (305.3
KiB), so the deferred code still exists; it is moved, not deleted. That is why
the transfer measure did not follow the boot graph.

Five-sample budget on the final build:

| Measure | Previous final | This pass | Limit |
| --- | ---: | ---: | ---: |
| Load | 460 ms | 397 ms | 520 ms |
| LCP | 280 ms | 256 ms | 700 ms |
| JS heap | 2.3 MB | 2.1 MB | 4.2 MB |
| Transfer | 345.5 KiB | 329.7 KiB | 560 KiB |
| Resources | 55 | 57 | 62 |
| Longest long task | 207 ms | 142 ms | 320 ms |

All six measures pass and no limit changed. The final run is 397 ms load,
256 ms LCP and a 142 ms longest task against 460/280/207 for the previous
final: about 1.2× faster load, 1.1× faster LCP and 1.5× shorter long task. An
earlier run of this split measured 242/156/97 and an even earlier run of the
same graph moved by more than 300 ms, so treat the timing as directional, not
a 10× claim. The repeatable result is bytes: boot is 22.7% lighter, transfer
fell 345.5 → 329.7 KiB (−15.8 KiB, −4.6%) and requests stayed inside the
budget at 57. The first-paint JavaScript is 22.7% lighter; the whole page is
not 22.7% lighter on the wire.

The first split run still fetched the hidden run atlas after load: transfer
was 345.2 KiB with 60 requests. The audit caught it. The scene now mounts only
when the Atlas/Run pane opens or the first run calls `setPending`, so the cold
page no longer downloads it. A cold DOM check shows no `.xscene`; the release
probe's Run still printed `hello` and `42` after the change.

Checks: `tools/release-probe.js` passed every step with no `ok: false` on a
retry (Ruby completion, hover, keyboard, Enter, Escape, transform, run printed
`hello` and `42`, no console errors). The first run of the probe hit the
known hover-card coordinate flake at `transform`; the retry passed. The
Playground layout audit passed 78/78 at 1440×900, 1366×768, 1024×768 and
390×844. A cold DOM check found `#brain-launch` but no `.xscene`, so the
atlas is not downloaded while hidden. I did not re-check the scene DOM after
the run, and I did not run a real-network test or click the Second display
button in a browser.

### Why 4× lighter and 10× faster are not reachable here

These are the arithmetic floors, not guesses:

- **4× lighter boot:** 553.6 / 4 = 138.4 KiB from the baseline, or 427.8 / 4
  = 107.0 KiB from this build. The interactive shell alone is `app.js` 85.5 +
  `src/editor.js` 25.1 + `app/workspace-editor.js` 22.7 = **133.3 KiB**,
  before inference, content, the code map or the method guides. The editor and
  its orchestrator are 96% of the baseline target with nothing else in the
  page, and already exceed the target measured from this build. A 107–138 KiB
  interactive boot would need the editor or app to move behind a later load,
  which changes first paint.
- **4× lighter transfer:** 329.7 / 4 = 82.4 KiB. The blocking route stylesheet
  alone is 44.5 KiB served at q5; the core shell adds about 56.7 KiB zstd on
  the edge. Those two stylesheets alone are 101.2 KiB before any JavaScript or
  HTML. Deferring JavaScript cannot reach 82 KiB; the editor, CSS or both would
  have to go.
- **10× faster load:** 397 / 10 = 39.7 ms, or 24.2 ms against the earlier
  242 ms run. The browser must still parse the blocking CSS and run the 109.8
  KiB entry before the editor is usable. No amount of code-splitting inside the
  current first paint reaches that cold.

Reaching 10×/4× therefore requires a product change, not another safe split:
serve a static shell and load the editor after first paint, replace the custom
editor/CSS, or remove features. Those all change the behavior the request says
to keep. The safe ceiling with the current first paint is around 400–430 KiB of
boot JavaScript; this build is at 427.8 KiB. The next cuts (`app.js` by surface,
the 80.1 KiB code-map pair, the 29.2 KiB content data) are high-risk and would
save maybe 30–60 KiB, not 4×. The honest result of the aim is **22.7% lighter
first-paint JavaScript, 4.6% less transfer, 1.2× faster load on the final
sample (1.9× on the earlier split sample) and 1.5× shorter long task**, not
4×/10×.

## Standalone index build and deferred chrome — 14 December 2026

The Playground entry now builds on its own, without the 27 other routes sharing
its chunks. The first HTML request still gets one entry plus its static chunks,
but the entry and chunks are not padded with code for routes the visitor did not
open. A generated `modulepreload` points at the entry.

Other first-paint moves: `pwa.js` waits for idle, account sync waits 2.4 s or a
draft change, and the editor mounts before the lower toolbar and method
explorer. The optional panels mount immediately after the editor; the first
pointer, key, focus or scroll only retries a failed import. The side-panel
height observer now uses its own size entry and writes once per frame instead
of forcing a new layout read.

Cold load, five samples each, 1440×900, service worker disabled, local server:

| Measure | Before | After | Change |
| --- | ---: | ---: | --- |
| Load | 434 ms | 404 ms | −30 ms (−6.9%) |
| DOMContentLoaded | 401 ms | 364 ms | −37 ms (−9.3%) |
| LCP | 248 ms | 244 ms | −4 ms |
| Longest long task | 130 ms | 125 ms | −5 ms |
| Requests | 78 | 59 | −19 (−24%) |
| Transfer | 437.5 KiB | 412.3 KiB | −25.2 KiB (−5.8%) |

Treat the timing rows as directional. The two runs were about 30 minutes apart,
so machine drift is larger than the load gain. A third run of the final tree
measured 188 ms load, 124 ms LCP, 2.72 MB heap, 407.4 KiB transfer, 58 requests
and a 66 ms longest task. The audit's own runs of the earlier build read
167–177 ms load. That spread is machine state, not the edits. The repeatable
result is the request cut and the smaller transfer. The raw samples are
`.cache/perf/cold-before.json`, `.cache/perf/cold-after-idle.json` and
`.cache/perf/cold-final.json`.

Costs: the entry grew from 116.4 to 169.8 KiB minified because the index now
carries its own graph. The isolated index pass takes 99–205 ms when it runs
beside the shared build, but its marginal wall cost is only about 10 ms: the
shared build is 132–229 ms and the whole graph is 143–249 ms. The split graph
costs more than a single all-routes pass (97–126 ms); that cost is the split,
not the index pass alone.

**Build-time follow-up, same machine:** the old order built the graph first,
then ran the 2.3 s route CSS pass. `buildRouteTree` now starts both esbuild
passes, runs `syncCoreStyles` and every route's PurgeCSS pass while they build,
then writes the markup. The graph is off the critical path. It still competes
for CPU, so CSS is about 100 ms slower; the net full-build cut is 110 ms. This
is not a 110 ms cut inside the index pass. The index pass was already mostly
hidden by the shared build; the win is removing the whole graph from the
serial path.

Route output is byte-identical: a hash check over all `app/route-*.js`,
`app/route-*.css` and `app/index.html` saw no change. Startup still has one
index script and one modulepreload; a fresh-profile load made 58 same-origin
requests.

The A/B is repeatable. Run these alternating, with `CODEFIELD_BUILD_TIMING=1`
for the phase lines:

```
CODEFIELD_BUILD_TIMING=1 npm run build
CODEFIELD_BUILD_TIMING=1 CODEFIELD_BUILD_SERIAL=1 npm run build
```

The timings drifted upward while the samples ran, so the comparison alternated
the two orders on the same tree, six runs each:

| Build | Graph before CSS | Overlap |
| --- | ---: | ---: |
| Median | 3.45 s | 3.34 s |
| Range | 3.17–3.63 s | 3.26–3.41 s |
| Route graph | 143–162 ms | 211–249 ms, under CSS |
| Route CSS | 2.26–2.34 s, after graph | 2.34–2.42 s, with graph |

The route graph got slower in wall time because PurgeCSS competes for CPU, but
it now finishes under CSS. The earlier “about five minutes” note was not
reproduced on this machine. The repeatable result is that the graph, including
the standalone index pass, is off the critical path. The isolated pass itself
only added about 10 ms of wall time before this change.

`content-visibility` on below-fold shelves was tried again and removed: the
earlier test found no gain, and this pass had no isolated A/B for it. The only
kept CSS change is the observer guard.

**Optional panel mount, 14 December 2026:** the earlier 1.8 s timer is gone.
Fresh Playground runs at 1440×900 and 390×844, with idle callbacks available,
showed every optional panel at about 125–315 ms after navigation, not 1.8 s.
The deferred stylesheet was enabled and loaded, and the Code insights panel and
Files button were visible in the first screenshot. This change is a response and
visual fix, not a load-time claim: the timer did not improve the load
measurement. The same four small-width toolbar failures exist with and without
the timer; they predate this change.

**No-idle fallback, 14 December 2026:** browsers without `requestIdleCallback`
used to wait 1800 ms for the optional shell layer. That fixed wait is gone; the
fallback now starts at once. The A/B below tests this no-idle path only.

An interleaved cold-load A/B used five samples per build, fresh profiles, cache
and service worker disabled, and the idle API removed so both builds took the
changed path. The order was A-B-B-A-A-B-B-A-A-B (after first). Before:
`route-index.2E7F763693.bundle.js`. After:
`route-index.163372F206.bundle.js`.

| Measure | Before, 1800 ms | After, 0 ms |
| --- | ---: | ---: |
| Load, median (range) | 396.5 ms (364–501) | 400.9 ms (366–482) |
| LCP, median (range) | 248 ms (228–264) | 240 ms (232–272) |
| First optional panel, median (range) | 2073 ms (2029–2151) | 491 ms (454–620) |
| Transfer | 400.4 KiB | 400.4 KiB |
| Requests | 58 | 58 |
| JS heap after GC, median (range) | 2.84 MB (2.70–2.84) | 2.85 MB (2.71–2.85) |
| Longest long task, median (range) | 116 ms (110–121) | 114 ms (109–116) |

The paired load change was **+2.1 ms** (range −27.7 to +31.6), so it is inside
the noise. LCP and long-task changes are also inside their sample ranges. Only
the first optional-panel time beats the noise: **−1575 ms**, with no overlap
between the ranges. The 0 ms fallback stays for that visible gain; this is not a
load-time claim. The temporary raw JSON is not kept; this table is the retained
record.

The idle start itself stays. In a separate first-click probe with idle callbacks
available, not the cold-load A/B above, ten cold 1440×900 runs per side gave:

| Measure | Idle start | Immediate import |
| --- | ---: | ---: |
| First optional panel visible | 280 ms | 212 ms |
| Load | 193 ms | 183 ms |
| First pointerdown handling | 6.4 ms | 14.6 ms |

The immediate import paints the first optional panel 68 ms sooner and loads
10 ms sooner, but it more than doubles first-click handling time. No fixed 1.8 s
wait remains; only the idle start with the measured gain.

Checks on the final tree: `npm run build`, `check:core` 171/171, `npm test`
1101 pass with 4 skipped (1105 tests), the account-sync tests, and
`soak:core:smoke` with no failures.

## Page layout pass, 14 December 2026

The Practice page relaid out the whole shell while the 292 px problem rail
opened. The cause was one CSS transition:

```css
html body.practice-page .practice-shell[class]:has(> .problem-list-panel[class]:not([hidden])) {
  transition: grid-template-columns .26s cubic-bezier(.2, .7, .2, 1) !important;
}
```

A grid-track transition changes layout, not only paint. The rail mount started a
260 ms animation, and each frame dirtied four layout objects. The rail now
appears in one layout. Small screens never used this rule.

A/B on the same tree with `.cache/paint-ab/benchmark.mjs --samples 5`, Practice at
1440×900 with the problem started:

| Measure | Before | After | Change |
| --- | ---: | ---: | --- |
| Layout count, median | 44 | 24 | −20 (−45%) |
| Layout time, median | 249.1 ms | 238.2 ms | −10.9 ms, directional |
| Layout time, range | 175–264 ms | 166–255 ms | Overlapping |
| Style time, median | 181.1 ms | 187.9 ms | +6.8 ms |
| Task time, median | 680.9 ms | 656.6 ms | −24.3 ms |

The count cut is categorical and repeatable. The time cut is directional: the
sample ranges overlap, and this was one five-sample A/B, not alternating runs.
The removed frames spread the same work over 260 ms, so fewer layouts did not
remove the 30 ms problem-open layout; that layout (1,098 dirty objects) exists
in both traces. A raw trace without the Start click saw 45 layout events and
162.9 ms before, against 34 events and 136.0 ms after. The first document
layout is still about 60 ms in both.

Checks: `npm run build`, practice layout audit 364/364, `check:core` 171/171,
and `tests/route-build.test.js` 3/3. The focused rail check reports 17/27. Its
old open/collapse geometry contract does not match the current post-Start flow,
so that result does not test this change.

## Full-app optimization pass — 14 December 2026

This pass implements the safe, highest-return cards from the performance
backlog. It does not claim an 8× cold page load or a 50% reduction in total
application transfer. Those targets are not reachable without changing first
paint; the measured wins are below.

### Kept changes

- **Route entries preload.** `tools/build-routes.js` writes one
  `modulepreload` for the route bundle on all 29 non-index pages, and replaces
  it when the hash changes. The Playground already had its generated preload.
- **PWA after load.** All 38 app pages, including every routed page, now start
  `pwa.js` after the window load event, then idle or 1.8 s. Each page also
  captures `beforeinstallprompt` in the head before the deferred script can
  miss it. The old deferred tag is gone.
- **Scene CPU.** The non-modal execution scene stops its animation loop when
  the canvas leaves the viewport or the tab is hidden, and restarts when it is
  visible. Modal scenes animate only while open.
- **Phone-only controls.** `workspace-editor.js` mounts the mobile pad only
  when `(max-width: 759px)` or `(pointer: coarse) and (max-width: 1024px)`
  matches, the same query the CSS uses. A desktop page no longer builds or lays
  out 55 hidden pad nodes.
- **No layout animation.** Removed 18 `grid-template-columns`, `width` and
  `height` transitions from Practice, the core shell, Signature, Playground,
  Book Studio, Learning Lab, Learning Board, Language Reference, Learning Loop,
  Project Map and Recall. Removed the fixed background from UI history.
- **Runtime cache.** `server.js` compresses `.wasm` and serves
  `app/vendor/runtimes/` with `public, max-age=86400` plus an ETag. Stable file
  names revalidate after a day, so updated glue and WASM files cannot stay
  paired in a stale cache. The build writes Brotli sidecars to
  `.cache/precompressed/`, so the first request reads the encoded body instead
  of paying a 4.2 s encode. Python WASM is 9.6 → 2.5 MiB; Ruby is 31.0 → 7.6
  MiB. The first precompressed Ruby response took 18 ms locally, against 4.2 s
  for the dynamic encode.
- **Learning Paths split.** The 13 KiB path-problem list stays in the boot
  graph. The 177 KiB difficulty map is now `catalog-difficulty.js` and loads
  only for the progress chart. The static Learning Paths graph fell from 362
  to 189 KiB (−47.8%). `catalog-summary.js` remains a compatibility re-export.
- **UI history images.** 20 referenced PNG captures at 7.9 MiB became 960 px
  WebP images at 0.55 MiB (−93%). The ledger and generated data point at the
  WebP files. Eight orphaned frames from a superseded fingerprint were removed;
  the build already hides frames that do not match the current UI.
- **Output and drawer churn.** Follow-output coalesces character mutations into
  one animation frame. The Language Reference rail no longer forces a
  synchronous rect read on open or runs a 500 ms viewport interval; its existing
  media-query and resize handlers own that state change.

### Measurements

`npm run perf:budget`, five cold samples, 1440×900, local server, first-pass
build `route-index.0F901E6221.bundle.js`. Two runs:

| Measure | Before | After | Limit |
| --- | ---: | ---: | ---: |
| Load | 414 ms | 383–406 ms | 520 ms |
| LCP | 244 ms | 248–252 ms | 700 ms |
| JS heap | 2.9 MB | 2.9 MB | 4.2 MB |
| Transfer | 408.1 KiB | 408.2 KiB | 560 KiB |
| Resources | 58 | 58 | 62 |
| Longest long task | 119 ms | 119–195 ms | 320 ms |

The stable results are the targeted byte cuts and the deferred work, not the
timing deltas. LCP and the longest task vary by run; the load median improved,
but this is not an 8× page-load result. Application transfer is flat because
the deferred PWA script and route chunks still load inside the five-sample
settle window.

The static graph of `/app/learning-paths.html` is 189 KiB after the split,
against 362 KiB before. The UI-history image set is 0.55 MiB after conversion,
against 7.9 MiB before. The runtime first response is 74–75% smaller and
about 230× faster locally because the Brotli body is prebuilt.

Checks: `npm run build` passes; `npm test` passed 1101 tests with 4 skipped,
plus the 1/1 Book Code Lab browser check. The 126-case Playground/Practice
layout audit passed 125; the remaining failure is the pre-existing narrow
`.editor-tools` overflow at 390×844, and this pass did not change its width
rules. `tests/ui-history.test.js`, `tests/route-build.test.js` and
`tests/execution-scene-model.test.js` all pass. A focused Edge check confirmed
that scene playback advances in view, stays on the same step offscreen, and
resumes when it returns.

## Profile and cache pass — 14 December 2026

### What the flamegraph showed

A CDP CPU profile at 250 µs sampled `/app/`, Practice, and Learn for 2.6 s after
load, with a fresh profile and the cache disabled. It did not find a single JS
function at 3% of the sample:

| Page | Sampled time | Idle | Index/route JS | Largest self time |
| --- | ---: | ---: | ---: | --- |
| Playground | 2,894 ms | 90.5% | 55.0 ms | 16.2 ms shared chunk |
| Practice | 3,060 ms | 92.2% | 20.2 ms route | 9.9 ms shared chunk |
| Learn | 2,877 ms | 91.5% | 50.9 ms route | 31.7 ms `yo`, lesson render |

Most remaining main-thread time is layout and first paint, not one hot
function. The boot trace had 0.12 s layout, 0.06 s style recalculation, and
0.03 s script. Knuth's eye found two repeated jobs that the sampler can miss:

- The visible execution scene painted on every animation frame even when it had
  no motion, outcome, or playback.
- `core-foundation.js` scanned the whole body on every DOM insertion, including
  editor text churn.

### Kept changes

- **Core stylesheet purge.** The Playground core sheet is now purged against
  the Playground markup and its complete static and dynamic module graph, with
  the same safelist as route styles. It fell from **374 to 309 KiB minified**
  (482 KiB raw). The Playground screenshot and all core workflows still pass.
- **Idle scene frame cap.** A scene with no motion now paints at most 30 fps
  instead of every animation frame. A same-profile A/B counted **60 uncapped
  paints per second and 22 capped paints per second, a 63% cut**. Motion,
  outcomes, and playback still run at full speed.
- **Workspace observer gate.** The shared enhancement observer now wakes only
  when a relevant workspace node is added. Text and highlight churn no longer
  runs four whole-document queries per frame.
- **Cache policy.** Dated UI captures use
  `max-age=86400, stale-while-revalidate=604800`. Language runtimes use a
  one-day cache with ETag revalidation. The service worker cache
  (`codefield-shell-v8`) now caches route asset images and dated captures,
  serves static images from cache, and refreshes them in the background. The
  hosted worker also handles WebP captures and `route-asset` files.

### Final measurements

`npm run perf:budget`, five cold samples, 1440×900, second-pass build
`route-index.2E7F763693.bundle.js`. Two runs:

| Measure | Before | After | Limit |
| --- | ---: | ---: | ---: |
| Load | 414 ms | 373–389 ms | 520 ms |
| LCP | 244 ms | 232 ms | 700 ms |
| JS heap | 2.9 MB | 2.7–2.9 MB | 4.2 MB |
| Transfer | 408.1 KiB | 400.4 KiB | 560 KiB |
| Resources | 58 | 58 | 62 |
| Longest long task | 119 ms | 115–119 ms | 320 ms |

The core stylesheet cut 65 KiB of CSS from the build; compression leaves about
8 KiB off the wire. The load and LCP medians improved, but this is still not an
8× page load or a 50% whole-app transfer cut. Practice and Learn remain the
large routes. The later no-idle fallback change kept the budget: **397 ms load,
240 ms LCP, 400.4 KiB transfer, and a 116 ms longest task** on
`route-index.163372F206.bundle.js`.

Checks: `npm test` passed 1101 tests with 4 skipped, plus the 1/1 Book Code Lab
browser check. `npm run check:core` passed every core workflow. The layout audit
passed 117/118; the remaining failure is the pre-existing Playground
`.editor-tools` overflow at 390×844. A headless Edge service-worker check
confirmed `codefield-shell-v8` controls the page, caches the dated WebP
capture, and does not cache `/api/status`. The server returned the new cache
headers for the Ruby runtime, a WebP capture, and the hashed core sheet.

## Practice boot, Learn path and support CSS — 14 December 2026

This pass continues the backlog with the `parallel-delivery` skill: four cards
with disjoint files, one integrator build and one combined check. Build
`route-index.F625B9797A.bundle.js`.

Method: 1440×900, fresh profile per sample, service worker and HTTP cache
disabled, local server, 3,000 ms settle, `tools/cold-load-benchmark.mjs` with
`--route` passed through `MSYS2_ARG_CONV_EXCL='*'`. Three samples per route.
The first baseline attempt let Git Bash turn `/app/...` into a Windows path, so
those samples loaded `file://` pages with 0 resources. They are discarded and
no before/after claim below uses them.

| Route | Load | LCP | Heap | Transfer | Requests | Longest task |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `/app/` (control) | 393 ms (371–417) | 232 ms (208–276) | 2.85 MB | 400.6 KiB | 58 | 115 ms |
| `/app/learn.html` | 345 ms (297–372) | 348 ms (288–364) | 2.62 MB | 435.2 KiB | 66 | 114 ms |
| `/app/problems-v2.html` | 372 ms (313–627) | 584 ms (532–860) | 2.94 MB | 496.8 KiB | 82 | 136 ms |

The earlier recorded points for these routes (Learn 457/684 ms, Practice
445/836 ms) came from different builds and an earlier pass. Learn's last
recorded point after the overlay pass was 470 ms load and 518 ms LCP, and the
Practice point was 413/640 ms. The new numbers are lower, but this is not a
controlled same-build A/B, so treat the load and LCP deltas as directional.

### Kept changes

1. **Practice paints at once.** `problems-v2.html` no longer adds
   `preparing-practice` at parse time, and the fixed 1800 ms fallback is gone.
   `field-study.css` no longer hides `.practice-shell` and `.battle-panel`
   behind that class. The problem list keeps its own “Loading problems…” row.
   `revealPracticeBoot()` now only sends the one-shot `window.__cfReady`
   signal. In a built-page check the body has no `preparing-practice` class,
   the shell computed `visibility` is `visible`, 60 problem rows are present,
   and the editor is mounted. This removes an invisible first-paint gate; it is
   not a byte claim.
2. **The Learn path list builds after first paint.** The 1,112-node path list
   was built during startup. `ensureSidebar()` now builds it on the first path
   open, the first search, a track hydrate, or from an idle callback with a
   300 ms timeout. The idle build keeps completion counts and the closed modal
   up to date. The modal open handler takes 21 ms with the list present.
3. **Learn support CSS is off the blocking sheet.** The three support sheets
   (`learning-board`, `recall-deck`, `learning-loop`) are a second
   `route-learn-deferred.<HASH>.css` link. The blocking sheet is 400,786 B and
   the deferred sheet 42,881 B, against 443,667 B for the combined source.
   `book-lab.css` and `trace-walkthrough.css` stay blocking: the lesson lab
   editor measures its host before mounting, so it needs those styles. The
   loader enables the sheet once and the support panels mount after it
   resolves; the win is a smaller render-blocking sheet, not a network
   deferral. A failed sheet now returns `false` and the panel shows a retry
   message instead of mounting unstyled.
4. **Insights skip hidden work.** The 180 ms input re-render is skipped while
   the Code insights panel is detached, hidden or offscreen. One
   `IntersectionObserver` marks it dirty and renders once when it returns;
   `destroy()` disconnects the observer and removes its listener.
5. **Files builds one path map.** The file manager maps entry ids to entries
   and paths once per library snapshot. Folder options, filtering and row
   labels stop walking parents per item, and the map rebuilds after a save.
6. **Practice frame moved into the built sheet.** The inline
   `@import practice-frame.css layer(practiceFrame)` was a serial 18.5 KiB CSS
   fetch. It is now a `./practice-frame.css:practiceFrame` source in the
   blocking route group, so the layer order and hash cache stay the same.
   Practice measured 372 ms load here against 362 ms in the earlier sample;
   the ranges overlap, so this is not a load claim. The first sample in this
   last run was 627 ms, so do not read the earlier 142 ms single run as a
   stable number. The final table above is the retained record.
7. **Method-peek close target.** The generated close button had no class and
   measured 23×28 px. It now has `method-peek-close` and a 24 px minimum set
   inline with priority, because a `> * { min-width: 0 !important }` rule won
   the cascade. The layout audit is 175/175 again.

### Checks

`npm run check:core` passed 171/171. The layout audit passed 175/175 checks at
1440×900, 1366×768 and 390×844 on Practice, LeetCode-style Practice and Learn,
with zero failures. `npm test` passed 1101 of 1105 tests with 4 skipped, and
the Book Code Lab browser check passed 1/1. A repeat `npm run build` produced
byte-identical `app/route-*` files. `npm run perf:budget` on the final build
kept all six measures inside the limits:

| Measure | Median | Limit |
| --- | ---: | ---: |
| Load | 437 ms | 520 ms |
| LCP | 264 ms | 700 ms |
| JS heap | 2.9 MB | 4.2 MB |
| Transfer | 400.7 KiB | 560 KiB |
| Requests | 58 | 62 |
| Longest long task | 135 ms | 320 ms |

A preview-tab check found no console messages on Practice or Learn. The Learn
modal stayed open after the click; the first evaluation that timed out was
waiting on animation frames in a background tab, not page work. The deferred
Learn sheet loaded and reported a parsed stylesheet, and the support panels had
children. I did not test a real phone, a real network or the Files dialog in a
browser.

## Lazy editor, Files dialog and responsive CSS split — 15 December 2026

This pass continues the `parallel-delivery` work: the nav shell, Files dialog,
editor actions/find, method modal/snippets and the Playground CSS split are
separate cards; one integrator built and measured the combined tree. The
pass-4 measurement build was `route-index.A00A5074DA.bundle.js`; the final
build after the core wave and CSS cleanup is
`route-index.068C0FADFF.bundle.js`.

Method: `npm run perf:budget` (five cold samples, 1440×900, service worker and
HTTP cache disabled, 2,000 ms settle). The table below is the pass-4 build; the
final-build re-measure is under "Final-build re-measure". The previous recorded
pass-3 budget is the comparison; it is not a same-build A/B.

| Measure | Pass 3 | 15 Dec (pass 4) | Change | Limit |
| --- | ---: | ---: | ---: | ---: |
| Load | 437 ms | 355 ms | 1.23× faster | 520 ms |
| LCP | 264 ms | 256 ms | 1.03× faster | 700 ms |
| JS heap | 2.9 MB | 1.2 MB | 2.42× lighter | 4.2 MB |
| Transfer | 400.7 KiB | 171.8 KiB | 2.33× lighter | 560 KiB |
| Requests | 58 | 27 | 2.15× fewer | 62 |
| Longest long task | 135 ms | 122 ms | 1.11× shorter | 320 ms |

The boot graph is 31 files / 301.8 KiB minified (entry 105.2 KiB; 59 dynamic
chunks / 364.2 KiB), against the previous recorded 427.8 KiB. In the pass-4
five-sample run load and LCP improved modestly (1.23× and 1.03×), while
transfer, heap and requests roughly halved. The 5× target was not reached. The
remaining cost is the static editor entry and the full CSS payload on narrow or
wider screens.

### Final-build re-measure

After the core wave and CSS cleanup, `npm run perf:budget` ran five cold
samples on commit `3084d7d`, build `route-index.068C0FADFF.bundle.js`. All six
measures passed the recorded limits.

| Measure | Pass 3 | Final build | Change | Limit |
| --- | ---: | ---: | ---: | ---: |
| Load | 437 ms | 467 ms | no gain (7% slower) | 520 ms |
| LCP | 264 ms | 280 ms | no gain (6% slower) | 700 ms |
| JS heap | 2.9 MB | 1.2 MB | 2.42× lighter | 4.2 MB |
| Transfer | 400.7 KiB | 161.4 KiB | 2.48× lighter | 560 KiB |
| Requests | 58 | 28 | 2.07× fewer | 62 |
| Longest long task | 135 ms | 153 ms | 0.88× (longer) | 320 ms |

Final-build load and LCP stayed near pass 3 rather than repeating the pass-4
improvement; every measure is inside budget. Transfer, heap and requests are
roughly 2–2.5× better than pass 3. The 5× target was not reached.

### Kept changes

1. **Nav shell is lazy.** `nav-lazy-pages.js` and `nav-lazy-motion.js` load page
   and motion enhancements after the shell; `signature.js` no longer pulls the
   full nav graph into first paint.
2. **Files dialog is lazy.** `file-manager.js` keeps only the saved-file
   re-exports; the trigger, dialog and workspace shell load on first use.
3. **Editor actions and find are lazy.** `src/editor.js` loads
   `editor-lazy-actions.js` and `editor-lazy-find.js` on first action; the
   editor paints without them.
4. **Method modal and snippets are lazy.** `lazy-app-method-modal.js` and
   `lazy-app-snippets.js` load when the explorer opens.
5. **Responsive index CSS split.** `tools/css-split.js` extracts the desktop
   variant; `build-routes.js` writes `route-index.<HASH>.css` and
   `route-index-full.<HASH>.css` plus a `data-style-split` loader. At 1440 the
   desktop sheet is 68,241 B brotli; the full sheet is 82,830 B. The loader
   switches on the shared query (`max-width:1279px`, `min-width:1500px`,
   portrait, coarse, hoverless, forced-colors). The split check loaded the
   desktop sheet at 1440 and 1366, and the full sheet at 1512 and 390.
6. **360 px header fix.** The free-AI nudge hides at `max-width: 380px`; the
   Files check no longer overflows at 360 (`right=354`, `clientWidth=350`).
7. **Files hydration is honest.** The lazy shell disables Save, Save selection,
   Import and the folder select and shows “Loading files…” until the dialog
   module hydrates. A close during that load is remembered, so the dialog does
   not reopen when the module resolves. The Files browser check covers both.

### Checks (pass-4 build)

- `npm test`: 1,392 passed, 0 failed, 4 skipped (1,396 tests), plus Book Code
  Lab 1/1.
- `npm run check:core`: 171/171.
- Layout audit: 1,306/1,306 (previous 1,303/1,306).
- `node tools/check-files.mjs`: passed import, find, pin, trash, restore,
  duplicate, reload, compact search, lazy close and nine viewport checks.
- `node tools/playground-preview-check.mjs`: passed; `npm run
  check:playground-rail`: 19/19.
- `node tools/build-repro-check.mjs`: 40 routes, 119 files, two builds identical.
  The build retries transient Windows sharing errors around generated files.
- `node tools/method-explorer-check.mjs`: passed 120/120 at 1440, 900, 780, 390
  and 320, including the no-collapse contract, shortlist fit and sticky
  transform. The CSS split now keeps the `[data-sig-active]` rules, and the
  retired method-card collapse path is gone from JS and CSS.
- `npm run perf:boot`: 31 files, 301.8 KiB; entry 105.2 KiB; 59 chunks, 364.2 KiB.

The full suite needed test-contract updates: the eager Ruby tokenizer test
registers the inference graph, a new `tests/ruby-lazy.test.js` covers the
on-demand import, and the route-build test validates the responsive split
instead of a single core link. The Learn first-paint test now uses an absolute
lesson URL so it cannot race an `about:blank` page. The AI client normalizes a
caller abort to `Request timed out or was cancelled.` while keeping the
`AbortError` name for the UI.

## Explore CSS, compiler feedback and shared lifecycle — 15 December 2026

The core readiness wave and its polish pass kept the same lazy architecture and
removed duplicated CSS and JS. Final build: `route-index.068C0FADFF.bundle.js`
(320 JS files, 31 CSS files).

- **Explore CSS.** `app/workspace-frame.css` now owns the Explore grid in one
  `>=900px` base block plus the 900–1279 and `>=1280` blocks, with one
  `[hidden]` hide for both panels. The old Playground and Write hide rules were
  removed from `core-foundation.css`, `signature.css`, `playground-cockpit.css`,
  `playground-workspace.css`, `playground-phone.css`,
  `workspace-bootstrap.css` and `trace-atlas.css`. Five profiled stylesheets
  dropped from 451,274 to 444,941 bytes. Built CSS: `route-index-full`
  638,802 → 633,649; `route-index` split 454,065 → 450,461;
  `route-index-deferred` 24,957 → 24,870; `route-learn` 412,167 → 408,007
  bytes.
- **Error-line module.** `errorLinesFor` moved to `app/error-lines.js`. Voice,
  Learn, Practice and the Playground import it directly; `compact-error.js` no
  longer imports or re-exports it, and `markRunError` no longer loads the
  compact-error module. Only one built chunk carries the function. The
  compact-error chunk group is 15,624 bytes across 4 chunks (down 455 bytes)
  and is no longer in the Voice, Learn or learning-lab closures; the Playground
  closure is 4,311,876 bytes (down 114).
- **Editor and status hot paths.** `showErrorLines` reuses marker nodes when
  the normalized line list is unchanged and counts lines without splitting the
  source into an array. `clearErrorLine` returns early when no markers exist.
  `applyCompilerBaseline` no longer removes the old status twice.

Checks on this pass: build passed (28 route entries, 320 JS files, 31 CSS
files); `npm run test:unit` passed 1,415 tests with 1,411 passing, 0 failing
and 4 skipped; `node tools/core-workflow.js http://127.0.0.1:8765 --core-only`
passed 177/177 (Explore at 900, 1024, 1279, 1280 and 1440 px, closed peek and
marker reuse); `node tools/layout-audit.js http://127.0.0.1:8765` passed
1,315/1,315; `npm run perf:budget` passed all 6 measures on the final build
(five cold samples: 467 ms load median, 280 ms LCP, 1.2 MB heap, 161.4 KiB
transfer, 28 requests, 153 ms longest task); the Voice/Learn/Practice browser
check passed; Playground preview, collapse tabs, Playground rail 19/19 and
practice rail passed; `node tools/check-files.mjs` passed; and
`node tools/build-repro-check.mjs` produced two identical builds (40 routes,
119 files). An ad-hoc Explore boundary probe also passed 11 states; its
temporary script was not kept, and the durable core gate covers the same
widths. These are local headless results, not a real-phone or hosted run.
