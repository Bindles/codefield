// Deterministic step events for the execution visualizer (VIS01).
//
// A canonical trace is the source of truth. This module turns its steps into
// stable, bounded events that carry the source revision, the trace id, call
// nesting and mutation details. Same input gives the same ids and event list.
// It never executes code, touches the DOM or sends network traffic.

import {sourceRevision} from './run-journal.js';

export const STEP_EVENT_VERSION = 1;

export const STEP_EVENT_LIMITS = Object.freeze({
  maxEvents: 500,
  maxSteps: 120,
  maxVariables: 32,
  maxText: 400
});

export const STEP_EVENT_KINDS = Object.freeze([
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

function clampLimit(value, fallback, max) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(max, Math.max(1, Math.floor(number)));
}

function cleanText(value, max = 400) {
  if (typeof value !== 'string' && typeof value !== 'number') return {text: '', truncated: false};
  const source = String(value);
  const clean = source
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (clean.length <= max) return {text: clean, truncated: false};
  return {text: clean.slice(0, Math.max(0, max - 1)).trimEnd() + '…', truncated: true};
}

function cleanId(value, max = 120) {
  if (typeof value !== 'string' && typeof value !== 'number') return '';
  return String(value).replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max);
}

function normalizeVariable(variable, maxText, state) {
  if (!variable || typeof variable !== 'object' || Array.isArray(variable)) return null;
  const name = cleanId(variable.name, 80);
  if (!name) return null;
  const type = cleanId(variable.type, 40);
  const rawDisplay = variable.display ?? variable.value ?? '';
  const display = cleanText(rawDisplay, maxText);
  const previous = cleanText(variable.previous ?? '', maxText);
  const entry = {
    name,
    type,
    display: display.text,
    changed: variable.changed === true,
    missing: variable.missing === true,
    previous: previous.text,
    truncated: display.truncated || previous.truncated || variable.truncated === true
  };
  if (entry.truncated) state.text = true;
  if (entry.truncated) state.variables = true;
  if (variable.size !== undefined && Number.isFinite(Number(variable.size))) entry.size = Math.max(0, Math.trunc(Number(variable.size)));
  return entry;
}

function normalizeChange(change, maxText, state) {
  if (typeof change === 'string' || typeof change === 'number') {
    const path = cleanText(change, 120);
    if (path.truncated) state.text = true;
    return path.text ? {path: path.text, kind: 'mutation', before: '', after: '', truncated: path.truncated} : null;
  }
  if (!change || typeof change !== 'object' || Array.isArray(change)) return null;
  const path = cleanText(change.path ?? change.name ?? '', 120);
  const kind = cleanText(change.kind ?? change.type ?? 'mutation', 40);
  const before = cleanText(change.before ?? change.previous ?? '', maxText);
  const after = cleanText(change.after ?? change.value ?? change.display ?? '', maxText);
  const truncated = path.truncated || kind.truncated || before.truncated || after.truncated || change.truncated === true;
  if (truncated) {
    state.text = true;
    state.changes = true;
  }
  if (!path.text && !before.text && !after.text) return null;
  return {
    path: path.text,
    kind: kind.text || 'mutation',
    before: before.text,
    after: after.text,
    truncated
  };
}

function normalizeError(error, maxText, state) {
  if (error === null || error === undefined || error === '') return null;
  if (typeof error === 'string' || typeof error === 'number') {
    const message = cleanText(error, maxText);
    if (message.truncated) state.text = true;
    return message.text ? {type: '', message: message.text} : null;
  }
  if (typeof error !== 'object' && typeof error !== 'function') return null;
  const type = cleanText(error.type ?? '', 40);
  const message = cleanText(error.message ?? '', maxText);
  if (type.truncated || message.truncated) state.text = true;
  if (!type.text && !message.text) return null;
  return {type: type.text, message: message.text};
}

function kindOf(event, variables, changes) {
  if (event === 'call' || event === 'return' || event === 'mutation') return event;
  if (event === 'assignment' && (changes.length > 0 || variables.some(variable => variable.changed))) return 'mutation';
  return STEP_EVENT_KINDS.includes(event) ? event : 'line';
}

function traceIdOf(trace, revision, language) {
  if (trace && typeof trace === 'object' && typeof trace.id === 'string' && trace.id.trim()) {
    return cleanId(trace.id, 120);
  }
  return `trace-${revision}-${language || 'unknown'}`;
}

export function stepEventId(traceId, index) {
  return `evt-${cleanId(traceId, 120) || 'trace'}-${Math.max(0, Math.trunc(Number(index) || 0))}`;
}

export function createStepEvents(options = {}) {
  const {source = '', language = '', trace = null, steps = null, limits = {}} = options && typeof options === 'object' ? options : {};
  const merged = {
    maxEvents: clampLimit(limits?.maxEvents, STEP_EVENT_LIMITS.maxEvents, STEP_EVENT_LIMITS.maxEvents),
    maxSteps: clampLimit(limits?.maxSteps, STEP_EVENT_LIMITS.maxSteps, STEP_EVENT_LIMITS.maxSteps),
    maxVariables: clampLimit(limits?.maxVariables, STEP_EVENT_LIMITS.maxVariables, STEP_EVENT_LIMITS.maxVariables),
    maxText: clampLimit(limits?.maxText, STEP_EVENT_LIMITS.maxText, STEP_EVENT_LIMITS.maxText)
  };
  const rawSteps = Array.isArray(steps)
    ? steps
    : (trace && Array.isArray(trace.steps) ? trace.steps : []);
  const text = typeof source === 'string' ? source : '';
  const sourceLanguage = cleanId(language || (trace && trace.language) || '', 40);
  const revision = text
    ? sourceRevision(text)
    : (trace && typeof trace.sourceVersion === 'string' && trace.sourceVersion.trim()
      ? cleanId(trace.sourceVersion, 120)
      : sourceRevision(''));
  const traceId = traceIdOf(trace, revision, sourceLanguage);
  const state = {variables: false, changes: false, text: false};
  const events = [];
  const callStack = [];

  for (let index = 0; index < rawSteps.length && index < merged.maxSteps && events.length < merged.maxEvents; index++) {
    const step = rawSteps[index];
    if (!step || typeof step !== 'object' || Array.isArray(step)) continue;

    const event = cleanText(step.event ?? step.type ?? 'line', 40).text || 'line';
    const rawVariables = Array.isArray(step.snapshot?.vars)
      ? step.snapshot.vars
      : (Array.isArray(step.variables) ? step.variables : []);
    if (rawVariables.length > merged.maxVariables) state.variables = true;
    const variables = [];
    for (const variable of rawVariables.slice(0, merged.maxVariables)) {
      const normalized = normalizeVariable(variable, merged.maxText, state);
      if (normalized) variables.push(normalized);
    }
    const rawChanges = Array.isArray(step.changes) ? step.changes : [];
    if (rawChanges.length > merged.maxVariables) state.changes = true;
    const changes = [];
    for (const change of rawChanges.slice(0, merged.maxVariables)) {
      const normalized = normalizeChange(change, merged.maxText, state);
      if (normalized) changes.push(normalized);
    }

    const kind = kindOf(event, variables, changes);
    const rawLine = Number(step.line);
    const line = Number.isInteger(rawLine) && rawLine > 0 ? rawLine : null;
    const frameId = cleanId(step.frameId, 120) || null;
    const stack = Array.isArray(step.stack) ? step.stack : [];
    const stackTop = stack.length ? cleanId(stack[stack.length - 1]?.id ?? stack[stack.length - 1]?.name ?? '', 120) : '';
    const stackParent = stack.length > 1 ? cleanId(stack[stack.length - 2]?.id ?? stack[stack.length - 2]?.name ?? '', 120) : '';
    const stackParentForCall = callStack.length ? callStack[callStack.length - 1] : '';
    const parentCallId = cleanId(step.parentCallId, 120)
      || stackParent
      || (kind === 'call' ? stackParentForCall : (callStack.length > 1 ? callStack[callStack.length - 2] : ''))
      || null;
    let callId = cleanId(step.callId, 120)
      || frameId
      || stackTop
      || (kind === 'call' ? `call-${index}` : (callStack.length ? callStack[callStack.length - 1] : ''))
      || null;
    if (kind === 'call') {
      if (!callId) callId = `call-${index}`;
      callStack.push(callId);
    } else if (kind === 'return') {
      if (!callId && callStack.length) callId = callStack[callStack.length - 1];
      if (callStack.length) {
        const at = callId ? callStack.lastIndexOf(callId) : -1;
        if (at >= 0) callStack.splice(at, 1);
        else callStack.pop();
      }
    } else if (!callId && callStack.length) {
      callId = callStack[callStack.length - 1];
    }

    const rawStory = step.story ?? step.detail ?? step.description ?? '';
    const story = cleanText(rawStory, merged.maxText);
    const outputDelta = cleanText(step.outputDelta ?? '', merged.maxText);
    const error = normalizeError(step.error, merged.maxText, state);
    if (story.truncated || outputDelta.truncated) state.text = true;
    const eventTruncated = story.truncated || outputDelta.truncated
      || variables.some(variable => variable.truncated)
      || changes.some(change => change.truncated);

    events.push({
      version: STEP_EVENT_VERSION,
      id: stepEventId(traceId, index),
      index,
      traceId,
      sourceRevision: revision,
      language: sourceLanguage,
      kind,
      line,
      frameId,
      callId,
      parentCallId,
      stepId: cleanId(step.id ?? step.stepId ?? `step-${index}`, 120) || `step-${index}`,
      event,
      variables,
      changes,
      story: story.text,
      outputDelta: outputDelta.text,
      error,
      truncated: eventTruncated
    });
  }

  return {
    version: STEP_EVENT_VERSION,
    traceId,
    sourceRevision: revision,
    language: sourceLanguage,
    events,
    limits: merged,
    truncated: {
      steps: rawSteps.length > merged.maxSteps,
      events: rawSteps.length > events.length,
      variables: state.variables,
      changes: state.changes,
      text: state.text
    },
    totalSteps: rawSteps.length,
    totalEvents: events.length
  };
}

export function stepEventSummary(events) {
  const list = Array.isArray(events) ? events.filter(event => event && typeof event === 'object') : [];
  const counts = {};
  for (const event of list) {
    const kind = typeof event.kind === 'string' ? event.kind : 'line';
    counts[kind] = (counts[kind] || 0) + 1;
  }
  return {
    total: list.length,
    calls: counts.call || 0,
    returns: counts.return || 0,
    mutations: counts.mutation || 0,
    exceptions: counts.exception || 0,
    truncated: list.filter(event => event.truncated === true).length,
    traceIds: [...new Set(list.map(event => event.traceId).filter(Boolean))],
    firstId: list[0]?.id || '',
    lastId: list[list.length - 1]?.id || ''
  };
}
