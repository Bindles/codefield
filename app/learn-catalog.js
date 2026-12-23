// Shared Learn catalog helpers. The Learn page, the shared path picker and the
// global search all read the same tracks and lessons from one place.
import { curriculum as coreCurriculum } from './curriculum.js';
import { curriculumIndex } from './content/curriculum-index.js';
import { learnCatalogSnapshot } from './learner-state-migrate.js';
import { FLOW_CONTEXT_STORAGE_KEY } from './flow-context.js';

export const learnTracks = Object.freeze([...coreCurriculum.tracks, ...curriculumIndex.tracks]);
export const learnLessons = Object.freeze([...coreCurriculum.lessons, ...curriculumIndex.lessons]);

const SPARK_RANKS = [
  { at: 0, name: 'Curious' }, { at: 150, name: 'Apprentice' }, { at: 400, name: 'Operator' },
  { at: 800, name: 'Builder' }, { at: 1400, name: 'Shipper' }, { at: 2200, name: 'Dangerous' }
];

/** One rank ladder for Learn and the shared path picker. */
export function rankFor(xp) {
  const value = Math.max(0, Number(xp) || 0);
  return SPARK_RANKS.reduce((best, rank) => (value >= rank.at ? rank : best), SPARK_RANKS[0]);
}

function readStoredObject(storage, key) {
  try {
    const raw = storage?.getItem?.(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

function hrefLessonCandidates(href) {
  try {
    const url = new URL(String(href || ''), 'https://codefield.local/app/learn.html');
    return [url.searchParams.get('fromLesson'), url.searchParams.get('lesson')];
  } catch {
    return [];
  }
}

/**
 * Recover the current lesson on any page: URL handoff first, then the saved
 * tab session, then the last Learn progress record. Unknown ids are ignored.
 */
export function resolveActiveLessonId({ href, sessionStorage: sessionStore, localStorage: localStore, lessons = learnLessons } = {}) {
  const targetHref = href === undefined ? (globalThis.location?.href || '') : href;
  const session = sessionStore === undefined ? globalThis.sessionStorage : sessionStore;
  const local = localStore === undefined ? globalThis.localStorage : localStore;
  const known = new Set((Array.isArray(lessons) ? lessons : [])
    .map(lesson => String(lesson?.id ?? lesson ?? '').trim())
    .filter(Boolean));
  if (!known.size) return '';
  const sessionContext = readStoredObject(session, FLOW_CONTEXT_STORAGE_KEY)?.context;
  const progress = learnCatalogSnapshot(local);
  const candidates = [
    ...hrefLessonCandidates(targetHref),
    sessionContext?.lesson,
    progress.lastId
  ];
  for (const candidate of candidates) {
    if (typeof candidate !== 'string') continue;
    const id = candidate.trim();
    if (id && known.has(id)) return id;
  }
  return '';
}

export function learnLessonHref(lesson, track = null, extra = {}) {
  const params = new URLSearchParams();
  if (lesson?.id) params.set('lesson', String(lesson.id));
  const language = track?.language || lesson?.language || 'javascript';
  params.set('language', language);
  for (const [key, value] of Object.entries(extra || {})) {
    if (value === undefined || value === null || key === 'lesson' || key === 'language') continue;
    params.set(key, String(value));
  }
  return './learn.html?' + params;
}

/** Read completed lesson ids from the migrated shared learner ledger. */
export function completedLessonSet(storage = globalThis.localStorage, extra = []) {
  const done = new Set();
  for (const id of extra || []) if (id) done.add(String(id).split(':')[0]);
  try {
    const saved = learnCatalogSnapshot(storage);
    for (const key of Object.keys(saved.completed || {})) {
      const id = String(key).split(':')[0];
      if (id) done.add(id);
    }
  } catch {}
  return done;
}

export function lessonMatches(track, lesson, query) {
  const term = String(query || '').trim().toLowerCase();
  if (!term) return true;
  const text = [
    track?.title,
    lesson?.id,
    lesson?.title,
    lesson?.summary,
    Array.isArray(lesson?.objectives) ? lesson.objectives.join(' ') : ''
  ].filter(Boolean).join(' ').toLowerCase();
  return term.split(/\s+/).every(part => text.includes(part));
}

/** Filter tracks and lessons with the same query rule the Learn path picker uses. */
export function filterLearnPath(tracks = learnTracks, lessons = learnLessons, query = '') {
  const byId = new Map((lessons || []).map(lesson => [lesson.id, lesson]));
  const term = String(query || '').trim();
  const result = [];
  for (const track of tracks || []) {
    const items = (track.lessonIds || []).map(id => byId.get(id)).filter(Boolean)
      .filter(lesson => lessonMatches(track, lesson, term));
    if (!term || items.length) result.push({ track, lessons: items });
  }
  return result;
}
