import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {curriculum} from '../app/curriculum.js';
import {
  commitPrediction,
  predictionEvidence,
  predictionForLesson
} from '../app/prediction-lock.js';
import {
  listLearningEvidence,
  recordLearningEvidence
} from '../app/learning-evidence.js';
import {emptyLearnerState} from '../app/learner-state.js';

const NOW = '2026-12-21T10:00:00.000Z';
const FIRST_LOOP = ['welcome', 'reading-code', 'values-types'];
const lessons = new Map(curriculum.lessons.map(lesson => [lesson.id, lesson]));
const firstLoop = FIRST_LOOP.map(id => lessons.get(id));

function runScript(code) {
  const output = [];
  const original = console.log;
  console.log = (...args) => output.push(args.map(value => typeof value === 'string' ? value : JSON.stringify(value)).join(' '));
  try {
    new Function(code)();
    return {ok: true, output: output.join('\n')};
  } catch (error) {
    return {ok: false, output: output.join('\n'), error: `${error.name}: ${error.message}`};
  } finally {
    console.log = original;
  }
}

test('the default JavaScript sequence is the first three lessons in order', () => {
  const start = curriculum.tracks.find(track => track.id === 'start');
  assert.ok(start);
  assert.deepEqual(start.lessonIds, FIRST_LOOP);
  for (const id of FIRST_LOOP) {
    const lesson = lessons.get(id);
    assert.ok(lesson, id + ' exists');
    assert.equal(lesson.track, 'start', id + ' belongs to the start track');
  }
  assert.equal(lessons.get('welcome').next, 'reading-code');
  assert.equal(lessons.get('reading-code').next, 'values-types');

  const trackLessons = curriculum.tracks.flatMap(track => track.lessonIds);
  assert.equal(new Set(trackLessons).size, trackLessons.length, 'a lesson appears in only one track');
  for (const track of curriculum.tracks) {
    for (const id of track.lessonIds) assert.ok(lessons.has(id), track.id + ' points at ' + id);
  }
  const core = curriculum.tracks.find(track => track.id === 'core');
  assert.equal(core.lessonIds.includes('values-types'), false);
  assert.equal(core.lessonIds[0], 'functions-scope');
});

test('each first lesson introduces its prerequisite with a prior-lesson link', () => {
  const expectedPrior = new Map([
    ['welcome', null],
    ['reading-code', 'welcome'],
    ['values-types', 'reading-code']
  ]);
  for (const lesson of firstLoop) {
    assert.ok(Array.isArray(lesson.prerequisites) && lesson.prerequisites.length >= 1, lesson.id + ' needs prerequisites');
    for (const item of lesson.prerequisites) {
      assert.equal(typeof item.text, 'string');
      assert.ok(item.text.trim().length > 0, lesson.id + ' prerequisite needs text');
      if (item.lessonId) assert.ok(lessons.has(item.lessonId), lesson.id + ' links a real prior lesson');
    }
    const linked = lesson.prerequisites.find(item => item.lessonId)?.lessonId || null;
    assert.equal(linked, expectedPrior.get(lesson.id), lesson.id + ' points at the previous lesson');
  }
});

test('each first lesson asks and records a prediction in the learner ledger', () => {
  const expectedIds = {
    welcome: 'welcome::predict-1',
    'reading-code': 'reading-code::predict-1',
    'values-types': 'values-types::predict-1'
  };
  for (const lesson of firstLoop) {
    const lock = predictionForLesson(lesson);
    assert.ok(lock, lesson.id + ' needs a prediction lock');
    assert.equal(lock.id, expectedIds[lesson.id]);
    assert.equal(lock.kind, 'choice');
    assert.ok(lock.prompt.trim().length > 0);
    assert.ok(lock.options.length >= 2);
    assert.equal(predictionEvidence(lock), null, 'open predictions do not write evidence');

    const committed = commitPrediction(lock, lock.answer, {now: NOW});
    assert.equal(committed.status, 'correct');
    const evidence = predictionEvidence(committed);
    assert.equal(evidence.level, 'predict');
    assert.equal(evidence.result, 'pass');
    assert.equal(evidence.source, 'lesson');
    assert.ok(evidence.sourceId.startsWith(lesson.id + '::predict'));

    const recorded = recordLearningEvidence(emptyLearnerState(), evidence, {now: NOW});
    assert.equal(recorded.applied, true, lesson.id + ' prediction evidence records');
    const stored = listLearningEvidence(recorded.state);
    assert.ok(stored.some(item => item.level === 'predict' && item.sourceId === evidence.sourceId));
  }
});

test('each first lesson lets the learner change one value and get a different observed output', () => {
  for (const lesson of firstLoop) {
    const checkpoint = lesson.checkpoint;
    assert.ok(checkpoint);
    assert.equal(checkpoint.expect.kind, 'output');
    const change = checkpoint.changeOne;
    assert.ok(change && typeof change === 'object', lesson.id + ' needs a change-one step');
    assert.ok(change.text.trim().length > 0);
    assert.ok(change.find && change.replace && change.replace !== change.find);
    assert.ok(checkpoint.solution.includes(change.find), lesson.id + ' solution contains the suggested change');

    const first = runScript(checkpoint.solution);
    assert.ok(first.ok, lesson.id + ' solution runs: ' + first.error);
    assert.equal(first.output.trim(), String(checkpoint.expect.value).trim());

    const changedCode = checkpoint.solution.replace(change.find, change.replace);
    assert.notEqual(changedCode, checkpoint.solution);
    const second = runScript(changedCode);
    assert.ok(second.ok, lesson.id + ' changed solution runs: ' + second.error);
    assert.equal(second.output.trim(), String(change.expected).trim());
    assert.notEqual(change.expected, checkpoint.expect.value, lesson.id + ' needs a changed observed value');
  }
});

test('Learn renders prerequisites, change-one guidance and observed values', () => {
  const root = new URL('../', import.meta.url);
  const learnJs = readFileSync(new URL('app/learn.js', root), 'utf8');
  const replayJs = readFileSync(new URL('app/learn-checkpoint-replay.js', root), 'utf8');
  const predictionJs = readFileSync(new URL('app/prediction-lock.js', root), 'utf8');
  const css = readFileSync(new URL('app/learn-redesign.css', root), 'utf8');

  assert.match(learnJs, /function prerequisiteNode\(lesson\)/);
  assert.match(learnJs, /const prerequisites = prerequisiteNode\(lesson\);/);
  assert.match(learnJs, /lesson-prerequisites/);
  assert.match(learnJs, /dataset\.prerequisiteLink = prior\.id/);
  assert.match(learnJs, /changeHint\.dataset\.changeOne = changeOne\.text/);
  assert.match(learnJs, /nextChange\.dataset\.changeOneFollowup='true'/);
  assert.match(learnJs, /const showNextChange = \(\) => \{/);
  assert.match(learnJs, /saveDraft\(\);\n/);
  assert.match(replayJs, /function appendObserved\(grid, model, actual, error\)/);
  assert.match(replayJs, /OBSERVED VALUES/);
  assert.match(replayJs, /observed\.dataset\.observedValues = 'true'/);
  assert.match(replayJs, /grid\.append\(observed\)/);
  assert.match(predictionJs, /section\.setAttribute\('data-prediction-id', view\.id\)/);
  assert.match(css, /\.lesson-prerequisites/);
  assert.match(css, /\.cpr-observed-values/);
});
