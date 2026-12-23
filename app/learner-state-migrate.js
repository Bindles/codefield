// Additive migration from existing Codefield progress keys into the U03 ledger.
//
// Old keys are read, never changed or deleted. Running migration again is
// idempotent: stable legacy event IDs dedupe completions, and newer ledger
// values are kept. Book Studio books and workspace files stay in their own
// stores (progress, file identity, backup cards own those).

import {
  LEARNER_STATE_KEY,
  emptyLearnerState,
  normalizeLearnerState,
  readLearnerState,
  recordEventInPlace,
  saveDraft,
  getDraft,
  writeLearnerState
} from './learner-state.js';
import { readDraft } from './practice-drafts.js';

export const LEGACY_KEYS = Object.freeze({
  learn: 'codefield.learn.v1',
  practice: 'codefield.practice.v1',
  practiceLast: 'codefield.practice.last.v1',
  practiceVisited: 'codefield.practice.visited.v1',
  practiceAchievements: 'codefield.practice.achievements.v1',
  practicePath: 'codefield.path',
  practiceCustomPath: 'codefield.practice.customPath.v1',
  recall: 'codefield.recall.v2',
  recallLegacy: 'codefield.recall.v1',
  learningLab: 'codefield.learninglab.v1',
  studyBoard: 'codefield.studyboard.v1',
  books: 'codefield.books.progress.v1',
  rubyTrail: 'codefield.ruby-trail.v1',
  bookmarks: 'codefield.trails.bookmarks',
  trailLabs: 'codefield.trails.labs',
  trailsView: 'codefield.trails.view',
  workspace: 'codefield.workspace.v2',
  workspaceDraft: 'codefield.workspace.v2.draft',
  notebook: 'codefield.notebook.v1',
  bugHunts: 'codefield.bughunts.v1'
});

const TRAIL_CHECK_PREFIX = 'codefield.trails.check.';

function plain(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : null;
}

function iso(value, fallback = '') {
  if (typeof value !== 'string' || !value.trim()) return fallback;
  const time = Date.parse(value);
  return Number.isFinite(time) ? new Date(time).toISOString() : fallback;
}

function clone(value) {
  if (value === undefined) return undefined;
  try { return JSON.parse(JSON.stringify(value)); }
  catch { return null; }
}

export function readLegacyStorage(storage) {
  const entries = {};
  const errors = [];
  if (!storage) return { entries, errors };
  const keys = new Set(Object.values(LEGACY_KEYS));
  try {
    const length = Number(storage.length);
    if (Number.isInteger(length) && typeof storage.key === 'function') {
      for (let index = 0; index < length; index += 1) {
        const key = storage.key(index);
        if (typeof key === 'string' && key.startsWith(TRAIL_CHECK_PREFIX)) keys.add(key);
      }
    }
  } catch {
    errors.push('Could not list storage keys.');
  }
  for (const key of keys) {
    let raw;
    try { raw = storage.getItem(key); } catch { errors.push(`Could not read ${key}.`); continue; }
    if (raw === null || raw === undefined || raw === '') continue;
    if (key === LEGACY_KEYS.practicePath) {
      entries[key] = raw;
      continue;
    }
    try { entries[key] = JSON.parse(raw); }
    catch { errors.push(`Could not read ${key}.`); }
  }
  if (entries[LEGACY_KEYS.recallLegacy] && !entries[LEGACY_KEYS.recall]) {
    entries[LEGACY_KEYS.recall] = entries[LEGACY_KEYS.recallLegacy];
  }
  if (entries[LEGACY_KEYS.recallLegacy] && entries[LEGACY_KEYS.recall] !== entries[LEGACY_KEYS.recallLegacy]) {
    // Keep the v1 value available for a later backup/card even though v2 wins.
    entries[LEGACY_KEYS.recall + ':legacy'] = entries[LEGACY_KEYS.recallLegacy];
  }
  return { entries, errors };
}

function parseLessonKey(key) {
  const text = String(key ?? '');
  const parts = text.split(':');
  const id = parts[0] || '';
  let language = '';
  let course = false;
  for (const part of parts.slice(1)) {
    if (part === 'course') course = true;
    else if (part && !language) language = part;
  }
  return { id, language, course };
}

function addRecent(state, item) {
  if (!item) return;
  const index = (state.recent || []).findIndex(entry =>
    entry.kind === item.kind && entry.targetId === item.targetId && entry.surface === item.surface
  );
  if (index >= 0) {
    const existing = state.recent[index];
    if (String(item.at || '') <= String(existing.at || '')) return;
    state.recent.splice(index, 1);
  }
  state.recent = [item, ...(state.recent || [])].slice(0, 30);
}

function sortRecent(state) {
  state.recent.sort((a, b) => String(b.at || '').localeCompare(String(a.at || '')));
}

function applyLegacyResume(state, record, replace) {
  if (!record || !record.targetId) return;
  if (replace) {
    state.resume.bySurface[record.surface] = record;
    state.resume.last = record;
    return;
  }
  setResume(state, record);
}

function setResume(state, record) {
  if (!record || !record.targetId) return;
  const current = state.resume.bySurface[record.surface];
  let next = record;
  if (current) {
    const incomingAt = String(record.at || '');
    const currentAt = String(current.at || '');
    if (current.targetId === record.targetId) {
      const known = Object.fromEntries(Object.entries(record).filter(([, value]) => value !== '' && value !== null && value !== undefined));
      next = {
        ...current,
        ...known,
        title: record.title || current.title,
        at: incomingAt > currentAt ? incomingAt : currentAt
      };
    } else if (incomingAt && incomingAt >= currentAt) {
      next = record;
    } else {
      return;
    }
  }
  state.resume.bySurface[record.surface] = next;
  const last = state.resume.last;
  if (!last) state.resume.last = next;
  else if (last.surface === next.surface && last.targetId === next.targetId) state.resume.last = next;
  else if (String(next.at || '') > String(last.at || '')) state.resume.last = next;
}

function fillMap(target, source) {
  if (!plain(source)) return;
  for (const [key, value] of Object.entries(source)) {
    if (key === '__proto__' || key === 'constructor' || key === 'prototype') continue;
    if (!Object.hasOwn(target, key)) target[key] = clone(value);
  }
}

function addDraft(state, key, draft) {
  if (!key || state.drafts[key]) return;
  state.drafts[key] = draft;
}

function stable(value) {
  if (Array.isArray(value)) return value.map(stable);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.keys(value).sort().map(key => [key, stable(value[key])]));
  }
  return value;
}

function matter(value) {
  return JSON.stringify(stable(value));
}

function migrateLearn(state, raw, now) {
  const source = plain(raw);
  if (!source) return;
  const completed = plain(source.completed) || {};
  for (const [key, stamp] of Object.entries(completed)) {
    if (!key) continue;
    const parsed = parseLessonKey(key);
    if (!parsed.id) continue;
    const at = iso(typeof stamp === 'string' ? stamp : '', now);
    const result = recordEventInPlace(state, {
      id: `legacy:learn:complete:${key}`,
      kind: 'lesson.complete',
      surface: 'learn',
      targetId: parsed.id,
      language: parsed.language,
      at,
      meta: { sourceKey: key, course: parsed.course }
    }, { now });
    const lesson = state.progress.lessons[parsed.id];
    if (lesson && !lesson.keys.includes(key)) lesson.keys.push(key);
    if (result.applied) {
      addRecent(state, {
        kind: 'lesson', targetId: parsed.id, surface: 'learn', title: parsed.id,
        language: parsed.language, at, href: `./learn.html?lesson=${encodeURIComponent(parsed.id)}${parsed.language ? `&language=${parsed.language}` : ''}`
      });
      setResume(state, {
        surface: 'learn', kind: 'lesson', targetId: parsed.id, title: parsed.id,
        language: parsed.language, view: 'lesson', at,
        href: `./learn.html?lesson=${encodeURIComponent(parsed.id)}${parsed.language ? `&language=${parsed.language}` : ''}`
      });
    }
  }
  for (const [key, code] of Object.entries(plain(source.drafts) || {})) {
    if (typeof code !== 'string') continue;
    const parsed = parseLessonKey(key);
    addDraft(state, `learn:${key}`, {
      key: `learn:${key}`, surface: 'learn', targetId: key, language: parsed.language,
      code, cursor: null, lastRun: null, updatedAt: '', sourceKey: LEGACY_KEYS.learn
    });
  }
  if (!state.progress.rustlingsLabMigrated) {
    fillMap(state.progress.labs, source.labs);
    fillMap(state.progress.answers, source.retrievals);
    fillMap(state.progress.awards, source.awards);
    if (!plain(state.progress.momentum) && plain(source.momentum)) state.progress.momentum = clone(source.momentum);
    if (Number.isFinite(Number(source.xp))) state.progress.xp = Math.max(state.progress.xp, Math.max(0, Number(source.xp)));
    if (Number.isFinite(Number(source.combo))) state.progress.combo = Math.max(state.progress.combo, Math.max(0, Math.floor(Number(source.combo))));
    if (Number.isFinite(Number(source.bestCombo))) state.progress.bestCombo = Math.max(state.progress.bestCombo, Math.max(0, Math.floor(Number(source.bestCombo))));
    state.progress.rustlingsLabMigrated = true;
  }
  if (typeof source.lastId === 'string' && source.lastId) {
    const parsed = parseLessonKey(source.lastId);
    setResume(state, {
      surface: 'learn', kind: 'lesson', targetId: parsed.id,
      title: '', language: parsed.language, view: 'lesson', at: now,
      href: `./learn.html?lesson=${encodeURIComponent(parsed.id)}${parsed.language ? `&language=${parsed.language}` : ''}`
    });
    addRecent(state, {
      kind: 'lesson', targetId: parsed.id, surface: 'learn', title: '',
      language: parsed.language, at: '', href: `./learn.html?lesson=${encodeURIComponent(parsed.id)}${parsed.language ? `&language=${parsed.language}` : ''}`
    });
  }
}

function migratePractice(state, raw, now, { replaceResume = false } = {}) {
  const source = plain(raw);
  if (!source) return;
  const attempts = plain(source.attempts) || {};
  for (const [key, attempt] of Object.entries(attempts)) {
    const data = plain(attempt) || {};
    if (!key) continue;
    const at = iso(data.at, now);
    const result = recordEventInPlace(state, {
      id: `legacy:practice:attempt:${key}`,
      kind: 'problem.attempt',
      surface: 'practice',
      targetId: key,
      passed: data.passed === true,
      runs: Number.isFinite(Number(data.runs)) ? Number(data.runs) : 0,
      at,
      meta: { key, variant: key.endsWith(':harder') }
    }, { now });
    if (result.applied) {
      const slug = key.replace(/:harder$/, '');
      const variant = key.endsWith(':harder');
      addRecent(state, {
        kind: 'problem', targetId: slug, surface: 'practice', title: '', language: '',
        at, href: `./problems-v2.html?p=${encodeURIComponent(slug)}${variant ? '&variant=harder' : ''}`
      });
      setResume(state, {
        surface: 'practice', kind: 'problem', targetId: slug, title: '', language: '',
        view: 'problem', at, href: `./problems-v2.html?p=${encodeURIComponent(slug)}${variant ? '&variant=harder' : ''}`
      });
    }
  }
  const drafts = plain(source.drafts) || {};
  for (const key of Object.keys(drafts)) {
    const draft = readDraft(source, key);
    if (!draft) continue;
    addDraft(state, `practice:${key}`, {
      key: `practice:${key}`, surface: 'practice', targetId: key, language: '',
      code: draft.code, cursor: draft.cursor, lastRun: draft.lastRun,
      updatedAt: iso(draft.lastRun?.at, ''), sourceKey: LEGACY_KEYS.practice
    });
  }
  fillMap(state.progress.practiceDraftMeta, source.draftMeta);
  // Solutions are saved approaches; keep existing ledger items first.
  if (Array.isArray(source.solutions)) {
    const seen = new Set((state.progress.solutions || []).map(item => plain(item)?.id || matter(item)));
    for (const item of source.solutions) {
      const key = plain(item)?.id || matter(item);
      if (seen.has(key)) continue;
      seen.add(key);
      state.progress.solutions.push(clone(item));
    }
  }
  fillMap(state.progress.practiceVisited, source.visited);
  fillMap(state.progress.achievements, source.achievements);
  if (plain(source.last) && source.last.slug) {
    const last = source.last;
    const slug = String(last.slug);
    const language = typeof last.language === 'string' ? last.language : '';
    const view = last.stage === 'code' ? 'problem' : 'learn';
    const record = {
      surface: 'practice', kind: 'problem', targetId: slug,
      title: typeof last.title === 'string' ? last.title : '',
      language, view, at: '',
      href: `./problems-v2.html?p=${encodeURIComponent(slug)}${language ? `&language=${encodeURIComponent(language)}` : ''}${view === 'problem' ? '&mode=problem' : ''}`
    };
    applyLegacyResume(state, record, replaceResume);
    addRecent(state, { ...record, kind: 'problem' });
  }
}

function mergeBooks(target, source) {
  const books = plain(source);
  if (!books) return;
  for (const [bookId, raw] of Object.entries(books)) {
    if (!bookId) continue;
    const book = plain(raw);
    if (!book) continue;
    const existing = plain(target[bookId]) || {};
    // A ledger book record wins as a whole; unioning legacy arrays would
    // resurrect chapters or checkpoints the learner later unchecked.
    if (Object.keys(existing).length) {
      target[bookId] = existing;
      continue;
    }
    target[bookId] = {
      ...clone(book),
      completedChapters: [...new Set(Array.isArray(book.completedChapters) ? book.completedChapters : [])],
      completedCheckpoints: [...new Set(Array.isArray(book.completedCheckpoints) ? book.completedCheckpoints : [])],
      lastChapterId: book.lastChapterId || '',
      updatedAt: book.updatedAt || ''
    };
  }
}

const BUG_HUNT_PREFIX = 'bug-hunt:';

function bugHuntKey(packId) {
  const id = typeof packId === 'string' ? packId.trim() : '';
  return id ? BUG_HUNT_PREFIX + id : '';
}

function migrateBugHunts(state, raw, now) {
  const source = plain(raw);
  if (!source) return;
  const diagnosis = plain(source.diagnosis) || {};
  for (const [packId, code] of Object.entries(plain(source.drafts) || {})) {
    const id = bugHuntKey(packId);
    if (!id || typeof code !== 'string' || state.drafts[id]) continue;
    const meta = typeof diagnosis[packId] === 'string' && diagnosis[packId].trim()
      ? { diagnosis: diagnosis[packId].trim() }
      : undefined;
    state.drafts[id] = {
      key: id, surface: 'app', targetId: String(packId).trim(), language: '',
      code, cursor: null, lastRun: null, updatedAt: '',
      sourceKey: LEGACY_KEYS.bugHunts, ...(meta ? { meta } : {})
    };
  }
  for (const [packId, solve] of Object.entries(plain(source.solved) || {})) {
    const id = bugHuntKey(packId);
    if (!id) continue;
    const data = plain(solve) || {};
    const at = iso(data.at, now);
    const matched = data.diagnosisMatched === true;
    const result = recordEventInPlace(state, {
      id: `legacy:bug-hunt:solve:${String(packId).trim()}`,
      kind: 'lab.complete', surface: 'app', targetId: String(packId).trim(),
      passed: true, at, meta: { diagnosisMatched: matched }
    }, { now });
    if (state.progress.labs[id]?.passed === true) continue;
    state.progress.labs[id] = {
      passed: true,
      at,
      diagnosisMatched: Boolean(matched || result.applied && data.diagnosisMatched === true)
    };
  }
}

function migrateRemaining(state, entries, now) {
  let progress = state.progress;
  const get = key => entries[key];

  const visited = plain(get(LEGACY_KEYS.practiceVisited));
  if (visited) {
    fillMap(progress.practiceVisited, visited);
    for (const [slug, stamp] of Object.entries(visited)) {
      if (!slug) continue;
      addRecent(state, {
        kind: 'visit', targetId: slug, surface: 'practice', title: '', language: '',
        at: iso(stamp, ''), href: `./problems-v2.html?p=${encodeURIComponent(slug)}`
      });
    }
  }
  const achievements = plain(get(LEGACY_KEYS.practiceAchievements));
  fillMap(progress.achievements, achievements);
  const customPath = plain(get(LEGACY_KEYS.practiceCustomPath));
  if (customPath && !progress.customPath) progress.customPath = clone(customPath);
  if (typeof get(LEGACY_KEYS.practicePath) === 'string' && !progress.path) progress.path = get(LEGACY_KEYS.practicePath);

  mergeBooks(progress.books, get(LEGACY_KEYS.books));

  const rubyTrail = plain(get(LEGACY_KEYS.rubyTrail));
  if (rubyTrail) {
    if (!progress.rubyTrail) progress.rubyTrail = clone(rubyTrail);
    for (const [key, done] of Object.entries(plain(rubyTrail.done) || {})) {
      if (!done || !key) continue;
      recordEventInPlace(state, {
        id: `legacy:ruby-trail:${key}`, kind: 'trail.complete', surface: 'trail',
        targetId: `ruby-trail:${key}`, at: now
      }, { now });
      progress = state.progress;
    }
  }

  const hasTrailLegacy = Array.isArray(get(LEGACY_KEYS.bookmarks))
    || Boolean(plain(get(LEGACY_KEYS.trailLabs)))
    || Boolean(plain(get(LEGACY_KEYS.trailsView)))
    || Object.keys(entries).some(key => key.startsWith(TRAIL_CHECK_PREFIX));
  if (!progress.problemTrailsMigrated && hasTrailLegacy) {
    if (Array.isArray(get(LEGACY_KEYS.bookmarks))) {
      const bookmarks = new Set(progress.bookmarks.map(item => matter(item)));
      for (const item of get(LEGACY_KEYS.bookmarks)) {
        const key = matter(item);
        if (!bookmarks.has(key)) { bookmarks.add(key); progress.bookmarks.push(clone(item)); }
      }
    }
    fillMap(progress.trailLabs, get(LEGACY_KEYS.trailLabs));
    fillMap(progress.trailsView, get(LEGACY_KEYS.trailsView));
    for (const [key, value] of Object.entries(entries)) {
      if (!key.startsWith(TRAIL_CHECK_PREFIX)) continue;
      const id = key.slice(TRAIL_CHECK_PREFIX.length);
      if (id && !Object.hasOwn(progress.trailChecks, id)) progress.trailChecks[id] = clone(value);
    }
    progress.problemTrailsMigrated = true;
  }

  const recall = plain(entries[LEGACY_KEYS.recall]);
  if (recall && !progress.recall) progress.recall = clone(recall);
  const lab = plain(get(LEGACY_KEYS.learningLab));
  if (lab && !progress.learningLab) progress.learningLab = clone(lab);
  const board = plain(get(LEGACY_KEYS.studyBoard));
  if (board && !progress.studyBoard) progress.studyBoard = clone(board);

  const workspace = plain(get(LEGACY_KEYS.workspace));
  if (workspace) {
    if (!progress.workspace) progress.workspace = clone(workspace);
    for (const [language, code] of Object.entries(plain(workspace.code) || {})) {
      if (typeof code !== 'string') continue;
      addDraft(state, `playground:${language}`, {
        key: `playground:${language}`, surface: 'playground', targetId: language,
        language, code, cursor: null, lastRun: null, updatedAt: '', sourceKey: LEGACY_KEYS.workspace
      });
    }
    if (!state.resume.bySurface.playground && typeof workspace.language === 'string' && workspace.language) {
      const href = `./index.html?language=${encodeURIComponent(workspace.language)}&view=code`;
      setResume(state, {
        surface: 'playground', kind: 'draft', targetId: 'playground',
        title: '', language: workspace.language, view: 'code', at: '', href
      });
    }
  }
  const workspaceDraft = plain(get(LEGACY_KEYS.workspaceDraft));
  if (workspaceDraft) {
    if (!progress.workspaceDraft) progress.workspaceDraft = clone(workspaceDraft);
    const language = typeof workspaceDraft.language === 'string' ? workspaceDraft.language : '';
    if (language && typeof workspaceDraft.code === 'string') {
      state.drafts[`playground:${language}`] = {
        key: `playground:${language}`, surface: 'playground', targetId: language,
        language, code: workspaceDraft.code, cursor: null, lastRun: null,
        updatedAt: '', sourceKey: LEGACY_KEYS.workspaceDraft
      };
    }
  }

  for (const [title, code] of Object.entries(plain(get(LEGACY_KEYS.notebook)) || {})) {
    if (typeof code !== 'string' || !title) continue;
    addDraft(state, `notebook:${title}`, {
      key: `notebook:${title}`, surface: 'app', targetId: title, language: '',
      code, cursor: null, lastRun: null, updatedAt: '', sourceKey: LEGACY_KEYS.notebook
    });
  }
}

/**
 * Pure migration over parsed legacy entries.
 * Returns {state, changed, migratedKeys}.
 */
export function migrateLegacyEntries(entries = {}, { state = emptyLearnerState(), now = new Date().toISOString() } = {}) {
  const before = normalizeLearnerState(state);
  const source = plain(entries) || {};
  if (!Object.keys(source).length) return { state: before, changed: false, migratedKeys: [] };
  const next = normalizeLearnerState(before);
  const baselineResume = clone(before.resume);
  const replacePracticeResume = !baselineResume.bySurface.practice;
  const migratedKeys = [];
  if (plain(source[LEGACY_KEYS.learn])) { migrateLearn(next, source[LEGACY_KEYS.learn], now); migratedKeys.push(LEGACY_KEYS.learn); }
  if (plain(source[LEGACY_KEYS.practice])) { migratePractice(next, source[LEGACY_KEYS.practice], now, { replaceResume: replacePracticeResume }); migratedKeys.push(LEGACY_KEYS.practice); }
  if (plain(source[LEGACY_KEYS.bugHunts])) { migrateBugHunts(next, source[LEGACY_KEYS.bugHunts], now); migratedKeys.push(LEGACY_KEYS.bugHunts); }
  if (plain(source[LEGACY_KEYS.practiceLast])) {
    const last = plain(source[LEGACY_KEYS.practiceLast]);
    if (last?.slug) {
      const slug = String(last.slug);
      const language = typeof last.language === 'string' ? last.language : '';
      const view = last.stage === 'code' ? 'problem' : 'learn';
      const record = {
        surface: 'practice', kind: 'problem', targetId: slug,
        title: typeof last.title === 'string' ? last.title : '', language, view, at: '',
        href: `./problems-v2.html?p=${encodeURIComponent(slug)}${language ? `&language=${encodeURIComponent(language)}` : ''}${view === 'problem' ? '&mode=problem' : ''}`
      };
      applyLegacyResume(next, record, replacePracticeResume);
      addRecent(next, { ...record, kind: 'problem' });
    }
    migratedKeys.push(LEGACY_KEYS.practiceLast);
  }
  migrateRemaining(next, source, now);
  for (const [surface, record] of Object.entries(baselineResume.bySurface || {})) {
    next.resume.bySurface[surface] = clone(record);
  }
  if (baselineResume.last) next.resume.last = clone(baselineResume.last);
  for (const key of Object.keys(source)) {
    if (!migratedKeys.includes(key) && key !== LEGACY_KEYS.practiceLast) migratedKeys.push(key);
  }
  sortRecent(next);
  const normalized = normalizeLearnerState(next);
  const changed = matter(before) !== matter(normalized);
  if (changed) normalized.updatedAt = iso(now, normalized.updatedAt);
  return { state: normalized, changed, migratedKeys: migratedKeys.filter(key => source[key] !== undefined || key.startsWith(TRAIL_CHECK_PREFIX)) };
}

/** Read legacy keys, merge them into the ledger, and optionally save. */
export function migrateLearnerState(storage, { state, now = new Date().toISOString(), write = true } = {}) {
  const current = state === undefined ? readLearnerState(storage) : normalizeLearnerState(state);
  const { entries, errors } = readLegacyStorage(storage);
  const result = migrateLegacyEntries(entries, { state: current, now });
  let saved = false;
  if (write && result.changed) saved = writeLearnerState(storage, result.state, { now });
  return { ...result, saved, errors };
}

/** Save one Bug Hunt draft (and optional diagnosis text) in the U03 ledger. */
export function saveBugHuntDraft(storage, { packId = '', code = '', diagnosis, title = '', language = '', now = new Date().toISOString() } = {}) {
  const key = bugHuntKey(packId);
  if (!key || typeof code !== 'string') return false;
  migrateLearnerState(storage, { write: true, now });
  const state = readLearnerState(storage);
  const existing = getDraft(state, key);
  const meta = {
    ...(existing?.meta || {}),
    ...(title ? { title } : {}),
    ...(language ? { language } : {}),
    ...(typeof diagnosis === 'string' ? { diagnosis } : {})
  };
  const next = saveDraft(state, {
    key, surface: 'app', targetId: String(packId).trim(), language,
    code, updatedAt: now, ...(Object.keys(meta).length ? { meta } : {})
  }, { now });
  return writeLearnerState(storage, next, { now });
}

/** Record one Bug Hunt solve. A repeated solve keeps the first credit. */
export function recordBugHuntSolve(storage, { packId = '', title = '', language = '', diagnosisMatched = false, now = new Date().toISOString() } = {}) {
  const key = bugHuntKey(packId);
  if (!key) return { applied: false, reason: 'missing-id', saved: false };
  migrateLearnerState(storage, { write: true, now });
  const state = readLearnerState(storage);
  const existing = plain(state.progress.labs[key]);
  if (existing?.passed === true) {
    if (diagnosisMatched && existing.diagnosisMatched !== true) {
      state.progress.labs[key] = { ...existing, diagnosisMatched: true };
      const saved = writeLearnerState(storage, state, { now });
      return { applied: false, reason: 'duplicate', saved, solved: true };
    }
    return { applied: false, reason: 'duplicate', saved: false, solved: true };
  }
  const result = recordEventInPlace(state, {
    id: `${key}:solve`, kind: 'lab.complete', surface: 'app', targetId: String(packId).trim(),
    passed: true, language, at: now, meta: { title, diagnosisMatched }
  }, { now });
  if (!result.applied) return { applied: false, reason: result.reason, saved: false, solved: Boolean(existing?.passed) };
  state.progress.labs[key] = { passed: true, at: now, diagnosisMatched: Boolean(diagnosisMatched) };
  const saved = writeLearnerState(storage, state, { now });
  return { applied: true, saved, solved: true };
}

/** Read the Learning Paths view from the migrated U03 learner ledger. */
export function learningPathsSnapshot(storage, { now = new Date().toISOString() } = {}) {
  const migrated = migrateLearnerState(storage, { write: true, now });
  const state = migrated.changed && !migrated.saved ? migrated.state : readLearnerState(storage);
  const attempts = {};
  for (const [key, problem] of Object.entries(state.progress.problems || {})) {
    if (!problem) continue;
    attempts[key] = {
      passed: problem.passed === true,
      runs: problem.runs || 0,
      at: problem.at || '',
      language: problem.language || ''
    };
  }
  const completed = {};
  for (const [id, lesson] of Object.entries(state.progress.lessons || {})) {
    if (!lesson) continue;
    completed[id] = lesson.completedAt || '';
  }
  return {
    attempts,
    solutions: Array.isArray(state.progress.solutions) ? clone(state.progress.solutions) : [],
    learnProgress: { completed },
    recall: state.progress.recall || null
  };
}

/** Read the Problem Trails view from the migrated U03 learner ledger. */
export function problemTrailsSnapshot(storage, { now = new Date().toISOString() } = {}) {
  let state = readLearnerState(storage);
  if (!state.progress.problemTrailsMigrated) {
    const migrated = migrateLearnerState(storage, { write: true, now });
    state = migrated.changed && !migrated.saved ? migrated.state : readLearnerState(storage);
  }
  const progress = state.progress || {};
  const attempts = {};
  for (const [key, attempt] of Object.entries(progress.problems || {})) {
    if (!attempt) continue;
    attempts[key] = {
      passed: attempt.passed === true,
      runs: attempt.runs || 0,
      at: attempt.at || '',
      language: attempt.language || ''
    };
  }
  const drafts = {};
  for (const key of Object.keys(state.drafts || {})) {
    if (key.startsWith('practice:')) drafts[key.slice('practice:'.length)] = true;
  }
  const resume = state.resume?.bySurface?.practice || null;
  const last = resume?.targetId ? {
    slug: resume.targetId,
    title: resume.title || '',
    language: resume.language || '',
    stage: resume.view === 'problem' ? 'code' : ''
  } : {};
  return clone({
    attempts,
    drafts,
    visited: progress.practiceVisited || {},
    achievements: progress.achievements || {},
    bookmarks: progress.bookmarks || [],
    trailLabs: progress.trailLabs || {},
    trailsView: progress.trailsView || {},
    trailChecks: progress.trailChecks || {},
    last
  });
}

/** Save Problem Trails state into the U03 ledger; old trail keys are never written. */
export function updateProblemTrailsState(storage, patch = {}, { now = new Date().toISOString() } = {}) {
  if (!storage?.setItem) return false;
  let state = readLearnerState(storage);
  if (!state.progress.problemTrailsMigrated) {
    const migrated = migrateLearnerState(storage, { write: true, now });
    state = migrated.changed && !migrated.saved ? migrated.state : readLearnerState(storage);
  }
  const progress = state.progress;
  if (patch && typeof patch === 'object') {
    if (Object.hasOwn(patch, 'bookmarks')) progress.bookmarks = Array.isArray(patch.bookmarks) ? clone(patch.bookmarks) : [];
    if (plain(patch.trailLabs)) progress.trailLabs = clone(patch.trailLabs);
    if (plain(patch.trailsView)) progress.trailsView = clone(patch.trailsView);
    if (plain(patch.trailChecks)) progress.trailChecks = { ...progress.trailChecks, ...clone(patch.trailChecks) };
  }
  progress.problemTrailsMigrated = true;
  return writeLearnerState(storage, state, { now });
}

/** Read Rustlings lab state from the migrated U03 ledger. */
export function rustlingsLabSnapshot(storage, { now = new Date().toISOString() } = {}) {
  const current = readLearnerState(storage);
  const migrated = migrateLearnerState(storage, { state: current, write: true, now });
  const state = migrated.changed && !migrated.saved ? migrated.state : readLearnerState(storage);
  const progress = state.progress || {};
  return clone({
    momentum: plain(progress.momentum),
    labs: progress.labs || {},
    retrievals: progress.answers || {},
    awards: progress.awards || {},
    xp: progress.xp || 0,
    combo: progress.combo || 0,
    bestCombo: progress.bestCombo || 0
  });
}

/** Write Rustlings lab state into the U03 ledger; the old Learn key stays read-only. */
export function updateRustlingsLabState(storage, patch = {}, { now = new Date().toISOString() } = {}) {
  const current = readLearnerState(storage);
  const migrated = migrateLearnerState(storage, { state: current, write: true, now });
  const state = migrated.changed && !migrated.saved ? migrated.state : readLearnerState(storage);
  const progress = state.progress;
  if (plain(patch.momentum)) progress.momentum = clone(patch.momentum);
  if (plain(patch.labs)) progress.labs = clone(patch.labs);
  if (plain(patch.retrievals)) progress.answers = clone(patch.retrievals);
  if (plain(patch.awards)) progress.awards = clone(patch.awards);
  if (Number.isFinite(Number(patch.xp))) progress.xp = Math.max(0, Number(patch.xp));
  if (Number.isFinite(Number(patch.combo))) progress.combo = Math.max(0, Math.floor(Number(patch.combo)));
  if (Number.isFinite(Number(patch.bestCombo))) progress.bestCombo = Math.max(0, Math.floor(Number(patch.bestCombo)));
  return writeLearnerState(storage, state, { now });
}

/** Read the Learn progress snapshot (completed, drafts, resume) from the U03 ledger. */
export function learnProgressSnapshot(storage, { now = new Date().toISOString() } = {}) {
  const current = readLearnerState(storage);
  const migrated = migrateLearnerState(storage, { state: current, write: true, now });
  const state = migrated.changed && !migrated.saved ? migrated.state : readLearnerState(storage);
  const catalog = learnCatalogSnapshot(storage, { now });
  const drafts = {};
  for (const [key, draft] of Object.entries(state.drafts || {})) {
    if (!key.startsWith('learn:') || !draft || typeof draft.code !== 'string') continue;
    drafts[key.slice(6)] = draft.code;
  }
  const touchedAt = {};
  for (const [id, lesson] of Object.entries(state.progress?.lessons || {})) {
    if (lesson?.completedAt) touchedAt[id] = lesson.completedAt;
  }
  return { ...catalog, drafts, touchedAt };
}

/** Save one Learn draft in the U03 ledger; the old Learn key stays read-only. */
export function saveLearnDraft(storage, key, code, { now = new Date().toISOString() } = {}) {
  if (!key || typeof code !== 'string') return false;
  const current = readLearnerState(storage);
  const migrated = migrateLearnerState(storage, { state: current, write: true, now });
  const state = migrated.changed && !migrated.saved ? migrated.state : readLearnerState(storage);
  const next = saveDraft(state, {
    key: `learn:${key}`, surface: 'learn', targetId: String(key), code, updatedAt: now
  }, { now });
  return writeLearnerState(storage, next, { now });
}

/** Save the active Learn lesson resume record in the U03 ledger. */
export function saveLearnResume(storage, lessonId, { language = '', now = new Date().toISOString() } = {}) {
  if (!lessonId) return false;
  const current = readLearnerState(storage);
  const migrated = migrateLearnerState(storage, { state: current, write: true, now });
  const state = migrated.changed && !migrated.saved ? migrated.state : readLearnerState(storage);
  const record = {
    surface: 'learn', kind: 'lesson', targetId: String(lessonId), title: '', language: String(language || ''),
    view: 'lesson', href: `./learn.html?lesson=${encodeURIComponent(lessonId)}${language ? `&language=${encodeURIComponent(language)}` : ''}`, at: now
  };
  state.resume ||= { last: null, bySurface: {} };
  state.resume.bySurface ||= {};
  state.resume.bySurface.learn = record;
  state.resume.last = record;
  return writeLearnerState(storage, state, { now });
}

/** Read Learn catalog state from the migrated U03 ledger. */
export function learnCatalogSnapshot(storage, { now = new Date().toISOString() } = {}) {
  const current = readLearnerState(storage);
  const migrated = migrateLearnerState(storage, { state: current, write: true, now });
  const state = migrated.changed && !migrated.saved ? migrated.state : readLearnerState(storage);
  const progress = state.progress || {};
  const completed = {};
  for (const [id, lesson] of Object.entries(progress.lessons || {})) {
    if (!lesson) continue;
    completed[id] = lesson.completedAt || '';
    for (const key of lesson.keys || []) if (key) completed[key] = lesson.completedAt || '';
  }
  return clone({
    lastId: state.resume?.bySurface?.learn?.targetId || '',
    completed,
    progress: {
      completed,
      xp: progress.xp || 0,
      combo: progress.combo || 0,
      labs: progress.labs || {}
    }
  });
}

export function needsMigration(storage) {
  try {
    if (storage?.getItem?.(LEARNER_STATE_KEY)) return false;
    return Object.keys(readLegacyStorage(storage).entries).length > 0;
  } catch {
    return false;
  }
}
