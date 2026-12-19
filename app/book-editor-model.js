/**
 * Pure editing helpers for Book Studio.
 *
 * The reader keeps its book in memory and persists a Book Pack after each
 * edit. These helpers only describe the changes: add, move, remove and search.
 * They do not touch the DOM or storage, so the structure stays testable.
 */

function text(value) {
  return typeof value === 'string' ? value : '';
}

function clean(value) {
  return text(value).trim();
}

function sectionIds(book, extraSections = []) {
  return new Set([
    ...(Array.isArray(book?.chapters) ? book.chapters : []).flatMap(chapter =>
      Array.isArray(chapter.sections) ? chapter.sections.map(section => section.id) : []
    ),
    ...extraSections.map(section => section.id)
  ].filter(Boolean));
}

function chapterIds(chapters = []) {
  return new Set(chapters.map(chapter => chapter.id).filter(Boolean));
}

function nextId(prefix, used) {
  let number = 1;
  let id = `${prefix}-${number}`;
  while (used.has(id)) {
    number += 1;
    id = `${prefix}-${number}`;
  }
  return id;
}


/** Keep chapter numbers in reading order after a move or removal. */
export function renumberChapters(chapters = []) {
  return chapters.map((chapter, index) => ({ ...chapter, number: index + 1 }));
}

export function createChapter(book, { title = 'New chapter', extraChapters = [] } = {}) {
  const chapters = [...(Array.isArray(book?.chapters) ? book.chapters : []), ...extraChapters];
  const id = nextId('chapter', chapterIds(chapters));
  const usedSections = sectionIds(book, chapters.flatMap(chapter => chapter.sections || []));
  const sectionId = nextId('section', usedSections);
  return {
    id,
    number: chapters.length + 1,
    title: clean(title) || 'New chapter',
    summary: '',
    sections: [{
      id: sectionId,
      type: 'prose',
      title: 'New section',
      text: 'Write this section in the book editor.'
    }]
  };
}

export function createProseSection(book, { extraSections = [] } = {}) {
  const used = sectionIds(book, extraSections);
  return {
    id: nextId('section', used),
    type: 'prose',
    title: 'New section',
    text: 'Write this section in the book editor.'
  };
}

export function createCodeSection(book, { language = 'ruby', extraSections = [] } = {}) {
  const used = sectionIds(book, extraSections);
  const id = nextId('section', used);
  const comment = ['ruby', 'python', 'shell'].includes(language) ? '#' : '//';
  return {
    id,
    type: 'code',
    caption: 'New listing',
    language,
    runnable: true,
    code: `${comment} New listing`
  };
}

export function createCheckpointSection(book, { language = 'ruby', extraSections = [] } = {}) {
  const used = sectionIds(book, extraSections);
  return {
    id: nextId('section', used),
    type: 'checkpoint',
    prompt: 'New exercise',
    hints: [],
    starter: '',
    language,
    verification: 'manual'
  };
}

export function moveChapter(chapters, chapterId, delta) {
  const list = [...(Array.isArray(chapters) ? chapters : [])];
  const from = list.findIndex(chapter => chapter.id === chapterId);
  const to = from + Number(delta || 0);
  if (from < 0 || to < 0 || to >= list.length) return list;
  const [chapter] = list.splice(from, 1);
  list.splice(to, 0, chapter);
  return renumberChapters(list);
}

export function removeChapter(chapters, chapterId) {
  const list = Array.isArray(chapters) ? chapters : [];
  if (list.length <= 1) return [...list];
  return renumberChapters(list.filter(chapter => chapter.id !== chapterId));
}

export function moveSection(sections, sectionId, delta) {
  const list = [...(Array.isArray(sections) ? sections : [])];
  const from = list.findIndex(section => section.id === sectionId);
  const to = from + Number(delta || 0);
  if (from < 0 || to < 0 || to >= list.length) return list;
  const [section] = list.splice(from, 1);
  list.splice(to, 0, section);
  return list;
}

export function removeSection(sections, sectionId) {
  const list = Array.isArray(sections) ? sections : [];
  if (list.length <= 1) return [...list];
  return list.filter(section => section.id !== sectionId);
}

function sectionSearchText(section) {
  if (!section) return '';
  if (section.type === 'code') return [section.caption, section.code].map(text).join(' ');
  if (section.type === 'checkpoint') return [section.prompt, ...(Array.isArray(section.hints) ? section.hints : []), section.starter, section.expected].map(text).join(' ');
  return [section.title, section.text].map(text).join(' ');
}

function sectionLabel(section) {
  if (!section) return 'Section';
  if (section.type === 'code') return clean(section.caption) || 'Code listing';
  if (section.type === 'checkpoint') return clean(section.prompt) || 'Exercise';
  return clean(section.title) || 'Prose';
}

function excerpt(value, query) {
  const compact = text(value).replace(/\s+/g, ' ').trim();
  if (!compact) return '';
  const at = compact.toLowerCase().indexOf(query);
  if (at < 0) return compact.slice(0, 120);
  const start = Math.max(0, at - 44);
  const end = Math.min(compact.length, at + query.length + 64);
  return `${start > 0 ? '…' : ''}${compact.slice(start, end)}${end < compact.length ? '…' : ''}`;
}

/**
 * Find chapters and sections that contain the query. Results carry the chapter
 * and section ids so the reader can jump straight to the match.
 */
export function searchBook(book, query, { limit = 24 } = {}) {
  const needle = clean(query).toLowerCase();
  if (!needle) return [];
  const results = [];
  for (const chapter of Array.isArray(book?.chapters) ? book.chapters : []) {
    if (`${clean(chapter.title)} ${clean(chapter.summary)}`.toLowerCase().includes(needle)) {
      results.push({
        type: 'chapter',
        chapterId: chapter.id,
        sectionId: '',
        chapterTitle: chapter.title,
        label: chapter.title,
        snippet: clean(chapter.summary) || (chapter.sections || []).length + ' section' + ((chapter.sections || []).length === 1 ? '' : 's'),
        page: chapter.source?.pageStart || null
      });
    }
    for (const section of Array.isArray(chapter.sections) ? chapter.sections : []) {
      const haystack = sectionSearchText(section);
      if (!haystack.toLowerCase().includes(needle)) continue;
      results.push({
        type: section.type,
        chapterId: chapter.id,
        sectionId: section.id,
        chapterTitle: chapter.title,
        label: sectionLabel(section),
        snippet: excerpt(haystack, needle),
        page: section.source?.page || null
      });
      if (results.length >= limit) return results;
    }
  }
  return results.slice(0, limit);
}

export function filterLibrary(records, query) {
  const list = Array.isArray(records) ? records : [];
  const needle = clean(query).toLowerCase();
  if (!needle) return list;
  return list.filter(record => {
    const book = record?.book || {};
    return [book.title, ...(Array.isArray(book.authors) ? book.authors : []), book.language]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()
      .includes(needle);
  });
}
