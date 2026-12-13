# Performance work — ranked next steps

Status: **analysis only**. No application code changed for this ranking.

Follow-up (12 December 2026): rank 5 is partly done. The Playground's five
head `@import` sheets are now one minified, immutable `route-core.<HASH>.css`
(5 requests, 87 KiB → 1 request, 46 KiB). Route-index CSS is unchanged and
still the next cut. The "per-route budget" idea at the end of this page is now
`npm run perf:budget`, which checks load, LCP, heap, transfer, requests and the
longest long task against `docs/perf-budget.json`. Ranks 1–4 are still open.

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
