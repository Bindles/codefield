// Language capability registry — one checked record per language and feature.
//
// Data only: no DOM, no network, no side effects. tools/capability-check.mjs
// checks this list against the runtime registry and the source modules that
// implement each feature, then writes docs/capability-matrix.md.
//
// A surface must ask this registry before it offers a feature:
//   import {capabilityFor, capabilityReady, capabilityWorks} from './capability-registry.js';
//   const trace = capabilityFor(language, 'trace');
//   if (!capabilityWorks(language, 'trace')) showNotice(trace.reason, trace.nextStep);
//   if (!capabilityReady(language, 'trace')) disablePickerEntry(language);
//
// Status keys:
//   ready       — works for normal use in the documented scope.
//   limited     — works only for a subset, or still needs a release gate or fuller coverage.
//   unavailable — must not be offered as a working action.
//   planned     — named work with no working path yet.

import {RUNTIMES} from './runtime-registry.js';

export const CAPABILITY_VERSION = 1;

export const CAPABILITY_STATUS = Object.freeze([
  'ready', 'limited', 'unavailable', 'planned'
]);

export const CAPABILITY_FEATURES = Object.freeze([
  {
    id: 'run',
    label: 'Run',
    summary: 'Execute source and show the output.'
  },
  {
    id: 'livePreview',
    label: 'Output preview',
    summary: 'Estimate printed output before a full run. This is not live values.'
  },
  {
    id: 'trace',
    label: 'Trace',
    summary: 'Record line and value steps for replay.'
  },
  {
    id: 'practice',
    label: 'Practice examples',
    summary: 'Run published examples and compare returned values.'
  },
  {
    id: 'methods',
    label: 'Methods',
    summary: 'Show method help and completion from local catalogs.'
  },
  {
    id: 'diagnostics',
    label: 'Diagnostics',
    summary: 'Point to source lines and explain failures; optional strict review adds conservative checks.'
  },
  {
    id: 'translation',
    label: 'Translation',
    summary: 'Convert code through the canonical plan in Algorithm Studio.'
  },
  {
    id: 'lessonExamples',
    label: 'Lesson solutions',
    summary: 'Provide a worked solution for the 17 core Learn topics.'
  }
]);

export const CAPABILITY_LANGUAGES = Object.freeze(
  RUNTIMES.map(({id, label}) => Object.freeze({id, label}))
);

const EVIDENCE = Object.freeze({
  run: ['app/runtime-registry.js', 'docs/runtime-registry.md'],
  livePreview: ['src/live-preview.js'],
  trace: ['docs/trace2-language-coverage.md', 'app/record-trace.js', 'app/scalar-trace.js'],
  practice: ['app/multilang-judge.js', 'app/compiled-practice.js', 'app/interpreted-examples.js', 'docs/language-parity.md'],
  methods: ['docs/method-inventory.md', 'docs/language-reference.md', 'app/shared-completion.js'],
  diagnostics: ['app/strict-language.js', 'src/smart-errors.js', 'app/error-guidance.js'],
  translation: ['app/code-to-base.js', 'app/algorithm-translate.js', 'docs/WORKSPACE-READINESS.md'],
  lessonExamples: [
    'app/curriculum.js', 'app/language-path.js', 'app/lesson-solutions.js',
    'app/lesson-c-solutions.js', 'app/lesson-cpp-solutions.js',
    'app/lesson-csharp-solutions.js', 'app/lesson-go-solutions.js',
    'app/lesson-java-solutions.js', 'app/lesson-rust-solutions.js'
  ]
});

const cells = new Map();

function put(language, feature, status, reason, nextStep, evidence = EVIDENCE[feature]) {
  cells.set(language + '|' + feature, Object.freeze({
    language,
    feature,
    status,
    reason,
    nextStep,
    evidence: Object.freeze([...evidence])
  }));
}

// 1. Run — derived from the runtime registry.
for (const runtime of RUNTIMES) {
  const available = runtime.provider !== 'export-only';
  put(
    runtime.id, 'run',
    available ? 'ready' : 'unavailable',
    runtime.availabilityReason,
    runtime.recovery,
    EVIDENCE.run
  );
}

// 2. Live preview — src/live-preview.js covers JavaScript and Python only.
for (const {id} of CAPABILITY_LANGUAGES) {
  const supported = id === 'javascript' || id === 'python';
  put(
    id, 'livePreview',
    supported ? 'limited' : 'unavailable',
    supported
      ? 'Estimates printed output for a small subset of code; it does not run code.'
      : 'No live printed-output preview for this language.',
    supported
      ? 'Run code for the real output.'
      : 'Run code or check the saved output instead.',
    EVIDENCE.livePreview
  );
}

// 3. Trace — recorded line and value steps, or partial scalar probes.
put('javascript', 'trace', 'limited',
  'Recorded line and value steps work in Playground and Practice. The Trace 2.0 v1 gate is still open, so the trace picker does not list this language yet.',
  'Use Record in Playground or Live Trace in Practice; do not expect a Trace picker entry yet.');
put('python', 'trace', 'limited',
  'Recorded line and value steps work in Playground and Practice. The Trace 2.0 v1 gate is still open, so the trace picker does not list this language yet.',
  'Use Record in Playground or Live Trace in Practice; do not expect a Trace picker entry yet.');
put('ruby', 'trace', 'limited',
  'Recorded line and value steps work in Playground and Practice. The Trace 2.0 v1 gate is still open, so the trace picker does not list this language yet.',
  'Use Record in Playground or Live Trace in Practice; do not expect a Trace picker entry yet.');
put('c', 'trace', 'limited',
  'Only simple integer declarations are observed; full line and value tracing is not available.',
  'Use the run output and C observations; expect no full trace.',
  [...EVIDENCE.trace, 'app/c-observations.js']);
for (const id of ['rust', 'cpp', 'csharp', 'java']) {
  put(id, 'trace', 'limited',
    'Compiled practice scripts probe selected scalar initializers only; full line and value tracing is not available.',
    'Use the run output; expect probes for simple declarations only.',
    [...EVIDENCE.trace, 'app/compiled-practice.js']);
}
put('crystal', 'trace', 'unavailable',
  'No line or scalar probe exists for Crystal; full line and value tracing is not available.',
  'Use the run output; expect no trace.',
  [...EVIDENCE.trace, 'app/scalar-trace.js']);
put('go', 'trace', 'limited',
  'Selected simple declarations can produce trace checkpoints; comprehensive line tracing is not implemented for Go.',
  'Use simple declarations for checkpoints and the run output for the rest.',
  [...EVIDENCE.trace, 'docs/language-parity.md', 'app/go-practice.js']);
put('elixir', 'trace', 'unavailable',
  'No trace probe exists for Elixir.',
  'Run is unavailable too; export the .exs file and inspect it locally.',
  [...EVIDENCE.trace, 'app/compiled-practice.js']);

// 4. Practice examples — every runnable language has a limited harness.
for (const {id} of CAPABILITY_LANGUAGES) {
  if (id === 'elixir') {
    put(id, 'practice', 'unavailable',
      'Execution is unavailable, so published examples cannot run.',
      'Export the .exs file and run it on your computer.',
      ['app/runtime-registry.js', 'app/compiled-practice.js', 'app/elixir-practice.js']);
  } else if (['javascript', 'python', 'ruby'].includes(id)) {
    put(id, 'practice', 'limited',
      'The public example harness runs supported function signatures, including some tree and list shapes; other shapes return no harness.',
      'Use supported primitive, array, tree, or list shapes, or run a full program in Playground.');
  } else {
    put(id, 'practice', 'limited',
      'The public example harness supports primitive and array arguments with JSON results; custom imports and richer shapes are not covered.',
      'Use supported argument and return shapes, or run a full program in Playground.');
  }
}

// 5. Methods — one local catalog per language; row counts from the inventory.
put('ruby', 'methods', 'limited',
  '994 catalog rows; 26 have no signature and no row names a language version.',
  'Use the local method index and official docs for exact signatures.');
put('python', 'methods', 'limited',
  '90 catalog rows; no row has a recorded signature or language version.',
  'Use the local method index and official docs for exact signatures.');
put('javascript', 'methods', 'limited',
  '78 catalog rows with signatures; no row names a language version, and the catalog is not exhaustive.',
  'Use the local method index and official docs for exact signatures.');
put('rust', 'methods', 'limited',
  '510 catalog rows; no row has a recorded signature or language version.',
  'Use the local method index and official docs for exact signatures.');
put('c', 'methods', 'limited',
  '65 catalog rows with signatures; no row names a language version, and the catalog is not exhaustive.',
  'Use the local method index and official docs for exact signatures.');
put('cpp', 'methods', 'limited',
  '35 catalog rows; no row has a recorded signature or language version.',
  'Use the local method index and official docs for exact signatures.');
put('go', 'methods', 'limited',
  '167 catalog rows with signatures; no row names a language version.',
  'Use the local method index and official docs for exact signatures.');
put('csharp', 'methods', 'limited',
  '133 catalog rows; no row has a recorded signature or language version.',
  'Use the local method index and official docs for exact signatures.');
put('java', 'methods', 'limited',
  '124 catalog rows; no row has a recorded signature or language version.',
  'Use the local method index and official docs for exact signatures.');
put('crystal', 'methods', 'limited',
  '78 catalog rows; no row has a recorded signature or language version.',
  'Use the local method index and official docs for exact signatures.');
put('elixir', 'methods', 'limited',
  '186 catalog rows with signatures; no row names a language version.',
  'Use the local method index and official docs for exact signatures.');

// 6. Diagnostics — runtime or compiler errors plus opt-in strict review.
for (const {id} of CAPABILITY_LANGUAGES) {
  if (id === 'elixir') {
    put(id, 'diagnostics', 'limited',
      'Runtime diagnostics are unavailable because execution is unavailable; opt-in strict review can still check source.',
      'Use Strict review and export the file to run it locally.');
  } else {
    put(id, 'diagnostics', 'limited',
      'Runtime or compiler errors can point at source lines; opt-in strict review adds conservative rules. The shared diagnostic contract is not wired to every surface yet.',
      'Read the error card and turn on Strict review for a second check.');
  }
}

// 7. Translation — Algorithm Studio's portable structured subset.
for (const {id} of CAPABILITY_LANGUAGES) {
  if (['javascript', 'python', 'ruby', 'rust', 'cpp', 'csharp', 'crystal', 'java'].includes(id)) {
    put(id, 'translation', 'limited',
      'Algorithm Studio translates a small structured subset through the canonical plan; arbitrary code is not supported.',
      'Use a supported function shape and fix any construct errors shown by the studio.');
  } else {
    put(id, 'translation', 'unavailable',
      'Algorithm Studio has no reverse parser or code generator for this language.',
      'Choose a supported language or convert the plan by hand.');
  }
}

// 8. Lesson solutions — core topics in the original language and translations.
put('javascript', 'lessonExamples', 'ready',
  'All 17 core Learn topics have a JavaScript checkpoint solution.',
  'Open Learn and pick a lesson, or change the language for a track that allows it.');
for (const id of ['ruby', 'python', 'c', 'cpp', 'csharp', 'go', 'java', 'rust']) {
  put(id, 'lessonExamples', 'limited',
    'All 17 core topics have a solution in this language; not every other track or lesson does.',
    'Use a core lesson that offers this language; check the language label before you start another track.');
}
for (const id of ['crystal', 'elixir']) {
  put(id, 'lessonExamples', 'unavailable',
    'No worked solution set exists for the 17 core topics; only starter content is available.',
    'Use JavaScript or a language with a solution set, or read the reference.',
    [...EVIDENCE.lessonExamples, 'docs/language-parity.md']);
}

const featureIds = CAPABILITY_FEATURES.map(feature => feature.id);

export const CAPABILITIES = Object.freeze(
  CAPABILITY_LANGUAGES.flatMap(({id}) => featureIds.map(feature => cells.get(id + '|' + feature)))
);

const byKey = new Map(CAPABILITIES.map(record => [record.language + '|' + record.feature, record]));

/** Return the record for one language and feature, or null when unknown. */
export function capabilityFor(language, feature) {
  return byKey.get(language + '|' + feature) || null;
}

/** Return all feature records for one language in feature order. */
export function capabilitiesFor(language) {
  return CAPABILITIES.filter(record => record.language === language);
}

/** True when a working path exists (status ready or limited). */
export function capabilityWorks(language, feature) {
  const record = capabilityFor(language, feature);
  return record?.status === 'ready' || record?.status === 'limited';
}

/** True only when a feature is safe to offer as a normal action or picker entry. */
export function capabilityReady(language, feature) {
  return capabilityFor(language, feature)?.status === 'ready';
}

/** Reason and next step for a disabled or limited action. */
export function capabilityNotice(language, feature) {
  const record = capabilityFor(language, feature);
  if (!record) return null;
  return {status: record.status, reason: record.reason, nextStep: record.nextStep};
}
