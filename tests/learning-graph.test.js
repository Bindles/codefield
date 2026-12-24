import test from 'node:test';
import assert from 'node:assert/strict';

import {
  CONCEPTS,
  CONCEPT_LEVELS,
  EVIDENCE_RESULTS,
  STAGE_DEFINITIONS,
  conceptOrder,
  conceptsForLesson,
  evidenceRank,
  getConcept,
  isEvidenceResult,
  listConcepts,
  normalizeLevelId,
  prerequisitesFor,
  stageForConcept,
  validateConceptCatalog
} from '../app/learning-graph.js';
import {
  LEARNING_EVIDENCE_KIND,
  evidenceByConcept,
  listLearningEvidence,
  normalizeLearningEvidence,
  recordLearningEvidence
} from '../app/learning-evidence.js';

test('the shipped concept catalog is valid and covers stages 0 to 8', () => {
  assert.deepEqual(validateConceptCatalog(), {ok: true, issues: []});
  assert.equal(CONCEPTS.length >= 14, true);
  for (const stage of [0, 1, 2]) assert.ok(listConcepts({stage}).length >= 3, `stage ${stage} has concepts`);
  for (const stage of [3, 4, 5, 6, 7, 8]) assert.ok(listConcepts({stage}).length >= 2, `stage ${stage} has concepts`);
  assert.equal(listConcepts({stage: 4}).some(item => item.id === 'sql-joins-and-aggregation'), true);
  assert.equal(stageForConcept('git-commits-branches-merges').slug, 'backend');
  assert.equal(conceptOrder('sql-null-cte-indexes').includes('sql-tables-and-keys'), true);
  assert.equal(STAGE_DEFINITIONS.length, 9);
  assert.deepEqual(CONCEPT_LEVELS.map(level => level.id), ['recognize', 'predict', 'trace', 'debug', 'build', 'explain', 'transfer']);
  assert.deepEqual(EVIDENCE_RESULTS, ['pass', 'fail', 'partial']);
});

test('level helpers rank evidence and reject unknown levels and results', () => {
  assert.equal(evidenceRank('recognize'), 1);
  assert.equal(evidenceRank('transfer'), 7);
  assert.equal(evidenceRank('unknown'), 0);
  assert.equal(normalizeLevelId('debug'), 'debug');
  assert.equal(normalizeLevelId('Debug'), '');
  assert.equal(isEvidenceResult('pass'), true);
  assert.equal(isEvidenceResult('skip'), false);
});

test('concept lookups map lessons, prerequisites, and stages', () => {
  assert.equal(getConcept('tracing-state').stage, 2);
  assert.equal(stageForConcept('tracing-state').slug, 'read-trace-debug');
  assert.equal(conceptsForLesson('debugging-tests').some(item => item.id === 'debugging-with-tests'), true);
  assert.deepEqual(prerequisitesFor('aliasing-and-references').map(item => item.id).sort(), ['objects-and-maps', 'tracing-state']);
  const order = conceptOrder('debugging-with-tests');
  assert.equal(order.includes('debugging-with-tests'), false);
  assert.ok(order.indexOf('arrays-and-loops') < order.indexOf('tracing-state'));
  assert.ok(order.indexOf('tracing-state') > -1);
  assert.equal(order.includes('functions-and-scope'), true);
  assert.deepEqual(conceptOrder('missing-concept'), []);
});

test('catalog validation reports missing prerequisites, duplicates, and cycles', () => {
  const invalid = [
    {id: 'a', title: 'A', stage: 0, prerequisites: ['b']},
    {id: 'b', title: 'B', stage: 1, prerequisites: ['a']},
    {id: 'c', title: '', stage: 2, prerequisites: ['missing']},
    {id: 'd', title: 'D', stage: 1, prerequisites: []},
    {id: 'd', title: 'Duplicate', stage: 99, prerequisites: ['d']}
  ];
  const result = validateConceptCatalog(invalid);
  assert.equal(result.ok, false);
  const messages = result.issues.map(issue => issue.message).join('\n');
  assert.match(messages, /duplicates concept id "d"/);
  assert.match(messages, /creates a cycle: a -> b -> a/);
  assert.match(messages, /references missing concept "missing"/);
  assert.match(messages, /must be an integer from 0 to 8/);
  assert.match(messages, /is required/);
});

test('evidence normalizes, records once in the ledger, and aggregates by concept', () => {
  const invalid = normalizeLearningEvidence({conceptId: '', level: 'guess', result: 'maybe', source: 'nope', sourceId: ''});
  assert.equal(invalid.ok, false);
  assert.ok(invalid.issues.length >= 4);

  const first = normalizeLearningEvidence({
    conceptId: 'tracing-state',
    level: 'predict',
    result: 'pass',
    source: 'lesson',
    sourceId: 'reading-code',
    at: '2026-12-18T10:00:00.000Z',
    confidence: 0.8
  });
  assert.equal(first.ok, true);
  assert.equal(first.evidence.conceptId, 'tracing-state');
  assert.equal(first.evidence.confidence, 0.8);

  let ledger = {};
  const recorded = recordLearningEvidence(ledger, {
    conceptId: 'tracing-state',
    level: 'predict',
    result: 'fail',
    source: 'lesson',
    sourceId: 'reading-code',
    at: '2026-12-18T10:00:00.000Z'
  });
  assert.equal(recorded.applied, true);
  ledger = recorded.state;
  assert.equal(ledger.activity[recorded.record?.id || Object.keys(ledger.activity)[0]].kind, LEARNING_EVIDENCE_KIND);

  const duplicate = recordLearningEvidence(ledger, {
    conceptId: 'tracing-state',
    level: 'predict',
    result: 'pass',
    source: 'lesson',
    sourceId: 'reading-code',
    at: '2026-12-18T11:00:00.000Z'
  });
  assert.equal(duplicate.applied, false);
  assert.equal(duplicate.reason, 'duplicate');

  const second = recordLearningEvidence(ledger, {
    conceptId: 'tracing-state',
    level: 'trace',
    result: 'pass',
    source: 'practice',
    sourceId: 'trace-q1',
    at: '2026-12-19T10:00:00.000Z'
  });
  assert.equal(second.applied, true);
  ledger = second.state;

  const list = listLearningEvidence(ledger);
  assert.equal(list.length, 2);
  assert.equal(list[0].level, 'predict');
  assert.equal(list[0].result, 'fail');
  const map = evidenceByConcept(ledger);
  assert.equal(map['tracing-state'].highestLevel, 'trace');
  assert.equal(map['tracing-state'].attempts, 2);
  assert.deepEqual(map['tracing-state'].passedLevels, ['trace']);
});
