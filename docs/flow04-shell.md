# FLOW04 · Collapsible panels and runner visibility

Status: implemented and verified on the integrated build at 390, 768, 1440 px and 844x390 landscape; evidence below.

## Scope

FLOW04 repairs two shell defects found by the existing layout audit:

1. **Playground toolbar at 320–430 px.** The 320–699 px Playground split gives the editor about 60% of the width. At 390 px the toolbar was 210 px wide but its five visible controls needed 243 px, so the last controls sat in a horizontal scroller and overlapped the editor column edge. Existing `node tools/check-workspace-layout.mjs` failed with `Toolbar clipped at 390`.
2. **Collapsed Playground rail at 1100 px and wider.** A later `@layer field` rule set the collapsed shell track to `0` and hid the rail and its tab, while critical CSS kept a 44 px track. The result was an empty 44 px column whose attached return handle was hidden. Only the header menu icon remained, and it was not hydrated until the module loaded.

Changed source: `app/field-playground.css`.

- Removed the conflicting desktop collapsed rules (`grid-template-columns: 0`, `visibility: hidden`, `.rail-tab { display: none }`).
- Added a `@layer phone-polish` block at the end of the stylesheet. It uses the layer that owns the phone frame because important declarations resolve by layer order before specificity.
  - At `min-width: 1100px`, collapsed Playground keeps `44px minmax(0, 1fr)`, keeps the rail visible, and keeps `.rail > .rail-tab` displayed as the attached handle.
  - At `max-width: 430px`, the Playground editor toolbar is a three-column grid (`repeat(3, minmax(0, 1fr))`) with `overflow: visible` and buttons constrained to `width: 100%; min-width: 0`. The five visible controls wrap to two rows and read without clipping.

No JavaScript or storage contract changed. The existing `workspace-rail.js` / `collapsible-tab.js` keyboard and saved-state behavior is kept.

## Reproduction

Before the change (served bundle at `http://127.0.0.1:8766`):

- `node tools/check-workspace-layout.mjs http://127.0.0.1:8766` → assertion `Toolbar clipped at 390`, exit 1.
- At 390×844 after hydration: `.editor-tools` had `clientWidth 210`, `scrollWidth 243`, computed `display:flex`, `flex-wrap:nowrap`; controls extended to x=253 while the toolbar right edge was x=221.
- At 1440×900 after collapsing `#playground-rail-tab`: `.shell` computed columns `44px 1386px`; `.rail` had `visibility:hidden`; `#playground-rail-tab` had `display:none` (0×0). The 44 px column was blank.
- Draft/caret and drawer behavior were probed first: Playground draft + caret survived collapse; shared drawer opened at 768/390 via keyboard/pointer/touch; Practice statement/rail collapse shifted columns without horizontal overflow; touch double-tap on a pane grip reset the split.

## After the change (integrated build)

The one integration build (`npm run build`, 30 route entries) put the source CSS into the served route bundles. On the integrated tree, `--strict` passed with no preview and the layout check exited 0.

Observed with `node tools/flow04-shell-check.mjs http://127.0.0.1:8766 --strict`:

- `137/137 checks passed`, exit 0; `node tools/check-workspace-layout.mjs http://127.0.0.1:8766` exited 0, including `Split view, toolbar and landscape Run passed`.

Earlier pre-build source-preview run:
- Width sweep for 1024×850, 844×390 landscape, 768×900, 430×850, 390×844, 360×800, 320×844 and 1440×900:
  - No document horizontal overflow.
  - Toolbar `scrollWidth <= clientWidth + 2`; every visible control fits inside the toolbar and viewport and no label clips.
  - At 430/390/360/320 the toolbar is a 3-column grid with two rows. Measured 390: toolbar 210/210, cells 68 px; 320: 168/168, cells 54 px.
  - `#run` stays visible in the viewport; clicking Run shows `.output-panel` at every width with `#output` wrapping (`scrollWidth == clientWidth`) and text `flow04 42`; editor and result stay visible side by side.
- Playground rail at 1440:
  - Collapse by pointer keeps a 44 px track, rail width 44, visible handle 33×150 labelled `Open menu`, `aria-expanded=false`, `.workspace` starting at x=44 (no blank track), and saved key `1`.
  - Enter/Space and touch reopen to 80 px, save key `0`, focus the active rail destination, and preserve the draft and caret.
  - Resizing while collapsed through 1099/768/390 and back to 1440 keeps the header handle visible below 1100, hides the rail track, and restores the 44 px attached handle at 1440.
- Splitter reset at 1440: pointer drag changed `.editor-panel` width from 638 to 666; Enter reset to 638; a second drag followed by touch double-tap also reset to 638; draft and caret selection `[10,10]` survived every step.
- Shared workspace drawer:
  - 768: Enter opens the fixed drawer, links fit with 50×58 targets, Escape closes it, clears `workspace-pinned`, returns focus to `#workspace-switch`, and preserves draft/caret.
  - 390: touch opens/toggles the drawer; links fit with touch-sized targets; no horizontal overflow or leftover pinned padding.
  - Touch navigation: Playground → Practice via drawer, Practice → Playground via drawer, Practice → Learn via the shared header link at 1440, Learn → Playground via the 390 drawer. Each destination rendered with its shared handle visible and no overflow.
- Practice at 1440: statement pointer collapse to 44 px frees the code column and preserves the draft/caret; Enter reopens it and returns focus to the statement. Touch collapses the problem rail; the statement shifts left without a blank track; Space reopens the rail and focuses `problem-search`.
- Learn at 1440: shared handle opens/closes the floating drawer by Enter/Escape with no overflow or residual pinned state.
- No uncaught page exceptions (`clean()` passed).

Focused unit tests and related checks:

| Command | Result |
| --- | --- |
| `node --test tests/flow04-shell.test.js tests/workspace-frame.test.js tests/workspace-polish.test.js` | 19/19 pass, exit 0 (4 new FLOW04 contract tests + 15 existing) |
| `node tools/flow04-shell-check.mjs http://127.0.0.1:8766` | 137/137 pass, exit 0 (pre-build source preview) |
| `node tools/flow04-shell-check.mjs http://127.0.0.1:8766 --strict` | 137/137 pass, exit 0 (built assets) |
| `node tools/check-workspace-layout.mjs http://127.0.0.1:8766` | exit 0 (built assets), including `Split view, toolbar and landscape Run passed` and `Case selection, first mismatch, expanded results, reduced motion and phone Auto-run passed` |

## Limits and follow-up

- The integrator built the route CSS once and re-ran both checks on the served app: 137/137 strict pass and layout check exit 0.
- Touch was exercised with CDP touch emulation (`Input.dispatchTouchEvent`), not physical phones or iOS Safari. Screen-reader and zoom checks are not part of this card.
- Existing `tools/playground-rail-check.mjs` was already failing before this change because it asserts an older 0 px-rail/header-only-handle contract; it was left untouched (unowned tool). `tools/practice-rail-check.mjs` already reports 27/28 because its collapsed-strip assertion does not allow the shared inline `ws-dock`; that surface is outside FLOW04.
- No new routes, dependencies, storage keys or data migrations.

## Rollback

1. Restore the previous `app/field-playground.css` desktop collapsed rule block and remove the appended `@layer phone-polish` FLOW04 block.
2. Delete `tests/flow04-shell.test.js`, `tools/flow04-shell-check.mjs` and this document.
3. Rebuild route assets and rerun `node tools/check-workspace-layout.mjs`.

## Manual check

1. Open `/app/index.html` at 390 px and 320 px. All toolbar controls fit in two rows; Run stays visible; output wraps in the right runner column.
2. At 1440 px, press the rail tab `Menu`. The rail becomes a 44 px mint `Open menu` handle with the workspace starting at its right edge. Press Enter or touch the handle to reopen; focus lands on the active rail destination.
3. Resize while collapsed to 768/390 and back to 1440. The shared header menu handle remains visible below 1100 and the saved collapsed state returns at 1440.
4. At 768/390, open the shared drawer by keyboard/touch; Escape closes it and returns focus to the header handle. Touch a destination to switch pages.
5. In Practice at 1440, collapse/reopen the statement and search rail by pointer, touch and keyboard; check the draft and caret remain intact.
