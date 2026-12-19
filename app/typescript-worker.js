// TypeScript preview worker (HV05).
//
// Module worker: imports the pure stripper and runs the stripped JavaScript
// with a captured console. The editor never runs user code on the main thread.

import {previewTypeScript} from './typescript-preview.js';

function formatArg(value) {
  if (typeof value === 'string') return value;
  if (value === null || value === undefined) return String(value);
  if (typeof value === 'number' || typeof value === 'boolean' || typeof value === 'bigint') return String(value);
  try {
    const text = JSON.stringify(value);
    return text === undefined ? String(value) : text;
  } catch {
    return String(value);
  }
}

function stackLocation(error, fallbackLine) {
  const stack = String(error?.stack || '');
  const match = stack.match(/<anonymous>:(\d+):(\d+)/);
  if (match) {
    // new Function wraps the source in a two-line header, so code line 1 is
    // reported as line 3 in Chromium/V8.
    const raw = Number(match[1]);
    return {
      line: Number.isFinite(raw) && raw > 2 ? raw - 2 : (fallbackLine || null),
      column: Number(match[2]) || null
    };
  }
  return {line: fallbackLine || null, column: null};
}

self.onmessage = async event => {
  const data = event && typeof event === 'object' ? event.data : null;
  if (!data || data.type !== 'run') return;
  const id = data.id;
  const source = String(data.source ?? '');
  const checked = previewTypeScript(source);
  if (!checked.ok || checked.errorLine) {
    self.postMessage({
      type: 'result',
      id,
      ok: false,
      output: '',
      error: checked.error || 'TypeScript type error.',
      errorLine: checked.errorLine,
      column: checked.column,
      code: checked.code
    });
    return;
  }

  const logs = [];
  const write = (...args) => logs.push(args.map(formatArg).join(' '));
  const fakeConsole = {log: write, info: write, warn: write, error: write, debug: write};
  try {
    const run = new Function('console', checked.code);
    const result = run(fakeConsole);
    if (result && typeof result.then === 'function') await result;
    self.postMessage({
      type: 'result',
      id,
      ok: true,
      output: logs.join('\n'),
      error: '',
      errorLine: null,
      column: null,
      code: checked.code
    });
  } catch (error) {
    const location = stackLocation(error, null);
    self.postMessage({
      type: 'result',
      id,
      ok: false,
      output: logs.join('\n'),
      error: String(error?.message || error || 'TypeScript preview failed.').slice(0, 300),
      errorLine: location.line,
      column: location.column,
      code: checked.code
    });
  }
};
