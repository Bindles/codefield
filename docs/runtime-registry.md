# Runtime registry (RUN05)

Card: **RUN05 — Establish runtime registry.** Every offered language needs a
checked provider, an availability reason, a documentation link and a recovery
path.

Status: registry data and a checker are in place and pass against the current
source. The editor does not read the registry yet; wiring it into the language
picker is the follow-up at the end of this page.

## Run it

```bash
node tools/runtime-registry-check.mjs
node --test tests/runtime-registry.test.js
```

The check reads `app/index.html`, `app/languages.js` and `server/execution.js`.
It needs no browser, server or network. It writes
`.cache/qa/runtime-registry.json` and exits non-zero on any error.

## The 11 records

| Language | Provider | Available | Leaves the machine | Timeout |
| --- | --- | --- | --- | --- |
| Ruby | ruby.wasm worker | always (browser) | never | 10 s run, 60 s start |
| Python | Pyodide worker | always (browser) | never | 10 s run, 60 s start |
| JavaScript | native module worker | always (browser) | never | 10 s run, 60 s start |
| Rust | local `rustc`, then Rust Playground | when `rustc` is installed | on fallback | 45 s |
| C | local `gcc`, then Compiler Explorer | when `gcc` is installed | on fallback | 45 s |
| C++ | local `g++`, then Compiler Explorer | when `g++` is installed | on fallback | 45 s |
| Go | local `go`, then Compiler Explorer | when `go` is installed | on fallback | 45 s |
| C# | Compiler Explorer (`dotnet`) | when online | always | 45 s |
| Java | Compiler Explorer (`javac`) | when online | always | 45 s |
| Crystal | Compiler Explorer (`crystal`) | when online | always | 45 s |
| Elixir | none | export only | never | – |

Each record also carries a documentation URL and a recovery step. The data is in
`app/runtime-registry.js`; the source field on every record points at the code
that runs it.

## What the checker proves

- The 11 option values in `#language` match the registry exactly, with no missing
  or extra language.
- Every record has all fields, a known provider, a known availability value, a
  known leaves-machine value, two finite timeouts and at least one source.
- Every documentation URL is `https` with a real host and a path.
- Browser records appear in the worker branch of `app/languages.js`.
- Local records appear in `LOCAL_LANGUAGES` in `server/execution.js`, and the
  server does not list a local language the registry does not classify.
- Hosted records name a host that `app/languages.js` actually calls.
- Export-only records have an export-only branch in `app/languages.js`.
- Every `file:line` source points at a file that exists and a line inside it.

## What it does not prove

- Whether a toolchain is installed on this machine. That is a runtime question:
  `GET /api/execution/capabilities` answers it, and the answer changes per
  computer.
- That a hosted provider is reachable now. The check makes no network call.
- That Elixir works elsewhere. It is export only until a runner is wired.
- That the picker explains any of this to the learner. It does not yet.

## Follow-up

1. Import `RUNTIMES` in the Playground and Practice language pickers, and show
   the provider and direction (local or hosted) beside the language name.
2. Read `/api/execution/capabilities` on load and replace
   `when-toolchain-installed` with the real availability for that machine.
3. Add the recovery text to the failed-run state instead of the generic retry
   line.
4. Repeat the check in RUN06 when a cold runtime or a blocked CDN must recover.

## Sources

- `app/languages.js:25-46` — browser worker branch and its timeouts.
- `app/languages.js:48` — Elixir export-only branch.
- `app/languages.js:62-76` — local first, then Rust Playground.
- `app/languages.js:78-105` — Compiler Explorer route and compiler ids.
- `server/execution.js:45` — `LOCAL_LANGUAGES`.
- `server/execution.js:39-40` — compile and run timeouts.
- `docs/WORKSPACE-READINESS.md` RUN-02 — the 11 entries and the remote warning.
- `docs/trust-boundaries.md` — which routes send source off the machine.
