// One Learn hub contract (C01).
//
// Learn has one learner-facing hub route, `learn.html`. Old routes redirect
// there with their query and hash kept. Dedicated tracks and labs stay separate
// only when they have a distinct job and a link back to Learn.
//
// The module is data-only and Node-testable. It also supplies the one
// next-lesson step, the one Practice handoff, and the shared lesson-completion
// adapter over the U03 learner ledger.

import { pathExit } from './learn-navigation.js';
import { contextHref, resolveContext, routeFromHref, rememberContext, CONTEXT_FIELDS } from './session-context.js';
import {
  LEARNER_STATE_KEY,
  readLearnerState,
  recordLessonCompletion,
  writeLearnerState
} from './learner-state.js';
import { migrateLearnerState } from './learner-state-migrate.js';
import { LEARN_FIRST_LESSONS } from './learn-first-lessons.js';

const BASE = 'https://codefield.local/app/';

export { LEARN_FIRST_LESSONS };

const HUB_JOB = 'Follow guided lessons with runnable examples and checkpoints.';
const ALIAS_JOB = 'Open the one Learn hub and keep the link context.';

export const LEARN_HUB_ROUTES = Object.freeze([
  Object.freeze({
    route: 'learn.html',
    role: 'hub',
    canonical: 'learn.html',
    jobId: 'learn',
    job: HUB_JOB,
    primaryAction: 'Open a lesson and run its checkpoint.',
    distinctJob: false
  }),
  Object.freeze({
    route: 'learn-v2.html',
    role: 'alias',
    canonical: 'learn.html',
    jobId: 'learn',
    job: ALIAS_JOB,
    primaryAction: 'Open Learn.',
    distinctJob: false
  }),
  Object.freeze({
    route: 'beginner.html',
    role: 'alias',
    canonical: 'learn.html',
    jobId: 'learn',
    job: ALIAS_JOB,
    primaryAction: 'Open Learn.',
    distinctJob: false
  }),
  Object.freeze({
    route: 'first-problem.html',
    role: 'alias',
    canonical: 'learn.html',
    jobId: 'learn',
    job: ALIAS_JOB,
    primaryAction: 'Open Learn.',
    distinctJob: false
  }),
  Object.freeze({
    route: 'learning-lab.html',
    role: 'lab',
    canonical: 'learning-lab.html',
    jobId: 'learning-lab',
    job: 'Study how attention, memory, and practice work.',
    primaryAction: 'Start the Learning Lab course.',
    distinctJob: true,
    backFile: 'learning-lab.html',
    backNeedle: 'learn.html?lesson=',
    backHref: './learn.html?lesson=ltl-01-loop&language=javascript'
  }),
  Object.freeze({
    route: 'learning-paths.html',
    role: 'lab',
    canonical: 'learning-paths.html',
    jobId: 'learning-paths',
    job: 'Browse skill paths and their linked lessons.',
    primaryAction: 'Choose a path.',
    distinctJob: true,
    backFile: 'learning-paths.js',
    backNeedle: './learn.html?',
    backHref: './learn.html'
  }),
  Object.freeze({
    route: 'original-track.html',
    role: 'track',
    canonical: 'original-track.html',
    jobId: 'original-challenges',
    job: 'Work through 27 Codefield original challenges.',
    primaryAction: 'Choose a challenge.',
    distinctJob: true,
    backFile: 'original-track.html',
    backNeedle: 'learn.html?lesson=',
    backHref: './learn.html?lesson=forge-line-keeper-lamp'
  }),
  Object.freeze({
    route: 'ruby-trail.html',
    role: 'track',
    canonical: 'ruby-trail.html',
    jobId: 'ruby-trail',
    job: 'Learn Ruby through guided lessons, reference, and a notebook.',
    primaryAction: 'Start a Ruby lesson.',
    distinctJob: true,
    backFile: 'ruby-trail.html',
    backNeedle: 'learn.html?lesson=',
    backHref: './learn.html?lesson=ruby-hello'
  }),
  Object.freeze({
    route: 'rustlings.html',
    role: 'track',
    canonical: 'rustlings.html',
    jobId: 'rustlings',
    job: 'Learn Rust by repairing failing Rustlings exercises.',
    primaryAction: 'Run an exercise and fix it.',
    distinctJob: true,
    backFile: 'rustlings.html',
    backNeedle: 'learn.html?lesson=',
    backHref: './learn.html?lesson=rlm-01-first-contact&language=rust'
  }),
  Object.freeze({
    route: 'bug-hunt.html',
    role: 'lab',
    canonical: 'bug-hunt.html',
    jobId: 'bug-hunt',
    job: 'Fix broken code and name the root cause.',
    primaryAction: 'Open a broken program and fix it.',
    distinctJob: true,
    backFile: 'bug-hunt.html',
    backNeedle: 'learn.html?recall=1',
    backHref: './learn.html?recall=1'
  })
]);

function learnHubRoute(route = '') {
  const key = String(route || '').split('?')[0].split('#')[0].replace(/^\.\//, '').replace(/^\/+/, '').replace(/^app\//, '');
  return LEARN_HUB_ROUTES.find(entry => entry.route === key) || null;
}

/**
 * Resolve a Learn URL. Aliases return the canonical Learn link with the
 * original query and hash. When the link names language=javascript|ruby|rust|go
 * and no lesson, the old redirect also picks that language's first lesson.
 */
export function resolveLearnRoute(href = './learn.html') {
  const raw = String(href ?? '').trim() || './learn.html';
  let url;
  try {
    url = new URL(raw, BASE);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return { kind: 'invalid', route: '', canonical: '', redirectHref: '' };
  } catch {
    return { kind: 'invalid', route: '', canonical: '', redirectHref: '' };
  }
  const route = routeFromHref(url.href);
  const record = learnHubRoute(route);
  if (!record) return { kind: 'unknown', route, canonical: '', redirectHref: '' };
  if (record.role !== 'alias') {
    return { kind: record.role, route: record.route, canonical: record.canonical, redirectHref: '', record };
  }
  const next = new URL('./learn.html', url);
  next.search = url.search;
  next.hash = url.hash;
  const language = next.searchParams.get('language');
  if (!next.searchParams.has('lesson') && LEARN_FIRST_LESSONS[language]) {
    next.searchParams.set('lesson', LEARN_FIRST_LESSONS[language]);
    next.searchParams.set('language', language);
  }
  return {
    kind: 'alias',
    route: record.route,
    canonical: 'learn.html',
    redirectHref: './learn.html' + next.search + next.hash,
    record
  };
}

export function learnHref({ lessonId = '', language = '', extra = {}, hash = '' } = {}) {
  const params = new URLSearchParams();
  if (lessonId) params.set('lesson', String(lessonId));
  if (language) params.set('language', String(language));
  for (const [key, value] of Object.entries(extra || {})) {
    if (value === undefined || value === null || key === 'lesson' || key === 'language') continue;
    params.set(key, String(value));
  }
  const search = params.toString();
  const safeHash = hash ? (String(hash).startsWith('#') ? String(hash) : '#' + String(hash)) : '';
  return './learn.html' + (search ? '?' + search : '') + safeHash;
}

/** Read the Learn context from URL, saved tab session, then Learn defaults. */
export function resolveLearnContext({ href = './learn.html', storage = undefined, saved = undefined, lessons = [] } = {}) {
  const ids = new Set((Array.isArray(lessons) ? lessons : []).map(lesson => String(lesson?.id ?? lesson ?? '')).filter(Boolean));
  const checks = ids.size ? { lesson: id => ids.has(id) } : {};
  return resolveContext({
    href,
    route: 'learn.html',
    storage,
    saved,
    defaults: { language: 'javascript', view: 'lesson' },
    checks
  });
}

export function rememberLearnContext(storage, { lessonId = '', language = '' } = {}) {
  const patch = { view: 'lesson' };
  if (language) patch.language = language;
  if (lessonId) patch.lesson = lessonId;
  return rememberContext(storage, patch);
}

/**
 * The one Learn -> Practice handoff. It keeps project, file, language,
 * runtime, and lesson context through U04 and sets the Practice view to
 * `problem`. The `fromLesson` extra parameter keeps the return chip on
 * Practice.
 */
export function learnPracticeHref({
  lessonId = '',
  problem = '',
  language = 'javascript',
  fromHref = './learn.html',
  storage = undefined,
  savedContext = undefined,
  checks = {},
  extra = {}
} = {}) {
  if (!problem || typeof problem !== 'string') return '';
  let base;
  try {
    base = new URL(String(fromHref || './learn.html'), BASE);
  } catch {
    base = new URL('./learn.html', BASE);
  }
  if (lessonId) base.searchParams.set('fromLesson', String(lessonId));
  for (const [key, value] of Object.entries(extra || {})) {
    if (value === undefined || value === null || CONTEXT_FIELDS.includes(key) || key === 'fromLesson') continue;
    base.searchParams.set(key, String(value));
  }
  const resolved = resolveContext({
    href: base.href,
    route: 'learn.html',
    storage,
    saved: savedContext,
    defaults: { language: language || 'javascript', view: 'lesson' },
    checks
  });
  const targetLanguage = language || resolved.context.language || 'javascript';
  return contextHref('problems-v2.html', resolved.context, {
    base: base.href,
    overrides: {
      language: targetLanguage,
      lesson: lessonId || resolved.context.lesson,
      problem,
      view: 'problem',
      runtime: resolved.context.runtime === targetLanguage ? targetLanguage : ''
    }
  });
}

/**
 * One next-lesson rule for Learn. It follows the current track in order, then
 * hands off to the next track, the Learning Lab, or the full path review.
 */
export function nextLessonStep({ sequence = [], currentLessonId = '', track = null, tracks = [], hasLesson = null } = {}) {
  const list = Array.isArray(sequence) ? sequence.filter(Boolean) : [];
  const index = list.findIndex(lesson => lesson.id === currentLessonId);
  if (index < 0) return null;
  const next = list[index + 1];
  if (next) {
    return { kind: 'lesson', lessonId: next.id, label: `Next: ${next.title} →`, reason: 'next-in-track' };
  }
  const exit = pathExit(tracks, track);
  if (exit?.type === 'track') {
    const lessonId = exit.lessonId;
    if (typeof hasLesson === 'function' && !hasLesson(lessonId)) return null;
    return { kind: 'lesson', lessonId, label: `Next path: ${exit.track.title} →`, reason: 'next-track' };
  }
  if (exit?.type === 'lab') {
    return { kind: 'lab', href: './learning-lab.html#focus-lab', label: 'Finish in the Learning Lab →', reason: 'learning-lab' };
  }
  if (exit?.type === 'complete' && track?.id) {
    return {
      kind: 'review',
      href: './learning-paths.html?' + new URLSearchParams({ path: track.id }),
      label: 'Review the full path →',
      reason: 'path-complete'
    };
  }
  return null;
}

/**
 * Read the shared Learn completion map from the U03 learner ledger. Legacy
 * Learn progress is migrated into the ledger first, so old completions count
 * without deleting the old key.
 */
export function readHubLessonCompletions(storage = undefined) {
  try {
    let target = storage;
    if (target === undefined) {
      try { target = globalThis.localStorage; } catch { target = null; }
    }
    let state;
    if (target) {
      const migrated = migrateLearnerState(target, { write: true });
      state = migrated.changed && !migrated.saved ? readLearnerState(target) : migrated.state;
    } else {
      state = readLearnerState(target);
    }
    const completed = {};
    for (const [id, record] of Object.entries(state.progress.lessons || {})) {
      completed[id] = record.completedAt || '';
    }
    return completed;
  } catch {
    return {};
  }
}

/** Record one lesson completion in the shared U03 ledger. Repeated calls do not double credit. */
export function recordHubLessonCompletion(storage, { lessonId = '', language = '', title = '', at = '', eventId = '' } = {}) {
  if (!lessonId) return { applied: false, saved: false, reason: 'missing-target' };
  try {
    let target = storage;
    if (target === undefined) {
      try { target = globalThis.localStorage; } catch { target = null; }
    }
    if (!target) return { applied: false, saved: false, reason: 'no-storage' };
    const migrated = migrateLearnerState(target, { write: true });
    const current = migrated.changed && !migrated.saved ? readLearnerState(target) : migrated.state;
    const result = recordLessonCompletion(current, {
      lessonId,
      language,
      surface: 'learn',
      eventId: eventId || `lesson:${lessonId}`,
      ...(at ? { at } : {}),
      meta: title ? { title } : undefined
    }, at ? { now: at } : {});
    if (!result.applied) return { applied: false, saved: false, reason: result.reason || 'duplicate' };
    const saved = writeLearnerState(target, result.state, at ? { now: at } : {});
    return { applied: true, saved, state: result.state };
  } catch {
    return { applied: false, saved: false, reason: 'storage-error' };
  }
}

export const LEARN_HUB_STORAGE_KEYS = Object.freeze([LEARNER_STATE_KEY, 'codefield.learn.v1']);
