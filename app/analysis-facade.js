// Lazy loader for the inference/preview analysis graph. The editor can paint
// before this graph loads; interactive paths await loadAnalysis() or trigger
// it and receive an analysis-ready callback to refresh the visible readouts.
let loaded = null;
let promise = null;
const listeners = new Set();

export function isAnalysisLoaded() {
  return Boolean(loaded);
}

export function onAnalysisReady(callback) {
  if (typeof callback !== 'function') return () => {};
  if (loaded) {
    queueMicrotask(() => { try { callback(loaded); } catch {} });
    return () => {};
  }
  listeners.add(callback);
  return () => listeners.delete(callback);
}

export function loadAnalysis() {
  if (!promise) {
    promise = Promise.all([
      import('../src/inference.js'),
      import('../src/method-preview.js'),
      import('../src/method-preview-state.js'),
      import('../src/loop-preview.js')
    ]).then(([inference, preview, state, loop]) => {
      loaded = {
        inferVariables: inference.inferVariables,
        inferContext: inference.inferContext,
        inferCurrent: inference.inferCurrent,
        previewText: preview.previewText,
        expressionPreview: preview.expressionPreview,
        visibleBindings: preview.visibleBindings,
        previewKnownValue: preview.previewKnownValue,
        transformText: preview.transformText,
        buildMethodPreview: state.buildMethodPreview,
        previewKey: state.previewKey,
        receiverForMethod: state.receiverForMethod,
        loopCallAtCaret: loop.loopCallAtCaret
      };
      for (const callback of [...listeners]) {
        try { callback(loaded); } catch {}
      }
      listeners.clear();
      return loaded;
    }).catch(error => {
      promise = null;
      throw error;
    });
  }
  return promise;
}

function trigger() {
  void loadAnalysis().catch(() => {});
}

function call(name, fallback, args) {
  if (loaded) return loaded[name](...args);
  trigger();
  return typeof fallback === 'function' ? fallback(...args) : fallback;
}

const noPreview = () => ({available: false, reason: 'Preview loading…'});
const emptyLoop = () => ({available: false, reason: ''});

export const inferVariables = (...args) => call('inferVariables', () => [], args);
export const inferContext = (...args) => call('inferContext', () => null, args);
export const inferCurrent = (...args) => call('inferCurrent', () => null, args);
export const previewText = (...args) => call('previewText', result => result?.label || '', args);
export const expressionPreview = (...args) => call('expressionPreview', () => null, args);
export const visibleBindings = (...args) => call('visibleBindings', () => new Map(), args);
export const previewKnownValue = (...args) => call('previewKnownValue', () => ({available: false}), args);
export const transformText = (...args) => call('transformText', () => '', args);
export const buildMethodPreview = (...args) => call('buildMethodPreview', () => ({result: noPreview(), loop: emptyLoop(), badge: ''}), args);
export const previewKey = (...args) => call('previewKey', () => '', args);
export const receiverForMethod = (...args) => call('receiverForMethod', (receiver, name) => {
  const escaped = String(name || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return String(receiver || '').replace(new RegExp('\\.' + escaped + '(?:\\([^()]*\\))?$'), '');
}, args);
export const loopCallAtCaret = (...args) => call('loopCallAtCaret', () => null, args);
