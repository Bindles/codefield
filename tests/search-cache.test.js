import test from 'node:test';
import assert from 'node:assert/strict';
import {filterCatalog} from '../app/catalog.js';
import {createBoundedCache} from '../app/search-cache.js';
import {compareText, foldSearch, normalizeQuery} from '../app/search-text.js';
import {instanceMembers, memberMethods, sortMethodNames} from '../app/shared-completion.js';

const sample = () => [
  {id:'1',number:1,title:'Two Sum',slug:'two-sum',difficulty:'Easy',tags:[{name:'Array',slug:'array'},{name:'Hash Table',slug:'hash-table'}]},
  {id:'3',number:3,title:'Longest Substring Without Repeating Characters',slug:'longest-substring-without-repeating-characters',difficulty:'Medium',tags:[{name:'Hash Table',slug:'hash-table'},{name:'Sliding Window',slug:'sliding-window'}]},
  {id:'4',number:4,title:'Median of Two Sorted Arrays',slug:'median-of-two-sorted-arrays',difficulty:'Hard',tags:[{name:'Array',slug:'array'},{name:'Binary Search',slug:'binary-search'}]}
];

test('catalog filters keep results correct across cached and edited items', () => {
  const questions = sample();
  const first = filterCatalog(questions, {query:'two sum'});
  assert.deepEqual(first.questions.map(item => item.slug), ['two-sum']);
  first.questions.push({slug:'not-real'});
  const second = filterCatalog(questions, {query:'two sum'});
  assert.deepEqual(second.questions.map(item => item.slug), ['two-sum']);

  questions[0].title = 'Three Sum';
  questions[0].tags.push({name:'Dynamic Programming',slug:'dynamic-programming'});
  assert.deepEqual(filterCatalog(questions, {query:'three'}).questions.map(item => item.slug), ['two-sum']);
  assert.deepEqual(filterCatalog(questions, {query:'dynamic programming'}).questions.map(item => item.slug), ['two-sum']);
  assert.deepEqual(filterCatalog(questions, {difficulty:'easy'}).questions.map(item => item.slug), ['two-sum']);
  assert.deepEqual(filterCatalog(questions, {tag:'hash-table'}).questions.map(item => item.slug), ['two-sum', 'longest-substring-without-repeating-characters']);
});

test('catalog pagination and query normalization stay stable', () => {
  const questions = sample();
  assert.equal(normalizeQuery('  Binary   Search  '), 'binary-search');
  assert.equal(foldSearch('Hash Table'), 'hash-table');
  const page = filterCatalog(questions, {skip:1, limit:1});
  assert.equal(page.total, 3);
  assert.deepEqual(page.questions.map(item => item.slug), ['longest-substring-without-repeating-characters']);
  assert.deepEqual(filterCatalog(questions, {query:'1', tag:'array', difficulty:'Easy'}).questions.map(item => item.slug), ['two-sum']);
});

test('bounded cache evicts the oldest entries and keeps recent ones', () => {
  const cache = createBoundedCache(2);
  cache.set('a', 1);
  cache.set('b', 2);
  assert.equal(cache.get('a'), 1);
  cache.set('c', 3);
  assert.equal(cache.size, 2);
  assert.equal(cache.get('a'), 1);
  assert.equal(cache.get('b'), undefined);
  assert.equal(cache.get('c'), 3);
  cache.clear();
  assert.equal(cache.size, 0);
});

test('shared collation matches locale ordering and member caches keep contracts', () => {
  const words = ['chomp', 'chars', 'chop', 'capitalize!', 'capitalize'];
  assert.deepEqual(sortMethodNames(words), ['capitalize', 'capitalize!', 'chars', 'chomp', 'chop']);
  for (let index = 1; index < words.length; index += 1) {
    assert.equal(Math.sign(compareText(words[index - 1], words[index])), Math.sign(words[index - 1].localeCompare(words[index])));
  }
  assert.ok(memberMethods('ruby', 'String').includes('chars'));
  assert.ok(instanceMembers('ruby', 'String').includes('chars'));
  assert.equal(instanceMembers('rust', 'usize').includes('abs'), false);
  assert.equal(compareText('alpha', 'beta') < 0, true);
});
