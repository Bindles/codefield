# Phone polish and native-feel specification

Status: **in progress — small-phone Playground layout and iPhone install guidance shipped; real-iPhone install, safe-area, and soft-keyboard proof remain open**  
Applies to: Codefield 0.6.2-alpha and later  
Owner: Shell (accountable), with surface owners  
Related: [Layout master plan](./layout-master-plan.md) · [Mobile voice delivery backlog](./mobile-voice-delivery-backlog.md) · [UI history](./ui-history.md)

**Single source of truth:** §2 defines every normative phone rule by ID. §12 defines the tickets and one unique proof per ticket. Sections 5–11 describe composition, implementation, or measurement; they refer to rule IDs and do not add a second threshold. If a ticket and a rule disagree, §2 wins. If a proof command and a ticket disagree, §12 wins.

**P0 order:** §12.1 is the only P0 order. P0-00 builds the audit harness. P0-05 and P0-01 can then run in parallel. P0-02 and P0-03 follow P0-05. P0-06 follows P0-01 and P0-03. P0-07 (the visible split method explorer) follows P0-02. P0-04 is the final sweep because it can pass only after every surface is stable. No P0 ticket depends on a P1 or P2 ticket.

## 1. Goal

Make Codefield feel finished on a phone, not like a desktop page that became narrow.

A learner must be able to do the full loop on a phone without pinch-zoom, sideways page scroll, lost controls, or a hidden editor:

1. Open Playground.
2. Read and edit code.
3. Run it.
4. See output and live values.
5. Open X-Ray or Terminal.
6. Switch to Practice or Learn and keep the same quality.

The same rules apply at every size: small phone, large phone, landscape, tablet split view, and desktop.

**Nativeity** in this document means the feel and behavior people expect from an installed phone app: a real icon, a standalone window, safe areas, a status bar that matches the app, a back gesture that closes the top sheet first, smooth touch, a keyboard that does not cover the work, offline shell, share, and optional haptics.

This document is the acceptance contract. It does not claim that these items are implemented.

## 2. What “kicking ass” means

These are pass/fail numbers, not aspirations.

| Rule | Area | Pass/fail target |
| --- | --- | --- |
| `PHONE-WIDTH` | Page width | No horizontal page scroll at 320, 360, 375, 390, 393, 412, 430, 600, 768, 820, 844 landscape, 932 landscape, 1024, 1200, 1440, and 1512 px. |
| `PHONE-CHROME` | Phone chrome | A 44 px top bar. A 56 px bottom tab bar plus safe insets. Content sits between them. Portrait Playground has a sticky Run bar above the tab bar. |
| `PHONE-TOUCH` | Target size | Every control is a primary target by default and has an effective hit box of at least 44 × 44 CSS px. A control may opt into the dense class with `data-phone-target="dense"`; it may be 36 × 36 only when its own box or a wrapper/pseudo-element provides a 44 × 44 effective box without overlap. The audit measures that effective box. Only inline prose links and visual dots marked `aria-hidden="true"` are exempt. The X-Ray value name and map row are the targets. |
| `PHONE-GAP` | Target gaps | At least 8 px between unrelated tap targets. |
| `PHONE-EDITOR` | Editor height | At least 280 px in portrait Playground; at least 240 px in Practice and Learn. Never 0 px, including landscape. |
| `PHONE-CARET` | Visible code | The caret line stays visible when the keyboard opens. The Run control stays reachable. |
| `PHONE-TEXT` | Text | Reading text and code lines are at least 13 px. Inputs and selects are at least 16 px on phones so iOS does not auto-zoom. |
| `PHONE-TEXTSCALE` | Text scaling | Layout works at 200% text size without lost controls or horizontal page scroll. |
| `PHONE-SAFE` | Safe areas | Top, bottom, left, and right insets are respected in standalone mode and on notched phones. |
| `PHONE-KEYBOARD` | Soft keyboard | No fixed `100vh` trap. The shell follows the visual viewport. The active field and its action stay above the keyboard. |
| `PHONE-ORIENT` | Orientation | Rotate without a reload and without overlap. Caret, selection, and scroll position survive. |
| `PHONE-SCROLL` | Scroll ownership | One clear vertical scroller per pane. No nested same-axis scroll trap. Page bottom is reachable. |
| `PHONE-METHODS` | Method explorer | The method explorer is always visible on every phone size. The list and the selected method preview are a split panel, never one long list. Below 600 px the list scrolls above and the compact preview stays 96–140 px tall; it is never hidden. |
| `PHONE-TABS` | Honest views | Every Code Insights view is reachable through a visible affordance. A sideways tab row must show an edge fade or an arrow, or use a View picker. No tab is hidden without an affordance. The Practice statement may be a Study tab; that tab must open the statement and give it a non-zero size. |
| `PHONE-OFFLINE` | Offline | The app shell opens offline. Playground drafts and local JavaScript, Python, and Ruby runs still work. Remote compilers say they are offline. |
| `PHONE-INSTALL` | Install | The app installs from Android Chrome and iOS Safari 16.4 or newer, with icon, name, theme, start URL, standalone display, and a splash screen. |
| `PHONE-PERF` | Performance | Cold phone load: LCP at or below 2.5 s on a Moto G Power (2022) class device over Fast 3G. CLS below 0.1. INP below 200 ms. No long task above 200 ms during a 5-minute edit and run loop with 20 runs and 10 tab switches. X-Ray and Insights update at most once per 180 ms. |
| `PHONE-MEMORY` | Memory | No steady growth after 20 minutes of edit, run, and tab switching. Keep the persistent JavaScript worker; cap it and recycle it after 10 minutes idle or a failed run. |
| `PHONE-A11Y` | Accessibility | VoiceOver and TalkBack can reach every action. Focus is never lost after a view change. Live status is announced once. |
| `PHONE-ERRORS` | Errors | No uncaught console error on any checked phone route. |

## 3. Measured baseline

Run on 2026-12-10 with:

```bash
node tools/layout-audit.js http://127.0.0.1:8765 \
  --widths=320x568,360x800,390x844,430x932,844x390 \
  --routes=playground,practice,learn,leetcode
```

Result: **338 of 370 checks pass; 32 fail.**

The run used a narrow desktop emulation (`mobile: false`). It did not test a real touch stack, a soft keyboard, safe-area insets, or a real device. Treat these numbers as a floor, not the full phone result.

| Size | What fails today |
| --- | --- |
| 320×568 | Playground Code Insights tab rail is 651 px wide inside a 294 px box. X-Ray rows and dots are 16–17 px. Practice code pane is 294 × 38 px and its editor is clipped by 44 px. LeetCode page is 339 px wide in a 320 px viewport. Learn editor is covered by the mobile tab bar. |
| 360×800 | Code Insights tab rail is 651 px in 334 px. X-Ray targets are 16–17 px. Practice editor is clipped by 43 px. |
| 390×844 | Code Insights tab rail is 651 px in 364 px. X-Ray targets are 16–17 px. Practice editor is clipped by 29 px. |
| 430×932 | Code Insights tab rail is 651 px in 404 px. X-Ray targets are 16–17 px. |
| 844×390 landscape | Playground editor is covered by the X-Ray track. A panel has 367 px of unreachable clipped content. Practice editor has 0 px height and the result rail is clipped. |

Current foundation that helps:

- `dvh` units are used in several places.
- The terminal already respects the bottom safe area.
- The phone Playground already keeps the editor, Code Insights, and the method/live pair in one column.
- The theme is dark and the theme color is declared.

Current gaps that block native feel:

- `app/index.html` already uses `viewport-fit=cover` and `interactive-widget=resizes-content`; every route must be checked for the same head contract.
- The manifest has maskable icons, an Apple 180 px icon, and phone screenshots. `app/pwa.js` now shows an iPhone Add to Home Screen banner and a permanent More fallback; install and standalone behavior are checked in emulation, while a real-device install and offline behavior remain open.
- The main header can wrap to two rows under 760 px.
- Several phone controls are intentionally 16–34 px, below a safe finger size.
- `app/mobile-pad.js` and `app/language-reference.js` already listen to `visualViewport`. The shared shell, editor, and Playground do not use it to keep the caret and Run above the keyboard.
- The service worker shell exists, but offline reload and local-run behavior need real tests.
- The layout audit does not emulate touch, device pixel ratio, safe areas, or a phone user agent.

## 4. Scope

### In scope

- Playground, Code Insights, X-Ray, Terminal, Run output, and live result.
- Practice, Learn, Books, Language Reference, UI History, and shared dialogs.
- Shared header, navigation, More menu, sheets, toasts, and install flow.
- PWA install, standalone shell, offline shell, back behavior, share, files, haptics, and update flow.
- Automated phone checks and a real-device test record.

### Out of scope for this pass

- A native App Store or Play Store build. The PWA is the phone delivery path.
- A full offline compiler for Rust, C, C++, C#, Java, Crystal, or Elixir.
- A new account or cloud-sync system.
- A phone-specific editor engine. The same editor must work with better touch behavior.
- Rewriting every desktop tier. Desktop must not regress, but this spec governs phone and tablet first.

## 5. Size and orientation contract

Check these sizes in order. A fix is not done until the smallest and the landscape cases pass.

| Case | Width × height | Expected shape |
| --- | --- | --- |
| Small phone | 320×568 | Single column. Editor first. Fixed bottom tab bar. No page sideways scroll. |
| Standard phone | 360×800, 375×667, 390×844, 393×852, 412×915 | Single column. Editor at 50–58% of the visible viewport. Insights or output below. |
| Large phone | 430×932 | Single column, slightly wider content, same structure as 390. |
| Phone landscape | 667×375, 844×390, 932×430 | Two compact panes or a tabbed work area. Never reuse the portrait 420 px minimum height. |
| Tablet portrait | 600×960, 768×1024, 820×1180 | Two columns. Editor and Code Insights share the left; methods and result on the right. |
| Tablet split | 320 px wide inside iPad Split View | Same as small phone. Do not assume the full tablet width. |
| Desktop | 1024×768, 1200×800, 1440×900, 1512×950 | Existing cockpit. Phone changes must not move desktop rows. |

Rules:

- Use `100dvh` for the visible app height, with a `vh` fallback for old browsers.
- Use `env(safe-area-inset-*)` with `max()`; never add a fixed inset twice. The normative inset check is `PHONE-SAFE`.
- Use `@media (max-height: 480px) and (max-width: 950px)` for phone landscape before the tablet rules.
- Use `@media (max-width: 599px)` for portrait phone.
- The top bar, bottom tab bar, and Run bar follow `PHONE-CHROME`; do not repeat their dimensions in a surface rule.
- On portrait phone, the page may scroll. The editor must not trap the page. The sticky Run bar stays above the keyboard.

## 6. Surface contract

| Surface | Must stay reachable on a phone | Structural rule |
| --- | --- | --- |
| Playground | File name, language, Run, editor, Code Insights tabs, output, method explorer | Editor first. One Run control. Code Insights and output are separate panes or tabs. The method explorer follows `PHONE-METHODS`. No fixed three-row height that clips content. |
| Code Insights / X-Ray | X-Ray, Overview, Terminal, all other views | Every view is reachable through `PHONE-TABS`. |
| X-Ray map | Value paths, map lines, NEXT tip | Targets follow `PHONE-TOUCH`; dots are visual markers. The panel body is the only vertical scroller; the map grows with its content and does not scroll itself. |
| Method explorer | Method list, selected method, compact preview | Follows `PHONE-METHODS`. The list always has a visible handle into the preview. The explorer never turns into one long page section. |
| Terminal | Shell, input, clear/copy, keyboard | Fits the visible viewport. Scrollback scrolls. Input stays above the keyboard. Safe bottom inset follows `PHONE-SAFE`. |
| Practice | Statement, code, Run, result, examples | Statement is a tab or sheet, not lost. Code pane follows `PHONE-EDITOR`. Result is a tab or pane. Run is sticky. |
| Learn | Lesson, checkpoint, code, Run | A mobile tab switch must not cover the editor. Code pane follows `PHONE-EDITOR`. Reading handoff preserves scroll position. |
| Books | Reader, Code Lab, Run | Reader and lab are tabs or stacked panes. Run is sticky. |
| Language Reference | Tree, article, code example, Run | Tree is a sheet. Article and code are separate tabs. |
| UI History | List, filters, screenshots | No horizontal page scroll. Images fit the column. |
| Dialogs | Title, close, primary action | Full-screen or bottom sheet on phone. Close follows `PHONE-TOUCH`. Back closes the dialog first. |
| Toasts / status | Message and action | Above the bottom bar and keyboard. `aria-live="polite"`. |

## 7. Phone interaction specification

This section is implementation guidance. It may explain how to meet a rule, but the pass/fail thresholds are only in §2. It must not add a second target.

### 7.1 Header and navigation

- The top header is one row. Do not wrap it.
- Left: brand or page title. Center: current context. Right: page actions and the route overflow.
- The More menu becomes a bottom sheet with grouped routes and a close action. Its rows follow `PHONE-TOUCH`.
- Primary phone navigation is a bottom tab bar with Playground, Learn, Practice, Books, and More. The top bar holds context and page actions. This decision is closed; do not build a second navigation pattern.
- Playground adds a sticky Run bar above the tab bar. Run, Insights, Terminal, and More are reachable with one thumb.
- The bottom tab bar applies to phone and tablet portrait. Desktop and landscape tablet keep the existing header.
- The active tab has a text label, not color alone.
- The back gesture or Android back button closes the top sheet, dialog, or menu first. A second back leaves the route.
- External links open in the browser, not inside the app shell.
- Route state that matters (open problem, lesson, language, active workspace tab) is in the URL or local state so reload and deep links restore it.

### 7.2 Editor and code input

- The code surface is the last thing to shrink. Never give it 0 px.
- The editor follows `PHONE-EDITOR`. Code lines follow `PHONE-TEXT` and use 1.5 line height on phones.
- The editor scrolls inside its own box; the page must not scroll sideways.
- Use `autocapitalize="off"`, `autocorrect="off"`, `spellcheck="false"`, and `inputmode` that matches the field. Code is not prose.
- Inputs and selects follow `PHONE-TEXT`. Do not disable pinch zoom to work around iOS focus zoom.
- The caret line must scroll into view when the keyboard opens.
- Touch selection keeps the native selection handles, copy, paste, and replace menu.
- The Run control is never inside the keyboard area. It moves above the keyboard or stays in a sticky bar.
- The current line or active value stays visible when focus moves from code to the method list and back.

### 7.3 Soft keyboard

- Add `interactive-widget=resizes-content` to the viewport meta where supported.
- Track `window.visualViewport` and set a CSS custom property such as `--app-height` from `visualViewport.height`.
- Use `--app-height` for phone sheets, terminal, and bottom bars. Do not use `100vh` for these.
- When the keyboard opens, the page scrolls the focused field into view with 12 px of space above the keyboard.
- Hide the bottom tab bar while the keyboard is open. Keep the Run control and the focused field above the keyboard. The tab bar does not float under the keyboard.
- Closing the keyboard restores the previous scroll position within 1 frame.
- Test with the iOS QuickType bar and the Android Gboard suggestion bar. Both consume height.

### 7.4 Touch and gestures

- Implement `PHONE-TOUCH` and `PHONE-GAP`; do not add a local target-size threshold in this section.
- Make phone map rows and the value name the targets. Keep dots as visual markers. Do not stack overlapping dot targets on the lane.
- Use `touch-action: manipulation` on buttons and links to remove double-tap zoom delay.
- Define `:active` feedback. Hover-only actions need a tap equivalent.
- Use `-webkit-tap-highlight-color` deliberately. Do not leave a gray flash on every control.
- Swipe between Code Insights tabs only if it does not conflict with horizontal code scroll. A code surface keeps horizontal scroll for code.
- Long press selects text; it must not start a custom drag.
- Pull-to-refresh is disabled inside the app shell. A reload action lives in More.
- Haptic feedback is optional and off by default. Use a short pulse on run start, success, and failure. Never vibrate on every keypress. iOS has no vibration API; do nothing.

### 7.5 Scrolling

- Implement `PHONE-SCROLL`. On phone X-Ray, the panel body is the scroller. The map grows and does not scroll itself. Avoid a scrollable element inside another scrollable element with the same direction. The method explorer follows `PHONE-METHODS`.
- Use `overscroll-behavior: contain` on inner panes so the page does not jump when a list ends.
- Keep the page scroll position when a sheet opens and closes.
- Restore the editor and output scroll positions after rotation or a tab switch.
- A sticky bar must not cover the last line. Add bottom padding equal to the bar height plus safe inset.
- The page must scroll to its true bottom and back to the top.

### 7.6 Safe areas and sheets

- The main document uses `viewport-fit=cover`.
- The top bar adds `env(safe-area-inset-top)`.
- The bottom bar adds `env(safe-area-inset-bottom)`.
- Left and right insets apply to the shell and full-width sheets.
- Code Insights Expand, Terminal, More, file dialogs, and Brain use the same sheet rules.
- A bottom sheet has a grab handle, a backdrop, a focus trap, and a maximum height of `calc(100dvh - safe top - 8px)`. The close target follows `PHONE-TOUCH`.
- Back closes the sheet before leaving the page.
- Toasts sit above the bottom bar and above the keyboard.
- No control sits under a notch, home indicator, or rounded corner.

### 7.7 Orientation and split view

- Rotate without a reload.
- Preserve caret, selection, active language, active insight tab, and scroll position.
- Portrait phone uses one column. Landscape phone uses two compact panes or a tabbed work area.
- Do not apply the portrait 420 px minimum height in landscape.
- Tablet split view at 320 px follows the small-phone layout.
- The on-screen keyboard closes on rotate; focus returns to the editor if it was there.

### 7.8 Files, share, and clipboard

- Copy code and output with one tap. Show a short confirmation.
- Use `navigator.share` when available for code, output, or a problem link. Fall back to copy.
- Use the File System Access API for open/save where supported. Fall back to `<input type="file">` and a download link.
- Keep file names and language on export.
- A shared file opens in a new workspace without overwriting the current draft.
- Never auto-run a file received from another person.

## 8. Nativeity specification

### 8.1 Installable PWA

Complete the existing web app manifest and icon set. Minimum:

- `name`: Codefield
- `short_name`: Codefield
- `id`: a stable app id
- `start_url`: `/app/index.html`
- `scope`: `/app/`
- `display`: `standalone`
- `display_override`: `["standalone"]`
- `background_color`: the app shell color
- `theme_color`: `#120c1c`
- `orientation`: `any`, because landscape is supported
- Icons: 192×192 and 512×512 PNG, plus a maskable 512×512 icon with safe padding.
- Apple touch icon: 180×180 PNG.
- Shortcuts: Playground, Practice, Learn, Terminal.
- Screenshots for the install prompt: one phone portrait and one phone landscape.

Route HTML must link the manifest. Every phone route uses `viewport-fit=cover`.

Install rules:

- Android Chrome: capture `beforeinstallprompt`, show **Install** in More, and hide it when `display-mode: standalone` matches.
- iOS Safari: show a short **Add to Home Screen** instruction card. Do not show a fake install button.
- Do not show the install card on desktop unless the browser can install.
- Never block the first run with an install prompt.
- Remember a dismissal for 30 days or until the next major version, whichever comes first.

### 8.2 Standalone window and splash

- Detect `display-mode: standalone` and `navigator.standalone`.
- In standalone mode, remove “open in browser” chrome and extra padding.
- Use `mobile-web-app-capable`, `apple-mobile-web-app-capable`, `apple-mobile-web-app-status-bar-style` = `black-translucent`, and `apple-mobile-web-app-title`.
- The status bar color matches the top bar in both light and dark system settings. The app is dark today, so keep the dark background.
- Provide an iOS splash screen for common phone sizes or a safe solid background that matches the icon.
- The first screen after launch restores the last draft and language.
- The app never shows a blank white flash before the dark shell.

### 8.3 Offline shell and updates

- Verify and complete the existing service worker with scope `/app/`.
- Cache the app shell, the active route bundle, the editor, the local workers, and the icons.
- Use cache-first for content-hashed assets and network-first for HTML.
- Show the offline page only when the route is not cached.
- Drafts and local JavaScript, Python, and Ruby runs continue offline.
- Remote compilers, AI providers, and live imports show an offline state. They never fail silently.
- On a new deploy, show **Update ready — Reload**. Do not swap code under a running editor.
- Keep at most two app-shell versions and delete old caches.
- Never cache execution responses, model responses, or private drafts in the service worker.

### 8.4 Back, deep links, and state

- The Android back gesture and browser back close the top sheet, dialog, or menu first.
- Use `history.pushState` for full-screen sheets and the More menu.
- The back action restores focus to the control that opened the sheet.
- Deep links restore the route, problem, lesson, language, and active tab when the route has a stable URL; otherwise restore from local state.
- A reload keeps the current view. A cold launch opens Playground with the last draft. Persist route state locally when the route has no stable URL.
- External links and the offline page are not trapped inside the standalone window.

### 8.5 System integration

- `theme-color` matches the app background. `color-scheme: dark` stays.
- Use native selects for language and other short lists. Do not build a fake picker that ignores platform behavior.
- Use `navigator.share` and the clipboard. Do not ask for broad file permissions at launch.
- Haptics are optional, short, and user-controlled.
- The app respects `prefers-reduced-motion` and `prefers-contrast`.
- Screen rotation, split view, and the keyboard do not reset the session.
- The app can be added to the home screen with a working icon and splash.

## 9. Accessibility

- All controls have accessible names. Icon-only buttons have `aria-label`. Target and text sizes are governed only by `PHONE-TOUCH` and `PHONE-TEXT`.
- The tab rail uses tab roles, arrow keys, Home, and End.
- X-Ray status (“following counts”, “locked on counts”) is announced once through a polite live region.
- The map uses a group role, not a list with non-list children.
- The cursor row uses `aria-current="true"`.
- Focus is restored after pin, sheet close, dialog close, and tab change.
- No focus trap outside a modal.
- Text and controls meet 4.5:1 contrast for normal text and 3:1 for large text.
- The layout follows `PHONE-TEXTSCALE`, including iOS Larger Text.
- Test with VoiceOver on iOS Safari and TalkBack on Android Chrome.
- Do not disable pinch zoom; implement `PHONE-TEXT` instead.
- Do not rely on color alone for state. Use text, icon, or shape.

## 10. Performance measurement

The pass/fail targets are `PHONE-PERF` and `PHONE-MEMORY` in §2. This section defines only how to measure them.

Measure with Lighthouse mobile (Moto G Power 2022 or CPU 4× slowdown, Fast 3G) and on a real Moto G Power (2022) class phone. Record the initial route JS size in the P0-00 baseline. Use no extra phone web font, no framework, and no large UI library. Keep animation on transform and opacity, and stop it when the page is hidden. Do not rebuild the whole tab rail on every key.

Use Lighthouse mobile with Moto G Power (2022) or CPU 4× slowdown, Fast 3G, and the current Chrome stable. Use Chrome Performance and Safari Web Inspector for traces. Record the device, throttling profile, and build hash.

## 11. Test plan

### 11.1 Automated

P0-00 extends `tools/layout-audit.js` with a phone profile. The harness adds mobile emulation, a phone user agent, Chromium safe-area emulation, touch geometry, a `visualViewport` shrink probe, page overflow, scroll-owner checks, console errors, and asset status checks. It implements probes for every layout rule that P0 can prove. The probe code is implementation, not a second specification.

The profile supports `--profiles=phone`, `--p0`, `--p1`, `--p2`, `--report-only`, and `--only=RULE_ID`. `--report-only` records the current failures and never claims a pass. Each P0 ticket uses `--only` for its own rule IDs, so it can pass when that ticket is worked. The P0 profile set is the five phone cases in §3; widths 600–1512 stay in the core release layout matrix and must not regress, but they are not part of `--p0`. The target fixture set covers a primary control, a compliant dense control with a 44 px effective box, a dense control with a 36 px box and no wrapper (must fail), two overlapping effective boxes (must fail), the X-Ray row exception, and an inline prose link.

The tab and Practice statement reachability probes are special: they are added with **P0-05**, not with P0-00. P0-05 changes the audit and the UI in the same ticket. The rule they enforce is `PHONE-TABS`; the ticket does not add a second rule. Before P0-05, the report lists `PHONE-TABS` as `deferred` with owner P0-05, not as a pass. P1 and P2 rules are listed as deferred with their owner and are excluded from the P0 exit.

P0-00 adds `tests/phone-layout.test.js` with fixture tests for the probe maths and static route checks. It does not assert that the current app passes the phone rules. Add browser checks under `tests/` for the install prompt and offline fallback with P2-01 and P2-02.

`PHONE-CHROME` is checked with P1-01, after the bottom bar exists. `PHONE-GAP` and `PHONE-ERRORS` join the P0-04 final sweep. `PHONE-METHODS` belongs to P0-07. No rule is left without a named owner.

### 11.2 Manual

Record every result in the evidence table below.

| Device / browser | Screen | Checks |
| --- | --- | --- |
| iPhone SE (2nd or 3rd gen), iOS Safari | 375×667 | Install, safe areas, keyboard, rotate, VoiceOver |
| iPhone 13/14/15, iOS Safari | 390×844 | Same checks, notch, home indicator |
| iPhone Pro Max, iOS Safari | 430×932 | Same checks, large text |
| Pixel 6a/7, Android Chrome | 412×915 | Install prompt, back gesture, Gboard, TalkBack |
| Galaxy S21/S23, Samsung Internet | 360×780 | Back, keyboard, install |
| iPad Split View, Safari | 320, 600, 820 width | Split layout, rotate, keyboard |
| Android tablet, Chrome | 800×1280 | Tablet layout, keyboard, install |
| Desktop Chrome/Edge/Firefox | 1200, 1440, 1512 | No regression |

For each device record:

- Date, build hash, device, OS, browser version.
- Screenshots: Playground, Practice, Learn, sheet, keyboard open, landscape.
- Result for each check: pass, fail, or not tested.
- Console errors.
- Keyboard behavior.
- Safe-area behavior.
- Install and standalone result.
- Offline reload result.

### 11.3 Acceptance commands

P0 exit:

```bash
node tools/layout-audit.js http://127.0.0.1:8765 --profiles=phone --p0
node --test tests/phone-layout.test.js
```

P1 and P2 use their own reports:

```bash
node tools/layout-audit.js http://127.0.0.1:8765 --profiles=phone --p1
node tools/layout-audit.js http://127.0.0.1:8765 --profiles=phone --p2
```

Each ticket first runs its `--only` subset. The P0 exit requires every P0-owned rule to pass at every size. P1 and P2 rules stay `deferred` with their owner until their own gate; they are not part of the P0 exit. A skipped check is a failure. The current 32 failures are the starting point, not the expected result. A P1 or P2 failure cannot block a P0 ticket from passing, and a P0 pass cannot be used as a P2 claim.

## 12. Work plan

Owners: **Shell** = shared header, nav, and layout; **Editor** = code surface; **Insights** = X-Ray and Terminal; **Practice**, **Learn**, **Books**, **Reference** = surface owners; **Platform** = PWA, service worker, install; **Accessibility** and **QA** = review and evidence.

Estimates: **S** = one day or less, **M** = two to three days, **L** = more than three days. A ticket is not done until its acceptance row passes and the audit result is attached.

| ID | Owner | Depends on | Size |
| --- | --- | --- | --- |
| P0-00 | QA / Insights | — | M |
| P0-01 | Shell | P0-00 | S |
| P0-02 | Shell / Playground | P0-00, P0-05 | M |
| P0-03 | Practice / Learn | P0-00, P0-05 | M |
| P0-04 | Shell / UI | P0-01, P0-02, P0-03, P0-05, P0-07 | M |
| P0-05 | Insights | P0-00 | M |
| P0-06 | Shell / Editor | P0-01, P0-03 | M |
| P0-07 | Editor / Phone | P0-02 | M |
| P1-01 | Shell | P0-02, P0-04, P0-06 | M |
| P1-02 | Surface owners | P1-01 | L |
| P1-03 | Shell / UI | P0-04 | M |
| P1-04 | Shell | P0-01, P1-01 | M |
| P1-05 | Shell / surfaces | P1-02 | M |
| P1-06 | Accessibility | P1-02 | M |
| P1-07 | Performance | P1-01 | M |
| P2-01 | Platform | P1-01 | M |
| P2-02 | Platform | P2-01 | M |
| P2-03 | Platform | P2-01 | S |
| P2-04 | Shell | P1-01 | M |
| P2-05 | Platform / Editor | P2-04 | M |
| P2-06 | QA | P0-01; runs continuously | L |

**Gate:** finish P0-00, then the P0 waves in §12.1, then all P0 before P1. The P0 group ships together; a partial P0 is not a release. P2 starts after P1-01, except the real-device matrix, which runs continuously.

### 12.1 P0 sequence

| Wave | Tickets | Why this order |
| --- | --- | --- |
| 0 | P0-00 | The harness and rule IDs must exist before any phone proof can pass. |
| 1 | P0-01, P0-05 | Safe areas and honest tabs. These touch different locks and can run in parallel. |
| 2 | P0-02, P0-03 | Both start after the honest tab rail from P0-05. This keeps the overflow proof and the editor-height proof on one stable shell. |
| 3 | P0-06, P0-07 | P0-06 needs safe areas and stable editor height. P0-07 needs the stable small-screen layout. |
| 4 | P0-04 | Final sweep. Every primary control, input, and method target must be checked after the layout is stable. |

### P0 — blockers

A ticket is done only when its unique proof passes. Global thresholds are not repeated here; they are in §2.

| ID | Work | Unique proof |
| --- | --- | --- |
| P0-00 | Build the phone audit harness and rule probes. Add `--profiles=phone`, `--report-only`, `--only=RULE_ID`, fixture tests, and the baseline expected-failure report. Do not add tab or statement probes here. | `--report-only` returns every P0 layout rule, marks `PHONE-TABS` and P1/P2 rules as `deferred` with an owner, and writes a baseline JSON. `node --test tests/phone-layout.test.js` passes on fixtures. The app is allowed to fail the phone rules at this ticket. |
| P0-01 | Add `viewport-fit=cover` and safe-area variables to every phone route and the shared shell. | `--only=PHONE-SAFE` passes with emulated insets. Static route tests pass. Real-device notch proof stays in P2-06. |
| P0-02 | Fix 320 px horizontal overflow and the 844×390 landscape overlap. | `--only=PHONE-WIDTH,PHONE-SCROLL` passes at 320 and 844×390. No horizontal page scroll. |
| P0-03 | Give Practice and Learn code panes their minimum height and stop current overlays from covering them. Do not reference the P1 bottom tab bar; it does not exist yet. | `--only=PHONE-EDITOR` passes at 320, 360, and 844×390. P1-01 rechecks after it adds the bar. |
| P0-04 | Apply `PHONE-TOUCH`, `PHONE-TEXT`, `PHONE-GAP`, and `PHONE-ERRORS` to all current controls, inputs, X-Ray rows, and lane labels. Classify every target in the DOM; dots stay visual. | `--only=PHONE-TOUCH,PHONE-TEXT,PHONE-GAP,PHONE-ERRORS` passes at every phone profile. The audit reads the target class, measures the effective hit box, and finds no overlap. Fixtures cover a compliant dense target, an overlapping failure, and the X-Ray row exception. Exceptions are exactly §2. |
| P0-05 | Make Code Insights honest with a visible scroll affordance or View picker. Update the tab and Practice statement audit probes in this ticket, as specified by `PHONE-TABS`. | `--only=PHONE-TABS` passes at 320 and 390. Every tab is reachable. The Study tab opens the statement with a non-zero size. The updated audit probe exists in this same change. |
| P0-06 | Make the soft keyboard resize the shell and keep the active field and Run above it. | `--only=PHONE-KEYBOARD,PHONE-CARET` passes with a 320 px visual-viewport shrink. P1-01 rechecks after it adds the sticky Run bar. |
| P0-07 | Make the method explorer follow `PHONE-METHODS`: always visible and split on phone, with a selected preview and a bounded list scroller. | `--only=PHONE-METHODS` passes at 320, 360, 390, and 430. The list and preview are both visible; neither is a long page section; the preview is never hidden. No second threshold is added here. |

### P1 — polish

| ID | Work | Acceptance |
| --- | --- | --- |
| P1-01 | One-row header, More sheet, bottom tab bar, and sticky Run bar. | `PHONE-CHROME` passes. Header does not wrap at 320. Run, Insights, Terminal, and More are reachable with one thumb. |
| P1-02 | Phone layout per surface: Practice, Learn, Books, Reference. | Each surface passes its §6 contract; `PHONE-EDITOR` and `PHONE-METHODS` still pass. |
| P1-03 | Touch, hover fallback, tap highlight, active states, and scroll chaining. | No control needs hover. `PHONE-SCROLL` passes. |
| P1-04 | Sheets, dialogs, toasts, and safe areas. | Back closes the top layer. `PHONE-SAFE` passes. |
| P1-05 | Orientation and split view. | `PHONE-ORIENT` passes. |
| P1-06 | Text scaling, contrast, reduced motion, and screen-reader pass. | `PHONE-TEXTSCALE` and `PHONE-A11Y` pass. |
| P1-07 | Phone performance pass. | `PHONE-PERF` passes. |

### P2 — nativeity

| ID | Work | Acceptance |
| --- | --- | --- |
| P2-01 | Audit and complete the existing manifest and icons; add the install prompt and iOS Add to Home Screen card. | `PHONE-INSTALL` passes on Android Chrome and iOS Safari. |
| P2-02 | Verify the existing service worker, offline shell, and update prompt; fix gaps. | `PHONE-OFFLINE` passes. Update does not lose a draft. |
| P2-03 | Standalone status bar, splash, and standalone layout. | No white flash. Status bar matches the app. |
| P2-04 | Back gesture, deep links, route restore. | Back closes the sheet first. Deep link opens the right view. |
| P2-05 | Share, files, clipboard, and optional haptics. | Share sheet opens. Export keeps the file name. Haptics can be turned off. |
| P2-06 | Real-device matrix and evidence log. | All rows complete. No untested release claim. |

## 13. Definition of done

- [ ] Every `PHONE-*` rule in §2 passes at every size in §5. No check is skipped.
- [ ] Every P0, P1, and P2 ticket in §12 passes its unique proof, and its evidence is attached.
- [ ] The manual device table in §11.2 is complete; no checked row is skipped.
- [ ] UI history and release notes describe only shipped behavior.

The list above is intentionally short. It does not restate a second copy of the rules or the ticket details.

## 14. Risks and open decisions

| Risk | Mitigation |
| --- | --- |
| iOS Safari evicts local storage for an unused PWA. | Warn in docs. Keep export. Do not promise permanent storage. |
| A service worker serves stale route bundles. | Network-first HTML, content-hashed assets, update prompt, two-version limit. |
| The keyboard shrinks the visual viewport, not the layout viewport. | `visualViewport` plus `interactive-widget`; test on real iOS and Android. |
| `navigator.vibrate` is unavailable on iOS. | Make haptics optional; no-op. |
| More routes make a bottom tab bar crowded. | Five items maximum; put the rest in More. |
| Bottom tabs conflict with the existing desktop header. | Phone-only bottom bar; desktop header unchanged. |
| Code lines are long on a phone. | Horizontal scroll inside the editor only. Never scroll the page sideways. |
| Remote compilers fail offline. | Clear offline state. Keep local JavaScript, Python, and Ruby. |
| A full PWA scope adds caching risk. | Start with `/app/`; exclude APIs and private data. |
| Real-device testing is slow. | Use the matrix; record evidence; do not claim a pass from an emulator alone. |

Decisions closed:

1. **Navigation:** a bottom tab bar with Playground, Learn, Practice, Books, and More. The top bar is context only. No second navigation pattern.
2. **Haptics:** off by default, with a setting.
3. **iOS floor:** iOS 16.4 or newer. `dvh` and modern PWA behavior are required.
4. **Native wrapper:** none for this pass. The PWA is the phone product.
5. **Tablet navigation:** bottom tab bar on phone and tablet portrait; desktop and landscape tablet keep the current header.

Remaining questions:

1. Do we add a share target that accepts text? Recommendation: yes in P2 if it does not create a remote execution path.
2. Does the offline shell cache every lesson and book, or only visited routes? Recommendation: cache visited routes and the shell; do not preload the whole library.

## 15. File map

Expected touch points:

| Area | Files |
| --- | --- |
| Viewport, manifest, standalone meta | `app/index.html`, every route HTML, `app/manifest.webmanifest`, `app/icon-192.png`, `app/icon-512.png` |
| Shared shell and header | `app/core-foundation.css`, `app/core-foundation.js`, `app/unified-nav.css`, `app/unified-nav.js` |
| Playground phone layout | `app/playground-cockpit.css`, `app/playground-workspace.css`, `src/editor.css` |
| X-Ray and Code Insights | `app/insights-panel.js`, `src/editor.css` |
| Terminal | `app/code-terminal.css`, `app/code-terminal.js` |
| Practice | `app/problems-v2.css`, `app/problems-v2.js` |
| Learn | `app/learn.css`, `app/learn.js` |
| Books | `app/book-studio.css`, `app/book-code-lab.css` |
| Reference | `app/language-reference.css`, `app/language-reference.js` |
| Offline and updates | `app/sw.js`, `app/pwa.js`, `app/offline.html`, registration in `app/pwa.js` |
| Audits and tests | `tools/layout-audit.js`, new `tests/phone-layout.test.js`, browser checks |
| Documentation | this file, `docs/layout-master-plan.md`, `docs/ui-history.json`, release notes |

## 16. Execution

Use the P0 sequence in §12.1. There is no second order in this document.

Run only the ticket's rule subset while it is in progress:

```bash
node tools/layout-audit.js http://127.0.0.1:8765 --profiles=phone --only=RULE_ID
npm run build
node --test tests/phone-layout.test.js
```

At the end of P0, run the full `--profiles=phone` profile. A ticket is not done when the screenshot looks better. It is done when its unique proof passes and the evidence is attached.

## Appendix A — phone wireframes

These are layout contracts, not pixel art. The safe areas add to the stated heights.

### Portrait Playground (320–430)

```text
┌─────────────────────────┐  safe top
│ ‹ Codefield        ⋯    │  44
├─────────────────────────┤
│ main.js   JavaScript  ▾ │  44
│ 1  const word = ...     │
│ 2  word.chars.tally     │  editor
│ 3  ...                  │  50–58dvh
│                         │
│ [ Run ]  [ Format ]     │  sticky
├─────────────────────────┤
│ X-Ray  Terminal  ⋯      │  44
│ value rows / map        │  body scroll
│                         │
├─────────────────────────┤
│ methods (scroll) │ preview│  split
│                  │ compact│  PHONE-METHODS
├─────────────────────────┤
│ Playground Learn Practice│  56
│ Books                 More│  + safe bottom
└─────────────────────────┘
```

### Landscape Playground (844×390)

```text
┌──────────────────────────────────────┐  safe top
│ ‹ Codefield                     ⋯   │  44
├───────────────────┬──────────────────┤
│ editor            │ Code Insights    │
│                   │ body scroll      │
│ [ Run ]           │                  │
├───────────────────┴──────────────────┤
│ Playground Learn Practice Books More│  56 + safe bottom
└──────────────────────────────────────┘
```

No 420 px minimum height. The editor and the active insight share the height above the tab bar.

### Keyboard open

```text
┌─────────────────────────┐
│ top bar                 │
├─────────────────────────┤
│ editor, caret visible   │
│                         │
│ [ Run ]                 │  above keyboard
├─────────────────────────┤
│ keyboard + suggestion   │  visualViewport
└─────────────────────────┘
```

The shell height follows `visualViewport.height`. The page does not keep the old height under the keyboard.

### Sheet open

```text
┌─────────────────────────┐
│ backdrop                │
│ ┌─────────────────────┐ │
│ │ ── handle       [×] │ │  close
│ │ sheet body          │ │
│ │                     │ │
│ └─────────────────────┘ │
└─────────────────────────┘  safe bottom
```

Back closes the sheet. Focus returns to the control that opened it.

### Standalone launch and states

```text
status bar: app background, light text
┌─────────────────────────┐
│ app shell               │
│                         │
│                         │
├─────────────────────────┤
│ home indicator          │
└─────────────────────────┘

launch ─→ restore draft ─→ Playground
sheet open ─→ back ─→ close sheet ─→ focus returns
offline ─→ cached shell ─→ local run works ─→ remote run says offline
update ─→ “Update ready” ─→ Reload ─→ draft kept
install ─→ standalone ─→ splash ─→ restore draft
```
