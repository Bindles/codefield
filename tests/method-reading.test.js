import test from 'node:test';
import assert from 'node:assert/strict';
import {
  READING_MODES,
  readingModeLabel,
  readingView,
  isExternalSource
} from '../app/method-reading.js';
import {renderMethodRecord} from '../app/method-dock.js';
import {buildMethodDockRecord} from '../app/method-record.js';
import {methodInfo} from '../app/method-info.js';

const topic = {
  title: 'String',
  url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String'
};
const method = {
  name: 'padStart',
  receiver: 'String',
  signature: 'text.padStart(length, pad)',
  description: 'Pads the start of a string until it reaches the requested length.',
  returns: 'string',
  arguments: [{name: 'length', type: 'number'}, {name: 'pad', type: 'string'}],
  mutation: 'none',
  errors: ['Throws RangeError when the target length is too large.'],
  example: '"7".padStart(3, "0") // "007"',
  related: ['padEnd'],
  checkedAt: '2026-12-17',
  provenance: {source: 'MDN', url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/padStart'},
  validation: {validated: true, primaryUrl: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/padStart', referenceVersion: 'ECMAScript 2025', checkedAt: '2026-12-17', exampleRuntime: 'browser-worker'}
};

test('READING_MODES names the three in-place views', () => {
  assert.deepEqual([...READING_MODES], ['summary', 'examples', 'reference']);
  assert.equal(readingModeLabel('summary'), 'Summary');
  assert.equal(readingModeLabel('examples'), 'Examples');
  assert.equal(readingModeLabel('reference'), 'Reference');
  assert.equal(readingModeLabel('unknown'), 'Summary');
});

test('readingView keeps the topic and switches summary, examples and reference', () => {
  const summary = readingView({method, mode: 'summary', topic});
  assert.equal(summary.mode, 'summary');
  assert.equal(summary.text, method.description);
  assert.equal(summary.retainedTopic, true);
  assert.deepEqual(summary.topic, topic);
  assert.equal(summary.summary.external, true);
  assert.equal(summary.markExternalSources, true);
  assert.ok(summary.externalLinks.some(link => link.url === method.provenance.url && link.external));

  const examples = readingView({method, mode: 'examples', topic});
  assert.equal(examples.mode, 'examples');
  assert.equal(examples.retainedTopic, true);
  assert.equal(examples.examples.items.length, 1);
  assert.match(examples.text, /padStart\(3/);
  assert.deepEqual(examples.topic, topic);

  const reference = readingView({method, mode: 'reference', topic});
  assert.equal(reference.mode, 'reference');
  assert.equal(reference.retainedTopic, true);
  assert.match(reference.text, /Signature: text\.padStart\(length, pad\)/);
  assert.match(reference.text, /Returns: string/);
  assert.match(reference.text, /Version: ECMAScript 2025/);
  assert.match(reference.text, /Topic: String/);
  assert.equal(reference.reference.external, true);
  assert.deepEqual(reference.topic, topic);
});

test('readingView handles missing fields and local sources without pretending they are external', () => {
  const view = readingView({method: {name: 'trim', source: 'Local field guide'}, mode: 'examples'});
  assert.equal(view.mode, 'examples');
  assert.equal(view.retainedTopic, false);
  assert.equal(view.external, false);
  assert.match(view.text, /No example is recorded/);
  assert.equal(isExternalSource('https://docs.python.org/3/'), true);
  assert.equal(isExternalSource('./language-reference.html'), false);
  assert.equal(isExternalSource('codefield://methods'), false);
  assert.equal(readingView({method: {}, mode: 'reference'}).mode, 'reference');
  assert.match(readingView({method: {}, mode: 'reference'}).text, /No reference record/);
});

function fakeDocument() {
  const make = tag => ({
    tagName: tag.toUpperCase(),
    children: [],
    dataset: {},
    attributes: {},
    className: '',
    textContent: '',
    type: '',
    setAttribute(name, value) { this.attributes[name] = value; },
    removeAttribute(name) { delete this.attributes[name]; },
    getAttribute(name) { return this.attributes[name]; },
    append(...nodes) { this.children.push(...nodes); },
    remove() {}
  });
  return {createElement: make};
}

test('method dock switches reading modes in place and keeps the topic', () => {
  const doc = fakeDocument();
  const section = renderMethodRecord({...method, topic}, doc);
  const controls = section.children.find(node => node.className === 'method-reading-modes');
  const view = section.children.find(node => node.className === 'method-reading-view');
  assert.ok(controls, 'missing reading mode controls');
  assert.ok(view, 'missing reading view');
  assert.equal(view.dataset.mode, 'summary');
  assert.equal(view.dataset.retainedTopic, 'true');
  assert.equal(view.textContent, method.description);
  assert.equal(controls.children.length, 3);
  assert.equal(controls.children[0].getAttribute('aria-pressed'), 'true');
  controls.children[1].onclick({stopPropagation() {}});
  assert.equal(view.dataset.mode, 'examples');
  assert.match(view.textContent, /padStart\(3/);
  assert.equal(controls.children[1].getAttribute('aria-pressed'), 'true');
  assert.equal(controls.children[0].getAttribute('aria-pressed'), 'false');
  controls.children[2].onclick({stopPropagation() {}});
  assert.equal(view.dataset.mode, 'reference');
  assert.match(view.textContent, /Signature: text\.padStart/);
  assert.equal(view.dataset.external, 'true');
});

test('method dock record from real method info keeps description, signature, validation and topic', () => {
  const info = methodInfo('javascript', 'String', 'padStart');
  const subject = buildMethodDockRecord({
    name: 'padStart',
    methodType: 'String',
    methodReceiver: 'word',
    info,
    doc: null,
    example: '"7".padStart(3, "0")',
    owner: 'String',
    topic: {title: 'String#padStart', url: info.validation?.primaryUrl || info.url || ''}
  });
  assert.equal(subject.name, 'padStart');
  assert.equal(subject.description, info.description);
  assert.equal(subject.signature, info.signature);
  assert.ok(subject.validation?.primaryUrl);
  const summary = readingView({method: subject, mode: 'summary', topic: subject.topic});
  assert.equal(summary.text, info.description);
  assert.equal(summary.retainedTopic, true);
  const reference = readingView({method: subject, mode: 'reference', topic: subject.topic});
  assert.match(reference.text, /Signature:/);
  assert.match(reference.text, /Version:/);
  assert.match(reference.text, /Topic: String#padStart/);
  assert.equal(reference.external, true);

  const doc = fakeDocument();
  const section = renderMethodRecord(subject, doc);
  const view = section.children.find(node => node.className === 'method-reading-view');
  const source = section.children.find(node => node.className === 'method-reading-source');
  assert.ok(view && source);
  assert.equal(view.textContent, info.description);
  assert.equal(source.hidden, false);
  assert.match(source.textContent, /External source/);
  assert.equal(source.dataset.external, 'true');
  assert.match(source.href, /^https:\/\//);
});
