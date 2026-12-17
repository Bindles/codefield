# Divergent edits (FS07)

Card: **FS07 · Resolve divergent edits.** Compare both drafts, keep either or
save both, and reopen after refresh.

Status: done. FS06 already keeps both texts when two windows edit the same file:
the stored text stays current and the other text becomes a version labeled
`Conflicting edit from another window` with `conflict: true`. FS07 adds a clear
conflict panel in the Files workspace so the user can pick what to keep.

## What the panel does

When the open file has one or more conflict versions, the version history shows
a group titled **Another window changed this file** with the text *Both drafts
are saved. Compare them, keep one, or keep both.* Each conflict draft has four
actions:

| Action | Result |
| --- | --- |
| **Compare** | Opens the existing version compare dialog between the current text and the other draft. The current text is on the right. |
| **Keep current** | Keeps the current text and removes the other draft. |
| **Keep this draft** | Makes the other draft current. The previous current text is saved in history as `Before resolving conflict`. |
| **Save both** | Keeps the current text and turns the other draft into a normal version labeled `Other draft (kept)`. |

Each action persists to `localStorage`, updates the open editor and the history
list, clears the conflict panel, and stays resolved after a refresh. A file with
two conflicts keeps the second conflict visible until it is resolved too.

## Files

| File | Change |
| --- | --- |
| `app/workspace-library.js` | Added `CONFLICT_LABEL`, `isConflictVersion` and `resolveConflict(library, fileId, versionId, choice)`. `normalizeLibrary` keeps `conflict: true` and migrates legacy label-only conflicts. `mergeLibrary` marks each new conflict version with `conflict: true`. |
| `app/projects.js` | Version history now splits conflict versions from saved versions and renders the conflict panel. Added `resolveConflictDraft`, `versionWhen` and `conflictPanel`; status messages name the choice that was kept. |
| `app/file-workspace.css` | Styles for the conflict panel on desktop and at 390 px. |
| `tests/conflict-resolve.test.js` | 8 Node tests for the model. |
| `tools/conflict-resolve-check.mjs` | Headless browser check. Seeds a real `mergeLibrary` conflict in `localStorage` and walks all three resolutions across reloads. |

## Run it

```bash
node --test tests/conflict-resolve.test.js
node tools/conflict-resolve-check.mjs http://127.0.0.1:8765
```

The browser check needs the app at `http://127.0.0.1:8765` and writes
`.cache/qa/conflict-resolve.json`.

## Measured result

Run on 17 December 2026, headless Microsoft Edge, 1280×900 and 390×844,
`http://127.0.0.1:8765`.

| Check | Result |
| --- | --- |
| `node --test tests/conflict-resolve.test.js` | **8/8 pass** |
| `node tools/conflict-resolve-check.mjs http://127.0.0.1:8765` | **28/28 pass** |
| Console errors | 0 |

What the browser check covers:

- The conflict panel appears for the changed file with all four actions.
- The stored draft is the current text first; the history count includes the
  other draft.
- Compare shows both drafts (1 added, 1 removed) with the current text on the
  right, adds no page scroll at 1280, and the dialog fits at 390 px.
- The conflict panel fits at 390 px without overflow.
- **Keep this draft**: the draft becomes current, the old current text stays in
  history as `Before resolving conflict`, the panel clears, the status line
  names the choice, and the conflict does not return after refresh.
- **Keep current**: the current text stays, the other draft is removed, and the
  choice stays after refresh.
- **Save both**: the current text stays, the other draft becomes a normal
  version labeled `Other draft (kept)`, and it is still visible after refresh.

Node tests cover: the conflict flag survives a reload; a legacy label-only
conflict is migrated and round-trips through export/import; keep current; keep
draft; save both; an unknown draft, choice or file is a no-op; resolving one
conflict keeps a second conflict visible; `mergeLibrary` flags a new conflict
and does not duplicate the same draft.

## What is still open

- The other strict `saveLibrary` callers listed in
  [concurrent-saves.md](concurrent-saves.md) (`app/practice.js`,
  `app/playground-problem.js`, `leetcode-extension/panel.js`,
  `app/file-manager.js`) still lose the second writer's text until they adopt a
  merge save. They do not create conflict versions yet.
- The conflict panel lives in the Files workspace version history. The LeetCode
  extension panel has its own UI.
- Storage is still `localStorage`. The IndexedDB prototype is card DB01.
