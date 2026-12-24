import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { trackContracts } from '../app/content/bootdev/contract-tracks.js';
import { createPredictionLock } from '../app/prediction-lock.js';
import { getConcept } from '../app/learning-graph.js';
import { recordExecution } from '../app/record-trace.js';
import { inferEntryName } from '../src/trace-normalize.js';
import { createExecute, goCommand, pythonCommand, sqlFactory } from './helpers/bootdev-native.js';

const expectedConcepts = {
  'bd-linux-files': 'shell-and-files',
  'bd-linux-pipes': 'shell-and-files',
  'bd-linux-permissions': 'shell-and-files',
  'bd-linux-find': 'shell-and-files',
  'bd-linux-packages': 'shell-and-files',
  'bd-git-commit': 'git-commits-branches-merges',
  'bd-git-branch': 'git-commits-branches-merges',
  'bd-git-merge': 'git-commits-branches-merges',
  'bd-models-stack': 'memory-and-ownership',
  'bd-models-references': 'aliasing-and-references',
  'bd-debug-errors': 'tracing-state',
  'bd-debug-reproduce': 'debugging-with-tests',
  'bd-go-basics': 'go-types-and-errors',
  'bd-go-errors': 'go-types-and-errors',
  'bd-go-concurrency': 'concurrency-and-races',
  'bd-sql-relations': 'sql-tables-and-keys',
  'bd-sql-where': 'sql-select-filter-sort',
  'bd-sql-join': 'sql-joins-and-aggregation',
  'bd-sql-payments': 'sql-tables-and-keys',
  'bd-sql-indexes': 'sql-null-cte-indexes'
};

const trackLessons = {
  'bd-linux': ['bd-linux-files', 'bd-linux-pipes', 'bd-linux-permissions', 'bd-linux-find', 'bd-linux-packages'],
  'bd-git': ['bd-git-commit', 'bd-git-branch', 'bd-git-merge'],
  'bd-models': ['bd-models-stack', 'bd-models-references'],
  'bd-debug': ['bd-debug-errors', 'bd-debug-reproduce'],
  'bd-go': ['bd-go-basics', 'bd-go-errors', 'bd-go-concurrency'],
  'bd-sql': ['bd-sql-relations', 'bd-sql-where', 'bd-sql-join', 'bd-sql-payments', 'bd-sql-indexes']
};

const requiredKinds = ['predict', 'trace', 'debug', 'explain', 'extend'];
const allowedKinds = new Set(requiredKinds);
const slug = /^[a-z][a-z0-9-]*$/;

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

function runPython(code) {
  return spawnSync(python, ['-c', code], { encoding: 'utf8', timeout: 15000 });
}

function functionName(code, label) {
  const match = /^def[ \t]+([A-Za-z_][A-Za-z0-9_]*)[ \t]*\(/m.exec(String(code || ''));
  assert.ok(match, `${label} must define a top-level Python function`);
  return match[1];
}

function runPracticeCases(code, tests, label) {
  const name = functionName(code, label);
  const script = [
    code,
    'import contextlib, io, json',
    `cases = json.loads(${JSON.stringify(JSON.stringify(tests))})`,
    `fn = ${name}`,
    'out = []',
    'for case in cases:',
    '    buffer = io.StringIO()',
    '    try:',
    '        with contextlib.redirect_stdout(buffer):',
    '            value = fn(*case["args"])',
    '        out.append({"ok": True, "value": value})',
    '    except Exception as error:',
    '        out.append({"ok": False, "error": type(error).__name__})',
    'print("RESULT:" + json.dumps(out))'
  ].join('\n');
  const result = runPython(script);
  assert.equal(result.status, 0, `${label} crashed: ${result.stderr.slice(0, 300)}`);
  const line = result.stdout.split(/\r?\n/).filter(item => item.startsWith('RESULT:')).pop();
  assert.ok(line, `${label} did not print a result line: ${result.stdout.slice(0, 300)}`);
  return JSON.parse(line.slice('RESULT:'.length));
}

test('trackContracts covers the 20 non-Python-track lessons with the authored concepts', () => {
  assert.deepEqual(Object.keys(trackContracts).sort(), Object.keys(expectedConcepts).sort());
  assert.equal(Object.keys(trackContracts).length, 20);
  for (const [lessonId, expected] of Object.entries(expectedConcepts)) {
    const entry = trackContracts[lessonId];
    assert.equal(entry.conceptId, expected, `${lessonId} conceptId`);
    assert.ok(getConcept(entry.conceptId), `${lessonId} concept must exist in the learning graph`);
  }
});

test('each lesson contract has a valid prediction, trace fixture, hints, misconception, and source', () => {
  const fixtureIds = new Set();
  for (const [lessonId, entry] of Object.entries(trackContracts)) {
    const prediction = entry.prediction;
    assert.ok(prediction && typeof prediction === 'object', `${lessonId} prediction`);
    assert.equal(prediction.conceptId, entry.conceptId, `${lessonId} prediction conceptId`);
    assert.ok(prediction.prompt && prediction.prompt.trim().length > 5, `${lessonId} prediction prompt`);
    assert.ok(prediction.explanation && prediction.explanation.trim().length > 5, `${lessonId} prediction explanation`);
    const lock = createPredictionLock({ ...prediction, id: `${lessonId}::predict`, lessonId });
    assert.equal(lock.ok, true, `${lessonId} prediction lock: ${lock.issues.map(item => `${item.path} ${item.message}`).join('; ')}`);
    assert.equal(lock.lock.conceptId, entry.conceptId);

    assert.equal(Array.isArray(entry.traceFixtures), true, `${lessonId} traceFixtures`);
    assert.equal(entry.traceFixtures.length, 1, `${lessonId} needs exactly one trace fixture`);
    const fixture = entry.traceFixtures[0];
    assert.match(fixture.id, slug, `${lessonId} fixture id`);
    assert.ok(fixture.id.endsWith('-trace'), `${lessonId} fixture id should end in -trace`);
    assert.ok(!fixtureIds.has(fixture.id), `${lessonId} fixture id must be unique`);
    fixtureIds.add(fixture.id);
    assert.equal(fixture.conceptId, entry.conceptId, `${lessonId} fixture conceptId`);
    assert.equal(fixture.language, expectedFixtureLanguage(lessonId), `${lessonId} fixture language`);
    assert.ok(fixture.code && fixture.code.trim(), `${lessonId} fixture code`);
    assert.equal(typeof fixture.expected.output, 'string', `${lessonId} fixture output`);
    assert.ok(fixture.expected.output.length > 0, `${lessonId} fixture output must not be empty`);
    assert.ok(Number.isInteger(fixture.expected.minSteps) && fixture.expected.minSteps >= 2, `${lessonId} fixture minSteps`);
    assert.ok(Array.isArray(fixture.expected.facts) && fixture.expected.facts.length >= 2, `${lessonId} fixture facts`);
    for (const fact of fixture.expected.facts) assert.ok(typeof fact === 'string' && fact.trim().length > 5, `${lessonId} fixture fact`);

    assert.equal(Array.isArray(entry.hints), true, `${lessonId} hints`);
    assert.deepEqual(entry.hints.map(item => item.level), [1, 2, 3], `${lessonId} hint levels`);
    for (const hint of entry.hints) {
      assert.ok(hint.text && hint.text.trim().length > 5, `${lessonId} hint text`);
      assert.ok(hint.evidence && hint.evidence.trim().length > 5, `${lessonId} hint evidence`);
    }

    assert.ok(typeof entry.misconception === 'string' && entry.misconception.trim().length > 10, `${lessonId} misconception`);
    assert.ok(typeof entry.counterexample === 'string' && entry.counterexample.trim().length > 10, `${lessonId} counterexample`);
    assert.ok(entry.source && typeof entry.source === 'object', `${lessonId} source`);
    assert.ok(typeof entry.source.title === 'string' && entry.source.title.trim().length > 3, `${lessonId} source title`);
    assert.match(entry.source.url, /^https:\/\/[^\s]+$/, `${lessonId} source url must be https`);
    assert.equal(entry.reviewed, '2026-12-20', `${lessonId} reviewed date`);
  }
});

test('every lesson has practice, every track covers all five required kinds, and practice shapes are valid', () => {
  const practiceIds = new Set();
  for (const [trackId, lessonIds] of Object.entries(trackLessons)) {
    const kinds = new Set();
    for (const lessonId of lessonIds) {
      const entry = trackContracts[lessonId];
      assert.ok(entry, `${trackId} missing lesson ${lessonId}`);
      assert.ok(Array.isArray(entry.practice) && entry.practice.length >= 1, `${lessonId} needs at least one practice item`);
      for (const item of entry.practice) {
        assert.match(item.id, slug, `${lessonId} practice id`);
        assert.ok(!practiceIds.has(item.id), `duplicate practice id ${item.id}`);
        practiceIds.add(item.id);
        assert.ok(allowedKinds.has(item.kind), `${lessonId} practice kind ${item.kind}`);
        assert.equal(item.conceptId, entry.conceptId, `${lessonId} practice conceptId`);
        assert.ok(item.prompt && item.prompt.trim().length > 5, `${lessonId} practice prompt`);
        assert.ok(Array.isArray(item.hints) && item.hints.length >= 1, `${lessonId} practice hints`);
        assert.ok(item.hints.every(hint => typeof hint === 'string' && hint.trim()), `${lessonId} practice hint text`);
        assert.equal(typeof item.starter, 'string', `${lessonId} practice starter`);
        assert.equal(typeof item.solution, 'string', `${lessonId} practice solution`);
        kinds.add(item.kind);

        if (item.kind === 'predict') {
          assert.ok(Array.isArray(item.options) && item.options.length >= 2, `${item.id} needs 2+ options`);
          assert.equal(new Set(item.options).size, item.options.length, `${item.id} options must be unique`);
          assert.ok(item.options.every(option => typeof option === 'string' && option.trim()), `${item.id} option text`);
          assert.ok(Number.isInteger(item.answer) && item.answer >= 0 && item.answer < item.options.length, `${item.id} answer index`);
        } else if (item.kind === 'trace' || item.kind === 'explain') {
          assert.ok(typeof item.answer === 'string' && item.answer.trim().length > 0, `${item.id} needs an answer`);
          if (item.kind === 'explain') assert.ok(Array.isArray(item.rubric) && item.rubric.length >= 1, `${item.id} explain rubric`);
        } else {
          assert.equal(item.language, 'python', `${item.id} debug/extend must run as Python`);
          assert.ok(item.starter.trim() && item.solution.trim(), `${item.id} needs starter and solution`);
          assert.notEqual(item.starter, item.solution, `${item.id} starter and solution must differ`);
          assert.ok(Array.isArray(item.tests) && item.tests.length >= 1 && item.tests.length <= 3, `${item.id} tests`);
          for (const testCase of item.tests) {
            assert.ok(Array.isArray(testCase.args), `${item.id} test args`);
            assert.ok(Object.hasOwn(testCase, 'expected'), `${item.id} test expected`);
          }
        }
      }
    }
    for (const kind of requiredKinds) {
      assert.ok(kinds.has(kind), `${trackId} needs a ${kind} practice item`);
    }
  }
  assert.equal(practiceIds.size, 30);
});

const goTraceAssignments = {
  'bd-models-stack': [['left', '2'], ['right', '3'], ['sum', '5'], ['total', '5']],
  'bd-models-references': [['b', '[1 2 3]'], ['first', '9'], ['b', '[9 2 3 4]'], ['second', '7']],
  'bd-go-basics': [['count', '0'], ['total', '3'], ['total', '5'], ['final', '5']],
  'bd-go-errors': [['status', '200'], ['status', '404']],
  'bd-go-concurrency': [['workers', '3'], ['sum', '0'], ['sum', '0'], ['sum', '1'], ['sum', '5'], ['total', '5']]
};

test('every track trace fixture runs natively and matches its expected output', { skip: (!python || !go) ? 'no Python or Go runtime found' : false }, async () => {
  for (const [lessonId, entry] of Object.entries(trackContracts)) {
    const fixture = entry.traceFixtures[0];
    const result = await recordExecution(null, fixture.language, fixture.code, {
      lessonId, fixtureId: fixture.id, execute, sqlFactory
    });
    assert.equal(result.error, '', `${lessonId} trace ended with error: ${result.error}`);
    assert.equal(normalizedText(result.output), normalizedText(fixture.expected.output), `${lessonId} trace fixture output`);
    assert.ok(result.trace.steps.some(step => !['start', 'end'].includes(step.event)), `${lessonId} trace captures real execution steps`);
    assert.ok(result.trace.steps.length >= fixture.expected.minSteps, `${lessonId} trace meets minSteps ${fixture.expected.minSteps} (got ${result.trace.steps.length})`);
    if (fixture.language === 'go') {
      assert.equal(inferEntryName(fixture.code), 'main', `${lessonId} enters at main`);
      const mainLine = fixture.code.split('\n').findIndex(line => line.startsWith('func main(')) + 1;
      assert.equal(result.trace.steps[0].line, mainLine, `${lessonId} start step is on main`);
      const observed = result.trace.steps
        .filter(step => step.event === 'assignment')
        .map(step => [step.snapshot?.vars?.[0]?.name, step.snapshot?.vars?.[0]?.display]);
      assert.deepEqual(observed, goTraceAssignments[lessonId], `${lessonId} captures the Go path values`);
    }
  }
});

test('real Python: debug and extend practice separate starter from solution', { skip: !python ? 'no Python runtime found' : false }, () => {
  for (const [lessonId, entry] of Object.entries(trackContracts)) {
    for (const item of entry.practice) {
      if (item.kind !== 'debug' && item.kind !== 'extend') continue;
      const label = `${lessonId} ${item.id}`;
      const solution = runPracticeCases(item.solution, item.tests, `${label} solution`);
      assert.equal(solution.length, item.tests.length, `${label} solution result count`);
      solution.forEach((resultCase, index) => {
        assert.equal(resultCase.ok, true, `${label} solution raised ${resultCase.error || ''} on test ${index + 1}`);
        assert.deepEqual(resultCase.value, item.tests[index].expected, `${label} solution test ${index + 1}`);
      });

      const starter = runPracticeCases(item.starter, item.tests, `${label} starter`);
      assert.equal(starter.length, item.tests.length, `${label} starter result count`);
      const starterPassesAll = starter.every((resultCase, index) => resultCase.ok && JSON.stringify(resultCase.value) === JSON.stringify(item.tests[index].expected));
      assert.equal(starterPassesAll, false, `${label} starter must not pass every test`);
    }
  }
});
