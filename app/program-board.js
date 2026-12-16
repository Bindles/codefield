import { copyText } from './clipboard.js';
import {
  MAX_COMPONENTS,
  PRESETS,
  SCRIPT_LIBRARY,
  addComponent,
  componentSummary,
  createPresetBoard,
  createSampleBoard,
  duplicateComponent,
  findComponent,
  formatValue,
  moveComponent,
  normalizeBoard,
  pipelineSummary,
  removeComponent,
  runPipeline,
  scriptById,
  setComponentEnabled,
  updateField
} from './program-board-model.js';
import {buildPipelineSource, buildStepView, sourceText} from './program-board-code.js';
import {mountPanelDrawer} from './panel-drawer.js';

let createFields = null;
let createTabStrip = null;
let inspectorKitPromise = null;

const STORAGE_KEY = 'codefield.programboard.v1';
const $ = selector => document.querySelector(selector);

const shelf = $('#shelf-list');
const hierarchy = $('#hierarchy-list');
const hierarchyCount = $('#hierarchy-count');
const inspector = $('#inspector');
const saveStatus = $('#save-status');
const boardStatus = $('#board-status');
const runtimeStatusLine = $('#runtime-status-line');
const sceneDescription = $('#scene-description');
const shelfCount = $('#shelf-count');
const sceneNote = $('#scene-note');
const sceneLive = $('#scene-live');
const sceneTime = $('#scene-time');
const boardTop = document.querySelector('.board-top');
const heroMeta = $('#board-hero-meta');
const footerSummary = $('#footer-summary');
const footerSave = $('#footer-save');
const presetSelect = $('#preset-select');
const sourceInput = $('#source-value');
const sourceType = $('#source-type');
const runtimeFlow = $('#runtime-flow');
const runtimeTrace = $('#runtime-trace');
const runtimeValue = $('#runtime-value');
const runtimeStatus = $('#runtime-status');
const runtimeStep = $('#runtime-step');
const autoToggle = $('#auto-toggle');
const runButton = $('#run-pipeline');
const stepButton = $('#step-pipeline');
const resetButton = $('#reset-run');
const copyButton = $('#copy-pipeline');

function loadBoard() {
  try {
    return normalizeBoard(JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null'));
  } catch {
    return null;
  }
}

let board = loadBoard() || createSampleBoard();
let selectedId = board.components[0]?.id || null;
let inspectorTab = 'inspector';
let autoRun = true;
let result = runPipeline(board);
let stepLimit = result.steps.length;
let saveTimer = 0;
let statusTimer = 0;
let descriptionTimer = 0;
let liveFrame = 0;
let inspectorDrawer = null;
let liveIONodes = null;

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function button(text, className, action) {
  const node = element('button', className, text);
  node.type = 'button';
  node.onclick = action;
  return node;
}

function fieldCount(count) {
  return `${count} ${count === 1 ? 'value' : 'values'}`;
}

function visibleSummary() {
  if (!result) return 'Ready.';
  if (result.error) return pipelineSummary(result);
  const shown = visibleStepCount();
  if (shown >= result.steps.length) return pipelineSummary(result);
  const steps = result.steps.slice(0, shown);
  const passed = steps.filter(step => step.status === 'pass').length;
  const failed = steps.filter(step => step.status === 'fail').length;
  return `${shown} of ${totalStepCount()} steps · ${passed} passed · ${failed} failed`;
}

function baseStatus() {
  return visibleSummary();
}

function setLiveStatus(text) {
  if (boardStatus) boardStatus.textContent = text;
  if (runtimeStatusLine) runtimeStatusLine.textContent = text;
}

function announce(text) {
  setLiveStatus(text);
  clearTimeout(statusTimer);
  statusTimer = setTimeout(() => {
    statusTimer = 0;
    setLiveStatus(baseStatus());
  }, 2800);
}

function setSaveStatus(text, tone = '') {
  if (saveStatus) {
    if (saveStatus.textContent !== text) saveStatus.textContent = text;
    saveStatus.dataset.tone = tone;
  }
  if (footerSave) footerSave.textContent = tone === 'warn' ? 'NOT SAVED' : 'AUTOSAVED';
}

function flushSave() {
  clearTimeout(saveTimer);
  saveTimer = 0;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(board));
    setSaveStatus('Saved locally');
  } catch {
    setSaveStatus('Storage is full — clear this board', 'warn');
  }
}

function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(flushSave, 120);
}

function currentStepCount() {
  return result?.steps?.length || 0;
}

function totalStepCount() {
  return currentStepCount() + (result?.blocked?.length || 0);
}

function visibleStepCount() {
  return Math.min(Number.isFinite(stepLimit) ? stepLimit : currentStepCount(), currentStepCount());
}

function currentValue() {
  if (result?.error) return null;
  if (visibleStepCount() === 0) return result?.source ?? '';
  return result.steps[visibleStepCount() - 1].after;
}

function currentStatus() {
  if (result?.error) return 'error';
  if (!totalStepCount()) return 'empty';
  if (visibleStepCount() === 0) return 'ready';
  if (result.stoppedAt && visibleStepCount() >= result.stoppedAt) return 'stopped';
  if (visibleStepCount() < result.steps.length) return 'stepping';
  if (result.failed) return 'warn';
  return 'pass';
}

function statusLabel(status) {
  if (status === 'error') return 'SOURCE ERROR';
  if (status === 'empty') return 'EMPTY';
  if (status === 'ready') return 'READY';
  if (status === 'stopped') return 'STOPPED';
  if (status === 'stepping') return 'STEPPING';
  if (status === 'warn') return 'WARN';
  return 'PASS';
}

function stepFor(componentId) {
  return result?.steps?.find(step => step.componentId === componentId) || null;
}

function blockedFor(componentId) {
  return result?.blocked?.find(step => step.componentId === componentId) || null;
}

function executed(step) {
  return Boolean(step && step.index < visibleStepCount());
}

function refreshRun({keepStep = false} = {}) {
  result = runPipeline(board);
  if (autoRun) stepLimit = result.steps.length;
  else if (!keepStep) stepLimit = 0;
  else stepLimit = Math.min(stepLimit, result.steps.length);
}

function runAll() {
  result = runPipeline(board);
  stepLimit = result.steps.length;
  renderLiveSurfaces();
}

function resetRun() {
  autoRun = false;
  result = runPipeline(board);
  stepLimit = 0;
  renderLiveSurfaces();
  announce('Run reset. Press Step to walk through the pipeline.');
}

function stepRun() {
  if (result?.error) return;
  autoRun = false;
  if (!result || !result.steps.length) result = runPipeline(board);
  if (result.stoppedAt && stepLimit >= result.steps.length) {
    announce(`Pipeline stopped at step ${result.stoppedAt}. Reset to run it again.`);
    return;
  }
  if (stepLimit >= result.steps.length) stepLimit = 0;
  stepLimit = Math.min(result.steps.length, stepLimit + 1);
  renderLiveSurfaces();
  const step = result.steps[stepLimit - 1];
  if (step) announce(`Step ${stepLimit}: ${step.name} — ${step.message || step.status}.`);
}

function setAuto(next) {
  autoRun = Boolean(next);
  if (autoRun) {
    result = runPipeline(board);
    stepLimit = result.steps.length;
  } else {
    stepLimit = Math.min(stepLimit, currentStepCount());
  }
  renderLiveSurfaces();
}

function selectComponent(id, {reveal = true, step = null} = {}) {
  if (!findComponent(board, id)) return;
  selectedId = id;
  if (!autoRun && Number.isFinite(step)) {
    stepLimit = Math.max(0, Math.min(step, currentStepCount()));
  }
  renderLiveSurfaces();
  if (reveal) revealInspectorOnMobile();
}

function selectFlowStep(componentId) {
  const step = result?.steps?.find(item => item.componentId === componentId);
  selectComponent(componentId, {step: step ? step.index + 1 : null});
}

function scheduleLiveRender({inspector = true} = {}) {
  if (liveFrame) return;
  liveFrame = requestAnimationFrame(() => {
    liveFrame = 0;
    renderLiveSurfaces({inspector});
  });
}

function renderHierarchy() {
  if (!hierarchy) return;
  hierarchy.replaceChildren();
  if (!board.components.length) {
    hierarchy.append(element('p', 'hierarchy-empty', 'No scripts yet. Add one from the library below.'));
    if (hierarchyCount) hierarchyCount.textContent = '0';
    return;
  }
  const fragment = document.createDocumentFragment();
  board.components.forEach((component, index) => {
    const script = scriptById(component.scriptId);
    if (!script) return;
    const step = stepFor(component.id);
    const blocked = blockedFor(component.id);
    const done = executed(step);
    const row = element('div', 'hierarchy-row' + (component.id === selectedId ? ' is-selected' : '') + (component.enabled ? '' : ' is-off') + (done && step.status === 'fail' ? ' is-fail' : '') + (blocked ? ' is-blocked' : ''));
    row.dataset.id = component.id;
    row.style.setProperty('--script-accent', script.accent);
    row.tabIndex = 0;
    row.setAttribute('role', 'treeitem');
    row.setAttribute('aria-level', '1');
    row.setAttribute('aria-selected', component.id === selectedId ? 'true' : 'false');
    row.setAttribute('aria-label', `${index + 1}. ${script.name}, ${component.enabled ? 'on' : 'off'}, ${blocked ? 'blocked, ' : ''}${componentSummary(component)}`);

    const order = element('span', 'pb-order', String(index + 1).padStart(2, '0'));
    const glyph = element('span', 'hierarchy-glyph', script.glyph);
    glyph.setAttribute('aria-hidden', 'true');
    const name = element('span', 'hierarchy-name', script.name);
    const live = element('span', 'pb-hierarchy-live', done ? formatValue(step.after) : blocked ? 'blocked' : '—');
    live.title = done ? step.message : blocked ? blocked.message : 'Not run yet';
    const state = element('button', 'hierarchy-state', component.enabled ? '◉' : '○');
    state.type = 'button';
    state.title = component.enabled ? `Hide ${script.name}` : `Show ${script.name}`;
    state.setAttribute('aria-label', (component.enabled ? 'Hide ' : 'Show ') + script.name);
    row.append(order, glyph, name, live, state);
    fragment.append(row);
  });
  hierarchy.append(fragment);
  if (hierarchyCount) hierarchyCount.textContent = String(board.components.length);
}

function renderShelf() {
  if (!shelf) return;
  shelf.replaceChildren();
  for (const script of SCRIPT_LIBRARY) {
    const item = element('button', 'shelf-card');
    item.type = 'button';
    item.dataset.scriptId = script.id;
    item.style.setProperty('--script-accent', script.accent);
    item.setAttribute('aria-label', `Add ${script.name} script to the pipeline`);
    item.title = `Add ${script.name}: ${script.blurb}`;
    const glyph = element('span', 'shelf-glyph', script.glyph);
    const body = element('span', 'shelf-copy');
    body.append(element('strong', undefined, script.name), element('small', undefined, script.blurb));
    const meta = element('span', 'shelf-meta', `${script.group} · ${fieldCount(script.fields.length)}`);
    item.append(glyph, body, meta);
    shelf.append(item);
  }
  if (shelfCount) shelfCount.textContent = String(SCRIPT_LIBRARY.length);
}

function renderRuntime() {
  if (!runtimeFlow) return;
  if (sourceInput && document.activeElement !== sourceInput) sourceInput.value = board.source;
  if (sourceType) sourceType.value = board.sourceType;
  if (sourceInput) {
    sourceInput.classList.toggle('is-error', Boolean(result?.error));
    sourceInput.setAttribute('aria-invalid', String(Boolean(result?.error)));
  }

  runtimeFlow.replaceChildren();
  const flowSteps = [...(result?.steps || []), ...(result?.blocked || [])];
  if (!flowSteps.length) {
    runtimeFlow.append(element('p', 'pb-empty', result?.error ? result.error : 'Attach a script to start the pipeline.'));
  } else {
    flowSteps.forEach((step, index) => {
      if (index > 0) runtimeFlow.append(element('span', 'pb-flow-arrow', '→'));
      const blocked = step.status === 'blocked';
      const done = !blocked && index < visibleStepCount();
      const next = !blocked && index === visibleStepCount();
      const node = element('button', 'pb-flow-node' + (step.componentId === selectedId ? ' is-selected' : '') + (done ? ' is-done' : '') + (next ? ' is-next' : '') + (!done && !next && !blocked ? ' is-pending' : '') + (done && step.status === 'fail' ? ' is-fail' : '') + (blocked ? ' is-blocked' : ''));
      node.type = 'button';
      node.dataset.id = step.componentId;
      node.style.setProperty('--script-accent', scriptById(step.scriptId)?.accent || '#8bffda');
      node.setAttribute('aria-label', `Step ${index + 1}, ${step.name}, ${blocked ? 'blocked' : done ? formatValue(step.after) : 'not run yet'}`);
      node.append(
        element('span', 'pb-flow-index', String(index + 1).padStart(2, '0')),
        element('span', 'pb-flow-name', step.name),
        element('span', 'pb-flow-value', blocked ? '—' : done ? formatValue(step.after) : '—'),
        element('span', 'pb-flow-status', blocked ? 'BLOCKED' : done ? step.status.toUpperCase() : next ? 'NEXT' : 'WAIT')
      );
      runtimeFlow.append(node);
    });
  }

  const count = totalStepCount();
  const shown = visibleStepCount();
  if (runtimeValue) runtimeValue.textContent = result?.error ? '—' : formatValue(currentValue());
  if (runtimeStatus) {
    const status = currentStatus();
    runtimeStatus.textContent = statusLabel(status);
    runtimeStatus.dataset.tone = status;
  }
  if (runtimeStep) runtimeStep.textContent = `${shown} / ${count}`;
  if (sceneTime) sceneTime.textContent = `STEP ${shown}/${count}`;
  if (sceneLive) {
    sceneLive.textContent = autoRun ? 'LIVE' : 'STEP';
    sceneLive.dataset.live = autoRun ? 'live' : 'paused';
  }
  if (sceneNote) {
    sceneNote.textContent = autoRun
      ? 'Every edit runs the pipeline.'
      : shown === 0
        ? 'Step mode. Press Step to run one script.'
        : `Step mode. Showing ${shown} of ${count} steps.`;
  }
  if (autoToggle) {
    autoToggle.textContent = `Auto: ${autoRun ? 'on' : 'off'}`;
    autoToggle.setAttribute('aria-pressed', String(autoRun));
  }

  runtimeTrace.replaceChildren();
  const traceSteps = [...(result?.steps || []), ...(result?.blocked || [])];
  if (result?.error) {
    const row = element('div', 'pb-trace-row is-fail');
    row.append(element('span', 'pb-trace-index', '!'), element('span', 'pb-trace-name', 'Source'), element('span', 'pb-trace-values', result.error), element('span', 'pb-trace-status', 'ERROR'));
    runtimeTrace.append(row);
  } else if (!traceSteps.length) {
    runtimeTrace.append(element('p', 'pb-empty', 'The trace will show each input and output here.'));
  } else {
    traceSteps.forEach((step, index) => {
      const blocked = step.status === 'blocked';
      const done = !blocked && index < visibleStepCount();
      const row = element('button', 'pb-trace-row' + (step.componentId === selectedId ? ' is-selected' : '') + (done ? '' : ' is-pending') + (done && step.status === 'fail' ? ' is-fail' : '') + (blocked ? ' is-blocked' : ''));
      row.type = 'button';
      row.dataset.id = step.componentId;
      row.setAttribute('aria-label', `Step ${index + 1}, ${step.name}, ${blocked ? 'blocked' : done ? `${formatValue(step.before)} to ${formatValue(step.after)}` : 'not run yet'}`);
      row.append(
        element('span', 'pb-trace-index', String(index + 1).padStart(2, '0')),
        element('span', 'pb-trace-name', step.name),
        element('span', 'pb-trace-values', blocked ? step.message : done ? `${formatValue(step.before)} → ${formatValue(step.after)}` : 'waiting for the previous step'),
        element('span', 'pb-trace-status', blocked ? 'BLOCKED' : done ? step.status.toUpperCase() : 'WAIT')
      );
      runtimeTrace.append(row);
    });
  }
  updateStatus();
}

function updateStatus() {
  const count = board.components.length;
  const steps = totalStepCount();
  if (heroMeta) {
    heroMeta.textContent = result?.error
      ? `Source error: ${result.error}`
      : `${count} script${count === 1 ? '' : 's'} · ${steps} step${steps === 1 ? '' : 's'} · ${board.sourceType} source. Every edit runs the pipeline.`;
  }
  if (footerSummary) footerSummary.textContent = visibleSummary();
  if (hierarchyCount) hierarchyCount.textContent = String(count);
  if (!statusTimer) setLiveStatus(baseStatus());
  if (sceneDescription) {
    clearTimeout(descriptionTimer);
    descriptionTimer = setTimeout(() => {
      const selected = findComponent(board, selectedId);
      const step = selected ? stepFor(selected.id) : null;
      const blocked = selected ? blockedFor(selected.id) : null;
      const parts = [visibleSummary()];
      if (selected) parts.push(`Selected ${scriptById(selected.scriptId)?.name}.`);
      if (blocked) parts.push(blocked.message);
      else if (step && executed(step)) parts.push(`Input ${formatValue(step.before)}, output ${formatValue(step.after)}.`);
      sceneDescription.textContent = parts.join(' ');
    }, 120);
  }
}

function updateLiveIO() {
  if (!liveIONodes) return;
  const component = findComponent(board, selectedId);
  if (!component) return;
  const step = stepFor(component.id);
  const blocked = blockedFor(component.id);
  if (result?.error) {
    liveIONodes.input.textContent = formatValue(result.source);
    liveIONodes.output.textContent = result.error;
    liveIONodes.status.textContent = 'ERROR';
    liveIONodes.status.dataset.tone = 'error';
    liveIONodes.message.textContent = 'Fix the source value to run the pipeline.';
    return;
  }
  if (blocked) {
    liveIONodes.input.textContent = '—';
    liveIONodes.output.textContent = '—';
    liveIONodes.status.textContent = 'BLOCKED';
    liveIONodes.status.dataset.tone = 'blocked';
    liveIONodes.message.textContent = blocked.message;
    return;
  }
  if (step && executed(step)) {
    liveIONodes.input.textContent = formatValue(step.before);
    liveIONodes.output.textContent = formatValue(step.after);
    liveIONodes.status.textContent = step.status.toUpperCase();
    liveIONodes.status.dataset.tone = step.status;
    liveIONodes.message.textContent = step.message || 'Step complete.';
  } else {
    liveIONodes.input.textContent = '—';
    liveIONodes.output.textContent = '—';
    liveIONodes.status.textContent = 'WAITING';
    liveIONodes.status.dataset.tone = 'waiting';
    liveIONodes.message.textContent = 'Run or step to see this value.';
  }
}

function propertiesPanel(component, script) {
  const panel = element('div', 'sb-tab-panel');
  panel.id = 'sb-panel-inspector';
  panel.setAttribute('role', 'tabpanel');
  panel.setAttribute('aria-labelledby', 'sb-tab-inspector');
  const section = element('div', 'sb-section-head');
  section.append(element('span', undefined, 'PARAMETERS'), element('span', undefined, `${script.fields.length} EXPOSED`));
  const fields = createFields(script.fields, component.values, (key, value) => {
    updateField(board, component.id, key, value);
    save();
    refreshRun();
    scheduleLiveRender({inspector: false});
  }, {read: key => component.values[key]});

  const io = element('div', 'pb-live-io');
  const ioHead = element('div', 'sb-section-head');
  ioHead.append(element('span', undefined, 'LIVE I/O'), element('span', undefined, 'CURRENT RUN'));
  const ioGrid = element('div', 'pb-io-grid');
  const makeRow = (label, className) => {
    const row = element('div', 'pb-io-row');
    const value = element('strong', className, '—');
    row.append(element('span', undefined, label), value);
    ioGrid.append(row);
    return value;
  };
  const input = makeRow('Input', 'pb-io-value');
  const output = makeRow('Output', 'pb-io-value');
  const status = makeRow('Status', 'pb-io-status');
  const message = element('p', 'pb-io-message', 'Run or step to see this value.');
  io.append(ioHead, ioGrid, message);
  liveIONodes = {input, output, status, message};

  const actions = element('div', 'sb-inspector-actions');
  const order = element('div', 'sb-layer-actions');
  const earlier = button('↑', 'sb-icon-button', () => moveSelected(-1));
  const later = button('↓', 'sb-icon-button', () => moveSelected(1));
  earlier.title = 'Move earlier';
  later.title = 'Move later';
  earlier.setAttribute('aria-label', `Move ${script.name} earlier`);
  later.setAttribute('aria-label', `Move ${script.name} later`);
  order.append(earlier, later);
  const duplicate = button('Duplicate', 'sb-outline-button', duplicateSelected);
  const remove = button('Remove', 'sb-outline-button sb-danger', removeSelected);
  actions.append(order, duplicate, remove);

  const note = element('p', 'sb-inspector-note', 'Changes apply to the running pipeline immediately. The order here is the execution order.');
  panel.append(section, fields.element, io, actions, note);
  return panel;
}

function codePanel(component, script) {
  const step = stepFor(component.id);
  const view = buildStepView(component, script, executed(step) ? step : null);
  const panel = element('div', 'sb-tab-panel sb-code-view');
  panel.id = 'sb-panel-code';
  panel.setAttribute('role', 'tabpanel');
  panel.setAttribute('aria-labelledby', 'sb-tab-code');

  const toolbar = element('div', 'sb-code-toolbar');
  const filename = element('span', 'code-filename', view.filename);
  const toolbarRight = element('div', 'code-toolbar-right');
  toolbarRight.append(element('span', 'code-live', 'LIVE'));
  const copy = button('Copy', 'code-copy', async () => {
    if (await copyText(sourceText(view))) {
      copy.textContent = 'Copied';
      announce('Step source copied to the clipboard.');
    } else {
      announce('Clipboard access is unavailable in this browser.');
    }
  });
  copy.title = 'Copy the generated step source';
  copy.setAttribute('aria-label', `Copy generated ${script.name} source`);
  toolbarRight.append(copy);
  toolbar.append(filename, toolbarRight);

  const pre = element('pre', 'sb-code');
  pre.tabIndex = 0;
  pre.setAttribute('aria-label', `Generated step source for ${script.name}`);
  view.lines.forEach((line, index) => {
    const row = element('span', 'code-line');
    row.dataset.kind = line.kind;
    row.append(element('span', 'code-line-no', String(index + 1).padStart(2, '0')));
    const content = element('span', 'code-content');
    if (line.kind === 'comment') {
      content.append(element('span', 'tok-comment', line.text));
    } else if (line.kind === 'signature') {
      content.append(element('span', 'tok-keyword', 'function'), document.createTextNode(' '), element('span', 'tok-name', line.script), element('span', 'tok-punct', '(value, options) {'));
    } else if (line.kind === 'close') {
      content.append(element('span', 'tok-punct', '}'));
    } else {
      content.append(
        document.createTextNode('  const '),
        element('span', 'tok-key', line.key),
        element('span', 'tok-punct', ' = '),
        element('span', 'tok-value', line.literal),
        element('span', 'tok-punct', ';  '),
        element('span', 'tok-effect', '// ' + line.effect)
      );
    }
    row.append(content);
    pre.append(row);
  });

  const bindings = element('div', 'code-bindings');
  const bindingsHead = element('div', 'code-bindings-head');
  bindingsHead.append(element('span', undefined, 'STEP BINDINGS'), element('span', undefined, `${view.bindings.length} LINKS`));
  bindings.append(bindingsHead);
  for (const binding of view.bindings) {
    const row = element('div', 'code-binding-row');
    const key = element('span', 'code-binding-key', binding.key);
    key.title = `${binding.label}: ${binding.display}`;
    row.append(key, element('span', 'code-binding-arrow', '→'), element('span', 'code-binding-effect', binding.effect));
    bindings.append(row);
  }
  panel.append(toolbar, pre, bindings, element('p', 'code-note', 'Generated pseudocode for this step. Read-only — switch to Inspector to change values.'));
  return panel;
}

function ensureInspectorKit() {
  if (createFields && createTabStrip) return Promise.resolve();
  if (!inspectorKitPromise) {
    inspectorKitPromise = import('./attribute-editor.js').then(module => {
      createFields = module.createFields;
      createTabStrip = module.createTabStrip;
    }).catch(error => {
      inspectorKitPromise = null;
      throw error;
    });
  }
  return inspectorKitPromise;
}

function renderInspectorIfOpen() {
  if (!inspectorDrawer?.isOpen()) return;
  if (!createFields || !createTabStrip) {
    inspector.replaceChildren(element('p', 'pb-empty', 'Opening inspector…'));
    ensureInspectorKit().then(() => {
      if (!inspectorDrawer?.isOpen()) return;
      renderInspector();
      const active = document.activeElement;
      if (active === document.body || active?.classList.contains('space-drawer-close')) {
        inspector.querySelector('.sb-tab')?.focus({preventScroll: true});
      }
    }).catch(() => {
      if (inspectorDrawer?.isOpen()) {
        inspector.replaceChildren(element('p', 'pb-empty', 'The inspector could not load. Close it and try again.'));
      }
    });
    return;
  }
  renderInspector();
}

function renderInspector() {
  if (!inspector || !createFields || !createTabStrip) return;
  inspector.replaceChildren();
  liveIONodes = null;
  const component = findComponent(board, selectedId);
  if (!component) {
    const empty = element('div', 'sb-inspector-empty');
    const glyph = element('span', 'sb-inspector-glyph', '◇');
    const title = element('h2', undefined, 'Nothing selected');
    const copy = element('p', undefined, 'Select a script on the pipeline to open its parameters and live values.');
    const hint = element('div', 'sb-key-hint');
    hint.append(element('kbd', undefined, 'Select'), element('span', undefined, 'a step to inspect it'));
    empty.append(glyph, title, copy, hint);
    inspector.append(empty);
    return;
  }
  const script = scriptById(component.scriptId);
  inspector.style.setProperty('--script-accent', script.accent);
  inspector.append(createTabStrip([
    {id: 'inspector', label: 'Inspector'},
    {id: 'code', label: 'Code'}
  ], inspectorTab, setInspectorTab));

  const head = element('div', 'sb-inspector-head');
  const glyph = element('span', 'sb-inspector-glyph', script.glyph);
  glyph.style.setProperty('--script-accent', script.accent);
  const heading = element('div', 'sb-inspector-heading');
  heading.append(element('p', 'sb-inspector-kicker', 'LIVE STEP'), element('h2', undefined, script.name), element('p', 'sb-inspector-blurb', script.blurb));
  head.append(glyph, heading);

  const stateRow = element('div', 'sb-inspector-state');
  const enabledLabel = element('label', 'sb-toggle sb-toggle-inline');
  const enabled = document.createElement('input');
  enabled.type = 'checkbox';
  enabled.checked = component.enabled;
  enabled.setAttribute('aria-label', `Enable ${script.name} step`);
  const track = element('span', 'sb-toggle-track');
  const text = element('span', 'sb-toggle-text', component.enabled ? 'Enabled' : 'Disabled');
  enabledLabel.append(enabled, track, text);
  enabled.addEventListener('change', () => {
    setComponentEnabled(board, component.id, enabled.checked);
    text.textContent = enabled.checked ? 'Enabled' : 'Disabled';
    save();
    refreshRun();
    renderAll();
    announce(`${script.name} ${enabled.checked ? 'enabled' : 'hidden'}.`);
  });
  const step = stepFor(component.id);
  const blocked = blockedFor(component.id);
  const stepChip = element('span', 'pb-step-chip', blocked ? 'BLOCKED' : executed(step) ? `STEP ${step.index + 1}` : 'NOT RUN');
  stepChip.dataset.tone = blocked ? 'blocked' : executed(step) ? step.status : 'waiting';
  stateRow.append(enabledLabel, stepChip);
  head.append(stateRow);

  inspector.append(head, inspectorTab === 'code' ? codePanel(component, script) : propertiesPanel(component, script));
  updateLiveIO();
}

function setInspectorTab(next) {
  if (inspectorTab === next) return;
  inspectorTab = next;
  renderInspector();
  inspector?.querySelector(`.sb-tab[data-tab="${next}"]`)?.focus({preventScroll: true});
}

function toggleComponent(id) {
  const component = findComponent(board, id);
  if (!component) return;
  const script = scriptById(component.scriptId);
  const enabled = !component.enabled;
  setComponentEnabled(board, id, enabled);
  save();
  refreshRun();
  renderAll();
  announce(`${script.name} ${enabled ? 'enabled' : 'hidden'}.`);
}

function addScript(scriptId) {
  const script = scriptById(scriptId);
  if (!script) return;
  if (board.components.length >= MAX_COMPONENTS) {
    announce(`The pipeline is full. Remove a step before adding ${script.name}.`);
    return;
  }
  const component = addComponent(board, scriptId);
  if (!component) {
    announce(`${script.name} could not be added.`);
    return;
  }
  selectedId = component.id;
  save();
  refreshRun();
  renderAll();
  announce(`${script.name} attached. Edit its values in the inspector.`);
  revealInspectorOnMobile();
}

function removeSelected() {
  const component = findComponent(board, selectedId);
  if (!component) return;
  const name = scriptById(component.scriptId).name;
  removeComponent(board, selectedId);
  selectedId = board.components[0]?.id || null;
  save();
  refreshRun();
  renderAll();
  announce(`${name} removed from the pipeline.`);
}

function duplicateSelected() {
  const source = findComponent(board, selectedId);
  if (!source) return;
  const duplicate = duplicateComponent(board, selectedId);
  if (!duplicate) {
    announce('The pipeline is full. Remove a step before duplicating.');
    return;
  }
  selectedId = duplicate.id;
  save();
  refreshRun();
  renderAll();
  announce(`${scriptById(duplicate.scriptId).name} duplicated.`);
}

function moveSelected(direction) {
  const component = findComponent(board, selectedId);
  if (!component) return;
  if (!moveComponent(board, selectedId, direction)) {
    announce(direction < 0 ? 'This step is already first.' : 'This step is already last.');
    return;
  }
  save();
  refreshRun();
  renderAll();
  announce(`${scriptById(component.scriptId).name} moved ${direction < 0 ? 'earlier' : 'later'}.`);
}

function loadPreset(id) {
  board = createPresetBoard(id);
  selectedId = board.components[0]?.id || null;
  autoRun = true;
  result = runPipeline(board);
  stepLimit = result.steps.length;
  if (presetSelect) presetSelect.value = board.preset;
  save();
  renderAll();
  announce(`${PRESETS.find(preset => preset.id === board.preset)?.name || 'Preset'} loaded.`);
}

function restorePreset() {
  const preset = PRESETS.find(item => item.id === board.preset) || PRESETS[0];
  if (!confirm(`Restore the “${preset.name}” preset? Your current steps and values will be replaced.`)) return;
  loadPreset(preset.id);
}

function clearPipeline() {
  if (!confirm('Remove every script from this pipeline?')) return;
  board.components = [];
  selectedId = null;
  autoRun = false;
  result = runPipeline(board);
  stepLimit = 0;
  save();
  renderAll();
  announce('Pipeline cleared. Add a script from the library to begin.');
}

function renderLiveSurfaces({inspector = true} = {}) {
  renderRuntime();
  renderHierarchy();
  if (inspector) renderInspectorIfOpen();
  updateLiveIO();
}

function renderAll() {
  renderLiveSurfaces();
}

function revealInspectorOnMobile() {
  if (!window.matchMedia?.('(max-width: 820px)').matches) return;
  inspectorDrawer?.open();
}

function updateChromeOffset() {
  const height = Math.round(boardTop?.offsetHeight || 64);
  document.documentElement.style.setProperty('--board-top-offset', `${height + 12}px`);
}

async function copyPipeline() {
  if (await copyText(buildPipelineSource(board, result))) announce('Pipeline pseudocode copied to the clipboard.');
  else announce('Clipboard access is unavailable in this browser.');
}

if (presetSelect) {
  for (const preset of PRESETS) {
    const option = document.createElement('option');
    option.value = preset.id;
    option.textContent = preset.name;
    presetSelect.append(option);
  }
  presetSelect.value = board.preset;
  presetSelect.addEventListener('change', () => loadPreset(presetSelect.value));
}

sourceInput?.addEventListener('input', () => {
  board.source = sourceInput.value;
  save();
  refreshRun();
  scheduleLiveRender();
});
sourceType?.addEventListener('change', () => {
  board.sourceType = sourceType.value;
  save();
  refreshRun();
  scheduleLiveRender();
});

shelf?.addEventListener('click', event => {
  const card = event.target.closest('.shelf-card');
  if (card) addScript(card.dataset.scriptId);
});

hierarchy?.addEventListener('click', event => {
  const row = event.target.closest('.hierarchy-row');
  if (!row) return;
  if (event.target.closest('.hierarchy-state')) toggleComponent(row.dataset.id);
  else selectComponent(row.dataset.id);
});

hierarchy?.addEventListener('keydown', event => {
  const row = event.target.closest('.hierarchy-row');
  if (!row || event.target !== row) return;
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    selectComponent(row.dataset.id);
  } else if (event.key === 'Delete' || event.key === 'Backspace') {
    event.preventDefault();
    selectComponent(row.dataset.id, {reveal: false});
    removeSelected();
  } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault();
    const sibling = event.key === 'ArrowDown' ? row.nextElementSibling : row.previousElementSibling;
    sibling?.focus();
  }
});

runtimeFlow?.addEventListener('click', event => {
  const node = event.target.closest('.pb-flow-node');
  if (node) selectFlowStep(node.dataset.id);
});

runtimeTrace?.addEventListener('click', event => {
  const row = event.target.closest('.pb-trace-row[data-id]');
  if (row) selectFlowStep(row.dataset.id);
});
autoToggle?.addEventListener('click', () => setAuto(!autoRun));
runButton?.addEventListener('click', () => {
  runAll();
  announce('Pipeline run complete.');
});
stepButton?.addEventListener('click', stepRun);
resetButton?.addEventListener('click', resetRun);
copyButton?.addEventListener('click', copyPipeline);
$('#reset-board')?.addEventListener('click', restorePreset);
$('#clear-pipeline')?.addEventListener('click', clearPipeline);

const boardResize = typeof ResizeObserver === 'function' ? new ResizeObserver(updateChromeOffset) : null;
if (boardResize && boardTop) boardResize.observe(boardTop);
window.addEventListener('resize', updateChromeOffset);
updateChromeOffset();

renderShelf();
renderAll();
inspectorDrawer = mountPanelDrawer({
  panel: inspector,
  trigger: '#inspector-toggle',
  title: 'Script inspector',
  eyebrow: 'STEP · PARAMETERS',
  side: 'right',
  initialFocus: '.sb-tab',
  onOpen: renderInspectorIfOpen,
  onClose: () => {
    liveIONodes = null;
    inspector?.replaceChildren();
  }
});

// The inspector code is lazy. Warm it when the pointer or keyboard focus
// reaches the trigger so the first open has no module fetch on the click.
const inspectorTrigger = $('#inspector-toggle');
const prefetchInspector = () => {
  ensureInspectorKit().catch(() => {});
};
inspectorTrigger?.addEventListener('pointerenter', prefetchInspector);
inspectorTrigger?.addEventListener('focus', prefetchInspector);
save();

window.addEventListener('pagehide', event => {
  if (event.persisted) { flushSave(); return; }
  boardResize?.disconnect();
  cancelAnimationFrame(liveFrame);
  flushSave();
  clearTimeout(statusTimer);
  clearTimeout(descriptionTimer);
});

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') flushSave();
});
