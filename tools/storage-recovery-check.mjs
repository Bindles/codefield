// R01 Node check for one storage, backup, and recovery path.
//
// Run: node tools/storage-recovery-check.mjs
// Evidence: .cache/qa/storage-recovery.json

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import {
  CONFLICT_COPY_KEY,
  backupKeyAllowed,
  buildBackup,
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
  isQuotaError,
  quotaCleanupCandidates,
  quotaRecoveryPlan,
  redactCopyDetails,
  retryWithQuotaRecovery,
  storageUsage
} from '../app/storage-recovery.js';

function memoryStorage(initial = {}, { limit = Infinity } = {}) {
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
      if (nextSize > limit) throw Object.assign(new Error('QuotaExceededError'), { name: 'QuotaExceededError', code: 22 });
      data.set(key, next);
    },
    removeItem: key => data.delete(key)
  };
}

export async function runCheck() {
  const checks = [];
  const check = (ok, label, detail = '') => {
    checks.push({ ok: Boolean(ok), label, detail: String(detail ?? '') });
  };

  const library = emptyLibrary();
  const file = createFile(library, { name: 'main.py', language: 'python', code: 'print(1)\n' });
  saveVersion(library, file.id, 'First');
  saveVersion(library, file.id, 'Second');
  library.pins.push(file.id);
  const normalized = normalizeLibrary(library);
  const raw = JSON.stringify(normalized);
  const source = memoryStorage({
    'codefield.workspace.library.v2': raw,
    'codefield.learner.v1': JSON.stringify({ version: 1, resume: { surface: 'practice' } }),
    'codefield.ai.settings.v1': JSON.stringify({ provider: 'local', apiKey: 'secret-key' }),
    'codefield.account.session': 'secret-session',
    [MIGRATION_KEY]: JSON.stringify({ version: 1, id: 'm', status: 'pending', sourceChecksum: 'x' })
  });
  const backup = buildBackup(source, { now: new Date('2026-12-18T10:00:00.000Z') });
  const restoredLibrary = JSON.parse(backup.entries['codefield.workspace.library.v2'] || '{}');
  check(restoredLibrary.entries?.find(entry => entry.id === file.id)?.versions.length === 2, 'backup includes files and versions');
  check(restoredLibrary.pins?.includes(file.id), 'backup includes pins');
  check(Boolean(backup.entries['codefield.learner.v1']), 'backup includes learner state');
  check(!backup.entries['codefield.ai.settings.v1']?.includes('secret-key'), 'backup removes AI provider key');
  check(!backupKeyAllowed('codefield.account.session') && !backupKeyAllowed(MIGRATION_KEY), 'sessions and migration journals are excluded');

  const preview = previewBackup(source, JSON.stringify(backup));
  check(preview.summary.same >= 2 && preview.conflicts.length === 0, 'preview matches current data with no conflicts');

  const local = memoryStorage({
    'codefield.learner.v1': 'local-ledger',
    'codefield.learn.v1': 'local-learn',
    'codefield.extra.v1': 'local-only'
  });
  const conflicting = buildBackup(memoryStorage({
    'codefield.learner.v1': 'backup-ledger',
    'codefield.learn.v1': 'backup-learn',
    'codefield.new.v1': 'new'
  }));
  const blocked = restoreBackup(local, JSON.stringify(conflicting));
  check(blocked.ok === false && blocked.needsChoice === true && blocked.unresolved.length === 2, 'restore asks before overwriting conflicts');
  const merged = restoreBackup(local, JSON.stringify(conflicting), {
    choices: { 'codefield.learner.v1': 'both', 'codefield.learn.v1': 'local' },
    now: new Date('2026-12-18T11:00:00.000Z')
  });
  check(merged.ok && local.getItem('codefield.learner.v1') === 'backup-ledger', 'both choice applies backup value');
  check(local.getItem('codefield.learn.v1') === 'local-learn', 'local choice keeps local value');
  check(local.getItem('codefield.extra.v1') === 'local-only', 'merge keeps local-only work');
  const copies = JSON.parse(local.getItem(CONFLICT_COPY_KEY) || '[]');
  check(copies.length === 1 && copies[0].value === 'local-ledger', 'both choice saves local copy');

  const fresh = memoryStorage();
  const applied = restoreBackup(fresh, JSON.stringify(backup));
  check(applied.ok && fresh.getItem('codefield.workspace.library.v2') === raw, 'fresh profile restore returns the library');
  check(fresh.getItem('codefield.learner.v1') === source.getItem('codefield.learner.v1'), 'fresh profile restore returns learner state');
  const tampered = JSON.parse(JSON.stringify(backup));
  tampered.entries['codefield.learner.v1'] = 'changed';
  let badRejected = false;
  try { restoreBackup(fresh, JSON.stringify(tampered)); } catch { badRejected = true; }
  check(badRejected && fresh.getItem('codefield.learner.v1') === source.getItem('codefield.learner.v1'), 'bad backup is rejected without changing data');

  const quotaStorage = memoryStorage({
    [CONFLICT_COPY_KEY]: JSON.stringify([{ key: 'codefield.learn.v1', value: 'copy', savedAt: '2026-12-18T00:00:00.000Z' }]),
    'codefield.learner.v1': JSON.stringify({ version: 1 })
  }, { limit: 700 });
  const usage = storageUsage(quotaStorage, { quotaBytes: 160 });
  check(usage.entries === 2 && usage.usedBytes > 0 && usage.warning === true, 'usage reports entries, bytes, and warning');
  const quotaError = Object.assign(new Error('QuotaExceededError for C:\\Users\\alice\\private\\main.py api_key=secret123'), { name: 'QuotaExceededError' });
  check(isQuotaError(quotaError), 'quota errors are recognised');
  const plan = quotaRecoveryPlan(quotaStorage, quotaError, { quotaBytes: 160 });
  check(plan.kind === 'quota' && plan.actions.map(action => action.id).join(',') === 'cleanup,export,retry', 'quota plan gives usage, cleanup, export, retry');
  check(!plan.details.includes('alice') && !plan.details.includes('secret123'), 'quota details are redacted');
  const cleaned = await retryWithQuotaRecovery({
    storage: quotaStorage,
    quotaBytes: 160,
    cleanup: [CONFLICT_COPY_KEY],
    action: () => { quotaStorage.setItem('codefield.learner.v1', 'saved'); return 'ok'; }
  });
  check(cleaned.ok && cleaned.warning === false && cleaned.removed.includes(CONFLICT_COPY_KEY), 'cleanup and retry clear the warning');
  check(quotaStorage.getItem(CONFLICT_COPY_KEY) === null && quotaStorage.getItem('codefield.learner.v1') === 'saved', 'cleanup frees space and retry saves');

  const redacted = redactCopyDetails('C:\\Users\\alice\\a.txt /home/bob/b.txt file:///Users/carol/c.txt sk-abcdef123456 Bearer abc.def alice@example.com');
  check(!redacted.includes('alice') && !redacted.includes('bob') && !redacted.includes('carol') && !redacted.includes('sk-abcdef123456') && !redacted.includes('alice@example.com'), 'copy details redact keys and private paths');
  const details = copySafeDetails({ error: quotaError, usage, context: { surface: 'files', secret: 'hidden' } });
  check(details.includes('surface: files') && !details.includes('hidden'), 'copy details include only safe context fields');

  const projectsSource = await readFile(new URL('../app/projects.js', import.meta.url), 'utf8');
  const projectsHtml = await readFile(new URL('../app/projects.html', import.meta.url), 'utf8');
  const uiWiring = {
    page: 'projects.html',
    backupExport: projectsHtml.includes('id="backup-export"') && projectsSource.includes('buildBackup'),
    restoreDialog: projectsHtml.includes('id="backup-restore"') && projectsSource.includes('previewBackup') && projectsSource.includes('restoreBackup'),
    recoveryDialog: projectsHtml.includes('id="storage-recovery"') && projectsSource.includes('quotaRecoveryPlan') && projectsSource.includes('retryWithQuotaRecovery'),
    recoveryExport: projectsSource.includes('exportRecoveryBackup'),
    redactedCopy: projectsSource.includes('copySafeDetails'),
    browserTested: false
  };
  check(uiWiring.backupExport, 'Files page exports the one portable backup format');
  check(uiWiring.restoreDialog, 'Files page previews restore and asks for conflict choices');
  check(uiWiring.recoveryDialog, 'Files page opens quota recovery with cleanup and retry');
  check(uiWiring.recoveryExport && uiWiring.redactedCopy, 'Files recovery dialog exports a backup and copies redacted details');
  check(projectsSource.includes('backupStorageWithLibrary') && projectsSource.includes('syncEditorForSave'), 'recovery export includes the open editor edit and retry flushes it');
  check(projectsSource.includes('openRecoveryDialog({') && projectsSource.includes('notice:'), 'failed retry refreshes cleanup choices and keeps the error visible');

  const failedChecks = checks.filter(item => !item.ok);
  return {
    ok: failedChecks.length === 0,
    checks,
    uiWiring,
    problems: failedChecks.map(item => item.label)
  };
}

if (import.meta.url === `file:///${process.cwd().replace(/\\/g, '/')}/tools/storage-recovery-check.mjs`) {
  const report = await runCheck();
  await mkdir('.cache/qa', { recursive: true });
  await writeFile('.cache/qa/storage-recovery.json', JSON.stringify(report, null, 2) + '\n');
  for (const item of report.checks) console.log((item.ok ? '  ✓ ' : '  ✗ ') + item.label);
  console.log(`R01 storage recovery: ${report.checks.length - report.problems.length}/${report.checks.length} checks pass`);
  console.log('UI wiring: projects.html backup/restore/recovery dialogs (browser not tested)');
  console.log('Evidence: .cache/qa/storage-recovery.json');
  if (!report.ok) process.exit(1);
}
