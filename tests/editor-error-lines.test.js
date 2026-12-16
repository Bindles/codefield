import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeErrorLines} from '../src/editor.js';
import {errorLinesFor} from '../app/error-lines.js';

test('normalizeErrorLines accepts line numbers and records, sorted and unique', () => {
  assert.deepEqual(normalizeErrorLines([5, {line: 2, message: 'bad'}, 5, '3']), [2, 3, 5]);
  assert.deepEqual(normalizeErrorLines({line: 4, message: 'only one'}), [4]);
});

test('normalizeErrorLines drops invalid, out-of-range and extra entries', () => {
  assert.deepEqual(normalizeErrorLines([0, -1, 1.5, 'nope', null, undefined, NaN, Infinity]), []);
  assert.deepEqual(normalizeErrorLines([1, 4, 9], {lineCount: 4}), [1, 4]);
  assert.deepEqual(normalizeErrorLines([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], {max: 8}), [1, 2, 3, 4, 5, 6, 7, 8]);
  assert.deepEqual(normalizeErrorLines([]), []);
  assert.deepEqual(normalizeErrorLines(null), []);
});

test('errorLinesFor collects error diagnostics from both result shapes plus the baseline span', () => {
  const result = {
    ok: false,
    diagnostics: [
      {severity: 'error', line: 7, message: 'a'},
      {severity: 'warning', line: 4, message: 'skip warning'},
      {severity: 'note', line: 5, message: 'skip note'},
      {severity: 'error', line: 7, message: 'duplicate'},
      {severity: 'error', line: 'bad', message: 'invalid'}
    ],
    official: {
      issues: [
        {severity: 'error', line: 2, message: 'b'},
        {severity: 'warning', line: 3, message: 'skip warning'},
        {severity: 'error', line: 2, message: 'duplicate'}
      ]
    }
  };
  assert.deepEqual(errorLinesFor(result, {line: 9}), [7, 2, 9]);
  assert.deepEqual(errorLinesFor(result), [7, 2]);
});

test('errorLinesFor handles missing results, baseline-only spans and the cap', () => {
  assert.deepEqual(errorLinesFor(null, {line: 6}), [6]);
  assert.deepEqual(errorLinesFor({ok: false}, {line: 0}), []);
  assert.deepEqual(errorLinesFor({ok: false}, null), []);
  const many = {diagnostics: Array.from({length: 12}, (_, i) => ({severity: 'error', line: i + 1}))};
  assert.deepEqual(errorLinesFor(many), [1, 2, 3, 4, 5, 6, 7, 8]);
});
