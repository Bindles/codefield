# Practice scoring

`app/practice-score.js` scores a Practice run from the published test results.
The score is pure and can be tested without a browser.

## Inputs

`scorePracticeRun({results, total, stale, sourceRevision, currentRevision})`

- `results` is the list of example rows. A row can be a pass, a failure, an
  exception (`error`, `exception`, or `status: 'error'`), or skipped
  (`skipped: true` or `status: 'skipped'`).
- `total` is the number of published tests. The denominator is the larger of
  `total` and the number of result rows, so unchecked tests still count.
- `stale` marks a result from an older draft.
- `sourceRevision` and `currentRevision` are optional source hashes. If both
  are present and differ, the run is stale.

## Outputs

The score returns:

`{status, passed, failed, errors, skipped, stale, total, denominator, percent, nextAction, sourceBound}`

| Status | Rule |
| --- | --- |
| `stale` | `stale` is true, or the source revisions differ. |
| `empty` | The denominator is zero. |
| `pass` | Every published test passed, with no failures, errors or skips. |
| `partial` | At least one test passed, but the run is not a pass. |
| `fail` | No test passed. |

`percent` is `round(passed / denominator * 100)`, clamped to 0–100.
`sourceBound` is true only when the result is not stale.

## Next actions

- Stale: `Run again on the current code.`
- Empty: `Add a test case and run again.`
- Pass: `All tests passed.`
- Errors only: `Fix the runtime error and run again.`
- Skipped only: `Run the skipped tests and try again.`
- Other failures: `Fix the failing tests and run again.`

Practice uses this score for the result summary, the next-action note and the
progress control. The existing `exampleProgress` helper still supplies the
checkpoint wording for the field-problem surface.
