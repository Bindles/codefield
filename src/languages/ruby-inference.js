// Shared Ruby inference hook. Kept separate from the Ruby tokenizer so the
// tokenizer can load on demand without keeping this hook, or the analysis
// graph it eventually points to, in the boot path.
let inferContext = null;
const listeners = new Set();
const changeListeners = new Set();

export function setRubyInferContext(infer) {
  if (typeof infer !== 'function') return;
  inferContext = infer;
  for (const listener of [...listeners]) {
    try { listener(); } catch {}
  }
  listeners.clear();
  for (const listener of [...changeListeners]) {
    try { listener(infer); } catch {}
  }
}

export function currentRubyInferContext() {
  return inferContext;
}

export function onRubyInferenceReady(listener) {
  if (typeof listener !== 'function') return () => {};
  if (inferContext) {
    queueMicrotask(listener);
    return () => {};
  }
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function onRubyInferenceChange(listener) {
  if (typeof listener !== 'function') return () => {};
  changeListeners.add(listener);
  return () => changeListeners.delete(listener);
}
