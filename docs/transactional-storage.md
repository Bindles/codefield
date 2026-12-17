# Transactional storage prototype (DB01)

Card: **DB01 · Prototype transactional storage.** Benchmark IndexedDB at 100,
1000 and 10000 files, document schema, compatibility and rollback.

Status: the prototype works in a real browser and in Node tests. **No app code
calls it yet.** DB02 builds the migration on this module; the current app still
uses `localStorage`.

## Why IndexedDB

The Files library is one JSON value in `localStorage`
(`codefield.workspace.library.v2`). Every save rewrites the whole value, and the
quota is about 5 MB. The prototype stores the same library as one record per
entry in IndexedDB, so:

- saving one file is one small readwrite transaction over two object stores;
- a multi-record change commits or aborts as a unit;
- the store holds 10,000 small files (2.8 MB of v2 JSON) without quota failure.

## Document schema

Database `codefield-workspace`, version 1. Created by `openStore()`:

| Store | Key path | Indexes | Contents |
| --- | --- | --- | --- |
| `entries` | `id` | `by-parent` (`parentId`), `by-type` (`type`), `by-updated` (`updatedAt`) | One record per file or folder, in the shape `normalizeLibrary` produces (`id`, `type`, `parentId`, `name`, `code`, `language`, `kind`, `versions`, `problem`, timestamps). |
| `meta` | `key` | — | One record with `key: 'library'`: `schema`, `version` (2), `updatedAt`, `revision`, `seq`, `hash`, `counts` (`entries`, `files`, `folders`, `versions`, `bytes`), `entryOrder` (ids in v2 array order), `pins`, `recent`, `trash`, `ui`. |
| `backups` | `id` | `by-created` (`createdAt`) | Up to three pre-migration backups: `{id, createdAt, reason, source, checksum, counts}`. `source` is the exact v2 JSON text; `checksum` is `crc32-` plus CRC32 of `source`. |

`revision` is an opaque optimistic-concurrency token: `r<seq in base36>-<8 hex>`.
Each successful write increments `seq` and chains the new `hash` from the old
hash and the change text. A writer that passes `expectedRevision` and finds a
different stored revision gets `StaleRevisionError` (`code: 'STALE_REVISION'`)
and the store is not changed.

## Module API (`app/workspace-store.js`)

| Function | Purpose |
| --- | --- |
| `openStore`, `closeStore`, `deleteStore` | Open/create the database, close a handle, delete the database. `openStore` rejects with a clear message when IndexedDB is missing. |
| `writeLibrary(db, library, {expectedRevision, backup})` | Full write in one transaction. Diffs entries with `diffEntries` (by digest), puts only changed records, deletes missing ids, writes `meta`. With `backup`, also stores the backup and prunes to the last three. |
| `saveEntry(db, entry, {expectedRevision})` | Save one entry in one transaction over `entries` + `meta`; appends new ids to `entryOrder` and adjusts counts. Rejects an invalid or uncloneable record before a transaction starts. |
| `removeEntry(db, id, {expectedRevision})` | Delete one entry and update `meta` in one transaction. |
| `loadFromStore(db)` | Read all entries and `meta` in one readonly transaction; returns `{library, meta, revision}` or `null` for an empty store. Rejects a newer schema. |
| `storeStatus(db)` | Read `meta` only: revision, updatedAt, counts, schema, version. |
| `importFromStorage(db, storage, {reason, id})` | Copy the v2 library from `localStorage` into the store. Validates the v2 text, saves the exact source as a backup in the same transaction, returns `{backupId, revision, counts, entries}`. |
| `exportToStorage(db, storage)` | Write the stored library back to the v2 `localStorage` key as compact JSON (the shape `saveLibrary` writes) and verify the read-back. |
| `rollbackToStorage(db, storage, {backupId})` | Verify a stored backup's checksum and schema, write its exact v2 text back to `localStorage`, verify the read-back. The IndexedDB copy stays for inspection. |
| `createBackupRecord`, `verifyBackupRecord` | Build or check a backup record without a database. |
| `stableStringify`, `hashText`, `entryDigest`, `libraryCounts`, `libraryFromRecords`, `diffEntries`, `nextRevision` | Pure helpers used by the store and covered by Node tests. |

## Compatibility

- The v2 document is the boundary. `libraryFromRecords(meta, entries)` rebuilds
  a library with `normalizeLibrary` from `app/workspace-library.js`; the array
  order is restored from `meta.entryOrder`.
- Import reads the same `codefield.workspace.library.v2` value the app already
  writes, and rejects truncated JSON, a future format and a damaged export with
  the same rules as `importLibrary` (`libraryExportStatus`).
- Export writes the compact JSON that `saveLibrary` writes, so a build without
  the prototype can read the result unchanged.
- The browser check proves the round trip: a library with folders, versions,
  problem metadata, pins, recent, trash and UI state exports **byte-identical**
  after import (2,698 B fixture).

## Rollback

1. `importFromStorage` records the exact pre-migration text in `backups` in the
   same transaction as the entries and meta. There is no window where the store
   has the new data but the backup does not.
2. `rollbackToStorage` checks the backup checksum (`crc32-` + CRC32 of the
   source) and the v2 schema, then writes the source text back to
   `codefield.workspace.library.v2` and verifies the stored value.
3. The browser check edits a file in IndexedDB, exports it, rolls back, and
   confirms the `localStorage` value equals the original text byte-for-byte and
   `loadLibrary` reads the original code.
4. Tampered backup text is rejected by `verifyBackupRecord` (Node test).
5. Only the last three backups are kept (browser check).

## Failure behavior (proven in the browser check)

- A stale `expectedRevision` on `saveEntry` rejects with `StaleRevisionError`
  and leaves the revision and data unchanged.
- A record with a duplicate key inside a readwrite transaction aborts the whole
  transaction; the earlier `put` in that same transaction is not stored.
- An invalid or uncloneable record (`saveEntry` with a function in `code`) is
  rejected before a transaction starts and leaves the store unchanged.

## Run it

```bash
node --test tests/workspace-store.test.js
node tools/storage-benchmark-check.mjs http://127.0.0.1:8765
```

The browser check needs the app at `http://127.0.0.1:8765` (set `CODEFIELD_URL`
or pass a URL). It writes `.cache/qa/transactional-storage.json` and exits 1 if
any check fails.

## Measured result

Run on 17 December 2026, Node v26.13.0, headless Microsoft Edge, 1280×900, fresh
profile, local server `http://127.0.0.1:8765`.

| Suite | Result |
| --- | --- |
| `node --test tests/workspace-store.test.js` | **12/12 pass** |
| `node tools/storage-benchmark-check.mjs` | **35/35 pass**, 0 console errors |

Scenario checks (27): schema stores/keys/indexes, empty store reads null,
import revision, v2 export identical, UI state, pins/recent, trash, version
history, problem metadata, stale revision rejected and unchanged, single file
save + read back, counts stable, export to localStorage, rollback picks the
import backup, rollback byte-for-byte, rolled-back library loads, aborted
transaction leaves no record, invalid record rejected, backup cap of three,
scenario completed (import took 2 ms).

Benchmark: one folder plus N files (`def fN(x): return x + N`, 3 lines each),
one fresh store per sample. Full write and full read are the median of 3
samples with the samples in brackets. Single-file save is 20 sequential
`saveEntry` calls on one file in the loaded library (median, p95, max).
"Unchanged rewrite" is `writeLibrary` on the loaded library with no edits
(diff puts 0 records). Export is `exportToStorage` to `localStorage`.

| Files | Records | Full write (ms) | Full read (ms) | Single-file save (ms) | Unchanged rewrite (ms) | Export to localStorage |
| ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 100 | 101 | 6.6 [6.6, 5.4, 6.6] | 0.8 [0.8, 0.9, 0.7] | 0.5 median, 0.7 p95, 0.7 max | 2.1 | 0.8 ms, 27,724 B |
| 1,000 | 1,001 | 58.6 [55.0, 58.6, 59.1] | 6.2 [6.4, 6.2, 5.4] | 0.7 median, 1.0 p95, 1.0 max | 14.6 | 7.9 ms, 276,324 B |
| 10,000 | 10,001 | 723.2 [625.5, 786.8, 723.2] | 56.9 [60.8, 56.9, 56.2] | 4.6 median, 9.4 p95, 9.4 max | 150.7 | 52.9 ms, 2,798,324 B |

Record counts were verified with `count()` on the `entries` store (101 / 1,001 /
10,001), matching the loaded library. Code bytes in the store: 3,170 / 31,970 /
337,970 B.

Read the time columns as directional: one machine, one headless browser, small
synthetic files, single run for export and unchanged rewrite. The stable facts
are that one-file saves stay in single-digit milliseconds at 10,000 files, the
full write scales with the number of records, and the 10,000-file library still
fits in `localStorage` (2.8 MB) for export and rollback.

## Files

| File | Change |
| --- | --- |
| `app/workspace-store.js` | New: IndexedDB schema, transactional reads/writes, backup and rollback, pure helpers. |
| `tests/workspace-store.test.js` | New: 12 Node tests for the schema constant, hashing, counts, record rebuild, diff, revisions, stale error, backup validation and rejection of bad input. |
| `tools/storage-benchmark-check.mjs` | New: browser schema/compatibility/rollback checks and the 100 / 1,000 / 10,000 file benchmark. |
| `docs/transactional-storage.md` | This document. |

## What is still open

- The app is not wired to the store. `app/projects.js` and the other writers
  still call `loadLibrary` / `saveLibrary*` on `localStorage`. DB02 covers the
  migration, interrupted migration steps, resume, hash comparison and the
  readable pre-migration backup.
- The browser check reads and writes the store directly; `app/projects.html` is
  only used to load the module. A UI path (storage pressure, DB03) does not
  exist yet.
- Concurrency between tabs is optimistic rejection only (`expectedRevision`).
  Merging two writers on IndexedDB (the FS06 three-way merge) is not in this
  prototype; it needs the same base/mine/theirs logic against store records.
- Schema upgrade is only exercised from a fresh database (`onupgradeneeded`
  creates version 1). A version 2 upgrade test belongs to DB02.
- No quota or eviction test; in-safari/private-mode `openStore` failure is
  handled only by the "IndexedDB is not available" rejection.
- The benchmark uses small 3-line files and one folder. Large files, version
  history and trash were checked for correctness, not benchmarked.
- IndexedDB files live under the origin's browser storage. The backup tool
  (`app/backup.js`) lists "Book Studio books and source files stored in
  IndexedDB" as excluded; a migrated workspace store will need the same
  decision (portable export vs. excluded data) in DB06.
