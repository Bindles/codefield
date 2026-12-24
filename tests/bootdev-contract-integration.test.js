import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { bootdevPack } from '../app/content/bootdev-path.js';
import { bootdevTrackPacks } from '../app/content/bootdev-tracks.js';
import { bundledCurriculum } from '../app/content/index.js';
import { predictionForLesson, createPredictionLock } from '../app/prediction-lock.js';
import { conceptsForLesson, validateConceptCatalog } from '../app/learning-graph.js';
import { recordExecution } from '../app/record-trace.js';
import { lessonLoopModel, traceEvidence } from '../app/lesson-loop.js';
import { createExecute, goCommand, pythonCommand, sqlFactory } from './helpers/bootdev-native.js';

const python = pythonCommand();
const go = goCommand();
const execute = createExecute({ python, go });

function expectedFixtureLanguage(lessonId) {
  if (lessonId.startsWith('bd-linux-')) return 'bash';
  if (lessonId.startsWith('bd-git-')) return 'git';
  if (lessonId.startsWith('bd-models-') || lessonId.startsWith('bd-go-')) return 'go';
  if (lessonId.startsWith('bd-sql-')) return 'sql';
  return 'python';
}

function normalizedText(value) {
  return String(value ?? '').replace(/\r\n/g, '\n').replace(/\n+$/, '');
}

test('every shipped Boot.dev lesson carries the 2.0 contract in the packed track data', () => {
  assert.equal(bootdevPack.tutorials.length, 60);
  assert.equal(validateConceptCatalog().ok, true);
  const steps = new Set(['read', 'predict', 'trace', 'debug', 'explain', 'build', 'quiz']);
  for (const tutorial of bootdevPack.tutorials) {
    const where = tutorial.id;
    assert.ok(Array.isArray(tutorial.steps) && tutorial.steps.length, `${where} has steps`);
    for (const step of tutorial.steps) {
      assert.ok(steps.has(step.type), `${where} step type ${step.type}`);
      if (step.type !== 'read') assert.ok(step.prompt && step.prompt.length > 3, `${where} step ${step.id} has a prompt`);
    }
    const ids = tutorial.steps.map(step => step.id);
    assert.equal(new Set(ids).size, ids.length, `${where} has unique step ids`);
    assert.ok(tutorial.steps.some(step => step.type === 'predict'), `${where} has a predict step`);
    assert.ok(tutorial.steps.some(step => step.type === 'trace'), `${where} has a trace step`);
    assert.ok(tutorial.steps.some(step => ['debug', 'build', 'quiz'].includes(step.type)), `${where} has a debug/build/quiz step`);
    assert.equal(typeof tutorial.prediction, 'object', `${where} has an explicit prediction`);
    assert.equal(tutorial.prediction.conceptId, tutorial.conceptId, `${where} prediction uses the lesson concept`);
    const lock = predictionForLesson(tutorial);
    assert.ok(lock, `${where} prediction forms a valid lock`);
    assert.equal(lock.conceptId, tutorial.conceptId);
    assert.ok(conceptsForLesson(where).some(concept => concept.id === tutorial.conceptId), `${where} concept maps back to the graph`);
    assert.ok(Array.isArray(tutorial.traceFixtures) && tutorial.traceFixtures.length === 1, `${where} has one trace fixture`);
    const fixture = tutorial.traceFixtures[0];
    assert.equal(fixture.language, expectedFixtureLanguage(where), `${where} trace runs in its native language`);
    assert.ok(fixture.expected.facts.length >= 2, `${where} trace has facts`);
    assert.ok(typeof fixture.expected.output === 'string' && fixture.expected.output.length, `${where} trace has expected output`);
    assert.ok(Number.isInteger(fixture.expected.minSteps) && fixture.expected.minSteps >= 1, `${where} trace has minSteps`);
    assert.ok(Array.isArray(tutorial.practice) && tutorial.practice.length >= 1, `${where} has practice`);
    for (const item of tutorial.practice) {
      assert.ok(['predict', 'trace', 'debug', 'explain', 'extend'].includes(item.kind), `${where} practice kind ${item.kind}`);
      assert.equal(item.conceptId, tutorial.conceptId, `${where} practice ${item.id} uses the lesson concept`);
      if (['debug', 'extend'].includes(item.kind)) assert.ok(Array.isArray(item.tests) && item.tests.length >= 1, `${where} ${item.kind} has tests`);
    }
    assert.ok(Array.isArray(tutorial.hints) && tutorial.hints.length >= 2, `${where} has hints`);
    assert.ok(new Set(tutorial.hints.map(hint => hint.level)).size >= 2, `${where} hints have distinct levels`);
    assert.ok(tutorial.hints.every(hint => typeof hint.text === 'string' && hint.text.trim()), `${where} hints have text`);
    assert.ok(tutorial.hints.every(hint => typeof hint.evidence === 'string' && hint.evidence.trim()), `${where} hints name evidence`);
    assert.ok(tutorial.misconception && tutorial.counterexample, `${where} has misconception and counterexample`);
    assert.match(tutorial.source.url, /^https:\/\//, `${where} source is HTTPS`);
    assert.ok(['2026-12-20', '2026-12-21'].includes(tutorial.reviewed), `${where} is reviewed`);
  }
});

test('all six practice kinds are present per concept and every track covers the five non-write kinds', () => {
  const allKinds = new Set();
  const counts = {};
  const conceptKinds = new Map();
  const practiceIds = new Set();
  for (const tutorial of bootdevPack.tutorials) {
    assert.ok(tutorial.problem, `${tutorial.id} has a write problem`);
    const kinds = conceptKinds.get(tutorial.conceptId) || new Set();
    kinds.add('write');
    for (const item of tutorial.practice) {
      assert.ok(!practiceIds.has(item.id), `duplicate practice id ${item.id}`);
      practiceIds.add(item.id);
      assert.ok(item.id.startsWith(`${tutorial.id}-practice-`), `${item.id} starts with the lesson practice prefix`);
      assert.equal(item.conceptId, tutorial.conceptId, `${item.id} uses the lesson concept`);
      assert.ok(typeof item.prompt === 'string' && item.prompt.trim().length > 5, `${item.id} has a prompt`);
      assert.ok(Array.isArray(item.hints) && item.hints.length >= 1, `${item.id} has hints`);
      assert.ok(item.starter === undefined || typeof item.starter === 'string', `${item.id} starter is a string when present`);
      assert.ok(item.solution === undefined || typeof item.solution === 'string', `${item.id} solution is a string when present`);
      if (item.kind === 'predict') {
        assert.ok(Array.isArray(item.options) && item.options.length >= 2, `${item.id} has options`);
        assert.equal(new Set(item.options).size, item.options.length, `${item.id} has unique options`);
        assert.ok(Number.isInteger(item.answer) && item.answer >= 0 && item.answer < item.options.length, `${item.id} has an answer index`);
      } else if (item.kind === 'trace' || item.kind === 'explain') {
        assert.ok(typeof item.answer === 'string' && item.answer.trim(), `${item.id} has answer text`);
        if (item.kind === 'explain') assert.ok(Array.isArray(item.rubric) && item.rubric.length >= 1, `${item.id} has a rubric`);
      } else if (item.kind === 'debug' || item.kind === 'extend') {
        assert.equal(item.language, 'python', `${item.id} runs as Python`);
        assert.ok(item.starter.trim() && item.solution.trim() && item.starter !== item.solution, `${item.id} has a distinct starter and solution`);
        assert.ok(Array.isArray(item.tests) && item.tests.length >= 1 && item.tests.length <= 3, `${item.id} has 1-3 tests`);
      }
      allKinds.add(item.kind);
      counts[item.kind] = (counts[item.kind] || 0) + 1;
      kinds.add(item.kind);
    }
    conceptKinds.set(tutorial.conceptId, kinds);
  }
  assert.deepEqual([...allKinds].sort(), ['debug', 'explain', 'extend', 'predict', 'trace']);
  assert.deepEqual(counts, { predict: 47, trace: 21, debug: 21, explain: 47, extend: 21 });
  assert.equal(practiceIds.size, 157);
  assert.equal(conceptKinds.size, 21);
  for (const [conceptId, kinds] of conceptKinds) {
    assert.deepEqual([...kinds].sort(), ['debug', 'explain', 'extend', 'predict', 'trace', 'write'], `${conceptId} covers all six practice kinds`);
  }
  for (const [trackId, pack] of Object.entries(bootdevTrackPacks)) {
    const kinds = new Set(pack.tutorials.flatMap(tutorial => tutorial.practice.map(item => item.kind)));
    assert.deepEqual([...kinds].sort(), ['debug', 'explain', 'extend', 'predict', 'trace'], `${trackId} covers all five non-write kinds`);
    assert.equal(pack.paths[0].catalog, true, `${trackId} opts into Learning Paths`);
  }
});

function functionNameOf(code) {
  const match = /^def[ \t]+([A-Za-z_][A-Za-z0-9_]*)[ \t]*\(/m.exec(String(code || ''));
  return match ? match[1] : '';
}

function runPracticeCases(practice) {
  const name = functionNameOf(practice.solution) || functionNameOf(practice.starter);
  const script = [
    practice.solution || practice.starter,
    'import json, sys',
    'cases = json.load(sys.stdin)',
    `_name = ${JSON.stringify(name)}`,
    'try:',
    '    _fn = globals()[_name]',
    '    print(json.dumps([_fn(*case) for case in cases]))',
    'except Exception:',
    '    print("__ERROR__")'
  ].join('\n');
  const result = spawnSync(python, ['-c', script], { encoding: 'utf8', timeout: 15000, input: JSON.stringify(practice.tests.map(item => item.args)) });
  let values = null;
  try { values = JSON.parse(result.stdout.trim()); } catch { values = null; }
  const passedAll = result.status === 0 && Array.isArray(values) && values.length === practice.tests.length
    && values.every((value, index) => JSON.stringify(value) === JSON.stringify(practice.tests[index].expected));
  return { result, passedAll };
}

test('every practice debug/extend item runs in Python with a passing solution and failing starter', { skip: !python ? 'no Python runtime found' : false }, () => {
  let checked = 0;
  for (const tutorial of bootdevPack.tutorials) {
    for (const item of tutorial.practice) {
      if (item.kind !== 'debug' && item.kind !== 'extend') continue;
      checked += 1;
      assert.ok(functionNameOf(item.solution), `${item.id} defines a top-level function`);
      const solution = runPracticeCases(item);
      assert.equal(solution.passedAll, true, `${item.id} solution passes all tests (status ${solution.result.status}, stderr ${String(solution.result.stderr).slice(0, 200)})`);
      const starter = runPracticeCases({ ...item, solution: item.starter });
      assert.equal(starter.passedAll, false, `${item.id} starter fails at least one test`);
    }
  }
  assert.equal(checked, 42, 'all 42 merged debug/extend items execute');
});

test('every trace fixture runs through the real Learn loop with its native runner and saves passing evidence', { skip: (!python || !go) ? 'no Python or Go runtime found' : false }, async () => {
  const tracks = new Set(Object.keys(bootdevTrackPacks));
  const lessons = bundledCurriculum.lessons.filter(lesson => tracks.has(lesson.track));
  assert.equal(lessons.length, 60);
  for (const lesson of lessons) {
    const model = lessonLoopModel(lesson);
    assert.equal(model.traces.length, 1, `${lesson.id} exposes one trace in the Learn loop`);
    const fixture = model.traces[0];
    const traceStep = lesson.steps.find(step => step.type === 'trace');
    assert.equal(fixture.title, traceStep.title, `${lesson.id} trace card uses the trace step title`);
    const result = await recordExecution(null, fixture.language, fixture.code, {
      lessonId: lesson.id, fixtureId: fixture.id, execute, sqlFactory
    });
    assert.equal(normalizedText(result.output), normalizedText(fixture.expected.output), `${lesson.id} trace fixture output`);
    assert.equal(result.error, '', `${lesson.id} trace ended with error: ${result.error}`);
    assert.equal(result.trace.language, fixture.language, `${lesson.id} trace keeps its native language`);
    assert.ok(result.trace.steps.some(step => !['start', 'end'].includes(step.event)), `${lesson.id} trace captures real execution steps`);
    const evidence = traceEvidence(lesson, fixture, { output: result.output || '', steps: result.trace.steps.length, attempt: 'test' });
    assert.equal(evidence.result, 'pass', `${lesson.id} trace evidence passes: ${evidence.detail}`);
    assert.match(evidence.detail, /output matched/, `${lesson.id} trace output matches`);
  }
  const files = lessonLoopModel(lessons.find(lesson => lesson.id === 'bd-py-files')).traces[0];
  assert.equal(files.expected.output, 'Book not found: missing-book.txt\nwords: 0', 'multi-line trace output keeps its newline');
});

test('practice prompts and answers keep line breaks in the Learn loop', () => {
  let multilinePrompts = 0;
  let multilineAnswers = 0;
  for (const tutorial of bootdevPack.tutorials) {
    const model = lessonLoopModel(tutorial);
    for (const raw of tutorial.practice) {
      const normalized = model.practice.find(item => item.id === raw.id);
      assert.ok(normalized, `${raw.id} is in the Learn loop model`);
      if (String(raw.prompt).includes('\n')) {
        multilinePrompts += 1;
        const expected = raw.prompt.replace(/\r\n?/g, '\n').replace(/[ \t]+\n/g, '\n').trim().slice(0, 700);
        assert.equal(normalized.prompt, expected, `${raw.id} keeps prompt newlines and indentation`);
        assert.ok(normalized.prompt.includes('\n'), `${raw.id} prompt stays multiline`);
      }
      if (typeof raw.answer === 'string' && raw.answer.includes('\n')) {
        multilineAnswers += 1;
        assert.ok(normalized.answer.includes('\n'), `${raw.id} answer stays multiline`);
      }
    }
  }
  assert.ok(multilinePrompts >= 6, 'six multi-line practice prompts are checked');
  assert.ok(multilineAnswers >= 1, 'multi-line practice answers are checked');
  const fnLesson = bundledCurriculum.lessons.find(lesson => lesson.id === 'bd-py-functions');
  const fnPredict = lessonLoopModel(fnLesson).practice.find(item => item.id === 'bd-py-functions-practice-predict');
  assert.match(fnPredict.prompt, /def maybe\(n\):\n    if n > 0:/, 'code indentation in a prompt is preserved');
});

test('the native adapter keeps the 2.0 lesson fields in the bundled Learn curriculum', () => {
  const tracks = new Set(Object.keys(bootdevTrackPacks));
  const lessons = bundledCurriculum.lessons.filter(lesson => tracks.has(lesson.track));
  assert.equal(lessons.length, 60);
  for (const tutorial of bootdevPack.tutorials) {
    const lesson = lessons.find(item => item.id === tutorial.id);
    assert.ok(lesson, `${tutorial.id} is in bundledCurriculum`);
    assert.deepEqual(lesson.steps, tutorial.steps, `${tutorial.id} keeps steps in Learn`);
    assert.deepEqual(lesson.prediction, tutorial.prediction, `${tutorial.id} keeps prediction in Learn`);
    assert.deepEqual(lesson.traceFixtures, tutorial.traceFixtures, `${tutorial.id} keeps traceFixtures in Learn`);
    assert.deepEqual(lesson.practice, tutorial.practice, `${tutorial.id} keeps practice in Learn`);
    assert.deepEqual(lesson.hints, tutorial.hints, `${tutorial.id} keeps hints in Learn`);
    assert.deepEqual(lesson.conceptIds, [tutorial.conceptId], `${tutorial.id} keeps conceptIds in Learn`);
    assert.equal(lesson.misconception, tutorial.misconception);
    assert.equal(lesson.counterexample, tutorial.counterexample);
    assert.deepEqual(lesson.source, tutorial.source);
    assert.equal(lesson.reviewed, tutorial.reviewed);
    const lock = predictionForLesson(lesson);
    assert.ok(lock, `${tutorial.id} shows a prediction lock in Learn`);
    assert.equal(lock.conceptId, tutorial.conceptId);
    const raw = createPredictionLock({ lessonId: lesson.id, ...lesson.prediction });
    assert.equal(raw.ok, true, `${tutorial.id} raw prediction is valid`);
  }
});
