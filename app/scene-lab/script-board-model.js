// Script Board model.
//
// A script is a small scene behaviour with an inspector schema. The board owns
// component instances, their serialized values, and their spatial layout. This
// module has no DOM or canvas dependency so the inspector and persistence can
// be tested without a browser.

export const SCRIPT_BOARD_VERSION = 1;
export const MAX_COMPONENTS = 9;

const numberField = (key, label, min, max, value, extra = {}) => ({
  key, label, type: 'range', min, max, step: 1, default: value, ...extra
});
const selectField = (key, label, value, options) => ({key, label, type: 'select', default: value, options});
const colorField = (key, label, value) => ({key, label, type: 'color', default: value});
const booleanField = (key, label, value) => ({key, label, type: 'boolean', default: value});

export const SCRIPT_LIBRARY = Object.freeze([
  {
    id: 'backdrop',
    name: 'Backdrop',
    glyph: '◒',
    accent: '#7ba7ff',
    group: 'Atmosphere',
    singleton: true,
    blurb: 'Wash the scene with a deep gradient, stars and a quiet grid.',
    summary: ['hue', 'stars'],
    fields: [
      numberField('hue', 'Hue', 0, 360, 226, {unit: '°'}),
      numberField('stars', 'Stars', 0, 160, 74),
      booleanField('grid', 'Ground grid', true),
      booleanField('vignette', 'Vignette', true),
      numberField('glow', 'Center glow', 0, 100, 42, {unit: '%'})
    ]
  },
  {
    id: 'orbit',
    name: 'Orbit',
    glyph: '◌',
    accent: '#8bffda',
    group: 'Motion',
    blurb: 'A body circling the scene with an optional comet trail.',
    summary: ['radius', 'speed', 'color'],
    fields: [
      numberField('radius', 'Radius', 40, 340, 180, {unit: 'px'}),
      numberField('squash', 'Squash', 20, 100, 70, {unit: '%'}),
      numberField('speed', 'Speed', 0.1, 3, 0.8, {step: 0.1, unit: '×'}),
      numberField('size', 'Body size', 2, 22, 8, {unit: 'px'}),
      booleanField('trail', 'Comet trail', true),
      selectField('direction', 'Direction', 'cw', [
        {value: 'cw', label: 'Clockwise'},
        {value: 'ccw', label: 'Counter-clockwise'}
      ]),
      colorField('color', 'Color', '#8bffda')
    ]
  },
  {
    id: 'pulse',
    name: 'Pulse',
    glyph: '◎',
    accent: '#ffd28a',
    group: 'Rhythm',
    blurb: 'Expanding rings on a tempo, radiating from a breathing core.',
    summary: ['bpm', 'reach', 'color'],
    fields: [
      numberField('bpm', 'Tempo', 20, 180, 64, {unit: 'bpm'}),
      numberField('reach', 'Reach', 40, 340, 230, {unit: 'px'}),
      numberField('rings', 'Rings', 1, 5, 3),
      numberField('thickness', 'Thickness', 1, 12, 2, {unit: 'px'}),
      selectField('style', 'Style', 'rings', [
        {value: 'rings', label: 'Rings'},
        {value: 'halo', label: 'Halo'}
      ]),
      colorField('color', 'Color', '#ffd28a')
    ]
  },
  {
    id: 'particles',
    name: 'Particles',
    glyph: '✦',
    accent: '#b7a7ff',
    group: 'Motion',
    blurb: 'A drifting field of tiny lights with its own gravity.',
    summary: ['count', 'shape', 'color'],
    fields: [
      numberField('count', 'Count', 12, 240, 90),
      selectField('shape', 'Motion', 'drift', [
        {value: 'drift', label: 'Drift'},
        {value: 'rain', label: 'Rain'},
        {value: 'burst', label: 'Burst'}
      ]),
      numberField('speed', 'Speed', 0.1, 2.5, 0.6, {step: 0.1, unit: '×'}),
      numberField('spread', 'Spread', 20, 400, 220, {unit: 'px'}),
      numberField('size', 'Size', 1, 8, 2, {step: 0.5, unit: 'px'}),
      numberField('gravity', 'Gravity', -1.5, 1.5, 0.2, {step: 0.1}),
      colorField('color', 'Color', '#b7a7ff')
    ]
  },
  {
    id: 'wave',
    name: 'Wave',
    glyph: '≋',
    accent: '#8ec8ff',
    group: 'Rhythm',
    blurb: 'Stacked sine lines that answer to amplitude and frequency.',
    summary: ['amplitude', 'frequency', 'color'],
    fields: [
      numberField('amplitude', 'Amplitude', 0, 70, 22, {unit: 'px'}),
      numberField('frequency', 'Frequency', 1, 8, 2.4, {step: 0.1}),
      numberField('speed', 'Speed', 0.1, 4, 1.1, {step: 0.1, unit: '×'}),
      numberField('lines', 'Lines', 1, 7, 3),
      booleanField('mirror', 'Mirror', true),
      colorField('color', 'Color', '#8ec8ff')
    ]
  },
  {
    id: 'scan',
    name: 'Scan',
    glyph: '▤',
    accent: '#8ec8ff',
    group: 'Motion',
    blurb: 'A clean sweeping band that scans the whole scene.',
    summary: ['direction', 'speed', 'color'],
    fields: [
      selectField('direction', 'Direction', 'vertical', [
        {value: 'vertical', label: 'Vertical'},
        {value: 'horizontal', label: 'Horizontal'}
      ]),
      numberField('speed', 'Speed', 0.1, 4, 0.7, {step: 0.1, unit: '×'}),
      numberField('thickness', 'Band', 2, 30, 9, {unit: 'px'}),
      numberField('opacity', 'Opacity', 5, 80, 26, {unit: '%'}),
      colorField('color', 'Color', '#8ec8ff')
    ]
  },
  {
    id: 'label',
    name: 'Label',
    glyph: 'T',
    accent: '#ff9c9c',
    group: 'Annotation',
    blurb: 'Pin a piece of language into the live scene.',
    summary: ['text', 'size', 'color'],
    fields: [
      {key: 'text', label: 'Text', type: 'text', default: 'HELLO, FIELD', maxLength: 40},
      numberField('x', 'X position', 5, 95, 50, {unit: '%'}),
      numberField('y', 'Y position', 8, 92, 82, {unit: '%'}),
      numberField('size', 'Size', 10, 72, 26, {unit: 'px'}),
      selectField('align', 'Alignment', 'center', [
        {value: 'left', label: 'Left'},
        {value: 'center', label: 'Center'},
        {value: 'right', label: 'Right'}
      ]),
      booleanField('glow', 'Glow', true),
      colorField('color', 'Color', '#ff9c9c')
    ]
  }
]);

const SCRIPT_BY_ID = new Map(SCRIPT_LIBRARY.map(script => [script.id, script]));
let componentCounter = 0;

export function scriptById(id) {
  return SCRIPT_BY_ID.get(String(id || '')) || null;
}

export function fieldById(scriptId, key) {
  return scriptById(scriptId)?.fields.find(field => field.key === key) || null;
}

export function clamp(value, minimum, maximum) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.min(maximum, Math.max(minimum, number)) : minimum;
}

function normalizeColor(value, fallback) {
  const text = String(value ?? '').trim().toLowerCase();
  if (/^#[0-9a-f]{6}$/.test(text)) return text;
  if (/^#[0-9a-f]{3}$/.test(text)) return '#' + text.slice(1).split('').map(part => part + part).join('');
  return fallback;
}

function normalizeNumber(field, value) {
  let number = Number(value);
  if (!Number.isFinite(number)) number = field.default;
  const minimum = Number.isFinite(field.min) ? field.min : -Infinity;
  const maximum = Number.isFinite(field.max) ? field.max : Infinity;
  number = Math.min(maximum, Math.max(minimum, number));
  const step = Number(field.step) > 0 ? Number(field.step) : 0;
  if (step) {
    const base = Number.isFinite(minimum) && minimum !== -Infinity ? minimum : 0;
    number = Math.round((number - base) / step) * step + base;
    number = Number(number.toFixed(6));
    if (number > maximum) number = maximum;
    if (number < minimum) number = minimum;
  }
  return number;
}

export function normalizeFieldValue(field, value) {
  if (!field) return value;
  if (field.type === 'range' || field.type === 'number') return normalizeNumber(field, value);
  if (field.type === 'boolean') {
    if (typeof value === 'string') return value === 'true' || value === '1' || value === 'on';
    return Boolean(value);
  }
  if (field.type === 'color') return normalizeColor(value, field.default);
  if (field.type === 'select') {
    const text = String(value ?? '');
    return field.options.some(option => option.value === text) ? text : field.default;
  }
  if (field.type === 'text') return String(value ?? '').slice(0, field.maxLength || 80);
  return value;
}

export function normalizeValues(scriptId, values = {}) {
  const script = scriptById(scriptId);
  if (!script) return {};
  const result = {};
  for (const field of script.fields) {
    result[field.key] = normalizeFieldValue(field, Object.hasOwn(values || {}, field.key) ? values[field.key] : field.default);
  }
  return result;
}

function safeId(value, scriptId) {
  const cleaned = String(value ?? '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  return cleaned || uniqueComponentId(scriptId);
}

function uniqueComponentId(scriptId) {
  componentCounter += 1;
  return String(scriptId || 'script') + '-' + componentCounter.toString(36);
}

export function createComponent(scriptId, options = {}) {
  const script = scriptById(scriptId);
  if (!script) return null;
  return {
    id: safeId(options.id, script.id),
    scriptId: script.id,
    x: clamp(options.x ?? 0.5, 0.02, 0.96),
    y: clamp(options.y ?? 0.5, 0.02, 0.96),
    enabled: options.enabled !== false,
    values: normalizeValues(script.id, options.values)
  };
}

export function createSampleBoard() {
  return {
    version: SCRIPT_BOARD_VERSION,
    components: [
      createComponent('backdrop', {id: 'sample-backdrop', x: 0.17, y: 0.17}),
      createComponent('orbit', {id: 'sample-orbit', x: 0.5, y: 0.17}),
      createComponent('pulse', {id: 'sample-pulse', x: 0.83, y: 0.17}),
      createComponent('particles', {id: 'sample-particles', x: 0.17, y: 0.47}),
      createComponent('scan', {id: 'sample-scan', x: 0.83, y: 0.47}),
      createComponent('wave', {id: 'sample-wave', x: 0.17, y: 0.78}),
      createComponent('label', {id: 'sample-label', x: 0.5, y: 0.47})
    ]
  };
}

const TIDY_SLOTS = Object.freeze([
  [0.17, 0.17], [0.5, 0.17], [0.83, 0.17],
  [0.17, 0.47], [0.5, 0.47], [0.83, 0.47],
  [0.17, 0.78], [0.5, 0.78], [0.83, 0.78]
]);

export const BOARD_COMPACT_HEIGHT = 396;
export function boardUsesCompactLayout(height) {
  const measured = Number(height);
  return Number.isFinite(measured) && measured > 0 && measured < BOARD_COMPACT_HEIGHT;
}

export function tidyLayout(board) {
  if (!board || !Array.isArray(board.components)) return board;
  const ranked = [...board.components].sort((a, b) => a.y - b.y || a.x - b.x);
  const positions = new Map(ranked.map((component, index) => [component.id, TIDY_SLOTS[index % TIDY_SLOTS.length]]));
  for (const component of board.components) {
    const [x, y] = positions.get(component.id);
    component.x = x;
    component.y = y;
  }
  return board;
}

export function nextComponentPosition(board) {
  const components = board?.components || [];
  for (const [x, y] of TIDY_SLOTS) {
    if (!components.some(component => Math.abs(component.x - x) < 0.12 && Math.abs(component.y - y) < 0.1)) {
      return {x, y};
    }
  }
  const index = Math.max(0, components.length % TIDY_SLOTS.length);
  return {x: TIDY_SLOTS[index][0], y: TIDY_SLOTS[index][1]};
}

export function normalizeComponent(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const script = scriptById(raw.scriptId || raw.script);
  if (!script) return null;
  return createComponent(script.id, {
    id: raw.id,
    x: raw.x,
    y: raw.y,
    enabled: raw.enabled,
    values: raw.values
  });
}

export function normalizeBoard(raw) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.components)) return null;
  const components = [];
  const ids = new Set();
  const singletons = new Set();
  for (const candidate of raw.components.slice(0, MAX_COMPONENTS)) {
    const component = normalizeComponent(candidate);
    if (!component) continue;
    const script = scriptById(component.scriptId);
    if (script?.singleton && singletons.has(script.id)) continue;
    if (script?.singleton) singletons.add(script.id);
    if (ids.has(component.id)) component.id = uniqueComponentId(component.scriptId);
    ids.add(component.id);
    components.push(component);
  }
  return {version: SCRIPT_BOARD_VERSION, components};
}

export function addComponent(board, scriptId, position = {}) {
  if (!board || !Array.isArray(board.components)) return null;
  if (board.components.length >= MAX_COMPONENTS) return null;
  const script = scriptById(scriptId);
  if (script?.singleton && board.components.some(component => component.scriptId === script.id)) return null;
  const point = position && Number.isFinite(Number(position.x)) && Number.isFinite(Number(position.y))
    ? position
    : nextComponentPosition(board);
  const component = createComponent(scriptId, point);
  if (!component) return null;
  while (board.components.some(item => item.id === component.id)) component.id = uniqueComponentId(scriptId);
  board.components.push(component);
  return component;
}

export function findComponent(board, id) {
  return board?.components?.find(component => component.id === id) || null;
}

export function removeComponent(board, id) {
  const index = board?.components?.findIndex(component => component.id === id) ?? -1;
  if (index < 0) return false;
  board.components.splice(index, 1);
  return true;
}

export function duplicateComponent(board, id) {
  const source = findComponent(board, id);
  if (!source || board.components.length >= MAX_COMPONENTS) return null;
  const script = scriptById(source.scriptId);
  if (script?.singleton) return null;
  const point = nextComponentPosition(board);
  const duplicate = createComponent(source.scriptId, {
    x: point.x,
    y: point.y,
    enabled: source.enabled,
    values: source.values
  });
  if (!duplicate) return null;
  board.components.push(duplicate);
  return duplicate;
}

export function updateField(board, id, key, value) {
  const component = findComponent(board, id);
  if (!component) return null;
  const field = fieldById(component.scriptId, key);
  if (!field) return null;
  component.values[key] = normalizeFieldValue(field, value);
  return component;
}

export function setComponentEnabled(board, id, enabled) {
  const component = findComponent(board, id);
  if (!component) return null;
  component.enabled = Boolean(enabled);
  return component;
}

export function moveComponent(board, id, x, y) {
  const component = findComponent(board, id);
  if (!component) return null;
  component.x = clamp(x, 0.02, 0.96);
  component.y = clamp(y, 0.02, 0.96);
  return component;
}

export function layerComponent(board, id, direction) {
  const index = board?.components?.findIndex(component => component.id === id) ?? -1;
  if (index < 0) return false;
  const target = Math.max(0, Math.min(board.components.length - 1, index + (direction < 0 ? -1 : 1)));
  if (target === index) return false;
  const [component] = board.components.splice(index, 1);
  board.components.splice(target, 0, component);
  return true;
}

export function formatNumber(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return '0';
  return Number(number.toFixed(2)).toString();
}

export function formatFieldValue(field, value) {
  if (!field) return String(value ?? '');
  if (field.type === 'range' || field.type === 'number') return formatNumber(value) + (field.unit || '');
  if (field.type === 'boolean') return value ? 'on' : 'off';
  if (field.type === 'select') return field.options.find(option => option.value === value)?.label || String(value);
  if (field.type === 'text') return value ? '“' + String(value) + '”' : 'empty';
  return String(value ?? '');
}

export function componentSummary(component) {
  const script = scriptById(component?.scriptId);
  if (!script) return '';
  return (script.summary || [])
    .map(key => {
      const field = script.fields.find(item => item.key === key);
      return field ? field.label + ' ' + formatFieldValue(field, component.values[key]) : '';
    })
    .filter(Boolean)
    .join(' · ');
}

export function sceneSummary(board) {
  const components = board?.components || [];
  if (!components.length) return 'The scene is empty. Drag a script onto the board to begin.';
  const names = components.map(component => scriptById(component.scriptId)?.name).filter(Boolean);
  return 'A live scene with ' + components.length + ' script' + (components.length === 1 ? '' : 's') + ': ' + names.join(', ') + '.';
}
