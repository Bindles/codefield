// AI workflow demo controller (AW07).
//
// Loaded lazily by app/ai-workflow.html only when ?aiwork=1 is present. It
// wires the scripted player from AW03 to the view shell from AW04. No network,
// no model, no file writes.

import {mountRunView} from './ai-run-view.js';
import {createDemoFixture, DEMO_SPEEDS} from './ai-run-fixture.js';
import {createDemoPlayer} from './ai-run-demo.js';

export function startAiWorkflowDemo(container, options = {}) {
  const doc = options.document || container?.ownerDocument || (typeof document !== 'undefined' ? document : null);
  const win = options.window || doc?.defaultView || (typeof window !== 'undefined' ? window : null);
  if (!doc) throw new TypeError('startAiWorkflowDemo needs a document.');
  const fixture = createDemoFixture();
  const media = win && typeof win.matchMedia === 'function'
    ? win.matchMedia('(prefers-reduced-motion: reduce)')
    : null;
  const player = createDemoPlayer({
    fixture,
    reducedMotion: Boolean(media?.matches)
  });
  let view = null;

  function getState() {
    return player.getState();
  }

  function focusSteps() {
    const heading = view?.element?.querySelector('.ai-run-subtitle');
    if (!heading) return;
    heading.setAttribute('tabindex', '-1');
    heading.focus();
  }

  function handleAction(action, detail) {
    if (action === 'toggle') player.toggle();
    else if (action === 'back') player.stepBack();
    else if (action === 'forward') player.stepForward();
    else if (action === 'restart') player.restart();
    else if (action === 'speed' && DEMO_SPEEDS.includes(detail?.speed)) player.setSpeed(detail.speed);
    else if (action === 'retry') {
      player.restart();
      player.play();
    } else if (action === 'review') {
      focusSteps();
    }
    if (typeof options.onAction === 'function') options.onAction(action, detail, getState());
  }

  view = mountRunView(container, {
    document: doc,
    state: player.getState(),
    onAction: handleAction
  });
  const unsubscribe = player.subscribe(state => view.update(state));

  function onKeydown(event) {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    const target = event.target;
    if (target && typeof target.closest === 'function'
      && target.closest('button, a, input, select, textarea, [contenteditable="true"], .ai-run-drawer, pre')) return;
    const key = event.key;
    if (key === ' ' || key === 'Spacebar') {
      event.preventDefault();
      player.toggle();
    } else if (key === 'ArrowLeft') {
      event.preventDefault();
      player.stepBack();
    } else if (key === 'ArrowRight') {
      event.preventDefault();
      player.stepForward();
    } else if (key === 'Home') {
      event.preventDefault();
      player.jumpTo(0);
    } else if (key === 'End') {
      event.preventDefault();
      player.jumpTo(player.getState().total);
    }
  }
  doc.addEventListener('keydown', onKeydown);

  function onMotionChange(event) {
    player.setReducedMotion(event.matches === true);
  }
  if (media) {
    if (typeof media.addEventListener === 'function') media.addEventListener('change', onMotionChange);
    else if (typeof media.addListener === 'function') media.addListener(onMotionChange);
  }

  return {
    view,
    player,
    getState,
    destroy() {
      unsubscribe();
      doc.removeEventListener('keydown', onKeydown);
      if (media) {
        if (typeof media.removeEventListener === 'function') media.removeEventListener('change', onMotionChange);
        else if (typeof media.removeListener === 'function') media.removeListener(onMotionChange);
      }
      player.destroy();
      view.destroy();
    }
  };
}
