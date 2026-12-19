import test from 'node:test';
import assert from 'node:assert/strict';
import {
  methodReferenceHref,
  methodReferenceState,
  parseMethodReferenceHref
} from '../app/method-links.js';

test('methodReferenceHref round-trips language, page, type, method and scroll', () => {
  const href = methodReferenceHref({
    language: 'ruby',
    type: 'String',
    name: 'upcase',
    doc: 'https://docs.ruby-lang.org/en/4.0/String.html',
    scroll: 312.6
  });
  assert.match(href, /^\.\/language-reference\.html\?/);
  const parsed = parseMethodReferenceHref(href);
  assert.deepEqual(parsed, {
    language: 'ruby',
    doc: 'https://docs.ruby-lang.org/en/4.0/String.html',
    topic: '',
    type: 'String',
    name: 'upcase',
    scroll: 313
  });
});

test('methodReferenceHref accepts a topic alias and omits empty fields', () => {
  const href = methodReferenceHref({
    language: 'python',
    type: 'String',
    name: 'split',
    topic: 'https://docs.python.org/3/library/stdtypes.html',
    scroll: -4
  });
  assert.equal(href, './language-reference.html?language=python&doc=https%3A%2F%2Fdocs.python.org%2F3%2Flibrary%2Fstdtypes.html&type=String&method=split&scroll=0');
  assert.equal(parseMethodReferenceHref(href).topic, '');
  assert.equal(parseMethodReferenceHref('./language-reference.html').name, '');
  assert.equal(parseMethodReferenceHref('not a url').scroll, null);
  assert.equal(methodReferenceHref({}), './language-reference.html');
});

test('parseMethodReferenceHref accepts absolute links from another surface', () => {
  const parsed = parseMethodReferenceHref('https://codefield.example/app/language-reference.html?language=go&doc=codefield%3A%2F%2Fmethods&type=%5B%5Dstring&method=Contains&scroll=42');
  assert.equal(parsed.language, 'go');
  assert.equal(parsed.doc, 'codefield://methods');
  assert.equal(parsed.type, '[]string');
  assert.equal(parsed.name, 'Contains');
  assert.equal(parsed.scroll, 42);
});

test('methodReferenceState clears unrelated type and keeps scroll only with a method', () => {
  assert.deepEqual(methodReferenceState({
    language: 'ruby',
    type: 'String',
    name: 'upcase',
    doc: 'https://docs.ruby-lang.org/en/4.0/String.html',
    scroll: 88.2
  }), {
    language: 'ruby',
    doc: 'https://docs.ruby-lang.org/en/4.0/String.html',
    topic: 'https://docs.ruby-lang.org/en/4.0/String.html',
    type: 'String',
    name: 'upcase',
    scroll: 88
  });
  assert.deepEqual(methodReferenceState({language: 'ruby', type: 'String', name: '', doc: 'codefield://methods', scroll: 10}), {
    language: 'ruby',
    doc: 'codefield://methods',
    topic: '',
    type: '',
    name: '',
    scroll: null
  });
});
