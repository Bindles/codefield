# Trust boundaries (SEC01)

Card: **SEC01 — Draw trust boundaries.** Map code, book, key, extension and storage data flows with a threat, a mitigation and an owner per boundary.

Status: mapped and machine-checked on 14 December 2026. The checker found **0 secret-shaped values** in 830 shipped files, **41 outbound URL references across 8 hosts**, and **0 hosts outside the reviewed list**. This is a design audit, not a penetration test.

Run the checks:

```bash
node tools/trust-boundaries.mjs
node --test tests/trust-boundaries.test.js
```

Evidence: `.cache/security/trust-boundaries.json`. The tool prints `file:line` and never the value of a key.

## Summary

| # | Boundary | Data that crosses | Trust | Owner |
|---|---|---|---|---|
| 1 | Local code execution | Program source, stdin, output | Untrusted code, local machine | Runtime |
| 2 | Hosted compilers | Full program source, public | Third party | Runtime |
| 3 | AI providers and keys | Prompt, workspace context, key | Third party + secret | Security |
| 4 | Book and problem import | PDF, EPUB, Markdown, HTML, pasted text | Untrusted content | Security |
| 5 | LeetCode extension | Page text, editor value, drafts | Untrusted page, privileged panel | Security |
| 6 | Browser storage | Drafts, versions, settings, tokens | Same origin only | Data |
| 7 | Account sync | Drafts, versions, email, session | Opt-in, remote | Data |
| 8 | Documentation reader | Public docs HTML | Untrusted remote HTML | Security |
| 9 | Display and LAN companion | Source, output, tokens | Trusted LAN only | Ops |

Named people are not assigned in this repository. The owner column uses the card roles; a release needs a named owner for each row.

## 1. Local code execution

**Data.** The program source and its output. Code runs on the user's computer.

**Threat.** Malicious code in the editor escapes into the host. There is no sandbox at this layer: `server/execution.js:1-5` says the runner "is not a sandbox: code runs with the user's OS permissions". A hostile local page could also call the API.

**Mitigation.** The execution routes accept loopback requests only: `server/api.js:43-45` (address check), `server/api.js:275-280` (403 for both routes). The local server binds to `127.0.0.1` by default (`server.js:30-36`). Request bodies are capped at 1 MB (`server/api.js:41`, `:80-96`). Compile and run timeouts are 20 s and 10 s (`server/execution.js:41-42`). `/api/` requests with a foreign `Origin` get 403 (`server.js:155-157`). The browser also runs interpreted languages in a worker.

**Residual.** The loopback check trusts the socket address. Any process on the same computer can call the API, because it has no user token. A LAN run (`--lan`) prints a warning and is opt-in. This boundary needs a named owner before a public release.

## 2. Hosted compilers

**Data.** The full program source, sent to `play.rust-lang.org` (Rust) and `godbolt.org` (C, C++, C#, Java, Go, Crystal).

**Threat.** Source leaves the machine to a third party that may log it. A redirect could send it further.

**Mitigation.** Local toolchains are tried first for Rust, C, C++ and Go (`app/languages.js:62-66`). Remote calls set a 45 s timeout and no credentials (`app/languages.js:72-84`). The same fallback exists in the Playground (`app/app.js:1663`, `:1669`). The browser uses `redirect:'error'` and `credentials:'omit'` for model calls (`app/ai-client.js:49`); the compiler calls use the default fetch mode, so a redirect is followed.

**Residual.** The remote services are a real data exit. The UI must say that the code is sent. Compiler Explorer and the Rust Playground keep their own logs; this repository cannot audit them. Owner: Runtime. Card RUN05 must document availability and fallback.

## 3. AI providers and keys

**Data.** The question, selected code or workspace context, and the provider key. Providers: Gemini (`generativelanguage.googleapis.com`), the free public rotation (`api.free.ai`, `api.apiaifree.com`, `api.apillmfree.com`, `text.pollinations.ai`, `api.kilo.ai`; `app/free-ai.js`), an OpenAI-compatible local server (`app/ai-client.js:10-15`), or the server-side model (`/api/ai/*`).

**Threat.** A key leaks through storage, a screenshot, a log, an error message, or a prompt that carries private code. A hostile provider URL could exfiltrate data.

**Mitigation.** A key moved from `localStorage` to `sessionStorage` on load and is deleted from the saved settings (`app/ai.js:58-63`). Keys are read per tab and per provider (`app/ai.js:255-264`). Model calls send no cookies and no redirect target (`app/ai-client.js:49`). Error text has the key and the `Authorization` value replaced by `[redacted]` (`app/ai-client.js:59-61`). The server only accepts loopback or private-network model addresses (`server/providers.js:6-18`, `:64-78`). The keyless free routes are labelled and rotate when one is slow, rate-limited or fails (`app/free-ai.js`, `app/free-ai-rotate.js`); every route sends no key, cookie or redirect target, and the free rotation still starts with **Include code** off. Ambient server AI needs no browser key and selects only local providers (`server/ai-orchestrator.js:177-186`).

**Residual.** `sessionStorage` is readable by any script on the same origin, so one XSS defeats this boundary. The key reaches the provider directly from the browser; there is no proxy. The free public services see the prompt; each route is a third party outside this repository. Owner: Security. Cards SEC04 and AI01 cover redaction and informed consent.

## 4. Book and problem import

**Data.** A local PDF, EPUB, Markdown, HTML or text file; a URL for a practice statement; pasted text.

**Threat.** Imported markup runs script, an image request leaks the reader's address, or a hostile page drives the app.

**Mitigation.** Imported HTML is parsed into an inert `<template>`; scripts never run (`app/book-parser.js:269-272`). Remote problem pages are parsed the same way, and `script,style,nav,footer,header,noscript,template` are removed before text is read (`app/problem-set.js:37-40`). Reusable prose goes through `sanitizeHtml` before `innerHTML` (`app/content-pack-maker.js:44`, `app/sanitize.js:1-31`). Model output goes through `renderMarkdown`, which escapes first (`app/markdown.js:1-3`). A Gemini guide is sent only when the user chooses that provider and enters a key; the local guide sends nothing (`app/book-studio.js:413-420`). The import path treats the PDF as data, not instructions: the system prompt says to ignore embedded instructions (`app/problem-set.js:34-37`).

**Residual.** The sanitizer is allowlist-based but hand-written; it does not parse HTML, so a future tag or attribute needs a new test. PDF text extraction and OCR quality are outside this card. Owner: Security with Learning.

## 5. LeetCode extension

**Data.** The problem statement and examples from the page, the editor value, drafts, and optionally the program source for a remote compile.

**Threat.** A privileged panel reads a page controlled by a third party, or the page reaches panel privileges.

**Mitigation.** The manifest asks for `https://leetcode.com/*` only, plus optional `play.rust-lang.org` and `godbolt.org` (`leetcode-extension/manifest.json`). The sandbox policy is `default-src 'none'; connect-src 'none'`, so the runner cannot call the network (`manifest.json`, `content_security_policy.sandbox`). Remote compile hosts are requested at use time (`leetcode-extension/panel.js:399-401`). Page text is parsed in a template and only text crosses (`leetcode-extension/launcher.js:42-46`); the GraphQL read stays same-origin (`launcher.js:30`). The panel writes drafts with a quota message instead of a false success (`panel.js:52`). The checker verifies the host list and the sandbox policy; both pass.

**Residual.** The panel uses `chrome.scripting.executeScript` in the page's MAIN world to reach the editor (`panel.js:231`). The extension is bound to the page's DOM and can break when LeetCode changes. The live page was not exercised in this audit. Owner: Security. Card SY05 covers handoff.

## 6. Browser storage

**Data.** Playground drafts and versions, Practice drafts and attempts, Files library, settings, the sync session, and the chat history.

**Threat.** A quota failure loses work, one surface copies over another, or a token stays after sign-out.

**Mitigation.** The storage layer verifies writes and reports failure in Files (`app/workspace-library.js:387-406`; see `docs/writer-audit.md`). The session key is removed on sign-out (`app/account-sync-api.js:146-150`). The checker finds no secret in shipped code; the Supabase anon key is public by design (`app/account-sync-config.js:1-10`) and row-level security enforces ownership (`supabase/migrations/202612130001_account_sync.sql`).

**Residual.** Four false-success paths remain on other surfaces; FS05 ranked them and FS06 owns the fix. Tokens in `localStorage` are exposed to same-origin script. Owner: Data.

## 7. Account sync

**Data.** Playground drafts and versions, email address, session tokens.

**Threat.** Work leaves the machine without clear consent, or one account reads another account's rows.

**Mitigation.** Sync is off until sign-in; the dialog says work stays in this browser until then (`app/account-sync.js:61-67`). The client sends the publishable key as `apikey` and the user token as `Bearer` (`app/account-sync-api.js:171-175`). Request bodies are capped at 100 items per push. Row-level security and a last-write-wins function live in the migration. Session refresh runs at `account-sync-api.js:212`; sign-out runs at `:357`.

**Residual.** The service is a third party (Supabase). Deletion, retention and cost are not documented yet; card SY03 owns that decision. Owner: Data.

## 8. Documentation reader

**Data.** A public documentation page fetched by the local server and shown in the app.

**Threat.** Server-side request forgery, script from a docs page, or a redirect to an unlisted host.

**Mitigation.** A fixed host allowlist (`server/docs.js:10-23`), HTTPS only, no credentials and no custom port (`:30-40`). Redirects are manual and each hop is re-checked (`server/docs.js:240-273`). Scripts, styles, frames, forms, event handlers and inline styles are removed, and links are rewritten (`server/docs.js:161-239`). Responses are capped at 2.5 MB with a 15 s timeout.

**Residual.** The sanitizer is regex-based; a new page structure can expose chrome or miss a handler. The reader is a local convenience, not a security product. Owner: Security.

## 9. Display and LAN companion

**Data.** Source, output and pairing tokens between the workspace and a second screen.

**Threat.** Anyone on the LAN joins a session or reads the stream.

**Mitigation.** LAN mode is opt-in (`server.js:29-36`) and prints a warning. Sessions use a 12–64 character hex id and a token; the host token is needed to close a session (`server/api.js:192-215`). Display routes check the token (`server/api.js:199-213`).

**Residual.** No transport encryption beyond HTTP. Use it only on a trusted network, as the start-up message says. Owner: Ops.

## What the checker covers

`node tools/trust-boundaries.mjs` scans 830 files under `app/` and `leetcode-extension/`:

- **Secrets.** OpenAI, Google, GitHub, AWS, Stripe and private-key shapes, plus JWTs whose payload role is `service_role`, plus `process.env.*SERVICE_ROLE*` in browser code. Result: **0**. The public Supabase publishable key is not flagged.
- **Egress.** Literal `fetch()` targets and base-address constants, classified as local, reviewed egress, account or reserved. Result: **41 references, 8 distinct hosts, 0 unknown**. The hosts are the local server, Rust Playground, Compiler Explorer, Gemini, the free public AI, Supabase, and two reserved test names.
- **HTML sinks.** 202 `innerHTML` assignments, 23 guarded by `sanitizeHtml`, `escapeHtml` or `renderMarkdown`, 124 unproven by the line scanner. The unproven list is a review queue: most are multi-line static UI strings the scanner cannot prove. Model, book and imported content all pass a guard; the three highest-risk sinks were read by hand for this report.
- **Extension manifest.** Host list, content-script scope, optional hosts and the sandbox policy. Result: **0 hard findings, 0 review items**.

Tests: `tests/trust-boundaries.test.js` has 12 cases, one per rule plus a false-positive case for prose and for the publishable key.

## Gaps

- No penetration test, no live LeetCode page, and no hostile PDF or EPUB was executed.
- The extension's MAIN-world script and the remote compilers were not exercised.
- The HTML-sink scanner is line-based; it does not follow a variable to its source.
- The local runner has no OS-level sandbox and no per-user token. This is the largest residual risk in the map.
- Named owners are still missing for every row.
