// Trace 2.0 contract.
//
// Every adapter and every surface uses this one JSON-compatible shape. The UI
// never parses a raw runtime log to reconstruct a step.

export const TRACE_VERSION = 2;

export const TRACE_EVENTS = Object.freeze([
  'start',
  'line',
  'condition',
  'iteration',
  'assignment',
  'mutation',
  'call',
  'return',
  'output',
  'exception',
  'end'
]);

export const TRACE_CHANGE_KINDS = Object.freeze(['set', 'add', 'remove', 'resize']);
export const TRACE_STATUSES = Object.freeze(['complete', 'error', 'truncated', 'unsupported']);

export const DEFAULT_TRACE_LIMITS = Object.freeze({
  steps: 240,
  frames: 16,
  variablesPerFrame: 50,
  collectionEntries: 12,
  collectionDepth: 2,
  outputBytes: 4096
});

export function normalizeTraceLimits(limits = {}) {
  const next = { ...DEFAULT_TRACE_LIMITS };
  for (const key of Object.keys(DEFAULT_TRACE_LIMITS)) {
    const value = limits[key];
    if (Number.isInteger(value) && value > 0) next[key] = value;
  }
  return next;
}

/** Stable opaque source identity. Never used as a security boundary. */
export function sourceVersion(source) {
  const text = String(source ?? '');
  let hash = 0x811c9dc5;
  for (let index = 0; index < text.length; index++) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return 'fnv1a-' + (hash >>> 0).toString(16).padStart(8, '0');
}

function isDescriptor(value) {
  return Boolean(value && typeof value === 'object' &&
    typeof value.type === 'string' && typeof value.display === 'string');
}

function validateChange(change, at, errors) {
  if (!change || typeof change !== 'object') {
    errors.push(at + ' is not an object');
    return;
  }
  if (!TRACE_CHANGE_KINDS.includes(change.kind)) errors.push(at + ' has unknown kind ' + String(change.kind));
  if (typeof change.path !== 'string' || !change.path) errors.push(at + ' has an empty path');
  for (const side of ['before', 'after']) {
    const value = change[side];
    if (value !== null && value !== undefined && !isDescriptor(value)) errors.push(at + '.' + side + ' is not a value descriptor');
  }
  if (change.kind === 'add' && !isDescriptor(change.after)) errors.push(at + ' add has no after value');
  if (change.kind === 'remove' && !isDescriptor(change.before)) errors.push(at + ' remove has no before value');
  if (change.kind === 'set' && (!isDescriptor(change.before) || !isDescriptor(change.after))) {
    errors.push(at + ' set must have before and after values');
  }
}

function validateSnapshot(snapshot, at, errors) {
  if (snapshot === null) return;
  if (!snapshot || typeof snapshot !== 'object') {
    errors.push(at + ' is not an object or null');
    return;
  }
  if (snapshot.frameId !== undefined && snapshot.frameId !== null && typeof snapshot.frameId !== 'string') {
    errors.push(at + '.frameId is not a string');
  }
  if (!Array.isArray(snapshot.vars)) {
    errors.push(at + '.vars is not an array');
    return;
  }
  for (const [index, variable] of snapshot.vars.entries()) {
    const where = at + '.vars[' + index + ']';
    if (!variable || typeof variable !== 'object') { errors.push(where + ' is not an object'); continue; }
    if (typeof variable.name !== 'string' || !variable.name) errors.push(where + ' has no name');
    if (typeof variable.type !== 'string' || !variable.type) errors.push(where + ' has no type');
    if (typeof variable.display !== 'string') errors.push(where + ' has no display');
  }
}

function validateStack(stack, at, errors) {
  if (!Array.isArray(stack)) {
    errors.push(at + ' is not an array');
    return;
  }
  for (const [index, frame] of stack.entries()) {
    const where = at + '[' + index + ']';
    if (!frame || typeof frame !== 'object') { errors.push(where + ' is not an object'); continue; }
    if (typeof frame.id !== 'string' || !frame.id) errors.push(where + ' has no id');
    if (typeof frame.name !== 'string' || !frame.name) errors.push(where + ' has no name');
    if (frame.depth !== index) errors.push(where + '.depth is ' + String(frame.depth) + ', expected ' + index);
    if (frame.parentId !== null && typeof frame.parentId !== 'string') errors.push(where + '.parentId is invalid');
  }
}

function validateStep(step, index, errors) {
  const at = 'steps[' + index + ']';
  if (!step || typeof step !== 'object') { errors.push(at + ' is not an object'); return; }
  if (step.index !== index) errors.push(at + '.index is ' + String(step.index) + ', expected ' + index);
  if (step.id !== 's' + index) errors.push(at + '.id is ' + String(step.id) + ', expected s' + index);
  if (!TRACE_EVENTS.includes(step.event)) errors.push(at + ' has unknown event ' + String(step.event));
  if (step.line !== null && (!Number.isInteger(step.line) || step.line < 1)) errors.push(at + '.line is invalid');
  if (step.event !== 'start' && step.event !== 'end' && step.line === null) errors.push(at + '.line is required');
  if (step.frameId !== null && typeof step.frameId !== 'string') errors.push(at + '.frameId is invalid');
  validateStack(step.stack, at + '.stack', errors);
  if (Array.isArray(step.stack) && step.stack.length) {
    const current = step.stack[step.stack.length - 1];
    if (current && step.frameId !== current.id) errors.push(at + '.frameId does not match the current frame');
  }
  validateSnapshot(step.snapshot, at + '.snapshot', errors);
  if (!Array.isArray(step.changes)) errors.push(at + '.changes is not an array');
  else for (const [changeIndex, change] of step.changes.entries()) validateChange(change, at + '.changes[' + changeIndex + ']', errors);
  if (typeof step.story !== 'string' || !step.story) errors.push(at + '.story is missing');
  if (step.outputDelta !== undefined && typeof step.outputDelta !== 'string') errors.push(at + '.outputDelta is not a string');
  if (step.error !== null && step.error !== undefined) {
    if (typeof step.error !== 'object') errors.push(at + '.error is invalid');
    else {
      if (step.error.type !== undefined && typeof step.error.type !== 'string') errors.push(at + '.error.type is invalid');
      if (step.error.message !== undefined && typeof step.error.message !== 'string') errors.push(at + '.error.message is invalid');
    }
  }
}

/**
 * Validate a complete canonical trace.
 * @returns {{ok: boolean, errors: string[]}}
 */
export function validateTrace(trace) {
  const errors = [];
  if (!trace || typeof trace !== 'object') return { ok: false, errors: ['trace is not an object'] };
  if (trace.version !== TRACE_VERSION) errors.push('version is not ' + TRACE_VERSION);
  if (typeof trace.language !== 'string' || !trace.language) errors.push('language is missing');
  if (!TRACE_STATUSES.includes(trace.status)) errors.push('status is invalid');
  if (typeof trace.sourceVersion !== 'string' || !trace.sourceVersion) errors.push('sourceVersion is missing');
  if (!Array.isArray(trace.steps)) {
    errors.push('steps is not an array');
    return { ok: false, errors };
  }
  if (!trace.error || typeof trace.error !== 'object') {
    if (trace.error !== null) errors.push('error must be an object or null');
  }
  if (!trace.limits || typeof trace.limits !== 'object') errors.push('limits is missing');
  if (!trace.truncated || typeof trace.truncated !== 'object') errors.push('truncated is missing');
  if (typeof trace.output !== 'string') errors.push('output is not a string');
  for (const [index, step] of trace.steps.entries()) {
    validateStep(step, index, errors);
    if (errors.length > 50) break;
  }
  return { ok: errors.length === 0, errors };
}

export function assertTrace(trace) {
  const result = validateTrace(trace);
  if (!result.ok) throw new Error('Invalid Trace 2.0 payload:\n' + result.errors.join('\n'));
  return trace;
}

export function truncationFlags(overrides = {}) {
  return {
    steps: false,
    frames: false,
    variables: false,
    collections: false,
    output: false,
    ...overrides
  };
}
