import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  learnTracks, learnLessons, filterLearnPath, learnLessonHref,
  completedLessonSet, rankFor, resolveActiveLessonId
} from '../app/learn-catalog.js';
import { learnCatalogSnapshot } from '../app/learner-state-migrate.js';
import { LEARNER_STATE_KEY, readLearnerState } from '../app/learner-state.js';

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('shared Learn catalog merges the core curriculum and content index', () => {
  assert.equal(learnTracks.length, 27);
  assert.equal(learnLessons.length, 330);
  assert.ok(learnLessons.some(lesson => lesson.id === 'hash-maps'));
  assert.ok(learnLessons.some(lesson => lesson.id === 'two-pointers'));
  assert.ok(learnTracks.some(track => track.title === 'Pattern Lab'));
  const totalFromTracks = new Set(learnTracks.flatMap(track => track.lessonIds || []));
  assert.equal(totalFromTracks.size, learnLessons.length);
  const track = learnTracks.find(item => item.lessonIds?.includes('two-pointers'));
  assert.ok(track);
  assert.ok(track.lessonIds.includes('two-pointers'));
});

test('spark ranks use one shared ladder', () => {
  assert.equal(rankFor(0).name, 'Curious');
  assert.equal(rankFor(150).name, 'Apprentice');
  assert.equal(rankFor(2200).name, 'Dangerous');
  assert.equal(rankFor(-10).name, 'Curious');
});

test('path picker filter matches lessons by title, summary and track title', () => {
  const all = filterLearnPath(learnTracks, learnLessons, '');
  assert.equal(all.length, learnTracks.length);
  assert.equal(all.reduce((sum, group) => sum + group.lessons.length, 0), learnLessons.length);

  const term = filterLearnPath(learnTracks, learnLessons, 'two pointers');
  assert.ok(term.length >= 1);
  assert.ok(term.some(group => group.lessons.some(lesson => lesson.id === 'two-pointers')));

  const byTrack = filterLearnPath(learnTracks, learnLessons, 'Pattern Lab');
  assert.ok(byTrack.length >= 1);
  assert.ok(byTrack.every(group => group.track.title.toLowerCase().includes('pattern lab')));
  assert.ok(byTrack.some(group => group.lessons.length > 1));

  assert.deepEqual(filterLearnPath(learnTracks, learnLessons, 'zzzz-no-such-lesson'), []);
});

test('lesson links point at the shared Learn page with the track language', () => {
  assert.equal(
    learnLessonHref({ id: 'two-pointers', language: 'javascript' }, { language: 'javascript' }),
    './learn.html?lesson=two-pointers&language=javascript'
  );
  assert.equal(
    learnLessonHref({ id: 'rust-first-steps', language: 'rust' }, { language: 'rust' }),
    './learn.html?lesson=rust-first-steps&language=rust'
  );
  assert.equal(
    learnLessonHref({ id: 'bookbot-guide' }, { language: 'python' }, { path: 'backend' }),
    './learn.html?lesson=bookbot-guide&language=python&path=backend'
  );
});

test('active lesson resolves from URL handoff, session context and progress', () => {
  const store = values => ({ getItem: key => values[key] ?? null });
  const session = store({ 'codefield.session.context.v1': JSON.stringify({ context: { lesson: 'two-pointers' } }) });
  const local = store({ 'codefield.learn.v1': JSON.stringify({ lastId: 'rust-first-steps' }) });

  assert.equal(resolveActiveLessonId({ href: 'http://127.0.0.1:8766/app/problems-v2.html?p=two-sum&fromLesson=hash-maps', sessionStorage: session, localStorage: local }), 'hash-maps');
  assert.equal(resolveActiveLessonId({ href: './learn.html?lesson=arrays-loops&fromLesson=hash-maps', sessionStorage: session, localStorage: local }), 'hash-maps');
  assert.equal(resolveActiveLessonId({ href: './learn.html?lesson=arrays-loops', sessionStorage: session, localStorage: local }), 'arrays-loops');
  assert.equal(resolveActiveLessonId({ href: './index.html', sessionStorage: session, localStorage: local }), 'two-pointers');
  assert.equal(resolveActiveLessonId({ href: './index.html', sessionStorage: store({}), localStorage: local }), 'rust-first-steps');
  assert.equal(resolveActiveLessonId({ href: './index.html', sessionStorage: store({}), localStorage: store({}) }), '');
});

test('active lesson ignores unknown ids, malformed data and bad URLs', () => {
  const store = values => ({ getItem: key => values[key] ?? null });
  const custom = [{ id: 'known' }, { id: 'other' }];
  const session = store({ 'codefield.session.context.v1': '{bad json' });
  const local = { getItem() { throw new Error('blocked'); } };

  assert.equal(resolveActiveLessonId({ href: './problems-v2.html?p=x&fromLesson=missing', lessons: custom, sessionStorage: session, localStorage: local }), '');
  assert.equal(resolveActiveLessonId({ href: './learn.html?lesson=  known  ', lessons: custom }), 'known');
  assert.equal(resolveActiveLessonId({ href: './learn.html?fromLesson=missing&lesson=other', lessons: custom }), 'other');
  assert.equal(resolveActiveLessonId({ href: 'http://[bad', lessons: custom, sessionStorage: session, localStorage: local }), '');
  assert.equal(resolveActiveLessonId({ href: './index.html', lessons: custom, sessionStorage: store({ 'codefield.session.context.v1': JSON.stringify({ context: { lesson: 42 } }) }), localStorage: store({ 'codefield.learn.v1': JSON.stringify({ lastId: '  ' }) }) }), '');
  assert.equal(resolveActiveLessonId({ lessons: custom, sessionStorage: undefined, localStorage: undefined }), '');
});

test('shared path picker uses the active lesson helper by default', () => {
  const picker = read('app/learn-path-picker.js');
  assert.match(picker, /resolveActiveLessonId/);
  assert.match(picker, /activeLessonId = null/);
  assert.ok(!picker.includes("activeLessonId = () => ''"));
  assert.match(picker, /syncActiveLinks\(\)/);
  assert.match(picker, /if \(mount\) sharedPicker = picker/);
  assert.ok(!picker.includes('setActive,'));
  assert.ok(!picker.includes('activeOverride'));
});

test('Learn catalog reads active and completed lessons from the migrated shared ledger', () => {
  const values = new Map([
    ['codefield.learn.v1', JSON.stringify({ lastId: 'rust-first-steps', completed: { 'hash-maps:python': '2026-01-01' } })]
  ]);
  const storage = {
    get length() { return values.size; },
    key: index => [...values.keys()][index] ?? null,
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: key => values.delete(key)
  };
  const old = values.get('codefield.learn.v1');
  const snapshot = learnCatalogSnapshot(storage, { now: '2026-12-23T10:00:00.000Z' });
  assert.equal(snapshot.lastId, 'rust-first-steps');
  assert.equal(snapshot.completed['hash-maps:python'], '2026-01-01T00:00:00.000Z');
  assert.equal(resolveActiveLessonId({ href: './index.html', sessionStorage: {}, localStorage: storage }), 'rust-first-steps');
  assert.equal(completedLessonSet(storage).has('hash-maps'), true);
  assert.ok(storage.getItem(LEARNER_STATE_KEY), 'old Learn data moves into the shared ledger');
  assert.equal(storage.getItem('codefield.learn.v1'), old, 'old Learn key stays read-only');
  assert.equal(readLearnerState(storage).progress.lessons['rust-first-steps'], undefined, 'lastId is resume state, not a fake completion');

  const ledgerOnly = {
    getItem: key => key === LEARNER_STATE_KEY ? JSON.stringify({
      version: 1,
      progress: { lessons: { 'arrays-loops:javascript': { completedAt: '2026-12-20T00:00:00.000Z' } }, xp: 75, combo: 2, labs: { l1: { passed: true } } },
      resume: { bySurface: { learn: { surface: 'learn', targetId: 'two-pointers' } } }
    }) : null
  };
  assert.equal(resolveActiveLessonId({ href: './index.html', sessionStorage: {}, localStorage: ledgerOnly }), 'two-pointers');
  assert.equal(completedLessonSet(ledgerOnly).has('arrays-loops'), true);
  const current = learnCatalogSnapshot(ledgerOnly).progress;
  assert.equal(current.xp, 75);
  assert.equal(current.combo, 2);
  assert.equal(current.labs.l1.passed, true);

  const catalog = read('app/learn-catalog.js');
  assert.match(catalog, /from '\.\/learner-state-migrate\.js'/);
  assert.match(catalog, /learnCatalogSnapshot\(/);
  assert.doesNotMatch(catalog, /codefield\.learn\.v1/);
  assert.doesNotMatch(catalog, /LEARN_PROGRESS_KEY/);
  assert.doesNotMatch(catalog, /readLearnProgress/);
  const picker = read('app/learn-path-picker.js');
  assert.match(picker, /learnCatalogSnapshot\(/);
  assert.doesNotMatch(picker, /readLearnProgress/);
});

test('completion reads both Learn progress and the learner ledger', () => {
  const store = new Map([
    ['codefield.learn.v1', JSON.stringify({ completed: { 'hash-maps:python': '2026-01-01', 'two-pointers': '2026-01-02' } })],
    ['codefield.learner.v1', JSON.stringify({ progress: { lessons: { 'rust-first-steps:rust': { done: true }, 'two-pointers:python': { done: true } } } })]
  ]);
  const storage = { getItem: key => store.get(key) ?? null };
  const done = completedLessonSet(storage, ['extra-lesson:go']);
  for (const id of ['hash-maps', 'two-pointers', 'rust-first-steps', 'extra-lesson']) assert.ok(done.has(id), id);
  assert.equal(done.has('arrays-loops'), false);
  assert.equal(completedLessonSet({ getItem() { return '{bad'; } }).size, 0);
});
