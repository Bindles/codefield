# Pipeline

This file shows how the skill turns source code and runtime observations into
visual models. Every module is pure ESM: no DOM, no network, no timers, no
source evaluation, and no npm dependencies.

## Module map

| Module | Role | Main exports |
| --- | --- | --- |
| `lib/trace-sources.js` | Instrument source for a runtime | `instrumentPythonStructured`, `instrumentRubyStructured`, `instrumentPracticeJavaScript`, `instrumentJavaScript`, `instrumentInterpreted` |
| `lib/trace-output.js` | Parse runtime output and infer conditions | `parseRuntimeOutput`, `applyInferredConditions` |
| `lib/trace-contract.js` | Canonical Trace 2.0 contract | `TRACE_VERSION`, `TRACE_EVENTS`, `DEFAULT_TRACE_LIMITS`, `validateTrace`, `assertTrace`, `sourceVersion`, `normalizeTraceLimits`, `truncationFlags` |
| `lib/trace-normalize.js` | Raw steps to canonical trace | `buildTrace`, `normalizeTypeName`, `inferType`, `normalizeVariables`, `normalizeError`, `inferEntryLine`, `inferEntryName`, `normalizeTraceLanguage` |
| `lib/trace-format.js` | Safe value descriptors | `createValueFormatter`, `formatValue`, `formatSnapshot`, `readOwnValue`, `TRACE_VALUE_LIMITS` |
| `lib/trace-diff.js` | Snapshot and value diffs | `diffSnapshots`, `diffValues`, `changesSummary` |
| `lib/trace-story.js` | Deterministic step stories | `storyForStep`, `changeClause`, `argumentsText`, `frameName` |
| `lib/step-events.js` | Bounded event stream | `createStepEvents`, `stepEventSummary`, `stepEventId`, `STEP_EVENT_LIMITS` |
| `lib/execution-scene-model.js` | Per-step scene model | `buildSceneModel`, `sceneVariables`, `sceneValue`, `iterationContext`, `sceneCaption`, `sceneSummary` |
| `lib/value-changes.js` | Plain-language change explanations | `explainValueChanges`, `VALUE_CHANGE_KINDS` |
| `lib/trace-atlas-model.js` | Whole-run Atlas layout | `buildAtlasModel`, `atlasBlocks`, `atlasPointPath`, `atlasValueHistory`, `atlasEventCounts`, `nextAtlasEventIndex` |
| `lib/xray-flow.js` | Static dataflow | `analyzeXrayFlow`, `xrayBindingNames` |
| `lib/trace-walkthrough-model.js` | Walkthrough beats | `planWalkthrough`, `beatWindow`, `WALKTHROUGH_BEAT_LIMIT` |

Support modules: `lib/run-journal.js` supplies `sourceRevision` for
`lib/step-events.js`. `lib/debug-print.js`, `lib/javascript-trace.js`, and
`lib/vendor/acorn.js` support the JavaScript tracer inside
`lib/trace-sources.js`.

## Data flow

```
source ──► instrument* ──► runtime output text
output text ──► parseRuntimeOutput ──► {steps, output}
raw steps ──► applyInferredConditions (ruby/python) ──► raw steps
source + raw steps ──► buildTrace ──► canonical trace
canonical trace ──► validateTrace ──► {ok, errors}
trace ──► createStepEvents ──► bounded events
trace + index ──► buildSceneModel ──► scene model
trace + steps + source ──► buildAtlasModel ──► atlas model
source + names ──► analyzeXrayFlow ──► {byName, edges}
steps ──► planWalkthrough ──► beats
```

The canonical trace is the single step model. Models read the trace; they do
not parse runtime output again.

## 1. Instrument

```js
import {
  instrumentPythonStructured,
  instrumentRubyStructured,
  instrumentPracticeJavaScript
} from '../lib/trace-sources.js';

const pythonCode = instrumentPythonStructured(source);      // run with python
const rubyCode = instrumentRubyStructured(source);          // run with ruby
const jsCode = instrumentPracticeJavaScript(source, true).code; // run in JS
```

Each function returns a complete runnable program. Run it with the matching
runtime and capture stdout. See `instrumentation.md` for the wire format and
the per-language design.

## 2. Parse runtime output

```js
import { parseRuntimeOutput } from '../lib/trace-output.js';

const parsed = parseRuntimeOutput(runtimeStdout, 'python');
// parsed.steps: raw steps, parsed.output: plain program output
```

`parseRuntimeOutput` reads `__CODEFIELD_STEP__{...}` records, structured
`[step N] {...}` JavaScript records, legacy `[step N] ...` / `[line N] ...`
records, and `__CF_SCALAR_*` lines. Malformed structured lines are kept in
`output`; they are never dropped silently.

## 3. Infer conditions for line-hook runtimes

Python and Ruby line hooks do not expose the evaluated condition. The next
executed line still shows which side of a simple branch ran.

```js
import { applyInferredConditions } from '../lib/trace-output.js';

applyInferredConditions(source, parsed.steps); // Ruby or Python only
```

The structured Python tracer already emits condition events itself. Run
`applyInferredConditions` on raw line steps from legacy logs or the Ruby line
hook. Do not call it twice on steps that already contain condition events;
condition steps are skipped.

Rules: a guard line is `if`, `elsif`, `elif`, `unless`, `while`, or `until`;
inline bodies (`then ...`, `: ...` on the same line) are skipped; trailing `#`
comments outside quotes are ignored; the condition is true when the next
executed line is indented deeper and no `else` / `elsif` / `elif` / `except` /
`finally` header at the guard's indent lies between the two lines.

## 4. Build and validate the trace

```js
import { buildTrace } from '../lib/trace-normalize.js';
import { validateTrace, DEFAULT_TRACE_LIMITS } from '../lib/trace-contract.js';

const trace = buildTrace({
  language: 'python',
  source,
  rawSteps: parsed.steps,
  output: parsed.output,
  error: '',
  limits: { steps: 120 }
});
const check = validateTrace(trace);
```

`buildTrace` writes the envelope, adds the `start` step, normalizes values,
masks before-line snapshots, attaches change diffs, computes deterministic
stories, and appends `end` (complete) or `exception` (error). Read
`trace-contract.md` for the full envelope.

## 5. Build visual models

```js
import { createStepEvents } from '../lib/step-events.js';
import { buildSceneModel, sceneSummary } from '../lib/execution-scene-model.js';
import { buildAtlasModel, atlasValueHistory, atlasEventCounts } from '../lib/trace-atlas-model.js';
import { analyzeXrayFlow, xrayBindingNames } from '../lib/xray-flow.js';
import { explainValueChanges } from '../lib/value-changes.js';
import { planWalkthrough } from '../lib/trace-walkthrough-model.js';

const stepEvents = createStepEvents({ source, language: 'python', trace });
const scene = buildSceneModel({ source, steps: trace.steps, index: 3, trace });
const atlas = buildAtlasModel({ trace, steps: trace.steps, source });
const xray = analyzeXrayFlow(source, [{ name: 'pairs' }, { name: 'total' }, { name: 'price' }]);
const changes = explainValueChanges({ source, step: trace.steps[3], previous: trace.steps[2] });
const walkthrough = planWalkthrough(source, trace.steps);
```

- Scene: one step with variables, iteration context, condition, trail,
  `valueExplanation`, caption, and accessible summary.
- Atlas: every step as a point (`x` = execution order, `y` = source line),
  nested source blocks, line visit counts, numeric histories, event groups.
- X-Ray: static writes, reads, sources, dependents, and causal edges.
- Step events: bounded, deterministic events with call nesting and ids.

## Combined example

```js
import { parseRuntimeOutput } from '../lib/trace-output.js';
import { buildTrace } from '../lib/trace-normalize.js';
import { validateTrace } from '../lib/trace-contract.js';
import { buildSceneModel } from '../lib/execution-scene-model.js';
import { buildAtlasModel, atlasEventCounts } from '../lib/trace-atlas-model.js';

const source = 'total = 0\nfor price in [12, 5]:\n    total += price\nprint(total)';
const log = [
  '__CODEFIELD_STEP__{"line":1,"event":"line","variables":[{"name":"total","value":"0"}]}',
  '__CODEFIELD_STEP__{"line":2,"event":"line","variables":[{"name":"price","value":"12"},{"name":"total","value":"0"}]}',
  '__CODEFIELD_STEP__{"line":3,"event":"line","variables":[{"name":"price","value":"12"},{"name":"total","value":"12"}]}',
  '__CODEFIELD_STEP__{"line":2,"event":"line","variables":[{"name":"price","value":"5"},{"name":"total","value":"12"}]}',
  '__CODEFIELD_STEP__{"line":3,"event":"line","variables":[{"name":"price","value":"5"},{"name":"total","value":"17"}]}',
  '__CODEFIELD_STEP__{"line":4,"event":"line","variables":[{"name":"price","value":"5"},{"name":"total","value":"17"}]}',
  '17'
].join('\n');
const parsed = parseRuntimeOutput(log, 'python');
const trace = buildTrace({ language: 'python', source, rawSteps: parsed.steps, output: parsed.output, limits: { steps: 120 } });
if (!validateTrace(trace).ok) throw new Error('invalid trace');
const changedAt = trace.steps.findIndex(step => step.event === 'assignment' && step.changes.length > 0);
const scene = buildSceneModel({ source, steps: trace.steps, index: changedAt, trace });
const atlas = buildAtlasModel({ trace, steps: trace.steps, source });
console.log(scene.event, scene.variables.map(v => v.name + '=' + v.display).join(' '), scene.valueExplanation?.text);
console.log(atlas.stats.steps, atlas.stats.lines, atlas.stats.changes, atlasEventCounts(atlas.points));
```

## Limits and truncation

- `DEFAULT_TRACE_LIMITS`: `steps: 240`, `frames: 16`, `variablesPerFrame: 50`,
  `collectionEntries: 12`, `collectionDepth: 2`, `outputBytes: 4096`.
  `normalizeTraceLimits` accepts positive integers only.
- Tracers record at most 120 observations; `recordExecution`-style callers
  usually pass `limits: { steps: 120 }`.
- Values: strings longer than 120 characters are cut with `…`; collections
  show at most 12 entries at depth 2. Truncation sets `truncated: true` on the
  descriptor and on the matching trace flag.
- Step events: 500 events, 120 steps, 32 variables or changes per step, 400
  characters per text field (`STEP_EVENT_LIMITS`); every cut is flagged in
  `truncated`.
- X-Ray scans the first 500 lines (`MAX_SCAN_LINES`).
- Atlas history keeps at most 4 numeric series.
- Scene variables: at most 8 per step; array cells: at most 14; trail: last
  24 steps.

## Error handling

- A failed run: pass `error` to `buildTrace`. An `exception` step is added
  (with the last snapshot), `status` becomes `error`, and no `end` step is
  kept.
- Invalid trace shape: `validateTrace(trace)` returns `{ok: false, errors}`;
  `assertTrace(trace)` throws with the error list.
- Runtime parse trouble: malformed structured output stays in `output` for
  display; it never becomes a fake step.
- Models never throw on empty input: the scene returns an `empty` model, the
  atlas returns zero points, X-Ray returns empty maps, walkthrough falls back
  to source lines (`source: 'code'`).
