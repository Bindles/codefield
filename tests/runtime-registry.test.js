import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {CODE_LANGUAGES} from '../app/code-languages.js';
import {
  AVAILABILITY,
  LEAVES_MACHINE,
  PROVIDERS,
  RUNTIMES
} from '../app/runtime-registry.js';
import {
  checkRoutes,
  checkSources,
  compareLists,
  parseOffered,
  validateRecords
} from '../tools/runtime-registry-check.mjs';

test('the real editor offers the 11 registry languages in order', async () => {
  const [html, deferred] = await Promise.all([
    readFile('app/index.html', 'utf8'),
    readFile('app/index-deferred.tpl', 'utf8')
  ]);
  const offered = parseOffered(html + deferred);
  assert.equal(offered.length, 11);
  assert.deepEqual(offered.map(item => item.id), [
    'ruby', 'javascript', 'rust', 'c', 'cpp', 'python',
    'csharp', 'java', 'crystal', 'go', 'elixir'
  ]);
  assert.deepEqual(compareLists(offered, RUNTIMES), {missing: [], extra: []});
});

test('the parser ignores option lists that are not the language picker', () => {
  const html = [
    '<select id="problem-language"><option value="ruby">Ruby</option></select>',
    '<select id="language"><option value="go">Go</option><option value="rust">Rust</option></select>'
  ].join('');
  assert.deepEqual(parseOffered(html).map(item => item.id), ['go', 'rust']);
});

test('the registry is complete and matches the shared language names', () => {
  assert.equal(RUNTIMES.length, 11);
  assert.deepEqual(validateRecords(RUNTIMES), []);
  for (const record of RUNTIMES) {
    assert.equal(record.label, CODE_LANGUAGES[record.id]);
    assert.ok(PROVIDERS.includes(record.provider));
    assert.ok(AVAILABILITY.includes(record.availability));
    assert.ok(LEAVES_MACHINE.includes(record.leavesMachine));
    assert.match(record.docsUrl, /^https:\/\/.+\..+\/.+/);
  }
});

test('Elixir is export only and never leaves the machine', () => {
  const elixir = RUNTIMES.find(record => record.id === 'elixir');
  assert.equal(elixir.provider, 'export-only');
  assert.equal(elixir.availability, 'export-only');
  assert.equal(elixir.leavesMachine, 'never');
  assert.equal(elixir.timeoutMs, 0);
});

test('browser and local languages keep the source on this machine', () => {
  for (const record of RUNTIMES) {
    if (['browser-worker', 'browser-wasm', 'export-only'].includes(record.provider)) {
      assert.equal(record.leavesMachine, 'never', record.id);
    }
    if (record.provider === 'hosted') assert.equal(record.leavesMachine, 'always', record.id);
    if (record.provider === 'local-then-hosted') assert.equal(record.leavesMachine, 'on-fallback', record.id);
  }
});

test('validation rejects a missing field, a bad provider and a bare docs link', () => {
  const broken = [
    {...RUNTIMES[0], providerDetail: ''},
    {...RUNTIMES[1], provider: 'magic'},
    {...RUNTIMES[2], docsUrl: 'https://example.com/'},
    {...RUNTIMES[3], source: []},
    {...RUNTIMES[4], docsUrl: 'http://example.com/docs'}
  ];
  const errors = validateRecords(broken);
  assert.ok(errors.some(error => error.includes('missing providerDetail')));
  assert.ok(errors.some(error => error.includes('unknown provider magic')));
  assert.ok(errors.some(error => error.includes('docsUrl is not a real https page')));
  assert.ok(errors.some(error => error.includes('missing source')));
});

test('validation rejects a duplicate id and a bad timeout', () => {
  const errors = validateRecords([
    RUNTIMES[0],
    {...RUNTIMES[0]},
    {...RUNTIMES[1], timeoutMs: -1, executionTimeoutMs: 'soon'}
  ]);
  assert.ok(errors.some(error => error.includes('duplicate id')));
  assert.ok(errors.some(error => error.includes('bad timeoutMs')));
  assert.ok(errors.some(error => error.includes('bad executionTimeoutMs')));
});

test('comparison reports a missing and an extra language', () => {
  const offered = [{id: 'ruby'}, {id: 'rust'}, {id: 'go'}];
  const records = RUNTIMES.filter(record => ['ruby', 'rust', 'python'].includes(record.id));
  assert.deepEqual(compareLists(offered, records), {
    missing: ['go'],
    extra: ['python']
  });
});

test('the real routes support every registry record', async () => {
  const [languagesSource, executionSource] = await Promise.all([
    readFile('app/languages.js', 'utf8'),
    readFile('server/execution.js', 'utf8')
  ]);
  assert.deepEqual(checkRoutes(RUNTIMES, {languagesSource, executionSource}), []);
});

test('a browser language missing from the worker list is reported', () => {
  const errors = checkRoutes(RUNTIMES.map(record =>
    record.id === 'python' ? {...record, provider: 'hosted'} : record
  ), {
    languagesSource: "if (['ruby','javascript'].includes(language)) {}",
    executionSource: "const LOCAL_LANGUAGES = Object.freeze(['rust','c','cpp','go']);"
  });
  assert.ok(errors.some(error => error.includes('python: hosted host is not in app/languages.js')));
});

test('every source reference points at a real line range', async () => {
  assert.deepEqual(await checkSources(RUNTIMES), []);
});
