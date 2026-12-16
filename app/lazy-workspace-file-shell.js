// The Files dialog shell is tiny and mounts on the first click. The heavier
// dialog logic, file finder, and workspace library hydrate it afterwards.
export const FILE_MANAGER_HTML = `
    <header>
      <div><strong>Files & problems</strong><small>Your local library. Nothing leaves this browser.</small></div>
      <button type="button" data-close aria-label="Close files" title="Close">✕</button>
    </header>
    <div class="file-manager-save">
      <label class="file-manager-field"><span>File name</span><input data-name maxlength="120" placeholder="untitled" aria-label="File name" disabled></label>
      <label class="file-manager-field"><span>Save in</span><select data-folder aria-label="Save in folder" disabled></select></label>
      <div class="file-manager-actions">
        <button type="button" data-save class="is-primary" disabled>Save file</button>
        <button type="button" data-snippet disabled>Save selection</button>
        <label class="file-manager-import">Import files<input type="file" data-import multiple disabled></label>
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
    <p data-status role="status">Loading files…</p>
    <div data-list class="file-manager-list"></div>
    <footer class="file-manager-footer"><a data-workspace href="./projects.html">Open full Files workspace ↗</a><span data-count>0 files · local</span></footer>`;

export function createFileManagerShell(host) {
  const dialog = document.createElement('dialog');
  dialog.className = 'file-manager';
  dialog.setAttribute('aria-label', 'Files and problem solutions');
  dialog.setAttribute('aria-busy', 'true');
  dialog.innerHTML = FILE_MANAGER_HTML;
  host.before(dialog);
  return dialog;
}
