# X-Ray static flow

`lib/xray-flow.js` answers "which tracked values does each line write or
read, and which tracked values feed which" without running the program. It is
a reading aid, not a parser: source is masked and scanned line by line, and
only identifiers supplied in the tracked list are reported.

## API

```js
import { analyzeXrayFlow, xrayBindingNames } from '../lib/xray-flow.js';

const { byName, edges } = analyzeXrayFlow(source, [{ name: 'prices' }, { name: 'total' }, { name: 'price' }]);
```

- `variables` accepts strings or `{ name }` objects; order is preserved and
  duplicates are dropped. Unknown identifiers are never added.
- `byName[name]` = `{ writes: number[], reads: number[], sources: string[],
  dependents: string[] }`. Line numbers are 1-based and sorted; `sources` and
  `dependents` follow the tracked-name order.
- `edges` = `[{ from, to, line, kind }]`, de-duplicated and sorted by line,
  then from-order, then to-order, then kind. Kinds: `assign` (`=`),
  `update` (`+=`, `-=`, `*=`, `/=`, `%=`, `&&=`, `||=`, `??=`), `loop`
  (loop bindings).
- If no tracked names are supplied, the result is `{ byName: {}, edges: [] }`.

`xrayBindingNames(raw)` extracts names from a binding pattern or signature
list:

```js
xrayBindingNames('price, qty')            // ['price', 'qty']
xrayBindingNames('[head, ...rest]')       // ['head', 'rest']
xrayBindingNames('{ id, user: owner }')   // ['id', 'owner']
```

It handles comma-separated lists at top level, array patterns, object
patterns (with renaming `source: target` and `...rest`), and strips leading
`...`. Nested object patterns such as `{ a: [b, c] }` keep only the first
identifier after `:`.

## Source masking

`maskSource(text)` replaces literals and comments with spaces while keeping
line breaks, so line numbers and offsets stay stable:

- Strings: `"..."`, `'...'`, and backtick template literals. Interpolations
  stay visible for JavaScript template literals (`${expr}`), Ruby double
  quoted strings (`#{expr}`), and Python f-strings (`{expr}`, including
  `f"..."`, `rf"..."`, `fr"..."`). Python escaped braces `{{`/`}}` are
  skipped, and a format spec or conversion is cut at the first top-level `:`
  or `!`, so `{total:.2f}` reads `total`.
- Comments: `// ...`, `/* ... */`, and `# ...` to end of line.

Masking is lexical, not a full parser. Triple-quoted Python strings and Ruby
heredocs are not special-cased; keep X-Ray input to ordinary source.

## Scan rules

The analysis scans at most 500 lines (`MAX_SCAN_LINES`). For each non-empty
line, in this order:

1. **Loop headers** (`for ... of`, `for ... in`):
   - `for (const [a, b] of pairs)` / `for (const x of items)` — the tracked
     collection identifiers are reads; each tracked binding target is a
     write; an edge `collection → target` with kind `loop` is added.
   - `for (k in object)` / `for (i, v in list)` — same rule for the target
     list.
   - Binding names come from `xrayBindingNames`, so tuple and destructured
     patterns work. Target occurrences are excluded from the later read
     fallback.
2. **Block loops** (`BLOCK_LOOP`): a receiver chain followed by `.each`,
   `.each_with_index`, `.each_with_object`, `.each_char`, `.each_byte`,
   `.each_line`, `.each_index`, `.each_key`, `.each_value`, `.map`,
   `.flat_map`, `.select`, `.filter`, `.reject`, `.reduce`, `.inject`,
   `.times`, `.upto`, `.downto`, `.step`, `.forEach`, or `.collect`, then
   `do |params|` or `{ |params| }`. Receiver identifiers are reads; tracked
   block parameter names are writes; edges `receiver → param` with kind
   `loop`. Parameters are excluded from the read fallback.
3. **Function signatures** (`function name(params)`, `def name(params)`,
   `fn name(params)`): tracked parameter names are writes (definitions) and
   are excluded from reads. Destructured parameters are unpacked with
   `xrayBindingNames`.
4. **Arrow functions** (`(params) =>`, `x =>`): tracked parameters before
   `=>` are writes and excluded.
5. **Updates** (`++x`, `x++`, `--x`, `x--`): the tracked target gets a write
   and a read and is excluded. Member accesses (`obj.x++`) and keys are
   skipped.
6. **Assignments** (`name = rhs`, `name += rhs`, with optional `const`,
   `let`, `var`, `local`, `val`, `auto`, `final`):
   - The left-hand identifier is matched only when not preceded by an
     identifier, `.`, or `$` and not followed by `==` or `=>`.
   - A tracked target gets a write. Compound updates also get a read.
   - Tracked identifiers in the right-hand side (up to the next assignment on
     the line or line end) become reads. When the target is tracked, each
     source adds an edge `source → target` (`assign` for `=`, `update` for
     compound). Self-edges (`total = total + price`) are not added, though
     `total` is read.
   - When the target is not tracked, right-hand tracked names still count as
     reads.
7. **Remaining identifiers**: every tracked identifier not excluded above
   is a read. Member accesses (preceded by `.`) and object keys (`name:`
   preceded by `{` or `,`, but not `::`) are ignored.

## Example

```js
const source = [
  'pairs = [[12, 1], [5, 2]]',
  'total = 0',
  'for price, qty in pairs:',
  '    total = total + price * qty'
].join('\n');
const { byName, edges } = analyzeXrayFlow(source, [{ name: 'pairs' }, { name: 'total' }, { name: 'price' }, { name: 'qty' }]);
// byName.price.writes = [3], byName.price.reads = [4], byName.price.sources = ['pairs']
// byName.total.writes = [2, 4], byName.total.sources = ['price', 'qty']
// edges includes { from: 'pairs', to: 'price', line: 3, kind: 'loop' },
//   { from: 'pairs', to: 'qty', line: 3, kind: 'loop' },
//   { from: 'price', to: 'total', line: 4, kind: 'assign' }, and
//   { from: 'qty', to: 'total', line: 4, kind: 'assign' }
```

## Limitations

- No parsing, scoping, or type inference: shadowed names share one lane,
  aliasing is not followed, and function call effects are not modeled.
- Only single-line loop headers and single-line block-loop headers are
  recognized; multiline signatures and headers are not.
- Assignment patterns on the left (`[a, b] = pair`, `a, b = pair`) are not
  decomposed outside loop headers; only the simple identifier form is.
- Chained assignments (`a = b = 0`) analyze the right-hand side of the first
  match only up to the next match.
- Source is never evaluated.
