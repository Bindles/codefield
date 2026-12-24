import test from 'node:test';
import assert from 'node:assert/strict';

import {
  buildTodayModel,
  computeMasteryMap,
  computeStageReadiness,
  loopCards,
  nextBestAction
} from '../app/learning-loop-model.js';
import {recordLearningEvidence} from '../app/learning-evidence.js';
import {
  normalizeRecallState,
  recordRecallChoice,
  reviewRecallCard
} from '../app/recall-model.js';

const now = new Date(2026, 11, 2, 12, 0, 0).getTime();
const day = 24 * 60 * 60 * 1000;

const lessons = [
  {id: 'arrays', title: 'Arrays', minutes: 8, level: 'beginner', language: 'javascript', summary: 'Index and loop.'},
  {id: 'maps', title: 'Maps', minutes: 10, level: 'beginner', language: 'javascript', summary: 'Look things up.'}
];

test('stage readiness combines quiz, review, checkpoint and problem evidence', () => {
  const state = normalizeRecallState({
    cards: {
      'arrays::q0': {kind: 'quiz', seen: true, attempts: 2, correct: 1, reviewedAt: now - day, lastResult: 'wrong'},
      'checkpoint::arrays::javascript': {kind: 'checkpoint', prompt: 'Explain the loop.', seen: true, attempts: 1, correct: 1}
    },
    evidence: [
      {kind: 'checkpoint', sourceId: 'checkpoint::arrays::javascript', title: 'Arrays', result: 'pass', at: now - day}
    ]
  });
  const row = computeStageReadiness({
    id: 'core',
    title: 'Core',
    lessonIds: ['arrays'],
    problemSlugs: ['two-sum'],
    attempts: {'two-sum': {passed: true}},
    cards: [{id: 'arrays::q0', kind: 'quiz', lessonId: 'arrays'}]
  }, state);
  assert.equal(row.score, 92);
  assert.equal(row.band, 'ready');
  assert.equal(row.signals.find(signal => signal.key === 'quiz').detail, '1/2 correct · 1/1 tried');
  assert.equal(row.signals.find(signal => signal.key === 'checkpoint').detail, '1/1 passed');
  assert.equal(row.evidenceCount, 3);
});

test('a stage with no evidence is not started, not zero percent ready', () => {
  const row = computeStageReadiness({
    id: 'empty',
    title: 'Empty',
    lessonIds: ['arrays'],
    problemSlugs: [],
    cards: [{id: 'arrays::q0', kind: 'quiz', lessonId: 'arrays'}]
  }, normalizeRecallState());
  assert.equal(row.band, 'empty');
  assert.equal(row.bandLabel, 'Not started');
  assert.equal(row.score, 0);
  assert.equal(row.signals.find(signal => signal.key === 'quiz').available, false);
  assert.equal(row.signals.find(signal => signal.key === 'problems').available, false);
});

test('mastery map averages stages and preserves per-stage signals', () => {
  const state = normalizeRecallState({
    cards: {'arrays::q0': {kind: 'quiz', attempts: 1, correct: 1}}
  });
  const cards = [
    {id: 'arrays::q0', kind: 'quiz', lessonId: 'arrays'},
    {id: 'maps::q0', kind: 'quiz', lessonId: 'maps'}
  ];
  const map = computeMasteryMap({
    stages: [
      {id: 'one', title: 'One', lessonIds: ['arrays'], cards},
      {id: 'two', title: 'Two', lessonIds: ['maps'], cards}
    ],
    state
  });
  assert.equal(map.stages.length, 2);
  assert.equal(map.started, 1);
  assert.equal(map.total, 2);
  assert.ok(map.score > 0 && map.score < 60);
});

test('due reviews are the first recommendation and the reason names the schedule', () => {
  const state = normalizeRecallState();
  recordRecallChoice(state, 'arrays::q0', 0, true, now - 3 * day);
  reviewRecallCard(state, 'arrays::q0', 'good', now - 3 * day);
  const cards = [{id: 'arrays::q0', kind: 'quiz', lessonId: 'arrays', position: 0, question: 'Which?', lessonTitle: 'Arrays'}];
  const result = nextBestAction({state, cards, lessons, completedIds: new Set(), now});
  assert.equal(result.primary.kind, 'review');
  assert.match(result.primary.why, /oldest review was scheduled/);
  assert.equal(result.primary.href, './learn.html?recall=1');
  assert.equal(result.actions.length >= 1, true);
});

test('a weak quiz is named with its actual accuracy', () => {
  const state = normalizeRecallState();
  recordRecallChoice(state, 'arrays::q0', 0, false, now - day);
  recordRecallChoice(state, 'arrays::q0', 1, false, now - day + 1000);
  const cards = [{id: 'arrays::q0', kind: 'quiz', lessonId: 'arrays', position: 0, question: 'Which index is last?', lessonTitle: 'Arrays', language: 'javascript'}];
  const result = nextBestAction({state, cards, lessons, completedIds: new Set(), now});
  assert.equal(result.primary.kind, 'quiz');
  assert.match(result.primary.why, /0 of 2 attempts/);
  assert.match(result.primary.href, /lesson=arrays/);
});

test('the next unfinished tutorial is recommended when nothing is due', () => {
  const result = nextBestAction({
    state: normalizeRecallState(),
    cards: [],
    lessons,
    completedIds: new Set(['arrays']),
    currentLessonId: 'arrays',
    now
  });
  assert.equal(result.primary.kind, 'learn');
  assert.match(result.primary.title, /Maps/);
  assert.match(result.primary.href, /lesson=maps/);
});

test('a path problem is included with its stage in the evidence line', () => {
  const result = nextBestAction({
    state: normalizeRecallState(),
    cards: [],
    lessons: [],
    completedIds: new Set(),
    path: {title: 'Hashing', nextProblem: {slug: 'two-sum', title: 'Two Sum', stage: 'Build an index', difficulty: 'Easy'}},
    now
  });
  assert.equal(result.primary.kind, 'problem');
  assert.match(result.primary.href, /p=two-sum/);
  assert.match(result.primary.evidence, /Build an index/);
});

test('a problem tied to the current lesson comes before the next tutorial', () => {
  const result = nextBestAction({
    state: normalizeRecallState(),
    cards: [],
    lessons,
    completedIds: new Set(['arrays']),
    currentLessonId: 'arrays',
    path: {
      title: 'Learn',
      nextProblem: {
        slug: 'cf-receipt-line',
        title: 'Receipt Line',
        stage: 'Arrays',
        difficulty: 'Easy',
        lessonId: 'arrays'
      }
    },
    now
  });
  assert.equal(result.primary.kind, 'problem');
  assert.equal(result.primary.id, 'next-problem');
  assert.match(result.primary.href, /p=cf-receipt-line/);
  assert.ok(result.alternatives.some(action => action.id === 'next-tutorial'));
});

test('a problem from another lesson stays after the next tutorial', () => {
  const result = nextBestAction({
    state: normalizeRecallState(),
    cards: [],
    lessons,
    completedIds: new Set(['arrays']),
    currentLessonId: 'arrays',
    path: {
      title: 'Learn',
      nextProblem: {
        slug: 'two-sum',
        title: 'Two Sum',
        stage: 'Maps',
        difficulty: 'Easy',
        lessonId: 'maps'
      }
    },
    now
  });
  assert.equal(result.primary.kind, 'learn');
  assert.match(result.primary.title, /Maps/);
  assert.ok(result.alternatives.some(action => action.id === 'next-problem'));
});

test('loop cards include ledger cards without duplicating quiz content', () => {
  const state = normalizeRecallState({
    cards: {'checkpoint::arrays::javascript': {kind: 'checkpoint', prompt: 'Explain the loop.', answerText: 'It visits each index once.'}}
  });
  const cards = loopCards([{id: 'arrays::q0', kind: 'quiz', lessonId: 'arrays', position: 0}], state);
  assert.equal(cards.length, 2);
  assert.equal(cards[1].kind, 'checkpoint');
  assert.equal(cards[1].always, true);
});

function seedEvidence(ledger, entries) {
  let state = ledger;
  for (const entry of entries) {
    const result = recordLearningEvidence(state, entry);
    assert.equal(result.applied, true, JSON.stringify(result.issues || result.reason));
    state = result.state;
  }
  return state;
}

test('a failed concept check becomes the weak-concept next action with the real evidence', () => {
  const state = seedEvidence({}, [{
    conceptId: 'tracing-state',
    level: 'predict',
    result: 'fail',
    source: 'lesson',
    sourceId: 'reading-code',
    detail: 'Predicted 4, actual 5.',
    at: new Date(now - day).toISOString()
  }]);
  const result = nextBestAction({state, cards: [], lessons, completedIds: new Set(), now});
  assert.equal(result.primary.kind, 'concept');
  assert.match(result.primary.title, /Trace state line by line/);
  assert.match(result.primary.title, /predict/);
  assert.match(result.primary.why, /failed/);
  assert.match(result.primary.why, /\(lesson\)/);
  assert.match(result.primary.why, /Predicted 4, actual 5/);
  assert.match(result.primary.href, /lesson=reading-code/);
  assert.equal(result.primary.label, 'Practice this concept');
  assert.equal(result.primary.conceptId, 'tracing-state');
});

test('a passed low-level check names the next missing level and never invents evidence', () => {
  const empty = nextBestAction({state: normalizeRecallState(), cards: [], lessons, completedIds: new Set(), now});
  assert.equal(empty.actions.some(action => action.kind === 'concept'), false);
  assert.equal(buildTodayModel({state: normalizeRecallState(), cards: [], lessons, completedIds: new Set(), now}).weakConcept, null);

  const state = seedEvidence({}, [{
    conceptId: 'tracing-state',
    level: 'predict',
    result: 'pass',
    source: 'lesson',
    sourceId: 'reading-code',
    at: new Date(now - day).toISOString()
  }]);
  const result = nextBestAction({state, cards: [], lessons, completedIds: new Set(), now});
  assert.equal(result.primary.kind, 'concept');
  assert.match(result.primary.title, /next trace/);
  assert.match(result.primary.why, /passed predict/);
  assert.match(result.primary.why, /no trace evidence yet/);
});

test('a later pass resolves an earlier failure, and full transfer evidence is not weak', () => {
  const resolved = seedEvidence({}, [
    {conceptId: 'tracing-state', level: 'predict', result: 'fail', source: 'lesson', sourceId: 'reading-code', at: new Date(now - 2 * day).toISOString()},
    {conceptId: 'tracing-state', level: 'trace', result: 'pass', source: 'practice', sourceId: 'trace-1', at: new Date(now - day).toISOString()}
  ]);
  const afterPass = buildTodayModel({state: resolved, cards: [], lessons, completedIds: new Set(), now});
  assert.equal(afterPass.weakConcept.nextLevel, 'debug');
  assert.match(afterPass.weakConcept.why, /passed trace/);

  const complete = seedEvidence({}, [{
    conceptId: 'tracing-state', level: 'transfer', result: 'pass', source: 'practice', sourceId: 'transfer-1', at: new Date(now - day).toISOString()
  }]);
  const today = buildTodayModel({state: complete, cards: [], lessons, completedIds: new Set(), now});
  assert.equal(today.weakConcept, null);
  assert.notEqual(today.continueAction.kind, 'concept');
});

test('an active project becomes Continue with milestone, next test, and last-edited time', () => {
  const today = buildTodayModel({
    state: normalizeRecallState(),
    cards: [],
    lessons,
    completedIds: new Set(),
    activeProject: {
      id: 'bookbot',
      title: 'BookBot',
      milestone: 'Count words',
      nextTest: 'handles a missing file',
      href: './projects.html#bookbot',
      lastEditedAt: new Date(now - 2 * day).toISOString()
    },
    now
  });
  assert.equal(today.continueAction.kind, 'project');
  assert.equal(today.continueAction.title, 'Continue “BookBot”');
  assert.equal(today.continueAction.href, './projects.html#bookbot');
  assert.match(today.continueAction.why, /Current milestone: Count words/);
  assert.match(today.continueAction.why, /Next test: handles a missing file/);
  assert.match(today.continueAction.why, /Last edited 2 days ago/);
  assert.equal(today.activeProject.title, 'BookBot');
});

test('an active project without a next step is ignored and unsafe links fall back to projects', () => {
  const noStep = nextBestAction({
    state: normalizeRecallState(), cards: [], lessons, completedIds: new Set(),
    activeProject: {title: 'Only a title'}, now
  });
  assert.equal(noStep.actions.some(action => action.kind === 'project'), false);

  const fallback = nextBestAction({
    state: normalizeRecallState(), cards: [], lessons, completedIds: new Set(),
    activeProject: {title: 'Notes API', nextStep: 'Add the POST route', href: 'javascript:alert(1)'}, now
  });
  assert.equal(fallback.primary.kind, 'project');
  assert.equal(fallback.primary.href, './projects.html');
  assert.match(fallback.primary.why, /Next step: Add the POST route/);
});

test('Today due counts, drill minutes, plan defaults, and trace insight stay honest', () => {
  const empty = buildTodayModel({state: normalizeRecallState(), cards: [], lessons, completedIds: new Set(), now});
  assert.equal(empty.dueCount, 0);
  assert.equal(empty.dueMinutes, 0);
  assert.deepEqual(empty.plan, {weeklyIntent: '', minutes: 0});
  assert.equal(empty.recentTraceInsight, '');
  assert.ok(empty.alternatives.length <= 4);

  let state = normalizeRecallState();
  const cards = Array.from({length: 6}, (_, index) => ({
    id: `due-${index}`, kind: 'quiz', lessonId: 'arrays', position: index,
    question: `Question ${index}`, options: ['A', 'B'], answer: 0
  }));
  for (const card of cards) {
    recordRecallChoice(state, card.id, 0, true, now - 4 * day);
    reviewRecallCard(state, card.id, 'good', now - 4 * day);
  }
  const due = buildTodayModel({state, cards, lessons, completedIds: new Set(), now});
  assert.equal(due.dueCount, 6);
  assert.equal(due.dueMinutes, 4);
  assert.equal(due.continueAction.kind, 'review');
  assert.ok(due.alternatives.length <= 4);

  const withPlan = buildTodayModel({
    state: normalizeRecallState(), cards: [], lessons, completedIds: new Set(),
    plan: {weeklyIntent: '  Finish Stage 0  ', minutes: '20', extra: 'kept'}, now
  });
  assert.equal(withPlan.plan.weeklyIntent, 'Finish Stage 0');
  assert.equal(withPlan.plan.minutes, 20);
  assert.equal(withPlan.plan.extra, 'kept');
  const badPlan = buildTodayModel({state: normalizeRecallState(), cards: [], lessons, completedIds: new Set(), plan: {minutes: -5}, now});
  assert.equal(badPlan.plan.minutes, 0);

  const traced = seedEvidence({}, [
    {conceptId: 'tracing-state', level: 'trace', result: 'pass', source: 'practice', sourceId: 'trace-1', detail: 'The loop skipped the last item because i < len ran before the increment.', at: new Date(now - day).toISOString()},
    {conceptId: 'tracing-state', level: 'trace', result: 'fail', source: 'practice', sourceId: 'trace-2', detail: 'Latest failed trace.', at: new Date(now - 1000).toISOString()}
  ]);
  const insight = buildTodayModel({state: traced, cards: [], lessons, completedIds: new Set(), now});
  assert.equal(insight.recentTraceInsight, 'The loop skipped the last item because i < len ran before the increment.');
});
