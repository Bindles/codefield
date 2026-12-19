// Learning Board model.
//
// The Script Board treats a scene as a list of typed behaviours with exposed
// values. The Learning Board applies the same formula to study: a ritual is a
// list of typed moves, each with a duration, an effort and a personal focus.
// The generated script is derived from the current lesson or path, so the
// board can follow the learner across Learn, tutorials and skill paths without
// duplicating content.
//
// No DOM or storage dependency lives here; the UI and persistence wrap this.

export const STUDY_BOARD_VERSION = 1;
export const STORAGE_KEY = 'codefield.studyboard.v1';
export const MAX_STUDY_STEPS = 8;

const SURFACES = new Set(['lesson', 'tutorial', 'path']);
const EFFORTS = new Set(['light', 'steady', 'deep']);

const effortOptions = [
  {value: 'light', label: 'Light', blurb: 'Keep it gentle'},
  {value: 'steady', label: 'Steady', blurb: 'Normal working pace'},
  {value: 'deep', label: 'Deep', blurb: 'Sit with the hard part'}
];

function movePrompt(context, effort, copy) {
  const chosen = copy[effort] || copy.steady;
  return typeof chosen === 'function' ? chosen(context) : chosen;
}

function titleOf(context) {
  return String(context?.title || 'this idea').trim();
}

function ideaLabel(context) {
  if (context?.surface === 'path') return 'path';
  if (context?.surface === 'tutorial') return 'tutorial';
  return 'lesson';
}

function phrase(value) {
  return String(value || '').replace(/\s+/g, ' ').trim().replace(/[.!?]+$/, '');
}

export const STUDY_MOVES = Object.freeze([
  {
    id: 'orient',
    name: 'Orient',
    glyph: '◇',
    accent: '#8bffda',
    group: 'Frame',
    blurb: 'Name the destination before you move.',
    defaultMinutes: 2,
    prompts: {
      light: context => context.surface === 'path'
        ? `Name where “${titleOf(context)}” is going. Pick one stage you want to finish.`
        : `Skim “${titleOf(context)}” and name the one idea you want to keep.`,
      steady: context => context.surface === 'path'
        ? `Read the path goal${context.objective ? `: ${phrase(context.objective)}` : ''}. Name the first stage and the problem that would prove it.`
        : `Read the objective${context.objective ? `: ${phrase(context.objective)}` : ''}. Say the input, the output, and what you already know.`,
      deep: context => context.surface === 'path'
        ? `Read the whole path once. Write the smallest sequence of stages that would make “${titleOf(context)}” feel earned.`
        : `Read the whole ${ideaLabel(context)} once. Write the question you expect the checkpoint to answer.`
    }
  },
  {
    id: 'trace',
    name: 'Trace',
    glyph: '≋',
    accent: '#8ec8ff',
    group: 'Worked example',
    blurb: 'Follow the state by hand, not by vibe.',
    defaultMinutes: 5,
    prompts: {
      light: context => `Run the first example and follow one value from start to finish.`,
      steady: context => context.surface === 'path'
        ? `Take one problem from “${context.stage || titleOf(context)}” and trace its smallest example before opening the editor.`
        : `Trace the first worked example by hand before you run it. Note every state change.`,
      deep: context => `Trace two examples by hand. Mark the exact line where the state changes, then predict the next step before checking.`
    }
  },
  {
    id: 'predict',
    name: 'Predict',
    glyph: '◎',
    accent: '#ffd28a',
    group: 'Retrieval',
    blurb: 'Commit to an answer before the reveal.',
    defaultMinutes: 4,
    prompts: {
      light: context => `Predict the next output before pressing Run.`,
      steady: context => `Commit to an output and a reason, then run the example and compare.`,
      deep: context => `Write predictions for two edge cases before running either one. Include the exact output you expect.`
    }
  },
  {
    id: 'build',
    name: 'Build',
    glyph: '⌘',
    accent: '#b7a7ff',
    group: 'Make',
    blurb: 'Turn the idea into something runnable.',
    defaultMinutes: 10,
    prompts: {
      light: context => context.surface === 'path'
        ? `Open one problem from “${context.stage || titleOf(context)}” and write the smallest attempt that runs.`
        : `Open the checkpoint and write the smallest version that runs.`,
      steady: context => context.surface === 'path'
        ? `Solve one problem from “${context.stage || titleOf(context)}” without hints. Then compare your approach with the path lesson.`
        : `Build the checkpoint without the solution. Change one line at a time and keep the run button close.`,
      deep: context => context.surface === 'path'
        ? `Build a solution from an empty editor${context.language ? ` in ${context.language}` : ''}. Explain each decision before you run it.`
        : `Build the checkpoint from an empty editor${context.language ? ` in ${context.language}` : ''}, then explain each choice.`
    }
  },
  {
    id: 'stress',
    name: 'Stress',
    glyph: '⚡',
    accent: '#ffb38a',
    group: 'Boundary',
    blurb: 'Find the edge that makes the idea honest.',
    defaultMinutes: 6,
    prompts: {
      light: context => `Name one boundary input and what should happen there.`,
      steady: context => `Test an empty, single-item, repeated, or extreme input. Write the expected result before you run it.`,
      deep: context => `Break your own solution on purpose. Fix one boundary case, then re-run every example you have.`
    }
  },
  {
    id: 'teach',
    name: 'Teach',
    glyph: '✦',
    accent: '#d6b7ff',
    group: 'Retain',
    blurb: 'If you can explain it, you can keep it.',
    defaultMinutes: 5,
    prompts: {
      light: context => `Close the notes and explain “${titleOf(context)}” out loud in two sentences.`,
      steady: context => context.surface === 'path'
        ? `Explain the invariant behind “${titleOf(context)}” in two sentences, then name the next problem you would try.`
        : `Teach “${titleOf(context)}” back without looking: the idea, one example, and one way it can fail.`,
      deep: context => `Explain “${titleOf(context)}” as if reviewing a peer's solution. Name the invariant, the cost, and the boundary you would test.`
    }
  }
]);

const moveById = new Map(STUDY_MOVES.map(move => [move.id, move]));

export function studyMoveById(id) {
  return moveById.get(String(id || '')) || null;
}

export function effortOptionsFor() {
  return effortOptions.map(option => ({...option}));
}

export function effortLabel(value) {
  return effortOptions.find(option => option.value === value)?.label || 'Steady';
}

function clampMinutes(value, fallback) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(30, Math.max(1, Math.round(parsed)));
}

function cleanFocus(value) {
  return String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, 140);
}

function cleanText(value, fallback = '', limit = 180) {
  const text = String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, limit);
  return text || fallback;
}

function validId(value) {
  return typeof value === 'string' && /^[a-zA-Z0-9_-]{1,80}$/.test(value);
}

let freshSequence = 0;

function freshId(moveId) {
  freshSequence += 1;
  return `${moveId}-${Date.now().toString(36)}-${freshSequence.toString(36)}`;
}

function normalizeStep(raw, index, usedIds) {
  const moveId = String(raw?.moveId || raw?.move || '');
  const move = studyMoveById(moveId);
  if (!move) return null;
  let id = validId(raw?.id) ? raw.id : `step-${index + 1}-${move.id}`;
  if (usedIds.has(id)) {
    let suffix = 1;
    while (usedIds.has(id + '-' + suffix)) suffix += 1;
    id += '-' + suffix;
  }
  usedIds.add(id);
  return {
    id,
    moveId: move.id,
    minutes: clampMinutes(raw?.minutes, move.defaultMinutes),
    effort: EFFORTS.has(raw?.effort) ? raw.effort : 'steady',
    focus: cleanFocus(raw?.focus),
    done: Boolean(raw?.done)
  };
}

/** Normalise a stored board without adding a default ritual over an empty one. */
export function normalizeStudyBoard(value, options = {}) {
  const source = value && typeof value === 'object' ? value : {};
  const sourceSteps = Array.isArray(source.steps) ? source.steps : [];
  const usedIds = new Set();
  const steps = sourceSteps
    .slice(0, MAX_STUDY_STEPS)
    .map((step, index) => normalizeStep(step, index, usedIds))
    .filter(Boolean);
  const surface = SURFACES.has(source.surface)
    ? source.surface
    : SURFACES.has(options.surface) ? options.surface : 'lesson';
  const selectedId = steps.some(step => step.id === source.selectedId)
    ? source.selectedId
    : steps[0]?.id || null;
  return {
    version: STUDY_BOARD_VERSION,
    key: cleanText(source.key || options.key, '', 160),
    surface,
    title: cleanText(source.title || options.title, 'Study ritual', 180),
    steps,
    selectedId,
    updatedAt: cleanText(source.updatedAt, '', 40)
  };
}

export function createStudyStep(moveId, overrides = {}) {
  const move = studyMoveById(moveId);
  if (!move) return null;
  return {
    id: validId(overrides.id) ? overrides.id : freshId(move.id),
    moveId: move.id,
    minutes: clampMinutes(overrides.minutes, move.defaultMinutes),
    effort: EFFORTS.has(overrides.effort) ? overrides.effort : 'steady',
    focus: cleanFocus(overrides.focus),
    done: Boolean(overrides.done)
  };
}

const DEFAULT_MOVES = {
  lesson: ['orient', 'trace', 'predict', 'build', 'teach'],
  tutorial: ['orient', 'trace', 'predict', 'build', 'teach'],
  path: ['orient', 'trace', 'build', 'stress', 'teach']
};

export function defaultMoveIds(surface = 'lesson') {
  return [...(DEFAULT_MOVES[SURFACES.has(surface) ? surface : 'lesson'] || DEFAULT_MOVES.lesson)];
}

export function createStudyBoard({key = '', surface = 'lesson', title = '', moves} = {}) {
  const safeSurface = SURFACES.has(surface) ? surface : 'lesson';
  const sources = Array.isArray(moves) && moves.length ? moves : defaultMoveIds(safeSurface);
  const steps = sources
    .slice(0, MAX_STUDY_STEPS)
    .map(item => typeof item === 'string' ? createStudyStep(item) : createStudyStep(item?.moveId, item))
    .filter(Boolean);
  return normalizeStudyBoard({
    version: STUDY_BOARD_VERSION,
    key,
    surface: safeSurface,
    title: cleanText(title, 'Study ritual'),
    steps,
    selectedId: steps[0]?.id || null
  }, {surface: safeSurface, key, title});
}

export function addStudyStep(board, moveId, at) {
  if (!board || board.steps.length >= MAX_STUDY_STEPS) return null;
  const step = createStudyStep(moveId);
  if (!step) return null;
  const index = Number.isInteger(at) ? Math.max(0, Math.min(board.steps.length, at)) : board.steps.length;
  board.steps.splice(index, 0, step);
  board.selectedId = step.id;
  board.updatedAt = new Date().toISOString();
  return step;
}

export function moveStudyStep(board, id, toIndex) {
  if (!board) return false;
  const from = board.steps.findIndex(step => step.id === id);
  if (from < 0) return false;
  const target = Math.max(0, Math.min(board.steps.length - 1, Number(toIndex)));
  if (!Number.isFinite(target) || target === from) return false;
  const [step] = board.steps.splice(from, 1);
  board.steps.splice(target, 0, step);
  board.selectedId = step.id;
  board.updatedAt = new Date().toISOString();
  return true;
}

export function removeStudyStep(board, id) {
  if (!board) return false;
  const index = board.steps.findIndex(step => step.id === id);
  if (index < 0) return false;
  board.steps.splice(index, 1);
  if (board.selectedId === id) board.selectedId = board.steps[Math.min(index, board.steps.length - 1)]?.id || null;
  board.updatedAt = new Date().toISOString();
  return true;
}

export function updateStudyStep(board, id, key, value) {
  if (!board) return false;
  const step = board.steps.find(item => item.id === id);
  if (!step) return false;
  if (key === 'minutes') step.minutes = clampMinutes(value, studyMoveById(step.moveId)?.defaultMinutes || 5);
  else if (key === 'effort') {
    if (!EFFORTS.has(value)) return false;
    step.effort = value;
  } else if (key === 'focus') step.focus = cleanFocus(value);
  else if (key === 'done') step.done = Boolean(value);
  else return false;
  board.updatedAt = new Date().toISOString();
  return true;
}

export function toggleStudyStep(board, id) {
  const step = board?.steps.find(item => item.id === id);
  if (!step) return null;
  step.done = !step.done;
  board.updatedAt = new Date().toISOString();
  return step.done;
}

export function studyBoardSummary(board) {
  const steps = Array.isArray(board?.steps) ? board.steps : [];
  const minutes = steps.reduce((total, step) => total + clampMinutes(step.minutes, 0), 0);
  const remaining = steps.filter(step => !step.done).reduce((total, step) => total + clampMinutes(step.minutes, 0), 0);
  const done = steps.filter(step => step.done).length;
  return {
    count: steps.length,
    minutes,
    done,
    remaining,
    percent: steps.length ? Math.round((done / steps.length) * 100) : 0,
    formula: steps.map(step => studyMoveById(step.moveId)?.name || step.moveId).join(' → ')
  };
}

export function movePromptFor(step, context = {}) {
  const move = studyMoveById(step?.moveId);
  if (!move) return '';
  const contextWithSurface = {
    ...context,
    surface: SURFACES.has(context.surface) ? context.surface : 'lesson'
  };
  const base = movePrompt(contextWithSurface, step?.effort, move.prompts);
  return cleanFocus(step?.focus)
    ? `${base} Focus: ${cleanFocus(step.focus)}`
    : base;
}

export function studyScript(board, context = {}) {
  const steps = Array.isArray(board?.steps) ? board.steps : [];
  const summary = studyBoardSummary(board);
  const title = cleanText(context.title || board?.title, 'Study ritual');
  const scriptSteps = steps.map((step, index) => {
    const move = studyMoveById(step.moveId);
    return {
      ...step,
      index,
      number: String(index + 1).padStart(2, '0'),
      move: move ? {...move} : null,
      name: move?.name || step.moveId,
      glyph: move?.glyph || '◇',
      accent: move?.accent || '#8bffda',
      effortLabel: effortLabel(step.effort),
      prompt: movePromptFor(step, context)
    };
  });
  const scriptText = [
    'STUDY RITUAL',
    title,
    summary.formula || 'No moves yet',
    `${summary.minutes} minutes · ${summary.count} move${summary.count === 1 ? '' : 's'}`,
    '',
    ...scriptSteps.map(step => [
      `${step.done ? '[x]' : '[ ]'} ${step.number} · ${step.name} · ${step.minutes} min · ${step.effortLabel}`,
      `    ${step.prompt}`
    ].join('\n'))
  ].join('\n');
  return {
    title,
    surface: context.surface || board?.surface || 'lesson',
    kind: cleanText(context.kind, ''),
    steps: scriptSteps,
    summary,
    formula: summary.formula,
    scriptText
  };
}

export function firstPendingStep(board) {
  return board?.steps.find(step => !step.done) || null;
}

export function studyBoardKey({surface = 'lesson', id = '', language = ''} = {}) {
  const safeSurface = SURFACES.has(surface) ? surface : 'lesson';
  return [safeSurface, cleanText(id, 'untitled', 80), cleanText(language, '', 30)]
    .filter(Boolean)
    .join(':');
}

function readBoards(storage) {
  if (!storage?.getItem) return {};
  try {
    const parsed = JSON.parse(storage.getItem(STORAGE_KEY) || '{}');
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

export function loadStudyBoard(storage, key) {
  if (!key) return null;
  const stored = readBoards(storage)[key];
  return stored ? normalizeStudyBoard(stored, {key}) : null;
}

export function saveStudyBoard(storage, board) {
  if (!storage?.setItem || !board?.key) return false;
  const boards = readBoards(storage);
  const normalized = normalizeStudyBoard({
    ...board,
    updatedAt: new Date().toISOString()
  }, {key: board.key, surface: board.surface, title: board.title});
  boards[board.key] = normalized;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(boards));
    return true;
  } catch {
    return false;
  }
}
