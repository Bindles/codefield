import test from 'node:test';
import assert from 'node:assert/strict';
import {
  STEP_EVENT_LIMITS,
  STEP_EVENT_VERSION,
  createStepEvents,
  stepEventId,
  stepEventSummary
} from '../app/step-events.js';
import {buildSceneModel} from '../app/execution-scene-model.js';
import {createRunJournal, sourceRevision} from '../app/run-journal.js';

const source = `x = 1
y = x + 1`;

function traceFixture(extra = {}) {
  return {
    id: 'trace-abc',
    language: 'ruby',
    sourceVersion: 'rev-old',
    steps: [
      {id: 'st-1', line: 1, event: 'call', frameId: 'f1', story: 'main'},
      {id: 'st-2', line: 2, event: 'call', frameId: 'f2', story: 'add'},
      {
        id: 'st-3',
        line: 2,
        event: 'assignment',
        frameId: 'f2',
        variables: [{name: 'x', type: 'Integer', display: '2', changed: true}],
        changes: [{path: 'x', before: '1', after: '2'}],
        story: 'x changes'
      },
      {id: 'st-4', line: 2, event: 'return', frameId: 'f2', story: 'return x'},
      {id: 'st-5', line: 1, event: 'return', frameId: 'f1', story: 'return'}
    ],
    ...extra
  };
}

test('step events are deterministic and carry source revision and trace id', () => {
  const trace = traceFixture();
  const first = createStepEvents({source, language: 'ruby', trace});
  const second = createStepEvents({source, language: 'ruby', trace});
  assert.deepEqual(first, second);
  assert.equal(first.version, STEP_EVENT_VERSION);
  assert.equal(first.traceId, 'trace-abc');
  assert.equal(first.sourceRevision, sourceRevision(source));
  assert.equal(first.events[0].id, stepEventId('trace-abc', 0));
  assert.equal(first.events[0].sourceRevision, sourceRevision(source));
  assert.equal(first.events[0].traceId, 'trace-abc');
  assert.equal(first.events.length, 5);
  assert.deepEqual(first.truncated, {steps: false, events: false, variables: false, changes: false, text: false});
});

test('trace id falls back to the source revision and trace sourceVersion', () => {
  const generated = createStepEvents({source: 'x = 1', language: 'python', steps: []});
  assert.equal(generated.traceId, `trace-${sourceRevision('x = 1')}-python`);
  const fromTrace = createStepEvents({source: '', language: 'ruby', trace: {sourceVersion: 'rev-trace', steps: []}});
  assert.equal(fromTrace.sourceRevision, 'rev-trace');
  assert.equal(fromTrace.traceId, 'trace-rev-trace-ruby');
});

test('call, return and mutation events keep deterministic nesting ids', () => {
  const result = createStepEvents({source, language: 'ruby', trace: traceFixture()});
  assert.deepEqual(result.events.map(event => event.kind), ['call', 'call', 'mutation', 'return', 'return']);
  assert.equal(result.events[0].callId, 'f1');
  assert.equal(result.events[0].parentCallId, null);
  assert.equal(result.events[1].callId, 'f2');
  assert.equal(result.events[1].parentCallId, 'f1');
  assert.equal(result.events[2].callId, 'f2');
  assert.equal(result.events[2].parentCallId, 'f1');
  assert.equal(result.events[2].changes[0].path, 'x');
  assert.equal(result.events[3].callId, 'f2');
  assert.equal(result.events[4].callId, 'f1');
  const summary = stepEventSummary(result.events);
  assert.equal(summary.calls, 2);
  assert.equal(summary.returns, 2);
  assert.equal(summary.mutations, 1);
  assert.equal(summary.traceIds[0], 'trace-abc');
});

test('step events enforce event, step, variable and text limits', () => {
  const steps = Array.from({length: 10}, (_, index) => ({
    line: index + 1,
    event: 'line',
    variables: Array.from({length: 6}, (__, item) => ({name: 'v' + item, value: '1234567890', type: 'String'})),
    changes: Array.from({length: 6}, (__, item) => ({path: 'v' + item, before: '1234567890', after: '0987654321'})),
    story: 'A long story that must be cut'
  }));
  const result = createStepEvents({
    source: 'v = 1',
    language: 'python',
    steps,
    limits: {maxEvents: 3, maxSteps: 4, maxVariables: 2, maxText: 8}
  });
  assert.equal(result.events.length, 3);
  assert.equal(result.events[0].variables.length, 2);
  assert.equal(result.events[0].changes.length, 2);
  assert.ok(result.events[0].variables[0].display.length <= 8);
  assert.ok(result.events[0].story.length <= 8);
  assert.equal(result.events[0].truncated, true);
  assert.equal(result.truncated.events, true);
  assert.equal(result.truncated.steps, true);
  assert.equal(result.truncated.variables, true);
  assert.equal(result.truncated.changes, true);
  assert.equal(result.truncated.text, true);
  assert.deepEqual(result.limits, {maxEvents: 3, maxSteps: 4, maxVariables: 2, maxText: 8});
  assert.equal(STEP_EVENT_LIMITS.maxEvents, 500);
});

test('malformed input returns an empty deterministic event set', () => {
  assert.doesNotThrow(() => createStepEvents(null));
  assert.doesNotThrow(() => createStepEvents({steps: 'bad', trace: null}));
  const empty = createStepEvents({source: null, steps: [null, 'x', 4]});
  assert.equal(empty.events.length, 0);
  assert.equal(empty.totalSteps, 3);
  assert.equal(stepEventSummary(null).total, 0);
  assert.equal(stepEventSummary([]).total, 0);
});

test('scene model and run journal carry deterministic step events', () => {
  const trace = traceFixture();
  const model = buildSceneModel({source, trace, steps: trace.steps, index: 2});
  assert.equal(model.traceId, 'trace-abc');
  assert.equal(model.stepEvents.length, 5);
  assert.equal(model.currentStepEvent.id, 'evt-trace-abc-2');
  assert.equal(model.currentStepEvent.kind, 'mutation');

  const journal = createRunJournal({now: () => 7});
  journal.begin({surface: 'playground', revision: 'rev-1', language: 'ruby', trigger: 'auto', traceId: 'trace-abc'});
  const [entry] = journal.snapshot().entries;
  assert.equal(entry.traceId, 'trace-abc');
});
