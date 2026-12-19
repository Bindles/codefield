# BookBot learning pack

Open Learning Pack v2 file: [`examples/learning-packs/bookbot.learning-pack.json`](../../examples/learning-packs/bookbot.learning-pack.json)

BookBot is the Stage 1 proof project in the Codefield 2.0 Backend & Systems path. The pack combines one guided Python lesson, practice items, real trace fixtures, review cards, and a three-milestone project.

## What it teaches

- **Concepts:** `predict-before-run`, `functions-and-scope`, `strings-and-text`, `problem-contract`, `files-and-errors`.
- **Loop steps:** read -> predict -> trace -> debug -> build -> explain -> quiz.
- **Practice kinds:** predict, trace, write, debug, explain.
- **Trace fixtures:** two real Python programs with expected output: a top-word report (`2 the`) and a missing-file path (`Book not found: missing-book.txt` / `words: 0`).

## Project milestones

| Milestone | Done when |
| --- | --- |
| `bookbot-parse` | `load_book(path)` reads UTF-8 text and prints `Book not found: <path>` with an empty string when the file is missing. |
| `bookbot-count` | `word_counts(text)` lowercases words, splits on whitespace, and returns a word-count dictionary. |
| `bookbot-report` | `top_words(counts, limit)` ranks by count high to low then word A to Z; the CLI prints `<count> <word>` lines and handles a missing file clearly. |

## Check the pack

```bash
node tools/learning-pack.js validate examples/learning-packs/bookbot.learning-pack.json
node --test tests/bookbot-pack.test.js
```

The Node test validates the pack, runs the Python trace fixtures, runs every runnable code section, checks the checkpoint solution, and checks that the write solution passes its tests while the buggy debug starter fails at least one test. It skips Python execution with an explicit skip reason only when no Python runtime is installed. It does not run the project milestone commands (`python -m unittest ...`) because those test files belong to the learner's project workspace.

## Honest limits

- Word splitting uses `text.lower().split()`, which keeps attached punctuation. Stripping punctuation is a possible extension, not part of this first Stage 1 project.
- The milestone commands are contracts for the learner project. Only the pack's embedded fixtures, code sections, checkpoint, and practice functions are executed by the automatic check.
- The pack does not claim a Trace language status of `ready`; trace fixtures are validated by running the Python code in this check.
