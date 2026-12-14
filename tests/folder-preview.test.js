import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FOLDER_LIMITS,
  classifyFolderEntry,
  previewProject,
  setIncluded,
  readProject
} from '../app/folder-import.js';

function entry(path, content = '', size) {
  const name = path.split('/').at(-1);
  return {
    name,
    size: size ?? content.length,
    webkitRelativePath: path,
    text: async () => content
  };
}

test('classifies eligible, sensitive and excluded names without reading', () => {
  assert.equal(classifyFolderEntry(entry('sample/src/a.py', 'print(1)')).selectable, true);
  const sensitive = classifyFolderEntry(entry('sample/.env', 'KEY=1'));
  assert.equal(sensitive.selectable, true);
  assert.equal(sensitive.sensitive, true);
  assert.equal(sensitive.included, false);
  assert.equal(sensitive.reason, 'sensitive');
  assert.equal(classifyFolderEntry(entry('sample/node_modules/x.js')).reason, 'excluded-folder');
  assert.equal(classifyFolderEntry(entry('sample/photo.png')).reason, 'unsupported-type');
  assert.equal(classifyFolderEntry(entry('sample/big.py', '', 600000)).reason, 'too-large');
  assert.equal(classifyFolderEntry(entry('a.py')).reason, 'not-in-folder');
  const deep = 'sample/' + Array.from({length: 45}, (_, i) => 'd' + i).join('/') + '/a.py';
  assert.equal(classifyFolderEntry(entry(deep)).reason, 'too-deep');
  assert.equal(classifyFolderEntry(entry('sample/.git/config')).reason, 'excluded-folder');
});

test('preview selects safe files and leaves sensitive files off', () => {
  const preview = previewProject([
    entry('sample/README.md', '# hi'),
    entry('sample/src/a.py', 'print(1)'),
    entry('sample/.env', 'KEY=1'),
    entry('sample/node_modules/x.js', 'x')
  ]);
  assert.equal(preview.root, 'sample');
  assert.equal(preview.totals.eligible, 3);
  assert.equal(preview.totals.selected, 2);
  assert.equal(preview.totals.excluded, 1);
  assert.equal(preview.totals.sensitive, 1);
  assert.equal(preview.overLimit, false);
  assert.deepEqual(preview.rows.filter(row => row.selectable).map(row => row.path), [
    'sample/README.md', 'sample/src/a.py', 'sample/.env'
  ]);
});

test('setIncluded changes totals and is limited to selectable rows', () => {
  const preview = previewProject([
    entry('sample/a.py', '0123456789'),
    entry('sample/b.py', '01234')
  ]);
  assert.equal(preview.totals.selectedBytes, 15);
  setIncluded(preview, 0, false);
  assert.equal(preview.totals.selected, 1);
  assert.equal(preview.totals.selectedBytes, 5);
  setIncluded(preview, 1, true);
  assert.equal(preview.totals.selected, 1);
  const before = preview.totals.selected;
  setIncluded(preview, 99, true);
  assert.equal(preview.totals.selected, before);
});

test('the 500-file and 2 MB limits are reported, not hidden', () => {
  const many = Array.from({length: FOLDER_LIMITS.files + 1}, (_, i) => entry('sample/f' + i + '.txt', 'x'));
  assert.equal(previewProject(many).overLimit, true);
  const heavy = Array.from({length: 4}, (_, i) => entry('sample/h' + i + '.txt', 'x', 510000));
  assert.equal(previewProject(heavy).overLimit, true);
  const light = [entry('sample/a.txt', 'x'.repeat(10))];
  assert.equal(previewProject(light).overLimit, false);
});

test('readProject reads only the chosen indexes', async () => {
  const files = [
    entry('sample/a.py', 'a'),
    entry('sample/b.py', 'b'),
    entry('sample/c.py', 'c')
  ];
  const {items, bytes, skipped} = await readProject(files, {selected: [0, 2]});
  assert.deepEqual(items.map(item => item.parts.join('/')), ['sample/a.py', 'sample/c.py']);
  assert.equal(bytes, 2);
  assert.equal(skipped, 0);
});

test('readProject keeps the old safe default without a selection', async () => {
  const files = [
    entry('sample/a.py', 'a'),
    entry('sample/.env', 'KEY=1'),
    entry('sample/photo.png', 'x'),
    entry('sample/big.py', 'x', 600000)
  ];
  const {items, skipped} = await readProject(files);
  assert.deepEqual(items.map(item => item.parts.join('/')), ['sample/a.py']);
  assert.equal(skipped, 3);
});

test('a selected sensitive file is read only when chosen', async () => {
  const files = [entry('sample/.env', 'KEY=1')];
  const off = await readProject(files, {selected: []});
  assert.equal(off.items.length, 0);
  const on = await readProject(files, {selected: [0]});
  assert.equal(on.items.length, 1);
  assert.equal(on.items[0].code, 'KEY=1');
});

test('readProject skips a binary file and refuses an oversized total', async () => {
  const binary = entry('sample/a.py', 'a\0b');
  assert.equal((await readProject([binary], {selected: [0]})).items.length, 0);
  const heavy = Array.from({length: 4}, (_, i) => entry('sample/h' + i + '.txt', 'x', 510000));
  await assert.rejects(() => readProject(heavy, {selected: [0, 1, 2, 3]}), /500 text files and 2 MB/);
});
