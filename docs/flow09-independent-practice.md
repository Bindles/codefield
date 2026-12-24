# FLOW09 · Bridge the last lesson to independent practice

Card: `FLOW09` (owner `buffy-flow09`). Scope: finish the `start` track by
sending the learner from its last lesson (`values-types`) to one new related
Practice challenge, then on to the next lesson.

Status: implemented and verified against the source server (`--source`).
Browser check: 82 checks, 14 destination link checks, 0 failed at 390x844 and
1440x900 (2 fresh profiles). Focused unit suite: 92/92 pass, including 6 new
FLOW09 tests and 2 new ordering tests in `tests/learning-loop.test.js`. The
integrator must run the one full build and rerun the browser check on
`http://127.0.0.1:8766` against the built app.

## What was wrong

- The third and final `start` lesson, `values-types`, had no `problem` field.
  `practiceNode()` returned `null`, so the lesson had no Apply It card and no
  path into Practice.
- Passing the checkpoint left the footer and Today panels with only the next
  lesson (`functions-scope`). Nothing recommended independent practice on the
  skill the learner had just used, and no challenge existed that applied
  values, strings and numbers in one line.
- The post-completion footer recommendation called `nextAction()` without a
  `problems` list, so the learner could never be sent to a challenge tied to
  the completed lesson. `nextBestAction()` always put the next tutorial before
  a path problem, even when that problem belonged to the lesson just finished.
- On a phone, after passing the checkpoint in the Code tab, the lesson footer
  is in the hidden reading pane, so a footer-only recommendation is not
  visible where the learner is working.

## Changes

- `app/independent-challenges.js` (new)
  - Adds one original, independent Practice challenge, `cf-receipt-line`
    ("Receipt Line"), built through `defineProblemSet`.
  - Signature: `receiptLine(item, price, count)` returns
    `"item x count = total"` with `total = price * count`. Five public tests:
    `tea / 120 / 3 → tea x 3 = 360`, `pen / 15 / 4 → pen x 4 = 60`,
    `bag / 250 / 1 → bag x 1 = 250`, `mint / 0 / 7 → mint x 7 = 0`, and
    `green tea / 80 / 2 → green tea x 2 = 160`.
  - Provides a JavaScript starter, three graduated hints and a template-literal
    solution. Tags: `Values`, `Strings`, `Numbers`; difficulty `Easy`;
    language `javascript`.
  - Exports `independentChallengeFor(slug)` for lesson bindings and
    `independentQuestions()` for the Practice list shape.
  - Kept separate from `originalProblems` (still 27) and from the generated
    content problem index so existing counts and the Original challenges page
    do not change.
- `app/practice-data.js`
  - Resolves `practiceData('problem', {slug: 'cf-receipt-line'})` before any
    network request, with `source: 'independent'`, starter snippet, tests,
    hints and content from `seedDetail`.
  - Merges `independentQuestions()` beside authored questions in
    `mergeAuthored` and in the offline list fallback, filtered by the same
    query, difficulty and tag options. Append requests keep the earlier pages
    unchanged.
- `app/curriculum.js`
  - `values-types` gains `problem: 'cf-receipt-line'` before its existing
    `next: 'functions-scope'`. `welcome` and `reading-code` stay without a
    problem so only the final `start` lesson bridges to Practice.
- `app/learn.js`
  - Imports `independentChallengeFor`; adds `challengeForLesson()`,
    `problemPassed()` (reads the learner ledger and legacy practice attempts)
    and `practiceBridgeHref()` (one `learnPracticeHref` URL with
    `p=cf-receipt-line`, `mode=problem`, `lesson=values-types`,
    `fromLesson=values-types` and `language=javascript`).
  - `practiceNode()` renders the Apply It card with
    `data-practice-bridge="cf-receipt-line"` and the label
    `Open the challenge: Receipt Line →`.
  - `footerNode()` passes the lesson challenge to `nextAction()`. Once the
    lesson is complete and the challenge is unsolved, the primary footer step
    becomes an anchor `Practice: Receipt Line →`
    (`data-next-practice="cf-receipt-line"`, class `next`). The next-lesson
    path stays available as a secondary button
    (`data-next-lesson="functions-scope"`). After the challenge is solved the
    primary step is `Next: Functions, scope, and return values →`. Lesson
    buttons now always name the real next lesson title, including track exits.
  - `checkpointNode()` adds a workbench recommendation link
    (`data-workbench-next-practice="cf-receipt-line"`) before the run status. It
    stays hidden until the lesson is complete and the challenge is unsolved, so
    the recommendation is visible on a phone while the Code tab is active.
  - `refreshLessonBridge()` updates the workbench link after `markComplete()`
    and on lesson render; once the challenge is solved it hides the practice
    link and shows a `data-workbench-next-lesson="functions-scope"` button.
  - `learnLoopOptions()` builds `path.nextProblem` from `challengeForLesson()`,
    using the challenge title and difficulty. It prefers the current lesson's
    challenge when the lesson is complete and the challenge is unsolved.
- `app/learning-loop-model.js`
  - `nextBestAction()` moves the next-problem action ahead of the next-tutorial
    action only when `path.nextProblem.lessonId` equals `currentLessonId`
    (reason text: the independent practice challenge for this lesson). Problems
    from other lessons keep their previous order.
- `app/learn-redesign.css`
  - FLOW09 bridge styles: wrapping lesson footer, highlighted `practice-next`
    button, smaller secondary next-lesson button, mobile footer wrapping, and
    explicit hidden rules for the workbench bridge links.
- `tests/flow09-independent-practice.test.js` (new) — 6 tests:
  challenge contract through the real judge `testsFromProblem`, offline
  Practice resolution and live-list merge, prerequisite chain and destination
  URLs for the start track, handoff/recommendation states before and after a
  solve, Today ordering for the current lesson challenge, and static wiring.
- `tests/learning-loop.test.js` — 2 new tests for current-lesson challenge
  ordering before/after the next tutorial.
- `tools/flow09-independent-practice-check.mjs` (new) — fresh-profile browser
  check with optional base URL and `--source`.

## Observed browser results (`--source`, 390x844 and 1440x900)

Each viewport runs the same flow from a fresh profile:

1. **Prerequisites** — `values-types` shows a visible link to `reading-code`
   (`/app/learn.html?lesson=reading-code&language=javascript`, HTTP 200).
   Following it opens "Read code like a computer"; that lesson's prerequisite
   link to `welcome` also returns HTTP 200; the next button returns to
   `values-types`.
2. **Apply It card** — `values-types` shows `Open the challenge: Receipt Line →`
   with `p=cf-receipt-line`, `mode=problem`, `fromLesson=values-types`,
   `lesson=values-types`, `language=javascript`, HTTP 200.
3. **Checkpoint and recommendation** — entering the lesson solution and
   selecting Run & check produces `.checkpoint-result.pass`. A visible
   `Practice: Receipt Line →` link appears in the workbench; after switching to
   the Lesson tab the footer shows the same link as its primary step
   (`class="next"`) plus `Next lesson: Functions, scope, and return values →`.
   Today's "What to do next" primary action is `Solve “Receipt Line”` with
   `Open the problem →` and an href carrying `p=cf-receipt-line`.
4. **Practice handoff and reload** — following the recommendation opens
   `problems-v2.html?p=cf-receipt-line&mode=problem&...` with the Receipt Line
   title, Easy + Values tags, and the runnable starter. Partial code
   (`const total = price * count; // TODO...`) is saved to the Practice draft
   store, then the page reloads midway. After reload the editor holds the same
   partial code, the draft status reads "Draft and cursor restored", and both
   `codefield.learn.v1` and the learner ledger still record `values-types` as
   complete.
5. **Solve and move on** — replacing the draft with the solution and selecting
   Run tests makes the real judge report `All examples passed`; both the
   learner ledger (`progress.problems['cf-receipt-line'].passed`) and the
   Practice attempt store credit the solve. Opening the verified back-to-lesson
   link loads `values-types`; the footer and workbench no longer push the
   challenge and instead show `Next: Functions, scope, and return values →`.
   Selecting that recommendation opens the `functions-scope` lesson.
6. **Health** — zero runtime console errors per viewport, no horizontal
   overflow on `values-types` (before completion, after completion, after
   Practice) or on the Practice challenge (initial, reloaded, solved).

Total: **82 checks, 14 destination link checks, 0 failed** across two fresh
profiles. Evidence is written to `.cache/qa/flow09-independent-practice.json`
(ignored).

## Reproduction

On the source tree (pre-build verification):

```bash
node --test tests/flow09-independent-practice.test.js tests/learning-loop.test.js tests/learn-hub.test.js tests/learn-first-loop.test.js tests/learn-today.test.js tests/next-step.test.js tests/original-problems.test.js tests/lesson-loop.test.js tests/practice-drafts.test.js tests/practice-resolver.test.js tests/curriculum.test.js tests/flow08-guided-retry.test.js
# 92 tests, 92 pass, exit 0

node tools/flow09-independent-practice-check.mjs --source
# Independent practice check passed: 82 checks, 14 destination link checks across 2 viewports.
# exit 0

node tools/learn-first-loop-check.mjs --source
# Learn first-loop check passed: 6 lesson visits across 2 viewports.

node tools/flow08-guided-retry-check.mjs --source
# Guided retry check passed: 12 mistake cases across 2 viewports (6 lesson visits).
```

After the integrator build, run the browser check on the built app:

```bash
node tools/flow09-independent-practice-check.mjs http://127.0.0.1:8766
```

## Limits

- Automated headless Edge check at 390x844 and 1440x900, not a physical phone,
  touch device or screen reader.
- Verification used `--source` because the integrator owns the single full
  build. The built-app run is still required (see status above).
- At phone width the Practice "Back to the lesson" chip is not visible in the
  Code stage. Its href is checked (visible in metadata at desktop, present at
  phone, HTTP 200) and used for the return navigation instead of being clicked
  while hidden.
- Draft restoration checks code text, the restored draft status label and the
  stored draft; it does not assert the exact caret offset.
- Only `values-types` bridges to a challenge; later lessons without a `problem`
  field keep their existing footer behavior.
- The independent challenge is one authored problem for this card. It is not
  added to the 27 Original challenges or the generated content problem index.

## Rollback

Revert the owned edits in:

- `app/curriculum.js` (remove `problem: 'cf-receipt-line'` from `values-types`)
- `app/practice-data.js` (remove the independent imports, detail lookup, list
  merge and fallback entry)
- `app/learn.js` (remove the independent import, challenge helpers, Apply It
  bridge attributes, footer/problem recommendation handling and workbench
  bridge helpers)
- `app/learning-loop-model.js` (restore the next-tutorial-before-next-problem
  ordering)
- `app/learn-redesign.css` (remove the FLOW09 block at the end)

Delete `app/independent-challenges.js`,
`tests/flow09-independent-practice.test.js`,
`tools/flow09-independent-practice-check.mjs` and this document, and remove the
two added tests from `tests/learning-loop.test.js`. Rebuild route assets and
rerun `tests/learn-hub.test.js`, `tests/learning-loop.test.js` and
`tools/learn-first-loop-check.mjs`. No storage keys, routes or data migrations
changed.

## 24 December 2026 follow-up

The 23 December E2 change retired the legacy `codefield.learn.v1` progress
mirror: Learn now reads completed lessons, drafts and resume state from the
shared `codefield.learner.v1` ledger, and the old key is read-only for
rollback. `tools/flow09-independent-practice-check.mjs` was updated to match:

- the reload-midway check now requires
  `progress.lessons["values-types"].completedAt` in the shared ledger instead
  of `codefield.learn.v1.completed`;
- the expected practice evidence key is `learn:<id>` in
  `codefield.learner.v1.drafts` (from `saveLearnDraft`), and the other checks
  already read the ledger for problem passes.

Re-verified on the 24 December build at phone 390x844 and desktop 1440x900:
`node tools/flow09-independent-practice-check.mjs http://127.0.0.1:8766`
passed 82 checks and 14 destination link checks with 0 failures. The shared
editor change in `app/lesson-loop.js` does not touch the values-types
checkpoint editor or the Practice editor.
