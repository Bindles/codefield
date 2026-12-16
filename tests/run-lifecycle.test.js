import test from 'node:test';
import assert from 'node:assert/strict';
import {
  bindSelectionEvents,
  createRunLifecycle,
  createSelectionEmitter,
  runCompleteDetail,
  runStateDetail,
  selectionDetail
} from '../app/run-lifecycle.js';

function recorder() {
  const events = [];
  return {
    events,
    dispatch(type, detail) {
      events.push({type, detail});
    },
    of(type) {
      return events.filter(event => event.type === type);
    }
  };
}

test('run-state and run-complete details match the Playground contract', () => {
  assert.deepEqual(runStateDetail('start', {language: 'ruby', source: 'auto'}), {
    state: 'start',
    language: 'ruby',
    source: 'auto'
  });
  assert.deepEqual(runStateDetail('settle', {language: 'javascript'}), {
    state: 'settle',
    language: 'javascript',
    source: 'manual'
  });
  // Unknown states collapse to error; unknown sources collapse to manual.
  assert.deepEqual(runStateDetail('nope', {language: 12, source: 'robot'}), {
    state: 'error',
    language: '12',
    source: 'manual'
  });

  const complete = runCompleteDetail(
    {ok: true, output: '42\n', value: '42', error: ''},
    {language: 'ruby', source: 'manual', startedAt: 100, now: 187.4}
  );
  assert.deepEqual(complete, {
    ok: true,
    output: '42\n',
    value: '42',
    error: '',
    language: 'ruby',
    source: 'manual',
    durationMs: 87
  });
  assert.deepEqual(Object.keys(complete), ['ok', 'output', 'value', 'error', 'language', 'source', 'durationMs']);
});

test('a missing result and missing clock still produce safe fields', () => {
  const complete = runCompleteDetail(undefined, {language: 'go', source: 'auto'});
  assert.equal(complete.ok, false);
  assert.equal(complete.output, '');
  assert.equal(complete.value, null);
  assert.equal(complete.error, '');
  assert.equal(complete.source, 'auto');
  assert.equal(Number.isFinite(complete.durationMs), true);
  assert.ok(complete.durationMs >= 0);
  // A run can finish in the same millisecond, and that must stay finite.
  const instant = runCompleteDetail({ok: true}, {language: 'c', startedAt: 5, now: 5});
  assert.equal(instant.durationMs, 0);
});

test('one run emits start, settle and complete in order exactly once', () => {
  const log = recorder();
  let time = 0;
  const lifecycle = createRunLifecycle({
    source: 'manual',
    language: () => 'python',
    now: () => time,
    dispatch: log.dispatch
  });
  const id = lifecycle.start();
  assert.equal(lifecycle.active, true);
  time = 42.6;
  assert.equal(lifecycle.settle({ok: true, output: 'hi', value: 'hi', error: ''}, {id}), true);
  assert.equal(lifecycle.active, false);
  assert.equal(lifecycle.settle({ok: true, output: 'again'}, {id}), false);
  assert.deepEqual(log.events.map(event => event.type), [
    'codefield:run-state',
    'codefield:run-state',
    'codefield:run-complete'
  ]);
  assert.equal(log.of('codefield:run-state')[0].detail.state, 'start');
  assert.equal(log.of('codefield:run-state')[1].detail.state, 'settle');
  assert.deepEqual(log.of('codefield:run-complete')[0].detail, {
    ok: true,
    output: 'hi',
    value: 'hi',
    error: '',
    language: 'python',
    source: 'manual',
    durationMs: 43
  });
});

test('a failed result emits error state and one complete', () => {
  const log = recorder();
  const lifecycle = createRunLifecycle({source: 'auto', language: 'rust', dispatch: log.dispatch});
  const id = lifecycle.start();
  lifecycle.settle({ok: false, output: '', error: 'mismatched types'}, {id});
  const states = log.of('codefield:run-state').map(event => event.detail);
  assert.deepEqual(states, [
    {state: 'start', language: 'rust', source: 'auto'},
    {state: 'error', language: 'rust', source: 'auto'}
  ]);
  assert.equal(log.of('codefield:run-complete').length, 1);
  assert.equal(log.of('codefield:run-complete')[0].detail.ok, false);
  assert.equal(log.of('codefield:run-complete')[0].detail.error, 'mismatched types');
});

test('cancel and stale ids never emit a late complete', () => {
  const log = recorder();
  const lifecycle = createRunLifecycle({source: 'manual', language: 'ruby', dispatch: log.dispatch});
  const first = lifecycle.start();
  assert.equal(lifecycle.cancel(first), true);
  assert.equal(lifecycle.cancel(first), false);
  assert.equal(lifecycle.settle({ok: true, output: 'late'}, {id: first}), false);
  assert.equal(log.of('codefield:run-complete').length, 0);

  const second = lifecycle.start();
  const third = lifecycle.start(); // supersedes second without a result
  assert.equal(lifecycle.settle({ok: true, output: 'stale'}, {id: second}), false);
  assert.equal(lifecycle.cancel(second), false);
  assert.equal(lifecycle.settle({ok: true, output: 'fresh'}, {id: third}), true);
  assert.equal(log.of('codefield:run-state').filter(event => event.detail.state === 'start').length, 3);
  assert.equal(log.of('codefield:run-state').filter(event => event.detail.state === 'settle').length, 1);
  assert.equal(log.of('codefield:run-complete').length, 1);
  assert.equal(log.of('codefield:run-complete')[0].detail.output, 'fresh');
});

test('a throwing listener or dispatch does not break the run', () => {
  const doc = {
    dispatchEvent() {
      throw new Error('listener failed');
    }
  };
  const lifecycle = createRunLifecycle({source: 'auto', language: 'ruby', document: doc});
  const id = lifecycle.start();
  assert.equal(lifecycle.settle({ok: true, output: 'ok'}, {id}), true);
  const throwing = createRunLifecycle({
    source: 'manual',
    language: 'ruby',
    dispatch() {
      throw new Error('dispatch failed');
    }
  });
  const other = throwing.start();
  assert.doesNotThrow(() => throwing.settle({ok: false, error: 'bad'}, {id: other}));
});

test('the default emitter dispatches CustomEvent on the given document', () => {
  const events = [];
  const doc = {
    dispatchEvent(event) {
      events.push(event);
      return true;
    }
  };
  const lifecycle = createRunLifecycle({source: 'manual', language: 'ruby', document: doc});
  const id = lifecycle.start();
  lifecycle.settle({ok: true, output: '42', value: '42'}, {id});
  assert.deepEqual(events.map(event => event.type), [
    'codefield:run-state',
    'codefield:run-state',
    'codefield:run-complete'
  ]);
  assert.equal(events[0].detail.state, 'start');
  assert.equal(events[2].detail.value, '42');
  assert.ok(events[2] instanceof CustomEvent);
});

test('selection changes emit once per distinct text/range/language', () => {
  const log = recorder();
  let language = 'ruby';
  const emitter = createSelectionEmitter({language: () => language, dispatch: log.dispatch});
  let editor = {selection: '', range: {start: 0, end: 0}};
  const model = {
    getSelection: () => editor.selection,
    getSelectionRange: () => editor.range
  };
  assert.equal(emitter.emit(model), true);
  assert.equal(emitter.emit(model), false);
  editor = {selection: 'a', range: {start: 0, end: 1}};
  assert.equal(emitter.emit(model), true);
  language = 'python';
  assert.equal(emitter.emit(model), true);
  emitter.reset();
  assert.equal(emitter.emit(model), true);
  const details = log.of('codefield:selection-change').map(event => event.detail);
  assert.deepEqual(details[0], {text: '', range: {start: 0, end: 0}, language: 'ruby'});
  assert.deepEqual(details[1], {text: 'a', range: {start: 0, end: 1}, language: 'ruby'});
  assert.deepEqual(details[2], {text: 'a', range: {start: 0, end: 1}, language: 'python'});
  assert.equal(details.length, 4);
});

test('selection details survive an editor without range helpers', () => {
  assert.deepEqual(selectionDetail(null, 'ruby'), {text: '', range: null, language: 'ruby'});
  assert.deepEqual(selectionDetail({getSelection: () => 'x'}, 'python'), {
    text: 'x',
    range: null,
    language: 'python'
  });
  assert.deepEqual(selectionDetail({
    getSelection() {
      throw new Error('gone');
    },
    getSelectionRange() {
      throw new Error('gone');
    }
  }, 'javascript'), {text: '', range: null, language: 'javascript'});
  const emitter = createSelectionEmitter({language: 'ruby'});
  assert.equal(emitter.emit(null), false);
});

test('bindSelectionEvents listens in capture phase and detaches', () => {
  const listeners = new Map();
  const host = {
    addEventListener(type, handler, capture) {
      listeners.set(type, {handler, capture});
    },
    removeEventListener(type, handler, capture) {
      const entry = listeners.get(type);
      if (entry && entry.handler === handler && entry.capture === capture) listeners.delete(type);
    }
  };
  const log = recorder();
  let editor = {getSelection: () => 'num', getSelectionRange: () => ({start: 0, end: 3})};
  const emitter = createSelectionEmitter({language: 'ruby', dispatch: log.dispatch});
  const detach = bindSelectionEvents(host, () => editor, emitter);
  assert.equal(listeners.get('selectionchange')?.capture, true);
  listeners.get('selectionchange').handler();
  listeners.get('selectionchange').handler();
  assert.equal(log.of('codefield:selection-change').length, 1);
  assert.equal(log.of('codefield:selection-change')[0].detail.text, 'num');
  detach();
  assert.equal(listeners.size, 0);
});
