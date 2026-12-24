import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { pythonContracts } from '../app/content/bootdev/contract-python.js';
import { createPredictionLock } from '../app/prediction-lock.js';

const EXPECTED_CONCEPTS = {
  'bd-py-variables': 'variables-and-mutation',
  'bd-py-types': 'values-and-types',
  'bd-py-conditionals': 'python-control-flow',
  'bd-py-bug-hunt-branch': 'python-control-flow',
  'bd-py-loops': 'python-control-flow',
  'bd-py-functions': 'functions-and-scope',
  'bd-py-lists': 'arrays-and-loops',
  'bd-py-dicts': 'objects-and-maps',
  'bd-py-files': 'files-and-errors',
  'bd-py-oop-intro': 'python-classes-and-objects',
  'bd-py-while-until': 'python-control-flow',
  'bd-py-strings': 'strings-and-text',
  'bd-py-files-missing': 'files-and-errors',
  'bd-py-classes': 'python-classes-and-objects'
};
const PRACTICE_KINDS = ['predict', 'trace', 'debug', 'explain', 'extend'];
const SLUG = /^[a-z][a-z0-9-]*$/;

function pythonCommand() {
  const candidates = process.platform === 'win32' ? ['python', 'py', 'python3'] : ['python3', 'python'];
  for (const candidate of candidates) {
    const probe = spawnSync(candidate, ['--version'], { encoding: 'utf8' });
    if (!probe.error && probe.status === 0) return candidate;
  }
  return '';
}
const python = pythonCommand();

function runPython(code, input = '') {
  return spawnSync(python, ['-c', code], { encoding: 'utf8', timeout: 15000, input });
}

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
    '    print("__ERROR__")',
    ''
  ].join('\n');
  const result = runPython(script, JSON.stringify(practice.tests.map(item => item.args)));
  let values = null;
  try { values = JSON.parse(result.stdout.trim()); } catch { values = null; }
  const passedAll = result.status === 0 && Array.isArray(values)
    && values.length === practice.tests.length
    && values.every((value, index) => JSON.stringify(value) === JSON.stringify(practice.tests[index].expected));
  return { result, passedAll };
}

test('pythonContracts covers the 14 bd-python lessons with the right concepts', () => {
  assert.deepEqual(Object.keys(pythonContracts).sort(), Object.keys(EXPECTED_CONCEPTS).sort());
  for (const [lessonId, entry] of Object.entries(pythonContracts)) {
    assert.equal(entry.conceptId, EXPECTED_CONCEPTS[lessonId], `${lessonId} conceptId`);
  }
});

test('pythonContracts shapes, predictions, fixtures, practice, hints and sources are valid', () => {
  const fixtureIds = new Set();
  const practiceIds = new Set();
  const kinds = new Set();
  for (const [lessonId, entry] of Object.entries(pythonContracts)) {
    assert.equal(typeof entry.misconception, 'string', `${lessonId} misconception`);
    assert.ok(entry.misconception.trim().length > 10, `${lessonId} misconception is named`);
    assert.equal(typeof entry.counterexample, 'string', `${lessonId} counterexample`);
    assert.ok(entry.counterexample.trim().length > 10, `${lessonId} counterexample is concrete`);
    assert.equal(entry.reviewed, '2026-12-20', `${lessonId} reviewed date`);
    assert.ok(entry.source && typeof entry.source.title === 'string' && entry.source.title.trim(), `${lessonId} source title`);
    const sourceUrl = new URL(entry.source.url);
    assert.equal(sourceUrl.protocol, 'https:', `${lessonId} source is https`);

    assert.ok(entry.prediction && typeof entry.prediction === 'object', `${lessonId} prediction object`);
    assert.ok(['choice', 'output', 'line'].includes(entry.prediction.kind), `${lessonId} prediction kind`);
    assert.ok(entry.prediction.prompt && entry.prediction.explanation, `${lessonId} prediction prompt and explanation`);
    const lock = createPredictionLock({
      ...entry.prediction,
      id: `${lessonId}::predict`,
      lessonId,
      conceptId: entry.conceptId
    });
    assert.equal(lock.ok, true, `${lessonId} prediction is valid: ${JSON.stringify(lock.issues)}`);
    assert.equal(lock.lock.conceptId, entry.conceptId, `${lessonId} prediction concept`);
    if (entry.prediction.kind === 'choice') {
      assert.ok(Array.isArray(entry.prediction.options) && entry.prediction.options.length >= 2, `${lessonId} prediction options`);
      assert.equal(new Set(entry.prediction.options).size, entry.prediction.options.length, `${lessonId} unique prediction options`);
      assert.ok(Number.isInteger(entry.prediction.answer) && entry.prediction.answer >= 0 && entry.prediction.answer < entry.prediction.options.length, `${lessonId} prediction answer index`);
    } else {
      assert.equal(typeof entry.prediction.answer, 'string', `${lessonId} prediction answer text`);
      assert.ok(entry.prediction.answer.trim(), `${lessonId} prediction answer is not empty`);
    }

    assert.ok(Array.isArray(entry.traceFixtures) && entry.traceFixtures.length === 1, `${lessonId} has one trace fixture`);
    for (const fixture of entry.traceFixtures) {
      assert.match(fixture.id, SLUG, `${lessonId} fixture id slug`);
      assert.match(fixture.id, /-trace$/, `${lessonId} fixture id ends in -trace`);
      assert.equal(fixtureIds.has(fixture.id), false, `${lessonId} fixture id unique: ${fixture.id}`);
      fixtureIds.add(fixture.id);
      assert.equal(fixture.conceptId, entry.conceptId, `${lessonId} fixture concept`);
      assert.equal(fixture.language, 'python', `${lessonId} fixture language`);
      assert.ok(typeof fixture.code === 'string' && fixture.code.trim(), `${lessonId} fixture code`);
      assert.equal(typeof fixture.expected.output, 'string', `${lessonId} fixture output`);
      assert.ok(Number.isInteger(fixture.expected.minSteps) && fixture.expected.minSteps >= 2, `${lessonId} fixture minSteps`);
      assert.ok(Array.isArray(fixture.expected.facts) && fixture.expected.facts.length >= 2, `${lessonId} fixture facts`);
      assert.ok(fixture.expected.facts.every(fact => typeof fact === 'string' && fact.trim()), `${lessonId} fixture facts are non-empty`);
    }

    assert.ok(Array.isArray(entry.practice) && entry.practice.length >= 1, `${lessonId} has practice`);
    for (const practice of entry.practice) {
      assert.match(practice.id, SLUG, `${lessonId} practice id slug`);
      assert.equal(practiceIds.has(practice.id), false, `${lessonId} practice id unique: ${practice.id}`);
      practiceIds.add(practice.id);
      assert.ok(PRACTICE_KINDS.includes(practice.kind), `${lessonId} practice kind allowed: ${practice.kind}`);
      kinds.add(practice.kind);
      assert.equal(practice.conceptId, entry.conceptId, `${lessonId} practice concept`);
      assert.equal(practice.language, 'python', `${lessonId} practice language`);
      assert.ok(typeof practice.prompt === 'string' && practice.prompt.trim(), `${lessonId} practice prompt`);
      assert.ok(Array.isArray(practice.hints) && practice.hints.length >= 1, `${lessonId} practice hints`);
      if (practice.kind === 'predict') {
        const hasOptions = Array.isArray(practice.options) && practice.options.length >= 2
          && new Set(practice.options).size === practice.options.length
          && practice.options.every(option => typeof option === 'string' && option.trim());
        const hasAnswerText = typeof practice.answer === 'string' && practice.answer.trim();
        assert.ok(hasOptions || hasAnswerText, `${lessonId} predict practice has options or answer`);
        if (hasOptions) {
          assert.ok(Number.isInteger(practice.answer) && practice.answer >= 0 && practice.answer < practice.options.length, `${lessonId} predict practice answer index`);
        }
      } else if (practice.kind === 'trace' || practice.kind === 'explain') {
        assert.ok(typeof practice.answer === 'string' && practice.answer.trim(), `${lessonId} ${practice.kind} practice answer text`);
      } else {
        assert.ok(typeof practice.starter === 'string' && practice.starter.trim(), `${lessonId} ${practice.kind} starter`);
        assert.ok(typeof practice.solution === 'string' && practice.solution.trim(), `${lessonId} ${practice.kind} solution`);
        assert.ok(Array.isArray(practice.tests) && practice.tests.length >= 1 && practice.tests.length <= 3, `${lessonId} ${practice.kind} tests`);
        for (const item of practice.tests) {
          assert.ok(Array.isArray(item.args), `${lessonId} ${practice.kind} test args array`);
          assert.ok(Object.hasOwn(item, 'expected'), `${lessonId} ${practice.kind} test expected`);
        }
      }
    }

    assert.ok(Array.isArray(entry.hints) && entry.hints.length === 3, `${lessonId} has three hints`);
    assert.deepEqual(entry.hints.map(hint => hint.level), [1, 2, 3], `${lessonId} hint levels 1, 2, 3`);
    for (const hint of entry.hints) {
      assert.ok(typeof hint.text === 'string' && hint.text.trim(), `${lessonId} hint text`);
      assert.ok(typeof hint.evidence === 'string' && hint.evidence.trim(), `${lessonId} hint evidence`);
    }
  }
  for (const kind of PRACTICE_KINDS) assert.ok(kinds.has(kind), `file includes at least one ${kind} practice item`);
});

test('pythonContracts trace fixtures match Python stdout and minSteps is positive', { skip: !python ? 'no Python runtime found' : false }, () => {
  for (const [lessonId, entry] of Object.entries(pythonContracts)) {
    for (const fixture of entry.traceFixtures) {
      const result = runPython(fixture.code);
      assert.equal(result.status, 0, `${lessonId} fixture fails: ${result.stderr.slice(0, 300)}`);
      const stdout = result.stdout.replace(/\r\n/g, '\n').replace(/\n$/, '');
      assert.equal(stdout, fixture.expected.output, `${lessonId} fixture output`);
    }
  }
});

test('pythonContracts debug and extend solutions pass their tests while starters fail', { skip: !python ? 'no Python runtime found' : false }, () => {
  let checked = 0;
  for (const [lessonId, entry] of Object.entries(pythonContracts)) {
    for (const practice of entry.practice) {
      if (practice.kind !== 'debug' && practice.kind !== 'extend') continue;
      checked += 1;
      assert.ok(functionNameOf(practice.solution), `${lessonId} ${practice.id} defines a top-level function`);
      const solution = runPracticeCases(practice);
      assert.equal(solution.passedAll, true, `${lessonId} ${practice.id} solution must pass all tests (status ${solution.result.status}, stdout ${solution.result.stdout.slice(0, 200)}, stderr ${solution.result.stderr.slice(0, 200)})`);
      const starter = runPracticeCases({ ...practice, solution: practice.starter });
      assert.equal(starter.passedAll, false, `${lessonId} ${practice.id} starter must not pass all tests`);
    }
  }
  assert.ok(checked >= 2, 'at least two debug/extend items execute');
});
