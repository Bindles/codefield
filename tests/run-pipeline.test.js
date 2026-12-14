import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {createRunGuard, DIAGNOSTIC_LIMIT, formatDiagnostics, HISTORY_TEXT_LIMIT, historyEntry, historyResult, normalizeDiagnostics, normalizeErrorInfo, normalizeRunResult, RUN_OUTPUT_LIMIT} from '../app/run-pipeline.js';
import {rustCompilerBaseline} from '../src/compiler-baseline.js';

test('run results are normalized and errors stay explicit', () => {
  const success = normalizeRunResult({ok: true, output: 'hello', value: '3', type: 'number', methods: ['toFixed', 7]});
  assert.deepEqual(success, {ok: true, output: 'hello', stderr: '', value: '3', type: 'number', methods: ['toFixed']});

  const malformed = normalizeRunResult(null);
  assert.equal(malformed.ok, false);
  assert.match(malformed.error, /did not return a result/);

  const failed = normalizeRunResult({ok: true, error: {name: 'TypeError', message: 'bad call'}});
  assert.equal(failed.ok, false);
  assert.equal(failed.error, 'TypeError: bad call');
});

test('run output is bounded before it reaches the page', () => {
  const result = normalizeRunResult({ok: true, output: 'x'.repeat(RUN_OUTPUT_LIMIT + 20)});
  assert.equal(result.output.length, RUN_OUTPUT_LIMIT + '\n… output truncated at 200,000 characters.'.length);
  assert.match(result.output, /output truncated/);

  const workerBounded = normalizeRunResult({ok: true, output: 'x'.repeat(20), outputLimited: true});
  assert.equal(workerBounded.outputLimited, true);
  assert.match(workerBounded.output, /output truncated/);

  const longError = normalizeRunResult({ok: false, error: 'x'.repeat(300000)});
  assert.ok(longError.error.length < 13000);
  assert.match(longError.error, /output truncated/);
});

test('structured diagnostics survive normalization with a bound', () => {
  const kept = normalizeRunResult({ok: false, error: 'Compilation failed.', diagnostics: [
    {severity: 'error', message: 'cannot find value `missing` in this scope', file: 'main.rs', line: 2, column: 20, help: 'a local variable with a similar name exists: `message`'},
    null,
    'not a diagnostic',
    {severity: 'warning'},
    {severity: 'ERROR', message: '  trailing space  ', file: '../bad', line: 0, column: 1.5}
  ]});
  assert.equal(kept.ok, false);
  assert.equal(kept.error, 'Compilation failed.');
  assert.equal(kept.diagnostics.length, 2);
  assert.deepEqual(kept.diagnostics[0], {
    severity: 'error',
    message: 'cannot find value `missing` in this scope',
    file: 'main.rs',
    line: 2,
    column: 20,
    help: 'a local variable with a similar name exists: `message`'
  });
  assert.deepEqual(kept.diagnostics[1], {
    severity: 'error',
    message: 'trailing space',
    file: '../bad',
    line: null,
    column: null,
    help: ''
  });
});

test('diagnostics are bounded and absent when empty', () => {
  const many = Array.from({length: 21}, (_, index) => ({severity: 'error', message: 'message ' + index, line: index + 1}));
  assert.equal(normalizeDiagnostics(many).length, DIAGNOSTIC_LIMIT);
  assert.equal(normalizeDiagnostics(many)[DIAGNOSTIC_LIMIT - 1].message, 'message 19');
  assert.equal(normalizeDiagnostics([]).length, 0);
  assert.equal(normalizeDiagnostics('nope').length, 0);
  assert.equal('diagnostics' in normalizeRunResult({ok: true}), false);
  assert.equal('diagnostics' in normalizeRunResult({ok: true, diagnostics: []}), false);
  assert.equal('diagnostics' in normalizeRunResult({ok: true, diagnostics: [null, {}]}), false);
});

test('official issues become diagnostics for remote compiler failures', () => {
  const result = normalizeRunResult({ok: false, error: 'Compilation failed.', phase: 'compile', tool: 'g++', official: {
    tool: 'g++', phase: 'compile', issues: [{severity: 'error', message: 'expected ; before }', file: 'main.cpp', line: 4, column: 9}]
  }}, {language: 'cpp'});
  assert.equal(result.diagnostics.length, 1);
  assert.equal(result.diagnostics[0].line, 4);
  assert.equal(result.diagnostics[0].message, 'expected ; before }');
  assert.equal(result.official.issues[0].line, 4);
  assert.equal('diagnostics' in normalizeRunResult({ok: true, official: {issues: [{severity: 'warning', message: 'unused'}]}}), false);
});

test('a structured Ruby exception survives normalization', () => {
  const failed = normalizeRunResult({
    ok: false,
    error: "NoMethodError: undefined method 'even?' for an instance of String",
    output: 'start\n',
    errorInfo: {
      class: 'NoMethodError',
      message: "undefined method 'even?' for an instance of String",
      detail: "undefined method 'even?' for an instance of String",
      line: 3,
      frames: [{line: 3, label: '<main>', path: '(playground)'}]
    }
  });
  assert.equal(failed.ok, false);
  assert.equal(failed.output, 'start\n');
  assert.equal(failed.rubyError.className, 'NoMethodError');
  assert.equal(failed.rubyError.line, 3);
  assert.equal(failed.rubyError.kind, 'no-method');
  assert.match(failed.rubyError.hint, /String/);
  assert.equal('rubyError' in normalizeRunResult({ok: true, errorInfo: {class: 'NoMethodError', message: 'nope'}}), false);
  assert.equal('rubyError' in normalizeRunResult({ok: false, error: 'Runtime failed.'}), false);
});

test('structured non-Ruby runtime details survive normalization', () => {
  const result = normalizeRunResult({
    ok: false,
    error: 'TypeError: Cannot read properties of null',
    errorInfo: {
      class: 'TypeError',
      message: 'Cannot read properties of null',
      detail: 'TypeError: Cannot read properties of null\n    at main.js:2:13',
      line: 2,
      column: 13,
      frames: [{line: 2, column: 13, label: 'main'}, null, {line: 0}]
    }
  });
  assert.equal(result.errorInfo.className, 'TypeError');
  assert.equal(result.errorInfo.line, 2);
  assert.equal(result.errorInfo.column, 13);
  assert.deepEqual(result.errorInfo.frames, [{line: 2, label: 'main', path: ''}]);
  assert.equal(normalizeErrorInfo({class: 'NameError'}).className, 'NameError');
  assert.equal(normalizeErrorInfo(null), null);
  assert.equal(normalizeErrorInfo({frames: []}), null);
});

test('a non-Ruby runtime never borrows the Ruby error card', () => {
  const result = normalizeRunResult({
    ok: false,
    error: 'TypeError: Cannot read properties of null',
    errorInfo: {runtime: 'javascript', class: 'TypeError', message: 'Cannot read properties of null', line: 2}
  });
  assert.equal('rubyError' in result, false);
  assert.equal(result.errorInfo.className, 'TypeError');
  const legacy = normalizeRunResult({
    ok: false,
    error: 'TypeError: nope',
    errorInfo: {className: 'TypeError', message: 'nope', line: 1}
  });
  assert.equal('rubyError' in legacy, false);
});

test('formatDiagnostics prints location, severity, message and help', () => {
  const block = formatDiagnostics(normalizeDiagnostics([
    {severity: 'error', message: 'cannot find value `missing`', file: 'main.rs', line: 2, column: 20, help: 'a local variable with a similar name exists: `message`'},
    {severity: 'error', message: 'expected expression', file: 'main.c'},
    {severity: 'warning', message: 'unused variable', line: 7}
  ]));
  const lines = block.split('\n');
  assert.equal(lines[0], 'main.rs:2:20  error: cannot find value `missing`');
  assert.equal(lines[1], '  help: a local variable with a similar name exists: `message`');
  assert.equal(lines[2], 'main.c  error: expected expression');
  assert.equal(lines[3], 'line 7  warning: unused variable');
  assert.equal(formatDiagnostics([]), '');
  assert.equal(formatDiagnostics(null), '');
});

test('history keeps bounded excerpts of verbose error text', () => {
  const error = 'e'.repeat(HISTORY_TEXT_LIMIT + 100);
  const stderr = 's'.repeat(HISTORY_TEXT_LIMIT + 100);
  const officialRaw = 'r'.repeat(HISTORY_TEXT_LIMIT + 100);
  const officialMapped = 'm'.repeat(HISTORY_TEXT_LIMIT + 100);
  const source = normalizeRunResult({ok: false, error, stderr, officialRaw, officialMapped});
  const saved = historyResult(source);
  for (const [key, prefix] of [['error', 'e'], ['stderr', 's'], ['officialRaw', 'r'], ['officialMapped', 'm']]) {
    assert.ok(saved[key].startsWith(prefix.repeat(100)), key + ' keeps the excerpt prefix');
    assert.match(saved[key], /history excerpt truncated/, key + ' marks the truncation');
    assert.equal(saved[key].length, HISTORY_TEXT_LIMIT, key + ' stays bounded');
  }
  assert.notEqual(saved, source, 'the saved copy is a separate object');
  assert.equal(historyResult({output: 'short'}).output, 'short');
  const entry = historyEntry({language: 'rust', code: 'c'.repeat(HISTORY_TEXT_LIMIT + 100), result: source});
  assert.equal(entry.code.length, HISTORY_TEXT_LIMIT);
  assert.equal(entry.result.officialRaw.length, HISTORY_TEXT_LIMIT);

  const nested = historyResult({
    official: {issues: Array.from({length: 20}, () => ({message: 'm'.repeat(1_000), help: 'h'.repeat(1_000), file: 'f'.repeat(500)}))},
    observations: Array.from({length: 60}, () => ({value: 'v'.repeat(1_000)}))
  });
  assert.equal(nested.official.issues.length, 5);
  assert.ok(nested.official.issues[0].message.length <= 401);
  assert.equal(nested.observations.length, 40);
  assert.ok(nested.observations[0].value.length <= 401);
});

test('history preserves every compiler diagnostic that the UI displays', () => {
  const cppDiagnostic = [
    "main.cpp:1:22: error: expected primary-expression before ';' token",
    ...Array.from({length: 240}, (_, index) => `main.cpp:${index + 2}:1: error: later compiler detail ${index + 1}`),
    'TAIL OF THE C++ DIAGNOSTIC'
  ].join('\n');
  assert.ok(cppDiagnostic.length > HISTORY_TEXT_LIMIT);
  const cppSource = normalizeRunResult({ok: false, language: 'cpp', phase: 'compile', tool: 'g++', stderr: cppDiagnostic}, {language: 'cpp'});
  const cppSaved = historyResult(cppSource, 'cpp');
  const cppPreserved = cppSaved.officialMapped || cppSaved.officialRaw || cppSaved.stderr;
  assert.equal(cppPreserved, cppDiagnostic);
  assert.match(cppPreserved, /TAIL OF THE C\+\+ DIAGNOSTIC$/);
  assert.doesNotMatch(cppPreserved, /history excerpt truncated/);
});

test('history preserves the rustc diagnostic that the UI displays', () => {
  const diagnostic = [
    'error[E0502]: cannot borrow `values` as mutable',
    ' --> main.rs:6:5',
    ...Array.from({length: 240}, (_, index) => `help: read the borrow at line ${index + 1}`),
    'TAIL OF THE EXACT DIAGNOSTIC'
  ].join('\n');
  assert.ok(diagnostic.length > HISTORY_TEXT_LIMIT);
  const source = normalizeRunResult({ok: false, language: 'rust', stderr: diagnostic, error: 'Compilation failed.'});
  const saved = historyResult(source);
  const preserved = saved.officialMapped || saved.officialRaw || saved.stderr;

  assert.equal(preserved, diagnostic);
  assert.doesNotMatch(preserved, /history excerpt truncated/);
  assert.match(preserved, /TAIL OF THE EXACT DIAGNOSTIC$/);
  assert.equal(rustCompilerBaseline(saved, 'rust').text, diagnostic);

  const entry = historyEntry({language: 'rust', code: 'fn main() {}', result: source});
  assert.match(entry.result.officialMapped || entry.result.officialRaw || entry.result.stderr, /TAIL OF THE EXACT DIAGNOSTIC$/);

  // A language that lives only on the history entry still gets the exact
  // compiler policy, and the submitted source stays exact so line focus and
  // reveal work for files longer than the normal 4,000-character excerpt.
  const withoutLanguage = normalizeRunResult({ok: false, stderr: diagnostic, error: 'Compilation failed.'});
  const longCode = '// keep this source exact\n'.repeat(260) + 'fn main() {}';
  const legacy = historyEntry({language: 'rust', code: longCode, result: withoutLanguage});
  assert.equal(legacy.code, longCode);
  assert.equal(legacy.result.officialMapped || legacy.result.officialRaw || legacy.result.stderr, diagnostic);
});

test('a cached run is reported only when the runner says so', () => {
  assert.equal(normalizeRunResult({ok: true, cached: true}).cached, true);
  assert.equal('cached' in normalizeRunResult({ok: true}), false);
  assert.equal('cached' in normalizeRunResult({ok: true, cached: 'yes'}), false);
});

test('observations survive normalization with their bound flag', () => {
  const result = normalizeRunResult({ok: true, observations: [{name: 'Result', value: '2'}], observationsLimited: true});
  assert.deepEqual(result.observations, [{name: 'Result', value: '2'}]);
  assert.equal(result.observationsLimited, true);
});

test('a newer run invalidates every callback from an older run', () => {
  const guard = createRunGuard();
  const first = guard.begin();
  assert.equal(guard.is(first), true);
  assert.equal(guard.begin(), null);
  guard.cancel();
  assert.equal(guard.is(first), false);
  const second = guard.begin();
  assert.equal(guard.end(first), false);
  assert.equal(guard.is(second), true);
  assert.equal(guard.end(second), true);
  assert.equal(guard.running, false);
});

test('ending a run makes its own late result stale', () => {
  const guard = createRunGuard();
  const id = guard.begin();
  assert.equal(guard.end(id), true);
  assert.equal(guard.is(id), false);
  assert.equal(guard.end(id), false);
});

test('the JavaScript runtime stops capturing output at the run limit', async () => {
  const source=readFileSync(new URL('../app/javascript-worker.js', import.meta.url), 'utf8');
  let message;
  const sandbox={self:{onmessage:null,postMessage:value=>{message=value;}},console:{log(){}}};
  runInNewContext(source,sandbox);
  await sandbox.self.onmessage({data:{id:17,code:'for (let i = 0; i < 30000; i++) console.log("x".repeat(100));'}});
  assert.equal(message.type,'result');
  assert.equal(message.id,17);
  assert.equal(message.result.outputLimited,true);
  assert.ok(message.result.output.length <= RUN_OUTPUT_LIMIT);
});
