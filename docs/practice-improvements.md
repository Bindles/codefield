# Practice improvements — LC02, LC03, LC04

17 December 2026

## What changed

### LC02 · Show the first mismatch
- New pure `app/practice-feedback.js` exports `describeMismatch(expected, actual)`.
- It reports `{equal, path, index, expectedText, actualText, message}` and handles nested arrays, array lengths, long strings, objects, missing keys, `null`, and the string `"null"`.
- Arrays report the differing array index and full path, for example `index 1 (path [1][1])`.
- Long strings report both the 1-based character and the 0-based index with a short excerpt around the difference, so the copied text and result row stay bounded.
- The Results row, copied result text, guided failure output and live trace text show the same first-difference line with input, expected and actual.

### LC03 · Clarify success
- `successExplanation({score, tests, external, problem, variant})` separates `examplePass` from `externalAcceptance`.
- External acceptance is true only when a real record has `accepted: true` and a named source. The Practice page reads the local LeetCode acceptance cache (`codefield.leetcode.public.v1`) and never treats an example pass as LeetCode acceptance.
- The success card shows two lines: `Published examples: passed` and `External acceptance: not recorded / recorded (source) / not available`. It explains what remains and links to the correct challenge: LeetCode URL for a full problem, the original Practice challenge for a harder variant, or the local/original challenge when no external check exists.
- The problem trails sync note states that example passes and LeetCode acceptance are separate.

### LC04 · Preserve problem drafts
- New pure `app/practice-drafts.js` exports:
  - `draftKey({slug, language, variant})` — same key shape used by Voice and the Playground problem handoff.
  - `readDraft(store, key)` — returns `{code, cursor: {start, end}, lastRun}`. Legacy string drafts migrate on read with cursor 0 and no last run.
  - `writeDraft(store, key, state)` — keeps `store.drafts[key]` as a string for the other pages, and stores cursor and last run in `store.draftMeta[key]`.
  - `draftCode(store, key, fallback)` — compatibility helper.
- Cursor ranges are clamped to the code length. Last-run results are bounded (80 rows, 800-character values, 500-character logs, 1500-character stderr) before storage.
- The Practice editor saves code and cursor on edits and cursor moves, flushes on `pagehide`/`visibilitychange`, and flushes before language or variant switches, problem changes and Playground handoff.
- Returning to a language or variant restores its code, cursor and last run. A last run whose revision no longer matches the draft is marked stale instead of shown as current.
- Viewing a saved approach or resetting to the starter clears the draft's last run.

## Checks
- `node --test tests/practice-feedback.test.js tests/practice-drafts.test.js tests/practice-score.test.js`
- `node --test tests/practice-*.test.js tests/compiled-practice.test.js`
- After the integration build: `node tools/practice-completion-check.mjs http://127.0.0.1:8765`
  - covers the first-mismatch row, separated success card and challenge link, JavaScript/Python/variant draft and cursor restoration, refresh restoration, recorded external acceptance, and console errors.

## Limits
- The helper is deterministic and does not execute code. The existing judge still decides pass/fail.
- External acceptance is read from the local LeetCode sync cache. Without that cache the page says external acceptance is not recorded; it never infers acceptance.
- Last-run restoration stores a bounded snapshot of the latest manual or live run, not a full trace recording.
