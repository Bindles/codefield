// Offline reference snapshots (DOC11).
//
// Stores the readable text and metadata of a previously viewed official page
// in bounded local storage. The Language Reference uses it when offline or
// when the reader is unavailable, and shows the reference version and how old
// the saved copy is. The module has no DOM dependency at import time.

export const REFERENCE_CACHE_KEY = 'codefield.reference.snapshots.v1';
export const REFERENCE_CACHE_VERSION = 1;
export const DEFAULT_MAX_ENTRIES = 12;
export const DEFAULT_MAX_TEXT_CHARS = 24000;
export const STALE_AFTER_MS = 7 * 24 * 60 * 60 * 1000;

function baseUrl() {
  try { return globalThis.location?.href || 'https://codefield.local/'; }
  catch { return 'https://codefield.local/'; }
}

export function normalizeReferenceUrl(value) {
  const text = String(value ?? '').trim();
  if (!text) return '';
  try {
    const url = new URL(text, baseUrl());
    url.hash = '';
    return url.href;
  } catch {
    return text;
  }
}

export function textBytes(text) {
  const value = String(text ?? '');
  try {
    return new TextEncoder().encode(value).length;
  } catch {
    return value.length;
  }
}

function cleanText(value, max) {
  const text = String(value ?? '').replace(/\s+/g, ' ').trim();
  return text.length <= max ? text : text.slice(0, Math.max(0, max - 1)).trimEnd() + '…';
}

function timestamp(value, fallback) {
  const number = typeof value === 'number' ? value : Date.parse(String(value ?? ''));
  return Number.isFinite(number) && number > 0 ? Math.trunc(number) : fallback;
}

/**
 * Age and freshness for a saved snapshot. Entries older than `staleAfterMs`
 * are marked stale but stay readable; the caller decides how to show that.
 */
export function freshnessFor(entry = {}, {now = Date.now(), staleAfterMs = STALE_AFTER_MS} = {}) {
  const viewedAtMs = timestamp(entry.viewedAtMs ?? entry.viewedAt, now);
  const ageMs = Math.max(0, Math.max(0, Number(now) || 0) - viewedAtMs);
  const ageDays = Math.floor(ageMs / 86400000);
  const ageHours = Math.floor(ageMs / 3600000);
  const ageMinutes = Math.floor(ageMs / 60000);
  const stale = ageMs > Math.max(0, Number(staleAfterMs) || STALE_AFTER_MS);
  let label;
  if (ageMs < 60000) label = 'viewed just now';
  else if (ageMinutes < 60) label = `viewed ${ageMinutes} ${ageMinutes === 1 ? 'minute' : 'minutes'} ago`;
  else if (ageHours < 24) label = `viewed ${ageHours} ${ageHours === 1 ? 'hour' : 'hours'} ago`;
  else label = `viewed ${ageDays} ${ageDays === 1 ? 'day' : 'days'} ago`;
  return {
    ageMs,
    ageDays,
    stale,
    label,
    staleLabel: stale ? `stale · ${label}` : label,
    viewedAt: new Date(viewedAtMs).toISOString()
  };
}

/**
 * Turn a loaded official page document into bounded readable text. Scripts,
 * navigation, style and hidden decoration are skipped.
 */
export function readableTextFromDocument(doc, {maxChars = DEFAULT_MAX_TEXT_CHARS} = {}) {
  if (!doc) return '';
  const root = doc.body || doc.documentElement || doc;
  const limit = Math.max(200, Math.min(200000, Number(maxChars) || DEFAULT_MAX_TEXT_CHARS));
  const selector = 'h1,h2,h3,h4,p,li,pre,blockquote,dt,dd,td,th';
  let nodes = [];
  try { nodes = [...root.querySelectorAll(selector)]; } catch { nodes = []; }
  const parts = [];
  const seen = new Set();
  const push = raw => {
    const text = String(raw ?? '').replace(/\s+/g, ' ').trim();
    if (!text || seen.has(text)) return;
    seen.add(text);
    parts.push(text);
  };
  if (!nodes.length) {
    push(root.innerText ?? root.textContent ?? '');
  } else {
    for (const node of nodes) {
      try {
        if (node.closest?.('script,style,noscript,nav,header,footer,[aria-hidden="true"]')) continue;
      } catch {}
      push(node.innerText ?? node.textContent ?? '');
      if (parts.join('\n').length > limit * 1.4) break;
    }
  }
  let text = parts.join('\n');
  if (text.length > limit) text = text.slice(0, limit - 1).trimEnd() + '…';
  return text;
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * A clean, script-free document for the sandboxed reader iframe. The text is
 * escaped and line breaks are preserved with CSS; no remote resources load.
 */
export function snapshotDocumentHtml(entry = {}, {freshness = null} = {}) {
  const title = escapeHtml(entry.title || 'Saved reference page');
  const version = escapeHtml(entry.referenceVersion || entry.version || 'Reference version not recorded');
  const viewed = freshness?.staleLabel || freshness?.label || (entry.viewedAt ? `viewed ${entry.viewedAt}` : 'saved offline');
  const body = escapeHtml(entry.text || 'No readable text was saved for this page.');
  const url = escapeHtml(entry.url || '');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title} — saved offline</title>
<style>
:root{color-scheme:dark}
*{box-sizing:border-box}
html,body{margin:0;background:#0f171e;color:#e4ecea;font:15px/1.65 ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif}
.snapshot-bar{display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px;padding:11px 22px;border-bottom:1px solid #293b45;background:#142230;color:#b8c8c5;font-size:11px;letter-spacing:.01em}
.snapshot-bar strong{color:#d7ffed;font-size:12px}
.snapshot-bar .fresh{color:#e7c98a}
article{max-width:86ch;margin:0 auto;padding:26px clamp(18px,5vw,52px) 46px}
h1{margin:0 0 18px;color:#f4efff;font-size:clamp(24px,3.4vw,38px);line-height:1.15;letter-spacing:-.02em;overflow-wrap:anywhere}
.snapshot-text{white-space:pre-wrap;overflow-wrap:anywhere;color:#d2dedb}
.snapshot-source{margin:30px 0 0;padding-top:16px;border-top:1px solid #293b45;font-size:12px}
.snapshot-source a{color:#9bd8ff}
</style>
</head>
<body data-offline-snapshot="1" data-source-url="${url}">
<header class="snapshot-bar"><strong>Saved reference page</strong><span>${version}</span><span class="fresh">${escapeHtml(viewed)}</span></header>
<article>
<h1>${title}</h1>
<div class="snapshot-text">${body}</div>
<p class="snapshot-source">${url ? `<a href="${url}" target="_blank" rel="noopener noreferrer">Open the original ↗</a>` : ''}</p>
</article>
</body>
</html>`;
}

/**
 * Bounded snapshot store. `storage` is any localStorage-like object with
 * getItem/setItem/removeItem. If storage is missing or full, the cache falls
 * back to memory for the life of the page instead of throwing.
 */
export function createReferenceCache({
  storage = null,
  now = () => Date.now(),
  maxEntries = DEFAULT_MAX_ENTRIES,
  maxTextChars = DEFAULT_MAX_TEXT_CHARS
} = {}) {
  const entryLimit = Math.max(1, Math.min(64, Math.trunc(Number(maxEntries) || DEFAULT_MAX_ENTRIES)));
  const textLimit = Math.max(200, Math.min(200000, Math.trunc(Number(maxTextChars) || DEFAULT_MAX_TEXT_CHARS)));
  let memory = null;

  function emptyStore() {
    return {version: REFERENCE_CACHE_VERSION, entries: {}};
  }

  function validEntry(entry) {
    if (!entry || typeof entry !== 'object') return false;
    const url = normalizeReferenceUrl(entry.url);
    return Boolean(url) && typeof entry.text === 'string' && entry.text.length > 0;
  }

  function normaliseStore(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return emptyStore();
    const entries = {};
    const source = raw.entries && typeof raw.entries === 'object' && !Array.isArray(raw.entries) ? raw.entries : {};
    for (const [key, entry] of Object.entries(source)) {
      if (!validEntry(entry)) continue;
      const url = normalizeReferenceUrl(entry.url || key);
      if (!url) continue;
      entries[url] = {
        url,
        language: cleanText(entry.language, 40),
        title: cleanText(entry.title, 180),
        text: String(entry.text).slice(0, textLimit),
        version: cleanText(entry.version, 80),
        referenceVersion: cleanText(entry.referenceVersion || entry.version, 80),
        viewedAt: new Date(timestamp(entry.viewedAtMs ?? entry.viewedAt, 0)).toISOString(),
        viewedAtMs: timestamp(entry.viewedAtMs ?? entry.viewedAt, 0),
        bytes: textBytes(entry.text)
      };
    }
    return {version: REFERENCE_CACHE_VERSION, entries};
  }

  function read() {
    if (memory) return normaliseStore(memory);
    if (!storage || typeof storage.getItem !== 'function') return emptyStore();
    try {
      const raw = storage.getItem(REFERENCE_CACHE_KEY);
      if (!raw) return emptyStore();
      return normaliseStore(JSON.parse(raw));
    } catch {
      return emptyStore();
    }
  }

  function write(store) {
    memory = store;
    if (!storage || typeof storage.setItem !== 'function') return false;
    try {
      storage.setItem(REFERENCE_CACHE_KEY, JSON.stringify(store));
      return true;
    } catch {
      // Quota or blocked storage: keep the in-memory copy so the page still
      // works, and trim older entries on a later attempt.
      return false;
    }
  }

  function prune(store) {
    const list = Object.values(store.entries).sort((a, b) => b.viewedAtMs - a.viewedAtMs);
    for (const entry of list.slice(entryLimit)) delete store.entries[entry.url];
    return store;
  }

  function load(url, options = {}) {
    const key = normalizeReferenceUrl(url);
    if (!key) return null;
    const entry = read().entries[key];
    if (!entry) return null;
    const freshness = freshnessFor(entry, {now: options.now ?? now(), staleAfterMs: options.staleAfterMs});
    return {...entry, freshness};
  }

  function save(input = {}) {
    const url = normalizeReferenceUrl(input.url);
    const rawText = String(input.text ?? '').trim();
    if (!url || !rawText) return null;
    const viewedAtMs = timestamp(input.viewedAtMs ?? input.viewedAt, Math.max(1, Math.trunc(Number(now()) || Date.now())));
    const text = rawText.length > textLimit ? rawText.slice(0, textLimit - 1).trimEnd() + '…' : rawText;
    const version = cleanText(input.version, 80);
    const referenceVersion = cleanText(input.referenceVersion || input.version, 80);
    const entry = {
      url,
      language: cleanText(input.language, 40),
      title: cleanText(input.title || 'Official documentation', 180),
      text,
      version,
      referenceVersion,
      viewedAt: new Date(viewedAtMs).toISOString(),
      viewedAtMs,
      bytes: textBytes(text)
    };
    const store = prune(read());
    store.entries[url] = entry;
    const trimmed = prune(store);
    const written = write(trimmed);
    if (!written && storage && typeof storage.setItem === 'function' && Object.keys(trimmed.entries).length > 1) {
      // Free space by dropping the oldest saved pages, then try once more.
      const oldest = Object.values(trimmed.entries).filter(item => item.url !== url).sort((a, b) => a.viewedAtMs - b.viewedAtMs)[0];
      if (oldest) {
        delete trimmed.entries[oldest.url];
        write(trimmed);
      }
    }
    return {...entry, freshness: freshnessFor(entry, {now: now()})};
  }

  function remove(url) {
    const key = normalizeReferenceUrl(url);
    if (!key) return false;
    const store = read();
    if (!Object.hasOwn(store.entries, key)) return false;
    delete store.entries[key];
    write(store);
    return true;
  }

  function list() {
    return Object.values(read().entries)
      .sort((a, b) => b.viewedAtMs - a.viewedAtMs)
      .map(entry => ({...entry, freshness: freshnessFor(entry, {now: now()})}));
  }

  function clear() {
    memory = emptyStore();
    if (storage && typeof storage.removeItem === 'function') {
      try { storage.removeItem(REFERENCE_CACHE_KEY); } catch {}
    }
    return true;
  }

  return {
    key: REFERENCE_CACHE_KEY,
    load,
    save,
    remove,
    list,
    clear,
    get size() { return Object.keys(read().entries).length; }
  };
}
