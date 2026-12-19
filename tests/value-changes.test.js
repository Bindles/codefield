import test from 'node:test';
import assert from 'node:assert/strict';
import {explainValueChanges, VALUE_CHANGE_KINDS} from '../app/value-changes.js';

const aliasFixture = () => ({
  kind: 'alias',
  source: 'let a = [1, 2];\nlet b = a;\nb.push(3);',
  before: [
    {name: 'a', type: 'Array', display: '[1, 2]'},
    {name: 'b', type: 'Array', display: '[1, 2]'}
  ],
  after: [
    {name: 'a', type: 'Array', display: '[1, 2, 3]'},
    {name: 'b', type: 'Array', display: '[1, 2, 3]'}
  ]
});

const branchFixture = () => ({
  kind: 'branch',
  source: 'let x = 2;\nlet y = 1;\nif (x > 1) {\n  y = 3;\n} else {\n  y = 0;\n}',
  step: {line: 3, event: 'condition', condition: {truth: true, text: 'if (x > 1)'}, branch: 'then'},
  before: {x: 2, y: 1},
  after: {x: 2, y: 3}
});

const loopFixture = () => ({
  source: 'let total = 0;\nfor (const n of nums) {\n  total += n;\n}',
  step: {line: 3, event: 'iteration', iteration: 2, collection: 'nums'},
  before: {total: 0},
  after: {total: 3, n: 3}
});

const recursionFixture = () => ({
  source: 'function fact(n) {\n  if (n <= 1) return 1;\n  return n * fact(n - 1);\n}',
  step: {event: 'call', call: {name: 'fact', args: [1], depth: 3}},
  before: {n: 2},
  after: {n: 1}
});

test('VALUE_CHANGE_KINDS names the four visual fixtures plus assignment', () => {
  assert.deepEqual(VALUE_CHANGE_KINDS, ['alias', 'branch', 'loop', 'recursion', 'assignment']);
});

test('alias fixture compares both names and marks the shared reference', () => {
  const result = explainValueChanges(aliasFixture());
  assert.equal(result.kind, 'alias');
  assert.equal(result.title, 'Shared reference');
  assert.equal(result.changes.length, 2);
  assert.ok(result.changes.every(change => change.shared === true));
  assert.ok(result.changes.every(change => change.before === '[1, 2]' && change.after === '[1, 2, 3]'));
  assert.match(result.changes[0].reason, /shares the same value as/);
  assert.match(result.text, /Shared reference: a and b both change from \[1, 2\] to \[1, 2, 3\]\./);
  assert.match(result.accessibleText, /a and b point to the same value/);
  assert.deepEqual(result.after.map(item => item.display), ['[1, 2, 3]', '[1, 2, 3]']);
});

test('alias creation is inferred from a direct assignment and keeps same display', () => {
  const result = explainValueChanges({
    source: 'const a = {count: 1};\nconst b = a;',
    step: {line: 2, event: 'assignment'},
    before: [{name: 'a', type: 'Object', display: '{count: 1}'}],
    after: [
      {name: 'a', type: 'Object', display: '{count: 1}'},
      {name: 'b', type: 'Object', display: '{count: 1}'}
    ]
  });
  assert.equal(result.kind, 'alias');
  assert.equal(result.changes.length, 1);
  assert.equal(result.changes[0].name, 'b');
  assert.equal(result.changes[0].shared, true);
  assert.match(result.text, /Shared reference: a and b point to the same value \{count: 1\}\./);
  assert.match(result.accessibleText, /point to the same value/);
});

test('branch fixture shows the condition, taken branch and changed value', () => {
  const result = explainValueChanges(branchFixture());
  assert.equal(result.kind, 'branch');
  assert.equal(result.title, 'Branch taken');
  assert.equal(result.changes.length, 1);
  assert.deepEqual(
    {name: result.changes[0].name, before: result.changes[0].before, after: result.changes[0].after},
    {name: 'y', before: '1', after: '3'}
  );
  assert.match(result.changes[0].reason, /then branch runs/);
  assert.match(result.text, /Condition \(x > 1\) is true; then branch runs\. y 1 → 3\./);
  assert.match(result.accessibleText, /Condition \(x > 1\) is true\. The then branch runs\./);
});

test('branch inference takes the else path when the condition is false', () => {
  const result = explainValueChanges({
    source: 'let x = 0;\nlet y = 1;\nif (x > 1) {\n  y = 3;\n} else {\n  y = 0;\n}',
    step: {line: 3, event: 'condition', condition: {truth: false, text: 'if (x > 1)'}},
    before: {x: 0, y: 1},
    after: {x: 0, y: 0}
  });
  assert.equal(result.kind, 'branch');
  assert.match(result.text, /Condition \(x > 1\) is false; else branch runs\./);
  assert.match(result.accessibleText, /The else branch runs\./);
});

test('line observations with snapshot changes stay value updates after a branch', () => {
  const result = explainValueChanges({
    source: 'if (x > 1) {\n  y = 3;\n}',
    step: {line: 2, event: 'line'},
    before: {x: 2, y: 1},
    after: {x: 2, y: 3},
    recentCondition: {truth: true, text: 'x > 1'}
  });
  assert.equal(result.kind, 'assignment');
  assert.equal(result.title, 'Value update');
  assert.match(result.text, /^y 1 → 3\.$/);
});

test('loop fixture names the collection, pass and changed values', () => {
  const result = explainValueChanges(loopFixture());
  assert.equal(result.kind, 'loop');
  assert.equal(result.title, 'Loop iteration');
  assert.deepEqual(result.changes.map(change => change.name), ['total', 'n']);
  assert.match(result.text, /Loop pass 2 over nums: total 0 → 3; n is 3\./);
  assert.match(result.accessibleText, /Loop pass 2 over nums\. total changes from 0 to 3 on loop pass 2\./);
  assert.match(result.accessibleText, /n becomes 3 on loop pass 2\./);
});

test('loop collection can be read from Ruby and JavaScript source when omitted', () => {
  const ruby = explainValueChanges({
    source: 'total = 0\nnums.each do |n|\n  total += n\nend',
    step: {line: 3, event: 'iteration', iteration: 1},
    before: {total: 0},
    after: {total: 2, n: 2}
  });
  assert.equal(ruby.kind, 'loop');
  assert.match(ruby.text, /Loop pass 1 over nums:/);

  const js = explainValueChanges({
    source: 'for (const item of items) {\n  seen.push(item);\n}',
    step: {line: 2, event: 'iteration', iteration: 3},
    before: {seen: '[1, 2]', item: '2'},
    after: {seen: '[1, 2, 3]', item: '3'}
  });
  assert.equal(js.kind, 'loop');
  assert.match(js.text, /Loop pass 3 over items:/);
});

test('recursion fixture names the call, depth and frame value change', () => {
  const result = explainValueChanges(recursionFixture());
  assert.equal(result.kind, 'recursion');
  assert.equal(result.title, 'Recursive call');
  assert.deepEqual(result.changes.map(change => [change.name, change.before, change.after]), [['n', '2', '1']]);
  assert.match(result.text, /Recursive call fact\(1\) at depth 3: n 2 → 1\./);
  assert.match(result.accessibleText, /Recursive call fact\(1\) at depth 3\. n changes from 2 to 1 in the recursive call\./);
});

test('an ordinary function return is not labelled as recursion', () => {
  const result = explainValueChanges({
    source: 'function add(a, b) {\n  return a + b;\n}',
    step: {line: 2, event: 'return', result: 3},
    before: {a: 1, b: 2},
    after: {a: 1, b: 2}
  });
  assert.equal(result.kind, 'assignment');
  assert.equal(result.title, 'Value update');
  assert.match(result.text, /^Returns 3\.$/);
  assert.doesNotMatch(result.text, /recursive/i);
  assert.doesNotMatch(result.accessibleText, /recursive/i);
});

test('recursion return fixture names the returned value', () => {
  const result = explainValueChanges({
    ...recursionFixture(),
    step: {event: 'return', call: {name: 'fact', args: [1], depth: 3}, result: 1},
    before: {n: 1},
    after: {n: 1}
  });
  assert.equal(result.kind, 'recursion');
  assert.match(result.text, /Recursive return fact\(1\) gives 1 at depth 3\./);
  assert.match(result.accessibleText, /Recursive return fact\(1\) gives 1 at depth 3\./);
});

test('explanations are deterministic and pure for repeated calls', () => {
  const first = explainValueChanges(aliasFixture());
  const second = explainValueChanges(aliasFixture());
  assert.deepEqual(first, second);
  const text = JSON.stringify(first);
  assert.equal(text.includes('<script'), false);
  for (const fixture of [aliasFixture(), branchFixture(), loopFixture(), recursionFixture()]) {
    const source = JSON.stringify(fixture);
    explainValueChanges(fixture);
    assert.equal(JSON.stringify(fixture), source, 'input must not be mutated');
  }
});

test('null, undefined and missing values keep distinct display text', () => {
  const result = explainValueChanges({
    kind: 'assignment',
    before: {value: null},
    after: {value: undefined}
  });
  assert.equal(result.changes.length, 1);
  assert.equal(result.changes[0].before, 'null');
  assert.equal(result.changes[0].after, 'undefined');
  assert.match(result.text, /value null → undefined\./);

  const removed = explainValueChanges({kind: 'assignment', before: {gone: 1}, after: {}});
  assert.equal(removed.changes[0].after, 'not set');
  assert.match(removed.text, /gone is removed\./);
});

test('plain steps with no changes produce no visible explanation', () => {
  const result = explainValueChanges({
    source: 'const x = 1;',
    step: {line: 1, event: 'line'},
    before: {x: '1'},
    after: {x: '1'}
  });
  assert.equal(result.kind, 'assignment');
  assert.deepEqual(result.changes, []);
  assert.equal(result.text, '');
  assert.equal(result.accessibleText, '');
});

test('canonical step metadata never becomes fake variable changes', () => {
  const previous = {
    index: 2,
    id: 's2',
    event: 'line',
    line: 4,
    frameId: 'f1',
    stack: [{id: 'f1', name: 'solve', line: 1, depth: 0, parentId: null}],
    snapshot: {frameId: 'f1', vars: [
      {name: 'prices', type: 'Array', display: '[12, 5, 20, 8]'},
      {name: 'total', type: 'Integer', display: '32'},
      {name: 'price', type: 'Integer', display: '8'}
    ]},
    changes: [],
    result: null,
    error: null,
    outputDelta: '',
    story: 'Line 10: no tracked value changed.'
  };
  const same = previous.snapshot.vars.map(item => ({...item}));
  const quiet = explainValueChanges({
    source: 'console.log(total, count);',
    step: {index: 3, id: 's3', event: 'assignment', line: 10, changes: [], story: 'Line 10: no tracked value changed.'},
    previous,
    variables: same
  });
  assert.equal(quiet.kind, 'assignment');
  assert.deepEqual(quiet.changes, []);
  assert.equal(quiet.text, '');
  assert.equal(quiet.accessibleText, '');
  for (const key of ['index', 'id', 'event', 'frameId', 'stack', 'snapshot', 'changes', 'outputDelta', 'story']) {
    assert.equal(quiet.before.some(item => item.name === key), false, key + ' must not become a variable');
    assert.equal(quiet.after.some(item => item.name === key), false, key + ' must not become a variable');
  }

  const changed = explainValueChanges({
    source: 'total += price',
    step: {line: 7, event: 'assignment'},
    previous: {...previous, snapshot: {frameId: 'f1', vars: [
      {name: 'total', type: 'Integer', display: '12'},
      {name: 'price', type: 'Integer', display: '8'}
    ]}},
    after: [
      {name: 'total', type: 'Integer', display: '20'},
      {name: 'price', type: 'Integer', display: '8'}
    ]
  });
  assert.equal(changed.kind, 'assignment');
  assert.deepEqual(changed.changes.map(item => [item.name, item.before, item.after]), [['total', '12', '20']]);
  assert.equal(changed.text, 'total 12 → 20.');
});

test('step snapshots without values never expose metadata as removed bindings', () => {
  const previous = {
    index: 0,
    id: 's0',
    event: 'start',
    line: null,
    frameId: null,
    stack: [],
    snapshot: null,
    changes: [],
    result: null,
    error: null,
    outputDelta: '',
    story: 'Started solution.'
  };
  const fresh = explainValueChanges({
    source: 'total = 5',
    step: {line: 1, event: 'assignment'},
    previous,
    after: {total: '5'}
  });
  assert.deepEqual(fresh.changes.map(item => [item.name, item.before, item.after]), [['total', 'not set', '5']]);
  assert.equal(fresh.text, 'total is 5.');
  assert.doesNotMatch(JSON.stringify(fresh), /frameId|outputDelta|story/);

  const explicitStepBefore = explainValueChanges({
    source: 'total = 1',
    step: {line: 1, event: 'assignment'},
    before: {
      index: 1,
      id: 's1',
      event: 'line',
      line: 1,
      snapshot: {frameId: 'f1', vars: [{name: 'total', type: 'Integer', display: '1'}]},
      changes: [],
      story: 'Line 1: the line begins.'
    },
    after: [{name: 'total', type: 'Integer', display: '1'}]
  });
  assert.deepEqual(explicitStepBefore.changes, []);
  assert.equal(explicitStepBefore.text, '');
  assert.equal(explicitStepBefore.before.some(item => item.name === 'index'), false);
});
