import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  RUN_LIMITS,
  outputLimitMessage,
  timeoutMessage,
  practiceTimeoutMessage,
  stoppedNote,
  stoppedStatus,
  stoppedAnnouncement,
  practiceStoppedBanner
} from '../app/resource-bound.js';

test('RUN04 limits are fixed and shared', () => {
  assert.deepEqual({ ...RUN_LIMITS }, {
    outputChars: 200_000,
    runMs: 10_000,
    startMs: 60_000,
    practiceRunMs: 8_000,
    compileMs: 45_000
  });
  assert.equal(Object.isFrozen(RUN_LIMITS), true);
});

test('output limit messages use the readable character count', () => {
  assert.equal(outputLimitMessage(), 'Output limit reached (200,000 characters). Run stopped.');
  assert.equal(outputLimitMessage(1234), 'Output limit reached (1,234 characters). Run stopped.');
  assert.equal(outputLimitMessage(0), 'Output limit reached (200,000 characters). Run stopped.');
  assert.match(outputLimitMessage(-5), /200,000/);
});

test('timeout messages report whole seconds and fall back when invalid', () => {
  assert.equal(timeoutMessage(), 'Execution timed out after 10 seconds.');
  assert.equal(timeoutMessage(4_500), 'Execution timed out after 4.5 seconds.');
  assert.equal(timeoutMessage(0), 'Execution timed out after 10 seconds.');
  assert.equal(practiceTimeoutMessage(), 'Stopped after 8 seconds. Check for an infinite loop.');
  assert.equal(practiceTimeoutMessage(2500), 'Stopped after 2.5 seconds. Check for an infinite loop.');
  assert.equal(practiceTimeoutMessage(NaN), 'Stopped after 8 seconds. Check for an infinite loop.');
});

test('stopped copy keeps previous results and names the stopped state', () => {
  assert.equal(stoppedStatus(), 'STOPPED');
  assert.equal(stoppedAnnouncement(), 'Run stopped.');
  assert.match(stoppedNote(), /Run stopped/);
  assert.equal(practiceStoppedBanner({ hasOutput: true }), 'STOPPED · PREVIOUS RESULT KEPT');
  assert.equal(practiceStoppedBanner({ hasOutput: false }), '');
  assert.equal(practiceStoppedBanner(), '');
});

