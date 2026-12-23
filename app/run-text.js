// Shared text primitives for the active run result core and frozen run machine.

const ANSI = /\x1b\[[0-9;]*m/g;

export function clean(value) {
  return typeof value === 'string' ? value.replace(/\r\n?/g, '\n').replace(ANSI, '').trim() : '';
}

export function clip(value, limit) {
  const text = clean(value);
  return text.length <= limit ? text : text.slice(0, Math.max(0, limit - 1)) + '…';
}

export function clipInline(value, limit) {
  return clip(value, limit).replace(/\s+/g, ' ');
}

export function finiteNumber(value) {
  return Number.isFinite(value) ? value : null;
}

/** Short plain status line for one shared run-contract result. */
export function runStatusText(result) {
  const status = result && typeof result === 'object' ? result.status : '';
  if (status === 'success') return 'Finished.';
  if (status === 'timeout') return 'Timed out.';
  if (status === 'stopped') return 'Stopped.';
  if (status === 'stale') return 'The code changed before this run finished. Run again.';
  if (status === 'unsupported') return 'This run is not supported here.';
  return 'Could not run this example.';
}
