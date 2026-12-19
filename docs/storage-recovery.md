# One storage, backup, and recovery path (R01)

This contract covers **files, versions, pins, settings, learner state, drafts,
and progress** in one portable backup format. It also adds quota recovery
guidance and redacted support details.

Status: the Files page (`app/projects.js`) wires the portable backup export,
restore preview with conflict choices, and the quota recovery dialog. The
resumable workspace migration prototype was removed; quota recovery dialog
browser click-through remains open.

## One backup format

`app/backup.js` builds one JSON backup (`format: "codefield-backup"`, format
version 2). It includes every allowed browser key:

- workspace library (`codefield.workspace.library.v2`) with files, folder tree,
  versions, pins, recent files, trash, problem metadata, and UI state;
- learner ledger (`codefield.learner.v1`) and legacy Learn/Practice progress
  keys;
- drafts and resume keys under `codefield.*`;
- AI settings with the provider key removed.

Secrets and sessions are never exported. The backup also excludes Book Studio
IndexedDB books, display pairing, the temporary migration journal
(`codefield.workspace.migration.*`), and conflict-copy helper state
(`codefield.recovery.conflicts.v1`). Excluded items are listed in the backup
file. Existing version 1 and version 2 backup tests still pass.

## Preview and conflict-safe restore

`previewBackup(storage, backupText)` reads the backup and compares it with the
current allowed keys. It returns:

- `items`: `{key, status, backupBytes, localBytes}` with status `new`, `same`,
  `conflict`, or `local-only`;
- `conflicts`: the entries where the backup text and local text differ;
- `summary`: counts for each status.

`restoreBackup(storage, backupText, {mode, choices, defaultConflict, now})`
does not write until every conflict has a choice:

- `'backup'`: use the backup value;
- `'local'`: keep the local value;
- `'both'`: use the backup value and copy the local value into
  `codefield.recovery.conflicts.v1`.

`mode: 'merge'` keeps local-only keys. `mode: 'replace'` removes local-only
allowed keys, like the older `applyBackup`. Credentials, sessions, and other
disallowed keys are never removed. A bad checksum or invalid backup throws
before any write. A quota failure during restore rolls back to the previous
entries through `applyBackup`.

A fresh profile can restore the full backup with `restoreBackup`; the tests
cover files, versions, pins, learner ledger, legacy practice progress, and
sanitized settings.

## Removed workspace migration prototype

The resumable workspace migration prototype and its `workspace-store` module
were removed. `app/storage-recovery.js` keeps the transient journal key
(`codefield.workspace.migration.v1`) only so backup and cleanup code still
excludes or reports old migration journals. No page starts or resumes a
workspace migration.

## Quota failure and cleanup

`app/storage-recovery.js` offers one shape for storage pressure:

- `storageUsage(storage, {quotaBytes})` returns entries, used bytes, quota,
  ratio, percent, warning (85% threshold), and the largest key names/sizes.
- `isQuotaError(error)` recognises browser quota errors.
- `quotaCleanupCandidates(storage)` lists only safe items: saved conflict
  copies and a finished migration note. A pending migration journal is never
  offered for cleanup.
- `quotaRecoveryPlan(storage, error, {quotaBytes})` returns a plain title,
  cause, usage, cleanup candidates, three actions (`cleanup`, `export`,
  `retry`), and redacted details.
- `retryWithQuotaRecovery({storage, action, cleanup, quotaBytes})` removes only
  listed safe candidates, retries the failed sync or async action, and clears
  the warning when the retry succeeds. A failed retry returns a fresh plan.
- `exportRecoveryBackup(storage)` builds the portable backup for the export
  action. Export before removing work.

## Redacted copy details

`copySafeDetails({error, usage, context, now})` and `redactCopyDetails(text)`
remove API keys, bearer tokens, `token=...`/`api_key=...` assignments, emails,
file URLs, Windows user paths, other drive paths, and `/home/...` or
`/Users/...` paths. Copied details contain error name/message, usage totals,
and only `surface`, `language`, `operation`, and `step` context fields. They
never include stored values or entry names.

## Files page wiring

`app/projects.html` adds Backup, Restore, and Storage controls in the existing
explorer footer using existing button classes; no layout or CSS change is
added.

- **Backup:** `buildBackup(localStorage)` downloads the one portable JSON
  backup (`codefield-backup-*.json`). The separate old library Export button
  still exists for `codefield-files.json`.
- **Restore:** the file input reads a backup, calls `previewBackup`, and opens
the existing `#file-dialog` with a summary, merge/replace mode, and one
  explicit choice (`backup`, `local`, or `both`) per conflicting key. It calls
  `restoreBackup`; a missing conflict choice or bad checksum writes nothing and
  shows the error in the dialog. On success it reloads the page and shows the
  restore summary in the Files status line.
- **Storage recovery:** `quotaRecoveryPlan` fills the recovery dialog with
  usage, safe cleanup candidates (never pending migration data), Export
  backup, redacted Copy details, and Try saving again. Export reads an overlay
  that includes the current in-memory library and open editor edit, so the
  backup is useful even when the last save failed.
  `retryWithQuotaRecovery` syncs the editor, removes only checked safe
  candidates, and retries the local library save. A failed retry refreshes
  the cleanup choices and keeps the error visible. A failed write opens the
  same dialog from `persist()`.

Browser click-through: the built-app journey gate on 18 December 2026
confirms that Files Backup downloads valid JSON, Restore opens the preview
dialog, choosing Keep both restores the backup value, keeps the local edit in
conflict copies, and reloads the Files status. The quota recovery dialog and
resumable migration UI were not clicked through in a browser. The quota
rollback and conflict-copy behavior is covered by the Node checks below.

## Verification

```bash
node --test tests/storage-recovery.test.js tests/backup.test.js tests/update-recovery.test.js
node tools/storage-recovery-check.mjs
```

`tools/storage-recovery-check.mjs` is a pure Node check. It writes
`.cache/qa/storage-recovery.json` with checks for backup contents, preview,
conflict choices, rollback, fresh-profile restore, quota retry, redaction, and
source checks that `projects.html` / `projects.js` wire the backup, restore,
and recovery dialogs. It records `browserTested: false`.

## Files

| File | Change |
| --- | --- |
| `app/projects.js`, `app/projects.html` | Wires Backup export, restore preview/conflict dialog, storage recovery dialog, and redacted copy details. |
| `app/backup.js` | Excludes transient migration journals and conflict-copy helper state; adds `previewBackup`, `restoreBackup`, conflict choices, and conflict-copy record. |
| `app/storage-recovery.js` | Usage, quota plan, safe cleanup, retry, redacted copy details, backup export helper, and transient migration journal key. |
| `tests/storage-recovery.test.js` | Tests for backup, restore, quota, and redaction behavior. |
| `tools/storage-recovery-check.mjs` | New: Node evidence check for the contract. |
| `tools/journey-browser.mjs` | Built-app browser check for Files save, backup export, restore preview, conflict choice, and reload. |
| `docs/storage-recovery.md` | This document. |

## Not yet done

- The resumable workspace migration UI and prototype were removed.
  `app/projects.js` writes the v2 localStorage library directly.
- Quota recovery dialog browser click-through remains open. Files backup
  export, restore preview, conflict choice, and reload passed in the built-app
  browser journey gate; Files status and download passed there too. The pure
  Node storage check still records `browserTested: false` for its own scope.
- Book Studio IndexedDB books and source files remain outside the browser
  backup format; exporting those is still open.
- `update-recovery.js` was left unchanged; its browser update check was not
  rerun.
- Browser checks `FS07`, `DB02`, `DB03`, `DB06`, `DB07`, and the storage
  benchmark were not run in this pass.
