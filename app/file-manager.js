import {indexFiles,findFiles} from './file-finder.js';
import {
  createFile,
  trashEntry,saveFailure,
  ensureFolder,
  extensionFor,
  loadLibrary,
  saveLibrary,
  writeFile,
  findEntry,
  languageName,
  languageFromFileName,
  hasExtension
} from './workspace-library.js';

export {findSavedFile, saveNamedFile} from './workspace-library.js';

// The compact dialog is a quick-open view over the same folder tree used by the
// Files workspace. It deliberately defaults to the current language so opening
// a Python file cannot silently replace a JavaScript editor.

export function mountFileManager(host, language, getEditor) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'file-manager-trigger';
  button.textContent = 'Files';
  button.title = 'Open the shared file and problem library';
  const dialog = document.createElement('dialog');
  dialog.className = 'file-manager';
  dialog.setAttribute('aria-label', 'Files and problem solutions');
  dialog.innerHTML = `
    <header>
      <div><strong>Files & problems</strong><small>Your local library. Nothing leaves this browser.</small></div>
      <button type="button" data-close aria-label="Close files" title="Close">✕</button>
    </header>
    <div class="file-manager-save">
      <label class="file-manager-field"><span>File name</span><input data-name maxlength="120" placeholder="untitled" aria-label="File name"></label>
      <label class="file-manager-field"><span>Save in</span><select data-folder aria-label="Save in folder"></select></label>
      <div class="file-manager-actions">
        <button type="button" data-save class="is-primary">Save file</button>
        <button type="button" data-snippet>Save selection</button>
        <label class="file-manager-import">Import files<input type="file" data-import multiple></label>
      </div>
    </div>
    <div class="file-manager-filter">
      <input type="search" data-search placeholder="Search your library" aria-label="Search saved work">
      <select data-scope aria-label="Show files">
        <option value="language">This language</option>
        <option value="problems">Problems · all languages</option>
        <option value="all">All files</option>
        <option value="pinned">Pinned</option>
        <option value="recent">Recent</option>
      </select>
    </div>
    <p data-status role="status"></p>
    <div data-list class="file-manager-list"></div>
    <footer class="file-manager-footer"><a data-workspace href="./projects.html">Open full Files workspace ↗</a><span data-count>0 files · local</span></footer>`;
  host.before(button, dialog);
  const list = dialog.querySelector('[data-list]');
  const nameInput = dialog.querySelector('[data-name]');
  const folderSelect = dialog.querySelector('[data-folder]');
  const status = dialog.querySelector('[data-status]');
  const search = dialog.querySelector('[data-search]');
  const scope = dialog.querySelector('[data-scope]');
  const workspaceLink = dialog.querySelector('[data-workspace]');
  const countLabel = dialog.querySelector('[data-count]');
  const canOpenWorkspace = location.protocol !== 'chrome-extension:';
  if (!canOpenWorkspace) workspaceLink.hidden = true;
  nameInput.placeholder = 'untitled.' + extensionFor(language);

  let library = loadLibrary();
  let index;
  function rebuildLibraryMaps(){
    index=indexFiles(library.entries);
  }
  const pathOf=id=>index.paths.get(id)||'';
  rebuildLibraryMaps();

  function setStatus(text, state = '') {
    status.textContent = text;
    if (state) status.dataset.state = state;
    else delete status.dataset.state;
  }

  function persist() {
    if (saveLibrary(library)) {
      rebuildLibraryMaps();
      return true;
    }
    setStatus(saveFailure(library)||'Could not save. Browser storage may be full or unavailable.', 'error');
    return false;
  }

  function refreshLibrary() {
    library = loadLibrary();
    const count=library.entries.length;
    const saved = ensureFolder(library, 'Saved', 'root');
    if(count!==library.entries.length)persist();
    rebuildLibraryMaps();
    const selected = folderSelect.value;
    folderSelect.replaceChildren();
    const folders = library.entries
      .filter(entry => entry.type === 'folder')
      .map(folder => ({id: folder.id, path: pathOf(folder.id)}))
      .sort((a, b) => a.path.localeCompare(b.path, undefined, {numeric: true}));
    for (const folder of folders) {
      folderSelect.add(new Option(folder.path, folder.id));
    }
    folderSelect.value = folders.some(folder => folder.id === selected) ? selected : saved.id;
  }

  function openEntry(entry) {
    const editor = getEditor();
    if (!editor) return;
    if (entry.language && entry.language !== language) {
      setStatus(`That is a ${languageName(entry.language)} file. ${canOpenWorkspace ? 'Open the full Files workspace to switch languages without mixing code.' : 'Copy its code to use it here.'}`, 'error');
      const copy = navigator.clipboard?.writeText?.(entry.code || '');
      copy?.then?.(() => setStatus(`Copied ${languageName(entry.language)} code.${canOpenWorkspace ? ' Open the full Files workspace to edit it in the right language.' : ''}`)).catch?.(() => {});
      return;
    }
    if (entry.kind === 'snippet') {
      editor.insert(entry.code || '');
    } else {
      if (editor.getValue() !== entry.code && editor.getValue().trim() && !confirm(`Replace the current editor contents with “${entry.name}”?`)) return;
      editor.selectRange(0, editor.getValue().length);
      editor.insert(entry.code || '');
    }
    dialog.close();
    editor.focus();
  }

  function render() {
    list.replaceChildren();
    const query = search.value.trim().toLowerCase();
    const show = scope.value;
    const files=findFiles(index,query,{scope:show==='language'?'all':show,recent:library.recent,
      language:show==='language'?language:null,pins:library.pins}).filter(hit=>hit.entry.type==='file');
    countLabel.textContent = `${files.length} ${files.length === 1 ? 'file' : 'files'} · local`;
    if (!files.length) {
      const empty = document.createElement('p');
      empty.className = 'file-manager-empty';
      empty.textContent = query?'No results. Try fewer terms or choose All files.':show==='pinned'?'Pin a file in the Files workspace to find it here.':'No files in this view. Try All files.';
      list.append(empty);
      return;
    }
    for (const {entry,line,snippet,pinned} of files) {
      const row = document.createElement('div');
      row.className = 'file-manager-row';
      const label = document.createElement('span');
      const title = document.createElement('strong');
      title.textContent = (pinned?'★ ':'')+entry.name;
      const meta = document.createElement('small');
      const path = pathOf(entry.id);
      meta.textContent = `${path} · ${languageName(entry.language)}${entry.problem ? ' · ' + entry.problem.title : ''}`;
      meta.title = meta.textContent;
      label.append(title, meta);
      if(line){
        const match=document.createElement('small');
        match.textContent='Line '+line+' · '+snippet;
        match.title=match.textContent;
        label.append(match);
      }
      const badge = document.createElement('i');
      badge.className = 'file-manager-badge';
      badge.textContent = (entry.language || 'text').slice(0, 2);
      const open = document.createElement('button');
      open.type = 'button';
      const otherLanguage = Boolean(entry.language && entry.language !== language);
      open.textContent = otherLanguage ? (canOpenWorkspace ? 'Open in Files' : 'Copy') : entry.kind === 'snippet' ? 'Insert' : 'Open';
      open.title = otherLanguage ? (canOpenWorkspace ? `Open ${entry.name} in the Files workspace` : `Copy ${entry.name} code`) : `Open ${entry.name}`;
      open.onclick = () => {
        if (otherLanguage && canOpenWorkspace) {
          const target = new URL('./projects.html?file=' + encodeURIComponent(entry.id), location.href);
          window.open(target.href, '_blank', 'noopener');
          dialog.close();
          return;
        }
        openEntry(entry);
      };
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'file-manager-delete';
      remove.textContent = '✕';
      remove.setAttribute('aria-label', 'Delete ' + entry.name);
      remove.onclick = () => {
        if (!confirm(`Move “${entry.name}” to Trash?`)) return;
        trashEntry(library, entry.id);
        if (persist()) { setStatus('Moved to Trash. Restore it in Files.', 'success'); render(); }
      };
      row.append(badge, label, open, remove);
      list.append(row);
    }
  }

  function save(kind) {
    const name = nameInput.value.trim();
    if (!name) { setStatus('Enter a file name.', 'error'); nameInput.focus(); return; }
    const editor = getEditor();
    if (!editor) return;
    const code = kind === 'snippet' ? editor.getSelection() : editor.getValue();
    if (kind === 'snippet' && !code) { setStatus('Select code in the editor first.', 'error'); return; }
    const parentId = folderSelect.value || ensureFolder(library, 'Saved', 'root').id;
    const parent = findEntry(library, parentId);
    if (!parent || parent.type !== 'folder') { setStatus('Choose a valid folder.', 'error'); return; }
    const clean = name.includes('.') ? name : name + '.' + extensionFor(language);
    const fileLanguage = hasExtension(clean) ? languageFromFileName(clean) : language;
    const existing = library.entries.find(entry =>
      entry.type === 'file' &&
      entry.parentId === parentId &&
      entry.name.toLowerCase() === clean.toLowerCase()
    );
    if (existing) {
      if (!confirm(`A file named “${existing.name}” is already in this folder. Update it and keep a version?`)) return;
      writeFile(library, existing.id, code, {version: true, label: 'Quick save'});
      existing.language = fileLanguage;
      existing.kind = kind;
      if (persist()) { nameInput.value = ''; setStatus('Updated ' + pathOf(existing.id), 'success'); render(); }
      return;
    }
    const file = createFile(library, {
      name: clean,
      parentId,
      language: fileLanguage,
      code,
      kind
    });
    if (persist()) {
      nameInput.value = '';
      setStatus('Saved to ' + pathOf(file.id), 'success');
      render();
    }
  }

  button.onclick = () => {
    refreshLibrary();
    status.textContent = '';
    search.value = '';
    scope.value = 'language';
    nameInput.value = '';
    render();
    if (!dialog.open) dialog.showModal();
    nameInput.focus();
  };
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  nameInput.addEventListener('keydown', event => {
    if (event.key === 'Enter') save('file');
  });
  dialog.querySelector('[data-close]').onclick = () => dialog.close();
  dialog.querySelector('[data-save]').onclick = () => save('file');
  dialog.querySelector('[data-snippet]').onclick = () => save('snippet');
  search.oninput = render;
  scope.onchange = render;
  dialog.querySelector('[data-import]').onchange = async event => {
    const files = [...(event.target.files || [])];
    if (!files.length) return;
    const editor = getEditor();
    const parentId = folderSelect.value || ensureFolder(library, 'Saved', 'root').id;
    let opened = false;
    for (const file of files) {
      try {
        const code = await file.text();
        if (!opened && editor.getValue().trim() && !confirm(`Replace the current editor contents with “${file.name}”?`)) continue;
        if (!opened) {
          editor.selectRange(0, editor.getValue().length);
          editor.insert(code);
          opened = true;
        }
        const name = file.name || 'imported.txt';
        createFile(library, {
          name,
          parentId,
          language: languageFromFileName(name),
          code,
          kind: 'file'
        });
      } catch {
        setStatus('Could not read ' + file.name + '.', 'error');
      }
    }
    if (persist()) {
      setStatus(`Imported ${files.length} file${files.length === 1 ? '' : 's'} into the library.`, 'success');
      render();
    }
    event.target.value = '';
  };
  return () => { button.remove(); dialog.remove(); };
}
