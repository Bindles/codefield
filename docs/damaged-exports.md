# Damaged exports (FS08)

Card: **FS08 — Exercise damaged exports**. Truncated, cyclic and future schemas
must leave existing data byte-identical.

Status: the Files import path was exercised in a real browser on 14 December
2026 and re-checked on 16 December 2026. All six cases pass: no damaged file
changed or deleted an existing entry. The three findings below were fixed on
16 December 2026.

The byte-identical claim covers the entries that were already in the library
(their ids, names, code, versions and version number). Future-schema and
wrong-entry-type files are now rejected before any write. A damaged file that
is valid JSON but not a files export can still be added as a plain JSON file;
the raw store then changes while every existing entry stays identical. That is
the app's design, and it is recorded per case.

## Run it

```bash
node tools/damaged-exports-check.mjs
node --test tests/damaged-exports.test.js
```

The browser check needs the app at `http://127.0.0.1:8765` (set `CODEFIELD_URL`
to use another host). It writes `.cache/qa/damaged-exports.json` and exits 1 if
any existing entry changes or disappears. The Node test needs no browser.

## How it works

1. Seed a known library (two files) through `localStorage` on `/healthz`, then
   open `/app/projects.html`, so the app boots from a controlled store.
2. Upload one JSON file through the real `#file-import-input` element with
   `DOM.setFileInputFiles`. A scripted `window.prompt` answers `merge`.
3. Read the stored library again and compare a signature of the seeded entries
   (version plus each entry, with no timestamps and no new entries). A
   MutationObserver on `#file-status` records every status text, so a rejection
   message is captured even when a later save replaces it on screen.
4. A new entry is allowed. A changed, renamed or missing existing entry fails.

The seed and the export text come from `app/workspace-library.js`
(`emptyLibrary`, `createFile`, `exportLibrary`), not from a hand-built shape.

## Environment

| Item | Value |
| --- | --- |
| Date | 14 December 2026 |
| App | `http://127.0.0.1:8765/app/projects.html` |
| Browser | Microsoft Edge, headless new mode, fresh temporary profile |
| Viewport | 1280 × 900 |
| Node | v26.13.0 |
| Library key | `codefield.workspace.library.v2` |
| Import mode | merge (scripted answer to the real prompt) |

## Results

Six cases, two seeded entries, six passes, zero console errors.

| Case | File content | What the app did | Existing data |
| --- | --- | --- | --- |
| Control round trip | Valid v2 export with `roundtrip.py` | Imported; added `roundtrip.py` | Identical |
| Truncated JSON | `{"version":2,"entries":[` | Rejected before any write: “truncated-json.json is not valid JSON.” | Identical, raw store unchanged |
| Future schema | `version: 3` with one file | Rejected before any write: “future-schema-version.json uses files format 3. Update Codefield, then import it again.” | Identical, raw store unchanged |
| Wrong entry type | `entries: "not-an-array"` | Rejected before any write: “wrong-entry-type.json is a damaged files export.” | Identical, raw store unchanged |
| Cyclic parent loop | File A in folder B, folder B in file A | Repaired: `Loop` moved to the root, `loop.txt` stayed inside it | Identical; folder and file added |
| Name collision | Valid v2 export with `keep.py` and new code | Overwrote the current code and kept the old code as a version | Changed by design |

The last row changes the file on purpose. The old code was still present in
`keep.py` versions after the merge, so no text was lost.

## Findings (resolved 16 December 2026)

### 1. `importLibrary` has no schema guard of its own

Resolved. `importLibrary` in `app/workspace-library.js` now rejects a
non-object, a future version, a wrong version and a non-array `entries`
before it changes the target. The guard protects every caller, not only the
Files import screen.

### 2. A newer or malformed backup becomes a plain JSON file

Resolved. `app/projects.js` now rejects a future files format with “uses
files format N. Update Codefield, then import it again.” and rejects a
malformed files export with “is a damaged files export.” Other valid JSON
files still import as plain JSON files.

### 3. The import message is often replaced by “Saved locally”

Verified on 16 December 2026. The import message stays visible after the
Files screen mounts in the current build, and the check now observes the
rejection messages for future and malformed exports.

## Node tests

`tests/damaged-exports.test.js` pins the module behavior without a browser:

- valid export round-trips;
- export strips Trash;
- truncated JSON throws before the target changes;
- a future schema is rejected before the target changes;
- `entries: "not-an-array"` is rejected before the target changes;
- a cyclic parent link is repaired and terminates;
- a merge collision keeps the old code as a version;
- a merge keeps every unrelated existing entry.

## Limits

- Merge mode only. Replace mode was not exercised because it intentionally
  overwrites the library after an explicit prompt; a scripted `replace` would
  test the prompt, not the damage handling.
- Headless Edge only, one desktop viewport, no drag-and-drop, no mobile.
- The native prompt was scripted. A real user sees the browser dialog.
- Trash is excluded from exports, so damaged trash is not covered here.
- The check reads `localStorage` directly; a future IndexedDB migration must
  add its own probe (DB01).
