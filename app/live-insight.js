// Compact, scene-language summary for the right-hand auto-run panel.
// The scene model stays the only source of truth for iteration, condition and
// value details; this module only turns one selected step into readable DOM.

import {buildSceneModel, eventLabel} from './execution-scene-model.js';
import {buildTokenLens, parseArrayTokens} from '../src/value-lens.js';
import {node as element, lensStrip, lensGauge} from './value-lens-view.js';

function clear(host) {
  if (!host) return;
  host.hidden = true;
  host.replaceChildren();
  delete host.dataset.event;
}

export function liveInsightIndex(steps, source = '') {
  const list = Array.isArray(steps) ? steps.filter(step => step && typeof step === 'object') : [];
  let fallback = 0;
  for (let index = list.length - 1; index >= 0; index -= 1) {
    if (list[index].event === 'end') continue;
    if (!fallback) fallback = index;
    const model = buildSceneModel({source, steps: list, index});
    if (model.iteration || model.condition || model.recentCondition) return index;
  }
  return fallback;
}

function cellsFor(value) {
  if (value?.kind === 'array' && Array.isArray(value.cells)) return value.cells;
  if (value?.kind === 'string' && Array.isArray(value.characters)) return value.characters;
  return [];
}

function caption(text) {
  return element('span', 'live-caption', text);
}

function valueLens(value) {
  if (!value || value.missing) return null;
  if (value.kind === 'array' || value.kind === 'string') {
    const parsed = value.kind === 'array' ? parseArrayTokens(value.display) : null;
    const tokens = value.kind === 'array' ? (parsed || value.cells) : value.characters;
    if (!Array.isArray(tokens) || !tokens.length) return null;
    const size = Number(value.size);
    const total = Number.isFinite(size) ? Math.max(tokens.length, size) : tokens.length;
    const lens = buildTokenLens(tokens, {kind: value.kind, total, maxCells: 10});
    const stats = lens.stats.join(' · ');
    const wrap = element('div', 'live-value-lens');
    wrap.dataset.kind = value.kind;
    const note = element('small', 'live-value-stats', stats);
    note.title = stats;
    wrap.append(lensStrip(lens), note);
    return wrap;
  }
  if (value.kind === 'number' && Number.isFinite(value.number)) {
    const wrap = element('div', 'live-value-lens');
    wrap.dataset.kind = 'number';
    wrap.dataset.sign = value.number < 0 ? 'negative' : value.number === 0 ? 'zero' : 'positive';
    const magnitude = Math.max(0, Math.min(1, Number(value.magnitude) || 0));
    const gauge = lensGauge(magnitude * 100);
    gauge.classList.add('live-value-gauge');
    wrap.append(gauge);
    return wrap;
  }
  return null;
}

function addValues(host, model) {
  const hiddenNames = model.iteration ? new Set([model.iteration.parent.name, model.iteration.item.name]) : new Set();
  const values = model.variables
    .filter(value => !value.missing && !hiddenNames.has(value.name))
    .slice(0, 4);
  if (!values.length) return;
  const card = element('section', 'live-values');
  card.append(caption('VALUES'));
  for (const value of values) {
    const visual = valueLens(value);
    const row = element('div', `live-value${value.changed ? ' is-changed' : ''}${visual ? ' has-lens' : ''}`);
    const line = element('div', 'live-value-row');
    line.append(element('code', 'live-value-name', value.name));
    line.append(element('span', 'live-value-text', value.changed && value.previous ? value.previous + ' → ' : '= '));
    line.append(element('code', 'live-value-display', value.display));
    row.append(line);
    if (visual) row.append(visual);
    card.append(row);
  }
  host.append(card);
}

export function renderLiveInsight(host, {source = '', trace = null, index = null} = {}) {
  if (!host) return null;
  const steps = Array.isArray(trace?.steps) ? trace.steps : [];
  if (!steps.length) {
    clear(host);
    return null;
  }
  // The selected replay step wins, so this panel and the focus card describe
  // the same iteration, including a trailing END step.
  const selected = Number.isInteger(index) ? Math.max(0, Math.min(steps.length - 1, index)) : null;
  const active = selected !== null ? selected : liveInsightIndex(steps, source);
  const model = buildSceneModel({source, steps, index: active});
  if (model.empty) {
    clear(host);
    return null;
  }
  // A terminal END step has no variable snapshot of its own. Keep the END
  // header and line (so the panel still follows the scene), but carry the last
  // informative step's values into the card instead of showing an empty panel.
  let valueModel = model;
  if (steps[active]?.event === 'end') {
    const lastRich = liveInsightIndex(steps, source);
    if (lastRich !== active && lastRich >= 0) valueModel = buildSceneModel({source, steps, index: lastRich});
  }

  const focus = model.condition ? 'condition' : model.iteration ? 'iteration' : model.recentCondition ? 'condition' : model.event;
  host.hidden = false;
  host.dataset.event = focus;
  host.replaceChildren();

  const head = element('div', 'live-insight-head');
  const pill = element('span', 'live-event-pill', eventLabel(focus).toUpperCase());
  pill.dataset.event = focus;
  head.append(pill, element('span', 'live-step', 'STEP ' + (model.index + 1) + ' / ' + model.total));
  host.append(head);

  const line = element('div', 'live-line');
  line.append(element('span', 'live-line-number', 'LINE ' + model.activeLine));
  const activeSource = model.code.lines.find(item => item.active)?.text?.trim();
  if (activeSource) line.append(element('code', 'live-source-snippet', activeSource));
  host.append(line);

  const iteration = model.iteration;
  if (iteration) {
    const card = element('section', 'live-iteration');
    const top = element('div', 'live-iteration-top');
    top.append(caption('ITERATING'));
    top.append(element('code', 'live-name', iteration.parent.name));
    top.append(element('span', 'live-count', iteration.parent.display));
    card.append(top);

    const cells = cellsFor(iteration.parent).slice(0, 12);
    if (cells.length) {
      const strip = element('div', 'live-cells');
      const active = new Set(iteration.activeIndexes || []);
      cells.forEach((cell, index) => {
        const item = element('span', 'live-cell' + (active.has(index) ? ' is-active' : ''), cell);
        strip.append(item);
      });
      if (cellsFor(iteration.parent).length > cells.length) strip.append(element('span', 'live-more', '…'));
      card.append(strip);
    }

    const current = element('div', 'live-iteration-current');
    current.append(caption('CURRENT'));
    current.append(element('code', 'live-name', iteration.item.name));
    current.append(element('code', 'live-value-display', iteration.item.display));
    card.append(current);

    if (iteration.result) {
      const produced = element('div', 'live-iteration-produced');
      produced.append(caption('PRODUCED'));
      produced.append(element('code', 'live-value-display', iteration.result));
      card.append(produced);
    }

    if (iteration.expression) {
      const body = element('div', 'live-expression');
      body.append(caption('BODY'));
      body.append(element('code', 'live-expression-code', iteration.expression));
      card.append(body);
    }
    host.append(card);
  }

  const condition = model.condition || model.recentCondition;
  if (condition) {
    const card = element('section', 'live-condition');
    card.dataset.truth = String(condition.truth);
    const label = model.condition ? 'CONDITION' : 'LAST CONDITION';
    card.append(caption(label));
    card.append(element('code', 'live-condition-text', condition.text));
    card.append(element('strong', 'live-truth', condition.truth ? 'TRUE' : 'FALSE'));
    host.append(card);
  }

  addValues(host, valueModel);
  return model;
}

export function clearLiveInsight(host) {
  clear(host);
}