import { copyText } from './clipboard.js';
import { CODE_LANGUAGES } from './code-languages.js';
import { writeBookHandoff } from './book-handoff.js';
import { withRunContract } from './run-result.js';
import { documentationUrl } from './documentation.js';
import { sharedCompletion } from './shared-completion.js';
import {
  analyzeCode,
  labSections,
  manualSectionsFor,
  outputMatches,
  printedOutputForCheck,
  surroundingProse,
  traceAllowsCheck,
  traceSummary
} from './book-code-lab-model.js';

const $ = (selector, root = document) => root.querySelector(selector);
const TRACE_LANGUAGES = new Set(['ruby', 'javascript', 'python', 'rust', 'c', 'cpp', 'go', 'csharp', 'java', 'crystal']);

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function button(label, className, action) {
  const node = el('button', className, label);
  node.type = 'button';
  node.addEventListener('click', action);
  return node;
}

function codeBlock(text, className = '') {
  const node = el('pre', className, text);
  return node;
}

function languageName(language) {
  return CODE_LANGUAGES[language] || language || 'Text';
}

function codeFor(section) {
  return section.type === 'code' ? section.code || '' : section.starter || '';
}

function outputText(result) {
  if (!result) return '';
  const parts = [];
  if (result.output) parts.push(result.output);
  if (result.value !== undefined && result.value !== null && result.value !== '') parts.push(`⇒ ${String(result.value)}`);
  if (result.error) parts.push(result.error);
  else if (result.stderr && !result.output) parts.push(result.stderr);
  return parts.join('\n').trim();
}

function errorLine(text) {
  const match = String(text || '').match(/\b(?:line|Ln|line:)\s*(\d+)\b/i);
  return match ? Number(match[1]) : 0;
}

function excerpt(text, max = 360) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  return clean.length > max ? clean.slice(0, Math.max(0, max - 1)) + '…' : clean;
}

function sectionLabel(section) {
  if (section.type === 'checkpoint') return section.prompt ? `Exercise · ${excerpt(section.prompt, 72)}` : 'Exercise';
  return section.caption || 'Code listing';
}

export function createBookCodeLab(root, callbacks = {}) {
  const onSave = callbacks.onSave || (async () => true);
  const onCheckpoint = callbacks.onCheckpoint || (() => null);
  const onClose = callbacks.onClose || (() => {});
  const onNavigate = callbacks.onNavigate || (() => {});
  if (!root) throw new Error('Book Code Lab host was not found.');

  const q = selector => $(selector, root);
  const editorHost = q('#book-code-lab-editor');
  const sceneHost = q('#book-code-lab-scene');
  const output = q('#book-code-lab-output');
  const check = q('#book-code-lab-check');
  const saveButton = q('#book-code-lab-save');
  const runButton = q('#book-code-lab-run');
  const traceButton = q('#book-code-lab-trace');
  const saveState = q('#book-code-lab-save-state');
  const status = q('#book-code-lab-run-status');
  const mapHost = q('#book-code-lab-map');
  const guideHost = q('#book-code-lab-guide');

  const state = {
    open: false,
    book: null,
    chapter: null,
    section: null,
    progress: null,
    initial: '',
    dirty: false,
    saving: false,
    busy: false,
    editor: null,
    editorLanguage: '',
    tools: null,
    scene: null,
    scenePromise: null,
    sceneGeneration: 0,
    trace: null,
    tab: 'trace',
    controller: null,
    mapTimer: 0,
    guideTimer: 0,
    guideManual: null
  };

  function progressCheckpoints() {
    return new Set(state.progress?.completedCheckpoints || []);
  }

  function setSaveState() {
    if (!saveState) return;
    saveState.classList.toggle('is-dirty', state.dirty && !state.saving);
    saveState.classList.toggle('is-saving', state.saving);
    saveState.textContent = state.saving ? 'Saving…' : state.dirty ? 'Unsaved changes' : 'Saved to book';
    if (saveButton) saveButton.disabled = !state.dirty || state.saving || state.busy;
  }

  function updatePosition() {
    const node = q('#book-code-lab-position');
    if (!node || !state.editor) return;
    const value = state.editor.getValue();
    const caret = state.editor.getCaret();
    const before = value.slice(0, caret);
    const line = before.split('\n').length;
    const column = caret - before.lastIndexOf('\n');
    node.textContent = `Ln ${line} · Col ${column} · ${value.length} chars`;
  }

  function renderHeader() {
    const section = state.section;
    const chapter = state.chapter;
    if (!section || !chapter) return;
    q('#book-code-lab-kicker').textContent = `${state.book?.title || 'Book'} · ${section.type === 'checkpoint' ? 'EXERCISE' : 'CODE LAB'}`;
    q('#book-code-lab-heading').textContent = sectionLabel(section);
    const page = section.source?.page ? ` · p. ${section.source.page}` : '';
    q('#book-code-lab-subtitle').textContent = `${chapter.title}${page} · ${languageName(section.language || state.book?.language)}`;
    q('#book-code-lab-language').textContent = languageName(section.language || state.book?.language);
    q('#book-code-lab-type').textContent = section.type === 'checkpoint' ? 'Exercise' : section.runnable ? 'Runnable listing' : 'Transcript';
    q('#book-code-lab-foot-note').textContent = 'The same editor core as the playground, with the book still in view.';
  }

  function renderContext() {
    const section = state.section;
    const chapter = state.chapter;
    if (!section || !chapter) return;
    q('#book-code-lab-chapter-title').textContent = chapter.title;
    const number = chapter.number ? `Chapter ${chapter.number}` : 'Front matter';
    q('#book-code-lab-context-meta').textContent = [number, section.source?.page ? `page ${section.source.page}` : '', section.type === 'checkpoint' ? 'explicit exercise' : section.caption || 'code listing'].filter(Boolean).join(' · ');
    const body = q('#book-code-lab-context-body');
    body.replaceChildren();
    const context = surroundingProse(chapter, section.id, 2);
    if (section.type === 'checkpoint') {
      body.append(el('p', '', 'This checkpoint came from the book. Write your solution in the editor; the imported prompt and hints stay beside it.'));
    } else {
      body.append(el('p', '', section.runnable ? 'Run the imported listing, change it, and trace the run in the visualization panel. It is safe to explore: your edits stay local until you save.' : 'This listing was imported as a transcript. Edit it before running; the book still keeps the original page reference.'));
    }
    for (const [label, paragraphs] of [['BEFORE THIS LISTING', context.before], ['AFTER THIS LISTING', context.after]]) {
      const wrapper = el('div', label === 'BEFORE THIS LISTING' ? 'bcl-before' : 'bcl-after');
      wrapper.append(el('span', 'bcl-excerpt-label', label));
      for (const paragraph of paragraphs) wrapper.append(el('p', '', excerpt(paragraph)));
      if (paragraphs.length) {
        body.append(wrapper);
      }
    }
    if (!context.before.length && !context.after.length) {
      body.append(el('p', 'book-code-lab-note', 'Open the chapter to read the surrounding prose. The listing keeps its page provenance in the header.'));
    }

    const exercise = q('#book-code-lab-exercise');
    if (section.type === 'checkpoint') {
      exercise.hidden = false;
      q('#book-code-lab-prompt').textContent = section.prompt || 'Complete the exercise in the editor.';
      const hints = q('#book-code-lab-hints');
      hints.replaceChildren();
      for (const [index, hint] of (section.hints || []).entries()) {
        const details = document.createElement('details');
        const summary = document.createElement('summary');
        summary.textContent = `Hint ${index + 1}`;
        details.append(summary, el('p', '', hint));
        hints.append(details);
      }
      const expectedWrap = q('#book-code-lab-expected-wrap');
      expectedWrap.hidden = !section.expected;
      q('#book-code-lab-expected').textContent = section.expected || '';
    } else {
      exercise.hidden = true;
    }
  }

  function renderNearby() {
    const list = q('#book-code-lab-nearby');
    const entries = labSections(state.chapter);
    q('#book-code-lab-nearby-count').textContent = `${entries.length} lab${entries.length === 1 ? '' : 's'}`;
    list.replaceChildren();
    const done = progressCheckpoints();
    for (const entry of entries) {
      const item = button('', '');
      item.dataset.labSection = entry.id;
      item.dataset.type = entry.type;
      item.setAttribute('aria-current', String(entry.id === state.section?.id));
      item.classList.toggle('is-done', done.has(entry.id));
      const icon = el('i', '', done.has(entry.id) ? '✓' : entry.type === 'checkpoint' ? '!' : '{}');
      const copy = el('span');
      copy.append(document.createTextNode(entry.label));
      copy.append(el('small', '', [entry.page ? `p. ${entry.page}` : '', entry.type === 'checkpoint' ? 'exercise' : entry.language].filter(Boolean).join(' · ')));
      item.append(icon, copy);
      item.addEventListener('click', () => switchSection(entry.id));
      list.append(item);
    }
    if (!entries.length) list.append(el('p', 'book-code-lab-note', 'This chapter has no code or exercises.'));
  }

  function renderMethod(item) {
    const card = q('#book-code-lab-method');
    if (!card) return;
    if (!item?.label) {
      card.hidden = true;
      return;
    }
    card.hidden = false;
    q('#book-code-lab-method-name').textContent = item.label;
    q('#book-code-lab-method-detail').textContent = item.detail || item.preview?.description || 'Method suggestion from the Codefield catalogue.';
    const docs = q('#book-code-lab-method-docs');
    docs.href = documentationUrl(state.editorLanguage, item.receiverType || '', item.label);
    docs.hidden = !state.editorLanguage;
  }

  function renderMetrics() {
    const language = state.editorLanguage;
    const map = analyzeCode(state.editor?.getValue() || '', language);
    q('#book-code-lab-map-stat').textContent = `${map.lines} lines · ${map.variables.length} bindings · ${map.functions.length} functions`;
    mapHost.replaceChildren();

    const metrics = el('div', 'bcl-map-metrics');
    for (const [value, label] of [
      [map.lines, 'LINES'],
      [map.variables.length, 'BINDINGS'],
      [map.functions.length, 'FUNCTIONS'],
      [map.methods.length, 'METHODS']
    ]) {
      const cell = el('div');
      cell.append(el('strong', '', String(value)), el('span', '', label));
      metrics.append(cell);
    }
    mapHost.append(metrics);

    const bindings = el('details', 'bcl-map-card');
    bindings.open = true;
    const bindingsSummary = el('summary', '', 'Bindings');
    bindingsSummary.append(el('span', '', 'inferred types'));
    bindings.append(bindingsSummary);
    const bindingList = el('div', 'bcl-map-list');
    for (const variable of map.variables.slice(0, 24)) {
      const item = button('', '');
      item.append(el('code', '', variable.name), document.createTextNode(` · ${variable.type}`));
      item.title = `Find ${variable.name} in the editor`;
      item.addEventListener('click', () => findInEditor(variable.name));
      bindingList.append(item);
    }
    if (!map.variables.length) bindingList.append(el('p', 'bcl-map-none', 'No named bindings detected yet.'));
    bindings.append(bindingList);
    mapHost.append(bindings);

    if (map.functions.length) {
      const functions = el('details', 'bcl-map-card');
      functions.open = true;
      const heading = el('summary', '', 'Functions');
      heading.append(el('span', '', 'jump to line'));
      functions.append(heading);
      const list = el('div', 'bcl-map-list');
      for (const fn of map.functions) {
        const item = button('', '');
        item.append(el('code', '', fn.name), document.createTextNode(` · L${fn.line}`));
        item.addEventListener('click', () => revealLine(fn.line));
        list.append(item);
      }
      functions.append(list);
      mapHost.append(functions);
    }

    if (map.flow.length) {
      const flow = el('details', 'bcl-map-card');
      flow.open = true;
      const heading = el('summary', '', 'Control flow');
      heading.append(el('span', '', 'source order'));
      flow.append(heading);
      const list = el('div', 'bcl-map-flow');
      for (const item of map.flow.slice(0, 18)) {
        const row = button('', '');
        row.append(el('span', '', `L${item.line}`), el('code', '', item.text));
        row.title = `Reveal line ${item.line}`;
        row.addEventListener('click', () => revealLine(item.line));
        list.append(row);
      }
      flow.append(list);
      mapHost.append(flow);
    }

    if (map.methods.length) {
      const methods = el('details', 'bcl-map-card');
      const heading = el('summary', '', 'Methods called');
      heading.append(el('span', '', 'select to find'));
      methods.append(heading);
      const list = el('div', 'bcl-map-list');
      for (const method of map.methods.slice(0, 20)) {
        const item = button('', '');
        item.append(el('code', '', `.${method}`));
        item.title = `Find .${method} in this listing`;
        item.addEventListener('click', () => findInEditor(`.${method}`));
        list.append(item);
      }
      methods.append(list);
      mapHost.append(methods);
    }

    if (map.concepts.length) {
      const concepts = el('div', 'bcl-map-card');
      concepts.append(el('strong', '', 'Concepts in this listing'));
      const list = el('div', 'bcl-map-list');
      for (const concept of map.concepts) list.append(el('span', 'bcl-concept', concept));
      concepts.append(list);
      mapHost.append(concepts);
    }

    if (state.trace) {
      const summary = traceSummary(state.trace.steps);
      if (summary) {
        const heat = el('details', 'bcl-map-card');
        heat.open = true;
        const heading = el('summary', '', 'Trace heat');
        heading.append(el('span', '', 'recorded visits'));
        heat.append(heading);
        const list = el('div', 'bcl-map-heat');
        const max = Math.max(1, ...summary.visits.map(([, count]) => count));
        for (const [line, count] of summary.visits.slice().sort((left, right) => right[1] - left[1]).slice(0, 10)) {
          const row = button('', '');
          const label = el('span', '', `L${line}`);
          const track = el('span', 'bcl-map-heat-track');
          const bar = el('i');
          bar.style.width = `${Math.round(100 * count / max)}%`;
          track.append(bar);
          row.append(label, track, el('em', '', String(count)));
          row.title = `Reveal line ${line} in the editor`;
          row.addEventListener('click', () => revealLine(line));
          list.append(row);
        }
        heat.append(list);
        mapHost.append(heat);
      }
    }
  }

  function scheduleMap() {
    clearTimeout(state.mapTimer);
    state.mapTimer = setTimeout(() => {
      if (state.open && state.tab === 'explore') renderMetrics();
    }, 180);
  }

  function scheduleGuide() {
    clearTimeout(state.guideTimer);
    state.guideTimer = setTimeout(() => {
      if (state.open && state.tab === 'guide') renderGuide().catch(() => {});
    }, 180);
  }

  async function renderGuide() {
    if (!state.editor) return;
    const language = state.editorLanguage;
    const sectionId = state.section?.id;
    const link = q('#book-code-lab-guide-link');
    link.href = `./language-reference.html?language=${encodeURIComponent(language || 'javascript')}`;
    guideHost.replaceChildren();
    q('#book-code-lab-guide-stat').textContent = 'Matched to this listing';
    let manual = state.guideManual;
    if (!manual) {
      try {
        const module = await import('./language-manuals.js');
        manual = module.LANGUAGE_MANUALS[language] || null;
        state.guideManual = manual;
      } catch {
        manual = null;
      }
    }
    if (!state.open || state.tab !== 'guide' || state.section?.id !== sectionId || state.editorLanguage !== language) return;
    if (!manual) {
      guideHost.append(el('p', 'bcl-guide-intro', 'The field guide is available for runnable languages. Choose a language from the listing review, or open the full reference below.'));
      return;
    }
    guideHost.append(el('p', 'bcl-guide-intro', manual.intro || 'A field guide selected for the code in this listing.'));
    const sections = manualSectionsFor(manual, state.editor.getValue());
    sections.forEach((section, index) => {
      const details = document.createElement('details');
      details.className = 'bcl-guide-section';
      details.open = index === 0;
      const summary = document.createElement('summary');
      summary.append(document.createTextNode(section.title));
      summary.append(el('small', '', index === 0 ? 'START HERE' : 'MATCHED'));
      details.append(summary);
      const body = el('div', 'bcl-guide-body');
      if (section.lead) body.append(el('p', '', section.lead));
      if (section.points?.length) {
        const list = document.createElement('ul');
        for (const point of section.points.slice(0, 4)) list.append(el('li', '', point));
        body.append(list);
      }
      if (section.code) body.append(codeBlock(section.code));
      details.append(body);
      guideHost.append(details);
    });
    if (!sections.length) guideHost.append(el('p', 'bcl-guide-intro', 'This listing has no matching field-guide section yet. Open the full reference for the complete index.'));
    const more = (manual.sections || []).filter(section => !sections.includes(section));
    if (more.length) {
      const details = document.createElement('details');
      details.className = 'bcl-guide-section';
      const summary = document.createElement('summary');
      summary.append(document.createTextNode('More in this field guide'));
      summary.append(el('small', '', `${more.length} SECTIONS`));
      details.append(summary);
      const body = el('div', 'bcl-guide-body');
      const list = document.createElement('ul');
      for (const section of more) list.append(el('li', '', `${section.title} — ${section.lead || 'Open the full reference for this section.'}`));
      body.append(list);
      details.append(body);
      guideHost.append(details);
    }
  }

  function activateTab(name) {
    state.tab = name;
    for (const tab of root.querySelectorAll('[data-lab-tab]')) {
      const selected = tab.dataset.labTab === name;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
    }
    for (const panel of root.querySelectorAll('[data-lab-panel]')) {
      panel.hidden = panel.dataset.labPanel !== name;
    }
    if (name === 'explore') renderMetrics();
    if (name === 'guide') renderGuide();
    if (name === 'trace') ensureScene().catch(() => {});
  }

  function revealLine(line) {
    if (!state.editor) return;
    state.editor.clearErrorLine?.();
    state.editor.revealLine(line, 1, { markError: false });
  }

  function findInEditor(text) {
    if (!state.editor) return;
    state.editor.find(text);
  }

  async function ensureScene() {
    if (state.scene || !sceneHost) return state.scene;
    if (state.scenePromise) return state.scenePromise;
    const generation = state.sceneGeneration;
    const pending = import('./execution-scene.js').then(({ mountExecutionScene }) => {
      if (!state.open || !sceneHost || generation !== state.sceneGeneration) return null;
      state.scene = mountExecutionScene(sceneHost, {
        title: 'The shape of this listing',
        subtitle: 'Every recorded line writes into the picture.',
        traceLabel: 'Trace this code',
        onTrace: () => traceCurrent(),
        onSelect: (index, step) => {
          if (!state.editor || !step) return;
          state.editor.showTraceLine?.(step.line, { scroll: true });
          const node = q('#book-code-lab-trace-stat');
          if (node) node.textContent = `Step ${index + 1} · line ${step.line || '—'} · ${step.event || 'step'}`;
        }
      });
      if (state.trace) state.scene.setTrace(state.trace);
      return state.scene;
    }).catch(error => {
      if (sceneHost && generation === state.sceneGeneration) sceneHost.replaceChildren(el('p', 'book-code-lab-note', `The execution scene could not open: ${error?.message || error}`));
      return null;
    });
    state.scenePromise = pending;
    pending.finally(() => {
      if (state.scenePromise === pending) state.scenePromise = null;
    });
    return pending;
  }

  function renderTraceSummary() {
    const host = q('#book-code-lab-trace-summary');
    const summary = traceSummary(state.trace?.steps);
    const stat = q('#book-code-lab-trace-stat');
    if (!summary) {
      host.replaceChildren(el('div', 'bcl-trace-empty', 'Run Trace & visualize to record the path through this code.'));
      if (stat) stat.textContent = 'No trace yet';
      return;
    }
    host.replaceChildren();
    for (const [value, label] of [
      [summary.steps, 'STEPS'],
      [summary.values, 'VALUES'],
      [summary.iterations, 'ITERATIONS'],
      [summary.conditions, 'CONDITIONS'],
      [summary.changes, 'CHANGES'],
      [summary.hottestLine ? `L${summary.hottestLine}` : '—', 'HOT LINE']
    ]) {
      const cell = el('div');
      cell.append(el('strong', '', String(value)), el('span', '', label));
      host.append(cell);
    }
    if (stat) stat.textContent = `${summary.steps} steps · ${summary.values} values · ${summary.hottestVisits ? `${summary.hottestVisits} visits on line ${summary.hottestLine}` : 'no repeated line'}`;
  }

  function renderCheck(message = '') {
    if (!check) return;
    if (state.section?.type !== 'checkpoint') {
      check.hidden = true;
      return;
    }
    check.hidden = false;
    check.replaceChildren();
    check.className = 'book-code-lab-check';
    const done = progressCheckpoints().has(state.section.id);
    if (done) check.classList.add('is-pass');
    const title = el('strong', '', done ? 'Checkpoint complete' : message && message.startsWith('Output matches') ? 'Output matches' : message && message.startsWith('Output does not') ? 'Output does not match yet' : 'Ready when you are');
    check.append(title);
    if (message) check.append(el('p', '', message));
    if (done) {
      check.append(el('p', '', 'You can keep exploring; Saved progress lives on this device.'));
      const undo = button('Mark not complete', 'book-quiet-button');
      undo.addEventListener('click', () => markCheckpoint(false));
      check.append(undo);
    } else {
      const expected = state.section.expected;
      if (expected) check.append(el('p', '', 'Run the code and compare its printed output with the expected output in the left panel.'));
      const mark = button('Mark checkpoint complete', 'book-button');
      mark.addEventListener('click', () => markCheckpoint(true));
      check.append(mark);
    }
  }

  function markCheckpoint(done) {
    if (!state.section || !state.progress) return;
    state.progress = onCheckpoint(state.section.id, done) || state.progress;
    renderNearby();
    renderCheck(done ? 'Checkpoint marked complete.' : 'Checkpoint marked not complete.');
    if (done) showStatus('Checkpoint complete.');
  }

  async function checkExpected(rawOutput) {
    if (state.section?.type !== 'checkpoint' || !state.section.expected) return false;
    const matches = outputMatches(rawOutput, state.section.expected);
    if (matches) {
      markCheckpoint(true);
      renderCheck('Output matches. Exercise marked complete.');
      return true;
    }
    renderCheck('Output does not match yet.');
    const expected = el('div');
    expected.append(el('small', '', 'EXPECTED'));
    expected.append(codeBlock(state.section.expected));
    const actual = el('div');
    actual.append(el('small', '', 'THIS RUN'));
    actual.append(codeBlock(rawOutput || '(no output)'));
    check.append(expected, actual);
    check.classList.add('is-fail');
    return false;
  }

  function showStatus(text) {
    if (status) status.textContent = text;
  }

  function setBusy(value) {
    state.busy = value;
    if (runButton) runButton.disabled = value;
    if (traceButton) traceButton.disabled = value || !TRACE_LANGUAGES.has(state.editorLanguage);
    if (saveButton) saveButton.disabled = value || !state.dirty || state.saving;
    setSaveState();
  }

  function resetOutput(message = 'Output appears here.') {
    if (output) output.textContent = message;
    if (check) {
      check.hidden = true;
      check.replaceChildren();
    }
  }

  function resetTrace() {
    state.trace = null;
    state.sceneGeneration += 1;
    state.scene?.destroy?.();
    state.scene = null;
    state.scenePromise = null;
    if (sceneHost) sceneHost.replaceChildren();
    renderTraceSummary();
    if (state.editor) state.editor.clearTraceLine?.();
  }

  async function runCurrent() {
    if (!state.editor || state.busy) return;
    const code = state.editor.getValue();
    const language = state.editorLanguage;
    const sectionId = state.section?.id;
    state.controller?.abort();
    const controller = new AbortController();
    state.controller = controller;
    setBusy(true);
    resetOutput('Running in this browser…');
    showStatus('Running…');
    state.editor.clearErrorLine?.();
    try {
      const ran = await state.tools.languages.runProgram(language, code, { signal: controller.signal });
      if (!state.open || state.controller !== controller || state.section?.id !== sectionId) return;
      if (state.editor?.getValue() !== code) {
        const stale = withRunContract(ran, {language, sourceText: code, status: 'stale'});
        if (output) output.textContent = stale.contract.status === 'stale'
          ? 'Code changed while the run was in flight. Run again for the current version.'
          : 'Run again for the current code.';
        showStatus('Code changed while running. Run again for the current version.');
        return;
      }
      const result = withRunContract(ran, {language, sourceText: code});
      const text = outputText(result);
      if (output) output.textContent = text || (result.ok ? '(no output)' : 'The program did not produce output.');
      const line = errorLine(result?.error) || errorLine(result?.stderr);
      if (line) state.editor.showErrorLine(line);
      if (result.ok) {
        showStatus('Finished. Read the output, then try Trace & visualize.');
        const printed = printedOutputForCheck(result);
        if (printed !== null) await checkExpected(printed);
      } else {
        showStatus(result.error || 'The program failed.');
        renderCheck('The run failed. Read the output and try again.');
      }
    } catch (error) {
      if (!state.open || state.controller !== controller || state.section?.id !== sectionId) return;
      const failure = withRunContract({ok: false, output: '', error: error?.message || 'Run failed.'}, {language, sourceText: code});
      if (output) output.textContent = failure.error || 'Run failed.';
      showStatus(failure.error || 'Run failed.');
    } finally {
      if (state.controller === controller) {
        state.controller = null;
        setBusy(false);
      }
    }
  }

  async function traceCurrent() {
    if (!state.editor || state.busy) return;
    if (!TRACE_LANGUAGES.has(state.editorLanguage)) {
      showStatus('Tracing is available for runnable language listings.');
      return;
    }
    const code = state.editor.getValue();
    const sectionId = state.section?.id;
    setBusy(true);
    resetOutput('Recording this run…');
    showStatus('Recording execution…');
    state.editor.clearErrorLine?.();
    try {
      const { recordExecution } = await import('./record-trace.js');
      const recorded = await recordExecution(state.editor, state.editorLanguage, code);
      if (!state.open || state.section?.id !== sectionId) return;
      if (state.editor?.getValue() !== code) {
        showStatus('Code changed while tracing. Trace again for the current version.');
        return;
      }
      state.trace = { ...recorded.trace, source: recorded.source || code };
      const traced = withRunContract({ok: !recorded.error, output: recorded.output || '', error: recorded.error || '', stderr: recorded.stderr || ''}, {language: state.editorLanguage, sourceText: code});
      const text = outputText(traced);
      if (output) output.textContent = text || (recorded.trace.steps.length ? '(no printed output)' : 'No runtime steps were recorded for this listing.');
      const line = errorLine(recorded.error) || errorLine(recorded.stderr);
      if (line) state.editor.showErrorLine(line);
      const scene = await ensureScene();
      if (scene) {
        if (state.trace.steps.length) scene.setTrace(state.trace, { autoplay: true });
        else scene.clear('No runtime steps were recorded. Try a listing with a loop or a few assignments.', code);
      }
      renderTraceSummary();
      showStatus(recorded.trace.steps.length ? `Trace recorded ${recorded.trace.steps.length} steps.` : 'No runtime steps were recorded.');
      activateTab('trace');
      if (traceAllowsCheck(recorded)) await checkExpected(recorded.output || '');
    } catch (error) {
      if (!state.open || state.section?.id !== sectionId) return;
      if (output) output.textContent = error?.message || 'Trace failed.';
      showStatus(error?.message || 'Trace failed.');
    } finally {
      setBusy(false);
    }
  }

  async function saveCurrent() {
    if (!state.editor || !state.dirty || state.saving) return;
    state.saving = true;
    const sectionId = state.section?.id;
    setSaveState();
    try {
      const code = state.editor.getValue();
      await onSave({ section: state.section, code });
      if (state.section?.id !== sectionId) return;
      if (state.editor?.getValue() !== code) {
        state.initial = code;
        state.dirty = true;
        showStatus('Saved an earlier version. Your newer edits are still unsaved.');
        return;
      }
      state.initial = code;
      state.dirty = false;
      showStatus('Saved to this book on this device.');
    } catch (error) {
      showStatus(error?.message || 'Could not save this listing.');
    } finally {
      state.saving = false;
      setSaveState();
    }
  }

  function resetListing() {
    if (!state.editor) return;
    if (state.dirty && !window.confirm('Discard your unsaved changes to this listing?')) return;
    state.editor.setValue(state.initial);
    state.dirty = false;
    setSaveState();
    resetOutput('Output appears here.');
    resetTrace();
    showStatus('Reset to the imported text.');
    updatePosition();
    scheduleMap();
  }

  async function copyCurrent() {
    if (!state.editor) return;
    if (await copyText(state.editor.getValue())) showStatus('Code copied.');
    else showStatus('Clipboard access is unavailable; select the code instead.');
  }

  function mountEditor() {
    if (!state.tools || !editorHost) return;
    state.editor?.destroy?.();
    editorHost.replaceChildren();
    const language = state.editorLanguage;
    const tokenizer = state.tools.languages.tokenizers[language];
    let editor;
    editor = state.tools.editor.createEditor(editorHost, {
      value: state.initial,
      language,
      ...(tokenizer ? { tokenize: tokenizer } : {}),
      autoIndent: true,
      autoClose: true,
      formatOnEnter: true,
      label: `Book Code Lab ${language} editor`,
      ctrlEnter: 'run',
      complete: context => sharedCompletion(language, editor.getValue(), editor.getCaret(), context),
      onCompletionHighlight: item => renderMethod(item),
      onCompletionClose: () => renderMethod(null),
      onSelection: value => {
        if (value && /^[A-Za-z_$][\w$]*[!?]?$/.test(value)) renderMethod({ label: value, detail: 'Selected text in the listing.' });
      },
      onChange: value => {
        state.dirty = value !== state.initial;
        if (state.trace) {
          resetTrace();
          showStatus('Code changed. Trace again to refresh the visualization.');
        }
        setSaveState();
        updatePosition();
        scheduleMap();
        if (state.tab === 'guide') scheduleGuide();
      }
    });
    state.editor = editor;
    updatePosition();
    setSaveState();
    setBusy(false);
    if (state.tab === 'trace') ensureScene().catch(() => {});
  }

  async function loadTools() {
    if (state.tools) return state.tools;
    const [editorModule, languagesModule] = await Promise.all([
      import('../src/editor.js'),
      import('./languages.js')
    ]);
    state.tools = { editor: editorModule, languages: languagesModule };
    return state.tools;
  }

  function prepareSection(section) {
    state.section = section;
    root.dataset.sectionId = section.id;
    renderMethod(null);
    state.initial = codeFor(section);
    const nextLanguage = section.language || state.book?.language || '';
    if (nextLanguage !== state.editorLanguage) state.guideManual = null;
    state.editorLanguage = nextLanguage;
    state.dirty = false;
    state.saving = false;
    resetTrace();
    resetOutput();
    renderHeader();
    renderContext();
    renderNearby();
    renderCheck();
    setSaveState();
  }

  async function selectSection(sectionId, { force = false } = {}) {
    const section = state.chapter?.sections.find(item => item.id === sectionId);
    if (!section) return;
    if (!force && state.dirty && !window.confirm('Discard your unsaved changes and open another listing?')) return;
    prepareSection(section);
    if (state.editor && state.editorLanguage === state.editor.getLanguage()) {
      state.editor.setValue(state.initial);
      state.editor.clearErrorLine?.();
      state.editor.focus();
    } else {
      try {
        await loadTools();
        mountEditor();
        state.editor?.focus();
      } catch (error) {
        if (editorHost) editorHost.textContent = error?.message || 'The editor could not open.';
      }
    }
    if (state.tab === 'explore') renderMetrics();
    if (state.tab === 'guide') renderGuide();
    if (state.tab === 'trace') ensureScene().catch(() => {});
    onNavigate(section);
  }

  function switchSection(sectionId) {
    selectSection(sectionId).catch(error => showStatus(error?.message || 'Could not open that listing.'));
  }

  function setDrawer(name, open) {
    const other = name === 'context' ? 'explore' : 'context';
    root.classList.toggle(`show-${name}`, open);
    if (open) root.classList.remove(`show-${other}`);
    q(`#book-code-lab-${name}-toggle`)?.setAttribute('aria-expanded', String(open));
    q(`#book-code-lab-${other}-toggle`)?.setAttribute('aria-expanded', 'false');
  }

  async function open({ book, chapter, section, progress }) {
    if (!book || !chapter || !section) return;
    root.classList.remove('show-context', 'show-explore');
    q('#book-code-lab-context-toggle')?.setAttribute('aria-expanded', 'false');
    q('#book-code-lab-explore-toggle')?.setAttribute('aria-expanded', 'false');
    if (state.open && state.section?.id === section.id) {
      root.hidden = false;
      return;
    }
    if (state.open && state.dirty && !window.confirm('Discard your unsaved changes and open another listing?')) return;
    state.open = true;
    state.book = book;
    state.chapter = chapter;
    state.progress = progress || state.progress;
    state.guideManual = null;
    prepareSection(section);
    root.hidden = false;
    root.setAttribute('aria-hidden', 'false');
    document.body.classList.add('book-code-lab-open');
    document.querySelector('.book-shell')?.setAttribute('inert', '');
    activateTab('trace');
    updatePosition();
    try {
      await loadTools();
      if (state.open) mountEditor();
      state.editor?.focus();
    } catch (error) {
      if (editorHost) editorHost.textContent = error?.message || 'The editor could not open.';
    }
  }

  function close() {
    if (!state.open) return true;
    if (state.dirty && !window.confirm('Close the Code Lab and discard your unsaved changes?')) return false;
    state.controller?.abort();
    state.controller = null;
    state.open = false;
    state.sceneGeneration += 1;
    state.scene?.destroy?.();
    state.scene = null;
    state.scenePromise = null;
    if (sceneHost) sceneHost.replaceChildren();
    state.editor?.destroy?.();
    state.editor = null;
    state.editorLanguage = '';
    if (editorHost) editorHost.replaceChildren();
    root.hidden = true;
    root.classList.remove('show-context', 'show-explore');
    q('#book-code-lab-context-toggle')?.setAttribute('aria-expanded', 'false');
    q('#book-code-lab-explore-toggle')?.setAttribute('aria-expanded', 'false');
    root.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('book-code-lab-open');
    document.querySelector('.book-shell')?.removeAttribute('inert');
    onClose();
    const returnTarget = [
      document.querySelector('#book-reader-code-lab:not([hidden])'),
      document.querySelector('.book-chapter-lab-cta button'),
      document.querySelector('#book-chapter')
    ].find(node => node?.getClientRects().length);
    returnTarget?.focus?.({preventScroll: true});
    return true;
  }

  function openPlayground() {
    if (!state.editor) return;
    const bookId = state.book?.id || '';
    const payload = {
      language: state.editorLanguage,
      code: state.editor.getValue(),
      bookId,
      sectionId: state.section?.id || '',
      title: state.book?.title || '',
      chapter: state.chapter?.title || '',
      section: sectionLabel(state.section || {}),
      returnUrl: `./book-studio.html${bookId ? `?book=${encodeURIComponent(bookId)}` : ''}${state.section?.id ? `${bookId ? '&' : '?'}lab=${encodeURIComponent(state.section.id)}` : ''}`
    };
    const handoff = writeBookHandoff(payload);
    if (!handoff) {
      showStatus('Browser storage is unavailable; copy the code into the Playground instead.');
      return;
    }
    const link = document.createElement('a');
    link.href = `./index.html?from=book${handoff.token ? `&bookHandoff=${encodeURIComponent(handoff.token)}` : ''}`;
    link.target = handoff.target;
    link.rel = 'noopener noreferrer';
    link.click();
  }

  function onKeyDown(event) {
    if (!state.open || event.defaultPrevented) return;
    if (event.key === 'Tab') {
      const focusable = [...root.querySelectorAll('button:not([disabled]), a[href], textarea, input, select, [tabindex]:not([tabindex="-1"])')]
        .filter(node => node.getClientRects().length > 0);
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
      return;
    }
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault();
      runCurrent();
      return;
    }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
      event.preventDefault();
      saveCurrent();
    }
  }

  function bind() {
    q('#book-code-lab-back')?.addEventListener('click', close);
    q('#book-code-lab-close')?.addEventListener('click', close);
    q('#book-code-lab-save')?.addEventListener('click', saveCurrent);
    q('#book-code-lab-run')?.addEventListener('click', runCurrent);
    q('#book-code-lab-trace')?.addEventListener('click', traceCurrent);
    q('#book-code-lab-playground')?.addEventListener('click', openPlayground);
    q('#book-code-lab-context-toggle')?.addEventListener('click', () => {
      setDrawer('context', !root.classList.contains('show-context'));
    });
    q('#book-code-lab-explore-toggle')?.addEventListener('click', () => {
      setDrawer('explore', !root.classList.contains('show-explore'));
    });
    q('[data-lab-format]')?.addEventListener('click', () => {
      state.editor?.format?.();
      updatePosition();
      scheduleMap();
    });
    q('[data-lab-copy]')?.addEventListener('click', copyCurrent);
    q('[data-lab-reset]')?.addEventListener('click', resetListing);
    q('[data-lab-trace-again]')?.addEventListener('click', traceCurrent);
    q('[data-lab-map-refresh]')?.addEventListener('click', renderMetrics);
    for (const tab of root.querySelectorAll('[data-lab-tab]')) {
      tab.addEventListener('click', () => activateTab(tab.dataset.labTab));
    }
    root.querySelector('.book-code-lab-tabs')?.addEventListener('keydown', event => {
      const tabs = [...root.querySelectorAll('[data-lab-tab]')];
      const current = tabs.indexOf(document.activeElement);
      if (current < 0) return;
      let next = current;
      if (event.key === 'ArrowRight') next = (current + 1) % tabs.length;
      else if (event.key === 'ArrowLeft') next = (current - 1 + tabs.length) % tabs.length;
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = tabs.length - 1;
      else return;
      event.preventDefault();
      activateTab(tabs[next].dataset.labTab);
      tabs[next].focus();
    });
    root.addEventListener('keydown', onKeyDown);
  }

  bind();

  return {
    open,
    close,
    isOpen: () => state.open,
    get sectionId() { return state.section?.id || ''; },
    get dirty() { return state.dirty; },
    destroy() {
      state.controller?.abort();
      state.sceneGeneration += 1;
      state.scene?.destroy?.();
      state.editor?.destroy?.();
      state.scene = null;
      state.editor = null;
      state.open = false;
      root.hidden = true;
      document.body.classList.remove('book-code-lab-open');
      document.querySelector('.book-shell')?.removeAttribute('inert');
    }
  };
}
