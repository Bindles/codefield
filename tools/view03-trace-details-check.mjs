// VIEW03 browser check: step through a real recorded trace walkthrough one
// change at a time, compare displayed line/values to the recorded run, open
// on-demand Inspect details (previous value, stack, output), and verify
// keyboard and reduced-motion behavior.
//
//   node tools/view03-trace-details-check.mjs http://127.0.0.1:8766
//
// Fresh browser profiles at 390x844 and 1440x900. Run against a rebuilt app or
// an isolated preview server; the check never writes project files.

import {openBrowser, sleep} from './lib/browser-session.mjs';

const rawBase = process.argv[2] || process.env.CODEFIELD_URL || 'http://127.0.0.1:8766';
const base = rawBase.replace(/\/+$/, '').replace(/\/app$/, '');
const appBase = base + '/app';
const LESSON_URL = appBase + '/learn.html?lesson=arrays-loops&language=javascript';

let checks = 0;
let failures = 0;
function check(ok, label, detail = '') {
  checks += 1;
  if (ok) {
    console.log('  ✓ ' + label);
  } else {
    failures += 1;
    console.error('  ✗ ' + label + (detail ? ' :: ' + detail : ''));
  }
}

const norm = value => String(value ?? '').replace(/\s+/g, ' ').trim();

function variablesOf(step) {
  const raw = Array.isArray(step?.variables) ? step.variables
    : Array.isArray(step?.snapshot?.vars) ? step.snapshot.vars : [];
  return raw
    .filter(item => item && item.name && !String(item.name).startsWith('__'))
    .map(item => ({name: String(item.name), value: String(item.value ?? item.display ?? '')}));
}

function expectedPrevious(rawSteps, rawStep) {
  const index = Number.isInteger(rawStep?.index) ? rawStep.index : rawSteps.indexOf(rawStep);
  const previous = index > 0 ? rawSteps[index - 1] : null;
  if (!previous) return {kind: 'unavailable', message: 'Previous value unavailable: no earlier recorded step.'};
  const before = variablesOf(previous);
  const current = variablesOf(rawStep);
  const previousMap = new Map(before.map(item => [item.name, item.value]));
  const currentNames = new Set(current.map(item => item.name));
  const parts = [];
  for (const item of current) {
    if (!previousMap.has(item.name)) parts.push(`${item.name}: previous value not recorded → ${item.value}`);
    else if (previousMap.get(item.name) !== item.value) parts.push(`${item.name}: ${previousMap.get(item.name)} → ${item.value}`);
  }
  for (const item of before) {
    if (!currentNames.has(item.name)) parts.push(`${item.name}: ${item.value} → removed`);
  }
  if (parts.length) return {kind: 'changes', parts, message: parts.join('; ')};
  return {
    kind: 'none',
    message: before.length || current.length ? 'No value changed at this step.' : 'No values were recorded at this step.'
  };
}

function expectedStack(rawStep) {
  const raw = Array.isArray(rawStep?.stack) ? rawStep.stack
    : Array.isArray(rawStep?.snapshot?.stack) ? rawStep.snapshot.stack
      : Array.isArray(rawStep?.callStack) ? rawStep.callStack : null;
  const frames = (Array.isArray(raw) ? raw : [])
    .filter(item => item && typeof item === 'object')
    .map(item => ({
      name: String(item.name || item.function || item.fn || item.label || '').trim(),
      line: Number.isInteger(Number(item.line)) && Number(item.line) > 0 ? Number(item.line) : 0
    }))
    .filter(item => item.name);
  if (!frames.length) return {available: false, message: 'Call stack unavailable: no stack was recorded for this step.'};
  return {
    available: true,
    message: frames.map(frame => frame.line ? `${frame.name} · line ${frame.line}` : frame.name).join(' → ')
  };
}

function expectedOutput(rawStep) {
  const present = Object.prototype.hasOwnProperty.call(rawStep || {}, 'outputDelta');
  if (!present || rawStep.outputDelta === null || rawStep.outputDelta === undefined) {
    return {available: false, message: 'Output unavailable: no output was recorded for this step.'};
  }
  const text = norm(rawStep.outputDelta);
  if (!text) return {available: false, message: 'No output was recorded at this step.'};
  return {available: true, message: text};
}

async function pressKey(session, key, code, vk, text = '') {
  const base = {key, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk};
  await session.page('Input.dispatchKeyEvent', {type: 'keyDown', ...base, ...(text ? {text} : {})});
  await session.page('Input.dispatchKeyEvent', {type: 'keyUp', ...base});
  await sleep(250);
}

async function waitFor(session, expression, {attempts = 160, interval = 100} = {}) {
  for (let i = 0; i < attempts; i += 1) {
    if (await session.evaluate(expression) === true) return true;
    await sleep(interval);
  }
  return false;
}

async function waitForWalkthrough(session) {
  const ready = await waitFor(session, `Boolean(document.querySelector('.tw') && document.querySelector('.tw-status') && /beats from|code-only beats/.test(document.querySelector('.tw-status').textContent || '') && document.querySelector('.tw-code-line.is-active'))`, {attempts: 300, interval: 100});
  if (!ready) throw new Error('Trace walkthrough did not finish recording');
  await sleep(300);
}

async function recordExpected(session) {
  return session.evaluate(`(async () => {
    const [{curriculum}, data, {instrumentPracticeJavaScript}, {runProgram}, {traceFromPracticeLogs}, {planWalkthrough}] = await Promise.all([
      import('./curriculum.js'),
      import('./trace-walkthrough-data.js'),
      import('./trace.js'),
      import('./languages.js'),
      import('./practice-trace.js'),
      import('./trace-walkthrough-model.js')
    ]);
    const lesson = curriculum.lessons.find(item => item.id === 'arrays-loops');
    const config = data.walkthroughFor(lesson);
    const instrumented = instrumentPracticeJavaScript(config.code, true);
    const result = await runProgram('javascript', instrumented.code);
    const trace = traceFromPracticeLogs(String(result.output || '').split(/\\r?\\n/), 'javascript', config.code);
    const steps = trace?.steps || [];
    const plan = planWalkthrough(config.code, steps, {notes: config.notes});
    return {
      code: config.code,
      output: result.output || '',
      beats: plan.beats.map(beat => ({
        line: beat.line,
        code: beat.code,
        event: beat.event,
        variables: beat.variables,
        stack: beat.stack,
        output: beat.output,
        traceIndex: beat.traceIndex,
        hasPreviousStep: beat.hasPreviousStep,
        previousVariables: beat.previousVariables
      })),
      rawSteps: steps.map(step => ({
        index: step.index,
        line: step.line,
        event: step.event,
        stack: step.stack ?? step.snapshot?.stack ?? step.callStack ?? null,
        variables: Array.isArray(step.variables) ? step.variables : null,
        snapshot: step.snapshot && Array.isArray(step.snapshot.vars) ? {vars: step.snapshot.vars} : null,
        ...(Object.prototype.hasOwnProperty.call(step, 'outputDelta') ? {outputDelta: step.outputDelta} : {})
      }))
    };
  })()`);
}

async function readDom(session) {
  return session.evaluate(`(() => {
    const root = document.querySelector('.tw');
    const q = selector => root?.querySelector(selector) || null;
    const field = name => {
      const node = root?.querySelector('[data-inspect-field="' + name + '"]');
      if (!node) return null;
      const rect = node.getBoundingClientRect();
      return {
        text: (node.textContent || '').replace(/\\s+/g, ' ').trim(),
        visible: rect.width > 1 && rect.height > 1 && getComputedStyle(node).display !== 'none' && getComputedStyle(node).visibility !== 'hidden',
        unavailable: node.classList.contains('is-unavailable')
      };
    };
    const details = q('.tw-inspect');
    const active = q('.tw-code-line.is-active');
    const pairs = [...root.querySelectorAll('.tw-inspect-values dt')].map(dt => ({
      name: (dt.textContent || '').trim(),
      value: (dt.nextElementSibling?.textContent || '').trim()
    }));
    return {
      step: root?.dataset.step || '',
      total: root?.dataset.total || '',
      title: q('.tw-step-title')?.textContent || '',
      status: q('.tw-status')?.textContent || '',
      activeLine: Number((active?.querySelector('.tw-line-number')?.textContent || '').trim()),
      activeCode: (active?.querySelector('code')?.textContent || '').trim(),
      variables: [...root.querySelectorAll('.tw-var:not(.tw-var--empty)')].map(node => (node.textContent || '').replace(/\\s+/g, ' ').trim()),
      emptyValues: Boolean(q('.tw-var--empty')),
      inspectOpen: Boolean(details?.open),
      inspectHidden: Boolean(details?.hidden),
      inspectFields: root.querySelectorAll('.tw-inspect [data-inspect-field]').length,
      inspectLine: q('.tw-inspect-line')?.textContent || '',
      inspectValues: pairs,
      previous: field('previous'),
      stack: field('stack'),
      output: field('output'),
      overflow: (() => {
        const rect = root?.getBoundingClientRect();
        const rootOverflow = Boolean(root && (root.scrollWidth > root.clientWidth + 1 || rect.left < -1 || rect.right > innerWidth + 1));
        const fieldsOverflow = [...(root?.querySelectorAll('.tw-inspect-field, .tw-inspect-values, .tw-code, .tw-controls') || [])]
          .some(el => { const r = el.getBoundingClientRect(); return r.width > 0 && (r.left < -1 || r.right > innerWidth + 1); });
        return rootOverflow || fieldsOverflow;
      })(),
      consoleText: q('.tw-disclosure-summary')?.textContent || ''
    };
  })()`);
}

async function verifyStep(session, viewport, expected, stepIndex, state) {
  const rawStep = expected.rawSteps[expected.beats[stepIndex].traceIndex] || null;
  const beat = expected.beats[stepIndex];
  const label = `${viewport.name} step ${stepIndex + 1}`;
  if (!rawStep) throw new Error(`${label}: recorded step ${beat.traceIndex} is missing`);
  const dom = await readDom(session);
  check(dom.step === String(stepIndex + 1), `${label}: walkthrough reports step ${stepIndex + 1}`, JSON.stringify({step: dom.step, title: dom.title}));
  check(dom.title === `Step ${stepIndex + 1} of ${expected.beats.length} · line ${rawStep.line}`, `${label}: title matches recorded line`, dom.title);
  check(dom.activeLine === rawStep.line, `${label}: active source line matches recorded line ${rawStep.line}`, `active=${dom.activeLine} source=${dom.activeCode}`);
  const expectedVars = variablesOf(rawStep).map(item => `${item.name} = ${item.value}`);
  check(JSON.stringify(dom.variables) === JSON.stringify(expectedVars), `${label}: displayed values match recorded snapshot`, JSON.stringify({ui: dom.variables, recorded: expectedVars}));
  if (!expectedVars.length) check(dom.emptyValues === true, `${label}: empty recorded values are labelled instead of invented`);
  check(dom.inspectHidden === false, `${label}: Inspect control is available for the step`);
  if (!dom.inspectOpen) {
    check(dom.inspectFields === 0, `${label}: Inspect details stay hidden until requested`, String(dom.inspectFields));
    return dom;
  }

  // Inspect is open: compare every field against the recorded run.
  check(dom.inspectFields === 3, `${label}: Inspect reveals previous, stack and output fields`, String(dom.inspectFields));
  check(dom.previous?.visible && dom.stack?.visible && dom.output?.visible, `${label}: Inspect fields are visible`, JSON.stringify({previous: dom.previous, stack: dom.stack, output: dom.output}));
  check(norm(dom.inspectLine).startsWith(`Line ${rawStep.line}`), `${label}: Inspect names the active recorded line`, dom.inspectLine);
  const expectedInspectVars = variablesOf(rawStep).map(item => ({name: item.name, value: item.value}));
  const shownVars = dom.inspectValues.map(item => ({name: item.name, value: item.value}));
  check(JSON.stringify(shownVars) === JSON.stringify(expectedInspectVars), `${label}: Inspect current values match recorded snapshot`, JSON.stringify({ui: shownVars, recorded: expectedInspectVars}));

  const previous = expectedPrevious(expected.rawSteps, rawStep);
  if (previous.kind === 'changes') {
    for (const part of previous.parts) {
      check(norm(dom.previous?.text).includes(part), `${label}: previous value records "${part}"`, dom.previous?.text || '');
    }
    check(dom.previous?.unavailable === false, `${label}: previous value is marked available when recorded`);
  } else if (previous.kind === 'none') {
    check(norm(dom.previous?.text).includes(previous.message), `${label}: previous value reports "${previous.message}"`, dom.previous?.text || '');
  } else {
    check(norm(dom.previous?.text).includes('no earlier recorded step'), `${label}: first recorded step reports no earlier previous value`, dom.previous?.text || '');
    check(dom.previous?.unavailable === true, `${label}: missing earlier step is marked unavailable`);
  }

  const stack = expectedStack(rawStep);
  check(norm(dom.stack?.text).includes(stack.message), `${label}: Inspect stack matches recorded stack or explicit unavailable`, JSON.stringify({ui: dom.stack?.text, expected: stack.message}));
  check(dom.stack?.unavailable === !stack.available, `${label}: stack availability matches the recorded trace`);

  const output = expectedOutput(rawStep);
  check(norm(dom.output?.text).includes(output.message), `${label}: Inspect output matches recorded output or explicit empty/unavailable`, JSON.stringify({ui: dom.output?.text, expected: output.message}));
  check(dom.output?.unavailable === !output.available, `${label}: output availability matches the recorded trace`);

  check(!dom.overflow, `${label}: trace panels and Inspect fields stay inside the viewport`);
  check(dom.consoleText.length > 0, `${label}: screen-reader summary stays populated`);
  state.sawStack = state.sawStack || stack.available;
  state.sawOutput = state.sawOutput || output.available;
  state.sawPrevious = state.sawPrevious || previous.kind === 'changes';
  return dom;
}

async function runViewport(viewport) {
  console.log(`\nViewport ${viewport.name} ${viewport.width}x${viewport.height}`);
  const session = await openBrowser({width: viewport.width, height: viewport.height, url: 'about:blank'});
  try {
    await session.goto(LESSON_URL);
    await waitForWalkthrough(session);
    const expected = await recordExpected(session);
    check(expected.beats.length >= 3, `${viewport.name}: recorded walkthrough has at least three beats`, String(expected.beats.length));
    const domStart = await readDom(session);
    check(domStart.total === String(expected.beats.length), `${viewport.name}: UI beat count matches recorded plan`, JSON.stringify({ui: domStart.total, recorded: expected.beats.length}));
    check(norm(domStart.status).includes(`${expected.beats.length} beats from`), `${viewport.name}: status reports beats from the real trace`, domStart.status);
    check(!domStart.overflow, `${viewport.name}: trace walkthrough stays inside the viewport`);
    const state = {sawStack: false, sawOutput: false, sawPrevious: false};

    // Step 1: open Inspect with the keyboard (details must be closed first).
    check(domStart.inspectOpen === false && domStart.inspectFields === 0, `${viewport.name}: Inspect is closed and empty before the user asks`, JSON.stringify({open: domStart.inspectOpen, fields: domStart.inspectFields}));
    const summaryFocused = await session.evaluate(`(() => { const el = document.querySelector('.tw-inspect > summary'); if (!el) return false; el.focus(); return document.activeElement === el; })()`);
    check(summaryFocused, `${viewport.name}: keyboard focus reaches the Inspect summary`);
    await pressKey(session, 'Enter', 'Enter', 13, '\r');
    const opened = await waitFor(session, `document.querySelector('.tw-inspect')?.open === true && document.querySelectorAll('.tw-inspect [data-inspect-field]').length === 3`, {attempts: 80});
    check(opened, `${viewport.name}: Enter opens Inspect and renders its fields`);
    const stepNames = [];
    for (let index = 0; index < expected.beats.length; index += 1) {
      const label = `${viewport.name} step ${index + 1}`;
      if (index > 0) {
        const before = await readDom(session);
        const nextButton = `(() => { const b = [...document.querySelectorAll('.tw-controls button')].find(el => /Next/.test(el.textContent || '')); if (!b) return null; b.focus(); return document.activeElement === b; })()`;
        if (index % 2 === 1) {
          const focused = await session.evaluate(nextButton);
          check(focused, `${label}: Next button takes keyboard focus`);
          await pressKey(session, 'Enter', 'Enter', 13, '\r');
        } else {
          const focused = await session.evaluate(`(() => { const p = document.querySelector('.tw-player'); if (!p) return false; p.focus(); return document.activeElement === p; })()`);
          check(focused, `${label}: walkthrough player takes keyboard focus for arrow stepping`);
          await pressKey(session, 'ArrowRight', 'ArrowRight', 39);
        }
        const advanced = await waitFor(session, `document.querySelector('.tw')?.dataset.step === '${index + 1}'`, {attempts: 80});
        check(advanced, `${label}: keyboard advances exactly one beat`, JSON.stringify({before: before.step}));
      }
      const dom = await verifyStep(session, viewport, expected, index, state);
      stepNames.push(`${dom.activeLine}:${dom.variables.join('|')}`);
    }
    check(new Set(stepNames).size >= 3, `${viewport.name}: stepped through distinct recorded changes`, JSON.stringify(stepNames));
    check(state.sawPrevious, `${viewport.name}: at least one step shows a recorded previous value`);
    check(state.sawStack, `${viewport.name}: recorded stack frames are shown`);
    check(state.sawOutput, `${viewport.name}: recorded output is shown when present`);
    check(session.consoleErrors().length === 0, `${viewport.name}: no console errors during keyboard stepping`, session.consoleErrors().slice(0, 2).join(' | '));

    // Reduced motion: no animations or transitions, stepping still works.
    await session.page('Emulation.setEmulatedMedia', {features: [{name: 'prefers-reduced-motion', value: 'reduce'}]});
    session.events.length = 0;
    await session.goto(LESSON_URL);
    await waitForWalkthrough(session);
    const reducedMatches = await session.evaluate(`matchMedia('(prefers-reduced-motion: reduce)').matches`);
    check(reducedMatches === true, `${viewport.name}: reduced-motion media emulation is active`);
    await session.evaluate(`(() => { const el = document.querySelector('.tw-inspect > summary'); if (el) el.click(); return true; })()`);
    await waitFor(session, `document.querySelector('.tw-inspect')?.open === true && document.querySelectorAll('.tw-inspect [data-inspect-field]').length === 3`, {attempts: 80});
    const motionState = await session.evaluate(`(() => {
      const nodes = [...document.querySelectorAll('.tw, .tw *')];
      const moving = nodes.filter(el => {
        const s = getComputedStyle(el);
        const animation = s.animationName !== 'none' && parseFloat(s.animationDuration || '0') > 0;
        const transition = s.transitionDuration.split(',').some(part => parseFloat(part) > 0);
        return animation || transition;
      });
      const body = document.querySelector('.tw-inspect-body');
      return {
        count: nodes.length,
        moving: moving.slice(0, 5).map(el => el.className || el.tagName),
        inspectAnimation: body ? getComputedStyle(body).animationName : '',
        inspectTransition: body ? getComputedStyle(body).transitionDuration : ''
      };
    })()`);
    check(motionState.moving.length === 0, `${viewport.name}: reduced motion disables animations and transitions`, JSON.stringify(motionState));
    check(motionState.inspectAnimation === 'none', `${viewport.name}: Inspect open animation is off under reduced motion`, motionState.inspectAnimation);
    const beforeReduced = await readDom(session);
    const reducedNext = await session.evaluate(`(() => { const b = [...document.querySelectorAll('.tw-controls button')].find(el => /Next/.test(el.textContent || '')); if (!b) return false; b.focus(); return true; })()`);
    if (reducedNext) await pressKey(session, 'Enter', 'Enter', 13, '\r');
    const reducedAdvanced = await waitFor(session, `document.querySelector('.tw')?.dataset.step === '2'`, {attempts: 80});
    check(reducedAdvanced, `${viewport.name}: keyboard stepping still works under reduced motion`, JSON.stringify({before: beforeReduced.step}));
    check(session.consoleErrors().length === 0, `${viewport.name}: no console errors under reduced motion`, session.consoleErrors().slice(0, 2).join(' | '));

    // App motion-off switch (data-motion="off") also disables motion.
    await session.page('Emulation.setEmulatedMedia', {features: []});
    await session.evaluate(`document.documentElement.dataset.motion = 'off'; true`);
    await sleep(150);
    const motionOff = await session.evaluate(`(() => {
      const nodes = [...document.querySelectorAll('.tw, .tw *')];
      const moving = nodes.filter(el => {
        const s = getComputedStyle(el);
        return (s.animationName !== 'none' && parseFloat(s.animationDuration || '0') > 0)
          || s.transitionDuration.split(',').some(part => parseFloat(part) > 0);
      });
      return moving.length;
    })()`);
    check(motionOff === 0, `${viewport.name}: motion-off attribute disables animations and transitions`, String(motionOff));
    const beforeAttr = await readDom(session);
    await session.evaluate(`(() => { const b = [...document.querySelectorAll('.tw-controls button')].find(el => /Next/.test(el.textContent || '')); if (b) b.focus(); return true; })()`);
    await pressKey(session, 'Enter', 'Enter', 13, '\r');
    const attrAdvanced = await waitFor(session, `document.querySelector('.tw')?.dataset.step === '${Number(beforeAttr.step) + 1}'`, {attempts: 80});
    check(attrAdvanced, `${viewport.name}: stepping still works with motion off`, JSON.stringify({before: beforeAttr.step}));
  } finally {
    await session.close();
  }
}

for (const viewport of [
  {name: 'phone', width: 390, height: 844},
  {name: 'desktop', width: 1440, height: 900}
]) {
  try {
    await runViewport(viewport);
  } catch (error) {
    failures += 1;
    console.error(`  ✗ ${viewport.name} viewport stopped: ${error.message}`);
  }
}

console.log(`\nTrace details check finished: ${checks} checks, ${failures} failed, 2 fresh profiles.`);
if (failures) process.exit(1);
