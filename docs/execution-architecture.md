# Execution architecture

Codefield has two execution paths:

1. **Browser workers** for Ruby, Python and JavaScript. These keep values alive for the method explorer and trace tools.
2. **Compiled execution** for Rust, C, C++, C#, Java, Crystal and Go. The browser first asks the local server for an installed toolchain. Rust, C, C++ and Go use that toolchain when it is present. Otherwise the existing remote service is used: the Rust Playground for Rust and Compiler Explorer for the rest.

This document covers the compiled path. The local provider is a speed and feedback improvement, not a security boundary. Successful local builds are cached, so running the same program again skips the compiler.

## Local provider

The server exposes two loopback-only routes:

```text
GET  /api/execution/capabilities
POST /api/execution/run
```

`capabilities` reports the compilers found on this machine. Results are cached for 60 seconds and are also cached by the browser, so a missing local server adds at most one short probe to a compiled run.

```json
{
  "provider": "local",
  "sandbox": false,
  "providers": [
    {"language": "rust", "label": "Rust", "tool": "rustc", "version": "rustc 1.97.1"}
  ]
}
```

`run` accepts:

```json
{"language": "rust", "code": "fn main() { println!(\"hi\"); }"}
```

and returns one bounded result:

```json
{
  "ok": true,
  "provider": "local",
  "language": "rust",
  "tool": "rustc",
  "phase": "run",
  "exitCode": 0,
  "output": "hi\n",
  "stderr": "",
  "error": "",
  "diagnostics": [],
  "outputLimited": false,
  "errorLimited": false,
  "cached": false,
  "compileMs": 261,
  "durationMs": 261
}
```

On a compile failure, `phase` is `compile`, `ok` is false, `stderr` contains the compiler's own text, and `diagnostics` contains the parsed subset:

```json
{
  "severity": "error",
  "message": "cannot find value `missing` in this scope",
  "file": "main.rs",
  "line": 2,
  "column": 20,
  "help": ""
}
```

The browser maps a failed local compile to `error` (not `stderr`) so the existing output renderer shows the diagnostics once. The raw compiler text remains available for a future inline diagnostic UI, and the structured list can drive line markers later.

### Providers

| Language | Compiler | Notes |
| --- | --- | --- |
| Rust | `rustc` | `--edition=2021`, debug build, no Cargo dependencies |
| C | `gcc` | `-std=c17` |
| C++ | `g++` | `-std=c++20`; the playground's `main()` wrapper is applied before sending |
| Go | `go` | `go build` of a temporary `main.go`; no modules or third-party packages |

C#/Java/Crystal remain remote until a local invocation and dependency story is designed. Adding one should implement the same provider contract rather than adding another browser fetch branch.

### Limits

- Source: 200,000 bytes.
- Captured stdout and stderr: 200,000 characters each.
- Compile: 20 seconds.
- Run: 10 seconds.
- Each run gets a fresh temp directory, removed afterwards.
- The child receives a reduced environment: path/runtime variables only, never API keys or the server's full environment.
- Requests are accepted only from loopback and pass the server's existing same-origin check.

### Warm build cache

Compiling dominates a cold local run, so successful builds are kept in a content-addressed cache on disk:

- Key: language, compiler identity (`rustc --version`, `gcc --version`, and so on), platform, flags and the exact source text.
- Location: `.cache/execution/` by default; `CODEFIELD_EXECUTION_CACHE` overrides it.
- Reuse: a hit skips the compiler entirely and starts the cached binary. The program still runs from a fresh temporary working directory, so a program that writes files starts clean.
- Identity: the compiler version is part of the key, so a toolchain upgrade cannot serve a stale binary. Failed compiles are never cached.
- Bounds: 256 MB or 400 entries, trimmed oldest-first after a build. Staging directories left by an interrupted build are removed by the same pass.
- Metrics: `executionCacheStats()` reports entries, bytes, path and limits; run results carry `cached` and `compileMs`.

`server.js` calls `warmExecution()` 2.5 seconds after it starts listening. That compiles one small known program per installed toolchain, so the compiler has loaded its metadata and the cache holds an entry before the first real run. `CODEFIELD_WARM_EXECUTION=0` skips it.

Measured on the development machine (Windows, `rustc 1.97.1`, gcc/g++ 16.2.0, Go 1.27.4), first run versus cached run of the same five-line program:

| Language | Cold | Cached |
| --- | --- | --- |
| Rust | 312 ms | 13 ms |
| C | 163 ms | 18 ms |
| C++ | 392 ms | 13 ms |
| Go | 229 ms | 13 ms |

These are end-to-end server timings from one machine, not compiler-only timings. The key includes the source, so a different program still pays the cold compile; the win applies to repeated runs of the same program, which is the common case while iterating and teaching.

### What this is not

Local code runs with the user's OS permissions. It can read files the user can read, open network connections, and consume CPU or memory. The timeouts and output caps stop runaway output; they do not contain a malicious program. There is no filesystem jail, network namespace, memory cap or container. Do not describe local execution as a sandbox.

For untrusted code, the next architectural step is a disposable, resource-limited worker (container, microVM or dedicated remote service), not a longer timeout. The current provider is appropriate for a developer running their own examples on their own machine.

## Browser flow

`app/local-execution.js`:

1. Fetches `/api/execution/capabilities` and caches a successful provider list for 60 seconds. A failed probe is retried after 10 seconds, so starting the local server later does not need a page reload.
2. Returns `null` when the requested language is unavailable, the route is missing, the server returns a 5xx, or the browser is not talking to a local server.
3. Returns a normal `{ok, output, stderr, error, value}` result when the local run succeeds or fails to compile.
4. Falls back to the existing remote provider only on `null`.

Results keep `cached` and `compileMs`. `app/run-pipeline.js` normalizes the diagnostics list to at most 20 entries, and `app/app.js` shows them as compact `file:line:column` lines in the failed run entry. A compiler failure with real compiler output shows one compiler block. Repeated summaries, compiler banners, build footers, and error-count lines are removed. Structured-only compiler records and runtime failures keep their details collapsed until the reader asks for more. Successful results and failures without diagnostics render as before.

`app/languages.js` prepares Rust/C++ wrappers once, tries the local provider for Rust/C/C++/Go, then uses the existing remote request. `app/app.js` uses the same local client for the Rust `compileProgram` path so the wrapper toggle and remote fallback stay consistent.

The user-facing note now says local toolchain when installed, remote otherwise.

## Later: a Rust runner host

The cache removed repeated compiles. The next performance step is to make the local provider a long-lived service instead of spawning a process for every run. A Rust host is a good fit for a single long-lived process that can:

- Read and write the same cache directory the Node runner uses, so moving hosts keeps builds warm.
- Precompile stable harnesses and link user snippets into them where the language allows it.
- Supervise compiler and program processes with a consistent timeout/output/resource policy.
- Parse compiler output into the diagnostic model above and add source spans.
- Hold a compiled program's process warm for input-driven runs, which the one-shot binary model cannot do.
- Expose the same JSON contract, so the browser does not change when the host moves from Node to Rust.

Measure before claiming a win: cold compile, warm compile, cached executable, program runtime and remote round-trip are separate numbers. A cache hit is only valid when the compiler identity and flags are part of the key.

## Later: interpreted languages in Rust

Running every interpreted language inside one Rust binary is not a drop-in replacement:

- RustPython, Boa and Artichoke do not yet cover the full Ruby/Python/JavaScript behavior the playground exposes. A partial engine would turn currently working programs into failures.
- The browser workers are also where live values and traces come from. A Rust host would need an equivalent value/trace protocol, not just stdout.
- Third-party gems, pip packages and browser APIs expand the compatibility surface further.

The useful near-term version is narrower: use Rust-based **checkers and formatters** for actionable diagnostics (for example Ruff for Python or a Rust parser with spans) while execution stays in the existing engine. That gives rustc-style `file:line:column`, labelled spans and help text without pretending the runtime is compatible.

If a Rust runtime adapter is evaluated later, gate it per language and per feature, keep the current worker as fallback, and compare behavior on the existing language fixtures before changing the default.

## Verification

- `npm test` covers the server contract, the diagnostics parser, the browser fallback and diagnostics normalization.
- `tests/execution-cache.test.js` covers pruning, a real cache hit, a changed-source miss, unchanged failed compiles and the prewarm opt-out.
- `CODEFIELD_TEST_COMPILERS=1 node --test tests/execution-local.test.js tests/execution-cache.test.js` performs real compiles when the toolchain is installed.
- `npm run build` refreshes the route bundles after browser changes.
- Manual checks should cover: local success, local compile error, local runtime error, missing compiler fallback, foreign-origin rejection, and non-loopback rejection. Run the same program twice and confirm the second result reports `cached: true` with a much smaller `durationMs`.
