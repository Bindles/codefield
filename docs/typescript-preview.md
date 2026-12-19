# TypeScript preview (HV05)

The TypeScript preview strips common type syntax and runs the resulting
JavaScript in a module worker. The editor never evaluates user code on the main
thread, and the preview is a standalone editor tool rather than a new runtime in
the 11-language picker.

## Files

- `app/typescript-preview.js` — pure `stripTypeScript` / `previewTypeScript`
  helpers, worker client `runTypeScriptPreview`, and the `mountTypeScriptPreview`
  UI. This module contains no `eval` or `new Function`.
- `app/typescript-worker.js` — module worker. It strips types, runs the
  stripped code with `new Function`, captures `console.log` and returns output or
  an error line.

## Supported syntax

The stripper keeps line numbers stable and removes:

- `const` / `let` / `var` type annotations, including multiple declarators;
- function and arrow parameter types, optional `?` markers and return types;
- `interface` and `type` declarations (their lines are left blank);
- `as` / `satisfies` casts and `new Type<...>()` generic arguments;
- `public`, `private`, `protected`, `readonly`, `override` and `abstract` class
  modifiers;
- non-null assertions in common expression positions.

Unbalanced brackets, parentheses, braces or strings are reported as a syntax
error with a 1-based line number before any code runs.

## Type-check limits

This is a preview, not the TypeScript compiler. It checks literal assignments to
`number`, `string` and `boolean` declarations, for example:

```ts
const count: number = "oops"; // errorLine: 1
```

It does not run full structural type inference, generic solving, overload
resolution or library type checking. Unsupported or more complex TypeScript
syntax may pass the stripper and fail later when the worker runs the JavaScript.
The status line reports the 1-based line for the first known type error, and
the worker reports its best line for runtime errors.

## Worker and timeout

`runTypeScriptPreview(source, {timeoutMs = 1000})` starts
`./typescript-worker.js` with `{type: 'module'}`, sends
`{type: 'run', id, source}` and resolves:

```js
{
  ok: true,
  output: 'sum 5',
  error: '',
  errorLine: null,
  column: null,
  code: '...stripped JavaScript...',
  durationMs: 8
}
```

A timeout terminates the worker and resolves
`{ok: false, error: 'Preview stopped after 1000 ms.'}`. The next run uses a new
worker.

## Editor panel

The shared editor tools panel has a **Cells** button. It lazily opens a dialog
with the SQL cell and the TypeScript preview. The preview has a textarea, a
44 px Run button, Ctrl/Cmd+Enter, a `<pre>` output area and a visible error line
note. Narrow layouts stack the two cells at 320 px.

## Tests

`node --test tests/typescript-preview.test.js` covers stripping, line-number
preservation, multiple declarators, arrows, generics, literal type errors,
syntax errors, worker output, timeout, the mounted UI, and that the pure module
never evaluates user code. `tools/cells-check.mjs` runs both cells in a browser.
