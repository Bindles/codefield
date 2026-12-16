// The main Run path is a small state machine:
//
//   queue -> starting -> running -> result | timeout | failure | canceled
//
// Every result is normalized before it reaches history or the UI, and every
// asynchronous callback carries a run id. A late worker message from a previous
// run can therefore never re-enable the button or overwrite a newer result.

import {normalizeRubyError} from './ruby-error.js';
import {extractOfficial} from '../src/official-error.js';
import {compilerBaseline} from '../src/compiler-baseline.js';

export const RUN_OUTPUT_LIMIT = 200_000;
export const HISTORY_TEXT_LIMIT = 4_000;

function text(value, limit = RUN_OUTPUT_LIMIT) {
  if (value === null || value === undefined) return '';
  const source = String(value);
  if (source.length <= limit) return source;
  return source.slice(0, limit) + '\n… output truncated at ' + limit.toLocaleString('en-US') + ' characters.';
}

function errorText(error) {
  if (!error) return '';
  if (typeof error === 'string') return error;
  if (typeof error.message === 'string') {
    return [error.name, error.message].filter(Boolean).join(': ');
  }
  try { return String(error); } catch { return 'The program failed.'; }
}

export const DIAGNOSTIC_LIMIT = 20;
const DIAGNOSTIC_TEXT_LIMIT = 400;
const DIAGNOSTIC_FILE_LIMIT = 200;
const DIAGNOSTIC_SEVERITY_LIMIT = 20;
const ERROR_CLASS_LIMIT = 160;
const ERROR_MESSAGE_LIMIT = 4_000;
const ERROR_DETAIL_LIMIT = 12_000;
const ERROR_FRAME_LIMIT = 16;

function shortText(value, limit) {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  return trimmed.length <= limit ? trimmed : trimmed.slice(0, limit) + '…';
}

function positiveInteger(value) {
  return Number.isInteger(value) && value > 0 ? value : null;
}

/**
 * Keep a bounded, display-safe subset of a compiler's structured diagnostics.
 * A malformed entry is dropped rather than passed to the output renderer.
 */
export function normalizeDiagnostics(list) {
  if (!Array.isArray(list)) return [];
  const kept = [];
  for (const entry of list) {
    if (kept.length >= DIAGNOSTIC_LIMIT) break;
    if (!entry || typeof entry !== 'object') continue;
    const message = shortText(entry.message, DIAGNOSTIC_TEXT_LIMIT);
    if (!message) continue;
    kept.push({
      severity: shortText(entry.severity, DIAGNOSTIC_SEVERITY_LIMIT).toLowerCase() || 'error',
      message,
      file: shortText(entry.file, DIAGNOSTIC_FILE_LIMIT),
      line: positiveInteger(entry.line),
      column: positiveInteger(entry.column),
      help: shortText(entry.help, DIAGNOSTIC_TEXT_LIMIT)
    });
  }
  return kept;
}

/**
 * The compact block the run output shows for a failed compile:
 * `main.rs:2:20  error: cannot find value \`missing\` in this scope`
 * followed by the compiler's help line when it gave one.
 */
/**
 * Structured runtime details from a language worker are optional. Keep only a
 * bounded display-safe shape so every language can receive the same source
 * frame and hint treatment as Ruby without trusting arbitrary worker objects.
 */
export function normalizeErrorInfo(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const className = shortText(raw.className || raw.class, ERROR_CLASS_LIMIT);
  const message = shortText(raw.message, ERROR_MESSAGE_LIMIT);
  const detail = shortText(raw.detail, ERROR_DETAIL_LIMIT);
  const line = positiveInteger(raw.line);
  const column = positiveInteger(raw.column);
  const frames = [];
  for (const entry of Array.isArray(raw.frames) ? raw.frames : []) {
    if (frames.length >= ERROR_FRAME_LIMIT) break;
    if (!entry || typeof entry !== 'object') continue;
    const frameLine = positiveInteger(entry.line);
    if (!frameLine) continue;
    frames.push({
      line: frameLine,
      label: shortText(entry.label, 160),
      path: shortText(entry.path, 120)
    });
  }
  if (!className && !message && !detail && !line && !frames.length) return null;
  return {
    ...(className ? {className} : {}),
    ...(message ? {message} : {}),
    ...(detail ? {detail} : {}),
    ...(line ? {line} : {}),
    ...(column ? {column} : {}),
    ...(frames.length ? {frames} : {})
  };
}

export function formatDiagnostics(list) {
  if (!Array.isArray(list) || !list.length) return '';
  return list.map(entry => {
    const where = entry.file
      ? entry.file + (entry.line ? ':' + entry.line + (entry.column ? ':' + entry.column : '') : '')
      : (entry.line ? 'line ' + entry.line : '');
    const heading = [where, entry.severity ? entry.severity + ':' : ''].filter(Boolean).join('  ');
    const line = [heading, entry.message].filter(Boolean).join(' ');
    return entry.help ? line + '\n  help: ' + entry.help : line;
  }).join('\n');
}

function historyText(value, limit = HISTORY_TEXT_LIMIT) {
  if (typeof value !== 'string' || value.length <= limit) return value;
  const marker = '\n… history excerpt truncated at ' + limit.toLocaleString('en-US') + ' characters.';
  return value.slice(0, Math.max(0, limit - marker.length)) + marker;
}

/**
 * History is persisted to localStorage, so keep a bounded excerpt of every
 * verbose field. The live card still receives the full normalized result; only
 * the saved copy is shortened.
 */
function historyShort(value, limit) {
  if (typeof value !== 'string' || value.length <= limit) return value;
  return value.slice(0, limit) + '…';
}

export function historyResult(result, language = '') {
  if (!result || typeof result !== 'object') return result;
  const copy = {...result};
  // A compiler failure is the one output that must survive a reload verbatim,
  // for every compiled language. Keep the field displayErrorText actually shows
  // at full run-output length; the other copies stay bounded so the same
  // diagnostic is not stored two or three times over. Non-compiler results keep
  // the compact history excerpt.
  const exactKey = compilerBaseline(result, language || result.language)
    ? ['officialMapped', 'officialRaw', 'stderr', 'error'].find(key => typeof result[key] === 'string' && result[key])
    : '';
  for (const key of ['output', 'stderr', 'error', 'officialRaw', 'officialMapped']) {
    if (typeof copy[key] === 'string') copy[key] = historyText(copy[key], key === exactKey ? RUN_OUTPUT_LIMIT : HISTORY_TEXT_LIMIT);
  }
  if (copy.official && Array.isArray(copy.official.issues)) {
    copy.official = {
      ...copy.official,
      issues: copy.official.issues.slice(0, 5).map(item => item && typeof item === 'object' ? {
        ...item,
        code: historyShort(item.code, 80),
        message: historyShort(item.message, 400),
        file: historyShort(item.file, 200),
        help: historyShort(item.help, 400)
      } : item)
    };
  }
  if (Array.isArray(copy.observations)) {
    copy.observations = copy.observations.slice(0, 40).map(item => {
      if (!item || typeof item !== 'object') return item;
      const next = {...item};
      for (const key of ['name', 'value', 'display', 'output', 'error']) {
        if (typeof next[key] === 'string') next[key] = historyShort(next[key], 400);
      }
      return next;
    });
  }
  return copy;
}

export function historyEntry(entry) {
  if (!entry || typeof entry !== 'object') return entry;
  const compilerFailure = entry.result && compilerBaseline(entry.result, entry.language);
  return {
    ...entry,
    // Keep the submitted source exact for compiler failures. It is the key used
    // to decide whether a saved diagnostic still belongs to the editor, and a
    // 4,000-character excerpt made long programs lose both line focus and
    // automatic reveal after a run.
    ...(typeof entry.code === 'string' ? {code: historyText(entry.code, compilerFailure ? RUN_OUTPUT_LIMIT : HISTORY_TEXT_LIMIT)} : {}),
    ...(entry.result ? {result: historyResult(entry.result, entry.language)} : {})
  };
}

/**
 * Turn any worker payload into the one result shape the Playground UI reads.
 * A malformed or partial message becomes an honest failed run instead of
 * reaching `undefined` methods or leaving the Run button stuck.
 */
export function normalizeRunResult(raw, {language = ''} = {}) {
  const source = raw && typeof raw === 'object' ? raw : {};
  const sourceLanguage = typeof language === 'string' && language
    ? language
    : (typeof source.language === 'string' ? source.language : '');
  const bounded = (value, alreadyLimited) => {
    const result = text(value);
    if (!alreadyLimited || result.includes('output truncated')) return result;
    return result + '\n… output truncated.';
  };
  const output = bounded(source.output, source.outputLimited === true);
  const stderr = bounded(source.stderr, source.errorLimited === true);
  const failure = text(errorText(source.error), ERROR_DETAIL_LIMIT);
  const ok = source.ok === true && !failure;
  const value = source.value === undefined || source.value === null ? '' : String(source.value);
  const type = typeof source.type === 'string' ? source.type : '';
  const methods = Array.isArray(source.methods)
    ? source.methods.filter(method => typeof method === 'string').slice(0, 400)
    : [];
  const observations = Array.isArray(source.observations)
    ? source.observations.filter(entry => entry && typeof entry === 'object').slice(0, 480)
    : null;
  const diagnostics = normalizeDiagnostics(source.diagnostics);
  const errorInfo = normalizeErrorInfo(source.errorInfo);
  const extractedOfficial = extractOfficial({language: sourceLanguage, result: source});
  const attachedOfficial = source.official && typeof source.official === 'object' ? source.official : null;
  const rawOfficialIssues = attachedOfficial && Array.isArray(attachedOfficial.issues)
    ? attachedOfficial.issues
    : extractedOfficial.issues;
  const officialIssues = rawOfficialIssues
    .filter(item => item && typeof item === 'object' && typeof item.message === 'string')
    .slice(0, DIAGNOSTIC_LIMIT)
    .map(item => ({
      severity: item.severity === 'warning' || item.severity === 'note' ? item.severity : 'error',
      code: shortText(item.code, 80),
      message: shortText(item.message, DIAGNOSTIC_TEXT_LIMIT),
      file: shortText(item.file, DIAGNOSTIC_FILE_LIMIT),
      line: Number.isInteger(item.line) ? item.line : null,
      column: Number.isInteger(item.column) ? item.column : null,
      help: shortText(item.help, DIAGNOSTIC_TEXT_LIMIT)
    }));
  const officialRaw = text(source.officialRaw || extractedOfficial.officialRaw);
  const officialMapped = text(source.officialMapped || extractedOfficial.officialMapped);
  const official = {
    tool: shortText(attachedOfficial?.tool || source.tool || extractedOfficial.tool, 80),
    phase: shortText(attachedOfficial?.phase || source.phase || extractedOfficial.phase, 20),
    offset: Number.isInteger(attachedOfficial?.offset)
      ? attachedOfficial.offset
      : (Number.isInteger(source.offset) ? source.offset : extractedOfficial.offset),
    exitCode: Number.isInteger(source.exitCode)
      ? source.exitCode
      : (Number.isInteger(attachedOfficial?.exitCode) ? attachedOfficial.exitCode : extractedOfficial.exitCode),
    truncated: source.errorLimited === true || attachedOfficial?.truncated === true || extractedOfficial.truncated === true,
    issues: officialIssues
  };
  // Compiler Explorer and several remote runners expose structured issues but
  // no `diagnostics` array. Promote those issues so every language reaches the
  // same compact error surface without re-parsing official text.
  const effectiveDiagnostics = diagnostics.length ? diagnostics : (ok ? [] : normalizeDiagnostics(officialIssues));
  const result = {
    ok,
    output,
    stderr,
    value,
    type,
    methods,
    ...(source.outputLimited === true ? {outputLimited: true} : {}),
    ...(source.errorLimited === true ? {errorLimited: true} : {}),
    ...(observations ? {observations, observationsLimited: source.observationsLimited === true} : {}),
    ...(effectiveDiagnostics.length ? {diagnostics: effectiveDiagnostics} : {}),
    ...(errorInfo ? {errorInfo} : {}),
    ...(sourceLanguage ? {language: sourceLanguage} : {}),
    ...(typeof source.phase === 'string' && source.phase ? {phase: shortText(source.phase, 20)} : {}),
    ...(typeof source.provider === 'string' && source.provider ? {provider: shortText(source.provider, 80)} : {}),
    ...(typeof source.tool === 'string' && source.tool ? {tool: shortText(source.tool, 80)} : {}),
    ...(Number.isInteger(source.exitCode) ? {exitCode: source.exitCode} : {}),
    ...(source.cached === true ? {cached: true} : {}),
    ...(Number.isFinite(source.compileMs) ? {compileMs: source.compileMs} : {}),
    ...((officialRaw || officialIssues.length) ? {officialRaw, officialMapped, official} : {})
  };
  if (ok) return result;
  // Ruby and the browser JavaScript/Python workers share the errorInfo shape.
  // Only a Ruby record may become the rich Ruby card; the others keep the
  // generic language diagnostic.
  const runtime = shortText(source.errorInfo?.runtime, 40).toLowerCase();
  // Older Ruby workers used `class`; newer browser workers use `className`.
  // Treat a bare className record as generic even when it predates runtime.
  const rubyShape = source.errorInfo && typeof source.errorInfo === 'object'
    && !('className' in source.errorInfo)
    && ('class' in source.errorInfo || runtime === 'ruby');
  const rubyError = runtime && runtime !== 'ruby'
    ? null
    : (rubyShape ? normalizeRubyError(source.errorInfo) : null);
  return {
    ...result,
    error: failure || 'The runtime did not return a result.',
    ...(rubyError ? {rubyError} : {})
  };
}

/**
 * One in-flight run only. `begin()` returns a fresh id, `end(id)` only clears
 * the run when it is still current, and `cancel()` invalidates every callback
 * that was waiting on the previous id.
 */
export function createRunGuard() {
  let current = 0;
  let active = false;
  return {
    begin() {
      if (active) return null;
      active = true;
      current += 1;
      return current;
    },
    is(id) {
      return active && id === current;
    },
    end(id) {
      if (!active || id !== current) return false;
      active = false;
      current += 1;
      return true;
    },
    cancel() {
      active = false;
      current += 1;
    },
    get running() {
      return active;
    },
    get id() {
      return active ? current : null;
    }
  };
}
