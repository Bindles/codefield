import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  SEARCH_GROUPS, createSearchIndex, fileEntriesFromLibrary,
  authoredProblemEntriesFromStorage, resolveResultHref, lessonFromSessionContext
} from '../app/global-search-model.js';

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('global search indexes lessons, problems, paths, projects and files', () => {
  const index = createSearchIndex();
  const counts = index.counts();
  assert.deepEqual(SEARCH_GROUPS.map(group => group.id), ['lessons', 'problems', 'paths', 'projects', 'files']);
  assert.ok(counts.lessons > 300, `lessons: ${counts.lessons}`);
  assert.ok(counts.problems >= 299, `problems: ${counts.problems}`);
  assert.ok(counts.paths >= 50, `paths: ${counts.paths}`);
  assert.ok(counts.projects >= 3, `projects: ${counts.projects}`);
  assert.equal(counts.files, 0);

  index.addCatalog({
    questions: [
      { number: 1, id: '1', slug: 'two-sum', title: 'Two Sum', difficulty: 'Easy', tags: [{ name: 'Array' }, { name: 'Hash Table' }] },
      { number: 9999, id: '9999', slug: 'catalog-only-problem', title: 'Catalog Only Problem', difficulty: 'Medium', tags: [{ name: 'Graph' }] }
    ]
  });
  assert.equal(index.counts().problems, 300);
  const catalogResult = index.search('catalog only');
  const problems = catalogResult.groups.find(group => group.id === 'problems');
  assert.equal(problems.items[0].title, 'Catalog Only Problem');
  assert.equal(problems.items[0].href, './problems-v2.html?p=catalog-only-problem&mode=learn');

  index.addAuthored([{ id: 'authored-loop', title: 'Authored Loop Check', difficulty: 'Hard', tags: ['Loops'], language: 'python' }]);
  const authored = index.search('authored loop').groups.find(group => group.id === 'problems');
  assert.equal(authored.items[0].title, 'Authored Loop Check');
  assert.match(authored.items[0].meta, /Authored/);
});

test('global search returns the right href for each group and category filter', () => {
  const index = createSearchIndex();
  const sum = index.search('two sum');
  const problemGroup = sum.groups.find(group => group.id === 'problems');
  assert.ok(problemGroup.items.some(item => item.title === 'Two Sum' && item.href === './problems-v2.html?p=two-sum&mode=learn'));

  const bookbot = index.search('bookbot');
  const projectGroup = bookbot.groups.find(group => group.id === 'projects');
  assert.ok(projectGroup.items.some(item => item.title === 'BookBot' && item.href === './learn.html?lesson=bookbot-guide&language=python'));
  const lessonGroup = bookbot.groups.find(group => group.id === 'lessons');
  assert.ok(lessonGroup.items.some(item => item.href === './learn.html?lesson=bookbot-guide&language=python'));

  const foundations = index.search('foundations').groups.find(group => group.id === 'paths');
  assert.ok(foundations.items.some(item => item.href === './learning-paths.html?path=foundations'));
  assert.ok(foundations.items.some(item => item.href.startsWith('./problems-v2.html?p=')));

  const filtered = index.search('two sum', { category: 'problems', limit: 1 });
  assert.deepEqual(filtered.groups.map(group => group.id), ['problems']);
  assert.equal(filtered.groups[0].items.length, 1);
  assert.ok(filtered.groups[0].total > 1);

  const empty = index.search('   ');
  assert.deepEqual(empty.groups, []);
  assert.equal(empty.matched, 0);
  const none = index.search('zzzz-no-such-entry-zzzz');
  assert.deepEqual(none.groups, []);
  assert.equal(none.matched, 0);
});

test('workspace files become searchable File results with readable paths', () => {
  const library = {
    entries: [
      { id: 'folder-1', type: 'folder', name: 'Practice', parentId: 'root' },
      { id: 'file-1', type: 'file', name: 'needle-solution.py', parentId: 'folder-1', language: 'python', problem: { slug: 'two-sum', title: 'Two Sum' } },
      { id: 'file-2', type: 'file', name: 'notes.md', parentId: 'root', language: 'markdown' }
    ]
  };
  const files = fileEntriesFromLibrary(library);
  assert.equal(files.length, 2);
  assert.equal(files[0].subtitle, 'Practice/needle-solution.py');
  assert.equal(files[0].href, './projects.html?file=file-1');
  const index = createSearchIndex();
  index.setFiles(files);
  assert.equal(index.counts().files, 2);
  const result = index.search('needle');
  const group = result.groups.find(item => item.id === 'files');
  assert.equal(group.items[0].title, 'needle-solution.py');
  assert.match(group.items[0].meta, /Python/);
  assert.match(group.items[0].meta, /Two Sum/);
  assert.equal(index.search('notes.md').groups.find(item => item.id === 'files').items[0].href, './projects.html?file=file-2');

  index.setFiles([]);
  assert.equal(index.counts().files, 0);
});

test('authored problem storage is read safely', () => {
  const storage = {
    getItem(key) {
      if (key !== 'codefield.authored.problems.v1') return null;
      return JSON.stringify([{ id: 'mine-1', title: 'My Custom Problem', difficulty: 'Easy', tags: ['Array'], language: 'javascript' }, { bad: true }]);
    }
  };
  const entries = authoredProblemEntriesFromStorage(storage);
  assert.equal(entries.length, 1);
  assert.equal(entries[0].kind, 'problems');
  assert.equal(entries[0].title, 'My Custom Problem');
  assert.match(entries[0].meta, /Authored/);
  assert.equal(authoredProblemEntriesFromStorage({ getItem() { return '{bad json'; } }).length, 0);
});

test('problem results keep the current lesson when opened from Learn', () => {
  const entry = { kind: 'problems', href: './problems-v2.html?p=two-sum&mode=learn' };
  assert.equal(
    resolveResultHref(entry, 'http://127.0.0.1:8766/app/learn.html?lesson=hash-maps&language=javascript'),
    './problems-v2.html?p=two-sum&mode=learn&fromLesson=hash-maps'
  );
  assert.equal(resolveResultHref(entry, 'http://127.0.0.1:8766/app/problems-v2.html?p=lru-cache'), './problems-v2.html?p=two-sum&mode=learn');
  assert.equal(resolveResultHref({ kind: 'lessons', href: './learn.html?lesson=arrays-loops&language=javascript' }, 'http://127.0.0.1:8766/app/learn.html?lesson=hash-maps'), './learn.html?lesson=arrays-loops&language=javascript');
  const practicePath = { kind: 'paths', href: './problems-v2.html?p=two-sum&mode=learn&path=foundations' };
  assert.equal(
    resolveResultHref(practicePath, 'http://127.0.0.1:8766/app/learn.html?lesson=hash-maps&language=javascript'),
    './problems-v2.html?p=two-sum&mode=learn&path=foundations&fromLesson=hash-maps'
  );

  // Practice already carrying a lesson keeps it when search opens another problem or path.
  assert.equal(
    resolveResultHref(entry, 'http://127.0.0.1:8766/app/problems-v2.html?p=lru-cache&fromLesson=hash-maps'),
    './problems-v2.html?p=two-sum&mode=learn&fromLesson=hash-maps'
  );
  assert.equal(
    resolveResultHref(practicePath, 'http://127.0.0.1:8766/app/problems-v2.html?p=lru-cache&fromLesson=arrays-loops'),
    './problems-v2.html?p=two-sum&mode=learn&path=foundations&fromLesson=arrays-loops'
  );
  // A saved tab lesson supplies context from other product pages.
  assert.equal(
    resolveResultHref(entry, 'http://127.0.0.1:8766/app/index.html', { lesson: 'hash-maps' }),
    './problems-v2.html?p=two-sum&mode=learn&fromLesson=hash-maps'
  );
  assert.equal(
    resolveResultHref(entry, 'http://127.0.0.1:8766/app/problems-v2.html?p=lru-cache', { lesson: 'hash-maps' }),
    './problems-v2.html?p=two-sum&mode=learn&fromLesson=hash-maps'
  );
  assert.equal(
    resolveResultHref(entry, '', { lesson: 'hash-maps' }),
    './problems-v2.html?p=two-sum&mode=learn&fromLesson=hash-maps'
  );
  assert.equal(resolveResultHref(entry, ''), './problems-v2.html?p=two-sum&mode=learn');
  // URL context wins over the saved lesson; an existing target lesson stays.
  assert.equal(
    resolveResultHref(entry, 'http://127.0.0.1:8766/app/learn.html?lesson=arrays-loops', { lesson: 'hash-maps' }),
    './problems-v2.html?p=two-sum&mode=learn&fromLesson=arrays-loops'
  );
  assert.equal(
    resolveResultHref({ kind: 'problems', href: './problems-v2.html?p=two-sum&mode=learn&fromLesson=two-pointers' }, 'http://127.0.0.1:8766/app/problems-v2.html?p=lru-cache&fromLesson=hash-maps'),
    './problems-v2.html?p=two-sum&mode=learn&fromLesson=two-pointers'
  );
  assert.equal(
    resolveResultHref({ kind: 'paths', href: './problems-v2.html?mode=learn' }, 'http://127.0.0.1:8766/app/problems-v2.html?p=lru-cache&fromLesson=hash-maps'),
    './problems-v2.html?mode=learn'
  );
});

test('saved session lesson is read and validated safely', () => {
  const saved = lesson => JSON.stringify({ version: 1, context: { lesson } });
  const storageFor = value => ({ getItem: key => key === 'codefield.session.context.v1' ? value : null });
  assert.equal(lessonFromSessionContext(storageFor(saved('hash-maps'))), 'hash-maps');
  assert.equal(lessonFromSessionContext(storageFor(saved('a.b_c-1'))), 'a.b_c-1');
  assert.equal(lessonFromSessionContext(storageFor(saved('  hash-maps  '))), 'hash-maps');
  for (const bad of ['', '../hash-maps', 'hash maps', '<script>', 'a'.repeat(121), null, 42]) {
    assert.equal(lessonFromSessionContext(storageFor(saved(bad))), '', String(bad));
  }
  assert.equal(lessonFromSessionContext(storageFor('{bad json')), '');
  assert.equal(lessonFromSessionContext(storageFor(null)), '');
  assert.equal(lessonFromSessionContext({ getItem() { throw new Error('blocked'); } }), '');
  assert.equal(lessonFromSessionContext(null), '');
});

test('search limits can expand one group without changing the default cap', () => {
  const pathProblems = Array.from({ length: 25 }, (_, index) => [
    `limit-${index}`, `Limit ${String(index).padStart(2, '0')} Problem`, 'Easy'
  ]);
  const index = createSearchIndex({ tracks: [], lessons: [], pathProblems, structured: [], lessonPaths: [], projects: [] });
  const base = index.search('limit');
  assert.equal(base.groups.length, 1);
  assert.equal(base.groups[0].total, 25);
  assert.equal(base.groups[0].items.length, 8);
  assert.equal(index.search('limit', { limit: 2, limits: { problems: 5 } }).groups[0].items.length, 5);
  assert.equal(index.search('limit', { limit: 8, limits: { problems: 20 } }).groups[0].items.length, 20);
  assert.equal(index.search('limit', { limit: 8, limits: { problems: 999 } }).groups[0].items.length, 25);
  assert.equal(index.search('limit', { limit: 8, limits: { problems: 0 } }).groups[0].items.length, 8);
  assert.equal(index.search('limit', { limit: 8, limits: { problems: -4 } }).groups[0].items.length, 8);
  assert.equal(index.search('limit', { limit: 8, limits: { problems: 'many' } }).groups[0].items.length, 8);
  assert.equal(index.search('limit', { limit: 8, limits: { problems: Infinity } }).groups[0].items.length, 8);
  assert.equal(index.search('limit', { limit: 8, limits: { lessons: 4 } }).groups[0].items.length, 8);
});

test('shared header entries mount one search entry and one paths entry on demand', () => {
  const entries = read('app/global-entries.js');
  const nav = read('app/unified-nav.js');
  const search = read('app/global-search.js');
  assert.match(nav, /import \{mountGlobalEntries\} from '\.\/global-entries\.js'/);
  assert.match(nav, /mountGlobalEntries\(header\)/);
  assert.match(entries, /unified-entry-search/);
  assert.match(entries, /unified-entry-paths/);
  assert.match(entries, /import\('\.\/global-search\.js'\)/);
  assert.match(entries, /import\('\.\/learn-path-picker\.js'\)/);
  assert.match(entries, /ctrlKey \|\| event\.metaKey/);
  assert.match(entries, /learn-page/);
  assert.match(entries, /STANDALONE_PAGES/);
  assert.match(entries, /autoMountStandalone/);
  assert.match(entries, /'how', 'how\.html', 'blog', 'blog\.html'/);
  assert.match(entries, /header\.matches\('\.site-head'\)/);
  for (const page of ['app/how.html', 'app/blog.html']) {
    assert.match(read(page), /data-modules="global-entries\.js"/, `${page} uses the built entries bundle`);
  }
  const catalog = read('tools/route-catalog.js');
  for (const page of ['delivery-board', 'project-map', 'demo', 'floating', 'how', 'blog']) {
    assert.match(catalog, new RegExp(`['"]?${page}['"]?: \\[[^\\]]*'global-entries\\.js'`), `${page} loads shared entries`);
  }
  assert.match(read('app/lazy-stylesheet.js'), /export function loadLazyStylesheet/);
  assert.match(read('app/global-entries.css'), /header\.global-standalone \.unified-entry/);
  assert.match(search, /SEARCH_GROUPS/);
  assert.match(search, /catalog\.json/);
  assert.match(search, /learn-path-picker\.js/);
  assert.match(search, /role="combobox"/);
  assert.match(search, /aria-activedescendant/);
  assert.match(search, /import \{ loadLibrary \} from '\.\/workspace-library\.js'/);
  assert.match(search, /loadLibrary\(\)/);
  assert.match(search, /lessonFromSessionContext\(\)/);
  assert.match(search, /global-search-more/);
  assert.match(search, /id = 'global-search-options'/);
  assert.match(search, /aria-controls="global-search-options"/);
  assert.match(search, /role', 'group'/);
  assert.match(search, /global-search-morebar/);
  assert.match(search, /if \(catalogFailed\) \{\s*\/\/ A failed catalog fetch/);
  const clearQuery = search.match(/function clearQuery\(\) \{[\s\S]*?\n\}/)?.[0] || '';
  assert.ok(clearQuery, 'search has a query clear helper');
  assert.ok(!/state\.category\s*=/.test(clearQuery), 'clearing the query keeps the selected category');
  assert.match(search, /dialog\.addEventListener\('cancel'/);
  assert.ok(read('app/global-search.css').includes('.global-search-result'));
  assert.ok(read('app/global-search.css').includes('.global-search-more'));
});

test('Practice guided-path close button keeps a unique id beside the shared picker', () => {
  const practiceHtml = read('app/problems-v2.html');
  const practiceJs = read('app/practice.js');
  assert.ok(!practiceHtml.includes('id="path-close"'));
  assert.match(practiceHtml, /id="guided-path-close"/);
  assert.match(practiceJs, /\$\('#guided-path-close'\)\.onclick = \(\) => pathDialog\?\.close\(\)/);
});

test('Learn path modal markup was replaced by the shared picker component', () => {
  const html = read('app/learn.html');
  const learn = read('app/learn.js');
  const picker = read('app/learn-path-picker.js');
  assert.ok(!html.includes('<dialog id="path-modal"'));
  assert.ok(html.includes('id="path-open"'));
  assert.match(learn, /import \{createLearnPathPicker\} from '\.\/learn-path-picker\.js'/);
  assert.match(learn, /createLearnPathPicker\(\{/);
  assert.match(learn, /pathPicker\.bindTrigger\(\$\('#path-open'\)\)/);
  assert.ok(!learn.includes('function renderSidebar'));
  assert.ok(!learn.includes('function openPathModal'));
  for (const id of ['path-modal', 'path-modal-title', 'track-summary', 'path-search', 'path-search-count', 'path-search-empty', 'learn-meter-modal', 'learn-progress-modal', 'learn-progress-label', 'track-list', 'path-close']) {
    assert.ok(picker.includes(`id="${id}"`) || picker.includes(`.querySelector('#${id}')`), `missing picker id ${id}`);
  }
  assert.match(picker, /new URL\('\.\/learn-path-picker\.css', import\.meta\.url\)/);
  assert.ok(!read('app/learn-redesign.css').includes('.path-modal'));
});
