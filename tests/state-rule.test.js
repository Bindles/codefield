import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizeRunResult } from '../app/run-result.js';
import {
  STATUS_ACTION_IDS,
  STATUS_STATES,
  STATUS_VERSION,
  copyDetailsText,
  createStatusMessage,
  performStatusAction,
  redactText,
  statusFromRunResult
} from '../app/status-message.js';
import { WIRED_PAGE_STATES, runStatusRuleCheck } from '../tools/status-rule-check.mjs';

const appDirectory = join(dirname(fileURLToPath(import.meta.url)), '..', 'app');
const wiredRoutes = Object.keys(WIRED_PAGE_STATES);
const wiredScenarios = Object.values(WIRED_PAGE_STATES).reduce((sum, states) => sum + states.length, 0);

function handlers() {
  return Object.fromEntries(STATUS_ACTION_IDS.map(id => [id, () => ({ ok: true, keptInput: true })]));
}

test('status states and action ids are the shared fixed lists', () => {
  assert.equal(STATUS_VERSION, 1);
  assert.deepEqual(STATUS_STATES, [
    'empty', 'loading', 'failed', 'offline', 'quota', 'stale', 'no-results'
  ]);
  assert.deepEqual(STATUS_ACTION_IDS, ['retry', 'wait', 'edit-query', 'open', 'create']);
});

test('every wired page has a complete message in each state it renders', () => {
  assert.deepEqual(wiredRoutes.sort(), ['index.html', 'learn.html', 'problems-v2.html', 'projects.html']);
  for (const route of wiredRoutes) {
    for (const state of WIRED_PAGE_STATES[route]) {
      const message = createStatusMessage({ state, surface: route, surfaceName: route });
      assert.equal(message.state, state, route + ' ' + state);
      assert.equal(message.surface, route);
      assert.ok(message.what.length > 0, 'what exists');
      assert.ok(message.why.length > 0, 'why exists');
      assert.ok(message.nextStep.length > 0, 'next step exists');
      assert.ok(STATUS_ACTION_IDS.includes(message.action.id), 'main action id is known');
      assert.ok(message.action.label.length > 0, 'main action has a label');
      assert.ok(message.escape.label.length > 0, 'escape has a label');
      assert.equal(message.escape.id, 'open');
      assert.ok(message.escape.href.startsWith('./'), 'escape is a local link');
      const target = message.escape.href.split('?')[0].replace(/^\.\//, '');
      assert.ok(existsSync(join(appDirectory, target)), 'escape target exists: ' + target);
      assert.ok(
        !(message.action.id === message.escape.id && message.action.href === message.escape.href && message.action.label === message.escape.label),
        'main action and escape are different'
      );
      const result = performStatusAction(message, handlers());
      assert.equal(result.ok, true, route + ' ' + state + ' action runs');
      if (message.keepsInput) assert.equal(result.keptInput, true);
    }
  }
});

test('the same failure reads the same on every surface', () => {
  const result = normalizeRunResult({
    status: 'error',
    diagnostics: [{
      line: 3,
      column: 1,
      severity: 'error',
      cause: 'NameError: total is not defined',
      nextAction: 'Define total before this line, then run again.'
    }]
  }, { language: 'python' });
  const reads = wiredRoutes.map(route => {
    const message = statusFromRunResult(result, { surface: route, surfaceName: route });
    return [message.what, message.why, message.nextStep, message.action.id, message.action.label, message.keepsInput].join('|');
  });
  assert.equal(new Set(reads).size, 1, 'what, why, next step, action and input rule are identical');
  assert.ok(reads[0].includes('NameError: total is not defined'));
  assert.match(reads[0], /retry\|Try again\|true$/);
});

test('retry keeps the input and a missing or failing handler is safe', () => {
  const message = createStatusMessage({
    state: 'failed',
    surface: 'learn.html',
    cause: 'Save failed.'
  });
  assert.equal(message.action.id, 'retry');
  assert.equal(message.retry, true);
  assert.equal(message.keepsInput, true);
  const input = { code: 'const total = 4;', selection: [1, 2] };
  const before = JSON.stringify(input);
  const performed = performStatusAction(message, {
    retry: () => ({ ok: true, keptInput: true })
  });
  assert.equal(performed.ok, true);
  assert.equal(performed.kind, 'handler');
  assert.equal(performed.id, 'retry');
  assert.equal(performed.keptInput, true);
  assert.equal(JSON.stringify(input), before, 'the input object is unchanged');

  const missing = performStatusAction(message, {});
  assert.equal(missing.ok, false);
  assert.match(missing.reason, /handler is not ready/);
  const throws = performStatusAction(message, { retry: () => { throw new Error('network down'); } });
  assert.equal(throws.ok, false);
  assert.match(throws.reason, /network down/);
  const refuses = performStatusAction(message, { retry: () => ({ ok: false, error: 'Try later.' }) });
  assert.equal(refuses.ok, false);
  assert.equal(refuses.reason, 'Try later.');
  const clears = performStatusAction(message, { retry: () => ({ ok: true, keptInput: false }) });
  assert.equal(clears.keptInput, false);
});

test('loading, quota, stale, empty and no-results keep their action rules', () => {
  const loading = createStatusMessage({ state: 'loading', surface: 'learn.html' });
  assert.equal(loading.action.id, 'wait');
  assert.equal(loading.keepsInput, true);
  assert.equal(loading.tone, 'info');

  const quota = createStatusMessage({ state: 'quota', surface: 'projects.html' });
  assert.equal(quota.action.id, 'retry');
  assert.equal(quota.keepsInput, true);
  assert.equal(quota.live, 'assertive');
  assert.match(quota.nextStep, /input is kept/i);

  const stale = createStatusMessage({ state: 'stale', surface: 'learn.html' });
  assert.equal(stale.action.id, 'retry');
  assert.equal(stale.action.label, 'Run again');
  assert.equal(stale.keepsInput, true);

  const emptyLearn = createStatusMessage({ state: 'empty', surface: 'learn.html' });
  assert.equal(emptyLearn.action.id, 'open');
  assert.match(emptyLearn.action.href, /learn\.html\?lesson=welcome/);
  const emptyPractice = createStatusMessage({ state: 'empty', surface: 'problems-v2.html' });
  assert.match(emptyPractice.action.href, /problems-v2\.html/);
  const emptyFiles = createStatusMessage({ state: 'empty', surface: 'projects.html' });
  assert.equal(emptyFiles.action.id, 'create');
  assert.equal(emptyFiles.escape.href, './index.html');

  const noResults = createStatusMessage({ state: 'no-results', surface: 'problems-v2.html' });
  assert.equal(noResults.action.id, 'edit-query');
  assert.equal(noResults.keepsInput, true);

  const unknown = createStatusMessage({ state: 'nonsense', surface: 'learn.html' });
  assert.equal(unknown.state, 'failed');
});

test('U05 run results map to one status shape without losing diagnostics', () => {
  const errorResult = normalizeRunResult({
    status: 'error',
    revision: 'rev-1',
    output: 'partial',
    diagnostics: [{
      line: 5,
      column: 2,
      severity: 'error',
      cause: 'NameError: count is not defined',
      nextAction: 'Define count before this line, then run again.'
    }],
    timing: { startedAt: 1, finishedAt: 9, durationMs: 8 }
  }, { language: 'python' });
  const failed = statusFromRunResult(errorResult, { surface: 'learn.html' });
  assert.equal(failed.state, 'failed');
  assert.equal(failed.resultStatus, 'error');
  assert.equal(failed.why, 'NameError: count is not defined');
  assert.equal(failed.nextStep, 'Define count before this line, then run again.');
  assert.equal(failed.action.id, 'retry');

  const timeout = statusFromRunResult(normalizeRunResult({ status: 'timeout' }, { language: 'python' }), { surface: 'learn.html' });
  assert.equal(timeout.state, 'failed');
  assert.equal(timeout.why, 'The run timed out.');
  assert.equal(timeout.action.id, 'retry');
  assert.match(timeout.nextStep, /infinite loop|large input/i);

  const stale = statusFromRunResult(normalizeRunResult({ status: 'stale' }, { language: 'python' }), { surface: 'learn.html' });
  assert.equal(stale.state, 'stale');
  assert.equal(stale.action.label, 'Run again');
  assert.equal(stale.keepsInput, true);
  assert.match(stale.nextStep, /Run again/);

  const unsupported = statusFromRunResult(
    normalizeRunResult({ status: 'unsupported' }, { language: 'elixir' }),
    { surface: 'index.html' }
  );
  assert.equal(unsupported.state, 'failed');
  assert.match(unsupported.why, /not supported/);
  assert.equal(unsupported.action.id, 'retry');

  assert.equal(statusFromRunResult(normalizeRunResult({ status: 'success' }, { language: 'python' })), null);
  assert.equal(statusFromRunResult(normalizeRunResult({ status: 'stopped' }, { language: 'python' })), null);

  const legacy = statusFromRunResult({ ok: false, error: 'NameError: missing' }, { surface: 'learn.html', language: 'python' });
  assert.equal(legacy.state, 'failed');
  assert.match(legacy.why, /NameError/);
  const emptyResult = statusFromRunResult(null, { surface: 'learn.html' });
  assert.equal(emptyResult.state, 'failed');
  assert.match(emptyResult.why, /did not return a result/);

  const fromRawError = statusFromRunResult({ ok: true }, { surface: 'learn.html' });
  assert.equal(fromRawError, null);
});

test('the active status table carries only the wired states and actions', async () => {
  const source = await readFile(join(appDirectory, 'status-message.js'), 'utf8');
  assert.doesNotMatch(source, /capability-registry\.js/, 'status messages must not load the capability registry');
  assert.doesNotMatch(source, /run-contract\.js/, 'status messages must use the narrow run result core');
  assert.match(source, /from '\.\/run-result\.js'/);
  assert.doesNotMatch(source, /change-option|state:\s*'unsupported'/);
  const unknown = createStatusMessage({ state: 'unsupported', surface: 'learn.html' });
  assert.equal(unknown.state, 'failed');
  assert.equal(unknown.action.id, 'retry');
});

test('copy details redact keys, headers, emails and private paths', () => {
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
        'path=C:\\Users\\Alice\\work\\secret.js',
        'posix=/home/alice/private/notes.md',
        'email alice@example.com',
        'pem -----BEGIN PRIVATE KEY----- topsecret -----END PRIVATE KEY-----'
      ].join('\n')
    }]
  }, { language: 'python' });
  const message = statusFromRunResult(result, { surface: 'learn.html', surfaceName: 'Learn' });
  const copied = copyDetailsText(message, {
    result,
    context: {
      project: 'proj-1',
      file: 'C:\\Users\\Alice\\work\\secret.js',
      language: 'python',
      runtime: 'python',
      lesson: 'welcome',
      view: 'code'
    }
  });
  for (const secret of [
    'outputtok123', 'abc123secret', 'supersecrettoken123', 'urltok123',
    'SECRET1234567890', '1234567890abcdef', 'hunter2', 'Alice',
    '/home/alice', 'alice@example.com', 'topsecret'
  ]) {
    assert.equal(copied.includes(secret), false, 'copied details must not include ' + secret);
  }
  assert.match(copied, /state: failed/);
  assert.match(copied, /action: Try again/);
  assert.match(copied, /\[redacted/);
  assert.match(copied, /\[private path\]/);
  assert.match(copied, /diagnostic 1/);
  assert.match(copied, /context project: proj-1/);
  assert.ok(copied.length <= 10_000);
  assert.equal(copyDetailsText(null), 'Codefield details');
});

test('visible message text and raw redaction strip keys, private paths and control chars', () => {
  const message = createStatusMessage({
    state: 'failed',
    surface: 'learn.html',
    cause: 'File C:\\Users\\Alice\\secret.js failed with api_key=abc123secret\u0000',
    nextStep: 'Open /home/alice/private/notes.md and check Bearer supersecrettoken123.'
  });
  assert.equal(message.why.includes('Alice'), false);
  assert.equal(message.why.includes('abc123secret'), false);
  assert.equal(message.why.includes('\u0000'), false);
  assert.equal(message.nextStep.includes('alice'), false);
  assert.equal(message.nextStep.includes('supersecrettoken123'), false);

  const text = redactText('Path C:\\Users\\Bob\\x.py and /Users/bob/x.py and /home/bob/x.py and src/app.js and https://user:pass@example.test/a');
  assert.equal(text.includes('Bob'), false);
  assert.equal(text.includes('bob'), false);
  assert.equal(text.includes('user:pass'), false);
  assert.match(text, /src\/app\.js/, 'relative project paths stay readable');
  assert.match(text, /\[private path\]/);
});

test('the seeded check covers the three wired pages and their rendered states', async () => {
  const result = await runStatusRuleCheck({ write: false });
  assert.equal(result.ok, true, result.failures.join('\n'));
  assert.equal(result.report.status, 'passed');
  assert.equal(result.report.surfaces, 4);
  assert.equal(result.report.states, STATUS_STATES.length);
  assert.equal(result.report.scenarios, wiredScenarios);
  assert.equal(result.report.sameFailureReads, 1);
  assert.equal(result.report.redactionPassed, true);
  assert.equal(result.report.u05MappingChecked, true);
  assert.equal(result.report.pageStatesChecked, true);
  assert.equal(result.report.uiAdoption.browserTested, false);
  assert.deepEqual(result.report.uiAdoption.pagesUsing.sort(), wiredRoutes.sort());
  for (const page of ['index.html', 'learn.html', 'problems-v2.html', 'projects.html']) {
    assert.ok(result.report.uiAdoption.pagesUsing.includes(page), page + ' imports the shared status message');
  }
});

test('Learn path picker renders the shared no-results status message', async () => {
  const [learn, picker] = await Promise.all([
    readFile(join(appDirectory, 'learn.js'), 'utf8'),
    readFile(join(appDirectory, 'learn-path-picker.js'), 'utf8')
  ]);
  assert.match(learn, /renderEmpty: host => renderStatus\(host, \{/);
  assert.match(learn, /state: 'no-results'/);
  assert.match(learn, /surface: 'learn\.html'/);
  assert.match(learn, /'edit-query': \(\) => \{/);
  assert.match(picker, /renderEmpty = null/);
  assert.match(picker, /typeof renderEmpty === 'function'/);
  assert.match(picker, /renderEmpty\(empty, term\)/);
});

test('Playground renders the shared status message in its runtime note', async () => {
  const [app, template, journey] = await Promise.all([
    readFile(join(appDirectory, 'app.js'), 'utf8'),
    readFile(join(appDirectory, 'index-deferred.tpl'), 'utf8'),
    readFile(join(dirname(fileURLToPath(import.meta.url)), '..', 'tools', 'journey-browser.mjs'), 'utf8')
  ]);
  assert.match(app, /from '\.\/status-view\.js'/);
  assert.match(app, /renderStatus\(\$\('#execution-note'\)/);
  assert.match(app, /state: 'stale'/);
  assert.match(app, /state: 'offline'/);
  assert.match(app, /state: 'failed'/);
  assert.match(template, /id="execution-note"/);
  assert.match(journey, /Playground note uses the shared status message/);
  assert.match(journey, /#execution-note \.status-message/);
});

test('pages wire shared status messages, next actions, and storage dialogs', async () => {
  const [learn, practice, projects, html, view] = await Promise.all([
    readFile(join(appDirectory, 'learn.js'), 'utf8'),
    readFile(join(appDirectory, 'practice.js'), 'utf8'),
    readFile(join(appDirectory, 'projects.js'), 'utf8'),
    readFile(join(appDirectory, 'projects.html'), 'utf8'),
    readFile(join(appDirectory, 'status-view.js'), 'utf8')
  ]);
  assert.match(view, /from '\.\/status-message\.js'/);
  assert.match(view, /performStatusAction/);
  assert.match(view, /copyDetailsText/);
  assert.doesNotMatch(view, /renderRunStatus|statusFromRunResult/);
  for (const source of [learn, practice, projects]) assert.match(source, /from '\.\/status-view\.js'/);
  assert.match(learn, /nextAction\(\{/);
  assert.match(learn, /refreshLessonFooter/);
  assert.match(practice, /nextAction\(\{/);
  assert.match(projects, /previewBackup/);
  assert.match(projects, /restoreBackup\(/);
  assert.match(projects, /quotaRecoveryPlan/);
  assert.match(projects, /retryWithQuotaRecovery/);
  for (const id of ['backup-export', 'backup-restore', 'backup-input', 'storage-recovery']) {
    assert.match(html, new RegExp('id="' + id + '"'));
  }
});
