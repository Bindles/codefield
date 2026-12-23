// R02 — one empty, error, and degraded-state rule check.
//
// This seeded model check covers only the three wired pages and the states
// those pages render. It proves the shared message shape, working action, way
// out, retry input rule, U05 result mapping, and redacted copy details. It does
// not open a browser. It records which pages import the status message through
// app/status-view.js and keeps browser testing marked as not run until a
// browser journey proves it.
//
// Run: node tools/status-rule-check.mjs
// Evidence: .cache/qa/status-rule.json

import { existsSync } from 'node:fs';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { normalizeRunResult } from '../app/run-result.js';
import {
  STATUS_ACTION_IDS,
  STATUS_STATES,
  STATUS_VERSION,
  copyDetailsText,
  createStatusMessage,
  performStatusAction,
  statusFromRunResult
} from '../app/status-message.js';
import { SURFACES } from './surface-catalog.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = '.cache/qa/status-rule.json';
const SHARED_ERROR = 'NameError: score is not defined';
const SHARED_NEXT = 'Define score before this line, then run again.';

/** States each wired page actually renders through app/status-view.js. */
export const WIRED_PAGE_STATES = Object.freeze({
  'index.html': Object.freeze(['failed', 'offline', 'stale']),
  'learn.html': Object.freeze(['no-results', 'failed']),
  'problems-v2.html': Object.freeze(['stale', 'loading', 'failed', 'offline', 'empty', 'no-results']),
  'projects.html': Object.freeze(['failed', 'quota', 'no-results', 'empty'])
});

function canonicalSurfaces() {
  return SURFACES.filter(record => record.state === 'canonical');
}

function hrefRoute(href) {
  return String(href || '').split('?')[0].split('#')[0].replace(/^\.\//, '').replace(/^\/+/, '').replace(/^app\//, '');
}

function makeHandlers() {
  return Object.fromEntries(STATUS_ACTION_IDS.map(id => [id, () => ({ ok: true, keptInput: true })]));
}

function sharedErrorResult() {
  return normalizeRunResult({
    status: 'error',
    revision: 'seed-rev-1',
    output: '',
    diagnostics: [{
      line: 4,
      column: 2,
      severity: 'error',
      cause: SHARED_ERROR,
      nextAction: SHARED_NEXT,
      raw: 'Traceback: ' + SHARED_ERROR
    }],
    timing: { startedAt: 1, finishedAt: 3, durationMs: 2 }
  }, { language: 'python' });
}

/** Read the actual `state` values passed to renderStatus() in a page source. */
function renderedStates(source) {
  const states = new Set();
  let index = 0;
  while ((index = source.indexOf('renderStatus(', index)) !== -1) {
    let depth = 0;
    const start = index + 'renderStatus'.length;
    let end = start;
    for (; end < source.length; end += 1) {
      const ch = source[end];
      if (ch === '(') depth += 1;
      else if (ch === ')') {
        depth -= 1;
        if (depth === 0) break;
      }
    }
    const call = source.slice(start, end + 1);
    const field = call.match(/\bstate\s*:\s*([^,}]+)/);
    if (field) {
      const expression = field[1];
      const branch = expression.includes('?') ? expression.slice(expression.indexOf('?') + 1) : expression;
      for (const literal of branch.matchAll(/'([^']+)'/g)) states.add(literal[1]);
    }
    index = end + 1;
  }
  return [...states].sort();
}

function seededMessage(route, name, state, result) {
  switch (state) {
    case 'empty':
      return createStatusMessage({ state, surface: route, surfaceName: name });
    case 'loading':
      return createStatusMessage({ state, surface: route, surfaceName: name });
    case 'failed':
      return statusFromRunResult(result, { surface: route, surfaceName: name });
    case 'offline':
      return createStatusMessage({
        state,
        surface: route,
        surfaceName: name,
        cause: 'The runtime is not available offline.',
        nextStep: 'Check the connection or local tool, then try again.'
      });
    case 'quota':
      return createStatusMessage({
        state,
        surface: route,
        surfaceName: name,
        cause: 'Browser storage is full.',
        nextStep: 'Free some space or export a copy, then try again.'
      });
    case 'stale':
      return statusFromRunResult(normalizeRunResult({ status: 'stale' }, { language: 'python' }), {
        surface: route,
        surfaceName: name
      });
    case 'no-results':
      return createStatusMessage({
        state,
        surface: route,
        surfaceName: name,
        cause: 'No matches for "zzzz".'
      });
    default:
      return null;
  }
}

function validateMessage(message, route, state, failures, handlers) {
  const where = route + ' / ' + state;
  if (!message || typeof message !== 'object') {
    failures.push(where + ': no message object');
    return;
  }
  if (message.surface !== route) failures.push(where + ': surface is ' + String(message.surface));
  if (message.state !== state) failures.push(where + ': state is ' + String(message.state));
  for (const field of ['what', 'why', 'nextStep']) {
    if (typeof message[field] !== 'string' || !message[field].trim()) failures.push(where + ': missing ' + field);
  }
  if (!message.action || !STATUS_ACTION_IDS.includes(message.action.id) || !String(message.action.label || '').trim()) {
    failures.push(where + ': bad main action');
  }
  if (!message.escape || message.escape.id !== 'open' || !String(message.escape.label || '').trim()) {
    failures.push(where + ': bad escape action');
  }
  if (message.escape?.href) {
    const target = hrefRoute(message.escape.href);
    if (!target || !existsSync(resolve(ROOT, 'app', target))) failures.push(where + ': escape target is missing: ' + message.escape.href);
  } else {
    failures.push(where + ': escape has no local target');
  }
  if (message.action?.href) {
    const target = hrefRoute(message.action.href);
    if (!target || !existsSync(resolve(ROOT, 'app', target))) failures.push(where + ': action target is missing: ' + message.action.href);
  }
  if (message.action && message.escape && message.action.id === message.escape.id &&
      message.action.href === message.escape.href && message.action.label === message.escape.label) {
    failures.push(where + ': main action and escape are the same');
  }
  const performed = performStatusAction(message, handlers);
  if (!performed.ok) failures.push(where + ': main action does not run: ' + String(performed.reason || ''));
  if (message.keepsInput === true && performed.keptInput !== true) failures.push(where + ': action did not keep input');
  if (['failed', 'offline', 'quota', 'stale'].includes(state)) {
    if (message.action?.id !== 'retry' || message.retry !== true) failures.push(where + ': retry state must offer Retry');
    if (message.keepsInput !== true) failures.push(where + ': retry state must keep input');
  }
  if (state === 'loading' && message.action?.id !== 'wait') failures.push(where + ': loading must offer wait');
  if (state === 'no-results' && message.action?.id !== 'edit-query') failures.push(where + ': no-results must offer edit-query');
  if (state === 'empty' && !['open', 'create'].includes(message.action?.id)) failures.push(where + ': empty must offer an open or create action');
}

async function moduleUsesStatusMessage(file, seen = new Set()) {
  if (seen.has(file)) return false;
  seen.add(file);
  if (file === 'status-message.js') return true;
  const full = resolve(ROOT, 'app', file);
  let text;
  try { text = await readFile(full, 'utf8'); } catch { return false; }
  const imports = [...text.matchAll(/(?:import|export)\s+(?:[^'"]*?\s+from\s+)?['"](\.[^'"]+)['"]/g)].map(match => match[1]);
  for (const spec of imports) {
    if (spec === './status-message.js' || spec.endsWith('/status-message.js')) return true;
    const target = resolve(dirname(full), spec);
    const appRoot = resolve(ROOT, 'app');
    if (!target.startsWith(appRoot)) continue;
    const relative = target.slice(appRoot.length + 1).replace(/\\/g, '/');
    if (await moduleUsesStatusMessage(relative, seen)) return true;
  }
  return false;
}

async function findPagesUsingStatusMessage() {
  const pages = [];
  try {
    const names = await readdir(resolve(ROOT, 'app'));
    for (const name of names.filter(item => item.endsWith('.html')).sort()) {
      const text = await readFile(resolve(ROOT, 'app', name), 'utf8');
      if (text.includes('status-message')) {
        pages.push(name);
        continue;
      }
      const modules = [...text.matchAll(/data-modules="([^"]+)"/g)]
        .flatMap(match => match[1].split(',').map(item => item.trim()).filter(Boolean));
      for (const module of modules) {
        if (await moduleUsesStatusMessage(module)) {
          pages.push(name);
          break;
        }
      }
    }
  } catch {}
  return pages;
}

function redactionSeed() {
  const result = normalizeRunResult({
    status: 'error',
    revision: 'seed-rev-redact',
    output: 'token=outputtok123',
    diagnostics: [{
      line: 2,
      column: 1,
      severity: 'error',
      cause: 'Failed at C:\\Users\\Alice\\work\\secret.js with api_key=abc123secret',
      nextAction: 'Remove Bearer supersecrettoken123 and retry.',
      raw: [
        'Authorization: Bearer supersecrettoken123',
        'url=https://example.test/?token=urltok123',
        'key sk-proj-SECRET1234567890',
        'token ghp_1234567890abcdef',
        'password=hunter2',
        'path=/home/alice/private/notes.md',
        'email alice@example.com'
      ].join('\n')
    }]
  }, { language: 'python' });
  return {
    result,
    context: {
      project: 'proj-1',
      file: 'C:\\Users\\Alice\\work\\secret.js',
      language: 'python',
      runtime: 'python',
      lesson: 'welcome',
      problem: '',
      view: 'code'
    }
  };
}

/** Run the seeded check. Pass `{write: false}` to skip the evidence file. */
export async function runStatusRuleCheck({ write = true } = {}) {
  const failures = [];
  const canonical = canonicalSurfaces();
  const routeNames = new Map(canonical.map(record => [record.route, record.name]));
  const wiredRoutes = Object.keys(WIRED_PAGE_STATES);
  const handlers = makeHandlers();
  const result = sharedErrorResult();
  const states = [...new Set(Object.values(WIRED_PAGE_STATES).flat())];
  let scenarios = 0;
  const failureReads = new Set();
  const adoptedPages = await findPagesUsingStatusMessage();

  if (!canonical.length) failures.push('surface map has no canonical routes');
  for (const route of wiredRoutes) {
    if (!routeNames.has(route)) failures.push('wired page is not a canonical surface: ' + route);
    const file = resolve(ROOT, 'app', route);
    if (!existsSync(file)) {
      failures.push('route file is missing: ' + route);
      continue;
    }
    const html = await readFile(file, 'utf8');
    const modules = [...html.matchAll(/data-modules="([^"]+)"/g)]
      .flatMap(match => match[1].split(',').map(item => item.trim()).filter(Boolean));
    const found = new Set();
    for (const module of modules) {
      const moduleFile = resolve(ROOT, 'app', module);
      if (!existsSync(moduleFile)) continue;
      for (const state of renderedStates(await readFile(moduleFile, 'utf8'))) found.add(state);
    }
    const actual = [...found].sort();
    const expected = [...WIRED_PAGE_STATES[route]].sort();
    if (!actual.length || actual.join('|') !== expected.join('|')) {
      failures.push(`${route}: page renders [${actual.join(', ')}], seeded states are [${expected.join(', ')}]`);
    }
  }
  const expectedPages = [...wiredRoutes].sort();
  const actualPages = [...adoptedPages].sort();
  if (expectedPages.join('|') !== actualPages.join('|')) {
    failures.push('wired status pages changed: expected ' + expectedPages.join(', ') + ', found ' + (actualPages.join(', ') || 'none'));
  }
  if (states.length !== STATUS_STATES.length || STATUS_STATES.some(state => !states.includes(state))) {
    failures.push('seeded states do not match the shared state list');
  }

  for (const route of wiredRoutes) {
    const name = routeNames.get(route) || route;
    for (const state of WIRED_PAGE_STATES[route]) {
      const message = seededMessage(route, name, state, result);
      scenarios += 1;
      validateMessage(message, route, state, failures, handlers);
      if (state === 'failed') {
        if (!message?.why?.includes('NameError') || !message?.nextStep?.includes('Define score')) {
          failures.push(route + ' / failed: U05 diagnostic text did not reach the message');
        }
        if (message?.what && message?.why && message?.action && message?.nextStep) {
          failureReads.add([
            message.what,
            message.why,
            message.nextStep,
            message.action.id,
            message.action.label,
            message.keepsInput
          ].join('|'));
        }
      }
    }
  }
  if (failureReads.size !== 1) failures.push('the same failure does not read the same across surfaces');

  const { result: redactResult, context } = redactionSeed();
  const failedMessage = seededMessage('learn.html', 'Learn', 'failed', result);
  const copied = copyDetailsText(failedMessage, { result: redactResult, context });
  const privateText = [
    'sk-proj-SECRET1234567890',
    'ghp_1234567890abcdef',
    'supersecrettoken123',
    'urltok123',
    'abc123secret',
    'hunter2',
    'outputtok123',
    'alice@example.com',
    'C:\\Users\\Alice',
    'C:/Users/Alice',
    '/home/alice'
  ];
  for (const secret of privateText) {
    if (copied.includes(secret)) failures.push('copied details leaked private text: ' + secret);
  }
  if (!copied.includes('state: failed')) failures.push('copied details do not name the state');
  if (!copied.includes('action: Try again')) failures.push('copied details do not name the action');
  if (!copied.includes('[redacted')) failures.push('copied details do not show redaction markers');
  const visible = createStatusMessage({
    state: 'failed',
    surface: 'learn.html',
    cause: 'File C:\\Users\\Alice\\secret.js failed with api_key=abc123secret'
  });
  if (visible.why.includes('Alice') || visible.why.includes('abc123secret')) {
    failures.push('visible message leaked private text');
  }

  const report = {
    version: STATUS_VERSION,
    generatedAt: new Date().toISOString(),
    surfaces: wiredRoutes.length,
    states: states.length,
    scenarios,
    failures,
    sameFailureReads: failureReads.size,
    redactionPassed: !failures.some(item => item.includes('leaked') || item.includes('private text')),
    u05MappingChecked: true,
    pageStatesChecked: true,
    wiredPageStates: WIRED_PAGE_STATES,
    uiAdoption: { pagesUsing: adoptedPages, browserTested: false },
    status: failures.length ? 'failed' : 'passed',
    notes: [
      'Seeded model check only; no browser surface was opened.',
      'Only the four wired pages and the states they render are seeded; page renderStatus() state values are checked against the seeded map, and the 19-route x 8-state matrix is intentionally not expanded.',
      'Pages import app/status-message.js through app/status-view.js; browser behavior is not tested.'
    ]
  };
  if (write) {
    await mkdir(resolve(ROOT, '.cache/qa'), { recursive: true });
    await writeFile(resolve(ROOT, OUT), JSON.stringify(report, null, 2) + '\n');
  }
  return { ok: failures.length === 0, failures, report };
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const { ok, failures, report } = await runStatusRuleCheck();
  console.log(
    'Status rule: ' + report.scenarios + ' seeded messages across ' + report.surfaces +
    ' wired pages and the ' + report.states + ' states they render | Errors: ' + failures.length
  );
  for (const failure of failures) console.error('  - ' + failure);
  console.log('Browser test: not run. Pages using status-message.js: ' + report.uiAdoption.pagesUsing.length);
  process.exitCode = ok ? 0 : 1;
}
