# FLOW08 · Turn a wrong answer into a guided retry

Card: `FLOW08` (owner `buffy-flow08`). Scope: the first three default
JavaScript lessons (`welcome` -> `reading-code` -> `values-types`).

Status: Done. Verified at 390x844 and 1440x900 against `--source` and on the
built shared app (`npm run build`, 30 route entries, 429 JS files, 33 CSS
files) served on `http://127.0.0.1:8766`: 12 mistake cases (2 per lesson x 3
lessons x 2 viewports), 6 lesson visits, 0 failed, 0 console errors. Focused
unit suite: 61/61 pass.

## What changed

- `app/curriculum.js`
  - Adds `checkpoint.guidedRetry` to the first three lessons: two common
    mistakes each with `match` rules, `exampleCode`, `keywords`, a targeted
    `hint`, and a smaller `worked` example (`title`, `code`, `output`, `note`).
  - Adds a `generic` hint plus worked example for any other wrong answer.
  - Exports `guidedRetryFor(lesson, attempt)`. It normalizes line endings,
    checks declared match rules, fills `{expected}`, `{actual}` and `{error}`
    tokens, and returns `{id, label, matched, mistakeId, hint, worked}` without
    changing the learner's code.
- `app/learn.js`
  - Imports `guidedRetryFor` and renders a `GUIDED RETRY` panel inside the
    checkpoint body on a failed or mismatched run.
  - The panel shows the mistake label, targeted hint, an open
    `<details>` smaller worked example (code, printed output, note), and a
    **Retry with my code** button. The button focuses the editor and keeps the
    draft unchanged.
  - On a run error, mismatch, pass or reset, the panel clears correctly. A pass
    hides it.
  - The full solution remains optional. **Show solution** is now allowed after
    any completed attempt (not only after completion), never opens
    automatically and never writes to the editor; **Use as my draft** remains
    an explicit second action.
- `app/learn-redesign.css`
  - Adds focused responsive styling for the guided-retry panel, hint, worked
    example, code/output blocks and optional-solution button. Code blocks wrap
    with `overflow-wrap: anywhere` so phone layouts do not overflow sideways.
- `tests/flow08-guided-retry.test.js` — 5 unit tests covering metadata, all six
  mistake cases, targeted hint evidence, generic fallbacks, real worked-example
  output, and Learn wiring/optional-solution checks.
- `tools/flow08-guided-retry-check.mjs` — fresh-profile browser check.
- `docs/flow08-guided-retry.md` — this document.

## Lesson-by-lesson mistake table

Each mistake is a real wrong answer. The tool runs the code, checks it fails
the checkpoint, then checks the same lesson in the browser.

| Lesson | Mistake id | Wrong answer | Targeted hint (core) | Smaller worked example | First observed |
| --- | --- | --- | --- | --- | --- |
| `welcome` | `welcome-unquoted-text` | `console.log(Ready to learn);` | Line 1: quotes are missing; `Ready`, `to`, `learn` look like variables. | `console.log('Hello');` -> `Hello` | Error before printing |
| `welcome` | `welcome-one-line` | `console.log('Ready to learn');` | Printed one line; add a second `console.log` for `Lesson 1`. | Two calls -> `Ready to learn` / `Lesson 1` | `Ready to learn` |
| `reading-code` | `reading-code-print-only-a` | `console.log(a);` after `a = b * 2;` | Prints only `a` (10); print `a + b` (10 + 5 = 15). | `let a = 10; let b = 5; console.log(a + b);` -> `15` | `10` |
| `reading-code` | `reading-code-quoted-five` | `console.log(a + '5');` | Quotes glue text: output `105`; use the number `b` or `5` without quotes. | `console.log(10 + 5);` -> `15` | `105` |
| `values-types` | `values-types-single-quotes` | Single-quoted `${item} x ${count} = ${price * count}` | Single quotes print `${...}` literally; use backticks. | Backtick template -> `item: tea` | `${item} x ${count} = ${price * count}` |
| `values-types` | `values-types-added-instead-of-multiplied` | `${price + count}` in the template | `price + count` gives 123; multiply `price * count` for 360. | `console.log(price * count);` -> `360` | `tea x 3 = 123` |

When an attempt matches no listed mistake, `guidedRetryFor` returns a generic
hint naming expected and observed values (or the run error) and a smaller
worked example for that lesson. It never invents an output; the worked example
output is static authored data and is verified by running its code in tests.

## Browser flow

`node tools/flow08-guided-retry-check.mjs --source` starts a local read-only
source server and runs a fresh browser profile at each viewport:

1. Start at `learn.html?lesson=welcome&language=javascript`.
2. For `welcome`, `reading-code` and `values-types` in order:
   - Open the Code tab on phone.
   - Set each of the lesson's two wrong answers, run **Run & check**, and wait
     for `.checkpoint-result.fail` plus the matching guided-retry panel.
   - Assert: panel visible; matching mistake id and label; no unresolved
     tokens in the hint; every keyword present; hints distinct between the two
     mistakes; `<details>` example open with correct title, code, output and
     note; learner code unchanged; solution box hidden; no horizontal overflow.
   - Click **Retry with my code** and assert focus returns to the editor and
     the code is unchanged.
   - Click **Show solution** explicitly, assert the reference solution appears
     without overwriting the draft, then **Hide solution** closes it.
   - Fix the code to the checkpoint solution, run **Run & check**, assert the
     pass result, draft saved and guided-retry panel hidden.
   - On the lesson tab, press **Next** and verify the next lesson title loads.

The browser check walks through all six mistake cases on both viewports, so a
mistake in one lesson's retry flow cannot hide behind a passing lesson.

## Results

Final source-mode run:

```text
node --test tests/flow08-guided-retry.test.js tests/learn-first-loop.test.js tests/learn-navigation.test.js tests/learn-hub.test.js tests/learn-initial.test.js tests/curriculum.test.js tests/prediction-lock.test.js tests/lesson-loop.test.js
# 61 tests, 61 pass, 0 fail; exit 0

node tools/flow08-guided-retry-check.mjs --source
# Viewport phone 390x844
#   ✓ phone welcome / welcome-unquoted-text
#   ✓ phone welcome / welcome-one-line
#   ✓ phone reading-code / reading-code-print-only-a
#   ✓ phone reading-code / reading-code-quoted-five
#   ✓ phone values-types / values-types-single-quotes
#   ✓ phone values-types / values-types-added-instead-of-multiplied
# Viewport desktop 1440x900 (same six checks)
# Guided retry check passed: 12 mistake cases across 2 viewports (6 lesson visits).
# Evidence: .cache/qa/flow08-guided-retry.json
# exit 0
```

- `node tools/learn-first-loop-check.mjs --source` was run as the FLOW07
  regression guard; the built-app regression run is recorded in the FLOW08
  card evidence.
- Zero runtime console errors in both profiles.
- No page-level horizontal overflow on any wrong-answer or fixed state.

## Reproduction

On a built app (`npm run build`) served on port 8766:

```bash
node --test tests/flow08-guided-retry.test.js tests/learn-first-loop.test.js tests/learn-navigation.test.js tests/learn-hub.test.js tests/learn-initial.test.js tests/curriculum.test.js tests/prediction-lock.test.js tests/lesson-loop.test.js
node tools/flow08-guided-retry-check.mjs http://127.0.0.1:8766
# Guided retry check passed: 12 mistake cases across 2 viewports (6 lesson visits).
```

`--source` runs the same check against the unbuilt source server and also
passed 12/12.

Manual path:

1. Open Learn in a fresh profile at 390 px and switch to **Code**.
2. Enter `console.log(Ready to learn);`, select **Run & check**. A **GUIDED
   RETRY** panel appears with the line-1 quotes hint and a smaller worked
   example; the draft stays in the editor and **Show solution** remains closed.
3. Select **Retry with my code**, fix the code, and run again. The panel clears
   and the lesson passes.
4. Repeat on `reading-code` and `values-types`, including both wrong answers
   listed above.

## Limits

- Automated headless Edge at 390x844 and 1440x900 against both `--source`
  and the built app, not a physical phone or human study.
- The guided retry matches the six authored common mistakes by code/output
  rules. Other wrong answers use the lesson's generic hint and worked example.
- The guided-retry panel is not persisted across reloads; the draft is. This
  matches the checkpoint's run-local result and replay behavior.
- `Show solution` still requires at least one run attempt (pass or fail) before
  it reveals; this preserves the original "try once" guard while making the
  solution available during a retry.
- The card changes only the first three lessons; later lessons do not have
  `guidedRetry` metadata and keep their existing hint/solution behavior.

## Rollback

Revert the `guidedRetry` blocks and `guidedRetryFor` export in
`app/curriculum.js`, the guided-retry panel/wiring in `app/learn.js`, and the
FLOW08 CSS block at the end of `app/learn-redesign.css`. Then delete:

- `tests/flow08-guided-retry.test.js`
- `tools/flow08-guided-retry-check.mjs`
- `docs/flow08-guided-retry.md`

Rebuild route assets if the slice was built. No routes, storage keys or data
migrations changed.
