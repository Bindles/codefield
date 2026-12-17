# Critical assets (PF02)

Card **PF02 · Trim critical assets.** Defer unused languages and rare inspectors, record the transfer diff, and keep the first action.

Status: done on 17 December 2026. Measured on the local server (`http://127.0.0.1:8765`), headless Edge 159, 1440×900. Builds: before `route-index.B47AB9CBB2.bundle.js`, after `route-index.80D69E7745.bundle.js`.

## What moved off the Playground boot path

| Module | Minified | Was | Now |
| --- | ---: | --- | --- |
| `src/languages/ruby.js` | 2.8 KiB | Static import in `app/tokenizers.js`, `src/editor.js`, `app/app.js`, `app/workspace-editor.js` | Dynamic import on first Ruby/Crystal use (`src/languages/lazy-tokenizers.js`) |
| `src/languages/go-elixir.js` | 0.8 KiB | Static import in `app/tokenizers.js` | Dynamic import on first Go/Elixir use |
| `src/languages/cpp.js` | 0.7 KiB | Static import in `app/tokenizers.js` | Dynamic import on first C, C++, C# or Java use |
| `src/languages/python.js` | 0.6 KiB | Static import in `app/tokenizers.js` | Dynamic import on first Python use |
| `src/languages/rust.js` | 0.5 KiB | Static import in `app/tokenizers.js` | Dynamic import on first Rust use |
| `app/backup.js` | 3.7 KiB | Static import in `app/app.js` | Dynamic import in the backup export and import handlers |
| `app/playground-cheer.js` | 1.7 KiB | Static import in `app/app.js` | Dynamic import on the first successful run |

How it works:

- `src/languages/lazy-tokenizers.js` keeps only the small JavaScript tokenizer eager. Each other language is a wrapper that paints plain source and starts the dynamic import. When the module arrives, `onTokenizerChange` tells open editors to repaint once with the loaded tokenizer. A failed import can retry on the next call.
- `app/tokenizers.js` is now a two-line re-export of the lazy `tokenizers` and `playgroundTokenizers` maps.
- `src/languages/ruby-inference.js` holds the tiny `setRubyInferContext` / `onRubyInferenceReady` / `onRubyInferenceChange` hook. `app/app.js`, `app/workspace-editor.js` and `src/editor.js` import the hook, so the Ruby tokenizer is no longer pulled into the boot graph just to hold a callback. `src/languages/ruby.js` re-exports the old names and clears its method-colour cache whenever a new inference graph arrives.
- The Playground Ruby/Crystal wrapper keeps `autoInfer: false`. It does not pull the analysis graph; it uses generic method colours until the workspace analysis facade sets the inference context.

## Boot graph

Command: `node tools/boot-graph.mjs`. Raw data: `.cache/perf/pf02-boot-before.json`, `.cache/perf/metafile.json`.

| Measure | Before | After | Diff |
| --- | ---: | ---: | ---: |
| Boot graph | 34 files, 274.5 KiB | 34 files, 265.6 KiB | −8.9 KiB (−3.2%) |
| Entry bundle | 109.6 KiB | 104.5 KiB | −5.1 KiB (−4.6%) |
| Dynamic chunks | 70, 391.7 KiB | 77, 398.7 KiB | +7 chunks, +7.0 KiB (moved, not deleted) |

## Cold-load transfer diff

Command: `node tools/cold-load-benchmark.mjs --samples 5 --out <file>` with the service worker off. Files: `.cache/perf/pf02-before.json`, `.cache/perf/pf02-after.json`.

| Measure | Before | After | Diff |
| --- | ---: | ---: | ---: |
| Transfer | 7,944 B (7.8 KiB) | 7,952 B (7.8 KiB) | +8 B |
| Subresources | 0 | 0 | 0 |
| Load median | 74 ms | 73 ms | directional, within noise |
| LCP median | 104 ms | 104 ms | 0 ms |
| JS heap after GC | 0.56 MB | 0.56 MB | 0 |

The cold load stops at the static shell, so the deferred chunks are not in its transfer. They load only after hydration (first intent) or when a language, the backup panel or the run cheer is first used.

`npm run perf:budget` on the final build passed 6/6 measures: load 77 ms (limit 130), LCP 128 ms (170), heap 0.6 MB (1), transfer 7.8 KiB (12), resources 0 (4), longest long task 0 ms (80).

## First action

The static shell before intent keeps the Ruby starter in the editor, the Run control and 0 script requests. `node tools/asset-trim-check.mjs` passed 33/33 browser checks (evidence `.cache/perf/asset-trim.json`):

- After hydration the editor holds the starter, Run is enabled and the language picker shows `ruby`.
- The deferred Ruby tokenizer loads, paints string and method colours, and typing `word = "hello".chars` repaints with method colours.
- Switching to Python requests its tokenizer chunk (70 → 75 script resources) and repaints with Python token types; switching to Rust does the same (75 → 77).
- Switching back to JavaScript highlights immediately.
- Typing `console.log(6 * 7);` and pressing Run prints `42`; the lazy run cheer loads after the successful run.
- The backup export button loads the backup module on click and reports `Backup exported`.
- None of `python.js`, `rust.js`, `cpp.js`, `go-elixir.js`, `backup.js` or `playground-cheer.js` is in the boot graph.

Node tests: `node --test tests/lazy-tokenizers.test.js` (5/5) plus `ruby`, `ruby-lazy`, `editor-tools`, `editor-paint`, `backup` and `portable-helpers` — 54/54 pass.

## Limits

- Times come from one local headless browser; treat 1 ms changes as noise. Bytes, file lists and counts are the repeatable record.
- Ruby is the default Playground language. Its tokenizer now loads right after hydration instead of at boot; the static shell already shows the editor, and a plain fallback paint covers the gap. Python, Rust, C/C++, C#, Java, Go, Elixir and Crystal stay unloaded until chosen.
- `app/practice.js`, `app/studio.js` and `app/languages.js` still import their tokenizers directly. They are outside the Playground boot graph and were not changed.
- The cold-load benchmark measures before hydration, so the deferred chunk requests do not appear in its transfer figure.
