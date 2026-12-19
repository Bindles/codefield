import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import {
  defineLearningPack,
  exportLearningPack,
  learningPackStats,
  readLearningPack
} from '../sdk/learning-pack/index.js';

const packPath = fileURLToPath(new URL('../examples/learning-packs/fix-it-pack.learning-pack.json', import.meta.url));
const cliPath = fileURLToPath(new URL('../tools/learning-pack.js', import.meta.url));
const raw = JSON.parse(readFileSync(packPath, 'utf8'));

const BUG_IDS = [
  'fix-off-by-one',
  'fix-wrong-branch',
  'fix-alias-mutation',
  'fix-missing-return',
  'fix-bad-boundary'
];
const REQUIRED_CONCEPTS = [
  'arrays-and-loops',
  'functions-and-scope',
  'tracing-state',
  'aliasing-and-references',
  'debugging-with-tests'
];

const PY_RUNNER = `
import json, sys
payload = json.load(sys.stdin)
results = []
for case in payload["cases"]:
    ns = {}
    try:
        exec(case["code"], ns)
        fn = ns[case["function"]]
        actual = fn(*case["args"])
        expected = case["expected"]
        ok = actual == expected
        if isinstance(actual, bool) != isinstance(expected, bool):
            ok = False
        results.append({"ok": ok, "actual": repr(actual)})
    except Exception as exc:
        results.append({"ok": False, "actual": type(exc).__name__ + ": " + str(exc)})
print(json.dumps(results))
`;

function findPython() {
  for (const candidate of ['python3', 'python']) {
    const probe = spawnSync(candidate, ['--version'], {encoding: 'utf8', timeout: 10000});
    const version = `${probe.stdout || ''}${probe.stderr || ''}`.trim();
    if (!probe.error && probe.status === 0 && /Python 3\./i.test(version)) {
      return {command: candidate, version};
    }
  }
  return null;
}

function runPython(python, script, input = null, timeout = 15000) {
  const result = spawnSync(python.command, ['-c', script], {
    input: input === null ? undefined : JSON.stringify(input),
    encoding: 'utf8',
    timeout
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(`Python exited ${result.status}\nSTDOUT:\n${result.stdout}\nSTDERR:\n${result.stderr}`);
  }
  return result.stdout;
}

function runFunctionCases(python, code, functionName, tests) {
  const payload = {
    cases: tests.map(item => ({code, function: functionName, args: item.args, expected: item.expected}))
  };
  const output = runPython(python, PY_RUNNER, payload);
  const lines = output.trim().split(/\r?\n/).filter(Boolean);
  const parsed = JSON.parse(lines.at(-1));
  assert.equal(parsed.length, tests.length, 'one Python result per test');
  return parsed;
}

test('Fix-It Pack validates as a version 2 Python pack with five debug repairs', () => {
  const pack = readLearningPack(raw);
  assert.equal(pack.format, 'open-learning-pack');
  assert.equal(pack.version, 2);
  assert.equal(pack.id, 'fix-it-pack');
  assert.equal(pack.language, 'python');
  assert.equal(pack.tutorials.length, 5);
  assert.deepEqual(pack.tutorials.map(item => item.id), BUG_IDS);
  assert.deepEqual(pack.concepts.map(item => item.id).sort(), [...REQUIRED_CONCEPTS].sort());
  assert.deepEqual(pack.review.map(item => item.tutorialId), BUG_IDS);
  assert.equal(pack.paths.length, 1);
  assert.deepEqual(pack.paths[0].tutorialIds, BUG_IDS);

  const stats = learningPackStats(pack);
  assert.equal(stats.tutorials, 5);
  assert.equal(stats.concepts, 5);
  assert.equal(stats.traceFixtures, 5);
  assert.equal(stats.practice, 5);
  assert.equal(stats.reviews, 5);
  assert.deepEqual(stats.languages, ['python']);

  for (const tutorial of pack.tutorials) {
    assert.equal(tutorial.language, 'python', tutorial.id);
    assert.ok(tutorial.conceptIds.length >= 2, `${tutorial.id} links concepts`);
    for (const conceptId of tutorial.conceptIds) {
      assert.ok(REQUIRED_CONCEPTS.includes(conceptId), `${tutorial.id} concept ${conceptId}`);
    }

    const stepTypes = tutorial.steps.map(step => step.type);
    for (const required of ['read', 'predict', 'trace', 'debug', 'explain', 'quiz']) {
      assert.ok(stepTypes.includes(required), `${tutorial.id} must include a ${required} step`);
    }
    for (const step of tutorial.steps) {
      assert.ok(step.id, `${tutorial.id} step needs an id`);
      if (step.conceptId) assert.ok(REQUIRED_CONCEPTS.includes(step.conceptId), `${tutorial.id} step concept resolves`);
    }

    const levels = [...new Set(tutorial.hints.map(hint => hint.level))].sort();
    assert.ok(levels.length >= 2, `${tutorial.id} needs at least two graduated hints`);
    assert.ok(levels.some(level => level < 4), `${tutorial.id} needs a hint below reveal`);
    assert.ok(tutorial.hints.every(hint => hint.text.length > 10), `${tutorial.id} hints carry useful text`);

    assert.equal(tutorial.practice.length >= 1, true, `${tutorial.id} needs practice`);
    const repair = tutorial.practice.find(item => item.kind === 'debug');
    assert.ok(repair, `${tutorial.id} needs a debug practice item`);
    assert.ok(repair.prompt.length > 10, `${tutorial.id} practice prompt`);
    assert.ok(repair.starter.trim().length > 0, `${tutorial.id} starter code`);
    assert.ok(repair.solution.trim().length > 0, `${tutorial.id} solution code`);
    assert.notEqual(repair.starter.trim(), repair.solution.trim(), `${tutorial.id} starter differs from solution`);
    assert.ok(repair.tests.length >= 2, `${tutorial.id} needs boundary tests`);
    assert.equal(repair.conceptId, 'debugging-with-tests');
    assert.ok(repair.hints.length >= 2, `${tutorial.id} practice needs hints`);

    assert.equal(tutorial.traceFixtures.length, 1, `${tutorial.id} has one trace fixture`);
    const fixture = tutorial.traceFixtures[0];
    assert.equal(fixture.language, 'python');
    assert.equal(typeof fixture.expected.output, 'string');
    assert.ok(fixture.expected.output.length > 0);
    assert.ok(fixture.expected.facts.length >= 2);
    assert.equal(Object.hasOwn(fixture.expected, 'steps'), false, 'no hand-written trace steps');
    assert.equal(Object.hasOwn(fixture.expected, 'trace'), false, 'no hand-written trace object');

    const sections = tutorial.sections;
    assert.ok(sections.some(section => section.type === 'code' && section.runnable === true), `${tutorial.id} has runnable code`);
    assert.ok(sections.some(section => section.type === 'quiz'), `${tutorial.id} has a quiz`);
    assert.ok(sections.some(section => section.type === 'retrieval'), `${tutorial.id} has retrieval`);
  }

  const review = pack.review.find(item => item.tutorialId === 'fix-off-by-one');
  assert.equal(review.kind, 'quiz');
  assert.equal(review.answer, 0);
  assert.ok(review.options.length >= 2);
  const openReview = pack.review.find(item => item.tutorialId === 'fix-alias-mutation');
  assert.equal(openReview.kind, 'spot-bug');
  assert.ok(openReview.answer.includes('same list') || openReview.answer.includes('list(items)'));
});

test('Fix-It Pack round-trips through validation and JSON export without losing v2 fields', () => {
  const normalized = defineLearningPack(structuredClone(raw));
  const exported = exportLearningPack(normalized);
  const again = readLearningPack(exported);
  assert.deepEqual(again, normalized);
  assert.equal(again.tutorials.length, 5);
  assert.equal(again.tutorials[0].practice[0].tests.length, 3);
  assert.equal(again.tutorials[0].traceFixtures[0].expected.output, '2');
  assert.equal(again.review.length, 5);
});

test('the learning-pack CLI validates the Fix-It Pack', () => {
  const result = spawnSync(process.execPath, [cliPath, 'validate', packPath], {encoding: 'utf8'});
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.match(result.stdout, /Fix-It Pack: Five Debug Repairs \(fix-it-pack\)/);
  assert.match(result.stdout, /5 tutorials/);
  assert.match(result.stdout, /5 practice items/);
  assert.match(result.stdout, /5 reviews/);
});

test('Fix-It Pack executes in Python: solutions pass, starters fail, and trace fixtures match real output', t => {
  const python = findPython();
  if (!python) {
    t.skip('No Python 3 runtime found; pack structure was verified without executing code.');
    return;
  }
  t.diagnostic(`Python runtime: ${python.command} (${python.version})`);
  const pack = readLearningPack(raw);

  for (const tutorial of pack.tutorials) {
    const repair = tutorial.practice.find(item => item.kind === 'debug');
    const solutionResults = runFunctionCases(python, repair.solution, functionNameOf(repair), repair.tests);
    assert.equal(solutionResults.every(item => item.ok), true, `${tutorial.id} solution passes every test: ${JSON.stringify(solutionResults)}`);

    const starterResults = runFunctionCases(python, repair.starter, functionNameOf(repair), repair.tests);
    assert.equal(starterResults.some(item => !item.ok), true, `${tutorial.id} starter must fail at least one test: ${JSON.stringify(starterResults)}`);

    const fixture = tutorial.traceFixtures[0];
    const actualOutput = runPython(python, fixture.code).trim();
    assert.equal(actualOutput, fixture.expected.output, `${tutorial.id} trace fixture output must come from a real run`);
  }

  for (const tutorial of pack.tutorials) {
    for (const section of tutorial.sections) {
      if (section.type !== 'code' || section.runnable !== true) continue;
      const result = spawnSync(python.command, ['-c', section.code], {encoding: 'utf8', timeout: 10000});
      assert.equal(result.status, 0, `${tutorial.id} code section failed: ${result.stderr || result.stdout}`);
    }
  }
});

function functionNameOf(practice) {
  const match = String(practice.solution || '').match(/^def\s+([A-Za-z_][A-Za-z0-9_]*)\s*\(/m);
  assert.ok(match, `practice ${practice.id} solution must define a Python function`);
  return match[1];
}
