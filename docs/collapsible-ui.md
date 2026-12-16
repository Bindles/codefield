# Collapsible UI

Status: **Phase 2 (statement column) and the Playground workspace rail implemented** (2026-12-15). The Method explorer is deliberately not collapsible. Phase 3 is planned, not built.

## Why this exists

The workspace has several side surfaces that are useful for a while and then
take space from the work. The goal is not to hide them. The goal is to give each
one a clear, stable handle so a learner can put it away and bring it back without
losing place, focus or context.

The model is a browser tab:

- The surface has a tab that is always visible.
- The tab collapses the surface and stays where it was.
- When the surface goes away, the tab is the obvious way back. It lights up,
  pulses or shows a short label.
- Nothing disappears without a visible handle.

## Contract for every collapsible surface

1. **One handle, always visible.** A tab or button remains on screen in both
   states. Never remove the only way back.
2. **The handle stays attached to its surface.** Open, the rail's tab sits at
   the panel's top right. Collapsed, the same tab becomes the slim left rail.
   The learner never has to hunt for a detached or floating handle.
3. **The main work gets the space back.** Collapsing a rail narrows its grid
   column instead of leaving an empty gap or covering the canvas.
4. **The state is remembered per surface.** A reload restores the last state.
   The default is open. A surface never collapses without a user action.
5. **The return cue is unmissable.** After a collapse, pulse the handle for
   about four seconds and show a short label such as "Open search". Then keep a
   quieter lit state so the handle still reads as active.
6. **No auto-collapse.** Screen size can choose a drawer or a rail, but it never
   collapses the user's chosen state on its own.
7. **Focus follows the surface.** Opening focuses the surface's first useful
   control. Closing moves focus to the handle. A collapsed surface is inert and
   hidden from the accessibility tree.
8. **Keyboard parity.** Every handle is a real button with Enter and Space.
   A documented shortcut may open the surface, but it is never the only way.
9. **Motion is short and calm.** Width transitions stay near 250 ms. A reduced
   motion preference removes the pulse and the width animation, but keeps the
   label and the lit state.
10. **No hidden work.** Filter text, scroll position and open accordions survive
    a collapse and return unchanged.

## Phase 1: the LeetCode problem search rail

Script: `app/problems-v2.html`, `app/practice.js`, `app/practice-workspace.css`.

### What changed

- The desktop rail is **292 px**, up from the old 260 px column. That is 12.3%
  wider. The result list, filters and search field all get the extra room.
- A **tab** sits at the top right of the rail: `⌕ Hide search ‹`.
- Pressing the tab collapses the rail to a **48 px** mint handle. The main
  problem canvas takes the 244 px that the rail released.
- The handle shows a vertical **Open search** label and a search glyph. After a
  collapse it pulses three times, glows, and shows an "Open search" bubble for
  about four seconds.
- Pressing the handle opens the rail again and focuses the search field.
- The state is stored in `codefield.practice.problem-rail.v1`. A reload at
  1200 px or wider restores it. The tab is hidden below 1200 px because the
  existing `space-drawer` is the small-screen pattern there.
- At the briefing stage, the "Browse problems" button on wide screens opens
  the rail and focuses the field. Once coding starts, the rail tab is the
  control.

### Search upgrades in the same pass

The left search stays one field, with the existing filters below it. Phase 1
adds:

- **Recent searches.** The last five submitted searches appear as chips when
  the field is focused and empty. A chip re-runs that search. "Clear" forgets
  them. Stored in `codefield.practice.recent-searches.v1`.
- **Match marks.** Matching words in result titles are highlighted.
- **Arrow-key browsing.** Down from the search field focuses the first result.
  Up and Down move through results. Home and End jump to the ends. Enter opens
  the focused result. Escape returns to the search field.
- The `/` shortcut opens a collapsed rail before it focuses the field. At
  narrow widths it opens the Browse problems drawer, then focuses the field.
- A visible focus ring marks the result that has keyboard focus.

### Behavior table

| State | Rail width | Content | Handle | Cue |
| --- | --- | --- | --- | --- |
| Open | 292 px | Search, filters, list | Top-right "Hide search" tab | None |
| Collapsing | Animates to 48 px | Hides, keeps state | Moves into the slim rail | Pulse + label |
| Collapsed | 48 px | Inert and hidden | Vertical "Open search" tab | Pulse for 4 s, then steady mint |
| Narrow (< 1200 px) | Drawer | Drawer content | Drawer's own close button | Existing drawer |

### Out of scope for Phase 1

- A shared web component for the tab. The markup and styles are local.
- Collapsing the code statement or the live result rail.
- A resize handle to drag the width.
- Remembering the rail state per problem.

## Playground workspace rail (2026-12-13)

The colored workspace rail at 1100 px and wider now uses the same tab and
saved-state model as the other collapsible surfaces.

- The open rail is **80 px** wide, or 72 px between 1100 and 1279 px. A compact
  menu tab sits at its top right.
- The tab collapses the rail to a **44 px** mint handle. The colored
  destinations keep their colors when open. The handle shows a vertical
  **Open menu** label, a return hint, and a short pulse.
- `codefield.playground.rail.v1` stores the choice. A small inline script
  applies it before paint, so the first frame does not flash open. The state
  survives reloads, navigation to another route, and a later return to the
  Playground. A `storage` event keeps open tabs in sync.
- Opening returns focus to the current destination. Text size and Focus move
  with the menu, and the rail's scroll position is kept.
- Below 1100 px the rail is hidden as before. The saved choice stays in place
  for the next wide layout; resizing never changes the choice by itself.

## Surface map

| Surface | Where | Current state | Phase |
| --- | --- | --- | --- |
| Playground workspace rail | Playground | **Collapsible tab built** | — |
| Problem search rail | Practice / LeetCode | **Collapsible tab built** | 1 |
| Problem statement column | Practice | **Collapsible tab built** | 2 |
| Method explorer | Playground | Split list and full-method dialog; **not collapsible** | — |
| Code insights / X-Ray | Playground | Always open under the editor | 3 |
| Live result and Atlas | Playground | Always open on the right | 3 |
| Mobile Study/Code tabs | Practice | One pane at a time | Reference pattern |

## Phase plan

### Phase 1 — Problem rail (done)

Exit criteria:

- 292 px open width at 1440 px; 48 px collapsed width.
- The tab is visible in both states and keyboard operable.
- A collapse shows a pulse and an "Open search" label.
- Reload restores the state at wide widths.
- Below 1200 px the drawer still works and the tab is absent.
- Search still filters, recent chips work, and arrow keys walk results.
- Layout audit has no clipped content at 1440×900, 1200×800, 1024×768 and
  320×568.

### Phase 2 — Statement column (done)

- The statement uses the shared `app/collapsible-tab.js` helper, loaded on
  Practice through `app/nav-lazy-pages.js`.
- At 761 px and wider the `#statement-rail-tab` control at the top of the
  statement folds the column. The open column is `clamp(340px, 40%, 560px)`;
  folded, it becomes a 44 px rail and the code pane takes the released width.
  Its content is inert and hidden. Code Focus still hides the statement fully.
- `codefield.brief-collapsed` stores the choice. Reload restores it at wide
  widths. Opening returns focus to the active statement tab. Reduced motion
  keeps the static "Open statement" label on the rail without animation.
- Below 761 px the tab hides and the existing Study/Code switch owns the pane.
  The tab is never left collapsed behind an inactive pane.

Exit criteria: the statement surface remembers state; focus returns to the tab;
the layout audit stays green; no duplicate preview state. Checked by
`node tools/collapse-tabs-check.mjs` and `node tools/layout-audit.js`.

### Method explorer is not collapsible

The Method explorer is a learning surface, not a rail. A selected method keeps
its reader open. The inline list stays at six rows. **Browse all methods** opens
the full list and full descriptions in a dialog; it does not collapse the
reader. The problem search rail and the Practice statement column use the
collapse tab; the Method explorer does not.

### Phase 3 — Insights and result rail

- Add tabs to the X-Ray panel and the live result panel.
- Measure the effect on the editor width before choosing default states.
- Do not collapse both right-hand surfaces at once without a visible pair of
  handles.

Exit criteria: no layout jump when one panel opens; code stays usable; reduced
motion respected.

### Phase 4 — Shared behavior

- One `collapsible-rail` helper: tab, state key, focus rules, pulse, reduced
  motion.
- One test helper for open, collapse, restore and keyboard.
- Remove the per-surface copies.

## Implementation notes

- The tab is a `<button>` with `aria-controls`, `aria-expanded` and an explicit
  accessible label. The visible label uses two spans that CSS switches.
- When collapsed, the details element is `inert` and `aria-hidden`. The tab is
  a sibling, so it stays focusable.
- The rail scroll position is kept in memory and restored on open.
- The first paint applies the stored state from a tiny inline script, so the
  rail does not flash open before the module runs.
- The tab sits on unchanged markup: the rail is still `.problem-list-panel` and
  the drawer still moves the same element at narrow widths.
- The Method explorer has no `method-card-tab`, no saved method-card collapse
  key, and no Close control that hides a selected method.

## Focused browser check

With the dev server running, `npm run check:rail -- http://127.0.0.1:8765`
drives Edge through the Practice tab with real mouse input, and
`npm run check:playground-rail -- http://127.0.0.1:8765` covers the
Playground rail, first paint, boundaries, keyboard focus and the route round
trip. `node tools/collapse-tabs-check.mjs` covers the statement column and the
Method explorer no-collapse contract. `tools/practice-rail-check.mjs` covers the
292 px and 48 px widths, saved state, inert content, the pulse and hint,
reduced motion, search marks, result keyboard navigation, recents, scroll
restore, the narrow drawer and the return to desktop.

## Manual check

1. Open `/app/problems-v2.html` at 1440 px. The rail is 292 px and the tab reads
   "Hide search".
2. Press the tab. The rail becomes a mint 48 px handle with "Open search"; a
   label and pulse point at it. The title stays readable.
3. Reload. The rail is still collapsed.
4. Press the handle. The rail opens and the search field has focus.
5. Type `two`, check the marks, press Down twice and Escape.
6. Submit a search, then focus an empty field. The query appears as a recent
   chip. Press the chip and check it runs again. Refocus the field with a query:
   the recent chips stay hidden.
7. Narrow the window below 1200 px. The tab disappears and the Browse problems
   drawer still opens.

## Manual check: Playground workspace rail

1. Open `/app/index.html` at 1440 px. The colored rail is 80 px wide and the
   menu tab is at its top right.
2. Press the tab. The rail becomes a 44 px mint handle with a vertical
   "Open menu" label and a short hint. Focus stays on the handle.
3. Reload. The rail stays collapsed. Open it. The current destination has focus.
4. Collapse it, visit Learn, then return to the Playground. It is still
   collapsed.
5. Narrow the window below 1100 px. The rail and tab are hidden, with no
   sideways overflow. Widen it again. The collapsed choice returns.
