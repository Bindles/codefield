// Mounts the shared run stage on the three code surfaces.
//
// Each surface already owns its run logic; the host script calls the returned
// stage's begin()/settle()/fail()/reset() directly. The adapter only gives that
// flow the Script Board's grammar: one stage, one Run control, a live state
// badge, elapsed time and one place for the result.

import {createRunStage, observeText} from './run-stage.js';
import {algorithmSignature, sampleArgs, parseRunArgs, runAlgorithm, returnedValue} from './algorithm-run.js';

const ARGS_KEY = 'codefield.algorithm.args.v1';

function chip(text) {
  const element = document.createElement('span');
  element.className = 'run-stage-chip';
  element.textContent = text;
  return element;
}

function languageName(select) {
  return select?.selectedOptions?.[0]?.textContent?.trim() || select?.value || '';
}

// The run atlas is visual, not required for first paint. Mount it on the first
// run, or when the Atlas pane is opened, and queue every scene call until then.
// A hidden page must not download it.
function lazyScene(host, options) {
  let live = null;
  let destroyed = false;
  let loadPromise = null;
  const pending = [];
  const apply = () => {
    if (live || destroyed || loadPromise) return;
    loadPromise = import('./execution-scene.js').then(module => {
      loadPromise = null;
      if (destroyed) return;
      live = module.mountExecutionScene(host, options);
      for (const [name, args] of pending.splice(0)) live[name]?.(...args);
    }).catch(() => {
      // Keep a failed import retryable. Do not retain traces indefinitely while
      // the atlas is hidden or the chunk is unavailable.
      loadPromise = null;
      pending.length = 0;
    });
  };
  const call = (name, args, urgent = false) => {
    if (live) { live[name]?.(...args); return; }
    if (destroyed) return;
    if (pending.length >= 12) pending.shift();
    pending.push([name, args]);
    if (urgent) apply();
  };
  const scene = {
    get element() { return live?.element || null },
    warm: () => apply(),
    refresh: (...args) => call('refresh', args),
    setSteps: (...args) => call('setSteps', args),
    setTrace: (...args) => call('setTrace', args),
    clear: (...args) => call('clear', args),
    syncIndex: (...args) => call('syncIndex', args, true),
    setPending: (...args) => call('setPending', args, true),
    setOutcome: (...args) => call('setOutcome', args, true),
    setEmptyMessage: (...args) => call('setEmptyMessage', args),
    open: (...args) => call('open', args, true),
    close: (...args) => call('close', args),
    play: (...args) => call('play', args, true),
    setIndex: (...args) => call('setIndex', args),
    isOpen: () => live?.isOpen?.() || false,
    isExpanded: () => live?.isExpanded?.() || false,
    destroy: () => {
      destroyed = true;
      pending.length = 0;
      live?.destroy?.();
    }
  };
  return scene;
}

const FIRST_PASS_KEY = 'codefield.playground.firstPass.v1';

function firstPassSeen() {
  try { return globalThis.localStorage?.getItem(FIRST_PASS_KEY) === '1'; }
  catch { return false; }
}

function rememberFirstPass() {
  try { globalThis.localStorage?.setItem(FIRST_PASS_KEY, '1'); }
  catch {}
}

function stepVariables(step) {
  const vars = Array.isArray(step?.snapshot?.vars)
    ? step.snapshot.vars
    : Array.isArray(step?.variables) ? step.variables : [];
  return vars.filter(variable => variable && typeof variable.name === 'string' && !variable.name.startsWith('__'));
}

function bindingName(path) {
  const name = String(path || '').split(/[.[\]]/)[0];
  return name && !['Return', 'Condition', 'Iteration'].includes(name) ? name : '';
}

function lastMeaningfulIndex(steps) {
  let index = steps.length - 1;
  while (index > 0 && steps[index]?.event === 'end') index--;
  return Math.max(0, index);
}

function changedBinding(steps, target) {
  for (let index = Math.min(target, steps.length - 1); index >= 0; index -= 1) {
    for (const change of steps[index]?.changes || []) {
      const name = bindingName(change?.path);
      if (name) return name;
    }
  }
  return '';
}

function snapshotChangedBinding(steps, target) {
  const displays = step => new Map(stepVariables(step).map(variable => [variable.name, String(variable.display ?? variable.value ?? '')]));
  for (let index = Math.min(target, steps.length - 1); index > 0; index -= 1) {
    const current = displays(steps[index]);
    const previous = displays(steps[index - 1]);
    for (const [name, display] of current) {
      if (!previous.has(name) || previous.get(name) !== display) return name;
    }
  }
  return '';
}

function failingStep(trace) {
  const steps = trace?.steps || [];
  for (let index = steps.length - 1; index >= 0; index -= 1) {
    if (steps[index]?.event === 'exception' || steps[index]?.error) return steps[index];
  }
  return steps[lastMeaningfulIndex(steps)] || null;
}

function failureLine(trace, step) {
  if (Number.isInteger(trace?.error?.line)) return trace.error.line;
  return Number.isInteger(step?.line) ? step.line : null;
}

function failingBinding(trace, line, step, source = '') {
  if (!Number.isInteger(line)) return '';
  const lines = String(source || trace?.source || '').replace(/\r\n?/g, '\n').split('\n');
  const sourceLine = lines[line - 1] || '';
  const tokens = new Set(sourceLine.split(/[^A-Za-z0-9_$]+/).filter(Boolean));
  return stepVariables(step).find(variable => tokens.has(variable.name))?.name || '';
}

function runOutcome(trace, ok, source = '') {
  const steps = Array.isArray(trace?.steps) ? trace.steps : [];
  if (!steps.length) return null;
  const target = lastMeaningfulIndex(steps);
  if (ok) {
    return {
      ok: true,
      target,
      line: Number.isInteger(steps[target]?.line) ? steps[target].line : null,
      valueName: changedBinding(steps, target) || snapshotChangedBinding(steps, target),
      error: '',
      milestone: ''
    };
  }
  const step = failingStep(trace);
  const line = failureLine(trace, step);
  return {
    ok: false,
    target,
    line,
    valueName: failingBinding(trace, line, step, source),
    error: [trace?.error?.type, trace?.error?.message].filter(Boolean).join(': ').slice(0, 180),
    milestone: ''
  };
}

export function mountPlaygroundStage(options = {}) {
  const panel = document.querySelector('.output-panel');
  const output = document.querySelector('#output');
  const run = document.querySelector('#run');
  const clear = document.querySelector('#clear');
  const status = document.querySelector('#output-status');
  const note = document.querySelector('#execution-note');
  const file = document.querySelector('#file-name');
  const language = document.querySelector('#language');
  const livePanel = document.querySelector('.live-preview');
  if (!panel || !output || !run || panel.querySelector('.compact-runner')) return null;

  panel.classList.remove('run-stage-host');
  panel.classList.add('compact-runner-panel');
  panel.replaceChildren();

  const runner = document.createElement('section');
  runner.className = 'compact-runner';
  runner.setAttribute('aria-label', 'Run atlas and output');

  const head = document.createElement('header');
  head.className = 'compact-runner-head';
  const titleWrap = document.createElement('div');
  titleWrap.className = 'compact-runner-title';
  const kicker = document.createElement('span');
  kicker.textContent = 'RUN ATLAS';
  const title = document.createElement('strong');
  title.textContent = file?.textContent?.trim() || 'Playground';
  titleWrap.append(kicker, title);

  const actions = document.createElement('div');
  actions.className = 'compact-runner-actions';
  const state = document.createElement('span');
  state.className = 'compact-runner-state';
  state.dataset.state = 'idle';
  state.textContent = 'IDLE';
  const methods = document.createElement('button');
  methods.type = 'button';
  methods.className = 'text-button';
  methods.textContent = 'Methods';
  methods.title = 'Browse methods for the selected or observed value';
  methods.onclick = () => options.onMethods?.();
  if (!options.onMethods) methods.hidden = true;
  const full = document.createElement('button');
  full.type = 'button';
  full.className = 'text-button';
  full.textContent = 'Full scene';
  full.onclick = () => options.onFullScene?.();
  if (!options.onFullScene) full.hidden = true;
  // Run lives with the editor controls, not inside the atlas. Moving it out
  // keeps the atlas header quiet and leaves the runner body for the trace.
  run.classList.add('compact-runner-run');
  actions.append(state, methods, full);
  head.append(titleWrap, actions);

  const tabs = document.createElement('div');
  tabs.className = 'compact-runner-tabs';
  tabs.setAttribute('role', 'tablist');
  tabs.setAttribute('aria-label', 'Runner view');
  const tabButtons = {};
  for (const [id, label] of [['atlas', 'Atlas'], ['output', 'Run output']]) {
    const tab = document.createElement('button');
    tab.type = 'button';
    tab.setAttribute('role', 'tab');
    tab.dataset.pane = id;
    tab.textContent = id==='output'?'Output':label;
    tab.setAttribute('aria-selected', String(id === 'atlas'));
    tab.onclick = () => { selectPane(id); if (id === 'atlas') scene.warm(); };
    tabs.append(tab);
    tabButtons[id] = tab;
  }

  const atlasPane = document.createElement('div');
  atlasPane.className = 'compact-runner-pane compact-runner-atlas';
  atlasPane.dataset.pane = 'atlas';
  const sceneHost = document.createElement('div');
  sceneHost.className = 'compact-runner-scene';
  const runOutput = document.createElement('div');
  runOutput.className = 'compact-runner-run-output';
  runOutput.hidden = true;
  const runOutputLabel = document.createElement('strong');
  runOutputLabel.textContent = 'RUN OUTPUT';
  const runOutputText = document.createElement('pre');
  runOutput.append(runOutputLabel, runOutputText);
  atlasPane.append(sceneHost, runOutput);

  const outputPane = document.createElement('div');
  outputPane.className = 'compact-runner-pane compact-runner-output';
  outputPane.dataset.pane = 'output';
  outputPane.hidden = true;
  const outputHead = document.createElement('div');
  outputHead.className = 'compact-runner-output-head';
  const outputLabel = document.createElement('span');
  outputLabel.textContent = 'RUN OUTPUT';
  clear.classList.remove('run-stage-clear');
  outputHead.append(outputLabel, clear);
  outputPane.append(outputHead, output, note || document.createElement('p'));

  const panes = document.createElement('div');
  panes.className = 'compact-runner-panes';
  panes.append(atlasPane, outputPane);
  runner.append(head, tabs, panes);
  panel.append(runner);
  panel.id ||= 'run-output-panel';
  if (status) {
    status.hidden = true;
    runner.append(status);
  }

  // The full Atlas snaps into the Live Result column. Auto-run and Run swap
  // the two full-size panels; the Atlas stays hidden until it is asked for.
  const visualizer = livePanel?.closest('.playground-visualizer');
  const executionRail = visualizer?.parentElement;
  const drawerTabs = {};
  let drawerTab = 'auto';
  let drawerTabsElement = null;
  function applyDrawer() {
    const open = drawerTab === 'run';
    for (const [name, tab] of Object.entries(drawerTabs)) {
      tab.setAttribute('aria-pressed', String(name === drawerTab));
    }
    // One full-size surface at every width. Small layouts let Run take the
    // whole rail instead of squeezing it under a second live panel.
    if(livePanel.hidden!==open)livePanel.hidden = open;
    if(panel.hidden===open)panel.hidden = !open;
    if (open) scene.warm();
    executionRail?.classList.toggle('is-run-view', open);
  }
  function setDrawerTab(next, {focus = false} = {}) {
    const focusInside = livePanel?.contains(document.activeElement)
      || panel.contains(document.activeElement)
      || drawerTabsElement?.contains(document.activeElement);
    drawerTab = next === 'run' ? 'run' : 'auto';
    applyDrawer();
    if (focus) drawerTabs[drawerTab]?.focus();
    else if (focusInside) drawerTabs[drawerTab]?.focus({preventScroll: true});
  }
  if (livePanel) {
    drawerTabsElement = document.createElement('div');
    drawerTabsElement.className = 'live-preview-tabs';
    drawerTabsElement.setAttribute('role', 'group');
    drawerTabsElement.setAttribute('aria-label', 'Result view');
    // The phone rail is 40% of the editor row. Full labels do not fit at 360px,
    // so use short visible labels and keep the full meaning in the title.
    const phone = window.matchMedia?.('(max-width: 699px)').matches;
    for (const [id, label, title] of [
      ['auto', phone ? 'Result' : 'Live result', 'Show the auto-run result'],
      ['run', phone ? 'Run' : 'Run & atlas', 'Show the full run atlas and output']
    ]) {
      const tab = document.createElement('button');
      tab.type = 'button';
      tab.className = 'live-preview-tab';
      tab.dataset.drawer = id;
      tab.textContent = label;
      tab.title = title;
      tab.setAttribute('aria-controls', id === 'run' ? panel.id : 'live-preview-output');
      tab.onclick = () => {if(id==='run'&&window.innerWidth<760)selectPane('output');setDrawerTab(id)};
      drawerTabsElement.append(tab);
      drawerTabs[id] = tab;
    }
    drawerTabsElement.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      const ids = ['auto', 'run'];
      const current = ids.indexOf(drawerTab);
      const delta = event.key === 'ArrowRight' ? 1 : -1;
      const next = event.key === 'Home' ? 'auto' : event.key === 'End' ? 'run' : ids[(current + delta + ids.length) % ids.length];
      setDrawerTab(next, {focus: true});
      event.preventDefault();
    });
    (visualizer || livePanel).prepend(drawerTabsElement);
  }

  const scene = lazyScene(sceneHost, {
    className: 'runner-scene',
    label: 'Run atlas',
    title: 'Run atlas',
    subtitle: 'The current item and its parent stay together.',
    hud: true,
    captions: true,
    traceLabel: 'Run this program',
    onTrace: () => run.click(),
    // Keep the rail's transport canonical: stepping it must move the editor's
    // selected trace step, not just this canvas copy.
    onSelect: index => options.getEditor?.()?.selectTraceStep?.(index)
  });

  let selected = 'atlas';
  let firstPass = firstPassSeen();
  let previousRun = null;
  function selectPane(id) {
    selected = id === 'output' ? 'output' : 'atlas';
    kicker.textContent = selected === 'output' ? 'RUN OUTPUT' : 'RUN ATLAS';
    for (const [name, tab] of Object.entries(tabButtons)) {
      const active = name === selected;
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
    }
    if(atlasPane.hidden!==(selected!=='atlas'))atlasPane.hidden = selected !== 'atlas';
    if(outputPane.hidden!==(selected!=='output'))outputPane.hidden = selected !== 'output';
    if (selected === 'atlas') scene.refresh();
  }
  selectPane('atlas');
  setDrawerTab('auto');

  let badge = null;
  if (language) {
    badge = chip(languageName(language));
    titleWrap.append(badge);
    language.addEventListener('change', () => { badge.textContent = languageName(language); });
  }

  observeText(file, text => { title.textContent = text.trim() || 'Playground'; });

  let unsubscribe = null;
  function attach() {
    unsubscribe?.();
    unsubscribe = null;
    const editor = options.getEditor?.();
    const session = editor?.model;
    if (!session) return;
    const sync = () => {
      if (session.steps.length) scene.setSteps(session.steps, session.source, session.stepIndex);
      else scene.clear(session.trace ? 'This run has no recorded steps.' : 'Run once to map this program.', session.source);
      const printed = String(session.trace?.output || '').trim()
        || session.steps.map(step => String(step?.outputDelta || '').trim()).filter(Boolean).join('\n');
      const failure = String(session.trace?.error || '').trim();
      const text = [printed, failure].filter(Boolean).join('\n');
      runOutput.hidden = !text;
      runOutputText.textContent = text;
    };
    unsubscribe = session.subscribe(reason => {
      if (reason === 'step') scene.syncIndex(session.stepIndex);
      else if (reason === 'trace' || reason === 'steps' || reason === 'source') sync();
    });
    sync();
  }
  attach();

  function clearOutput() {
    runOutput.hidden = true;
    runOutputText.textContent = '';
  }

  function paint(next, text) {
    state.dataset.state = next;
    state.textContent = {idle: 'IDLE', running: 'RUNNING', pass: 'PASS', fail: 'ERROR', done: 'READY'}[next] || 'IDLE';
    runner.classList.toggle('is-failed', next === 'fail');
    if (text) state.title = text;
  }

  return {
    element: runner,
    scene,
    attach,
    begin() {
      // Manual execution has one destination. Trace work stays in the background.
      selectPane('output');
      paint('running', 'Running your program');
      scene.setPending('Mapping this run…', options.getEditor?.()?.getValue?.() || '');
    },
    settle(next = 'done', text = '') {
      paint(next, text);
      // A failed run needs its message, not the map. A successful explicit
      // Run keeps the output open: switching back to Auto-run hid the very
      // result the learner asked for.
      if (next === 'fail') {
        setDrawerTab('run');
        selectPane('output');
      }
    },
    fail(text = 'Did not finish') {
      paint('fail', text);
      setDrawerTab('run');
      selectPane('output');
    },
    showAuto() {
      setDrawerTab('auto');
    },
    showOutput({reveal = true} = {}) {
      setDrawerTab('run');
      selectPane('output');
      // Compiler reveal moves to the diagnostic heading itself. Skipping this
      // generic runner scroll avoids a second, later scroll racing it.
      if (!reveal) return;
      // On phones the diagnostic was a full-width row; once it clears, the
      // output can land above the current scroll position. Bring the run
      // result back into view for the person who asked to run it.
      if (window.matchMedia?.('(max-width: 760px)').matches) {
        // The diagnostic row has just collapsed. Bring the run result back
        // into view after that reflow, without depending on animation frames
        // (background tabs pause those).
        const reveal = () => {
          const rect = runner.getBoundingClientRect();
          if (rect.top >= 0 && rect.bottom <= window.innerHeight) return;
          window.scrollTo({ top: Math.max(0, rect.top + window.scrollY - 8), behavior: 'instant' });
        };
        reveal();
        setTimeout(reveal, 60);
      }
    },
    reset(text = 'Ready') {
      paint('idle', text);
      setDrawerTab('auto');
      previousRun = null;
      clearOutput();
      scene.clear('Run once to map this program.', options.getEditor?.()?.getValue?.() || '');
    },
    traceStarted() {
      // A trace can run after a failed execution; do not let mapping a failed
      // run reveal the atlas or erase its error state in the meantime. A
      // successful run is already READY; mapping is background work, not a
      // second execution.
      if (!['fail', 'done', 'pass'].includes(state.dataset.state)) paint('running', 'Mapping this run');
      scene.setPending('Mapping this run…', options.getEditor?.()?.getValue?.() || '');
    },
    traceSettled(text = 'Run mapped', next = 'done') {
      paint(state.dataset.state === 'fail' ? 'fail' : next, text);
      const session = options.getEditor?.()?.model;
      const trace = session?.trace;
      const source = String(session?.source || options.getEditor?.()?.getValue?.() || '');
      const ok = next !== 'fail' && trace?.status !== 'error';
      // Keep the Atlas on the same step as the live result. Restarting playback
      // here walked it back to step 0 after the model had selected the last beat.
      if (Number.isInteger(session?.stepIndex)) scene.syncIndex(session.stepIndex);
      const outcome = runOutcome(trace, ok, source);
      if (!outcome) return;
      if (ok) {
        if (previousRun && previousRun.ok === false && previousRun.code !== source) outcome.milestone = 'recovered';
        else if (!firstPass) outcome.milestone = 'first-pass';
        firstPass = true;
        rememberFirstPass();
      }
      previousRun = {ok, code: source};
      scene.setOutcome(outcome);
    },
    traceFailed(text = 'Could not map this run.') {
      if (state.dataset.state !== 'fail') paint('done', text);
      clearOutput();
      scene.clear(text, options.getEditor?.()?.getValue?.() || '');
    },
    clearAtlas(text = 'Run once to map this program.') {
      previousRun = null;
      clearOutput();
      scene.clear(text, options.getEditor?.()?.getValue?.() || '');
    },
    isRunning: () => state.dataset.state === 'running',
    setStatus: text => { if (text) state.title = text; },
    destroy() {
      unsubscribe?.();
      scene.destroy();
      drawerTabsElement?.remove();
      runner.remove();
      panel.classList.remove('compact-runner-panel');
      panel.hidden = false;
      if (livePanel) livePanel.hidden = false;
    }
  };
}

export function mountPracticeStage() {
  const rail = document.querySelector('.practice-result-rail');
  const workbench = document.querySelector('.workbench');
  const panelBar = workbench?.querySelector('.panel-bar');
  const results = document.querySelector('#results');
  const run = document.querySelector('#test-run');
  const status = document.querySelector('#test-status');
  const title = document.querySelector('#problem-title');
  const language = document.querySelector('#practice-language');
  if (!rail || !workbench || !panelBar || !results || !run || document.querySelector('.run-stage')) return null;

  const stage = createRunStage({
    title: title?.textContent?.trim() || 'LeetCode example',
    hint: 'Ctrl + Enter to run',
    runButton: run,
    clearLabel: 'Clear',
    onClear: () => {
      results.innerHTML = '<div class="results-empty">Run the examples to see each case, then read the diff instead of guessing.</div>';
      stage.reset('Results cleared');
    }
  });

  panelBar.after(stage.element);
  // Practice owns the results in its Tests tab, including during errors.
  const railHeading = rail.querySelector(':scope > h2');
  if (railHeading && !railHeading.children.length) railHeading.textContent = 'Run results';
  rail.setAttribute('aria-label', 'Run results and values');
  if (status) status.hidden = true;

  if (language) {
    const badge = chip(languageName(language));
    stage.inputs.append(badge);
    language.addEventListener('change', () => { badge.textContent = languageName(language); });
  }

  observeText(title, text => stage.setTitle(text.trim() || 'LeetCode example'));
  return stage;
}

export function mountAlgorithmStage(getAst) {
  const section = document.querySelector('main > section');
  const slot = document.querySelector('#algorithm-run');
  const outputs = document.querySelector('#outputs');
  if ((!section && !slot) || !outputs || document.querySelector('.run-stage')) return null;

  const stage = createRunStage({
    title: 'Algorithm',
    hint: 'Generated JavaScript · this browser',
    onRun: () => run(),
    clearLabel: 'Clear',
    onClear: () => {
      const ast = getAst();
      input.value = sampleArgs(ast);
      dirty = false;
      output.textContent = 'Press Run to call the algorithm with your arguments.';
      stage.reset('Ready');
    }
  });
  if (slot) slot.append(stage.element);
  else section.after(stage.element);

  let signature = algorithmSignature(getAst());
  stage.setTitle(signature ? signature.name + '(' + signature.params.join(', ') + ')' : 'Algorithm');
  stage.inputs.append(chip('JavaScript · browser'));

  const wrap = document.createElement('label');
  wrap.className = 'run-stage-input';
  wrap.append(document.createTextNode('Args'));
  const input = document.createElement('input');
  input.type = 'text';
  input.className = 'run-stage-args';
  input.spellcheck = false;
  input.setAttribute('aria-label', 'Algorithm arguments as a JSON array');
  input.title = 'A JSON array of arguments, for example [[1, 2, 3]]';
  let dirty = false;

  let stored = null;
  try { stored = JSON.parse(localStorage.getItem(ARGS_KEY) || 'null'); } catch {}
  input.value = stored && signature && stored.name === signature.name ? stored.args : sampleArgs(getAst());
  input.addEventListener('input', () => { dirty = true; });
  input.addEventListener('keydown', event => {
    if (event.key === 'Enter') {
      event.preventDefault();
      run();
    }
  });

  wrap.append(input);
  stage.inputs.append(wrap);

  const output = document.createElement('pre');
  output.className = 'run-stage-output';
  output.setAttribute('aria-live', 'polite');
  output.textContent = 'Press Run to call the algorithm with your arguments.';
  stage.view.append(output);

  function saveArgs(name, value) {
    try { localStorage.setItem(ARGS_KEY, JSON.stringify({name, args: value})); } catch {}
  }

  async function run() {
    if (stage.isRunning()) return;
    const ast = getAst();
    const current = algorithmSignature(ast);
    const errors = ast?.errors || [];
    if (!current || errors.length) {
      output.textContent = errors.join('\n') || 'Add a FUNCTION line before running.';
      stage.fail('Correct the pseudocode first');
      return;
    }
    if (!dirty && signature?.name !== current.name) input.value = sampleArgs(ast);
    signature = current;

    let args;
    try {
      args = parseRunArgs(input.value);
    } catch (error) {
      output.textContent = error.message;
      stage.fail(error.message);
      return;
    }

    stage.setTitle(current.name + '(' + current.params.join(', ') + ')');
    stage.begin();
    output.textContent = 'Calling ' + current.name + '(' + args.map(value => JSON.stringify(value)).join(', ') + ')…';

    const result = await runAlgorithm(ast, args, {timeout: 4000});
    output.textContent = result.text || '(no output)';
    const returned = returnedValue(result.text || '');
    if (!result.ok) {
      stage.fail(returned === null ? 'Did not finish' : 'Returned ' + returned);
      return;
    }
    stage.settle(returned === null ? 'done' : 'pass', returned === null ? 'Program finished' : 'Returned ' + returned);
    saveArgs(current.name, input.value);
  }

  stage.setArgs = args => {
    input.value = JSON.stringify(args);
    dirty = false;
    signature = algorithmSignature(getAst());
    if (signature) saveArgs(signature.name, input.value);
  };

  return stage;
}
