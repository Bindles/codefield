import test from 'node:test';
import assert from 'node:assert/strict';

import {
  emptyLearnerState,
  recordEvent,
  recordLessonCompletion,
  recordProblemAttempt
} from '../app/learner-state.js';
import {
  LEARNING_REPORT_FORMAT,
  LEARNING_REPORT_VERSION,
  exportLearningReport,
  measurementSummary,
  validateLearningReport
} from '../app/learning-measure.js';

const NOW = '2026-12-18T12:00:00.000Z';
const T1 = '2026-12-18T09:00:00.000Z';
const T2 = '2026-12-18T10:00:00.000Z';
const T3 = '2026-12-18T11:00:00.000Z';

function addEvidence(state, id, meta) {
  return recordEvent(state, {
    id,
    kind: 'learning.evidence',
    surface: meta.source === 'project' ? 'project' : 'learn',
    targetId: `${meta.conceptId}::${meta.sourceId}`,
    at: meta.at,
    meta
  }, {now: meta.at}).state;
}

function seedLedger() {
  let state = emptyLearnerState();
  state = recordLessonCompletion(state, {lessonId: 'welcome', language: 'javascript', at: T1}, {now: T1}).state;
  state = recordLessonCompletion(state, {lessonId: 'values-types', language: 'javascript', at: T2}, {now: T2}).state;
  state = recordProblemAttempt(state, {slug: 'two-sum', passed: false, at: T1, eventId: 'problem:two-sum:fail'}, {now: T1}).state;
  state = recordProblemAttempt(state, {slug: 'two-sum', passed: true, at: T2, eventId: 'problem:two-sum:pass'}, {now: T2}).state;
  state = recordProblemAttempt(state, {slug: 'contains-duplicate', passed: true, at: T3, eventId: 'problem:dup:pass'}, {now: T3}).state;

  state = addEvidence(state, 'ev:1', {
    conceptId: 'values-and-types', level: 'predict', result: 'pass', source: 'lesson',
    sourceId: 'values-types', at: T2, detail: 'Predicted 42.', firstPass: true, hints: 0
  });
  state = addEvidence(state, 'ev:2', {
    conceptId: 'values-and-types', level: 'predict', result: 'fail', source: 'lesson',
    sourceId: 'values-types-retry', at: T2, detail: 'Predicted 41.', firstPass: false, hints: 2
  });
  state = addEvidence(state, 'ev:3', {
    conceptId: 'tracing-state', level: 'trace', result: 'pass', source: 'trace',
    sourceId: 'reading-code', at: T3, detail: 'Named the aliased list.', firstPass: true, hints: 0
  });
  state = addEvidence(state, 'ev:4', {
    conceptId: 'files-and-errors', level: 'build', result: 'pass', source: 'project',
    sourceId: 'bookbot', at: T3, detail: 'BookBot milestone 3 passed.', firstPass: true, attempts: 1, hints: 0
  });
  state = addEvidence(state, 'ev:5', {
    conceptId: 'debugging-with-tests', level: 'debug', result: 'partial', source: 'practice',
    sourceId: 'fix-it-pack:off-by-one', at: T3, detail: 'Fixed one of two failing tests.', attempts: 2, hints: 1
  });
  state = {
    ...state,
    drafts: {
      'secret.js': {
        key: 'secret.js',
        surface: 'playground',
        targetId: 'secret.js',
        language: 'javascript',
        code: 'const TOP_SECRET_CODE = 1;',
        cursor: null,
        lastRun: null,
        updatedAt: T1
      }
    }
  };
  return state;
}

const recallSeed = {
  version: 2,
  cards: {
    'values-types::q1': {kind: 'quiz', seen: true, attempts: 2, correct: 1, lastResult: 'correct', reviewedAt: Date.parse(T1)},
    'arrays-loops::q1': {kind: 'quiz', seen: true, attempts: 1, correct: 0, lastResult: 'wrong', reviewedAt: Date.parse(T1)},
    'welcome::q1': {kind: 'quiz', seen: true, attempts: 1, correct: 1, lastResult: 'correct', reviewedAt: 0}
  },
  history: {}
};

test('the seeded report follows the 2.0 contract with honest counts and rates', () => {
  const report = exportLearningReport(seedLedger(), {now: NOW, recallState: recallSeed});
  assert.equal(report.format, LEARNING_REPORT_FORMAT);
  assert.equal(report.version, LEARNING_REPORT_VERSION);
  assert.equal(report.generatedAt, NOW);
  assert.deepEqual(report.funnel, {
    lessonsCompleted: 2,
    problemsSolved: 2,
    evidenceCount: 5,
    predictAttempts: 2,
    traceAttempts: 1,
    projectsBuilt: 1
  });
  assert.deepEqual(report.outcomes, {
    firstPassRate: 0.75,
    delayedReviewRate: 0.5,
    delayedReview7DayRate: null,
    delayedReview30DayRate: null,
    hintIndependenceRate: 0.6,
    projectCompletionRate: null
  });
  assert.deepEqual(report.concepts.map(row => row.conceptId), [
    'files-and-errors',
    'values-and-types',
    'debugging-with-tests',
    'tracing-state'
  ]);
  const values = report.concepts.find(row => row.conceptId === 'values-and-types');
  assert.deepEqual(values, {
    conceptId: 'values-and-types',
    stage: 1,
    title: 'Values and types',
    highestLevel: 'predict',
    passedLevels: ['predict'],
    attempts: 2,
    lastAt: T2
  });
  const debug = report.concepts.find(row => row.conceptId === 'debugging-with-tests');
  assert.equal(debug.highestLevel, '');
  assert.deepEqual(debug.passedLevels, []);
  assert.equal(report.evidence.length, 5);
  assert.deepEqual(Object.keys(report.evidence[0]).sort(), ['at', 'conceptId', 'detail', 'level', 'result', 'source']);
  assert.equal(report.evidence[0].conceptId, 'values-and-types');
  assert.equal(report.evidence[0].level, 'predict');

  const validation = validateLearningReport(report);
  assert.deepEqual(validation, {ok: true, issues: []});
  assert.deepEqual(JSON.parse(JSON.stringify(report)), report);
});

test('export is read-only and never includes code, drafts, secrets, or storage keys', () => {
  const state = seedLedger();
  const recall = JSON.parse(JSON.stringify(recallSeed));
  const stateBefore = JSON.stringify(state);
  const recallBefore = JSON.stringify(recall);
  const report = exportLearningReport(state, {now: NOW, includeCode: true, recallState: recall});
  assert.equal(JSON.stringify(state), stateBefore, 'ledger must not be mutated');
  assert.equal(JSON.stringify(recall), recallBefore, 'recall state must not be mutated');
  const text = JSON.stringify(report);
  assert.equal(text.includes('TOP_SECRET_CODE'), false);
  assert.equal(text.includes('secret.js'), false);
  assert.equal(text.includes('codefield.learner.v1'), false);
  assert.equal(text.includes('"drafts"'), false);
  assert.equal(text.includes('"code"'), false);
  assert.equal(text.includes('"drafts"'), false);

  const summary = measurementSummary(state, {now: NOW, recallState: recall});
  assert.equal(summary.generatedAt, NOW);
  assert.equal(summary.conceptsTracked, 4);
  assert.deepEqual(summary.funnel, report.funnel);
  assert.deepEqual(summary.outcomes, report.outcomes);
  assert.deepEqual(JSON.parse(JSON.stringify(summary)), summary);
});

test('empty or partial data gives null rates, never invented values', () => {
  const empty = exportLearningReport({}, {now: NOW});
  assert.deepEqual(empty.funnel, {
    lessonsCompleted: 0,
    problemsSolved: 0,
    evidenceCount: 0,
    predictAttempts: 0,
    traceAttempts: 0,
    projectsBuilt: 0
  });
  assert.deepEqual(empty.outcomes, {
    firstPassRate: null,
    delayedReviewRate: null,
    delayedReview7DayRate: null,
    delayedReview30DayRate: null,
    hintIndependenceRate: null,
    projectCompletionRate: null
  });
  assert.deepEqual(empty.concepts, []);
  assert.deepEqual(empty.evidence, []);
  assert.equal(validateLearningReport(empty).ok, true);
  assert.equal(exportLearningReport(null, {now: NOW}).format, LEARNING_REPORT_FORMAT);

  const state = seedLedger();
  const withoutRecall = exportLearningReport(state, {now: NOW});
  assert.equal(withoutRecall.outcomes.delayedReviewRate, null);
  assert.equal(withoutRecall.outcomes.firstPassRate, 0.75);
  assert.equal(withoutRecall.outcomes.hintIndependenceRate, 0.6);

  const reviewedButUnanswered = exportLearningReport(state, {
    now: NOW,
    recallState: {cards: {a: {reviewedAt: Date.parse(T1), lastResult: ''}}}
  });
  assert.equal(reviewedButUnanswered.outcomes.delayedReviewRate, null);
});

test('delayed recall uses the bounded review log for 7 and 30 day rates and keeps the proxy fallback', () => {
  const DAY = 24 * 60 * 60 * 1000;
  const base = Date.parse('2026-11-01T10:00:00.000Z');
  const log = [
    {cardId: 'a', at: base, result: 'wrong', rating: 'again'},
    {cardId: 'a', at: base + 8 * DAY, result: 'correct', rating: 'good'},
    {cardId: 'b', at: base, result: 'correct', rating: 'good'},
    {cardId: 'b', at: base + 31 * DAY, result: 'wrong', rating: 'again'},
    {cardId: 'c', at: base, result: 'wrong', rating: 'again'},
    {cardId: 'c', at: base + 3 * DAY, result: 'correct', rating: 'good'}
  ];
  const report = exportLearningReport(seedLedger(), {now: NOW, recallState: {version: 2, cards: recallSeed.cards, log}});
  assert.equal(report.outcomes.delayedReview7DayRate, 0.5, 'one of two reviews at least 7 days after the last one was correct');
  assert.equal(report.outcomes.delayedReview30DayRate, 0, 'the only 30-day review was a miss');
  assert.equal(report.outcomes.delayedReviewRate, 0.5, 'the real 7-day rate replaces the proxy when a log exists');
  assert.equal(validateLearningReport(report).ok, true);

  const noDelay = exportLearningReport(seedLedger(), {
    now: NOW,
    recallState: {version: 2, cards: recallSeed.cards, log: [{cardId: 'a', at: base, result: 'correct', rating: 'good'}]}
  });
  assert.equal(noDelay.outcomes.delayedReview7DayRate, null);
  assert.equal(noDelay.outcomes.delayedReview30DayRate, null);
  assert.equal(noDelay.outcomes.delayedReviewRate, null, 'a log with no delayed review is not replaced by the proxy');

  const proxyOnly = exportLearningReport(seedLedger(), {now: NOW, recallState: recallSeed});
  assert.equal(proxyOnly.outcomes.delayedReviewRate, 0.5, 'the old proxy stays when no review log exists');
  assert.equal(proxyOnly.outcomes.delayedReview7DayRate, null);
  assert.equal(proxyOnly.outcomes.delayedReview30DayRate, null);

  const badRate = validateLearningReport({...report, outcomes: {...report.outcomes, delayedReview7DayRate: 2}});
  assert.equal(badRate.ok, false);
  assert.ok(badRate.issues.some(issue => issue.path === 'outcomes.delayedReview7DayRate'));
  const missing = JSON.parse(JSON.stringify(report));
  delete missing.outcomes.delayedReview30DayRate;
  assert.equal(validateLearningReport(missing).ok, false);
});

test('first-pass rate falls back to attempts when firstPass flags are missing, and hint data needs records', () => {
  let state = emptyLearnerState();
  state = addEvidence(state, 'e:1', {
    conceptId: 'arrays-and-loops', level: 'build', result: 'pass', source: 'practice',
    sourceId: 'p1', at: T1, detail: 'First try.', attempts: 1
  });
  state = addEvidence(state, 'e:2', {
    conceptId: 'arrays-and-loops', level: 'build', result: 'pass', source: 'practice',
    sourceId: 'p2', at: T2, detail: 'Second try.', attempts: 2
  });
  state = addEvidence(state, 'e:3', {
    conceptId: 'arrays-and-loops', level: 'build', result: 'fail', source: 'practice',
    sourceId: 'p3', at: T3, detail: 'First try failed.', attempts: 1
  });
  const report = exportLearningReport(state, {now: NOW});
  assert.equal(report.outcomes.firstPassRate, 0.3333);
  assert.equal(report.outcomes.hintIndependenceRate, null);
  assert.equal(report.funnel.projectsBuilt, 0);
  assert.equal(report.funnel.predictAttempts, 0);

  let traceSource = emptyLearnerState();
  traceSource = addEvidence(traceSource, 'e:4', {
    conceptId: 'tracing-state', level: 'explain', result: 'pass', source: 'trace',
    sourceId: 'trace-1', at: T1, detail: 'Explained a trace.', hints: []
  });
  const traceReport = exportLearningReport(traceSource, {now: NOW});
  assert.equal(traceReport.funnel.traceAttempts, 1);
  assert.equal(traceReport.outcomes.hintIndependenceRate, 1);
});

test('unknown concepts stay honest instead of getting a fake stage', () => {
  let state = emptyLearnerState();
  state = addEvidence(state, 'e:future', {
    conceptId: 'future-concept', level: 'recognize', result: 'pass', source: 'lesson',
    sourceId: 'future-lesson', at: T1, detail: ''
  });
  const report = exportLearningReport(state, {now: NOW});
  assert.equal(report.concepts.length, 1);
  assert.equal(report.concepts[0].conceptId, 'future-concept');
  assert.equal(report.concepts[0].stage, null);
  assert.equal(report.concepts[0].title, 'future-concept');
  assert.equal(report.concepts[0].highestLevel, 'recognize');
  assert.equal(validateLearningReport(report).ok, true);
});

test('a project appears in projectsBuilt only once even with repeated passes', () => {
  let state = emptyLearnerState();
  for (const [index, id] of ['p1', 'p2'].entries()) {
    state = addEvidence(state, `e:project:${index}`, {
      conceptId: 'files-and-errors', level: 'build', result: 'pass', source: 'project',
      sourceId: 'bookbot', at: index ? T2 : T1, detail: 'Milestone passed.', hints: 0
    });
  }
  state = addEvidence(state, 'e:project:partial', {
    conceptId: 'files-and-errors', level: 'debug', result: 'pass', source: 'project',
    sourceId: 'other-project', at: T3, detail: 'Not a build pass.'
  });
  const report = exportLearningReport(state, {now: NOW});
  assert.equal(report.funnel.projectsBuilt, 1);
});

test('validator rejects wrong format, version, missing fields, bad rates, and non-JSON values', () => {
  const base = exportLearningReport(seedLedger(), {now: NOW, recallState: recallSeed});

  const wrongVersion = validateLearningReport({...base, version: 2});
  assert.equal(wrongVersion.ok, false);
  assert.ok(wrongVersion.issues.some(issue => issue.path === 'version'));

  const wrongFormat = validateLearningReport({...base, format: 'other'});
  assert.ok(wrongFormat.issues.some(issue => issue.path === 'format'));

  const missing = JSON.parse(JSON.stringify(base));
  delete missing.funnel.traceAttempts;
  delete missing.evidence[0].detail;
  delete missing.outcomes.hintIndependenceRate;
  const missingResult = validateLearningReport(missing);
  assert.equal(missingResult.ok, false);
  assert.ok(missingResult.issues.some(issue => issue.path === 'funnel.traceAttempts'));
  assert.ok(missingResult.issues.some(issue => issue.path === 'evidence[0].detail'));
  assert.ok(missingResult.issues.some(issue => issue.path === 'outcomes.hintIndependenceRate'));

  for (const bad of [-0.1, 1.01, '0.5', NaN, Infinity]) {
    const result = validateLearningReport({...base, outcomes: {...base.outcomes, firstPassRate: bad}});
    assert.equal(result.ok, false, `rate ${String(bad)} must fail`);
    assert.ok(result.issues.some(issue => issue.path === 'outcomes.firstPassRate'));
  }

  const nonJson = {...base, extra: {when: new Date(), fn: () => 1, undef: undefined, big: 1n}};
  const nonJsonResult = validateLearningReport(nonJson);
  assert.equal(nonJsonResult.ok, false);
  assert.ok(nonJsonResult.issues.some(issue => issue.path === 'extra.when'));
  assert.ok(nonJsonResult.issues.some(issue => issue.path === 'extra.fn'));
  assert.ok(nonJsonResult.issues.some(issue => issue.path === 'extra.undef'));
  assert.ok(nonJsonResult.issues.some(issue => issue.path === 'extra.big'));

  const cyclic = {format: LEARNING_REPORT_FORMAT, version: LEARNING_REPORT_VERSION};
  cyclic.self = cyclic;
  const cyclicResult = validateLearningReport(cyclic);
  assert.equal(cyclicResult.ok, false);
  assert.ok(cyclicResult.issues.some(issue => /cycle/.test(issue.message)));

  assert.equal(validateLearningReport(null).ok, false);
  assert.equal(validateLearningReport([]).ok, false);
  assert.equal(validateLearningReport({...base, concepts: [{...base.concepts[0], stage: 99}]}).ok, false);
  assert.equal(validateLearningReport({...base, evidence: [{...base.evidence[0], level: 'guess'}]}).ok, false);
});
