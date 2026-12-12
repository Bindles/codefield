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
  return 14;
}
let size = readSize();
const narrow = window.matchMedia('(max-width: 759px)');
const compact = window.matchMedia('(max-width: 430px)');
function apply() {
  // The Playground split view gives code a smaller column, so very small phones
  // use 14px there. Other editors keep the 16px phone floor. Report the size
  // that is actually rendered.
  const playgroundCompact = compact.matches && document.body.classList.contains('playground-page');
  if (playgroundCompact) size = Math.max(14, size);
  else if (narrow.matches) size = Math.max(16, size);
  document.documentElement.style.setProperty('--editor-font-size', size + 'px');
  button.title = 'Editor text size ' + size + 'px. Click to change.';
  button.setAttribute('aria-label', 'Editor text size, currently ' + size + ' pixels. Click to change.');
}
button.onclick = () => {
  const playgroundCompact = compact.matches && document.body.classList.contains('playground-page');
  size = size >= 22 ? (playgroundCompact ? 14 : narrow.matches ? 16 : 12) : size + 2;
  try {
    const saved = JSON.parse(localStorage.getItem(themeKey) || 'null');
    const theme = saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {};
    localStorage.setItem(themeKey, JSON.stringify({...theme, size}));
  } catch {}
  try { localStorage.setItem('codefield.editor.size', String(size)); } catch {}
  apply();
};
narrow.addEventListener('change', apply);
compact.addEventListener('change', apply);
document.querySelector('.top')?.append(button);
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
document.querySelector('.top')?.append(focusButton);
applyFocus(focusOn, false);
