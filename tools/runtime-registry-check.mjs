// Check the runtime registry against the app.
//
// The registry is only useful if it matches the languages the editor offers and
// the routes the code can actually take. This check reads app/index.html and
// app/index-deferred.tpl, app/languages.js and server/execution.js, then reports a missing language, an
// extra record, a missing field, a bad docs link or a route that the source does
// not support. It makes no network calls.
//
// Run: node tools/runtime-registry-check.mjs
// Evidence: .cache/qa/runtime-registry.json

import {readFile, writeFile, mkdir} from 'node:fs/promises';
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {
  AVAILABILITY,
  LEAVES_MACHINE,
  PROVIDERS,
  RUNTIMES
} from '../app/runtime-registry.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = '.cache/qa/runtime-registry.json';

const TEXT_FIELDS = [
  'id', 'label', 'provider', 'providerDetail', 'availability',
  'availabilityReason', 'docsUrl', 'recovery'
];

export function parseOffered(html) {
  const block = String(html).match(/<select id="language"[\s\S]*?<\/select>/)?.[0] || '';
  return [...block.matchAll(/<option value="([a-z]+)"[^>]*>([^<]+)<\/option>/g)]
    .map(match => ({id: match[1], label: match[2].trim()}));
}

export function validateRecords(records) {
  const errors = [];
  const seen = new Set();
  for (const record of records) {
    const name = record?.id || '(no id)';
    for (const field of TEXT_FIELDS) {
      if (typeof record?.[field] !== 'string' || !record[field].trim()) {
        errors.push(name + ': missing ' + field);
      }
    }
    if (seen.has(record?.id)) errors.push(name + ': duplicate id');
    seen.add(record?.id);
    if (!PROVIDERS.includes(record?.provider)) errors.push(name + ': unknown provider ' + record?.provider);
    if (!AVAILABILITY.includes(record?.availability)) errors.push(name + ': unknown availability ' + record?.availability);
    if (!LEAVES_MACHINE.includes(record?.leavesMachine)) errors.push(name + ': unknown leavesMachine ' + record?.leavesMachine);
    if (!Number.isFinite(record?.timeoutMs) || record.timeoutMs < 0) errors.push(name + ': bad timeoutMs');
    if (!Number.isFinite(record?.executionTimeoutMs) || record.executionTimeoutMs < 0) errors.push(name + ': bad executionTimeoutMs');
    let url = null;
    try { url = new URL(record?.docsUrl); } catch {}
    if (!url || url.protocol !== 'https:' || !url.hostname.includes('.') || url.pathname === '/') {
      errors.push(name + ': docsUrl is not a real https page');
    }
    const sources = Array.isArray(record?.source) ? record.source : [];
    if (!sources.length) errors.push(name + ': missing source');
    for (const source of sources) {
      if (!/^[\w./-]+:\d+(?:-\d+)?$/.test(source)) errors.push(name + ': bad source ' + source);
    }
  }
  return errors;
}

export function compareLists(offered, records) {
  const expected = new Set(offered.map(item => item.id));
  const actual = new Set(records.map(item => item.id));
  return {
    missing: [...expected].filter(id => !actual.has(id)),
    extra: [...actual].filter(id => !expected.has(id))
  };
}

function browserLanguages(source) {
  const array = source.match(/\[('(?:[a-z]+)'(?:,\s*'(?:[a-z]+)')*)\]\.includes\(language\)/)?.[1] || '';
  return [...array.matchAll(/'([a-z]+)'/g)].map(match => match[1]);
}

function localLanguages(source) {
  const array = source.match(/LOCAL_LANGUAGES\s*=\s*Object\.freeze\(\[([^\]]*)\]\)/)?.[1] || '';
  return [...array.matchAll(/'([a-z]+)'/g)].map(match => match[1]);
}

export function checkRoutes(records, {languagesSource = '', executionSource = ''} = {}) {
  const errors = [];
  const browser = new Set(browserLanguages(languagesSource));
  const local = new Set(localLanguages(executionSource));
  const hosts = new Set([...languagesSource.matchAll(/https:\/\/([a-z0-9.-]+)/g)].map(match => match[1]));

  for (const record of records) {
    if (record.provider === 'browser-worker' || record.provider === 'browser-wasm') {
      if (!browser.has(record.id)) errors.push(record.id + ': not in the browser worker list');
    }
    if (record.provider === 'local-then-hosted') {
      if (!local.has(record.id)) errors.push(record.id + ': not in LOCAL_LANGUAGES');
      if (![...hosts].some(host => record.providerDetail.includes(host))) {
        errors.push(record.id + ': hosted fallback host is not in app/languages.js');
      }
    }
    if (record.provider === 'hosted') {
      if (![...hosts].some(host => record.providerDetail.includes(host))) {
        errors.push(record.id + ': hosted host is not in app/languages.js');
      }
    }
    if (record.provider === 'export-only') {
      if (!languagesSource.includes("language === '" + record.id + "'")) {
        errors.push(record.id + ': no export-only branch in app/languages.js');
      }
    }
  }
  for (const id of local) {
    if (!records.some(record => record.id === id && record.provider === 'local-then-hosted')) {
      errors.push(id + ': server offers local execution but the registry does not classify it');
    }
  }
  return errors;
}

export async function checkSources(records, root = ROOT) {
  const errors = [];
  const lineCounts = new Map();
  for (const record of records) {
    for (const source of record.source || []) {
      const [file, range] = source.split(':');
      const [start, end = start] = range.split('-').map(Number);
      if (!lineCounts.has(file)) {
        const text = await readFile(resolve(root, file), 'utf8').catch(() => null);
        lineCounts.set(file, text === null ? null : text.split(/\r?\n/).length);
      }
      const lines = lineCounts.get(file);
      if (lines === null) errors.push(record.id + ': source file is missing: ' + file);
      else if (end > lines) errors.push(record.id + ': source line beyond ' + file + ' (' + end + ' > ' + lines + ')');
    }
  }
  return errors;
}

export async function run() {
  const [html, deferred, languagesSource, executionSource] = await Promise.all([
    readFile(resolve(ROOT, 'app/index.html'), 'utf8'),
    readFile(resolve(ROOT, 'app/index-deferred.tpl'), 'utf8'),
    readFile(resolve(ROOT, 'app/languages.js'), 'utf8'),
    readFile(resolve(ROOT, 'server/execution.js'), 'utf8')
  ]);
  const offered = parseOffered(html + deferred);
  const errors = [
    ...validateRecords(RUNTIMES),
    ...Object.entries(compareLists(offered, RUNTIMES))
      .flatMap(([kind, ids]) => ids.map(id => kind + ': ' + id)),
    ...checkRoutes(RUNTIMES, {languagesSource, executionSource}),
    ...await checkSources(RUNTIMES)
  ];

  console.log('Language            Provider            Availability              Leaves      Timeout');
  for (const record of RUNTIMES) {
    console.log(
      record.label.padEnd(19),
      record.provider.padEnd(19),
      record.availability.padEnd(25),
      record.leavesMachine.padEnd(11),
      record.timeoutMs ? (record.timeoutMs / 1000) + ' s' : '-'
    );
  }
  console.log('\nOffered: ' + offered.length + ' | Registry: ' + RUNTIMES.length + ' | Errors: ' + errors.length);
  for (const error of errors) console.log('  ! ' + error);

  await mkdir(resolve(ROOT, '.cache/qa'), {recursive: true});
  await writeFile(resolve(ROOT, OUT), JSON.stringify({
    checkedAt: new Date().toISOString(),
    offered,
    registry: RUNTIMES,
    errors
  }, null, 2) + '\n');
  if (errors.length) process.exitCode = 1;
  return errors;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await run();
}
