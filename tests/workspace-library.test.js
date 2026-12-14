import test from 'node:test';
import assert from 'node:assert/strict';
import {
  LIBRARY_KEY,
  createProblemWorkspace,
  emptyLibrary,
  createFile,
  createFolder,
  deleteEntry,
  duplicateEntry,
  descendants,
  exportLibrary,
  findSavedFile,
  importLibrary,
  loadLibrary,
  moveEntry,
  pathFor,
  renameEntry,
  saveLibrary,
  saveNamedFile,
  saveProblemCode,
  saveProblemDraft,
  listProblems,
  findProblemFolder,
  childFile,
  saveVersion,
  restoreVersion
} from '../app/workspace-library.js';

function memoryStorage(initial = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, String(value)),
    removeItem: key => data.delete(key),
    get length() { return data.size; },
    key: index => [...data.keys()][index] ?? null,
    data
  };
}

test('folders, paths, renames, moves, deletes, and duplicates stay coherent', () => {
  const library = emptyLibrary();
  const src = createFolder(library, {name: 'src'});
  const lib = createFolder(library, {name: 'lib', parentId: src.id});
  const file =   createFile(library, {name: 'notes', parentId: lib.id, language: 'markdown', code: '# Notes'});
  assert.equal(pathFor(library, file.id), 'src/lib/notes.md');
  renameEntry(library, file.id, 'readme.md');
  assert.equal(pathFor(library, file.id), 'src/lib/readme.md');
  moveEntry(library, file.id, 'root');
  assert.equal(pathFor(library, file.id), 'readme.md');
  const copy = duplicateEntry(library, file.id);
  assert.equal(copy.name, 'readme-2.md');
  assert.notEqual(copy.id, file.id);
  deleteEntry(library, src.id);
  assert.equal(library.entries.some(entry => entry.id === lib.id), false);
  assert.equal(library.entries.some(entry => entry.parentId === lib.id), false);
});

test('problem folders separate languages and repeated saves become versions', () => {
  const library = emptyLibrary();
  const problem = {slug: 'two-sum', title: 'Two Sum', number: 1, difficulty: 'Easy'};
  const py = saveProblemCode(library, problem, 'python', 'def two_sum(nums, target):\n    return [0, 1]');
  const js = saveProblemCode(library, problem, 'javascript', 'function twoSum(nums, target) { return [0, 1]; }');
  assert.equal(py.folder.id, js.folder.id);
  assert.notEqual(py.file.id, js.file.id);
  assert.equal(pathFor(library, py.file.id), 'LeetCode/0001-two-sum/solution.py');
  assert.equal(pathFor(library, js.file.id), 'LeetCode/0001-two-sum/solution.js');
  const secondPy = saveProblemCode(library, problem, 'python', 'def two_sum(nums, target):\n    return [1, 0]', {label: 'Swap'});
  assert.equal(secondPy.file.id, py.file.id);
  assert.equal(secondPy.file.versions.length, 1);
  assert.match(secondPy.file.versions[0].code, /\[0, 1\]/);
  assert.equal(listProblems(library).length, 1);
  assert.deepEqual(listProblems(library)[0].languages.sort(), ['javascript', 'python']);
  const draft = saveProblemDraft(library, problem, 'python', 'def two_sum(nums, target):\n    pass');
  assert.equal(draft.file.name, 'draft.py');
  assert.notEqual(draft.file.id, py.file.id);
  assert.equal(childFile(library, py.folder.id, 'draft.py').id, draft.file.id);
});

test('extension wins over a conflicting language picker', () => {
  const library = emptyLibrary();
  const file = createFile(library, {name: 'main.js', language: 'python', code: 'console.log(1)'});
  assert.equal(file.name, 'main.js');
  assert.equal(file.language, 'javascript');
});

test('opening an existing problem language never blanks its code', () => {
  const library = emptyLibrary();
  const problem = {slug: 'two-sum', title: 'Two Sum', number: 1};
  saveProblemCode(library, problem, 'python', 'def two_sum(): pass');
  const {file} = createProblemWorkspace(library, {...problem, language: 'python', code: ''});
  assert.equal(file.code, 'def two_sum(): pass');
});

test('duplicating a problem folder creates a separate problem identity', () => {
  const library = emptyLibrary();
  const original = saveProblemCode(library, {slug: 'two-sum', title: 'Two Sum', number: 1}, 'python', 'pass');
  const copy = duplicateEntry(library, original.folder.id);
  assert.equal(copy.problem.slug, 'two-sum-copy');
  const copyFile = descendants(library, copy.id).find(entry => entry.type === 'file');
  assert.equal(copyFile.problem.slug, 'two-sum-copy');
  assert.notEqual(findProblemFolder(library, 'two-sum').id, copy.id);
});

test('later saves do not downgrade known problem metadata', () => {
  const library = emptyLibrary();
  saveProblemCode(library, {slug: 'two-sum', title: 'Two Sum', number: 1, difficulty: 'Easy'}, 'python', 'pass');
  saveProblemCode(library, {slug: 'two-sum', title: 'Two Sum'}, 'javascript', 'pass');
  const folder = findProblemFolder(library, 'two-sum');
  assert.equal(folder.problem.number, 1);
  assert.equal(folder.problem.difficulty, 'Easy');
});

test('problem folders distinguish a harder variant', () => {
  const library = emptyLibrary();
  const normal = saveProblemCode(library, {slug: 'two-sum', title: 'Two Sum', number: 1}, 'python', 'pass');
  const harder = saveProblemCode(library, {slug: 'two-sum', title: 'Two Sum', number: 1, variant: true}, 'python', 'pass');
  assert.notEqual(normal.folder.id, harder.folder.id);
  assert.match(pathFor(library, harder.file.id), /two-sum-harder\/solution\.py$/);
});

test('manual versions can be restored without losing the current state', () => {
  const library = emptyLibrary();
  const file = createFile(library, {name: 'main.py', language: 'python', code: 'one'});
  saveVersion(library, file.id, 'Checkpoint');
  assert.equal(file.versions.length, 1);
  file.code = 'two';
  const recovered = restoreVersion(library, file.id, file.versions[0].id);
  assert.equal(recovered.entry.code, 'one');
  assert.equal(recovered.entry.versions.length, 2);
});

test('legacy projects, saved files, practice work, and extension drafts migrate once', () => {
  const storage = memoryStorage({
    'codefield.projects.v1': JSON.stringify({
      active: 'src/app.js',
      files: [
        {path: 'src/app.js', code: 'console.log(1)'},
        {path: 'README.md', code: '# Demo'}
      ]
    }),
    'codefield.editor.files.v1': JSON.stringify([
      {id: 'old-1', name: 'voice-note', language: 'ruby', code: 'puts 1', kind: 'file'}
    ]),
    'codefield.practice.v1': JSON.stringify({
      solutions: [{id: 's1', slug: 'two-sum', language: 'python', name: 'Map', code: 'def two_sum(): pass', verified: true}],
      drafts: {
        'two-sum:ruby': 'def two_sum; end',
        'two-sum:python:harder': 'def two_sum; end'
      }
    }),
    'codefield.two-sum.python': 'def two_sum():\n    pass',
    'codefield.language.two-sum': 'python'
  });
  const library = loadLibrary(storage);
  assert.ok(storage.data.has(LIBRARY_KEY));
  assert.equal(pathFor(library, library.entries.find(entry => entry.name === 'app.js').id), 'src/app.js');
  assert.equal(pathFor(library, library.entries.find(entry => entry.name === 'voice-note.rb').id), 'Saved/voice-note.rb');
  const problem = findProblemFolder(library, 'two-sum');
  assert.ok(problem);
  assert.ok(childFile(library, problem.id, 'solution.py'));
  assert.ok(childFile(library, problem.id, 'draft.py'));
  assert.ok(childFile(library, problem.id, 'draft.rb'));
  const count = library.entries.length;
  const again = loadLibrary(storage);
  assert.equal(again.entries.length, count);
});

test('library export and merge import preserve paths and content', () => {
  const source = emptyLibrary();
  const src = createFolder(source, {name: 'src'});
  createFile(source, {name: 'main.rb', parentId: src.id, language: 'ruby', code: 'puts 1'});
  const raw = exportLibrary(source);
  const target = emptyLibrary();
  importLibrary(target, raw, {mode: 'replace'});
  assert.ok(target.entries.some(entry => pathFor(target, entry.id) === 'src/main.rb'));
  const merged = emptyLibrary();
  importLibrary(merged, raw, {mode: 'merge'});
  importLibrary(merged, raw, {mode: 'merge'});
  const files = merged.entries.filter(entry => entry.type === 'file' && entry.name === 'main.rb');
  assert.equal(files.length, 1);
});

test('named files remain findable across the shared library', () => {
  const storage = memoryStorage();
  saveNamedFile('Example', 'ruby', 'puts 1', storage);
  saveNamedFile('example', 'python', 'print(2)', storage);
  saveNamedFile('EXAMPLE', 'ruby', 'puts 3', storage);
  assert.equal(findSavedFile('example', 'ruby', storage).code, 'puts 3');
  assert.equal(findSavedFile('EXAMPLE', 'python', storage).code, 'print(2)');
  assert.equal(findSavedFile('example', 'go', storage), undefined);
  saveLibrary(loadLibrary(storage), storage);
});

test('a loaded library keeps its stored modification time', () => {
  const library = emptyLibrary();
  createFile(library, {name: 'keep.py', language: 'python', code: 'print(1)\n'});
  library.updatedAt = '2026-12-01T10:00:00.000Z';
  const storage = memoryStorage({[LIBRARY_KEY]: JSON.stringify(library)});
  const loaded = loadLibrary(storage);
  assert.equal(loaded.updatedAt, '2026-12-01T10:00:00.000Z');
  assert.equal(exportLibrary(loaded), exportLibrary(loaded), 'an export must not restamp the library');
});

test('a version keeps the Unicode file name from its save time', () => {
  const library = emptyLibrary();
  const file = createFile(library, {name: 'résumé.py', language: 'python', code: 'print(1)\n'});
  const version = saveVersion(library, file.id, 'First save');
  assert.equal(version.name, 'résumé.py');
  renameEntry(library, file.id, 'résumé-🧪.py');
  const storage = memoryStorage({[LIBRARY_KEY]: JSON.stringify(library)});
  const restored = loadLibrary(storage);
  assert.equal(restored.entries[0].name, 'résumé-🧪.py');
  assert.equal(restored.entries[0].versions[0].name, 'résumé.py');
});
