import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRunModel, validateEvent} from '../app/ai-run-model.js';
import {
  createDemoFixture,
  DEMO_BASE_INTERVAL_MS,
  DEMO_LABEL,
  DEMO_RUN_ID,
  DEMO_SPEEDS,
  DEMO_STEPS,
  DEMO_TITLE
} from '../app/ai-run-fixture.js';
import {createDemoPlayer} from '../app/ai-run-demo.js';

class FakeScheduler {
  constructor() {
    this.now = 0;
    this.nextId = 0;
    this.timers = new Map();
  }

  setTimeout(callback, delay) {
    const id = ++this.nextId;
    this.timers.set(id, {callback, at: this.now + Math.max(0, Number(delay) || 0)});
    return id;
  }

  clearTimeout(id) {
    this.timers.delete(id);
  }

  get pending() {
    return this.timers.size;
  }

  advance(ms) {
    const end = this.now + ms;
    for (let guard = 0; guard < 10000; guard++) {
      let next = null;
      for (const entry of this.timers.entries()) {
        if (entry[1].at <= end && (!next || entry[1].at < next[1].at)) next = entry;
      }
      if (!next) break;
      const [id, timer] = next;
      this.timers.delete(id);
      this.now = timer.at;
      timer.callback();
    }
    this.now = end;
  }
}

function fixtureProjection() {
  const fixture = createDemoFixture();
  const model = createRunModel();
  const results = model.applyAll(fixture.events);
  return {fixture, model, results};
}

test('the fixture is deterministic, self-contained and has eight steps', () => {
  const first = createDemoFixture();
  const second = createDemoFixture();
  assert.deepEqual(first, second);
  assert.notEqual(first, second);
  assert.equal(first.runId, DEMO_RUN_ID);
  assert.equal(first.title, DEMO_TITLE);
  assert.equal(first.label, DEMO_LABEL);
  assert.equal(first.scripted, true);
  assert.equal(first.steps.length, 8);
  assert.deepEqual(first.steps, JSON.parse(JSON.stringify(DEMO_STEPS)));
  assert.deepEqual(DEMO_SPEEDS, [0.5, 1, 2]);
  assert.equal(DEMO_BASE_INTERVAL_MS, 1600);
  assert.ok(DEMO_LABEL.includes('Scripted demo'));
  assert.ok(DEMO_LABEL.includes('No model'));
  assert.ok(DEMO_LABEL.includes('no external requests'));
  assert.ok(DEMO_LABEL.includes('no files changed'));

  // Changing one copy must not bleed into the template or the next copy.
  first.events[0].data.title = 'Mutated';
  first.steps[0].title = 'Mutated';
  const third = createDemoFixture();
  assert.equal(third.events[0].data.title, DEMO_TITLE);
  assert.equal(third.steps[0].title, 'Plan');

  assert.equal(third.events.length, 28);
  assert.deepEqual(third.events.map(event => event.seq), Array.from({length: 28}, (_, index) => index + 1));
  assert.equal(new Set(third.events.map(event => event.id)).size, 28);
  assert.ok(third.events.every(event => event.v === 1 && event.runId === DEMO_RUN_ID));
  assert.ok(third.events.every(event => !Number.isNaN(Date.parse(event.ts))));
  for (let index = 1; index < third.events.length; index++) {
    assert.ok(Date.parse(third.events[index].ts) > Date.parse(third.events[index - 1].ts));
  }

  const started = third.events.filter(event => event.kind === 'step.started');
  const finished = third.events.filter(event => event.kind === 'step.finished');
  assert.equal(started.length, 8);
  assert.equal(finished.length, 8);
  assert.deepEqual(started.map(event => event.stepId), ['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's8']);
  assert.deepEqual(finished.map(event => event.stepId), ['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's8']);
  assert.ok(finished.every(event => event.data.status === 'done'));

  // Synthetic diffs and test results are labelled so the view can say so.
  const diffs = third.events.filter(event => event.kind === 'file.diff');
  assert.equal(diffs.length, 2);
  assert.ok(diffs.every(event => event.data.synthetic === true));
  const tests = third.events.filter(event => event.kind === 'test.started' || event.kind === 'test.finished');
  assert.equal(tests.length, 2);
  assert.ok(tests.every(event => event.data.synthetic === true));

  // No event asks for an external resource or carries a URL.
  const json = JSON.stringify(third);
  for (const token of ['http://', 'https://', 'fetch(', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'sendBeacon']) {
    assert.ok(!json.includes(token), `fixture contains ${token}`);
  }
});

test('the fixture validates and projects to the eight-step scripted run', () => {
  const {fixture, model, results} = fixtureProjection();
  assert.equal(results.length, fixture.events.length);
  assert.ok(results.every(result => result.accepted));
  assert.deepEqual(model.gaps(), []);
  assert.deepEqual(model.collapsed(), {events: 0, steps: 0});
  assert.deepEqual(model.plan(), ['Read the theme code', 'Add the toggle', 'Run the test']);

  const run = model.run();
  assert.equal(run.id, DEMO_RUN_ID);
  assert.equal(run.title, DEMO_TITLE);
  assert.equal(run.workflow, 'chat');
  assert.equal(run.goal, 'Add a theme toggle and test it.');
  assert.equal(run.actor, 'Codefield demo');
  assert.equal(run.model, 'scripted');
  assert.equal(run.privacy, 'code');
  assert.equal(run.status, 'done');
  assert.ok(run.startedAt);
  assert.ok(run.endedAt);

  const steps = model.steps();
  assert.equal(steps.length, 8);
  assert.deepEqual(steps.map(step => step.id), ['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's8']);
  assert.deepEqual(steps.map(step => step.kind), ['plan', 'read', 'read', 'write', 'write', 'test', 'summarize', 'finish']);
  assert.ok(steps.every(step => step.status === 'done'));
  assert.equal(steps[0].summary, 'Read the theme code, add a toggle, run the test.');
  assert.equal(steps[1].summary, 'Find the current theme rules.');
  assert.equal(steps[2].summary, 'Find the header where the toggle belongs.');
  assert.equal(steps[3].summary, 'Add the toggle state and the saved choice.');
  assert.equal(steps[4].summary, 'Add the toggle styles next to the theme rules.');
  assert.equal(steps[5].summary, 'Run the appearance test.');
  assert.equal(steps[6].summary, '2 files changed, 1 test passed, no new dependency.');
  assert.equal(steps[7].summary, 'Ready for review.');
  assert.equal(model.currentStep().id, 's8');
  assert.equal(model.currentStep().kind, 'finish');

  const map = model.fileMap();
  assert.deepEqual(map.files.map(file => file.path), [
    'app/appearance.js',
    'app/index.html',
    'app/field.css',
    'tests/appearance.test.js'
  ]);
  const appearance = map.files.find(file => file.path === 'app/appearance.js');
  assert.equal(appearance.reads, 1);
  assert.equal(appearance.writes, 1);
  assert.equal(appearance.added, 12);
  assert.equal(appearance.removed, 3);
  assert.equal(appearance.bytes, 1680);
  assert.equal(appearance.lines, 47);
  assert.equal(appearance.language, 'javascript');
  assert.equal(appearance.revision, 'r2');
  assert.equal(appearance.sensitive, false);
  const html = map.files.find(file => file.path === 'app/index.html');
  assert.equal(html.reads, 1);
  assert.equal(html.writes, 0);
  assert.equal(html.bytes, 1840);
  assert.equal(html.lines, 52);
  const css = map.files.find(file => file.path === 'app/field.css');
  assert.equal(css.reads, 0);
  assert.equal(css.writes, 1);
  assert.equal(css.added, 8);
  assert.equal(css.removed, 0);
  const testFile = map.files.find(file => file.path === 'tests/appearance.test.js');
  assert.deepEqual(testFile.tests, {count: 6, passed: 6, failed: 0, skipped: 0, status: 'pass'});
  assert.equal(map.edges.length, 4);
  assert.deepEqual(map.edges.map(edge => [edge.stepId, edge.path, edge.action]), [
    ['s2', 'app/appearance.js', 'read'],
    ['s3', 'app/index.html', 'read'],
    ['s4', 'app/appearance.js', 'write'],
    ['s5', 'app/field.css', 'write']
  ]);
  assert.equal(map.tests.length, 1);
  assert.equal(map.tests[0].passed, 6);
  assert.equal(map.tests[0].failed, 0);
  assert.equal(map.tests[0].path, 'tests/appearance.test.js');

  const summary = model.summary();
  assert.equal(summary.currentFile, 'app/field.css');
  assert.equal(summary.currentAction, 'write');
  assert.deepEqual(summary.filesRead, ['app/appearance.js', 'app/index.html']);
  assert.deepEqual(summary.filesWritten, ['app/appearance.js', 'app/field.css']);
  assert.equal(summary.added, 20);
  assert.equal(summary.removed, 3);
  assert.deepEqual(summary.commands, []);
  assert.equal(summary.tests.length, 1);
  assert.equal(summary.tests[0].passed, 6);
  assert.equal(summary.risk, 'No new dependency');
  assert.equal(summary.blocker, '');
  assert.equal(summary.nextHumanAction, 'Review the diff and try the toggle.');

  const evidenceText = JSON.stringify(steps.map(step => step.evidence));
  assert.ok(evidenceText.includes('themeToggle'));
  assert.ok(evidenceText.includes('.theme-toggle'));
  assert.ok(evidenceText.includes('plannedSteps'));
  assert.ok(evidenceText.includes('6'));
});

test('every fixture event passes the model validator when applied in order', () => {
  const fixture = createDemoFixture();
  const model = createRunModel({runId: DEMO_RUN_ID});
  for (const raw of fixture.events) {
    const check = validateEvent(raw, {privacy: raw.kind === 'file.diff' ? 'code' : 'metadata'});
    assert.equal(check.ok, true, raw.id + ': ' + check.reason);
    assert.equal(model.apply(raw).accepted, true, raw.id);
  }
  const check = validateEvent({...fixture.events[0], v: 2});
  assert.equal(check.ok, false);
  assert.equal(check.reason, 'unsupported_version');
});

test('the player starts at index 0 with the run open and no steps yet', () => {
  const player = createDemoPlayer();
  const state = player.getState();
  assert.equal(state.index, 0);
  assert.equal(state.total, 8);
  assert.equal(state.stepNumber, 0);
  assert.equal(state.step, null);
  assert.equal(state.playing, false);
  assert.equal(state.speed, 1);
  assert.equal(state.reducedMotion, false);
  assert.equal(state.motion, 'step');
  assert.equal(state.finished, false);
  assert.equal(state.atStart, true);
  assert.equal(state.atEnd, false);
  assert.equal(state.progressLabel, '0 of 8');
  assert.equal(state.label, DEMO_LABEL);
  assert.equal(state.title, DEMO_TITLE);
  assert.equal(state.scripted, true);
  assert.equal(state.fixture.runId, DEMO_RUN_ID);
  assert.equal(state.snapshot.run.id, DEMO_RUN_ID);
  assert.equal(state.snapshot.run.status, 'running');
  assert.equal(state.snapshot.steps.length, 0);
  assert.equal(state.snapshot.currentStep, null);
  assert.deepEqual(state.snapshot.plan, []);
  assert.equal(player.steps().length, 8);
  player.destroy();
});

test('step forward and step back walk all eight deterministic steps in order', () => {
  const player = createDemoPlayer();
  const states = [];
  const unsubscribe = player.subscribe(state => states.push(state));
  const expectedKinds = ['plan', 'read', 'read', 'write', 'write', 'test', 'summarize', 'finish'];
  const expectedIds = ['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's8'];

  for (let index = 1; index <= 8; index++) {
    const state = player.stepForward();
    assert.equal(state.index, index);
    assert.equal(state.stepNumber, index);
    assert.equal(state.playing, false);
    assert.equal(state.step.id, expectedIds[index - 1]);
    assert.equal(state.step.kind, expectedKinds[index - 1]);
    assert.equal(state.snapshot.steps.length, index);
    assert.equal(state.snapshot.steps[index - 1].status, 'done');
    assert.equal(state.snapshot.currentStep.id, expectedIds[index - 1]);
    if (index < 8) {
      assert.equal(state.finished, false);
      assert.equal(state.snapshot.run.status, 'running');
      assert.equal(state.snapshot.plan.length, 3);
    } else {
      assert.equal(state.finished, true);
      assert.equal(state.atEnd, true);
      assert.equal(state.progressLabel, '8 of 8');
      assert.equal(state.snapshot.run.status, 'done');
      assert.equal(state.snapshot.fileMap.files.length, 4);
      assert.equal(state.snapshot.summary.added, 20);
    }
  }
  assert.equal(states.length, 8);
  assert.equal(states[7].snapshot.run.status, 'done');

  const end = player.stepForward();
  assert.equal(end.index, 8);
  assert.equal(states.length, 9);

  const back = player.stepBack();
  assert.equal(back.index, 7);
  assert.equal(back.snapshot.steps.length, 7);
  assert.equal(back.snapshot.run.status, 'running');
  assert.equal(back.finished, false);
  assert.equal(back.snapshot.currentStep.id, 's7');
  for (let index = 0; index < 7; index++) player.stepBack();
  const start = player.stepBack();
  assert.equal(start.index, 0);
  assert.deepEqual(start.snapshot.steps, []);
  assert.equal(start.snapshot.run.status, 'running');
  assert.equal(player.stepBack().index, 0);

  unsubscribe();
  const before = states.length;
  player.stepForward();
  assert.equal(states.length, before);
  player.destroy();
});

test('play advances on the scheduler, pauses, resumes and stops at the end', () => {
  const scheduler = new FakeScheduler();
  const player = createDemoPlayer({scheduler});
  const states = [];
  player.subscribe(state => states.push(state));

  const started = player.play();
  assert.equal(started.playing, true);
  assert.equal(started.index, 0);
  assert.equal(scheduler.pending, 1);
  assert.equal(states.length, 1);

  scheduler.advance(800);
  assert.equal(player.getState().index, 0);
  scheduler.advance(799);
  assert.equal(player.getState().index, 0);
  scheduler.advance(1);
  assert.equal(player.getState().index, 1);
  assert.equal(player.getState().step.id, 's1');
  assert.equal(player.getState().playing, true);

  const paused = player.pause();
  assert.equal(paused.playing, false);
  assert.equal(paused.index, 1);
  assert.equal(scheduler.pending, 0);
  scheduler.advance(20000);
  assert.equal(player.getState().index, 1);
  assert.equal(scheduler.pending, 0);

  player.play();
  scheduler.advance(1600);
  assert.equal(player.getState().index, 2);
  assert.equal(player.getState().step.id, 's2');

  scheduler.advance(1600 * 6);
  const end = player.getState();
  assert.equal(end.index, 8);
  assert.equal(end.playing, false);
  assert.equal(end.finished, true);
  assert.equal(end.atEnd, true);
  assert.equal(end.snapshot.run.status, 'done');
  assert.equal(scheduler.pending, 0);
  assert.ok(states.length >= 10);

  // Play at the end replays from step 1.
  const replay = player.play();
  assert.equal(replay.index, 0);
  assert.equal(replay.playing, true);
  assert.equal(scheduler.pending, 1);
  scheduler.advance(1600);
  assert.equal(player.getState().index, 1);
  player.destroy();
});

test('speed changes the interval while playing and rejects unknown speeds', () => {
  const scheduler = new FakeScheduler();
  assert.throws(() => createDemoPlayer({speed: 3}), RangeError);
  const player = createDemoPlayer({scheduler});
  assert.throws(() => player.setSpeed(0), RangeError);
  assert.throws(() => player.setSpeed('fast'), RangeError);

  assert.equal(player.setSpeed(2).speed, 2);
  player.play();
  assert.equal(scheduler.pending, 1);
  scheduler.advance(799);
  assert.equal(player.getState().index, 0);
  scheduler.advance(1);
  assert.equal(player.getState().index, 1);

  const faster = player.getState();
  assert.equal(faster.speed, 2);
  scheduler.advance(800);
  assert.equal(player.getState().index, 2);

  player.setSpeed(0.5);
  assert.equal(scheduler.pending, 1);
  scheduler.advance(3199);
  assert.equal(player.getState().index, 2);
  scheduler.advance(1);
  assert.equal(player.getState().index, 3);
  assert.equal(player.getState().step.id, 's3');

  const pausedSpeed = player.setSpeed(1);
  assert.equal(pausedSpeed.speed, 1);
  assert.equal(player.pause().speed, 1);
  player.destroy();
});

test('reduced motion removes autoplay and the step transition but manual play still works', () => {
  const scheduler = new FakeScheduler();
  const auto = createDemoPlayer({scheduler, autoPlay: true, reducedMotion: true});
  const state = auto.getState();
  assert.equal(state.reducedMotion, true);
  assert.equal(state.motion, 'none');
  assert.equal(state.playing, false);
  assert.equal(scheduler.pending, 0);
  scheduler.advance(20000);
  assert.equal(auto.getState().index, 0);
  const manual = auto.play();
  assert.equal(manual.playing, true);
  assert.equal(manual.motion, 'none');
  scheduler.advance(1600);
  assert.equal(auto.getState().index, 1);
  assert.equal(auto.getState().motion, 'none');
  auto.destroy();

  const normalScheduler = new FakeScheduler();
  const normal = createDemoPlayer({scheduler: normalScheduler, autoPlay: true});
  assert.equal(normal.getState().playing, true);
  assert.equal(normal.getState().motion, 'step');
  assert.equal(normalScheduler.pending, 1);
  normalScheduler.advance(1600);
  assert.equal(normal.getState().index, 1);
  const reduced = normal.setReducedMotion(true);
  assert.equal(reduced.reducedMotion, true);
  assert.equal(reduced.motion, 'none');
  assert.equal(reduced.playing, false);
  assert.equal(normalScheduler.pending, 0);
  normalScheduler.advance(10000);
  assert.equal(normal.getState().index, 1);
  const backToFull = normal.setReducedMotion(false);
  assert.equal(backToFull.motion, 'step');
  assert.equal(normal.play().playing, true);
  normalScheduler.advance(1600);
  assert.equal(normal.getState().index, 2);
  normal.destroy();
});

test('jump, restart, toggle and destroy keep the player bounded and clean', () => {
  const scheduler = new FakeScheduler();
  const player = createDemoPlayer({scheduler});
  const listener = state => {
    player.last = state.index;
  };
  const unsubscribe = player.subscribe(listener);
  assert.equal(player.jumpTo(5).index, 5);
  assert.equal(player.getState().snapshot.steps.length, 5);
  assert.equal(player.jumpTo(99).index, 8);
  assert.equal(player.getState().finished, true);
  assert.equal(player.jumpTo(-4).index, 0);
  assert.equal(player.jumpTo('3').index, 0);

  const toggled = player.toggle();
  assert.equal(toggled.playing, true);
  assert.equal(scheduler.pending, 1);
  const paused = player.toggle();
  assert.equal(paused.playing, false);
  assert.equal(scheduler.pending, 0);

  player.jumpTo(4);
  const restarted = player.restart();
  assert.equal(restarted.index, 0);
  assert.equal(restarted.playing, false);
  assert.equal(restarted.snapshot.steps.length, 0);
  assert.equal(player.last, 0);
  unsubscribe();

  player.play();
  assert.equal(scheduler.pending, 1);
  player.destroy();
  assert.equal(scheduler.pending, 0);
  scheduler.advance(20000);
  assert.equal(player.getState().index, 0);
  assert.equal(player.getState().playing, false);
  assert.throws(() => player.subscribe('not a function'), TypeError);
});

test('two players with the same controls produce identical states', () => {
  const a = createDemoPlayer();
  const b = createDemoPlayer();
  for (let index = 0; index < 8; index++) {
    assert.deepEqual(a.stepForward(), b.stepForward());
  }
  assert.deepEqual(a.getState(), b.getState());
  assert.deepEqual(a.stepBack(), b.stepBack());
  assert.deepEqual(a.restart(), b.restart());
  a.destroy();
  b.destroy();
});

test('returned state is isolated from the player and the modules use no network APIs', () => {
  const player = createDemoPlayer();
  const state = player.stepForward();
  state.snapshot.steps[0].title = 'Mutated';
  state.snapshot.run.title = 'Mutated';
  const fresh = player.getState();
  assert.equal(fresh.snapshot.steps[0].title, 'Plan');
  assert.equal(fresh.snapshot.run.title, DEMO_TITLE);

  const errors = [];
  const originalError = console.error;
  const originalWarn = console.warn;
  console.error = (...args) => errors.push(args.join(' '));
  console.warn = (...args) => errors.push(args.join(' '));
  try {
    const scheduler = new FakeScheduler();
    const run = createDemoPlayer({scheduler, autoPlay: true});
    for (let index = 0; index < 20; index++) scheduler.advance(1600);
    assert.equal(run.getState().finished, true);
    run.restart();
    run.setSpeed(2);
    run.jumpTo(8);
    run.destroy();
  } finally {
    console.error = originalError;
    console.warn = originalWarn;
  }
  assert.deepEqual(errors, []);

  for (const file of ['app/ai-run-fixture.js', 'app/ai-run-demo.js']) {
    const source = readFileSync(new URL('../' + file, import.meta.url), 'utf8');
    for (const token of ['fetch(', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'sendBeacon', 'http://', 'https://']) {
      assert.ok(!source.includes(token), `${file} contains ${token}`);
    }
  }
  player.destroy();
});
