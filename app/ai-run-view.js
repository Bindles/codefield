// AI work view shell (AW04).
//
// A DOM renderer for the Now card and the simple step list. It reads the view
// state from app/ai-run-model.js or app/ai-run-demo.js and never calls a
// workflow, edits a file or touches the network. The pure helpers at the top
// are safe to import in Node for tests; mountRunView only touches the DOM when
// it is called.

const WORDS = Object.freeze({
  idle: 'Idle',
  planning: 'Planning',
  reading: 'Reading',
  writing: 'Writing',
  running: 'Running',
  testing: 'Testing',
  waiting: 'Waiting for you',
  paused: 'Paused',
  summarizing: 'Summarizing',
  finishing: 'Finishing',
  done: 'Done',
  failed: 'Failed',
  stopped: 'Stopped'
});

const MARKS = Object.freeze({
  idle: '○',
  planning: '◇',
  reading: '←',
  writing: '✎',
  running: '▶',
  testing: '✓',
  waiting: '!',
  paused: 'Ⅱ',
  summarizing: '≡',
  finishing: '✓',
  done: '✓',
  failed: '✗',
  stopped: '■'
});

const KIND_WORDS = Object.freeze({
  plan: 'planning',
  read: 'reading',
  write: 'writing',
  run: 'running',
  test: 'testing',
  ask: 'waiting',
  approve: 'waiting',
  summarize: 'summarizing',
  finish: 'finishing',
  error: 'failed'
});

const KIND_LABELS = Object.freeze({
  plan: 'Plan',
  read: 'Read',
  write: 'Write',
  run: 'Run',
  test: 'Test',
  ask: 'Ask',
  approve: 'Approve',
  summarize: 'Summarize',
  finish: 'Finish',
  error: 'Error'
});

const STATUS_LABELS = Object.freeze({
  pending: 'Pending',
  active: 'Active',
  done: 'Done',
  failed: 'Failed',
  skipped: 'Skipped',
  waiting: 'Waiting'
});

const STATUS_MARKS = Object.freeze({
  pending: '○',
  active: '●',
  done: '✓',
  failed: '✗',
  skipped: '–',
  waiting: '…'
});

const SPEEDS = Object.freeze([0.5, 1, 2]);

function list(value) {
  return Array.isArray(value) ? value : [];
}

function cleanText(value, maxChars = 220) {
  const text = String(value ?? '').replace(/\s+/g, ' ').trim();
  if (text.length <= maxChars) return text;
  return text.slice(0, Math.max(0, maxChars - 1)).trimEnd() + '…';
}

function lastTouchPath(step) {
  const touches = list(step?.touches);
  for (let index = touches.length - 1; index >= 0; index--) {
    if (typeof touches[index]?.path === 'string' && touches[index].path) return touches[index].path;
  }
  return '';
}

function stepTarget(step) {
  return step?.target?.path
    || lastTouchPath(step)
    || (typeof step?.test?.path === 'string' ? step.test.path : '')
    || (typeof step?.command?.command === 'string' ? step.command.command : '')
    || '';
}

export function formatElapsed(startedAt, endedAt) {
  const start = Date.parse(startedAt || '');
  const end = Date.parse(endedAt || '');
  if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) return '0:00';
  const seconds = Math.floor((end - start) / 1000);
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${String(seconds % 60).padStart(2, '0')}`;
}

export function describeStep(step, currentId = '') {
  const source = step && typeof step === 'object' ? step : {};
  const kind = typeof source.kind === 'string' ? source.kind : '';
  const status = typeof source.status === 'string' && STATUS_LABELS[source.status] ? source.status : 'pending';
  const title = cleanText(source.title || source.summary || KIND_LABELS[kind] || 'Step', 140);
  return {
    id: typeof source.id === 'string' ? source.id : '',
    kind,
    kindLabel: KIND_LABELS[kind] || 'Step',
    status,
    statusLabel: STATUS_LABELS[status],
    mark: STATUS_MARKS[status],
    title,
    summary: cleanText(source.summary || '', 180),
    target: cleanText(stepTarget(source), 180),
    current: Boolean(source.id && source.id === currentId)
  };
}

export function describeRunState(input = {}) {
  const state = input && typeof input === 'object' ? input : {};
  const snapshot = state.snapshot && typeof state.snapshot === 'object' ? state.snapshot : state;
  const run = snapshot.run && typeof snapshot.run === 'object' ? snapshot.run : null;
  const steps = list(snapshot.steps);
  const plan = list(snapshot.plan);
  const summary = snapshot.summary && typeof snapshot.summary === 'object' ? snapshot.summary : {};
  const events = list(snapshot.events);
  const gaps = list(snapshot.gaps).filter(gap => gap && typeof gap === 'object');
  const current = snapshot.currentStep && typeof snapshot.currentStep === 'object'
    ? snapshot.currentStep
    : (steps[steps.length - 1] || null);
  const currentStatus = typeof current?.status === 'string' ? current.status : '';
  const runStatus = typeof run?.status === 'string' ? run.status : '';
  const playback = Number.isFinite(state.index) && Number.isFinite(state.total);
  const isPaused = state.paused === true || runStatus === 'paused';
  const playerPaused = playback && state.playing === false && state.index > 0 && !state.finished
    && currentStatus !== 'waiting' && currentStatus !== 'failed' && currentStatus !== 'active';

  let key = 'idle';
  if (!run && steps.length === 0) key = 'idle';
  else if (runStatus === 'cancelled') key = 'stopped';
  else if (runStatus === 'failed' || currentStatus === 'failed' || current?.kind === 'error') key = 'failed';
  else if (runStatus === 'done') key = 'done';
  else if (runStatus === 'waiting' || currentStatus === 'waiting' || (current && (current.kind === 'ask' || current.kind === 'approve') && currentStatus !== 'done' && currentStatus !== 'skipped')) key = 'waiting';
  else if (isPaused || playerPaused) key = 'paused';
  else if (current && currentStatus !== 'pending' && currentStatus !== 'skipped') {
    key = KIND_WORDS[current.kind] || 'planning';
  } else if (current) key = 'planning';
  else if (run && steps.length === 0 && plan.length) key = 'planning';
  else key = 'idle';

  const waiting = key === 'waiting';
  const approval = current?.approval && typeof current.approval === 'object' ? current.approval : {};
  const question = waiting ? cleanText(approval.question || current?.summary || '', 160) : '';
  const options = waiting && Array.isArray(approval.options)
    ? approval.options.filter(option => typeof option === 'string' && option.trim()).slice(0, 8).map(option => cleanText(option, 80))
    : [];

  const filesWritten = Array.isArray(summary.filesWritten)
    ? new Set(summary.filesWritten.filter(path => typeof path === 'string' && path)).size
    : (Array.isArray(snapshot.fileMap?.files)
      ? snapshot.fileMap.files.filter(file => file && Number(file.writes) > 0).length
      : 0);

  const runTitle = cleanText(state.title || run?.title || 'Current run', 160);
  const label = typeof state.label === 'string' ? state.label.trim() : '';
  const currentTitle = cleanText(current?.title || '', 140);
  const noSteps = Boolean(run) && steps.length === 0;

  let stepTitle = currentTitle;
  let summaryLine = '';
  if (key === 'idle') {
    stepTitle = '';
    summaryLine = 'Ask the AI to build something.';
  } else if (key === 'done') {
    stepTitle = currentTitle || 'Run complete';
    summaryLine = noSteps
      ? 'The workflow did not report steps. Showing the answer only.'
      : (filesWritten > 0
        ? `${filesWritten} ${filesWritten === 1 ? 'file' : 'files'} changed`
        : cleanText(current?.summary || 'Run complete.', 180));
  } else if (key === 'failed') {
    stepTitle = currentTitle || 'Run failed';
    summaryLine = cleanText(run?.message || summary.blocker || current?.error || current?.summary || 'Run failed', 180);
  } else if (key === 'stopped') {
    stepTitle = currentTitle || 'Run stopped';
    summaryLine = cleanText(run?.message || current?.summary || 'Run stopped.', 180);
  } else if (key === 'waiting') {
    stepTitle = currentTitle || 'Waiting for you';
    summaryLine = cleanText(question || 'Your decision is needed.', 160);
    if (options.length) summaryLine = cleanText(`${summaryLine} Options: ${options.join(' / ')}`, 220);
  } else if (key === 'paused') {
    stepTitle = currentTitle || 'Paused';
    summaryLine = cleanText(current?.summary || 'Playback paused.', 180);
  } else if (key === 'running') {
    stepTitle = currentTitle || 'Run command';
    summaryLine = cleanText(current?.command?.command || current?.summary || 'Running command.', 180);
  } else if (key === 'testing') {
    stepTitle = currentTitle || 'Run tests';
    summaryLine = cleanText(current?.test?.suite || current?.summary || 'Running tests.', 180);
  } else {
    stepTitle = currentTitle || (plan[0] ? cleanText(plan[0], 140) : '');
    summaryLine = cleanText(current?.summary || current?.error || (plan.length ? 'Planning the work.' : 'Work in progress.'), 180);
  }

  const file = cleanText(
    summary.currentFile
      || (current && current.kind !== 'run' && current.kind !== 'test' ? stepTarget(current) : '')
      || '',
    160
  );
  const lastEvent = events[events.length - 1];
  const elapsed = formatElapsed(run?.startedAt, run?.endedAt || lastEvent?.ts || run?.startedAt);
  const currentIndex = current && current.id
    ? steps.findIndex(step => step?.id === current.id)
    : -1;
  const stepNumber = playback
    ? state.index
    : (key === 'done' || key === 'failed' || key === 'stopped'
      ? steps.length
      : (currentIndex >= 0 ? currentIndex + 1 : (current ? 1 : 0)));
  const stepTotal = playback ? state.total : steps.length;
  const progress = stepTotal > 0 ? `${stepNumber} of ${stepTotal}` : '';
  const word = WORDS[key] || 'Idle';
  const mark = MARKS[key] || '○';

  let sentence;
  if (key === 'idle') sentence = 'Idle. Ask the AI to build something.';
  else if (key === 'done') sentence = `Done: ${summaryLine}${progress ? ', ' + progress : ''}.`;
  else if (key === 'failed') sentence = `Failed: ${summaryLine}.`;
  else if (key === 'stopped') sentence = `Stopped: ${summaryLine}.`;
  else if (key === 'waiting') sentence = `Waiting for you: ${question || 'your decision is needed'}.`;
  else if (key === 'paused') sentence = `Paused: ${stepTitle || 'playback paused'}${progress ? ', ' + progress : ''}.`;
  else sentence = `${word}${stepTitle ? ' ' + stepTitle : ''}${key === 'running' && current?.command?.command ? ': ' + current.command.command : ''}${progress ? ', ' + progress : ''}.`;
  const announcement = cleanText(sentence, 180);

  const stepRows = steps.map(step => describeStep(step, current?.id || ''));
  const gapMissing = gaps.reduce((total, gap) => total + (Number.isFinite(Number(gap.missing)) ? Math.max(0, Number(gap.missing)) : 0), 0);
  const gapLabel = gaps.length ? `Steps missing (${gapMissing || gaps.length})` : '';

  return {
    key,
    word,
    mark,
    title: runTitle,
    stepTitle,
    summary: summaryLine,
    file,
    elapsed,
    progress,
    label,
    question,
    options,
    announcement,
    currentStepId: current?.id || '',
    steps: stepRows,
    gaps: gaps.map(gap => ({...gap})),
    gapLabel,
    noSteps,
    playback,
    index: playback ? state.index : null,
    total: playback ? state.total : null,
    playing: state.playing === true,
    speed: Number.isFinite(state.speed) ? state.speed : 1,
    reducedMotion: state.reducedMotion === true || state.motion === 'none',
    motion: state.motion === 'none' ? 'none' : 'step',
    canBack: playback ? state.index > 0 : false,
    canForward: playback ? state.index < state.total : false,
    showReview: key === 'done',
    showRetry: key === 'failed',
    terminal: key === 'done' || key === 'failed' || key === 'stopped'
  };
}

function makeElement(doc, tag, className, text) {
  const element = doc.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

export function mountRunView(container, options = {}) {
  const doc = options.document || (container && container.ownerDocument) || (typeof document !== 'undefined' ? document : null);
  const host = typeof container === 'string' && doc ? doc.querySelector(container) : container;
  if (!host || typeof host.appendChild !== 'function') {
    throw new TypeError('mountRunView needs a container element.');
  }
  if (!doc) throw new TypeError('mountRunView needs a document.');
  const onAction = typeof options.onAction === 'function' ? options.onAction : null;

  const root = makeElement(doc, 'section', 'ai-run');
  root.setAttribute('role', 'region');
  root.setAttribute('aria-label', 'AI work');
  root.dataset.state = 'idle';
  root.dataset.motion = 'step';

  const head = makeElement(doc, 'header', 'ai-run-head');
  const headingWrap = makeElement(doc, 'div', 'ai-run-heading');
  headingWrap.append(
    makeElement(doc, 'p', 'ai-run-kicker', 'AI work'),
    makeElement(doc, 'h2', 'ai-run-title', 'Current run')
  );
  const script = makeElement(doc, 'p', 'ai-run-script');
  script.hidden = true;
  head.append(headingWrap, script);

  const now = makeElement(doc, 'div', 'ai-run-now');
  now.dataset.nowCard = 'true';
  now.dataset.state = 'idle';
  const statusRow = makeElement(doc, 'div', 'ai-run-status-row');
  const mark = makeElement(doc, 'span', 'ai-run-mark', '○');
  mark.setAttribute('aria-hidden', 'true');
  const word = makeElement(doc, 'p', 'ai-run-word');
  word.dataset.now = 'word';
  const progress = makeElement(doc, 'p', 'ai-run-progress');
  progress.dataset.now = 'progress';
  statusRow.append(mark, word, progress);

  const stepTitle = makeElement(doc, 'h3', 'ai-run-step-title');
  stepTitle.dataset.now = 'step-title';
  const summaryEl = makeElement(doc, 'p', 'ai-run-summary');
  summaryEl.dataset.now = 'summary';

  const facts = makeElement(doc, 'dl', 'ai-run-facts');
  const fileFact = makeElement(doc, 'div', 'ai-run-fact');
  const fileEl = makeElement(doc, 'dd', 'ai-run-file');
  fileEl.dataset.now = 'file';
  fileFact.append(makeElement(doc, 'dt', '', 'Current file'), fileEl);
  const elapsedFact = makeElement(doc, 'div', 'ai-run-fact ai-run-fact-time');
  const elapsedEl = makeElement(doc, 'dd', 'ai-run-elapsed');
  elapsedEl.dataset.now = 'elapsed';
  elapsedFact.append(makeElement(doc, 'dt', '', 'Elapsed'), elapsedEl);
  facts.append(fileFact, elapsedFact);

  const playbackWrap = makeElement(doc, 'div', 'ai-run-playback');
  playbackWrap.dataset.now = 'playback';
  const controls = makeElement(doc, 'div', 'ai-run-controls');
  controls.setAttribute('role', 'group');
  controls.setAttribute('aria-label', 'Playback controls');
  const playBtn = makeElement(doc, 'button', 'ai-run-btn ai-run-btn-primary', 'Play');
  playBtn.type = 'button';
  playBtn.dataset.action = 'toggle';
  const backBtn = makeElement(doc, 'button', 'ai-run-btn', 'Back');
  backBtn.type = 'button';
  backBtn.dataset.action = 'back';
  const forwardBtn = makeElement(doc, 'button', 'ai-run-btn', 'Step');
  forwardBtn.type = 'button';
  forwardBtn.dataset.action = 'forward';
  const restartBtn = makeElement(doc, 'button', 'ai-run-btn', 'Restart');
  restartBtn.type = 'button';
  restartBtn.dataset.action = 'restart';
  controls.append(playBtn, backBtn, forwardBtn, restartBtn);

  const speedWrap = makeElement(doc, 'div', 'ai-run-speed');
  speedWrap.setAttribute('role', 'group');
  speedWrap.setAttribute('aria-label', 'Playback speed');
  const speedButtons = SPEEDS.map(speed => {
    const button = makeElement(doc, 'button', 'ai-run-btn ai-run-speed-btn', `${speed}×`);
    button.type = 'button';
    button.dataset.action = 'speed';
    button.dataset.speed = String(speed);
    button.setAttribute('aria-pressed', 'false');
    return button;
  });
  speedWrap.append(...speedButtons);
  playbackWrap.append(controls, speedWrap);

  const resultSlot = makeElement(doc, 'div', 'ai-run-result-slot');
  const reviewBtn = makeElement(doc, 'button', 'ai-run-btn ai-run-btn-result', 'Review changes');
  reviewBtn.type = 'button';
  reviewBtn.dataset.action = 'review';
  reviewBtn.hidden = true;
  const retryBtn = makeElement(doc, 'button', 'ai-run-btn ai-run-btn-result', 'Retry');
  retryBtn.type = 'button';
  retryBtn.dataset.action = 'retry';
  retryBtn.hidden = true;
  resultSlot.append(reviewBtn, retryBtn);

  const announcer = makeElement(doc, 'p', 'ai-run-sr-only ai-run-announce');
  announcer.dataset.now = 'announce';
  announcer.setAttribute('role', 'status');
  announcer.setAttribute('aria-live', 'polite');
  announcer.setAttribute('aria-atomic', 'true');

  now.append(statusRow, stepTitle, summaryEl, facts, playbackWrap, resultSlot, announcer);

  const timeline = makeElement(doc, 'div', 'ai-run-timeline');
  const stepsTitle = makeElement(doc, 'h3', 'ai-run-subtitle', 'Steps');
  const gapEl = makeElement(doc, 'p', 'ai-run-gap');
  gapEl.dataset.now = 'gap';
  gapEl.setAttribute('role', 'note');
  gapEl.hidden = true;
  const stepsList = makeElement(doc, 'ol', 'ai-run-steps');
  stepsList.dataset.now = 'steps';
  stepsList.setAttribute('aria-label', 'Run steps');
  const emptyEl = makeElement(doc, 'p', 'ai-run-empty');
  emptyEl.dataset.now = 'empty';
  timeline.append(stepsTitle, gapEl, stepsList, emptyEl);

  root.append(head, now, timeline);
  host.appendChild(root);

  let stepSignature = '';
  let lastAnnouncement = null;
  let lastInfo = null;

  function renderSteps(steps) {
    const items = steps.map(step => {
      const row = makeElement(doc, 'li', 'ai-run-step');
      row.dataset.stepId = step.id;
      row.dataset.kind = step.kind;
      row.dataset.status = step.status;
      if (step.current) row.setAttribute('aria-current', 'step');
      const stepMark = makeElement(doc, 'span', 'ai-run-step-mark', step.mark);
      stepMark.setAttribute('aria-hidden', 'true');
      const main = makeElement(doc, 'span', 'ai-run-step-main');
      const headRow = makeElement(doc, 'span', 'ai-run-step-head');
      const kindEl = makeElement(doc, 'span', 'ai-run-step-kind', step.kindLabel);
      const statusEl = makeElement(doc, 'span', 'ai-run-step-status', step.statusLabel);
      headRow.append(kindEl, statusEl);
      const titleEl = makeElement(doc, 'span', 'ai-run-step-title', step.title);
      main.append(headRow, titleEl);
      if (step.target) main.append(makeElement(doc, 'span', 'ai-run-step-target', step.target));
      row.append(stepMark, main);
      return row;
    });
    stepsList.replaceChildren(...items);
  }

  function update(input) {
    const info = describeRunState(input);
    lastInfo = info;
    root.dataset.state = info.key;
    root.dataset.motion = info.motion;
    root.setAttribute('aria-label', `AI work: ${info.title}`);
    now.dataset.state = info.key;
    now.dataset.word = info.key;

    const headingTitle = head.querySelector('.ai-run-title');
    if (headingTitle) headingTitle.textContent = info.title;
    if (info.label) {
      script.hidden = false;
      script.textContent = info.label;
    } else {
      script.hidden = true;
      script.textContent = '';
    }

    mark.textContent = info.mark;
    word.textContent = info.word;
    progress.textContent = info.progress;
    stepTitle.textContent = info.stepTitle;
    summaryEl.textContent = info.summary;
    fileEl.textContent = info.file || '—';
    elapsedEl.textContent = info.elapsed;

    playbackWrap.hidden = !info.playback;
    playBtn.textContent = info.playing ? 'Pause' : 'Play';
    playBtn.disabled = !info.playback;
    backBtn.disabled = !info.canBack;
    forwardBtn.disabled = !info.canForward;
    restartBtn.disabled = !info.playback;
    for (const button of speedButtons) {
      const speed = Number(button.dataset.speed);
      button.setAttribute('aria-pressed', String(info.playback && speed === info.speed));
      button.disabled = !info.playback;
    }

    reviewBtn.hidden = !info.showReview;
    retryBtn.hidden = !info.showRetry;

    gapEl.hidden = !info.gapLabel;
    gapEl.textContent = info.gapLabel;
    const signature = info.steps.map(step => [
      step.id, step.kind, step.kindLabel, step.status, step.statusLabel, step.title, step.target, step.current ? '1' : '0'
    ].join('\u0001')).join('\u0002');
    if (signature !== stepSignature) {
      stepSignature = signature;
      renderSteps(info.steps);
    }
    emptyEl.hidden = info.steps.length > 0;
    emptyEl.textContent = info.noSteps
      ? 'The workflow did not report steps. Showing the answer only.'
      : (info.key === 'idle' ? 'No steps yet. Its work will appear here.' : 'No steps yet.');

    if (info.announcement !== lastAnnouncement) {
      lastAnnouncement = info.announcement;
      announcer.textContent = info.announcement;
    }
    return info;
  }

  function handleClick(event) {
    const target = event.target && typeof event.target.closest === 'function'
      ? event.target.closest('[data-action]')
      : null;
    if (!target || target.disabled || !root.contains(target)) return;
    const action = target.dataset.action;
    if (!action) return;
    const detail = {action};
    if (action === 'speed') detail.speed = Number(target.dataset.speed);
    if (onAction) onAction(action, detail);
  }

  root.addEventListener('click', handleClick);

  function destroy() {
    root.removeEventListener('click', handleClick);
    if (root.parentNode) root.parentNode.removeChild(root);
  }

  update(options.state || {});

  return {
    element: root,
    update,
    destroy,
    describe() {
      return lastInfo;
    }
  };
}
