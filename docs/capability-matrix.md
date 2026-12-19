# Language capability matrix (U02)

Generated from `app/capability-registry.js`. Do not edit this page by hand.
Change the registry, then run `node tools/capability-check.mjs --write`.

This page is the one status table for each supported language and feature.
A surface must read the registry before it offers a feature.

## Status keys

| Status | Meaning |
| --- | --- |
| ready | Works for normal use in the documented scope. |
| limited | Works only for a subset, or still needs a release gate or fuller coverage. |
| unavailable | Must not be offered as a working action. Show the reason and next step, or hide it. |
| planned | Named work with no working path yet. |

## Matrix

| Language | Run | Output preview | Trace | Practice examples | Methods | Diagnostics | Translation | Lesson solutions |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Ruby | ready | unavailable | limited | limited | limited | limited | limited | limited |
| Python | ready | limited | limited | limited | limited | limited | limited | limited |
| JavaScript | ready | limited | limited | limited | limited | limited | limited | ready |
| Rust | ready | unavailable | limited | limited | limited | limited | limited | limited |
| C | ready | unavailable | limited | limited | limited | limited | unavailable | limited |
| C++ | ready | unavailable | limited | limited | limited | limited | limited | limited |
| Go | ready | unavailable | limited | limited | limited | limited | unavailable | limited |
| C# | ready | unavailable | limited | limited | limited | limited | limited | limited |
| Java | ready | unavailable | limited | limited | limited | limited | limited | limited |
| Crystal | ready | unavailable | unavailable | limited | limited | limited | limited | unavailable |
| Elixir | unavailable | unavailable | unavailable | unavailable | limited | limited | unavailable | unavailable |

**Cells:** 88 total — 11 ready, 59 limited, 18 unavailable, 0 planned.

## Feature scope

- **Run** (`run`): Execute source and show the output.
- **Output preview** (`livePreview`): Estimate printed output before a full run. This is not live values.
- **Trace** (`trace`): Record line and value steps for replay.
- **Practice examples** (`practice`): Run published examples and compare returned values.
- **Methods** (`methods`): Show method help and completion from local catalogs.
- **Diagnostics** (`diagnostics`): Point to source lines and explain failures; optional strict review adds conservative checks.
- **Translation** (`translation`): Convert code through the canonical plan in Algorithm Studio.
- **Lesson solutions** (`lessonExamples`): Provide a worked solution for the 17 core Learn topics.

`trace` covers recorded live values and steps. `livePreview` (Output preview) estimates printed output only; it is not a live-value view.

## Notes by language

Each note gives the status, reason, and next step for every cell, including ready cells such as Run.

### Ruby

- **Run — ready:** The runtime ships with the build; no server or network. Next: Retry the run. If the worker cannot start, rebuild the runtimes with npm run build.
- **Output preview — unavailable:** No live printed-output preview for this language. Next: Run code or check the saved output instead.
- **Trace — limited:** Recorded line and value steps work in Playground and Practice. The Trace 2.0 v1 gate is still open, so the trace picker does not list this language yet. Next: Use Record in Playground or Live Trace in Practice; do not expect a Trace picker entry yet.
- **Practice examples — limited:** The public example harness runs supported function signatures, including some tree and list shapes; other shapes return no harness. Next: Use supported primitive, array, tree, or list shapes, or run a full program in Playground.
- **Methods — limited:** 994 catalog rows; 26 have no signature and no row names a language version. Next: Use the local method index and official docs for exact signatures.
- **Diagnostics — limited:** Runtime or compiler errors can point at source lines; opt-in strict review adds conservative rules. The shared diagnostic contract is not wired to every surface yet. Next: Read the error card and turn on Strict review for a second check.
- **Translation — limited:** Algorithm Studio translates a small structured subset through the canonical plan; arbitrary code is not supported. Next: Use a supported function shape and fix any construct errors shown by the studio.
- **Lesson solutions — limited:** All 17 core topics have a solution in this language; not every other track or lesson does. Next: Use a core lesson that offers this language; check the language label before you start another track.

### Python

- **Run — ready:** The runtime ships with the build; the first run loads local files. Next: Retry the run. If the worker cannot start, rebuild the runtimes with npm run build.
- **Output preview — limited:** Estimates printed output for a small subset of code; it does not run code. Next: Run code for the real output.
- **Trace — limited:** Recorded line and value steps work in Playground and Practice. The Trace 2.0 v1 gate is still open, so the trace picker does not list this language yet. Next: Use Record in Playground or Live Trace in Practice; do not expect a Trace picker entry yet.
- **Practice examples — limited:** The public example harness runs supported function signatures, including some tree and list shapes; other shapes return no harness. Next: Use supported primitive, array, tree, or list shapes, or run a full program in Playground.
- **Methods — limited:** 90 catalog rows; no row has a recorded signature or language version. Next: Use the local method index and official docs for exact signatures.
- **Diagnostics — limited:** Runtime or compiler errors can point at source lines; opt-in strict review adds conservative rules. The shared diagnostic contract is not wired to every surface yet. Next: Read the error card and turn on Strict review for a second check.
- **Translation — limited:** Algorithm Studio translates a small structured subset through the canonical plan; arbitrary code is not supported. Next: Use a supported function shape and fix any construct errors shown by the studio.
- **Lesson solutions — limited:** All 17 core topics have a solution in this language; not every other track or lesson does. Next: Use a core lesson that offers this language; check the language label before you start another track.

### JavaScript

- **Run — ready:** The browser runs JavaScript directly; no runtime download. Next: Retry the run. A syntax error points at its line; fix it and run again.
- **Output preview — limited:** Estimates printed output for a small subset of code; it does not run code. Next: Run code for the real output.
- **Trace — limited:** Recorded line and value steps work in Playground and Practice. The Trace 2.0 v1 gate is still open, so the trace picker does not list this language yet. Next: Use Record in Playground or Live Trace in Practice; do not expect a Trace picker entry yet.
- **Practice examples — limited:** The public example harness runs supported function signatures, including some tree and list shapes; other shapes return no harness. Next: Use supported primitive, array, tree, or list shapes, or run a full program in Playground.
- **Methods — limited:** 78 catalog rows with signatures; no row names a language version, and the catalog is not exhaustive. Next: Use the local method index and official docs for exact signatures.
- **Diagnostics — limited:** Runtime or compiler errors can point at source lines; opt-in strict review adds conservative rules. The shared diagnostic contract is not wired to every surface yet. Next: Read the error card and turn on Strict review for a second check.
- **Translation — limited:** Algorithm Studio translates a small structured subset through the canonical plan; arbitrary code is not supported. Next: Use a supported function shape and fix any construct errors shown by the studio.
- **Lesson solutions — ready:** All 17 core Learn topics have a JavaScript checkpoint solution. Next: Open Learn and pick a lesson, or change the language for a track that allows it.

### Rust

- **Run — ready:** Local rustc runs through /api/execution/run when installed; the hosted playground is the fallback. Next: Install rustc to keep code local. If the fallback is blocked, use Download and run the file locally.
- **Output preview — unavailable:** No live printed-output preview for this language. Next: Run code or check the saved output instead.
- **Trace — limited:** Compiled practice scripts probe selected scalar initializers only; full line and value tracing is not available. Next: Use the run output; expect probes for simple declarations only.
- **Practice examples — limited:** The public example harness supports primitive and array arguments with JSON results; custom imports and richer shapes are not covered. Next: Use supported argument and return shapes, or run a full program in Playground.
- **Methods — limited:** 510 catalog rows; no row has a recorded signature or language version. Next: Use the local method index and official docs for exact signatures.
- **Diagnostics — limited:** Runtime or compiler errors can point at source lines; opt-in strict review adds conservative rules. The shared diagnostic contract is not wired to every surface yet. Next: Read the error card and turn on Strict review for a second check.
- **Translation — limited:** Algorithm Studio translates a small structured subset through the canonical plan; arbitrary code is not supported. Next: Use a supported function shape and fix any construct errors shown by the studio.
- **Lesson solutions — limited:** All 17 core topics have a solution in this language; not every other track or lesson does. Next: Use a core lesson that offers this language; check the language label before you start another track.

### C

- **Run — ready:** Local gcc runs through /api/execution/run when installed; Compiler Explorer is the fallback. Next: Install gcc to keep code local. If the fallback is blocked, use Download and run the file locally.
- **Output preview — unavailable:** No live printed-output preview for this language. Next: Run code or check the saved output instead.
- **Trace — limited:** Only simple integer declarations are observed; full line and value tracing is not available. Next: Use the run output and C observations; expect no full trace.
- **Practice examples — limited:** The public example harness supports primitive and array arguments with JSON results; custom imports and richer shapes are not covered. Next: Use supported argument and return shapes, or run a full program in Playground.
- **Methods — limited:** 65 catalog rows with signatures; no row names a language version, and the catalog is not exhaustive. Next: Use the local method index and official docs for exact signatures.
- **Diagnostics — limited:** Runtime or compiler errors can point at source lines; opt-in strict review adds conservative rules. The shared diagnostic contract is not wired to every surface yet. Next: Read the error card and turn on Strict review for a second check.
- **Translation — unavailable:** Algorithm Studio has no reverse parser or code generator for this language. Next: Choose a supported language or convert the plan by hand.
- **Lesson solutions — limited:** All 17 core topics have a solution in this language; not every other track or lesson does. Next: Use a core lesson that offers this language; check the language label before you start another track.

### C++

- **Run — ready:** Local g++ runs through /api/execution/run when installed; Compiler Explorer is the fallback. Next: Install g++ to keep code local. If the fallback is blocked, use Download and run the file locally.
- **Output preview — unavailable:** No live printed-output preview for this language. Next: Run code or check the saved output instead.
- **Trace — limited:** Compiled practice scripts probe selected scalar initializers only; full line and value tracing is not available. Next: Use the run output; expect probes for simple declarations only.
- **Practice examples — limited:** The public example harness supports primitive and array arguments with JSON results; custom imports and richer shapes are not covered. Next: Use supported argument and return shapes, or run a full program in Playground.
- **Methods — limited:** 35 catalog rows; no row has a recorded signature or language version. Next: Use the local method index and official docs for exact signatures.
- **Diagnostics — limited:** Runtime or compiler errors can point at source lines; opt-in strict review adds conservative rules. The shared diagnostic contract is not wired to every surface yet. Next: Read the error card and turn on Strict review for a second check.
- **Translation — limited:** Algorithm Studio translates a small structured subset through the canonical plan; arbitrary code is not supported. Next: Use a supported function shape and fix any construct errors shown by the studio.
- **Lesson solutions — limited:** All 17 core topics have a solution in this language; not every other track or lesson does. Next: Use a core lesson that offers this language; check the language label before you start another track.

### Go

- **Run — ready:** Local go runs through /api/execution/run when installed; Compiler Explorer is the fallback. Next: Install Go to keep code local. If the fallback is blocked, use Download and run the file locally.
- **Output preview — unavailable:** No live printed-output preview for this language. Next: Run code or check the saved output instead.
- **Trace — limited:** Selected simple declarations can produce trace checkpoints; comprehensive line tracing is not implemented for Go. Next: Use simple declarations for checkpoints and the run output for the rest.
- **Practice examples — limited:** The public example harness supports primitive and array arguments with JSON results; custom imports and richer shapes are not covered. Next: Use supported argument and return shapes, or run a full program in Playground.
- **Methods — limited:** 167 catalog rows with signatures; no row names a language version. Next: Use the local method index and official docs for exact signatures.
- **Diagnostics — limited:** Runtime or compiler errors can point at source lines; opt-in strict review adds conservative rules. The shared diagnostic contract is not wired to every surface yet. Next: Read the error card and turn on Strict review for a second check.
- **Translation — unavailable:** Algorithm Studio has no reverse parser or code generator for this language. Next: Choose a supported language or convert the plan by hand.
- **Lesson solutions — limited:** All 17 core topics have a solution in this language; not every other track or lesson does. Next: Use a core lesson that offers this language; check the language label before you start another track.

### C#

- **Run — ready:** No local route. Every run sends the source to Compiler Explorer. Next: Retry when online. If the provider is blocked, use Download and run the file with dotnet locally.
- **Output preview — unavailable:** No live printed-output preview for this language. Next: Run code or check the saved output instead.
- **Trace — limited:** Compiled practice scripts probe selected scalar initializers only; full line and value tracing is not available. Next: Use the run output; expect probes for simple declarations only.
- **Practice examples — limited:** The public example harness supports primitive and array arguments with JSON results; custom imports and richer shapes are not covered. Next: Use supported argument and return shapes, or run a full program in Playground.
- **Methods — limited:** 133 catalog rows; no row has a recorded signature or language version. Next: Use the local method index and official docs for exact signatures.
- **Diagnostics — limited:** Runtime or compiler errors can point at source lines; opt-in strict review adds conservative rules. The shared diagnostic contract is not wired to every surface yet. Next: Read the error card and turn on Strict review for a second check.
- **Translation — limited:** Algorithm Studio translates a small structured subset through the canonical plan; arbitrary code is not supported. Next: Use a supported function shape and fix any construct errors shown by the studio.
- **Lesson solutions — limited:** All 17 core topics have a solution in this language; not every other track or lesson does. Next: Use a core lesson that offers this language; check the language label before you start another track.

### Java

- **Run — ready:** No local route. Every run sends the source to Compiler Explorer. Next: Retry when online. If the provider is blocked, use Download and run the file with java locally.
- **Output preview — unavailable:** No live printed-output preview for this language. Next: Run code or check the saved output instead.
- **Trace — limited:** Compiled practice scripts probe selected scalar initializers only; full line and value tracing is not available. Next: Use the run output; expect probes for simple declarations only.
- **Practice examples — limited:** The public example harness supports primitive and array arguments with JSON results; custom imports and richer shapes are not covered. Next: Use supported argument and return shapes, or run a full program in Playground.
- **Methods — limited:** 124 catalog rows; no row has a recorded signature or language version. Next: Use the local method index and official docs for exact signatures.
- **Diagnostics — limited:** Runtime or compiler errors can point at source lines; opt-in strict review adds conservative rules. The shared diagnostic contract is not wired to every surface yet. Next: Read the error card and turn on Strict review for a second check.
- **Translation — limited:** Algorithm Studio translates a small structured subset through the canonical plan; arbitrary code is not supported. Next: Use a supported function shape and fix any construct errors shown by the studio.
- **Lesson solutions — limited:** All 17 core topics have a solution in this language; not every other track or lesson does. Next: Use a core lesson that offers this language; check the language label before you start another track.

### Crystal

- **Run — ready:** No local route. Every run sends the source to Compiler Explorer. Next: Retry when online. If the provider is blocked, use Download and run the file with crystal locally.
- **Output preview — unavailable:** No live printed-output preview for this language. Next: Run code or check the saved output instead.
- **Trace — unavailable:** No line or scalar probe exists for Crystal; full line and value tracing is not available. Next: Use the run output; expect no trace.
- **Practice examples — limited:** The public example harness supports primitive and array arguments with JSON results; custom imports and richer shapes are not covered. Next: Use supported argument and return shapes, or run a full program in Playground.
- **Methods — limited:** 78 catalog rows; no row has a recorded signature or language version. Next: Use the local method index and official docs for exact signatures.
- **Diagnostics — limited:** Runtime or compiler errors can point at source lines; opt-in strict review adds conservative rules. The shared diagnostic contract is not wired to every surface yet. Next: Read the error card and turn on Strict review for a second check.
- **Translation — limited:** Algorithm Studio translates a small structured subset through the canonical plan; arbitrary code is not supported. Next: Use a supported function shape and fix any construct errors shown by the studio.
- **Lesson solutions — unavailable:** No worked solution set exists for the 17 core topics; only starter content is available. Next: Use JavaScript or a language with a solution set, or read the reference.

### Elixir

- **Run — unavailable:** The editor offers export only. No browser, local or hosted route is wired. Next: Use Download to save the .exs file and run it with elixir on your computer.
- **Output preview — unavailable:** No live printed-output preview for this language. Next: Run code or check the saved output instead.
- **Trace — unavailable:** No trace probe exists for Elixir. Next: Run is unavailable too; export the .exs file and inspect it locally.
- **Practice examples — unavailable:** Execution is unavailable, so published examples cannot run. Next: Export the .exs file and run it on your computer.
- **Methods — limited:** 186 catalog rows with signatures; no row names a language version. Next: Use the local method index and official docs for exact signatures.
- **Diagnostics — limited:** Runtime diagnostics are unavailable because execution is unavailable; opt-in strict review can still check source. Next: Use Strict review and export the file to run it locally.
- **Translation — unavailable:** Algorithm Studio has no reverse parser or code generator for this language. Next: Choose a supported language or convert the plan by hand.
- **Lesson solutions — unavailable:** No worked solution set exists for the 17 core topics; only starter content is available. Next: Use JavaScript or a language with a solution set, or read the reference.

## Using the registry

```js
import {capabilityFor, capabilityReady, capabilityWorks} from './capability-registry.js';

const trace = capabilityFor(language, 'trace');
if (!capabilityWorks(language, 'trace')) {
  // No working path. Show trace.reason and trace.nextStep.
}
if (!capabilityReady(language, 'trace')) {
  // A partial path exists somewhere. Do not add a normal picker entry yet.
}
```

## What the check proves

- Every language in `app/runtime-registry.js` has every feature exactly once.
- Every cell has a known status, a reason, a next step, evidence files and an allowed evidence path.
- Every evidence file exists in the checkout.
- `run` matches the runtime provider: export-only languages are unavailable.
- Output preview matches `LIVE_PREVIEW_LANGUAGES` in `src/live-preview.js`.
- Trace matches the real instrumentation helpers, probed with one small sample per language: structured trace for JavaScript, Python, and Ruby; scalar probes for C, C++, Rust, Go, C#, and Java. Crystal and Elixir have no probe.
- Translation matches `translatableLanguages` in `app/code-to-base.js`.
- Diagnostics matches `STRICT_LANGUAGES` in `app/strict-language.js`.
- Practice is unavailable wherever run is unavailable. Per-language harness shapes are covered by their own tests, not re-derived here.
- The 17 core lesson topics have JavaScript checkpoint solutions and one solution set for each of the eight translated languages. Crystal and Elixir have no solution set.
- Method row counts match `docs/method-inventory.md`.
- The Playground language picker offers the same languages as the registry.
- This page matches the registry.

## Run it

```bash
node tools/capability-check.mjs
node tools/capability-check.mjs --write
node --test tests/capability-registry.test.js
```

The check writes evidence to `.cache/qa/capability-matrix.json`.