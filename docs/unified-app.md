# Unified app polish wave

Status: complete (17 December 2026). This wave makes Codefield feel like one
application instead of a set of separate pages. It keeps every existing route
and adds no new backend or storage.

## Outcome

- One shell: the same header, grouped workspace menu, search, workspace rail,
  active-page state and skip link on every learning surface, including Scene
  Lab and Scene Project.
- One first click: a cold Playground tap on AI coach, the workspace rail tab or
  More works on the first try, and a saved collapsed rail paints collapsed.
- One Practice flow: cached matches appear immediately while a remote search
  resolves, and the six result tabs stay equal at every width.
- One accessible baseline: every page has a level-one heading, and empty
  Playground selects stay hidden until they have options.

## Shell contract

- `app/navigation-model.js` is the single source for navigation data. It
  exports `PRIMARY_GROUPS`, `MORE_GROUPS` and `DESTINATION_SECTIONS`.
- Primary rail, in order: Playground, Learn, Practice, Programs, Board, Scene
  Lab. These links keep `data-nav-primary="true"`.
- More menu keeps the existing actions (Second display, Motion mode) and the
  existing workspace links (Books, Web Lab, Program Board, Voice). The
  destination links are grouped as:
  - Learn: Learning Lab, Bug Hunt, Rustlings, compared, Ruby Trail, Original
    challenges, The Forge Line.
  - Practice: Files, Problem Maker, Content Pack Maker.
  - Build: Algorithm Studio, Visual Studio, Scene project.
  - Reference: Language reference, Languages & runtimes, UI history, Delivery
    board, Phase One demo, Offline playground.
- Every destination keeps its existing `href`. `Scene project` is added as
  `./scene-project.html`. No route is removed.
- The menu search filters links and buttons across every section. Empty
  sections hide while searching. The current page keeps `aria-current="page"`;
  the More summary keeps `.is-current` when the current page is inside More.
- DOM hooks that other code relies on: `body > header.unified-header`,
  `.brand`, `nav.unified-nav`, `.unified-links`, `details.unified-more >
  summary`, `.unified-more > div`, `.unified-more-groups`, `.workspace-switch`,
  `#workspace-rail`, `#coach-toggle`, `#playground-rail-tab`.
- Scene Lab and Scene Project load `unified-nav.js` from their entry modules
  and include `unified-nav.css` in their stylesheet sources. Their old custom
  header/nav rules must not override the unified header. Both pages get a
  level-one heading.

## First-intent contract

- The Playground boot loader in `tools/build-routes.js` keeps the existing
  `[data-static-run]` replay and adds replay for the first trusted intent on
  `#coach-toggle`, `#playground-rail-tab` and `.unified-more > summary`.
- Replay runs only after `root.dataset.cfHydrated === '1'`. A click after
  hydration must not run twice. The loader keeps the existing route-style wait
  and the existing `tests/route-build.test.js` markers.
- `app/critical.css` applies `body.playground-rail-collapsed` before
  hydration at desktop widths: the shell uses the collapsed rail column, the
  rail menu is hidden, and the tab shows the closed label.
- `app/index.html` gets a level-one heading for the Playground.

## Practice contract

- A non-append search with a query renders local cached matches immediately
  from the catalog snapshot. The remote request still runs; when it resolves,
  its results replace the local list. If it fails, local matches stay visible
  and the existing warning banner explains the fallback.
- Recent searches, match marks, arrow-key navigation, `/` focus, and the
  `state.loading` / `listToken` stale-response guards keep working.
- `app/result-tabs.css` is the single owner of the six-column result-tab grid.
  Conflicting `grid-template-columns` rules in `app/field-study.css`,
  `app/practice-frame.css` and inline `app/problems-v2.html` must not win.
  Computed `grid-template-columns` must show six equal tracks at 1440, 1024,
  780, 390 and 320 px.
- Empty Practice states keep one clear next action.

## Accessibility contract

- `app/floating.html` and `app/snapshot.html` get a level-one heading without
  changing their compact layouts.
- `app/workspace-editor.js` hides the `Inspect variable` and `Browse operations
  for this value` selects while they have no options, and shows them again
  when options exist. Their accessible names stay unchanged.

## Verification

- Integrator runs `npm run build` once after the wave, then the focused browser
  checks: `tools/unified-nav-check.mjs`, `tools/first-intent-check.mjs`,
  `tools/result-tabs-check.mjs`, `tools/practice-rail-check.mjs` and
  `tools/a11y-polish-check.mjs`, plus the relevant Node tests.
- Cards do not run the build, commit or push. They run only their narrow
  checks and report what they did not verify.
