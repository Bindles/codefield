import test from 'node:test';
import assert from 'node:assert/strict';
import {practiceVerdictState, scorePracticeRun} from '../app/practice-score.js';

test('all published tests passing is the only pass', () => {
  const score = scorePracticeRun({
    results: [{passed: true}, {passed: true}, {passed: true}],
    total: 3,
    sourceRevision: 'rev-a',
    currentRevision: 'rev-a'
  });
  assert.equal(score.status, 'pass');
  assert.equal(score.passed, 3);
  assert.equal(score.denominator, 3);
  assert.equal(score.percent, 100);
  assert.equal(score.nextAction, 'All tests passed.');
  assert.equal(score.sourceBound, true);
});

test('partial results use the published total as the denominator', () => {
  const score = scorePracticeRun({
    results: [{passed: true}, {passed: false}],
    total: 4
  });
  assert.equal(score.status, 'partial');
  assert.equal(score.passed, 1);
  assert.equal(score.failed, 1);
  assert.equal(score.denominator, 4);
  assert.equal(score.total, 4);
  assert.equal(score.percent, 25);
  assert.equal(score.nextAction, 'Fix the failing tests and run again.');
});

test('an exception is counted as an error and cannot pass', () => {
  const score = scorePracticeRun({
    results: [{passed: true}, {passed: false, error: 'TypeError: boom'}],
    total: 2
  });
  assert.equal(score.status, 'partial');
  assert.equal(score.passed, 1);
  assert.equal(score.errors, 1);
  assert.equal(score.failed, 0);
  assert.equal(score.denominator, 2);
  assert.equal(score.nextAction, 'Fix the runtime error and run again.');

  const onlyError = scorePracticeRun({results: [{error: 'boom'}], total: 1});
  assert.equal(onlyError.status, 'fail');
  assert.equal(onlyError.errors, 1);
  assert.equal(onlyError.nextAction, 'Fix the runtime error and run again.');
});

test('skipped tests stay in the denominator and block a pass', () => {
  const score = scorePracticeRun({
    results: [{passed: true}, {passed: false, skipped: true}],
    total: 2
  });
  assert.equal(score.status, 'partial');
  assert.equal(score.passed, 1);
  assert.equal(score.skipped, 1);
  assert.equal(score.denominator, 2);
  assert.equal(score.percent, 50);
  assert.equal(score.nextAction, 'Run the skipped tests and try again.');

  const allSkipped = scorePracticeRun({results: [{skipped: true}, {skipped: true}], total: 2});
  assert.equal(allSkipped.status, 'fail');
  assert.equal(allSkipped.skipped, 2);
  assert.equal(allSkipped.nextAction, 'Run the skipped tests and try again.');
});

test('a stale source revision blocks a pass and asks for a fresh run', () => {
  const stale = scorePracticeRun({
    results: [{passed: true}],
    total: 1,
    stale: true
  });
  assert.equal(stale.status, 'stale');
  assert.equal(stale.stale, true);
  assert.equal(stale.sourceBound, false);
  assert.equal(stale.nextAction, 'Run again on the current code.');

  const mismatch = scorePracticeRun({
    results: [{passed: true}],
    total: 1,
    sourceRevision: 'rev-a',
    currentRevision: 'rev-b'
  });
  assert.equal(mismatch.status, 'stale');
  assert.equal(mismatch.sourceBound, false);
  assert.equal(mismatch.nextAction, 'Run again on the current code.');
});

test('render verdict treats skipped tests as review, not self-check', () => {
  const skipped = [{passed: null, skipped: true}];
  const score = scorePracticeRun({results: skipped, total: 1});
  assert.equal(score.status, 'fail');
  assert.equal(practiceVerdictState(score, skipped), 'fail');
  assert.equal(practiceVerdictState(scorePracticeRun({results: [{passed: true}], total: 1}), [{passed: true}]), 'pass');
  assert.equal(practiceVerdictState(scorePracticeRun({results: [{passed: null}], total: 1}), [{passed: null}]), 'self');
  assert.equal(practiceVerdictState(score, skipped, {loadError: true}), 'error');
});

test('empty runs and all-failing runs have clear next actions', () => {
  const empty = scorePracticeRun({results: [], total: 0});
  assert.equal(empty.status, 'empty');
  assert.equal(empty.denominator, 0);
  assert.equal(empty.percent, 0);
  assert.equal(empty.nextAction, 'Add a test case and run again.');

  const fail = scorePracticeRun({results: [{passed: false}, {passed: false}], total: 2});
  assert.equal(fail.status, 'fail');
  assert.equal(fail.failed, 2);
  assert.equal(fail.percent, 0);
  assert.equal(fail.nextAction, 'Fix the failing tests and run again.');
});
