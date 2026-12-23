# One Learn hub (C01)

## Route rule

`app/learn-hub.js` is the Learn route map. `learn.html` is the one
learner-facing Learn hub. Three old URLs redirect to it with their query and
hash kept:

- `learn-v2.html`
- `beginner.html`
- `first-problem.html`

When an old link has `language=javascript|ruby|rust|go` and no `lesson`, the
redirect adds that language's first lesson. An explicit `lesson` always wins.
Other parameters such as `journey`, `course`, `path`, and `recall` are kept,
and the hash is kept too.

The dedicated tracks and labs stay separate because each has a distinct job
and a link back to Learn:

| Route | Role | Job | Link back |
| --- | --- | --- | --- |
| `learn.html` | hub | Guided lessons with checkpoints and Practice handoff | — |
| `learning-lab.html` | lab | Attention, memory, and practice course | `learn.html?lesson=ltl-01-loop` |
| `learning-paths.html` | lab | Skill-path overview with linked lessons | `learn.html?...` |
| `original-track.html` | track | 27 Codefield original challenges | `learn.html?lesson=forge-line-keeper-lamp` |
| `ruby-trail.html` | track | Ruby lessons, reference, and notebook | `learn.html?lesson=ruby-hello` |
| `rustlings.html` | track | Rustlings comparison and rebuilt track | `learn.html?lesson=rlm-01-first-contact` |
| `bug-hunt.html` | lab | Find the cause in broken code | `learn.html?recall=1` |

The primary navigation has one Learn entry (`./learn.html`). The combined
Learn catalog has 253 lessons and 16 tracks with no duplicate lesson or track
ID. Every first-lesson redirect resolves to a real lesson ID.

## One next-lesson rule

`nextLessonStep({sequence, currentLessonId, track, tracks, hasLesson})` owns
the footer decision for Learn:

1. The next lesson in the current track.
2. The first lesson of the next track.
3. The Learning Lab finish action for the reflective path.
4. The full path review for the final programming path.

`learn.js` calls this helper in its lesson footer.

## One Practice handoff

`learnPracticeHref({lessonId, problem, language, fromHref, storage})` uses U04
`contextHref` to send the learner to `problems-v2.html` with:

- `p=<problem>` and `mode=problem`;
- `lesson` and `fromLesson`;
- the same `language`, `project`, `file`, and non-conflicting context;
- other flow parameters from the current Learn link.

A runtime that does not match the target language is left out so Practice
derives the right one. `practiceNode()` in `learn.js` uses this helper.

## Shared completion and context

`readHubLessonCompletions(storage)` and
`recordHubLessonCompletion(storage, {lessonId, language, title})` adapt the U03
`codefield.learner.v1` ledger. The old `codefield.learn.v1` progress is
migrated into the ledger first; old keys are not deleted. Repeated completion
events dedupe by event ID. The Learning Lab course reads this shared map, so
Learn completion updates the Lab meter on its next render.

`resolveLearnContext()` and `rememberLearnContext()` use the U04 session
context. `learn.js` reads URL / saved session / Learn defaults, opens the
saved lesson or language when the URL does not name one, shows the first U04
recovery message when an ID is missing, and remembers the current lesson and
language when a lesson opens.

## Verification

- `node --test tests/learn-hub.test.js` covers the route map, real alias
  redirects (query and hash kept, first-lesson rule), unique catalog IDs,
  first-lesson IDs, next-lesson transitions, Practice handoff context, shared
  completion dedupe, Original track ledger reads, Bug Hunt migration and ledger
  reads/writes, and the Learn source wiring.
- `node tools/learn-hub-check.mjs` checks the route map against the real
  surface catalog, page files, back-link evidence, and curriculum. It writes
  `.cache/qa/learn-hub.json`.

## Honest gaps

- Rustlings lab state (momentum, lab checkpoints, retrieval answers, awards,
  XP and combos) now reads and writes the U03 ledger through
  `rustlingsLabSnapshot` and `updateRustlingsLabState`.
- `learn.js` now reads completed lessons, drafts and the resume lesson from the
  U03 ledger through `learnProgressSnapshot` and writes drafts and resume
  through `saveLearnDraft` and `saveLearnResume`. It no longer writes
  `codefield.learn.v1`; the old key stays read-only for rollback.
- The Learn catalog and shared path picker now read active-lesson and
  completed-lesson state from the U03 ledger through `learnCatalogSnapshot`
  after migration, instead of reading `codefield.learn.v1` directly. The old
  key stays read-only.
- `learning-paths.js` now reads its Practice attempts, Learn completions, and
  recall snapshot from `learningPathsSnapshot(storage)` in the U03 ledger after
  one-time migration, instead of reading `codefield.practice.v1` or
  `codefield.learn.v1` directly.
- `learning-lab-state.js` now reads and writes the Learning Lab myth,
  interleave, and planner state in the U03 ledger; `codefield.learninglab.v1`
  migrates once and is never written.
- `problem-trails.js` now reads and writes its attempts, drafts, visited
  problems, achievements, bookmarks, trail labs, trail view, checkpoints and
  last-problem state through the U03 ledger adapters, migrating the old
  Practice and trail keys once and keeping them read-only. A removed bookmark
  is not resurrected by the old key.
- `book-progress.js` now reads and writes Book Studio chapter and checkpoint
  progress in the U03 ledger, migrating `codefield.books.progress.v1` once and
  keeping the old key read-only. A refreshed chapter/checkpoint is not added
  back by the old key after the learner unchecks it.
- `ruby-trail.js` now reads and writes the U03 ledger through
  `rubyTrailState` / `saveRubyTrailState` (migrating `codefield.ruby-trail.v1`
  once), and `original-track.js` now migrates once with `migrateLearnerState`
  and reads solved challenges from `solvedProblemKeys(readLearnerState(...))`
  instead of `codefield.practice.v1`. `bug-hunt.js` now migrates
  `codefield.bughunts.v1` drafts and solved hunts into the U03 ledger once and
  reads/writes drafts, diagnoses, and solved hunts through `bug-hunt:` entries
  instead of the old local record. The old key is left for rollback.
- Ruby Trail and Original Track now call the shared `nextLessonStep` helper
  for their next control (23 December 2026), so the separate track pages
  follow the same next-in-sequence rule as Learn. Ruby Trail keeps its own
  previous control and lesson list, and Original Track keeps its chapter list
  and `?problem=` navigation; the helper only supplies the next lesson id.
- The site build (`npm run build`) ran after this card and rebuilt the route
  bundles. The focused Node checks pass. No browser run was done for this card,
  so the rendered Learn UI is not tested.
