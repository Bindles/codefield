import test from 'node:test';
import assert from 'node:assert/strict';

import {
  TRACE_DISCLOSURE_LEVELS,
  buildTraceDisclosure,
  disclosureSummary,
  nextDisclosureLevel
} from '../app/trace-disclosure-model.js';
import {buildSceneModel} from '../app/execution-scene-model.js';

const source = `const nums = [4, 8];
let total = 0;
for (const value of nums) {
  total = total + value;
}
console.log(total);`;

function scene(overrides = {}) {
  return {
    activeLine: 4,
    source,
    codeLine: 'total = total + value;',
    event: 'assignment',
    eventLabel: 'assignment',
    story: 'total changes from 0 to 4.',
    output: '',
    result: '',
    variables: [
      {name: 'nums', value: '[4, 8]', changed: false},
      {name: 'total', value: '4', changed: true},
      {name: 'value', value: '4', changed: false}
    ],
    previousVariables: [
      {name: 'nums', value: '[4, 8]'},
      {name: 'total', value: '0'},
      {name: 'value', value: '4'}
    ],
    callStack: [{name: 'main', line: 4}],
    heap: [{id: 'obj1', type: 'Array', value: '[4, 8]'}],
    references: [{from: 'nums', to: 'obj1', label: 'array'}],
    trail: [
      {index: 0, line: 1, event: 'assignment', active: false},
      {index: 1, line: 4, event: 'assignment', changed: true, active: true}
    ],
    facts: [{label: 'Steps from', value: '6 real trace steps'}],
    ...overrides
  };
}

test('disclosure levels are ordered now, state, model and cycle predictably', () => {
  assert.deepEqual(TRACE_DISCLOSURE_LEVELS.map(level => level.id), ['now', 'state', 'model']);
  assert.deepEqual(TRACE_DISCLOSURE_LEVELS.map(level => level.rank), [1, 2, 3]);
  assert.equal(nextDisclosureLevel('now'), 'state');
  assert.equal(nextDisclosureLevel('state'), 'model');
  assert.equal(nextDisclosureLevel('model'), 'now');
  assert.equal(nextDisclosureLevel('unknown'), 'state');
  assert.equal(nextDisclosureLevel(2), 'model');
});

test('the default Now view is compact and shows line, change, key value, and output', () => {
  const disclosure = buildTraceDisclosure(scene({output: '12'}), undefined);
  assert.equal(disclosure.level, 'now');
  assert.equal(disclosure.now.activeLine, 4);
  assert.equal(disclosure.now.codeLine, 'total = total + value;');
  assert.equal(disclosure.now.keyValue, 'total = 4');
  assert.equal(disclosure.now.output, '12');
  assert.match(disclosure.now.change, /total changes from 0 to 4/);
  assert.equal(disclosure.state, null);
  assert.equal(disclosure.model, null);
  assert.match(disclosureSummary(disclosure), /Active line 4\./);
  assert.match(disclosureSummary(disclosure), /Key value: total = 4\./);
  assert.match(disclosureSummary(disclosure), /Output: 12\./);
  assert.equal(disclosure.state, null);
});

test('the State level adds variables, call stack, and the before/current diff', () => {
  const disclosure = buildTraceDisclosure(scene(), 'state');
  assert.equal(disclosure.level, 'state');
  assert.equal(disclosure.model, null);
  assert.deepEqual(disclosure.state.variables.map(item => [item.name, item.value]), [
    ['nums', '[4, 8]'],
    ['total', '4'],
    ['value', '4']
  ]);
  assert.deepEqual(disclosure.state.callStack, [{name: 'main', line: 4}]);
  assert.deepEqual(disclosure.state.diff, [{name: 'total', before: '0', after: '4', changed: true}]);
  const summary = disclosureSummary(disclosure);
  assert.match(summary, /Variables: nums = \[4, 8\], total = 4, value = 4\./);
  assert.match(summary, /Call stack: main at line 4\./);
  assert.match(summary, /Changes: total from 0 to 4\./);
});

test('diff includes added variables and removed bindings without inventing values', () => {
  const disclosure = buildTraceDisclosure(scene({
    variables: [
      {name: 'total', value: '4', changed: true},
      {name: 'fresh', value: '9', changed: false}
    ],
    previousVariables: [
      {name: 'total', value: '0'},
      {name: 'gone', value: '"old"'}
    ]
  }), 'state');
  assert.deepEqual(disclosure.state.diff, [
    {name: 'total', before: '0', after: '4', changed: true},
    {name: 'fresh', before: '', after: '9', changed: true},
    {name: 'gone', before: '"old"', after: '', changed: true, removed: true}
  ]);
  assert.match(disclosureSummary(disclosure), /fresh to 9/);
  assert.match(disclosureSummary(disclosure), /gone removed/);
});

test('the Model level adds heap, references, timeline, facts, and unknowns', () => {
  const disclosure = buildTraceDisclosure(scene(), 'model');
  assert.equal(disclosure.level, 'model');
  assert.equal(disclosure.model.heap[0].value, '[4, 8]');
  assert.equal(disclosure.model.references[0].to, 'obj1');
  assert.equal(disclosure.model.timeline.length, 2);
  assert.equal(disclosure.model.timeline[1].active, true);
  assert.equal(disclosure.model.facts[0], 'Steps from: 6 real trace steps');
  assert.deepEqual(disclosure.model.unknowns, []);
  const summary = disclosureSummary(disclosure);
  assert.match(summary, /Heap objects: 1\./);
  assert.match(summary, /References: nums -> obj1\./);
  assert.match(summary, /Timeline has 2 steps\./);
  assert.match(summary, /Steps from: 6 real trace steps\./);
});

test('missing or optimized-out values stay unknown instead of being invented', () => {
  const disclosure = buildTraceDisclosure(scene({
    variables: [
      {name: 'hidden', value: 'optimized out', missing: true},
      {name: 'known', value: '3'}
    ],
    previousVariables: [{name: 'hidden', unknown: true}],
    output: ''
  }), 'model');
  assert.equal(disclosure.now.keyValue, 'known = 3');
  assert.deepEqual(disclosure.state.variables[0], {name: 'hidden', value: 'unknown', missing: true, changed: false});
  assert.deepEqual(disclosure.model.unknowns, ['hidden']);
  assert.match(disclosureSummary(disclosure), /Unknown values: hidden\./);
  assert.doesNotMatch(disclosureSummary(disclosure), /hidden = optimized/);
});

test('an empty scene produces an honest empty Now view with no fake facts', () => {
  const disclosure = buildTraceDisclosure({}, 'now');
  assert.equal(disclosure.now.activeLine, 0);
  assert.equal(disclosure.now.codeLine, '');
  assert.equal(disclosure.now.keyValue, '');
  assert.equal(disclosure.now.output, '');
  assert.match(disclosureSummary(disclosure), /Active line unknown\./);
  assert.equal(disclosure.state, null);
  assert.equal(disclosure.model, null);
});

test('disclosure accepts a canonical scene model without mutating the input', () => {
  const model = buildSceneModel({
    source,
    steps: [
      {line: 2, event: 'assignment', variables: [{name: 'total', type: 'Integer', display: '0'}], changes: []},
      {line: 4, event: 'assignment', variables: [{name: 'total', type: 'Integer', display: '4'}], changes: [{path: 'total'}]}
    ],
    index: 1
  });
  const snapshot = JSON.stringify(model);
  const disclosure = buildTraceDisclosure(model, 'state');
  assert.equal(disclosure.now.activeLine, 4);
  assert.match(disclosure.now.change, /total|assignment/i);
  assert.ok(disclosure.state.variables.some(item => item.name === 'total' && item.value === '4'));
  assert.ok(disclosure.state.diff.some(item => item.name === 'total' && item.after === '4'));
  assert.equal(JSON.stringify(model), snapshot);
});

test('disclosureSummary rebuilds from a raw scene and handles invalid input', () => {
  assert.match(disclosureSummary({activeLine: 2, story: 'A line runs.'}), /Active line 2\./);
  assert.equal(disclosureSummary(null), '');
  assert.equal(disclosureSummary('bad'), '');
});
