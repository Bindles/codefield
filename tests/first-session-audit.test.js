import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FLOW_STEPS,
  LESSON_CODE,
  PRACTICE_SOLUTION,
  failedRequests,
  helpAnswerAddressesError,
  isProviderCompletionUrl,
  providerCompletionPatterns,
  providerHosts,
  summariseRuns
} from '../tools/first-session-audit.mjs';

test('providerHosts returns unique hostnames from the free routes', () => {
  const hosts = providerHosts([
    {baseUrl: 'https://ai-gateway.kilo.ai/api/v1'},
    {baseUrl: 'https://ai-gateway.kilo.ai/api/v1'},
    {baseUrl: 'https://aihorde.net/api/v2'},
    {baseUrl: 'not a url'}
  ]);
  assert.deepEqual(hosts, ['ai-gateway.kilo.ai', 'aihorde.net']);
});

test('provider completion blocks target chat endpoints, not the model catalog', () => {
  const patterns = providerCompletionPatterns([
    {baseUrl: 'https://ai-gateway.kilo.ai/api/v1'},
    {baseUrl: 'https://ai-gateway.kilo.ai/api/v1'},
    {baseUrl: 'https://aihorde.net/api/v2'}
  ]);
  assert.deepEqual(patterns, [
    '*ai-gateway.kilo.ai/api/v1/chat/completions*',
    '*aihorde.net/api/v2/generate/text/*'
  ]);
  assert.equal(patterns.some(pattern => pattern.includes('/models')), false);
  assert.equal(isProviderCompletionUrl('https://ai-gateway.kilo.ai/api/v1/chat/completions'), true);
  assert.equal(isProviderCompletionUrl('https://aihorde.net/api/v2/generate/text/async'), true);
  assert.equal(isProviderCompletionUrl('https://ai-gateway.kilo.ai/api/v1/models'), false);
  assert.equal(isProviderCompletionUrl('http://127.0.0.1:8766/app/app.js'), false);
});

test('failedRequests maps loadingFailed to its request URL and marks provider failures', () => {
  const events = [
    {method: 'Network.requestWillBeSent', params: {requestId: 'one', request: {url: 'https://ai-gateway.kilo.ai/api/v1/chat/completions'}}},
    {method: 'Network.loadingFailed', params: {requestId: 'one', errorText: '', blockedReason: 'inspector', type: 'Fetch'}},
    {method: 'Network.requestWillBeSent', params: {requestId: 'two', request: {url: 'http://127.0.0.1:8766/app/app.js'}}},
    {method: 'Network.loadingFailed', params: {requestId: 'two', errorText: 'net::ERR_FAILED', type: 'Script'}}
  ];
  const rows = failedRequests(events, providerHosts());
  assert.equal(rows.length, 2);
  assert.equal(rows[0].url, 'https://ai-gateway.kilo.ai/api/v1/chat/completions');
  assert.equal(rows[0].host, 'ai-gateway.kilo.ai');
  assert.equal(rows[0].eventIndex, 1);
  assert.equal(rows[0].blocked, 'inspector');
  assert.equal(rows[0].expected, true);
  assert.equal(rows[1].url, 'http://127.0.0.1:8766/app/app.js');
  assert.equal(rows[1].index, undefined);
  assert.equal(rows[1].error, 'net::ERR_FAILED');
  assert.equal(rows[1].expected, false);
});

test('failedRequests ignores other network events', () => {
  const rows = failedRequests([
    {method: 'Network.requestWillBeSent', params: {requestId: 'ok', request: {url: 'https://aihorde.net/api/v2/models'}}},
    {method: 'Network.responseReceived', params: {requestId: 'ok', response: {status: 200}}}
  ], ['aihorde.net']);
  assert.deepEqual(rows, []);
});

test('helpAnswerAddressesError accepts an answer that names the syntax problem', () => {
  assert.equal(helpAnswerAddressesError('The SyntaxError means the console.log call has no closing parenthesis.'), true);
  assert.equal(helpAnswerAddressesError('Add a `)` at the end of the console.log call.'), true);
  assert.equal(helpAnswerAddressesError('Close the console.log call with `);`.'), true);
  assert.equal(helpAnswerAddressesError('Missing ) after the string.'), true);
});

test('helpAnswerAddressesError rejects unrelated offline text', () => {
  assert.equal(helpAnswerAddressesError('No local concept note for that yet. Closest practice here: Count non-empty lines.'), false);
  assert.equal(helpAnswerAddressesError('Edge cases to try: empty or smallest valid input.'), false);
  assert.equal(helpAnswerAddressesError(''), false);
});

test('the flow has its own code fixtures and ordered steps', () => {
  assert.ok(LESSON_CODE.broken.includes('console.log'));
  assert.ok(LESSON_CODE.fixed.includes('Lesson 1'));
  assert.ok(PRACTICE_SOLUTION.includes('seen'));
  assert.deepEqual([...FLOW_STEPS], [
    'open-learn',
    'show-code',
    'fail-run',
    'ask-help',
    'retry-pass',
    'open-practice',
    'practice-run',
    'resume-reload',
    'resume-continue'
  ]);
});

test('summariseRuns combines clicks, blockers and failures across widths', () => {
  const baseRun = width => ({
    width,
    ok: true,
    steps: FLOW_STEPS.map(id => ({id, ok: true})),
    clicks: {total: width === 390 ? 11 : 9},
    findings: [
      {id: 'help-answer-off-topic', severity: 'blocker', title: 'Offline help does not explain the first error'},
      {id: 'practice-buried-in-more', severity: width === 390 ? 'friction' : 'none', title: 'Phone navigation buries Practice in the More menu'}
    ],
    observations: [{id: 'playground-continue-timing', step: 'resume-continue', title: 'Playground Continue timing', waitMs: width === 390 ? 3844 : 3906, detail: `Continue timing at ${width}px`}],
    consoleErrors: [],
    unexpectedFailedRequests: [],
    providerFailures: [{expected: true}]
  });
  const summary = summariseRuns([baseRun(390), baseRun(1440)]);
  assert.equal(summary.ok, true);
  assert.deepEqual(summary.clicksByWidth, {'390': 11, '1440': 9});
  assert.deepEqual(summary.stepsByWidth, {'390': '9/9', '1440': '9/9'});
  assert.equal(summary.blockerCount, 1);
  assert.deepEqual(summary.blockers[0].viewports, [390, 1440]);
  assert.equal(summary.blockers[0].occurrences.length, 2);
  assert.equal(summary.blockers[0].occurrences[1].width, 1440);
  assert.equal(summary.frictionCount, 1);
  assert.deepEqual(summary.friction[0].viewports, [390]);
  assert.equal(summary.observationCount, 1);
  assert.equal(summary.observations[0].id, 'playground-continue-timing');
  assert.deepEqual(summary.observations[0].occurrences.map(item => item.waitMs), [3844, 3906]);
  assert.equal(summary.expectedProviderFailures, 2);
});
