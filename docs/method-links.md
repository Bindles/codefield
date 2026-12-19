# Cross-language method links

DOC07 adds one link shape for moving between a method in the workspace and the
full topic in the Language Reference. `app/method-links.js` owns the pure
build/parse functions.

## Query parameters

| Parameter | Meaning |
|---|---|
| `language` | Runtime id from `app/runtime-registry.js` (for example `ruby`) |
| `doc` | Reference page URL or `codefield://methods` |
| `method` | Method name to filter and focus |
| `type` | Receiver type to disambiguate methods with the same name |
| `scroll` | Optional vertical scroll hint in pixels |

`methodReferenceHref({language, type, name, doc})` builds a
`./language-reference.html?...` link. `parseMethodReferenceHref` accepts
relative or absolute links and returns `{language, doc, topic, type, name,
scroll}`. `methodReferenceState` normalizes the same values for the page.

## Flow

1. Open the Language Reference method index with `method` and optional `type`.
   The index filters to that method, opens its type group, marks the row with
   `is-target` and scrolls it into view.
2. Each row has **Open full topic**. It opens the type or module page that owns
   the operation and keeps `method`, `type` and the current scroll position in
   the URL and history state.
3. The language picker changes language `page` while keeping valid history
   entries. Browsing to another page pushes another entry.
4. `popstate` reads the URL parameters and the history `scrollY` value. Back
   restores the language, the method filter, the highlighted row and the
   saved scroll position.

## Validation link

`methodReferenceHref` is also the canonical shape used by the method record.
Rows in the Language Reference that are in the 25-operation validation set show
`Validated · <version> · checked <date> · example <runner>` and expose the
primary URL in `data-primary-url`. The workspace method dock shows the same
line in `renderMethodRecord`. The full dataset and command are in
`docs/method-descriptions.md` and `tools/method-validation.mjs`.

## Checks

- `node --test tests/method-links.test.js tests/method-validation.test.js tests/method-record.test.js`
- `node tools/method-validation.mjs`
- Browser flow: open `./language-reference.html?language=ruby&doc=codefield%3A%2F%2Fmethods&method=upcase&type=String`, open the full topic, change language, open the full method index, then use Back twice.

The browser flow needs the built route and a local server. The pure link
functions and the validation dataset run without a browser.
