// One empty, error, and degraded-state message rule for Codefield surfaces.
//
// Every status has four parts: what happened, why, one main action, and one
// way out. Retry actions keep the user's input. Copied details pass through
// redaction first and never include keys or private paths.
//
// Data only: no DOM access, no timers, no network.

import { normalizeRunResult } from './run-result.js';

export const STATUS_VERSION = 1;

export const STATUS_STATES = Object.freeze([
  'empty',
  'loading',
  'failed',
  'offline',
  'quota',
  'stale',
  'no-results'
]);

export const STATUS_ACTION_IDS = Object.freeze([
  'retry',
  'wait',
  'edit-query',
  'open',
  'create'
]);

const STATUS_STATE_TEXT = Object.freeze({
  empty: {
    what: 'There is nothing here yet.',
    why: 'Nothing has been added or opened in this view yet.',
    nextStep: 'Use the main action to add or open the first item.',
    tone: 'info',
    live: 'polite'
  },
  loading: {
    what: 'This is still loading.',
    why: 'The data is still on its way.',
    nextStep: 'You can keep this page open while it finishes.',
    tone: 'info',
    live: 'polite'
  },
  failed: {
    what: 'This did not finish.',
    why: 'The request failed before it returned a result.',
    nextStep: 'Fix the cause, then try again. Your input is kept.',
    tone: 'error',
    live: 'assertive'
  },
  offline: {
    what: 'This is not available offline.',
    why: 'This action needs a network connection or a local tool that is not ready.',
    nextStep: 'Check the connection or local tool, then try again. Your input is kept.',
    tone: 'warning',
    live: 'assertive'
  },
  quota: {
    what: 'Browser storage is full.',
    why: 'This browser has no room left to save the change.',
    nextStep: 'Free some space or export a copy, then try again. Your input is kept.',
    tone: 'warning',
    live: 'assertive'
  },
  stale: {
    what: 'This result is out of date.',
    why: 'The code changed after this result started, so the result is kept aside.',
    nextStep: 'Run again to use the current code. Your input is kept.',
    tone: 'warning',
    live: 'assertive'
  },
  'no-results': {
    what: 'No results match.',
    why: 'Try a shorter search or remove a filter.',
    nextStep: 'Change the search or filters. Your current input stays in the field.',
    tone: 'info',
    live: 'polite'
  }
});

const MAX_WHAT = 160;
const MAX_WHY = 500;
const MAX_NEXT = 500;
const MAX_LABEL = 80;
const MAX_DETAILS = 10_000;
const CONTROL = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g;
const ANSI = /\x1b\[[0-9;]*m/g;

function asText(value) {
  return typeof value === 'string' ? value : '';
}

function clip(value, limit) {
  const text = asText(value).replace(/\r\n?/g, '\n').replace(ANSI, '').replace(CONTROL, '').trim();
  if (text.length <= limit) return text;
  return text.slice(0, Math.max(0, limit - 1)) + '…';
}

function clipInline(value, limit) {
  return clip(value, limit).replace(/\s+/g, ' ');
}

/** Remove keys, tokens, headers, and local absolute paths from text. */
export function redactText(value) {
  let text = asText(value).replace(/\r\n?/g, '\n').replace(ANSI, '');
  if (!text) return '';
  const swap = (pattern, replacement) => {
    text = text.replace(pattern, replacement);
  };

  swap(/-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----[\s\S]*?(?:-----END [A-Z0-9 ]*PRIVATE KEY-----|$)/gi, '[redacted key]');
  swap(/\b(authorization|proxy-authorization|cookie|set-cookie)\s*:\s*[^\r\n]+/gi, '$1: [redacted]');
  swap(/\bBearer\s+[A-Za-z0-9._~+/=-]{6,}/gi, 'Bearer [redacted]');
  swap(/([?&](?:api[_-]?key|access[_-]?token|refresh[_-]?token|auth[_-]?token|token|key|secret|password|passwd|code)=)[^&#\s]+/gi, '$1[redacted]');
  swap(/\b(api[_-]?key|access[_-]?token|refresh[_-]?token|auth[_-]?token|client[_-]?secret|private[_-]?key|password|passwd|pwd|secret|token|session[_-]?id)\b(\s*[:=]\s*)(["']?)([^\s"',;&]+)\3/gi, '$1$2$3[redacted]$3');
  swap(/\b(?:sk_live_|sk_test_|sk-proj-|sk-|ghp_|gho_|ghu_|ghs_|ghr_|github_pat_|xox[baprs]-|glpat-|npm_)[A-Za-z0-9_-]{8,}/g, '[redacted token]');
  swap(/\bAKIA[0-9A-Z]{16}\b/g, '[redacted token]');
  swap(/\bAIza[0-9A-Za-z_-]{20,}\b/g, '[redacted token]');
  swap(/\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{4,}\b/g, '[redacted token]');
  swap(/(\b(?:https?|ftp|postgres(?:ql)?|mysql|redis|mongodb(?:\+srv)?):\/\/)([^/\s:@]+):([^/\s@]+)@/gi, '$1[redacted]@');
  swap(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[redacted email]');

  // Private local paths: Windows drive paths, UNC paths, and common user or
  // temporary roots on macOS and Linux. Relative project paths stay readable.
  swap(/(?<![A-Za-z0-9])[A-Za-z]:[\\/][^\s"'`<>|,;:)]+/g, '[private path]');
  swap(/\\\\[^\\\s]+\\[^\s"'`<>|,;)]+/g, '[private path]');
  swap(/(?<![A-Za-z0-9])\/(?:Users|home|root|Volumes|private|var\/folders|tmp|mnt|workspace|projects)(?:\/[^\s"'`<>|,;)]*)?/g, '[private path]');
  swap(/(?:^|[\s("'`=])(~[\\/][^\s"'`<>|,;)]+)/g, (match, homePath) => match.slice(0, match.length - homePath.length) + '[private path]');

  return text;
}

/** Strip control text and redact one field. */
function clean(value, limit) {
  return clip(redactText(value), limit);
}

function routeBase(surface) {
  const text = asText(surface).trim();
  if (!text) return '';
  return text.split('?')[0].split('#')[0].replace(/^\.\//, '').replace(/^\/+/, '').replace(/^app\//, '');
}

function escapeFor(surface) {
  if (surface === 'index.html') {
    return { id: 'open', label: 'Open Practice', href: './problems-v2.html?mode=problem' };
  }
  return { id: 'open', label: 'Open Playground', href: './index.html' };
}

function emptyActionFor(surface) {
  switch (surface) {
    case 'index.html':
      return { id: 'open', label: 'Open Learn', href: './learn.html' };
    case 'learn.html':
      return { id: 'open', label: 'Start the first lesson', href: './learn.html?lesson=welcome' };
    case 'problems-v2.html':
    case 'practice.html':
      return { id: 'open', label: 'Open Practice', href: './problems-v2.html?mode=problem' };
    case 'projects.html':
      return { id: 'create', label: 'Create a file' };
    default:
      return { id: 'open', label: 'Open Learn', href: './learn.html' };
  }
}

function actionFor(state, surface) {
  switch (state) {
    case 'empty': return emptyActionFor(surface);
    case 'loading': return { id: 'wait', label: 'Keep waiting' };
    case 'failed': return { id: 'retry', label: 'Try again' };
    case 'offline': return { id: 'retry', label: 'Try again' };
    case 'quota': return { id: 'retry', label: 'Try saving again' };
    case 'stale': return { id: 'retry', label: 'Run again' };
    case 'no-results': return { id: 'edit-query', label: 'Edit search' };
    default: return { id: 'retry', label: 'Try again' };
  }
}

function keepsInputFor(state, action) {
  if (['failed', 'offline', 'quota', 'stale'].includes(state)) return true;
  if (action.id === 'wait' || action.id === 'edit-query') return true;
  if (state === 'empty' && action.id === 'create') return true;
  return false;
}

function normaliseAction(action) {
  if (!action || typeof action !== 'object') return null;
  const id = STATUS_ACTION_IDS.includes(action.id) ? action.id : '';
  if (!id) return null;
  const label = clipInline(action.label, MAX_LABEL);
  if (!label) return null;
  const href = asText(action.href).trim();
  return { id, label, ...(href ? { href } : {}) };
}

function normaliseState(state) {
  return STATUS_STATES.includes(state) ? state : 'failed';
}

/**
 * Build one status message.
 *
 * Options: state, surface, surfaceName, cause, nextStep, result (U05 contract
 * result), action, escape.
 */
export function createStatusMessage({
  state = 'failed',
  surface = '',
  surfaceName = '',
  cause = '',
  nextStep = '',
  result = null,
  action = null,
  escape = null
} = {}) {
  const key = normaliseState(state);
  const route = routeBase(surface);
  const text = STATUS_STATE_TEXT[key];
  const why = clean(cause, MAX_WHY) || text.why;
  const tip = clean(nextStep, MAX_NEXT) || text.nextStep;

  const fallbackAction = actionFor(key, route);
  const primary = normaliseAction(action) || fallbackAction;
  const exit = normaliseAction(escape) || escapeFor(route);
  const keepsInput = keepsInputFor(key, primary);

  return {
    version: STATUS_VERSION,
    state: key,
    surface: route,
    surfaceName: clipInline(surfaceName, MAX_LABEL) || route,
    tone: text.tone,
    live: text.live,
    what: clipInline(text.what, MAX_WHAT),
    why,
    nextStep: tip,
    action: primary,
    escape: exit,
    keepsInput,
    retry: primary.id === 'retry',
    ...(result && typeof result === 'object' ? { resultStatus: asText(result.status) } : {})
  };
}

/**
 * Run the main action. A link action is ready to follow. Other actions call a
 * handler by id. The result reports whether the input was kept.
 */
export function performStatusAction(message, handlers = {}) {
  const action = message?.action;
  if (!action || !STATUS_ACTION_IDS.includes(action.id)) {
    return { ok: false, reason: 'There is no working action for this message.' };
  }
  if (action.href) {
    return {
      ok: true,
      kind: 'link',
      id: action.id,
      href: action.href,
      keptInput: Boolean(message.keepsInput)
    };
  }
  const handler = handlers && typeof handlers === 'object' ? handlers[action.id] : null;
  if (typeof handler !== 'function') {
    return { ok: false, reason: 'The action handler is not ready: ' + action.id };
  }
  try {
    const value = handler(action, message);
    const failed = value && typeof value === 'object' && value.ok === false;
    return {
      ok: !failed,
      kind: 'handler',
      id: action.id,
      keptInput: value && typeof value === 'object' && value.keptInput === false
        ? false
        : Boolean(message.keepsInput),
      ...(failed ? { reason: clipInline(value.error || value.reason || 'The action did not finish.', MAX_WHY) } : {})
    };
  } catch (error) {
    return {
      ok: false,
      kind: 'handler',
      id: action.id,
      reason: clipInline(error?.message || 'The action failed.', MAX_WHY)
    };
  }
}

/**
 * Turn a U05 run result into a status message. Success and a stopped run need
 * no status message and return null. Errors, timeouts, stale results, and
 * unsupported runs map to the failed or stale shape.
 */
export function statusFromRunResult(result, {
  surface = '',
  surfaceName = '',
  language = ''
} = {}) {
  if (!result || typeof result !== 'object') {
    return createStatusMessage({ state: 'failed', surface, surfaceName, cause: 'The runtime did not return a result.' });
  }
  const contract = result.timing && Array.isArray(result.diagnostics) && typeof result.status === 'string'
    ? result
    : normalizeRunResult(result, { language });
  if (contract.status === 'success' || contract.status === 'stopped') return null;
  const first = Array.isArray(contract.diagnostics) ? contract.diagnostics[0] : null;
  if (contract.status === 'stale') {
    return createStatusMessage({
      state: 'stale',
      surface,
      surfaceName,
      cause: 'The code changed before this run finished.',
      result: contract
    });
  }
  if (contract.status === 'timeout') {
    return createStatusMessage({
      state: 'failed',
      surface,
      surfaceName,
      cause: 'The run timed out.',
      nextStep: first?.nextAction || 'Check for an infinite loop or a very large input, then run again.',
      result: contract
    });
  }
  return createStatusMessage({
    state: 'failed',
    surface,
    surfaceName,
    cause: first?.cause || 'The run failed.',
    nextStep: first?.nextAction || '',
    result: contract
  });
}

/**
 * Plain text for "Copy details". The whole message and the chosen U05 result
 * and context fields pass through redaction, then the joined text is redacted
 * again. Keys, tokens, headers, emails, and local absolute paths do not leave.
 */
export function copyDetailsText(message, { result = null, context = null } = {}) {
  const lines = ['Codefield details'];
  const add = (label, value) => {
    const text = clip(value, 2000);
    if (text) lines.push(label + ': ' + text);
  };
  add('state', message?.state);
  add('surface', message?.surface);
  add('what', message?.what);
  add('why', message?.why);
  add('next step', message?.nextStep);
  if (message?.action) {
    add('action', message.action.label + ' [' + message.action.id + ']' + (message.action.href ? ' ' + message.action.href : ''));
  }
  if (message?.escape) {
    add('escape', message.escape.label + ' [' + message.escape.id + ']' + (message.escape.href ? ' ' + message.escape.href : ''));
  }
  if (message && typeof message === 'object') add('keeps input', message.keepsInput === true ? 'yes' : 'no');
  if (result && typeof result === 'object') {
    const contract = result.timing && Array.isArray(result.diagnostics)
      ? result
      : normalizeRunResult(result, { language: context?.language || '' });
    add('run status', contract.status);
    if (contract.revision) add('run revision', contract.revision);
    if (contract.traceRef) add('trace ref', contract.traceRef);
    if (contract.timing && typeof contract.timing === 'object') {
      add('run timing', 'durationMs=' + String(contract.timing.durationMs ?? 0) +
        ' startedAt=' + String(contract.timing.startedAt ?? '') +
        ' finishedAt=' + String(contract.timing.finishedAt ?? ''));
    }
    if (contract.output) add('run output', clip(contract.output, 2000));
    const diagnostics = Array.isArray(contract.diagnostics) ? contract.diagnostics : [];
    for (const [index, entry] of diagnostics.entries()) {
      if (!entry || typeof entry !== 'object') continue;
      add('diagnostic ' + (index + 1),
        'line=' + String(entry.line ?? '') +
        ' column=' + String(entry.column ?? '') +
        ' severity=' + String(entry.severity ?? '') +
        ' cause=' + clipInline(entry.cause || '', 400) +
        (entry.file ? ' file=' + clipInline(entry.file, 200) : '') +
        (entry.code ? ' code=' + clipInline(entry.code, 80) : '') +
        ' next=' + clipInline(entry.nextAction || '', 400));
      if (entry.raw) add('diagnostic ' + (index + 1) + ' raw', clip(entry.raw, 1200));
    }
  }
  if (context && typeof context === 'object') {
    const fields = ['project', 'file', 'language', 'runtime', 'lesson', 'problem', 'view'];
    for (const field of fields) {
      const value = asText(context[field]).trim();
      if (value) add('context ' + field, clipInline(value, 200));
    }
  }
  return clip(redactText(lines.join('\n')), MAX_DETAILS);
}
