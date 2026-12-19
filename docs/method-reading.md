# Method reading modes (DOC08)

A method can be read at three depths without leaving its place:

| Mode | What it shows | Source handling |
|---|---|---|
| Summary | The short description and recorded source | External source links are marked |
| Examples | The runnable example or examples | Each external example source is marked |
| Reference | Signature, arguments, returns, mutation, errors, related methods, version, checked date and topic | Primary and topic links are marked as external |

`app/method-reading.js` is the single pure builder (`READING_MODES`,
`readingView`, `readingModeLabel`, `isExternalSource`). It returns the summary,
examples and reference blocks together, along with `topic`, `retainedTopic`,
`externalLinks` and `markExternalSources`. Passing a topic through every mode
keeps the reader on the same topic context.

## Surfaces

- **Playground method dock**: `renderMethodRecord()` adds Summary, Examples
  and Reference buttons and one text view. Clicking a mode updates the view in
  place. The record keeps its existing summary fields and validation line.
- **Language Reference method index**: each row adds the same three buttons
  and an in-place reading view plus an external source link. Switching mode
  does not navigate, so the row's method, topic and scroll position stay put.
  The existing **Open full topic** link continues to push a history entry.

## Checks

- `node --test tests/method-reading.test.js tests/method-record.test.js`
- Browser check: open `language-reference.html?language=ruby&doc=codefield%3A%2F%2Fmethods&method=upcase&type=String`, switch Summary, Examples and Reference in place, confirm the topic link and method row stay unchanged, and open the official source in the same row.
