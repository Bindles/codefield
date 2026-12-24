# FLOW03 · Keep help working when the model stalls

Card: `FLOW03` (owner `buffy-flow03`).

## Outcome

Help now returns built-in guidance automatically for three failure modes:

- **Timeout**: the provider does not answer within the help bound (18 s).
- **Rate limit**: the provider returns HTTP 429.
- **Offline**: the browser has no network connection.

Both Help entry points are covered: inline **Ask about code** and the shared
Help dock / **Brain** action. The answer is labelled **Offline coach · built-in
guidance** (or **Offline coach · in this browser** when the offline action is
used explicitly), and the answer body carries the offline coach header. The
learner's draft and the selected provider/model stay intact. No setup, key or
model picker replaces the chat, and no raw request error is left on screen.

## What changed

- `app/ai-fallback.js`
  - Added `HELP_STALL_TIMEOUT_MS = 18000`, `BUILT_IN_SOURCE_LABEL`,
    `LOCAL_SOURCE_LABEL`.
  - Added `helpFailureReason` (timeout, rate-limit, offline, network, auth,
    unavailable, stopped), `helpFallbackNotice`, `helpFallbackLabel`,
    `isAuthFailure`, `isRateLimitFailure`, `isTimeoutFailure`.
  - `shouldFallbackToOffline` now accepts `offline`, falls back for a timeout,
    429, network failure or offline browser state on every provider, and still
    keeps a keyed provider's authentication error visible while online.
- `app/connection.js`
  - Exported `helpTimeoutMs`; added one bounded wait for hosted bridge,
    ambient/server AI and backend chat requests.
  - Direct providers receive the timeout option through `askModel`.
  - A user stop stays an `AbortError`; a timeout becomes a named
    `The model request timed out.` error for the fallback classifier.
- `app/ai.js`
  - Help requests pass `timeoutMs: HELP_STALL_TIMEOUT_MS`.
  - Offline mode is detected before the setup reason when the chosen provider
    needs the network, so Brain answers locally with the offline notice and the
    built-in source label.
  - Transient failures build a reason-specific notice (did not answer in time /
    rate-limited / could not be reached / offline), answer through the offline
    coach, and set the visible source label without changing the provider,
    model or draft.
  - A user stop is detected from the request controller, not from an error name
    alone, so an internal provider timeout still falls back.
- `app/editor-help.js`
  - Added `inlineFallbackPlan` so inline help uses the same notices, labels and
    source marker (`status[data-source="built-in"]`).
  - Primary requests carry the 18 s timeout for direct providers.
  - Inline help preloads `connection.js` and `markdown.js` when an editor mounts
    and when the panel opens, so an offline request does not depend on a new
    network fetch.
  - Listens to browser `online`/`offline` events while the panel is open; going
    offline swaps **Ask with code** for **Ask offline** and says code stays in
    this browser.
  - Failure text on an offline module-load error no longer blames the
    selection.

## Reproduction

Use a fresh preview build of the branch (not a stale server). The card did not
run a build in the shared checkout.

1. Start the preview app.
2. Run `node tools/flow03-stall-check.mjs <baseUrl>`.
3. The tool seeds a fresh profile with a non-default hosted provider and model
   (`hosted` / `flow03-model`), sharing on, and a local same-origin mock
   provider at `/__flow03_provider/v1` (intercepted with DevTools Fetch; page
   assets are not intercepted).
4. On Learn, the tool opens and verifies the seeded provider once, types the
   failing draft `console.log('Stall buffer 42'`, runs the checkpoint and waits
   for the syntax failure.
5. For each viewport (390x844, 1440x900) and each mode (timeout, rate-limit,
   offline) it checks:
   - inline: open **Ask about code**, then ask;
   - Brain: open the Help dock, click **Explain this failure**, then ask.
6. Timeout leaves the provider request paused until the 18 s client timeout.
   Rate-limit answers the chat request with HTTP 429. Offline mode uses
   DevTools network emulation after the help UI is open (panel or Brain dialog)
   and before the question is sent.

## Observed verification

### Unit suite

```text
node --test tests/flow03-stall.test.js tests/ai-api.test.js tests/ai-fallback.test.js tests/offline-coach.test.js tests/first-mistake-help.test.js tests/free-ai.test.js tests/hosted-coach.test.js tests/brain.test.js
# 56 tests, 56 pass, 0 fail; exit 0
```

`tests/flow03-stall.test.js` adds 9 tests: timeout/rate-limit/offline/network/
auth classification, fallback decisions, labels/notices, inline fallback plans,
bounded timeout for direct / ambient / hosted bridge requests, user-stop
cancellation and a keyed provider 429 fallback.

### Browser check on the isolated preview build

`node tools/flow03-stall-check.mjs http://127.0.0.1:8899` (isolated temporary
copy built with `tools/build-routes.js`; shared build output untouched):

```text
Passed 12/12 fresh-profile checks.
```

| Viewport | Path | Mode | Time | Visible source | Provider attempts | Result |
| --- | --- | --- | ---: | --- | --- | --- |
| 390x844 | inline | timeout | 22.0 s | Offline coach · built-in guidance | 1 chat, 1 paused | pass |
| 390x844 | brain | timeout | 22.2 s | Offline coach · built-in guidance | 1 chat, 1 paused | pass |
| 390x844 | inline | rate-limit | 4.1 s | Offline coach · built-in guidance | 1 chat, 1× 429 | pass |
| 390x844 | brain | rate-limit | 4.4 s | Offline coach · built-in guidance | 1 chat, 1× 429 | pass |
| 390x844 | inline | offline | 4.1 s | Offline coach · in this browser | 0 chat | pass |
| 390x844 | brain | offline | 4.4 s | Offline coach · built-in guidance | 0 chat | pass |
| 1440x900 | inline | timeout | 22.1 s | Offline coach · built-in guidance | 1 chat, 1 paused | pass |
| 1440x900 | brain | timeout | 22.2 s | Offline coach · built-in guidance | 1 chat, 1 paused | pass |
| 1440x900 | inline | rate-limit | 4.1 s | Offline coach · built-in guidance | 1 chat, 1× 429 | pass |
| 1440x900 | brain | rate-limit | 4.4 s | Offline coach · built-in guidance | 1 chat, 1× 429 | pass |
| 1440x900 | inline | offline | 4.1 s | Offline coach · in this browser | 0 chat | pass |
| 1440x900 | brain | offline | 4.4 s | Offline coach · built-in guidance | 0 chat | pass |

Every scenario also asserted:

- the answer names line 1, the missing `)`, and the runnable corrected line
  `console.log('Stall buffer 42')`, with no setup or credential text;
- the draft equals `console.log('Stall buffer 42'` after the answer;
- the selected provider (`hosted`), model (`flow03-model`), sharing flag and
  saved settings are unchanged;
- Brain stays in the conversation view, not the setup picker;
- the source label is visible;
- offline inline hides **Ask with code**, shows **Ask offline**, and makes no
  provider completion request;
- no uncaught page error occurs.

### Regression check

The existing FLOW02 browser flow passed on the same isolated preview build:
`node <temp-copy>/tools/first-mistake-check.mjs http://127.0.0.1:8899` →
**4/4 fresh-profile checks**, exit 0. Inline still blocked 8 completion requests
per width and returned the specific line-1 fix; Brain with sharing off still
made 0 provider requests and kept the draft.

## What leaves the browser

- **Offline mode**: the question is answered by the offline coach in the
  browser. The check asserts zero provider completion requests after the
  network is switched off.
- **Timeout / 429**: the tool's mock provider sees only the seeded local
  completion request. The fallback answer is computed locally; the failed
  error text is not sent to a second provider. The provider/model selection is
  kept for the next try, and **Retry with model** repeats the question
  deliberately.
- **Offline coach**: the answer text is deterministic and local. It never
  claims that code ran beyond the error evidence already on the page.

### Integrated built-app check

After the one combined build (`npm run build`, 30 route entries), the shared
app at `http://127.0.0.1:8766` passed
`node tools/flow03-stall-check.mjs http://127.0.0.1:8766`: exit 0, 12/12
fresh-profile checks at 390x844 and 1440x900. Timeout cases took about 22 s
each, rate-limit about 4 s, offline about 4 s. Selected provider, model, draft
and sharing flag stayed intact; no uncaught page errors occurred. The isolated
preview run above is kept as historical evidence.

## Limits

- Verified on both an isolated temporary build copy (port 8899) and the
  integrated built app at 8766. The 8766 result was 12/12 checks, exit 0.
- The browser check uses a local mock hosted provider, not a real remote
  provider. Timeout and 429 are injected at the completion endpoint; offline
  mode uses DevTools network emulation with the service worker bypassed.
- Offline mode was tested after the help UI was open (Brain dialog or inline
  panel) and before sending the question. A cold page load with no network at
  all was not tested; it depends on the service-worker asset cache for lazy
  modules.
- The free public provider keeps its own rotation timings (10 s per route,
  20 s total). Unit tests cover its failure text and classifier; the browser
  tool exercises the 18 s bound on a direct hosted provider and does not wait
  through an eight-route free timeout.
- Draft preservation was checked on the Learn checkpoint editor. Playground and
  Practice share the same editor/help modules, but were not opened in this
  check.
- Headless Edge only; no physical phone or screen-reader run.
- The specific runnable fix covers a single unclosed bracket/quote line. Other
  errors use the existing offline diagnostic guidance.

## Rollback

Revert the edits in:

- `app/ai-fallback.js`
- `app/connection.js`
- `app/ai.js`
- `app/editor-help.js`

Delete the new files:

- `tests/flow03-stall.test.js`
- `tools/flow03-stall-check.mjs`
- `docs/flow03-stall.md`

No routes, dependencies, storage keys or data migrations changed. Rebuild
routes if the slice had already been built.
