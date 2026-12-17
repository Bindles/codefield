# Untrusted content (SEC03)

Imported content is data, never markup. This card checks the preview surfaces that can show a filename, Markdown, pasted code or book/HTML content, and confirms they cannot run scripts.

## Surfaces checked

| Surface | How it is shown | Guard |
| --- | --- | --- |
| File and folder names (Files tree, Quick Open, tabs, rename dialog) | DOM `textContent` and `createElement` | Names stay plain data in the library and export. No `innerHTML` path. |
| Markdown and pasted code preview (Files `#file-preview-pane`) | `renderMarkdown` from `app/markdown.js` | Raw HTML is escaped first. Only `https://` and `./` or `../` links become anchors. Code spans and fences are escaped. |
| Lesson, method and problem prose | `sanitizeHtml` from `app/sanitize.js` before `innerHTML` | Small tag allowlist. Every tag is rebuilt. Only safe `href` values survive. All other markup is shown as text. |
| Content-pack HTML (`app/content-pack-maker.js`, Learn, Practice) | `sanitizeHtml` | Same allowlist. |
| Book Studio guide and Markdown responses | `renderMarkdown` | Same as Markdown preview. |
| Imported HTML/EPUB books (`app/book-parser.js`) | `DOMParser` document, then text blocks only | `DOMParser` documents have no browsing context: scripts, event handlers and remote resources stay inert. `blocksFromHtml` skips `script`, `style`, `svg`, `math`, `iframe` content and keeps text. |
| Learn sidebar track titles | DOM `textContent` (`headingTitle.textContent = track.title`) | Track titles can come from content packs; they no longer go through `innerHTML`. |
| Book Studio handoff banner (`app/app.js`) | DOM `textContent` | Title, chapter and section are text. The return link accepts only `./book-studio.html...`. |

## Fixes found by this card

1. `app/sanitize.js`: an unclosed allowed tag such as `<p onmouseover="alert(1)"` (no `>`) passed through as raw text. A later chunk could have completed it. Now every `<` that is not part of a rebuilt allowlisted tag is escaped. Rebuilt anchors also escape `<` and `>` inside `href`. NUL characters are stripped first so placeholders cannot be forged.
2. `app/book-parser.js`: importing an HTML file set `<template>.innerHTML` and then appended `template.content` into a `div`. Chrome adopts and runs `<script>` from template content at that point; the hostile-book probe set `window.__xss = 1`. The HTML path now uses `DOMParser().parseFromString(source, 'text/html')`, the same inert path as EPUB, and reads blocks from `parsed.body`. The probe now stays at `0`.
3. `app/learn.js`: the sidebar heading wrote `track.title` through `innerHTML`. It now builds `span` and `em` nodes and sets `textContent`.

## Checks

- `node --test tests/untrusted-content.test.js` — 6 tests pass: attribute and tag stripping, link allowlist, unclosed-tag completion, Markdown escaping and link rules, content-pack text escaping, hostile filename as data, Learn sidebar source guard.
- `node tools/untrusted-content-check.mjs` — 33/33 browser checks pass against `http://127.0.0.1:8765` (edge headless). Evidence: `.cache/security/untrusted-content.json`.
  - Seeded a library file named `<img src=x onerror="window.__xss=…">.md` with hostile Markdown (script, img, iframe, svg, `javascript:` and `data:` links, code span, hostile code fence). Opened Files, Quick Open, the editor and the Preview pane. No active element, event attribute or scripted link was created; raw markup shows as text; the `https://` link opens with `target="_blank"` and `rel="noopener noreferrer"`; `window.__xss` stays unset.
  - Ran 16 hostile HTML fixtures through `sanitizeHtml` and 9 hostile Markdown fixtures through `renderMarkdown` in the live DOM. No `script`/`img`/`svg`/`iframe`/`style`/`math` element, no `on*` attribute, no `javascript:` or `data:` `href`. Five rejected targets became plain `<a>` without `href`. `textOf` returns only text.
  - Imported a hostile HTML book (`<script>`, `onclick`, `<img onerror>`, `<iframe src="javascript:…">`) with `parseBookFile`. Blocks keep `Lesson one` and `print(1)`; the document JSON has no script, handler, iframe or `javascript:` text; `window.__xss` stays `0`.
- Related suites re-run: `book-import`, `book-pack`, `content-pack-editor`, `learning-lab`, `method-inventory`, `offline-knowledge`, `quality-system`, `release-score`, `trust-boundaries`, `untrusted-content` — 105/105 pass.
- `npm run build` — pass; route bundles include the three fixes.

## Limits

- `sanitizeHtml` and `renderMarkdown` are allowlist string builders, not a full HTML parser. Anything they do not recognise is shown as text.
- `blocksFromHtml` also skips `nav`, `header`, `footer` and `noscript` (unchanged).
- Problem-statement fetch (`app/problem-set.js`) parses remote HTML in a `<template>`, removes `script/style/nav/footer/header/noscript/template`, and reads only `textContent`; it never appends the template content to the page.
- The server-side scraped-lesson sanitizer is covered by `trust-boundaries`; this card covers browser previews and imports.
