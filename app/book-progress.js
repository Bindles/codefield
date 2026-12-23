// Book Studio progress lives in the U03 learner ledger. The old book progress
// record migrates once and stays read-only for rollback.
import { readLearnerState, writeLearnerState } from './learner-state.js';
import { migrateLearnerState } from './learner-state-migrate.js';

export const BOOK_PROGRESS_EVENT = 'codefield:book-progress';

function safeStorage() {
  try { return typeof localStorage === 'undefined' ? null : localStorage; } catch { return null; }
}

function ledgerState(storage) {
  if (!storage) return null;
  const current = readLearnerState(storage);
  // Once book records exist in the ledger, trust them. Re-merging the old key
  // would resurrect a chapter or checkpoint the learner just unchecked.
  if (current.progress.books && Object.keys(current.progress.books).length) return current;
  const migrated = migrateLearnerState(storage, { write: true });
  return migrated.changed && !migrated.saved ? migrated.state : readLearnerState(storage);
}

function normalizeProgress(value) {
  if (!value || typeof value !== 'object') return { completedChapters: [], completedCheckpoints: [], lastChapterId: '', updatedAt: '' };
  return {
    completedChapters: Array.isArray(value.completedChapters) ? [...new Set(value.completedChapters.filter(item => typeof item === 'string'))] : [],
    completedCheckpoints: Array.isArray(value.completedCheckpoints) ? [...new Set(value.completedCheckpoints.filter(item => typeof item === 'string'))] : [],
    lastChapterId: typeof value.lastChapterId === 'string' ? value.lastChapterId : '',
    updatedAt: typeof value.updatedAt === 'string' ? value.updatedAt : ''
  };
}

export function readBookProgress(bookId, storage = safeStorage()) {
  const ledger = ledgerState(storage);
  const books = ledger?.progress?.books;
  const value = books && typeof books === 'object' ? books[bookId] : null;
  return normalizeProgress(value);
}

export function writeBookProgress(bookId, progress, storage = safeStorage()) {
  const next = {
    completedChapters: [...new Set((progress?.completedChapters || []).filter(item => typeof item === 'string'))],
    completedCheckpoints: [...new Set((progress?.completedCheckpoints || []).filter(item => typeof item === 'string'))],
    lastChapterId: typeof progress?.lastChapterId === 'string' ? progress.lastChapterId : '',
    updatedAt: new Date().toISOString()
  };
  const store = storage;
  if (!store) return next;
  const ledger = ledgerState(store);
  if (ledger) {
    if (!ledger.progress.books || typeof ledger.progress.books !== 'object') ledger.progress.books = {};
    ledger.progress.books[bookId] = next;
    writeLearnerState(store, ledger, { now: next.updatedAt });
  }
  try { window.dispatchEvent(new CustomEvent(BOOK_PROGRESS_EVENT, { detail: { bookId, progress: next } })); } catch {}
  return next;
}

export function toggleChapterProgress(bookId, chapterId, storage = safeStorage()) {
  const progress = readBookProgress(bookId, storage);
  const set = new Set(progress.completedChapters);
  if (set.has(chapterId)) set.delete(chapterId); else set.add(chapterId);
  return writeBookProgress(bookId, { ...progress, completedChapters: [...set], lastChapterId: chapterId }, storage);
}

export function toggleCheckpointProgress(bookId, checkpointId, storage = safeStorage()) {
  const progress = readBookProgress(bookId, storage);
  const set = new Set(progress.completedCheckpoints);
  if (set.has(checkpointId)) set.delete(checkpointId); else set.add(checkpointId);
  return writeBookProgress(bookId, { ...progress, completedCheckpoints: [...set] }, storage);
}

export function setLastChapter(bookId, chapterId, storage = safeStorage()) {
  const progress = readBookProgress(bookId, storage);
  return writeBookProgress(bookId, { ...progress, lastChapterId: chapterId }, storage);
}

export function isFrontMatterChapter(chapter) {
  const title = String(chapter?.title || '').trim();
  return /^(?:Preface|Foreword|Acknowledg(?:e)?ments?|About the Author|Dedication|Contents|Copyright|Title Page|Praise for\b)/i.test(title);
}

export function pruneBookProgress(book, progress = {}) {
  const chapters = book?.chapters || [];
  const chapterIds = new Set(chapters.map(chapter => chapter.id).filter(Boolean));
  const checkpointIds = new Set(chapters.flatMap(chapter =>
    (chapter.sections || []).filter(section => section.type === 'checkpoint').map(section => section.id)
  ).filter(Boolean));
  const completedChapters = [...new Set((progress?.completedChapters || []).filter(id => chapterIds.has(id)))];
  const completedCheckpoints = [...new Set((progress?.completedCheckpoints || []).filter(id => checkpointIds.has(id)))];
  return {
    completedChapters,
    completedCheckpoints,
    lastChapterId: chapterIds.has(progress?.lastChapterId) ? progress.lastChapterId : '',
    updatedAt: typeof progress?.updatedAt === 'string' ? progress.updatedAt : ''
  };
}

export function bookProgressPercent(book, progress) {
  const chapters = book?.chapters || [];
  const tracked = chapters.filter(chapter => !isFrontMatterChapter(chapter));
  const chapterIds = (tracked.length ? tracked : chapters).map(chapter => chapter.id);
  if (!chapterIds.length) return 0;
  const done = new Set(progress?.completedChapters || []);
  return Math.round(chapterIds.filter(id => done.has(id)).length / chapterIds.length * 100);
}
