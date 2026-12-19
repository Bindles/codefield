import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CONFLICT_COPY_KEY,
  applyBackup,
  backupEntries,
  backupKeyAllowed,
  buildBackup,
  parseBackup,
  previewBackup,
  restoreBackup
} from '../app/backup.js';
import {
  createFile,
  emptyLibrary,
  normalizeLibrary,
  saveVersion
} from '../app/workspace-library.js';
import {
  MIGRATION_KEY,
  copySafeDetails,
  exportRecoveryBackup,
  formatBytes,
  isQuotaError,
  quotaCleanupCandidates,
  quotaRecoveryPlan,
  redactCopyDetails,
  retryWithQuotaRecovery,
  storageUsage
} from '../app/storage-recovery.js';

function memoryStorage(initial = {}, {limit = Infinity, throwOnRead = false} = {}) {
  const data = new Map(Object.entries(initial));
  const size = () => [...data.entries()].reduce((sum, [key, value]) => sum + key.length + value.length, 0);
  return {
    get length() { if (throwOnRead) throw new Error('blocked'); return data.size; },
    key(index) { return [...data.keys()][index] ?? null; },
    getItem(key) { if (throwOnRead) throw new Error('blocked'); return data.has(key) ? data.get(key) : null; },
    setItem(key, value) {
      const next = String(value);
      const previous = data.get(key);
      const nextSize = size() - (previous === undefined ? 0 : key.length + previous.length) + key.length + next.length;
      if (nextSize > limit) throw Object.assign(new Error('QuotaExceededError'), {name: 'QuotaExceededError', code: 22});
      data.set(key, next);
    },
    removeItem(key) { data.delete(key); },
    data
  };
}

function sampleLibrary() {
  const library = emptyLibrary();
  const file = createFile(library, {name: 'main.py', language: 'python', code: 'print(1)\n'});
  saveVersion(library, file.id, 'First');
  saveVersion(library, file.id, 'Second');
  library.pins.push(file.id);
  library.recent.push(file.id);
  return {library: normalizeLibrary(library), fileId: file.id};
}

function sampleData() {
  const {library, fileId} = sampleLibrary();
  return {
    library,
    fileId,
    entries: {
      'codefield.workspace.library.v2': JSON.stringify(library),
      'codefield.learner.v1': JSON.stringify({version: 1, progress: {lessons: {welcome: {completedAt: '2026-12-18T00:00:00.000Z'}}}}),
      'codefield.practice.v1': JSON.stringify({attempts: {'two-sum': {passed: true}}}),
      'codefield.ai.settings.v1': JSON.stringify({provider: 'local', apiKey: 'secret-key', model: 'small'}),
      'codefield.account.session': 'keep-session'
    }
  };
}

test('backup includes files, versions, pins, learner state and settings without secrets', () => {
  const {entries, fileId} = sampleData();
  const storage = memoryStorage({
    ...entries,
    [MIGRATION_KEY]: JSON.stringify({version: 1, id: 'm', status: 'pending', sourceChecksum: 'x'}),
    'codefield.workspace.migration.other': 'pending'
  });
  const backup = buildBackup(storage, {now: new Date('2026-12-18T10:00:00.000Z')});
  assert.ok(backup.entries['codefield.workspace.library.v2']);
  const library = JSON.parse(backup.entries['codefield.workspace.library.v2']);
  assert.equal(library.entries.find(entry => entry.id === fileId).versions.length, 2, 'versions are included');
  assert.deepEqual(library.pins, [fileId], 'pins are included');
  assert.ok(backup.entries['codefield.learner.v1'], 'learner ledger is included');
  assert.ok(backup.entries['codefield.practice.v1'], 'legacy progress is included');
  assert.equal(backup.entries['codefield.ai.settings.v1'].includes('secret-key'), false, 'API key is stripped');
  assert.equal(backup.entries['codefield.account.session'], undefined, 'session is excluded');
  assert.equal(backup.entries[MIGRATION_KEY], undefined, 'migration journal is transient');
  assert.equal(backup.entries['codefield.workspace.migration.other'], undefined);
  assert.equal(backupKeyAllowed(MIGRATION_KEY), false);
});

test('preview classifies new, same, conflict, and local-only entries without writing', () => {
  const storage = memoryStorage({
    'codefield.learn.v1': '{"same":true}',
    'codefield.learner.v1': 'local-ledger',
    'codefield.extra.v1': 'local-only'
  });
  const before = new Map(storage.data);
  const source = JSON.stringify({
    format: 'codefield-backup',
    version: 2,
    entries: {
      'codefield.learn.v1': '{"same":true}',
      'codefield.learner.v1': 'backup-ledger',
      'codefield.workspace.library.v2': '{"version":2,"entries":[]}',
      'codefield.account.session': 'never-restored'
    },
    checksum: 'crc32-placeholder'
  });
  // Build a valid backup through the public API instead of a placeholder checksum.
  const good = buildBackup(memoryStorage({
    'codefield.learn.v1': '{"same":true}',
    'codefield.learner.v1': 'backup-ledger',
    'codefield.workspace.library.v2': '{"version":2,"entries":[]}'
  }));
  const preview = previewBackup(storage, JSON.stringify(good));
  assert.equal(preview.conflicts.length, 1);
  assert.equal(preview.conflicts[0].key, 'codefield.learner.v1');
  assert.deepEqual(preview.summary, {new: 1, same: 1, conflict: 1, localOnly: 1});
  assert.deepEqual(preview.items.map(item => item.status).sort(), ['conflict', 'local-only', 'new', 'same']);
  assert.deepEqual(new Map(storage.data), before);
  assert.throws(() => previewBackup(storage, source));
});

test('restore asks for conflict choices and writes nothing until they are given', () => {
  const storage = memoryStorage({
    'codefield.learner.v1': 'local-ledger',
    'codefield.learn.v1': 'old-learn'
  });
  const backup = buildBackup(memoryStorage({
    'codefield.learner.v1': 'backup-ledger',
    'codefield.learn.v1': 'backup-learn',
    'codefield.new.v1': 'new-value'
  }));
  const before = new Map(storage.data);
  const blocked = restoreBackup(storage, JSON.stringify(backup), {mode: 'merge'});
  assert.equal(blocked.ok, false);
  assert.equal(blocked.needsChoice, true);
  assert.deepEqual(blocked.unresolved.sort(), ['codefield.learn.v1', 'codefield.learner.v1']);
  assert.deepEqual(new Map(storage.data), before);

  const applied = restoreBackup(storage, JSON.stringify(backup), {
    choices: {
      'codefield.learner.v1': 'both',
      'codefield.learn.v1': 'backup'
    },
    now: new Date('2026-12-18T11:00:00.000Z')
  });
  assert.equal(applied.ok, true);
  assert.equal(applied.keptBoth, 1);
  assert.equal(storage.getItem('codefield.learner.v1'), 'backup-ledger', 'backup value is used');
  assert.equal(storage.getItem('codefield.learn.v1'), 'backup-learn');
  assert.equal(storage.getItem('codefield.new.v1'), 'new-value');
  const copies = JSON.parse(storage.getItem(CONFLICT_COPY_KEY));
  assert.equal(copies.length, 1);
  assert.equal(copies[0].key, 'codefield.learner.v1');
  assert.equal(copies[0].value, 'local-ledger', 'local value is kept in conflict copies');
  assert.equal(copies[0].savedAt, '2026-12-18T11:00:00.000Z');
});

test('restore local choice keeps current data and merge/replace handle local-only keys', () => {
  const backup = buildBackup(memoryStorage({
    'codefield.learn.v1': 'backup-learn',
    'codefield.learner.v1': 'backup-ledger'
  }));
  const mergeStorage = memoryStorage({
    'codefield.learn.v1': 'local-learn',
    'codefield.learner.v1': 'local-ledger',
    'codefield.extra.v1': 'local-only',
    'codefield.account.session': 'keep-session'
  });
  const merged = restoreBackup(mergeStorage, JSON.stringify(backup), {
    mode: 'merge',
    defaultConflict: 'local'
  });
  assert.equal(merged.ok, true);
  assert.equal(mergeStorage.getItem('codefield.learn.v1'), 'local-learn');
  assert.equal(mergeStorage.getItem('codefield.learner.v1'), 'local-ledger');
  assert.equal(mergeStorage.getItem('codefield.extra.v1'), 'local-only', 'merge keeps local-only work');
  assert.equal(mergeStorage.getItem('codefield.account.session'), 'keep-session');
  assert.equal(merged.keptLocal, 3);

  const replaceStorage = memoryStorage({
    'codefield.learn.v1': 'local-learn',
    'codefield.extra.v1': 'local-only',
    'codefield.account.session': 'keep-session'
  });
  const replaced = restoreBackup(replaceStorage, JSON.stringify(backup), {
    mode: 'replace',
    defaultConflict: 'backup'
  });
  assert.equal(replaced.ok, true);
  assert.equal(replaceStorage.getItem('codefield.learn.v1'), 'backup-learn');
  assert.equal(replaceStorage.getItem('codefield.extra.v1'), null, 'replace removes local-only work');
  assert.equal(replaceStorage.getItem('codefield.account.session'), 'keep-session', 'credentials are never removed');
  assert.equal(replaceStorage.getItem('codefield.learner.v1'), 'backup-ledger');
});

test('a bad or tampered backup is rejected before existing data changes', () => {
  const storage = memoryStorage({'codefield.learn.v1': 'safe'});
  const backup = buildBackup(memoryStorage({'codefield.learn.v1': 'new'}));
  backup.entries['codefield.learn.v1'] = 'tampered';
  const before = new Map(storage.data);
  assert.throws(() => restoreBackup(storage, JSON.stringify(backup)), /checksum does not match/);
  assert.deepEqual(new Map(storage.data), before);
  assert.throws(() => restoreBackup(storage, '{bad json'), /not valid JSON/);
  assert.deepEqual(new Map(storage.data), before);
});

test('a quota failure during restore rolls back to the previous entries', () => {
  const storage = memoryStorage({
    'codefield.learn.v1': 'old',
    'codefield.account.session': 'keep'
  }, {limit: 140});
  const backup = buildBackup(memoryStorage({
    'codefield.learn.v1': 'new',
    'codefield.workspace.library.v2': 'x'.repeat(200)
  }));
  const before = new Map(storage.data);
  assert.throws(() => restoreBackup(storage, JSON.stringify(backup), {mode: 'merge', defaultConflict: 'backup'}), /previous work was kept/);
  assert.deepEqual(new Map(storage.data), before);
});

test('export to a fresh profile and restore returns all saved work', () => {
  const source = sampleData();
  const from = memoryStorage(source.entries);
  const backup = exportRecoveryBackup(from, {now: new Date('2026-12-18T12:00:00.000Z')});
  const parsed = parseBackup(JSON.stringify(backup));
  assert.ok(parsed.entries['codefield.workspace.library.v2']);
  const fresh = memoryStorage();
  const restored = restoreBackup(fresh, JSON.stringify(backup));
  assert.equal(restored.ok, true);
  assert.deepEqual(backupEntries(fresh), backup.entries);
  assert.equal(JSON.parse(fresh.getItem('codefield.workspace.library.v2')).entries.find(entry => entry.id === source.fileId).versions.length, 2);
  assert.equal(fresh.getItem('codefield.account.session'), null);
  const settings = JSON.parse(fresh.getItem('codefield.ai.settings.v1'));
  assert.equal(settings.apiKey, undefined);
  assert.equal(settings.provider, 'local');
});

test('storage usage reports size, warning, and top keys safely', () => {
  const storage = memoryStorage({
    'codefield.a': 'x'.repeat(80),
    'codefield.b': 'y'.repeat(20)
  });
  const usage = storageUsage(storage, {quotaBytes: 100});
  assert.equal(usage.entries, 2);
  assert.ok(usage.usedBytes > 100);
  assert.equal(usage.quotaBytes, 100);
  assert.equal(usage.warning, true);
  assert.equal(usage.percent, 100);
  assert.equal(usage.topKeys[0].key, 'codefield.a');
  assert.equal(formatBytes(2048), '2.0 KB');
  const blocked = storageUsage(memoryStorage({}, {throwOnRead: true}));
  assert.equal(blocked.entries, 0);
  assert.equal(blocked.usedBytes, 0);
});

test('quota error plan shows usage, cleanup, export, retry, and redacted details', () => {
  const storage = memoryStorage({
    [CONFLICT_COPY_KEY]: JSON.stringify([{key: 'codefield.learn.v1', value: 'kept copy', savedAt: '2026-12-18T00:00:00.000Z'}]),
    'codefield.learner.v1': JSON.stringify({version: 1})
  });
  const error = new Error('QuotaExceededError: failed to save C:\\Users\\alice\\Documents\\private.txt token=abcd1234');
  error.name = 'QuotaExceededError';
  assert.equal(isQuotaError(error), true);
  assert.equal(isQuotaError(new Error('other')), false);
  const plan = quotaRecoveryPlan(storage, error, {quotaBytes: 300, now: new Date('2026-12-18T15:00:00.000Z')});
  assert.equal(plan.kind, 'quota');
  assert.equal(plan.warning, true);
  assert.match(plan.cause, /storage is full/i);
  assert.deepEqual(plan.actions.map(action => action.id), ['cleanup', 'export', 'retry']);
  assert.equal(plan.actions[0].enabled, true);
  assert.equal(plan.cleanup[0].key, CONFLICT_COPY_KEY);
  assert.match(plan.details, /Storage:/);
  assert.equal(plan.details.includes('alice'), false);
  assert.equal(plan.details.includes('abcd1234'), false);
  assert.equal(plan.details.includes('kept copy'), false, 'stored values are never copied');
});

test('quota recovery removes only safe items, retries, and clears the warning', async () => {
  const storage = memoryStorage({
    [CONFLICT_COPY_KEY]: 'x'.repeat(120),
    'codefield.learn.v1': 'learn'
  }, {limit: 900});
  const pendingJournal = {version: 1, id: 'pending-1', status: 'pending'};
  storage.setItem(MIGRATION_KEY, JSON.stringify(pendingJournal));
  const fail = Object.assign(new Error('QuotaExceededError'), {name: 'QuotaExceededError', code: 22});
  let attempts = 0;
  const action = () => {
    attempts += 1;
    if (attempts === 1) throw fail;
    storage.setItem('codefield.learner.v1', 'ledger-saved');
    return 'saved';
  };
  let firstError = null;
  try { action(); } catch (error) { firstError = error; }
  assert.equal(isQuotaError(firstError), true);
  const plan = quotaRecoveryPlan(storage, firstError, {quotaBytes: 500});
  assert.equal(plan.actions[0].enabled, true);
  const result = await retryWithQuotaRecovery({
    storage,
    action,
    cleanup: [CONFLICT_COPY_KEY, MIGRATION_KEY],
    quotaBytes: 500,
    now: new Date('2026-12-18T16:00:00.000Z')
  });
  assert.equal(result.ok, true);
  assert.equal(result.warning, false, 'a successful retry clears the warning');
  assert.deepEqual(result.removed, [CONFLICT_COPY_KEY], 'pending migration data is never removed');
  assert.equal(storage.getItem(CONFLICT_COPY_KEY), null);
  assert.ok(storage.getItem(MIGRATION_KEY), 'pending migration journal is kept');
  assert.equal(storage.getItem('codefield.learner.v1'), 'ledger-saved');
  assert.equal(result.result, 'saved');
});

test('copy details removes tokens, emails, and private paths', () => {
  const raw = 'Failed at C:\\Users\\alice\\secret\\main.py and /home/bob/work/app.py file:///Users/carol/private.txt sk-abcdef123456 Bearer abc.def.ghi api_key=supersecret mail alice@example.com';
  const clean = redactCopyDetails(raw);
  for (const secret of ['alice', 'bob', 'carol', 'sk-abcdef123456', 'Bearer abc.def.ghi', 'supersecret', 'alice@example.com', 'private.txt']) {
    assert.equal(clean.includes(secret), false, `redacts ${secret}`);
  }
  assert.match(clean, /\[private path\]/);
  const details = copySafeDetails({
    error: Object.assign(new Error(raw), {name: 'QuotaExceededError'}),
    usage: storageUsage(memoryStorage({'codefield.a': 'x'})),
    context: {surface: 'practice', language: 'python', operation: 'save', email: 'not-output@example.com'},
    now: new Date('2026-12-18T17:00:00.000Z')
  });
  assert.match(details, /QuotaExceededError/);
  assert.match(details, /surface: practice/);
  assert.equal(details.includes('not-output@example.com'), false, 'context is limited to safe fields');
  assert.equal(details.includes('alice'), false);
  assert.equal(details.includes('secret'), false);
});

test('existing applyBackup behavior still matches the original rollback contract', () => {
  const storage = memoryStorage({'codefield.learn.v1': 'old', 'codefield.old.v1': 'remove'});
  const result = applyBackup(storage, {'codefield.learn.v1': 'new'});
  assert.deepEqual(result, {restored: 1, removed: 1});
  assert.equal(storage.getItem('codefield.learn.v1'), 'new');
  assert.equal(storage.getItem('codefield.old.v1'), null);
});
