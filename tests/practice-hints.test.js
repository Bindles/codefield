import test from 'node:test';
import assert from 'node:assert/strict';
import {HINTED_PROBLEMS, graduatedHints, hintState} from '../app/practice-hints.js';
import {fieldProblems} from '../app/field-problems.js';

test('HINTED_PROBLEMS covers ten real field-problem slugs', () => {
  const slugs = Object.keys(HINTED_PROBLEMS);
  assert.equal(slugs.length, 10);
  const fieldIds = new Set(fieldProblems.map(problem => problem.id));
  for (const slug of slugs) {
    assert.ok(fieldIds.has('cf-' + slug), `${slug} maps to a field problem`);
  }
  assert.ok(slugs.includes('reserve-floor'));
  assert.ok(slugs.includes('merge-kilns'));
});

test('every covered problem has three graduated idea-first hints', () => {
  for (const [slug, entry] of Object.entries(HINTED_PROBLEMS)) {
    assert.equal(entry.length, 3, `${slug} has three hints`);
    const levels = entry.map(hint => hint.level);
    assert.deepEqual(levels, [1, 2, 3], `${slug} levels are ordered`);
    for (const hint of entry) {
      assert.ok(hint.title.length > 0, `${slug} hint ${hint.level} has a title`);
      assert.ok(hint.text.length >= 20, `${slug} hint ${hint.level} is readable`);
      assert.doesNotMatch(hint.text, /function\s+\w+\s*\(|=>|\bconst\s+\w+\s*=|\bfor\s*\(/, `${slug} hint ${hint.level} does not replace code`);
    }
    assert.equal(entry[0].title, 'Idea', `${slug} first hint names the idea`);
    assert.equal(entry[1].title, 'Invariant', `${slug} second hint names the invariant`);
    assert.equal(entry[2].title, 'Steps', `${slug} third hint outlines steps`);
  }
});

test('graduatedHints accepts field ids, slugs and fallback problem hints', () => {
  const byId = graduatedHints({slug: 'cf-reserve-floor', hints: ['old hint']});
  assert.equal(byId.length, 3);
  assert.equal(byId[0].title, 'Idea');
  assert.match(byId[0].text, /running balance/i);

  const bySlug = graduatedHints('silent-circuits');
  assert.equal(bySlug.length, 3);
  assert.match(bySlug[0].text, /running balance/i);

  const fallback = graduatedHints({slug: 'two-sum', hints: ['Use a map.', 'Store the index.']});
  assert.deepEqual(fallback.map(hint => hint.level), [1, 2]);
  assert.equal(fallback[0].text, 'Use a map.');
  assert.equal(fallback[1].title, 'Check');

  assert.deepEqual(graduatedHints({slug: 'unknown', hints: []}), []);
  assert.deepEqual(graduatedHints(null), []);
});

test('hintState reveals one idea at a time and clamps the count', () => {
  const problem = {slug: 'cf-echo-distance'};
  const initial = hintState(problem, 0);
  assert.equal(initial.hints.length, 3);
  assert.equal(initial.visible.length, 0);
  assert.equal(initial.nextIndex, 0);
  assert.equal(initial.remaining, 3);
  assert.equal(initial.complete, false);

  const one = hintState(problem, 1);
  assert.equal(one.visible.length, 1);
  assert.equal(one.visible[0].level, 1);
  assert.equal(one.nextIndex, 1);
  assert.equal(one.remaining, 2);

  const done = hintState(problem, 3);
  assert.equal(done.visible.length, 3);
  assert.equal(done.nextIndex, null);
  assert.equal(done.remaining, 0);
  assert.equal(done.complete, true);

  assert.equal(hintState(problem, 99).visible.length, 3);
  assert.equal(hintState(problem, -4).visible.length, 0);
  assert.equal(hintState(problem, 'not a number').visible.length, 0);
  assert.equal(hintState(problem, '2').visible.length, 2);
});
