import {displayErrorText} from './official-error.js';

// A compiler message is already the best explanation in the room. This module
// decides when Codefield should show that text unchanged instead of putting a
// second, synthetic explanation on top of it.
//
// Rust keeps its exact diagnostic and official error-code link. Every other
// compiled language gets the same small shape: tool, location, code when the
// compiler supplies one, the first human message, and its help line. `exact`
// records whether the runner supplied real compiler text; structured-only
// records are useful, but must never be presented as verbatim output.

const RUST_COMPILER_TEXT = /(?:^|\n)(?:error(?:\[[A-Z]\d{4}\])?:|--> )/m;
const COMPILED = new Set(['rust', 'c', 'cpp', 'csharp', 'java', 'crystal', 'go', 'elixir']);
const TOOL_BY_LANGUAGE = Object.freeze({
  rust: 'rustc',
  c: 'gcc',
  cpp: 'g++',
  go: 'go',
  java: 'javac',
  csharp: 'dotnet',
  crystal: 'crystal',
  elixir: 'elixir'
});
const COMPILER_TOOL = /^(?:rustc|gcc|g\+\+|clang\+?|cc|dotnet|javac|go|crystal|elixir)$/i;
const GENERIC_FAILURE = /^(?:(?:compilation|build) failed|execution failed|compilation or execution failed|the runtime did not return a result|the compiler stopped)\.?$/i;

function normalized(value) {
  return String(value ?? '')
    .replace(/\r\n?/g, '\n')
    .replace(/^\n+|\n+$/g, '');
}

// Lines a compiler adds around the useful diagnostic. Keep them in the saved
// exact record, but never spend screen space on them in the message view.
const DISPLAY_BOILERPLATE = Object.freeze([
  /^# command-line-arguments$/i,
  /^In file included from .+$/i,
  /^from .+:\d+[:,]?$/i,
  /^.*:\s*In function .*:$/i,
  /^error: aborting due to .+$/i,
  /^error: could not compile .+$/i,
  /^Some errors have detailed explanations: .+$/i,
  /^For more information about (?:an|this) error, try .+$/i,
  /^\d+ errors?$/i,
  /^\d+ warnings? emitted$/i,
  /^\d+\s+(?:errors?|warnings?)\(s\)$/i,
  /^build (?:failed|succeeded)\.?$/i,
  /^compilation terminated\.?$/i,
  /^(?:compilation|build) failed\.?$/i,
  /^time elapsed .+$/i
]);

function compilerDisplayText(value) {
  const text = normalized(value);
  const kept = text.split('\n').filter(line => {
    const trimmed = line.trim();
    return !DISPLAY_BOILERPLATE.some(pattern => pattern.test(trimmed));
  }).join('\n').replace(/\n{3,}/g, '\n\n').trim();
  return kept
    .replace(/^<source>:\d+(?::\d+)?:\s*/i, '')
    .replace(/^<source>(?:\(\d+,\d+\))?:\s*/i, '')
    .replace(/\n<source>:\d+(?::\d+)?:\s*/gi, '\n')
    .replace(/\n<source>(?:\(\d+,\d+\))?:\s*/gi, '\n')
    || text;
}

function clean(value, limit = 300) {
  return String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, limit);
}

function helpFrom(text) {
  return clean(String(text || '').match(/^\s*help:\s*(.+)$/im)?.[1] || '', 220);
}

function withoutErrorPrefix(value) {
  return clean(value, 300).replace(/^error(?:\[[^\]]+\]|\s+[A-Z]+\d+)?:\s*/i, '');
}

function issuesFor(result) {
  return [
    ...(Array.isArray(result?.official?.issues) ? result.official.issues : []),
    ...(Array.isArray(result?.diagnostics) ? result.diagnostics : [])
  ].filter(issue => issue && typeof issue === 'object');
}

function firstIssue(result) {
  const issues = issuesFor(result);
  return issues.find(issue => issue.code && issue.severity !== 'warning' && issue.severity !== 'note')
    || issues.find(issue => issue.severity !== 'warning' && issue.severity !== 'note')
    || issues.find(issue => issue.code)
    || issues[0]
    || null;
}

function locationFromText(value) {
  const text = String(value || '');
  const span = text.match(/^\s*(?:-->|at)\s+(.+?):(\d+):(\d+)\s*$/m)
    || text.match(/^(.+?):(\d+):(\d+)(?::|\s)/m)
    || text.match(/^(.+?)\((\d+),(\d+)\):/m);
  if (!span) {
    const line = text.match(/\bline\s+(\d+)\b/i);
    return {file: '', line: line ? Number(line[1]) : null, column: null};
  }
  return {file: clean(span[1], 220), line: Number(span[2]), column: Number(span[3])};
}

function codeFromText(value) {
  return clean(String(value || '').match(/\b(?:error\s+)?((?:CS|E|C|BC)\d{3,5})\b/)?.[1] || '', 24).toUpperCase();
}

function issueText(issue, tool = 'compiler') {
  if (!issue) return '';
  const where = issue.file
    ? issue.file + (issue.line ? ':' + issue.line + (issue.column ? ':' + issue.column : '') : '')
    : (issue.line ? 'line ' + issue.line + (issue.column ? ':' + issue.column : '') : '');
  const code = issue.code ? ' ' + issue.code : '';
  const first = [where, 'error' + code + ':', issue.message].filter(Boolean).join(' ');
  return [first, issue.help ? 'help: ' + issue.help : ''].filter(Boolean).join('\n');
}

function rustBaseline(result) {
  if (!result || result.ok === true) return null;
  // A runner can report a nonzero exit at run time and the program itself may
  // write `error:` to stderr. That is not a rustc diagnostic.
  const phase = String(result.phase || result.official?.phase || '').toLowerCase();
  if (phase === 'run') return null;

  const text = normalized(displayErrorText(result));
  if (!text || !RUST_COMPILER_TEXT.test(text)) return null;

  const lines = text.split('\n');
  const errorIndex = lines.findIndex(line => /^error(?:\[[A-Z]\d{4}\])?:/.test(line));
  // A failed run must contain an actual error line. A warning-only stream is
  // not a compiler failure, and its span must not become the error location.
  if (errorIndex < 0) return null;
  const headline = lines[errorIndex];
  const issues = Array.isArray(result.official?.issues) ? result.official.issues : [];
  const primary = issues.find(item => item && item.severity === 'error')
    || issues.find(item => item && item.message)
    || null;
  // The visible block is the source of truth. Start at the first error header
  // so an earlier warning's span cannot become the error location; structured
  // issues are only a fallback when the text has no span.
  const span = lines.slice(errorIndex).join('\n').match(/^\s*-->\s+(.+?):(\d+):(\d+)\s*$/m);
  const file = String(span?.[1] || primary?.file || '');
  const line = span ? Number(span[2]) : (Number.isInteger(primary?.line) ? primary.line : null);
  const column = span ? Number(span[3]) : (Number.isInteger(primary?.column) ? primary.column : null);
  const code = String(headline.match(/^error\[([A-Z]\d{4})\]/)?.[1] || primary?.code || '');
  const location = line
    ? (file ? `${file}:${line}${column ? `:${column}` : ''}` : `line ${line}${column ? `:${column}` : ''}`)
    : '';
  const tool = String(result.official?.tool || result.tool || 'rustc');
  const label = [tool, code, location].filter(Boolean).join(' · ');

  return Object.freeze({
    text,
    tool,
    headline: headline || text.split('\n')[0],
    code,
    file,
    line,
    column,
    location,
    label,
    help: helpFrom(text),
    exact: true,
    displayText: compilerDisplayText(text),
    reference: code ? `https://doc.rust-lang.org/error_codes/${code}.html` : '',
    language: 'rust'
  });
}

function genericBaseline(result, language) {
  if (!result || result.ok === true || !COMPILED.has(language) || language === 'rust') return null;
  const phase = String(result.phase || result.official?.phase || '').toLowerCase();
  if (phase === 'run') return null;

  const tool = clean(result.official?.tool || result.tool || TOOL_BY_LANGUAGE[language] || language, 40);
  // Some remote runners append their own generic failure line to stderr. It is
  // not compiler output, so keep it out of the exact block.
  const raw = normalized(displayErrorText(result))
    .split('\n')
    .filter(line => !GENERIC_FAILURE.test(line.trim()))
    .join('\n')
    .trim();
  const issue = firstIssue(result);
  const compilerTool = COMPILER_TOOL.test(tool);
  const compilerPhase = /compile|compiler|build/.test(phase);
  // A runtime traceback can contain `Error` text. Only a compiler-looking
  // tool or a compiler phase earns the card, even when a parser found a span.
  if (!compilerTool && !compilerPhase) return null;
  const diagnosticText = /\b(?:error|fatal error|panic|exception)\b/i.test(raw)
    || /:\d+(?::\d+)?/.test(raw);
  if (!issue && (!raw || !diagnosticText)) return null;
  if (!issue && GENERIC_FAILURE.test(raw)) return null;

  const parsed = locationFromText(raw);
  const file = clean(issue?.file || parsed.file, 220);
  const line = Number.isInteger(issue?.line) ? issue.line : parsed.line;
  const column = Number.isInteger(issue?.column) ? issue.column : parsed.column;
  const code = clean(issue?.code || codeFromText(raw), 24).toUpperCase();
  const headline = withoutErrorPrefix(issue?.message || raw.split('\n').find(lineText => /\berror\b/i.test(lineText)) || '')
    || 'The compiler stopped';
  const help = clean(issue?.help || helpFrom(raw), 220);
  const location = line
    ? (file ? `${file}:${line}${column ? `:${column}` : ''}` : `line ${line}${column ? `:${column}` : ''}`)
    : '';
  const text = raw || issueText(issue, tool);

  return Object.freeze({
    text,
    tool,
    headline,
    code,
    file,
    line,
    column,
    location,
    label: [tool, code, location].filter(Boolean).join(' · '),
    help,
    exact: Boolean(raw),
    displayText: compilerDisplayText(text),
    reference: '',
    language
  });
}

/**
 * The compiler message Codefield should treat as the primary error surface.
 * Rust keeps exact `rustc` output; other compiled languages keep the same
 * small metadata shape. A runtime panic or a syntax-valid program that exits
 * nonzero is not a compiler failure.
 */
export function compilerBaseline(result, language = '') {
  const lang = String(language || result?.language || '').toLowerCase();
  if (lang === 'rust') return rustBaseline(result);
  return genericBaseline(result, lang);
}

/** Rust-only compatibility name. */
export function rustCompilerBaseline(result, language = '') {
  const lang = String(language || result?.language || '').toLowerCase();
  if (lang !== 'rust') return null;
  return rustBaseline(result);
}

/** One short, human sentence for the saved-run output. */
export function compilerSummary(baseline) {
  if (!baseline) return '';
  const title = withoutErrorPrefix(baseline.headline) || 'The compiler stopped';
  const where = baseline.location ? ` (${baseline.location})` : '';
  const fix = baseline.help ? `\nFix: ${baseline.help}` : '';
  return `${title}${where}${fix}`;
}
