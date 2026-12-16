import test from 'node:test';
import assert from 'node:assert/strict';
import {countLines, lineNumberAt, paintEditorLines, paintGutter} from '../src/editor-paint.js';

const stripTags = html => html.replace(/<[^>]*>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

test('paintEditorLines keeps every line and escapes HTML text', () => {
  const source = '/* a\nb < c & d */\nlet x = 1;';
  const tokens = [{text: '/* a\nb < c & d */', type: 'comment'}, {text: '\nlet x = 1;'}];
  const lines = paintEditorLines(source, tokens, []);
  assert.equal(lines.length, 3);
  assert.equal(lines.join('\n'), '<span class="code-token-comment">/* a</span>\n<span class="code-token-comment">b &lt; c &amp; d */</span>\n<span class="code-token-identifier">let</span> <span class="code-token-identifier">x</span> <span class="code-token-operator">=</span> 1<span class="code-token-punctuation">;</span>');
  assert.equal(stripTags(lines.join('\n')), source);
});

test('paintEditorLines classifies fallback identifiers and splits decorations', () => {
  const source = 'x = foo.bar(MAX) + value';
  const tokens = [{text: source}];
  const lines = paintEditorLines(source, tokens, [{start: source.indexOf('foo'), end: source.indexOf('foo') + 3, className: 'code-occurrence'}]);
  assert.equal(lines[0], '<span class="code-token-identifier">x</span> <span class="code-token-operator">=</span> <span class="code-occurrence">foo</span><span class="code-token-punctuation">.</span><span class="code-token-function">bar</span><span class="code-token-punctuation">(</span><span class="code-token-constant">MAX</span><span class="code-token-punctuation">)</span> <span class="code-token-operator">+</span> <span class="code-token-identifier">value</span>');
  const typed = paintEditorLines('const foo = 1;', [{text: 'const', type: 'keyword'}, {text: ' '}, {text: 'foo', type: 'identifier'}, {text: ' = 1;'}], [{start: 6, end: 8, className: 'code-occurrence'}]);
  assert.match(typed[0], /<span class="code-token-identifier code-occurrence">fo<\/span><span class="code-token-identifier">o<\/span>/);
});

test('paintEditorLines handles empty lines and decorations across lines', () => {
  const source = 'alpha\n\nbeta\ngamma';
  const tokens = [{text: source}];
  const lines = paintEditorLines(source, tokens, [{start: 0, end: source.length, className: 'code-linked-selection'}]);
  assert.equal(lines.length, 4);
  assert.match(lines[0], /code-linked-selection/);
  assert.equal(lines[1], '');
  assert.match(lines[2], /code-linked-selection/);
  assert.match(lines[3], /code-linked-selection/);
  assert.equal(stripTags(lines.join('\n')), source);
});

test('paintEditorLines handles empty input, trailing newlines and invalid token types', () => {
  assert.deepEqual(paintEditorLines('', [], []), ['']);
  assert.deepEqual(paintEditorLines('', [{text: '', type: 'keyword'}], []), ['']);
  assert.deepEqual(paintEditorLines('a\n', [{text: 'a\n', type: 'keyword'}], []), ['<span class="code-token-keyword">a</span>', '']);
  assert.deepEqual(paintEditorLines('<b>', [{text: '<b>', type: 'bad type!'}], []), ['&lt;b&gt;']);
  assert.deepEqual(paintEditorLines('abc', [{text: 'abc'}], [{start: -5, end: 99, className: 'code-occurrence'}, {start: 1, end: 1, className: 'ignored'}]), ['<span class="code-occurrence">abc</span>']);
});

test('gutter, line count and caret line helpers stay constant without split', () => {
  assert.equal(countLines(''), 1);
  assert.equal(countLines('a\nb\n'), 3);
  assert.equal(lineNumberAt('a\nb\n', 0), 1);
  assert.equal(lineNumberAt('a\nb\n', 2), 2);
  assert.equal(lineNumberAt('a\nb\n', 4), 3);
  assert.equal(lineNumberAt('a\nb\n', 99), 3);
  assert.equal(paintGutter(4, false), '1\n2\n3\n4');
  assert.equal(paintGutter(4, true), '1\n\n3\n');
});
