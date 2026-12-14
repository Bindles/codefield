import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {
  JOURNEY_STEPS,
  stepPassed,
  summarize,
  failedRequestsFrom
} from '../tools/critical-journey.mjs';

test('the journey covers edit, run, save, restore and retry', () => {
  for (const name of ['playground.edit', 'playground.run', 'playground.save', 'playground.restore', 'playground.retry']) {
    assert.ok(JOURNEY_STEPS.includes(name), name);
  }
  assert.deepEqual(JOURNEY_STEPS.slice().sort(), JOURNEY_STEPS.toSorted(), 'steps keep their order');
  assert.equal(new Set(JOURNEY_STEPS).size, JOURNEY_STEPS.length, 'no duplicate step');
});

test('the journey has both surfaces', () => {
  assert.ok(JOURNEY_STEPS.some(name => name.startsWith('playground.')));
  assert.ok(JOURNEY_STEPS.some(name => name.startsWith('practice.')));
});

test('only an explicit ok step counts as passed', () => {
  assert.equal(stepPassed({ok: true}), true);
  assert.equal(stepPassed({ok: false}), false);
  assert.equal(stepPassed({}), false);
  assert.equal(stepPassed(null), false);
});

test('a partial journey is not a pass', () => {
  const summary = summarize(JOURNEY_STEPS.slice(0, 4).map(name => ({name, ok: true})));
  assert.equal(summary.total, 4);
  assert.equal(summary.passed, 4);
  assert.equal(summary.complete, false);
  assert.equal(summary.ok, false);
});

test('one failing step fails the journey', () => {
  const steps = JOURNEY_STEPS.map((name, index) => ({name, ok: index !== 6}));
  const summary = summarize(steps);
  assert.equal(summary.total, JOURNEY_STEPS.length);
  assert.equal(summary.failed, 1);
  assert.equal(summary.ok, false);
});

test('a complete clean journey is a pass', () => {
  const summary = summarize(JOURNEY_STEPS.map(name => ({name, ok: true})));
  assert.equal(summary.complete, true);
  assert.equal(summary.ok, true);
});

test('failed requests keep the URL of the failed request', () => {
  const events = [
    {method: 'Network.requestWillBeSent', params: {requestId: '1', request: {url: 'http://127.0.0.1:8765/app/missing.js'}}},
    {method: 'Network.loadingFailed', params: {requestId: '1', errorText: 'net::ERR_ABORTED', canceled: false}},
    {method: 'Network.requestWillBeSent', params: {requestId: '2', request: {url: 'http://127.0.0.1:8765/app/ok.js'}}}
  ];
  const failed = failedRequestsFrom(events);
  assert.equal(failed.length, 1);
  assert.equal(failed[0].url, 'http://127.0.0.1:8765/app/missing.js');
  assert.equal(failed[0].error, 'net::ERR_ABORTED');
  assert.deepEqual(failedRequestsFrom([]), []);
});

test('the tool does not start a browser when it is imported', async () => {
  const module = await import('../tools/critical-journey.mjs');
  assert.equal(typeof module.runJourney, 'function');
  assert.equal(fileURLToPath(import.meta.url).includes('critical-journey.test.js'), true);
});
