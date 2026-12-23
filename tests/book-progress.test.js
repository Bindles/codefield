import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  BOOK_PROGRESS_EVENT,
  bookProgressPercent,
  isFrontMatterChapter,
  pruneBookProgress,
  readBookProgress,
  setLastChapter,
  toggleChapterProgress,
  toggleCheckpointProgress,
  writeBookProgress
} from '../app/book-progress.js';
import { LEARNER_STATE_KEY, readLearnerState } from '../app/learner-state.js';

function memoryStorage(initial = {}) {
  const values = new Map(Object.entries(initial));
  return {
    getItem: key => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: key => values.delete(key),
    values
  };
}

const book = {
  chapters: [
    { id: 'preface', title: 'Preface' },
    { id: 'author', title: 'About the Author' },
    { id: 'chapter-1', title: 'Hello, World!' },
    { id: 'chapter-2', title: 'Strings' }
  ]
};

test('front matter is displayable but does not count as reading progress', () => {
  assert.equal(isFrontMatterChapter(book.chapters[0]), true);
  assert.equal(isFrontMatterChapter(book.chapters[1]), true);
  assert.equal(isFrontMatterChapter(book.chapters[2]), false);
  assert.equal(isFrontMatterChapter({ title: 'Introduction' }), false);
  assert.equal(bookProgressPercent(book, { completedChapters: [] }), 0);
  assert.equal(bookProgressPercent(book, { completedChapters: ['preface'] }), 0);
  assert.equal(bookProgressPercent(book, { completedChapters: ['chapter-1'] }), 50);
  assert.equal(bookProgressPercent(book, { completedChapters: ['chapter-1', 'chapter-2'] }), 100);
});

test('progress drops ids that the current book no longer contains', () => {
  const progressBook = {
    chapters: [
      { id: 'chapter-1', title: 'One', sections: [{ id: 'checkpoint-1', type: 'checkpoint' }] },
      { id: 'chapter-2', title: 'Two', sections: [] }
    ]
  };
  const pruned = pruneBookProgress(progressBook, {
    completedChapters: ['chapter-1', 'removed-chapter'],
    completedCheckpoints: ['checkpoint-1', 'removed-checkpoint'],
    lastChapterId: 'removed-chapter'
  });
  assert.deepEqual(pruned.completedChapters, ['chapter-1']);
  assert.deepEqual(pruned.completedCheckpoints, ['checkpoint-1']);
  assert.equal(pruned.lastChapterId, '');
});

test('Book Studio migrates old book progress once and writes only the shared learner ledger', async () => {
  const old = JSON.stringify({
    bookbot: {
      completedChapters: ['chapter-1', 'chapter-1'],
      completedCheckpoints: ['checkpoint-1'],
      lastChapterId: 'chapter-1',
      updatedAt: '2026-12-01T10:00:00.000Z'
    }
  });
  const storage = memoryStorage({ 'codefield.books.progress.v1': old });

  const migrated = readBookProgress('bookbot', storage);
  assert.deepEqual(migrated.completedChapters, ['chapter-1']);
  assert.deepEqual(migrated.completedCheckpoints, ['checkpoint-1']);
  assert.equal(migrated.lastChapterId, 'chapter-1');
  assert.equal(migrated.updatedAt, '2026-12-01T10:00:00.000Z');
  assert.ok(storage.getItem(LEARNER_STATE_KEY), 'old progress moves into the shared ledger');
  const ledger = readLearnerState(storage);
  assert.deepEqual(ledger.progress.books.bookbot.completedChapters, ['chapter-1']);

  const next = writeBookProgress('bookbot', {
    completedChapters: ['chapter-1', 'chapter-2'],
    completedCheckpoints: ['checkpoint-2'],
    lastChapterId: 'chapter-2'
  }, storage);
  assert.equal(next.lastChapterId, 'chapter-2');
  assert.deepEqual(next.completedChapters, ['chapter-1', 'chapter-2']);
  assert.equal(storage.getItem('codefield.books.progress.v1'), old, 'the old key stays byte-for-byte unchanged for rollback');
  const saved = readLearnerState(storage).progress.books.bookbot;
  assert.deepEqual(saved.completedChapters, ['chapter-1', 'chapter-2']);
  assert.deepEqual(saved.completedCheckpoints, ['checkpoint-2']);
  assert.equal(saved.lastChapterId, 'chapter-2');
  assert.match(saved.updatedAt, /^\d{4}-\d{2}-\d{2}T/);
  assert.deepEqual(readBookProgress('bookbot', storage), saved);

  const source = await readFile(new URL('../app/book-progress.js', import.meta.url), 'utf8');
  assert.match(source, /from '\.\/learner-state\.js'/);
  assert.match(source, /from '\.\/learner-state-migrate\.js'/);
  assert.match(source, /migrateLearnerState\(\w+,\s*\{[^}]*write:\s*true/);
  assert.match(source, /writeLearnerState\(/);
  assert.doesNotMatch(source, /codefield\.books\.progress\.v1/);
});

test('Book Studio toggles and last chapter keep other books and stay ledger-only', () => {
  const storage = memoryStorage({
    'codefield.books.progress.v1': JSON.stringify({
      other: { completedChapters: ['other-1'], completedCheckpoints: [], lastChapterId: 'other-1', updatedAt: '2026-12-01T00:00:00.000Z' }
    })
  });
  toggleChapterProgress('bookbot', 'chapter-1', storage);
  toggleCheckpointProgress('bookbot', 'checkpoint-1', storage);
  setLastChapter('bookbot', 'chapter-2', storage);
  assert.deepEqual(readBookProgress('bookbot', storage).completedChapters, ['chapter-1']);
  assert.deepEqual(readBookProgress('bookbot', storage).completedCheckpoints, ['checkpoint-1']);
  assert.equal(readBookProgress('bookbot', storage).lastChapterId, 'chapter-2');
  assert.deepEqual(readBookProgress('other', storage).completedChapters, ['other-1'], 'another book keeps its migrated progress');
  toggleChapterProgress('bookbot', 'chapter-1', storage);
  assert.deepEqual(readBookProgress('bookbot', storage).completedChapters, []);
  assert.equal(storage.getItem('codefield.books.progress.v1').includes('bookbot'), false, 'no new write goes to the old key');
});

test('Book Studio progress tolerates missing, blocked and corrupt storage', () => {
  const empty = memoryStorage();
  assert.deepEqual(readBookProgress('bookbot', empty), {
    completedChapters: [], completedCheckpoints: [], lastChapterId: '', updatedAt: ''
  });
  const blocked = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } };
  assert.deepEqual(readBookProgress('bookbot', blocked).completedChapters, []);
  assert.equal(writeBookProgress('bookbot', { completedChapters: ['chapter-1'] }, blocked).lastChapterId, '');
  const corrupt = memoryStorage({ [LEARNER_STATE_KEY]: '{bad', 'codefield.books.progress.v1': '{bad' });
  assert.deepEqual(readBookProgress('bookbot', corrupt).completedChapters, []);
  assert.equal(BOOK_PROGRESS_EVENT, 'codefield:book-progress');
});

