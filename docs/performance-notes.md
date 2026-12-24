# Performance notes

For the cross-pass retrospective, the reusable rules and the dead ends, read [performance-playbook.md](performance-playbook.md) (human guide) and [performance-playbook.json](performance-playbook.json) (machine-readable). This file keeps the chronological raw record and per-pass checks.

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
`https://codefield.freebuff.site/app/` (the current canonical host; this run
recorded build `route-index.D8C9A22F80.bundle.js`), 1440×900, five fresh profiles in headless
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

## Polish and overlooked-path speed pass — 16 December 2026

After the core wave, this pass mixed a small boot cut with speed work in paths the cold-load budget does not cover: first-byte server compression, repeat visits through the service worker, and idle work in hidden tabs.

### Standard path: boot graph

`mountAlgorithmStage` moved from `app/run-stage-adapters.js` to `app/algorithm-stage.js`, so Playground boot no longer pulls `pseudocode.js` or `algorithm-run.js`. `npm run perf:boot`:

| Measure | 15 Dec final | 16 Dec | Change |
| --- | ---: | ---: | ---: |
| Boot files | 33 | 32 | −1 |
| Boot graph | 302.8 KiB | 292.5 KiB | −10.3 KiB (−3.4%) |
| Entry bundle | 104.4 KiB | 104.3 KiB | −0.1 KiB |
| Dynamic chunks | 58 / 364.2 KiB | 58 / 364.6 KiB | +0.4 KiB total |

The build is 28 route entries, 319 JS files (10,326 KiB), 31 CSS files (5,119 KiB). The final-build cold-load budget (five samples, build `route-index.3CC2F25F82.bundle.js`) passed all six measures: 431 ms load, 264 ms LCP, 1.2 MB heap, 161.0 KiB transfer, 28 resources and a 144 ms longest task. An earlier run during this pass measured 178 ms load, 128 ms LCP and 70 ms longest task; this machine's known run-to-run spread is larger than the boot cut, so transfer and requests stayed flat and the deterministic change is the 10.3 KiB smaller boot graph.

### Overlooked paths

**First-byte server cost on other routes.** The build now writes Brotli q11 sidecars for each current route JS/CSS file and HTML page that the server compresses (2,048 bytes or more; 284 files) and prunes stale `.br` sidecars while keeping `.cache/precompressed/app/vendor`. It recomputes the resolved relative path after directory and clean-URL resolution, so `/app/` and `/app/learn` use the same sidecars as `/app/index.html` and `/app/learn.html`: a fresh server returned 6,077 bytes for `/app/` (was 6,915 bytes with dynamic Brotli) and 4,714 bytes for `/app/learn` (was 5,336). On a fresh server process, first requests for Learn measured:

| Request | Before (dynamic Brotli) | After (q11 sidecar) |
| --- | ---: | ---: |
| `/app/` | 6,915 B, dynamic Brotli | 6,077 B, about 7.6 ms first request |
| `/app/learn.html` (and `/app/learn`) | 18.2 ms, 5,336 B | 5.2–15.2 ms, 4,714 B (clean URL 1.7–1.8 ms) |
| route-learn CSS | 35.9 ms, 62,200 B | 1.3–2.4 ms, 57,183 B |
| route-learn bundle | 12.9 ms, 41,035 B | 1.3–2.0 ms, 37,508 B |

Sidecar reads avoid per-process compression CPU and serve smaller bytes; repeat requests were about 1–3 ms. Existing cache headers are unchanged (immutable for hashed route assets, revalidate for HTML and unversioned sources).

**Repeat visits and offline through the service worker.** `app/sw.js` now treats `route-chunk-*.js` as content-hashed assets. Before this pass only the entry bundle and CSS matched the hashed-asset rule, so every boot route chunk used network-first on repeat visits. On an uncontrolled first visit, `app/pwa.js` sends the current boot asset URLs to the worker (`CACHE_ROUTE_ASSETS`) once after activation; later pages skip warming because their hashed assets already pass through the worker's cache-first handler. Warming limits concurrency to four fetches, deduplicates URLs and keeps at most 256 hashed entries by deleting the oldest. Cache name moved to `codefield-shell-v9`. The 23 boot route chunks are 103.8 KiB raw / 33.1 KiB Brotli; a real browser probe on a fresh server cached 35 route chunks (37 hashed assets total), then with the HTTP cache disabled reloaded the Playground and served all 21 requested boot chunks from the worker cache (`transferSize 0`, 0 non-cached, 0 console errors).

**Hidden tabs, bfcache and motion.** `script-board.js` replaced its always-on 100 ms clock interval with a timer that runs only while playing and visible. `loop-preview-view.js` stops its animation interval while the page is hidden and cleans up on disconnect. `battle-room.js` pauses its 900 ms poll while hidden and syncs on return. `practice.js` pauses the sprint countdown while hidden and recomputes from the deadline on return. Cleanup on `floating.js`, `program-board.js` and `script-board.js` now uses `pagehide` with a `persisted` check instead of `beforeunload` (the Projects unsaved-edit guard stays on `beforeunload`). Insights tab scrolling uses instant scrolling when `prefers-reduced-motion: reduce` is set. A browser timer probe on Script Board measured one 100 ms interval while playing, none while hidden, one after visibility returned, none when paused and one after resuming.

Checks: `npm run build` passed (28 route entries, 319 JS files, 31 CSS files; 284 current sidecars); `npm run test:unit` passed 1,416 tests with 1,412 passing, 0 failing and 4 skipped; `npm run perf:budget` passed 6/6 on the final build; `node tools/core-workflow.js http://127.0.0.1:8765 --core-only` passed 177/177; `node tests/voice-core-browser.check.mjs http://127.0.0.1:8765` passed; `node tools/layout-audit.js http://127.0.0.1:8765` passed 1,315/1,315 (its Learn and LeetCode waits now use loaded content instead of a fixed pause after earlier runs under load measured placeholders); a fresh-server probe confirmed `/app/` and `/app/learn` serve their compressed sidecars; the service-worker browser probe served 21/21 boot chunks from cache with no console errors; an Algorithm Studio browser probe mounted `#algorithm-run .run-stage`, found its input and Run button, and returned `=> 8`; and the Script Board timer probe passed. These are local headless results, not a real-phone or hosted run.

## Editor typing hot path — 16 December 2026

A CPU profile of typing in a fresh Playground found the most expensive code in the app: the editor repaint and its gutter. The 144-key profile (12 ms gaps, 250 µs sampling) spent 315.6 ms of self time in the editor render and 246.4 ms in the gutter, against 53.6 ms in GC and much smaller slices in inference, live values and method preview. The same paint path also blocked input on a larger file: a 90-line, 3,246-character Ruby draft typed 52 characters at the end took 28.4 ms median (29.0 ms mean) per key.

### What changed

1. **One linear highlighter, one HTML string per line.** `src/editor-paint.js` replaces the per-token DOM nodes and the repeated `slice`/`match` lookups in `appendToken`. It scans each untyped span once, builds escaped HTML with stable token classes, splits tokens and decorations at line boundaries and returns one string per line. The old `render()` rebuilt the whole highlight every key; the editor now creates line spans once and patches only lines whose HTML changed.
2. **No gutter rebuild on ordinary typing.** `renderGutter` reuses its text unless the line count or compact mode changes; compact mode comes from one cached media-query value rather than a live `matches` read per key. `countLines` and line lookup avoid `split('\n')` on the hot path, and an unchanged `clearReviewLines` call returns early.
3. **One layout read and cached style per paint.** `measureInput` caches font metrics until resize, compact-mode change, font load or an appearance/theme change on the root element, reads textarea scroll and size once per render, and reuses those numbers for overlays and scroll sync. Gutter and highlight scroll writes are skipped when the value already matches.
4. **Cheap completion and suggestion guards.** `completionContext` rejects inputs that cannot end in a method chain before running its regexes, and runs the ordinary chain pattern on the current line instead of the full prefix. `functionSuggestions` scans only the identifier suffix and caches frozen language call tables; unusual carets (omitted, negative, non-integer or out of range) use the exact fallback path.
5. **One preview update per frame.** The Playground code map now coalesces typing into one `requestAnimationFrame` pass; direct calls from runs and language switches still refresh immediately. The workspace wrapper coalesces its current-value, expression-preview and method-binding refresh into one frame instead of running it synchronously from the caret callback, the input listener and a microtask.

### Measured result

Same machine, fresh Playground, service worker and HTTP cache disabled, same scripts. The short profile includes the profiler overhead in both columns; the long-file benchmark adds 52 characters to a 90-line draft with 8 ms gaps and no profiler.

| Measure | Before | After | Change |
| --- | ---: | ---: | ---: |
| Short profile, mean per key | 6.2 ms | 1.0 ms | about 6.2× faster |
| Short profile, median per key | 6.0 ms | 1.0 ms | about 6.0× faster |
| Short profile, p95 per key | 8.5 ms | 1.3 ms | about 6.5× faster |
| Short profile, total for 144 keys | 893 ms | 143 ms | 6.2× less |
| 90-line draft, median per key (five runs) | 28.4 ms | 5.2 ms | about 5.5× faster |
| 90-line draft, mean per key (five runs) | 29.0 ms | 5.6 ms | about 5.2× faster |
| 90-line draft, p95 per key (five runs) | 35.3 ms | 8.0 ms | about 4.4× faster |

The 90-line result varies with machine load: the five final runs had a median between 5.1 and 5.3 ms; two earlier runs after the paint rewrite measured 2.5 ms. The baseline was one pre-change sample on the same machine.

### Review fixes

A review of the first rewrite found stale-state and edge-case risks. The final code fixes them:

- An attribute observer on `document.documentElement` clears cached style metrics when appearance or theme controls change the root. The browser applies a root CSS-variable change only after the next frame, so the refresh waits two animation frames before measuring and repositioning overlays. This makes the Text size dialog update overlay height without a resize.
- `showErrorLines` and `showTraceLine` now copy the new textarea scroll position into the shared metrics and scroll-sync state after auto-scroll. Error and trace markers place on the same call instead of hiding or using the old offset.
- Cached call tables in `src/function-calls.js` are frozen, and `functionSuggestions` keeps the exact path for omitted, negative, non-integer and out-of-range carets. The stray `\r` in `src/completion.js` is gone.
- Edge tests cover empty input, trailing newlines, unknown token types, out-of-range decorations and unusual caret values.

`src/editor-paint.js` has unit coverage for line splitting, escaping, fallback token classes, decoration splitting, gutter text and caret line lookup (`tests/editor-paint.test.js`). Browser checks on the final build passed 12/12 editor probes (line rows and text match, highlight font and line height match the textarea, token classes and gutter paint, occurrence and bracket decorations, current value and code map update after one frame, and unchanged line nodes stay in place while typing) and a 5/5 audit-fix probe (error and trace markers after auto-scroll, Text size dialog and direct root text-size change updating overlay height, and no browser exceptions). Final checks passed: build (28 route entries, 319 JS files, 10,333 KiB; 31 CSS files, 5,119 KiB), `check:core` 177/177, voice browser check, layout audit 1,315/1,315, and the full unit suite 1,422 tests (1,418 pass, 4 skip, 0 fail) plus Book Code Lab 1/1. These are local headless results; no real phone or hosted run was measured.

## Static first paint and progressive hydration — 16 December 2026

This wave cuts the Playground's cold first paint and the repeated work behind search, sorting, route delivery and editor use. The earlier critical sheet was about 156 KB before minification; the new shell inlines a small hand-written critical sheet, keeps the below-fold workspace in a template, and loads the full design and boot graph on the first trusted intent (with a `load + 3500 ms` fallback).

### What changed

1. **Static shell and critical CSS.** `tools/build-routes.js` generates the Playground shell from `app/critical.css` (8,719 B raw, in `@layer cf-critical`) and emits `app/index.html` at 38,251 B raw, with a 9,172 B Brotli sidecar. The first paint uses the platform Segoe UI stack, weight 400, and a monospace face only for editor code. The boot loader reveals the below-fold template (`#cf-deferred-shell`) before importing the bundle, removes the static editor strip, and hydrates on the first trusted `pointerdown`, `keydown`, `touchstart`, `focusin`, `pointermove` or `wheel` event, or after the idle fallback. The pre-boot shell still shows the editor and a static title strip, and can accept visible typing: before hydration the textarea text is shown directly in `#cbd5e3` and the build-time `.code-highlight` is hidden; `data-cf-hydrated` is set only after the bundle import resolves. The full design sheet is never loaded through `document.write`; at 1440 the desktop sheet loads on hydration, and at other widths (for example 1920 or 390) the full sheet also waits for hydration, so no viewport blocks first paint on it.
2. **Hydration keeps focus.** `app/workspace-editor.js` saves and restores the active element and selection when moving `.code-editor` into `.editor-preview-layout`; a browser probe confirmed typed text, focus and the 20 static reference cards survive hydration with no console errors.
3. **Lazy content and data.** `content-core.js`, `content-docs.js`, `content/reference/*.js` and `method-guides-lite.js` keep the large reference and method text out of the boot graph. Lazy boot data and lazy route-side modules load only on use.
4. **Search and sort caches.** `app/search-text.js` and `app/search-cache.js` provide folded search text and a small bounded cache; catalog, practice and shared-completion filters reuse normalized fields and recent results. Editor hotspots also drop leaked listeners and bound their indent cache.
5. **Delivery caches.** `server.js` keeps a bounded route-body cache and answers matching requests with ETag and 304. `app/sw.js` moved to cache v10 with cache-first content-hashed chunks and bounded one-shot boot warming through `app/pwa.js`.

### Measured static first paint

Same local machine, headless Edge 159, 1440×900, fresh profile per sample, service worker and HTTP cache disabled, five samples (`node tools/perf-budget.mjs --run --samples 5`, raw data in `.cache/perf/cold-load.json`). Final build: `route-index.6704856E2F.bundle.js`.

| Measure | 15 Dec baseline | 16 Dec final build | Change |
| --- | ---: | ---: | ---: |
| Load (median) | 437 ms | 73 ms (range 68–74 ms) | 6.0× faster |
| LCP (median) | 264 ms | 92 ms (range 92–96 ms) | 2.9× faster |
| JS heap after GC | 2.9 MB | 0.56 MB | 5.2× lighter |
| Transfer | 400.7 KiB | 14.3 KiB (14,633 B, document plus 4 subresources) | about 28× lighter |
| Requests | 58 | 4 | 14.5× fewer |
| Longest long task | 135 ms | 0 ms | none observed |

The final shell has 223 DOM nodes; `node tools/boot-graph.mjs` reports 30 boot files at 264.9 KiB minified, a 105.2 KiB entry bundle and 70 dynamic chunks at 391.4 KiB.

The transfer row now counts the navigation document: `tools/cold-load-benchmark.mjs` previously summed only `performance.getEntriesByType('resource')`, which omitted the HTML response and under-reported the first-paint total as 5.0 KiB (5,161 B). The 15 Dec baseline used the same old resource-only tool; adding its document would move that side by only a few KiB, so the ratio remains roughly 28–29×. The 20 KiB budget limit still passes with headroom. A post-audit browser probe at 1440, 1920 and 390 px confirmed: no `route-index*.css` request before intent, visible textarea color `rgb(203, 213, 227)`, hidden static highlight, typed `TYPED TYPING` preserved into the hydrated editor, the expected desktop or full stylesheet loaded after a trusted pointer move, and no console errors.

### Hydrated tradeoff (not the budget number)

If hydration is forced at load instead of waiting for intent, the full app is heavier: an earlier probe (`.cache/perf/__hydrated.json`, not adopted as the budget) measured 70 ms load, 388 ms LCP, 1.14 MB heap, 156.5 KiB transfer, 27 resources, 105–132 ms long task and 696 DOM nodes. Against the 15 Dec baseline that is about 2.5× lighter heap and transfer and 2.15× fewer requests, while LCP is slower than the old cold start. The 5× load, heap and transfer figures above describe first paint; they do not claim that the settled, fully hydrated application is 5× lighter. The app hydrates on the first trusted intent so a visitor who interacts immediately gets the full workspace without waiting for the fallback.

### Checks

- `node tools/core-workflow.js http://127.0.0.1:8765 --core-only`: 177/177 passed. `tools/core-workflow.js` and `tools/layout-audit.js` now dispatch a trusted `mouseMoved` after `readyState complete` to simulate arrival intent in the browser harness. Fixing the exposed catalog failure in `app/field-problems.js` stores stable solver names instead of `fn.name`, because esbuild had renamed one solver to `$`, which the problem identifier check rejects.
- `node tools/layout-audit.js http://127.0.0.1:8765`: 1,315/1,315 passed.
- `node tools/perf-budget.mjs --run --samples 5`: all 6 measures inside the tightened budget (`docs/perf-budget.json`): 73 ms load, 92 ms LCP, 0.56 MB heap, 14.3 KiB transfer, 4 resources, 0 ms long task.
- `node --test tests/route-build.test.js`: 4/4 passed after adding assertions for visible pre-hydration typing, delayed `data-cf-hydrated`, the deferred template and no `document.write` in the responsive split.
- `node --test tests/problem-sdk.test.js tests/original-problems.test.js tests/learning-pack.test.js`: 31/31 passed after the stable solver-name fix.
- Post-audit browser probe at 1440, 1920 and 390 px: static typing visible, no route CSS before intent, typed text and correct stylesheet after hydration, no console errors.
- Earlier full unit run in this wave: 1,427 tests, 1,422 passed, 4 skipped, 1 failed (`tests/learn-first-paint-browser.test.js` at 320×568 timed out under suite contention); the isolated rerun `node --test tests/learn-first-paint-browser.test.js` passed 1/1. These are local headless results, not a real-phone or hosted run.

## Static shell polish, zero-request first paint and flicker control — 16 December 2026

This follow-up pass makes the static Playground shell closer to the hydrated cockpit and removes the sudden style change that appeared when cached assets made hydration very fast.

### What changed

1. **First paint requests no subresources.** The static Playground no longer loads `studio-layout.js`, `manifest.webmanifest` or an external `favicon.svg` before hydration. The favicon is an inline SVG data URI. The hydration finish step injects the `studio-layout.js` script and manifest link after `data-cf-hydrated` is set, and `app/manifest.webmanifest` no longer lists the SVG favicon as an icon. A fresh static probe at 1440×900 now reports `resources: []`; the document is 52,355 B raw (12,953 B Brotli at quality 5) and transfers 11.7 KiB (11,951 B in the probe). The earlier shell transferred 14.3 KiB (14,633 B) across 4 subresources.
2. **The static shell mirrors the hydrated cockpit.** `app/critical.css` (20,081 B raw, 4,532 B Brotli at quality 5, in `@layer cf-critical`) now styles the header brand/nav/coach order, rail, three-column desktop grid, tablet and phone cockpit, the real editor bar with `New session`, language select and `Run code`, the static tools strip and editor foot, the Method explorer placeholder and the live result panel with `Idle` status and `Run code or start typing to see output.` The root reserves the scrollbar gutter (`scrollbar-gutter: stable`) and uses a thin scrollbar to match the hydrated width. CSS stand-ins for editor values and the code map are gated by `:not([data-cf-boot])`, and the static editor bar, tools and foot are replaced in place by `reveal()`. Pre-hydration typing stays visible.
3. **Phone first paint fits.** On narrow screens the static editor bar hides `New session` and lets the language select and `Run code` share the row; the static toolbar uses a three-column grid; the pre-hydration editor hides its horizontal scrollbar. In the full phone layout, `.live-preview-tabs` now stretches across the result rail so the `Result` label is not ellipsized. The full layout audit passed 1,315/1,315 checks after this fix.
4. **Hydration does not flash an intermediate style.** The responsive split inserts the route stylesheet link with `media="print"`, so the browser does not fetch or apply it for the static shell. At hydration `ensure()` requests the matching stylesheet and `activate()` switches that link to `media="all"`. A later media change loads and activates the other sheet and keeps already-loaded route sheets in place, so the cascade layer order declared by the first sheet is never lost; an earlier draft removed the old link, which let the `playground-cockpit` layer jump ahead of `frame` and collapsed the editor when a value-history panel was present at 1024 px. Hydration runs inside `document.startViewTransition` when the browser supports it: the old static snapshot stays visible while `activate()`, the template reveal and the bundle import run, then the view cross-fades for 150 ms. At 699 px and below the cross-fade is 1 ms so the phone shell swaps in one step without a double-exposure ghost; `prefers-reduced-motion: reduce` also uses 1 ms. Browsers without View Transitions run the same steps directly. `finish` sets `data-cf-hydrated` only after activation, then loads the post-hydration extras. A focused probe at 390×844 with emulated `no-preference` confirmed one view transition (`__vt=1`); headless Edge reports `reduce` by default, which selects the 1 ms cross-fade.
5. **Core CSS is not fetched twice.** The dynamic route stylesheet link now carries `data-core-sources` and its `data-sources` list, so `app/core-foundation.js` recognizes that the folded route sheet already contains `core-foundation.css` and `playground-cockpit.css`. Before this fix, every hydrated Playground page fetched those two source sheets again after hydration; the desktop probe now lists one route CSS file instead of three and drops the duplicate rules that broke the 1024 px history layout. The unused runtime `@layer playground-cockpit;` style injection was removed from `app/core-foundation.js`; route sheets declare the layer order in their head links.
6. **The first tap on the static Run control counts.** `reveal()` removes the static editor bar, so a real tap could start hydration on `pointerdown` and lose its `click` when the bar disappeared. The boot script marks the static `Run code` control with `data-static-run`, records the press, waits for pointer release and hydration, then clicks the real `#run` button once. A local 390×844 mouse probe on a cold page changed the output from the placeholder to `⇒ {"h" => 1, "e" => 1, "l" => 2, "o" => 1}` on that first tap.
7. **A resize during pending hydration finishes on the right sheet.** `activate()` now returns a promise, keeps loaded route sheets in place, and re-checks the target sheet until the one for the current viewport is active. `run()` and `finish()` wait for it before revealing and before setting `data-cf-hydrated`. In a local probe the desktop sheet request was held, the viewport changed from 1440 to 390, then the request was released: the page ended hydrated with the full sheet active and both route sheets loaded. `tools/cold-load-benchmark.mjs` also reads the build name from the boot script's `data-bundle` attribute when the static first paint loads no bundle, so `perf-budget.mjs` now prints the real build hash instead of `unknown`.

### Measured

- Static first-paint cold-load budget (`node tools/perf-budget.mjs --run --samples 5`, headless Edge 159, 1440×900, fresh profile, service worker disabled, build `route-index.F164139CF1.bundle.js`; the gate now reads that hash from `data-bundle`): all 6 measures pass. Median load 173 ms (range 169–182), LCP 212 ms (range 208–220), JS heap 0.56 MB, transfer 11.7 KiB, 0 subresources and 0 ms long task. The byte and request counts are the stable gain (4 → 0 subresources, 14.3 → 11.7 KiB including the document); the document grew by about 868 B for the first-tap replay code. Earlier runs in this session measured 171–174 ms load and 204–216 ms LCP. The load and LCP medians are higher than the earlier 73/92 ms run on this busy local machine and remain inside the 200/300 ms budget; do not read that difference as a speedup.
- Flicker probe at 1440×900: 0 subresources before intent, 0 CLS before hydration, hydration about 147 ms, and CLS 0.0212 across hydration. After hydration the probe lists one CSS request (the hashed desktop route sheet) and 26 resources in total. Earlier multi-width probes measured CLS about 0.022 at 1024, about 0.51 at 760 and about 0.32 at 390. The View Transition keeps the old snapshot on screen during the DOM swaps, but Chromium's Layout Instability API still counts layout shifts performed inside the transition callback, so the phone and tablet CLS numbers remain higher than desktop. They measure the intermediate DOM states, not a visible flash in the screenshots. At 390 with emulated `no-preference`, the before, middle and after screenshots show the static shell, then the hydrated UI without a double-exposure ghost because the phone cross-fade uses 1 ms.
- Build convergence: two consecutive `node tools/build-routes.js` runs left `app/index.html` byte-identical; the build reports 28 route entries, 344 JS files (10,401 KiB) and 31 CSS files (5,125 KiB). The first run after source edits rewrote `ui-history.html` and removed stale route files; the next run made no changes.
- Checks on the final tree: `node --test tests/route-build.test.js tests/pwa-shell.test.js` 10/10 passed; `node tools/layout-audit.js http://127.0.0.1:8765` 1,315/1,315 passed; `node tools/core-workflow.js http://127.0.0.1:8765 --core-only` 177/177 passed; the local resize-during-hydration and first-tap probes passed with no page errors. These are local headless results. No real phone, hosted deployment or cross-browser run was measured.

## Font-cost discovery, deferred template and hot-reload notes — 16 December 2026

This follow-up pushes the static Playground first paint further. It was guided by
a layout/font probe under the cold benchmark's `Network.clearBrowserCache`
condition, which exposed a cost that byte counts did not show.

### What the probe found

The cold benchmark clears the browser cache before each sample.
`Network.clearBrowserCache` also makes Chromium reload its font instances, so
the first layout pays font setup. A local probe in `.cache/perf/layout-probe.mjs`
tested the same static shell with several typography variants (one run each,
not a committed benchmark):

| Variant | LayoutDuration | Load |
| --- | ---: | ---: |
| Before, many families/weights/sizes | about 143–153 ms | about 174–185 ms |
| Critical CSS simplified to one weight, four sizes, two families | about 41–49 ms | about 70–75 ms |
| Single-font floor override (probe only) | about 23–34 ms | — |
| No critical CSS (UA styles, probe only) | about 33–37 ms | — |

The shell now uses one weight (400), four sizes (11, 14, 16 and 20 px), one UI
family (`"Segoe UI", Arial, sans-serif`) and one code family
(`Consolas, monospace`). Key labels get fake bold with
`text-shadow: .35px 0 0 currentColor` instead of a second weight. Layout time
in the five-sample budget fell to 42.2 ms median (range 41.3–42.8 ms); style
recalculation is 2.5 ms median. The remaining layout is mostly the one-time
font/layout floor, not transfer size.

### What changed

1. **`app/critical.css` typography simplified.** Raw critical CSS is 19,864 B
   (was 20,081 B; later trimmed to 16,812 B in the lazy route CSS pass below). The visual shell is unchanged at desktop, tablet and phone
   widths; the static controls and code sample use the smaller font scale, and
   the fake-bold weight matches the old bold labels.
2. **Deferred shell markup moved into the bundle.** The former
   `<template id="cf-deferred-shell">` markup moved out of `app/index.html`
   into `app/index-deferred.tpl` (11,424 B). `tools/build-routes.js` generates a
   module from that template, prepends `import './index-shell.js';` to the
   index entry, and includes the template text in the index PurgeCSS content.
   The module runs before the Playground app modules and mounts the same shell
   nodes. `app/index.html` fell from 52,355 to 39,597 B raw; its Brotli sidecar
   fell from 12,953 to 9,200 B. The boot script no longer carries `reveal()`; it
   waits for `activate()`, sets `cfBoot`, imports the bundle (which mounts the
   shell first), then sets hydrated and runs pending extras. The mount rules
   live in `app/index-shell.js` (`mountShell`); the build injects only the
   template text and a first import.
3. **Removed duplicated runtime source metadata.** The split-style script still
   has its `data-sources` attribute for build discovery, but it no longer copies
   the 420-byte source list onto the runtime `<link>` with `l.dataset.sources`.
   The link keeps `data-core-sources`; `core-foundation.js` and `signature.js`
   read explicit link markers only. This saves 441 B of raw HTML.
4. **Explicit fallback markers.** `app/signature.js` now checks only
   `link[data-core-sources]` and `link[data-sources*="signature.css"]`; it no
   longer treats any element with `data-sources` (such as the inline split
   script) as a bundled link. `core-foundation.js` already checks link markers
   only.
5. **Budget tightened.** `docs/perf-budget.json` limits moved from
   200/300 ms load/LCP, 1.5 MB heap, 20 KiB, 10 resources to
   130/170 ms, 1 MB, 12 KiB and 4 resources; the long-task limit stays 80 ms.
   The measured run has 70 ms load, 100 ms LCP, 0.56 MB heap, 9.3 KiB transfer,
   0 subresources and 0 ms long task, so every measure keeps margin.

### Measured result

`node tools/perf-budget.mjs --run --samples 5`, headless Edge 159 at 1440×900,
fresh profile, service worker disabled, local server, final build
`route-index.AB5888ACC1.bundle.js`. The build reports 28 route entries, 344 JS
files (10,413 KiB) and 31 CSS files (5,125 KiB).

| Measure | Earlier polish build | Final build | Limit |
| --- | ---: | ---: | ---: |
| Load, median (range) | 173 ms (169–182) | 70 ms (68–75) | 130 ms |
| LCP, median (range) | 212 ms (208–220) | 100 ms (96–128) | 170 ms |
| JS heap after GC | 0.56 MB | 0.56 MB (0.6 rounded) | 1 MB |
| Transfer, document only | 11.7 KiB (11,951 B) | 9.3 KiB (9,500 B) | 12 KiB |
| Subresources | 0 | 0 | 4 |
| Longest long task | 0 ms | 0 ms | 80 ms |

The earlier static-shell pass already cut subresources from 4 to 0; both rows
in this table are after that change. In the
final budget run the document is the only request (9,500 B), LCP's element is
`pre#live-preview-output`, DOMContentLoaded is 28.2 ms median and the page has
246 DOM nodes. Raw sizes: `app/critical.css` 19,864 B (later 16,812 B); `app/index.html`
39,597 B (9,200 B Brotli sidecar); `app/index-deferred.tpl` 11,424 B; desktop
route CSS 452,473 B raw / 62,713 B Brotli; full route CSS 636,248 B raw /
75,974 B Brotli; route-index bundle 166,951 B raw. Timings are local headless
samples; the byte, request and build-hash facts are the stable comparison.

### Hydration and visual checks

- **Flicker probe at 1440×900:** 0 subresources and 0 CLS before intent;
hydration 182 ms; 0.021 CLS across hydration; 26 post-hydration resources with
one route CSS file (`route-index.985D4697B5.css`); no page errors.
- **Hydration trace (`.cache/perf/hydration-trace.mjs`, local one-off):** a
CDP trace sample showed `UpdateLayoutTree` about 226 ms across 24 recalculations
and `Layout` about 163 ms across 13 layouts. The trace adds overhead, so this
is not comparable to the 182 ms flicker probe, but it shows the next hydration
target is repeated style/layout work during app initialization, not download
size. An earlier warm-prefetch probe showed no hydration gain for the same
reason.
- **Probes on the final build:** `audit-fix-probe.mjs` passed: a first tap on
static Run changed the output to `⇒ {"h" => 1, "e" => 1, "l" => 2, "o" => 1}`,
and a desktop request held while the viewport switched to 390 ended hydrated
with both route sheets loaded and the full sheet active. `hydration-probe.mjs`
reported PASS with preserved typed text, focus, 20 reference cards and no
console errors. `vt-probe.mjs` at 390 produced before/mid/after screenshots;
the static and hydrated views were reviewed and show the expected phone
cockpit. Desktop static and hydrated screenshots at 1440×900 were also
reviewed (0 resources before intent, 26 after hydration, editor present); the
static shell closely matches the hydrated cockpit with no clipping seen. This
is local headless Edge only.
- **Checks:** `node --test tests/route-build.test.js tests/pwa-shell.test.js`
11/11 passed; the new assertions check that the shell mount source lives in
`app/index-shell.js`, that shell mount code precedes app entry code in the
bundle, and that fallback selectors use explicit link markers.
`node tools/layout-audit.js http://127.0.0.1:8765` passed 1,315/1,315 and
`node tools/core-workflow.js http://127.0.0.1:8765 --core-only` passed
177/177. `tools/layout-audit.js` now waits for the new URL to reach
`complete` and for a rendered Learn lesson paragraph; before that readiness
fix, two full runs measured an empty Learn static skeleton at a random width
(2 failures each) while focused Learn runs passed 306/306. The full run passed
1,315/1,315 after the readiness fix. Two consecutive
`node tools/build-routes.js` runs produced identical `app/index.html` (sha1
`cf08246b42c71b9697333d9902184c556bb8aa6a`). The full unit suite was not run
for this small follow-up.

## Lazy route CSS and trimmed first paint — 16 December 2026

This pass cut the Playground first paint and cold hydration again without adding any first-paint request.

### What changed
1. **Hidden static HTML moved to the deferred template.** `app/index.html` no longer carries the pre-hydration dialogs (`#server-help`, `#editor-shortcuts`, `#problem-picker`), hidden editor tools/find bar, output panel, live note, `.learning-shortcuts`, `.local`/offline links or the static tokenized editor highlight. They live in `app/index-deferred.tpl` (16,451 B) and `app/index-shell.js` mounts them in their original places. The hydrated editor rebuilds the highlight. Raw `app/index.html` fell from 39,529 B to 32,233 B and Brotli q11 from 9,200 B to 7,642 B.
2. **Critical CSS trimmed.** Removed unused token colours and icon rules, merged duplicate editor rules and shortened the phone block. `app/critical.css` is 16,812 B raw (about 3.4 KB Brotli inline). At 430 px the static editor bar hides the filename and keeps Ruby and Run code right-aligned so they no longer overlap.
3. **Late route CSS sheet.** New `tools/css-lazy-split.js` partitions the purged Playground stylesheet by module closure. The initial sheet covers the static shell, hydration and eager modules (`route-index.E2737C3DA7.css`: 350,032 B raw / 48,060 B Brotli q11; full variant 519,851 B / 60,064 B). Gated feature modules (insights, AI coach/studio, motion mode, explore/doc readers, problem panel, method modal, studio, drawer, trace atlas, value explorer/model panel/type actions, nav pages, editor find) and idle/gesture modules (core foundation, brain, app attributes, free AI nudge, account sync, nav motion, value history, iteration card) move to `route-index-late.F5DEB33853.css` (106,162 B / 18,794 B Brotli) and `route-index-late-full.98ED4EAB08.css` (121,946 B / 20,440 B). Gated modules wait for `window.__cfRouteStyles.ensureLazy()` before they run; idle imports call the same promise from their loader; studio, panel drawer and trace atlas wait through `loadDeferredWorkspaceCss()`. The loader adds the late link with `media="print"`, switches it to `all` after load and swaps variants on a media-query change once requested; loaded late links are marked so a resize round-trip switches back immediately, and a failed link is removed and reset so the next call retries. `app/ai.js` no longer imports `brain.js` statically (the Review change button imports it on click), so `brain.js` cannot run before the late sheet. Neither late sheet is fetched at first paint or cold hydration. The split adds about 4.1 KB Brotli when the late sheet is later fetched (66.9 KB combined desktop vs 62.7 KB single sheet), so the gain is concentrated in first paint and cold hydration.
4. **Manifest link delayed.** The boot finish step injects `studio-layout.js` after hydration but delays the manifest link by 1500 ms, so the 2,206 B manifest and 11,425 B icon are not fetched in the hydration probe window.

### Measured result
- **Static first paint** (`node tools/perf-budget.mjs --run --samples 5`, build `route-index.CBDCCC5518.bundle.js`): 63 ms load, 96 ms LCP, 0.56 MB heap, 7.8 KiB transfer, 0 subresources, 0 ms long task; 6/6 inside budget. Previous: 70 ms load, 100 ms LCP, 9.3 KiB transfer. The document transfers 7,942 B on the flicker probe (previous 9,500 B).
- **Hydrated cold probe** (1440×900, `.cache/perf/flicker-probe.mjs`, no late sheet requested): 0.021 CLS (unchanged), 24 resources totaling 146,185 B (142.8 KiB) versus 26 resources / 172,916 B (169 KiB) before. That is 14,653 B less CSS (48,360 B vs 63,013 B), 1,558 B less HTML, no manifest or icon fetch, and the bundle/chunk JS is 1,553 B heavier after the loader guards. Hydration took 184 ms (previous 182 ms), within noise.
- **Feature path:** the focused hydration probe loaded `route-index-late.F5DEB33853.css` on the first editor focus with no page errors; `core-workflow` 177/177 passed. A new `.cache/perf/lazy-loader-probe.mjs` passed: after desktop and full late sheets load, switching back to desktop took 31 ms; a blocked late request resolved, removed the failed link and a later call retried successfully.

### Checks
- Build converges: two runs give identical `app/index.html` sha1 `6e8b4e1b9af2ab963721a2e2e0bc27cb73561991`.
- `node --test tests/route-build.test.js tests/pwa-shell.test.js` 11/11 passed, with new assertions for the late stylesheet config, hashes and eager rules.
- `node tools/layout-audit.js http://127.0.0.1:8765` 1,315/1,315 passed on the final tree; `node tools/core-workflow.js http://127.0.0.1:8765 --core-only` 177/177.
- `hydration-probe.mjs`, `audit-fix-probe.mjs` (first tap, resize during pending hydration) and `vt-probe.mjs` passed. Desktop and 390×844 static/hydrated screenshots were reviewed; the phone static bar alignment was fixed after the first check.
- Local headless Edge only. No real phone, hosted deployment or cross-browser run was measured.

### For Rust hot-reload work

`docs/hot-reload-playbook.md` turns these findings into transferable rules for
a Rust hot-reload workflow: static shell before app logic, hidden stylesheet
activation and atomic swap, stable cascade-layer order, duplicate-load
markers, deferred markup fragments, generation-token state machines,
content-hashed precompressed assets, cold-vs-warm benchmarks, failure rollback
and a small Rust watcher/server/client architecture sketch.

## Editor typing hot path: 10x experiment — 16 December 2026

This pass targeted the synchronous work inside a Playground typing event. The
baseline used the current 90-line, 3,761-character Ruby draft with a 64-character
suffix typed at the end (8 ms gaps, fresh Edge profile, service worker and HTTP
cache disabled). Across 3 baseline runs, the sync median per run was 14.25 ms
(runs 14.2–14.6 ms; 14.42 ms mean, 22.43 ms p95) for 64 keys; frame median was
16.2 ms (display cadence) with 0 exceptions. This draft and harness are larger
than the earlier 3,246-character note, so the two sections are not directly
comparable.

### What changed

1. **Coalesced editor repaint.** `src/editor.js` schedules input repaints on one
   animation frame (`renderFrame`) and only repaints changed rows. `onChange`,
   completion requests and caret callbacks still run synchronously. Overlay
   placement caches unchanged line positions, and the gutter skips unchanged
   scroll writes.
2. **Indexed Ruby receiver lookup and cached method colours.** The tokenizer
   no longer scans up to 80 lines per dot. One pass builds line starts and an
   assignment index; each dot looks up the receiver's last assignment before it
   in logarithmic time. A persistent 512-entry method-colour cache keys colours
   by receiver/block shape, the trimmed assignment context and two independent
   32-bit rolling hashes of the exact prefix before the dot. Editing above the
   dot changes the hash and invalidates cached colours; typing below the dot
   reuses them. `setRubyInferContext` clears the cache.
3. **Line-only completion parsing.** `completionContext` slices only the
   current line for normal in-range integer carets; an omitted caret defaults to
   the source length. Other caret forms (negative, fractional, out-of-range,
   non-integer and non-finite) keep the old full-prefix path.
4. **Per-source inference memoization.** `inferVariables`, `inferContext` and
   `inferCurrent` keep a six-source FIFO cache of result maps (128 keys each).
   `inferVariables` stores private copies and returns copies; object results
   are stored and returned as shallow copies; custom inference bindings bypass
   the cache. Prefix lookups from `inferCurrent` keep their own source entry
   instead of evicting the outer source.
5. **Fewer workspace DOM rebuilds.** `app/workspace-editor.js` rebuilds the
   all-values list and variable select only when their contents change, and
   skips repeated method-list requests when the receiver, chain, type, language
   and operator-filter key is already loaded.

### Audit follow-ups

- The workspace method-list cache now tracks both the pending and loaded key.
  It includes the `#show-operators` toggle, retries after a source change
  aborts an in-flight request, replaces a failed loading row, and resets on
  direct selection or value-exploration calls. This removes the risk of a
  permanent "Loading operations…" row or a stale filtered list.
- The Ruby assignment tail uses `\s*` like the old scan, so non-ASCII and
  vertical whitespace before an operator resolve the same way.
- The editor uses a dedicated `renderFrame` variable instead of sharing the
  old hint timer handle.
- `inferVariables` cache entries are copied in and out, so a caller that
  mutates the returned `Map` or its `elements`/`keyElements`/`valueElements`/
  `tentative` properties cannot poison later results.

### Measured result

Same machine, server and benchmark; five post-change runs versus the three-run
baseline. The final numbers include the audit follow-ups.

| Measure | Before | After | Change |
| --- | ---: | ---: | ---: |
| Sync median per run | 14.25 ms | 0.50 ms | 28.5× faster |
| Sync mean (all keys) | 14.42 ms | 0.66 ms | 21.8× faster |
| Sync p95 (all keys) | 22.43 ms | 1.18 ms | 19.0× faster |
| Frame median | 16.20 ms | 15.15 ms | display cadence; no regression |
| Exceptions / value length | 0 / 3825 | 0 / 3825 | unchanged |

The five post-change runs had per-run sync medians of 0.50–0.60 ms, means of
0.57–0.83 ms and p95 values of 0.8–1.5 ms. Frame spikes up to about 103–114 ms
appeared in four of the five runs (the baseline reached 58.2 ms); the rAF frame
metric is still display-cadence-bound at the median, so this pass removes
input-path blocking rather than making paint itself faster.

### Re-run on the 16 December final build

After the later 16 December passes (static shell, lazy route CSS, Learn and
Practice lazy imports), the same harness was run again on the final build
`route-index.94BB4E7749.bundle.js`, served at `http://127.0.0.1:8899/app/`.
Three runs, same 90-line Ruby draft (3,761 chars) and 64-character suffix, 8 ms
gaps, fresh Edge profile, HTTP cache and service worker disabled. Raw log:
`.cache/perf/typing-current-16dec.log`.

| Measure | Baseline (3 runs) | 10x pass final (5 runs) | 16 Dec re-run (3 runs) |
| --- | ---: | ---: | ---: |
| Sync median per run | 14.25 ms | 0.50 ms | 0.30 ms |
| Sync mean (all keys) | 14.42 ms | 0.66 ms | 0.35 ms |
| Sync p95 (all keys) | 22.43 ms | 1.18 ms | 0.57 ms |
| Frame median | 16.20 ms | 15.15 ms | 16.70 ms |
| Frame max per run | 52.8–58.2 ms | 44.9–114 ms | 66.7–83.2 ms |
| Exceptions / value length | 0 / 3825 | 0 / 3825 | 0 / 3825 |

The three re-run medians were all 0.30 ms (means 0.33–0.38 ms, p95 0.50–0.60
ms). The frame median stays at display cadence. Frame spikes of 66.7–83.2 ms
remain, so typing no longer blocks the main thread, but paint and layout still
cost time. The harness now lives at `tools/typing-benchmark.mjs` and runs with
`npm run perf:typing` (default base `http://127.0.0.1:8765`, 3 rounds).

### Checks

- `npm run build`: 28 route entries, 343 JS files (10,426 KiB), 33 CSS files
  (5,134 KiB).
- `node tools/core-workflow.js http://127.0.0.1:8765 --core-only`: 177/177
  passed. `node tools/check-files.mjs http://127.0.0.1:8765`: passed.
  `node tools/layout-audit.js http://127.0.0.1:8765
  --widths=1440x900,390x844 --routes=playground`: 39 passed, 0 failed.
- Unit suite: 1,428 tests, 1,423 pass, 4 skipped, 1 failure. The failure is
  `tests/runtime-registry.test.js` expecting a static `<select id="language">`
  in `app/index.html`; the current lazy-hydration shell keeps that select in
  `app/index-deferred.tpl` and mounts it on hydration. It is not caused by these
  files.
- Old/new Ruby tokenizer outputs matched on 19 targeted fixtures and 300
  generated multi-line sources (including reassignment, mutation, comments,
  strings, multiple chains and blocks). A non-breaking-space reassignment probe
  also matches the old result (`method-string`, then `method-array`).
- `tools/method-explorer-check.mjs`: explorer interactions passed; its 6
  remaining failures are 5 seeded collapse-key assertions and one 320 px
  scrollbar assertion (the same failures the audit reported as unrelated).
- `tools/playground-preview-check.mjs` timed out waiting for the completion
  popup because it types immediately after the first key event, before the
  existing first-intent hydration completes (~200 ms in a probe); the static
  textarea receives the text before listeners attach. This is the documented
  lazy-hydration behavior, not a tokenizer or completion regression.
- Local headless Edge only. No real phone, hosted deployment or cross-browser
  run was measured.

## Practice and Learn ten-step audit — 16 December 2026

Scope: apply the ten-step audit from `docs/performance-playbook.md` to `/app/learn.html` and `/app/problems-v2.html?mode=problem`. This pass is measurement and playbook update only; no route code changed.

### Setup and raw evidence

- Local server: `http://127.0.0.1:8765` (existing `node server.js`), Windows headless Edge 159.0.4402.55, 1440x900.
- Cold first paint: `tools/cold-load-benchmark.mjs --samples 5 --settle 2000` with fresh profile, HTTP cache off, service worker off, document included. Raw: `.cache/perf/audit-learn-cold.json`, `.cache/perf/audit-practice-cold.json`.
- Visibility/boot probe: 5 cold samples plus 3 blocked-route-JS samples per route (`Network.setBlockedURLs ['*route-*.js*']`), fresh profile, cache and SW off, 2 s settle; FCP/LCP/CLS/long tasks, readiness states, fonts, DOM and resource inventory. Raw: `.cache/perf/audit-learn-probe.json`, `.cache/perf/audit-practice-probe.json`. One-off script: `.cache/ui-audit/route-audit-probe.mjs` in the Freebuff workspace (not committed).
- Repeat visits: `tools/deployed-load-benchmark.mjs --base http://127.0.0.1:8765 --route ... --samples 5`, local Fast 3G shape (150 ms / 1600 kbps down / 750 kbps up), service worker off, HTTP cache on. Raw: `.cache/perf/audit-learn-repeat.json`, `.cache/perf/audit-practice-repeat.json`.
- Boot graph: shared non-index esbuild build with the same splitting/external options as `tools/build-routes.js`, static import graph traced per entry. Raw: `.cache/perf/audit-boot-graph.json`. One-off script: workspace `.cache/ui-audit/route-boot-graph.mjs`.
- Interaction probe: fresh browser profile, cache disabled, 1440x900, 72 appended keys over 3 trials, one session per route. Raw: `.cache/perf/audit-interactions.json`. One-off script: workspace `.cache/ui-audit/route-interaction-probe.mjs`.
- Build in use: Learn `route-learn.684EB19C1D.bundle.js` / `route-learn.2BC3A82830.css` / `route-learn-deferred.B383DDB744.css`; Practice `route-problems-v2.471BFB970F.bundle.js` / `route-problems-v2.249769D598.css`; Playground data bundle `route-index.F7092D4697.bundle.js`.

### Cold first paint (5 samples, local, document included)

| Measure | Learn | Practice |
| --- | ---: | ---: |
| Load median | 206 ms (198-228) | 157 ms (154-162) |
| LCP median (cold benchmark) | 152 ms (144-172) | 268 ms (252-288) |
| Heap after GC | 2.69 MB | 2.88 MB |
| Transfer incl. document | 427.2 KiB | 488.5 KiB |

### Visibility and boot probe (5 samples per route)

| Measure | Learn | Practice |
| --- | ---: | ---: |
| FCP median | 148 ms (92-160) | 104 ms (96-120) |
| LCP median | 192 ms (152-392) | 292 ms (264-308) |
| Load median | 285 ms (211-496) | 177 ms (154-192) |
| Heap used | 2.83 MB | 3.0 MB |
| DOM nodes | 4225 | 1538 |
| CLS median | 0.0167 | 0.0567 |
| Longest long task | 117 ms | 73 ms |
| Lesson text ready | 167 ms (131-345) | - |
| Checkpoint editor ready | 391 ms (255-651) | - |
| Problem rows ready | - | 206 ms (183-212) |
| Problem + editor ready | - | 264 ms (238-280) |
| Snapshot | Interactive: 105 DOM nodes, loading lesson skeleton | FCP at 104 ms: 355 nodes, title Choose a problem, rows 0, editor false |

Probe load/LCP were higher than the cold benchmark on the same build (Learn probe load 285 ms vs benchmark 206 ms; Practice probe 177 ms vs 157 ms). Treat probe times as directional; bytes, resources, DOM and font counts are stable. Paint-state snapshots from the PerformanceObserver callback are sampled later than the paint timestamp (Learn paint snapshots were sampled at about 230 ms while FCP was 92 ms; 4 of 5 then showed lesson text while the interactive snapshot at 23-82 ms was still the 105-node skeleton). Use the interactive snapshot and ready times for the skeleton claim, not the paint snapshots.

### Blocked route JavaScript (3 samples per route)

Route bundles/chunks blocked with `Network.setBlockedURLs ['*route-*.js*']`; some non-route scripts (pwa.js, manifest, icon) still loaded.

| Measure | Learn | Practice |
| --- | ---: | ---: |
| Load | 63 ms | 100 ms |
| FCP / LCP | 80 ms | 112 ms |
| DOM nodes | 106 | 356 |
| Transfer | 86.5 KiB | 100.2 KiB |
| Body state | 1 visible control; loading lesson skeleton, 0 rows, no editor | 30 visible controls; title Choose a problem, rows 0, editor false, grid hidden |

### Fonts on visible text

| Route | Text elements | Distinct combos | Family stacks | Weights | Sizes |
| --- | ---: | ---: | ---: | ---: | ---: |
| Learn | 1186 | 83 | 7 | 11 (400-900) | 28 |
| Practice | 401 | 51 | 7 | 10 (400-900) | 17 |
| Playground critical CSS | - | - | 2 | 1 | 4 |

### Request and asset breakdown

- Learn: 74 route JS files / 329.6 KiB Brotli (entry `route-learn.684EB19C1D.bundle.js` 129,788 B raw / 37,514 B br11, 73 chunks); `route-learn.2BC3A82830.css` 409,547 B raw / 57,411 B br11; deferred `route-learn-deferred.B383DDB744.css` 42,881 B raw / 7,944 B br11 fetched in all 5 samples; 84 resources total.
- Practice: 74 route JS files / 347.0 KiB Brotli (entry `route-problems-v2.471BFB970F.bundle.js` 194,616 B raw / 54,463 B br11, 73 chunks); `route-problems-v2.249769D598.css` 553,975 B raw / 69,634 B br11; 89 resources total; `/api/leetcode/problems` 15,928 B plus `/api/leetcode/problem?slug=two-sum` 2,486 B.
- Boot graph (minified shared build): Learn 46 files / 652.6 KiB, entry 126.7 KiB, 34 dynamic chunks 491.5 KiB; Practice 60 files / 819.6 KiB, entry 190.1 KiB, 49 dynamic chunks 351.6 KiB; Playground comparison 265 KiB. Top Learn modules: curriculum-index.js 104.8 KiB, learn.js 58.9 KiB, curriculum.js 48.1 KiB, inference.js 42.9 KiB, smart-errors.js 31.6 KiB, editor.js 24.4 KiB. Top Practice modules: practice.js 95.4 KiB, curriculum.js 48.1 KiB, inference.js 42.9 KiB, execution-scene.js 37.2 KiB, smart-errors.js 31.6 KiB, briefings.js 30.6 KiB.
- Deferred Learn CSS cause: `renderLesson()` calls `loadDeferredLearnCss()` unconditionally (`app/learn.js` around line 1560).

### Repeat visits (5 samples, local Fast 3G, service worker off)

| Measure | Learn | Practice |
| --- | ---: | ---: |
| Cold load / LCP | 2763 ms (2706-2815) / 2580 ms (2520-2612) | 3364 ms (3283-3593) / 3716 ms (3648-4024) |
| Same-session repeat load / LCP | 400 ms (395-405) / 388 ms (384-396) | 543 ms (533-556) / 836 ms (816-880) |
| Restart repeat load / LCP | 481 ms (473-490) / 432 ms (424-440) | 546 ms (542-574) / 888 ms (880-912) |
| Cold subresource KiB / requests | 421.8 KiB / 84 | 480.8 KiB / 88 |
| Repeat subresource KiB / requests | 1.7 KiB / 83 | 20 KiB / 87 |
| Cache hits cold -> repeat -> restart | 1 of 90 -> 79 of 89 -> 79 of 89 | 1 of 88 -> 78 of 87 -> 78 of 87 |
| Transfer saved | 420.1 KiB | 460.8 KiB |

Repeat network responses (same session and restart):
- Learn: document `learn.html` (no-cache), `/app/studio-layout.js` (no-cache), `/app/brain.css?v=20261204-6` (no-cache), `/app/pwa.js` (no-cache) revalidate (conditional GET returns 304; about 300 B each in resource timing); `/api/ai/status` is `no-store` 811 B. Document 0.3 KiB, subresources 1.7 KiB.
- Practice: document `problems-v2.html?mode=problem`, `/app/studio-layout.js`, `/app/result-tabs.css`, `/app/execution-scene.css`, `/app/pwa.js` revalidate (no-cache, about 300 B each); `/api/leetcode/problems?limit=60&skip=0&source=all` 15,928 B and `/api/leetcode/problem?slug=two-sum` 2,486 B are `no-store`. API responses are 18.0 KiB of the 20 KiB subresource transfer. Header checks confirm `Cache-Control: no-store` on both APIs and 304 on conditional GET for no-cache support files.
- Header check for hashed route assets: `public, max-age=31536000, immutable`; HTML `no-cache` with ETag. For slugs not already found in `originalProblems`/`problemIds` (including the default `two-sum`), `practiceData()` calls `/api/leetcode/*` first and only falls back to `catalog.json`/bundled seed on failure, so the bundled catalog does not avoid the repeat API calls for `two-sum`.

### Interactions (local, fresh profile, cache off, 72 keys over 3 trials)

| Action | Learn | Practice |
| --- | ---: | ---: |
| Open path modal | 37 ms, 254 rows | - |
| Next lesson | 39.0 / 34.3 / 32.0 ms | - |
| Switch problem | - | 81.0 / 60.4 / 59.7 / 57.9 / 62.4 / 59.7 / 68.2 ms (7 switches; API 3-6 ms) |
| Run | checkpoint verdict 93.4 ms (starter Not yet) | 5 examples 26.8 ms (starter 0/5 passed) |
| Sync typing median / mean / p95 / max | 0.1 / 0.09 / 0.2 / 1.4 ms per key (final length 185) | 2.0 / 2.26 / 2.7 / 7.3 ms per key (final length 155) |
| Page errors | 0 | 0 |

The first interaction-probe draft returned empty typing results because it waited on a rAF Promise; the final probe returns synchronous JSON and uses starter code for Run before typing. Those draft runs are not used.

### Ten-step audit verdicts

1. **Record the baseline:** done (cold, probe, blocked, repeat, boot graph, interactions; raw files above).
2. **List requests before first paint:** fail. 84/89 resources, 427.2/488.5 KiB transfer, 329.6/347.0 KiB route JS, 56.4/68.3 KiB blocking CSS Brotli.
3. **Font inventory:** fail. Learn 7 family stacks / 11 weights / 28 sizes / 83 combos; Practice 7 / 10 / 17 / 51; Playground 2 / 1 / 4.
4. **Static shell:** fail. Blocked route JS leaves a loading skeleton and 0 usable rows on Learn; 0 rows and no editor on Practice.
5. **Hydrate on intent:** fail. No intent gate or static shell; eager boot. Learn interactive snapshot is a 105-node loading skeleton; lesson text ready at 167 ms (131-345), checkpoint editor at 391 ms (255-651). Practice interactive snapshot has 355 nodes, 0 rows and no editor; rows ready at 206 ms (183-212), problem + editor at 264 ms (238-280). Blocked route JS leaves only the shell on both routes.
6. **Split boot graph on intent:** fail. 652.6 KiB / 819.6 KiB minified static boot graphs vs 265 KiB Playground; entries 126.7 / 190.1 KiB.
7. **Purge and split CSS:** partial at audit time; Learn's deferred sheet is fixed in the follow-up below (it now loads only when Study tools opens or `?recall=1`). Blocking CSS remains 56.4 / 68.3 KiB Brotli.
8. **Flatten interactions:** pass locally. No severe stall; Practice typing 2.0 ms/key is the only interaction to profile later.
9. **Add cache layer:** partial at audit time; the local Practice API repeat path is fixed in the follow-up below. Hashed route assets hit cache; support files revalidate.
10. **Parallelize build and prove it:** missing for these routes. Perf budget and proof gate only cover `/app/` Playground.

### Checks and limits

- Playbook updated: `docs/performance-playbook.md`, `docs/performance-playbook.json`, `docs/performance-notes.md`. New records: `exp-practice-learn-audit`, `dead-learn-deferred-css-render`, `surprise-fast-fcp-skeleton`, `rule-route-baseline`, `rule-repeat-network`.
- Check after edits: `node --test tests/performance-playbook.test.js` (result in the task handoff).
- Local headless Edge 159.0.4402.55 only, 1440x900, Windows desktop. No real phone, hosted deployment or cross-browser run. The Playground comparison uses the recorded earlier 16 December static-shell run, not a same-session control. No route code changed in this pass.

## Learn and Practice audit follow-ups — 16 December 2026

These changes address findings 7 and 9 from the ten-step audit above; the audit tables stay as the baseline record.

### What changed

- **Learn Study tools load on open.** `renderLesson()` no longer starts the deferred Learn sheet. `app/core-foundation.js` wraps the placeholder hosts in `.core-study-tools`, and `app/learn.js` mounts the recall deck, learning loop and study board from a toggle listener when that disclosure opens. `?recall=1` opens the disclosure and mounts the recall deck. Failed CSS handles stay retryable. `loadDeferredLearnCss()` remains the one loader for `route-learn-deferred` CSS.
- **Practice API reads use the browser cache.** `server/api.js` lets `json()` set a cache policy. Normal `GET /api/leetcode/problems` responses send `private, max-age=300, stale-while-revalidate=600`; normal `GET /api/leetcode/problem` responses send `private, max-age=900, stale-while-revalidate=1800`. `refresh=1` and `live=1` still send `no-store`. The server already cached LeetCode data for 6 hours (list) and 7 days (problem). This affects the local Node server; the static host returns 404 for `/api/*` and Practice falls back to the bundled catalog as before.

### Measured result

Raw files: `.cache/perf/audit-learn-fixed-probe.json` (3 samples, cache off, fresh profile each, 1440×900, headless Edge 159.0.4402.55) and `.cache/perf/repeat-practice-fixed.json` (3 samples, local Fast 3G, service worker off). The audit baseline above used 5 samples.

| Measure | Before (audit) | After | Change |
| --- | ---: | ---: | ---: |
| Learn resources | 84 | 82 | -2 requests |
| Learn transfer incl. document | 427.3 KiB | 370.8 KiB | -56.5 KiB (13.2%) |
| Learn subresource bytes (probe) | 432,426 B | 374,689 B | -57,737 B |
| Learn DOM nodes | 4,225 | 1,660 | -60.7% |
| Learn deferred CSS on default load | 8,244 B br11 every load | 0 B | loaded on Study tools open |
| Learn Study tools open | boards already mounted | CSS + recall deck + loop + study board mount | page errors 0 |
| Practice repeat subresource transfer | 20.0 KiB | 2.1 KiB | -17.9 KiB (89.5%) |
| Practice repeat cache hits | 78 of 87 | 80 of 87 | both API reads cached |
| Practice repeat LCP (same session / restart) | 836 / 888 ms | 528 / 512 ms | directional, 5 -> 3 samples |
| Practice cold subresource transfer | 480.8 KiB / 88 requests | 480.8 KiB / 88 requests | unchanged |

The Learn probe removed the deferred stylesheet (8,244 B Brotli) and the recall-index route chunk (49,605 B in the audit build) from the default load; opening Study tools fetched the sheet and mounted all three boards, and `?recall=1` opened the disclosure and mounted the recall deck. The probe now runs in 82 resources with 1,660 DOM nodes instead of 4,225. Timings varied between runs and are not a speed claim. In the Practice repeat network list, `/api/leetcode/problems?...` and `/api/leetcode/problem?slug=two-sum` are gone; the 2.1 KiB left is document revalidation, support CSS/JS revalidation and inline data icons. Cold bytes and requests did not change.

### Checks on the final build

- Build: 28 route entries, 346 JS files (10,433 KiB), 33 CSS files (5,162 KiB). Final hashes: `route-index.7987C564FF.bundle.js`, `route-learn.024995F885.bundle.js`, `route-problems-v2.D395615BF9.bundle.js`.
- Unit suite: 1,456 tests, 1,452 pass, 4 skipped, 0 failed. The stale `tests/runtime-registry.test.js` and `tools/runtime-registry-check.mjs` now read `<select id="language">` from `app/index-deferred.tpl` as well as `app/index.html`; `node tools/runtime-registry-check.mjs` reports 11 offered, 0 errors. `tests/leetcode-cache.test.js` covers the new cache headers.
- `node tools/core-workflow.js http://127.0.0.1:8790 --core-only`: 177/177 passed.
- `node tools/layout-audit.js http://127.0.0.1:8790 --routes=learn,index,problems-v2`: 306/306 passed across 17 viewport sizes.
- `tests/learn-first-paint-browser.test.js`: passed at 1440×900 and 320×568.
- `node tools/perf-budget.mjs --run --samples 3`: 5 cold samples, build `route-index.7987C564FF.bundle.js`, 6/6 passed (73 ms load, 104 ms LCP, 0.6 MB heap, 7.8 KiB transfer, 0 resources, 0 ms long task).
- `npm run sites:check`: 37/37 Worker checks passed; the Worker check now expects `public, max-age=86400, stale-while-revalidate=604800` for UI history captures.
- Playbook updated: `docs/performance-playbook.md`, `docs/performance-playbook.json`, `docs/performance-notes.md`; records `exp-learn-study-tools-lazy` and `exp-practice-repeat-api-cache`, plus rule evidence and quick-reference entries. `node --test tests/performance-playbook.test.js`: 7/7 passed.
- Hosting: staged `sites/codefield/public/` (1,107 files) and deployed `sites/codefield/manifest.json` to existing Codefield site `9728b7a6-4a60-4497-bd8a-2f0f389fd8fb`, preview `https://codefield-y3obq4-preview.freebuff.site` first and production `https://codefield.freebuff.site` after; `sites/codefield/site.json` and the Worker origin point to `https://codefield.freebuff.site`, and the staged sitemap uses that origin. Staging now skips the git-ignored `app/vendor/runtimes/` local cache (it includes 32 MiB `ruby+stdlib.wasm` over the Sites 25 MiB per-file cap; hosted workers use their CDN fallback, as the old live site did) and fails if any staged file exceeds 25 MiB. The pre-update live snapshot (build `route-index.739667B50D.bundle.js`) is saved in the workspace at `snapshots/codefield-freebuff-site-2026-12-16` (repaired: 295 verified HTTP 200 responses, 294 unique files, 62 HTML / 160 JS / 46 CSS responses, 20,414,519 response bytes, 0 failures; 37 zero-byte bogus 404 entries from HTML `content=` text removed; see `SNAPSHOT.md`, including the note that `/app/program-board` was not in the 28-URL old sitemap and was not captured). Preview deploy `14f0a81d-4adf-4c04-a469-271a0a5d129c` and production deploy `4bf44c79-7e43-40ba-bd7d-27e587cb413e` succeeded; live smoke confirmed `/` and `/app` 308 to `/app/`, `/app/` 200 with the new bundle and canonical origin, index/Learn/Practice JS and CSS 200 (old bundle 404), `/app/program-board` 200, immutable bundle caching, `/healthz` ok, `/robots.txt` allow plus production sitemap, `/sitemap.xml` 200 with 29 URLs and `lastmod` 2026-12-16, and `/app/roadmap/` 200 with the DB06 update.

## Learn and Practice eager-import split — 16 December 2026

This pass removes modules that both routes parsed before first paint but only used after an action. The ten-step audit baseline and its follow-up records above stay unchanged; this section records the new wave.

### What changed

- **Shared active-editor registry.** `src/active-editor.js` now owns the focused-editor map and lookup. `app/app.js`, `app/core-commands.js`, `app/voice-core-bridge.js`, `app/ai.js` and `app/brain.js` import that small module; `src/editor.js` re-exports `activeEditor` for existing callers. Learn no longer pulls the editor engine through command and voice wiring.
- **Library drawer and catalogue load on intent.** `app/library-loader.js` wires the existing triggers, hover/focus warmup and `Ctrl+Shift+K`; it imports `app/library.js`, `app/js-methods.js` and `inference.js` only when the drawer opens or is warm. `app/type-for-param.js` is a small leaf shared by the catalogue and editor UI. The Library button still opens the same 100-item drawer and keyboard open/close still works.
- **Compact lesson metadata and filenames.** Practice reads `lessonMeta` from `app/lesson-map.js` for briefing and linked-lesson labels instead of eagerly importing `app/curriculum.js` and its 104.8 KiB index; Learn still imports both for its full lesson catalogue. `app/language-filenames.js` replaces the full Practice content catalogue for `solutionFilename`; unknown languages keep the previous fallback filename.
- **Learn actions load their panels.** Study tools (`learning-board`, `learning-loop`, `recall-deck`) load on open, checkpoint replay loads on the first run that has a replay, and `error-guidance.js` loads only after a failed lab run. `?recall=1` still opens Study tools.
- **Practice actions load their tools.** The solution-compare module (`solution-compare-data.js`) loads when Compare opens; the strict-review adapter loads only when strict review is enabled or persisted on. Changing lesson or closing Compare uses tokens and guards so a late import cannot write into a closed or replaced panel.
- **Strict review engine loads on first scan.** `app/friction-strip.js` imports `src/smart-errors.js` only on the first real scan/open. Before that, the strip keeps the trigger and copy behavior with local labels and constants. A failed import clears the pending promise so the next scan can retry.
- **Lazy-load error states and stale-result guards (audit follow-up).** `app/library-loader.js` keeps its click and keyboard listeners until `app/library.js` initializes, shares one import promise, removes a partial Library panel if initialization fails and shows a status with Retry. Compare attaches its close button and Escape handler before the module load, shows a loading message and Try again on failure, and ignores late imports after close or problem change. Practice strict review uses a render token, shows a Load again row on failure and keeps stale results out; checkpoint replay reports a load failure in its status region; failed-run guidance uses a run token so an older error card cannot append after a newer run.

### Boot graph

Measured with the same esbuild boot-target script against the working tree (the `ROUTE <name>` line; static files include the entry and its static imports):

| Route | Static files | Static JS | Entry JS |
| --- | --- | --- | --- |
| Learn before | 27 | 645.3 KiB | 384.7 KiB |
| Learn after | 19 | 413.2 KiB | 254.6 KiB |
| Change | -8 files | -232.1 KiB (-36.0%) | -130.1 KiB (-33.8%) |
| Practice before | 31 | 790.2 KiB | 452.1 KiB |
| Practice after | 28 | 609.9 KiB | 415.2 KiB |
| Change | -3 files | -180.3 KiB (-22.8%) | -36.9 KiB (-8.2%) |

The strict-review wave alone (same tool) moved Learn from 468.3 KiB / 21 files to 413.2 KiB / 19 files, and Practice from 640.0 KiB / 29 files to 609.9 KiB / 28 files. The audit-hardening follow-up added 1.3 KiB to Learn and 1.9 KiB to Practice while keeping the same boot file counts.

### Cold load

Local headless Edge 159, 1440x900, fresh profile per sample, HTTP cache and service worker disabled, 3 samples, document included (`tools/cold-load-benchmark.mjs`):

| Measure | Learn final | Practice final |
| --- | --- | --- |
| Transfer | 327.6 KiB | 462.9 KiB |
| Resources | 78 | 89 |
| Load (median) | 344 ms | 468 ms |
| LCP (median) | 384 ms | 688 ms |
| JS heap after GC | 2.14 MB | 2.77 MB |
| Longest long task (max) | 125 ms | 158 ms |
| DOM nodes | 1,632 | 1,485 |

Same-tool comparison against the first lazy wave: Learn transfer 345.8 → 327.6 KiB (-18.2 KiB, -5.3%) and resources 80 → 78; Practice transfer 472.8 → 462.9 KiB (-9.9 KiB, -2.1%) and resources 90 → 89. Load and LCP moved up on these runs while machine state varied (Learn 281 → 344 ms load, 328 → 384 ms LCP; Practice 342 → 468 ms load, 532 → 688 ms LCP), so this pass claims bytes and resource counts, not timing.

The earlier audit follow-up used different probes and a different build: Learn 370.8 KiB / 82 resources and Practice 480.8 KiB / 88 requests. Final cold bytes are lower on both routes (Learn -43.2 KiB, Practice -17.9 KiB); Practice shows one more resource because the split chunks add a request, so compare bytes and boot files rather than request count across probes.

### Lazy behavior check

The workspace headless probe (`lazy-wave-final2.json`) reported 0 page errors in each section:

- Learn: Library absent before the click, opens with 100 items ("Methods and lessons"), reopens with `Ctrl+Shift+K` and closes with `Escape`; Study boards stay absent on first load.
- Practice: Two Sum renders the briefing title, meta "Arrays and loops without fear · 15 min" and filename `solution.js`; Compare opens 2 cards and closes; Strict review opens a panel with 2 rows and closes.
- Learn replay: a checkpoint run mounts the replay with 5 traced steps and `.has-replay`.

The probe exercises the open/close happy paths. The new error and retry branches were checked with syntax/tests, not by forcing a dynamic import failure in the browser.

### Final build and checks (16 December, second wave, post-audit)

- Build: 28 route entries, 349 JS files (10,409 KiB), 33 CSS files (5,135 KiB). Hashes: `route-index.94BB4E7749.bundle.js`, `route-learn.4DD89FA574.bundle.js`, `route-problems-v2.757F630AE9.bundle.js`. CSS hashes include `route-learn.92D20BA472.css` and `route-problems-v2.25AC6B0C7E.css`.
- Unit suite: 1,457 tests, 1,453 pass, 4 skipped, 0 failed (`UNIT_EXIT=0`).
- `node tools/core-workflow.js http://127.0.0.1:8790 --core-only`: 177/177 passed on a clean rerun (an earlier run hit the slow-catalog timing checks at 175/177).
- `node tools/layout-audit.js http://127.0.0.1:8790 --routes=learn,problems-v2`: 306/306 passed.
- Targeted tests: 48/48 pass (briefings, library, solution-compare, strict-language, smart-errors, performance-playbook); `tests/learn-first-paint-browser.test.js` passes on an isolated rerun.
- `node tools/perf-budget.mjs`: 6/6 pass on build `route-index.94BB4E7749.bundle.js` (5 cold samples: 73 ms load, 108 ms LCP, 0.6 MB heap, 7.7 KiB transfer, 0 resources, 0 ms longest long task).
- `node --test tests/performance-playbook.test.js`: 7/7 pass.
- `npm run sites:stage` / `npm run sites:check`: staged 1,114 public files (34.4 MiB, local runtime cache excluded); 37/37 Worker checks passed.
- Limits: local headless Edge 159 only; Learn and Practice cold runs use 3 samples (the Playground budget uses 5); the machine was busy so route timings are directional; lazy error/retry branches were not exercised with a forced network failure in the browser; hosted deploy performance for this wave was not measured.

## PF02 trim critical assets — 17 December 2026

Card **PF02 · Trim critical assets.** Defer unused languages and rare inspectors, record the transfer diff, and keep the first action. Full record: [`docs/critical-assets.md`](critical-assets.md). Builds: before `route-index.B47AB9CBB2.bundle.js`, after `route-index.80D69E7745.bundle.js`. Method: `node tools/boot-graph.mjs`, `node tools/cold-load-benchmark.mjs --samples 5` (service worker off, 1440×900, headless Edge 159, local server), `npm run perf:budget`.

| Moved off the Playground boot path | Minified | Change |
| --- | ---: | --- |
| `src/languages/ruby.js` | 2.8 KiB | Dynamic import on first Ruby/Crystal use; inference hook split into `src/languages/ruby-inference.js` |
| `src/languages/go-elixir.js` | 0.8 KiB | Dynamic import on first Go/Elixir use |
| `src/languages/cpp.js` | 0.7 KiB | Dynamic import on first C, C++, C# or Java use |
| `src/languages/python.js` | 0.6 KiB | Dynamic import on first Python use |
| `src/languages/rust.js` | 0.5 KiB | Dynamic import on first Rust use |
| `app/backup.js` | 3.7 KiB | Dynamic import in the backup export and import handlers |
| `app/playground-cheer.js` | 1.7 KiB | Dynamic import on the first successful run |

| Measure | Before | After | Diff |
| --- | ---: | ---: | ---: |
| Boot graph | 34 files, 274.5 KiB | 34 files, 265.6 KiB | −8.9 KiB (−3.2%) |
| Entry bundle | 109.6 KiB | 104.5 KiB | −5.1 KiB (−4.6%) |
| Dynamic chunks | 70, 391.7 KiB | 77, 398.7 KiB | +7 chunks, +7.0 KiB moved |
| Cold-load transfer | 7,944 B, 0 subresources | 7,952 B, 0 subresources | +8 B |
| Cold-load median | 74 ms load, 104 ms LCP, 0.56 MB heap | 73 ms load, 104 ms LCP, 0.56 MB heap | timing within noise |

`node --test tests/lazy-tokenizers.test.js` plus `ruby`, `ruby-lazy`, `editor-tools`, `editor-paint`, `backup`, `portable-helpers`: 54/54 pass. `node tools/asset-trim-check.mjs`: 33/33 browser checks pass (`.cache/perf/asset-trim.json`). `npm run perf:budget`: 6/6 pass on build `route-index.80D69E7745.bundle.js` (load 77 ms, LCP 128 ms, heap 0.6 MB, transfer 7.8 KiB, 0 resources, 0 ms longest long task). The cold load stops at the static shell, so the deferred chunks load only after hydration or first use; Ruby is the default language and fetches its tokenizer right after hydration. Limits: local headless Edge only, 5 samples, timing changes are directional; `app/practice.js`, `app/studio.js` and `app/languages.js` still import tokenizers directly and are outside this boot graph.

## PF06 typing frame spike — 19 December 2026

After a typing pause the editor took a ~100 ms frame in `tools/typing-benchmark.mjs`
(frame max 99.9 ms, frame median 16.7 ms, sync median 0.60 ms on
`route-index.5344847999.bundle.js`). Two costs were found:

1. `src/editor.js`: the 120 ms idle timer un-hid the highlight overlay and
   re-painted all 90 rows (`paintHighlight` in `setPlainTyping(false)`), then
   copied scroll positions on the next animation frame.
2. `app/value-flow.js`: the value-flow animation frame read
   `flow.scrollHeight` in the same frame after writing the flow DOM. The flow
   lives in a second document, so that read forced a full style recalc. Probe
   (`opt-inner.mjs`): `scrollHeight` read 24–28 ms, the rest of the call under
   1 ms; with the getter and the scroll write no-op the frame cost fell under
   the 4 ms threshold. Hiding the chart with `display:none` halved it (14.7 ms).

### Changes

- `src/editor.js` `noteTyping`: only the first keystroke (before the overlay is
  painted once) hides the overlay. After a pause the editor types on the plain
  textarea over an already-painted overlay and restores without re-painting or
  toggling the class.
- `app/value-flow.js`: the scroll write (`flow.scrollTop = flow.scrollHeight`)
  now runs in the next animation frame after a pass that changed the DOM. The
  flow content is the same; only the timing of the scroll changes. Also, a pass
  over unchanged source on the same caret line returns before `stages()`.

### Measure

`node tools/typing-benchmark.mjs --base=http://127.0.0.1:8765 --rounds=3`,
same 90-line Ruby draft:

| Measure | Before | After |
| --- | ---: | ---: |
| Sync median | 0.60 ms | 0.60 ms |
| Frame median | 16.70 ms | 16.70 ms |
| Frame max per run | 99.9 ms | 99.9 / 100.0 / 83.4 ms |
| Probe: slowest flow rAF (after a 5-key burst) | 27–37 ms | no frame over 4 ms |

The harness frame max did not drop. After the change, three 3-round runs
showed 99.9, 100.0 and 83.4 ms; two later 1-round runs showed 100.0 ms each.
The flow callback no longer causes a slow frame, so the remaining spike is
a different cost in the typing session. Flow scroll: probe checks `flow.scrollTop` 389 of 648
(`clientHeight` 259) after the next animation frame, same as before.

### Checks

- `node tools/build-routes.js`: 28 route entries, 395 JS files (11,092 KiB),
  33 CSS files (5,267 KiB); new index bundle and flow chunk, stale files removed.
- `node --test tests/editor-paint.test.js tests/editor-tools.test.js
  tests/performance-playbook.test.js`: 32/32 pass.
- `node --test tests/live-values.test.js tests/method-preview.test.js
  tests/value-lens.test.js`: 26/26 pass.
- `node tools/perf-module-check.mjs`: ran, no failures printed.
- `node tools/layout-audit.js http://127.0.0.1:8765 --routes=playground`: 330 passed, 0 failed.
- `node tools/core-audit.js http://127.0.0.1:8765`: exit 0, no console or request errors, Ruby and Python run.

Not verified: visual check of the editor while typing (syntax colours after a
pause, caret overlay alignment, flow scroll on screen), full `npm test`, and
the other ~100 ms frame source in the typing benchmark.

## PF07 idle hydration — 24 December 2026

The Playground static shell painted fast but a quiet reader waited for the
3,500 ms fallback before the route bundle ran. `tools/startup-benchmark.mjs`
(5 cold + 5 warm samples) measured a usable editor at 3,788 ms cold (p50) and
3,603 ms warm. A first click hydrated sooner, but reading the page or waiting
for it left the editor and Run button inactive for almost four seconds.

The boot loader in `tools/build-routes.js` now starts hydration on the first
idle frame after the load event (`requestIdleCallback` with a 1,200 ms timeout,
and a 250 ms timer where that API is missing). First trusted intent still
hydrates immediately, and the static shell, intent replay and late stylesheet
wait are unchanged.

| Measure (5 samples unless noted) | Before | After | Diff |
| --- | ---: | ---: | ---: |
| Usable editor, cold p50 | 3,788 ms | 237 ms | −3,551 ms |
| Usable editor, warm p50 | 3,603 ms | 91 ms | −3,512 ms |
| Cold load event p50 | 39 ms | 36 ms | −3 ms |
| Warm load event p50 | 12 ms | 12 ms | 0 ms |
| Cold longest long task | 129 ms | 79 ms | −50 ms |
| Cold-transfer total once hydrated | 207,446 B | 207,522 B | +76 B |
| Cold LCP (static first paint, 5 samples) | 104 ms | 120 ms | +16 ms |
| Cold load event (5 samples) | 69 ms | 38 ms | −31 ms |

The full cold transfer is unchanged at about 207.5 KB because the app still
loads the same files. The difference is when they load: before, the editor was
usable only after the 3.5 s wait; now the route bundle and its 40 subresources
start on the first idle frame and finish well before 300 ms. With idle
hydration running, `tools/cold-load-benchmark.mjs` sees 41 resources, 216 KiB
transfer, 1.6 MB heap and 131 ms longest long task. The cold-load budget still
guards the static first paint: its probe replaces `requestIdleCallback` with a
no-op so it stops at the static shell, and `npm run perf:budget` keeps the
first-paint limits unchanged (load, LCP, 0.6 MB heap, 8.7 KiB, 0 resources,
0 ms long task).

Tests: `node --test tests/first-intent.test.js tests/route-build.test.js` passes
9/9; the new assertions reject a return to the 3.5 s wait. `npm run build`
updates `app/index.html` with the new loader; `npm run perf:budget` passes 6/6.

## PF08 deferred chrome modules — 24 December 2026

The Playground entry loaded the method dock, method record/reading and run
stage adapter statically even though `mountPlaygroundChrome` runs after the
first frame. `app/app.js` now starts dynamic imports for those modules in
parallel and mounts the stage and dock at the first idle callback (900 ms
timeout, 120 ms fallback timer) so they do not compete with runtime startup.
If the imports fail, the optional stage/dock calls stay no-ops.

| Measure | Before | After | Diff |
| --- | ---: | ---: | ---: |
| Boot graph (minified, `tools/boot-graph.mjs`) | 43 files / 351.8 KiB | 40 files / 319.8 KiB | −3 files / −32.0 KiB |
| Entry bundle (minified) | 128.2 KiB | 121.5 KiB | −6.7 KiB |
| `route-index` raw / gzip | 225,389 / 71,642 B | 203,185 / 64,687 B | −22,204 / −6,955 B |
| Cold usable editor p50 (same-condition A/B) | 294 ms | 270 ms | −24 ms |
| Warm usable editor p50 | 93 ms | 95 ms | +2 ms (noise) |
| Cold load event p50 | 39 ms | 39 ms | 0 ms |
| Cold longest long task total | 135 ms | 89 ms | −46 ms |
| Cold transfer after chrome mounts | 207,522 B | 212,159 B | +4,637 B |
| Static shell load / LCP / heap (5 samples) | 40 ms / 56 ms / 0.56 MB | same | unchanged |

The cold usable-editor baseline shifted on this machine during the day, so the
before row is the old source rebuilt and measured back-to-back with the new
source, not the earlier 237 ms sample. The transfer total grows by 4.6 KB
because the split modules arrive as three extra chunk requests after idle; the
bytes parsed before the editor is usable and the long task total both fall.

Checks: `node tools/boot-graph.mjs`; `node tools/startup-benchmark.mjs --cold 5
--warm 5`; `node tools/cold-load-benchmark.mjs --samples 5`; new test in
`tests/workspace-frame.test.js` rejects the static imports and requires the idle
mount; `npm run test:unit` passes 2,177 tests (2,173 pass, 4 skipped, 0 fail).

## PF09 instant live preview — 24 December 2026

`tools/live-preview-benchmark.mjs` reported p95 15.5–16.0 ms for a 200-line
JavaScript or Python edit, while `previewProgram` itself measured 0.23–0.24 ms
per preview. The gap was the default `setTimeout(callback, 0)` scheduler: on
Windows it waits for the next timer tick (~15 ms), one frame later than the
preview needs. The engine also interpreted every scheduled source immediately,
even when a newer schedule cancelled it before the timer ran.

`createLivePreviewEngine` now stores the source snapshot without interpreting
it, checks the revision first, and interprets only when the newest schedule is
applied. With zero debounce the default scheduler queues a microtask (a timer
is kept for positive debounce), and `cancel` handles both forms. The tokenizer
also scans numbers and identifiers directly instead of matching regexes on a
slice from every token.

Three back-to-back runs of `node tools/live-preview-benchmark.mjs`:

| Measure | Before | After |
| --- | ---: | ---: |
| JavaScript p95 | 15.50–15.69 ms | 0.35–0.44 ms |
| JavaScript max | 15.76–15.91 ms | 0.70–0.85 ms |
| Python p95 | 15.65–15.96 ms | 0.26–0.48 ms |
| Python max | 15.82–16.33 ms | 0.33–0.84 ms |

Final run: JS p95 0.471 ms / max 0.705 ms; Python p95 0.251 ms / max 0.332 ms;
20/20 bursts applied, 0 stale applies, `ok: true`. That is about 40x lower
p95 for the same 200-line programs.

Tests: `tests/live-preview.test.js` adds a same-turn microtask check, a check
that cancelled schedules are interpreted zero times, and decimal/`$` tokenizer
coverage. Targeted `node --test tests/live-preview.test.js
tests/live-values.test.js tests/method-preview.test.js` passes 36/36;
`node --test tests/live-preview.test.js tests/performance-playbook.test.js
tests/route-build.test.js` passes 23/23. `npm run build` refreshes the index
bundle. `npm run test:unit` passes 2,180 tests (2,176 pass, 4 skipped,
0 fail; 383.9 s); `npm run check:core` passes 177/177.
