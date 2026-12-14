# Concurrent saves (FS06)

Card: **FS06 · Make concurrent saves atomic.** Race two windows at a barrier 100
times and retain both conflicting revisions.

Status: the Files workspace uses the merge save and then an atomic repair pass.
In a real browser, two tabs at a barrier kept both revisions **100/100** times
through the app path and **100/100** through the atomic path. A plain merge with
no repair kept both only 8 to 16 times out of 20, which is why the repair exists.

## The problem

The library stores one JSON value in `localStorage` (`codefield.workspace.library.v2`).
Two tabs load the same value, edit the same file and save. A plain
read-check-write can lose the first write: both tabs read the old value before
either writes, then the last writer replaces the other.

There is a second problem. A tab's `localStorage` cache can lag another tab's
write by one or more tasks. A check against the stale cache passes even though
the store already moved. The lock alone does not fix that.

## The protocol

1. **Base.** `loadLibrary` records the exact stored text this view loaded
   (`libraryRevision`). Two views that loaded the same text share a base.
2. **Three-way merge.** `mergeLibrary(base, mine, theirs)` compares each file:
   - only this view changed it → apply this view's text;
   - both views changed it and the texts differ → keep the stored text as
     current and add this view's text as a version labeled
     `Conflicting edit from another window`;
   - only the stored view changed it → keep the stored text;
   - a file added in this view is added, unless the stored view deleted an
     entry that existed in the base (a deletion wins).
3. **Peer read.** Before the merge, the atomic save asks the other tabs for
   their stored text over a `BroadcastChannel` and waits up to 30 ms. This
   defeats the stale-cache case: a peer replies with a copy that includes its
   own write, even when the local cache has not caught up.
4. **Lock and verify.** `saveLibraryAtomic` wraps the save in the Web Locks API
   (`codefield.library.v2`) when the browser supports it, then writes and reads
   the value back. A mismatch retries the merge, up to three times.
5. **Adopt.** After a merge, the open view takes the merged entries, pins, tabs
   and trash, so the screen matches storage and the next save starts from the
   new base.
6. **Repair.** `persist()` in `app/projects.js` writes synchronously, then
   starts one atomic repair with the pre-save revision as its base. The repair
   works on a clone, so it never swaps the open editor text. It runs only when
   another tab answers the peer request, and it merges any write that landed
   after the synchronous save.

The strict `saveLibrary` keeps its old behavior: a stale view is rejected with
`Another view changed this library`. Existing callers and the old test depend on
that, so it stays.

## Files

| File | Change |
| --- | --- |
| `app/workspace-library.js` | Added `mergeLibrary`, `saveLibraryWithMerge`, `saveLibraryAtomic`, `libraryRevision`; the strict save is unchanged. |
| `app/projects.js` | `persist()` now merges, then starts one atomic repair with the pre-save revision. The UI still shows `Saved locally` only after the synchronous write. |
| `tools/concurrent-saves-check.mjs` | Two real tabs at a `BroadcastChannel` barrier: 100 atomic iterations and 100 app-path iterations (merge plus repair). |
| `tests/concurrent-saves.test.js` | 9 Node tests, including 100 simulated interleavings. |

## Run it

```bash
node --test tests/concurrent-saves.test.js
node tools/concurrent-saves-check.mjs
```

The browser check needs the app at `http://127.0.0.1:8765`. It writes
`.cache/qa/concurrent-saves.json` and exits 1 when any atomic iteration loses a
revision.

## Measured result

Run on 14 December 2026, Node v26.13.0, headless Microsoft Edge, 1280×900,
`http://127.0.0.1:8765`.

| Path | Iterations | Kept both revisions | Console errors |
| --- | ---: | ---: | ---: |
| App path (`persist`: merge, then atomic repair) | 100 | **100** | 0 |
| Atomic (`saveLibraryAtomic`: Web Lock + peer read + merge) | 100 | **100** | 0 |
| Merge only, no repair (an earlier run) | 20 | 8–16 | 0 |

The merge-only row is the measured reason for the lock, the peer read and the
repair. It is not a claim that a plain merge is safe under a barrier.

Node tests: 9/9 pass. They cover both save orders, 100 interleavings, a new file
from the stale view, an unrelated change, a deletion, the strict rejection, the
copied-back merged view and the storage shape.

## What is still open

- `app/practice.js`, `app/playground-problem.js`, `leetcode-extension/panel.js`
  and `app/file-manager.js` still call the strict `saveLibrary`. They lose the
  second writer's text until they switch to `saveLibraryWithMerge` or the async
  `saveLibraryAtomic`. `practice.js` belongs to the runtime work; the extension
  and the Files dialog need their own small change. The Files workspace is the
  surface that now keeps both revisions.
- The Web Lock has no fallback mutex. A browser without `navigator.locks` gets
  the peer read and the merge, which is better than a plain write but not a
  guarantee.
- The 30 ms peer window is a tradeoff. A tab that is frozen or suspended may not
  answer in time; the merge then runs on the local copy and the verify step is
  the only guard.
- Measurement is two tabs in one browser profile on one machine. Three or more
  tabs and a real second device are not covered.
- Storage is `localStorage`. An IndexedDB migration (DB01) needs its own
  transaction protocol; the merge logic can stay, the lock name should change.
- The UI labels are not changed. A conflict shows as a new version, but no toast
  says a conflicting edit was kept. That belongs to the Files surface owner.
