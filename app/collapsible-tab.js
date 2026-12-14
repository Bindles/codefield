// Shared tab for collapsible surfaces. The problem rail has its own phase-1
// implementation; this helper gives the statement column and the method card
// the same shape, saved state, focus rules and return cue.
const PULSE_MS = 4300;

export function createCollapsibleTab({
  id,
  surface,
  content = [],
  controls = '',
  labelOpen,
  labelClosed,
  icon = '▤',
  hint = labelClosed,
  storageKey,
  collapsedClass = 'is-collapsed',
  bodyClass = '',
  pulseClass = '',
  wide = '(min-width: 761px)',
  className = '',
  mountTo = surface,
  tab: existingTab,
  focusOnOpen,
  onChange
} = {}) {
  if (!surface || !id || !labelOpen || !labelClosed) return null;
  const media = window.matchMedia(wide);
  const nodes = (Array.isArray(content) ? content : [content]).filter(Boolean);
  // Accept a tab that is already in the page. It keeps the handle visible on
  // first paint when a stored collapsed state hides the surface before this
  // module runs. The helper still owns its contents and behavior.
  const tab = existingTab || document.createElement('button');
  tab.type = 'button';
  tab.id = id;
  tab.className = `collapsible-tab ${className}`.trim();
  tab.setAttribute('aria-controls', controls || nodes[0]?.id || '');
  tab.innerHTML = `
    <span class="collapsible-tab-icon" aria-hidden="true">${icon}</span>
    <span class="collapsible-tab-label" aria-hidden="true"><span class="rail-label-open">${labelOpen}</span><span class="rail-label-closed">${labelClosed}</span></span>
    <span class="collapsible-tab-chevron" aria-hidden="true">‹</span>
    <span class="collapsible-tab-hint" aria-hidden="true">${hint}</span>
  `;
  let timer = 0;

  function stored() {
    try { return localStorage.getItem(storageKey) === '1'; } catch { return false; }
  }
  function save(active) {
    try { localStorage.setItem(storageKey, active ? '1' : '0'); } catch { /* storage can be unavailable */ }
  }
  function apply({ active = null, saveState = false, pulse = false, focus = false } = {}) {
    const next = active === null ? Boolean(media.matches && stored()) : Boolean(active && media.matches);
    surface.classList.toggle(collapsedClass, next);
    if (bodyClass) document.body.classList.toggle(bodyClass, next);
    for (const node of nodes) {
      node.inert = next;
      node.toggleAttribute('aria-hidden', next);
    }
    tab.hidden = !media.matches;
    tab.setAttribute('aria-expanded', String(!next));
    tab.setAttribute('aria-label', next ? labelClosed : labelOpen);
    tab.title = next ? `Open ${labelClosed.replace(/^Open\s+/i, '')}` : `Collapse ${labelOpen.replace(/^Hide\s+/i, '')}`;
    if (saveState) save(next);
    if (pulse && pulseClass) {
      clearTimeout(timer);
      document.body.classList.add(pulseClass);
      timer = window.setTimeout(() => document.body.classList.remove(pulseClass), PULSE_MS);
    }
    onChange?.(next);
    if (focus) {
      if (next) tab.focus({ preventScroll: true });
      // A mouse click can leave focus on the tab after the handler returns.
      // Move it now and once more after the click's focus default settles.
      else {
        focusOnOpen?.();
        setTimeout(() => focusOnOpen?.(), 150);
      }
    }
    return next;
  }
  function setCollapsed(collapsed, { pulse = false, focus = false, saveState = true } = {}) {
    const active = Boolean(collapsed && media.matches);
    if (saveState) save(active);
    return apply({ active, pulse, focus });
  }
  function sync() { return apply(); }
  tab.addEventListener('click', () => {
    const active = surface.classList.contains(collapsedClass);
    setCollapsed(!active, { pulse: !active, focus: true });
  });
  media.addEventListener?.('change', sync);
  if (mountTo) mountTo.prepend(tab);
  apply();
  return {
    tab,
    surface,
    apply,
    sync,
    setCollapsed,
    isCollapsed: () => surface.classList.contains(collapsedClass),
    focusTab: () => tab.focus({ preventScroll: true }),
    destroy() {
      clearTimeout(timer);
      media.removeEventListener?.('change', sync);
      tab.remove();
      surface.classList.remove(collapsedClass);
      if (bodyClass) document.body.classList.remove(bodyClass);
      if (pulseClass) document.body.classList.remove(pulseClass);
      for (const node of nodes) {
        node.inert = false;
        node.removeAttribute('aria-hidden');
      }
    }
  };
}
