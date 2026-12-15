// Scripted demo player for the AI workflow view (AW03).
//
// A small, DOM-free controller for the fixture in app/ai-run-fixture.js. It
// feeds the fixture's events into app/ai-run-model.js one scripted step at a
// time. The view (AW04) subscribes and renders state.snapshot; this module
// never touches the DOM, the network or storage.

import {createRunModel} from './ai-run-model.js';
import {
  createDemoFixture,
  DEMO_BASE_INTERVAL_MS,
  DEMO_LABEL,
  DEMO_RUN_ID,
  DEMO_SPEEDS,
  DEMO_TITLE
} from './ai-run-fixture.js';

function copy(value) {
  return JSON.parse(JSON.stringify(value));
}

const defaultScheduler = {
  setTimeout(callback, delay) {
    return setTimeout(callback, delay);
  },
  clearTimeout(id) {
    clearTimeout(id);
  }
};

function buildStages(fixture) {
  const steps = Array.isArray(fixture.steps) ? fixture.steps : [];
  const events = Array.isArray(fixture.events) ? fixture.events : [];
  const stepIds = steps.map(step => step.id);
  const stepSet = new Set(stepIds);
  const prelude = [];
  const lists = new Map(stepIds.map(id => [id, []]));
  let inSteps = false;
  let current = null;
  for (const event of events) {
    if (!event || typeof event !== 'object') continue;
    if (event.kind === 'step.started' && stepSet.has(event.stepId)) {
      current = event.stepId;
      inSteps = true;
      lists.get(current).push(event);
      continue;
    }
    if (event.stepId && stepSet.has(event.stepId)) {
      current = event.stepId;
      lists.get(current).push(event);
      continue;
    }
    if (['run.finished', 'run.failed', 'run.cancelled'].includes(event.kind) && stepIds.length) {
      const target = current && lists.has(current) ? current : stepIds[stepIds.length - 1];
      lists.get(target).push(event);
      continue;
    }
    if (!inSteps) prelude.push(event);
    else {
      const target = current && lists.has(current) ? current : stepIds[stepIds.length - 1];
      if (target) lists.get(target).push(event);
      else prelude.push(event);
    }
  }
  return {
    prelude,
    stages: steps.map(step => ({step: copy(step), events: lists.get(step.id) || []}))
  };
}

function validSpeed(value) {
  return DEMO_SPEEDS.includes(value);
}

export function createDemoPlayer(options = {}) {
  const fixture = options.fixture ? copy(options.fixture) : createDemoFixture();
  const steps = Array.isArray(fixture.steps) ? fixture.steps : [];
  const {prelude, stages} = buildStages(fixture);
  const total = stages.length;
  const scheduler = options.scheduler || defaultScheduler;
  const intervalMs = Number.isFinite(options.intervalMs) && options.intervalMs > 0
    ? options.intervalMs
    : DEMO_BASE_INTERVAL_MS;
  const initialSpeed = options.speed === undefined ? 1 : options.speed;
  if (!validSpeed(initialSpeed)) {
    throw new RangeError('Speed must be 0.5, 1 or 2.');
  }
  let speed = initialSpeed;
  let reducedMotion = options.reducedMotion === true;
  let index = 0;
  let playing = false;
  let timer = null;
  let model = null;
  const listeners = new Set();
  const runId = fixture.runId || DEMO_RUN_ID;

  function openAt(nextIndex) {
    const clamped = Math.max(0, Math.min(total, Number.isFinite(nextIndex) ? Math.trunc(nextIndex) : 0));
    model = createRunModel({runId});
    model.applyAll(prelude);
    for (let stageIndex = 0; stageIndex < clamped; stageIndex++) {
      model.applyAll(stages[stageIndex].events);
    }
    index = clamped;
  }

  function clearTimer() {
    if (timer !== null && timer !== undefined) {
      scheduler.clearTimeout(timer);
      timer = null;
    }
  }

  function delay() {
    return Math.max(1, intervalMs / speed);
  }

  function getState() {
    const snapshot = model.snapshot();
    const step = index > 0 ? copy(stages[index - 1].step) : null;
    return {
      index,
      total,
      step,
      stepNumber: index,
      playing,
      speed,
      reducedMotion,
      motion: reducedMotion ? 'none' : 'step',
      finished: index >= total,
      atStart: index === 0,
      atEnd: index >= total,
      progressLabel: `${index} of ${total}`,
      label: fixture.label || DEMO_LABEL,
      title: fixture.title || DEMO_TITLE,
      scripted: true,
      fixture: {runId, title: fixture.title || DEMO_TITLE, label: fixture.label || DEMO_LABEL},
      snapshot
    };
  }

  function notify() {
    if (!listeners.size) return;
    const state = getState();
    for (const listener of [...listeners]) listener(state);
  }

  function arm() {
    clearTimer();
    if (!playing) return;
    timer = scheduler.setTimeout(tick, delay());
  }

  function tick() {
    timer = null;
    if (!playing) return;
    if (index >= total) {
      playing = false;
      notify();
      return;
    }
    openAt(index + 1);
    if (index >= total) playing = false;
    notify();
    if (playing) arm();
  }

  function pauseInternal() {
    playing = false;
    clearTimer();
  }

  function play() {
    if (!playing) {
      if (index >= total) openAt(0);
      if (total > 0) {
        playing = true;
        notify();
        arm();
      }
    }
    return getState();
  }

  function pause() {
    if (playing || timer !== null) {
      pauseInternal();
      notify();
    }
    return getState();
  }

  function toggle() {
    return playing ? pause() : play();
  }

  function stepForward() {
    pauseInternal();
    if (index < total) openAt(index + 1);
    notify();
    return getState();
  }

  function stepBack() {
    pauseInternal();
    if (index > 0) openAt(index - 1);
    notify();
    return getState();
  }

  function restart() {
    pauseInternal();
    openAt(0);
    notify();
    return getState();
  }

  function jumpTo(nextIndex) {
    if (!Number.isFinite(nextIndex)) return getState();
    pauseInternal();
    openAt(nextIndex);
    notify();
    return getState();
  }

  function setSpeed(nextSpeed) {
    if (!validSpeed(nextSpeed)) {
      throw new RangeError('Speed must be 0.5, 1 or 2.');
    }
    if (speed === nextSpeed) return getState();
    speed = nextSpeed;
    if (playing) arm();
    notify();
    return getState();
  }

  function setReducedMotion(next) {
    const flag = next === true;
    if (reducedMotion === flag) return getState();
    reducedMotion = flag;
    if (reducedMotion && playing) pauseInternal();
    notify();
    return getState();
  }

  function subscribe(listener) {
    if (typeof listener !== 'function') throw new TypeError('A player listener must be a function.');
    listeners.add(listener);
    return () => listeners.delete(listener);
  }

  function destroy() {
    pauseInternal();
    listeners.clear();
  }

  openAt(0);

  // Auto-play is opt-in and is disabled when reduced motion is requested.
  if (options.autoPlay === true && !reducedMotion && total > 0) {
    playing = true;
    arm();
  }

  return {
    play,
    pause,
    toggle,
    stepForward,
    stepBack,
    restart,
    jumpTo,
    setSpeed,
    setReducedMotion,
    subscribe,
    destroy,
    getState,
    steps() {
      return copy(steps);
    }
  };
}
