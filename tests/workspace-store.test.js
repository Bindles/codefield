import test from 'node:test';
import assert from 'node:assert/strict';
import {
  META_KEY,
  MAX_BACKUPS,
  SCHEMA,
  STORE_BACKUPS,
  STORE_DB_NAME,
  STORE_DB_VERSION,
  STORE_ENTRIES,
  STORE_META,
  StaleRevisionError,
  createBackupRecord,
  diffEntries,
  entryDigest,
  hashText,
  libraryCounts,
  libraryFromRecords,
  nextRevision,
  openStore,
  saveEntry,
  stableStringify,
  verifyBackupRecord
} from '../app/workspace-store.js';
import {
  LIBRARY_KEY,
  createFile,
  createFolder,
  emptyLibrary,
  exportLibrary,
  normalizeLibrary,
  saveProblemCode,
  saveVersion,
  trashEntry,
  writeFile
} from '../app/workspace-library.js';

test('the schema declares the documented stores, keys and indexes', () => {
  assert.equal(STORE_DB_NAME, 'codefield-workspace');
  assert.equal(STORE_DB_VERSION, 1);
  assert.equal(SCHEMA.database, STORE_DB_NAME);
  assert.equal(SCHEMA.version, STORE_DB_VERSION);
  assert.deepEqual(Object.keys(SCHEMA.stores).sort(), ['backups', 'entries', 'meta']);
  assert.equal(SCHEMA.stores.entries.keyPath, 'id');
  assert.deepEqual(Object.keys(SCHEMA.stores.entries.indexes).sort(), ['by-parent', 'by-type', 'by-updated']);
  assert.equal(SCHEMA.stores.meta.keyPath, 'key');
  assert.equal(SCHEMA.stores.backups.keyPath, 'id');
  assert.deepEqual(Object.keys(SCHEMA.stores.backups.indexes), ['by-created']);
  assert.equal(META_KEY, 'library');
  assert.equal(MAX_BACKUPS, 3);
  assert.equal(STORE_ENTRIES, 'entries');
  assert.equal(STORE_META, 'meta');
  assert.equal(STORE_BACKUPS, 'backups');
});

test('stableStringify and hashText do not depend on key order', () => {
  const left = { b: 1, a: { d: 2, c: [3, { y: 1, x: 2 }] } };
  const right = { a: { c: [3, { x: 2, y: 1 }], d: 2 }, b: 1 };
  assert.equal(stableStringify(left), stableStringify(right));
  assert.equal(stableStringify(left), '{"a":{"c":[3,{"x":2,"y":1}],"d":2},"b":1}');
  assert.equal(stableStringify({ a: undefined, b: 2 }), '{"b":2}');
  assert.equal(hashText('hello'), '3610a686');
  assert.equal(hashText('hello'), hashText('hello'));
  assert.notEqual(hashText('hello'), hashText('hello!'));
  assert.equal(hashText(''), '00000000');
  assert.equal(entryDigest({ id: 'a', code: 'x' }), entryDigest({ code: 'x', id: 'a' }));
  assert.notEqual(entryDigest({ id: 'a', code: 'x' }), entryDigest({ id: 'a', code: 'y' }));
});

test('libraryCounts counts entries, versions and UTF-8 code bytes', () => {
  const library = emptyLibrary();
  const folder = createFolder(library, { name: 'src' });
  const file = createFile(library, { name: 'main.py', parentId: folder.id, language: 'python', code: 'é' });
  saveVersion(library, file.id, 'One');
  saveVersion(library, file.id, 'Two');
  const counts = libraryCounts(library);
  assert.deepEqual(counts, { entries: 2, files: 1, folders: 1, versions: 2, bytes: 2 });
  assert.equal(libraryCounts(emptyLibrary()).entries, 0);
});

test('libraryFromRecords rebuilds the exported v2 library and keeps the array order', () => {
  const library = emptyLibrary();
  const src = createFolder(library, { name: 'src' });
  const main = createFile(library, { name: 'main.py', parentId: src.id, language: 'python', code: 'print(1)\n' });
  writeFile(library, main.id, 'print(2)\n', { version: true, label: 'Change' });
  saveVersion(library, main.id, 'Checkpoint');
  library.pins.push(main.id);
  library.recent.push(main.id);
  saveProblemCode(library, { slug: 'two-sum', title: 'Two Sum', number: 1, difficulty: 'Easy' }, 'python', 'def two_sum(): pass');
  const temp = createFile(library, { name: 'temp.txt', language: 'text', code: 'old' });
  trashEntry(library, temp.id);
  library.ui.activeFileId = main.id;
  library.ui.openTabIds = [main.id];
  library.ui.expandedFolderIds = [src.id];
  const normalized = normalizeLibrary(library);
  const meta = {
    key: META_KEY,
    schema: STORE_DB_VERSION,
    version: 2,
    updatedAt: normalized.updatedAt,
    revision: 'r1-test',
    entryOrder: normalized.entries.map(entry => entry.id),
    pins: normalized.pins,
    recent: normalized.recent,
    trash: normalized.trash,
    ui: normalized.ui
  };
  const rebuilt = libraryFromRecords(meta, [...normalized.entries].reverse());
  assert.equal(exportLibrary(rebuilt), exportLibrary(normalized));
  assert.deepEqual(rebuilt.entries.map(entry => entry.id), normalized.entries.map(entry => entry.id));
  assert.deepEqual(rebuilt.ui, normalized.ui);
  assert.equal(rebuilt.trash.length, 1);
  assert.equal(rebuilt.entries.find(entry => entry.id === main.id).versions.length, 2);
  assert.ok(rebuilt.entries.some(entry => entry.problem?.slug === 'two-sum'));
  // Records missing from entryOrder are still returned.
  const partial = libraryFromRecords({ ...meta, entryOrder: [] }, normalized.entries);
  assert.equal(partial.entries.length, normalized.entries.length);
});

test('diffEntries puts only changed or new records and removes missing ids', () => {
  const a = { id: 'a', type: 'file', code: 'one' };
  const b = { id: 'b', type: 'file', code: 'two' };
  const c = { id: 'c', type: 'file', code: 'three' };
  const d = { id: 'd', type: 'file', code: 'four' };
  const result = diffEntries([a, b, d], [a, { ...b, code: 'changed' }, c]);
  assert.deepEqual(result.put.map(entry => entry.id), ['b', 'c']);
  assert.deepEqual(result.remove, ['d']);
  const none = diffEntries([a, b, c], [a, b, c]);
  assert.equal(none.put.length, 0);
  assert.equal(none.remove.length, 0);
  const fresh = diffEntries([], [a, b]);
  assert.equal(fresh.put.length, 2);
  assert.equal(fresh.remove.length, 0);
});

test('nextRevision increments the sequence and chains the hash', () => {
  const first = nextRevision(null, 'a');
  assert.equal(first.seq, 1);
  assert.match(first.revision, /^r1-[0-9a-f]{8}$/);
  assert.deepEqual(nextRevision(undefined, 'a'), first);
  const second = nextRevision(first, 'b');
  assert.equal(second.seq, 2);
  assert.match(second.revision, /^r2-[0-9a-f]{8}$/);
  assert.notEqual(second.hash, nextRevision(first, 'c').hash);
  assert.notEqual(nextRevision(first, 'b').revision, first.revision);
});

test('a stale revision error carries the expected and actual revision', () => {
  const error = new StaleRevisionError('r1-old', 'r2-new');
  assert.equal(error.name, 'StaleRevisionError');
  assert.equal(error.code, 'STALE_REVISION');
  assert.equal(error.expected, 'r1-old');
  assert.equal(error.actual, 'r2-new');
  assert.match(error.message, /changed since this view loaded/);
});

test('createBackupRecord validates the v2 text and stores its checksum and counts', () => {
  const library = emptyLibrary();
  createFile(library, { name: 'main.py', language: 'python', code: 'print(1)\n' });
  const raw = JSON.stringify(normalizeLibrary(library));
  const record = createBackupRecord(raw, { now: new Date('2026-12-17T00:00:00.000Z'), id: 'backup-test' });
  assert.equal(record.id, 'backup-test');
  assert.equal(record.createdAt, '2026-12-17T00:00:00.000Z');
  assert.equal(record.reason, 'migration');
  assert.equal(record.source, raw);
  assert.equal(record.checksum, 'crc32-' + hashText(raw));
  assert.equal(record.counts.entries, 1);
  assert.equal(record.counts.files, 1);
  assert.throws(() => createBackupRecord('{"version":2,"entries":['), /not valid JSON/);
  assert.throws(() => createBackupRecord(JSON.stringify({ version: 3, entries: [] })), /format 3/);
  assert.throws(() => createBackupRecord(JSON.stringify({ version: 2, entries: 'nope' })), /damaged or incomplete/);
  assert.throws(() => createBackupRecord(JSON.stringify({ hello: 'world' })), /damaged or incomplete/);
});

test('verifyBackupRecord accepts a valid backup and rejects a tampered one', () => {
  const library = emptyLibrary();
  createFile(library, { name: 'main.py', language: 'python', code: 'print(1)\n' });
  const raw = JSON.stringify(normalizeLibrary(library));
  const record = createBackupRecord(raw, { id: 'backup-test' });
  const restored = verifyBackupRecord(record);
  assert.equal(exportLibrary(restored), exportLibrary(normalizeLibrary(JSON.parse(raw))));
  const tampered = { ...record, source: record.source.replace('print(1)', 'print(2)') };
  assert.throws(() => verifyBackupRecord(tampered), /checksum does not match/);
  assert.throws(() => verifyBackupRecord({ ...record, source: '{' }), /checksum does not match|not valid JSON/);
  assert.throws(() => verifyBackupRecord(null), /unreadable/);
});

test('openStore rejects when IndexedDB is unavailable', async () => {
  await assert.rejects(openStore(undefined), /IndexedDB is not available/);
  await assert.rejects(openStore({}), /IndexedDB is not available/);
});

test('saveEntry rejects a bad or uncloneable record before a transaction starts', async () => {
  await assert.rejects(saveEntry(null, null), /file or folder record/);
  await assert.rejects(saveEntry(null, { id: 'bad', type: 'file', code: () => {} }), /clone/i);
  await assert.rejects(saveEntry(null, { id: '', type: 'file' }), /file or folder record/);
});

test('the module imports without localStorage or IndexedDB in Node', () => {
  assert.equal(typeof globalThis.localStorage, 'undefined');
  assert.equal(typeof globalThis.indexedDB, 'undefined');
});
