import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  MAIN_SURFACES,
  START_GOALS,
  backFor,
  canonicalSurface,
  completeStart,
  continueItem,
  firstUseChoices,
  hasLegacyWork,
  isFirstUse,
  nextAction,
  pageFlow,
  readStartChoice,
  saveStartChoice,
  startHref,
  startLanguages
} from '../app/next-step.js';
import { resolveFlowContext } from '../app/flow-context.js';
import { readSavedContext } from '../app/session-context.js';
import {
  emptyLearnerState,
  readLearnerState,
  recordEvent,
  recordLessonCompletion,
  recordProblemAttempt
} from '../app/learner-state.js';

function memoryStorage(initial = {}) {
  const values = new Map(Object.entries(initial));
  return {
    values,
    getItem: key => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: key => values.delete(key)
  };
}

function blockedStorage() {
  return {
    getItem() { throw new Error('blocked'); },
    setItem() { throw new Error('full'); },
    removeItem() { throw new Error('blocked'); }
  };
}

function params(href) {
  return new URL(href, 'https://codefield.local/').searchParams;
}

function completedLesson(id = 'welcome', language = 'python', at = '2026-12-18T10:00:00.000Z') {
  return recordLessonCompletion(emptyLearnerState(), {
    lessonId: id,
    language,
    at,
    meta: { title: 'Welcome' }
  }).state;
}

test('start flow stays decoupled from the Learn hub and its migration code', async () => {
  const source = await readFile(new URL('../app/next-step.js', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /from '\.\/learn-hub\.js'/, 'Playground start flow must not load the Learn hub chunk');
  assert.match(source, /from '\.\/learn-first-lessons\.js'/);
  const hub = await readFile(new URL('../app/learn-hub.js', import.meta.url), 'utf8');
  assert.match(hub, /export \{ LEARN_FIRST_LESSONS \};/, 'Learn hub keeps its public export');
});

test('S01 loads the narrow flow context and keeps no unwired surface rules', async () => {
  const [source, flowSource] = await Promise.all([
    readFile(new URL('../app/next-step.js', import.meta.url), 'utf8'),
    readFile(new URL('../app/flow-context.js', import.meta.url), 'utf8')
  ]);
  assert.match(source, /from '\.\/flow-context\.js'/);
  assert.doesNotMatch(source, /from '\.\/session-context\.js'/, 'S01 must not load the full U04 contract');
  assert.doesNotMatch(source, /endStateAction|END_OUTCOMES|trail-complete|problem-trails\.html|book-studio\.html|script-board\.html|scene-lab\.html/);
  assert.match(flowSource, /FLOW_CONTEXT_FIELDS = Object\.freeze\(\['file', 'language', 'lesson', 'problem'\]\)/);
});

test('Learn footer and Practice next problem use the shared next action', async () => {
  const [learn, practice] = await Promise.all([
    readFile(new URL('../app/learn.js', import.meta.url), 'utf8'),
    readFile(new URL('../app/practice.js', import.meta.url), 'utf8')
  ]);
  assert.match(learn, /import \{ nextAction \} from '\.\/next-step\.js'/);
  assert.match(learn, /nextAction\(\{\s*state: readLearnerState/);
  assert.match(learn, /resolved\?\.back/);
  assert.match(practice, /import \{nextAction\} from '\.\/next-step\.js'/);
  assert.match(practice, /nextAction\(\{[\s\S]*surface: 'practice'/);
  assert.match(practice, /resolved\.primary\?\.kind === 'problem'/);
  const findNext = practice.slice(practice.indexOf('async function findNextUnsolvedProblem'));
  const nextCall = findNext.indexOf('nextAction({');
  assert.ok(findNext.indexOf("params.get('path')") < nextCall, 'path steps stay ahead of the catalog next action');
  assert.ok(findNext.indexOf("params.get('trail')") < nextCall, 'trail stops stay ahead of the catalog next action');
});

test('first use offers three goals and one language step with working links', () => {
  assert.deepEqual(START_GOALS.map(goal => goal.id), ['learn', 'practice', 'playground']);
  const choices = firstUseChoices({
    lessons: [{ id: 'reading-code', title: 'Read a line' }],
    problems: [{ slug: 'contains-duplicate' }],
    context: { file: 'notes.md', language: 'ruby', project: 'proj-1' }
  });
  assert.equal(choices.length, 3);
  for (const goal of choices) {
    assert.ok(goal.languages.length > 0, `${goal.id} has language choices`);
    for (const language of goal.languages) {
      assert.ok(language.href, `${goal.id}/${language.id} has a link`);
      assert.equal(params(language.href).get('language'), language.id);
      assert.equal(params(language.href).get('file'), 'notes.md');
      assert.equal(params(language.href).get('project'), null, 'only flow fields move through S01');
    }
  }
  const learn = choices.find(goal => goal.id === 'learn');
  assert.deepEqual(learn.languages.map(item => item.id).sort(), ['go', 'javascript', 'ruby', 'rust'], 'Learn starts only languages with a Learn path');
  const expectedLessons = { javascript: 'reading-code', ruby: 'ruby-hello', rust: 'rust-first-steps', go: 'go-values' };
  for (const item of learn.languages) {
    assert.equal(params(item.href).get('lesson'), expectedLessons[item.id], `${item.id} opens its own first lesson`);
    assert.equal(params(item.href).get('mode'), 'lesson');
  }

  const practice = choices.find(goal => goal.id === 'practice');
  assert.equal(params(practice.languages[0].href).get('p'), 'contains-duplicate');
  assert.equal(params(practice.languages[0].href).get('mode'), 'problem');

  const playground = choices.find(goal => goal.id === 'playground');
  assert.ok(playground.languages.some(item => item.id === 'javascript'));
  assert.ok(!playground.languages.some(item => item.id === 'elixir'));
  assert.equal(params(playground.languages[0].href).get('mode'), 'code');
  assert.match(playground.languages[0].href, /^\.\/index\.html\?/);
});

test('start links keep flow fields, extras, and one mode per target', () => {
  const base = './beginner.html?journey=first';
  const context = {
    file: 'notes.md',
    language: 'ruby',
    lesson: 'welcome',
    problem: 'two-sum',
    project: 'proj-1',
    runtime: 'ruby',
    view: 'code'
  };
  const learn = startHref('learn', { language: 'rust', context, base });
  assert.equal(params(learn).get('lesson'), 'rust-first-steps');
  assert.equal(params(learn).get('language'), 'rust');
  assert.equal(params(learn).get('file'), 'notes.md');
  assert.equal(params(learn).get('p'), 'two-sum');
  assert.equal(params(learn).get('mode'), 'lesson');
  assert.equal(params(learn).get('runtime'), null, 'runtime is outside the narrow flow context');
  assert.equal(params(learn).get('project'), null, 'project is outside the narrow flow context');
  assert.equal(params(learn).get('journey'), 'first');

  const playground = startHref('playground', {
    language: 'rust',
    context: { project: 'proj-1', runtime: 'ruby', file: 'notes.md' }
  });
  assert.match(playground, /^\.\/index\.html\?/);
  assert.equal(params(playground).get('language'), 'rust');
  assert.equal(params(playground).get('file'), 'notes.md');
  assert.equal(params(playground).get('mode'), 'code');
  assert.equal(params(playground).get('project'), null);
  assert.equal(params(playground).get('runtime'), null);

  assert.equal(startHref('learn', { language: 'elixir' }), '', 'unsupported goal language gives no link');
  assert.equal(startHref('learn', { language: 'python' }), '', 'languages without a Learn path are not offered for Learn');
  assert.equal(startHref('missing', { language: 'python' }), '');
  assert.deepEqual(startLanguages('learn').map(item => item.id).sort(), ['go', 'javascript', 'ruby', 'rust']);
});

test('a first-use profile is detected, and legacy work prevents the prompt', () => {
  assert.equal(isFirstUse(emptyLearnerState()), true);
  assert.equal(isFirstUse(completedLesson()), false);
  assert.equal(isFirstUse(emptyLearnerState(), { legacyWork: true }), false);

  const legacy = memoryStorage({
    'codefield.learn.v1': JSON.stringify({ completed: { welcome: '2026-12-18T00:00:00.000Z' }, drafts: {}, retrievals: {} })
  });
  assert.equal(hasLegacyWork(legacy), true);
  assert.equal(isFirstUse(emptyLearnerState(), { storage: legacy }), false);

  const emptyLegacy = memoryStorage({
    'codefield.learn.v1': JSON.stringify({ completed: {}, drafts: {}, retrievals: {} }),
    'codefield.practice.v1': '{}',
    'codefield.learn.v1.extra': '{}'
  });
  assert.equal(hasLegacyWork(emptyLegacy), false);
  assert.equal(isFirstUse(emptyLearnerState(), { storage: emptyLegacy }), true);

  const blocked = blockedStorage();
  assert.equal(hasLegacyWork(blocked), false);
  assert.equal(isFirstUse(emptyLearnerState(), { storage: blocked }), true);
});

test('saving a start choice writes one ledger event and one compatible session language', () => {
  const storage = memoryStorage();
  const session = memoryStorage();
  const first = saveStartChoice(storage, {
    goal: 'learn',
    language: 'ruby',
    context: { file: 'notes.md', project: 'proj-1' }
  }, { sessionStorage: session, now: '2026-12-18T10:00:00.000Z' });
  assert.equal(first.saved, true);
  assert.equal(first.applied, true);
  assert.equal(first.ok, undefined);
  assert.match(first.href, /^\.\/learn\.html\?/);
  assert.equal(params(first.href).get('language'), 'ruby');
  assert.equal(params(first.href).get('lesson'), 'ruby-hello');
  assert.equal(params(first.href).get('file'), 'notes.md');
  assert.equal(params(first.href).get('mode'), 'lesson');
  assert.equal(params(first.href).get('project'), null);
  assert.equal(readStartChoice(readLearnerState(storage)).goal, 'learn');
  assert.equal(readStartChoice(readLearnerState(storage)).language, 'ruby');
  assert.equal(readSavedContext(session).language, 'ruby', 'the narrow flow writes a session compatible with full U04');
  assert.equal(Object.keys(readLearnerState(storage).activity).length, 1);
  assert.equal(isFirstUse(readLearnerState(storage)), false);

  const duplicate = saveStartChoice(storage, { goal: 'learn', language: 'ruby' }, { now: '2026-12-18T10:05:00.000Z' });
  assert.equal(duplicate.saved, true);
  assert.equal(duplicate.applied, false);
  assert.equal(duplicate.duplicate, true);
  assert.equal(Object.keys(readLearnerState(storage).activity).length, 1, 'a repeated choice adds no event');

  const later = saveStartChoice(storage, { goal: 'practice', language: 'python' }, { now: '2026-12-18T10:10:00.000Z' });
  assert.equal(later.saved, true);
  assert.equal(readStartChoice(readLearnerState(storage)).goal, 'practice', 'the latest choice wins');
  assert.equal(params(later.href).get('mode'), 'problem');
});

test('unsupported choices and blocked storage fail without throwing', () => {
  const storage = memoryStorage();
  const unsupported = saveStartChoice(storage, { goal: 'learn', language: 'elixir' });
  assert.equal(unsupported.saved, false);
  assert.equal(unsupported.reason, 'unsupported');
  assert.equal(unsupported.href, '');
  assert.deepEqual(Object.keys(readLearnerState(storage).activity), []);

  const blocked = blockedStorage();
  const failed = saveStartChoice(blocked, { goal: 'learn', language: 'ruby' });
  assert.equal(failed.saved, false);
  assert.equal(failed.reason, 'storage-failed');
  const complete = completeStart({ goal: 'learn', language: 'ruby' }, { storage: blocked });
  assert.equal(complete.saved, false, 'the start choice was not saved');
  assert.equal(complete.reason, 'storage-failed');
  assert.equal(complete.ok, true, 'the learner can still open the first lesson link');
  assert.match(complete.href, /^\.\/learn\.html\?/);
  assert.equal(completeStart({ goal: 'learn', language: 'elixir' }, { storage }).ok, false);

  const storage2 = memoryStorage();
  const session = blockedStorage();
  const completeOk = completeStart({ goal: 'playground', language: 'javascript' }, { storage: storage2, sessionStorage: session });
  assert.equal(completeOk.ok, true);
  assert.equal(completeOk.saved, true);
  assert.match(completeOk.href, /^\.\/index\.html\?/);
});

test('Continue uses the U03 ledger item and keeps the flow context', () => {
  const state = completedLesson('welcome', 'python');
  const item = continueItem(state, {
    context: { file: 'notes.md', language: 'python', project: 'proj-1', runtime: 'python', view: 'lesson' }
  });
  assert.equal(item.kind, 'lesson');
  assert.equal(item.targetId, 'welcome');
  const query = params(item.href);
  assert.equal(query.get('lesson'), 'welcome');
  assert.equal(query.get('language'), 'python');
  assert.equal(query.get('file'), 'notes.md');
  assert.equal(query.get('mode'), 'lesson');
  assert.equal(query.get('project'), null);
  assert.equal(query.get('runtime'), null);

  const empty = continueItem(emptyLearnerState(), { context: { file: 'notes.md', language: 'ruby' } });
  assert.equal(empty.kind, 'playground');
  assert.match(empty.href, /^\.\/index\.html\?/);
  assert.equal(params(empty.href).get('language'), 'ruby');
  assert.equal(params(empty.href).get('file'), 'notes.md');
  assert.equal(params(empty.href).get('mode'), 'code');
});

test('Continue after a saved start choice points to the chosen path', () => {
  const storage = memoryStorage();
  saveStartChoice(storage, {
    goal: 'practice',
    language: 'python',
    context: { file: 'notes.md' },
    now: '2026-12-18T10:00:00.000Z'
  });
  const state = readLearnerState(storage);
  const item = continueItem(state, { context: { file: 'notes.md' } });
  assert.equal(item.kind, 'start');
  assert.equal(item.surface, 'practice');
  assert.equal(item.language, 'python');
  assert.match(item.title, /Practice a problem/);
  const query = params(item.href);
  assert.equal(query.get('file'), 'notes.md');
  assert.equal(query.get('language'), 'python');
  assert.equal(query.get('mode'), 'problem');
  assert.match(item.href, /^\.\/problems-v2\.html\?/);

  const replay = pageFlow({ storage, surface: 'playground', context: { file: 'notes.md' } });
  assert.equal(replay.firstUse, false, 'a saved start choice is not first use');
  assert.equal(replay.choice.goal, 'practice');
  assert.equal(replay.continue.kind, 'start');
  assert.ok(replay.primary.href);
  assert.ok(replay.back.href);
});

test('nextAction picks the next step for each wired surface and includes one back link', () => {
  const state = completedLesson('welcome', 'python');
  const context = { file: 'notes.md', language: 'python', project: 'proj-1' };
  const learn = nextAction({
    state,
    surface: 'learn',
    context: { ...context, lesson: 'welcome' },
    lessons: [{ id: 'welcome', title: 'Welcome' }, { id: 'reading-code', title: 'Read code' }],
    problems: [{ slug: 'two-sum', title: 'Two Sum' }]
  });
  assert.equal(learn.primary.kind, 'problem');
  assert.equal(learn.primary.targetId, 'two-sum');
  const learnQuery = params(learn.primary.href);
  assert.equal(learnQuery.get('p'), 'two-sum');
  assert.equal(learnQuery.get('mode'), 'problem');
  assert.equal(learnQuery.get('file'), 'notes.md');
  assert.equal(learnQuery.get('language'), 'python');
  assert.equal(learnQuery.get('project'), null);
  assert.equal(learn.back.label, 'Back to Playground');
  assert.match(learn.back.href, /^\.\/index\.html\?/);
  assert.equal(params(learn.back.href).get('file'), 'notes.md');
  assert.equal(params(learn.back.href).get('mode'), 'code');

  const practiceState = recordProblemAttempt(emptyLearnerState(), {
    slug: 'two-sum', passed: false, language: 'python', at: '2026-12-18T10:00:00.000Z', meta: { title: 'Two Sum' }
  }).state;
  const practice = nextAction({
    state: practiceState,
    surface: 'practice',
    context: { ...context, problem: 'two-sum' },
    problems: [{ slug: 'two-sum', title: 'Two Sum' }, { slug: 'contains-duplicate', title: 'Contains Duplicate' }]
  });
  assert.equal(practice.primary.kind, 'problem');
  assert.equal(practice.primary.targetId, 'two-sum');
  assert.equal(params(practice.primary.href).get('p'), 'two-sum');
  assert.equal(params(practice.primary.href).get('mode'), 'problem');
  assert.equal(params(practice.primary.href).get('file'), 'notes.md');
  assert.equal(params(practice.back.href).get('language'), 'python');

  const draftState = recordEvent(emptyLearnerState(), {
    id: 'draft:playground:python',
    kind: 'draft.save',
    surface: 'playground',
    language: 'python',
    targetId: 'main.py',
    at: '2026-12-18T10:00:00.000Z',
    meta: { key: 'playground:python', code: 'print(1)', title: 'main.py' }
  }).state;
  const playground = nextAction({ state: draftState, surface: 'playground', context });
  assert.equal(playground.primary.kind, 'draft');
  assert.match(playground.primary.href, /^\.\/index\.html\?/);
  assert.equal(params(playground.primary.href).get('language'), 'python');
  assert.equal(params(playground.primary.href).get('file'), 'notes.md');
  assert.equal(params(playground.primary.href).get('mode'), 'code');
  assert.equal(playground.back.label, 'Home');
  assert.equal(playground.back.href, './index.html');
});

test('narrow flow context fields feed the next step without losing the file', () => {
  const resolved = resolveFlowContext({
    href: './learn.html?language=python&lesson=welcome&file=notes.md&project=proj-1&runtime=python&mode=lesson'
  });
  assert.deepEqual(resolved.context, {
    file: 'notes.md',
    language: 'python',
    lesson: 'welcome',
    problem: ''
  });
  const state = completedLesson('welcome', 'python');
  const action = nextAction({
    state,
    surface: 'learn',
    context: resolved.context,
    lessons: [{ id: 'welcome' }, { id: 'reading-code' }],
    problems: [{ slug: 'two-sum', title: 'Two Sum' }]
  });
  const query = params(action.primary.href);
  assert.equal(query.get('file'), 'notes.md');
  assert.equal(query.get('language'), 'python');
  assert.equal(query.get('p'), 'two-sum');
  assert.equal(query.get('mode'), 'problem');
  assert.equal(query.get('project'), null);
  assert.equal(query.get('runtime'), null);
});

test('S01 keeps only wired surfaces and falls back to Playground', () => {
  assert.deepEqual(MAIN_SURFACES, ['playground', 'learn', 'practice']);
  assert.equal(canonicalSurface('index.html'), 'playground');
  assert.equal(canonicalSurface('./learn.html?lesson=welcome'), 'learn');
  assert.equal(canonicalSurface('problems-v2.html'), 'practice');
  for (const surface of ['trail', 'problem-trails.html', 'script-board.html', 'scene-lab.html', 'projects.html', 'book-studio.html', 'unknown']) {
    assert.equal(canonicalSurface(surface), 'playground', `${surface} is not an S01 surface`);
  }

  for (const surface of MAIN_SURFACES) {
    const result = nextAction({
      state: emptyLearnerState(),
      surface,
      context: { file: 'notes.md', language: 'python' }
    });
    assert.equal(result.surface, surface);
    assert.ok(result.primary?.href, `${surface} has a next action`);
    assert.ok(result.primary?.title, `${surface} names the next action`);
    assert.ok(result.back?.label, `${surface} has a back label`);
    assert.ok(result.back?.href, `${surface} has a back link`);
    assert.equal(result.back.surface, 'playground');
  }
  assert.equal(backFor('learn', { context: { file: 'notes.md', language: 'python' } }).label, 'Back to Playground');
  assert.match(backFor('learn', { context: { file: 'notes.md', language: 'python' } }).href, /^\.\/index\.html\?/);
  assert.equal(backFor('trail', { context: { language: 'python' } }).label, 'Home');
});

test('pageFlow separates first use from an existing profile and keeps one start choice', () => {
  const fresh = memoryStorage();
  const first = pageFlow({ storage: fresh, surface: 'playground' });
  assert.equal(first.firstUse, true);
  assert.equal(first.startChoices.length, 3);
  assert.equal(first.choice, null);
  assert.ok(first.continue.href);
  assert.ok(first.primary.href);
  assert.ok(first.back.href);

  const chosen = memoryStorage();
  saveStartChoice(chosen, { goal: 'learn', language: 'javascript', context: { file: 'notes.md' }, now: '2026-12-18T10:00:00.000Z' });
  const second = pageFlow({ storage: chosen, surface: 'playground', context: { file: 'notes.md' } });
  assert.equal(second.firstUse, false);
  assert.equal(second.choice.goal, 'learn');
  assert.equal(second.startChoices.length, 0);
  assert.equal(second.continue.kind, 'start');
  assert.match(second.continue.href, /notes\.md/);

  const legacy = memoryStorage({
    'codefield.practice.last.v1': JSON.stringify({ slug: 'two-sum', title: 'Two Sum', stage: 'code' })
  });
  const existing = pageFlow({ storage: legacy, surface: 'playground' });
  assert.equal(existing.firstUse, false, 'legacy work is not treated as a new profile');
  assert.equal(existing.startChoices.length, 0);

  const board = pageFlow({ storage: fresh, surface: 'script-board.html' });
  assert.equal(board.surface, 'playground', 'unwired surface routes fall back to Playground');
});
