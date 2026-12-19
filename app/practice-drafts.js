// Per-language and per-variant practice drafts (LC04).
//
// The legacy practice store keeps `drafts[key]` as a string because other
// Codefield pages (Voice, Playground problem handoff, workspace library) read
// and write that shape. Cursor and last-run metadata live in
// `draftMeta[key]`, while `readDraft` normalizes both legacy strings and
// structured drafts to one stable result.

function limitText(value, max) {
  const text = String(value ?? '');
  return text.length <= max ? text : text.slice(0, Math.max(0, max - 1)) + '…';
}

function safeValue(value, depth = 0) {
  if (value === null || typeof value === 'boolean') return value;
  if (typeof value === 'number') return Number.isFinite(value) ? value : String(value);
  if (typeof value === 'string') return limitText(value, 800);
  if (value === undefined) return undefined;
  if (depth >= 5) return '[nested]';
  if (Array.isArray(value)) return value.slice(0, 40).map(item => safeValue(item, depth + 1));
  if (typeof value === 'object') {
    const copy = {};
    for (const key of Object.keys(value).slice(0, 30)) {
      if (key === '__proto__' || key === 'constructor' || key === 'prototype') continue;
      const next = safeValue(value[key], depth + 1);
      if (next !== undefined) copy[key] = next;
    }
    return copy;
  }
  return undefined;
}

function cleanText(value, max) {
  return limitText(String(value ?? '').replace(/\s+/g, ' ').trim(), max);
}

function normalizeRange(range, length = 0) {
  const size = Math.max(0, Math.floor(Number(length) || 0));
  const clamp = value => Math.max(0, Math.min(size, Math.floor(Number(value) || 0)));
  if (typeof range === 'number') {
    const at = clamp(range);
    return {start: at, end: at};
  }
  if (!range || typeof range !== 'object') return {start: 0, end: 0};
  const rawStart = clamp(range.start);
  const rawEnd = clamp(range.end ?? rawStart);
  return rawStart <= rawEnd
    ? {start: rawStart, end: rawEnd}
    : {start: rawEnd, end: rawStart};
}

function normalizeLastRun(run) {
  if (!run || typeof run !== 'object' || Array.isArray(run)) return null;
  const rows = Array.isArray(run.results) ? run.results.slice(0, 80) : [];
  const results = rows.map(row => {
    if (!row || typeof row !== 'object') return null;
    const next = {};
    if (row.passed === true || row.passed === false || row.passed === null) next.passed = row.passed;
    if (row.skipped === true) next.skipped = true;
    if (Number.isInteger(row.index)) next.index = row.index;
    for (const key of ['input', 'expected', 'actual']) {
      if (Object.hasOwn(row, key)) next[key] = safeValue(row[key]);
    }
    if (typeof row.error === 'string' && row.error) next.error = limitText(row.error, 500);
    if (Array.isArray(row.logs)) next.logs = row.logs.slice(-20).map(line => limitText(line, 500));
    if (typeof row.status === 'string') next.status = cleanText(row.status, 30);
    return next;
  }).filter(Boolean);

  const report = run.report && typeof run.report === 'object' && !Array.isArray(run.report)
    ? {
        ok: Boolean(run.report.ok),
        loadError: limitText(run.report.loadError || '', 500),
        stderr: limitText(run.report.stderr || '', 1500),
        diagnostics: safeValue(run.report.diagnostics || []),
        errorInfo: safeValue(run.report.errorInfo || null),
        language: cleanText(run.report.language || '', 40)
      }
    : {ok: Boolean(run.ok)};

  return {
    at: cleanText(run.at || '', 40),
    revision: cleanText(run.revision || '', 120),
    language: cleanText(run.language || report.language || '', 40),
    ok: run.ok === true,
    passed: Number.isFinite(Number(run.passed)) ? Math.max(0, Math.floor(Number(run.passed))) : 0,
    total: Number.isFinite(Number(run.total)) ? Math.max(0, Math.floor(Number(run.total))) : results.length,
    status: cleanText(run.status || '', 40),
    results,
    report
  };
}

/** Stable draft key shared with the Playground problem handoff and Voice. */
export function draftKey({slug = '', language = 'javascript', variant = false} = {}) {
  const id = String(slug || '').trim();
  if (!id) return '';
  const code = String(language || 'javascript');
  return (code === 'javascript' || !code ? id : `${id}:${code}`) + (variant ? ':harder' : '');
}

/** Read one draft as {code, cursor: {start, end}, lastRun}. Missing keys return null. */
export function readDraft(store, key) {
  if (!store || typeof store !== 'object' || !key) return null;
  const drafts = store.drafts && typeof store.drafts === 'object' ? store.drafts : null;
  if (!drafts || !Object.hasOwn(drafts, key)) return null;
  const raw = drafts[key];
  const meta = store.draftMeta && typeof store.draftMeta === 'object' ? store.draftMeta[key] : null;
  let code = '';
  let cursorSource = meta?.cursor;
  let lastRunSource = meta?.lastRun;

  if (typeof raw === 'string') {
    code = raw;
  } else if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    code = typeof raw.code === 'string' ? raw.code : '';
    if (raw.cursor !== undefined) cursorSource = raw.cursor;
    if (raw.lastRun !== undefined) lastRunSource = raw.lastRun;
  } else {
    return {code: '', cursor: {start: 0, end: 0}, lastRun: null};
  }

  return {
    code,
    cursor: normalizeRange(cursorSource, code.length),
    lastRun: normalizeLastRun(lastRunSource)
  };
}

/**
 * Write one draft. `store.drafts[key]` stays a string for the other Codefield
 * surfaces; cursor and lastRun are kept in `store.draftMeta[key]`.
 */
export function writeDraft(store, key, state = {}) {
  if (!store || typeof store !== 'object' || !key) return null;
  if (!store.drafts || typeof store.drafts !== 'object') store.drafts = {};
  if (!store.draftMeta || typeof store.draftMeta !== 'object') store.draftMeta = {};
  const existing = readDraft(store, key);
  const code = typeof state?.code === 'string' ? state.code : existing?.code ?? '';
  const cursor = normalizeRange(state?.cursor ?? existing?.cursor, code.length);
  const lastRun = state?.lastRun === undefined
    ? existing?.lastRun ?? null
    : normalizeLastRun(state.lastRun);
  store.drafts[key] = code;
  if (cursor.start || cursor.end || lastRun) store.draftMeta[key] = {cursor, lastRun};
  else delete store.draftMeta[key];
  return {code, cursor, lastRun};
}

/** Compatibility helper for callers that only need the code string. */
export function draftCode(store, key, fallback = '') {
  const draft = readDraft(store, key);
  return draft === null ? fallback : draft.code;
}
