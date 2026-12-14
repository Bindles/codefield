# Runtime registry (RUN05)

Card: **RUN05 — Establish runtime registry.** Every offered language needs a
checked provider, an availability reason, a documentation link and a recovery
path.

Status: the registry is the source for the language picker. Each row shows the
registry label, provider, availability, documentation link, reason and recovery
step. The `?runtime=<id>` handoff selects the language and saves the workspace
state and the draft. A plain page load after that restores the same language.

## Run it

```bash
node tools/runtime-registry-check.mjs
node --test tests/runtime-registry.test.js tests/runtime-picker.test.js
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

## Picker and reload

```bash
node tools/runtime-picker-check.mjs
npm run check:runtime-picker
```

The browser check opens `index.html?runtime=python` and
`index.html?runtime=csharp`, waits for the editor, and then loads the plain
Playground again. It checks the draft and the selected language after the
reload. It also opens the picker and compares every row with `RUNTIMES`: label,
availability, docs link, reason, recovery and the Playground link. Last, it
opens the picker at 390 px to show that the dialog fits the screen.

Result on 14 December: 80/80 checks at 1280, with the open dialog also checked at
390, and no console error on any load. Evidence is in
`.cache/qa/runtime-picker.json`.

## What it does not prove

- Whether a toolchain is installed on this machine. The picker asks
  `GET /api/execution/capabilities` after it opens and replaces the local row
  text with the answer for this computer.
- That a hosted provider is reachable now. The check makes no network call.
- That Elixir works elsewhere. It is export only until a runner is wired.

## Follow-up

1. Add the recovery text to the failed-run state instead of the generic retry
   line.
2. Repeat the check in RUN06 when a cold runtime or a blocked CDN must recover.

## Sources

- `app/languages.js:25-46` — browser worker branch and its timeouts.
- `app/languages.js:48` — Elixir export-only branch.
- `app/languages.js:62-76` — local first, then Rust Playground.
- `app/languages.js:78-105` — Compiler Explorer route and compiler ids.
- `server/execution.js:45` — `LOCAL_LANGUAGES`.
- `server/execution.js:39-40` — compile and run timeouts.
- `docs/WORKSPACE-READINESS.md` RUN-02 — the 11 entries and the remote warning.
- `docs/trust-boundaries.md` — which routes send source off the machine.
