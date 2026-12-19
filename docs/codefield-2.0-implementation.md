# Codefield 2.0 implementation contracts

Status: Phase 0 foundation and early Phase 1 slices shipped (18 December 2026).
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
  delayedReviewRate, hintIndependenceRate, projectCompletionRate}}`.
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

- Packs are validated example/project packs; they are not yet imported into the default Learn catalog by `pack-loaders`, and native `toContentPack` does not carry v2 `steps`/`traceFixtures` yet. The CLI `validate` now runs trace fixtures that have `expected.output` in the local runtime and fails on a mismatch.
- Prediction evidence uses `sourceId = "<lock id>@<committedAt>"` so a later retry is new evidence while repeated clicks dedupe. A later pass at the same or higher level closes earlier failed evidence cards in Recall Deck.
- The Learn Today panel currently passes `activeProject: null`; project state is not wired yet.
- Coach UI calls still use the old hint path; `hint-ladder.js` and `evidencePacket` are ready but not yet wired into the AI route/UI.
- `delayedReviewRate` in the learning report is the latest reviewed Recall Deck card accuracy, not a strict 7/30-day delayed-recall measure. It stays null unless the caller passes recall state.
- Project Studio runner/Docker, SQL/Git/HTTP/shell visual models, Tier B trace transports, and Stage 3–8 content remain open.
- Rendered UI was not visually reviewed in a browser in this pass; browser checks are listed in the final verification record.

## Verification record (18 December 2026)

- Full unit suite on the combined tree: 1,903 tests, 1,899 passed, 4 skipped, 0 failed.
- Focused suites on the final tree after audit fixes: 158 tests, 158 passed, 0 failed. The prediction retry, Recall source-link/supersede and pack CLI fixture tests all pass.
- Build: 28 route entries, 389 JS files (10,911 KiB) and 33 CSS files (5,267 KiB).
- Packs: `learning-loop-v2` (1 fixture), `BookBot` (2 fixtures) and `Fix-It Pack` (5 fixtures) validate; all 8 trace fixtures pass. The CLI now normalizes CRLF/LF output before comparison.
- `node tools/claims-check.mjs`: passed.
- Built-app browser journey gate: 6/6 steps passed before the final evidence fixes.
- Final-tree limit: a full unit suite and browser rerun after the last fixes hit a full system drive (`C:` had 0 bytes free). Go compilation failed in the linker (`not enough space on the disk`), and the browser Files backup download produced no file. Run the full suite and browser gate again on a drive with free space before release; those two runs are not a final-tree pass.
- `npm run build` updated `app/learn.html`, `app/bug-hunt.html`, `app/learning-paths.html`, `app/problems-v2.html` and `app/ui-history.html`. Commit the refreshed bundles with the source.

## Verification commands

- `node --test tests/learning-graph.test.js`
- `node --test tests/learning-pack.test.js`
- `node --test tests/learner-state.test.js tests/learning-evidence.test.js`
- `node --test tests/recall.test.js`
- `node --test tests/learning-loop.test.js`
- `node --test tests/prediction-lock.test.js`
- `node --test tests/learning-measure.test.js`
- `node tools/claims-check.mjs`
- `npm run build` (integrator only)

Cards run only their narrow checks. Do not run `npm run build` inside a card.
Report files changed, commands with exit codes, and anything not verified.
