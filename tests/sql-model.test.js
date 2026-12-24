import test from 'node:test';
import assert from 'node:assert/strict';

import {diffSqlResults, schemaGraph} from '../app/sql-model.js';

test('diffSqlResults matches equal results and reports the first differing cell', () => {
  const expected = {columns: ['id', 'name'], rows: [[1, 'Ann'], [2, 'Bo']]};
  assert.equal(diffSqlResults(expected, expected).ok, true);
  assert.match(diffSqlResults(expected, expected).summary, /2 matching rows/);
  const diff = diffSqlResults(expected, {columns: ['id', 'name'], rows: [[1, 'Ann'], [2, 'Be']]});
  assert.equal(diff.ok, false);
  assert.equal(diff.reason, 'cell-diff');
  assert.equal(diff.row, 1);
  assert.equal(diff.column, 1);
  assert.equal(diff.columnName, 'name');
  assert.equal(diff.expected, 'Bo');
  assert.equal(diff.actual, 'Be');
});

test('diffSqlResults reports missing and extra rows, NULL, and order-insensitive compare', () => {
  const missing = diffSqlResults([[1], [2], [3]], [[1], [2]]);
  assert.equal(missing.ok, false);
  assert.equal(missing.reason, 'missing-rows');
  assert.equal(missing.expectedRows, 3);
  const extra = diffSqlResults([[1]], [[1], [2]]);
  assert.equal(extra.reason, 'extra-rows');
  const nullDiff = diffSqlResults([[null]], [['NULL']]);
  assert.equal(nullDiff.ok, true);
  const ordered = diffSqlResults([[2], [1]], [[1], [2]]);
  assert.equal(ordered.ok, false);
  assert.equal(diffSqlResults([[2], [1]], [[1], [2]], {orderInsensitive: true}).ok, true);
});

test('schemaGraph lists tables and foreign-key edges', () => {
  const graph = schemaGraph({
    books: ['id', 'title', 'author_id'],
    authors: ['id', 'name'],
    notes: ['id', 'book_id']
  });
  assert.deepEqual(graph.nodes.map(node => node.id), ['books', 'authors', 'notes']);
  assert.deepEqual(graph.edges, [
    {from: 'books', column: 'author_id', to: 'authors'},
    {from: 'notes', column: 'book_id', to: 'books'}
  ]);
});
