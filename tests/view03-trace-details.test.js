import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

import {buildTraceInspect} from '../app/trace-disclosure-model.js';
import {planWalkthrough} from '../app/trace-walkthrough-model.js';
import {buildSceneModel} from '../app/execution-scene-model.js';

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('buildTraceInspect copies recorded values, previous value, stack and output', () => {
  const inspect = buildTraceInspect({
    activeLine: 4,
    codeLine: 'total = total + value;',
    eventLabel: 'Assignment',
    variables: [
      {name: 'nums', value: '[4, 8]', changed: false},
      {name: 'total', value: '4', changed: true}
    ],
    previousVariables: [
      {name: 'nums', value: '[4, 8]'},
      {name: 'total', value: '0'}
    ],
    stack: [{name: 'solve', line: 4}, {name: 'main', line: 12}],
    output: 'step output'
  }, {hasPrevious: true});
  assert.equal(inspect.activeLine, 4);
  assert.equal(inspect.event, 'Assignment');
  assert.deepEqual(inspect.values.map(item => [item.name, item.value, item.previous, item.previousAvailable]), [
    ['nums', '[4, 8]', '[4, 8]', true],
    ['total', '4', '0', true]
  ]);
  assert.equal(inspect.previous.available, true);
  assert.equal(inspect.previous.hasValue, true);
  assert.deepEqual(inspect.previous.changes.map(item => [item.name, item.kind, item.before, item.after]), [
    ['total', 'changed', '0', '4']
  ]);
  assert.match(inspect.previous.message, /^total: 0 → 4$/);
  assert.equal(inspect.stack.available, true);
  assert.deepEqual(inspect.stack.frames, [{name: 'solve', line: 4}, {name: 'main', line: 12}]);
  assert.equal(inspect.stack.message, 'solve · line 4 → main · line 12');
  assert.equal(inspect.output.available, true);
  assert.equal(inspect.output.text, 'step output');
  assert.match(inspect.summary, /Inspect line 4/);
  assert.match(inspect.summary, /Previous value: total: 0 → 4/);
});

test('buildTraceInspect reports explicit unavailable states and invents nothing', () => {
  const first = buildTraceInspect({
    activeLine: 1,
    variables: [{name: 'x', value: '1'}],
    stack: null,
    outputDelta: ''
  }, {hasPrevious: false});
  assert.equal(first.previous.available, false);
  assert.equal(first.previous.hasValue, false);
  assert.match(first.previous.message, /no earlier recorded step/i);
  assert.equal(first.stack.available, false);
  assert.deepEqual(first.stack.frames, []);
  assert.match(first.stack.message, /no stack was recorded/i);
  assert.doesNotMatch(first.stack.message, /\bmain\b/);
  assert.equal(first.output.available, false);
  assert.equal(first.output.text, '');
  assert.match(first.output.message, /No output was recorded at this step/);

  const absentOutput = buildTraceInspect({activeLine: 2, variables: []});
  assert.equal(absentOutput.output.available, false);
  assert.match(absentOutput.output.message, /Output unavailable: no output was recorded/);
  assert.equal(absentOutput.stack.available, false);
  assert.doesNotMatch(absentOutput.summary, /frame 1/);
});

test('buildTraceInspect labels changed, added, removed and unknown previous values honestly', () => {
  const inspect = buildTraceInspect({
    activeLine: 3,
    variables: [
      {name: 'total', value: '4', changed: true},
      {name: 'fresh', value: '9', changed: false},
      {name: 'hidden', value: 'optimized out', missing: true}
    ],
    previousVariables: [
      {name: 'total', value: '0'},
      {name: 'gone', value: '"old"'},
      {name: 'hidden', value: 'optimized out', missing: true}
    ]
  }, {hasPrevious: true});
  const changes = Object.fromEntries(inspect.previous.changes.map(item => [item.name, item]));
  assert.equal(changes.total.kind, 'changed');
  assert.equal(changes.total.previousAvailable, true);
  assert.equal(changes.fresh.kind, 'added');
  assert.equal(changes.fresh.previousAvailable, false);
  assert.match(inspect.previous.message, /fresh: previous value not recorded → 9/);
  assert.equal(changes.gone.kind, 'removed');
  assert.equal(changes.gone.after, null);
  assert.match(inspect.previous.message, /gone: "old" → removed/);
  assert.equal(changes.hidden.kind, 'unknown');
  assert.equal(changes.hidden.before, null);
  assert.match(inspect.previous.message, /hidden: previous or current value not recorded/);
  assert.doesNotMatch(inspect.previous.message, /hidden: optimized out/);
  assert.equal(inspect.values.find(item => item.name === 'hidden').missing, true);
});

test('buildTraceInspect distinguishes no recorded change from no recorded values', () => {
  const unchanged = buildTraceInspect({
    activeLine: 2,
    variables: [{name: 'x', value: '2'}],
    previousVariables: [{name: 'x', value: '2'}],
    stack: [],
    output: null
  }, {hasPrevious: true});
  assert.equal(unchanged.previous.available, true);
  assert.equal(unchanged.previous.hasValue, false);
  assert.equal(unchanged.previous.message, 'No value changed at this step.');

  const empty = buildTraceInspect({
    activeLine: 1,
    variables: [],
    previousVariables: []
  }, {hasPrevious: true, stack: [], output: ''});
  assert.equal(empty.previous.message, 'No values were recorded at this step.');
  assert.equal(empty.stack.available, false);
  assert.match(empty.stack.message, /no stack was recorded/);
});

test('recorded trace steps step one at a time and match the inspector fields', () => {
  const source = 'const nums = [4, 8];\nlet total = 0;\ntotal = total + nums[0];\nconsole.log(total);';
  const steps = [
    {index: 0, line: 1, event: 'start', stack: [{name: 'solution', line: 1}], snapshot: {vars: []}, outputDelta: ''},
    {
      index: 1, line: 1, event: 'assignment', stack: [{name: 'solution', line: 1}],
      snapshot: {vars: [{name: 'nums', type: 'Array', display: '[4, 8]'}]}, outputDelta: ''
    },
    {
      index: 2, line: 2, event: 'assignment', stack: [{name: 'solution', line: 2}],
      snapshot: {vars: [
        {name: 'nums', type: 'Array', display: '[4, 8]'},
        {name: 'total', type: 'Integer', display: '0'}
      ]}, outputDelta: ''
    },
    {
      index: 3, line: 3, event: 'assignment', stack: [{name: 'solution', line: 3}],
      snapshot: {vars: [
        {name: 'nums', type: 'Array', display: '[4, 8]'},
        {name: 'total', type: 'Integer', display: '4'}
      ]}, outputDelta: ''
    },
    {
      index: 4, line: 4, event: 'line', stack: [{name: 'solution', line: 4}],
      snapshot: {vars: [
        {name: 'nums', type: 'Array', display: '[4, 8]'},
        {name: 'total', type: 'Integer', display: '4'}
      ]}, outputDelta: '4\n'
    }
  ];
  for (let index = 0; index < steps.length; index += 1) {
    const model = buildSceneModel({source, steps, index});
    const currentLine = model.code.lines.find(line => line.active)?.text || '';
    const inspect = buildTraceInspect({
      activeLine: model.activeLine,
      codeLine: currentLine,
      eventLabel: model.eventLabel,
      variables: model.variables
    }, {
      previousStep: model.previous || null,
      previousVariables: model.previousVariables || [],
      hasPrevious: Boolean(model.previous),
      stack: model.step.stack,
      output: model.step.outputDelta
    });
    assert.equal(inspect.activeLine, steps[index].line);
    assert.equal(inspect.stack.available, true);
    assert.equal(inspect.stack.frames[0].name, 'solution');
    assert.deepEqual(inspect.values.filter(item => !item.missing).map(item => item.name), model.variables.filter(item => !item.missing).map(item => item.name));
    if (index === 0) {
      assert.equal(inspect.previous.available, false);
      assert.match(inspect.output.message, /No output was recorded at this step/);
    }
    if (index === 2) {
      assert.equal(inspect.previous.message, 'total: previous value not recorded → 0');
    }
    if (index === 3) {
      assert.equal(inspect.previous.message, 'total: 0 → 4');
    }
    if (index === 4) {
      assert.equal(inspect.output.available, true);
      assert.equal(inspect.output.text, '4');
    }
  }
});

test('planWalkthrough keeps recorded stack, output and true previous step metadata', () => {
  const source = 'let x = 0;\nx = x + 1;\nx = x + 1;\nconsole.log(x);';
  const steps = [
    {index: 0, line: 1, event: 'assignment', stack: [{name: 'solution', line: 1}], snapshot: {vars: [{name: 'x', type: 'Integer', display: '0'}]}, outputDelta: ''},
    {index: 1, line: 2, event: 'assignment', stack: [{name: 'solution', line: 2}, {name: 'helper', line: 8}], snapshot: {vars: [{name: 'x', type: 'Integer', display: '1'}]}, outputDelta: ''},
    {index: 2, line: 3, event: 'assignment', stack: [{name: 'solution', line: 3}], snapshot: {vars: [{name: 'x', type: 'Integer', display: '2'}]}, outputDelta: ''},
    {index: 3, line: 4, event: 'line', stack: [{name: 'solution', line: 4}], snapshot: {vars: [{name: 'x', type: 'Integer', display: '2'}]}, outputDelta: '2\n'}
  ];
  const plan = planWalkthrough(source, steps);
  assert.equal(plan.source, 'trace');
  assert.equal(plan.beats.length, 4);
  const second = plan.beats[1];
  assert.equal(second.line, 2);
  assert.equal(second.traceIndex, 1);
  assert.deepEqual(second.stack, [{name: 'solution', line: 2}, {name: 'helper', line: 8}]);
  assert.equal(second.output, '');
  assert.equal(second.hasPreviousStep, true);
  assert.deepEqual(second.previousVariables, [{name: 'x', value: '0'}]);
  const last = plan.beats.at(-1);
  assert.equal(last.line, 4);
  assert.equal(last.output, '2\n');
  assert.deepEqual(last.previousVariables, [{name: 'x', value: '2'}]);

  const repeatedOutput = planWalkthrough('let x = 0;\nwhile (x < 2) x++;\nconsole.log(x);', [
    {index: 0, line: 2, event: 'condition', stack: [{name: 'solution', line: 2}], snapshot: {vars: [{name: 'x', type: 'Integer', display: '0'}]}, outputDelta: ''},
    {index: 1, line: 2, event: 'condition', stack: [{name: 'solution', line: 2}], snapshot: {vars: [{name: 'x', type: 'Integer', display: '2'}]}, outputDelta: '2\n'}
  ]);
  assert.equal(repeatedOutput.beats.length, 2);
  assert.equal(repeatedOutput.beats[1].traceIndex, 1);
  assert.equal(repeatedOutput.beats[1].output, '2\n');
  assert.deepEqual(repeatedOutput.beats[1].previousVariables, [{name: 'x', value: '0'}]);

  const fallback = planWalkthrough(source, []);
  assert.equal(fallback.source, 'code');
  assert.ok(fallback.beats.length >= 3);
  for (const beat of fallback.beats) {
    assert.equal(beat.stack, null);
    assert.equal(beat.output, null);
    assert.equal(beat.hasPreviousStep, false);
    assert.equal(beat.traceIndex, null);
    assert.deepEqual(beat.previousVariables, []);
  }
});

test('execution scene and walkthrough wire on-demand inspect, keyboard and reduced motion', () => {
  const sceneJs = read('app/execution-scene.js');
  const sceneCss = read('app/execution-scene.css');
  const walkJs = read('app/trace-walkthrough.js');
  const walkCss = read('app/trace-walkthrough.css');

  assert.match(sceneJs, /import \{buildTraceInspect\} from '\.\/trace-disclosure-model\.js'/);
  assert.match(sceneJs, /const inspector = element\('details', 'xscene-inspector'\)/);
  assert.match(sceneJs, /Inspect this step/);
  assert.match(sceneJs, /previous\.dataset\.inspectField = 'previous'/);
  assert.match(sceneJs, /stack\.dataset\.inspectField = 'stack'/);
  assert.match(sceneJs, /output\.dataset\.inspectField = 'output'/);
  assert.match(sceneJs, /event\.key !== 'ArrowLeft' && event\.key !== 'ArrowRight'/);
  assert.match(sceneJs, /dataset\.motion === 'off'/);
  assert.match(sceneCss, /html\[data-motion="off"\] \.xscene/);
  assert.match(sceneCss, /@media \(prefers-reduced-motion: reduce\)[\s\S]*?\.xscene \* \{ animation: none !important; transition: none !important;/);

  assert.match(walkJs, /import \{TRACE_DISCLOSURE_LEVELS, buildTraceDisclosure, buildTraceInspect, disclosureSummary\} from '\.\/trace-disclosure-model\.js'/);
  assert.match(walkJs, /const inspector = node\('details', 'tw-inspect'\)/);
  assert.match(walkJs, /◇ Inspect this step/);
  assert.doesNotMatch(walkJs, /inspector\.open = true/);
  assert.match(walkJs, /inspectBody\.dataset\.inspectField = field|wrap\.dataset\.inspectField = field/);
  assert.match(walkJs, /inspector\.hidden = true/);
  assert.match(walkJs, /event\.key === 'ArrowRight'/);
  assert.match(walkJs, /event\.key === 'ArrowLeft'/);
  assert.match(walkCss, /\.tw-inspect/);
  assert.match(walkCss, /html\[data-motion="off"\] \.tw/);
  assert.match(walkCss, /@media \(prefers-reduced-motion: reduce\)[\s\S]*?\.tw \* \{ animation: none !important; transition: none !important;/);
});
