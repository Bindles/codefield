// Shared editor command surface for the drop-in voice client and any future
// automation. Commands use the editor's own insert/undo pipeline; they never
// simulate keystrokes or reach into the textarea directly.
import { activeEditor } from '../src/active-editor.js';

const handlers = new Map();
let lastRunRequest = 0;

function editorOrError() {
  const editor = activeEditor();
  return editor ? { editor } : { error: 'Open an editor first.' };
}

function readRange(value, length) {
  if (value === undefined || value === null) return { range: null };
  const start = Number(Array.isArray(value) ? value[0] : value.start ?? value.from);
  const end = Number(Array.isArray(value) ? value[1] : value.end ?? value.to);
  if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || end < start || end > length) {
    return { error: 'Range must be inside the current draft.' };
  }
  return { range: { start, end } };
}

function visibleButton(selectors) {
  return [...document.querySelectorAll(selectors)].find(button => button.getClientRects().length && !button.disabled && !button.hidden);
}

function builtin(command, payload = {}) {
  // Run and stop must work even on a page with no active editor. The visible
  // page owns the runtime; the core only asks the same button the learner uses.
  if (command === 'run') {
    const button = visibleButton('#run, #test-run, [data-core-run]');
    if (!button) return { ok: false, error: 'No available Run action on this page.' };
    button.click();
    return { ok: true };
  }
  if (command === 'stop') {
    const button = visibleButton('#stop, #stop-run, [data-core-stop]');
    if (!button) return { ok: false, error: 'No visible Stop action on this page.' };
    button.click();
    return { ok: true };
  }

  const current = editorOrError();
  if (current.error) return { ok: false, error: current.error };
  const editor = current.editor;

  switch (command) {
    case 'snapshot':
      return { ok: true, language: editor.getLanguage(), code: editor.getValue(), selection: editor.getSelection(), range: editor.getSelectionRange() };
    case 'insert': {
      if (typeof payload.text !== 'string') return { ok: false, error: 'Text is required.' };
      editor.insert(payload.text);
      return { ok: true, range: editor.getSelectionRange() };
    }
    case 'replace': {
      if (typeof payload.text !== 'string') return { ok: false, error: 'Text is required.' };
      if (payload.text.length > 240 && payload.confirmed !== true) return { ok: false, needsConfirmation: true, error: 'This large replacement needs confirmation.' };
      const code = editor.getValue();
      const parsed = readRange(payload.range, code.length);
      if (parsed.error) return { ok: false, error: parsed.error };
      const selected = editor.getSelectionRange();
      const start = parsed.range?.start ?? selected.start;
      const end = parsed.range?.end ?? selected.end;
      editor.selectRange(start, end, { focus: false });
      editor.insert(payload.text);
      return { ok: true, range: { start, end: start + payload.text.length } };
    }
    case 'select': {
      const code = editor.getValue();
      const parsed = readRange(payload.range, code.length);
      if (parsed.error) return { ok: false, error: parsed.error };
      if (parsed.range) {
        editor.selectRange(parsed.range.start, parsed.range.end);
        return { ok: true, selection: editor.getSelection(), range: editor.getSelectionRange() };
      }
      const expression = String(payload.expression ?? payload.text ?? '');
      if (!expression) return { ok: false, error: 'A range or expression is required.' };
      const start = code.indexOf(expression);
      if (start < 0) return { ok: false, error: 'Expression not found in the current draft.' };
      editor.selectRange(start, start + expression.length);
      return { ok: true, selection: editor.getSelection(), range: editor.getSelectionRange() };
    }
    case 'find': return { ok: editor.find(String(payload.text || '')) };
    case 'undo': editor.undo(); return { ok: true };
    case 'redo': editor.redo(); return { ok: true };
    case 'focus': editor.focus(); return { ok: true };
    default: return { ok: false, error: 'Unknown editor command.' };
  }
}

// One guard for every run handler, including the Playground's custom handler.
// The visible page owns execution, so a burst of voice commands must not press
// Run twice before the first press has had a chance to change the UI.
function guardRun(handler) {
  return payload => {
    const now = Date.now();
    if (now - lastRunRequest < 300) return { ok: false, error: 'A run was just requested.' };
    lastRunRequest = now;
    try {
      const result = handler(payload);
      if (result && result.ok === false) lastRunRequest = 0;
      return result;
    } catch (error) {
      lastRunRequest = 0;
      throw error;
    }
  };
}

function guarded(key, handler) {
  return key === 'run' ? guardRun(handler) : handler;
}

for (const command of ['snapshot', 'insert', 'replace', 'select', 'find', 'undo', 'redo', 'focus', 'run', 'stop']) {
  handlers.set(command, guarded(command, payload => builtin(command, payload)));
}

export function registerCoreCommand(name, handler) {
  const key = String(name || '').trim();
  if (!key || typeof handler !== 'function') throw new TypeError('A command name and handler function are required.');
  const registered = guarded(key, handler);
  handlers.set(key, registered);
  return () => {
    if (handlers.get(key) === registered) handlers.delete(key);
  };
}

export function executeCoreCommand(command, payload = {}) {
  const name = String(command || '').trim();
  const handler = handlers.get(name);
  const data = payload && typeof payload === 'object' ? payload : {};
  let result;
  try {
    result = handler ? handler(data) : { ok: false, error: 'Unknown editor command.' };
  } catch (error) {
    result = { ok: false, error: String(error?.message || error) };
  }
  if (result === undefined) result = { ok: true };
  else if (!result || typeof result !== 'object') result = { ok: Boolean(result) };
  try {
    document.dispatchEvent(new CustomEvent('codefield:command-complete', { detail: { command: name, ok: Boolean(result.ok), error: result.error || '' } }));
  } catch {}
  return result;
}

// The ready promise exists as soon as this module is evaluated. The external
// voice client can await it instead of polling for the idle-loaded shell.
let resolveReady;
let coreReady = false;
const localReady = new Promise(resolve => { resolveReady = resolve; });
const existingReady = typeof window !== 'undefined' && window.codefieldCoreReady && typeof window.codefieldCoreReady.then === 'function' ? window.codefieldCoreReady : null;
const readyPromise = existingReady || localReady;
if (typeof window !== 'undefined' && !(window.codefieldCoreReady && typeof window.codefieldCoreReady.then === 'function')) window.codefieldCoreReady = readyPromise;

export function isCoreReady() {
  return coreReady;
}

// Set window.codefieldCore first, then resolve and announce. A second call is
// harmless: it cannot replace a ready surface or fire a second ready event.
export function markCoreReady(core) {
  if (coreReady) return readyPromise;
  if (!core || typeof core.execute !== 'function') throw new TypeError('A core surface with execute() is required.');
  coreReady = true;
  if (typeof window !== 'undefined') window.codefieldCore = core;
  resolveReady?.();
  try {
    document.dispatchEvent(new CustomEvent('codefield:core-ready', { detail: { version: Number(core.version) || 1 } }));
  } catch {}
  return readyPromise;
}
