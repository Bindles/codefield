# Value-change explanations (VIS04)

`app/value-changes.js` gives the visual learner a plain-language reading of a
value change. It is pure: no DOM, no source evaluation and no runtime output
parsing. The same inputs always produce the same explanation.

## Contract

`explainValueChanges({kind, before, after, variables, source, step, previous})`
returns:

- `kind`: `alias`, `branch`, `loop`, `recursion` or `assignment`.
- `title`: short panel heading, for example `Shared reference`.
- `before` and `after`: ordered `{name, display, type, shared}` snapshots.
- `changes`: changed bindings as `{name, before, after, shared, reason}`.
- `text`: short visible sentence for the scene panel.
- `accessibleText`: one or more sentences for the screen-reader live region.

`before` and `after` accept a scene variable list, a plain name/value map or a
scalar. When omitted, the previous and current steps supply the snapshots.
The module infers a fixture kind from the step event, source shape and shared
reference markers when `kind` is not given.

## Fixtures

| Kind | What the learner sees |
| --- | --- |
| Alias | Both names change from the same old value to the same new value, and the text says they share one value. |
| Branch | The condition, its true/false result, the branch that ran and each changed value. |
| Loop | The collection, the loop pass and the value changes on that pass. |
| Recursion | The call or return, its arguments, depth and the frame value changes. A plain return is not called recursion; it stays a value update such as `Returns 3.` |

## Integration

- `app/execution-scene-model.js` adds `valueExplanation` to every non-empty
  scene model and adds its accessible sentence to `sceneSummary`.
- `app/execution-scene.js` renders the visible text in a
  `.xscene-value-change` block above the transport, with an accessible label.
  The block is hidden when there is no explanation.
- The scene API exposes `valueExplanation`; `app/workspace-editor.js` exposes
  `editor.getValueExplanation()`.
- Existing trace playback, captions, canvas labels and step events are
  unchanged.

## Checks

- `node --test tests/value-changes.test.js tests/execution-scene-model.test.js`
- `node tools/value-changes-check.mjs http://127.0.0.1:8765`

The browser check mounts the scene for the four fixtures and confirms the
visible text, accessible label, canvas/live summary and zero console errors.
Evidence is written to `.cache/qa/value-changes.json`. The check does not
replace the integrator's full route build or full browser sweep.
