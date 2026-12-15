// Start secondary work after a real learner gesture or once the page has had
// time to paint. Programmatic clicks (for example, a setup script selecting a
// tab) are not intent and must not pull optional graphs into the first paint.
// Hovering is not intent either: moving the mouse must not load the editor
// graphs before the learner acts.
export function whenIdleAfterPaint(task, {delay = 5000, events = ['pointerdown', 'keydown', 'focusin', 'click', 'touchstart']} = {}) {
  let timer = 0;
  let done = false;
  if (typeof task !== 'function') return {cancel() {}};
  const cleanup = () => {
    clearTimeout(timer);
    for (const type of events) document.removeEventListener(type, onIntent, true);
    window.removeEventListener('load', arm);
  };
  const start = () => {
    if (done) return;
    done = true;
    cleanup();
    try { task(); } catch {}
  };
  const onIntent = event => {
    if (event?.isTrusted) start();
  };
  const arm = () => {
    timer = setTimeout(start, delay);
  };
  for (const type of events) {
    document.addEventListener(type, onIntent, {capture: true, passive: type !== 'keydown'});
  }
  if (document.readyState === 'complete') arm();
  else window.addEventListener('load', arm, {once: true});
  return {
    cancel() {
      if (done) return;
      done = true;
      cleanup();
    }
  };
}
