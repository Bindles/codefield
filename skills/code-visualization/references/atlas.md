# Run Atlas and Trace Atlas

Both Codefield atlases read the same canonical trace steps. The Run Atlas is
the per-step view (it stays on the same beat as the live result), and the
Trace Atlas is the whole-run map with source regions, focus, numeric
histories, and event jumping. `lib/trace-atlas-model.js` is the pure layout
model behind both; renderers draw from it and never parse runtime output.

## Layout constants

```js
ATLAS_LAYOUT = {
  row: 30,        // vertical pixels per source line
  top: 42,        // top margin
  codeLeft: 16,   // source column x
  codeWidth: 310, // source column width
  mapGap: 54,     // gap between source and first step
  stepGap: 58,    // horizontal pixels per step
  minWidth: 620,
  minHeight: 300
}
```

`ATLAS_TONES` maps the canonical events to tone names: `start`/`line`/`end`
→ `slate`, `condition` → `gold`, `iteration`/`call`/`return` → `lilac`,
`assignment`/`mutation` → `mint`, `output` → `blue`, `exception` →
`coral`. `eventTone(event)` returns the tone or `slate`.

## Building the model

```js
import {
  buildAtlasModel, atlasBlocks, atlasPointPath, atlasStepSummary,
  atlasStepLabel, atlasValueHistory, atlasEventCounts,
  nextAtlasEventIndex, ATLAS_EVENT_GROUPS
} from '../lib/trace-atlas-model.js';

const model = buildAtlasModel({ trace, steps, source });
```

`buildAtlasModel({trace, steps, source})`:

- Source text: `trace.source` when it is a string, else `source`.
- `lines = atlasLines(text)` (CRLF-normalized split on `\n`).
- `blocks = atlasBlocks(lines)` (below).
- `steps` is the step array to plot. Pass `trace.steps` explicitly; the
  function does not read `trace.steps` for you. Non-object entries are
  dropped.
- Each point is a copy of the step plus:
  - `atlasIndex`: index in `points`;
  - `observedLine`: the step's line clamped to `maxLine`, or `null` for
    `start`/`end` (synthetic bookends) and invalid lines;
  - `line`: `observedLine ?? last observed line ?? 1`;
  - `loopHeader`: true when the observed line is the header line of a loop
    block;
  - `x = codeWidth + mapGap + index * stepGap`;
  - `y = top + (line - 1) * row`;
  - `tone = eventTone(step.event)`;
  - `changed = Array.isArray(step.changes) && step.changes.length > 0`.
- Each block gets `visits`: count of points whose observed line lies between
  the block header (or start) and its end line.
- `visitedLines`: number of distinct observed lines.
- `lineStats`: sorted `{line, visits, firstIndex, indexes}` for every observed
  line.
- `stats`: `{steps, lines, variables, changes, exceptions, loopPasses,
  events}` where `lines` is visited lines, `variables` is distinct variable
  names across `snapshot.vars`/`variables`, `changes` is the sum of change
  entries, `exceptions` counts `exception` events or steps with `error`,
  `loopPasses` is the largest loop block `visits`, and `events` maps each
  recorded event name to its count.
- `width = max(minWidth, codeWidth + mapGap + max(1, points.length) *
  stepGap + 26)`; `height = max(minHeight, top * 2 + maxLine * row)`.
- Returns `{trace, source, lines, lineStats, blocks, points, width, height,
  visitedLines, maxLine, stats}`.

Empty input is honest: `points: []`, `lines` still splits the source (one
empty line for empty source), stats are zero.

## Blocks from indentation

`atlasBlocks(lines)` builds nested source regions from indentation. It is a
structural sketch, not a language parser, and never invents a frame or call
path.

- A block opens when a non-empty line is indented deeper than the previous
  non-empty line. Its `header` is the previous line; `start` is the first
  deeper line; `depth` is the stack depth at open.
- Kind comes from the header text (`blockKind`):
  - `scope`: starts with `async def`, `def`, `function`, `class`, `module`,
    `struct`, `impl`, `fn`, or `func`;
  - `loop`: starts with `for`, `while`, `until`, `loop`, `each`, `times`,
    `map`, `filter`, `reduce`, or `do`, or contains a block-loop method such
    as `.each`, `.each_with_index`, `.times`, `.map`, `.flat_map`, `.select`,
    `.filter`, `.reject`, `.reduce`, `.inject`, `.upto`, `.downto`, `.step`,
    `.forEach`, or `.collect`;
  - `branch`: starts with `if`, `unless`, `case`, `switch`, `when`, `else`,
    `elsif`, `try`, `catch`, `rescue`, or `ensure`;
  - otherwise `scope` when a deeper block exists.
- `label` is the trimmed header with trailing `{`, `(`, or `:` removed,
  squashed to 34 characters.
- Tabs count as two spaces. Empty lines are skipped. Blocks close when a line
  is indented less than the block's indent, or at end of input.
- Each block has `{depth, indent, start, header, kind, label, end, yStart,
  yEnd}` where `yStart = header * row`, `yEnd = (max(start, end) + 1) * row`.
  Blocks are sorted by `start` then `depth`.

## Path, summaries, labels

`atlasPointPath(points)` returns an SVG path string: `''` for no points,
`M x y` for one point, and a cubic segment through each pair of points using
neighbor-based control points `(p2.x - p0.x) / 6` and `(p3.x - p1.x) / 6`
(so the path starts with `M` and has `points - 1` `C` segments).

`atlasStepSummary(step)` priority:

1. `start` → `Recording begins`; `end` → `Recording ends`.
2. `exception` or `error` → `error.type || 'Exception'`.
3. First change → `` `${path}  ${before.display ?? '—'} → ${after.display ?? '—'}` ``.
4. First value → `name = display` (or `value`/`—`).
5. Non-null result → `result <display|value>`.
6. Else `step.story || event`.

`atlasStepLabel(step, index)` renders `Step <n+1>: <Event> on line <line>.
<summary>` (line omitted when absent).

## Numeric histories

`atlasValueHistory(points)` tracks numeric values across the run:

- Reads `snapshot.vars` (or `variables` when snapshot vars are absent).
- Ignores names starting with `__`, boolean types, and non-finite numbers.
- Accepts numbers or strings that are plain decimal/scientific numbers.
- One reading per variable per point (first seen). Each reading is
  `{index, line, value, display}` where `line` is `observedLine` when present,
  else `line` (or `null`).
- Keeps only series with at least 2 readings and at least 2 distinct values.
- Sorts by distinct count desc, reading count desc, then first-seen order;
  keeps at most 4.
- Returns `[{name, points, min, max}]`.

## Event groups and jumping

`ATLAS_EVENT_GROUPS` = `[{id:'changes', label:'Changes'}, {id:'branch',
label:'Branch'}, {id:'loop', label:'Loop'}, {id:'calls', label:'Calls'},
{id:'error', label:'Error'}]`.

`atlasEventCounts(points)` counts matching points per group:

- `changes`: `changed` or non-empty `changes`;
- `branch`: `event === 'condition'`;
- `loop`: `event === 'iteration'` or `loopHeader === true`;
- `calls`: `event === 'call'` or `'return'`;
- `error`: `event === 'exception'` or a truthy `error`.

`nextAtlasEventIndex(points, index, group)` returns the first matching point
after `index`, wrapping to the first match, or `-1` for an unknown group or
no matches.

## Rendering recipe

The example `examples/run-atlas.svg` is generated by
`scripts/build-example.mjs` with only these rules:

1. Draw a background, title, and subtitle (`<title>` and `<desc>` for
   accessibility).
2. Draw one row per source line (`codeLeft`, `top + (line - 1) * row`): line
   number and source text in a monospace stack.
3. Draw block bands behind the map area for loop and branch blocks, labeled
   with the block label and visit count.
4. Draw the execution path with `atlasPointPath(model.points)`.
5. Draw one circle per point at `(x, y)`, filled by tone (`slate` #94a3b8,
   `mint` #34d399, `gold` #fbbf24, `lilac` #c084fc, `blue` #60a5fa, `coral`
   #fb7185), with the step number beside it and a `<title>` per circle for
   hover text (`atlasStepLabel`).
6. Draw a legend with one swatch per tone present.
7. Keep everything inline: no scripts, no external fonts or images.

In an interactive surface, select a point to show
`atlasStepSummary(point)`, the step variables, and the links from
`atlasEventCounts` / `nextAtlasEventIndex`. Fix `x` by execution order and
`y` by source line so repeated visits stack horizontally and the loop pattern
is visible.
