// Shared DOM for value-lens cells and stats. The live preview and the trace
// insight card both render the same ordered strip model.

export function node(tag, cls, text) {
  const el = document.createElement(tag);
  el.className = cls;
  if (text !== undefined) el.textContent = text;
  return el;
}

export function lensStats(stats) {
  const row = node('div', 'flow-stats');
  for (const stat of stats) row.append(node('span', 'flow-stat', stat));
  return row;
}

export function lensGauge(percent) {
  const gauge = node('div', 'flow-gauge');
  gauge.setAttribute('aria-hidden', 'true');
  const fill = node('i', 'flow-gauge-fill');
  fill.style.width = Math.max(2, Math.round(Number(percent) || 0)) + '%';
  gauge.append(fill);
  return gauge;
}

export function lensStrip(lens) {
  const strip = node('div', 'flow-strip');
  strip.setAttribute('role', 'list');
  strip.setAttribute('aria-label', lens.kind === 'string' ? 'Characters in order' : 'Items in order');
  for (const cell of lens.cells) {
    const item = node('div', 'flow-cell' + (cell.repeat ? ' is-repeat' : ''));
    item.dataset.tone = cell.tone;
    if (cell.count > 1) item.dataset.count = '×' + cell.count;
    item.setAttribute('role', 'listitem');
    item.style.setProperty('--i', String(Math.min(cell.index, 15)));
    const times = cell.count > 1 ? ' · appears ' + cell.count + ' times' : '';
    item.title = 'Index ' + cell.index + ' · ' + cell.title + times;
    item.setAttribute('aria-label', 'Index ' + cell.index + ': ' + cell.title + times);
    item.append(node('small', 'flow-cell-index', String(cell.index)), node('code', 'flow-cell-value', cell.display));
    strip.append(item);
  }
  if (lens.more > 0) {
    const more = node('div', 'flow-cell-more', '+' + lens.more);
    more.setAttribute('role', 'listitem');
    more.setAttribute('aria-label', lens.more + ' more');
    strip.append(more);
  }
  return strip;
}
