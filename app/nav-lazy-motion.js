// Non-essential tab animations for the shared shell. Loaded after a learner
// gesture or once the page has settled, never in the first-paint graph.
let installed = false;

export function installWorkspaceRailMotion() {
  if (installed) return;
  installed = true;
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  const allowed = () => !reduced.matches && document.documentElement.dataset.motion !== 'off';
  const moving = new WeakMap();
  // Animate direct navigation intent. Programmatic selection by an auto-run
  // must never cause a repeated flash or move the learner's focus.
  document.addEventListener('click', event => {
    if (!event.isTrusted || !allowed()) return;
    const next = event.target.closest?.('button');
    const group = next?.closest('.method-dock-tabs,.live-preview-tabs,.practice-result-links,.practice-mobile-tabs,.sig-rail-tabs,.case-picker,#file-views,.statement-tabs,.editor-view-switch');
    if (!group) return;
    const previous = group.querySelector('[aria-pressed=true],[aria-selected=true]');
    if (!previous || next === previous) return;
    const a = previous.getBoundingClientRect();
    const b = next.getBoundingClientRect();
    if (!a.width || !b.width) return;
    moving.get(group)?.cancel();
    const marker = document.createElement('span');
    marker.className = 'tab-travel';
    marker.setAttribute('aria-hidden', 'true');
    marker.style.cssText = 'left:' + b.left + 'px;top:' + (b.bottom - 3) + 'px;width:' + b.width + 'px;';
    if (group.matches('.method-dock-tabs,.case-picker')) marker.style.background = '#d6bcff';
    group.closest('dialog[open]')?.append(marker);
    if (!marker.isConnected) document.body.append(marker);
    const slide = marker.animate([
      { transform: 'translate(' + (a.left - b.left) + 'px,' + (a.bottom - b.bottom) + 'px) scaleX(' + (a.width / b.width) + ')', opacity: .35 },
      { opacity: 1, offset: .65 },
      { transform: 'none', opacity: 0 }
    ], { duration: 240, easing: 'cubic-bezier(.2,.7,.2,1)' });
    moving.set(group, slide);
    slide.onfinish = slide.oncancel = () => marker.remove();
  }, true);
  document.addEventListener('click', event => {
    if (!allowed()) return;
    const control = event.target.closest?.('.workspace-switch,.collapsible-tab,.search-minimize,#problem-rail-tab,#statement-rail-tab,.practice-insight-toggle');
    if (!control || control.getAttribute('aria-expanded') === 'false') return;
    const rect = control.getBoundingClientRect();
    const tab = document.createElement('span');
    tab.className = 'closing-tab';
    tab.setAttribute('aria-hidden', 'true');
    tab.textContent = '›';
    tab.style.top = Math.min(innerHeight - 65, Math.max(60, rect.top)) + 'px';
    tab.style.left = Math.max(0, rect.left) + 'px';
    document.body.append(tab);
    const close = tab.animate([{ opacity: 1 }, { opacity: 1, offset: .4 }, { opacity: 0, transform: 'translateX(-20px) scaleX(.2)' }], { duration: 360, easing: 'ease-out' });
    close.onfinish = close.oncancel = () => tab.remove();
  }, true);
}
