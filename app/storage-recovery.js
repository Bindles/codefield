// Storage usage, quota recovery, and redacted support details (R01).
//
// Data only: no DOM access beyond optional storage objects passed by the
// caller. Safe to test in Node and to use from any surface.

import { CONFLICT_COPY_KEY, backupKeyAllowed, buildBackup } from './backup.js';

/** Transient journal key from the removed workspace migration prototype. */
export const MIGRATION_KEY = 'codefield.workspace.migration.v1';

const DEFAULT_STORAGE_QUOTA_BYTES = 5 * 1024 * 1024;
const QUOTA_WARNING_RATIO = 0.85;

function safeItem(storage, key) {
  try { return storage?.getItem?.(key); }
  catch { return null; }
}

function safeRemove(storage, key) {
  try { storage?.removeItem?.(key); return true; }
  catch { return false; }
}

export function isQuotaError(error) {
  if (!error) return false;
  const name = String(error.name || '');
  const code = Number(error.code);
  const message = String(error.message || error);
  return /QuotaExceeded|NS_ERROR_DOM_QUOTA_REACHED/i.test(name) ||
    code === 22 || code === 1014 ||
    /quota|storage (?:is )?full|exceeded the quota|storage limit/i.test(message);
}

export function formatBytes(bytes) {
  const value = Math.max(0, Number(bytes) || 0);
  if (value < 1024) return value + ' B';
  if (value < 1024 * 1024) return (value / 1024).toFixed(1) + ' KB';
  return (value / (1024 * 1024)).toFixed(2) + ' MB';
}

/**
 * Count what this browser stores for the current origin. When the caller does
 * not know a quota, use the conservative localStorage estimate (5 MB) so the
 * warning is useful before a quota error happens.
 */
export function storageUsage(storage, {quotaBytes = DEFAULT_STORAGE_QUOTA_BYTES} = {}) {
  const keys = [];
  let bytes = 0;
  try {
    if (storage && Number.isFinite(storage.length)) {
      for (let index = 0; index < storage.length; index += 1) {
        const key = storage.key(index);
        if (typeof key !== 'string') continue;
        const value = storage.getItem(key);
        const size = key.length + String(value ?? '').length;
        keys.push({key, bytes: size});
        bytes += size;
      }
    }
  } catch {}
  const quota = Number.isFinite(quotaBytes) && quotaBytes > 0 ? quotaBytes : DEFAULT_STORAGE_QUOTA_BYTES;
  const ratio = bytes / quota;
  keys.sort((left, right) => right.bytes - left.bytes || left.key.localeCompare(right.key));
  return {
    entries: keys.length,
    usedBytes: bytes,
    quotaBytes: quota,
    ratio: Math.round(ratio * 1000) / 1000,
    percent: Math.min(100, Math.round(ratio * 100)),
    warning: ratio >= QUOTA_WARNING_RATIO,
    topKeys: keys.slice(0, 5).map(item => ({key: item.key, bytes: item.bytes}))
  };
}

/**
 * Safe items that can be removed to free space. Pending migration journals
 * are never listed: losing one would interrupt a resumable migration.
 */
export function quotaCleanupCandidates(storage, {conflictKey = CONFLICT_COPY_KEY, migrationKey = MIGRATION_KEY} = {}) {
  const candidates = [];
  const conflictRaw = safeItem(storage, conflictKey);
  if (typeof conflictRaw === 'string' && conflictRaw) {
    let count = 0;
    try {
      const parsed = JSON.parse(conflictRaw);
      if (Array.isArray(parsed)) count = parsed.length;
    } catch {}
    candidates.push({
      key: conflictKey,
      reason: count ? `Conflict copies kept after restore (${count})` : 'Conflict copies kept after restore',
      bytes: conflictKey.length + conflictRaw.length,
      safeToRemove: true
    });
  }
  const migrationRaw = safeItem(storage, migrationKey);
  if (typeof migrationRaw === 'string' && migrationRaw) {
    try {
      const journal = JSON.parse(migrationRaw);
      if (journal?.status === 'done') {
        candidates.push({
          key: migrationKey,
          reason: 'Finished migration note',
          bytes: migrationKey.length + migrationRaw.length,
          safeToRemove: true
        });
      }
    } catch {}
  }
  return candidates.sort((left, right) => right.bytes - left.bytes || left.key.localeCompare(right.key));
}

const TOKEN_RE = /\b(?:sk|pk|rk|ghp|gho|github_pat|xox[baprs])[-_][A-Za-z0-9_-]{6,}\b/g;
const BEARER_RE = /\bBearer\s+[A-Za-z0-9._~+/=-]+\b/gi;
const ASSIGNMENT_RE = /\b(api[_-]?key|access[_-]?token|refresh[_-]?token|token|secret|password|authorization)\s*([:=])\s*["']?[^\s"',;]+/gi;
const WINDOWS_USER_PATH_RE = /\b[A-Za-z]:\\Users\\[^\s"'<>|]+/gi;
const WINDOWS_PATH_RE = /\b[A-Za-z]:\\[^\s"'<>|]+/g;
const HOME_PATH_RE = /\/(?:home|Users)\/[^\s"'`<>|]+/g;
const FILE_URL_RE = /\bfile:\/\/\/[^\s"'`<>|]+/gi;
const EMAIL_RE = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;

/** Remove keys, tokens, emails, and private filesystem paths from support text. */
export function redactCopyDetails(value) {
  let text = String(value ?? '');
  text = text.replace(TOKEN_RE, '[key]');
  text = text.replace(BEARER_RE, 'Bearer [token]');
  text = text.replace(ASSIGNMENT_RE, (_, name, sep) => name + sep + '[redacted]');
  text = text.replace(FILE_URL_RE, '[private path]');
  text = text.replace(WINDOWS_USER_PATH_RE, '[private path]');
  text = text.replace(WINDOWS_PATH_RE, '[local path]');
  text = text.replace(HOME_PATH_RE, '[private path]');
  text = text.replace(EMAIL_RE, '[email]');
  return text;
}

/**
 * A plain-text block for "Copy details". It never includes stored values,
 * entry names, credentials, emails, or private filesystem paths.
 */
export function copySafeDetails({error = null, usage = null, context = {}, now = new Date()} = {}) {
  const lines = ['Codefield storage details'];
  const time = now instanceof Date ? now : new Date(now);
  if (Number.isFinite(time.getTime())) lines.push('Time: ' + time.toISOString());
  if (error) {
    const name = String(error.name || 'Error').slice(0, 80);
    const message = redactCopyDetails(error.message || error).slice(0, 400);
    lines.push('Error: ' + name + ': ' + message);
  }
  if (usage) {
    lines.push(`Storage: ${usage.entries} entries, ${formatBytes(usage.usedBytes)} used of ${formatBytes(usage.quotaBytes)} (${usage.percent}%)`);
  }
  for (const field of ['surface', 'language', 'operation', 'step']) {
    if (context && context[field] !== undefined) {
      lines.push(field + ': ' + redactCopyDetails(context[field]).slice(0, 120));
    }
  }
  return lines.join('\n');
}

/**
 * Describe a quota or storage failure with one shape: what happened, usage,
 * safe cleanup options, export, and retry. No data is changed here.
 */
export function quotaRecoveryPlan(storage, error = null, {quotaBytes = DEFAULT_STORAGE_QUOTA_BYTES, now = new Date()} = {}) {
  const usage = storageUsage(storage, {quotaBytes});
  const quota = error ? isQuotaError(error) : false;
  const cleanup = quotaCleanupCandidates(storage);
  const cleanupBytes = cleanup.reduce((sum, item) => sum + item.bytes, 0);
  const cause = quota
    ? 'Browser storage is full, so the last change could not be saved.'
    : error
      ? 'The storage operation failed, so the last change may not be saved.'
      : usage.warning
        ? 'Browser storage is nearly full. Save a backup or remove old work.'
        : 'Browser storage has space for this change.';
  return {
    kind: quota ? 'quota' : error ? 'storage' : usage.warning ? 'usage-warning' : 'usage',
    title: quota ? 'Browser storage is full' : error ? 'Storage failed' : usage.warning ? 'Browser storage is nearly full' : 'Browser storage is in use',
    cause,
    warning: quota || usage.warning,
    usage,
    cleanup,
    cleanupBytes,
    actions: [
      {
        id: 'cleanup',
        label: 'Free space',
        detail: cleanup.length
          ? `${cleanup.length} safe item(s) can be removed, about ${formatBytes(cleanupBytes)}.`
          : 'No safe automatic cleanup was found. Export a backup, then remove old files or drafts.',
        enabled: cleanup.length > 0
      },
      {id: 'export', label: 'Export backup', detail: 'Download a backup before removing any work.', enabled: true},
      {id: 'retry', label: 'Try again', detail: 'Run the failed action again after space is free.', enabled: true}
    ],
    details: copySafeDetails({error, usage, now})
  };
}

/**
 * Remove chosen safe cleanup items, retry the failed sync or async action, and
 * clear the warning when the retry succeeds. Only items returned by
 * quotaCleanupCandidates are removed; pending migration data is kept.
 */
export async function retryWithQuotaRecovery({
  storage,
  action,
  cleanup = [],
  quotaBytes = DEFAULT_STORAGE_QUOTA_BYTES,
  now = new Date()
} = {}) {
  if (typeof action !== 'function') throw new Error('A retry action is required.');
  const allowed = new Set(quotaCleanupCandidates(storage).map(item => item.key));
  const keys = [...new Set((Array.isArray(cleanup) ? cleanup : []).filter(key => allowed.has(key)))];
  const removed = keys.filter(key => safeRemove(storage, key));
  let result;
  try {
    result = await action();
  } catch (error) {
    return {
      ok: false,
      warning: true,
      removed,
      error,
      plan: quotaRecoveryPlan(storage, error, {quotaBytes, now}),
      usage: storageUsage(storage, {quotaBytes})
    };
  }
  const usage = storageUsage(storage, {quotaBytes});
  return {
    ok: true,
    warning: false,
    removed,
    result,
    usage,
    plan: quotaRecoveryPlan(storage, null, {quotaBytes, now})
  };
}

/** Build a portable backup for the export action. Re-exported for convenience. */
export function exportRecoveryBackup(storage, options) {
  return buildBackup(storage, options);
}
