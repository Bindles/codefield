# FLOW06 · Extend the shell and polish transitions

Status: Done. Verified on the built shared app (`npm run build`, 30 route
entries, 429 JS files, 33 CSS files) and served on
`http://127.0.0.1:8766`: browser check 255 checks, 0 failed at 390x844 and
1440x900. Unit check: 38/38 pass. The earlier isolated preview run on port
8896 also passed 255/255.

## What was wrong

- Shared navigation links rendered text only. Primary links, More links and
  the More actions had no common icon language, so entries looked different
  across widths.
- Destination section links marked current from the path alone. The Forge Line
  link (`learn.html?lesson=forge-line-keeper-lamp`) was marked current on every
  Learn lesson, including the default welcome lesson.
- The More menu appeared with no entrance motion. Playground result panels
  switched with no reveal motion, and the route field sheet resets animation on
  the pane containers with `animation: none !important`. Motion also must stop
  for `prefers-reduced-motion: reduce` and the app inspector's
  `data-motion="off"` setting.
- Adding icons widened the More summary and primary links. At 1440 px the
  header expanded its grid track to 1454 px (14 px page overflow) and the rail
  could show a link that overflowed its box.

## Changes

- `app/navigation-model.js`
  - Adds `NAV_ICONS` (a 24x24 stroke path for every primary, More workspace,
    destination section entry, More, Second display and Motion mode) and
    `navIconPath(name)` with a shared fallback.
  - Adds `destinationIsCurrent(href, locationLike)`: query values such as
    `lesson=forge-line-keeper-lamp` must match; `#anchor` links never mark a
    page current.
- `app/unified-nav.js`
  - `createNavIcon()` and `navLabel()` render every link, the More summary and
    the More action buttons with the same decorative SVG (`aria-hidden`,
    `focusable="false"`) and a visible label span. The accessible name stays
    the destination name.
  - Destination links use `destinationIsCurrent` instead of `page === path`.
  - After the first rail pass, any remaining horizontal overflow moves the last
    non-current primary links into the More group list instead of clipping
    them. Layout also re-runs on animation frames, fonts ready, load, header
    resize and a short delayed pass after late shell actions mount.
- `app/unified-nav.css`
  - Shared 15px icon box for every link, summary and More action; 15px icons
    render in the open menu too.
  - One keyboard focus ring for all shared header controls: 2px solid
    `#f8cf81`, 2px offset and a 3px translucent ring, including current-page
    links and More action buttons.
  - `body > header.unified-header` can shrink inside the app grid
    (`min-width: 0`, `max-width: 100%`, border-box).
  - `cf-nav-menu-in` animates the More panel with opacity and translateY only
    (0.16 s) under `prefers-reduced-motion: no-preference` and
    `html:not([data-motion="off"])`. Reduced motion and Motion off disable the
    animations and transitions; the menu still opens.
- `app/workspace-shell.css`
  - `cf-shell-panel-in` (dock) and `cf-shell-result-in` (result reveal)
    animate opacity and translateY only. Result containers can be animation-
    reset by route sheets, so the same reveal also animates their direct
    children. The dock and pane switch get guarded background/color/transform
    transitions with no layout properties.
  - Reduced-motion media and `data-motion="off"` disable the animations and
    transitions on the dock, pane switch and result children.
- `tests/flow06-shell-polish.test.js` — 6 focused tests for the icon inventory,
  query-aware current state, nav markup, header/icon/focus CSS, menu keyframes
  and reduced-motion guards.
- `tools/flow06-shell-check.mjs` — fresh-profile browser check.
- `docs/flow06-shell-polish.md` — this document.

Other owned files (`workspace-rail.js`, `workspace-dock.js`, `shell.css`,
`workspace-frame.css`, `nav-lazy-motion.js`, `motion-mode.js`,
`motion-mode-model.js`, `workspace-polish.test.js`,
`workspace-frame.test.js`, `navigation-model.test.js`,
`motion-mode-model.test.js`) were read as context and needed no edits.

## Destination coverage

The check reads `PRIMARY_GROUPS`, `MORE_GROUPS` and `DESTINATION_SECTIONS` and
checks all 29 entries (24 routed, 4 standalone, 1 in-page anchor):

- Primary (6): Playground `./index.html`, Learn `./learn.html`, Practice
  `./problems-v2.html?mode=problem`, Programs `./problem-trails.html`, Board
  `./script-board.html`, Scene Lab `./scene-lab.html`.
- Workspaces (4): Books `./book-studio.html`, Web Lab `./web-lab.html`, Program
  Board `./program-board.html`, Voice `./voice.html`.
- Learn (6): Learning Lab, Bug Hunt, Rustlings compared, Ruby Trail, Original
  challenges, The Forge Line (`./learn.html?lesson=forge-line-keeper-lamp`).
- Practice (3): Files `./projects.html`, Problem Maker
  `./problem-maker.html`, Content Pack Maker `./content-pack-maker.html`.
- Build (3): Algorithm Studio `./algorithm.html`, Visual Studio
  `./visualization.html`, Scene project `./scene-project.html`.
- Reference (7): Language reference `./language-reference.html`, How it works
  `./how.html`, Languages & runtimes `#runtimes`, UI history
  `./ui-history.html`, Delivery board `./delivery-board.html`, Phase One demo
  `./demo.html`, Offline playground `./offline.html`.

Observed:

- All 28 page HTTP requests return 200.
- All 24 routed destinations mount the shared unified nav at 1440x900, mark
  the expected current entry (including Forge Line only on its matching lesson
  query and Learning Lab on its More page), and report no runtime console error
  or horizontal overflow.
- `#runtimes` is an in-page action. Clicking it in the More menu keeps the
  learner on the page and opens `dialog.runtime-picker[open]`.
- Every destination label has one 15x15 icon in both primary/More links and
  action buttons; labels remain visible text.
- At both 390x844 and 1440x900 the check opens More with Enter, checks the
  panel animation, focuses every visible navigation entry and confirms the same
  gold 2px focus ring, tabs from the menu search into a menu entry, and closes
  More with Escape (focus returns to the summary).

### Standalone destinations

`How it works` (`how.html`), `Delivery board` (`delivery-board.html`),
`Phase One demo` (`demo.html`) and `Offline playground` (`offline.html`) are
intentionally standalone pages in the existing product: they do not import
`unified-nav.js` (the offline page is a no-module fallback). FLOW06 did not own
their HTML or `tools/route-catalog.js`, so the check verifies they return 200
and render their own header, and explicitly asserts that they do not mount the
shared nav. Removing this exception requires adding the shared nav to those
destination pages in an owning card.

## Motion and layout-jump observations

- More panel: opening with keyboard Enter runs `cf-nav-menu-in` (0.16 s,
  running animation observed at 25 ms). Keyframes contain only `opacity` and
  `transform`. Header rect, nav row rect and scroll position are unchanged at
  first frame and after settling; the menu opens at 1440 and 390 px inside the
  viewport.
- Playground result reveal: Run switches the runner to the output panel; child
  animations use `cf-shell-result-in` (0.16 s) with only `opacity` and
  `transform`. Header box, editor panel box and scroll position are unchanged
  at the first frame and after the run settles; output `42` appears during the
  check.
- Shared dock: mounts with `cf-shell-panel-in` (0.18 s); computed animation
  name is `cf-shell-panel-in` on the settled header.
- Reduced motion: `Emulation.setEmulatedMedia` sets
  `prefers-reduced-motion: reduce`; the dock and More panel report
  `animationName: none` and zero animations. More still opens, and switching
  the Live/Output tab still changes the visible result with zero animations.
- Motion off: after the shell's first trusted gesture mounts the app
  attributes, setting `document.documentElement.dataset.motion = 'off'` under
  normal media also disables the dock and More animations while the menu still
  opens. This is because the animations are declared only under
  `html:not([data-motion="off"])`; the build's CSS purge removes the redundant
  explicit off selectors, so the guard is the absence of the animation rule.
- Default host media: this machine's headless browser reports
  `prefers-reduced-motion: reduce` by default. The check explicitly emulates
  `no-preference` for the motion tests, then `reduce` for the reduced-motion
  tests, so both paths are exercised in one profile.

## Reproduction and verification

Run against the built shared app (integrator build:
`npm run build`, 30 route entries, 429 JS, 33 CSS):

```text
node --test tests/flow06-shell-polish.test.js tests/navigation-model.test.js tests/motion-mode-model.test.js tests/workspace-frame.test.js tests/workspace-polish.test.js
# 38 tests, 38 pass, exit 0

node tools/flow06-shell-check.mjs http://127.0.0.1:8766
# FLOW06 shell check finished: 255 checks, 0 failed.
# exit 0
```

The same check passed during development against an isolated preview on port
8896. Temporary browser profiles and preview files are removed after the run.

## Limits

- Automated headless Edge check, not a human visual or screen-reader review.
- Deep destination navigation runs at 1440x900 only. At 390x844 the check still
  verifies every destination is present with an icon, every page returns 200,
  keyboard reachability/focus, current states on representative pages, the
  runtime picker anchor, menu motion, and reduced-motion behavior.
- Standalone destinations do not mount the shared nav (see above); this is
  outside FLOW06 file ownership.
- The first trusted gesture triggers late shell controls (app attributes and
  the free-AI nudge). The check primes that gesture before measuring layout so
  those late controls do not look like animation jumps; header reflow during
  the first gesture is not part of FLOW06.
- No physical phone, touch, forced-colors or zoom check.

## Rollback

Revert the FLOW06 edits in:

- `app/navigation-model.js` (icon paths and `destinationIsCurrent`)
- `app/unified-nav.js` (icon builder, current checks, overflow/relayout logic)
- `app/unified-nav.css` (icon, focus, header sizing and menu animation rules)
- `app/workspace-shell.css` (shell motion keyframes and guards)

Delete `tests/flow06-shell-polish.test.js`,
`tools/flow06-shell-check.mjs` and this document. Rebuild route assets and
rerun `tools/unified-nav-check.mjs` and `tools/motion-mode-check.mjs`. No
storage keys, routes or dependencies changed.
