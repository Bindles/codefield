import test from 'node:test';
import assert from 'node:assert/strict';
import {describeMismatch, successExplanation} from '../app/practice-feedback.js';
import {scorePracticeRun} from '../app/practice-score.js';

test('equal values report no mismatch', () => {
  const result = describeMismatch([1, {a: [2, 3]}], [1, {a: [2, 3]}]);
  assert.equal(result.equal, true);
  assert.equal(result.index, null);
  assert.equal(result.message, '');
});

test('nested arrays report the differing path, index and both values', () => {
  const result = describeMismatch([[1, 2], [3, 4]], [[1, 2], [3, 9]]);
  assert.equal(result.equal, false);
  assert.equal(result.index, 1);
  assert.equal(result.path, '[1][1]');
  assert.equal(result.expectedText, '[[1,2],[3,4]]');
  assert.equal(result.actualText, '[[1,2],[3,9]]');
  assert.match(result.message, /index 1/);
  assert.match(result.message, /\[1\]\[1\]/);
  assert.match(result.message, /expected 4/);
  assert.match(result.message, /received 9/);
});

test('array length differences report the first missing index', () => {
  const result = describeMismatch([1, 2, 3], [1, 2]);
  assert.equal(result.equal, false);
  assert.equal(result.path, 'value');
  assert.equal(result.index, 2);
  assert.match(result.message, /expected 2 items, received 3 items|expected 3 items, received 2 items/i);
  assert.match(result.message, /Length mismatch/);
});

test('long strings show the character index and a short excerpt around the difference', () => {
  const prefix = 'a'.repeat(200);
  const result = describeMismatch(`${prefix}x-tail`, `${prefix}y-tail`);
  assert.equal(result.equal, false);
  assert.equal(result.index, 200);
  assert.match(result.message, /character 201 \(index 200\)/);
  assert.match(result.message, /…/);
  assert.match(result.message, /expected "…/);
  assert.match(result.message, /received "…/);
  assert.ok(result.expectedText.length < 80);
  assert.ok(result.actualText.length < 80);
  assert.equal(result.message.includes('a'.repeat(60)), false);
});

test('null and the string null are different values', () => {
  const result = describeMismatch(null, 'null');
  assert.equal(result.equal, false);
  assert.equal(result.expectedText, 'null');
  assert.equal(result.actualText, '"null"');
  assert.match(result.message, /Expected null, received string/);
  assert.match(result.message, /expected null, received "null"/);

  const reverse = describeMismatch('null', null);
  assert.equal(reverse.equal, false);
  assert.match(reverse.message, /Expected string, received null/);
});

test('objects report missing keys at their path', () => {
  const result = describeMismatch({a: 1, b: 2}, {a: 1});
  assert.equal(result.equal, false);
  assert.equal(result.path, 'b');
  assert.match(result.message, /First difference at b/);
  assert.match(result.message, /missing from actual/);
});

test('large unequal arrays do not report equal after 5,000 inspected parts', () => {
  const expected = Array.from({length: 6000}, (_, index) => index);
  const actual = [...expected];
  actual[5999] = -1;
  const result = describeMismatch(expected, actual);
  assert.equal(result.equal, false);
  assert.equal(result.index, 5999);
  assert.match(result.message, /5999/);
  assert.match(result.message, /expected 5999, received -1/);
  assert.equal(describeMismatch(expected, [...expected]).equal, true);
});

test('objects with no enumerable keys compare their internal value', () => {
  const result = describeMismatch(new Date(0), new Date(1));
  assert.equal(result.equal, false);
  assert.match(result.message, /1970-01-01T00:00:00\.000Z/);
  assert.match(result.message, /1970-01-01T00:00:00\.001Z/);
  assert.equal(describeMismatch(new Date(5), new Date(5)).equal, true);
  assert.equal(describeMismatch(new Map([['a', 1]]), new Map([['a', 2]])).equal, false);
});

test('successExplanation separates example pass from external acceptance', () => {
  const examplesPass = scorePracticeRun({results: [{passed: true}, {passed: true}], total: 2});
  const waiting = successExplanation({
    score: examplesPass,
    tests: [{passed: true}, {passed: true}],
    external: null,
    problem: {slug: 'two-sum', title: 'Two Sum', url: 'https://leetcode.com/problems/two-sum/'}
  });
  assert.equal(waiting.examplePass, true);
  assert.equal(waiting.externalAcceptance, false);
  assert.match(waiting.remaining, /External acceptance is still open/);
  assert.equal(waiting.link, 'https://leetcode.com/problems/two-sum/');
  assert.equal(waiting.linkLabel, 'Open on LeetCode');

  const accepted = successExplanation({
    score: examplesPass,
    tests: [{passed: true}, {passed: true}],
    external: {accepted: true, source: 'leetcode'},
    problem: {slug: 'two-sum', title: 'Two Sum', url: 'https://leetcode.com/problems/two-sum/'}
  });
  assert.equal(accepted.externalAcceptance, true);
  assert.match(accepted.remaining, /external acceptance is recorded/);
  assert.equal(accepted.externalSource, 'leetcode');

  const fakeAcceptance = successExplanation({
    score: examplesPass,
    tests: [{passed: true}, {passed: true}],
    external: {accepted: true},
    problem: {slug: 'two-sum'}
  });
  assert.equal(fakeAcceptance.externalAcceptance, false, 'acceptance needs a real source');
});

test('successExplanation explains failure, skipped tests and harder variants', () => {
  const partial = scorePracticeRun({results: [{passed: true}, {passed: false}], total: 2});
  const failed = successExplanation({
    score: partial,
    tests: [{passed: true}, {passed: false}],
    problem: {slug: 'two-sum'}
  });
  assert.equal(failed.examplePass, false);
  assert.equal(failed.failed, 1);
  assert.match(failed.remaining, /1 example still fail/);
  assert.equal(failed.link, 'https://leetcode.com/problems/two-sum/');

  const skipped = scorePracticeRun({results: [{passed: null, skipped: true}], total: 1});
  const unrun = successExplanation({score: skipped, tests: [{skipped: true}], problem: {slug: 'two-sum'}});
  assert.equal(unrun.examplePass, false);
  assert.match(unrun.remaining, /did not run yet/);

  const variantPass = successExplanation({
    score: scorePracticeRun({results: [{passed: true}], total: 1}),
    tests: [{passed: true}],
    problem: {slug: 'two-sum', url: 'https://leetcode.com/problems/two-sum/'},
    variant: true
  });
  assert.equal(variantPass.examplePass, true);
  assert.equal(variantPass.externalAcceptance, false);
  assert.equal(variantPass.link, './problems-v2.html?p=two-sum&mode=problem');
  assert.equal(variantPass.linkLabel, 'Open the original challenge');
  assert.match(variantPass.remaining, /original challenge/);

  const local = successExplanation({
    score: scorePracticeRun({results: [{passed: true}], total: 1}),
    tests: [{passed: true}],
    problem: {slug: 'cf-local', source: 'authored', userAuthored: true}
  });
  assert.equal(local.link, '');
  assert.match(local.remaining, /no external acceptance check/);
});
