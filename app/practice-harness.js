// Practice test harness contract (Codefield 2.0 lesson loop).
//
// Pure module: turns a v2 practice item with tests into runnable source for the
// existing browser runtime (Python and JavaScript), then parses the
// machine-readable result line. The learner code runs in the browser worker
// (same runtime as Learn labs); no server process or shell is used.
//
// Public contract used by app/lesson-loop.js:
//   practiceTestCases(tests) -> [{args, expected}]
//   practiceHarnessSupport(item) -> {supported, language, testCount, reason}
//   buildPracticeHarness(item, code) -> {ok, language, source, testCount, error}
//   parsePracticeHarnessOutput(output, {testCount}) ->
//     {parsed, passed, total, allPassed, results, error}
//   results[] entries: {index: number, pass: boolean, actual: string, error: string}

export const PRACTICE_HARNESS_MARKER = '__CODEFIELD_PRACTICE_RESULT__';
export const PRACTICE_HARNESS_LANGUAGES = Object.freeze(['python', 'javascript']);
export const PRACTICE_HARNESS_KINDS = Object.freeze(['write', 'debug', 'extend']);

const MAX_TESTS = 20;
const MAX_ACTUAL = 200;
const MAX_ERROR = 300;

export function practiceTestCases(value) {
  if (!Array.isArray(value)) return [];
  return value
    .filter(test => test && typeof test === 'object' && Array.isArray(test.args) && Object.hasOwn(test, 'expected'))
    .map(test => ({ args: test.args, expected: test.expected }))
    .slice(0, MAX_TESTS);
}

function validTests(item) {
  return practiceTestCases(item?.tests);
}

function boundedText(value, limit) {
  const text = typeof value === 'string' ? value : value === null || value === undefined ? '' : String(value);
  return text.slice(0, limit);
}

function pythonFunctionName(code) {
  const match = /^def[ \t]+([A-Za-z_][A-Za-z0-9_]*)[ \t]*\(/m.exec(String(code ?? ''));
  return match && /^[A-Za-z_][A-Za-z0-9_]*$/.test(match[1]) ? match[1] : '';
}

function jsFunctionName(code) {
  const text = String(code ?? '').replace(/\r\n?/g, '\n');
  const declared = /^(?:export[ \t]+)?(?:async[ \t]+)?function[ \t*]+([A-Za-z_$][A-Za-z0-9_$]*)[ \t]*\(/m.exec(text);
  if (declared) return declared[1];
  const assigned = /^(?:const|let|var)[ \t]+([A-Za-z_$][A-Za-z0-9_$]*)[ \t]*=[ \t]*(?:async[ \t]+)?(?:function\b|\([^)\n]*\)[ \t]*=>|[A-Za-z_$][A-Za-z0-9_$]*[ \t]*=>)/m.exec(text);
  return assigned ? assigned[1] : '';
}

function buildJavaScriptHarness({ body, marker, encoded, tests, functionName }) {
  return [
    body,
    '',
    '// --- Codefield practice tests ---',
    `const _cf_marker = ${marker};`,
    `const _cf_tests = ${encoded};`,
    'function _cf_equal(_cf_a, _cf_b) {',
    '  if (Array.isArray(_cf_a) || Array.isArray(_cf_b)) {',
    '    if (!Array.isArray(_cf_a) || !Array.isArray(_cf_b) || _cf_a.length !== _cf_b.length) return false;',
    '    return _cf_a.every((_cf_item, _cf_index) => _cf_equal(_cf_item, _cf_b[_cf_index]));',
    '  }',
    '  if (_cf_a && _cf_b && typeof _cf_a === "object" && typeof _cf_b === "object") {',
    '    const _cf_keys_a = Object.keys(_cf_a);',
    '    const _cf_keys_b = Object.keys(_cf_b);',
    '    if (_cf_keys_a.length !== _cf_keys_b.length) return false;',
    '    return _cf_keys_a.every(_cf_key => Object.prototype.hasOwnProperty.call(_cf_b, _cf_key) && _cf_equal(_cf_a[_cf_key], _cf_b[_cf_key]));',
    '  }',
    '  return Object.is(_cf_a, _cf_b) || _cf_a === _cf_b;',
    '}',
    'const _cf_results = [];',
    `for (let _cf_index = 0; _cf_index < ${tests.length}; _cf_index += 1) {`,
    '  const _cf_case = _cf_tests[_cf_index];',
    '  try {',
    `    const _cf_value = ${functionName}(..._cf_case.args);`,
    '    const _cf_pass = _cf_equal(_cf_value, _cf_case.expected);',
    '    let _cf_actual;',
    '    try {',
    '      _cf_actual = JSON.stringify(_cf_value);',
    '    } catch (_cf_json_error) {',
    '      _cf_actual = String(_cf_value);',
    '    }',
    '    if (_cf_actual === undefined) _cf_actual = String(_cf_value);',
    '    _cf_results.push({ index: _cf_index, pass: Boolean(_cf_pass), actual: String(_cf_actual).slice(0, 200), error: "" });',
    '  } catch (_cf_error) {',
    '    const _cf_name = _cf_error && _cf_error.name ? _cf_error.name : "Error";',
    '    const _cf_message = _cf_error && _cf_error.message !== undefined ? _cf_error.message : String(_cf_error);',
    '    _cf_results.push({ index: _cf_index, pass: false, actual: "", error: (_cf_name + ": " + _cf_message).slice(0, 300) });',
    '  }',
    '}',
    'console.log(_cf_marker + JSON.stringify({ results: _cf_results }));',
    ''
  ].join('\n');
}

export function practiceHarnessSupport(item) {
  const kind = String(item?.kind || '').toLowerCase();
  const language = String(item?.language || '').toLowerCase();
  const testCount = validTests(item).length;
  if (!PRACTICE_HARNESS_KINDS.includes(kind)) {
    return { supported: false, language, testCount, reason: 'This practice kind uses a self-check.' };
  }
  if (!PRACTICE_HARNESS_LANGUAGES.includes(language)) {
    return {
      supported: false,
      language,
      testCount,
      reason: `Auto-check is not available for ${language || 'this language'} yet.`
    };
  }
  if (!testCount) {
    return { supported: false, language, testCount: 0, reason: 'This practice item has no test cases.' };
  }
  return { supported: true, language, testCount, reason: '' };
}

export function buildPracticeHarness(item, code) {
  const support = practiceHarnessSupport(item);
  const language = String(item?.language || '').toLowerCase();
  if (!support.supported) {
    return { ok: false, language, source: '', testCount: support.testCount, error: support.reason };
  }
  const isJavaScript = language === 'javascript';
  const functionName = isJavaScript
    ? (jsFunctionName(item?.starter) || jsFunctionName(item?.solution) || jsFunctionName(code))
    : (pythonFunctionName(item?.starter) || pythonFunctionName(item?.solution) || pythonFunctionName(code));
  if (!functionName) {
    return {
      ok: false,
      language,
      source: '',
      testCount: support.testCount,
      error: isJavaScript
        ? 'Could not find a JavaScript function to test. Define one function with function name(...) or const name = (...) => ...'
        : 'Could not find a Python function to test. Define one function with def name(...).'
    };
  }
  const tests = validTests(item).map(test => ({ args: test.args, expected: test.expected }));
  let encoded;
  try {
    encoded = JSON.stringify(tests);
    const roundTrip = JSON.parse(encoded);
    if (!Array.isArray(roundTrip) || roundTrip.length !== tests.length
      || roundTrip.some(test => !Object.hasOwn(test, 'expected'))) {
      throw new Error('Tests are not JSON values.');
    }
  } catch {
    return {
      ok: false,
      language,
      source: '',
      testCount: tests.length,
      error: 'Practice test cases must be JSON values with args and expected.'
    };
  }
  const marker = JSON.stringify(PRACTICE_HARNESS_MARKER);
  const body = String(code ?? '').replace(/\r\n?/g, '\n').replace(/\s+$/, '');
  if (isJavaScript) {
    const source = buildJavaScriptHarness({ body, marker, encoded, tests, functionName });
    return { ok: true, language, source, testCount: tests.length, error: '' };
  }
  const source = [
    body,
    '',
    '# --- Codefield practice tests ---',
    'import json as _cf_json',
    `_cf_marker = ${marker}`,
    `_cf_tests = _cf_json.loads(${JSON.stringify(encoded)})`,
    'def _cf_equal(_cf_a, _cf_b):',
    '    if isinstance(_cf_a, bool) or isinstance(_cf_b, bool):',
    '        return isinstance(_cf_a, bool) and isinstance(_cf_b, bool) and _cf_a == _cf_b',
    '    if isinstance(_cf_a, list) and isinstance(_cf_b, list):',
    '        return len(_cf_a) == len(_cf_b) and all(_cf_equal(_cf_x, _cf_y) for _cf_x, _cf_y in zip(_cf_a, _cf_b))',
    '    if isinstance(_cf_a, dict) and isinstance(_cf_b, dict):',
    '        return _cf_a.keys() == _cf_b.keys() and all(_cf_equal(_cf_a[_cf_k], _cf_b[_cf_k]) for _cf_k in _cf_a)',
    '    return _cf_a == _cf_b',
    '_cf_results = []',
    'for _cf_index, _cf_case in enumerate(_cf_tests):',
    '    try:',
    `        _cf_value = ${functionName}(*_cf_case["args"])`,
    '        _cf_pass = _cf_equal(_cf_value, _cf_case["expected"])',
    '        try:',
    '            _cf_actual = _cf_json.dumps(_cf_value, ensure_ascii=False, sort_keys=True, default=str)',
    '        except Exception:',
    '            _cf_actual = repr(_cf_value)',
    '        _cf_results.append({"index": _cf_index, "pass": bool(_cf_pass), "actual": _cf_actual[:200], "error": ""})',
    '    except Exception as _cf_error:',
    '        _cf_results.append({"index": _cf_index, "pass": False, "actual": "", "error": (type(_cf_error).__name__ + ": " + str(_cf_error))[:300]})',
    'print(_cf_marker + _cf_json.dumps({"results": _cf_results}, ensure_ascii=False))',
    ''
  ].join('\n');
  return { ok: true, language, source, testCount: tests.length, error: '' };
}

export function parsePracticeHarnessOutput(output, { testCount = 0 } = {}) {
  const expectedTotal = Number.isInteger(testCount) && testCount > 0 ? testCount : 0;
  const failure = error => ({
    parsed: false,
    passed: 0,
    total: expectedTotal,
    allPassed: false,
    results: [],
    error
  });
  const lines = String(output ?? '').split(/\r?\n/);
  let markerLine = '';
  for (const line of lines) {
    if (line.includes(PRACTICE_HARNESS_MARKER)) markerLine = line;
  }
  if (!markerLine) return failure('The practice tests did not return a result line.');
  const start = markerLine.lastIndexOf(PRACTICE_HARNESS_MARKER) + PRACTICE_HARNESS_MARKER.length;
  let data;
  try {
    data = JSON.parse(markerLine.slice(start).trim());
  } catch {
    return failure('The practice result line was not valid JSON.');
  }
  if (!data || !Array.isArray(data.results)) {
    return failure('The practice result line has no results array.');
  }
  const results = data.results.map((entry, position) => {
    const error = boundedText(entry?.error, MAX_ERROR);
    const pass = entry?.pass === true && !error;
    return {
      index: Number.isInteger(entry?.index) && entry.index >= 0 ? entry.index : position,
      pass,
      actual: boundedText(entry?.actual, MAX_ACTUAL),
      error
    };
  });
  if (expectedTotal && results.length !== expectedTotal) {
    return failure(`Expected ${expectedTotal} test results, got ${results.length}.`);
  }
  const passed = results.filter(result => result.pass).length;
  const total = results.length;
  return {
    parsed: true,
    passed,
    total,
    allPassed: total > 0 && passed === total,
    results,
    error: ''
  };
}
