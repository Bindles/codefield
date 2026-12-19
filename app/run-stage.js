// Shared run stage.
//
// The Script Board's scene head applied to code: one stage, one Run control,
// a live state badge, elapsed time and a typed result viewport. Playground,
// practice problems and Algorithm Studio all mount this same component so a
// run looks and behaves the same everywhere. Each surface reports its own
// begin/settle transitions explicitly; the stage never inspects status text.

const LABELS = {idle: 'IDLE', running: 'RUNNING', pass: 'PASS', fail: 'FAIL', done: 'READY', stale: 'STALE', stopped: 'STOPPED'};

function node(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

export function createRunStage(options = {}) {
  const stage = node('section', 'run-stage');
  stage.dataset.state = 'idle';
  stage.setAttribute('aria-label', options.label || 'Run stage');

  const head = node('header', 'run-stage-head');
  const heading = node('div', 'run-stage-heading');
  const eyebrow = node('p', 'eyebrow', options.kicker || 'RUN STAGE');
  const titleRow = node('div', 'run-stage-title-row');
  const badge = node('span', 'run-stage-state', LABELS.idle);
  const title = node('h2', undefined, options.title || 'Run');
  titleRow.append(badge, title);
  heading.append(eyebrow, titleRow);

  const actions = node('div', 'run-stage-actions');
  const time = node('span', 'run-stage-time', '—');
  actions.append(time);

  let runButton = options.runButton || null;
  if (!runButton && typeof options.onRun === 'function') {
    runButton = node('button', 'run run-stage-run', '▶ Run');
    runButton.type = 'button';
    runButton.addEventListener('click', options.onRun);
  }
  if (runButton) {
    runButton.classList.add('run-stage-run');
    actions.append(runButton);
  }

  let clearButton = options.clearButton || null;
  if (!clearButton && typeof options.onClear === 'function') {
    clearButton = node('button', 'board-quiet-button run-stage-clear', options.clearLabel || 'Clear');
    clearButton.type = 'button';
    clearButton.addEventListener('click', options.onClear);
  }
  if (clearButton) {
    clearButton.classList.add('run-stage-clear');
    actions.append(clearButton);
  }

  head.append(heading, actions);

  const body = node('div', 'run-stage-body');
  const inputs = node('div', 'run-stage-inputs');
  const view = node('div', 'run-stage-view');
  if (options.placeholder) view.append(node('p', 'run-stage-empty', options.placeholder));
  body.append(inputs, view);

  const foot = node('footer', 'run-stage-foot');
  const dot = node('span', 'status-dot');
  dot.setAttribute('aria-hidden', 'true');
  const status = node('span', 'run-stage-status', options.status || 'Ready');
  status.setAttribute('role', 'status');
  status.setAttribute('aria-atomic', 'true');
  const meta = node('span', 'run-stage-meta', options.hint || '');
  foot.append(dot, status, meta);

  stage.append(head, body, foot);

  let running = false;
  let started = 0;
  let timer = 0;
  let settleTimer = 0;

  function paint(state, text) {
    stage.dataset.state = state;
    const label = LABELS[state] || LABELS.idle;
    if (badge.textContent !== label) badge.textContent = label;
    // Skip identical writes so a live region does not repeat the same sentence
    // while the learner types or the surface repaints.
    if (text !== undefined && status.textContent !== text) status.textContent = text;
  }

  function stopClock() {
    clearInterval(timer);
    timer = 0;
  }

  function begin(text = 'Running…') {
    running = true;
    started = performance.now();
    clearTimeout(settleTimer);
    stage.classList.remove('just-passed', 'just-failed');
    paint('running', text || 'Running…');
    time.textContent = '0.0s';
    if (runButton) runButton.disabled = true;
    stopClock();
    timer = setInterval(() => {
      if (!running) return;
      time.textContent = ((performance.now() - started) / 1000).toFixed(1) + 's';
    }, 100);
  }

  function settle(state = 'done', text = '') {
    running = false;
    stopClock();
    paint(state, text || (state === 'pass' ? 'Passed' : state === 'fail' ? 'Did not finish' : 'Finished'));
    if (started) {
      const elapsed = performance.now() - started;
      time.textContent = elapsed < 1000 ? Math.max(1, Math.round(elapsed)) + ' ms' : (elapsed / 1000).toFixed(2) + ' s';
    }
    if (runButton) runButton.disabled = false;
    clearTimeout(settleTimer);
    stage.classList.toggle('just-passed', state === 'pass');
    stage.classList.toggle('just-failed', state === 'fail');
    settleTimer = setTimeout(() => stage.classList.remove('just-passed', 'just-failed'), 1100);
  }

  function fail(text = 'Did not finish') {
    settle('fail', text);
  }

  // A learner can stop a busy run. Keep the previous result, leave the stage in
  // a neutral stopped state, and allow the next Run to start straight away.
  function stopped(text = 'Run stopped') {
    running = false;
    stopClock();
    clearTimeout(settleTimer);
    stage.classList.remove('just-passed', 'just-failed');
    paint('stopped', text || 'Run stopped');
    if (runButton) runButton.disabled = false;
  }

  // Keep the last output visible and label it stale. The next begin() or
  // settle() replaces this state with a fresh run result.
  function stale(text = 'Previous result is stale') {
    running = false;
    stopClock();
    clearTimeout(settleTimer);
    stage.classList.remove('just-passed', 'just-failed');
    paint('stale', text || 'Previous result is stale');
    if (runButton) runButton.disabled = false;
  }

  function reset(text = 'Ready') {
    running = false;
    started = 0;
    stopClock();
    clearTimeout(settleTimer);
    stage.classList.remove('just-passed', 'just-failed');
    paint('idle', text);
    time.textContent = '—';
    if (runButton) runButton.disabled = false;
  }

  return {
    element: stage,
    view,
    inputs,
    actions,
    foot,
    runButton,
    clearButton,
    begin,
    settle,
    fail,
    stale,
    stopped,
    reset,
    isRunning: () => running,
    setStatus: text => { if (status.textContent !== text) status.textContent = text; },
    setTitle: text => { title.textContent = text || 'Run'; title.title = text || ''; },
    setMeta: text => { meta.textContent = text || ''; },
    setBusy: busy => { if (runButton) runButton.disabled = Boolean(busy); }
  };
}

export function observeText(element, callback) {
  if (!element || typeof callback !== 'function' || typeof MutationObserver !== 'function') return () => {};
  let last = element.textContent;
  const observer = new MutationObserver(() => {
    const text = element.textContent;
    if (text === last) return;
    last = text;
    callback(text);
  });
  observer.observe(element, {childList: true, characterData: true, subtree: true});
  return () => observer.disconnect();
}
