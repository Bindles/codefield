import { downloadBlob } from './download.js';
import { copyText } from './clipboard.js';
import { buildBackup, previewBackup, restoreBackup } from './backup.js';
import {
  copySafeDetails,
  exportRecoveryBackup,
  formatBytes,
  quotaRecoveryPlan,
  retryWithQuotaRecovery
} from './storage-recovery.js';
import { renderStatus } from './status-view.js';
import { emitFileOperation } from './ai-run-file-source.js';
import {mountPaneWidths} from './pane-widths.js';
import {addProject,previewProject,readProject,setIncluded,REASONS} from './folder-import.js';
import {findFiles,indexFiles} from './file-finder.js';
import {diffLines,diffStats,renameNote,versionTitle} from './version-diff.js';
import {moveMany,nextSelection,undoMove} from './file-batch.js';
import {createEditor} from './workspace-editor.js';
import {markdownToText, renderMarkdown} from './markdown.js';
import {
  createFile,
  createFolder,
  createProblemWorkspace,
  trashEntry, restoreTrash, saveFailure, LIBRARY_KEY,
  descendants,
  duplicateEntry,
  ensureFolder,
  entriesFor,
  exportLibrary,
  extensionFor,
  findByPath,
  findEntry,
  hasExtension,
  importLibrary,
  isConflictVersion,
  libraryExportStatus,
  isDescendant,
  languageFromFileName,
  LANGUAGE_EXTENSIONS,
  languageName,
  listProblems,
  libraryRevision,
  loadLibrary,
  moveEntry,
  pathFor,
  pathSegments,
  prettyProblemName,
  renameEntry,
  resolveConflict,
  restoreVersion,
  safeSlug,
  saveLibraryAtomic,
  saveLibraryWithMerge,
  saveVersion,
  writeFile
} from './workspace-library.js';

const $ = selector => document.querySelector(selector);
const treeEl = $('#file-tree');
const tabsEl = $('#file-tabs');
const breadcrumbEl = $('#file-breadcrumb');
const editorHost = $('#file-editor');
const emptyEl = $('#file-empty');
const metaEl = $('#file-meta');
const historyEl = $('#file-history');
const versionsEl = $('#file-versions');
const statusEl = $('#file-status');
const saveStateEl = $('#save-state');
const searchEl = $('#file-search');
const scopeEl = $('#file-scope');
const dialogEl = $('#file-dialog');
const previewButton = $('#file-preview');
const previewEl = $('#file-preview-pane');

const languageOptions = Object.entries(LANGUAGE_EXTENSIONS)
  .filter(([language]) => !['markdown', 'json', 'text'].includes(language))
  .map(([value]) => ({value, label: languageName(value)}))
  .concat([{value: 'markdown', label: 'Markdown'}, {value: 'text', label: 'Plain text'}]);

let library = loadLibrary();
let expanded = new Set(library.ui.expandedFolderIds || []);
let tabs = [...(library.ui.openTabIds || [])];
let activeId = library.ui.activeFileId || '';
let selectedId = activeId;
let selectedIds = new Set(selectedId ? [selectedId] : []);
let selectionAnchor = selectedId;
let lastMoveUndo = null;
let editor = null;
let mountedId = '';
let saveTimer = 0;
let dirty = false;
let query = '';
let scope = 'all';
let previewing = false;
let draggedId = '';
let lastRestore = null;

const visibleTreeOrder = () => [...treeEl.querySelectorAll('.file-node')].map(node => node.dataset.id);

function visibleSelectedIds() {
  const order = visibleTreeOrder();
  return [...selectedIds].filter(id => order.includes(id) && validEntry(id));
}

function focusTreeNode(id) {
  requestAnimationFrame(() => {
    treeEl.querySelector('.file-node[data-id="' + CSS.escape(id) + '"] .file-node-main')?.focus({preventScroll: true});
  });
}

function applyTreeSelection(id, {shift = false, toggle = false} = {}) {
  const order = visibleTreeOrder();
  const next = nextSelection({ids: [...selectedIds], anchorId: selectionAnchor, order}, id, {shift, toggle, order});
  selectedIds = new Set(next.ids);
  selectionAnchor = next.anchorId;
  if (selectedIds.has(id)) selectedId = id;
  renderTree();
  updateToolbar();
  focusTreeNode(id);
}

// A direct change to selectedId replaces the group. A group selection keeps it.
function syncSelection() {
  selectedIds = new Set([...selectedIds].filter(validEntry));
  if (validEntry(selectedId) && !selectedIds.has(selectedId)) {
    selectedIds = new Set([selectedId]);
    selectionAnchor = selectedId;
  }
  if (!validEntry(selectedId) && selectedIds.size) selectedId = [...selectedIds][0];
  if (!selectedIds.size && validEntry(selectedId)) selectedIds.add(selectedId);
}

treeEl.addEventListener('keydown', event => {
  const node = event.target.closest?.('.file-node');
  if (!node) return;
  const order = visibleTreeOrder();
  const at = order.indexOf(node.dataset.id);
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'a') {
    event.preventDefault();
    selectedIds = new Set(order);
    selectionAnchor = order[0] || '';
    if (order.length) selectedId = order[0];
    renderTree();
    updateToolbar();
    return;
  }
  if (event.key === 'Escape') {
    selectedIds = new Set(validEntry(selectedId) ? [selectedId] : []);
    selectionAnchor = selectedId;
    renderTree();
    updateToolbar();
    return;
  }
  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
  const next = order[at + (event.key === 'ArrowDown' ? 1 : -1)];
  if (!next) return;
  event.preventDefault();
  if (event.shiftKey) {
    const result = nextSelection({ids: [...selectedIds], anchorId: selectionAnchor, order}, next, {shift: true, order});
    selectedIds = new Set(result.ids);
    selectionAnchor = result.anchorId;
  } else {
    selectedIds = new Set([next]);
    selectionAnchor = next;
  }
  selectedId = next;
  renderTree();
  updateToolbar();
  focusTreeNode(next);
});

function setStatus(text, state = '') {
  if(saveFailure(library)){text=saveFailure(library);state='error'}
  statusEl.textContent = text;
  if (state) statusEl.dataset.state = state;
  else delete statusEl.dataset.state;
}

function setSaveState(text) {
  saveStateEl.textContent = saveFailure(library)?'Not saved':text;
}

function copyRedactedDetails(error, usage) {
  return copyText(copySafeDetails({
    error,
    usage,
    context: {surface: 'Files', operation: 'storage recovery'}
  }));
}

function showFileFailure(message, {retry = null, operation = 'file action'} = {}) {
  const error = message instanceof Error ? message : new Error(message);
  renderStatus(statusEl, {
    state: 'failed',
    surface: 'projects.html',
    surfaceName: 'Files',
    cause: error.message,
    nextStep: 'Check the file or action, then try again. Your files stay in the library.',
    handlers: {
      retry: retry || (() => {
        openRecoveryDialog({error});
        return {ok: true, keptInput: true};
      })
    },
    copy: text => copyText(text),
    details: {context: {surface: 'Files', operation}}
  });
}

function downloadBackup() {
  const backup = buildBackup(globalThis.localStorage);
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 16);
  downloadBlob(new Blob([JSON.stringify(backup, null, 2)], {type: 'application/json'}), `codefield-backup-${stamp}.json`);
  return backup;
}

function openRecoveryDialog({error = null, notice = ''} = {}) {
  if (!dialogEl || typeof dialogEl.showModal !== 'function') return;
  const storage = globalThis.localStorage;
  let currentError = error;
  let plan = quotaRecoveryPlan(storage, currentError);
  const form = document.createElement('form');
  form.className = 'files-dialog';
  form.noValidate = true;
  const head = document.createElement('div');
  head.className = 'files-dialog-head';
  const heading = document.createElement('div');
  const eyebrow = document.createElement('p');
  eyebrow.className = 'files-eyebrow';
  eyebrow.textContent = 'STORAGE RECOVERY';
  const title = document.createElement('h2');
  title.id = 'file-dialog-title';
  title.textContent = plan.title;
  const description = document.createElement('p');
  description.className = 'files-dialog-description';
  description.textContent = plan.cause;
  heading.append(eyebrow, title, description);
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'files-dialog-close';
  close.textContent = '✕';
  close.setAttribute('aria-label', 'Close dialog');
  close.onclick = () => dialogEl.close();
  head.append(heading, close);

  const fields = document.createElement('div');
  fields.className = 'files-dialog-fields';
  const usageLine = document.createElement('p');
  usageLine.className = 'files-dialog-description';
  const renderUsage = () => {
    usageLine.textContent = `Using ${formatBytes(plan.usage.usedBytes)} of ${formatBytes(plan.usage.quotaBytes)} (${plan.usage.percent}%) in ${plan.usage.entries} entries.`;
  };
  renderUsage();
  fields.append(usageLine);
  if (plan.cleanup.length) {
    const cleanupTitle = document.createElement('p');
    cleanupTitle.className = 'files-dialog-description';
    cleanupTitle.textContent = `Safe cleanup (${formatBytes(plan.cleanupBytes)}). Pending migration data is never removed.`;
    fields.append(cleanupTitle);
    for (const item of plan.cleanup) {
      const label = document.createElement('label');
      const box = document.createElement('input');
      box.type = 'checkbox';
      box.checked = true;
      box.dataset.cleanupKey = item.key;
      label.append(box, document.createTextNode(` ${item.reason} · ${formatBytes(item.bytes)}`));
      fields.append(label);
    }
  } else {
    const none = document.createElement('p');
    none.className = 'files-dialog-description';
    none.textContent = plan.actions[0]?.detail || 'No safe automatic cleanup was found.';
    fields.append(none);
  }
  const errorEl = document.createElement('p');
  errorEl.className = 'files-dialog-error';
  errorEl.hidden = !notice;
  if (notice) errorEl.textContent = notice;
  errorEl.setAttribute('role', 'alert');
  const actions = document.createElement('div');
  actions.className = 'files-dialog-actions';
  const cancel = document.createElement('button');
  cancel.type = 'button';
  cancel.className = 'files-button';
  cancel.textContent = 'Close';
  cancel.onclick = () => dialogEl.close();
  const exportButton = document.createElement('button');
  exportButton.type = 'button';
  exportButton.className = 'files-button';
  exportButton.textContent = 'Export backup';
  exportButton.onclick = () => {
    try {
      syncEditorForSave();
      updateLibraryUi();
      const backup = exportRecoveryBackup(backupStorageWithLibrary(storage, library));
      const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 16);
      downloadBlob(new Blob([JSON.stringify(backup, null, 2)], {type: 'application/json'}), `codefield-recovery-${stamp}.json`);
      errorEl.textContent = `Exported ${backup.counts.entries} entries, including the open file edit.`;
      errorEl.hidden = false;
    } catch (exportError) {
      errorEl.textContent = exportError.message || 'Could not export a backup.';
      errorEl.hidden = false;
    }
  };
  const copyButton = document.createElement('button');
  copyButton.type = 'button';
  copyButton.className = 'files-button';
  copyButton.textContent = 'Copy details';
  copyButton.onclick = async () => {
    await copyRedactedDetails(currentError, plan.usage);
    errorEl.textContent = 'Copied redacted storage details.';
    errorEl.hidden = false;
  };
  const retryButton = document.createElement('button');
  retryButton.type = 'button';
  retryButton.className = 'files-button primary';
  retryButton.textContent = 'Try saving again';
  retryButton.onclick = async () => {
    retryButton.disabled = true;
    const cleanup = [...form.querySelectorAll('[data-cleanup-key]:checked')].map(input => input.dataset.cleanupKey);
    let wrote = null;
    const result = await retryWithQuotaRecovery({
      storage,
      cleanup,
      action: async () => {
        wrote = syncEditorForSave();
        updateLibraryUi();
        const baseSource = libraryRevision(library);
        if (!saveLibraryWithMerge(library)) throw new Error(saveFailure(library) || 'Browser storage is still full.');
        dirty = false;
        if (wrote) emitProjectWrite(wrote.file, wrote.before);
        repairConcurrentSave(baseSource);
        return true;
      }
    });
    retryButton.disabled = false;
    if (result.ok) {
      dialogEl.close();
      setSaveState('Saved locally');
      setStatus(`Saved locally. Using ${formatBytes(result.usage.usedBytes)} of ${formatBytes(result.usage.quotaBytes)} (${result.usage.percent}%).`, 'success');
      return;
    }
    currentError = result.error || currentError;
    openRecoveryDialog({
      error: currentError,
      notice: `Could not save yet. ${currentError?.message || 'Free more space or export a backup.'}`
    });
  };
  actions.append(cancel, copyButton, exportButton, retryButton);
  form.append(head, fields, errorEl, actions);
  if (dialogEl.open) dialogEl.close();
  dialogEl.replaceChildren(form);
  dialogEl.showModal();
  queueMicrotask(() => retryButton.focus());
}

function openRestoreDialog(text, fileName = 'backup') {
  let preview;
  try {
    preview = previewBackup(globalThis.localStorage, text);
  } catch (error) {
    showFileFailure(error.message, {
      retry: () => {
        document.querySelector('#backup-input')?.click();
        return {ok: true, keptInput: true};
      },
      operation: 'restore backup'
    });
    return;
  }
  if (!dialogEl || typeof dialogEl.showModal !== 'function') return;
  const form = document.createElement('form');
  form.className = 'files-dialog';
  form.noValidate = true;
  const head = document.createElement('div');
  head.className = 'files-dialog-head';
  const heading = document.createElement('div');
  const eyebrow = document.createElement('p');
  eyebrow.className = 'files-eyebrow';
  eyebrow.textContent = 'RESTORE BACKUP';
  const title = document.createElement('h2');
  title.id = 'file-dialog-title';
  title.textContent = 'Preview restore';
  const description = document.createElement('p');
  description.className = 'files-dialog-description';
  const exported = preview.exportedAt ? ` · exported ${preview.exportedAt.slice(0, 10)}` : '';
  description.textContent = `${fileName} · format ${preview.version}${preview.legacy ? ' (legacy)' : ''}${exported}. Nothing is written until you confirm.`;
  heading.append(eyebrow, title, description);
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'files-dialog-close';
  close.textContent = '✕';
  close.setAttribute('aria-label', 'Close dialog');
  close.onclick = () => dialogEl.close();
  head.append(heading, close);

  const fields = document.createElement('div');
  fields.className = 'files-dialog-fields';
  const summary = document.createElement('p');
  summary.className = 'files-dialog-description';
  summary.textContent = `New: ${preview.summary.new} · Same: ${preview.summary.same} · Conflicts: ${preview.summary.conflict} · Local only: ${preview.summary.localOnly}`;
  fields.append(summary);

  const modeLabel = document.createElement('label');
  modeLabel.textContent = 'Restore mode';
  const mode = document.createElement('select');
  mode.name = 'restore-mode';
  mode.add(new Option('Merge: keep local-only entries', 'merge'));
  mode.add(new Option('Replace: remove local-only entries', 'replace'));
  modeLabel.append(mode);
  const modeHelp = document.createElement('small');
  modeHelp.textContent = 'Merge keeps local work that is not in the backup. Replace removes local-only Codefield entries.';
  modeLabel.append(modeHelp);
  fields.append(modeLabel);

  for (const [index, item] of preview.conflicts.entries()) {
    const label = document.createElement('label');
    label.textContent = `Conflict: ${item.key} · backup ${formatBytes(item.backupBytes)} · local ${formatBytes(item.localBytes)}`;
    const choice = document.createElement('select');
    choice.name = `conflict-${index}`;
    choice.add(new Option('Choose what to keep…', ''));
    choice.add(new Option('Use backup value', 'backup'));
    choice.add(new Option('Keep local value', 'local'));
    choice.add(new Option('Keep both: backup value plus a conflict copy', 'both'));
    label.append(choice);
    fields.append(label);
  }

  const errorEl = document.createElement('p');
  errorEl.className = 'files-dialog-error';
  errorEl.hidden = true;
  errorEl.setAttribute('role', 'alert');
  const actions = document.createElement('div');
  actions.className = 'files-dialog-actions';
  const cancel = document.createElement('button');
  cancel.type = 'button';
  cancel.className = 'files-button';
  cancel.textContent = 'Cancel';
  cancel.onclick = () => dialogEl.close();
  const submit = document.createElement('button');
  submit.type = 'submit';
  submit.className = 'files-button primary';
  submit.textContent = 'Restore backup';
  actions.append(cancel, submit);
  form.append(head, fields, errorEl, actions);
  form.onsubmit = event => {
    event.preventDefault();
    const restoreMode = mode.value === 'replace' ? 'replace' : 'merge';
    const choices = {};
    let missing = false;
    for (const [index, item] of preview.conflicts.entries()) {
      const selected = form.querySelector(`[name="conflict-${index}"]`)?.value || '';
      if (!selected) missing = true;
      else choices[item.key] = selected;
    }
    if (missing) {
      errorEl.textContent = 'Choose backup, local, or both for each conflict before restoring.';
      errorEl.hidden = false;
      return;
    }
    try {
      const result = restoreBackup(globalThis.localStorage, text, {mode: restoreMode, choices});
      if (!result.ok) {
        errorEl.textContent = result.message || 'Choose what to do with each conflict before restoring.';
        errorEl.hidden = false;
        return;
      }
      const message = `Restored ${result.restored} entries${result.removed ? `, removed ${result.removed}` : ''}${result.keptBoth ? `, kept ${result.keptBoth} conflict copies` : ''}.`;
      try { sessionStorage.setItem('codefield.files.restore-notice', message); } catch {}
      dialogEl.close();
      location.reload();
    } catch (error) {
      errorEl.textContent = error.message || 'Could not restore this backup. Your previous work was kept.';
      errorEl.hidden = false;
    }
  };
  if (dialogEl.open) dialogEl.close();
  dialogEl.replaceChildren(form);
  dialogEl.showModal();
  queueMicrotask(() => form.querySelector('select')?.focus());
}

function validFile(id) {
  const entry = findEntry(library, id);
  return entry?.type === 'file' ? entry : null;
}

function validEntry(id) {
  return findEntry(library, id);
}

function isNoteEntry(entry) {
  return entry?.type === 'file' && (entry.kind === 'note' || entry.language === 'markdown');
}

function syncPreviewControls() {
  const file = validFile(activeId);
  if (!file) {
    previewButton.hidden = true;
    previewEl.hidden = true;
    previewing = false;
    return;
  }
  const canPreview = file.language === 'markdown';
  previewButton.hidden = !canPreview;
  previewButton.disabled = !canPreview;
  if (!canPreview) previewing = false;
  if (previewing) {
    previewEl.innerHTML = renderMarkdown(file.code || '');
    previewEl.hidden = false;
    editorHost.hidden = true;
    previewButton.textContent = 'Edit';
    previewButton.setAttribute('aria-pressed', 'true');
  } else {
    previewEl.hidden = true;
    editorHost.hidden = !editor;
    previewButton.textContent = 'Preview';
    previewButton.setAttribute('aria-pressed', 'false');
  }
}

function expandAncestors(id) {
  let entry = findEntry(library, id);
  while (entry && entry.parentId !== 'root') {
    expanded.add(entry.parentId);
    entry = findEntry(library, entry.parentId);
  }
}

function ensureWelcome() {
  if (!library.entries.length && !library.trash.length && !saveFailure(library)) {
    const file = createFile(library, {
      name: 'welcome.md',
      language: 'markdown',
      code: `# Welcome to Files

This is one local library for every language you work in.

- Use the Explorer to make folders and files.
- Use **New problem folder** for LeetCode work.
- Each problem gets one folder, one file per language, and a version trail.
- The same library powers Practice, the compact **Files** dialog, and the LeetCode extension.

Start by renaming this file, creating a folder, or adding a problem.`
    });
    activeId = file.id;
    tabs = [file.id];
    selectedId = file.id;
  }
  // A shared ?file= URL wins over the last tab. It accepts an entry id or a
  // readable path so links stay useful without exposing storage internals.
  const requested = new URLSearchParams(location.search).get('file');
  const requestedEntry = requested ? findEntry(library, requested) || findByPath(library, requested) : null;
  if (requestedEntry?.type === 'file') { activeId = requestedEntry.id; selectedId = activeId; }
  if (!validFile(activeId)) activeId = library.entries.find(entry => entry.type === 'file')?.id || '';
  tabs = [...new Set(tabs.filter(id => validFile(id)))].slice(0, 12);
  if (activeId && !tabs.includes(activeId)) tabs.unshift(activeId);
  if (!validEntry(selectedId)) selectedId = activeId || library.entries[0]?.id || '';
  if (activeId) expandAncestors(activeId);
}

function repairConcurrentSave(baseSource) {
  if (!baseSource || typeof BroadcastChannel === 'undefined' || !globalThis.navigator?.locks) return;
  try {
    const snapshot = structuredClone(library);
    saveLibraryAtomic(snapshot, undefined, {baseSource, repair: true}).catch(() => {});
  } catch {}
}

function emitProjectWrite(file, before) {
  if (!file || file.code === before) return;
  emitFileOperation({
    path: pathFor(library, file.id),
    action: 'write',
    code: file.code,
    language: file.language,
    revision: file.updatedAt
  });
}

function syncEditorForSave() {
  const current = validFile(mountedId);
  let wrote = null;
  if (dirty && editor && current && current.code !== editor.getValue()) {
    const before = current.code;
    current.code = editor.getValue();
    current.updatedAt = new Date().toISOString();
    if (current.code !== before) wrote = {file: current, before};
  }
  return wrote;
}

function updateLibraryUi() {
  if (activeId && activeId !== mountedId) remember(activeId);
  library.ui = {
    activeFileId: activeId || '',
    openTabIds: tabs.slice(0, 12),
    expandedFolderIds: [...expanded].filter(id => findEntry(library, id)?.type === 'folder').slice(0, 200)
  };
}

function backupStorageWithLibrary(storage, currentLibrary) {
  const keys = [];
  try {
    for (let index = 0; index < (storage?.length || 0); index += 1) {
      const key = storage.key(index);
      if (typeof key === 'string') keys.push(key);
    }
  } catch {}
  if (!keys.includes(LIBRARY_KEY)) keys.push(LIBRARY_KEY);
  const snapshot = JSON.stringify(currentLibrary);
  return {
    length: keys.length,
    key: index => keys[index] ?? null,
    getItem: key => key === LIBRARY_KEY ? snapshot : (storage?.getItem?.(key) ?? null)
  };
}

function persist() {
  // A UI change (pin, folder toggle) can precede the editor debounce.
  const wrote = syncEditorForSave();
  updateLibraryUi();
  const baseSource = libraryRevision(library);
  if (saveLibraryWithMerge(library)) {
    dirty=false;
    if (wrote) emitProjectWrite(wrote.file, wrote.before);
    repairConcurrentSave(baseSource);
    return true;
  }
  dirty=true;
  const failure = saveFailure(library) || 'Browser storage is full or unavailable. Export the library before closing.';
  const quota = /quota|full/i.test(failure);
  const error = Object.assign(new Error(failure), {name: quota ? 'QuotaExceededError' : 'StorageError'});
  renderStatus(statusEl, {
    state: quota ? 'quota' : 'failed',
    surface: 'projects.html',
    surfaceName: 'Files',
    cause: failure,
    nextStep: 'Open Storage recovery to export a backup, free safe space, or try again. Your files stay in the library.',
    handlers: {
      retry: () => {
        openRecoveryDialog({error});
        return {ok: true, keptInput: true};
      }
    },
    copy: text => copyText(text),
    details: {context: {surface: 'Files', operation: 'save file'}}
  });
  setSaveState('Not saved');
  if (!dialogEl.open) openRecoveryDialog({error});
  return false;
}

function syncUrl() {
  const url = new URL(location.href);
  if (activeId && validFile(activeId)) url.searchParams.set('file', activeId);
  else url.searchParams.delete('file');
  history.replaceState(null, '', url);
}

function scheduleSave() {
  dirty = true;
  setSaveState('Saving…');
  clearTimeout(saveTimer);
  saveTimer = setTimeout(flushEditor, 550);
}

function flushEditor() {
  clearTimeout(saveTimer);
  const file = validFile(mountedId);
  if (!editor || !file) return !dirty || persist();
  const before = file.code;
  if (file.code !== editor.getValue()) {
    file.code = editor.getValue();
    file.updatedAt = new Date().toISOString();
    library.updatedAt = file.updatedAt;
  }
  const saved = persist();
  dirty = !saved;
  if (saved) {
    if (file.code !== before) emitProjectWrite(file, before);
    setSaveState('Saved locally');
    setStatus('Saved locally', 'success');

  }
  return saved;
}

function renderTabs() {
  tabsEl.replaceChildren();
  const open = tabs.map(id => validFile(id)).filter(Boolean);
  if (!open.length) {
    const empty = document.createElement('span');
    empty.className = 'file-tabs-empty';
    empty.textContent = 'No files open';
    tabsEl.append(empty);
    return;
  }
  for (const file of open) {
    const tab = document.createElement('div');
    tab.className = 'file-tab' + (file.id === activeId ? ' is-active' : '');
    tab.setAttribute('role', 'presentation');
    const openButton = document.createElement('button');
    openButton.type = 'button';
    openButton.className = 'file-tab-open';
    openButton.textContent = file.name;
    openButton.title = pathFor(library, file.id);
    openButton.setAttribute('role', 'tab');
    openButton.setAttribute('aria-selected', String(file.id === activeId));
    openButton.onclick = () => openFile(file.id);
    const closeButton = document.createElement('button');
    closeButton.type = 'button';
    closeButton.className = 'file-tab-close';
    closeButton.textContent = '✕';
    closeButton.setAttribute('aria-label', `Close ${file.name}`);
    closeButton.onclick = event => {
      event.stopPropagation();
      closeTab(file.id);
    };
    tab.append(openButton, closeButton);
    tabsEl.append(tab);
  }
}

let view='tree', finderIndex;
const el=(tag,text,cls='')=>Object.assign(document.createElement(tag),{textContent:text,className:cls});
function fileCountInFolder(id) {
  return finderIndex?.counts.get(id)||0;
}
function listMatches(term,filter){
  return findFiles(finderIndex,term,{scope:filter,pins:library.pins,recent:library.recent});
}
function setView(next,clear=false){
  view=next;
  if(clear){query=searchEl.value='';scope=scopeEl.value='all'}
  renderTree();
  treeEl.scrollTop=0;
}
function revealEntry(entry,line){
  selectedId = entry.id;
  selectedIds = new Set([entry.id]);
  selectionAnchor = entry.id;
  if(entry.type==='file'){
    if(dirty&&!flushEditor())return;
    if(previewing&&activeId===entry.id)togglePreview();
    openFile(entry.id,{focus:true});
    const input=editorHost.querySelector('textarea');
    if(line && input){
      const lines=input.value.split('\n');
      const start=lines.slice(0,line-1).reduce((n,s)=>n+s.length+1,0);
      input.setSelectionRange(start,start+(lines[line-1]?.length||0));
      input.scrollTop=Math.max(0,(line-3)*parseFloat(getComputedStyle(input).lineHeight));
    }
    if(matchMedia('(max-width:760px)').matches)requestAnimationFrame(()=>{
      if(activeId===entry.id)editorHost.scrollIntoView({block:'start',behavior:'instant'});
    });
    return;
  }
  expandAncestors(entry.id);
  expanded.add(entry.id);
  selectedId=entry.id;
  setView('tree',true);updateToolbar();
  treeEl.querySelector('.is-selected')?.scrollIntoView({block:'nearest'});
}
function renderTrash(){
  const bins=library.trash;
  $('#finder-status').textContent='Stored on this device · excluded from exports';
  bins.forEach((batch,i)=>{
    const row=el('div','','trash-item');
    const restore=el('button','Restore'), remove=el('button','Delete forever');
    row.append(el('strong',batch.path),el('small',batch.entries.length+(batch.entries.length===1?' item · ':' items · ')+new Date(batch.deletedAt).toLocaleDateString()),restore,remove);
    restore.onclick=()=>{
      if(!flushEditor())return;
      const restored=restoreTrash(library,i);
      if(!restored||!persist())return;
      setView('tree',true);revealEntry(restored);renderStats();
      setStatus('Restored '+pathFor(library,restored.id),'success');
    };
    remove.onclick=()=>{
      if(!confirm('Permanently delete '+batch.path+' and its versions?'))return;
      library.trash.splice(i,1);
      if(!persist())library.trash.splice(i,0,batch);
      renderTree();
    };
    treeEl.append(row);
  });
}

function renderTree(reuse=false) {
  treeEl.replaceChildren();
  if(!reuse||!finderIndex)finderIndex=indexFiles(library.entries);
  const flat=view!=='tree'||Boolean(query.trim())||scope!=='all';
  treeEl.classList.toggle('flat-files',flat);
  treeEl.setAttribute('role',flat?'region':'tree');
  for(const b of document.querySelectorAll('#file-views button')){
    b.setAttribute('aria-pressed',String(b.dataset.view===view));
    if(b.dataset.view==='trash')b.textContent='Trash'+(library.trash.length?' '+library.trash.length:'');
  }
  searchEl.disabled=view==='trash';
  scopeEl.disabled=view==='trash';
  const status=$('#finder-status');
  status.textContent='';
  if(view==='trash')renderTrash();
  else if(flat){
    const rows=listMatches(query,scope).filter(({entry})=>view==='pinned'?library.pins.includes(entry.id):view==='recent'?library.recent.includes(entry.id):true);
    if(view==='recent'&&!query)rows.sort((a,b)=>library.recent.indexOf(a.entry.id)-library.recent.indexOf(b.entry.id));
    const reset=el('button','Clear');
    reset.onclick=()=>setView('tree',true);
    status.append(rows.length+' matches',reset);
    let limit=0;
    const more=el('button','Show more','files-button');
    more.onclick=()=>{
      more.remove();
      for(const hit of rows.slice(limit,limit+80)){
        const node=nodeFor(hit.entry,0);
        node.removeAttribute('role');node.removeAttribute('aria-level');
        node.querySelector('.file-node-toggle')?.remove();
        const main=node.querySelector('.file-node-main');
        main.onclick=()=>revealEntry(hit.entry,hit.line);
        const line=hit.line?'Line '+hit.line+' · '+hit.snippet:hit.path;
        main.append(el('small',line,'hit-context'));
        main.title=hit.path+'\n'+line;
        treeEl.append(node);
      }
      limit+=80;
      if(limit<rows.length)treeEl.append(more);
    };
    more.onclick();
  }else{
    const walk=(parent,depth)=>{
      for(const item of finderIndex.children.get(parent)||[]){
        treeEl.append(nodeFor(item,depth));
        if(item.type==='folder'&&expanded.has(item.id))walk(item.id,depth+1);
      }
    };
    walk('root',0);
  }
  if(!treeEl.children.length){
    const empty=el('div',null,'file-tree-empty');
    const backToFiles=()=>{setView('tree',true);return {ok:true,keptInput:true}};
    if(flat&&view!=='trash'&&view!=='pinned'&&view!=='recent'){
      renderStatus(empty,{
        state:'no-results',
        surface:'projects.html',
        surfaceName:'Files',
        cause:'No file name, path, or code matches this search.',
        nextStep:'Edit the search text or clear the filter. Your search stays in the field.',
        handlers:{'edit-query':()=>{searchEl.focus();searchEl.select?.();return {ok:true,keptInput:true}}}
      });
    }else if(view==='trash'){
      renderStatus(empty,{
        state:'empty',surface:'projects.html',surfaceName:'Files',
        cause:'Trash is empty.',nextStep:'Open all files to keep working.',
        action:{id:'open',label:'Open all files'},handlers:{open:backToFiles}
      });
    }else if(view==='pinned'){
      renderStatus(empty,{
        state:'empty',surface:'projects.html',surfaceName:'Files',
        cause:'No pinned files yet.',nextStep:'Pin a file or folder to keep it here.',
        action:{id:'open',label:'Open all files'},handlers:{open:backToFiles}
      });
    }else if(view==='recent'){
      renderStatus(empty,{
        state:'empty',surface:'projects.html',surfaceName:'Files',
        cause:'Files you open will appear here.',nextStep:'Open a file from all files.',
        action:{id:'open',label:'Open all files'},handlers:{open:backToFiles}
      });
    }else{
      renderStatus(empty,{
        state:'empty',surface:'projects.html',surfaceName:'Files',
        cause:'The library has no files yet.',nextStep:'Create a file or import a folder to begin.',
        action:{id:'create',label:'Create a file'},handlers:{create:()=>{newFileDialog();return {ok:true,keptInput:true}}}
      });
    }
    treeEl.append(empty);
  }
  updateToolbar();
  renderBreadcrumb();
}

function mountFinder(){
  const dialog=$('#finder'),input=$('#finder-input'),hits=$('#finder-hits'),preview=$('#finder-preview');
  let rows=[],cursor=-1;
  function show(index){
    const hit=rows[index];
    if(!hit)return;
    hits.children[cursor]?.setAttribute('aria-selected','false');
    cursor=index;
    const choice=hits.children[index];
    choice.setAttribute('aria-selected','true');
    choice.scrollIntoView({block:'nearest'});
    input.setAttribute('aria-activedescendant',choice.id);
    const {entry,path,line,problem}=hit;
    const open=el('button',entry.type==='file'?'Open file':'Show folder','files-button primary');
    open.onclick=()=>{dialog.close();revealEntry(entry,line)};
    preview.scrollTop=0;preview.replaceChildren(el('strong',entry.name),el('small',path),open);
    if(problem)preview.append(el('p',problem.title||problem.slug));
    if(entry.type==='file'){
      preview.append(el('small',[languageName(entry.language),entry.versions.length+' versions',new Date(entry.updatedAt).toLocaleDateString()].join(' · ')));
      const code=el('pre','');
      const from=Math.max(0,(line||1)-5);
      for(const [i,str] of entry.code.split('\n').slice(from,from+60).entries()){
        code.append(el(from+i+1===line?'mark':'span',String(from+i+1).padStart(3)+'   '+str.slice(0,350)+'\n'));
      }
      preview.append(code);
      const mark=code.querySelector('mark');
      if(mark)preview.scrollTop=Math.max(0,mark.getBoundingClientRect().bottom-preview.getBoundingClientRect().bottom+16);
    }else{
      for(const child of (finderIndex.children.get(entry.id)||[]).slice(0,18))preview.append(el('p',child.name));
    }
  }
  function search(){
    hits.replaceChildren();preview.replaceChildren();cursor=-1;
    input.removeAttribute('aria-activedescendant');
    const found=listMatches(input.value,'all');
    rows=found.slice(0,100);
    $('#finder-count').textContent=found.length>100?'Top 100 of '+found.length:found.length+(found.length===1?' result':' results');
    rows.forEach((hit,i)=>{
      const item=el('button','','finder-hit');
      item.id='finder-hit-'+i;
      item.setAttribute('role','option');
      item.tabIndex=-1;
      item.append(el('strong',(hit.pinned?'★  ':'')+hit.entry.name),el('small',hit.path));
      if(hit.line)item.append(el('code','L'+hit.line+' · '+hit.snippet));
      item.onpointermove=e=>{if(e.pointerType==='mouse'&&cursor!==i)show(i)};
      item.onclick=()=>{dialog.close();revealEntry(hit.entry,hit.line)};
      hits.append(item);
    });
    if(!rows.length)hits.append(el('p','No matches. Try a shorter name or remove a filter.'));
    else show(0);
  }
  input.setAttribute('role','combobox');input.setAttribute('aria-controls','finder-hits');
  input.setAttribute('aria-expanded','true');
  input.oninput=search;
  input.onkeydown=e=>{
    if(e.isComposing)return;
    if(e.key==='Enter'){e.preventDefault();hits.children[cursor]?.click()}
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){
      e.preventDefault();show(Math.max(0,Math.min(rows.length-1,cursor+(e.key==='ArrowDown'?1:-1))));
    }
  };
  $('#quick-open').onclick=()=>{
    if(dirty)flushEditor();
    finderIndex=indexFiles(library.entries);
    input.value=query;dialog.showModal();search();input.focus();input.select();
  };
  $('#finder-close').onclick=()=>dialog.close();
  for(const hint of dialog.querySelectorAll('.finder-hints button'))hint.onclick=()=>{
    const token=hint.textContent;
    const terms=input.value.trim().split(/\s+/);
    if(!terms.includes(token))input.value=[...terms,token].join(' ').trim()+' ';
    search();input.focus();
  };
  for(const b of document.querySelectorAll('#file-views button'))b.onclick=()=>setView(b.dataset.view,true);
  $('#file-pin').onclick=()=>{
    if(!validEntry(selectedId))return;
    library.pins=library.pins.includes(selectedId)?library.pins.filter(id=>id!==selectedId):[selectedId,...library.pins];
    persist();renderTree();updateToolbar();
  };
}


function hasInternalDrag(event) {
  return [...(event.dataTransfer?.types || [])].includes(INTERNAL_DRAG);
}

function hasFileDrag(event) {
  return [...(event.dataTransfer?.types || [])].includes('Files');
}

function draggedEntryId(event) {
  return draggedId || event.dataTransfer?.getData(INTERNAL_DRAG) || '';
}

function canMoveInto(id, parentId) {
  const entry = findEntry(library, id);
  if (!entry) return false;
  if (parentId === entry.id) return false;
  if (parentId !== 'root' && findEntry(library, parentId)?.type !== 'folder') return false;
  if (entry.type === 'folder' && isDescendant(library, entry.id, parentId)) return false;
  return true;
}

function beginEntryDrag(event, entry, node) {
  draggedId = entry.id;
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData(INTERNAL_DRAG, entry.id);
    event.dataTransfer.setData('text/plain', pathFor(library, entry.id));
  }
  node.classList.add('is-dragging');
  setStatus(`Move ${entry.name} onto a folder`);
}

function endEntryDrag() {
  draggedId = '';
  treeEl.classList.remove('is-drop-target');
  treeEl.querySelectorAll('.is-dragging, .is-drop-target, .is-drop-blocked').forEach(node => {
    node.classList.remove('is-dragging', 'is-drop-target', 'is-drop-blocked');
  });
}

function handleNodeDragOver(event, node, parentId) {
  const internal = hasInternalDrag(event);
  const files = hasFileDrag(event);
  if (!internal && !files) return;
  const allowed = !internal || canMoveInto(draggedEntryId(event), parentId);
  treeEl.classList.remove('is-drop-target');
  event.preventDefault();
  event.stopPropagation();
  if (event.dataTransfer) event.dataTransfer.dropEffect = allowed ? (internal ? 'move' : 'copy') : 'none';
  node.classList.toggle('is-drop-target', allowed);
  node.classList.toggle('is-drop-blocked', !allowed);
}

function moveInto(id, parentId) {
  const entry = findEntry(library, id);
  if (!entry) return;
  if (entry.parentId === parentId) {
    setStatus(`${entry.name} is already in ${parentId === 'root' ? 'the library root' : pathFor(library, parentId)}.`);
    return;
  }
  try {
    moveEntry(library, id, parentId);
    if (parentId !== 'root') expanded.add(parentId);
    selectedId = id;
    persist();
    renderAll();
    const moved = findEntry(library, id) || entry;
    setStatus(`Moved ${moved.name} to ${parentId === 'root' ? 'the library root' : pathFor(library, moved.parentId)}.`, 'success');
  } catch (error) {
    setStatus(error?.message || 'That file could not be moved.', 'error');
  }
}

async function dropInto(event, parentId) {
  event.preventDefault();
  event.stopPropagation();
  const internalId = draggedEntryId(event);
  const files = [...(event.dataTransfer?.files || [])];
  endEntryDrag();
  if (internalId) {
    moveInto(internalId, parentId);
    return;
  }
  if (files.length) {
    try {
      await handleImport(files, parentId);
    } catch (error) {
      setStatus(error?.message || 'Those files could not be imported.', 'error');
    }
  }
}

function nodeFor(entry, depth) {
  const node = document.createElement('div');
  node.className = 'file-node' +
    (selectedIds.has(entry.id) ? ' is-selected' : '') +
    (entry.id === activeId ? ' is-active' : '') +
    (entry.problem ? ' is-problem' : '');
  node.style.setProperty('--depth', depth);
  node.style.paddingLeft = `${5 + depth * 15}px`;
  node.dataset.id = entry.id;
  node.setAttribute('role', 'treeitem');
  node.setAttribute('aria-level', String(depth + 1));
  node.setAttribute('aria-selected', String(selectedIds.has(entry.id)));
  node.draggable = true;
  if(library.pins.includes(entry.id))node.classList.add('pinned');
  node.title = 'Drag to move ' + entry.name;
  node.addEventListener('dragstart', event => beginEntryDrag(event, entry, node));
  node.addEventListener('dragend', endEntryDrag);
  const dropParent = entry.type === 'folder' ? entry.id : entry.parentId;
  node.addEventListener('dragover', event => handleNodeDragOver(event, node, dropParent));
  node.addEventListener('dragleave', event => {
    if (!node.contains(event.relatedTarget)) node.classList.remove('is-drop-target', 'is-drop-blocked');
  });
  node.addEventListener('drop', event => dropInto(event, dropParent));

  if (entry.type === 'folder') {
    const isOpen = Boolean(query) || expanded.has(entry.id);
    node.setAttribute('aria-expanded', String(isOpen));
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'file-node-toggle';
    toggle.textContent = isOpen ? '▾' : '▸';
    toggle.setAttribute('aria-label', `${isOpen ? 'Collapse' : 'Expand'} ${entry.name}`);
    toggle.onclick = event => {
      event.stopPropagation();
      if (expanded.has(entry.id)) expanded.delete(entry.id);
      else expanded.add(entry.id);
      persist();
      renderTree();
    };
    const icon = document.createElement('span');
    icon.className = 'file-node-icon';
    icon.textContent = '▱';
    const main = document.createElement('button');
    main.type = 'button';
    main.className = 'file-node-main';
    const name = document.createElement('span');
    name.className = 'file-node-name';
    name.textContent = entry.name;
    main.append(name);
    if (entry.problem) {
      const problem = document.createElement('span');
      problem.className = 'file-node-problem';
      problem.textContent = entry.problem.title;
      problem.title = entry.problem.title;
      main.append(problem);
    }
    const count = document.createElement('span');
    count.className = 'file-node-count';
    count.textContent = String(fileCountInFolder(entry.id));
    count.title = `${count.textContent} files`;
    main.append(count);
    main.onclick = event => {
      if (event.shiftKey || event.metaKey || event.ctrlKey) {
        applyTreeSelection(entry.id, {shift: event.shiftKey, toggle: event.metaKey || event.ctrlKey});
        return;
      }
      selectedId = entry.id;
      selectedIds = new Set([entry.id]);
      selectionAnchor = entry.id;
      if (expanded.has(entry.id)) expanded.delete(entry.id);
      else expanded.add(entry.id);
      persist();
      renderTree();
      updateToolbar();
    };
    node.append(toggle, icon, main);
    return node;
  }

  const icon = document.createElement('span');
  icon.className = 'file-node-icon';
  icon.textContent = extensionFor(entry.language).slice(0, 3);
  const main = document.createElement('button');
  main.type = 'button';
  main.className = 'file-node-main';
  main.title = finderIndex.paths.get(entry.id) + (entry.problem ? ` · ${entry.problem.title}` : '');
  const name = document.createElement('span');
  name.className = 'file-node-name';
  name.textContent = entry.name;
  const meta = document.createElement('span');
  meta.className = 'file-node-meta';
  meta.textContent = extensionFor(entry.language);
  main.append(name, meta);
  main.onclick = event => {
    if (event.shiftKey || event.metaKey || event.ctrlKey) {
      applyTreeSelection(entry.id, {shift: event.shiftKey, toggle: event.metaKey || event.ctrlKey});
      return;
    }
    selectedId = entry.id;
    selectedIds = new Set([entry.id]);
    selectionAnchor = entry.id;
    revealEntry(entry);
  };
  node.append(icon, main);
  return node;
}

function renderBreadcrumb() {
  const entry = findEntry(library, selectedId) || findEntry(library, activeId);
  breadcrumbEl.replaceChildren();
  if (!entry) {
    const none = document.createElement('span');
    none.textContent = 'No file open';
    breadcrumbEl.replaceChildren(none);
    breadcrumbEl.setAttribute('aria-label', 'No file open');
    return;
  }
  const segments = pathSegments(library, entry.id);
  breadcrumbEl.setAttribute('aria-label', `Current file path: ${segments.join('/')}`);
  let current=entry;
  while(current){
    const item=current;
    const part=el(item.type==='folder'?'button':'span',item.name);
    if(item.type==='folder')part.onclick=()=>revealEntry(item);
    breadcrumbEl.prepend(part);
    current=finderIndex.byId.get(item.parentId);
  }
}

function renderMeta() {
  const file = validFile(activeId);
  metaEl.hidden = !file;
  if (!file) return;
  $('#file-language').textContent = languageName(file.language);
  $('#file-kind').textContent = file.kind || 'file';
  $('#file-problem').textContent = file.problem
    ? `${file.problem.title}${file.problem.number ? ` · #${file.problem.number}` : ''}${file.problem.difficulty ? ` · ${file.problem.difficulty}` : ''}`
    : '';
}

function restoreSnapshot(file, versionId) {
  if (dirty && !flushEditor()) return false;
  const result = restoreVersion(library, file.id, versionId);
  const restored = Boolean(result.snapshot);
  lastRestore = result.snapshot?.id ? {fileId: file.id, versionId: result.snapshot.id} : null;
  editor?.setValue(file.code);
  dirty = false;
  persist();
  renderAll();
  setStatus(restored ? 'Version restored. Undo is above the list.' : 'That version is already current.', restored ? 'success' : '');
  setSaveState('Saved locally');
  return restored;
}

// Keep a changed line and two lines of context. A huge diff returns a window,
// not the whole file.
function diffWindow(lines, limit = 400) {
  if (lines.length <= limit) return lines;
  const keep = new Set();
  lines.forEach((line, index) => {
    if (line.type === 'same') return;
    for (let at = Math.max(0, index - 2); at <= Math.min(lines.length - 1, index + 2); at += 1) keep.add(at);
  });
  const indexes = [...keep].sort((a, b) => a - b).slice(0, limit);
  const output = [];
  indexes.forEach((index, at) => {
    if (at && index !== indexes[at - 1] + 1) output.push(null);
    output.push(lines[index]);
  });
  return output;
}

function openVersionCompare(file, version) {
  document.querySelector('dialog.version-compare')?.remove();
  const dialog = document.createElement('dialog');
  dialog.className = 'version-compare';
  dialog.setAttribute('aria-label', 'Compare ' + versionTitle(version) + ' with the current code');
  dialog.onclose = () => dialog.remove();
  const head = document.createElement('header');
  const title = document.createElement('strong');
  title.textContent = 'Compare: ' + versionTitle(version);
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'text-button';
  close.textContent = 'Close';
  close.onclick = () => dialog.close();
  head.append(title, close);

  const note = renameNote(file.name, version);
  const stats = diffStats(version.code, file.code);
  const summary = document.createElement('p');
  summary.className = 'version-compare-summary';
  summary.textContent = (note ? note + ' · ' : '') + stats.added + ' added · ' + stats.removed + ' removed · current is on the right';

  const list = document.createElement('div');
  list.className = 'version-diff';
  if (!stats.changed) {
    const empty = document.createElement('p');
    empty.className = 'file-tree-empty';
    empty.textContent = 'The current code is identical to this version.';
    list.append(empty);
  } else {
    const diff = diffLines(version.code, file.code);
    for (const line of diffWindow(diff)) {
      if (!line) {
        const gap = document.createElement('p');
        gap.className = 'version-diff-gap';
        gap.textContent = '…';
        list.append(gap);
        continue;
      }
      const row = document.createElement('div');
      row.className = 'version-diff-line diff-' + line.type;
      const before = document.createElement('span');
      before.className = 'version-diff-no';
      before.textContent = line.type === 'add' ? '' : String(line.beforeLine);
      const after = document.createElement('span');
      after.className = 'version-diff-no';
      after.textContent = line.type === 'remove' ? '' : String(line.afterLine);
      const sign = document.createElement('span');
      sign.className = 'version-diff-sign';
      sign.textContent = line.type === 'add' ? '+' : line.type === 'remove' ? '−' : ' ';
      const code = document.createElement('code');
      code.className = 'version-diff-code';
      code.textContent = line.text || ' ';
      row.append(before, after, sign, code);
      list.append(row);
    }
  }
  dialog.append(head, summary, list);
  document.body.append(dialog);
  dialog.showModal();
}

function versionWhen(version) {
  return version.createdAt ? new Date(version.createdAt).toLocaleString(undefined, {month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'}) : 'Unknown time';
}

function resolveConflictDraft(file, version, choice) {
  if (dirty && !flushEditor()) return;
  const result = resolveConflict(library, file.id, version.id, choice);
  if (!result) {
    setStatus('That draft is no longer available.', 'error');
    return;
  }
  lastRestore = null;
  if (choice === 'draft') {
    editor?.setValue(file.code);
    dirty = false;
  }
  persist();
  renderAll();
  setSaveState('Saved locally');
  const messages = {
    current: 'Kept the current draft. The other draft was removed.',
    draft: 'Kept the other draft. The previous text is in version history.',
    both: 'Saved both drafts. The other draft stays in version history.'
  };
  setStatus(messages[choice] || 'Conflict resolved.', 'success');
}

// A merge keeps the other window's text as a version. Show that draft on its
// own so the learner can compare both, keep one, or keep both.
function conflictPanel(file, conflicts) {
  const box = document.createElement('div');
  box.className = 'file-conflict';
  box.setAttribute('role', 'group');
  box.setAttribute('aria-label', 'Resolve conflicting edits');
  const head = document.createElement('div');
  head.className = 'file-conflict-head';
  const title = document.createElement('strong');
  title.textContent = conflicts.length === 1 ? 'Another window changed this file' : `Another window changed this file · ${conflicts.length} drafts`;
  const hint = document.createElement('small');
  hint.textContent = 'Both drafts are saved. Compare them, keep one, or keep both.';
  head.append(title, hint);
  box.append(head);
  for (const version of conflicts) {
    const item = document.createElement('div');
    item.className = 'file-conflict-item';
    const info = document.createElement('div');
    const label = document.createElement('strong');
    label.textContent = 'Other draft';
    const when = document.createElement('small');
    when.textContent = versionWhen(version);
    info.append(label, when);
    const actions = document.createElement('div');
    actions.className = 'file-version-actions';
    const choices = [
      ['Compare', () => openVersionCompare(file, version)],
      ['Keep current', () => resolveConflictDraft(file, version, 'current')],
      ['Keep this draft', () => resolveConflictDraft(file, version, 'draft')],
      ['Save both', () => resolveConflictDraft(file, version, 'both')]
    ];
    for (const [text, run] of choices) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'files-button' + (text === 'Keep this draft' ? ' primary' : '');
      button.textContent = text;
      button.onclick = run;
      actions.append(button);
    }
    item.append(info, actions);
    box.append(item);
  }
  return box;
}

function renderVersions() {
  const file = validFile(activeId);
  versionsEl.replaceChildren();
  if (!file) {
    historyEl.hidden = true;
    return;
  }
  historyEl.hidden = false;
  const versions = file.versions || [];
  const conflicts = versions.filter(isConflictVersion);
  const saved = versions.filter(version => !isConflictVersion(version));
  $('#version-count').textContent = `${versions.length} version${versions.length === 1 ? '' : 's'}`;
  if (lastRestore?.fileId === file.id && versions.some(item => item.id === lastRestore.versionId)) {
    const row = document.createElement('div');
    row.className = 'file-version file-version-undo';
    const copy = document.createElement('div');
    const title = document.createElement('strong');
    title.textContent = 'A version was restored';
    const detail = document.createElement('small');
    detail.textContent = 'The code from before the restore is kept as a version.';
    copy.append(title, detail);
    const undo = document.createElement('button');
    undo.type = 'button';
    undo.className = 'files-button';
    undo.textContent = 'Undo restore';
    undo.onclick = () => restoreSnapshot(file, lastRestore.versionId);
    row.append(copy, undo);
    versionsEl.append(row);
  }
  if (!versions.length) {
    const empty = document.createElement('p');
    empty.className = 'file-tree-empty';
    empty.textContent = 'No versions yet. Save a version after a change, or when a save replaces older code.';
    versionsEl.append(empty);
    return;
  }
  if (conflicts.length) versionsEl.append(conflictPanel(file, conflicts));
  for (const version of saved) {
    const row = document.createElement('div');
    row.className = 'file-version';
    const details = document.createElement('div');
    const label = document.createElement('strong');
    label.textContent = versionTitle(version);
    const date = document.createElement('small');
    date.textContent = version.createdAt ? new Date(version.createdAt).toLocaleString(undefined, {month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'}) : 'Unknown time';
    details.append(label, date);
    const actions = document.createElement('div');
    actions.className = 'file-version-actions';
    const compare = document.createElement('button');
    compare.type = 'button';
    compare.className = 'files-button';
    compare.textContent = 'Compare';
    compare.onclick = () => openVersionCompare(file, version);
    const restore = document.createElement('button');
    restore.type = 'button';
    restore.className = 'files-button';
    restore.textContent = 'Restore';
    restore.onclick = () => {
      if (!confirm(`Restore “${versionTitle(version)}”? The current code is kept as a version first.`)) return;
      restoreSnapshot(file, version.id);
    };
    actions.append(compare, restore);
    row.append(details, actions);
    versionsEl.append(row);
  }
}

function updateToolbar() {
  const visible = visibleSelectedIds();
  const primary = visible.includes(selectedId) ? selectedId : visible[0];
  const entry = findEntry(library, primary);
  const count = visible.length;
  $('#file-pin').disabled=!entry || count !== 1;
  $('#file-pin').textContent=library.pins.includes(entry?.id)?'★ Pinned':'☆ Pin';
  $('#file-pin').setAttribute('aria-pressed',String(library.pins.includes(entry?.id)));
  $('#file-save-version').disabled = count !== 1 || !entry || entry.type !== 'file' || entry.id !== activeId;
  for (const id of ['#file-rename', '#file-duplicate', '#file-delete']) {
    $(id).disabled = count !== 1 || !entry;
  }
  const move = $('#file-move');
  move.disabled = count === 0;
  move.textContent = count > 1 ? `Move (${count})` : 'Move';
  $('#file-undo-move').hidden = !lastMoveUndo;
}

function mountActive() {
  const file = validFile(activeId);
  if (!file) {
    editor?.destroy();
    editor = null;
    mountedId = '';
    previewing = false;
    editorHost.hidden = true;
    editorHost.replaceChildren();
    emptyEl.hidden = false;
    metaEl.hidden = true;
    historyEl.hidden = true;
    renderTabs();
    renderBreadcrumb();
    renderMeta();
    updateToolbar();
    syncPreviewControls();
    return;
  }
  if (mountedId === file.id && editor) {
    renderMeta();
    renderVersions();
    updateToolbar();
    syncPreviewControls();
    return;
  }
  editor?.destroy();
  editor = null;
  mountedId = '';
  previewing = false;
  editorHost.hidden = false;
  editorHost.replaceChildren();
  emptyEl.hidden = true;
  metaEl.hidden = false;
  const leanLanguage = ['markdown', 'text', 'json'].includes(file.language);
  try {
    editor = createEditor(editorHost, {
      language: file.language,
      surface: 'projects',
      minimal: leanLanguage,
      modelOpen: !leanLanguage,
      fileManager: false,
      autoIndent: true,
      label: pathFor(library, file.id),
      value: file.code,
      onChange: value => {
        const current = validFile(activeId);
        if (!current) return;
        current.code = value;
        current.updatedAt = new Date().toISOString();
        library.updatedAt = current.updatedAt;
        scheduleSave();
      }
    });
    mountedId = file.id;
  } catch (error) {
    emptyEl.hidden = false;
    emptyEl.querySelector('h2').textContent = 'Could not open this file';
    emptyEl.querySelector('p:not(.files-eyebrow)').textContent = error?.message || 'The editor could not be created.';
    renderMeta();
    syncPreviewControls();
    return;
  }
  renderMeta();
  renderVersions();
  renderTabs();
  renderBreadcrumb();
  updateToolbar();
  syncPreviewControls();
}

function openFile(id, {focus = false} = {}) {
  const file = validFile(id);
  if (!file) return;
  if (dirty && !flushEditor())return;
  remember(id);
  activeId = id;
  selectedId = id;
  selectedIds = new Set([id]);
  selectionAnchor = id;
  tabs = [id, ...tabs.filter(tabId => tabId !== id)].slice(0, 12);
  expandAncestors(id);
  persist();
  syncUrl();
  renderTabs();
  renderTree();
  mountActive();
  emitFileOperation({
    path: pathFor(library, id),
    action: 'read',
    code: file.code,
    language: file.language,
    revision: file.updatedAt
  });
  if (focus) editor?.focus();
  setSaveState('Saved locally');
  setStatus(`Opened ${pathFor(library, id)}`, 'success');
}

function closeTab(id) {
  const index = tabs.indexOf(id);
  if (index < 0) return;
  if (activeId === id && !flushEditor())return;
  tabs.splice(index, 1);
  if (activeId === id) activeId = tabs[Math.min(index, tabs.length - 1)] || '';
  selectedIds.delete(id);
  if (!selectedIds.size || !validEntry(selectedId)) {
    selectedId = activeId || library.entries[0]?.id || '';
    selectedIds = new Set(validEntry(selectedId) ? [selectedId] : []);
    selectionAnchor = selectedId;
  }
  persist();
  syncUrl();
  renderTabs();
  renderTree();
  mountActive();
}

function renderStats() {
  const files = library.entries.filter(entry => entry.type === 'file');
  const languages = new Set(files.map(file => file.language).filter(Boolean));
  const notes = files.filter(isNoteEntry).length;
  $('#stat-files').textContent = String(files.length).padStart(2, '0');
  $('#stat-problems').textContent = String(listProblems(library).length).padStart(2, '0');
  $('#stat-languages').textContent = String(languages.size).padStart(2, '0');
  $('#stat-notes').textContent = String(notes).padStart(2, '0');
  $('#library-count').textContent = `${files.length} file${files.length === 1 ? '' : 's'}`;
}

function renderAll() {
  if (!validEntry(selectedId)) selectedId = activeId || '';
  syncSelection();
  renderStats();
  renderTree();
  renderTabs();
  mountActive();
  renderBreadcrumb();
  updateToolbar();
}

function folderOptions({excludeId = '', rootLabel = 'Library root'} = {}) {
  const options = [{value: 'root', label: rootLabel}];
  const folders = library.entries
    .filter(entry => entry.type === 'folder')
    .sort((a, b) => pathFor(library, a.id).localeCompare(pathFor(library, b.id), undefined, {numeric: true}));
  for (const folder of folders) {
    if (excludeId && (folder.id === excludeId || isDescendant(library, excludeId, folder.id))) continue;
    options.push({value: folder.id, label: pathFor(library, folder.id)});
  }
  return options;
}

function openFormDialog({title, description = '', fields, submitLabel = 'Create', onSubmit}) {
  const form = document.createElement('form');
  form.className = 'files-dialog';
  form.noValidate = true;
  const head = document.createElement('div');
  head.className = 'files-dialog-head';
  const heading = document.createElement('div');
  const eyebrow = document.createElement('p');
  eyebrow.className = 'files-eyebrow';
  eyebrow.textContent = 'LOCAL WORKSPACE';
  const headingEl = document.createElement('h2');
  headingEl.id = 'file-dialog-title';
  headingEl.textContent = title;
  heading.append(eyebrow, headingEl);
  if (description) {
    const copy = document.createElement('p');
    copy.className = 'files-dialog-description';
    copy.textContent = description;
    heading.append(copy);
  }
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'files-dialog-close';
  close.textContent = '✕';
  close.setAttribute('aria-label', 'Close dialog');
  close.onclick = () => dialogEl.close();
  head.append(heading, close);
  const fieldWrap = document.createElement('div');
  fieldWrap.className = 'files-dialog-fields';
  for (const field of fields) {
    const label = document.createElement('label');
    label.textContent = field.label;
    let control;
    if (field.type === 'select') {
      control = document.createElement('select');
      for (const option of field.options || []) {
        const value = typeof option === 'string' ? option : option.value;
        const text = typeof option === 'string' ? option : option.label;
        control.add(new Option(text, value));
      }
      control.value = field.value ?? '';
    } else {
      control = document.createElement('input');
      control.type = field.type || 'text';
      control.value = field.value ?? '';
      control.placeholder = field.placeholder || '';
      if (field.min !== undefined) control.min = field.min;
      if (field.max !== undefined) control.max = field.max;
    }
    control.name = field.name;
    if (field.required) control.required = true;
    label.append(control);
    if (field.help) {
      const help = document.createElement('small');
      help.textContent = field.help;
      label.append(help);
    }
    fieldWrap.append(label);
  }
  const error = document.createElement('p');
  error.className = 'files-dialog-error';
  error.hidden = true;
  error.setAttribute('role', 'alert');
  const actions = document.createElement('div');
  actions.className = 'files-dialog-actions';
  const cancel = document.createElement('button');
  cancel.type = 'button';
  cancel.className = 'files-button';
  cancel.textContent = 'Cancel';
  cancel.onclick = () => dialogEl.close();
  const submit = document.createElement('button');
  submit.type = 'submit';
  submit.className = 'files-button primary';
  submit.textContent = submitLabel;
  actions.append(cancel, submit);
  form.append(head, fieldWrap, error, actions);
  form.onsubmit = event => {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(form).entries());
    try {
      if(dirty&&!flushEditor())throw Error(saveFailure(library));
      const closeAfter = onSubmit(values);
      if (closeAfter !== false) dialogEl.close();
    } catch (submitError) {
      error.textContent = submitError?.message || 'That could not be saved.';
      error.hidden = false;
    }
  };
  if (dialogEl.open) dialogEl.close();
  dialogEl.replaceChildren(form);
  dialogEl.showModal();
  queueMicrotask(() => form.querySelector('input, select')?.focus());
}

function newFileDialog() {
  const selected = findEntry(library, selectedId);
  const parent = selected?.type === 'folder' ? selected.id : selected?.type === 'file' ? selected.parentId : 'root';
  openFormDialog({
    title: 'New file',
    description: 'Files save automatically. The extension decides the language, and the folder keeps it out of unrelated work.',
    submitLabel: 'Create file',
    fields: [
      {name: 'name', label: 'File name', required: true, placeholder: 'solution.py', help: 'A missing extension is added from the language.'},
      {name: 'parentId', label: 'Folder', type: 'select', value: parent, options: folderOptions()},
      {name: 'language', label: 'Language', type: 'select', value: 'python', options: languageOptions}
    ],
    onSubmit: values => {
      const name = String(values.name || '').trim();
      if (!name) throw new Error('Give the file a name.');
      const language = hasExtension(name) ? languageFromFileName(name) : values.language;
      const file = createFile(library, {name, parentId: values.parentId, language, code: ''});
      activeId = file.id;
      selectedId = file.id;
      tabs = [file.id, ...tabs].slice(0, 12);
      expanded = new Set([...expanded, values.parentId]);
      persist();
      syncUrl();
      renderAll();
      setStatus(`Created ${pathFor(library, file.id)}`, 'success');
      queueMicrotask(() => mountActive());
    }
  });
}

function newFolderDialog() {
  const selected = findEntry(library, selectedId);
  const parent = selected?.type === 'folder' ? selected.id : selected?.type === 'file' ? selected.parentId : 'root';
  openFormDialog({
    title: 'New folder',
    description: 'Folders group files without changing their language or history. Problem folders are created from the button above.',
    submitLabel: 'Create folder',
    fields: [
      {name: 'name', label: 'Folder name', required: true, placeholder: 'notes'},
      {name: 'parentId', label: 'Inside', type: 'select', value: parent, options: folderOptions()}
    ],
    onSubmit: values => {
      const folder = createFolder(library, {name: values.name, parentId: values.parentId});
      expanded.add(values.parentId === 'root' ? '' : values.parentId);
      selectedId = folder.id;
      persist();
      renderAll();
      setStatus(`Created folder ${pathFor(library, folder.id)}`, 'success');
    }
  });
}

function newProblemDialog() {
  openFormDialog({
    title: 'New problem folder',
    description: 'Problem folders are keyed by slug. Every language gets its own canonical solution file and history.',
    submitLabel: 'Create problem',
    fields: [
      {name: 'title', label: 'Problem title', required: true, placeholder: 'Two Sum'},
      {name: 'slug', label: 'Slug', placeholder: 'two-sum', help: 'Leave blank to derive it from the title. This is the stable identity, even if the title changes.'},
      {name: 'number', label: 'Problem number', type: 'number', min: 1, placeholder: '1'},
      {name: 'difficulty', label: 'Difficulty', type: 'select', value: '', options: [{value: '', label: 'Not set'}, {value: 'Easy', label: 'Easy'}, {value: 'Medium', label: 'Medium'}, {value: 'Hard', label: 'Hard'}]},
      {name: 'language', label: 'First language', type: 'select', value: 'python', options: languageOptions}
    ],
    onSubmit: values => {
      const title = String(values.title || '').trim();
      const slug = safeSlug(values.slug || title);
      if (!title) throw new Error('Give the problem a title.');
      if (!slug) throw new Error('Use a slug such as two-sum.');
      const {file, folder} = createProblemWorkspace(library, {
        slug,
        title,
        number: values.number,
        difficulty: values.difficulty,
        language: values.language,
        code: ''
      });
      expanded.add(folder.parentId);
      expanded.add(folder.id);
      activeId = file.id;
      selectedId = file.id;
      tabs = [file.id, ...tabs.filter(id => id !== file.id)].slice(0, 12);
      persist();
      syncUrl();
      renderAll();
      setStatus(`Problem ready: ${pathFor(library, file.id)}`, 'success');
      queueMicrotask(() => mountActive());
    }
  });
}

function renameDialog() {
  const entry = findEntry(library, selectedId);
  if (!entry) return;
  openFormDialog({
    title: entry.type === 'folder' ? 'Rename folder' : 'Rename file',
    description: 'Renaming keeps the same file, tabs, and version history.',
    submitLabel: 'Rename',
    fields: [{name: 'name', label: 'New name', required: true, value: entry.name}],
    onSubmit: values => {
      const oldLanguage = entry.language;
      renameEntry(library, entry.id, values.name);
      if (entry.type === 'file' && hasExtension(entry.name)) entry.language = languageFromFileName(entry.name);
      persist();
      renderAll();
      if (entry.id === activeId && oldLanguage !== entry.language) {
        mountedId = '';
        mountActive();
      }
      setStatus(`Renamed to ${entry.name}`, 'success');
    }
  });
}

function moveDialog() {
  const ids = visibleSelectedIds();
  const entries = ids.map(id => findEntry(library, id)).filter(Boolean);
  if (!entries.length) return;
  const single = entries.length === 1 ? entries[0] : null;
  const options = folderOptions({excludeId: single?.type === 'folder' ? single.id : '', rootLabel: 'Library root'});
  openFormDialog({
    title: single ? `Move ${single.name}` : `Move ${entries.length} items`,
    description: single
      ? 'Moving changes only the path. Language files and versions stay attached.'
      : 'A folder carries its children, so a selected child travels with it. A name already in the target gets a number. Undo puts every item back.',
    submitLabel: 'Move here',
    fields: [{name: 'parentId', label: 'Destination folder', type: 'select', value: single ? single.parentId : 'root', options}],
    onSubmit: values => {
      if (single) {
        moveEntry(library, single.id, values.parentId);
        lastMoveUndo = null;
        if (values.parentId !== 'root') expanded.add(values.parentId);
        persist();
        if (single.id === activeId) {
          mountedId = '';
          mountActive();
        }
        renderAll();
        setStatus(`Moved to ${pathFor(library, single.id)}`, 'success');
        return;
      }
      if (dirty && !flushEditor()) return;
      const result = moveMany(library, ids, values.parentId);
      lastMoveUndo = result.undo.entries.length ? result.undo : null;
      if (values.parentId !== 'root') expanded.add(values.parentId);
      persist();
      renderAll();
      const parts = [`Moved ${result.moved.length} item${result.moved.length === 1 ? '' : 's'}`];
      if (result.collisions.length) parts.push(`${result.collisions.length} renamed to avoid a collision`);
      if (result.skipped.length) parts.push(`${result.skipped.length} skipped`);
      setStatus(parts.join(' · '), result.moved.length ? 'success' : '');
    }
  });
}

function duplicateSelected() {
  if(dirty&&!flushEditor())return;
  const entry = findEntry(library, selectedId);
  if (!entry) return;
  const copy = duplicateEntry(library, entry.id);
  selectedId = copy.id;
  if (copy.type === 'file') {
    activeId = copy.id;
    tabs = [copy.id, ...tabs.filter(id => id !== copy.id)].slice(0, 12);
    expandAncestors(copy.id);
    persist();
    syncUrl();
    renderAll();
    mountActive();
  } else {
    expanded.add(copy.id);
    persist();
    renderAll();
  }
  setStatus(`Duplicated as ${pathFor(library, copy.id)}`, 'success');
}

function deleteSelected() {
  const entry = findEntry(library, selectedId);
  if (!entry) return;
  const count = entry.type === 'folder' ? fileCountInFolder(entry.id) : 1;
  if (!confirm(`Move “${entry.name}”${entry.type === 'folder' ? ` and its ${count} file${count === 1 ? '' : 's'}` : ''} to Trash? You can restore it with its versions.`)) return;
  if(!flushEditor())return;
  const removed = trashEntry(library, entry.id);
  tabs = tabs.filter(id => !removed.includes(id));
  if (removed.includes(activeId)) activeId = '';
  if (!activeId) activeId = tabs.find(validFile) || '';
  if (!validEntry(selectedId)) selectedId = activeId || library.entries[0]?.id || '';
  persist();
  syncUrl();
  renderAll();
  setStatus(`Moved ${removed.length} item${removed.length === 1 ? '' : 's'} to Trash.`, 'success');
}

function importPath(path, code) {
  const pieces = String(path).split('/').filter(Boolean);
  if (!pieces.length) return null;
  let parentId = 'root';
  for (const piece of pieces.slice(0, -1)) parentId = ensureFolder(library, piece, parentId).id;
  const name = pieces[pieces.length - 1];
  const existing = library.entries.find(entry =>
    entry.type === 'file' && entry.parentId === parentId && entry.name.toLowerCase() === name.toLowerCase()
  );
  if (existing) {
    writeFile(library,existing.id,code,{version:true,label:'Before import'});
    return existing;
  }
  return createFile(library, {name, parentId, language: languageFromFileName(name), code});
}

async function handleImport(files, targetParentId = null) {
  if (!files.length || !flushEditor()) return;
  let firstFile = null;
  let imported = 0;
  for (const file of files) {
    if (!file.name.toLowerCase().endsWith('.json')) {
      const selected = findEntry(library, selectedId);
      const parentId = targetParentId || (selected?.type === 'folder' ? selected.id : selected?.type === 'file' ? selected.parentId : 'root');
      const created = createFile(library, {
        name: file.name || 'imported.txt',
        parentId,
        language: languageFromFileName(file.name || 'imported.txt'),
        code: await file.text()
      });
      firstFile ||= created;
      imported += 1;
      continue;
    }
    let parsed;
    try {
      parsed = JSON.parse(await file.text());
    } catch {
      setStatus(`${file.name} is not valid JSON.`, 'error');
      continue;
    }
    const libraryStatus = libraryExportStatus(parsed);
    if (libraryStatus === 'future') {
      setStatus(`${file.name} uses files format ${parsed.version}. Update Codefield, then import it again.`, 'error');
      continue;
    }
    if (libraryStatus === 'damaged') {
      setStatus(`${file.name} is a damaged files export.`, 'error');
      continue;
    }
    if (libraryStatus === 'ok') {
      const decision=prompt('Type merge to add these files or replace to overwrite this library and its Trash. Cancel leaves it unchanged.','merge');
      if(!['merge','replace'].includes(decision))continue;
      const replace=decision==='replace';
      try {
        importLibrary(library, parsed, {mode: replace ? 'replace' : 'merge'});
      } catch (error) {
        setStatus(error?.message || 'That files export could not be imported.', 'error');
        continue;
      }
      if (replace) {
        firstFile=null;
        activeId = library.ui.activeFileId || library.entries.find(entry => entry.type === 'file')?.id || '';
        tabs = [...(library.ui.openTabIds || [])];
        expanded = new Set(library.ui.expandedFolderIds || []);
        selectedId = activeId;
      }
      firstFile ||= library.entries.find(entry => entry.type === 'file');
      imported += 1;
      continue;
    }
    if (Array.isArray(parsed?.files)) {
      for (const oldFile of parsed.files) {
        if (typeof oldFile?.path === 'string' && typeof oldFile?.code === 'string') {
          const created = importPath(oldFile.path, oldFile.code);
          firstFile ||= created;
          imported += 1;
        }
      }
      continue;
    }
    const json=createFile(library,{name:file.name,parentId:targetParentId||'root',language:'json',code:await file.text()});
    firstFile ||= json; imported++;
  }
  if(!imported)return;
  if (firstFile?.type === 'file' && validFile(firstFile.id)) {
    activeId = firstFile.id;
    selectedId = firstFile.id;
    if (!tabs.includes(firstFile.id)) tabs.unshift(firstFile.id);
    expandAncestors(firstFile.id);
  }
  mountedId = '';
  persist();
  syncUrl();
  renderAll();
  mountActive();
  setStatus(`Imported ${imported} item${imported === 1 ? '' : 's'} into the library.`, imported ? 'success' : 'error');
}

function newNote() {
  if(!flushEditor())return;
  const folder = ensureFolder(library, 'Notes', 'root');
  expanded.add(folder.id);
  const note = createFile(library, {
    name: 'Note.md',
    parentId: folder.id,
    language: 'markdown',
    kind: 'note',
    code: '# New note\n\n'
  });
  activeId = note.id;
  selectedId = note.id;
  tabs = [note.id, ...tabs.filter(tabId => tabId !== note.id)].slice(0, 12);
  persist();
  syncUrl();
  renderAll();
  editor?.focus();
  setSaveState('Saved locally');
  setStatus(`Created ${pathFor(library, note.id)} — it saves as you type.`, 'success');
}

function togglePreview() {
  const file = validFile(activeId);
  if (!file || file.language !== 'markdown') return;
  if (!previewing) flushEditor();
  previewing = !previewing;
  syncPreviewControls();
  if (previewing) previewEl.focus();
  else editor?.focus();
}

function exportFiles() {
  flushEditor();
  downloadBlob(new Blob([exportLibrary(library)], {type: 'application/json'}), 'codefield-files.json');
  setStatus('Exported codefield-files.json.', 'success');
}

function exportBackup() {
  if (dirty && !flushEditor()) return;
  try {
    const backup = downloadBackup();
    setStatus(`Backed up ${backup.counts.entries} entries (${formatBytes(backup.counts.bytes)}).`, 'success');
  } catch (error) {
    showFileFailure(error, {
      retry: () => {
        exportBackup();
        return {ok: true, keptInput: true};
      },
      operation: 'export backup'
    });
  }
}

function remember(id){
  if(validFile(id))library.recent=[id,...library.recent.filter(item=>item!==id)].slice(0,50);
}

window.addEventListener('storage',event=>{
  if(event.key!==LIBRARY_KEY||dirty||dialogEl.open)return;
  const newer=loadLibrary();
  if(saveFailure(newer))return;
  const next=findEntry(newer,activeId),current=validFile(activeId);
  const changed=next?.code!==current?.code||next?.language!==current?.language;
  library=newer;tabs=tabs.filter(validFile);
  if(!validFile(activeId))activeId=tabs[0]||'';
  if(changed||mountedId!==activeId)mountedId='';
  renderAll();syncUrl();
  if($('#finder').open)$('#finder-input').oninput();
});

mountPaneWidths($('.files-workbench'),[$('.files-explorer'),$('.files-editor-area')],[294,388],['Resize library and editor'],'files',761);
mountFinder();
ensureWelcome();
remember(activeId);
persist();
renderStats();
renderTabs();
renderTree();
mountActive();
renderAll();
let restoreNotice = '';
try {
  restoreNotice = sessionStorage.getItem('codefield.files.restore-notice') || '';
  if (restoreNotice) sessionStorage.removeItem('codefield.files.restore-notice');
} catch {}
if (restoreNotice) setStatus(restoreNotice, 'success');
else if (activeId) setStatus(`Opened ${pathFor(library, activeId)}`, 'success');
syncUrl();

$('#new-file').onclick = newFileDialog;
$('#empty-new-file').onclick = newFileDialog;
$('#new-note').onclick = newNote;
$('#empty-new-note').onclick = newNote;
$('#new-folder').onclick = newFolderDialog;
$('#new-problem').onclick = newProblemDialog;
$('#empty-new-problem').onclick = newProblemDialog;
$('#file-rename').onclick = renameDialog;
$('#file-preview').onclick = togglePreview;
$('#file-move').onclick = moveDialog;

$('#file-undo-move').onclick = () => {
  if (!lastMoveUndo) return;
  const result = undoMove(library, lastMoveUndo);
  lastMoveUndo = null;
  persist();
  renderAll();
  const parts = [`Restored ${result.restored.length} item${result.restored.length === 1 ? '' : 's'}`];
  if (result.skipped.length) parts.push(`${result.skipped.length} skipped`);
  setStatus(parts.join(' · '), 'success');
};
$('#file-duplicate').onclick = duplicateSelected;
$('#file-delete').onclick = deleteSelected;
$('#file-save-version').onclick = () => {
  const file = validFile(activeId);
  if (!file) return;
  if(!flushEditor())return;
  saveVersion(library, file.id, 'Manual save');
  persist();
  renderVersions();
  renderTree();
  setSaveState('Saved locally');
  setStatus('Saved a version in history.', 'success');
};
const folderPreviewDialog=$('#folder-preview');
function formatFolderSize(bytes){
  return bytes<1024?bytes+' B':(bytes/1024).toFixed(bytes<102400?1:0)+' KB';
}
function openFolderPreview(preview){
  const dialog=folderPreviewDialog;
  if(!dialog||typeof dialog.showModal!=='function')return Promise.resolve(preview);
  return new Promise(resolve=>{
    let settled=false;
    const finish=value=>{if(settled)return;settled=true;if(dialog.open)dialog.close();resolve(value)};
    const title=$('#folder-preview-title'),root=$('#folder-preview-root'),summary=$('#folder-preview-summary'),list=$('#folder-preview-list'),confirmButton=$('#folder-preview-confirm'),cancelButton=$('#folder-preview-cancel');
    title.textContent='Choose files to add';
    root.textContent=preview.root?'Folder · '+preview.root:'';
    list.replaceChildren();
    const shortPath=row=>row.path.slice(preview.root.length+1)||row.path;
    const refresh=()=>{
      const totals=preview.totals;
      summary.dataset.over=String(preview.overLimit);
      summary.textContent=totals.selected+' of '+totals.eligible+' files selected · '+formatFolderSize(totals.selectedBytes)+
        (totals.excluded?' · '+totals.excluded+' excluded':'')+(totals.sensitive?' · '+totals.sensitive+' sensitive':'')+
        (preview.overLimit?' · Over the limit: deselect files':'');
      confirmButton.disabled=preview.overLimit||totals.selected===0;
      confirmButton.textContent='Import '+totals.selected+' selected';
    };
    for(const row of preview.rows){
      const item=document.createElement('li');
      item.className='folder-preview-row'+(row.included?'':' is-off');
      if(row.selectable){
        const label=document.createElement('label');
        const box=document.createElement('input');
        box.type='checkbox';box.checked=row.included;
        box.setAttribute('aria-label','Include '+shortPath(row));
        box.onchange=()=>{setIncluded(preview,row.index,box.checked);item.classList.toggle('is-off',!box.checked);refresh()};
        const path=document.createElement('span');path.className='folder-preview-path';path.textContent=shortPath(row);
        label.append(box,path);
        item.append(label);
      }else{
        const mark=document.createElement('span');mark.className='folder-preview-x';mark.textContent='✕';mark.setAttribute('aria-hidden','true');
        const path=document.createElement('span');path.className='folder-preview-path';path.textContent=shortPath(row);
        const holder=document.createElement('span');holder.append(path);
        item.append(mark,holder);
      }
      const size=document.createElement('span');size.className='folder-preview-size';size.textContent=formatFolderSize(row.size);
      item.append(size);
      if(row.reason){const why=document.createElement('span');why.className='folder-preview-why';why.textContent=REASONS[row.reason]||row.reason;item.append(why)}
      list.append(item);
    }
    cancelButton.onclick=()=>finish(null);
    confirmButton.onclick=()=>{if(!confirmButton.disabled)finish(preview)};
    dialog.oncancel=event=>{event.preventDefault();finish(null)};
    dialog.onclose=()=>{if(!settled){settled=true;resolve(null)}};
    refresh();
    dialog.showModal();
    requestAnimationFrame(()=>list.querySelector('input[type="checkbox"]:checked')?.focus());
  });
}
$('#folder-import').onclick=()=>$('#folder-input').click();
$('#folder-input').onchange=async event=>{
  const files=[...event.target.files];
  event.target.value='';
  if(!files.length)return;
  const preview=previewProject(files);
  if(!preview.rows.some(row=>row.selectable)){
    setStatus('No supported text files found in this folder.','error');
    return;
  }
  const chosen=await openFolderPreview(preview);
  if(!chosen)return;
  const selected=preview.rows.filter(row=>row.selectable&&row.included).map(row=>row.index);
  if(!selected.length){setStatus('Select at least one file to import.','error');return;}
  try{
    const {items,bytes,skipped}=await readProject(files,{selected});
    if(!items.length)throw Error('No supported text files found in this folder.');
    if(!flushEditor())return;
    const before=library.entries.length;
    const first=addProject(library,items);
    if(!persist()){
      library.entries.splice(before);
      persist();
      setStatus('Folder did not fit. Choose a smaller folder.','error');
      return;
    }
    setView('tree',true);revealEntry(first);renderStats();
    setStatus('Imported '+items.length+' files ('+formatFolderSize(bytes)+')'+(skipped?' · '+skipped+' skipped':''),'success');
  }catch(error){setStatus(error.message,'error')}
};
$('#file-import').onclick = () => $('#file-import-input').click();
$('#file-export').onclick = exportFiles;
$('#backup-export').onclick = exportBackup;
$('#backup-restore').onclick = () => $('#backup-input').click();
$('#storage-recovery').onclick = () => openRecoveryDialog();
$('#backup-input').onchange = async event => {
  const file = event.target.files?.[0];
  event.target.value = '';
  if (!file) return;
  try {
    openRestoreDialog(await file.text(), file.name);
  } catch (error) {
    showFileFailure(error, {
      retry: () => {
        $('#backup-input')?.click();
        return {ok: true, keptInput: true};
      },
      operation: 'read backup'
    });
  }
};
$('#file-import-input').onchange = async event => {
  await handleImport([...event.target.files || []]);
  event.target.value = '';
};
searchEl.onkeydown=e=>{
  if(e.isComposing)return;
  if(e.key==='Escape')setView('tree',true);
  if(e.key==='Enter'&&query.trim())treeEl.querySelector('.file-node-main')?.click();
};
$('#file-actions-jump').onclick=()=>document.querySelector('.files-editor-head').scrollIntoView({block:'start'});
$('#back-to-library').onclick=()=>{
  document.querySelector('.files-main').scrollIntoView({block:'start'});
  (searchEl.disabled?$('#quick-open'):searchEl).focus({preventScroll:true});
};
searchEl.oninput = () => {
  query = searchEl.value;
  renderTree(true);
};
scopeEl.onchange = () => {
  scope = scopeEl.value;
  renderTree(true);
};
treeEl.addEventListener('dragover', event => {
  if (event.target.closest?.('.file-node')) return;
  if (!hasInternalDrag(event) && !hasFileDrag(event)) return;
  event.preventDefault();
  if (event.dataTransfer) event.dataTransfer.dropEffect = hasInternalDrag(event) ? 'move' : 'copy';
  treeEl.classList.add('is-drop-target');
});
treeEl.addEventListener('dragleave', event => {
  if (!treeEl.contains(event.relatedTarget)) treeEl.classList.remove('is-drop-target');
});
treeEl.addEventListener('drop', event => {
  if (event.target.closest?.('.file-node')) return;
  dropInto(event, 'root');
});
treeEl.addEventListener('dragend', endEntryDrag);
document.addEventListener('keydown', event => {
  const combo = event.ctrlKey || event.metaKey;
  if (combo && event.key.toLowerCase() === 's') {
    event.preventDefault();
    $('#file-save-version').click();
  }
  if (combo && event.key.toLowerCase() === 'p') {
    event.preventDefault();
    if(!document.querySelector('dialog[open]'))$('#quick-open').click();
  }
});
window.addEventListener('beforeunload', event => {
  if (dirty && !flushEditor()){event.preventDefault();event.returnValue=true}
});
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden' && dirty) flushEditor();
});
window.addEventListener('pagehide', () => {
  if (dirty) flushEditor();
});
window.addEventListener('offline', () => {
  if (dirty) flushEditor();
});
