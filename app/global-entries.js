// Shared header entries: one Search button and one Paths button. Both load
// their dialog modules on demand, so every route keeps its first paint light.
// Unified pages mount these from unified-nav.js. The standalone board, demo
// and second-display pages mount the same entries from this module on load.

import { loadLazyStylesheet } from './lazy-stylesheet.js';

const STANDALONE_PAGES = new Set([
  'delivery-board.html', 'project-map.html', 'demo.html', 'floating.html',
  'how', 'how.html', 'blog', 'blog.html'
]);
let searchModule = null;
let pathModule = null;
let entryStylePromise = null;

function loadEntryStyles() {
  entryStylePromise ??= loadLazyStylesheet(new URL('./global-entries.css', import.meta.url).href, 'globalEntries');
  return entryStylePromise;
}

function loadSearch() {
  searchModule ??= import('./global-search.js');
  return searchModule;
}

function loadPaths() {
  pathModule ??= import('./learn-path-picker.js');
  return pathModule;
}

function openGlobalSearchEntry() {
  return loadSearch().then(module => {
    module.mountGlobalSearch();
    return module.openGlobalSearch();
  }).catch(() => {
    location.href = './learn.html';
  });
}

function openPathsEntry() {
  return loadPaths().then(module => module.openLearnPathPicker()).catch(() => {
    location.href = './learn.html';
  });
}

function makeButton(className, label, icon, title, kbd = '') {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = `unified-entry ${className}`;
  button.setAttribute('aria-haspopup', 'dialog');
  button.title = title;
  button.innerHTML = `<span class="unified-entry-icon" aria-hidden="true">${icon}</span><span class="unified-entry-label">${label}</span>${kbd ? `<kbd class="unified-entry-kbd" aria-hidden="true">${kbd}</kbd>` : ''}`;
  return button;
}

export function mountGlobalEntries(header = document.querySelector('body > header')) {
  if (!header || header.querySelector('.unified-entry-search')) return;
  const demoHost = header.matches('.demo-top') ? header.querySelector(':scope > .demo-top-actions') : null;
  const companionHost = header.matches('.companion-bar') ? header.querySelector(':scope > .companion-actions') : null;
  const siteNav = header.matches('.site-head') ? header.querySelector(':scope > .head-links') : null;
  const standaloneHost = demoHost || companionHost;
  const isStandalone = !header.classList.contains('unified-header');
  let actions = siteNav || standaloneHost || header.querySelector(':scope > .top-right, :scope > .studio-top-actions, :scope > .unified-actions');
  if (!actions) {
    actions = document.createElement('div');
    actions.className = isStandalone ? 'unified-actions global-entries-actions' : 'unified-actions';
    header.append(actions);
  }
  if (isStandalone) {
    header.classList.add('global-standalone');
    loadEntryStyles();
  } else {
    actions.classList.add('unified-actions');
  }

  const searchButton = makeButton('unified-entry-search', 'Search', '⌕', 'Search lessons, problems, paths, projects and files · Ctrl+K', 'Ctrl K');
  searchButton.setAttribute('aria-controls', 'global-search');
  searchButton.setAttribute('aria-label', 'Search Codefield (Ctrl+K)');
  searchButton.addEventListener('click', openGlobalSearchEntry);

  // Learn already has its own path button (#path-open) that opens the shared
  // picker. Other pages, including Practice (which has its own guided-path
  // dialog), get the Paths entry beside Search.
  const learnOwnPicker = document.body.classList.contains('learn-page') || /\/learn\.html$/.test(location.pathname);
  const buttons = [];
  if (!learnOwnPicker) {
    const pathsButton = makeButton('unified-entry-paths', 'Paths', '◇', 'Open the learning path');
    pathsButton.setAttribute('aria-controls', 'path-modal');
    pathsButton.setAttribute('aria-label', 'Open learning path');
    pathsButton.addEventListener('click', openPathsEntry);
    buttons.push(pathsButton);
  }
  buttons.push(searchButton);

  if (siteNav) {
    for (const button of buttons) siteNav.append(button);
  } else if (standaloneHost) {
    const anchor = companionHost?.querySelector('.companion-button, .companion-close') || null;
    for (const button of buttons) {
      if (anchor) companionHost.insertBefore(button, anchor);
      else standaloneHost.append(button);
    }
  } else {
    const anchor = isStandalone ? null : actions.querySelector('.coach-toggle, .attr-toggle, .motion-toggle');
    let reference = anchor || actions.firstChild || null;
    for (const button of buttons) {
      if (reference) actions.insertBefore(button, reference);
      else actions.append(button);
    }
  }

  const onKey = event => {
    if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey) return;
    if (event.key.toLowerCase() !== 'k') return;
    event.preventDefault();
    openGlobalSearchEntry();
  };
  if (!window.__cfGlobalSearchShortcut) {
    window.__cfGlobalSearchShortcut = true;
    document.addEventListener('keydown', onKey);
  }
  const platform = String(navigator.userAgentData?.platform || navigator.platform || '');
  if (/mac/i.test(platform)) {
    const kbd = searchButton.querySelector('.unified-entry-kbd');
    if (kbd) kbd.textContent = '⌘K';
  }
}

function autoMountStandalone() {
  const page = location.pathname.split('/').pop() || '';
  const header = document.querySelector('body > header');
  if (!header || (!STANDALONE_PAGES.has(page) && !header.matches('.site-head'))) return;
  mountGlobalEntries(header);
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', autoMountStandalone, { once: true });
  else autoMountStandalone();
}
