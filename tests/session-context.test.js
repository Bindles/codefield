import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { curriculum } from '../app/curriculum.js';
import {
  createFile,
  emptyLibrary,
  findEntry,
  findByPath,
  pathFor
} from '../app/workspace-library.js';
import {
  CONTEXT_FIELDS,
  CONTEXT_LANGUAGES,
  CONTEXT_RUNTIMES,
  CONTEXT_STORAGE_KEY,
  CONTEXT_VERSION,
  ROUTE_DEFAULTS,
  contextHref,
  parseUrlContext,
  readSavedContext,
  rememberContext,
  resolveContext,
  routeFromHref
} from '../app/session-context.js';
import {
  FLOW_CONTEXT_FIELDS,
  FLOW_CONTEXT_STORAGE_KEY,
  flowHref,
  normalizeFlowContext,
  parseFlowContext,
  rememberFlowContext,
  resolveFlowContext
} from '../app/flow-context.js';

const appDirectory = join(dirname(fileURLToPath(import.meta.url)), '..', 'app');

function memoryStorage(initial = {}) {
  const values = new Map(Object.entries(initial));
  return {
    getItem: key => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: key => values.delete(key)
  };
}

function catalogChecks(overrides = {}) {
  const files = new Set(['file-a', 'file-b', 'notes.md']);
  const lessons = new Set(['ltl-01-loop', 'problem-contract']);
  const problems = new Set(['two-sum', 'contains-duplicate']);
  return {
    file: id => files.has(id),
    lesson: id => lessons.has(id),
    problem: slug => problems.has(slug),
    ...overrides
  };
}

test('context has seven fields with one saved key and version', () => {
  assert.deepEqual(CONTEXT_FIELDS, ['project', 'file', 'language', 'runtime', 'lesson', 'problem', 'view']);
  assert.deepEqual(resolveContext({ href: './unknown-page.html' }).context, {
    project: '', file: '', language: '', runtime: '', lesson: '', problem: '', view: ''
  });
  assert.equal(CONTEXT_STORAGE_KEY, 'codefield.session.context.v1');
  assert.equal(CONTEXT_VERSION, 1);
  assert.ok(CONTEXT_RUNTIMES.includes('javascript'));
  assert.ok(CONTEXT_LANGUAGES.includes('markdown'), 'file-only languages are valid context values');
});

test('route defaults name only main routes that exist', () => {
  assert.deepEqual(Object.keys(ROUTE_DEFAULTS).sort(), ['index.html', 'learn.html', 'problems-v2.html']);
  for (const route of Object.keys(ROUTE_DEFAULTS)) {
    assert.ok(existsSync(join(appDirectory, route)), `missing default route file: ${route}`);
  }
  assert.deepEqual(resolveContext({ href: './problems-v2.html?p=two-sum' }).context, {
    project: '', file: '', language: 'javascript', runtime: 'javascript', lesson: '', problem: 'two-sum', view: 'learn'
  });
  assert.equal(resolveContext({ href: './index.html' }).context.language, 'ruby');
  assert.equal(resolveContext({ href: './unknown-page.html' }).context.language, '');
});

test('URL reading accepts canonical, legacy, and Learn course parameter names', () => {
  const parsed = parseUrlContext('./problems-v2.html?p=two-sum&language=python&mode=problem&path=foundations&journey=first');
  assert.equal(parsed.route, 'problems-v2.html');
  assert.equal(parsed.context.problem, 'two-sum');
  assert.equal(parsed.context.language, 'python');
  assert.equal(parsed.context.view, 'problem');
  assert.deepEqual(parsed.extra, { path: 'foundations', journey: 'first' });
  assert.equal(parsed.validUrl, true);

  for (const course of ['python', 'rust', 'go']) {
    const learn = parseUrlContext(`./learn.html?course=${course}`);
    assert.equal(learn.context.language, course, `course=${course} maps to the language`);
    assert.deepEqual(learn.extra, {}, 'course is a context alias, not an extra parameter');
  }
  assert.equal(parseUrlContext('./learn.html?course=unknown').context.language, '', 'unknown course values do not become a language');
  assert.equal(parseUrlContext('./learn.html?course=python&language=rust').context.language, 'rust', 'language wins over course');
  assert.equal(parseUrlContext('./learn.html?course=rust&language=').context.language, '', 'explicit empty language still clears');

  const spelled = parseUrlContext('https://codefield.local/app/learn.html?problem=two-sum&view=lesson&file=notes.md');
  assert.equal(spelled.route, 'learn.html');
  assert.equal(spelled.context.problem, 'two-sum');
  assert.equal(spelled.context.view, 'lesson');
  assert.equal(spelled.context.file, 'notes.md');

  const both = parseUrlContext('./practice.html?p=two-sum&problem=contains-duplicate&mode=problem&view=learn');
  assert.equal(both.context.problem, 'two-sum', 'short canonical name wins');
  assert.equal(both.context.view, 'problem', 'short canonical name wins');

  assert.equal(parseUrlContext('javascript:alert(1)').validUrl, false);
  assert.equal(routeFromHref('./learn-v2.html?lesson=x'), 'learn-v2.html');
});

test('explicit empty URL values clear a field and block saved fallback', () => {
  const saved = { project: 'proj-1', file: 'file-a', language: 'python', view: 'code' };
  const cleared = resolveContext({
    href: './index.html?file=&language=',
    saved,
    checks: catalogChecks()
  });
  assert.equal(cleared.needsRecovery, false);
  assert.equal(cleared.context.file, '');
  assert.equal(cleared.context.language, '');
  assert.equal(cleared.context.runtime, '');
  assert.equal(cleared.context.project, 'proj-1', 'other saved fields still resolve');
  assert.equal(cleared.context.view, 'code');
  assert.equal(cleared.sources.file, 'empty');
  assert.equal(cleared.sources.language, 'empty');
  assert.deepEqual(parseUrlContext('./index.html?file=&language=').cleared, ['file', 'language']);

  const clearedRuntime = resolveContext({
    href: './index.html?language=python&runtime=',
    checks: catalogChecks()
  });
  assert.equal(clearedRuntime.context.language, 'python');
  assert.equal(clearedRuntime.context.runtime, '');
  assert.equal(clearedRuntime.needsRecovery, false);
});

test('resolution order is URL, saved session, defaults', () => {
  const saved = {
    project: 'saved-project', file: 'file-b', language: 'rust', runtime: 'rust',
    lesson: 'problem-contract', problem: 'contains-duplicate', view: 'code'
  };
  const resolved = resolveContext({
    href: './learn.html?file=file-a&language=python',
    saved,
    checks: catalogChecks()
  });
  assert.equal(resolved.context.file, 'file-a');
  assert.equal(resolved.sources.file, 'url');
  assert.equal(resolved.context.language, 'python');
  assert.equal(resolved.sources.language, 'url');
  assert.equal(resolved.context.runtime, 'python');
  assert.equal(resolved.sources.runtime, 'derived');
  assert.equal(resolved.context.project, 'saved-project');
  assert.equal(resolved.sources.project, 'session');
  assert.equal(resolved.context.lesson, 'problem-contract');
  assert.equal(resolved.sources.lesson, 'session');
  assert.equal(resolved.context.problem, 'contains-duplicate');
  assert.equal(resolved.sources.problem, 'session');
  assert.equal(resolved.context.view, 'code');
  assert.equal(resolved.sources.view, 'session');
  assert.equal(resolved.needsRecovery, false);

  const fresh = resolveContext({ href: './learn.html', checks: catalogChecks() });
  assert.equal(fresh.context.language, 'javascript');
  assert.equal(fresh.sources.language, 'default');
  assert.equal(fresh.context.view, 'lesson');
  assert.equal(fresh.sources.view, 'default');
  assert.equal(fresh.context.runtime, 'javascript');
  assert.equal(fresh.sources.runtime, 'derived');
});

test('resolveContext reads the saved session from storage when asked', () => {
  const storage = memoryStorage();
  rememberContext(storage, { file: 'file-a', language: 'python', view: 'code' });
  const resolved = resolveContext({ href: './index.html', storage });
  assert.equal(resolved.context.file, 'file-a');
  assert.equal(resolved.context.language, 'python');
  assert.equal(resolved.context.runtime, 'python');
  assert.equal(resolved.context.view, 'code');
  assert.equal(resolved.sources.file, 'session');
  assert.equal(readSavedContext(storage).file, 'file-a');
});

test('one context survives Playground to Learn to Practice to Playground', () => {
  const storage = memoryStorage();
  const checks = catalogChecks();
  const start = resolveContext({
    href: './index.html?project=proj-1&file=file-a&language=python&view=code',
    storage,
    checks
  });
  assert.deepEqual(start.context, {
    project: 'proj-1', file: 'file-a', language: 'python', runtime: 'python',
    lesson: '', problem: '', view: 'code'
  });
  rememberContext(storage, start.context);

  const learnHref = contextHref('learn.html', start.context, {
    base: './index.html?project=proj-1&file=file-a&language=python&view=code&journey=first',
    overrides: { lesson: 'ltl-01-loop', view: 'lesson' }
  });
  assert.match(learnHref, /^\.\/learn\.html\?/);
  const learnParams = new URLSearchParams(learnHref.split('?')[1]);
  assert.equal(learnParams.get('file'), 'file-a');
  assert.equal(learnParams.get('language'), 'python');
  assert.equal(learnParams.get('lesson'), 'ltl-01-loop');
  assert.equal(learnParams.get('mode'), 'lesson');
  assert.equal(learnParams.get('journey'), 'first', 'non-context flow parameter is kept');
  assert.equal(learnParams.has('runtime'), false, 'matching runtime is derived, not repeated');
  const learn = resolveContext({ href: learnHref, storage, checks });
  assert.equal(learn.context.file, 'file-a');
  assert.equal(learn.context.language, 'python');
  assert.equal(learn.context.lesson, 'ltl-01-loop');
  assert.equal(learn.context.project, 'proj-1');
  rememberContext(storage, learn.context);

  const practiceHref = contextHref('problems-v2.html', learn.context, {
    base: learnHref,
    overrides: { problem: 'two-sum', view: 'problem' }
  });
  const practiceParams = new URLSearchParams(practiceHref.split('?')[1]);
  assert.equal(practiceParams.get('p'), 'two-sum');
  assert.equal(practiceParams.get('mode'), 'problem');
  assert.equal(practiceParams.get('lesson'), 'ltl-01-loop');
  assert.equal(practiceParams.get('file'), 'file-a');
  const practice = resolveContext({ href: practiceHref, storage, checks });
  assert.equal(practice.context.problem, 'two-sum');
  assert.equal(practice.context.view, 'problem');
  assert.equal(practice.context.file, 'file-a');
  assert.equal(practice.context.language, 'python');
  rememberContext(storage, practice.context);

  const playgroundHref = contextHref('index.html', practice.context, {
    base: practiceHref,
    overrides: { view: 'code' }
  });
  const playground = resolveContext({ href: playgroundHref, storage, checks });
  assert.equal(playground.context.project, 'proj-1');
  assert.equal(playground.context.file, 'file-a');
  assert.equal(playground.context.language, 'python');
  assert.equal(playground.context.runtime, 'python');
  assert.equal(playground.context.view, 'code');
  assert.equal(playground.context.problem, 'two-sum', 'context survives the full loop');
  assert.equal(playground.needsRecovery, false);
});

test('refresh, Back, and a shared URL keep the same file and language', () => {
  const storage = memoryStorage();
  const checks = catalogChecks();
  const href = './index.html?file=file-a&language=python&project=proj-1&mode=code';
  const first = resolveContext({ href, storage, checks });
  rememberContext(storage, first.context);
  const refreshed = resolveContext({ href, storage, checks });
  assert.deepEqual(refreshed.context, first.context);
  assert.equal(refreshed.sources.file, 'url');
  assert.equal(refreshed.sources.language, 'url');
  assert.equal(refreshed.sources.runtime, 'session', 'saved matching runtime is used before deriving');

  const practiceHref = contextHref('problems-v2.html', first.context, {
    overrides: { problem: 'two-sum', view: 'problem' }
  });
  const practice = resolveContext({ href: practiceHref, storage, checks });
  rememberContext(storage, practice.context);
  const shared = resolveContext({ href: practiceHref, storage: memoryStorage(), checks });
  assert.equal(shared.context.file, 'file-a');
  assert.equal(shared.context.language, 'python');
  assert.equal(shared.context.project, 'proj-1');
  assert.equal(shared.context.problem, 'two-sum');
  assert.equal(shared.context.runtime, 'python');

  const back = resolveContext({ href, storage, checks });
  assert.equal(back.context.file, 'file-a');
  assert.equal(back.context.language, 'python');
  assert.equal(back.context.project, 'proj-1');
  assert.equal(back.context.view, 'code');
  assert.equal(back.context.problem, 'two-sum', 'newer saved fields may fill fields the earlier URL does not name');
});

test('link defaults use the target page view unless the caller overrides it', () => {
  const base = { project: 'proj-1', file: 'file-a', language: 'python', runtime: 'python', view: 'code' };
  const learn = contextHref('learn.html', base);
  assert.equal(new URLSearchParams(learn.split('?')[1]).get('mode'), 'lesson');
  assert.equal(new URLSearchParams(learn.split('?')[1]).get('file'), 'file-a');

  const learnContext = { ...base, view: 'lesson', lesson: 'ltl-01-loop' };
  const playground = contextHref('index.html', learnContext);
  assert.equal(new URLSearchParams(playground.split('?')[1]).get('mode'), 'code');

  const forced = contextHref('learn.html', base, { overrides: { view: 'problem' } });
  assert.equal(new URLSearchParams(forced.split('?')[1]).get('mode'), 'problem');
  const cleared = contextHref('learn.html', base, { overrides: { view: '' } });
  assert.equal(new URLSearchParams(cleared.split('?')[1]).has('mode'), false, 'an explicit empty view suppresses the default');
});

test('a missing file or lesson in a link shows recovery and does not fall back', () => {
  const saved = { file: 'file-b', language: 'python', lesson: 'problem-contract', view: 'code' };
  const resolved = resolveContext({
    href: './learn.html?file=deleted-file&lesson=deleted-lesson&language=python',
    saved,
    checks: catalogChecks()
  });
  assert.equal(resolved.needsRecovery, true);
  assert.equal(resolved.context.file, '', 'saved file is not used when the link file is missing');
  assert.equal(resolved.context.lesson, '', 'saved lesson is not used when the link lesson is missing');
  assert.equal(resolved.context.language, 'python');
  assert.equal(resolved.sources.file, 'empty');
  assert.equal(resolved.sources.lesson, 'empty');
  assert.equal(resolved.issues.length, 2);
  const fileIssue = resolved.issues.find(issue => issue.field === 'file');
  assert.equal(fileIssue.code, 'missing');
  assert.equal(fileIssue.source, 'url');
  assert.equal(fileIssue.value, 'deleted-file');
  assert.match(fileIssue.message, /file that was not found/);
  assert.match(fileIssue.nextStep, /Open Files/);
  const lessonIssue = resolved.issues.find(issue => issue.field === 'lesson');
  assert.match(lessonIssue.nextStep, /Open Learn/);
});

test('a deleted ID in the saved session shows recovery instead of a default', () => {
  const storage = memoryStorage({
    [CONTEXT_STORAGE_KEY]: JSON.stringify({
      version: CONTEXT_VERSION,
      context: { file: 'gone.md', language: 'rust', view: 'code' },
      updatedAt: '2026-12-18T00:00:00.000Z'
    })
  });
  const resolved = resolveContext({ href: './learn.html', storage, checks: catalogChecks() });
  assert.equal(resolved.needsRecovery, true);
  assert.equal(resolved.context.file, '');
  assert.equal(resolved.context.language, 'rust');
  assert.equal(resolved.context.view, 'code', 'URL absent, saved view wins over default');
  const issue = resolved.issues.find(item => item.field === 'file');
  assert.equal(issue.source, 'session');
  assert.equal(issue.code, 'missing');
  assert.match(issue.message, /The saved session points to a file that was not found/);
});

test('bad syntax, unknown languages, and mismatched runtimes create recovery issues', () => {
  const bad = resolveContext({
    href: './index.html?file=../secret&language=klingon&view=../x',
    checks: catalogChecks()
  });
  assert.equal(bad.needsRecovery, true);
  assert.equal(bad.context.file, '');
  assert.equal(bad.context.language, '');
  assert.equal(bad.context.runtime, '');
  assert.equal(bad.context.view, '');
  assert.deepEqual(bad.issues.map(issue => issue.code), ['invalid', 'invalid', 'invalid']);

  const mismatch = resolveContext({
    href: './index.html?language=python&runtime=ruby',
    checks: catalogChecks()
  });
  assert.equal(mismatch.needsRecovery, true);
  assert.equal(mismatch.context.language, 'python');
  assert.equal(mismatch.context.runtime, '');
  assert.equal(mismatch.issues[0].field, 'runtime');
  assert.equal(mismatch.issues[0].code, 'mismatch');
  assert.match(mismatch.issues[0].message, /runtime ruby, but language python uses runtime python/);

  const fileOnly = resolveContext({ href: './index.html?language=markdown&runtime=python' });
  assert.equal(fileOnly.needsRecovery, true);
  assert.equal(fileOnly.context.language, 'markdown');
  assert.equal(fileOnly.context.runtime, '');
  assert.match(fileOnly.issues[0].message, /language markdown has no runtime/);
});

test('a surface can accept its own runtime ID through checks', () => {
  const checks = { runtime: value => value === 'local' };
  const resolved = resolveContext({ href: './index.html?language=python&runtime=local', checks });
  assert.equal(resolved.needsRecovery, false);
  assert.equal(resolved.context.runtime, 'local');
  assert.equal(resolved.sources.runtime, 'url');
  const link = contextHref('learn.html', resolved.context);
  const params = new URLSearchParams(link.split('?')[1]);
  assert.equal(params.get('runtime'), 'local');
  const shared = resolveContext({ href: link, checks });
  assert.equal(shared.context.runtime, 'local');
  const rejected = resolveContext({ href: './index.html?language=python&runtime=cloud', checks });
  assert.equal(rejected.needsRecovery, true);
  assert.equal(rejected.issues[0].code, 'missing');
});

test('the contract accepts real lesson IDs and readable workspace file paths', () => {
  const lessons = new Set(curriculum.lessons.map(lesson => lesson.id));
  const library = emptyLibrary();
  const file = createFile(library, { name: 'notes: draft?.md', language: 'markdown' });
  const readable = pathFor(library, file.id);
  assert.match(readable, /notes: draft\?\.md/);
  const checks = {
    lesson: id => lessons.has(id),
    file: id => Boolean(findEntry(library, id) || findByPath(library, id))
  };
  const byId = resolveContext({
    href: './learn.html?lesson=welcome&language=python&file=' + encodeURIComponent(file.id),
    checks
  });
  assert.equal(byId.needsRecovery, false);
  assert.equal(byId.context.lesson, 'welcome');
  assert.equal(byId.context.file, file.id);
  assert.equal(byId.context.language, 'python');
  const byPath = resolveContext({ href: './learn.html?lesson=welcome&file=' + encodeURIComponent(readable), checks });
  assert.equal(byPath.needsRecovery, false);
  assert.equal(byPath.context.file, readable, 'a readable file path resolves through findByPath');
  const missingLesson = resolveContext({ href: './learn.html?lesson=no-such-lesson', checks });
  assert.equal(missingLesson.needsRecovery, true);
  assert.equal(missingLesson.context.lesson, '');
  assert.match(missingLesson.issues[0].nextStep, /Open Learn/);
});

test('a saved runtime for an older language is replaced by the derived runtime', () => {
  const resolved = resolveContext({
    href: './index.html?language=javascript',
    saved: { language: 'python', runtime: 'python', view: 'code' },
    checks: catalogChecks()
  });
  assert.equal(resolved.needsRecovery, false);
  assert.equal(resolved.context.language, 'javascript');
  assert.equal(resolved.context.runtime, 'javascript');
  assert.equal(resolved.sources.runtime, 'derived');
});

test('custom checks can validate surface IDs and views', () => {
  const resolved = resolveContext({
    href: './learn.html?lesson=ltl-01-loop&view=lesson',
    checks: {
      lesson: id => id === 'problem-contract',
      view: view => view === 'lesson'
    },
    defaults: { language: 'javascript', view: 'lesson' }
  });
  assert.equal(resolved.context.lesson, '');
  assert.equal(resolved.issues.find(issue => issue.field === 'lesson').source, 'url');

  const rejectedView = resolveContext({
    href: './learn.html?view=split',
    checks: { view: view => view === 'lesson' }
  });
  assert.equal(rejectedView.context.view, '');
  assert.equal(rejectedView.issues[0].field, 'view');
  assert.equal(rejectedView.issues[0].code, 'missing');
});

test('saved session writes are versioned, merge patches, and handle bad storage', () => {
  const storage = memoryStorage();
  assert.deepEqual(rememberContext(storage, { file: 'file-a', language: 'python' }, { now: '2026-12-18T00:00:00.000Z' }), {
    project: '', file: 'file-a', language: 'python', runtime: '', lesson: '', problem: '', view: ''
  });
  const stored = JSON.parse(storage.getItem(CONTEXT_STORAGE_KEY));
  assert.equal(stored.version, CONTEXT_VERSION);
  assert.equal(stored.updatedAt, '2026-12-18T00:00:00.000Z');
  assert.equal(stored.context.file, 'file-a');
  assert.equal(stored.context.view, '');

  const merged = rememberContext(storage, { lesson: 'ltl-01-loop' });
  assert.equal(merged.file, 'file-a');
  assert.equal(merged.lesson, 'ltl-01-loop');
  const cleared = rememberContext(storage, { lesson: '' });
  assert.equal(cleared.lesson, '');
  assert.equal(readSavedContext(storage).file, 'file-a');

  storage.setItem(CONTEXT_STORAGE_KEY, '{bad json');
  assert.equal(readSavedContext(storage), null);
  storage.setItem(CONTEXT_STORAGE_KEY, JSON.stringify({ version: 99, context: { file: 'file-a' } }));
  assert.equal(readSavedContext(storage), null);
  const throwing = {
    getItem() { throw new Error('blocked'); },
    setItem() { throw new Error('full'); },
    removeItem() { throw new Error('blocked'); }
  };
  assert.equal(readSavedContext(throwing), null);
  assert.equal(rememberContext(throwing, { file: 'file-a' }), null);

  const blocked = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage');
  try {
    Object.defineProperty(globalThis, 'sessionStorage', {
      configurable: true,
      get() { throw new Error('blocked'); }
    });
    assert.equal(readSavedContext(), null, 'default storage access does not throw');
  } finally {
    if (blocked) Object.defineProperty(globalThis, 'sessionStorage', blocked);
    else delete globalThis.sessionStorage;
  }
});

test('flow context keeps only the four wired fields and page modes', () => {
  assert.deepEqual(FLOW_CONTEXT_FIELDS, ['file', 'language', 'lesson', 'problem']);
  assert.equal(FLOW_CONTEXT_STORAGE_KEY, CONTEXT_STORAGE_KEY);
  assert.deepEqual(normalizeFlowContext({
    project: 'proj-1',
    file: '  notes.md  ',
    language: 'python',
    runtime: 'python',
    lesson: 'welcome',
    problem: 'two-sum',
    view: 'code'
  }), { file: 'notes.md', language: 'python', lesson: 'welcome', problem: 'two-sum' });

  const parsed = parseFlowContext('./problems-v2.html?p=two-sum&language=python&mode=problem&project=proj-1&journey=first');
  assert.equal(parsed.route, 'problems-v2.html');
  assert.deepEqual(parsed.context, { file: '', language: 'python', lesson: '', problem: 'two-sum' });
  assert.deepEqual(parsed.extra, { journey: 'first' });
  assert.equal(parsed.validUrl, true);

  const learn = flowHref('learn.html', { file: 'notes.md', language: 'python', project: 'proj-1', runtime: 'python' }, {
    base: './index.html?project=proj-1&runtime=python&journey=first',
    overrides: { lesson: 'welcome', view: 'lesson' }
  });
  const learnQuery = new URLSearchParams(learn.split('?')[1]);
  assert.equal(learnQuery.get('file'), 'notes.md');
  assert.equal(learnQuery.get('language'), 'python');
  assert.equal(learnQuery.get('lesson'), 'welcome');
  assert.equal(learnQuery.get('mode'), 'lesson');
  assert.equal(learnQuery.get('journey'), 'first');
  assert.equal(learnQuery.has('project'), false);
  assert.equal(learnQuery.has('runtime'), false);
  assert.equal(flowHref('index.html', { language: 'ruby' }), './index.html?language=ruby&mode=code');
  assert.equal(flowHref('problems-v2.html', { language: 'javascript' }), './problems-v2.html?language=javascript&mode=learn');
  const noMode = flowHref('learn.html', { language: 'python' }, { overrides: { view: '' } });
  assert.equal(new URLSearchParams(noMode.split('?')[1]).has('mode'), false);
});

test('flow context resolves URL, saved session, defaults, and empty clears', () => {
  assert.deepEqual(resolveFlowContext({ href: './index.html' }), {
    route: 'index.html',
    context: { file: '', language: 'ruby', lesson: '', problem: '' },
    sources: { file: 'empty', language: 'default', lesson: 'empty', problem: 'empty' }
  });
  const storage = memoryStorage();
  rememberFlowContext(storage, { language: 'python', file: 'notes.md' });
  const fromSession = resolveFlowContext({ href: './index.html', storage });
  assert.equal(fromSession.context.language, 'python');
  assert.equal(fromSession.sources.language, 'session');
  assert.equal(fromSession.context.file, 'notes.md');

  const cleared = resolveFlowContext({
    href: './learn.html?language=rust&lesson=welcome&file=',
    saved: { file: 'notes.md', language: 'python', view: 'lesson' }
  });
  assert.equal(cleared.context.file, '');
  assert.equal(cleared.sources.file, 'empty');
  assert.equal(cleared.context.language, 'rust');
  assert.equal(cleared.context.lesson, 'welcome');
  assert.equal(cleared.context.problem, '');

  const customDefaults = resolveFlowContext({ href: './learn.html', defaults: { language: 'go', lesson: 'go-values' } });
  assert.equal(customDefaults.context.language, 'go');
  assert.equal(customDefaults.context.lesson, 'go-values');
});

test('flow session writes share the version 1 key and keep extra stored fields', () => {
  const storage = memoryStorage({
    [CONTEXT_STORAGE_KEY]: JSON.stringify({
      version: CONTEXT_VERSION,
      context: { project: 'proj-1', view: 'lesson', runtime: 'ruby', language: 'ruby' },
      updatedAt: '2026-12-18T00:00:00.000Z'
    })
  });
  const saved = rememberFlowContext(storage, { language: 'python', file: 'notes.md' });
  assert.deepEqual(saved, { file: 'notes.md', language: 'python', lesson: '', problem: '' });
  assert.equal(readSavedContext(storage).language, 'python');
  assert.equal(readSavedContext(storage).file, 'notes.md');
  assert.equal(readSavedContext(storage).project, 'proj-1');
  assert.equal(readSavedContext(storage).view, 'lesson');
  assert.equal(readSavedContext(storage).runtime, 'ruby');

  const written = memoryStorage();
  rememberFlowContext(written, { language: 'javascript' });
  assert.equal(readSavedContext(written).language, 'javascript');
  assert.equal(JSON.parse(written.getItem(CONTEXT_STORAGE_KEY)).version, CONTEXT_VERSION);

  const blocked = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('full'); } };
  assert.equal(rememberFlowContext(blocked, { language: 'python' }), null);
});

test('link helpers keep extra flow parameters and drop stale context names', () => {
  const link = contextHref('./index.html', {
    project: '', file: 'file-a', language: 'python', runtime: 'python',
    lesson: '', problem: 'two-sum', view: 'problem'
  }, {
    base: './learn.html?course=rust&lesson=old&file=old&language=ruby&mode=learn&p=old&problem=old&view=old&path=foundations&trail=t1&path=second',
    overrides: { view: 'problem' }
  });
  const params = new URLSearchParams(link.split('?')[1]);
  assert.equal(params.get('file'), 'file-a');
  assert.equal(params.get('language'), 'python');
  assert.equal(params.get('p'), 'two-sum');
  assert.equal(params.get('mode'), 'problem');
  assert.equal(params.get('lesson'), null);
  assert.equal(params.get('course'), null, 'legacy course parameter is replaced by language');
  assert.equal(params.get('problem'), null);
  assert.equal(params.get('view'), null);
  assert.equal(params.get('runtime'), null, 'runtime matching language is omitted');
  assert.deepEqual(params.getAll('path'), ['foundations', 'second']);
  assert.equal(params.get('trail'), 't1');

  const href = contextHref('./index.html', { language: 'rust', runtime: 'rust', file: 'main.rs', view: 'lesson' }, { base: './learn.html?lesson=x&path=foundations' });
  assert.equal(href, './index.html?file=main.rs&language=rust&mode=code&path=foundations');
  assert.equal(contextHref('', {}), '');
  const withHash = contextHref('learn.html', { language: 'python' }, { hash: 'loop' });
  assert.equal(withHash, './learn.html?language=python&mode=lesson#loop');
  assert.equal(contextHref('learn.html', { language: 'python' }, { hash: '#loop' }), './learn.html?language=python&mode=lesson#loop');
});
