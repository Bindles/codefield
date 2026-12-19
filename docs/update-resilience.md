# Update resilience — OPS02

Open tabs must survive a deploy, a lost network and a stale chunk request without losing edits.

## What changed

- `app/update-recovery.js` is the shared state machine. It listens for failed dynamic imports, service-worker update events, online/offline events and visibility changes. It never reloads without a user action.
- `app/pwa.js` loads the recovery controller on every page and keeps the existing controlled service-worker update button. The button flushes drafts before sending `SKIP_WAITING`; the controller updates its state when a waiting worker is found.
- `app/app.js` flushes the Playground draft on `pagehide`, on a hidden tab, on `cf:flush-drafts` and on `cf:chunk-error`. The flush function is exposed as `window.codefieldFlushDrafts` for recovery code.
- `app/sw.js` moves to shell cache `codefield-shell-v11`. Navigation stays network-first with the cached shell and offline page fallback; hashed route assets stay cache-first.
- `tools/build-routes.js` writes `app/build-manifest.json` with a deterministic `buildId`, sorted generated `assets` and the `routeBundles` map. The index boot loader reports a failed module import with a `cf:chunk-error` event and a visible reload button as a last resort.
- `server.js` exposes `GET /api/build/version` with `Cache-Control: no-store`, revalidates HTML with `no-cache, must-revalidate`, serves `app/build-manifest.json` with `no-store`, and marks a missing content-hashed route asset with a recoverable 404 (`X-Codefield-Asset-Missing: 1`).

## Recovery rules

1. A chunk load failure shows “Update ready — Reload” and flushes current drafts. It does not reload the tab.
2. A changed build id or an old loaded route asset missing from the manifest sets `update-ready` the same way.
3. The reload action flushes drafts first, then reloads. Drafts stay in local storage across the reload.
4. Offline mode keeps the last working shell and offers a retry action. The `online` event clears the offline state and checks the build version again.
5. The service worker never replaces an active tab without the learner's click.

## Checks

- `node --test tests/update-recovery.test.js`
- `node --test tests/route-build.test.js tests/pwa-shell.test.js tests/server-cache.test.js`
- `node tools/update-resilience-check.mjs http://127.0.0.1:<port>` (needs a fresh server and a completed build)
- Evidence: `.cache/qa/update-resilience.json`

## Not covered

- A real network interruption during a deploy on a physical phone is not simulated here. The check simulates the offline/online events and a chunk failure, and the server tests cover the missing-chunk response.
- Cross-origin hosting cache headers depend on the host; the local Node server sets them explicitly.
