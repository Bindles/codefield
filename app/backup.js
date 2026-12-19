// Portable backup format for the learner's browser-local work.
//
// Version 2 adds a checksum over the sorted entries and an explicit list of
// excluded data. Version 1 backups still import. Import is all-or-nothing:
// a quota or storage failure restores the previous Codefield keys.
export const BACKUP_FORMAT = 'codefield-backup';
export const BACKUP_VERSION = 2;
export const BACKUP_MAX_ENTRY_BYTES = 2_000_000;
export const BACKUP_EXCLUDED = Object.freeze([
  'Sign-in sessions, account tokens and AI provider keys',
  'Book Studio books and source files stored in IndexedDB',
  'Display pairing session state',
  'Temporary migration journals and conflict-copy helper state'
]);
export const CONFLICT_COPY_KEY = 'codefield.recovery.conflicts.v1';
const CONFLICT_CHOICES = Object.freeze(['backup', 'local', 'both']);
const SENSITIVE_KEY = /(?:^|[._-])(?:session|token|secret|api[._-]?key|connection|password|credential|auth|display[._-]?remote)(?:[._-]|$)/i;
const TRANSIENT_KEY = /^codefield\.workspace\.migration\./;
const hasOwn = (object, key) => Object.prototype.hasOwnProperty.call(object, key);

export function backupKeyAllowed(key) {
  return Boolean(key) && (key.startsWith('codefield.') || key === 'iron.mastery.1') &&
    key !== CONFLICT_COPY_KEY &&
    !SENSITIVE_KEY.test(key) && !TRANSIENT_KEY.test(key);
}

function sanitizeBackupValue(key, value) {
  if (key !== 'codefield.ai.settings.v1') return value;
  try {
    const parsed = JSON.parse(value);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed) || !hasOwn(parsed, 'apiKey')) return value;
    const copy = {...parsed};
    delete copy.apiKey;
    return JSON.stringify(copy);
  } catch {
    // Do not export an unreadable settings value that might still hold a key.
    return null;
  }
}

export function backupEntries(storage) {
  const entries = {};
  if (!storage) return entries;
  for (let index = 0; index < storage.length; index += 1) {
    const key = storage.key(index);
    if (!backupKeyAllowed(key)) continue;
    const value = storage.getItem(key) ?? '';
    const clean = sanitizeBackupValue(key, value);
    if (clean !== null) entries[key] = clean;
  }
  return entries;
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(text) {
  const bytes = new TextEncoder().encode(text);
  let crc = 0xffffffff;
  for (const byte of bytes) crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return ((crc ^ 0xffffffff) >>> 0).toString(16).padStart(8, '0');
}

function canonicalEntries(entries) {
  return JSON.stringify(Object.keys(entries).sort().map(key => [key, entries[key]]));
}

export function checksumEntries(entries) {
  return 'crc32-' + crc32(canonicalEntries(entries));
}

export function buildBackup(storage, {now = new Date()} = {}) {
  const entries = backupEntries(storage);
  const keys = Object.keys(entries);
  for (const key of keys) {
    if (entries[key].length > BACKUP_MAX_ENTRY_BYTES) throw new Error(`The backup entry "${key}" is too large. Remove some saved work or export smaller items first.`);
  }
  const bytes = keys.reduce((total, key) => total + key.length + entries[key].length, 0);
  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    app: 'Codefield',
    exportedAt: now.toISOString(),
    checksum: checksumEntries(entries),
    counts: {entries: keys.length, bytes},
    excluded: [...BACKUP_EXCLUDED],
    entries
  };
}

export function parseBackup(text) {
  let data;
  try { data = JSON.parse(String(text)); }
  catch { throw new Error('This backup is not valid JSON.'); }
  if (!data || typeof data !== 'object' || Array.isArray(data) || data.format !== BACKUP_FORMAT) {
    throw new Error('This is not a Codefield backup.');
  }
  const version = data.version;
  if (!Number.isInteger(version) || version < 1) throw new Error('This backup has no valid version.');
  if (version > BACKUP_VERSION) throw new Error(`This backup uses format ${version}. Update Codefield, then import it again.`);
  if (!data.entries || typeof data.entries !== 'object' || Array.isArray(data.entries)) {
    throw new Error('The backup has no saved work.');
  }
  const entries = {};
  for (const key of Object.keys(data.entries)) {
    if (!backupKeyAllowed(key)) continue;
    const value = data.entries[key];
    if (typeof value !== 'string') throw new Error('The backup contains an unreadable entry.');
    if (value.length > BACKUP_MAX_ENTRY_BYTES) throw new Error('The backup contains an entry that is too large.');
    entries[key] = value;
  }
  const keys = Object.keys(entries);
  if (!keys.length) throw new Error('The backup has no Codefield work.');
  if (version >= 2) {
    if (typeof data.checksum !== 'string' || !data.checksum) throw new Error('The backup is missing its checksum.');
    if (checksumEntries(entries) !== data.checksum) {
      throw new Error('The backup checksum does not match. The file may be damaged or edited.');
    }
  }
  return {
    version,
    exportedAt: typeof data.exportedAt === 'string' ? data.exportedAt : '',
    entries,
    keys,
    counts: data.counts && typeof data.counts === 'object' && !Array.isArray(data.counts) ? data.counts : null,
    excluded: Array.isArray(data.excluded) ? data.excluded.filter(item => typeof item === 'string') : [],
    legacy: version < 2
  };
}

function parsedBackupSource(source) {
  if (typeof source === 'string') return parseBackup(source);
  if (source && typeof source === 'object' && source.entries && typeof source.entries === 'object' && !Array.isArray(source.entries)) {
    if (source.format === undefined) return source;
    return parseBackup(JSON.stringify(source));
  }
  return parseBackup(String(source ?? ''));
}

function previewParsed(storage, parsed) {
  const current = backupEntries(storage);
  const keys = [...new Set([...Object.keys(parsed.entries), ...Object.keys(current)])].sort();
  const summary = {new: 0, same: 0, conflict: 0, localOnly: 0};
  const items = keys.map(key => {
    const inBackup = hasOwn(parsed.entries, key);
    const inLocal = hasOwn(current, key);
    const status = !inLocal ? 'new' : !inBackup ? 'local-only' :
      parsed.entries[key] === current[key] ? 'same' : 'conflict';
    if (status === 'local-only') summary.localOnly += 1;
    else summary[status] += 1;
    return {
      key,
      status,
      backupBytes: inBackup ? parsed.entries[key].length : 0,
      localBytes: inLocal ? current[key].length : 0
    };
  });
  return {
    version: parsed.version,
    exportedAt: parsed.exportedAt || '',
    legacy: Boolean(parsed.legacy),
    items,
    conflicts: items.filter(item => item.status === 'conflict'),
    summary,
    canMerge: true
  };
}

/**
 * Show what a restore would change before anything is written. Entries that
 * exist on both sides with different text are conflicts and need a choice.
 */
export function previewBackup(storage, source) {
  return previewParsed(storage, parsedBackupSource(source));
}

/**
 * Restore a backup with explicit conflict handling.
 *
 * `mode: 'merge'` keeps local entries that are not in the backup. `mode:
 * 'replace'` removes them. For each conflict, `choices[key]` or
 * `defaultConflict` must be `'backup'`, `'local'`, or `'both'`. `'both'` uses
 * the backup value and keeps the local value in the conflict-copy record.
 * If a conflict has no choice, nothing is written and the result has
 * `needsChoice: true` plus the preview.
 */
export function restoreBackup(storage, source, {
  mode = 'merge',
  choices = {},
  defaultConflict = '',
  now = new Date()
} = {}) {
  if (mode !== 'merge' && mode !== 'replace') throw new Error('Restore mode must be merge or replace.');
  const parsed = parsedBackupSource(source);
  const preview = previewParsed(storage, parsed);
  const unresolved = preview.conflicts.filter(item => {
    const choice = hasOwn(choices, item.key) ? choices[item.key] : defaultConflict;
    return !CONFLICT_CHOICES.includes(choice);
  });
  if (unresolved.length) {
    return {
      ok: false,
      needsChoice: true,
      preview,
      unresolved: unresolved.map(item => item.key),
      message: 'Choose what to do with each conflicting entry before restoring.'
    };
  }

  const current = backupEntries(storage);
  const target = mode === 'replace' ? {} : {...current};
  const both = [];
  for (const item of preview.items) {
    if (item.status === 'new' || item.status === 'same') {
      target[item.key] = parsed.entries[item.key];
      continue;
    }
    if (item.status === 'local-only') continue;
    const choice = hasOwn(choices, item.key) ? choices[item.key] : defaultConflict;
    if (choice === 'backup') {
      target[item.key] = parsed.entries[item.key];
    } else if (choice === 'local') {
      target[item.key] = current[item.key];
    } else {
      target[item.key] = parsed.entries[item.key];
      both.push({key: item.key, localValue: current[item.key]});
    }
  }

  if (both.length) {
    let existing = [];
    try {
      const raw = storage?.getItem?.(CONFLICT_COPY_KEY);
      const parsedExisting = raw ? JSON.parse(raw) : [];
      if (Array.isArray(parsedExisting)) existing = parsedExisting.filter(item => item && typeof item.key === 'string' && typeof item.value === 'string');
    } catch {}
    const savedAt = now.toISOString();
    const nextConflicts = [
      ...existing,
      ...both.map(item => ({
        key: item.key,
        value: item.localValue,
        savedAt,
        backupExportedAt: parsed.exportedAt || '',
        backupVersion: parsed.version
      }))
    ].slice(-50);
    target[CONFLICT_COPY_KEY] = JSON.stringify(nextConflicts);
  }

  const conflictLocal = preview.conflicts.filter(item =>
    (hasOwn(choices, item.key) ? choices[item.key] : defaultConflict) === 'local').length;
  const result = applyBackup(storage, target);
  return {
    ok: true,
    mode,
    restored: result.restored,
    removed: result.removed,
    keptLocal: (mode === 'merge' ? preview.summary.localOnly : 0) + conflictLocal,
    keptBoth: both.length,
    conflictCopyKey: both.length ? CONFLICT_COPY_KEY : '',
    preview
  };
}

export function applyBackup(storage, entries) {
  const keys = Object.keys(entries);
  const previous = new Map();
  for (let index = 0; index < storage.length; index += 1) {
    const key = storage.key(index);
    if (backupKeyAllowed(key)) previous.set(key, storage.getItem(key));
  }
  try {
    for (let index = storage.length - 1; index >= 0; index -= 1) {
      const key = storage.key(index);
      if (backupKeyAllowed(key) && !hasOwn(entries, key)) storage.removeItem(key);
    }
    for (const key of keys) storage.setItem(key, entries[key]);
    return {restored: keys.length, removed: [...previous.keys()].filter(key => !hasOwn(entries, key)).length};
  } catch {
    let kept = true;
    try {
      // Remove every allowed key first. Restoring an old key while a larger new
      // key is still present can fail on quota and lose the old work.
      for (let index = storage.length - 1; index >= 0; index -= 1) {
        const key = storage.key(index);
        if (backupKeyAllowed(key)) storage.removeItem(key);
      }
      for (const [key, value] of previous) storage.setItem(key, value);
      for (const [key, value] of previous) {
        if (storage.getItem(key) !== value) { kept = false; break; }
      }
      if (kept) {
        for (let index = storage.length - 1; index >= 0; index -= 1) {
          const key = storage.key(index);
          if (backupKeyAllowed(key) && !previous.has(key)) { kept = false; break; }
        }
      }
    } catch { kept = false; }
    throw new Error(kept
      ? 'Could not write the backup. Browser storage may be full. Your previous work was kept.'
      : 'Could not write the backup. Browser storage may be full. Some previous work could not be restored.');
  }
}
