import {mountPaneWidths} from './pane-widths.js';
import {copyText} from './clipboard.js';
// Language Reference UI.
//
// A tree of official documentation on the left, the official page in a
// sandboxed same-origin reader, and a real Codefield editor beside it. Code
// blocks in the docs load into the editor; the curated shelf gives every
// language a runnable starting point.

import {createEditor} from './workspace-editor.js';
import {tokenizers, languages, runProgram} from './languages.js';
import {content} from './content.js';
import {REFERENCE_LANGUAGES, REFERENCE_ORDER, referenceFor} from './reference-docs.js';
import {MANUAL_METHOD_GROUPS, manualFor} from './language-manuals.js';
import {instanceMembers} from './shared-completion.js';
import {methodInfo} from './method-info.js';
import {methodRecordSummary} from './method-record.js';
import {methodReferenceHref, methodReferenceState, parseMethodReferenceHref} from './method-links.js';
import {READING_MODES, READING_MODE_LABELS, readingView} from './method-reading.js';
import {documentationUrl} from './documentation.js';
import {RUST_ATLAS, RUST_ATLAS_STOP_COUNT} from './rust-atlas.js';
import {applyCompilerBaseline, clearCompilerBaseline, revealCompilerNode} from './compiler-baseline-view.js';
import {displayErrorText} from '../src/official-error.js';
import {RUST_ATLAS_COURSE_HREF, RUST_ATLAS_DOC} from './rust-atlas-link.js';
import {REFERENCE_VERSIONS} from './method-validation.js';
import {createReferenceCache, freshnessFor, readableTextFromDocument, snapshotDocumentHtml} from './reference-cache.js';

const $ = selector => document.querySelector(selector);
const storageKey = 'codefield.reference.v1';
const atlasProgressKey = 'codefield.rustAtlas.v1';
const mobileLayoutQuery = '(max-width: 1080px)';
const pageFlowQuery = '(max-width: 1360px)';
const splitLayoutQuery = '(min-width: 600px)';
const params = new URLSearchParams(location.search);
let atlasProgress = {done: {}};
try {
  const raw = JSON.parse(localStorage.getItem(atlasProgressKey) || '{}');
  if (raw && raw.done && typeof raw.done === 'object') {
    for (const [url, value] of Object.entries(raw.done)) if (value === true) atlasProgress.done[url] = true;
  }
} catch {}

function saveAtlasProgress() {
  try { localStorage.setItem(atlasProgressKey, JSON.stringify(atlasProgress)); } catch {}
}

let saved = {language: 'javascript', drafts: {}, pages: {}};
try {
  const raw = JSON.parse(localStorage.getItem(storageKey) || '{}');
  saved = {
    ...saved,
    ...raw,
    drafts: raw.drafts || {},
    pages: raw.pages || {}
  };
} catch {}

const initialLanguage = REFERENCE_ORDER.includes(params.get('language')) ? params.get('language') : saved.language;
let language = initialLanguage;
let page = null;
let editor = null;
let editorObserver = null;
let editorLazyCheck = null;
let readerAvailable = null;
let wiredDoc = null;
let readerTimer = null;
let pageRequest = 0;
let methodFocus = {language: '', doc: '', topic: '', type: '', name: '', scroll: null};
let referenceCache = null;
let readerRetrying = false;

function getReferenceCache() {
  if (referenceCache) return referenceCache;
  let storage = null;
  try { storage = globalThis.localStorage; } catch {}
  referenceCache = createReferenceCache({storage});
  return referenceCache;
}

function referenceVersionFor(id) {
  return REFERENCE_VERSIONS[id] || referenceFor(id || language)?.name || 'Reference version not recorded';
}

function save() {
  saved.language = language;
  try { localStorage.setItem(storageKey, JSON.stringify(saved)); } catch {}
}

function node(tag, className, text) {
  const item = document.createElement(tag);
  if (className) item.className = className;
  if (text !== undefined) item.textContent = text;
  return item;
}

function button(text, className, action) {
  const item = node('button', className, text);
  item.type = 'button';
  item.addEventListener('click', action);
  return item;
}

function manualPages(id) {
  const pages = [
    {title: 'Core language guide', url: 'codefield://manual', kind: 'manual'},
    {title: 'Full method index', url: 'codefield://methods', kind: 'methods'}
  ];
  if (id === 'rust') {
    pages.splice(1, 0, {title: 'The Rust Atlas', url: RUST_ATLAS_DOC, kind: 'atlas'});
  }
  return pages;
}

function manualPage(id, url) {
  return manualPages(id).find(page => page.url === url) || null;
}

function pageInLanguage(id, url) {
  if (!url) return null;
  return manualPage(id, url) || referenceFor(id).groups.flatMap(group => group.pages).find(item => item.url === url) || null;
}

function firstPageFor(id) {
  return manualPages(id)[0];
}

function topicPageFor(languageId, type, info) {
  const pages = referenceFor(languageId).groups.flatMap(group => group.pages);
  const base = String(info?.url || '').split('#')[0];
  if (base && !base.startsWith('codefield://')) {
    const direct = pages.find(item => String(item.url).split('#')[0] === base);
    if (direct) return direct;
  }
  const normalized = String(type || '').replace(/^&/, '').toLowerCase();
  return pages.find(item => {
    try {
      return new URL(item.url).pathname.toLowerCase().endsWith('/' + normalized + '.html');
    } catch {
      return false;
    }
  }) || pages.find(item => String(item.title || '').toLowerCase() === normalized) || pages[0] || null;
}

function firstOfficialPageFor(id) {
  const reference = referenceFor(id);
  return reference.groups[0]?.pages[0] || {title: reference.name, url: reference.official};
}

function starterFor(id) {
  return content[id]?.starter || `// Try an example from the documentation, then change one value.\n`;
}

function setStatus(text) {
  $('#lr-status').textContent = text;
}

function setReaderState(state) {
  const reader = $('#lr-reader');
  if (!reader) return;
  reader.dataset.state = state;
  reader.setAttribute('aria-busy', String(state === 'loading'));
  clearTimeout(readerTimer);
  if (state === 'loading') {
    readerTimer = setTimeout(() => {
      if (reader.dataset.state === 'loading') setStatus('Reader is taking longer than usual…');
    }, 10000);
  }
}

function flashButton(item, label = 'Loaded ✓', succeeded = true) {
  if (!item) return;
  if (!item.dataset.restingLabel) item.dataset.restingLabel = item.textContent;
  item.textContent = label;
  item.classList.toggle('is-done', succeeded);
  clearTimeout(item.feedbackTimer);
  item.feedbackTimer = setTimeout(() => {
    item.textContent = item.dataset.restingLabel;
    item.classList.remove('is-done');
  }, 1600);
}

function scrollToEditor() {
  const target = $('#lr-editor');
  if (!target) return;
  const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  target.scrollIntoView({block: 'nearest', behavior: reduceMotion ? 'auto' : 'smooth'});
}

function showFallback(show) {
  const fallback = $('#lr-fallback');
  const manualVisible = !$('#lr-manual').hidden;
  fallback.hidden = !show || manualVisible;
  $('#lr-frame').hidden = show || manualVisible;
  const badge = $('#lr-reader-badge');
  badge.textContent = manualVisible ? 'field guide' : show ? 'needs local server' : 'ready';
  badge.classList.toggle('is-off', show);
  $('#lr-reader-note').textContent = manualVisible
    ? 'You are reading an original Codefield field guide. Official pages remain one click away in the tree.'
    : show
      ? 'In-page docs need the local server. The tree opens official pages in a new tab; the editor and examples still run.'
      : 'Official pages are read through the local Codefield server so they can sit beside your editor.';
  if (show) document.body.dataset.docTheme = '';
  setReaderState(show ? 'offline' : $('#lr-manual').hidden ? 'ready' : 'manual');
}

function showManual(show) {
  const manual = $('#lr-manual');
  manual.hidden = !show;
  if (show) {
    hideOfflineBanner();
    $('#lr-frame').hidden = true;
    $('#lr-frame').dataset.snapshot = '';
    $('#lr-fallback').hidden = true;
    document.body.dataset.docTheme = '';
    showFallback(false);
  }
}

function ensureOfflineBanner() {
  let banner = $('#lr-offline-banner');
  if (banner) return banner;
  const host = $('#lr-reader');
  banner = node('div', 'lr-offline-banner');
  banner.id = 'lr-offline-banner';
  banner.hidden = true;
  banner.setAttribute('role', 'status');
  banner.setAttribute('aria-live', 'polite');
  host?.append(banner);
  return banner;
}

function hideOfflineBanner() {
  const banner = $('#lr-offline-banner');
  if (!banner) return;
  banner.hidden = true;
  banner.replaceChildren();
  banner.dataset.kind = '';
}

function showCachedSnapshot(next, entry) {
  const frame = $('#lr-frame');
  if (!frame || !entry) return;
  const freshness = entry.freshness || freshnessFor(entry);
  const version = entry.referenceVersion || entry.version || referenceVersionFor(entry.language || language);
  $('#lr-manual').hidden = true;
  showFallback(false);
  frame.hidden = false;
  frame.dataset.snapshot = '1';
  frame.dataset.snapshotStale = freshness.stale ? '1' : '0';
  frame.removeAttribute('src');
  frame.srcdoc = snapshotDocumentHtml(entry, {freshness});
  const banner = ensureOfflineBanner();
  banner.hidden = false;
  banner.dataset.kind = 'snapshot';
  banner.replaceChildren();
  const strong = node('strong', undefined, 'Saved reference page');
  const meta = node('span', 'lr-offline-meta', `${entry.title || 'Official documentation'} · ${version} · ${freshness.staleLabel}`);
  if (freshness.stale) meta.dataset.stale = 'true';
  const retry = button('Retry connection', 'lr-quiet lr-offline-retry', () => { void retryCurrentPage(); });
  retry.type = 'button';
  const original = node('a', 'lr-quiet', 'Open original ↗');
  original.href = entry.url || next?.url || '#';
  original.target = '_blank';
  original.rel = 'noopener noreferrer';
  banner.append(strong, meta, retry, original);
  $('#lr-reader-badge').textContent = 'offline snapshot';
  $('#lr-reader-badge').classList.add('is-off');
  $('#lr-reader-note').textContent = `Showing a saved copy of this official page (${version}). ${freshness.stale ? 'It is stale; reconnect and reload to check the current page.' : 'Reconnect and reload to check for a fresher version.'}`;
  $('#lr-page-title').textContent = entry.title || next?.title || 'Saved reference page';
  setReaderState('offline-snapshot');
  setStatus(freshness.stale ? 'Saved snapshot · stale' : 'Saved snapshot');
}

function showOfflineRecovery(next, {offline = true} = {}) {
  const frame = $('#lr-frame');
  $('#lr-manual').hidden = true;
  showFallback(false);
  if (frame) {
    frame.hidden = true;
    frame.dataset.snapshot = '';
    frame.dataset.snapshotStale = '';
    frame.removeAttribute('srcdoc');
    frame.removeAttribute('src');
  }
  const banner = ensureOfflineBanner();
  banner.hidden = false;
  banner.dataset.kind = 'uncached';
  banner.replaceChildren();
  const strong = node('strong', undefined, offline ? 'This page is not saved offline.' : 'This page could not be opened.');
  const detail = node('p', undefined, offline
    ? 'Connect once to save it for offline reading, or open the original page in a new tab.'
    : 'The in-page reader is unavailable. Try again or open the original page in a new tab.');
  const actions = node('div', 'lr-offline-actions');
  const retry = button('Retry connection', 'lr-primary lr-offline-retry', () => { void retryCurrentPage(); });
  retry.type = 'button';
  const original = node('a', 'lr-quiet', 'Open original ↗');
  original.href = next?.url || '#';
  original.target = '_blank';
  original.rel = 'noopener noreferrer';
  actions.append(retry, original);
  banner.append(strong, detail, actions);
  $('#lr-reader-badge').textContent = 'offline';
  $('#lr-reader-badge').classList.add('is-off');
  $('#lr-reader-note').textContent = offline
    ? 'This page has not been viewed while online, so no offline copy exists yet.'
    : 'The docs reader could not load this page.';
  setReaderState('offline');
  setStatus(offline ? 'Not saved offline' : 'Reader unavailable');
}

async function retryCurrentPage() {
  if (readerRetrying) return;
  readerRetrying = true;
  try {
    readerAvailable = null;
    hideOfflineBanner();
    showFallback(false);
    setReaderState('loading');
    setStatus('Checking the docs reader…');
    const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
    const available = offline ? false : await probeReader();
    if (!page || page.kind) return;
    if (available) {
      await openPage(page, {initial: true, historyMode: 'none', method: methodFocus.name, type: methodFocus.type, scroll: methodFocus.scroll});
      return;
    }
    const cached = getReferenceCache().load(page.url);
    if (cached) showCachedSnapshot(page, cached);
    else showOfflineRecovery(page, {offline: typeof navigator !== 'undefined' && navigator.onLine === false});
  } finally {
    readerRetrying = false;
  }
}

async function probeReader() {
  if (readerAvailable !== null) return readerAvailable;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const response = await fetch('/api/docs?url=' + encodeURIComponent(firstOfficialPageFor(language).url), {
      method: 'HEAD',
      signal: controller.signal
    });
    readerAvailable = response.ok && String(response.headers.get('content-type') || '').includes('text/html');
  } catch {
    readerAvailable = false;
  } finally {
    clearTimeout(timer);
  }
  showFallback(!readerAvailable);
  return readerAvailable;
}

function pageGroups(id){
  return [{title:'Codefield manual',pages:manualPages(id)},...referenceFor(id).groups];
}

function updateJump(root){
  const select=$('#lr-jump');
  const headings=[...root.querySelectorAll('h2,h3')].filter(h=>h.getClientRects().length&&h.textContent.trim());
  select.replaceChildren(new Option('On this page',''));
  for(const [i,h] of headings.entries())select.add(new Option(h.textContent.replaceAll('¶','').trim().slice(0,110),String(i)));
  select.hidden=!headings.length;
  select.onchange=()=>{
    if(!select.value)return;
    const heading=headings[Number(select.value)];
    heading.scrollIntoView({block:'start'});
    heading.tabIndex=-1;
    heading.focus({preventScroll:true});
    select.value='';
  };
}

function renderTree() {
  const tree = $('#lr-tree');
  const restoreFocus = tree.contains(document.activeElement);
  tree.replaceChildren();
  tree.setAttribute('role', 'tree');
  tree.setAttribute('aria-label', 'Documentation pages');
  const search=$('#lr-page-search');
  const terms=search.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const groups=terms.length?[language,...REFERENCE_ORDER.filter(id=>id!==language)].map(id=>{
    const title=referenceFor(id).name;
    const pages=pageGroups(id).flatMap(group=>group.pages.filter(item=>{
      const label=[title,group.title,item.title].join(' ').toLowerCase();
      return terms.every(term=>label.includes(term));
    }));
    return {id,title,pages};
  }).filter(group=>group.pages.length):pageGroups(language);
  const count=$('#lr-count');
  count.hidden=!terms.length;
  count.textContent=groups.length?groups.reduce((sum,g)=>sum+g.pages.length,0)+' pages':'No matches. Try a language or topic.';
  for (const group of groups) {
    const section = node('section', 'lr-group');
    section.setAttribute('role', 'group');
    section.append(node('h2', undefined, group.title));
    const list = node('div', 'lr-page-list');
    for (const item of group.pages) {
      const current=(!group.id||language===group.id)&&page?.url===item.url;
      const choice = button('', 'lr-page' + (current ? ' is-current' : ''), () => {
        search.value='';
        if(group.id&&group.id!==language)refreshLanguage(group.id);
        openPage(item);
      });
      choice.append(node('span', 'lr-page-mark', current ? '●' : '○'), node('span', undefined, item.title));
      choice.title = item.url;
      choice.setAttribute('role', 'treeitem');
      choice.setAttribute('aria-current', current ? 'page' : 'false');
      choice.tabIndex = current ? 0 : -1;
      list.append(choice);
    }
    section.append(list);
    tree.append(section);
  }
  const current = tree.querySelector('.lr-page.is-current');
  if (current) current.tabIndex = 0;
  else {
    const first = tree.querySelector('.lr-page');
    if (first) first.tabIndex = 0;
  }
  if (restoreFocus) requestAnimationFrame(() => tree.querySelector('.lr-page.is-current')?.focus({preventScroll:true}));
}

function renderExamples() {
  const reference = referenceFor(language);
  const list = $('#lr-example-list');
  list.replaceChildren();
  if (!reference.examples.length) {
    list.append(node('p', 'lr-empty', 'The curated shelf is still growing for this language. Use the starter and the documentation blocks above.'));
    return;
  }
  for (const example of reference.examples) {
    const item = button('', 'lr-example', () => {
      loadIntoEditor(example.code, example.title);
      setStatus('Example loaded · press Run');
    });
    item.append(node('strong', undefined, example.title), node('small', undefined, example.caption));
    list.append(item);
  }
}

function wireTreeKeyboard() {
  const tree = $('#lr-tree');
  if (!tree || tree.dataset.keyboard === '1') return;
  tree.dataset.keyboard = '1';
  tree.addEventListener('keydown', event => {
    if (!['ArrowDown', 'ArrowUp', 'ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) return;
    const items = [...tree.querySelectorAll('.lr-page')];
    if (!items.length) return;
    const current = Math.max(0, items.indexOf(document.activeElement));
    let next = current;
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') next = Math.min(items.length - 1, current + 1);
    if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') next = Math.max(0, current - 1);
    if (event.key === 'Home') next = 0;
    if (event.key === 'End') next = items.length - 1;
    event.preventDefault();
    items.forEach((item, index) => { item.tabIndex = index === next ? 0 : -1; });
    items[next].focus();
  });
}

function manualHeading(article, kicker, title, intro) {
  const head = node('header', 'lr-manual-head');
  head.append(node('p', 'lr-manual-kicker', kicker), node('h2', 'lr-manual-title', title));
  if (intro) head.append(node('p', 'lr-manual-intro', intro));
  article.append(head);
}

function atlasLink(text, href) {
  const link = node('a', 'lr-atlas-link', text);
  link.href = href;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  return link;
}

function renderRustAtlas(article) {
  article.classList.add('lr-atlas');
  manualHeading(article, RUST_ATLAS.kicker, RUST_ATLAS.title, RUST_ATLAS.lede);

  const allSteps = RUST_ATLAS.routes.flatMap(route => route.steps.map(step => ({route, step})));
  const stepUrls = new Set(allSteps.map(({step}) => step.url));
  let pruned = false;
  for (const url of Object.keys(atlasProgress.done)) {
    if (!stepUrls.has(url)) {
      delete atlasProgress.done[url];
      pruned = true;
    }
  }
  if (pruned) saveAtlasProgress();
  const scrollBehavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
  const routeDetails = new Map();
  const routeCounts = new Map();
  const stepNodes = new Map();
  const stepButtons = new Map();

  const doneCount = () => allSteps.filter(({step}) => atlasProgress.done[step.url] === true).length;

  function paintStep(entry) {
    const {button, step} = entry;
    const done = atlasProgress.done[step.url] === true;
    button.classList.toggle('is-done', done);
    button.setAttribute('aria-pressed', String(done));
    button.setAttribute('aria-label', `${done ? 'Unmark' : 'Mark'} ${step.title} as done`);
    button.textContent = done ? 'Done ✓' : 'Mark done';
  }

  function setStepDone(step) {
    const next = atlasProgress.done[step.url] !== true;
    if (next) atlasProgress.done[step.url] = true;
    else delete atlasProgress.done[step.url];
    saveAtlasProgress();
    updateAtlasProgress();
    setStatus(next ? `${step.title} marked done` : `${step.title} marked not done`);
  }

  function openRoute(routeId) {
    const details = routeDetails.get(routeId);
    if (!details) return;
    details.open = true;
    if (jumpSelect) jumpSelect.value = routeId;
    details.scrollIntoView({behavior: scrollBehavior, block: 'start'});
    details.querySelector('summary')?.focus({preventScroll: true});
  }

  function updateAtlasProgress() {
    const done = doneCount();
    progressLabel.textContent = `${done} of ${RUST_ATLAS_STOP_COUNT} stops done`;
    progressFill.style.width = `${Math.round((done / RUST_ATLAS_STOP_COUNT) * 100)}%`;
    progressBar.setAttribute('aria-valuenow', String(done));
    reset.hidden = done === 0;
    for (const entry of stepButtons.values()) paintStep(entry);
    for (const route of RUST_ATLAS.routes) {
      const count = route.steps.filter(step => atlasProgress.done[step.url] === true).length;
      const label = routeCounts.get(route.id);
      if (label) label.textContent = `${route.steps.length} stops · ${route.level} · ${count}/${route.steps.length} done`;
    }
    const next = allSteps.find(({step}) => atlasProgress.done[step.url] !== true);
    nextPanel.replaceChildren();
    if (next) {
      const copy = node('div', 'lr-atlas-next-copy');
      copy.append(
        node('span', 'lr-atlas-next-kicker', 'NEXT UP'),
        node('strong', undefined, `${next.route.number} · ${next.step.title}`),
        node('span', 'lr-atlas-next-hint', `${next.route.title} · do the exercise, then mark it done.`)
      );
      const go = button('Jump to stop', 'lr-atlas-next-jump', () => {
        openRoute(next.route.id);
        const item = stepNodes.get(next.step.url);
        if (item) {
          item.scrollIntoView({behavior: scrollBehavior, block: 'center'});
          item.focus({preventScroll: true});
        }
      });
      nextPanel.append(copy, go);
    } else {
      nextPanel.append(node('strong', 'lr-atlas-next-kicker', 'ATLAS COMPLETE'), node('span', 'lr-atlas-next-hint', 'Every stop is marked done. Now build something without a tutorial.'));
    }
  }

  const stats = node('div', 'lr-atlas-stats');
  for (const [value, label] of [
    [String(RUST_ATLAS.routes.length), 'routes'],
    [String(RUST_ATLAS_STOP_COUNT), 'curated stops'],
    ['4 weeks', 'field plan'],
    [String(RUST_ATLAS.drills.length), 'build drills']
  ]) {
    const stat = node('div', 'lr-atlas-stat');
    stat.append(node('strong', undefined, value), node('span', undefined, label));
    stats.append(stat);
  }
  article.append(stats);

  const how = node('div', 'lr-atlas-how');
  for (const [heading, copy] of [
    ['Pick a route.', 'Choose by what you want to build, not by how much you can read.'],
    ['Do the exercise.', 'A stop is finished when you can explain the idea and do its task without the tab.'],
    ['Log the stop.', 'Mark it done when the exercise is done; the next nudge follows your progress.']
  ]) {
    const point = node('p');
    point.append(node('strong', undefined, heading), document.createTextNode(copy));
    how.append(point);
  }

  const progressPanel = node('section', 'lr-atlas-progress');
  const progressTop = node('div', 'lr-atlas-progress-top');
  const progressCopy = node('div', 'lr-atlas-progress-copy');
  const progressLabel = node('strong', 'lr-atlas-progress-label', `0 of ${RUST_ATLAS_STOP_COUNT} stops done`);
  progressLabel.id = 'lr-atlas-progress-label';
  progressLabel.setAttribute('role', 'status');
  progressLabel.setAttribute('aria-live', 'polite');
  const progressHint = node('span', 'lr-atlas-progress-hint', 'Saved in this browser. Mark a stop done when you can do its exercise without the tab.');
  const reset = button('Reset progress', 'lr-atlas-reset', () => {
    if (!window.confirm('Reset all Rust Atlas progress in this browser?')) return;
    atlasProgress = {done: {}};
    try { localStorage.removeItem(atlasProgressKey); } catch {}
    updateAtlasProgress();
    setStatus('Atlas progress reset');
  });
  reset.setAttribute('aria-label', 'Reset Rust Atlas progress');
  reset.hidden = true;
  progressCopy.append(progressLabel, progressHint);
  progressTop.append(progressCopy, reset);
  const progressBar = node('div', 'lr-atlas-bar');
  progressBar.setAttribute('role', 'progressbar');
  progressBar.setAttribute('aria-labelledby', 'lr-atlas-progress-label');
  progressBar.setAttribute('aria-valuemin', '0');
  progressBar.setAttribute('aria-valuemax', String(RUST_ATLAS_STOP_COUNT));
  const progressFill = node('i');
  progressBar.append(progressFill);
  progressPanel.append(progressTop, progressBar);
  const nextPanel = node('div', 'lr-atlas-next');
  nextPanel.setAttribute('aria-live', 'polite');
  article.append(how, progressPanel, nextPanel);

  const routeList = node('div', 'lr-atlas-routes');
  for (const [index, route] of RUST_ATLAS.routes.entries()) {
    const details = document.createElement('details');
    details.className = 'lr-atlas-route';
    details.id = `atlas-route-${route.id}`;
    details.open = index === 0;
    routeDetails.set(route.id, details);
    const summary = document.createElement('summary');
    const number = node('span', 'lr-atlas-route-number', route.number);
    const title = node('h3', 'lr-atlas-route-title');
    const routeCount = node('small', 'lr-atlas-route-count', `${route.steps.length} stops · ${route.level} · 0/${route.steps.length} done`);
    routeCounts.set(route.id, routeCount);
    title.append(node('strong', undefined, route.title), routeCount);
    summary.append(number, title);
    details.append(summary);

    const body = node('div', 'lr-atlas-route-body');
    body.append(node('p', 'lr-atlas-route-summary', route.summary));
    const steps = node('ol', 'lr-atlas-steps');
    for (const [stepIndex, step] of route.steps.entries()) {
      const item = node('li', 'lr-atlas-step');
      const copy = node('div', 'lr-atlas-step-copy');
      const host = new URL(step.url).hostname.replace(/^www\./, '');
      copy.append(node('p', 'lr-atlas-step-kicker', `${String(stepIndex + 1).padStart(2, '0')} · ${step.kind} · ${host}`));
      const heading = node('h4', 'lr-atlas-step-title');
      heading.append(atlasLink(step.title + ' ↗', step.url));
      copy.append(heading, node('p', 'lr-atlas-note', step.note));
      const task = node('p', 'lr-atlas-do');
      task.append(node('strong', undefined, 'Do this. '), document.createTextNode(step.exercise));
      copy.append(task);
      item.tabIndex = -1;
      stepNodes.set(step.url, item);
      const actions = node('div', 'lr-atlas-step-actions');
      if (new URL(step.url).hostname === 'doc.rust-lang.org') {
        const read = button('Read here', 'lr-atlas-read', () => {
          openPage({title: step.title, url: step.url});
          setStatus('Reading official docs');
        });
        read.setAttribute('aria-label', `Read ${step.title} in Codefield`);
        actions.append(read);
      }
      const done = button('Mark done', 'lr-atlas-done', () => setStepDone(step));
      const entry = {button: done, step};
      stepButtons.set(step.url, entry);
      paintStep(entry);
      actions.append(done);
      item.append(copy, actions);
      steps.append(item);
    }
    body.append(steps);

    const foot = node('div', 'lr-atlas-route-foot');
    foot.append(node('p', 'lr-atlas-outcome', route.outcome));
    const example = route.example ? referenceFor('rust').examples.find(item => item.title === route.example) : null;
    if (example) {
      const load = button(`Load “${example.title}”`, 'lr-manual-load', () => {
        loadIntoEditor(example.code, example.title, load);
        setStatus('Atlas example loaded · press Run');
      });
      foot.append(load);
    }
    body.append(foot);
    details.append(body);
    routeList.append(details);
  }

  const controls = node('div', 'lr-atlas-controls');
  const controlsLabel = node('span', 'lr-atlas-controls-label', 'Jump to');
  const jumps = node('nav', 'lr-atlas-jumps');
  jumps.setAttribute('aria-label', 'Rust Atlas routes');
  for (const route of RUST_ATLAS.routes) {
    const jump = button(`${route.number} ${route.title}`, 'lr-atlas-jump', () => openRoute(route.id));
    jump.title = route.summary;
    jumps.append(jump);
  }
  const jumpSelect = document.createElement('select');
  jumpSelect.className = 'lr-atlas-jump-select';
  jumpSelect.setAttribute('aria-label', 'Jump to a Rust Atlas route');
  for (const route of RUST_ATLAS.routes) {
    const option = document.createElement('option');
    option.value = route.id;
    option.textContent = `${route.number} ${route.title}`;
    jumpSelect.append(option);
  }
  jumpSelect.value = RUST_ATLAS.routes[0].id;
  jumpSelect.addEventListener('change', () => openRoute(jumpSelect.value));
  const controlTools = node('div', 'lr-atlas-control-tools');
  const expandAll = button('Expand all', 'lr-atlas-control', () => {
    for (const details of routeDetails.values()) details.open = true;
  });
  const collapseAll = button('Collapse all', 'lr-atlas-control', () => {
    for (const details of routeDetails.values()) details.open = false;
  });
  controlTools.append(expandAll, collapseAll);
  controls.append(controlsLabel, jumps, jumpSelect, controlTools);
  article.append(controls, routeList);
  updateAtlasProgress();

  const plan = node('section', 'lr-atlas-plan');
  const planTitle = node('h3', 'lr-atlas-section-title', 'A four-week field plan');
  planTitle.id = 'lr-atlas-plan-title';
  plan.append(planTitle);
  plan.append(node('p', 'lr-atlas-section-copy', 'Weeks are a pace, not a deadline. The build is the point: each week ends with something another person can run, read, or review.'));
  const table = node('table', 'lr-atlas-table');
  table.setAttribute('aria-labelledby', 'lr-atlas-plan-title');
  const head = node('thead');
  const headRow = node('tr');
  for (const label of ['Week', 'Focus', 'Read', 'Build', 'Proof']) {
    const header = node('th', undefined, label);
    header.scope = 'col';
    headRow.append(header);
  }
  head.append(headRow);
  const body = node('tbody');
  for (const week of RUST_ATLAS.plan) {
    const row = node('tr');
    for (const [label, value] of [['Week', week.week], ['Focus', week.focus], ['Read', week.read], ['Build', week.build], ['Proof', week.proof]]) {
      const cell = node('td', undefined, value);
      cell.dataset.label = label;
      row.append(cell);
    }
    body.append(row);
  }
  table.append(head, body);
  const tableWrap = node('div', 'lr-atlas-table-wrap');
  tableWrap.append(table);
  plan.append(tableWrap);
  article.append(plan);

  const drills = node('section', 'lr-atlas-drills-section');
  drills.append(node('h3', 'lr-atlas-section-title', 'Six builds that teach more than another chapter'));
  drills.append(node('p', 'lr-atlas-section-copy', 'These are deliberately underspecified. The constraints are the lesson; the proof is how you know you are done.'));
  const drillGrid = node('div', 'lr-atlas-drills');
  for (const drill of RUST_ATLAS.drills) {
    const card = node('article', 'lr-atlas-drill');
    card.append(node('p', 'lr-atlas-drill-tier', drill.tier), node('h4', undefined, drill.title), node('p', 'lr-atlas-drill-brief', drill.brief));
    const rules = node('ul', 'lr-atlas-drill-rules');
    for (const rule of drill.rules) rules.append(node('li', undefined, rule));
    card.append(rules);
    const proof = node('p', 'lr-atlas-drill-proof');
    proof.append(node('strong', undefined, 'Done when. '), document.createTextNode(drill.proof));
    card.append(proof);
    drillGrid.append(card);
  }
  drills.append(drillGrid);
  article.append(drills);

  const cta = node('div', 'lr-atlas-cta');
  const deepPath = node('a', 'lr-primary', 'Open Rust: The Deep Path');
  deepPath.href = RUST_ATLAS_COURSE_HREF;
  const practice = node('a', 'lr-quiet', 'Practice Rust');
  practice.href = './problems-v2.html?language=rust';
  const backToTop = node('a', 'lr-quiet lr-atlas-top', 'Back to top ↑');
  backToTop.href = '#lr-main-content';
  cta.append(deepPath, practice, backToTop);
  article.append(cta);
  article.append(node('p', 'lr-manual-foot', 'The atlas is original Codefield curation and commentary. Every linked book, course, and documentation page belongs to its authors; the official source remains the authority.'));
}

function renderManual(page) {
  const host = $('#lr-manual');
  const manual = manualFor(language);
  const reference = referenceFor(language);
  host.replaceChildren();
  host.scrollTop = 0;
  const article = node('article', 'lr-manual-article');
  if (page.kind === 'atlas') {
    renderRustAtlas(article);
  } else if (page.kind === 'methods') {
    renderMethodIndex(article);
  } else {
    manualHeading(article, 'CODEFIELD FIELD GUIDE · ' + reference.name.toUpperCase(), manual.title, manual.intro);
    const factsList = node('dl', 'lr-manual-facts');
    for (const fact of manual.facts || []) {
      factsList.append(node('dt', undefined, fact.label), node('dd', undefined, fact.value));
    }
    article.append(factsList);
    for (const [index, item] of manual.sections.entries()) {
      const section = node('section', 'lr-manual-section');
      section.id = 'lr-manual-section-' + (index + 1);
      section.append(node('p', 'lr-manual-number', String(index + 1).padStart(2, '0')), node('h3', undefined, item.title));
      if (item.lead) section.append(node('p', undefined, item.lead));
      if (item.points?.length) {
        const list = node('ul', 'lr-manual-points');
        for (const point of item.points) list.append(node('li', undefined, point));
        section.append(list);
      }
      if (item.code) {
        const codeWrap = node('div', 'lr-manual-code');
        const pre = node('pre');
        const code = node('code', undefined, item.code);
        pre.append(code);
        const load = button('Load into editor', 'lr-manual-load', () => {
          loadIntoEditor(item.code, item.title, load);
          setStatus('Field-guide example loaded');
        });
        const copy = button('Copy', 'lr-manual-copy', async () => {
          const copied = await copyText(item.code);
          setStatus(copied ? 'Field-guide example copied' : 'Copy failed — select the code manually');
          flashButton(copy, copied ? 'Copied ✓' : 'Try again', copied);
        });
        const actions = node('div', 'lr-manual-code-actions');
        actions.append(load, copy);
        codeWrap.append(pre, actions);
        section.append(codeWrap);
      }
      article.append(section);
    }
    const methodLink = button('Open the full method index', 'lr-manual-method-link', () => {
      openPage(manualPages(language).find(item => item.kind === 'methods'));
    });
    article.append(methodLink);
    article.append(node('p', 'lr-manual-foot', 'This field guide is original Codefield material. The official pages in the tree remain the authority for exact signatures and edge cases.'));
  }
  host.append(article);
  updateJump(host);
}

function renderMethodIndex(article) {
  const reference = referenceFor(language);
  const groups = MANUAL_METHOD_GROUPS[language] || [];
  const rows = [];
  for (const group of groups) {
    const names = [...new Set(instanceMembers(language, group.type))].sort((a, b) => a.localeCompare(b));
    const methods = names.map(name => ({name, info: methodInfo(language, group.type, name, null)})).filter(entry => entry.name);
    if (methods.length) rows.push({...group, methods});
  }
  const total = rows.reduce((sum, group) => sum + group.methods.length, 0);
  const functionLanguage = ['c', 'go', 'elixir'].includes(language);
  const callableKind = language === 'c' ? 'C standard-library functions' : language === 'go' ? 'Go functions and package callables' : language === 'elixir' ? 'Elixir functions and module callables' : 'instance methods';
  manualHeading(article, 'CODEFIELD METHOD INDEX · ' + reference.name.toUpperCase(), reference.name + (functionLanguage ? ' callable catalogue' : ' method catalogue') + ', in one place', callableKind[0].toUpperCase() + callableKind.slice(1) + ' from the local ' + reference.name + ' catalogue, with their call shape and a plain-language summary. Expand a type, or filter the index. Static helpers and interchangeable aliases stay on the official reference, which is the final authority.');
  const tools = node('div', 'lr-manual-tools');
  const filter = document.createElement('input');
  filter.type = 'search';
  filter.placeholder = 'Filter ' + total + ' entries…';
  filter.setAttribute('aria-label', 'Filter method catalogue');
  filter.autocomplete = 'off';
  const count = node('span', 'lr-manual-count', total + ' entries · ' + rows.length + ' types');
  count.setAttribute('role', 'status');
  count.setAttribute('aria-live', 'polite');
  const clear = button('Clear', 'lr-manual-clear', () => {
    filter.value = '';
    applyFilter();
    filter.focus();
  });
  clear.hidden = true;
  clear.setAttribute('aria-label', 'Clear method filter');
  tools.append(filter, clear, count);
  article.append(tools);
  if (!rows.length) {
    article.append(node('p', 'lr-empty', 'No local method catalogue is available for this language yet. Use the official pages in the tree.'));
    return;
  }
  const groupNodes = [];
  for (const [index, group] of rows.entries()) {
    const details = document.createElement('details');
    details.className = 'lr-method-group';
    details.open = index === 0;
    details.dataset.group = group.label.toLowerCase();
    const summary = document.createElement('summary');
    summary.append(node('span', undefined, group.label), node('small', undefined, group.methods.length + (functionLanguage ? ' callables' : ' methods')));
    details.append(summary);
    const table = node('div', 'lr-method-table');
    for (const method of group.methods) {
      const row = node('div', 'lr-method-row');
      row.dataset.method = method.name;
      row.dataset.type = group.type;
      const name = node('code', 'lr-method-name', method.name);
      const signature = node('code', 'lr-method-signature', method.info.signature || group.type + '.' + method.name);
      const copy = node('div', 'lr-method-copy');
      copy.append(node('p', undefined, method.info.description || 'Open the official reference for this method.'));
      const record = document.createElement('details');
      record.className = 'lr-method-record';
      const recordSummary = document.createElement('summary');
      recordSummary.textContent = 'Record';
      const recordList = document.createElement('dl');
      recordList.className = 'lr-method-record-fields';
      for (const item of methodRecordSummary(method.info)) {
        const term = document.createElement('dt');
        term.textContent = item.label;
        const detail = document.createElement('dd');
        detail.dataset.field = item.field;
        detail.textContent = item.value;
        recordList.append(term, detail);
      }
      record.append(recordSummary, recordList);
      copy.append(record);
      const topicPage = topicPageFor(language, group.type, method.info);
      const readingTopic = topicPage ? {title: topicPage.title, url: topicPage.url} : null;
      const readingBox = node('div', 'lr-method-reading');
      readingBox.dataset.topic = readingTopic?.url || '';
      const readingControls = node('div', 'lr-method-reading-modes');
      readingControls.setAttribute('role', 'group');
      readingControls.setAttribute('aria-label', `Reading mode for ${method.name}`);
      const readingText = node('p', 'lr-method-reading-text');
      const readingSource = node('a', 'lr-method-reading-source');
      readingSource.target = '_blank';
      readingSource.rel = 'noopener noreferrer';
      readingSource.hidden = true;
      const readingButtons = [];
      function applyReading(mode) {
        const view = readingView({method: {...method.info, name: method.name, receiver: group.type}, mode, topic: readingTopic});
        readingText.textContent = view.text;
        readingBox.dataset.mode = view.mode;
        readingBox.dataset.retainedTopic = String(view.retainedTopic);
        readingBox.dataset.external = String(view.external);
        for (const [id, modeButton] of readingButtons) modeButton.setAttribute('aria-pressed', String(id === view.mode));
        const link = view.externalLinks[0] || null;
        if (link) {
          readingSource.href = link.url;
          readingSource.textContent = `External source ↗ ${link.label}`;
          readingSource.dataset.external = 'true';
          readingSource.setAttribute('aria-label', `External source: ${link.label}`);
          readingSource.hidden = false;
        } else {
          readingSource.hidden = true;
          readingSource.dataset.external = 'false';
          readingSource.textContent = '';
          readingSource.removeAttribute?.('href');
        }
      }
      for (const id of READING_MODES) {
        const modeButton = button(READING_MODE_LABELS[id], 'lr-method-reading-mode', () => applyReading(id));
        modeButton.type = 'button';
        modeButton.dataset.mode = id;
        readingButtons.push([id, modeButton]);
        readingControls.append(modeButton);
      }
      applyReading('summary');
      readingBox.append(readingControls, readingText, readingSource);
      copy.append(readingBox);
      const validation = method.info.validation;
      if (validation?.validated) {
        const badge = node('p', 'lr-method-validation', `Validated · ${validation.referenceVersion} · checked ${validation.checkedAt} · example ${validation.exampleRuntime}`);
        badge.dataset.primaryUrl = validation.primaryUrl;
        copy.append(badge);
      }
      if (topicPage) {
        const topicLink = document.createElement('a');
        topicLink.className = 'lr-method-topic';
        topicLink.href = methodReferenceHref({language, type: group.type, name: method.name, doc: topicPage.url});
        topicLink.textContent = 'Open full topic';
        topicLink.setAttribute('aria-label', `Open the full ${group.label} topic for ${method.name}`);
        topicLink.addEventListener('click', event => {
          if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
          event.preventDefault();
          openPage(topicPage, {method: method.name, type: group.type, scroll: Math.max(0, Math.round(window.scrollY))});
        });
        copy.append(topicLink);
      }
      const link = document.createElement('a');
      link.className = 'lr-method-source';
      link.href = method.info.url || documentationUrl(language, group.type, method.name);
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.setAttribute('aria-label', `Open ${group.label}.${method.name} in the official reference`);
      link.textContent = 'Official ↗';
      row.append(name, signature, copy, link);
      const recordSearch = methodRecordSummary(method.info).map(item => item.value).join(' ');
      row.dataset.search = (group.label + ' ' + method.name + ' ' + method.info.signature + ' ' + method.info.description + ' ' + recordSearch).toLowerCase();
      table.append(row);
    }
    details.append(table);
    article.append(details);
    groupNodes.push(details);
  }
  const empty = node('p', 'lr-empty', 'No method matches that filter.');
  empty.hidden = true;
  article.append(empty);
  function applyFilter() {
    const query = filter.value.trim().toLowerCase();
    let visible = 0;
    for (const group of groupNodes) {
      let groupVisible = 0;
      for (const row of group.querySelectorAll('.lr-method-row')) {
        const match = !query || row.dataset.search.includes(query);
        row.hidden = !match;
        if (match) groupVisible++;
      }
      group.hidden = groupVisible === 0;
      visible += groupVisible;
      if (query && groupVisible) group.open = true;
    }
    count.textContent = query ? visible + ' matching entries' : total + ' entries · ' + rows.length + ' types';
    empty.hidden = visible !== 0;
    clear.hidden = !filter.value;
  }
  const requestedMethod = methodFocus.name || (language === initialLanguage ? params.get('method') : '');
  const requestedType = methodFocus.type || (language === initialLanguage ? params.get('type') : '');
  if (requestedMethod) {
    filter.value = requestedMethod;
    applyFilter();
    const rows = [...article.querySelectorAll('.lr-method-row')];
    const targetRow = rows.find(row => row.dataset.method === requestedMethod && (!requestedType || row.dataset.type === requestedType))
      || rows.find(row => row.dataset.method === requestedMethod);
    if (targetRow) {
      targetRow.classList.add('is-target');
      const groupDetails = targetRow.closest('details');
      if (groupDetails) groupDetails.open = true;
      const scrollY = methodFocus.scroll;
      requestAnimationFrame(() => requestAnimationFrame(() => {
        if (Number.isFinite(scrollY) && scrollY !== null) window.scrollTo({top: scrollY, behavior: 'auto'});
        else targetRow.scrollIntoView({block: 'center'});
        targetRow.tabIndex = -1;
        targetRow.focus({preventScroll: true});
      }));
    }
  }
  filter.addEventListener('input', applyFilter);
  filter.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !filter.value) return;
    filter.value = '';
    applyFilter();
    event.preventDefault();
  });
  article.append(node('p', 'lr-manual-foot', 'The index is generated from the same catalogue as editor completion. Runtime-only methods may appear in the editor after the language worker starts.'));
}

function updateToolbar() {
  if (!page) return;
  const local = Boolean(page.kind);
  $('#lr-page-title').textContent = page.title;
  $('#lr-original').href = local ? '#' : page.url;
  $('#lr-original').hidden = local;
  if ($('#lr-fallback-open')) $('#lr-fallback-open').href = local ? '#' : page.url;
  $('#lr-page-kicker').textContent = local
    ? `CODEFIELD FIELD GUIDE · ${referenceFor(language).name.toUpperCase()}`
    : `OFFICIAL DOCUMENTATION · ${referenceFor(language).name.toUpperCase()}`;
  const mobileLanguage = $('#lr-mobile-lang');
  if (mobileLanguage) mobileLanguage.textContent = referenceFor(language).name;
}

function frameUrl(target) {
  return '/api/docs?url=' + encodeURIComponent(target.url);
}

async function openPage(next, {initial = false, historyMode = 'push', method = '', type = '', scroll = null} = {}) {
  if (!next) return;
  $('#lr-jump').hidden=true;
  const request = ++pageRequest;
  const previousScrollY = Math.max(0, Math.round(window.scrollY));
  page = next;
  document.body.dataset.referenceMode = next.kind === 'atlas' ? 'atlas' : '';
  const target = methodReferenceState({language, doc: next.url, type, name: method, scroll});
  methodFocus = target;
  if (window.matchMedia(pageFlowQuery).matches) {
    const resetScroll = () => window.scrollTo({top: 0, behavior: 'auto'});
    if (document.body.style.position === 'fixed') requestAnimationFrame(resetScroll);
    else resetScroll();
  }
  saved.pages[language] = next.url;
  save();
  renderTree();
  updateToolbar();
  const url = new URL(location.href);
  url.searchParams.set('language', language);
  url.searchParams.set('doc', next.url);
  if (target.name) {
    url.searchParams.set('method', target.name);
    if (target.type) url.searchParams.set('type', target.type);
    else url.searchParams.delete('type');
    if (target.scroll !== null) url.searchParams.set('scroll', String(target.scroll));
    else url.searchParams.delete('scroll');
  } else {
    url.searchParams.delete('method');
    url.searchParams.delete('type');
    url.searchParams.delete('scroll');
  }
  if (historyMode === 'push') {
    try {
      history.replaceState({...(history.state || {}), scrollY: previousScrollY}, '', location.href);
    } catch {}
  }
  if (historyMode !== 'none') {
    const action = initial || historyMode === 'replace' || url.toString() === location.href ? 'replaceState' : 'pushState';
    const state = {method: target.name, type: target.type, scroll: target.scroll};
    if (target.scroll !== null) state.scrollY = target.scroll;
    history[action](state, '', url);
  }
  document.title = `${next.title} — Codefield reference`;

  if (next.kind) {
    showManual(true);
    renderManual(next);
    setStatus('Local field guide');
    if (target.scroll !== null && next.kind !== 'methods') {
      requestAnimationFrame(() => window.scrollTo({top: target.scroll, behavior: 'auto'}));
    }
    return;
  }
  showManual(false);
  const cached = getReferenceCache().load(next.url);
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    if (cached) showCachedSnapshot(next, cached);
    else showOfflineRecovery(next, {offline: true});
    return;
  }
  const available = await probeReader();
  if (request !== pageRequest) return;
  if (!available) {
    if (cached) showCachedSnapshot(next, cached);
    else showOfflineRecovery(next, {offline: true});
    return;
  }
  hideOfflineBanner();
  showFallback(false);
  const frame = $('#lr-frame');
  frame.hidden = false;
  frame.dataset.snapshot = '';
  frame.removeAttribute('srcdoc');
  frame.removeAttribute('src');
  setReaderState('loading');
  setStatus('Reading…');
  frame.src = frameUrl(next);
  if (target.scroll !== null) requestAnimationFrame(() => window.scrollTo({top: target.scroll, behavior: 'auto'}));
}

function wireFrame() {
  const frame = $('#lr-frame');
  let doc;
  try { doc = frame.contentDocument; } catch { return; }
  if (!doc?.body) return;
  setReaderState('ready');
  if (doc === wiredDoc) return;
  wiredDoc = doc;
  if (frame.dataset.snapshot === '1' || doc.body.dataset.offlineSnapshot === '1') {
    setReaderState('offline-snapshot');
    setStatus(frame.dataset.snapshotStale === '1' ? 'Saved snapshot · stale' : 'Saved snapshot');
    return;
  }
  if(!page?.kind)updateJump(doc);
  document.body.dataset.docTheme = doc.body.dataset.theme || '';
  const heading = doc.querySelector('h1');
  const headingText = heading?.textContent?.replace(/¶/g, '').replace(/\s+/g, ' ').trim().slice(0, 140) || '';
  if (headingText) $('#lr-page-title').textContent = headingText;
  const original = doc.body.dataset.sourceUrl || doc.querySelector('.doc-source-footer a')?.getAttribute('href') || '';
  if (/^https:\/\//.test(original)) {
    page = {title: headingText || page?.title || 'Official documentation', url: original};
    saved.pages[language] = original;
    save();
    updateToolbar();
    document.title = `${page.title} — Codefield reference`;
  }
  if (page && !page.kind && /^https?:\/\//i.test(String(page.url || '')) && frame.dataset.snapshot !== '1') {
    const snapshotText = readableTextFromDocument(doc);
    if (snapshotText) {
      try {
        getReferenceCache().save({
          url: page.url,
          language,
          title: page.title || headingText || 'Official documentation',
          text: snapshotText,
          version: referenceVersionFor(language),
          referenceVersion: referenceVersionFor(language)
        });
      } catch {}
    }
  }
  if (doc.body.dataset.cfWired === '1') return;
  doc.body.dataset.cfWired = '1';
  doc.addEventListener('click', event => {
    const pre = event.target.closest?.('pre');
    if (!pre) return;
    const code = pre.innerText || '';
    if (!code.trim()) return;
    event.preventDefault();
    if (code.length > 12000) {
      setStatus('That block is too large for the editor');
      return;
    }
    loadIntoEditor(code, 'From the docs');
    setStatus('Docs block loaded · press Run');
    scrollToEditor();
  });
  setReaderState('ready');
  setStatus('Official page');
}

function disconnectEditorObserver() {
  editorObserver?.disconnect();
  editorObserver = null;
  if (editorLazyCheck) {
    window.removeEventListener('scroll', editorLazyCheck);
    window.removeEventListener('resize', editorLazyCheck);
    editorLazyCheck = null;
  }
}

function resetOutput(text = 'Output appears here.') {
  const output = $('#lr-output');
  if (!output) return;
  clearCompilerBaseline(output);
  output.textContent = text;
  output.classList.remove('is-error');
  editor?.clearErrorLine?.();
}

function mountEditor() {
  disconnectEditorObserver();
  editor?.destroy();
  // A language or page change invalidates both the output and any rustc line
  // mark. Remove them together so an old diagnostic cannot follow new code.
  resetOutput();
  const host = $('#lr-editor');
  const reference = referenceFor(language);
  $('#lr-lang-label').textContent = languages[language] || reference.name;
  $('#lr-run-note').textContent = ['javascript', 'python', 'ruby'].includes(language)
    ? 'Runs locally in a fresh worker. Edit the example before running it; the worker is not a security sandbox.'
    : language === 'elixir'
      ? 'Elixir execution is unavailable here. Editing and the official docs still work.'
      : 'For Rust, C, C++ and Go, pressing Run uses a local toolchain when one is installed. Other compiled languages send this code to the public execution service when Run is pressed. Do not run anything private.';
  editor = createEditor(host, {ctrlEnter:'run',
    language,
    surface: 'documentation',
    onOptionalMount(){
      const files=$('.lr-workbench > .file-manager-trigger');
      if(files)$('.lr-workbench-head').append(files);
    },
    value: saved.drafts[language] ?? starterFor(language),
    label: `${reference.name} reference editor`,
    tokenize: tokenizers[language],
    autoIndent: true,
    modelOpen: true,
    onChange: value => {
      saved.drafts[language] = value;
      save();
    }
  });
}

function mountEditorWhenNeeded() {
  if (editor) return;
  if (window.matchMedia(splitLayoutQuery).matches || !('IntersectionObserver' in window)) {
    mountEditor();
    return;
  }
  const workbench = document.querySelector('.lr-workbench');
  if (!workbench) {
    mountEditor();
    return;
  }
  disconnectEditorObserver();
  editorObserver = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    mountEditor();
  }, {rootMargin: '600px 0px'});
  editorObserver.observe(workbench);
  const check = () => {
    if (editor) return;
    if (workbench.getBoundingClientRect().top < window.innerHeight + 600) mountEditor();
  };
  editorLazyCheck = check;
  window.addEventListener('scroll', check, {passive: true});
  window.addEventListener('resize', check, {passive: true});
  check();
}

function loadIntoEditor(code, label = 'Example', sourceButton = null) {
  if (!editor) mountEditor();
  if (!editor) return;
  resetOutput();
  editor.setValue(String(code || ''));
  saved.drafts[language] = editor.getValue();
  save();
  if (sourceButton) flashButton(sourceButton);
  setStatus(`${label} loaded`);
  editor.focus?.();
}

function loadStarter() {
  loadIntoEditor(starterFor(language), 'Starter', $('#lr-load-starter'));
  setStatus('Starter loaded · press Run');
}

function clearOutput() {
  resetOutput();
  setStatus('Output cleared');
}

async function run() {
  if (!editor) mountEditor();
  if (!editor) return;
  const buttonRun = $('#lr-run');
  if(buttonRun.disabled)return;
  const runningEditor=editor,source=editor.getValue();
  const output = $('#lr-output');
  buttonRun.disabled = true;
  clearCompilerBaseline(output);
  editor.clearErrorLine?.();
  output.textContent = 'Running…';
  setStatus('Running…');
  let result;
  try {
    result = await runProgram(language, editor.getValue());
  } catch (error) {
    result = {ok: false, error: error.message, output: ''};
  }
  buttonRun.disabled = false;
  if(editor!==runningEditor)return;
  if(editor.getValue()!==source){resetOutput('Code changed. Run again for the latest result.');setStatus('Code changed');return}
  if (result.ok) {
    output.textContent = [result.output, result.value && result.value !== 'undefined' ? `⇒ ${result.value}` : ''].filter(Boolean).join('\n') || '(no output)';
  } else {
    const baseline = applyCompilerBaseline(output, result, language);
    if (!baseline) output.textContent = [displayErrorText(result) || result.error, result.output].filter(Boolean).join('\n') || 'The program failed.';
    if (baseline?.line) editor.showErrorLine?.(baseline.line);
  }
  output.classList.toggle('is-error', !result.ok);
  setStatus(result.ok ? 'Finished' : 'Run failed');
  revealCompilerNode(output);
}

function setupMobileRail() {
  const rail = $('#lr-rail');
  const toggle = $('#lr-mobile-browse');
  const close = $('#lr-rail-close');
  const backdrop = $('#lr-rail-backdrop');
  const content = $('.lr-main');
  if (!rail || !toggle || !close || !backdrop || !content) return;
  document.documentElement.classList.add('lr-mobile-nav-ready');
  const siteHeader = document.querySelector('header.top');
  const setHeaderHeight = () => {
    if (!siteHeader) return;
    const height = Math.round(siteHeader.getBoundingClientRect().height);
    if (height > 0) document.documentElement.style.setProperty('--lr-header-h', `${height}px`);
  };
  setHeaderHeight();
  if (siteHeader && 'ResizeObserver' in window) new ResizeObserver(setHeaderHeight).observe(siteHeader);
  if (document.fonts?.ready) document.fonts.ready.then(setHeaderHeight).catch(() => {});
  const phone = window.matchMedia(mobileLayoutQuery);
  const isPhone = () => window.innerWidth <= 1080;
  let open = false;
  let lastPhone = isPhone();
  let lockedScrollY = null;
  const lockScroll = () => {
    if (lockedScrollY !== null) return;
    lockedScrollY = window.scrollY;
    document.body.style.position = 'fixed';
    document.body.style.top = `-${lockedScrollY}px`;
    document.body.style.width = '100%';
  };
  const unlockScroll = () => {
    if (lockedScrollY === null) return;
    const y = lockedScrollY;
    lockedScrollY = null;
    document.body.style.position = '';
    document.body.style.top = '';
    document.body.style.width = '';
    window.scrollTo(0, y);
  };

  function setOpen(next, {restoreFocus = false} = {}) {
    open = Boolean(next) && isPhone();
    document.documentElement.classList.toggle('lr-rail-open', open);
    document.body.classList.toggle('lr-rail-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    backdrop.hidden = !open;
    content.inert = open;
    const siteHeader = document.querySelector('header.top');
    if (siteHeader) siteHeader.inert = open;
    rail.inert = isPhone() && !open;
    if (isPhone()) rail.setAttribute('aria-hidden', String(!open));
    else rail.removeAttribute('aria-hidden');
    if (open) {
      lockScroll();
      const focusClose = () => {
        if (open && !rail.contains(document.activeElement)) close.focus({preventScroll: true});
      };
      focusClose();
      requestAnimationFrame(focusClose);
      window.setTimeout(focusClose, 60);
    } else {
      unlockScroll();
      if (restoreFocus) toggle.focus({preventScroll: true});
    }
  }

  function sync() {
    lastPhone = isPhone();
    if (!lastPhone) {
      open = false;
      document.documentElement.classList.remove('lr-rail-open');
      document.body.classList.remove('lr-rail-open');
      toggle.setAttribute('aria-expanded', 'false');
      backdrop.hidden = true;
      content.inert = false;
      const siteHeader = document.querySelector('header.top');
      if (siteHeader) siteHeader.inert = false;
      rail.inert = false;
      rail.removeAttribute('aria-hidden');
      unlockScroll();
      return;
    }
    setOpen(open);
  }

  toggle.addEventListener('click', () => setOpen(!open, {restoreFocus: true}));
  close.addEventListener('click', () => setOpen(false, {restoreFocus: true}));
  backdrop.addEventListener('click', () => setOpen(false, {restoreFocus: true}));
  document.addEventListener('keydown', event => {
    if (!open) return;
    if (event.key === 'Escape') {
      setOpen(false, {restoreFocus: true});
      return;
    }
    if (event.key !== 'Tab') return;
    const items = [...rail.querySelectorAll('a[href], button:not([disabled]), select:not([disabled]), input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')].filter(element => element.getClientRects().length);
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (event.shiftKey && (document.activeElement === first || !rail.contains(document.activeElement))) {
      event.preventDefault();
      last.focus({preventScroll: true});
    } else if (!event.shiftKey && (document.activeElement === last || !rail.contains(document.activeElement))) {
      event.preventDefault();
      first.focus({preventScroll: true});
    }
  });
  $('#lr-tree')?.addEventListener('click', event => {
    if (event.target.closest?.('a, .lr-page') && open) setOpen(false, {restoreFocus: true});
  });
  $('#lr-language')?.addEventListener('change', () => {
    if (open) setOpen(false, {restoreFocus: true});
  });
  $('#lr-example-list')?.addEventListener('click', event => {
    if (event.target.closest?.('.lr-example') && open) setOpen(false, {restoreFocus: true});
  });
  const syncIfBreakpointChanged = () => {
    if (isPhone() === lastPhone) return;
    sync();
  };
  if (phone.addEventListener) phone.addEventListener('change', sync);
  else phone.addListener(sync);
  let resizeFrame = 0;
  window.addEventListener('resize', () => {
    if (resizeFrame) return;
    resizeFrame = requestAnimationFrame(() => {
      resizeFrame = 0;
      setHeaderHeight();
      sync();
      if (!editor && window.matchMedia(splitLayoutQuery).matches) mountEditor();
    });
  }, {passive: true});
  window.visualViewport?.addEventListener('resize', syncIfBreakpointChanged);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) syncIfBreakpointChanged(); });
  window.addEventListener('pageshow', syncIfBreakpointChanged);
  if ('ResizeObserver' in window) new ResizeObserver(syncIfBreakpointChanged).observe(document.documentElement);
  sync();
}

function refreshLanguage(next) {
  if (!REFERENCE_ORDER.includes(next) || next === language) return;
  $('#lr-page-search').value='';
  language = next;
  saved.language = next;
  save();
  const picker = $('#lr-language');
  if (picker) picker.value = next;
  $('#lr-blurb').textContent = referenceFor(next).blurb;
  page = pageInLanguage(next, saved.pages[next]) || firstPageFor(next);
  renderTree();
  renderExamples();
  updateToolbar();
  if (editor) mountEditor();
}

function setLanguage(next) {
  if (!REFERENCE_ORDER.includes(next) || next === language) return;
  refreshLanguage(next);
  openPage(page, {historyMode: 'push'});
}

function applyLocation(event) {
  const current = new URL(location.href);
  const requested = current.searchParams.get('language');
  const nextLanguage = REFERENCE_ORDER.includes(requested) ? requested : language;
  if (nextLanguage !== language) refreshLanguage(nextLanguage);
  const parsed = parseMethodReferenceHref(location.href);
  const nextPage = pageInLanguage(nextLanguage, current.searchParams.get('doc')) || firstPageFor(nextLanguage);
  page = nextPage;
  const state = event && typeof event === 'object' ? event.state : null;
  const scroll = parsed.scroll !== null ? parsed.scroll : (state && Number.isFinite(state.scrollY) ? state.scrollY : null);
  openPage(nextPage, {initial: true, historyMode: 'none', method: parsed.name, type: parsed.type, scroll});
}

function buildLanguagePicker() {
  const select = $('#lr-language');
  select.replaceChildren();
  for (const id of REFERENCE_ORDER) {
    const option = document.createElement('option');
    option.value = id;
    option.textContent = REFERENCE_LANGUAGES[id].name;
    select.append(option);
  }
  select.value = language;
  select.addEventListener('change', () => setLanguage(select.value));
}

function boot() {
  setupMobileRail();
  try { if ('scrollRestoration' in history) history.scrollRestoration = 'manual'; } catch {}
  buildLanguagePicker();
  mountPaneWidths($('.lr-grid'),[$('.lr-reader'),$('.lr-workbench')],[365,340],['Resize reader and editor'],'reference',1081);
  const search=$('#lr-page-search');
  search.oninput=renderTree;
  search.onkeydown=e=>{
    if(e.isComposing)return;
    if(e.key==='ArrowDown'||e.key==='Enter'){
      e.preventDefault();
      const first=$('#lr-tree .lr-page');
      if(e.key==='Enter')first?.click();
      else first?.focus();
    }
    if(e.key==='Escape'&&search.value){
      e.preventDefault();e.stopPropagation();search.value='';renderTree();
    }
  };
  const jumpEditor=$('#lr-to-editor');
  const workbench=$('.lr-workbench');
  const atEditor=()=>workbench.getBoundingClientRect().top<innerHeight*.45;
  const syncJump=()=>{
    const label=atEditor()?'Reader ↑':'Editor ↓';
    if(jumpEditor.textContent!==label)jumpEditor.textContent=label;
  };
  jumpEditor.onclick=()=>{
    if(atEditor()){
      $('#lr-reader').scrollIntoView({block:'start'});
      const reader=page.kind?$('#lr-manual'):$('#lr-frame');
      reader.focus({preventScroll:true});
    }else{
      if(!editor)mountEditor();
      workbench.scrollIntoView({block:'start'});
      editor?.focus();
    }
  };
  window.addEventListener('scroll',syncJump,{passive:true});
  window.addEventListener('resize',syncJump,{passive:true});
  syncJump();
  const reference = referenceFor(language);
  $('#lr-blurb').textContent = reference.blurb;
  const initialTarget = parseMethodReferenceHref(location.href);
  page = pageInLanguage(language, params.get('doc')) || pageInLanguage(language, saved.pages[language]) || firstPageFor(language);
  renderTree();
  renderExamples();
  updateToolbar();
  showFallback(false);
  if (page.kind) {
    openPage(page, {initial: true, historyMode: 'replace', method: initialTarget.name, type: initialTarget.type, scroll: initialTarget.scroll});
  }
  mountEditorWhenNeeded();
  $('#lr-frame').addEventListener('load', () => {
    const frame = $('#lr-frame');
    if (frame.hidden) return;
    if (frame.dataset.snapshot !== '1' && !frame.getAttribute('src')) return;
    setReaderState('ready');
    wireFrame();
  });
  wireTreeKeyboard();
  $('#lr-run').addEventListener('click', run);
  $('#lr-load-starter').addEventListener('click', loadStarter);
  $('#lr-clear-output').addEventListener('click', clearOutput);
  $('#lr-retry-reader').addEventListener('click', () => { void retryCurrentPage(); });
  $('#lr-reload').addEventListener('click', () => {
    if (page.kind) {
      renderManual(page);
      setStatus('Field guide refreshed');
      return;
    }
    if (readerAvailable === false || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
      void retryCurrentPage();
      return;
    }
    hideOfflineBanner();
    setReaderState('loading');
    setStatus('Reloading…');
    $('#lr-frame').src = frameUrl(page) + '&t=' + Date.now();
  });
  window.addEventListener('offline', () => {
    if (!page || page.kind) return;
    const cached = getReferenceCache().load(page.url);
    if (cached) showCachedSnapshot(page, cached);
    else showOfflineRecovery(page, {offline: true});
  });
  window.addEventListener('online', () => {
    readerAvailable = null;
    if (page && !page.kind) void retryCurrentPage();
  });
  window.addEventListener('popstate', applyLocation);
  document.addEventListener('keydown', event => {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter' && event.target.closest?.('#lr-editor')) {
      event.preventDefault();
      run();
    }
  });
  if (!page.kind && typeof navigator !== 'undefined' && navigator.onLine === false) {
    openPage(page, {initial: true, historyMode: 'replace', method: initialTarget.name, type: initialTarget.type, scroll: initialTarget.scroll});
  } else {
    probeReader().then(available => {
      if (!available) {
        if (!page.kind && getReferenceCache().load(page.url)) {
          openPage(page, {initial: true, historyMode: 'replace', method: initialTarget.name, type: initialTarget.type, scroll: initialTarget.scroll});
          return;
        }
        setStatus('Reader offline');
        showFallback(true);
        return;
      }
      if (!page.kind) openPage(page, {initial: true, historyMode: 'replace', method: initialTarget.name, type: initialTarget.type, scroll: initialTarget.scroll});
    });
  }
}

boot();
