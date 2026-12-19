# Open Learning Pack v1 and v2

Open Learning Pack is one portable JSON file for a complete learning set: tutorials, runnable problems, timed problem sets, and ordered paths. It is the interchange format for Codefield's Content SDK and for any other tool that wants to import or export the same material.

The format is deliberately boring: plain JSON, stable string ids, explicit references, and no executable packaging. A pack can be reviewed in a pull request, validated in CI, diffed between versions, and moved between tools without a database migration.

- **Format id:** `open-learning-pack`
- **Version:** `1` or `2`. Version 1 packs stay valid and keep `version: 1`. Version 2 adds concepts, lesson steps, trace fixtures, practice items, hints, projects, media, reviews, and variants. A pack with no `version` defaults to `2`.
- **File extension:** `.learning-pack.json`
- **Media type:** `application/json`
- **Schema:** [`sdk/learning-pack/learning-pack.schema.json`](../sdk/learning-pack/learning-pack.schema.json) — the normalized export shape. Authoring files may omit defaults, omit computed path fields, and use shorthand section strings; normalize with `defineLearningPack` or the CLI before validating against the schema.
- **SDK:** [`sdk/learning-pack/index.js`](../sdk/learning-pack/index.js)
- **Codefield adapter:** [`sdk/learning-pack/codefield.js`](../sdk/learning-pack/codefield.js)
- **CLI:** [`tools/learning-pack.js`](../tools/learning-pack.js)
- **Version 1 example:** [`examples/learning-packs/python-arrays.learning-pack.json`](../examples/learning-packs/python-arrays.learning-pack.json)
- **Version 2 reference pack:** [`examples/learning-packs/learning-loop-2.0.learning-pack.json`](../examples/learning-packs/learning-loop-2.0.learning-pack.json)

## Design rules

1. **One pack, one file.** A pack is self-contained. Every tutorial, problem, and problem set it references lives in the same file.
2. **Ids are the API.** Titles and prose can change; ids cannot. A path, a bookmark, a progress record, and a URL all point at an id.
3. **Data, not code.** The format never contains JavaScript, a build step, or an executable plugin. Code samples and solutions are strings; the host decides whether to run them.
4. **Fail closed.** Broken references, duplicate ids, malformed tests, invalid quizzes, and non-JSON expected values fail validation instead of reaching a learner.
5. **Portable core, optional extras.** The core fields map directly onto Codefield's Learn and Practice screens. Fields a host does not understand are ignored, not executed.
6. **Prose stays readable.** Use `text` with backticks for code. Use `html` only when the teaching needs markup the plain-text renderer cannot express; Codefield sanitizes it before display.

## A minimal complete pack (normalized export shape)

This example writes every field of the normalized export, including computed path ids. Authoring input may omit defaults and those computed fields; the SDK fills them. The field tables below state what is required when authoring.

```json
{
  "format": "open-learning-pack",
  "version": 1,
  "id": "mini-python",
  "title": "Mini Python",
  "description": "One tutorial and one runnable problem.",
  "language": "python",
  "level": "beginner",
  "tutorials": [
    {
      "id": "mini-print",
      "title": "Print a value",
      "summary": "Read an expression, then run it.",
      "language": "python",
      "level": "beginner",
      "minutes": 10,
      "tags": ["Python", "Output"],
      "objectives": ["Use print to display a value."],
      "prerequisites": [],
      "sections": [
        { "type": "prose", "text": "`print` sends a value to standard output." },
        { "type": "code", "code": "print(21 * 2)", "language": "python", "label": "Python", "caption": "Prints 42.", "runnable": true },
        { "type": "quiz", "question": "What prints?", "options": ["21", "42", "23"], "answer": 1, "explain": "Multiplication happens first." }
      ],
      "checkpoint": {
        "prompt": "Print 42.",
        "starter": "print(0)",
        "expect": { "kind": "output", "value": "42" },
        "hints": ["Replace 0 with 42."],
        "solution": "print(42)",
        "language": "python"
      },
      "problem": "double-number",
      "problems": ["double-number"],
      "references": [],
      "metadata": {}
    }
  ],
  "problems": [
    {
      "id": "double-number",
      "title": "Double a number",
      "statement": "Return twice the input.",
      "difficulty": "Easy",
      "functionName": "double",
      "params": [{ "name": "number", "type": "integer" }],
      "returns": { "type": "integer" },
      "tags": ["Numbers"],
      "language": "python",
      "examples": [{ "input": "number = 2", "output": "4" }],
      "constraints": ["-1000 <= number <= 1000"],
      "hints": ["Multiply by two."],
      "followUps": [],
      "explanation": "The function returns the product.",
      "solutions": { "python": "def double(number):\n    return number * 2\n" },
      "tests": [
        { "args": [2], "expected": 4 },
        { "args": [-3], "expected": -6, "hidden": true }
      ],
      "references": [],
      "metadata": {}
    }
  ],
  "problemSets": [
    { "id": "warmup", "title": "Warm-up", "description": "One short warm-up.", "level": "beginner", "tags": [], "problemIds": ["double-number"], "order": "fixed", "metadata": {} }
  ],
  "paths": [
    {
      "id": "mini",
      "title": "Mini path",
      "summary": "One idea and one problem.",
      "language": "python",
      "level": "beginner",
      "tags": [],
      "tutorialIds": ["mini-print"],
      "problemIds": ["double-number"],
      "problemSetIds": ["warmup"],
      "stages": [
        { "id": "stage-1", "title": "Start here", "summary": "Start with one expression.", "tutorials": ["mini-print"], "problems": [], "problemSets": ["warmup"] }
      ]
    }
  ]
}
```

The SDK fills in the small conveniences above: missing `level` becomes `beginner`, missing `minutes` becomes `8`, missing optional arrays become empty, and missing stage ids become `stage-1`, `stage-2`, and so on. A standard file should still write the values explicitly.

## Top-level fields

| Field | Required | Notes |
| --- | --- | --- |
| `format` | yes | Exactly `open-learning-pack`. |
| `version` | yes | `1` or `2`. This is the **format** version, not the content revision. Version 1 packs keep `version: 1`; new packs use `2`. |
| `id` | yes | Lowercase slug, 1–80 characters. Used for the file name and export. |
| `title` | yes | Human title, up to 200 characters. |
| `description` | no | One or two sentences, up to 2,000 characters. |
| `language` | no | Default language id for the pack, such as `python`, `ruby`, `rust`, or `go`. Defaults to `ruby` for compatibility; set it explicitly. |
| `level` | no | `beginner`, `intermediate`, or `advanced`. Defaults to `beginner`. |
| `tags` | no | Searchable strings. |
| `authors` | no | `[{ "name": "...", "url": "https://..." }]`. A plain string is accepted and normalized to `{ name }`. |
| `license` | no | SPDX identifier or a short license name, such as `CC-BY-4.0`. |
| `homepage` | no | Canonical `https://` URL for the pack. |
| `locale` | no | BCP-47-style language tag, such as `en`, `en-US`, or `pt-BR`. |
| `revision` | no | Positive integer for this pack's content revision. Defaults to `1`. |
| `createdAt` / `updatedAt` | no | Real dates in `YYYY-MM-DD` form. `updatedAt` cannot be earlier than `createdAt`. |
| `metadata` | no | A JSON object for host-specific data. Nothing in it is executed. |
| `glossary` | no | Terms used by the pack. |
| `tutorials` | yes (array) | Ordered by path stages, not by array order. |
| `problems` | yes (array) | Runnable problems. A pack may contain problems only. |
| `problemSets` | yes (array) | Reusable timed sets of problems. A pack may contain sets only. |
| `paths` | yes (array) | Ordered learning paths. Empty for a practice-only pack. |

A pack needs at least one tutorial, problem, or problem set. A pack with only problem sets must reference existing problems.

## Ids, references, and versioning

- Item ids use `^[a-z][a-z0-9-]*$` and at most 80 characters. Prefix by course: `py-array-basics`, `js-closures`, `rsm-01-toolchain`.
- Ids must be unique **across** tutorials, problems, problem sets, and paths. A tutorial and a problem cannot share an id.
- Ids are stable forever. Never rename an id to fix a typo in a title. Add a new item and deprecate the old one when the teaching changes structure.
- `path.stages[].tutorials`, `paths[].stages[].problems`, `problemSets[].problemIds`, and `tutorials[].prerequisites` are references. Every reference must resolve in the same pack.
- When a pack has paths, every tutorial belongs to **exactly one** path. A tutorial cannot appear in two paths, and a tutorial outside every path fails validation. Problems and problem sets may be reused by several paths.
- `revision` tracks content edits. Increment it when the same pack id ships a materially different revision. The format `version` only changes when the schema breaks compatibility.

## Tutorials

A tutorial is one focused lesson with a visible outcome.

| Field | Required | Notes |
| --- | --- | --- |
| `id` | yes | Stable slug. |
| `title` | yes | Short and concrete. |
| `summary` | yes | One sentence that says what the learner will be able to do. |
| `language` | no | Defaults to the pack language. |
| `level` | no | Defaults to the pack level. |
| `minutes` | no | Positive integer. Defaults to `8`; in-depth lessons usually use 20–60. |
| `tags` | no | Searchable strings. |
| `objectives` | yes | At least one observable outcome. Two to five is a good target. |
| `prerequisites` | no | Tutorial ids that should be read first. Cycles are rejected. |
| `sections` | yes | At least one section, in reading order. |
| `checkpoint` | no | One runnable exercise checked by output, contains, regex, or self-report. |
| `problem` | no | Convenience singular link, kept for compatibility. |
| `problems` | no | Every problem this tutorial applies. The first becomes `problem`. |
| `references` | no | `https://` sources. |
| `metadata` | no | Host-specific JSON. |

### Sections

A section is either a plain string (shorthand for prose) or an object with a `type`.

| Type | Required fields | Optional fields |
| --- | --- | --- |
| `prose` | `text` or `html` | — |
| `code` | `code` | `language` (defaults to the tutorial language), `label`, `caption`, `runnable` (default `true`) |
| `callout` | `text` or `html` | `tone` (`tip`, `warn`, `note`), `title` |
| `quiz` | `question`, `options` (2+), `answer` | `explain`, `hint` |
| `retrieval` | `prompt`, `answer` | `title`, `hint` |
| `lab` | `title`, `task`, `expected` | `language`, `starter`, `hints`, `solution`, `loot` |

Rules:

- Use `text` for normal prose. Blank lines become paragraphs, and backticks become inline code in Codefield. Do not put HTML in `text`.
- Use `html` only when necessary. It is raw markup; Codefield sanitizes it before display, but every host must sanitize it too. A section cannot contain both `text` and `html`.
- `code` is runnable by default. Set `runnable: false` for shell commands, framework code, file-system code, network code, or anything the host cannot execute safely.
- `quiz.answer` is the zero-based index of the correct option. A letter such as `"B"` is accepted and normalized to an index.
- `retrieval` is a free-recall card. The learner answers in their own words, reveals the model answer, and self-rates. The answer is prose, not a quiz option.
- `lab` is an editable mini-editor. `expected` is compared with trimmed stdout. `solution` stays in the data so tools can check it; the learner UI may hide it. `loot` is the one idea to keep after the exercise.
- Every quiz should test a decision, not trivia. Every code section should earn its space by showing a value, a failure, or a boundary.

### Checkpoints

```json
{
  "prompt": "Print the middle element of [2, 4, 6, 8].",
  "starter": "values = [2, 4, 6, 8]\n# print the middle element\n",
  "expect": { "kind": "output", "value": "4" },
  "hints": ["The middle is at index 1.", "Use the index, not the literal value."],
  "solution": "values = [2, 4, 6, 8]\nprint(values[1])",
  "language": "python"
}
```

`expect.kind` is one of:

| Kind | Meaning |
| --- | --- |
| `output` | Trimmed stdout must equal `expect.value`. |
| `contains` | Trimmed stdout must contain every value in `expect.values`. |
| `regex` | Trimmed stdout must match `expect.pattern` with optional `expect.flags`. |
| `self` | The learner confirms completion after running. Use sparingly. |

A string `expect` such as `"42"` is shorthand for `{ "kind": "output", "value": "42" }`. `checkpoint.language` overrides the tutorial language for the exercise.

## Problems

A problem is a function the host's judge can call with JSON arguments and compare with a JSON expected value. This is the LeetCode-style contract, expressed without screenshots or hidden UI state.

| Field | Required | Notes |
| --- | --- | --- |
| `id` | yes | Stable slug, unique across the pack. |
| `title` | yes | Short human title. |
| `statement` | yes | Plain text or Markdown-lite, no HTML requirement. |
| `difficulty` | yes | `Easy`, `Medium`, or `Hard`. Lowercase input is normalized. |
| `functionName` | yes | The function the judge calls. Use `snake_case` for Python/Ruby/Rust and `camelCase` for JavaScript/Go as appropriate. |
| `params` | yes | `[{ "name": "values", "type": "integer[]" }]`. Names must be identifiers and unique. |
| `returns` | yes | `{ "type": "integer" }`, optionally with a `description`. |
| `tags` | yes (array) | Searchable topics. |
| `tests` | yes | At least one `{ "args": [...], "expected": ... }`. |
| `language` | no | Default implementation language. Leave empty for a truly multi-language problem. |
| `examples` | no | `[{ "input": "...", "output": "...", "explanation": "..." }]`. |
| `constraints` | no | Strings such as `"0 <= len(values) <= 100000"`. |
| `hints` | no | Ordered strings, from a nudge to a full approach. |
| `followUps` | no | Interview-style extensions. |
| `explanation` | no | The idea behind the reference solution, not a line-by-line restatement. |
| `starter` | no | Single starter, kept for compatibility. |
| `solution` | no | Single reference solution, kept for compatibility. |
| `snippets` | no | Language-to-starter map: `{ "python": "def ...", "ruby": "def ..." }`. |
| `solutions` | no | Language-to-reference-solution map. |
| `timeLimitMs` | no | Per-run limit in milliseconds. |
| `memoryLimitMb` | no | Per-run memory limit in megabytes. |
| `references` | no | `https://` sources. |
| `metadata` | no | Host-specific JSON. |

### Types

The portable type grammar is a name followed by any number of `[]` suffixes:

```
integer, double, string, boolean, character, ListNode, TreeNode, integer[], string[][]
```

Use the host's existing judge types. A float is `double`; a list of strings is `string[]`. Do not invent a type the judge does not understand.

### Tests

```json
{
  "args": [[4, 7, 7], 7],
  "expected": 1,
  "name": "first match",
  "hidden": true
}
```

- `args` must contain exactly one value per parameter, in parameter order.
- `expected` is required even when it is `0`, `false`, `""`, `null`, or `[]`.
- Every value in `args` and `expected` must be JSON-serializable. Functions, `undefined`, `BigInt`, symbols, dates, and cycles are rejected.
- `hidden` marks a test the learner UI may hide. It still runs.
- Arrays compare element by element in Codefield. Objects are not deep-compared; return a scalar or an array when possible.

### Example quality bar

A good problem has:

- a statement with input, output, and one concrete example;
- constraints that make the intended complexity clear;
- at least 6 tests: 3–4 visible, 2+ hidden, including the empty/single/negative/duplicate boundary that fits the problem;
- hints that escalate (observation → approach → edge case), never the full code first;
- a reference solution in every language advertised by `snippets`/`solutions`;
- an `explanation` that names the invariant or complexity, not just the syntax.

## Problem sets

A problem set is a reusable, timed practice unit. Use sets for LeetCode-style assignments, weekly drills, or a course checkpoint.

| Field | Required | Notes |
| --- | --- | --- |
| `id` | yes | Stable slug. |
| `title` | yes | Short title. |
| `description` | no | What the set practices. |
| `level` | no | Defaults to the pack level. |
| `tags` | no | Searchable strings. |
| `problemIds` | yes | At least one problem id; no duplicates; every id must exist. |
| `order` | no | `fixed` (default) or `random`. |
| `timeLimitMinutes` | no | Positive integer. |
| `passingScore` | no | Number from 0 to 100. |
| `metadata` | no | Host-specific JSON. |

A problem set may be referenced by any number of path stages. A pack can contain sets without any paths; that is the practice-only pack.

## Paths and stages

A path is a reading order, not a second copy of the curriculum.

| Field | Required | Notes |
| --- | --- | --- |
| `id` | yes | Stable slug. |
| `title` | yes | Human title. |
| `summary` | no | One sentence. Defaults to the title in the Codefield adapter. |
| `language` | no | Defaults to the pack language. |
| `level` | no | Defaults to the pack level. |
| `tags` | no | Searchable strings. |
| `stages` | yes | At least one stage. |

Each stage:

| Field | Required | Notes |
| --- | --- | --- |
| `id` | no | Slug, unique within the path. Defaults to `stage-1`, `stage-2`, ... |
| `title` | no | Defaults to `Stage N`. Write a real title in a standard pack. |
| `summary` | no | One sentence. |
| `tutorials` | no | Tutorial ids, in reading order. |
| `problems` | no | Extra problem ids for this stage. |
| `problemSets` | no | Problem set ids for this stage. |

A path needs at least one tutorial, problem, or problem set across its stages. A stage can be practice-only. The SDK computes `path.tutorialIds`, `path.problemIds`, and `path.problemSetIds`; authors do not write those computed fields, though they appear in the normalized export shown above.

## Glossary

```json
{
  "term": "invariant",
  "definition": "A statement that is true before and after every iteration of a loop.",
  "aliases": [],
  "seeAlso": ["index"]
}
```

Terms are unique case-insensitively. Definitions are plain text. `seeAlso` must name a term in the same glossary. Codefield's Learn screen does not render the glossary yet; it is preserved in the universal file and available to other hosts.

## Import, export, and validation

### JavaScript

```js
import {
  defineLearningPack,
  readLearningPack,
  exportLearningPack,
  validateLearningPack,
  learningPackStats
} from './sdk/learning-pack/index.js';

const pack = readLearningPack(jsonText);          // strict standard file
const draft = defineLearningPack(authoringObject); // draft, fills defaults
const json = exportLearningPack(pack);             // stable, pretty JSON
const result = validateLearningPack(maybeBroken);  // { ok, pack, issues }
const stats = learningPackStats(pack);
```

`validateLearningPack` never throws; it returns every issue it can find, each with a path such as `tutorials[0].sections[2].answer`. `defineLearningPack` throws one `LearningPackError` whose `.issues` array carries the same paths.

### Codefield interoperability

```js
import {
  readAnyLearningPack,
  fromContentPack,
  toContentPack,
  fromProblemPack,
  toProblemPack
} from './app/learning-pack.js';

const universal = readAnyLearningPack(legacyContentPack); // content or problem pack
const content = toContentPack(universal);                // native Learn pack
const practice = toProblemPack(universal);               // native Practice pack
```

The adapter maps the v1 content model only. Version 2 fields (`steps`, `traceFixtures`, `practice`, `hints`, `variants`, `projects`, `media`, `review`, and `concepts`) stay in the universal JSON and are not copied into native Codefield content/problem packs yet. Use the CLI `validate` command for v2 packs: it runs every trace fixture with `expected.output` in the local runtime and fails if the real output differs.

The adapter maps:

- tutorials and paths one-to-one;
- each stage's problems to a native stage;
- each native stage's problems to a universal problem set when importing the other way;
- a tutorial's linked problems do not silently become stage practice; list a problem in `stage.problems` or a stage problem set when it should appear there;
- `text` prose to the host's safe inline markup;
- The universal file keeps the glossary, tutorial and problem references, metadata, constraints, and follow-ups. Codefield's current Learn/Practice screens may not render every one of them; problem-level extras travel through the native problem validator, while tutorial-level `references` and `metadata` are kept only in the universal file.

Native Codefield validators allow longer ids and titles than the universal format. Before importing a native pack, shorten ids to 80 characters and titles to 200; the adapter rejects an over-limit pack with a contextual error instead of silently changing its ids.

`toContentPack` needs at least one tutorial. For a problems-only pack, use `toProblemPack`. A Codefield content pack requires at least one path; when the universal pack has no paths, the adapter creates one from the pack title. When a pack has paths, every tutorial must already belong to exactly one of them, so no lesson is silently left out of Learn. Practice-only paths are omitted because native Codefield paths are tutorial sequences; their problems remain in the pack and in Practice. A pack with no tutorials must use `toProblemPack` instead.

### Command line

```bash
# Validate any supported pack and print counts
node tools/learning-pack.js validate examples/learning-packs/python-arrays.learning-pack.json

# Inspect the structure
node tools/learning-pack.js outline examples/learning-packs/python-arrays.learning-pack.json
node tools/learning-pack.js stats examples/learning-packs/python-arrays.learning-pack.json

# Convert to the native Codefield formats
node tools/learning-pack.js convert pack.learning-pack.json --to content --out pack.content.json
node tools/learning-pack.js convert pack.learning-pack.json --to problem --out pack.problems.json

# Convert a legacy pack to the standard format
node tools/learning-pack.js convert legacy-content-pack.json --to universal --out pack.learning-pack.json

# Combine disjoint packs
node tools/learning-pack.js merge one.learning-pack.json two.learning-pack.json --id combined --title "Combined" --out combined.learning-pack.json

# Start an empty draft
node tools/learning-pack.js scaffold --id my-course --title "My course" --language python --out my-course.learning-pack.json
```

The CLI accepts JSON representations of `open-learning-pack`, `codefield-content-pack`, and `codefield-problem-pack`. Exit code `0` means the pack validated; `1` means at least one issue was printed. For authored `.js` content modules, use `node tools/validate-content.js` instead.

## Validation rules at a glance

- Pack id and item ids are lowercase slugs; item ids are globally unique.
- Titles, summaries, objectives, sections, and problem statements are non-empty.
- Sections use one of the six types; a section cannot provide both `text` and `html`.
- Quiz options are at least two; the answer is a valid zero-based index (or a letter).
- Checkpoint kinds are `output`, `contains`, `regex`, or `self`; regexes compile.
- Every tutorial problem, prerequisite, set problem, and path reference resolves.
- Prerequisite cycles are rejected.
- When a pack has paths, every tutorial belongs to exactly one path.
- Problem params are unique identifiers; tests have exactly one argument per parameter and an explicit JSON `expected`.
- Test and example values are finite, plain JSON with no cycles.
- `https://` references are well formed; dates are real `YYYY-MM-DD` dates.
- A pack has at least one tutorial, problem, or problem set.

## Security and safety

- Prose in `text` is data. Escape it when rendering. Codefield converts it to safe HTML.
- `html` is raw by definition; sanitize it before inserting it into a page. Codefield already does.
- Problem code is never executed by validation. Run it only after an explicit learner action, in the host's sandbox or worker.
- Do not put secrets, tokens, private URLs, or personal data in a pack. A pack is meant to be shared.
- `references` and `homepage` must use HTTPS. Do not fetch them automatically while rendering a lesson.

## Version 2 fields

Version 2 is backward-compatible. Existing v1 packs remain valid and normalize with `version: 1` and empty v2 arrays. All new fields below are optional; when present, they are validated even on a v1 pack. Native Codefield adapter conversions remain valid v1 packs.

### Top-level arrays

| Field | Shape |
| --- | --- |
| `concepts[]` | `{id, title, summary, stage (0–8), prerequisites: [conceptId], languageNeutral, misconceptions: [string], resourceRefs: [https URL]}`. Prerequisite cycles are rejected. Concept ids must not collide with any tutorial, problem, set, path, project, media, or review id. |
| `projects[]` | `{id, title, goal, language, conceptIds, estimateMinutes?, milestones, tests, rubric, artifact: {type, description}, tools}`. Needs at least one milestone, one rubric item, and a non-empty artifact description. A milestone is `{id, title, doneWhen, tests: [{name, command}], reflectionPrompt}`. |
| `media[]` | `{id, type: diagram \| narration \| image \| chart, alt, caption, transcript, captions, src, tutorialId}`. `diagram`, `image`, and `chart` need `alt`; `narration` needs `transcript`. |
| `review[]` | `{id, tutorialId, conceptId, kind: quiz \| predict \| next-step \| spot-bug \| write \| explain, prompt, answer, options, intervalDays?}`. A `quiz` needs 2+ options and a zero-based index or letter answer; other kinds need answer text. |

### Tutorial v2 fields

| Field | Shape and rules |
| --- | --- |
| `conceptIds[]` | Concept ids from the same pack. |
| `steps[]` | `{id, type: read \| predict \| trace \| debug \| explain \| build \| quiz, title, prompt, conceptId, required}`. Prompt is required for every type except `read`. Step ids are unique in the tutorial. A non-empty list needs at least one `predict`, one `trace`, and one of `debug`, `build`, or `quiz`. |
| `traceFixtures[]` | `{id, conceptId, language, code, expected: {output?, minSteps?, facts: [string]}}`. At least two `facts`; `output` or `minSteps` is required. Hand-written `expected.steps` or `expected.trace` arrays are rejected: trace truth comes from running code. |
| `practice[]` | `{id, kind: predict \| trace \| write \| debug \| explain \| extend, prompt, conceptId, language, starter, solution, hints, tests: [{args, expected}], answer, options, rubric}`. `write`, `debug`, and `extend` need at least one test; `predict`, `trace`, and `explain` need answer text or two options. |
| `hints[]` | `{level: 1–4, text, evidence?}`. Tutorials with `steps` or `practice` need at least two hints with distinct levels and at least one hint below level 4. |
| `variants[]` | `{language, title?, summary?, sections?, checkpoint?}` per-language overrides. A language can appear only once. |

```json
{
  "format": "open-learning-pack",
  "version": 2,
  "id": "mini-loop",
  "title": "Predict before you run",
  "language": "python",
  "concepts": [
    { "id": "predict-before-run", "title": "Predict before you run", "summary": "Commit before reveal.", "stage": 0, "prerequisites": [], "languageNeutral": true, "misconceptions": [], "resourceRefs": [] }
  ],
  "tutorials": [{
    "id": "mini-loop-lesson",
    "title": "Predict the output",
    "summary": "One loop, one prediction.",
    "objectives": ["Predict one printed value."],
    "sections": ["`print(2 + 3)` prints 5."],
    "conceptIds": ["predict-before-run"],
    "steps": [
      { "id": "s-read", "type": "read", "prompt": "Read the loop.", "conceptId": "predict-before-run", "required": true },
      { "id": "s-predict", "type": "predict", "prompt": "What prints?", "conceptId": "predict-before-run", "required": true },
      { "id": "s-trace", "type": "trace", "prompt": "What is the value after line 1?", "conceptId": "predict-before-run", "required": true },
      { "id": "s-quiz", "type": "quiz", "prompt": "Which value prints?", "conceptId": "predict-before-run", "required": true }
    ],
    "hints": [
      { "level": 1, "text": "Read the expression one operator at a time." },
      { "level": 2, "text": "Add 2 and 3 before printing." }
    ],
    "traceFixtures": [
      { "id": "sum-trace", "language": "python", "code": "print(2 + 3)", "expected": { "output": "5", "facts": ["The expression evaluates to 5", "The program prints 5"] } }
    ]
  }],
  "problems": [],
  "problemSets": [],
  "paths": []
}
```

## Versioning policy

- Version 1 packs stay valid and keep `version: 1`. Version 2 adds the optional fields above; new drafts use `version: 2`.
- Additive fields and new optional section metadata do not change `version`.
- A change that makes an existing v1 pack invalid or changes the meaning of an existing field requires a new format version.
- Host-specific behavior belongs in `metadata`, not in a new top-level field.
- Unknown top-level fields are ignored by the SDK. Use `metadata` for anything a host needs to round-trip.
