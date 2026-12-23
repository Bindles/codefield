import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';

import {
  PRACTICE_HARNESS_LANGUAGES,
  PRACTICE_HARNESS_MARKER,
  buildPracticeHarness,
  parsePracticeHarnessOutput,
  practiceHarnessSupport
} from '../app/practice-harness.js';

const sumItem = {
  kind: 'write',
  language: 'python',
  starter: 'def sum_all(values):\n    pass\n',
  solution: 'def sum_all(values):\n    total = 0\n    for value in values:\n        total += value\n    return total\n',
  tests: [
    { args: [[1, 2, 3]], expected: 6 },
    { args: [[]], expected: 0 }
  ]
};

const jsSumItem = {
  kind: 'write',
  language: 'javascript',
  starter: 'function sumAll(values) {\n  \n}\n',
  solution: 'function sumAll(values) {\n  return values.reduce((total, value) => total + value, 0);\n}\n',
  tests: [
    { args: [[1, 2, 3]], expected: 6 },
    { args: [[]], expected: 0 }
  ]
};

const outputWith = value => `${PRACTICE_HARNESS_MARKER}${JSON.stringify(value)}`;

function runNode(source) {
  const result = spawnSync(process.execPath, ['-'], { input: source, encoding: 'utf8', timeout: 15000 });
  if (result.error) throw result.error;
  return { status: result.status, stdout: result.stdout || '', stderr: result.stderr || '' };
}

function pythonCommand() {
  for (const candidate of ['python', 'python3']) {
    try {
      const result = spawnSync(candidate, ['--version'], { encoding: 'utf8', timeout: 5000 });
      if (result.status === 0) return candidate;
    } catch {}
  }
  return '';
}

function runPython(command, source) {
  const result = spawnSync(command, ['-'], { input: source, encoding: 'utf8', timeout: 15000 });
  if (result.error) throw result.error;
  return { status: result.status, stdout: result.stdout || '', stderr: result.stderr || '' };
}

test('practiceHarnessSupport accepts tested Python code tasks and rejects other items', () => {
  assert.deepEqual(practiceHarnessSupport(sumItem), {
    supported: true,
    language: 'python',
    testCount: 2,
    reason: ''
  });
  for (const kind of ['write', 'debug', 'extend']) {
    assert.equal(practiceHarnessSupport({ ...sumItem, kind }).supported, true, kind);
  }
  assert.equal(practiceHarnessSupport({ ...sumItem, kind: 'explain' }).supported, false);
  assert.equal(practiceHarnessSupport({ ...sumItem, kind: 'predict' }).supported, false);
  assert.equal(practiceHarnessSupport({ ...sumItem, language: 'ruby' }).supported, false);
  assert.match(practiceHarnessSupport({ ...sumItem, language: 'ruby' }).reason, /not available/i);
  assert.equal(practiceHarnessSupport({ ...sumItem, tests: [] }).supported, false);
  assert.match(practiceHarnessSupport({ ...sumItem, tests: [] }).reason, /no test cases/i);
  assert.equal(practiceHarnessSupport({ ...sumItem, tests: [{ args: [[1]], expected: 1 }, { args: 'bad' }] }).testCount, 1);
  assert.ok(PRACTICE_HARNESS_LANGUAGES.includes('python'));
  assert.ok(PRACTICE_HARNESS_LANGUAGES.includes('javascript'));
  assert.equal(typeof PRACTICE_HARNESS_MARKER, 'string');
  assert.ok(PRACTICE_HARNESS_MARKER.length > 10);
});

test('buildPracticeHarness rejects unsupported items, missing functions, and bad tests', () => {
  assert.equal(buildPracticeHarness({ ...sumItem, kind: 'explain' }, sumItem.solution).ok, false);
  assert.equal(buildPracticeHarness({ ...sumItem, language: 'ruby' }, sumItem.solution).ok, false);
  const noTests = buildPracticeHarness({ ...sumItem, tests: [] }, sumItem.solution);
  assert.equal(noTests.ok, false);
  assert.match(noTests.error, /no test cases/i);
  const noFunction = buildPracticeHarness({ ...sumItem, starter: 'x = 1', solution: 'y = 2' }, 'z = 3');
  assert.equal(noFunction.ok, false);
  assert.match(noFunction.error, /Could not find a Python function/);
  const cyclic = {};
  cyclic.self = cyclic;
  const badTests = buildPracticeHarness({ ...sumItem, tests: [{ args: [cyclic], expected: 1 }] }, sumItem.solution);
  assert.equal(badTests.ok, false);
  assert.match(badTests.error, /JSON values/);
});

test('buildPracticeHarness prefers the authored function name and uses top-level learner code as fallback', () => {
  const renamed = buildPracticeHarness(sumItem, 'def custom(values):\n    return 6\n');
  assert.equal(renamed.ok, true);
  assert.match(renamed.source, /_cf_value = sum_all\(\*_cf_case\["args"\]\)/);
  assert.doesNotMatch(renamed.source, /_cf_value = custom/);
  const fromSolution = buildPracticeHarness({ ...sumItem, starter: 'x = 1' }, 'x = 2\n');
  assert.equal(fromSolution.ok, true);
  assert.match(fromSolution.source, /_cf_value = sum_all\(\*_cf_case\["args"\]\)/);
  const fromCode = buildPracticeHarness({ ...sumItem, starter: 'x = 1', solution: 'y = 2' }, 'def custom(values):\n    return 6\n');
  assert.equal(fromCode.ok, true);
  assert.match(fromCode.source, /_cf_value = custom\(\*_cf_case\["args"\]\)/);
  const nestedOnly = buildPracticeHarness({ ...sumItem, starter: 'x = 1', solution: 'y = 2' }, '    def inner():\n        return 1\n');
  assert.equal(nestedOnly.ok, false, 'an indented helper is not a target function');
  assert.match(fromCode.source, new RegExp(PRACTICE_HARNESS_MARKER));
  assert.equal(fromCode.testCount, 2);
  assert.equal(fromCode.language, 'python');
  assert.equal(fromCode.error, '');
});

test('parsePracticeHarnessOutput reads the last marker line and counts results', () => {
  const output = [
    'debug print',
    `${PRACTICE_HARNESS_MARKER}{"results":[{"index":0,"pass":true,"actual":"6","error":""}]}`,
    'more output',
    outputWith({
      results: [
        { index: 0, pass: true, actual: '6', error: '' },
        { index: 1, pass: false, actual: 'null', error: '' },
        { index: 2, pass: false, actual: '', error: 'ZeroDivisionError: division by zero' }
      ]
    }),
    ''
  ].join('\n');
  const parsed = parsePracticeHarnessOutput(output, { testCount: 3 });
  assert.equal(parsed.parsed, true);
  assert.equal(parsed.passed, 1);
  assert.equal(parsed.total, 3);
  assert.equal(parsed.allPassed, false);
  assert.equal(parsed.error, '');
  assert.deepEqual(parsed.results[0], { index: 0, pass: true, actual: '6', error: '' });
  assert.deepEqual(parsed.results[2], { index: 2, pass: false, actual: '', error: 'ZeroDivisionError: division by zero' });
  const all = parsePracticeHarnessOutput(outputWith({
    results: [
      { index: 0, pass: true, actual: '6', error: '' },
      { index: 1, pass: true, actual: '0', error: '' }
    ]
  }), { testCount: 2 });
  assert.equal(all.allPassed, true);
  assert.equal(all.passed, 2);
  assert.equal(parsePracticeHarnessOutput('', { testCount: 2 }).parsed, false);
  assert.equal(parsePracticeHarnessOutput('done', { testCount: 2 }).parsed, false);
});

test('parsePracticeHarnessOutput rejects malformed, empty, and mismatched result lines', () => {
  const malformed = parsePracticeHarnessOutput(`${PRACTICE_HARNESS_MARKER}{not json`, { testCount: 1 });
  assert.equal(malformed.parsed, false);
  assert.match(malformed.error, /valid JSON/);
  const noResults = parsePracticeHarnessOutput(outputWith({ passed: 1 }), { testCount: 1 });
  assert.equal(noResults.parsed, false);
  assert.match(noResults.error, /results array/);
  const mismatched = parsePracticeHarnessOutput(outputWith({
    results: [{ index: 0, pass: true, actual: '1', error: '' }]
  }), { testCount: 2 });
  assert.equal(mismatched.parsed, false);
  assert.match(mismatched.error, /Expected 2 test results, got 1/);
  const empty = parsePracticeHarnessOutput(outputWith({ results: [] }));
  assert.equal(empty.parsed, true);
  assert.equal(empty.total, 0);
  assert.equal(empty.allPassed, false);
});

test('parsePracticeHarnessOutput normalizes entries and bounds text', () => {
  const long = 'x'.repeat(500);
  const parsed = parsePracticeHarnessOutput(outputWith({
    results: [
      { index: 0, pass: true, actual: long, error: 'ignored error text' },
      { index: -1, pass: 'yes', actual: 12, error: long },
      { index: 2, pass: true, actual: null, error: '' }
    ]
  }));
  assert.equal(parsed.parsed, true);
  assert.equal(parsed.passed, 1);
  assert.equal(parsed.results[0].pass, false, 'an entry with an error never passes');
  assert.equal(parsed.results[0].actual.length, 200);
  assert.equal(parsed.results[0].error, 'ignored error text');
  assert.equal(parsed.results[1].index, 1, 'bad index falls back to position');
  assert.equal(parsed.results[1].pass, false);
  assert.equal(parsed.results[1].actual, '12');
  assert.equal(parsed.results[1].error.length, 300);
  assert.equal(parsed.results[2].actual, '');
});

test('practiceHarnessSupport accepts tested JavaScript write, debug and extend tasks', () => {
  assert.deepEqual(practiceHarnessSupport(jsSumItem), {
    supported: true,
    language: 'javascript',
    testCount: 2,
    reason: ''
  });
  for (const kind of ['write', 'debug', 'extend']) {
    assert.equal(practiceHarnessSupport({ ...jsSumItem, kind }).supported, true, kind);
  }
  assert.equal(practiceHarnessSupport({ ...jsSumItem, kind: 'explain' }).supported, false);
  assert.equal(practiceHarnessSupport({ ...jsSumItem, tests: [] }).supported, false);
});

test('buildPracticeHarness finds the JavaScript target function from authored or learner code', () => {
  const harness = buildPracticeHarness(jsSumItem, jsSumItem.solution);
  assert.equal(harness.ok, true);
  assert.equal(harness.language, 'javascript');
  assert.equal(harness.testCount, 2);
  assert.equal(harness.error, '');
  assert.match(harness.source, /_cf_value = sumAll\(\.\.\._cf_case\.args\)/);
  assert.match(harness.source, new RegExp(PRACTICE_HARNESS_MARKER));

  const arrow = buildPracticeHarness({ ...jsSumItem, starter: 'const x = 1;', solution: 'const y = 2;' }, 'const sumAll = (values) => values.reduce((total, value) => total + value, 0);\n');
  assert.equal(arrow.ok, true);
  assert.match(arrow.source, /_cf_value = sumAll\(\.\.\._cf_case\.args\)/);
  const fromSolution = buildPracticeHarness({ ...jsSumItem, starter: 'const x = 1;' }, '');
  assert.equal(fromSolution.ok, true);
  assert.match(fromSolution.source, /_cf_value = sumAll\(\.\.\._cf_case\.args\)/);
  const nestedOnly = buildPracticeHarness({ ...jsSumItem, starter: 'const x = 1;', solution: 'const y = 2;' }, '  function inner() {\n    return 1;\n  }\n');
  assert.equal(nestedOnly.ok, false, 'an indented helper is not a target function');
  const missing = buildPracticeHarness({ ...jsSumItem, starter: 'const x = 1;', solution: 'const y = 2;' }, 'console.log(1);\n');
  assert.equal(missing.ok, false);
  assert.match(missing.error, /Could not find a JavaScript function/);
});

const python = pythonCommand();

test('real Python: solution passes all tests, buggy starter fails, and exceptions are captured', { skip: !python }, () => {
  const solution = buildPracticeHarness(sumItem, sumItem.solution);
  assert.equal(solution.ok, true);
  const passedRun = runPython(python, solution.source);
  assert.equal(passedRun.status, 0, passedRun.stderr);
  const passed = parsePracticeHarnessOutput(passedRun.stdout, { testCount: 2 });
  assert.equal(passed.parsed, true, passedRun.stdout);
  assert.equal(passed.passed, 2);
  assert.equal(passed.allPassed, true);
  assert.deepEqual(passed.results.map(result => result.actual), ['6', '0']);

  const starter = buildPracticeHarness(sumItem, sumItem.starter);
  const starterRun = runPython(python, starter.source);
  assert.equal(starterRun.status, 0, starterRun.stderr);
  const failed = parsePracticeHarnessOutput(starterRun.stdout, { testCount: 2 });
  assert.equal(failed.parsed, true);
  assert.equal(failed.passed, 0);
  assert.equal(failed.allPassed, false);
  assert.deepEqual(failed.results.map(result => result.pass), [false, false]);

  const thrown = buildPracticeHarness(sumItem, 'def sum_all(values):\n    raise ValueError("bad input")\n');
  const thrownRun = runPython(python, thrown.source);
  assert.equal(thrownRun.status, 0, thrownRun.stderr);
  const errors = parsePracticeHarnessOutput(thrownRun.stdout, { testCount: 2 });
  assert.equal(errors.parsed, true);
  assert.equal(errors.passed, 0);
  assert.match(errors.results[0].error, /^ValueError: bad input/);
});

test('real Python: a helper before the target does not change which function is tested', { skip: !python }, () => {
  const item = {
    kind: 'write',
    language: 'python',
    starter: 'def top_word(counts):\n    pass\n',
    solution: 'def top_word(counts):\n    if not counts:\n        return ""\n    return sorted(counts.items(), key=lambda item: (-item[1], item[0]))[0][0]\n',
    tests: [
      { args: [{ the: 2, whale: 1 }], expected: 'the' },
      { args: [{ b: 2, a: 2 }], expected: 'a' },
      { args: [{}], expected: '' }
    ]
  };
  const code = [
    'def sort_key(item):',
    '    return (-item[1], item[0])',
    '',
    'def top_word(counts):',
    '    if not counts:',
    '        return ""',
    '    return sorted(counts.items(), key=sort_key)[0][0]',
    ''
  ].join('\n');
  const harness = buildPracticeHarness(item, code);
  assert.equal(harness.ok, true);
  assert.match(harness.source, /_cf_value = top_word\(\*_cf_case\["args"\]\)/);
  assert.doesNotMatch(harness.source, /_cf_value = sort_key/);
  const run = runPython(python, harness.source);
  assert.equal(run.status, 0, run.stderr);
  const parsed = parsePracticeHarnessOutput(run.stdout, { testCount: 3 });
  assert.equal(parsed.parsed, true);
  assert.equal(parsed.passed, 3);
  assert.equal(parsed.allPassed, true);
});

test('real Python: booleans compare strictly against numbers in JSON test values', { skip: !python }, () => {
  const item = {
    kind: 'write',
    language: 'python',
    starter: 'def value(index):\n    pass\n',
    tests: [
      { args: [0], expected: 1 },
      { args: [1], expected: true },
      { args: [2], expected: [1] },
      { args: [3], expected: { ok: 1 } },
      { args: [4], expected: true }
    ]
  };
  const code = [
    'def value(index):',
    '    if index == 0:',
    '        return True',
    '    if index == 1:',
    '        return 1',
    '    if index == 2:',
    '        return [True]',
    '    if index == 3:',
    '        return {"ok": True}',
    '    return True',
    ''
  ].join('\n');
  const harness = buildPracticeHarness(item, code);
  assert.equal(harness.ok, true);
  const run = runPython(python, harness.source);
  assert.equal(run.status, 0, run.stderr);
  const parsed = parsePracticeHarnessOutput(run.stdout, { testCount: 5 });
  assert.equal(parsed.parsed, true);
  assert.equal(parsed.passed, 1, JSON.stringify(parsed.results));
  assert.deepEqual(parsed.results.map(result => result.pass), [false, false, false, false, true]);
});

test('real JavaScript: solution passes, buggy starter fails, exceptions are captured and noisy output is tolerated', () => {
  const solution = buildPracticeHarness(jsSumItem, jsSumItem.solution);
  assert.equal(solution.ok, true);
  const passedRun = runNode(solution.source);
  assert.equal(passedRun.status, 0, passedRun.stderr);
  const passed = parsePracticeHarnessOutput(passedRun.stdout, { testCount: 2 });
  assert.equal(passed.parsed, true, passedRun.stdout);
  assert.equal(passed.passed, 2);
  assert.equal(passed.allPassed, true);
  assert.deepEqual(passed.results.map(result => result.actual), ['6', '0']);

  const starter = buildPracticeHarness(jsSumItem, jsSumItem.starter);
  const starterRun = runNode(starter.source);
  assert.equal(starterRun.status, 0, starterRun.stderr);
  const failed = parsePracticeHarnessOutput(starterRun.stdout, { testCount: 2 });
  assert.equal(failed.parsed, true);
  assert.equal(failed.passed, 0);
  assert.equal(failed.allPassed, false);
  assert.deepEqual(failed.results.map(result => result.pass), [false, false]);

  const thrown = buildPracticeHarness(jsSumItem, 'function sumAll(values) {\n  throw new TypeError("bad input");\n}\n');
  const thrownRun = runNode(thrown.source);
  assert.equal(thrownRun.status, 0, thrownRun.stderr);
  const errors = parsePracticeHarnessOutput(thrownRun.stdout, { testCount: 2 });
  assert.equal(errors.parsed, true);
  assert.equal(errors.passed, 0);
  assert.match(errors.results[0].error, /^TypeError: bad input/);

  const noisy = buildPracticeHarness(jsSumItem, `${jsSumItem.solution}console.log("debug output");\nconsole.log({nested: [1, 2]});\n`);
  const noisyRun = runNode(noisy.source);
  assert.equal(noisyRun.status, 0, noisyRun.stderr);
  assert.match(noisyRun.stdout, /debug output/);
  const noisyParsed = parsePracticeHarnessOutput(noisyRun.stdout, { testCount: 2 });
  assert.equal(noisyParsed.parsed, true);
  assert.equal(noisyParsed.allPassed, true);
});

test('real JavaScript: strict values and key-order-free objects compare correctly', () => {
  const item = {
    kind: 'debug',
    language: 'javascript',
    starter: 'function value(index) {\n  \n}\n',
    tests: [
      { args: [0], expected: 1 },
      { args: [1], expected: true },
      { args: [2], expected: [1] },
      { args: [3], expected: { ok: 1 } },
      { args: [4], expected: true },
      { args: [5], expected: { b: 2, a: 1 } }
    ]
  };
  const code = [
    'function value(index) {',
    '  if (index === 0) return true;',
    '  if (index === 1) return 1;',
    '  if (index === 2) return [true];',
    '  if (index === 3) return { ok: true };',
    '  if (index === 5) return { a: 1, b: 2 };',
    '  return true;',
    '}',
    ''
  ].join('\n');
  const harness = buildPracticeHarness(item, code);
  assert.equal(harness.ok, true);
  const run = runNode(harness.source);
  assert.equal(run.status, 0, run.stderr);
  const parsed = parsePracticeHarnessOutput(run.stdout, { testCount: 6 });
  assert.equal(parsed.parsed, true);
  assert.equal(parsed.passed, 2, JSON.stringify(parsed.results));
  assert.deepEqual(parsed.results.map(result => result.pass), [false, false, false, false, true, true]);
});

test('real Python: learner prints do not hide the marker and dict/list expectations compare', { skip: !python }, () => {
  const item = {
    kind: 'debug',
    language: 'python',
    starter: 'def top_word(counts):\n    pass\n',
    solution: 'def top_word(counts):\n    if not counts:\n        return ""\n    return sorted(counts.items(), key=lambda item: (-item[1], item[0]))[0][0]\n',
    tests: [
      { args: [{ the: 2, whale: 1 }], expected: 'the' },
      { args: [{ b: 2, a: 2 }], expected: 'a' },
      { args: [{}], expected: '' }
    ]
  };
  const harness = buildPracticeHarness(item, `${item.solution}\nprint("debug output")\nprint({"nested": [1, 2]})\n`);
  assert.equal(harness.ok, true);
  const run = runPython(python, harness.source);
  assert.equal(run.status, 0, run.stderr);
  assert.match(run.stdout, /debug output/);
  assert.match(run.stdout, /nested/);
  const parsed = parsePracticeHarnessOutput(run.stdout, { testCount: 3 });
  assert.equal(parsed.parsed, true);
  assert.equal(parsed.allPassed, true);
  assert.equal(parsed.passed, 3);
});
