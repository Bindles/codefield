import test from 'node:test';
import assert from 'node:assert/strict';

import {
  LEARNING_EVIDENCE_KIND,
  LEARNING_EVIDENCE_SOURCES,
  evidenceByConcept,
  listLearningEvidence,
  normalizeLearningEvidence,
  recordLearningEvidence
} from '../app/learning-evidence.js';
import {
  LEARNER_STATE_KEY,
  normalizeLearnerState,
  readLearnerState,
  writeLearnerState
} from '../app/learner-state.js';
import { LEGACY_KEYS, migrateLearnerState } from '../app/learner-state-migrate.js';
import { recallEvidenceInput } from '../app/recall-model.js';

function memoryStorage(initial = {}) {
  const data = new Map(Object.entries(initial));
  return {
    get length() { return data.size; },
    key: index => [...data.keys()][index] ?? null,
    getItem: key => data.has(key) ? data.get(key) : null,
    setItem: (key, value) => data.set(key, String(value)),
    removeItem: key => data.delete(key),
    keys: () => [...data.keys()],
    data
  };
}

const NOW = '2026-12-18T12:00:00.000Z';

test('normalizes valid evidence and rejects invalid fields with indexed issues', () => {
  assert.equal(LEARNING_EVIDENCE_KIND, 'learning.evidence');
  assert.deepEqual([...LEARNING_EVIDENCE_SOURCES], ['lesson', 'practice', 'project', 'recall', 'today', 'trace', 'coach']);

  const valid = normalizeLearningEvidence({
    conceptId: 'tracing-state',
    level: 'trace',
    result: 'pass',
    source: 'practice',
    sourceId: 'trace-question-1',
    detail: '  Named   the aliased list  ',
    confidence: 0.75,
    at: NOW
  });
  assert.equal(valid.ok, true);
  assert.deepEqual(valid.evidence, {
    conceptId: 'tracing-state',
    level: 'trace',
    result: 'pass',
    source: 'practice',
    sourceId: 'trace-question-1',
    at: NOW,
    detail: 'Named the aliased list',
    confidence: 0.75
  });

  const missingConfidence = normalizeLearningEvidence({
    conceptId: 'tracing-state',
    level: 'predict',
    result: 'fail',
    source: 'lesson',
    sourceId: 'values-types',
    confidence: null
  });
  assert.equal(missingConfidence.ok, true);
  assert.equal(Object.hasOwn(missingConfidence.evidence, 'confidence'), false);
  assert.equal(missingConfidence.evidence.at, '');

  const defaultSource = normalizeLearningEvidence({
    conceptId: 'tracing-state', level: 'predict', result: 'partial', sourceId: 'reading-code'
  });
  assert.equal(defaultSource.ok, true);
  assert.equal(defaultSource.evidence.source, 'lesson');

  const invalid = normalizeLearningEvidence({
    conceptId: '',
    level: 'guess',
    result: 'maybe',
    source: 'telepathy',
    sourceId: ''
  });
  assert.equal(invalid.ok, false);
  assert.equal(invalid.evidence, null);
  assert.deepEqual(invalid.issues.map(issue => issue.path).sort(), ['conceptId', 'level', 'result', 'source', 'sourceId']);

  const badTime = normalizeLearningEvidence({
    conceptId: 'tracing-state', level: 'predict', result: 'pass', source: 'lesson', sourceId: 'x', at: 'not-a-date'
  });
  assert.equal(badTime.ok, false);
  assert.equal(badTime.issues[0].path, 'at');
  assert.equal(normalizeLearningEvidence(null).ok, false);
});

test('rejects unknown concepts unless the caller allows imported concepts', () => {
  const input = {
    conceptId: 'future-pack-concept',
    level: 'build',
    result: 'pass',
    source: 'project',
    sourceId: 'bookbot',
    at: NOW
  };
  const rejected = normalizeLearningEvidence(input);
  assert.equal(rejected.ok, false);
  assert.match(rejected.issues[0].message, /unknown concept "future-pack-concept"/);

  const allowed = normalizeLearningEvidence(input, {allowUnknownConcept: true});
  assert.equal(allowed.ok, true);
  assert.equal(allowed.evidence.conceptId, 'future-pack-concept');

  const invalidRecord = recordLearningEvidence({}, {...input, conceptId: 'future-pack-concept'});
  assert.equal(invalidRecord.applied, false);
  assert.equal(invalidRecord.reason, 'invalid');
  assert.equal(invalidRecord.record, null);
  assert.match(invalidRecord.issues[0].message, /unknown concept/);
});

test('the same concept, level, source and sourceId records once even with a new event id', () => {
  const input = {
    conceptId: 'debugging-with-tests',
    level: 'debug',
    result: 'fail',
    source: 'practice',
    sourceId: 'off-by-one',
    at: NOW,
    detail: 'Ran the test and saw 4 instead of 5.'
  };
  const first = recordLearningEvidence({}, input, {now: NOW});
  assert.equal(first.applied, true);
  assert.equal(first.reason, undefined);
  assert.equal(first.evidence.result, 'fail');
  assert.equal(first.record.kind, 'learning.evidence');
  assert.equal(first.record.meta.conceptId, 'debugging-with-tests');
  assert.equal(Object.keys(first.state.activity).length, 1);
  assert.equal(first.state.activity[first.record.id].meta.detail, input.detail);

  const duplicate = recordLearningEvidence(first.state, {
    ...input,
    result: 'pass',
    at: '2026-12-18T12:05:00.000Z',
    detail: 'Tried again.'
  }, {now: NOW, eventId: 'different-custom-event-id'});
  assert.equal(duplicate.applied, false);
  assert.equal(duplicate.reason, 'duplicate');
  assert.equal(duplicate.record, null);
  assert.equal(duplicate.evidence.result, 'pass');
  assert.equal(Object.keys(duplicate.state.activity).length, 1);
  assert.deepEqual(duplicate.state, first.state);

  const nextLevel = recordLearningEvidence(first.state, {
    ...input,
    level: 'explain',
    result: 'pass',
    at: '2026-12-18T12:10:00.000Z'
  }, {now: NOW});
  assert.equal(nextLevel.applied, true);
  assert.equal(Object.keys(nextLevel.state.activity).length, 2);

  const sameLevelNewSource = recordLearningEvidence(nextLevel.state, {
    ...input,
    source: 'project',
    sourceId: 'fix-it-pack',
    at: '2026-12-18T12:15:00.000Z'
  }, {now: NOW});
  assert.equal(sameLevelNewSource.applied, true);
  assert.equal(Object.keys(sameLevelNewSource.state.activity).length, 3);
});

test('code-reading recall evidence validates, records wrong and right once, and dedupes', () => {
  const card = {
    id: 'evidence::tracing-state::spot-bug::reading-code',
    kind: 'spot-bug',
    conceptId: 'tracing-state',
    evidenceLevel: 'trace'
  };
  const wrong = recallEvidenceInput(card, {result: 'fail', at: NOW, attempt: 'a1'});
  assert.equal(normalizeLearningEvidence(wrong).ok, true);
  const first = recordLearningEvidence({}, wrong, {now: NOW});
  assert.equal(first.applied, true);
  assert.equal(first.evidence.source, 'recall');
  assert.equal(first.evidence.conceptId, 'tracing-state');
  assert.equal(first.evidence.level, 'trace');
  assert.equal(first.evidence.result, 'fail');
  const duplicate = recordLearningEvidence(first.state, wrong, {now: NOW});
  assert.equal(duplicate.applied, false);
  assert.equal(duplicate.reason, 'duplicate');
  const right = recallEvidenceInput(card, {result: 'pass', at: '2026-12-18T12:05:00.000Z', attempt: 'a2'});
  const corrected = recordLearningEvidence(first.state, right, {now: NOW});
  assert.equal(corrected.applied, true);
  const list = listLearningEvidence(corrected.state);
  assert.deepEqual(list.map(item => item.result), ['fail', 'pass']);
  assert.equal(list[0].sourceId, 'recall:evidence::tracing-state::spot-bug::reading-code:fail@a1');
});

test('evidence persists through the one ledger key and lists in chronological order', () => {
  const storage = memoryStorage();
  let ledger = {};
  for (const item of [
    {conceptId: 'arrays-and-loops', level: 'predict', result: 'fail', source: 'lesson', sourceId: 'arrays-loops', surface: 'learn', at: '2026-12-18T10:00:00.000Z'},
    {conceptId: 'tracing-state', level: 'trace', result: 'pass', source: 'practice', sourceId: 'trace-1', surface: 'practice', at: '2026-12-18T12:00:00.000Z', detail: 'Explained the alias.'},
    {conceptId: 'arrays-and-loops', level: 'trace', result: 'partial', source: 'practice', sourceId: 'trace-2', surface: 'practice', at: '2026-12-18T11:00:00.000Z'}
  ]) {
    const result = recordLearningEvidence(ledger, item, {now: NOW});
    assert.equal(result.applied, true);
    ledger = result.state;
  }
  assert.equal(writeLearnerState(storage, ledger, {now: NOW}), true);
  assert.deepEqual(storage.keys(), [LEARNER_STATE_KEY]);

  const loaded = readLearnerState(storage);
  const list = listLearningEvidence(loaded);
  assert.equal(list.length, 3);
  assert.deepEqual(list.map(item => item.at), [
    '2026-12-18T10:00:00.000Z',
    '2026-12-18T11:00:00.000Z',
    '2026-12-18T12:00:00.000Z'
  ]);
  assert.equal(list[2].detail, 'Explained the alias.');
  assert.equal(list[1].result, 'partial');

  const recent = listLearningEvidence(loaded, {since: Date.parse('2026-12-18T11:30:00.000Z')});
  assert.equal(recent.length, 1);
  assert.equal(recent[0].sourceId, 'trace-1');
  assert.equal(recent[0].surface, 'practice');
});

test('evidenceByConcept raises the highest level only for passing evidence', () => {
  let ledger = {};
  const add = (item, now) => {
    const result = recordLearningEvidence(ledger, item, {now});
    assert.equal(result.applied, true, `record ${item.level} ${item.result}`);
    ledger = result.state;
  };
  add({conceptId: 'values-and-types', level: 'predict', result: 'pass', source: 'lesson', sourceId: 'values-types', at: '2026-12-18T09:00:00.000Z'}, NOW);
  add({conceptId: 'values-and-types', level: 'trace', result: 'fail', source: 'lesson', sourceId: 'values-types', at: '2026-12-18T09:10:00.000Z'}, NOW);
  add({conceptId: 'values-and-types', level: 'debug', result: 'partial', source: 'practice', sourceId: 'debug-1', at: '2026-12-18T09:20:00.000Z'}, NOW);

  let summary = evidenceByConcept(ledger)['values-and-types'];
  assert.equal(summary.highestLevel, 'predict');
  assert.equal(summary.highestRank, 2);
  assert.deepEqual(summary.passedLevels, ['predict']);
  assert.equal(summary.attempts, 3);
  assert.equal(summary.lastAt, '2026-12-18T09:20:00.000Z');
  assert.equal(summary.lastResult, 'partial');

  add({conceptId: 'values-and-types', level: 'build', result: 'pass', source: 'project', sourceId: 'bookbot', at: '2026-12-18T10:00:00.000Z'}, NOW);
  add({conceptId: 'values-and-types', level: 'recognize', result: 'pass', source: 'lesson', sourceId: 'values-types', at: '2026-12-18T10:05:00.000Z'}, NOW);
  summary = evidenceByConcept(ledger)['values-and-types'];
  assert.equal(summary.highestLevel, 'build');
  assert.equal(summary.highestRank, 5);
  assert.deepEqual(summary.passedLevels, ['recognize', 'predict', 'build']);
  assert.equal(summary.attempts, 5);
  assert.equal(summary.lastResult, 'pass');
});

test('legacy migration is unchanged and keeps old keys untouched beside evidence', () => {
  const legacyLearn = JSON.stringify({completed: {welcome: '2026-12-10T10:00:00.000Z'}, xp: 50});
  const storage = memoryStorage({[LEGACY_KEYS.learn]: legacyLearn});
  const migrated = migrateLearnerState(storage, {now: NOW});
  assert.equal(migrated.changed, true);
  assert.equal(storage.getItem(LEGACY_KEYS.learn), legacyLearn, 'old Learn key stays byte-for-byte untouched');
  assert.equal(storage.keys().sort().join(','), [LEARNER_STATE_KEY, LEGACY_KEYS.learn].sort().join(','));

  const recorded = recordLearningEvidence(migrated.state, {
    conceptId: 'predict-before-run',
    level: 'predict',
    result: 'pass',
    source: 'lesson',
    sourceId: 'welcome',
    at: NOW
  }, {now: NOW});
  assert.equal(recorded.applied, true);
  assert.equal(writeLearnerState(storage, recorded.state, {now: NOW}), true);
  assert.equal(storage.getItem(LEGACY_KEYS.learn), legacyLearn, 'recording evidence never touches the old key');

  const loaded = normalizeLearnerState(readLearnerState(storage));
  assert.equal(loaded.progress.lessons.welcome.completedAt, '2026-12-10T10:00:00.000Z');
  assert.equal(listLearningEvidence(loaded)[0].sourceId, 'welcome');
  assert.deepEqual(storage.keys().sort(), [LEARNER_STATE_KEY, LEGACY_KEYS.learn].sort());
});
