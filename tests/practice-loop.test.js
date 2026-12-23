import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runCheck } from '../tools/practice-loop-check.mjs';
import {
  PRACTICE_SHORTCUTS,
  PRACTICE_STAGES,
  creditPracticeSolve,
  creditTrailRound,
  filterPracticeProblems,
  judgePracticeOutcome,
  keyboardCommand,
  nextStage,
  nextUnsolvedSlug,
  roundTripPracticeDraft
} from '../app/practice-loop.js';
import {readLearnerState, completionSummary, surfaceProgress} from '../app/learner-state.js';
import {LEARNER_STATE_KEY} from '../app/learner-state.js';
import {draftKey, readDraft} from '../app/practice-drafts.js';

function memoryStorage() {
  const values = new Map();
  return {
    getItem: key => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: key => values.delete(key)
  };
}

const catalog = [
  {slug: 'two-sum', number: 1, title: 'Two Sum', difficulty: 'Easy', tags: [{slug: 'array', name: 'Array'}], languages: ['javascript', 'python']},
  {slug: 'contains-duplicate', number: 217, title: 'Contains Duplicate', difficulty: 'Easy', tags: [{slug: 'array', name: 'Array'}, {slug: 'hash-table', name: 'Hash Table'}], languages: ['javascript']},
  {slug: 'median-of-two-sorted-arrays', number: 4, title: 'Median of Two Sorted Arrays', difficulty: 'Hard', tags: [{slug: 'binary-search', name: 'Binary Search'}], languages: ['python']}
];

test('the loop uses one seven-stage order with explicit fix and retry steps', () => {
  assert.deepEqual(PRACTICE_STAGES, ['find', 'read', 'code', 'run', 'judge', 'fix', 'next']);
  assert.equal(nextStage('find', 'open'), 'read');
  assert.equal(nextStage('read', 'read'), 'code');
  assert.equal(nextStage('code', 'run'), 'run');
  assert.equal(nextStage('run', 'judge'), 'judge');
  assert.equal(nextStage('judge', 'fail'), 'fix');
  assert.equal(nextStage('fix', 'retry'), 'run');
  assert.equal(nextStage('judge', 'pass'), 'next');
  assert.equal(nextStage('next', 'next'), 'find');
  assert.equal(nextStage('unknown', 'unknown'), 'find');
  assert.equal(nextStage('fix', 'unknown'), 'fix');
});

test('the finder filters by query, difficulty, language, track, and status', () => {
  const trackStops = {foundations: ['two-sum', 'median-of-two-sorted-arrays']};
  const attempts = {
    'two-sum': {passed: true, runs: 2},
    'contains-duplicate': {passed: false, runs: 1}
  };
  const drafts = {'median-of-two-sorted-arrays:python': 'x'};
  assert.deepEqual(
    filterPracticeProblems({items: catalog, difficulty: 'Easy', language: 'javascript', attempts, drafts}).items.map(item => item.slug),
    ['two-sum', 'contains-duplicate']
  );
  assert.deepEqual(
    filterPracticeProblems({items: catalog, language: 'python', attempts, drafts}).items.map(item => item.slug),
    ['two-sum', 'median-of-two-sorted-arrays']
  );
  assert.deepEqual(
    filterPracticeProblems({items: [...catalog, {slug: 'local-only', title: 'Local Only', difficulty: 'Easy'}], language: 'ruby', attempts, drafts}).items.map(item => item.slug),
    ['local-only'],
    'items without language metadata are not hidden'
  );
  assert.deepEqual(
    filterPracticeProblems({items: catalog, track: 'foundations', trackStops, attempts, drafts}).items.map(item => item.slug),
    ['two-sum', 'median-of-two-sorted-arrays']
  );
  assert.deepEqual(
    filterPracticeProblems({items: catalog, status: 'solved', attempts, drafts}).items.map(item => item.slug),
    ['two-sum']
  );
  assert.deepEqual(
    filterPracticeProblems({items: catalog, status: 'attempted', attempts, drafts}).items.map(item => item.slug),
    ['contains-duplicate']
  );
  assert.deepEqual(
    filterPracticeProblems({items: catalog, status: 'draft', attempts, drafts}).items.map(item => item.slug),
    ['median-of-two-sorted-arrays']
  );
  assert.deepEqual(
    filterPracticeProblems({items: catalog, status: 'new', attempts, drafts}).items.map(item => item.slug),
    []
  );
  assert.deepEqual(
    filterPracticeProblems({items: catalog, query: 'hash table', attempts, drafts}).items.map(item => item.slug),
    ['contains-duplicate']
  );
  const result = filterPracticeProblems({items: catalog, difficulty: 'Hard', language: 'python', track: 'foundations', status: 'draft', query: 'median', trackStops, attempts, drafts});
  assert.equal(result.total, 1);
  assert.equal(result.filters.language, 'python');
  assert.equal(result.filters.track, 'foundations');
});

test('a failed run returns the first mismatch and a keyboard retry path', () => {
  const outcome = judgePracticeOutcome({
    results: [
      {passed: true, input: '[2,7,11,15], 9', expected: [0, 1], actual: [0, 1]},
      {passed: false, input: '[3,2,4], 6', expected: [1, 2], actual: [0, 2]},
      {passed: false, input: '[3,3], 6', expected: [0, 1], actual: [0, 1]}
    ],
    total: 3,
    problem: {slug: 'two-sum', url: 'https://leetcode.com/problems/two-sum/'}
  });
  assert.equal(outcome.stage, 'fix');
  assert.equal(outcome.verdict, 'partial');
  assert.equal(outcome.publicExamplesPassed, false);
  assert.equal(outcome.accepted, false);
  assert.equal(outcome.firstMismatch.caseNumber, 2);
  assert.equal(outcome.firstMismatch.input, '[3,2,4], 6');
  assert.equal(outcome.firstMismatch.path, '[0]');
  assert.match(outcome.firstMismatch.message, /First difference/);
  assert.equal(outcome.retry.command, PRACTICE_SHORTCUTS.run.command);
  assert.equal(outcome.retry.key, 'Enter');
  assert.equal(outcome.retry.ctrlOrMeta, true);
  assert.equal(outcome.retry.focus, 'editor');
  assert.match(outcome.nextAction, /Fix the failing tests/);
  assert.equal(outcome.next, null);
});

test('a runtime error in the first failed case is reported without inventing a mismatch', () => {
  const outcome = judgePracticeOutcome({
    results: [{passed: true}, {passed: false, error: 'TypeError: boom'}],
    total: 2,
    problem: {slug: 'two-sum'}
  });
  assert.equal(outcome.firstMismatch.caseNumber, 2);
  assert.equal(outcome.firstMismatch.error, 'TypeError: boom');
  assert.equal(outcome.firstMismatch.message, 'TypeError: boom');
  assert.equal(outcome.firstMismatch.path, '');
  assert.equal(outcome.retry.focus, 'editor');
});

test('published example pass is separate from external acceptance', () => {
  const problem = {slug: 'two-sum', url: 'https://leetcode.com/problems/two-sum/'};
  const waiting = judgePracticeOutcome({
    results: [{passed: true}, {passed: true}],
    total: 2,
    problem
  });
  assert.equal(waiting.publicExamplesPassed, true);
  assert.equal(waiting.accepted, false);
  assert.equal(waiting.stage, 'next');
  assert.equal(waiting.firstMismatch, null);
  assert.equal(waiting.retry, null);
  assert.equal(waiting.next.command, PRACTICE_SHORTCUTS.next.command);
  assert.equal(waiting.next.key, 'N');
  assert.match(waiting.remaining, /External acceptance is still open/);

  const accepted = judgePracticeOutcome({
    results: [{passed: true}, {passed: true}],
    total: 2,
    problem,
    external: {accepted: true, source: 'leetcode'}
  });
  assert.equal(accepted.publicExamplesPassed, true);
  assert.equal(accepted.accepted, true);
  assert.equal(accepted.externalSource, 'leetcode');

  const fake = judgePracticeOutcome({
    results: [{passed: true}],
    total: 1,
    problem,
    external: {accepted: true}
  });
  assert.equal(fake.accepted, false, 'acceptance needs a named source');
});

test('stale, empty, and load-error runs use the loop states correctly', () => {
  const stale = judgePracticeOutcome({
    results: [{passed: true}],
    total: 1,
    stale: true,
    problem: {slug: 'two-sum'}
  });
  assert.equal(stale.stage, 'run');
  assert.equal(stale.verdict, 'stale');
  assert.equal(stale.retry.focus, 'run');
  assert.match(stale.retry.label, /current code/);

  const empty = judgePracticeOutcome({results: [], total: 0, problem: {slug: 'two-sum'}});
  assert.equal(empty.stage, 'code');
  assert.equal(empty.verdict, 'empty');

  const failed = judgePracticeOutcome({results: [{error: 'compile failed'}], total: 1, loadError: 'compile failed'});
  assert.equal(failed.stage, 'fix');
  assert.equal(failed.verdict, 'error');
  assert.equal(failed.publicExamplesPassed, false);
});

test('keyboard decisions keep editor keys and wire retry and next', () => {
  assert.equal(keyboardCommand({key: 'Enter', ctrlKey: true}, {runAvailable: true}), 'run-examples');
  assert.equal(keyboardCommand({key: 'Enter', metaKey: true}, {runAvailable: true}), 'run-examples');
  assert.equal(keyboardCommand({key: 'Enter', ctrlKey: true}, {runAvailable: true, editable: true}), '');
  assert.equal(keyboardCommand({key: 'Enter', ctrlKey: true}, {runAvailable: false}), '');
  assert.equal(keyboardCommand({key: 'n'}, {resultsVisible: true, canNext: true}), 'next-problem');
  assert.equal(keyboardCommand({key: 'N', ctrlKey: true}, {resultsVisible: true, canNext: true}), '');
  assert.equal(keyboardCommand({key: 'n'}, {resultsVisible: false, canNext: true}), '');
  assert.equal(keyboardCommand({key: 'n'}, {resultsVisible: true, canNext: false}), '');
  assert.equal(keyboardCommand({key: 'n', defaultPrevented: true}, {resultsVisible: true, canNext: true}), '');
  assert.equal(keyboardCommand({key: 'n', altKey: true}, {resultsVisible: true, canNext: true}), '');
});

test('next unsolved slug follows the trail, then the list, and skips passed work', () => {
  const attempts = {'two-sum': {passed: true}};
  assert.equal(nextUnsolvedSlug({
    currentSlug: 'two-sum',
    trailSlugs: ['two-sum', 'contains-duplicate', 'median-of-two-sorted-arrays'],
    items: catalog,
    attempts
  }), 'contains-duplicate');
  assert.equal(nextUnsolvedSlug({currentSlug: 'contains-duplicate', items: catalog, attempts}), 'median-of-two-sorted-arrays');
  assert.equal(nextUnsolvedSlug({currentSlug: 'median-of-two-sorted-arrays', items: catalog, attempts: {...attempts, 'median-of-two-sorted-arrays': {passed: true}, 'contains-duplicate': {passed: true}}}), '');
});

test('draft round trip keeps language and variant drafts through reopened storage', () => {
  const start = {drafts: {}, draftMeta: {}, attempts: {}, solutions: []};
  const python = roundTripPracticeDraft(start, {
    slug: 'two-sum', language: 'python', variant: false,
    code: 'def two_sum(nums, target):\n    return [0, 1]', cursor: {start: 4, end: 9}
  });
  assert.equal(python.key, draftKey({slug: 'two-sum', language: 'python', variant: false}));
  assert.equal(python.draft.code, 'def two_sum(nums, target):\n    return [0, 1]');
  assert.deepEqual(python.draft.cursor, {start: 4, end: 9});

  const js = roundTripPracticeDraft(python.store, {
    slug: 'two-sum', language: 'javascript', variant: false,
    code: 'function twoSum() {}', cursor: {start: 0, end: 0}
  });
  const harder = roundTripPracticeDraft(js.store, {
    slug: 'two-sum', language: 'python', variant: true,
    code: 'def two_sum_harder(): pass', cursor: {start: 2, end: 2}
  });
  assert.equal(readDraft(harder.store, python.key).code, python.draft.code, 'reopening keeps the original language draft');
  assert.equal(readDraft(harder.store, js.key).code, 'function twoSum() {}');
  assert.equal(readDraft(harder.store, draftKey({slug: 'two-sum', language: 'python', variant: true})).code, 'def two_sum_harder(): pass');
  assert.equal(roundTripPracticeDraft({}, {slug: ''}).draft, null);
});

test('one solve credits once in the shared learner ledger', () => {
  const storage = memoryStorage();
  const first = creditPracticeSolve(storage, {slug: 'two-sum', language: 'python', title: 'Two Sum'});
  assert.equal(first.applied, true);
  assert.equal(first.saved, true);
  const duplicate = creditPracticeSolve(storage, {slug: 'two-sum', language: 'python', title: 'Two Sum'});
  assert.equal(duplicate.applied, false, 'a repeated solve event is ignored');
  assert.equal(duplicate.reason, 'duplicate');

  const ledger = readLearnerState(storage);
  const summary = completionSummary(ledger);
  assert.equal(summary.problems, 1);
  assert.equal(summary.trails, 0);
  assert.equal(ledger.progress.problems['two-sum'].passed, true);
  assert.equal(ledger.progress.problems['two-sum'].language, 'python');
  assert.equal(surfaceProgress(ledger, 'practice').problemCount, 1);
  assert.ok(storage.getItem(LEARNER_STATE_KEY));
});

test('a harder variant is separate credit but still credits once', () => {
  const storage = memoryStorage();
  creditPracticeSolve(storage, {slug: 'two-sum', language: 'javascript'});
  creditPracticeSolve(storage, {slug: 'two-sum', language: 'python', variant: true});
  creditPracticeSolve(storage, {slug: 'two-sum', language: 'python', variant: true});
  const ledger = readLearnerState(storage);
  assert.equal(completionSummary(ledger).problems, 2);
  assert.equal(ledger.progress.problems['two-sum'].passed, true);
  assert.equal(ledger.progress.problems['two-sum:harder'].passed, true);
});

test('one completed trail round credits once and does not throw on blocked storage', () => {
  const storage = memoryStorage();
  const first = creditTrailRound(storage, {trailKey: 'foundations', title: 'Foundations'});
  assert.equal(first.applied, true);
  const duplicate = creditTrailRound(storage, {trailKey: 'foundations', title: 'Foundations'});
  assert.equal(duplicate.applied, false);
  const ledger = readLearnerState(storage);
  assert.equal(completionSummary(ledger).trails, 1);

  const blocked = {
    getItem() { throw new Error('blocked'); },
    setItem() { throw new Error('blocked'); }
  };
  assert.doesNotThrow(() => creditPracticeSolve(blocked, {slug: 'two-sum'}));
  assert.doesNotThrow(() => creditTrailRound(blocked, {trailKey: 'foundations'}));
  assert.equal(creditPracticeSolve(storage, {slug: ''}).applied, false);
  assert.equal(creditTrailRound(storage, {trailKey: ''}).applied, false);
});

test('the Practice finder wires language and track controls through the loop model', async () => {
  const practice = await readFile(new URL('../app/practice.js', import.meta.url), 'utf8');
  const html = await readFile(new URL('../app/problems-v2.html', import.meta.url), 'utf8');
  assert.match(practice, /import \{[^}]*filterPracticeProblems[^}]*\} from '\.\/practice-loop\.js'/s);
  assert.match(practice, /filterPracticeProblems\(\{/);
  assert.match(html, /id="problem-language"/);
  assert.match(html, /id="problem-track"/);
  assert.match(practice, /\$\(['"]#problem-language['"]\)/);
  assert.match(practice, /\$\(['"]#problem-track['"]\)/);
  assert.match(html, /<select id="problem-language">/);
  assert.match(html, /<select id="problem-track">/);
});

test('the practice loop check reports the wired finder flow and honest LC10 status', async () => {
  const result = await runCheck();
  assert.equal(result.ok, true, result.errors.join('\n'));
  assert.equal(result.facts.finderControls, true);
  assert.match(result.lc.LC06, /source-verified/);
  assert.equal(result.lc.LC10, 'not-run');
  assert.ok(result.warnings.some(warning => /LC10/.test(warning)));
});
