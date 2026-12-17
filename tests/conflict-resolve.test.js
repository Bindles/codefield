import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CONFLICT_LABEL,
  createFile,
  emptyLibrary,
  exportLibrary,
  findEntry,
  importLibrary,
  isConflictVersion,
  loadLibrary,
  mergeLibrary,
  normalizeLibrary,
  resolveConflict,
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

function conflictState() {
  const storage = new MemoryStorage();
  const base = emptyLibrary();
  const file = createFile(base, {name: 'race.py', language: 'python', code: 'base'});
  assert.equal(saveLibrary(base, storage), true);
  const first = loadLibrary(storage);
  const second = loadLibrary(storage);
  findEntry(first, file.id).code = 'from-first';
  findEntry(second, file.id).code = 'from-second';
  assert.equal(saveLibrary(first, storage), true);
  assert.equal(saveLibraryWithMerge(second, storage), true);
  const stored = findEntry(loadLibrary(storage), file.id);
  return {storage, fileId: file.id, file: stored, draft: stored.versions.find(isConflictVersion)};
}

test('a merge flags the kept draft as a conflict that survives a reload', () => {
  const {file, draft} = conflictState();
  assert.equal(file.code, 'from-first');
  assert.ok(draft, 'the other draft is kept as a version');
  assert.equal(draft.code, 'from-second');
  assert.equal(draft.label, CONFLICT_LABEL);
  assert.equal(draft.conflict, true);
  assert.equal(isConflictVersion(draft), true);
  assert.equal(isConflictVersion({label: 'Manual save'}), false);
  assert.equal(isConflictVersion(null), false);
});

test('a legacy conflict version with only the label is flagged on load', () => {
  const library = emptyLibrary();
  const file = createFile(library, {name: 'legacy.py', language: 'python', code: 'current'});
  file.versions = [{id: 'v1', code: 'other', label: CONFLICT_LABEL, createdAt: '2026-12-15T10:00:00.000Z'}];
  const normalized = normalizeLibrary(JSON.parse(JSON.stringify(library)));
  const version = normalized.entries[0].versions[0];
  assert.equal(version.conflict, true);
  assert.equal(isConflictVersion(version), true);
  const exported = exportLibrary(normalized);
  const restored = emptyLibrary();
  importLibrary(restored, exported, {mode: 'replace'});
  assert.equal(restored.entries[0].versions[0].conflict, true);
});

test('keep current drops the other draft and stays resolved after reload', () => {
  const {storage, fileId, draft} = conflictState();
  const view = loadLibrary(storage);
  const result = resolveConflict(view, fileId, draft.id, 'current');
  assert.equal(result.choice, 'current');
  assert.equal(result.code, 'from-first');
  assert.equal(result.file.code, 'from-first');
  assert.equal(result.file.versions.length, 0);
  assert.equal(saveLibrary(view, storage), true);
  const reloaded = findEntry(loadLibrary(storage), fileId);
  assert.equal(reloaded.code, 'from-first');
  assert.equal(reloaded.versions.length, 0);
  assert.equal(reloaded.versions.some(isConflictVersion), false);
});

test('keep this draft makes it current and keeps the old current in history', () => {
  const {storage, fileId, draft} = conflictState();
  const view = loadLibrary(storage);
  const result = resolveConflict(view, fileId, draft.id, 'draft');
  assert.equal(result.code, 'from-second');
  assert.equal(result.file.code, 'from-second');
  assert.equal(result.file.versions.some(isConflictVersion), false);
  assert.equal(result.file.versions.length, 1);
  assert.equal(result.file.versions[0].code, 'from-first');
  assert.match(result.file.versions[0].label, /Before resolving conflict/);
  assert.equal(saveLibrary(view, storage), true);
  const reloaded = findEntry(loadLibrary(storage), fileId);
  assert.equal(reloaded.code, 'from-second');
  assert.equal(reloaded.versions.some(isConflictVersion), false);
  assert.equal(reloaded.versions[0].code, 'from-first');
});

test('save both keeps the current code and turns the draft into a normal version', () => {
  const {storage, fileId, draft} = conflictState();
  const view = loadLibrary(storage);
  const result = resolveConflict(view, fileId, draft.id, 'both');
  assert.equal(result.code, 'from-first');
  assert.equal(result.file.code, 'from-first');
  assert.equal(result.file.versions.length, 1);
  assert.equal(result.file.versions[0].code, 'from-second');
  assert.equal(result.file.versions[0].label, 'Other draft (kept)');
  assert.equal(result.file.versions[0].conflict, undefined);
  assert.equal(isConflictVersion(result.file.versions[0]), false);
  assert.equal(saveLibrary(view, storage), true);
  const reloaded = findEntry(loadLibrary(storage), fileId);
  assert.equal(reloaded.code, 'from-first');
  assert.equal(reloaded.versions.length, 1);
  assert.equal(reloaded.versions[0].code, 'from-second');
  assert.equal(reloaded.versions.some(isConflictVersion), false);
});

test('an unknown draft, choice or file leaves the file unchanged', () => {
  const {storage, fileId, draft} = conflictState();
  const view = loadLibrary(storage);
  const file = findEntry(view, fileId);
  const before = JSON.stringify(file);
  assert.equal(resolveConflict(view, fileId, 'nope', 'current'), null);
  assert.equal(resolveConflict(view, fileId, draft.id, 'other'), null);
  assert.equal(resolveConflict(view, 'missing-file', draft.id, 'current'), null);
  assert.equal(JSON.stringify(file), before);
});

test('resolving one conflict keeps a second conflict visible', () => {
  const {storage, fileId} = conflictState();
  const view = loadLibrary(storage);
  const file = findEntry(view, fileId);
  file.versions.push({id: 'second-draft', code: 'third-text', label: CONFLICT_LABEL, conflict: true, createdAt: '2026-12-16T10:00:00.000Z'});
  const firstDraft = file.versions.find(version => version.id !== 'second-draft');
  resolveConflict(view, fileId, firstDraft.id, 'current');
  assert.equal(file.versions.length, 1);
  assert.equal(file.versions[0].id, 'second-draft');
  assert.equal(isConflictVersion(file.versions[0]), true);
});

test('mergeLibrary flags a new conflict and does not duplicate the same draft', () => {
  const storage = new MemoryStorage();
  const initial = emptyLibrary();
  const file = createFile(initial, {name: 'race.py', language: 'python', code: 'base'});
  assert.equal(saveLibrary(initial, storage), true);
  const base = loadLibrary(storage);
  const mine = loadLibrary(storage);
  const theirs = loadLibrary(storage);
  findEntry(mine, file.id).code = 'mine-new';
  findEntry(theirs, file.id).code = 'theirs-new';
  const merged = mergeLibrary(base, mine, theirs);
  const mergedFile = findEntry(merged, file.id);
  assert.equal(mergedFile.code, 'theirs-new');
  assert.equal(mergedFile.versions.length, 1);
  assert.equal(mergedFile.versions[0].label, CONFLICT_LABEL);
  assert.equal(mergedFile.versions[0].conflict, true);
  assert.equal(isConflictVersion(mergedFile.versions[0]), true);
  const again = mergeLibrary(base, mine, merged);
  assert.equal(findEntry(again, file.id).versions.filter(isConflictVersion).length, 1);
});
