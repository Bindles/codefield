import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseRuntimeOutput } from '../app/record-trace.js';
import { applyInferredConditions } from '../app/practice-trace.js';
import { instrumentPythonStructured } from '../app/trace.js';
import { buildTrace } from '../src/trace-normalize.js';
import { buildSceneModel } from '../app/execution-scene-model.js';

test('structured JavaScript probes become clean assignments and conditions', () => {
  const parsed = parseRuntimeOutput([
    '[step 2] {"x":"1"}',
    '[step 3] {"x":"1","Condition":"true"}',
    '[step 4] {"x":"1","Return":"1"}'
  ].join('\n'), 'javascript');
  assert.deepEqual(parsed.steps.map(step => [step.line, step.event]), [[2, 'assignment'], [3, 'condition'], [4, 'return']]);
  assert.deepEqual(parsed.steps[1], {line: 3, event: 'condition', variables: [{name: 'x', value: '1'}], result: true});
  assert.deepEqual(parsed.steps[2], {line: 4, event: 'return', variables: [{name: 'x', value: '1'}], result: 1});
  assert.equal(parsed.output, '');
});

test('scalar and Ruby probe lines stay on their own paths', () => {
  const scalar = parseRuntimeOutput('__CF_SCALAR_4_count__3\nvisible output', 'javascript');
  assert.deepEqual(scalar.steps, [{line: 4, event: 'assignment', variables: [{name: 'count', value: '3'}]}]);
  assert.equal(scalar.output, 'visible output');

  const ruby = parseRuntimeOutput('__CODEFIELD_STEP__{"line":3,"event":"line","variables":[]}', 'ruby');
  assert.deepEqual(ruby.steps, [{line: 3, event: 'line', variables: []}]);
  assert.equal(ruby.output, '');
  const legacy = parseRuntimeOutput('[line 3] x = 1', 'ruby');
  assert.deepEqual(legacy.steps, [{line: 3, event: 'line', variables: [{name: 'Local values', value: 'x = 1'}], semantics: 'before'}]);
});

test('Ruby before-line snapshots do not claim the next assignment already happened', () => {
  const trace = buildTrace({
    language: 'ruby',
    source: 'word = "hello"',
    rawSteps: [{line: 1, event: 'line', semantics: 'before', variables: {word: 'nil'}}]
  });
  const line = trace.steps.find(step => step.event === 'line');
  assert.equal(line.changes.length, 0);
  assert.match(line.story, /^Line 1: line begins with word = nil\.$/);
});

test('Python structured records keep their events, values and result', () => {
  const parsed = parseRuntimeOutput([
    '__CODEFIELD_STEP__{"line":1,"event":"line","variables":[{"name":"pairs","value":"[[12, 1], [5, 2], [20, 1]]"}]}',
    '__CODEFIELD_STEP__{"line":5,"event":"condition","variables":[{"name":"total","value":"0"},{"name":"price","value":"12"}],"result":true}',
    '__CODEFIELD_STEP__{"line":6,"event":"line","variables":[{"name":"total","value":"12"},{"name":"price","value":"12"}]}',
    '__CODEFIELD_STEP__{"line":7,"event":"return","variables":[],"result":"3"}',
    'total=32 big=2'
  ].join('\n'), 'python');
  assert.equal(parsed.output, 'total=32 big=2');
  assert.equal(parsed.steps.length, 4);
  assert.deepEqual(parsed.steps[0], {
    line: 1,
    event: 'line',
    variables: [{name: 'pairs', value: '[[12, 1], [5, 2], [20, 1]]'}]
  });
  assert.deepEqual(parsed.steps[1], {
    line: 5,
    event: 'condition',
    variables: [{name: 'total', value: '0'}, {name: 'price', value: '12'}],
    result: true
  });
  assert.equal(parsed.steps[3].event, 'return');
  assert.equal(parsed.steps[3].result, '3');
});

test('line-hook condition enrichment marks Ruby and Python branch outcomes', () => {
  const source = 'if price > 10:\n    total = total + price\nprint(total)';
  const steps = applyInferredConditions(source, [
    {line: 1, event: 'line', variables: []},
    {line: 2, event: 'line', variables: []},
    {line: 3, event: 'line', variables: []},
    {line: 1, event: 'line', variables: []},
    {line: 3, event: 'line', variables: []}
  ]);
  assert.deepEqual(steps.map(step => [step.event, step.result ?? null]), [
    ['condition', true],
    ['line', null],
    ['line', null],
    ['condition', false],
    ['line', null]
  ]);

  const ruby = applyInferredConditions('if price > 10\n  big += 1\nend', [
    {line: 1, event: 'line', semantics: 'before', variables: []},
    {line: 2, event: 'line', semantics: 'before', variables: []},
    {line: 1, event: 'line', semantics: 'before', variables: []},
    {line: 3, event: 'line', semantics: 'before', variables: []}
  ]);
  assert.deepEqual(ruby.map(step => [step.event, step.result ?? null]), [
    ['condition', true],
    ['line', null],
    ['condition', false],
    ['line', null]
  ]);
});

test('Python post-line snapshots become canonical assignments and branch beats', () => {
  const source = [
    'pairs = [(12, 1), (5, 2)]',
    'total = 0',
    'for price, qty in pairs:',
    '    if price > 10:',
    '        total += price * qty',
    'print(total)'
  ].join('\n');
  const trace = buildTrace({
    language: 'python',
    source,
    rawSteps: [
      {line: 1, event: 'line', variables: [{name: 'pairs', value: '[[12, 1], [5, 2]]'}]},
      {line: 2, event: 'line', variables: [{name: 'pairs', value: '[[12, 1], [5, 2]]'}, {name: 'total', value: '0'}]},
      {line: 3, event: 'line', variables: [{name: 'pairs', value: '[[12, 1], [5, 2]]'}, {name: 'total', value: '0'}, {name: 'price', value: '12'}, {name: 'qty', value: '1'}]},
      {line: 4, event: 'condition', result: true, variables: [{name: 'pairs', value: '[[12, 1], [5, 2]]'}, {name: 'total', value: '0'}, {name: 'price', value: '12'}, {name: 'qty', value: '1'}]},
      {line: 5, event: 'line', variables: [{name: 'pairs', value: '[[12, 1], [5, 2]]'}, {name: 'total', value: '12'}, {name: 'price', value: '12'}, {name: 'qty', value: '1'}]},
      {line: 3, event: 'line', variables: [{name: 'pairs', value: '[[12, 1], [5, 2]]'}, {name: 'total', value: '12'}, {name: 'price', value: '5'}, {name: 'qty', value: '2'}]},
      {line: 4, event: 'condition', result: false, variables: [{name: 'pairs', value: '[[12, 1], [5, 2]]'}, {name: 'total', value: '12'}, {name: 'price', value: '5'}, {name: 'qty', value: '2'}]},
      {line: 6, event: 'line', variables: [{name: 'pairs', value: '[[12, 1], [5, 2]]'}, {name: 'total', value: '12'}, {name: 'price', value: '5'}, {name: 'qty', value: '2'}]}
    ]
  });
  const assignment = trace.steps.find(step => step.line === 5 && step.event === 'assignment');
  assert.ok(assignment, 'line 5 total update is an assignment beat');
  assert.deepEqual(assignment.changes.map(change => change.path), ['total']);
  assert.deepEqual(trace.steps.filter(step => step.event === 'condition').map(step => step.result), [true, false]);
  assert.equal(trace.steps.some(step => step.event === 'condition' && step.changes.length), false);
  assert.match(trace.steps.find(step => step.line === 4 && step.event === 'condition')?.story || '', /condition was true/);
});

test('condition detection accepts trailing comments on Python and Ruby guards', () => {
  const python = 'if total > 0:  # check total\n    total = total - 1\nprint(total)';
  const steps = applyInferredConditions(python, [
    {line: 1, event: 'line', variables: []},
    {line: 2, event: 'line', variables: []},
    {line: 1, event: 'line', variables: []},
    {line: 3, event: 'line', variables: []}
  ]);
  assert.deepEqual(steps.map(step => [step.event, step.result ?? null]), [
    ['condition', true],
    ['line', null],
    ['condition', false],
    ['line', null]
  ]);
  const tracer = instrumentPythonStructured(python);
  assert.match(tracer, /__cf_condition_line/);
  assert.match(tracer, /elif char == '#':/);

  const ruby = applyInferredConditions('if total > 0 # check total\n  total -= 1\nend', [
    {line: 1, event: 'line', variables: []},
    {line: 2, event: 'line', variables: []},
    {line: 1, event: 'line', variables: []},
    {line: 3, event: 'line', variables: []}
  ]);
  assert.deepEqual(ruby.map(step => [step.event, step.result ?? null]), [
    ['condition', true],
    ['line', null],
    ['condition', false],
    ['line', null]
  ]);
});

test('inferred conditions stay false when a skipped else header hides the branch', () => {
  const source = [
    'pairs = [(12, 1), (5, 2)]',
    'total = 0',
    'big = 0',
    'for price, qty in pairs:',
    '    if price > 10:  # big order',
    '        total += price',
    '    else:',
    '        big += 1',
    'print(total, big)'
  ].join('\n');
  const steps = applyInferredConditions(source, [
    {line: 5, event: 'line', variables: []},
    {line: 6, event: 'line', variables: []},
    {line: 5, event: 'line', variables: []},
    {line: 8, event: 'line', variables: []}
  ]);
  assert.deepEqual(steps.map(step => [step.event, step.result ?? null]), [
    ['condition', true],
    ['line', null],
    ['condition', false],
    ['line', null]
  ]);
  const tracer = instrumentPythonStructured(source);
  assert.match(tracer, /def __cf_branch_between/);
  assert.match(tracer, /__cf_branch_between\(prev_line, next_line, indent\)/);
});

test('Python structured instrumentation traces solution frames only', () => {
  const code = instrumentPythonStructured('print("hello")');
  assert.match(code, /__cf_sys\.settrace\(__cf_trace\)/);
  assert.match(code, /frame\.f_code\.co_filename != '<codefield-solution>'/);
  assert.match(code, /__CODEFIELD_STEP__/);
  assert.match(code, /__cf_globals = \{'__name__': '__main__'\}/);
});

test('malformed structured output remains visible instead of disappearing', () => {
  const parsed = parseRuntimeOutput('[step 2] {not-json}\nordinary output', 'javascript');
  assert.equal(parsed.steps.length, 0);
  assert.match(parsed.output, /not-json/);
  assert.match(parsed.output, /ordinary output/);
});

test('inferred conditions invert unless and until so result is condition truth', () => {
  const run = (source) => applyInferredConditions(source, [
    {line: 1, event: 'line', variables: []},
    {line: 2, event: 'line', variables: []},
    {line: 1, event: 'line', variables: []},
    {line: 3, event: 'line', variables: []}
  ]).map(step => [step.event, step.result ?? null]);
  const expected = [['condition', false], ['line', null], ['condition', true], ['line', null]];
  assert.deepEqual(run('unless done\n  puts 1\nend'), expected);
  assert.deepEqual(run('until done\n  step\nend'), expected);
});

test('scene fallback matches line-hook inference for skipped and elif guards', () => {
  const skippedSource = 'a = False\nif a:\n    x = 1\nprint(a)';
  const skippedTrace = buildTrace({
    language: 'python',
    source: skippedSource,
    rawSteps: [
      {line: 1, event: 'line', variables: [{name: 'a', value: 'False'}]},
      {line: 2, event: 'line', variables: [{name: 'a', value: 'False'}]},
      {line: 4, event: 'line', variables: [{name: 'a', value: 'False'}]}
    ],
    limits: {steps: 120}
  });
  const skippedAt = skippedTrace.steps.findIndex(step => step.line === 2 && step.event === 'line');
  assert.ok(skippedAt > 0);
  const skippedScene = buildSceneModel({source: skippedSource, steps: skippedTrace.steps, index: skippedAt, trace: skippedTrace});
  assert.equal(skippedScene.condition?.truth, false);

  const elifSource = 'a = False\nb = True\nif a:\n    x = 1\nelif b:\n    x = 2\nprint(b)';
  const elifTrace = buildTrace({
    language: 'python',
    source: elifSource,
    rawSteps: [
      {line: 1, event: 'line', variables: [{name: 'a', value: 'False'}]},
      {line: 2, event: 'line', variables: [{name: 'a', value: 'False'}, {name: 'b', value: 'True'}]},
      {line: 3, event: 'line', variables: [{name: 'a', value: 'False'}, {name: 'b', value: 'True'}]},
      {line: 6, event: 'line', variables: [{name: 'a', value: 'False'}, {name: 'b', value: 'True'}, {name: 'x', value: '2'}]},
      {line: 7, event: 'line', variables: [{name: 'a', value: 'False'}, {name: 'b', value: 'True'}, {name: 'x', value: '2'}]}
    ],
    limits: {steps: 120}
  });
  const elifAt = elifTrace.steps.findIndex(step => step.line === 3 && step.event === 'line');
  assert.ok(elifAt > 0);
  const elifScene = buildSceneModel({source: elifSource, steps: elifTrace.steps, index: elifAt, trace: elifTrace});
  assert.equal(elifScene.condition?.truth, false);
});

test('Python structured tracer guards against synthetic unwind returns', () => {
  const code = instrumentPythonStructured('def fail():\n    raise ValueError("boom")');
  assert.match(code, /__cf_raising = set\(\)/);
  assert.match(code, /if event == 'exception':/);
  assert.match(code, /not \(raising and arg is None\)/);
});
