import test from 'node:test';
import assert from 'node:assert/strict';
import {
  diffLines,
  diffStats,
  renameNote,
  splitLines,
  versionTitle
} from '../app/version-diff.js';

const types = lines => lines.map(line => line.type);
const texts = lines => lines.map(line => line.text);

test('identical text is all same with matching line numbers', () => {
  const diff = diffLines('a\nb\nc', 'a\nb\nc');
  assert.deepEqual(types(diff), ['same', 'same', 'same']);
  assert.deepEqual(diff.map(line => [line.beforeLine, line.afterLine]), [[1, 1], [2, 2], [3, 3]]);
  assert.deepEqual(diffStats('a\nb\nc', 'a\nb\nc'), {added: 0, removed: 0, same: 3, changed: 0});
});

test('one replaced line shows a remove then an add', () => {
  const diff = diffLines('a\nb\nc', 'a\nx\nc');
  assert.deepEqual(types(diff), ['same', 'remove', 'add', 'same']);
  assert.deepEqual(texts(diff), ['a', 'b', 'x', 'c']);
  assert.equal(diff[1].beforeLine, 2);
  assert.equal(diff[1].afterLine, 0);
  assert.equal(diff[2].beforeLine, 0);
  assert.equal(diff[2].afterLine, 2);
  assert.equal(diff[3].beforeLine, 3);
  assert.equal(diff[3].afterLine, 3);
  assert.deepEqual(diffStats('a\nb\nc', 'a\nx\nc'), {added: 1, removed: 1, same: 2, changed: 2});
});

test('additions and removals at both ends keep source order', () => {
  assert.deepEqual(types(diffLines('b\nc', 'a\nb\nc\nd')), ['add', 'same', 'same', 'add']);
  assert.deepEqual(texts(diffLines('b\nc', 'a\nb\nc\nd')), ['a', 'b', 'c', 'd']);
  assert.deepEqual(types(diffLines('a\nb\nc\nd', 'b\nc')), ['remove', 'same', 'same', 'remove']);
  assert.deepEqual(texts(diffLines('a\nb\nc\nd', 'b\nc')), ['a', 'b', 'c', 'd']);
});

test('CRLF input matches LF input', () => {
  assert.deepEqual(diffLines('a\r\nb\r\nc', 'a\nb\nc').map(line => line.type), ['same', 'same', 'same']);
  assert.deepEqual(splitLines('a\r\nb\r\n'), ['a', 'b', '']);
});

test('empty input is one empty line', () => {
  assert.deepEqual(splitLines(''), ['']);
  assert.deepEqual(types(diffLines('', '')), ['same']);
  assert.deepEqual(types(diffLines('', 'x')), ['remove', 'add']);
  assert.deepEqual(texts(diffLines('', 'x')), ['', 'x']);
  assert.deepEqual(types(diffLines('x', '')), ['remove', 'add']);
});

test('a trailing newline keeps its empty last line', () => {
  const diff = diffLines('a\n', 'a');
  assert.deepEqual(types(diff), ['same', 'remove']);
  assert.equal(diff[1].text, '');
  assert.equal(diff[1].beforeLine, 2);
});

test('Unicode text is preserved exactly', () => {
  const before = 'const smile = "🙂";\n名前 = "日本語";\nconst mark = "e\\u0301";';
  const after = 'const smile = "🙂";\n名前 = "日本語!";\nconst mark = "e\\u0301";';
  const diff = diffLines(before, after);
  assert.deepEqual(types(diff), ['same', 'remove', 'add', 'same']);
  assert.equal(diff[1].text, '名前 = "日本語";');
  assert.equal(diff[2].text, '名前 = "日本語!";');
  assert.equal(diff[0].text, 'const smile = "🙂";');
  assert.equal(diff[3].text, 'const mark = "e\\u0301";');
});

test('a rename note names the old Unicode file once', () => {
  assert.equal(renameNote('naïve-日本.md', {name: 'naive-日本.md'}), 'Renamed from “naive-日本.md”');
  assert.equal(renameNote('emoji-🙂.js', {name: 'emoji-🙂.js'}), '');
});

test('NFC-equivalent names are not a rename', () => {
  assert.equal(renameNote('caf\u00e9.md', {name: 'cafe\u0301.md'}), '');
  assert.equal(renameNote('e\u0301.md', {name: '\u00e9.md'}), '');
});

test('a version without a name has no rename note', () => {
  assert.equal(renameNote('a.md', {}), '');
  assert.equal(renameNote('a.md', {name: ''}), '');
  assert.equal(renameNote('', {name: 'old.md'}), '');
});

test('the version title is plain text or a fallback', () => {
  assert.equal(versionTitle({label: 'Before import'}), 'Before import');
  assert.equal(versionTitle({label: '  '}), '  ');
  assert.equal(versionTitle({}), 'Version');
  assert.equal(versionTitle(null), 'Version');
});

test('a large rewrite falls back to a removed block and an added block', () => {
  const before = Array.from({length: 1200}, (_, index) => 'old ' + index).join('\n');
  const after = Array.from({length: 1200}, (_, index) => 'new ' + index).join('\n');
  const diff = diffLines(before, after);
  assert.equal(diff.length, 2400);
  assert.equal(diff.filter(line => line.type === 'remove').length, 1200);
  assert.equal(diff.filter(line => line.type === 'add').length, 1200);
  assert.equal(diff[0].text, 'old 0');
  assert.equal(diff[2399].text, 'new 1199');
  assert.deepEqual(diffStats(before, after), {added: 1200, removed: 1200, same: 0, changed: 2400});
});
