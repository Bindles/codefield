// Narrow run result core for active Codefield status and output code.
//
// Result fields: revision, status, output, diagnostics, timing, traceRef.
// Every diagnostic has: line, column, severity, cause, nextAction, raw, plus
// file, code, and help for display. No DOM, no timers, no network.
//

import { extractOfficial } from '../src/official-error.js';
import { clean, clip, clipInline, finiteNumber } from './run-text.js';
import { sourceRevision } from './run-journal.js';

export const RUN_STATUSES = Object.freeze([
  'success',
  'error',
  'timeout',
  'stopped',
  'stale',
  'unsupported'
]);


const MAX_OUTPUT = 200_000;
const MAX_DIAGNOSTICS = 20;
const MAX_CAUSE = 600;
const MAX_NEXT = 600;
const MAX_RAW = 12_000;
const MAX_FILE = 200;
const MAX_CODE = 80;
const MAX_HELP = 600;

const STATUS_FALLBACK = Object.freeze({
  error: {
    cause: 'The run failed.',
    nextAction: 'Read the first failing line and fix the cause before running again.'
  },
  timeout: {
    cause: 'The run timed out.',
    nextAction: 'Check for an infinite loop or a very large input, then run again.'
  },
  unsupported: {
    cause: 'This run type is not supported here.',
    nextAction: 'Choose an offered language or action.'
  }
});

function positiveInteger(value) {
  return Number.isInteger(value) && value > 0 ? value : null;
}

function errorText(error) {
  if (!error) return '';
  if (typeof error === 'string') return error;
  if (typeof error === 'object') {
    if (typeof error.message === 'string') {
      return [typeof error.name === 'string' ? error.name : '', error.message].filter(Boolean).join(': ');
    }
    try { return String(error); } catch { return ''; }
  }
  return String(error);
}

function normaliseSeverity(value) {
  const key = clean(value).toLowerCase();
  if (key === 'warn' || key === 'warning') return 'warning';
  if (key === 'note' || key === 'info' || key === 'information') return 'note';
  return 'error';
}

function nextActionFor({ cause = '', severity = 'error', code = '', phase = '' } = {}) {
  if (severity !== 'error') return 'Read this note and check the marked line before running again.';
  const text = `${code} ${cause} ${phase}`;
  if (/SyntaxError|ParserError|unexpected token|unterminated|expected .* before|invalid syntax/i.test(text)) {
    return 'Check the marked line and the line above it for a missing quote, bracket, or block, then run again.';
  }
  if (/ReferenceError|NameError|E0425|E0433|undeclared|undefined reference|cannot find (?:value|symbol)/i.test(text)) {
    return 'Check the spelling, define the name before this line, or make sure that assignment runs.';
  }
  if (/TypeError|AttributeError|NoMethodError|NullPointer|NullReference|NoneType|InvalidCast|ClassCast|mismatched types|E0308|cannot apply|cannot read propert|has no attribute|undefined method/i.test(text)) {
    return 'Inspect the value and its type just before this line. Handle or convert it deliberately.';
  }
  if (/IndexError|IndexOutOfBounds|out of bounds|index out of range|ArgumentOutOfRange/i.test(text)) {
    return 'Check the last valid index (length - 1) and test the empty collection before reading an item.';
  }
  if (/error\[E\d+\]|CS\d{4}\b|compil|build failed|undefined:/i.test(text) || phase === 'compile') {
    return 'Start with the first compiler message. Fix that line, then build again before reading the rest.';
  }
  return 'Read the first failing line and fix the cause before running again.';
}

function formatDiagnosticLine(entry) {
  const where = entry.file
    ? entry.file + (entry.line ? ':' + entry.line + (entry.column ? ':' + entry.column : '') : '')
    : (entry.line ? 'line ' + entry.line + (entry.column ? ':' + entry.column : '') : '');
  const head = [where, entry.code, entry.severity].filter(Boolean).join(' ');
  return [head ? head + ': ' : '', entry.cause].filter(Boolean).join('') +
    (entry.help ? '\n  help: ' + entry.help : '');
}

function makeDiagnostic({
  line = null,
  column = null,
  severity = 'error',
  cause = '',
  nextAction = '',
  raw = '',
  file = '',
  code = '',
  help = '',
  phase = '',
  parsedRaw = ''
} = {}) {
  const plainCause = clipInline(cause, MAX_CAUSE);
  const plainHelp = clipInline(help, MAX_HELP);
  const plainCode = clipInline(code, MAX_CODE);
  const plainFile = clipInline(file, MAX_FILE);
  const level = normaliseSeverity(severity);
  const rawText = clip(raw || parsedRaw || formatDiagnosticLine({
    file: plainFile,
    line: positiveInteger(line),
    column: positiveInteger(column),
    code: plainCode,
    severity: level,
    cause: plainCause,
    help: plainHelp
  }), MAX_RAW);
  return {
    line: positiveInteger(line),
    column: positiveInteger(column),
    severity: level,
    cause: plainCause,
    nextAction: clipInline(nextAction || plainHelp || nextActionFor({
      cause: plainCause,
      severity: level,
      code: plainCode,
      phase
    }), MAX_NEXT),
    raw: rawText,
    file: plainFile,
    code: plainCode,
    help: plainHelp
  };
}

function mapDiagnosticEntry(entry, { phase = '', rawFallback = '' } = {}) {
  if (!entry || typeof entry !== 'object') return null;
  const cause = clean(entry.cause ?? entry.message ?? entry.description ?? '');
  if (!cause) return null;
  const raw = typeof entry.raw === 'string' && entry.raw.trim()
    ? entry.raw
    : (rawFallback || formatDiagnosticLine({
      file: entry.file,
      line: entry.line,
      column: entry.column,
      code: entry.code,
      severity: normaliseSeverity(entry.severity),
      cause,
      help: entry.help
    }));
  return makeDiagnostic({
    line: entry.line,
    column: entry.column,
    severity: entry.severity,
    cause,
    nextAction: entry.nextAction ?? entry.next_action ?? entry.help ?? '',
    raw,
    file: entry.file,
    code: entry.code,
    help: entry.help,
    phase
  });
}

function rawErrorText(raw) {
  const candidates = [
    raw?.officialRaw,
    raw?.stderr,
    typeof raw?.error === 'string' ? raw.error : '',
    raw?.errorInfo?.detail,
    raw?.rubyError?.detail
  ];
  for (const value of candidates) {
    if (typeof value === 'string' && value.trim()) return value;
  }
  return '';
}

function firstLine(value) {
  return clean(value).split('\n').map(line => line.trim()).find(Boolean) || '';
}

function statusFrom(raw, explicit) {
  if (RUN_STATUSES.includes(explicit)) return explicit;
  if (RUN_STATUSES.includes(raw?.status)) return raw.status;
  if (raw?.timeout === true || raw?.timedOut === true) return 'timeout';
  if (raw?.stopped === true || raw?.cancelled === true || raw?.aborted === true) return 'stopped';
  if (raw?.unsupported === true) return 'unsupported';
  if (raw?.ok === true) return 'success';
  const failure = errorText(raw?.error);
  if (/^(?:\w*Error:\s*)?Stopped after \d+(?:\.\d+)? (?:seconds?|ms)\b/i.test(failure)) return 'timeout';
  return 'error';
}

function buildDiagnostics(raw, status, { language = '', phase = '' } = {}) {
  const listed = [];
  const sourceEntries = Array.isArray(raw?.diagnostics)
    ? raw.diagnostics
    : (Array.isArray(raw?.official?.issues) ? raw.official.issues : []);
  const rawText = rawErrorText(raw);

  if (sourceEntries.length) {
    for (const entry of sourceEntries) {
      if (listed.length >= MAX_DIAGNOSTICS) break;
      const diagnostic = mapDiagnosticEntry(entry, { phase });
      if (diagnostic) listed.push(diagnostic);
    }
  } else if (status === 'error' || status === 'unsupported') {
    const official = extractOfficial({ language, result: raw && typeof raw === 'object' ? raw : {} });
    for (const issue of official.issues) {
      if (listed.length >= MAX_DIAGNOSTICS) break;
      const diagnostic = mapDiagnosticEntry(issue, { phase: phase || official.phase, rawFallback: rawText });
      if (diagnostic) listed.push(diagnostic);
    }
  }

  if (!listed.length && status !== 'success' && status !== 'stopped' && status !== 'stale') {
    const fallback = STATUS_FALLBACK[status] || STATUS_FALLBACK.error;
    const info = raw?.errorInfo && typeof raw.errorInfo === 'object' ? raw.errorInfo : null;
    const cause = firstLine(rawText) ||
      clipInline([info?.className || info?.class, info?.message].filter(Boolean).join(': '), MAX_CAUSE) ||
      (raw === null || raw === undefined ? 'The runtime did not return a result.' : fallback.cause);
    const line = info?.line || null;
    const column = info?.column || null;
    listed.push(makeDiagnostic({
      line,
      column,
      severity: 'error',
      cause,
      nextAction: fallback.nextAction,
      raw: rawText || formatDiagnosticLine({line, column, severity: 'error', cause}),
      phase
    }));
  }

  return listed;
}

function outputText(raw) {
  if (!raw || typeof raw !== 'object') return '';
  if (typeof raw.output === 'string') return raw.output;
  if (raw.output !== undefined && raw.output !== null) return String(raw.output);
  if (raw.ok === true && raw.value !== undefined && raw.value !== null) return typeof raw.value === 'string' ? raw.value : String(raw.value);
  return '';
}

function clipOutput(value) {
  const text = String(value ?? '');
  if (text.length <= MAX_OUTPUT) return text;
  return text.slice(0, MAX_OUTPUT) + '\n… output truncated at ' + MAX_OUTPUT.toLocaleString('en-US') + ' characters.';
}

/**
 * Convert any worker or runner result into the one contract result.
 *
 * Accepted options: revision, sourceText, language, status, startedAt,
 * finishedAt, now, traceRef. Explicit options win over raw fields.
 */
export function normalizeRunResult(raw, options = {}) {
  const absent = raw === null || raw === undefined;
  const source = raw && typeof raw === 'object'
    ? raw
    : (absent ? { error: 'The runtime did not return a result.' } : {});
  const language = clean(options.language || source.language || '');
  const status = statusFrom(source, options.status);
  const revision = clean(
    options.revision ??
    source.revision ??
    (typeof options.sourceText === 'string' ? sourceRevision(options.sourceText) : '')
  );
  const traceValue = options.traceRef ?? source.traceRef ?? source.trace?.ref ?? null;
  const traceRef = typeof traceValue === 'string' && traceValue.trim() ? clipInline(traceValue, 160) : null;
  const startedAt = finiteNumber(options.startedAt ?? source.timing?.startedAt ?? source.startedAt);
  const finishedAt = finiteNumber(
    options.finishedAt ??
    source.timing?.finishedAt ?? source.finishedAt ??
    (Number.isFinite(options.now) ? options.now : null)
  );
  const rawDuration = finiteNumber(options.timing?.durationMs ?? source.timing?.durationMs ?? source.durationMs);
  const durationMs = startedAt !== null && finishedAt !== null
    ? Math.max(0, Math.round(finishedAt - startedAt))
    : (rawDuration !== null ? Math.max(0, Math.round(rawDuration)) : 0);
  const phase = clipInline(options.phase || source.phase || '', 40);
  const diagnostics = buildDiagnostics(source, status, { language, phase });

  return {
    revision,
    status,
    output: clipOutput(outputText(source)),
    diagnostics,
    timing: { startedAt, finishedAt, durationMs },
    traceRef
  };
}

/**
 * Attach the shared U05 contract to one legacy page result. The legacy fields
 * stay for existing output cards, while `contract` carries the one canonical
 * shape for success, error, timeout, stopped, stale and unsupported outcomes.
 */
export function withRunContract(result, options = {}) {
  if (!result || typeof result !== 'object') return result;
  const status = options.status || (result.timedOut ? 'timeout' : result.stopped ? 'stopped' : result.ok ? 'success' : 'error');
  const contract = normalizeRunResult(result, { ...options, status });
  return {
    ...result,
    status: contract.status,
    revision: contract.revision,
    timing: contract.timing,
    traceRef: contract.traceRef,
    contract
  };
}

/**
 * Run one page call and normalize its value into the shared result contract.
 *
 * `call` receives `{signal}` and resolves to a legacy worker/page result; a
 * thrown error becomes an `error` result with its message, and an aborted
 * signal becomes `stopped`. `language`, `sourceText`, `startedAt`,
 * `finishedAt`, `now` and `traceRef` pass through to `normalizeRunResult`.
 */
export async function runPageCall(call, options = {}) {
  const startedAt = finiteNumber(options.startedAt) ?? Date.now();
  let raw;
  let status = options.status;
  try {
    raw = await call({ signal: options.signal });
  } catch (error) {
    const message = error && typeof error === 'object' && typeof error.message === 'string' && error.message.trim()
      ? error.message
      : String(error ?? 'The run failed.');
    raw = { ok: false, error: message };
    status = 'error';
  }
  if (options.signal?.aborted) status = 'stopped';
  const finishedAt = finiteNumber(options.finishedAt) ?? Date.now();
  return normalizeRunResult(raw, { ...options, status, startedAt, finishedAt });
}

/** Render diagnostics as plain text for logs or output panes. */
export function formatRunDiagnostics(diagnostics = []) {
  if (!Array.isArray(diagnostics) || !diagnostics.length) return '';
  return diagnostics.map(entry => {
    const where = entry.file
      ? entry.file + (entry.line ? ':' + entry.line + (entry.column ? ':' + entry.column : '') : '')
      : (entry.line ? 'line ' + entry.line + (entry.column ? ':' + entry.column : '') : '');
    const head = [where, entry.code, entry.severity].filter(Boolean).join(' ');
    const line = (head ? head + ': ' : '') + entry.cause;
    return entry.nextAction ? line + '\n  Next: ' + entry.nextAction : line;
  }).join('\n');
}
