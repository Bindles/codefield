# Free AI by default

Related card: **AI02 — Support optional Gemini and offline fallback.** This page
records the default free path. The card stays open for the wider fallback
contract.

Status: delivered on 14 December 2026. The coach starts on a keyless public
model. If that model fails, the offline coach answers in place. The selected
provider does not change.

## What the learner sees

- The first coach open needs no key and no setup. If no server model is ready,
  the provider is **Free public AI · no key** and the model is `openai-fast`.
  A ready server model still wins; free is the fallback when it is not there.
- A saved **Codefield AI (server)** choice is kept only while the server answers.
  When the status endpoint reports no model, the coach picks the free public
  model. It does not open a local server setup form.
- **Include code** starts off. The public service receives the question and
  workspace evidence, but not the source code, until the learner ticks the box.
- If the free request times out, is rate-limited, is blocked, or returns no
  text, the answer comes from the offline coach. A short notice says why.
- The provider stays **Free public AI**. The next question tries the free model
  again. **Retry with model** repeats the failed request on purpose.
- An automatic offline fallback does not pin the offline coach. The next online
  visit returns to the free model. Choosing **Offline coach** yourself keeps it
  selected.
- A keyed provider keeps an authentication error visible, so the learner can
  fix the key. The error card still offers **Use free offline coach**.

## Why this is safe

- The free endpoint is public and rate-limited. The UI says so before the first
  request.
- Source code is opt-in. With the box off, earlier chat turns are not sent
  either; only the current question and filtered workspace evidence go out.
- The offline coach runs in the browser. It reads the same bounded context,
  reuses the strict analyzer and diagnostic parser, and sends nothing.
- The fallback never claims that code ran. It uses the same evidence rules as
  the rest of the coach.

## Limits

- The public model is best-effort. It can be slow, rate-limited or unavailable.
  The offline coach is the guarantee, not the public model.
- The offline coach is deterministic guidance, not a language model. It cannot
  answer every open-ended question.
- No account, key or paid plan is needed for either path.
- The public service is not a private processor. Keep **Include code** off for
  private work.

## Check

```bash
node --test tests/free-ai.test.js tests/ai-fallback.test.js
node tools/free-ai-check.mjs
```

The browser check clears saved settings, opens the coach, and proves the free
provider, model, status, code-off state and chat view. It then blocks the public
endpoint, asks a question, and proves the offline coach answers while the free
provider stays selected. It seeds a saved server choice, blocks the server
status endpoint, and proves the free provider is selected with no local setup
form. The next pass blocks the provider list too, to cover the fallback path.
It then stubs a ready server status and proves the saved server choice is kept,
so the free fallback cannot take over a live server. Result on 14 December
2026: **23/23 checks, 0 console errors**. The check runs without a real server
model; the ambient path is in [ai-ambient.md](ai-ambient.md).

On the same day the public endpoint returned HTTP 200 for a one-word test
prompt, and the fixed `openai-fast` alias answered `ready`. The unit tests do
not call the network; they check the default settings and the fallback policy.
