# FLOW05 · Consistent controls across Learn, Playground and Practice

Card: `FLOW05` (owner `buffy-flow05`). Scope: one set of shared controls for
help, running code and revealing results on the three first-session workspaces,
plus task, language and draft preservation when the shared navigation switches
between them.

## Outcome

Every workspace now shows the same four controls in the same order in its
`[data-ws-dock]` row:

| Order | Action | Visible label / accessible name | Icon | Data attribute |
| --- | --- | --- | --- | --- |
| 1 | Help | `Help` | `✦` | `data-ws-dock-action="help"` |
| 2 | Run | `Run` | `▶` | `data-ws-dock-action="run"` |
| 3 | Results | `Results` | `▤` | `data-ws-dock-action="results"` |
| 4 | Terminal | `Terminal` | `>_` | `data-ws-dock-action="terminal"` |

- **Help** opens the Brain menu on every surface.
- **Run** runs the current task: Playground executes the editor code; Learn
  opens the Code view when needed and runs the checkpoint; Practice opens the
  Code stage and runs the published examples.
- **Results** reveals and scrolls to the current output/results area:
  Playground selects the Run pane and output tab; Learn opens Code and reveals
  the checkpoint output/replay; Practice selects the results pane and brings
  the result rail into view.
- **Terminal** keeps its previous behavior on all three surfaces.
- All four are native buttons with visible labels, icons, `aria-label`s,
  tooltips and keyboard activation (Enter/Space; existing Alt + / and Ctrl + `
  shortcuts stay in place).

`app/workspace-dock.js` exports the single `DOCK_ACTIONS` contract. It calls a
page hook at `window.codefieldWorkspaceActions.{run,results}` when the page has
registered one, and falls back to visible page run buttons / result regions
before hydration. Each page registers only its own actions:

- `app/app.js`: `run` calls `execute()`; `results` calls `revealRailPane('run')`,
  `playgroundStage.showOutput({reveal:false})` and scrolls/focuses the visible
  output.
- `app/learn.js`: `run` opens Code and clicks the checkpoint's run button,
  waiting briefly while the editor mounts; `results` opens Code and brings
  `.learning-output` into view.
- `app/practice.js`: `run` opens the Code stage and clicks `#test-run`;
  `results` opens the Code stage and selects the results pane, then scrolls and
  focuses it.

## Before and after

Before this slice:

- The shared dock had only **Help** and **Terminal**; Learn, Playground and
  Practice exposed different Run/Results affordances with different labels and
  placement.
- Learn and Practice did not register a shared run/results action. Learn's
  checkpoint run could stay hidden behind the phone reading tab, and Practice's
  results sat behind a separate tab/location.
- The shared nav used fixed default hrefs (`./learn.html`,
  `./problems-v2.html?mode=problem`, `./index.html`). A learner returning to a
  workspace could lose the current lesson/problem unless other session state
  happened to restore it, and Practice did not keep its selected language in
  its URL.
- Practice draft saves were debounced; navigating during the debounce window
  could miss the last edit, and Learn had no pagehide flush for its deferred
  checkpoint draft.

After this slice:

- One dock contract drives Help, Run, Results and Terminal on all three
  workspaces. At widths up to 600 px the decorative "Workspace tools" label is
  hidden and button spacing shrinks; all four controls remain visible with
  their labels and accessible names. At <=359 px the existing Practice strip
  rule hides decorative text while the accessible names remain.
- `app/navigation-model.js` adds a small, validated return-URL store under
  `codefield.workspace.return.v1` (primary workspace pages only, relative
  `.html` URLs only, max 1200 characters, no control characters or encoded
  controls). Shared nav links (`unified-nav.js`, primary rail and More menu)
  use the remembered URL for Learn, Practice and Playground; other
  destinations keep their defaults.
- On any shared-header link click, the nav dispatches `cf:flush-drafts` before
  navigation and stores the current workspace location. App, Learn and
  Practice flush drafts on that event and on pagehide/visibility change.
- Learn stores its lesson + language URL after each `openLesson`; Practice
  stores the problem slug + language in its URL and return context whenever a
  problem loads or its language changes. Playground's existing draft key
  already stores its selected language and code; its `save()` also refreshes
  the return context. Returning restores the task, language and draft.

## Contract details

- `window.codefieldWorkspaceActions.run()` returns `true` when it starts the
  page's run, `false` when the page cannot run yet. `results()` returns `true`
  when it reveals a target. The dock handles absent/erroring hooks without
  throwing.
- `DOCK_ACTIONS` is frozen and ordered Help, Run, Results, Terminal; labels and
  `aria-label`s are identical on every surface.
- `rememberWorkspaceLocation(storage, location)` accepts only primary
  workspace pages (`index.html`, `learn.html`, `practice.html`,
  `problems-v2.html` and the aliases listed in `PRIMARY_GROUPS`), strips the
  hash, and rejects absolute URLs, `javascript:` URLs and percent-encoded
  control characters.
- `workspaceHrefFor(group, storage)` returns the saved task URL for a primary
  group if valid, otherwise the group's default href. Existing exported
  `PRIMARY_GROUPS` constants are unchanged, so callers and route checks keep
  their contracts.

## Reproduction

After an integration build, start the app and run:

```bash
node --test tests/flow05-controls.test.js tests/workspace-frame.test.js tests/navigation-model.test.js
node tools/flow05-controls-check.mjs http://127.0.0.1:8766
```

Manual path:

1. Open Playground, select JavaScript and type `console.log('flow05 run');`.
   Use the shared dock buttons **Help** (Brain opens), **Run** (output appears)
   and **Results** (output comes back into view). Use Tab to focus Results and
   press Enter; the output is revealed.
2. Open Learn from the shared header (or More on a narrow header). Confirm the
   same four dock controls. Use Code/Lesson tabs, type a checkpoint draft, then
   use **Run** and **Results** from the dock. Switch back to Playground; the
   JavaScript language and draft return. Return to Learn; the lesson URL and
   draft return.
3. Open Practice on `two-sum`, edit the JavaScript solution, run it with the
   dock and reveal the results. Switch to Python, type a Python draft, then
   switch to Playground and back to Practice through the shared nav. The Two
   Sum task, Python language and Python draft return.

## Verification results

The first verification ran in an isolated temporary build copy of this tree
(`flow05-preview-*`, served at `http://127.0.0.1:8897`). The integrator then
built the combined tree once (`npm run build`, 30 route entries) and reran the
same checks on the shared app.

| Command | Result |
| --- | --- |
| `node --test tests/flow05-controls.test.js tests/workspace-frame.test.js tests/navigation-model.test.js` | 22 tests, 22 pass, exit 0 (5 new FLOW05 tests + 17 existing). |
| `node tools/flow05-controls-check.mjs http://127.0.0.1:8897` | 170 checks, 0 failed, exit 0; 2 fresh profiles (390x844 and 1440x900). |
| `node tools/flow05-controls-check.mjs http://127.0.0.1:8766` (integrated build) | 170 checks, 0 failed, exit 0; 2 fresh profiles (390x844 and 1440x900). |
| Narrow probe at 320x844 and 360x844 on all three workspaces | No dock clipping and no page horizontal overflow; dock host and four buttons stay within the viewport. |

Observed on both viewports in the browser check:

- Playground: Help opened Brain; Run produced `flow05 run` in the visible
  output; Results brought the output pane into view by pointer and by Enter on
  the focused Results button; no console errors.
- Learn: Help opened Brain; typing saved the checkpoint draft; Run from the
  reading tab opened Code and produced `flow05 learn` in the visible output;
  Results revealed the output by pointer and keyboard; switching Learn →
  Playground → Learn restored the Playground language/draft and the Learn
  lesson URL/draft; no console errors.
- Practice: Help opened Brain; Run executed the Two Sum JavaScript sample and
  produced visible results; Results revealed the result pane by pointer and
  keyboard; switching to Python saved the language, URL (`p=two-sum`,
  `language=python`) and draft; Practice → Playground → Practice via shared nav
  restored the Two Sum task, Python language and Python draft; no console
  errors.
- Shared dock assertions passed on every surface and on return visits: order
  Help/Run/Results/Terminal, matching labels and accessible names, icons
  present, all four visible, inside the viewport, and no clipped dock row.

## Limits

- Automated proxy in headless Edge at 390x844 and 1440x900, plus narrow dock
  probes at 320 and 360 px. No human usability study and no physical phone or
  touch-device test (pointer events were CDP mouse events).
- At narrow widths the shared header may move Playground/Learn/Practice links
  into More below the destination sections; the browser check scrolls the More
  menu to the workspace link before clicking. Making More destination ordering
  more compact belongs to FLOW06 (shell/navigation polish), not this card.
- The check uses synthetic textarea input events to set drafts, so it verifies
  the page state and persistence wiring rather than every keypress path. The
  existing editor tests cover typing and painting.
- Results actions only reveal output/results already in the page DOM; they do
  not run code or create results for an editor that has never run.
- Helix/forced-colors and mobile OS virtual keyboards were not emulated.

## Files changed

- `app/workspace-dock.js` — four-action dock contract and page-action dispatch.
- `app/workspace-shell.css` — Run/Results icon styles and narrow-width dock fit.
- `app/unified-nav.js` — remembered workspace hrefs, return-context storage and
  pre-navigation draft flush event.
- `app/navigation-model.js` — validated workspace return-URL helpers.
- `app/app.js` — Playground run/results actions and return-context save.
- `app/learn.js` — Learn actions, draft flush listeners, return-context store.
- `app/learn-redesign.css` — compact Learn dock row at phone widths.
- `app/practice.js` — Practice actions, URL language sync, return-context store,
  shared flush listener.
- `app/practice-frame.css` — compact inline dock spacing in the Practice strip.
- `tests/flow05-controls.test.js` — shared contract and nav-context tests.
- `tools/flow05-controls-check.mjs` — fresh-profile browser check.
- `docs/flow05-controls.md` — this document.

## Rollback

1. Restore the previous versions of `app/workspace-dock.js`,
   `app/workspace-shell.css`, `app/unified-nav.js`, `app/navigation-model.js`,
   `app/app.js`, `app/learn.js`, `app/learn-redesign.css`, `app/practice.js`
   and `app/practice-frame.css`. If the shared tree has unrelated dirty edits,
   restore only the FLOW05 hunks rather than checking out whole files.
2. Delete `tests/flow05-controls.test.js`, `tools/flow05-controls-check.mjs`
   and this document.
3. Rebuild route assets and rerun the existing workspace/navigation checks.
   No storage migration or data schema change is involved; the
   `codefield.workspace.return.v1` localStorage key is ignored by older code.
