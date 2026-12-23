# One run result and diagnostics contract (U05)

`app/run-result.js` defines the active result object and diagnostic shape used
by status and output code. Small text helpers live in `app/run-text.js`. Both
modules are data-only: no DOM, no timers, no network. `app/run-output.js` and
`app/status-message.js` import `app/run-result.js` directly.

## Result object

| Field | Meaning |
| --- | --- |
| `revision` | Source revision the run started from. It is `rev-` plus a stable hash, or the revision the caller supplies. |
| `status` | `success`, `error`, `timeout`, `stopped`, `stale`, or `unsupported`. |
| `output` | Program output as text. A successful value-only result uses the value as text. |
| `diagnostics` | Ordered list of diagnostics. Always an array. |
| `timing` | `{startedAt, finishedAt, durationMs}`. Missing timestamps are `null`; `durationMs` is a non-negative integer. |
| `traceRef` | Optional trace ID, or `null`. |

`normalizeRunResult(raw, options)` accepts legacy worker results (`ok`,
`output`, `stderr`, `error`, `errorInfo`, `diagnostics`, `official`,
`timedOut`, `stopped`, `unsupported`, `traceRef`) and returns the result.
Options: `revision`, `sourceText`, `language`, `status`, `startedAt`,
`finishedAt`, `now`, `traceRef`.

`runPageCall(call, options)` runs one page call (`call({signal})`) and returns
that normalized result: a thrown error becomes an `error` result with its
message, and an aborted signal becomes `stopped`. Pages show the status line
with `runStatusText(result)` from `app/run-text.js` and the output with
`runOutputParts(result)` or `renderRunOutput(...)` from `app/run-output.js`.

## Diagnostic shape

Every diagnostic has the same fields, even when a value is unknown:

| Field | Meaning |
| --- | --- |
| `line` | Positive line number, or `null`. |
| `column` | Positive column number, or `null`. |
| `severity` | `error`, `warning`, or `note`. |
| `cause` | Plain description of what went wrong. |
| `nextAction` | One plain action to try next. It uses the compiler help when one exists. |
| `raw` | The tool or runtime text behind the diagnostic. |
| `file` | File name or empty string. |
| `code` | Compiler or rule code, or empty string. |
| `help` | Help text, or empty string. |

Inputs may be structured diagnostics, official compiler issues, structured
runtime `errorInfo`, or raw error text. JavaScript, Python, and Rust errors all
pass through the same shape. `formatRunDiagnostics(list)` renders the list as
plain text.

## Adoption status

`app/status-message.js`, `app/run-output.js`, Ruby Trail, the Playground, and
Practice use the narrow result core. The Ruby Trail Run button calls
`runPageCall` around `runProgram`, shows `runStatusText(result)`, and prints
`runOutputParts(result)`. The Playground wraps each manual run outcome
(worker result, worker failure, compiled result, startup failure, timeout, and
stale result) with `withRunContract(result, options)`, so the history card
keeps its legacy display fields and also carries `result.contract` with the
canonical `status`, `revision`, `output`, `diagnostics`, `timing`, and
`traceRef`. Practice wraps every manual and live lifecycle outcome (passed
examples, wrong-answer run, program fallback, thrown failure, timeout,
stopped result, and stale shape) with `withRunContract`, so its lifecycle
records carry the same contract beside the legacy fields. A wrong answer stays
`success` because the program executed; its verdict stays in the output and
result text. Stale results keep the previous output and emit no error
diagnostic. Learn wraps its checkpoint lifecycle outcomes, lesson lab Run and
Check results, and lesson snippet runs with `withRunContract`, so those run
paths carry the same contract beside the legacy fields. Voice wraps its
preview and manual outcomes (JS runner, browser run, thrown failure, and
settle result) with `withRunContract`, and Book Studio's code lab wraps run,
trace, thrown failure, and stale outcomes. Every run surface named in U05 now
carries the shared contract beside its legacy display fields. Honest gap: no
browser run was done in this pass, so the rendered Voice and Book Studio states
are not browser-verified. The frozen state machine and compatibility barrel
were removed, along with the unused diagnostics bundle.
