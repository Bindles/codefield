import test from 'node:test';
import assert from 'node:assert/strict';
import {RUNTIMES} from '../app/runtime-registry.js';
import {
  METHOD_VALIDATION_CHECKED_AT,
  REFERENCE_VERSIONS,
  TOP_OPERATION_COUNT,
  TOP_OPERATIONS,
  validateTopOperations,
  validationFor
} from '../app/method-validation.js';
import {methodInfo} from '../app/method-info.js';
import {renderMethodRecord} from '../app/method-dock.js';

test('every runtime has 25 unique high-use operations with versioned primary references', () => {
  const report = validateTopOperations();
  assert.equal(report.ok, true, report.problems.join('\n'));
  assert.equal(report.problems.length, 0);
  assert.equal(RUNTIMES.length, 11);
  assert.equal(report.totals.languages, RUNTIMES.length);
  assert.equal(report.totals.operations, RUNTIMES.length * TOP_OPERATION_COUNT);
  assert.equal(report.totals.unique, TOP_OPERATIONS.length);
  assert.equal(report.totals.withPrimaryUrl, TOP_OPERATIONS.length);
  assert.equal(report.totals.withVersion, TOP_OPERATIONS.length);
  assert.equal(report.totals.withExample, TOP_OPERATIONS.length);

  for (const runtime of RUNTIMES) {
    const entries = TOP_OPERATIONS.filter(entry => entry.language === runtime.id);
    assert.equal(entries.length, 25, `${runtime.id} must have 25 operations`);
    assert.equal(new Set(entries.map(entry => `${entry.type}.${entry.name}`)).size, 25);
    for (const entry of entries) {
      assert.equal(entry.checkedAt, METHOD_VALIDATION_CHECKED_AT);
      assert.equal(entry.referenceVersion, REFERENCE_VERSIONS[runtime.id]);
      assert.match(entry.primaryUrl, /^https:\/\//);
      assert.ok(entry.example.trim().length > 0);
    }
  }
});

test('validationFor resolves exact types and rejects unknown operations', () => {
  assert.equal(validationFor('javascript', 'Array', 'map')?.primaryUrl, 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/map');
  assert.equal(validationFor('python', 'str', 'split')?.type, 'String');
  assert.equal(validationFor('go', 'string', 'Contains')?.type, 'string');
  assert.equal(validationFor('go', '[]string', 'Contains')?.type, '[]string');
  assert.notEqual(validationFor('go', 'string', 'Contains'), validationFor('go', '[]string', 'Contains'));
  assert.equal(validationFor('ruby', 'String', 'not_a_method'), null);
  assert.equal(validationFor('unknown', 'String', 'trim'), null);
});

test('methodInfo attaches validation metadata and a primary URL to top operations', () => {
  const samples = [
    ['javascript', 'Array', 'map', 'ECMAScript 2025'],
    ['python', 'String', 'split', 'Python 3.14'],
    ['ruby', 'String', 'upcase', 'Ruby 4.0'],
    ['rust', 'Vec', 'push', 'Rust 1.100'],
    ['c', 'String', 'strlen', 'C17'],
    ['cpp', 'CppVector', 'push_back', 'C++20'],
    ['go', 'string', 'Split', 'Go 1.27'],
    ['csharp', 'String', 'Substring', 'C# 14 / .NET 10'],
    ['java', 'String', 'substring', 'Java 21 LTS'],
    ['crystal', 'String', 'upcase', 'Crystal 1.19'],
    ['elixir', 'String', 'upcase', 'Elixir 1.19']
  ];
  for (const [language, type, name, version] of samples) {
    const info = methodInfo(language, type, name, null);
    assert.ok(info.validation?.validated, `${language} ${type}.${name} has no validation`);
    assert.equal(info.validation.referenceVersion, version);
    assert.equal(info.validation.checkedAt, METHOD_VALIDATION_CHECKED_AT);
    assert.match(info.url, /^https:\/\//);
    assert.ok(info.example);
  }
  const missing = methodInfo('javascript', 'String', 'notARealMethod', null);
  assert.equal(missing.validation, null);
});

test('renderMethodRecord shows the validation line without moving the record list', () => {
  const make = tag => ({
    tagName: tag.toUpperCase(),
    children: [],
    dataset: {},
    attributes: {},
    className: '',
    textContent: '',
    setAttribute(name, value) { this.attributes[name] = value; },
    append(...nodes) { this.children.push(...nodes); },
    remove() {}
  });
  const doc = {createElement: make};
  const section = renderMethodRecord({
    receiver: 'Array',
    arguments: ['callback'],
    returns: 'Array',
    mutation: 'none',
    errors: [],
    example: '[1, 2].map(x => x * 2)',
    related: [],
    provenance: {source: 'JavaScript guide', url: 'https://developer.mozilla.org/', owner: ''},
    checkedAt: '2026-12-17',
    validation: {
      validated: true,
      primaryUrl: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/map',
      referenceVersion: 'ECMAScript 2025',
      checkedAt: '2026-12-17',
      exampleRuntime: 'node-vm'
    }
  }, doc);
  assert.equal(section.children[1].className, 'method-record-fields');
  const validation = section.children[2];
  assert.equal(validation.className, 'method-record-validation');
  assert.equal(validation.dataset.referenceVersion, 'ECMAScript 2025');
  assert.match(validation.textContent, /Primary reference · ECMAScript 2025 · checked 2026-12-17 · example node-vm/);
});

test('subset validation reports an unknown runtime and keeps counts consistent', () => {
  const single = validateTopOperations({languages: ['javascript']});
  assert.equal(single.ok, true);
  assert.equal(single.totals.languages, 1);
  assert.equal(single.totals.operations, 25);
  const bad = validateTopOperations({languages: ['javascript', 'cobol']});
  assert.equal(bad.ok, false);
  assert.ok(bad.problems.some(problem => problem.includes('Unknown runtime language: cobol')));
});
