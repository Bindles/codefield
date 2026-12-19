// Full session context contract (U04 compatibility).
//
// The wired start -> Learn -> Practice -> Playground flow uses the narrow
// `app/flow-context.js` core with file, language, lesson, and problem. This
// full contract stays for the Learn hub and the frozen assistant/lab contracts
// that still need project, runtime, and view. Pages load extra helpers only
// when they need them.
//
// Fields: project, file, language, runtime, lesson, problem, and view.
// Read each field in this order: URL, saved session, route defaults.
// If a link or the saved session names an ID that is missing or bad, keep the
// other fields and report a recovery issue. Never reset that field silently.
//
// The module is data-only and has no DOM access, so Node tests can exercise
// every route handoff, refresh, Back, shared URL, and recovery case.

import { RUNTIMES } from './runtime-registry.js';
import { contextUrl, routeKeyFromHref } from './context-route.js';

export const CONTEXT_VERSION = 1;
export const CONTEXT_STORAGE_KEY = 'codefield.session.context.v1';

export const CONTEXT_FIELDS = Object.freeze([
  'project',
  'file',
  'language',
  'runtime',
  'lesson',
  'problem',
  'view'
]);

const RUNTIME_IDS = Object.freeze(RUNTIMES.map(runtime => runtime.id));
const FILE_ONLY_LANGUAGES = Object.freeze(['typescript', 'markdown', 'json', 'text']);
const LEGACY_COURSE_LANGUAGES = new Set(['python', 'rust', 'go']);
export const CONTEXT_LANGUAGES = Object.freeze([...new Set([...RUNTIME_IDS, ...FILE_ONLY_LANGUAGES])]);
export const CONTEXT_RUNTIMES = RUNTIME_IDS;

// `problem` and `view` keep the short parameter names that existing links use:
// `p` in Practice and `mode=problem` in Practice. The long names are accepted
// aliases so new shared URLs can spell them out. The canonical name wins when
// a link carries both. `course=python|rust|go` is the legacy Learn language link.
const URL_PARAMS = Object.freeze({
  project: 'project',
  file: 'file',
  language: 'language',
  runtime: 'runtime',
  lesson: 'lesson',
  problem: 'p',
  view: 'mode'
});

const URL_ALIASES = Object.freeze({
  problem: 'problem',
  view: 'view'
});

const URL_KEYS = new Set([
  ...Object.values(URL_PARAMS),
  ...Object.values(URL_ALIASES),
  'course'
]);

// Route defaults for the wired routes only. Other pages pass their own defaults
// or do not import this contract yet.
export const ROUTE_DEFAULTS = Object.freeze({
  'index.html': Object.freeze({ language: 'ruby', view: 'code' }),
  'learn.html': Object.freeze({ language: 'javascript', view: 'lesson' }),
  'problems-v2.html': Object.freeze({ language: 'javascript', view: 'learn' })
});

const SAFE_PROJECT = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,199}$/;
const SAFE_LESSON = /^[A-Za-z0-9][A-Za-z0-9._-]{0,119}$/;
const SAFE_PROBLEM = /^[A-Za-z0-9][A-Za-z0-9._-]{0,119}$/;
const SAFE_VIEW = /^[a-z][a-z0-9-]{0,39}$/;
const CONTROL_CHARS = /[\u0000-\u001f\u007f]/;

const SOURCE_LABELS = Object.freeze({
  url: 'The link',
  session: 'The saved session',
  default: 'This page default'
});

const INVALID_TEXT = Object.freeze({
  project: 'has a project ID that is not valid.',
  file: 'has a file name that is not valid.',
  language: 'asks for a language that Codefield does not offer.',
  runtime: 'asks for a runtime that Codefield does not offer.',
  lesson: 'has a lesson ID that is not valid.',
  problem: 'has a problem ID that is not valid.',
  view: 'asks for a view name that is not valid.'
});

const MISSING_TEXT = Object.freeze({
  project: 'points to a project that was not found.',
  file: 'points to a file that was not found.',
  language: 'asks for a language that this surface does not offer.',
  runtime: 'asks for a runtime that this surface does not offer.',
  lesson: 'points to a lesson that was not found.',
  problem: 'points to a problem that was not found.',
  view: 'asks for a view that this surface does not offer.'
});

const NEXT_STEPS = Object.freeze({
  project: 'Open Files to pick a project. Other context is kept.',
  file: 'Open Files to pick a file. Other context is kept.',
  language: 'Choose a language from the language picker.',
  runtime: 'Open Languages & runtimes to pick an offered runtime.',
  lesson: 'Open Learn to pick a lesson. Other context is kept.',
  problem: 'Open Practice to pick a problem. Other context is kept.',
  view: 'Open the page without that view, or pick an offered view.'
});

function emptyContext() {
  return {
    project: '',
    file: '',
    language: '',
    runtime: '',
    lesson: '',
    problem: '',
    view: ''
  };
}

function clean(value) {
  return typeof value === 'string' ? value.trim() : '';
}

/** Copy only known context fields, trimmed; missing or non-text fields become ''. */
function normalizeContext(value = {}) {
  const context = emptyContext();
  if (!value || typeof value !== 'object') return context;
  for (const field of CONTEXT_FIELDS) context[field] = clean(value[field]);
  return context;
}

/** Copy only fields that the patch actually names. An empty string clears a field. */
function contextPatch(value = {}) {
  const patch = {};
  if (!value || typeof value !== 'object') return patch;
  for (const field of CONTEXT_FIELDS) {
    if (Object.hasOwn(value, field)) patch[field] = clean(value[field]);
  }
  return patch;
}

/** The app page name for a link, for example `learn.html` or `iron-engine/index.html`. */
export function routeFromHref(href = '') {
  return routeKeyFromHref(href);
}

/** Remove leading `./`, query, hash, and app prefix from a route. */
function normalizeRoute(route = '') {
  const raw = String(route ?? '').trim();
  if (!raw) return '';
  if (/^[a-z][a-z0-9+.-]*:/i.test(raw)) return routeFromHref(raw);
  const path = raw.split('?')[0].split('#')[0].replace(/^\.\//, '').replace(/^\/+/, '').replace(/^app\//, '');
  return path;
}

function defaultsForRoute(route = '') {
  const key = normalizeRoute(route);
  return ROUTE_DEFAULTS[key] ? normalizeContext(ROUTE_DEFAULTS[key]) : emptyContext();
}

function pickField(params, field) {
  const canonicalKey = URL_PARAMS[field];
  if (params.has(canonicalKey)) {
    return { value: (params.get(canonicalKey) || '').trim(), present: true };
  }
  const alias = URL_ALIASES[field];
  if (alias && params.has(alias)) {
    return { value: (params.get(alias) || '').trim(), present: true };
  }
  if (field === 'language' && params.has('course')) {
    const course = (params.get('course') || '').trim().toLowerCase();
    if (LEGACY_COURSE_LANGUAGES.has(course)) return { value: course, present: true };
  }
  return { value: '', present: false };
}

function extraParams(params) {
  const extra = {};
  for (const [key, value] of params) {
    if (!URL_KEYS.has(key)) extra[key] = value;
  }
  return extra;
}

/**
 * Read context fields from a link. This reads only the URL, with no defaults.
 * A parameter with an empty value is listed in `cleared`; it blocks fallback.
 */
export function parseUrlContext(href = '') {
  const url = contextUrl(href);
  const params = url?.searchParams || new URLSearchParams();
  const context = emptyContext();
  const cleared = [];
  for (const field of CONTEXT_FIELDS) {
    const picked = pickField(params, field);
    if (!picked.present) continue;
    if (!picked.value) {
      cleared.push(field);
      continue;
    }
    context[field] = picked.value;
  }
  return {
    validUrl: Boolean(url),
    route: routeFromHref(href),
    context,
    cleared,
    extra: extraParams(params)
  };
}

/** Read the saved tab session. Corrupt, old, or blocked storage returns null. */
export function readSavedContext(storage) {
  try {
    const target = storage === undefined ? globalThis.sessionStorage : storage;
    const raw = target?.getItem?.(CONTEXT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.version !== CONTEXT_VERSION || !parsed.context || typeof parsed.context !== 'object') return null;
    return normalizeContext(parsed.context);
  } catch {
    return null;
  }
}

/** Save the full context for this tab. Returns false when storage is unavailable. */
function writeSavedContext(storage, context, { now = new Date().toISOString() } = {}) {
  try {
    if (!storage?.setItem) return false;
    storage.setItem(CONTEXT_STORAGE_KEY, JSON.stringify({
      version: CONTEXT_VERSION,
      context: normalizeContext(context),
      updatedAt: now
    }));
    return true;
  } catch {
    return false;
  }
}

/** Merge named fields into the saved session. Returns the saved context or null. */
export function rememberContext(storage, patch, options = {}) {
  const current = readSavedContext(storage) || emptyContext();
  const merged = { ...current, ...contextPatch(patch) };
  return writeSavedContext(storage, merged, options) ? merged : null;
}

function safeFile(value) {
  if (!value || value.length > 400) return false;
  if (CONTROL_CHARS.test(value) || value.includes('\\')) return false;
  const pieces = value.split('/');
  return pieces.every(piece => piece && piece.length <= 120 && piece !== '.' && piece !== '..');
}

function syntaxValid(field, value, checks = {}) {
  switch (field) {
    case 'project': return SAFE_PROJECT.test(value);
    case 'file': return safeFile(value);
    case 'lesson': return SAFE_LESSON.test(value);
    case 'problem': return SAFE_PROBLEM.test(value);
    case 'view': return SAFE_VIEW.test(value);
    case 'language':
      if (typeof checks.language === 'function') return /^[a-z0-9][a-z0-9+#._-]{0,39}$/.test(value);
      return CONTEXT_LANGUAGES.includes(value);
    case 'runtime':
      if (typeof checks.runtime === 'function') return /^[a-z0-9][a-z0-9._-]{0,59}$/.test(value);
      return RUNTIME_IDS.includes(value);
    default: return false;
  }
}

function checkValue(field, value, source, checks = {}) {
  const label = SOURCE_LABELS[source] || 'This value';
  if (!syntaxValid(field, value, checks)) {
    return {
      field,
      value,
      source,
      code: 'invalid',
      message: `${label} ${INVALID_TEXT[field]}`,
      nextStep: NEXT_STEPS[field]
    };
  }
  const check = checks[field];
  if (typeof check === 'function' && !check(value)) {
    return {
      field,
      value,
      source,
      code: 'missing',
      message: `${label} ${MISSING_TEXT[field]}`,
      nextStep: NEXT_STEPS[field]
    };
  }
  return null;
}

function runtimeMismatch(source, value, language) {
  const label = SOURCE_LABELS[source] || 'This value';
  const message = RUNTIME_IDS.includes(language)
    ? `${label} asks for runtime ${value}, but language ${language} uses runtime ${language}.`
    : `${label} asks for runtime ${value}, but language ${language} has no runtime.`;
  return {
    field: 'runtime',
    value,
    source,
    code: 'mismatch',
    message,
    nextStep: 'Remove runtime from the link, or choose the matching runtime.'
  };
}

function resolveRuntime({ urlValue, savedValue, defaultValue, cleared, context, sources, issues, checks }) {
  if (cleared) return;
  const custom = typeof checks.runtime === 'function';

  if (urlValue) {
    const issue = checkValue('runtime', urlValue, 'url', checks);
    if (issue) { issues.push(issue); return; }
    if (!custom && context.language && urlValue !== context.language) {
      issues.push(runtimeMismatch('url', urlValue, context.language));
      return;
    }
    context.runtime = urlValue;
    sources.runtime = 'url';
    return;
  }

  if (savedValue) {
    const issue = checkValue('runtime', savedValue, 'session', checks);
    if (issue) { issues.push(issue); return; }
    // Without a custom check, a runtime must match a real language. A saved
    // runtime for an older language is stale, so derive the new one below.
    if (custom || !context.language || savedValue === context.language) {
      context.runtime = savedValue;
      sources.runtime = 'session';
      return;
    }
  }

  if (defaultValue) {
    const issue = checkValue('runtime', defaultValue, 'default', checks);
    if (issue) { issues.push(issue); return; }
    if (!custom && context.language && defaultValue !== context.language) {
      issues.push(runtimeMismatch('default', defaultValue, context.language));
      return;
    }
    context.runtime = defaultValue;
    sources.runtime = 'default';
    return;
  }

  if (!custom && RUNTIME_IDS.includes(context.language)) {
    context.runtime = context.language;
    sources.runtime = 'derived';
  }
}

/**
 * Resolve one context in this order: URL, saved session, defaults.
 *
 * `saved` can be passed directly, or pass `storage` to read the saved tab
 * session. `checks` can supply existence checks for project, file, lesson,
 * problem, language, runtime, and view. A field with a bad or missing value is
 * left empty and gets a recovery issue; other fields keep their values.
 * An explicit empty URL parameter clears that field and blocks fallback.
 */
export function resolveContext({
  href = '',
  route = '',
  saved = undefined,
  storage = undefined,
  defaults = undefined,
  checks = {}
} = {}) {
  const parsed = parseUrlContext(href);
  const targetRoute = normalizeRoute(route) || parsed.route;
  const urlContext = parsed.context;
  const cleared = new Set(parsed.cleared);
  const savedContext = saved === undefined
    ? (storage === undefined ? emptyContext() : (readSavedContext(storage) || emptyContext()))
    : normalizeContext(saved);
  const routeDefaults = defaults === undefined
    ? defaultsForRoute(targetRoute)
    : normalizeContext(defaults);
  const context = emptyContext();
  const sources = Object.fromEntries(CONTEXT_FIELDS.map(field => [field, 'empty']));
  const issues = [];

  for (const field of ['project', 'file', 'language', 'lesson', 'problem', 'view']) {
    if (cleared.has(field)) continue;
    const candidates = [
      ['url', urlContext[field]],
      ['session', savedContext[field]],
      ['default', routeDefaults[field]]
    ];
    for (const [source, raw] of candidates) {
      const value = clean(raw);
      if (!value) continue;
      const issue = checkValue(field, value, source, checks);
      if (issue) {
        issues.push(issue);
        break;
      }
      context[field] = value;
      sources[field] = source;
      break;
    }
  }

  resolveRuntime({
    urlValue: clean(urlContext.runtime),
    savedValue: clean(savedContext.runtime),
    defaultValue: clean(routeDefaults.runtime),
    cleared: cleared.has('runtime'),
    context,
    sources,
    issues,
    checks
  });

  return {
    route: targetRoute,
    context,
    sources,
    issues,
    needsRecovery: issues.length > 0,
    recovery: issues.map(issue => `${issue.message} ${issue.nextStep}`.trim()),
    extra: parsed.extra
  };
}

/**
 * Build query parameters for a context. Context fields come first. Any
 * non-context parameters from `base` are kept, such as `path`, `trail`, or
 * `journey`, so a handoff link does not drop the current flow.
 *
 * `runtime` is left out when it matches the language, because the resolver
 * derives that value. A custom runtime that differs from the language is kept.
 * The short `p` and `mode` names are written for existing Practice links.
 */
function contextSearch(context = {}, base = '') {
  const values = normalizeContext(context);
  const params = new URLSearchParams();
  for (const field of CONTEXT_FIELDS) {
    const value = values[field];
    if (!value) continue;
    if (field === 'runtime' && value === values.language) continue;
    params.set(URL_PARAMS[field], value);
  }
  const baseUrl = base ? contextUrl(base) : null;
  if (baseUrl) {
    for (const [key, value] of baseUrl.searchParams) {
      if (!URL_KEYS.has(key)) params.append(key, value);
    }
  }
  return params;
}

/**
 * Build a link to another page with the context and optional field overrides.
 * `view` belongs to the target page: use the caller's override, else the target
 * route default view, else the source view.
 */
export function contextHref(route, context = {}, { base = '', overrides = {}, hash = '' } = {}) {
  const target = normalizeRoute(route) || routeFromHref(base);
  if (!target) return '';
  const merged = normalizeContext(context);
  const patch = contextPatch(overrides);
  for (const [field, value] of Object.entries(patch)) merged[field] = value;
  if (!Object.hasOwn(patch, 'view')) {
    const targetView = defaultsForRoute(target).view;
    if (targetView) merged.view = targetView;
  }
  const search = contextSearch(merged, base).toString();
  const safeHash = hash ? (String(hash).startsWith('#') ? String(hash) : '#' + String(hash)) : '';
  return './' + target + (search ? '?' + search : '') + safeHash;
}
