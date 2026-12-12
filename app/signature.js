// Codefield signature layer ------------------------------------------------
// One small, cached stylesheet plus the behaviours the design needs: named
// viewport tiers, a compact execution rail, and an in-app documentation reader
// from every official-reference link. Nothing here changes a page's content;
// it only makes the same workspace readable at every size.

import { createCollapsibleTab } from './collapsible-tab.js';

const STYLESHEET = new URL('./signature.css?v=20261211-3', import.meta.url);
const LYRA_STYLESHEET = new URL('./lyra.css?v=20261204-7', import.meta.url);
const PAGE = (location.pathname.split('/').pop() || 'index.html').replace(/\.html$/, '') || 'index';
document.documentElement.dataset.sigPage = PAGE;

// The build replaces the Playground's inline core block with one hashed
// link[data-core-sources] that already contains this sheet and lyra.css.
const preloaded = Boolean(document.querySelector('style[data-codefield-core],link[data-core-sources]'));

if (!preloaded && !document.querySelector('link[data-codefield-signature]')) {
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = STYLESHEET.href;
  link.dataset.codefieldSignature = '';
  document.head.append(link);
}

if (!preloaded && !document.querySelector('link[data-codefield-lyra]')) {
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = LYRA_STYLESHEET.href;
  link.dataset.codefieldLyra = '';
  document.head.append(link);
}

const TIERS = [
  [1580, 'cinema'],
  [1240, 'studio'],
  [980, 'desk'],
  [700, 'tablet'],
  [0, 'compact']
];

function applyTier() {
  const width = window.innerWidth;
  const tier = TIERS.find(([minimum]) => width >= minimum)?.[1] || 'compact';
  const root = document.documentElement;
  if (root.dataset.sigTier !== tier) root.dataset.sigTier = tier;
}
applyTier();
window.addEventListener('resize', applyTier, {passive: true});
window.addEventListener('orientationchange', applyTier, {passive: true});

const DOC_HOSTS = new Set([
  'docs.ruby-lang.org',
  'developer.mozilla.org',
  'doc.rust-lang.org',
  'en.cppreference.com',
  'docs.python.org',
  'learn.microsoft.com',
  'docs.oracle.com',
  'go.dev',
  'pkg.go.dev',
  'hexdocs.pm',
  'elixir.hexdocs.pm',
  'dev.java',
  'crystal-lang.org'
]);

function hostOf(url) {
  try { return new URL(url, location.href).hostname.replace(/^www\./, ''); }
  catch { return ''; }
}

function isDocsLink(anchor) {
  if (!anchor || anchor.closest('.doc-reader')) return false;
  if (anchor.dataset.docLink === 'off') return false;
  if (anchor.hasAttribute('download')) return false;
  const url = anchor.getAttribute('href') || '';
  if (!/^https?:/i.test(url)) return false;
  return anchor.dataset.docLink === 'on'
    || anchor.classList.contains('method-docs-link')
    || DOC_HOSTS.has(hostOf(url));
}

function decentTitle(anchor) {
  const explicit = anchor.dataset.docTitle?.trim();
  if (explicit) return explicit;
  const text = (anchor.textContent || '').replace(/[↗→]/g, '').replace(/\s+/g, ' ').trim();
  if (text && !/^(?:official docs|read official documentation|documentation|reference)$/i.test(text)) return text;
  const heading = anchor.closest('article,section,li,.lesson-main')?.querySelector('h1,h2,h3,h4,strong');
  if (heading && heading.textContent.trim().length < 120) return heading.textContent.trim();
  return `${hostOf(anchor.href)} documentation`;
}

async function openDocsFromLink(anchor) {
  const {openDocReader} = await import('./doc-reader.js');
  const url = anchor.href;
  openDocReader({
    title: decentTitle(anchor),
    subtitle: anchor.dataset.docSubtitle || 'Official documentation · opens inside Codefield',
    url,
    signature: anchor.dataset.docSignature || '',
    summary: anchor.dataset.docSummary || '',
    example: anchor.dataset.docExample || '',
    source: anchor.dataset.docSource || hostOf(url)
  });
}

document.addEventListener('click', event => {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const anchor = event.target.closest?.('a[href]');
  if (!isDocsLink(anchor)) return;
  event.preventDefault();
  openDocsFromLink(anchor).catch(() => { location.href = anchor.href; });
}, true);

const LANGUAGE_DOCS = {
  ruby: ['Ruby documentation', 'https://docs.ruby-lang.org/en/4.0/'],
  javascript: ['JavaScript reference', 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference'],
  python: ['Python documentation', 'https://docs.python.org/3/'],
  rust: ['Rust standard library', 'https://doc.rust-lang.org/std/'],
  c: ['C reference', 'https://en.cppreference.com/w/c'],
  cpp: ['C++ reference', 'https://en.cppreference.com/w/'],
  csharp: ['C# documentation', 'https://learn.microsoft.com/dotnet/csharp/'],
  java: ['Java documentation', 'https://docs.oracle.com/en/java/'],
  go: ['Go documentation', 'https://go.dev/doc/'],
  elixir: ['Elixir documentation', 'https://hexdocs.pm/elixir/'],
  crystal: ['Crystal documentation', 'https://crystal-lang.org/reference/']
};

function docsForLanguage(language) {
  return LANGUAGE_DOCS[String(language || '').toLowerCase()] || LANGUAGE_DOCS.ruby;
}

async function openLanguageDocs(language) {
  const [title, url] = docsForLanguage(language);
  const {openDocReader} = await import('./doc-reader.js');
  openDocReader({
    title,
    subtitle: 'Official documentation · opens inside Codefield',
    url,
    source: hostOf(url)
  });
}

function button(className, text, onClick, title = '') {
  const node = document.createElement('button');
  node.type = 'button';
  node.className = className;
  node.textContent = text;
  if (title) node.title = title;
  node.onclick = onClick;
  return node;
}

function addRailTabs() {
  const rail = document.querySelector('body.playground-page .execution-rail');
  if (!rail || rail.querySelector('.sig-rail-tabs')) return;
  const tabs = document.createElement('div');
  tabs.className = 'sig-rail-tabs';
  tabs.setAttribute('role', 'tablist');
  tabs.setAttribute('aria-label', 'Execution panes');
  const phone = typeof window !== 'undefined' && window.matchMedia?.('(max-width: 699px)').matches;
  const panes = [
    ['result', rail.querySelector('.live-preview'), phone ? 'Live' : 'Result'],
    ['run', rail.querySelector('.compact-runner-panel'), 'Run'],
    ['methods', rail.querySelector('.method-rail'), 'Methods']
  ].filter(([id, element]) => element && (id !== 'run' || !phone));
  for (const [id, pane, label] of panes) {
    pane.dataset.sigPane = id;
    const tab = button('sig-rail-tab', label, () => setActive(id));
    tab.dataset.sigTarget = id;
    tab.setAttribute('role', 'tab');
    tabs.append(tab);
  }
  rail.prepend(tabs);
  // The app sets `run` when the saved compiler failure belongs to the code in
  // the editor. Do not infer it from history alone: an old diagnostic from a
  // different program must not take over the rail.
  const requested = rail.dataset.sigActive;
  rail.dataset.sigActive = ['result', 'run', 'methods'].includes(requested) ? requested : 'result';
  setActive(rail.dataset.sigActive);
  function setActive(id) {
    if (!panes.some(([paneId]) => paneId === id)) id = 'result';
    rail.dataset.sigActive = id;
    // On a phone the same rail holds the live result and the method explorer.
    // Check the width here, not only at load, so a resized window still opens
    // Methods instead of leaving the tab pointing at a hidden pane.
    const phoneNow = window.matchMedia?.('(max-width: 699px)').matches;
    if (phoneNow) {
      rail.classList.toggle('is-phone-methods', id === 'methods');
      // The Live tab means the live result. Reset the inner drawer too, because
      // it may still be showing Run & atlas from an earlier visit.
      if (id === 'result') rail.querySelector('.live-preview-tabs [data-drawer="auto"]')?.click();
    } else {
      rail.classList.remove('is-phone-methods');
    }
    for (const tab of tabs.querySelectorAll('button')) {
      const active = tab.dataset.sigTarget === id;
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
    }
    if (id === 'methods') tabs.querySelector('[data-sig-target="methods"]')?.classList.remove('has-update');
  }
  tabs.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    const ids = panes.map(([id]) => id);
    const current = ids.indexOf(rail.dataset.sigActive);
    const delta = event.key === 'ArrowRight' ? 1 : -1;
    const next = (current + delta + ids.length) % ids.length;
    setActive(ids[next]);
    tabs.querySelector(`[data-sig-target="${ids[next]}"]`)?.focus();
    event.preventDefault();
  });
  // The app owns error reveal: explicit Run selects Run for a compiler failure,
  // while auto-run selects Result. Do not infer the active pane from stale rail
  // classes here; a previous explicit failure must not pull a newer auto-run
  // result back to Run.
  rail.sigSetActive = setActive;
}

function addPlaygroundDocs() {
  if (!document.body.classList.contains('playground-page')) return;
  const tools = document.querySelector('.editor-panel > .editor-tools');
  if (!tools || tools.querySelector('.sig-docs-button')) return;
  const docs = button('sig-docs-button text-button', 'Docs', () => {
    document.dispatchEvent(new CustomEvent('codefield:open-docs'));
  }, 'Open documentation for the selected method');
  const spacer = tools.querySelector('.tool-spacer');
  if (spacer) tools.insertBefore(docs, spacer);
  else tools.append(docs);
}

function addPracticeDocs() {
  if (!document.body.classList.contains('practice-page')) return;
  const head = document.querySelector('.problem-head');
  if (!head || head.querySelector('.sig-docs-button')) return;
  const docs = button('sig-docs-button text-button', 'Docs', () => {
    openLanguageDocs(document.querySelector('#practice-language')?.value || 'ruby');
  }, 'Open official language documentation');
  head.insertBefore(docs, head.querySelector('#problems-toggle') || head.querySelector('.spacer'));
}

function addPracticeCompare() {
  if (!document.body.classList.contains('practice-page')) return;
  const head = document.querySelector('.practice-output-panel #results .results-head');
  if (!head || head.querySelector('.sig-compare-open')) return;
  const compare = button('sig-compare-open text-button', 'Compare', () => {
    window.dispatchEvent(new CustomEvent('codefield:compare-approaches'));
  }, 'Compare valid approaches');
  compare.dataset.sigCompare = 'open';
  head.append(compare);
}

let practiceBrief = null;
let practiceBriefObserver = null;

/* One visibility owner per band. Above 760px the statement tab owns the
   column (default expanded, remembered in localStorage). Below 761px the
   Study/Code switch owns it, so the tab is hidden and the statement is never
   left collapsed behind an inactive pane. */
function addPracticeBrief() {
  if (!document.body.classList.contains('practice-page')) return;
  const grid = document.querySelector('.problem-grid');
  const statement = grid?.querySelector(':scope > .statement');
  if (!statement) return;
  if (practiceBrief?.tab?.isConnected && practiceBrief.statement === statement) return;
  practiceBriefObserver?.disconnect();
  practiceBrief?.destroy?.();
  const content = [...statement.children].filter(node => !node.classList.contains('statement-rail-tab'));
  const tab = createCollapsibleTab({
    id: 'statement-rail-tab',
    surface: statement,
    content,
    controls: 'statement-body',
    labelOpen: 'Hide statement',
    labelClosed: 'Open statement',
    icon: '▤',
    hint: 'Open statement',
    storageKey: 'codefield.brief-collapsed',
    collapsedClass: 'is-collapsed',
    bodyClass: 'sig-brief-collapsed',
    pulseClass: 'statement-rail-calling',
    wide: '(min-width: 761px)',
    className: 'sig-brief-toggle statement-rail-tab',
    mountTo: document.querySelector('.practice-status-strip') || statement,
    focusOnOpen: () => (statement.querySelector('.statement-tabs button[aria-selected="true"]') || statement.querySelector('.statement-body a, .statement-body button'))?.focus()
  });
  practiceBrief = tab ? { ...tab, statement } : null;
}

function addLearnDocs() {
  if (!document.body.classList.contains('learn-page')) return;
  const head = document.querySelector('.learn-workbench .workbench-head');
  if (!head || head.querySelector('.sig-docs-button')) return;
  const docs = button('sig-docs-button text-button', 'Docs', () => {
    const language = document.querySelector('#notebook-language')?.value
      || document.querySelector('.lesson-pane select')?.value
      || 'javascript';
    openLanguageDocs(language);
  }, 'Open official language documentation');
  head.append(docs);
}

function addPageLabel() {
  const header = document.querySelector('body > header.top, body > header');
  const active = header?.querySelector('.unified-links a[aria-current="page"]');
  const brand = header?.querySelector('.brand');
  if (!header || !active || !brand || header.querySelector('.sig-page-label')) return;
  const label = document.createElement('span');
  label.className = 'sig-page-label';
  label.textContent = active.textContent.trim();
  brand.after(label);
}

function enhance() {
  applyTier();
  addRailTabs();
  addPlaygroundDocs();
  addPracticeDocs();
  addPracticeCompare();
  addPracticeBrief();
  addLearnDocs();
  addPageLabel();
}

let responsiveJob = 0;
window.addEventListener('resize', () => {
  clearTimeout(responsiveJob);
  responsiveJob = setTimeout(() => {
    addPracticeBrief();
    addPracticeCompare();
    addPracticeDocs();
  }, 60);
}, {passive: true});

// App code can replace a rail or a panel when it loads a different workspace,
// and the shared header mounts its nav after the first pass. Watch only those
// named mounts instead of every DOM change under body. A mount that leaves the
// page is released, and the next pass attaches to whatever replaced it.
const MOUNT_HOOKS = [
  ['body > header', { childList: true, subtree: true }],
  ['.execution-rail', { childList: true }],
  ['.editor-panel > .editor-tools', { childList: true }],
  ['.problem-head', { childList: true, subtree: true }],
  ['#results', { childList: true, subtree: true }],
  ['.problem-grid', { childList: true }],
  ['.learn-workbench', { childList: true }]
];

const observedMounts = new Map();
let enhanceJob = 0;

function enhanceNow() {
  enhance();
  attachMountHooks();
}

// One pending pass at a time. A mount can change several times in one frame, so
// the run waits for the page's own render pass to settle.
function scheduleEnhance(delay = 60) {
  if (enhanceJob) return;
  enhanceJob = setTimeout(() => {
    enhanceJob = 0;
    enhanceNow();
  }, delay);
}

function attachMountHooks() {
  if (!('MutationObserver' in window)) return;
  for (const [selector, options] of MOUNT_HOOKS) {
    const node = document.querySelector(selector);
    const attached = observedMounts.get(selector);
    if (attached?.node === node && node?.isConnected) continue;
    attached?.observer.disconnect();
    observedMounts.delete(selector);
    if (!node) continue;
    const observer = new MutationObserver(() => {
      if (!node.isConnected) {
        observer.disconnect();
        observedMounts.delete(selector);
        scheduleEnhance();
        return;
      }
      scheduleEnhance();
    });
    observer.observe(node, options);
    observedMounts.set(selector, { node, observer });
  }
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', enhanceNow, {once: true});
else enhanceNow();

// The header nav, the practice panes and the learn workbench mount after the
// first pass. Four bounded retries cover those mounts without polling.
window.addEventListener('load', () => scheduleEnhance(0), {once: true});
for (const delay of [120, 500, 1400, 2600]) setTimeout(enhanceNow, delay);
