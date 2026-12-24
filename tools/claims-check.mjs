// Check product claims against the U02 capability registry and honest docs.
//
// Run: node tools/claims-check.mjs
// Evidence: .cache/qa/claims.json

import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {
  CAPABILITY_FEATURES,
  CAPABILITY_LANGUAGES,
  capabilityFor,
  capabilityReady,
  capabilityWorks
} from '../app/capability-registry.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = '.cache/qa/claims.json';

export const REQUIRED_CARDS = Object.freeze([
  'U01', 'U02', 'U03', 'U04', 'U05',
  'T01', 'C01', 'C02',
  'R01', 'R02', 'R04', 'S01', 'Q01'
]);

export const REQUIRED_DOCS = Object.freeze([
  'docs/learner-state.md',
  'docs/session-context.md',
  'docs/run-contract.md',
  'docs/learn-hub.md',
  'docs/practice-loop.md',
  'docs/storage-recovery.md',
  'docs/state-rule.md',
  'docs/start-flow.md',
  'docs/trace2-language-coverage.md',
  'docs/language-parity.md'
]);

const HONESTY = /\b(foundation|not wired|not yet|not done|not rewired|not claim|not surfaced|remain(?:s)? open|honest (?:gaps?|limits?|status)|open gaps?|current gaps?|stays? closed|open gap|do not (?:use|call|import|read|claim)|does not (?:open|claim|use)|not .* wired|not .* rewired|limits?|gaps?|no build)\b/i;

const LANGUAGE_NAME_TO_ID = Object.freeze({
  ...Object.fromEntries(CAPABILITY_LANGUAGES.map(({id, label}) => [label.toLowerCase(), id])),
  'javascript': 'javascript',
  'js': 'javascript',
  'typescript': 'typescript',
  'python 3': 'python',
  'c++': 'cpp',
  'c#': 'csharp'
});

/** Derive every feature count and status list from app/capability-registry.js. */
export function capabilityFacts() {
  const languages = CAPABILITY_LANGUAGES.map(({id, label}) => ({id, label}));
  const features = {};
  for (const feature of CAPABILITY_FEATURES) {
    const rows = languages.map(({id}) => {
      const record = capabilityFor(id, feature.id);
      return {
        id,
        status: record?.status || 'missing',
        works: capabilityWorks(id, feature.id),
        ready: capabilityReady(id, feature.id)
      };
    });
    features[feature.id] = {
      label: feature.label,
      works: rows.filter(row => row.works).map(row => row.id),
      ready: rows.filter(row => row.ready).map(row => row.id),
      limited: rows.filter(row => row.status === 'limited').map(row => row.id),
      unavailable: rows.filter(row => row.status === 'unavailable').map(row => row.id),
      missing: rows.filter(row => row.status === 'missing').map(row => row.id)
    };
  }
  return {
    totalLanguages: languages.length,
    languages,
    features,
    practiceCount: features.practice.works.length,
    runCount: features.run.works.length,
    traceReadyCount: features.trace.ready.length,
    lessonCount: features.lessonExamples.works.length
  };
}

/** Check README claim lines against the derived capability facts. */
export function checkReadmeClaims(readmeText, facts = capabilityFacts()) {
  const errors = [];
  const text = String(readmeText ?? '');
  const lines = text.split(/\r?\n/);

  for (const match of text.matchAll(/guided practice in (\d+) (?:runnable )?languages?/gi)) {
    const claimed = Number(match[1]);
    const expected = facts.practiceCount;
    const index = text.slice(0, match.index).split(/\r?\n/).length - 1;
    const line = lines[index] || match[0];
    if (!Number.isInteger(claimed) || claimed !== expected) {
      errors.push(`README says guided practice in ${claimed} languages, but U02 supports Practice in ${expected}.`);
    }
    if (expected < facts.totalLanguages && !/Elixir (?:is|as) (?:an? )?(?:editor-only|export-only)/i.test(line)) {
      errors.push(`README Practice count (${expected}) must say Elixir is export-only because U02 marks it unavailable.`);
    }
  }

  for (const match of text.matchAll(/Supported scalar and array function examples can also run in ([^.\n]+)\./gi)) {
    const names = match[1].split(/,| and /i).map(value => value.trim()).filter(Boolean);
    for (const name of names) {
      const id = LANGUAGE_NAME_TO_ID[name.toLowerCase()];
      if (!id) {
        errors.push(`README names an unknown language in the Practice example claim: ${name}.`);
        continue;
      }
      if (!facts.features.practice.works.includes(id)) {
        errors.push(`README claims Practice examples run in ${name}, but U02 marks Practice unavailable for ${id}.`);
      }
    }
  }

  for (const match of text.matchAll(/[^.\n]*Trace picker[^.\n]*\./gi)) {
    const sentence = match[0].trim();
    const claimsReady = /\b(offers?|lists?|available|supports?)\b/i.test(sentence);
    const negated = /\b(not|closed|gate|until|no .* yet|disabled)\b/i.test(sentence);
    if (claimsReady && !negated && facts.traceReadyCount === 0) {
      errors.push(`README claims the Trace picker offers Trace, but U02 has no language ready for Trace.`);
    }
  }

  const allLanguages = new RegExp(`\\b(run|practice|trace)\\b[^.\\n]*\\ball ${facts.totalLanguages} languages\\b`, 'gi');
  for (const match of text.matchAll(allLanguages)) {
    const featureId = match[1].toLowerCase();
    const feature = facts.features[featureId];
    if (feature && feature.works.length < facts.totalLanguages) {
      errors.push(`README claims ${feature.label} works in all ${facts.totalLanguages} languages, but U02 marks ${feature.unavailable.join(', ')} unavailable.`);
    }
  }

  return [...new Set(errors)];
}

/** Check required contract docs carry an honest limitation or status note. */
export function checkDocDisclosures(docs, facts = capabilityFacts()) {
  const errors = [];
  for (const relative of REQUIRED_DOCS) {
    const text = docs[relative];
    if (typeof text !== 'string') {
      errors.push(`Missing contract doc: ${relative}`);
      continue;
    }
    if (text.trim().length < 100) errors.push(`Contract doc is too short to disclose its status: ${relative}`);
    if (!HONESTY.test(text)) errors.push(`Contract doc has no honest status or limitation note: ${relative}`);
  }
  const traceDoc = docs['docs/trace2-language-coverage.md'];
  if (typeof traceDoc === 'string' && facts.traceReadyCount === 0) {
    if (/picker/i.test(traceDoc) && !/stays? closed|closed|not ready|no language/i.test(traceDoc)) {
      errors.push('docs/trace2-language-coverage.md must say the Trace picker stays closed while U02 has no ready Trace language.');
    }
  }
  const parityDoc = docs['docs/language-parity.md'];
  if (typeof parityDoc === 'string') {
    if (!/does not prove/i.test(parityDoc)) errors.push('docs/language-parity.md must state what the check does not prove.');
    if (!/generated/i.test(parityDoc)) errors.push('docs/language-parity.md must include its generated coverage table.');
  }
  return errors;
}

/** Compare the status cell for each card in the tasklist and acceptance matrix. */
export function checkStatusTables(tasklistText, matrixText) {
  const errors = [];
  const readRows = (text, statusIndex) => {
    const rows = new Map();
    for (const line of String(text ?? '').split(/\r?\n/)) {
      if (!line.trim().startsWith('|')) continue;
      const cells = line.split('|').slice(1, -1).map(cell => cell.trim());
      if (!REQUIRED_CARDS.includes(cells[0]) || cells.length <= statusIndex) continue;
      rows.set(cells[0], cells[statusIndex]);
    }
    return rows;
  };
  const tasklist = readRows(tasklistText, 4);
  const matrix = readRows(matrixText, 1);
  for (const card of REQUIRED_CARDS) {
    const taskStatus = tasklist.get(card);
    const matrixStatus = matrix.get(card);
    if (!taskStatus) errors.push(`Tasklist is missing a status row for ${card}.`);
    if (!matrixStatus) errors.push(`Acceptance matrix is missing a status row for ${card}.`);
    if (taskStatus && matrixStatus && taskStatus !== matrixStatus) {
      errors.push(`Card ${card} status differs: tasklist "${taskStatus}" vs acceptance matrix "${matrixStatus}".`);
    }
  }
  return errors;
}

/** Verify the acceptance matrix covers every card and honest result categories. */
export function checkAcceptanceMatrix(text) {
  const errors = [];
  const source = String(text ?? '');
  for (const card of REQUIRED_CARDS) {
    if (!new RegExp('\\b' + card + '\\b').test(source)) errors.push(`Acceptance matrix is missing card ${card}.`);
  }
  for (const heading of ['## Tested', '## Failed', '## Not tested', '## Claims']) {
    if (!source.includes(heading)) errors.push(`Acceptance matrix is missing section: ${heading}`);
  }
  if (!/browser[^\n]*(?:not run|not tested|not-tested)|not run[^\n]*browser/i.test(source)) {
    errors.push('Acceptance matrix must record that the built-app browser gate was not run.');
  }
  return errors;
}

async function readDocs(root = ROOT) {
  const docs = {};
  for (const relative of [...REQUIRED_DOCS, 'docs/acceptance-matrix.md']) {
    try {
      docs[relative] = await readFile(resolve(root, relative), 'utf8');
    } catch {
      docs[relative] = null;
    }
  }
  return docs;
}

export async function run({root = ROOT, write = true} = {}) {
  const facts = capabilityFacts();
  const errors = [];
  const readme = await readFile(resolve(root, 'README.md'), 'utf8');
  const docs = await readDocs(root);
  const tasklist = await readFile(resolve(root, 'docs/unified-app-tasklist.md'), 'utf8').catch(() => '');

  errors.push(...checkReadmeClaims(readme, facts));
  errors.push(...checkDocDisclosures(docs, facts));
  errors.push(...checkAcceptanceMatrix(docs['docs/acceptance-matrix.md'] || ''));
  errors.push(...checkStatusTables(tasklist, docs['docs/acceptance-matrix.md'] || ''));
  for (const [id, feature] of Object.entries(facts.features)) {
    if (feature.missing.length) errors.push(`U02 feature ${id} is missing cells for ${feature.missing.join(', ')}.`);
    if (!feature.works.length) errors.push(`U02 feature ${id} has no working language; docs must not claim it.`);
  }

  const report = {
    checkedAt: new Date().toISOString(),
    status: errors.length ? 'failed' : 'passed',
    browserTested: false,
    facts,
    readmeClaimLines: {
      practiceCount: facts.practiceCount,
      traceReadyCount: facts.traceReadyCount,
      note: 'README practice claim must match U02 and name Elixir export-only.'
    },
    docsChecked: [...REQUIRED_DOCS, 'docs/acceptance-matrix.md'],
    errors
  };
  if (write) {
    await mkdir(resolve(root, dirname(OUT)), {recursive: true});
    await writeFile(resolve(root, OUT), JSON.stringify(report, null, 2) + '\n');
  }
  return report;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const report = await run();
  console.log(`Claims check: ${report.status} | docs ${report.docsChecked.length} | U02 practice ${report.facts.practiceCount}/${report.facts.totalLanguages} | trace ready ${report.facts.traceReadyCount}`);
  for (const error of report.errors) console.error('ERROR ' + error);
  if (report.errors.length) process.exitCode = 1;
}
