// Chat work card (AW08).
//
// One compact card inside the coach thread, before the assistant answer. The
// card shows only steps the chat flow really performed: request, route, first
// delta (or answer when the provider does not stream) and finish. It collapses
// to one line when the run ends. Expanding mounts the AW04/AW05/AW06 run view
// with the same snapshot; the card never changes the answer.

import {createRun} from './ai-run-adapter.js';
import {createRunModel} from './ai-run-model.js';
import {mountRunView} from './ai-run-view.js';

const STYLE_FLAG = 'data-ai-run-card-style';

function ensureStyles(doc) {
  if (doc.querySelector(`link[${STYLE_FLAG}]`)) return null;
  const link = doc.createElement('link');
  link.rel = 'stylesheet';
  link.href = new URL('ai-run.css', doc.baseURI).href;
  link.setAttribute(STYLE_FLAG, '1');
  doc.head.append(link);
  return link;
}

function clean(text, max = 220) {
  const value = String(text ?? '').replace(/\s+/g, ' ').trim();
  return value.length > max ? value.slice(0, max - 1) + '…' : value;
}

export function createChatWorkCard(options = {}) {
  const doc = options.document || (typeof document !== 'undefined' ? document : null);
  const log = options.log || (doc && doc.querySelector('#coach-log'));
  if (!doc || !log) throw new TypeError('createChatWorkCard needs a log element.');
  ensureStyles(doc);

  const title = clean(options.title || 'AI Chat', 80);
  const card = doc.createElement('article');
  card.className = 'ai-run-card';
  card.dataset.state = 'running';
  card.setAttribute('aria-label', `${title} work`);

  const head = doc.createElement('div');
  head.className = 'ai-run-card-head';
  const textWrap = doc.createElement('div');
  textWrap.className = 'ai-run-card-text';
  const kicker = doc.createElement('p');
  kicker.className = 'ai-run-card-kicker';
  kicker.textContent = 'AI work';
  const line = doc.createElement('p');
  line.className = 'ai-run-card-line';
  line.dataset.cardLine = 'true';
  line.textContent = 'Starting the request…';
  textWrap.append(kicker, line);
  const toggle = doc.createElement('button');
  toggle.type = 'button';
  toggle.className = 'ai-run-card-toggle';
  toggle.setAttribute('aria-expanded', 'false');
  toggle.textContent = 'Show work';
  head.append(textWrap, toggle);
  const body = doc.createElement('div');
  body.className = 'ai-run-card-body';
  body.hidden = true;
  card.append(head, body);

  const before = options.before && options.before.parentNode === log ? options.before : null;
  if (before) log.insertBefore(card, before);
  else log.append(card);

  const model = createRunModel({privacy: 'metadata'});
  let expanded = false;
  let view = null;
  let terminalSeen = false;
  let routeAdded = false;
  let routeText = '';
  let requestStep = null;
  let fallbackStep = null;
  let answerStep = null;
  let finished = false;
  let phaseHint = '';

  const run = createRun({
    workflow: 'ai-chat',
    title,
    goal: 'Answer a question in the coach.',
    actor: 'Codefield coach',
    privacy: 'metadata',
    onEvent: event => {
      model.apply(event);
      refresh();
    }
  });

  function currentSnapshot() {
    return model.snapshot();
  }

  function progressText(snapshot) {
    const steps = Array.isArray(snapshot.steps) ? snapshot.steps : [];
    const current = snapshot.currentStep;
    const index = current ? steps.findIndex(step => step.id === current.id) : -1;
    if (!steps.length) return 'Starting';
    if (index >= 0) return `Step ${index + 1} of ${steps.length}`;
    return `${steps.length} ${steps.length === 1 ? 'step' : 'steps'}`;
  }

  function headerText(snapshot) {
    const status = snapshot.run?.status || 'running';
    const steps = Array.isArray(snapshot.steps) ? snapshot.steps : [];
    if (status === 'done') return `Done · ${steps.length} ${steps.length === 1 ? 'step' : 'steps'} · answer ready`;
    if (status === 'failed') return `Failed · ${clean(snapshot.run?.message || 'The request failed.', 160)}`;
    if (status === 'cancelled') return `Stopped · ${clean(snapshot.run?.message || 'Stopped.', 160)}`;
    const progress = progressText(snapshot);
    if (phaseHint) return `${phaseHint} · ${progress}`;
    const current = snapshot.currentStep;
    if (!current) return `Starting the request · ${progress}`;
    const summary = clean(current.summary || '', 100);
    return `${clean(current.title || 'Working', 80)}${summary ? ` — ${summary}` : ''} · ${progress}`;
  }

  function setExpanded(next) {
    expanded = Boolean(next);
    toggle.setAttribute('aria-expanded', String(expanded));
    toggle.textContent = expanded ? 'Hide work' : 'Show work';
    body.hidden = !expanded;
    if (expanded) {
      if (!view) {
        const mount = doc.createElement('div');
        body.append(mount);
        view = mountRunView(mount, {onAction: () => {}, resultActions: false});
      }
      view.update({snapshot: currentSnapshot(), title: `${title} work`, label: ''});
    }
  }

  function refresh() {
    const snapshot = currentSnapshot();
    const status = snapshot.run?.status || 'running';
    const terminal = ['done', 'failed', 'cancelled'].includes(status);
    card.dataset.state = status === 'cancelled' ? 'stopped' : (status === 'done' || status === 'failed' ? status : 'running');
    line.textContent = headerText(snapshot);
    if (view) view.update({snapshot, title: `${title} work`, label: ''});
    if (terminal && !terminalSeen) {
      terminalSeen = true;
      if (expanded) setExpanded(false);
    }
  }

  toggle.addEventListener('click', () => setExpanded(!expanded));
  refresh();

  function closeActive(status, summary = '') {
    const note = clean(summary, 240);
    if (requestStep) {
      run.finishStep(requestStep, {status, summary: note});
      requestStep = null;
    }
    if (fallbackStep) {
      run.finishStep(fallbackStep, {status, summary: note});
      fallbackStep = null;
    }
    if (answerStep) {
      run.finishStep(answerStep, {status, summary: note});
      answerStep = null;
    }
  }

  const handle = {
    element: card,
    run,
    snapshot: currentSnapshot,
    begin(route = '') {
      routeText = clean(route, 120) || 'AI coach';
      phaseHint = '';
      requestStep = run.beginStep('request', {title: 'Request', summary: `Send the question to ${routeText}.`});
    },
    markRoute(route = routeText || 'AI coach') {
      if (finished || run.isTerminal()) return;
      routeText = clean(route, 120) || 'AI coach';
      phaseHint = '';
      if (requestStep) {
        run.finishStep(requestStep, {status: 'done', summary: `Request sent to ${routeText}.`});
        requestStep = null;
      }
      if (!routeAdded) {
        const id = run.beginStep('run', {title: 'Route', summary: `Use ${routeText}.`});
        if (id) run.finishStep(id, {status: 'done', summary: `Routed to ${routeText}.`});
        routeAdded = true;
      }
      phaseHint = 'Waiting for the first text';
      refresh();
    },
    answerStarted(label = 'First delta', summary = 'The model started to answer.') {
      if (finished || run.isTerminal() || answerStep) return;
      if (fallbackStep) {
        run.finishStep(fallbackStep, {status: 'done', summary: 'Offline coach ready.'});
        fallbackStep = null;
      }
      if (!routeAdded) handle.markRoute(routeText || 'AI coach');
      phaseHint = '';
      answerStep = run.beginStep('summarize', {title: clean(label, 80) || 'First delta', summary: clean(summary, 200)});
    },
    answered() {
      if (finished || run.isTerminal()) return;
      phaseHint = '';
      if (fallbackStep) {
        run.finishStep(fallbackStep, {status: 'done', summary: 'Offline coach ready.'});
        fallbackStep = null;
      }
      if (answerStep) {
        run.finishStep(answerStep, {status: 'done', summary: 'Answer complete.'});
        answerStep = null;
      }
      const finishId = run.beginStep('finish', {title: 'Finish', summary: 'Answer ready.'});
      if (finishId) run.finishStep(finishId, {status: 'done', summary: 'Answer ready.'});
      finished = true;
      run.finish({status: 'done', summary: 'Answer ready.'});
    },
    fallback(message = 'The model request did not complete.') {
      if (finished || run.isTerminal()) return;
      const note = clean(message, 140);
      closeActive('failed', note);
      fallbackStep = run.beginStep('run', {title: 'Fallback', summary: `Offline coach · ${note}`});
      routeAdded = true;
      phaseHint = 'Waiting for the offline answer';
      refresh();
    },
    failed(message = 'The request failed.', lastGoodStep = '') {
      if (finished || run.isTerminal()) return;
      const note = clean(message, 200) || 'The request failed.';
      closeActive('failed', note);
      finished = true;
      run.fail({message: note, lastGoodStep});
    },
    stopped() {
      if (finished || run.isTerminal()) return;
      closeActive('skipped', 'Stopped.');
      finished = true;
      run.cancel({reason: 'Stopped.'});
    },
    destroy() {
      card.remove();
    }
  };
  return handle;
}

export default createChatWorkCard;
