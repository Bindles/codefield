# Codefield 0.6.2-alpha — cockpit notes

This release is about the moment after the code runs. The workspace had the features; this pass made the run, the method explorer, and the surrounding controls agree.

## 12 December update

- **Learn first paint.** `app/learn.html` carries a generated conditional `modulepreload` map for the saved path, the Rust entry point, and the full pack graph. An early inline preload script chooses the track from the URL and saved state; `app/learn-initial.js` applies the same rule to the first lesson. A focused browser test opens Rust Learn at 1440×900 and 320×568 and fails above 1,000 ms.
- **Local account sync.** On the local server, a one-time email code signs in and syncs Playground drafts and named versions. Saves always write to the browser first; a per-item queue retries after an offline session. Signing out keeps the local copy, and a browser with another account's sync data pauses instead of uploading it. The public site is static and has no account service.
- **Program Board.** `app/program-board.html` attaches up to eight pure scripts to one source value, runs each step on every edit, stops on a failed guard, and copies the pipeline as pseudocode. Four presets cover request, order state, number branch, and retry. The model and code renderer are tested without a browser.
- **Compact errors.** Run failures render as one card with the code, a line and column that jump to the editor, the source line, and one short help line. The full diagnostic stays under a disclosure.
- **Phone workspace.** The Playground keeps a 60/40 editor/result split from 360 to 699 px. The live result is the default, a Live / Methods switch opens the explorer, code is 14 px at 430 px and below, and the compact gutter keeps three-digit line numbers inside the code column. The small-phone acceptance cards pass 28/28 and 29/29, the focused focus/layout probe passes 133/133, and the full layout matrix stays at 1,261/1,261. Safe-area and soft-keyboard work remains queued.
- **iPhone install.** On first open, a banner says **Install Codefield**. **Add** opens the Safari steps: Share → Add to Home Screen. **Not now** snoozes it for 30 days; the More menu keeps **Add to Home Screen** as the fallback and gives screen readers an “Install available” label. iOS Chrome, Firefox, and Edge get a **Use Safari** path with **Copy link**. The banner is hidden in standalone mode. Checked in Edge with an iPhone user agent at 390×844: the banner mounted automatically, had 44 px controls, no horizontal overflow, worked on Learn and Practice, persisted dismissal, and returned focus to More. A physical-iPhone check is still open.

## Playground

- The method explorer now stays on the receiver while completion is open. Typing `word.ch` keeps `String` methods visible and centers `chars` in the list.
- Accepting `chars` keeps the reader on `String#chars`, even though the result is an `Array`.
- Auto-run maps simple programs, not only loops and branches. `word.chars` gets a real Run Atlas.
- The Run Atlas and Live Result follow the same trace step instead of restarting at step zero.
- Short Atlas bands show a compact value line, or the value in the step header, instead of the false “No local values” note.
- The desktop code tools stay on one row. The full Download label remains on wide screens; narrower desktops use a compact icon.
- The desktop cockpit is taller. The editor and Code insights share the left column; Methods and Live Result run longer beside them. The full Run Atlas now snaps into the Live Result column, hidden behind an Auto-run / Run switch until the learner asks for it or starts a run. A successful run returns to Auto-run; a failed run keeps Run Output in front.
- The floating Brain pill no longer covers the Atlas on short desktop screens; Brain stays in the header.

## Learning and practice

- The live result, method path, and parent path keep the same step and owner through a run.
- The same fixes apply at 1440, 1366, 1024, and 390 widths. Medium and phone layouts keep their own structure.

## Method explorer proof

- The cockpit, six-row shortlist, method detail, browse-all modal, 900 px frame, 780 px frame, and 390 px phone sheet are captured in [the visual matrix](./method-visual-matrix.md).
- The five-width browser contract is in `tools/method-explorer-check.mjs`; it passes at 1440, 900, and 780, and the 390 px Browse-all dialog step remains open. The render budget is in `tools/method-render-budget.mjs`.
- The matrix is partial: a long-description state, the build hash, and reviewer sign-off remain open in `VISUAL-01`. Phone touch and screen-reader proof for the sheet is still open; the screenshots do not claim it.

## Hosting and performance

- The 15 pages that loaded the 37.8 KB workspace palette now load it only when Appearance or a saved light/custom theme needs it.
- The Playground loads its language runtime on the first editor keydown, editor focus, or Run, not on page paint.
- The Python reference worker releases its VM after a quiet minute, including after a failed lookup.
- The service worker registers after first paint and an idle window, and keeps the palette ready for offline Appearance.
- The production site adds `/robots.txt`, `/sitemap.xml`, and preview `noindex`.
- Content-hashed route bundles receive one-year immutable caching.
- HTML revalidates, so a new deploy is visible.
- The UI history gallery lazy-loads seven full-size captures with intrinsic dimensions.

Measurements and limits are in [the performance notes](./performance-notes.md).

## Checks (12 December update)

- Release gate: **100/100 READY**, exit 0.
- iPhone install: automatic banner at 390×844, 44 px controls, no horizontal overflow, 30-day snooze, More fallback, and Learn/Practice fit; a physical iPhone remains open.
- Layout matrix: **1,261/1,261** checks pass across 20 surfaces and five widths.
- Gate tests: **1,069 pass, 0 fail, 4 skipped**.
- UI history checks: **8/8**.
- Learn CLS: **0.053**.
- Normal 1440 measurements: default Learn loader clears in **359 ms** with **388 ms LCP**; arrays and loops **388 / 424 ms**; Rust **420 / 444 ms**.
- Throttled 150 ms / 1.2 Mbps: the selected pack starts at **174 ms** with the preload and **1,298 ms** without it. The loader clears at **1,491 ms** against **1,934 ms** with a saved Rust lesson, and **1,519 ms** against **1,944 ms** on the Rust URL.
- Result tabs: **35/35** checks pass at 1440, 1024, 780, 390, and 320.
- Motion mode: **22/22** checks pass at 1440 and 390.
- Method explorer: the browser contract passes at 1440, 900, and 780; the 390 px Browse-all dialog step remains open. The 100-row render budget passes; the seven captured states are in [the visual matrix](./method-visual-matrix.md).

These results are from local headless browsers. They do not prove real-phone, screen-reader, or security behavior; PWA install is checked in emulation only.

## Try it

<https://codefield-gz63gc.freebuff.site/app/> · [Program Board](https://codefield-gz63gc.freebuff.site/app/program-board) · [Launch story](../app/blog.html) · [Creation process](./creation-process.md)
