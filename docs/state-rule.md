# One empty, error, and degraded-state rule (R02)

`app/status-message.js` is the one message shape for the seven states the
wired pages render: empty, loading, failed, offline, quota, stale, and
no-results. It is data-only: no DOM, no timers, no network. The unsupported
state and its U02 capability lookup were removed from the active table because
no wired page renders them; add them back only when a wired page needs them.

## Message shape

| Field | Meaning |
| --- | --- |
| `state` | One of `empty`, `loading`, `failed`, `offline`, `quota`, `stale`, `no-results`. |
| `surface` | Route that shows the message, such as `learn.html`. |
| `what` | What happened, in one short sentence. |
| `why` | Why it happened. A supplied cause is redacted and clipped. |
| `nextStep` | Plain advice that helps the learner recover. |
| `action` | The one main action: `{id, label, href?}`. |
| `escape` | One way out: a local link, usually Playground. |
| `keepsInput` | True when the main action must keep the learner's input. |
| `retry` | True when the main action is Retry. |
| `tone` / `live` | `info` / `warning` / `error`, and screen-reader urgency `polite` / `assertive`. |

Valid action IDs: `retry`, `wait`, `edit-query`, `open`, `create`. A link
action carries a local `href`; other actions call a surface handler by ID
through `performStatusAction(message, handlers)`.

## State rules

- **Empty:** one main action opens or creates the first item. The escape leaves
  the surface.
- **Loading:** main action is `Keep waiting`; escape leaves the surface.
- **Failed:** what happened is the same on every surface for the same failure.
  Main action is `Try again`; input stays in place.
- **Offline:** names the missing connection or local tool. Main action is
  `Try again`; input stays in place.
- **Quota:** says browser storage is full. Main action is `Try saving again`;
  input stays in place.
- **Stale:** says the result is from older code. Main action is `Run again`;
  input stays in place.
- **No results:** main action is `Edit search`; the search field keeps its
  current text.

Every state has one main action and one different way out. Every local `href`
points to a real app page.

## Retry keeps input

`performStatusAction` never clears input. A retry handler returns
`{ok: true, keptInput: true}`; a missing or throwing handler returns
`{ok: false, reason}` instead of breaking the page. When `message.keepsInput`
is true, the result reports `keptInput: true` unless the handler explicitly
returns `keptInput: false`.

## U05 run results

`statusFromRunResult(result, {surface, surfaceName, language})` maps a U05
run result:

- `error` → `failed`, with the first diagnostic cause and next action.
- `timeout` → `failed`, with “The run timed out.” and the timeout next step.
- `stale` → `stale`, with `Run again`.
- `unsupported` → `failed`, with the diagnostic cause and next action.
- `success` and `stopped` → `null`; they need no degraded-state message.

Legacy result objects pass through `normalizeRunResult` first, so every run
surface gets the same fields.

## Copy details

`copyDetailsText(message, {result, context})` writes plain text for a “Copy
details” action. It includes the message, U05 status/timing/trace ref, bounded
output, every diagnostic (including redacted raw text), and context fields.

All text passes through `redactText` before it is joined, then the joined text
passes through `redactText` again. Redaction removes:

- private keys, API keys, provider tokens, JWTs, bearer tokens, auth/cookie
  headers, password/secret values, and URL credentials;
- emails;
- Windows drive paths, UNC paths, and common private roots such as `/Users/`,
  `/home/`, `/root/`, `/tmp/`, and `/var/folders/`;
- terminal control characters and ANSI color codes.

Relative paths such as `src/app.js` and local links stay readable. Output is
bounded to 10,000 characters.

## Page adapter and adoption

`app/status-view.js` exports only `renderStatus`. It renders one message into a
host with the message text, one main action (`performStatusAction` with page
handlers or a local link), one escape link, and an optional redacted "Copy
details" action. Pages do not draw a second status shape.

Wired pages:

- **Learn (`app/learn.js` with `app/learn-path-picker.js`)** — failed
  lesson/content-pack load with Retry and Back to Playground; no-results in the
  path picker search with Edit search. Learn passes the shared status renderer
  to the picker's empty state.
- **Practice (`app/practice.js`)** — loading catalog and source, failed and
  offline catalog load, failed and offline problem load, stale run banner,
  no-results problem list, and empty saved-problems view.
- **Files (`app/projects.js`)** — empty tree, recent, pinned, and trash views;
  no-results file search; quota and storage write failures with recovery
  action; failed backup operations.
- **Playground (`app/app.js` with `app/index-deferred.tpl`)** — degraded
  `#execution-note` states (stale after an edit, failed run/runtime, offline
  runtime) render the shared message with a Retry/Run again action. Normal
  start, stop, reset, and idle notes stay short plain text.

Remaining gaps: other routes keep their local dialogs or plain text until
their surface cards adopt the adapter. The journey browser check now asserts
the Playground stale note, and it ran and passed on 23 December 2026 against
a local server at `http://127.0.0.1:8765` started with `CODEFIELD_PORT=8765
node server.js` after `npm run build`. The Playground step passed 7 browser
checks, including `Playground note uses the shared status message`
(`stale | Run again | ./problems-v2.html?mode=problem`), and the whole
browser journey passed 6/6 steps with 0 console errors and 0 failed local
requests. The failed and offline Playground notes were not clicked in the
browser, and other R02 states, quota and migration states, and visual review
remain open.

## Verification and honest status

`node tools/status-rule-check.mjs` runs a seeded model check and writes
`.cache/qa/status-rule.json`. It builds messages only for the four wired pages
and the states they render: Playground (failed, offline, stale), Learn
(no-results, failed), Practice (stale, loading, failed, offline, empty,
no-results), and Files (failed, quota, no-results, empty) — 15 seeded messages
across 4 pages and 7 states, not the old 19-route × 8-state matrix. It checks
the message shape, a working main action, a local escape target, the retry
input rule, U05 result mapping, the same failure text on the wired pages, and
redacted copied details. It fails if the wired page list drifts from the seeded
states, and it reads the actual `renderStatus()` `state` values from the page
sources and fails when they do not match the seeded map.

The check is a model-level seed. It does not open a browser. It scans each
page's `data-modules` imports through `app/status-view.js` and records the
pages that use `app/status-message.js` (Playground, Learn, Practice, and Files
at this writing), with `browserTested: false`. Browser console, visual state,
and rendered action checks remain open.

Tests: `node --test tests/state-rule.test.js`.
