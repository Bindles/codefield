# Batch file selection and moves (FS11)

Card: **FS11 — Manage groups of files.** Keyboard range select, move, undo and
restore a mixed set with collisions.

Status: delivered on 14 December 2026. The Files tree keeps a selection group,
and **Move** acts on the whole group. The card's restore step is **Undo move**:
it puts the last batch back where it was. A group restore from Trash is not
part of this card.

## Select

- A plain click selects one item and opens a file, or folds a folder.
- **Shift+click** selects the range from the anchor to the target.
- **Ctrl+click** or **Cmd+click** adds or removes one item.
- **Shift+ArrowUp** and **Shift+ArrowDown** extend the range from the keyboard.
- **Ctrl+A** selects every visible row. **Escape** returns to one item.
- Selected rows carry `aria-selected="true"` and `is-selected`. The Move button
  shows the count, for example `Move (3)`.

## Move a mixed set

A selected folder carries its children. A child that is also selected is
skipped, so it is never moved twice. A folder cannot move inside itself or a
descendant. An item already in the target is skipped.

Name collisions keep both items. The mover gets the library's usual numeric
suffix, for example `a.txt` becomes `a-2.txt` in a folder that already has
`a.txt`. The status line reports the count and the collisions.

**Undo move** puts every moved item back to its original folder and name. If the
old name is taken by then, the restore keeps the numeric suffix. One undo is
kept; a later batch replaces it.

The rules are in `app/file-batch.js`; the tree and the dialog are in
`app/projects.js`.

## Check

```bash
node --test tests/file-batch.test.js
node tools/files-batch-check.mjs
```

The browser check seeds a library with `a.txt`, `b.txt`, a `Target` folder that
already holds `a.txt`, and a `Group` folder with one child. It selects `a.txt`
and `b.txt` with Shift+ArrowDown, moves both, reads the collision, and undoes
the move. Then it selects `Group` and its child with Ctrl+click and proves the
child travels with the folder.

Result on 14 December 2026, headless Edge 159.0.4402.55: **17/17 checks, 0
console errors**, and 9 engine tests. Evidence is in `.cache/qa/files-batch.json`.

## Limits

- The selection is the visible tree. A search result that is not a row cannot
  join a range.
- Only Move uses the group today. Rename, Duplicate and Delete stay single-item.
- One undo is kept. It restores the last batch, not a longer history.
- A collision is renamed, never overwritten. The suffix is part of the name and
  appears in links.
