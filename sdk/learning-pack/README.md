# Open Learning Pack SDK

One portable JSON format for tutorials, runnable problems, timed problem sets, and ordered learning paths.

- **Format:** `open-learning-pack`, version `1` or `2` (v2 adds concepts, lesson steps, trace fixtures, practice, hints, projects, media, reviews, variants)
- **Extension:** `.learning-pack.json`
- **Schema:** [`learning-pack.schema.json`](./learning-pack.schema.json) (normalized export shape; authoring shorthand is normalized by the SDK first)
- **Full specification:** [`docs/learning-pack-format.md`](../../docs/learning-pack-format.md)
- **Agent handoff:** [`docs/learning-pack-agent-brief.md`](../../docs/learning-pack-agent-brief.md)

The core module has no dependencies. It runs in Node, in a browser worker, or in any modern JavaScript runtime. It is not published to npm; import it from this folder or copy the folder into your project. The examples below use paths from the repository root.

## Quick start

```js
import {
  defineLearningPack,
  readLearningPack,
  exportLearningPack,
  validateLearningPack,
  learningPackStats
} from './sdk/learning-pack/index.js';

const draft = {
  id: 'mini-python',
  title: 'Mini Python',
  language: 'python',
  tutorials: [{
    id: 'mini-print',
    title: 'Print a value',
    summary: 'Run one expression and see the result.',
    objectives: ['Use print to display a value.'],
    sections: [
      { type: 'prose', text: '`print` sends a value to standard output.' },
      { type: 'code', code: 'print(42)', language: 'python' }
    ]
  }],
  problems: []
};

const pack = defineLearningPack(draft);
console.log(exportLearningPack(pack));
console.log(learningPackStats(pack));
```

`defineLearningPack` normalizes shorthand and fills defaults. `readLearningPack` is strict: it requires `format: "open-learning-pack"` and `version: 1` or `2`. Version 1 packs stay valid and keep `version: 1`; new drafts use `version: 2`.

`validateLearningPack(input)` never throws. It returns:

```js
{ ok: false, pack: null, issues: [{ path: 'tutorials[0].sections[0].answer', message: 'is required' }] }
```

`defineLearningPack` throws a `LearningPackError` with the same `.issues` array.

## API

| Export | Purpose |
| --- | --- |
| `LEARNING_PACK_FORMAT`, `LEARNING_PACK_VERSION`, `LEARNING_PACK_LEGACY_VERSIONS` | Constants for the standard (current version `2`; legacy version `1`). |
| `defineLearningPack(input)` | Validate and normalize a draft or a normalized pack. |
| `readLearningPack(value)` | Parse and validate a standard object or JSON string. |
| `validateLearningPack(input)` | Non-throwing validation with issue paths. |
| `exportLearningPack(pack, options)` | Serialize normalized JSON; `space` defaults to `2`. |
| `isLearningPack(value)` | True when the object declares the standard format. |
| `learningPackStats(pack)` | Counts for paths, stages, tutorials, problems, sets, minutes, tests, languages, and difficulty. |
| `learningPackOutline(pack)` | A compact tree for a review or README. |
| `mergeLearningPacks(packs, metadata)` | Combine disjoint packs; duplicate ids fail. |
| `toSlug(value)` | Make a valid, readable id. |
| `createLearningPackDraft({ id, title })` | Start an empty, unvalidated authoring draft. |

## Codefield adapter

The core does not know about Codefield. The adapter is a factory that receives the host's existing content/problem validators:

```js
import { createCodefieldAdapter } from './sdk/learning-pack/codefield.js';
import { defineContentPack, readContentPack } from './app/content-sdk.js';
import { makeProblemPack, readProblemPack } from './app/problem-sdk.js';

const adapter = createCodefieldAdapter({
  defineContentPack,
  readContentPack,
  makeProblemPack,
  readProblemPack
});

const universal = adapter.readAnyLearningPack(legacyPack);
const content = adapter.toContentPack(universal);
const practice = adapter.toProblemPack(universal);
```

Codefield's app entry point already wires this up:

```js
import { readAnyLearningPack, toContentPack } from './app/learning-pack.js';
```

The adapter preserves the universal file's glossary, references, metadata, and follow-ups where the host can carry them. Codefield's current Learn and Practice screens may not render every extension. Problem sets are flattened into native path stages when exporting to the Codefield content format.

## Command line

```bash
node tools/learning-pack.js validate pack.learning-pack.json
node tools/learning-pack.js outline pack.learning-pack.json
node tools/learning-pack.js convert pack.learning-pack.json --to content --out pack.content.json
node tools/learning-pack.js convert legacy.json --to universal --out pack.learning-pack.json
node tools/learning-pack.js merge one.json two.json --id combined --title "Combined" --out combined.learning-pack.json
node tools/learning-pack.js scaffold --id my-course --title "My course" --language python --out my-course.learning-pack.json
```

The CLI accepts standard packs and both legacy Codefield pack formats.

## Design boundaries

- The core is intentionally one dependency-free file so it can be copied into another repository without a package install. Host-specific conversion lives in `codefield.js`; the core has no Codefield imports.
- The format stores data, never executable plugins.
- Validation never runs learner code.
- `text` is safe prose; `html` is raw and must be sanitized by the host.
- `metadata` is for host-specific JSON. Unknown top-level fields are ignored.
- `revision` tracks content changes; `version` tracks the format.
