# Code-visualization agent skill — extraction spec

Date: 2026-12-18
Status: implemented. The canonical copy lives in this repo at
`skills/code-visualization/` (same pattern as `skills/parallel-delivery/`).
The installed copy lives in the local agent skills folder at
`C:/Users/B1NDL/.agents/skills/code-visualization/`.

## 1. Goal

Extract the pure code-visualization core of Codefield into a self-contained
agent skill named `code-visualization`. An agent that loads the skill can:

1. Instrument Python, Ruby, or JavaScript source and collect runtime
   observations.
2. Parse runtime output into raw steps, infer condition outcomes for line-hook
   runtimes, and normalize the result into the canonical Trace 2.0 envelope.
3. Build visual models: execution scene (step view, variable cells, loop
   iteration context, captions), Run Atlas / Trace Atlas layout (points,
   blocks, numeric histories, event navigation), X-Ray static dataflow,
   plain-language value-change explanations, and walkthrough beats.
4. Render an Atlas SVG example, and follow reference notes to build a UI.

Non-goals for this pass:

- No Codefield UI, editor, worker runtime, server, or CSS is extracted.
- No new language adapter beyond the existing Python, Ruby, and JavaScript
  sources. C, Go, Rust and the other runtimes stay out.
- No publication to GitHub or the web site. No Freebuff account-skill
  registration. No commit or push.
- No unrelated change to Codefield app behavior, tests, or generated routes.
  The exceptions are the shared fixes in `app/trace.js`,
  `app/practice-trace.js`, `app/execution-scene-model.js`,
  `app/trace-walkthrough-model.js`, and the matching tests in
  `tests/record-trace.test.js` and `tests/trace-walkthrough.test.js`
  (section 2).

## 2. Source inventory and extraction mode

All copied modules are ES modules with zero npm dependencies, no DOM, no
network, no timers, and no source evaluation.

| Skill module | Origin in Codefield | Mode | Notes |
| --- | --- | --- | --- |
| `lib/trace-contract.js` | `src/trace-contract.js` | verbatim | Trace 2.0 contract and validator |
| `lib/trace-format.js` | `src/trace-format.js` | verbatim | Safe value formatter |
| `lib/trace-diff.js` | `src/trace-diff.js` | verbatim | Snapshot and value diffs |
| `lib/trace-story.js` | `src/trace-story.js` | verbatim | One-line step stories |
| `lib/trace-normalize.js` | `src/trace-normalize.js` | verbatim | Raw steps to canonical trace |
| `lib/debug-print.js` | `src/debug-print.js` | verbatim | `p expr` shorthand rewrite for JS probes |
| `lib/javascript-trace.js` | `src/javascript-trace.js` | verbatim | Acorn-based JS probe insertions |
| `lib/vendor/acorn.js` | `src/vendor/acorn.js` | verbatim | Parser used by the JS tracer |
| `lib/trace-sources.js` | `app/trace.js` | edit imports + shared fixes | All five `instrument*` exports; else-branch fix; exception unwind guard |
| `lib/trace-output.js` | `app/record-trace.js` + `app/practice-trace.js` | extracted functions + shared fixes | Output parser + condition inference; `alternativeBetween`; `unless`/`until` inversion |
| `lib/run-journal.js` | `app/run-journal.js` | verbatim | Supplies `sourceRevision` |
| `lib/step-events.js` | `app/step-events.js` | verbatim | Bounded deterministic step events |
| `lib/execution-scene-model.js` | `app/execution-scene-model.js` | verbatim + shared fix | Execution scene model; fallback uses shared line-hook inference |
| `lib/value-changes.js` | `app/value-changes.js` | verbatim | Value-change explanations |
| `lib/trace-atlas-model.js` | `app/trace-atlas-model.js` | verbatim | Run/Trace Atlas layout model |
| `lib/xray-flow.js` | `app/xray-flow.js` | verbatim | Static read/write flow analysis |
| `lib/trace-walkthrough-model.js` | `app/trace-walkthrough-model.js` | verbatim + shared fix | Walkthrough beat selection; reads canonical `snapshot.vars` |

Verbatim rule: copy exact bytes (`cp`). Do not reformat, rename, or "fix"
anything. CRLF line endings are allowed to stay.

`lib/trace-sources.js`: copy `app/trace.js`, then change only these three
import specifiers:

- `../src/debug-print.js` → `./debug-print.js`
- `../src/vendor/acorn.js` → `./vendor/acorn.js`
- `../src/javascript-trace.js` → `./javascript-trace.js`

Keep all five exports: `instrumentPracticeJavaScript`, `instrumentJavaScript`,
`instrumentInterpreted`, `instrumentPythonStructured`,
`instrumentRubyStructured`.

Shared fix (else-branch condition inference): CPython skips the `else:` line
event and emits the first else-body line instead. The old inference compared
indents only, so a false `if` whose else body ran was reported as `true`. Both
copies now check whether a line at the guard's indent (skipping blank lines)
starts with `else`, `elif`, or `elsif` between the guard and the next line.
In Codefield this lives in `app/trace.js` (`__cf_branch_between`),
`app/practice-trace.js` (`alternativeBetween`), and the test
`inferred conditions stay false when a skipped else header hides the branch`
in `tests/record-trace.test.js`; in the skill it lives in
`lib/trace-sources.js` and `lib/trace-output.js`. The other imported bytes are
unchanged.

Post-audit shared fixes (mirrored in Codefield and the skill copies):
`unless`/`until` now invert the inferred branch result, so `condition.result`
is the condition's truth value (`lib/trace-output.js`,
`app/practice-trace.js`); the scene's private fallback calls
`applyInferredConditions` instead of its own line-range scan
(`lib/execution-scene-model.js` imports `./trace-output.js`,
`app/execution-scene-model.js` imports `./practice-trace.js`); the walkthrough
reads canonical `step.snapshot.vars` with `display` strings
(`lib/trace-walkthrough-model.js`, `app/trace-walkthrough-model.js`); and the
Python tracer tracks frames that raised (`__cf_raising`) and skips the
synthetic `return` with `None` that CPython emits while unwinding
(`lib/trace-sources.js`, `app/trace.js`). The legacy `instrumentJavaScript`
`[step N] name = value` format is documented as retired (not read by
`parseRuntimeOutput`).

`lib/trace-output.js`: no imports. Export:

- `parseRuntimeOutput(text, language = 'javascript')` → `{steps, output}`.
  Extracted from `app/record-trace.js`. It understands `__CF_SCALAR_*` lines,
  `__CODEFIELD_STEP__<json>` lines, structured `[step N] {json}` lines, legacy
  `[step N] event: vars` lines, legacy `[line N] ...` lines, and plain output.
  Malformed structured lines stay in `output`.
- `applyInferredConditions(source, steps)` → steps. Extracted from
  `app/practice-trace.js` with the private helpers `withoutLineComment` and
  `inferredCondition`.

Explicitly excluded: app renderers (`trace-atlas.js`, `execution-scene.js`,
`insights-panel.js`, and the rest), `recordExecution` (needs workers),
`scalar-trace.js`, C/Go/Rust probes, `inference.js`, CSS, and generated
`route-*` files. The UI layer is documented, not copied.

## 3. Package layout

```
skills/code-visualization/
├── SKILL.md
├── package.json
├── lib/
│   ├── trace-contract.js
│   ├── trace-format.js
│   ├── trace-diff.js
│   ├── trace-story.js
│   ├── trace-normalize.js
│   ├── trace-output.js
│   ├── trace-sources.js
│   ├── debug-print.js
│   ├── javascript-trace.js
│   ├── vendor/acorn.js
│   ├── run-journal.js
│   ├── step-events.js
│   ├── execution-scene-model.js
│   ├── value-changes.js
│   ├── trace-atlas-model.js
│   ├── xray-flow.js
│   └── trace-walkthrough-model.js
├── fixtures/
│   ├── python-tuple-loop.json
│   └── ruby-method.json
├── scripts/
│   ├── self-check.mjs
│   └── build-example.mjs
├── examples/
│   └── run-atlas.svg
└── references/
    ├── pipeline.md
    ├── trace-contract.md
    ├── instrumentation.md
    ├── xray.md
    ├── value-changes.md
    ├── atlas.md
    └── scene.md
```

Installed copy: `C:/Users/B1NDL/.agents/skills/code-visualization/` is a
byte-identical copy of the folder after the final check. The integrator does
the copy; no card writes outside the repo.

`package.json` (written by the integrator before wave 1):

```json
{
  "name": "code-visualization",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "description": "Codefield code-visualization core: trace normalization, execution scene, Run/Trace Atlas, X-Ray flow and value-change explanations."
}
```

Reason: Node needs `"type": "module"` for `.js` files when the folder is
installed under `~/.agents/skills/`, where no parent `package.json` exists.

## 4. Module contracts

| Module | Exports | Depends on |
| --- | --- | --- |
| `trace-contract.js` | `TRACE_VERSION`, `TRACE_EVENTS`, `TRACE_CHANGE_KINDS`, `TRACE_STATUSES`, `DEFAULT_TRACE_LIMITS`, `normalizeTraceLimits`, `sourceVersion`, `validateTrace`, `assertTrace`, `truncationFlags` | none |
| `trace-format.js` | `readOwnValue`, `createValueFormatter`, `formatValue`, `formatSnapshot`, `TRACE_VALUE_LIMITS` | none |
| `trace-diff.js` | `diffValues`, `diffSnapshots`, `changesSummary` | `trace-format.js` |
| `trace-story.js` | `storyForStep`, `changeClause`, `argumentsText`, `frameName` | none |
| `trace-normalize.js` | `normalizeTraceLanguage`, `normalizeTypeName`, `inferType`, `inferEntryLine`, `inferEntryName`, `normalizeVariables`, `normalizeError`, `buildTrace` | `trace-format.js`, `trace-diff.js`, `trace-story.js`, `trace-contract.js` |
| `trace-output.js` | `parseRuntimeOutput`, `applyInferredConditions` | none |
| `trace-sources.js` | `instrumentPracticeJavaScript`, `instrumentJavaScript`, `instrumentInterpreted`, `instrumentPythonStructured`, `instrumentRubyStructured` | `debug-print.js`, `javascript-trace.js`, `vendor/acorn.js` |
| `debug-print.js` | `debugSource`, `probePreview`, `goScratchOutput` | none |
| `javascript-trace.js` | `traceJavaScript` | none (`parse` is passed in) |
| `vendor/acorn.js` | `parse`, `Parser`, `tokenizer`, `version`, and the other Acorn exports | none |
| `run-journal.js` | `sourceRevision`, `createRunJournal` | none |
| `step-events.js` | `STEP_EVENT_VERSION`, `STEP_EVENT_LIMITS`, `STEP_EVENT_KINDS`, `stepEventId`, `createStepEvents`, `stepEventSummary` | `run-journal.js` |
| `execution-scene-model.js` | `SCENE_EVENT_LABELS`, `SCENE_EVENT_TONES`, `eventLabel`, `eventTone`, `arrayCells`, `sceneValue`, `loopDescriptor`, `iterationExpression`, `iterationContext`, `sceneVariables`, `codeWindow`, `buildSceneModel`, `iterationOutcome`, `sceneCaption`, `sceneSummary` | `step-events.js`, `trace-output.js`, `value-changes.js` |
| `value-changes.js` | `VALUE_CHANGE_KINDS`, `explainValueChanges` | none |
| `trace-atlas-model.js` | `ATLAS_LAYOUT`, `ATLAS_TONES`, `eventTone`, `atlasLines`, `atlasBlocks`, `buildAtlasModel`, `atlasPointPath`, `atlasStepSummary`, `atlasStepLabel`, `atlasValueHistory`, `ATLAS_EVENT_GROUPS`, `atlasEventCounts`, `nextAtlasEventIndex` | none |
| `xray-flow.js` | `xrayBindingNames`, `analyzeXrayFlow` | none |
| `trace-walkthrough-model.js` | `WALKTHROUGH_BEAT_LIMIT`, `planWalkthrough`, `beatWindow` | none |

### Pipeline data flow

```
source ──► trace-sources.js instrument* ──► runtime output text
                                             │
output text ──► trace-output.js parseRuntimeOutput ──► {steps, output}
raw steps ──► applyInferredConditions (ruby/python) ──► raw steps
source + raw steps ──► trace-normalize.js buildTrace ──► canonical trace
canonical trace ──► trace-contract.js validateTrace ──► {ok, errors}
source + trace ──► step-events.js createStepEvents ──► bounded step events
trace + index ──► execution-scene-model.js buildSceneModel ──► scene model
trace + index ──► value-changes.js explainValueChanges ──► value explanation
trace + steps + source ──► trace-atlas-model.js buildAtlasModel ──► atlas model
source + tracked names ──► xray-flow.js analyzeXrayFlow ──► byName, edges
steps ──► trace-walkthrough-model.js planWalkthrough ──► walkthrough beats
```

Invariants that every module and document must keep:

- Pure ESM. Zero npm dependencies. No DOM, network, timers, or source
  evaluation.
- Observed values only. Never invent a variable, frame, return value, or
  condition result that the runtime or the supplied raw steps did not observe.
- The canonical trace is the only step model. Renderers and models read it; they
  never parse runtime output themselves.
- A before-line snapshot (`semantics: 'before'`) is not a change.

## 5. Fixtures contract

`fixtures/*.json` shape:

```json
{
  "name": "python-tuple-loop",
  "language": "python",
  "source": "pairs = [(12, 1), (5, 2)]\n...",
  "bindings": "price, qty",
  "tracked": ["pairs", "total", "big", "price", "qty"],
  "rawSteps": [
    {
      "line": 1,
      "event": "line",
      "variables": [{"name": "pairs", "value": "[[12, 1], [5, 2]]"}]
    }
  ],
  "expect": {
    "trace": {"status": "complete", "steps": 0, "events": {}},
    "atlas": {
      "points": 0,
      "visitedLines": 0,
      "lines": 0,
      "blockKinds": [],
      "loopPasses": 0,
      "changes": 0
    },
    "xray": {
      "edges": [{"from": "", "to": "", "line": 0, "kind": ""}],
      "bindingNames": []
    },
    "scene": {
      "index": 0,
      "event": "",
      "activeLine": 0,
      "iterationItem": "",
      "conditionTruth": null,
      "valueChangeKind": ""
    },
    "stepEvents": {"total": 0, "traceIdPrefix": "trace-"},
    "walkthrough": {"source": "trace", "beats": 0, "variableBeats": 0}
  }
}
```

`bindings` is the loop-header binding text passed to `xrayBindingNames`.
`tracked` lists the variable names passed to `analyzeXrayFlow`.
`expect.scene.index` is the canonical trace step index the scene is checked
at. `expect.trace.events` counts synthetic `start` and `end` steps too.

Two fixtures are required:

1. `fixtures/python-tuple-loop.json` — Python function with tuple
   destructuring in a loop, an if/else branch, a `return` event, and print
   output. Raw steps use the `__CODEFIELD_STEP__` shape (`line`, `event` in
   `line`/`condition`/`return`, `variables` as an array of `{name, value}`,
   optional `result`) and come from a live run of
   `instrumentPythonStructured` on a local Python 3.14. Include at least two
   loop passes with mixed branch outcomes so the atlas shows repeated line
   visits and value changes. The scene expectation covers the selected step
   pin: `expect.scene.index` = the false condition step.
2. `fixtures/ruby-method.json` — Ruby method with a block loop, an if guard,
   and a method call. Raw steps use the Ruby tracer shape (`line`, `iteration`,
   `return`, variables as `{name, value}`) and come from a live run of
   `instrumentRubyStructured` under Ruby 4.0.6 in WSL. They include `line`,
   `iteration` (with result), `return` (with result), value changes, and
   branch outcomes inside the loop. Raw steps stay as parsed line-hook
   observations (no condition events); the self-check applies
   `applyInferredConditions` before `buildTrace`, as the pipeline does. The
   scene expectation covers the first `iteration` step.

Rules: the fixture `expect` values are the real outputs of the modules, not
guesses. `expect.walkthrough.variableBeats` counts beats with at least one
variable. For the Ruby fixture, `rawSteps` are stored before condition
inference; `expect.trace` reflects the steps after `applyInferredConditions`.
The self-check must pass against them. Raw step variable values are
formatted strings (`"[1, 2]"`, `"3"`, `"true"`). The source has real newlines
(JSON `\n`), not literal backslash-n.

## 6. Self-check contract

Command: `node scripts/self-check.mjs`, run from the skill root or any folder
(it must resolve paths relative to `import.meta.url`). No network, no writes,
no external packages.

Checks:

1. **Exports**: import every module in the contract table and verify every
   named export exists with the right type (function or object/value).
2. **Parser**: parse two `__CODEFIELD_STEP__` lines plus a plain output line;
   expect two steps, one plain output line, and the variable descriptor shape.
3. **Condition inference**: `applyInferredConditions` marks a Python
   `if price > 10:  # note` header true when the next line is the indented
   body, and false when the next line is an else branch (including when the
   `else:` header is skipped); same for a Ruby `if total > 0 # note` / `end`
   pair. Trailing comments must not break it. `unless` and `until` invert the
   result (body ran → `false`, body skipped → `true`). A separate scene check
   builds traces for a skipped Python `if` and a skipped Python `if` whose
   `elif` body runs, and expects `scene.condition.truth === false` for both.
4. **Fixtures**: for each fixture: for Ruby, `applyInferredConditions` runs
   first (as the pipeline does); `buildTrace` yields a trace where
   `validateTrace(trace).ok` is true; event counts and `steps` match
   `expect.trace`; `buildAtlasModel` matches `points`, `visitedLines`,
   `lines`, `blockKinds`, `loopPasses`, `changes`; `analyzeXrayFlow` matches
   edges and `xrayBindingNames` matches the expected binding names;
   `buildSceneModel` at the expected index matches `event`, `activeLine`,
   `iterationItem`, `conditionTruth` and `valueChangeKind`; `createStepEvents`
   matches `total` and the `trace-` prefix; `planWalkthrough` matches
   `source`, `beats`, and `variableBeats` (beats with at least one variable).
5. **Instrumentation**:
   - `instrumentPythonStructured('print("hello")')` and
     `instrumentRubyStructured('puts 1')` return strings that include
     `__CODEFIELD_STEP__` and encode/compile the source.
   - `instrumentPracticeJavaScript` on a small function returns code with the
     probe; run that code in `node:vm` with a captured `console.log`, parse
     the logs with `parseRuntimeOutput`, and expect at least one `condition`
     and one `return` step.
   - Optional runtime check: when a local `python` or `python3` executable
     exists, run `instrumentPythonStructured` on the Python fixture source
     (tuple loop + if/else + print), parse the stdout with
     `parseRuntimeOutput`, and expect more than five post-line steps,
     condition results `[true, false]`, and the sample output `12 1`. Then
     run a program whose function raises, expect a non-zero exit and no
     `return` step (no invented unwind return), and run a program that
     returns `None` normally, expecting one `return` step with result
     `None`. Use a short timeout.
     Report `"python": "pass" | "skip" | "fail"`; a missing executable is
     `skip`, never a failure.
   - Optional Ruby check: when a local `ruby` or a WSL Ruby exists (the shell
     adds mise, asdf, and rbenv shim folders plus `~/.local/bin` to PATH), run
     `instrumentRubyStructured` on the Ruby fixture source, parse stdout with
     `parseRuntimeOutput`, and expect output `18`, normalized parsed steps
     equal to `fixture.rawSteps` (variable order ignored), iteration results
     `["nil", "18"]`, one `return` result `"18"`, and after
     `applyInferredConditions` condition results `[false, true]`. Report
     `"ruby": "pass" | "skip" | "fail"`; missing Ruby is `skip`, never a
     failure. Do not require Ruby on machines without it.

Output: exactly one JSON object printed to stdout:
`{"ok":true,"checks":N,"failed":[],"fixtures":[...],"runtime":{"javascript":"pass","python":"pass|skip","ruby":"pass|skip"}}`.
Exit 0 only when `ok` is true. On failure, print the failed check names to
stderr and exit 1. Must finish in under 10 seconds.

## 7. Example renderer contract

- `scripts/build-example.mjs` imports `buildTrace` and the atlas model
  functions from `../lib/...`. It embeds its own sample (Python tuple loop
  source + raw steps) so it does not depend on `fixtures/`.
- It writes `examples/run-atlas.svg` (UTF-8, LF) and is deterministic.
- The SVG shows: a source column with line numbers and text, loop/branch block
  bands, the execution path (`atlasPointPath`), one circle per point coloured
  by `eventTone`, step labels, a legend, and a title. Include `<title>` and
  `<desc>`. Escape XML text.
- No scripts, no external URLs, no remote fonts, no images. Only inline SVG
  and presentation attributes.
- `--check` recomputes the SVG in memory and compares it to the file. Exit 0
  when equal, 1 when different or missing.
- Acceptance: `node scripts/build-example.mjs && node scripts/build-example.mjs --check`
  exits 0; the file contains one `<circle` per model point, `<desc>`, no
  `<script`, and no external `href="http`.

## 8. SKILL.md contract

- Frontmatter with `name: code-visualization` and a `description` that names
  the triggers: visualize code, execution trace, step-by-step scene, Run Atlas
  / Trace Atlas, X-Ray dataflow, value-change explanations, loops, branches,
  tuple destructuring.
- Sections: purpose, when to use / when not to use, quick start, pipeline
  (with a short code snippet per stage), module table (all lib modules and
  their key exports), invariants, self-check command, references index (all
  seven files with relative paths), and credit line ("Extracted from
  Codefield (MIT)").
- Progressive disclosure: keep it at or below 260 lines; details live in
  `references/`. No "TODO" or placeholder text.
- Every path named in `SKILL.md` must exist in the final package.

## 9. References contract

Each reference starts with a `#` title and a one-paragraph scope. Write from
the extracted code, not from memory. If a claim cannot be checked in the code,
leave it out.

- `references/pipeline.md` — end-to-end pipeline, module table, a minimal
  runnable snippet per stage (parse → conditions → buildTrace → validate →
  scene/atlas/events/xray/walkthrough), limits and truncation, error handling,
  and one full combined example.
- `references/trace-contract.md` — Trace 2.0 envelope fields, events, value
  descriptor shape, change kinds, limits, truncation flags, validation rules,
  start/end/exception rules, `semantics: 'before'` rule, condition/return/
  iteration result rules, and how normalize/format/diff/story behave.
- `references/instrumentation.md` — the `__CODEFIELD_STEP__` wire format,
  Python tracer (post-line pending flush, next-line condition resolution,
  `__cf_condition_line` trailing-comment rule, returns, `finally` trace
  disable, 120-step and 50-local caps, `__cf_safe` formatting), Ruby tracer
  (frame stack for `:call`/`:return`/`:b_call`/`:b_return`, `parent_pending`
  flush, method return and block iteration results, `ensure` flush/disable,
  why frame identity is not keyed by `object_id`), JavaScript tracer (Acorn
  AST, probe names, `test`/`result`/`wrap`, capture limits), the parser's
  accepted formats, and known limits.
- `references/xray.md` — static flow analysis rules from `xray-flow.js`:
  tracked names only, source masking (strings, comments, JS template `${}`,
  Ruby `#{}`, Python f-strings with format-spec strip), loop binding
  extraction (`for..of`, `for..in`, block loops), tuple/destructured bindings
  (`xrayBindingNames`), function/arrow parameters as definitions, updates,
  assignments, read fallback, edge kinds (`assign`, `update`, `loop`), the
  500-line cap, and limitations (not a parser, no evaluation).
- `references/value-changes.md` — `explainValueChanges` contract: input
  normalization, `VALUE_CHANGE_KINDS`, kind inference order, snapshot diff
  rule, alias detection (shared markers, lockstep composites, source alias
  pairs), branch/loop/recursion sentence rules, and the returned fields.
- `references/atlas.md` — `buildAtlasModel` contract: `ATLAS_LAYOUT`, point
  fields and synthetic start/end handling, block inference from indentation,
  stats, `atlasValueHistory` numeric rules and sorting, `ATLAS_EVENT_GROUPS`,
  `atlasEventCounts`, `nextAtlasEventIndex`, `atlasStepSummary`,
  `atlasStepLabel`, `atlasPointPath`, how Run Atlas and Trace Atlas share the
  canonical steps, and a rendering recipe (points, path, bands, legend).
- `references/scene.md` — `createStepEvents` limits and identity rules; the
  `buildSceneModel` input/output shape including the empty model, variable
  merging, `sceneValue` kinds, loop and condition detection, recent
  conditions, `codeWindow`, trail, stats and `valueExplanation`; captions and
  summaries; walkthrough `planWalkthrough` and `beatWindow`.

## 10. Integration and install (integrator only)

The integrator owns: this spec, `skills/README.md`,
`skills/code-visualization/package.json`, wave snapshots, the final copy to
`C:/Users/B1NDL/.agents/skills/code-visualization/`, and the final checks.
No card edits those paths or anything outside its own `Owns` list.

Final checks:

1. `node scripts/self-check.mjs` in the repo copy → `ok: true`, exit 0.
2. Copy the folder to `~/.agents/skills/code-visualization/`; `diff -r` the
   two copies → no output.
3. `node ~/.agents/skills/code-visualization/scripts/self-check.mjs` → exit 0.
4. `skills/README.md` lists the new skill.
5. Delta since the pre-wave snapshot shows only expected files under
   `skills/code-visualization/`, `skills/README.md`, and this spec, plus the
   shared fix files `app/trace.js`, `app/practice-trace.js`,
   `app/execution-scene-model.js`, `app/trace-walkthrough-model.js`,
   `tests/record-trace.test.js`, and `tests/trace-walkthrough.test.js`. No
   other Codefield app, src, or test file changes from this work.
6. One `freebuff-auditor` pass after the files are complete, then fix
   confirmed gaps and re-run the narrow checks.

## 11. `/pd` card plan

Pre-wave snapshot:
`git status --porcelain=v1 -uall | sort > /tmp/cv-wave-before.txt` in the
Codefield root.

### Wave 1 — libs and references (6 cards, disjoint paths)

| Card | Owns | Deliverable | Acceptance |
| --- | --- | --- | --- |
| **Trace-core** | `skills/code-visualization/lib/trace-contract.js`, `trace-format.js`, `trace-diff.js`, `trace-story.js`, `trace-normalize.js` | Five verbatim copies from `src/` | `cmp` each against its origin; a Node import smoke builds and validates a trace |
| **Instruments** | `lib/trace-sources.js`, `lib/trace-output.js`, `lib/debug-print.js`, `lib/javascript-trace.js`, `lib/vendor/acorn.js` | Instrumentation modules per section 2 | Node smoke: Ruby/Python generators, parser, condition inference, JS probe + `cmp` for the three verbatim copies |
| **Models** | `lib/value-changes.js`, `lib/xray-flow.js`, `lib/trace-atlas-model.js`, `lib/trace-walkthrough-model.js` | Four verbatim copies from `app/` | `cmp` + Node smoke for each export group |
| **Scene** | `lib/run-journal.js`, `lib/step-events.js`, `lib/execution-scene-model.js` | Three verbatim copies from `app/` | `cmp` + Node smoke calling `createStepEvents` and `buildSceneModel` |
| **Refs-core** | `references/pipeline.md`, `references/trace-contract.md`, `references/instrumentation.md` | Accurate references per section 9 | Files exist; all `lib/...` paths named are in the contract table; each has the required headings and no TODO |
| **Refs-models** | `references/xray.md`, `references/value-changes.md`, `references/atlas.md`, `references/scene.md` | Accurate references per section 9 | Same path and content checks |

### Wave 2 — docs, fixtures, tests, example (3 cards)

| Card | Owns | Deliverable | Acceptance |
| --- | --- | --- | --- |
| **Skill-doc** | `skills/code-visualization/SKILL.md` | Skill entry file per section 8 | Frontmatter, module table covers all lib modules, references index lists all seven files, ≤ 260 lines, no TODO |
| **Fixtures-check** | `fixtures/python-tuple-loop.json`, `fixtures/ruby-method.json`, `scripts/self-check.mjs` | Fixtures and self-check per sections 5–6 | `node scripts/self-check.mjs` → `ok: true`, exit 0, reports checks and fixtures |
| **Example-render** | `scripts/build-example.mjs`, `examples/run-atlas.svg` | Deterministic Atlas SVG example per section 7 | `node scripts/build-example.mjs && node scripts/build-example.mjs --check` exit 0; SVG structure checks pass |

After wave 1 and again after wave 2: take the snapshot delta, verify every
owned file exists and matches its card report, resolve seams, and run the
combined checks before the next wave. After wave 2: update
`skills/README.md`, install the agent copy, run the final checks, then start
the single audit.

Execution note (2026-12-18): wave 1 cards Trace-core, Models, and Scene
completed. The Instruments files landed, but that agent then returned a
rate-limit error; the integrator verified its files, found and fixed the
else-branch bug with a live Python run, and added the test. Refs-core and
Refs-models were rate-limited before writing, so the integrator wrote all
seven references and completed the three wave-2 cards after subagents stopped.
No card touched another card's files.

A single audit pass then found further correctness gaps (condition truth for
`unless`/`until` and scene fallback, walkthrough variables from canonical
snapshots, synthetic Python unwind returns, doc drift, SVG legend shape, and
the missing fixture return); the integrator fixed them in both copies and
added tests.

After the user reported that Ruby is available in WSL, the integrator ran the
Ruby tracer and fixture under Ruby 4.0.6 through the WSL mise shim, replaced
the hand-recorded Ruby raw steps with live output, added branch coverage, and
added an optional Ruby runtime check (`runtime.ruby`) that skips when Ruby is
not found. A second single audit pass found no blockers; its polish notes led
to a shared fixture-prep helper and step comparison in the live Ruby check, a
wider WSL Ruby path, a stage snippet for inference and value changes in
`SKILL.md`, and a corrected self-check header comment.
