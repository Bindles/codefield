import test from 'node:test';
import assert from 'node:assert/strict';
import {
  METHOD_RECORD_FIELDS,
  argumentsFromSignature,
  createMethodRecord,
  errorsFromDescription,
  inferMutation,
  mergeMethodRecord,
  methodRecordCompleteness,
  methodRecordSummary,
  normalizeMethodRecord
} from '../app/method-record.js';
import {methodInfo, fallbackMethodInfo} from '../app/method-info.js';
import {methodDockStatus, renderMethodRecord} from '../app/method-dock.js';

function fakeDocument() {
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
  return {createElement: make};
}

test('METHOD_RECORD_FIELDS names the complete record shape', () => {
  assert.deepEqual(METHOD_RECORD_FIELDS, [
    'receiver', 'arguments', 'returns', 'mutation', 'errors',
    'example', 'related', 'provenance', 'checkedAt'
  ]);
});

test('createMethodRecord normalizes missing, invalid and oversized input', () => {
  const empty = createMethodRecord();
  assert.deepEqual(empty, {
    receiver: '',
    arguments: [],
    returns: '',
    mutation: 'unknown',
    errors: [],
    example: '',
    related: [],
    provenance: {source: '', url: '', owner: ''},
    checkedAt: ''
  });
  assert.deepEqual(createMethodRecord(null), empty);
  assert.deepEqual(createMethodRecord('not a record'), empty);

  const record = createMethodRecord({
    receiver: '  String  ',
    arguments: [
      'value',
      {name: 'count', type: 'number', optional: true, description: 'How many.'},
      {name: 'x'.repeat(200), type: 't'.repeat(200), description: 'd'.repeat(500)},
      null,
      {name: '', type: '', description: ''}
    ],
    returns: 'r'.repeat(500),
    mutation: 'pure',
    errors: ['Throws TypeError', 'Throws TypeError', 'e'.repeat(500)],
    example: 'const x = 1;\nconsole.log(x);',
    related: ['slice', 'slice', 'padEnd'],
    provenance: {source: 'JavaScript guide', url: 'https://example.test/x', owner: 'text'},
    checkedAt: '2026-12-17'
  });
  assert.equal(record.receiver, 'String');
  assert.equal(record.arguments.length, 3);
  assert.deepEqual(record.arguments[0], {name: 'value', type: '', optional: false, description: ''});
  assert.deepEqual(record.arguments[1], {name: 'count', type: 'number', optional: true, description: 'How many.'});
  assert.ok(record.arguments[2].name.length <= 80);
  assert.ok(record.arguments[2].type.length <= 80);
  assert.ok(record.arguments[2].description.length <= 240);
  assert.ok(record.returns.length <= 240);
  assert.equal(record.mutation, 'none');
  assert.deepEqual(record.errors, ['Throws TypeError', 'e'.repeat(240)]);
  assert.equal(record.example, 'const x = 1;\nconsole.log(x);');
  assert.deepEqual(record.related, ['slice', 'padEnd']);
  assert.deepEqual(record.provenance, {
    source: 'JavaScript guide',
    url: 'https://example.test/x',
    owner: 'text'
  });
  assert.equal(record.checkedAt, '2026-12-17');
  assert.equal(JSON.stringify(record).includes('<script'), false);
});

test('mutation and checkedAt accept only known forms', () => {
  assert.equal(createMethodRecord({mutation: 'mutating'}).mutation, 'mutates');
  assert.equal(createMethodRecord({mutation: 'read-only'}).mutation, 'none');
  assert.equal(createMethodRecord({mutation: 'maybe'}).mutation, 'unknown');
  assert.equal(createMethodRecord({checkedAt: '2026-12-17T10:00:00.000Z'}).checkedAt, '2026-12-17T10:00:00.000Z');
  assert.equal(createMethodRecord({checkedAt: 'not a date'}).checkedAt, '');
  assert.equal(createMethodRecord({checkedAt: '2026-02-30'}).checkedAt, '');
});

test('argumentsFromSignature parses common call shapes', () => {
  assert.deepEqual(argumentsFromSignature('text.padStart(length, pad)'), [
    {name: 'length', type: '', optional: false, description: ''},
    {name: 'pad', type: '', optional: false, description: ''}
  ]);
  assert.deepEqual(argumentsFromSignature('word.chars()'), []);
  assert.deepEqual(argumentsFromSignature('strlen(const char *s)'), [
    {name: 's', type: 'const char *', optional: false, description: ''}
  ]);
  assert.deepEqual(argumentsFromSignature('slice(start?, end?)'), [
    {name: 'start', type: '', optional: true, description: ''},
    {name: 'end', type: '', optional: true, description: ''}
  ]);
  assert.deepEqual(argumentsFromSignature('no parentheses'), []);
});

test('inferMutation and errorsFromDescription stay conservative', () => {
  assert.equal(inferMutation('push', 'Adds an element to the end of the array.'), 'mutates');
  assert.equal(inferMutation('clear', 'Removes every element, leaving the container empty.'), 'mutates');
  assert.equal(inferMutation('padStart', 'Pads the start until the string reaches a length.'), 'none');
  assert.equal(inferMutation('chars', 'Produces an iterator over the Unicode scalar values.'), 'none');
  assert.equal(inferMutation('mystery', 'Does something.'), 'unknown');
  assert.deepEqual(errorsFromDescription('Returns the value or raises KeyError.'), ['Returns the value or raises KeyError.']);
  assert.deepEqual(errorsFromDescription('Returns the value.'), []);
});

test('methodRecordCompleteness reports filled and missing fields', () => {
  const empty = methodRecordCompleteness({});
  assert.equal(empty.complete, false);
  assert.equal(empty.filled, 0);
  assert.equal(empty.total, METHOD_RECORD_FIELDS.length);
  assert.deepEqual(empty.missing, METHOD_RECORD_FIELDS);

  const full = methodRecordCompleteness({
    receiver: 'String',
    arguments: [{name: 'value', type: 'string'}],
    returns: 'string',
    mutation: 'none',
    errors: ['Throws TypeError'],
    example: 'text.trim()',
    related: ['trimStart'],
    provenance: {source: 'JavaScript guide', url: 'https://example.test', owner: 'text'},
    checkedAt: '2026-12-17'
  });
  assert.equal(full.complete, true);
  assert.equal(full.filled, METHOD_RECORD_FIELDS.length);
  assert.deepEqual(full.missing, []);

  const partial = methodRecordCompleteness({
    receiver: 'String',
    returns: 'string',
    mutation: 'unknown',
    provenance: {source: 'Guide'}
  });
  assert.equal(partial.complete, false);
  assert.ok(partial.missing.includes('arguments'));
  assert.ok(partial.missing.includes('mutation'));
  assert.ok(partial.missing.includes('checkedAt'));
  assert.equal(partial.filled, 3);
});

test('mergeMethodRecord keeps base fields and applies non-empty overrides', () => {
  const base = createMethodRecord({
    receiver: 'String',
    arguments: ['value'],
    returns: 'string',
    mutation: 'none',
    example: 'text.trim()',
    provenance: {source: 'JavaScript guide', owner: 'text'},
    checkedAt: '2026-12-17'
  });
  const merged = mergeMethodRecord(base, {
    returns: 'String',
    errors: ['Throws TypeError'],
    provenance: {url: 'https://example.test/trim'},
    receiver: ''
  });
  assert.equal(merged.receiver, 'String');
  assert.equal(merged.returns, 'String');
  assert.deepEqual(merged.errors, ['Throws TypeError']);
  assert.equal(merged.provenance.source, 'JavaScript guide');
  assert.equal(merged.provenance.owner, 'text');
  assert.equal(merged.provenance.url, 'https://example.test/trim');
  assert.equal(merged.checkedAt, '2026-12-17');
  assert.deepEqual(normalizeMethodRecord(merged), merged);
});

test('methodInfo and fallbackMethodInfo return the full record shape', () => {
  const info = methodInfo('javascript', 'String', 'padStart', null, 'text');
  assert.equal(info.description.length > 10, true);
  assert.equal(info.signature, 'text.padStart(length, pad)');
  assert.equal(info.example, '"7".padStart(3, "0") // "007"');
  assert.equal(info.returns, 'string');
  assert.equal(info.owner, 'text');
  assert.equal(info.source, 'JavaScript guide');
  assert.equal(info.receiver, 'String');
  assert.deepEqual(info.arguments.map(argument => argument.name), ['length', 'pad']);
  assert.equal(info.mutation, 'none');
  assert.deepEqual(info.errors, []);
  assert.deepEqual(info.related, []);
  assert.deepEqual(info.provenance, {source: 'JavaScript guide', url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/padStart', owner: 'text'});
  assert.equal(info.validation?.validated, true);
  assert.equal(info.validation?.referenceVersion, 'ECMAScript 2025');
  assert.equal(info.checkedAt, '2026-12-17');
  assert.equal(methodRecordCompleteness(info).filled >= 7, true);

  const fallback = fallbackMethodInfo('rust', 'String', 'chars');
  assert.equal(fallback.receiver, 'String');
  assert.equal(fallback.returns, 'Iterator<Item = char>');
  assert.equal(fallback.mutation, 'none');
  assert.equal(fallback.provenance.source, 'Rust reference');
  assert.equal(fallback.checkedAt, '2026-12-17');
  assert.ok(Array.isArray(fallback.arguments));
});

test('methodDockStatus keeps its old shape and adds a record summary when given one', () => {
  assert.deepEqual(methodDockStatus({online: true, count: 6}), {
    kind: 'ready', label: '', message: '', hint: ''
  });
  const record = createMethodRecord({
    receiver: 'String',
    arguments: [{name: 'length', type: 'number'}],
    returns: 'string',
    mutation: 'none',
    errors: ['Throws RangeError'],
    example: 'text.padStart(3, "0")',
    related: ['padEnd'],
    provenance: {source: 'JavaScript guide', owner: 'text'},
    checkedAt: '2026-12-17'
  });
  const state = methodDockStatus({online: true, count: 1, record});
  assert.equal(state.kind, 'ready');
  assert.deepEqual(state.record, record);
  assert.deepEqual(state.recordSummary.map(item => item.label), [
    'Receiver', 'Arguments', 'Returns', 'Mutation', 'Errors', 'Example', 'Related', 'Provenance', 'Checked'
  ]);
  assert.equal(state.recordSummary.find(item => item.field === 'arguments').value, 'length: number');
  assert.equal(state.recordSummary.find(item => item.field === 'checkedAt').value, '2026-12-17');
});

test('methodRecordSummary marks missing fields and renderMethodRecord uses text only', () => {
  const summary = methodRecordSummary({});
  assert.equal(summary.length, METHOD_RECORD_FIELDS.length);
  assert.ok(summary.every(item => item.value === 'Not recorded'));

  const doc = fakeDocument();
  const section = renderMethodRecord({
    receiver: 'String',
    arguments: [{name: 'value', type: 'string'}],
    returns: 'string',
    mutation: 'none',
    errors: ['<script>alert(1)</script>'],
    example: 'text.trim()',
    related: ['trimStart'],
    provenance: {source: 'Guide', url: 'https://example.test', owner: 'text'},
    checkedAt: '2026-12-17'
  }, doc);
  assert.equal(section.tagName, 'SECTION');
  assert.equal(section.className, 'method-record');
  const list = section.children[1];
  const values = list.children.filter(node => node.tagName === 'DD');
  assert.equal(values.length, METHOD_RECORD_FIELDS.length);
  const errors = values.find(node => node.dataset.field === 'errors');
  assert.equal(errors.textContent, '<script>alert(1)</script>');
  assert.equal('innerHTML' in errors, false);
});
