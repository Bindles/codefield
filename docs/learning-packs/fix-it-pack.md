# Fix-It Pack (Open Learning Pack v2)

`examples/learning-packs/fix-it-pack.learning-pack.json` is the Stage 2 debug
project pack for Codefield 2.0. It has five short Python repairs. Each repair
follows the same loop: read the failing program, predict a value, trace the
state, repair the code, explain the cause, and check the idea.

## The five repairs

| Tutorial id | Bug shape | Practice check | Trace fixture output |
| --- | --- | --- | --- |
| `fix-off-by-one` | `range(len(items) - 1)` stops one item early | `count_items` returns 3 for `[3, 6, 9]`, 0 for `[]`, 1 for `[7]` | `2` |
| `fix-wrong-branch` | `total > 50` rejects the free-shipping boundary at 50 | `shipping_cost(50) == 0`, `49 -> 5`, `51 -> 0` | `5` |
| `fix-alias-mutation` | `copy = items` aliases the caller's list before `append` | `append_label` returns the new copy and leaves `labels` unchanged | `[10, 20, 30]` |
| `fix-missing-return` | Function computes `total` but has no `return` | `total_scores([4, 6]) == 10`, `[] -> 0`, `[5] -> 5` | `None` |
| `fix-bad-boundary` | Guard `len(items) > 1` rejects a one-item list | `last_item([4]) == 4`, `[1, 2, 3] -> 3`, `[] -> None` | `None` |

## What each lesson contains

- One concept-linked objective set, two runnable Python examples (buggy and
  fixed), one quiz, and one retrieval prompt.
- Steps for `read`, `predict`, `trace`, `debug`, `explain`, and `quiz`.
- Three graduated hints at levels 1–3 with an evidence pointer. Level 4
  (reveal) is not required by this pack.
- One `debug` practice item with buggy starter, fixed solution, 2–3 tests,
  and two practice hints.
- One trace fixture: code, real expected output, a minimum step estimate, and
  at least two semantic facts. There are no hand-written trace steps.
- One review card tied to the tutorial and concept (`quiz`, `predict`,
  `spot-bug`, or `explain`).

Top-level concepts: `arrays-and-loops`, `functions-and-scope`,
`tracing-state`, `aliasing-and-references`, and `debugging-with-tests`. Their
prerequisites form one acyclic graph rooted in the first two concepts.

## Checks

```bash
node tools/learning-pack.js validate examples/learning-packs/fix-it-pack.learning-pack.json
node --test tests/fix-it-pack.test.js
```

`tests/fix-it-pack.test.js` validates the pack, checks every hint, step,
practice item, fixture, and review card, round-trips the pack through export,
and runs the CLI. When a Python 3 runtime is found (`python3` or `python`),
it also runs every reference solution against its tests, checks that every
starter fails at least one test, runs every trace fixture and compares its
real stdout with the expected output, and executes every runnable code
section. If no Python 3 runtime is found, the execution test is skipped with
an explicit reason; structure checks still run.

## Status and limits

- Format: Open Learning Pack version 2 (`sdk/learning-pack`).
- Language: Python only in this revision.
- The pack is not yet loaded into the default Learn catalog. It is a reference
  project pack and test fixture for the 2.0 curriculum.
- Code execution is verified with the local Python 3 runtime available in this
  workspace (Python 3.14.7 at the time of writing); non-Python runtimes and a
  browser lesson renderer are not exercised here.
