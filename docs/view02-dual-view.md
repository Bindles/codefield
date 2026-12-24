# VIEW02 · Protect the dual view at phone widths

Status: implemented and verified on the integrated build. Browser check:
373 checks, 0 failed across 9 widths × 3 surfaces plus 2 compact keyboard
viewports.

## Scope

VIEW02 keeps code, results and the important controls visible together on
phone, tablet, desktop and landscape layouts. It also protects the layout when
the soft keyboard reduces the visual viewport.

Changed files:

- `app/studio-layout.js` — publishes `--cf-vv-height`, `cf-compact-viewport`
  and `data-cf-viewport` from `window.visualViewport` and resize events.
  Compact mode starts when the visual viewport is 520 px high or less, or when
  the visual viewport loses more than 120 px to an overlay at 1024 px wide or
  less. No scroll calls or focus changes are added.
- `app/playground-phone.css` — compact keyboard and short-landscape Playground
  layout: editor and runner stay side by side in a 3:2 grid, the shared dock
  becomes a 32px strip, and the output keeps a usable minimum height. Existing
  side-by-side phone split rules are kept.
- `app/playground-cockpit.css` — Learn split and compact layout, plus Practice
  phone touch pad (Undo) and compact dual-pane layout. Learn keeps the code
  editor and learning output visible at 760 px and wider and in compact mode.
  Practice exposes the touch pad at phone widths and keeps editor and results
  side by side in compact mode.
- `tests/view02-dual-view.test.js` — 4 static contract tests for the CSS
  blocks and viewport monitor.
- `tools/view02-dual-view-check.mjs` — fresh-profile browser check.
- `docs/view02-dual-view.md` — this document.

## Matrix and checks

The browser check uses a fresh headless Edge/Chrome profile and clears local
storage before each surface. It covers Playground, Learn and Practice at:

| Width × height | Kind |
| --- | --- |
| 320×844 | small phone |
| 360×800 | Android phone |
| 390×844 | phone |
| 430×932 | large phone |
| 600×900 | large phone / small tablet |
| 768×1024 | tablet |
| 1024×768 | tablet landscape |
| 1440×900 | desktop |
| 844×390 | phone landscape |

For each surface and width the check asserts:

- no horizontal page overflow;
- the code editor `.code-input` is visible and hit-testing at its center does
  not return an overlay;
- the result element (`#live-preview-output` / `#output` in Playground,
  `.learning-output` / `.checkpoint-result` in Learn, the Practice result pane)
  is visible in the viewport and not covered;
- Run is visible, inside the viewport and not covered;
- Undo is visible and not covered where the surface exposes it (Playground and
  Practice phone pad at 759 px and below, and whenever an Undo control exists);
- Methods control and every visible method/result/lesson tab are visible and
  not covered.

Keyboard viewports are simulated by focusing the code editor, then shrinking
the viewport height with `Emulation.setDeviceMetricsOverride`:

- 390×844 → 390×420 (phone keyboard)
- 844×390 → 844×260 (landscape keyboard)

For each surface and compact viewport the check asserts compact mode is
active, `--cf-vv-height` matches the new viewport height, code and results
remain visible and uncovered, Run/Methods/tabs remain reachable, and Undo is
reachable where the surface exposes it.

Phone interaction checks at 390×844:

- Playground: Run executes `puts 6 * 7`, shows `42`, accepts typing, Undo
  restores the previous text, Methods is visible and uncovered.
- Learn: Run & check shows observed output, Lesson and Code tabs are visible
  and uncovered.
- Practice: Two Sum runs examples and produces a result, the phone pad exposes
  Undo, Undo restores the previous text, Methods is visible and uncovered.

## Results

Final integrated run after the one full route build (`npm run build`, 30 route
entries):

```text
node --test tests/view02-dual-view.test.js tests/workspace-frame.test.js tests/workspace-polish.test.js tests/editor-paint.test.js
# 4 new contract tests + existing suites pass; exit 0

node tools/view02-dual-view-check.mjs http://127.0.0.1:8766
# Dual view check finished: 373 checks, 0 failed, 9 widths x 3 surfaces + 2 compact viewports.
# exit 0
```

## Limits

- Headless Edge with CDP emulation, not a physical phone or real OS keyboard.
  The keyboard case shrinks the viewport; it does not open an Android/iOS IME.
- The Playground touch pad mounts only when `(max-width: 759px)` or
  `(pointer: coarse) and (max-width: 1024px)` matches. In the desktop-pointer
  emulation used here, 844×390 landscape has no Undo control; the check
  requires Undo only when the surface exposes it. Real coarse-pointer landscape
  devices mount the pad.
- The check verifies that the Methods control is visible and uncovered. It
  does not assert that the method explorer opens for every selected value.
- Forced-colors and screen-reader runs are not part of this card.

## Rollback

Revert the VIEW02 blocks in `app/playground-phone.css` and
`app/playground-cockpit.css`, restore the earlier `app/studio-layout.js`
without the viewport monitor IIFE, and delete:

- `tests/view02-dual-view.test.js`
- `tools/view02-dual-view-check.mjs`
- `docs/view02-dual-view.md`

Then rebuild route assets and rerun `tools/check-workspace-layout.mjs` and
`tools/view02-dual-view-check.mjs`. No storage keys, routes or dependencies
changed.
