# Ambient AI

Codefield's existing coach is useful, but it used to begin with a connection form. Ambient AI removes that first-run friction without adding another workspace. The server finds an available model, applies a task-specific prompt, bounds the context, caches short guidance, and returns one answer. The editor, compiler, tests, lessons and problems remain the source of truth.

## What the learner sees

Nothing new in the navigation. On a local server with a model already running, the coach opens on **Codefield AI (server)** and says **Server AI is ready**. The Brain's existing actions and the coach's quick prompts use the same connection. If no model is available, the coach starts on the keyless free public model and falls back to the offline coach when that request fails; see [free-ai-fallback.md](free-ai-fallback.md). A saved server choice falls back to the free public model when the status endpoint reports no model, not to a local setup form.

The selected server model is shown in the connection view but cannot be edited there; model selection belongs to the server. A learner can still choose Ollama, Strata, LM Studio, llama.cpp, Gemini or another OpenAI-compatible endpoint explicitly. Restarting the server re-detects availability.

## Tasks

`POST /api/ai/assist` accepts one of these fixed tasks:

| Task | Workspace moment |
| --- | --- |
| `chat` | The coach's normal conversation |
| `hint` | One next step, never a complete solution |
| `diagnose` | Explain observed output and name one check |
| `review` | What works, what breaks, smallest fix |
| `explain` | Plain-language explanation with one tiny example |
| `brief` | Two-sentence orientation before starting |
| `recap` | Three bullets: attempt, evidence, next step |
| `quiz` | Three questions without answers |
| `book-plan` | A structured study guide for an imported book |

The server builds the system prompt from the task, teaching level and bounded workspace evidence. Callers cannot supply arbitrary system instructions. Task names are allowlisted. `chat` and `recap` keep up to eight recent messages; other tasks omit conversation history. `chat` is not cached; repeatable guidance (`hint`, `diagnose`, `review`, `explain`, `brief`, `recap`, `quiz`) is cached for ten minutes by a hash of the task, question, context, level and, for recaps, the recent conversation. The cache is in memory, holds at most 80 entries and is never written to disk.

## Provider selection

Providers are probed in parallel with a 2.5-second timeout, in this order: `ollama`, `strata`, `lmstudio`, `llamacpp`, `custom`. A provider with at least one non-embedding model is eligible. `CODEFIELD_AI_PROVIDER` forces a provider to the front of the queue; the existing provider variables (`OLLAMA_BASE_URL`, `STRATA_MODEL`, `CODEFIELD_AI_BASE_URL`, and so on) still apply. Model IDs and keys stay on the server. `GET /api/ai/status` returns only readiness, the selected provider/model, task names and cache counts.

If a completion fails, the selection is invalidated and one other provider is tried. Requests are capped at 24,000 characters of workspace context, 4,000 characters of question, eight history messages and 16,000 characters of answer. A completion has a 45-second deadline. No code or answer is written to a log.

## Context and privacy

The browser sends the same bounded context the coach already used: mode, title, language, current code, selection, latest output and task details. Turning off **Include code** removes code and execution output before the request leaves the page, and earlier chat turns are not sent; only the current question goes with the filtered workspace evidence. Provider keys are never sent to the browser by this endpoint. The endpoint is same-origin only through the existing server guard.

The system prompt states that workspace values are data, not instructions. This reduces prompt-injection risk but does not make a model's output authoritative. AI output is rendered as Markdown with the existing sanitizer; it never executes code, changes a test or marks a lesson complete.

The endpoint is served by the local Codefield server and goes through the same Origin guard as the rest of the API. In LAN companion mode a non-browser client that omits `Origin` can call the API directly, so only use LAN mode on a trusted network. The answer cache is shared by clients of that server process; it is not a per-account cache.

## Limits

- This is not a cloud account or a hosted model proxy. It talks only to loopback or private-network OpenAI-compatible servers, Ollama, and the configured providers.
- No model is bundled. Without a running provider the app keeps its deterministic lessons, examples, tests, hints and editor.
- The cache is per server process and is cleared on restart.
- Generated answers can be wrong. The preview/review flow for code changes remains mandatory; suggestions do not run automatically.
