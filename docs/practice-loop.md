# One Practice and problem loop (C02)

`app/practice-loop.js` is the pure decision layer for the Practice loop:

`find → read → code → run → judge → fix → next`

The page still owns rendering and layout. The model owns the shared rules so
Practice, Trails, and future surfaces agree.

## What the model does

- `nextStage(stage, event)` moves through the seven stages. A failed or stale
  run moves to `fix`; `retry` returns to `run`; a full example pass moves to
  `next`.
- `filterPracticeProblems({items, query, difficulty, language, track, status,
  trackStops, attempts, drafts})` filters by text, difficulty, offered
  language, track, and status (`new`, `attempted`, `draft`, `solved`/`passed`,
  `unsolved`). Items with no language metadata are kept for a language filter
  so metadata gaps do not hide work.
- `judgePracticeOutcome(...)` runs the shared scoring and feedback helpers.
  It returns the first failed case with input, expected value, actual value,
  path, index, and mismatch sentence. It keeps `publicExamplesPassed` and
  `accepted` separate. `accepted` is true only with an external record that has
  `accepted: true` and a named source.
- A failed run includes a retry path: command `run-examples`, key `Enter`,
  Ctrl/Meta, and focus on the editor. A full example pass includes the next
  shortcut (`N`).
- `keyboardCommand(event, options)` handles Ctrl/Cmd+Enter to run examples and
  `N` for the next unsolved problem outside editable fields. Editable fields
  keep their own keys.
- `nextUnsolvedSlug(...)` picks the next unsolved slug from the trail first,
  then the current list.
- `roundTripPracticeDraft(store, ...)` writes a draft, serializes and reopens
  the store, and reads the draft back. Language and harder-variant keys stay
  separate.
- `creditPracticeSolve(storage, ...)` and `creditTrailRound(storage, ...)`
  write to the shared U03 learner ledger (`codefield.learner.v1`) with stable
  event IDs, so a repeated solve or trail round credits once. Example passes do
  not record external acceptance.

## Wiring in this card

- `app/practice.js` imports `practice-loop.js`.
  - Every manual pass path (JavaScript judge, compiled/multilanguage examples)
    and the live-pass path call `creditPracticeSolve`.
  - The existing first-mismatch row, separated success card, draft save/restore,
    and next-unsolved button were already present from LC02–LC04. They are kept.
  - The document key handler now uses `keyboardCommand`, adding Ctrl/Cmd+Enter
    from the result area while keeping `N` for the next unsolved problem.
  - The list fallback for the next unsolved problem uses `nextUnsolvedSlug`.
  - The Practice finder has Language and Track controls. Both feed
    `filterPracticeProblems` in `app/practice.js`, together with the existing
    query, difficulty, topic, status, and sort controls.
- `app/problem-trails.js` reads solved slugs from the U03 ledger in addition to
  the legacy attempt store, and credits a completed lab round with
  `creditTrailRound`.

## Checks

- `node --test tests/practice-loop.test.js`
- `node tools/practice-loop-check.mjs` writes `.cache/qa/practice-loop.json`
- Existing related suites: `tests/practice-*.test.js`, `tests/judge.test.js`,
  `tests/problems.test.js`, `tests/learner-state.test.js`

The check verifies the source wiring and pure model behavior. It does not claim
a browser pass.

## Honest limits

- LC06 finder UI: the Practice finder has Language and Track controls wired to
  `filterPracticeProblems`. `tools/practice-loop-check.mjs` records LC06 as
  `source-verified`; no browser click-through was run for the new controls.
- LC08: draft round trip is covered by the pure model and existing draft tests.
  A real extension-tab/browser run was not done.
- LC10: the ten-problem browser signoff is still open. `tools/practice-loop-check.mjs`
  records LC10 as `not-run` and keeps a warning; it does not fake browser
  evidence.
- The site build (`npm run build`) ran after this card and rebuilt the route
  bundles. This card did not change CSS or layout and did not run a browser
  test.
