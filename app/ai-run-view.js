// AI work view shell (AW04, AW05).
//
// A DOM renderer for the Now card and the simple step list. It reads the view
// state from app/ai-run-model.js or app/ai-run-demo.js and never calls a
// workflow, edits a file or touches the network. The pure helpers at the top
// are safe to import in Node for tests; mountRunView only touches the DOM when
// it is called.

import {isSensitivePath} from './ai-run-model.js';

const WORDS = Object.freeze({
  idle: 'Idle',
  planning: 'Planning',
  reading: 'Reading',
  writing: 'Writing',
  running: 'Running',
  testing: 'Testing',
  waiting: 'Waiting for you',
  paused: 'Paused',
  summarizing: 'Summarizing',
  finishing: 'Finishing',
  done: 'Done',
  failed: 'Failed',
  stopped: 'Stopped'
});

const MARKS = Object.freeze({
  idle: '○',
  planning: '◇',
  reading: '←',
  writing: '✎',
  running: '▶',
  testing: '✓',
  waiting: '!',
  paused: 'Ⅱ',
  summarizing: '≡',
  finishing: '✓',
  done: '✓',
  failed: '✗',
  stopped: '■'
});

const KIND_WORDS = Object.freeze({
  plan: 'planning',
  read: 'reading',
  write: 'writing',
  run: 'running',
  test: 'testing',
  ask: 'waiting',
  approve: 'waiting',
  summarize: 'summarizing',
  finish: 'finishing',
  error: 'failed'
});

const KIND_LABELS = Object.freeze({
  plan: 'Plan',
  read: 'Read',
  write: 'Write',
  run: 'Run',
  test: 'Test',
  ask: 'Ask',
  approve: 'Approve',
  summarize: 'Summarize',
  finish: 'Finish',
  error: 'Error'
});

const STATUS_LABELS = Object.freeze({
  pending: 'Pending',
  active: 'Active',
  done: 'Done',
  failed: 'Failed',
  skipped: 'Skipped',
  waiting: 'Waiting'
});

const STATUS_MARKS = Object.freeze({
  pending: '○',
  active: '●',
  done: '✓',
  failed: '✗',
  skipped: '–',
  waiting: '…'
});

const SPEEDS = Object.freeze([0.5, 1, 2]);
const FILTERS = Object.freeze([
  ['all', 'All'],
  ['read', 'Read'],
  ['write', 'Write'],
  ['test', 'Test'],
  ['errors', 'Errors']
]);
const ACTION_LABELS = Object.freeze({
  read: 'Read',
  write: 'Write',
  create: 'Create',
  delete: 'Delete',
  rename: 'Rename',
  command: 'Run command',
  test: 'Run tests',
  plan: 'Plan',
  summarize: 'Summarize',
  finish: 'Finish',
  ask: 'Ask',
  approve: 'Approve',
  error: 'Error'
});

export const TIMELINE_VIRTUALIZE_ABOVE = 100;
export const TIMELINE_ROW_HEIGHT = 96;
export const TIMELINE_WINDOW = 16;
export const KEYBOARD_SHORTCUTS = Object.freeze({
  playPause: 'Space',
  back: 'ArrowLeft',
  forward: 'ArrowRight',
  first: 'Home',
  last: 'End',
  open: 'Enter',
  close: 'Escape',
  next: 'ArrowDown',
  previous: 'ArrowUp'
});

function list(value) {
  return Array.isArray(value) ? value : [];
}

function cleanText(value, maxChars = 220) {
  const text = String(value ?? '').replace(/\s+/g, ' ').trim();
  if (text.length <= maxChars) return text;
  return text.slice(0, Math.max(0, maxChars - 1)).trimEnd() + '…';
}

function lastTouchPath(step) {
  const touches = list(step?.touches);
  for (let index = touches.length - 1; index >= 0; index--) {
    if (typeof touches[index]?.path === 'string' && touches[index].path) return touches[index].path;
  }
  return '';
}

function stepTarget(step) {
  return step?.target?.path
    || lastTouchPath(step)
    || (typeof step?.test?.path === 'string' ? step.test.path : '')
    || (typeof step?.command?.command === 'string' ? step.command.command : '')
    || '';
}

export function formatElapsed(startedAt, endedAt) {
  const start = Date.parse(startedAt || '');
  const end = Date.parse(endedAt || '');
  if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) return '0:00';
  const seconds = Math.floor((end - start) / 1000);
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${String(seconds % 60).padStart(2, '0')}`;
}

export function describeStep(step, currentId = '') {
  const source = step && typeof step === 'object' ? step : {};
  const kind = typeof source.kind === 'string' ? source.kind : '';
  const status = typeof source.status === 'string' && STATUS_LABELS[source.status] ? source.status : 'pending';
  const title = cleanText(source.title || source.summary || KIND_LABELS[kind] || 'Step', 140);
  return {
    id: typeof source.id === 'string' ? source.id : '',
    kind,
    kindLabel: KIND_LABELS[kind] || 'Step',
    status,
    statusLabel: STATUS_LABELS[status],
    mark: STATUS_MARKS[status],
    title,
    summary: cleanText(source.summary || '', 180),
    target: cleanText(stepTarget(source), 180),
    current: Boolean(source.id && source.id === currentId)
  };
}

function intOrNull(value) {
  if (value === null || value === undefined || value === '') return null;
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? Math.trunc(number) : null;
}

function finiteOrNull(value) {
  if (value === null || value === undefined || value === '') return null;
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : null;
}

function boundDiff(value) {
  const maxLines = 120;
  const maxChars = 8000;
  const lines = String(value).split(/\r?\n/);
  let truncated = false;
  let kept = lines;
  if (lines.length > maxLines) {
    kept = lines.slice(0, maxLines);
    truncated = true;
  }
  let text = kept.join('\n');
  if (text.length > maxChars) {
    text = text.slice(0, maxChars);
    truncated = true;
  }
  return {text, truncated};
}

export function describeStepDetail(step, options = {}) {
  const source = step && typeof step === 'object' ? step : {};
  const base = describeStep(source, typeof options.currentId === 'string' ? options.currentId : '');
  const privacy = options.privacy === 'code' ? 'code' : 'metadata';
  const showCode = privacy === 'code' && options.showCode === true;
  const target = source.target && typeof source.target === 'object' ? source.target : {};
  const touches = list(source.touches).filter(touch => touch && typeof touch === 'object');
  const evidence = list(source.evidence).filter(entry => entry && typeof entry === 'object');
  const diffEntry = [...evidence].reverse().find(entry => entry.kind === 'file.diff') || null;
  const commandEntry = [...evidence].reverse().find(entry => entry.kind === 'command.finished') || null;
  const testEntry = [...evidence].reverse().find(entry => entry.kind === 'test.finished') || null;
  const errorEntry = [...evidence].reverse().find(entry => entry.kind === 'error') || null;

  let path = typeof target.path === 'string' ? target.path : '';
  if (!path) {
    const lastTouch = [...touches].reverse().find(touch => typeof touch.path === 'string' && touch.path);
    if (lastTouch) path = lastTouch.path;
  }
  if (!path && diffEntry && typeof diffEntry.path === 'string') path = diffEntry.path;
  const test = source.test && typeof source.test === 'object' ? source.test : {};
  if (!path && typeof test.path === 'string') path = test.path;

  const touch = [...touches].reverse().find(item => item.path === path) || touches[touches.length - 1] || null;
  let action = touch && typeof touch.action === 'string' ? touch.action : '';
  if (!action) {
    if (base.kind === 'run') action = 'command';
    else if (base.kind === 'test') action = 'test';
    else if (base.kind) action = base.kind;
    else action = '';
  }

  const commandSource = source.command && typeof source.command === 'object' ? source.command : {};
  const commandText = typeof commandSource.command === 'string' && commandSource.command
    ? commandSource.command
    : (typeof commandEntry?.command === 'string' ? commandEntry.command : '');
  const exitCode = intOrNull(commandSource.exitCode ?? commandEntry?.exitCode);
  const commandDuration = finiteOrNull(commandSource.durationMs ?? commandEntry?.durationMs);
  const command = commandText
    ? {
      text: cleanText(commandText, 180),
      cwd: cleanText(commandSource.cwd || '', 120),
      exitCode,
      durationMs: commandDuration
    }
    : null;

  const passed = intOrNull(test.passed ?? testEntry?.passed);
  const failed = intOrNull(test.failed ?? testEntry?.failed);
  const skipped = intOrNull(test.skipped ?? testEntry?.skipped);
  const testDuration = finiteOrNull(test.durationMs ?? testEntry?.durationMs);
  const testDetail = source.test || testEntry
    ? {
      suite: cleanText(test.suite || testEntry?.suite || '', 120),
      passed,
      failed,
      skipped,
      durationMs: testDuration,
      status: typeof test.status === 'string' ? test.status : ''
    }
    : null;

  const approvalSource = source.approval && typeof source.approval === 'object' ? source.approval : null;
  const approval = approvalSource && (approvalSource.question || approvalSource.options?.length || approvalSource.choice)
    ? {
      question: cleanText(approvalSource.question || '', 160),
      options: list(approvalSource.options).filter(option => typeof option === 'string' && option.trim()).map(option => cleanText(option, 80)).slice(0, 8),
      choice: cleanText(approvalSource.choice || '', 80)
    }
    : null;

  const sensitive = touch?.sensitive === true
    || source.sensitive === true
    || diffEntry?.sensitive === true
    || Boolean(path && isSensitivePath(path))
    || Boolean(typeof diffEntry?.path === 'string' && diffEntry.path && isSensitivePath(diffEntry.path));
  const hasDiff = Boolean(diffEntry);
  const diffAllowed = Boolean(
    diffEntry
    && !sensitive
    && privacy === 'code'
    && typeof diffEntry.diff === 'string'
    && diffEntry.diff
    && diffEntry.redacted !== true
    && !diffEntry.diff.startsWith('[redacted')
  );
  const diffRedacted = hasDiff && !diffAllowed;
  let diffText = '';
  let diffTruncated = false;
  if (showCode && diffAllowed) {
    const bounded = boundDiff(diffEntry.diff);
    diffText = bounded.text;
    diffTruncated = bounded.truncated;
  }

  const error = cleanText(source.error || errorEntry?.message || '', 240);
  const rawKind = base.kind;
  const why = cleanText(source.summary || base.summary || base.title || '', 220);

  return {
    ...base,
    rawKind,
    unknownKind: Boolean(rawKind && !KIND_LABELS[rawKind]),
    action,
    actionLabel: ACTION_LABELS[action] || KIND_LABELS[action] || 'Step',
    path,
    why,
    added: touch ? intOrNull(touch.added) : null,
    removed: touch ? intOrNull(touch.removed) : null,
    bytes: touch ? intOrNull(touch.bytes) : null,
    lines: touch ? intOrNull(touch.lines) : null,
    language: cleanText(touch?.language || '', 40),
    revision: cleanText(touch?.revision || '', 120),
    sensitive,
    hasDiff,
    diffAllowed,
    diffRedacted,
    showCode,
    diffText,
    diffTruncated,
    command,
    test: testDetail,
    approval,
    error
  };
}

export const WORK_MAP_MAX_NODES = 12;
const WORK_MAP_WIDTH = 440;
const WORK_MAP_ROW_TOP = 96;
const WORK_MAP_ROW_PITCH = 100;
const WORK_MAP_NODE_WIDTH = 208;
const WORK_MAP_NODE_HEIGHT = 92;
const WORK_MAP_COLUMNS = Object.freeze([10, 222]);
const WORK_MAP_HUB = Object.freeze({x: 110, y: 14, width: 220, height: 38, centerX: 220, bottomY: 52});

function countOf(value) {
  const parsed = intOrNull(value);
  return parsed === null ? 0 : parsed;
}

function workMapTestLabel(passed, failed, total, status) {
  if (failed > 0) return `✗ ${failed} failed`;
  if (status === 'fail') return '✗ failed';
  if (total > 0 || passed > 0 || status === 'pass') {
    const shown = passed || total;
    return `✓ ${shown} ${shown === 1 ? 'test' : 'tests'} passed`;
  }
  return '';
}

export function describeWorkMap(input = {}) {
  const state = input && typeof input === 'object' ? input : {};
  const snapshot = state.snapshot && typeof state.snapshot === 'object' ? state.snapshot : state;
  const rawMap = snapshot.fileMap && typeof snapshot.fileMap === 'object' ? snapshot.fileMap : {};
  const rawFiles = list(rawMap.files).filter(file => file && typeof file === 'object' && typeof file.path === 'string' && file.path);
  const rawEdges = list(rawMap.edges).filter(edge => edge && typeof edge === 'object');
  const rawSteps = list(snapshot.steps);
  const summary = snapshot.summary && typeof snapshot.summary === 'object'
    ? snapshot.summary
    : (state.summary && typeof state.summary === 'object' ? state.summary : {});
  let currentStep = snapshot.currentStep && typeof snapshot.currentStep === 'object'
    ? snapshot.currentStep
    : (typeof state.currentStepId === 'string' ? rawSteps.find(step => step && step.id === state.currentStepId) : null);
  if (!currentStep && rawSteps.length) currentStep = rawSteps[rawSteps.length - 1] || null;

  let currentFile = typeof summary.currentFile === 'string' ? cleanText(summary.currentFile, 160) : '';
  if (!currentFile && currentStep?.target && typeof currentStep.target.path === 'string') {
    currentFile = cleanText(currentStep.target.path, 160);
  }
  if (!currentFile && currentStep?.id) {
    const stepEdges = rawEdges
      .filter(edge => edge.stepId === currentStep.id)
      .sort((left, right) => (Number(left.seq) || 0) - (Number(right.seq) || 0));
    const last = stepEdges[stepEdges.length - 1];
    if (last && typeof last.path === 'string') currentFile = cleanText(last.path, 160);
  }

  const byPath = new Map();
  for (const raw of rawFiles) {
    const path = cleanText(raw.path, 160);
    if (!path) continue;
    const tests = raw.tests && typeof raw.tests === 'object' ? raw.tests : {};
    const total = countOf(tests.count);
    const passed = countOf(tests.passed);
    const failed = countOf(tests.failed);
    const skipped = countOf(tests.skipped);
    const status = typeof tests.status === 'string' ? tests.status : '';
    const reads = countOf(raw.reads);
    const writes = countOf(raw.writes);
    const added = countOf(raw.added);
    const removed = countOf(raw.removed);
    const hasTest = total > 0 || passed > 0 || failed > 0 || status === 'pass' || status === 'fail';
    const testLabel = workMapTestLabel(passed, failed, total, status);
    const sensitive = raw.sensitive === true || isSensitivePath(path);
    const actions = list(raw.actions).filter(action => typeof action === 'string' && action);
    const parts = [];
    if (reads > 0) parts.push(`${reads} ${reads === 1 ? 'read' : 'reads'}`);
    if (writes > 0) parts.push(`${writes} ${writes === 1 ? 'write' : 'writes'}`);
    if (added > 0 || removed > 0) parts.push(`+${added} -${removed}`);
    if (hasTest) parts.push(`tests: ${passed} passed, ${failed} failed${skipped ? `, ${skipped} skipped` : ''}`);
    if (sensitive) parts.push('sensitive path');
    if (path === currentFile) parts.push('current file');
    if (!parts.length) parts.push('touched file');
    const countParts = [];
    if (reads > 0) countParts.push(`Read ${reads}`);
    if (writes > 0) countParts.push(`Write ${writes}`);
    const countsLabel = countParts.length ? countParts.join(' · ') : (hasTest ? 'Tested only' : 'No file touches');
    byPath.set(path, {
      path,
      label: cleanText(path, 30),
      actions,
      reads,
      writes,
      added,
      removed,
      bytes: intOrNull(raw.bytes),
      lines: intOrNull(raw.lines),
      language: cleanText(raw.language || '', 40),
      revision: cleanText(raw.revision || '', 120),
      sensitive,
      hasTest,
      testLabel,
      testSummary: hasTest ? `${passed} passed, ${failed} failed${skipped ? `, ${skipped} skipped` : ''}` : '',
      countsLabel,
      testBadgeWidth: hasTest ? Math.min(188, 12 + testLabel.length * 5.7) : 0,
      current: path === currentFile,
      summary: parts.join('; ')
    });
  }
  const files = [...byPath.values()].sort((left, right) => (left.path < right.path ? -1 : left.path > right.path ? 1 : 0));
  const shown = files.slice(0, WORK_MAP_MAX_NODES);
  const nodes = shown.map((file, index) => {
    const column = index % 2;
    const row = Math.floor(index / 2);
    const x = WORK_MAP_COLUMNS[column];
    const y = WORK_MAP_ROW_TOP + row * WORK_MAP_ROW_PITCH;
    return {
      ...file,
      x,
      y,
      width: WORK_MAP_NODE_WIDTH,
      height: WORK_MAP_NODE_HEIGHT,
      centerX: x + WORK_MAP_NODE_WIDTH / 2,
      centerY: y + WORK_MAP_NODE_HEIGHT / 2
    };
  });
  const edges = [];
  for (const node of nodes) {
    if (node.reads > 0) {
      edges.push({
        kind: 'read', path: node.path, x1: node.centerX - 5, y1: node.y, x2: WORK_MAP_HUB.centerX - 5, y2: WORK_MAP_HUB.bottomY
      });
    }
    if (node.writes > 0) {
      edges.push({
        kind: 'write', path: node.path, x1: WORK_MAP_HUB.centerX + 5, y1: WORK_MAP_HUB.bottomY, x2: node.centerX + 5, y2: node.y
      });
    }
  }
  const rows = Math.ceil(nodes.length / 2);
  const hub = {
    ...WORK_MAP_HUB,
    label: cleanText(currentStep?.title ? `Now: ${currentStep.title}` : 'Now', 34)
  };
  const height = nodes.length ? WORK_MAP_ROW_TOP + rows * WORK_MAP_ROW_PITCH + 6 : 64;
  const groups = {
    read: files.filter(file => file.reads > 0).map(file => file.path),
    written: files.filter(file => file.writes > 0).map(file => file.path),
    tested: files.filter(file => file.hasTest).map(file => file.path)
  };
  return {
    empty: files.length === 0,
    files,
    nodes,
    edges,
    hub,
    groups,
    hiddenList: files.map(file => `${file.path}: ${file.summary}.`),
    currentFile,
    moreCount: Math.max(0, files.length - nodes.length),
    width: WORK_MAP_WIDTH,
    height
  };
}

export function describeRunState(input = {}) {
  const state = input && typeof input === 'object' ? input : {};
  const snapshot = state.snapshot && typeof state.snapshot === 'object' ? state.snapshot : state;
  const run = snapshot.run && typeof snapshot.run === 'object' ? snapshot.run : null;
  const steps = list(snapshot.steps);
  const plan = list(snapshot.plan);
  const summary = snapshot.summary && typeof snapshot.summary === 'object' ? snapshot.summary : {};
  const events = list(snapshot.events);
  const gaps = list(snapshot.gaps).filter(gap => gap && typeof gap === 'object');
  const current = snapshot.currentStep && typeof snapshot.currentStep === 'object'
    ? snapshot.currentStep
    : (steps[steps.length - 1] || null);
  const currentStatus = typeof current?.status === 'string' ? current.status : '';
  const runStatus = typeof run?.status === 'string' ? run.status : '';
  const playback = Number.isFinite(state.index) && Number.isFinite(state.total);
  const isPaused = state.paused === true || runStatus === 'paused';
  const playerPaused = playback && state.playing === false && state.index > 0 && !state.finished
    && currentStatus !== 'waiting' && currentStatus !== 'failed' && currentStatus !== 'active';

  let key = 'idle';
  if (!run && steps.length === 0) key = 'idle';
  else if (runStatus === 'cancelled') key = 'stopped';
  else if (runStatus === 'failed' || currentStatus === 'failed' || current?.kind === 'error') key = 'failed';
  else if (runStatus === 'done') key = 'done';
  else if (runStatus === 'waiting' || currentStatus === 'waiting' || (current && (current.kind === 'ask' || current.kind === 'approve') && currentStatus !== 'done' && currentStatus !== 'skipped')) key = 'waiting';
  else if (isPaused || playerPaused) key = 'paused';
  else if (current && currentStatus !== 'pending' && currentStatus !== 'skipped') {
    key = KIND_WORDS[current.kind] || 'planning';
  } else if (current) key = 'planning';
  else if (run && steps.length === 0 && plan.length) key = 'planning';
  else key = 'idle';

  const waiting = key === 'waiting';
  const approval = current?.approval && typeof current.approval === 'object' ? current.approval : {};
  const question = waiting ? cleanText(approval.question || current?.summary || '', 160) : '';
  const options = waiting && Array.isArray(approval.options)
    ? approval.options.filter(option => typeof option === 'string' && option.trim()).slice(0, 8).map(option => cleanText(option, 80))
    : [];

  const filesWritten = Array.isArray(summary.filesWritten)
    ? new Set(summary.filesWritten.filter(path => typeof path === 'string' && path)).size
    : (Array.isArray(snapshot.fileMap?.files)
      ? snapshot.fileMap.files.filter(file => file && Number(file.writes) > 0).length
      : 0);

  const runTitle = cleanText(state.title || run?.title || 'Current run', 160);
  const label = typeof state.label === 'string' ? state.label.trim() : '';
  const currentTitle = cleanText(current?.title || '', 140);
  const noSteps = Boolean(run) && steps.length === 0;

  let stepTitle = currentTitle;
  let summaryLine = '';
  if (key === 'idle') {
    stepTitle = '';
    summaryLine = 'Ask the AI to build something.';
  } else if (key === 'done') {
    stepTitle = currentTitle || 'Run complete';
    summaryLine = noSteps
      ? 'The workflow did not report steps. Showing the answer only.'
      : (filesWritten > 0
        ? `${filesWritten} ${filesWritten === 1 ? 'file' : 'files'} changed`
        : cleanText(current?.summary || 'Run complete.', 180));
  } else if (key === 'failed') {
    stepTitle = currentTitle || 'Run failed';
    summaryLine = cleanText(run?.message || summary.blocker || current?.error || current?.summary || 'Run failed', 180);
  } else if (key === 'stopped') {
    stepTitle = currentTitle || 'Run stopped';
    summaryLine = cleanText(run?.message || current?.summary || 'Run stopped.', 180);
  } else if (key === 'waiting') {
    stepTitle = currentTitle || 'Waiting for you';
    summaryLine = cleanText(question || 'Your decision is needed.', 160);
    if (options.length) summaryLine = cleanText(`${summaryLine} Options: ${options.join(' / ')}`, 220);
  } else if (key === 'paused') {
    stepTitle = currentTitle || 'Paused';
    summaryLine = cleanText(current?.summary || 'Playback paused.', 180);
  } else if (key === 'running') {
    stepTitle = currentTitle || 'Run command';
    summaryLine = cleanText(current?.command?.command || current?.summary || 'Running command.', 180);
  } else if (key === 'testing') {
    stepTitle = currentTitle || 'Run tests';
    summaryLine = cleanText(current?.test?.suite || current?.summary || 'Running tests.', 180);
  } else {
    stepTitle = currentTitle || (plan[0] ? cleanText(plan[0], 140) : '');
    summaryLine = cleanText(current?.summary || current?.error || (plan.length ? 'Planning the work.' : 'Work in progress.'), 180);
  }

  const file = cleanText(
    summary.currentFile
      || (current && current.kind !== 'run' && current.kind !== 'test' ? stepTarget(current) : '')
      || '',
    160
  );
  const lastEvent = events[events.length - 1];
  const elapsed = formatElapsed(run?.startedAt, run?.endedAt || lastEvent?.ts || run?.startedAt);
  const currentIndex = current && current.id
    ? steps.findIndex(step => step?.id === current.id)
    : -1;
  const stepNumber = playback
    ? state.index
    : (key === 'done' || key === 'failed' || key === 'stopped'
      ? steps.length
      : (currentIndex >= 0 ? currentIndex + 1 : (current ? 1 : 0)));
  const stepTotal = playback ? state.total : steps.length;
  const progress = stepTotal > 0 ? `${stepNumber} of ${stepTotal}` : '';
  const word = WORDS[key] || 'Idle';
  const mark = MARKS[key] || '○';

  let sentence;
  if (key === 'idle') sentence = 'Idle. Ask the AI to build something.';
  else if (key === 'done') sentence = `Done: ${summaryLine}${progress ? ', ' + progress : ''}.`;
  else if (key === 'failed') sentence = `Failed: ${summaryLine}.`;
  else if (key === 'stopped') sentence = `Stopped: ${summaryLine}.`;
  else if (key === 'waiting') sentence = `Waiting for you: ${question || 'your decision is needed'}.`;
  else if (key === 'paused') sentence = `Paused: ${stepTitle || 'playback paused'}${progress ? ', ' + progress : ''}.`;
  else sentence = `${word}${stepTitle ? ' ' + stepTitle : ''}${key === 'running' && current?.command?.command ? ': ' + current.command.command : ''}${progress ? ', ' + progress : ''}.`;
  const announcement = cleanText(sentence, 180);

  const stepRows = steps.map(step => describeStep(step, current?.id || ''));
  const gapMissing = gaps.reduce((total, gap) => total + (Number.isFinite(Number(gap.missing)) ? Math.max(0, Number(gap.missing)) : 0), 0);
  const gapLabel = gaps.length ? `Steps missing (${gapMissing || gaps.length})` : '';

  return {
    key,
    word,
    mark,
    title: runTitle,
    stepTitle,
    summary: summaryLine,
    file,
    elapsed,
    progress,
    label,
    question,
    options,
    announcement,
    currentStepId: current?.id || '',
    steps: stepRows,
    gaps: gaps.map(gap => ({...gap})),
    gapLabel,
    noSteps,
    playback,
    index: playback ? state.index : null,
    total: playback ? state.total : null,
    playing: state.playing === true,
    speed: Number.isFinite(state.speed) ? state.speed : 1,
    privacy: run?.privacy === 'code' ? 'code' : 'metadata',
    reducedMotion: state.reducedMotion === true || state.motion === 'none',
    motion: state.motion === 'none' ? 'none' : 'step',
    canBack: playback ? state.index > 0 : false,
    canForward: playback ? state.index < state.total : false,
    showReview: key === 'done',
    showRetry: key === 'failed',
    terminal: key === 'done' || key === 'failed' || key === 'stopped'
  };
}

function makeElement(doc, tag, className, text) {
  const element = doc.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function makeSvg(doc, tag, attributes = {}, text) {
  const element = doc.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [name, value] of Object.entries(attributes)) {
    if (value !== undefined && value !== null) element.setAttribute(name, String(value));
  }
  if (text !== undefined) element.textContent = text;
  return element;
}

let viewCounter = 0;

export function mountRunView(container, options = {}) {
  const doc = options.document || (container && container.ownerDocument) || (typeof document !== 'undefined' ? document : null);
  const host = typeof container === 'string' && doc ? doc.querySelector(container) : container;
  if (!host || typeof host.appendChild !== 'function') {
    throw new TypeError('mountRunView needs a container element.');
  }
  if (!doc) throw new TypeError('mountRunView needs a document.');
  const onAction = typeof options.onAction === 'function' ? options.onAction : null;
  const resultActions = options.resultActions !== false;

  const viewId = `ai-run-view-${++viewCounter}`;
  const root = makeElement(doc, 'section', 'ai-run');
  root.setAttribute('role', 'region');
  root.setAttribute('aria-label', 'AI work');
  root.dataset.state = 'idle';
  root.dataset.motion = 'step';

  const head = makeElement(doc, 'header', 'ai-run-head');
  const headingWrap = makeElement(doc, 'div', 'ai-run-heading');
  headingWrap.append(
    makeElement(doc, 'p', 'ai-run-kicker', 'AI work'),
    makeElement(doc, 'h2', 'ai-run-title', 'Current run')
  );
  const script = makeElement(doc, 'p', 'ai-run-script');
  script.hidden = true;
  head.append(headingWrap, script);

  const now = makeElement(doc, 'div', 'ai-run-now');
  now.dataset.nowCard = 'true';
  now.dataset.state = 'idle';
  const statusRow = makeElement(doc, 'div', 'ai-run-status-row');
  const mark = makeElement(doc, 'span', 'ai-run-mark', '○');
  mark.setAttribute('aria-hidden', 'true');
  const word = makeElement(doc, 'p', 'ai-run-word');
  word.dataset.now = 'word';
  const progress = makeElement(doc, 'p', 'ai-run-progress');
  progress.dataset.now = 'progress';
  statusRow.append(mark, word, progress);

  const stepTitle = makeElement(doc, 'h3', 'ai-run-step-title');
  stepTitle.dataset.now = 'step-title';
  const summaryEl = makeElement(doc, 'p', 'ai-run-summary');
  summaryEl.dataset.now = 'summary';

  const facts = makeElement(doc, 'dl', 'ai-run-facts');
  const fileFact = makeElement(doc, 'div', 'ai-run-fact');
  const fileEl = makeElement(doc, 'dd', 'ai-run-file');
  fileEl.dataset.now = 'file';
  fileFact.append(makeElement(doc, 'dt', '', 'Current file'), fileEl);
  const elapsedFact = makeElement(doc, 'div', 'ai-run-fact ai-run-fact-time');
  const elapsedEl = makeElement(doc, 'dd', 'ai-run-elapsed');
  elapsedEl.dataset.now = 'elapsed';
  elapsedFact.append(makeElement(doc, 'dt', '', 'Elapsed'), elapsedEl);
  facts.append(fileFact, elapsedFact);

  const playbackWrap = makeElement(doc, 'div', 'ai-run-playback');
  playbackWrap.dataset.now = 'playback';
  const controls = makeElement(doc, 'div', 'ai-run-controls');
  controls.setAttribute('role', 'group');
  controls.setAttribute('aria-label', 'Playback controls');
  const playBtn = makeElement(doc, 'button', 'ai-run-btn ai-run-btn-primary', 'Play');
  playBtn.type = 'button';
  playBtn.dataset.action = 'toggle';
  playBtn.setAttribute('aria-keyshortcuts', KEYBOARD_SHORTCUTS.playPause);
  const backBtn = makeElement(doc, 'button', 'ai-run-btn', 'Back');
  backBtn.type = 'button';
  backBtn.dataset.action = 'back';
  backBtn.setAttribute('aria-keyshortcuts', KEYBOARD_SHORTCUTS.back);
  const forwardBtn = makeElement(doc, 'button', 'ai-run-btn', 'Step');
  forwardBtn.type = 'button';
  forwardBtn.dataset.action = 'forward';
  forwardBtn.setAttribute('aria-keyshortcuts', KEYBOARD_SHORTCUTS.forward);
  const restartBtn = makeElement(doc, 'button', 'ai-run-btn', 'Restart');
  restartBtn.type = 'button';
  restartBtn.dataset.action = 'restart';
  restartBtn.setAttribute('aria-keyshortcuts', KEYBOARD_SHORTCUTS.first);
  controls.append(playBtn, backBtn, forwardBtn, restartBtn);

  const speedWrap = makeElement(doc, 'div', 'ai-run-speed');
  speedWrap.setAttribute('role', 'group');
  speedWrap.setAttribute('aria-label', 'Playback speed');
  const speedButtons = SPEEDS.map(speed => {
    const button = makeElement(doc, 'button', 'ai-run-btn ai-run-speed-btn', `${speed}×`);
    button.type = 'button';
    button.dataset.action = 'speed';
    button.dataset.speed = String(speed);
    button.setAttribute('aria-label', `Playback speed ${speed} times`);
    button.setAttribute('aria-pressed', 'false');
    return button;
  });
  speedWrap.append(...speedButtons);
  playbackWrap.append(controls, speedWrap);

  const resultSlot = makeElement(doc, 'div', 'ai-run-result-slot');
  const reviewBtn = makeElement(doc, 'button', 'ai-run-btn ai-run-btn-result', 'Review changes');
  reviewBtn.type = 'button';
  reviewBtn.dataset.action = 'review';
  reviewBtn.hidden = true;
  const retryBtn = makeElement(doc, 'button', 'ai-run-btn ai-run-btn-result', 'Retry');
  retryBtn.type = 'button';
  retryBtn.dataset.action = 'retry';
  retryBtn.hidden = true;
  resultSlot.append(reviewBtn, retryBtn);

  const announcer = makeElement(doc, 'p', 'ai-run-sr-only ai-run-announce');
  announcer.dataset.now = 'announce';
  announcer.setAttribute('role', 'status');
  announcer.setAttribute('aria-live', 'polite');
  announcer.setAttribute('aria-atomic', 'true');

  now.append(statusRow, stepTitle, summaryEl, facts, playbackWrap, resultSlot, announcer);

  const timeline = makeElement(doc, 'div', 'ai-run-timeline');
  const timelineHead = makeElement(doc, 'div', 'ai-run-timeline-head');
  const stepsTitle = makeElement(doc, 'h3', 'ai-run-subtitle', 'Steps');
  const followBtn = makeElement(doc, 'button', 'ai-run-btn ai-run-follow', 'Follow');
  followBtn.type = 'button';
  followBtn.dataset.view = 'follow';
  followBtn.setAttribute('aria-label', 'Follow current step');
  followBtn.setAttribute('aria-pressed', 'true');
  timelineHead.append(stepsTitle, followBtn);

  const filters = makeElement(doc, 'div', 'ai-run-filters');
  filters.setAttribute('role', 'group');
  filters.setAttribute('aria-label', 'Filter steps');
  const filterButtons = FILTERS.map(([value, label]) => {
    const button = makeElement(doc, 'button', 'ai-run-btn ai-run-filter', label);
    button.type = 'button';
    button.dataset.filter = value;
    button.setAttribute('aria-pressed', String(value === 'all'));
    return button;
  });
  filters.append(...filterButtons);
  const filterNote = makeElement(doc, 'p', 'ai-run-filter-note');
  filterNote.hidden = true;

  const gapEl = makeElement(doc, 'p', 'ai-run-gap');
  gapEl.dataset.now = 'gap';
  gapEl.setAttribute('role', 'note');
  gapEl.hidden = true;
  const stepsList = makeElement(doc, 'div', 'ai-run-steps');
  stepsList.dataset.now = 'steps';
  stepsList.setAttribute('role', 'listbox');
  stepsList.setAttribute('aria-label', 'Run steps');
  stepsList.setAttribute('aria-keyshortcuts', `${KEYBOARD_SHORTCUTS.next} ${KEYBOARD_SHORTCUTS.previous} ${KEYBOARD_SHORTCUTS.first} ${KEYBOARD_SHORTCUTS.last} ${KEYBOARD_SHORTCUTS.open}`);
  stepsList.tabIndex = 0;
  const emptyEl = makeElement(doc, 'p', 'ai-run-empty');
  emptyEl.dataset.now = 'empty';
  timeline.append(timelineHead, filters, filterNote, gapEl, stepsList, emptyEl);

  const mapSection = makeElement(doc, 'section', 'ai-run-map');
  mapSection.setAttribute('aria-label', 'Work map');
  const mapHead = makeElement(doc, 'div', 'ai-run-map-head');
  mapHead.append(
    makeElement(doc, 'h3', 'ai-run-subtitle', 'Work map'),
    makeElement(doc, 'p', 'ai-run-map-legend', 'Read: dashed in · Write: solid out · Tests: badge')
  );
  const mapEmpty = makeElement(doc, 'p', 'ai-run-map-empty', 'No files touched yet.');
  const mapFigure = makeElement(doc, 'figure', 'ai-run-map-figure');
  const mapSvg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
  mapSvg.setAttribute('class', 'ai-run-map-svg');
  mapSvg.setAttribute('role', 'img');
  mapSvg.setAttribute('aria-label', 'File map. Detailed file list follows.');
  mapSvg.setAttribute('viewBox', '0 0 440 64');
  mapFigure.append(mapSvg);
  const mapList = makeElement(doc, 'div', 'ai-run-map-list');
  const mapMore = makeElement(doc, 'p', 'ai-run-map-more');
  mapMore.hidden = true;
  const mapHidden = makeElement(doc, 'ul', 'ai-run-sr-only ai-run-map-hidden');
  mapHidden.setAttribute('aria-label', 'Files in this run');
  mapSection.append(mapHead, mapEmpty, mapFigure, mapList, mapMore, mapHidden);
  const body = makeElement(doc, 'div', 'ai-run-body');
  body.append(timeline, mapSection);

  const drawer = makeElement(doc, 'aside', 'ai-run-drawer');
  drawer.id = `${viewId}-drawer`;
  drawer.hidden = true;
  drawer.tabIndex = -1;
  drawer.setAttribute('aria-label', 'Step details');

  root.append(head, now, body, drawer);
  host.appendChild(root);

  let lastAnnouncement = null;
  let lastInfo = null;
  let lastRawSteps = [];
  let lastPrivacy = 'metadata';
  let activeFilter = 'all';
  let followActive = true;
  let showCode = false;
  let selectedIndex = -1;
  let selectedStepId = '';
  let drawerOpen = false;
  let drawerSignature = '';
  let copyFeedback = '';
  let lastActiveKey = '';
  let lastDrawerDetail = null;
  let renderedStart = 0;
  let renderedEnd = 0;

  function optionId(index) {
    return `${viewId}-step-${index}`;
  }

  function assignSelection(index) {
    selectedIndex = Number.isInteger(index) ? index : -1;
    selectedStepId = selectedIndex >= 0 && lastInfo?.steps[selectedIndex]
      ? (lastInfo.steps[selectedIndex].id || '')
      : '';
    return selectedIndex;
  }

  function matchesFilter(step, filter) {
    if (filter === 'read') return step.kind === 'read';
    if (filter === 'write') return step.kind === 'write';
    if (filter === 'test') return step.kind === 'test';
    if (filter === 'errors') return step.status === 'failed' || step.kind === 'error';
    return true;
  }

  function visibleEntries(steps) {
    const entries = [];
    steps.forEach((step, index) => {
      if (matchesFilter(step, activeFilter)) entries.push({step, index});
    });
    return entries;
  }

  function rawStepsOf(input) {
    const snapshot = input && input.snapshot && typeof input.snapshot === 'object' ? input.snapshot : input;
    return list(snapshot?.steps);
  }

  function privacyOf(input) {
    const snapshot = input && input.snapshot && typeof input.snapshot === 'object' ? input.snapshot : input;
    return snapshot?.run?.privacy === 'code' ? 'code' : 'metadata';
  }

  function activeStepIndex(info) {
    const current = info.steps.findIndex(step => step.current);
    if (current >= 0) return current;
    return info.steps.findIndex(step => step.id === info.currentStepId);
  }

  function emptyMessage(info, total) {
    if (total > 0) return '';
    if (info.steps.length > 0) return 'No steps match this filter.';
    if (info.noSteps) return 'The workflow did not report steps. Showing the answer only.';
    return info.key === 'idle' ? 'No steps yet. Its work will appear here.' : 'No steps yet.';
  }

  function buildRow(step, index, position, total) {
    const row = makeElement(doc, 'div', 'ai-run-step');
    row.id = optionId(index);
    row.setAttribute('role', 'option');
    row.setAttribute('aria-selected', String(index === selectedIndex));
    row.setAttribute('aria-posinset', String(position + 1));
    row.setAttribute('aria-setsize', String(total));
    row.dataset.stepIndex = String(index);
    row.dataset.stepId = step.id;
    row.dataset.kind = step.kind;
    row.dataset.status = step.status;
    if (step.current) row.setAttribute('aria-current', 'step');
    const stepMark = makeElement(doc, 'span', 'ai-run-step-mark', step.mark);
    stepMark.setAttribute('aria-hidden', 'true');
    const main = makeElement(doc, 'span', 'ai-run-step-main');
    const headRow = makeElement(doc, 'span', 'ai-run-step-head');
    const kindEl = makeElement(doc, 'span', 'ai-run-step-kind', step.kindLabel);
    const statusEl = makeElement(doc, 'span', 'ai-run-step-status', step.statusLabel);
    headRow.append(kindEl, statusEl);
    const titleEl = makeElement(doc, 'span', 'ai-run-step-title', step.title);
    main.append(headRow, titleEl);
    if (step.target) main.append(makeElement(doc, 'span', 'ai-run-step-target', step.target));
    row.append(stepMark, main);
    return row;
  }

  function renderTimeline(info, options = {}) {
    const scrollToIndex = Number.isInteger(options.scrollToIndex) ? options.scrollToIndex : null;
    const entries = visibleEntries(info.steps);
    const total = entries.length;
    if (!total) {
      renderedStart = 0;
      renderedEnd = 0;
      stepsList.replaceChildren();
      stepsList.removeAttribute('aria-activedescendant');
      stepsList.dataset.virtualized = 'false';
      filterNote.hidden = info.steps.length === 0;
      filterNote.textContent = info.steps.length === 0 ? '' : `0 of ${info.steps.length} steps shown`;
      emptyEl.hidden = false;
      emptyEl.textContent = emptyMessage(info, 0);
      return;
    }
    const virtual = total > TIMELINE_VIRTUALIZE_ABOVE;
    stepsList.dataset.virtualized = String(virtual);
    const keepScroll = stepsList.scrollTop;
    const scrollPos = scrollToIndex === null ? -1 : entries.findIndex(entry => entry.index === scrollToIndex);
    let desiredScroll = keepScroll;
    if (virtual && scrollPos >= 0) {
      const clientHeight = Math.max(stepsList.clientHeight || 0, TIMELINE_ROW_HEIGHT);
      const maxScroll = Math.max(0, total * TIMELINE_ROW_HEIGHT - clientHeight);
      desiredScroll = Math.max(0, Math.min(maxScroll, scrollPos * TIMELINE_ROW_HEIGHT - (clientHeight - TIMELINE_ROW_HEIGHT) / 2));
    }
    let start = 0;
    let end = total;
    if (virtual) {
      const first = Math.floor(desiredScroll / TIMELINE_ROW_HEIGHT);
      const maxStart = Math.max(0, total - TIMELINE_WINDOW);
      start = Math.max(0, Math.min(first - 2, maxStart));
      end = Math.min(total, start + TIMELINE_WINDOW);
    }
    const fragment = doc.createDocumentFragment();
    if (virtual && start > 0) {
      const spacer = makeElement(doc, 'div', 'ai-run-spacer');
      spacer.setAttribute('role', 'presentation');
      spacer.setAttribute('aria-hidden', 'true');
      spacer.style.height = `${start * TIMELINE_ROW_HEIGHT}px`;
      fragment.append(spacer);
    }
    for (let position = start; position < end; position++) {
      const entry = entries[position];
      fragment.append(buildRow(entry.step, entry.index, position, total));
    }
    if (virtual && end < total) {
      const spacer = makeElement(doc, 'div', 'ai-run-spacer');
      spacer.setAttribute('role', 'presentation');
      spacer.setAttribute('aria-hidden', 'true');
      spacer.style.height = `${(total - end) * TIMELINE_ROW_HEIGHT}px`;
      fragment.append(spacer);
    }
    stepsList.replaceChildren(fragment);
    renderedStart = start;
    renderedEnd = end;
    if (virtual) {
      const clientHeight = Math.max(stepsList.clientHeight || 0, TIMELINE_ROW_HEIGHT);
      const maxScroll = Math.max(0, total * TIMELINE_ROW_HEIGHT - clientHeight);
      stepsList.scrollTop = Math.max(0, Math.min(desiredScroll, maxScroll));
    } else if (scrollPos >= 0) {
      const row = stepsList.querySelector(`[data-step-index="${scrollToIndex}"]`);
      if (row) {
        const rowHeight = row.offsetHeight || 72;
        const clientHeight = Math.max(stepsList.clientHeight || 0, rowHeight);
        stepsList.scrollTop = Math.max(0, row.offsetTop - (clientHeight - rowHeight) / 2);
      }
    } else {
      stepsList.scrollTop = keepScroll;
    }
    let activeDescendant = '';
    if (selectedIndex >= 0) {
      for (let position = start; position < end; position++) {
        if (entries[position].index === selectedIndex) {
          activeDescendant = optionId(selectedIndex);
          break;
        }
      }
    }
    if (activeDescendant) stepsList.setAttribute('aria-activedescendant', activeDescendant);
    else stepsList.removeAttribute('aria-activedescendant');
    filterNote.hidden = info.steps.length === 0;
    filterNote.textContent = activeFilter === 'all'
      ? `${info.steps.length} ${info.steps.length === 1 ? 'step' : 'steps'}`
      : `${total} of ${info.steps.length} steps shown`;
    emptyEl.hidden = true;
    emptyEl.textContent = '';
  }

  function renderWorkMap(map) {
    mapEmpty.hidden = !map.empty;
    mapFigure.hidden = map.empty;
    mapMore.hidden = map.moreCount === 0;
    mapMore.textContent = map.moreCount
      ? `Showing ${map.nodes.length} of ${map.files.length} files in the map; the list includes all files.`
      : '';
    mapSvg.setAttribute('viewBox', `0 0 ${map.width} ${map.height}`);
    mapSvg.replaceChildren();
    mapList.replaceChildren();
    mapHidden.replaceChildren();
    if (map.empty) {
      mapList.hidden = true;
      mapHidden.hidden = true;
      return;
    }
    mapList.hidden = false;
    mapHidden.hidden = false;
    const defs = makeSvg(doc, 'defs');
    for (const kind of ['read', 'write']) {
      const marker = makeSvg(doc, 'marker', {
        id: `${viewId}-map-arrow-${kind}`,
        markerWidth: 8,
        markerHeight: 8,
        refX: 7,
        refY: 4,
        orient: 'auto',
        markerUnits: 'userSpaceOnUse'
      });
      marker.append(makeSvg(doc, 'path', {d: 'M0,0 L8,4 L0,8 z', class: `ai-run-map-arrow ai-run-map-arrow--${kind}`}));
      defs.append(marker);
    }
    mapSvg.append(defs);
    for (const edge of map.edges) {
      mapSvg.append(makeSvg(doc, 'line', {
        x1: edge.x1,
        y1: edge.y1,
        x2: edge.x2,
        y2: edge.y2,
        class: `ai-run-map-edge ai-run-map-edge--${edge.kind}`,
        'stroke-dasharray': edge.kind === 'read' ? '6 4' : 'none',
        'marker-end': `url(#${viewId}-map-arrow-${edge.kind})`,
        'data-edge-kind': edge.kind,
        'data-path': edge.path
      }));
    }
    const hubGroup = makeSvg(doc, 'g', {class: 'ai-run-map-hub'});
    hubGroup.append(makeSvg(doc, 'rect', {
      x: map.hub.x, y: map.hub.y, width: map.hub.width, height: map.hub.height, rx: 19
    }));
    hubGroup.append(makeSvg(doc, 'text', {
      x: map.hub.centerX, y: map.hub.y + 24, 'text-anchor': 'middle', class: 'ai-run-map-hub-label'
    }, map.hub.label));
    mapSvg.append(hubGroup);
    for (const node of map.nodes) {
      const group = makeSvg(doc, 'g', {
        class: 'ai-run-map-node',
        'data-path': node.path,
        'data-current': node.current ? 'true' : 'false'
      });
      if (node.current) {
        group.append(makeSvg(doc, 'rect', {
          class: 'ai-run-map-current-ring',
          x: node.x - 4, y: node.y - 4, width: node.width + 8, height: node.height + 8, rx: 13
        }));
      }
      group.append(makeSvg(doc, 'rect', {
        class: 'ai-run-map-node-box', x: node.x, y: node.y, width: node.width, height: node.height, rx: 9
      }));
      group.append(makeSvg(doc, 'text', {
        class: 'ai-run-map-node-path', x: node.x + 10, y: node.y + 18
      }, node.label));
      group.append(makeSvg(doc, 'text', {
        class: 'ai-run-map-node-counts', x: node.x + 10, y: node.y + 34
      }, node.countsLabel));
      if (node.hasTest) {
        const badge = makeSvg(doc, 'g', {
          class: `ai-run-map-badge${node.testLabel.startsWith('✗') ? ' ai-run-map-badge--failed' : ''}`
        });
        badge.append(makeSvg(doc, 'rect', {
          x: node.x + 10, y: node.y + 42, width: node.testBadgeWidth, height: 19, rx: 5
        }));
        badge.append(makeSvg(doc, 'text', {
          x: node.x + 17, y: node.y + 55
        }, node.testLabel));
        group.append(badge);
      } else if (node.sensitive) {
        group.append(makeSvg(doc, 'text', {
          class: 'ai-run-map-sensitive', x: node.x + 10, y: node.y + 55
        }, 'Sensitive path'));
      }
      if (node.current) {
        group.append(makeSvg(doc, 'text', {
          class: 'ai-run-map-current-label', x: node.x + 10, y: node.y + 80
        }, 'Current file'));
      }
      mapSvg.append(group);
    }
    for (const [key, label] of [['read', 'Read'], ['written', 'Written'], ['tested', 'Tested']]) {
      const paths = map.groups[key];
      if (!paths.length) continue;
      const group = makeElement(doc, 'div', 'ai-run-map-group');
      group.dataset.group = key;
      group.append(makeElement(doc, 'h4', 'ai-run-map-group-title', `${label} (${paths.length})`));
      const ul = makeElement(doc, 'ul', 'ai-run-map-group-list');
      for (const path of paths) {
        const file = map.files.find(item => item.path === path);
        if (!file) continue;
        const li = makeElement(doc, 'li', 'ai-run-map-group-item');
        li.append(makeElement(doc, 'span', 'ai-run-map-group-path', file.label));
        let detail = '';
        if (key === 'read') detail = `${file.reads} ${file.reads === 1 ? 'read' : 'reads'}`;
        else if (key === 'written') detail = `${file.writes} ${file.writes === 1 ? 'write' : 'writes'}${file.added || file.removed ? ` · +${file.added} -${file.removed}` : ''}`;
        else detail = file.testSummary;
        li.append(makeElement(doc, 'span', 'ai-run-map-group-detail', detail));
        if (file.current) li.append(makeElement(doc, 'span', 'ai-run-map-group-current', 'Current file'));
        if (key === 'tested') {
          li.append(makeElement(doc, 'span',
            `ai-run-map-badge-text${file.testLabel.startsWith('✗') ? ' ai-run-map-badge-text--failed' : ''}`,
            file.testLabel));
        }
        ul.append(li);
      }
      group.append(ul);
      mapList.append(group);
    }
    for (const item of map.hiddenList) {
      mapHidden.append(makeElement(doc, 'li', '', item));
    }
  }

  function legacyCopy(text) {
    const priorFocus = doc.activeElement;
    const area = doc.createElement('textarea');
    try {
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.top = '-1000px';
      area.style.opacity = '0';
      (doc.body || doc.documentElement).appendChild(area);
      area.select();
      return typeof doc.execCommand === 'function' ? doc.execCommand('copy') === true : false;
    } catch {
      return false;
    } finally {
      if (area.parentNode) area.parentNode.removeChild(area);
      if (priorFocus && priorFocus.isConnected && typeof priorFocus.focus === 'function') {
        priorFocus.focus();
      }
    }
  }

  function copyPath() {
    const text = lastDrawerDetail?.path || '';
    const statusEl = drawer.querySelector('[data-view="copy-status"]');
    const copyBtn = drawer.querySelector('[data-view="copy-path"]');
    const finish = ok => {
      copyFeedback = ok ? 'Path copied.' : 'Copy failed. Select the path to copy.';
      if (statusEl) {
        statusEl.hidden = false;
        statusEl.textContent = copyFeedback;
      }
      if (copyBtn) copyBtn.textContent = ok ? 'Path copied' : 'Copy failed';
    };
    if (!text) {
      finish(false);
      return;
    }
    const nav = doc.defaultView?.navigator || (typeof navigator !== 'undefined' ? navigator : null);
    let handled = false;
    try {
      if (nav?.clipboard && typeof nav.clipboard.writeText === 'function') {
        handled = true;
        nav.clipboard.writeText(text).then(() => finish(true)).catch(() => finish(legacyCopy(text)));
      }
    } catch {
      handled = false;
    }
    if (!handled) finish(legacyCopy(text));
  }

  function renderDrawer(focusDrawer = false) {
    if (!drawerOpen || selectedIndex < 0 || !lastInfo) return;
    const stepSource = lastRawSteps[selectedIndex] || lastInfo.steps[selectedIndex];
    const detail = describeStepDetail(stepSource, {
      currentId: lastInfo.currentStepId,
      privacy: lastPrivacy,
      showCode
    });
    lastDrawerDetail = detail;
    const signature = [
      selectedIndex, detail.current ? '1' : '0', detail.kind, detail.status, detail.title, detail.target,
      detail.path, detail.action, detail.added, detail.removed, detail.bytes, detail.lines, detail.why,
      detail.command ? JSON.stringify(detail.command) : '',
      detail.test ? JSON.stringify(detail.test) : '',
      detail.approval ? JSON.stringify(detail.approval) : '',
      detail.error, detail.hasDiff, detail.diffAllowed, detail.diffRedacted, detail.diffText,
      detail.diffTruncated, showCode, lastPrivacy
    ].join('\u0001');
    if (signature === drawerSignature && !focusDrawer) return;
    drawerSignature = signature;
    const focused = doc.activeElement;
    const focusKey = focused && drawer.contains(focused)
      ? (focused.classList?.contains('ai-run-drawer-title') ? 'heading'
        : (focused.dataset?.view || (focused.classList?.contains('ai-run-diff') ? 'diff' : '')))
      : '';
    const diffScrollTop = focusKey === 'diff' ? focused.scrollTop : 0;
    const diffScrollLeft = focusKey === 'diff' ? focused.scrollLeft : 0;
    const piece = doc.createDocumentFragment();
    const headingId = `${viewId}-drawer-title`;
    const headingRow = makeElement(doc, 'div', 'ai-run-drawer-head');
    const heading = makeElement(doc, 'h3', 'ai-run-drawer-title', `${detail.kindLabel}: ${detail.title}`);
    heading.id = headingId;
    heading.tabIndex = -1;
    const closeBtn = makeElement(doc, 'button', 'ai-run-btn ai-run-drawer-close', 'Close details');
    closeBtn.type = 'button';
    closeBtn.dataset.view = 'close-drawer';
    closeBtn.setAttribute('aria-keyshortcuts', KEYBOARD_SHORTCUTS.close);
    headingRow.append(heading, closeBtn);
    drawer.setAttribute('aria-labelledby', headingId);
    drawer.removeAttribute('aria-label');
    piece.append(headingRow);
    const meta = makeElement(doc, 'p', 'ai-run-drawer-meta',
      `${detail.kindLabel} · ${detail.statusLabel}${detail.current ? ' · Current step' : ''}`);
    piece.append(meta);
    if (detail.why) {
      const why = makeElement(doc, 'p', 'ai-run-drawer-why');
      why.append(makeElement(doc, 'strong', '', 'Why this step? '), doc.createTextNode(detail.why));
      piece.append(why);
    }
    const facts = makeElement(doc, 'dl', 'ai-run-drawer-facts');
    const addFact = (label, value) => {
      if (value === null || value === undefined || value === '') return;
      const wrap = makeElement(doc, 'div', 'ai-run-drawer-fact');
      wrap.append(makeElement(doc, 'dt', '', label), makeElement(doc, 'dd', '', String(value)));
      facts.append(wrap);
    };
    addFact('Path', detail.path || '—');
    addFact('Action', detail.actionLabel);
    if (detail.added !== null || detail.removed !== null) {
      addFact('Lines', `${detail.added ?? 0} added, ${detail.removed ?? 0} removed`);
    }
    if (detail.bytes !== null) addFact('Size', `${detail.bytes} bytes`);
    if (detail.lines !== null) addFact('File lines', String(detail.lines));
    if (detail.language) addFact('Language', detail.language);
    if (detail.revision) addFact('Revision', detail.revision);
    if (detail.sensitive) addFact('Sensitive path', 'Yes');
    if (detail.unknownKind) addFact('Raw kind', detail.rawKind);
    if (detail.command) {
      addFact('Command', detail.command.text);
      if (detail.command.cwd) addFact('Working folder', detail.command.cwd);
      addFact('Exit code', detail.command.exitCode === null ? 'Not reported' : String(detail.command.exitCode));
      if (detail.command.durationMs !== null) addFact('Duration', `${detail.command.durationMs} ms`);
    }
    if (detail.test) {
      addFact('Test suite', detail.test.suite || '—');
      addFact('Tests', `${detail.test.passed ?? 0} passed, ${detail.test.failed ?? 0} failed, ${detail.test.skipped ?? 0} skipped`);
      if (detail.test.durationMs !== null) addFact('Duration', `${detail.test.durationMs} ms`);
      if (detail.test.status) addFact('Result', detail.test.status === 'fail' ? 'Failed' : 'Passed');
    }
    if (detail.approval) {
      addFact('Question', detail.approval.question);
      if (detail.approval.choice) addFact('Choice', detail.approval.choice);
      if (detail.approval.options.length) addFact('Options', detail.approval.options.join(' / '));
    }
    if (detail.error) addFact('Error', detail.error);
    piece.append(facts);
    if (detail.path) {
      const actions = makeElement(doc, 'div', 'ai-run-drawer-actions');
      const copyLabel = copyFeedback
        ? (copyFeedback.startsWith('Path copied') ? 'Path copied' : 'Copy failed')
        : 'Copy path';
      const copyBtn = makeElement(doc, 'button', 'ai-run-btn ai-run-copy', copyLabel);
      copyBtn.type = 'button';
      copyBtn.dataset.view = 'copy-path';
      const copyStatus = makeElement(doc, 'span', 'ai-run-copy-status', copyFeedback);
      copyStatus.id = `${viewId}-copy-status`;
      copyStatus.dataset.view = 'copy-status';
      copyStatus.hidden = !copyFeedback;
      copyBtn.setAttribute('aria-describedby', copyStatus.id);
      actions.append(copyBtn, copyStatus);
      piece.append(actions);
    }
    if (detail.hasDiff) {
      const diffWrap = makeElement(doc, 'div', 'ai-run-drawer-diff');
      if (!detail.diffAllowed) {
        diffWrap.append(makeElement(doc, 'p', 'ai-run-drawer-note',
          lastPrivacy === 'code' ? 'Diff hidden by privacy settings.' : 'Diff hidden: this run shares metadata only.'));
      } else {
        const diffHead = makeElement(doc, 'div', 'ai-run-drawer-diff-head');
        const toggle = makeElement(doc, 'button', 'ai-run-btn ai-run-code-toggle', showCode ? 'Hide code' : 'Show code');
        toggle.type = 'button';
        toggle.dataset.view = 'toggle-code';
        toggle.setAttribute('aria-pressed', String(showCode));
        diffHead.append(toggle);
        diffWrap.append(diffHead);
        if (!showCode) {
          diffWrap.append(makeElement(doc, 'p', 'ai-run-drawer-note', 'Code display is off. Turn on Show code to view the diff.'));
        } else if (detail.diffText) {
          const pre = makeElement(doc, 'pre', 'ai-run-diff');
          pre.tabIndex = 0;
          pre.dataset.view = 'diff';
          pre.setAttribute('aria-label', `Diff for ${detail.path || 'step'}`);
          pre.append(makeElement(doc, 'code', '', detail.diffText));
          diffWrap.append(pre);
          if (detail.diffTruncated) {
            diffWrap.append(makeElement(doc, 'p', 'ai-run-drawer-note', 'Diff shortened to 120 lines or 8000 characters.'));
          }
        }
      }
      piece.append(diffWrap);
    }
    drawer.replaceChildren(piece);
    if (focusDrawer) {
      const target = drawer.querySelector('.ai-run-drawer-title');
      if (target && typeof target.focus === 'function') target.focus();
    } else if (focusKey) {
      const target = focusKey === 'heading'
        ? drawer.querySelector('.ai-run-drawer-title')
        : drawer.querySelector(focusKey === 'diff' ? '.ai-run-diff' : `[data-view="${focusKey}"]`);
      if (target && typeof target.focus === 'function') target.focus();
      if (focusKey === 'diff' && target) {
        target.scrollTop = diffScrollTop;
        target.scrollLeft = diffScrollLeft;
      }
    }
  }

  function openDrawer() {
    if (!lastInfo || selectedIndex < 0) return;
    drawerOpen = true;
    drawer.hidden = false;
    drawerSignature = '';
    copyFeedback = '';
    renderDrawer(true);
  }

  function closeDrawer({restoreFocus = true} = {}) {
    if (!drawerOpen) return;
    drawerOpen = false;
    drawer.hidden = true;
    drawer.replaceChildren();
    drawerSignature = '';
    copyFeedback = '';
    lastDrawerDetail = null;
    if (restoreFocus && stepsList.isConnected !== false && typeof stepsList.focus === 'function') {
      try {
        stepsList.focus();
      } catch {
        // Ignore focus errors in detached or mock documents.
      }
    }
  }

  function selectStep(index, {open = false, scroll = true} = {}) {
    if (!lastInfo) return;
    if (!visibleEntries(lastInfo.steps).some(entry => entry.index === index)) return;
    assignSelection(index);
    copyFeedback = '';
    renderTimeline(lastInfo, {scrollToIndex: scroll ? index : null});
    if (open) openDrawer();
    else if (drawerOpen) renderDrawer();
  }

  function moveSelection(direction) {
    if (!lastInfo) return;
    const entries = visibleEntries(lastInfo.steps);
    if (!entries.length) return;
    let position = entries.findIndex(entry => entry.index === selectedIndex);
    if (direction === 'first') position = 0;
    else if (direction === 'last') position = entries.length - 1;
    else {
      if (position < 0) position = direction > 0 ? 0 : entries.length - 1;
      else position = Math.max(0, Math.min(entries.length - 1, position + direction));
    }
    assignSelection(entries[position].index);
    copyFeedback = '';
    renderTimeline(lastInfo, {scrollToIndex: selectedIndex});
    if (drawerOpen) renderDrawer();
  }

  function scrollActiveIntoView(info) {
    if (!followActive) return;
    const index = activeStepIndex(info);
    if (index < 0) return;
    if (!visibleEntries(info.steps).some(entry => entry.index === index)) return;
    renderTimeline(info, {scrollToIndex: index});
  }

  function setFilter(filter) {
    if (!FILTERS.some(([value]) => value === filter) || activeFilter === filter) return;
    activeFilter = filter;
    for (const button of filterButtons) {
      button.setAttribute('aria-pressed', String(button.dataset.filter === activeFilter));
    }
    if (!lastInfo) return;
    const entries = visibleEntries(lastInfo.steps);
    if (selectedIndex >= 0 && !entries.some(entry => entry.index === selectedIndex)) {
      assignSelection(entries.length ? entries[0].index : -1);
      if (drawerOpen) closeDrawer({restoreFocus: false});
    }
    stepsList.scrollTop = 0;
    renderTimeline(lastInfo);
    if (drawerOpen) renderDrawer();
    if (followActive) scrollActiveIntoView(lastInfo);
    const message = activeFilter === 'all'
      ? `Showing all ${lastInfo.steps.length} steps.`
      : `Showing ${entries.length} of ${lastInfo.steps.length} steps.`;
    lastAnnouncement = message;
    announcer.textContent = message;
  }

  function update(input) {
    const info = describeRunState(input);
    lastInfo = info;
    lastRawSteps = rawStepsOf(input);
    lastPrivacy = privacyOf(input);
    root.dataset.state = info.key;
    root.dataset.motion = info.motion;
    root.setAttribute('aria-label', `AI work: ${info.title}`);
    now.dataset.state = info.key;
    now.dataset.word = info.key;

    const headingTitle = head.querySelector('.ai-run-title');
    if (headingTitle) headingTitle.textContent = info.title;
    if (info.label) {
      script.hidden = false;
      script.textContent = info.label;
    } else {
      script.hidden = true;
      script.textContent = '';
    }

    mark.textContent = info.mark;
    word.textContent = info.word;
    progress.textContent = info.progress;
    stepTitle.textContent = info.stepTitle;
    summaryEl.textContent = info.summary;
    fileEl.textContent = info.file || '—';
    elapsedEl.textContent = info.elapsed;

    playbackWrap.hidden = !info.playback;
    playBtn.textContent = info.playing ? 'Pause' : 'Play';
    playBtn.disabled = !info.playback;
    backBtn.disabled = !info.canBack;
    forwardBtn.disabled = !info.canForward;
    restartBtn.disabled = !info.playback;
    for (const button of speedButtons) {
      const speed = Number(button.dataset.speed);
      button.setAttribute('aria-pressed', String(info.playback && speed === info.speed));
      button.disabled = !info.playback;
    }

    reviewBtn.hidden = !resultActions || !info.showReview;
    retryBtn.hidden = !resultActions || !info.showRetry;
    gapEl.hidden = !info.gapLabel;
    gapEl.textContent = info.gapLabel;

    for (const button of filterButtons) {
      button.setAttribute('aria-pressed', String(button.dataset.filter === activeFilter));
      button.disabled = info.steps.length === 0;
    }
    followBtn.disabled = info.steps.length === 0;
    followBtn.setAttribute('aria-pressed', String(followActive));

    if (selectedStepId) {
      const byId = info.steps.findIndex(step => step.id === selectedStepId);
      if (byId >= 0) selectedIndex = byId;
    }
    const entries = visibleEntries(info.steps);
    if (selectedIndex >= 0 && !entries.some(entry => entry.index === selectedIndex)) {
      const hadFocus = Boolean(doc.activeElement && drawer.contains(doc.activeElement));
      assignSelection(-1);
      if (drawerOpen) closeDrawer({restoreFocus: hadFocus});
    }

    const activeIndex = activeStepIndex(info);
    const activeStep = activeIndex >= 0 ? info.steps[activeIndex] : null;
    const activeKey = activeStep ? `${activeIndex}:${activeStep.id}:${activeStep.status}:${activeStep.current ? '1' : '0'}` : '';
    const activeChanged = activeKey !== lastActiveKey;
    lastActiveKey = activeKey;
    if (activeChanged && followActive && activeIndex >= 0) renderTimeline(info, {scrollToIndex: activeIndex});
    else renderTimeline(info);
    renderWorkMap(describeWorkMap(input));
    if (drawerOpen) renderDrawer();

    if (info.announcement !== lastAnnouncement) {
      lastAnnouncement = info.announcement;
      announcer.textContent = info.announcement;
    }
    return info;
  }

  function handleClick(event) {
    const target = event.target && typeof event.target.closest === 'function' ? event.target : null;
    if (!target) return;
    const actionTarget = target.closest('[data-action]');
    if (actionTarget && root.contains(actionTarget) && !actionTarget.disabled) {
      const action = actionTarget.dataset.action;
      if (action) {
        const detail = {action};
        if (action === 'speed') detail.speed = Number(actionTarget.dataset.speed);
        if (onAction) onAction(action, detail);
      }
      return;
    }
    const viewTarget = target.closest('[data-view]');
    if (viewTarget && root.contains(viewTarget) && !viewTarget.disabled) {
      const viewAction = viewTarget.dataset.view;
      if (viewAction === 'close-drawer') {
        closeDrawer();
        return;
      }
      if (viewAction === 'toggle-code') {
        if (!drawerOpen) return;
        showCode = !showCode;
        copyFeedback = '';
        renderDrawer();
        return;
      }
      if (viewAction === 'copy-path') {
        copyPath();
        return;
      }
      if (viewAction === 'follow') {
        followActive = !followActive;
        followBtn.setAttribute('aria-pressed', String(followActive));
        if (followActive && lastInfo) scrollActiveIntoView(lastInfo);
        return;
      }
    }
    const filterTarget = target.closest('[data-filter]');
    if (filterTarget && filters.contains(filterTarget) && !filterTarget.disabled) {
      setFilter(filterTarget.dataset.filter);
      return;
    }
    const rowTarget = target.closest('.ai-run-step');
    if (rowTarget && stepsList.contains(rowTarget)) {
      const index = Number(rowTarget.dataset.stepIndex);
      if (Number.isInteger(index)) selectStep(index, {open: true, scroll: false});
    }
  }

  function handleTimelineKeydown(event) {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    const key = event.key;
    if (key === 'ArrowDown' || key === 'ArrowRight') {
      event.preventDefault();
      event.stopPropagation();
      moveSelection(1);
    } else if (key === 'ArrowUp' || key === 'ArrowLeft') {
      event.preventDefault();
      event.stopPropagation();
      moveSelection(-1);
    } else if (key === 'Home') {
      event.preventDefault();
      event.stopPropagation();
      moveSelection('first');
    } else if (key === 'End') {
      event.preventDefault();
      event.stopPropagation();
      moveSelection('last');
    } else if (key === 'Enter') {
      event.preventDefault();
      event.stopPropagation();
      if (!lastInfo) return;
      if (selectedIndex < 0) {
        const entries = visibleEntries(lastInfo.steps);
        const active = activeStepIndex(lastInfo);
        const preferred = entries.find(entry => entry.index === active) || entries[0];
        if (!preferred) return;
        assignSelection(preferred.index);
      }
      renderTimeline(lastInfo);
      openDrawer();
    }
  }

  function handleRootKeydown(event) {
    if (event.key === 'Escape' && drawerOpen) {
      event.preventDefault();
      event.stopPropagation();
      closeDrawer();
    }
  }

  function handleDocumentKeydown(event) {
    if (event.defaultPrevented || event.key !== 'Escape' || !drawerOpen) return;
    event.preventDefault();
    closeDrawer();
  }

  function handleListFocus() {
    if (!lastInfo || drawerOpen) return;
    const entries = visibleEntries(lastInfo.steps);
    if (!entries.length) return;
    if (selectedIndex < 0 || !entries.some(entry => entry.index === selectedIndex)) {
      const active = activeStepIndex(lastInfo);
      const preferred = entries.find(entry => entry.index === active) || entries[0];
      assignSelection(preferred.index);
      copyFeedback = '';
      renderTimeline(lastInfo, {scrollToIndex: selectedIndex});
    }
  }

  function handleScroll() {
    if (!lastInfo) return;
    const entries = visibleEntries(lastInfo.steps);
    const total = entries.length;
    if (total <= TIMELINE_VIRTUALIZE_ABOVE) return;
    const first = Math.floor(stepsList.scrollTop / TIMELINE_ROW_HEIGHT);
    const maxStart = Math.max(0, total - TIMELINE_WINDOW);
    const start = Math.max(0, Math.min(first - 2, maxStart));
    const end = Math.min(total, start + TIMELINE_WINDOW);
    if (start !== renderedStart || end !== renderedEnd) renderTimeline(lastInfo);
  }

  root.addEventListener('click', handleClick);
  root.addEventListener('keydown', handleRootKeydown);
  doc.addEventListener('keydown', handleDocumentKeydown);
  stepsList.addEventListener('keydown', handleTimelineKeydown);
  stepsList.addEventListener('focus', handleListFocus);
  stepsList.addEventListener('scroll', handleScroll, {passive: true});

  function destroy() {
    root.removeEventListener('click', handleClick);
    root.removeEventListener('keydown', handleRootKeydown);
    doc.removeEventListener('keydown', handleDocumentKeydown);
    stepsList.removeEventListener('keydown', handleTimelineKeydown);
    stepsList.removeEventListener('focus', handleListFocus);
    stepsList.removeEventListener('scroll', handleScroll);
    if (root.parentNode) root.parentNode.removeChild(root);
  }

  update(options.state || {});

  return {
    element: root,
    update,
    destroy,
    describe() {
      return lastInfo;
    }
  };
}
