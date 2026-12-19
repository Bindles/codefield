// One Practice/problem loop (C02).
//
// find -> read -> code -> run -> judge -> fix -> next
//
// Pure model and small storage adapters. No DOM and no code evaluation.
// The Practice page owns rendering; this module owns the decisions that must
// stay the same across Practice, Trails, and future surfaces.

import { describeMismatch, successExplanation } from './practice-feedback.js';
import { scorePracticeRun } from './practice-score.js';
import { draftKey, readDraft, writeDraft } from './practice-drafts.js';
import { updateLearnerState } from './learner-state.js';

export const PRACTICE_STAGES = Object.freeze(['find', 'read', 'code', 'run', 'judge', 'fix', 'next']);

export const PRACTICE_SHORTCUTS = Object.freeze({
  run: Object.freeze({command: 'run-examples', key: 'Enter', ctrlOrMeta: true, label: 'Ctrl+Enter' }),
  next: Object.freeze({command: 'next-problem', key: 'N', ctrlOrMeta: false, label: 'N' })
});

/** Move one step through the loop. Unknown events keep the current stage. */
export function nextStage(stage = 'find', event = 'open') {
  const current = PRACTICE_STAGES.includes(stage) ? stage : 'find';
  switch (event) {
    case 'open':
    case 'choose':
      return 'read';
    case 'read':
    case 'code':
      return 'code';
    case 'edit':
      return 'code';
    case 'run':
      return 'run';
    case 'judge':
      return 'judge';
    case 'fail':
    case 'error':
    case 'mismatch':
      return 'fix';
    case 'retry':
      return 'run';
    case 'pass':
    case 'examples-pass':
      return 'next';
    case 'next':
      return 'find';
    default:
      return current;
  }
}

function text(value) {
  return String(value ?? '').trim().toLowerCase();
}

function tagNames(item) {
  return (Array.isArray(item?.tags) ? item.tags : [])
    .map(tag => typeof tag === 'string' ? tag : tag?.slug || tag?.name || '')
    .filter(Boolean)
    .map(text);
}

function draftSlugs(drafts) {
  const source = drafts instanceof Set
    ? [...drafts]
    : Array.isArray(drafts)
      ? drafts
      : drafts && typeof drafts === 'object'
        ? Object.keys(drafts)
        : [];
  const slugs = new Set();
  for (const key of source) {
    const raw = String(key ?? '');
    if (!raw) continue;
    slugs.add(raw);
    slugs.add(raw.split(':')[0]);
  }
  return slugs;
}

function isSolved(attempts, slug) {
  return Boolean(attempts?.[slug]?.passed || attempts?.[slug + ':harder']?.passed);
}

/**
 * Filter problems by query, difficulty, offered language, track, and status.
 * `trackStops` can map a track id to an ordered slug list. Items that carry
 * no language metadata are kept when a language filter is active.
 */
export function filterPracticeProblems({
  items = [],
  query = '',
  difficulty = '',
  language = '',
  track = '',
  status = '',
  trackStops = {},
  attempts = {},
  drafts = []
} = {}) {
  const rows = Array.isArray(items) ? items : [];
  const terms = text(query).split(/[^a-z0-9#]+/).filter(Boolean);
  const wantedDifficulty = text(difficulty);
  const wantedLanguage = text(language);
  const wantedTrack = text(track);
  const wantedStatus = text(status);
  const stops = wantedTrack && Array.isArray(trackStops?.[track])
    ? new Set(trackStops[track])
    : wantedTrack && Array.isArray(trackStops?.[wantedTrack])
      ? new Set(trackStops[wantedTrack])
      : null;
  const withDrafts = draftSlugs(drafts);

  const filtered = rows.filter(item => {
    if (!item || typeof item !== 'object' || !item.slug) return false;
    const slug = String(item.slug);
    if (wantedDifficulty && text(item.difficulty) !== wantedDifficulty) return false;

    if (wantedLanguage) {
      const languages = Array.isArray(item.languages)
        ? item.languages.map(text)
        : item.language
          ? [text(item.language)]
          : null;
      if (languages && !languages.includes(wantedLanguage)) return false;
    }

    if (wantedTrack) {
      const tracks = Array.isArray(item.tracks) ? item.tracks.map(text) : [];
      if (stops && !stops.has(slug)) return false;
      if (!stops && tracks.length && !tracks.includes(wantedTrack)) return false;
    }

    if (wantedStatus) {
      const passed = isSolved(attempts, slug);
      const attempt = attempts?.[slug] || attempts?.[slug + ':harder'] || null;
      const attempted = Boolean(attempt && (Number(attempt.runs) > 0 || attempt.at || attempt.passed));
      const drafted = withDrafts.has(slug) || withDrafts.has(slug + ':harder');
      if ((wantedStatus === 'solved' || wantedStatus === 'passed') && !passed) return false;
      if (wantedStatus === 'unsolved' && passed) return false;
      if (wantedStatus === 'attempted' && (!attempted || passed)) return false;
      if (wantedStatus === 'draft' && !drafted) return false;
      if (wantedStatus === 'new' && (passed || attempted || drafted)) return false;
    }

    if (terms.length) {
      const haystack = [
        slug,
        item.number,
        item.title,
        ...tagNames(item),
        ...(Array.isArray(item.tracks) ? item.tracks : [])
      ].filter(value => value !== undefined && value !== null).join(' ').toLowerCase();
      if (!terms.every(term => haystack.includes(term))) return false;
    }
    return true;
  });

  const filters = {
    query: String(query ?? '').trim(),
    difficulty: String(difficulty ?? '').trim(),
    language: String(language ?? '').trim(),
    track: String(track ?? '').trim(),
    status: String(status ?? '').trim()
  };
  return {items: filtered, total: filtered.length, filters};
}

function firstFailedRow(results) {
  const rows = Array.isArray(results) ? results : [];
  for (let position = 0; position < rows.length; position += 1) {
    const row = rows[position];
    if (!row || typeof row !== 'object') continue;
    if (row.passed === false || row.error || row.skipped === true || row.status === 'error' || row.status === 'exception') {
      return {row, position};
    }
  }
  return null;
}

/**
 * Judge one Practice run. Published examples and external acceptance stay
 * separate: a full example pass never becomes `accepted` without a real
 * external record. The first failed row carries its input, expected and
 * actual values plus the first mismatch sentence.
 */
export function judgePracticeOutcome({
  results = [],
  total = 0,
  stale = false,
  sourceRevision = '',
  currentRevision = '',
  loadError = '',
  external = null,
  problem = null,
  variant = false,
  tests = []
} = {}) {
  const rows = Array.isArray(results) ? results : [];
  const score = scorePracticeRun({
    results: rows,
    total,
    stale,
    sourceRevision,
    currentRevision
  });
  const explanation = successExplanation({score, tests: tests.length ? tests : rows, external, problem, variant});
  const publicExamplesPassed = !loadError && explanation.examplePass;
  const accepted = explanation.externalAcceptance;
  const failed = firstFailedRow(rows);
  let mismatch = null;
  if (failed) {
    const {row, position} = failed;
    let detail = null;
    if (row.passed === false && !row.error) {
      detail = describeMismatch(row.expected, row.actual);
      if (detail.equal) detail = null;
    }
    mismatch = {
      caseNumber: Number.isFinite(Number(row.index)) ? Number(row.index) + 1 : position + 1,
      input: row.input || '',
      expected: row.expected,
      actual: row.actual,
      error: String(row.error || ''),
      skipped: row.skipped === true,
      path: detail?.path || '',
      index: detail?.index ?? null,
      message: detail?.message || (row.error ? String(row.error) : '')
    };
  }

  const stage = score.status === 'stale'
    ? 'run'
    : publicExamplesPassed
      ? 'next'
      : score.status === 'empty' || score.status === 'idle'
        ? 'code'
        : 'fix';
  const retry = publicExamplesPassed
    ? null
    : {
        command: PRACTICE_SHORTCUTS.run.command,
        key: PRACTICE_SHORTCUTS.run.key,
        ctrlOrMeta: PRACTICE_SHORTCUTS.run.ctrlOrMeta,
        label: score.status === 'stale'
          ? 'Run the examples again on the current code.'
          : 'Fix the first mismatch, then press Ctrl+Enter to run examples.',
        focus: score.status === 'stale' ? 'run' : 'editor'
      };
  const next = publicExamplesPassed
    ? {
        command: PRACTICE_SHORTCUTS.next.command,
        key: PRACTICE_SHORTCUTS.next.key,
        label: 'Press N to open the next unsolved problem.'
      }
    : null;

  return {
    stage,
    verdict: loadError ? 'error' : score.status,
    score,
    publicExamplesPassed,
    accepted,
    externalSource: explanation.externalSource,
    remaining: explanation.remaining,
    link: explanation.link,
    linkLabel: explanation.linkLabel,
    nextAction: loadError || score.nextAction,
    firstMismatch: mismatch,
    retry,
    next
  };
}

/** Decide the keyboard action for Practice. Editable targets keep their own keys. */
export function keyboardCommand(event = {}, {
  editable = false,
  resultsVisible = false,
  runAvailable = false,
  canNext = false
} = {}) {
  if (!event || event.defaultPrevented || event.altKey || editable) return '';
  const key = String(event.key || '').toLowerCase();
  if (key === 'enter' && (event.ctrlKey || event.metaKey) && runAvailable) return 'run-examples';
  if (key === 'n' && !event.ctrlKey && !event.metaKey && resultsVisible && canNext) return 'next-problem';
  return '';
}

/** Pick the next unsolved slug in a trail or the current list. */
export function nextUnsolvedSlug({currentSlug = '', items = [], attempts = {}, trailSlugs = null} = {}) {
  const trail = Array.isArray(trailSlugs) ? trailSlugs : null;
  if (trail) {
    const next = trail.find(slug => slug !== currentSlug && !isSolved(attempts, slug));
    if (next) return next;
  }
  const rows = Array.isArray(items) ? items : [];
  const found = rows.find(item => {
    const slug = typeof item === 'string' ? item : item?.slug;
    return slug && slug !== currentSlug && !isSolved(attempts, slug);
  });
  return typeof found === 'string' ? found : found?.slug || '';
}

/**
 * Save a draft into a serialized store, reopen it, and read it back. This is
 * the extension-tab round trip without touching browser storage.
 */
export function roundTripPracticeDraft(rawStore, {
  slug = '',
  language = 'javascript',
  variant = false,
  code = '',
  cursor = {start: 0, end: 0},
  lastRun = null
} = {}) {
  const key = draftKey({slug, language, variant});
  if (!key) return {key: '', store: null, draft: null, written: null};
  let store;
  try {
    store = rawStore && typeof rawStore === 'object'
      ? JSON.parse(JSON.stringify(rawStore))
      : {drafts: {}, draftMeta: {}, attempts: {}, solutions: []};
  } catch {
    store = {drafts: {}, draftMeta: {}, attempts: {}, solutions: []};
  }
  const existing = readDraft(store, key);
  const next = {
    code: typeof code === 'string' && code.length ? code : existing?.code ?? '',
    cursor: cursor || existing?.cursor || {start: 0, end: 0},
    lastRun: lastRun === null ? existing?.lastRun ?? null : lastRun
  };
  const written = writeDraft(store, key, next);
  let reopened;
  try { reopened = JSON.parse(JSON.stringify(store)); }
  catch { reopened = {drafts: {}, draftMeta: {}, attempts: {}, solutions: []}; }
  return {key, store: reopened, draft: readDraft(reopened, key), written};
}

/** Credit one Practice solve to the shared learner ledger. Repeated calls do nothing. */
export function creditPracticeSolve(storage, {
  slug = '',
  language = '',
  variant = false,
  title = '',
  at = undefined
} = {}) {
  const cleanSlug = String(slug || '').trim();
  if (!cleanSlug) return {state: null, applied: false, saved: false, reason: 'missing-target'};
  const key = cleanSlug + (variant ? ':harder' : '');
  return updateLearnerState(storage, {
    id: `practice-solve:${key}`,
    kind: 'problem.attempt',
    surface: 'practice',
    targetId: key,
    slug: cleanSlug,
    language,
    variant: Boolean(variant),
    passed: true,
    runs: 1,
    at,
    meta: {title, accepted: false, source: 'practice'}
  });
}

/** Credit one completed Trail round to the shared learner ledger. */
export function creditTrailRound(storage, {trailKey = '', title = '', at = undefined} = {}) {
  const key = String(trailKey || '').trim();
  if (!key) return {state: null, applied: false, saved: false, reason: 'missing-target'};
  return updateLearnerState(storage, {
    id: `trail-round:${key}`,
    kind: 'trail.complete',
    surface: 'trail',
    targetId: key,
    at,
    meta: {title}
  });
}
