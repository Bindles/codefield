# Free AI study guides in Book Studio

Book Studio can turn an imported book into a study guide: an overview, a
promise, goals, a focus and objectives for every chapter, a check question with
an answer, and next steps. The guide is saved as book metadata beside the
reader. It never rewrites the imported text.

Status: delivered on 14 December 2026. The guide builder works with no key and
no server setup. Standard import stays the default. A small nudge in the
import view offers the AI guide when it can run.

## What the learner sees

- **Standard import stays the starting mode.** It extracts the book on this
  device and never calls a model.
- **A nudge appears when the guide can run.** When the import view opens in
  standard mode with no review, and the builder resolves to free public AI, the
  view shows **Free AI is ready · no key.** with a **Use AI guide** button. When a
  server model is ready, the same strip names it (**Server AI is ready ·
  model**). The button switches to **Agent-guided import**. The nudge is not a
  one-time dismissal; it appears whenever those conditions hold.
- **The guide builder defaults to Free public AI.** It needs no key and
  rotates across public services. **Auto** is available when a ready server
  model should win first; it uses the server, then free public AI, then the
  local guide.
- **Long books are built in batches.** The guide request splits chapters into
  groups of three. Each answer stays small enough to finish, and the parts
  merge into one guide. If an answer still stops early, its complete chapters
  are kept and the rest come from the local guide. If a batch fails, the other
  batches stay; only the failed batch's chapters use the local guide, and the
  status says how many chapters came from the model.
- **The builder is resolved fresh before it is named and again before a send.**
  Auto and Codefield server AI check `/api/ai/status?refresh=1` each time the
  nudge, the guided note, the review cost line or the reader status is
  rendered. **Build study guide** and **Rebuild guide** resolve once more,
  render that resolution in the review cost line or the reader status, and
  send the guide request to exactly that builder. If the server went away, the
  review line updates to the free public cost before the request leaves.
- **The cost is shown before the request.** The provider note names the
  recipient for each choice. The nudge and the provider note say that free
  public AI is a public, rate-limited service. The review card's builder line and the
  explicit Free provider note carry the limits: the keyless routes rotate
  automatically and each can be rate-limited. The reader status says that
  questions and a guide rebuild send chapter excerpts to them. Local says that
  no excerpts are sent. Gemini names Google and shows its key field only for
  Gemini. The rotation wording lives in one constant, `FREE_ONLINE_LIMIT` in
  `app/free-ai.js`; the coach note, provider note, cost line and reader status
  all use it.
- **Explicit choices do not switch recipients.** If a chosen server model is
  missing or a model request fails, the local guide answers and the status
  says why. The free public model is the default. Auto also uses it when no
  server model is ready.
- **A failed rebuild keeps a saved agent guide.** When a reader rebuild's model
  call fails or is rate-limited, the saved agent guide stays in place and the
  status says it was kept. An explicit Local rebuild still replaces it.
- **Reader questions use the server or free public AI.** With Auto, **Explain
  this chapter**, **Quiz me** and **What next?** use a ready server model, or
  free public AI when no server is ready and the browser is online. With Free
  public AI, they use the free rotation. Gemini
  builds the saved guide only; live questions need a server model or Free
  public AI, and the status says so. The status line names the source. If the
  free request is rate-limited or fails, the answer comes from the saved plan
  with a notice. If the builder changed since the dialog opened (for example a
  ready server went down), the reader shows the free public cost and answers
  from the saved plan on that click; the next click uses free public AI.
- **The guide adds practice.** A chapter without an exercise receives one
  guided manual exercise built from its listing and the guide entry. The book
  text, listings and page provenance stay as extracted.

## What is sent, and how much

- The guide request sends at most 18,000 characters of book evidence: the
  title, authors, language, chapter ids and titles, and bounded excerpts of
  prose, listings and exercises. It does not send the whole file.
- The free public request sends only that evidence and the fixed guide prompt.
  Its body has only `model`, `messages` and `stream`; it sends no key, cookie or
  account data (`credentials: 'omit'`).
- Reader questions send the saved guide entry and the bounded evidence for the
  current chapter.
- The public model is best-effort. The local guide is the guarantee.

## Proof

- `node tools/book-ai-probe.mjs` (or `npm run probe:book-ai`) is the repeatable
  live probe. It sends one real guide request to the free public model with
  the real prompt and a two-chapter Ruby sample. It is deliberately not part
  of the default checks.
- Live result on 14 December 2026: success in **271 ms**, **2,342
  characters**, **490 characters of evidence**, 4 goals, 2 next steps and a
  valid guide for both chapters. Each chapter got a prediction, a specific
  edit (`2 + 2` to `2 + 3`; `"Ada"` to `"Grace"`) and an explained answer. The
  probe also caught a parser bug: the model wrote a fenced code block inside a
  JSON string, and the old parser mistook it for a wrapper fence.
  `jsonObjectFromText` now matches braces inside strings first, and
  `tests/book-agent.test.js` covers the case.
- `tests/book-guide-ai.test.js` checks the provider rule, the cost notes, the
  review cost line and the reader status.
- `node tools/book-ai-check.mjs` runs the real Book Studio in headless Edge
  with a fresh profile. It stubs only the public endpoint and `/api/ai/status`
  (no real model call). It checks the nudge and its cost, the free default,
  the guided note, the free guide build, the review cost line, the two chapter
  entries, the practice exercises, the unchanged book text, the free request
  body and headers, the free reader answer, the local fallback on HTTP 429, a
  failed rebuild that keeps the saved agent guide, the Local and Gemini notes,
  a ready server model named in the nudge, and a standard import where the
  server goes away before Build: the review shows the free public cost, no
  request is sent until Build, and Build then uses free public AI. Result on
  15 December 2026: **45/45 checks, 0 console errors**.
- `node tools/book-guide-score.mjs` scores guide completeness on a
  six-chapter book. Result on 15 December 2026: no agent **100/100**,
  fallback Codefield agent (free rotation, live) **100/100**, with all six
  chapters from the model. The Gemini path is **not measured** without
  `GEMINI_API_KEY` or `GOOGLE_API_KEY`; the tool prints N/A and the evidence
  names it. With a key it makes a live call. The tool fails below 95 and
  writes `.cache/qa/book-guide-score.json`. This is a structure and coverage
  gate, not a prose quality review; `agentChapters` in the evidence shows how
  many chapters came from the model.
- Existing checks still pass: `node tools/free-ai-check.mjs` (23/23),
  `node tools/free-ai-nudge-check.mjs` (23/23), and the focused unit run
  (`book-guide-ai`, `book-agent`, `book-import`, `free-ai`, `free-ai-nudge`,
  `ai-fallback`) 41/41.

## Limits

- Each batch's evidence window is 18,000 characters. A long book is split
  into batches of three chapters, so one cut answer cannot lose the whole
  guide. Dense batches may get shorter later-chapter evidence; a missing guide
  entry falls back to the local entry.
- The free public service can be slow, return malformed text, or rate-limit. A
  cut reply keeps its complete chapters; a failed batch affects only its own
  chapters. The rest come from the local guide. If no chapter survives, the
  whole guide falls back to the local guide. A reader question falls back to
  the saved plan.
- The free routes are public and can be slow, rate-limited or unavailable.
  The guide request and reader questions rotate through the keyless routes in
  `app/free-ai.js` (Free.ai first, then backup services) and keep the saved
  plan or local guide as the fallback. Limits can change, so re-run the live
  probe if you need current behavior.
- No learner study was run, so this page does not claim a learning gain.
- The browser check stubs the public endpoint and the local server status. No
  real server model or Gemini call is part of that check.

## Check

```bash
node --test tests/book-guide-ai.test.js tests/book-agent.test.js
node tools/book-ai-check.mjs
node tools/book-guide-score.mjs  # local, live free, Gemini stub/key
node tools/book-ai-probe.mjs   # one real free request, optional
```
