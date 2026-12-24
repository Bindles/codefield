# Editor paint and tokenizer fallback (VIEW01)

## Result

Visible code now matches the draft across Playground, Learn and Practice at
390x844 and 1440x900: before focus, while typing, after blur, after resize and
during long-document typing. A forced tokenizer failure switches the editor to
readable plain text in the same frame, keeps the draft editable and clears
stale highlight markup.

## Before and after

Before this slice, normal painting already matched in the three surfaces, but
four edge cases could hide code or leave stale state:

- **First-frame blank on layer switch.** Route CSS applies a reduced-motion
  `transition-duration` with the default `all` property. Switching into
  `.code-editor--typing` (long documents) or `.code-editor--plain` (tokenizer
  failure) hid the highlight layer while the textarea colour was still
  transitioning from `transparent`, so the first computed frame could be
  invisible.
- **Stale highlight markup after failure.** `src/editor.js` reset its row cache
  on a tokenizer error but did not clear the `.code-highlight` children. CSS
  hid the layer, yet old nodes and text stayed in the DOM.
- **Lossy tokenizer output was trusted.** A tokenizer that dropped, added or
  returned non-string text could paint code that differed from the draft.
- **Incomplete resize and blur refresh.** Overlay metrics refreshed on window
  resize only, not on container resize; blur did not flush a pending animation
  frame; selection-end changes alone could skip a scheduled repaint.

After:

- `src/editor.js` exports `tokenizeForDisplay(source, tokenize)`. It rejects a
  missing tokenizer, thrown errors, malformed tokens and any token stream whose
  text does not rebuild the source exactly. The render catch clears the
  highlight children, resets caches and adds `code-editor--plain`.
- `src/editor.css` disables transitions on `.code-input` and `.code-highlight`,
  raises the plain/typing input selector above route transparency rules
  (`html body ...`), keeps the text colour and fill readable, and hides the
  highlight layer with both `display: none` and `visibility: hidden`.
- A `ResizeObserver` refreshes overlay metrics for container resizes. Blur
  flushes a pending repaint, and the scheduled repaint compares `selectionEnd`
  as well as value and caret.

`app/playground-phone.css`, `app/execution-scene.js` and
`app/execution-scene.css` were already correct for this acceptance and were not
edited.

## Reproduction

Start the app dev server, then run from the repository root:

```bash
node --test tests/view01-editor.test.js tests/editor-paint.test.js tests/editor-error-lines.test.js tests/editor-replace.test.js tests/lazy-tokenizers.test.js
node tools/editor-paint-check.mjs http://127.0.0.1:8766
```

The browser tool accepts another base URL as its first argument or through
`CODEFIELD_URL`. It opens fresh Edge/Chrome profiles per viewport (from
`tools/lib/browser-session.mjs`) and fails on any assertion or runtime console
exception.

## What the browser check covers

For each viewport (390x844 and 1440x900) and surface:

1. **Playground first paint.** Blocks `*route-index*.bundle.js*`, verifies the
   static `[data-static-editor]` textarea is visible, non-empty and not
   transparent before hydration, then unblocks and loads the live page.
2. **First mount.** Waits for the editor and checks the highlight is visible,
   the textarea is transparent, typography/padding/border metrics match, and
   the visible text equals the draft before any focus.
3. **Typing.** Focuses the textarea, appends quotes, angle brackets, an
   ampersand, newlines and arithmetic, and checks the draft and visible code
   still match while focused.
4. **Blur.** Blurs the editor and checks the same draft and visible match.
5. **Resize.** Resizes to the opposite viewport, checks visibility and match,
   then resizes back and checks again.
6. **Long typing.** Replaces the draft with 110 lines (over 5000 characters) to
   trigger `.code-editor--typing`, verifies the readable plain layer during the
   burst, then verifies the restored highlight and blurred state.
7. **Forced tokenizer failure.** The tool loads the live `/src/editor.js` and
   `/src/editor.css` into the surface container (so page-level CSS rules still
   compete). The harness tokenizer paints once, then throws. It checks the
   *immediate* same-task computed colour/fill are not transparent, the highlight
   is `display:none`/`visibility:hidden`, stale highlight text is gone, the
   draft is kept, typing and blur keep plain text readable, resizing to the
   other width keeps it readable, and a later successful tokenizer pass
   restores the highlight.
8. **Blocked lazy tokenizer (Playground).** Blocks
   `*src/languages/python.js*`, mounts an editor with the live `python`
   tokenizer, and checks the draft remains visible and matches the fallback
   highlight text.
9. **Console errors.** Asserts no `Runtime.exceptionThrown` events for each
   surface.

Observed final run (Edge headless, dev server at `http://127.0.0.1:8766`):

```text
✓ phone playground: first paint, typing, blur, resize, long typing, forced failure and blocked lazy tokenizer passed
✓ phone learn: first paint, typing, blur, resize, long typing and forced failure passed
✓ phone practice: first paint, typing, blur, resize, long typing and forced failure passed
✓ desktop playground: first paint, typing, blur, resize, long typing, forced failure and blocked lazy tokenizer passed
✓ desktop learn: first paint, typing, blur, resize, long typing and forced failure passed
✓ desktop practice: first paint, typing, blur, resize, long typing and forced failure passed
Editor paint checks passed: 2 viewports × 3 surfaces.
```

The focused unit suite passed 25/25 tests, including four new
`tests/view01-editor.test.js` tests for exact-token validation, thrown
tokenizer failure, lossy/malformed streams and escaped plain fallback rows.

## Limitations

- After the one full integration build (`npm run build`, 30 route entries),
  `node tools/editor-paint-check.mjs http://127.0.0.1:8766` exited 0 on the
  built route bundles (2 viewports x 3 surfaces). Combined focused test suite:
  25/25 pass, exit 0. Forced failure still uses the live `/src/...` harness so
  page-level CSS competes; this is not a physical-device test.
- The browser check is headless Edge on Windows; it checks computed styles and
  DOM text rather than a human visual review.
- Forced-colors mode and high-contrast OS themes were not emulated.
- The blocked lazy tokenizer test uses the live source module URL. Production
  hashed chunks were not individually blocked.
- Other editor consumers (Voice, Studio, Notebook, Book lab) were not checked
  as part of this card.

## Rollback

Revert `src/editor.js`, `src/editor.css`, `tools/editor-paint-check.mjs`,
`tests/view01-editor.test.js` and this document. No data, storage schema or
route configuration changed.
