import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {rowsFrom, duplicateSignatures, summaryFor, inventory, renderMarkdown, SOURCES} from '../tools/method-inventory.mjs';
import {RUNTIMES} from '../app/runtime-registry.js';

test('rows accept plain names and records with a name', () => {
  const rows = rowsFrom([{String: ['upper', {name: 'lower'}], List: []}]);
  assert.deepEqual(rows.map(row => row.signature), ['String.upper', 'String.lower']);
  assert.equal(rows[0].sourceUrl, '');
  assert.equal(rows[0].version, false);
  assert.equal(rows[0].fullSignature, false);
});

test('duplicate signatures count every extra copy', () => {
  const rows = rowsFrom([{String: ['trim', 'trim', 'strip'], List: ['trim']}]);
  assert.deepEqual(duplicateSignatures(rows), [{signature: 'String.trim', count: 2}]);
  const summary = summaryFor(rows);
  assert.equal(summary.rows, 4);
  assert.equal(summary.duplicates.length, 1);
  assert.equal(summary.sharedNames, 1, 'List.trim and String.trim share a name but not a signature');
});

test('a source is a URL, not any prose label', () => {
  const rows = rowsFrom([{
    String: [
      {name: 'upper', signature: 'String.upper() -> String', url: 'https://example.test/upper', since: '1.0'},
      {name: 'lower', source: 'Ruby 4.0 official documentation'}
    ]
  }]);
  const summary = summaryFor(rows);
  assert.equal(summary.nameOnly, 1, 'lower has a prose label but no signature');
  assert.equal(summary.sourceUrls, 1, 'only the https row is a URL');
  assert.equal(summary.sourceLabels, 1, 'the prose row keeps a label but no URL');
  assert.equal(rows[1].sourceUrl, '', 'a prose source is not copied into the URL column');
  assert.equal(summary.versions, 1);
});

test('every runtime in the picker has exactly one method source', () => {
  assert.deepEqual(Object.keys(SOURCES).sort(), RUNTIMES.map(runtime => runtime.id).sort());
});

test('the real inventory covers all 11 runtimes with data', () => {
  const report = inventory();
  assert.equal(report.totals.runtimes, 11);
  assert.equal(report.totals.sources, 11);
  assert.equal(report.runtimes.filter(runtime => runtime.missing).length, 0);
  assert.equal(report.totals.rows, 2460);
  assert.equal(report.totals.signed, 1464);
  assert.equal(report.totals.sourceUrls, 418);
  assert.equal(report.totals.versions, 0);
  assert.equal(report.totals.duplicates, 0);

  const ruby = report.runtimes.find(runtime => runtime.id === 'ruby');
  assert.equal(ruby.rows, 994);
  assert.equal(ruby.signed, 968);
  assert.equal(ruby.sourceUrls, 0);
  assert.equal(ruby.sourceLabels, 994);

  for (const id of ['c', 'go', 'elixir']) {
    const runtime = report.runtimes.find(item => item.id === id);
    assert.ok(runtime.rows > 0, `${id} has no operation rows`);
    assert.equal(runtime.sourceUrls, runtime.rows, `${id} rows must all carry a source URL`);
  }
});

test('the report states the gaps and lists every missing signature', () => {
  const report = inventory();
  const markdown = renderMarkdown(report);
  assert.match(markdown, /All 11 runtimes have a method source/);
  assert.match(markdown, /1464 of 2460 rows carry a signature/);
  assert.match(markdown, /418 rows carry a source URL/);
  assert.match(markdown, /0 of 2460 rows name a language version/);
  assert.match(markdown, /\*\*Ruby \(26\):\*\*/);
  assert.doesNotMatch(markdown, /have no method source: Ruby/);
});

test('the committed report matches a fresh render', () => {
  const committed = fs.readFileSync('docs/method-inventory.md', 'utf8');
  assert.equal(committed, renderMarkdown(inventory()), 'run node tools/method-inventory.mjs --write');
});
