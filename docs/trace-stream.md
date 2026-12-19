# Local trace stream (HV07)

The local companion can stream compile and run events for Go and Rust over
Server-Sent Events. This lets the UI paint trace diff lines while a program is
still running, instead of waiting for `/api/execution/run` to return.

## Endpoint

`POST /api/execution/stream` is available only on loopback, like the other
local execution routes. The request body is JSON:

```json
{"language":"go","code":"package main\n..."}
```

The response uses `Content-Type: text/event-stream; charset=utf-8`,
`Cache-Control: no-cache, no-transform` and `X-Accel-Buffering: no`.
Every SSE `data:` line is one JSON event.

## Event sequence

1. `compile.started` — `{type, language, at}` before the compiler starts.
2. `compile.finished` — `{type, language, ok, compileMs, cached, diagnostics, error?, at}`.
   A compile failure ends the stream after `done`; no `trace.diff` events follow.
3. `trace.diff` — `{type, language, stream, line, text, at}` for each complete
   stdout or stderr line while the compiled program runs. Local paths and
   sensitive text are scrubbed with the same redactor as `runLocal`.
4. `run.finished` — `{type, language, ok, exitCode, timedOut, aborted, durationMs, outputLimited, error, at}`.
5. `done` — `{type, ok, aborted, at}`.

If the toolchain is missing, `compile.finished` has `ok:false` and the stream
ends with `done` `ok:false`. If the client disconnects, the server aborts the
child process and cleans up its temporary directory.

## Client and painter

`app/trace-stream.js` exports:

- `parseSseEvent(block)` — parse one SSE block; invalid JSON becomes a
  `parse.error` event instead of throwing.
- `formatTraceDiff(event)` — render a compact line. `__CF_SCALAR_3_x__7`
  becomes `L3 x = 7`, and stderr lines start with `!`.
- `createTraceDiffPainter({host, document, now, maxLines})` — paints each
  `trace.diff` with `textContent` (never `innerHTML`). `compile.finished` starts
  the clock; `stats()` returns `{diffs, firstPaintMs, maxPaintMs, compileMs}`.
- `streamLocalTrace({language, code, signal, fetchImpl, endpoint, onEvent, painter})`
  — POSTs the program, consumes SSE, forwards events and paints diffs. It
  returns a plain result for success, HTTP errors, missing routes, aborts and
  malformed chunks.

`app/local-execution.js` exports `runLocalTraceStream(...)`. It checks the
cached `/api/execution/capabilities` list first and returns `null` when the
local server, toolchain or streaming route is missing, so callers can keep
using the existing provider.

## Latency target

The UI target is to paint the first trace diff within 100 ms of
`compile.finished`. The painter records `latencyMs = paintedAt - compile.finished.at`
for each line; `firstPaintMs` is the first painted diff and `maxPaintMs` is the
slowest. `tools/trace-stream-check.mjs` opens the app in a headless browser,
streams one small Go program and one small Rust program, and checks that both
stay under 100 ms.

## Limits and non-goals

- Source is limited to 200,000 bytes; stdout and stderr are each limited to
  200,000 characters; compile timeout is 20 s and run timeout is 10 s.
- This is the same local convenience runner as `/api/execution/run`. It is not
  a sandbox: programs run with the user's OS permissions.
- The stream carries raw output lines, not a semantic trace. Parsing probe
  lines into canonical steps remains in the editor's trace pipeline.
