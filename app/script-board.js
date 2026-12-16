import { copyText } from './clipboard.js';
import {
  SCRIPT_BOARD_VERSION,
  SCRIPT_LIBRARY,
  addComponent,
  boardUsesCompactLayout,
  componentSummary,
  createSampleBoard,
  duplicateComponent,
  findComponent,
  layerComponent,
  moveComponent,
  normalizeBoard,
  removeComponent,
  sceneSummary,
  scriptById,
  setComponentEnabled,
  tidyLayout,
  updateField
} from './script-board-model.js';
import {buildScriptView, sourceText} from './script-board-code.js';
import {createSceneRenderer} from './script-board-scene.js';
import {createFields, createTabStrip} from './attribute-editor.js';
import {mountPanelDrawer} from './panel-drawer.js';

const STORAGE_KEY = 'codefield.scriptboard.v1';
const $ = selector => document.querySelector(selector);

const shelf = $('#shelf-list');
const hierarchy = $('#hierarchy-list');
const hierarchyCount = $('#hierarchy-count');
const boardElement = $('#component-board');
const boardEmpty = $('#board-empty');
const inspector = $('#inspector');
const canvas = $('#scene-canvas');
const saveStatus = $('#save-status');
const boardStatus = $('#board-status');
const sceneDescription = $('#scene-description');
const scriptCount = $('#script-count');
const shelfCount = $('#shelf-count');
const sceneNote = $('#scene-note');
const sceneLive = $('#scene-live');
const sceneTime = $('#scene-time');
const boardTop = document.querySelector('.board-top');
const playToggle = $('#play-toggle');
const heroMeta = $('#board-hero-meta');
const footerSummary = $('#footer-summary');
const footerSave = $('#footer-save');

function loadBoard() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    return normalizeBoard(stored);
  } catch {
    return null;
  }
}

let board = loadBoard() || createSampleBoard();
let selectedId = board.components[0]?.id || null;
let soloId = null;
let saveTimer = 0;
let statusTimer = 0;
let descriptionTimer = 0;
let dragState = null;
let dragJustFinished = false;
let suppressShelfClick = false;
let inspectorTab = 'inspector';
let inspectorDrawer = null;
const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || false;
let paused = reduceMotion;

const renderer = createSceneRenderer(canvas, {
  getComponents: () => board.components,
  getSelectedId: () => selectedId,
  getSoloId: () => soloId,
  reduceMotion
});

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

function baseBoardStatus() {
  return board.components.length
    ? board.components.length + ' script' + (board.components.length === 1 ? '' : 's') + ' attached to the live scene.'
    : 'The board is empty. Add a script from the library to begin.';
}

function announce(text) {
  if (!boardStatus) return;
  boardStatus.textContent = text;
  clearTimeout(statusTimer);
  statusTimer = setTimeout(() => {
    statusTimer = 0;
    boardStatus.textContent = baseBoardStatus();
  }, 2600);
}

function setSaveStatus(text, tone = '') {
  if (saveStatus) {
    if (saveStatus.textContent !== text) saveStatus.textContent = text;
    saveStatus.dataset.tone = tone;
  }
  if (footerSave) footerSave.textContent = tone === 'warn' ? 'NOT SAVED' : 'AUTOSAVED';
}

function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(board));
      setSaveStatus('Saved locally');
    } catch {
      setSaveStatus('Storage is full — export or clear this board', 'warn');
    }
  }, 120);
}

function updateSceneDescription() {
  clearTimeout(descriptionTimer);
  descriptionTimer = setTimeout(() => {
    const selected = findComponent(board, selectedId);
    const solo = findComponent(board, soloId);
    if (sceneDescription) {
      const next = sceneSummary(board)
        + (selected ? ' Selected: ' + scriptById(selected.scriptId).name + ', ' + componentSummary(selected) + '.' : '')
        + (solo ? ' Solo: ' + scriptById(solo.scriptId).name + '. Other scripts are hidden.' : '');
      if (sceneDescription.textContent !== next) sceneDescription.textContent = next;
    }
    if (sceneNote) {
      if (solo) sceneNote.textContent = 'Soloing ' + scriptById(solo.scriptId).name + ' — other scripts are hidden.';
      else if (paused) sceneNote.textContent = 'Paused. Every value is still applied; press Play to animate.';
      else sceneNote.textContent = 'Every field is live. No run button.';
    }
    if (scriptCount) {
      scriptCount.textContent = board.components.length
        ? board.components.length + ' script' + (board.components.length === 1 ? '' : 's')
        : 'Empty board';
    }
    const exposed = board.components.reduce((total, item) => total + (scriptById(item.scriptId)?.fields.length || 0), 0);
    if (heroMeta) {
      heroMeta.textContent = board.components.length
        ? board.components.length + ' behaviour' + (board.components.length === 1 ? '' : 's') + ' · ' + exposed + ' exposed values. Every value writes straight into the live scene.'
        : 'An empty scene. Attach a behaviour from the library to give it a shape.';
    }
    if (footerSummary) {
      footerSummary.textContent = board.components.length + ' component' + (board.components.length === 1 ? '' : 's') + ' · ' + exposed + ' exposed value' + (exposed === 1 ? '' : 's');
    }
    if (hierarchyCount) hierarchyCount.textContent = String(board.components.length);
    if (boardElement) {
      boardElement.classList.toggle('is-empty', board.components.length === 0);
    }
    if (boardEmpty) boardEmpty.hidden = board.components.length > 0;
    if (boardStatus && !statusTimer) boardStatus.textContent = baseBoardStatus();
  }, 120);
}

function updateLiveLabel() {
  if (sceneLive) {
    sceneLive.textContent = paused ? 'PAUSED' : 'LIVE';
    sceneLive.dataset.live = paused ? 'paused' : 'live';
  }
  if (playToggle) {
    playToggle.textContent = paused ? '▶ Play' : '❚❚ Pause';
    playToggle.title = paused ? 'Play the live scene' : 'Pause the live scene';
  }
}

function applyPaused(next) {
  paused = Boolean(next);
  renderer.setPaused(paused);
  updateLiveLabel();
  updateSceneDescription();
  startSceneClock();
}

function togglePlay() {
  applyPaused(!paused);
}

function cardFor(id) {
  return boardElement?.querySelector('.sb-card[data-id="' + id + '"]') || null;
}

function updateCardSummary(component) {
  const card = cardFor(component.id);
  if (!card) return;
  const summary = componentSummary(component);
  const summaryNode = card.querySelector('.sb-card-summary');
  if (summaryNode) summaryNode.textContent = summary;
  const stateNode = card.querySelector('.sb-card-state');
  if (stateNode) stateNode.textContent = component.enabled ? '●' : '○';
  card.classList.toggle('is-off', !component.enabled);
  const script = scriptById(component.scriptId);
  card.setAttribute('aria-label', script.name + ' script, ' + summary + ', ' + (component.enabled ? 'on' : 'off'));
}

function updateSoloMarks() {
  for (const node of boardElement.querySelectorAll('.sb-card')) {
    node.classList.toggle('is-soloed', Boolean(soloId) && node.dataset.id === soloId);
  }
  for (const node of hierarchy?.querySelectorAll('.hierarchy-row') || []) {
    node.classList.toggle('is-soloed', Boolean(soloId) && node.dataset.id === soloId);
  }
}

function renderHierarchy() {
  if (!hierarchy) return;
  hierarchy.replaceChildren();
  if (!board.components.length) {
    hierarchy.append(element('p', 'hierarchy-empty', 'No scripts attached yet. Add one from the library below.'));
    if (hierarchyCount) hierarchyCount.textContent = '0';
    return;
  }
  const fragment = document.createDocumentFragment();
  for (const component of board.components) {
    const script = scriptById(component.scriptId);
    if (!script) continue;
    const row = element('div', 'hierarchy-row' + (component.id === selectedId ? ' is-selected' : '') + (component.enabled ? '' : ' is-off') + (component.id === soloId ? ' is-soloed' : ''));
    row.dataset.id = component.id;
    row.style.setProperty('--script-accent', script.accent);
    row.tabIndex = 0;
    row.setAttribute('role', 'treeitem');
    row.setAttribute('aria-level', '1');
    row.setAttribute('aria-selected', component.id === selectedId ? 'true' : 'false');
    const stateText = component.enabled ? 'on' : 'off';
    row.setAttribute('aria-label', script.name + ', ' + stateText + ', ' + componentSummary(component));

    const glyph = element('span', 'hierarchy-glyph', script.glyph);
    glyph.setAttribute('aria-hidden', 'true');
    const name = element('span', 'hierarchy-name', script.name);
    const state = element('button', 'hierarchy-state', component.enabled ? '◉' : '○');
    state.type = 'button';
    state.title = component.enabled ? 'Hide ' + script.name : 'Show ' + script.name;
          state.setAttribute('aria-label', (component.enabled ? 'Hide ' : 'Show ') + script.name);
      state.addEventListener('click', event => {
      event.stopPropagation();
      setComponentEnabled(board, component.id, !component.enabled);
      row.classList.toggle('is-off', !component.enabled);
      state.textContent = component.enabled ? '◉' : '○';
      state.title = component.enabled ? 'Hide ' + script.name : 'Show ' + script.name;
      state.setAttribute('aria-label', (component.enabled ? 'Hide ' : 'Show ') + script.name);
      row.setAttribute('aria-label', script.name + ', ' + (component.enabled ? 'on' : 'off') + ', ' + componentSummary(component));
      updateCardSummary(component);
      renderInspector();
      save();
      updateSceneDescription();
      renderer.render();
      announce(script.name + (component.enabled ? ' enabled.' : ' hidden from the scene.'));
    });
    row.append(glyph, name, state);
    row.addEventListener('click', () => {
      selectComponent(component.id);
      revealInspectorOnMobile();
    });
    row.addEventListener('keydown', event => {
      if (event.target !== row) return;
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        selectComponent(component.id);
        revealInspectorOnMobile();
      } else if (event.key === 'Delete' || event.key === 'Backspace') {
        event.preventDefault();
        selectComponent(component.id);
        removeSelected();
      } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        const sibling = event.key === 'ArrowDown' ? row.nextElementSibling : row.previousElementSibling;
        sibling?.focus();
      }
    });
    fragment.append(row);
  }
  hierarchy.append(fragment);
  if (hierarchyCount) hierarchyCount.textContent = String(board.components.length);
}

function positionCard(card, component) {
  const width = boardElement.clientWidth;
  const height = boardElement.clientHeight;
  if (!width || !height) return;
  const left = Math.min(Math.max(4, component.x * width - card.offsetWidth / 2), Math.max(4, width - card.offsetWidth - 4));
  const top = Math.min(Math.max(4, component.y * height - 22), Math.max(4, height - card.offsetHeight - 4));
  card.style.left = left + 'px';
  card.style.top = top + 'px';
}

function syncBoardDensity() {
  const height = boardElement?.clientHeight || 0;
  if (!height) return;
  boardElement.closest('.script-board-shell')?.classList.toggle('is-compact', boardUsesCompactLayout(height));
}

function positionCards() {
  syncBoardDensity();
  for (const component of board.components) {
    const card = cardFor(component.id);
    if (card) positionCard(card, component);
  }
}

function updateChromeOffset() {
  const height = Math.round(boardTop?.offsetHeight || 64);
  document.documentElement.style.setProperty('--board-top-offset', (height + 12) + 'px');
}

let positionFrame = 0;
let positionTimer = 0;
function schedulePositionCards() {
  cancelAnimationFrame(positionFrame);
  clearTimeout(positionTimer);
  positionFrame = requestAnimationFrame(() => {
    positionCards();
    positionTimer = setTimeout(positionCards, 120);
  });
}

function selectComponent(id, focus = false) {
  if (!findComponent(board, id)) return;
  if (selectedId !== id) soloId = null;
  selectedId = id;
  for (const card of boardElement.querySelectorAll('.sb-card')) {
    const active = card.dataset.id === id;
    card.classList.toggle('is-selected', active);
    card.setAttribute('aria-current', active ? 'true' : 'false');
  }
  updateSoloMarks();
  for (const row of hierarchy?.querySelectorAll('.hierarchy-row') || []) {
    const active = row.dataset.id === id;
    row.classList.toggle('is-selected', active);
    row.setAttribute('aria-selected', active ? 'true' : 'false');
  }
  renderInspector();
  updateSceneDescription();
  renderer.render();
  if (focus) cardFor(id)?.focus({preventScroll: true});
}

function removeSelected() {
  const component = findComponent(board, selectedId);
  if (!component) return;
  const name = scriptById(component.scriptId).name;
  removeComponent(board, selectedId);
  selectedId = board.components[0]?.id || null;
  soloId = null;
  save();
  renderAll();
  renderer.render();
  announce(name + ' detached from the board.');
}

function duplicateSelected() {
  const source = findComponent(board, selectedId);
  if (source && scriptById(source.scriptId)?.singleton) {
    announce(scriptById(source.scriptId).name + ' is one per board, so it cannot be duplicated.');
    return;
  }
  const duplicate = duplicateComponent(board, selectedId);
  if (!duplicate) {
    announce('The board is full. Remove a script before duplicating.');
    return;
  }
  selectedId = duplicate.id;
  soloId = null;
  save();
  renderAll();
  renderer.render();
  cardFor(duplicate.id)?.focus({preventScroll: true});
  announce(scriptById(duplicate.scriptId).name + ' duplicated.');
}

function addScript(scriptId, point) {
  const script = scriptById(scriptId);
  if (script?.singleton && board.components.some(component => component.scriptId === script.id)) {
    announce(script.name + ' is already on this board. One is enough.');
    return;
  }
  const component = addComponent(board, scriptId, point);
  if (!component) {
    announce('That script could not be added. The board may be full.');
    return;
  }
  selectedId = component.id;
  soloId = null;
  save();
  renderAll();
  renderer.render();
  const card = cardFor(component.id);
  card?.focus({ preventScroll: true });
  revealInspectorOnMobile();
  announce(scriptById(component.scriptId).name + ' attached. Turn its values in the inspector.');
}

function pointForDrop(event) {
  const box = boardElement.getBoundingClientRect();
  if (!box.width || !box.height) return undefined;
  return {
    x: (event.clientX - box.left) / box.width,
    y: (event.clientY - box.top) / box.height
  };
}

function compactLayout() {
  return Boolean(window.matchMedia?.('(max-width: 900px)').matches);
}

function mobileLayout() {
  return Boolean(window.matchMedia?.('(max-width: 780px)').matches);
}

function revealInspectorOnMobile() {
  if (!mobileLayout() || !inspector) return;
  inspectorDrawer?.open();
}

function beginCardDrag(event, component, card) {
  if (compactLayout() || event.button !== 0 || event.target.closest('button, input, select, textarea')) return;
  selectComponent(component.id);
  const box = boardElement.getBoundingClientRect();
  const startLeft = card.offsetLeft;
  const startTop = card.offsetTop;
  dragState = {
    pointerId: event.pointerId,
    component,
    card,
    startX: event.clientX,
    startY: event.clientY,
    startLeft,
    startTop,
    moved: false
  };
  card.classList.add('is-dragging');
  try { card.setPointerCapture?.(event.pointerId); } catch { /* synthetic or older pointer */ }
  event.preventDefault();

  const move = moveEvent => {
    if (!dragState || moveEvent.pointerId !== dragState.pointerId) return;
    const dx = moveEvent.clientX - dragState.startX;
    const dy = moveEvent.clientY - dragState.startY;
    if (Math.abs(dx) + Math.abs(dy) > 3) dragState.moved = true;
    const maxLeft = Math.max(4, box.width - card.offsetWidth - 4);
    const maxTop = Math.max(4, box.height - card.offsetHeight - 4);
    card.style.left = Math.min(maxLeft, Math.max(4, startLeft + dx)) + 'px';
    card.style.top = Math.min(maxTop, Math.max(4, startTop + dy)) + 'px';
  };

  const end = endEvent => {
    if (!dragState || endEvent.pointerId !== dragState.pointerId) return;
    card.classList.remove('is-dragging');
    try { card.releasePointerCapture?.(endEvent.pointerId); } catch { /* capture may never have started */ }
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', end);
    window.removeEventListener('pointercancel', end);
    if (dragState.moved) {
      moveComponent(board, component.id, (card.offsetLeft + card.offsetWidth / 2) / box.width, (card.offsetTop + card.offsetHeight / 2) / box.height);
      dragJustFinished = true;
      setTimeout(() => { dragJustFinished = false; }, 0);
      save();
      updateSceneDescription();
      renderer.render();
    }
    dragState = null;
  };

  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', end);
  window.addEventListener('pointercancel', end);
}

function card(component, index) {
  const script = scriptById(component.scriptId);
  if (!script) return null;
  const node = element('article', 'sb-card' + (component.id === selectedId ? ' is-selected' : '') + (component.enabled ? '' : ' is-off'));
  node.dataset.id = component.id;
  node.tabIndex = 0;
  node.style.setProperty('--script-accent', script.accent);
  node.style.zIndex = String(index + 1);
  node.setAttribute('role', 'group');
  node.setAttribute('aria-label', script.name + ' script, ' + componentSummary(component) + ', ' + (component.enabled ? 'on' : 'off'));
  node.setAttribute('aria-current', component.id === selectedId ? 'true' : 'false');

  const head = element('div', 'sb-card-head');
  head.title = 'Select this script to inspect its values';
  const glyph = element('span', 'sb-card-glyph', script.glyph);
  const heading = element('div', 'sb-card-heading');
  const name = element('strong', undefined, script.name);
  const meta = element('small', undefined, script.group + ' · ' + script.fields.length + ' values');
  heading.append(name, meta);
  const state = element('span', 'sb-card-state', component.enabled ? '●' : '○');
  state.setAttribute('aria-hidden', 'true');
  head.append(glyph, heading, state);

  const summary = element('p', 'sb-card-summary', componentSummary(component));
  const foot = element('footer', 'sb-card-foot');
  const handle = element('span', 'sb-card-handle');
  handle.setAttribute('aria-hidden', 'true');
  const remove = button('×', 'sb-card-remove', event => {
    event.stopPropagation();
    if (component.id !== selectedId) selectComponent(component.id);
    removeSelected();
  });
  remove.setAttribute('aria-label', 'Remove ' + script.name + ' script');
  remove.title = 'Remove ' + script.name;
  foot.append(handle, remove);
  node.append(head, summary, foot);

  node.addEventListener('click', event => {
    if (dragJustFinished || event.target.closest('button')) return;
    selectComponent(component.id);
    revealInspectorOnMobile();
  });
  node.addEventListener('keydown', event => {
    if (event.target !== node) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      selectComponent(component.id);
      revealInspectorOnMobile();
    } else if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault();
      selectComponent(component.id);
      removeSelected();
    } else if (event.key.startsWith('Arrow')) {
      event.preventDefault();
      if (compactLayout()) return;
      if (component.id === selectedId) {
        const amount = event.shiftKey ? 0.04 : 0.012;
        if (event.key === 'ArrowLeft') moveComponent(board, component.id, component.x - amount, component.y);
        if (event.key === 'ArrowRight') moveComponent(board, component.id, component.x + amount, component.y);
        if (event.key === 'ArrowUp') moveComponent(board, component.id, component.x, component.y - amount);
        if (event.key === 'ArrowDown') moveComponent(board, component.id, component.x, component.y + amount);
        positionCard(node, component);
        save();
        updateSceneDescription();
        renderer.render();
      }
    }
  });
  head.addEventListener('pointerdown', event => beginCardDrag(event, component, node));
  head.addEventListener('dblclick', () => selectComponent(component.id, true));
  return node;
}

function renderBoard() {
  if (!boardElement) return;
  for (const old of boardElement.querySelectorAll('.sb-card')) old.remove();
  const fragment = document.createDocumentFragment();
  board.components.forEach((component, index) => {
    const node = card(component, index);
    if (node) fragment.append(node);
  });
  boardElement.append(fragment);
  positionCards();
  updateSoloMarks();
  updateSceneDescription();
}

function syncCardSummary(component) {
  updateCardSummary(component);
  const script = scriptById(component.scriptId);
  const row = hierarchy?.querySelector('.hierarchy-row[data-id="' + component.id + '"]');
  if (row && script) {
    row.setAttribute('aria-label', script.name + ', ' + (component.enabled ? 'on' : 'off') + ', ' + componentSummary(component));
  }
  updateSceneDescription();
}

function setInspectorTab(next) {
  if (inspectorTab === next) return;
  inspectorTab = next;
  renderInspector();
  inspector?.querySelector('.sb-tab[data-tab="' + next + '"]')?.focus({preventScroll: true});
}

function propertiesPanel(component, script) {
  const panel = element('div', 'sb-tab-panel');
  panel.id = 'sb-panel-inspector';
  panel.setAttribute('role', 'tabpanel');
  panel.setAttribute('aria-labelledby', 'sb-tab-inspector');
  const section = element('div', 'sb-section-head');
  section.append(element('span', undefined, 'PROPERTIES'), element('span', undefined, script.fields.length + ' EXPOSED'));
  const fields = createFields(script.fields, component.values, (key, value) => {
    updateField(board, component.id, key, value);
    syncCardSummary(component);
    save();
    renderer.render();
  }, {read: key => component.values[key]});

  const actions = element('div', 'sb-inspector-actions');
  const layer = element('div', 'sb-layer-actions');
  layer.append(
    button('↑', 'sb-icon-button', () => {
      if (layerComponent(board, component.id, 1)) { save(); renderAll(); renderer.render(); }
    }),
    button('↓', 'sb-icon-button', () => {
      if (layerComponent(board, component.id, -1)) { save(); renderAll(); renderer.render(); }
    })
  );
  layer.firstChild.title = 'Bring forward';
  layer.lastChild.title = 'Send backward';
  layer.firstChild.setAttribute('aria-label', 'Bring ' + script.name + ' forward');
  layer.lastChild.setAttribute('aria-label', 'Send ' + script.name + ' backward');
  const duplicate = button('Duplicate', 'sb-outline-button', duplicateSelected);
  const remove = button('Remove', 'sb-outline-button sb-danger', removeSelected);
  actions.append(layer, duplicate, remove);

  const note = element('p', 'sb-inspector-note', 'Changes apply to the running scene immediately. Layout and values save in this browser.');
  panel.append(section, fields.element, actions, note);
  return panel;
}

function codePanel(component, script) {
  const view = buildScriptView(component, script);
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
      announce('Script source copied to the clipboard.');
    } else {
      announce('Clipboard access is unavailable in this browser.');
    }
  });
  copy.title = 'Copy the generated script source';
  copy.setAttribute('aria-label', 'Copy generated ' + script.name + ' source');
  toolbarRight.append(copy);
  toolbar.append(filename, toolbarRight);

  const pre = element('pre', 'sb-code');
  pre.tabIndex = 0;
  pre.setAttribute('aria-label', 'Generated script source for ' + script.name);
  view.lines.forEach((line, index) => {
    const row = element('span', 'code-line');
    row.dataset.kind = line.kind;
    row.append(element('span', 'code-line-no', String(index + 1).padStart(2, '0')));
    const content = element('span', 'code-content');
    if (line.kind === 'comment') {
      content.append(element('span', 'tok-comment', line.text));
    } else if (line.kind === 'signature') {
      content.append(element('span', 'tok-keyword', 'script'), document.createTextNode(' '), element('span', 'tok-name', line.script), document.createTextNode(' '), element('span', 'tok-punct', '{'));
    } else if (line.kind === 'close') {
      content.append(element('span', 'tok-punct', '}'));
    } else {
      content.append(
        document.createTextNode('  '),
        element('span', 'tok-key', line.key),
        element('span', 'tok-punct', ': '),
        element('span', 'tok-value', line.literal),
        element('span', 'tok-punct', ','),
        document.createTextNode('  '),
        element('span', 'tok-effect', '// ' + line.effect)
      );
    }
    row.append(content);
    pre.append(row);
  });

  const bindings = element('div', 'code-bindings');
  const bindingsHead = element('div', 'code-bindings-head');
  bindingsHead.append(element('span', undefined, 'SCENE BINDINGS'), element('span', undefined, view.bindings.length + ' LINKS'));
  bindings.append(bindingsHead);
  for (const binding of view.bindings) {
    const row = element('div', 'code-binding-row');
    const key = element('span', 'code-binding-key', binding.key);
    key.title = binding.label + ': ' + binding.display;
    row.append(key, element('span', 'code-binding-arrow', '→'), element('span', 'code-binding-effect', binding.effect));
    bindings.append(row);
  }
  panel.append(toolbar, pre, bindings, element('p', 'code-note', 'Generated from the attached behaviour. Read-only — switch to Inspector to turn values.'));
  return panel;
}

function renderInspector() {
  if (!inspector) return;
  inspector.replaceChildren();
  const component = findComponent(board, selectedId);
  if (!component) {
    const empty = element('div', 'sb-inspector-empty');
    const glyph = element('span', 'sb-inspector-glyph', '◇');
    const title = element('h2', undefined, 'Nothing selected');
    const copy = element('p', undefined, 'Select a script on the board to open its values. Every field writes into the live scene as you turn it.');
    const hint = element('div', 'sb-key-hint');
    hint.append(element('kbd', undefined, 'Select'), element('span', undefined, 'a script to inspect it'));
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
  heading.append(element('p', 'sb-inspector-kicker', 'LIVE SCRIPT'), element('h2', undefined, script.name), element('p', 'sb-inspector-blurb', script.blurb));
  head.append(glyph, heading);

  const stateRow = element('div', 'sb-inspector-state');
  const enabledLabel = element('label', 'sb-toggle sb-toggle-inline');
  const enabled = document.createElement('input');
  enabled.type = 'checkbox';
  enabled.checked = component.enabled;
  enabled.setAttribute('aria-label', 'Enable ' + script.name + ' script');
  const track = element('span', 'sb-toggle-track');
  const text = element('span', 'sb-toggle-text', component.enabled ? 'Enabled' : 'Disabled');
  enabledLabel.append(enabled, track, text);
  enabled.addEventListener('change', () => {
    setComponentEnabled(board, component.id, enabled.checked);
    text.textContent = enabled.checked ? 'Enabled' : 'Disabled';
    updateCardSummary(component);
    renderHierarchy();
    save();
    updateSceneDescription();
    renderer.render();
    announce(script.name + (enabled.checked ? ' enabled.' : ' hidden from the scene.'));
  });
  const solo = button(component.id === soloId ? '◉ Soloed' : '◉ Solo', 'sb-mini-button' + (component.id === soloId ? ' is-active' : ''), () => {
    soloId = soloId === component.id ? null : component.id;
    const active = component.id === soloId;
    solo.textContent = active ? '◉ Soloed' : '◉ Solo';
    solo.classList.toggle('is-active', active);
    solo.setAttribute('aria-pressed', String(active));
    updateSoloMarks();
    updateSceneDescription();
    renderer.render();
  });
  solo.title = 'Show only this script in the scene';
  solo.setAttribute('aria-pressed', String(component.id === soloId));
  stateRow.append(enabledLabel, solo);
  head.append(stateRow);

  inspector.append(head, inspectorTab === 'code' ? codePanel(component, script) : propertiesPanel(component, script));
}

function renderBoardSelection() {
  for (const node of boardElement.querySelectorAll('.sb-card')) {
    const active = node.dataset.id === selectedId;
    node.classList.toggle('is-selected', active);
    node.setAttribute('aria-current', active ? 'true' : 'false');
  }
}

function renderShelf() {
  if (!shelf) return;
  shelf.replaceChildren();
  for (const script of SCRIPT_LIBRARY) {
    const item = element('button', 'shelf-card');
    item.type = 'button';
    item.draggable = true;
    item.dataset.scriptId = script.id;
    item.style.setProperty('--script-accent', script.accent);
    item.setAttribute('aria-label', 'Add ' + script.name + ' script to the board');
    item.title = 'Drag onto the board or click to add ' + script.name;
    const glyph = element('span', 'shelf-glyph', script.glyph);
    const body = element('span', 'shelf-copy');
    body.append(element('strong', undefined, script.name), element('small', undefined, script.blurb));
    const meta = element('span', 'shelf-meta', script.group + ' · ' + script.fields.length + ' values');
    item.append(glyph, body, meta);
    item.addEventListener('click', () => {
      if (suppressShelfClick) return;
      addScript(script.id);
    });
    item.addEventListener('dragstart', event => {
      suppressShelfClick = true;
      event.dataTransfer?.setData('application/x-codefield-script', script.id);
      event.dataTransfer?.setData('text/plain', script.id);
      item.classList.add('is-dragging');
      if (event.dataTransfer) event.dataTransfer.effectAllowed = 'copy';
    });
    item.addEventListener('dragend', () => {
      item.classList.remove('is-dragging');
      setTimeout(() => { suppressShelfClick = false; }, 0);
    });
    shelf.append(item);
  }
}

function renderAll() {
  renderBoard();
  renderHierarchy();
  renderBoardSelection();
  renderInspector();
  updateSceneDescription();
}

function tidyBoard() {
  if (!board.components.length) {
    announce('Nothing to tidy yet. Add a script from the library first.');
    return;
  }
  tidyLayout(board);
  save();
  renderAll();
  renderer.render();
  announce('Layout tidied into the three-column grid.');
}

function formatSceneClock(seconds) {
  const value = Math.max(0, Number(seconds) || 0);
  const minutes = Math.floor(value / 60);
  const rest = (value % 60).toFixed(1).padStart(4, '0');
  return String(minutes).padStart(2, '0') + ':' + rest;
}

function updateSceneTime() {
  if (sceneTime) sceneTime.textContent = formatSceneClock(renderer.getTime());
}

let sceneClockTimer = 0;
function stopSceneClock() {
  if (!sceneClockTimer) return;
  clearInterval(sceneClockTimer);
  sceneClockTimer = 0;
}
function startSceneClock() {
  stopSceneClock();
  updateSceneTime();
  if (paused || document.hidden) return;
  sceneClockTimer = setInterval(updateSceneTime, 100);
}

function resetBoard() {
  if (!confirm('Restore the sample Script Board? Your current components and values will be replaced.')) return;
  board = createSampleBoard();
  selectedId = board.components[0]?.id || null;
  soloId = null;
  save();
  renderAll();
  renderer.reset();
  renderer.render();
  announce('Sample board restored.');
}

function showEmptyBoard() {
  if (!confirm('Remove every script from this board?')) return;
  board = {version: SCRIPT_BOARD_VERSION, components: []};
  selectedId = null;
  soloId = null;
  save();
  renderAll();
  renderer.render();
  announce('Board cleared. Add a script from the library to begin.');
}

playToggle?.addEventListener('click', togglePlay);
$('#reset-time')?.addEventListener('click', () => {
  renderer.reset();
  updateSceneTime();
  announce('Scene clock reset.');
});
$('#reset-board')?.addEventListener('click', resetBoard);
$('#clear-board')?.addEventListener('click', showEmptyBoard);
$('#tidy-board')?.addEventListener('click', tidyBoard);
$('#board-sample')?.addEventListener('click', () => {
  if (board.components.length) {
    addScript('pulse');
  } else {
    board = createSampleBoard();
    selectedId = board.components[0]?.id || null;
    soloId = null;
    save();
    renderAll();
    renderer.reset();
    renderer.render();
    announce('Sample board restored.');
  }
});

boardElement?.addEventListener('dragover', event => {
  if (!event.dataTransfer) return;
  event.preventDefault();
  event.dataTransfer.dropEffect = 'copy';
  boardElement.classList.add('is-drop-target');
});
boardElement?.addEventListener('dragleave', event => {
  if (!boardElement.contains(event.relatedTarget)) boardElement.classList.remove('is-drop-target');
});
boardElement?.addEventListener('drop', event => {
  event.preventDefault();
  boardElement.classList.remove('is-drop-target');
  const scriptId = event.dataTransfer?.getData('application/x-codefield-script') || event.dataTransfer?.getData('text/plain');
  if (scriptById(scriptId)) addScript(scriptId, pointForDrop(event));
});

boardElement?.addEventListener('pointerdown', event => {
  if (event.target === boardElement || event.target === boardEmpty) {
    selectedId = null;
    soloId = null;
    renderBoardSelection();
    renderInspector();
    updateSceneDescription();
    renderer.render();
  }
});

const boardResize = typeof ResizeObserver === 'function' ? new ResizeObserver(() => {
  positionCards();
  schedulePositionCards();
}) : null;
if (boardResize && boardElement) boardResize.observe(boardElement);
const chromeResize = typeof ResizeObserver === 'function' ? new ResizeObserver(updateChromeOffset) : null;
if (chromeResize && boardTop) chromeResize.observe(boardTop);
const reposition = () => {
  positionCards();
  schedulePositionCards();
};
for (const query of [
  window.matchMedia?.('(max-width: 900px)'),
  window.matchMedia?.('(min-width: 1101px) and (min-height: 740px)')
]) {
  query?.addEventListener?.('change', reposition);
}
window.addEventListener('resize', () => {
  updateChromeOffset();
  reposition();
});
window.addEventListener('pageshow', () => { reposition(); startSceneClock(); });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stopSceneClock();
  else { reposition(); startSceneClock(); }
});
window.addEventListener('pagehide', event => {
  stopSceneClock();
  if (event.persisted) return;
  boardResize?.disconnect();
  chromeResize?.disconnect();
  cancelAnimationFrame(positionFrame);
  clearTimeout(positionTimer);
});
updateChromeOffset();

renderShelf();
if (shelfCount) shelfCount.textContent = String(SCRIPT_LIBRARY.length);
renderAll();
inspectorDrawer = mountPanelDrawer({
  panel: inspector,
  trigger: '#inspector-toggle',
  title: 'Script inspector',
  eyebrow: 'COMPONENT · PROPERTIES',
  side: 'right',
  initialFocus: '.sb-tab'
});
updateLiveLabel();
startSceneClock();
renderer.resize();
requestAnimationFrame(() => {
  schedulePositionCards();
  renderer.resize();
});
save();
