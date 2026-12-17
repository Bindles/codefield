// Local diagnostic bundle for support (SEC04). OPS04 shows or copies it.
//
// buildDiagnosticBundle() accepts only the whitelisted fields below. By default
// the bundle has no source text, no file names, no keys, no email addresses and
// no home or temporary paths. Error text is redacted; opt-in source text is
// redacted too. Nothing in this module sends data anywhere.

import { redactSensitiveText } from './redact.js';

export const DIAGNOSTIC_FORMAT = 'codefield-diagnostics';
export const DIAGNOSTIC_VERSION = 1;
export const DIAGNOSTIC_OMITTED = Object.freeze([
  'Source code and file contents',
  'Workspace file and folder listings',
  'API keys, tokens and sign-in codes',
  'Email addresses',
  'Home and temporary folder paths',
  'Request bodies and URL query values',
  'Account, book and display session data'
]);

const cleanText = (value, limit = 120) => String(value ?? '')
  .replace(/[\u0000-\u001f\u007f]+/g, ' ')
  .trim()
  .slice(0, limit);
const isCount = value => Number.isFinite(Number(value)) && Number(value) >= 0;
const toCount = value => (isCount(value) ? Math.floor(Number(value)) : 0);

function cleanRoute(value) {
  // Query and hash values can carry tokens, so they never enter a bundle.
  const route = String(value ?? '').split(/[?#]/)[0].trim();
  if (!route.startsWith('/')) return '';
  return cleanText(redactSensitiveText(route), 160);
}

function cleanError(error, { redactPaths }) {
  if (!error) return null;
  const source = typeof error === 'string' ? { message: error } : error;
  const options = { paths: redactPaths };
  return {
    name: cleanText(source.name || 'Error', 40),
    message: cleanText(redactSensitiveText(source.message || '', options), 600),
    stack: typeof source.stack === 'string'
      ? source.stack.split(/\r?\n/).slice(0, 12)
        .map(line => cleanText(redactSensitiveText(line, options), 300))
        .filter(Boolean)
      : []
  };
}

function cleanStorage(storage) {
  const source = storage && typeof storage === 'object' ? storage : {};
  const out = {};
  for (const key of ['entries', 'files', 'folders', 'versions', 'bytes', 'quotaBytes', 'availableBytes']) {
    if (isCount(source[key])) out[key] = toCount(source[key]);
  }
  return out;
}

function cleanEnvironment(environment) {
  const source = environment && typeof environment === 'object' ? environment : {};
  const viewport = source.viewport && typeof source.viewport === 'object' ? source.viewport : {};
  const out = {};
  if (typeof source.userAgent === 'string') out.userAgent = cleanText(redactSensitiveText(source.userAgent), 240);
  if (typeof source.platform === 'string') out.platform = cleanText(source.platform, 40);
  if (typeof source.language === 'string') out.language = cleanText(source.language, 20);
  if (typeof source.online === 'boolean') out.online = source.online;
  if (isCount(viewport.width) || isCount(viewport.height)) {
    out.viewport = { width: toCount(viewport.width), height: toCount(viewport.height) };
  }
  return out;
}

/**
 * Build a support bundle from safe metadata. Every field is optional.
 *
 * `options.includeSource` (default false) adds source text, with secrets and
 * home paths still redacted. `options.includePaths` (default false) keeps home
 * paths in error text; secrets and emails stay redacted in both cases.
 */
export function buildDiagnosticBundle(input = {}, options = {}) {
  const source = input && typeof input === 'object' ? input : {};
  const includeSource = options.includeSource === true;
  const redactPaths = options.includePaths !== true;
  const now = options.now instanceof Date ? options.now : new Date();
  const app = source.app && typeof source.app === 'object' ? source.app : {};
  const bundle = {
    format: DIAGNOSTIC_FORMAT,
    version: DIAGNOSTIC_VERSION,
    createdAt: now.toISOString(),
    app: {
      version: cleanText(app.version, 40),
      build: cleanText(app.build, 80),
      route: cleanRoute(app.route),
      language: cleanText(app.language, 24)
    },
    error: cleanError(source.error, { redactPaths }),
    storage: cleanStorage(source.storage),
    environment: cleanEnvironment(source.environment),
    steps: Array.isArray(source.steps)
      ? source.steps.slice(0, 8)
        .filter(step => typeof step === 'string' && step.trim())
        .map(step => cleanText(redactSensitiveText(step, { paths: redactPaths }), 200))
      : [],
    omitted: [...DIAGNOSTIC_OMITTED]
  };
  if (includeSource && typeof source.source === 'string') {
    const clean = redactSensitiveText(source.source, { paths: redactPaths });
    const clipped = clean.slice(0, 20000);
    bundle.source = {
      language: cleanText(source.sourceLanguage || app.language, 24),
      characters: clean.length,
      lines: clean ? clean.split(/\r?\n/).length : 0,
      text: clipped,
      truncated: clean.length > clipped.length
    };
  }
  return bundle;
}

/** Serialize a bundle for a local copy button or a bug report draft. */
export function formatDiagnosticText(bundle) {
  return JSON.stringify(bundle, null, 2) + '\n';
}
