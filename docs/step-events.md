# Step events (VIS01)

`app/step-events.js` turns a canonical trace into deterministic step events.
The events tie every visual step to its source revision, trace id, call
nesting, mutation details and bounded limits. The module is pure: it does not
execute code, touch the DOM or use the network.

## Shape

`createStepEvents({source, language, trace, steps, limits})` returns:

```js
{
  version: 1,
  traceId: 'trace-rev-41f65c6b-ruby',
  sourceRevision: 'rev-41f65c6b',
  language: 'ruby',
  events: [
    {
      version: 1,
      id: 'evt-trace-rev-41f65c6b-ruby-0',
      index: 0,
      traceId: 'trace-rev-41f65c6b-ruby',
      sourceRevision: 'rev-41f65c6b',
      language: 'ruby',
      kind: 'call',
      line: 1,
      frameId: 'f1',
      callId: 'f1',
      parentCallId: null,
      stepId: 'st-1',
      event: 'call',
      variables: [],
      changes: [],
      story: 'main',
      outputDelta: '',
      error: null,
      truncated: false
    }
  ],
  limits: {maxEvents: 500, maxSteps: 120, maxVariables: 32, maxText: 400},
  truncated: {steps: false, events: false, variables: false, changes: false, text: false},
  totalSteps: 1,
  totalEvents: 1
}
```

## Identity and mapping

- `sourceRevision` uses the same FNV-1a revision as `app/run-journal.js`.
  When `source` is empty, `trace.sourceVersion` is used.
- `traceId` uses `trace.id` when present. Otherwise it is
  `trace-${sourceRevision}-${language}`.
- Event ids are `evt-${traceId}-${index}`. The same input always produces the
  same ids and the same event list.
- `call` and `return` keep a deterministic call stack. A nested call gets the
  previous call as `parentCallId`. A return pops the matching call id.
- A `mutation` step is a mutation. An `assignment` with `changes` or a changed
  variable is also a mutation. Other canonical events keep their kind.
- Unknown events become `line`; malformed input returns an empty event list
  instead of throwing.

## Limits

`STEP_EVENT_LIMITS` defaults to 500 events, 120 source steps, 32 variables or
changes per step, and 400 characters per text field. Limits can be lowered per
call with `limits`. `truncated` flags show what was cut; nothing is silently
extended.

## Integration

- `app/record-trace.js` returns `stepEvents` with each recorded run.
- `app/execution-scene-model.js` includes `stepEvents`, `currentStepEvent` and
  `traceId` in the scene model.
- `app/execution-scene.js` sets `data-trace-id` and `data-step-event` on the
  scene element and exposes `stepEvents` on the mounted scene.
- `app/run-journal.js` stores an optional `traceId` on each journal entry.
- `app/workspace-editor.js` sets `data-source-revision` on the editor host and
  exposes `editor.sourceRevision()`.
