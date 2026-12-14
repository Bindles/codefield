import {mountWorkspaceRail} from './workspace-rail.js';
// Unified header and navigation.
//
// Every routed page mounts the same board-style header: brand, grouped nav,
// the app attribute inspector, and the page's own coach control when it has
// one. The Script Board itself already owns this chrome, so it only gets the
// navigation.

import './signature.js';

// Brain adds a button, a stylesheet and a nudge watcher. None of it is needed
// to paint or navigate; load it after the page is interactive.
let brainPromise = null;
function loadBrain() {
  if (!brainPromise) brainPromise = import('./brain.js').catch(() => { brainPromise = null; });
  return brainPromise;
}
function scheduleBrain() {
  if ('requestIdleCallback' in window) requestIdleCallback(loadBrain, {timeout: 2000});
  else setTimeout(loadBrain, 800);
}
if (document.readyState === 'complete') scheduleBrain();
else addEventListener('load', scheduleBrain, {once: true});


// The display dialog is not needed for first paint. Load it on intent. The
// shell enhancement layer owns visible controls. Its fixed 1.8 s fallback is
// gone; idle-capable browsers keep the idle start because it measured better
// first-click latency than an immediate import.
let displaySetupPromise;
const loadDisplaySetup = () => (displaySetupPromise ??= import('./display-setup.js'));
let motionPromise;
let motionLoaded = false;
const loadMotionMode = () => (motionPromise ??= import('./motion-mode.js'));
let enhancementPromise;
function loadEnhancements() {
  enhancementPromise ??= import('./core-foundation.js').catch(() => {});
  return enhancementPromise;
}
// The visual Program Board has no code editor, lesson tools, or editor review
// strip. Its two enhancement sheets are large, so skip that whole layer here.
// A page opts out with data-core="off" instead of matching its class name.
if (document.body.dataset.core !== 'off') {
  if ('requestIdleCallback' in window) {
    requestIdleCallback(() => loadEnhancements(), {timeout: 2500});
  } else {
    // Browsers without an idle callback start the layer at once.
    setTimeout(loadEnhancements, 0);
  }
}

const path = location.pathname.split('/').pop() || 'index.html';

const GROUPS = [
  ['Playground', './index.html', ['index.html']],
  ['Learn', './learn.html', ['learn.html', 'learn-v2.html', 'first-problem.html', 'beginner.html']],
  ['Books', './book-studio.html', ['book-studio.html']],
  ['Web Lab', './web-lab.html', ['web-lab.html']],
  ['Practice', './problems-v2.html?mode=problem', ['problems-v2.html', 'practice.html']],
  ['Programs', './problem-trails.html', ['problem-trails.html', 'learning-paths.html', 'skill-explorer.html']],
  ['Board', './script-board.html', ['script-board.html']],
  ['Program Board', './program-board.html', ['program-board.html']],
  ['Voice', './voice.html', ['voice.html']]
];

// Only unique destinations live here. Group links above already cover the
// canonical Playground, Learn, Practice, Programs, Board, and Voice routes.
const DESTINATIONS = [
  ['Learning Lab', './learning-lab.html'],
  ['Bug Hunt', './bug-hunt.html'],
  ['Languages & runtimes', '#runtimes'],
  ['Language reference', './language-reference.html'],
  ['UI history', './ui-history.html'],
  ['Delivery board', './delivery-board.html'],
  ['Rustlings, compared', './rustlings.html'],
  ['Files', './projects.html'],
  ['Algorithm Studio', './algorithm.html'],
  ['Visual Studio', './visualization.html'],
  ['Ruby Trail', './ruby-trail.html'],
  ['Original challenges', './original-track.html'],
  ['The Forge Line', './learn.html?lesson=forge-line-keeper-lamp'],
  ['Problem Maker', './problem-maker.html'],
  ['Content Pack Maker', './content-pack-maker.html'],
  ['Phase One demo', './demo.html'],
  ['Offline playground', './offline.html']
];

function link(name, href, current) {
  const item = document.createElement('a');
  item.href = href;
  item.textContent = name;
  if (current) item.setAttribute('aria-current', 'page');
  return item;
}

function buildNav() {
  const nav = document.createElement('nav');
  nav.className = 'unified-nav';
  nav.setAttribute('aria-label', 'Main navigation');
  const links = document.createElement('div');
  links.className = 'unified-links';
  for (const [name, href, pages] of GROUPS) {
    links.append(link(name, href, pages.includes(path)));
  }
  const scene = link('Scene Lab', './scene-lab.html', path === 'scene-lab.html');
  scene.className = 'scene-link';
  links.append(scene);
  nav.append(links);
  const more = document.createElement('details');
  more.className = 'unified-more';
  const summary = document.createElement('summary');
  summary.textContent = 'More';
  more.append(summary);
  const menu = document.createElement('div');
  // On a narrow rail the group links can overflow. Repeat them in More so no
  // primary destination is reachable only by discovering a horizontal swipe.
  const menuGroups = document.createElement('div');
  menuGroups.className = 'unified-more-groups';
  for (const [name, href, pages] of GROUPS) {
    menuGroups.append(link(name, href, pages.includes(path)));
  }
  // Display setup is an action, not a destination, so it sits above the
  // navigation list and never participates in the current-page state.
  const display = document.createElement('button');
  display.type = 'button';
  display.className = 'unified-more-display';
  display.title = 'Configure a second monitor (Alt + Shift + M)';
  display.innerHTML = '<span class="unified-more-display-icon" aria-hidden="true">▣</span><span>Second display</span><kbd>Alt ⇧ M</kbd>';
  display.onclick = async () => {
    more.open = false;
    const { openDisplaySettings } = await loadDisplaySetup();
    openDisplaySettings();
  };
  // Warm the dialog stylesheet on intent so the first open never flashes
  // unstyled markup.
  const warm = () => loadDisplaySetup().then(module => module.preloadDisplayStyles()).catch(() => {});
  display.addEventListener('pointerenter', warm, {once: true});
  display.addEventListener('focus', warm, {once: true});
  menu.append(display);
  for (const item of Array.from(links.children)) {
    if (['Books','Web Lab','Program Board','Voice'].includes(item.textContent) && !item.hasAttribute('aria-current')) {
      menu.append(item);
    }
  }
  // Only repeat destinations which remain on the primary rail.
  for (const item of Array.from(menuGroups.children)) {
    if (menu.querySelector('a[href="' + item.getAttribute('href') + '"]')) item.remove();
  }
  menuGroups.append(scene.cloneNode(true));
  const divider = document.createElement('div');
  divider.className = 'unified-more-divider';
  divider.setAttribute('aria-hidden', 'true');
  menu.append(divider);
  for (const [name, href] of DESTINATIONS) {
    const page = href.split('?')[0].replace('./', '');
    menu.append(link(name, href, page === path));
  }
  menu.append(menuGroups);
  addMenuSearch(more, menu);
  if (DESTINATIONS.some(([, href]) => href.replace('./', '') === path)) {
    summary.classList.add('is-current');
    summary.setAttribute('aria-label', 'More, current page');
  }
  more.append(menu);
  nav.append(more);
  return nav;
}

// Include the current page’s destinations. Only filter this menu, never the primary navigation.
function addMenuSearch(more, menu) {
  const search = document.createElement('input');
  search.type = 'search';
  search.placeholder = 'Find a workspace…';
  search.className = 'workspace-search';
  search.setAttribute('aria-label', 'Find a workspace');
  const empty = document.createElement('p');
  empty.className = 'workspace-search-empty';
  empty.textContent = 'No matching workspaces';
  empty.setAttribute('role', 'status');
  empty.hidden = true;
  menu.prepend(search, empty);
  function filter() {
    const value = search.value.trim().toLowerCase();
    menu.classList.toggle('is-searching', Boolean(value));
    let count = 0;
    for (const item of menu.querySelectorAll('a,button')) {
      const match = item.textContent.toLowerCase().includes(value);
      item.classList.toggle('is-filtered-out', !match);
      if (match && item.getClientRects().length) count++;
    }
    empty.hidden = !value || count > 0;
  }
  search.addEventListener('input', filter);
  search.addEventListener('keydown', event => {
    if (event.key !== 'Enter' && event.key !== 'ArrowDown') return;
    const first = Array.from(menu.querySelectorAll('a,button')).find(item => item.getClientRects().length);
    if (!first) return;
    event.preventDefault();
    if (event.key === 'Enter' && search.value.trim()) first.click();
    else first.focus();
  });
  more.addEventListener('toggle', () => {
    if (!more.open) {
      search.value = '';
      filter();
    } else if (matchMedia('(min-width: 901px)').matches) {
      menu.scrollTop = 0;
      search.focus({preventScroll:true});
    }
  });
}

function ensureBrand(header) {
  let brand = header.querySelector(':scope > a.brand')
    || header.querySelector(':scope > a[href$="index.html"]')
    || header.querySelector(':scope > a');
  if (!brand) {
    brand = document.createElement('a');
    brand.href = './index.html';
    header.prepend(brand);
  }
  brand.classList.add('brand');
  brand.setAttribute('aria-label', 'Codefield home');
  let icon = brand.querySelector('.brand-icon');
  if (!icon) {
    icon = document.createElement('span');
    icon.className = 'brand-icon';
    icon.setAttribute('aria-hidden', 'true');
  }
  icon.textContent = '';
  brand.replaceChildren(icon, document.createTextNode('Codefield'));
}

function mountSkipLink() {
  if (document.querySelector('.skip-link')) return;
  const main = document.querySelector('main');
  if (!main) return;
  if (!main.id) main.id = 'main';
  const skip = document.createElement('a');
  skip.className = 'skip-link';
  skip.href = '#main';
  skip.textContent = 'Skip to content';
  skip.addEventListener('click', () => {
    main.tabIndex = -1;
    requestAnimationFrame(() => main.focus({preventScroll: true}));
  });
  document.body.prepend(skip);
}

function mount() {
  document.documentElement.dataset.boardUi = 'on';
  document.documentElement.dataset.page = path;
  mountSkipLink();
  let header = document.querySelector('body > header');
  if (!header) {
    header = document.createElement('header');
    const looseNav = document.querySelector('main > nav');
    document.body.prepend(header);
    if (looseNav) header.append(looseNav);
  }
  header.classList.add('top', 'unified-header');
  ensureBrand(header);
  mountWorkspaceRail(header);

  const previous = header.querySelector('nav');
  const coach = header.querySelector('#coach-toggle');
  if (coach && previous?.contains(coach)) header.insertBefore(coach, previous);

  const nav = buildNav();
  if (previous) previous.replaceWith(nav);
  else header.append(nav);

  // On a narrow header the nav scrolls. Bring the current destination into
  // view instead of always parking the rail at "More". Re-run on resize so a
  // phone rotation or a narrowed window does not hide the active page.
  const rail = nav.querySelector('.unified-links');
  const revealLink = (item) => {
    if (!item || rail.scrollWidth <= rail.clientWidth) return;
    const railRect = rail.getBoundingClientRect();
    const itemRect = item.getBoundingClientRect();
    // getBoundingClientRect includes body zoom, while scrollWidth/clientWidth
    // stay in layout pixels. Normalise before comparing the two.
    const scale = rail.clientWidth ? railRect.width / rail.clientWidth : 1;
    const left = (itemRect.left - railRect.left) / scale + rail.scrollLeft;
    const right = left + itemRect.width / scale;
    if (right > rail.clientWidth - 4) {
      rail.scrollLeft = Math.min(rail.scrollWidth - rail.clientWidth, right - rail.clientWidth + 8);
    } else if (left < rail.scrollLeft) {
      rail.scrollLeft = Math.max(0, left - 8);
    }
  };
  const revealCurrent = () => {
    const current = rail.querySelector('[aria-current="page"]');
    if (!current || rail.scrollWidth <= rail.clientWidth) {
      rail.scrollLeft = 0;
      return;
    }
    revealLink(current);
  };
  rail.addEventListener('focusin', (event) => {
    const item = event.target.closest('a');
    if (item) revealLink(item);
  });

  const updateNavOverflow = () => {
    const max = rail.scrollWidth - rail.clientWidth;
    const overflowing = max > 2;
    header.classList.toggle('nav-overflow-left', overflowing && rail.scrollLeft > 2);
    header.classList.toggle('nav-overflow-right', overflowing && rail.scrollLeft < max - 2);
  };

  const more = nav.querySelector('.unified-more');
  const menu = more?.querySelector(':scope > div');
  const placeMenu = () => {
    if (!more?.open || !menu) return;
    if (window.innerWidth > 900) {
      menu.style.removeProperty('top');
      menu.style.removeProperty('left');
      const edge = more.getBoundingClientRect().right;
      menu.style.right = Math.min(0, edge - menu.offsetWidth - 12) + 'px';
      return;
    }
    // The app zooms the body to .88, so viewport measurements are physical
    // pixels while fixed offsets are CSS pixels. Convert before anchoring.
    const zoom = Number.parseFloat(getComputedStyle(document.body).zoom) || 1;
    const trigger = more.querySelector('summary').getBoundingClientRect();
    const width = Math.min(260, Math.max(200, menu.offsetWidth || 200));
    const height = menu.offsetHeight || 0;
    const viewport = document.documentElement.clientWidth / zoom;
    const viewportHeight = window.innerHeight / zoom;
    const left = Math.max(10, Math.min(trigger.right / zoom - width, viewport - width - 10));
    const headerBottom = header.getBoundingClientRect().bottom / zoom;
    let top = Math.max(trigger.bottom / zoom + 6, headerBottom + 6);
    if (height && top + height > viewportHeight - 10) {
      top = Math.max(10, viewportHeight - height - 10);
    }
    menu.style.left = `${Math.round(left)}px`;
    menu.style.right = 'auto';
    menu.style.top = `${Math.round(top)}px`;
  };

  revealCurrent();
  updateNavOverflow();
  if ('ResizeObserver' in window) {
    new ResizeObserver(() => {
      updateNavOverflow();
      // Fonts and wrapping can settle after the first paint and change how
      // much room the rail has, so re-reveal the current link then too.
      revealCurrent();
    }).observe(rail);
  }
  rail.addEventListener('scroll', () => {
    updateNavOverflow();
    if (more?.open) placeMenu();
  }, {passive: true});
  more?.addEventListener('toggle', () => {
    if (more.open) placeMenu();
  });
  window.addEventListener('resize', () => {
    revealCurrent();
    updateNavOverflow();
    placeMenu();
  }, {passive: true});
  window.addEventListener('scroll', () => {
    if (more?.open) placeMenu();
  }, {passive: true});

  // Direct actions belong on the right, in one visual group, no matter which
  // page template supplied them.
  let actions = header.querySelector(':scope > .top-right, :scope > .studio-top-actions, :scope > .unified-actions');
  if (coach) {
    if (!actions) {
      actions = document.createElement('div');
      actions.className = 'unified-actions';
      header.append(actions);
    }
    actions.append(coach);
  }
  if (actions) actions.classList.add('unified-actions');

  // A loose page link already covered by the grouped nav is redundant in the
  // unified header; keep branded and action links as they are.
  for (const anchor of header.querySelectorAll(':scope > a')) {
    if (anchor.classList.contains('brand')) continue;
    if (!anchor.className) anchor.remove();
  }

  document.addEventListener('click', event => {
    const more = header.querySelector('.unified-more');
    if (more?.open && !more.contains(event.target)) more.open = false;
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    const more = header.querySelector('.unified-more');
    if (!more?.open) return;
    more.open = false;
    more.querySelector('summary')?.focus();
  });

  // The app inspector is not used on board pages, and it is not needed for
  // first paint anywhere. Load it on its own so the header stays light.
  let attributes = header.querySelector('.attr-toggle');
  if (!document.body.classList.contains('board-page')) {
    import('./app-attributes.js').then(({mountAppAttributes}) => {
      mountAppAttributes(header);
      attributes = header.querySelector('.attr-toggle');
      if (!attributes) return;
      if (!actions) {
        actions = document.createElement('div');
        actions.className = 'unified-actions';
        header.append(actions);
      }
      const motion = actions.querySelector('.motion-toggle');
      if (motion) actions.insertBefore(attributes, motion.nextSibling);
      else actions.prepend(attributes);
    }).catch(() => {});
  }

  // Motion is opt-in and lazy. Every route gets the same launcher, but the
  // guide module is only requested once the learner asks for it (or has left
  // Motion on from a previous page). That keeps the shared boot graph small.
  const motionButton = document.createElement('button');
  motionButton.type = 'button';
  motionButton.className = 'motion-toggle';
  motionButton.setAttribute('aria-label', 'Motion mode');
  motionButton.setAttribute('aria-controls', 'motion-guide');
  motionButton.setAttribute('aria-expanded', 'false');
  let storedMotion = false;
  try {
    storedMotion = JSON.parse(localStorage.getItem('codefield.motion.v1') || 'null')?.active === true;
  } catch {}
  motionButton.setAttribute('aria-pressed', String(storedMotion));
  if (storedMotion) motionButton.classList.add('is-active');
  motionButton.title = storedMotion ? 'Motion mode is on (Alt+M)' : 'Open Motion mode (Alt+M)';
  motionButton.innerHTML = '<span class="motion-toggle-glyph" aria-hidden="true">◈</span><span class="motion-toggle-label">Motion</span><span class="motion-toggle-dot" aria-hidden="true"></span>';
  motionButton.addEventListener('click', async () => {
    try {
      const module = await loadMotionMode();
      motionLoaded = true;
      module.mountMotionMode(motionButton).toggle();
    } catch {
      // A failed lazy import should still leave the learner a way forward.
      location.assign('./learn.html');
    }
  });
  if (actions) {
    if (attributes) actions.insertBefore(motionButton, attributes);
    else actions.append(motionButton);
  } else {
    actions = document.createElement('div');
    actions.className = 'unified-actions';
    actions.append(motionButton);
    header.append(actions);
  }

  // At phone width the header action rail is already full. Keep Motion in the
  // More menu there so the launcher cannot push navigation off-screen.
  const menuMotion = document.createElement('button');
  menuMotion.type = 'button';
  menuMotion.className = 'unified-more-display motion-more-toggle';
  menuMotion.setAttribute('aria-label', 'Motion mode');
  menuMotion.setAttribute('aria-controls', 'motion-guide');
  menuMotion.setAttribute('aria-pressed', motionButton.getAttribute('aria-pressed') || 'false');
  menuMotion.title = 'Open Motion mode (Alt+M)';
  menuMotion.innerHTML = '<span class="unified-more-display-icon" aria-hidden="true">◈</span><span>Motion mode</span><kbd>Alt M</kbd>';
  menuMotion.addEventListener('click', () => {
    more.open = false;
    motionButton.click();
  });
  menu?.insertBefore(menuMotion, menu.querySelector('.unified-more-display'));
  const syncMenuMotion = () => {
    const active = motionButton.getAttribute('aria-pressed') === 'true';
    menuMotion.setAttribute('aria-pressed', String(active));
    menuMotion.setAttribute('aria-expanded', motionButton.getAttribute('aria-expanded') || 'false');
    menuMotion.classList.toggle('is-active', active);
    menuMotion.title = active ? 'Motion mode is on (Alt+M)' : 'Open Motion mode (Alt+M)';
  };
  syncMenuMotion();
  if ('MutationObserver' in window) {
    new MutationObserver(syncMenuMotion).observe(motionButton, {
      attributes: true,
      attributeFilter: ['aria-pressed', 'aria-expanded', 'class']
    });
  }
  const motionRequested = new URLSearchParams(location.search).get('motion') === '1';
  if (storedMotion || motionRequested) {
    const load = () => loadMotionMode()
      .then(module => {
        motionLoaded = true;
        module.mountMotionMode(motionButton);
      })
      .catch(() => {});
    if (motionRequested) setTimeout(load, 0);
    else if ('requestIdleCallback' in window) requestIdleCallback(load, {timeout: 1200});
    else setTimeout(load, 350);
  }

  document.addEventListener('keydown', event => {
    if (motionLoaded) return;
    if (!event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key.toLowerCase() !== 'm') return;
    event.preventDefault();
    motionButton.click();
  });

  installShellLauncher();
}

// The shell is a lazy feature. Its launcher is tiny and always ready; the
// session code and the full CSS are requested only after the first intent.
let shellPromise = null;
let shellApi = null;
function loadShell() {
  shellPromise ??= import('./code-terminal.js').then(module => {
    shellApi = module.mountTerminal();
    return shellApi;
  }).catch(error => {
    shellPromise = null;
    throw error;
  });
  return shellPromise;
}

function installShellLauncher() {
  if (document.getElementById('cf-term-launch')) return;
  if (!document.querySelector('#cf-term-launch-style')) {
    const style = document.createElement('style');
    style.id = 'cf-term-launch-style';
    style.textContent = `.cf-term-launch{position:fixed;left:max(14px,env(safe-area-inset-left));bottom:max(14px,env(safe-area-inset-bottom));z-index:47;display:inline-flex;align-items:center;gap:7px;height:30px;padding:0 10px;border:1px solid #35505c;border-radius:999px;background:linear-gradient(140deg,rgba(12,24,30,.94),rgba(8,16,22,.96));color:#9fe9d1;box-shadow:0 8px 24px rgba(0,0,0,.28);backdrop-filter:blur(10px);font:750 9px/1 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;letter-spacing:.09em;text-transform:uppercase;cursor:pointer;opacity:.84;transition:opacity .15s,border-color .15s,background .15s}.cf-term-launch:hover,.cf-term-launch:focus-visible{opacity:1;border-color:#5c8d88;background:#10251f;outline:2px solid #9fe9d1;outline-offset:2px}.cf-term-launch[aria-expanded=true]{opacity:1;border-color:#5c8d88;background:#10251f}.cf-term-launch-glyph{font:800 12px/1 ui-monospace,monospace;letter-spacing:-.09em;color:#b9f7e4}.cf-term-launch-label{white-space:nowrap}.cf-term-launch-kbd{padding:2px 4px;border:1px solid #36515a;border-radius:3px;color:#7f9da1;font:500 8px/1 ui-monospace,monospace;letter-spacing:0}.cf-term-launch:hover .cf-term-launch-kbd{color:#afd8cf}@media(max-width:1100px){body.studio-page .cf-term-launch{bottom:52px}}@media(max-width:560px){.cf-term-launch{width:34px;height:34px;padding:0;justify-content:center;gap:0;left:10px;bottom:max(12px,env(safe-area-inset-bottom))}.cf-term-launch-label,.cf-term-launch-kbd{display:none}.cf-term-launch-glyph{font-size:13px}}@media(prefers-reduced-motion:reduce){.cf-term-launch{transition:none}}`;
    document.head.append(style);
  }
  const launch = document.createElement('button');
  launch.type = 'button';
  launch.id = 'cf-term-launch';
  launch.className = 'cf-term-launch';
  launch.setAttribute('aria-controls', 'cf-terminal');
  launch.setAttribute('aria-expanded', 'false');
  launch.setAttribute('aria-label', 'Open terminal');
  launch.title = 'Terminal · Ctrl + `';
  launch.innerHTML = '<span class="cf-term-launch-glyph" aria-hidden="true">&gt;_</span><span class="cf-term-launch-label">Terminal</span><span class="cf-term-launch-kbd" aria-hidden="true">Ctrl `</span>';
  launch.addEventListener('click', async () => {
    // On the Playground the shell lives in Code insights. The launcher and
    // Ctrl + ` become shortcuts to that tab instead of a second floating shell.
    if (typeof window.__codefieldInsightsOpenTerminal === 'function') {
      window.__codefieldInsightsOpenTerminal();
      return;
    }
    if (launch.getAttribute('aria-busy') === 'true') return;
    launch.setAttribute('aria-busy', 'true');
    try {
      const api = await loadShell();
      api.toggle();
    } catch {
      launch.title = 'Terminal could not start. Reload the page and try again.';
    } finally {
      launch.removeAttribute('aria-busy');
    }
  });
  document.body.append(launch);
  document.addEventListener('keydown', event => {
    if (event.repeat || event.altKey || event.shiftKey) return;
    if (!(event.ctrlKey || event.metaKey)) return;
    if (event.key !== '`' && event.code !== 'Backquote') return;
    event.preventDefault();
    launch.click();
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', mount, {once: true});
} else {
  mount();
}
