// Global search dialog. Imported lazily on the first Ctrl/Cmd+K or Search click.
import {
  SEARCH_GROUPS, createSearchIndex, fileEntriesFromLibrary,
  authoredProblemEntriesFromStorage, resolveResultHref, lessonFromSessionContext
} from './global-search-model.js';
import { loadLibrary } from './workspace-library.js';
import { loadLazyStylesheet } from './lazy-stylesheet.js';

const CATALOG_URL = new URL('./catalog.json', import.meta.url);

const loadStyles = () => loadLazyStylesheet(new URL('./global-search.css', import.meta.url).href, 'globalSearch');

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function readLibraryForSearch() {
  try {
    const library = loadLibrary();
    return library && Array.isArray(library.entries) ? library : { entries: [] };
  } catch { return { entries: [] }; }
}

function createDialog() {
  const dialog = el('dialog', 'global-search');
  dialog.id = 'global-search';
  dialog.setAttribute('aria-labelledby', 'global-search-title');
  dialog.innerHTML = `
    <div class="global-search-shell">
      <header class="global-search-head">
        <div>
          <p class="eyebrow">SEARCH AND JUMP</p>
          <h2 id="global-search-title">Search Codefield</h2>
        </div>
        <button type="button" class="global-search-close" aria-label="Close search">✕</button>
      </header>
      <div class="global-search-field" role="search">
        <span class="global-search-icon" aria-hidden="true">⌕</span>
        <input id="global-search-input" type="search" role="combobox" aria-expanded="false" aria-autocomplete="list" aria-haspopup="listbox" placeholder="Search lessons, problems, paths, projects and files" aria-label="Search lessons, problems, paths, projects and files" autocomplete="off" autocapitalize="off" spellcheck="false" aria-controls="global-search-options">
        <kbd class="global-search-kbd" aria-hidden="true">Ctrl K</kbd>
      </div>
      <div class="global-search-cats" id="global-search-cats" role="group" aria-label="Filter results"></div>
      <div class="global-search-status" id="global-search-status" role="status" aria-live="polite"></div>
      <div class="global-search-results" id="global-search-results"></div>
      <div class="global-search-morebar" id="global-search-more" hidden></div>
      <footer class="global-search-foot">
        <span><kbd>↑</kbd><kbd>↓</kbd> move</span>
        <span><kbd>Enter</kbd> open</span>
        <span><kbd>Esc</kbd> clear / close</span>
      </footer>
    </div>`;
  return dialog;
}

let dialog = null;
let index = null;
let input = null;
let statusNode = null;
let resultsNode = null;
let catsNode = null;
let moreNode = null;
let catalogPromise = null;
let catalogLoaded = false;
let catalogFailed = false;
let state = { query: '', category: 'all', active: 0, loading: false, limits: {} };

function ensureIndex() {
  if (!index) index = createSearchIndex();
  index.setFiles(fileEntriesFromLibrary(readLibraryForSearch()));
  index.addEntries(authoredProblemEntriesFromStorage(localStorage));
  return index;
}

function ensureCatalog() {
  if (catalogPromise) return catalogPromise;
  state.loading = true;
  if (dialog) dialog.dataset.loading = 'true';
  catalogPromise = fetch(CATALOG_URL)
    .then(response => {
      if (!response.ok) throw new Error('Problem catalog did not load');
      return response.json();
    })
    .then(data => {
      index.addCatalog(data);
      catalogLoaded = true;
    })
    .catch(() => {
      catalogFailed = true;
    })
    .finally(() => {
      state.loading = false;
      if (dialog) delete dialog.dataset.loading;
      if (dialog?.open) render();
    });
  return catalogPromise;
}

function setStatus(text) {
  if (statusNode) statusNode.textContent = text;
}

function showEmptyState(expanded) {
  resultsNode.removeAttribute('role');
  resultsNode.removeAttribute('aria-label');
  input?.setAttribute('aria-expanded', String(expanded));
  input?.removeAttribute('aria-activedescendant');
  if (moreNode) {
    moreNode.replaceChildren();
    moreNode.hidden = true;
  }
}

function buildChips() {
  if (!catsNode) return;
  catsNode.replaceChildren();
  const counts = index?.counts() || {};
  const entries = [{ id: 'all', label: 'All' }, ...SEARCH_GROUPS.map(group => ({ id: group.id, label: group.label }))];
  for (const entry of entries) {
    const button = el('button', 'global-search-cat');
    button.type = 'button';
    button.dataset.category = entry.id;
    button.setAttribute('aria-pressed', String(state.category === entry.id));
    if (entry.id === 'all') button.textContent = 'All';
    else {
      const total = counts[entry.id] || 0;
      button.textContent = total ? `${entry.label} ${total}` : entry.label;
    }
    button.addEventListener('click', () => {
      state.category = entry.id;
      state.active = 0;
      state.limits = {};
      render();
      input?.focus();
    });
    catsNode.append(button);
  }
}

function quickOpenPaths() {
  closeGlobalSearch();
  import('./learn-path-picker.js').then(module => module.openLearnPathPicker()).catch(() => {
    location.href = './learn.html';
  });
}

function renderEmpty(counts) {
  resultsNode.replaceChildren();
  showEmptyState(false);
  const wrap = el('div', 'global-search-empty');
  const intro = el('p');
  intro.style.margin = '0';
  intro.append(
    document.createTextNode('Type to search '),
    el('strong', '', 'lessons, problems, paths, projects and files'),
    document.createTextNode('. Or start from one area:')
  );
  const grid = el('div', 'global-search-counts');
  for (const group of SEARCH_GROUPS) {
    const button = el('button', 'global-search-count');
    button.type = 'button';
    button.dataset.category = group.id;
    button.append(el('strong', '', String(counts[group.id] || 0)), el('span', '', group.label));
    button.addEventListener('click', () => {
      state.category = group.id;
      state.limits = {};
      render();
      input?.focus();
    });
    grid.append(button);
  }
  const quickTitle = el('p', 'global-search-quick-title', 'QUICK OPEN');
  const quick = el('div', 'global-search-quick');
  const pathsButton = el('button', '', 'Browse learning path');
  pathsButton.type = 'button';
  pathsButton.dataset.quick = 'paths';
  pathsButton.addEventListener('click', quickOpenPaths);
  const practice = el('a', '', 'Open Practice');
  practice.href = './problems-v2.html';
  const lessonPaths = el('a', '', 'All learning paths');
  lessonPaths.href = './learning-paths.html';
  const files = el('a', '', 'Open Files');
  files.href = './projects.html';
  quick.append(pathsButton, practice, lessonPaths, files);
  wrap.append(intro, grid, quickTitle, quick);
  resultsNode.append(wrap);
}

function renderResults(result) {
  resultsNode.replaceChildren();
  const listbox = el('div', 'global-search-options');
  listbox.id = 'global-search-options';
  listbox.setAttribute('role', 'listbox');
  listbox.setAttribute('aria-label', 'Search results');
  input?.setAttribute('aria-expanded', 'true');
  const sessionLesson = lessonFromSessionContext();
  let flatIndex = 0;
  for (const group of result.groups) {
    const section = el('div', 'global-search-group');
    section.dataset.group = group.id;
    section.setAttribute('role', 'group');
    section.setAttribute('aria-label', `${group.label}, ${group.total} result${group.total === 1 ? '' : 's'}`);
    const heading = el('h3');
    heading.id = `global-search-group-${group.id}`;
    heading.setAttribute('aria-hidden', 'true');
    heading.append(el('span', '', group.label), el('em', '', group.total > group.items.length ? `${group.items.length} of ${group.total}` : String(group.total)));
    const list = el('div', 'global-search-list');
    for (const entry of group.items) {
      const anchor = el('a', 'global-search-result');
      anchor.id = `global-search-option-${flatIndex}`;
      anchor.href = resolveResultHref(entry, location.href, { lesson: sessionLesson });
      anchor.dataset.kind = entry.kind;
      anchor.dataset.resultIndex = String(flatIndex);
      anchor.dataset.title = entry.title.toLowerCase();
      anchor.setAttribute('role', 'option');
      anchor.setAttribute('aria-selected', 'false');
      const copy = el('span', 'global-search-copy');
      copy.append(el('strong', '', entry.title), el('small', '', entry.subtitle || ''));
      anchor.append(
        el('span', 'global-search-kind'),
        copy,
        el('span', 'global-search-meta', entry.meta || '')
      );
      anchor.addEventListener('mousemove', () => setActive(Number(anchor.dataset.resultIndex)));
      anchor.addEventListener('click', () => closeGlobalSearch());
      list.append(anchor);
      flatIndex += 1;
    }
    section.append(heading, list);
    listbox.append(section);
  }
  if (flatIndex) resultsNode.append(listbox);
  if (moreNode) {
    moreNode.replaceChildren();
    for (const group of result.groups) {
      if (group.total <= group.items.length) continue;
      const remaining = group.total - group.items.length;
      const step = Math.min(20, remaining);
      const more = el('button', 'global-search-more', `Show ${step} more ${group.label.toLowerCase()} (${group.total} total)`);
      more.type = 'button';
      more.dataset.group = group.id;
      more.setAttribute('aria-label', `Show ${step} more ${group.label.toLowerCase()} results, ${remaining} not shown`);
      more.addEventListener('click', () => {
        state.limits[group.id] = Math.min(group.total, group.items.length + 20);
        render();
        input?.focus();
      });
      moreNode.append(more);
    }
    moreNode.hidden = !moreNode.childElementCount;
  }
  if (!flatIndex) {
    showEmptyState(false);
    const empty = el('div', 'global-search-empty');
    empty.append(
      document.createTextNode('No matches for '),
      el('strong', '', `“${state.query.trim()}”`),
      document.createTextNode('. Try a lesson title, problem name, path, project or file name.')
    );
    resultsNode.append(empty);
  }
}

function visibleResults() {
  return [...(resultsNode?.querySelectorAll('.global-search-result') || [])];
}

function setActive(next, scroll = true) {
  const nodes = visibleResults();
  if (!nodes.length) {
    state.active = -1;
    input?.removeAttribute('aria-activedescendant');
    return;
  }
  const bounded = ((next % nodes.length) + nodes.length) % nodes.length;
  nodes.forEach((node, position) => {
    if (position === bounded) {
      node.dataset.active = 'true';
      node.setAttribute('aria-selected', 'true');
    } else {
      delete node.dataset.active;
      node.setAttribute('aria-selected', 'false');
    }
  });
  state.active = bounded;
  input?.setAttribute('aria-activedescendant', nodes[bounded].id);
  if (scroll) nodes[bounded].scrollIntoView({ block: 'nearest' });
}

function render() {
  if (!dialog || !index || !resultsNode) return;
  buildChips();
  const query = state.query.trim();
  if (!query) {
    renderEmpty(index.counts());
    if (state.category !== 'all') {
      const label = SEARCH_GROUPS.find(group => group.id === state.category)?.label || 'results';
      setStatus(`Filter: ${label}. Type to search.`);
    } else setStatus('');
    return;
  }
  const result = index.search(query, { category: state.category, limit: 8, limits: state.limits });
  renderResults(result);
  const parts = [`${result.matched} result${result.matched === 1 ? '' : 's'}`];
  if (!catalogLoaded && !catalogFailed) parts.push('path problems shown now; full problem catalog is indexing');
  if (catalogFailed) parts.push('full problem catalog did not load');
  setStatus(parts.join(' · '));
  setActive(Math.min(state.active, Math.max(0, visibleResults().length - 1)), false);
}

function clearQuery() {
  state.query = '';
  state.active = 0;
  state.limits = {};
  if (input) input.value = '';
}

function wireDialog() {
  dialog.querySelector('.global-search-close')?.addEventListener('click', closeGlobalSearch);
  dialog.addEventListener('click', event => { if (event.target === dialog) closeGlobalSearch(); });
  dialog.addEventListener('cancel', event => {
    if (state.query.trim() || input?.value) {
      event.preventDefault();
      clearQuery();
      render();
      input?.focus();
    }
  });
  input.addEventListener('input', () => {
    state.query = input.value;
    state.active = 0;
    state.limits = {};
    render();
    if (state.query.trim() && !catalogPromise) ensureCatalog();
  });
  input.addEventListener('keydown', event => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActive(state.active + 1);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActive(state.active - 1);
    } else if (event.key === 'Enter') {
      const nodes = visibleResults();
      if (!nodes.length) return;
      event.preventDefault();
      nodes[Math.max(0, Math.min(state.active, nodes.length - 1))].click();
    } else if (event.key === 'Escape' && (input.value || state.query)) {
      event.preventDefault();
      clearQuery();
      render();
    }
  });
}

async function ensureReady() {
  await loadStyles();
  if (!dialog) {
    dialog = createDialog();
    document.body.append(dialog);
    input = dialog.querySelector('#global-search-input');
    statusNode = dialog.querySelector('#global-search-status');
    resultsNode = dialog.querySelector('#global-search-results');
    moreNode = dialog.querySelector('#global-search-more');
    catsNode = dialog.querySelector('#global-search-cats');
    wireDialog();
  }
  ensureIndex();
}

export async function openGlobalSearch({ query = '', category = 'all' } = {}) {
  await ensureReady();
  if (catalogFailed) {
    // A failed catalog fetch gets one fresh attempt on the next open.
    catalogPromise = null;
    catalogFailed = false;
  }
  mountGlobalSearch();
  state.query = query;
  state.category = category;
  state.active = 0;
  state.limits = {};
  if (input) input.value = query;
  render();
  if (!dialog.open) {
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
  }
  setTimeout(() => input?.focus({ preventScroll: true }), 20);
  if (!catalogPromise) ensureCatalog();
  return dialog;
}

export function closeGlobalSearch() {
  if (!dialog) return;
  if (dialog.open) dialog.close();
  else dialog.removeAttribute('open');
}

export function mountGlobalSearch() {
  // Exposed for tools that check the shared entry from another script.
  window.codefieldGlobalSearch = { open: openGlobalSearch, close: closeGlobalSearch };
}
