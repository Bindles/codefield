import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  LEARNER_STATE_KEY,
  LEARNER_STATE_VERSION,
  completionSummary,
  continueLearning,
  emptyLearnerState,
  getDraft,
  nextStepFor,
  normalizeLearnerState,
  readLearnerState,
  recentItems,
  recordEvent,
  recordEventInPlace,
  recordLearningEvidenceEvent,
  recordLessonCompletion,
  recordProblemAttempt,
  recordTrailCompletion,
  resumeFor,
  rubyTrailState,
  saveDraft,
  saveRubyTrailState,
  solvedProblemKeys,
  surfaceProgress,
  updateLearnerState,
  writeLearnerState
} from '../app/learner-state.js';
import {
  LEGACY_KEYS,
  migrateLearnerState,
  migrateLegacyEntries,
  needsMigration,
  readLegacyStorage
} from '../app/learner-state-migrate.js';
import { applyBackup, buildBackup, parseBackup } from '../app/backup.js';

function memoryStorage(initial = {}, { limit = Infinity, throwOnGet = false } = {}) {
  const data = new Map(Object.entries(initial));
  const size = () => [...data.entries()].reduce((sum, [key, value]) => sum + key.length + value.length, 0);
  return {
    get length() { return data.size; },
    key: index => [...data.keys()][index] ?? null,
    getItem(key) {
      if (throwOnGet) throw new Error('blocked');
      return data.has(key) ? data.get(key) : null;
    },
    setItem(key, value) {
      const next = String(value);
      const previous = data.get(key);
      const nextSize = size() - (previous === undefined ? 0 : key.length + previous.length) + key.length + next.length;
      if (nextSize > limit) throw new Error('QuotaExceededError');
      data.set(key, next);
    },
    removeItem: key => data.delete(key),
    data
  };
}

const NOW = '2026-12-18T12:00:00.000Z';
const LESSONS = [
  { id: 'welcome', title: 'Welcome', language: 'javascript' },
  { id: 'arrays-loops', title: 'Arrays', language: 'javascript' },
  { id: 'recursion', title: 'Recursion', language: 'python' }
];
const PROBLEMS = [
  { slug: 'two-sum', title: 'Two Sum' },
  { slug: 'contains-duplicate', title: 'Contains Duplicate' }
];

test('recordEvent keeps input intact; the internal in-place helper updates fresh state', () => {
  const original = emptyLearnerState();
  const snapshot = JSON.stringify(original);
  const event = { id: 'perf:1', kind: 'lesson.complete', surface: 'learn', targetId: 'welcome', at: NOW };
  const copy = recordEvent(original, event, { now: NOW });
  assert.equal(copy.applied, true);
  assert.equal(JSON.stringify(original), snapshot, 'default call never mutates the caller state');
  assert.notEqual(copy.state, original);
  const fresh = emptyLearnerState();
  const fast = recordEventInPlace(fresh, event, { now: NOW });
  assert.equal(fast.applied, true);
  assert.equal(fast.state, fresh, 'migration path reuses the fresh normalized state');
  assert.equal(fresh.activity['perf:1'].kind, 'lesson.complete');
});

test('ledger has one storage key, version one, and tolerant normalisation', () => {
  assert.equal(LEARNER_STATE_KEY, 'codefield.learner.v1');
  assert.equal(LEARNER_STATE_VERSION, 1);
  const empty = emptyLearnerState();
  assert.equal(empty.version, 1);
  assert.deepEqual(empty.progress.lessons, {});
  assert.deepEqual(empty.activity, {});
  assert.deepEqual(empty.drafts, {});
  assert.deepEqual(empty.recent, []);
  assert.deepEqual(empty.resume, { last: null, bySurface: {} });

  assert.deepEqual(normalizeLearnerState(null), empty);
  assert.deepEqual(normalizeLearnerState({ version: 99, progress: {} }), empty);
  assert.deepEqual(readLearnerState(memoryStorage({ [LEARNER_STATE_KEY]: '{bad' })), empty);
  const blocked = { getItem() { throw new Error('blocked'); } };
  assert.deepEqual(readLearnerState(blocked), empty);
});

test('the same event ID is applied once and never gives double credit', () => {
  const event = { id: 'evt-1', kind: 'lesson.complete', surface: 'learn', targetId: 'welcome', language: 'javascript', at: NOW };
  const first = recordEvent(emptyLearnerState(), event);
  assert.equal(first.applied, true);
  assert.equal(completionSummary(first.state).lessons, 1);
  const second = recordEvent(first.state, event);
  assert.equal(second.applied, false);
  assert.equal(second.reason, 'duplicate');
  assert.deepEqual(second.state, first.state);
  assert.equal(completionSummary(second.state).credits, 1);
  assert.equal(Object.keys(second.state.activity).length, 1);
});

test('the learning-evidence wrapper uses the same ledger, kind, and dedupe rule', () => {
  const event = {
    id: 'evidence:tracing-state:trace:lesson:reading-code',
    surface: 'learn',
    targetId: 'tracing-state::reading-code',
    at: NOW,
    meta: {conceptId: 'tracing-state', level: 'trace', result: 'pass', source: 'lesson', sourceId: 'reading-code'}
  };
  const first = recordLearningEvidenceEvent(emptyLearnerState(), {...event, kind: 'wrong.kind'}, {now: NOW});
  assert.equal(first.applied, true);
  const record = first.state.activity[event.id];
  assert.equal(record.kind, 'learning.evidence');
  assert.equal(record.surface, 'learn');
  assert.equal(record.meta.conceptId, 'tracing-state');
  assert.equal(record.meta.level, 'trace');
  assert.equal(Object.keys(first.state).includes('evidence'), false, 'evidence has no second top-level field');

  const second = recordLearningEvidenceEvent(first.state, event, {now: NOW});
  assert.equal(second.applied, false);
  assert.equal(second.reason, 'duplicate');
  assert.equal(Object.keys(second.state.activity).length, 1);
  assert.equal(completionSummary(second.state).credits, 0, 'evidence does not create lesson or problem credit');
});

test('one lesson completion counts once across Learn, Practice, and Trail views', () => {
  const first = recordLessonCompletion(emptyLearnerState(), {
    lessonId: 'welcome', language: 'javascript', surface: 'learn', at: NOW
  });
  assert.equal(first.applied, true);
  const repeat = recordLessonCompletion(first.state, {
    lessonId: 'welcome', surface: 'practice', language: 'javascript', at: '2026-12-18T13:00:00.000Z'
  });
  assert.equal(repeat.applied, false, 'same lesson completion is already credited');
  const otherEvent = recordEvent(first.state, {
    id: 'practice-saw-welcome', kind: 'lesson.complete', surface: 'practice', targetId: 'welcome', at: '2026-12-18T14:00:00.000Z'
  });
  assert.equal(otherEvent.applied, true);
  const state = otherEvent.state;
  for (const surface of ['learn', 'practice', 'trail']) {
    const view = surfaceProgress(state, surface);
    assert.deepEqual(view.lessons, ['welcome']);
    assert.equal(view.lessonCount, 1);
    assert.equal(view.summary.lessons, 1, surface + ' sees the same single credit');
  }
  assert.equal(completionSummary(state).credits, 1);
  assert.deepEqual(state.progress.lessons.welcome.surfaces.sort(), ['learn', 'practice']);
});

test('problem attempts and trail completions dedupe credit by target and event', () => {
  const failed = recordProblemAttempt(emptyLearnerState(), {
    slug: 'two-sum', language: 'python', passed: false, runs: 1, eventId: 'attempt-1', at: NOW
  });
  assert.equal(failed.applied, true);
  assert.deepEqual(solvedProblemKeys(failed.state), []);
  const passed = recordProblemAttempt(failed.state, {
    slug: 'two-sum', language: 'python', passed: true, runs: 2, eventId: 'attempt-2', at: '2026-12-18T12:01:00.000Z'
  });
  assert.deepEqual(solvedProblemKeys(passed.state), ['two-sum']);
  const duplicate = recordProblemAttempt(passed.state, {
    slug: 'two-sum', language: 'python', passed: true, runs: 2, eventId: 'attempt-2', at: NOW
  });
  assert.equal(duplicate.applied, false);
  const harder = recordProblemAttempt(passed.state, {
    slug: 'two-sum', variant: true, passed: true, runs: 1, eventId: 'attempt-3', at: '2026-12-18T12:02:00.000Z'
  });
  assert.deepEqual(solvedProblemKeys(harder.state), ['two-sum', 'two-sum:harder']);
  assert.equal(completionSummary(harder.state).problems, 2);
  assert.match(harder.state.resume.last.href, /variant=harder/);

  const trail = recordTrailCompletion(emptyLearnerState(), { trailKey: 'foundations', eventId: 'trail-1', at: NOW });
  assert.equal(trail.applied, true);
  assert.equal(completionSummary(trail.state).trails, 1);
  assert.equal(recordTrailCompletion(trail.state, { trailKey: 'foundations', eventId: 'trail-1' }).applied, false);
});

test('continue prefers the named surface resume, then the last resume, then next lesson', () => {
  const started = recordLessonCompletion(emptyLearnerState(), {
    lessonId: 'welcome', language: 'javascript', surface: 'learn', at: NOW, meta: { title: 'Welcome' }
  }).state;
  assert.equal(resumeFor(started, 'learn').targetId, 'welcome');
  const continued = continueLearning(started, { surface: 'learn', lessons: LESSONS, context: { language: 'javascript' } });
  assert.equal(continued.kind, 'lesson');
  assert.equal(continued.id, 'welcome');
  assert.match(continued.href, /learn\.html\?lesson=welcome&language=javascript/);

  const practice = recordProblemAttempt(started, {
    slug: 'two-sum', passed: false, language: 'python', eventId: 'p1', at: '2026-12-18T13:00:00.000Z', meta: { title: 'Two Sum' }
  }).state;
  assert.equal(resumeFor(practice).surface, 'practice');
  assert.equal(continueLearning(practice, { surface: 'learn', lessons: LESSONS }).id, 'welcome');
  assert.equal(continueLearning(practice, { lessons: LESSONS }).id, 'two-sum');

  const fresh = continueLearning(emptyLearnerState(), { lessons: LESSONS });
  assert.equal(fresh.id, 'welcome');
  assert.match(fresh.reason, /next lesson/i);
  const empty = continueLearning(emptyLearnerState(), {});
  assert.equal(empty.kind, 'playground');
  assert.equal(empty.href, './index.html');
});

test('next step is specific for Learn, Practice, Trail, and Playground', () => {
  let state = recordLessonCompletion(emptyLearnerState(), { lessonId: 'welcome', surface: 'learn', at: NOW }).state;

  const learn = nextStepFor(state, { surface: 'learn', lessons: LESSONS });
  assert.equal(learn.kind, 'lesson');
  assert.equal(learn.id, 'arrays-loops');
  assert.match(learn.href, /lesson=arrays-loops/);

  const practiceRetry = nextStepFor(state, { surface: 'practice', context: { problemSlug: 'two-sum', language: 'python' }, problems: PROBLEMS });
  assert.equal(practiceRetry.id, 'two-sum');
  assert.match(practiceRetry.reason, /Retry/);
  state = recordProblemAttempt(state, { slug: 'two-sum', passed: true, eventId: 'solved', at: NOW }).state;
  const practiceNext = nextStepFor(state, { surface: 'practice', context: { problemSlug: 'two-sum' }, problems: PROBLEMS });
  assert.equal(practiceNext.id, 'contains-duplicate');
  assert.match(practiceNext.reason, /next unsolved/);

  const trailRetry = nextStepFor(state, { surface: 'trail', context: { trailId: 'foundations', title: 'Foundations' } });
  assert.equal(trailRetry.id, 'foundations');
  assert.equal(trailRetry.surface, 'trail');
  const trailNext = nextStepFor(
    recordTrailCompletion(state, { trailKey: 'foundations', at: NOW }).state,
    { surface: 'trail', context: { trailId: 'foundations' }, trails: [{ id: 'graphs', title: 'Graphs', href: './problem-trails.html?trail=graphs' }] }
  );
  assert.equal(trailNext.id, 'graphs');
  assert.match(trailNext.reason, /next trail/);

  const playground = nextStepFor(
    saveDraft(state, { key: 'playground:python', surface: 'playground', targetId: 'python', language: 'python', code: 'print(1)', updatedAt: NOW }),
    { surface: 'playground' }
  );
  assert.equal(playground.kind, 'draft');
  assert.equal(playground.language, 'python');
  assert.match(playground.href, /index\.html\?language=python/);

  const lessonReview = nextStepFor(emptyLearnerState(), { surface: 'learn', context: { lessonId: 'recursion', language: 'python' }, lessons: LESSONS });
  assert.equal(lessonReview.id, 'recursion');
  assert.match(lessonReview.reason, /Finish/);
});

test('drafts, recent items, and resume survive normalisation', () => {
  const state = saveDraft(emptyLearnerState(), {
    key: 'practice:two-sum:python', surface: 'practice', targetId: 'two-sum:python', language: 'python',
    code: 'def solve(): pass', cursor: { start: 2, end: 5 }, lastRun: { ok: true }, updatedAt: NOW
  }, { now: NOW });
  const draft = getDraft(state, 'practice:two-sum:python');
  assert.equal(draft.code, 'def solve(): pass');
  assert.deepEqual(draft.cursor, { start: 2, end: 5 });
  assert.deepEqual(draft.lastRun, { ok: true });

  let next = recordEvent(state, {
    id: 'save-draft', kind: 'draft.save', surface: 'practice', targetId: 'two-sum:python', language: 'python',
    at: '2026-12-18T12:05:00.000Z', meta: { key: 'practice:two-sum:python', code: 'def solve(): return 1' }
  }).state;
  next = recordEvent(next, {
    id: 'visit-two-sum', kind: 'visit', surface: 'practice', targetId: 'two-sum', at: '2026-12-18T12:04:00.000Z',
    meta: { title: 'Two Sum' }
  }).state;
  assert.equal(getDraft(next, 'practice:two-sum:python').code, 'def solve(): return 1');
  assert.deepEqual(recentItems(next, 2).map(item => item.kind), ['draft', 'visit']);
  assert.equal(recentItems(next, 2)[1].title, 'Two Sum');
});

test('storage round-trip, reload, repeated update, and blocked/full storage behave safely', () => {
  const storage = memoryStorage();
  const first = updateLearnerState(storage, {
    id: 'evt-1', kind: 'lesson.complete', surface: 'learn', targetId: 'welcome', language: 'javascript', at: NOW
  }, { now: NOW });
  assert.equal(first.applied, true);
  assert.equal(first.saved, true);
  const reloaded = readLearnerState(storage);
  assert.deepEqual(reloaded, first.state);
  const repeat = updateLearnerState(storage, {
    id: 'evt-1', kind: 'lesson.complete', surface: 'learn', targetId: 'welcome', language: 'javascript', at: NOW
  }, { now: NOW });
  assert.equal(repeat.applied, false);
  assert.equal(repeat.saved, false);

  const full = memoryStorage({}, { limit: 10 });
  assert.equal(writeLearnerState(full, first.state, { now: NOW }), false);
  const blocked = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } };
  assert.equal(writeLearnerState(blocked, first.state), false);
  assert.deepEqual(readLearnerState(blocked), emptyLearnerState());

  const getter = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  try {
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw new Error('blocked'); } });
    assert.deepEqual(readLearnerState(), emptyLearnerState());
    assert.equal(writeLearnerState(undefined, first.state), false);
  } finally {
    if (getter) Object.defineProperty(globalThis, 'localStorage', getter);
    else delete globalThis.localStorage;
  }
});

test('migration maps Learn, Practice, trails, books, labs, recall, and workspace without changing old keys', () => {
  const legacy = {
    [LEGACY_KEYS.learn]: JSON.stringify({
      completed: { welcome: '2026-12-10T10:00:00.000Z', 'arrays-loops:python': true, 'recursion:rust:course': '2026-12-11T10:00:00.000Z' },
      drafts: { 'welcome:python': 'print("hi")' },
      retrievals: { 'welcome::q0': 'answer', 'welcome::q0:grade': 'good' },
      labs: { 'l1': { passed: true } },
      awards: { 'checkpoint:welcome': '2026-12-10T10:00:00.000Z' },
      xp: 75, combo: 3, bestCombo: 5, lastId: 'arrays-loops'
    }),
    [LEGACY_KEYS.practice]: JSON.stringify({
      drafts: { 'two-sum:python': 'def solve(): pass', twoSumJs: 'function solve(){}' },
      draftMeta: { 'two-sum:python': { cursor: { start: 1, end: 3 }, lastRun: { ok: true, status: 'fail', at: '2026-12-12T10:00:00.000Z' } } },
      attempts: {
        'two-sum': { runs: 2, passed: true, at: '2026-12-12T11:00:00.000Z' },
        'contains-duplicate:harder': { runs: 1, passed: false }
      },
      solutions: [{ id: 's1', slug: 'two-sum', language: 'python', name: 'Hash map', code: 'x', verified: true, at: '2026-12-12T12:00:00.000Z' }]
    }),
    [LEGACY_KEYS.practiceLast]: JSON.stringify({ slug: 'two-sum', title: 'Two Sum', language: 'python', stage: 'code' }),
    [LEGACY_KEYS.practiceVisited]: JSON.stringify({ 'two-sum': '2026-12-12T13:00:00.000Z', 'contains-duplicate': '2026-12-11T13:00:00.000Z' }),
    [LEGACY_KEYS.practiceAchievements]: JSON.stringify({ first: { at: '2026-12-12T14:00:00.000Z' } }),
    [LEGACY_KEYS.books]: JSON.stringify({ book1: { completedChapters: ['c1'], completedCheckpoints: ['q1'], lastChapterId: 'c1', updatedAt: '2026-12-09T10:00:00.000Z' } }),
    [LEGACY_KEYS.rubyTrail]: JSON.stringify({ done: { 'learn:0': true, 'learn:1': true }, notes: 'remember blocks' }),
    [LEGACY_KEYS.bookmarks]: JSON.stringify(['two-sum']),
    [LEGACY_KEYS.trailLabs]: JSON.stringify({ foundations: 2 }),
    [LEGACY_KEYS.trailsView]: JSON.stringify({ trail: 'foundations' }),
    [LEGACY_KEYS.recall]: JSON.stringify({ version: 2, cards: { 'welcome::q0': { attempts: 1 } }, history: { '2026-12-12': 1 }, evidence: [] }),
    [LEGACY_KEYS.learningLab]: JSON.stringify({ myth: { a: 1 }, interleave: { b: 2 }, planner: { topic: 'hash' } }),
    [LEGACY_KEYS.studyBoard]: JSON.stringify({ nodes: [{ id: 'n1' }] }),
    [LEGACY_KEYS.workspace]: JSON.stringify({ language: 'ruby', code: { ruby: 'puts 1', python: 'print(1)' }, history: [{ x: 1 }], versions: [{ v: 1 }], notes: 'note' }),
    [LEGACY_KEYS.workspaceDraft]: JSON.stringify({ language: 'ruby', code: 'puts :draft' }),
    [LEGACY_KEYS.notebook]: JSON.stringify({ 'welcome:python': 'print("nb")' }),
    [LEGACY_KEYS.practicePath]: 'foundations',
    [LEGACY_KEYS.practiceCustomPath]: JSON.stringify({ id: 'mine', steps: ['two-sum'] }),
    'codefield.trails.check.two-sum': JSON.stringify({ answer: 1 })
  };
  const storage = memoryStorage(legacy);
  const snapshot = Object.fromEntries(Object.keys(legacy).map(key => [key, storage.getItem(key)]));
  assert.equal(needsMigration(storage), true);

  const result = migrateLearnerState(storage, { now: NOW });
  assert.equal(result.changed, true);
  assert.equal(result.saved, true);
  assert.deepEqual(result.errors, []);
  const state = result.state;
  assert.equal(state.progress.lessons.welcome.completedAt, '2026-12-10T10:00:00.000Z');
  assert.equal(state.progress.lessons['arrays-loops'].language, 'python');
  assert.equal(state.progress.lessons.recursion.language, 'rust');
  assert.ok(state.progress.lessons.recursion.keys.includes('recursion:rust:course'));
  assert.equal(state.drafts['learn:welcome:python'].code, 'print("hi")');
  assert.deepEqual(state.progress.answers, { 'welcome::q0': 'answer', 'welcome::q0:grade': 'good' });
  assert.equal(state.progress.labs.l1.passed, true);
  assert.equal(state.progress.awards['checkpoint:welcome'], '2026-12-10T10:00:00.000Z');
  assert.equal(state.progress.xp, 75);
  assert.equal(state.progress.bestCombo, 5);
  assert.equal(state.progress.problems['two-sum'].passed, true);
  assert.equal(state.progress.problems['two-sum'].runs, 2);
  assert.equal(state.progress.problems['contains-duplicate:harder'].variant, true);
  assert.equal(state.progress.problems['contains-duplicate:harder'].passed, false);
  assert.equal(state.drafts['practice:two-sum:python'].code, 'def solve(): pass');
  assert.deepEqual(state.drafts['practice:two-sum:python'].cursor, { start: 1, end: 3 });
  assert.equal(state.drafts['practice:two-sum:python'].lastRun.ok, true);
  assert.equal(state.progress.solutions.length, 1);
  assert.deepEqual(state.progress.achievements, { first: { at: '2026-12-12T14:00:00.000Z' } });
  assert.equal(resumeFor(state, 'practice').title, 'Two Sum');
  assert.equal(resumeFor(state, 'practice').view, 'problem');
  assert.equal(state.progress.books.book1.completedChapters[0], 'c1');
  assert.deepEqual(state.progress.rubyTrail, { done: { 'learn:0': true, 'learn:1': true }, notes: 'remember blocks' });
  assert.equal(state.progress.trails['ruby-trail:learn:0'].done, true);
  assert.deepEqual(state.progress.bookmarks, ['two-sum']);
  assert.equal(state.progress.trailLabs.foundations, 2);
  assert.equal(state.progress.trailChecks['two-sum'].answer, 1);
  assert.equal(state.progress.recall.cards['welcome::q0'].attempts, 1);
  assert.equal(state.progress.learningLab.planner.topic, 'hash');
  assert.equal(state.progress.studyBoard.nodes[0].id, 'n1');
  assert.equal(state.progress.workspace.history[0].x, 1);
  assert.equal(state.progress.workspaceDraft.code, 'puts :draft');
  assert.equal(state.drafts['playground:ruby'].code, 'puts :draft', 'newer draft wins over saved workspace code');
  assert.equal(state.drafts['playground:python'].code, 'print(1)');
  assert.equal(state.drafts['notebook:welcome:python'].code, 'print("nb")');
  assert.equal(state.progress.path, 'foundations');
  assert.equal(state.progress.customPath.id, 'mine');
  assert.ok(state.recent.some(item => item.targetId === 'two-sum'));
  assert.ok(recentItems(state, 10).length > 0);
  assert.equal(completionSummary(state).lessons, 3);
  assert.equal(Object.keys(state.activity).length >= 6, true);

  for (const [key, value] of Object.entries(snapshot)) {
    assert.equal(storage.getItem(key), value, `old key untouched: ${key}`);
  }
  assert.equal(readLearnerState(storage).progress.lessons.welcome.completedAt, '2026-12-10T10:00:00.000Z');
});

test('migration is idempotent and keeps newer ledger data over legacy values', () => {
  const storage = memoryStorage({
    [LEGACY_KEYS.learn]: JSON.stringify({ completed: { welcome: NOW }, drafts: { welcome: 'old' }, xp: 50, lastId: 'welcome' }),
    [LEGACY_KEYS.practice]: JSON.stringify({ attempts: { 'two-sum': { runs: 1, passed: true, at: NOW } }, drafts: { 'two-sum': 'old code' } }),
    [LEGACY_KEYS.books]: JSON.stringify({ book1: { completedChapters: ['c1'], completedCheckpoints: [], lastChapterId: 'c1', updatedAt: NOW } })
  });
  const first = migrateLearnerState(storage, { now: NOW });
  assert.equal(first.changed, true);
  const stored = storage.getItem(LEARNER_STATE_KEY);
  const second = migrateLearnerState(storage, { now: '2026-12-19T00:00:00.000Z' });
  assert.equal(second.changed, false);
  assert.equal(second.saved, false);
  assert.equal(storage.getItem(LEARNER_STATE_KEY), stored);
  assert.equal(completionSummary(second.state).lessons, 1);
  assert.equal(completionSummary(second.state).problems, 1);

  const newer = recordLessonCompletion(second.state, { lessonId: 'arrays-loops', at: '2026-12-20T00:00:00.000Z' }).state;
  const savedNewer = saveDraft(newer, { key: 'learn:welcome', surface: 'learn', targetId: 'welcome', code: 'newer', updatedAt: '2026-12-20T00:00:00.000Z' });
  const withNewer = recordProblemAttempt(savedNewer, { slug: 'two-sum', passed: true, runs: 9, eventId: 'new-event', at: '2026-12-20T00:00:00.000Z' }).state;
  const third = migrateLearnerState(storage, { state: withNewer, now: '2026-12-21T00:00:00.000Z' });
  assert.equal(third.changed, false, 'legacy cannot overwrite a newer ledger');
  assert.equal(third.state.drafts['learn:welcome'].code, 'newer');
  assert.equal(third.state.progress.problems['two-sum'].runs, 9);
  assert.equal(third.state.progress.lessons['arrays-loops'].completedAt, '2026-12-20T00:00:00.000Z');
  assert.equal(third.state.progress.lessons.welcome.completedAt, isoOf(NOW));
});

function isoOf(value) {
  return new Date(value).toISOString();
}

test('backup includes and restores the ledger exactly', () => {
  const source = memoryStorage();
  const state = recordLessonCompletion(emptyLearnerState(), {
    lessonId: 'welcome', language: 'javascript', surface: 'learn', at: NOW, meta: { title: 'Welcome' }
  }).state;
  assert.equal(writeLearnerState(source, state, { now: NOW }), true);
  const backup = buildBackup(source, { now: new Date(NOW) });
  assert.equal(Object.hasOwn(backup.entries, LEARNER_STATE_KEY), true);
  const parsed = parseBackup(JSON.stringify(backup));

  const target = memoryStorage();
  const apply = applyBackup(target, parsed.entries);
  assert.equal(apply.restored >= 1, true);
  assert.equal(target.getItem(LEARNER_STATE_KEY), source.getItem(LEARNER_STATE_KEY));
  const restored = readLearnerState(target);
  assert.deepEqual(restored.progress.lessons.welcome, state.progress.lessons.welcome);
  assert.equal(continueLearning(restored, { lessons: LESSONS }).id, 'welcome');
});

test('empty legacy migration returns the normalized state without deep work', () => {
  const original = emptyLearnerState();
  const snapshot = JSON.stringify(original);
  const result = migrateLegacyEntries({}, { state: original, now: NOW });
  assert.equal(result.changed, false);
  assert.deepEqual(result.migratedKeys, []);
  assert.equal(JSON.stringify(original), snapshot, 'fast path keeps the caller state unchanged');
  assert.notEqual(result.state, original, 'returned state is still normalized safely');
});

test('parsed legacy entries migrate purely and report corrupt/missing keys safely', () => {
  const result = migrateLegacyEntries({
    [LEGACY_KEYS.learn]: { completed: { welcome: NOW } },
    [LEGACY_KEYS.unknown]: { x: 1 }
  }, { now: NOW });
  assert.equal(result.changed, true);
  assert.equal(result.state.progress.lessons.welcome.language, '');
  assert.equal(result.migratedKeys.includes(LEGACY_KEYS.learn), true);

  const storage = memoryStorage({ [LEGACY_KEYS.learn]: '{bad json', [LEGACY_KEYS.practice]: '[]' });
  const read = readLegacyStorage(storage);
  assert.equal(read.errors.length, 1);
  assert.match(read.errors[0], /codefield\.learn\.v1/);
  const empty = migrateLearnerState(storage, { now: NOW });
  assert.equal(empty.changed, false);
  assert.deepEqual(empty.state, emptyLearnerState());
  assert.equal(needsMigration(memoryStorage()), false);
});

test('Ruby Trail old key migrates once and the page reads the shared ledger', () => {
  const oldValue = JSON.stringify({ done: { 'learn:0': true, 'review:2': true }, notes: 'remember blocks' });
  const storage = memoryStorage({ [LEGACY_KEYS.rubyTrail]: oldValue });
  const first = migrateLearnerState(storage, { write: true, now: NOW });
  assert.equal(first.changed, true);
  assert.equal(storage.getItem(LEGACY_KEYS.rubyTrail), oldValue, 'old key is never changed');
  const saved = rubyTrailState(readLearnerState(storage));
  assert.deepEqual(saved, { done: { 'learn:0': true, 'review:2': true }, notes: 'remember blocks' });
  // Running migration again is a no-op and the page read stays the same.
  const again = migrateLearnerState(storage, { write: true, now: NOW });
  assert.equal(again.changed, false);
  assert.deepEqual(rubyTrailState(readLearnerState(storage)), saved);
  // Only the old key (read-only) and the shared ledger key exist.
  assert.deepEqual([...storage.data.keys()].sort(), [LEARNER_STATE_KEY, LEGACY_KEYS.rubyTrail].sort());
});

test('Ruby Trail page write goes to the shared ledger and never to the old key', () => {
  const oldValue = JSON.stringify({ done: { 'learn:0': true }, notes: 'old note' });
  const storage = memoryStorage({ [LEGACY_KEYS.rubyTrail]: oldValue });
  migrateLearnerState(storage, { write: true, now: NOW });
  const saved = { done: { 'learn:0': true, 'docs:1': true }, notes: 'new note' };
  assert.equal(saveRubyTrailState(storage, saved, { now: NOW }), true);
  assert.equal(storage.getItem(LEGACY_KEYS.rubyTrail), oldValue, 'old key stays byte-for-byte');
  const state = readLearnerState(storage);
  assert.deepEqual(rubyTrailState(state), saved);
  assert.deepEqual(state.progress.rubyTrail.done, saved.done);
  assert.equal(state.progress.rubyTrail.notes, 'new note');
  assert.equal(state.progress.trails['ruby-trail:learn:0'].done, true);
  assert.equal(state.progress.trails['ruby-trail:docs:1'].done, true);
  // Saving the same data again adds no duplicate event or trail credit.
  const events = Object.keys(state.activity).length;
  assert.equal(saveRubyTrailState(storage, saved, { now: NOW }), true);
  const again = readLearnerState(storage);
  assert.equal(Object.keys(again.activity).length, events);
  assert.equal(Object.keys(again.progress.trails).length, 2);
  // Full or blocked storage reports false and does not throw.
  assert.equal(saveRubyTrailState(memoryStorage({}, { limit: 10 }), saved, { now: NOW }), false);
  assert.equal(saveRubyTrailState(null, saved, { now: NOW }), false);
});

test('Ruby Trail page reads and writes the shared ledger, not the old key', async () => {
  const source = await readFile(new URL('../app/ruby-trail.js', import.meta.url), 'utf8');
  assert.match(source, /from '\.\/learner-state\.js'/);
  assert.match(source, /from '\.\/learner-state-migrate\.js'/);
  assert.match(source, /migrateLearnerState\(/);
  assert.match(source, /rubyTrailState\(/);
  assert.match(source, /saveRubyTrailState\(/);
  assert.doesNotMatch(source, /localStorage\.setItem\(/);
  assert.doesNotMatch(source, /localStorage\.getItem\(/);
});
