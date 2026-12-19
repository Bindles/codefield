// Trace 2.0 value snapshots.
//
// One formatter is shared by every adapter and surface. It never invokes a
// getter, `toString`, `inspect`, `__repr__`, or other user-defined display
// hook. Values become bounded JSON-safe descriptors:
//
//   {type, display, ref?, size?, truncated?}
//
// `ref` is an opaque identity used only for aliasing and cycle suppression. It
// is stable for one formatter lifetime and must never appear in story text.

const DEFAULT_LIMITS = Object.freeze({
  maxStringLength: 120,
  maxEntries: 12,
  maxDepth: 2
});

const IDENTIFIER = /^[A-Za-z_$][\w$]*$/;

// Read an own data property without invoking an accessor. Accessor bindings
// remain unread; they are reported by their absence, never executed.
export function readOwnValue(object, key) {
  try {
    const descriptor = Object.getOwnPropertyDescriptor(object, key);
    return descriptor && Object.hasOwn(descriptor, 'value') ? { found: true, value: descriptor.value } : { found: false };
  } catch {
    return { found: false };
  }
}

export function createValueFormatter(options = {}) {
  const limits = { ...DEFAULT_LIMITS, ...options };
  const refs = new Map();
  let nextRef = 0;

  function refFor(value) {
    if (!refs.has(value)) refs.set(value, `v${++nextRef}`);
    return refs.get(value);
  }

  function typeName(value) {
    if (value === null) return 'Null';
    if (value === undefined) return 'Undefined';
    switch (typeof value) {
      case 'string': return 'String';
      case 'boolean': return 'Boolean';
      case 'number': return Number.isInteger(value) && !Object.is(value, -0) ? 'Integer' : 'Float';
      case 'bigint': return 'BigInt';
      case 'symbol': return 'Symbol';
      case 'function': return 'Function';
      default: break;
    }
    if (Array.isArray(value)) return 'Array';
    if (value instanceof Map) return 'Map';
    if (value instanceof Set) return 'Set';
    return 'Object';
  }

  function truncateString(value) {
    if (value.length <= limits.maxStringLength) return { text: value, truncated: false };
    return { text: value.slice(0, Math.max(0, limits.maxStringLength - 1)) + '…', truncated: true };
  }

  function scalarDisplay(value) {
    if (value === null) return 'null';
    if (value === undefined) return 'undefined';
    if (typeof value === 'string') return JSON.stringify(truncateString(value).text);
    if (typeof value === 'number') {
      if (Object.is(value, -0)) return '-0';
      return String(value);
    }
    if (typeof value === 'bigint') return String(value) + 'n';
    if (typeof value === 'symbol') return String(value);
    if (typeof value === 'boolean') return String(value);
    return '[' + typeName(value) + ']';
  }

  function ownEntries(value) {
    let keys;
    try {
      keys = Object.keys(value);
    } catch {
      return null;
    }
    const entries = [];
    for (const key of keys) {
      let descriptor;
      try {
        descriptor = Object.getOwnPropertyDescriptor(value, key);
      } catch {
        continue;
      }
      // Accessors are user code. Skip them instead of invoking them.
      if (!descriptor || !Object.hasOwn(descriptor, 'value')) continue;
      entries.push([key, descriptor.value]);
    }
    return entries;
  }

  function format(value, depth = 0, ancestors = new Set()) {
    const type = typeName(value);
    if (type === 'Null' || type === 'Undefined' || type === 'String' || type === 'Boolean' ||
        type === 'Integer' || type === 'Float' || type === 'BigInt' || type === 'Symbol' ||
        type === 'Function') {
      const result = { type, display: scalarDisplay(value) };
      if (type === 'String') result.size = value.length;
      if (type === 'Function') {
        let name = '';
        try { name = value.name || ''; } catch { /* Function#name is safe for normal functions. */ }
        result.display = '[Function' + (name ? ' ' + name : '') + ']';
      }
      return result;
    }
    const ref = refFor(value);
    if (ancestors.has(value)) return { type, display: '[Circular]', ref };
    if (depth >= limits.maxDepth) {
      const size = type === 'Array' || type === 'Map' || type === 'Set' ? containerSize(value, type) : undefined;
      const result = { type, display: opening(type, size) + '…' + closing(type), ref, truncated: true };
      if (size !== undefined) result.size = size;
      return result;
    }
    const nextAncestors = new Set(ancestors);
    nextAncestors.add(value);
    if (type === 'Array') return formatArray(value, ref, depth, nextAncestors);
    if (type === 'Map') return formatMap(value, ref, depth, nextAncestors);
    if (type === 'Set') return formatSet(value, ref, depth, nextAncestors);
    return formatObject(value, ref, depth, nextAncestors);
  }

  function nativeSize(value, type) {
    try {
      const descriptor = Object.getOwnPropertyDescriptor(type === 'Map' ? Map.prototype : Set.prototype, 'size');
      return descriptor && typeof descriptor.get === 'function' ? descriptor.get.call(value) : undefined;
    } catch {
      return undefined;
    }
  }

  function containerSize(value, type) {
    try {
      if (type === 'Array') {
        const length = readOwnValue(value, 'length');
        return length.found ? length.value : undefined;
      }
      if (type === 'Map' || type === 'Set') return nativeSize(value, type);
      const entries = ownEntries(value);
      return entries ? entries.length : undefined;
    } catch {
      return undefined;
    }
  }

  function opening(type, size) {
    if (type === 'Array') return '[';
    if (type === 'Map') return 'Map' + (size === undefined ? '' : ' (' + size + ')') + ' {';
    if (type === 'Set') return 'Set' + (size === undefined ? '' : ' (' + size + ')') + ' {';
    return '{';
  }

  function closing(type) {
    return type === 'Array' ? ']' : '}';
  }

  function formatArray(value, ref, depth, ancestors) {
    const length = readOwnValue(value, 'length');
    const size = length.found ? length.value : 0;
    const parts = [];
    const count = Math.min(size, limits.maxEntries);
    for (let index = 0; index < count; index++) {
      const entry = readOwnValue(value, String(index));
      if (!entry.found) {
        parts.push('undefined');
        continue;
      }
      parts.push(format(entry.value, depth + 1, ancestors).display);
    }
    if (size > count) parts.push('…');
    return {
      type: 'Array',
      display: '[' + parts.join(', ') + ']',
      ref,
      size,
      ...(size > count ? { truncated: true } : {})
    };
  }

  function formatObject(value, ref, depth, ancestors) {
    const entries = ownEntries(value);
    if (!entries) return { type: 'Object', display: '{…}', ref, truncated: true };
    const parts = [];
    for (const [key, entryValue] of entries.slice(0, limits.maxEntries)) {
      const label = IDENTIFIER.test(key) ? key : JSON.stringify(key);
      parts.push(label + ': ' + format(entryValue, depth + 1, ancestors).display);
    }
    if (entries.length > limits.maxEntries) parts.push('…');
    return {
      type: 'Object',
      display: '{' + parts.join(', ') + '}',
      ref,
      size: entries.length,
      ...(entries.length > limits.maxEntries ? { truncated: true } : {})
    };
  }

  function formatMap(value, ref, depth, ancestors) {
    const size = nativeSize(value, 'Map');
    const parts = [];
    let count = 0;
    try {
      // Read a genuine Map through its own internal slots so a subclass
      // iterator cannot run user code during snapshotting.
      for (const [key, entryValue] of Map.prototype.entries.call(value)) {
        if (count >= limits.maxEntries) break;
        parts.push(format(key, depth + 1, ancestors).display + ' => ' + format(entryValue, depth + 1, ancestors).display);
        count++;
      }
    } catch {
      return { type: 'Map', display: 'Map {…}', ref, truncated: true };
    }
    if (size !== undefined && size > count) parts.push('…');
    return {
      type: 'Map',
      display: 'Map' + (size === undefined ? '' : ' (' + size + ')') + ' {' + parts.join(', ') + '}',
      ref,
      ...(size === undefined ? {} : { size }),
      ...(size !== undefined && size > count ? { truncated: true } : {})
    };
  }

  function formatSet(value, ref, depth, ancestors) {
    const size = nativeSize(value, 'Set');
    const parts = [];
    try {
      for (const member of Set.prototype.values.call(value)) parts.push(format(member, depth + 1, ancestors));
    } catch {
      return { type: 'Set', display: 'Set {…}', ref, truncated: true };
    }
    // Sets have no promised display order. Sort by formatted value so the same
    // members always produce the same story and snapshot. Use code-unit order,
    // not locale collation, so the result does not depend on the host locale.
    parts.sort((a, b) => (a.display < b.display ? -1 : a.display > b.display ? 1 : a.type < b.type ? -1 : a.type > b.type ? 1 : 0));
    const shown = parts.slice(0, limits.maxEntries).map(part => part.display);
    if (parts.length > limits.maxEntries) shown.push('…');
    return {
      type: 'Set',
      display: 'Set' + (size === undefined ? '' : ' (' + size + ')') + ' {' + shown.join(', ') + '}',
      ref,
      ...(size === undefined ? {} : { size }),
      ...(parts.length > limits.maxEntries ? { truncated: true } : {})
    };
  }

  return { format, refFor, limits };
}

export function formatValue(value, options = {}) {
  return createValueFormatter(options).format(value);
}

/**
 * Convert bindings to a canonical frame snapshot.
 * Accepts an object, a Map, or an array of `{name, value}` / `[name, value]`.
 */
export function formatSnapshot(bindings, options = {}) {
  const formatter = options.formatter || createValueFormatter(options);
  const frameId = options.frameId ?? null;
  const pairs = [];
  if (Array.isArray(bindings)) {
    for (const entry of bindings) {
      if (Array.isArray(entry)) {
        const name = readOwnValue(entry, '0'), value = readOwnValue(entry, '1');
        if (name.found && value.found) pairs.push([name.value, value.value]);
      } else {
        const name = readOwnValue(entry, 'name'), value = readOwnValue(entry, 'value');
        if (name.found && value.found && typeof name.value === 'string') pairs.push([name.value, value.value]);
      }
    }
  } else if (bindings instanceof Map) {
    for (const [name, value] of Map.prototype.entries.call(bindings)) pairs.push([name, value]);
  } else if (bindings && typeof bindings === 'object') {
    for (const name of Object.keys(bindings)) {
      const value = readOwnValue(bindings, name);
      if (value.found) pairs.push([name, value.value]);
    }
  }
  const vars = [];
  const limit = Number.isInteger(options.maxVariables) && options.maxVariables > 0 ? options.maxVariables : 60;
  for (const [name, value] of pairs) {
    if (typeof name !== 'string' || !name || name.startsWith('__')) continue;
    vars.push({ name, ...formatter.format(value) });
    if (vars.length >= limit) break;
  }
  return { frameId, vars };
}

export { DEFAULT_LIMITS as TRACE_VALUE_LIMITS };
