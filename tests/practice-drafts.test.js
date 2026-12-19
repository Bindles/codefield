import test from 'node:test';
import assert from 'node:assert/strict';
import {draftCode, draftKey, readDraft, writeDraft} from '../app/practice-drafts.js';

test('draftKey matches the existing keys for JavaScript and adds language and variant', () => {
  assert.equal(draftKey({slug: 'two-sum', language: 'javascript', variant: false}), 'two-sum');
  assert.equal(draftKey({slug: 'two-sum', language: 'python', variant: false}), 'two-sum:python');
  assert.equal(draftKey({slug: 'two-sum', language: 'javascript', variant: true}), 'two-sum:harder');
  assert.equal(draftKey({slug: 'two-sum', language: 'ruby', variant: true}), 'two-sum:ruby:harder');
  assert.equal(draftKey({slug: '', language: 'python'}), '');
});

test('legacy string drafts migrate on read without data loss', () => {
  const store = {drafts: {'two-sum:python': 'def solve():\n    return 1'}};
  const draft = readDraft(store, 'two-sum:python');
  assert.equal(draft.code, 'def solve():\n    return 1');
  assert.deepEqual(draft.cursor, {start: 0, end: 0});
  assert.equal(draft.lastRun, null);
  assert.equal(readDraft(store, 'missing'), null);
});

test('structured drafts are read and cursors are clamped to the code length', () => {
  const store = {
    drafts: {k: {code: 'abcd', cursor: {start: 99, end: -4}, lastRun: {ok: true, results: [{passed: true}]}}}
  };
  const draft = readDraft(store, 'k');
  assert.equal(draft.code, 'abcd');
  assert.deepEqual(draft.cursor, {start: 0, end: 4});
  assert.equal(draft.lastRun.ok, true);
  assert.equal(draft.lastRun.results.length, 1);
});

test('writeDraft keeps string drafts compatible and preserves cursor and last run', () => {
  const store = {drafts: {}, draftMeta: {}, attempts: {}};
  const saved = writeDraft(store, 'two-sum:ruby:harder', {
    code: 'puts 1',
    cursor: {start: 3, end: 6},
    lastRun: {
      at: '2026-12-17T10:00:00.000Z',
      revision: 'rev-1',
      ok: true,
      passed: 1,
      total: 1,
      status: 'pass',
      report: {ok: true, loadError: '', language: 'ruby', stderr: 'x'.repeat(4000)},
      results: [{passed: true, input: '[[1, 2]]', expected: [1, 2], actual: [1, 2], logs: ['line'.repeat(500)]}]
    }
  });
  assert.equal(saved.code, 'puts 1');
  assert.equal(store.drafts['two-sum:ruby:harder'], 'puts 1', 'other surfaces still see a string');
  assert.deepEqual(store.draftMeta['two-sum:ruby:harder'].cursor, {start: 3, end: 6});
  const draft = readDraft(store, 'two-sum:ruby:harder');
  assert.deepEqual(draft.cursor, {start: 3, end: 6});
  assert.equal(draft.lastRun.revision, 'rev-1');
  assert.equal(draft.lastRun.status, 'pass');
  assert.equal(draft.lastRun.results[0].passed, true);
  assert.ok(draft.lastRun.report.stderr.length <= 1501);
  assert.ok(draft.lastRun.results[0].logs[0].length <= 500);

  writeDraft(store, 'two-sum:ruby:harder', {code: 'x'});
  const merged = readDraft(store, 'two-sum:ruby:harder');
  assert.deepEqual(merged.cursor, {start: 1, end: 1}, 'an omitted cursor keeps the cloned position');
  assert.equal(merged.lastRun.revision, 'rev-1', 'code-only writes keep the previous last run');
});

test('language and variant keys hold independent drafts', () => {
  const store = {drafts: {}, draftMeta: {}};
  writeDraft(store, draftKey({slug: 'two-sum', language: 'javascript'}), {code: 'js', cursor: {start: 1, end: 1}});
  writeDraft(store, draftKey({slug: 'two-sum', language: 'python'}), {code: 'py', cursor: {start: 2, end: 2}});
  writeDraft(store, draftKey({slug: 'two-sum', language: 'javascript', variant: true}), {code: 'hard', cursor: {start: 4, end: 4}});
  assert.equal(draftCode(store, 'two-sum'), 'js');
  assert.equal(draftCode(store, 'two-sum:python'), 'py');
  assert.equal(draftCode(store, 'two-sum:harder'), 'hard');
  assert.deepEqual(readDraft(store, 'two-sum').cursor, {start: 1, end: 1});
  assert.deepEqual(readDraft(store, 'two-sum:python').cursor, {start: 2, end: 2});
  assert.deepEqual(readDraft(store, 'two-sum:harder').cursor, {start: 4, end: 4});
});
