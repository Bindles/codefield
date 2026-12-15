// Bounded, pure value model for the Playground value lens.
// It turns one literal preview value into ordered cells, frequency bars and
// short stats. Display tokens from a trace snapshot reuse the same cell rules.
// It never evaluates learner code or reads the DOM.

const TONES = ['mint', 'lilac', 'blue', 'peach'];
export const MAX_LENS_CELLS = 16;
const MAX_BARS = 80;
const MAX_SAMPLE = 200;

function formatValue(value) {
  if (typeof value === 'string') return JSON.stringify(value);
  if (typeof value === 'bigint') return String(value) + 'n';
  if (typeof value === 'number' && !Number.isFinite(value)) return String(value);
  if (value === undefined) return 'undefined';
  try {
    const text = JSON.stringify(value);
    return text === undefined ? String(value) : text;
  } catch {
    return String(value);
  }
}

function clip(text, max) {
  const value = String(text);
  return value.length > max ? value.slice(0, max - 1) + '…' : value;
}

function toneFor(key) {
  let hash = 2166136261;
  for (const character of String(key)) {
    hash ^= character.codePointAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return TONES[(hash >>> 0) % TONES.length];
}

function safeGlyphs(text, {space = false} = {}) {
  return [...String(text)].map(character => {
    if (character === '\n') return '↵';
    if (character === '\t') return '⇥';
    if (character === '\r') return '␍';
    if (character === ' ' && space) return '␠';
    return character.codePointAt(0) < 32 ? '·' : character;
  }).join('');
}

function countLabel(count, unit) {
  if (unit === 'items') return `${count} ${count === 1 ? 'item' : 'items'}`;
  if (unit === 'chars') return `${count} ${count === 1 ? 'char' : 'chars'}`;
  return `${count} ${unit}`;
}

function displayOf(item, character = false) {
  if (character) return safeGlyphs(item, {space: true});
  if (typeof item === 'string') return item ? clip(safeGlyphs(item, {space: true}), 12) : '""';
  if (typeof item === 'number') return Object.is(item, -0) ? '-0' : String(item);
  if (typeof item === 'bigint') return String(item) + 'n';
  if (item === null) return 'null';
  if (item === undefined) return 'undefined';
  if (typeof item === 'boolean') return String(item);
  return clip(formatValue(item), 12);
}

function itemKey(item) {
  return formatValue(item);
}

function countItems(items) {
  const counts = new Map();
  for (const item of items) {
    const key = itemKey(item);
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  return counts;
}

function entriesFor(items, character = false) {
  return items.map(item => ({
    key: itemKey(item),
    display: displayOf(item, character),
    title: formatValue(item)
  }));
}

function countsFor(entries) {
  const counts = new Map();
  for (const entry of entries) counts.set(entry.key, (counts.get(entry.key) || 0) + 1);
  return counts;
}

function cellsForEntries(entries, maxCells, counts) {
  return entries.slice(0, maxCells).map((entry, index) => {
    const count = counts.get(entry.key) || 1;
    return {
      index,
      key: entry.key,
      display: entry.display,
      title: entry.title,
      count,
      repeat: count > 1,
      tone: toneFor(entry.key)
    };
  });
}

function listStats(entries, counts, total, unit, numericItems = null) {
  const unique = counts.size;
  const repeats = entries.length - unique;
  const stats = [countLabel(total, unit), `${unique} unique`];
  if (repeats > 0) stats.push(`${repeats} ${repeats === 1 ? 'repeat' : 'repeats'}`);
  if (numericItems) {
    let min = Infinity, max = -Infinity;
    for (const item of numericItems) {
      if (item < min) min = item;
      if (item > max) max = item;
    }
    stats.push(`min ${min}`, `max ${max}`);
  }
  return stats;
}

function barsForList(items) {
  const sample = items.slice(0, MAX_SAMPLE);
  const counts = countItems(sample);
  const rows = [...counts.entries()].slice(0, MAX_BARS);
  const scale = Math.max(1, ...rows.map(([, count]) => count));
  return {
    bars: rows.map(([key, count]) => ({
      key,
      display: String(count),
      width: Math.round((count / scale) * 100),
      numeric: true
    })),
    truncated: counts.size > MAX_BARS,
    sample
  };
}

/**
 * Split a flat array display into typed tokens while keeping quotes, so trace
 * values such as [1, "1", 1] stay distinct. Nested collections are rejected
 * and fall back to the scene's display cells.
 */
export function parseArrayTokens(display) {
  const text = String(display ?? '').trim();
  if (!text.startsWith('[') || !text.endsWith(']')) return null;
  const body = text.slice(1, -1).trim();
  if (!body) return [];
  let quote = '', escaped = false, depth = 0, current = '';
  const parts = [];
  for (const character of body) {
    if (escaped) {
      current += character;
      escaped = false;
      continue;
    }
    if (character === '\\') {
      current += character;
      escaped = true;
      continue;
    }
    if (quote) {
      current += character;
      if (character === quote) quote = '';
      continue;
    }
    if (character === '"' || character === "'") {
      current += character;
      quote = character;
      continue;
    }
    if (character === '[' || character === '{' || character === '(') depth++;
    if (character === ']' || character === '}' || character === ')') depth--;
    if (character === ',' && depth === 0) {
      parts.push(current.trim());
      current = '';
      continue;
    }
    current += character;
  }
  if (quote || depth !== 0 || escaped) return null;
  if (current.trim() || body.endsWith(',')) parts.push(current.trim());
  if (parts.length > MAX_SAMPLE) return null;
  return parts.map(part => {
    const raw = part.trim();
    return raw ? {key: raw, display: raw, title: raw} : {key: '·', display: '·', title: '·'};
  });
}

function tokenEntries(tokens, character) {
  return tokens.map(token => {
    if (token && typeof token === 'object') {
      const raw = String(token.display ?? token.key ?? '');
      return {
        key: String(token.key ?? raw),
        display: raw ? clip(raw, 12) : '""',
        title: String(token.title ?? (raw || '""'))
      };
    }
    const text = String(token);
    const display = character ? safeGlyphs(text, {space: true}) : safeGlyphs(text);
    return {
      key: text,
      display: text ? clip(display, 12) : '""',
      title: character || !text.trim() ? JSON.stringify(text) : text
    };
  });
}

/**
 * Build a compact lens from display tokens already extracted from a trace
 * snapshot. Tokens may be strings or {key, display, title} entries that keep
 * typed displays distinct. They are treated as display strings, not evaluated.
 */
export function buildTokenLens(tokens = [], {kind = 'array', total = null, maxCells = MAX_LENS_CELLS} = {}) {
  const list = Array.isArray(tokens) ? tokens : [];
  const limit = Math.max(1, Math.min(MAX_LENS_CELLS, Number(maxCells) || MAX_LENS_CELLS));
  const isCharacter = kind === 'string';
  const numericTotal = Number(total);
  const size = Number.isFinite(numericTotal) && numericTotal > list.length ? Math.floor(numericTotal) : list.length;
  const entries = tokenEntries(list, isCharacter);
  const counts = countsFor(entries);
  const cells = cellsForEntries(entries, limit, counts);
  const unit = isCharacter ? 'chars' : 'items';
  const stats = size > entries.length
    ? [countLabel(size, unit), `first ${Math.min(cells.length, entries.length)} shown`]
    : listStats(entries, counts, size, unit);
  return {
    kind: isCharacter ? 'string' : 'array',
    kindLabel: isCharacter ? 'String' : 'Array',
    scalar: false,
    cells,
    more: Math.max(0, size - cells.length),
    stats
  };
}

/**
 * Build the preview lens for one bounded value.
 * Strings and arrays get ordered cells; duplicates share a tone and carry a
 * count. Objects get proportional entry bars; numbers get a log gauge.
 */
export function buildValueLens(value, {maxCells = MAX_LENS_CELLS} = {}) {
  const cellLimit = Math.max(1, Math.min(MAX_LENS_CELLS, Number(maxCells) || MAX_LENS_CELLS));

  if (typeof value === 'number' && Number.isFinite(value)) {
    const sign = value > 0 ? 'positive' : value < 0 ? 'negative' : 'zero';
    const magnitude = Math.max(0, Math.min(1, Math.log10(Math.abs(value) + 1) / 4));
    return {
      kind: 'number',
      kindLabel: Number.isInteger(value) ? 'Integer' : 'Decimal',
      scalar: true,
      display: formatValue(value),
      number: value,
      sign,
      magnitudePercent: Math.max(2, Math.round(magnitude * 100)),
      stats: [sign[0].toUpperCase() + sign.slice(1)],
      note: 'Magnitude on a log scale'
    };
  }

  if (typeof value === 'string') {
    const characters = [...value];
    const entries = entriesFor(characters, true);
    const counts = countsFor(entries);
    const {bars, truncated, sample} = barsForList(characters);
    return {
      kind: 'string',
      kindLabel: 'String',
      scalar: false,
      cells: cellsForEntries(entries, cellLimit, counts),
      more: Math.max(0, characters.length - cellLimit),
      stats: listStats(entries, counts, characters.length, 'chars'),
      barNote: `Frequency · ${countLabel(sample.length, 'chars')}${characters.length > sample.length ? ' (sample)' : ''}`,
      bars,
      barsTruncated: truncated,
      truncatedNote: truncated ? 'First ' + MAX_BARS + ' entries' : ''
    };
  }

  if (Array.isArray(value)) {
    const entries = entriesFor(value);
    const counts = countsFor(entries);
    const {bars, truncated, sample} = barsForList(value);
    const numeric = value.length > 0 && value.every(item => typeof item === 'number' && Number.isFinite(item));
    return {
      kind: 'array',
      kindLabel: 'Array',
      scalar: false,
      cells: cellsForEntries(entries, cellLimit, counts),
      more: Math.max(0, value.length - cellLimit),
      stats: listStats(entries, counts, value.length, 'items', numeric ? value : null),
      barNote: `Frequency · ${countLabel(sample.length, 'items')}${value.length > sample.length ? ' (sample)' : ''}`,
      bars,
      barsTruncated: truncated,
      truncatedNote: truncated ? 'First ' + MAX_BARS + ' entries' : ''
    };
  }

  if (value !== null && typeof value === 'object') {
    const entries = Object.entries(value);
    const sample = entries.slice(0, MAX_BARS);
    const scale = Math.max(1, ...sample.map(([, item]) => typeof item === 'number' && Number.isFinite(item) ? Math.abs(item) : 0));
    return {
      kind: 'object',
      kindLabel: 'Object',
      scalar: false,
      stats: [`${entries.length} ${entries.length === 1 ? 'entry' : 'entries'}`],
      barNote: `Entries · ${entries.length}`,
      bars: sample.map(([key, item]) => {
        const numeric = typeof item === 'number' && Number.isFinite(item);
        const full = formatValue(item);
        return {
          key,
          display: clip(full, 36),
          title: `${key} = ${full}`,
          width: numeric ? Math.round((Math.abs(item) / scale) * 100) : 0,
          numeric
        };
      }),
      barsTruncated: entries.length > sample.length,
      truncatedNote: entries.length > sample.length ? 'First ' + MAX_BARS + ' entries' : ''
    };
  }

  const kindLabel = value === null ? 'Null' : typeof value === 'boolean' ? 'Boolean' : 'Value';
  return {
    kind: 'scalar',
    kindLabel,
    scalar: true,
    display: formatValue(value),
    stats: value === null ? ['Null'] : typeof value === 'boolean' ? [value ? 'True' : 'False'] : []
  };
}
