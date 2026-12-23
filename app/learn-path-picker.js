// Shared Learn path picker. Learn creates one with its live progress and lesson
// handler; other pages open the same dialog through the header Paths entry.
import {
  learnTracks, learnLessons, learnLessonHref, completedLessonSet, filterLearnPath, rankFor, resolveActiveLessonId
} from './learn-catalog.js';
import { loadLazyStylesheet } from './lazy-stylesheet.js';
import { learnCatalogSnapshot } from './learner-state-migrate.js';

const RUST_ATLAS_ADDRESS = 'https://doc.rust-lang.org/book/';
let sharedPicker = null;

function loadPathPickerStyles() {
  return loadLazyStylesheet(new URL('./learn-path-picker.css', import.meta.url).href, 'learnPathPicker');
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function createDialog() {
  const dialog = element('dialog', 'path-modal');
  dialog.id = 'path-modal';
  dialog.setAttribute('aria-labelledby', 'path-modal-title');
  dialog.innerHTML = `
    <div class="path-modal-shell">
      <header class="path-modal-head">
        <div>
          <p class="eyebrow">YOUR MAP</p>
          <h2 id="path-modal-title">Learning path</h2>
          <p id="track-summary">Loading lessons…</p>
        </div>
        <button id="path-close" class="path-close" type="button" aria-label="Close learning path">✕</button>
      </header>
      <div class="path-search-row" role="search">
        <input id="path-search" type="search" placeholder="Search lessons or tracks" aria-label="Search lessons or tracks" autocomplete="off" aria-controls="track-list">
        <span id="path-search-count" class="path-search-count" role="status" aria-live="polite"></span>
      </div>
      <div class="path-modal-body">
        <aside class="track-panel" aria-label="Curriculum">
          <div class="track-head">
            <div class="progress-meter" role="progressbar" aria-label="Lesson progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" id="learn-meter-modal"><i id="learn-progress-modal" style="width:0%"></i></div>
            <p id="learn-progress-label" class="track-progress-label"></p>
            <p class="spark-meter" aria-live="polite"><span class="spark-dot" aria-hidden="true">✦</span> <strong id="learn-xp">0</strong> sparks <span class="spark-sep">·</span> <strong id="learn-combo">x0</strong> combo <span class="spark-sep">·</span> <strong id="learn-loot">0</strong> loot <span class="spark-sep">·</span> <strong id="learn-rank" class="spark-rank">Curious</strong></p>
          </div>
          <div class="track-scroll" id="track-list"></div>
          <div id="path-search-empty" class="path-search-empty" role="status" hidden>No lessons match that search.</div>
        </aside>
      </div>
    </div>`;
  return dialog;
}

/**
 * Create a Learn path picker.
 * - tracks/lessons default to the shared Learn catalog.
 * - onSelect(lesson, track) overrides the default link to Learn.
 * - isComplete(lessonId) and getProgress() let Learn pass live state.
 */
export function createLearnPathPicker({
  tracks = learnTracks,
  lessons = learnLessons,
  storage = globalThis.localStorage,
  isComplete = null,
  activeLessonId = null,
  getProgress = () => null,
  renderEmpty = null,
  onSelect = null,
  onOpen = () => {},
  resources = true,
  mount = true
} = {}) {
  if (typeof document === 'undefined') throw new Error('The path picker needs a document.');
  let dialog = mount ? document.querySelector('#path-modal') : null;
  if (!dialog) {
    dialog = createDialog();
    if (mount) {
      document.body.append(dialog);
      // Warm the shared stylesheet while the hidden dialog waits, so the first
      // open on Learn has no unstyled frame.
      loadPathPickerStyles();
    }
  }
  const byId = new Map((lessons || []).map(lesson => [lesson.id, lesson]));
  const trackById = new Map((tracks || []).map(track => [track.id, track]));
  const list = dialog.querySelector('#track-list');
  const search = dialog.querySelector('#path-search');
  const count = dialog.querySelector('#path-search-count');
  const empty = dialog.querySelector('#path-search-empty');
  const closeButton = dialog.querySelector('#path-close');
  let rendered = false;
  let lastQuery = '';

  function currentActiveId() {
    if (typeof activeLessonId === 'function') return String(activeLessonId() || '');
    return resolveActiveLessonId({ lessons, localStorage: storage });
  }

  function syncActiveLinks() {
    if (!list) return;
    const id = currentActiveId();
    for (const link of list.querySelectorAll('.lesson-link[data-lesson-id]')) {
      link.setAttribute('aria-current', String(link.dataset.lessonId === id));
    }
  }

  function doneSet() {
    if (typeof isComplete === 'function') {
      return id => Boolean(isComplete(id));
    }
    return completedLessonSet(storage);
  }

  function currentProgress() {
    const live = typeof getProgress === 'function' ? getProgress() : null;
    if (live && typeof live === 'object') return live;
    return learnCatalogSnapshot(storage).progress;
  }

  function lessonButton(lesson, track, done) {
    const button = element('button', 'lesson-link');
    button.type = 'button';
    button.setAttribute('aria-current', String(lesson.id === currentActiveId()));
    button.title = lesson.title;
    button.dataset.lessonId = lesson.id;
    button.dataset.search = [track?.title, lesson.title, lesson.summary].filter(Boolean).join(' ').toLowerCase();
    const dot = element('span', 'lesson-dot' + (done(lesson.id) ? ' done' : ''));
    const label = element('span', '', lesson.title);
    const minutes = element('small', '', `${lesson.minutes || 0}m`);
    button.append(dot, label, minutes);
    button.addEventListener('click', () => {
      close();
      if (typeof onSelect === 'function') onSelect(lesson, track);
      else location.href = learnLessonHref(lesson, track);
    });
    return button;
  }

  function renderList() {
    if (!list) return;
    const done = doneSet();
    const isDone = typeof done === 'function' ? done : id => done.has(id);
    list.replaceChildren();
    for (const { track, lessons: trackLessons } of filterLearnPath(tracks, lessons, lastQuery)) {
      const group = element('div', 'track-group');
      const heading = element('h3');
      const title = element('span', '', track.title);
      const headingCount = element('em', '', `${(track.lessonIds || []).filter(id => isDone(id)).length}/${track.lessonIds?.length || 0}`);
      heading.append(title, headingCount);
      group.dataset.trackSearch = track.title.toLowerCase();
      group.append(heading);
      for (const lesson of trackLessons) group.append(lessonButton(lesson, track, isDone));
      list.append(group);
    }
    if (resources) {
      const group = element('div', 'track-group rust-resources');
      if (lastQuery) group.hidden = true;
      const heading = element('h3');
      heading.innerHTML = '<span>Rust resources</span><em>Atlas</em>';
      const atlas = element('a', 'lesson-link rust-atlas-track-link');
      atlas.href = RUST_ATLAS_ADDRESS;
      atlas.target = '_blank';
      atlas.rel = 'noopener';
      atlas.setAttribute('aria-label', 'Open The Rust Atlas');
      atlas.append(
        element('span', 'lesson-dot'),
        element('span', '', 'The Rust Atlas'),
        element('small', '', '↗')
      );
      group.append(heading, atlas);
      list.append(group);
    }
    rendered = true;
    applyFilter();
  }

  function applyFilter() {
    if (!list) return;
    const term = String(lastQuery || '').trim().toLowerCase();
    let visible = 0;
    for (const group of list.querySelectorAll('.track-group')) {
      const links = [...group.querySelectorAll('.lesson-link[data-search]')];
      if (!links.length) {
        group.hidden = Boolean(term);
        continue;
      }
      let matches = 0;
      for (const link of links) {
        const match = !term || link.dataset.search.includes(term);
        link.hidden = !match;
        if (match) matches += 1;
      }
      group.hidden = Boolean(term) && !matches;
      visible += matches;
    }
    if (count) count.textContent = term ? `${visible} lesson${visible === 1 ? '' : 's'}` : '';
    const show = Boolean(term) && visible === 0;
    if (empty) {
      empty.hidden = !show;
      if (show && empty.dataset.statusText !== term) {
        empty.dataset.statusText = term;
        if (typeof renderEmpty === 'function') renderEmpty(empty, term);
        else empty.textContent = 'No lessons match that search.';
      } else if (!show) {
        delete empty.dataset.statusText;
      }
    }
  }

  function refresh() {
    if (rendered) renderList();
    updateSummary();
  }

  function updateSummary() {
    const currentId = currentActiveId();
    const activeLesson = currentId ? byId.get(currentId) : null;
    const activeTrack = activeLesson ? trackById.get(activeLesson.track) : null;
    const done = doneSet();
    const isDone = id => (typeof done === 'function' ? done(id) : done.has(id));
    const trackLabel = activeTrack ? activeTrack.title.replace(/^The\s+/, '').replace(/\s+path$/i, '') : '';
    const trackLessons = activeTrack ? (activeTrack.lessonIds || []).map(id => byId.get(id)).filter(Boolean) : [];
    const scoped = trackLessons.length ? trackLessons : lessons;
    const doneScoped = scoped.filter(lesson => isDone(lesson.id)).length;
    const totalScoped = scoped.length;
    const doneGlobal = lessons.filter(lesson => isDone(lesson.id)).length;
    const percent = totalScoped ? Math.round((doneScoped / totalScoped) * 100) : 0;
    const bar = dialog.querySelector('#learn-progress-modal');
    const meter = dialog.querySelector('#learn-meter-modal');
    if (bar) bar.style.width = `${percent}%`;
    if (meter) {
      meter.setAttribute('aria-valuenow', String(percent));
      meter.setAttribute('aria-label', activeTrack ? `Progress in ${activeTrack.title}` : 'Lesson progress');
    }
    const label = dialog.querySelector('#learn-progress-label');
    if (label) label.textContent = activeTrack
      ? `${doneScoped} of ${totalScoped} lessons in ${trackLabel}`
      : `${doneGlobal} of ${lessons.length} lessons complete`;
    const summary = dialog.querySelector('#track-summary');
    if (summary) summary.textContent = activeTrack
      ? `${activeTrack.title} · ${doneGlobal} of ${lessons.length} lessons overall`
      : `${doneGlobal} of ${lessons.length} lessons across ${tracks.length} tracks`;
    const progress = currentProgress() || {};
    const xp = Math.max(0, Number(progress.xp) || 0);
    const combo = Math.max(0, Number(progress.combo) || 0);
    const loot = Object.values(progress.labs || {}).filter(lab => lab?.passed).length;
    const xpNode = dialog.querySelector('#learn-xp');
    const comboNode = dialog.querySelector('#learn-combo');
    const lootNode = dialog.querySelector('#learn-loot');
    const rankNode = dialog.querySelector('#learn-rank');
    if (xpNode) xpNode.textContent = String(xp);
    if (comboNode) comboNode.textContent = `x${combo}`;
    if (lootNode) lootNode.textContent = String(loot);
    if (rankNode) rankNode.textContent = rankFor(xp).name;
  }

  function filter(query) {
    lastQuery = String(query ?? '');
    if (search && search.value !== lastQuery) search.value = lastQuery;
    if (!rendered) renderList();
    else applyFilter();
  }

  function ensureRendered() {
    if (!rendered) renderList();
    updateSummary();
  }

  function open() {
    loadPathPickerStyles();
    lastQuery = '';
    if (search) search.value = '';
    ensureRendered();
    syncActiveLinks();
    applyFilter();
    updateSummary();
    onOpen();
    if (typeof dialog.showModal === 'function') {
      if (!dialog.open) dialog.showModal();
    } else dialog.setAttribute('open', '');
    setTimeout(() => {
      const body = dialog.querySelector('.path-modal-body');
      const current = dialog.querySelector('.lesson-link[aria-current="true"]');
      if (!body || !current) return;
      const bodyRect = body.getBoundingClientRect();
      const currentRect = current.getBoundingClientRect();
      if (bodyRect.height) body.scrollTop += currentRect.top - (bodyRect.top + bodyRect.height / 2);
    }, 30);
    if (search && matchMedia('(min-width: 760px) and (min-height: 520px)').matches) {
      setTimeout(() => search.focus({ preventScroll: true }), 80);
    }
  }

  function close() {
    if (dialog.open) dialog.close();
    else dialog.removeAttribute('open');
  }

  function bindTrigger(trigger) {
    const button = typeof trigger === 'string' ? document.querySelector(trigger) : trigger;
    button?.addEventListener('click', open);
    return button;
  }

  closeButton?.addEventListener('click', close);
  dialog.addEventListener('click', event => { if (event.target === dialog) close(); });
  search?.addEventListener('input', () => filter(search.value));
  search?.addEventListener('keydown', event => {
    if (event.key === 'Escape' && search.value) {
      event.preventDefault();
      search.value = '';
      filter('');
      return;
    }
    if (event.key === 'Enter') {
      ensureRendered();
      const first = [...dialog.querySelectorAll('#track-list .lesson-link')].find(link => !link.hidden && !link.closest('.track-group')?.hidden);
      if (first) {
        event.preventDefault();
        first.click();
      }
    }
  });

  const picker = {
    element: dialog,
    open,
    close,
    filter,
    refresh,
    updateSummary,
    ensureRendered,
    bindTrigger,
    isOpen: () => dialog.open,
    isRendered: () => rendered
  };
  // Learn registers its live picker here, so the Search quick link and every
  // later Paths entry reuse the same instance and callbacks.
  if (mount) sharedPicker = picker;
  return picker;
}

/** Open the shared picker from another page. Loads the catalog module lazily. */
export async function openLearnPathPicker() {
  await loadPathPickerStyles();
  if (!sharedPicker) sharedPicker = createLearnPathPicker();
  sharedPicker.open();
  return sharedPicker;
}
