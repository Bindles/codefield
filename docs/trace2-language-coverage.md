# Trace 2.0 language coverage

**Status:** Core six goldens pass in JavaScript, Python 3, and Ruby. The
picker stays closed: U02 still marks Trace as `limited` and requires `ready`
for a picker entry. This file records what the local trace pipeline can
actually demonstrate today, not what is planned.

The canonical model is `src/trace-contract.js`. The one adapter boundary is
`src/trace-normalize.js`. The safe formatter, diff, and story modules are
`src/trace-format.js`, `src/trace-diff.js`, and `src/trace-story.js`. The editor
surface model is `app/editor-model.js`; every editor surface mounts the same
`app/workspace-editor.js` with a named layer preset.

## Status legend

| Status | Meaning |
|---|---|
| `building` | An adapter exists and emits canonical envelopes from current observations, but the six core goldens and/or structured frames are not complete. |
| `alias` | Resolves to another adapter. No second adapter, fixture set, or picker entry. |
| `planned` | A named next slice. No adapter is present. |
| `blocked` | Waiting on a contract or runtime that does not exist. |
| `research` | No chosen runtime or transport yet. A spike is required before scheduling. |
| `separate` | Needs a separate command/query model, not the source-line story model. |
| `out-of-scope` | Deliberately not supported by this pipeline. |
| `decision` | A product decision is required before any implementation. |

## Environments

| LeetCode environment | Adapter id | Status | Fixture mode | Evidence | Picker | Owner | Next decision |
|---|---|---|---|---|---|---|---|
| JavaScript | `javascript` | `goldens` | six core goldens pass in Node; structured calls/returns and exception lines | `app/trace.js`, `src/javascript-trace.js`, `tests/trace-goldens.test.js`, `tests/fixtures/trace/goldens/javascript.json` | no | trace-core | Picker opens only when U02 marks Trace ready; browser/extension parity follows. |
| Vanilla JS | `javascript` (alias) | `alias` | inherits JavaScript goldens | `normalizeTraceLanguage('Vanilla JS')` in `src/trace-normalize.js` | no | trace-core | Keep the alias; no separate adapter. |
| Python 3 | `python` | `goldens` | six core goldens pass in local Python 3; frames and return pairing from `sys.settrace` | `app/trace.js`, `tests/trace-goldens.test.js`, `tests/fixtures/trace/goldens/python.json` | no | trace-core | Picker opens only when U02 marks Trace ready; browser/extension parity follows. |
| Ruby | `ruby` | `goldens` | six core goldens pass in bundled ruby.wasm 4.0; method frames and return pairing from `TracePoint` | `app/trace.js`, `tests/trace-goldens.test.js`, `tests/fixtures/trace/goldens/ruby.json` | no | trace-core | Picker opens only when U02 marks Trace ready; browser/extension parity follows. |
| TypeScript | `typescript` (planned) | `planned` | n/a | plan only | no | front-end owner | TS → JS plus source maps; prove `loop-mutate-array` and `call-return` on original lines. |
| Pandas | `pandas` (planned) | `planned` | `dataframe-mutate` designated | plan only | no | Python owner | Bundle pandas/NumPy, then add DataFrame-aware snapshots. |
| React | `react` (blocked) | `blocked` | n/a | plan only | no | runtime owner | Define the async/UI event model before any fixture. |
| Bash | `bash` (separate) | `separate` | `shell-command-diff` designated | plan only | no | shell owner | Command/subshell events; no source-line stories. |
| MySQL | `sql` (separate) | `separate` | `sql-result-diff` designated | plan only | no | data owner | Statement/result-set model; no source-line fields. |
| MS SQL Server | `sql` (separate) | `separate` | `sql-result-diff` designated | plan only | no | data owner | Same separate model as MySQL. |
| Oracle | `sql` (separate) | `separate` | `sql-result-diff` designated | plan only | no | data owner | Same separate model as MySQL. |
| PostgreSQL | `sql` (separate) | `separate` | `sql-result-diff` designated | plan only | no | data owner | Same separate model as MySQL. |
| C | `c` (research) | `research` | n/a | plan only | no | compiled owner | Pick a debugger transport and prove `call-return`; optimized-out values stay unknown. |
| C++ | `cpp` (research) | `research` | n/a | plan only | no | compiled owner | Same transport decision as C. |
| Java | `java` (research) | `research` | n/a | plan only | no | JVM owner | JDI transport spike. |
| C# | `csharp` (research) | `research` | n/a | plan only | no | .NET owner | .NET debugger transport spike. |
| Go | `go` (research) | `research` | n/a | plan only | no | Go owner | Delve transport spike. |
| Rust | `rust` (research) | `research` | n/a | plan only | no | Rust owner | DWARF/LLDB or equivalent transport spike. |
| Swift | `swift` (research) | `research` | n/a | plan only | no | compiled owner | Transport decision after C/C++. |
| Kotlin | `kotlin` (research) | `research` | n/a | plan only | no | JVM owner | Reuse the Java transport only if frames survive. |
| Scala | `scala` (research) | `research` | n/a | plan only | no | JVM owner | Reuse the Java transport only if frames survive. |
| PHP | `php` (research) | `research` | n/a | plan only | no | runtime owner | Choose one local runtime and prove `call-return`. |
| Dart | `dart` (research) | `research` | n/a | plan only | no | runtime owner | Choose one local runtime and prove `call-return`. |
| Racket | `racket` (research) | `research` | n/a | plan only | no | runtime owner | Choose one local runtime and prove `call-return`. |
| Erlang | `erlang` (research) | `research` | n/a | plan only | no | runtime owner | Choose one local runtime and prove `call-return`. |
| Elixir | `elixir` (research) | `research` | n/a | plan only | no | runtime owner | Choose one local runtime and prove `call-return`. |
| Python 2.7 | none | `out-of-scope` | n/a | plan only | no | trace-core | No bundled Python 2 runtime; do not add one. |
| Cangjie | none | `decision` | n/a | plan only | no | product | Only if LeetCode China is a target. |

## Core goldens and shared panel

Six fixtures live in `tests/fixtures/trace/core-cases.json`:
`loop-mutate-array`, `map-set-delete`, `call-return`,
`recursion-factorial`, `exception`, and `output-interleave`.

Each fixture runs through the real adapter for JavaScript (Node VM), Python 3
(local `python`), and Ruby (bundled `ruby+stdlib.wasm` 4.0). Full traces are in
`tests/fixtures/trace/goldens/<language>.json`. `tests/trace-goldens.test.js`
compares fresh runtime traces to those goldens and checks semantic facts:
real frames, paired call/return steps, `nums`/`seen`/`tags` changes, ordered
output, and an uncaught exception without a false return. A machine without a
runtime skips that language with a reason; it never replaces a golden with
invented data. Regenerate with:

```
node tests/fixtures/trace/generate-goldens.mjs
```

Structured adapters:

- JavaScript wraps block functions with a call frame, records `return` and
  implicit returns, and wraps thrown values at the `throw` line.
- Python emits a stack and a `call` step for each solution frame, pairs each
  `return`, and suppresses synthetic unwind returns after an exception.
- Ruby emits method frames and paired `call`/`return` steps from `TracePoint`,
  and uses `:raise` to suppress synthetic unwind returns on an exception.

Inferred conditions have `inferred: true` and a story suffix `(inferred)`, so
they never look like observed values. `src/trace-view.js` exports
`tracePanelState` with the shared states `empty`, `stale`, `unsupported`,
`error`, `truncated`, `no-change`, and `ready`. A stale source (edited after
recording) wins over all other states and sets `canStep: false`.

## v1 release gate still open

The six goldens and shared panel model pass, but JavaScript, Python 3, and
Ruby do not get a picker entry until:

1. U02 marks Trace `ready` for the language (today it is `limited`).
2. The app/extension parity run and the visual gate pass in a browser.

The coverage and panel checks run in Node; this page does not claim the
browser visual gate or extension parity has been run.
