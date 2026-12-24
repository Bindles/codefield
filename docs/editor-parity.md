# Editor parity and the unified editor

Date: 24 December 2026. Scope: CF-01 (audit editor parity) and CF-02 (one shared
editor integration) from `docs/mobile-voice-delivery-backlog.md`, plus the
lesson-loop gap found after the 23 December E-series work.

## One editor

Every Codefield workspace surface that edits code now mounts the same
component. The separate Iron UP lab page is a documented exception below.

- `src/editor.js` — the input layer: textarea, token highlight layer, gutter,
  undo/redo journal, completion, find/replace, error and trace line markers.
- `app/workspace-editor.js` — `createEditor(target, options)`: adds the
  surface plan, Editor tools (find, indent, format, auto-indent, format on
  Enter), method atlas, value explorer, docs peek, cells, save/download and the
  run/selection hooks.
- `editor.setDisabled(true|false)` was added to the shared API (`src/editor.js`)
  so any surface can lock the textarea while a run is in flight and restore it
  after. The lesson-loop Run tests flow uses it; the attribute is
  `aria-disabled` plus the native `disabled` property.

### Change: lesson-loop practice cards

Before this pass `app/lesson-loop.js` drew a second editor for auto-checked
practice items: its own textarea, gutter, highlight `<pre>` and Enter indent
handler. It looked similar to the shared editor but had no Editor tools,
find/replace, undo journal, format, completion, method explorer or value
preview, and it locked with `editor.disabled`.

Now each auto-checked card creates an empty `.lesson-loop-editor-host` inside
the same file-tab frame and mounts the shared editor lazily (the same
`import('./workspace-editor.js')` pattern as the Learn checkpoint editor, so
the Learn first paint keeps its small bundle). While the module loads the card
shows "Loading the Codefield editor…" and Run tests stays disabled. When the
module resolves, the loading note is removed, the shared editor mounts with:

- `language`: the item language (`python`, `javascript`, …)
- `surface: 'learn'`
- `value`: the item starter (or solution when no starter)
- `label`: `Your code for: <prompt>` (same wording as before)
- `tokenize`: `tokenizers[item.language]` from `app/languages.js`
- `autoIndent: true`

Run tests reads `editor.getValue()` and calls `editor.setDisabled(true)` while
the harness runs, then `editor.setDisabled(false)` when it returns. Destroying
the loop removes the shared editor. The unit tests inject a fake editor factory
through `mountLessonLoop(..., {createEditor})`; the browser check exercises the
real module, lock, unlock, run and result rows.

`app/lesson-loop.css` drops the hand-rolled gutter, highlight and textarea
rules; large-screen and phone heights are set on
`.lesson-loop .lesson-loop-editor-host .code-editor` (220 px desktop, 240 px at
≤600 px).

## Capability matrix

`createEditor` is the only code-editing component. "Tools" means the shared
Editor tools panel; Playground and Practice keep their own pane toolbar and
method/value panes instead of the inline details element, by surface plan.

| Surface | File | Mount | Plan highlights | Check |
| --- | --- | --- | --- | --- |
| Playground | `app/app.js` | `createEditor('#editor', …)` | workspace, tools bar, atlas, values, insights, cells, files | `tools/editor-unification-check.mjs`, VIEW01, VIEW02, FLOW04–06 |
| Learn checkpoint | `app/learn.js` | lazy `createEditor(editorHost, …)` | popout plan, completion, method card, value explorer | `tools/flow09-independent-practice-check.mjs`, `flow08-guided-retry-check.mjs` |
| Learn lesson-loop practice | `app/lesson-loop.js` | lazy `createEditor(host, …)` | `surface: 'learn'`, tools, gutter, highlight, lock on run | `tools/editor-unification-check.mjs`, `tests/lesson-loop.test.js` |
| Practice | `app/practice.js` | `createEditor('#practice-editor', …)` | practice plan, tools, completion, tests runner, trace | `tools/editor-unification-check.mjs`, `practice-*` checks |
| Notebook | `app/notebook.js` | `createEditor('#notebook-editor', …)` | notebook surface, saved drafts | shared import; learner-state tests cover drafts; no dedicated editor smoke check yet |
| Bug Hunt | `app/bug-hunt.js` | `createEditor(editorHost, …)` | bug-hunt surface, tokens, tests | `tests/bug-hunt.test.js` |
| Documentation Lab | `app/documentation-lab.js` | `createEditor('#editor', …)` | documentation surface, docs | `tools/editor-unification-check.mjs` |
| Ruby Trail | `app/ruby-trail.js` | `createEditor($('editor'), …)` | Ruby tokens, model tools | `tools/editor-unification-check.mjs` |
| Book Code Lab | `app/book-code-lab.js` | `state.tools.editor.createEditor(editorHost, …)` | book lab tools | `tests/book-code-lab-browser.check.mjs`, `tests/book-code-lab.test.js` |
| Web Lab / Projects / Algorithm / Language reference / Voice / Floating / Demo / Trace walkthrough / Example workbench / Studio / Scene Lab | `app/web-lab.js`, `app/projects.js`, `app/algorithm.js`, `app/language-reference.js`, `app/voice.js`, `app/floating.js`, `app/demo.js`, `app/trace-walkthrough.js`, `app/example-workbench.js`, `app/studio.js`, `app/scene-lab/lab.js`, `app/scene-lab/project.js` | all call shared `createEditor` | own surface option (`voice`, `documentation`, `book-lab`, …) | Voice is smoke-covered by `tools/editor-unification-check.mjs`; the others share the same import and have focused tests where present |
| Rustlings lab | shared editor inside the lab shell | shared `createEditor` | lab language pickers | `tests/rustlings-lab-browser.test.js` |

## Documented exception: Iron UP lab

`app/iron-engine/index.html` is the separate Iron UP compiler lab, reachable
from the Playground rail (UP lab) and Scene Lab. It is a standalone Iron page
with its own `site.js`, `workspace.css` and `../field.css`, not a Codefield
route. It still has three local textareas: `#draft` ("Editable program"), the
Debugger "Edit source" field and `#peer` ("Peer revision"). They do not load
the shared editor. Moving this lab onto `createEditor` or keeping it an
out-of-scope standalone demo is tracked as EDIT03 in `docs/WORKSPACE-KANBAN.md`;
until then, "one editor" claims cover Codefield workspace surfaces, not the
UP lab.

## Documented non-editor inputs

These are plain form textareas or data fixtures, not code-editing surfaces, and
stay native:

- `app/problem-maker.html` — authoring form. The statement and hints are
  prose, params/tests are JSON validated on submit, and starter/solution are
  short JavaScript strings saved into the authored problem library. The page
  keeps native textareas so the form remains a lightweight authoring tool with
  no workspace bundle. If authors start editing full programs here, move these
  two fields to `createEditor` and add `../src/editor.css` to the route.
- `app/content-pack-maker.html` `#pack-source` — a large JSON paste box, not
  code; validation parses JSON and previews the pack.
- `app/visualization.html` pattern template — a short string with `{1}`/`{2}`
  sockets, not a program.
- `app/offline.html` — standalone offline fallback page, documented exception
  from the app shell and its shared editor (works with no route bundle).
- Program/terminal inputs (`app/python-replay.js` stdin, `app/code-terminal.js`
  input, `app/sql-cell.js` and `app/typescript-preview.js` sample values) and
  prose/prompt fields (`coach-panel.js`, `brain.js`, `book-studio.js` prose and
  section editors, `learning-board.js` notes, `recall-deck.js` notes,
  `bug-hunt.js` diagnosis box, `ai-run-view.js` prompt) — text entry, not code
  editing.

## Reproduce

```bash
npm run build
CODEFIELD_PORT=8766 node server.js
node tools/editor-unification-check.mjs http://127.0.0.1:8766
node --test tests/lesson-loop.test.js
```

`editor-unification-check.mjs` currently uses fresh profiles at 390x844 and 1440x900.
It checks the lesson-loop shared editor (shared frame, gutter, highlight,
Editor tools, no legacy classes, starter value, usable size, no overflow), runs
the starter and the reference solution through the real Python harness, checks
the editor locks while tests run and unlocks after, checks the pass rows and
evidence status, then confirms Playground, Practice, Documentation Lab, Ruby
Trail and Voice each mount the shared editor with no unshared code textarea and
no console errors.
