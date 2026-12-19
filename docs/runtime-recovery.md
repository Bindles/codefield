# Runtime recovery

`app/runtime-loader.js` gives browser runtimes one recovery path for startup
failures. It is used by the Playground worker startup and by `runProgram` for
Ruby, JavaScript and Python.

## Failure kinds

| Kind | Typical cause | Retry |
| --- | --- | --- |
| `missing-wasm` | A local or CDN WebAssembly file is missing or invalid. | Once with a cache-busted URL. |
| `blocked-cdn` | The CDN request is blocked, CORS fails, or the network request fails while online. | Once with a cache-busted URL. |
| `bad-cache` | A stale worker, 404/410 response, or an old cached module is loaded. | Once with a cache-busted URL. |
| `offline` | The browser is offline or the network is unreachable. | Wait for the `online` event, then retry once with a cache-busted URL. |
| `unknown` | A startup error that does not match a known pattern. | Once with a cache-busted URL. |

`classifyRuntimeFailure` returns `{kind, message, retryable}`. The message is
short and tells the learner what to do next.

## Retry behavior

`retryRuntimeLoad` calls the loader with the original URL first. If the load
fails with a retryable error, it calls the loader again with a `retry=1` query
parameter. Existing query parameters and hash fragments are kept. The helper
never changes editor state, so the learner's source stays in the editor while
the runtime recovers.

The Playground also remembers the last failed runtime. When the browser fires
`online`, it retries that runtime if the editor still has source and the
language has not changed. The pending run is queued again, so the learner does
not have to press Run after reconnecting.

## Limits

- A retry uses the same runtime and source. It does not switch languages or
  change the code.
- The retry is bounded to one fresh copy per startup attempt. A second failure
  shows the recovery message and asks the learner to run again.
- The helper does not download or repair local runtime assets. Rebuild them
  with `npm run build` when the local files are missing.
- The Playground reconnect retry waits for the browser `online` event. If the
  browser never reports online, the learner can press Run to try again.
