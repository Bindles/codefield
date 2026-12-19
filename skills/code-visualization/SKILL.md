---
name: code-visualization
description: Visualize code execution and data flow. Use when asked to visualize code, show execution step by step, build a Run Atlas or Trace Atlas, add an X-Ray dataflow view, explain why a value changed, or inspect loops, branches, tuple destructuring, call/return, and variable flow in Python, Ruby, or JavaScript. Ships a pure ES-module engine for tracing, canonical Trace 2.0 steps, execution scenes, Atlas layout, X-Ray flow, and plain-language value-change explanations.
---

# Code visualization

## Purpose

Turn source code and runtime observations into visual models. The skill
bundles Codefield's pure visualization core: instrumenters for Python, Ruby,
and JavaScript; a canonical trace format; a step-by-step execution scene; a
Run/Trace Atlas layout; static X-Ray dataflow; and value-change explanations.

All modules are plain ESM files with zero dependencies. Copy `lib/` into your
project or import it from this skill folder. Node 20+ is required. The local
`package.json` sets `"type": "module"` so Node treats the `.js` files as ESM
when the folder is installed on its own.

## When to use

- "Show me what this code does step by step."
- "Visualize this loop, branch, or tuple destructuring."
- "Why did this variable change?"
- "Add a trace, atlas, or dataflow view to my app."
- "Build a walkthrough or scene from a recorded run."

When not to use:

- Chart or diagram output inside a chat answer: use the host's inline
  visualization tool instead.
- Building a full language runtime or parser. This skill observes; it never
  evaluates source during analysis.
- Languages outside Python, Ruby, and JavaScript. You can still feed raw steps
  for another language into `buildTrace`, but there is no instrumenter here.

## Quick start

```js
import { instrumentPythonStructured } from './lib/trace-sources.js';
import { parseRuntimeOutput } from './lib/trace-output.js';
import { buildTrace } from './lib/trace-normalize.js';
import { validateTrace } from './lib/trace-contract.js';
import { createStepEvents } from './lib/step-events.js';
import { buildSceneModel } from './lib/execution-scene-model.js';
import { buildAtlasModel } from './lib/trace-atlas-model.js';
import { analyzeXrayFlow } from './lib/xray-flow.js';
import { planWalkthrough } from './lib/trace-walkthrough-model.js';

// 1. Run the instrumented program with Python and capture stdout, then:
const program = instrumentPythonStructured(source);
const { steps, output } = parseRuntimeOutput(stdout, 'python');
// Legacy Python/Ruby line-hook logs only (the structured Python tracer
// already emits condition events): steps = applyInferredConditions(source, steps);
const trace = buildTrace({ language: 'python', source, rawSteps: steps, output, limits: { steps: 120 } });
if (!validateTrace(trace).ok) throw new Error('invalid trace');

// 2. Build models from the canonical trace:
const scene = buildSceneModel({ source, steps: trace.steps, index: 0, trace });
const atlas = buildAtlasModel({ trace, steps: trace.steps, source });
const events = createStepEvents({ source, language: 'python', trace });
const xray = analyzeXrayFlow(source, [{ name: 'total' }]);
const walkthrough = planWalkthrough(source, trace.steps);
```

A complete source-to-models walkthrough is in `references/pipeline.md`.

## Pipeline

1. **Instrument** (`lib/trace-sources.js`):
   `instrumentPythonStructured(source)`, `instrumentRubyStructured(source)`,
   or `instrumentPracticeJavaScript(source, true).code`. Run the returned
   program with the matching runtime and capture stdout.
2. **Parse** (`lib/trace-output.js`): `parseRuntimeOutput(stdout, language)`
   returns `{steps, output}`. It reads `__CODEFIELD_STEP__{...}` lines plus
   structured, legacy probe, and plain output.
3. **Infer conditions** (`lib/trace-output.js`):
   `applyInferredConditions(source, steps)` for legacy Python/Ruby line-hook
   logs. The structured Python tracer already emits condition events, so do
   not apply it twice.
4. **Normalize** (`lib/trace-normalize.js`): `buildTrace({language, source,
   rawSteps, output, error, limits})` builds the canonical Trace 2.0 envelope.
   Check it with `validateTrace(trace)` from `lib/trace-contract.js`.
5. **Build models** from the trace:
   - `buildSceneModel({source, steps: trace.steps, index, trace})` → one-step
     scene: variables, iteration context, condition, explanation, caption,
     accessible summary (`sceneSummary`).
   - `buildAtlasModel({trace, steps: trace.steps, source})` → whole-run
     points, blocks, stats, numeric histories, event groups. Pass `steps`
     explicitly.
   - `createStepEvents({source, language, trace})` → bounded events with call
     nesting and stable ids.
   - `analyzeXrayFlow(source, trackedNames)` → static reads, writes, and
     edges.
   - `explainValueChanges({source, step, previous})` → plain-language change
     from `lib/value-changes.js`.
   - `planWalkthrough(source, trace.steps)` → readable beats.
6. **Render** from the model, never from runtime logs. See
   `scripts/build-example.mjs` and `examples/run-atlas.svg` for a deterministic
   SVG Run Atlas.

Stage snippets for the remaining helpers:

```js
import { applyInferredConditions } from './lib/trace-output.js';
import { explainValueChanges } from './lib/value-changes.js';

// Legacy Python/Ruby line-hook steps (not the structured Python tracer):
const inferred = applyInferredConditions(source, steps);
const explanation = explainValueChanges({ source, step: trace.steps[1], previous: trace.steps[0] });
```

Minimal trace build from hand-supplied raw steps:

```js
import { buildTrace } from './lib/trace-normalize.js';
import { validateTrace } from './lib/trace-contract.js';

const trace = buildTrace({
  language: 'python',
  source: 'total = 0\nfor price in [12, 5]:\n    total += price',
  rawSteps: [
    { line: 1, event: 'line', variables: [{ name: 'total', value: '0' }] },
    { line: 2, event: 'line', variables: [{ name: 'price', value: '12' }, { name: 'total', value: '0' }] },
    { line: 3, event: 'line', variables: [{ name: 'price', value: '12' }, { name: 'total', value: '12' }] }
  ],
  limits: { steps: 120 }
});
if (!validateTrace(trace).ok) throw new Error('invalid trace');
```

## Modules

| Module | Use it for | Key exports |
| --- | --- | --- |
| `lib/trace-sources.js` | Instrument source for a runtime | `instrumentPythonStructured`, `instrumentRubyStructured`, `instrumentPracticeJavaScript`, `instrumentJavaScript`, `instrumentInterpreted` |
| `lib/trace-output.js` | Parse runtime output; infer conditions | `parseRuntimeOutput`, `applyInferredConditions` |
| `lib/trace-contract.js` | Trace 2.0 contract and validation | `TRACE_VERSION`, `TRACE_EVENTS`, `DEFAULT_TRACE_LIMITS`, `validateTrace`, `assertTrace`, `sourceVersion` |
| `lib/trace-normalize.js` | Raw steps to canonical trace | `buildTrace`, `normalizeTypeName`, `normalizeVariables`, `inferEntryLine`, `inferEntryName` |
| `lib/trace-format.js` | Safe bounded value descriptors | `createValueFormatter`, `formatValue`, `formatSnapshot`, `readOwnValue` |
| `lib/trace-diff.js` | Snapshot and nested diffs | `diffSnapshots`, `diffValues`, `changesSummary` |
| `lib/trace-story.js` | Deterministic step sentences | `storyForStep`, `changeClause`, `argumentsText`, `frameName` |
| `lib/run-journal.js` | Source revision hash | `sourceRevision`, `createRunJournal` |
| `lib/step-events.js` | Bounded deterministic events | `createStepEvents`, `stepEventSummary`, `STEP_EVENT_LIMITS` |
| `lib/execution-scene-model.js` | Per-step execution scene | `buildSceneModel`, `sceneValue`, `iterationContext`, `sceneCaption`, `sceneSummary` |
| `lib/value-changes.js` | Plain-language value changes | `explainValueChanges`, `VALUE_CHANGE_KINDS` |
| `lib/trace-atlas-model.js` | Run/Trace Atlas layout | `buildAtlasModel`, `atlasBlocks`, `atlasPointPath`, `atlasValueHistory`, `atlasEventCounts`, `nextAtlasEventIndex` |
| `lib/xray-flow.js` | Static read/write flow | `analyzeXrayFlow`, `xrayBindingNames` |
| `lib/trace-walkthrough-model.js` | Walkthrough beats | `planWalkthrough`, `beatWindow`, `WALKTHROUGH_BEAT_LIMIT` |

Support files: `lib/debug-print.js`, `lib/javascript-trace.js`, and
`lib/vendor/acorn.js` are used by the JavaScript tracer inside
`lib/trace-sources.js`.

## Invariants

- **Observed values only.** Never invent a variable, frame, return value, or
  condition result. A before-line snapshot (`semantics: 'before'`) is not a
  change.
- **One canonical trace.** Every model reads the canonical trace; renderers
  never parse runtime output again.
- **No evaluation.** X-Ray, value changes, scene, and atlas never execute
  source. Only the instrumented program runs in its own runtime.
- **Pure modules.** No DOM, network, timers, or npm packages. Keep renderers
  outside `lib/`.
- **Bound everything.** Respect the built-in limits (trace steps, values,
  text length, 120 tracer observations, 500 X-Ray lines) and surface
  truncation flags.

## Self-check

```bash
node scripts/self-check.mjs
node scripts/build-example.mjs --check
```

`scripts/self-check.mjs` imports every module, checks exports, parses output,
tests condition inference (including `unless`/`until` and the scene fallback),
validates both fixtures (`fixtures/python-tuple-loop.json`,
`fixtures/ruby-method.json`) end to end, runs the JavaScript tracer in a VM,
and (when Python or Ruby is available, including Ruby in WSL) runs the Python
and Ruby tracers live. It prints one JSON summary line and exits 0 only when
every check passes.

## References

Read only what the task needs:

- `references/pipeline.md` — end-to-end flow, stage snippets, combined
  example, limits, error handling.
- `references/trace-contract.md` — Trace 2.0 envelope, events, descriptors,
  changes, normalization rules, stories, validation.
- `references/instrumentation.md` — wire format, Python/Ruby/JavaScript tracer
  design, condition inference, parser formats, limits.
- `references/xray.md` — masking, loop/tuple binding rules, reads/writes,
  edge kinds, limitations.
- `references/value-changes.md` — kinds, inference order, alias detection,
  branch/loop/recursion text, output shape.
- `references/atlas.md` — layout constants, points, blocks, stats, numeric
  histories, event groups, rendering recipe.
- `references/scene.md` — step events, scene model, scene values, loop and
  condition detection, captions, walkthrough.

Extracted from Codefield (MIT).
