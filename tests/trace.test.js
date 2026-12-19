import {test} from 'node:test';
import assert from 'node:assert/strict';
import {runInNewContext} from 'node:vm';
import {instrumentJavaScript,instrumentPracticeJavaScript,instrumentRubyStructured} from '../app/trace.js';
import {parseRuntimeOutput} from '../app/record-trace.js';

test('trace preserves simple assignments and records their values', () => {
  const source = 'function solve(x) {\n  let total = x + 1;\n  total = total * 2;\n  return total;\n}';
  const trace=instrumentJavaScript(source);
  const logs=[];
  const value=runInNewContext(trace.code + '\nsolve(3)',{console:{log:message=>logs.push(message)}});
  assert.equal(value,8);
  assert.deepEqual(logs,['[step 2] total = 4','[step 3] total = 8']);
});

test('trace leaves multiline template and comment contents untouched', () => {
  const code='const value = `hello\nconst x = 1;\nworld`;';
  assert.deepEqual(instrumentJavaScript(code),{code,count:0});
});

test('practice traces loops, conditions, updates and returns without repeating side effects', () => {
  const source='function solve(items) {\n let i = 0;\n while (i < items.length) {\n  if (items[i++] === 9) return i;\n }\n}';
  const logs=[];
  const value=runInNewContext(instrumentPracticeJavaScript(source).code+'\nsolve([1,9])',{console:{log:message=>logs.push(message)}});
  assert.equal(value,2);
  assert.equal(logs.filter(line=>line.startsWith('[step 4] condition')).length,2);
  assert.ok(logs.some(line=>line.startsWith('[step 4] return') && line.includes('→ 2')));
});

test('iterator callbacks record the value produced for each input', () => {
  const source='const numbers = [1, 2, 3];\nconst doubled = numbers.map(n => n * 2);';
  const instrumented=instrumentPracticeJavaScript(source,true).code;
  const logs=[];
  const value=runInNewContext(instrumented+'\ndoubled',{console:{log:message=>logs.push(message)}});
  assert.deepEqual([...value],[2,4,6]);
  const parsed=parseRuntimeOutput(logs.join('\n'),'javascript');
  const iterations=parsed.steps.filter(step=>step.event==='iteration');
  assert.equal(iterations.length,3);
  assert.deepEqual(iterations.map(step=>step.result),[2,4,6]);
  assert.ok(iterations.every(step=>step.variables.some(variable=>variable.name==='n')));
  assert.ok(iterations.every(step=>step.variables.some(variable=>variable.name==='numbers')));
});

test('Ruby structured traces observe block returns and carry their value', () => {
  const code=instrumentRubyStructured('numbers = [1, 2]\nnumbers.map { |n| n * 2 }');
  assert.match(code, /TracePoint\.new\(:line, :call, :return, :b_call, :b_return, :raise\)/);
  assert.match(code, /record\[:result\] = result/);
  assert.match(code, /event\.return_value/);
});

test('Ruby structured tracer flushes post-line snapshots and closes its trace', () => {
  const code=instrumentRubyStructured('def double(x)\n  x * 2\nend\ny = double(3)');
  assert.match(code, /__cf_emit = lambda/);
  assert.match(code, /__cf_flush_frame\.call/);
  assert.match(code, /__cf_trace\.disable/);
  assert.match(code, /__CODEFIELD_STEP__/);
  assert.match(code, /__cf_frames = \[\]/);
  assert.match(code, /:call, :return, :b_call, :b_return, :raise\)/);
  assert.match(code, /__cf_flush_frame\.call/);
  assert.doesNotMatch(code, /puts "\[line /);
});
