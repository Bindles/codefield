# Damaged exports (FS08)

Card: **FS08 — Exercise damaged exports**. Truncated, cyclic and future schemas
must leave existing data byte-identical.

Status: the Files import path was exercised in a real browser on 14 December
2026. All six cases pass: no damaged file changed or deleted an existing entry.
Three findings remain, all outside this card's fix scope.

The byte-identical claim covers the entries that were already in the library
(their ids, names, code, versions and version number). A damaged file can still
add a new plain JSON file; the raw store then changes while every existing
entry stays identical. That is the app's design, and it is recorded per case.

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
| Future schema | `version: 3` with one file | Imported the text as a plain JSON file (`future-schema-version.json`) | Identical; one file added |
| Wrong entry type | `entries: "not-an-array"` | Imported the text as a plain JSON file (`wrong-entry-type.json`) | Identical; one file added |
| Cyclic parent loop | File A in folder B, folder B in file A | Repaired: `Loop` moved to the root, `loop.txt` stayed inside it | Identical; folder and file added |
| Name collision | Valid v2 export with `keep.py` and new code | Overwrote the current code and kept the old code as a version | Changed by design |

The last row changes the file on purpose. The old code was still present in
`keep.py` versions after the merge, so no text was lost.

## Findings

### 1. `importLibrary` has no schema guard of its own

`app/workspace-library.js:913`

```js
export function importLibrary(target, raw, {mode = 'replace'} = {}) {
  const incoming = normalizeLibrary(typeof raw === 'string' ? JSON.parse(raw) : raw);
  if (mode === 'replace') {
    target.entries = incoming.entries;
```

`normalizeLibrary` never checks the incoming `version` and turns a non-array
`entries` into an empty list. In replace mode that empties the target.

The only caller today, `app/projects.js:1196`, guards first:

```js
if (parsed?.version === 2 && Array.isArray(parsed.entries)) {
```

Any new caller (sync, extension, a future import screen) must repeat that
guard or it can wipe a library with `{"version":2,"entries":"x"}`. Risk:
**high for a future caller**, none through the current UI. Fix belongs to the
library owner, not FS08.

### 2. A newer or malformed backup becomes a plain JSON file

`app/projects.js:1223`

A file that fails the `version === 2 && Array.isArray(entries)` check is not
rejected. It falls through to:

```js
const json=createFile(library,{name:file.name,parentId:targetParentId||'root',language:'json',code:await file.text()});
```

The user gets the raw text as a file instead of “this backup is from a newer
version”. Data is preserved, but the reason is unclear. Risk: **medium**.

### 3. The import message is often replaced by “Saved locally”

`app/projects.js:1237` sets “Imported 1 item into the library.” Then
`renderAll()` / `mountActive()` runs `flushEditor()` (`app/projects.js:212`),
which calls `setStatus('Saved locally')`. In four of the six cases that later
message was the one visible when the check read the status, so the user sees no
confirmation of the import. The MutationObserver now records the first message
for evidence, but the screen still changes. Risk: **low**, no data loss.

`app/projects.js:212` is shared with the save path, so the fix belongs to the
Files surface owner.

## Node tests

`tests/damaged-exports.test.js` pins the module behavior without a browser:

- valid export round-trips;
- export strips Trash;
- truncated JSON throws before the target changes;
- a future schema is accepted by `importLibrary` (the documented gap above);
- `entries: "not-an-array"` normalizes to an empty library;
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
