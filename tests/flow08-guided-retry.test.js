import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {curriculum, guidedRetryFor} from '../app/curriculum.js';

const FIRST_LOOP = ['welcome', 'reading-code', 'values-types'];
const byId = new Map(curriculum.lessons.map(lesson => [lesson.id, lesson]));
const firstLoop = FIRST_LOOP.map(id => byId.get(id));

function runScript(code) {
  const output = [];
  const original = console.log;
  console.log = (...args) => output.push(args.map(value => typeof value === 'string' ? value : String(value)).join(' '));
  try {
    new Function(code)();
    return {ok: true, output: output.join('\n')};
  } catch (error) {
    return {ok: false, output: output.join('\n'), error: `${error.name}: ${error.message}`};
  } finally {
    console.log = original;
  }
}

const normalise = value => String(value ?? '').replace(/\r\n?/g, '\n').trim();
const expectedOutput = lesson => lesson.checkpoint.expect.kind === 'output'
  ? String(lesson.checkpoint.expect.value)
  : '';

test('the first three lessons each define two distinct common mistakes and a generic fallback', () => {
  for (const lesson of firstLoop) {
    const retry = lesson.checkpoint?.guidedRetry;
    assert.ok(retry && typeof retry === 'object', lesson.id + ' has guidedRetry');
    assert.equal(Array.isArray(retry.mistakes), true, lesson.id + ' mistakes is a list');
    assert.equal(retry.mistakes.length, 2, lesson.id + ' defines two common mistakes');
    const ids = new Set();
    for (const mistake of retry.mistakes) {
      assert.ok(mistake.id && !ids.has(mistake.id), lesson.id + ' mistake ids are unique');
      ids.add(mistake.id);
      assert.ok(mistake.label && mistake.label.trim(), mistake.id + ' has a label');
      assert.ok(mistake.exampleCode && mistake.exampleCode.trim(), mistake.id + ' has example wrong code');
      assert.ok(mistake.hint && mistake.hint.trim(), mistake.id + ' has a targeted hint');
      assert.ok(mistake.match && typeof mistake.match === 'object' && Object.keys(mistake.match).length > 0, mistake.id + ' has matching rules');
      assert.ok(Array.isArray(mistake.keywords) && mistake.keywords.length >= 2, mistake.id + ' names hint evidence keywords');
      const worked = mistake.worked;
      assert.ok(worked && worked.title && worked.code && worked.output && worked.note, mistake.id + ' has a smaller worked example');
    }
    assert.ok(retry.generic && retry.generic.hint && retry.generic.errorHint, lesson.id + ' has generic output and error guidance');
    assert.ok(retry.generic.worked && retry.generic.worked.code && retry.generic.worked.output, lesson.id + ' has a generic worked example');
  }
});

test('all six common wrong answers fail the checkpoint and match their targeted retry', () => {
  let cases = 0;
  for (const lesson of firstLoop) {
    const expected = expectedOutput(lesson);
    const seenHints = new Set();
    for (const mistake of lesson.checkpoint.guidedRetry.mistakes) {
      cases += 1;
      const result = runScript(mistake.exampleCode);
      const wrong = !result.ok || normalise(result.output) !== normalise(expected);
      assert.equal(wrong, true, `${mistake.id} must be a wrong answer; got ${JSON.stringify(result)}`);
      const before = mistake.exampleCode;
      const retry = guidedRetryFor(lesson, {
        code: before,
        output: result.output,
        error: result.error || '',
        expected
      });
      assert.ok(retry, mistake.id + ' returns a retry');
      assert.equal(retry.matched, true, mistake.id + ' matches a common mistake');
      assert.equal(retry.mistakeId, mistake.id);
      assert.equal(retry.id, mistake.id);
      assert.equal(before, mistake.exampleCode, 'matching must not mutate the learner code');
      assert.equal(/\{(expected|actual|error)\}/.test(retry.hint), false, mistake.id + ' hint resolves its placeholders');
      for (const keyword of mistake.keywords) {
        assert.ok(retry.hint.toLowerCase().includes(keyword.toLowerCase()), `${mistake.id} hint should include "${keyword}": ${retry.hint}`);
      }
      assert.equal(seenHints.has(retry.hint), false, mistake.id + ' hint must differ from the other mistake');
      seenHints.add(retry.hint);

      const worked = retry.worked;
      assert.deepEqual(worked, mistake.worked);
      const workedResult = runScript(worked.code);
      assert.equal(workedResult.ok, true, `${mistake.id} worked example runs: ${workedResult.error}`);
      assert.equal(normalise(workedResult.output), normalise(worked.output), mistake.id + ' worked example output is exact');
    }
  }
  assert.equal(cases, 6);
});

test('targeted hints include the observed values and expected outcome when relevant', () => {
  const welcome = byId.get('welcome');
  const oneLine = guidedRetryFor(welcome, {code: "console.log('Ready to learn');", output: 'Ready to learn', expected: 'Ready to learn\nLesson 1'});
  assert.equal(oneLine.mistakeId, 'welcome-one-line');
  assert.match(oneLine.hint, /Ready to learn/);
  assert.match(oneLine.hint, /Lesson 1/);
  assert.match(oneLine.hint, /two lines/i);
  assert.match(oneLine.hint, /second console\.log/i);

  const reading = byId.get('reading-code');
  const onlyA = guidedRetryFor(reading, {code: "let a = 10; console.log(a);", output: '10', expected: '15'});
  assert.equal(onlyA.mistakeId, 'reading-code-print-only-a');
  assert.match(onlyA.hint, /"10"/);
  assert.match(onlyA.hint, /a \+ b/);

  const values = byId.get('values-types');
  const added = guidedRetryFor(values, {
    code: "console.log(`${item} x ${count} = ${price + count}`);",
    output: 'tea x 3 = 123',
    expected: 'tea x 3 = 360'
  });
  assert.equal(added.mistakeId, 'values-types-added-instead-of-multiplied');
  assert.match(added.hint, /123/);
  assert.match(added.hint, /360/);
  assert.match(added.hint, /price \* count/);
});

test('unknown wrong answers get a generic hint and real worked example per lesson', () => {
  for (const lesson of firstLoop) {
    const expected = expectedOutput(lesson);
    const outputMismatch = guidedRetryFor(lesson, {code: "console.log('something else');", output: 'something else', expected});
    assert.ok(outputMismatch, lesson.id + ' generic fallback exists');
    assert.equal(outputMismatch.matched, false);
    assert.equal(outputMismatch.mistakeId, '');
    assert.ok(outputMismatch.hint.includes('something else'), lesson.id + ' generic hint names observed output');
    assert.equal(/\{(expected|actual|error)\}/.test(outputMismatch.hint), false);
    const worked = runScript(outputMismatch.worked.code);
    assert.equal(worked.ok, true, lesson.id + ' generic worked example runs');
    assert.equal(normalise(worked.output), normalise(outputMismatch.worked.output));

    const errorAttempt = guidedRetryFor(lesson, {code: 'throw new Error("boom")', output: '', error: 'Error: boom', expected});
    assert.equal(errorAttempt.matched, false);
    assert.match(errorAttempt.hint, /Error: boom/);
    assert.match(errorAttempt.hint, /Expected output|stopped/i);
  }
  const withoutRetry = byId.get('functions-scope');
  assert.equal(guidedRetryFor(withoutRetry, {code: 'console.log(1)', output: '1'}), null);
});

test('Learn wiring keeps guided retry on wrong answers and leaves the solution optional', () => {
  const root = new URL('../', import.meta.url);
  const learnJs = readFileSync(new URL('app/learn.js', root), 'utf8');
  const css = readFileSync(new URL('app/learn-redesign.css', root), 'utf8');

  assert.match(learnJs, /import \{ curriculum as coreCurriculum, guidedRetryFor \} from '\.\/curriculum\.js';/);
  assert.match(learnJs, /retryPanel\.dataset\.guidedRetry = 'true'/);
  assert.match(learnJs, /retryPanel\.className = 'guided-retry'/);
  assert.match(learnJs, /data-guided-retry-example|retryExample\.dataset\.guidedRetryExample = 'true'/);
  assert.match(learnJs, /retryExample\.open = true/);
  assert.match(learnJs, /retryButton\.dataset\.guidedRetryAction = 'true'/);
  assert.match(learnJs, /body\.append\(languageNote, workspace, retryPanel, guideHost, hints, solutionBox\)/);
  assert.match(learnJs, /showGuidedRetry\(\{code, output, error: errorText\}\)/);
  assert.match(learnJs, /showGuidedRetry\(\{code, output\}\)/);
  assert.match(learnJs, /if \(solutionBox\.hidden && !isLessonComplete\(lesson\.id\) && !attemptedCheckpoint\)/);
  assert.match(learnJs, /attemptedCheckpoint = true;/);

  const retryFn = learnJs.match(/const showGuidedRetry = \(\{code, output, error = ''\}\) => \{[\s\S]*?\n  \};/);
  assert.ok(retryFn, 'showGuidedRetry helper exists');
  assert.doesNotMatch(retryFn[0], /setValue|value\s*=/, 'guided retry must not rewrite the editor');
  const retryClick = learnJs.match(/retryButton\.onclick = \(\) => \{[\s\S]*?\n  \};/);
  assert.ok(retryClick, 'retry button handler exists');
  assert.match(retryClick[0], /input\?\.focus/, 'retry button returns focus to the editor');
  assert.doesNotMatch(retryClick[0], /setValue|value\s*=/, 'retry button must not rewrite the editor');
  assert.match(learnJs, /hideGuidedRetry\(\);/);

  assert.match(css, /\.guided-retry\s*\{/);
  assert.match(css, /\.guided-retry\[hidden\]\s*\{\s*display:\s*none\s*!important;/);
  assert.match(css, /\.guided-retry-hint/);
  assert.match(css, /\.guided-retry-code, \.guided-retry-output/);
  assert.match(css, /overflow-wrap:\s*anywhere/);
});
