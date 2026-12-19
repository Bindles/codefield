import {test} from 'node:test';
import assert from 'node:assert/strict';
import {localProblemSearch, shouldRenderLocalSearch} from '../app/practice-search.js';

const catalog = [
  {slug: 'two-sum', title: 'Two Sum', number: 1, difficulty: 'Easy', acceptance: 55, tags: [{name: 'Array', slug: 'array'}]},
  {slug: 'add-two-numbers', title: 'Add Two Numbers', number: 2, difficulty: 'Medium', acceptance: 46, tags: [{name: 'Linked List', slug: 'linked-list'}]},
  {slug: 'median-of-two-sorted-arrays', title: 'Median of Two Sorted Arrays', number: 4, difficulty: 'Hard', acceptance: 43, tags: [{name: 'Array', slug: 'array'}]}
];
const authored = [
  {slug: 'my-two-sum', title: 'My Two Sum', difficulty: 'Easy', tags: [{name: 'Array', slug: 'array'}], source: 'authored'}
];

test('local-first search runs only for a non-append query', () => {
  assert.equal(shouldRenderLocalSearch('two'), true);
  assert.equal(shouldRenderLocalSearch('  two  '), true);
  assert.equal(shouldRenderLocalSearch(''), false);
  assert.equal(shouldRenderLocalSearch('   '), false);
  assert.equal(shouldRenderLocalSearch('two', true), false);
});

test('local search filters the snapshot by query and keeps match order', () => {
  const result = localProblemSearch({catalog, query: 'two'});
  assert.equal(result.source, 'snapshot');
  assert.equal(result.total, 3);
  assert.deepEqual(result.questions.map(item => item.slug), ['two-sum', 'add-two-numbers', 'median-of-two-sorted-arrays']);
});

test('local search applies difficulty and tag filters', () => {
  const result = localProblemSearch({catalog, query: 'two', difficulty: 'Hard', tag: 'array'});
  assert.equal(result.total, 1);
  assert.equal(result.questions[0].slug, 'median-of-two-sorted-arrays');
});

test('local search respects catalog, mine and all scopes', () => {
  assert.deepEqual(localProblemSearch({catalog, authored, scope: 'catalog', query: 'two'}).questions.map(item => item.slug), ['two-sum', 'add-two-numbers', 'median-of-two-sorted-arrays']);
  const mine = localProblemSearch({catalog, authored, scope: 'mine', query: 'two'});
  assert.equal(mine.source, 'authored');
  assert.deepEqual(mine.questions.map(item => item.slug), ['my-two-sum']);
  assert.deepEqual(localProblemSearch({catalog, authored, query: 'my'}).questions.map(item => item.slug), ['my-two-sum']);
});

test('local search handles an empty catalog', () => {
  const result = localProblemSearch({query: 'two'});
  assert.equal(result.total, 0);
  assert.deepEqual(result.questions, []);
});
