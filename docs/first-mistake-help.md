# FLOW02 · Give useful help on the very first mistake

## Outcome

A fresh Learn profile that fails the first checkpoint syntax error now gets a
specific, offline answer from both help entry points:

- Inline **Ask about code → Ask with code** after the provider completion
  request fails.
- **Help dock → Brain → Explain this failure** with **Share code with
  provider** off (the default for the public free provider).

Both paths name line 1 and the missing `)`, then give one runnable correction:

```javascript
console.log('Ready to learn')
```

The answer is labelled as the offline coach, needs no login, key or model
picker, and never replaces the learner's draft.

## What was wrong

1. `editor-help.js` captured only code, language and selection. It did not pass
   the latest run error to the coach, and it sent `ambientTask: 'explain'` with
   the label `Explain selection`. The offline retrieval tutor saw "What is
   wrong with this line?" as a concept question and answered **"No local concept
   note for that yet… Closest practice: Count non-empty lines"**.
2. `offlineTaskForLabel('Explain this failure')` matched `explain` before
   `failure`, so the Brain failure action was treated as explanation.
3. `offline-knowledge.js` let concept/practice retrieval answer even when the
   context held a failed run, and `brain.js` loaded lazily could miss the
   failure event already dispatched on the page.
4. `ai.js` only treated a prompt as editor-related when no explicit focus
   context existed. A Brain action with a focus context and sharing off could
   still call the provider.

## Changes

- `app/offline-coach.js` — failure labels and contexts route to diagnosis;
  diagnosis and hint output now include a runnable fix when the diagnostic
  locates an unclosed bracket or quote; explicit explanation requests switch to
  diagnosis when a failed run is in context.
- `app/offline-knowledge.js` — a failed run with visible source stays on the
  deterministic diagnosis path instead of returning a generic concept or
  closest-practice answer; quiz and recommendation requests are unchanged.
- `app/editor-help.js` — reads the latest visible failed run
  (`latestRunFailure`), adds its error/output to the help context, asks as
  `diagnose` when a failure exists, updates the default question to "What is
  wrong with this line?", and keeps the explicit provider/offline choice.
- `app/ai.js` — with sharing off, an explicit focus context or editor-related
  prompt is answered locally instead of calling the provider. The selected
  provider and share toggle are preserved.
- `app/brain.js` — Brain reads a visible failed checkpoint/result when it loads
  on first use, so Help after an error offers **Explain this failure**; the
  captured failure code is kept in focus context.
- `tests/first-mistake-help.test.js` — 9 focused tests for routing, inline and
  Brain contexts, runnable paren/quote fixes, DOM failure capture, and
  sharing-off stripping.
- `tools/first-mistake-check.mjs` — fresh-profile browser check for both paths
  at 390x844 and 1440x900.

## Reproduction

1. Open `http://127.0.0.1:8766/app/learn.html` in a fresh profile.
2. At 390 px select the **Code** tab. Replace the checkpoint with:
   `console.log('Ready to learn'` and select **Run & check**.
3. Inline path: open **Ask about code**, block the public provider completion
   endpoints, ask "What is wrong with this line?" and select **Ask with code**.
4. Brain path: open the **Help** dock, confirm the coach has **Share code with
   provider** off, select **Explain this failure**, and inspect the answer and
   network log.

## Observed results

Final unit suite:

```text
node --test tests/offline-coach.test.js tests/offline-knowledge.test.js tests/brain.test.js tests/ai-context.test.js tests/first-mistake-help.test.js
# 54 tests, 54 pass, 0 fail; exit 0
```

Browser check, run against an isolated clean build of the same source in a
temporary copy (`http://127.0.0.1:8899`; no shared build output was touched):

```text
node tools/first-mistake-check.mjs http://127.0.0.1:8899
# Passed 4/4 fresh-profile checks; exit 0
```

- 390x844 inline: 8 blocked provider completion requests; status
  `Offline coach · in this browser`; answer names line 1, column 12,
  `SyntaxError: missing ) after argument list`, "Add the missing `)` at the
  end of line 1" and the runnable `console.log('Ready to learn')`; draft stayed
  `console.log('Ready to learn'`.
- 1440x900 inline: same, 8 blocked completion requests.
- 390x844 and 1440x900 Brain: Help dock offered **Explain this failure**;
  provider stayed `free`, sharing stayed off, **0** provider network requests
  were observed after opening Help; the answer was labelled offline, included
  the local-only notice and the same line/fix; draft was unchanged.

### Integrated built-server result

After the one full integration build (`npm run build`, 30 route entries), the
shared server at `http://127.0.0.1:8766` passed
`node tools/first-mistake-check.mjs http://127.0.0.1:8766`: exit 0, 4/4 checks
at 390x844 and 1440x900. Inline still blocked 8 completion requests per width
and returned the line-1 `)` fix; Brain with sharing off made 0 provider
requests, offered "Explain this failure", kept the draft and showed the same
fix. Combined focused suite: 54/54 pass.

## What leaves the browser

- **Share code with provider OFF (Brain / coach):** the question and Brain
  context are answered by the local offline coach. The check asserts zero
  requests to any public provider host or completion endpoint after Help opens
  and the action runs. Code, output and error stay in the browser; local static
  asset and local API requests for the page itself still occur normally.
- **Inline "Ask with code" while online:** this is an explicit share action. It
  sends the selected editor excerpt (up to 6000 characters), language, scope,
  the question, and, when a failed run is visible, the bounded error text to the
  selected provider. The panel status says where the excerpt goes. Nothing is
  sent until the learner chooses **Ask with code**.
- **Provider failure or "Offline":** the fallback answer is computed locally and
  labelled `Offline coach · in this browser` / `Offline coach · free local
  analysis`; no provider text is shown when the request fails. With sharing
  off, `offlineReply({includeCode: false})` still strips code, output and
  error fields (covered by tests).

## Limits

- Automated proxy on Edge at 390x844 and 1440x900, not a human study.
- The browser check covers the JavaScript first checkpoint syntax error and the
  Brain sharing-off action. Other languages and complex multi-line syntax
  repairs fall back to the existing diagnostic hint; the synthetic correction
  is limited to a single unclosed bracket or quote line.
- `answerAddressesFirstError` asserts the line, error cause, runnable fix and
  absence of setup/off-topic text; it does not judge prose quality.
- The built-server check passed on the integrated tree. It did not test human
  reviewers or every provider failure mode.

## Files

- `app/offline-coach.js`
- `app/offline-knowledge.js`
- `app/editor-help.js` (untracked before this card; edit the working copy)
- `app/ai.js`
- `app/brain.js`
- `tests/first-mistake-help.test.js`
- `tools/first-mistake-check.mjs`
- `docs/first-mistake-help.md`

## Rollback

Remove `tests/first-mistake-help.test.js`, `tools/first-mistake-check.mjs` and
this document. Revert the edits in `app/offline-coach.js`,
`app/offline-knowledge.js`, `app/editor-help.js`, `app/ai.js` and
`app/brain.js`. Because `app/editor-help.js` is currently untracked, restore
its prior content from your working snapshot rather than `git checkout`.
