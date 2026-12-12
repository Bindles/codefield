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
