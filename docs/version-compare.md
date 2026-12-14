# Compare version history (FS12)

Card: **FS12 — Compare version history.** Diff renamed Unicode files, restore
one snapshot, and undo that restore.

Status: delivered on 14 December 2026. The Files version panel has **Compare**
next to **Restore**.

## Compare

**Compare** opens a dialog with the saved version on the left and the current
code on the right.

- The summary counts added and removed lines.
- A rename is named: `Renamed from “résumé.py”`. Version snapshots now store the
  file name at save time. Names compare after Unicode NFC normalization, so a
  composed and a decomposed `é` are the same name.
- Line numbers are 1-based. Added lines show the current number; removed lines
  show the saved number.
- A large diff keeps each changed line and two lines of context. It shows at
  most 400 lines and marks the gap with `…`.
- The diff is plain text. It uses `textContent`, never markup.

The diff engine is `app/version-diff.js`: a line LCS after trimming the common
prefix and suffix. If the middle block would need more than 1,000,000 matrix
cells, it shows the old block as removed and the new block as added.

## Restore and undo

**Restore** keeps the current code as a version named `Before restore`, then
loads the saved version. The panel then shows **Undo restore** above the list.
That action restores the `Before restore` snapshot. It is a normal restore, so
it keeps its own safety version too.

## Check

```bash
node --test tests/version-diff.test.js tests/workspace-library.test.js
node tools/version-compare-check.mjs
```

The browser check seeds a library with `résumé-🧪.py`. It compares a version
saved under the old name `résumé.py`, reads the added and removed lines, checks
a `café 🧪` line is intact, fits the dialog at 390 px, restores the old code,
and clicks **Undo restore**.

Result on 14 December 2026, headless Edge 159.0.4402.55: **14/14 checks, 0
console errors**, plus 12 diff tests and the storage name test. Evidence is in
`.cache/qa/version-compare.json`.

## Limits

- The diff is line-level. A one-character edit shows the whole line as removed
  and added.
- Versions saved before this change have no stored name, so they show no rename
  note. Their diff still works.
- The dialog shows at most 400 lines from a large diff.
- Restore changes the current code. It does not change the file name; a rename
  is a separate action with its own history.
