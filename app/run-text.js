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
