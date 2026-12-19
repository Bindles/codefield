// Trace 2.0 canonical diffs.
//
// `diffValues` compares live runtime values before formatting, so it can report
// nested paths such as `nums[2]` or `seen["a"]`. `diffSnapshots` compares two
// canonical snapshots and reports top-level bindings only; it is the honest
// fallback for adapters that can expose formatted values but not live ones.

import { createValueFormatter, readOwnValue } from './trace-format.js';

const IDENTIFIER = /^[A-Za-z_$][\w$]*$/;

function kindOf(value) {
  if (Array.isArray(value)) return 'array';
  if (value instanceof Map) return 'map';
  if (value instanceof Set) return 'set';
  if (value && typeof value === 'object') return 'object';
  return 'scalar';
}

function nativeSize(value, kind) {
  try {
    const prototype = kind === 'map' ? Map.prototype : Set.prototype;
    const descriptor = Object.getOwnPropertyDescriptor(prototype, 'size');
    return descriptor && typeof descriptor.get === 'function' ? descriptor.get.call(value) : undefined;
  } catch {
    return undefined;
  }
}

function sizeOf(value, kind) {
  try {
    if (kind === 'array') {
      const length = readOwnValue(value, 'length');
      return length.found ? length.value : 0;
    }
    if (kind === 'map' || kind === 'set') return nativeSize(value, kind);
    if (kind === 'object') return ownEntries(value)?.size;
  } catch {
    return undefined;
  }
  return undefined;
}

function ownEntries(value) {
  let keys;
  try { keys = Object.keys(value); } catch { return null; }
  const entries = new Map();
  for (const key of keys) {
    let descriptor;
    try { descriptor = Object.getOwnPropertyDescriptor(value, key); } catch { continue; }
    if (!descriptor || !Object.hasOwn(descriptor, 'value')) continue;
    entries.set(key, descriptor.value);
  }
  return entries;
}

function pathForObjectKey(base, key) {
  return IDENTIFIER.test(key) ? (base ? base + '.' + key : key) : base + '[' + JSON.stringify(key) + ']';
}

function pathForIndex(base, index) {
  return base + '[' + index + ']';
}

function pathForMapKey(base, key) {
  if (typeof key === 'string') return base + '[' + JSON.stringify(key) + ']';
  if (typeof key === 'number' || typeof key === 'boolean' || typeof key === 'bigint') return base + '[' + String(key) + ']';
  if (key === null) return base + '[null]';
  return null;
}

function memberDescriptor(index) {
  return { type: index.type, display: index.display };
}

/**
 * Diff two live values. The result uses canonical change descriptors.
 * @param {unknown} before
 * @param {unknown} after
 * @param {{format?: Function, maxChanges?: number}} options
 */
export function diffValues(before, after, options = {}) {
  const formatter = options.formatter || createValueFormatter();
  const format = options.format || (value => formatter.format(value));
  const maxChanges = options.maxChanges ?? 200;
  const changes = [];

  const push = change => {
    if (changes.length < maxChanges) changes.push(change);
  };

  const set = (path, prev, next) => push({
    kind: 'set',
    path: path || 'value',
    before: format(prev),
    after: format(next)
  });

  const add = (path, value, sizeBefore, sizeAfter) => push({
    kind: 'add',
    path,
    before: null,
    after: format(value),
    ...(sizeBefore === undefined ? {} : { sizeBefore }),
    ...(sizeAfter === undefined ? {} : { sizeAfter })
  });

  const remove = (path, value, sizeBefore, sizeAfter) => push({
    kind: 'remove',
    path,
    before: format(value),
    after: null,
    ...(sizeBefore === undefined ? {} : { sizeBefore }),
    ...(sizeAfter === undefined ? {} : { sizeAfter })
  });

  const resize = (path, sizeBefore, sizeAfter) => push({
    kind: 'resize',
    path,
    before: null,
    after: null,
    ...(sizeBefore === undefined ? {} : { sizeBefore }),
    ...(sizeAfter === undefined ? {} : { sizeAfter })
  });

  function walk(prev, next, path, depth) {
    if (Object.is(prev, next)) return;
    const prevKind = kindOf(prev);
    const nextKind = kindOf(next);
    if (prevKind === 'scalar' && nextKind === 'scalar') {
      set(path, prev, next);
      return;
    }
    if (prevKind !== nextKind) {
      set(path, prev, next);
      return;
    }
    const startCount = changes.length;
    const prevSize = sizeOf(prev, prevKind);
    const nextSize = sizeOf(next, nextKind);

    if (prevKind === 'array') {
      const prevLength = readOwnValue(prev, 'length');
      const nextLength = readOwnValue(next, 'length');
      const length = Math.max(prevLength.found ? prevLength.value : 0, nextLength.found ? nextLength.value : 0);
      for (let index = 0; index < length; index++) {
        const itemPath = pathForIndex(path, index);
        const prevItem = readOwnValue(prev, String(index));
        const nextItem = readOwnValue(next, String(index));
        if (!prevItem.found && !nextItem.found) continue;
        if (!prevItem.found) add(itemPath, nextItem.value, prevSize, nextSize);
        else if (!nextItem.found) remove(itemPath, prevItem.value, prevSize, nextSize);
        else walk(prevItem.value, nextItem.value, itemPath, depth + 1);
      }
    } else if (prevKind === 'map') {
      for (const [key, value] of Map.prototype.entries.call(next)) {
        const itemPath = pathForMapKey(path, key);
        if (!itemPath) continue;
        if (!Map.prototype.has.call(prev, key)) add(itemPath, value, prevSize, nextSize);
        else walk(Map.prototype.get.call(prev, key), value, itemPath, depth + 1);
      }
      for (const [key, value] of Map.prototype.entries.call(prev)) {
        const itemPath = pathForMapKey(path, key);
        if (!itemPath || Map.prototype.has.call(next, key)) continue;
        remove(itemPath, value, prevSize, nextSize);
      }
    } else if (prevKind === 'set') {
      const added = [];
      for (const member of Set.prototype.values.call(next)) if (!Set.prototype.has.call(prev, member)) added.push(member);
      const removed = [];
      for (const member of Set.prototype.values.call(prev)) if (!Set.prototype.has.call(next, member)) removed.push(member);
      const compare = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
      added.sort((a, b) => compare(format(a).display, format(b).display));
      removed.sort((a, b) => compare(format(a).display, format(b).display));
      for (const member of added) add(path + '{' + format(member).display + '}', member, prevSize, nextSize);
      for (const member of removed) remove(path + '{' + format(member).display + '}', member, prevSize, nextSize);
    } else if (prevKind === 'object') {
      const prevEntries = ownEntries(prev);
      const nextEntries = ownEntries(next);
      if (!prevEntries || !nextEntries) {
        set(path, prev, next);
        return;
      }
      for (const [key, value] of nextEntries) {
        const itemPath = pathForObjectKey(path, key);
        if (!prevEntries.has(key)) add(itemPath, value, prevSize, nextSize);
        else walk(prevEntries.get(key), value, itemPath, depth + 1);
      }
      for (const [key, value] of prevEntries) {
        if (nextEntries.has(key)) continue;
        remove(pathForObjectKey(path, key), value, prevSize, nextSize);
      }
    }

    if (changes.length === startCount && prevSize !== nextSize) resize(path, prevSize, nextSize);
  }

  walk(before, after, '', 0);
  return changes;
}

function varsOf(snapshot) {
  if (Array.isArray(snapshot)) return snapshot;
  if (snapshot && Array.isArray(snapshot.vars)) return snapshot.vars;
  return [];
}

/**
 * Diff two canonical snapshots by binding name. This cannot invent nested
 * paths; adapters that can observe live values should use `diffValues`.
 */
export function diffSnapshots(before, after, options = {}) {
  const maxChanges = options.maxChanges ?? 200;
  const previous = new Map();
  for (const variable of varsOf(before)) {
    if (variable && typeof variable.name === 'string') previous.set(variable.name, variable);
  }
  const current = new Map();
  for (const variable of varsOf(after)) {
    if (variable && typeof variable.name === 'string') current.set(variable.name, variable);
  }
  const changes = [];
  const push = change => { if (changes.length < maxChanges) changes.push(change); };
  for (const [name, next] of current) {
    const prev = previous.get(name);
    if (!prev) {
      push({ kind: 'add', path: name, before: null, after: memberDescriptor(next) });
      continue;
    }
    if (prev.type !== next.type || prev.display !== next.display || prev.size !== next.size) {
      push({ kind: 'set', path: name, before: memberDescriptor(prev), after: memberDescriptor(next) });
    }
  }
  for (const [name, prev] of previous) {
    if (!current.has(name)) push({ kind: 'remove', path: name, before: memberDescriptor(prev), after: null });
  }
  return changes;
}

export function changesSummary(changes) {
  if (!changes || !changes.length) return 'no tracked value changed';
  const shown = changes.slice(0, 3).map(change => change.path).join(', ');
  return changes.length > 3 ? shown + ', and ' + (changes.length - 3) + ' more' : shown;
}
