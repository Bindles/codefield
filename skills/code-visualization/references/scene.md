# Execution scene, step events, and walkthrough

This file covers the per-step visual model: bounded step events, the scene
model with variable cells and loop context, plain-language captions, and the
walkthrough beat selector. All of it is pure and reads canonical trace steps.

## Step events — `lib/step-events.js`

```js
import { createStepEvents, stepEventSummary, STEP_EVENT_LIMITS } from '../lib/step-events.js';

const result = createStepEvents({ source, language: 'python', trace, steps, limits });
```

- Inputs: `source`, `language`, `trace` (or `steps`), optional `limits`.
- Defaults (`STEP_EVENT_LIMITS`): `maxEvents: 500`, `maxSteps: 120`,
  `maxVariables: 32`, `maxText: 400`. Limits can only be lowered.
- Identity: `sourceRevision` is the FNV-1a `rev-xxxxxxxx` from
  `lib/run-journal.js` of the source text (or `trace.sourceVersion` when
  source is empty); `traceId` is `trace.id` or
  `trace-<revision>-<language|unknown>`; event id is
  `evt-<traceId>-<index>`; `stepId` is `step.id`/`step.stepId` or
  `step-<index>`. Same input always gives the same ids and list.
- Event shape: `{version: 1, id, index, traceId, sourceRevision, language,
  kind, line, frameId, callId, parentCallId, stepId, event, variables,
  changes, story, outputDelta, error, truncated}`.
- `kind`: `call`, `return`, and `mutation` stay; `assignment` with any
  change or changed variable becomes `mutation`; other known events keep
  their name; unknown events become `line`.
- Call nesting: a deterministic call stack tracks `call` and `return`.
  Calls push their id (`callId`, `frameId`, `stack` top, or `call-<index>`);
  returns pop the matching id or the top. `parentCallId` uses
  `step.parentCallId`, the stack parent, the previous call for calls, or the
  call below the current call. Other events inherit the top call id.
- Variables are normalized to `{name, type, display, changed, missing,
  previous, truncated, size?}`; changes to `{path, kind, before, after,
  truncated}` (strings become `{path, kind: 'mutation', before: '', after:
  ''}`); text is collapsed and cut at `maxText` with `…`.
- Returns `{version: 1, traceId, sourceRevision, language, events, limits,
  truncated: {steps, events, variables, changes, text}, totalSteps,
  totalEvents}`. `stepEventSummary(events)` returns `{total, calls, returns,
  mutations, exceptions, truncated, traceIds, firstId, lastId}`.

## Scene model — `lib/execution-scene-model.js`

```js
import { buildSceneModel, sceneCaption, sceneSummary, sceneValue, iterationContext, codeWindow } from '../lib/execution-scene-model.js';

const scene = buildSceneModel({ source, steps, index, trace, stepEvents });
```

`index` is clamped to `[0, steps.length - 1]`. With no steps the model is
returned with `empty: true`, `event: 'idle'`, `eventLabel: 'Waiting'`,
`tone: 'slate'`, `story: 'Run the code to wake the scene.'`, empty
variables/trail, and zero stats.

Non-empty output fields:

- `empty`, `index`, `total`, `step`, `previous`;
- `event`, `eventLabel` (Start, Line, Condition, Iteration, Assignment,
  Mutation, Call, Return, Output, Exception, End), `tone`;
- `activeLine` (current step line, or previous step's line, or 1);
- `source`, `code` (`codeWindow(source, activeLine, 5)` with `active`,
  `from`, `to`, `total`, and per-line `{number, text, active, visits}`);
- `variables` (see below);
- `iteration` (`iterationContext` result or null);
- `condition` (`{truth, text}` for condition steps or inferred guards) and
  `recentCondition` (last useful condition within 8 steps, `{truth, text,
  line}`);
- `changed` (count of changed variables), `result` (text of `step.result`),
  `story`, `valueExplanation`, `output` (collapsed `outputDelta`, max 160
  chars), `trail` (last 24 steps `{index, line, event, tone, changed,
  active}`), `stepEvents`, `currentStepEvent`, `traceId`, and
  `stats: {steps, values, changes, line}`.

### `sceneValue(variable)`

Turns one canonical variable descriptor into a drawing primitive with
`kind`:

| kind | When | Extra fields |
| --- | --- | --- |
| `array` | type `Array`, or display `[...]` that parses as flat cells | `cells`, `size`, `label` (`N item(s)`) |
| `string` | type `String`, or display quoted with `'`/`"` | `characters` (first 14), `size` |
| `number` | type `Integer`/`Float`/`BigInt`, or numeric display | `number`, `magnitude` (log scale 0..1) |
| `boolean` | type `Boolean`, or display `true`/`false`/`True`/`False` | `boolean` |
| `collection` | type `Map`/`Set`/`Object`, or display starts with `[`/`{`/`<` | `size` (if given), `label` |
| `scalar` | anything else | — |

Common fields: `name`, `type`, `display`, `changed`, `previous`, `shared`,
`aliasOf`, `missing`, `truncated`.

`arrayCells(display)` splits a flat array display into cells (quotes and
escapes respected) and returns `null` for nested collections, unbalanced
quotes, or more than 40 parts; it keeps at most 14 cells.

### Variables

`sceneVariables(step, previous)`:

- Current variables come from `step.snapshot.vars` or `step.variables`.
- A current variable is `changed` when the previous step had the same name
  with a different display, or a change path's root matches its name.
- Previous names missing from the current step are appended as
  `missing: true` (up to 8 total), sorted after present variables.
- Passing the clean variable list (not a whole step object) matters when
  calling `explainValueChanges`.

### Loop context

`loopDescriptor(source, line)` looks back up to 10 lines for:

- Python `for name in expression:`;
- JavaScript `for (const x of collection)` / indexed
  `for (i = 0; i < arr.length; ...)`;
- Ruby `for name in collection`;
- Block loops: receiver chain (identifier or literal `[...]`) followed by
  `.each(_with_index|_pair|_char|_entry)?`, `.map`, `.flat_map`, `.select`,
  `.filter`, `.times`, `.upto`, `.downto`, `.step`, or `.forEach`, with
  `do |params|` or `{ |params| }`; a callback fallback reads the first
  parameter of `.method(param)`.

It returns `{line, parentName, itemNames, index: boolean}` or `null`. Names
come from the source, never from evaluation.

`iterationExpression(source, line)` presents the body expression: it removes
`console.log(...)` and `p`/`pp`/`puts`/`print`/`printf`/`warn` wrappers,
unwraps `do |...| body end` / `{ |...| body }` and arrow bodies, walks back
from a Ruby `end` line to the loop body, collapses whitespace, and caps at
140 characters.

`iterationContext(values, {source, line, event, repeated, result})` returns
`{line, parent, item, activeIndexes, expression, result?}` or `null`:

- Requires `repeated === true` or `event === 'iteration'`.
- Parent candidates are observed values with cells (arrays or strings);
  a literal `[...]` parent in the descriptor is added as `literal: true`.
- The item must be another observed value whose token matches a parent cell
  (for strings, a substring run). Descriptor item names restrict candidates;
  scoring favors the described parent (+100), item order (+60, -10 per
  index), changed items (+6), and arrays (+2). An indexed loop can map a
  numeric item to cell index `floor(number)` (+110).
- On the trace's final `end` step the previous iteration is kept and marked
  `settled: true`.

### Conditions

For a `condition` step, `condition` is `{truth: conditionTruth(step.result),
text: conditionText(source, line)}`. For other `line` steps,
`inferredCondition(steps, index, source)` runs the shared line-hook rule
from `lib/trace-output.js` (`applyInferredConditions`) on that step plus the
next different-line step, so the scene and trace normalization agree. The
rule recognizes `if`/`elsif`/`elif`/`unless`/`while`/`until` guards with no
inline body, scans lines at the guard's indent for alternative headers
(`else`, `elif`, `elsif`, `except`, `finally`) that a line hook can skip,
and reports the condition's truth value (`unless`/`until` invert the body
result). `recentCondition` looks back up to 8 steps, stops at an iteration or
when the active line's indent is not deeper than the condition's, and records
the nearest condition.

`iterationOutcome(iteration)` returns `{result, expression, transformed}`
where `transformed` is true when a non-empty result differs from the item's
display.

### Explanation, caption, summary

- `valueExplanation` = `explainValueChanges({source, step, previous,
  variables, before: previousVariables, after: variables, condition:
  condition || recentCondition})`; it is `null` for an `end` step with no
  variables.
- `sceneCaption(model)`: iteration sentence (`Looping over pairs. price is
  12. It becomes 12 with total + price * qty.`), condition sentence
  (`Checking x > 1: true.`), output, return, changed values, start/end, story
  when it is not generic, or `On line N: <source>.`.
- `sceneSummary(model)`: accessible full sentence: `Step X of Y, <event> on
  line N. <vars>.` plus iteration, condition, recent condition, output,
  changed count, and the value explanation's accessible text (for branch
  explanations with a condition, only the change reasons are appended).

## Walkthrough — `lib/trace-walkthrough-model.js`

```js
import { planWalkthrough, beatWindow, WALKTHROUGH_BEAT_LIMIT } from '../lib/trace-walkthrough-model.js';

const plan = planWalkthrough(source, trace.steps, { notes, limit });
const window = beatWindow(plan.beats[0], plan.lines, 2);
```

- `planWalkthrough(source, steps, {notes = [], limit = 12})` keeps usable
  steps (integer line inside the source), picks the first step for each
  distinct line up to `limit` (clamped 3..20), and replaces the last beat
  with the last usable step if its line is not already chosen.
- Each beat: `{line, code (trimmed source line), variables, event, result,
  note, index}`. Variables are the first 12 non-`__` entries from
  `step.variables` (raw adapter steps) or `step.snapshot.vars` (canonical
  trace steps), mapped to `{name, value}` where `value` is
  `String(value ?? display ?? '')`. `note` matches a note whose `match` text
  is included in the source line, else `''`.
- Returns `{code, lines, beats, stepCount, source: 'trace'}`. With no usable
  steps it falls back to non-empty non-comment, non-bracket source lines (up
  to 8 or the limit) with `source: 'code'` and empty variables.
- `beatWindow(beat, lines, radius = 2)` returns rows
  `{line, text, active}` from `beat.line - radius` to `beat.line + radius`,
  clamped to the source.
