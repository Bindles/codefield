// The Files button is first-paint UI. The full dialog and the shared library
// load only after the learner reaches for the button, so the Playground does
// not parse them during boot. The first click opens the small dialog shell at
// once and shows an immediate search over the stored library; the full module
// then hydrates the same dialog without resetting the search.
import { createFileManagerShell } from './lazy-workspace-file-shell.js';

let dialogPromise = null;

function loadDialog() {
  if (!dialogPromise) {
    dialogPromise = import('./file-manager-dialog.js').catch(error => {
      dialogPromise = null;
      throw error;
    });
  }
  return dialogPromise;
}

const LIBRARY_KEY = 'codefield.workspace.library.v2';

function storedEntries() {
  try {
    const raw = JSON.parse(globalThis.localStorage?.getItem(LIBRARY_KEY) || 'null');
    return {
      entries: Array.isArray(raw?.entries) ? raw.entries : [],
      pins: Array.isArray(raw?.pins) ? raw.pins : [],
      recent: Array.isArray(raw?.recent) ? raw.recent : []
    };
  } catch {
    return { entries: [], pins: [], recent: [] };
  }
}

function renderStoredPreview(dialog, language) {
  const list = dialog.querySelector('[data-list]');
  if (!list) return;
  const search = dialog.querySelector('[data-search]');
  const scope = dialog.querySelector('[data-scope]');
  const count = dialog.querySelector('[data-count]');
  const library = storedEntries();
  const byId = new Map(library.entries.map(entry => [entry.id, entry]));
  const pathOf = entry => {
    const names = [];
    let current = entry;
    let guard = 0;
    while (current && guard++ < 32) {
      names.unshift(current.name || '');
      current = byId.get(current.parentId) || null;
    }
    return names.join('/');
  };
  const tokens = String(search?.value || '').toLowerCase().trim().split(/\s+/).filter(Boolean);
  const view = scope?.value || 'language';
  const rows = [];
  for (const entry of library.entries) {
    if (entry?.type !== 'file') continue;
    if (view === 'language' && entry.language && entry.language !== language) continue;
    if (view === 'pinned' && !library.pins.includes(entry.id)) continue;
    if (view === 'recent' && !library.recent.includes(entry.id)) continue;
    if (view === 'problems' && !entry.problem) continue;
    const path = pathOf(entry);
    const name = String(entry.name || '').toLowerCase();
    const meta = String(entry.language || '').toLowerCase();
    const folder = path.toLowerCase();
    let matched = true;
    let line = 0;
    let snippet = '';
    for (const token of tokens) {
      if (name.includes(token) || meta.includes(token) || folder.includes(token)) continue;
      const code = String(entry.code || '');
      const at = code.toLowerCase().indexOf(token);
      if (at < 0) { matched = false; break; }
      if (!line) {
        const start = code.lastIndexOf('\n', at) + 1;
        line = code.slice(0, start).split('\n').length;
        snippet = code.slice(Math.max(start, at - 26), at + 78).split('\n')[0].trim();
      }
    }
    if (!matched) continue;
    rows.push({ entry, path, line, snippet });
  }
  rows.sort((a, b) => String(b.entry.updatedAt || '').localeCompare(String(a.entry.updatedAt || '')));
  list.replaceChildren();
  if (!rows.length) {
    const empty = document.createElement('p');
    empty.className = 'file-manager-empty';
    empty.textContent = tokens.length ? 'No results. Try fewer terms or choose All files.' : 'No files in this view. Try All files.';
    list.append(empty);
  }
  for (const { entry, path, line, snippet } of rows.slice(0, 100)) {
    const row = document.createElement('div');
    row.className = 'file-manager-row';
    const label = document.createElement('span');
    const title = document.createElement('strong');
    title.textContent = entry.name;
    const meta = document.createElement('small');
    meta.textContent = `${path} · ${entry.language || 'text'}`;
    label.append(title, meta);
    if (line) {
      const match = document.createElement('small');
      match.textContent = 'Line ' + line + ' · ' + snippet;
      label.append(match);
    }
    const badge = document.createElement('i');
    badge.className = 'file-manager-badge';
    badge.textContent = (entry.language || 'text').slice(0, 2);
    row.append(badge, label);
    list.append(row);
  }
  if (count) count.textContent = `${rows.length} ${rows.length === 1 ? 'file' : 'files'} · local`;
}

export function mountFileManagerTrigger(host, language, getEditor) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'file-manager-trigger';
  button.textContent = 'Files';
  button.title = 'Open the shared file and problem library';
  host.before(button);

  let disposed = false;
  let loading = false;
  let openRequested = false;
  let shell = null;
  let controller = null;

  const ensureShell = () => {
    if (shell) return shell;
    shell = createFileManagerShell(host);
    const search = shell.querySelector('[data-search]');
    const scope = shell.querySelector('[data-scope]');
    const render = () => renderStoredPreview(shell, language);
    search.oninput = render;
    scope.onchange = render;
    const close = shell.querySelector('[data-close]');
    if (close) close.onclick = () => shell.close();
    shell.addEventListener('close', () => {
      if (!controller) openRequested = false;
    });
    shell.addEventListener('click', event => {
      if (event.target === shell && !controller) shell.close();
    });
    return shell;
  };

  const warm = () => {
    if (!disposed) void loadDialog().catch(() => {});
  };
  button.addEventListener('pointerenter', warm, {once: true});
  button.addEventListener('focus', warm, {once: true});
  button.addEventListener('pointerdown', warm, {once: true});
  button.addEventListener('click', () => {
    if (disposed) return;
    openRequested = true;
    if (controller) {
      controller.open();
      return;
    }
    const dialog = ensureShell();
    if (!dialog.open) {
      dialog.showModal();
      const name = dialog.querySelector('[data-name]');
      if (name && !name.placeholder) name.placeholder = 'untitled';
      renderStoredPreview(dialog, language);
    }
    if (loading) return;
    loading = true;
    void loadDialog().then(module => {
      loading = false;
      if (disposed) return;
      if (controller) return;
      controller = module.mountFileManagerDialog(host, language, getEditor, dialog);
      if (dialog.open) controller.refresh?.();
      else if (openRequested) controller.open();
    }).catch(() => {
      loading = false;
      const status = shell?.querySelector('[data-status]');
      if (status) status.textContent = 'Files could not load. Close and try again.';
    });
  });

  return () => {
    disposed = true;
    button.remove();
    controller?.destroy();
    controller = null;
    shell?.remove();
    shell = null;
  };
}
