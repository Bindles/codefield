# Offline essentials (OPS03)

OPS03 makes the cached workspace usable without a network and keeps runtime
availability honest.

## Behaviour

- **Cached page shell and route assets.** The service worker keeps the current
  workspace page in its cache during the first uncontrolled visit, alongside the
  hashed route assets already warmed by `app/pwa.js`. Offline navigation matches
  the cached path even when the online URL had a query string such as `?file=`.
- **Files workspace.** Files already stores the library in `localStorage`, and
  search uses the local `file-finder` index. Draft saves now flush on
  `pagehide`, `visibilitychange` and `offline`, so edits survive an offline
  reload.
- **Runtime availability.** `app/offline-readiness.js` reports one state for
  each of the 11 runtimes:
  - JavaScript, Ruby and Python are browser workers. Offline they are
    available only when their worker and runtime assets are in the Cache API.
  - Rust, C, C++ and Go use a local toolchain when the capability probe finds
    one, otherwise the remote compiler service. They are unavailable offline
    instead of showing a Run control that cannot start. Online, a missing local
    toolchain is reported as a remote fallback, not as a local compiler.
  - C#, Java and Crystal use a remote compiler and are unavailable offline.
  - Elixir stays unavailable everywhere.
- **Playground gating.** `app/app.js` disables Run when the selected runtime is
  unavailable, offline or online, and explains why. Cached JavaScript keeps Run
  enabled and executes in its worker. After reconnect, the controller re-checks
  `/api/execution/capabilities`, updates local-versus-remote labels and enables
  Run again. The shell (`app/pwa.js`) and pages (`app/app.js`) share one
  controller offered by `getOfflineReadiness()`.
- **Offline banner.** OPS02 `update-recovery.js` continues to show the offline
  retry notice; OPS03 reuses the same online/offline events.

## Checks

- `node --test tests/offline-readiness.test.js tests/update-recovery.test.js tests/pwa-shell.test.js tests/route-build.test.js tests/server-cache.test.js`
- After `npm run build` and a fresh server:
  `node tools/offline-essentials-check.mjs http://127.0.0.1:8765`
  Evidence: `.cache/qa/offline-essentials.json`.

The browser check warms the Files workspace and Playground online, switches the
network off with CDP, reloads the cached Files workspace, edits, searches,
saves and reloads again, then opens the cached Playground, checks honest
availability, runs cached JavaScript offline, reconnects, checks that the
controller re-queries local capabilities, and checks that Run is enabled for
Rust again after reconnect.

## Not covered

- Caching Ruby or Pyodide runtime files still happens on demand after the
  learner runs them online; they are not downloaded automatically because of
  their size. Until they are cached, offline availability reports them as
  unavailable.
- Local compilers are not made available offline; that requires a local
  execution bridge rather than a browser cache.
