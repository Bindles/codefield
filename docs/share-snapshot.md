# Read-only snapshot links (HV02)

Card: **HV02 — Share a read-only visual snapshot.** A copied link restores the
code, the language and the step in a fresh profile, and the shared work cannot
be edited.

Status: delivered on 14 December 2026. The Playground has a **Share** button.
The link opens `app/snapshot.html`, a read-only viewer. Opening a copy in the
Playground is a separate, explicit action.

## Run it

```bash
node --test tests/share-snapshot.test.js
node tools/share-snapshot-check.mjs
```

The browser check needs the app at `http://127.0.0.1:8765`. It writes
`.cache/qa/share-snapshot.json` and exits 1 when a check fails.

## What the link holds

The payload is in the URL hash, so the browser never sends it to a server.
It is a JSON object:

```json
{"v":1,"language":"ruby","code":"def total(nums)…","step":{"index":4,"total":6,"line":3},"at":"2026-12-14T…"}
```

| Field | Meaning |
| --- | --- |
| `v` | Format version. A different value is rejected with a readable message. |
| `language` | One of the 11 offered ids. The viewer shows its label. |
| `code` | The exact editor text. |
| `step` | Optional. The trace step that was on screen: index, total and line. |
| `at` | When the snapshot was made. It is not shown. |

The JSON is compressed with `CompressionStream('deflate-raw')` when the browser
has it, then encoded as base64url. The first character is `d` for deflated and
`p` for plain, so an old link still opens after a format change. The decoder
rejects an unknown version, a missing language, a non-string code, malformed
base64, a broken deflate stream and a payload over 32 KB.

## What the viewer does

- Writes the code into a `<pre>` with `textContent`. No markup is interpreted.
- Shows the language and the step, for example `Ruby · step 5 of 6 · line 3`.
- Has no editable field, runs nothing and writes no storage.
- Offers **Open a copy in Playground**, which stores the payload in
  `sessionStorage` for one navigation, then loads it as a normal draft. That
  copy is editable and local; the original link never changes.
- Offers **Copy embed code** for authors. The snippet is an iframe with
  `?embed=1`; the embed drops the actions and the note, and keeps the code,
  language and step. See [snapshot-embed.md](snapshot-embed.md).

## Measured result

Run on 14 December 2026, Node v26.13.0, headless Microsoft Edge.

| Measure | Value |
| --- | --- |
| Source | 63 characters of Ruby |
| Payload | 183 characters, compressed |
| Checks | 17/17 passed |
| Viewports | 1280×800 and 390×844 |
| Console errors | 0 |
| Step shown | `step 5 of 6 · line 3` |
| Opening a copy | code restored, status `Snapshot opened as a copy` |

The Node suite has 8 tests: compressed and plain round trips, unicode and HTML
text, the version guard, missing fields, the size limit, malformed payloads and
step normalisation.

## Limits

- A step exists only when a trace was on screen. Ruby and JavaScript record
  one; the other languages share the whole program.
- 32 KB is the hard cap. Messaging apps and some chat clients shorten long
  links well before that. The button reports a clear message when the code is
  too large.
- The code is visible to anyone who has the link. Do not share private work.
- A snapshot is a copy at one moment. It does not update when the sender edits.
- Compression support differs by browser. The `p` prefix keeps the format
  readable either way.
- No account is needed, and no analytics are recorded.
