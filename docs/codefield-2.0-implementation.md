# Codefield 2.0 implementation contracts

Status: Phase 0 foundation and early Phase 1 slices shipped (18 December 2026); the v2 packs now load into the default Learn catalog and the native adapter keeps their v2 data (LD08, 19 December 2026); Learn has a dedicated lesson-loop UI for steps, practice, trace fixtures and projects, Python and JavaScript write/debug/extend practice items with tests run through the browser worker, the 7 Boot.dev Path tracks appear in Learning Paths with the 2.0 lesson contract on all 60 shipped lessons (21 December 2026), and native Bash/Git/SQL/Go code and trace runners close the runnable-code, code-gate, and trace gates (21 December 2026); the Learn lesson loop now renders pack media with alt text, captions, transcript and captions text and pack review cards with revealable answers and Recall-ledger evidence (23 December 2026).
This file pins the shared shapes used by the 2.0 work and records what shipped,
what was checked, and what remains open. [codefield-2.0-spec.md](codefield-2.0-spec.md)
stays the product source of truth.

## Scope of this pass

Phase 0 foundation plus the first Phase 1 slices:

- learning graph and evidence ledger contract;
- Open Learning Pack format 2 with executable reference checks;
- Recall Deck v2 card kinds and source links;
- next-best-action and Today model with weak concepts and active project;
- prediction lock in the lesson workbench;
- local learning-measure export;
- Stage 0–2 reference packs (BookBot, Fix-It Pack) after the pack format lands.

Non-goals: Project Studio runner/Docker, Tier B trace transports, new routes,
hosted checks, and visual restyling. Do not change the capability registry or
claim a language Trace status of `ready`.

## Shared data shapes

### Concepts — `app/learning-graph.js` (foundation, already written)

```js
concept = {
  id,                 // lowercase slug, stable
  title,
  stage,              // 0..8
  prerequisites: [],  // concept ids
  languageNeutral,    // default true
  misconceptions: [],
  resourceRefs: [],   // https URLs
  lessonIds: [],
  projectIds: []
}
```

Exports: `CONCEPT_LEVELS`, `EVIDENCE_RESULTS`, `STAGE_DEFINITIONS`,
`CONCEPTS`, `normalizeLevelId`, `isEvidenceResult`, `evidenceRank`,
`listConcepts({stage})`, `getConcept(id)`, `stageForConcept(id)`,
`conceptsForLesson(lessonId)`, `prerequisitesFor(id)`, `conceptOrder(id)`,
`validateConceptCatalog(concepts?)`.

Evidence levels, low to high: `recognize` (1), `predict` (2), `trace` (3),
`debug` (4), `build` (5), `explain` (6), `transfer` (7).
Evidence results: `pass`, `fail`, `partial`.

### Evidence events — `app/learning-evidence.js` + `app/learner-state.js`

One record in the existing ledger (`codefield.learner.v1`) activity map:

```js
{
  id,                       // "evidence:<concept>:<level>:<source>:<sourceId>" unless eventId given
  kind: 'learning.evidence',
  surface,                  // learn | practice | project | ... (learner-state normalizes unknown to app)
  targetId,                 // "<conceptId>::<sourceId>"
  at,                       // ISO string
  meta: {
    conceptId, level, result, source, sourceId,
    at, detail, confidence?  // confidence 0..1
  }
}
```

`source` is one of `lesson`, `practice`, `project`, `recall`, `today`,
`trace`, `coach`. `sourceId` is required. The record helper returns
`{state, applied, reason?, issues, record, evidence}`. Duplicate records
(same concept, level, source, sourceId) return `applied: false, reason:
'duplicate'`. Invalid input returns `reason: 'invalid'` with `issues`.
Existing ledger fields and old keys must not change shape or get deleted.
`learner-state.js` adds `recordLearningEvidenceEvent(state, event, options)` as
a convenience wrapper that delegates to `recordEvent` with
`kind: 'learning.evidence'`; it must not add a second storage key.

Read helpers in `app/learning-evidence.js`:
`normalizeLearningEvidence(input, {allowUnknownConcept})` →
`{ok, evidence, issues}`;
`recordLearningEvidence(state, input, options)` → as above;
`listLearningEvidence(state, {since})` → records sorted by `at`, then `id`;
`evidenceByConcept(state)` → map keyed by conceptId with
`{conceptId, highestLevel, highestRank, passedLevels[], attempts, lastAt, lastResult}`.
Only `result: 'pass'` raises `highestLevel`.

### Open Learning Pack format 2 — `sdk/learning-pack/index.js`

Backward compatibility is required: every v1 pack and every existing adapter
test must keep working. Version rules:

- `LEARNING_PACK_VERSION = 2`; `LEARNING_PACK_LEGACY_VERSIONS = Object.freeze([1])`.
- `readLearningPack` accepts version 1 or 2. Version 1 input normalizes with
  `version: 1` and empty v2 arrays. A pack with no `version` defaults to 2.
  A version other than 1 or 2 (for example 3 or 99) fails with an issue at
  `version`. `isLearningPack` accepts 1 or 2.
- Native Codefield adapter conversions (`fromContentPack`, `fromProblemPack`)
  may keep emitting version 1; they must stay valid and round-trip.
- `createLearningPackDraft` emits version 2 and empty v2 arrays.
- Additive v2 fields are optional on v1 packs and ignored only where v1 has no
  place for them; validation below applies whenever the field is present.

New top-level arrays (normalized to `[]` when absent):

| Field | Shape |
| --- | --- |
| `concepts[]` | `{id, title, summary, stage, prerequisites: [conceptId], languageNeutral: true, misconceptions: [string], resourceRefs: [https URL]}` |
| `projects[]` | `{id, title, goal, language, conceptIds: [], estimateMinutes, milestones: [{id, title, doneWhen, tests: [{name, command}], reflectionPrompt}], tests: [{name, command, hidden}], rubric: [string], artifact: {type, description}, tools: [string]}` |
| `media[]` | `{id, type: 'diagram' \| 'narration' \| 'image' \| 'chart', alt, caption, transcript, captions, src, tutorialId}` |
| `review[]` | `{id, tutorialId, conceptId, kind: 'quiz' \| 'predict' \| 'next-step' \| 'spot-bug' \| 'write' \| 'explain', prompt, answer, options: [], intervalDays}` |

New optional tutorial fields:

| Field | Shape / rule |
| --- | --- |
| `conceptIds[]` | concept ids defined in the pack; must resolve |
| `steps[]` | `{id, type: 'read' \| 'predict' \| 'trace' \| 'debug' \| 'explain' \| 'build' \| 'quiz', title, prompt, conceptId, required}`. `id` slug; `type` required. `prompt` required for every type except `read`. `conceptId` resolves when present. When `steps` is non-empty it must contain at least one `predict`, one `trace`, and one of `debug`, `build`, or `quiz`. Step ids are unique within the tutorial. |
| `traceFixtures[]` | `{id, conceptId, language, code, expected: {output, minSteps, facts: [string]}}`. Requires at least two `expected.facts`. Reject a hand-authored `expected.steps` array or `expected.trace` object (trace truth comes from running code, not a drawing). Require either `expected.output` (string) or `expected.minSteps` (positive integer), and at least one fact per fixture. `language` required slug. |
| `practice[]` | `{id, kind: 'predict' \| 'trace' \| 'write' \| 'debug' \| 'explain' \| 'extend', prompt, conceptId, language, starter, solution, hints: [string], tests: [{args, expected}], answer, options: [], rubric: []}`. `write`, `debug`, and `extend` require at least one test. `predict`, `trace`, and `explain` require `answer` text or `options` with an answer. |
| `hints[]` | `[{level: 1..4, text, evidence?}]`. Level 1 clarify, 2 point, 3 plan, 4 reveal. At least two hints with distinct levels when the tutorial has `steps` or `practice`; level 4 text must not be the only hint. |
| `variants[]` | `{language, title?, summary?, sections?, checkpoint?}` optional per-language overrides; `language` must be a lowercase slug. Overrides do not erase shared concept ids. |

Cross-reference rules:

- Concept ids are unique across `concepts`, tutorials, problems, sets, and
  paths; a concept cannot share an id with a tutorial/problem/path. Prerequisite
  cycles in `concepts` are rejected. Unknown concept ids in tutorials, steps,
  practice, trace fixtures, projects, reviews, and media fail with the exact
  indexed path.
- Project milestones and ids are unique; at least one milestone, one rubric
  item, and one non-empty artifact description; each milestone has `doneWhen`.
- Review `tutorialId` resolves to a tutorial when present; `quiz` reviews need
  `options` (2+) and `answer` as zero-based index or letter; other kinds need
  an `answer` string.
- Media narration requires `transcript`; diagram/image/chart require `alt`.
  `tutorialId` resolves when present.
- Every trace fixture, practice item, hint, project, media item, and review is
  preserved by `defineLearningPack` and exported by `exportLearningPack`.
- `learningPackStats` adds `concepts`, `projects`, `traceFixtures`, `practice`,
  `reviews`, and keeps all existing fields.
- Docs `docs/learning-pack-format.md` add a v2 section with a compact example
  and the versioning rule. The JSON schema `sdk/learning-pack/learning-pack.schema.json`
  adds `version: enum [1, 2]` and describes the v2 fields.
- Reference pack `examples/learning-packs/learning-loop-2.0.learning-pack.json`:
  id `learning-loop-v2` (the format slug rule rejects dots), version 2, one Python lesson "Predict before you run"
  with concept `predict-before-run`, steps covering read/predict/trace/explain/
  quiz, practice items, at least two hints, one trace fixture with real expected
  output, one media narration transcript, one review card, and one project
  `bookbot` with three milestones. Every code sample must be short and real.
  Add a test that runs the fixture code with the host runtime when available
  (or `node` for a JS fixture) and checks the expected output; no hand-written
  trace steps.

### Recall Deck v2 — `app/recall-model.js` + `app/recall-deck.js`

- Card kinds: `quiz`, `predict`, `next-step`, `spot-bug`, `write`, `explain`,
  `checkpoint`, `bug`, `problem`. `LEDGER_KINDS` stays the stored state card
  kinds; add exported `RECALL_CARD_KINDS` with the full list.
- Open/reveal card kinds (no multiple-choice options): `checkpoint`, `bug`,
  `problem`, `spot-bug`, `write`, `explain`. Existing `quiz` cards stay
  multiple-choice. `predict` and `next-step` are multiple-choice when `options`
  has 2+ entries; otherwise they behave as open cards with `answerText`.
- Every card carries optional `sourceId` (lesson/problem/pack id) and
  `conceptId`. `buildLedgerCards(state)` reads ledger evidence records written
  by `app/learning-evidence.js` (`kind: 'learning.evidence'`) and creates
  open cards for failed or partial evidence at `predict`, `trace`, `debug`,
  `explain`, or `transfer`, deduped by card id
  `evidence::<conceptId>::<level>::<sourceId>`. Card fields:
  `{id, kind, prompt, answerText, conceptId, sourceId, lessonTitle, trackTitle,
  always: true}`. Do not create duplicates for the same idempotency key.
- Existing quiz, checkpoint, bug, problem cards keep IDs and behavior. v1/v2
  recall state still normalizes; add `sourceId` and `conceptId` retention in
  `normalizeCard` and `normalizeRecallState` cards.
- `recall-deck.js` labels new kinds (for example `PREDICTION RECALL`,
  `NEXT-STEP RECALL`, `BUG RECALL`, `EXPLANATION RECALL`, `WRITE-FROM-MEMORY
  RECALL`) and renders open cards with reveal; multiple-choice `predict` /
  `next-step` cards use the normal option buttons. Link back to `href` when
  present; no new storage.
- `reviewRecallCard` / `recallQueue` behavior stays compatible. No new
  scheduler.

### Learning loop / Today model — `app/learning-loop-model.js` + `app/learning-loop.js`

Contract signatures:

```js
nextBestAction({
  state, cards, lessons, completedIds, currentLessonId, path, attempts,
  language, hrefs, now,
  activeProject,          // {id,title,milestone,nextTest,href,lastEditedAt} optional
  plan                    // {weeklyIntent,minutes} optional
})
```

- Reads learning evidence via `listLearningEvidence` / `evidenceByConcept`.
- Adds a `weak-concept` action when a concept has failed/partial evidence or
  only low-level evidence and no later pass at a higher or equal level:
  title names the concept and next missing level, `why` names the actual
  evidence (for example "Your last predict check failed" or "You passed
  predict; no trace evidence yet"), `href` points to the first mapped lesson
  (or `base.learn`), `label` = `Practice this concept`, `kind` = `'concept'`.
  Do not invent a weak concept when no evidence exists.
- Adds an `active-project` action when `activeProject` has a title and a next
  step: title `Continue “<project>”`, `why` names the current milestone or
  next test and time since last edit in plain words when available, `kind` =
  `'project'`, `href` = safe project href (default `./projects.html`).
- Existing due-review, checkpoint-retry, bug-retry, weak-quiz, next-tutorial,
  next-problem, new-recall, and fallback actions keep their order and
  behavior when the new inputs are absent. Due review stays first.
  Add alternatives beyond the first four if useful but keep `alternatives`
  limited to 4.
- Export `buildTodayModel({state, cards, lessons, completedIds, currentLessonId,
  path, attempts, language, hrefs, now, activeProject, plan})` returning:
  `{continueAction, alternatives, dueCount, dueMinutes, weakConcept,
  activeProject, plan, recentTraceInsight}`. `continueAction` is
  `nextBestAction(...).primary`; `dueCount` = due cards count; `dueMinutes` =
  `Math.max(1, Math.ceil(dueCount / 5) * 2)` when >0 else 0; `plan` is a copy
  with safe defaults (`weeklyIntent: ''`, `minutes: 0`) and no guilt copy;
  `recentTraceInsight` is the latest passing `trace` evidence detail or a
  plain empty string. No storage, no DOM, no scoring.

`learning-loop.js` renders the existing Next Best Action panel with new kind
labels (`concept`, `project`). Keep hooks and events unchanged. Add
`renderTodaySummary(host, options)` or internal improvements only if they fit
the existing `.loop-next` surface; do not add a route.

### Prediction lock — `app/prediction-lock.js`, lesson workbench

Pure API:

```js
createPredictionLock({
  id, lessonId, conceptId, prompt, kind: 'choice' | 'output' | 'line',
  options: [], answer, explanation, input?: ''
})
```

- Returns `{ok, lock, issues}` where `lock` has stable `id`, `kind`, `prompt`,
  `options`, `answer`, `answerText`, `explanation`, `lessonId`, `conceptId`,
  `status: 'open'`; invalid config returns `ok: false` with indexed issues.
  `choice` needs 2+ options and an answer index (or letter). `output` and
  `line` need a string `answer`; normalized comparison trims outer whitespace
  and normalizes CRLF, and line answer accepts a 1-based integer or line text.
- `commitPrediction(lock, response)` returns a new lock with `status:
  'correct'` or `'incorrect'`, `response`, `committedAt` (caller passes `now`),
  and `delta` text; it never exposes `answer` before commit. "I don't know" is
  `skipPrediction(lock, now)` → `status: 'skipped'`, result `'partial'`.
- `revealPrediction(lock)` only reveals answer after a commit or skip, and
  reports `revealed: true`.
- `predictionEvidence(lock)` returns `{conceptId, level: 'predict', result:
  'pass' | 'fail' | 'partial', source: 'lesson', sourceId, detail}` for the
  ledger, or `null` when the lock is still open.
- `predictionForLesson(lesson)` reads optional `lesson.prediction` first;
  otherwise uses the first quiz section whose `question` matches /^(what|which|
  how many).*(print|output|return|result)/i to create a choice lock, otherwise
  returns `null`. Existing lessons without a prediction stay unchanged.
- Mount `mountPredictionLock(host, {lock, onEvidence, storage?})` in
  `app/learn.js` for the active lesson when `predictionForLesson(lesson)`
  returns a lock. Render a compact card using classes `prediction-lock`,
  `prediction-options`, `prediction-feedback`, `prediction-actions` in new
  `app/prediction-lock.css`; add the stylesheet to `app/learn.html` deferred
  `data-sources` (the build tool rewrites the hash). Keep the checkpoint's Run
  button enabled at all times; the lock is a learning step, not a gate that
  breaks existing journeys. On commit/skip, call `recordLearningEvidence` via
  `readLearnerState` / `writeLearnerState` or `updateLearnerState` and refresh
  the learning loop when present. Reuse existing storage helpers; do not add a
  new storage key for the lock result. The lock can reset when switching
  lessons. Add optional `prediction` objects to two existing lessons in
  `app/curriculum.js` (for example `values-types` and `arrays-loops`) using
  output or choice predictions phrased in plain English; add tests.
- Keyboard and screen-reader labels: radio group for choice, text input for
  output/line, `aria-live` feedback, buttons "Lock prediction", "Show me",
  "Reveal answer" (only after commit/skip).

### Measurement export — `app/learning-measure.js`

Pure local module (no DOM, no network, no telemetry):

- `exportLearningReport(state, {now, includeCode = false})` returns a JSON-safe
  object: `{format: 'codefield-learning-report', version: 1, generatedAt,
  concepts: [{conceptId, stage, title, highestLevel, passedLevels, attempts,
  lastAt}], evidence: [{conceptId, level, result, source, at, detail}],
  funnel: {lessonsCompleted, problemsSolved, evidenceCount,
  predictAttempts, traceAttempts, projectsBuilt}, outcomes: {firstPassRate,
  delayedReviewRate, delayedReview7DayRate, delayedReview30DayRate,
  hintIndependenceRate, projectCompletionRate}}`.
  Rates are `null` when the denominator is zero, never invented. Do not
  include learner code, drafts, or raw storage keys. `includeCode` is accepted
  for forward compatibility and must not add code in v1.
- `measurementSummary(state, {now})` returns the compact counts/rates.
- `validateLearningReport(report)` returns `{ok, issues}` and rejects wrong
  format/version, non-JSON values, missing paths, and rates outside 0..1 or
  null.
- `app/learning-evidence.js` is the only writer of evidence. `learning-measure`
  reads the ledger (`readLearnerState`) and existing `recall-model` evidence
  for review rates; do not mutate state.
- Tests `tests/learning-measure.test.js`, CLI check
  `tools/learning-measure-check.mjs` validates a seeded ledger report and
  prints a concise pass line. Docs `docs/learning-measure.md` describe fields,
  privacy, and how to export locally.

### Pack v2 content packs (Wave 2, after format v2 lands)

- `examples/learning-packs/bookbot.learning-pack.json`: version 2 Python
  project pack for Stage 1 BookBot (read file, count words, top words, missing
  file, tests, three milestones, hints, predict checks, review cards).
- `examples/learning-packs/fix-it-pack.learning-pack.json`: version 2 pack with
  five small failing programs covering off-by-one, wrong branch, alias
  mutation, missing return, and boundary; each has a debug practice item,
  hints, tests, and a review card.
- Tests validate both packs, run every runnable Python example with the host
  runtime when available (`python3`/`python`), and skip execution with an
  explicit note if no Python runtime is installed. Never claim execution that
  did not happen.

## Owner table — Wave 1

| Card | Owns (may write) | Must not touch |
| --- | --- | --- |
| Foundation (done) | `app/learning-graph.js`, `tests/learning-graph.test.js`, `docs/codefield-2.0-implementation.md` | Everything below |
| Pack v2 | `sdk/learning-pack/index.js`, `sdk/learning-pack/learning-pack.schema.json`, `docs/learning-pack-format.md`, `examples/learning-packs/learning-loop-2.0.learning-pack.json`, `tests/learning-pack.test.js`, `tools/learning-pack.js`, `sdk/learning-pack/README.md` | `app/*`, `tests/learning-graph.test.js`, build output |
| Evidence | `app/learning-evidence.js`, `app/learner-state.js`, `tests/learning-evidence.test.js`, `tests/learner-state.test.js`, `docs/learner-state.md` | `tests/learning-graph.test.js`, `app/learning-graph.js`, other app modules |
| Recall v2 | `app/recall-model.js`, `app/recall-deck.js`, `tests/recall.test.js` | `app/learning-loop*`, `app/learn.js`, pack SDK |
| Learning loop | `app/learning-loop-model.js`, `app/learning-loop.js`, `app/learning-loop.css`, `tests/learning-loop.test.js` | `app/recall-model.js`, `app/learn.js`, `app/learning-graph.js` |
| Prediction | `app/prediction-lock.js`, `app/prediction-lock.css`, `app/learn.js`, `app/learn.html`, `app/curriculum.js`, `tests/prediction-lock.test.js` | `app/learning-evidence.js`, `app/learning-loop*`, `app/recall-model.js`, pack SDK |
| Measure | `app/learning-measure.js`, `tests/learning-measure.test.js`, `tools/learning-measure-check.mjs`, `docs/learning-measure.md` | `app/learner-state.js`, `app/learning-evidence.js`, other cards |

Integration (one actor, after the wave): review `git status` delta, resolve
imports, run the focused tests for each card plus the full build and the
existing claims/browser checks, update docs/tasklist, then run one audit.

## Shipped status (18 December 2026)

Two flat parallel waves ran on disjoint files: Wave 1 (six cards) built pack v2,
evidence, Recall v2, the learning loop, the prediction lock and measurement;
Wave 2 (five cards) built BookBot, the Fix-It Pack, trace disclosure, the Today
panel and the hint ladder. The combined tree was integrated and checked.

Shipped and checked on the combined tree:

- `app/learning-graph.js`: 16 Stage 0–2 concepts, prerequisite lookups, catalog validation, evidence levels.
- `app/learning-evidence.js` + `app/learner-state.js`: `learning.evidence` records in the one ledger, duplicate-safe, no second storage key.
- Open Learning Pack v2 in `sdk/learning-pack`: versions 1 and 2, concepts, steps, trace fixtures, practice, hints, variants, projects, media, reviews, stats, schema, docs, CLI, and reference pack `learning-loop-v2`.
- Stage 1 `BookBot` pack and Stage 2 `Fix-It Pack` in `examples/learning-packs/`; both validate with the real Python fixture/test checks.
- Recall Deck v2 kinds, concept/source metadata, evidence-derived open cards, labels, and source links.
- `nextBestAction` weak-concept and active-project actions; `buildTodayModel`; `mountLearnToday` on the Learn lesson page.
- Prediction lock module, CSS, lesson mount, and two authored predictions (`values-types`, `arrays-loops`).
- Progressive trace disclosure (`Now` / `State` / `Model`) wired into Trace Walkthrough with screen-reader summary.
- Deterministic hint ladder + bounded evidence packet in `app/hint-ladder.js`; adapter in `app/practice-hints.js`.
- Local learning report export and CLI check in `app/learning-measure.js` and `tools/learning-measure-check.mjs`.

Honest gaps after this pass:

- The three shipped v2 packs (learning-loop-v2, BookBot, Fix-It) load into the default Learn catalog as tracks through `pack-loaders` (LD08). Steps, practice items, trace fixtures, projects and pack media now render in the dedicated Learn lesson-loop section (20 December 2026 for the first four; media added 23 December 2026). Reviews now render in the same section as revealable cards that record Recall evidence in the shared ledger (23 December 2026).
- Prediction evidence uses `sourceId = "<lock id>@<committedAt>"` so a later retry is new evidence while repeated clicks dedupe. A later pass at the same or higher level closes earlier failed evidence cards in Recall Deck.
- The Learn Today panel receives the active project from completed lessons and saved checkpoints (LD09); full Project Studio progression remains open.
- Coach UI calls still use the old hint path; `hint-ladder.js` and `evidencePacket` are ready but not yet wired into the AI route/UI.
- `delayedReviewRate` in the learning report now uses the real 7-day delayed-recall rate from the bounded Recall review log (newest 300 reviews, stored inside `codefield.recall.v2`) when the log has entries, with `delayedReview7DayRate` and `delayedReview30DayRate` as separate outcomes (23 December 2026). When no review log exists it falls back to the old reviewed-card accuracy proxy. It stays null unless the caller passes recall state.
- Project Studio runner/Docker, SQL/Git/HTTP/shell visual models, Tier B trace transports, and Stage 3–8 content remain open.
- Rendered UI was not visually reviewed in a browser in this pass; browser checks are listed in the final verification record.

## LD08 shipped (19 December 2026)

The reference pack `learning-loop-v2`, `BookBot` and `Fix-It Pack` now load in the
default Learn catalog:

- New lazy track modules `app/content/learning-loop-v2-path.js`,
  `app/content/bookbot-path.js` and `app/content/fix-it-pack-path.js` read the
  v2 JSON packs with `readLearningPack` and convert them with `toContentPack`.
  `app/content/index.js` merges them and `app/content/pack-loaders.js` loads
  each track on demand (`learning-loop-path`, `bookbot-path`,
  `fix-it-debug-path`).
- `toContentPack` now keeps tutorial `steps`, `traceFixtures`, `conceptIds`,
  `prerequisites`, `practice`, `hints` and `variants`, plus pack-level
  `concepts`, `projects`, `media` and `review`. `fromContentPack` reads them
  back, and `app/content-sdk.js` preserves the same optional fields through
  `defineTutorial`, `defineContentPack`, `mergeContentPacks` and
  `tutorialAsLesson`. Old v1 packs and native packs without those fields keep
  the same output shape.
- Regenerated `app/content/curriculum-index.js`, `recall-index.js` and the
  offline indices: 15 paths, 243 tutorials, 7 new lessons (one Learning Loop,
  one BookBot, five Fix-It) and 260 lessons in the combined Learn catalog.
- `mergeContentPacks` keeps the first definition when two packs share a v2 id
  (learning-loop-v2 and BookBot both define the `bookbot` project and overlap on
  three concept ids). The merged catalog has 9 unique concepts, 1 project,
  5 media and 10 reviews, and `fromContentPack(bundledContent)` converts it back
  to a valid v2 pack.

Open limits: Learn renders each new lesson's sections, quizzes and checkpoints
(BookBot and the Learning Loop lesson have checkpoints; Fix-It lessons check
work with practice items instead). Steps, practice items, trace fixtures,
projects, media and reviews now render in the Learn lesson loop. Native content packs carry the v2 arrays with array-shape checks only;
the full v2 rules run when `readLearningPack` reads an `open-learning-pack` or
when `fromContentPack` converts a native pack back.

Checks on 19 December 2026: `node --test` focused suites 136/136 passed
(`content-sdk`, `learning-pack`, `bookbot-pack`, `fix-it-pack`, `learn-hub`,
`learning-loop`, `learning-evidence`, `recall`, `hint-ladder`, `offline-coach`);
`tools/validate-content.js` passed (14 packs, 15 paths, 243 tutorials);
`tools/learn-hub-check.mjs` passed (19 tracks, 260 lessons);
`tools/language-content-check.mjs` passed (0 warnings, 0 errors) and
`docs/language-parity.md` was regenerated; `tools/claims-check.mjs` passed (its
README claim regex now accepts the "runnable languages" wording); full unit
suite 1,909 tests (1,905 passed, 4 skipped, 0 failed);
`tests/learn-first-paint-browser.test.js` passed; `npm run perf:budget` passed
6/6 (load 67 ms, LCP 88 ms, heap 0.6 MB, transfer 8.2 KiB, 0 resources,
long task 0 ms); `npm run build` succeeded (28 route entries, 394 JS files /
11,070 KiB, 33 CSS files); a headless Edge probe opened `py-predict-before-run`,
`bookbot-guide` and `fix-off-by-one` in the built app with the expected
titles, lesson text and 0 console errors.

## LD09 implemented (19 December 2026)

The 2.0 loop now carries an active project and coach evidence into Learn and
Practice:

- `app/active-project.js` resolves the active project from Learn progress:
  completed lessons, saved checkpoints (latest `touchedAt`) and the project
  catalog (`bookbot`, `fix-it-pack`). Learn passes the result to
  `learnLoopOptions` as `activeProject`, and Today shows the project row with
  its milestone, next test and lesson link.
- `app/coach-ladder.js` joins the deterministic `hint-ladder.js` to the coach
  context: `coachEvidencePacket` (allowlisted), `coachHintStep` (Clarify,
  Point, Plan, Reveal in order), `coachLadderContext` and `lessonLadder`.
- Learn checkpoint solutions stay locked until the lesson has an attempt.
  Learn passes the ladder state and evidence packet to `lazyCoach` and adds
  `coachLadderContext` to the coach details.
- Practice counts attempts in `captureAttemptEvidence`, gates the solution
  reveal through `practiceLadder` (Reveal needs an attempt and an explicit
  click), and passes the ladder state and evidence packet to its `lazyCoach`
  context.
- The coach paths also read the ladder. `app/ai.js` adds the ladder brief and
  allowlisted evidence packet through `coachLadderContext` in `contextFor`
  (once, when `details` already carries `ladder=`). `app/offline-coach.js`
  shows the ladder state and the next level in a hint reply when the context
  has a `ladder` object.
- Tests: `tests/active-project.test.js` (7), `tests/coach-ladder.test.js` (5),
  `tests/practice-coach.test.js` (2), plus the existing Learn, learning-loop,
  hint-ladder, practice-hints, offline-coach, AI, state-rule, next-step,
  learn-hub and untrusted-content suites. Focused run: 54 + 42 + 22 + 2 tests
  passed. Full build and full suite were not run in this pass; the hint and
  reveal UI was not viewed in a browser.

## Lesson-loop Learn UI shipped (20 December 2026)

Learn now renders the v2 lesson loop below the lesson notes and walkthrough:

- New `app/lesson-loop.js` adds a pure model and evidence helpers plus a DOM
  mount. `lessonLoopModel(lesson, {projects, media})` normalizes pack `steps`,
  `practice`, `traceFixtures`, matching projects and lesson media, trims unsafe long text,
  drops unknown step/practice kinds, and returns `null` for a normal v1 lesson.
- `app/content-sdk.js` now returns pack-level `projects`, `media` and `review`
  from `contentCurriculum`. Learn stores them per hydrated track and passes the
  matching projects, media and reviews to the lesson-loop mount. Media render as a
  dedicated text-only section with type label, caption, alt text, transcript,
  captions and a safe source line; no image or iframe is loaded. Review cards
  show the prompt, interval and kind, require a choice before revealing quiz
  answers, reveal open answers on request, and record pass/fail evidence as
  `source: recall` in the shared ledger with retry-safe source ids. No new
  storage key is added.
- The mount shows required steps with their evidence level, self-check
  practice cards, runnable trace fixtures, and project milestones. Practice
  supports multiple-choice checks with an in-session Try again reset after a
  wrong answer, progressive pack hints, and open tasks where answers or
  solutions stay locked until the learner marks an attempt. Self-checks write
  `practice` / `project` evidence to the one learner ledger with valid concept
  ids and levels; retries use a fresh attempt suffix so they are new evidence
  rather than duplicates.
- Trace fixtures reuse `recordExecution` and `mountExecutionScene` to record
  the run and show the execution scene beside the fixture. After each run,
  `traceEvidence` checks observed output and minimum steps and writes a
  `trace` evidence event (pass, partial or fail) with a fresh attempt suffix;
  the expected facts are shown for the learner to compare with the scene.
  Project milestones credit a concept shared with the lesson when there is
  one, write stable `project:<project>:<milestone>` evidence, and stay marked
  done after a reload.
- New `app/lesson-loop.css` is added to the Learn deferred CSS sources in
  `app/learn.html`; all styling uses existing Learn tokens and the section
  fits phone widths without sideways scroll.

Honest limit after the follow-up pass: multiple-choice, trace, and Python
write/debug/extend practice items with tests are checked by the app through
the browser worker. Explain items and project milestones still use an
explicit learner self-check, labeled in the UI and evidence detail. JavaScript
write/debug/extend items with tests also run auto-checked now (23 December
2026); other languages still need their own practice test harness before they
can be auto-checked, and browser code execution is not a security sandbox.

Tests and checks on 20 December 2026 (after review fixes):
`tests/lesson-loop.test.js` (15 tests, including fake-DOM mount tests for
retry, answer gating, milestone persistence and cleanup) passed with
`content-sdk`, `learn-today`, `coach-ladder`, `prediction-lock` and
`active-project` suites (62 tests, 62 passed). `node tools/validate-content.js`
passed (23 paths, 287 tutorials, 298 problems); `node tools/claims-check.mjs`
passed; `npm run build` succeeded (28 route entries, 406 JS files / 11,597 KiB,
33 CSS files / 5,300 KiB); `node tools/first-session-check.mjs` passed all
three routes. A post-build headless Edge probe against `http://127.0.0.1:8766`
confirmed `py-predict-before-run` (5 steps / 3 practice / 1 trace / 1 project),
`fix-off-by-one` (6 / 1 / 1 / 0), a normal lesson with no lesson loop, and on
`bookbot-guide` (7 / 5 / 2 / 3 milestones): a wrong choice offered Try again,
the reset re-enabled the options, and the second attempt saved new pass
evidence alongside the fail; the open write card kept its solution gated
until an attempt, used a `DIV` for the answer area, and labeled the result a
self-check rather than an auto-graded run; the trace fixture ran with output
`2 the`, 14 steps against the minimum 9, and saved a passing trace evidence
event; a project milestone saved evidence credited to `files-and-errors`
(`project:bookbot:bookbot-parse`) and stayed done after reload; there was no
overflow at 360/390 px and there were 0 console errors. The full unit suite
was not run in this pass; media and reviews still had no dedicated Learn UI
at that point (media and reviews now render in the lesson loop),
and the listed Phase 2+ gaps remain open.

### Practice auto-check shipped (20 December 2026)

The open practice cards now run real tests where the v2 pack provides them:

- New `app/practice-harness.js` is a pure harness module for Python
  `write`/`debug`/`extend` items with `tests: [{args, expected}]`.
  `practiceHarnessSupport` reports whether an item can be auto-checked;
  `practiceTestCases` is the one bounded normalizer for valid test cases;
  `buildPracticeHarness` picks the target function from the authored starter
  or solution name first, then a top-level learner `def` as a fallback, runs
  the learner code unchanged, calls the function for each JSON test case with
  strict boolean-aware equality, and prints one marker line with per-test
  pass, actual value and exception text. `parsePracticeHarnessOutput` reads
  the last marker line, tolerates earlier learner output, normalizes bounded
  results and rejects missing, malformed or mismatched result lines.
- `app/lesson-loop.js` replaces self-attestation for supported items with an
  editable `textarea`, a `Run tests` button, per-test result rows and a gated
  `Show solution` button (hidden when the item has no solution). Tests run
  through `languages.js` `runProgram` in the existing browser worker through
  an injectable `runPractice` seam; destroy and lesson switches abort the
  active run. Evidence is written only after the harness completes: all tests
  pass -> `pass`, some pass -> `partial`, none pass -> `fail`, each with a
  fresh attempt suffix and mode-aware detail (`Debug auto-checked: partial`
  versus `Predict self-check: fail`). Worker-startup, syntax and result-parse
  failures save no evidence and leave the editor usable for retry; the status
  shows a concise error line such as `Tests could not run: SyntaxError: '(' was
  never closed`. Exceptions thrown inside the tested function are captured as
  that test's failure and count toward `fail`/`partial` evidence.
- Unsupported kinds/languages (for example `explain`, or a future non-Python
  and non-JavaScript item) and project milestones keep the existing self-check
  flow. Multiple-choice and tested code cards read `auto-checked`; self-check
  cards read `self-check`. JavaScript write/debug/extend items with tests also
  run auto-checked (see the 23 December 2026 note below).

Checks on 20 December 2026 after review fixes:
`tests/practice-harness.test.js` (10 tests, including real Python runs for a
passing solution, buggy starter, function exceptions, noisy output, dict/list
expectations, a helper defined before the target, and strict booleans) and
`tests/lesson-loop.test.js` (18 tests, adding fake-DOM tests for partial/pass
retries, blocked/runtime failures and abort-on-destroy) passed with the other
focused suites (`content-sdk`, `learn-today`, `coach-ladder`,
`prediction-lock`, `active-project`): 74 tests, 74 passed.
`node tools/validate-content.js` passed (23 paths, 287 tutorials, 298
problems); `node tools/claims-check.mjs` passed; `npm run build` succeeded (28
route entries, 408 JS files / 11,606 KiB, 33 CSS files / 5,301 KiB);
`node tools/first-session-check.mjs` passed all three routes. Headless Edge
probes against `http://127.0.0.1:8766` ran the real Python browser worker on
`bookbot-guide`: the buggy debug starter produced 2 of 3 passing tests, showed
the failing test's expected and actual values, saved `partial` `debug` evidence
(`Debug auto-checked: partial`), and unlocked `Show solution`; a fixed
solution with a helper function defined before `top_word` produced 3 of 3 and
saved a fresh `pass`; a syntax error showed `Tests could not run: SyntaxError:
'(' was never closed`, saved no evidence, and re-enabled the editor and Run
tests; the debug item credited `problem-contract`. The probes also checked the
`py-predict-before-run` write editor, solution gating after reload, no overflow
at 390/360 px, and 0 console errors. The full unit suite was not run in this
pass; media and reviews still had no dedicated Learn UI at that point (media
and reviews now render in the lesson loop), and the listed
Phase 2+ gaps remain open.

### JavaScript practice auto-check shipped (23 December 2026)

- `app/practice-harness.js` now lists `javascript` in
  `PRACTICE_HARNESS_LANGUAGES` alongside Python, so JavaScript `write`,
  `debug` and `extend` items with `tests: [{args, expected}]` get the same
  auto-check contract. `buildPracticeHarness` picks the target function from
  an authored `function name(...)`, `const/let/var name = (...) => ...` or
  `const name = function ...` declaration in the starter or solution first,
  then a top-level learner declaration, and returns a bounded error when no
  function exists. It appends one JavaScript test runner that calls the
  function with each JSON test case, compares values with strict
  boolean-aware, key-order-free deep equality, captures thrown errors as
  that test's failure and prints one marker line with per-test pass, actual
  value and error text. `parsePracticeHarnessOutput` is shared with Python
  and stays unchanged. No server, shell or new storage key is used.
- `app/lesson-loop.js` needed no new code path: supported JavaScript items
  now render the same editor (`solution.js` / `debug.js` / `extend.js`),
  `Run tests` button, per-test rows and gated `Show solution` flow, and the
  default `runPractice` runner passes `harness.language` to `runProgram`, so
  JavaScript runs in the existing browser worker. Evidence keeps the same
  mode-aware labels (`Write auto-checked: pass`, and so on).
- `tests/practice-harness.test.js` adds JavaScript support, build and real
  Node runs (passing solution, buggy starter, thrown exception, noisy
  output, strict booleans and object key order); `tests/lesson-loop.test.js`
  adds a fake-DOM mount test for JavaScript write, debug and extend cards
  with the rendered `.js` filenames, `JavaScript` label and recorded
  evidence. Focused run: 41 tests, 41 passed.

### Boot.dev Path placement and 2.0 lesson contract shipped (20 December 2026)

Two roadmap slices moved on the 7 Boot.dev Path tracks (34 shipped lessons):

- **RM2 Learn placement (done).** `app/content/bootdev-tracks.js` marks each track
  pack path `catalog: true`. `bootdevLessonChapters` maps every shipped lesson
  to its real chapter in `src/bootdev-path.js`, so stages name the chapter that
  contains their lessons (skipped chapters are omitted). `tools/build-content-index.js`
  regenerated `app/content/path-index.js` (11 content paths, including 7 Boot.dev
  paths), so every track appears under Learning Paths Guided builds while still
  loading in the Learn catalog and the generated stage titles/lessons match the
  explicit chapter map.
- **RM3 lesson contract (in progress).** `app/content/bootdev/shared.js` now
  preserves each lesson's authored `steps`; all 34 lessons have valid step
  types, unique ids, and a predict, trace, and debug/build/quiz step.
  `app/content/bootdev/contract-python.js` (14 Python lessons) and
  `app/content/bootdev/contract-tracks.js` (20 Linux, Git, models, debugging,
  Go, and SQL lessons) supply per-lesson prediction lock configs, one runnable
  Python trace fixture, practice items, three levelled hints with evidence,
  misconception/counterexample fields, HTTPS sources, and `reviewed:
  '2026-12-20'`. Each trace fixture calls a function (or a `main()` wrapper) so
  the real Python tracer records execution steps, and all 34 pass through the
  Learn loop. `app/content/bootdev-path.js` merges the contracts into the pack
  and includes the 41 learning-graph concepts for valid v2 export.
- `app/content-sdk.js` preserves `conceptId`, `prediction`, `misconception`,
  `counterexample`, `source`, and `reviewed` through `defineTutorial`,
  `defineContentPack`, `mergeContentPacks`, and `tutorialAsLesson`, so Learn
  receives the prediction lock and lesson-loop fields. `app/learning-graph.js`
  links the Boot.dev lessons to existing concepts and adds
  `python-control-flow`, `python-classes-and-objects`, and
  `go-types-and-errors`.
- Practice now covers 105 non-write items across 34 lessons and 21 concepts:
  21 predict, 21 trace, 21 debug, 21 explain, and 21 extend. Every concept
  covers all six kinds (write comes from the linked graded write problem), so
  the practice-mix gate is passed. Four overlay files in
  `app/content/bootdev/practice-*.js` supply the 61 new items, merged in
  `app/content/bootdev-path.js`; `tools/validate-bootdev-practice.mjs` checks
  their shape and runs every debug/extend starter and solution. The Learn loop
  also uses each lesson's trace-step title for the trace card.
- `tools/bootdev-quality-check.mjs` checks 126 claims across 12 gates: 6 passed
  (predict, practice-mix, hints, misconception, sources, locate), 6 partial,
  0 open. RM2 is marked done; RM3 stays next. `src/bootdev-roadmap.js`,
  `docs/bootdev-roadmap.md`, and `app/bootdev-roadmap.html` were rebuilt from
  the shipped data.
- `tools/bootdev-access-check.mjs` runs an automated Edge check for all 34
  lessons at 390 px: no overflow or clipped controls, visible Tab stops,
  keyboard-operated prediction lock, and ARIA semantics for the prediction and
  lesson loop. On success it writes `tools/bootdev-access-results.json`, which
  the quality check reads. No human screen-reader session is recorded, so the
  access gate stays partial.
- The Learn lesson page now reads as one workspace editor (20 December 2026).
  At 821 px and wider, `app/field-study.css` puts the lesson and code panes in
  one outer frame with no gap, a single divider, and a 58 px toolbar band with
  the same background and typography on both sides. The right header eyebrow
  and title are `EDITOR` and `Code` in `app/learn.html`, and the lesson title
  strip above the checkpoint is a slim context line. `app/lesson-loop.css`
  removes the extra panel around the lesson loop, turns the five loop steps
  into a compact two-column outline, and gives practice code the shared editor
  frame: a file tab with language label, a synced line-number gutter, shared
  syntax colors from `app/code-tokens.js`, Enter auto-indent, a
  `Tests run locally` footer, and the same orange primary action as Run &
  check. Long code scrolls inside the frame, and the gutter and highlight
  overlay follow the textarea scroll. On narrow screens both pane headers are
  58 px with a 1 px neutral top border, and the expand button sits in the Code
  header band. `app/prediction-lock.css` uses that orange primary action too.
  `tests/lesson-loop.test.js` checks the editor frame, file tab, language
  label, footer, syntax tokens, auto-indent, and live line numbers while typing.

Checks on 20 December 2026 on the combined tree: focused tests 107/107 passed
(`bootdev-contract-integration`, `bootdev-roadmap`, `bootdev-steps`,
`bootdev-contract-python`, `bootdev-contract-tracks`, `bootdev-placement`,
`bootdev-path`, `learning-graph`, `content-sdk`, `prediction-lock`,
`lesson-loop`, `learn-today`, `learn-hub`). The integration suite runs every
fixture through the normalized Learn loop and real Python tracer, runs all 42
merged debug/extend items in Python with the solution passing and the starter
failing, checks that every one of the 21 concepts covers all six practice
kinds, and checks that multi-line practice prompts and answers keep their line
breaks and indentation in the Learn loop. Each of the four practice overlay files passes
`node tools/validate-bootdev-practice.mjs`. `node tools/validate-content.js`
passed (23 paths, 287 tutorials, 298 problems); `node tools/claims-check.mjs`
passed; `node tools/bootdev-quality-check.mjs` passed all 126 claims, validates
generated path stages against the explicit lesson chapter map, and reads the
recorded access result for all 34 lesson ids;
`node tools/build-content-index.js` indexed 298 problems, 287 lessons, 536
recall cards, 273 path problems, 11 content paths, and 4,228 difficulties;
`npm run build` succeeded (28 route entries, 409 JS files / 11,895 KiB, 33 CSS
files / 5,309 KiB); `node tools/first-session-check.mjs` passed all three
routes. Headless Edge against http://127.0.0.1:8766 showed all 7 Boot.dev tracks
in Learning Paths: `bd-git` has 2 stages whose lesson links are the commit
lesson and the branches/merges lessons, and `bd-python` has 4 stages with
lesson counts 2/5/3/4 matching the chapter titles; no overflow at desktop or
390 px. Every one of the 34 Boot.dev lessons clicked Record trace in Learn and
saved pass evidence with a rendered execution scene (34 of 34), with 0 console
errors. A later probe showed `bd-py-variables` and `bd-sql-where` each render 5
practice cards covering Predict, Trace, Debug, Explain, and Extend; the trace
card title matches its trace step; `bd-py-variables` still saves passing trace
evidence and fits at 390 px; and the roadmap board shows the practice gate as
passed. The access check passed all 34 lessons after the rebuild (390 px,
keyboard, and ARIA; 0 console errors) and wrote its recorded result to
`tools/bootdev-access-results.json`; the quality check reads that file to
verify that all 34 current lesson ids passed. A final 390 px probe confirmed
multi-line practice prompts keep newlines and indentation with `pre-wrap`, and
multi-line answers keep newlines with `pre-line`. After the unified workspace
changes, Edge probes at 1440, 1024, 900, 821, 820, and 390 px plus 844 × 390
landscape found no page overflow, no clipped controls, and aligned 58 px
headers from 821 px up. At 1440 px the debug practice editor showed the shared
syntax colors, typing changed the gutter from 3 to 4 lines, and Run tests
passed 3 of 3. A 40-line snippet kept a 198 px editor frame and scrolled
(client 144, scroll 820), with the gutter and highlight moving to 120 px
together. Enter after a colon added 4 spaces. At 390 px the editor fits, and
the Code tab header aligns with the lesson header in its 58 px band with no
clipped controls. Console errors were 0 in these probes. The full unit suite
was not run in this pass. Open limits at that time: RM1 still had 34 of 200
lessons, 28 read-only code sections still needed native runners, shell/Git/SQL/Go
traces used Python models, and human screen-reader review remained open. The
read-only sections and Python trace models were closed on 21 December 2026
(see the native runners section below); RM1 and human screen-reader review
remain open.

## One Learn workspace at every size (21 December 2026)

Learn now uses one frame and two layout modes. The page is a two-row grid
(app header, workspace), so the workspace height comes from the window, not
from header arithmetic. Split mode runs when
`(min-width: 760px) and (min-height: 520px)`; single-pane mode is the exact
complement, with one Lesson/Code switch docked inside the frame. The same
switch uses the field colors at every single-pane size, including phones,
tablets in portrait, and short landscape windows. The split frame has two
panes and a 40 px utility dock for the Help (Brain actions) and Terminal
controls, so those controls no longer float over the lesson or editor. The
expanded workbench dialog reuses the same pane rules, keeps its Close control,
header, scrolling body, and docked action footer inside the dialog at desktop
and phone sizes, and returns the workbench to the shell on close. The Brain
failure state shows the real retry label in the dock instead of the icon-only
Help label. The checkpoint replay and constellation panels use the same field
surface colors as the rest of the workspace.

Pane-local changes use container queries (`lesson` and `workbench`): narrow
lesson panes hide the progress meter, keep the path title whole, and stack the
recall deck; narrow workbenches hide the LIVE badge and compact the run bar
buttons. Lesson blocks share one 760 px reading column, and the summary uses
the same left edge as the heading. Checkpoint actions render as a sibling
workbench footer next to the scrolling card, so Run & check, Hint, Reset, and
Show solution are always visible and never cover the editor or output. The
split-mode pane grip stays inside the pane row and does not cross the utility
dock. The header navigation keeps the current page link visible first, and the
Free AI tip stays out of the header below 1040 px.

The layout rules live in `app/learn-redesign.css`; conflicting Learn layout
overrides were removed from `app/signature.css`, `app/core-foundation.css`,
`app/field-study.css`, `app/field.css`, `app/board-ui.css`, `app/lyra.css`,
`app/shell.css`, `app/free-ai-nudge.css`, and `app/modern.css`. Learn content
rules moved out of `app/modern.css` into `app/learn-redesign.css`. The shared
core dialog palette excludes the Learn workbench, and the floating Brain and
Terminal launcher rules exclude the Learn page, so `app/learn-redesign.css`
owns the dock buttons without a reset layer. `app/field.css` owns the field
tokens used by the Learn surfaces. `app/unified-nav.js` docks the two Learn
launchers, prioritizes the current nav link, and marks a failed Brain request
with `data-state="error"`. The build safelist in `tools/build-routes.js` keeps
the styles for that runtime state. `app/learn.js` shares the split query,
renders the action bar as the workbench footer with the checkpoint card, and
scrolls a new hint or solution into view.

Checks on 20 December 2026: `npm run build` succeeded (28 route entries, 409 JS
files / 11,896 KiB, 33 CSS files / 5,294 KiB). Focused tests 107/107 passed
(same 13 files as above); `node tools/bootdev-quality-check.mjs` passed all 126
claims; `node tools/bootdev-roadmap.mjs check` passed;
`node tools/claims-check.mjs` passed; `node tools/validate-content.js` passed
(23 paths, 287 tutorials, 298 problems); `node tools/first-session-check.mjs`
passed all three routes; `CODEFIELD_URL=http://127.0.0.1:8766 node
tools/bootdev-access-check.mjs` passed all 34 lessons at 390 px with 0 failures.
Headless Edge probes covered 280, 320, 360, 390, 430, 540, 600, 667 × 375,
740 × 360, 760 × 519/520, 768, 820, 821, 844 × 390, 900, 950 × 480, 999,
1000 × 500, 1024 × 600/768, 1100, 1180, 1280, 1366, 1440, 1500, 1600, 1920,
and 2560 px. They found no page horizontal overflow, no overlapping workbench
actions, both panes in split mode, one pane plus the view switch in single
mode, the workbench editor mounted after a single-to-split resize, the current
Learn link visible in the header at every width, and the path dialog inside
the viewport. Clicking Run & check at 390 px and 1440 px produced
output/replay with the action bar still docked; switching lessons left exactly
one docked action bar. Final probes also passed the expanded workbench dialog at
1024 × 600 and 390 × 844 (scrolling body, visible footer, clean close), short
landscape and boundary sizes (1440 × 320, 1024 × 500, 760 × 519/520, 759 × 800),
hint scroll into view, the Brain retry label, and the dock group role. 0
console errors. A second cleanup probe passed at 320, 390, 760, 768, 1024, and
1440 px: the frame switches mode exactly at 760 × 520, the pane grip stays in
the first row, dock buttons show the static field style with the Brain error
and Help states, recall stacks by pane width, compact actions fit a 306 px
workbench, and the dialog footer stays inside a 1024 × 600 viewport. The full
unit suite was not run in this pass.

## Shared Help and Terminal dock (21 December 2026)

Learn, Practice and Playground now mount one shared Help and Terminal dock.
`app/workspace-dock.js` fills each page's `[data-ws-dock]` host with the same
Help (Brain actions) and Terminal controls. It loads Brain and the Terminal
when needed (`app/unified-nav.js` may also warm Brain while idle), keeps the
Retry Brain error label, runs Ctrl + ` and Alt + /, and updates `aria-expanded`
on the shared Terminal button. The `.ws-dock` rules
live unlayered at the end of `app/workspace-shell.css` so each page frame can
position the same component with normal cascade rules. `app/unified-nav.js`
imports `mountWorkspaceDock`, `loadBrain` and `loadShell`; pages with a shared
dock skip the legacy floating launchers, and other routes keep them.
`app/brain.js` no longer adds its floating button when a shared dock exists.
`app/code-terminal.js` and `app/insights-panel.js` sync the shared Terminal
button state and return focus to it when the floating shell closes.

- **Learn** keeps the dock in the frame footer. In split mode the footer is
  `display: contents`, the Lesson/Code switch stays hidden, and the dock spans
  the 40 px second grid row. In single-pane mode the footer shows the
  Lesson/Code switch and the dock in one row, so Help and Terminal stay visible
  on phones, tablets in portrait and short landscape windows. The floating
  Terminal clears the dock row in both layouts, so Help and Terminal stay
  clickable while the shell is open. The old `.learn-utility-dock` rules and the
  hide-in-single-pane rule are removed from `app/learn-redesign.css`.
- **Practice** places the inline dock at the start of the fixed bottom status
  strip. The strip now stays visible on the library and briefing pages with
  only the shared dock (and the Search tab when the rail is collapsed); the
  problem status controls still appear only for an open problem. The old fixed
  `#cf-term-launch` position and the 158 px/49 px left padding reservation are
  removed from `app/practice-frame.css`, and the Brain hide rule is removed.
  The competing layered rules in `app/field-study.css` are scoped to an open
  problem (`:not(#problem-rail-tab):not(.ws-dock)` when the rail is collapsed),
  so the briefing strip shows only the dock, or dock and Search when the rail
  is collapsed. The floating Terminal clears the 36 px strip, the shared dock
  toggles it closed, and the in-panel Terminal tab does not claim the dock
  button. The dock remains available in Focus code and on phone Study/Code tabs.
- **Playground** adds the dock at the end of the workspace frame. It is fixed
  to the bottom of the workspace from the rail edge on wide screens (and the
  collapsed-rail edge), spans the full width below 1100 px, and reserves extra
  workspace bottom padding so content can scroll clear of it. Write single-pane
  mode keeps the dock; Help opens Brain and Terminal asks the Playground editor
  owner to leave Write, wait for Code insights, hydrate it on demand, expand the
  panel and show the Terminal tab. `app/workspace-editor.js` registers
  `window.__codefieldOpenPlaygroundTerminal` and uses its own `mountOptional` /
  `mountInsightsLazy` promises, so the shared dock has no polling loop or
  synthetic pointer event. `app/studio-layout.js` does not switch to X-Ray when
  the panel is already on the Terminal shell, and `app/insights-panel.js` syncs
  the dock `aria-expanded` state when Compact or Expand is clicked. The phone
  layout gives an expanded Code insights panel `min(70dvh,560px)` and one
  scrolling tab row so the embedded shell has usable height below 760 px.
  `app/workspace-editor.js` now recollects hidden Write surfaces on every toggle
  instead of caching replaced insights elements.

Checks on 21 December 2026: `npm run build` succeeded (28 route entries, 410 JS
files / 12,427 KiB, 33 CSS files / 5,318 KiB). Focused tests 42/42 passed across
`tests/workspace-frame.test.js` (8 tests including the new dock contracts) and
the related Brain, insights overview, terminal model, navigation model, field
learning and workspace polish suites. `node tools/first-session-check.mjs`
passed all three routes. `node tools/unified-nav-check.mjs` passed all checks
(0 failures), confirming the legacy launchers still work on the other routes.
`node tools/check-workspace-layout.mjs` passed the Playground checks and all
splitter routes before stopping at the known pre-existing `Toolbar clipped at
390` assertion; `node tools/phone-layout-check.mjs` reported only its known
pre-existing Playground phone hydration and Learn 230 px editor-floor failures.
Headless Edge probes covered 320, 360, 390, 760, 759, 844 × 390, 1024, 1100 and
1440 px on Learn, Practice and Playground: the dock was visible in split and
single-pane modes, no page had horizontal overflow, Help opened Brain and
Terminal opened the floating shell on Learn/Practice or the Code insights
Terminal on Playground, Ctrl + ` and Alt + / worked, closing the shell returned
focus to the dock, Practice kept the dock on library, briefing, Focus code and
Study/Code tabs, and Playground Write single-pane opened Terminal by leaving
Write. A final 21-check probe after the audit fixes passed with 0 failures: on
Practice at 1440 px the briefing strip showed only the dock (dock and Search
with the rail collapsed, then dock only after reopening), problem controls
appeared only for an open problem, the floating shell ended above the strip,
and the dock toggled it closed; on Learn split and single-pane the shell ended
above the dock and the dock buttons stayed clickable; on Playground the owner
hook was present, dock Terminal left Write and opened the embedded Terminal,
Compact set dock `aria-expanded="false"`, dock Terminal re-expanded it, another
tab cleared `aria-expanded`, and the phone Ctrl + ` path opened Terminal without
overflow. The earlier keyboard/focus probe also passed with 0 failures. Final
screenshots were inspected at 1440 px for Learn, Practice and Playground, at
390 px for Learn, Practice and Playground, and for Practice briefing and
Playground Write.

## Page-owned content CSS (21 December 2026)

`app/shell.css` is now shared chrome, header, coach, generic bits, the method
card and the global learning library. Its remaining Learn and Practice content
rules moved to the page sheets that own them:

- **Learn** owns lesson typography, snippets, quiz, retrieval, checkpoint,
  hints, solution, lesson footer, code notebook, the path trigger button and Go
  visual block in `app/learn-redesign.css` (the Go visual rules came out of
  `app/modern.css`). The shared path dialog and track list rules moved to
  `app/learn-path-picker.css` when the path picker became shared.
- **Practice** owns its problem browser, problem workspace, statement, workbench,
  results, compiler baseline, hints, solution, briefing, battle room and
  responsive content rules in `app/practice-workspace.css`. The briefing lesson
  preview and hint list repeat the lesson content primitives because Practice
  does not load the Learn sheet.
- **Playground** owns its problem handoff bar, live preview content, live
  preview verification state and problem picker in `app/playground-workspace.css`.
  These rules moved out of shared `app/modern.css` and `app/signature.css`.
  `shell.css` held no Playground content rules.

Rules that other shared sheets overrode are kept in their original cascade
order: the moved Learn block sits before the existing Learn layout overrides,
and the legacy `modern.css` Practice overrides that used to follow `shell.css`
now sit after the Practice base content block.

This is a content slice, not full page ownership yet. `app/modern.css`,
`app/signature.css` and `app/core-foundation.css` still hold Practice and
Playground layout and theme overrides; those shared rules stay until a later
slice moves them onto the page sheets. The Practice briefing repeats the lesson
content blocks from `learn-redesign.css` because Practice does not load the
Learn sheet.

Checks after the moves: `npm run build` (28 route entries, 410 JS files, 12,427
KiB; 33 CSS files, 5,218 KiB) passed. Focused tests passed 43 of 43, including
the new ownership and route isolation checks in `tests/workspace-frame.test.js`.
`node tools/first-session-check.mjs` passed Playground, Learn and Practice, and
`node tools/unified-nav-check.mjs` passed 664 of 664 checks. A browser probe
compared computed geometry, styles, overflow and console errors before and
after the moves on Learn, Practice briefing, Practice code and Playground: 0
differences for 12 states at 1440, 1024 and 390 px, and 0 differences for 16
more states at 1050, 1099, 1100 and 1320 px. Hidden states (Go visual, notebook
drawer, problem picker, hints/solution and battle room) were not compared pixel
for pixel.

## Shared Learn path picker and global search (21 December 2026)

The Learn path dialog is now one shared component. `app/learn-path-picker.js`
builds `#path-modal`, fills `#track-list` from `app/learn-catalog.js` (27 tracks,
330 lessons, merging the core curriculum and the content index), filters lessons,
updates completion and spark counts, and keeps the existing IDs and classes used
by Learn, tools and tests. `app/learn-path-picker.css` owns the dialog and track
list styles and loads when the component needs it; `app/learn-redesign.css`
still owns the Learn `#path-open` trigger and lesson content. Learn creates the
picker with live progress and completion callbacks, so its existing path button,
completion dots and current-lesson highlight keep working. The old path modal
markup, renderer, filter and listeners left `app/learn.html` and `app/learn.js`.
On other pages the shared picker recovers the current lesson through
`resolveActiveLessonId` in `app/learn-catalog.js`: URL `fromLesson` or `lesson`
first, then the saved tab session (`codefield.session.context.v1`), then Learn
progress `lastId`. It checks that the id exists in the catalog, highlights the
lesson on open, scrolls it into view and scopes the progress summary to its
track. Practice's own guided-path close button now uses `guided-path-close`, so
it no longer shares the `#path-close` id with the shared picker.

`app/global-entries.js` is imported by `app/unified-nav.js` and adds one Search
entry to every unified header. Pages other than Learn also get one Paths entry
that opens the shared Learn path picker; Learn already has its own path button.
Learn keeps no duplicate Paths button, and the Search quick link inside Learn's
dialog reuses Learn's live picker instead of creating a second dialog or
reloading the page. The six built pages that keep their own header
(`delivery-board.html`, `project-map.html`, `demo.html`, `floating.html`,
`how.html` and `blog.html`) also load `global-entries.js` from
`tools/route-catalog.js` and mount the same entries on load into their existing
header controls, with their small `app/global-entries.css` sheet. `Ctrl+K` and `Cmd+K` open global search on
all of these pages, while `Ctrl+Shift+K` stays with the existing Library drawer.
The dialog modules and styles load on first use, so other routes do not pay for
them at boot. On phone widths the entry labels collapse to icons and the
shortcut hint hides below 1360 px, which also keeps the 1280 px Learn header
free of overflow.

`app/global-search-model.js` ranks results in five groups: lessons, problems,
paths, projects and files. Problems start with the compact 299-entry path list
and authored problems; opening the dialog also fetches `app/catalog.json`
(4,115 questions) and merges each question's tags, number and difficulty over
the compact list. Paths include the 21 lesson paths, 18 structured practice
paths and 27 Learn tracks. Projects include the two active projects, track
capstones and the Scene project map. Files are read through `loadLibrary` from
`app/workspace-library.js`, so the current workspace library
(`codefield.workspace.library.v2`) and legacy saved files migrate into search;
names, paths, language and linked problem metadata are searchable, not file code.
`app/global-search.js` and `app/global-search.css` provide the dialog: category
chips, empty-state counts, quick links (including opening the shared path
picker), arrow-key navigation and Enter to open. The results listbox holds one
labelled group per category; each group starts with 8 results and a Show more
control in a separate bar outside the listbox adds the next 20 until the group
is complete. The search input is a combobox wired to the results listbox with
`aria-expanded`, `aria-selected` and `aria-activedescendant`; `Esc` clears a
query but keeps the selected category, then closes when the query is empty.
Problem results and structured Practice-path results keep `fromLesson` when
opened from Learn, from a Practice URL that already has it, or from the saved
tab session lesson on another page, so Practice keeps the current lesson and
shows its return link. If the catalog fetch fails, the dialog still searches
the compact path problems and authored problems, and retries the catalog on the
next open. `isLessonId` in `app/flow-context.js` is the one lesson id validator
for session context and search; storage keys come from their owning modules and
the picker reads progress through `readLearnProgress`. The spark rank ladder now
lives only in `app/learn-catalog.js`, authored-problem parsing lives in
`app/global-search-model.js`, both dialogs share `app/lazy-stylesheet.js`, and
search loads the library through `app/workspace-library.js`.

Audit follow-up (21 December 2026): the single audit found and I fixed these
gaps. Learn's Search quick link reuses Learn's live picker, so it no longer
mounts a second dialog or reloads the page. A failed problem catalog fetch now
retries on the next open. The results listbox now holds labelled `group`
sections, and the Show more controls moved to a separate bar outside the
listbox. Lesson id validation and storage keys have one owner per module
(`isLessonId` in `app/flow-context.js`; progress and state keys are read from
their owning modules), and unused picker/search API and exports were removed.
Practice's guided-path close control is `guided-path-close`, so it no longer
shares `#path-close` with the shared picker. The online `how.html` and
`blog.html` pages load `global-entries.js` through the built route pipeline
(`tools/route-catalog.js` lists 30 routes); `offline.html` stays isolated. On
390 px site headers, the entries wrap with the site links into two rows.

Checks after the audit fixes: `npm run build` passed (30 route entries, 427 JS
files, 12,767 KiB; 33 CSS files, 5,269 KiB). Focused tests passed 93 of 93,
including `tests/global-search.test.js`, `tests/learn-path-picker.test.js`,
`tests/route-build.test.js`, `tests/surface-map.test.js`,
`tests/ui-history.test.js`, `tests/a11y-polish.test.js`,
`tests/workspace-frame.test.js`, `tests/session-context.test.js`,
`tests/context.test.js`, `tests/library.test.js`, `tests/navigation-model.test.js`
and `tests/workspace-library.test.js`. Another 52 tests passed for Learn hub,
flow context, Learn progress, session context and lessons.
`node tools/surface-map-check.mjs` passed (43 routes, 0 errors);
`node tools/claims-check.mjs` passed. `node tools/first-session-check.mjs`
passed Playground, Learn and Practice. `node tools/unified-nav-check.mjs`
passed 664 of 664 checks on a clean run. The hardening browser probe passed 29
of 29 checks: picker lesson recovery from URL, session and progress; one close
id on Practice; Learn quick link reuse without reload; search result groups and
Show more outside the listbox; `fromLesson` retention; legacy file migration;
`Esc` category retention; failed catalog retry; mobile sheet fit; and no
exceptions or failed requests. The standalone browser probe passed 80 of 80
checks on Delivery board, Project map, Phase One demo, Second display, How it
works and Blog at 1440 px and 390 px, including both built static pages.
Desktop and 390 px screenshots were inspected for the search Show more bar and
the How it works and Blog headers. The full app suite and manual screen-reader
pass were not run.

## Verification record (18 December 2026)

- Full unit suite on the combined tree: 1,903 tests, 1,899 passed, 4 skipped, 0 failed.
- Focused suites on the final tree after audit fixes: 158 tests, 158 passed, 0 failed. The prediction retry, Recall source-link/supersede and pack CLI fixture tests all pass.
- Build: 28 route entries, 389 JS files (10,911 KiB) and 33 CSS files (5,267 KiB).
- Packs: `learning-loop-v2` (1 fixture), `BookBot` (2 fixtures) and `Fix-It Pack` (5 fixtures) validate; all 8 trace fixtures pass. The CLI now normalizes CRLF/LF output before comparison.
- `node tools/claims-check.mjs`: passed.
- Built-app browser journey gate: 6/6 steps passed before the final evidence fixes.
- Final-tree limit: a full unit suite and browser rerun after the last fixes hit a full system drive (`C:` had 0 bytes free). Go compilation failed in the linker (`not enough space on the disk`), and the browser Files backup download produced no file. Run the full suite and browser gate again on a drive with free space before release; those two runs are not a final-tree pass.
- `npm run build` updated `app/learn.html`, `app/bug-hunt.html`, `app/learning-paths.html`, `app/problems-v2.html` and `app/ui-history.html`. Commit the refreshed bundles with the source.

### Native Boot.dev code and trace runners shipped (21 December 2026)

- `app/bootdev-runners.js` and `app/bootdev-native-scenarios.js` provide
  browser-safe local shell and Git runners and a runner facade for Go. Shell
  runs against a deterministic in-memory filesystem; Git runs a deterministic
  virtual repository per lesson; neither touches the host filesystem, host Git,
  or the network. Go uses the existing local/server Go runner; tests inject the
  local Go toolchain.
- SQL runs through the local SQLite runtime. `app/sql-script.js` splits scripts
  and formats per-statement rows and errors, `app/sql-worker.js` handles a new
  `run-script` message on one fresh database, and `app/sql-cell.js` adds
  `runSqlScript` for sequential statements. The browser and Node tests share
  the same result formatting. Two SQL sections are checked as intentional
  errors: the relations foreign-key insert and the WHERE alias example, which
  now uses an aggregate alias so SQLite rejects it as the lesson explains.
- Runnable code sections are now 51 of 57: 29 Python, 8 bash (5 Linux and 3
  Git command blocks), 9 SQL, and 5 Go. Six sections stay read-only by design:
  2 Git example outputs (`git log` and a commit graph), 2 text transcripts
  (conflict markers and a traceback), 1 SQL 'Counting' explanation note, and 1
  Python example that fails on purpose.
- All 34 trace fixtures now use native languages: 16 Python, 5 shell, 3 Git, 5
  SQL, and 5 Go. No shell, Git, SQL, or Go lesson uses a Python trace model.
  `app/record-trace.js` records native shell/Git/SQL traces and keeps the
  existing Python/JavaScript/Ruby/Go instrumentation paths; `app/learn.js`
  enables Run and Trace for the native code sections; `app/lesson-loop.js`
  passes lesson and fixture ids into trace recording.
- `tools/bootdev-quality-check.mjs` now checks 143 claims across 12 gates: 9
  passed (runnable-code, code-gate, trace, predict, practice-mix, hints,
  misconception, sources, locate), 3 partial (structure, problem, access), and
  0 open. RM3 stays next because a human screen-reader session and later-stage
  content remain. `src/bootdev-roadmap.js`, `docs/bootdev-roadmap.md`, and
  `app/bootdev-roadmap.html` were rebuilt from the shipped data.
- Checks run in this pass: `node tools/bootdev-quality-check.mjs` exited 0 with
  all 143 claims matched; `node --test tests/bootdev-roadmap.test.js` exited 0
  (10 of 10 tests); `node tools/bootdev-roadmap.mjs build` and `check` exited 0.
- Lead integration pass on 21 December 2026: `node --test
  tests/bootdev-roadmap.test.js tests/bootdev-path.test.js
  tests/bootdev-contract-integration.test.js
  tests/bootdev-contract-tracks.test.js` exited 0 (34 of 34 tests, 0 skipped);
  `npm run build` exited 0 (28 route entries, 410 JS files / 11,944 KiB, 33 CSS
  files / 5,294 KiB); `node tools/claims-check.mjs` passed; `node
  tools/bootdev-quality-check.mjs` matched all 143 claims. A headless Edge probe
  at 1440 px recorded pass evidence for all 34 trace fixtures (16 Python, 5
  shell, 3 Git, 5 SQL, 5 Go), ran and traced representative bash, Git, SQL, and
  Go snippets, checked both intentional SQL errors and the read-only Git log
  section, and showed 9 passed / 3 partial gates on the rebuilt board, with 0
  console errors. The full unit suite was not run in this pass.
- Audit fixes on 21 December 2026 tightened Go trace fidelity and coverage:
  `app/scalar-trace.js` now instruments Go `=`, `+=`, and comma-argument
  assignments; `src/trace-normalize.js` detects `func main` as the Go entry;
  Go trace fixtures capture their real path values (`left`/`right`/`sum`/
  `total`, error `status` 200 to 404, `workers` and `sum`), with facts and
  `minSteps` aligned and direct per-assignment assertions in
  `tests/bootdev-contract-tracks.test.js`. `tools/bootdev-quality-check.mjs`
  now derives its tested language list from assertions in
  `tests/bootdev-path.test.js` and checks the Go skip message, so deleting a
  language test fails the check. New tests cover the read-only Python
  `Input that fails` section raising `ZeroDivisionError` and the
  `runSqlScript` worker error and timeout paths. The focused test command
  exited 0 (67 of 67 tests, 0 skipped), `node tools/bootdev-quality-check.mjs`
  matched all 143 claims, and `node tools/claims-check.mjs` passed. A second
  headless Edge probe on the final build again recorded pass evidence for all
  34 trace fixtures (16 Python, 5 shell, 3 Git, 5 SQL, 5 Go), with 0 console
  errors. `npm run build` updated the bundles (410 JS files, 33 CSS files) and
  `npm run sites:stage` then `npm run sites:check` passed (1249 files, 37
  worker checks); the generated `sites/codefield/public` staging copy was not
  deployed.

### RM1 next-chapter lessons shipped (21 December 2026)

- Added 26 lessons to complete the next chapter of every shipped track:
  Python +2 (14 to 16, chapter 2 full), Linux +2 (5 to 7), Git +4 (3 to 7),
  Programming Models +6 (2 to 8), Debugging Lab +5 (2 to 7), Go +5 (3 to 8),
  and SQL +2 (5 to 7). Each new lesson after Python fills chapter 1 of its
  track. Totals are now 60 lessons and 60 problems, with 8 full chapters and
  60 of 566 planned lessons shipped (11 percent).
- New files are `app/content/bootdev/{python,linux,git,models,debug,go,sql}-rm1.js`,
  plus parallel `problems-*-rm1.js` and `contract-*-rm1.js` modules.
  `app/content/bootdev-path.js` imports them, appends the new lessons after the
  old lessons on each track, and merges the new problems and contracts.
  `app/content/bootdev-tracks.js` maps the new lessons to their chapters, and
  `app/learning-graph.js` links them to the existing 21 concepts.
- Every new lesson has 11 sections, 6 callouts, 1 quiz, 1 retrieval prompt,
  3 objectives, 30 minutes, at least 4 steps, a Python checkpoint, one runnable
  code section, one native trace fixture, predict and explain practice items,
  3 levelled hints with evidence, a misconception and counterexample, an HTTPS
  source, `reviewed: '2026-12-21'`, and a graded problem with 4 tests (2 hidden).
  The pack now has 646 sections, 83 code sections (77 runnable: 36 Python,
  14 bash, 11 SQL, 16 Go; 6 read-only), 60 trace fixtures (23 Python, 7 shell,
  7 Git, 7 SQL, 16 Go), 157 non-write practice items (47 predict, 47 explain,
  21 trace, 21 debug, 21 extend), 238 problem tests, 120 problem hints,
  60 checkpoints, and 1,895 lesson minutes.
- `src/bootdev-roadmap.js` returns no next lesson when no later lesson has
  shipped for the next chapter (so all seven tracks at their new chapter
  boundary show a dash while naming the chapter to build next), sets
  `ROADMAP_DATE` to 2026-12-21, keeps `facts.chaptersDone` equal to the
  top-level count, and updates the quality-gate evidence, slice text,
  comparison rows, and gap count to the new totals. `docs/bootdev-roadmap.md`
  and the rebuilt offline board (`app/bootdev-roadmap.html`) match the live
  data.
- `tools/bootdev-quality-check.mjs` checks 151 claims across 12 gates, including
  the 34 old and 26 new review dates and all 60 recorded access results.
- The trace gate evidence credits the integration test for all 60 fixtures,
  the earlier Edge probe for 34 of 34, and the 60-lesson automated Edge access
  check for layout, keyboard, and ARIA semantics. No 60-lesson Edge trace probe
  was run. `tests/bootdev-path.test.js` now executes every Python checkpoint
  and graded problem by checkpoint/problem language instead of tutorial
  language, so the 19 new lessons on bash/Git/Go/SQL tracks are covered along
  with the rest (60 checkpoints, 60 problem solutions and starters). New Git
  lessons use `language: 'git'` like the existing Git lessons, the models text
  problem uses Python's `len(text)` constraint, and the models bits and text
  trace fixtures use real `<<` and `len`/`utf8.RuneCountInString` operations.
- Checks run on the final tree: `node --test` on
  `tests/bootdev-roadmap.test.js`, `bootdev-path.test.js`,
  `bootdev-contract-integration.test.js`, `bootdev-placement.test.js`,
  `bootdev-steps.test.js`, and the new `bootdev-rm1-slice.test.js` exited 0
  (36 of 36 tests, 0 skipped); `node tools/bootdev-quality-check.mjs` matched all
  151 claims; `node tools/claims-check.mjs` passed; `node
  tools/bootdev-roadmap.mjs check` passed; `node tools/build-content-index.js`
  regenerated the indexes (324 content problems, 313 lessons, 562 recall cards;
  299 path problems, 11 content paths, 4,254 difficulties; 299 offline-coach
  problems); `npm run build` exited 0 (28 route entries, 410 JS files /
  12,419 KiB, 33 CSS files / 5,294 KiB); `CODEFIELD_URL=http://127.0.0.1:8766
  node tools/bootdev-access-check.mjs` passed all 60 lessons at 390 px with
  keyboard and ARIA checks and 0 console errors; `npm run sites:stage` then
  `npm run sites:check` passed (1,270 files, 37 worker checks). The staging copy
  was not deployed, no human screen-reader session is recorded, and the full
  unit suite was not run in this pass.

### Shared workspace frame and pane rules (21 December 2026)

- Added `app/workspace-shell.css` in `@layer field` as the shared frame and pane
  contract for Learn, Practice and Playground. It defines the shared tokens
  (`--ws-pane-head-h`, `--ws-bottom-h`, `--ws-pane-border`, `--ws-pane-bg`,
  `--ws-switch-h` and related values), pane structure classes (`.ws-app-header`,
  `.ws-main`, `.ws-frame`, `.ws-pane-grid`, `.ws-pane`, `.ws-pane-head`,
  `.ws-pane-body`), the single-pane switch (`.ws-pane-switch`), the bottom row
  (`.ws-bottom-row`) and the splitter (`.pane-grip.ws-splitter`). Pane header
  size steps from 48 px to 40 px below 1100 px and 36 px below 760 px; the
  bottom row defaults to 40 px. Header and bottom-row display declarations stay
  normal priority so compact and phone layers can still hide them.
- Playground adopted the frame first. Its static shell and deferred template mark
  the app header, main, workspace, pane grid, code map, editor pane, methods
  pane, visualizer pane, editor bar, editor footer, editor body and live result
  body. Runtime hooks mark the method explorer head, result tabs, method dock
  and the Playground-only insights panel; `workspace-editor.js` adds
  `.ws-pane-switch` to the Write/Explore control and sets
  `data-ws-view="split|single"` on the editor area. The switch styles moved out
  of `workspace-bootstrap.css` and `field-playground.css` into the shared
  sheet. `field-playground.css` now consumes `--ws-pane-head-h` for its result
  row and `--ws-pane-edge` for pane top colors. Its old 56 px editor header,
  38 px footer, 47 px method header, 55 px result-tab rules and stale
  pane-surface declarations were removed; only compact and phone overrides
  remain. The shared pane header and bottom row now own the desktop sizes.
- The Write/Explore switch now captures the output panel's hidden state when
  entering Write, so Explore restores the resting live-result view. Earlier the
  state was cached before the run stage hid the output panel, so resizing to
  759 px after a Write/Explore cycle squeezed the live result.
- The splitter rules moved from `field.css` into `workspace-shell.css`, and
  `pane-widths.js` adds both `.pane-grip` and `.ws-splitter`. Learn, Practice,
  Playground, Projects and Language Reference load the shared sheet after
  `field.css`. Learn and Practice also mark their app headers and main areas
  with `.ws-app-header` and `.ws-main`. Their own pane grids stay in place for
  the next slice; no `.ws-pane` hooks are added to Learn or Practice editors.
- `tests/workspace-frame.test.js` checks the shared tokens and classes, the
  Playground static/deferred hooks, runtime class adoption, route source lists
  and the removal of duplicated splitter, switch, pane-header and footer rules.
  `tools/check-workspace-layout.mjs` now also checks computed Playground sizes
  at 1440 px (48 px pane headers, 40 px footer, 32 px switch), shared pane and
  splitter counts, and the Write/Explore state, hidden analysis panes, visible
  output in Write, and restored output visibility in Explore.
  `docs/layout-master-plan.md` documents the contract and current adoption.
- Checks on the final tree: `npm run build` exited 0 (28 route entries, 410 JS
  files, 33 CSS files). Focused tests in `tests/workspace-frame.test.js`,
  `route-build.test.js`, `first-intent.test.js`, `learn-today.test.js` and
  `prediction-lock.test.js` passed 31 of 31. Playground layout audit passed 173
  of 173 checks across nine widths (1440x900, 1100x800, 1099x800, 1024x768,
  844x900, 760x900, 759x900, 390x844, 320x700) with 0 console errors. A direct
  browser probe at 1440 px measured 56 px app header, 48 px editor bar, method
  head and result tabs, 40 px editor footer, 32 px shared switch, 12 px pane
  radii, and no horizontal overflow at 390 px; Write/Explore toggled
  `data-ws-view` and hid/restored the four analysis surfaces. The direct probe
  also verified Learn and Practice have zero `.ws-pane` nodes after scoping.
  `node tools/check-workspace-layout.mjs` passed the new Playground size and
  switch checks, the resize loop through 390 px, index/projects/learn/
  language-reference/practice splitter drag/reload/reset and reference
  navigation, then stopped at `Toolbar clipped at 390`; that check measures a
  pre-existing phone toolbar overflow (Share/Cells visible in a scrollable
  `.editor-tools`, scroll width 243 px vs client width 210 px before this
  slice) outside this work. The layout audit also reported pre-existing Learn
  failures at 1100 and 1024 px (rail labels at 9.5 px and a clipped insights
  panel) and a Practice 1440 px expanded-insights failure; Learn and Practice
  have zero `.ws-pane` nodes. At 760 px the Playground footer wraps its two-line
  compact content to 57 px (40 px minimum); compact phone rules still override
  the shared token (47 px editor bar at 390 px, 32 px result tabs). No full unit
  suite, screen reader or manual phone pass was run.

### Learn and Practice pane adoption (21 December 2026)

- `app/workspace-shell.css` now exposes border-width, top-width, position,
  color, shadow and right-divider tokens in `.ws-pane`. Added
  `.ws-pane--flush` for joined panes without their own border, radius or
  shadow, with divider width reset to 0, and `.ws-pane--inset` for nested 9 px
  code and result cards with a 1 px border, inset background and muted text.
  Both variants reset inherited surface tokens, and a zero-specificity nested
  plain-pane reset stops a pane inside another pane from inheriting its
  parent's border, radius, position, edge or background tokens while page
  accents and responsive roles still win.
- Learn adopted the shared rules. `app/learn.html` marks `.learn-shell` as
  `.ws-frame`, both panes `.ws-pane.ws-pane--flush`, both headers
  `.ws-pane-head` and both bodies `.ws-pane-body`. `app/learn-redesign.css`
  removed duplicated pane surface, header and body declarations and sets the
  header height, padding and gap through `--ws-pane-head-*` on the header
  selectors, including the <=540 px lesson, <=470 px workbench, expanded dialog
  and short-landscape cases. Split mode sets `--ws-pane-divider-w: 1px` on the
  lesson pane to keep the shared border token as the divider.
- Practice adopted the shared rules. `app/problems-v2.html` marks
  `.problem-main` as `.ws-frame`, the problem browser, statement and workbench
  as `.ws-pane`, and `.statement-body` as `.ws-pane-body`. `app/practice.js`
  adds `.ws-pane-grid` to `.practice-display`, `.ws-pane` to the result rail,
  and `.ws-pane.ws-pane--inset` to the code pad column and every result pane
  (Atlas, Values and the result-pane loop). `app/practice-workspace.css`
  removed duplicated pane surfaces, the dead phone statement surface and the
  redundant relative-position token block, and uses `--ws-pane-position`
  tokens for the problem browser and responsive sticky/static roles; the
  space-drawer mirror uses `--ws-pane-border-w: 0px`. `app/field-study.css`
  removed the moved pane-surface, inset, radius and inset-edge declarations and
  sets `--ws-pane-edge` for the mint problem browser, lilac statement, orange
  workbench, blue result rail and lilac tests view. Older `signature.css` and
  `modern.css` Practice theme rules still contain overridden pane values; they
  do not win against the shared field layer and stay for a later cleanup.
- `tests/workspace-frame.test.js` now checks the new tokens and variants, the
  inherited-token resets, the static Learn and Practice markup hooks, the
  runtime Practice pane classes, the token-based Learn header rules, the
  removed dead phone statement surface and the removal of duplicate pane
  rules. `tools/check-workspace-layout.mjs` now checks the shared pane hooks
  and computed surfaces on Learn and Practice at 1440 and 390 px before its
  existing Playground and reference passes.
- Checks on the final tree: `npm run build` exited 0 (30 route entries, 427 JS
  files, 12,767 KiB; 33 CSS files, 5,274 KiB). `tests/workspace-frame.test.js`
  passed 12 of 12. Focused tests in `workspace-frame.test.js`,
  `route-build.test.js`, `surface-map.test.js`, `learn-navigation.test.js`,
  `learn-initial.test.js`, `learn-path-picker.test.js`, `lesson-loop.test.js`,
  `practice-harness.test.js`, `practice-loop.test.js` and `practice-search.test.js`
  passed 88 of 88; the separate `ui-history.test.js`, `practice-harness.test.js`
  and `learn-first-paint-browser.test.js` run passed 14 of 14 (92 distinct
  tests; `practice-harness.test.js` ran in both). A direct browser probe
  compared computed geometry and surfaces with the pre-change baseline for all
  18 scenarios (8 Learn, 10 Practice; 0 mismatches, 0 console errors). Final
  screenshot comparison gave 12 exact matches and 6 tiny differences of at
  most 135 pixels with a channel delta of at most 2; an earlier animated Run
  button capture differed by 539 pixels with delta 81 and was not reproducible
  on recapture. Visual inspection showed no layout change.
  `tools/check-workspace-layout.mjs` passed the new Learn/Practice pane checks
  at 1440 and 390 px, drag/reload/reset and reference checks, then stopped at
  the existing `Toolbar clipped at 390` Playground assertion.
  `tools/layout-audit.js`, the full unit suite, physical-device and
  screen-reader checks were not run.

## Verification commands

- `node --test tests/learning-graph.test.js`
- `node --test tests/learning-pack.test.js`
- `node --test tests/learner-state.test.js tests/learning-evidence.test.js`
- `node --test tests/recall.test.js`
- `node --test tests/learning-loop.test.js`
- `node --test tests/practice-harness.test.js tests/lesson-loop.test.js`
- `node --test tests/prediction-lock.test.js`
- `node --test tests/learning-measure.test.js`
- `node tools/claims-check.mjs`
- `node tools/bootdev-quality-check.mjs`
- `node tools/bootdev-roadmap.mjs check`
- `CODEFIELD_URL=http://127.0.0.1:8766 node tools/bootdev-access-check.mjs` (built local server)
- `npm run build` (integrator only)

Cards run only their narrow checks. Do not run `npm run build` inside a card.
Report files changed, commands with exit codes, and anything not verified.
