// Transactional IndexedDB prototype for the Files library (DB01).
//
// The current library is one JSON value in localStorage. This module stores the
// same library as one record per entry in IndexedDB, so saving one file is a
// small readwrite transaction and a multi-record change commits or aborts as a
// unit. The v2 JSON shape stays the compatibility boundary: export writes the
// same localStorage value, and rollback restores the pre-migration text.
//
// Schema (database `codefield-workspace`, version 1):
//   entries  keyPath `id`, indexes `by-parent` (parentId), `by-type` (type),
//            `by-updated` (updatedAt). One record per file or folder, in the
//            shape `normalizeLibrary` produces.
//   meta     keyPath `key`; one record `{key: 'library', schema, version,
//            updatedAt, revision, seq, hash, counts, entryOrder, pins, recent,
//            trash, ui}`. `entryOrder` keeps the v2 array order for export.
//   backups  keyPath `id`, index `by-created` (createdAt). The last three
//            pre-migration sources `{id, createdAt, reason, source, checksum,
//            counts}`. `source` is the exact v2 JSON text.
//
// No app code calls this module yet. DB02 builds the migration on it.

import {
  LIBRARY_KEY,
  LIBRARY_VERSION,
  libraryExportStatus,
  normalizeLibrary
} from './workspace-library.js';

export const STORE_DB_NAME = 'codefield-workspace';
export const STORE_DB_VERSION = 1;
export const STORE_ENTRIES = 'entries';
export const STORE_META = 'meta';
export const STORE_BACKUPS = 'backups';
export const META_KEY = 'library';
export const MAX_BACKUPS = 3;

export const SCHEMA = Object.freeze({
  database: STORE_DB_NAME,
  version: STORE_DB_VERSION,
  stores: {
    entries: {
      keyPath: 'id',
      indexes: { 'by-parent': 'parentId', 'by-type': 'type', 'by-updated': 'updatedAt' }
    },
    meta: { keyPath: 'key' },
    backups: { keyPath: 'id', indexes: { 'by-created': 'createdAt' } }
  }
});

export class StaleRevisionError extends Error {
  constructor(expected, actual) {
    super('The workspace store changed since this view loaded. Reload it and try again.');
    this.name = 'StaleRevisionError';
    this.code = 'STALE_REVISION';
    this.expected = String(expected ?? '');
    this.actual = String(actual ?? '');
  }
}

// ---------------------------------------------------------------------------
// Pure helpers. These run in Node tests and in the browser.

const textEncoder = new TextEncoder();
const byteLength = text => textEncoder.encode(String(text ?? '')).length;

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

/** CRC32 of the UTF-8 text, as 8 lowercase hex digits. */
export function hashText(text) {
  const bytes = textEncoder.encode(String(text ?? ''));
  let crc = 0xffffffff;
  for (const byte of bytes) crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return ((crc ^ 0xffffffff) >>> 0).toString(16).padStart(8, '0');
}

/** JSON text with object keys sorted, so equal records always hash the same. */
export function stableStringify(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value) ?? 'null';
  if (Array.isArray(value)) return '[' + value.map(item => stableStringify(item)).join(',') + ']';
  const keys = Object.keys(value).filter(key => value[key] !== undefined).sort();
  return '{' + keys.map(key => JSON.stringify(key) + ':' + stableStringify(value[key])).join(',') + '}';
}

/** Digest of one entry record: changes when any stored field changes. */
export function entryDigest(entry) {
  return hashText(stableStringify(entry));
}

/** Counts shown in the store status and the pre-migration backup. */
export function libraryCounts(library) {
  const counts = { entries: 0, files: 0, folders: 0, versions: 0, bytes: 0 };
  for (const entry of library?.entries || []) {
    counts.entries += 1;
    if (entry.type === 'file') {
      counts.files += 1;
      counts.versions += Array.isArray(entry.versions) ? entry.versions.length : 0;
      counts.bytes += byteLength(entry.code);
    } else if (entry.type === 'folder') {
      counts.folders += 1;
    }
  }
  return counts;
}

function adjustCounts(counts, entry, sign) {
  if (!entry) return;
  const next = counts || { entries: 0, files: 0, folders: 0, versions: 0, bytes: 0 };
  next.entries = Math.max(0, (next.entries || 0) + sign);
  if (entry.type === 'file') {
    next.files = Math.max(0, (next.files || 0) + sign);
    next.versions = Math.max(0, (next.versions || 0) + sign * (Array.isArray(entry.versions) ? entry.versions.length : 0));
    next.bytes = Math.max(0, (next.bytes || 0) + sign * byteLength(entry.code));
  } else if (entry.type === 'folder') {
    next.folders = Math.max(0, (next.folders || 0) + sign);
  }
}

/** Rebuild a normalized library from the meta record and the entry records. */
export function libraryFromRecords(meta, entryRecords = []) {
  const byId = new Map();
  for (const record of entryRecords) if (record && record.id) byId.set(record.id, record);
  const order = Array.isArray(meta?.entryOrder) ? meta.entryOrder : [];
  const entries = [];
  const seen = new Set();
  for (const id of order) {
    const record = byId.get(id);
    if (record && !seen.has(id)) { entries.push(record); seen.add(id); }
  }
  for (const record of entryRecords) {
    if (record && record.id && !seen.has(record.id)) { entries.push(record); seen.add(record.id); }
  }
  return normalizeLibrary({
    version: LIBRARY_VERSION,
    entries,
    pins: meta?.pins,
    recent: meta?.recent,
    trash: meta?.trash,
    ui: meta?.ui,
    updatedAt: meta?.updatedAt
  });
}

/** Which entry records a full write must put and delete. */
export function diffEntries(previousEntries = [], nextEntries = []) {
  const before = new Map();
  for (const entry of previousEntries) if (entry?.id) before.set(entry.id, entryDigest(entry));
  const nextIds = new Set();
  const put = [];
  for (const entry of nextEntries) {
    if (!entry?.id) continue;
    nextIds.add(entry.id);
    if (before.get(entry.id) !== entryDigest(entry)) put.push(entry);
  }
  const remove = [...before.keys()].filter(id => !nextIds.has(id));
  return { put, remove };
}

/** Next opaque revision and sequence number for an optimistic-concurrency write. */
export function nextRevision(meta, change) {
  const seq = (Number.isInteger(meta?.seq) ? meta.seq : 0) + 1;
  const hash = hashText(String(meta?.hash || '') + '|' + String(change || ''));
  return { seq, hash, revision: 'r' + seq.toString(36) + '-' + hash };
}

/**
 * Validate v2 JSON text and build the backup record kept before a migration.
 * Throws on truncated JSON, a future format, or a damaged files export.
 */
export function createBackupRecord(raw, { id, now = new Date(), reason = 'migration' } = {}) {
  const source = String(raw ?? '');
  let parsed;
  try { parsed = JSON.parse(source); }
  catch { throw new Error('The saved library is not valid JSON.'); }
  const status = libraryExportStatus(parsed);
  if (status === 'future') {
    throw new Error(`This files export uses format ${parsed.version}. Update Codefield, then import it again.`);
  }
  if (status !== 'ok') throw new Error('The saved library is damaged or incomplete.');
  const library = normalizeLibrary(parsed);
  return {
    id: id || 'backup-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8),
    createdAt: now.toISOString(),
    reason,
    source,
    checksum: 'crc32-' + hashText(source),
    counts: libraryCounts(library)
  };
}

/** Check a backup record's checksum and schema, then return its library. */
export function verifyBackupRecord(record) {
  if (!record || typeof record !== 'object' || typeof record.source !== 'string' || !record.checksum) {
    throw new Error('The stored backup is unreadable.');
  }
  if (record.checksum !== 'crc32-' + hashText(record.source)) {
    throw new Error('The backup checksum does not match. The backup may be damaged.');
  }
  let parsed;
  try { parsed = JSON.parse(record.source); }
  catch { throw new Error('The backup is not valid JSON.'); }
  const status = libraryExportStatus(parsed);
  if (status === 'future') {
    throw new Error(`This backup uses format ${parsed.version}. Update Codefield, then restore it.`);
  }
  if (status !== 'ok') throw new Error('The backup is damaged or incomplete.');
  return normalizeLibrary(parsed);
}

function cloneValue(value) {
  try { return typeof structuredClone === 'function' ? structuredClone(value) : JSON.parse(JSON.stringify(value)); }
  catch { return JSON.parse(JSON.stringify(value)); }
}

// Strict clone for caller input: an uncloneable value must throw before any
// transaction starts, never be flattened by a JSON fallback.
function cloneRecord(value) {
  return typeof structuredClone === 'function' ? structuredClone(value) : JSON.parse(JSON.stringify(value));
}

function normalizedLibraryInput(library) {
  if (!library || typeof library !== 'object' || !Array.isArray(library.entries)) {
    throw new Error('A library with an entries array is required.');
  }
  return normalizeLibrary(library);
}

// ---------------------------------------------------------------------------
// IndexedDB plumbing.

function requestPromise(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('The IndexedDB request failed.'));
  });
}

function transactionDone(transaction) {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error || new Error('The storage transaction failed.'));
    transaction.onabort = () => reject(transaction.error || new Error('The storage transaction was aborted.'));
  });
}

async function runTransaction(db, stores, mode, work) {
  const transaction = db.transaction(stores, mode);
  const done = transactionDone(transaction);
  done.catch(() => {});
  try {
    const result = await work(transaction);
    await done;
    return result;
  } catch (error) {
    try { transaction.abort(); } catch {}
    try { await done; } catch {}
    throw error;
  }
}

/** Open (and create or upgrade) the workspace store. */
export function openStore(indexedDb = globalThis.indexedDB, { name = STORE_DB_NAME, version = STORE_DB_VERSION } = {}) {
  if (!indexedDb || typeof indexedDb.open !== 'function') {
    return Promise.reject(new Error('IndexedDB is not available in this browser.'));
  }
  return new Promise((resolve, reject) => {
    let request;
    try { request = indexedDb.open(name, version); }
    catch (error) { reject(error); return; }
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_ENTRIES)) {
        const entries = db.createObjectStore(STORE_ENTRIES, { keyPath: 'id' });
        entries.createIndex('by-parent', 'parentId');
        entries.createIndex('by-type', 'type');
        entries.createIndex('by-updated', 'updatedAt');
      }
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META, { keyPath: 'key' });
      }
      if (!db.objectStoreNames.contains(STORE_BACKUPS)) {
        const backups = db.createObjectStore(STORE_BACKUPS, { keyPath: 'id' });
        backups.createIndex('by-created', 'createdAt');
      }
    };
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => db.close();
      resolve(db);
    };
    request.onerror = () => reject(request.error || new Error('Could not open the workspace store.'));
    request.onblocked = () => reject(new Error('Close other Codefield tabs and try again.'));
  });
}

export function closeStore(db) {
  try { db?.close?.(); } catch {}
}

export function deleteStore(indexedDb = globalThis.indexedDB, name = STORE_DB_NAME) {
  if (!indexedDb || typeof indexedDb.deleteDatabase !== 'function') return Promise.resolve(false);
  return new Promise((resolve, reject) => {
    const request = indexedDb.deleteDatabase(name);
    request.onsuccess = () => resolve(true);
    request.onerror = () => reject(request.error || new Error('Could not delete the workspace store.'));
    request.onblocked = () => reject(new Error('Close other Codefield tabs before deleting the store.'));
  });
}

/** Read the whole library. Returns null for an empty store. */
export async function loadFromStore(db) {
  const transaction = db.transaction([STORE_ENTRIES, STORE_META], 'readonly');
  const done = transactionDone(transaction);
  const metaStore = transaction.objectStore(STORE_META);
  const entriesStore = transaction.objectStore(STORE_ENTRIES);
  const metaRequest = requestPromise(metaStore.get(META_KEY));
  const entriesRequest = requestPromise(entriesStore.getAll());
  const [meta, entryRecords] = await Promise.all([metaRequest, entriesRequest]);
  await done;
  if (!meta) return null;
  if (Number(meta.schema) > STORE_DB_VERSION) {
    throw new Error(`This workspace store uses schema ${meta.schema}. Update Codefield to open it.`);
  }
  const library = libraryFromRecords(meta, entryRecords);
  return { library, meta, revision: String(meta.revision || '') };
}

/** Store status without loading entries: counts, revision and time. */
export async function storeStatus(db) {
  const transaction = db.transaction([STORE_META], 'readonly');
  const done = transactionDone(transaction);
  const meta = await requestPromise(transaction.objectStore(STORE_META).get(META_KEY));
  await done;
  if (!meta) return null;
  return {
    revision: String(meta.revision || ''),
    updatedAt: meta.updatedAt || '',
    counts: meta.counts || { entries: 0, files: 0, folders: 0, versions: 0, bytes: 0 },
    schema: meta.schema,
    version: meta.version
  };
}

function metaRecordFor(library, next) {
  return {
    key: META_KEY,
    schema: STORE_DB_VERSION,
    version: LIBRARY_VERSION,
    updatedAt: library.updatedAt || new Date().toISOString(),
    revision: next.revision,
    seq: next.seq,
    hash: next.hash,
    counts: libraryCounts(library),
    entryOrder: library.entries.map(entry => entry.id),
    pins: [...(library.pins || [])],
    recent: [...(library.recent || [])],
    trash: cloneValue(Array.isArray(library.trash) ? library.trash : []),
    ui: cloneValue(library.ui && typeof library.ui === 'object'
      ? library.ui
      : { activeFileId: '', openTabIds: [], expandedFolderIds: [] })
  };
}

async function pruneBackups(store) {
  const records = await requestPromise(store.getAll());
  records.sort((left, right) =>
    String(right.createdAt || '').localeCompare(String(left.createdAt || '')) ||
    String(right.id || '').localeCompare(String(left.id || '')));
  for (const record of records.slice(MAX_BACKUPS)) store.delete(record.id);
}

/**
 * Replace the stored library in one readwrite transaction over entries and meta
 * (and backups when a backup record is given). Only changed entries are put.
 * With `expectedRevision`, a store that moved since the read is left untouched
 * and the call rejects with StaleRevisionError.
 */
export async function writeLibrary(db, library, { expectedRevision, backup = null } = {}) {
  const target = normalizedLibraryInput(library);
  const stores = backup ? [STORE_ENTRIES, STORE_META, STORE_BACKUPS] : [STORE_ENTRIES, STORE_META];
  return runTransaction(db, stores, 'readwrite', async transaction => {
    const metaStore = transaction.objectStore(STORE_META);
    const entriesStore = transaction.objectStore(STORE_ENTRIES);
    const storedMeta = await requestPromise(metaStore.get(META_KEY));
    if (typeof expectedRevision === 'string' && String(storedMeta?.revision || '') !== expectedRevision) {
      throw new StaleRevisionError(expectedRevision, storedMeta?.revision || '');
    }
    const previousEntries = await requestPromise(entriesStore.getAll());
    const { put, remove } = diffEntries(previousEntries, target.entries);
    for (const record of put) entriesStore.put(record);
    for (const id of remove) entriesStore.delete(id);
    const next = nextRevision(storedMeta, 'write|' + target.updatedAt + '|' + put.length + '|' + remove.length);
    const meta = metaRecordFor(target, next);
    metaStore.put(meta);
    let backupId = '';
    if (backup) {
      backupId = backup.id;
      const backups = transaction.objectStore(STORE_BACKUPS);
      backups.put(backup);
      await pruneBackups(backups);
    }
    return {
      revision: meta.revision,
      put: put.length,
      removed: remove.length,
      entries: target.entries.length,
      counts: meta.counts,
      backupId
    };
  });
}

/**
 * Save one entry (a file or folder record) in a single readwrite transaction
 * over entries and meta. A new entry is appended to `entryOrder`.
 */
export async function saveEntry(db, entry, { expectedRevision } = {}) {
  if (!entry || typeof entry !== 'object' || !entry.id || !['file', 'folder'].includes(entry.type)) {
    throw new Error('A file or folder record with an id is required.');
  }
  const record = cloneRecord(entry);
  return runTransaction(db, [STORE_ENTRIES, STORE_META], 'readwrite', async transaction => {
    const metaStore = transaction.objectStore(STORE_META);
    const entriesStore = transaction.objectStore(STORE_ENTRIES);
    const storedMeta = await requestPromise(metaStore.get(META_KEY));
    if (typeof expectedRevision === 'string' && String(storedMeta?.revision || '') !== expectedRevision) {
      throw new StaleRevisionError(expectedRevision, storedMeta?.revision || '');
    }
    const previous = await requestPromise(entriesStore.get(record.id));
    entriesStore.put(record);
    const base = storedMeta || {
      key: META_KEY,
      schema: STORE_DB_VERSION,
      version: LIBRARY_VERSION,
      pins: [],
      recent: [],
      trash: [],
      ui: { activeFileId: '', openTabIds: [], expandedFolderIds: [] },
      entryOrder: [],
      counts: { entries: 0, files: 0, folders: 0, versions: 0, bytes: 0 },
      seq: 0,
      hash: ''
    };
    const counts = cloneValue(base.counts || { entries: 0, files: 0, folders: 0, versions: 0, bytes: 0 });
    adjustCounts(counts, previous, -1);
    adjustCounts(counts, record, 1);
    const entryOrder = Array.isArray(base.entryOrder) ? [...base.entryOrder] : [];
    if (!entryOrder.includes(record.id)) entryOrder.push(record.id);
    const next = nextRevision(base, 'entry|' + record.id + '|' + entryDigest(record));
    const meta = {
      ...base,
      key: META_KEY,
      schema: STORE_DB_VERSION,
      version: LIBRARY_VERSION,
      updatedAt: new Date().toISOString(),
      revision: next.revision,
      seq: next.seq,
      hash: next.hash,
      counts,
      entryOrder
    };
    metaStore.put(meta);
    return { revision: meta.revision, id: record.id, created: !previous, counts };
  });
}

/** Remove one entry in a single readwrite transaction over entries and meta. */
export async function removeEntry(db, id, { expectedRevision } = {}) {
  if (!id) throw new Error('An entry id is required.');
  return runTransaction(db, [STORE_ENTRIES, STORE_META], 'readwrite', async transaction => {
    const metaStore = transaction.objectStore(STORE_META);
    const entriesStore = transaction.objectStore(STORE_ENTRIES);
    const storedMeta = await requestPromise(metaStore.get(META_KEY));
    if (typeof expectedRevision === 'string' && String(storedMeta?.revision || '') !== expectedRevision) {
      throw new StaleRevisionError(expectedRevision, storedMeta?.revision || '');
    }
    const previous = await requestPromise(entriesStore.get(id));
    entriesStore.delete(id);
    if (!storedMeta) return { revision: '', id, removed: Boolean(previous) };
    const counts = cloneValue(storedMeta.counts || { entries: 0, files: 0, folders: 0, versions: 0, bytes: 0 });
    adjustCounts(counts, previous, -1);
    const next = nextRevision(storedMeta, 'remove|' + id);
    const meta = {
      ...storedMeta,
      updatedAt: new Date().toISOString(),
      revision: next.revision,
      seq: next.seq,
      hash: next.hash,
      counts,
      entryOrder: (storedMeta.entryOrder || []).filter(item => item !== id)
    };
    metaStore.put(meta);
    return { revision: meta.revision, id, removed: Boolean(previous), counts };
  });
}

// ---------------------------------------------------------------------------
// Compatibility and rollback with the v2 localStorage library.

/**
 * Copy the v2 library from localStorage into the store. The exact v2 text is
 * saved as a backup in the same transaction, so the import is all-or-nothing
 * and rollback can restore the original bytes.
 */
export async function importFromStorage(db, storage = globalThis.localStorage, { reason = 'migration', id } = {}) {
  if (!storage?.getItem) throw new Error('Browser storage is unavailable.');
  const raw = storage.getItem(LIBRARY_KEY);
  if (raw === null || raw === undefined) throw new Error('There is no saved library to import.');
  const backup = createBackupRecord(raw, { reason, id });
  const library = normalizeLibrary(JSON.parse(raw));
  const result = await writeLibrary(db, library, { backup });
  return { backupId: backup.id, revision: result.revision, counts: result.counts, entries: result.entries };
}

/**
 * Write the stored library back to the v2 localStorage key as compact JSON,
 * the same shape `saveLibrary` writes. Verifies the read-back value.
 */
export async function exportToStorage(db, storage = globalThis.localStorage) {
  if (!storage?.setItem) throw new Error('Browser storage is unavailable.');
  const current = await loadFromStore(db);
  if (!current) throw new Error('The workspace store is empty.');
  const raw = JSON.stringify(current.library);
  try { storage.setItem(LIBRARY_KEY, raw); }
  catch { throw new Error('Storage is full or unavailable. The library was not exported.'); }
  if (storage.getItem(LIBRARY_KEY) !== raw) {
    throw new Error('The exported library could not be verified.');
  }
  return { raw, entries: current.library.entries.length, bytes: raw.length, revision: current.revision };
}

/**
 * Roll back to a stored pre-migration backup: verify its checksum and schema,
 * then write its exact v2 text back to localStorage. The IndexedDB copy stays
 * untouched so it can be inspected or deleted separately.
 */
export async function rollbackToStorage(db, storage = globalThis.localStorage, { backupId } = {}) {
  if (!storage?.setItem) throw new Error('Browser storage is unavailable.');
  const transaction = db.transaction([STORE_BACKUPS], 'readonly');
  const done = transactionDone(transaction);
  const backups = transaction.objectStore(STORE_BACKUPS);
  let record;
  if (backupId) {
    record = await requestPromise(backups.get(backupId));
  } else {
    const all = await requestPromise(backups.getAll());
    all.sort((left, right) =>
      String(right.createdAt || '').localeCompare(String(left.createdAt || '')) ||
      String(right.id || '').localeCompare(String(left.id || '')));
    record = all[0];
  }
  await done;
  if (!record) throw new Error('No pre-migration backup is stored.');
  const library = verifyBackupRecord(record);
  try { storage.setItem(LIBRARY_KEY, record.source); }
  catch { throw new Error('Storage is full or unavailable. The backup could not be restored.'); }
  if (storage.getItem(LIBRARY_KEY) !== record.source) {
    throw new Error('The rollback could not be verified. Export a backup before leaving.');
  }
  return {
    backupId: record.id,
    createdAt: record.createdAt || '',
    bytes: record.source.length,
    entries: library.entries.length
  };
}
