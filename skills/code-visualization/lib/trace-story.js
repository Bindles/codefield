// Trace 2.0 deterministic stories.
//
// A story is a pure function of the recorded event, frame, changes, result,
// output, and error. No model, network request, timestamp, or random value is
// involved. The same trace always produces the same text.

function displayOf(value) {
  if (value && typeof value === 'object' && typeof value.display === 'string') return value.display;
  if (value === null || value === undefined) return 'undefined';
  return String(value);
}

function frame(step) {
  return Array.isArray(step.stack) && step.stack.length ? step.stack[step.stack.length - 1] : null;
}

function frameName(step) {
  return frame(step)?.name || 'solution';
}

function depthOf(step) {
  const stack = Array.isArray(step.stack) ? step.stack : [];
  return Math.max(0, stack.length - 1);
}

function linePrefix(step) {
  return Number.isInteger(step.line) ? 'Line ' + step.line + ': ' : '';
}

function argumentsText(snapshot) {
  const vars = Array.isArray(snapshot?.vars) ? snapshot.vars : [];
  if (!vars.length) return '';
  const shown = vars.slice(0, 3).map(variable => variable.name + ' = ' + displayOf(variable));
  if (vars.length > 3) shown.push('and ' + (vars.length - 3) + ' more');
  return shown.join(', ');
}

function quotedKey(path) {
  const match = /^(.*)\["((?:[^"\\]|\\.)*)"\]$/.exec(path);
  if (!match) return null;
  let key;
  try { key = JSON.parse('"' + match[2] + '"'); } catch { key = match[2]; }
  return { container: match[1], key };
}

function indexedPath(path) {
  const match = /^(.*)\[(\d+)\]$/.exec(path);
  return match ? { container: match[1], index: Number(match[2]) } : null;
}

function setMember(path) {
  const match = /^(.*)\{([\s\S]*)\}$/.exec(path);
  return match ? { container: match[1], member: match[2] } : null;
}

function sizeClause(change, container, singular = 'item', plural = 'items') {
  if (!Number.isInteger(change.sizeAfter)) return '';
  const noun = change.sizeAfter === 1 ? singular : plural;
  return '; ' + container + ' now has ' + change.sizeAfter + ' ' + noun;
}

function changeClause(change) {
  const path = String(change.path || '');
  const before = displayOf(change.before);
  const after = displayOf(change.after);
  if (change.kind === 'resize') {
    return path + ' resized from ' + (change.sizeBefore ?? '?') + ' to ' + (change.sizeAfter ?? '?') + ' items';
  }
  if (change.kind === 'add') {
    const index = indexedPath(path);
    if (index) {
      return 'added ' + after + ' at index ' + index.index + ' of ' + index.container + sizeClause(change, index.container);
    }
    const key = quotedKey(path);
    if (key) return 'added ' + JSON.stringify(key.key) + ' to ' + key.container + ' with value ' + after;
    const member = setMember(path);
    if (member) return 'added ' + member.member + ' to ' + member.container;
    return path + ' was set to ' + after;
  }
  if (change.kind === 'remove') {
    const index = indexedPath(path);
    if (index) return 'removed ' + path + sizeClause(change, index.container);
    const key = quotedKey(path);
    if (key) return 'removed ' + JSON.stringify(key.key) + ' from ' + key.container;
    const member = setMember(path);
    if (member) return 'removed ' + member.member + ' from ' + member.container;
    return 'removed ' + path;
  }
  return path + ' changed from ' + before + ' to ' + after;
}

function changesText(changes) {
  const shown = changes.slice(0, 3).map(changeClause);
  if (changes.length > 3) shown.push('and ' + (changes.length - 3) + ' more changes');
  return shown.join('; ');
}

function conditionResult(value) {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') return !/^(?:false|0|nil|null|none|undefined)$/i.test(value.trim());
  return Boolean(value);
}

function outputText(value) {
  const text = String(value ?? '').replace(/\r\n?/g, '\n').replace(/\n$/, '');
  return text || '';
}

/**
 * Build the deterministic story for one canonical step.
 * @param {object} step
 * @returns {string}
 */
export function storyForStep(step) {
  if (!step || typeof step !== 'object') return '';
  const event = String(step.event || 'line');
  const prefix = linePrefix(step);
  const name = frameName(step);
  if (event === 'start') {
    const args = argumentsText(step.snapshot);
    return 'Started ' + name + (args ? ' with ' + args : '') + '.';
  }
  if (event === 'end') return 'Recording ended.';
  if (event === 'exception' || step.error) {
    const error = step.error || {};
    const type = error.type || 'Error';
    const message = error.message || '';
    return prefix + type + (message ? ': ' + message : '') + '.';
  }
  if (event === 'call') {
    const args = argumentsText(step.snapshot);
    return prefix + 'called ' + name + (args ? ' with ' + args : '') + '; entered ' + name + ' at depth ' + depthOf(step) + '.';
  }
  if (event === 'return') {
    const result = step.result;
    const shown = result === undefined || result === null ? '' : displayOf(result);
    return prefix + name + (shown ? ' returned ' + shown + ' to the caller.' : ' returned to the caller.');
  }
  if (event === 'condition') {
    return prefix + 'condition was ' + conditionResult(step.result) + '.';
  }
  if (event === 'iteration') {
    const result = step.result;
    const shown = result === undefined || result === null ? '' : displayOf(result);
    return prefix + (shown ? 'iteration produced ' + shown + '.' : 'loop iteration began.');
  }
  if (event === 'output') {
    const text = outputText(step.outputDelta);
    return prefix + 'printed ' + (text ? JSON.stringify(text) : 'an empty line') + '.';
  }
  const changes = Array.isArray(step.changes) ? step.changes : [];
  if (changes.length) return prefix + changesText(changes) + '.';
  if (event === 'line' && step.snapshot) {
    const args = argumentsText(step.snapshot);
    return prefix + 'line begins' + (args ? ' with ' + args : '') + '.';
  }
  if (event === 'assignment' || event === 'mutation' || event === 'line') {
    return prefix + 'no tracked value changed.';
  }
  return prefix + event + '.';
}

export { changeClause, argumentsText, frameName };
