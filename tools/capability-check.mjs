// Check the language capability registry against the app.
//
// The registry is only useful if it matches what the code can do. This check
// compares the matrix with the runtime registry and the feature sources, checks
// that every evidence file exists and that the Playground picker offers the
// same languages, then compares docs/capability-matrix.md with the generated
// page. It makes no network calls.
//
// Run: node tools/capability-check.mjs
// Update docs/capability-matrix.md: node tools/capability-check.mjs --write
// Evidence: .cache/qa/capability-matrix.json

import {existsSync} from 'node:fs';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {
  CAPABILITIES,
  CAPABILITY_FEATURES,
  CAPABILITY_LANGUAGES,
  CAPABILITY_STATUS,
  CAPABILITY_VERSION,
  capabilityFor
} from '../app/capability-registry.js';
import {CODE_LANGUAGES} from '../app/code-languages.js';
import {RUNTIMES} from '../app/runtime-registry.js';
import {LIVE_PREVIEW_LANGUAGES} from '../src/live-preview.js';
import {translatableLanguages} from '../app/code-to-base.js';
import {STRICT_LANGUAGES} from '../app/strict-language.js';
import {curriculum} from '../app/curriculum.js';
import {lessonSolutions} from '../app/lesson-solutions.js';
import {cLessonSolutions} from '../app/lesson-c-solutions.js';
import {cppLessonSolutions} from '../app/lesson-cpp-solutions.js';
import {csharpLessonSolutions} from '../app/lesson-csharp-solutions.js';
import {goLessonSolutions} from '../app/lesson-go-solutions.js';
import {javaLessonSolutions} from '../app/lesson-java-solutions.js';
import {rustLessonSolutions} from '../app/lesson-rust-solutions.js';
import {instrumentScalars} from '../app/scalar-trace.js';
import {instrumentInterpreted, instrumentPracticeJavaScript} from '../app/trace.js';
import {parseOffered} from './runtime-registry-check.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = '.cache/qa/capability-matrix.json';
const DOC = 'docs/capability-matrix.md';
const LANGUAGE_ORDER = CAPABILITY_LANGUAGES.map(item => item.id);
const FEATURE_ORDER = CAPABILITY_FEATURES.map(item => item.id);
const EVIDENCE_PATTERN = /^[A-Za-z0-9._/-]+$/;
const EXPORT_ONLY = 'export-only';
const TRANSLATED_LESSON_LANGUAGES = ['ruby', 'python', 'c', 'cpp', 'csharp', 'go', 'java', 'rust'];
const TRACE_SAMPLES = Object.freeze({
  javascript: 'function add(x) {\n const y = x + 1;\n return y;\n}',
  python: 'def add(x):\n    y = x + 1\n    return y',
  ruby: 'def add(x)\n  y = x + 1\n  y\nend',
  c: 'int main(){\n int x = 1;\n return 0;\n}',
  cpp: 'int main(){\n int x = 1;\n}',
  rust: 'fn main(){\n let x: i32 = 1;\n}',
  go: 'package main\nfunc main(){\n x := 1\n}',
  csharp: 'class Program{ static void Main(){\n int x = 1;\n}}',
  java: 'class Main{ public static void main(String[] a){\n int x = 1;\n}}',
  crystal: 'def add(x)\n  y = x + 1\n  y\nend',
  elixir: 'defmodule M do\n  def add(x) do\n    y = x + 1\n    y\n  end\nend'
});

// Probe the real instrumentation helpers with one small sample per language.
export function probeTraceLanguages() {
  const supported = [];
  for (const [language, code] of Object.entries(TRACE_SAMPLES)) {
    try {
      if (language === 'javascript') {
        if (instrumentPracticeJavaScript(code, true).code.includes('observe')) supported.push(language);
      } else if (language === 'python' || language === 'ruby') {
        if (instrumentInterpreted(language, code, true)) supported.push(language);
      } else if (instrumentScalars(language, code) !== code) {
        supported.push(language);
      }
    } catch {}
  }
  return supported.sort();
}

function nonEmpty(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function topicsWith(object, language) {
  return Object.keys(object || {})
    .filter(id => nonEmpty(object[id]?.[language]))
    .sort();
}

function topicsWithValues(object) {
  return Object.keys(object || {})
    .filter(id => nonEmpty(object[id]))
    .sort();
}

export function parseMethodInventory(markdown) {
  const rows = {};
  for (const line of String(markdown || '').split(/\r?\n/)) {
    const match = line.match(/^\|\s*(Ruby|Python|JavaScript|Rust|C\+\+|C#|Java|Crystal|Elixir|Go|C)\s*\|\s*`[^`]+`\s*\|\s*(\d+)\s*\|/);
    if (match) rows[match[1]] = Number(match[2]);
  }
  return rows;
}

export async function loadFacts(root = ROOT) {
  const methodInventory = await readFile(resolve(root, 'docs/method-inventory.md'), 'utf8');
  const core = curriculum.lessons || [];
  return {
    runtimes: RUNTIMES,
    codeLanguages: CODE_LANGUAGES,
    livePreview: [...LIVE_PREVIEW_LANGUAGES],
    translation: [...translatableLanguages],
    strict: [...STRICT_LANGUAGES],
    traceLanguages: probeTraceLanguages(),
    coreTopics: core.map(lesson => lesson.id).sort(),
    jsSolutionCount: core.filter(lesson => nonEmpty(lesson.checkpoint?.solution)).length,
    translatedSolutions: {
      ruby: topicsWith(lessonSolutions, 'ruby'),
      python: topicsWith(lessonSolutions, 'python'),
      c: topicsWithValues(cLessonSolutions),
      cpp: topicsWithValues(cppLessonSolutions),
      csharp: topicsWithValues(csharpLessonSolutions),
      go: topicsWithValues(goLessonSolutions),
      java: topicsWithValues(javaLessonSolutions),
      rust: topicsWithValues(rustLessonSolutions)
    },
    methodInventory
  };
}

export function validateRecords(records, {
  languages = LANGUAGE_ORDER,
  features = FEATURE_ORDER
} = {}) {
  const errors = [];
  const languageSet = new Set(languages);
  const featureSet = new Set(features);
  const seen = new Set();

  for (const record of records || []) {
    const label = (record?.language || '?') + ' / ' + (record?.feature || '?');
    if (!languageSet.has(record?.language)) errors.push(label + ': unknown language');
    if (!featureSet.has(record?.feature)) errors.push(label + ': unknown feature');
    const key = record?.language + '|' + record?.feature;
    if (seen.has(key)) errors.push(label + ': duplicate cell');
    seen.add(key);
    if (!CAPABILITY_STATUS.includes(record?.status)) errors.push(label + ': unknown status ' + record?.status);
    if (!nonEmpty(record?.reason)) errors.push(label + ': missing reason');
    if (!nonEmpty(record?.nextStep)) errors.push(label + ': missing nextStep');
    if (!Array.isArray(record?.evidence) || !record.evidence.length) {
      errors.push(label + ': missing evidence');
    } else {
      for (const file of record.evidence) {
        if (!nonEmpty(file) || !EVIDENCE_PATTERN.test(file) || file.startsWith('/') || file.split('/').includes('..')) {
          errors.push(label + ': bad evidence path ' + file);
        }
      }
    }
  }

  for (const language of languages) {
    for (const feature of features) {
      if (!seen.has(language + '|' + feature)) errors.push(language + ': missing ' + feature);
    }
  }
  return errors;
}

export function checkAgreement(records, facts) {
  const errors = [];
  const map = new Map(records.map(record => [record.language + '|' + record.feature, record]));
  const cell = (language, feature) => map.get(language + '|' + feature);

  const ids = records
    .map(record => record.language)
    .filter((id, index, list) => list.indexOf(id) === index);
  const runtimeIds = facts.runtimes.map(runtime => runtime.id);
  for (const id of runtimeIds) {
    if (!ids.includes(id)) errors.push('languages: runtime registry has ' + id + ' but the capability registry does not');
  }
  for (const id of ids) {
    if (!runtimeIds.includes(id)) errors.push('languages: capability registry has ' + id + ' but the runtime registry does not');
  }
  for (const item of CAPABILITY_LANGUAGES) {
    if (facts.codeLanguages[item.id] !== item.label) {
      errors.push('languages: ' + item.id + ' label ' + item.label + ' does not match code-languages.js');
    }
    const runtime = facts.runtimes.find(entry => entry.id === item.id);
    if (runtime && runtime.label !== item.label) {
      errors.push('languages: ' + item.id + ' label ' + item.label + ' does not match runtime-registry.js');
    }
  }

  const exportOnly = new Set(
    facts.runtimes.filter(runtime => runtime.provider === EXPORT_ONLY).map(runtime => runtime.id)
  );

  // Run: ready for every runnable language; unavailable for export-only.
  for (const runtime of facts.runtimes) {
    const record = cell(runtime.id, 'run');
    if (!record) continue;
    const expected = exportOnly.has(runtime.id) ? 'unavailable' : 'ready';
    if (record.status !== expected) errors.push(runtime.id + ' / run: expected ' + expected + ', found ' + record.status);
  }

  // Output preview: limited for the two supported languages, unavailable for the rest.
  for (const id of LANGUAGE_ORDER) {
    const record = cell(id, 'livePreview');
    if (!record) continue;
    const expected = facts.livePreview.includes(id) ? 'limited' : 'unavailable';
    if (record.status !== expected) errors.push(id + ' / livePreview: expected ' + expected + ', found ' + record.status);
  }

  // Trace: limited for each language whose real instrumentation helper changes
  // a small sample; unavailable for the rest.
  for (const id of LANGUAGE_ORDER) {
    const record = cell(id, 'trace');
    if (!record) continue;
    const expected = facts.traceLanguages.includes(id) ? 'limited' : 'unavailable';
    if (record.status !== expected) errors.push(id + ' / trace: expected ' + expected + ', found ' + record.status);
  }

  // Translation: limited for the portable subset, unavailable for the rest.
  for (const id of LANGUAGE_ORDER) {
    const record = cell(id, 'translation');
    if (!record) continue;
    const expected = facts.translation.includes(id) ? 'limited' : 'unavailable';
    if (record.status !== expected) errors.push(id + ' / translation: expected ' + expected + ', found ' + record.status);
  }

  // Diagnostics: strict review covers every language; no shared contract yet.
  for (const id of LANGUAGE_ORDER) {
    const record = cell(id, 'diagnostics');
    if (!record) continue;
    const expected = facts.strict.includes(id) ? 'limited' : 'unavailable';
    if (record.status !== expected) errors.push(id + ' / diagnostics: expected ' + expected + ', found ' + record.status);
  }

  // Practice stays unavailable wherever run is unavailable. The per-language
  // harness shapes are covered by their own tests, not re-derived here.
  for (const id of LANGUAGE_ORDER) {
    const record = cell(id, 'practice');
    if (!record) continue;
    const expected = exportOnly.has(id) ? 'unavailable' : 'limited';
    if (record.status !== expected) errors.push(id + ' / practice: expected ' + expected + ', found ' + record.status);
  }

  // Methods: every language has a catalog row set; no row has a version label.
  for (const id of LANGUAGE_ORDER) {
    const record = cell(id, 'methods');
    if (record && record.status !== 'limited') {
      errors.push(id + ' / methods: expected limited, found ' + record.status);
    }
  }

  // Lesson solutions: JavaScript plus the eight translated solution sets.
  const core = facts.coreTopics || [];
  const coreSet = new Set(core);
  if (core.length !== 17) errors.push('lessonExamples: expected 17 core topics, found ' + core.length);
  if (facts.jsSolutionCount !== core.length) {
    errors.push('lessonExamples: JavaScript checkpoint solutions ' + facts.jsSolutionCount + ' of ' + core.length);
  }
  const translated = facts.translatedSolutions || {};
  for (const language of Object.keys(translated)) {
    if (!TRANSLATED_LESSON_LANGUAGES.includes(language)) {
      errors.push('lessonExamples: unexpected translated solution set ' + language);
    }
  }
  for (const language of TRANSLATED_LESSON_LANGUAGES) {
    const topics = translated[language];
    if (!Array.isArray(topics)) {
      errors.push('lessonExamples: missing solution set ' + language);
      continue;
    }
    const topicSet = new Set(topics);
    for (const id of coreSet) {
      if (!topicSet.has(id)) errors.push('lessonExamples: ' + language + ' is missing topic ' + id);
    }
    for (const id of topicSet) {
      if (!coreSet.has(id)) errors.push('lessonExamples: ' + language + ' has extra topic ' + id);
    }
  }
  const solutionLanguages = new Set(['javascript', ...TRANSLATED_LESSON_LANGUAGES]);
  for (const id of LANGUAGE_ORDER) {
    const record = cell(id, 'lessonExamples');
    if (!record) continue;
    const expected = id === 'javascript'
      ? 'ready'
      : solutionLanguages.has(id) ? 'limited' : 'unavailable';
    if (record.status !== expected) errors.push(id + ' / lessonExamples: expected ' + expected + ', found ' + record.status);
  }

  // Method row counts must match docs/method-inventory.md.
  if (facts.methodInventory) {
    const inventoryRows = parseMethodInventory(facts.methodInventory);
    for (const {id, label} of CAPABILITY_LANGUAGES) {
      const record = cell(id, 'methods');
      const rows = inventoryRows[label];
      if (!Number.isFinite(rows)) {
        errors.push('methods: docs/method-inventory.md has no row count for ' + label);
        continue;
      }
      if (record && !record.reason.startsWith(rows + ' catalog rows')) {
        errors.push(id + ' / methods: reason does not start with the inventory count ' + rows);
      }
    }
  }
  return errors;
}

export async function checkEvidenceFiles(records, root = ROOT) {
  const errors = [];
  const checked = new Set();
  for (const record of records) {
    for (const file of record.evidence || []) {
      if (checked.has(file)) continue;
      checked.add(file);
      if (!existsSync(resolve(root, file))) {
        errors.push('evidence file is missing: ' + file);
      }
    }
  }
  return errors;
}

export function checkOffered(records, offered) {
  const errors = [];
  const languages = records
    .map(record => record.language)
    .filter((id, index, list) => list.indexOf(id) === index);
  const expected = new Set(languages);
  const actual = new Set((offered || []).map(item => item.id));
  for (const id of expected) {
    if (!actual.has(id)) errors.push('picker is missing ' + id);
  }
  for (const id of actual) {
    if (!expected.has(id)) errors.push('picker offers ' + id + ' but the capability registry does not list it');
  }
  return errors;
}

function cell(value) {
  return String(value ?? '—').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
}

function tableRow(values) {
  return '| ' + values.map(cell).join(' | ') + ' |';
}

export function renderMarkdown(records) {
  const statusCounts = Object.fromEntries(CAPABILITY_STATUS.map(status => [
    status, records.filter(record => record.status === status).length
  ]));
  const lines = [
    '# Language capability matrix (U02)',
    '',
    'Generated from `app/capability-registry.js`. Do not edit this page by hand.',
    'Change the registry, then run `node tools/capability-check.mjs --write`.',
    '',
    'This page is the one status table for each supported language and feature.',
    'A surface must read the registry before it offers a feature.',
    '',
    '## Status keys',
    '',
    '| Status | Meaning |',
    '| --- | --- |',
    '| ready | Works for normal use in the documented scope. |',
    '| limited | Works only for a subset, or still needs a release gate or fuller coverage. |',
    '| unavailable | Must not be offered as a working action. Show the reason and next step, or hide it. |',
    '| planned | Named work with no working path yet. |',
    '',
    '## Matrix',
    '',
    '| Language | ' + CAPABILITY_FEATURES.map(feature => feature.label).join(' | ') + ' |',
    '| --- | ' + CAPABILITY_FEATURES.map(() => '---').join(' | ') + ' |'
  ];
  for (const {id, label} of CAPABILITY_LANGUAGES) {
    const statuses = CAPABILITY_FEATURES.map(feature => capabilityFor(id, feature.id)?.status || '?');
    lines.push(tableRow([label, ...statuses]));
  }
  lines.push(
    '',
    '**Cells:** ' + records.length + ' total — ' + CAPABILITY_STATUS.map(status => statusCounts[status] + ' ' + status).join(', ') + '.',
    '',
    '## Feature scope',
    ''
  );
  for (const feature of CAPABILITY_FEATURES) {
    lines.push('- **' + feature.label + '** (`' + feature.id + '`): ' + feature.summary);
  }
  lines.push(
    '',
    '`trace` covers recorded live values and steps. `livePreview` (Output preview) estimates printed output only; it is not a live-value view.',
    '',
    '## Notes by language',
    '',
    'Each note gives the status, reason, and next step for every cell, including ready cells such as Run.',
    ''
  );
  for (const {id, label} of CAPABILITY_LANGUAGES) {
    lines.push('### ' + label, '');
    for (const feature of CAPABILITY_FEATURES) {
      const record = capabilityFor(id, feature.id);
      if (!record) continue;
      lines.push('- **' + feature.label + ' — ' + record.status + ':** ' + record.reason + ' Next: ' + record.nextStep);
    }
    lines.push('');
  }
  lines.push(
    '## Using the registry',
    '',
    '```js',
    "import {capabilityFor, capabilityReady, capabilityWorks} from './capability-registry.js';",
    '',
    "const trace = capabilityFor(language, 'trace');",
    "if (!capabilityWorks(language, 'trace')) {",
    '  // No working path. Show trace.reason and trace.nextStep.',
    '}',
    "if (!capabilityReady(language, 'trace')) {",
    '  // A partial path exists somewhere. Do not add a normal picker entry yet.',
    '}',
    '```',
    '',
    '## What the check proves',
    '',
    '- Every language in `app/runtime-registry.js` has every feature exactly once.',
    '- Every cell has a known status, a reason, a next step, evidence files and an allowed evidence path.',
    '- Every evidence file exists in the checkout.',
    '- `run` matches the runtime provider: export-only languages are unavailable.',
    '- Output preview matches `LIVE_PREVIEW_LANGUAGES` in `src/live-preview.js`.',
    '- Trace matches the real instrumentation helpers, probed with one small sample per language: structured trace for JavaScript, Python, and Ruby; scalar probes for C, C++, Rust, Go, C#, and Java. Crystal and Elixir have no probe.',
    '- Translation matches `translatableLanguages` in `app/code-to-base.js`.',
    '- Diagnostics matches `STRICT_LANGUAGES` in `app/strict-language.js`.',
    '- Practice is unavailable wherever run is unavailable. Per-language harness shapes are covered by their own tests, not re-derived here.',
    '- The 17 core lesson topics have JavaScript checkpoint solutions and one solution set for each of the eight translated languages. Crystal and Elixir have no solution set.',
    '- Method row counts match `docs/method-inventory.md`.',
    '- The Playground language picker offers the same languages as the registry.',
    '- This page matches the registry.',
    '',
    '## Run it',
    '',
    '```bash',
    'node tools/capability-check.mjs',
    'node tools/capability-check.mjs --write',
    'node --test tests/capability-registry.test.js',
    '```',
    '',
    'The check writes evidence to `.cache/qa/capability-matrix.json`.'
  );
  return lines.join('\n');
}

export async function run({write = false} = {}) {
  const facts = await loadFacts();
  const errors = [
    ...validateRecords(CAPABILITIES),
    ...checkAgreement(CAPABILITIES, facts),
    ...await checkEvidenceFiles(CAPABILITIES)
  ];
  const [html, deferred] = await Promise.all([
    readFile(resolve(ROOT, 'app/index.html'), 'utf8'),
    readFile(resolve(ROOT, 'app/index-deferred.tpl'), 'utf8')
  ]);
  const offered = parseOffered(html + deferred);
  errors.push(...checkOffered(CAPABILITIES, offered));

  const doc = renderMarkdown(CAPABILITIES);
  if (write) {
    await writeFile(resolve(ROOT, DOC), doc);
  } else {
    const current = await readFile(resolve(ROOT, DOC), 'utf8').catch(() => null);
    if (current === null) errors.push(DOC + ': missing; run node tools/capability-check.mjs --write');
    else if (current.replace(/\r\n/g, '\n') !== doc) errors.push(DOC + ': out of date; run node tools/capability-check.mjs --write');
  }

  console.log('Language    ' + CAPABILITY_FEATURES.map(feature => feature.id.padEnd(14)).join(' '));
  for (const {id, label} of CAPABILITY_LANGUAGES) {
    const statuses = CAPABILITY_FEATURES.map(feature => (capabilityFor(id, feature.id)?.status || '?').padEnd(14));
    console.log(label.padEnd(12) + statuses.join(' '));
  }
  const statusCounts = CAPABILITY_STATUS.map(status => status + ': ' + CAPABILITIES.filter(record => record.status === status).length).join(' | ');
  console.log('\nVersion: ' + CAPABILITY_VERSION + ' | Languages: ' + CAPABILITY_LANGUAGES.length + ' | Features: ' + CAPABILITY_FEATURES.length + ' | Cells: ' + CAPABILITIES.length + ' | ' + statusCounts);
  console.log('Offered picker languages: ' + offered.length + ' | Errors: ' + errors.length);
  for (const error of errors) console.log('  ! ' + error);

  await mkdir(resolve(ROOT, '.cache/qa'), {recursive: true});
  await writeFile(resolve(ROOT, OUT), JSON.stringify({
    checkedAt: new Date().toISOString(),
    version: CAPABILITY_VERSION,
    offered,
    cells: CAPABILITIES,
    statusCounts: Object.fromEntries(CAPABILITY_STATUS.map(status => [status, CAPABILITIES.filter(record => record.status === status).length])),
    errors
  }, null, 2) + '\n');
  if (errors.length) process.exitCode = 1;
  return errors;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await run({write: process.argv.includes('--write')});
}
