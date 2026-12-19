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

`app/status-message.js` and `app/run-output.js` use the narrow result core.
The bundled Playground, Practice, and Learn pages still build legacy result
objects and use `run-lifecycle.js` events, so U05 is not surfaced yet.
The frozen state machine and compatibility barrel were removed, along with the
unused diagnostics bundle.
