// Codefield 2.0 local learning measurement.
//
// Pure, local, read-only: no DOM, no network, no telemetry, no storage writes.
// A report is built from the shared learner ledger, the concept catalog, and
// an optional Recall Deck state passed by the caller. Rates are null when the
// data needed to compute them is absent; nothing is inferred or invented.

import {readLearnerState} from './learner-state.js';
import {evidenceByConcept, listLearningEvidence} from './learning-evidence.js';
import {CONCEPT_LEVELS, EVIDENCE_RESULTS, getConcept} from './learning-graph.js';
import {normalizeRecallState} from './recall-model.js';

export const LEARNING_REPORT_FORMAT = 'codefield-learning-report';
export const LEARNING_REPORT_VERSION = 1;

const LEVEL_IDS = CONCEPT_LEVELS.map(item => item.id);
const LEVEL_SET = new Set(LEVEL_IDS);
const RESULT_SET = new Set(EVIDENCE_RESULTS);
const SOURCE_SET = new Set(['lesson', 'practice', 'project', 'recall', 'today', 'trace', 'coach']);
const FUNNEL_KEYS = Object.freeze([
  'lessonsCompleted',
  'problemsSolved',
  'evidenceCount',
  'predictAttempts',
  'traceAttempts',
  'projectsBuilt'
]);
const OUTCOME_KEYS = Object.freeze([
  'firstPassRate',
  'delayedReviewRate',
  'delayedReview7DayRate',
  'delayedReview30DayRate',
  'hintIndependenceRate',
  'projectCompletionRate'
]);
const DAY_MS = 24 * 60 * 60 * 1000;

function cleanText(value, limit = 700) {
  return String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, limit);
}

function plainObject(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function generatedAt(value) {
  if (value === undefined || value === null) return new Date().toISOString();
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? new Date().toISOString() : date.toISOString();
}

function ratio(numerator, denominator) {
  if (!denominator) return null;
  return Math.round((numerator / denominator) * 10000) / 10000;
}

// Normalize the caller's state into a fresh ledger copy without touching the
// input object. readLearnerState is the contract's ledger reader; this tiny
// adapter keeps the same parser without reading browser storage.
function ledgerFrom(state) {
  const copy = state && typeof state === 'object' ? state : {};
  return readLearnerState({getItem: () => JSON.stringify(copy)});
}

function lessonCount(ledger) {
  return Object.keys(ledger.progress?.lessons || {}).length;
}

function solvedProblemCount(ledger) {
  const solved = new Set();
  for (const item of Object.values(ledger.progress?.problems || {})) {
    if (item && item.passed === true && item.slug) solved.add(item.slug);
  }
  return solved.size;
}

function metaFor(ledger, id) {
  const meta = ledger.activity?.[id]?.meta;
  return plainObject(meta) ? meta : {};
}

function numericHints(meta) {
  if (Array.isArray(meta.hints)) return meta.hints.length;
  if (meta.hints !== undefined && meta.hints !== null && typeof meta.hints !== 'boolean') {
    const count = Number(meta.hints);
    if (Number.isFinite(count) && count >= 0) return count;
  }
  if (meta.hintsUsed !== undefined && meta.hintsUsed !== null) {
    const count = Number(meta.hintsUsed);
    if (Number.isFinite(count) && count >= 0) return count;
  }
  return null;
}

/**
 * First-pass rate: prefer an explicit boolean meta.firstPass on evidence
 * events. If none exists, fall back to a finite positive meta.attempts count,
 * where a pass with one attempt counts as first pass. Null when no event has
 * either field.
 */
function firstPassRate(evidence, ledger) {
  const explicit = evidence.filter(item => typeof metaFor(ledger, item.id)?.firstPass === 'boolean');
  if (explicit.length) {
    const passed = explicit.filter(item => item.result === 'pass' && metaFor(ledger, item.id).firstPass === true).length;
    return ratio(passed, explicit.length);
  }
  const attempted = evidence.filter(item => {
    const attempts = Number(metaFor(ledger, item.id)?.attempts);
    return Number.isFinite(attempts) && attempts >= 1;
  });
  if (!attempted.length) return null;
  const passed = attempted.filter(item => item.result === 'pass' && Number(metaFor(ledger, item.id).attempts) <= 1).length;
  return ratio(passed, attempted.length);
}

/**
 * Hint independence: share of attempts with recorded hint counts that passed
 * with zero hints. Null when no evidence event records hint usage.
 */
function hintIndependenceRate(evidence, ledger) {
  const withHints = evidence
    .map(item => ({item, hints: numericHints(metaFor(ledger, item.id))}))
    .filter(entry => entry.hints !== null);
  if (!withHints.length) return null;
  const passed = withHints.filter(entry => entry.item.result === 'pass' && entry.hints === 0).length;
  return ratio(passed, withHints.length);
}

/**
 * Old delayed-review proxy from an explicitly passed Recall Deck state:
 * last recorded answer among cards that have been reviewed at least once.
 * Used only when the review log has no entries. Never reads storage.
 */
function proxyDelayedReviewRate(recallState) {
  if (recallState === undefined || recallState === null) return null;
  const normalized = normalizeRecallState(recallState);
  const reviewed = Object.values(normalized.cards || {}).filter(card =>
    card && card.reviewedAt > 0 && (card.lastResult === 'correct' || card.lastResult === 'wrong')
  );
  if (!reviewed.length) return null;
  const correct = reviewed.filter(card => card.lastResult === 'correct').length;
  return ratio(correct, reviewed.length);
}

/**
 * Delayed recall from the bounded Recall review log: a review counts when the
 * previous review of the same card happened at least 7 (or 30) days earlier.
 * Null when the log is absent or no review has that gap.
 */
function delayedReviewFromLog(recallState) {
  if (recallState === undefined || recallState === null) return {hasLog: false, rate7: null, rate30: null};
  const normalized = normalizeRecallState(recallState);
  const log = Array.isArray(normalized.log) ? normalized.log : [];
  const previousAt = new Map();
  let sampled7 = 0;
  let correct7 = 0;
  let sampled30 = 0;
  let correct30 = 0;
  for (const entry of log) {
    const previous = previousAt.get(entry.cardId);
    if (previous !== undefined) {
      const gap = entry.at - previous;
      if (gap >= 7 * DAY_MS) {
        sampled7 += 1;
        if (entry.result === 'correct') correct7 += 1;
      }
      if (gap >= 30 * DAY_MS) {
        sampled30 += 1;
        if (entry.result === 'correct') correct30 += 1;
      }
    }
    previousAt.set(entry.cardId, entry.at);
  }
  return {hasLog: log.length > 0, rate7: ratio(correct7, sampled7), rate30: ratio(correct30, sampled30)};
}

/**
 * Build a JSON-safe local learning report. `recallState` is optional; when
 * absent, delayedReviewRate is null. `includeCode` is accepted for forward
 * compatibility and never adds code, drafts, or storage keys in v1.
 */
export function exportLearningReport(state, {
  now = undefined,
  includeCode = false,
  recallState = undefined
} = {}) {
  const ledger = ledgerFrom(state);
  const evidence = listLearningEvidence(ledger).map((item, index) => ({
    ...item,
    _index: index
  }));
  const conceptMap = evidenceByConcept(ledger);
  const concepts = Object.values(conceptMap)
    .map(item => {
      const concept = getConcept(item.conceptId);
      return {
        conceptId: item.conceptId,
        stage: concept ? concept.stage : null,
        title: concept ? concept.title : item.conceptId,
        highestLevel: item.highestLevel || '',
        passedLevels: [...(item.passedLevels || [])],
        attempts: item.attempts || 0,
        lastAt: item.lastAt || ''
      };
    })
    .sort((a, b) => (a.stage ?? 99) - (b.stage ?? 99) || a.conceptId.localeCompare(b.conceptId));

  const evidenceRows = evidence.map(item => ({
    conceptId: item.conceptId,
    level: item.level,
    result: item.result,
    source: item.source,
    at: item.at,
    detail: item.detail || ''
  }));

  const projectSourceIds = new Set(
    evidence
      .filter(item => item.source === 'project' && item.level === 'build' && item.result === 'pass')
      .map(item => item.sourceId)
      .filter(Boolean)
  );

  const funnel = {
    lessonsCompleted: lessonCount(ledger),
    problemsSolved: solvedProblemCount(ledger),
    evidenceCount: evidenceRows.length,
    predictAttempts: evidenceRows.filter(item => item.level === 'predict').length,
    traceAttempts: evidenceRows.filter(item => item.level === 'trace' || item.source === 'trace').length,
    projectsBuilt: projectSourceIds.size
  };

  const delayed = delayedReviewFromLog(recallState);
  const outcomes = {
    firstPassRate: firstPassRate(evidence, ledger),
    delayedReviewRate: delayed.hasLog ? delayed.rate7 : proxyDelayedReviewRate(recallState),
    delayedReview7DayRate: delayed.rate7,
    delayedReview30DayRate: delayed.rate30,
    hintIndependenceRate: hintIndependenceRate(evidence, ledger),
    // No reliable started-project denominator exists in the local ledger yet.
    // Do not invent a completion rate from finished projects alone.
    projectCompletionRate: null
  };

  // includeCode intentionally does not change the report. v1 never exports
  // code, drafts, raw activity, or storage keys.
  void includeCode;

  return {
    format: LEARNING_REPORT_FORMAT,
    version: LEARNING_REPORT_VERSION,
    generatedAt: generatedAt(now),
    concepts,
    evidence: evidenceRows,
    funnel,
    outcomes
  };
}

/** Compact counts and rates for a dashboard or a quick local check. */
export function measurementSummary(state, options = {}) {
  const report = exportLearningReport(state, options);
  return {
    generatedAt: report.generatedAt,
    conceptsTracked: report.concepts.length,
    funnel: {...report.funnel},
    outcomes: {...report.outcomes}
  };
}

function jsonSafetyIssues(root) {
  const issues = [];
  const seen = new Set();
  const walk = (value, path, depth) => {
    if (issues.length >= 100) return;
    if (depth > 30) {
      issues.push({path, message: 'is nested too deeply to be JSON-safe'});
      return;
    }
    if (value === null) return;
    const type = typeof value;
    if (type === 'string' || type === 'boolean') return;
    if (type === 'number') {
      if (!Number.isFinite(value)) issues.push({path, message: 'must be a finite JSON number'});
      return;
    }
    if (type === 'undefined' || type === 'function' || type === 'symbol' || type === 'bigint') {
      issues.push({path, message: 'must be JSON-serializable'});
      return;
    }
    if (type !== 'object') {
      issues.push({path, message: 'must be JSON-serializable'});
      return;
    }
    if (seen.has(value)) {
      issues.push({path, message: 'must not contain a cycle'});
      return;
    }
    seen.add(value);
    if (Array.isArray(value)) {
      value.forEach((entry, index) => walk(entry, `${path}[${index}]`, depth + 1));
    } else if (plainObject(value)) {
      for (const [key, entry] of Object.entries(value)) {
        if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
          issues.push({path: path ? `${path}.${key}` : key, message: 'is not an allowed JSON key'});
          continue;
        }
        walk(entry, path ? `${path}.${key}` : key, depth + 1);
      }
    } else {
      issues.push({path, message: 'must be a plain JSON object'});
    }
    seen.delete(value);
  };
  walk(root, '', 0);
  return issues;
}

function nonNegativeInteger(value) {
  return Number.isInteger(value) && value >= 0;
}

function validRate(value) {
  return value === null || (typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 1);
}

function validTimeText(value) {
  return typeof value === 'string' && value.length > 0 && Number.isFinite(Date.parse(value));
}

/**
 * Validate a learning report. Never throws; returns every issue it can find.
 * Rejects wrong format/version, non-JSON values, missing fields, and rates
 * outside 0..1 or null.
 */
export function validateLearningReport(report) {
  const issues = [];
  const add = (path, message) => {
    if (issues.length < 100) issues.push({path, message});
  };
  if (!plainObject(report)) {
    return {ok: false, issues: [{path: '', message: 'report must be a JSON object'}]};
  }
  for (const issue of jsonSafetyIssues(report)) add(issue.path, issue.message);

  if (report.format !== LEARNING_REPORT_FORMAT) add('format', `must be "${LEARNING_REPORT_FORMAT}"`);
  if (report.version !== LEARNING_REPORT_VERSION) add('version', `must be ${LEARNING_REPORT_VERSION}`);
  if (!validTimeText(report.generatedAt)) add('generatedAt', 'must be a valid date-time string');

  if (!Array.isArray(report.concepts)) {
    add('concepts', 'must be an array');
  } else {
    report.concepts.forEach((row, index) => {
      const path = `concepts[${index}]`;
      if (!plainObject(row)) {
        add(path, 'must be an object');
        return;
      }
      if (typeof row.conceptId !== 'string' || !row.conceptId.trim()) add(`${path}.conceptId`, 'is required');
      if (!(row.stage === null || (Number.isInteger(row.stage) && row.stage >= 0 && row.stage <= 8))) {
        add(`${path}.stage`, 'must be an integer from 0 to 8 or null');
      }
      if (typeof row.title !== 'string' || !row.title.trim()) add(`${path}.title`, 'is required');
      if (!(row.highestLevel === '' || LEVEL_SET.has(row.highestLevel))) {
        add(`${path}.highestLevel`, 'must be an evidence level or empty');
      }
      if (!Array.isArray(row.passedLevels)) {
        add(`${path}.passedLevels`, 'must be an array');
      } else {
        row.passedLevels.forEach((level, levelIndex) => {
          if (!LEVEL_SET.has(level)) add(`${path}.passedLevels[${levelIndex}]`, 'must be an evidence level');
        });
      }
      if (!nonNegativeInteger(row.attempts)) add(`${path}.attempts`, 'must be a non-negative integer');
      if (!(row.lastAt === '' || validTimeText(row.lastAt))) add(`${path}.lastAt`, 'must be a valid date-time string or empty');
    });
  }

  if (!Array.isArray(report.evidence)) {
    add('evidence', 'must be an array');
  } else {
    report.evidence.forEach((row, index) => {
      const path = `evidence[${index}]`;
      if (!plainObject(row)) {
        add(path, 'must be an object');
        return;
      }
      if (typeof row.conceptId !== 'string' || !row.conceptId.trim()) add(`${path}.conceptId`, 'is required');
      if (!LEVEL_SET.has(row.level)) add(`${path}.level`, 'must be an evidence level');
      if (!RESULT_SET.has(row.result)) add(`${path}.result`, 'must be pass, fail, or partial');
      if (typeof row.source !== 'string' || !SOURCE_SET.has(row.source)) add(`${path}.source`, 'must be a known evidence source');
      if (!validTimeText(row.at)) add(`${path}.at`, 'must be a valid date-time string');
      if (typeof row.detail !== 'string') add(`${path}.detail`, 'must be a string');
    });
  }

  if (!plainObject(report.funnel)) {
    add('funnel', 'must be an object');
  } else {
    for (const key of FUNNEL_KEYS) {
      if (!nonNegativeInteger(report.funnel[key])) add(`funnel.${key}`, 'must be a non-negative integer');
    }
  }

  if (!plainObject(report.outcomes)) {
    add('outcomes', 'must be an object');
  } else {
    for (const key of OUTCOME_KEYS) {
      if (!Object.hasOwn(report.outcomes, key)) add(`outcomes.${key}`, 'is required');
      else if (!validRate(report.outcomes[key])) add(`outcomes.${key}`, 'must be null or a number from 0 to 1');
    }
  }

  return {ok: issues.length === 0, issues};
}
