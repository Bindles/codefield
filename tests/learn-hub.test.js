import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import {
  LEARN_FIRST_LESSONS,
  LEARN_HUB_ROUTES,
  learnHref,
  learnPracticeHref,
  nextLessonStep,
  readHubLessonCompletions,
  recordHubLessonCompletion,
  rememberLearnContext,
  resolveLearnContext,
  resolveLearnRoute
} from '../app/learn-hub.js';
import { resolveContext, readSavedContext } from '../app/session-context.js';
import { emptyLearnerState, readLearnerState, recordLessonCompletion, solvedProblemKeys } from '../app/learner-state.js';
import { LEGACY_KEYS, learnProgressSnapshot, learningPathsSnapshot, migrateLearnerState, problemTrailsSnapshot, recordBugHuntSolve, saveBugHuntDraft, saveLearnDraft, saveLearnResume, updateProblemTrailsState } from '../app/learner-state-migrate.js';
import { curriculum as coreCurriculum } from '../app/curriculum.js';
import { curriculumIndex } from '../app/content/curriculum-index.js';
import { checkLearnHub } from '../tools/learn-hub-check.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const app = join(root, 'app');

function memoryStorage(initial = {}) {
  const values = new Map(Object.entries(initial));
  return {
    get length() { return values.size; },
    key: index => [...values.keys()][index] ?? null,
    getItem: key => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: key => values.delete(key)
  };
}

function redirectFor(html) {
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(match => match[1]);
  const script = scripts.find(source => source.includes('location.replace(next)'));
  assert.ok(script, 'alias page has a redirect script');
  let captured = '';
  const location = {
    href: 'https://codefield.local/app/beginner.html?language=rust&journey=first&lesson=arrays-loops#code',
    search: '?language=rust&journey=first&lesson=arrays-loops',
    hash: '#code',
    replace(url) { captured = String(url); }
  };
  vm.runInNewContext(script, { URL, URLSearchParams, location });
  return captured;
}

test('the hub map classifies every Learn route with one hub and real links back', async () => {
  assert.equal(LEARN_HUB_ROUTES.filter(entry => entry.role === 'hub').length, 1);
  assert.equal(LEARN_HUB_ROUTES.find(entry => entry.role === 'hub').route, 'learn.html');
  assert.deepEqual(
    LEARN_HUB_ROUTES.filter(entry => entry.role === 'alias').map(entry => entry.route).sort(),
    ['beginner.html', 'first-problem.html', 'learn-v2.html']
  );
  for (const entry of LEARN_HUB_ROUTES) assert.ok(existsSync(join(app, entry.route)), entry.route + ' exists');
  const jobs = new Map();
  for (const entry of LEARN_HUB_ROUTES.filter(item => item.role !== 'hub' && item.role !== 'alias')) {
    assert.equal(entry.distinctJob, true, entry.route + ' needs a distinct job');
    assert.equal(jobs.has(entry.jobId), false, entry.route + ' repeats a job ID');
    jobs.set(entry.jobId, entry.route);
    const source = await readFile(join(app, entry.backFile), 'utf8');
    assert.ok(source.includes(entry.backNeedle), entry.route + ' has a Learn link back');
    assert.match(entry.backHref, /^\.\/learn\.html/);
  }
});

test('old Learn aliases keep the query, hash, and explicit lesson', async () => {
  for (const route of ['learn-v2.html', 'beginner.html', 'first-problem.html']) {
    const html = await readFile(join(app, route), 'utf8');
    const target = redirectFor(html);
    const url = new URL(target);
    assert.equal(url.pathname, '/app/learn.html');
    assert.equal(url.searchParams.get('language'), 'rust');
    assert.equal(url.searchParams.get('journey'), 'first');
    assert.equal(url.searchParams.get('lesson'), 'arrays-loops', 'an explicit lesson is kept');
    assert.equal(url.hash, '#code', 'the hash is kept');
  }
});

test('old Learn aliases choose a first lesson only when no lesson is named', () => {
  const rust = resolveLearnRoute('./beginner.html?language=rust&course=rust#top');
  assert.equal(rust.kind, 'alias');
  assert.equal(rust.canonical, 'learn.html');
  const url = new URL(rust.redirectHref, 'https://codefield.local/app/');
  assert.equal(url.searchParams.get('lesson'), 'rust-first-steps');
  assert.equal(url.searchParams.get('language'), 'rust');
  assert.equal(url.searchParams.get('course'), 'rust');
  assert.equal(url.hash, '#top');

  const python = new URL(resolveLearnRoute('./first-problem.html?language=python&journey=first').redirectHref, 'https://codefield.local/app/');
  assert.equal(python.searchParams.get('language'), 'python');
  assert.equal(python.searchParams.get('journey'), 'first');
  assert.equal(python.searchParams.has('lesson'), false, 'languages without a fixed first lesson leave Learn to choose');
});

test('learn route resolution handles hub, tracks, labs, unknown, and bad URLs', () => {
  assert.equal(resolveLearnRoute('./learn.html?lesson=welcome').kind, 'hub');
  const ruby = resolveLearnRoute('./ruby-trail.html');
  assert.equal(ruby.kind, 'track');
  assert.equal(ruby.canonical, 'ruby-trail.html');
  assert.equal(resolveLearnRoute('./learning-lab.html').kind, 'lab');
  assert.equal(resolveLearnRoute('./missing-page.html').kind, 'unknown');
  assert.equal(resolveLearnRoute('javascript:alert(1)').kind, 'invalid');
  assert.equal(resolveLearnRoute('./beginner.html?language=rust&lesson=intro').redirectHref, './learn.html?language=rust&lesson=intro');
});

test('the combined Learn catalog has no duplicate lesson or track IDs and valid first lessons', () => {
  const lessons = [...coreCurriculum.lessons, ...curriculumIndex.lessons];
  const tracks = [...coreCurriculum.tracks, ...curriculumIndex.tracks];
  assert.equal(new Set(lessons.map(lesson => lesson.id)).size, lessons.length);
  assert.equal(new Set(tracks.map(track => track.id)).size, tracks.length);
  const ids = new Set(lessons.map(lesson => lesson.id));
  for (const [language, id] of Object.entries(LEARN_FIRST_LESSONS)) {
    assert.ok(ids.has(id), `first lesson for ${language} exists: ${id}`);
  }
});

test('resolveLearnContext reads URL, saved session, defaults, and reports a missing lesson', () => {
  const lessons = [{ id: 'welcome' }, { id: 'rust-first-steps' }];
  const saved = memoryStorage({
    'codefield.session.context.v1': JSON.stringify({
      version: 1,
      context: { project: 'proj-1', file: 'notes.md', language: 'rust', lesson: 'gone-lesson', view: 'lesson' }
    })
  });
  const resolved = resolveLearnContext({ href: './learn.html', storage: saved, lessons });
  assert.equal(resolved.context.project, 'proj-1');
  assert.equal(resolved.context.file, 'notes.md');
  assert.equal(resolved.context.language, 'rust');
  assert.equal(resolved.context.lesson, '');
  assert.equal(resolved.needsRecovery, true);
  assert.equal(resolved.issues[0].field, 'lesson');
  assert.equal(resolved.issues[0].source, 'session');
  assert.match(resolved.recovery[0], /Open Learn/);

  const fromUrl = resolveLearnContext({ href: './learn.html?lesson=welcome&language=python', lessons });
  assert.equal(fromUrl.context.lesson, 'welcome');
  assert.equal(fromUrl.context.language, 'python');
  assert.equal(fromUrl.context.runtime, 'python');
  assert.equal(fromUrl.context.view, 'lesson');
});

test('rememberLearnContext saves one lesson context for the next surface', () => {
  const storage = memoryStorage();
  const saved = rememberLearnContext(storage, { lessonId: 'welcome', language: 'python' });
  assert.equal(saved.lesson, 'welcome');
  assert.equal(saved.language, 'python');
  assert.equal(saved.view, 'lesson');
  assert.equal(readSavedContext(storage).lesson, 'welcome');
});

test('learnPracticeHref keeps the Learn context and opens Practice in problem view', () => {
  const saved = {
    project: 'proj-1',
    file: 'notes.md',
    language: 'javascript',
    runtime: 'javascript',
    view: 'lesson'
  };
  const href = learnPracticeHref({
    lessonId: 'welcome',
    problem: 'two-sum',
    language: 'rust',
    fromHref: './learn.html?lesson=welcome&language=javascript&journey=first',
    savedContext: saved
  });
  const url = new URL(href, 'https://codefield.local/app/');
  assert.equal(url.pathname, '/app/problems-v2.html');
  assert.equal(url.searchParams.get('p'), 'two-sum');
  assert.equal(url.searchParams.get('mode'), 'problem');
  assert.equal(url.searchParams.get('lesson'), 'welcome');
  assert.equal(url.searchParams.get('fromLesson'), 'welcome');
  assert.equal(url.searchParams.get('language'), 'rust');
  assert.equal(url.searchParams.get('project'), 'proj-1');
  assert.equal(url.searchParams.get('file'), 'notes.md');
  assert.equal(url.searchParams.get('journey'), 'first');
  assert.equal(url.searchParams.has('runtime'), false, 'a stale runtime is not carried to a new language');
  assert.equal(resolveContext({ href, saved: {}, checks: { problem: () => true, file: () => true } }).context.problem, 'two-sum');
  assert.equal(learnPracticeHref({ lessonId: 'welcome', problem: '' }), '');
  assert.equal(learnHref({ lessonId: 'welcome', language: 'python', extra: { journey: 'first' }, hash: 'code' }), './learn.html?lesson=welcome&language=python&journey=first#code');
});

test('nextLessonStep follows the track, then the path exit', () => {
  const sequence = [{ id: 'a', title: 'A' }, { id: 'b', title: 'B' }];
  const next = nextLessonStep({ sequence, currentLessonId: 'a', track: { id: 't1', lessonIds: ['a', 'b'] }, tracks: [] });
  assert.deepEqual(next, { kind: 'lesson', lessonId: 'b', label: 'Next: B →', reason: 'next-in-track' });

  const tracks = [
    { id: 't1', title: 'First', language: 'ruby', lessonIds: ['a', 'b'] },
    { id: 't2', title: 'Second', language: 'go', lessonIds: ['c'] },
    { id: 'learning', title: 'Learning to Learn', language: 'learning', lessonIds: ['l1'] }
  ];
  const trackExit = nextLessonStep({ sequence, currentLessonId: 'b', track: tracks[0], tracks });
  assert.equal(trackExit.lessonId, 'c');
  assert.equal(trackExit.label, 'Next path: Second →');
  assert.equal(nextLessonStep({ sequence, currentLessonId: 'b', track: tracks[0], tracks, hasLesson: () => false }), null);

  const lab = nextLessonStep({ sequence: [{ id: 'l1', title: 'L1' }], currentLessonId: 'l1', track: tracks[2], tracks });
  assert.equal(lab.kind, 'lab');
  assert.equal(lab.href, './learning-lab.html#focus-lab');

  const finalTrack = { id: 't3', title: 'Last', language: 'rust', lessonIds: ['z'] };
  const review = nextLessonStep({ sequence: [{ id: 'z', title: 'Z' }], currentLessonId: 'z', track: finalTrack, tracks: [...tracks, finalTrack] });
  assert.equal(review.kind, 'review');
  assert.match(review.href, /^\.\/learning-paths\.html\?path=t3$/);
});

test('the shared completion adapter migrates old Learn progress once and dedupes repeats', () => {
  const storage = memoryStorage({
    'codefield.learn.v1': JSON.stringify({
      completed: { welcome: '2026-12-01T00:00:00.000Z', 'ltl-01-loop': '2026-12-02T00:00:00.000Z' },
      xp: 25
    })
  });
  const migrated = readHubLessonCompletions(storage);
  assert.equal(migrated.welcome, '2026-12-01T00:00:00.000Z');
  assert.equal(migrated['ltl-01-loop'], '2026-12-02T00:00:00.000Z');
  assert.ok(storage.getItem('codefield.learn.v1'), 'the old key stays for rollback');

  const first = recordHubLessonCompletion(storage, { lessonId: 'arrays-loops', language: 'javascript', title: 'Arrays and loops', at: '2026-12-18T10:00:00.000Z' });
  assert.equal(first.applied, true);
  assert.equal(first.saved, true);
  const after = readHubLessonCompletions(storage);
  assert.equal(after['arrays-loops'], '2026-12-18T10:00:00.000Z');
  assert.equal(Object.keys(after).filter(id => id === 'arrays-loops').length, 1);

  const repeat = recordHubLessonCompletion(storage, { lessonId: 'arrays-loops', language: 'javascript', title: 'Arrays and loops' });
  assert.equal(repeat.applied, false);
  assert.equal(repeat.reason, 'duplicate');
  assert.equal(readHubLessonCompletions(storage)['arrays-loops'], '2026-12-18T10:00:00.000Z');

  assert.equal(recordHubLessonCompletion(memoryStorage(), { lessonId: '' }).applied, false);
  const blocked = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } };
  assert.deepEqual(readHubLessonCompletions(blocked), {});
  assert.equal(recordHubLessonCompletion(blocked, { lessonId: 'welcome' }).saved, false);

  const storedLedger = recordLessonCompletion(emptyLearnerState(), {
    lessonId: 'stored', language: 'javascript', at: '2026-12-05T00:00:00.000Z'
  }).state;
  const values = new Map([
    ['codefield.learner.v1', JSON.stringify(storedLedger)],
    ['codefield.learn.v1', JSON.stringify({ completed: { welcome: '2026-12-06T00:00:00.000Z' } })]
  ]);
  const quotaStorage = {
    getItem: key => values.has(key) ? values.get(key) : null,
    setItem() { throw new Error('QuotaExceededError'); },
    removeItem: key => values.delete(key)
  };
  const quotaRead = readHubLessonCompletions(quotaStorage);
  assert.deepEqual(Object.keys(quotaRead), ['stored'], 'a failed migration write does not leak unsaved legacy completions');
  assert.equal(quotaStorage.getItem('codefield.learn.v1')?.includes('2026-12-06'), true, 'the legacy key stays intact');
  const quotaWrite = recordHubLessonCompletion(quotaStorage, { lessonId: 'next', language: 'javascript' });
  assert.equal(quotaWrite.saved, false, 'a quota failure reports no save');
  assert.equal(quotaStorage.getItem('codefield.learner.v1').includes('lesson:next'), false, 'failed write leaves stored data unchanged');
});

test('Original track reads solved challenges from the shared learner ledger', async () => {
  const source = await readFile(join(app, 'original-track.js'), 'utf8');
  assert.match(source, /from '\.\/learner-state\.js'/);
  assert.match(source, /from '\.\/learner-state-migrate\.js'/);
  assert.match(source, /migrateLearnerState\(storage,\s*\{[^}]*write:\s*true/);
  assert.match(source, /solvedProblemKeys\(readLearnerState\(storage\)\)/);
  assert.doesNotMatch(source, /codefield\.practice\.v1/);

  const storage = memoryStorage({
    'codefield.practice.v1': JSON.stringify({
      attempts: {
        'cf-lantern-charge': { passed: true, runs: 1 },
        'cf-first-return': { passed: false, runs: 1 }
      }
    })
  });
  migrateLearnerState(storage, { write: true });
  assert.deepEqual(solvedProblemKeys(readLearnerState(storage)), ['cf-lantern-charge']);
});

test('Bug Hunt reads and writes the shared learner ledger', async () => {
  const source = await readFile(join(app, 'bug-hunt.js'), 'utf8');
  assert.match(source, /from '\.\/learner-state\.js'/);
  assert.match(source, /from '\.\/learner-state-migrate\.js'/);
  assert.match(source, /migrateLearnerState\(\w+,\s*\{[^}]*write:\s*true/);
  assert.match(source, /saveBugHuntDraft\(/);
  assert.match(source, /recordBugHuntSolve\(/);
  assert.doesNotMatch(source, /codefield\.bughunts\.v1/);

  const storage = memoryStorage({
    [LEGACY_KEYS.bugHunts]: JSON.stringify({
      drafts: { 'js-off-by-one-sum': 'old draft' },
      solved: { 'js-off-by-one-sum': { at: '2026-12-01T10:00:00.000Z', diagnosisMatched: true } }
    })
  });
  const migrated = migrateLearnerState(storage, { write: true, now: '2026-12-20T00:00:00.000Z' });
  assert.equal(migrated.changed, true);
  assert.equal(readLearnerState(storage).progress.labs['bug-hunt:js-off-by-one-sum'].passed, true);
  assert.equal(saveBugHuntDraft(storage, { packId: 'py-stale-window', code: 'new draft', now: '2026-12-20T10:00:00.000Z' }), true);
  assert.equal(readLearnerState(storage).drafts['bug-hunt:py-stale-window'].code, 'new draft');
  const solved = recordBugHuntSolve(storage, { packId: 'py-stale-window', now: '2026-12-20T10:05:00.000Z' });
  assert.equal(solved.applied, true);
  assert.equal(readLearnerState(storage).progress.labs['bug-hunt:py-stale-window'].passed, true);
});

test('Learning Paths reads attempts, completions and recall from the migrated ledger', async () => {
  const practice = JSON.stringify({ attempts: { 'two-sum': { passed: true, runs: 2, at: '2026-12-23T10:00:00.000Z', language: 'javascript' } }, solutions: [{ slug: 'valid-parens', passed: true }] });
  const learn = JSON.stringify({ completed: { welcome: '2026-12-23T09:00:00.000Z', 'arrays:rust': '2026-12-23T09:30:00.000Z' } });
  const recall = JSON.stringify({ cards: { 'welcome::q0': { seen: true, attempts: 1 } }, history: { '2026-12-23': 2 } });
  const storage = memoryStorage({
    [LEGACY_KEYS.practice]: practice,
    [LEGACY_KEYS.learn]: learn,
    [LEGACY_KEYS.recall]: recall
  });

  const snapshot = learningPathsSnapshot(storage);
  assert.equal(snapshot.attempts['two-sum'].passed, true);
  assert.equal(snapshot.attempts['two-sum'].runs, 2);
  assert.equal(snapshot.solutions[0].slug, 'valid-parens');
  assert.equal(snapshot.learnProgress.completed.welcome, '2026-12-23T09:00:00.000Z');
  assert.equal(snapshot.learnProgress.completed.arrays, '2026-12-23T09:30:00.000Z');
  assert.equal(snapshot.recall.cards['welcome::q0'].seen, true);
  assert.ok(storage.getItem('codefield.learner.v1'), 'snapshot migrates into the ledger');
  assert.equal(storage.getItem(LEGACY_KEYS.practice), practice, 'old Practice key stays untouched');
  assert.equal(storage.getItem(LEGACY_KEYS.learn), learn, 'old Learn key stays untouched');
  assert.equal(storage.getItem(LEGACY_KEYS.recall), recall, 'old Recall key stays untouched');

  const ledger = JSON.stringify({ version: 1, progress: { problems: { 'two-sum': { slug: 'two-sum', passed: false, runs: 3, at: '', language: 'python' } } } });
  const withLedger = memoryStorage({ [LEGACY_KEYS.practice]: practice, 'codefield.learner.v1': ledger });
  const merged = learningPathsSnapshot(withLedger).attempts['two-sum'];
  assert.equal(merged.passed, true, 'a legacy pass is not lost');
  assert.equal(merged.runs, 3, 'ledger run count is kept');
  assert.equal(merged.language, 'python', 'ledger language is kept');
});

test('Learning Paths source reads the shared ledger instead of old keys', async () => {
  const source = await readFile(join(app, 'learning-paths.js'), 'utf8');
  assert.match(source, /from '\.\/learner-state-migrate\.js'/);
  assert.match(source, /learningPathsSnapshot\(/);
  assert.match(source, /normalizeRecallState\(/);
  assert.doesNotMatch(source, /localStorage\.getItem\('codefield\.practice\.v1'\)/);
  assert.doesNotMatch(source, /localStorage\.getItem\('codefield\.learn\.v1'\)/);
  assert.doesNotMatch(source, /loadRecallState\(/);
});

test('Problem Trails migrates old keys once and reads/writes the shared learner ledger', async () => {
  const old = {
    [LEGACY_KEYS.practice]: JSON.stringify({
      attempts: { 'two-sum': { passed: true, runs: 2, at: '2026-12-01T10:00:00.000Z' } },
      drafts: { 'contains-duplicate:python': 'def f(): pass' }
    }),
    [LEGACY_KEYS.practiceVisited]: JSON.stringify({ 'two-sum': '2026-12-01T10:00:00.000Z' }),
    [LEGACY_KEYS.practiceAchievements]: JSON.stringify({ first: '2026-12-01T10:00:00.000Z' }),
    [LEGACY_KEYS.bookmarks]: JSON.stringify(['two-sum']),
    [LEGACY_KEYS.trailLabs]: JSON.stringify({ search: 2 }),
    [LEGACY_KEYS.trailsView]: JSON.stringify({ trail: 'index' }),
    'codefield.trails.check.two-sum': JSON.stringify(true),
    [LEGACY_KEYS.practiceLast]: JSON.stringify({ slug: 'two-sum', title: 'Two Sum', language: 'javascript' })
  };
  const storage = memoryStorage(old);
  const snapshot = problemTrailsSnapshot(storage, { now: '2026-12-23T10:00:00.000Z' });
  assert.equal(snapshot.attempts['two-sum'].passed, true);
  assert.equal(snapshot.drafts['contains-duplicate:python'], true);
  assert.equal(snapshot.visited['two-sum'], '2026-12-01T10:00:00.000Z');
  assert.ok(snapshot.achievements.first);
  assert.deepEqual(snapshot.bookmarks, ['two-sum']);
  assert.equal(snapshot.trailLabs.search, 2);
  assert.equal(snapshot.trailsView.trail, 'index');
  assert.equal(snapshot.trailChecks['two-sum'], true);
  assert.equal(snapshot.last.slug, 'two-sum');
  for (const [key, value] of Object.entries(old)) {
    assert.equal(storage.getItem(key), value, `old key untouched: ${key}`);
  }

  assert.equal(updateProblemTrailsState(storage, { bookmarks: [], trailChecks: { 'two-sum': true, 'valid-parens': true }, trailLabs: { search: 3 }, trailsView: { trail: 'search' } }, { now: '2026-12-23T11:00:00.000Z' }), true);
  const after = problemTrailsSnapshot(storage, { now: '2026-12-23T12:00:00.000Z' });
  assert.deepEqual(after.bookmarks, [], 'a removed bookmark is not resurrected by the old key');
  assert.deepEqual(after.trailChecks, { 'two-sum': true, 'valid-parens': true });
  assert.equal(after.trailLabs.search, 3);
  assert.equal(after.trailsView.trail, 'search');
  assert.equal(storage.getItem(LEGACY_KEYS.bookmarks), JSON.stringify(['two-sum']), 'old trail keys stay read-only');
  assert.equal(readLearnerState(storage).progress.problemTrailsMigrated, true);
  assert.equal(migrateLearnerState(storage, { write: true }).changed, false, 'further migration does not undo trail writes');

  const source = await readFile(join(app, 'problem-trails.js'), 'utf8');
  assert.match(source, /problemTrailsSnapshot/);
  assert.match(source, /updateProblemTrailsState/);
  assert.match(source, /codefield\.learner\.v1/);
  assert.doesNotMatch(source, /codefield\.practice\.v1/);
  assert.doesNotMatch(source, /codefield\.trails\.(?:bookmarks|labs|view|check\.)/);
  assert.doesNotMatch(source, /codefield\.practice\.visited\.v1/);
  assert.doesNotMatch(source, /codefield\.practice\.achievements\.v1/);
  assert.doesNotMatch(source, /codefield\.practice\.last\.v1/);
});

test('Learn and Learning Lab source use the hub helpers and the real check passes', async () => {
  const learn = await readFile(join(app, 'learn.js'), 'utf8');
  assert.match(learn, /from '\.\/learn-hub\.js'/);
  assert.match(learn, /learnPracticeHref\(/);
  assert.match(learn, /nextLessonStep\(/);
  assert.match(learn, /resolveLearnContext\(/);
  assert.match(learn, /rememberLearnContext\(/);
  assert.match(learn, /recordHubLessonCompletion\(/);
  const lab = await readFile(join(app, 'learning-lab-course.js'), 'utf8');
  assert.match(lab, /readHubLessonCompletions/);
  assert.doesNotMatch(lab, /readLearnProgress/);
  const check = await checkLearnHub();
  assert.deepEqual(check.errors, []);
});

test('Ruby Trail and Original Track use nextLessonStep for their next controls', async () => {
  const appDir = dirname(fileURLToPath(new URL('../app/learn-hub.js', import.meta.url)));
  const ruby = await readFile(join(appDir, 'ruby-trail.js'), 'utf8');
  const original = await readFile(join(appDir, 'original-track.js'), 'utf8');
  for (const source of [ruby, original]) {
    assert.match(source, /import \{[^}]*nextLessonStep[^}]*\} from '\.\/learn-hub\.js'/);
    assert.match(source, /nextLessonStep\(/);
  }
  assert.match(ruby, /function trailStep\(\)/);
  assert.match(ruby, /nextLessonStep\(\{sequence,currentLessonId:track\+':'\+index\}\)/);
  assert.match(ruby, /step\?\.lessonId/);
  assert.match(ruby, /\$\('prev'\)\.onclick/);
  assert.match(original, /nextLessonStep\(\{sequence:originalProblems,currentLessonId:p\.id\}\)/);
  assert.match(original, /step\?\.lessonId/);
  assert.match(original, /'Next guide →'/);
  assert.match(original, /history\.replaceState\(null,'','\?problem='/);
});

test('track page sequences follow the shared nextLessonStep order', async () => {
  const {lessons} = await import('../app/ruby-trail-content.js');
  const sequence = lessons.map((row, index) => ({id: `learn:${index}`, title: row.title}));
  assert.ok(sequence.length > 2);
  assert.equal(nextLessonStep({sequence, currentLessonId: 'learn:0'}).lessonId, 'learn:1');
  assert.equal(nextLessonStep({sequence, currentLessonId: `learn:${sequence.length - 1}`}), null);
  const {originalProblems} = await import('../app/original-problems.js');
  const next = nextLessonStep({sequence: originalProblems, currentLessonId: originalProblems[0].id});
  assert.equal(next.lessonId, originalProblems[1].id);
  assert.equal(next.reason, 'next-in-track');
  assert.equal(nextLessonStep({sequence: originalProblems, currentLessonId: originalProblems.at(-1).id}), null);
});

test('Learn progress reads and writes the shared ledger and never writes the old Learn key', async () => {
  const oldLearn = JSON.stringify({
    completed: { 'rl-intro': '2026-12-20T10:00:00.000Z' },
    drafts: { 'rl-intro': 'fn main() {}' },
    touchedAt: { 'rl-intro': '2026-12-20T10:00:00.000Z' },
    lastId: 'rl-intro'
  });
  const storage = memoryStorage({ 'codefield.learn.v1': oldLearn });
  const snapshot = learnProgressSnapshot(storage, { now: '2026-12-23T10:00:00.000Z' });
  assert.equal(snapshot.completed['rl-intro'], '2026-12-20T10:00:00.000Z');
  assert.equal(snapshot.drafts['rl-intro'], 'fn main() {}');
  assert.equal(snapshot.lastId, 'rl-intro');
  assert.ok(storage.getItem('codefield.learner.v1'), 'Learn progress moves into the shared ledger');
  assert.equal(storage.getItem('codefield.learn.v1'), oldLearn, 'old Learn key stays read-only');

  const draftSaved = saveLearnDraft(storage, 'rl-intro', 'fn main() { println!("hi"); }', { now: '2026-12-23T11:00:00.000Z' });
  assert.equal(draftSaved, true);
  assert.equal(readLearnerState(storage).drafts['learn:rl-intro'].code, 'fn main() { println!("hi"); }');
  assert.equal(storage.getItem('codefield.learn.v1'), oldLearn, 'draft writes do not touch the old Learn key');

  const resumeSaved = saveLearnResume(storage, 'rl-match', { language: 'rust', now: '2026-12-23T11:05:00.000Z' });
  assert.equal(resumeSaved, true);
  assert.equal(readLearnerState(storage).resume.bySurface.learn.targetId, 'rl-match');
  const after = learnProgressSnapshot(storage, { now: '2026-12-23T12:00:00.000Z' });
  assert.equal(after.drafts['rl-intro'], 'fn main() { println!("hi"); }');
  assert.equal(after.lastId, 'rl-match');
  assert.equal(storage.getItem('codefield.learn.v1'), oldLearn, 'resume writes do not touch the old Learn key');

  const learn = await readFile(join(app, 'learn.js'), 'utf8');
  assert.match(learn, /learnProgressSnapshot\(/);
  assert.match(learn, /saveLearnDraft\(/);
  assert.match(learn, /saveLearnResume\(/);
  assert.doesNotMatch(learn, /readLearnProgress/);
  assert.doesNotMatch(learn, /writeLearnProgress/);
  assert.doesNotMatch(learn, /codefield\.learn\.v1/);
  assert.doesNotMatch(learn, /from '\.\/learn-progress\.js'/);
});
