# Folder import preview (FS10)

Card: **FS10 · Preview folder selection.** List exclusions, sizes and sensitive
paths before reading selected content, and support deselection.

Status: the Files page shows the preview before any file content is read. A real
browser run listed 6 entries, kept a sensitive file off by default, deselected
one file and imported only the chosen two.

## What the reader sees

The preview opens after the folder picker returns. It shows, for every entry:

| Column | Content |
| --- | --- |
| Checkbox | Only for files that can be imported. Sensitive files start unchecked; everything else starts checked. |
| Path | The path inside the chosen folder, for example `src/a.py`. |
| Size | The file size from the picker. Content is not read. |
| Reason | `Excluded folder`, `Unsupported type`, `Larger than 512 KB`, `Nested too deep`, `Outside the folder`, or `Sensitive name · off by default`. |

The summary line shows how many files are selected, the selected size, how many
were excluded and how many sensitive files were found. The confirm button names
the selected count and is disabled at zero or when the selection is over the
limit. The note under the list says that no file content is read until the
reader presses **Import selected**.

## Rules

- **Nothing is read before the confirm.** The preview uses `name`, `size` and
  `webkitRelativePath` only. `file.text()` runs inside `readProject` after the
  reader chooses.
- **Sensitive names start off.** `.env`, `.env.*`, `.npmrc`, `.netrc`,
  `.git-credentials`, `credentials*`, `secrets*`, `id_rsa` and the other SSH
  keys, `*.pem`, `*.key`, `*.p12`, `*.pfx`, `*.keystore`, `*.jks` and `wallet*`.
  A reader can tick one on purpose.
- **Excluded folders never appear as selectable.** `.git`, `.hg`, `.svn`,
  `.ssh`, `.aws`, `.venv`, `venv`, `node_modules`, `__pycache__`, `target`,
  `dist`, `.cache`, `build`, `coverage` and `vendor`.
- **Only supported text types.** The list covers the same extensions the
  importer already accepted: source, config, docs and queries.
- **Limits are shown, not hidden.** Each file over 512 KB is excluded. The
  selection is capped at 500 files and 2 MB; the summary turns red, says
  `Over the limit: deselect files`, and the confirm button is disabled.
- **Cancel changes nothing.** Closing the dialog with Cancel or Escape leaves
  the library and the editor untouched.
- **Only selected files are read.** `readProject(files, {selected})` skips every
  other index, so a deselected file is never opened.

## Files

| File | Change |
| --- | --- |
| `app/folder-import.js` | `classifyFolderEntry`, `previewProject`, `setIncluded`, `REASONS`, `FOLDER_LIMITS`; `readProject` accepts a selection. `addProject` is unchanged. |
| `app/projects.js` | The folder handler builds the preview, waits for the dialog, then reads only the chosen indexes. The old `confirm()` prompt is gone. |
| `app/projects.html` | The `#folder-preview` dialog, its list, summary, actions and a scoped style block. |
| `tools/folder-preview-check.mjs` | Real browser run at 1280×900 and 390×844. |
| `tests/folder-preview.test.js` | 8 Node tests for classification, defaults, limits, selection and reads. |
| `tools/check-files.mjs` | The existing regression check now clicks **Import selected** instead of relying on `confirm()`. |

## Run it

```bash
node --test tests/folder-preview.test.js
node tools/folder-preview-check.mjs
```

The browser check needs the app at `http://127.0.0.1:8765`. It writes
`.cache/qa/folder-preview.json` and exits 1 on any failure. Run
`node tools/build-routes.js` after editing the page or the module.

## Measured result

Run on 14 December 2026, Node v26.13.0, headless Microsoft Edge, 1280×900 and
390×844, `http://127.0.0.1:8765`.

Preview with six entries:

| Path | Default | Reason |
| --- | --- | --- |
| `README.md` | selected | |
| `src/a.py` | selected | |
| `.env` | off | Sensitive name · off by default |
| `node_modules/x.js` | not selectable | Excluded folder |
| `photo.png` | not selectable | Unsupported type |
| `notes.txt` | selected | |

Summary: `3 of 4 files selected · 22 B · 2 excluded · 1 sensitive`.

After unticking `README.md`: `2 of 4 files selected · 13 B · 2 excluded · 1
sensitive`, and the button read **Import 2 selected**. After the import the
stored library gained `a.py` and `notes.txt` only. `.env`, `x.js`, `photo.png`
and the deselected `README.md` were not stored.

Phone view at 390×844: the dialog was 348 px wide, 572 px tall, inside the
viewport, and the page had no horizontal scroll (`scrollWidth` 380).

The existing Files regression check passes again after its update:

```
Files passed import, find, pin, trash, restore, immediate duplicate, reload,
compact search and nine viewport checks.
```

## Limits

- The OS directory picker cannot be automated. The check creates real `File`
  objects, gives them a `webkitRelativePath` and calls the same `onchange`
  handler the picker calls. The preview, dialog, import and storage are real;
  the picker itself is not.
- Sensitive detection uses names, not content. A secret inside `notes.txt` is
  not flagged.
- One browser (Edge), two viewports. Firefox, Safari, a physical device, 200%
  zoom and a screen reader are not covered here.
- A folder with hundreds of rows is scrollable but not virtualized; the 500-file
  cap keeps the list bounded.
- The export side is unchanged. Trash stays excluded from exports.
