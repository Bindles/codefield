import test from 'node:test';
import assert from 'node:assert/strict';
import {createRunModel, RUN_MODEL_VERSION} from '../app/ai-run-model.js';
import {createDemoFixture} from '../app/ai-run-fixture.js';
import {createDemoPlayer} from '../app/ai-run-demo.js';
import {describeRunState, describeStep, formatElapsed} from '../app/ai-run-view.js';

const stamp = seq => `2026-12-15T10:00:${String(seq % 60).padStart(2, '0')}.${String(seq).padStart(3, '0')}Z`;

function event(seq, kind, extra = {}) {
  return {
    v: RUN_MODEL_VERSION,
    id: `v${seq}`,
    runId: 'run_view',
    seq,
    ts: stamp(seq),
    kind,
    ...extra
  };
}

function started(seq = 1) {
  return event(seq, 'run.started', {
    summary: 'Add a dark-mode toggle',
    data: {title: 'Add a dark-mode toggle', privacy: 'metadata'}
  });
}

function stepStarted(seq, stepId, kind, title, extra = {}) {
  return event(seq, 'step.started', {
    stepId,
    summary: title,
    data: {kind, title},
    ...extra
  });
}

function snapshotOf(events) {
  const model = createRunModel();
  model.applyAll(events);
  return model.snapshot();
}

test('formatElapsed and describeStep keep text bounded and typed', () => {
  assert.equal(formatElapsed('2026-12-15T10:00:00.000Z', '2026-12-15T10:00:00.000Z'), '0:00');
  assert.equal(formatElapsed('2026-12-15T10:00:00.000Z', '2026-12-15T10:01:05.000Z'), '1:05');
  assert.equal(formatElapsed('bad', '2026-12-15T10:00:00.000Z'), '0:00');
  assert.equal(formatElapsed('2026-12-15T10:00:05.000Z', '2026-12-15T10:00:00.000Z'), '0:00');

  const read = describeStep({
    id: 's1',
    kind: 'read',
    status: 'active',
    title: 'Read app/appearance.js',
    summary: 'Find the current theme rules.',
    target: {kind: 'file', path: 'app/appearance.js'}
  }, 's1');
  assert.equal(read.kindLabel, 'Read');
  assert.equal(read.statusLabel, 'Active');
  assert.equal(read.mark, '●');
  assert.equal(read.target, 'app/appearance.js');
  assert.equal(read.current, true);

  const write = describeStep({id: 's2', kind: 'write', status: 'done', title: 'Write app/field.css'});
  assert.equal(write.kindLabel, 'Write');
  assert.equal(write.statusLabel, 'Done');
  assert.equal(write.mark, '✓');

  const testRow = describeStep({id: 's3', kind: 'test', status: 'failed', title: 'Run tests', test: {path: 'tests/a.test.js'}});
  assert.equal(testRow.kindLabel, 'Test');
  assert.equal(testRow.statusLabel, 'Failed');
  assert.equal(testRow.mark, '✗');
  assert.equal(testRow.target, 'tests/a.test.js');

  const unknown = describeStep({id: 's4', kind: 'custom', status: 'waiting', title: 'x'.repeat(400)});
  assert.equal(unknown.kindLabel, 'Step');
  assert.equal(unknown.statusLabel, 'Waiting');
  assert.ok(unknown.title.length <= 140);
  assert.equal(describeStep(null).kindLabel, 'Step');
});

test('idle, planning, reading, writing, running, testing and waiting render their words', () => {
  const idle = describeRunState({});
  assert.equal(idle.key, 'idle');
  assert.equal(idle.word, 'Idle');
  assert.equal(idle.summary, 'Ask the AI to build something.');
  assert.equal(idle.progress, '');
  assert.equal(idle.announcement, 'Idle. Ask the AI to build something.');
  assert.equal(idle.playback, false);

  const planning = describeRunState({
    run: {title: 'Plan', status: 'running'},
    plan: [],
    steps: [{id: 's1', kind: 'plan', status: 'active', title: 'Plan the change', summary: 'Make a plan.'}],
    currentStep: {id: 's1', kind: 'plan', status: 'active', title: 'Plan the change', summary: 'Make a plan.'},
    summary: {},
    events: []
  });
  assert.equal(planning.word, 'Planning');
  assert.equal(planning.key, 'planning');
  assert.equal(planning.stepTitle, 'Plan the change');
  assert.equal(planning.summary, 'Make a plan.');

  const readSnap = snapshotOf([
    started(),
    stepStarted(2, 's1', 'read', 'Read app/appearance.js', {target: {kind: 'file', path: 'app/appearance.js'}}),
    event(3, 'file.read', {stepId: 's1', target: {kind: 'file', path: 'app/appearance.js'}, data: {path: 'app/appearance.js', bytes: 1220, lines: 38}})
  ]);
  const reading = describeRunState(readSnap);
  assert.equal(reading.word, 'Reading');
  assert.equal(reading.key, 'reading');
  assert.equal(reading.file, 'app/appearance.js');
  assert.equal(reading.stepTitle, 'Read app/appearance.js');
  assert.equal(reading.progress, '1 of 1');
  assert.match(reading.announcement, /Reading Read app\/appearance\.js/);

  const writeSnap = snapshotOf([
    started(),
    stepStarted(2, 's1', 'write', 'Write app/appearance.js', {target: {kind: 'file', path: 'app/appearance.js'}}),
    event(3, 'file.write', {stepId: 's1', target: {kind: 'file', path: 'app/appearance.js'}, data: {path: 'app/appearance.js', action: 'write', added: 12, removed: 3}})
  ]);
  const writing = describeRunState(writeSnap);
  assert.equal(writing.word, 'Writing');
  assert.equal(writing.file, 'app/appearance.js');

  const runSnap = snapshotOf([
    started(),
    stepStarted(2, 's1', 'run', 'Run the test suite'),
    event(3, 'command.started', {stepId: 's1', data: {command: 'npm test', cwd: '.'}})
  ]);
  const running = describeRunState(runSnap);
  assert.equal(running.word, 'Running');
  assert.equal(running.key, 'running');
  assert.match(running.summary, /npm test/);
  assert.match(running.announcement, /npm test/);

  const testSnap = snapshotOf([
    started(),
    stepStarted(2, 's1', 'test', 'Run the appearance test', {target: {kind: 'test', path: 'tests/appearance.test.js'}}),
    event(3, 'test.started', {stepId: 's1', target: {kind: 'test', path: 'tests/appearance.test.js'}, data: {suite: 'appearance', count: 6}})
  ]);
  const testing = describeRunState(testSnap);
  assert.equal(testing.word, 'Testing');
  assert.match(testing.summary, /appearance/);
  assert.equal(testing.stepTitle, 'Run the appearance test');

  const waitingSnap = snapshotOf([
    started(),
    stepStarted(2, 's1', 'ask', 'Ask to apply'),
    event(3, 'approval.requested', {stepId: 's1', data: {question: 'Apply the change?', options: ['Yes', 'No']}})
  ]);
  const waiting = describeRunState(waitingSnap);
  assert.equal(waiting.word, 'Waiting for you');
  assert.equal(waiting.key, 'waiting');
  assert.equal(waiting.question, 'Apply the change?');
  assert.deepEqual(waiting.options, ['Yes', 'No']);
  assert.match(waiting.summary, /Apply the change\?/);
  assert.match(waiting.summary, /Yes \/ No/);
  assert.match(waiting.announcement, /Waiting for you/);
});

test('paused, done, failed and stopped states render with the right actions', () => {
  const activeSnap = snapshotOf([
    started(),
    stepStarted(2, 's1', 'read', 'Read app/appearance.js', {target: {kind: 'file', path: 'app/appearance.js'}})
  ]);
  const paused = describeRunState({...activeSnap, paused: true});
  assert.equal(paused.key, 'paused');
  assert.equal(paused.word, 'Paused');
  assert.equal(paused.announcement.startsWith('Paused:'), true);

  const modelPaused = describeRunState({...activeSnap, run: {...activeSnap.run, status: 'paused'}});
  assert.equal(modelPaused.key, 'paused');

  const doneSnap = snapshotOf([
    started(),
    stepStarted(2, 's1', 'write', 'Write app/appearance.js', {target: {kind: 'file', path: 'app/appearance.js'}}),
    event(3, 'file.write', {stepId: 's1', target: {kind: 'file', path: 'app/appearance.js'}, data: {path: 'app/appearance.js', action: 'write', added: 12, removed: 3, bytes: 1680, lines: 47}}),
    stepStarted(4, 's2', 'write', 'Write app/field.css', {target: {kind: 'file', path: 'app/field.css'}}),
    event(5, 'file.write', {stepId: 's2', target: {kind: 'file', path: 'app/field.css'}, data: {path: 'app/field.css', action: 'write', added: 8, removed: 0}}),
    stepStarted(6, 's3', 'summarize', 'Summarize the change'),
    event(7, 'summary.updated', {stepId: 's3', data: {filesWritten: ['app/appearance.js', 'app/field.css'], added: 20, removed: 3}}),
    event(8, 'run.finished', {data: {status: 'done'}})
  ]);
  const done = describeRunState(doneSnap);
  assert.equal(done.key, 'done');
  assert.equal(done.word, 'Done');
  assert.equal(done.summary, '2 files changed');
  assert.equal(done.progress, '3 of 3');
  assert.equal(done.showReview, true);
  assert.equal(done.showRetry, false);
  assert.equal(done.terminal, true);
  assert.match(done.announcement, /Done: 2 files changed/);

  const failedSnap = snapshotOf([
    started(),
    stepStarted(2, 's1', 'run', 'Run the build'),
    event(3, 'run.failed', {data: {message: 'Build stopped: missing dependency', lastGoodStep: 's1'}})
  ]);
  const failed = describeRunState(failedSnap);
  assert.equal(failed.key, 'failed');
  assert.equal(failed.word, 'Failed');
  assert.match(failed.summary, /missing dependency/);
  assert.equal(failed.showRetry, true);
  assert.equal(failed.showReview, false);
  assert.match(failed.announcement, /^Failed:/);

  const stoppedSnap = snapshotOf([
    started(),
    stepStarted(2, 's1', 'run', 'Run the build'),
    event(3, 'run.cancelled', {data: {reason: 'Stopped by the user'}})
  ]);
  const stopped = describeRunState(stoppedSnap);
  assert.equal(stopped.key, 'stopped');
  assert.equal(stopped.word, 'Stopped');
  assert.match(stopped.summary, /Stopped by the user/);
});

test('no-steps terminal runs, gaps and unknown steps are shown honestly', () => {
  const noStepsSnap = snapshotOf([
    started(),
    event(2, 'run.finished', {data: {status: 'done'}})
  ]);
  const noSteps = describeRunState(noStepsSnap);
  assert.equal(noSteps.key, 'done');
  assert.equal(noSteps.noSteps, true);
  assert.equal(noSteps.summary, 'The workflow did not report steps. Showing the answer only.');
  assert.equal(noSteps.steps.length, 0);

  const gapSnap = snapshotOf([
    started(1),
    stepStarted(2, 's1', 'read', 'Read one file'),
    stepStarted(5, 's2', 'read', 'Read two file')
  ]);
  const gap = describeRunState(gapSnap);
  assert.equal(gap.gaps.length, 1);
  assert.equal(gap.gaps[0].missing, 2);
  assert.equal(gap.gapLabel, 'Steps missing (2)');

  const unknownSnap = {
    run: {title: 'Custom run', status: 'running'},
    steps: [{id: 'x1', kind: 'mystery', status: 'active', title: 'Unknown step'}],
    currentStep: {id: 'x1', kind: 'mystery', status: 'active', title: 'Unknown step'},
    summary: {},
    gaps: [],
    events: []
  };
  const unknown = describeRunState(unknownSnap);
  assert.equal(unknown.steps[0].kindLabel, 'Step');
  assert.equal(unknown.steps[0].title, 'Unknown step');
});

test('the demo player state maps through idle, active, paused, summarizing and done', () => {
  const fixture = createDemoFixture();
  const player = createDemoPlayer();
  const atStart = describeRunState(player.getState());
  assert.equal(atStart.key, 'idle');
  assert.equal(atStart.playback, true);
  assert.equal(atStart.progress, '0 of 8');
  assert.equal(atStart.label.includes('Scripted demo'), true);
  assert.equal(atStart.title, 'Add a dark-mode toggle');

  const seen = [atStart.word];
  for (let index = 1; index <= 8; index++) {
    const state = player.stepForward();
    const info = describeRunState(state);
    if (index === 1) {
      assert.equal(info.key, 'paused');
      assert.equal(info.word, 'Paused');
      assert.equal(info.stepTitle, 'Plan');
    }
    const playing = describeRunState({...state, playing: true});
    seen.push(playing.word);
    if (index === 2) {
      assert.equal(playing.word, 'Reading');
      assert.equal(playing.file, 'app/appearance.js');
      assert.equal(playing.progress, '2 of 8');
    }
    if (index === 4) assert.equal(playing.word, 'Writing');
    if (index === 5) assert.equal(playing.file, 'app/field.css');
    if (index === 6) assert.equal(playing.word, 'Testing');
    if (index === 7) assert.equal(playing.word, 'Summarizing');
    if (index === 8) {
      assert.equal(playing.key, 'done');
      assert.equal(playing.word, 'Done');
      assert.equal(playing.summary, '2 files changed');
      assert.equal(playing.showReview, true);
      assert.equal(playing.playing, true);
    }
  }
  assert.deepEqual(seen, ['Idle', 'Planning', 'Reading', 'Reading', 'Writing', 'Writing', 'Testing', 'Summarizing', 'Done']);

  player.restart();
  player.setReducedMotion(true);
  const reduced = describeRunState(player.getState());
  assert.equal(reduced.reducedMotion, true);
  assert.equal(reduced.motion, 'none');
  player.destroy();

  // The fixture's own run metadata keeps the scripted label and title.
  const fixtureSnap = snapshotOf(fixture.events);
  const done = describeRunState(fixtureSnap);
  assert.equal(done.key, 'done');
  assert.equal(done.title, 'Add a dark-mode toggle');
  assert.equal(done.steps.length, 8);
  assert.equal(done.steps[1].kindLabel, 'Read');
  assert.equal(done.steps[3].kindLabel, 'Write');
  assert.equal(done.steps[5].kindLabel, 'Test');
  assert.equal(done.steps[3].current, false);
});

test('one short announcement is kept per step, not per message delta', () => {
  const first = snapshotOf([
    started(),
    stepStarted(2, 's1', 'read', 'Read app/appearance.js'),
    event(3, 'message.delta', {stepId: 's1', data: {text: 'Looking at the theme rules. '}})
  ]);
  const second = snapshotOf([
    started(),
    stepStarted(2, 's1', 'read', 'Read app/appearance.js'),
    event(3, 'message.delta', {stepId: 's1', data: {text: 'Looking at the theme rules. '}}),
    event(4, 'message.delta', {stepId: 's1', data: {text: 'The toggle belongs near the header.'}})
  ]);
  const firstInfo = describeRunState(first);
  const secondInfo = describeRunState(second);
  assert.equal(firstInfo.announcement, secondInfo.announcement);
  assert.ok(firstInfo.announcement.length <= 180);

  const nextStep = describeRunState(snapshotOf([
    started(),
    stepStarted(2, 's1', 'read', 'Read app/appearance.js'),
    event(3, 'step.finished', {stepId: 's1', data: {status: 'done'}}),
    stepStarted(4, 's2', 'write', 'Write app/appearance.js')
  ]));
  assert.notEqual(nextStep.announcement, firstInfo.announcement);
  assert.match(nextStep.announcement, /Writing/);
});
