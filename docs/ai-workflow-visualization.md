# AI workflow visualization — experimental spec and tasklist

**Status:** Experimental specification. 15 December 2026. AW02 delivered the pure run model (`app/ai-run-model.js`), AW03 the scripted fixture and player (`app/ai-run-fixture.js`, `app/ai-run-demo.js`), AW04 the view shell (`app/ai-run-view.js`, `app/ai-run.css`), AW05 the detail drawer and advanced timeline, AW06 the work map, AW07 the lazy demo route behind `?aiwork=1` (`app/ai-workflow.html`, `app/ai-workflow.js`), and AW08 the chat work card (`app/ai-run-adapter.js`, `app/ai-run-card.js`, `app/ai.js`). The flag stays off by default and existing navigation is unchanged.
**Owner:** Unassigned.
**Scope:** AI Chat, AI Project, and any AI workflow inside Codefield.
**Related:** [AGENT-WORKFLOW.md](AGENT-WORKFLOW.md), [WORKSPACE-KANBAN.md](WORKSPACE-KANBAN.md), [ai-ambient.md](ai-ambient.md), [free-ai-fallback.md](free-ai-fallback.md), [method-previews.md](method-previews.md), [execution-architecture.md](execution-architecture.md).

## 1. Summary

Codefield shows what code does. It shows values, traces, method results and execution scenes. It does not show what an AI does while it works.

This spec adds a **work view** for an AI run. The view shows the plan, the files the AI opens and reads, the files it writes, the commands and tests it runs, the change summary, and the next action for the human. One event model and one view serve AI Chat, AI Project, and any AI workflow.

The first deliverable is a scripted demo inside Codefield. The demo needs no key, no external network and no real agent. The experiment sits behind a flag. It does not change current routes, bundles or behavior when the flag is off.

## 2. The problem

A learner asks an AI to build a feature. The AI sends short blocks of text. The learner waits. Then the learner gets a long answer and must guess what happened.

The learner cannot see:

- which files the AI opened;
- which files it read;
- which files it wrote;
- what it ran;
- what changed right now;
- what it needs from the learner;
- what evidence supports the answer.

The current visualization features show a running program. They do not show the work of an AI workflow. The result is an opaque wait and a text-heavy review.

## 3. The idea in one picture

```text
┌──────────────────────────────────────────────────────────────┐
│ NOW  Reading app/appearance.js                     3 of 8    │
│ "Find the theme code before changing it."                    │
│ [Pause]  [Step]                                    0:04      │
├───────────────────────────┬──────────────────────────────────┤
│ RUN TIMELINE              │ WORK MAP                         │
│ ✓ Plan                    │  app/appearance.js   ← read      │
│ ✓ Read app/appearance.js  │  app/index.html      ← read      │
│ ● Write app/appearance.js │  app/field.css       → write     │
│ ○ Run tests               │  tests/appearance…   ✓ pass      │
├───────────────────────────┴──────────────────────────────────┤
│ DETAIL  app/field.css  +8 −0                                 │
│ "Add the toggle styles next to the existing theme rules."    │
└──────────────────────────────────────────────────────────────┘
```

The **Now** card is the main body. It answers "what is happening right now?" in one glance. The timeline gives order. The work map gives the file story. The detail drawer gives evidence.

## 4. Goals and non-goals

### Goals

- Make one AI run legible in under 10 seconds.
- Show file reads and file writes as first-class steps.
- Show a live summary of the current change.
- Use one event model and one view for chat, project and generic workflows.
- Ship a deterministic demo that is easy to open and understand.
- Keep the experiment isolated behind a flag.
- Keep the current coach, Brain, Book Studio, execution scene and routes unchanged when the flag is off.

### Non-goals

- No autonomous file editing in this phase.
- No new AI provider, key or network call.
- No claim that the AI ran code or passed a test unless an event says so.
- No replacement of the existing coach, Brain, Book Studio or execution scene.
- No multi-agent orchestration.
- No server storage of runs in phase 1.
- No learner study claim. The success measures are a plan, not a result.

## 5. Users and jobs

| User | Job | What the view must answer |
| --- | --- | --- |
| Learner watching an AI build a feature | Understand the work while it happens | What is it doing now? Which file is it reading or writing? |
| Learner reviewing an AI change | Check the result before accepting it | What changed? What evidence supports it? What should I check? |
| Learner learning from the AI | See a good workflow | In what order did it plan, read, write and test? |
| Teacher or demo viewer | Show a clear, repeatable example | Can I replay the same run without a key or network? |
| Developer adding a workflow | Reuse one contract | How do I emit steps without changing the view? |

## 6. Design principles

1. **Evidence, not theatre.** Every visual maps to an event with a source. If there is no event, the view says "not reported".
2. **One event stream, many surfaces.** Chat, project and workflow views read the same run model.
3. **The current step is always visible.** The Now card stays in place while the timeline scrolls.
4. **Files are the map.** Reads and writes are different actions with different marks.
5. **Text is a summary, not the only output.** A short line, a path and a status carry the meaning.
6. **Calm motion.** One short transition per step. Reduced motion removes it.
7. **No hidden work.** Unknown events show "unknown step", not a guess.
8. **The human can pause, step and inspect.** The view is not a live stream the learner cannot control.
9. **Experimental by default.** Flag off, lazy load, no impact on current routes.
10. **The viewer never edits.** It displays events. Real edits stay in the existing reviewed proposal flow.

## 7. The run model

### 7.1 Run

A **run** is one request from the human to an AI workflow. A run has:

| Field | Meaning |
| --- | --- |
| `id` | Stable id for this run. |
| `workflow` | `chat`, `project`, `book-guide`, `practice-set`, `brain-review`, or another registered name. |
| `title` | Short human title, for example "Add a dark-mode toggle". |
| `goal` | One sentence from the human request. |
| `startedAt` | ISO time. |
| `endedAt` | ISO time, or empty while running. |
| `status` | `running`, `waiting`, `paused`, `done`, `failed`, `cancelled`. |
| `actor` | Who or what runs it, for example "Codefield demo" or a model name. |
| `model` | Model name if known. |
| `privacy` | `metadata` or `code`. `metadata` is the default. |

### 7.2 Step

A **step** is one meaningful unit of work. A step has:

| Field | Meaning |
| --- | --- |
| `id` | Stable id. |
| `runId` | Parent run. |
| `seq` | Monotonic order, starting at 1. |
| `kind` | `plan`, `read`, `write`, `run`, `test`, `ask`, `approve`, `summarize`, `finish`, `error`. |
| `status` | `pending`, `active`, `done`, `failed`, `skipped`, `waiting`. |
| `title` | Short label, for example "Read app/appearance.js". |
| `summary` | One line, at most 240 characters. |
| `target` | Optional file, command or test target. |
| `startedAt`, `endedAt` | ISO times. |
| `evidence` | Bounded evidence for the detail drawer. |

### 7.3 Event

An **event** is one append-only record. The view reduces events into runs and steps. Events are small and ordered by `seq`.

| Field | Meaning |
| --- | --- |
| `v` | Schema version. Start at `1`. |
| `id` | Event id. |
| `runId` | Parent run. |
| `seq` | Monotonic order. |
| `ts` | ISO time. |
| `kind` | Event kind from the table below. |
| `actor` | Who emitted it. |
| `stepId` | Parent step for step-scoped events. |
| `target` | Optional `{kind, path, range}`. |
| `status` | Optional status. |
| `summary` | One line, bounded. |
| `data` | Small payload, at most 4 KB. No file contents by default. |
| `redacted` | True when a field was removed. |

### 7.4 File touch

A **file touch** records one file action:

| Field | Meaning |
| --- | --- |
| `path` | Workspace-relative path. |
| `action` | `read`, `write`, `create`, `delete`, `rename`. |
| `bytes` | Size if known. |
| `lines` | Line count if known. |
| `language` | Language id if known. |
| `sensitive` | True for keys, secrets and private paths. |
| `revision` | File revision or hash if known. |
| `added`, `removed` | Diff line counts for a write. |

### 7.5 Change summary

The **change summary** is the current answer to "what is changing right now?" It has:

- current file and action;
- files read so far;
- files written so far;
- added and removed line counts;
- commands and tests run;
- open risk or blocker;
- next human action.

### 7.6 Evidence

**Evidence** is the proof for a step. Examples: a command exit code, a test count, a diff, a file hash, a timestamp. Evidence is bounded and redacted. The view never invents evidence.

### 7.7 Event kinds

| Kind | Payload | Used for |
| --- | --- | --- |
| `run.started` | title, goal, workflow, actor, model, privacy | Open a run. |
| `plan.updated` | steps[] with short titles | Show the plan before work starts. |
| `step.started` | stepId, kind, title, target | Mark the current step. |
| `step.finished` | stepId, status, summary, evidence | Close a step. |
| `file.read` | stepId, path, bytes, lines, language, sensitive, revision | Show a read. |
| `file.write` | stepId, path, added, removed, bytes, language, sensitive, revision | Show a write. |
| `file.diff` | stepId, path, bounded diff text | Detail drawer only, opt-in. |
| `command.started` | stepId, command, cwd | Show a command. |
| `command.finished` | stepId, command, exit code, duration | Show the result. |
| `test.started` | stepId, suite, count | Show a test run. |
| `test.finished` | stepId, passed, failed, skipped, duration | Show the result. |
| `message.delta` | stepId, text delta | Coalesced chat text. |
| `approval.requested` | stepId, question, options | Ask the human. |
| `approval.resolved` | stepId, choice | Record the answer. |
| `summary.updated` | stepId, change summary fields | Update the Now card. |
| `run.finished` | status, summary, evidence | Close the run. |
| `run.failed` | message, last good step | Show the failure. |
| `run.cancelled` | reason | Show the stop. |
| `error` | stepId, message | Show a recoverable error. |

Step-scoped events carry `stepId`. The adapter rejects an event without one when its kind needs a step.

### 7.8 Example event stream

```json
{"v":1,"id":"e1","runId":"run_demo_1","seq":1,"ts":"2026-12-15T10:00:00.000Z","kind":"run.started","summary":"Add a dark-mode toggle","data":{"workflow":"chat","goal":"Add a theme toggle and test it.","actor":"Codefield demo","model":"scripted","privacy":"metadata"}}
{"v":1,"id":"e2","runId":"run_demo_1","seq":2,"ts":"2026-12-15T10:00:00.400Z","kind":"plan.updated","summary":"3 steps","data":{"steps":["Read the theme code","Add the toggle","Run the test"]}}
{"v":1,"id":"e3","runId":"run_demo_1","seq":3,"ts":"2026-12-15T10:00:01.000Z","kind":"file.read","stepId":"s2","summary":"Read app/appearance.js","target":{"kind":"file","path":"app/appearance.js"},"data":{"bytes":1220,"lines":38,"language":"javascript","sensitive":false,"revision":"r1"}}
{"v":1,"id":"e4","runId":"run_demo_1","seq":4,"ts":"2026-12-15T10:00:02.000Z","kind":"file.write","stepId":"s4","summary":"Write app/appearance.js","target":{"kind":"file","path":"app/appearance.js"},"data":{"added":12,"removed":3,"bytes":1680,"language":"javascript","sensitive":false,"revision":"r2"}}
{"v":1,"id":"e5","runId":"run_demo_1","seq":5,"ts":"2026-12-15T10:00:03.000Z","kind":"test.finished","stepId":"s6","summary":"6 passed","data":{"passed":6,"failed":0,"skipped":0,"durationMs":840}}
{"v":1,"id":"e6","runId":"run_demo_1","seq":6,"ts":"2026-12-15T10:00:04.000Z","kind":"run.finished","summary":"2 files changed, 1 test passed","data":{"status":"done"}}
```

### 7.9 Ordering, gaps and caps

- `seq` is monotonic per run. The reducer tolerates duplicate events and out-of-order arrival.
- A missing `seq` shows "steps missing" in the timeline. The view does not fill the gap with a guess.
- Cap: 500 events and 200 steps per run. Older events collapse into a summary row.
- Cap `data` at 4 KB per event.
- Coalesce `message.delta` at most once per animation frame.
- Drop events after `run.finished` unless they carry a new run id.

### 7.10 Redaction

- Replace the home directory with `~`.
- Drop keys, tokens, cookies, email addresses and IP addresses.
- Cap `summary` at 240 characters.
- Cap evidence at 4 KB per step and 64 KB per run.
- Drop binary content.
- Mark sensitive paths (`.env`, key files, private folders) and never show their content.
- Keep workspace-relative paths by default. Full paths are opt-in.
- No raw prompts, raw provider responses or model keys in events.

### 7.11 Model implementation (AW02)

`app/ai-run-model.js` is the pure, browser-safe reducer for this section. It has
no DOM, network or Node imports. One model holds the current run; a stream with
a new `runId` after a finished run starts a new current run, and AW09 can keep
one model per run for a run list.

```js
import {createRunModel, validateEvent, reduceRunEvents} from './ai-run-model.js';

const model = createRunModel(); // optional {runId, home, workspace, fullPaths, privacy}
model.apply(rawEvent);         // {accepted, id, seq} or {accepted: false, reason}
model.applyAll(rawEvents);     // one result per input

model.currentStep(); // current step or null
model.fileMap();     // {files, edges, tests}
model.summary();     // change summary
model.steps();       // retained ordered steps (newest 200)
model.plan();        // plan titles
model.run();         // run metadata or null
model.events();      // retained events in seq order (newest 500)
model.gaps();        // [{afterSeq, beforeSeq, missing}]
model.collapsed();   // {events, steps} omitted by the caps
model.snapshot();    // all of the above in one copy
```

**Validation.** An event must be a plain object with `v: 1`, a known kind from
7.7, non-empty `id` and `runId`, a positive integer `seq`, an ISO `ts` when
present, and an object `data` and `target` when present. Step-scoped kinds need
`stepId`. File kinds need a path in `target.path` or `data.path`. Unknown kinds
return `{accepted: false, reason: 'unknown_kind'}`. Malformed or hostile input
returns a refusal and never throws.

**Order, duplicates and gaps.** Duplicate ids and seqs are refused once with
`reason: 'duplicate'`. Accepted events are sorted by `seq`, so ordered and
out-of-order delivery produce the same projection. A missing seq is reported by
`gaps()` and never filled with a guess. Events after the terminal event are
refused with `reason: 'after_finish'`; an earlier seq that arrives after the
terminal event is still kept. A new `runId` after the terminal event resets the
model to that new run (`result.newRun === true`), unless the model was created
with a fixed `runId`.

**Caps.** The model keeps the newest 500 events and the newest 200 steps. Older
items collapse into `collapsed()` counts. `data` is capped at 4 KB per event.
Evidence is capped at 4 KB per step and 64 KB per run. `summary` is capped at
240 characters. Step messages are capped at 4,096 characters.

**Redaction.** Home directories become `~`, including `file:///Users/...` and
`file:///home/...` URLs. Paths under `workspace` become workspace-relative.
Other absolute paths shorten to their last two segments unless `fullPaths:
true`. Sensitive paths (`.env*`, key files, `.ssh`, `.aws`, `secrets`,
`private`, `keys` and similar) carry `event.sensitive: true` and are marked
`sensitive` in the file map, file touches and test badges even when the stored
path was shortened; their content and diffs are always dropped. Secret object
keys, keys and tokens, cookies, authorization headers, emails, IPv4 and full or
compressed IPv6 addresses, binary strings and cycles are removed or replaced
before storage. Prompt, raw prompt, provider response, model response and
completion keys are always replaced with `[redacted]`, even when privacy is
`code`. With default `metadata` privacy, content-like keys (`content`, `code`,
`text`, `source`, `body`, `diff`, `patch`, `output`, `stdout`, `stderr` and
similar) become `[redacted content]` or `[redacted diff]`; `message.delta` keeps
its text delta. `event.redacted` is true when anything was removed or
shortened. File diffs are kept only when the run declared `privacy: 'code'` and
the path is not sensitive; otherwise they become `[redacted diff]`. A diff
that arrives before `run.started` stays redacted while the declaring event is
pending, and becomes visible only after `run.started` declares `privacy:
'code'`; ordered and out-of-order delivery produce the same projection and
raw diff text is never exposed before code privacy is confirmed.

**Selectors.** `currentStep()` prefers the latest active step, then a waiting
step, then a failed step on a failed or cancelled run, then the last settled
step. `fileMap()` returns `{files, edges, tests}`: files keep read/write counts,
actions, line totals, sensitivity, revision and test badges; edges point from a
step to a file with `read` or `write`. `summary()` returns `currentFile`,
`currentAction`, `filesRead`, `filesWritten`, `added`, `removed`, `commands`,
`tests`, `risk`, `blocker` and `nextHumanAction`. `currentAction` keeps the
real action (`read`, `write`, `create`, `delete` or `rename`). `summary.updated`
can override any of those fields; an `error` message becomes the default blocker
until an explicit blocker replaces it. `run.failed` stores `run.message` and
`run.lastGoodStep` and uses the message as the default blocker when no `error`
message or explicit blocker exists. A `test.finished` event with zero passed,
failed and skipped tests is a failed test and fails its step.

The focused suite is `node --test tests/ai-run-model.test.js` (32 tests).

## 8. What the human sees

### 8.1 Layout

The work view has four regions:

1. **Now card** — the main body. Current step, one-line summary, progress, elapsed time, pause and step controls.
2. **Run timeline** — ordered steps with status marks. Reads and writes use different marks.
3. **Work map** — files as nodes. Reads point in, writes point out, tests show a badge.
4. **Detail drawer** — the selected step's path, diff, command or test evidence.

On desktop the Now card spans the top. The timeline and work map sit side by side. The detail drawer opens below or beside the selected step. On phone the order is Now, timeline, detail; the work map becomes a list.

### 8.2 Now card

The Now card shows:

- a status word: **Planning**, **Reading**, **Writing**, **Running**, **Testing**, **Waiting for you**, **Paused**, **Done**, **Failed** or **Stopped**;
- the current step title;
- one summary line;
- `3 of 8` progress;
- elapsed time;
- the current file path;
- **Pause** and **Step** while running;
- **Review changes** when done;
- **Retry** when failed.

The card updates in place. It does not resize the page or move the editor.

### 8.3 Run timeline

Each row has an icon, a title, a target and a status. The active row is marked with shape and text, not color alone. A read row says "Read". A write row says "Write". A test row says "Test". A failed row says "Failed" and keeps the last good step visible.

The timeline is a listbox with `aria-activedescendant`. It is not a live region; the Now card owns announcements.

The timeline supports:

- click or Enter to select a step;
- arrow keys to move;
- Home and End;
- a filter for reads, writes, tests and errors;
- a "Follow" toggle that keeps the active step in view.

### 8.4 Work map

The work map is a simple, deterministic graph:

- files are rounded boxes;
- reads are dashed blue lines into the current step;
- writes are solid violet lines out of the current step;
- tests are mint badges on the file they cover;
- the current file has a ring and a text label.

No physics, no random layout. The same run always produces the same map. A visually hidden file list gives the same read, write and test information on desktop. On phone the map becomes a grouped list: **Read**, **Written**, **Tested**.

### 8.5 Detail drawer

The detail drawer shows the selected step:

- path and action;
- added and removed lines;
- a bounded diff when code display is on;
- command and exit code;
- test counts and duration;
- a "Copy path" action;
- a "Why this step?" line from the event summary.

The drawer never shows file contents unless the run's privacy is `code` and the viewer turns on **Show code**.

### 8.6 States

| State | Now card | Timeline | Work map |
| --- | --- | --- | --- |
| Idle | "Ask the AI to build something." | Empty | Empty |
| Planning | "Planning" | Plan rows pending | No files yet |
| Reading | "Reading <path>" | Read row active | Read edge |
| Writing | "Writing <path>" | Write row active | Write edge |
| Running | "Running <command>" | Command row active | Command badge |
| Testing | "Testing" | Test row active | Test badge |
| Waiting | "Waiting for you" | Approval row active | Current file ring |
| Paused | "Paused" | Active row held | No motion |
| Done | "Done · 2 files changed" | All rows done | Final map |
| Failed | "Failed · <reason>" | Failed row | Last good step |
| Cancelled | "Stopped" | Stopped row | Last good step |

### 8.7 Chat surface

In AI Chat the work view appears as a **work card** inside the coach thread, before the assistant answer.

- While running: a compact card with the current step, progress and a **Show work** toggle.
- When done: one summary line, for example "2 files changed · 1 test passed", and **Show work**.
- The assistant answer stays below the card. The card does not replace the answer.
- If a workflow reports no steps, the card says "This provider does not report steps. Showing the answer only." It does not invent steps. Chat card rows are stages the client observes around its request (request, route, answer and finish); they are not claimed as provider steps.
- The card is collapsed after the run finishes, so the conversation stays readable.

### 8.8 Project surface

AI Project is a multi-file run. It is a phase 3 surface, not part of phase 1.

- **Entry:** from the Files workspace, **Ask AI to change this project**, or the project tab in the demo route.
- **Start flow:** choose a folder or a set of files, write one goal, choose a provider, then start. The run reads only the chosen files.
- **Layout:** a run list on the left, grouped by today and earlier; the Now card and timeline in the center; the work map and detail drawer on the right; a goal line and a status line at the top.
- **Actions:** **Pause**, **Stop** and **Clear**.

The workbench can show more than one run. Each run keeps its own timeline and map. A run is cleared from memory only when the human clears it or closes the tab.

### 8.9 Any workflow

Any workflow can emit the same events through one adapter. The view does not know whether the workflow is chat, a book guide, a practice set or a file import. It reads the run model.

Examples:

| Workflow | Steps the view can show |
| --- | --- |
| AI Chat | request, model route, answer, fallback |
| AI Project | plan, read, write, test, summary |
| Book Studio guide | read chapter map, build evidence, request guide, parse, save |
| Practice set | request, parse, preview, save |
| Brain review | propose, diff, wait for approval, apply or reject |
| File import | scan, preview, read selected files, write library |

### 8.10 Phone

- One column: Now card, timeline, detail.
- The Now card sticks to the top of the view, not the page.
- The work map becomes a list.
- Controls are at least 44 px.
- No horizontal scroll at 320 px.
- The timeline keeps the active step in view without moving the page.

### 8.11 Empty, error and unknown states

- **Empty:** "Ask the AI to build something. Its work will appear here."
- **No steps:** "The workflow did not report steps. Showing the answer only."
- **Unknown event:** "Unknown step" with the raw kind in the detail drawer.
- **Gap:** "Steps missing" between the known steps.
- **Failure:** the last good step, the error, and **Retry**.
- **Blocked:** "Waiting for you" with the question and the options.

### 8.12 View shell (AW04)

`app/ai-run-view.js` exports the pure helpers `describeRunState(input)`,
`describeStep(step, currentId)` and `formatElapsed(startedAt, endedAt)`, plus
`mountRunView(container, {onAction, state, document})`. The helpers have no DOM
dependency and run in Node. `createRunModel().snapshot()` and
`createDemoPlayer().getState()` both fit the `input` shape; a plain snapshot
works without playback controls.

**States.** `describeRunState` maps the model and playback fields to one of
`idle`, `planning`, `reading`, `writing`, `running`, `testing`, `waiting`,
`paused`, `summarizing`, `finishing`, `done`, `failed` or `stopped`. The visible
status words are Idle, Planning, Reading, Writing, Running, Testing, Waiting for
you, Paused, Summarizing, Finishing, Done, Failed and Stopped. A terminal run
with no steps says "The workflow did not report steps. Showing the answer
only.". `gaps` shows a "Steps missing" note. A step with an unknown kind shows
"Step" with its raw kind kept on the row.

**Rendering.** `mountRunView` builds one `.ai-run` region and updates it in
place. It never replaces the Now card or its controls. The Now card has fixed
slots: status word, step title, two-line summary, current file, elapsed time,
playback controls, speed buttons, a reserved result slot and the polite status
node. The simple step list is an ordered list; each row has a shape mark, a
visible kind label (Plan, Read, Write, Run, Test, etc.), a visible status label
(Pending, Active, Done, Failed, Skipped or Waiting), the step title and its
target. The current row has `aria-current="step"`. The root is a named region
(`role="region"`, `aria-label="AI work: <title>"`); the Now card contains the
single `role="status" aria-live="polite" aria-atomic="true"` node, updated
only when its one-sentence announcement changes, not on every delta. The step
list has `aria-label="Run steps"` and is not a live region.

**Actions.** The view emits `onAction(action, detail)` from its controls:
`toggle`, `back`, `forward`, `restart`, `speed` (with `detail.speed`), `review`
and `retry`. A host such as the AW07 demo wires these to `createDemoPlayer`.
The view itself holds no player and performs no workflow action.

**Layout and CSS.** `app/ai-run.css` is scoped to `.ai-run` with dark tokens
and fallback colors. It removes horizontal overflow at 320 px, sets 44 px
minimum control height, reserves the Now card slots to avoid layout shift,
and removes row and button transitions when `data-motion="none"` or
`prefers-reduced-motion: reduce` applies. Forced-colors borders and focus
outlines are included.

The focused helper suite is `node --test tests/ai-run-view.test.js` (12 tests).
The headless browser check is
`node tools/ai-run-view-check.mjs http://127.0.0.1:8765`. It renders 13
scenarios including every state, no-steps and gap at 1440 and 320 px, checks
that the Now card keeps the same node, size and position across updates, checks
44 px controls and no horizontal overflow, drives play/pause/step/back/restart/
speed to the done state, presses Review changes and Retry, verifies the polite
status and region names, checks reduced motion, and requires 0 external
requests, 0 console errors, 0 exceptions and 0 failed requests.

### 8.13 Detail drawer and advanced timeline (AW05)

`app/ai-run-view.js` now exports `describeStepDetail(step, {currentId,
privacy, showCode})`, plus `TIMELINE_VIRTUALIZE_ABOVE` (100),
`TIMELINE_ROW_HEIGHT` (96 px) and `TIMELINE_WINDOW` (16 rows). The detail helper
is pure and reads only metadata already retained by the model: path, action,
added/removed lines, size, file lines, language, revision, sensitivity, raw
unknown kind, command/cwd/exit code/duration, test suite/counts/duration/result,
approval question/options/choice, error, the event summary as "Why this step?"
and whether a diff exists.

**Timeline.** The step list is a `role="listbox"` region with
`aria-activedescendant`, options with `role="option"`, `aria-selected`,
`aria-posinset` and `aria-setsize`. It stays outside the live-region set. Each
row keeps its visible kind, status text, title, target and shape mark. Click or
Enter selects a step and opens the drawer. While the timeline has focus, Arrow
keys move the selection, Home/End move to the first or last matching row, and
Escape closes an open drawer. A filter group offers All, Read, Write, Test and
Errors with `aria-pressed`; a count line shows how many steps match. A Follow
toggle, on by default, scrolls the list (never the page) to keep the active
step visible. The list is its own scroll container.

**Virtualization.** Lists over 100 visible rows render only the 16-row window
around the current scroll position, with top and bottom spacers preserving the
full scroll height. Rows stay fixed at 96 px in this mode; long titles clamp to
two lines and targets use an ellipsis so 320 px rows do not clip text
vertically. Scrolling moves the window; keyboard selection, Home/End, Follow
(including after a filter change) and Enter keep the selected or active row
rendered. Selection follows the step id, not the old array index, so an
inserted step does not change which step is open. The model still caps events at
500 and steps at 200.

**Drawer.** The drawer is hidden and empty while closed, so it adds no buttons
or live regions to the page. Opening moves focus to the drawer heading
(`tabindex="-1"`), so the step title is read first. The drawer has a heading, a
visible status text, the "Why this step?" line, metadata facts, and a Copy path
action when there is a path. Copy feedback is plain text tied to the button with
`aria-describedby` and updates the button label, not a second live region; the
fallback copy path restores the previous focus. A diff is shown only when the
run privacy is `code`, the viewer turns on Show code (off by default), and no
sensitive flag, touch or path is present. The diff is bounded to 120 lines and
8000 characters with a visible note when shortened. A metadata-only run, a
sensitive path or flag, or a hostile state that carries raw diff evidence
without code privacy never shows code: the drawer explains that the diff is
hidden. A redacted diff shows the privacy note. Focus on the diff, Show code or
Copy path survives drawer updates; unrelated run changes do not rebuild the
drawer. Escape or Close details closes the drawer and returns focus to the
timeline listbox; a document-level Escape fallback closes it when focus is
outside the root.

The helper suite is now 12 tests in `tests/ai-run-view.test.js` (55 tests across
the model, demo and view suites; 61 with AW08 adapter tests). The focused browser check is
`node tools/ai-run-detail-check.mjs http://127.0.0.1:8765`. It covers the demo
drawer facts, Show code gating (including hostile metadata input), Copy path,
Escape and Close focus return, listbox keyboard navigation, filters, Follow,
500 events with 124 steps virtualized to a 16-row DOM window, status text, and
1440/320 px layouts with 44 px controls and 0 horizontal overflow. The AW04
view check and the AW07 route check still pass.

### 8.14 Work map (AW06)

`app/ai-run-view.js` exports `describeWorkMap(input)` and
`WORK_MAP_MAX_NODES` (12). The map reads the model's `fileMap` plus the current
file: files are sorted by path, so the same run always produces the same map.
Nodes use fixed coordinates in a 440-wide SVG viewBox: two columns of rounded
file boxes under a central "Now" hub. Each node shows its path, read/write
counts, a test badge with text (for example `✓ 6 tests passed` or
`✗ 1 failed`) and `Sensitive path` when marked. The current file gets a mint
ring and the visible text `Current file`. Reads are dashed blue lines with an
arrow into the hub; writes are solid violet lines with an arrow out of the hub.
The map has no physics, no random layout, no animation and no layout reads.
`WORK_MAP_MAX_NODES` caps the SVG at 12 nodes with a note when more files
exist; the complete file list stays in the phone list and the visually hidden
list.

**Lists.** On desktop, a visually hidden `ul` gives every file with its read,
write, added/removed and test facts; it makes no second live region. Below
760 px the SVG is hidden and a grouped list replaces it: **Read**, **Written**
and **Tested**, with the same counts, test badges and current-file label. On
wide desktop (960 px and up) the timeline and map sit side by side; below that
they stack, and the drawer follows.

**Verification.** The helper tests cover deterministic coordinates, groups,
edges, hidden text, empty runs, sensitive paths, failures and the 12-node cap.
The focused browser check is `node tools/ai-run-work-map-check.mjs
http://127.0.0.1:8765`: 4 demo nodes, 2 read edges, 2 write edges, test badge,
current ring and label, hidden list, empty state, 15-file cap (12 nodes, full
23-item grouped list, 15 hidden entries), widths 1440/760/759/320 with no
horizontal overflow, and 0 external requests, console messages or failed
loads. Forty repeated updates took 0.87 ms on average and 1.3 ms at most on the
check machine.

### 8.15 Chat work card (AW08)

`app/ai-run-adapter.js` exports `createRun({workflow, title, goal, ...})`.
It assigns ids and `seq`, validates each event through `validateEvent`, caps
events and steps, redacts text and paths, and calls `onEvent` with a copy. It
never runs commands, edits files or makes a request. `run.step(kind, fields)`
emits a complete step: `read` and `write` add `file.read` / `file.write` with
whitelisted metadata only (bytes, lines, language, revision, added, removed;
content, code and diff are dropped), `test` adds `test.finished`, `run` with a
command adds `command.finished`, and `request` maps to the `run` step kind.
`beginStep` / `finishStep` support live steps; `finish`, `fail` and `cancel`
are terminal. Unknown kinds and missing paths throw without using a `seq`.

**Flag.** AI Chat reads `?aiwork=1` or `localStorage['codefield.aiwork.v1'] =
'1'`. The flag helper lives in `app/ai.js` and imports nothing. When off, the
chat path does not import the adapter, card or view, adds no CSS or DOM and
registers no listener. When on, the first question lazy-loads `ai-run-card.js`
(a separate build chunk) and its stylesheet.

**Card.** A compact card sits inside the coach thread before the assistant
answer. It shows the current step and progress with **Show work** /
**Hide work**. It emits only observed stages: **Request**, **Route**, **First
delta** (only for a streamed reply) or **Answer** (non-stream and offline),
and **Finish**. A failure shows **Failed** with only the steps that ran; a stop
shows **Stopped**; a transient fallback shows **Request** (failed), **Fallback**
(active until an answer arrives, or failed if it does not), **Answer**, **Finish**.
If the model request fails and the human clicks **Use free offline coach**, the
failed card is replaced by the new offline answer card. After a terminal event
the card collapses to one line (for example `Done · 4 steps · answer ready`).
**Show work** mounts the AW04–AW06 run view with the same snapshot, without the
work map and without dead **Review changes** / **Retry** controls. The card owns
the shared `--air-*` tokens so its border and button styles resolve. The answer
text is touched only by the existing chat code.

**Verification.** `tests/ai-run-adapter.test.js` adds 6 tests (61 across the AI
workflow suites) for validation, whitelisting, caps, failures, cancellation
and model projection. The browser check `node tools/ai-run-chat-check.mjs
http://127.0.0.1:8765` confirms: flag off shows 0 cards, 0 style links, 0
`ai-run` resources and the same offline answer; flag on loads `ai-run.css` and
one new lazy chunk, puts the card before the answer, shows Request, Route,
Answer and Finish (no First delta for a non-stream reply), collapses after
finish, opens the run view with **Show work**, and keeps the exact answer
bytes identical to flag off. Probes cover Request → Route → First delta →
Finish, failure (1 step), stop (2 steps), fallback (4 steps), and 320 px layout
with a 44 px toggle and no overflow. The check reports 0 external requests, 0
console errors, 0 exceptions and 0 failed requests.

## 9. The demo

### 9.1 Scenario

The demo is a scripted run called **Add a dark-mode toggle**. It uses real Codefield paths for the source files so the viewer recognizes them. The test path is illustrative. The diff and the test result are synthetic and labeled as scripted.

The demo makes no external request, needs no key and changes no file. It loads only its own same-origin HTML, CSS and JavaScript.

### 9.2 Script

| # | Kind | Target | Summary | Evidence |
| --- | --- | --- | --- | --- |
| 1 | Plan | — | "Read the theme code, add a toggle, run the test." | 3 planned steps |
| 2 | Read | `app/appearance.js` | "Find the current theme rules." | 38 lines, 1.2 KB |
| 3 | Read | `app/index.html` | "Find the header where the toggle belongs." | 1 match |
| 4 | Write | `app/appearance.js` | "Add the toggle state and the saved choice." | +12 −3 |
| 5 | Write | `app/field.css` | "Add the toggle styles next to the theme rules." | +8 −0 |
| 6 | Test | `tests/appearance.test.js` | "Run the appearance test." | 6 passed, 0 failed |
| 7 | Summarize | — | "2 files changed, 1 test passed, no new dependency." | — |
| 8 | Finish | — | "Ready for review." | Done |

The test path is illustrative. The demo does not run it.

### 9.3 Controls

- **Play** and **Pause**.
- **Step** forward and back.
- **Restart**.
- Speed: 0.5×, 1×, 2×.
- **Show code** toggle for the diff.
- **Copy run** to copy the event JSON.

### 9.4 Honesty

The demo carries a visible badge: **Scripted demo. No model, no external requests, no files changed.** The badge stays visible in every state. The demo never says a real test ran.

### 9.5 Route and entry

- Route: `app/ai-workflow.html`.
- Phase 1 entry: the URL `app/ai-workflow.html?aiwork=1` only. No static Playground HTML changes.
- Phase 2 entry: a **Watch a demo** link injected at runtime behind the flag. It is not added to the static HTML.
- The route is not added to the main navigation until the experiment is accepted.
- The route loads the view and the fixture only. It does not load the coach, the editor or a model client.
- A link from the demo to the spec helps reviewers.

### 9.6 Accessibility

- Space plays or pauses.
- Left and Right step.
- Home and End jump.
- Enter opens the detail drawer.
- Escape closes it and returns focus.
- The Now card is a polite live region. It announces one short sentence per step, not every delta.
- The timeline is not a live region.
- Reduced motion removes the step transition.
- The demo works at 200% zoom and 320 px.

### 9.7 Fixture and player (AW03)

`app/ai-run-fixture.js` and `app/ai-run-demo.js` implement the scripted demo
controls without a DOM or a network call.

```js
import {createDemoFixture, DEMO_LABEL, DEMO_SPEEDS} from './ai-run-fixture.js';
import {createDemoPlayer} from './ai-run-demo.js';

const fixture = createDemoFixture(); // fresh copy of 28 events and 8 steps
const player = createDemoPlayer({reducedMotion: false, speed: 1});
const stop = player.subscribe(state => render(state));
player.play();        // advances one scripted step per interval
player.pause();
player.stepForward();
player.stepBack();
player.restart();
player.jumpTo(0);     // clamps to 0..8; pauses playback
player.setSpeed(2);   // 0.5, 1 or 2
player.setReducedMotion(true);
```

The fixture has eight deterministic steps: plan, read `app/appearance.js`, read
`app/index.html`, write `app/appearance.js`, write `app/field.css`, test
`tests/appearance.test.js`, summarize and finish. It carries no clock, no
randomness, no URL and no network API. Each call returns a fresh copy. The diff
and test events carry `data.synthetic: true`, and the exported `DEMO_LABEL` is
`Scripted demo. No model, no external requests, no files changed.`.

The player feeds the fixture into the run model one step at a time. `getState()`
and every subscriber receive a fresh state with `index` (0–8), `total`, `step`,
`stepNumber`, `playing`, `speed`, `reducedMotion`, `motion` (`step` or `none`),
`finished`, `atStart`, `atEnd`, `progressLabel`, the fixture title and label,
and the current `snapshot` (run, steps, current step, file map, summary, gaps,
collapsed and events). `stepForward()` and `stepBack()` pause playback; `play()`
at the end replays from the start. Unknown speeds throw `RangeError`. The
scheduler is injectable for deterministic tests. With `reducedMotion: true`,
`motion` is `none` and `autoPlay` is ignored; an explicit `play()` still works.

The focused fixture and player suite is
`node --test tests/ai-run-demo.test.js`. It checks determinism, all eight
steps, the model projection, play/pause/step/restart/speed, reduced motion,
state isolation, no network APIs in the modules and no console warnings or
errors during a full playthrough. The headless browser proof is
`node tools/ai-run-demo-check.mjs http://127.0.0.1:8765`. It loads the modules
same-origin, walks all eight steps, exercises play/pause and reduced motion
with the real browser clock, and requires 0 external requests, 0 console
errors, 0 exceptions and 0 failed requests.

### 9.8 Demo route and flag (AW07)

`app/ai-workflow.html` is the isolated demo route. `app/ai-workflow.js` exports
`startAiWorkflowDemo(container, {document, window, onAction})`, which wires the
fixture and `createDemoPlayer` from AW03 to `mountRunView` from AW04.

**Flag off.** Without `?aiwork=1`, the inline classic bootstrap returns without
adding a stylesheet, loading a module, creating view DOM, registering a listener
or fetching a demo asset. The static page shows: "This demo is off. Add
`?aiwork=1` to the URL to load the scripted work view." The route has a link to
the task board; it has no external URL, no navigation entry and no change to
`app/index.html`, `app/unified-nav.js` or `tools/route-catalog.js`.

**Flag on.** The bootstrap reads the hashed paths from
`meta[name="aiwork-style"]` and `meta[name="aiwork-script"]`, appends the
stylesheet and dynamically imports the module bundle. `tools/build-routes.js`
builds these assets in an isolated `buildAiWorkflowDemo()` step (not in the
shared `routes` graph), so existing route bundles stay as they were; only the
generated UI history snapshot is refreshed by the build. The bundle contains
the model, fixture, player and view; no coach, editor, model client or shared
navigation code loads. The loading note is hidden after mount; a load error
shows a polite alert instead of throwing. The bootstrap and controller register
listeners only on the flag-on path.

**Controls.** The view emits the AW04 actions. The controller maps `toggle`,
`back`, `forward`, `restart`, `speed` and `retry` to the demo player and moves
focus to the step list for `review`. Space plays or pauses, Left and Right step,
and Home and End jump, except while a native control, the detail drawer, the
diff block or the timeline listbox has focus (the listbox handles its own arrow
and Home/End selection and Enter opens the AW05 detail drawer; the drawer and
diff keep their keys so playback cannot jump steps or close it). A
`prefers-reduced-motion` listener updates `setReducedMotion`.

The route check is `node tools/ai-workflow-check.mjs http://127.0.0.1:8765`. It
checks the flag-off state (0 demo assets, 0 modules, 0 view DOM, 0 external
requests), the flag-on state (2 hashed assets, 0 external requests, 0 console
errors, 0 exceptions, 0 failed requests), the interactive controls and keyboard
shortcuts, the focused Review changes handoff, both 1440 and 320 px layouts with
44 px controls and 0 px Now-card height spread, and static absence of the demo
from existing HTML, navigation and the shared route catalog.

## 10. Architecture

### 10.1 Modules

| File | Purpose | Phase |
| --- | --- | --- |
| `app/ai-run-model.js` | Pure reducer, validation, selectors, caps, redaction. | 1 |
| `app/ai-run-view.js` | DOM renderer for the Now card, timeline, map and drawer. | 1 |
| `app/ai-run.css` | Tokens, layout, states, reduced motion. | 1 |
| `app/ai-run-fixture.js` | The scripted demo events. | 1 |
| `app/ai-run-demo.js` | Player: play, pause, step, restart, speed. | 1 |
| `app/ai-run-adapter.js` | Generic `createRun` API for real workflows. | 2 |
| `app/ai-run-card.js` | Compact chat work card; lazy-loaded behind the flag. | 2 |
| `app/ai-workflow.html` | Demo route, lazy behind `?aiwork=1`. | 1 |
| `app/ai-workflow.js` | Demo controller wiring the player to the view. | 1 |
| `tests/ai-run-model.test.js` | Reducer and validation tests. | 1 |
| `tests/ai-run-demo.test.js` | Fixture and player tests (11 tests). | 1 |
| `tests/ai-run-view.test.js` | View helper tests (12 tests), including detail, diff gating and work map layout. | 1 |
| `tests/ai-run-adapter.test.js` | Adapter validation, whitelist, cap and terminal tests (6 tests). | 2 |
| `tools/ai-run-demo-check.mjs` | Browser check for the fixture and player modules. | 1 |
| `tools/ai-run-view-check.mjs` | Browser check for the view shell. | 1 |
| `tools/ai-run-detail-check.mjs` | Browser check for the detail drawer, advanced timeline and virtualization. | 1 |
| `tools/ai-run-work-map-check.mjs` | Browser check for the work map SVG and phone list fallback. | 1 |
| `tools/ai-run-chat-check.mjs` | Browser check for the flag-off chat and flag-on work card. | 2 |
| `tools/ai-workflow-check.mjs` | Browser check for the demo route. | 1 |

### 10.2 Data flow

```text
workflow ──events──▶ adapter ──validated events──▶ run model ──state──▶ view
                                                      │
                                                      └──▶ detail drawer
```

The adapter owns emission-time validation, redaction and caps. The model reduces and re-checks defensively. The view renders. The view never calls a workflow and never writes a file.

### 10.3 Event source contract

A **workflow event source** is the only place that knows how to observe a workflow. It emits events. It does not render, edit or run anything.

```js
export function createEventSource({ workflow, emit }) {
  return {
    start() {},
    stop() {}
  };
}
```

Named sources:

| Source | Where | Emits | Phase |
| --- | --- | --- | --- |
| Chat source | `app/ai.js`, around `chatResponse` | run.started, route, first delta, finish, fallback | 2 |
| File source | `app/workspace-library.js` write functions and `app/projects.js` open/read | file.read, file.write, file.diff | 3 |
| Test source | the workflow's test runner, when it has one | test.started, test.finished | 3 |
| Book source | `app/book-studio.js`, `requestGuide` | read, request, parse, save, finish | 3 |

The file source is the only way to show the reads and writes the user asked for. Until it exists, the chat card shows request steps only. The demo uses a fixture source, so it shows the full shape without instrumenting a real workflow.

### 10.4 Adapter API

```js
import { createRun } from './ai-run-adapter.js';

const run = createRun({
  workflow: 'book-guide',
  title: 'Build a study guide',
  goal: 'Turn the chapter map into a guide.'
});

run.step('read', { path: 'book.json', summary: 'Chapter map', bytes: 4200 });
run.step('write', { path: 'guide.json', summary: 'Guide ready', added: 42, removed: 0 });
run.finish({ status: 'done', summary: 'Guide ready for review.' });
```

The adapter:

- assigns `seq` and ids;
- validates the schema at emission time;
- caps and redacts;
- emits events to the view;
- never executes a command or edits a file.

The model re-checks the schema defensively. It does not trust the adapter.

### 10.5 Feature flag

- Query flag: `?aiwork=1`.
- Saved flag: `localStorage['codefield.aiwork.v1'] = '1'`.
- Default: off.
- When off: no module import, no DOM, no CSS, no event listener.
- When on: lazy import the view and the adapter.
- Kill switch: remove the query flag and clear the saved key. No data migration.

### 10.6 Integration points

| Surface | File | What emits events | Phase |
| --- | --- | --- | --- |
| AI Chat | `app/ai.js` | request start, route, first delta, finish, fallback; no file events until the file source exists | 2 |
| File source | `app/workspace-library.js`, `app/projects.js` | open, read, write, rename, delete | 3 |
| Brain review | `app/brain.js` | proposal, diff, approval, apply or reject | 3 |
| Book Studio | `app/book-studio.js` | read, request, parse, save, finish | 3 |
| Practice set | `app/ai-studio.js` | request, parse, preview, save | 3 |
| Project | `app/ai-workflow.html` | run list, multiple runs, clear | 3 |
| Demo | `app/ai-run-fixture.js` | all kinds | 1 |

### 10.7 File plan

New files only in phase 1. No current route changes or navigation changes. The demo route ships as an isolated `buildAiWorkflowDemo()` step in `tools/build-routes.js`, outside the shared route graph. `app/ai-workflow.html` loads its hashed CSS and JS only when `?aiwork=1` is present. Phase 1 entry is the URL only; the phase 2 demo link is injected at runtime behind the flag. Existing route HTML, navigation, CSS and bundles do not reference the demo; the build refreshes only the generated UI history snapshot because the source file list changed.

## 11. Safety and privacy

- The viewer is display-only. It cannot edit, run or delete.
- Metadata is the default. Code and diffs need an explicit **Show code** choice.
- No new network call. The demo uses same-origin static assets only and makes no external request.
- No keys, prompts, cookies or raw provider responses in events.
- Sensitive paths are marked and their content is never shown.
- The event log lives in the tab. It is not sent to a server.
- The view says when a source does not report steps. It does not fill the gap.
- A visible note explains what the view shows and what it does not show.
- The experiment does not change the existing consent, key or provider rules.

## 12. Performance

- Coalesce message deltas at most once per animation frame.
- Cap at 500 events and 200 steps per run.
- Virtualize the timeline above 100 steps.
- No layout reads in the render loop. Use CSS transforms for the active row.
- Lazy load the view. Target under 15 KB gzip for model, view and CSS.
- The demo makes 0 external requests. Same-origin HTML, CSS and JavaScript are allowed.
- The demo should paint its first frame under 100 ms after the route loads on the reference machine.
- Playback should hold 60 fps and avoid long tasks over 50 ms.
- With the flag off, existing routes must show no bundle, CSS or timing change.

## 13. Accessibility

- Keyboard: Space, arrows, Home, End, Enter, Escape.
- Screen reader: the timeline is a listbox with `aria-activedescendant`; only the Now card is a polite live region; each step has a text label and a status.
- The work map has a visually hidden file list with the same read, write and test information.
- Status uses icon, text and shape, not color alone.
- Text contrast at least 4.5:1; control contrast at least 3:1.
- Reduced motion removes transitions and auto-play.
- 200% zoom and 320 px width keep all controls reachable.
- Focus returns to the selected step after the detail drawer closes.
- The demo has a text alternative: the event table in this spec and a **Copy run** action.

## 14. Rollout

| Phase | Work | Gate |
| --- | --- | --- |
| 0 | This spec and tasklist. | Reviewed and accepted. |
| 1 | Model, fixture, demo route, flag. | Demo works at 320 and 1440 with 0 external requests and 0 console errors; existing checks pass. |
| 2 | Chat work card. | Flag off is unchanged; flag on shows request steps; no fake steps. |
| 3 | Project workbench and two real adapters. | One project run and one Book Studio run show real events. |
| 4 | Generic adapter docs and a second workflow. | A developer adds a workflow without changing the view. |
| 5 | Review. | Five viewers understand the demo; keep, change or remove. |

The default stays off until phase 5. A failed gate stops the rollout. The kill switch is the flag.

## 15. Success measures

- A new viewer can say what the AI is doing, which file it read and what it changed after 10 seconds. Measure with five viewers. Do not claim this before the sessions.
- The demo completes with 0 external requests and 0 console errors.
- The demo is usable at 320 px, 1440 px, 200% zoom and reduced motion.
- Existing route checks pass unchanged with the flag off.
- No existing route bundle grows when the flag is off.
- The chat card does not hide or replace the assistant answer.
- A reviewer can find the diff and the test evidence in two actions or fewer.

## 16. Risks and open questions

| Risk | Effect | Response |
| --- | --- | --- |
| The AI does not report file reads or writes. | The view shows only request and answer steps. | Use the event source contract. Phase 2 shows request steps only; phase 3 adds the file source. The demo shows the full shape. |
| Event noise. | The timeline becomes unreadable. | Cap, coalesce and filter. Collapse finished steps. |
| False confidence. | A "test passed" badge looks like proof when it is model text. | Only a real test event can set the badge. The demo is labeled scripted. |
| Privacy. | File paths reveal project structure. | Relative paths by default; sensitive paths marked; code opt-in. |
| Scope creep. | The viewer becomes an agent runtime. | The adapter is display-only. No execution, no edits. |
| The current coach is one request. | There are few steps to show. | Phase 2 starts with request, route, first token and finish. Phase 3 adds real multi-step workflows. |
| A new route adds maintenance. | Another page to keep working. | The route is a demo, not a product surface. Remove it if phase 5 says no. |

Open questions:

1. New route or a panel inside `projects.html`? This spec starts with a route for isolation.
2. Store the last run in `localStorage`? Phase 1 keeps it in memory only.
3. Show token counts and cost? Only if the provider reports them; never estimate.
4. Which real workflow comes first: Brain review or Book Studio guide? Brain has a diff and an approval step, so it shows the most.
5. Should the chat card be inline or a side panel? Inline keeps the answer and the work together.
6. Do we need a run id shared with the server? Phase 1 uses a local id.

## 17. Tasklist

The board holds state, owner and evidence. This table holds the task detail.

| ID | Task | Outcome | Acceptance | Needs | Size | Phase |
| --- | --- | --- | --- | --- | --- | --- |
| AW01 | Write the spec and tasklist | This page | The event model, surfaces, demo, safety, performance, accessibility, rollout and 13 tasks are named; no app code changes | — | S | 0 |
| AW02 | Build the run model | `app/ai-run-model.js` | Validates v1 events defensively; rejects unknown kinds; tolerates duplicates, out-of-order and gaps; caps 500 events and 200 steps; redacts paths and secrets; selectors return the current step, file map and summary; tests pass | AW01 | M | 1 |
| AW03 | Build the fixture and player | `app/ai-run-fixture.js`, `app/ai-run-demo.js` | 8 deterministic steps; play, pause, step, restart and speed; 0 external requests; 0 console errors; reduced motion works | AW02 | M | 1 |
| AW04 | Build the view shell, Now card and simple step list | `app/ai-run-view.js`, `app/ai-run.css` | Mounts in a container; all states render; Now card updates in place; simple step list; 320 and 1440 px; no layout shift; screen-reader label | AW02 | M | 1 |
| AW05 | Build the detail drawer and advanced timeline | `app/ai-run-view.js` | Keyboard and screen-reader support; 500 events; virtualized above 100; focus returns after close; status text is not color-only | AW04 | M | 1 |
| AW06 | Build the work map | `app/ai-run-view.js` | Files as nodes; read and write edges; test badges; list fallback below 760 px; deterministic layout; 60 fps | AW04 | M | 1 |
| AW07 | Add the demo route and flag | `app/ai-workflow.html`, `tools/build-routes.js`, `tools/ai-workflow-check.mjs` | `?aiwork=1` loads the thin demo (Now card + simple step list); default off; no navigation change; lazy load; 0 external requests; existing routes unchanged | AW02 AW03 AW04 | S | 1 |
| AW08 | Add the chat work card | `app/ai.js`, `app/ai-run-adapter.js` | Flag off is unchanged; flag on shows request, route, first delta and finish; no fake steps; card collapses after finish; answer is unchanged | AW07 | M | 2 |
| AW09 | Add the project workbench | `app/ai-workflow.html`, `app/ai-run-view.js` | Run list; multiple runs; clear; empty state; 320 px; no data leaves the tab | AW08 | M | 3 |
| AW10 | Add the generic adapter and one real workflow | `app/ai-run-adapter.js`, `app/book-studio.js`, `docs/ai-run-adapter.md` | One workflow emits read, request, write and finish; no file contents; adapter tests pass; docs show the API | AW08 | M | 3 |
| AW13 | Instrument file operations | `app/workspace-library.js`, `app/projects.js`, `tests/ai-run-file-source.test.js` | A read and a write in the Files workspace emit `file.read` and `file.write` with path, action, bytes, lines, language, sensitive and revision; no content; flag off emits nothing; tests pass | AW02 | M | 3 |
| AW11 | Accessibility and performance pass | `app/ai-run.css`, `app/ai-run-view.js`, `tools/ai-workflow-check.mjs` | Keyboard, screen reader, reduced motion, 320 px and 200% zoom pass; budgets met; no long task over 50 ms; bundle under 15 KB gzip | AW09 AW10 AW13 | M | 4 |
| AW12 | Review and decide | `docs/ai-workflow-visualization.md` | Five viewers understand the demo; existing checks pass; decision is keep, change or remove; docs updated | AW11 | S | 5 |

## 18. Board cards

The board section **M2 / Jan–Feb / AI workflow visualization (experimental)** in [WORKSPACE-KANBAN.md](WORKSPACE-KANBAN.md) holds AW01–AW13. The board is the source of truth for state, owner and evidence. This page holds the detail. Do not copy the card table here; update the board instead.

## 19. Decision log

| Decision | Reason |
| --- | --- |
| Start with a scripted demo. | It is deterministic, self-contained and easy to review. It shows the full shape before a real workflow can emit it. |
| Use a new route. | It isolates the experiment from the Playground, coach and project surfaces. |
| Keep the flag off by default. | The experiment must not change current features. |
| Show metadata before code. | It protects privacy and keeps the view small. |
| Use one event model. | Chat, project and workflows should not grow three different views. |
| Make the viewer display-only. | The existing reviewed proposal flow owns edits. The viewer must not become an executor. |
| Label the demo as scripted. | A test badge must not look like real evidence. |

## 20. What this spec does not claim

- It does not claim that an AI agent can edit files in Codefield today.
- It does not claim that a real workflow reports file reads and writes today.
- It does not claim that the demo ran a test.
- It does not claim a learning gain.
- It does not change any current route or bundle when the flag is off. The phase 2 demo link is injected at runtime behind the flag.
