// Shared run lifecycle and selection events for the pages that do not load
// app.js: the voice workspace, Learn checkpoints and Practice runs. The event
// names and payloads match the Playground contract in docs/core-ready-tasks.md
// section 6, so an external client sees one surface on every page.
//
// Every helper is defensive: a missing document, a listener that throws, or a
// stale run must never break the page or emit a second result.

function cleanLanguage(language) {
  try {
    const value = typeof language === 'function' ? language() : language;
    return String(value ?? '');
  } catch {
    return '';
  }
}

function cleanSource(source) {
  return source === 'auto' ? 'auto' : 'manual';
}

function clockNow(now) {
  if (typeof now === 'function') {
    try {
      const value = now();
      if (Number.isFinite(value)) return value;
    } catch {}
  }
  try {
    if (typeof performance !== 'undefined' && typeof performance.now === 'function' && Number.isFinite(performance.now())) {
      return performance.now();
    }
  } catch {}
  return Date.now();
}

/**
 * Detail for `codefield:run-state`. `state` is `start`, `settle` or `error`.
 */
export function runStateDetail(state, {language = '', source = 'manual'} = {}) {
  const next = ['start', 'settle', 'error'].includes(state) ? state : 'error';
  return {state: next, language: cleanLanguage(language), source: cleanSource(source)};
}

/**
 * Detail for `codefield:run-complete`. Matches app.js emitRunComplete:
 * `{ok, output, value, error, durationMs, language, source}`. A missing
 * timestamp still produces a finite number so clients can read durationMs.
 */
export function runCompleteDetail(result, {language = '', source = 'manual', startedAt = null, now = null} = {}) {
  const payload = {
    ok: Boolean(result?.ok),
    output: String(result?.output || ''),
    value: result?.value ?? null,
    error: String(result?.error || ''),
    language: cleanLanguage(language),
    source: cleanSource(source)
  };
  const finished = Number.isFinite(now) ? now : clockNow(null);
  payload.durationMs = Number.isFinite(startedAt) ? Math.max(0, Math.round(finished - startedAt)) : 0;
  return payload;
}

/**
 * Detail for `codefield:selection-change`, read from an editor model.
 */
export function selectionDetail(editor, language = '') {
  let text = '';
  let range = null;
  try {
    if (typeof editor?.getSelection === 'function') text = String(editor.getSelection() || '');
    if (typeof editor?.getSelectionRange === 'function') range = editor.getSelectionRange() || null;
  } catch {}
  return {text, range, language: cleanLanguage(language)};
}

function dispatchTo(doc, type, detail, dispatch) {
  if (typeof dispatch === 'function') {
    try {
      dispatch(type, detail);
    } catch {}
    return true;
  }
  if (!doc || typeof doc.dispatchEvent !== 'function') return false;
  try {
    doc.dispatchEvent(new CustomEvent(type, {detail}));
    return true;
  } catch {
    return false;
  }
}

/**
 * One run lifecycle for one trigger (`manual` or `auto`).
 *
 * `start()` returns an id. Pass that id to `settle()` / `cancel()` so a stale
 * run can never settle a newer run that started while it was in flight.
 * `start()` supersedes an active run without emitting a result for it: the
 * superseded run is stale and must stay silent. A settled run emits exactly
 * one state event (`settle` when `result.ok` is true, else `error`) followed by
 * one `codefield:run-complete`. `cancel()` forgets the active run silently.
 */
export function createRunLifecycle({
  source = 'manual',
  language = '',
  document: doc = globalThis.document,
  now = null,
  dispatch = null
} = {}) {
  const trigger = cleanSource(source);
  let active = null;
  let sequence = 0;

  const emit = (type, detail) => {
    dispatchTo(doc, type, detail, dispatch);
  };

  return {
    get active() {
      return active !== null;
    },
    get id() {
      return active ? active.id : null;
    },
    start({language: lang} = {}) {
      const id = ++sequence;
      active = {
        id,
        startedAt: clockNow(now),
        language: lang === undefined ? cleanLanguage(language) : cleanLanguage(lang)
      };
      emit('codefield:run-state', runStateDetail('start', {language: active.language, source: trigger}));
      return id;
    },
    settle(result, {id, language: lang} = {}) {
      if (!active || (id !== undefined && id !== active.id)) return false;
      const run = active;
      active = null;
      const runLanguage = lang === undefined ? run.language : cleanLanguage(lang);
      const state = result && result.ok === true ? 'settle' : 'error';
      const payload = runCompleteDetail(result, {
        language: runLanguage,
        source: trigger,
        startedAt: run.startedAt,
        now: clockNow(now)
      });
      emit('codefield:run-state', runStateDetail(state, {language: runLanguage, source: trigger}));
      emit('codefield:run-complete', payload);
      return true;
    },
    cancel(id) {
      if (!active) return false;
      if (id !== undefined && id !== active.id) return false;
      active = null;
      return true;
    }
  };
}

/**
 * Selection emitter for one page. Duplicate `{text, range, language}` payloads
 * are dropped, and `reset()` is called when the page mounts a new editor.
 */
export function createSelectionEmitter({
  language = '',
  document: doc = globalThis.document,
  dispatch = null
} = {}) {
  let lastKey = '';
  return {
    emit(editor) {
      if (!editor || typeof editor.getSelection !== 'function') return false;
      const detail = selectionDetail(editor, language);
      const key = JSON.stringify(detail);
      if (key === lastKey) return false;
      lastKey = key;
      dispatchTo(doc, 'codefield:selection-change', detail, dispatch);
      return true;
    },
    reset() {
      lastKey = '';
    }
  };
}

/**
 * Listen for textarea selection changes inside an editor host. Capture phase
 * matches the Playground listener (`#editor` capture) because textarea
 * selectionchange does not bubble. Returns a detach function.
 */
export function bindSelectionEvents(host, getEditor, emitter) {
  if (!host || typeof host.addEventListener !== 'function' || typeof getEditor !== 'function' || !emitter) {
    return () => {};
  }
  const handler = () => {
    try {
      emitter.emit(getEditor());
    } catch {}
  };
  host.addEventListener('selectionchange', handler, true);
  return () => {
    try {
      host.removeEventListener('selectionchange', handler, true);
    } catch {}
  };
}
