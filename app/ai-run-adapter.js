// Generic display-only adapter for AI workflow runs (AW08+).
//
// A workflow calls createRun() and emits the steps it really performs. The
// adapter assigns ids and seq numbers, validates every event with the AW02
// schema, redacts paths/text and caps the stream. It never executes a command,
// edits a file or sends network traffic. No DOM and no imports outside the
// pure run model, so it can run in Node tests as well as the browser.

import {
  EVENT_KINDS,
  MAX_EVENTS,
  MAX_STEPS,
  RUN_MODEL_VERSION,
  STEP_KINDS,
  validateEvent
} from './ai-run-model.js';

export const ADAPTER_VERSION = 1;

const TERMINAL_KINDS = new Set(['run.finished', 'run.failed', 'run.cancelled']);
const STEP_ALIASES = Object.freeze({request: 'run'});
const STEP_SCOPED = new Set([
  'step.started', 'step.finished', 'file.read', 'file.write', 'file.diff',
  'command.started', 'command.finished', 'test.started', 'test.finished',
  'message.delta', 'approval.requested', 'approval.resolved', 'summary.updated', 'error'
]);

let localCounter = 0;

function defaultRunId() {
  localCounter += 1;
  return `run-${Date.now().toString(36)}-${localCounter}`;
}

function cleanText(value, max = 160) {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

function cleanInt(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return Math.max(0, Math.trunc(value));
  if (typeof value === 'string' && /^\s*\d+\s*$/.test(value)) return Math.max(0, Math.trunc(Number(value)));
  return undefined;
}

function cleanSigned(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return Math.trunc(value);
  if (typeof value === 'string' && /^\s*-?\d+\s*$/.test(value)) return Math.trunc(Number(value));
  return undefined;
}

function resolveStepKind(kind) {
  const mapped = STEP_ALIASES[kind] || kind;
  return STEP_KINDS.includes(mapped) ? mapped : '';
}

function copyEvent(event) {
  try {
    return JSON.parse(JSON.stringify(event));
  } catch {
    return event;
  }
}

export function createRun(options = {}) {
  const workflow = cleanText(options.workflow, 80) || 'workflow';
  const title = cleanText(options.title, 160) || 'AI run';
  const goal = cleanText(options.goal, 240);
  const actor = cleanText(options.actor, 120) || 'Codefield';
  const model = cleanText(options.model, 120);
  const privacy = options.privacy === 'code' ? 'code' : 'metadata';
  const workspace = typeof options.workspace === 'string' ? options.workspace : '';
  const home = typeof options.home === 'string' ? options.home : '';
  const runId = cleanText(options.runId, 200) || defaultRunId();
  const clock = typeof options.now === 'function' ? options.now : () => new Date().toISOString();
  const listener = typeof options.onEvent === 'function' ? options.onEvent : null;
  const maxEvents = Math.min(MAX_EVENTS, Math.max(1, Number.isFinite(options.maxEvents) ? Math.trunc(options.maxEvents) : MAX_EVENTS));
  const maxSteps = Math.min(MAX_STEPS, Math.max(1, Number.isFinite(options.maxSteps) ? Math.trunc(options.maxSteps) : MAX_STEPS));

  let seq = 0;
  let stepsStarted = 0;
  let terminal = false;
  const events = [];
  const active = new Set();

  function stamp() {
    try {
      const value = clock();
      if (value instanceof Date) return value.toISOString();
      if (typeof value === 'string' && value) return value;
    } catch {}
    return new Date().toISOString();
  }

  function emitEvent(kind, fields = {}) {
    if (terminal) return null;
    if (events.length >= maxEvents) return null;
    if (!EVENT_KINDS.includes(kind)) throw new TypeError(`Unknown event kind: ${kind}`);
    const nextSeq = seq + 1;
    const raw = {
      v: RUN_MODEL_VERSION,
      id: `${runId}-${nextSeq}`,
      runId,
      seq: nextSeq,
      ts: stamp(),
      kind
    };
    if (typeof fields.stepId === 'string' && fields.stepId) raw.stepId = fields.stepId;
    if (fields.target && typeof fields.target === 'object') raw.target = fields.target;
    if (typeof fields.status === 'string' && fields.status) raw.status = fields.status;
    if (typeof fields.summary === 'string' && fields.summary) raw.summary = fields.summary;
    if (typeof fields.actor === 'string' && fields.actor) raw.actor = fields.actor;
    if (fields.data && typeof fields.data === 'object') raw.data = fields.data;
    const checked = validateEvent(raw, {privacy, workspace, home});
    if (!checked.ok) {
      throw new TypeError(`Invalid run event (${kind}): ${checked.detail || checked.reason || 'validation failed'}`);
    }
    seq = nextSeq;
    events.push(copyEvent(checked.event));
    if (TERMINAL_KINDS.has(kind)) terminal = true;
    if (listener) {
      try {
        listener(copyEvent(checked.event));
      } catch {}
    }
    return checked.event;
  }

  function targetFor(fields) {
    if (fields.target && typeof fields.target === 'object') return fields.target;
    if (typeof fields.path === 'string' && fields.path.trim()) return {kind: 'file', path: fields.path};
    if (typeof fields.command === 'string' && fields.command.trim()) return {kind: 'command', path: ''};
    return undefined;
  }

  function beginStep(kind, fields = {}) {
    if (terminal) return null;
    const base = resolveStepKind(kind);
    if (!base) throw new TypeError(`Unknown step kind: ${kind}`);
    if (stepsStarted >= maxSteps || events.length >= maxEvents) return null;
    if (!STEP_KINDS.includes(base)) throw new TypeError(`Unknown step kind: ${kind}`);
    const stepId = `s${stepsStarted + 1}`;
    const data = {kind: base};
    const title = cleanText(fields.title, 160) || (base === 'run' && kind === 'request' ? 'Request' : '');
    if (title) data.title = title;
    const summary = cleanText(fields.summary, 240);
    const event = emitEvent('step.started', {
      stepId,
      summary,
      target: targetFor(fields),
      data
    });
    if (!event) return null;
    stepsStarted += 1;
    active.add(stepId);
    return stepId;
  }

  function finishStep(stepId, fields = {}) {
    if (!stepId || !active.has(stepId) || terminal) return null;
    const requested = typeof fields.status === 'string' ? fields.status : 'done';
    const status = ['done', 'failed', 'skipped', 'waiting'].includes(requested) ? requested : 'done';
    const summary = cleanText(fields.summary, 240);
    const data = {status};
    if (summary) data.summary = summary;
    if (typeof fields.message === 'string' && fields.message.trim()) data.message = fields.message;
    if (fields.evidence !== undefined && fields.evidence !== null) data.evidence = fields.evidence;
    const event = emitEvent('step.finished', {
      stepId,
      status,
      summary,
      data
    });
    if (event) active.delete(stepId);
    return event;
  }

  function filePayload(fields, isWrite) {
    const data = {};
    if (isWrite) {
      const action = typeof fields.action === 'string' && ['write', 'create', 'delete', 'rename'].includes(fields.action) ? fields.action : 'write';
      data.action = action;
      const added = cleanInt(fields.added);
      const removed = cleanInt(fields.removed);
      if (added !== undefined) data.added = added;
      if (removed !== undefined) data.removed = removed;
    }
    for (const key of ['bytes', 'lines']) {
      const value = cleanInt(fields[key]);
      if (value !== undefined) data[key] = value;
    }
    const language = cleanText(fields.language, 40);
    if (language) data.language = language;
    const revision = cleanText(fields.revision, 120);
    if (revision) data.revision = revision;
    if (fields.sensitive === true) data.sensitive = true;
    return data;
  }

  function commandPayload(fields) {
    const data = {};
    if (typeof fields.command === 'string' && fields.command.trim()) data.command = cleanText(fields.command, 240);
    const exit = cleanSigned(fields.exitCode ?? fields.exit_code ?? fields.code);
    if (exit !== undefined) data.exitCode = exit;
    const duration = fields.durationMs ?? fields.duration;
    if (typeof duration === 'number' && Number.isFinite(duration)) data.durationMs = Math.max(0, duration);
    return data;
  }

  function testPayload(fields) {
    const data = {};
    const suite = cleanText(fields.suite, 120);
    if (suite) data.suite = suite;
    for (const key of ['passed', 'failed', 'skipped', 'count', 'total']) {
      const value = cleanInt(fields[key]);
      if (value !== undefined) data[key] = value;
    }
    const duration = fields.durationMs ?? fields.duration;
    if (typeof duration === 'number' && Number.isFinite(duration)) data.durationMs = Math.max(0, duration);
    if (typeof fields.path === 'string' && fields.path.trim()) data.path = fields.path;
    return data;
  }

  function step(kind, fields = {}) {
    const base = resolveStepKind(kind);
    if (!base) throw new TypeError(`Unknown step kind: ${kind}`);
    if (terminal) return null;
    if (stepsStarted >= maxSteps || events.length >= maxEvents) return null;
    const path = typeof fields.path === 'string' ? fields.path.trim() : '';
    if ((base === 'read' || base === 'write') && !path) {
      throw new TypeError(`${kind} steps need a path.`);
    }
    const summary = cleanText(fields.summary, 240);
    const title = cleanText(fields.title, 160) || (base === 'read' || base === 'write' ? `${base === 'read' ? 'Read' : 'Write'} ${path}` : (base === 'run' && kind === 'request' ? 'Request' : ''));
    const stepId = beginStep(kind, {title, summary: '', path: path || undefined, target: targetFor(fields)});
    if (!stepId) return null;
    try {
      if (base === 'read' || base === 'write') {
        const isWrite = base === 'write';
        emitEvent(isWrite ? 'file.write' : 'file.read', {
          stepId,
          target: {kind: 'file', path},
          summary,
          data: filePayload(fields, isWrite)
        });
      } else if (base === 'test') {
        emitEvent('test.finished', {
          stepId,
          target: path ? {kind: 'test', path} : undefined,
          summary,
          data: testPayload(fields)
        });
      } else if (base === 'run' && typeof fields.command === 'string' && fields.command.trim()) {
        emitEvent('command.finished', {
          stepId,
          target: {kind: 'command', path: ''},
          summary,
          data: commandPayload(fields)
        });
      } else if (base === 'error' && typeof fields.message === 'string' && fields.message.trim()) {
        emitEvent('error', {
          stepId,
          summary: summary || cleanText(fields.message, 240),
          data: {message: cleanText(fields.message, 240)}
        });
      }
    } catch (error) {
      active.delete(stepId);
      terminal = false;
      throw error;
    }
    const failedTest = base === 'test' && (cleanInt(fields.failed) || 0) > 0;
    const status = typeof fields.status === 'string' ? fields.status : (failedTest ? 'failed' : (base === 'error' ? 'failed' : 'done'));
    finishStep(stepId, {status, summary, evidence: fields.evidence});
    return stepId;
  }

  function emit(kind, fields = {}) {
    if (!EVENT_KINDS.includes(kind)) throw new TypeError(`Unknown event kind: ${kind}`);
    if (STEP_SCOPED.has(kind) && (typeof fields.stepId !== 'string' || !fields.stepId.trim())) {
      throw new TypeError(`${kind} needs a stepId.`);
    }
    return emitEvent(kind, fields);
  }

  function finish(fields = {}) {
    if (terminal) return null;
    const status = ['done', 'failed', 'cancelled'].includes(fields.status) ? fields.status : 'done';
    const summary = cleanText(fields.summary, 240) || 'Run finished.';
    const event = emitEvent('run.finished', {
      status,
      summary,
      data: {status}
    });
    if (event) active.clear();
    return event;
  }

  function fail(fields = {}) {
    if (terminal) return null;
    const input = typeof fields === 'string' ? {message: fields} : (fields && typeof fields === 'object' ? fields : {});
    const message = cleanText(input.message, 240) || 'Run failed.';
    const summary = cleanText(input.summary, 240) || message;
    const data = {message};
    const lastGood = cleanText(input.lastGoodStep, 200);
    if (lastGood) data.lastGoodStep = lastGood;
    const event = emitEvent('run.failed', {status: 'failed', summary, data});
    if (event) active.clear();
    return event;
  }

  function cancel(fields = {}) {
    if (terminal) return null;
    const input = typeof fields === 'string' ? {reason: fields} : (fields && typeof fields === 'object' ? fields : {});
    const reason = cleanText(input.reason, 240) || 'Stopped.';
    const summary = cleanText(input.summary, 240) || reason;
    const event = emitEvent('run.cancelled', {status: 'cancelled', summary, data: {reason}});
    if (event) active.clear();
    return event;
  }

  const startedEvent = emitEvent('run.started', {
    summary: title,
    actor,
    data: {
      workflow,
      title,
      goal,
      privacy,
      actor,
      ...(model ? {model} : {})
    }
  });

  return {
    version: ADAPTER_VERSION,
    id: runId,
    workflow,
    started: Boolean(startedEvent),
    isTerminal: () => terminal,
    events: () => events.map(copyEvent),
    beginStep,
    finishStep,
    step,
    emit,
    finish,
    fail,
    cancel,
    _test: () => ({seq, stepsStarted, active: [...active]})
  };
}

export default createRun;
