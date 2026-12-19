import test from 'node:test';
import assert from 'node:assert/strict';
import {mapCompilerLine, mapCompilerResult, mapCompilerText} from '../src/source-line-map.js';
import {buildScriptWithMap} from '../app/multilang-judge.js';

test('generated wrapper and instrumentation lines map back to the editor', () => {
  assert.equal(mapCompilerLine(6, 2), 4);
  assert.equal(mapCompilerLine(1, 2), null);
  assert.equal(mapCompilerLine(3, 1), 2);
  assert.equal(mapCompilerLine(2, 0), 2);
});

test('compiler prose and structured diagnostics use the same mapped line', () => {
  const result = mapCompilerResult({
    error: 'main.c:6:18: error: nope',
    stderr: 'main.rs:3:5: error\n  3 | broken',
    diagnostics: [{severity: 'error', message: 'nope', line: 6, column: 18}],
    errorInfo: {line: 7, column: 2, frames: [{line: 8, label: 'frame'}]}
  }, 2);
  assert.equal(result.error, 'main.c:4:18: error: nope');
  assert.equal(result.stderr, 'main.rs:1:5: error\n  1 | broken');
  assert.equal(result.diagnostics[0].line, 4);
  assert.equal(result.errorInfo.line, 5);
  assert.equal(result.errorInfo.frames[0].line, 6);
  assert.equal(mapCompilerText('line 6 is generated', 2), 'line 4 is generated');
});

test('practice harnesses expose the source line offset', () => {
  const code = 'fn add(a: i32, b: i32) -> i32 {\n    a\n}';
  const plan = {
    functionName: 'add',
    params: [{name: 'a', type: 'integer'}, {name: 'b', type: 'integer'}],
    returns: {type: 'integer'},
    tests: [{args: [1, 2], expected: 3}]
  };
  const built = buildScriptWithMap('rust', code, plan);
  assert.ok(built.lineOffset > 0);
  assert.ok(built.source.split('\n')[built.lineOffset].includes('fn add'));
});

test('Java Practice finds the class after its generated imports', () => {
  const code = 'import java.util.*;\nclass Solution {\n    public int add(int a, int b) {\n        return a + b;\n    }\n}';
  const plan = {
    functionName: 'add',
    params: [{name: 'a', type: 'integer'}, {name: 'b', type: 'integer'}],
    returns: {type: 'integer'},
    tests: [{args: [1, 2], expected: 3}]
  };
  const built = buildScriptWithMap('java', code, plan);
  assert.ok(built.lineOffset > 0);
  const methodLine = code.split('\n').findIndex(line => line.includes('public int add'));
  assert.match(built.source.split('\n')[built.lineOffset + methodLine], /public int add/);
});

test('an unmapped result is returned unchanged', () => {
  const result = {error: 'main.rs:3:1: nope', diagnostics: [{line: 3}]};
  assert.equal(mapCompilerResult(result, 0), result);
});
