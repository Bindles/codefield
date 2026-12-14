# Free AI study guides in Book Studio

Book Studio can turn an imported book into a study guide: an overview, a
promise, goals, a focus and objectives for every chapter, a check question with
an answer, and next steps. The guide is saved as book metadata beside the
reader. It never rewrites the imported text.

Status: delivered on 14 December 2026. The guide builder now works with no key
and no server setup. Standard import stays the default. A small nudge in the
import view offers the AI guide when it can run.

## What the learner sees

- **Standard import stays the starting mode.** It extracts the book on this
  device and never calls a model.
- **A nudge appears when the guide can run.** On a first visit, online, the
  import view shows **Free AI is ready · no key** with a **Use AI guide**
  button. The button switches to **Agent-guided import**. When a server model
  is ready, the nudge names that model instead.
- **The guide builder defaults to Auto.** Auto uses a ready server model, then
  the free public model, then the local guide. No key is needed for any of them.
- **The cost is shown before the request.** The provider note, the nudge and
  the review card's builder line say that free public AI sends chapter titles
  and excerpts to a public, rate-limited service: about one request every 45
  seconds and 100 replies a day per network. The same line is visible before
  **Build study guide** and **Rebuild study guide**. Local says that no excerpts
  are sent. Gemini names Google and shows its key field only for Gemini.
- **Explicit choices do not switch recipients.** If a chosen server model is
  missing or a model request fails, the local guide answers and the status says
  why. The free public model is used by Auto, or when Free public AI is chosen.
- **Reader questions use the same choice.** **Explain this chapter**, **Quiz
  me** and **What next?** use the server model, or free public AI when Auto is
  online with no server. The status names the source. If the free request is
  rate-limited or fails, the answer comes from the saved plan with a notice.
- **The guide adds practice.** A chapter without an exercise receives one
  guided manual exercise built from its listing and the guide entry. The book
  text, listings and page provenance stay as extracted.

## What is sent, and how much

- The guide request sends at most 18,000 characters of book evidence: the
  title, authors, language, chapter ids and titles, and bounded excerpts of
  prose, listings and exercises. It does not send the whole file.
- The free public request sends only that evidence and the fixed guide prompt.
  It sends no key, no cookies and no account data.
- Reader questions send the saved guide entry and the bounded evidence for the
  current chapter.
- The public model is best-effort. The local guide is the guarantee.

## Proof

- A live probe of the free public model on 14 December 2026 used the real guide
  prompt and a two-chapter sample book. It returned valid JSON in 9.5 s (2,335
  characters): both chapter ids, a practical prediction and edit question with
  answers for each chapter, 3 goals and a short overview. `parseAgentGuide`
  accepted it as an agent guide for `openai-fast`.
- `tests/book-guide-ai.test.js` checks the provider rule and the cost notes.
- `node tools/book-ai-check.mjs` runs the real Book Studio in Edge with a fresh
  profile. It blocks the local server status so free is the default, imports a
  sample Markdown book in guided mode, and stubs only the public endpoint. It
  proves the nudge, the default provider, the cost notes, the review builder
  line, the free guide, the chapter entries, the practice exercises, the
  unchanged book text, the free reader answer, the local fallback on HTTP 429,
  the local and Gemini notes, and a standard-import **Build study guide** that
  uses free public AI with the cost still visible. Result on 14 December 2026:
  **36/36 checks, 0 console errors**.
- The existing AI checks still pass: `node tools/free-ai-check.mjs` (23/23) and
  `node tools/free-ai-nudge-check.mjs` (23/23).

## Limits

- A larger or denser book has the same 18,000-character evidence window, so
  later chapters may get shorter evidence. A chapter with no guide entry falls
  back to the local entry.
- The free public service can be slow or rate-limited. The guide then falls
  back to the local guide, and a reader question falls back to the saved plan.
- No learner study was run, so this page does not claim a learning gain. It
  proves the path works and names its cost.
- The browser check stubs the public endpoint and the local server status. No
  real server model or Gemini call is part of that check.

## Check

```bash
node --test tests/book-guide-ai.test.js tests/book-agent.test.js
node tools/book-ai-check.mjs
```
