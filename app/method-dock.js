// The method dock lives directly beneath the compact run atlas. Methods is the
// default, lightweight explorer; Inspector is the deeper result view. Keeping
// both here means the writing column can stay wide and the old full-width
// inspector no longer interrupts the page.

import {methodRecordSummary, normalizeMethodRecord} from './method-record.js';
import {READING_MODES, readingView} from './method-reading.js';

export function methodDockStatus({ online = true, error = '', count = null, record = undefined } = {}) {
  const failure = String(error || '').trim();
  let state;
  if (failure) {
    state = {
      kind: 'error',
      label: 'Methods unavailable',
      message: failure,
      hint: 'Built-in methods still work. Try again when the connection returns.'
    };
  } else if (!online) {
    state = {
      kind: 'offline',
      label: 'Offline',
      message: 'Built-in methods only',
      hint: 'Runtime methods need a connection. The local catalogue still works.'
    };
  } else if (count === 0) {
    state = {
      kind: 'empty',
      label: 'No methods',
      message: 'No methods for this value',
      hint: 'Move the caret to a variable, string, array, or supported chain.'
    };
  } else {
    state = {kind: 'ready', label: '', message: '', hint: ''};
  }
  if (record === undefined) return state;
  const normalized = normalizeMethodRecord(record);
  return {...state, record: normalized, recordSummary: methodRecordSummary(normalized)};
}

export function renderMethodRecord(record, doc = globalThis.document) {
  if (!doc || typeof doc.createElement !== 'function') return null;
  const validation = record && typeof record === 'object' ? record.validation : null;
  const normalized = normalizeMethodRecord(record);
  const section = doc.createElement('section');
  section.className = 'method-record';
  section.setAttribute('aria-label', 'Method record');
  const heading = doc.createElement('h3');
  heading.className = 'method-record-title';
  heading.textContent = 'Method record';
  const list = doc.createElement('dl');
  list.className = 'method-record-fields';
  for (const item of methodRecordSummary(normalized)) {
    const term = doc.createElement('dt');
    term.textContent = item.label;
    const detail = doc.createElement('dd');
    detail.dataset.field = item.field;
    detail.textContent = item.value;
    list.append(term, detail);
  }
  section.append(heading, list);
  if (validation?.validated && validation.primaryUrl) {
    const note = doc.createElement('p');
    note.className = 'method-record-validation';
    note.dataset.primaryUrl = String(validation.primaryUrl);
    note.dataset.referenceVersion = String(validation.referenceVersion || '');
    note.dataset.checkedAt = String(validation.checkedAt || '');
    note.dataset.exampleRuntime = String(validation.exampleRuntime || '');
    note.textContent = `Primary reference · ${validation.referenceVersion} · checked ${validation.checkedAt} · example ${validation.exampleRuntime}`;
    section.append(note);
  }
  const topic = record && typeof record === 'object' && record.topic ? record.topic : null;
  const controls = doc.createElement('div');
  controls.className = 'method-reading-modes';
  controls.setAttribute('role', 'group');
  controls.setAttribute('aria-label', 'Method reading mode');
  const view = doc.createElement('p');
  view.className = 'method-reading-view';
  const sourceLink = doc.createElement('a');
  sourceLink.className = 'method-reading-source';
  sourceLink.target = '_blank';
  sourceLink.rel = 'noopener noreferrer';
  sourceLink.hidden = true;
  const buttons = [];
  function applyReading(mode) {
    const reading = readingView({method: record, mode, topic});
    view.textContent = reading.text;
    view.dataset.mode = reading.mode;
    view.dataset.retainedTopic = String(reading.retainedTopic);
    view.dataset.external = String(reading.reference.external);
    const link = reading.externalLinks[0];
    if (link) {
      sourceLink.href = link.url;
      sourceLink.textContent = `External source ↗ ${link.label}`;
      sourceLink.dataset.external = 'true';
      sourceLink.hidden = false;
    } else {
      sourceLink.removeAttribute('href');
      sourceLink.textContent = '';
      sourceLink.dataset.external = 'false';
      sourceLink.hidden = true;
    }
    for (const [id, button] of buttons) button.setAttribute('aria-pressed', String(id === reading.mode));
  }
  for (const id of READING_MODES) {
    const button = doc.createElement('button');
    button.type = 'button';
    button.className = 'method-reading-mode';
    button.dataset.mode = id;
    button.textContent = id[0].toUpperCase() + id.slice(1);
    button.onclick = event => { event?.stopPropagation?.(); applyReading(id); };
    buttons.push([id, button]);
    controls.append(button);
  }
  applyReading('summary');
  section.append(controls, view, sourceLink);
  return section;
}

export function mountMethodDock({ host, methods, inspector, record = undefined }) {
  if (!host || !methods || !inspector) return null;

  const dock = document.createElement('section');
  dock.className = 'method-dock ws-pane-body';
  dock.setAttribute('aria-label', 'Methods and result inspector');

  const bar = document.createElement('div');
  bar.className = 'method-dock-bar';
  const tabs = document.createElement('nav');
  tabs.className = 'method-dock-tabs';
  tabs.setAttribute('role', 'tablist');
  tabs.setAttribute('aria-label', 'Method explorer view');

  const tabButtons = {};
  for (const [id, label] of [['methods', 'Methods'], ['inspect', 'Inspector'], ['explore', 'Explore']]) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'method-dock-tab';
    button.dataset.pane = id;
    button.id = `method-tab-${id}`;
    button.setAttribute('aria-controls', `method-pane-${id}`);
    button.setAttribute('role', 'tab');
    button.setAttribute('aria-selected', String(id === 'methods'));
    button.textContent = label;
    tabs.append(button);
    tabButtons[id] = button;
  }
  const status = document.createElement('p');
  status.className = 'method-dock-status';
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');
  status.hidden = true;
  bar.append(tabs, status);
  dock.append(bar);

  const body = document.createElement('div');
  body.className = 'method-dock-body';

  const methodsPane = document.createElement('div');
  methodsPane.className = 'method-dock-pane';
  methodsPane.dataset.pane = 'methods';
  methodsPane.id = 'method-pane-methods';
  methodsPane.setAttribute('role', 'tabpanel');
  methodsPane.setAttribute('aria-labelledby', 'method-tab-methods');
  let recordNode = null;
  function syncRecord(next) {
    if (recordNode) recordNode.remove();
    recordNode = next === undefined || next === null ? null : renderMethodRecord(next, document);
    if (recordNode) methodsPane.append(recordNode);
  }
  syncRecord(record);
  methodsPane.append(methods);

  const inspectPane = document.createElement('div');
  inspectPane.className = 'method-dock-pane';
  inspectPane.dataset.pane = 'inspect';
  inspectPane.id = 'method-pane-inspect';
  inspectPane.setAttribute('role', 'tabpanel');
  inspectPane.setAttribute('aria-labelledby', 'method-tab-inspect');
  inspectPane.hidden = true;
  const empty = document.createElement('p');
  empty.className = 'method-dock-empty';
  empty.textContent = 'Run your code, then open a result to inspect its methods.';
  inspectPane.append(empty, inspector);
  const explore=document.createElement('div');
  explore.id='method-pane-explore';explore.className='method-dock-pane';
  explore.setAttribute('role','tabpanel');explore.setAttribute('aria-labelledby','method-tab-explore');
  body.append(methodsPane, inspectPane, explore);
  dock.append(body);
  host.append(dock);

  let selected = 'methods';
  let statusError = '';
  let statusCount = null;

  function syncStatus() {
    const next = methodDockStatus({
      online: globalThis.navigator?.onLine !== false,
      error: statusError,
      count: statusCount
    });
    status.dataset.kind = next.kind;
    status.hidden = next.kind === 'ready';
    status.replaceChildren();
    if (next.kind !== 'ready') {
      const label = document.createElement('strong');
      label.textContent = next.label;
      const detail = document.createElement('span');
      detail.textContent = `${next.message} ${next.hint}`.trim();
      status.append(label, detail);
    }
  }

  function syncCount() {
    const message = methods.querySelector('#selected-message')?.textContent || '';
    const rows = methods.querySelectorAll('.selected-method').length;
    if (rows > 0) statusCount = rows;
    else if (/No methods found|No type can be determined/i.test(message)) statusCount = 0;
    else statusCount = null;
    syncStatus();
  }

  function onStatusError(event) {
    statusError = String(event.detail?.message || 'The method list could not load.');
    syncStatus();
  }

  function clearStatusError() {
    statusError = '';
    syncStatus();
  }

  const methodsObserver = new MutationObserver(syncCount);
  methodsObserver.observe(methods, {subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['hidden']});
  host.addEventListener('method-dock:error', onStatusError);
  host.addEventListener('method-dock:clear-error', clearStatusError);
  addEventListener('online', syncStatus);
  addEventListener('offline', syncStatus);
  syncCount();

  function syncInspector() {
    const hasResult = !inspector.hidden;
    empty.hidden = hasResult;
    tabButtons.inspect.classList.toggle('has-result', hasResult);
    tabButtons.inspect.title = hasResult ? 'Inspect the latest result' : 'No result inspected yet';
  }

  function show(name = 'methods', {scroll = false} = {}) {
    selected = Object.hasOwn(tabButtons,name) ? name : 'methods';
    explore.hidden=selected!=='explore';
    if(!explore.hidden)import('./explore-reader.js').then(m=>m.drawExplorer(explore)).catch(()=>{explore.textContent='Reader unavailable. Reopen Explore to retry.'});
    for (const [id, button] of Object.entries(tabButtons)) {
      const active = id === selected;
      button.setAttribute('aria-selected', String(active));
      button.tabIndex = active ? 0 : -1;
    }
    methodsPane.hidden = selected !== 'methods';
    inspectPane.hidden = selected !== 'inspect';
    if (selected === 'inspect') inspectPane.scrollTop = 0;
    if (scroll) dock.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    return dock;
  }

  for (const button of tabs.querySelectorAll('button')) {
    button.addEventListener('click', () => show(button.dataset.pane));
    button.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      const ids=Object.keys(tabButtons);
      show(ids[(ids.indexOf(selected)+(event.key==='ArrowRight'?1:-1)+ids.length)%ids.length]);
      tabButtons[selected].focus();
    });
  }

  const observer = new MutationObserver(syncInspector);
  observer.observe(inspector, { attributes: true, attributeFilter: ['hidden'] });
  syncInspector();
  show('methods');

  return {
    element: dock,
    methods,
    inspector,
    show,
    syncInspector,
    status,
    setError(message) {
      statusError = String(message || 'The method list could not load.');
      syncStatus();
    },
    clearError() {
      statusError = '';
      syncStatus();
    },
    setMethodCount(count) {
      statusCount = Number.isFinite(count) ? Math.max(0, count) : null;
      syncStatus();
    },
    setRecord(next) {
      syncRecord(next);
    },
    focus() {
      tabButtons[selected].focus({ preventScroll: true });
    },
    destroy() {
      observer.disconnect();
      methodsObserver.disconnect();
      host.removeEventListener('method-dock:error', onStatusError);
      host.removeEventListener('method-dock:clear-error', clearStatusError);
      removeEventListener('online', syncStatus);
      removeEventListener('offline', syncStatus);
      dock.remove();
    }
  };
}
