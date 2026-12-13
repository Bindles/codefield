import {createEditor} from './workspace-editor.js';
import {parseAlgorithm, generateAlgorithm, sample} from './pseudocode.js';
import {
  translatableLanguages,
  translatableLanguageNames
} from './code-to-base.js';
import {algorithmExamples, exampleById, matchExample} from './algorithm-examples.js';
import {translateCode, translationSummary} from './algorithm-translate.js';
import {algorithmSignature} from './algorithm-run.js';
import {mountAlgorithmStage} from './run-stage-adapters.js';
import {bridgeHeadline, clearStudioBridge, countBridgeBlocks, readStudioBridge, saveStudioBridge} from './studio-bridge.js';
import {planToBlocks} from './blocks-to-plan.js';

const $ = selector => document.querySelector(selector);
const STORAGE_KEY = 'codefield.algorithm.v1';
const MAX_PANES = 4;

const languageName = language => translatableLanguageNames[language] || language;
const validLanguage = language => translatableLanguages.includes(language);

const refs = {
  saveState: $('#save-state'),
  paneCount: $('#pane-count'),
  sourceHost: $('#pseudo'),
  diagnostic: $('#diagnostic'),
  planState: $('#plan-state'),
  planCounts: $('#plan-counts'),
  exampleList: $('#example-list'),
  exampleNote: $('#example-note'),
  outputs: $('#outputs'),
  addLanguage: $('#add-language'),
  addPane: $('#add-pane'),
  importSelect: $('#import-language'),
  importHost: $('#import-code'),
  importStatus: $('#import-status'),
  convertBase: $('#convert-base'),
  clearImport: $('#clear-import'),
  targetSelect: $('#translate-target'),
  translationBase: $('#translation-base'),
  translationOutput: $('#translation-output'),
  translationStatus: $('#translation-status'),
  translationRoundTrip: $('#translation-roundtrip'),
  baseCount: $('#base-count'),
  useTranslation: $('#use-translation'),
  copyTranslation: $('#copy-translation'),
  openTranslation: $('#open-translation'),
  idea: $('#idea'),
  interpret: $('#interpret'),
  suggestion: $('#suggestion'),
  approve: $('#approve'),
  flowSteps: document.querySelectorAll('#flow-steps [data-step]'),
  planPanel: document.querySelector('.algo-plan'),
  bridge: $('#bridge'),
  bridgeTitle: $('#bridge-title'),
  bridgeMeta: $('#bridge-meta'),
  bridgeRead: $('#bridge-read'),
  bridgeBack: $('#bridge-back'),
  bridgeDismiss: $('#bridge-dismiss'),
  backToPlan: $('#back-to-plan'),
  toVisual: $('#to-visual'),
  toBlocks: $('#to-blocks')
};

function normalizeOutputs(value) {
  const list = Array.isArray(value) ? value : [];
  const result = [];
  const seen = new Set();
  for (const item of list) {
    const language = validLanguage(item?.lang) ? item.lang : null;
    if (!language || seen.has(language)) continue;
    seen.add(language);
    result.push({
      lang: language,
      ...(typeof item.edits === 'string' ? {edits: item.edits} : {})
    });
    if (result.length === MAX_PANES) break;
  }
  return result.length ? result : [{lang: 'javascript'}, {lang: 'python'}];
}

function loadState() {
  let stored = {};
  try {
    stored = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
  } catch {}
  const legacyTranslation = stored.translationSchema !== 2;
  return {
    ...stored,
    translationSchema: 2,
    legacyTranslation,
    source: typeof stored.source === 'string' && stored.source.trim() ? stored.source : sample,
    outputs: normalizeOutputs(stored.outputs),
    importLanguage: validLanguage(stored.importLanguage) ? stored.importLanguage : 'javascript',
    importSource: typeof stored.importSource === 'string' ? stored.importSource : '',
    translateTarget: validLanguage(stored.translateTarget) ? stored.translateTarget : 'python',
    translationSeeded: stored.translationSeeded === true,
    exampleId: typeof stored.exampleId === 'string' ? stored.exampleId : ''
  };
}

const state = loadState();
let ast = parseAlgorithm(state.source);
let source = null;
let importEditor = null;
let translation = null;
let runStage = null;
let suggestionExample = null;
let panels = [];
let suppressPaneChange = false;
let bridge = null;
let appliedSource = '';

function setSaveState(text = 'Saved to this browser') {
  if (refs.saveState) refs.saveState.textContent = text;
}

// The three steps above the bench show where the current translation is. A
// reader who came from the source felt lost after the plan changed off screen.
function setFlow(states) {
  for (const step of refs.flowSteps) {
    const value = states[step.dataset.step] || 'empty';
    step.dataset.state = value;
    step.setAttribute('aria-current', value === 'current' ? 'step' : 'false');
  }
}

function revealPlan() {
  const panel = refs.planPanel;
  if (!panel) return;
  panel.scrollIntoView({behavior: 'smooth', block: 'start'});
  panel.classList.add('is-flash');
  setTimeout(() => panel.classList.remove('is-flash'), 1800);
}

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    setSaveState('Saved to this browser');
  } catch {
    setSaveState('Saving is unavailable in this browser');
  }
}

function setLine(element, text, stateName = '') {
  if (!element) return;
  element.textContent = text;
  if (stateName) element.dataset.state = stateName;
  else delete element.dataset.state;
}

function analyze() {
  ast = parseAlgorithm(source?.getValue() || state.source);
  const valid = ast.errors.length === 0;
  const loops = ast.rows.filter(row => row.kind === 'each' || row.kind === 'indexed').length;
  setLine(refs.diagnostic, valid
    ? `${ast.rows.length} instructions · ${loops} ${loops === 1 ? 'loop' : 'loops'} · every generated line keeps its plan row.`
    : ast.errors.join('\n'), valid ? '' : 'error');
  if (refs.planState) {
    refs.planState.textContent = valid ? 'READY' : 'BLOCKED';
    refs.planState.dataset.state = valid ? 'valid' : 'error';
  }
  if (refs.planCounts) {
    refs.planCounts.textContent = `${ast.rows.length} instructions · ${loops} ${loops === 1 ? 'loop' : 'loops'}`;
  }
  for (const pane of panels) pane.refresh();
  const signature = algorithmSignature(ast);
  if (runStage) {
    runStage.setTitle(signature ? `${signature.name}(${signature.params.join(', ')})` : 'Algorithm');
  }
  if (refs.toVisual) refs.toVisual.hidden = ast.errors.length > 0;
  document.querySelectorAll('[data-example]').forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.example === state.exampleId));
  });
  const selectedExample = state.exampleId ? exampleById(state.exampleId) : null;
  if (refs.exampleNote) {
    refs.exampleNote.textContent = selectedExample
      ? `${selectedExample.description} Try ${JSON.stringify(selectedExample.args)} → ${JSON.stringify(selectedExample.expected)}.`
      : 'Pick a shape to see the same idea in two languages.';
  }
}

function flashButton(button, text) {
  if (!button) return;
  const original = button.textContent;
  button.textContent = text;
  setTimeout(() => { button.textContent = original; }, 1300);
}

async function copyText(text, button, label = 'Copied') {
  try {
    await navigator.clipboard.writeText(String(text ?? ''));
  } catch {
    const area = document.createElement('textarea');
    area.value = String(text ?? '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.append(area);
    area.select();
    try { document.execCommand('copy'); } catch {}
    area.remove();
  }
  flashButton(button, label);
}

function destroyPanes() {
  for (const pane of panels) pane.destroy();
  panels = [];
  refs.outputs?.replaceChildren();
}

function updateAddControls() {
  if (refs.paneCount) refs.paneCount.textContent = String(state.outputs.length).padStart(2, '0');
  if (!refs.addLanguage || !refs.addPane) return;
  const used = new Set(state.outputs.map(item => item.lang));
  const available = translatableLanguages.filter(language => !used.has(language));
  const current = refs.addLanguage.value;
  refs.addLanguage.replaceChildren();
  for (const language of available) {
    refs.addLanguage.add(new Option(languageName(language), language));
  }
  if (available.includes(current)) refs.addLanguage.value = current;
  const exhausted = !available.length || state.outputs.length >= MAX_PANES;
  refs.addLanguage.disabled = exhausted;
  refs.addPane.disabled = exhausted;
}

function mountPanes() {
  destroyPanes();
  state.outputs.forEach((data, index) => {
    const pane = createPane(data, index);
    panels.push(pane);
    refs.outputs?.append(pane.element);
  });
  updateAddControls();
}

function createPane(data, index) {
  const element = document.createElement('article');
  element.className = 'algo-code-pane';
  element.dataset.language = data.lang;
  element.innerHTML = `
    <header class="algo-code-head">
      <div class="algo-code-title">
        <span class="algo-code-index">${String(index + 1).padStart(2, '0')}</span>
        <select data-language aria-label="Language for pane ${index + 1}"></select>
      </div>
      <div class="algo-code-actions">
        <span class="algo-pane-state" data-state="linked">LINKED</span>
        <button type="button" class="algo-mini" data-copy>Copy</button>
        <button type="button" class="algo-mini" data-restore hidden>Restore</button>
        <button type="button" class="algo-mini" data-remove aria-label="Remove pane ${index + 1}">×</button>
      </div>
    </header>
    <div class="algo-code-editor"></div>
    <footer class="algo-code-foot">
      <span data-map>Linked to the plan</span>
      <button type="button" data-source>Use as translation source ↗</button>
    </footer>`;

  const select = element.querySelector('[data-language]');
  const stateElement = element.querySelector('.algo-pane-state');
  const restore = element.querySelector('[data-restore]');
  const remove = element.querySelector('[data-remove]');
  const copy = element.querySelector('[data-copy]');
  const sourceButton = element.querySelector('[data-source]');
  const map = element.querySelector('[data-map]');
  const host = element.querySelector('.algo-code-editor');

  for (const language of translatableLanguages) {
    const option = new Option(languageName(language), language);
    option.disabled = state.outputs.some(other => other !== data && other.lang === language);
    select.add(option);
  }
  select.value = data.lang;
  remove.disabled = state.outputs.length <= 1;

  let generated = {lines: [], mapping: []};
  let editor = null;

  function refresh() {
    generated = generateAlgorithm(ast, data.lang);
    const edited = typeof data.edits === 'string';
    const blocked = ast.errors.length > 0;
    element.classList.toggle('is-edited', edited);
    stateElement.dataset.state = blocked ? 'blocked' : edited ? 'edited' : 'linked';
    stateElement.textContent = blocked ? 'BLOCKED' : edited ? 'EDITED' : 'LINKED';
    restore.hidden = !edited;
    if (!edited) {
      const next = generated.lines.join('\n');
      if (editor && editor.getValue() !== next) {
        suppressPaneChange = true;
        editor.setValue(next);
        suppressPaneChange = false;
      }
    }
    if (edited) {
      map.textContent = blocked ? 'Manual edit kept · plan has errors' : 'Manual edit kept · mapping paused';
    } else if (blocked) {
      map.textContent = 'Fix the plan to generate this pane';
    } else {
      map.textContent = `${generated.lines.length} lines · ${generated.mapping.length} linked`;
    }
  }

  editor = createEditor(host, {
    language: data.lang,
    surface: 'algorithm',
    minimal: true,
    label: `${languageName(data.lang)} implementation`,
    autoIndent: true,
    value: typeof data.edits === 'string' ? data.edits : '',
    onChange: value => {
      if (suppressPaneChange) return;
      data.edits = value;
      state.source = source?.getValue() || state.source;
      save();
      refresh();
    }
  });

  select.onchange = () => {
    const next = select.value;
    if (!validLanguage(next)) {
      select.value = data.lang;
      return;
    }
    if (state.outputs.some(other => other !== data && other.lang === next)) {
      select.value = data.lang;
      return;
    }
    if (data.edits !== undefined && !confirm('Discard manual edits in this pane and link it to the plan?')) {
      select.value = data.lang;
      return;
    }
    data.lang = next;
    delete data.edits;
    element.dataset.language = next;
    save();
    mountPanes();
    analyze();
  };

  remove.onclick = () => {
    if (state.outputs.length <= 1) return;
    if (typeof data.edits === 'string' && !confirm('Remove this pane and discard its manual edits?')) return;
    state.outputs = state.outputs.filter(item => item !== data);
    save();
    mountPanes();
    analyze();
  };

  restore.onclick = () => {
    delete data.edits;
    save();
    refresh();
  };

  copy.onclick = () => copyText(editor?.getValue() || '', copy);

  sourceButton.onclick = () => {
    loadTranslationSource(editor?.getValue() || '', data.lang, `${languageName(data.lang)} pane loaded as the translation source.`);
  };

  const pane = {
    element,
    data,
    get generated() { return generated; },
    get editor() { return editor; },
    refresh,
    highlight(row) {
      if (typeof data.edits === 'string' || !generated.mapping.length) return;
      const index = generated.mapping.indexOf(row);
      if (index < 0) return;
      const input = host.querySelector('textarea');
      if (!input) return;
      const start = generated.lines.slice(0, index).reduce((total, line) => total + line.length + 1, 0);
      input.setSelectionRange(start, start + generated.lines[index].length);
      map.textContent = `Plan ${row} → ${languageName(data.lang)} ${index + 1}`;
    },
    destroy() {
      editor?.destroy?.();
      editor = null;
    }
  };
  refresh();
  return pane;
}

function addPane() {
  const language = refs.addLanguage?.value;
  if (!validLanguage(language) || state.outputs.length >= MAX_PANES) return;
  if (state.outputs.some(item => item.lang === language)) return;
  state.outputs.push({lang: language});
  save();
  mountPanes();
  analyze();
  setSaveState(`${languageName(language)} added to the dual view`);
}

function renderExamples() {
  if (!refs.exampleList) return;
  refs.exampleList.replaceChildren();
  for (const example of algorithmExamples) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'algo-example';
    button.dataset.example = example.id;
    button.setAttribute('aria-pressed', String(example.id === state.exampleId));
    const title = document.createElement('strong');
    title.textContent = example.name;
    const shape = document.createElement('span');
    shape.textContent = example.shape;
    button.append(title, shape);
    button.addEventListener('click', () => loadExample(example));
    refs.exampleList.append(button);
  }
}

function loadExample(example) {
  if (state.outputs.some(pane => typeof pane.edits === 'string') && !confirm('Load this plan and discard the manual edits in the code panes?')) return;
  source?.setValue(example.plan);
  state.source = example.plan;
  state.exampleId = example.id;
  ast = parseAlgorithm(example.plan);
  for (const pane of state.outputs) delete pane.edits;
  if (!ast.errors.length) {
    state.importSource = generateAlgorithm(ast, 'javascript').lines.join('\n');
    state.importLanguage = 'javascript';
    state.translationSeeded = true;
  }
  save();
  mountPanes();
  analyze();
  if (refs.importSelect) refs.importSelect.value = state.importLanguage;
  mountImport();
  runTranslation({apply: false});
  if (runStage?.setArgs) {
    runStage.setArgs(example.args);
    runStage.reset('Ready');
  }
  if (refs.exampleNote) {
    refs.exampleNote.textContent = `${example.description} Try ${JSON.stringify(example.args)} → ${JSON.stringify(example.expected)}.`;
  }
}

function highlightPlan() {
  if (ast.errors.length || !source) return;
  const row = source.getValue().slice(0, source.getCaret()).split('\n').length;
  for (const pane of panels) pane.highlight(row);
}

function bindPlanHighlight() {
  const textarea = refs.sourceHost?.querySelector('textarea');
  if (!textarea) return;
  for (const event of ['click', 'keyup', 'select']) {
    textarea.addEventListener(event, highlightPlan);
  }
}

function setImportStatus(message, stateName = '') {
  setLine(refs.importStatus, message, stateName);
}

function setTranslationStatus(message, stateName = '') {
  setLine(refs.translationStatus, message, stateName);
}

function resetTranslationPreview(message = 'Source changed. Read it as a plan to refresh the round-trip.') {
  translation = null;
  setFlow({source: state.importSource.trim() ? 'ready' : 'empty', plan: 'empty', target: 'empty'});
  if (refs.translationBase) refs.translationBase.textContent = 'The canonical plan will appear here after a source is read.';
  if (refs.translationOutput) refs.translationOutput.textContent = 'The target implementation will appear here.';
  if (refs.translationRoundTrip) refs.translationRoundTrip.textContent = 'Waiting for a source';
  if (refs.baseCount) refs.baseCount.textContent = '—';
  if (refs.useTranslation) refs.useTranslation.hidden = true;
  if (refs.copyTranslation) refs.copyTranslation.disabled = true;
  if (refs.openTranslation) refs.openTranslation.hidden = true;
  if (refs.backToPlan) refs.backToPlan.hidden = true;
  setTranslationStatus(message);
}

function applyTranslation(result, {reveal = false} = {}) {
  if (!result?.ok) return;
  // The change handler sees this as the previewed plan, not a manual edit.
  appliedSource = result.input ?? importEditor?.getValue() ?? state.importSource;
  source?.setValue(result.base);
  state.source = result.base;
  state.exampleId = '';
  ast = parseAlgorithm(result.base);
  save();
  mountPanes();
  analyze();
  const edited = state.outputs.some(pane => typeof pane.edits === 'string');
  setImportStatus(edited
    ? `Plan replaced from ${languageName(result.from)}. Manual code edits were kept and remain marked as edited.`
    : `Plan replaced from ${languageName(result.from)}. The code panes are linked to the new plan.`, 'success');
  setTranslationStatus('Plan updated from ' + languageName(result.from) + '. The plan panel above is now the source of truth.', 'success');
  if (refs.useTranslation) refs.useTranslation.hidden = true;
  if (refs.backToPlan) refs.backToPlan.hidden = false;
  setFlow({source: 'done', plan: 'done', target: 'current'});
  if (reveal) revealPlan();
}

function runTranslation({apply = false, reveal = false} = {}) {
  const code = importEditor?.getValue() || '';
  if (!code.trim()) {
    resetTranslationPreview('Paste an implementation first.');
    setImportStatus('Paste an implementation first.', 'error');
    return;
  }
  setFlow({source: 'done', plan: 'ready', target: 'ready'});
  const result = translateCode(code, state.importLanguage, state.translateTarget);
  translation = {...result, input: code};
  if (!result.ok) {
    if (refs.translationBase) refs.translationBase.textContent = result.base || 'No canonical plan could be read.';
    if (refs.translationOutput) refs.translationOutput.textContent = 'No target was generated.';
    if (refs.translationRoundTrip) refs.translationRoundTrip.textContent = 'Translation blocked';
    if (refs.baseCount) refs.baseCount.textContent = '—';
    if (refs.useTranslation) refs.useTranslation.hidden = true;
    if (refs.copyTranslation) refs.copyTranslation.disabled = true;
    if (refs.openTranslation) refs.openTranslation.hidden = true;
    setImportStatus(result.errors.join('\n'), 'error');
    setTranslationStatus('The source is outside the supported grammar. Nothing was generated.', 'error');
    setFlow({source: 'error', plan: 'empty', target: 'empty'});
    if (refs.backToPlan) refs.backToPlan.hidden = true;
    return;
  }

  if (refs.translationBase) refs.translationBase.textContent = result.base;
  if (refs.translationOutput) refs.translationOutput.textContent = result.code;
  if (refs.translationRoundTrip) refs.translationRoundTrip.textContent = translationSummary(result);
  if (refs.baseCount) refs.baseCount.textContent = `${result.stats.instructions} instructions · ${result.stats.mappedLines} mapped`;
  if (refs.copyTranslation) refs.copyTranslation.disabled = false;
  if (refs.openTranslation) refs.openTranslation.hidden = false;
  if (refs.useTranslation) refs.useTranslation.hidden = false;
  if (refs.backToPlan) refs.backToPlan.hidden = !apply;
  setImportStatus(`Read ${languageName(result.from)} as ${result.stats.instructions} canonical instructions.`, 'success');
  setTranslationStatus(
    apply ? 'Plan updated from ' + languageName(result.from) + '. The plan panel above is now the source of truth.'
      : `Preview ready: ${languageName(result.from)} → plan → ${languageName(result.to)}. Use this plan to replace the editor.`,
    'success'
  );
  setFlow({source: 'done', plan: apply ? 'done' : 'current', target: apply ? 'current' : 'ready'});
  if (apply) applyTranslation(result, {reveal});
}

function loadTranslationSource(code, language, message) {
  state.importSource = code;
  state.importLanguage = language;
  state.translationSeeded = true;
  save();
  if (refs.importSelect) refs.importSelect.value = language;
  mountImport();
  setImportStatus(message);
  runTranslation({apply: false});
  document.querySelector('#translate')?.scrollIntoView({behavior: 'smooth', block: 'start'});
}

function mountImport() {
  if (!refs.importHost) return;
  importEditor?.destroy?.();
  refs.importHost.replaceChildren();
  importEditor = createEditor(refs.importHost, {
    language: state.importLanguage,
    surface: 'algorithm',
    minimal: true,
    label: `${languageName(state.importLanguage)} translation source`,
    autoIndent: true,
    value: state.importSource,
    onChange: value => {
      state.importSource = value;
      save();
      resetTranslationPreview('Source changed. Read it as a plan to refresh the round-trip.');
      setImportStatus('Source changed. Read it as a plan to refresh the canonical rows.');
    }
  });
}

function mountBridge() {
  const from = new URLSearchParams(location.search).get('from');
  const payload = readStudioBridge();
  if (from !== 'blocks' || !payload || payload.origin !== 'blocks') return;
  bridge = payload;
  if(!validLanguage(payload.language))return;
  const language = payload.language;
  state.importSource = payload.code;
  appliedSource = payload.code;
  state.importLanguage = language;
  // Keep source, plan and target on the language that came from the blocks so
  // a trip back to Visual Studio cannot silently change language.
  state.translateTarget = language;
  state.translationSeeded = true;
  save();
  if (refs.importSelect) refs.importSelect.value = language;
  if (refs.targetSelect) refs.targetSelect.value = language;
  mountImport();
  if (refs.bridge) refs.bridge.hidden = false;
  if (refs.bridgeTitle) refs.bridgeTitle.textContent = 'From Visual Studio';
  if (refs.bridgeMeta) refs.bridgeMeta.textContent = bridgeHeadline(payload) + ' · read the blocks as a plan, or edit the source below.';
  runTranslation({apply: false});
  if (!translation?.ok && refs.bridgeMeta) {
    refs.bridgeMeta.textContent = bridgeHeadline(payload) + ' · only Function, Set variable, If, For each and Return steps read as a plan.';
  }
  document.querySelector('#translate')?.scrollIntoView({behavior: 'smooth', block: 'start'});
}

function bridgeError(message) {
  setTranslationStatus(message, 'error');
  document.querySelector('#translate')?.scrollIntoView({behavior: 'smooth', block: 'start'});
}

function sourceEditedSinceApply() {
  if (!bridge) return false;
  const code = importEditor?.getValue() || state.importSource || '';
  if (!code.trim()) return false;
  return code.trim() !== appliedSource.trim();
}

function holdForSource() {
  if (!sourceEditedSinceApply()) return false;
  bridgeError('You edited the source. Read it as a plan, then Use this plan before leaving, so your edit is not lost.');
  return true;
}

function bridgeToVisual() {
  if (holdForSource()) return;
  const language = translation?.ok ? translation.to : state.translateTarget;
  // The plan panel is the source of truth. The target card is only a preview
  // until "Use this plan" replaces this plan.
  const planSource = source?.getValue() || state.source;
  const currentAst = parseAlgorithm(planSource);
  let nodes = null;
  let warnings = [];
  if (bridge?.nodes?.length && bridge.language === language && bridge.plan && bridge.plan.trim() === planSource.trim()) {
    // The plan did not change, so the original block tree comes back untouched.
    nodes = bridge.nodes;
  } else {
    const converted = planToBlocks(currentAst, language);
    if (!converted.ok) {
      bridgeError(converted.warnings[0] || 'Fix the plan before sending it to Visual Studio.');
      return;
    }
    nodes = converted.nodes;
    warnings = converted.warnings;
  }
  const code = generateAlgorithm(currentAst, language).lines.join('\n');
  try {
    saveStudioBridge({origin: 'algorithm', language, code, plan: planSource, nodes, name: bridge?.name || ''});
  } catch (error) {
    bridgeError(error.message);
    return;
  }
  if (warnings.length) setSaveState(warnings[0]);
  location.assign('./visualization.html?from=algorithm');
}

function seedTranslation() {
  if (state.legacyTranslation) {
    state.legacyTranslation = false;
    if (!state.importSource && !ast.errors.length) {
      state.importSource = generateAlgorithm(ast, 'javascript').lines.join('\n');
      state.importLanguage = 'javascript';
    } else if (/^\s*function\s+/.test(state.importSource) && state.importLanguage !== 'javascript') {
      // The previous studio could keep a generated JavaScript sample beside a
      // stale source-language selection. Align it once during migration.
      state.importLanguage = 'javascript';
    }
    state.translationSeeded = true;
    save();
    return;
  }
  if (state.translationSeeded) return;
  state.translationSeeded = true;
  if (!state.importSource && !ast.errors.length) {
    state.importSource = generateAlgorithm(ast, 'javascript').lines.join('\n');
    state.importLanguage = 'javascript';
  }
  save();
}

function wire() {
  refs.addPane?.addEventListener('click', addPane);
  refs.importSelect?.addEventListener('change', () => {
    state.importLanguage = refs.importSelect.value;
    save();
    mountImport();
    setImportStatus(`Ready to read ${languageName(state.importLanguage)}.`);
    resetTranslationPreview('Language changed. Read the source as a plan.');
  });
  refs.targetSelect?.addEventListener('change', () => {
    state.translateTarget = refs.targetSelect.value;
    save();
    runTranslation({apply: false});
  });
  // Reading a source is a preview. "Use this plan" is the one clear point
  // where the plan at the top of the page changes.
  refs.convertBase?.addEventListener('click', () => runTranslation({apply: false}));
  refs.clearImport?.addEventListener('click', () => {
    state.importSource = '';
    state.translationSeeded = true;
    save();
    mountImport();
    resetTranslationPreview('Paste an implementation to begin.');
    setImportStatus('Paste an implementation to begin.');
  });
  refs.useTranslation?.addEventListener('click', () => {
    if (translation?.ok) applyTranslation(translation, {reveal: true});
  });
  refs.backToPlan?.addEventListener('click', revealPlan);
  refs.toVisual?.addEventListener('click', bridgeToVisual);
  refs.toBlocks?.addEventListener('click', event => {
    event.preventDefault();
    bridgeToVisual();
  });
  refs.bridgeRead?.addEventListener('click', () => {
    if (!(importEditor?.getValue() || '').trim()) return;
    runTranslation({apply: true, reveal: true});
    if (!translation?.ok && refs.bridgeMeta) {
      refs.bridgeMeta.textContent = bridgeHeadline(bridge) + ' · only Function, Set variable, If, For each and Return steps read as a plan.';
    }
  });
  refs.bridgeBack?.addEventListener('click', () => {
    if (!bridge || holdForSource()) return;
    // The plan panel is the source of truth. Rebuild blocks from it so edits
    // made after reading the blocks are not lost.
    const planSource = source?.getValue() || state.source;
    const currentAst = parseAlgorithm(planSource);
    if (currentAst.errors.length) {
      setTranslationStatus('Fix the plan before returning to Visual Studio.', 'error');
      return;
    }
    const unchanged = bridge.plan && bridge.plan.trim() === planSource.trim() && bridge.nodes?.length;
    let nodes;
    let warnings = [];
    if (unchanged) {
      nodes = bridge.nodes;
    } else {
      const converted = planToBlocks(currentAst, bridge.language);
      if (!converted.ok) {
        setTranslationStatus(converted.warnings[0] || 'Fix the plan before returning to Visual Studio.', 'error');
        return;
      }
      nodes = converted.nodes;
      warnings = converted.warnings;
    }
    const code = generateAlgorithm(currentAst, bridge.language).lines.join('\n');
    try {
      saveStudioBridge({origin: 'algorithm', language: bridge.language, code, plan: planSource, nodes, name: bridge.name});
    } catch (error) {
      setTranslationStatus(error.message, 'error');
      return;
    }
    if (warnings.length) setSaveState(warnings[0]);
    location.assign('./visualization.html?from=algorithm');
  });
  refs.bridgeDismiss?.addEventListener('click', () => {
    if (refs.bridge) refs.bridge.hidden = true;
    bridge = null;
    clearStudioBridge();
    const url = new URL(location.href);
    url.searchParams.delete('from');
    history.replaceState(null, '', url);
  });
  refs.copyTranslation?.addEventListener('click', () => {
    if (translation?.ok) copyText(translation.code, refs.copyTranslation, 'Target copied');
  });
  refs.openTranslation?.addEventListener('click', () => {
    if (!translation?.ok) return;
    if (!state.outputs.some(item => item.lang === translation.to)) {
      if (state.outputs.length >= MAX_PANES) {
        setTranslationStatus(`The dual view already has ${MAX_PANES} panes. Remove one before adding ${languageName(translation.to)}.`, 'error');
        return;
      }
      state.outputs.push({lang: translation.to});
      save();
      mountPanes();
      analyze();
    }
    document.querySelector('#outputs')?.scrollIntoView({behavior: 'smooth', block: 'start'});
    setTranslationStatus(`${languageName(translation.to)} is now in the dual view.`, 'success');
  });
  refs.interpret?.addEventListener('click', () => {
    suggestionExample = matchExample(refs.idea?.value);
    if (refs.suggestion) refs.suggestion.textContent = suggestionExample?.plan || 'No matching example. Try “sum the positives”, “two-sum”, “count evens”, “count above”, or “balance signs”.';
    if (refs.approve) refs.approve.hidden = !suggestionExample;
  });
  refs.approve?.addEventListener('click', () => {
    if (suggestionExample) loadExample(suggestionExample);
    if (refs.approve) refs.approve.hidden = true;
    if (refs.suggestion) refs.suggestion.textContent = suggestionExample?.plan || '';
  });
}

function init() {
  source = createEditor('#pseudo', {
    language: 'pseudocode',
    surface: 'algorithm',
    minimal: true,
    label: 'Canonical pseudocode plan',
    value: state.source,
    autoIndent: true,
    onChange: value => {
      state.source = value;
      state.exampleId = '';
      save();
      analyze();
      // A preview belongs to the plan it was read from. An edit makes it stale,
      // so hide "Use this plan" instead of letting it revert the edit.
      if (translation && value !== translation.base) {
        resetTranslationPreview('Plan edited. Read the source as a plan to refresh the preview.');
      }
    }
  });
  ast = parseAlgorithm(source.getValue());

  renderExamples();
  mountPanes();
  bindPlanHighlight();
  seedTranslation();

  if (refs.importSelect) {
    for (const language of translatableLanguages) {
      refs.importSelect.add(new Option(languageName(language), language));
    }
    refs.importSelect.value = state.importLanguage;
  }
  if (refs.targetSelect) {
    for (const language of translatableLanguages) {
      refs.targetSelect.add(new Option(languageName(language), language));
    }
    refs.targetSelect.value = state.translateTarget;
  }

  mountImport();
  wire();
  analyze();

  runStage = mountAlgorithmStage(() => ast);
  analyze();
  runTranslation({apply: false});
  mountBridge();

  if (state.exampleId) {
    const example = exampleById(state.exampleId);
    if (example && refs.exampleNote) {
      refs.exampleNote.textContent = `${example.description} Try ${JSON.stringify(example.args)} → ${JSON.stringify(example.expected)}.`;
    }
  }
}

init();
