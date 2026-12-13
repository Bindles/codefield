# Performance task list — 12 December 2026

Status: **in progress**. This page is the card table for the parallel delivery pass
that implements the open ranks in `docs/performance-ranking.md`.

Integrator: one actor owns the build, the measurement, and the integration pass.
Cards write only the source files named in `Owns`. No card runs `npm run build`,
because the build writes the shared `app/route-*` tree.

| Card | Owns (may write) | Reads only | Deliverable | Acceptance |
| --- | --- | --- | --- | --- |
| `startup` | `app/app.js` | `app/index.html`, `src/editor.js` | Non-visual Playground mounts run after first idle, not during the startup task | `node --check app/app.js` exits 0; Playground layout audit passes |
| `signature` | `app/signature.js` | `app/index.html`, `app/app.js`, the page HTML | The document-wide `MutationObserver` is gone; the same enhancements run from mount hooks and a bounded retry schedule | `node --check app/signature.js` exits 0; no `observe(document.body` remains |
| `paint` | `app/signature.css` | `app/index.html`, `app/*.js` | Below-fold panels skip paint until they approach the viewport | `node --check` not applicable; the browser layout audit stays green |
| `purge` | the route-index CSS sources in `app/index.html` (not `signature.css`) | `app/*.html`, `app/*.js`, `src/**` | Selectors that no page or script can match are removed, so the Playground ships less CSS | reported before/after bytes for the owned files; layout audit stays green |

Owner map: no path appears in two `Owns` rows. `signature.css` is in the core
bundle, the purge sources are in the route-index bundle, and `app.js` is the
Playground entry. The integrator alone folds them into `route-core.<HASH>.css`,
`route-index.<HASH>.css`, and the route bundles.

## Waves

- **W1** — `startup` (integrator), `signature`, `paint`, `purge`.
- **Integration** — read the delta, run `npm run build`, the unit suite, the
  layout audit, and `npm run perf:budget` on the combined tree.
- **W2** — only on a verified tree. Fix defects found in the integration pass.

## Outcome

| Card | Result | Evidence |
| --- | --- | --- |
| `startup` | Done. `mountSecondaryWorkspace()` builds the reader, studio shelf and reference drawer on intent | `node --check app/app.js` exit 0; layout audit `failed: []` |
| `startup-split` | Done. AI, practice and studio load on first intent; optional editor panels defer only in the Playground | `npm run perf:budget`: all six pass; boot JS 1.02 → 0.669 MB; long task 263 → 77 ms; 116/116 layout checks |
| `signature` | Done. Named mount hooks and four bounded retries replace the body-wide observer | `node --check app/signature.js` exit 0; zero `observe(document.body` matches |
| `paint` | Reverted. The three `content-visibility: auto` panels never skipped a painted pane | seven-sample A/B: Playground paint and layout flat within load noise; −501 B core CSS, −342 B Learn bundle; isolated Playground/Practice tree passes 116/116 layout checks |
| `purge` | Reverted. 61 dead rules cut 4,788 raw bytes but only 74 minified bytes, because the core shell sheet ships the same rules | `git checkout HEAD --` on the 15 owned sheets |

The startup-split follow-up did produce a timing change: the final five-sample
budget kept all six measures inside budget and cut the longest long task from
263 to 77 ms. The paint pass still has no timing claim; its two runs reported
393 ms and 444 ms of load. The budget guard exists so a later pass cannot make
this worse without failing.

## Done means

- `npm run build` is idempotent and the stale-file sweep leaves the tree clean.
- `npm run test:unit` passes.
- `npm run perf:budget` passes every measure in `docs/perf-budget.json`.
- The measured cold load is recorded in `docs/performance-notes.md` against the
  same machine, viewport, sample count, and build.
