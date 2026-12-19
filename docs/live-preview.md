# Fast live preview (HV01)

`src/live-preview.js` gives JavaScript and Python a fast, estimated preview
without executing user code. It accepts a small, explicit statement subset and
returns `supported: false` for anything else, so the real runtime still owns
execution.

## Supported subset

JavaScript:

- `let`, `const` and `var` declarations with a value
- assignments and augmented assignments (`+=`, `-=`, `*=`, `/=`)
- numbers, strings, booleans, `null`, arrays, parentheses, indexing and `.length`
- `+`, `-`, `*`, `/`, `%`
- `console.log(...)`
- line comments with `//`

Python:

- assignments and augmented assignments
- numbers, strings, `True`, `False`, `None`, lists, parentheses, indexing and `.length`
- `+`, `-`, `*`, `/`, `%`, `len()`, `str()`, `int()`
- `print(...)`
- comments with `#`

Anything else returns an unsupported preview. The module never uses `eval` or
`new Function`.

## Engine and stale protection

`createLivePreviewEngine({apply, now, schedule, cancel, debounceMs, revisionOf})`
computes the source revision, cancels the older timer, and checks the revision
again before it calls `apply`. If the source changed in between, the result is
dropped and counted as `staleDropped`. `cancel()` clears the pending preview;
`flush()` applies the pending preview immediately; `isCurrent(revision)` lets
the caller guard a slower runtime result.

In the Playground, `queueLivePreview()` uses the engine for JavaScript and
Python. It shows the estimated output with `data-verification="estimated"` and
then lets the normal full trace replace it after the usual pause. `stopLivePreview()`
cancels any pending fast preview.

## Benchmark

`node tools/live-preview-benchmark.mjs` generates 200-line JavaScript and
Python files and runs 20 edit bursts per language. A burst schedules a stale
edit and then the current edit in the same turn. The tool reports `p95Ms`,
`maxMs`, `applied` and `staleApplies`, and exits non-zero when p95 is 50 ms or
more or when any stale preview applies.
