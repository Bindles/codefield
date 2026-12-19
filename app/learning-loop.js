// Learning loop panels: one transparent next action, one stage readiness map.
//
// These are intentionally small surfaces. They sit beside the lesson, name the
// evidence they used, and never turn a local score into a credential.

import {RECALL_UPDATED_EVENT} from './recall-model.js';
import {computeMasteryMap, nextBestAction} from './learning-loop-model.js';

export const LOOP_UPDATED_EVENT = 'codefield:loop-updated';

function node(tag, className, text) {
  const item = document.createElement(tag);
  if (className) item.className = className;
  if (text !== undefined) item.textContent = text;
  return item;
}

function safeHref(value) {
  const href = String(value || '').trim();
  return /^(?:#|\.{0,2}\/|https?:\/\/)/i.test(href) ? href : '';
}

function plural(count, noun) {
  return `${count} ${noun}${count === 1 ? '' : 's'}`;
}

function kindLabel(kind) {
  return ({review: 'REVIEW FIRST', checkpoint: 'CHECKPOINT', bug: 'BUG HUNT', quiz: 'WEAK QUIZ', concept: 'WEAK CONCEPT', project: 'ACTIVE PROJECT', learn: 'NEW TUTORIAL', problem: 'NEXT PROBLEM', practice: 'PRACTICE'})[kind] || 'NEXT MOVE';
}

function scoreLabel(row) {
  if (!row.evidenceCount) return 'No evidence yet';
  return `${row.score}% ready`;
}

export function mountNextBestAction(host, getOptions) {
  if (!host) return null;
  host.replaceChildren();
  const panel = node('section', 'loop-next');
  panel.setAttribute('aria-label', 'Next best action');
  host.append(panel);
  let model = null;

  function refresh() {
    if (!host.isConnected) return;
    let next;
    try { next = getOptions?.(); } catch { return; }
    if (!next) return;
    model = nextBestAction(next);
    panel.replaceChildren();
    const head = node('header', 'loop-next-head');
    const copy = node('div');
    copy.append(node('p', 'loop-kicker', 'NEXT BEST ACTION'), node('h2', 'loop-next-title', model.primary.title));
    head.append(copy);
    const badge = node('span', `loop-badge loop-badge--${model.primary.kind}`, kindLabel(model.primary.kind));
    head.append(badge);
    const why = node('p', 'loop-next-why', model.primary.why);
    const meta = node('p', 'loop-next-meta', model.primary.evidence || '');
    const actions = node('div', 'loop-next-actions');
    const href = safeHref(model.primary.href);
    if (href) {
      const link = node('a', 'loop-primary', `${model.primary.label || 'Open'} →`);
      link.href = href;
      actions.append(link);
    }
    if (model.alternatives.length) {
      const more = document.createElement('details');
      more.className = 'loop-alternatives';
      more.append(node('summary', undefined, `Other moves (${model.alternatives.length})`));
      const list = node('div', 'loop-alternative-list');
      for (const action of model.alternatives) {
        const item = node('a', 'loop-alternative');
        const actionHref = safeHref(action.href);
        if (actionHref) item.href = actionHref;
        item.append(node('strong', undefined, action.title), node('span', undefined, action.why));
        list.append(item);
      }
      more.append(list);
      actions.append(more);
    }
    panel.append(head, why, meta, actions);
    host.dispatchEvent(new CustomEvent(LOOP_UPDATED_EVENT, {bubbles: true, detail: model}));
  }

  refresh();
  window.addEventListener(RECALL_UPDATED_EVENT, refresh);
  window.addEventListener('storage', refresh);
  window.addEventListener('focus', refresh);
  return {
    refresh,
    get model() { return model; },
    destroy() {
      window.removeEventListener(RECALL_UPDATED_EVENT, refresh);
      window.removeEventListener('storage', refresh);
      window.removeEventListener('focus', refresh);
      host.replaceChildren();
    }
  };
}

export function mountMasteryMap(host, getOptions) {
  if (!host) return null;
  host.replaceChildren();
  const panel = node('section', 'loop-mastery');
  panel.setAttribute('aria-label', 'Mastery map');
  host.append(panel);
  let map = null;

  function refresh() {
    if (!host.isConnected) return;
    let options;
    try { options = getOptions?.(); } catch { return; }
    if (!options) return;
    map = computeMasteryMap(options);
    panel.replaceChildren();
    const head = node('header', 'loop-mastery-head');
    const copy = node('div');
    copy.append(node('p', 'loop-kicker', 'MASTERY MAP'));
    const title = node('h2', 'loop-mastery-title', 'Stage readiness');
    copy.append(title);
    const summary = map.total
      ? `${map.started}/${map.total} stages have evidence · ${map.score}% average readiness`
      : 'Readiness appears after a quiz, review, checkpoint or problem attempt.';
    copy.append(node('p', 'loop-mastery-summary', summary));
    head.append(copy);
    const legend = node('p', 'loop-mastery-note', 'Local evidence only. A stage can be Steady without being finished.');
    panel.append(head, legend);

    const list = node('div', 'loop-mastery-list');
    for (const row of map.stages) {
      const details = document.createElement('details');
      details.className = `loop-stage loop-stage--${row.band}`;
      const summaryRow = document.createElement('summary');
      const top = node('div', 'loop-stage-top');
      const label = node('div', 'loop-stage-label');
      label.append(node('strong', undefined, row.title), node('small', undefined, scoreLabel(row)));
      const band = node('span', `loop-stage-band loop-stage-band--${row.band}`, row.bandLabel);
      top.append(label, band);
      const track = node('div', 'loop-stage-track');
      track.setAttribute('role', 'img');
      track.setAttribute('aria-label', `${row.title}: ${row.bandLabel}, ${row.score}% ready`);
      const fill = node('i');
      fill.style.width = `${row.score}%`;
      track.append(fill);
      summaryRow.append(top, track);
      details.append(summaryRow);
      const signals = node('div', 'loop-signals');
      for (const signal of row.signals) {
        const item = node('div', 'loop-signal' + (signal.available ? '' : ' is-empty'));
        const line = node('div', 'loop-signal-line');
        line.append(node('strong', undefined, signal.label), node('span', undefined, signal.available ? `${Math.round(signal.score * 100)}%` : '—'));
        const bar = node('div', 'loop-signal-track');
        const barFill = node('i');
        barFill.style.width = `${signal.available ? Math.round(signal.score * 100) : 0}%`;
        bar.append(barFill);
        item.append(line, bar, node('small', undefined, signal.detail));
        signals.append(item);
      }
      details.append(signals);
      if (row.href) {
        const link = node('a', 'loop-stage-link', 'Open this stage →');
        link.href = safeHref(row.href);
        details.append(link);
      }
      list.append(details);
    }
    panel.append(list);
  }

  refresh();
  window.addEventListener(RECALL_UPDATED_EVENT, refresh);
  window.addEventListener(LOOP_UPDATED_EVENT, refresh);
  window.addEventListener('storage', refresh);
  return {
    refresh,
    get map() { return map; },
    destroy() {
      window.removeEventListener(RECALL_UPDATED_EVENT, refresh);
      window.removeEventListener(LOOP_UPDATED_EVENT, refresh);
      window.removeEventListener('storage', refresh);
      host.replaceChildren();
    }
  };
}

/** Two compact panels in one host, in the order the learner reads them. */
export function mountLearningLoop(host, options = {}) {
  if (!host) return null;
  const nextHost = node('div', 'loop-next-host');
  const mapHost = node('div', 'loop-map-host');
  const mapWrap = document.createElement('details');
  mapWrap.className = 'loop-map-disclosure';
  mapWrap.open = Boolean(options.mapOpen);
  mapWrap.append(node('summary', undefined, 'Mastery map · stage readiness'), mapHost);
  host.append(nextHost, mapWrap);
  return {
    next: mountNextBestAction(nextHost, options.next),
    map: mountMasteryMap(mapHost, options.map),
    destroy() {
      this.next?.destroy();
      this.map?.destroy();
      host.replaceChildren();
    }
  };
}
