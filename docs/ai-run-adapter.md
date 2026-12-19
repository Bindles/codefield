# AI run adapter and Book Studio workflow

**Status:** Experimental. 17 December 2026. AW10.
**Related:** [WORKSPACE-KANBAN.md](WORKSPACE-KANBAN.md).

## 1. Purpose

`app/ai-run-adapter.js` is the generic display-only adapter for the AI work view. A workflow calls `createRun()` and emits the steps it really performs. The adapter assigns ids and sequence numbers, validates each event with the AW02 schema, redacts paths and text, and caps the stream.

`app/ai-run-workflow.js` is the first real workflow adapter. Book Studio uses it to show a study-guide run as read, request, write and finish steps.

## 2. Generic adapter API

```js
import {createRun} from './ai-run-adapter.js';

const run = createRun({
  workflow: 'my-workflow',
  title: 'Build a guide',
  goal: 'Turn the source into a guide.',
  actor: 'Codefield',
  privacy: 'metadata',
  onEvent: event => { /* optional live listener */ }
});

run.step('read', {path: 'books/demo/book.json', summary: 'Read the book', bytes: 4200, lines: 120, language: 'json', revision: 'r1'});
run.step('request', {title: 'Request', summary: 'Ask for a guide.'});
run.step('write', {path: 'books/demo/guide.json', summary: 'Write the guide', added: 42, removed: 0, bytes: 1800, lines: 42, language: 'json', revision: 'r2'});
run.finish({status: 'done', summary: 'Guide ready.'});
```

`run.events()` returns a copy of the validated event stream. `run.fail()` and `run.cancel()` are terminal. A terminal run accepts no more events.

## 3. Book Studio workflow API

```js
import {createBookGuideWorkflow, runBookGuideWorkflow} from './ai-run-workflow.js';

// Step-by-step control:
const workflow = createBookGuideWorkflow({book, runId: 'book-guide-1'});
workflow.read();
workflow.request({summary: 'Ask for a study guide.'});
workflow.write(guide);
workflow.finish({summary: 'Study guide ready.'});

// One-call helper:
const result = await runBookGuideWorkflow({
  book,
  ask: async book => ({guide, message: 'Guide ready.'}),
  save: async guide => { /* save locally */ }
});
```

The event sequence is:

1. `run.started` with workflow `book-guide` and privacy `metadata`.
2. `step.started` → `file.read` → `step.finished` for `books/<id>/book.json`.
3. `step.started` → `step.finished` for the request step.
4. `step.started` → `file.write` → `step.finished` for `books/<id>/guide.json`.
5. `run.finished` with status `done`.

A failed request emits `run.failed` with the safe message `The guide request failed.` and rethrows the original error to the caller.

## 4. Privacy rules

- File events carry only `path`, `action`, `bytes`, `lines`, `language`, `sensitive` and `revision`.
- Book text, guide text, prompts, model answers, keys and provider error text never enter the event stream.
- The adapter strips content keys (`content`, `code`, `text`, `diff`, `output`, `prompt`, `response`) and secret keys before validation.
- Sensitive paths such as `.env` are marked `sensitive: true` and their content is never shown.
- Events stay in the tab. The adapter does not send network traffic or write files.

## 5. Book Studio hook

Book Studio emits a run only when the experimental hook is enabled:

```js
globalThis.__codefieldAiWork = {
  enabled: true,
  emit(event) { /* collect or display the event */ }
};
```

When the hook is absent or `enabled` is not `true`, Book Studio behaves exactly as before and emits nothing. The hook receives validated event objects from `createRun({onEvent})`.

## 6. Tests

`tests/ai-run-adapter.test.js` covers the generic adapter and the Book Studio workflow. It checks the event sequence, metadata fields, the absence of file content and secrets, and the failed-run path.
