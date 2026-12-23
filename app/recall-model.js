// Recall model and unified memory ledger.
//
// The learning content already contains a retrieval question in almost every
// lesson and tutorial. This module turns those questions into a small,
// local-first memory deck: capture an answer, schedule the card, and let the
// learner rate how the recall felt. It deliberately borrows the simplest
// useful parts of SM-2 rather than an opaque "AI remembers for you" service.
//
// Checkpoints, bug hunts and failed practice cases write to the same state.
// They become "open" cards: the learner retrieves the idea first, then reveals
// the reference and rates the recall like any other card.
//
// No DOM and no browser storage live here. The UI and persistence wrap this.

import {evidenceRank, getConcept} from './learning-graph.js';
import {recordLearningEvidence} from './learning-evidence.js';
import {readLearnerState, writeLearnerState} from './learner-state.js';

export const RECALL_VERSION = 2;
export const RECALL_STORAGE_KEY = 'codefield.recall.v2';
export const RECALL_LEGACY_STORAGE_KEY = 'codefield.recall.v1';
export const RECALL_SESSION_LIMIT = 5;
export const RECALL_UPDATED_EVENT = 'codefield:recall-updated';
export const MINUTE_MS = 60 * 1000;
export const MAX_EVIDENCE = 300;
export const RECALL_REVIEW_LOG_LIMIT = 300;

export const RECALL_RATINGS = Object.freeze([
  {id: 'again', label: 'Again', quality: 1, interval: '10m', blurb: 'Bring it back soon'},
  {id: 'hard', label: 'Hard', quality: 3, interval: '1d', blurb: 'I had to work for it'},
  {id: 'good', label: 'Good', quality: 4, interval: '2d', blurb: 'Solid recall'},
  {id: 'easy', label: 'Easy', quality: 5, interval: '4d', blurb: 'Already automatic'}
]);

// Stored state cards keep their original four kinds. Derived cards may use
// the wider 2.0 kind list below.
export const LEDGER_KINDS = Object.freeze(['quiz', 'checkpoint', 'bug', 'problem']);
export const RECALL_CARD_KINDS = Object.freeze([
  'quiz', 'predict', 'next-step', 'spot-bug', 'write', 'explain',
  'checkpoint', 'bug', 'problem'
]);
export const RECALL_CARD_KIND_LABELS = Object.freeze({
  predict: 'PREDICTION RECALL',
  'next-step': 'NEXT-STEP RECALL',
  'spot-bug': 'BUG RECALL',
  write: 'WRITE-FROM-MEMORY RECALL',
  explain: 'EXPLANATION RECALL',
  checkpoint: 'CHECKPOINT RECALL',
  bug: 'BUG RECALL',
  problem: 'PRACTICE RECALL'
});
const OPEN_KINDS = new Set(['checkpoint', 'bug', 'problem', 'spot-bug', 'write', 'explain']);
const CHOICE_KINDS = new Set(['quiz', 'predict', 'next-step']);
const EVIDENCE_CARD_KINDS = Object.freeze({
  predict: 'predict',
  trace: 'spot-bug',
  debug: 'spot-bug',
  explain: 'explain',
  transfer: 'write'
});
const LEARNING_EVIDENCE_KIND = 'learning.evidence';
const ratingById = new Map(RECALL_RATINGS.map(rating => [rating.id, rating]));
const RESULT_VALUES = new Set(['correct', 'wrong']);
const EVIDENCE_RESULTS = new Set(['pass', 'fail', 'partial']);
const EVIDENCE_KINDS = new Set(['quiz', 'checkpoint', 'bug', 'tests']);

function clamp(value, min, max, fallback = min) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(max, Math.max(min, number));
}

function cleanText(value, limit = 200) {
  return String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, limit);
}

function timestamp(value) {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? Math.round(number) : 0;
}

function integer(value, fallback = 0, min = 0, max = 100000) {
  return Math.round(clamp(value, min, max, fallback));
}

function dateKey(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function normalizeCard(value) {
  const source = value && typeof value === 'object' ? value : {};
  const attempts = integer(source.attempts, 0, 0, 100000);
  const correct = integer(source.correct, 0, 0, attempts);
  const reviewedAt = timestamp(source.reviewedAt);
  const kind = RECALL_CARD_KINDS.includes(source.kind) ? source.kind : 'quiz';
  return {
    kind,
    seen: Boolean(source.seen) || attempts > 0 || reviewedAt > 0,
    attempts,
    correct,
    lastResult: RESULT_VALUES.has(source.lastResult) ? source.lastResult : '',
    lastChoice: source.lastChoice === null || source.lastChoice === undefined
      ? -1
      : integer(source.lastChoice, -1, -1, 100),
    lastSeenAt: timestamp(source.lastSeenAt),
    reviewedAt,
    intervals: integer(source.intervals, 0, 0, 100000),
    intervalMinutes: integer(source.intervalMinutes, 0, 0, 365 * 1440),
    ease: clamp(source.ease, 1.3, 3, 2.5),
    repetitions: integer(source.repetitions, 0, 0, 1000),
    lapses: integer(source.lapses, 0, 0, 100000),
    dueAt: timestamp(source.dueAt),
    lastRating: ratingById.has(source.lastRating) ? source.lastRating : '',
    note: cleanText(source.note, 240),
    prompt: cleanText(source.prompt, 600),
    answerText: cleanText(source.answerText, 900),
    context: cleanText(source.context, 200),
    href: cleanText(source.href, 300),
    language: cleanText(source.language, 30),
    sourceId: cleanText(source.sourceId, 240),
    conceptId: cleanText(source.conceptId, 80),
    fingerprint: cleanText(source.fingerprint, 32)
  };
}

function normalizeEvidence(value) {
  const source = value && typeof value === 'object' ? value : {};
  const kind = EVIDENCE_KINDS.has(source.kind) ? source.kind : '';
  const sourceId = cleanText(source.sourceId, 220);
  if (!kind || !sourceId) return null;
  const at = timestamp(source.at);
  return {
    id: cleanText(source.id, 260) || `${kind}:${sourceId}:${at}`,
    kind,
    sourceId,
    title: cleanText(source.title, 200) || sourceId,
    result: EVIDENCE_RESULTS.has(source.result) ? source.result : 'partial',
    detail: cleanText(source.detail, 700),
    at
  };
}

/** A fresh state is intentionally empty; quiz cards are derived from content. */

/** Normalize untrusted/local data without inventing cards or reviews. */
export function normalizeRecallState(value) {
  const source = value && typeof value === 'object' ? value : {};
  const cards = {};
  const rawCards = source.cards && typeof source.cards === 'object' && !Array.isArray(source.cards) ? source.cards : {};
  for (const [id, raw] of Object.entries(rawCards)) {
    if (typeof id !== 'string' || id.length < 1 || id.length > 220) continue;
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) continue;
    cards[id] = normalizeCard(raw);
  }
  const history = {};
  const rawHistory = source.history && typeof source.history === 'object' && !Array.isArray(source.history) ? source.history : {};
  for (const [key, raw] of Object.entries(rawHistory)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) continue;
    const count = integer(raw, 0, 0, 10000);
    if (count) history[key] = count;
  }
  const evidence = [];
  const seenEvidence = new Set();
  for (const item of Array.isArray(source.evidence) ? source.evidence : []) {
    const normalized = normalizeEvidence(item);
    if (!normalized || seenEvidence.has(normalized.id)) continue;
    seenEvidence.add(normalized.id);
    evidence.push(normalized);
  }
  evidence.sort((a, b) => a.at - b.at);
  const log = [];
  for (const item of Array.isArray(source.log) ? source.log : []) {
    const entry = normalizeReviewEntry(item);
    if (entry) log.push(entry);
  }
  log.sort((a, b) => a.at - b.at);
  return {
    version: RECALL_VERSION,
    cards,
    history,
    evidence: evidence.slice(-MAX_EVIDENCE),
    log: log.slice(-RECALL_REVIEW_LOG_LIMIT)
  };
}

function normalizeReviewEntry(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const cardId = cleanText(value.cardId, 220);
  if (!cardId) return null;
  const at = timestamp(value.at);
  if (!at) return null;
  const result = value.result === 'correct' || value.result === 'wrong' ? value.result : '';
  if (!result) return null;
  return {
    cardId,
    at,
    result,
    rating: ratingById.has(value.rating) ? value.rating : ''
  };
}

function readBoards(storage) {
  if (!storage?.getItem) return {};
  for (const key of [RECALL_STORAGE_KEY, RECALL_LEGACY_STORAGE_KEY]) {
    try {
      const raw = storage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed;
    } catch {
      // Try the next key; a broken store should not block a fresh deck.
    }
  }
  return {};
}

export function loadRecallState(storage) {
  return normalizeRecallState(readBoards(storage));
}

export function saveRecallState(storage, state) {
  if (!storage?.setItem) return false;
  const normalized = normalizeRecallState(state);
  try {
    storage.setItem(RECALL_STORAGE_KEY, JSON.stringify(normalized));
    return true;
  } catch {
    return false;
  }
}

/** Short stable fingerprint of a quiz prompt; ignores spacing and case. */
export function questionFingerprint(value) {
  const text = cleanText(value, 600).toLowerCase();
  if (!text) return '';
  let hash = 0x811c9dc5;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

/** Stable identity for a quiz inside a lesson or tutorial. */
export function recallCardId(lessonId, sectionIndex) {
  const id = cleanText(lessonId, 160);
  const index = Number(sectionIndex);
  if (!id || !Number.isInteger(index) || index < 0) return '';
  return `${id}::q${index}`;
}

function trackMap(tracks) {
  if (tracks instanceof Map) return tracks;
  if (Array.isArray(tracks)) return new Map(tracks.map(track => [track.id, track]));
  return new Map(Object.values(tracks || {}).map(track => [track.id, track]));
}

/**
 * Turn every quiz section into a recall card. Content remains the source of
 * truth; local state only remembers how a learner did on a stable card id.
 */
export function buildRecallCards(lessons = [], tracks = []) {
  const byTrack = trackMap(tracks);
  const cards = [];
  let position = 0;
  for (const lesson of Array.isArray(lessons) ? lessons : []) {
    if (!lesson?.id) continue;
    const track = byTrack.get(lesson.track);
    const sections = Array.isArray(lesson.sections) ? lesson.sections : [];
    sections.forEach((section, index) => {
      if (!section || section.type !== 'quiz') return;
      if (!section.question || !Array.isArray(section.options) || section.options.length < 2) return;
      if (!Number.isInteger(section.answer) || section.answer < 0 || section.answer >= section.options.length) return;
      const id = recallCardId(lesson.id, index);
      if (!id) return;
      const question = cleanText(section.question, 500);
      cards.push({
        id,
        kind: 'quiz',
        lessonId: lesson.id,
        lessonTitle: cleanText(lesson.title, 160) || lesson.id,
        trackId: cleanText(lesson.track, 80),
        trackTitle: cleanText(track?.title || lesson.track, 120),
        language: cleanText(track?.language, 30),
        lessonMinutes: integer(lesson.minutes, 0, 0, 10000),
        sectionIndex: index,
        position,
        question,
        fingerprint: questionFingerprint(question),
        options: section.options.map(option => cleanText(option, 300)),
        answer: section.answer,
        explain: cleanText(section.explain, 600)
      });
      position += 1;
    });
  }
  return cards;
}

/**
 * Keep saved quiz progress attached to the same prompt when lesson sections
 * move. Saved state keeps a prompt fingerprint; a legacy `lessonId::q<N>` card
 * whose fingerprint matches a card elsewhere in the same lesson moves to that
 * card's id, a legacy card without a fingerprint is stamped in place, and a
 * mismatched fingerprint at the same id is detached instead of shown against a
 * different question.
 */
export function reconcileRecallCards(state, cards) {
  const report = {migrated: [], rejected: []};
  if (!state || typeof state !== 'object' || !state.cards || typeof state.cards !== 'object') return report;
  const list = (Array.isArray(cards) ? cards : [])
    .filter(card => card && typeof card.id === 'string' && card.id)
    .map(card => ({
      id: card.id,
      lessonId: cleanText(card.lessonId, 160) || card.id.split('::')[0],
      fingerprint: questionFingerprint(card.question || card.prompt || '')
    }))
    .filter(card => card.fingerprint);
  const byId = new Map(list.map(card => [card.id, card]));
  const byLesson = new Map();
  for (const card of list) {
    if (!byLesson.has(card.lessonId)) byLesson.set(card.lessonId, []);
    byLesson.get(card.lessonId).push(card);
  }
  for (const [id, saved] of Object.entries(state.cards)) {
    if (!saved || typeof saved !== 'object') continue;
    const own = byId.get(id);
    if (!saved.fingerprint) {
      if (own) saved.fingerprint = own.fingerprint;
      continue;
    }
    if (own && own.fingerprint === saved.fingerprint) continue;
    const lessonId = own?.lessonId || cleanText(id.split('::')[0], 160);
    const match = (byLesson.get(lessonId) || []).find(card => card.fingerprint === saved.fingerprint);
    if (match && match.id !== id) {
      if (!state.cards[match.id]) {
        state.cards[match.id] = normalizeCard(saved);
        report.migrated.push({from: id, to: match.id});
      } else {
        report.migrated.push({from: id, to: match.id, merged: true});
      }
      delete state.cards[id];
      continue;
    }
    if (match && match.id === id) continue;
    if (own) {
      report.rejected.push({id, fingerprint: saved.fingerprint});
      delete state.cards[id];
    }
  }
  return report;
}

/**
 * Checkpoint, bug-hunt and failed-test cards live in state rather than in
 * content. They are shaped like quiz cards so one queue and one scheduler can
 * serve both.
 */
export function recallCardKindLabel(kind) {
  return RECALL_CARD_KIND_LABELS[kind] || '';
}

/** Open cards reveal a reference; choice cards need options and a valid answer. */
export function isOpenRecallCard(card = {}) {
  if (!card || typeof card !== 'object') return true;
  if (card.open === true) return true;
  const options = Array.isArray(card.options) ? card.options : [];
  const validChoice = options.length >= 2 && Number.isInteger(card.answer) && card.answer >= 0 && card.answer < options.length;
  if (CHOICE_KINDS.has(card.kind)) return !validChoice;
  return OPEN_KINDS.has(card.kind) || !validChoice;
}

function evidenceCard(activity, event) {
  const meta = event.meta && typeof event.meta === 'object' ? event.meta : {};
  const level = cleanText(meta.level, 30).toLowerCase();
  const kind = EVIDENCE_CARD_KINDS[level];
  if (!kind) return null;
  const result = cleanText(meta.result, 20).toLowerCase();
  if (result !== 'fail' && result !== 'partial') return null;
  const conceptId = cleanText(meta.conceptId, 80);
  const sourceId = cleanText(meta.sourceId || event.targetId, 240);
  if (!conceptId || !sourceId) return null;
  const id = `evidence::${conceptId}::${level}::${sourceId}`;
  if (activity.has(id)) return null;
  const atText = meta.at || event.at || '';
  const atMs = Date.parse(atText);
  const at = Number.isFinite(atMs) ? atMs : 0;
  const concept = getConcept(conceptId);
  const title = concept?.title || cleanText(meta.conceptTitle, 160) || conceptId;
  const detail = cleanText(meta.detail, 700);
  const baseSourceId = sourceId.split('@')[0];
  const explicitLesson = cleanText(meta.lessonId, 160);
  const derivedLesson = explicitLesson || (/^[a-z0-9-]+::/.test(baseSourceId) ? baseSourceId.split('::')[0] : '');
  const lessonId = derivedLesson || concept?.lessonIds?.[0] || '';
  const language = cleanText(meta.language, 30);
  const derivedHref = lessonId
    ? `./learn.html?lesson=${encodeURIComponent(lessonId)}${/^[a-z0-9-]+$/.test(language) ? `&language=${encodeURIComponent(language)}` : ''}`
    : '';
  const prompts = {
    predict: `You did not confirm the prediction for “${title}”. What happens next, and why?`,
    trace: `In “${title}”, which line or state change explains the result?`,
    debug: `A debug check for “${title}” is still open. What is the cause, and what test proves it?`,
    explain: `Explain “${title}” in your own words.`,
    transfer: `Use “${title}” in a new task. What is your first step?`
  };
  const card = {
    id,
    kind,
    lessonId,
    lessonTitle: title,
    trackId: 'evidence',
    trackTitle: 'From learning evidence',
    language: '',
    lessonMinutes: 0,
    sectionIndex: -1,
    position: 0,
    question: prompts[level],
    options: [],
    answer: -1,
    explain: detail,
    answerText: detail || `Revisit “${title}” and write the rule in one sentence.`,
    href: cleanText(meta.href, 300) || derivedHref,
    conceptId,
    sourceId,
    always: true,
    open: true,
    evidenceLevel: level,
    evidenceResult: result,
    evidenceAt: at
  };
  activity.set(id, card);
  return card;
}

/**
 * Checkpoint, bug-hunt, practice and 2.0 evidence cards live in the ledger
 * rather than in content. They are shaped like quiz cards so one queue and one
 * scheduler can serve both.
 *
 * `state` is the recall state. Learning evidence events may arrive on
 * `state.activity`, on `options.learnerState.activity` (the shared learner
 * ledger), or on `options.activity`. Evidence cards are derived only for
 * failed or partial evidence at levels that map to a card kind:
 * predict -> predict, trace/debug -> spot-bug, explain -> explain,
 * transfer -> write. Recognize-level records are skipped.
 */
export function buildLedgerCards(state, options = {}) {
  const cards = [];
  let position = 100000;
  const entries = Object.entries(state?.cards || {})
    .filter(([, card]) => card && OPEN_KINDS.has(card.kind) && card.prompt)
    .sort((a, b) => (a[1].lastSeenAt || 0) - (b[1].lastSeenAt || 0));
  for (const [id, card] of entries) {
    cards.push({
      id,
      kind: card.kind,
      lessonId: '',
      lessonTitle: card.context || (card.kind === 'checkpoint' ? 'Checkpoint' : card.kind === 'bug' ? 'Bug hunt' : 'Practice'),
      trackId: 'ledger',
      trackTitle: card.kind === 'checkpoint' ? 'From your checkpoints' : card.kind === 'bug' ? 'From bug hunts' : 'From practice attempts',
      language: card.language,
      lessonMinutes: 0,
      sectionIndex: -1,
      position: position++,
      question: card.prompt,
      options: [],
      answer: -1,
      explain: card.answerText,
      answerText: card.answerText,
      href: card.href,
      conceptId: card.conceptId || '',
      sourceId: card.sourceId || '',
      always: true,
      open: true
    });
  }

  const events = new Map();
  for (const activity of [state?.activity, state?.learner?.activity, options?.learnerState?.activity, options?.activity]) {
    if (!activity || typeof activity !== 'object') continue;
    for (const [key, event] of Object.entries(activity)) {
      if (!event || event.kind !== LEARNING_EVIDENCE_KIND) continue;
      const eventId = cleanText(event.id || key, 260);
      if (eventId && !events.has(eventId)) events.set(eventId, event);
    }
  }
  const sorted = [...events.values()].sort((a, b) => {
    const atA = Date.parse(a.meta?.at || a.at || '');
    const atB = Date.parse(b.meta?.at || b.at || '');
    return (Number.isFinite(atA) ? atA : 0) - (Number.isFinite(atB) ? atB : 0);
  });
  // A later pass for the same concept at the same or a higher evidence level
  // closes earlier failed/partial cards. The raw evidence stays in the ledger.
  const passes = sorted.map(event => {
    const meta = event.meta && typeof event.meta === 'object' ? event.meta : {};
    if (cleanText(meta.result, 20).toLowerCase() !== 'pass') return null;
    const conceptId = cleanText(meta.conceptId, 80);
    const level = cleanText(meta.level, 30).toLowerCase();
    if (!conceptId || !level) return null;
    const at = Date.parse(meta.at || event.at || '');
    return {conceptId, rank: evidenceRank(level), at: Number.isFinite(at) ? at : 0};
  }).filter(Boolean);
  const superseded = event => {
    const meta = event.meta && typeof event.meta === 'object' ? event.meta : {};
    const conceptId = cleanText(meta.conceptId, 80);
    const level = cleanText(meta.level, 30).toLowerCase();
    const atMs = Date.parse(meta.at || event.at || '');
    const at = Number.isFinite(atMs) ? atMs : 0;
    const rank = evidenceRank(level);
    return passes.some(item => item.conceptId === conceptId && item.rank >= rank && item.at >= at);
  };
  const derived = new Map();
  for (const event of sorted) {
    if (!superseded(event)) evidenceCard(derived, event);
  }
  for (const card of derived.values()) {
    card.position = position++;
    cards.push(card);
  }
  return cards;
}

/** Completed lesson ids across languages, used to seed a first deck. */
export function completedLessonIds(progress = {}) {
  const completed = progress && typeof progress.completed === 'object' && progress.completed ? progress.completed : {};
  return new Set(Object.keys(completed).map(key => String(key).split(':')[0]).filter(Boolean));
}

function ensureCard(state, cardId) {
  if (!state || typeof state !== 'object') return null;
  if (!cardId || typeof cardId !== 'string') return null;
  state.cards ||= {};
  state.version = RECALL_VERSION;
  const existing = state.cards[cardId];
  state.cards[cardId] = normalizeCard(existing);
  return state.cards[cardId];
}

/** Record a quiz answer without changing the review schedule. */
export function recordRecallChoice(state, cardId, choice, correct, now = Date.now(), {fingerprint = ''} = {}) {
  const card = ensureCard(state, cardId);
  if (!card) return null;
  const clean = cleanText(fingerprint, 32);
  if (clean) card.fingerprint = clean;
  const at = timestamp(now) || Date.now();
  card.seen = true;
  card.attempts += 1;
  if (correct) card.correct += 1;
  card.lastResult = correct ? 'correct' : 'wrong';
  card.lastChoice = Number.isInteger(choice) ? choice : -1;
  card.lastSeenAt = at;
  if (!card.reviewedAt) card.dueAt = 0;
  return card;
}

/** Capture an answer from the lesson renderer and persist it immediately. */
export function captureQuizAnswer(storage, cardId, choice, correct, now = Date.now(), options = {}) {
  const state = loadRecallState(storage);
  const card = recordRecallChoice(state, cardId, choice, correct, now, options);
  if (!card) return null;
  const saved = saveRecallState(storage, state);
  return {state, card, saved};
}

const RECALL_EVIDENCE_LEVELS = Object.freeze({
  quiz: 'recognize',
  predict: 'predict',
  'next-step': 'predict',
  trace: 'trace',
  'spot-bug': 'debug',
  debug: 'debug',
  explain: 'explain',
  write: 'build',
  checkpoint: 'build',
  bug: 'debug',
  problem: 'build'
});

/** Convert a Recall answer on a concept card into a shared learning.evidence input. */
export function recallEvidenceInput(card, {result = 'fail', at = new Date().toISOString(), attempt = ''} = {}) {
  if (!card || typeof card !== 'object') return null;
  const conceptId = cleanText(card.conceptId, 80);
  if (!conceptId || !getConcept(conceptId)) return null;
  const kind = cleanText(card.kind, 30).toLowerCase() || 'quiz';
  const level = cleanText(card.evidenceLevel, 30).toLowerCase() || RECALL_EVIDENCE_LEVELS[kind] || '';
  if (!level) return null;
  const outcome = result === 'pass' || result === 'correct' ? 'pass' : result === 'partial' ? 'partial' : 'fail';
  const cardId = cleanText(card.id, 160) || cleanText(card.sourceId, 160);
  if (!cardId) return null;
  const suffix = cleanText(attempt, 60);
  const sourceId = cleanText(`recall:${cardId}:${outcome}${suffix ? `@${suffix}` : ''}`, 240);
  return {
    conceptId,
    level,
    result: outcome,
    source: 'recall',
    sourceId,
    detail: cleanText(`Recall ${kind} ${outcome}${card.question ? `: ${card.question}` : ''}`, 700),
    at
  };
}

/** Record one Recall code-reading answer as learning.evidence in the shared ledger. */
export function recordRecallEvidence(storage, card, {result = 'fail', attempt = '', now = Date.now()} = {}) {
  const at = new Date(timestamp(now) || now).toISOString();
  const input = recallEvidenceInput(card, {result, attempt, at});
  if (!input) return {state: null, applied: false, reason: 'invalid', record: null, evidence: null};
  const state = readLearnerState(storage);
  const recorded = recordLearningEvidence(state, {...input, surface: 'learn'}, {now: at});
  if (recorded.applied) writeLearnerState(storage, recorded.state, {now: at});
  return recorded;
}

export function setRecallNote(state, cardId, note) {
  const card = ensureCard(state, cardId);
  if (!card) return false;
  card.note = cleanText(note, 240);
  return true;
}

/** Append one evidence event to the ledger, newest last, newest bounded. */
export function recordEvidence(state, entry) {
  if (!state || typeof state !== 'object') return null;
  const normalized = normalizeEvidence(entry);
  if (!normalized) return null;
  state.evidence ||= [];
  if (state.evidence.some(item => item.id === normalized.id)) return null;
  state.evidence.push(normalized);
  if (state.evidence.length > MAX_EVIDENCE) state.evidence = state.evidence.slice(-MAX_EVIDENCE);
  state.version = RECALL_VERSION;
  return normalized;
}

function recentEvidence(state, sourceId, result, at, windowMs) {
  return (state.evidence || []).some(item =>
    item.sourceId === sourceId &&
    item.result === result &&
    at - item.at >= 0 &&
    at - item.at < windowMs
  );
}

function ledgerCard(state, id, fields, at) {
  const card = ensureCard(state, id);
  if (!card) return null;
  card.kind = fields.kind;
  card.prompt = cleanText(fields.prompt, 600);
  card.answerText = cleanText(fields.answerText, 900);
  card.context = cleanText(fields.context, 200);
  card.href = cleanText(fields.href, 300);
  card.language = cleanText(fields.language, 30);
  card.seen = true;
  card.attempts += 1;
  if (fields.passed) card.correct += 1;
  card.lastResult = fields.passed ? 'correct' : 'wrong';
  card.lastSeenAt = at;
  card.lastChoice = -1;
  if (!card.reviewedAt) card.dueAt = 0;
  return card;
}

function persistLedger(storage, state, card, entry) {
  const saved = saveRecallState(storage, state);
  return {state, card, entry, saved};
}

/**
 * A checkpoint result is stronger memory evidence than a multiple-choice
 * answer. One card per lesson and language holds the latest attempt.
 */
export function captureCheckpointOutcome(storage, {
  lessonId,
  lessonTitle,
  language = 'javascript',
  prompt = '',
  passed = false,
  detail = '',
  now = Date.now()
} = {}) {
  const id = `checkpoint::${cleanText(lessonId, 160)}::${cleanText(language, 30) || 'javascript'}`;
  if (!cleanText(lessonId, 160)) return null;
  const state = loadRecallState(storage);
  const at = timestamp(now) || Date.now();
  const result = passed ? 'pass' : 'fail';
  if (recentEvidence(state, id, result, at, 20 * MINUTE_MS)) return null;
  const title = cleanText(lessonTitle, 160) || 'Checkpoint';
  const entry = recordEvidence(state, {
    kind: 'checkpoint',
    sourceId: id,
    title,
    result,
    detail: cleanText(detail, 700),
    at
  });
  const card = ledgerCard(state, id, {
    kind: 'checkpoint',
    prompt: passed
      ? `How did you get "${title}" to pass? Say the key step before you look.`
      : `The checkpoint for "${title}" has not passed yet. What is the first thing you would change?`,
    answerText: passed
      ? `You passed this checkpoint${detail ? `: ${detail}` : ''}. Rewrite the key line from memory, then compare it with your draft.`
      : `The last check did not pass${detail ? `: ${detail}` : ''}. Name the mismatch, then edit one line and run it again.`,
    context: title,
    href: `./learn.html?${new URLSearchParams({lesson: lessonId, language})}`,
    language,
    passed
  }, at);
  if (!card) return null;
  return persistLedger(storage, state, card, entry);
}

/**
 * Failed practice cases become one card per problem. The card is about the
 * gap between expected and actual, not about memorising the test input.
 */
export function captureTestOutcome(storage, {
  slug,
  title,
  language = 'javascript',
  passed = false,
  failed = [],
  detail = '',
  now = Date.now()
} = {}) {
  const cleanSlug = cleanText(slug, 160);
  if (!cleanSlug) return null;
  const id = `problem::${cleanSlug}`;
  const state = loadRecallState(storage);
  const at = timestamp(now) || Date.now();
  const result = passed ? 'pass' : 'fail';
  if (recentEvidence(state, id, result, at, 30 * MINUTE_MS)) return null;
  const label = cleanText(title, 160) || cleanSlug;
  const failing = (Array.isArray(failed) ? failed : []).map(item => cleanText(item, 240)).filter(Boolean);
  const summary = cleanText(detail, 700) || failing.slice(0, 2).join(' · ');
  const entry = recordEvidence(state, {
    kind: 'tests',
    sourceId: id,
    title: label,
    result,
    detail: summary,
    at
  });
  const card = ledgerCard(state, id, {
    kind: 'problem',
    prompt: passed
      ? `You passed "${label}". What invariant made the loop correct?`
      : `A published case still fails for "${label}". What has to change, and why?`,
    answerText: passed
      ? `All published examples passed. Describe the invariant or boundary you would reuse on the next problem.${summary ? ` Last run: ${summary}` : ''}`
      : `Failing case: ${summary || 'check the expected and actual values'}. Name the first line where they diverge before editing.`,
    context: label,
    href: `./problems-v2.html?${new URLSearchParams({p: cleanSlug, language, mode: 'problem'})}`,
    language,
    passed
  }, at);
  if (!card) return null;
  return persistLedger(storage, state, card, entry);
}

/** A bug-hunt attempt, including whether the learner named the root cause. */
export function captureBugOutcome(storage, {
  packId,
  title,
  language = 'javascript',
  passed = false,
  diagnosisMatched = false,
  diagnosis = '',
  reference = '',
  now = Date.now()
} = {}) {
  const cleanId = cleanText(packId, 120);
  if (!cleanId) return null;
  const id = `bug::${cleanId}`;
  const state = loadRecallState(storage);
  const at = timestamp(now) || Date.now();
  const result = passed && diagnosisMatched ? 'pass' : passed || diagnosisMatched ? 'partial' : 'fail';
  if (recentEvidence(state, id, result, at, 20 * MINUTE_MS)) return null;
  const label = cleanText(title, 160) || cleanId;
  const entry = recordEvidence(state, {
    kind: 'bug',
    sourceId: id,
    title: label,
    result,
    detail: [passed ? 'tests passed' : 'tests failing', diagnosisMatched ? 'root cause named' : 'root cause not named yet'].join(' · '),
    at
  });
  const card = ledgerCard(state, id, {
    kind: 'bug',
    prompt: `In "${label}", what was the root cause?`,
    answerText: reference || diagnosis || 'Name the misleading line and the rule it broke.',
    context: label,
    href: `./bug-hunt.html?${new URLSearchParams({pack: cleanId})}`,
    language,
    passed: result === 'pass'
  }, at);
  if (!card) return null;
  return persistLedger(storage, state, card, entry);
}

/**
 * Short, humane intervals for code concepts:
 * again: 10 minutes, hard: 1 day, good: 2 days, easy: 4 days.
 * Later reviews grow with the ease factor; a hard card grows gently.
 */
export function reviewRecallCard(state, cardId, ratingId, now = Date.now(), {fingerprint = '', result = ''} = {}) {
  const rating = ratingById.get(ratingId);
  const card = ensureCard(state, cardId);
  if (!rating || !card) return null;
  const clean = cleanText(fingerprint, 32);
  if (clean) card.fingerprint = clean;
  const loggedResult = result === 'correct' || result === 'wrong'
    ? result
    : card.lastResult === 'correct'
      ? 'correct'
      : card.lastResult === 'wrong'
        ? 'wrong'
        : rating.id === 'again' ? 'wrong' : 'correct';
  const at = timestamp(now) || Date.now();
  const quality = rating.quality;
  card.ease = clamp(card.ease + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02)), 1.3, 3);
  let interval;
  if (quality < 3) {
    card.repetitions = 0;
    card.lapses += 1;
    interval = 10;
  } else {
    if (card.repetitions === 0) interval = rating.id === 'easy' ? 5760 : rating.id === 'hard' ? 1440 : 2880;
    else if (card.repetitions === 1) interval = rating.id === 'easy' ? 10080 : rating.id === 'hard' ? 2880 : 5760;
    else interval = Math.round(card.intervalMinutes * card.ease * (rating.id === 'easy' ? 1.3 : rating.id === 'hard' ? 0.8 : 1));
    card.repetitions += 1;
  }
  card.intervalMinutes = integer(interval, 10, 10, 365 * 1440);
  card.intervals += 1;
  card.reviewedAt = at;
  card.lastRating = rating.id;
  card.lastSeenAt = at;
  card.dueAt = at + card.intervalMinutes * MINUTE_MS;
  const key = dateKey(at);
  if (key) {
    state.history ||= {};
    state.history[key] = integer(state.history[key], 0, 0, 10000) + 1;
  }
  state.log ||= [];
  state.log.push({cardId, at, result: loggedResult, rating: rating.id});
  if (state.log.length > RECALL_REVIEW_LOG_LIMIT) state.log = state.log.slice(-RECALL_REVIEW_LOG_LIMIT);
  return card;
}

function availableSet(cards, state, completedIds, scope) {
  const completed = completedIds instanceof Set ? completedIds : new Set(completedIds || []);
  return cards.filter(card => {
    if (scope === 'all') return true;
    if (card.always) return true;
    return Boolean(state.cards[card.id]?.seen) || completed.has(card.lessonId);
  });
}

export function availableRecallCards(state, cards, {completedIds = new Set(), scope = 'completed'} = {}) {
  return availableSet(Array.isArray(cards) ? cards : [], state, completedIds, scope);
}

export function dueRecallCards(state, cards, now = Date.now()) {
  const at = timestamp(now) || Date.now();
  return (Array.isArray(cards) ? cards : [])
    .filter(card => {
      const saved = state.cards?.[card.id];
      return saved?.reviewedAt > 0 && saved.dueAt > 0 && saved.dueAt <= at;
    })
    .sort((a, b) => (state.cards[a.id]?.dueAt || 0) - (state.cards[b.id]?.dueAt || 0) || a.position - b.position);
}

export function newRecallCards(state, cards, {completedIds = new Set(), scope = 'completed', priorityLessonId = ''} = {}) {
  return availableRecallCards(state, cards, {completedIds, scope})
    .filter(card => !state.cards?.[card.id]?.reviewedAt)
    .sort((a, b) => {
      const aWrong = state.cards?.[a.id]?.lastResult === 'wrong' ? 0 : 1;
      const bWrong = state.cards?.[b.id]?.lastResult === 'wrong' ? 0 : 1;
      const aPriority = priorityLessonId && a.lessonId === priorityLessonId ? 0 : 1;
      const bPriority = priorityLessonId && b.lessonId === priorityLessonId ? 0 : 1;
      return aWrong - bWrong || aPriority - bPriority || a.position - b.position;
    });
}

/** Due cards first, then cards whose first review has not happened yet. */
export function recallQueue(state, cards, {completedIds = new Set(), scope = 'completed', priorityLessonId = '', now = Date.now(), limit = RECALL_SESSION_LIMIT} = {}) {
  const safeLimit = Math.max(1, Math.min(20, Number(limit) || RECALL_SESSION_LIMIT));
  const queue = dueRecallCards(state, cards, now).slice(0, safeLimit);
  const seen = new Set(queue.map(card => card.id));
  for (const card of newRecallCards(state, cards, {completedIds, scope, priorityLessonId})) {
    if (queue.length >= safeLimit) break;
    if (!seen.has(card.id)) {
      queue.push(card);
      seen.add(card.id);
    }
  }
  return queue;
}

export function historyDays(state, days = 7, now = Date.now()) {
  const count = Math.max(1, Math.min(30, Number(days) || 7));
  const today = new Date(timestamp(now) || Date.now());
  const result = [];
  for (let offset = count - 1; offset >= 0; offset -= 1) {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - offset, 12, 0, 0, 0);
    const key = dateKey(date.getTime());
    result.push({
      key,
      label: ['S', 'M', 'T', 'W', 'T', 'F', 'S'][date.getDay()],
      count: integer(state.history?.[key], 0, 0, 10000),
      isToday: offset === 0
    });
  }
  return result;
}

export function recallSummary(state, cards, {completedIds = new Set(), scope = 'completed', now = Date.now()} = {}) {
  const available = availableRecallCards(state, cards, {completedIds, scope});
  const due = dueRecallCards(state, cards, now);
  const fresh = newRecallCards(state, cards, {completedIds, scope});
  const nextDueAt = Object.values(state.cards || {})
    .map(card => card.dueAt)
    .filter(at => at > (timestamp(now) || Date.now()))
    .sort((a, b) => a - b)[0] || 0;
  return {
    available: available.length,
    due: due.length,
    new: fresh.length,
    reviewedToday: integer(state.history?.[dateKey(timestamp(now) || Date.now())], 0, 0, 10000),
    nextDueAt,
    history: historyDays(state, 7, now)
  };
}


/** Preview the next interval without touching the learner's card. */
export function previewReviewInterval(state, cardId, ratingId, now = Date.now()) {
  if (!ratingById.has(ratingId)) return 0;
  const source = state?.cards?.[cardId];
  const preview = reviewRecallCard({cards: {preview: normalizeCard(source)}, history: {}}, 'preview', ratingId, now);
  return preview?.intervalMinutes || 0;
}

export function formatRecallInterval(minutes) {
  const value = Math.max(0, Math.round(Number(minutes) || 0));
  if (value < 60) return `${value}m`;
  if (value < 1440) return `${Math.round(value / 60)}h`;
  if (value < 10080) return `${Math.round(value / 1440)}d`;
  if (value < 43200) return `${Math.round(value / 10080)}w`;
  return `${Math.round(value / 43200)}mo`;
}

export function formatNextDue(now, at = 0) {
  const target = timestamp(at);
  const from = timestamp(now) || Date.now();
  if (!target) return 'not scheduled';
  const minutes = Math.round((target - from) / MINUTE_MS);
  if (minutes <= 0) return 'due now';
  if (minutes < 60) return `in ${minutes}m`;
  if (minutes < 1440) return `in ${Math.round(minutes / 60)}h`;
  return `in ${Math.round(minutes / 1440)}d`;
}
