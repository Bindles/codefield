// DOC01 — method coverage inventory.
//
// Reads every per-language method source, then reports what each runtime has
// and what it cannot answer yet: exact duplicate signatures, rows with only a
// name, rows with a source URL or source label, and rows with a language
// version. The tool never edits a catalogue.
//
// Sources are not all the same shape:
//   - seven static `{Type: [name]}` catalogues;
//   - Ruby's official documentation JSON (994 entries with signatures and a
//     prose source label, no URL);
//   - Go, C and Elixir operation tables returned by their pure functions.
//
// Usage:
//   node tools/method-inventory.mjs            print the report
//   node tools/method-inventory.mjs --write    regenerate the doc and JSON
//   node tools/method-inventory.mjs --check    fail when the doc is stale

import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {jsMethods} from '../app/js-methods.js';
import {pythonMethods} from '../app/python-methods.js';
import {rustMethods} from '../app/rust-methods.js';
import {csharpMethods} from '../app/csharp-methods.js';
import {javaMethods} from '../app/java-methods.js';
import {crystalMethods} from '../app/crystal-methods.js';
import {cppMethods} from '../app/cpp-methods.js';
import {goOperations} from '../app/go-explorer.js';
import {cOperations} from '../app/c-operations.js';
import {elixirOperations} from '../app/elixir-operations.js';
import {RUNTIMES} from '../app/runtime-registry.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DOC = path.join(ROOT, 'docs/method-inventory.md');

const versionFields = ['since', 'version', 'languageVersion'];

function text(value) {
  return typeof value === 'string' && value.trim() ? value.trim() : '';
}

function httpUrl(value) {
  const copy = text(value);
  return /^https?:\/\//.test(copy) ? copy : '';
}

function hasVersion(item) {
  return Boolean(item && typeof item === 'object' && versionFields.some(field => text(String(item[field] ?? ''))));
}

function hasSignature(item) {
  if (!item || typeof item !== 'object') return false;
  if (text(item.signature)) return true;
  if (Array.isArray(item.params) || text(item.params)) return true;
  return Boolean(text(item.returns));
}

function makeRow({type, name, signature, fullSignature, sourceUrl = '', sourceLabel = '', version = false}) {
  return {
    type,
    name,
    signature,
    sourceUrl: httpUrl(sourceUrl),
    sourceLabel: text(sourceLabel),
    version: Boolean(version),
    fullSignature: Boolean(fullSignature)
  };
}

// A dedicated source for every runtime in the picker. A missing entry is made
// visible in the report rather than silently skipped.
export const SOURCES = Object.freeze({
  ruby: {kind: 'ruby-docs', file: 'app/ruby-official-docs.json'},
  python: {kind: 'list', file: 'app/python-methods.js', tables: [pythonMethods]},
  javascript: {kind: 'list', file: 'app/js-methods.js', tables: [jsMethods]},
  rust: {kind: 'list', file: 'app/rust-methods.js', tables: [rustMethods]},
  c: {kind: 'operations', file: 'app/c-operations.js', types: ['String', 'Array', 'char', 'bool', 'int', 'double'], operation: cOperations},
  cpp: {kind: 'list', file: 'app/cpp-methods.js', tables: [cppMethods]},
  go: {kind: 'operations', file: 'app/go-explorer.js', types: ['string', '[]byte', '[]string', '[]int', '[]float64', 'int', 'uint', 'float64', 'map[string]int'], operation: goOperations},
  csharp: {kind: 'list', file: 'app/csharp-methods.js', tables: [csharpMethods]},
  java: {kind: 'list', file: 'app/java-methods.js', tables: [javaMethods]},
  crystal: {kind: 'list', file: 'app/crystal-methods.js', tables: [crystalMethods]},
  elixir: {kind: 'operations', file: 'app/elixir-operations.js', types: ['String', 'List', 'Range', 'Map', 'MapSet', 'Integer', 'Float', 'Boolean', 'Tuple'], operation: elixirOperations}
});

// Normalise one or more `{Type: [name | {name, ...}]}` tables into flat rows.
export function rowsFrom(tables) {
  const rows = [];
  for (const table of tables) {
    for (const [type, methods] of Object.entries(table || {})) {
      if (!Array.isArray(methods)) continue;
      for (const item of methods) {
        const name = typeof item === 'string' ? item : text(item?.name);
        if (!name) continue;
        rows.push(makeRow({
          type,
          name,
          signature: `${type}.${name}`,
          fullSignature: hasSignature(item),
          sourceUrl: item && typeof item === 'object' ? item.url || item.sourceUrl || item.docs || '' : '',
          sourceLabel: item && typeof item === 'object' ? item.source || '' : '',
          version: hasVersion(item)
        }));
      }
    }
  }
  return rows;
}

export function rubyRows(raw) {
  const data = typeof raw === 'string' ? JSON.parse(raw) : raw;
  return Object.entries(data || {}).map(([key, item]) => {
    const type = key.split(/[#.]/)[0] || 'Ruby';
    const name = key.slice(type.length + 1) || key;
    return makeRow({
      type,
      name,
      signature: key,
      fullSignature: hasSignature(item),
      sourceUrl: item?.url || item?.sourceUrl || '',
      sourceLabel: item?.source || '',
      version: hasVersion(item)
    });
  });
}

export function operationRows(operation, types, receiver = 'value') {
  const rows = [];
  const seen = new Set();
  for (const type of types) {
    for (const item of operation(type, receiver) || []) {
      const name = text(item.label);
      if (!name) continue;
      const signature = `${type}.${name}`;
      if (seen.has(signature)) continue;
      seen.add(signature);
      rows.push(makeRow({
        type,
        name,
        signature,
        fullSignature: true,
        sourceUrl: item.url,
        sourceLabel: item.source,
        version: hasVersion(item)
      }));
    }
  }
  return rows;
}

function rowsFor(id, source) {
  if (source.kind === 'ruby-docs') {
    return rubyRows(fs.readFileSync(path.join(ROOT, source.file), 'utf8'));
  }
  if (source.kind === 'operations') return operationRows(source.operation, source.types);
  return rowsFrom(source.tables);
}

export function duplicateSignatures(rows) {
  const seen = new Map();
  for (const row of rows) seen.set(row.signature, (seen.get(row.signature) || 0) + 1);
  return [...seen]
    .filter(([, count]) => count > 1)
    .map(([signature, count]) => ({signature, count}))
    .sort((a, b) => a.signature.localeCompare(b.signature));
}

export function summaryFor(rows) {
  const types = new Set(rows.map(row => row.type));
  const names = new Map();
  for (const row of rows) names.set(row.name, (names.get(row.name) || 0) + 1);
  return {
    types: types.size,
    rows: rows.length,
    signed: rows.filter(row => row.fullSignature).length,
    nameOnly: rows.filter(row => !row.fullSignature).length,
    sourceUrls: rows.filter(row => row.sourceUrl).length,
    sourceLabels: rows.filter(row => row.sourceLabel && !row.sourceUrl).length,
    versions: rows.filter(row => row.version).length,
    duplicates: duplicateSignatures(rows),
    sharedNames: [...names.values()].filter(count => count > 1).length,
    missingSignatures: rows.filter(row => !row.fullSignature).map(row => row.signature).sort((a, b) => a.localeCompare(b))
  };
}

export function inventory() {
  const runtimes = RUNTIMES.map(runtime => {
    const source = SOURCES[runtime.id];
    if (!source) {
      return {
        id: runtime.id,
        label: runtime.label,
        missing: true,
        file: '',
        types: 0,
        rows: 0,
        signed: 0,
        nameOnly: 0,
        sourceUrls: 0,
        sourceLabels: 0,
        versions: 0,
        duplicates: [],
        sharedNames: 0,
        missingSignatures: []
      };
    }
    const rows = rowsFor(runtime.id, source);
    return {id: runtime.id, label: runtime.label, missing: false, file: source.file, ...summaryFor(rows)};
  });

  const present = runtimes.filter(runtime => !runtime.missing);
  const total = key => present.reduce((sum, runtime) => sum + runtime[key], 0);
  return {
    runtimes,
    totals: {
      runtimes: runtimes.length,
      sources: present.length,
      missingSources: runtimes.length - present.length,
      rows: total('rows'),
      signed: total('signed'),
      nameOnly: total('nameOnly'),
      sourceUrls: total('sourceUrls'),
      sourceLabels: total('sourceLabels'),
      versions: total('versions'),
      duplicates: present.reduce((sum, runtime) => sum + runtime.duplicates.length, 0)
    }
  };
}

function list(values) {
  if (!values.length) return 'none';
  if (values.length === 1) return values[0];
  return `${values.slice(0, -1).join(', ')} and ${values.at(-1)}`;
}

export function renderMarkdown(report) {
  const missing = report.runtimes.filter(runtime => runtime.missing).map(runtime => runtime.label);
  const found = report.runtimes.filter(runtime => !runtime.missing);
  const duplicates = found.flatMap(runtime => runtime.duplicates.map(row => ({runtime: runtime.label, ...row})));
  const absent = found.filter(runtime => runtime.missingSignatures.length);
  const lines = [];

  lines.push('# Method inventory (DOC01)');
  lines.push('');
  lines.push('Every column below comes from a method source in `app/`. The tool reads');
  lines.push('the sources; it does not edit them. Regenerate this page with:');
  lines.push('');
  lines.push('```bash');
  lines.push('node tools/method-inventory.mjs --write');
  lines.push('```');
  lines.push('');
  lines.push('A **signature** is a call contract. The seven static catalogues list names');
  lines.push('only, so their rows are name-only; the Ruby documentation JSON and the Go,');
  lines.push('C and Elixir operation tables carry a signature. A **source URL** is an');
  lines.push('`http(s)` link stored on the row. A **version** is the language version');
  lines.push('where the method first became correct.');
  lines.push('');
  lines.push('## Coverage per runtime');
  lines.push('');
  lines.push('| Runtime | Source | Rows | Signed | Missing signature | Source URL | Source label | Version | Exact duplicates |');
  lines.push('| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |');
  for (const runtime of report.runtimes) {
    if (runtime.missing) {
      lines.push(`| ${runtime.label} | — | 0 | 0 | 0 | 0 | 0 | 0 | — |`);
      continue;
    }
    lines.push(`| ${runtime.label} | \`${runtime.file}\` | ${runtime.rows} | ${runtime.signed} | ${runtime.nameOnly} | ${runtime.sourceUrls} | ${runtime.sourceLabels} | ${runtime.versions} | ${runtime.duplicates.length} |`);
  }
  lines.push(`| **Total** | ${report.totals.sources} sources | **${report.totals.rows}** | **${report.totals.signed}** | **${report.totals.nameOnly}** | **${report.totals.sourceUrls}** | **${report.totals.sourceLabels}** | **${report.totals.versions}** | **${report.totals.duplicates}** |`);
  lines.push('');
  lines.push('## Findings');
  lines.push('');
  if (missing.length) {
    lines.push(`- ${missing.length} of ${report.totals.runtimes} runtimes have no method source: ${list(missing)}.`);
  } else {
    lines.push(`- All ${report.totals.runtimes} runtimes have a method source. The sources are seven static catalogues, Ruby's official documentation JSON, and the Go, C and Elixir operation tables.`);
  }
  lines.push(`- ${report.totals.signed} of ${report.totals.rows} rows carry a signature. ${report.totals.nameOnly} rows have no signature; the full list is below.`);
  lines.push(`- ${report.totals.sourceUrls} rows carry a source URL. ${report.totals.sourceLabels} Ruby rows carry a prose source label instead: \`Ruby 4.0 official documentation\`.`);
  lines.push(`- ${report.totals.versions} of ${report.totals.rows} rows name a language version.`);
  lines.push(`- ${report.totals.duplicates} exact duplicate signatures exist across the sources.`);
  lines.push('');
  lines.push('### Exact duplicates');
  lines.push('');
  if (duplicates.length) {
    lines.push('| Runtime | Signature | Copies |');
    lines.push('| --- | --- | ---: |');
    for (const row of duplicates) lines.push(`| ${row.runtime} | \`${row.signature}\` | ${row.count} |`);
  } else {
    lines.push('None. No source lists the same signature twice.');
  }
  lines.push('');
  const shared = found.filter(runtime => runtime.sharedNames).map(runtime => `${runtime.label} (${runtime.sharedNames})`);
  lines.push('Shared names across different types are not duplicates: `String.len` and `Vec.len` are two different signatures.');
  lines.push('');
  lines.push(shared.length ? `Runtimes with shared names: ${list(shared)}.` : 'No runtime shares a method name across types.');
  lines.push('');
  lines.push('## Missing signatures');
  lines.push('');
  lines.push('These rows have a name but no call contract. DOC02 cannot describe them');
  lines.push('until each gets a receiver, arguments, a return value, mutation and errors.');
  lines.push('');
  if (!absent.length) {
    lines.push('None.');
  } else {
    for (const runtime of absent) {
      lines.push(`**${runtime.label} (${runtime.missingSignatures.length}):** ${runtime.missingSignatures.map(signature => `\`${signature}\``).join(', ')}`);
      lines.push('');
    }
  }
  lines.push('## What DOC02 needs');
  lines.push('');
  lines.push('The shared record must add six things to each row: receiver type, arguments,');
  lines.push('return value, mutation and errors, one runnable example, and provenance');
  lines.push('(source URL, language version, checked date). DOC01 shows the size of the');
  lines.push('gap and names every row that still needs a contract.');
  lines.push('');
  lines.push('C# properties are stored in a separate table and are not counted here.');
  lines.push('Java array `length` is a field, not a method, but the current catalogue lists');
  lines.push('it with the methods.');
  lines.push('');
  return lines.join('\n');
}

function main() {
  const report = inventory();
  const markdown = renderMarkdown(report);
  if (process.argv.includes('--write')) {
    fs.writeFileSync(DOC, markdown);
    fs.mkdirSync(path.join(ROOT, '.cache/qa'), {recursive: true});
    fs.writeFileSync(path.join(ROOT, '.cache/qa/method-inventory.json'), JSON.stringify(report, null, 2) + '\n');
    console.log('Wrote docs/method-inventory.md and .cache/qa/method-inventory.json');
    console.log(`${report.totals.sources}/${report.totals.runtimes} runtimes, ${report.totals.rows} rows, ${report.totals.signed} signed, ${report.totals.nameOnly} without a signature, ${report.totals.sourceUrls} with a source URL, ${report.totals.versions} with a version.`);
    return;
  }
  if (process.argv.includes('--check')) {
    const current = fs.existsSync(DOC) ? fs.readFileSync(DOC, 'utf8') : '';
    if (current !== markdown) {
      console.error('docs/method-inventory.md is stale. Run: node tools/method-inventory.mjs --write');
      process.exitCode = 1;
      return;
    }
    console.log(`Method inventory is current: ${report.totals.runtimes} runtimes, ${report.totals.rows} rows, ${report.totals.signed} signed.`);
    return;
  }
  process.stdout.write(markdown);
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) main();
