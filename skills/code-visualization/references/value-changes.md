# Value-change explanations

`lib/value-changes.js` gives a plain-language reading of one value change.
It is pure: no DOM, no source evaluation, no runtime output parsing. The same
inputs always produce the same explanation.

## API

```js
import { explainValueChanges, VALUE_CHANGE_KINDS } from '../lib/value-changes.js';

const result = explainValueChanges({
  source,            // full source text
  step,              // current canonical step (or plain object)
  previous,          // previous step (optional)
  before,            // scene variable list | plain map | scalar (optional)
  after,             // same forms (optional)
  variables,         // alias for after (optional)
  shared,            // array of shared names or map (optional)
  kind,              // explicit kind (optional)
  condition,         // {truth, text} (optional)
  recentCondition    // last condition when the step itself has none
});
```

`VALUE_CHANGE_KINDS` = `['alias', 'branch', 'loop', 'recursion',
'assignment']`.

Returned object:

```js
{
  kind,            // one of VALUE_CHANGE_KINDS
  title,           // 'Shared reference' | 'Branch taken' | 'Loop iteration' | 'Recursive call' | 'Value update'
  before,          // [{name, display, type, shared}]
  after,           // [{name, display, type, shared}]
  changes,         // [{name, before, after, shared, reason}] (only entries that changed)
  text,            // short visible sentence, max 280 chars
  accessibleText   // full sentences for a live region, max 280 chars
}
```

`before`/`after` entries are normalized to `{name, display, type, shared,
aliasOf}`. A missing binding displays as `not set` in change text; in the
`before`/`after` arrays it simply appears only on the side where it exists.

## Input normalization

- A variable list is an array of `{name, value|display}`; a plain object maps
  names to values; a step is read from `variables`, `snapshot.vars`, or
  `values`; a scalar becomes `{name: 'value'}`.
- A canonical step passed as `after`/`before` is recognized as step-like
  (has `event` plus `line`/`snapshot`/`changes`, or `snapshot`, or `changes`,
  or `frameId` + `stack`) and **never** turns metadata fields into fake
  variables.
- `displayOf(value)`: strings are cleaned; `null` → `null`; `undefined` →
  `undefined`; numbers/booleans/bigints → `String`; objects use `.display` or
  a string `.value`, else JSON. Display strings are cleaned of control
  characters, collapse whitespace, and truncate at 120 chars with `…`.
- Shared markers: `shared: true`, `sameAs`, `aliasOf`, `sharesWith`,
  `reference: 'shared'`, or `reference: true`. `aliasOf` comes from
  `aliasOf`/`sharesWith`/`sameAs`.

## Kind inference order

`kind` is chosen by the first match:

1. Explicit `options.kind` (case-insensitive) if it is a known kind.
2. `step.valueChangeKind`, `step.explanationKind`, or `step.changeKind`.
3. `step.event === 'iteration'`, or `step.iteration` / `step.loopPass` is
   present → `loop`.
4. `call` / `return` / `recursion` event **and** the source has a recursive
   function (a function/def/fn whose body calls its own name), or
   `step.recursive === true` (or `'true'`), or depth > 1 → `recursion`.
   An ordinary return is not recursion; it stays `assignment`.
5. `condition` / `branch` event → `branch`.
6. Shared reference markers or a direct alias pair in source → `alias`.
7. `assignment` / `mutation` event → `assignment`.
8. A `line` event whose before/after snapshots differ → `assignment` (even
   when a recent condition explains why the line ran).
9. A condition (`options.condition`, `step.condition`, `step.branch`) →
   `branch`.
10. `line` / `start` / `end` / `return` → `assignment`.
11. Fallback → `assignment`.

Snapshot difference (`snapshotsDiffer`) compares each name's display before
and after, treating missing names as `not set`.

## Shared references (alias)

`sharedPairs` adds pairs from:

- Explicit `aliasOf` or shared flags on either side.
- `options.shared` (if an array of at least two names, chains them from the
  first).
- Lockstep composites: two names whose displays are identical before and
  after, changed, and look composite (`[...]`, `{...}`, or `Array(...)`,
  `Object(...)`, `Hash(...)`, `Map(...)`, `Set(...)`, `List(...)`).
- Direct alias assignments in source: `target = origin` where both exist
  after with the same composite display (the regex ignores `==`, `===`, and
  `=>`).
- If the kind is `alias` and no pair was found, any two identical composite
  displays in `after` are paired.

When a pair exists, both entries get `shared: true`. For kind `alias`, the
text is one of:

- `Shared reference: a and b point to the same value [1, 2].` (when the shared
  display did not change)
- `Shared reference: a and b both change from [1, 2] to [1, 2, 3].`
- `Shared reference: <changes>.` (fallback)

Each changed entry's reason says it `shares the same value as <partners>`.

## Branch

Condition text comes from `options.condition.text`, `step.condition.text`,
`step.conditionText`, or a string `step.condition`, cleaned of leading
`if`/`unless`/`elif`/`else if`/`while`/`until`/`when` and cut at 80 chars.
When absent, a guard line in source (`if ... :` or `if ... {`) supplies the
expression. Truth comes from `condition.truth`, `step.condition.truth`,
`step.conditionResult`, or `step.result`: only boolean and `"true"` /
`"false"` strings are recognized; anything else is `unknown`. The branch
label is `else` for `step.branch === 'else' | 'false'` or truth false,
otherwise `then`.

Text: `Condition <expr> is true; then branch runs. <changes>.`,
`Condition <expr> is false; else branch runs. <changes>.`, or without
condition/changes `Then branch. <changes>.` / `The then branch runs.`.
`changes` reasons use `because the then branch runs` or `by the else branch`.

## Loop

Collection comes from `step.collection`, `step.iterable`,
`step.loop.collection`, or a scan of source lines within 6 before and 2
after the active line for `for x of coll`, `for x in coll`, `.each|map|select|
filter|reduce|forEach|any|all|times`, or `.length|size ... for (`. Pass comes
from `step.iteration`, `pass`, `loopPass`, `loopIndex`, `iterationIndex`, or
`step.iteration.index|pass` (number or numeric string).

Text: `Loop pass 2 over nums: total 0 → 3; n is 3.` or
`Loop pass 2 over nums: no value changes yet.` Reasons say `on loop pass 2`.
A loop with no collection and no pass produces no text for that branch.

## Recursion

Name comes from `step.call.name`, `step.callName`, `step.functionName`,
`step.fn`, or the recursive function found in source. Arguments come from
`step.call.args`, `step.args`, `step.callArgs` (array/string/object) or a
`name(args)` string in `step.call`. Depth comes from `step.call.depth`,
`step.depth`, `step.callDepth`, `step.recursionDepth`, or
`step.callStackDepth` (integer >= 1).

- Call text: `Recursive call fact(1) at depth 3: n 2 → 1.`
- Return text when `step.result` exists: `Recursive return fact(1) gives 1 at
  depth 3: ...`
- Reasons say `in the recursive call`.

## Default and return text

- With changes: `<compactChanges>.` where each change is
  `name before → after`, `name is after`, or `name is removed` (joined by
  `; `), e.g. `total 0 → 3.`
- A plain return with no changes and a non-null result: `Returns 3.`

## Limits

- Display text is cleaned and cut at 120 chars; the final `text` and
  `accessibleText` are cut at 280 chars with `…` (Unicode ellipsis).
- The module never reads runtime output or evaluates source; it only formats
  the supplied snapshots and step metadata.
