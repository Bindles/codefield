# Minimize sensitive data (SEC04)

Card: **SEC04 · Minimize sensitive data.** Confirm exports, diagnostic bundles,
logs and opt-in measurements omit keys, source and personal paths by default.

Status: reviewed and hardened on 17 December 2026. One live leak was found and
fixed (a Go panic printed the absolute cache path with the user name). A shared
redactor, a safe diagnostic bundle builder and an automated check now guard the
same rules.

## What leaves the app

| Surface | When | Contains by default | Omits by default |
| --- | --- | --- | --- |
| Backup file (`app/backup.js`) | User clicks export | Allowed `codefield.*` storage values (the learner's own work and chat) | Credential-shaped keys (`session`, `token`, `secret`, `api_key`, `connection`, `password`, `credential`, `auth`, `display_remote`), `apiKey` inside `codefield.ai.settings.v1` (stripped), non-`codefield.` keys, IndexedDB books/source, display pairing. The backup lists what it excludes. |
| Files export (`exportLibrary`) | User clicks export | The learner's files and version history; Trash is stripped | Keys, account data, filesystem paths |
| Share snapshot (`app/share-snapshot.js`) | User copies a snapshot link | `{v, language, code, step, at}` only, in the URL hash; never sent to a server | Every other field (extra keys are dropped) |
| Account sync | Only after opt-in sign-in | Drafts and versions the user chooses to sync | Keys (keys never enter the library data) |
| Diagnostic bundle (`app/diagnostics.js`, new) | Built locally; nothing is sent | App version/build, route (query and hash stripped), error name/message/stack (redacted), storage counts, environment (UA, platform, language, viewport, online), short steps (redacted) | Source code, workspace file listings, keys, tokens, emails, home paths, request bodies, query values, account/book/display data. `omitted` lists this. |
| Server logs | Server events | Startup lines (URL, port, model endpoints), redacted error text | Raw error objects, request bodies, keys, source, home paths |
| Local compiler output (`/api/execution/run`) | Every local compile/run | Program output and diagnostics with relative file names (`main.rs:3:5`) | Cache/temp/home paths, keys, emails |
| Opt-in measurements | None in shipped code | — | A scan of 507 shipped app files found 0 analytics, beacon or tracking calls. |

## Redaction rules (`app/redact.js`)

`redactSensitiveText(text, {paths = true})` masks:

- **Keys and tokens:** OpenAI/Anthropic `sk-…`, Google `AIza…`, GitHub
  `ghp_/gho_/ghu_/ghs_/ghr_/github_pat_…`, Slack `xox…`, AWS `AKIA…`, JWTs
  (`eyJ….….…`), `Bearer`/`Basic` values, private key blocks,
  `name=value` / `name: value` pairs whose name contains `apiKey`, `apikey`,
  `token`, `secret`, `password`, `authorization` or `cookie`, and query
  parameters `key`, `api_key`, `apikey`, `token`, `access_token`, `secret`,
  `password`, `auth`, `code`.
- **Email addresses** → `<email>`. `maskEmail()` keeps the first letter and the
  domain for log lines (`a***@example.com`).
- **Home paths:** `C:\Users\<name>`, `C:/Users/<name>`, `/Users/<name>`,
  `/home/<name>`, `Documents and Settings\<name>` → `<home>`.
- Normal compiler text, relative file names and line/column numbers stay
  readable.

## Diagnostic bundle (`app/diagnostics.js`)

`buildDiagnosticBundle(input, options)` accepts only whitelisted fields; unknown
keys (including `code`, `files`, `apiKey`, raw `source`) are dropped. Defaults:

- `error.message` and each stack line pass `redactSensitiveText` (first 12
  lines, 600/300 characters).
- `storage` keeps numeric counts only (`entries`, `files`, `folders`,
  `versions`, `bytes`, `quotaBytes`, `availableBytes`).
- `app.route` drops `?query` and `#hash`.
- `steps` are limited to 8 redacted lines.
- `includeSource: false` (default). With `true`, `source` is added with
  `characters`, `lines`, a 20,000-character `text` and `truncated`; secrets and
  paths inside it are still redacted.
- `includePaths: false` (default). With `true`, home paths stay in error text;
  keys and emails are still masked.

`formatDiagnosticText(bundle)` returns pretty JSON for a local copy action.
OPS04 wires the UI; nothing here transmits data.

## Server changes

| File | Change |
| --- | --- |
| `server/execution.js` | `scrubExecutionText()` replaces the cache root and build directories with `<work>`, temp run directories with `<tmp>`, the cache root with `<local>`, then applies `redactSensitiveText`. It runs on stdout, stderr, diagnostics (message, file, help) and the warm-cache error text. |
| `server/api.js` | 500 errors are logged through `redactSensitiveText(stack)`; API error responses (execution, problem packs, docs, SSE stream errors, catch-all) are redacted. |
| `server.js` | The API catch-all log uses `redactSensitiveText`. |
| `server/account.js` | Account-store and email-delivery error logs are redacted; the loopback sign-in console line masks the email (`a***@example.com`). |

### Live leak found and fixed

Before the fix, a Go panic returned the absolute staging path to the browser:

```
main.main()
	C:/Users/<name>/OneDrive/Documents/.../.cache/execution/build-UDdJXK/main.go:3 +0x25
```

After the fix, the same request through the live API returns
`<work>/main.go:2` and the response contains no home, cache or temp path.

## Opt-in measurements

- The repository ships no analytics, beacon or tracking code: the check scans
  all 507 shipped `app/**/*.html|js` files (excluding vendor, UI-history
  captures, roadmap and generated route bundles) for Cloudflare Insights,
  Google Analytics/GTM, Plausible, `sendBeacon`, Mixpanel, Segment, PostHog and
  Hotjar: **0 hits**.
- The hosted deployment behind Cloudflare showed a Cloudflare Web Analytics
  beacon (`static.cloudflareinsights.com/beacon.min.js`) in an earlier deployed
  probe recorded at `.cache/perf/deployed-load-run1.json`. That script is added
  by the host, not by this repository. **Decision for release:** turn host
  analytics off, or document it as a host-level measurement outside the app's
  opt-in rule.

## Run it

```bash
node --test tests/sensitive-data.test.js
node tools/sensitive-data-check.mjs http://127.0.0.1:8765
```

The check needs the local server at `http://127.0.0.1:8765` (pass a URL or set
`CODEFIELD_URL`). It writes `.cache/security/sensitive-data.json` and exits 1 on
any failure.

## Measured result

Run on 17 December 2026, Node v26.13.0, local server
`http://127.0.0.1:8765`.

| Suite | Result |
| --- | --- |
| `node --test tests/sensitive-data.test.js` | **8/8 pass** |
| `node tools/sensitive-data-check.mjs http://127.0.0.1:8765` | **18/18 pass** |

What passed in the check:

- Redaction masks keys, tokens, email and home paths; ordinary compiler text is
  unchanged.
- The diagnostic bundle omits source listings, keys, email and home paths by
  default; route drops query values; unknown fields are dropped; storage keeps
  counts only; opt-in source is included only when asked and stays redacted.
- Backup export omits keys, sessions and unrelated keys, keeps the learner
  library and lists excluded IndexedDB data.
- Live API: a Go panic returns `<work>/main.go` (no cache path), the execution
  response has no home/project/temp path, and an invalid execution request
  returns a clean 400 error.
- 0 server console calls log a raw error value; `server.js`, `api.js`,
  `account.js` and `execution.js` import the redactor.
- 507 shipped app files scanned: 0 analytics/beacon/tracking hits.

Related existing suites re-run green: `tests/server.test.js`,
`tests/execution-local.test.js`, `tests/execution-cache.test.js`,
`tests/account-sync.test.js`, `tests/backup.test.js` (37 pass, 3 skipped
compiler-gated, 0 fail).

## Files

| File | Change |
| --- | --- |
| `app/redact.js` | New: `redactSensitiveText`, `redactHomePaths`, `maskEmail`. |
| `app/diagnostics.js` | New: `buildDiagnosticBundle`, `formatDiagnosticText`, `DIAGNOSTIC_OMITTED`. |
| `server/execution.js` | `scrubExecutionText` and redacted output/diagnostics. |
| `server/api.js` | Redacted error logs and API error responses. |
| `server.js` | Redacted API catch-all log. |
| `server/account.js` | Redacted account logs; masked email in the console sign-in line. |
| `tests/sensitive-data.test.js` | New: 8 Node tests. |
| `tools/sensitive-data-check.mjs` | New: 18 live/static checks and evidence JSON. |
| `docs/sensitive-data.md` | This document. |

## What is still open

- `app/diagnostics.js` has no UI trigger yet. OPS04 ("Provide local diagnostics")
  shows or copies the bundle and supplies trace ID, version and recovery steps.
- Hosted Cloudflare Web Analytics is injected by the host, not the repo; it needs
  a release decision (turn off or document).
- Account sync (opt-in) sends drafts to Supabase; retention and deletion belong
  to SY03.
- The loopback-only console sign-in fallback prints the one-time six-digit code
  in the local server window by design (it is the delivery channel there; the
  code expires in 10 minutes and only a hash is stored). Email is now masked.
- Redaction is pattern-based: a new key format or path style needs a new rule
  and fixture. HTML sanitisation for imported content is SEC03, not this card.
- The diagnostic bundle is covered by Node tests and the check tool, not a
  browser UI probe (no UI exists yet).
