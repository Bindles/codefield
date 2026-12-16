# Codefield performance playbook

A reusable record of the December 2026 speed campaign. It keeps the numbers, the rules that worked, the dead ends, and a checklist for the next app.

- Human guide: this file.
- Machine companion: [`docs/performance-playbook.json`](performance-playbook.json). Same facts and rules, with stable IDs, verdicts, evidence and checklists. Its contract is [`docs/performance-playbook.schema.json`](performance-playbook.schema.json), checked by `tests/performance-playbook.test.js`.
- Raw history and per-pass detail: [`docs/performance-notes.md`](performance-notes.md).
- Budget gate: [`docs/perf-budget.json`](perf-budget.json).

### Words used here

- **Transfer** means encoded bytes sent to the browser. The final figure includes the HTML document; the 15 Dec baseline figure counted subresources only. A **subresource** is a request other than the HTML document: script, style, image or font.
- **LCP** is Largest Contentful Paint. **CLS** is Cumulative Layout Shift.
- **First paint** is the static shell before hydration. **Hydration** is attaching the full app behavior and DOM to that shell.
- **Critical CSS** is the small inline stylesheet that styles the first screen. The **boot graph** is the JavaScript statically reachable from a route entry at startup.
- **rAF** means `requestAnimationFrame`, the browser frame callback. **Brotli** is a compression format; **q11** is its highest quality setting. **zstd** is another compression format used by the edge.
- **ETag** is a cache validator. **Immutable** cache means a content-hashed file never changes, so it can be cached for a year.
- **Service worker** is a background browser script that can cache assets. The **edge** is the hosting network, here Cloudflare.

All numbers are local headless Edge or Chrome results on one Windows machine, unless the section names the deployed site. Most passes had no real-phone, hosted or cross-browser run. Treat bytes, requests and resource counts as the stable record. Treat times as directional unless a pass says it ran an interleaved A/B or a range that does not overlap.

## The short version

1. The biggest win came from showing a **static, usable shell before loading the app**. On the Playground, five-sample cold first paint went from **437 ms to 63 ms** load, **400.7 KiB of subresources to a 7.8 KiB document**, **58 requests to 0 subresources**, and **2.9 MB to 0.56 MB** heap.
2. The next biggest win came from profiling the **editor typing path** and removing repeated scans and DOM rebuilds. Typing cost fell **6.2×** in the first pass and **28.5×** in the synchronous path in the second pass.
3. A **font diet** was the biggest surprise. Cutting font families, weights and sizes cut cold first layout from about **143–153 ms to 41–49 ms** and load from **173 ms to 70 ms** without changing the look.
4. The **cache stack** made repeat visits and server first-byte work much cheaper: deployed repeat load went from **3,621 ms cold to 433 ms same-session or 456 ms after restart**, with subresource transfer at **0.9 KiB**; precompressed Ruby WASM served in **18 ms instead of 4.2 s**.
5. The honest ceiling matters. A 4× lighter boot and 10× faster load were **not** reachable with safe splits. The interactive shell alone is about 133 KiB, close to the 4× target before any data. Reaching 4×/10× needs a product change, not another lazy import.

## Scoreboard: Playground cold first paint

The baseline is the 15 December pass 3 build. The final number is the 16 December static shell build `route-index.CBDCCC5518.bundle.js`. Both use five cold samples at 1440×900, fresh browser profile, HTTP cache off, service worker off, local server. The baseline transfer uses the older resource-only counter; the final transfer includes the HTML document. Adding the baseline document moves it by only a few KiB. Follow-up rechecks moved timing while bytes and requests stayed near the shell floor: build `route-index.7987C564FF.bundle.js` measured 73 ms load, 104 ms LCP, 0.6 MB heap, 7.8 KiB transfer, 0 subresources and 0 ms long task; build `route-index.0F323DAA72.bundle.js` measured 74 ms load, 116 ms LCP, 0.6 MB heap, 7.8 KiB transfer, 0 subresources and 51 ms longest long task (one sample); and the final post-audit build `route-index.94BB4E7749.bundle.js` measured 73 ms load, 108 ms LCP, 0.6 MB heap, 7.7 KiB transfer, 0 subresources and 0 ms longest long task. All were 6/6 budget passes with five cold samples.

| Measure | 15 Dec baseline | 16 Dec final | Change | Limit |
| --- | ---: | ---: | ---: | ---: |
| Load (median) | 437 ms | 63 ms | 6.9× faster | 130 ms |
| LCP (median) | 264 ms | 96 ms | 2.8× faster | 170 ms |
| JS heap after GC | 2.9 MB | 0.56 MB | 5.2× lighter | 1 MB |
| Transfer | 400.7 KiB (resources) | 7.8 KiB (document) | about 51× lighter* | 12 KiB |
| Subresources / requests | 58 | 0 | 58 fewer | 4 |
| Longest long task | 135 ms | 0 ms | none observed | 80 ms |

\*Baseline transfer uses the older resource-only counter; adding its document adds only a few KiB. The final 7.8 KiB figure is the document only, with 0 subresources. The ratio stays about 50× either way.

The path between those two points:

| Step | Load | LCP | Transfer | Subresources |
| --- | ---: | ---: | ---: | ---: |
| 15 Dec pass 3 baseline | 437 ms | 264 ms | 400.7 KiB | 58 |
| Static shell + critical CSS + intent hydration | 73 ms | 92 ms | 14.3 KiB | 4 |
| Static shell polish (inline icon, mirror cockpit) | 173 ms* | 212 ms* | 11.7 KiB | 0 |
| Font diet + deferred template in bundle | 70 ms | 100 ms | 9.3 KiB | 0 |
| Deferred hidden HTML + late route CSS | 63 ms | 96 ms | 7.8 KiB | 0 |

\*The 173/212 ms run was on a busier machine than the 73/92 ms run. Do not read that step as a slowdown. The stable facts are 4 → 0 subresources, 11.7 KiB transfer, and the budget staying green. The 15 Dec baseline transfer is resource-only; later rows include the document and subresources.

### First paint is not the settled app

The 63 ms / 7.8 KiB row measures the page **before any user intent**. On the first trusted pointer, key, touch, focus, wheel or pointer-move event (or a `load + 3500 ms` fallback), the app hydrates.

- Final hydrated cold probe at 1440×900: **24 resources, 142.8 KiB** total (was 26 resources / 169 KiB before the last CSS/HTML trim), hydration about **184 ms**, desktop CLS about **0.021**.
- An earlier forced-hydration probe measured **70 ms load, 388 ms LCP, 1.14 MB heap, 156.5 KiB transfer, 27 resources, 105–132 ms long task**. That is about 2.5× lighter heap and transfer and 2.15× fewer requests than the old cold start, but LCP was slower than the old cold start.
- Phone and tablet CLS during hydration measured about **0.32 at 390 px** and **0.51 at 760 px**. The Layout Instability API counts DOM swaps inside the View Transition; screenshots showed no visible flash because phone swaps use a 1 ms cross-fade. Do not report desktop CLS as if it covered phones.

If a future claim says "the app is 5× lighter", state which state it measures: static first paint or settled app.

## The seven-rule speed ladder

Use these rules in order. Earlier rules remove work; later rules make the remaining work cheaper.

| Rule | Question | Codefield proof | First move |
| --- | --- | --- | --- |
| **P0. Measure the real path** | What work happens before the user gets value? | CPU profiles showed 90–92% idle; fonts dominated cold layout; 2,000 leaked browsers distorted early samples. | Clean processes, fresh profile, disable cache and service worker, trace both load and layout. |
| **P1. Skip work before it is needed** | Can this code, style, markup or timer wait? | Static shell + hydration took first paint from 437 ms to 63 ms; hidden tab timers stopped; idle scene paints fell 63%. | Draw the first-screen request and task list. Remove everything not needed for it. |
| **P2. Shrink what must stay** | How heavy is the first paint itself? | One UI font family, weight 400 and four sizes cut layout from about 148 ms to 42 ms. PurgeCSS cut route CSS 28.8%. WebP cut 7.9 MiB of captures to 0.55 MiB. | Inline small critical CSS, strip fonts and weights, purge/split CSS, compress images. |
| **P3. Split on user intent** | What can load on the first action that needs it? | Playground boot graph fell 1.02 MB → 428 KiB → 265 KiB; lazy Files, editor actions, method modal, nav shell and route CSS. | Dynamic import on intent with a fallback timer, honest loading states and retry. |
| **P4. Flatten hot loops** | Where does an interaction repeat work? | Editor typing fell 6.2× then 28.5× in sync time; Ruby caret render 21–22×; one grid transition caused 20 of 44 Practice layouts. | Profile the interaction; replace scans and DOM rebuilds with indexes, caches and one rAF commit. |
| **P5. Cache at every layer** | Why pay again for bytes already built? | Repeat load 3,621 → 433 ms; 56/60 responses from cache; Ruby WASM 4.2 s → 18 ms; 21/21 boot chunks from worker cache. | Content hashes + immutable headers, precompressed sidecars, bounded cache-first worker, ETag/304. |
| **P6. Keep the seams safe** | Does the fast path still work for real people? | Hydration preserves typed text and focus; first static tap replays Run; resize during hydration picks the right sheet; lazy failures retry. | Test first tap, type-before-hydrate, media change, blocked CSS, failed import and slow network. |

### How each rule changes your defaults

- **P0 default:** no optimization claim without a before number, an after number and the range. One sample is a lead, not a result.
- **P0 route default:** baseline cold first paint, blocked-JS shell, ready state and repeat visits for every direct route; give each route its own budget limit.
- **P1 default:** the first paint should be static HTML and CSS that looks like the app. JavaScript hydrates it on intent. A loading overlay that hides the screen is not a first paint.
- **P2 default:** one UI font family, one code family, one body weight, a small type scale. A "bold" label can use a text shadow instead of loading a second weight. Purge CSS per route, then split late CSS from first-paint CSS.
- **P3 default:** defer optional panels, modal contents, editor find/actions, AI, accounts and long lists. Never defer content the first screen already shows.
- **P4 default:** typing, scrolling and resizing should do O(changed work). Reuse nodes, patch changed lines, cache metrics until resize/theme change, coalesce preview updates to one frame, and memoize inference with explicit invalidation.
- **P5 default:** hashed assets are immutable for a year. Precompute Brotli sidecars at build time. Warm boot chunks in the service worker once and cap the cache. Hash and index caches must be provably safe when an edit above the caret changes meaning.
- **P5 repeat default:** list every repeat network URL, not only the cache-hit count. Remove `no-store` API data and unhashed `no-cache` support assets from the repeat path, or cache them with explicit invalidation.
- **P6 default:** a lazy feature needs a loading state, a failure state, a retry and a cleanup path. A stylesheet activated after hydration must not change cascade layer order.

## Ranked wins and reuse value

| Tier | Win | Measured result | Use again? |
| --- | --- | --- | --- |
| **Pinnacle** | Static shell + critical CSS + intent hydration + deferred template | 437 → 63 ms load, 264 → 96 ms LCP, 400.7 → 7.8 KiB, 58 → 0 subresources, 2.9 → 0.56 MB heap | Yes, first for any interactive app with a heavy workspace. |
| **Pinnacle** | Editor hot-path rewrite | 144-key mean 6.2 → 1.0 ms/key; 90-line median 28.4 → 5.2 ms/key; later 64-key sync median 14.25 → 0.50 ms (28.5×) | Yes, for any editor, grid, canvas or live preview. |
| **Pinnacle** | Font and critical-CSS diet | Cold layout about 148 → 42 ms; load 173 → 70 ms; 0.56 MB heap stays flat | Yes, early. It is cheap and often overlooked. |
| **High** | Boot graph split on intent | 1.02 MB → 428 KiB → 265 KiB minified static boot graph; budget load/LCP/heap/transfer all improved, long task noisy | Yes, after measuring the critical shell floor. |
| **High** | Hash + immutable cache + precompressed sidecars + SW cache-first | Repeat 3,621 → 433 ms; 548.7 → 0.9 KiB subresources; Ruby WASM 4.2 s → 18 ms; Learn CSS first request 35.9 → 1.3–2.4 ms | Yes, for every deploy. Separate cold first visit from repeat visit. |
| **High** | Route CSS purge, split and late CSS | PurgeCSS 5,951.5 → 4,237.3 KiB (−28.8%); core CSS 374 → 309 KiB; blocking index CSS 283 KB → 252 KB; late CSS is not fetched until needed | Yes, with one caveat: splitting adds about 4.1 KB Brotli when all sheets eventually load. |
| **High** | Remove boot overlays and lazy-load route sections | Learn LCP 684 → 518 ms; Problems LCP 836 → 640 ms; Trails load 628 → 525 ms and heap 5.64 → 3.31 MB; Paths load 700 → 421 ms and LCP 728 → 450 ms | Yes. The first screen should never wait behind a fake loading curtain. |
| **Medium–high** | Image and runtime asset size | UI captures 7.9 → 0.55 MiB (−93%); Python WASM 9.6 → 2.5 MiB; Ruby WASM 31.0 → 7.6 MiB | Yes, per asset type. Cache stable runtime files carefully with ETag. |
| **Medium** | Remove layout animations and idle paint work | Practice layouts 44 → 24 (−45%); idle execution scene paints 60 → 22 per second (−63%) | Yes. Look for transitions on grid/width/height and animation loops with nothing to animate. |
| **Medium** | Lazy palette, lazy language workers, service worker after paint | Palette 37,803 B and 1 request removed on 15 pages (Playground resources 64 → 60); no language worker before intent; heap 3.47 → 3.29–3.34 MB | Yes, for cold readers and startup work. |
| **Supporting** | Standalone index pass, deferred chrome and parallel build | Requests 78 → 59 (−24%); transfer 437.5 → 412.3 KiB; build median 3.45 → 3.34 s with route graph under CSS (net −110 ms; byte-identical output). Entry grew 116.4 → 169.8 KiB, so measure the trade. | Yes, for build speed and route isolation. |
| **Supporting** | Search/sort caches, files path map, shared error-line module, fewer DOM rebuilds | Smaller repeated work; keeps hot paths from re-scanning or re-creating nodes | Yes, as follow-up after the big critical-path cuts. |

## Which were most impactful, and which would I use again?

1. **Static shell + progressive hydration.** It is the single largest measured jump in the campaign and it keeps the product usable before hydration. I would use it again on any app with a heavy framework or editor. The rule is: first paint must be real static HTML/CSS, not a blank page or a spinner.
2. **Profile-driven hot-path rewrite.** The editor work proves that a small synchronous path can dominate perceived speed. I would again measure per-key self time and frame time separately, then rewrite the repeated work: linear scan, changed-line patch, cached layout metrics, indexed lookup and memoization with invalidation.
3. **Font diet.** I would now check typography before touching another JavaScript chunk. One UI family, one code family, one weight and a short size scale is enough for many app shells.
4. **Intent-based lazy loading.** I would use it again, but only after the static shell exists. Splitting a boot graph while still loading the full app before paint moves bytes without fixing first paint.
5. **The cache stack.** I would use content hashes, immutable headers, build-time Brotli sidecars and a bounded cache-first service worker on every static app. Also keep HTML revalidating so a deploy is visible.
6. **CSS and asset hygiene.** PurgeCSS, per-route and late CSS, WebP for captures, and compressed runtime WASM are low-risk wins that compound with caching. Also defer optional palettes and language workers, register the service worker after paint, and run the route graph and PurgeCSS passes in parallel at build time.

## Which surprised me?

- **Fonts were a first-layout tax that byte counts hid.** With the browser cache cleared, font setup dominated cold layout. Simplifying the font graph cut layout from about 143–153 ms to 41–49 ms and load from 173 ms to 70 ms. Transfer was almost unchanged. Always test under a cold cache and inspect layout/font traces, not only network bytes.
- **A real editor can paint with zero subresources.** Inlining the favicon, delaying the manifest and studio layout, and deferring the template gave a usable static Playground that transfers only the HTML document (7.8 KiB including compression) and requests no subresources before intent.
- **The CPU was mostly idle even before the final jump.** Profiles on Playground, Practice and Learn spent 90.5–92.2% idle; the boot trace was about 0.12 s layout, 0.06 s style and 0.03 s script. The remaining cost was layout, paint and first-load structure, not one hot JavaScript function.
- **One CSS transition caused almost half the layouts.** A `transition: grid-template-columns .26s` on the Practice rail caused 20 of 44 layout events while opening a problem. Removing it cut layout count 45%. Layout time only moved directionally, because the same work was compressed into fewer frames.
- **A hidden scene was painting 60 fps with no motion.** Capping idle scene paints to 30 fps cut measured paints from 60 to 22 per second. Animation loops need a reason to run.
- **Deferred code still showed up in transfer.** In the 14 December full-app pass, PWA and route chunks moved after load but transfer stayed flat at 408.1 → 408.2 KiB in the five-sample settle window. "Lazy" only helps the window you measure if the work actually leaves that window.
- **The sync typing gain was much larger than the frame gain.** The second editor pass cut synchronous per-key work 28.5× while the median frame stayed near 16 ms (display cadence). Frame spikes of 103–114 ms still appeared in 4 of 5 runs. Input blocking and paint cost are separate metrics.
- **Hydration, not download, is the next big cost.** A hydration trace showed about 226 ms in style recalculation across 24 passes and about 163 ms in layout across 13 passes. Warm prefetch did not help hydration for the same reason.
- **A benchmark can lie because of leaked browsers.** About 2,000 old headless Edge processes made early runs slow and noisy. After cleanup, the unchanged build measured 287 ms load instead of 569 ms. Cleanup is part of the measurement.
- **Caching by prefix hash worked.** The Ruby tokenizer used an assignment index plus a persistent method-colour cache keyed by a rolling hash of the exact prefix. Editing above a dot changed the hash and invalidated the colour; typing below reused it. Outputs matched the old tokenizer on 19 targeted fixtures and 300 generated sources.
- **FCP can look fast while the page is still a shell.** Learn FCP 148 ms and Practice FCP 104 ms came before usable content: Learn's interactive snapshot was a 105-node “Loading lesson…” skeleton with lesson text ready at 167 ms; Practice's interactive snapshot had 355 nodes, 0 rows and no editor, with rows ready at 206 ms and problem + editor at 264 ms. Blocked route JS left Learn with 1 visible control and Practice with 30 visible controls, 0 rows and no editor.
- **A repeat cache hit ratio can hide no-store API traffic.** Practice reported 78 of 87 cache hits yet still transferred 20 KiB on repeat, because `/api/leetcode/problems` and `/api/leetcode/problem` send 18.0 KiB of `no-store` data every visit. Learn kept only 1.7 KiB.

## Which did not yield the expected result?

| Attempt | What happened | Why it happened | Lesson |
| --- | --- | --- | --- |
| `content-visibility: auto` on below-fold panels | Playground paint and layout were flat; removed the rules (501 B core CSS, 342 B Learn CSS) | Targets were on screen, 0×0, or hidden; none were eligible to skip paint | Check eligibility before adding containment; measure paint and layout. |
| Delay body-wide watcher until load | Load 287 → 324 ms, LCP 396 → 460 ms; reverted | The watcher work still ran, just later, and landed on a worse part of load | Moving work later does not remove it. Replace the mechanism instead (named mount hooks). |
| Lazy method list | Heap 3.27 → 2.88 MB, but 3 code-map layout checks failed; reverted | Removing the first-binding pass broke the code map layout contract | A memory win that breaks layout is not a win. |
| Remove board CSS from Playground bundle | 3 code-map layout checks failed; reverted | The shared sheet was not optional for that layout | Route CSS boundaries need layout coverage. |
| Static live-preview markup | No clean gain; reverted | The saved work was too small compared with the complexity | Revert neutral experiments; keep the diff small. |
| Purge 61 dead CSS rules from shared sources | 4,788 raw bytes became only 74 minified bytes; reverted | The core shell already shipped the same rules, so the route sheet could not shrink them | Measure minified/purged output, not source bytes. |
| Lazy reference manual module | Rejected | `boot()` opens the field guide by default, so the manual was first-paint content | Do not lazy-load what the first screen shows. |
| Load optional panel immediately instead of on idle | Panel 68 ms sooner and load 10 ms sooner, but first pointerdown handling went 6.4 → 14.6 ms | Extra work competed with the first click | Measure the interaction the user does first, not only load. Idle start stayed. |
| Remove the 1.8 s no-idle fallback | Fixed wait 0 ms: load +2.1 ms (inside noise), first optional panel −1,575 ms | The fallback was never a load win; it was a visible-panel win | Keep a zero-wait fallback for old browsers for the visible gain, not a load claim. |
| Route-index CSS split | Transfer −6.2 KiB (394.1 → 387.9 KiB), but load did not improve | The blocking sheet is still 252 KB raw; the deferred sheet is not fetched cold | Claim the byte cut, not a load-time win. |
| Late route CSS split | Adds about 4.1 KB Brotli when the late sheet is fetched (66.9 KB combined vs 62.7 KB single) | Splitting loses shared compression | Accept a small eventual-size cost when cold first paint and hydration get lighter; document it. |
| Serve Brotli q9 locally on the hosted edge | No wall-time gain on the deployed path; Cloudflare answered with zstd, and edge brotli behaved like q4 | The local server encoder is not in the deployed path | Measure the real edge. To get q9 bytes there, deploy precompressed q9 assets. |
| 4× lighter boot and 10× faster load | Not reached. Honest split result: boot 22.7% lighter, transfer 4.6% less, load 1.2× faster on the final sample, long task 1.5× shorter | Arithmetic floor: app + editor + workspace editor = 133.3 KiB before data vs 138.4 KiB 4× boot target; blocking CSS alone 101.2 KiB vs 82.4 KiB 4× transfer target; 10× load would be about 39.7 ms | Compute the floor before promising a multiplier. Reaching 4×/10× needs a smaller shell or a later editor, which changes first paint. |
| Remove the 1.8 s optional-panel timer and expect a load win | Panels appeared about 125–315 ms after navigation instead of 1.8 s; load did not move | The timer hid panel latency, not load work | Keep the removal for visible panel speed; do not claim a load win. |
| Warm prefetch to speed hydration | No hydration gain | Repeated style and layout work dominated, not download | Profile hydration phases before adding prefetch. |
| Learn deferred CSS split (audit follow-up) | Deferred Learn CSS (8.1 KiB Brotli) loaded in every Learn sample; `renderLesson()` calls `loadDeferredLearnCss()` | The split moved the sheet off the render-blocking path but not out of the load path; fixed 16 Dec in `exp-learn-study-tools-lazy` (84 → 82 resources, 427.3 → 370.8 KiB, 4,225 → 1,660 DOM nodes) | Gate late CSS on real intent; verify fetched CSS per route and run. |

### Reverted experiments are evidence

The failed attempts are worth keeping because they stop future work from repeating them. They are also a warning: "defer", "contain" and "purge" are not automatic wins. Each one needs a measured condition and a check against the real layout.

## The pinnacle of performance capability here

The pinnacle is not a single trick. It is the combination that made the Playground open almost instantly while staying useful:

1. **A real static shell.** The first paint is static HTML and a small hand-written critical CSS (final raw `app/critical.css` 16,812 B; inline Brotli is about 3.4 KB) with the same cockpit look, a working editable textarea, and no blocking route CSS or app bundle.
2. **Deferred app and markup.** Hidden dialogs, shortcuts, output panel and static highlight live in `app/index-deferred.tpl` and mount from the bundle. The bundle itself is not requested before intent.
3. **Hydration on intent with a safety net.** First trusted pointer, key, touch, focus, wheel or pointer-move hydrates; a `load + 3500 ms` fallback covers idle visitors. Focus, selection and typed text carry across the swap. A first tap on the static Run control replays on the hydrated Run button. A media change during a pending hydration waits for the right stylesheet.
4. **No style flash.** Route CSS loads with `media="print"`, then switches to `all` when ready. Hydration runs inside `document.startViewTransition` where available: 150 ms cross-fade on desktop/tablet, 1 ms at ≤699 px and under reduced motion. Old loaded sheets stay in place so cascade layer order never flips.
5. **A small, cheap font and CSS base.** One UI family, one code family, weight 400, four sizes. Late CSS holds gated/idle modules and is never fetched at first paint or cold hydration.
6. **A proven hot loop.** The editor uses a linear HTML painter, patches only changed lines, reuses unchanged gutter text, reads layout once, caches font metrics until resize/theme/font change, indexes Ruby receivers, memoizes inference with safe copies, and coalesces map/preview updates into one frame.
7. **A platform cache layer.** Content-hashed assets with one-year immutable headers, build-time Brotli sidecars, ETag/304 for HTML and route bodies, one-day ETag cache for runtimes, and a cache-first service worker for hashed route chunks with bounded one-shot warm-up.

That is the pattern to copy: **static shell, intent hydration, tiny critical path, cheap hot loops, and a cache layer that survives repeat visits.**

## Case study: how the Playground got from 437 ms to 63 ms

1. **Remove invisible gates and heavy first-paint work.** Removed `preparing-practice` and boot overlays; deferred hidden route sections; purged and split CSS; moved optional editor panels to intent. Result: 15 Dec final build at 467 ms load / 280 ms LCP / 1.2 MB heap / 161.4 KiB transfer / 28 requests. Bytes and heap were about 2–2.5× better than the pass 3 baseline; load and LCP were not.
2. **Make first paint static.** Generate the Playground shell from critical CSS, inline it, move hidden markup to a template, hydrate on intent. Result: 73 ms load, 92 ms LCP, 14.3 KiB transfer, 4 requests, 0.56 MB heap, 0 ms long task.
3. **Make the static shell match the app and need nothing else.** Inline SVG favicon, delay manifest and studio layout, mirror the real cockpit and phone layout, activate route CSS after load, add View Transition and first-tap replay. Result: 0 subresources, 11.7 KiB including the document, no CLS before hydration, about 0.021 CLS across desktop hydration.
4. **Cut font setup.** A cold-cache layout probe showed fonts dominated first layout. Simplified typography cut layout from about 143–153 ms to 42 ms and load from 173 ms to 70 ms. The budget was tightened to 130 ms load, 170 ms LCP, 1 MB heap, 12 KiB transfer, 4 resources, 80 ms long task.
5. **Trim the document and split late CSS.** Moved hidden static HTML (dialogs, shortcuts, tools/find, output, static highlight) into the deferred template; cut critical CSS to 16,812 B; split route CSS into initial and late sheets. Result: 63 ms load, 96 ms LCP, 7.8 KiB transfer, 0 subresources. Hydrated cold probe dropped from 26 resources / 169 KiB to 24 / 142.8 KiB.

### What this case study says about process

- Each step had one measurable main effect. When timing was noisy, the team kept the stable byte/request/resource win and said so.
- The biggest jumps came after changing **when** work runs, not after micro-optimizing a function.
- Every step kept a rollback or guard: layout audit, core workflow, route-build tests, budget gate, focused hydration and tap probes.
- Budgets were tightened only after a measured run had margin, with the reason recorded in `docs/perf-budget.json`.

## Case study: the editor hot path

Two passes, different baselines, both measured on the same machine:

**Pass 1 — paint/gutter/completion.** The 144-key profile spent about 315.6 ms in editor render and 246.4 ms in the gutter. The rewrite made one linear scan produce one HTML string per line, patched only changed lines, reused gutter text, cached font metrics and layout reads, added a quick reject for method chains, and coalesced the code map/live value preview to one animation frame.

| Measure | Before | After | Change |
| --- | ---: | ---: | ---: |
| 144-key mean per key | 6.2 ms | 1.0 ms | about 6.2× faster |
| 144-key p95 per key | 8.5 ms | 1.3 ms | about 6.5× faster |
| 90-line draft median per key | 28.4 ms | 5.2 ms | about 5.5× faster |
| 90-line draft p95 per key | 35.3 ms | 8.0 ms | about 4.4× faster |

**Pass 2 — synchronous typing path.** A larger baseline (90-line, 3,761-character Ruby draft, 64-key suffix) spent 14.25 ms sync median per run. The rewrite coalesced repaint into one `requestAnimationFrame`, indexed Ruby receiver assignments for logarithmic lookup, added a 512-entry method-colour cache keyed by a rolling hash of the exact prefix, parsed only the current line for normal completion, memoized inference with six-source FIFO caches and defensive copies, and skipped repeated workspace DOM rebuilds.

| Measure | Before | After | Change |
| --- | ---: | ---: | ---: |
| Sync median per run | 14.25 ms | 0.50 ms | 28.5× faster |
| Sync mean per key | 14.42 ms | 0.66 ms | 21.8× faster |
| Sync p95 per key | 22.43 ms | 1.18 ms | 19.0× faster |
| Frame median | 16.20 ms | 15.15 ms | display cadence; no regression |

The frame metric stayed near 16 ms because the display cadence bounds it. Frame spikes of 103–114 ms still appeared in 4 of 5 post-change runs, against 58.2 ms in the baseline. The lesson: the rewrite removed input blocking; it did not make paint free.

### Safety rules for hot-path caches

- Cache results by the smallest complete key. For the Ruby method colour, that was receiver/block shape plus assignment context plus exact prefix hash.
- Return copies from memoized Maps/objects so callers cannot poison later results.
- Clear caches on explicit context change, source change, theme/appearance change or direct selection.
- Keep exact fallbacks for unusual inputs: omitted/negative/fractional/out-of-range carets, empty input, trailing newlines, unknown token types.
- When cached layout metrics depend on style, refresh after the browser applies root CSS changes (two frames), not immediately.
- Test cache hit, cache invalidation, reassignment above the caret and mutation of returned values.

## Case study: repeat visits and server cost

### Deployed site, 13 December

Five fresh profiles at 1440×900, Fast 3G network shape, service worker off, HTTP cache on for repeat phases.

| Phase | Load | LCP | Subresource transfer | Cache hits |
| --- | ---: | ---: | ---: | ---: |
| Cold | 3,621 ms | 3,816 ms | 548.7 KiB | 0 of 61 |
| Repeat, same session | 433 ms | 592 ms | 0.9 KiB | 56 of 60 |
| Repeat after browser restart | 456 ms | 560 ms | 0.9 KiB | 56 of 60 |

The three hashed shell files came back from disk cache at 0 bytes. The four remaining network requests were HTML (revalidated), the web manifest, a Cloudflare RUM beacon and Ruby docs. The single hashed shell CSS sheet replaced five source `@import` sheets: 5 requests / 85.7 KiB zstd → 1 request / 56.7 KiB zstd, about 34% less and four fewer requests.

### Server and repeat paths, 16 December

- **Brotli sidecars:** build writes q11 sidecars for 284 current route JS/CSS/HTML files (2,048+ bytes) and prunes stale ones. `/app/` first response 6,915 → 6,077 B; `/app/learn` 5,336 → 4,714 B; Learn CSS first request 35.9 ms / 62,200 B → 1.3–2.4 ms / 57,183 B; Learn bundle 12.9 ms → 1.3–2.0 ms.
- **Runtime assets:** Python WASM 9.6 → 2.5 MiB; Ruby WASM 31.0 → 7.6 MiB; first precompressed Ruby response 18 ms against 4.2 s for a dynamic encode.
- **Service worker:** `route-chunk-*.js` treated as hashed cache-first assets; one-shot warm of current boot chunks, 4 concurrent fetches, dedupe, max 256 hashed entries; cache name `codefield-shell-v9` then `v10`. 23 boot route chunks are 103.8 KiB raw / 33.1 KiB Brotli; with HTTP cache disabled a reload served all 21 requested boot chunks from the worker cache with zero transfer and no console errors.
- **Fetch policy caveat:** the local budget (498.7 KiB / 400 KiB era) and deployed transfer (548.7 KiB) are not directly comparable. The local server uses q9 Brotli; the edge uses zstd and includes a RUM request and Ruby docs response.

## Case study: Practice and Learn audit — 16 December 2026

I ran the ten-step audit on `/app/learn.html` and `/app/problems-v2.html?mode=problem` with the same local method as the Playground. The static-shell win has not reached either route: both boot eagerly, their interactive shell is a skeleton or empty workspace, and the static boot graph is 2.5–3.1× the Playground.

Setup: local headless Edge 159.0.4402.55 at 1440×900, server `http://127.0.0.1:8765`, 5 cold samples per route with a fresh profile, HTTP cache off, service worker off and 2 s settle; 3 blocked-route-JS samples; 5-sample Fast 3G local repeat benchmark; boot graph from the shared esbuild metafile; one cache-off interaction probe per route. The Playground column is the recorded 16 December static-shell run from the previous task, not a same-session control; both routes use the same budget method and transfer includes the HTML document. Probe timings come from a separate 5-sample run; they were noisier, so use bytes and counts as stable and times as directional.

| Measure (cold) | Playground final | Learn | Practice |
| --- | ---: | ---: | ---: |
| Load median | 63 ms | 206 ms (198–228) | 157 ms (154–162) |
| LCP median | 96 ms | 152 ms (144–172) | 268 ms (252–288) |
| FCP median (probe) | — | 148 ms (92–160) | 104 ms (96–120) |
| Transfer incl. document | 7.8 KiB | 427.2 KiB | 488.5 KiB |
| Resources | 0 | 84 | 89 |
| JS heap after GC | 0.56 MB | 2.69 MB | 2.88 MB |
| Boot graph (minified) | 265 KiB | 652.6 KiB (46 files) | 819.6 KiB (60 files) |
| Blocking route CSS (Brotli) | — | 56.4 KiB | 68.3 KiB |
| Font stacks / weights / sizes / combos | 2 / 1 / 4 / — | 7 / 11 / 28 / 83 | 7 / 10 / 17 / 51 |

Learn serves 74 route JS files at 329.6 KiB Brotli (entry 36.6 KiB plus 73 chunks); Practice serves 74 route JS files at 347.0 KiB Brotli (entry 53.2 KiB plus 73 chunks). The Learn route CSS is 409,547 B raw / 57,711 B Brotli, plus `route-learn-deferred.B383DDB744.css` at 42,881 B raw / 8,244 B Brotli which loaded on every lesson render at audit time; the 16 December follow-up gates it until Study tools opens or `?recall=1` (`exp-learn-study-tools-lazy`). Practice route CSS is 553,975 B raw / 69,934 B Brotli.

| Measure (boot and repeat) | Learn | Practice |
| --- | ---: | ---: |
| Lesson text / problem rows ready | 167 ms (131–345) | 206 ms (183–212) |
| Checkpoint editor / problem + editor ready | 391 ms (255–651) | 264 ms (238–280) |
| Blocked route JS: load / FCP / DOM / transfer | 63 ms / 80 ms / 106 / 86.5 KiB | 100 ms / 112 ms / 356 / 100.2 KiB |
| Blocked route JS state | 1 visible control, loading lesson skeleton | 30 visible controls, 0 rows, no editor, “Choose a problem” |
| Local Fast 3G cold: load / LCP / subresource transfer | 2,763 ms / 2,580 ms / 421.8 KiB | 3,364 ms / 3,716 ms / 480.8 KiB |
| Repeat same session / after restart | 400 ms / 481 ms | 543 ms / 546 ms |
| Repeat subresource transfer / cache hits | 1.7 KiB / 79 of 89 | 20 KiB / 78 of 87 |
| Non-cached repeat requests | document, `studio-layout.js`, `brain.css?v=20261204-6`, `pwa.js` revalidate; `/api/ai/status` is `no-store` (811 B) | document, `studio-layout.js`, `result-tabs.css`, `execution-scene.css`, `pwa.js` revalidate; `/api/leetcode/problems` (15.9 KiB) and `/api/leetcode/problem?slug=two-sum` (2.5 KiB) are `no-store` |

The repeat benchmark saves 420.1 KiB on Learn and 460.8 KiB on Practice. Learn keeps 1.7 KiB on the network from revalidations plus `/api/ai/status`; Practice keeps 20 KiB, of which 18.0 KiB is two `no-store` API responses. For slugs not already in the bundled original/problem index (including the default `two-sum`), `practiceData()` calls `/api/leetcode/*` first and only falls back to the bundled catalog on failure, so that data is paid again on every visit.

Interaction probe (fresh profile, cache off, 72 appended keys over 3 trials): Learn opened the path modal in 37 ms (254 rows), moved to the next lesson in 32–39 ms, got a checkpoint verdict in 93 ms, and typed at a 0.1 ms/key median (p95 0.2, max 1.4). Practice switched problems in 58–81 ms across 7 switches (API response 3–6 ms), ran the 5 examples in 27 ms, and typed at a 2.0 ms/key median (p95 2.7, max 7.3). No page errors appeared. The editor hot path is not an emergency on these routes, but Practice typing is the one interaction worth profiling later.

### Ten-step verdict for these routes

| Step | Verdict | Evidence |
| --- | --- | --- |
| 1. Record the baseline | Done | 5 cold, 5 repeat, 3 blocked and 5 interaction samples per route; raw JSON listed in `docs/performance-notes.md`. |
| 2. List requests before first paint | Fail | 84 / 89 resources and 427.2 / 488.5 KiB; 329.6 / 347.0 KiB route JS and 56.4 / 68.3 KiB blocking CSS in Brotli. |
| 3. Font inventory | Fail | Learn 7 stacks, 11 weights, 28 sizes, 83 combinations; Practice 7, 10, 17, 51; Playground 2, 1, 4. |
| 4. Static shell | Fail | Blocked route JS leaves a loading skeleton on Learn and 0 rows with no editor on Practice. |
| 5. Hydrate on intent | Fail | No intent gate; eager boot. Learn interactive snapshot is a 105-node loading skeleton and checkpoint editor is ready at 391 ms; Practice interactive snapshot has 0 rows and no editor, with problem + editor at 264 ms. |
| 6. Split the boot graph on intent | Fail | Minified static boot graph 652.6 KiB (46 files) on Learn and 819.6 KiB (60 files) on Practice; entry 126.7 / 190.1 KiB. |
| 7. Purge and split CSS | Partial (Learn sheet fixed in follow-up) | CSS is purged and split. At audit time Learn's deferred sheet was fetched every run; it now loads on Study tools open or `?recall=1` (84 → 82 resources, 427.3 → 370.8 KiB). Blocking sheets remain 56.4 / 68.3 KiB Brotli. |
| 8. Flatten interactions | Pass (local) | Modal 37 ms, next lesson 32–39 ms, problem switch 58–81 ms, run 27–93 ms; sync typing 0.1 / 2.0 ms/key. |
| 9. Add the cache layer | Partial (Practice API fixed in follow-up) | Hashed route files hit cache (79/89, 78/87); no-cache support files revalidate. At audit time Practice kept 20 KiB of repeat traffic, 18.0 KiB of it no-store API data; the follow-up moved both API reads to browser cache (repeat 20.0 → 2.1 KiB, 78 → 80 of 87 cache hits). |
| 10. Parallelize the build and prove it | Missing for routes | The budget gate and proof checks cover `/app/` Playground only; these routes have no gate limits yet. |

### New lessons from the audit

- **Fast FCP does not prove usable content.** At FCP (104–148 ms) the routes are shells: Learn's interactive snapshot is a 105-node loading skeleton, lesson text arrives at 167 ms and the checkpoint editor at 391 ms; Practice has 0 rows and no editor, with rows at 206 ms and problem + editor at 264 ms. Check ready times and what remains visible when route JS fails.
- **The static-shell and font-diet rules need per-route adoption.** Learn and Practice kept eager boot, 652.6–819.6 KiB boot graphs and 51–83 font combinations while the Playground reached 265 KiB and 2 families / 1 weight / 4 sizes.
- **A deferred CSS split is not deferred if the render path fetches it.** `renderLesson()` called `loadDeferredLearnCss()` on every lesson; the follow-up gated it on Study tools open or `?recall=1`. Verify fetched CSS in every route run and gate late sheets on real intent.
- **Hit ratio is not repeat performance.** List the non-cached repeat URLs. Practice moved 20 KiB on repeat while reporting 78 of 87 cache hits because `/api/leetcode/problems` and `/api/leetcode/problem` were `no-store`; the follow-up added bounded browser cache headers with explicit `refresh=1` and `live=1` bypasses and cut repeat transfer to 2.1 KiB.
- **Do not hide one gate behind another.** The passing Playground budget says nothing about Learn or Practice. Record per-route cold, blocked-JS, ready-state and repeat numbers, then add route limits before optimizing one route.

### Follow-up result — 16 December 2026

- **Learn Study tools load on open.** `exp-learn-study-tools-lazy` removed the unconditional deferred CSS fetch and mounts the recall deck, learning loop and study board when `.core-study-tools` opens; `?recall=1` opens the disclosure. Cold Learn probe: resources 84 → 82, transfer incl. document 427.3 → 370.8 KiB, subresource bytes 432,426 → 374,689 B, DOM nodes 4,225 → 1,660; opening Study tools fetched the 8,244 B Brotli sheet and mounted the boards with 0 page errors.
- **Practice repeat API cache.** `exp-practice-repeat-api-cache` gives normal local Node API reads `private, max-age=300` (list) and `private, max-age=900` (problem), keeping `refresh=1` and `live=1` `no-store`. Local Fast 3G repeat: subresources 20.0 → 2.1 KiB, cache hits 78 → 80 of 87, repeat LCP 836 → 528 ms (3-sample rerun; timings directional), cold unchanged at 480.8 KiB / 88 requests. The static host returns 404 for `/api/*` and keeps the bundled-catalog fallback.
- **Final checks.** Unit suite 1,456 tests (1,452 pass, 4 skip, 0 fail); build 28 route entries (346 JS files / 10,433 KiB; 33 CSS files / 5,162 KiB); core workflow 177/177; layout audit on Learn, Playground and Practice 306/306 across 17 sizes; `sites:check` 37/37; final cold budget 6/6 (73 ms load, 104 ms LCP, 0.6 MB heap, 7.8 KiB transfer, 0 subresources, 0 ms long task); runtime registry 11 offered, 0 errors.

The next route work still open is clear: give Learn and Practice a usable static shell or an intent gate, shrink blocking CSS and boot graphs, and add per-route budgets.

### Lazy-import split result — 16 December 2026

- **Learn and Practice boot graphs shrank again.** `exp-learn-practice-lazy-imports` moved the active-editor registry, Library drawer/catalogue, Learn Study tools and replay, Compare data and filename/lesson metadata helpers behind leaf modules or first intent. Same-tool boot graph: Learn 645.3 → 413.2 KiB (27 → 19 files; entry 384.7 → 254.6 KiB); Practice 790.2 → 609.9 KiB (31 → 28 files; entry 452.1 → 415.2 KiB). Practice briefing labels and solution filenames stay synchronous.
- **Strict review and failed-run guidance load on demand.** `exp-learn-practice-strict-lazy` moved `smart-errors.js` behind the strip's first scan, Practice's strict adapter behind opt-in and Learn's error guidance behind a failed run. Same-tool cold 3-sample runs: Learn 345.8 → 327.6 KiB (80 → 78 resources), Practice 472.8 → 462.9 KiB (90 → 89 resources); route load/LCP moved with machine load, so no timing claim. Probe: Library opens with 100 items and closes by Escape; Practice Compare opens 2 cards and Strict review opens 2 rows; Learn replay mounts 5 traced steps; 0 page errors.
- **Lazy-load error states were hardened after the audit.** Compare closes and answers Escape while its module loads, shows a loading message and Try again on failure; the Library trigger keeps working until init succeeds and shows a retry status; Strict review, checkpoint replay and failed-run guidance report load failures and reject stale async results.
- **Final build checks.** Unit suite 1,457 tests (1,453 pass, 4 skipped, 0 failed); core workflow 177/177; layout audit 306/306; targeted lazy/metadata tests 48/48; Learn first-paint test passed in isolation; perf budget 6/6 on `route-index.94BB4E7749.bundle.js` (73 ms load, 108 ms LCP, 0.6 MB heap, 7.7 KiB transfer, 0 resources, 0 ms longest long task); playbook tests 7/7; sites:check 37/37; build 28 route entries, 349 JS files (10,409 KiB), 33 CSS files (5,135 KiB). The audit-backed build is 1.3 KiB larger on Learn and 1.9 KiB larger on Practice than the pre-hardening build, with the same boot file counts.

## Apply this to the next app

### Ten-step audit for a new app

1. **Record the baseline.** Build hash, viewport, browser, 5 samples, fresh profile, cache and service worker off, settle window, document included in transfer. Save raw JSON.
2. **List every request before first meaningful paint.** Can it be zero? If not, which request is truly needed for the first screen?
3. **List every font family, weight and size on the first screen.** Cut to one UI family, one code family, one weight and a short scale. Measure layout under a cold cache.
4. **Build a static shell.** Inline critical CSS; keep the first screen visibly usable; defer hidden markup (dialogs, shortcuts, output, secondary tools).
5. **Hydrate on intent.** First pointer/key/touch/focus/wheel or a fallback timeout. Preserve focus, selection and typed text. Replay a first tap on a static primary button. Never flash an unstyled or intermediate layout.
6. **Split the boot graph on real intent.** Use dynamic imports with loading, error and retry states. Do not lazy-load content the first screen shows.
7. **Purge and split CSS.** Per-route purge; separate late/gated CSS; keep cascade layer order stable; keep old loaded sheets on media changes.
8. **Flatten interactions.** Profile typing, typing-like editing, opening panels, running code and scrolling. Remove full scans, per-key DOM rebuilds and repeated layout reads. Coalesce to one frame. Cache with provable invalidation.
9. **Add the cache layer.** Content-hash assets; immutable one-year cache; precompressed Brotli sidecars at build time; ETag/304 for HTML; bounded cache-first worker for hashed chunks; compress/convert images and WASM. Defer optional palettes and workers, and register the service worker after first paint.
10. **Parallelize the build and prove it.** Start the route graph and PurgeCSS passes together, expect CSS contention, and compare output hashes. Run the budget gate, layout audit, core workflow, unit tests and focused probes. Tighten limits only after a measured run with margin. Record dead ends too.

### Performance review checklist

- [ ] Does the claim name the metric and the state: first paint or settled app? Local, deployed or real device?
- [ ] Are bytes, requests and resource counts reported with timing? Do timings include a range and sample count?
- [ ] Does the change add any request, stylesheet, font or script before first paint?
- [ ] Does it remove work, or only move it into the same measurement window?
- [ ] Does the first-screen UI stay usable before hydration? Is typed text preserved? Does first tap work?
- [ ] Does every lazy path have loading, failure, retry and cleanup states?
- [ ] Does the cache key invalidate when inputs change? Are results copied before returning?
- [ ] Does the route CSS/cascade order stay stable across media changes and hydration?
- [ ] Are hidden tabs, offscreen scenes and closed panels doing no work?
- [ ] Did the budget pass? Did any limit change, and is the reason recorded?
- [ ] Were layout audit, core workflow, focused tests and build convergence checked?
- [ ] Was the result added to `docs/performance-notes.md` with raw evidence paths?

### Lazy-load guardrails

- Defer on a real intent signal. Use a fallback timer or idle callback so idle visitors still get the feature.
- Guard double loads with one shared promise. Retry failed imports; do not leave a permanent "Loading…" row.
- Disable or explain controls while the lazy module loads. Remember a close during hydration so the dialog does not reopen later.
- Wait for lazy CSS before mounting a panel that needs it. A failed sheet returns false and shows a retry message, not unstyled content.
- Keep user activation for popups. Do not lose a click when the static trigger is replaced.
- Keep capture handlers early if a deferred script would otherwise miss an event (for example `beforeinstallprompt`).
- Clean up timers/listeners/observers on close, route change and `pagehide` when safe; pause polls and countdowns while hidden.

### Red flags

- "We deferred it" while transfer in the same settle window did not move.
- Big timing claim from one sample or two runs on a busy desktop.
- `content-visibility` added without checking whether targets are on screen or zero-size.
- CSS purge measured in raw source bytes instead of minified/compressed output.
- Lazy-loading above-fold content or default-open dialogs.
- Font list with many weights/families and no cold layout measurement.
- Cache entries returned by reference, or keys that ignore edits above the caret.
- Removing an old stylesheet during a media switch and changing cascade layer order.
- Raising a budget limit without a measured reason.
- A 4× or 10× target with no arithmetic floor.

## Limits and how to read the numbers

- Most runs are local Windows headless Edge or Chrome at 1440×900, with some phone widths at 390×844 and 320×568. No real phone, hosted deployment or cross-browser run was measured for most passes.
- Local timing moved on the same build by more than 300 ms of load under machine load. Bytes, requests, resource counts and DOM node counts were the stable comparison. Where a pass says directional, do not turn it into a headline multiplier.
- The baseline and final builds differ. The 15 Dec pass 3 baseline is a recorded build, not a same-tree A/B with the final static shell. The static-shell ladder uses the same five-sample budget method and recorded raw data.
- The 63 ms / 7.8 KiB row is static first paint before intent. Hydrated state is heavier (24 resources / 142.8 KiB on the final cold probe; forced hydration earlier measured 1.14 MB heap and 388 ms LCP).
- The 15 Dec baseline transfer row is resource-only because the old benchmark omitted the navigation document; later rows include it. The difference is a few KiB.
- Some probes were one-off local scripts in `.cache/perf/` and are not committed benchmark commands. Recreate them before relying on exact numbers.
- The public repo keeps the full chronological record in `docs/performance-notes.md`, including checks, audit follow-ups, failures and waivers. This playbook is the extracted, reusable layer.
- The 16 December Practice and Learn audit ran on local headless Edge 159 at 1440×900 with 5 cold samples per route. Probe timings differed from the cold benchmark on the same build (Learn 285 ms vs 206 ms load; Practice 177 ms vs 157 ms), so use bytes and counts as stable and timing as directional. No real phone or hosted deployment was measured.
- The Practice and Learn repeat benchmarks ran against the local server under a Fast 3G network shape with the service worker off. The two `no-store` API responses were verified from response headers; revalidation bytes are from performance entries.
- The 16 December follow-up probes used 3 samples against a 5-sample audit baseline (raw files `.cache/perf/audit-learn-fixed-probe.json` and `.cache/perf/repeat-practice-fixed.json`); bytes, resource counts, DOM nodes and cache hits are the stable comparison, and repeat timings are directional. The static host has no LeetCode API and falls back to the bundled catalog.

## Evidence map

| Topic | Where to look |
| --- | --- |
| Chronological pass notes and raw tables | `docs/performance-notes.md` |
| Budget limits and latest measured run | `docs/perf-budget.json` |
| Ranked next steps from 12 Dec | `docs/performance-ranking.md` |
| Parallel task cards and outcomes | `docs/perf-tasks.md` |
| Cold budget command | `npm run perf:budget`, `tools/perf-budget.mjs`, `tools/cold-load-benchmark.mjs` |
| Boot graph size | `npm run perf:boot`, `tools/boot-graph.mjs` |
| Cold vs warm baseline notes | `docs/startup-baseline.md` |
| Lazy route CSS notes | `docs/performance-notes.md`, section "Lazy route CSS and trimmed first paint — 16 December 2026" |
| Hot-reload transferable rules | `docs/hot-reload-playbook.md` |
| Practice and Learn audit (16 Dec) | `docs/performance-notes.md`, section "Practice and Learn ten-step audit — 16 December 2026"; raw JSON in `.cache/perf/audit-*.json` |
| Practice and Learn audit follow-ups (16 Dec) | `docs/performance-notes.md`, section "Learn and Practice audit follow-ups — 16 December 2026"; raw JSON `.cache/perf/audit-learn-fixed-probe.json`, `.cache/perf/repeat-practice-fixed.json` |
| Machine-readable version of this guide | `docs/performance-playbook.json` |
| Machine format contract and drift check | `docs/performance-playbook.schema.json`, `tests/performance-playbook.test.js` |
