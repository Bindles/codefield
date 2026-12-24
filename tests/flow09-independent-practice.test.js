import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {
  independentChallengeFor,
  independentChallenges,
  independentQuestions
} from '../app/independent-challenges.js';
import {originalProblems} from '../app/original-problems.js';
import {problemIds} from '../app/content/problem-index.js';
import {testsFromProblem} from '../app/judge.js';
import {practiceData} from '../app/practice-data.js';
import {curriculum} from '../app/curriculum.js';
import {learnPracticeHref, nextLessonStep} from '../app/learn-hub.js';
import {nextAction} from '../app/next-step.js';
import {
  normalizeLearnerState,
  recordLessonCompletion,
  updateLearnerState,
  writeLearnerState
} from '../app/learner-state.js';
import {nextBestAction} from '../app/learning-loop-model.js';
import {normalizeRecallState} from '../app/recall-model.js';

const LESSONS = new Map(curriculum.lessons.map(lesson => [lesson.id, lesson]));
const BRIDGE_LESSONS = ['welcome', 'reading-code', 'values-types', 'functions-scope'];

function lessonRows() {
  return BRIDGE_LESSONS.map(id => {
    const lesson = LESSONS.get(id);
    return {
      id: lesson.id,
      title: lesson.title,
      summary: lesson.summary,
      language: 'javascript',
      minutes: lesson.minutes,
      level: lesson.level
    };
  });
}

test('the independent receipt challenge owns a runnable contract', () => {
  assert.equal(independentChallenges.length, 1);
  const challenge = independentChallengeFor('cf-receipt-line');
  assert.ok(challenge);
  assert.equal(challenge.title, 'Receipt Line');
  assert.equal(challenge.language, 'javascript');
  assert.equal(challenge.functionName, 'receiptLine');
  assert.equal(challenge.difficulty, 'Easy');
  assert.deepEqual(challenge.params.map(param => param.name), ['item', 'price', 'count']);
  assert.deepEqual(challenge.params.map(param => param.type), ['string', 'integer', 'integer']);
  assert.equal(challenge.returns.type, 'string');
  assert.match(challenge.starter, /function receiptLine\(item, price, count\)/);
  assert.ok(challenge.hints.length >= 3, 'three graduated hints are available');
  assert.ok(challenge.solution.includes('price * count'));

  const fn = vm.runInNewContext('(' + challenge.solution + ')');
  for (const testCase of challenge.tests) {
    assert.equal(fn(...structuredClone(testCase.args)), testCase.expected, JSON.stringify(testCase.args));
  }
  const plan = testsFromProblem(challenge);
  assert.equal(plan.tests.length, challenge.tests.length);
  assert.equal(plan.functionName, 'receiptLine');
  assert.deepEqual(plan.params.map(param => param.name), ['item', 'price', 'count']);

  // The 27 original challenges and the bundled content index stay untouched.
  assert.equal(originalProblems.length, 27);
  assert.equal(originalProblems.some(problem => problem.id === challenge.id), false);
  assert.equal(problemIds.has(challenge.id), false);
  assert.equal(independentChallengeFor('missing-challenge'), null);
});

test('Practice resolves the independent challenge offline and lists it beside live questions', async () => {
  const realFetch = globalThis.fetch;
  globalThis.fetch = async () => { throw new Error('offline'); };
  try {
    const detail = await practiceData('problem', {slug: 'cf-receipt-line'});
    assert.equal(detail.slug, 'cf-receipt-line');
    assert.equal(detail.id, 'cf-receipt-line');
    assert.equal(detail.title, 'Receipt Line');
    assert.equal(detail.source, 'independent');
    assert.equal(detail.language, 'javascript');
    assert.equal(detail.tests.length, 5);
    assert.match(detail.snippets.javascript, /function receiptLine/);
    assert.match(detail.content, /item x count = total/);
    const plan = testsFromProblem(detail);
    assert.equal(plan.tests.length, 5);
  } finally {
    globalThis.fetch = realFetch;
  }

  globalThis.fetch = async input => {
    const url = String(input);
    if (url.includes('/api/leetcode/problems')) {
      return new Response(JSON.stringify({
        total: 1,
        questions: [{slug: 'two-sum', id: 1, title: 'Two Sum', difficulty: 'Easy'}]
      }), {status: 200, headers: {'content-type': 'application/json'}});
    }
    return new Response('{}', {status: 404, headers: {'content-type': 'application/json'}});
  };
  try {
    const list = await practiceData('problems', {limit: '60', skip: '0', source: 'all'});
    const found = list.questions.find(question => question.slug === 'cf-receipt-line');
    assert.ok(found, 'independent challenge appears in the Practice list');
    assert.equal(found.title, 'Receipt Line');
    assert.equal(found.source, 'independent');
    assert.ok(independentQuestions().some(question => question.slug === 'cf-receipt-line'));
    assert.ok(list.questions.some(question => question.slug === 'two-sum'), 'live questions stay in the list');
    assert.ok(list.total >= 2);
  } finally {
    globalThis.fetch = realFetch;
  }
});

test('values-types bridges to the independent challenge and prerequisite links form a valid chain', () => {
  assert.deepEqual(curriculum.tracks[0].lessonIds, ['welcome', 'reading-code', 'values-types']);
  const welcome = LESSONS.get('welcome');
  const reading = LESSONS.get('reading-code');
  const values = LESSONS.get('values-types');
  assert.equal(welcome.prerequisites[0].lessonId, null);
  assert.equal(reading.prerequisites[0].lessonId, 'welcome');
  assert.equal(values.prerequisites[0].lessonId, 'reading-code');
  assert.equal(values.problem, 'cf-receipt-line');
  assert.equal(welcome.problem, undefined);
  assert.equal(reading.problem, undefined);
  assert.equal(values.next, 'functions-scope');
  assert.ok(independentChallengeFor(values.problem), 'the lesson problem resolves to a challenge');

  // Every prerequisite link in the start track names a real earlier lesson and
  // a Learn destination whose lesson has readable sections.
  for (const lesson of [welcome, reading, values]) {
    for (const item of lesson.prerequisites) {
      if (!item.lessonId) continue;
      assert.ok(LESSONS.has(item.lessonId), `prerequisite ${item.lessonId} exists`);
      assert.notEqual(item.lessonId, lesson.id);
      const href = './learn.html?' + new URLSearchParams({lesson: item.lessonId, language: 'javascript'});
      const url = new URL(href, 'https://codefield.local/app/');
      assert.equal(url.pathname, '/app/learn.html');
      assert.equal(url.searchParams.get('lesson'), item.lessonId);
      assert.equal(url.searchParams.get('language'), 'javascript');
      assert.ok((LESSONS.get(item.lessonId).sections || []).length > 0, 'prerequisite review target has content');
    }
  }

  const sequence = BRIDGE_LESSONS.map(id => LESSONS.get(id)).filter(Boolean);
  const step = nextLessonStep({
    sequence,
    currentLessonId: 'values-types',
    track: curriculum.tracks[0],
    tracks: curriculum.tracks,
    hasLesson: id => LESSONS.has(id)
  });
  assert.equal(step.kind, 'lesson');
  assert.equal(step.lessonId, 'functions-scope');
  assert.match(step.label, /Functions, scope, and return values/);
  assert.ok((LESSONS.get('functions-scope').sections || []).length > 0);
});

test('the lesson handoff and next recommendation point at the runnable challenge', () => {
  const href = learnPracticeHref({
    lessonId: 'values-types',
    problem: 'cf-receipt-line',
    language: 'javascript',
    fromHref: './learn.html?lesson=values-types&language=javascript'
  });
  const url = new URL(href, 'https://codefield.local/app/');
  assert.equal(url.pathname, '/app/problems-v2.html');
  assert.equal(url.searchParams.get('p'), 'cf-receipt-line');
  assert.equal(url.searchParams.get('mode'), 'problem');
  assert.equal(url.searchParams.get('fromLesson'), 'values-types');
  assert.equal(url.searchParams.get('lesson'), 'values-types');
  assert.equal(url.searchParams.get('language'), 'javascript');

  const lessons = lessonRows();
  const problems = [{slug: 'cf-receipt-line', title: 'Receipt Line'}];
  const empty = normalizeLearnerState({});
  const lessonDone = ['welcome', 'reading-code', 'values-types'].reduce(
    (state, lessonId) => recordLessonCompletion(state, {
      lessonId,
      language: 'javascript',
      surface: 'learn',
      eventId: `flow09-${lessonId}`
    }).state,
    empty
  );
  const afterLesson = nextAction({
    state: lessonDone,
    surface: 'learn',
    context: {lessonId: 'values-types', language: 'javascript'},
    lessons,
    problems
  });
  assert.equal(afterLesson.primary.kind, 'problem');
  assert.equal(afterLesson.primary.targetId, 'cf-receipt-line');
  assert.match(afterLesson.primary.href, /[?&]p=cf-receipt-line/);
  assert.match(afterLesson.primary.href, /[?&]mode=problem/);

  const memory = new Map();
  const storage = {
    getItem: key => memory.get(key) ?? null,
    setItem: (key, value) => { memory.set(key, String(value)); },
    removeItem: key => { memory.delete(key); }
  };
  writeLearnerState(storage, lessonDone);
  const solvedUpdate = updateLearnerState(storage, {
    id: 'practice-solve:cf-receipt-line',
    kind: 'problem.attempt',
    surface: 'practice',
    targetId: 'cf-receipt-line',
    slug: 'cf-receipt-line',
    language: 'javascript',
    passed: true,
    runs: 1
  });
  assert.equal(solvedUpdate.applied, true);
  assert.equal(solvedUpdate.saved, true);
  assert.equal(solvedUpdate.state.progress.problems['cf-receipt-line'].passed, true);
  assert.equal(solvedUpdate.state.progress.lessons['values-types'].completedAt !== undefined, true);
  const afterPractice = nextAction({
    state: solvedUpdate.state,
    surface: 'learn',
    context: {lessonId: 'values-types', language: 'javascript'},
    lessons,
    problems
  });
  assert.equal(afterPractice.primary.kind, 'lesson');
  assert.equal(afterPractice.primary.targetId, 'functions-scope');
  assert.match(afterPractice.primary.href, /lesson=functions-scope/);
});

test('Today promotes the current lesson challenge ahead of the next tutorial', () => {
  const lessons = lessonRows();
  const model = nextBestAction({
    state: normalizeRecallState(),
    cards: [],
    lessons,
    completedIds: new Set(['welcome', 'reading-code', 'values-types']),
    currentLessonId: 'values-types',
    path: {
      title: 'Learn',
      nextProblem: {
        slug: 'cf-receipt-line',
        title: 'Receipt Line',
        stage: 'Values, types, and the console',
        difficulty: 'Easy',
        lessonId: 'values-types'
      }
    },
    now: new Date(2026, 11, 21, 12, 0, 0).getTime()
  });
  assert.equal(model.primary.kind, 'problem');
  assert.equal(model.primary.id, 'next-problem');
  assert.match(model.primary.title, /Receipt Line/);
  assert.match(model.primary.href, /[?&]p=cf-receipt-line/);
  assert.match(model.primary.why, /independent practice challenge/);
  assert.ok(model.alternatives.some(action => action.id === 'next-tutorial'));
});

test('Learn and Practice wire the bridge and its automated link checks', () => {
  const learn = readFileSync(new URL('../app/learn.js', import.meta.url), 'utf8');
  const data = readFileSync(new URL('../app/practice-data.js', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../app/learn-redesign.css', import.meta.url), 'utf8');
  assert.match(learn, /import \{ independentChallengeFor \} from '\.\/independent-challenges\.js'/);
  assert.match(learn, /function practiceBridgeHref/);
  assert.match(learn, /function challengeForLesson/);
  assert.match(learn, /function problemPassed/);
  assert.match(learn, /link\.dataset\.nextPractice = step\.slug/);
  assert.match(learn, /secondary\.dataset\.nextLesson = nextLesson\.lessonId/);
  assert.match(learn, /problems: challenge \? \[\{slug: challenge\.slug, title: challenge\.title\}\] : \[\]/);
  assert.match(learn, /href: practiceBridgeHref\(lesson, challenge\.slug\)/);
  assert.match(data, /independentChallenges/);
  assert.match(data, /independentQuestions\(\)/);
  assert.match(css, /\.pill-button\.practice-next/);
  assert.match(css, /body\.learn-page \.lesson-foot \{ flex-wrap: wrap/);
});
