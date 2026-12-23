import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateTrace } from '../src/trace-contract.js';
import { buildTrace } from '../src/trace-normalize.js';
import { createTraceView, tracePanelState, TRACE_PANEL_STATES } from '../src/trace-view.js';
import { applyInferredConditions } from '../app/practice-trace.js';
import { parseRuntimeOutput } from '../app/record-trace.js';
import {
  GOLDEN_DIRECTORY,
  loadCoreCases,
  pythonBinary,
  runCase
} from './fixtures/trace/runtime-runner.mjs';

const CORE_IDS = [
  'loop-mutate-array',
  'map-set-delete',
  'call-return',
  'recursion-factorial',
  'exception',
  'output-interleave'
];

async function loadGolden(language) {
  return JSON.parse(await readFile(join(GOLDEN_DIRECTORY, language + '.json'), 'utf8'));
}

test('the six core fixtures cover JavaScript, Python, and Ruby', async () => {
  const cases = await loadCoreCases();
  assert.deepEqual(cases.map(item => item.id), CORE_IDS);
  for (const item of cases) {
    for (const language of ['javascript', 'python', 'ruby']) {
      assert.equal(typeof item.source[language], 'string', `${item.id} ${language} source`);
      assert.ok(item.source[language].trim().length > 20, `${item.id} ${language} is a real program`);
    }
  }
});

test('JavaScript six core fixtures match their real-runtime goldens', async () => {
  const cases = await loadCoreCases();
  const golden = await loadGolden('javascript');
  assert.deepEqual(Object.keys(golden), CORE_IDS);
  for (const item of cases) {
    const result = await runCase('javascript', item.source.javascript);
    assert.equal(result.available, true);
    assert.equal(validateTrace(result.trace).ok, true, item.id + ' is a valid trace');
    assert.deepEqual(result.trace, golden[item.id], item.id + ' JavaScript golden');
  }
});

test('Python six core fixtures match their real-runtime goldens', async (t) => {
  if (!pythonBinary()) {
    t.skip('Python 3 is not on PATH.');
    return;
  }
  const cases = await loadCoreCases();
  const golden = await loadGolden('python');
  assert.deepEqual(Object.keys(golden), CORE_IDS);
  for (const item of cases) {
    const result = await runCase('python', item.source.python);
    if (!result.available) {
      t.skip(result.reason);
      return;
    }
    assert.equal(validateTrace(result.trace).ok, true, item.id + ' is a valid trace');
    assert.deepEqual(result.trace, golden[item.id], item.id + ' Python golden');
  }
});

test('Ruby six core fixtures match their real-WASM goldens', async (t) => {
  const cases = await loadCoreCases();
  let golden;
  try {
    golden = await loadGolden('ruby');
  } catch {
    t.skip('Ruby goldens have not been generated.');
    return;
  }
  assert.deepEqual(Object.keys(golden), CORE_IDS);
  for (const item of cases) {
    const result = await runCase('ruby', item.source.ruby);
    if (!result.available) {
      t.skip(result.reason);
      return;
    }
    assert.equal(validateTrace(result.trace).ok, true, item.id + ' is a valid trace');
    assert.deepEqual(result.trace, golden[item.id], item.id + ' Ruby golden');
  }
});

test('all goldens show real frames, paired returns, changes, output and errors', async () => {
  for (const language of ['javascript', 'python', 'ruby']) {
    const golden = await loadGolden(language);
    for (const id of CORE_IDS) {
      const trace = golden[id];
      assert.equal(validateTrace(trace).ok, true, `${language}/${id} is valid`);
      const events = trace.steps.map(step => step.event);
      const calls = trace.steps.filter(step => step.event === 'call');
      const returns = trace.steps.filter(step => step.event === 'return');
      const exception = trace.steps.filter(step => step.event === 'exception');
      const changes = trace.steps.flatMap(step => step.changes);
      const returnsText = returns.map(step => step.result?.display).filter(Boolean);
      const depth = Math.max(...trace.steps.map(step => step.stack?.length || 0));
      if (id === 'exception') {
        assert.equal(trace.status, 'error', `${language} exception status`);
        assert.equal(events.at(-1), 'exception', `${language} ends on the exception`);
        assert.equal(events.includes('end'), false, `${language} has no end after an error`);
        assert.equal(calls.length, 1, `${language} recorded the call before the error`);
        assert.equal(returns.length, 0, `${language} does not claim a return during unwind`);
        assert.equal(exception.length, 1);
        assert.match(exception[0].error.type, /Error/);
        assert.match(exception[0].error.message, /negative/);
        continue;
      }
      assert.equal(trace.status, 'complete', `${language}/${id}`);
      assert.equal(events.at(-1), 'end', `${language}/${id} ends cleanly`);
      assert.equal(calls.length, returns.length, `${language}/${id} call and return counts match`);
      assert.ok(calls.length >= 1, `${language}/${id} has a call frame`);
      if (id === 'loop-mutate-array') {
        assert.ok(changes.length >= 1, `${language} records array changes`);
        assert.ok(changes.some(change => change.path === 'nums'), `${language} path nums`);
        assert.equal(returns.at(-1).result.display, '[2, 3, 4]', `${language} final array`);
      }
      if (id === 'map-set-delete') {
        assert.ok(changes.some(change => change.path === 'seen'), `${language} map change`);
        assert.ok(changes.some(change => change.path === 'tags'), `${language} set change`);
        assert.equal(returns.at(-1).result.display, '1', `${language} map size return`);
      }
      if (id === 'call-return') {
        assert.equal(calls.length, 2, `${language} solve + helper calls`);
        assert.ok(depth >= 2, `${language} nested helper frame`);
        assert.ok(returnsText.includes('8'), `${language} helper return 8`);
        assert.ok(returnsText.includes('9'), `${language} outer return 9`);
      }
      if (id === 'recursion-factorial') {
        assert.equal(calls.length, 4, `${language} recursive calls`);
        assert.equal(returns.length, 4, `${language} recursive returns`);
        assert.equal(depth, 4, `${language} recursive frame depth`);
        for (const expected of ['1', '2', '6', '24']) {
          assert.ok(returnsText.includes(expected), `${language} factorial return ${expected}`);
        }
      }
      if (id === 'output-interleave') {
        assert.equal(trace.output, 'start 4\nmiddle 7\nend 14', `${language} ordered output`);
        assert.ok(changes.length >= 1, `${language} has value changes beside output`);
        assert.ok(events.includes('line') || events.includes('assignment'));
      }
    }
  }
});

test('structured frames are normalized only from observed stack data', () => {
  const trace = buildTrace({
    language: 'python',
    source: 'def outer(n):\n    return inner(n)\ndef inner(n):\n    return n + 1',
    rawSteps: [
      {
        line: 1, event: 'call',
        variables: [{ name: 'n', value: '1' }],
        stack: [{ id: 'f1', name: 'outer', depth: 0, parentId: null }]
      },
      {
        line: 4, event: 'call',
        variables: [{ name: 'n', value: '1' }],
        stack: [
          { id: 'f1', name: 'outer', depth: 0, parentId: null },
          { id: 'f2', name: 'inner', depth: 1, parentId: 'f1' }
        ]
      },
      {
        line: 4, event: 'return', result: '2',
        variables: [{ name: 'n', value: '1' }],
        stack: [
          { id: 'f1', name: 'outer', depth: 0, parentId: null },
          { id: 'f2', name: 'inner', depth: 1, parentId: 'f1' }
        ]
      },
      {
        line: 2, event: 'return', result: '2',
        variables: [{ name: 'n', value: '1' }],
        stack: [{ id: 'f1', name: 'outer', depth: 0, parentId: null }]
      }
    ]
  });
  assert.equal(trace.steps[0].stack[0].name, 'outer');
  assert.equal(trace.steps.find(step => step.event === 'call' && step.frameId === 'f2').stack.length, 2);
  assert.equal(trace.steps.find(step => step.event === 'return' && step.frameId === 'f2').result.display, '2');
  assert.equal(validateTrace(trace).ok, true);

  const noEvidence = buildTrace({
    language: 'javascript',
    source: 'function solve() { return 1; }',
    rawSteps: [{ line: 1, event: 'call', variables: [] }]
  });
  assert.equal(noEvidence.steps.some(step => step.event === 'call'), false, 'a call without stack evidence is not a call');
});

test('inferred conditions carry a label and never look like observed facts', () => {
  const source = 'if price > 10:\n    total += price\nprint(total)';
  const steps = applyInferredConditions(source, [
    { line: 1, event: 'line', variables: [] },
    { line: 2, event: 'line', variables: [] },
    { line: 3, event: 'line', variables: [] }
  ]);
  assert.equal(steps[0].event, 'condition');
  assert.equal(steps[0].result, true);
  assert.equal(steps[0].inferred, true);
  const trace = buildTrace({ language: 'python', source, rawSteps: steps });
  const condition = trace.steps.find(step => step.event === 'condition');
  assert.equal(condition.inferred, true);
  assert.match(condition.story, /\(inferred\)$/);
  assert.equal(validateTrace(trace).ok, true);
  assert.equal(tracePanelState(trace).inferredSteps, 1);
  assert.equal(tracePanelState(trace).state, 'no-change');
});

test('shared panel states cover empty, stale, unsupported, error, truncated, no-change, ready', async () => {
  assert.deepEqual(TRACE_PANEL_STATES, ['empty', 'stale', 'unsupported', 'error', 'truncated', 'no-change', 'ready']);
  assert.equal(tracePanelState(null).state, 'empty');
  assert.equal(tracePanelState(null).canStep, false);

  const source = 'let x = 1;\nx = x + 1;';
  const ready = buildTrace({
    language: 'javascript', source,
    rawSteps: [
      { line: 1, event: 'line', variables: { x: '1' } },
      { line: 2, event: 'line', variables: { x: '2' } }
    ]
  });
  const readyState = tracePanelState(ready, { source });
  assert.equal(readyState.state, 'ready');
  assert.equal(readyState.canStep, true);
  assert.equal(readyState.stale, false);

  const changed = tracePanelState(ready, { source: source + '\n// edited' });
  assert.equal(changed.state, 'stale');
  assert.equal(changed.stale, true);
  assert.equal(changed.canStep, false, 'edited source never replays the old trace');
  const view = createTraceView(ready);
  assert.equal(view.panelState({ source: source + '\n// edited' }).state, 'stale');
  assert.equal(view.stale(source + '\n// edited'), true);

  assert.equal(tracePanelState(ready, { supported: false }).state, 'unsupported');

  const golden = await loadGolden('javascript');
  const errorState = tracePanelState(golden.exception, { source: (await loadCoreCases()).find(item => item.id === 'exception').source.javascript });
  assert.equal(errorState.state, 'error');
  assert.equal(errorState.canStep, true);
  assert.equal(tracePanelState(golden.exception, { source: 'changed' }).state, 'stale', 'stale wins over error');

  const truncated = buildTrace({
    language: 'javascript', source,
    rawSteps: [
      { line: 1, event: 'line', variables: { x: '1' } },
      { line: 2, event: 'line', variables: { x: '2' } }
    ],
    limits: { steps: 2 }
  });
  const truncatedState = tracePanelState(truncated, { source });
  assert.equal(truncatedState.state, 'truncated');
  assert.equal(truncatedState.truncated, true);
  assert.ok(truncatedState.truncatedKinds.includes('steps'));

  const noChange = tracePanelState(golden['call-return'], { source: (await loadCoreCases()).find(item => item.id === 'call-return').source.javascript });
  assert.equal(noChange.state, 'no-change');
  assert.equal(noChange.canStep, true);
});

test('the panel model matches all 18 recorded goldens and records its result', async () => {
  const cases = await loadCoreCases();
  const expected = {
    'loop-mutate-array': 'ready',
    'map-set-delete': 'ready',
    'call-return': 'no-change',
    'recursion-factorial': 'no-change',
    exception: 'error',
    'output-interleave': 'ready'
  };
  const inferred = { ruby: { 'loop-mutate-array': 1 } };
  let checked = 0;
  for (const language of ['javascript', 'python', 'ruby']) {
    const golden = await loadGolden(language);
    for (const item of cases) {
      const source = item.source[language];
      const trace = golden[item.id];
      const panel = tracePanelState(trace, { source });
      const where = `${language} ${item.id}`;
      assert.equal(panel.state, expected[item.id], where + ' panel state');
      assert.equal(panel.stale, false, where + ' is not stale with current source');
      assert.equal(panel.inferredSteps, inferred[language]?.[item.id] || 0, where + ' inferred count');
      assert.equal(panel.truncated, false, where + ' is not truncated');
      assert.equal(panel.canStep, true, where + ' can step');
      assert.equal(tracePanelState(trace, { source: source + '\n// edited' }).state, 'stale', where + ' stale wins');
      const view = createTraceView(trace);
      assert.equal(view.panelState({ source }).state, panel.state);
      assert.equal(view.stale(source + '\n// edited'), true, where + ' view marks edited source stale');
      checked += 1;
    }
  }
  assert.equal(checked, 18);

  const goldenJs = await loadGolden('javascript');
  const changesView = createTraceView(goldenJs['loop-mutate-array']);
  changesView.setFilter('changes');
  const changeSteps = changesView.visibleSteps().filter(step => !step.pinned);
  assert.ok(changeSteps.length > 0, 'changes filter keeps changed steps');
  assert.ok(changeSteps.every(step => step.changes.length > 0), 'changes filter matches changes');

  const callsView = createTraceView(goldenJs['call-return']);
  callsView.setFilter('calls');
  const callSteps = callsView.visibleSteps().filter(step => !step.pinned);
  assert.ok(callSteps.length > 0, 'calls filter keeps call/return steps');
  assert.ok(callSteps.every(step => step.event === 'call' || step.event === 'return'), 'calls filter matches calls');

  // Open gap: the recorded goldens keep output as one trace.output string and
  // have no step-level outputDelta, so the output filter has no golden match.
  const outputGolden = goldenJs['output-interleave'];
  assert.ok(outputGolden.output.length > 0, 'output-interleave golden has output text');
  assert.equal(outputGolden.steps.filter(step => step.event === 'output' || Boolean(step.outputDelta)).length, 0, 'output golden has no step-level output yet');

  const matrix = await readFile(join(dirname(fileURLToPath(import.meta.url)), '..', 'docs', 'acceptance-matrix.md'), 'utf8');
  assert.match(matrix, /18 recorded goldens/);
});

test('structured JavaScript wire records preserve stack, event, result and error fields', () => {
  const parsed = parseRuntimeOutput([
    '[step 4] {"__event":"call","__stack":[{"id":"f1","name":"solve","depth":0,"parentId":null}],"n":"4"}',
    '[step 5] {"__event":"line","__stack":[{"id":"f1","name":"solve","depth":0,"parentId":null}],"x":"2"}',
    '[step 6] {"__event":"return","__stack":[{"id":"f1","name":"solve","depth":0,"parentId":null}],"__result":"9","Return":"9"}',
    '[step 7] {"__event":"exception","__stack":[{"id":"f1","name":"solve","depth":0,"parentId":null}],"__error":{"type":"Error","message":"bad"}}'
  ].join('\n'), 'javascript');
  assert.equal(parsed.steps.length, 4);
  assert.equal(parsed.steps[0].event, 'call');
  assert.deepEqual(parsed.steps[0].stack, [{ id: 'f1', name: 'solve', depth: 0, parentId: null }]);
  assert.deepEqual(parsed.steps[0].variables, [{ name: 'n', value: '4' }]);
  assert.equal(parsed.steps[2].event, 'return');
  assert.equal(parsed.steps[2].result, 9);
  assert.equal(parsed.steps[3].event, 'exception');
  assert.deepEqual(parsed.steps[3].error, { type: 'Error', message: 'bad' });
});
