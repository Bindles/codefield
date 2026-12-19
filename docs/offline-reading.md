# Offline reading in the Language Reference (DOC11)

`app/reference-cache.js` keeps a bounded snapshot of official reference pages
that were viewed while online. The Language Reference uses that snapshot when
the browser is offline or the local reader is unavailable.

## What is saved

Each entry stores:

| Field | Meaning |
| --- | --- |
| `url` | Canonical page URL without a hash |
| `language` | Runtime id (`ruby`, `python`, `javascript`, …) |
| `title` | Page heading at view time |
| `text` | Bounded readable text extracted from the loaded page |
| `version` / `referenceVersion` | Language reference version (from `REFERENCE_VERSIONS`) |
| `viewedAt` / `viewedAtMs` | When the page was last viewed online |
| `bytes` | UTF-8 byte length of the saved text |

Storage uses `codefield.reference.snapshots.v1` in local storage. The cache
keeps at most 12 pages and 24,000 text characters per page, evicting the oldest
viewed pages first. A full or blocked storage falls back to an in-memory cache
for the current page. Scripts, styles, navigation and hidden decoration are
skipped when text is extracted.

## Online flow

When an official page loads through the reader, `wireFrame()` extracts its
readable text and saves it with the language's reference version and the
current view time. Reading a page again refreshes its view time and text.

## Offline flow

- **Previously viewed page:** the reader shows a clean, script-free snapshot
  in the sandboxed iframe. A banner names the page, reference version and
  freshness (`viewed 2 hours ago`, or `stale · viewed 8 days ago` when older
  than 7 days). The badge reads `offline snapshot` and the toolbar offers
  **Open original** and **Retry connection**.
- **Uncached page:** the reader shows a recovery panel: *This page is not saved
  offline.* It offers **Retry connection** and **Open original** instead of an
  empty reader.
- **Reconnect:** the `online` event clears the offline state and retries the
  current page. While still offline, Retry stays honest and does not clear the
  recovery panel.
- **Manual field guides** (method index, core guide, Rust Atlas) stay local and
  do not need a snapshot.

## Checks

- `node --test tests/reference-cache.test.js` covers URL normalization, text
  bounds, eviction, damaged/quota storage, freshness and stale labels, readable
  text extraction, HTML escaping and snapshot metadata.
- `node tools/reference-cache-check.mjs http://127.0.0.1:8765` (after
  `npm run build`) opens the Language Reference, seeds fresh and stale viewed
  pages, turns the browser network offline, verifies the saved snapshot with
  version and freshness, verifies stale marking, verifies uncached recovery
  and retry, and checks zero console errors. Evidence is written to
  `.cache/qa/reference-cache.json`. The browser check seeds snapshots through
  `app/reference-cache.js`; the online save path is the same `save()` call made
  by `wireFrame()` after a live page loads.

## Limits

Snapshots preserve readable text, not the original page styling or interactive
widgets. Freshness is based on the local view time, not a server check; the
banner tells the learner to retry when online for a newer page. Live checking
of all external pages and live site changes remain part of the reference
audit tool (DOC09), which can be run manually or from a CI schedule.
