import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyLibrary, createFile, createFolder, deleteEntry} from '../app/workspace-library.js';
import {moveMany, nextSelection, selectionRange, undoMove} from '../app/file-batch.js';

function room() {
  const library = emptyLibrary();
  const dest = createFolder(library, {name: 'Archive'});
  const a = createFile(library, {name: 'a.py', code: 'a'});
  const b = createFile(library, {name: 'b.py', code: 'b'});
  return {library, dest, a, b};
}

test('a range is inclusive, ordered and unique', () => {
  assert.deepEqual(selectionRange(['a', 'b', 'c', 'd'], 'a', 'c'), ['a', 'b', 'c']);
  assert.deepEqual(selectionRange(['a', 'b', 'c', 'd'], 'd', 'b'), ['b', 'c', 'd']);
  assert.deepEqual(selectionRange(['a', 'b', 'c'], 'missing', 'b'), ['b']);
  assert.deepEqual(selectionRange(['a', 'b', 'b', 'c'], 'a', 'c'), ['a', 'b', 'c']);
  assert.deepEqual(selectionRange(['a'], '', 'a'), ['a']);
});

test('plain, toggle and shift clicks behave differently', () => {
  assert.deepEqual(nextSelection({ids: ['a', 'b'], anchorId: 'a'}, 'c'), {ids: ['c'], anchorId: 'c'});
  assert.deepEqual(nextSelection({ids: ['a', 'b'], anchorId: 'a'}, 'c', {toggle: true}), {ids: ['a', 'b', 'c'], anchorId: 'a'});
  assert.deepEqual(nextSelection({ids: ['a', 'b', 'c'], anchorId: 'a'}, 'b', {toggle: true}), {ids: ['a', 'c'], anchorId: 'a'});
  assert.deepEqual(
    nextSelection({ids: ['c'], anchorId: 'a'}, 'd', {shift: true, order: ['a', 'b', 'c', 'd']}),
    {ids: ['a', 'b', 'c', 'd'], anchorId: 'a'}
  );
  assert.deepEqual(
    nextSelection({ids: ['b'], anchorId: 'b'}, 'd', {shift: true, order: ['a', 'b', 'c', 'd']}),
    {ids: ['b', 'c', 'd'], anchorId: 'b'}
  );
  assert.deepEqual(nextSelection({ids: ['a']}, '', {toggle: true}), {ids: ['a'], anchorId: ''});
});

test('two files move into another folder and keep their paths', () => {
  const {library, dest, a, b} = room();
  const result = moveMany(library, [a.id, b.id], dest.id);
  assert.equal(result.moved.length, 2);
  assert.deepEqual(result.skipped, []);
  assert.deepEqual(result.collisions, []);
  assert.deepEqual(result.moved.map(item => item.to).sort(), ['Archive/a.py', 'Archive/b.py']);
  assert.equal(result.undo.entries.length, 2);
  assert.deepEqual(result.undo.entries.map(item => item.name).sort(), ['a.py', 'b.py']);
});

test('a name collision is renamed and recorded', () => {
  const {library, dest} = room();
  createFile(library, {name: 'a.py', parentId: dest.id, code: 'existing'});
  const source = createFolder(library, {name: 'Source'});
  const moved = createFile(library, {name: 'a.py', parentId: source.id, code: 'mine'});
  const result = moveMany(library, [moved.id], dest.id);
  assert.equal(result.moved.length, 1);
  assert.equal(result.moved[0].to, 'Archive/a-2.py');
  assert.deepEqual(result.collisions, [{id: moved.id, fromName: 'a.py', toName: 'a-2.py'}]);
  assert.equal(result.undo.entries[0].name, 'a.py');
});

test('a selected folder carries its child, so the child is skipped', () => {
  const {library, dest} = room();
  const group = createFolder(library, {name: 'Group'});
  const child = createFile(library, {name: 'g.py', parentId: group.id, code: 'g'});
  const result = moveMany(library, [group.id, child.id], dest.id);
  assert.deepEqual(result.moved.map(item => item.id), [group.id]);
  assert.deepEqual(result.skipped, [{id: child.id, reason: 'covered by parent'}]);
  assert.equal(library.entries.find(entry => entry.id === child.id).parentId, group.id);
});

test('a folder cannot move into itself or a descendant', () => {
  const {library, dest} = room();
  const group = createFolder(library, {name: 'Group', parentId: dest.id});
  const inside = createFolder(library, {name: 'Inside', parentId: group.id});
  const self = moveMany(library, [group.id], group.id);
  assert.deepEqual(self.skipped, [{id: group.id, reason: 'inside itself'}]);
  const down = moveMany(library, [group.id], inside.id);
  assert.deepEqual(down.skipped, [{id: group.id, reason: 'inside itself'}]);
  assert.deepEqual(down.moved, []);
});

test('missing, already-placed and self-targeted ids are skipped, and undo holds only moves', () => {
  const {library, dest, a} = room();
  const inside = createFile(library, {name: 'inside.py', parentId: dest.id, code: 'i'});
  const result = moveMany(library, ['nope', a.id, inside.id, dest.id], dest.id);
  assert.deepEqual(result.skipped, [
    {id: 'nope', reason: 'missing'},
    {id: inside.id, reason: 'already there'},
    {id: dest.id, reason: 'inside itself'}
  ]);
  assert.equal(result.moved.length, 1);
  assert.deepEqual(result.undo.entries.map(item => item.id), [a.id]);
});

test('undo restores the original parent and name', () => {
  const {library, dest, a, b} = room();
  createFile(library, {name: 'a.py', parentId: dest.id, code: 'existing'});
  const result = moveMany(library, [a.id, b.id], dest.id);
  assert.equal(result.collisions.length, 1);
  const undone = undoMove(library, result.undo);
  assert.deepEqual(undone.skipped, []);
  assert.deepEqual(undone.restored.map(item => item.path).sort(), ['a.py', 'b.py']);
  assert.equal(library.entries.find(entry => entry.id === a.id).name, 'a.py');
  assert.equal(library.entries.find(entry => entry.id === b.id).name, 'b.py');
});

test('undo skips an entry that was deleted after the move', () => {
  const {library, dest, a, b} = room();
  const result = moveMany(library, [a.id, b.id], dest.id);
  deleteEntry(library, a.id);
  const undone = undoMove(library, result.undo);
  assert.deepEqual(undone.skipped, [{id: a.id, reason: 'missing'}]);
  assert.deepEqual(undone.restored.map(item => item.id), [b.id]);
  assert.equal(undone.restored[0].path, 'b.py');
});
