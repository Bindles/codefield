# One start, continue, and next-step flow (S01)

`app/next-step.js` is the S01 contract for the wired flow only: Playground
start/Continue, the Learn lesson footer, and the Practice next problem. It
reads the U03 learner ledger (`app/learner-state.js`) and the narrow U04 flow
context (`app/flow-context.js`), and returns:

- **First use:** three goals and one language choice that opens the right page.
- **Continue:** one item from U03.
- **Next action:** one action for Playground, Learn, or Practice.
- **Back link:** one way back to the Playground home route.

The module is data-only and Node-tested. Playground stays the home route; no
dashboard route is added.

## First use (two choices or less)

The three goals are:

| Goal | Label | Destination | Language check |
| --- | --- | --- | --- |
| `learn` | Learn from zero | `learn.html` with the language's first lesson | `lessonExamples` works and the language has a Learn start lesson (JavaScript, Ruby, Rust, Go) |
| `practice` | Practice a problem | `problems-v2.html` in problem view | `practice` works |
| `playground` | Build in the Playground | `index.html` in code view | `run` works |

`firstUseChoices({lessons, problems, context, base})` returns the three goals.
Each goal lists only languages that pass the U02 capability check for that
goal. Each language has its own link, so a new profile reaches a first lesson
or first run with two choices: the goal, then the language.

`isFirstUse(state, {storage, legacyWork})` is true only when the ledger has no
activity, drafts, recent items, resume, or progress, no start choice exists,
and no older Codefield key holds learner work. A fresh profile sees the start
choices; an existing profile does not.

`saveStartChoice(storage, {goal, language, context}, {sessionStorage, now})`
writes one `start.choice` event to the U03 ledger and remembers the language in
the U04 tab context. A repeated choice is idempotent. An unsupported goal or
language returns `{saved: false, reason: 'unsupported'}`. `completeStart`
combines the save with the destination link.

## Continue

`continueItem(state, {lessons, context, base})` returns one item:

1. A saved start choice with no later work continues the chosen goal.
2. Otherwise U03 `continueLearning` supplies the lesson, problem, Playground
   draft, or Playground fallback.
3. The href is rebuilt through narrow U04 `flowHref`, so it carries file,
   language, lesson, and problem as needed. Page mode is a link override
   (`code`, `lesson`, or `problem`), not a stored flow field.

Reload reads the same ledger and returns the same Continue item.

## Next action and back link

`nextAction({state, surface, context, lessons, problems, href})` calls U03
`nextStepFor` for the wired surfaces, rebuilds the href with narrow U04
`flowHref`, and adds `backFor(surface, {context})`.

- Wired surfaces: `playground`, `learn`, and `practice`. Any other surface or
  route falls back to Playground; S01 no longer carries rules or aliases for
  trails, Files, boards, scene pages, books, or generic end states.
- Learn and Practice get **Back to Playground**, with flow fields kept.
- Playground is home. Its back link is **Home** to `./index.html`.
- Generic end-state rules (`endStateAction`, `END_OUTCOMES`) and the trail,
  Files, board, and scene href rules are removed from S01. Frozen contract
  modules keep their own tests, docs, and claim records.

`pageFlow({state, storage, surface, context, lessons, problems, href})` returns
`{surface, firstUse, startChoices, choice, continue, primary, back}` for a page
to render.

## Playground wiring

`app/resume.js` now keeps its small legacy Resume link and adds the S01 flow
when the page can use it:

- If the ledger has work, `#resume-practice` becomes the U03 Continue link with
  the narrow U04 flow context and moves into the dedicated `#start-flow-host`.
- If the profile is new, `#start-flow-host` shows the goal buttons, then the
  language links, with `data-start-flow="1"` and an accessible region label.
- `#start-flow-host` is a dedicated node in the deferred Playground shell.
  `app/index-shell.js` mounts it in `.workspace` before `.layout`, next to the
  old `.learning-shortcuts` bar. `app/playground-workspace.css` gives it a
  compact visible bar style; `[hidden]` keeps it out of the first paint until
  it has content. The old shortcut bar stays hidden, so Playground density
  rules no longer hide the start choices and no inline `display` override is
  needed. For an existing profile the host holds only the Continue link, so
  Continue is the one visible item. Full placement and visual review remain
  with Astra.
- For older profiles with only legacy keys, the legacy Resume link moves into
  `#start-flow-host` and the new modules are not loaded. This keeps startup
  small; the browser `legacy` step checks this fallback.

The ledger and narrow flow-context module load on demand, not in the first
Playground script.

## Performance

The shared first-lesson map lives in `app/learn-first-lessons.js`. The
Playground start flow imports that small map through `app/next-step.js`, not
`app/learn-hub.js`, so it does not load Learn route rules, migration, or draft
helpers. S01 also imports the narrow `app/flow-context.js` and shared
`app/context-route.js` instead of the full `app/session-context.js`. The static
source closure of `app/next-step.js` dropped from 91,401 bytes in 6 files to
78,453 bytes in 7 files.
`node tools/perf-module-check.mjs` reports this closure and fails if the heavy
Learn modules return. A source test in `tests/next-step.test.js` also guards
the boundary.

## Learn and Practice wiring

- **Learn (`app/learn.js`)** — after a lesson is marked complete, the lesson
  footer calls `nextAction` with the U03 ledger, the current lesson, and the
  track sequence. It uses the returned next lesson and the `backFor('learn')`
  back link. The footer refreshes as soon as the checkpoint passes. The older
  `nextLessonStep` path stays for lab and review exits.
- **Practice (`app/practice.js`)** — `findNextUnsolvedProblem` asks
  `nextAction({surface: 'practice', ...})` first for the next unsolved problem,
  then keeps its path, trail, and catalog fallbacks. The end card still has one
  next-problem action and one back-to-list action.
- **Playground (`app/resume.js`)** — first-use choices and Continue mount in
  the dedicated `#start-flow-host`; the old shortcut bar stays hidden.

## Status and gaps

- Contract: done and tested in `tests/next-step.test.js`.
- Page wiring and browser check: `app/resume.js`, `app/learn.js`, and
  `app/practice.js` call the flow. The built-app browser journey gate on
  18 December 2026 clicked through start → Learn → Practice → Playground →
  Files on local Edge at 1280×900 with 0 console errors and 0 failed local
  requests (6/6 steps, 35 checks). It confirms visible start choices, ledger and
  tab-context language saving, the Learn next action opening the next lesson,
  Practice next problem opening a new title and URL, one visible Continue item
  after reload, and the legacy practice-key Resume fallback in the host.
- The first-use choices and Continue use the dedicated `#start-flow-host` in
  the deferred Playground shell with compact rules in
  `app/playground-workspace.css`. The old `.learning-shortcuts` bar remains
  hidden. The browser gate checks the dedicated host and confirms that the old
  bar stays hidden. Full visual review and placement still belong to Astra's
  layout work.
- S01 now covers only Playground, Learn, and Practice. The old rules and
  aliases for trails, Files, boards, scene pages, books, and generic end
  states were removed from `app/next-step.js`; unwired routes fall back to
  Playground. Frozen contract modules keep their own tests, docs, and claim
  records and are not wired into S01. Learn and Practice still keep local
  controls around the next action; the lesson footer keeps `nextLessonStep`
  for lab and review exits.
- The first-use lesson link uses the supplied first lesson when it matches the
  chosen language, else the known first lesson for that language (`welcome`,
  `ruby-hello`, `rust-first-steps`, or `go-values`). It does not load the full
  Learn catalog in the Playground. Learn offers only JavaScript, Ruby, Rust, and
  Go in this short start flow because only those languages have a Learn start
  lesson and track; translated solutions for other languages stay reachable
  inside Learn and the wider app.
