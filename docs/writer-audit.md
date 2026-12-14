# Writer audit — FS05

Card: **FS05 · Audit every writer**. Trace Playground, Practice and Files saves plus the extension round trip. Flag false success paths.

Status: audit complete on 14 December 2026. Fixes belong to **FS06** (atomic concurrent saves) and the surface owners. This report changes no app code.

## Method

1. `node tools/audit-writers.mjs` scans every JavaScript source file under `app/` and the LeetCode extension for `setItem`, IndexedDB `put`/`add`/`delete`, and calls that drop a known boolean result.
2. Every flagged write was then read by hand, with its caller, its catch block and the text it puts on screen. The table below records what the code does, not what it intends.
3. Findings are ranked by the chance that a learner loses work without being told.

Snapshot: branch `codex/iron-core`. 111 findings in 414 source files. 46 findings sit on the audited surfaces: Playground 14, Practice 16, Settings 6, Voice 4, Files library 2, Extension 3, Algorithm Studio 1. The table also checks the call sites in `projects.js`, `file-manager.js`, `playground-problem.js` and the extension mirror, which call `saveLibrary` instead of writing directly.

Line numbers come from this run. Re-run the tool after edits; the report at `.cache/qa/writers.json` is the current list.

## False success paths, ranked

### 1. Practice says "Draft saved" before the write, and the write hides failures

`app/practice.js:1786-1787`

```js
mountEditor.saveTimer = setTimeout(() => { saveStore(); mirrorDraft(draftLanguage, value, draftProblem); }, 250);
$('#draft-status').textContent = 'Draft saved';
```

`saveStore()` is the only persistence for Practice drafts, attempts and solutions (`app/practice.js:73-77`):

```js
const saveStore = () => {
  try {
    localStorage.setItem(storageKey, JSON.stringify(store));
  } catch {}
};
```

The label appears 250 ms before the write. If the write throws `QuotaExceededError`, the catch discards it and the label stays. A reload then restores the older draft, or no draft. Risk: **high**.

### 2. Playground save drops the draft result, then calls it saved

`app/app.js:377-388`

```js
function save(){
 try{
  localStorage.setItem(storageKey,JSON.stringify(state));
  persistDraft();
  $('#save-status').textContent='Saved locally';
  return true;
 }catch{
  $('#save-status').textContent='Local save unavailable';
  return false;
 }
}
```

`persistDraft()` catches its own failure and returns `false` (`app/app.js:370-376`). It never throws, so the outer catch cannot see it. The screen says `Saved locally` while the small draft key is stale.

The stale key matters because load order prefers the draft (`app/app.js:96-102`):

```js
const draft=JSON.parse(localStorage.getItem(draftKey));
if(draft && content[draft.language] && typeof draft.code==='string'){
 state.code[draft.language]=draft.code;
```

On the next visit the older draft overwrites the newer code that `storageKey` did save. `scheduleSave()` shows the right message (`Draft saved` / `Draft not saved`, line 394-395), so only the path through `save()` is wrong. Risk: **high** for the edit made between the last successful draft write and the save.

### 3. Files manual version overwrites its own failure message

`app/projects.js:1324-1333`

```js
saveVersion(library, file.id, 'Manual save');
persist();
renderVersions();
renderTree();
setSaveState('Saved locally');
setStatus('Saved a version in history.', 'success');
```

`persist()` sets `setSaveState('Not saved')` and an error status when `saveLibrary` returns false (`app/projects.js:178-182`). Lines 1332-1333 replace both with success. The version exists only in memory. Risk: **high**: the version entry is the thing the button exists to create.

### 4. Extension says "Saved to Files" when the library write returned false

`leetcode-extension/panel.js:416-423`

```js
const library=loadLibrary();
const saved=saveProblemCode(library,workspaceProblem(),language,editor.getValue(),{kind:'solution',label:'LeetCode save',createVersion:true});
saveLibrary(library);
notice('Saved to Files: '+(saved.file.problem?.title || problem?.title || context.slug)+' · '+languages[language]+'.');
```

`saveLibrary` returns `false` on quota, on an unreadable store and on a stale revision; it does not throw (`app/workspace-library.js:387-406`). The result is dropped and the notice claims success. Risk: **medium-high**. The LeetCode page keeps its own draft key, so the code survives in one place, but the Files copy and version history are missing.

### 5. Mirror writes fail with no signal

Three surfaces copy work into the Files library inside `try { ... } catch {}`:

- `app/practice.js:750-759` — `mirrorDraft` and `mirrorSolution` drop `saveLibrary`'s result.
- `leetcode-extension/panel.js:41-44` — the same mirror, every 500 ms after typing.
- `app/playground-problem.js:29` — the problem draft mirror.

Each surface says its own save worked, which is true for that surface. Files can hold an older copy indefinitely. Risk: **medium**. This is a divergence bug, not a loss of the only copy.

### 6. Silent settings writes

`app/appearance.js:37,39,103`, `app/pane-widths.js:34`, `app/collapsible-tab.js:49`, `app/motion-mode.js:67`, `app/app.js:1960,2060,2064,2150`, `app/practice.js:160,184,208,235,586,1165,2490,2876,3173`. Empty catches, no claim of persistence. Risk: **low**. The setting resets on reload and nobody is told.

## Writer table

Verdicts: **PASS** = failure is visible or returned to a caller that acts on it. **SILENT** = guarded, catch discards the error. **FALSE-SUCCESS** = code claims success it cannot know. **IGNORED** = a boolean result is dropped. Pass rows are kept so the next audit can see what was checked.

### Playground

| Writer | Storage | Failure handling | Claim | Verdict |
|---|---|---|---|---|
| `app/app.js:373` `persistDraft` | `codefield.workspace.v2.draft` | catch returns `false` | `Draft saved` / `Draft not saved` from `scheduleSave` | PASS |
| `app/app.js:380` `save` | `codefield.workspace.v2` | catch sets `Local save unavailable`, returns `false` | correct | PASS |
| `app/app.js:381` `persistDraft()` call | same draft key | result dropped inside `save()` | `Saved locally` | **FALSE-SUCCESS** |
| `app/app.js:400` `flushDraft` | same draft key | result dropped on `pagehide` | none (page is leaving) | SILENT |
| `app/app.js:1133` docs popup payload | `codefield.docs.window.*` | catch returns `null`, popup is not opened | none | PASS |
| `app/app.js:1960` live preview | `codefield.playground.autorun` | empty catch | none | SILENT |
| `app/app.js:2060,2064` toggles | `codefield.autoindent`, `codefield.formatonenter` | empty catch | none | SILENT |
| `app/app.js:2131` backup import | every allowed `codefield.*` key | outer try/catch prints the error | error text | PASS |
| `app/app.js:2150` free play | `codefield.playground.freeplay` | empty catch | none | SILENT |
| `app/workspace-editor.js:370,371` | same two toggles | empty catch | none | SILENT |
| `app/playground-problem.js:86` | problem draft keys | catch puts `Could not save this draft` in the output | correct | PASS |
| `app/playground-problem.js:29` mirror | `codefield.workspace.library.v2` | empty catch, `saveLibrary` result dropped | none | SILENT |
| `app/algorithm.js:137` | `codefield.algorithm.v1` | guarded, handled | n/a | PASS |

### Practice

| Writer | Storage | Failure handling | Claim | Verdict |
|---|---|---|---|---|
| `app/practice.js:75` `saveStore` | `codefield.practice.v1[.room.*]` | empty catch | none here; callers claim | SILENT |
| `app/practice.js:1786-1787` autosave | same | label set before the 250 ms timer | `Draft saved` | **FALSE-SUCCESS** |
| `app/practice.js:160` last problem | `codefield.practice.last.v1` | empty catch | none | SILENT |
| `app/practice.js:184` sprint | `codefield.practice.sprint.v1` | empty catch | none | SILENT |
| `app/practice.js:208` path | `codefield.path` | empty catch | none | SILENT |
| `app/practice.js:235` custom path | `codefield.practice.customPath.v1` | empty catch | none | SILENT |
| `app/practice.js:552` insights | `codefield.practice.insights` | guarded, read back | none | PASS |
| `app/practice.js:586` rail | `codefield.practice.problem-rail.v1` | empty catch | none | SILENT |
| `app/practice.js:1165` visited | `codefield.practice.visited.v1` | empty catch | none | SILENT |
| `app/practice.js:2490` strict mode | `codefield.practice.strict.v1` | empty catch | none | SILENT |
| `app/practice.js:2794` trace toggle | `codefield.trace.enabled` | guarded, read back | none | PASS |
| `app/practice.js:2804` open in Playground | `codefield.practice.v1` | catch cancels navigation and toasts | `Could not save the draft` | PASS |
| `app/practice.js:2855` save approach | `codefield.practice.v1` | catch rolls back the array and toasts | `Could not save` | PASS |
| `app/practice.js:2876` recent searches | `codefield.practice.recent-searches.v1` | empty catch | none | SILENT |
| `app/practice.js:3173` beginner mode | `codefield.beginner.mode` | guarded, read back | none | PASS |
| `app/practice.js:750-759` mirrors | `codefield.workspace.library.v2` | empty catch, result dropped | own surface only | SILENT |

### Files and library

| Writer | Storage | Failure handling | Claim | Verdict |
|---|---|---|---|---|
| `app/workspace-library.js:399` `saveLibrary` | `codefield.workspace.library.v2` | revision compare, quota catch, failure message, returns `false` | caller decides | PASS |
| `app/workspace-library.js:378` migration save | same | result dropped during `loadLibrary` | none | SILENT |
| `app/workspace-library.js:872` `saveNamedFile` | same | throws `saveFailure(library)` | caller decides | PASS |
| `app/projects.js:178` `persist` | same | sets `Not saved` + error status | correct | PASS |
| `app/projects.js:1328-1333` manual version | same | success text overwrites the failure | `Saved locally`, `Saved a version in history.` | **FALSE-SUCCESS** |
| `app/file-manager.js:86` `persist` | same | sets the failure text | correct | PASS |
| `app/voice.js:264` "save file" | same | `saveNamedFile` throws; catch reports | `Saved <name>.` / `Could not access saved files` | PASS (message is vague) |

### Extension round trip

| Writer | Storage | Failure handling | Claim | Verdict |
|---|---|---|---|---|
| `leetcode-extension/panel.js:52` `save` | `codefield.<slug>.<language>`, `codefield.language.<slug>` | catch shows `Browser storage is full. Save a copy with Download.` | correct | PASS |
| `leetcode-extension/panel.js:43` mirror | `codefield.workspace.library.v2` | empty catch, result dropped | none | SILENT |
| `leetcode-extension/panel.js:421` save file | same | `saveLibrary` result dropped | `Saved to Files: …` | **FALSE-SUCCESS** |

## How to run the audit

```text
node tools/audit-writers.mjs          # prints the summary, writes .cache/qa/writers.json
node --test tests/audit-writers.test.js
```

`AUDIT_STRICT=1 node tools/audit-writers.mjs` exits 1 when a `FALSE-SUCCESS` remains. Do not add that flag to CI until the three paths above are fixed.

The detector skips generated route chunks (`app/route-*`, `*.bundle.js`), `app/pdf.worker.mjs` and the minified `app/iron-engine/core.js`.

## Limits

- **Static only.** No quota was filled to watch a real browser throw. The verdicts rest on control flow that is visible in the source. FS06 should add the quota fixture.
- **Heuristic parsing.** Strings, comments, template literals and regular expressions are masked before matching. A write inside `${...}` or a generated file can be missed.
- **One claim is not detected by the tool.** The Practice autosave label is 700+ characters after the write call, so it was found by reading the caller, not by the scanner.
- **Session storage and the book IndexedDB store** are outside this card. `app/book-store.js:64,93` is unprotected against quota failures and should join FS06's scope.
- **Extension live page not exercised.** The extension runs inside leetcode.com; this audit reads its source only.
