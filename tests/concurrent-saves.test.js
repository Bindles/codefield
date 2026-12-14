import test from 'node:test';
import assert from 'node:assert/strict';
import {
  LIBRARY_KEY,
  createFile,
  emptyLibrary,
  findEntry,
  loadLibrary,
  saveLibrary,
  saveLibraryWithMerge
} from '../app/workspace-library.js';

class MemoryStorage {
  constructor() { this.map = new Map(); }
  get length() { return this.map.size; }
  key(index) { return [...this.map.keys()][index] ?? null; }
  getItem(key) { return this.map.has(key) ? this.map.get(key) : null; }
  setItem(key, value) { this.map.set(key, String(value)); }
  removeItem(key) { this.map.delete(key); }
}

function seedStorage() {
  const storage = new MemoryStorage();
  const base = emptyLibrary();
  const file = createFile(base, {name: 'race.py', language: 'python', code: 'base'});
  assert.equal(saveLibrary(base, storage), true);
  return {storage, fileId: file.id};
}

function twoViews() {
  const {storage, fileId} = seedStorage();
  const first = loadLibrary(storage);
  const second = loadLibrary(storage);
  return {storage, fileId, first, second};
}

function storedFile(storage, fileId) {
  return findEntry(loadLibrary(storage), fileId);
}

test('two views that change the same file keep both revisions', () => {
  const {storage, fileId, first, second} = twoViews();
  findEntry(first, fileId).code = 'from-first';
  findEntry(second, fileId).code = 'from-second';

  assert.equal(saveLibrary(first, storage), true);
  assert.equal(saveLibraryWithMerge(second, storage), true);

  const file = storedFile(storage, fileId);
  assert.equal(file.code, 'from-first');
  assert.equal(file.versions.length, 1);
  assert.equal(file.versions[0].code, 'from-second');
  assert.match(file.versions[0].label, /Conflicting edit/);
});

test('the order of the two saves does not lose a revision', () => {
  const {storage, fileId, first, second} = twoViews();
  findEntry(first, fileId).code = 'first-text';
  findEntry(second, fileId).code = 'second-text';

  assert.equal(saveLibraryWithMerge(second, storage), true);
  assert.equal(saveLibraryWithMerge(first, storage), true);

  const file = storedFile(storage, fileId);
  const texts = [file.code, ...file.versions.map(version => version.code)];
  assert.ok(texts.includes('first-text'));
  assert.ok(texts.includes('second-text'));
});

test('100 interleavings keep both revisions every time', () => {
  const failures = [];
  for (let index = 0; index < 100; index++) {
    const {storage, fileId, first, second} = twoViews();
    const a = 'window-a-' + index;
    const b = 'window-b-' + index;
    findEntry(first, fileId).code = a;
    findEntry(second, fileId).code = b;
    const firstSaved = saveLibrary(first, storage);
    const secondSaved = saveLibraryWithMerge(second, storage);
    const file = storedFile(storage, fileId);
    const texts = [file.code, ...file.versions.map(version => version.code)];
    if (!firstSaved || !secondSaved || !texts.includes(a) || !texts.includes(b) || file.code === b) {
      failures.push({index, firstSaved, secondSaved, code: file.code, versions: file.versions.map(version => version.code)});
    }
  }
  assert.deepEqual(failures, []);
});

test('a file added in the stale view survives the merge', () => {
  const {storage, fileId, first, second} = twoViews();
  findEntry(first, fileId).code = 'first-text';
  const extra = createFile(second, {name: 'extra.py', language: 'python', code: 'extra'});
  findEntry(second, fileId).code = 'second-text';

  saveLibrary(first, storage);
  assert.equal(saveLibraryWithMerge(second, storage), true);

  const merged = loadLibrary(storage);
  assert.ok(findEntry(merged, extra.id));
  assert.equal(findEntry(merged, extra.id).code, 'extra');
  const file = findEntry(merged, fileId);
  assert.equal(file.code, 'first-text');
  assert.equal(file.versions[0].code, 'second-text');
});

test('an unrelated change wins without creating a version', () => {
  const {storage, fileId, first, second} = twoViews();
  findEntry(first, fileId).code = 'first-text';
  const other = createFile(second, {name: 'other.py', language: 'python', code: 'other'});

  saveLibrary(first, storage);
  assert.equal(saveLibraryWithMerge(second, storage), true);

  const merged = loadLibrary(storage);
  assert.equal(findEntry(merged, fileId).code, 'first-text');
  assert.equal(findEntry(merged, fileId).versions.length, 0);
  assert.ok(findEntry(merged, other.id));
});

test('a deletion made in the stored view is respected', () => {
  const {storage, fileId, first, second} = twoViews();
  first.entries = first.entries.filter(entry => entry.id !== fileId);
  saveLibrary(first, storage);

  const stale = second;
  assert.equal(saveLibraryWithMerge(stale, storage), true);
  assert.equal(findEntry(loadLibrary(storage), fileId), null);
});

test('the strict save still rejects a stale snapshot', () => {
  const {storage, fileId, first, second} = twoViews();
  findEntry(first, fileId).code = 'first-text';
  saveLibrary(first, storage);
  findEntry(second, fileId).code = 'second-text';
  assert.equal(saveLibrary(second, storage), false);
  assert.equal(findEntry(loadLibrary(storage), fileId).code, 'first-text');
});

test('the merged result is copied back into the open view', () => {
  const {storage, fileId, first, second} = twoViews();
  findEntry(first, fileId).code = 'first-text';
  const extra = createFile(first, {name: 'extra.py', language: 'python', code: 'extra'});
  saveLibrary(first, storage);

  findEntry(second, fileId).code = 'second-text';
  assert.equal(saveLibraryWithMerge(second, storage), true);
  assert.ok(findEntry(second, extra.id), 'the open view sees the other window file');
  assert.equal(findEntry(second, fileId).code, 'first-text');
});

test('storage key and version survive the merge', () => {
  const {storage, fileId, first, second} = twoViews();
  findEntry(first, fileId).code = 'first-text';
  findEntry(second, fileId).code = 'second-text';
  saveLibrary(first, storage);
  saveLibraryWithMerge(second, storage);
  const raw = JSON.parse(storage.getItem(LIBRARY_KEY));
  assert.equal(raw.version, 2);
  assert.ok(Array.isArray(raw.entries));
});
