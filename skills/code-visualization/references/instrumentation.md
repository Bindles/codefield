# Instrumentation

`lib/trace-sources.js` takes source text and returns runnable code that writes
one JSON record per observation to stdout. `lib/trace-output.js` turns that
output back into raw steps and infers branch outcomes for line-hook runtimes.

## Wire format

Structured Python and Ruby tracers print one line per observation:

```
__CODEFIELD_STEP__{"line":5,"event":"condition","variables":[{"name":"price","value":"12"}],"result":true}
```

- `line`: 1-based source line.
- `event`: `line`, `condition`, `iteration`, or `return`.
- `variables`: array of `{name, value}`; `value` is a formatted display string.
- `result` (optional): boolean for `condition`, or a display string for
  `iteration` and `return`.

`parseRuntimeOutput(text, language)` also accepts:

- Structured JavaScript: `[step N] {"x":"1","Condition":"true","Return":"1","Iteration":"2"}`.
  Keys `Condition`, `Return`, `Iteration` map to `condition`, `return`,
  `iteration`; `Return` values are JSON-decoded when possible.
- Legacy JavaScript: `[step N] label: x = 1, y = 2`. (The older
  `instrumentJavaScript` helper prints `[step N] name = value` lines without
  a label; `parseRuntimeOutput` does not turn those into steps. Use
  `instrumentPracticeJavaScript` or `traceJavaScript` for new work.)
- Legacy Ruby/Python line hook: `[line N] {...}` → `event: 'line'`,
  `semantics: 'before'` with a single `Local values` variable. A raw line
  snapshot marked `semantics: 'before'` is never turned into a change by
  `lib/trace-normalize.js`.
- Scalar probes: `__CF_SCALAR_<line>_<name>__<value>` (and the C form
  `[step] L<line> <name> = <value>`) → `assignment` step.
- Everything else is plain program output and is returned in `output`.

Malformed `__CODEFIELD_STEP__` or structured lines stay in `output`; they
never become fake steps. The parser never evaluates text.

## Python tracer — `instrumentPythonStructured(code)`

Generated program design:

- Runs the user source with `exec(compile(source, '<codefield-solution>',
  'exec'), {'__name__': '__main__'})`, so trace hooks see only submitted code
  (`frame.f_code.co_filename == '<codefield-solution>'`). The trace is turned
  off in `finally`.
- Uses `sys.settrace`. A `line` hook runs **before** the line, so each
  observation is held as pending per frame (`__cf_pending[id(frame)]`). When
  the next line event in the same frame arrives, the previous line is flushed
  with the current (post-line) locals. Remaining pending lines flush on
  `return` (including exceptions leaving the frame) and at module end.
- `__cf_safe(value, depth=0)`: scalars (`int`, `float`, `str`, `bool`,
  `None`) use `repr(value)[:100]`; lists and tuples up to 12 entries and
  depth < 2 become `[a, b, …]`; sets/frozensets become `set(a, b, …)`; dicts
  become `{k: v, …}`; other objects become `<ClassName>`. The `<codefield-
  solution>` filename check means helper frames are skipped.
- Limits: at most 120 observations (`__cf_count`), at most 50 locals per
  observation, names starting with `__` are hidden.
- Condition events: `__cf_flush(frame, prev_line, next_line)` checks the
  comment-stripped previous line (`__cf_condition_line`, which skips `#`
  outside single/double quotes and keeps quoted text). A line is a simple
  guard when it starts with `if `, `if(`, `elif `, or `while ` and ends with
  `:`. Truth is `(not exits) and next_indent > indent`, where `exits` is true
  when the next line starts with `elif `, `else:`, `else `, `except`, or
  `finally`, **or** when an alternative-branch header (`else`, `else:`,
  `else `, `elif `, `elif:`, `elsif`, `except`, `finally`) at the guard's
  indent lies between the guard line and the next executed line
  (`__cf_branch_between`). That scan is needed because CPython can skip the
  `else:` line event and land directly on the first line of the else body.
  Example: `if price > 10:  # note` with the next line inside `else:` emits
  `condition` with `result: false`.
- Non-module `return` events emit a `return` record with the `__cf_safe`
  result. The module frame does not emit a return record. CPython also fires
  a synthetic `return` with `None` while a frame unwinds from an exception;
  the tracer records frames that saw an `exception` event (`__cf_raising`)
  and skips `return` records with `arg is None` from those frames, so a
  function that raised never reports a made-up return value. A frame that
  catches an exception and then falls off the end or returns `None` may
  report no return record.
- The embedded source line list (`__cf_source`) lets the tracer inspect
  guards; the user source is embedded as a JSON string and compiled, never
  evaluated during instrumentation.

## Ruby tracer — `instrumentRubyStructured(code)`

Generated program design:

- Requires `json`, encodes the source as UTF-8 bytes, and runs it with
  `eval(bytes.pack('C*').force_encoding('UTF-8'), TOPLEVEL_BINDING,
  '<codefield-solution>')`. An `ensure` block flushes remaining frames and
  disables the TracePoint.
- `TracePoint.new(:line, :call, :return, :b_call, :b_return)` filters events
  by `event.path == '<codefield-solution>'`.
- Frame stack: `__cf_frames` entries `{line:, binding:, block:,
  parent_pending:}`. `:call` pushes a method frame; `:b_call` pushes a block
  frame with `parent_pending: true`; `:line` lazily pushes a frame if empty.
  In a block, the first line flushes the parent frame with the block's
  current binding (`__cf_flush_frame.call(__cf_frames[-2], event.binding)`)
  before recording the block line. Otherwise a pending line on the current
  frame flushes first. This keeps caller locals in caller records and keeps
  block headers showing the loop binding snapshot. Do **not** key frames by
  `event.binding.object_id`: it changes on every event in this VM.
- `:b_return` pops the block frame, flushes its pending line, then emits
  `event: 'iteration'` with `result = __cf_safe(event.return_value)`.
- `:return` pops the method frame, flushes its pending line, then emits
  `event: 'return'` with the method result.
- `__cf_emit(line, event_name, kind, binding_obj, result)` builds
  `{line, event, kind, variables: [{name, value}], result?}` from the first
  50 locals, hides `__` names, and caps output at 120 records.
- `__cf_safe` matches Python's limits: scalars use `inspect[0, 100]`, Array
  and Set first 12 entries, Hash first 12 pairs, depth < 2, other objects
  `<ClassName>`.
- Live run: `fixtures/ruby-method.json` stores raw steps from Ruby 4.0.6 in
  WSL. Ruby reads a local variable as `nil` before its assignment line (for
  example `prices=nil` on the `def` line), and a block whose last statement is
  a false `if` returns `nil`; the tracer reports those observed values.
  `scripts/self-check.mjs` compares the live parsed steps with the fixture raw
  steps (variable order ignored). To refresh the fixture, run
  `instrumentRubyStructured` on the fixture source with Ruby 4.0.6 and store
  the parsed steps before condition inference.

## JavaScript tracer — `instrumentPracticeJavaScript(source, structured)`

- `debugSource('javascript', base)` rewrites standalone `p expr` lines into
  `console.log(...)` calls, skipping comments, strings, assignments, and some
  keyword forms (`debug-print.js` also covers other languages and Go scratch
  probes; those helpers are inert here).
- Acorn parses the source; `traceJavaScript(source, parse)` inserts a probe
  helper (`__cfObserve`, renamed with `_` if the source already contains the
  name) around statements and expressions using original offsets:
  - `observe.test(line, reads, value)` for `if`, `while`, `do`, `for`,
    conditional expressions → `condition`.
  - `observe.result(line, reads, value)` for `return` arguments and
    expression-body arrows → `return`.
  - `observe.wrap(line, names, outer, callback)` for iterator callbacks
    (`map`, `flatMap`, `filter`, `forEach`, `reduce`, `reduceRight`, `some`,
    `every`, `find`, `findIndex`) → `iteration` with the produced value
    forwarded unchanged.
  - `observe(line, 'after', reads)` after expression statements and sequenced
    variable declarations → `assignment`.
  - Inside loops, `observe('iteration', ...)` records the loop header.
  - `reads` is a list of `[name, () => value]` thunks for in-scope bindings
    (up to 50); failures are skipped and functions are omitted. Values use a
    bounded `show()` (strings JSON-quoted up to 120 chars, arrays/objects up
    to 8 parts, depth 2, Map/Set size).
- Structured mode prints `[step N] {json}`; non-structured mode prints
  `[step N] event: name = value, ...`. A shared counter caps output at 120
  observations.
- `instrumentJavaScript(code)` is the legacy line-based tracer: it only wraps
  simple complete `name = expression;` lines (no template literals, block
  comments, `await`, `yield`, or `=>`) and prints `[step N] name = value`.
  That legacy output is not read by `parseRuntimeOutput` (which expects a
  label and colon), so those lines stay in `output`. Prefer
  `instrumentPracticeJavaScript` or `traceJavaScript`.
- `instrumentInterpreted(language, code, structured)` builds legacy
  `[line N]` Python/Ruby tracers (`[line N] {json}` when structured). Prefer
  the structured tracers for new work.

## Condition inference for line-hook logs

`applyInferredConditions(source, steps)` (used for Ruby line hooks and legacy
Python/Ruby logs; the structured Python tracer already emits conditions)
changes `line` steps into `condition` steps:

- Only `event === 'line'` steps are considered.
- The guard is the step's source line with trailing `#` comments removed
  outside quotes. It must match `^\s*(if|elsif|elif|unless|while|until)\b`.
- Inline bodies are skipped: `then` followed by code, or `:` followed by code
  for non-`elsif`/`elif` guards.
- The next step with a different line is the "next executed line". Truth is
  `!exits && nextIndent > indent`, where `indent` is the guard's leading
  whitespace. `exits` is true when the next line starts with `else`,
  `elsif`, `elif`, `end`, or `}` (with word boundary), or when a line at the
  guard's indent between the guard and the next executed line is an
  alternative-branch header (`else`, `elif`, `elsif`, `except`, `finally`).
- `unless` and `until` invert the branch result, so `result` is the
  condition's truth value: a body that ran under `unless` or `until` gives
  `false`, and a skipped body gives `true`. The structured Python tracer's
  `__cf_flush` handles only `if`/`elif`/`while` guards.
- For the other guards, `result: true` means the guarded body ran. A
  trailing comment such as `if total > 0:  # check` does not break detection.

## Known limits

- Structured Python/Ruby records carry no call-stack metadata; the canonical
  trace uses one honest entry frame. Method calls appear as `return` events
  with results, not as `call` frames.
- At most 120 observations per run; the tracer stops printing after the cap.
- Python's module frame emits no `return` event; only function/method returns
  do. Runtime exceptions surface through the runner (`buildTrace` error path),
  not as traced `exception` observations. Synthetic unwind returns are
  suppressed; the trade-off is noted in the Python tracer section.
- The structured tracers only record frames/lines from the submitted source
  (`<codefield-solution>`), so library internals never pollute the trace.
- Ruby is not required locally; Codefield runs Ruby through `ruby.wasm` in the
  browser. When Ruby is available (a local `ruby`, or WSL with the mise shim on
  PATH), `scripts/self-check.mjs` runs the Ruby fixture live and reports
  `runtime.ruby: "pass"`; without Ruby the check is skipped.
- Only Python, Ruby, and JavaScript are covered. C, Go, Rust, C#, Java, and
  Crystal probes are out of scope for this skill.
