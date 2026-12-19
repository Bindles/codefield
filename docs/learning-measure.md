# Local learning measurement

`app/learning-measure.js` turns local learner data into a small, portable
learning report for Codefield 2.0. It is read-only and local-first: no DOM, no
network, no telemetry, no storage writes, and no new learner state.

## Inputs

- The shared learner ledger (`codefield.learner.v1`) via
  `learner-state.js` (`readLearnerState` on an in-memory copy).
- Valid concept evidence via `learning-evidence.js` (`listLearningEvidence`,
  `evidenceByConcept`).
- The concept catalog via `learning-graph.js` for stage and title.
- An optional Recall Deck state passed as `{recallState}`. The module never
  reads browser storage for recall data.

The input state is not changed. `includeCode` is accepted for forward
compatibility and is ignored in report version 1.

## Report shape

`exportLearningReport(state, {now, includeCode, recallState})` returns:

```json
{
  "format": "codefield-learning-report",
  "version": 1,
  "generatedAt": "2026-12-18T12:00:00.000Z",
  "concepts": [
    {
      "conceptId": "values-and-types",
      "stage": 1,
      "title": "Values and types",
      "highestLevel": "predict",
      "passedLevels": ["predict"],
      "attempts": 2,
      "lastAt": "2026-12-18T10:00:00.000Z"
    }
  ],
  "evidence": [
    {
      "conceptId": "values-and-types",
      "level": "predict",
      "result": "pass",
      "source": "lesson",
      "at": "2026-12-18T10:00:00.000Z",
      "detail": "Predicted 42."
    }
  ],
  "funnel": {
    "lessonsCompleted": 2,
    "problemsSolved": 2,
    "evidenceCount": 5,
    "predictAttempts": 2,
    "traceAttempts": 1,
    "projectsBuilt": 1
  },
  "outcomes": {
    "firstPassRate": 0.75,
    "delayedReviewRate": 0.5,
    "hintIndependenceRate": 0.6,
    "projectCompletionRate": null
  }
}
```

### Concepts and evidence

- `concepts` includes only concepts with valid evidence. `highestLevel` and
  `passedLevels` count only `result: "pass"` records. An unknown concept keeps
  `stage: null` and uses its id as the title.
- `evidence` lists each valid `learning.evidence` record in time order.
  It contains no event ids, learner ids, source paths, code, or drafts.

### Funnel counts

| Field | Definition |
| --- | --- |
| `lessonsCompleted` | Distinct lesson ids in the ledger's completed lessons. |
| `problemsSolved` | Distinct problem slugs with a passed attempt; hard variants share the slug. |
| `evidenceCount` | Valid learning evidence events. |
| `predictAttempts` | Evidence events at level `predict`, pass or fail. |
| `traceAttempts` | Evidence events at level `trace` or with source `trace`; one event counts once. |
| `projectsBuilt` | Distinct `sourceId` values with `source: "project"`, level `build`, and result `pass`. |

### Outcomes and honest gaps

Every rate is `null` when its denominator is zero. Rates are rounded to four
decimal places.

| Field | Definition | Null when |
| --- | --- | --- |
| `firstPassRate` | Share of events with an explicit boolean `meta.firstPass` that passed with `firstPass: true`. If no event has that flag, falls back to events with finite `meta.attempts >= 1`, counting a pass with one attempt or fewer as first pass. | Neither field exists. |
| `delayedReviewRate` | Share of reviewed Recall Deck cards whose last recorded answer was correct. Only cards with `reviewedAt > 0` and `lastResult` of `correct` or `wrong` count. This is a reviewed-card accuracy proxy, not a strict 7/30-day delayed-recall measure; the field name is kept for the 2.0 contract. | No `recallState` is passed or no card was reviewed and answered. |
| `hintIndependenceRate` | Share of evidence events with recorded hint counts (`meta.hints` or `meta.hintsUsed`) that passed with zero hints. | No event records hint usage. |
| `projectCompletionRate` | Not computed in report version 1: the ledger has no reliable "project started" denominator, so finished projects are shown in `funnel.projectsBuilt` only. | Always. |

`measurementSummary(state, options)` returns
`{generatedAt, conceptsTracked, funnel, outcomes}` using the same report.

## Validation

`validateLearningReport(report)` never throws. It returns `{ok, issues}` with
indexed paths. It rejects:

- a wrong `format` or `version`;
- missing required fields or wrong types;
- unknown evidence levels, results, or sources;
- rates that are not `null` or a number from 0 to 1;
- non-JSON values: `NaN`, `Infinity`, `undefined`, functions, symbols,
  bigints, dates, class instances, cycles, or nested data over 30 levels.

## Privacy

The report is built from local data and contains only the fields listed above.
It never includes learner code, drafts, raw activity ids, storage keys,
secrets, or network identifiers. Sharing or exporting the JSON is always an
explicit learner action; this module does not upload or persist anything.

To export locally, call `exportLearningReport(state, {recallState})` and
`JSON.stringify` the result in a local tool or script. There is no server
endpoint and no background telemetry.

## Checks

```bash
node --test tests/learning-measure.test.js
node tools/learning-measure-check.mjs
```

The CLI seeds an in-memory ledger, checks deterministic counts and rates,
confirms no code leaks, rejects bad reports, and prints one pass line.
