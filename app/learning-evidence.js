// Codefield 2.0 learning evidence: one event shape in the shared learner ledger.
//
// Evidence events use kind "learning.evidence" and store concept evidence in
// meta. The ledger's activity map already dedupes by event id and keeps old
// keys read-only, so this module only validates, records, and reads the shape.

import {normalizeLearnerState, recordEvent, readLearnerState} from './learner-state.js';
import {
  CONCEPT_LEVELS,
  EVIDENCE_RESULTS,
  getConcept,
  isEvidenceResult,
  normalizeLevelId
} from './learning-graph.js';

export const LEARNING_EVIDENCE_KIND = 'learning.evidence';
export const LEARNING_EVIDENCE_SOURCES = Object.freeze(['lesson', 'practice', 'project', 'recall', 'today', 'trace', 'coach']);

const LEVEL_IDS = new Set(CONCEPT_LEVELS.map(item => item.id));
const SOURCE_IDS = new Set(LEARNING_EVIDENCE_SOURCES);

function cleanText(value, limit = 240) {
  return String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, limit);
}

function normalizeAt(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return new Date(value).toISOString();
  const parsed = typeof value === 'string' && value.trim() ? Date.parse(value) : NaN;
  return Number.isFinite(parsed) ? new Date(parsed).toISOString() : '';
}

/**
 * Normalize one evidence input. Returns {ok, evidence, issues}.
 * The concept must exist in the learning graph when a catalog check is wanted;
 * pass {allowUnknownConcept: true} while importing a pack's future concepts.
 */
export function normalizeLearningEvidence(input = {}, {allowUnknownConcept = false} = {}) {
  const source = input && typeof input === 'object' ? input : {};
  const issues = [];
  const conceptId = cleanText(source.conceptId, 80);
  if (!conceptId) issues.push({path: 'conceptId', message: 'is required'});
  else if (!allowUnknownConcept && !getConcept(conceptId)) issues.push({path: 'conceptId', message: `unknown concept "${conceptId}"`});

  const level = normalizeLevelId(source.level);
  if (!level) issues.push({path: 'level', message: `must be one of ${CONCEPT_LEVELS.map(item => item.id).join(', ')}`});

  const result = isEvidenceResult(source.result) ? source.result : '';
  if (!result) issues.push({path: 'result', message: `must be one of ${EVIDENCE_RESULTS.join(', ')}`});

  const evidenceSource = cleanText(source.source, 30).toLowerCase() || 'lesson';
  if (!SOURCE_IDS.has(evidenceSource)) issues.push({path: 'source', message: `must be one of ${LEARNING_EVIDENCE_SOURCES.join(', ')}`});

  const sourceId = cleanText(source.sourceId, 240);
  if (!sourceId) issues.push({path: 'sourceId', message: 'is required'});

  const detail = cleanText(source.detail, 700);
  const hasConfidence = source.confidence !== undefined && source.confidence !== null && source.confidence !== '';
  const confidence = hasConfidence && Number.isFinite(Number(source.confidence))
    ? Math.min(1, Math.max(0, Number(source.confidence)))
    : undefined;
  const at = normalizeAt(source.at);
  if (source.at !== undefined && !at) issues.push({path: 'at', message: 'must be a valid time'});

  const evidence = {
    conceptId,
    level,
    result,
    source: evidenceSource,
    sourceId,
    at,
    detail,
    ...(confidence === undefined ? {} : {confidence})
  };
  return {ok: issues.length === 0, evidence: issues.length ? null : evidence, issues};
}

function evidenceId(evidence) {
  return `evidence:${evidence.conceptId}:${evidence.level}:${evidence.source}:${evidence.sourceId}`;
}

function hasSameEvidenceKey(ledger, evidence) {
  return Object.values(ledger.activity || {}).some(event =>
    event?.kind === LEARNING_EVIDENCE_KIND &&
    event.meta?.conceptId === evidence.conceptId &&
    event.meta?.level === evidence.level &&
    event.meta?.source === evidence.source &&
    event.meta?.sourceId === evidence.sourceId
  );
}

/**
 * Record one learning evidence event in a copy of the learner ledger.
 * Repeated input for the same concept, level, source and sourceId is a
 * duplicate and does not credit twice. Final results are stored as-is;
 * callers decide when a result is confirmed enough to raise mastery.
 */
export function recordLearningEvidence(state, input = {}, {now = new Date().toISOString(), allowUnknownConcept = false, eventId = ''} = {}) {
  const payload = input && typeof input === 'object' ? input : {};
  const normalized = normalizeLearningEvidence({...payload, at: payload.at || now}, {allowUnknownConcept});
  if (!normalized.ok) return {state, applied: false, reason: 'invalid', issues: normalized.issues, record: null, evidence: null};
  const evidence = normalized.evidence;
  const ledger = normalizeLearnerState(state);
  if (hasSameEvidenceKey(ledger, evidence)) {
    return {state: ledger, applied: false, reason: 'duplicate', issues: [], record: null, evidence};
  }
  const id = cleanText(eventId, 240) || evidenceId(evidence);
  const recorded = recordEvent(ledger, {
    id,
    kind: LEARNING_EVIDENCE_KIND,
    surface: cleanText(payload.surface, 30) || 'learn',
    targetId: `${evidence.conceptId}::${evidence.sourceId}`,
    at: evidence.at || now,
    meta: evidence
  }, {now});
  const record = recorded.applied
    ? Object.values(recorded.state.activity || {}).find(event =>
      event?.kind === LEARNING_EVIDENCE_KIND &&
      event.meta?.conceptId === evidence.conceptId &&
      event.meta?.level === evidence.level &&
      event.meta?.source === evidence.source &&
      event.meta?.sourceId === evidence.sourceId
    ) || null
    : null;
  return {...recorded, evidence, issues: [], record};
}

function normalizeStoredEvent(event) {
  if (!event || event.kind !== LEARNING_EVIDENCE_KIND || !event.meta) return null;
  const normalized = normalizeLearningEvidence({...event.meta, at: event.meta.at || event.at}, {allowUnknownConcept: true});
  if (!normalized.ok) return null;
  return {
    id: event.id,
    ...normalized.evidence,
    surface: event.surface,
    targetId: event.targetId
  };
}

/** Read every valid learning evidence event from a ledger, oldest first. */
export function listLearningEvidence(state, {since = 0} = {}) {
  const ledger = readLearnerState({getItem: () => JSON.stringify(state || {})});
  const cutoff = Number(since) || 0;
  return Object.values(ledger.activity || {})
    .map(normalizeStoredEvent)
    .filter(item => item && Date.parse(item.at) >= cutoff)
    .sort((a, b) => Date.parse(a.at) - Date.parse(b.at) || a.id.localeCompare(b.id));
}

/** Highest passing evidence level and all passing levels seen per concept. */
export function evidenceByConcept(state) {
  const result = {};
  const rank = new Map(CONCEPT_LEVELS.map(item => [item.id, item.rank]));
  for (const item of listLearningEvidence(state)) {
    const current = result[item.conceptId] || {
      conceptId: item.conceptId,
      highestLevel: '',
      highestRank: 0,
      passedLevels: [],
      attempts: 0,
      lastAt: '',
      lastResult: ''
    };
    current.attempts += 1;
    current.lastAt = item.at;
    current.lastResult = item.result;
    if (item.result === 'pass' && !current.passedLevels.includes(item.level)) current.passedLevels.push(item.level);
    if (item.result === 'pass' && (rank.get(item.level) || 0) > current.highestRank) {
      current.highestLevel = item.level;
      current.highestRank = rank.get(item.level) || 0;
    }
    current.passedLevels.sort((a, b) => (rank.get(a) || 0) - (rank.get(b) || 0));
    result[item.conceptId] = current;
  }
  return result;
}

export {LEVEL_IDS};
