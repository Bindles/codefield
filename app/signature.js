// Codefield signature layer ------------------------------------------------
// One small, cached stylesheet plus the behaviours the design needs: named
// viewport tiers, a compact execution rail, and an in-app documentation reader
// from every official-reference link. Nothing here changes a page's content;
// it only makes the same workspace readable at every size.

import { openDocReader } from './doc-reader-loader.js';

const STYLESHEET = new URL('./signature.css?v=20261211-3', import.meta.url);
const LYRA_STYLESHEET = new URL('./lyra.css?v=20261213-2', import.meta.url);
const PAGE = (location.pathname.split('/').pop() || 'index.html').replace(/\.html$/, '') || 'index';
document.documentElement.dataset.sigPage = PAGE;

// The Playground's hashed core link already contains this sheet and lyra.css.
// Pages that opt out of core keep their own route sheets and skip both.
const preloaded = Boolean(document.querySelector('link[data-core-sources],link[data-sources*="signature.css"]'));
const coreOff = document.body?.dataset.core === 'off';

if (!preloaded && !coreOff) {
  const signature = document.createElement('link');
  signature.rel = 'stylesheet';
  signature.href = STYLESHEET.href;
  const lyra = document.createElement('link');
  lyra.rel = 'stylesheet';
  lyra.href = LYRA_STYLESHEET.href;
  document.head.append(signature, lyra);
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
  const phone = typeof window !== 'undefined' && window.matchMedia?.('(max-width: 759px)').matches;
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
    const requestedRun=id==='run';
    if (!panes.some(([paneId]) => paneId === id)) id = 'result';
    rail.dataset.sigActive = id;
    // On a phone the same rail holds the live result and the method explorer.
    // Check the width here, not only at load, so a resized window still opens
    // Methods instead of leaving the tab pointing at a hidden pane.
    const phoneNow = window.matchMedia?.('(max-width: 1099px)').matches;
    if (phoneNow) {
      rail.classList.toggle('is-phone-methods', id === 'methods');
      // The Live tab means the live result. Reset the inner drawer too, because
      // it may still be showing Run & atlas from an earlier visit.
      if (id === 'result' && !requestedRun) rail.querySelector('.live-preview-tabs [data-drawer="auto"]')?.click();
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
    const ids = [...tabs.querySelectorAll('button')].filter(tab=>tab.getClientRects().length).map(tab=>tab.dataset.sigTarget);
    if(!ids.length)return;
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
  addPageLabel();
}

// App code can replace a rail or panel when it loads a different workspace,
// and the shared header mounts its nav after the first pass. Watch only those
// named mounts instead of every DOM change under body. A mount that leaves the
// page is released, and the next pass attaches to whatever replaced it.
const MOUNT_HOOKS = [
  ['body > header', { childList: true, subtree: true }],
  ['.execution-rail', { childList: true }],
  ['.editor-panel > .editor-tools', { childList: true }]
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

if (!coreOff) {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', enhanceNow, {once: true});
  else enhanceNow();

  // The header nav and editor tools mount after the first pass. Four bounded
  // retries cover those mounts without polling.
  window.addEventListener('load', () => scheduleEnhance(0), {once: true});
  for (const delay of [120, 500, 1400, 2600]) setTimeout(enhanceNow, delay);
}

// Practice and Learn enhancements are page-local. Load them only on those
// pages so the Playground does not carry their code.
let pageLayerPromise = null;
function loadPageLayer() {
  pageLayerPromise ??= import('./nav-lazy-pages.js').catch(() => { pageLayerPromise = null; });
  return pageLayerPromise;
}
if (document.body.classList.contains('practice-page') || document.body.classList.contains('learn-page')) {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', loadPageLayer, { once: true });
  else loadPageLayer();
}
