# One learner state and progress ledger (U03)

Status: **partial adoption**. The versioned record, event dedupe, queries,
migration, tests, and backup round-trip are in place. Learn mirrors lesson
completion into the ledger through `learn-hub.js`. Practice credits solves and
trail rounds through `practice-loop.js`. Playground resume reads Continue from
the ledger through `next-step.js`. Ruby Trail reads and writes its done flags
and notes through the ledger adapters (`rubyTrailState`,
`saveRubyTrailState`), migrating the old `codefield.ruby-trail.v1` key once at
page load. The Learn catalog and shared path picker read active and completed
lesson state through `learnCatalogSnapshot` from the ledger. Book Studio reads
and writes its chapter/checkpoint progress in
the ledger through `app/book-progress.js`, migrating
`codefield.books.progress.v1` once and keeping it read-only. Problem Trails
reads and writes its attempts, bookmarks, visited problems, achievements,
trail labs, trail view, checkpoints and last-problem state in the ledger
through `problemTrailsSnapshot` / `updateProblemTrailsState`. Other bundled
pages still write old keys.

## One key, one shape

- Storage key: `codefield.learner.v1`
- Version: `1`
- Mode: local only. Old storage keys are read but never changed or deleted by
  migration, so a failed rollout cannot lose work.
- Backup already covers the key because `app/backup.js` accepts every
  non-sensitive `codefield.` key. A backup export and restore returns the same
  ledger JSON.

```js
{
  version: 1,
  updatedAt: "2026-12-18T12:00:00.000Z",
  activity: { "lesson:welcome": { id, kind, surface, targetId, at, ... } },
  progress: {
    lessons: { welcome: { lessonId, language, completedAt, eventId, surfaces, keys } },
    problems: { "two-sum": { key, slug, variant, passed, runs, at, language, surfaces } },
    trails: { "ruby-trail:learn:0": { trailKey, done, at, source } },
    books: { bookId: { completedChapters, completedCheckpoints, lastChapterId, updatedAt } },
    labs, answers, awards, xp, combo, bestCombo,
    solutions, achievements, practiceVisited, bookmarks, trailLabs,
    trailsView, trailChecks, practiceDraftMeta,
    recall, learningLab, studyBoard, workspace, workspaceDraft,
    rubyTrail, customPath, path, notes
  },
  drafts: {
    "learn:welcome:python": { key, surface, targetId, language, code, cursor, lastRun, updatedAt, sourceKey }
  },
  recent: [{ kind, targetId, surface, title, language, at, href }],
  resume: {
    last: { surface, kind, targetId, title, language, view, href, at },
    bySurface: { learn: {...}, practice: {...}, playground: {...} }
  }
}
```

`activity` is the event log. Progress records hold one credit per target:
a lesson is keyed by `lessonId`, a solved problem by `slug` (plus `:harder` for
the variant), and a trail by its trail key. Surfaces read the same records
through `surfaceProgress`, so a completion recorded on Learn is shown once on
Learn, Practice, and Trail.

## API

`app/learner-state.js` is data-only and Node-testable.

- `emptyLearnerState()`, `normalizeLearnerState(value)`
- `readLearnerState(storage?)`, `writeLearnerState(storage, state, {now})`
- `recordEvent(state, event, {now})` → `{state, applied, reason?}`.
  The input state is not changed. A duplicate event ID returns `applied: false`
  and adds no credit.
- `recordLessonCompletion(state, event)`,
  `recordProblemAttempt(state, event)`, `recordTrailCompletion(state, event)`,
  `recordLearningEvidenceEvent(state, event, options)` (2.0 wrapper: forces
  `kind: 'learning.evidence'` and delegates to `recordEvent`; no new key)
- `updateLearnerState(storage, event, options)` reads, records, and saves when
  the event is new.
- `saveDraft(state, draft)`, `getDraft(state, key)`
- `continueLearning(state, {surface, lessons, context})` → one resume item
- `nextStepFor(state, {surface, context, lessons, problems, trails})` → one
  next action for Learn, Practice, Trail, or Playground
- `resumeFor(state, surface?)`, `recentItems(state, limit)`
- `completedLessonIds`, `solvedProblemKeys`, `completionSummary`,
  `surfaceProgress(state, surface)`
- `rubyTrailState(state)` → `{done, notes}` for the Ruby Trail page;
  `saveRubyTrailState(storage, {done, notes}, {now})` records one
  `trail.complete` event per new done key (`ruby-trail:<track>:<index>`, stable
  id `ruby-trail:complete:<key>`), keeps `progress.rubyTrail`, and never writes
  the old key

### Event kinds

| Kind | Target | Effect |
| --- | --- | --- |
| `lesson.complete` | lesson ID | One lesson completion, one resume record |
| `problem.attempt` | slug, optional variant | Updates runs/pass; one solved credit per key |
| `trail.complete` | trail key | One trail completion |
| `book.chapter`, `book.checkpoint` | book ID + section in `meta` | Updates book progress arrays |
| `draft.save` | draft key in `meta.key` or target | Upserts one draft and recent item |
| `visit`, `open` | target ID | Adds one recent item |
| `learning.evidence` | `<conceptId>::<sourceId>` | Stored in `activity` only; read by the 2.0 evidence helpers |

Every event needs a stable `id`, a valid `kind`, and an ISO `at` (defaults to
the supplied `now`). Other kinds are stored in `activity` only.

## 2.0 learning evidence

2.0 concept evidence uses the same `codefield.learner.v1` ledger. It adds no
storage key, no top-level field, and no lesson/problem credit. One record in
`activity` has this shape:

```js
{
  id: "evidence:tracing-state:trace:practice:trace-1",
  kind: "learning.evidence",
  surface: "practice",
  targetId: "tracing-state::trace-1",
  at: "2026-12-18T12:00:00.000Z",
  meta: {
    conceptId: "tracing-state",
    level: "trace",          // recognize | predict | trace | debug | build | explain | transfer
    result: "pass",          // pass | fail | partial
    source: "practice",      // lesson | practice | project | recall | today | trace | coach
    sourceId: "trace-1",
    at: "2026-12-18T12:00:00.000Z",
    detail: "Named the aliased list",
    confidence: 0.75        // optional, clamped 0..1
  }
}
```

- **Writer:** `app/learning-evidence.js` is the only 2.0 writer.
  `recordLearningEvidence(state, input, {now, allowUnknownConcept, eventId})`
  validates the input, rejects an unknown concept unless
  `allowUnknownConcept` is set, and records through the ledger.
- **Dedupe:** the event id is
  `evidence:<concept>:<level>:<source>:<sourceId>`. Repeating the same concept,
  level, source, and sourceId returns `{applied: false, reason: 'duplicate'}`
  even if a new `eventId` is supplied. A new level or source creates a new
  record.
- **Invalid input:** returns `{applied: false, reason: 'invalid', issues}` and
  does not change the ledger.
- **Readers:** `normalizeLearningEvidence(input, {allowUnknownConcept})`,
  `listLearningEvidence(state, {since})` (oldest first), and
  `evidenceByConcept(state)` (highest passing level, passed levels, attempts,
  last result). Only `result: 'pass'` raises `highestLevel`; `fail` and
  `partial` still count as attempts and update `lastAt` / `lastResult`.
- **Legacy rule:** old keys stay read-only. Migration imports old completions,
  drafts, and state into the ledger and never edits or deletes old keys.
  Recording 2.0 evidence on a migrated ledger leaves every old key
  byte-for-byte unchanged and writes only `codefield.learner.v1`.

## Queries

- `continueLearning` prefers the named surface resume, else the last resume,
  else the first incomplete lesson in the supplied order, else the Playground.
- `nextStepFor` returns one action for the context: finish or start a lesson,
  retry or find the next unsolved problem, continue the current trail, or open
  the last Playground draft.
- `surfaceProgress(state, surface)` returns the same lesson list and counts on
  every surface, plus solved problems and done trails.

## Migration

`app/learner-state-migrate.js` exports:

- `LEGACY_KEYS`: Learn, Practice, practice last/visited/achievements/path,
  Recall v2/v1, Learning Lab, study board, book progress, Ruby Trail, trail
  bookmarks/labs/view/checks, workspace and its draft, notebook.
- `readLegacyStorage(storage)` → `{entries, errors}`
- `migrateLegacyEntries(entries, {state, now})` → `{state, changed, migratedKeys}`
- `migrateLearnerState(storage, {state, now, write})` → the same plus `saved`
  and `errors`
- `needsMigration(storage)`

Migration is additive and idempotent:

- Old keys stay exactly as they were.
- Stable legacy event IDs dedupe completions on a second run.
- Existing ledger values win over legacy values (newer drafts, lesson
  completions, problem runs, resume records, books, and maps).
- A legacy `practice.last` record wins over legacy attempt rows for the
  practice resume, but not over an existing ledger resume.
- Workspace drafts and notebook code become `playground:<language>` and
  `notebook:<title>` drafts. Opaque stores such as Recall, Learning Lab, and
  Study Board are copied whole into `progress`.
- Corrupt legacy JSON is reported in `errors` and skipped; storage is never
  thrown.

## Tests

`node --test tests/learner-state.test.js` covers 18 cases:

- Event dedupe and no double credit, including the `learning.evidence` wrapper.
- 2.0 evidence normalisation, invalid input, unknown-concept rejection,
  duplicate dedupe, one-key persistence, chronological listing, highest
  passing level, and unchanged legacy migration in
  `tests/learning-evidence.test.js`.
- Learning graph concepts and level ranking in `tests/learning-graph.test.js`.
- One lesson completion seen once by Learn, Practice, and Trail views.
- Problem attempts, variants, and trail completions.
- Continue and next-step queries for all four surfaces.
- Drafts, recent order, resume records, storage round-trip, reload, blocked
  storage, and full storage.
- Full legacy migration with all old keys and exact old-key preservation.
- Idempotent migration, newer-ledger priority, corrupt legacy data, backup
  export/restore, and the pure migration API.
- Ruby Trail migration once from the old key, the page read from the shared
  ledger, the page write into the ledger (no old-key write, no duplicate
  event, full/blocked storage safe), and the page source import check.
- Learning Lab state migration from `codefield.learninglab.v1`, ledger-only
  writes, old-key preservation, newer-ledger priority, and source wiring in
  `tests/learning-lab.test.js`.
- Learning Paths migration and ledger-backed attempts, completions, and recall
  snapshot in `tests/learn-hub.test.js`.

## Performance

`migrateLegacyEntries` returns after one normalization when there are no legacy
entries. Migration and storage updates use the internal `recordEventInPlace`
helper on a freshly normalized ledger instead of cloning the whole ledger for
each event. Public `recordEvent` stays immutable. `updateLearnerState` writes
the normalized result without a second normalization.
`readHubLessonCompletions` and `recordHubLessonCompletion` reuse the migrated
state when the migration write succeeds, and fall back to the stored ledger if
the write fails.

Reproduce the model timings with `node tools/perf-module-check.mjs`. It also
checks that `next-step.js` stays decoupled from the Learn hub and prints the
current built route JS total. The benchmark profile has 120 ledger lessons, 160
legacy Learn completions, and 120 legacy Practice attempts. One local run:

- repeated migration of that profile: 246.3 -> 7.15 ms;
- `readHubLessonCompletions` on that profile: 454.7 -> 6.86 ms;
- first migration of a fresh legacy profile: 64.7 -> 2.74 ms;
- migration of a ledger with no legacy keys: 1.64 -> 0.69 ms;
- `updateLearnerState` on a 120-lesson ledger: 0.53 ms;
- `pageFlow` on a 120-lesson ledger: 2.28 ms.

These are model timings, not a browser profile. Values vary by machine.

## Honest gaps

- Learning Lab myth, interleave, and planner state now uses the ledger through
  `readLearningLabState` / `writeLearningLabState`; `codefield.learninglab.v1`
  migrates once through `migrateLearnerState` and stays read-only.
- `app/learning-paths.js` now reads attempts, lesson completions, and the recall
  snapshot from `learningPathsSnapshot(storage)` after migration instead of
  reading `codefield.practice.v1` and `codefield.learn.v1` directly.
- Book Studio chapter/checkpoint progress now uses `readBookProgress` /
  `writeBookProgress` in `app/book-progress.js`; `codefield.books.progress.v1`
  migrates once through `migrateLearnerState`, stays read-only, and is never
  written again. Once book records exist in the ledger they are trusted, so an
  unchecked chapter or checkpoint is not resurrected by the old key.
- Problem Trails now uses `problemTrailsSnapshot(storage)` and
  `updateProblemTrailsState(storage, patch)` from `app/learner-state-migrate.js`.
  It migrates its old Practice/trails keys once, sets
  `progress.problemTrailsMigrated`, keeps trail checks and maps in the ledger,
  and never writes the old keys. Once migrated, the ledger wins so a removed
  bookmark is not resurrected.
- `migrateRemaining` now copies legacy `practice.visited` values into
  `progress.practiceVisited`, and book records already in the ledger win as a
  whole instead of unioning legacy arrays.
- `learn-catalog.js` and `learn-path-picker.js` now read active-lesson and
  completed-lesson state through `learnCatalogSnapshot(storage)` after
  migration instead of reading `codefield.learn.v1` directly. A legacy `lastId`
  is kept as the Learn resume record, not a fake lesson completion.
- Rustlings lab state now uses `rustlingsLabSnapshot(storage)` and
  `updateRustlingsLabState(storage, patch)` from `app/learner-state-migrate.js`.
  Momentum, lab checkpoints, retrieval answers, awards, XP and combos migrate
  once from `codefield.learn.v1`, set `progress.rustlingsLabMigrated`, and the
  ledger wins after that. The old Learn key is no longer written for these
  fields and stays read-only for rollback.
- Learn progress now reads and writes the U03 ledger through
  `learnProgressSnapshot`, `saveLearnDraft` and `saveLearnResume` in
  `app/learner-state-migrate.js`; `learn.js` no longer writes
  `codefield.learn.v1`, and the old key stays read-only for rollback.
- The remaining surfaces must flush an event at their existing completion
  points and read `nextStepFor` when they adopt the ledger.
- Book Studio books in IndexedDB and workspace library files remain owned by
  C04/R01; migration copies their progress keys only.
- Migration does not remove old keys. Cleanup waits for R01 after a compatibility
  window.
