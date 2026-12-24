import test from 'node:test';
import assert from 'node:assert/strict';
import {tokenizeForDisplay} from '../src/editor.js';
import {paintEditorLines} from '../src/editor-paint.js';

const stripTags = html => html.replace(/<[^>]*>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

test('tokenizeForDisplay accepts tokens that rebuild the exact source', () => {
  const source = 'const markup = "<b>hi</b> & \\"bye\\"";\n// done';
  const tokens = [
    {text: 'const', type: 'keyword'},
    {text: ' markup = '},
    {text: '"<b>hi</b> & \\"bye\\""', type: 'string'},
    {text: ';\n// done', type: 'comment'}
  ];
  assert.deepEqual(tokenizeForDisplay(source, () => tokens), tokens);
  assert.deepEqual(tokenizeForDisplay('', () => []), []);
});

test('tokenizeForDisplay throws when the tokenizer fails', () => {
  assert.throws(
    () => tokenizeForDisplay('let x = 1;', () => { throw new Error('forced tokenizer failure'); }),
    /forced tokenizer failure/
  );
  assert.throws(() => tokenizeForDisplay('let x = 1;', null), /not callable/);
});

test('tokenizeForDisplay rejects lossy, padded and malformed token streams', () => {
  const source = 'console.log("Ready");';
  const cases = [
    () => [{text: 'console.log("Read', type: 'identifier'}], // dropped text
    () => [{text: 'console.log("Ready");', type: 'identifier'}, {text: ' extra'}], // padded text
    () => [{text: 'console.log', type: 'identifier'}, {text: '("Ready");', type: 'string'}], // valid split
    () => [{text: undefined}, {text: source}], // malformed token
    () => [{text: 42}, {text: 'console.log("Ready");'}], // non-string text
    () => 'console.log("Ready");' // not an iterable of tokens
  ];
  assert.doesNotThrow(() => tokenizeForDisplay(source, cases[2]));
  for (const [index, tokenize] of cases.entries()) {
    if (index === 2) continue;
    assert.throws(() => tokenizeForDisplay(source, tokenize), /tokenizer/i);
  }
});

test('plain fallback rendering keeps escaped code readable line by line', () => {
  const source = 'const html = "<b>&</b>";\nconsole.log(html);';
  const rows = paintEditorLines(source, [{text: source}], []);
  assert.equal(rows.length, 2);
  assert.equal(stripTags(rows.join('\n')), source);
});
