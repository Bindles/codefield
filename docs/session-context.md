# One session context and URL rule (U04)

`app/session-context.js` is the full compatibility contract for Codefield
surfaces. It is data-only: no DOM access, no network, no storage side effects
outside the explicit read and write helpers.

The wired start → Learn → Practice → Playground flow uses the narrow
`app/flow-context.js` core instead. It keeps only `file`, `language`, `lesson`,
and `problem`, plus page `mode` links, and uses the same version-1 session key
while keeping other stored fields intact. `app/resume.js` and
`app/next-step.js` use it, so the Playground flow does not load full
`session-context.js`. U02 capability lookup in `next-step.js` still loads
`runtime-registry.js`; the Learn hub still loads the full contract. The full
contract below stays for the Learn hub (`learn-hub.js`) and the frozen
assistant/lab contracts; other pages do not import it yet. Both the flow core
and the full contract share URL and route normalization in
`app/context-route.js`.

## Context fields

| Field | Meaning | URL parameter |
| --- | --- | --- |
| `project` | Workspace project ID | `project` |
| `file` | File ID or readable file path | `file` |
| `language` | Language ID | `language` |
| `runtime` | Runtime ID from the runtime registry | `runtime` |
| `lesson` | Learn lesson ID | `lesson` |
| `problem` | Practice problem slug | `p` (also accepts `problem`) |
| `view` | View name on the current surface, such as `code` or `problem` | `mode` (also accepts `view`) |

`problem` and `view` keep the URL names that existing links use. The canonical
short name wins when a link has both. No other parameter name is part of the
context. The legacy Learn links `course=python`, `course=rust`, and
`course=go` count as `language` when the link has no `language` parameter.
Extra parameters such as `path`, `trail`, `journey`, or `variant` are kept
when a link is built from a base URL.

A parameter with an empty value clears that field for this page. It does not
fall through to the saved session or the default. For example,
`?file=&language=` starts a blank file and language context on purpose.

## Read rule

For each field, read the first source that names a value:

1. URL
2. Saved tab session (`sessionStorage`, key `codefield.session.context.v1`)
3. Route defaults

`runtime` is derived from `language` when the language has one runtime and no
matching runtime is named. Shared links omit `runtime` when it matches the
language. A saved runtime for an older language is ignored when a URL names a
new language. A URL runtime that does not match the URL language is a recovery
issue. A surface can pass `checks.runtime` to accept its own runtime IDs, such
as `local`; the check then decides which runtimes are valid.

If a source names a value and the value is bad or missing, do not fall through
to a lower source. Keep the other fields, leave that field empty, and return a
recovery issue with a plain message and a next step. A missing file link never
silently becomes the last saved file.

Route defaults now cover only the wired routes: Playground (`index.html`),
Learn (`learn.html`), and Practice (`problems-v2.html`). A surface can pass its
own `defaults`. Defaults for unwired routes were removed; those pages do not
load this contract yet.

## API

### Wired flow core

The wired flow uses the smaller API:

```js
import {
  FLOW_CONTEXT_FIELDS,
  FLOW_CONTEXT_STORAGE_KEY,
  flowHref,
  normalizeFlowContext,
  parseFlowContext,
  rememberFlowContext,
  resolveFlowContext
} from './flow-context.js';
```

- `parseFlowContext(href)` reads only `file`, `language`, `lesson`, and `p`
  (`problem` alias) from a link and returns `{route, context, cleared, extra}`.
- `resolveFlowContext({href, route, saved, storage, defaults})` reads URL,
  saved session, then defaults. It returns `{route, context, sources}` and no
  recovery issues.
- `flowHref(route, context, {base, overrides, hash})` builds a link with those
  four fields plus `mode` from the route default or `overrides.view`. It keeps
  non-context base extras and drops stale `project`, `runtime`, and `view`.
- `rememberFlowContext(storage, patch)` saves named flow fields under the shared
  version-1 key while keeping other stored fields intact.
- `normalizeFlowContext(value)` copies only the four flow fields.

### Full compatibility contract

```js
import {
  contextHref,
  readSavedContext,
  rememberContext,
  resolveContext
} from './session-context.js';

const resolved = resolveContext({
  href: location.href,
  storage: sessionStorage,
  checks: {
    file: id => Boolean(findEntry(library, id) || findByPath(library, id)),
    project: id => Boolean(projectById(id)),
    lesson: id => Boolean(lessonById(id)),
    problem: slug => Boolean(problemBySlug(slug))
  }
});

if (resolved.needsRecovery) {
  // Show resolved.recovery messages with a way out, for example Open Files
  // or Open Learn. Do not drop the fields that did resolve.
}

rememberContext(sessionStorage, resolved.context);

const practiceLink = contextHref('problems-v2.html', resolved.context, {
  base: location.href,
  overrides: { view: 'problem', problem: 'two-sum' }
});
```

- `parseUrlContext(href)` reads only the URL and returns `{context, cleared, route, extra}`.
- `resolveContext({href, route, saved, storage, defaults, checks})` returns
  `{route, context, sources, issues, needsRecovery, recovery, extra}`.
- `contextHref(route, context, {base, overrides, hash})` builds a link for
  another page. With `base`, non-context parameters are kept. `view` belongs
  to the target page: an explicit override wins, else the target route default
  view is used, else the source view is kept. Pass `{view: ''}` to omit it.
- `readSavedContext(storage)` and `rememberContext(storage, patch)` manage the
  per-tab saved session. `readSavedContext()` with no argument reads
  `sessionStorage` and returns `null` when storage is blocked or absent.

## Recovery shape

Each issue has:

- `field`: the context field.
- `value`: the bad value that was not used.
- `source`: `url`, `session`, or `default`.
- `code`: `invalid`, `missing`, or `mismatch`.
- `message`: what happened, in plain text.
- `nextStep`: one action that opens a way out.

Examples:

- A deleted file in a link: "The link points to a file that was not found.
  Open Files to pick a file. Other context is kept."
- A deleted lesson in the saved session: "The saved session points to a lesson
  that was not found. Open Learn to pick a lesson. Other context is kept."
- A runtime that does not match the language: "The link asks for runtime ruby,
  but language python uses runtime python. Remove runtime from the link, or
  choose the matching runtime."

## Handoff path

Playground → Learn → Practice → Playground carries `file`, `language`,
`lesson`, and `problem` through `flow-context.js`, with `mode` on links for the
page stage. The full compatibility contract still carries `project` and
`runtime` for the Learn hub and frozen assistant/lab contracts. A Learn →
Practice link adds `lesson`, `problem`, and `view=problem` (URL
`mode=problem`). A Practice → Playground link uses the Playground default
`view=code` and keeps the rest. Refresh reads the same URL and saved session.
Back restores the earlier URL with the same file and language; fields that
earlier URL does not name can come from the newer saved session. A shared URL
restores the same context in a fresh tab with no saved session.

`file` accepts a workspace file ID or a readable path such as `folder/notes.md`.
The check example above matches the Files lookup (`findEntry` or `findByPath`).
A workspace file name may contain `:`, `?`, or `*`; those characters are valid
in a context file value and are encoded by the URL builder.

## Status

The U04 split is in place: the wired Playground start/Continue flow uses
`app/flow-context.js` with four fields, and `app/resume.js` no longer loads the
full session-context module. U02 capability lookup in `next-step.js` still
loads `runtime-registry.js`. `app/session-context.js` remains the full
compatibility contract for Learn (`learn-hub.js`) and the frozen assistant/lab
contracts; those frozen surfaces are not wired to this layer yet. Other pages
still read URL fields directly and do not import either module yet. This is an
internal trim: the wired Playground flow loads less code, but the full
compatibility contract stays for Learn and frozen contracts, so total U04
source is still larger than before the split (three files instead of one);
this is not a completed U04 simplification. The tests cover the
full compatibility contract, the narrow flow core, real lesson catalog and
workspace library checks, and a simulated Playground → Learn → Practice →
Playground path. The built-app browser gate covers the wired flow (6/6 steps,
35 checks); it does not exercise every compatibility helper.
