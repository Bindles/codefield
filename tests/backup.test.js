import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BACKUP_EXCLUDED,
  BACKUP_FORMAT,
  BACKUP_MAX_ENTRY_BYTES,
  BACKUP_VERSION,
  applyBackup,
  backupKeyAllowed,
  buildBackup,
  checksumEntries,
  parseBackup
} from '../app/backup.js';

function memoryStorage(initial = {}, {limit = Infinity} = {}) {
  const data = new Map(Object.entries(initial));
  const size = () => [...data.entries()].reduce((sum, [key, value]) => sum + key.length + value.length, 0);
  return {
    get length() { return data.size; },
    key: index => [...data.keys()][index] ?? null,
    getItem: key => data.has(key) ? data.get(key) : null,
    setItem(key, value) {
      const next = String(value);
      const previous = data.get(key);
      const nextSize = size() - (previous === undefined ? 0 : key.length + previous.length) + key.length + next.length;
      if (nextSize > limit) throw new Error('QuotaExceededError');
      data.set(key, next);
    },
    removeItem: key => data.delete(key),
    data
  };
}

test('backup v2 includes work, checksum and excluded data list', () => {
  const storage = memoryStorage({
    'codefield.workspace.library.v2': '{"version":2,"entries":[]}',
    'codefield.learn.v1': '{"done":true}',
    'iron.mastery.1': '{"level":2}',
    'codefield.account.session': 'secret',
    'codefield.ai.apiKey': 'secret',
    'codefield.ai.connection': 'secret',
    'codefield.display.remote': 'secret',
    'other.key': 'ignore'
  });
  const backup = buildBackup(storage, {now: new Date('2026-12-16T12:00:00.000Z')});
  assert.equal(backup.format, BACKUP_FORMAT);
  assert.equal(backup.version, BACKUP_VERSION);
  assert.equal(backup.exportedAt, '2026-12-16T12:00:00.000Z');
  assert.deepEqual(Object.keys(backup.entries).sort(), ['codefield.learn.v1', 'codefield.workspace.library.v2', 'iron.mastery.1']);
  assert.equal(backup.checksum, checksumEntries(backup.entries));
  assert.match(backup.checksum, /^crc32-[0-9a-f]{8}$/);
  assert.equal(backup.counts.entries, 3);
  assert.ok(backup.counts.bytes > 0);
  assert.deepEqual(backup.excluded, [...BACKUP_EXCLUDED]);
  assert.equal(backupKeyAllowed('codefield.account.session'), false);
  assert.equal(backupKeyAllowed('codefield.ai.apiKey'), false);
  assert.equal(backupKeyAllowed('codefield.recovery.conflicts.v1'), false, 'conflict-copy helper state is excluded from backups');
  assert.equal(backupKeyAllowed('codefield.workspace.library.v2'), true);
});

test('backup v2 round-trips through parseBackup', () => {
  const storage = memoryStorage({
    'codefield.workspace.library.v2': '{"version":2,"entries":[]}',
    'codefield.practice.v1': '{"attempts":{}}'
  });
  const backup = buildBackup(storage);
  const parsed = parseBackup(JSON.stringify(backup));
  assert.equal(parsed.version, 2);
  assert.equal(parsed.legacy, false);
  assert.deepEqual(parsed.entries, backup.entries);
  assert.deepEqual(parsed.keys.sort(), Object.keys(backup.entries).sort());
  assert.deepEqual(parsed.excluded, [...BACKUP_EXCLUDED]);
});

test('a tampered backup fails its checksum before import', () => {
  const storage = memoryStorage({'codefield.workspace.library.v2': '{"version":2,"entries":[]}'});
  const backup = buildBackup(storage);
  backup.entries['codefield.workspace.library.v2'] = '{"version":2,"entries":[{"id":"x"}]}';
  assert.throws(() => parseBackup(JSON.stringify(backup)), /checksum does not match/);
});

test('a newer backup format is rejected with a clear message', () => {
  const future = JSON.stringify({format: BACKUP_FORMAT, version: BACKUP_VERSION + 1, entries: {'codefield.learn.v1': '{}'}});
  assert.throws(() => parseBackup(future), /format 3|Update Codefield/);
});

test('a version 1 backup still imports without a checksum', () => {
  const legacy = JSON.stringify({
    format: BACKUP_FORMAT,
    version: 1,
    exportedAt: '2026-12-01T00:00:00.000Z',
    entries: {'codefield.learn.v1': '{"done":true}', 'codefield.account.session': 'ignored'}
  });
  const parsed = parseBackup(legacy);
  assert.equal(parsed.legacy, true);
  assert.deepEqual(parsed.entries, {'codefield.learn.v1': '{"done":true}'});
});

test('parseBackup rejects malformed or empty backups', () => {
  assert.throws(() => parseBackup('{'), /not valid JSON/);
  assert.throws(() => parseBackup('{"format":"other","entries":{}}'), /not a Codefield backup/);
  assert.throws(() => parseBackup(JSON.stringify({format: BACKUP_FORMAT, version: 2, entries: {'codefield.learn.v1': 5}, checksum: 'x'})), /unreadable entry/);
  assert.throws(() => parseBackup(JSON.stringify({format: BACKUP_FORMAT, version: 2, entries: {'codefield.account.session': 'x'}, checksum: 'x'})), /no Codefield work/);
});

test('applyBackup replaces allowed keys, keeps credentials and reports counts', () => {
  const storage = memoryStorage({
    'codefield.learn.v1': 'old',
    'codefield.old.v1': 'remove-me',
    'codefield.account.session': 'keep-session',
    'codefield.ai.apiKey': 'keep-key'
  });
  const result = applyBackup(storage, {
    'codefield.learn.v1': 'new',
    'codefield.workspace.library.v2': '{"version":2,"entries":[]}'
  });
  assert.deepEqual(result, {restored: 2, removed: 1});
  assert.equal(storage.getItem('codefield.learn.v1'), 'new');
  assert.equal(storage.getItem('codefield.workspace.library.v2'), '{"version":2,"entries":[]}');
  assert.equal(storage.getItem('codefield.old.v1'), null);
  assert.equal(storage.getItem('codefield.account.session'), 'keep-session');
  assert.equal(storage.getItem('codefield.ai.apiKey'), 'keep-key');
});

test('applyBackup rolls back when storage quota fails partway through', () => {
  const storage = memoryStorage({
    'codefield.learn.v1': 'old',
    'codefield.old.v1': 'remove-me',
    'codefield.account.session': 'keep-session'
  }, {limit: 120});
  const before = new Map(storage.data);
  assert.throws(() => applyBackup(storage, {
    'codefield.learn.v1': 'new',
    'codefield.workspace.library.v2': 'x'.repeat(200)
  }), /previous work was kept/);
  assert.deepEqual(new Map(storage.data), before);
});

test('applyBackup rolls back when a removed key must be restored beside a larger new key', () => {
  const storage = memoryStorage({
    'codefield.b': 'b'.repeat(100),
    'codefield.a': 'old'
  }, {limit: 150});
  const before = new Map(storage.data);
  assert.throws(() => applyBackup(storage, {
    'codefield.a': 'a'.repeat(120),
    'codefield.c': 'c'.repeat(30)
  }), /previous work was kept/);
  assert.deepEqual(new Map(storage.data), before);
});

test('backup export rejects an entry that import would reject as too large', () => {
  const storage = memoryStorage({'codefield.workspace.library.v2': 'x'.repeat(BACKUP_MAX_ENTRY_BYTES + 1)});
  assert.throws(() => buildBackup(storage), /too large/);
});

test('backup export removes a legacy AI key from settings', () => {
  const storage = memoryStorage({
    'codefield.ai.settings.v1': JSON.stringify({provider: 'openai', apiKey: 'secret', model: 'small'})
  });
  const backup = buildBackup(storage);
  const settings = JSON.parse(backup.entries['codefield.ai.settings.v1']);
  assert.equal(settings.apiKey, undefined);
  assert.equal(settings.provider, 'openai');
  assert.equal(settings.model, 'small');
  assert.equal(JSON.stringify(backup).includes('secret'), false);
});

test('parseBackup rejects a boolean version', () => {
  assert.throws(() => parseBackup(JSON.stringify({
    format: BACKUP_FORMAT,
    version: true,
    entries: {'codefield.learn.v1': '{}'}
  })), /valid version/);
});
