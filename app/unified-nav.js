import {mountWorkspaceRail} from './workspace-rail.js';
import {PRIMARY_GROUPS, MORE_GROUPS, DESTINATION_SECTIONS, isPrimaryPage, isMorePage, workspaceHrefFor, rememberWorkspaceLocation, navIconPath, destinationIsCurrent} from './navigation-model.js';
import {mountWorkspaceDock, loadBrain, loadShell} from './workspace-dock.js';
import {mountGlobalEntries} from './global-entries.js';
// Unified header and navigation.
//
// Every routed page mounts the same board-style header: brand, grouped nav,
// the app attribute inspector, and the page's own coach control when it has
// one. The Script Board itself already owns this chrome, so it only gets the
// navigation.

import './signature.js';
import {whenIdleAfterPaint} from './first-intent.js';

// Brain adds a button, a stylesheet and a nudge watcher. None of it is needed
// to paint or navigate; load it after the page is interactive.
const routeLateCss = () => window.__cfRouteStyles?.ensureLazy?.() || Promise.resolve();
// Brain adds a floating launcher and tooltips on routes without a shared dock.
// Load it on the first gesture or after the first paint has settled instead of
// competing with boot.
if (document.body.dataset.core !== 'off') {
  // Wait for the click to finish before Brain adds header controls; otherwise
  // the first tap on More can miss when the header reflows under the pointer.
  whenIdleAfterPaint(() => { loadBrain().catch(() => {}); }, {events: ['click', 'keydown']});
}

function mountBrainLauncher() {
  if (document.querySelector('#brain-launch')) return;
  const launch = document.createElement('button');
  launch.type = 'button';
  launch.id = 'brain-launch';
  launch.className = 'brain-launch';
  launch.textContent = '✦ Help me move forward';
  launch.title = 'Brain actions · Alt + /';
  launch.setAttribute('aria-haspopup', 'dialog');
  const open = async () => {
    try {
      await loadBrain();
      delete launch.dataset.state;
      launch.textContent = '✦ Help me move forward';
      launch.title = 'Brain actions · Alt + /';
      window.codefieldBrain.open();
    } catch {
      launch.dataset.state = 'error';
      launch.textContent = '✦ Retry Brain';
      launch.title = 'Brain tools could not load. Select to retry.';
    }
  };
  launch.addEventListener('click', open);
  document.addEventListener('keydown', event => {
    if (window.codefieldBrain || !event.altKey || event.key !== '/') return;
    event.preventDefault();
    open();
  });
  document.body.append(launch);
}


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
  enhancementPromise ??= routeLateCss().then(() => import('./core-foundation.js')).catch(() => {});
  return enhancementPromise;
}
// The visual Program Board has no code editor, lesson tools, or editor review
// strip. Its two enhancement sheets are large, so skip that whole layer here.
// A page opts out with data-core="off" instead of matching its class name.
if (document.body.dataset.core !== 'off') {
  whenIdleAfterPaint(() => { loadEnhancements(); });
}

const path = location.pathname.split('/').pop() || 'index.html';
const ALL_GROUPS = [...PRIMARY_GROUPS, ...MORE_GROUPS];

function pageStorage() {
  try { return window.localStorage; } catch { return null; }
}

function rememberCurrentWorkspaceLocation() {
  if (path === 'index.html' || location.search) rememberWorkspaceLocation(pageStorage(), location);
}

function flushWorkspaceDrafts() {
  try { window.dispatchEvent(new Event('cf:flush-drafts')); } catch {}
}

const SVG_NS = 'http://www.w3.org/2000/svg';

function createNavIcon(name) {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('class', 'unified-nav-icon');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('d', navIconPath(name));
  svg.append(path);
  return svg;
}

function navLabel(text) {
  const label = document.createElement('span');
  label.className = 'unified-nav-label';
  label.textContent = text;
  return label;
}

function menuActionIcon(name) {
  const box = document.createElement('span');
  box.className = 'unified-more-display-icon';
  box.setAttribute('aria-hidden', 'true');
  box.append(createNavIcon(name));
  return box;
}

function menuActionKey(text) {
  const key = document.createElement('kbd');
  key.textContent = text;
  return key;
}

function link(name, href, current) {
  const item = document.createElement('a');
  item.href = href;
  item.append(createNavIcon(name), navLabel(name));
  if (current) item.setAttribute('aria-current', 'page');
  return item;
}

function heading(text) {
  const element = document.createElement('h3');
  element.className = 'unified-more-heading';
  element.textContent = text;
  return element;
}

function buildNav() {
  const nav = document.createElement('nav');
  nav.className = 'unified-nav';
  nav.setAttribute('aria-label', 'Main navigation');
  const links = document.createElement('div');
  links.className = 'unified-links';
  for (const group of PRIMARY_GROUPS) {
    const item = link(group.name, workspaceHrefFor(group, pageStorage()), group.pages.includes(path));
    item.dataset.navPrimary = 'true';
    links.append(item);
  }
  nav.append(links);
  const more = document.createElement('details');
  more.className = 'unified-more';
  const summary = document.createElement('summary');
  summary.setAttribute('aria-label', 'More');
  summary.append(createNavIcon('More'), navLabel('More'));
  more.append(summary);
  const menu = document.createElement('div');
  // On a narrow rail some group links move into More. Repeat every group
  // here so every destination stays reachable from the menu.
  const menuGroups = document.createElement('div');
  menuGroups.className = 'unified-more-groups';
  for (const group of ALL_GROUPS) {
    menuGroups.append(link(group.name, workspaceHrefFor(group, pageStorage()), group.pages.includes(path)));
  }
  // Display setup is an action, not a destination, so it sits above the
  // navigation list and never participates in the current-page state.
  const display = document.createElement('button');
  display.type = 'button';
  display.className = 'unified-more-display';
  display.title = 'Configure a second monitor (Alt + Shift + M)';
  display.append(menuActionIcon('Second display'), navLabel('Second display'), menuActionKey('Alt ⇧ M'));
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

  const workspaces = document.createElement('section');
  workspaces.className = 'unified-more-workspaces';
  workspaces.dataset.navSection = 'workspaces';
  workspaces.setAttribute('aria-label', 'Workspaces');
  workspaces.append(heading('Workspaces'));
  for (const group of MORE_GROUPS) {
    workspaces.append(link(group.name, group.href, group.pages.includes(path)));
  }
  menu.append(workspaces);

  const divider = document.createElement('div');
  divider.className = 'unified-more-divider';
  divider.setAttribute('aria-hidden', 'true');
  menu.append(divider);

  for (const section of DESTINATION_SECTIONS) {
    const group = document.createElement('section');
    group.className = 'unified-more-section';
    group.dataset.navSection = section.title.toLowerCase();
    group.setAttribute('aria-label', section.title);
    group.append(heading(section.title));
    for (const item of section.links) {
      group.append(link(item.name, item.href, destinationIsCurrent(item.href, location)));
    }
    menu.append(group);
  }
  // Only repeat destinations which remain on the primary rail.
  for (const item of Array.from(menuGroups.children)) {
    if (menu.querySelector('a[href="' + item.getAttribute('href') + '"]')) item.remove();
  }
  menu.append(menuGroups);
  addMenuSearch(more, menu);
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
    for (const section of menu.querySelectorAll('.unified-more-workspaces, .unified-more-section, .unified-more-groups')) {
      const hasMatch = Array.from(section.querySelectorAll('a,button')).some(item => !item.classList.contains('is-filtered-out'));
      section.classList.toggle('is-empty', Boolean(value) && !hasMatch);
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
  rememberCurrentWorkspaceLocation();
  mountSkipLink();
  // Learn, Practice and Playground mount the shared Help/Terminal dock. Other
  // routes keep the floating launchers.
  if (document.querySelector('[data-ws-dock]')) mountWorkspaceDock();
  else mountBrainLauncher();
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
  document.addEventListener('click', event => {
    const anchor = event.target?.closest?.('a[href]');
    if (!anchor || !(nav.contains(anchor) || anchor.closest('.unified-header'))) return;
    flushWorkspaceDrafts();
    rememberCurrentWorkspaceLocation();
  }, true);

  // Keep as many primary links as fit in the free header space, and move the
  // rest into More. This avoids a lone "More" button beside a large empty gap.
  const rail = nav.querySelector('.unified-links');
  const more = nav.querySelector('.unified-more');
  const summary = more?.querySelector('summary');
  const menu = more?.querySelector(':scope > div');
  const menuGroups = menu?.querySelector('.unified-more-groups');
  const primaryLinks = Array.from(rail.querySelectorAll('a[data-nav-primary]'));
  const summaryDestinationCurrent = isMorePage(path) && !isPrimaryPage(path);
  const layoutNavLinks = () => {
    if (!primaryLinks.length) return;
    for (const item of primaryLinks) item.style.removeProperty('display');
    const railStyle = getComputedStyle(rail);
    const gap = parseFloat(railStyle.columnGap || railStyle.gap) || 0;
    const padding = (parseFloat(railStyle.paddingLeft) || 0) + (parseFloat(railStyle.paddingRight) || 0);
    const available = Math.max(0, rail.clientWidth - padding - 2);
    const entries = primaryLinks.map((item, index) => ({ item, index, width: item.offsetWidth }));
    const currentEntry = entries.find(entry => entry.item.getAttribute('aria-current') === 'page') || null;
    const shown = new Set();
    let used = 0;
    let shownCount = 0;
    const fits = entry => used + (shownCount ? gap : 0) + entry.width <= available + 0.5;
    const add = entry => {
      used += (shownCount ? gap : 0) + entry.width;
      shownCount += 1;
      shown.add(entry.index);
    };
    // A narrow header must still show where the learner is. Reserve the
    // current destination first, then fill the remaining room in page order.
    if (currentEntry && fits(currentEntry)) add(currentEntry);
    for (const entry of entries) {
      if (shown.has(entry.index)) continue;
      if (!fits(entry)) break;
      add(entry);
    }
    primaryLinks.forEach((item, index) => {
      if (shown.has(index)) item.style.removeProperty('display');
      else item.style.setProperty('display', 'none', 'important');
    });
    // Icons and late header actions can change measured widths. If the rail
    // still overflows after the first pass, move the last non-current links
    // into More instead of clipping them.
    let overflowGuard = 0;
    while (rail.scrollWidth > rail.clientWidth + 1 && overflowGuard < primaryLinks.length) {
      let drop = -1;
      for (let index = primaryLinks.length - 1; index >= 0; index -= 1) {
        if (!shown.has(index) || primaryLinks[index].getAttribute('aria-current') === 'page') continue;
        drop = index;
        break;
      }
      if (drop < 0) break;
      shown.delete(drop);
      primaryLinks[drop].style.setProperty('display', 'none', 'important');
      overflowGuard += 1;
    }
    const shownHrefs = new Set(primaryLinks.filter((_, index) => shown.has(index)).map(item => item.getAttribute('href')));
    let groupCount = 0;
    if (menuGroups) {
      for (const item of menuGroups.querySelectorAll('a')) {
        const inRail = shownHrefs.has(item.getAttribute('href'));
        item.classList.toggle('nav-in-rail', inRail);
        if (!inRail) groupCount += 1;
      }
      menuGroups.style.display = groupCount ? 'grid' : 'none';
    }
    const currentRail = rail.querySelector('[aria-current="page"]');
    const currentHidden = Boolean(currentRail && currentRail.style.getPropertyValue('display') === 'none');
    if (summary) {
      const active = summaryDestinationCurrent || currentHidden;
      summary.classList.toggle('is-current', active);
      if (active) summary.setAttribute('aria-label', 'More, current page');
      else summary.setAttribute('aria-label', 'More');
    }
  };
  const placeMenu = () => {
    if (!more?.open || !menu) return;
    if (document.documentElement.classList.contains('cf-app-shell')) {
      for (const property of ['top', 'left', 'right', 'width']) menu.style.removeProperty(property);
      return;
    }
    const zoom = Number.parseFloat(getComputedStyle(document.body).zoom) || 1;
    if (window.innerWidth > 900) {
      menu.style.removeProperty('top');
      menu.style.removeProperty('width');
      const rect = more.getBoundingClientRect();
      const viewport = document.documentElement.clientWidth / zoom;
      const width = Math.min(menu.offsetWidth || 510, Math.max(200, viewport - 20));
      const desired = Math.max(10, Math.min(rect.right / zoom - width, viewport - width - 10));
      menu.style.setProperty('left', `${Math.round(desired - rect.left / zoom)}px`, 'important');
      menu.style.setProperty('right', 'auto', 'important');
      return;
    }
    // Phones use a full-width sheet that is positioned by the stylesheet.
    if (window.innerWidth <= 599) {
      for (const property of ['top', 'left', 'right', 'width']) menu.style.removeProperty(property);
      return;
    }
    // The app zooms the body to .88, so viewport measurements are physical
    // pixels while fixed offsets are CSS pixels. Convert before anchoring.
    const trigger = more.querySelector('summary').getBoundingClientRect();
    const viewport = document.documentElement.clientWidth / zoom;
    const viewportHeight = window.innerHeight / zoom;
    const width = Math.min(260, Math.max(200, viewport - 20));
    menu.style.setProperty('width', `${width}px`, 'important');
    const height = menu.offsetHeight || 0;
    const left = Math.max(10, Math.min(trigger.right / zoom - width, viewport - width - 10));
    const headerBottom = header.getBoundingClientRect().bottom / zoom;
    const minTop = headerBottom + 8;
    let top = minTop;
    if (height && top + height > viewportHeight - 10) {
      top = Math.max(minTop, viewportHeight - height - 10);
    }
    menu.style.setProperty('left', `${Math.round(left)}px`, 'important');
    menu.style.setProperty('right', 'auto', 'important');
    menu.style.setProperty('top', `${Math.round(top)}px`, 'important');
  };

  const relayoutNav = () => layoutNavLinks();
  relayoutNav();
  requestAnimationFrame(relayoutNav);
  if (document.fonts?.ready) document.fonts.ready.then(relayoutNav).catch(() => {});
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(() => {
      relayoutNav();
      placeMenu();
    });
    observer.observe(nav);
    observer.observe(header);
  }
  more?.addEventListener('toggle', () => {
    if (more.open) placeMenu();
  });
  more?.addEventListener('click', (event) => {
    if (event.target.closest('summary')) setTimeout(placeMenu, 0);
  });
  window.addEventListener('resize', () => {
    relayoutNav();
    placeMenu();
  }, {passive: true});
  window.addEventListener('load', relayoutNav, {once: true});
  setTimeout(relayoutNav, 450);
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
  if (!document.body.classList.contains('board-page') && document.body.dataset.attributes !== 'off') {
    whenIdleAfterPaint(() => {
      routeLateCss().then(() => import('./app-attributes.js')).then(({mountAppAttributes}) => {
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
    });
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

  // Shared entries open global search and the shared Learn path picker.
  mountGlobalEntries(header);

  // At phone width the header action rail is already full. Keep Motion in the
  // More menu there so the launcher cannot push navigation off-screen.
  const menuMotion = document.createElement('button');
  menuMotion.type = 'button';
  menuMotion.className = 'unified-more-display motion-more-toggle';
  menuMotion.setAttribute('aria-label', 'Motion mode');
  menuMotion.setAttribute('aria-controls', 'motion-guide');
  menuMotion.setAttribute('aria-pressed', motionButton.getAttribute('aria-pressed') || 'false');
  menuMotion.title = 'Open Motion mode (Alt+M)';
  menuMotion.append(menuActionIcon('Motion mode'), navLabel('Motion mode'), menuActionKey('Alt M'));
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

  requestAnimationFrame(relayoutNav);
  document.fonts?.ready?.then(relayoutNav).catch(() => {});
  if (document.body.dataset.core !== 'off' && !document.querySelector('[data-ws-dock]')) installShellLauncher();
}

// The shell is a lazy feature. Its launcher is tiny and always ready; the
// session code and the full CSS are requested only after the first intent.
function installShellLauncher() {
  if (document.getElementById('cf-term-launch')) return;
  if (!document.querySelector('#cf-term-launch-style')) {
    const style = document.createElement('style');
    style.id = 'cf-term-launch-style';
    style.textContent = `body:not(.learn-page) .cf-term-launch{position:fixed;left:max(14px,env(safe-area-inset-left));bottom:max(14px,env(safe-area-inset-bottom));z-index:47;display:inline-flex;align-items:center;gap:7px;height:30px;padding:0 10px;border:1px solid #35505c;border-radius:999px;background:linear-gradient(140deg,rgba(12,24,30,.94),rgba(8,16,22,.96));color:#9fe9d1;box-shadow:0 8px 24px rgba(0,0,0,.28);backdrop-filter:blur(10px);font:750 9px/1 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;letter-spacing:.09em;text-transform:uppercase;cursor:pointer;opacity:.84;transition:opacity .15s,border-color .15s,background .15s}body:not(.learn-page) .cf-term-launch:hover,body:not(.learn-page) .cf-term-launch:focus-visible{opacity:1;border-color:#5c8d88;background:#10251f;outline:2px solid #9fe9d1;outline-offset:2px}body:not(.learn-page) .cf-term-launch[aria-expanded=true]{opacity:1;border-color:#5c8d88;background:#10251f}body:not(.learn-page) .cf-term-launch-glyph{font:800 12px/1 ui-monospace,monospace;letter-spacing:-.09em;color:#b9f7e4}body:not(.learn-page) .cf-term-launch-label{white-space:nowrap}body:not(.learn-page) .cf-term-launch-kbd{padding:2px 4px;border:1px solid #36515a;border-radius:3px;color:#7f9da1;font:500 8px/1 ui-monospace,monospace;letter-spacing:0}body:not(.learn-page) .cf-term-launch:hover .cf-term-launch-kbd{color:#afd8cf}@media(max-width:1100px){body.studio-page .cf-term-launch{bottom:52px}}@media(max-width:560px){body:not(.learn-page) .cf-term-launch{width:34px;height:34px;padding:0;justify-content:center;gap:0;left:10px;bottom:max(12px,env(safe-area-inset-bottom))}body:not(.learn-page) .cf-term-launch-label,body:not(.learn-page) .cf-term-launch-kbd{display:none}body:not(.learn-page) .cf-term-launch-glyph{font-size:13px}}@media(prefers-reduced-motion:reduce){body:not(.learn-page) .cf-term-launch{transition:none}}`;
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
