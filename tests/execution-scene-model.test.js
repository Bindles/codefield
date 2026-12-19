import test from 'node:test';
import assert from 'node:assert/strict';
import {
  arrayCells,
  buildSceneModel,
  codeWindow,
  iterationContext,
  iterationExpression,
  iterationOutcome,
  loopDescriptor,
  sceneCaption,
  sceneSummary,
  sceneValue,
  sceneVariables
} from '../app/execution-scene-model.js';
import {traceFromPracticeLogs} from '../app/practice-trace.js';
import {liveInsightIndex} from '../app/live-insight.js';
import {focusForStep, isLoopHeaderLine, iterationForStep, latestIteration} from '../app/iteration-card.js';

test('arrayCells reads flat arrays without evaluating source', () => {
  assert.deepEqual(arrayCells('[1, 2, 3]'), ['1', '2', '3']);
  assert.deepEqual(arrayCells('["a,b", \'c\']'), ['a,b', 'c']);
  assert.deepEqual(arrayCells('[]'), []);
  assert.equal(arrayCells('[[1, 2], [3]]'), null);
  assert.equal(arrayCells('not an array'), null);
});

test('sceneValue recognises the visual primitives used by the canvas', () => {
  const array = sceneValue({name: 'nums', type: 'Array', display: '[2, 7, 11]'});
  assert.equal(array.kind, 'array');
  assert.deepEqual(array.cells, ['2', '7', '11']);

  const number = sceneValue({name: 'total', type: 'Integer', display: '42'});
  assert.equal(number.kind, 'number');
  assert.equal(number.number, 42);
  assert.ok(number.magnitude > 0 && number.magnitude <= 1);

  const string = sceneValue({name: 'word', type: 'String', display: '"hello"'});
  assert.equal(string.kind, 'string');
  assert.deepEqual(string.characters, ['h', 'e', 'l', 'l', 'o']);

  const object = sceneValue({name: 'seen', type: 'Map', display: 'Map (2)'});
  assert.equal(object.kind, 'collection');
});

test('sceneVariables marks changes and keeps one-step missing bindings', () => {
  const previous = {variables: [
    {name: 'nums', type: 'Array', display: '[1, 2]'},
    {name: 'i', type: 'Integer', display: '0'},
    {name: 'gone', type: 'String', display: '"old"'}
  ]};
  const step = {
    variables: [
      {name: 'nums', type: 'Array', display: '[1, 2, 3]'},
      {name: 'i', type: 'Integer', display: '1'}
    ]
  };
  const values = sceneVariables(step, previous);
  const byName = new Map(values.map(value => [value.name, value]));
  assert.equal(byName.get('nums').changed, true);
  assert.equal(byName.get('i').changed, true);
  assert.equal(byName.get('gone').missing, true);
});

test('sceneVariables keeps the previous value for a transformed binding', () => {
  const previous = { variables: [{name: 'x', type: 'Integer', display: '5'}] };
  const values = sceneVariables({variables: [{name: 'x', type: 'Integer', display: '6'}]}, previous);
  assert.equal(values[0].changed, true);
  assert.equal(values[0].previous, '5');
  assert.equal(values[0].display, '6');
});

test('codeWindow keeps a bounded active window at both ends', () => {
  const source = Array.from({length: 20}, (_, index) => 'line ' + (index + 1)).join('\n');
  const first = codeWindow(source, 1, 3);
  assert.equal(first.from, 1);
  assert.equal(first.to, 4);
  assert.equal(first.lines[0].active, true);
  const last = codeWindow(source, 20, 3);
  assert.equal(last.from, 17);
  assert.equal(last.to, 20);
  assert.equal(last.lines.at(-1).active, true);
});

test('buildSceneModel builds an idle scene without a trace', () => {
  const model = buildSceneModel({source: 'print("hi")'});
  assert.equal(model.empty, true);
  assert.equal(model.total, 0);
  assert.equal(model.code.lines[0].text, 'print("hi")');
  assert.match(sceneSummary(model), /No execution yet/);
});

test('buildSceneModel carries variables, changes, visits, and trail', () => {
  const steps = [
    {line: 1, event: 'start', variables: []},
    {line: 2, event: 'assignment', variables: [{name: 'x', type: 'Integer', display: '1'}]},
    {line: 2, event: 'assignment', variables: [{name: 'x', type: 'Integer', display: '2'}], changes: [{path: 'x'}]},
    {line: 3, event: 'return', variables: [{name: 'x', type: 'Integer', display: '2'}], result: '2'}
  ];
  const model = buildSceneModel({source: 'a\nb\nc', steps, index: 2});
  assert.equal(model.empty, false);
  assert.equal(model.index, 2);
  assert.equal(model.eventLabel, 'Assignment');
  assert.equal(model.activeLine, 2);
  assert.equal(model.variables[0].changed, true);
  assert.equal(model.changed, 1);
  assert.equal(model.code.lines.find(line => line.number === 2).visits, 2);
  assert.equal(model.trail.at(-1).active, true);
  assert.equal(model.stats.steps, 4);
  assert.match(sceneSummary(model), /Step 3 of 4, assignment on line 2/);

  const final = buildSceneModel({source: 'a\nb\nc', steps, index: 3});
  assert.equal(final.result, '2');
  assert.equal(final.eventLabel, 'Return');
});

test('loopDescriptor names the observed parent and block item without evaluating source', () => {
  const ruby = loopDescriptor('word = "hello"\nword.chars.tally.each do |x|\n  p x\nend', 3);
  assert.equal(ruby.parentName, 'word');
  assert.deepEqual(ruby.itemNames, ['x']);
  assert.equal(ruby.index, false);

  const javascript = loopDescriptor('for (const n of nums) {\n  total += n;\n}', 2);
  assert.equal(javascript.parentName, 'nums');
  assert.deepEqual(javascript.itemNames, ['n']);

  const indexed = loopDescriptor('for (let i = 0; i < nums.length; i++) {\n  total += nums[i];\n}', 2);
  assert.equal(indexed.parentName, 'nums');
  assert.deepEqual(indexed.itemNames, ['i']);
  assert.equal(indexed.index, true);

  const literal = loopDescriptor('[1, 2, 3].each do |x|\n  x * 10\nend', 3);
  assert.equal(literal.parentName, '[1, 2, 3]');
  assert.deepEqual(literal.itemNames, ['x']);

  // An index is a lookup, not a literal collection header.
  assert.equal(loopDescriptor('matrix[0].each do |x|\n  x\nend', 3), null);
});

test('iterationContext pairs a parent string with the current block value', () => {
  const source = 'word = "hello"\nword.chars.tally.each do |x|\n  p x\nend';
  const values = [
    sceneValue({name: 'x', type: 'Array', display: '["h", 1]', changed: true}),
    sceneValue({name: 'word', type: 'String', display: '"hello"'})
  ];
  const first = iterationContext(values, {source, line: 3, repeated: true});
  assert.equal(first.parent.name, 'word');
  assert.equal(first.item.name, 'x');
  assert.deepEqual(first.activeIndexes, [0]);
  assert.deepEqual(first.item.cells, ['h', '1']);

  const repeated = iterationContext([
    sceneValue({name: 'x', type: 'Array', display: '["l", 2]', changed: true}),
    sceneValue({name: 'word', type: 'String', display: '"hello"'})
  ], {source, line: 3, repeated: true});
  assert.deepEqual(repeated.activeIndexes, [2, 3]);
  assert.equal(iterationContext(values, {source, line: 3, repeated: false}), null);
});

test('iterationContext pairs an array with a scalar loop value', () => {
  const source = 'for (const n of nums) {\n  total += n;\n}';
  const values = [
    sceneValue({name: 'nums', type: 'Array', display: '[2, 7, 11]'}),
    sceneValue({name: 'n', type: 'Integer', display: '7', changed: true}),
    sceneValue({name: 'total', type: 'Integer', display: '7', changed: true})
  ];
  const iteration = iterationContext(values, {source, line: 2, repeated: true});
  assert.equal(iteration.parent.name, 'nums');
  assert.equal(iteration.item.name, 'n');
  assert.deepEqual(iteration.activeIndexes, [1]);
});

test('iterationExpression exposes the body expression without the print wrapper', () => {
  const source = 'nums.each do |num|\n  p num * 1000\nend';
  assert.equal(iterationExpression(source, 2), 'num * 1000');
  assert.equal(iterationExpression('console.log(num * 1000);', 1), 'num * 1000');
  assert.equal(iterationExpression('p x', 1), 'x');
  assert.equal(iterationExpression('nums.map { |num| num * 1000 }', 1), 'num * 1000');
  assert.equal(iterationExpression('const doubled = numbers.map(n => n * 2);', 1), 'n * 2');
  assert.equal(iterationExpression('nums.each do |num| p num * 1000 end', 1), 'num * 1000');
  assert.equal(iterationExpression('nums.each do |num|', 1), 'nums.each do |num|');
  assert.equal(iterationExpression('nums.each do |num|\n  p num * 1000\nend', 3), 'num * 1000');
  assert.equal(iterationExpression('end', 1), '');
  assert.equal(iterationExpression('}', 1), '');
});

test('iterationContext carries the active body expression', () => {
  const source = 'nums = [1, 2, 3]\nnums.each do |num|\n  p num * 1000\nend';
  const values = [
    sceneValue({name: 'nums', type: 'Array', display: '[1, 2, 3]'}),
    sceneValue({name: 'num', type: 'Integer', display: '2', changed: true})
  ];
  const iteration = iterationContext(values, {source, line: 3, repeated: true});
  assert.equal(iteration.expression, 'num * 1000');
});

test('iterationContext carries the transformed value and sceneSummary names it', () => {
  const source = 'numbers = [1, 2]\nnumbers.map { |number| number * 2 }';
  const values = [
    sceneValue({name: 'numbers', type: 'Array', display: '[1, 2]'}),
    sceneValue({name: 'number', type: 'Integer', display: '1', changed: true})
  ];
  const iteration = iterationContext(values, {source, line: 2, event: 'iteration', result: '2'});
  assert.equal(iteration.result, '2');
  const model = buildSceneModel({
    source,
    steps: [{line: 2, event: 'iteration', variables: values, result: {type: 'Integer', display: '2'}}],
    index: 0
  });
  assert.equal(model.iteration.result, '2');
  assert.match(sceneSummary(model), /Transformed by number \* 2 to 2\./);
});

test('a literal collection keeps the iteration and names the transformed value', () => {
  const source = '[1, 2, 3].each do |x|\n  x * 10\nend';
  const steps = [
    {line: 1, event: 'start', variables: []},
    {line: 1, event: 'line', variables: []},
    {line: 3, event: 'iteration', variables: [{name: 'x', type: 'Integer', display: '1'}], result: {type: 'Integer', display: '10'}},
    {line: 3, event: 'iteration', variables: [{name: 'x', type: 'Integer', display: '2'}], result: {type: 'Integer', display: '20'}},
    {line: 3, event: 'iteration', variables: [{name: 'x', type: 'Integer', display: '3'}], result: {type: 'Integer', display: '30'}},
    {line: null, event: 'end', variables: []}
  ];
  const model = buildSceneModel({source, steps, index: 2});
  assert.equal(model.iteration.parent.literal, true);
  assert.equal(model.iteration.parent.name, '[1, 2, 3]');
  assert.equal(model.iteration.parent.display, '[1, 2, 3]');
  assert.deepEqual(model.iteration.parent.cells, ['1', '2', '3']);
  assert.deepEqual(model.iteration.activeIndexes, [0]);
  assert.equal(model.iteration.item.display, '1');
  assert.equal(model.iteration.expression, 'x * 10');
  assert.equal(model.iteration.result, '10');
  assert.equal(model.iteration.settled, undefined);
  assert.deepEqual(iterationOutcome(model.iteration), {result: '10', expression: 'x * 10', transformed: true});
  assert.match(sceneCaption(model), /Looping over \[1, 2, 3\]\. x is 1\. It becomes 10 with x \* 10\./);
  assert.match(sceneSummary(model), /Iterating \[1, 2, 3\]; current x 1\./);
  assert.match(sceneSummary(model), /Transformed by x \* 10 to 10\./);

  const ended = buildSceneModel({source, steps, index: 5});
  assert.equal(ended.event, 'end');
  assert.equal(ended.iteration.result, '30');
  assert.equal(ended.iteration.settled, true);
  assert.match(sceneCaption(ended), /The loop over \[1, 2, 3\] finished\. Last x was 3\. It becomes 30 with x \* 10\./);
  assert.match(sceneSummary(ended), /Last observed iteration over \[1, 2, 3\]; last x 3\./);
  assert.match(sceneSummary(ended), /Transformed by x \* 10 to 30\./);
});

test('buildSceneModel infers a Ruby branch condition from the next executed line', () => {
  const source = 'x = 6\nif x.odd?\n  puts "odd"\nend';
  const steps = [
    {line: 1, event: 'line', variables: [{name: 'x', type: 'Integer', display: '6'}]},
    {line: 2, event: 'line', variables: [{name: 'x', type: 'Integer', display: '6'}]},
    {line: 4, event: 'line', variables: [{name: 'x', type: 'Integer', display: '6'}]}
  ];
  const model = buildSceneModel({source, steps, index: 1});
  assert.deepEqual(model.condition, {truth: false, text: 'if x.odd?'});
});

test('buildSceneModel distinguishes an if body from its else body', () => {
  const source = 'x = 6\nif x.odd?\n  p "odd"\nelse\n  p "even"\nend';
  const steps = [
    {line: 1, event: 'line', variables: [{name: 'x', type: 'Integer', display: '6'}]},
    {line: 2, event: 'line', variables: [{name: 'x', type: 'Integer', display: '6'}]},
    {line: 5, event: 'line', variables: [{name: 'x', type: 'Integer', display: '6'}]}
  ];
  const model = buildSceneModel({source, steps, index: 1});
  assert.deepEqual(model.condition, {truth: false, text: 'if x.odd?'});
});

test('buildSceneModel infers a taken if branch as true', () => {
  const source = 'x = 7\nif x.odd?\n  p "odd"\nend';
  const steps = [
    {line: 1, event: 'line', variables: [{name: 'x', type: 'Integer', display: '7'}]},
    {line: 2, event: 'line', variables: [{name: 'x', type: 'Integer', display: '7'}]},
    {line: 3, event: 'line', variables: [{name: 'x', type: 'Integer', display: '7'}]}
  ];
  const model = buildSceneModel({source, steps, index: 1});
  assert.deepEqual(model.condition, {truth: true, text: 'if x.odd?'});
});

test('buildSceneModel carries an iteration and describes it', () => {
  const source = 'word = "hello"\nword.chars.tally.each do |x|\n  p x\nend';
  const steps = [
    {line: 2, event: 'line', variables: [{name: 'word', type: 'String', display: '"hello"'}]},
    {line: 3, event: 'line', variables: [{name: 'x', type: 'Array', display: '["h", 1]'}, {name: 'word', type: 'String', display: '"hello"'}]},
    {line: 3, event: 'line', variables: [{name: 'x', type: 'Array', display: '["e", 1]'}, {name: 'word', type: 'String', display: '"hello"'}]}
  ];
  const model = buildSceneModel({source, steps, index: 1});
  assert.equal(model.iteration.parent.name, 'word');
  assert.deepEqual(model.iteration.activeIndexes, [0]);
  assert.equal(model.iteration.item.name, 'x');
  assert.match(sceneSummary(model), /Iterating word; current x \["h", 1\]\./);

  assert.equal(buildSceneModel({source, steps, index: 0}).iteration, null);
});

test('latestIteration feeds the card panels from Practice line logs', () => {
  const source = 'nums = [1, 2, 3]\nnums.each do |num|\n  p num * 1000\nend';
  const logs = [
    '[line 1] {"nums":"[1, 2, 3]"}',
    '[line 2] {"nums":"[1, 2, 3]"}',
    '[line 3] {"nums":"[1, 2, 3]","num":"1"}',
    '[line 3] {"nums":"[1, 2, 3]","num":"2"}',
    '[line 3] {"nums":"[1, 2, 3]","num":"3"}'
  ];
  const trace = traceFromPracticeLogs(logs, 'ruby', source);
  const iteration = latestIteration(source, trace.steps);
  assert.equal(iteration.parent.name, 'nums');
  assert.equal(iteration.item.name, 'num');
  assert.equal(iteration.item.display, '3');
  assert.deepEqual(iteration.activeIndexes, [2]);
  assert.equal(iteration.expression, 'num * 1000');
  assert.equal(iterationForStep(source, trace.steps, 0), null);
});

test('focusForStep shows the collection, item, calculation and result of the selected step', () => {
  const source = [
    'nums=[1,2,3,4]',
    'nums.each do |x|',
    '  p x.even?',
    'end',
    'a = nums.select do |x|',
    '  x.even?',
    'end',
    'p a'
  ].join('\n');
  const nums = {name: 'nums', type: 'Array', display: '[1, 2, 3, 4]'};
  const steps = [
    {line: 1, event: 'assignment', variables: [nums]},
    {line: 2, event: 'iteration', variables: [nums, {name: 'x', type: 'Integer', display: '1'}]},
    {line: 3, event: 'line', variables: [nums, {name: 'x', type: 'Integer', display: '1'}]},
    {line: 4, event: 'iteration', variables: [nums, {name: 'x', type: 'Integer', display: '1'}], result: {type: 'Boolean', display: 'true'}},
    {line: 3, event: 'line', variables: [nums, {name: 'x', type: 'Integer', display: '3'}]},
    {line: 4, event: 'iteration', variables: [nums, {name: 'x', type: 'Integer', display: '3'}], result: {type: 'Boolean', display: 'false'}},
    {line: 5, event: 'line', variables: [nums, {name: 'x', type: 'Integer', display: '4'}, {name: 'a', type: 'NilClass', display: 'nil'}]},
    {line: 6, event: 'line', variables: [nums, {name: 'x', type: 'Integer', display: '1'}, {name: 'a', type: 'NilClass', display: 'nil'}]},
    {line: 7, event: 'iteration', variables: [nums, {name: 'x', type: 'Integer', display: '1'}, {name: 'a', type: 'NilClass', display: 'nil'}], result: {type: 'Boolean', display: 'true'}},
    {line: 8, event: 'line', variables: [nums, {name: 'a', type: 'Array', display: '[2, 4]'}]}
  ];
  const beforeResult = focusForStep(source, steps, 4);
  assert.equal(beforeResult.parent.name, 'nums');
  assert.equal(beforeResult.item.name, 'x');
  assert.equal(beforeResult.item.display, '3');
  assert.equal(beforeResult.expression, 'x.even?');
  assert.equal(beforeResult.result, 'false');

  const header = focusForStep(source, steps, 1);
  assert.equal(header.expression, 'x.even?');
  assert.equal(header.result, 'true');
  assert.equal(focusForStep(source, steps, 6), null);
  const secondLoop = focusForStep(source, steps, 8);
  assert.equal(secondLoop.item.display, '1');
  assert.equal(secondLoop.expression, 'x.even?');
  assert.equal(secondLoop.result, 'true');
  assert.equal(focusForStep(source, steps, 9), null);
  assert.equal(focusForStep(source, [], 0), null);
});

test('loop header detection names only real iteration boundaries', () => {
  for (const line of ['nums.each do |x|', 'a = nums.select do |x|', 'for x in nums', 'while ready', 'for (const x of xs) {', 'items.forEach(x => {', 'items.map { |x|', 'nums.each {', 'a = nums.select {', '3.times {', 'loop {', 'items.map(x =>']) {
    assert.equal(isLoopHeaderLine(line), true, line);
  }
  for (const line of ['map = {', 'if (x) {', 'function f() {', 'for_key = {', 'x = 1']) {
    assert.equal(isLoopHeaderLine(line), false, line);
  }
});

test('assigned Ruby brace loops keep a focus card', () => {
  const source = 'nums=[1,2,3]\na = nums.select { |x|\n  x.even?\n}';
  const nums = {name: 'nums', type: 'Array', display: '[1, 2, 3]'};
  const steps = [
    {line: 1, event: 'assignment', variables: [nums]},
    {line: 2, event: 'iteration', variables: [nums, {name: 'x', type: 'Integer', display: '1'}]},
    {line: 3, event: 'line', variables: [nums, {name: 'x', type: 'Integer', display: '1'}]},
    {line: 4, event: 'iteration', variables: [nums, {name: 'x', type: 'Integer', display: '1'}], result: {type: 'Boolean', display: 'true'}},
    {line: 3, event: 'line', variables: [nums, {name: 'x', type: 'Integer', display: '2'}]},
    {line: 4, event: 'iteration', variables: [nums, {name: 'x', type: 'Integer', display: '2'}], result: {type: 'Boolean', display: 'true'}},
    {line: 5, event: 'line', variables: [nums, {name: 'a', type: 'Array', display: '[2]'}]}
  ];
  const focus = focusForStep(source, steps, 4);
  assert.equal(focus.item.display, '2');
  assert.equal(focus.expression, 'x.even?');
  assert.equal(focus.result, 'true');
  assert.equal(focusForStep(source, steps, 6), null);
});

test('iterationForStep keeps the body expression on a Ruby loop-end observation', () => {
  const source = 'nums = [1, 2, 3]\nnums.each do |num|\n  p num * 1000\nend';
  const steps = [
    {line: 1, event: 'line', variables: [{name: 'nums', type: 'Array', display: '[1, 2, 3]'}]},
    {line: 2, event: 'line', variables: [{name: 'nums', type: 'Array', display: '[1, 2, 3]'}]},
    {line: 3, event: 'line', variables: [{name: 'nums', type: 'Array', display: '[1, 2, 3]'}, {name: 'num', type: 'Integer', display: '1'}]},
    {line: 4, event: 'line', variables: [{name: 'nums', type: 'Array', display: '[1, 2, 3]'}, {name: 'num', type: 'Integer', display: '1'}]},
    {line: 3, event: 'line', variables: [{name: 'nums', type: 'Array', display: '[1, 2, 3]'}, {name: 'num', type: 'Integer', display: '2'}]},
    {line: 4, event: 'line', variables: [{name: 'nums', type: 'Array', display: '[1, 2, 3]'}, {name: 'num', type: 'Integer', display: '2'}]}
  ];
  const iteration = iterationForStep(source, steps, steps.length - 1);
  assert.equal(iteration.parent.name, 'nums');
  assert.equal(iteration.item.name, 'num');
  assert.equal(iteration.expression, 'num * 1000');
});

test('buildSceneModel carries a condition result and its source expression', () => {
  const source = 'x = 6\nif x.odd?\n  puts "odd"\nend';
  const steps = [
    {line: 1, event: 'assignment', variables: [{name: 'x', type: 'Integer', display: '6'}]},
    {line: 2, event: 'condition', variables: [{name: 'x', type: 'Integer', display: '6'}], result: false}
  ];
  const model = buildSceneModel({source, steps, index: 1});
  assert.deepEqual(model.condition, {truth: false, text: 'if x.odd?'});
  assert.match(sceneSummary(model), /Condition if x.odd\? was false\./);
  assert.equal(buildSceneModel({source, steps, index: 0}).condition, null);
});

test('buildSceneModel keeps the last condition visible inside its branch', () => {
  const source = 'x = 6\nif x.odd?\n  puts "odd"\nend';
  const steps = [
    {line: 2, event: 'condition', variables: [{name: 'x', type: 'Integer', display: '6'}], result: true},
    {line: 3, event: 'line', variables: [{name: 'x', type: 'Integer', display: '6'}]}
  ];
  const model = buildSceneModel({source, steps, index: 1});
  assert.equal(model.condition, null);
  assert.deepEqual(model.recentCondition, {truth: true, text: 'if x.odd?', line: 2});
  assert.match(sceneSummary(model), /Last condition if x.odd\? was true\./);
});

test('buildSceneModel exposes the output produced by the active step', () => {
  const trace = traceFromPracticeLogs([
    '[line 2] {"x":"6"}',
    '6000'
  ], 'ruby', 'x = 6\np x * 1000');
  const model = buildSceneModel({source: 'x = 6\np x * 1000', steps: trace.steps, index: 1});
  assert.equal(model.output, '6000');
  assert.match(sceneSummary(model), /Printed 6000\./);
});

test('buildSceneModel clamps an out-of-range index', () => {
  const steps = [{line: 1, event: 'line', variables: []}, {line: 2, event: 'line', variables: []}];
  assert.equal(buildSceneModel({steps, index: 99}).index, 1);
  assert.equal(buildSceneModel({steps, index: -5}).index, 0);
});

test('buildSceneModel attaches a textual explanation for alias, branch, loop and recursion steps', () => {
  const aliasSource = 'let a = [1, 2];\nlet b = a;\nb.push(3);';
  const aliasModel = buildSceneModel({
    source: aliasSource,
    steps: [
      {line: 1, event: 'assignment', variables: [
        {name: 'a', type: 'Array', display: '[1, 2]'},
        {name: 'b', type: 'Array', display: '[1, 2]'}
      ]},
      {line: 3, event: 'mutation', variables: [
        {name: 'a', type: 'Array', display: '[1, 2, 3]'},
        {name: 'b', type: 'Array', display: '[1, 2, 3]'}
      ]}
    ],
    index: 1
  });
  assert.equal(aliasModel.valueExplanation.kind, 'alias');
  assert.match(aliasModel.valueExplanation.text, /a and b both change from \[1, 2\] to \[1, 2, 3\]/);
  assert.match(sceneSummary(aliasModel), /Shared reference\./);

  const branchSource = 'let x = 2;\nlet y = 1;\nif (x > 1) {\n  y = 3;\n}';
  const branchModel = buildSceneModel({
    source: branchSource,
    steps: [
      {line: 2, event: 'line', variables: [{name: 'x', display: '2'}, {name: 'y', display: '1'}]},
      {line: 3, event: 'condition', variables: [{name: 'x', display: '2'}, {name: 'y', display: '1'}], result: true},
      {line: 4, event: 'line', variables: [{name: 'x', display: '2'}, {name: 'y', display: '3'}]}
    ],
    index: 2
  });
  assert.equal(branchModel.valueExplanation.kind, 'assignment');
  assert.match(branchModel.valueExplanation.text, /^y 1 → 3\.$/);

  const loopSource = 'let total = 0;\nfor (const n of nums) {\n  total += n;\n}';
  const loopModel = buildSceneModel({
    source: loopSource,
    steps: [
      {line: 1, event: 'assignment', variables: [{name: 'total', type: 'Integer', display: '0'}]},
      {line: 3, event: 'iteration', iteration: 2, variables: [{name: 'total', type: 'Integer', display: '3'}, {name: 'n', type: 'Integer', display: '3'}]}
    ],
    index: 1
  });
  assert.equal(loopModel.valueExplanation.kind, 'loop');
  assert.match(loopModel.valueExplanation.text, /Loop pass 2 over nums:/);

  const recursionSource = 'function fact(n) {\n  if (n <= 1) return 1;\n  return n * fact(n - 1);\n}';
  const recursionModel = buildSceneModel({
    source: recursionSource,
    steps: [
      {line: 4, event: 'call', variables: [{name: 'n', type: 'Integer', display: '2'}]},
      {line: 4, event: 'call', call: {name: 'fact', args: [1], depth: 3}, variables: [{name: 'n', type: 'Integer', display: '1'}]}
    ],
    index: 1
  });
  assert.equal(recursionModel.valueExplanation.kind, 'recursion');
  assert.match(recursionModel.valueExplanation.text, /Recursive call fact\(1\) at depth 3: n 2 → 1\./);
});

test('canonical snapshot steps explain only real changes and never step metadata', () => {
  const source = 'total = 5';
  const steps = [
    {event: 'start', line: 1, snapshot: {frameId: 'f1', vars: []}, changes: [], story: 'Started solve.'},
    {event: 'line', line: 1, snapshot: {frameId: 'f1', vars: [{name: 'total', type: 'Integer', display: '5'}]}, changes: [], story: 'Line 1 begins.'},
    {event: 'line', line: 1, snapshot: {frameId: 'f1', vars: [{name: 'total', type: 'Integer', display: '5'}]}, changes: [], story: 'Line 1 ends.'}
  ];
  const quiet = buildSceneModel({source, steps, index: 2});
  assert.deepEqual(quiet.valueExplanation.changes, []);
  assert.equal(quiet.valueExplanation.text, '');
  assert.equal(quiet.valueExplanation.accessibleText, '');
  assert.doesNotMatch(sceneSummary(quiet), /index|frameId|outputDelta|story|is removed/);

  const changed = buildSceneModel({
    source,
    steps: [
      {event: 'line', line: 1, snapshot: {frameId: 'f1', vars: [{name: 'total', type: 'Integer', display: '5'}]}, changes: []},
      {event: 'assignment', line: 1, snapshot: {frameId: 'f1', vars: [{name: 'total', type: 'Integer', display: '8'}]}, changes: []}
    ],
    index: 1
  });
  assert.deepEqual(changed.valueExplanation.changes.map(item => [item.name, item.before, item.after]), [['total', '5', '8']]);
  assert.equal(changed.valueExplanation.text, 'total 5 → 8.');
});

test('traceFromPracticeLogs steps do not leak trace metadata into scene explanations', () => {
  const source = [
    'prices = [12, 5, 20, 8]',
    'total = 0',
    'prices.each do |price|',
    '  total += price',
    'end',
    'puts total'
  ].join('\n');
  const logs = [
    '[line 1] {"prices":"[12, 5, 20, 8]"}',
    '[line 2] {"prices":"[12, 5, 20, 8]","total":"0"}',
    '[line 3] {"prices":"[12, 5, 20, 8]","total":"0","price":"12"}',
    '[line 4] {"prices":"[12, 5, 20, 8]","total":"12","price":"12"}',
    '[line 6] {"prices":"[12, 5, 20, 8]","total":"32"}',
    '32'
  ];
  const trace = traceFromPracticeLogs(logs, 'ruby', source);
  assert.ok(trace && trace.steps.length >= 4);
  const outputLine = trace.steps.findLastIndex(step => step.line === 6);
  assert.ok(outputLine > 0);
  const model = buildSceneModel({source, steps: trace.steps, index: outputLine});
  assert.ok(model.valueExplanation);
  assert.match(model.valueExplanation.text, /total 12 → 32/);
  const allText = [model.valueExplanation.text, model.valueExplanation.accessibleText, sceneSummary(model)].join(' ');
  assert.doesNotMatch(allText, /\b(index|id|event|line|frameId|stack|snapshot|changes|result|error|outputDelta|story) is removed\b/);
});

test('assignment steps inside a branch stay value updates and do not repeat the condition', () => {
  const source = 'let total = 0;\nlet price = 12;\nif (price > 10) {\n  total += price;\n}';
  const steps = [
    {line: 1, event: 'line', variables: [{name: 'total', display: '0'}]},
    {line: 2, event: 'line', variables: [{name: 'total', display: '0'}, {name: 'price', display: '12'}]},
    {line: 3, event: 'condition', variables: [{name: 'total', display: '0'}, {name: 'price', display: '12'}], result: true},
    {line: 4, event: 'assignment', variables: [{name: 'total', display: '12'}, {name: 'price', display: '12'}]}
  ];
  const model = buildSceneModel({source, steps, index: 3});
  assert.equal(model.valueExplanation.kind, 'assignment');
  assert.equal(model.valueExplanation.title, 'Value update');
  assert.match(model.valueExplanation.text, /total 0 → 12/);
  const summary = sceneSummary(model);
  assert.equal((summary.match(/price > 10/g) || []).length, 1);
  assert.match(summary, /total changes from 0 to 12/);
});

test('liveInsightIndex prefers the latest iteration or condition step', () => {
  const source = 'nums = [1, 2, 3]\nnums.each do |num|\n  p num * 1000\nend';
  const iteration = [
    {line: 3, event: 'line', variables: [{name: 'nums', type: 'Array', display: '[1, 2, 3]'}, {name: 'num', type: 'Integer', display: '1'}]},
    {line: 3, event: 'line', variables: [{name: 'nums', type: 'Array', display: '[1, 2, 3]'}, {name: 'num', type: 'Integer', display: '2'}]},
    {line: 4, event: 'end', variables: []}
  ];
  assert.equal(liveInsightIndex(iteration, source), 1);
  const condition = [
    {line: 2, event: 'condition', variables: [{name: 'x', type: 'Integer', display: '6'}], result: false},
    {line: 3, event: 'line', variables: [{name: 'x', type: 'Integer', display: '6'}]}
  ];
  assert.equal(liveInsightIndex(condition, 'x = 6\nif x.odd?\n  p "odd"\nend'), 1);
});
