// One versioned local learner state for every Codefield surface (U03).
//
// Data only: no DOM access, no storage side effects outside read/write helpers.
// Activity events have stable IDs. A repeated event never adds a second credit.
// Progress, drafts, recent items, and resume data live in one record.

export const LEARNER_STATE_KEY = 'codefield.learner.v1';
export const LEARNER_STATE_VERSION = 1;
const RECENT_LIMIT = 30;

const SURFACES = ['learn', 'practice', 'playground', 'files', 'board', 'trail', 'books', 'voice', 'app'];
const EVENT_KINDS = /^[a-z][a-z0-9.-]{0,47}$/;
const SAFE_ID = /^[^\u0000-\u001f\u007f]{1,240}$/;

function cleanText(value, max = 240) {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

function cleanId(value, max = 240) {
  const text = cleanText(String(value ?? ''), max);
  return SAFE_ID.test(text) ? text : '';
}

function surfaceName(value) {
  const text = cleanText(value, 30).toLowerCase();
  return SURFACES.includes(text) ? text : 'app';
}

function atText(value, fallback = '') {
  if (typeof value !== 'string' || !value.trim()) return fallback;
  const time = Date.parse(value);
  return Number.isFinite(time) ? new Date(time).toISOString() : fallback;
}

function number(value, fallback = 0) {
  const next = Number(value);
  return Number.isFinite(next) ? Math.max(0, next) : fallback;
}

function clone(value) {
  if (value === undefined) return undefined;
  try { return JSON.parse(JSON.stringify(value)); }
  catch { return null; }
}

function plainObject(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : null;
}

function safeMap(value, normalize = item => clone(item)) {
  const source = plainObject(value);
  const result = {};
  if (!source) return result;
  for (const [key, raw] of Object.entries(source)) {
    if (!key || key === '__proto__' || key === 'constructor' || key === 'prototype') continue;
    const next = normalize(raw, key);
    if (next !== undefined) result[key] = next;
  }
  return result;
}

function normalizeSurfaces(value) {
  return [...new Set((Array.isArray(value) ? value : []).map(surfaceName))];
}

function normalizeLesson(value, key) {
  const source = plainObject(value) || {};
  const lessonId = cleanId(source.lessonId || key);
  if (!lessonId) return null;
  return {
    lessonId,
    language: cleanText(source.language, 40),
    completedAt: atText(source.completedAt),
    eventId: cleanText(source.eventId, 240),
    surfaces: normalizeSurfaces(source.surfaces),
    keys: [...new Set((Array.isArray(source.keys) ? source.keys : []).map(item => cleanText(item, 240)).filter(Boolean))]
  };
}

function normalizeProblem(value, key) {
  const source = plainObject(value) || {};
  const attemptKey = cleanText(source.key || key, 240);
  if (!attemptKey) return null;
  const slug = cleanText(source.slug || attemptKey.replace(/:harder$/, ''), 160);
  if (!slug) return null;
  return {
    key: attemptKey,
    slug,
    variant: Boolean(source.variant) || attemptKey.endsWith(':harder'),
    passed: source.passed === true,
    runs: Math.floor(number(source.runs, 0)),
    at: atText(source.at),
    language: cleanText(source.language, 40),
    surfaces: normalizeSurfaces(source.surfaces)
  };
}

function normalizeTrail(value, key) {
  const source = plainObject(value) || {};
  const trailKey = cleanText(source.trailKey || key, 240);
  if (!trailKey) return null;
  return {
    trailKey,
    done: source.done !== false,
    at: atText(source.at),
    source: cleanText(source.source, 40)
  };
}

function normalizeDraft(value, key) {
  const source = plainObject(value) || {};
  const draftKey = cleanText(source.key || key, 300);
  if (!draftKey) return null;
  const cursor = plainObject(source.cursor);
  return {
    key: draftKey,
    surface: surfaceName(source.surface),
    targetId: cleanText(source.targetId, 240),
    language: cleanText(source.language, 40),
    code: typeof source.code === 'string' ? source.code : '',
    cursor: cursor ? {
      start: Math.max(0, Math.floor(number(cursor.start, 0))),
      end: Math.max(0, Math.floor(number(cursor.end, 0)))
    } : null,
    lastRun: source.lastRun === undefined || source.lastRun === null ? null : clone(source.lastRun),
    updatedAt: atText(source.updatedAt),
    sourceKey: cleanText(source.sourceKey, 120),
    ...(plainObject(source.meta) ? { meta: clone(source.meta) } : {})
  };
}

function normalizeRecentItem(value) {
  const source = plainObject(value) || {};
  const targetId = cleanText(source.targetId, 240);
  if (!targetId) return null;
  return {
    kind: cleanText(source.kind, 40) || 'open',
    targetId,
    surface: surfaceName(source.surface),
    title: cleanText(source.title, 160),
    language: cleanText(source.language, 40),
    at: atText(source.at),
    href: cleanText(source.href, 300)
  };
}

function normalizeResumeRecord(value) {
  const source = plainObject(value) || {};
  const targetId = cleanText(source.targetId, 240);
  if (!targetId) return null;
  return {
    surface: surfaceName(source.surface),
    kind: cleanText(source.kind, 40) || 'open',
    targetId,
    title: cleanText(source.title, 160),
    language: cleanText(source.language, 40),
    view: cleanText(source.view, 40),
    href: cleanText(source.href, 300),
    at: atText(source.at)
  };
}

function normalizeActivity(value) {
  return safeMap(value, (item, key) => {
    const source = plainObject(item) || {};
    const id = cleanId(source.id || key);
    const kind = cleanText(source.kind, 48);
    if (!id || !EVENT_KINDS.test(kind)) return null;
    return {
      id,
      kind,
      surface: surfaceName(source.surface),
      targetId: cleanText(source.targetId, 240),
      at: atText(source.at),
      ...(cleanText(source.language, 40) ? { language: cleanText(source.language, 40) } : {}),
      ...(plainObject(source.meta) ? { meta: clone(source.meta) } : {})
    };
  });
}

export function emptyLearnerState() {
  return {
    version: LEARNER_STATE_VERSION,
    updatedAt: '',
    activity: {},
    progress: {
      lessons: {},
      problems: {},
      trails: {},
      books: {},
      labs: {},
      answers: {},
      awards: {},
      xp: 0,
      combo: 0,
      bestCombo: 0,
      solutions: [],
      achievements: {},
      practiceVisited: {},
      bookmarks: [],
      trailLabs: {},
      trailsView: {},
      trailChecks: {},
      problemTrailsMigrated: false,
      recall: null,
      momentum: null,
      rustlingsLabMigrated: false,
      learningLab: null,
      studyBoard: null,
      workspace: null,
      workspaceDraft: null,
      practiceDraftMeta: {},
      rubyTrail: null,
      customPath: null,
      path: '',
      notes: {}
    },
    drafts: {},
    recent: [],
    resume: { last: null, bySurface: {} }
  };
}

/** Normalize untrusted or older local data into the version 1 ledger shape. */
export function normalizeLearnerState(value) {
  const source = plainObject(value);
  if (!source || (source.version !== undefined && source.version !== LEARNER_STATE_VERSION)) {
    return emptyLearnerState();
  }
  const progress = plainObject(source.progress) || {};
  const resume = plainObject(source.resume) || {};
  const bySurface = {};
  const rawResumeBySurface = plainObject(resume.bySurface) || {};
  for (const [surface, raw] of Object.entries(rawResumeBySurface)) {
    const normalized = normalizeResumeRecord(raw);
    if (normalized) bySurface[surfaceName(surface)] = normalized;
  }
  const notes = {};
  for (const [key, text] of Object.entries(plainObject(progress.notes) || {})) {
    const clean = cleanText(key, 80);
    if (clean && typeof text === 'string') notes[clean] = text;
  }
  const drafts = safeMap(source.drafts, normalizeDraft);
  const recent = (Array.isArray(source.recent) ? source.recent : [])
    .map(normalizeRecentItem).filter(Boolean).slice(0, RECENT_LIMIT);
  return {
    version: LEARNER_STATE_VERSION,
    updatedAt: atText(source.updatedAt),
    activity: normalizeActivity(source.activity),
    progress: {
      lessons: safeMap(progress.lessons, normalizeLesson),
      problems: safeMap(progress.problems, normalizeProblem),
      trails: safeMap(progress.trails, normalizeTrail),
      books: safeMap(progress.books, book => plainObject(book) ? clone(book) : undefined),
      labs: safeMap(progress.labs),
      answers: safeMap(progress.answers),
      awards: safeMap(progress.awards),
      xp: number(progress.xp, 0),
      combo: Math.floor(number(progress.combo, 0)),
      bestCombo: Math.floor(number(progress.bestCombo, 0)),
      solutions: Array.isArray(progress.solutions) ? clone(progress.solutions) : [],
      achievements: safeMap(progress.achievements),
      practiceVisited: safeMap(progress.practiceVisited),
      bookmarks: Array.isArray(progress.bookmarks) ? clone(progress.bookmarks) : [],
      trailLabs: safeMap(progress.trailLabs),
      trailsView: safeMap(progress.trailsView),
      trailChecks: safeMap(progress.trailChecks),
      problemTrailsMigrated: progress.problemTrailsMigrated === true,
      recall: plainObject(progress.recall) ? clone(progress.recall) : null,
      momentum: plainObject(progress.momentum) ? clone(progress.momentum) : null,
      rustlingsLabMigrated: progress.rustlingsLabMigrated === true,
      learningLab: plainObject(progress.learningLab) ? clone(progress.learningLab) : null,
      studyBoard: plainObject(progress.studyBoard) ? clone(progress.studyBoard) : null,
      workspace: plainObject(progress.workspace) ? clone(progress.workspace) : null,
      workspaceDraft: plainObject(progress.workspaceDraft) ? clone(progress.workspaceDraft) : null,
      practiceDraftMeta: safeMap(progress.practiceDraftMeta),
      rubyTrail: plainObject(progress.rubyTrail) ? clone(progress.rubyTrail) : null,
      customPath: plainObject(progress.customPath) ? clone(progress.customPath) : null,
      path: cleanText(progress.path, 120),
      notes
    },
    drafts,
    recent,
    resume: {
      last: normalizeResumeRecord(resume.last),
      bySurface
    }
  };
}

/** Read the saved tab/browser ledger. Corrupt, old, or blocked storage gives a fresh ledger. */
export function readLearnerState(storage) {
  try {
    const target = storage === undefined ? globalThis.localStorage : storage;
    const raw = target?.getItem?.(LEARNER_STATE_KEY);
    if (!raw) return emptyLearnerState();
    return normalizeLearnerState(JSON.parse(raw));
  } catch {
    return emptyLearnerState();
  }
}

/** Save the whole ledger. Returns false when storage is full or blocked. */
function writeNormalizedLearnerState(storage, normalized, { now = new Date().toISOString() } = {}) {
  try {
    if (!storage?.setItem) return false;
    normalized.updatedAt = atText(now, normalized.updatedAt);
    storage.setItem(LEARNER_STATE_KEY, JSON.stringify(normalized));
    return true;
  } catch {
    return false;
  }
}

export function writeLearnerState(storage, state, options = {}) {
  return writeNormalizedLearnerState(storage, normalizeLearnerState(state), options);
}

function pushRecent(state, item) {
  const next = normalizeRecentItem(item);
  if (!next) return;
  state.recent = [next, ...state.recent.filter(entry =>
    !(entry.kind === next.kind && entry.targetId === next.targetId && entry.surface === next.surface)
  )].sort((a, b) => String(b.at || '').localeCompare(String(a.at || ''))).slice(0, RECENT_LIMIT);
}

function setResume(state, record) {
  const next = normalizeResumeRecord(record);
  if (!next) return;
  state.resume.bySurface[next.surface] = next;
  state.resume.last = next;
}

function defaultHref(surface, targetId, language = '') {
  const encoded = encodeURIComponent(targetId);
  const query = language ? `&language=${encodeURIComponent(language)}` : '';
  if (surface === 'learn') return `./learn.html?lesson=${encoded}${query}`;
  if (surface === 'practice') return `./problems-v2.html?p=${encoded}${query}`;
  if (surface === 'playground') return `./index.html${language ? `?language=${encodeURIComponent(language)}` : ''}`;
  if (surface === 'trail') return `./problem-trails.html?trail=${encoded}`;
  if (surface === 'books') return `./book-studio.html?book=${encoded}`;
  return './index.html';
}

function touchLesson(state, event) {
  const lessonId = cleanId(event.targetId);
  if (!lessonId) return;
  const existing = state.progress.lessons[lessonId];
  const surfaces = normalizeSurfaces([...(existing?.surfaces || []), event.surface]);
  state.progress.lessons[lessonId] = normalizeLesson({
    lessonId,
    language: event.language || existing?.language || '',
    completedAt: existing?.completedAt || event.at,
    eventId: existing?.eventId || event.id,
    surfaces,
    keys: existing?.keys || []
  }, lessonId);
  const record = {
    surface: 'learn',
    kind: 'lesson',
    targetId: lessonId,
    title: cleanText(event.meta?.title, 160),
    language: state.progress.lessons[lessonId].language,
    view: 'lesson',
    href: defaultHref('learn', lessonId, state.progress.lessons[lessonId].language),
    at: event.at
  };
  setResume(state, record);
  pushRecent(state, { ...record, kind: 'lesson', surface: 'learn' });
}

function touchProblem(state, event) {
  const rawKey = cleanText(event.targetId || event.meta?.key, 240);
  const slug = cleanId(rawKey.replace(/:harder$/, ''));
  if (!slug) return;
  const variant = event.variant === true || rawKey.endsWith(':harder') || event.meta?.variant === true;
  const key = slug + (variant ? ':harder' : '');
  const existing = state.progress.problems[key];
  const runs = Number.isFinite(Number(event.runs))
    ? Math.max(0, Math.floor(Number(event.runs)))
    : Math.max(existing?.runs || 0, 0);
  state.progress.problems[key] = normalizeProblem({
    key,
    slug,
    variant,
    passed: Boolean(existing?.passed || event.passed === true),
    runs: Math.max(existing?.runs || 0, runs),
    at: existing?.at && existing.at > event.at ? existing.at : event.at,
    language: event.language || existing?.language || '',
    surfaces: normalizeSurfaces([...(existing?.surfaces || []), event.surface])
  }, key);
  const record = {
    surface: 'practice',
    kind: 'problem',
    targetId: slug,
    title: cleanText(event.meta?.title, 160),
    language: state.progress.problems[key].language,
    view: 'problem',
    href: defaultHref('practice', slug, state.progress.problems[key].language) + (variant ? '&variant=harder' : ''),
    at: event.at
  };
  setResume(state, record);
  pushRecent(state, { ...record, kind: 'problem', surface: 'practice' });
}

function touchTrail(state, event) {
  const trailKey = cleanText(event.targetId, 240);
  if (!trailKey) return;
  const existing = state.progress.trails[trailKey];
  state.progress.trails[trailKey] = normalizeTrail({
    trailKey,
    done: true,
    at: existing?.at || event.at,
    source: existing?.source || event.surface
  }, trailKey);
  const record = {
    surface: event.surface === 'learn' ? 'learn' : 'trail',
    kind: 'trail',
    targetId: trailKey,
    title: cleanText(event.meta?.title, 160),
    href: defaultHref('trail', trailKey),
    at: event.at
  };
  setResume(state, record);
  pushRecent(state, { ...record, kind: 'trail', surface: record.surface });
}

function touchBook(state, event) {
  const bookId = cleanId(event.targetId);
  const sectionId = cleanId(event.meta?.sectionId || event.meta?.chapterId || event.meta?.checkpointId);
  if (!bookId) return;
  const current = plainObject(state.progress.books[bookId]) || {};
  const chapters = new Set((Array.isArray(current.completedChapters) ? current.completedChapters : []).filter(item => typeof item === 'string'));
  const checkpoints = new Set((Array.isArray(current.completedCheckpoints) ? current.completedCheckpoints : []).filter(item => typeof item === 'string'));
  if (sectionId && event.kind === 'book.chapter') chapters.add(sectionId);
  if (sectionId && event.kind === 'book.checkpoint') checkpoints.add(sectionId);
  state.progress.books[bookId] = {
    ...current,
    completedChapters: [...chapters],
    completedCheckpoints: [...checkpoints],
    lastChapterId: event.kind === 'book.chapter' && sectionId ? sectionId : (current.lastChapterId || ''),
    updatedAt: event.at
  };
  const record = {
    surface: 'books',
    kind: 'book',
    targetId: bookId,
    title: cleanText(event.meta?.title, 160),
    href: defaultHref('books', bookId),
    at: event.at
  };
  setResume(state, record);
  pushRecent(state, { ...record, kind: 'book', surface: 'books' });
}

function touchDraft(state, event) {
  const key = cleanText(event.meta?.key || event.targetId, 300);
  if (!key) return;
  const existing = state.drafts[key];
  const draft = normalizeDraft({
    key,
    surface: event.surface === 'app' ? 'playground' : event.surface,
    targetId: event.targetId || key,
    language: event.language || existing?.language || '',
    code: typeof event.meta?.code === 'string' ? event.meta.code : (existing?.code ?? ''),
    cursor: event.meta?.cursor ?? existing?.cursor ?? null,
    lastRun: event.meta?.lastRun ?? existing?.lastRun ?? null,
    updatedAt: event.at
  }, key);
  if (draft) {
    state.drafts[key] = draft;
    pushRecent(state, {
      kind: 'draft',
      targetId: key,
      surface: draft.surface,
      title: cleanText(event.meta?.title, 160) || draft.targetId || key,
      language: draft.language,
      at: event.at,
      href: draft.surface === 'practice'
        ? defaultHref('practice', draft.targetId, draft.language)
        : defaultHref(draft.surface, draft.targetId, draft.language)
    });
  }
}

function applyEvent(current, event = {}, { now = new Date().toISOString() } = {}) {
  const id = cleanId(event.id, 240);
  if (!id) return { state: current, applied: false, reason: 'missing-id' };
  if (Object.hasOwn(current.activity, id)) return { state: current, applied: false, reason: 'duplicate' };
  const kind = cleanText(event.kind, 48);
  if (!EVENT_KINDS.test(kind)) return { state: current, applied: false, reason: 'missing-kind' };
  const at = atText(event.at, atText(now));
  const surface = surfaceName(event.surface);
  const language = cleanText(event.language, 40);
  const targetId = cleanText(String(event.targetId ?? event.lessonId ?? event.problemSlug ?? event.slug ?? ''), 240);
  const record = {
    id,
    kind,
    surface,
    targetId,
    at,
    ...(language ? { language } : {}),
    ...(typeof event.passed === 'boolean' ? { passed: event.passed } : {}),
    ...(Number.isFinite(Number(event.runs)) ? { runs: Math.max(0, Math.floor(Number(event.runs))) } : {}),
    ...(event.variant === true ? { variant: true } : {}),
    ...(plainObject(event.meta) ? { meta: clone(event.meta) } : {})
  };
  current.activity[id] = record;

  if (kind === 'lesson.complete') touchLesson(current, record);
  else if (kind === 'problem.attempt') touchProblem(current, record);
  else if (kind === 'trail.complete') touchTrail(current, record);
  else if (kind === 'book.chapter' || kind === 'book.checkpoint') touchBook(current, record);
  else if (kind === 'draft.save') touchDraft(current, record);
  else if (kind === 'visit' || kind === 'open') {
    const recent = {
      kind: kind === 'visit' ? 'visit' : 'open',
      targetId,
      surface,
      title: cleanText(event.meta?.title, 160),
      language,
      at,
      href: cleanText(event.meta?.href, 300) || (targetId ? defaultHref(surface, targetId, language) : '')
    };
    pushRecent(current, recent);
  }

  current.updatedAt = at;
  return { state: current, applied: true };
}

/**
 * Apply one event to a copy of the ledger. Duplicate event IDs do nothing.
 * Returns {state, applied, reason?}. The input state is not mutated.
 */
export function recordEvent(state, event = {}, options = {}) {
  return applyEvent(normalizeLearnerState(state), event, options);
}

/**
 * Internal fast path for migration and storage updates. The caller must pass a
 * freshly normalized ledger and must not reuse the input object.
 */
export function recordEventInPlace(state, event = {}, options = {}) {
  return applyEvent(state, event, options);
}

export function recordLessonCompletion(state, event = {}, options = {}) {
  const lessonId = cleanId(event.lessonId || event.targetId || '');
  if (!lessonId) return { state: normalizeLearnerState(state), applied: false, reason: 'missing-target' };
  return recordEvent(state, {
    ...event,
    id: event.eventId || `lesson:${lessonId}`,
    kind: 'lesson.complete',
    surface: event.surface || 'learn',
    targetId: lessonId
  }, options);
}

export function recordProblemAttempt(state, event = {}, options = {}) {
  const slug = cleanId(String(event.slug || event.targetId || '').replace(/:harder$/, ''));
  if (!slug) return { state: normalizeLearnerState(state), applied: false, reason: 'missing-target' };
  const variant = event.variant === true;
  const at = atText(event.at, atText(options.now));
  return recordEvent(state, {
    ...event,
    id: event.eventId || `problem:${slug}${variant ? ':harder' : ''}:${at}`,
    kind: 'problem.attempt',
    surface: event.surface || 'practice',
    targetId: slug + (variant ? ':harder' : ''),
    meta: { ...(plainObject(event.meta) || {}), variant }
  }, options);
}

export function recordTrailCompletion(state, event = {}, options = {}) {
  const trailKey = cleanId(event.trailKey || event.targetId || '');
  if (!trailKey) return { state: normalizeLearnerState(state), applied: false, reason: 'missing-target' };
  return recordEvent(state, {
    ...event,
    id: event.eventId || `trail:${trailKey}`,
    kind: 'trail.complete',
    surface: event.surface || 'trail',
    targetId: trailKey
  }, options);
}

const RUBY_TRAIL_PREFIX = 'ruby-trail:';

function rubyTrailDone(value) {
  const done = {};
  for (const [key, flag] of Object.entries(plainObject(value) || {})) {
    if (flag === true || flag === 1 || flag === 'true') done[String(key)] = true;
  }
  return done;
}

/**
 * Ruby Trail page adapter: read `{done, notes}` from the shared ledger.
 * Legacy done flags copied by migration and new `trail.complete` credits
 * (`ruby-trail:<track>:<index>`) both count.
 */
export function rubyTrailState(state) {
  const progress = normalizeLearnerState(state).progress;
  const done = rubyTrailDone(progress.rubyTrail?.done);
  for (const [trailKey, record] of Object.entries(progress.trails || {})) {
    if (!trailKey.startsWith(RUBY_TRAIL_PREFIX) || !record?.done) continue;
    done[trailKey.slice(RUBY_TRAIL_PREFIX.length)] = true;
  }
  return {
    done,
    notes: typeof progress.rubyTrail?.notes === 'string' ? progress.rubyTrail.notes : ''
  };
}

/**
 * Ruby Trail page adapter: save `{done, notes}` into the shared ledger.
 * Each new done key records one `trail.complete` event with a stable id; the
 * old key is never written. Returns false when storage is full or blocked.
 */
export function saveRubyTrailState(storage, saved = {}, { now = new Date().toISOString() } = {}) {
  let state = readLearnerState(storage);
  const done = rubyTrailDone(saved?.done);
  const notes = typeof saved?.notes === 'string' ? saved.notes : '';
  for (const key of Object.keys(done)) {
    const trailKey = RUBY_TRAIL_PREFIX + key;
    if (state.progress.trails[trailKey]?.done) continue;
    const result = recordTrailCompletion(state, {
      eventId: `ruby-trail:complete:${key}`,
      trailKey,
      surface: 'trail',
      at: now
    }, { now });
    if (result.applied) state = result.state;
  }
  state.progress.rubyTrail = { ...(plainObject(state.progress.rubyTrail) || {}), done, notes };
  return writeLearnerState(storage, state, { now });
}

/**
 * Store one 2.0 learning-evidence event in the same ledger and activity map.
 * The caller supplies a stable id (or eventId) and meta; this wrapper only
 * fixes the kind so evidence never creates a second storage key or credit row.
 */
export function recordLearningEvidenceEvent(state, event = {}, options = {}) {
  const payload = event && typeof event === 'object' ? event : {};
  return recordEvent(state, {
    ...payload,
    id: payload.id || payload.eventId,
    kind: 'learning.evidence'
  }, options);
}

/** Insert or replace one draft in a copy of the ledger. */
export function saveDraft(state, draft = {}, { now = new Date().toISOString() } = {}) {
  const next = normalizeLearnerState(state);
  const key = cleanText(draft.key || draft.targetId, 300);
  if (!key) return next;
  next.drafts[key] = normalizeDraft({
    ...draft,
    key,
    updatedAt: atText(draft.updatedAt, atText(now))
  }, key);
  next.updatedAt = atText(now, next.updatedAt);
  return next;
}

export function getDraft(state, key) {
  const normalized = normalizeLearnerState(state);
  const draft = normalized.drafts[String(key ?? '')];
  return draft ? { ...draft, cursor: draft.cursor ? { ...draft.cursor } : null, lastRun: clone(draft.lastRun), meta: clone(draft.meta) } : null;
}

/** Read/write one event through storage. */
export function updateLearnerState(storage, event, options = {}) {
  const current = readLearnerState(storage);
  const result = recordEventInPlace(current, event, options);
  if (!result.applied) return { ...result, saved: false };
  const saved = writeNormalizedLearnerState(storage, result.state, options);
  return { ...result, saved };
}

export function completedLessonIds(state) {
  return Object.keys(normalizeLearnerState(state).progress.lessons).sort();
}

export function solvedProblemKeys(state) {
  const progress = normalizeLearnerState(state).progress;
  return Object.values(progress.problems).filter(item => item.passed).map(item => item.key).sort();
}

export function completionSummary(state) {
  const normalized = normalizeLearnerState(state);
  const lessons = Object.values(normalized.progress.lessons);
  const problems = Object.values(normalized.progress.problems).filter(item => item.passed);
  const trails = Object.values(normalized.progress.trails).filter(item => item.done);
  return {
    uniqueEvents: Object.keys(normalized.activity).length,
    lessons: lessons.length,
    problems: problems.length,
    trails: trails.length,
    credits: lessons.length + problems.length + trails.length,
    xp: normalized.progress.xp
  };
}

/**
 * Read the same completion records from every surface. A lesson completion is
 * one record no matter which surface recorded it first.
 */
export function surfaceProgress(state, surface = 'app') {
  const normalized = normalizeLearnerState(state);
  const home = surfaceName(surface);
  const lessons = completedLessonIds(normalized);
  const problems = solvedProblemKeys(normalized);
  const trails = Object.values(normalized.progress.trails).filter(item => item.done).map(item => item.trailKey).sort();
  return {
    surface: home,
    lessons,
    lessonCount: lessons.length,
    problems,
    problemCount: problems.length,
    trails,
    trailCount: trails.length,
    summary: completionSummary(normalized)
  };
}

export function resumeFor(state, surface = '') {
  const normalized = normalizeLearnerState(state);
  const home = surface ? surfaceName(surface) : '';
  const record = home ? normalized.resume.bySurface[home] : normalized.resume.last;
  return record ? { ...record } : null;
}

export function recentItems(state, limit = 10) {
  const normalized = normalizeLearnerState(state);
  const count = Math.max(0, Math.min(RECENT_LIMIT, Math.floor(Number(limit) || 10)));
  return normalized.recent.slice(0, count).map(item => ({ ...item }));
}

function hrefForLesson(lessonId, language) {
  return defaultHref('learn', lessonId, language);
}

function lessonChoice(lesson, state, reason) {
  const id = cleanText(lesson?.id || lesson?.lessonId, 160);
  if (!id) return null;
  const language = cleanText(lesson?.language, 40);
  return {
    kind: 'lesson',
    id,
    targetId: id,
    surface: 'learn',
    title: cleanText(lesson?.title, 160) || id,
    language,
    href: hrefForLesson(id, language),
    reason
  };
}

/**
 * One "continue" query. Prefer the named surface resume, else the last resume,
 * else the first unfinished lesson in the supplied order.
 */
export function continueLearning(state, { surface = '', lessons = [], context = {} } = {}) {
  const normalized = normalizeLearnerState(state);
  const ordered = Array.isArray(lessons) ? lessons : [];
  const byId = new Map(ordered.map(lesson => [String(lesson?.id ?? lesson?.lessonId ?? ''), lesson]));
  const resume = (surface ? normalized.resume.bySurface[surfaceName(surface)] : null) || normalized.resume.last;
  if (resume) {
    const lessonDraft = resume.kind === 'lesson' ? byId.get(resume.targetId) : null;
    return {
      kind: resume.kind,
      id: resume.targetId,
      targetId: resume.targetId,
      surface: resume.surface,
      title: cleanText(resume.title, 160) || cleanText(lessonDraft?.title, 160) || resume.targetId,
      language: resume.language,
      href: resume.href || (resume.kind === 'lesson' ? hrefForLesson(resume.targetId, resume.language) : ''),
      reason: resume.kind === 'lesson' ? 'Continue the lesson you started.' : 'Continue where you left off.'
    };
  }
  const currentLessonId = cleanText(context.lessonId, 160);
  if (currentLessonId && byId.has(currentLessonId) && !normalized.progress.lessons[currentLessonId]) {
    const choice = lessonChoice(byId.get(currentLessonId), normalized, 'Continue this lesson.');
    if (choice) return choice;
  }
  const nextLesson = ordered.find(lesson => !normalized.progress.lessons[String(lesson?.id ?? lesson?.lessonId ?? '')]);
  if (nextLesson) {
    const choice = lessonChoice(nextLesson, normalized, 'Start the next lesson.');
    if (choice) return choice;
  }
  if (ordered.length) {
    const choice = lessonChoice(ordered[0], normalized, 'Review the first lesson.');
    if (choice) return choice;
  }
  return {
    kind: 'playground',
    id: 'playground',
    targetId: 'playground',
    surface: 'playground',
    title: 'Open the Playground',
    language: cleanText(context.language, 40),
    href: './index.html',
    reason: 'Start with a short program in the Playground.'
  };
}

/**
 * One next step for the current surface and item. Deterministic; never reads DOM.
 */
export function nextStepFor(state, {
  surface = 'playground',
  context = {},
  lessons = [],
  problems = [],
  trails = []
} = {}) {
  const normalized = normalizeLearnerState(state);
  const home = surfaceName(surface);
  const orderedLessons = Array.isArray(lessons) ? lessons : [];
  const orderedProblems = Array.isArray(problems) ? problems : [];

  if (home === 'learn') {
    const wanted = cleanText(context.lessonId, 160);
    if (wanted) {
      if (!normalized.progress.lessons[wanted]) {
        const lesson = orderedLessons.find(item => String(item?.id ?? item?.lessonId ?? '') === wanted) || { id: wanted };
        return lessonChoice(lesson, normalized, 'Finish this lesson.');
      }
      const problem = orderedProblems.find(item => !normalized.progress.problems[String(item?.slug ?? item?.id ?? '')]?.passed);
      if (problem) {
        const slug = cleanText(problem.slug || problem.id, 160);
        return {
          kind: 'problem', id: slug, targetId: slug, surface: 'practice',
          title: cleanText(problem.title, 160) || slug, language: cleanText(context.language, 40),
          href: defaultHref('practice', slug, cleanText(context.language, 40)),
          reason: 'Practice the problem for this lesson.'
        };
      }
    }
    const next = orderedLessons.find(lesson => !normalized.progress.lessons[String(lesson?.id ?? lesson?.lessonId ?? '')]);
    if (next) return lessonChoice(next, normalized, 'Start the next lesson.');
    if (orderedLessons.length) return lessonChoice(orderedLessons[0], normalized, 'Review the lessons.');
    return continueLearning(normalized, { surface: 'learn', lessons: orderedLessons, context });
  }

  if (home === 'practice') {
    const currentSlug = cleanText(context.problemSlug || context.slug || context.problem, 160);
    const currentKey = currentSlug + (context.variant === true || context.variant === 'harder' ? ':harder' : '');
    if (currentSlug) {
      const attempt = normalized.progress.problems[currentKey] || normalized.progress.problems[currentSlug];
      if (!attempt?.passed) {
        return {
          kind: 'problem', id: currentSlug, targetId: currentSlug, surface: 'practice',
          title: cleanText(context.title, 160) || currentSlug, language: cleanText(context.language, 40),
          href: defaultHref('practice', currentSlug, cleanText(context.language, 40)) + (currentKey.endsWith(':harder') ? '&variant=harder' : ''),
          reason: 'Retry this problem.'
        };
      }
    }
    const nextProblem = orderedProblems.find(item => !normalized.progress.problems[String(item?.slug ?? item?.id ?? '')]?.passed);
    if (nextProblem) {
      const slug = cleanText(nextProblem.slug || nextProblem.id, 160);
      return {
        kind: 'problem', id: slug, targetId: slug, surface: 'practice',
        title: cleanText(nextProblem.title, 160) || slug, language: cleanText(context.language, 40),
        href: defaultHref('practice', slug, cleanText(context.language, 40)),
        reason: 'Try the next unsolved problem.'
      };
    }
    const resume = normalized.resume.bySurface.practice;
    if (resume) return {
      kind: resume.kind, id: resume.targetId, targetId: resume.targetId, surface: 'practice',
      title: resume.title || resume.targetId, language: resume.language, view: resume.view,
      href: resume.href, reason: 'Continue the last problem.'
    };
    return continueLearning(normalized, { surface: 'learn', lessons: orderedLessons, context });
  }

  if (home === 'trail') {
    const orderedTrails = Array.isArray(trails) ? trails : [];
    const wanted = cleanText(context.trailId, 160);
    if (wanted && normalized.progress.trails[wanted]?.done === true) {
      const nextTrail = orderedTrails.find(item => !normalized.progress.trails[String(item?.id ?? '')]?.done);
      if (nextTrail) {
        const id = cleanText(nextTrail.id, 160);
        return {
          kind: 'trail', id, targetId: id, surface: 'trail',
          title: cleanText(nextTrail.title, 160) || id,
          href: cleanText(nextTrail.href, 300) || defaultHref('trail', id),
          reason: 'Start the next trail.'
        };
      }
    } else if (wanted) {
      return {
        kind: 'trail', id: wanted, targetId: wanted, surface: 'trail',
        title: cleanText(context.title, 160) || wanted,
        href: cleanText(context.href, 300) || defaultHref('trail', wanted),
        reason: 'Continue this trail.'
      };
    }
    const next = orderedTrails.find(item => !normalized.progress.trails[String(item?.id ?? '')]?.done);
    if (next) {
      const id = cleanText(next.id, 160);
      return {
        kind: 'trail', id, targetId: id, surface: 'trail',
        title: cleanText(next.title, 160) || id,
        href: cleanText(next.href, 300) || defaultHref('trail', id),
        reason: 'Open the next trail.'
      };
    }
    return continueLearning(normalized, { surface: 'learn', lessons: orderedLessons, context });
  }

  if (home === 'playground') {
    const drafts = Object.values(normalized.drafts)
      .filter(draft => draft.surface === 'playground')
      .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
    const draft = drafts[0];
    const language = cleanText(context.language, 40) || draft?.language || normalized.resume.bySurface.playground?.language || '';
    if (draft || language) {
      return {
        kind: 'draft',
        id: draft?.key || 'playground',
        targetId: draft?.targetId || 'playground',
        surface: 'playground',
        title: draft?.targetId ? `Continue ${draft.targetId} in the Playground` : 'Open the Playground',
        language,
        href: draft?.key && draft.key.startsWith('playground:')
          ? `./index.html?language=${encodeURIComponent(draft.targetId || language || 'javascript')}&view=code`
          : defaultHref('playground', 'playground', language),
        reason: draft ? 'Continue your last Playground draft.' : 'Choose a language and run a first program.'
      };
    }
    return continueLearning(normalized, { surface: 'learn', lessons: orderedLessons, context });
  }

  return continueLearning(normalized, { surface: home, lessons: orderedLessons, context });
}
