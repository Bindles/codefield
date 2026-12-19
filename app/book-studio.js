import { copyText } from './clipboard.js';
import { downloadBlob } from './download.js';
import {
  bookPackFileName,
  bookPackStats,
  exportBookPack,
  normalizeBookPack,
  readBookPack,
  toBookSlug,
  validateBookPack
} from '../sdk/book-pack/index.js';
import { ambientAssist, ambientStatus } from './ai-ambient.js';
import { GUIDE_CHAT_PROMPT, guideBuilderCost, guideBuilderNote, guideReaderStatus, resolveGuideBuilder } from './book-guide-ai.js';
import { isFreeOnlineModel } from './free-ai.js';
import { buildBookDraft } from './book-document.js';
import {
  buildAgentGuide,
  buildGuideEvidence,
  guideExercises,
  guideForChapter,
  localGuideForBook,
  localGuideReply
} from './book-agent.js';
import {
  createChapter,
  createCheckpointSection,
  createCodeSection,
  createProseSection,
  filterLibrary,
  moveChapter,
  moveSection,
  removeChapter,
  removeSection,
  searchBook
} from './book-editor-model.js';
import { labSections } from './book-code-lab-model.js';
import { createBookCodeLab } from './book-code-lab.js';
import { parseBookFile } from './book-parser.js';
import { renderMarkdown } from './markdown.js';
import { CODE_LANGUAGE_OPTIONS } from './code-languages.js';
import { bookEntitlement, canImportBooks } from './book-entitlement.js';
import {
  bookProgressPercent,
  isFrontMatterChapter,
  pruneBookProgress,
  readBookProgress,
  setLastChapter,
  toggleChapterProgress,
  toggleCheckpointProgress,
  writeBookProgress
} from './book-progress.js';
import {
  deleteBook,
  formatBookBytes,
  listBooks,
  loadBook,
  saveBook
} from './book-store.js';

const LANGUAGE_OPTIONS = CODE_LANGUAGE_OPTIONS;

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

const state = {
  library: [],
  book: null,
  record: null,
  chapterId: '',
  progress: null,
  importBusy: false,
  sourceFile: null,
  reviewDraft: null,
  reviewExcludedChapters: new Set(),
  reviewExcludedSections: new Set(),
  reviewAcknowledged: false,
  codeLab: null,
  lastLabSectionId: '',
  libraryQuery: '',
  bookQuery: '',
  importMode: 'standard',
  guideBusy: false,
  ambientInfo: null,
  readerGuideBuilder: null,
  guideResponse: '',
  guideActionBusy: false,
  settingsDraft: null,
  chapterDraft: null,
  proseDraft: null,
  toastTimer: 0
};

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function button(label, className = 'book-quiet-button') {
  const node = element('button', className, label);
  node.type = 'button';
  return node;
}

function languageLabel(id) {
  return LANGUAGE_OPTIONS.find(([key]) => key === id)?.[1] || id || 'Text';
}

function languageSelect(value, { className = '', label = 'Code language' } = {}) {
  const select = document.createElement('select');
  if (className) select.className = className;
  select.setAttribute('aria-label', label);
  const known = new Set(LANGUAGE_OPTIONS.map(([id]) => id));
  for (const [id, name] of LANGUAGE_OPTIONS) select.add(new Option(name, id));
  if (value && !known.has(value)) select.add(new Option(value, value));
  select.value = value || 'ruby';
  select.dataset.reviewLanguage = 'true';
  return select;
}

function fillLanguageSelect(select, value) {
  if (!select) return;
  select.replaceChildren();
  for (const [id, name] of LANGUAGE_OPTIONS) select.add(new Option(name, id));
  if (value && !LANGUAGE_OPTIONS.some(([id]) => id === value)) select.add(new Option(value, value));
  select.value = value || 'javascript';
}

function fillBookLanguageSelect(value) {
  fillLanguageSelect($('#book-review-language'), value);
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function showDialog(node, focusSelector) {
  if (!node || node.open) return;
  document.body.classList.add('book-dialog-open');
  node.showModal();
  requestAnimationFrame(() => node.querySelector(focusSelector)?.focus());
}

function closeDialog(node) {
  if (node?.open) node.close();
}

function syncBookProgress(book) {
  const stored = readBookProgress(book.id);
  const pruned = pruneBookProgress(book, stored);
  const changed = JSON.stringify(stored.completedChapters) !== JSON.stringify(pruned.completedChapters)
    || JSON.stringify(stored.completedCheckpoints) !== JSON.stringify(pruned.completedCheckpoints)
    || stored.lastChapterId !== pruned.lastChapterId;
  return changed ? writeBookProgress(book.id, pruned) : pruned;
}

function dialogProgressText(book, progress) {
  if (!book) return 'No progress recorded yet.';
  const safeProgress = pruneBookProgress(book, progress);
  const percent = bookProgressPercent(book, safeProgress);
  const chapters = book.chapters.filter(chapter => !isFrontMatterChapter(chapter));
  const doneChapters = chapters.filter(chapter => safeProgress.completedChapters.includes(chapter.id)).length;
  const doneCheckpoints = safeProgress.completedCheckpoints.length;
  const checkpointTotal = book.chapters.reduce((total, chapter) => total + chapter.sections.filter(section => section.type === 'checkpoint').length, 0);
  if (!doneChapters && !doneCheckpoints) return 'No progress recorded yet. Mark a chapter or exercise complete to begin.';
  return `${percent}% of chapters complete · ${doneChapters}/${chapters.length} chapters · ${doneCheckpoints}/${checkpointTotal} exercises.`;
}

function plural(count, singular, pluralForm = `${singular}s`) {
  return `${count} ${count === 1 ? singular : pluralForm}`;
}

function formatStats(stats) {
  return `${plural(stats.chapters, 'chapter')} · ${plural(stats.code, 'listing')} · ${plural(stats.checkpoints, 'exercise')}`;
}

function showToast(message, error = false) {
  const toast = $('#book-toast');
  if (!toast) return;
  clearTimeout(state.toastTimer);
  toast.textContent = message;
  toast.classList.toggle('is-error', error);
  toast.hidden = false;
  state.toastTimer = window.setTimeout(() => { toast.hidden = true; }, 4200);
}

function setButtonBusy(node, busy, label = 'Working…') {
  if (!node) return;
  if (busy) {
    node.dataset.idleLabel = node.textContent;
    node.textContent = label;
    node.disabled = true;
    node.classList.add('is-busy');
  } else {
    node.textContent = node.dataset.idleLabel || node.textContent;
    delete node.dataset.idleLabel;
    node.disabled = false;
    node.classList.remove('is-busy');
  }
}

function setView(name) {
  if (name === 'library' && state.codeLab?.isOpen() && state.codeLab.close() === false) return false;
  const views = { library: $('#book-library-view'), import: $('#book-import-view'), reader: $('#book-reader-view') };
  for (const [key, node] of Object.entries(views)) {
    if (node) node.hidden = key !== name;
  }
  // The reader is a focused workspace. Keep the marketing masthead out of the
  // scroll path so the current chapter and Code Lab rail start in view.
  document.body.classList.toggle('book-reading', name === 'reader');
  if (name === 'library') {
    state.book = null;
    state.record = null;
    state.chapterId = '';
    updateUrl(null);
  }
  window.scrollTo({ top: 0, behavior: 'instant' });
  return true;
}

function updateUrl(bookId) {
  try {
    const url = new URL(location.href);
    if (bookId) url.searchParams.set('book', bookId);
    else url.searchParams.delete('book');
    history.replaceState({}, '', url);
  } catch {}
}

function setImportStep(step) {
  const order = ['upload', 'extract', 'review'];
  const current = Math.max(0, order.indexOf(step));
  for (const node of $$('[data-import-step]')) {
    const index = order.indexOf(node.dataset.importStep);
    node.classList.toggle('is-active', index === current);
    node.classList.toggle('is-complete', index < current);
  }
}

function setImportProgress({ stage, loaded = 0, total = 0, fileName = '', size = 0, indeterminate = false } = {}) {
  const wrapper = $('#book-import-progress');
  const meter = $('#book-import-meter');
  const fill = $('#book-import-fill');
  const percent = $('#book-import-percent');
  const stageNode = $('#book-import-stage');
  const status = $('#book-import-status');
  if (!wrapper) return;
  wrapper.hidden = false;
  const value = total > 0 ? Math.min(100, Math.round((loaded / total) * 100)) : indeterminate ? 0 : 8;
  if (stageNode) stageNode.textContent = stage || 'READING';
  if (percent) percent.textContent = indeterminate ? '…' : `${value}%`;
  if (fill) fill.style.width = `${indeterminate ? 24 : value}%`;
  if (meter) {
    meter.setAttribute('aria-valuenow', String(indeterminate ? 0 : value));
    meter.classList.toggle('is-indeterminate', indeterminate);
  }
  if (status) status.textContent = stage === 'loading' ? 'Opening the document…' : stage === 'unpacking' ? 'Unpacking the EPUB…' : stage === 'reading' ? 'Finding chapters, prose, and code…' : 'Preparing the importer…';
  if (fileName) {
    const name = $('#book-import-file-name');
    const sizeNode = $('#book-import-file-size');
    if (name) name.textContent = fileName;
    if (sizeNode) sizeNode.textContent = size ? formatBookBytes(size) : '';
  }
}

function hideImportProgress() {
  const wrapper = $('#book-import-progress');
  if (wrapper) wrapper.hidden = true;
}

async function refreshLibrary({ preserveView = true } = {}) {
  try {
    state.library = await listBooks();
  } catch (error) {
    state.library = [];
    const empty = $('#book-library-empty');
    if (empty) {
      empty.hidden = false;
      $('.book-empty-glyph', empty).textContent = '!';
      $('h3', empty).textContent = 'The local library could not open';
      $('p', empty).textContent = error.message;
    }
    showToast(error.message, true);
  }
  const count = $('#book-library-count');
  if (count) count.textContent = String(state.library.length);
  renderLibrary();
  if (!preserveView && state.book) return;
}

function renderLibrary() {
  const grid = $('#book-library-grid');
  const empty = $('#book-library-empty');
  if (!grid || !empty) return;
  grid.replaceChildren();
  const visible = filterLibrary(state.library, state.libraryQuery);
  const noMatch = $('#book-library-no-match');
  const tools = $('.book-library-tools');
  const note = $('#book-library-search-note');
  if (tools) tools.hidden = !state.library.length;
  if (note) note.textContent = !state.library.length
    ? ''
    : visible.length === state.library.length
      ? plural(state.library.length, 'book')
      : `${visible.length} of ${state.library.length} books`;
  empty.hidden = state.library.length > 0;
  if (noMatch) noMatch.hidden = !state.library.length || visible.length > 0;
  grid.hidden = !visible.length;
  if (!state.library.length || !visible.length) return;
  for (const record of visible) {
    const book = record.book;
    const stats = bookPackStats(book);
    const progress = readBookProgress(book.id);
    const percent = bookProgressPercent(book, progress);
    const card = element('article', 'book-card');
    card.dataset.bookId = book.id;
    const cover = element('div', 'book-cover');
    cover.style.setProperty('--cover-seed', String(hashString(book.id || book.title) % 360));
    const coverTop = element('div', 'book-cover-top');
    coverTop.append(element('span', 'book-cover-mark', 'CF'), element('span', 'book-cover-lang', (book.language || 'book').toUpperCase()));
    cover.append(coverTop);
    const coverInitial = element('strong', 'book-cover-initial', (book.title || 'Book').replace(/[^\p{L}\p{N} ]/gu, '').split(/\s+/).filter(Boolean).slice(0, 2).map(word => word[0]).join('').toUpperCase() || 'BK');
    cover.append(coverInitial, element('span', 'book-cover-rule'));
    cover.append(element('small', 'book-cover-author', (book.authors || [])[0] || 'Private import'));
    card.append(cover);
    const body = element('div', 'book-card-body');
    const head = element('div', 'book-card-head');
    head.append(element('p', 'book-kicker', (book.language || 'book').toUpperCase()), element('span', 'book-card-date', record.savedAt ? new Date(record.savedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : ''));
    if (book.metadata?.guide) head.append(element('span', 'book-card-guide', '✦ GUIDE'));
    body.append(head);
    const title = element('h3', '', book.title || 'Untitled book');
    body.append(title);
    const author = element('p', 'book-card-author', (book.authors || []).join(', ') || 'Unknown author');
    body.append(author);
    body.append(element('p', 'book-card-stats', formatStats(stats)));
    const meterRow = element('div', 'book-card-progress');
    const meter = element('div', 'book-mini-meter');
    const fill = element('i');
    fill.style.width = `${percent}%`;
    meter.append(fill);
    meterRow.append(meter, element('span', '', percent ? `${percent}%` : 'Not started'));
    body.append(meterRow);
    const actions = element('div', 'book-card-actions');
    const open = button('Open', 'book-button book-button--primary');
    open.addEventListener('click', () => openBook(book.id));
    const exportNode = button('Export');
    exportNode.addEventListener('click', () => downloadBook(book));
    const remove = button('Delete', 'book-quiet-button book-quiet-button--danger');
    remove.addEventListener('click', () => removeBook(book));
    actions.append(open, exportNode, remove);
    body.append(actions);
    card.append(body);
    grid.append(card);
  }
}

function hashString(value) {
  let hash = 2166136261;
  for (const char of String(value || '')) {
    hash ^= char.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash);
}

function resetAgentPanel() {
  state.guideBusy = false;
  state.ambientInfo = null;
  state.guideResponse = '';
  const plan = $('#book-agent-plan');
  if (plan) {
    plan.hidden = true;
    plan.replaceChildren();
  }
  const status = $('#book-agent-status');
  if (status) status.textContent = 'Build a guide, or choose agent-guided import before dropping the file.';
  const badge = $('#book-agent-badge');
  if (badge) {
    badge.textContent = 'Not built';
    badge.className = 'book-agent-badge';
  }
  const remove = $('#book-agent-remove');
  if (remove) remove.hidden = true;
  const build = $('#book-agent-build');
  if (build) {
    build.disabled = false;
    build.classList.remove('is-busy');
    build.innerHTML = '<span aria-hidden="true">✦</span> Build study guide';
  }
}

function updateImportModeUI() {
  const guided = state.importMode === 'guided';
  $$('[data-import-mode]').forEach(node => {
    const active = node.dataset.importMode === state.importMode;
    node.classList.toggle('is-active', active);
    node.setAttribute('aria-pressed', String(active));
  });
  const note = $('#book-import-mode-note');
  if (note) {
    note.textContent = guided
      ? 'The agent builds a chapter-by-chapter guide after extraction. The extracted book is never rewritten.'
      : 'Standard import extracts the book without a model. You can add a guide in the review.';
  }
  const nudge = $('#book-ai-nudge');
  if (nudge && guided) nudge.hidden = true;
  void refreshGuideUi();
}

function updateProviderNote() {
  const note = $('#book-provider-note');
  if (note) note.textContent = guideBuilderNote($('#book-provider')?.value || 'free');
  const keyLabel = $('#book-key-label');
  if (keyLabel) keyLabel.hidden = ($('#book-provider')?.value || 'free') !== 'gemini';
}

let guideUiSeq = 0;

/** Resolve the current provider choice with a fresh server status. */
async function resolveGuideChoice() {
  const choice = $('#book-provider')?.value || 'free';
  const key = $('#book-provider-key')?.value.trim() || '';
  const server = choice === 'auto' || choice === 'ambient' ? await refreshGuideAgentInfo() : null;
  return {
    choice,
    key,
    server,
    builder: resolveGuideBuilder({ choice, serverReady: Boolean(server?.ready), online: navigator.onLine, hasKey: Boolean(key) })
  };
}

/** Render the resolved builder, its cost and the nudge for every import surface. */
async function refreshGuideUi(resolved = null) {
  const nudge = $('#book-ai-nudge');
  if (!nudge && !$('#book-import-mode-note')) return;
  const seq = ++guideUiSeq;
  const { builder, server } = resolved || await resolveGuideChoice();
  if (seq !== guideUiSeq) return;
  const cost = guideBuilderCost(builder, { serverModel: server?.model || '' });
  const costNode = $('#book-agent-cost');
  if (costNode) {
    costNode.hidden = !cost || !state.reviewDraft;
    costNode.textContent = cost;
  }
  const note = $('#book-import-mode-note');
  if (note && state.importMode === 'guided') {
    const who = builder === 'free' ? 'free public AI (public and rate-limited)'
      : builder === 'ambient' ? 'server AI'
      : builder === 'gemini' ? 'Gemini with your key'
      : 'the local guide';
    note.textContent = `The agent builds a chapter-by-chapter guide after extraction with ${who}. The extracted book is never rewritten.`;
  }
  if (!nudge) return;
  const show = state.importMode === 'standard' && !state.reviewDraft && !state.importBusy && (builder === 'free' || builder === 'ambient');
  nudge.hidden = !show;
  if (!show) return;
  nudge.dataset.builder = builder;
  const title = $('#book-ai-nudge-title');
  const text = $('#book-ai-nudge-text');
  if (title) title.textContent = builder === 'ambient'
    ? `Server AI is ready${server?.model ? ` · ${server.model}` : ''}.`
    : 'Free AI is ready · no key.';
  if (text) text.textContent = builder === 'ambient'
    ? 'Add a study guide with goals, checks and practice. The book text stays unchanged.'
    : 'Add a study guide with goals, checks and practice. Excerpts go to a public, rate-limited service; the book text stays unchanged.';
}

function setImportMode(mode, { autoBuild = false } = {}) {
  state.importMode = mode === 'guided' ? 'guided' : 'standard';
  updateImportModeUI();
  if (autoBuild && state.importMode === 'guided' && state.reviewDraft && !state.reviewDraft.metadata?.guide) {
    void buildReviewGuide();
  }
}

/** One keyless request to the free public services. No browser key, no cookies. */
async function askFreeModel(messages, signal = null) {
  const { askFree } = await import('./free-ai-rotate.js');
  return askFree(messages, { timeoutMs: 25000, totalMs: 90000, signal });
}

/** Optional metadata-only run hook for the experimental AI work view. */
function guideWorkHook() {
  const hook = globalThis.__codefieldAiWork;
  if (!hook || hook.enabled !== true) return null;
  const emit = typeof hook.emit === 'function' ? hook.emit : null;
  return emit ? { emit } : null;
}

async function createGuideWorkflow(book) {
  const hook = guideWorkHook();
  if (!hook) return null;
  const { createBookGuideWorkflow } = await import('./ai-run-workflow.js');
  return createBookGuideWorkflow({ book, onEvent: event => hook.emit(event) });
}

/** The reader question in flight, so closing the guide dialog can stop it. */
let guideRequest = null;

/** Shared by the import review and the reader. One request, one strict guide. */
async function requestGuide(book, resolved = null, onProgress = null) {
  const { choice, key, builder } = resolved || await resolveGuideChoice();
  const local = (message, failedModel = false) => ({
    guide: localGuideForBook(book),
    message,
    agent: false,
    ...(failedModel ? { failedModel: true } : {})
  });
  if (builder === 'local') {
    const message = choice === 'gemini' && !key
      ? 'Your local guide is ready. No excerpts left this device.'
      : choice === 'ambient'
        ? 'No server model is ready. A local guide is ready; start a model or choose Free public AI to build an agent guide.'
        : !navigator.onLine
          ? 'You are offline. A local guide is ready; reconnect to use free public AI.'
          : 'A local guide is ready. No model was needed.';
    return local(message, choice === 'ambient' || (choice === 'free' && !navigator.onLine));
  }
  if (builder === 'gemini') {
    try {
      const { askModel } = await import('./ai-client.js');
      const guide = await buildAgentGuide(book, async messages => {
        const answer = await askModel({
          provider: 'gemini', key, signal: AbortSignal.timeout(60000), maxOutputTokens: 8192,
          messages
        });
        return { text: answer, model: 'Gemini' };
      }, { model: 'Gemini', onProgress });
      const total = book.chapters?.length || guide.chapters.length;
      const agentChapters = Number(guide.agentChapters) || 0;
      if (!agentChapters) return local('Gemini returned no chapter guide. A local guide is ready.', true);
      const partial = guide.partial || agentChapters < total;
      const message = partial
        ? `Gemini guide ready for ${agentChapters} of ${total} chapters; the rest are local.`
        : 'Gemini guide ready.';
      return { guide, message, agent: true, ...(partial ? { partial: true } : {}) };
    } catch {
      return local('Gemini was unavailable or returned an incomplete guide. A local guide is ready.', true);
    }
  }
  if (builder === 'free') {
    try {
      const guide = await buildAgentGuide(book, async messages => {
        const result = await askFreeModel(messages);
        return { text: result.text, model: result.model };
      }, { onProgress });
      const total = book.chapters?.length || guide.chapters.length;
      const agentChapters = Number(guide.agentChapters) || 0;
      if (!agentChapters) return local('Free public AI returned no chapter guide. A local guide is ready.', true);
      const partial = guide.partial || agentChapters < total;
      const message = partial
        ? `Free public guide ready from ${guide.model || 'free public AI'} for ${agentChapters} of ${total} chapters; the rest are local.`
        : `Free public guide ready from ${guide.model || 'free public AI'}.`;
      return { guide, message, agent: true, ...(partial ? { partial: true } : {}) };
    } catch (error) {
      return local(`Free public AI could not finish (${error?.message || 'unknown error'}). A local guide is ready; try again later or use a server model.`, true);
    }
  }
  try {
    const question = 'Build a study guide for this imported book. Use only the supplied chapter ids. Return only a JSON object with overview, promise, level, goals, chapters, and nextSteps.';
    const guide = await buildAgentGuide(book, async (messages, subBook) => {
      const context = buildGuideEvidence(subBook);
      let result;
      try {
        result = await ambientAssist('book-plan', { question, context, level: 'guided' });
      } catch (error) {
        // A browser tab can be newer than the running local server. The generic
        // chat task keeps guided import usable until the server is restarted.
        if (!/Unknown ambient task/i.test(error?.message || '')) throw error;
        result = await ambientAssist('chat', { question, context, level: 'guided' });
      }
      return { text: result.text, model: result.model };
    }, { onProgress });
    const total = book.chapters?.length || guide.chapters.length;
    const agentChapters = Number(guide.agentChapters) || 0;
    if (!agentChapters) return local('The agent returned no chapter guide. A local guide is ready.', true);
    const partial = guide.partial || agentChapters < total;
    return {
      guide,
      message: partial
        ? `Agent guide ready${guide.model ? ` from ${guide.model}` : ''} for ${agentChapters} of ${total} chapters; the rest are local.`
        : `Agent guide ready${guide.model ? ` from ${guide.model}` : ''}.`,
      agent: true,
      ...(partial ? { partial: true } : {})
    };
  } catch (error) {
    return local(`The agent could not finish (${error?.message || 'unknown error'}). A local guide is ready; you can rebuild it later.`, true);
  }
}

async function buildReviewGuide() {
  const draft = state.reviewDraft;
  if (!draft || state.guideBusy) return;
  state.guideBusy = true;
  const build = $('#book-agent-build');
  const status = $('#book-agent-status');
  setButtonBusy(build, true, 'Building guide…');
  if (status) status.textContent = state.importMode === 'guided' ? 'Reading the chapter map and shaping a path…' : 'Building a study guide…';
  updateSaveImportState();
  let workflow = null;
  try {
    workflow = await createGuideWorkflow(draft);
    workflow?.read();
    const resolved = await resolveGuideChoice();
    if (state.reviewDraft !== draft) {
      workflow?.finish({ status: 'cancelled', summary: 'Guide build cancelled.' });
      return;
    }
    await refreshGuideUi(resolved);
    workflow?.request({ summary: `Build a guide with ${resolved.builder}.` });
    const result = await requestGuide(draft, resolved, (done, total) => {
      if (status) status.textContent = total > 1 ? `Building guide ${done} of ${total}…` : 'Building a study guide…';
    });
    if (state.reviewDraft !== draft) {
      workflow?.finish({ status: 'cancelled', summary: 'Guide build cancelled.' });
      return;
    }
    draft.metadata = { ...(draft.metadata || {}), guide: result.guide };
    workflow?.write(result.guide);
    workflow?.finish({ summary: result.agent ? 'Study guide ready.' : 'Local study guide ready.' });
    refreshReviewStats();
    renderAgentPlan(`${result.message} Review the plan, then save the book.`);
  } catch (error) {
    workflow?.fail('The guide build failed.');
    throw error;
  } finally {
    state.guideBusy = false;
    setButtonBusy(build, false);
    if (build) build.innerHTML = '<span aria-hidden="true">✦</span> Rebuild study guide';
    updateSaveImportState();
  }
}

function removeReviewGuide() {
  const draft = state.reviewDraft;
  if (!draft?.metadata?.guide) return;
  delete draft.metadata.guide;
  renderAgentPlan('Guide removed. The extracted book is unchanged.');
  updateSaveImportState();
}

function renderAgentPlan(message = '') {
  const draft = state.reviewDraft;
  const plan = $('#book-agent-plan');
  const status = $('#book-agent-status');
  const badge = $('#book-agent-badge');
  const remove = $('#book-agent-remove');
  const build = $('#book-agent-build');
  if (!plan) return;
  const guide = draft?.metadata?.guide;
  if (!guide) {
    plan.hidden = true;
    plan.replaceChildren();
    if (badge) {
      badge.textContent = 'Not built';
      badge.className = 'book-agent-badge';
    }
    if (remove) remove.hidden = true;
    if (build) build.innerHTML = '<span aria-hidden="true">✦</span> Build study guide';
    if (status) status.textContent = message || 'Build a guide, or choose agent-guided import before dropping the file.';
    void refreshGuideUi();
    return;
  }
  plan.replaceChildren();
  plan.hidden = false;
  if (badge) {
    badge.textContent = guide.source === 'agent' ? 'Agent guide' : 'Local guide';
    badge.className = `book-agent-badge ${guide.source === 'agent' ? 'is-agent' : 'is-local'}`;
  }
  if (remove) remove.hidden = false;
  if (build) build.innerHTML = '<span aria-hidden="true">✦</span> Rebuild study guide';
  if (status) {
    status.textContent = message || (guide.source === 'agent'
      ? 'Agent guide ready. Review the plan, then save the book.'
      : 'Local guide ready. Rebuild with free public AI, a server model, or Gemini for agent guidance.');
  }
  void refreshGuideUi();
  const overview = element('div', 'book-agent-plan-overview');
  overview.append(element('strong', '', 'THE PLAN'), element('p', '', guide.overview));
  if (guide.promise) overview.append(element('p', '', guide.promise));
  plan.append(overview);
  if (guide.goals?.length) {
    const goals = document.createElement('ul');
    for (const goal of guide.goals) goals.append(element('li', '', goal));
    plan.append(goals);
  }
  const chapters = element('div', 'book-agent-plan-chapters');
  for (const chapter of draft.chapters) {
    const entry = guideForChapter(guide, chapter.id);
    if (!entry) continue;
    const details = document.createElement('details');
    details.append(element('summary', '', `${String(chapter.number).padStart(2, '0')} · ${chapter.title}`));
    const body = element('div', 'book-agent-plan-detail');
    body.append(element('p', '', entry.focus));
    if (entry.objectives?.length) {
      const list = document.createElement('ul');
      for (const objective of entry.objectives) list.append(element('li', '', objective));
      body.append(list);
    }
    if (entry.question) body.append(element('small', '', `Check: ${entry.question}`));
    details.append(body);
    chapters.append(details);
  }
  plan.append(chapters);
  plan.append(element('p', 'book-agent-guide-note', 'The guide is saved with the book. It adds a learning path; it never changes the extracted text.'));
}

function resetImport() {
  state.importBusy = false;
  state.sourceFile = null;
  state.reviewDraft = null;
  state.reviewExcludedChapters = new Set();
  state.reviewExcludedSections = new Set();
  state.reviewAcknowledged = false;
  resetAgentPanel();
  hideImportProgress();
  const review = $('#book-review');
  if (review) review.hidden = true;
  const drop = $('#book-dropzone');
  if (drop) drop.hidden = false;
  const error = $('#book-import-error');
  if (error) error.textContent = '';
  const topError = $('#book-import-error-top');
  if (topError) topError.textContent = '';
  const file = $('#book-file');
  if (file) file.value = '';
  setImportStep('upload');
}

function openImport(mode = 'standard') {
  if (!canImportBooks()) {
    showToast('Book Studio is not available in this build.', true);
    return;
  }
  setView('import');
  resetImport();
  setImportMode(mode);
  const drop = $('#book-dropzone');
  if (drop) drop.focus({ preventScroll: true });
  updateUrl(null);
  $('#book-import-view')?.scrollIntoView({ block: 'start' });
}

async function handleBookFile(file) {
  if (!file || state.importBusy) return;
  if (!canImportBooks()) {
    showToast('Book Studio is not available in this build.', true);
    return;
  }
  state.importBusy = true;
  const extension = String(file.name || '').toLowerCase().split('.').pop();
  const sharedPack = extension === 'json' || file.type === 'application/json';
  // A shared Book Pack is editable content, not a source book. Keep the source
  // Blob only when the user supplied the PDF/EPUB itself.
  state.sourceFile = sharedPack ? null : file;
  state.reviewDraft = null;
  setImportStep('extract');
  const drop = $('#book-dropzone');
  if (drop) drop.hidden = true;
  const review = $('#book-review');
  if (review) review.hidden = true;
  const error = $('#book-import-error');
  if (error) error.textContent = '';
  const topError = $('#book-import-error-top');
  if (topError) topError.textContent = '';
  setImportProgress({ stage: 'loading', fileName: file.name, size: file.size, indeterminate: true });
  try {
    let draft;
    if (sharedPack) {
      setImportProgress({ stage: 'reading', fileName: file.name, size: file.size, indeterminate: true });
      draft = readBookPack(await file.text());
    } else {
      const document = await parseBookFile(file, {
        onProgress: progress => setImportProgress({ ...progress, fileName: file.name, size: file.size })
      });
      draft = normalizeBookPack(buildBookDraft(document));
    }
    setImportStep('review');
    setImportProgress({ stage: 'review', loaded: 100, total: 100, fileName: file.name, size: file.size });
    state.reviewDraft = draft;
    state.reviewExcludedChapters = new Set();
    state.reviewExcludedSections = new Set();
    state.reviewAcknowledged = false;
    renderReview();
    hideImportProgress();
    void refreshGuideUi();
    if (state.importMode === 'guided') void buildReviewGuide();
  } catch (caught) {
    state.importBusy = false;
    state.sourceFile = null;
    hideImportProgress();
    if (drop) drop.hidden = false;
    setImportStep('upload');
    const message = caught?.message || 'That book could not be read.';
    if (error) error.textContent = message;
    if (topError) topError.textContent = message;
    showToast(message, true);
  }
}

function filteredReviewPack() {
  const draft = state.reviewDraft;
  if (!draft) return null;
  const copy = JSON.parse(JSON.stringify(draft));
  copy.chapters = copy.chapters
    .filter(chapter => !state.reviewExcludedChapters.has(chapter.id))
    .map(chapter => ({
      ...chapter,
      sections: chapter.sections.filter(section => !state.reviewExcludedSections.has(section.id))
    }))
    .filter(chapter => chapter.sections.length);
  if (copy.metadata?.guide) {
    const chapterIds = new Set(copy.chapters.map(chapter => chapter.id));
    copy.metadata.guide = {
      ...copy.metadata.guide,
      chapters: (copy.metadata.guide.chapters || []).filter(entry => chapterIds.has(entry.chapterId))
    };
  }
  return copy.metadata?.guide && $('#book-guide-exercises')?.checked ? guideExercises(copy) : copy;
}

function refreshReviewStats() {
  const statsNode = $('#book-review-stats');
  if (!statsNode) return;
  const pack = filteredReviewPack();
  const stats = bookPackStats(pack || {});
  statsNode.replaceChildren();
  for (const [label, value] of [['chapters', stats.chapters], ['listings', stats.code], ['exercises', stats.checkpoints]]) {
    const item = element('div', 'book-review-stat');
    item.append(element('strong', '', String(value)), element('span', '', label));
    statsNode.append(item);
  }
}

function reviewSectionsMarkup(chapter) {
  const wrapper = element('div', 'book-review-sections');
  for (const section of chapter.sections) {
    const row = element('div', 'book-review-section');
    row.dataset.sectionId = section.id;
    row.classList.toggle('is-excluded', state.reviewExcludedSections.has(section.id));
    const check = document.createElement('input');
    check.type = 'checkbox';
    check.checked = !state.reviewExcludedSections.has(section.id);
    check.dataset.reviewSection = section.id;
    check.setAttribute('aria-label', `Include ${section.type} section`);
    row.append(check);
    const copy = element('div', 'book-review-section-copy');
    const badgeClass = { prose: 'book-type-badge--prose', code: 'book-type-badge--code', checkpoint: 'book-type-badge--checkpoint' }[section.type] || 'book-type-badge--prose';
    const badge = element('span', `book-type-badge ${badgeClass}`, section.type === 'checkpoint' ? 'EXERCISE' : section.type.toUpperCase());
    copy.append(badge);
    const title = element('strong', '', section.caption || section.title || (section.type === 'checkpoint' ? 'Exercise' : section.type === 'code' ? 'Code listing' : 'Prose'));
    copy.append(title);
    const preview = section.type === 'code' ? section.code : section.type === 'checkpoint' ? section.prompt : section.text;
    if (preview) copy.append(element('small', '', String(preview).replace(/\s+/g, ' ').slice(0, 190)));
    row.append(copy);
    const controls = element('div', 'book-review-controls');
    if (section.type === 'code') {
      const languageChoice = languageSelect(section.language, { className: 'book-language-select', label: 'Code language' });
      languageChoice.addEventListener('change', event => { section.language = event.target.value; });
      controls.append(languageChoice);
      const runnable = document.createElement('label');
      runnable.className = 'book-check-label';
      const runCheck = document.createElement('input');
      runCheck.type = 'checkbox';
      runCheck.checked = section.runnable === true;
      runCheck.dataset.reviewRunnable = section.id;
      runnable.append(runCheck, document.createTextNode('runnable'));
      controls.append(runnable);
      runCheck.addEventListener('change', event => { section.runnable = event.target.checked; });
    } else if (section.type === 'checkpoint') {
      controls.append(element('span', 'book-review-manual', section.verification === 'output' ? 'checks output' : 'manual'));
    }
    row.append(controls);
    wrapper.append(row);
  }
  return wrapper;
}

function renderReview() {
  const draft = state.reviewDraft;
  const review = $('#book-review');
  if (!draft || !review) return;
  review.hidden = false;
  const titleInput = $('#book-review-title');
  const authorInput = $('#book-review-author');
  if (titleInput) titleInput.value = draft.title || '';
  if (authorInput) authorInput.value = (draft.authors || []).join(', ');
  fillBookLanguageSelect(draft.language);
  refreshReviewStats();
  const list = $('#book-review-list');
  if (!list) return;
  list.replaceChildren();
  for (const chapter of draft.chapters) {
    const card = element('article', 'book-review-chapter');
    card.dataset.chapterId = chapter.id;
    card.classList.toggle('is-excluded', state.reviewExcludedChapters.has(chapter.id));
    const head = element('div', 'book-review-chapter-head');
    const includeLabel = document.createElement('label');
    includeLabel.className = 'book-review-include';
    const include = document.createElement('input');
    include.type = 'checkbox';
    include.checked = !state.reviewExcludedChapters.has(chapter.id);
    include.dataset.reviewChapter = chapter.id;
    include.setAttribute('aria-label', `Include ${chapter.title}`);
    includeLabel.append(include, element('span', 'book-review-include-box'));
    head.append(includeLabel);
    const copy = element('div', 'book-review-chapter-copy');
    copy.append(element('p', 'book-kicker', isFrontMatterChapter(chapter) ? 'FRONT MATTER' : `CHAPTER ${chapter.number}`));
    const input = document.createElement('input');
    input.type = 'text';
    input.value = chapter.title;
    input.className = 'book-review-chapter-title';
    input.dataset.reviewTitle = chapter.id;
    input.setAttribute('aria-label', 'Chapter title');
    copy.append(input);
    const chapterStats = `${plural(chapter.sections.length, 'section')} · ${plural(chapter.sections.filter(section => section.type === 'code').length, 'listing')} · ${plural(chapter.sections.filter(section => section.type === 'checkpoint').length, 'exercise')}`;
    copy.append(element('small', '', chapterStats));
    head.append(copy);
    const toggle = button('View sections', 'book-quiet-button book-review-toggle');
    toggle.setAttribute('aria-expanded', 'false');
    head.append(toggle);
    card.append(head);
    const sections = reviewSectionsMarkup(chapter);
    sections.hidden = true;
    card.append(sections);
    toggle.addEventListener('click', () => {
      sections.hidden = !sections.hidden;
      toggle.setAttribute('aria-expanded', String(!sections.hidden));
      toggle.textContent = sections.hidden ? 'View sections' : 'Hide sections';
    });
    list.append(card);
  }
  const ack = $('#book-review-ack');
  if (ack) ack.checked = state.reviewAcknowledged;
  renderAgentPlan();
  updateSaveImportState();
}

function updateSaveImportState() {
  const save = $('#book-save-import');
  if (!save) return;
  const pack = filteredReviewPack();
  const stats = bookPackStats(pack || {});
  save.disabled = !state.reviewAcknowledged || !stats.sections || state.guideBusy;
}

async function saveImport() {
  if (!state.reviewDraft || !state.reviewAcknowledged) return;
  if (state.guideBusy) {
    showToast('Wait for the guide to finish, then save.', true);
    return;
  }
  const errorNode = $('#book-import-error');
  if (errorNode) errorNode.textContent = '';
  const pack = filteredReviewPack();
  if (!pack || !pack.chapters.length) {
    if (errorNode) errorNode.textContent = 'Keep at least one chapter and one section before saving.';
    return;
  }
  const titleInput = $('#book-review-title');
  const authorInput = $('#book-review-author');
  const languageInput = $('#book-review-language');
  pack.title = titleInput?.value.trim() || pack.title;
  pack.authors = (authorInput?.value || '').split(',').map(value => value.trim()).filter(Boolean);
  pack.language = languageInput?.value || pack.language;
  pack.id = uniqueBookId(toBookSlug(pack.title || pack.id, 'book'));
  pack.source = {
    ...pack.source,
    fileName: state.sourceFile?.name || pack.source?.fileName || '',
    title: pack.title,
    author: pack.authors[0] || '',
    format: ['pdf', 'epub'].includes(pack.source?.format) ? pack.source.format : 'manual',
    rights: 'private',
    importedAt: new Date().toISOString()
  };
  let normalized;
  try {
    normalized = normalizeBookPack(pack);
  } catch (caught) {
    if (errorNode) errorNode.textContent = caught.message;
    return;
  }
  const validation = validateBookPack(normalized);
  if (!validation.ok) {
    if (errorNode) errorNode.textContent = validation.issues[0]?.message || 'The book could not be valid: check chapter and section ids.';
    return;
  }
  const save = $('#book-save-import');
  setButtonBusy(save, true, 'Saving locally…');
  try {
    await saveBook(normalized, state.sourceFile);
    await refreshLibrary();
    showToast('Book saved on this device.');
    state.importBusy = false;
    state.reviewDraft = null;
    state.sourceFile = null;
    await openBook(normalized.id);
  } catch (caught) {
    if (errorNode) errorNode.textContent = caught?.message || 'The book could not be saved.';
    showToast('Could not save the book locally.', true);
  } finally {
    setButtonBusy(save, false);
  }
}

function uniqueBookId(base) {
  let id = base;
  let number = 2;
  const existing = new Set(state.library.map(record => record.book.id));
  while (existing.has(id)) {
    id = `${base}-${number}`;
    number += 1;
  }
  return id;
}

async function openBook(id) {
  try {
    const record = await loadBook(id);
    if (!record) {
      showToast('That book is not in this library anymore.', true);
      setView('library');
      return;
    }
    if (state.codeLab?.isOpen() && state.codeLab.close() === false) return;
    state.book = normalizeBookPack(record.book);
    state.record = record;
    state.sourceFile = record.sourceFile || null;
    state.bookQuery = '';
    state.ambientInfo = null;
    state.readerGuideBuilder = null;
    state.guideResponse = '';
    const searchInput = $('#book-search');
    if (searchInput) searchInput.value = '';
    state.progress = syncBookProgress(state.book);
    const savedChapter = state.progress.lastChapterId;
    state.chapterId = state.book.chapters.some(chapter => chapter.id === savedChapter) ? savedChapter : state.book.chapters[0]?.id || '';
    const requestedLab = new URLSearchParams(location.search).get('lab');
    const labSection = requestedLab ? findSection(requestedLab) : null;
    if (labSection) {
      state.chapterId = labSection.chapter.id;
      state.progress = setLastChapter(state.book.id, labSection.chapter.id);
    }
    setView('reader');
    updateUrl(state.book.id);
    renderReader();
    if (labSection) {
      const url = new URL(location.href);
      url.searchParams.delete('lab');
      history.replaceState({}, '', url);
      openCodeLab(labSection.section.id);
    } else {
      $('#book-chapter')?.focus({ preventScroll: true });
    }
  } catch (caught) {
    showToast(caught?.message || 'Could not open that book.', true);
    setView('library');
  }
}

function currentChapter() {
  return state.book?.chapters.find(chapter => chapter.id === state.chapterId) || state.book?.chapters[0] || null;
}

function renderReaderLabRail(entries) {
  const note = $('#book-reader-lab-note');
  const open = $('#book-reader-lab-open');
  const list = $('#book-reader-lab-list');
  if (note) {
    note.textContent = entries.length
      ? `${plural(entries.length, 'code item')} in this chapter. Open one to run, trace, and inspect it.`
      : 'This chapter has no code or exercises to run yet.';
  }
  if (open) {
    open.hidden = !entries.length;
    open.disabled = !entries.length;
  }
  if (!list) return;
  list.replaceChildren();
  for (const entry of entries) {
    const item = button('', 'book-reader-lab-item');
    item.dataset.codeLabSection = entry.id;
    item.append(element('span', 'book-reader-lab-item-type', entry.type === 'checkpoint' ? 'EXERCISE' : 'LISTING'));
    const label = entry.type === 'checkpoint'
      ? (entry.prompt || 'Exercise')
      : (entry.caption || 'Code listing');
    item.append(element('strong', '', label));
    const meta = [entry.language ? languageLabel(entry.language) : '', entry.source?.page ? `page ${entry.source.page}` : ''].filter(Boolean).join(' · ');
    if (meta) item.append(element('small', '', meta));
    list.append(item);
  }
}

const SEARCH_TYPE_LABEL = { chapter: 'CHAPTER', prose: 'PROSE', code: 'LISTING', checkpoint: 'EXERCISE' };

function resetBookSearch() {
  state.bookQuery = '';
  const input = $('#book-search');
  if (input) input.value = '';
  renderBookSearch();
}

function renderBookSearch() {
  const host = $('#book-search-results');
  const nav = $('#book-chapter-nav');
  const clear = $('#book-search-clear');
  const input = $('#book-search');
  if (!host || !nav) return;
  const query = String(state.bookQuery || '').trim();
  if (clear) clear.hidden = !query;
  if (!query) {
    host.hidden = true;
    host.replaceChildren();
    nav.hidden = false;
    if (input) input.setAttribute('aria-expanded', 'false');
    return;
  }
  const results = searchBook(state.book, query, { limit: 20 });
  host.replaceChildren();
  host.hidden = false;
  nav.hidden = true;
  if (!results.length) {
    host.append(element('p', 'book-search-empty', `No matches for “${query}”.`));
    return;
  }
  for (const result of results) {
    const item = button('', 'book-search-result');
    item.append(element('small', '', `${SEARCH_TYPE_LABEL[result.type] || 'SECTION'} · ${result.chapterTitle}`));
    item.append(element('strong', '', result.label));
    if (result.snippet) item.append(element('span', '', result.snippet));
    item.addEventListener('click', () => {
      if (!confirmDiscardProseDraft()) return;
      resetBookSearch();
      selectChapter(result.chapterId);
      if (result.sectionId) {
        const target = document.getElementById(`section-${cssEscape(result.sectionId)}`);
        if (target) {
          target.scrollIntoView({ behavior: 'smooth', block: 'center' });
          target.classList.add('book-search-target');
          setTimeout(() => target.classList.remove('book-search-target'), 1900);
        }
      }
    });
    host.append(item);
  }
  host.setAttribute('aria-label', `${results.length} search results`);
  if (input) input.setAttribute('aria-expanded', 'true');
}

function renderReader() {
  const book = state.book;
  if (!book) return;
  const chapterEntries = labSections(currentChapter());
  const labButton = $('#book-reader-code-lab');
  if (labButton) {
    labButton.hidden = !chapterEntries.length;
    labButton.disabled = !chapterEntries.length;
  }
  renderReaderLabRail(chapterEntries);
  const progress = state.progress || readBookProgress(book.id);
  const percent = bookProgressPercent(book, progress);
  const progressChapters = book.chapters.filter(chapter => !isFrontMatterChapter(chapter));
  const progressTotal = progressChapters.length || book.chapters.length;
  const progressDone = progressChapters.filter(chapter => progress.completedChapters.includes(chapter.id)).length;
  const title = $('#book-reader-title');
  if (title) title.textContent = book.title;
  const kicker = $('#book-reader-kicker');
  if (kicker) kicker.textContent = `BOOK · ${(book.language || 'TEXT').toUpperCase()}`;
  const byline = $('#book-reader-byline');
  if (byline) byline.textContent = (book.authors || []).join(', ') || 'Private import';
  const label = $('#book-reader-progress-label');
  if (label) label.textContent = `${progressDone}/${progressTotal} chapters · ${percent}%`;
  const railLabel = $('#book-rail-progress');
  if (railLabel) railLabel.textContent = `${percent}%`;
  const meter = $('#book-rail-meter-fill');
  if (meter) meter.style.width = `${percent}%`;
  const guideButton = $('#book-guide-open');
  if (guideButton) guideButton.hidden = !book.metadata?.guide;
  renderChapterNav();
  renderBookSearch();
  renderChapter();
  if ($('#book-guide-dialog')?.open) renderGuideDialog();
}

function currentGuide() {
  return state.book?.metadata?.guide || null;
}

function guideEntryForCurrentChapter(guide) {
  const chapter = currentChapter();
  if (!chapter) return null;
  const entry = guideForChapter(guide, chapter.id);
  if (entry) return entry;
  const fallback = localGuideForBook({ ...state.book, chapters: [chapter] }).chapters[0];
  return fallback || null;
}

function renderGuideDialog({ resetResponse = false } = {}) {
  const guide = currentGuide();
  const chapter = currentChapter();
  if (!guide || !chapter) return;
  const entry = guideEntryForCurrentChapter(guide);
  $('#book-guide-title').textContent = `${state.book.title} · guide`;
  $('#book-guide-source').textContent = guide.source === 'agent'
    ? `Built by the import agent${guide.model ? ` · ${guide.model}${isFreeOnlineModel(guide.model) ? ' (free public AI)' : ''}` : ''}. Review it as a proposal, not as a replacement for the book.`
    : 'Built locally from the extracted chapter map. No model was needed.';
  $('#book-guide-level').textContent = guide.level || 'guided';
  $('#book-guide-overview').textContent = guide.overview || '';
  $('#book-guide-promise').textContent = guide.promise || '';
  const goals = $('#book-guide-goals');
  goals.replaceChildren();
  for (const goal of guide.goals || []) goals.append(element('li', '', goal));
  $('#book-guide-chapter-title').textContent = chapter.title;
  $('#book-guide-focus').textContent = entry?.focus || 'Read the chapter and name its main idea.';
  const objectives = $('#book-guide-objectives');
  objectives.replaceChildren();
  for (const objective of entry?.objectives || []) objectives.append(element('li', '', objective));
  $('#book-guide-question').textContent = entry?.question || 'What is the main idea of this chapter?';
  const answer = $('#book-guide-answer');
  answer.textContent = entry?.answer || '';
  answer.hidden = true;
  const reveal = $('#book-guide-reveal');
  if (reveal) {
    reveal.hidden = !entry?.answer;
    reveal.textContent = 'Show answer';
  }
  if (resetResponse) {
    state.guideResponse = '';
    const response = $('#book-guide-response');
    if (response) {
      response.hidden = true;
      response.replaceChildren();
    }
  }
  if (state.guideResponse) {
    const response = $('#book-guide-response');
    if (response) {
      response.innerHTML = renderMarkdown(state.guideResponse);
      response.hidden = false;
    }
  }
}

function openBookGuide() {
  if (!currentGuide()) {
    showToast('This book has no saved guide yet. Import it with the agent to add one.', true);
    return;
  }
  renderGuideDialog({ resetResponse: true });
  showDialog($('#book-guide-dialog'), '#book-guide-dialog .book-icon-button');
  void refreshGuideAgentStatus();
}

function toggleGuideAnswer() {
  const answer = $('#book-guide-answer');
  const reveal = $('#book-guide-reveal');
  if (!answer || !reveal) return;
  answer.hidden = !answer.hidden;
  reveal.textContent = answer.hidden ? 'Show answer' : 'Hide answer';
}

function renderGuideReaderStatus({ builder, server }) {
  state.readerGuideBuilder = builder;
  const current = $('#book-guide-ai-status');
  if (current) current.textContent = guideReaderStatus(builder, { serverModel: server?.model || '', online: navigator.onLine });
}

async function refreshGuideAgentStatus() {
  if (!$('#book-guide-dialog')?.open || state.guideActionBusy) return;
  const node = $('#book-guide-ai-status');
  if (node) node.textContent = 'Checking the model…';
  const resolved = await resolveGuideChoice();
  if (!$('#book-guide-dialog')?.open || state.guideActionBusy) return;
  renderGuideReaderStatus(resolved);
}

async function refreshGuideAgentInfo() {
  try {
    state.ambientInfo = await ambientStatus({ refresh: true });
  } catch {
    state.ambientInfo = null;
  }
  return state.ambientInfo;
}

function guideActionQuestion(action, chapter) {
  if (action === 'quiz') return `Quiz me on “${chapter.title}”. Ask three short questions grounded in this chapter and the saved guide. Do not reveal the answers yet.`;
  if (action === 'next') return `What is the next concrete step in “${chapter.title}”? Use the saved guide and the chapter evidence. Keep it to two short sentences with one action.`;
  return `Explain the main idea of “${chapter.title}” in plain language. Connect it to one listing or exercise from the chapter. Keep it under 180 words.`;
}

async function runGuideAction(action) {
  const guide = currentGuide();
  const chapter = currentChapter();
  const entry = guide ? guideEntryForCurrentChapter(guide) : null;
  if (!guide || !chapter || !entry || state.guideActionBusy) return;
  state.guideActionBusy = true;
  const buttons = $$('[data-guide-action]');
  buttons.forEach(node => { node.disabled = true; });
  const status = $('#book-guide-ai-status');
  const response = $('#book-guide-response');
  const local = localGuideReply(guide, chapter, action);
  if (response) {
    response.hidden = false;
    response.innerHTML = '<p>Thinking with the saved guide…</p>';
  }
  if (status) status.textContent = 'Asking the guide…';
  try {
    const resolved = await resolveGuideChoice();
    const { builder } = resolved;
    let text = local;
    let note = builder === 'gemini'
      ? 'Gemini builds the saved plan only; live answers need a server model or Free public AI. Showing the saved plan.'
      : navigator.onLine
        ? 'No AI is selected for questions. Showing the saved plan.'
        : 'You are offline. Showing the saved plan.';
    if (builder === 'free' && state.readerGuideBuilder !== 'free') {
      // The dialog last named another builder, for example a server that is now
      // down. Name the free public cost before any chapter excerpt goes to it.
      renderGuideReaderStatus(resolved);
      note = 'Free public AI is ready now and sends chapter excerpts to a public, rate-limited service. Ask again to use it. Showing the saved plan.';
    } else if (builder === 'ambient' || builder === 'free') {
      const saved = [
        `SAVED GUIDE: ${guide.overview}`,
        guide.promise ? `PROMISE: ${guide.promise}` : '',
        `CHAPTER FOCUS: ${entry.focus}`,
        `OBJECTIVES: ${(entry.objectives || []).join(' | ')}`,
        `CHECK QUESTION: ${entry.question}`,
        '',
        buildGuideEvidence(state.book, { chapterId: chapter.id })
      ].filter(Boolean).join('\n');
      const question = guideActionQuestion(action, chapter);
      try {
        if (builder === 'ambient') {
          const result = await ambientAssist(action === 'quiz' ? 'quiz' : 'explain', {
            question,
            context: saved,
            level: 'guided'
          });
          text = result.text;
          note = `Answer from ${result.model || result.label || 'the configured model'}.`;
        } else {
          const controller = new AbortController();
          guideRequest = controller;
          const result = await askFreeModel([
            { role: 'system', content: GUIDE_CHAT_PROMPT },
            { role: 'user', content: `${saved}\n\nQUESTION: ${question}` }
          ], controller.signal);
          text = result.text;
          note = `Answer from ${result.model} (free public AI).`;
        }
      } catch (error) {
        note = builder === 'free'
          ? `Free public AI did not answer (${error?.message || 'unknown error'}). Showing the saved plan.`
          : `The model did not answer (${error?.message || 'unknown error'}). Showing the saved plan.`;
      }
    }
    state.guideResponse = text;
    if ($('#book-guide-dialog')?.open && response) {
      response.innerHTML = renderMarkdown(text);
      response.hidden = false;
    }
    if (status && $('#book-guide-dialog')?.open) status.textContent = note;
  } finally {
    guideRequest = null;
    state.guideActionBusy = false;
    buttons.forEach(node => { node.disabled = false; });
  }
}

async function rebuildReaderGuide() {
  if (!state.book || state.guideBusy) return;
  if (!confirmDiscardProseDraft()) return;
  state.guideBusy = true;
  const build = $('#book-guide-rebuild');
  const status = $('#book-guide-ai-status');
  setButtonBusy(build, true, 'Building guide…');
  if (status) status.textContent = 'Rebuilding the guide from the current book…';
  let workflow = null;
  try {
    workflow = await createGuideWorkflow(state.book);
    workflow?.read();
    const resolved = await resolveGuideChoice();
    renderGuideReaderStatus(resolved);
    workflow?.request({ summary: `Rebuild a guide with ${resolved.builder}.` });
    const result = await requestGuide(state.book, resolved, (done, total) => {
      if (status) status.textContent = total > 1 ? `Rebuilding guide ${done} of ${total}…` : 'Rebuilding the guide from the current book…';
    });
    if (result.failedModel && currentGuide()?.source === 'agent') {
      workflow?.finish({ status: 'cancelled', summary: 'Kept the saved agent guide.' });
      if (status) status.textContent = `${result.message} The saved agent guide was kept.`;
      showToast('Kept the saved agent guide.', true);
      return;
    }
    const next = clone(state.book);
    next.metadata = { ...(next.metadata || {}), guide: result.guide };
    const normalized = normalizeBookPack(next);
    const validation = validateBookPack(normalized);
    if (!validation.ok) throw new Error(validation.issues[0]?.message || 'The guide could not be saved.');
    await saveBook(normalized, state.record?.sourceFile || state.sourceFile);
    workflow?.write(result.guide);
    workflow?.finish({ summary: result.agent ? 'Study guide ready.' : 'Local study guide ready.' });
    state.book = normalized;
    state.progress = syncBookProgress(state.book);
    renderReader();
    renderGuideDialog({ resetResponse: true });
    if (status) status.textContent = result.message;
    showToast(result.agent ? 'Agent guide rebuilt.' : 'Local guide rebuilt.');
  } catch (error) {
    workflow?.fail('The guide rebuild failed.');
    if (status) status.textContent = error?.message || 'Could not rebuild the guide.';
    showToast('Could not rebuild the guide.', true);
  } finally {
    state.guideBusy = false;
    setButtonBusy(build, false);
  }
}

function renderChapterNav() {
  const nav = $('#book-chapter-nav');
  if (!nav || !state.book) return;
  nav.replaceChildren();
  const progress = state.progress || { completedChapters: [] };
  const done = new Set(progress.completedChapters || []);
  for (const chapter of state.book.chapters) {
    const item = button('', 'book-chapter-link');
    item.dataset.chapterId = chapter.id;
    item.classList.toggle('is-active', chapter.id === state.chapterId);
    item.classList.toggle('is-complete', done.has(chapter.id));
    item.setAttribute('aria-current', chapter.id === state.chapterId ? 'location' : 'false');
    const number = element('span', 'book-chapter-number', isFrontMatterChapter(chapter) ? '—' : String(chapter.number).padStart(2, '0'));
    const copy = element('span', 'book-chapter-link-copy');
    copy.append(element('strong', '', chapter.title));
    const counts = `${plural(chapter.sections.filter(section => section.type === 'code').length, 'listing')} · ${plural(chapter.sections.filter(section => section.type === 'checkpoint').length, 'exercise')}`;
    copy.append(element('small', '', counts));
    item.append(number, copy);
    if (done.has(chapter.id)) item.append(element('span', 'book-chapter-done', '✓'));
    item.addEventListener('click', () => selectChapter(chapter.id));
    nav.append(item);
  }
}

function selectChapter(chapterId) {
  if (!state.book || !state.book.chapters.some(chapter => chapter.id === chapterId)) return;
  if (!confirmDiscardProseDraft()) return;
  if (state.codeLab?.isOpen() && state.codeLab.close() === false) return;
  state.chapterId = chapterId;
  state.progress = setLastChapter(state.book.id, chapterId);
  $('.book-reader-layout')?.classList.remove('show-contents');
  $('#book-reader-contents-toggle')?.setAttribute('aria-expanded', 'false');
  renderChapterNav();
  renderChapter();
  renderReaderLabRail(labSections(currentChapter()));
  $('#book-chapter')?.focus({ preventScroll: true });
}

function paragraphs(text) {
  const source = String(text || '').trim();
  if (!source) return [];
  const pieces = source.split(/\n{2,}/);
  return pieces.map(piece => piece.replace(/\n+/g, ' ').replace(/\s+/g, ' ').trim()).filter(Boolean);
}

function renderChapter() {
  const chapter = currentChapter();
  const main = $('#book-chapter');
  if (!chapter || !main) return;
  const stats = bookPackStats({ chapters: [chapter] });
  const frontMatter = isFrontMatterChapter(chapter);
  main.replaceChildren();
  const header = element('header', 'book-chapter-head');
  const headerTop = element('div', 'book-chapter-head-top');
  headerTop.append(element('p', 'book-kicker', frontMatter ? 'FRONT MATTER' : `CHAPTER ${String(chapter.number).padStart(2, '0')}`));
  const editChapter = button('Edit chapter', 'book-quiet-button book-chapter-edit');
  editChapter.addEventListener('click', () => openChapterEditor(chapter.id));
  headerTop.append(editChapter);
  header.append(headerTop);
  const title = element('h1', '', chapter.title);
  header.append(title);
  if (chapter.summary) header.append(element('p', 'book-chapter-summary', chapter.summary));
  const meta = element('div', 'book-chapter-meta');
  meta.append(
    element('span', '', `${plural(chapter.sections.length, 'section')}`),
    element('span', '', `${plural(stats.code, 'listing')}`),
    element('span', '', `${plural(stats.checkpoints, 'exercise')}`),
    element('span', 'book-chapter-lang', languageLabel(state.book.language))
  );
  header.append(meta);
  main.append(header);
  const chapterLabEntries = labSections(chapter);
  if (chapterLabEntries.length) {
    const cta = element('div', 'book-chapter-lab-cta');
    const ctaCopy = element('div');
    ctaCopy.append(element('strong', '', 'Explore this chapter in the Code Lab'));
    ctaCopy.append(element('p', '', `${plural(chapterLabEntries.length, 'listing or exercise')} · run it, trace it, inspect the values, and read the matched field guide.`));
    const openLab = button('Open Code Lab', 'book-button book-button--lab');
    openLab.dataset.codeLabSection = chapterLabEntries[0].id;
    cta.append(ctaCopy, openLab);
    main.append(cta);
  }

  const body = element('div', 'book-chapter-body');
  for (const section of chapter.sections) {
    body.append(renderSection(section));
  }
  main.append(body);

  const footer = element('footer', 'book-chapter-footer');
  const previous = button('← Previous chapter', 'book-quiet-button');
  const index = state.book.chapters.findIndex(item => item.id === chapter.id);
  const completed = new Set(state.progress?.completedChapters || []);
  const isLast = index >= state.book.chapters.length - 1;
  const progressChapters = state.book.chapters.filter(item => !isFrontMatterChapter(item));
  const allDone = (progressChapters.length ? progressChapters : state.book.chapters).every(item => completed.has(item.id));
  previous.disabled = index <= 0;
  if (index <= 0) previous.hidden = true;
  previous.addEventListener('click', () => selectChapter(state.book.chapters[index - 1].id));
  const next = button(isLast ? (allDone ? 'Finish book' : 'Back to library') : 'Next chapter →', 'book-button');
  next.addEventListener('click', () => {
    if (index < state.book.chapters.length - 1) {
      selectChapter(state.book.chapters[index + 1].id);
      return;
    }
    if (allDone) showToast('Book finished — every chapter is complete.');
    else showToast('Returned to your library.');
    // Give the toast a beat to register before leaving the reading room.
    window.setTimeout(() => setView('library'), 700);
  });
  const complete = button(completed.has(chapter.id) ? '✓ Chapter complete' : 'Mark chapter complete', 'book-button book-button--primary');
  complete.addEventListener('click', () => {
    if (!confirmDiscardProseDraft()) return;
    state.progress = toggleChapterProgress(state.book.id, chapter.id);
    renderReader();
  });
  footer.append(previous, complete, next);
  main.append(footer);
}

function closeProseDraft() {
  const draft = state.proseDraft;
  if (!draft) return;
  draft.editor?.remove();
  for (const paragraph of draft.paragraphs || []) paragraph.hidden = false;
  state.proseDraft = null;
}

function confirmDiscardProseDraft() {
  const draft = state.proseDraft;
  if (!draft) return true;
  if (draft.dirty && !window.confirm('You have unsaved prose changes. Discard them?')) return false;
  closeProseDraft();
  return true;
}

function editProseSection(section, block) {
  if (!state.book) return;
  const existing = $('.book-prose-editor', block);
  if (existing) {
    $('.book-prose-textarea', existing)?.focus();
    return;
  }
  const proseParagraphs = [...block.querySelectorAll(':scope > p')];
  for (const paragraph of proseParagraphs) paragraph.hidden = true;
  const editor = element('div', 'book-prose-editor');
  editor.append(element('label', 'book-prose-editor-label', 'Edit prose'));
  const textarea = document.createElement('textarea');
  textarea.className = 'book-prose-textarea';
  textarea.value = section.text || '';
  textarea.rows = Math.max(5, Math.min(24, textarea.value.split('\n').length + 2));
  textarea.setAttribute('aria-label', 'Prose text');
  editor.append(textarea);
  const actions = element('div', 'book-prose-editor-actions');
  const save = button('Save prose', 'book-button book-button--primary');
  const cancel = button('Cancel', 'book-quiet-button');
  const status = element('p', 'book-form-error');
  status.setAttribute('role', 'alert');
  actions.append(save, cancel);
  editor.append(actions, status);
  block.append(editor);
  textarea.focus();
  state.proseDraft = {
    sectionId: section.id,
    dirty: false,
    editor,
    paragraphs: proseParagraphs,
    textarea
  };
  textarea.addEventListener('input', () => {
    if (state.proseDraft?.sectionId === section.id) {
      state.proseDraft.dirty = textarea.value.trim() !== (section.text || '').trim();
    }
  });
  cancel.addEventListener('click', () => {
    closeProseDraft();
  });
  save.addEventListener('click', async () => {
    const nextText = textarea.value.trim();
    if (!nextText) {
      status.textContent = 'Prose cannot be empty. Add text or cancel.';
      textarea.focus();
      return;
    }
    setButtonBusy(save, true, 'Saving…');
    const previousText = section.text;
    section.text = nextText;
    try {
      const validation = validateBookPack(state.book);
      if (!validation.ok) throw new Error(validation.issues[0]?.message || 'This book is not valid.');
      await saveBook(state.book, state.record?.sourceFile || state.sourceFile);
      closeProseDraft();
      showToast('Prose saved.');
      renderChapter();
    } catch (caught) {
      section.text = previousText;
      status.textContent = caught?.message || 'Could not save the prose.';
      showToast('Could not save the prose.', true);
      setButtonBusy(save, false);
    }
  });
}

function renderSection(section) {
  if (section.type === 'prose') {
    const titleOnly = Boolean(section.title) && !section.text;
    const block = element('section', titleOnly ? 'book-prose book-prose--heading' : 'book-prose');
    block.id = `section-${section.id}`;
    if (section.title) block.append(element('h2', '', section.title));
    for (const text of paragraphs(section.text)) block.append(element('p', '', text));
    if (!titleOnly) {
      const actions = element('div', 'book-prose-actions');
      const edit = button('Edit prose', 'book-quiet-button');
      edit.addEventListener('click', () => editProseSection(section, block));
      actions.append(edit);
      block.append(actions);
    }
    return block;
  }
  if (section.type === 'code') {
    const block = element('section', 'book-code');
    block.id = `section-${section.id}`;
    const head = element('div', 'book-code-head');
    const label = element('div', '');
    label.append(element('p', 'book-kicker', section.caption || 'CODE LISTING'));
    label.append(element('span', 'book-code-language', languageLabel(section.language)));
    head.append(label);
    const badges = element('div', 'book-code-badges');
    badges.append(element('span', `book-badge ${section.runnable ? 'is-runnable' : ''}`, section.runnable ? 'Runnable' : 'Transcript'));
    if (section.source?.page) badges.append(element('span', 'book-badge', `p. ${section.source.page}`));
    head.append(badges);
    block.append(head);
    const pre = element('pre', 'book-code-block');
    pre.append(element('code', '', section.code));
    block.append(pre);
    const actions = element('div', 'book-code-actions');
    const open = button('Open Code Lab', 'book-button');
    open.dataset.codeLabSection = section.id;
    actions.append(open);
    const copy = button('Copy code', 'book-quiet-button');
    copy.addEventListener('click', async () => {
      if (await copyText(section.code)) showToast('Code copied.');
      else showToast('Clipboard access is unavailable; select the code instead.', true);
    });
    actions.append(copy);
    if (!section.runnable) actions.append(element('span', 'book-code-note', 'Shell transcript — edit before running.'));
    block.append(actions);
    return block;
  }
  const block = element('section', 'book-checkpoint');
  block.id = `section-${section.id}`;
  const progress = state.progress || { completedCheckpoints: [] };
  const done = progress.completedCheckpoints.includes(section.id);
  block.classList.toggle('is-done', done);
  const head = element('div', 'book-checkpoint-head');
  head.append(element('p', 'book-kicker', done ? 'EXERCISE · COMPLETE' : 'CHECKPOINT · EXPLICIT EXERCISE'));
  head.append(element('span', 'book-badge', section.verification === 'output' ? 'checks output' : 'self-check'));
  block.append(head);
  block.append(element('p', 'book-checkpoint-prompt', section.prompt));
  if (section.hints?.length) {
    const details = document.createElement('details');
    details.className = 'book-hints';
    details.append(element('summary', '', `Hint${section.hints.length > 1 ? 's' : ''}`));
    for (const hint of section.hints) details.append(element('p', '', hint));
    block.append(details);
  }
  const actions = element('div', 'book-checkpoint-actions');
  const open = button(done ? 'Reopen Code Lab' : 'Open Code Lab', 'book-button');
  open.dataset.codeLabSection = section.id;
  actions.append(open);
  const mark = button(done ? 'Mark not done' : 'Mark done', 'book-quiet-button');
  mark.addEventListener('click', () => {
    if (!confirmDiscardProseDraft()) return;
    state.progress = toggleCheckpointProgress(state.book.id, section.id);
    renderChapter();
  });
  actions.append(mark);
  block.append(actions);
  return block;
}

function editorSectionLabel(section) {
  if (section.type === 'code') return section.caption || 'Code listing';
  if (section.type === 'checkpoint') return section.prompt || 'Exercise';
  return section.title || 'Prose';
}

function editorSectionPreview(section) {
  const value = section.type === 'code' ? section.code : section.type === 'checkpoint' ? section.prompt : section.text;
  return String(value || '').replace(/\s+/g, ' ').trim().slice(0, 110);
}

function renderSettingsChapters() {
  const host = $('#book-settings-chapters');
  const draft = state.settingsDraft;
  if (!host || !draft) return;
  host.replaceChildren();
  draft.chapters.forEach((chapter, index) => {
    const row = element('li', 'book-settings-chapter');
    row.dataset.settingsChapter = chapter.id;
    row.append(element('span', 'book-settings-chapter-number', String(chapter.number || index + 1).padStart(2, '0')));
    const copy = element('div');
    const input = document.createElement('input');
    input.type = 'text';
    input.value = chapter.title;
    input.dataset.settingsChapterTitle = chapter.id;
    input.setAttribute('aria-label', `Chapter ${index + 1} title`);
    copy.append(input);
    const listings = chapter.sections.filter(section => section.type === 'code').length;
    const checkpoints = chapter.sections.filter(section => section.type === 'checkpoint').length;
    copy.append(element('small', '', `${plural(chapter.sections.length, 'section')} · ${plural(listings, 'listing')} · ${plural(checkpoints, 'exercise')}`));
    const actions = element('div', 'book-settings-chapter-actions');
    const up = button('↑');
    up.dataset.settingsChapterMove = 'up';
    up.disabled = index === 0;
    up.setAttribute('aria-label', `Move ${chapter.title} up`);
    const down = button('↓');
    down.dataset.settingsChapterMove = 'down';
    down.disabled = index === draft.chapters.length - 1;
    down.setAttribute('aria-label', `Move ${chapter.title} down`);
    const remove = button('✕', 'book-settings-chapter-remove is-remove');
    remove.dataset.settingsChapterRemove = chapter.id;
    remove.disabled = draft.chapters.length <= 1;
    remove.setAttribute('aria-label', `Remove ${chapter.title}`);
    actions.append(up, down, remove);
    row.append(copy, actions);
    host.append(row);
  });
}

function openBookSettings() {
  if (!state.book) return;
  if (!confirmDiscardProseDraft()) return;
  if (state.codeLab?.isOpen() && state.codeLab.close() === false) return;
  state.settingsDraft = clone(state.book);
  $('#book-settings-title-input').value = state.book.title || '';
  $('#book-settings-authors').value = (state.book.authors || []).join(', ');
  fillLanguageSelect($('#book-settings-language'), state.book.language);
  $('#book-settings-progress').textContent = dialogProgressText(state.book, state.progress || readBookProgress(state.book.id));
  $('#book-settings-error').textContent = '';
  renderSettingsChapters();
  showDialog($('#book-settings-dialog'), '#book-settings-title-input');
}

async function saveBookSettings() {
  const draft = state.settingsDraft;
  if (!draft) return;
  const error = $('#book-settings-error');
  const title = $('#book-settings-title-input')?.value.trim() || '';
  if (!title) {
    if (error) error.textContent = 'Add a book title before saving.';
    $('#book-settings-title-input')?.focus();
    return;
  }
  if (!draft.chapters.length) {
    if (error) error.textContent = 'Keep at least one chapter in the book.';
    return;
  }
  draft.title = title;
  draft.authors = ($('#book-settings-authors')?.value || '').split(',').map(value => value.trim()).filter(Boolean);
  draft.language = $('#book-settings-language')?.value || draft.language;
  let normalized;
  try {
    normalized = normalizeBookPack(draft);
  } catch (caught) {
    if (error) error.textContent = caught.message;
    return;
  }
  const validation = validateBookPack(normalized);
  if (!validation.ok) {
    if (error) error.textContent = validation.issues[0]?.message || 'This book is not valid.';
    return;
  }
  const save = $('#book-settings-save');
  setButtonBusy(save, true, 'Saving…');
  try {
    const record = await saveBook(normalized, state.record?.sourceFile || state.sourceFile);
    state.book = normalized;
    state.record = record;
    state.sourceFile = record.sourceFile || state.sourceFile;
    if (!state.book.chapters.some(chapter => chapter.id === state.chapterId)) {
      state.chapterId = state.book.chapters[0]?.id || '';
    }
    state.progress = syncBookProgress(state.book);
    closeDialog($('#book-settings-dialog'));
    renderReader();
    await refreshLibrary();
    showToast('Book details saved.');
  } catch (caught) {
    if (error) error.textContent = caught?.message || 'Could not save the book details.';
    showToast('Could not save the book details.', true);
  } finally {
    setButtonBusy(save, false);
  }
}

function openChapterEditor(chapterId = state.chapterId) {
  const chapter = state.book?.chapters.find(item => item.id === chapterId);
  if (!chapter) return;
  if (!confirmDiscardProseDraft()) return;
  if (state.codeLab?.isOpen() && state.codeLab.close() === false) return;
  state.chapterDraft = { chapterId: chapter.id, chapter: clone(chapter) };
  $('#book-chapter-title-input').value = chapter.title || '';
  $('#book-chapter-summary-input').value = chapter.summary || '';
  $('#book-chapter-error').textContent = '';
  renderChapterSections();
  showDialog($('#book-chapter-dialog'), '#book-chapter-title-input');
}

function renderChapterSections() {
  const host = $('#book-chapter-sections');
  const draft = state.chapterDraft;
  if (!host || !draft) return;
  host.replaceChildren();
  draft.chapter.sections.forEach((section, index) => {
    const row = element('li', 'book-chapter-section');
    row.dataset.sectionId = section.id;
    const type = section.type === 'code' ? 'LISTING' : section.type === 'checkpoint' ? 'EXERCISE' : 'PROSE';
    row.append(element('span', 'book-chapter-section-badge', type));
    const copy = element('div', 'book-chapter-section-copy');
    copy.append(element('strong', '', editorSectionLabel(section)));
    const preview = editorSectionPreview(section);
    if (preview) copy.append(element('small', '', preview));
    const actions = element('div', 'book-chapter-section-actions');
    const edit = button('✎');
    edit.dataset.chapterSectionEdit = section.id;
    edit.title = 'Edit section details';
    edit.setAttribute('aria-label', `Edit ${editorSectionLabel(section)}`);
    const up = button('↑');
    up.dataset.chapterSectionMove = 'up';
    up.disabled = index === 0;
    up.setAttribute('aria-label', `Move ${editorSectionLabel(section)} up`);
    const down = button('↓');
    down.dataset.chapterSectionMove = 'down';
    down.disabled = index === draft.chapter.sections.length - 1;
    down.setAttribute('aria-label', `Move ${editorSectionLabel(section)} down`);
    const remove = button('✕', 'is-remove');
    remove.dataset.chapterSectionRemove = section.id;
    remove.disabled = draft.chapter.sections.length <= 1;
    remove.setAttribute('aria-label', `Remove ${editorSectionLabel(section)}`);
    actions.append(edit, up, down, remove);
    row.append(copy, actions);
    host.append(row);
  });
}

function sectionEditorField(labelText, control) {
  const label = element('label', 'book-section-field');
  label.append(element('span', '', labelText), control);
  return label;
}

function sectionEditorTextarea(value, minimum = 3) {
  const textarea = document.createElement('textarea');
  textarea.rows = minimum;
  textarea.value = value || '';
  return textarea;
}

function openSectionEditor(row, section) {
  if (!row || !section) return;
  const existing = row.querySelector('.book-section-editor');
  if (existing) {
    existing.querySelector('input, textarea, select')?.focus();
    return;
  }
  $$('.book-section-editor').forEach(editor => {
    editor.closest('.book-chapter-section')?.classList.remove('is-editing');
    editor.remove();
  });
  const panel = element('div', 'book-section-editor');
  const fields = element('div', 'book-section-editor-fields');
  if (section.type === 'code') {
    const caption = document.createElement('input');
    caption.type = 'text';
    caption.value = section.caption || '';
    caption.addEventListener('input', () => { section.caption = caption.value; });
    fields.append(sectionEditorField('Caption', caption));
    const language = languageSelect(section.language || state.book?.language || 'ruby', { label: 'Code language' });
    language.addEventListener('change', () => { section.language = language.value; });
    fields.append(sectionEditorField('Language', language));
    const code = sectionEditorTextarea(section.code, 7);
    code.className = 'book-section-code';
    code.addEventListener('input', () => { section.code = code.value; });
    fields.append(sectionEditorField('Code', code));
    const runnable = document.createElement('label');
    runnable.className = 'book-section-check';
    const check = document.createElement('input');
    check.type = 'checkbox';
    check.checked = section.runnable === true;
    check.addEventListener('change', () => { section.runnable = check.checked; });
    runnable.append(check, document.createTextNode('Runnable listing'));
    fields.append(runnable);
  } else if (section.type === 'checkpoint') {
    const prompt = sectionEditorTextarea(section.prompt, 3);
    prompt.addEventListener('input', () => { section.prompt = prompt.value; });
    fields.append(sectionEditorField('Prompt', prompt));
    const hints = sectionEditorTextarea((section.hints || []).join('\n'), 2);
    hints.placeholder = 'One hint per line';
    hints.addEventListener('input', () => { section.hints = hints.value.split('\n').map(value => value.trim()).filter(Boolean); });
    fields.append(sectionEditorField('Hints', hints));
    const starter = sectionEditorTextarea(section.starter, 5);
    starter.className = 'book-section-code';
    starter.addEventListener('input', () => { section.starter = starter.value; });
    fields.append(sectionEditorField('Starter code', starter));
    const expected = sectionEditorTextarea(section.expected, 3);
    expected.addEventListener('input', () => { section.expected = expected.value; });
    fields.append(sectionEditorField('Expected output', expected));
    const language = languageSelect(section.language || state.book?.language || 'ruby', { label: 'Exercise language' });
    language.addEventListener('change', () => { section.language = language.value; });
    fields.append(sectionEditorField('Language', language));
  } else {
    const title = document.createElement('input');
    title.type = 'text';
    title.value = section.title || '';
    title.addEventListener('input', () => { section.title = title.value; });
    fields.append(sectionEditorField('Section title', title));
    const prose = sectionEditorTextarea(section.text, 7);
    prose.addEventListener('input', () => { section.text = prose.value; });
    fields.append(sectionEditorField('Text', prose));
  }
  const footer = element('div', 'book-section-editor-foot');
  const done = button('Done', 'book-quiet-button');
  done.type = 'button';
  done.addEventListener('click', () => renderChapterSections());
  footer.append(element('span', '', 'Changes apply when you save the chapter.'), done);
  panel.append(fields, footer);
  row.classList.add('is-editing');
  row.append(panel);
  requestAnimationFrame(() => panel.querySelector('input, textarea, select')?.focus());
}

function addDraftSection(create) {
  if (!state.chapterDraft) return;
  const sections = state.chapterDraft.chapter.sections;
  const section = create({ extraSections: sections });
  sections.push(section);
  renderChapterSections();
  const row = document.querySelector(`[data-section-id="${cssEscape(section.id)}"]`);
  row?.querySelector('[data-chapter-section-edit]')?.click();
}

async function saveChapterEditor() {
  const draft = state.chapterDraft;
  if (!draft) return;
  const error = $('#book-chapter-error');
  const title = $('#book-chapter-title-input')?.value.trim() || '';
  if (!title) {
    if (error) error.textContent = 'Add a chapter title before saving.';
    $('#book-chapter-title-input')?.focus();
    return;
  }
  if (!draft.chapter.sections.length) {
    if (error) error.textContent = 'Keep at least one section in the chapter.';
    return;
  }
  draft.chapter.title = title;
  draft.chapter.summary = $('#book-chapter-summary-input')?.value.trim() || '';
  const next = clone(state.book);
  const index = next.chapters.findIndex(chapter => chapter.id === draft.chapterId);
  if (index < 0) {
    if (error) error.textContent = 'That chapter is no longer in this book.';
    return;
  }
  next.chapters[index] = draft.chapter;
  let normalized;
  try {
    normalized = normalizeBookPack(next);
  } catch (caught) {
    if (error) error.textContent = caught.message;
    return;
  }
  const validation = validateBookPack(normalized);
  if (!validation.ok) {
    if (error) error.textContent = validation.issues[0]?.message || 'This chapter is not valid.';
    return;
  }
  const save = $('#book-chapter-save');
  setButtonBusy(save, true, 'Saving…');
  try {
    const record = await saveBook(normalized, state.record?.sourceFile || state.sourceFile);
    state.book = normalized;
    state.record = record;
    state.sourceFile = record.sourceFile || state.sourceFile;
    state.progress = syncBookProgress(state.book);
    closeDialog($('#book-chapter-dialog'));
    renderReader();
    await refreshLibrary();
    showToast('Chapter saved.');
  } catch (caught) {
    if (error) error.textContent = caught?.message || 'Could not save the chapter.';
    showToast('Could not save the chapter.', true);
  } finally {
    setButtonBusy(save, false);
  }
}

function findSection(sectionId) {
  for (const chapter of state.book?.chapters || []) {
    const section = chapter.sections.find(item => item.id === sectionId);
    if (section) return { chapter, section };
  }
  return null;
}

function ensureCodeLab() {
  if (!state.codeLab) {
    const root = $('#book-code-lab');
    if (!root) return null;
    state.codeLab = createBookCodeLab(root, {
      onSave: async ({ section, code }) => {
        if (!state.book) throw new Error('Open a book before saving a listing.');
        const key = section.type === 'code' ? 'code' : 'starter';
        const previous = section[key];
        section[key] = code;
        try {
          const validation = validateBookPack(state.book);
          if (!validation.ok) throw new Error(validation.issues[0]?.message || 'This book is not valid.');
          await saveBook(state.book, state.record?.sourceFile || state.sourceFile);
          const preview = $(`#section-${cssEscape(section.id)} code`);
          if (preview) preview.textContent = code;
          renderChapter();
        } catch (error) {
          section[key] = previous;
          throw error;
        }
      },
      onCheckpoint: (sectionId, done) => {
        if (!state.book) return state.progress;
        const progress = state.progress || readBookProgress(state.book.id);
        const completed = new Set(progress.completedCheckpoints || []);
        if (done) completed.add(sectionId);
        else completed.delete(sectionId);
        state.progress = writeBookProgress(state.book.id, { ...progress, completedCheckpoints: [...completed] });
        return state.progress;
      },
      onNavigate: section => {
        if (section?.id) state.lastLabSectionId = section.id;
      },
      onClose: () => {
        if (state.codeLab?.sectionId) state.lastLabSectionId = state.codeLab.sectionId;
        if (state.book) renderReader();
      }
    });
  }
  return state.codeLab;
}

function openCodeLab(sectionId) {
  const found = findSection(sectionId);
  if (!found || !state.book) {
    showToast('That listing is no longer in this book.', true);
    return;
  }
  if (!confirmDiscardProseDraft()) return;
  const lab = ensureCodeLab();
  if (!lab) return;
  state.lastLabSectionId = found.section.id;
  lab.open({
    book: state.book,
    chapter: found.chapter,
    section: found.section,
    progress: state.progress
  }).catch(error => showToast(error?.message || 'The Code Lab could not open.', true));
}

function cssEscape(value) {
  if (typeof CSS !== 'undefined' && typeof CSS.escape === 'function') return CSS.escape(value);
  return String(value).replace(/[^a-zA-Z0-9_-]/g, '\\$&');
}

function downloadBook(book) {
  try {
    const pack = normalizeBookPack(book);
    downloadBlob(new Blob([exportBookPack(pack)], { type: 'application/json' }), bookPackFileName(pack));
    showToast('Book Pack export created. The source file is not included.');
  } catch (caught) {
    showToast(caught?.message || 'Could not export this book.', true);
  }
}

async function removeBook(book) {
  const label = book?.title || 'this book';
  if (!window.confirm(`Remove “${label}” and its local source from this browser?`)) return;
  try {
    await deleteBook(book.id);
    await refreshLibrary();
    if (state.book?.id === book.id) setView('library');
    showToast('Book removed from this device.');
  } catch (caught) {
    showToast(caught?.message || 'Could not remove the book.', true);
  }
}

async function createBlankBook() {
  if (!canImportBooks()) {
    showToast('Book Studio is not available in this build.', true);
    return;
  }
  const buttons = [$('#book-new'), ...$$('[data-new-book]')].filter(Boolean);
  buttons.forEach(node => setButtonBusy(node, true, 'Creating…'));
  try {
    const pack = normalizeBookPack({
      title: 'Untitled book',
      authors: [],
      language: 'ruby',
      source: { format: 'manual', importedAt: new Date().toISOString() },
      chapters: [{
        title: 'Chapter 1',
        sections: [{
          type: 'prose',
          title: 'Start here',
          text: 'Write this book in the reader. Use Book settings for the title and Edit chapter for sections.'
        }]
      }]
    });
    pack.id = uniqueBookId(toBookSlug(pack.title, 'book'));
    await saveBook(pack);
    await refreshLibrary();
    await openBook(pack.id);
    openBookSettings();
    showToast('Blank book created. Add a title and start writing.');
  } catch (caught) {
    showToast(caught?.message || 'Could not create a blank book.', true);
  } finally {
    buttons.forEach(node => setButtonBusy(node, false));
  }
}

function bindEvents() {
  $('#book-import-open')?.addEventListener('click', () => openImport('standard'));
  $('#book-import-agent')?.addEventListener('click', () => openImport('guided'));
  $$('[data-open-import]').forEach(node => node.addEventListener('click', () => openImport('standard')));
  $$('[data-open-import-agent]').forEach(node => node.addEventListener('click', () => openImport('guided')));
  $('#book-guide-exercises')?.addEventListener('change', refreshReviewStats);
  $('#book-provider')?.addEventListener('change', () => { updateProviderNote(); void refreshGuideUi(); });
  $('#book-provider-key')?.addEventListener('input', () => { updateProviderNote(); void refreshGuideUi(); });
  $('#book-ai-nudge-use')?.addEventListener('click', () => setImportMode('guided', { autoBuild: true }));
  document.querySelectorAll('[data-import-mode]').forEach(node => node.addEventListener('click', () => setImportMode(node.dataset.importMode, { autoBuild: true })));
  $('#book-agent-build')?.addEventListener('click', buildReviewGuide);
  $('#book-agent-remove')?.addEventListener('click', removeReviewGuide);
  $('#book-guide-open')?.addEventListener('click', openBookGuide);
  $('#book-guide-reveal')?.addEventListener('click', toggleGuideAnswer);
  $('#book-guide-rebuild')?.addEventListener('click', rebuildReaderGuide);
  $$('[data-guide-action]').forEach(node => node.addEventListener('click', () => runGuideAction(node.dataset.guideAction)));
  $('#book-new')?.addEventListener('click', createBlankBook);
  $$('[data-new-book]').forEach(node => node.addEventListener('click', createBlankBook));
  $('#book-library-open')?.addEventListener('click', () => { setView('library'); refreshLibrary(); });
  $('#book-library-search')?.addEventListener('input', event => {
    state.libraryQuery = event.target.value;
    renderLibrary();
  });
  $('#book-library-clear')?.addEventListener('click', () => {
    state.libraryQuery = '';
    const input = $('#book-library-search');
    if (input) input.value = '';
    renderLibrary();
    input?.focus();
  });
  $('#book-import-cancel-top')?.addEventListener('click', () => { resetImport(); setView('library'); });
  $('#book-discard-import')?.addEventListener('click', () => { resetImport(); setView('library'); });
  $('#book-reader-back')?.addEventListener('click', () => {
    if (confirmDiscardProseDraft()) setView('library');
  });
  $('#book-export')?.addEventListener('click', () => state.book && downloadBook(state.book));
  $('#book-delete')?.addEventListener('click', () => state.book && removeBook(state.book));
  $('#book-settings-open')?.addEventListener('click', openBookSettings);
  $('#book-settings-save')?.addEventListener('click', saveBookSettings);
  $('#book-settings-add-chapter')?.addEventListener('click', () => {
    if (!state.settingsDraft) return;
    const chapter = createChapter({ chapters: state.settingsDraft.chapters });
    state.settingsDraft.chapters.push(chapter);
    renderSettingsChapters();
    const input = $(`[data-settings-chapter-title="${cssEscape(chapter.id)}"]`);
    input?.focus();
    input?.select();
  });
  $('#book-settings-reset')?.addEventListener('click', () => {
    if (!state.book || !window.confirm(`Reset all reading progress for “${state.book.title}”?`)) return;
    state.progress = writeBookProgress(state.book.id, {
      completedChapters: [],
      completedCheckpoints: [],
      lastChapterId: state.chapterId
    });
    renderReader();
    const progress = $('#book-settings-progress');
    if (progress) progress.textContent = dialogProgressText(state.book, state.progress);
    showToast('Reading progress reset.');
  });
  $('#book-settings-chapters')?.addEventListener('input', event => {
    const input = event.target.closest('[data-settings-chapter-title]');
    if (!input || !state.settingsDraft) return;
    const chapter = state.settingsDraft.chapters.find(item => item.id === input.dataset.settingsChapterTitle);
    if (chapter) chapter.title = input.value;
  });
  $('#book-settings-chapters')?.addEventListener('click', event => {
    if (!state.settingsDraft) return;
    const row = event.target.closest('[data-settings-chapter]');
    if (!row) return;
    const move = event.target.closest('[data-settings-chapter-move]');
    if (move) {
      state.settingsDraft.chapters = moveChapter(state.settingsDraft.chapters, row.dataset.settingsChapter, move.dataset.settingsChapterMove === 'up' ? -1 : 1);
      renderSettingsChapters();
      return;
    }
    const remove = event.target.closest('[data-settings-chapter-remove]');
    if (!remove || state.settingsDraft.chapters.length <= 1) return;
    const chapter = state.settingsDraft.chapters.find(item => item.id === row.dataset.settingsChapter);
    if (!chapter || !window.confirm(`Remove “${chapter.title}” from this book?`)) return;
    state.settingsDraft.chapters = removeChapter(state.settingsDraft.chapters, chapter.id);
    renderSettingsChapters();
  });
  $('#book-chapter-save')?.addEventListener('click', saveChapterEditor);
  $('#book-chapter-add-prose')?.addEventListener('click', () => {
    addDraftSection(options => createProseSection(state.book, options));
  });
  $('#book-chapter-add-code')?.addEventListener('click', () => {
    addDraftSection(options => createCodeSection(state.book, { ...options, language: state.book?.language || 'ruby' }));
  });
  $('#book-chapter-add-exercise')?.addEventListener('click', () => {
    addDraftSection(options => createCheckpointSection(state.book, { ...options, language: state.book?.language || 'ruby' }));
  });
  $('#book-chapter-sections')?.addEventListener('click', event => {
    if (!state.chapterDraft) return;
    const row = event.target.closest('[data-section-id]');
    if (!row) return;
    const sections = state.chapterDraft.chapter.sections;
    const edit = event.target.closest('[data-chapter-section-edit]');
    if (edit) {
      const section = sections.find(item => item.id === row.dataset.sectionId);
      if (section) openSectionEditor(row, section);
      return;
    }
    const move = event.target.closest('[data-chapter-section-move]');
    if (move) {
      state.chapterDraft.chapter.sections = moveSection(sections, row.dataset.sectionId, move.dataset.chapterSectionMove === 'up' ? -1 : 1);
      renderChapterSections();
      return;
    }
    const remove = event.target.closest('[data-chapter-section-remove]');
    if (!remove || sections.length <= 1) return;
    const section = sections.find(item => item.id === row.dataset.sectionId);
    if (!section || !window.confirm(`Remove “${editorSectionLabel(section)}” from this chapter?`)) return;
    state.chapterDraft.chapter.sections = removeSection(sections, section.id);
    renderChapterSections();
  });
  $('#book-search')?.addEventListener('input', event => {
    state.bookQuery = event.target.value;
    renderBookSearch();
  });
  $('#book-search')?.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      resetBookSearch();
      event.currentTarget.focus();
    }
  });
  $('#book-search-clear')?.addEventListener('click', () => {
    resetBookSearch();
    $('#book-search')?.focus();
  });
  $$('dialog.book-dialog').forEach(dialog => {
    dialog.addEventListener('click', event => {
      if (event.target === dialog) closeDialog(dialog);
    });
    dialog.addEventListener('close', () => {
      if (!$$('dialog.book-dialog[open]').length) document.body.classList.remove('book-dialog-open');
      if (dialog.id === 'book-settings-dialog') state.settingsDraft = null;
      if (dialog.id === 'book-chapter-dialog') state.chapterDraft = null;
      if (dialog.id === 'book-guide-dialog') guideRequest?.abort();
    });
  });
  $$('[data-book-dialog-close]').forEach(node => node.addEventListener('click', () => closeDialog(node.closest('dialog'))));
  document.addEventListener('keydown', event => {
    if (event.defaultPrevented || document.querySelector('dialog.book-dialog[open]') || state.codeLab?.isOpen()) return;
    if ($('#book-reader-view')?.hidden) return;
    if (event.target.closest('input, textarea, select, [contenteditable="true"]')) return;
    if (event.key === '/' && !event.metaKey && !event.ctrlKey && !event.altKey) {
      event.preventDefault();
      if ($('.book-reader-layout')?.classList.contains('show-contents') === false) {
        $('.book-reader-layout')?.classList.add('show-contents');
        $('#book-reader-contents-toggle')?.setAttribute('aria-expanded', 'true');
      }
      $('#book-search')?.focus();
      return;
    }
    if (!event.altKey || !state.book) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    const index = state.book.chapters.findIndex(chapter => chapter.id === state.chapterId);
    const next = state.book.chapters[index + (event.key === 'ArrowRight' ? 1 : -1)];
    if (!next) return;
    event.preventDefault();
    selectChapter(next.id);
  });
  $('#book-save-import')?.addEventListener('click', saveImport);
  $('#book-review-ack')?.addEventListener('change', event => {
    state.reviewAcknowledged = event.target.checked;
    updateSaveImportState();
  });
  $('#book-review-title')?.addEventListener('input', event => { if (state.reviewDraft) state.reviewDraft.title = event.target.value; });
  $('#book-review-author')?.addEventListener('input', event => { if (state.reviewDraft) state.reviewDraft.authors = event.target.value.split(',').map(value => value.trim()).filter(Boolean); });
  $('#book-review-language')?.addEventListener('change', event => { if (state.reviewDraft) state.reviewDraft.language = event.target.value; });

  const drop = $('#book-dropzone');
  drop?.addEventListener('click', () => $('#book-file')?.click());
  drop?.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      $('#book-file')?.click();
    }
  });
  drop?.addEventListener('dragover', event => { event.preventDefault(); drop.classList.add('is-over'); });
  drop?.addEventListener('dragleave', () => drop.classList.remove('is-over'));
  drop?.addEventListener('drop', event => {
    event.preventDefault();
    drop.classList.remove('is-over');
    const file = event.dataTransfer?.files?.[0];
    if (file) handleBookFile(file);
  });
  $('#book-file')?.addEventListener('change', event => {
    const file = event.target.files?.[0];
    if (file) handleBookFile(file);
  });

  $('#book-review-list')?.addEventListener('change', event => {
    const chapterCheck = event.target.closest('[data-review-chapter]');
    if (chapterCheck) {
      const id = chapterCheck.dataset.reviewChapter;
      if (chapterCheck.checked) state.reviewExcludedChapters.delete(id);
      else state.reviewExcludedChapters.add(id);
      chapterCheck.closest('.book-review-chapter')?.classList.toggle('is-excluded', !chapterCheck.checked);
      refreshReviewStats();
      updateSaveImportState();
      return;
    }
    const sectionCheck = event.target.closest('[data-review-section]');
    if (sectionCheck) {
      const id = sectionCheck.dataset.reviewSection;
      if (sectionCheck.checked) state.reviewExcludedSections.delete(id);
      else state.reviewExcludedSections.add(id);
      sectionCheck.closest('.book-review-section')?.classList.toggle('is-excluded', !sectionCheck.checked);
      refreshReviewStats();
      updateSaveImportState();
      return;
    }
    const runnable = event.target.closest('[data-review-runnable]');
    if (runnable) {
      const section = findReviewSection(runnable.dataset.reviewRunnable);
      if (section) section.runnable = runnable.checked;
    }
  });
  $('#book-review-list')?.addEventListener('input', event => {
    const titleInput = event.target.closest('[data-review-title]');
    if (!titleInput || !state.reviewDraft) return;
    const chapter = state.reviewDraft.chapters.find(item => item.id === titleInput.dataset.reviewTitle);
    if (chapter) chapter.title = titleInput.value;
  });
  $('#book-review-list')?.addEventListener('change', event => {
    const language = event.target.closest('[data-review-language]');
    if (!language) return;
    const section = findReviewSection(language.closest('[data-section-id]')?.dataset.sectionId);
    if (section) section.language = language.value;
  });

  $('#book-chapter')?.addEventListener('click', event => {
    const target = event.target.closest('[data-code-lab-section]');
    if (target) openCodeLab(target.dataset.codeLabSection);
  });
  $('#book-reader-code-lab')?.addEventListener('click', () => {
    const entries = labSections(currentChapter());
    const target = entries.find(section => section.id === state.lastLabSectionId) || entries[0];
    if (target) openCodeLab(target.id);
    else showToast('This chapter has no code or exercises to explore yet.');
  });
  $('#book-reader-lab-open')?.addEventListener('click', () => {
    const entries = labSections(currentChapter());
    const target = entries.find(section => section.id === state.lastLabSectionId) || entries[0];
    if (target) openCodeLab(target.id);
    else showToast('This chapter has no code or exercises to explore yet.');
  });
  $('#book-reader-lab-list')?.addEventListener('click', event => {
    const target = event.target.closest('[data-code-lab-section]');
    if (target) openCodeLab(target.dataset.codeLabSection);
  });
  $('#book-reader-contents-toggle')?.addEventListener('click', () => {
    const layout = $('.book-reader-layout');
    const open = layout?.classList.toggle('show-contents');
    $('#book-reader-contents-toggle')?.setAttribute('aria-expanded', String(!!open));
  });
  $('#book-reader-contents-close')?.addEventListener('click', () => {
    $('.book-reader-layout')?.classList.remove('show-contents');
    $('#book-reader-contents-toggle')?.setAttribute('aria-expanded', 'false');
    $('#book-reader-contents-toggle')?.focus({ preventScroll: true });
  });
  $('#book-library-grid')?.addEventListener('click', event => {
    const card = event.target.closest('[data-book-id]');
    if (!card) return;
    if (event.target.closest('button')) return;
    openBook(card.dataset.bookId);
  });

  window.addEventListener('popstate', () => {
    const id = new URLSearchParams(location.search).get('book');
    if (id) openBook(id);
    else setView('library');
  });
}

function findReviewSection(id) {
  for (const chapter of state.reviewDraft?.chapters || []) {
    const section = chapter.sections.find(item => item.id === id);
    if (section) return section;
  }
  return null;
}

async function init() {
  const entitlement = bookEntitlement();
  const badge = $('#book-access-badge');
  if (badge) {
    badge.textContent = entitlement.label;
    badge.title = entitlement.detail;
  }
  bindEvents();
  updateProviderNote();
  await refreshLibrary();
  const requestedBook = new URLSearchParams(location.search).get('book');
  if (requestedBook) await openBook(requestedBook);
  else setView('library');
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init, { once: true });
} else {
  init();
}
