/**
 * Visible build metadata for a compiled run: whether the toolchain served a
 * cached build and how long the compile took. An empty string means the run
 * carried no cache or compile-time fields, so nothing should be shown.
 *
 * This module has no imports so the Playground can use it at startup without
 * pulling the compiler diagnostics modules into the entry bundle.
 */
export function buildStatusText(result) {
  if (!result || typeof result !== 'object') return '';
  const cached = result.cached === true;
  const ms = typeof result.compileMs === 'number' && Number.isFinite(result.compileMs)
    ? Math.max(0, Math.round(result.compileMs))
    : null;
  if (cached) return ms === null ? 'Cached build' : `Cached build · ${ms} ms`;
  return ms === null ? '' : `Compiled · ${ms} ms`;
}

/** One status node for a result, or null when it has no build metadata. */
export function buildStatusNode(result) {
  const text = buildStatusText(result);
  if (!text) return null;
  const status = document.createElement('span');
  status.className = 'run-build-status';
  status.dataset.buildStatus = '1';
  status.textContent = text;
  return status;
}
