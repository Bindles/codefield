import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { tokenizeRuby, onRubyInferenceReady } from '../src/languages/ruby.js';

test('loads the Ruby inference graph on demand for method colours', async () => {
  const source = 'word = "hello".chars';
  const first = tokenizeRuby(source);
  assert.ok(first.some(token => token.text === 'chars' && token.type === 'method-generic'), 'the first paint stays generic');
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Ruby inference did not load')), 10000);
    onRubyInferenceReady(() => {
      clearTimeout(timer);
      resolve();
    });
  });
  const tokens = tokenizeRuby(source);
  assert.ok(tokens.some(token => token.text === 'chars' && token.type === 'method-string'));
});
