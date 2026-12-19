// One start, continue, and next-step flow for the wired journey (S01).
//
// The wired flow is Playground start/Continue, Learn next lesson/problem, and
// Practice next problem. S01 keeps only those three surfaces. Trail, board,
// Files, scene, book, and generic end-state rules are not part of this flow.
//
// The model is data-only. It reads the U03 learner ledger and the narrow U04
// flow context (file, language, lesson, problem), then returns: first-use
// goals and language choices, one Continue item, one next action for the
// current surface, and one back link. Playground stays the home route.

import {
  CAPABILITY_LANGUAGES,
  capabilityFor,
  capabilityWorks
} from './capability-registry.js';
import {
  continueLearning,
  normalizeLearnerState,
  nextStepFor,
  readLearnerState,
  updateLearnerState
} from './learner-state.js';
import {
  flowHref,
  normalizeFlowContext,
  parseFlowContext,
  rememberFlowContext,
  resolveFlowContext
} from './flow-context.js';
import { LEARN_FIRST_LESSONS } from './learn-first-lessons.js';

export { resolveFlowContext };

export const START_GOALS = Object.freeze([
  Object.freeze({
    id: 'learn',
    title: 'Learn from zero',
    summary: 'Follow a guided lesson with examples and a checkpoint.',
    label: 'Start learning',
    surface: 'learn',
    route: 'learn.html'
  }),
  Object.freeze({
    id: 'practice',
    title: 'Practice a problem',
    summary: 'Open a problem and check your solution against examples.',
    label: 'Open practice',
    surface: 'practice',
    route: 'problems-v2.html'
  }),
  Object.freeze({
    id: 'playground',
    title: 'Build in the Playground',
    summary: 'Write and run a first program in the Playground.',
    label: 'Open Playground',
    surface: 'playground',
    route: 'index.html'
  })
]);

const START_LANGUAGE_FEATURE = Object.freeze({
  learn: 'lessonExamples',
  practice: 'practice',
  playground: 'run'
});

export const MAIN_SURFACES = Object.freeze(['playground', 'learn', 'practice']);

const SURFACE_ALIASES = new Map([
  ['index', 'playground'],
  ['index.html', 'playground'],
  ['playground', 'playground'],
  ['code', 'playground'],
  ['learn', 'learn'],
  ['learn.html', 'learn'],
  ['learn-v2', 'learn'],
  ['lesson', 'learn'],
  ['practice', 'practice'],
  ['practice.html', 'practice'],
  ['problems', 'practice'],
  ['problems-v2', 'practice'],
  ['problems-v2.html', 'practice'],
  ['problem', 'practice']
]);

const LEGACY_WORK_KEYS = Object.freeze({
  learn: 'codefield.learn.v1',
  practice: 'codefield.practice.v1',
  practiceLast: 'codefield.practice.last.v1',
  firstProblem: 'codefield.first-problem.v1'
});

function clean(value, max = 160) {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

function goalRecord(goal) {
  const id = clean(goal, 40).toLowerCase();
  return START_GOALS.find(item => item.id === id) || null;
}

export function canonicalSurface(surface = '') {
  const key = clean(surface, 80)
    .toLowerCase()
    .split('?')[0]
    .split('#')[0]
    .replace(/^\.\//, '')
    .replace(/^\/+/, '')
    .replace(/^app\//, '');
  return SURFACE_ALIASES.get(key) || 'playground';
}

/** Languages that can actually start the chosen goal, in picker order. */
export function startLanguages(goal = 'learn') {
  const record = goalRecord(goal);
  if (!record) return [];
  const feature = START_LANGUAGE_FEATURE[record.id];
  return CAPABILITY_LANGUAGES
    .filter(({ id }) => capabilityWorks(id, feature))
    .filter(({ id }) => record.id !== 'learn' || Boolean(LEARN_FIRST_LESSONS[id]))
    .map(({ id, label }) => {
      const capability = capabilityFor(id, feature);
      return {
        id,
        label,
        status: capability?.status || 'unavailable',
        note: capability?.status === 'limited' ? capability.nextStep : ''
      };
    });
}

function languageAllowed(goal, language) {
  return startLanguages(goal).some(item => item.id === language);
}

function hasProgress(state) {
  const progress = state.progress || {};
  const maps = [
    'lessons', 'problems', 'trails', 'books', 'labs', 'answers', 'awards',
    'achievements', 'practiceVisited', 'notes', 'trailLabs', 'trailsView',
    'trailChecks', 'practiceDraftMeta'
  ];
  if (maps.some(key => progress[key] && Object.keys(progress[key]).length > 0)) return true;
  if (progress.xp > 0 || progress.combo > 0 || progress.bestCombo > 0) return true;
  if (Array.isArray(progress.solutions) && progress.solutions.length > 0) return true;
  if (clean(progress.path, 120)) return true;
  return ['recall', 'learningLab', 'studyBoard', 'workspace', 'workspaceDraft', 'rubyTrail', 'customPath']
    .some(key => progress[key] !== null && progress[key] !== undefined);
}

function readJson(storage, key) {
  try {
    const raw = storage?.getItem?.(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/** True when an older app key already holds learner work for this browser. */
export function hasLegacyWork(storage) {
  if (!storage?.getItem) return false;
  try {
    const learn = readJson(storage, LEGACY_WORK_KEYS.learn);
    if (learn && (
      Object.keys(learn.completed || {}).length ||
      Object.keys(learn.drafts || {}).length ||
      Object.keys(learn.retrievals || {}).length ||
      Object.keys(learn.awards || {}).length ||
      clean(learn.lastId, 120)
    )) return true;

    const practice = readJson(storage, LEGACY_WORK_KEYS.practice);
    if (practice && (
      Object.keys(practice.attempts || {}).length ||
      (Array.isArray(practice.solutions) && practice.solutions.length > 0)
    )) return true;

    const last = readJson(storage, LEGACY_WORK_KEYS.practiceLast);
    if (last && clean(last.slug, 160)) return true;

    const first = readJson(storage, LEGACY_WORK_KEYS.firstProblem);
    if (first && (
      Object.keys(first.done || {}).length ||
      Object.keys(first.drafts || {}).length ||
      Number(first.stage) > 0
    )) return true;
  } catch {}
  return false;
}

/** The latest saved start choice, stored in the U03 activity log. */
export function readStartChoice(state) {
  const normalized = normalizeLearnerState(state);
  const choices = Object.values(normalized.activity)
    .filter(item => item?.kind === 'start.choice')
    .sort((a, b) => String(b.at).localeCompare(String(a.at)) || String(b.id).localeCompare(String(a.id)));
  for (const item of choices) {
    const goal = clean(item.meta?.goal || item.targetId, 40).toLowerCase();
    const language = clean(item.meta?.language || item.language, 40);
    if (goalRecord(goal) && language) return { goal, language, at: item.at, id: item.id };
  }
  return null;
}

/** True when this profile has no visible work and no saved start choice. */
export function isFirstUse(state, { storage = undefined, legacyWork = undefined } = {}) {
  const normalized = normalizeLearnerState(state);
  if (readStartChoice(normalized)) return false;
  if (Object.keys(normalized.activity).length > 0) return false;
  if (Object.keys(normalized.drafts).length > 0) return false;
  if (normalized.recent.length > 0 || normalized.resume.last || Object.keys(normalized.resume.bySurface).length > 0) return false;
  if (hasProgress(normalized)) return false;
  const legacy = legacyWork === undefined ? hasLegacyWork(storage) : Boolean(legacyWork);
  return !legacy;
}

function linkContext(context = {}) {
  const source = context && typeof context === 'object' ? context : {};
  return normalizeFlowContext({
    file: source.file,
    language: source.language,
    lesson: source.lesson || source.lessonId,
    problem: source.problem || source.slug || source.problemSlug
  });
}

function flowContext(context = {}) {
  const source = context && typeof context === 'object' ? context : {};
  const link = linkContext(source);
  const next = {
    file: link.file,
    language: link.language,
    lessonId: clean(source.lessonId || link.lesson, 160),
    problemSlug: clean(source.problemSlug || source.slug || link.problem, 160)
  };
  const title = clean(source.title, 160);
  if (title) next.title = title;
  if (source.variant === true || source.variant === 'harder') next.variant = source.variant;
  return next;
}

/**
 * Build the first-use flow: three goal choices. Each goal lists language
 * choices whose links go straight to the right surface. A learner needs two
 * choices (goal, then language) to reach a first lesson or first run.
 */
export function firstUseChoices({ lessons = [], problems = [], context = {}, base = '' } = {}) {
  return START_GOALS.map(goal => ({
    ...goal,
    languages: startLanguages(goal.id).map(language => ({
      ...language,
      href: startHref(goal.id, { language: language.id, lessons, problems, context, base })
    }))
  }));
}

/** Build the destination link for a chosen goal and language. */
export function startHref(goal, { language = '', lessons = [], problems = [], context = {}, base = '' } = {}) {
  const record = goalRecord(goal);
  if (!record || !languageAllowed(record.id, language)) return '';
  const ctx = linkContext(context);
  const languageOverride = language ? { language } : {};
  if (record.id === 'learn') {
    const candidates = (Array.isArray(lessons) ? lessons : [])
      .filter(item => item && clean(item.id || item.lessonId, 160));
    const matching = candidates.find(item => (item.language || 'javascript') === language);
    const lesson = clean(matching?.id || matching?.lessonId, 160) || LEARN_FIRST_LESSONS[language] || 'welcome';
    return flowHref('learn.html', ctx, {
      base,
      overrides: { ...languageOverride, lesson, view: 'lesson' }
    });
  }
  if (record.id === 'practice') {
    const first = (Array.isArray(problems) ? problems : []).find(item => item && clean(item.slug || item.id, 160));
    const problem = clean(first?.slug || first?.id, 160);
    return flowHref('problems-v2.html', ctx, {
      base,
      overrides: { ...languageOverride, ...(problem ? { problem } : {}), view: 'problem' }
    });
  }
  return flowHref('index.html', ctx, {
    base,
    overrides: { ...languageOverride, view: 'code' }
  });
}

/**
 * Save one start choice in the U03 ledger and remember its language in the
 * narrow U04 flow session. Duplicate clicks do not add a second event.
 */
export function saveStartChoice(storage, choice = {}, { sessionStorage = undefined, now = new Date().toISOString() } = {}) {
  const goal = clean(choice.goal, 40).toLowerCase();
  const language = clean(choice.language, 40);
  if (!goalRecord(goal) || !languageAllowed(goal, language)) {
    return { saved: false, applied: false, duplicate: false, reason: 'unsupported', goal, language, href: '' };
  }
  const result = updateLearnerState(storage, {
    id: `start:${goal}:${language}`,
    kind: 'start.choice',
    surface: 'app',
    targetId: goal,
    language,
    ...(choice.at ? { at: choice.at } : {}),
    meta: { goal, language }
  }, { now });
  const duplicate = result.reason === 'duplicate';
  const saved = Boolean(result.saved || duplicate);
  if (saved && sessionStorage) {
    try { rememberFlowContext(sessionStorage, { language }); } catch {}
  }
  return {
    saved,
    applied: Boolean(result.applied),
    duplicate,
    reason: saved ? '' : (result.reason || 'storage-failed'),
    goal,
    language,
    href: startHref(goal, {
      language,
      lessons: choice.lessons,
      problems: choice.problems,
      context: choice.context,
      base: choice.base
    }),
    state: result.state
  };
}

export function completeStart(choice = {}, options = {}) {
  const result = saveStartChoice(options.storage, choice, options);
  const href = result.href || (result.saved ? startHref(result.goal, {
    language: result.language,
    lessons: choice.lessons,
    problems: choice.problems,
    context: choice.context,
    base: choice.base
  }) : '');
  return { ...result, ok: Boolean(href), href };
}

function actionHref(action = {}, { context = {}, base = '' } = {}) {
  const ctx = linkContext(context);
  const surface = canonicalSurface(action.surface || (
    action.kind === 'lesson' ? 'learn'
      : action.kind === 'problem' ? 'practice'
        : 'playground'
  ));
  const overrides = {};
  if (action.language) overrides.language = action.language;
  const linkBase = action.href || base;
  const target = clean(action.targetId || action.id, 160);

  if (surface === 'learn') {
    if (target) overrides.lesson = target;
    overrides.view = 'lesson';
    return flowHref('learn.html', ctx, { base: linkBase, overrides });
  }
  if (surface === 'practice') {
    if (target && /^[a-z0-9][a-z0-9-]*$/i.test(target)) overrides.problem = target;
    overrides.view = clean(action.view, 40) || 'problem';
    return flowHref('problems-v2.html', ctx, { base: linkBase, overrides });
  }
  overrides.view = 'code';
  return flowHref('index.html', ctx, { base: linkBase, overrides });
}

/**
 * One Continue item. A saved start choice with no later work continues the
 * chosen path; otherwise it comes from U03 `continueLearning`.
 */
function continueItemFromNormalized(normalized, { lessons = [], context = {}, base = '' } = {}) {
  const choice = readStartChoice(normalized);
  const hasRealActivity = Object.entries(normalized.activity)
    .some(([id, item]) => item?.kind !== 'start.choice');
  const hasWork = hasRealActivity ||
    Object.keys(normalized.drafts).length > 0 ||
    normalized.recent.length > 0 ||
    Boolean(normalized.resume.last) ||
    hasProgress(normalized);

  if (choice && !hasWork) {
    const goal = goalRecord(choice.goal);
    return {
      kind: 'start',
      id: choice.goal,
      targetId: choice.goal,
      surface: goal.surface,
      title: `Continue: ${goal.title}`,
      language: choice.language,
      reason: 'Continue with the start choice you saved.',
      href: startHref(choice.goal, { language: choice.language, lessons, context, base }) || './index.html'
    };
  }

  const item = continueLearning(normalized, { lessons, context: flowContext(context) });
  return {
    ...item,
    href: actionHref(item, { context, base }) || item.href || './index.html'
  };
}

export function continueItem(state, options = {}) {
  return continueItemFromNormalized(normalizeLearnerState(state), options);
}

/** The one way back. Playground is the home route. */
export function backFor(surface = 'playground', { context = {} } = {}) {
  const home = canonicalSurface(surface);
  const ctx = linkContext(context);
  if (home === 'playground') {
    return { label: 'Home', href: './index.html', surface: 'playground' };
  }
  return {
    label: 'Back to Playground',
    href: flowHref('index.html', ctx) || './index.html',
    surface: 'playground'
  };
}

/** One next action for the current wired surface plus one way back. */
function nextActionFromNormalized({
  state,
  surface = 'playground',
  context = {},
  lessons = [],
  problems = [],
  base = '',
  href = ''
}) {
  const home = canonicalSurface(surface);
  const raw = nextStepFor(state, {
    surface: home,
    context: flowContext(context),
    lessons,
    problems
  });
  const primary = {
    ...raw,
    href: actionHref(raw, { context, base: href || base }) || raw.href || './index.html'
  };
  return {
    surface: home,
    primary,
    back: backFor(home, { context })
  };
}

export function nextAction({
  state = undefined,
  surface = 'playground',
  context = {},
  lessons = [],
  problems = [],
  base = '',
  href = ''
} = {}) {
  const normalized = state === undefined ? normalizeLearnerState({}) : normalizeLearnerState(state);
  return nextActionFromNormalized({ state: normalized, surface, context, lessons, problems, base, href });
}

/**
 * Everything a wired surface needs to start, continue, and move on. Pass
 * `href` or `context` from `resolveFlowContext` to keep flow fields in links.
 */
export function pageFlow({
  state = undefined,
  storage = undefined,
  legacyWork = undefined,
  surface = 'playground',
  context = {},
  lessons = [],
  problems = [],
  base = '',
  href = ''
} = {}) {
  const normalized = state === undefined ? readLearnerState(storage) : normalizeLearnerState(state);
  const home = canonicalSurface(surface || parseFlowContext(href).route);
  const firstUse = isFirstUse(normalized, { storage, legacyWork });
  const next = nextActionFromNormalized({ state: normalized, surface: home, context, lessons, problems, base, href });
  return {
    surface: home,
    firstUse,
    startChoices: firstUse ? firstUseChoices({ lessons, problems, context, base: base || href }) : [],
    choice: readStartChoice(normalized),
    continue: continueItemFromNormalized(normalized, { lessons, context, base: base || href }),
    primary: next.primary,
    back: next.back
  };
}
