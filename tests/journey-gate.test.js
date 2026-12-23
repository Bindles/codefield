import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  auditOffers,
  memoryStorage,
  readSourceOffers,
  runJourneyGate,
  runSeedJourney
} from '../tools/journey-gate.mjs';
import {
  capabilityFacts,
  checkAcceptanceMatrix,
  checkDocDisclosures,
  checkReadmeClaims,
  checkStatusTables,
  REQUIRED_CARDS,
  REQUIRED_DOCS,
  run as runClaimsCheck
} from '../tools/claims-check.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

test('claims facts come from U02 and match the documented counts', () => {
  const facts = capabilityFacts();
  assert.equal(facts.totalLanguages, 11);
  assert.equal(facts.runCount, 10);
  assert.equal(facts.practiceCount, 10);
  assert.equal(facts.traceReadyCount, 0);
  assert.ok(facts.features.practice.unavailable.includes('elixir'));
  assert.ok(facts.features.trace.ready.length === 0);
});

test('README claims pass now and fail when a count or Trace picker claim goes stale', async () => {
  const readme = await readFile(join(root, 'README.md'), 'utf8');
  const facts = capabilityFacts();
  assert.deepEqual(checkReadmeClaims(readme, facts), []);
  const staleCount = readme.replace('guided practice in 10 runnable languages', 'guided practice in 11 runnable languages');
  assert.notEqual(staleCount, readme);
  assert.ok(checkReadmeClaims(staleCount, facts).some(error => /guided practice in 11/.test(error)));
  const stalePicker = readme + '\nThe Trace picker offers Trace for JavaScript.\n';
  assert.ok(checkReadmeClaims(stalePicker, facts).some(error => /Trace picker/.test(error)));
  const staleList = readme + '\nSupported scalar and array function examples can also run in Elixir.\n';
  assert.ok(checkReadmeClaims(staleList, facts).some(error => /Elixir/.test(error) && /Practice/.test(error)));
});

test('contract docs carry honest status notes and the accepted matrix covers all cards', async () => {
  const docs = {};
  for (const relative of [...REQUIRED_DOCS, 'docs/acceptance-matrix.md']) {
    docs[relative] = await readFile(join(root, relative), 'utf8');
  }
  const facts = capabilityFacts();
  assert.deepEqual(checkDocDisclosures(docs, facts), []);
  const withoutHonesty = { ...docs, 'docs/start-flow.md': '# Start flow\n\nEverything is fully wired in the live app and always works.\n' };
  assert.ok(checkDocDisclosures(withoutHonesty, facts).some(error => /honest status or limitation/.test(error)));
  const matrix = docs['docs/acceptance-matrix.md'];
  assert.deepEqual(checkAcceptanceMatrix(matrix), []);
  assert.equal(REQUIRED_CARDS.length, 13);
  const missingCard = matrix.replace(/\bS01\b/g, 'S99');
  assert.ok(checkAcceptanceMatrix(missingCard).some(error => /missing card S01/.test(error)));
  assert.ok(checkAcceptanceMatrix(matrix.replace('## Not tested', '## Notes')).some(error => /Not tested/.test(error)));
  const tasklist = await readFile(join(root, 'docs/unified-app-tasklist.md'), 'utf8');
  assert.deepEqual(checkStatusTables(tasklist, matrix), []);
  const currentU03 = 'Partial adoption (Learn, Practice, Playground resume, Ruby Trail, Original track, Bug Hunt, Learning Lab, Learning Paths, Book Studio, Problem Trails, and Rustlings lab use the ledger; other pages use old keys)';
  assert.ok(matrix.includes(currentU03), 'acceptance matrix carries the current U03 status');
  const drifted = matrix.replace(currentU03, 'Foundation only');
  assert.ok(checkStatusTables(tasklist, drifted).some(error => /U03 status differs/.test(error)));
});

test('the real claims check passes after the README fix', async () => {
  const report = await runClaimsCheck({ root, write: false });
  assert.equal(report.status, 'passed', report.errors.join('\n'));
  assert.equal(report.browserTested, false);
  assert.equal(report.errors.length, 0);
});

test('offer audit fails when a page offers an unavailable feature', () => {
  assert.deepEqual(auditOffers([
    { surface: 'Practice', source: 'test', feature: 'practice', languages: ['javascript', 'python'] }
  ]), []);
  const errors = auditOffers([
    { surface: 'Practice', source: 'test', feature: 'practice', languages: ['javascript', 'elixir'] }
  ]);
  assert.ok(errors.some(error => /offers practice for elixir/.test(error) && /unavailable/.test(error)));
  assert.ok(auditOffers([
    { surface: 'Learn', source: 'test', feature: 'lessonExamples', languages: ['crystal'] }
  ]).some(error => /crystal/.test(error)));
});

test('source offer checks read the real Practice picker and confirm the language-path guard', async () => {
  const source = await readSourceOffers(root);
  const practice = source.offers.find(offer => offer.surface === 'Practice');
  assert.ok(practice, 'Practice source offer exists');
  assert.equal(practice.feature, 'practice');
  assert.ok(practice.languages.includes('javascript'));
  assert.ok(practice.languages.includes('crystal'));
  assert.ok(Array.isArray(source.warnings));
});

test('the seeded journey passes every contract step and records not-tested work', async () => {
  const seed = await runSeedJourney({ root });
  assert.deepEqual(seed.errors, []);
  assert.deepEqual(seed.steps.map(step => step.stepId), ['start', 'learn', 'practice', 'playground', 'files']);
  for (const step of seed.steps) {
    assert.equal(step.status, 'pass', step.stepId + ': ' + step.errors.join('; '));
    assert.ok(step.checks.length > 0);
    assert.ok(step.checks.every(check => check.ok));
  }
  assert.ok(seed.notTested.length >= 5);
  assert.ok(seed.notTested.some(item => /browser/i.test(item)));
});

test('the gate report separates contract passes, source offer failures, warnings, and browser not-tested', async () => {
  const report = await runJourneyGate({ root });
  assert.equal(report.scope, 'contract-source');
  assert.equal(report.browserTested, false);
  assert.equal(report.browserGate.status, 'not-tested');
  assert.equal(report.tested.length, 5);
  assert.ok(report.tested.every(step => step.status === 'pass'));
  assert.equal(report.status, report.errors.length ? 'failed' : 'passed');
  assert.deepEqual(report.errors, auditOffers(report.offers));
  assert.deepEqual(report.capabilitySummary.features.run, ['elixir']);
  assert.ok(report.mainSurfaces.some(surface => surface.id === 'practice' && !surface.capability.practice.includes('elixir')));
});

test('the gate accepts a browser report and keeps browser failures in the result', async () => {
  const browserReport = {
    browserTested: true,
    status: 'passed',
    base: 'http://127.0.0.1:8765',
    checkedAt: '2026-12-18T20:00:00.000Z',
    directory: '.cache/qa/journey-browser/run',
    summary: { total: 5, passed: 5, failed: 0, ok: true },
    consoleErrors: [],
    failedRequests: [],
    errors: [],
    notTested: ['Layout checks remain with Astra 6.3.'],
    steps: [
      { id: 'start', label: 'Start', status: 'passed', checks: [{ name: 'visible', ok: true }], errors: [], ms: 10, screenshot: '01-start.png' }
    ]
  };
  const report = await runJourneyGate({ root, browserReport });
  assert.equal(report.scope, 'contract-source+browser');
  assert.equal(report.browserTested, true);
  assert.equal(report.browserGate.status, 'passed');
  assert.equal(report.browserGate.steps.length, 1);
  assert.equal(report.browserGate.steps[0].checks, 1);
  assert.deepEqual(report.notTested, ['Layout checks remain with Astra 6.3.']);
  assert.equal(report.status, report.errors.length ? 'failed' : 'passed');

  const failed = await runJourneyGate({
    root,
    browserReport: { ...browserReport, status: 'failed', errors: ['files: restore preview did not open'] }
  });
  assert.equal(failed.status, 'failed');
  assert.equal(failed.browserGate.status, 'failed');
  assert.ok(failed.errors.some(error => /browser: files: restore preview did not open/.test(error)));

  const silentFailure = await runJourneyGate({
    root,
    browserReport: { ...browserReport, status: 'failed', errors: [] }
  });
  assert.equal(silentFailure.status, 'failed');
  assert.ok(silentFailure.errors.some(error => /browser: status failed is not passed/.test(error)));

  const failedStep = await runJourneyGate({
    root,
    browserReport: { ...browserReport, steps: [{ ...browserReport.steps[0], status: 'failed' }] }
  });
  assert.equal(failedStep.status, 'failed');
  assert.ok(failedStep.errors.some(error => /browser: step start is failed/.test(error)));

  const reportedConsoleError = await runJourneyGate({
    root,
    browserReport: { ...browserReport, consoleErrors: ['console.error called'] }
  });
  assert.equal(reportedConsoleError.status, 'failed');
  assert.ok(reportedConsoleError.errors.some(error => /browser: 1 console errors reported/.test(error)));
});

test('memory storage exposes the localStorage surface backup needs', () => {
  const storage = memoryStorage({ a: '1' });
  assert.equal(storage.length, 1);
  assert.equal(storage.key(0), 'a');
  storage.setItem('b', '2');
  assert.equal(storage.getItem('b'), '2');
  storage.removeItem('a');
  assert.equal(storage.getItem('a'), null);
  assert.equal(storage.length, 1);
});
