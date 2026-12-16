// Practice and Learn page enhancements. The Playground never downloads this
// module; those pages import it at once from signature.js.
import { createCollapsibleTab } from './collapsible-tab.js';
import { openDocReader } from './doc-reader-loader.js';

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

function hostOf(url) {
  try { return new URL(url, location.href).hostname.replace(/^www\./, ''); }
  catch { return ''; }
}

function docsForLanguage(language) {
  return LANGUAGE_DOCS[String(language || '').toLowerCase()] || LANGUAGE_DOCS.ruby;
}

async function openLanguageDocs(language) {
  const [title, url] = docsForLanguage(language);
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
    mountTo: statement,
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

function enhancePage() {
  addPracticeDocs();
  addPracticeCompare();
  addPracticeBrief();
  addLearnDocs();
}

let responsiveJob = 0;
window.addEventListener('resize', () => {
  clearTimeout(responsiveJob);
  responsiveJob = setTimeout(() => {
    addPracticeBrief();
    addPracticeCompare();
    addPracticeDocs();
  }, 60);
}, { passive: true });

// App code can replace a practice panel when it loads a different problem.
// Watch only those named mounts instead of every DOM change under body.
const MOUNT_HOOKS = [
  ['.problem-head', { childList: true, subtree: true }],
  ['#results', { childList: true, subtree: true }],
  ['.problem-grid', { childList: true }],
  ['.learn-workbench', { childList: true }]
];

const observedMounts = new Map();
let enhanceJob = 0;

function enhanceNow() {
  enhancePage();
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

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', enhanceNow, { once: true });
else enhanceNow();

// The practice panes and the learn workbench may mount after the first pass.
// Four bounded retries cover those mounts without polling.
window.addEventListener('load', () => scheduleEnhance(0), { once: true });
for (const delay of [120, 500, 1400, 2600]) setTimeout(enhanceNow, delay);
