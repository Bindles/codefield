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
3. **Paint containment (`app/signature.css`).** `content-visibility: auto` with
   an explicit `contain-intrinsic-size` applies to three panels that start below
   the first viewport: the Playground insights panel, the Playground reference
   panel and the Practice output panel. A `@media print` block restores normal
   visibility. These rules add 501 bytes of minified core CSS.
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
timing claim**. The startup long task still measures about 245 ms and is
dominated by parsing and running the shared route graph, not by the mounts that
moved. Transfer bytes and request count are unchanged.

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

Earlier five-sample runs of the same build measured 3,512/299 ms,
3,776/433 ms and 3,634/400 ms for cold/same-session repeat, so read the
wall-clock medians with about ±200 ms of run-to-run noise. The request and cache
counts were identical in every run; byte totals varied by less than 1 KiB. These
numbers come from this machine's route to the Cloudflare edge, not a global
claim.

The same-session repeat reuses 56 of 60 tracked responses from cache and saves
547.8 KiB. The restart keeps the same 56 of 60 and the same 0.9 KiB subresource
traffic. Its load is 456 ms against 3,621 ms cold, so the cache saving survives
the new process; the 217 ms TTFB includes DNS, TLS and connection setup again.
The three hashed shell files return in 3–5 ms with a 0-byte transfer and
`deliveryType: "cache"` in both repeat phases.

Four requests still go to the network: the HTML document (9.1 KiB,
`max-age=0, must-revalidate`), the web manifest, a Cloudflare RUM beacon, and
`ruby-official-docs.json`. The manifest and Ruby docs are revalidated, and the
RUM request is a 204 beacon. Each costs 300 bytes, 0.9 KiB together. The
measured repeat saves about 3.2 s of load on this profile.

About 515 KiB of that 547.8 KiB is the cached route assets, including the hashed
shell. The rest is the 32.9 KiB Ruby docs body that is revalidated instead of
downloaded again, so it is not an immutable-cache win.

Cold LCP is not set by the shell CSS. The largest route chunk (76 KiB) starts
at about 1.3 s and ends at about 3.2 s, then LCP lands at about 3.8 s. The shell
CSS and main bundle are already downloaded by about 1.4 s.

### Hashed shell CSS

The old head at `f05a84d` used five `@import` shell sheets. They are still
deployed at their source URLs, so both paths can be measured on the same edge.
The browser receives zstd for both paths:

| Shell path | Requests | zstd | brotli |
| --- | ---: | ---: | ---: |
| Five source sheets | 5 | 85.7 KiB | 79.2 KiB |
| One `route-core` sheet | 1 | 56.6 KiB | 51.6 KiB |

The single hashed sheet saves 29.1 KiB (33.9%) and four requests on the measured
browser path, or 27.7 KiB against the edge's brotli. The comparison is the old
five-file source path against the new minified bundle, so it measures the whole
change, not bundling alone. It makes no wall-time claim for the four missing
requests.

### Immutable caching

The cold responses for `route-core`, `route-index` CSS and `route-index` JS
carry `Cache-Control: public, max-age=31536000, immutable` and arrived with
`CF-Cache-Status: HIT`. On both repeat phases the browser reports
`fromDiskCache: true` for all three, with 0 bytes and 3–5 ms. Subresource
transfer falls from 548.7 KiB to 0.9 KiB, and load from 3,621 ms to 433 ms in
the same session or 456 ms after a restart. The HTML document is still
downloaded at 9.1 KiB every time. The old five source sheets are not
content-hashed; they get one hour of caching, not one year of immutability.

### Brotli 9 on the real edge

The deployed site is a Cloudflare Worker on `env.ASSETS`. `server.js` and its
brotli quality 9 encoder are not in that path. The browser offers
`gzip, deflate, br, zstd`, and the edge answers with zstd. On the same decoded
bytes, the three shell files (two CSS, one JS) cost:

| Encoding | Compressed body | Versus actual |
| --- | ---: | ---: |
| zstd (served to the browser) | 163.7 KiB | — |
| brotli q4 (edge, via curl) | 154.1 KiB | 9.6 KiB less |
| gzip (edge, via curl) | 149.0 KiB | 14.7 KiB less |
| brotli q9 (local encode) | 133.0 KiB | 30.7 KiB less |

The local q4 encode matched the edge's brotli within about 150 bytes per file,
so the edge's output matches quality 4, not 9. Brotli 9 therefore saves nothing
on the deployed site today; the measured Edge path does not use brotli at all.
A Safari or Firefox path can differ. If the deploy served the same bytes at q9,
the three files would be 30.7 KiB smaller than the current zstd responses.
These are byte comparisons, not a claim about wall time: the cold load shares
200 KB/s across parallel requests and is dominated by the route chunk. A
worker-side fix would need precompressed q9 assets; removing `zstd` from the
asset request would at best reach the edge's q4 brotli. Neither change is part
of this measurement.

`npm run perf:budget` remains a local budget. Do not compare its 498.7 KiB with
the deployed 548.7 KiB: the local server uses q9 brotli, while the edge uses
zstd, and the deployed run has a Cloudflare RUM request and a 32.9 KiB Ruby docs
response that the local budget does not include line for line.
