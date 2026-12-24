// Narrow session context for the wired start -> Learn -> Practice -> Playground
// flow (U04 flow core).
//
// Fields: file, language, lesson, and problem. Page mode (`mode` in a link)
// is a route default or link override, not a stored flow field. The full
// session-context contract stays for the Learn hub and frozen contracts.

import { contextUrl, routeKeyFromHref } from './context-route.js';

export const FLOW_CONTEXT_FIELDS = Object.freeze(['file', 'language', 'lesson', 'problem']);
export const FLOW_CONTEXT_STORAGE_KEY = 'codefield.session.context.v1';
const LESSON_ID = /^[A-Za-z0-9][A-Za-z0-9._-]{0,119}$/;

/** One lesson-id shape for session context, picker recovery and search links. */
export function isLessonId(value) {
  return typeof value === 'string' && LESSON_ID.test(value.trim());
}

const FLOW_CONTEXT_VERSION = 1;
const URL_PARAMS = Object.freeze({
  file: 'file',
  language: 'language',
  lesson: 'lesson',
  problem: 'p'
});
const URL_ALIASES = Object.freeze({ problem: 'problem' });
const URL_KEYS = new Set([
  ...Object.values(URL_PARAMS),
  ...Object.values(URL_ALIASES),
  'mode',
  'view',
  'project',
  'runtime',
  'course'
]);
const ROUTE_MODES = Object.freeze({
  'index.html': 'code',
  'learn.html': 'lesson',
  'problems-v2.html': 'learn'
});
const ROUTE_LANGUAGES = Object.freeze({
  'index.html': 'ruby',
  'learn.html': 'javascript',
  'problems-v2.html': 'javascript'
});

function clean(value) {
  return typeof value === 'string' ? value.trim() : '';
}

export function normalizeFlowContext(value = {}) {
  const context = { file: '', language: '', lesson: '', problem: '' };
  if (!value || typeof value !== 'object') return context;
  for (const field of FLOW_CONTEXT_FIELDS) context[field] = clean(value[field]);
  return context;
}

function readSavedFlow(storage) {
  try {
    const raw = storage?.getItem?.(FLOW_CONTEXT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.version !== FLOW_CONTEXT_VERSION || !parsed.context || typeof parsed.context !== 'object') {
      return null;
    }
    return normalizeFlowContext(parsed.context);
  } catch {
    return null;
  }
}

function pickParam(params, field) {
  const key = URL_PARAMS[field];
  if (params.has(key)) return { value: clean(params.get(key)), present: true };
  const alias = URL_ALIASES[field];
  if (alias && params.has(alias)) return { value: clean(params.get(alias)), present: true };
  return { value: '', present: false };
}

/** Read the wired flow fields from a link. No defaults are applied. */
export function parseFlowContext(href = '') {
  const url = contextUrl(href);
  const params = url?.searchParams || new URLSearchParams();
  const context = normalizeFlowContext({});
  const cleared = [];
  for (const field of FLOW_CONTEXT_FIELDS) {
    const picked = pickParam(params, field);
    if (!picked.present) continue;
    if (!picked.value) {
      cleared.push(field);
      continue;
    }
    context[field] = picked.value;
  }
  const extra = {};
  for (const [key, value] of params) {
    if (!URL_KEYS.has(key)) extra[key] = value;
  }
  return {
    validUrl: Boolean(url),
    route: routeKeyFromHref(href),
    context,
    cleared,
    extra
  };
}

/** Resolve the wired flow context: URL, saved session, route defaults. */
export function resolveFlowContext({
  href = '',
  route = '',
  saved = undefined,
  storage = undefined,
  defaults = undefined
} = {}) {
  const parsed = parseFlowContext(href);
  const targetRoute = routeKeyFromHref(route) || parsed.route;
  const savedContext = saved === undefined
    ? (storage === undefined ? normalizeFlowContext({}) : (readSavedFlow(storage) || normalizeFlowContext({})))
    : normalizeFlowContext(saved);
  const routeDefaults = normalizeFlowContext(defaults === undefined
    ? { language: ROUTE_LANGUAGES[targetRoute] || '' }
    : defaults);
  const context = normalizeFlowContext({});
  const sources = {};
  for (const field of FLOW_CONTEXT_FIELDS) {
    sources[field] = 'empty';
    if (parsed.cleared.includes(field)) continue;
    const candidates = [
      ['url', parsed.context[field]],
      ['session', savedContext[field]],
      ['default', routeDefaults[field]]
    ];
    for (const [source, value] of candidates) {
      if (!value) continue;
      context[field] = value;
      sources[field] = source;
      break;
    }
  }
  return { route: targetRoute, context, sources };
}

/** Save only named flow fields, keeping other stored session fields intact. */
export function rememberFlowContext(storage, patch = {}, { now = new Date().toISOString() } = {}) {
  try {
    if (!storage?.setItem) return null;
    let stored = {};
    const raw = storage.getItem?.(FLOW_CONTEXT_STORAGE_KEY);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (parsed?.version === FLOW_CONTEXT_VERSION && parsed.context && typeof parsed.context === 'object') {
          stored = { ...parsed.context };
        }
      } catch {}
    }
    const flow = normalizeFlowContext(patch);
    for (const field of FLOW_CONTEXT_FIELDS) {
      if (Object.hasOwn(patch || {}, field)) stored[field] = flow[field];
    }
    storage.setItem(FLOW_CONTEXT_STORAGE_KEY, JSON.stringify({
      version: FLOW_CONTEXT_VERSION,
      context: stored,
      updatedAt: now
    }));
    return normalizeFlowContext(stored);
  } catch {
    return null;
  }
}

/** Build a link for the wired flow. Context fields come first; base extras stay. */
export function flowHref(route, context = {}, { base = '', overrides = {}, hash = '' } = {}) {
  const target = routeKeyFromHref(route) || routeKeyFromHref(base);
  if (!target) return '';
  const values = normalizeFlowContext(context);
  const patch = overrides && typeof overrides === 'object' ? overrides : {};
  for (const field of FLOW_CONTEXT_FIELDS) {
    if (Object.hasOwn(patch, field)) values[field] = clean(patch[field]);
  }
  const mode = Object.hasOwn(patch, 'view')
    ? clean(patch.view)
    : (ROUTE_MODES[target] || '');
  const params = new URLSearchParams();
  for (const field of FLOW_CONTEXT_FIELDS) {
    if (values[field]) params.set(URL_PARAMS[field], values[field]);
  }
  if (mode) params.set('mode', mode);
  const baseUrl = base ? contextUrl(base) : null;
  if (baseUrl) {
    for (const [key, value] of baseUrl.searchParams) {
      if (!URL_KEYS.has(key)) params.append(key, value);
    }
  }
  const safeHash = hash ? (String(hash).startsWith('#') ? String(hash) : '#' + String(hash)) : '';
  const search = params.toString();
  return './' + target + (search ? '?' + search : '') + safeHash;
}
