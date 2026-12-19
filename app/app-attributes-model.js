// App attributes.
//
// The Script Board's inspector fields are the schema format for the whole app.
// These attributes write into CSS variables so the unified shell responds to
// the same kind of live, persisted edits as a board script.

import {normalizeFieldValue} from './script-board-model.js';


export const APP_ATTRIBUTE_FIELDS = Object.freeze([
  {key: 'accent', label: 'Accent', type: 'color', default: '#8bffda'},
  {key: 'surface', label: 'Panel tint', type: 'color', default: '#111a28'},
  {key: 'radius', label: 'Corner radius', type: 'range', min: 4, max: 18, step: 1, unit: 'px', default: 10},
  {key: 'text', label: 'Text size', type: 'range', min: 12, max: 17, step: 1, unit: 'px', default: 14},
  {key: 'glow', label: 'Highlight glow', type: 'range', min: 0, max: 100, step: 5, unit: '%', default: 45},
  {
    key: 'density',
    label: 'Density',
    type: 'select',
    default: 'cozy',
    options: [
      {value: 'cozy', label: 'Cozy'},
      {value: 'compact', label: 'Compact'}
    ]
  },
  {key: 'motion', label: 'Animate live marks', type: 'boolean', default: true},
  {key: 'grid', label: 'Background grid', type: 'boolean', default: true}
]);

export const APP_ATTRIBUTE_DEFAULTS = Object.freeze(Object.fromEntries(
  APP_ATTRIBUTE_FIELDS.map(field => [field.key, field.default])
));

const FIELD_BY_KEY = new Map(APP_ATTRIBUTE_FIELDS.map(field => [field.key, field]));

export function appAttributeField(key) {
  return FIELD_BY_KEY.get(String(key || '')) || null;
}

export function normalizeAppAttributes(raw) {
  const source = raw && typeof raw === 'object' ? raw : {};
  const result = {};
  for (const field of APP_ATTRIBUTE_FIELDS) {
    result[field.key] = normalizeFieldValue(
      field,
      Object.hasOwn(source, field.key) ? source[field.key] : field.default
    );
  }
  return result;
}

export function setAppAttribute(attributes, key, value) {
  const field = appAttributeField(key);
  if (!field || !attributes) return attributes;
  attributes[field.key] = normalizeFieldValue(field, value);
  return attributes;
}

export function accentInk(hex) {
  const value = String(hex || '').replace('#', '');
  if (!/^[0-9a-f]{6}$/i.test(value)) return '#08201a';
  const red = parseInt(value.slice(0, 2), 16);
  const green = parseInt(value.slice(2, 4), 16);
  const blue = parseInt(value.slice(4, 6), 16);
  const luminance = (0.299 * red + 0.587 * green + 0.114 * blue) / 255;
  return luminance > 0.58 ? '#08201a' : '#f2fffa';
}

export function applyAppAttributes(attributes, root) {
  const values = normalizeAppAttributes(attributes);
  const target = root || (typeof document !== 'undefined' ? document.documentElement : null);
  if (!target) return values;

  const style = target.style;
  if (style?.setProperty) {
    style.setProperty('--ui-accent', values.accent);
    style.setProperty('--ui-accent-ink', accentInk(values.accent));
    style.setProperty('--ui-surface', values.surface);
    style.setProperty('--ui-radius', values.radius + 'px');
    style.setProperty('--ui-size', values.text + 'px');
    style.setProperty('--ui-glow', values.glow + '%');
    style.setProperty('--ui-gap', values.density === 'compact' ? '7px' : '12px');
  }
  if (target.dataset) {
    target.dataset.density = values.density;
    target.dataset.motion = values.motion ? 'on' : 'off';
    target.dataset.grid = values.grid ? 'on' : 'off';
  }
  return values;
}
