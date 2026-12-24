# First-session audit (FLOW01)

Clean-browser reproduction of the first Learn session at 390×844 and 1440×900.

- **Checked:** 21 December 2026
- **Revision:** `036dd27` plus this uncommitted slice
- **Environment:** Windows, Node v26.13.0, headless Edge at
  `C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe`
- **Command:** `node tools/first-session-audit.mjs http://127.0.0.1:8766`
- **Evidence:** `.cache/qa/first-session.json`
- **Unit tests:** `node --test tests/first-session-audit.test.js` (8/8 pass)

The audit is an automated proxy, not a human usability study. UX01 still owns
the five-user study.

## What the audit does

Each viewport gets its own fresh browser profile. The script records each
click-equivalent action (`element.click()` after scrolling the element into
view), waits for the visible result, and saves step times, click paths, progress
storage, network failures, findings and console errors.

1. Open Learn in a fresh profile. On phone, tap **Code** to reveal the
   checkpoint editor.
2. Type `console.log('Ready to learn'` and click **Run & check**.
3. Block the public provider completion endpoints while leaving `/models`
   reachable, click **Ask about code**, type a question and click **Ask with
   code**.
4. Read the offline fallback, close the code-help popover, type the corrected
   two-line program and click **Run & check**.
5. Open **Practice** from Learn, solve Two Sum and click **Run examples**.
6. Reload Practice and verify the draft and last-run result restore.
7. Click the Codefield brand to open Playground, wait for the Continue link,
   click it and verify Two Sum and the draft restore.

## Results

| Width | Clicks | Steps | Blocked completion requests | Offline help shown | Learn pass | Practice pass | Reload restore | Continue restore | Console errors | Unexpected failed requests |
|---|---:|---:|---:|---|---|---|---|---|---|---:|---:|
| 390×844 | 11 | 9/9 | 8 | yes, labelled offline | yes | 5/5 pass | draft + last run | Two Sum + draft | 0 | 0 |
| 1440×900 | 9 | 9/9 | 8 | yes, labelled offline | yes | 5/5 pass | draft + last run | Two Sum + draft | 0 | 0 |

Timings are single samples per width from the final run, not percentiles.

### Click paths

- **390×844 (11):** Code tab → Run & check → Ask about code → Ask with code →
  Close code help → Run & check → More → Practice → Run examples → Codefield
  (Playground) → Continue.
- **1440×900 (9):** Run & check → Ask about code → Ask with code → Close code
  help → Run & check → Practice → Run examples → Codefield (Playground) →
  Continue.

The step totals match the recorded click paths: no step needed a retry click.

### Observed path

- **Failed run:** both widths showed `SyntaxError: missing ) after argument
  list` after 344–348 ms, with the failing draft still in the editor.
- **Failed provider request:** each width recorded eight blocked completion
  requests to `https://ai-gateway.kilo.ai/api/v1/chat/completions`
  (`blockedReason: inspector`) after Ask with code. The model catalog request
  was not blocked and no unexpected request failed. Inline help answered in
  place and named its source: `Offline coach · in this browser`.
- **Retry:** the corrected two-line program showed `Bug fixed. The expected and
  actual output match.` and `Nice. Lesson marked complete.` Storage
  `codefield.learn.v1` recorded `completed.welcome: true`.
- **Practice:** both widths opened Two Sum; the typed solution produced
  `5/5 pass` and `All examples passed ✓` after one Run examples click.
- **Reload:** Practice kept `p=two-sum`, restored the exact solution and showed
  `Last run · all examples passed ✓`.
- **Resume:** Playground showed `Resume Two Sum →` linking to
  `./problems-v2.html?p=two-sum&mode=problem`; clicking it restored Two Sum and
  the draft.

## Blockers

### B1 · Offline help does not explain the first error

- **Severity:** blocker for FLOW02 (specific help on the first mistake).
- **Seen at:** 390×844 and 1440×900, in both clean profiles.
- **Repro:** fail `console.log('Ready to learn'` with Run & check; block the
  provider completion endpoint; click Ask about code → Ask with code.
- **Observed:** after eight blocked `/chat/completions` attempts, the popover
  correctly says `Offline coach · in this browser`, but the answer says `No
  local concept note for that yet … Closest practice here: Count non-empty
  lines` and asks the learner to try a different problem. It does not name the
  SyntaxError, line 1, the missing `)`, or a runnable fix.
- **Expected for the first mistake:** a specific hint about the unclosed call
  and one next action the learner can run.
- **Handoff:** FLOW02 owns useful first-mistake help; FLOW03 owns automatic
  fallback behaviour and source labels. This QA card does not change either
  module.

## Friction

### F1 · Phone navigation buries Practice in the More menu

At 390 px, Practice is link 26 of 28 in the More menu. Its top is 1603 px in an
844 px viewport, so the learner must open More, scroll the menu, then tap
Practice (two clicks from Learn). At 1440 px, Practice is a direct one-click
header link. Suggested follow-up: FLOW05 or UX02.

## Observations (not classified as findings)

After clicking the Codefield brand to return to Playground, the
`Resume Two Sum →` link inside `#start-flow-host` became visible after 3840 ms
at 390 px and 3918 ms at 1440 px. This is one single-sample timing per width and
includes Playground startup; it is not a percentile or a pass/fail threshold.
Review the deferred start-flow mount if first-session time matters.

## Limits and unverified checks

- Headless Edge only; emulated viewports 390×844 and 1440×900. No Chrome,
  Firefox, Safari, physical Android device, touch, soft keyboard, 200% zoom or
  reduced-motion pass.
- Clicks are DOM click-equivalent actions after scrolling; pointer coordinates
  and touch gestures were not exercised.
- The provider failure is simulated by blocking provider completion URL
  patterns with the DevTools Network domain; the model catalog stays reachable.
  No live provider response was evaluated.
- One clean profile per width. Every time, including the Continue observation,
  is a single sample, and visual layout is verified through DOM geometry and
  text, not screenshots.
- The human first-session study remains open under UX01; UX01 and QA02 own
  human observation, traces and screenshots.

## Files and rollback

- Added: `tools/first-session-audit.mjs`, `tests/first-session-audit.test.js`,
  `docs/first-session-audit.md`.
- Updated: FLOW01 row in `docs/WORKSPACE-KANBAN.md` and generated
  `app/roadmap/index.html`.
- No application code, dependencies or generated route bundles changed.
- Rollback: restore the FLOW01 row/board and remove the three added files and
  `.cache/qa/first-session.json`.
