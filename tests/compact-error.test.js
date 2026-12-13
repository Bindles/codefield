import test from 'node:test';
import assert from 'node:assert/strict';
import {diagnostic} from '../app/compact-error.js';

test('a Ruby hint becomes the compact help line', () => {
  const data = diagnostic({
    ok: false,
    rubyError: {
      className: 'NameError',
      message: "undefined local variable or method 'x' for main",
      line: 1,
      hint: 'Define x before this line.'
    }
  }, 'ruby', 'x');
  assert.equal(data.code, 'NameError');
  assert.equal(data.line, 1);
  assert.equal(data.help, 'Define x before this line.');
  assert.equal(data.compiler, false);
});

test('every compiled language keeps its own exact diagnostic', () => {
  const stderr = "main.cpp:1:22: error: expected primary-expression before ';' token";
  const data = diagnostic({
    ok: false,
    phase: 'compile',
    tool: 'g++',
    stderr,
    error: 'Compilation failed.'
  }, 'cpp', 'int main() { int x = ; }');

  assert.equal(data.compiler, true);
  assert.equal(data.tool, 'g++');
  assert.equal(data.raw, stderr);
  assert.equal(data.message, "expected primary-expression before ';' token");
  assert.equal(data.line, 1);
  assert.equal(data.column, 22);
});

test('a structured-only compiler issue is not labeled as exact output', () => {
  const data = diagnostic({
    ok: false,
    phase: 'compile',
    tool: 'gcc',
    official: {issues: [{severity: 'error', message: 'boom', file: 'main.c', line: 2, column: 1}]}
  }, 'c', 'int main() {}');

  assert.equal(data.compiler, false);
  assert.equal(data.tool, 'gcc');
  assert.match(data.raw, /boom/);
});

test('compiler display text drops wrapper and footer lines', () => {
  const rust = diagnostic({
    ok: false,
    phase: 'compile',
    tool: 'rustc',
    stderr: [
      'error[E0425]: cannot find value `answer` in this scope',
      ' --> main.rs:1:13',
      'help: declare `answer` first',
      'error: aborting due to 1 previous error',
      'For more information about this error, try `rustc --explain E0425`.'
    ].join('\n')
  }, 'rust', 'let value = answer;');
  assert.equal(rust.compiler, true);
  assert.match(rust.compilerText, /cannot find value/);
  assert.doesNotMatch(rust.compilerText, /aborting due to|For more information/);

  const cpp = diagnostic({
    ok: false,
    phase: 'compile',
    tool: 'g++',
    stderr: [
      "main.cpp: In function 'int main()':",
      'main.cpp:1:22: error: expected primary-expression',
      'compilation terminated.'
    ].join('\n')
  }, 'cpp', 'int main() {}');
  assert.match(cpp.compilerText, /expected primary-expression/);
  assert.doesNotMatch(cpp.compilerText, /In function|compilation terminated/);
});

test('multi-error Rust display text removes every footer variant', () => {
  const rust = diagnostic({
    ok: false,
    phase: 'compile',
    tool: 'rustc',
    stderr: [
      'error[E0308]: mismatched types',
      ' --> main.rs:1:26',
      'error[E0425]: cannot find value `answer` in this scope',
      ' --> main.rs:2:13',
      'Some errors have detailed explanations: E0308, E0425.',
      'For more information about an error, try `rustc --explain E0308`.',
      'error: could not compile `playground` (bin "playground") due to 2 previous errors'
    ].join('\n')
  }, 'rust', 'let a: i32 = "no";\nlet b = answer;');

  assert.match(rust.compilerText, /error\[E0308\]/);
  assert.match(rust.compilerText, /error\[E0425\]/);
  assert.doesNotMatch(rust.compilerText, /Some errors|For more information|could not compile/);
});

 test('a runtime failure stays a compact runtime diagnostic', () => {
  const data = diagnostic({
    ok: false,
    error: 'TypeError: bad call',
    errorInfo: {className: 'TypeError', message: 'bad call', line: 2}
  }, 'javascript', 'let x = 1;\nx();');

  assert.equal(data.compiler, false);
  assert.equal(data.code, 'TypeError');
  assert.equal(data.line, 2);
});
