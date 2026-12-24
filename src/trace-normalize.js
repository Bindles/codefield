// Trace 2.0 adapter boundary.
//
// Adapters collect raw observations: line, event, variables, result, output,
// and error. This module is the only place that turns them into canonical
// steps. It does not invent frames, calls, nested paths, or return values that
// the adapter did not observe.
//
// The current JavaScript/Python/Ruby collectors expose formatted variables and
// no frame metadata. They therefore produce one honest entry frame and
// top-level binding changes. A future structured collector can pass live
// values and use `diffValues` for nested paths without changing the UI.

import { createValueFormatter, readOwnValue } from './trace-format.js';
import { diffSnapshots } from './trace-diff.js';
import { storyForStep } from './trace-story.js';
import {
  DEFAULT_TRACE_LIMITS,
  normalizeTraceLimits,
  sourceVersion as hashSource,
  truncationFlags,
  TRACE_VERSION
} from './trace-contract.js';

const LANGUAGE_ALIASES = new Map([
  ['javascript', 'javascript'],
  ['js', 'javascript'],
  ['vanilla js', 'javascript'],
  ['vanilla-js', 'javascript'],
  ['vanillajs', 'javascript'],
  ['python', 'python'],
  ['python3', 'python'],
  ['python 3', 'python'],
  ['ruby', 'ruby']
]);

const EVENT_ALIASES = new Map([
  ['start', 'start'],
  ['line', 'line'],
  ['before', 'line'],
  ['step', 'line'],
  ['condition', 'condition'],
  ['test', 'condition'],
  ['iteration', 'iteration'],
  ['assignment', 'assignment'],
  ['after', 'assignment'],
  ['mutation', 'mutation'],
  ['call', 'call'],
  ['return', 'return'],
  ['exit', 'return'],
  ['output', 'output'],
  ['print', 'output'],
  ['exception', 'exception'],
  ['error', 'exception'],
  ['end', 'end']
]);

export function normalizeTraceLanguage(language) {
  const key = String(language ?? '').trim().toLowerCase();
  return LANGUAGE_ALIASES.get(key) || key || 'javascript';
}

function inferType(display) {
  const text = String(display);
  if (text === 'true' || text === 'false' || text === 'True' || text === 'False') return 'Boolean';
  if (text === 'undefined') return 'Undefined';
  if (text === 'null' || text === 'None' || text === 'nil') return 'Null';
  if (/^"(?:[^"\\]|\\.)*"$/.test(text) || /^'(?:[^'\\]|\\.)*'$/.test(text)) return 'String';
  if (/^-?\d+$/.test(text)) return 'Integer';
  if (/^-?\d+\.\d+$/.test(text)) return 'Float';
  if (/^\[[\s\S]*\]$/.test(text)) return 'Array';
  if (/^set\(|^Set(?: \(|\[)/i.test(text)) return 'Set';
  if (/^(?:Map|map) \(/.test(text)) return 'Map';
  if (/^\{[\s\S]*\}$/.test(text)) return 'Object';
  if (/^<.*>$/.test(text)) return 'Object';
  return 'Value';
}

const TYPE_ALIASES = new Map([
  ['array', 'Array'], ['list', 'Array'], ['tuple', 'Array'], ['vec', 'Array'], ['vector', 'Array'],
  ['map', 'Map'], ['hash', 'Map'], ['dict', 'Map'], ['dictionary', 'Map'],
  ['set', 'Set'], ['frozenset', 'Set'],
  ['object', 'Object'], ['class', 'Object'], ['struct', 'Object'],
  ['string', 'String'], ['str', 'String'],
  ['integer', 'Integer'], ['int', 'Integer'], ['fixnum', 'Integer'], ['bignum', 'Integer'],
  ['float', 'Float'], ['double', 'Float'], ['decimal', 'Float'],
  ['boolean', 'Boolean'], ['bool', 'Boolean'], ['trueclass', 'Boolean'], ['falseclass', 'Boolean'],
  ['null', 'Null'], ['none', 'Null'], ['nil', 'Null'], ['nonetype', 'Null'], ['nilclass', 'Null'],
  ['undefined', 'Undefined'], ['void', 'Undefined'],
  ['bigint', 'BigInt'], ['symbol', 'Symbol'], ['function', 'Function']
]);

export function normalizeTypeName(type, display) {
  if (!type) return inferType(display);
  const text = String(type).trim();
  const canonical = ['Array', 'Map', 'Set', 'Object', 'String', 'Integer', 'Float', 'Boolean', 'Null', 'Undefined', 'BigInt', 'Symbol', 'Function'];
  if (canonical.includes(text)) return text;
  const alias = TYPE_ALIASES.get(text.toLowerCase());
  if (alias) return alias;
  // A runtime spelling such as `number` or `double` is safer resolved from the
  // displayed value than trusted as a canonical type.
  return inferType(display);
}

function toDescriptor(value, type, formatter = null) {
  const display = readOwnValue(value, 'display');
  if (display.found && typeof display.value === 'string') {
    const ref = readOwnValue(value, 'ref');
    const size = readOwnValue(value, 'size');
    const truncated = readOwnValue(value, 'truncated');
    const declaredType = type ? { found: true, value: type } : readOwnValue(value, 'type');
    return {
      type: normalizeTypeName(declaredType.found ? declaredType.value : undefined, display.value),
      display: display.value,
      ...(ref.found && ref.value ? { ref: ref.value } : {}),
      ...(size.found && Number.isInteger(size.value) ? { size: size.value } : {}),
      ...(truncated.found && truncated.value ? { truncated: true } : {})
    };
  }
  if (typeof value === 'string') {
    return { type: normalizeTypeName(type, value), display: value };
  }
  if (value === null) return { type: normalizeTypeName(type, 'null'), display: 'null' };
  if (value === undefined) return { type: normalizeTypeName(type, 'undefined'), display: 'undefined' };
  const descriptor = (formatter || createValueFormatter()).format(value);
  return type ? { ...descriptor, type: normalizeTypeName(type, descriptor.display) } : descriptor;
}

function entriesOf(input) {
  if (!input) return [];
  if (Array.isArray(input)) {
    return input.flatMap(entry => {
      if (Array.isArray(entry)) {
        const name = readOwnValue(entry, '0'), value = readOwnValue(entry, '1'), type = readOwnValue(entry, '2');
        return name.found && typeof name.value === 'string' ? [[name.value, value.found ? value.value : undefined, type.found ? type.value : undefined]] : [];
      }
      const name = readOwnValue(entry, 'name');
      if (!name.found || typeof name.value !== 'string') return [];
      // A canonical descriptor already carries its formatted display.
      const display = readOwnValue(entry, 'display');
      if (display.found && typeof display.value === 'string') return [[name.value, entry, readOwnValue(entry, 'type').value]];
      const value = readOwnValue(entry, 'value');
      return [[name.value, value.found ? value.value : undefined, readOwnValue(entry, 'type').value]];
    });
  }
  if (input instanceof Map) return [...Map.prototype.entries.call(input)].map(([name, value]) => [name, value, undefined]);
  if (typeof input === 'object') return Object.keys(input).flatMap(name => {
    const value = readOwnValue(input, name);
    return value.found ? [[name, value.value, undefined]] : [];
  });
  return [];
}

function normalizeVariables(input, limit = DEFAULT_TRACE_LIMITS.variablesPerFrame, formatter = null) {
  const list = [];
  for (const [name, value, type] of entriesOf(input)) {
    if (typeof name !== 'string' || !name || name.startsWith('__')) continue;
    list.push({ name, ...toDescriptor(value, type, formatter) });
    if (list.length >= limit) break;
  }
  return list;
}

function variablesOf(raw) {
  if (!raw || typeof raw !== 'object') return [];
  const snapshot = readOwnValue(raw, 'snapshot');
  const vars = snapshot.found ? readOwnValue(snapshot.value, 'vars') : { found: false };
  if (vars.found && Array.isArray(vars.value)) return vars.value;
  for (const key of ['variables', 'vars', 'varsMap']) {
    const value = readOwnValue(raw, key);
    if (value.found) return value.value ?? [];
  }
  return [];
}

function conditionValue(value) {
  if (typeof value === 'boolean') return value;
  if (value && typeof value === 'object' && typeof value.display === 'string') return conditionValue(value.display);
  if (typeof value === 'string') return !/^(?:false|0|nil|null|none|undefined)$/i.test(value.trim());
  if (typeof value === 'number') return value !== 0;
  return Boolean(value);
}

function resultDescriptor(value, formatter = null) {
  // `return null` is a real returned value; represent it instead of treating
  // the return step as if no value was observed.
  return toDescriptor(value, undefined, formatter);
}

function normalizeEvent(event, changes, raw, stack = null) {
  const alias = EVENT_ALIASES.get(String(event ?? '').toLowerCase()) || 'line';
  if (alias === 'line' && changes.length) {
    return changes.some(change => /[\[{]/.test(change.path)) ? 'mutation' : 'assignment';
  }
  // A call without frame evidence would claim a frame that was never observed.
  if (alias === 'call' && !stack) return 'line';
  return alias;
}

function normalizeStack(input) {
  if (!Array.isArray(input) || !input.length) return null;
  const stack = [];
  for (const [depth, frame] of input.entries()) {
    if (!frame || typeof frame !== 'object') return null;
    const id = typeof frame.id === 'string' && frame.id ? frame.id : '';
    const name = typeof frame.name === 'string' && frame.name ? frame.name : '';
    if (!id || !name) return null;
    stack.push({
      id,
      name,
      depth,
      parentId: depth === 0 ? null : stack[depth - 1].id,
      ...(Number.isInteger(frame.line) && frame.line > 0 ? {line: frame.line} : {})
    });
  }
  return stack;
}

function normalizeError(error) {
  if (!error) return null;
  if (typeof error === 'string') {
    const match = /^([A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)?):\s*([\s\S]*)$/.exec(error);
    return match ? { type: match[1], message: match[2] } : { type: 'Error', message: error };
  }
  if (typeof error === 'object') {
    const type = typeof error.type === 'string' ? error.type : typeof error.name === 'string' ? error.name : 'Error';
    const message = typeof error.message === 'string' ? error.message : String(error);
    const result = { type, message };
    if (Number.isInteger(error.line)) result.line = error.line;
    return result;
  }
  return { type: 'Error', message: String(error) };
}

export function inferEntryLine(source, name) {
  const lines = String(source ?? '').split('\n');
  if (name) {
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const pattern = new RegExp('(?:function\\s+|def\\s+|func\\s+|(?:const|let|var)\\s+)' + escaped + '\\b');
    const index = lines.findIndex(line => pattern.test(line));
    if (index >= 0) return index + 1;
  }
  const index = lines.findIndex(line => /^\s*(?:function|def|class|func)\b/.test(line));
  return index >= 0 ? index + 1 : 1;
}

export function inferEntryName(source) {
  const text = String(source ?? '');
  const patterns = [
    /^\s*func\s+(main)\s*\(/m,
    /\bfunction\s+([A-Za-z_$][\w$]*)/,
    /\bdef\s+([A-Za-z_][\w]*[!?]?)/,
    /\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?(?:function|\()/,
    /^\s*([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?\(/m
  ];
  for (const pattern of patterns) {
    const match = pattern.exec(text);
    if (match) return match[1];
  }
  return 'solution';
}

/**
 * Build a canonical trace from one adapter's raw observations.
 * @param {object} input
 * @returns {object} canonical Trace 2.0 payload
 */
export function buildTrace(input = {}) {
  const language = normalizeTraceLanguage(input.language);
  const source = String(input.source ?? '');
  const entryName = input.entryName || inferEntryName(source);
  const limits = normalizeTraceLimits(input.limits);
  const truncated = truncationFlags(input.truncated);
  const formatter = createValueFormatter({ maxEntries: limits.collectionEntries, maxDepth: limits.collectionDepth });
  const rawSteps = Array.isArray(input.rawSteps) ? input.rawSteps.filter(step => step && typeof step === 'object') : [];
  const firstRoot = rawSteps.map(step => normalizeStack(step.stack)?.[0]).find(Boolean) || null;
  const resolvedEntryName = input.entryName || firstRoot?.name || inferEntryName(source);
  const entryLine = firstRoot?.line || inferEntryLine(source, resolvedEntryName);
  const firstLine = rawSteps.find(step => Number.isInteger(step.line) && step.line > 0)?.line || entryLine;
  const entryFrame = { id: firstRoot?.id || 'f1', name: resolvedEntryName, line: entryLine, depth: 0, parentId: null };
  const steps = [];
  let previousVars = [];
  const previousByFrame = new Map([[entryFrame.id, []]]);
  let lastLine = firstLine;

  if (!rawSteps.some(step => String(step.event).toLowerCase() === 'start')) {
    const startVars = normalizeVariables(input.entryVars, limits.variablesPerFrame, formatter);
    const start = {
      event: 'start',
      line: entryLine,
      frameId: 'f1',
      stack: [entryFrame],
      snapshot: { frameId: 'f1', vars: startVars },
      changes: [],
      result: null,
      error: null,
      outputDelta: ''
    };
    start.story = storyForStep(start);
    steps.push(start);
    previousVars = startVars;
    previousByFrame.set(start.frameId || entryFrame.id, startVars);
  }

  for (const raw of rawSteps) {
    const line = Number.isInteger(raw.line) && raw.line > 0 ? raw.line : lastLine;
    lastLine = line;
    const vars = normalizeVariables(variablesOf(raw), limits.variablesPerFrame, formatter);
    const rawEvent = String(raw.event ?? '').toLowerCase();
    const observedStack = normalizeStack(raw.stack);
    // A before-line snapshot describes the state the line starts from, not a
    // change caused by that line. Do not turn it into an assignment claim.
    const keepChange = raw.semantics !== 'before' && !['start', 'call', 'return', 'exit', 'condition', 'output', 'exception', 'error', 'end'].includes(rawEvent);
    const event = normalizeEvent(raw.event, [], raw, observedStack);
    const end = event === 'end';
    const stack = end ? [] : observedStack || [entryFrame];
    const frameId = end ? null : stack[stack.length - 1]?.id || entryFrame.id;
    const prior = frameId ? (previousByFrame.get(frameId) || []) : previousVars;
    const changes = keepChange ? diffSnapshots(prior, vars, { maxChanges: 50 }) : [];
    const resolvedEvent = normalizeEvent(raw.event, changes, raw, observedStack);
    const iterationResult = resolvedEvent === 'iteration' && Object.hasOwn(raw, 'result')
      ? resultDescriptor(raw.result, formatter)
      : null;
    const inferred = raw.inferred === true;
    const step = {
      event: resolvedEvent,
      line: end ? null : line,
      frameId,
      stack,
      snapshot: end ? null : { frameId: frameId || entryFrame.id, vars },
      changes,
      result: resolvedEvent === 'condition' ? conditionValue(raw.result) : resolvedEvent === 'return' ? resultDescriptor(raw.result, formatter) : iterationResult,
      error: resolvedEvent === 'exception' ? normalizeError(raw.error || input.error || { type: 'Error', message: 'Uncaught exception', line }) : null,
      outputDelta: typeof raw.outputDelta === 'string' ? raw.outputDelta : ''
    };
    step.story = storyForStep(step);
    if (inferred) {
      step.inferred = true;
      step.story += ' (inferred)';
    }
    steps.push(step);
    previousVars = vars;
    if (frameId) previousByFrame.set(frameId, vars);
  }

  const suppliedError = normalizeError(input.error);
  const requestedError = String(input.status ?? '').toLowerCase() === 'error';
  const hasException = steps.some(step => step.event === 'exception');
  const exceptionError = steps.find(step => step.event === 'exception')?.error || null;
  if ((suppliedError || requestedError) && !hasException) {
    const line = Number.isInteger(suppliedError?.line) ? suppliedError.line : lastLine;
    const exception = {
      event: 'exception',
      line,
      frameId: 'f1',
      stack: [entryFrame],
      snapshot: { frameId: 'f1', vars: previousVars },
      changes: [],
      result: null,
      error: suppliedError || { type: 'Error', message: 'Uncaught exception', line },
      outputDelta: ''
    };
    exception.story = storyForStep(exception);
    steps.push(exception);
  }

  const error = suppliedError || exceptionError;
  const status = error ? 'error' : 'complete';
  if (status === 'error') {
    for (let index = steps.length - 1; index >= 0; index--) if (steps[index].event === 'end') steps.splice(index, 1);
  }
  if (status === 'complete' && (!steps.length || steps[steps.length - 1].event !== 'end')) {
    const end = {
      event: 'end',
      line: null,
      frameId: null,
      stack: [],
      snapshot: null,
      changes: [],
      result: null,
      error: null,
      outputDelta: ''
    };
    end.story = storyForStep(end);
    steps.push(end);
  }

  if (steps.length > limits.steps) {
    steps.length = limits.steps;
    truncated.steps = true;
  }

  let output = String(input.output ?? '');
  if (output.length > limits.outputBytes) {
    output = output.slice(0, limits.outputBytes);
    truncated.output = true;
  }

  const trace = {
    version: TRACE_VERSION,
    language,
    status,
    sourceVersion: input.sourceVersion || hashSource(source),
    steps: steps.map((step, index) => ({ index, id: 's' + index, ...step })),
    output,
    error,
    limits,
    truncated
  };
  return trace;
}

export { inferType, normalizeVariables, normalizeError };
