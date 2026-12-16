# Performance work — ranked next steps

For the completed campaign retrospective, rules and dead ends, read [performance-playbook.md](performance-playbook.md) and [performance-playbook.json](performance-playbook.json).

Status: **analysis only**. No application code changed for this ranking.

Follow-up (12 December 2026): rank 5 is partly done. The Playground's five
head `@import` sheets are now one minified, immutable `route-core.<HASH>.css`
(5 requests, 87 KiB → 1 request, 46 KiB). Route-index CSS was unchanged at that
point; it was split on 13 December 2026 (below). The "per-route budget" idea at
the end of this page is now `npm run perf:budget`, which checks load, LCP, heap,
transfer, requests and the longest long task against `docs/perf-budget.json`.
Ranks 1–4 are still open.

Follow-up (12 December 2026, second pass): ranks 1–4 are implemented on the
Playground — the startup task builds the method reader, studio shelf and
reference drawer after paint or on intent; `app/signature.js` uses named mount
hooks instead of a body-wide `MutationObserver`; and three below-fold panels
skip paint with `content-visibility`. Rank 5 was measured as a wash (rank 5's
raw 4,788-byte cut became 74 bytes after minification, because the same rules
ship from the core shell sheet) and was reverted. Two budget runs differ by
51 ms, so no timing claim is made. See `docs/performance-notes.md`.

Follow-up (13 December 2026, startup split): the Playground now defers the AI
studio, practice lab, studio shelf and optional editor panels until intent.
Boot JS fell from 1.02 MB to 0.669 MB, load from 437 to 185 ms, and the longest
long task from 263 to 77 ms; all six budget measures pass. See the startup
module split note in `docs/performance-notes.md`.

Follow-up (13 December 2026, boot graph split): account sync, the completion
catalogue and the doc reader now load on first use; the Playground boot graph
fell from 620.7 to 553.6 KiB minified (entry 139.4 → 112.2 KiB). Book Studio
stops paying for JSZip until an EPUB is chosen: its static graph fell 378.2 →
281.3 KiB, and JSZip is a 95.7 KiB dynamic chunk. PurgeCSS was measured at
5,951.5 → 4,237.3 KiB of route CSS (−28.8%) for about 3 extra build seconds, so
it stays. The five-sample load measure on this desktop ranged 219–537 ms for the same
split; an intermediate 521 ms run was 1 ms over the 520 ms limit. The final
build passed all six measures at 460 ms load, 280 ms LCP, 2.3 MB heap, 345.5
KiB transfer, 55 resources and a 207 ms longest task. The limit was not raised. The next best boot cut is the Go/Elixir/C operations and docs block
(44.4 KiB), loaded when one of those languages is chosen. See the dependency
ledger in `docs/performance-notes.md`.

Follow-up (13 December 2026, second boot split): the remaining optional
blocks are off the Playground boot graph. Go/Elixir/C operations load on
language choice, the run-atlas scene mounts after paint or on the first run,
the second-display bridge loads on hover/focus, Brain loads after the load
event, and live insight plus the iteration card load on the first trace. Boot
fell 553.6 → 427.8 KiB (−22.7%, entry 112.2 → 109.8 KiB). The five-sample
budget passed all six measures at 397 ms load, 256 ms LCP, 2.1 MB heap, 329.7
KiB transfer, 57 resources and a 142 ms longest task. An earlier split run
measured 242/156/345.2/60/97; the load difference is machine variance. After
the audit, the hidden run atlas stopped loading at boot, which cut transfer
345.2 → 329.7 KiB. The win is first-paint parse and the hidden chunk, not a
4× wire cut. Four-times-lighter boot
would be 138.4 KiB, but `app.js` + editor + workspace editor alone are 133.3
KiB before inference or content; 10× load would be 24 ms against a 355 KiB
blocking shell CSS. Reaching either needs a later editor or a smaller shell,
which changes first paint. The safe ceiling is about 400–430 KiB boot JS; see
`docs/performance-notes.md`.

Follow-up (13 December 2026, route-index split): rank 5 is implemented. The
Playground route-index CSS is now a blocking `route-index.02DF5104A9.css`
(252,279 B, 39,462 B brotli) and a deferred
`route-index-deferred.5DD4E4CD37.css` (30,756 B, 6,341 B brotli) for the trace
atlas, studio, compact runner and space workspace panels. A cold load does not
request the deferred sheet. Budget transfer fell from 394.1 to 387.9 KiB with
the same 52 resources. The five-sample load was 417–438 ms against 409 ms
before the split, so this is a transfer cut, not a measured load win. The Playground
layout audit passes 59/59 at 1440×900, 1366×768 and 390×844, both cold and with
the deferred sheet forced on. At best-case q11 the combined brotli is 45,803 B
against 44,200 B in one sheet; the local server's q5 responses are larger, so
treat the win as cold transfer, not total bytes. See
`docs/performance-notes.md`.

Follow-up (11 December 2026, later): the machine was carrying about 2,000
leaked headless browsers when this table was recorded. After cleanup, the
unchanged build measured 287 ms load and 396 ms LCP, with 114–139 ms long
tasks. The expected gains below are based on the older, loaded profile and
should be re-ranked against the clean baseline in `docs/performance-notes.md`.

Baseline: `npm run perf:cold`, seven cold samples, 1440×900, headless Edge
158.0.4370.61, local server, build `route-index.6900471865.bundle.js`.

| Measure | Median | Range |
| --- | ---: | --- |
| Load | 569 ms | 486–585 ms |
| LCP | 288 ms | 272–336 ms |
| JS heap after forced GC | 3.23 MB | 3.23–3.24 MB |
| Resources | 60 | — |
| DOM nodes | 1,083 | — |
| Long tasks | 1 | 222–253 ms |
| Route-index JS | 142,578 B | — |
| Route-index CSS | 270,605 B | — |

The local server removes wide-area network latency. These numbers compare app
work, not hosting. They are directional and should be compared only on the
same machine, browser, viewport, sample count, and build.

## Ranked ideas

Expected gain is an estimate from the baseline, not a measured result. Rank is
expected value divided by effort. All five reduce work before or during first
paint; none changes the product contract.

| Rank | Idea | Expected gain | Effort | Risk | Why this rank |
| ---: | --- | --- | --- | --- | --- |
| 1 | Split the single 247 ms startup task | Load −110 to −170 ms (20–30%) | M | Medium | One long task is about 43% of median load. Break route init into named phases and yield between them. Measure with the existing long-task entries. |
| 2 | Mount the method rail, reference list, and code map only on intent | Load −45 to −85 ms (8–15%); heap −0.2 to −0.4 MB | M | Medium | The playground ships 60 resources and 1,083 DOM nodes. A reader who does not touch the method UI should not build it. The first focus or selection is the intent signal. |
| 3 | Replace the body-wide `MutationObserver` with mount hooks | Load −15 to −45 ms (3–8%); lower interaction latency | S | Low | `app/signature.js` observes every DOM change under `body` and reruns five enhancement passes. The app already mounts the statement, practice rail, and method card at known points. Hook those points instead of watching the whole document. |
| 4 | `content-visibility: auto` for below-fold rails and result panes | LCP −10 to −20 ms; less layout work on first paint | S | Low–medium | Off-screen method, insights, and result content still takes layout space. Apply it only to panels with a stable intrinsic size, and keep the visible statement and editor out of it. |
| 5 | Split or purge the 270 KB route-index CSS | Load −20 to −40 ms (3–7%) | M | Low | The route-index stylesheet is larger than the JS bundle. Purge selectors that never match the route, then ship the shell CSS first and the panel CSS with the panel. Verify with the build's source map, not by eye. |

Rank 4 was implemented and then measured flat on 13 December 2026: the three
targets were on screen, hidden, or 0×0, and the Playground paint and layout
traces did not move. The rules were removed. See the paint containment note in
`docs/performance-notes.md`.

Rank 5 was implemented on 13 December 2026. The blocking sheet drops from
283,034 B raw / 44,200 B brotli to 252,279 B / 39,462 B, and the four
late-panel sources move to a 30,756 B deferred sheet that cold load does not
fetch. At best-case q11 the combined brotli is 45,803 B, about 1.6 KiB larger
than the single sheet, so the measured gain is the 6.2 KiB lower cold transfer
(394.1 → 387.9 KiB) and the smaller blocking parse, not a smaller total
payload. Load moved from 409 to 417–438 ms, within this machine's noise; the
blocking sheet is still 252,279 B. The Playground layout audit is 59/59.

## Ideas worth testing after the top five

- **Defer the code map until editor focus.** It is a large, secondary region on
  first load. Expected 10–25 ms load; effort S.
- **Drop the duplicate hidden editor shell on phone.** The same editor host is
  mounted in more than one responsive shell. Expected 20–40 DOM nodes less;
  effort S; risk of breaking focus or selection.
- **Use one idle queue for palette, docs, and session workers.** They already
  start late, but three independent schedulers can still collide on a busy
  first interaction. Expected lower INP, not load; effort S.
- **Add a per-route budget to `perf:cold`.** Fail the check when route-index JS
  or CSS grows by more than 10% over the recorded build. Effort S; prevents
  regression rather than improving the current number.

## Why these are not implemented here

The request for this pass was ranking, expected gain, and effort. The current
worktree also has parallel cards changing the editor, compiler, and layout, so
a performance patch would mix measurements with unrelated code. Implement the
top ideas after the layout and editor cards merge, then rerun `npm run perf:cold`
on the same machine and compare medians.
