# Layout master plan

The app has five explicit layout tiers. Each tier is a separate composition, not
one fluid grid squeezed smaller. Every tier keeps at least two useful things in
view: the current item and the method explorer / runner (or the closest
equivalent for that surface).

| Tier | Width | Shape | What stays visible |
| --- | --- | --- | --- |
| Cinema | ≥1440px | 3 columns | current item · editor · method explorer / runner |
| Desktop | 1200–1439px | 3 columns, compact | current item · editor · method explorer / runner |
| Medium | 900–1199px | 3 columns, secondary browser becomes a drawer | current item · editor · method explorer / runner |
| Small | 600–899px | 2 columns | current item · editor + runner (runner stacked under the editor) |
| Phone | <600px | 1 column, stacked | editor · active insight or runner; methods below; current item is a drawer/tab |

## Surface mapping

### Playground
- Cinema / Desktop: editor + insights | methods | live result / Atlas.
- Medium: editor | methods | live result / Atlas. Code map is a 42px strip.
- Small: editor | methods over live result. Code map and insights are hidden
  so the working surfaces keep their height.
- Phone: editor on top; Code Insights (X-Ray, Terminal, and the other views)
  underneath; methods and live result below that. Code map is hidden. The
  editor and the active insight view stay together on the first screen.
  Phone acceptance and native-feel work are governed by
  [phone-polish-spec.md](./phone-polish-spec.md).

### Practice / LeetCode
- Cinema / Desktop: problem browser | statement | editor + result rail.
- Medium: statement | editor | result rail. The problem browser is a drawer.
- Small: statement | editor + result rail (stacked). The problem browser is a
  drawer.
- Phone: editor on top; result rail underneath. The statement is a Study tab.

### Learning Paths
- Cinema / Desktop: path browser | path content | next-step / progress rail.
- Medium: path content | lesson list | next-step rail. The path browser is a
  drawer.
- Small: path content | next-step rail. The lesson list is a drawer.
- Phone: path content on top; next-step rail underneath. The lesson list is a
  drawer.

### Books
- Cinema / Desktop: chapter rail | chapter | Code Lab / runner.
- Medium: chapter | editor + run | explore. The chapter rail is a drawer.
- Small: chapter | editor + run (stacked). The chapter rail is a drawer.
- Phone: editor + run on top; explore underneath. The chapter context is a
  drawer. Opening a book hides the marketing masthead so the current chapter
  and the fixed runner rail start in view.

## Rules
- A tier must not rely on `display:none` for the editor, the method explorer, or
  the runner. Those are the two guaranteed surfaces.
- Secondary chrome (browsers, code maps, insights, chapter rails) collapses into
  a drawer or a short strip first.
- Method names wrap in the expanded method dialog. They never ellipsize there.
- A manual Run must not flash the Run tab. The Run tab is opened by the learner
  or by a failure path that needs the run history; a successful fast run stays
  on Auto-run.
- Hovering a completion suggestion previews that method immediately.

## Shared workspace frame and pane rules

The shared contract lives in `app/workspace-shell.css` inside `@layer field`.
Learn, Practice, Playground and the other resizable routes load it after
`field.css`. It defines one set of tokens and classes:

- Tokens: `--ws-header-h`, `--ws-pane-radius`, `--ws-pane-border`,
  `--ws-pane-border-w`, `--ws-pane-top-w`, `--ws-pane-position`,
  `--ws-pane-bg`, `--ws-pane-color`, `--ws-pane-shadow`, `--ws-pane-divider-w`,
  `--ws-pane-head-h`, `--ws-pane-head-pad`, `--ws-pane-head-gap`,
  `--ws-pane-head-bg`, `--ws-bottom-h`, `--ws-bottom-bg` and `--ws-switch-h`.
- Structure: `.ws-app-header`, `.ws-main`, `.ws-frame` and `.ws-pane-grid`.
- Panes: `.ws-pane`, `.ws-pane--flush`, `.ws-pane--inset`, `.ws-pane-head` and
  `.ws-pane-body`. A pane keeps one border, radius, background and top edge;
  `--ws-pane-edge` sets its subject color. `.ws-pane--flush` removes the pane's
  own border, radius and shadow inside one joined frame; `--ws-pane-divider-w`
  draws the right divider between joined panes. `.ws-pane--inset` makes a 9 px
  nested code or result card with a 1 px border, inset background and muted
  text, and resets inherited surface tokens. A zero-specificity nested-pane
  reset stops a plain pane inside another pane from inheriting its parent's
  border, radius, position, edge or background tokens. A pane header is one
  fixed row. A pane body owns the remaining height and its own scroll.
- Controls: `.ws-pane-switch` is the shared two-state switch. Its buttons use
  `aria-pressed`, and the frame records `data-ws-view="split|single"`.
- Bottom row: `.ws-bottom-row` is the shared status or utility strip at the
  foot of a frame or pane.
- Dock: `.ws-dock` is the shared Help and Terminal dock. `app/workspace-dock.js`
  fills each page's `[data-ws-dock]` host, loads Brain and the Terminal when
  needed, and keeps the controls available in split and single-pane layouts.
  On Learn and Practice the floating Terminal sits above the dock, so the dock
  buttons stay usable while it is open.
- Splitter: `.pane-grip.ws-splitter` is mounted by `app/pane-widths.js`. The
  splitter rules moved out of `field.css` into the shared sheet, so every
  resizable workspace uses the same handle.

The shared header row defaults to 48 px, with 40 px below 1100 px and 36 px
below 760 px. The bottom row uses a 40 px minimum height. Compact and phone
layers can still hide a pane header or bottom row, override a height for a
specific surface, or let wrapped compact content grow past 40 px.

### Current adoption

- **Playground** uses the full frame. Its static shell and runtime hooks mark the
  app header, main, workspace, pane grid, panes (code map, editor, methods,
  visualizer, insights), pane headers (editor bar, method explorer head, result
  tabs), pane bodies (editor, method dock, live result body), the Write/Explore
  switch and the editor bottom row. `field-playground.css` uses the shared pane
  header token for the result row and shared pane edge colors. The Playground
  switch styles no longer live in `workspace-bootstrap.css` or
  `field-playground.css`. The shared Help/Terminal dock is pinned to the
  workspace foot, starts to the right of the sticky rail from 1100 px, and stays
  visible in Write single-pane mode. Terminal opens the Code insights Terminal
  tab and leaves Write when needed.
- **Learn and Practice** use the shared app header, main marker, splitter,
  Help/Terminal dock and pane rules. Learn marks its shell `.ws-frame`, its
  lesson and workbench panes `.ws-pane.ws-pane--flush`, both headers
  `.ws-pane-head` and both bodies `.ws-pane-body`; the outer `.learn-shell`
  frame stays page-owned. `learn-redesign.css` sets the 58 px header token on
  the header selectors (50 px in short landscape), with the <=540 px lesson and
  <=470 px workbench padding and gap tokens and the 14 px dialog header token.
  In split mode it sets `--ws-pane-divider-w: 1px` on the lesson pane so the
  shared border token draws the divider. Practice marks `.problem-main` as
  `.ws-frame`, marks the problem browser, statement and workbench `.ws-pane`,
  and marks `.statement-body` `.ws-pane-body`. `practice.js` adds
  `.ws-pane-grid` to `.practice-display`, `.ws-pane` to the result rail, and
  `.ws-pane.ws-pane--inset` to the code pad column and every result pane at
  creation. `practice-workspace.css` sets `--ws-pane-position` tokens for the
  problem browser and responsive sticky/static roles; `field-study.css` sets
  `--ws-pane-edge` for the mint problem browser, lilac statement, orange
  workbench, blue result rail and lilac tests view. The active page and field
  sheets drop the moved pane surface, inset, radius and accent border
  declarations. Older `signature.css` and `modern.css` Practice theme rules
  still carry overridden pane values behind the shared field layer; they do not
  win against the shared rules and remain for a later cleanup.
  Learn places the dock in its frame footer: alone in the 40 px split row, and
  beside the Lesson/Code switch in one row in single-pane mode. Practice places
  the inline dock in the fixed bottom status strip, which stays visible on the
  library and briefing pages (with the Search tab only when the rail is
  collapsed), in Focus code and on the phone Study/Code tabs. Problem controls
  stay hidden until a problem is open. The content slice moved the remaining
  page content rules out of `shell.css` (and Playground content out of
  `modern.css` and `signature.css`): Learn content lives in
  `learn-redesign.css`, Practice content in `practice-workspace.css`, and
  Playground content in `playground-workspace.css`. The shared Learn path
  picker dialog and track list live in `app/learn-path-picker.css`.
- **Projects and Language Reference** load the shared sheet for the shared
  splitter rule.

Other routes keep the legacy floating Brain and Terminal launchers in
`app/unified-nav.js`; Learn, Practice and Playground do not mount those
launchers because the shared dock owns both controls.

Learn, Practice and Playground all use the shared pane hooks. Their outer page
frames and content layouts stay with their page sheets; the shared sheet owns
the pane surface, pane header and pane body rules.

## Learn and Practice pane adoption (21 December 2026)

- `app/workspace-shell.css` now consumes `--ws-pane-border-w`,
  `--ws-pane-top-w`, `--ws-pane-position`, `--ws-pane-color`, `--ws-pane-shadow`
  and `--ws-pane-divider-w` in the base pane rules. `.ws-pane--flush` removes
  the pane's own border, radius and shadow and resets divider width to 0.
  `.ws-pane--inset` sets a 9 px card with a 1 px border, inset background,
  muted text, the normal border edge and relative position, and resets every
  inherited surface token. A zero-specificity nested-pane reset returns any
  plain pane inside another pane to the base surface, so page accents and
  responsive roles still win.
- Learn pane surfaces, headers and bodies now use the shared classes. The
  lesson header padding and gap tokens cover the <=540 px container, the
  workbench header tokens cover the <=470 px container, the expanded dialog
  restores the 16 px/14 px header padding, and short landscape headers use
  50 px through `--ws-pane-head-h`. The split divider keeps its 1 px width and
  exact pane geometry through `--ws-pane-divider-w`.
- Practice pane surfaces use the shared classes and accent tokens. The problem
  browser keeps its sticky/static roles through `--ws-pane-position`. The
  result rail, code pad column and all result panes get their classes at
  creation, including the Atlas and Values panes. The dead phone statement
  surface and redundant relative-position token block were removed. The field
  theme keeps only layout and accent tokens, not duplicate pane borders, radii
  or backgrounds.
- Checks on the final tree: `npm run build` exited 0 (30 route entries, 427 JS
  files, 12,767 KiB; 33 CSS files, 5,274 KiB). A direct computed-style probe
  matched the pre-change baseline for all 18 scenarios (8 Learn and 10 Practice
  states across 1440, 1024, 820, 700, 390, landscape, dialog, library, focus
  and study views). Before/after screenshots gave 12 exact pixel matches; the
  other 6 differed by at most 135 pixels with a channel delta of at most 2. An
  earlier capture of the animated Run button showed 539 changed pixels with a
  channel delta of 81, and a repeated capture matched the previous one on that
  screen, so it was animation capture noise. Visual inspection showed no
  layout change. Focused unit tests passed 88 of 88, and an extra run of
  `ui-history.test.js`, `practice-harness.test.js` and
  `learn-first-paint-browser.test.js` passed 14 of 14 (92 distinct tests;
  `practice-harness.test.js` ran in both); `tests/workspace-frame.test.js`
  passed 12 of 12. `tools/check-workspace-layout.mjs` passed the new
  Learn/Practice shared pane checks at 1440 and 390 px, all drag/reload/reset
  checks and the reference search checks, then stopped at the existing
  Playground phone toolbar assertion (`Toolbar clipped at 390`). No full unit
  suite, physical device, screen reader or manual phone pass was run.

## Shared header entries and Learn path picker (21 December 2026)

Every unified header now carries one Search entry from `app/global-entries.js`.
Other pages also carry one Paths entry that opens the shared Learn path picker
from `app/learn-path-picker.js`; Learn uses its own `#path-open` button for the
same dialog. The Delivery board, Project map, Phase One demo, Second display,
How it works and Blog pages load the same module from `tools/route-catalog.js`
and mount the entries in their existing header controls, using
`app/global-entries.css` for the standalone header skin. The Paths and Search
dialogs load on demand. `Ctrl+K` or `Cmd+K` opens global search on all of these
routes; `Ctrl+Shift+K` remains the Library shortcut. The search entry shows its
`Ctrl K` hint on wide screens and hides it below 1360 px. Below 700 px the Paths
and Search labels collapse to icons; on board pages the entries move beside the
brand and the nav wraps below. On the How it works and Blog site headers the
entries sit in the site link row and wrap with it into two rows at 390 px.

The path picker keeps the existing `#path-modal` layout at `min(900px, 94vw)` on
desktop and a `6px` inset full-height sheet on phones. It recovers the current
lesson from URL handoff, tab session or Learn progress on every page, and
Practice's own guided-path close button uses `guided-path-close` so its id is
unique. The global search dialog uses `min(760px, 94vw)` on desktop with
category chips, grouped results and a scrollable result list; each group shows
8 results with a `Show N more` button for the next 20. On phones it uses the
same `6px` inset sheet so results and the close button stay inside the viewport.
The results listbox holds one labelled group per category, and Show more
controls sit in a separate bar outside the listbox. Its input is a combobox
tied to the results listbox with `aria-activedescendant`; `Esc` clears a query
but keeps the selected category, then closes on the next press. A failed
problem catalog fetch retries on the next open. Learn's Search quick link
reuses its live path picker. Neither dialog is part of the shell pane frame.
`app/learn-path-picker.css`, `app/global-search.css` and
`app/global-entries.css` are loaded by their modules through
`app/lazy-stylesheet.js` (the first two on demand, the entry skin on standalone
headers), not by page route CSS.
