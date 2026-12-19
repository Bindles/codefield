#!/usr/bin/env node
// Local check for the Codefield 2.0 learning-measure export.
// Seeds a small ledger in memory, builds a report, validates it, and checks
// deterministic counts/rates. No network, no browser, no project file writes.

import {
  emptyLearnerState,
  recordEvent,
  recordLessonCompletion,
  recordProblemAttempt
} from '../app/learner-state.js';
import {
  LEARNING_REPORT_FORMAT,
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

function seed() {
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
  return {
    ...state,
    drafts: {
      secret: {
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
}

const recallState = {
  version: 2,
  cards: {
    'values-types::q1': {kind: 'quiz', seen: true, attempts: 2, correct: 1, lastResult: 'correct', reviewedAt: Date.parse(T1)},
    'arrays-loops::q1': {kind: 'quiz', seen: true, attempts: 1, correct: 0, lastResult: 'wrong', reviewedAt: Date.parse(T1)},
    'welcome::q1': {kind: 'quiz', seen: true, attempts: 1, correct: 1, lastResult: 'correct', reviewedAt: 0}
  },
  history: {}
};

const failures = [];
function expect(condition, message) {
  if (!condition) failures.push(message);
}

const state = seed();
const stateBefore = JSON.stringify(state);
const report = exportLearningReport(state, {now: NOW, recallState, includeCode: true});
expect(JSON.stringify(state) === stateBefore, 'ledger was mutated');
expect(report.format === LEARNING_REPORT_FORMAT, 'wrong format');
expect(report.generatedAt === NOW, 'wrong generatedAt');
expect(report.funnel.lessonsCompleted === 2, 'lessonsCompleted');
expect(report.funnel.problemsSolved === 2, 'problemsSolved');
expect(report.funnel.evidenceCount === 5, 'evidenceCount');
expect(report.funnel.predictAttempts === 2, 'predictAttempts');
expect(report.funnel.traceAttempts === 1, 'traceAttempts');
expect(report.funnel.projectsBuilt === 1, 'projectsBuilt');
expect(report.outcomes.firstPassRate === 0.75, 'firstPassRate');
expect(report.outcomes.delayedReviewRate === 0.5, 'delayedReviewRate');
expect(report.outcomes.hintIndependenceRate === 0.6, 'hintIndependenceRate');
expect(report.outcomes.projectCompletionRate === null, 'projectCompletionRate');
expect(report.concepts.length === 4, 'concepts');
expect(!JSON.stringify(report).includes('TOP_SECRET_CODE'), 'code leaked into report');
expect(!JSON.stringify(report).includes('secret.js'), 'draft leaked into report');

const validation = validateLearningReport(report);
expect(validation.ok, 'generated report failed validation: ' + validation.issues.map(issue => `${issue.path}: ${issue.message}`).join('; '));
expect(validateLearningReport({...report, version: 2}).ok === false, 'wrong version accepted');
expect(validateLearningReport({...report, outcomes: {...report.outcomes, firstPassRate: 1.2}}).ok === false, 'rate above 1 accepted');

const summary = measurementSummary(state, {now: NOW, recallState});
expect(summary.funnel.evidenceCount === 5, 'summary evidenceCount');
expect(summary.outcomes.firstPassRate === 0.75, 'summary firstPassRate');
expect(summary.conceptsTracked === 4, 'summary conceptsTracked');
const empty = exportLearningReport({}, {now: NOW});
expect(empty.outcomes.firstPassRate === null, 'empty firstPassRate must be null');
expect(validateLearningReport(empty).ok === true, 'empty report failed validation');

if (failures.length) {
  console.error('Learning measure check: FAILED');
  for (const failure of failures) console.error('  - ' + failure);
  process.exit(1);
}
console.log(
  `Learning measure check: passed | concepts ${report.concepts.length} | evidence ${report.funnel.evidenceCount} | ` +
  `predict ${report.funnel.predictAttempts} | trace ${report.funnel.traceAttempts} | projects ${report.funnel.projectsBuilt}`
);
