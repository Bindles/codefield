# Trace 2.0 contract

`lib/trace-contract.js` defines the one JSON-compatible step model that every
adapter and visual surface reads. `lib/trace-normalize.js` is the adapter
boundary: it turns raw observations into this envelope and never invents a
frame, call, nested path, or return value that the adapter did not observe.

## Envelope

```js
{
  version: 2,
  language: 'python',            // normalized alias, e.g. 'javascript'
  status: 'complete',            // 'complete' | 'error' | 'truncated' | 'unsupported'
  sourceVersion: 'fnv1a-1a2b3c4d', // opaque FNV-1a hash of source
  steps: [ /* canonical steps, see below */ ],
  output: '',                    // plain program output, bounded by outputBytes
  error: null,                   // {type, message, line?} | null
  limits: { steps: 240, frames: 16, variablesPerFrame: 50, collectionEntries: 12, collectionDepth: 2, outputBytes: 4096 },
  truncated: { steps: false, frames: false, variables: false, collections: false, output: false }
}
```

Constants exported: `TRACE_VERSION` (2), `TRACE_EVENTS`, `TRACE_CHANGE_KINDS`,
`TRACE_STATUSES`, `DEFAULT_TRACE_LIMITS`. Helpers: `normalizeTraceLimits`,
`sourceVersion`, `validateTrace`, `assertTrace`, `truncationFlags`.

`sourceVersion(source)` hashes UTF-16 code units with FNV-1a and returns
`fnv1a-` plus 8 lowercase hex digits. It is an identity hint, not a security
boundary.

## Canonical step

```js
{
  index: 0,                      // position in trace.steps
  id: 's0',                      // 's' + index
  event: 'line',                 // one of TRACE_EVENTS
  line: 3,                       // integer >= 1, or null for start/end
  frameId: 'f1',                 // current frame id or null
  stack: [{ id: 'f1', name: 'solution', line: 1, depth: 0, parentId: null }],
  snapshot: { frameId: 'f1', vars: [ { name, type, display, ref?, size?, truncated? } ] },
  changes: [],                   // change descriptors, see below
  result: null,                  // boolean (condition), descriptor (return / iteration), or null
  error: null,                   // {type, message, line?} | null
  outputDelta: '',               // string
  story: 'Line 3: ...'           // deterministic sentence, never empty
}
```

`TRACE_EVENTS`: `start`, `line`, `condition`, `iteration`, `assignment`,
`mutation`, `call`, `return`, `output`, `exception`, `end`.

`start` carries the entry line (or the line from a raw `start` step). `end`
has `line: null`, `frameId: null`, `stack: []`, and `snapshot: null`. Every
other event needs a positive integer line.

## Value descriptor

```js
{ type: 'Integer', display: '3' }          // scalar
{ type: 'Array', display: '[12, 5]', ref: 'v1', size: 2 }
{ type: 'String', display: '"hi"', size: 2 }
```

Canonical types: `Array`, `Map`, `Set`, `Object`, `String`, `Integer`,
`Float`, `Boolean`, `Null`, `Undefined`, `BigInt`, `Symbol`, `Function`.
`normalizeTypeName` maps aliases (`list`/`tuple`/`vec` → `Array`, `dict`/
`hash` → `Map`, `str` → `String`, `int` → `Integer`, `bool` → `Boolean`,
`None`/`nil` → `Null`, ...) and falls back to inference from the display text.

`required`: `name`, `type`, `display` (strings). Optional: `ref` (opaque
lifetime id for aliasing), `size` (integer), `truncated` (boolean).

`lib/trace-format.js` builds these without invoking user code: it reads own
data properties only (`readOwnValue`), skips accessors, uses `Map.prototype`
/ `Set.prototype` internal iteration, formats strings with `JSON.stringify`
quotes, sorts Set members by display for determinism, marks cycles
`[Circular]`, and bounds output with `TRACE_VALUE_LIMITS` (`maxStringLength:
120`, `maxEntries: 12`, `maxDepth: 2`). Functions become `[Function name]`;
findings never include getter side effects.

## Changes

```js
{ kind: 'set', path: 'total', before: {type, display}, after: {type, display} }
{ kind: 'add', path: 'seen["a"]', before: null, after: descriptor }
{ kind: 'remove', path: 'nums[2]', before: descriptor, after: null }
{ kind: 'resize', path: 'nums', before: null, after: null, sizeBefore: 2, sizeAfter: 3 }
```

`TRACE_CHANGE_KINDS`: `set`, `add`, `remove`, `resize`. `add` needs `after`;
`remove` needs `before`; `set` needs both. `diffSnapshots(before, after)`
compares top-level binding names, types, displays, and sizes. `diffValues`
compares live values and can report nested paths (`nums[2]`, `obj.key`,
`seen["a"]`, `map[3]`, `set{a}`); it is only for adapters that can see live
values. `changesSummary(changes)` lists up to 3 paths.

## buildTrace input and rules

```js
buildTrace({
  language, source, rawSteps, output, error, limits,
  entryName, entryVars, sourceVersion, status, truncated
})
```

- Language aliases: `js`, `vanilla js`, `vanilla-js`, `vanillajs` →
  `javascript`; `python3`, `python 3` → `python`. Unknown values are kept
  lowercased.
- Entry function: `inferEntryName` looks for `function name`, `def name`,
  `const/let/var name = function|(`, or `name = (`. Entry line:
  `inferEntryLine` finds that name's definition or the first
  `function|def|class` line; otherwise line 1. The entry frame is `{id: 'f1',
  name, line, depth: 0, parentId: null}`.
- Raw variables come from `snapshot.vars`, `variables`, `vars`, or
  `varsMap`; entries can be `{name, value}` arrays, `[name, value, type]`,
  Maps, or plain objects. Names starting with `__` are dropped.
- Before-line snapshots: if raw event is `line` and `raw.semantics ===
  'before'`, or the raw event is `start`, `call`, `return`, `exit`,
  `condition`, `output`, `exception`, `error`, or `end`, `changes` stays
  empty. A before-line snapshot is never an assignment claim.
- Event normalization: unknown aliases map to `line` (`before`/`step` →
  `line`, `test` → `condition`, `after` → `assignment`, `exit` → `return`,
  `print` → `output`, `error` → `exception`). A `line` event with changes
  becomes `assignment`, or `mutation` when a change path contains `[` or `{`.
  A `call` without a `stack` array becomes `line` (no invented frame).
- Result: `condition` → boolean (`conditionValue`: strings other than
  false/0/nil/null/none/undefined are true); `return` → descriptor (a returned
  `null` is kept as a Null descriptor); `iteration` → descriptor only when
  the raw step has its own `result` property.
- Errors: an `exception` step carries the normalized error. If `input.error`
  is supplied (or `status === 'error'`) and no exception step exists, one is
  appended at the last line with the previous snapshot. Error traces drop any
  `end` step and set `status: 'error'`.
- Complete traces always end with an `end` step.
- Steps are capped by `limits.steps` (sets `truncated.steps = true`); output
  is cut to `limits.outputBytes` (sets `truncated.output = true`).

## Stories

`storyForStep(step)` is deterministic text from the step alone:

- `start`: `Started <frame> with <args>.`
- `end`: `Recording ended.`
- `exception`: `Line N: TypeError: message.`
- `call`: `Line N: called f with a = 1; entered f at depth 1.`
- `return`: `Line N: f returned 3 to the caller.` (no result: `returned to the
  caller.`)
- `condition`: `Line N: condition was true.`
- `iteration`: `Line N: iteration produced 6.` or `loop iteration began.`
- `output`: `Line N: printed "text".`
- events with changes: clauses such as `added 3 at index 2 of nums; nums now
  has 3 items`, `x changed from 1 to 2`.
- `line` with a snapshot and no changes: `Line N: line begins with x = 1.`
- other `assignment` / `mutation` / `line`: `Line N: no tracked value
  changed.`

Exports: `storyForStep`, plus helpers `changeClause`, `argumentsText`,
`frameName`.

## Validation

`validateTrace(trace)` returns `{ok, errors}` and `assertTrace(trace)` throws
`Invalid Trace 2.0 payload:` when not ok. It checks the envelope fields,
version 2, valid status, non-empty `language` and `sourceVersion`, step
index/id order, known events, line rules, frame/stack consistency, snapshot
variable descriptors (`name`, `type`, `display`), change kinds and required
sides, non-empty stories, and error shape. It stops collecting after 50 errors.
