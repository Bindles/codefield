import test from 'node:test';
import assert from 'node:assert/strict';

test('JavaScript stays in the boot graph with real highlight types', async () => {
  const { lazyTokenizers, tokenizerReady } = await import('../src/languages/lazy-tokenizers.js');
  assert.equal(tokenizerReady('javascript'), true);
  const source = 'const total = 42;';
  const tokens = lazyTokenizers.javascript(source);
  assert.equal(tokens.map(token => token.text).join(''), source);
  assert.ok(tokens.some(token => token.text === 'const' && token.type === 'keyword'));
  assert.ok(tokens.some(token => token.text === '42' && token.type === 'number'));
});

test('other languages paint plain first, then load once and repaint', async () => {
  const { lazyTokenizers, tokenizerReady, loadTokenizer, onTokenizerChange } = await import('../src/languages/lazy-tokenizers.js');
  assert.equal(tokenizerReady('python'), false);
  const events = [];
  const stop = onTokenizerChange(language => events.push(language));
  const source = 'def add(a, b):\n  return a + b';
  const first = lazyTokenizers.python(source);
  assert.equal(first.map(token => token.text).join(''), source);
  assert.ok(!first.some(token => token.type), 'plain source before the module arrives');
  const loaded = await loadTokenizer('python');
  assert.equal(typeof loaded, 'function');
  assert.equal(tokenizerReady('python'), true);
  assert.deepEqual(events, ['python']);
  const tokens = lazyTokenizers.python(source);
  assert.equal(tokens.map(token => token.text).join(''), source);
  assert.ok(tokens.some(token => token.text === 'def' && token.type === 'keyword'));
  lazyTokenizers.python(source);
  assert.deepEqual(events, ['python'], 'no second repaint for an already loaded language');
  stop();
});

test('language aliases share one deferred module', async () => {
  const { tokenizerReady, loadTokenizer, lazyTokenizers } = await import('../src/languages/lazy-tokenizers.js');
  assert.equal(tokenizerReady('cpp'), false);
  assert.equal(tokenizerReady('java'), false);
  await loadTokenizer('c');
  for (const language of ['c', 'cpp', 'csharp', 'java']) assert.equal(tokenizerReady(language), true);
  assert.equal(tokenizerReady('go'), false);
  await loadTokenizer('elixir');
  assert.equal(tokenizerReady('go'), true);
  assert.equal(tokenizerReady('elixir'), true);
  assert.equal(lazyTokenizers.go('package main').map(token => token.text).join(''), 'package main');
});

test('Playground Ruby loads generic colours without the inference graph', async () => {
  const { lazyPlaygroundTokenizers, tokenizerReady, loadTokenizer } = await import('../src/languages/lazy-tokenizers.js');
  const { currentRubyInferContext } = await import('../src/languages/ruby-inference.js');
  assert.equal(tokenizerReady('ruby'), false);
  const source = 'word = "hello".chars';
  const first = lazyPlaygroundTokenizers.ruby(source);
  assert.equal(first.map(token => token.text).join(''), source);
  await loadTokenizer('crystal');
  assert.equal(tokenizerReady('ruby'), true);
  assert.equal(tokenizerReady('crystal'), true);
  const tokens = lazyPlaygroundTokenizers.ruby(source);
  assert.equal(tokens.map(token => token.text).join(''), source);
  assert.ok(tokens.some(token => token.text === 'chars' && token.type === 'method-generic'));
  assert.equal(currentRubyInferContext(), null, 'the Playground tokenizer does not pull the inference graph');
});

test('the shared Ruby hook works before the tokenizer loads and invalidates cached colours', async () => {
  const { setRubyInferContext, onRubyInferenceReady, onRubyInferenceChange } = await import('../src/languages/ruby-inference.js');
  const { tokenizeRuby, setRubyInferContext: legacySetRubyInferContext } = await import('../src/languages/ruby.js');
  const source = 'word = "hello".chars';
  legacySetRubyInferContext(() => ({ type: 'String' }));
  assert.ok(tokenizeRuby(source, { autoInfer: false }).some(token => token.text === 'chars' && token.type === 'method-string'));
  let changes = 0;
  const stopChange = onRubyInferenceChange(() => { changes += 1; });
  setRubyInferContext(() => ({ type: 'Array' }));
  assert.equal(changes, 1);
  stopChange();
  assert.ok(tokenizeRuby(source, { autoInfer: false }).some(token => token.text === 'chars' && token.type === 'method-array'));
  let late = 0;
  onRubyInferenceReady(() => { late += 1; });
  await new Promise(resolve => setTimeout(resolve, 0));
  assert.equal(late, 1, 'a listener added after the context exists still runs');
});
