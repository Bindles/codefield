import test from 'node:test';
import assert from 'node:assert/strict';
import {
  LIBRARY_VERSION,
  createFile,
  emptyLibrary,
  exportLibrary,
  importLibrary,
  normalizeLibrary
} from '../app/workspace-library.js';

function seeded() {
  const library = emptyLibrary();
  const keep = createFile(library, {name: 'keep.py', language: 'python', code: 'print("keep")'});
  const notes = createFile(library, {name: 'notes.md', language: 'markdown', code: '# Notes'});
  return {library, keep, notes};
}

function entryByPath(library, name) {
  return library.entries.find(entry => entry.name === name);
}

test('a valid export round-trips through import', () => {
  const {library} = seeded();
  const raw = exportLibrary(library);
  const target = emptyLibrary();
  importLibrary(target, raw, {mode: 'replace'});
  assert.equal(target.version, LIBRARY_VERSION);
  assert.equal(target.entries.length, 2);
  assert.equal(entryByPath(target, 'keep.py').code, 'print("keep")');
  assert.equal(entryByPath(target, 'notes.md').code, '# Notes');
});

test('export removes Trash without touching live entries', () => {
  const {library, keep} = seeded();
  library.trash = [{entries: [{id: keep.id, type: 'file', name: 'keep.py'}]}];
  const exported = JSON.parse(exportLibrary(library));
  assert.deepEqual(exported.trash, []);
  assert.equal(exported.entries.length, 2);
  assert.equal(exported.version, LIBRARY_VERSION);
});

test('truncated JSON throws before the target changes', () => {
  const {library} = seeded();
  const target = library;
  const before = exportLibrary(target);
  assert.throws(() => importLibrary(target, '{"version":2,"entries":['), /JSON/);
  assert.equal(exportLibrary(target), before);
});

test('a future schema is rejected before it can change the library', () => {
  const target = seeded().library;
  const before = exportLibrary(target);
  const future = JSON.stringify({
    version: LIBRARY_VERSION + 1,
    entries: [{id: 'future', type: 'file', parentId: 'root', name: 'future.txt', code: 'future'}]
  });
  assert.throws(() => importLibrary(target, future, {mode: 'replace'}), /format 3|Update Codefield/);
  assert.equal(exportLibrary(target), before);
});

test('a non-array entries field is rejected before it can change the library', () => {
  const target = seeded().library;
  const before = exportLibrary(target);
  assert.throws(() => importLibrary(target, JSON.stringify({version: LIBRARY_VERSION, entries: 'not-an-array'}), {mode: 'replace'}), /damaged|incomplete/);
  assert.equal(exportLibrary(target), before);
});

test('malformed entries are rejected before they can change the library', () => {
  const target = seeded().library;
  const before = exportLibrary(target);
  assert.throws(() => importLibrary(target, JSON.stringify({version: LIBRARY_VERSION, entries: [null, 5, 'bad']}), {mode: 'replace'}), /damaged|incomplete/);
  assert.throws(() => importLibrary(target, JSON.stringify({version: LIBRARY_VERSION, entries: [{type: 'unknown', name: 'x'}]}), {mode: 'merge'}), /damaged|incomplete/);
  assert.equal(exportLibrary(target), before);
});

test('a cyclic parent loop is repaired to the root', () => {
  const cyclic = {
    version: LIBRARY_VERSION,
    entries: [
      {id: 'loop-file', type: 'file', parentId: 'loop-folder', name: 'loop.txt', code: 'loop'},
      {id: 'loop-folder', type: 'folder', parentId: 'loop-file', name: 'Loop'}
    ]
  };
  const library = normalizeLibrary(cyclic);
  const folder = library.entries.find(entry => entry.id === 'loop-folder');
  const file = library.entries.find(entry => entry.id === 'loop-file');
  // A file cannot be a folder parent, so the folder moves to the root and the
  // file stays inside it. Walking up must terminate.
  assert.equal(folder.parentId, 'root');
  assert.equal(file.parentId, 'loop-folder');
  let parent = file.parentId;
  const seen = new Set();
  while (parent !== 'root' && !seen.has(parent)) {
    seen.add(parent);
    parent = library.entries.find(entry => entry.id === parent)?.parentId || 'root';
  }
  assert.equal(parent, 'root');
});

test('a merge with a matching path keeps the old code as a version', () => {
  const target = emptyLibrary();
  const file = createFile(target, {name: 'keep.py', language: 'python', code: 'old-code'});
  const incoming = emptyLibrary();
  createFile(incoming, {name: 'keep.py', language: 'python', code: 'new-code'});
  importLibrary(target, exportLibrary(incoming), {mode: 'merge'});
  const kept = target.entries.find(entry => entry.id === file.id);
  assert.equal(kept.code, 'new-code');
  assert.deepEqual(kept.versions.map(version => version.code), ['old-code']);
});

test('a merge keeps every unrelated existing entry', () => {
  const {library} = seeded();
  const before = library.entries.map(entry => ({id: entry.id, code: entry.code}));
  const incoming = emptyLibrary();
  createFile(incoming, {name: 'new.py', language: 'python', code: 'new'});
  importLibrary(library, exportLibrary(incoming), {mode: 'merge'});
  for (const entry of before) {
    const after = library.entries.find(item => item.id === entry.id);
    assert.equal(after.code, entry.code, entry.id);
  }
  assert.equal(library.entries.length, before.length + 1);
});
