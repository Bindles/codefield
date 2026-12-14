import { createCollapsibleTab } from './collapsible-tab.js';

const button = document.createElement('button');
button.type = 'button';
button.className = 'offline-link';
button.textContent = 'Text size';
button.setAttribute('aria-label', 'Change editor text size');
const themeKey = 'codefield.editor.appearance';
function readSize() {
  try {
    const legacy = Number(localStorage.getItem('codefield.editor.size'));
    if (Number.isInteger(legacy) && legacy >= 12 && legacy <= 22) return legacy;
  } catch {}
  try {
    const theme = JSON.parse(localStorage.getItem(themeKey) || 'null');
    if (Number.isInteger(theme?.size) && theme.size >= 12 && theme.size <= 22) return theme.size;
  } catch {}
  return 16;
}
let size = readSize();
const narrow = window.matchMedia('(max-width: 759px)');
const compact = window.matchMedia('(max-width: 430px)');
function apply() {
  const playgroundCompact = compact.matches && document.body.classList.contains('playground-page');
  if (playgroundCompact) size = Math.max(14, size);
  else if (narrow.matches) size = Math.max(16, size);
  document.documentElement.style.setProperty('--editor-font-size', size + 'px');
  button.title = 'Editor text size ' + size + 'px. Click to change.';
  button.setAttribute('aria-label', 'Editor text size, currently ' + size + ' pixels. Click to change.');
}
function setSize(next) {
  const min = compact.matches && document.body.classList.contains('playground-page') ? 14 : narrow.matches ? 16 : 12;
  size = Math.min(22, Math.max(min, next));
  try {
    const saved = JSON.parse(localStorage.getItem(themeKey) || 'null');
    const theme = saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {};
    localStorage.setItem(themeKey, JSON.stringify({...theme, size}));
  } catch {}
  try { localStorage.setItem('codefield.editor.size', String(size)); } catch {}
  apply();
  updateSizeControls();
}

const sizes = document.createElement('dialog');
sizes.className = 'text-size-dialog';
sizes.setAttribute('aria-labelledby', 'text-size-title');
sizes.innerHTML = `<form method="dialog">
  <h2 id="text-size-title">Editor text size</h2>
  <div class="size-stepper">
    <button type="button" aria-label="Decrease text size">−</button>
    <output aria-live="polite"></output>
    <button type="button" aria-label="Increase text size">+</button>
  </div>
  <div><button type="button" class="text-button">Reset to 16 px</button><button class="run">Done</button></div>
</form>`;
document.body.append(sizes);
const [smaller, larger, reset] = sizes.querySelectorAll('button');
function updateSizeControls() {
  const min = compact.matches && document.body.classList.contains('playground-page') ? 14 : narrow.matches ? 16 : 12;
  smaller.disabled = size <= min;
  larger.disabled = size >= 22;
  const value = sizes.querySelector('output');
  value.textContent = size + ' px';
  value.style.fontSize = size + 'px';
}
smaller.onclick = () => setSize(size - 1);
larger.onclick = () => setSize(size + 1);
reset.onclick = () => setSize(16);
button.onclick = () => {
  size = readSize();
  apply();
  updateSizeControls();
  sizes.showModal();
};
narrow.addEventListener('change', apply);
compact.addEventListener('change', apply);

apply();

// Focus view is opt-in. It removes the secondary reading rails, leaving the
// editor and the Focus control in place. The control is appended beside the
// existing Text size button and the choice survives a reload.
const focusKey = 'codefield.focus';
const focusButton = document.createElement('button');
focusButton.type = 'button';
focusButton.className = 'offline-link focus-toggle';
focusButton.setAttribute('aria-pressed', 'false');
let focusOn = false;
try { focusOn = localStorage.getItem(focusKey) === '1'; } catch {}

function applyFocus(on, save = true) {
  focusOn = Boolean(on);
  document.documentElement.dataset.focus = focusOn ? 'on' : 'off';
  focusButton.setAttribute('aria-pressed', String(focusOn));
  focusButton.textContent = focusOn ? 'Focus on' : 'Focus';
  focusButton.title = focusOn
    ? 'Focus view is on. Show the secondary panels.'
    : 'Focus view hides secondary panels. The editor stays.';
  focusButton.setAttribute('aria-label', focusOn
    ? 'Focus view, currently on. Click to show all panels.'
    : 'Focus view, currently off. Click to hide secondary panels.');
  if (save) {
    try { localStorage.setItem(focusKey, focusOn ? '1' : '0'); } catch {}
  }
}

focusButton.onclick = () => applyFocus(!focusOn);
const desktop = matchMedia('(min-width: 1100px)');
function placeControls() {
  const rail = desktop.matches && document.querySelector('.rail-view');
  const menu = document.querySelector('.unified-more > div');
  if (rail) rail.append(button, focusButton);
  else if (menu) {
    const divider = menu.querySelector('.unified-more-divider');
    menu.insertBefore(button, divider);
    menu.insertBefore(focusButton, divider);
  }
}
desktop.addEventListener('change', placeControls);
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', placeControls, {once:true});
else placeControls();
applyFocus(focusOn, false);

// The Playground workspace menu uses the same tab and saved-state model as
// the other collapsible surfaces. The tab is in the HTML so a stored collapse
// has its handle on first paint; this only adds behavior and keeps the state
// in sync when another tab or a back/forward cache page changes it.
const playgroundRail = document.querySelector('body.playground-page .rail');
const playgroundRailMenu = playgroundRail?.querySelector(':scope > .rail-menu');
const playgroundRailTab = playgroundRail?.querySelector(':scope > .rail-tab');
if (playgroundRail && playgroundRailMenu && playgroundRailTab) {
  let railScroll = 0;
  playgroundRail.addEventListener('scroll', () => {
    if (!document.body.classList.contains('playground-rail-collapsed')) railScroll = playgroundRail.scrollTop;
  }, {passive:true});
  const railControl = createCollapsibleTab({
    id: 'playground-rail-tab',
    tab: playgroundRailTab,
    surface: playgroundRail,
    content: [playgroundRailMenu, playgroundRail.querySelector(':scope > .rail-view')].filter(Boolean),
    controls: 'playground-rail-menu',
    labelOpen: 'Menu',
    labelClosed: 'Open menu',
    icon: '☰',
    hint: 'Open menu',
    storageKey: 'codefield.playground.rail.v1',
    collapsedClass: 'is-collapsed',
    bodyClass: 'playground-rail-collapsed',
    pulseClass: 'playground-rail-calling',
    wide: '(min-width: 1100px)',
    className: 'rail-tab',
    onChange: collapsed => {
      playgroundRailTab.setAttribute('aria-label', collapsed ? 'Open menu' : 'Hide menu');
      playgroundRailTab.title = collapsed ? 'Open menu' : 'Collapse menu';
      if (!collapsed) playgroundRail.scrollTop = railScroll;
    },
    focusOnOpen: () => (playgroundRail.querySelector('.rail-item.active') || playgroundRail.querySelector('.rail-item'))?.focus()
  });
  addEventListener('storage', event => {
    if (event.key === 'codefield.playground.rail.v1') railControl?.sync();
  });
  addEventListener('pageshow', event => {
    if (event.persisted) railControl?.sync();
  });
}
