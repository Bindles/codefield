# Coach 2.0 hint ladder

`app/hint-ladder.js` is the deterministic hint policy for every coach path:
hosted, local, and offline. It has no DOM access, storage, or network code.

## Four levels

| Step | Level | Rule |
| --- | --- | --- |
| 1 | **Clarify** | Restate the goal and name the exact input and output. |
| 2 | **Point** | Name the line, concept, failed test, or trace step to inspect. Ask one question. |
| 3 | **Plan** | Give a partial outline or a counterexample, not finished code. |
| 4 | **Reveal** | Show the solution with an explanation only after at least one attempt and an explicit Reveal choice. Schedule a Worth a Retry review. |

## API

```js
import {buildHintLadder, nextHint, evidencePacket, coachPolicy} from './app/hint-ladder.js';

const ladder = buildHintLadder({
  prompt: 'Return the sum of the list.',
  hints: ['Track a running total.', 'Add each value once.', 'Start total at zero.'],
  evidence: {line: 3, conceptId: 'arrays-and-loops', input: 'values = [1, 2]', output: '2'},
  solution: 'return sum(values)',
  solutionAvailable: true
});

nextHint({ladder, given: 0}); // Clarify
nextHint({ladder, given: 1, attempts: 1}); // Point
nextHint({ladder, given: 3, attempts: 1, revealed: false}); // blocked: choose Reveal explicitly
nextHint({ladder, given: 3, attempts: 1, revealed: true}); // Reveal after one attempt
```

- Structured hints keep explicit `clarify`, `point`, `plan`, and `reveal` levels
  (ids, numbers 1–4, or matching titles).
- Free-form hints fill **Clarify → Point → Plan** in order. When a prompt or
  evidence exists, Clarify is synthesized from the goal and exact input/output;
  the free-form hints become Point and Plan. Extra hints join Plan so none are
  dropped.
- Point and Plan are synthesized from real evidence (`line`, `conceptId`,
  `test`, `failedTest`, `detail`) only when no hint exists. Otherwise they are
  marked unavailable. The module never invents a value, line, or result.
- `nextHint` returns `{ok, done, blocked, hint, level, step, nextGiven, remaining, reason}`.
  Reveal is blocked when no solution exists, when `attempts < 1`, or when
  `revealed` is not `true`. A blocked hint returns a plain reason.
- `app/practice-hints.js` exports `hintLadder(problem, options)` to adapt the
  existing LC05 `graduatedHints` output. `graduatedHints` and `hintState` keep
  their old three-hint behavior.

## Evidence packet

`evidencePacket(input)` returns a plain object with only these allowlisted
fields: `lessonId`, `conceptId`, `code`, `output`, `traceSummary`, `failedTest`,
`prediction`, `hintsUsed`, `milestone`.

Bounds (`EVIDENCE_PACKET_LIMITS`): lesson id 120 chars, concept id 80, code 4000,
output 1200, trace summary 1200, failed test 600, prediction 400, milestone 300,
hint count 99. `limits` can shrink a bound but never raise it. Code keeps line
breaks (CRLF becomes LF); other strings collapse whitespace. Unknown keys and
hidden reasoning keys (`chainOfThought`, `reasoning`, `systemPrompt`, secrets,
and similar names, including nested keys inside `failedTest` or `prediction`)
are removed. Callers still decide whether code sharing is allowed before they
send the packet to any remote provider.

## Shared policy

`coachPolicy()` returns the rules every provider must follow:

1. Ask one question before telling.
2. Point and Plan hints name a line, failed test, value change, trace step, or concept.
3. Use Clarify, Point, Plan, Reveal in order.
4. Never skip to a complete answer for a graded task; Reveal needs an attempt and an explicit choice.
5. Tests, trace facts, and learner code are the authority. AI output never proves correctness.
6. Deterministic hints, examples, tests, and the offline coach work with AI off.
7. Send only the allowlisted evidence packet; keep code off remote services unless sharing is on.

## Checks

```bash
node --test tests/hint-ladder.test.js tests/practice-hints.test.js
```

No browser run is needed for this pure module; the practice hint panel was not
changed visually.
