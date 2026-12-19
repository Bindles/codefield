// Practice feedback helpers (LC02 + LC03).
//
// Pure functions that explain the first observable mismatch and separate
// published-example success from external acceptance. No DOM and no code
// evaluation, so the Results view, copied text and tests share one answer.

function kindOf(value) {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'array';
  if (typeof value === 'number' && Number.isNaN(value)) return 'number';
  return typeof value;
}

function limitText(value, max) {
  const text = String(value ?? '');
  return text.length <= max ? text : text.slice(0, Math.max(0, max - 1)) + '…';
}

function jsonText(value, max = 160) {
  if (value === undefined) return 'undefined';
  if (value === null) return 'null';
  if (typeof value === 'string') {
    let text;
    try { text = JSON.stringify(value); } catch { text = String(value); }
    return limitText(text, max);
  }
  if (typeof value === 'number' && (Number.isNaN(value) || !Number.isFinite(value))) return String(value);
  try {
    const text = JSON.stringify(value);
    if (text === undefined) return String(value);
    return limitText(text, max);
  } catch {
    return limitText(String(value), max);
  }
}

function excerpt(value, index, radius = 16) {
  const chars = Array.from(String(value ?? ''));
  const at = Math.max(0, Math.min(chars.length, Number(index) || 0));
  const from = Math.max(0, at - radius);
  const to = Math.min(chars.length, at + radius);
  return (from > 0 ? '…' : '') + chars.slice(from, to).join('') + (to < chars.length ? '…' : '');
}

function pathText(path) {
  if (!path.length) return 'value';
  let text = '';
  for (const step of path) {
    if (typeof step === 'number') text += `[${step}]`;
    else if (/^[A-Za-z_$][\w$]*$/.test(String(step))) text += text ? `.${step}` : String(step);
    else text += `[${JSON.stringify(String(step))}]`;
  }
  return text;
}

function lastIndex(path) {
  for (let i = path.length - 1; i >= 0; i -= 1) {
    if (typeof path[i] === 'number') return path[i];
  }
  return null;
}

function fallbackEqual(left, right, seen = new WeakMap()) {
  if (Object.is(left, right)) return true;
  if (typeof left !== 'object' || left === null || typeof right !== 'object' || right === null) return false;
  const leftTag = Object.prototype.toString.call(left);
  const rightTag = Object.prototype.toString.call(right);
  if (leftTag !== rightTag) return false;
  if (leftTag === '[object Date]') return left.getTime() === right.getTime();
  if (leftTag === '[object RegExp]') return String(left) === String(right);
  if (leftTag === '[object Number]' || leftTag === '[object String]' || leftTag === '[object Boolean]') {
    return Object.is(left.valueOf(), right.valueOf());
  }
  if (seen.get(left)?.has(right)) return true;
  const pairs = seen.get(left);
  if (pairs) pairs.add(right);
  else seen.set(left, new Set([right]));
  if (leftTag === '[object Map]') {
    if (left.size !== right.size) return false;
    for (const [key, value] of left) {
      if (!right.has(key) || !fallbackEqual(value, right.get(key), seen)) return false;
    }
    return true;
  }
  if (leftTag === '[object Set]') {
    if (left.size !== right.size) return false;
    const remaining = [...right];
    for (const item of left) {
      const index = remaining.findIndex(other => fallbackEqual(item, other, seen));
      if (index < 0) return false;
      remaining.splice(index, 1);
    }
    return true;
  }
  const leftKeys = Reflect.ownKeys(left);
  const rightKeys = Reflect.ownKeys(right);
  if (leftKeys.length !== rightKeys.length) return false;
  for (const key of leftKeys) {
    if (!Object.hasOwn(right, key)) return false;
    if (!fallbackEqual(left[key], right[key], seen)) return false;
  }
  return true;
}

/**
 * Compare expected and actual values and describe the first mismatch.
 * The result always has the same shape:
 * {equal, path, index, expectedText, actualText, message}.
 */
export function describeMismatch(expected, actual) {
  if (Object.is(expected, actual)) {
    return {equal: true, path: '', index: null, expectedText: '', actualText: '', message: ''};
  }

  let found = null;
  let steps = 0;
  const seen = new WeakMap();

  const record = (path, reason, leafExpected, leafActual, extra = {}) => {
    if (found) return;
    found = {path, reason, leafExpected, leafActual, ...extra};
  };

  const visit = (left, right, path, depth) => {
    if (found) return;
    steps += 1;
    if (Object.is(left, right)) return;
    const leftKind = kindOf(left);
    const rightKind = kindOf(right);
    if (leftKind !== rightKind) {
      record(path, 'type', left, right, {leftKind, rightKind});
      return;
    }
    if (steps > 5000) {
      if (!fallbackEqual(left, right)) record(path, 'value', left, right, {overflow: true});
      return;
    }
    if (leftKind === 'array') {
      if (depth > 24) {
        record(path, 'depth', left, right);
        return;
      }
      const pairs = seen.get(left);
      if (pairs?.has(right)) {
        record(path, 'cycle', left, right);
        return;
      }
      if (pairs) pairs.add(right);
      else seen.set(left, new Set([right]));
      const length = Math.min(left.length, right.length);
      for (let index = 0; index < length; index += 1) {
        visit(left[index], right[index], [...path, index], depth + 1);
        if (found) return;
      }
      if (left.length !== right.length) {
        record(path, 'length', left, right, {lengthIndex: length, leftLength: left.length, rightLength: right.length});
      }
      return;
    }
    if (leftKind === 'object') {
      if (depth > 24) {
        record(path, 'depth', left, right);
        return;
      }
      const leftKeys = Object.keys(left);
      const rightKeys = Object.keys(right);
      const keys = [...new Set([...leftKeys, ...rightKeys])];
      for (const key of keys) {
        if (!Object.hasOwn(left, key) || !Object.hasOwn(right, key)) {
          record([...path, key], 'key', left[key], right[key], {
            missingLeft: !Object.hasOwn(left, key),
            missingRight: !Object.hasOwn(right, key)
          });
          return;
        }
        visit(left[key], right[key], [...path, key], depth + 1);
        if (found) return;
      }
      // Values such as Date have no enumerable keys. Compare their internal
      // value so two different Dates never report as equal.
      if (!fallbackEqual(left, right)) record(path, 'value', left, right);
      return;
    }
    if (leftKind === 'string') {
      const leftChars = Array.from(left);
      const rightChars = Array.from(right);
      let index = 0;
      while (index < leftChars.length && index < rightChars.length && leftChars[index] === rightChars[index]) index += 1;
      record(path, 'string', left, right, {stringIndex: index});
      return;
    }
    record(path, 'value', left, right);
  };

  visit(expected, actual, [], 0);
  if (!found) {
    return {equal: true, path: '', index: null, expectedText: '', actualText: '', message: ''};
  }

  const wherePath = found.path;
  const pathLabel = pathText(wherePath);
  const index = found.reason === 'string'
    ? found.stringIndex
    : found.reason === 'length'
      ? found.lengthIndex
      : lastIndex(wherePath);
  const expectedShort = jsonText(expected);
  const actualShort = jsonText(actual);

  let message = '';
  if (found.reason === 'type') {
    message = `Expected ${found.leftKind}, received ${found.rightKind} at ${pathLabel}: expected ${jsonText(found.leafExpected)}, received ${jsonText(found.leafActual)}.`;
  } else if (found.reason === 'length') {
    message = `Length mismatch at ${pathLabel}: expected ${found.leftLength} items, received ${found.rightLength} items.`;
  } else if (found.reason === 'key') {
    const missing = found.missingLeft ? 'missing from expected' : 'missing from actual';
    message = `First difference at ${pathLabel}: key is ${missing} (expected ${jsonText(found.leafExpected)}, received ${jsonText(found.leafActual)}).`;
  } else if (found.reason === 'string') {
    const expectedExcerpt = JSON.stringify(excerpt(found.leafExpected, found.stringIndex));
    const actualExcerpt = JSON.stringify(excerpt(found.leafActual, found.stringIndex));
    message = `First difference at character ${found.stringIndex + 1} (index ${found.stringIndex}): expected ${expectedExcerpt}, received ${actualExcerpt}.`;
    if (wherePath.length) message += ` Path: ${pathLabel}.`;
  } else if (found.reason === 'value') {
    if (found.overflow) {
      message = `First difference is beyond the first 5,000 inspected parts at index ${index ?? 0}${wherePath.length ? ` (path ${pathLabel})` : ''}: expected ${jsonText(found.leafExpected)}, received ${jsonText(found.leafActual)}.`;
    } else {
      message = `First difference at index ${index ?? 0}${wherePath.length ? ` (path ${pathLabel})` : ''}: expected ${jsonText(found.leafExpected)}, received ${jsonText(found.leafActual)}.`;
    }
  } else {
    message = `First difference at ${pathLabel}: expected ${jsonText(found.leafExpected)}, received ${jsonText(found.leafActual)}.`;
  }

  // For long strings the surrounding excerpt is more useful than a cut-off
  // whole string. Arrays keep their bounded JSON.
  let mismatchExpected = expectedShort;
  let mismatchActual = actualShort;
  if (found.reason === 'string') {
    mismatchExpected = JSON.stringify(excerpt(found.leafExpected, found.stringIndex));
    mismatchActual = JSON.stringify(excerpt(found.leafActual, found.stringIndex));
  }

  return {
    equal: false,
    path: pathLabel,
    index,
    expectedText: mismatchExpected,
    actualText: mismatchActual,
    message
  };
}

function externalLink(problem, variant) {
  const slug = String(problem?.slug || '').trim();
  if (!slug) return '';
  if (variant) {
    return `./problems-v2.html?p=${encodeURIComponent(slug)}&mode=problem`;
  }
  const url = typeof problem?.url === 'string' && /^https?:\/\//i.test(problem.url.trim())
    ? problem.url.trim()
    : '';
  if (url) return url;
  if (problem?.source === 'original') return `./original-track.html?problem=${encodeURIComponent(slug)}`;
  if (problem?.userAuthored || problem?.source === 'authored' || problem?.source === 'sdk' || slug.startsWith('cf-')) return '';
  return `https://leetcode.com/problems/${encodeURIComponent(slug)}/`;
}

function hasExternalAcceptance(external) {
  if (!external || typeof external !== 'object' || Array.isArray(external)) return false;
  if (external.accepted !== true) return false;
  return typeof external.source === 'string' && external.source.trim().length > 0;
}

/**
 * Describe success in two separate parts: published examples and external
 * acceptance. Example pass alone is never presented as accepted.
 */
export function successExplanation({score = null, tests = [], external = null, problem = null, variant = false} = {}) {
  const rows = Array.isArray(tests) ? tests : [];
  const denominator = Math.max(0, Math.floor(Number(score?.denominator ?? tests.length) || 0));
  const examplePass = Boolean(score && score.status === 'pass');
  const externalAcceptance = hasExternalAcceptance(external);
  const link = externalLink(problem, variant);
  const failed = Number(score?.failed || 0);
  const errors = Number(score?.errors || 0);
  const skipped = Number(score?.skipped || 0);
  const passed = Number(score?.passed || 0);

  let remaining;
  if (score?.status === 'stale') {
    remaining = 'The code changed after this run. Run the examples again before you judge the result.';
  } else if (!examplePass) {
    if (errors > 0) remaining = `${errors} example${errors === 1 ? '' : 's'} stopped with an error. Fix the error, then run again.`;
    else if (failed > 0) remaining = `${failed} example${failed === 1 ? '' : 's'} still fail. Fix the first mismatch, then run again.`;
    else if (skipped > 0) remaining = `${skipped} example${skipped === 1 ? '' : 's'} did not run yet. Run the skipped examples and try again.`;
    else if (denominator === 0) remaining = 'No published examples are available to run.';
    else remaining = `Examples have not passed yet (${passed} / ${denominator}). Run the examples and try again.`;
  } else if (!externalAcceptance) {
    if (variant) remaining = 'Examples pass on this harder version. Return to the original challenge to check external acceptance.';
    else if (link && /^https?:\/\//i.test(link)) remaining = 'Examples pass. External acceptance is still open: submit this solution on the full challenge.';
    else if (link) remaining = 'Examples pass. External acceptance is not recorded here; open the full challenge to check it.';
    else remaining = 'Examples pass. This local problem has no external acceptance check.';
  } else {
    remaining = 'Examples pass and external acceptance is recorded. Keep the solution as a reference.';
  }

  let linkLabel = '';
  if (link) {
    if (variant) linkLabel = 'Open the original challenge';
    else if (/^https?:\/\//i.test(link)) linkLabel = 'Open on LeetCode';
    else linkLabel = 'Open the full challenge';
  }

  return {
    examplePass,
    externalAcceptance,
    remaining,
    link,
    linkLabel,
    total: denominator,
    passed,
    failed,
    errors,
    skipped,
    externalSource: externalAcceptance ? String(external.source).trim() : ''
  };
}
