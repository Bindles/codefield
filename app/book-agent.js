/**
 * The Book Studio guide agent.
 *
 * The deterministic part builds a useful local guide from the extracted book.
 * The agent part turns a model answer into the same strict shape. A guide is
 * metadata: it adds a learning path beside the book and never rewrites the
 * imported text.
 */

import { GUIDE_SYSTEM_PROMPT } from './book-guide-ai.js';

export const BOOK_GUIDE_VERSION = 1;
export const MAX_GUIDE_EVIDENCE = 18000;

function text(value) {
  return typeof value === 'string' ? value : '';
}

function clean(value) {
  return text(value).replace(/\s+/g, ' ').trim();
}

function limited(value, limit) {
  return clean(value).slice(0, limit);
}

function list(value, limit = 8, itemLimit = 240) {
  if (!Array.isArray(value)) return [];
  return value.map(item => limited(item, itemLimit)).filter(Boolean).slice(0, limit);
}

function chapterEntries(book) {
  return Array.isArray(book?.chapters) ? book.chapters : [];
}

function codeSections(chapter) {
  return Array.isArray(chapter?.sections) ? chapter.sections.filter(section => section.type === 'code') : [];
}

function checkpointSections(chapter) {
  return Array.isArray(chapter?.sections) ? chapter.sections.filter(section => section.type === 'checkpoint') : [];
}

function proseSections(chapter) {
  return Array.isArray(chapter?.sections) ? chapter.sections.filter(section => section.type === 'prose') : [];
}

function firstText(chapter) {
  const prose = proseSections(chapter).find(section => clean(section.text));
  return prose ? limited(prose.text, 320) : '';
}

function localChapterEntry(chapter) {
  const title = clean(chapter?.title) || 'this chapter';
  const code = codeSections(chapter);
  const checkpoints = checkpointSections(chapter);
  const objectives = [
    `Explain the main idea of “${title}” in your own words.`
  ];
  if (code.length) objectives.push('Predict the output of one listing, then run it in the Code Lab.');
  if (checkpoints.length) objectives.push(`Complete the exercise: ${limited(checkpoints[0].prompt, 180)}`);
  else objectives.push('Write one question you still have about this chapter.');
  return {
    chapterId: clean(chapter?.id),
    focus: limited(chapter?.summary, 700) || limited(firstText(chapter), 700) || `Work through “${title}” and connect its examples to one main idea.`,
    objectives: objectives.slice(0, 3),
    question: limited(checkpoints[0]?.prompt, 500) || `What is the main idea of “${title}”?`,
    answer: limited(chapter?.summary, 1200) || limited(firstText(chapter), 1200) || `State the main idea of “${title}” in one sentence, then point to one example that supports it.`
  };
}

/** A useful guide for every imported book, even when no model is running. */
export function localGuideForBook(book) {
  const chapters = chapterEntries(book);
  const entries = chapters.map(localChapterEntry);
  const stats = {
    chapters: chapters.length,
    listings: chapters.reduce((total, chapter) => total + codeSections(chapter).length, 0),
    exercises: chapters.reduce((total, chapter) => total + checkpointSections(chapter).length, 0)
  };
  const first = chapters[0]?.title;
  const last = chapters.at(-1)?.title;
  const language = clean(book?.language).toUpperCase() || 'CODE';
  const goals = [
    `Build a working understanding of the main ideas in ${clean(book?.title) || 'this book'}.`,
    stats.listings ? 'Run or trace one listing in every chapter that has code.' : 'Turn each chapter’s main idea into a small example of your own.',
    stats.exercises ? 'Complete the chapter exercises without skipping the hints.' : 'Answer one self-check question before moving to the next chapter.',
    'Finish the book by explaining its central idea without notes.'
  ];
  return {
    version: BOOK_GUIDE_VERSION,
    source: 'local',
    overview: `A guided path through ${clean(book?.title) || 'this book'} in ${language}: ${stats.chapters} chapters, ${stats.listings} listings and ${stats.exercises} exercises. Read for the idea first; use the code to test it.`,
    promise: `After this guide, you can explain the book’s central ideas and use its examples without copying them.`,
    level: 'guided',
    goals,
    chapters: entries,
    nextSteps: [
      first ? `Start with “${first}” and answer its check question.` : 'Start with the first chapter.',
      'Open one listing in the Code Lab and change one value. Predict the new output before you run it.',
      last ? `Finish with “${last}”, then reread the chapter that still feels least clear.` : 'Finish with the last exercise, then reread the least clear chapter.'
    ],
    createdAt: new Date().toISOString()
  };
}

function findChapter(book, entry, index) {
  const chapters = chapterEntries(book);
  const id = clean(entry?.chapterId);
  if (id) {
    const byId = chapters.find(chapter => chapter.id === id);
    if (byId) return byId;
  }
  const number = Number(entry?.number);
  if (Number.isInteger(number) && number > 0) {
    const byNumber = chapters.find(chapter => chapter.number === number);
    if (byNumber) return byNumber;
  }
  const title = clean(entry?.title).toLowerCase();
  if (title) {
    const byTitle = chapters.find(chapter => clean(chapter.title).toLowerCase() === title);
    if (byTitle) return byTitle;
  }
  return chapters[index] || null;
}

/**
 * Merge a model or local answer into the shape the Studio stores. Missing
 * chapters use the local entry, so a partial model answer still produces a
 * complete guide.
 */
export function normalizeBookGuide(book, raw, { source = 'agent', model = '', createdAt = '' } = {}) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('The guide must be a JSON object.');
  }
  const local = localGuideForBook(book);
  const rawChapters = Array.isArray(raw.chapters) ? raw.chapters : [];
  const supplied = new Map();
  rawChapters.forEach((entry, index) => {
    const chapter = findChapter(book, entry, index);
    if (chapter && !supplied.has(chapter.id)) supplied.set(chapter.id, entry || {});
  });
  const chapters = chapterEntries(book).map((chapter, index) => {
    const fallback = local.chapters[index] || localChapterEntry(chapter);
    const entry = supplied.get(chapter.id);
    if (!entry) return { ...fallback, fromModel: false };
    const focus = limited(entry.focus, 700);
    const objectives = list(entry.objectives, 6);
    const question = limited(entry.question, 500);
    const answer = limited(entry.answer, 1200);
    const useFocus = focus.length >= 20;
    const useObjectives = objectives.length >= 2;
    return {
      chapterId: chapter.id,
      focus: useFocus ? focus : fallback.focus,
      objectives: useObjectives ? objectives : fallback.objectives,
      question: question || fallback.question,
      answer: answer || fallback.answer,
      fromModel: useFocus || useObjectives || Boolean(question) || Boolean(answer)
    };
  });
  const agentChapters = chapters.filter(entry => entry.fromModel).length;
  return {
    version: BOOK_GUIDE_VERSION,
    source: (source === 'agent' || raw.source === 'agent') && agentChapters > 0 ? 'agent' : 'local',
    agentChapters,
    ...(limited(model, 160) ? { model: limited(model, 160) } : {}),
    overview: limited(raw.overview, 1600) || local.overview,
    promise: limited(raw.promise, 700) || local.promise,
    level: ['beginner', 'intermediate', 'advanced', 'guided'].includes(clean(raw.level)) ? clean(raw.level) : local.level,
    goals: list(raw.goals, 8).length ? list(raw.goals, 8) : local.goals,
    chapters,
    nextSteps: list(raw.nextSteps, 8).length ? list(raw.nextSteps, 8) : local.nextSteps,
    createdAt: limited(createdAt || raw.createdAt, 80) || new Date().toISOString()
  };
}

function salvageGuideJson(source) {
  const key = source.indexOf('"chapters"');
  if (key < 0) return null;
  const start = source.indexOf('[', key);
  if (start < 0) return null;
  let depth = 0;
  let inString = false;
  let escaped = false;
  let lastEnd = -1;
  for (let index = start; index < source.length; index++) {
    const char = source[index];
    if (inString) {
      if (escaped) escaped = false;
      else if (char === '\\') escaped = true;
      else if (char === '"') inString = false;
      continue;
    }
    if (char === '"') { inString = true; continue; }
    if (char === '{') depth += 1;
    else if (char === '}') {
      depth -= 1;
      if (depth === 0) lastEnd = index;
    } else if (char === ']' && depth === 0) break;
  }
  if (lastEnd < 0) return null;
  try {
    return JSON.parse(source.slice(0, lastEnd + 1) + ']}');
  } catch {
    return null;
  }
}

function jsonObjectFromText(value) {
  const source = text(value).trim();
  // Try the raw reply first: valid guide JSON may contain fenced code blocks
  // inside its answer strings, so a fence does not always wrap the JSON.
  const attempts = [source, ...[...source.matchAll(/```(?:json)?\s*([\s\S]*?)```/gi)].map(match => match[1])];
  let lastError = null;
  for (const attempt of attempts) {
    const start = attempt.indexOf('{');
    if (start < 0) continue;
    let depth = 0;
    let inString = false;
    let escaped = false;
    let end = -1;
    for (let index = start; index < attempt.length; index++) {
      const char = attempt[index];
      if (inString) {
        if (escaped) escaped = false;
        else if (char === '\\') escaped = true;
        else if (char === '"') inString = false;
        continue;
      }
      if (char === '"') { inString = true; continue; }
      if (char === '{') depth += 1;
      else if (char === '}') {
        depth -= 1;
        if (depth === 0) { end = index; break; }
      }
    }
    if (end <= start) continue;
    try {
      return JSON.parse(attempt.slice(start, end + 1));
    } catch (error) {
      lastError = error;
    }
  }
  // A long answer can stop in the middle of the last chapter. Keep every
  // complete chapter object and close the array, so one cut answer still
  // produces a useful guide instead of a total failure.
  for (const attempt of attempts) {
    const salvaged = salvageGuideJson(attempt);
    if (salvaged) return salvaged;
  }
  if (lastError) throw lastError;
  throw new Error('The agent did not return JSON.');
}

/** Parse one model answer and merge it into a complete, safe guide. */
export function parseAgentGuide(book, value, { model = '' } = {}) {
  const parsed = jsonObjectFromText(value);
  const raw = parsed?.guide && typeof parsed.guide === 'object' ? parsed.guide : parsed;
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('The agent returned an invalid guide.');
  const hasOverview = Boolean(clean(raw.overview) || clean(raw.promise));
  const hasChapters = Array.isArray(raw.chapters) && raw.chapters.length > 0;
  if (!hasOverview && !hasChapters) throw new Error('The agent returned no guide content.');
  return normalizeBookGuide(book, raw, { source: 'agent', model });
}

/** Split chapters into small batches so one answer cannot truncate a long book. */
export function guideBatches(book, size = 3) {
  const chapters = chapterEntries(book);
  const width = Math.max(1, Math.min(6, Number(size) || 3));
  const batches = [];
  for (let index = 0; index < chapters.length; index += width) {
    batches.push(chapters.slice(index, index + width));
  }
  return batches.length ? batches : [[]];
}

/** Merge normalized batch guides into one complete guide. */
export function mergeBookGuides(book, guides, { model = '' } = {}) {
  const local = localGuideForBook(book);
  const list = Array.isArray(guides) ? guides.filter(Boolean) : [];
  const byId = new Map();
  for (const guide of list) {
    for (const entry of guide.chapters || []) {
      if (entry?.chapterId) byId.set(entry.chapterId, entry);
    }
  }
  const first = list.find(guide => clean(guide.overview) && Number(guide.agentChapters) > 0)
    || list.find(guide => clean(guide.overview))
    || list[0]
    || {};
  const goals = [...new Set(list.flatMap(guide => guide.goals || []).filter(Boolean))].slice(0, 8);
  const nextSteps = [...new Set(list.flatMap(guide => guide.nextSteps || []).filter(Boolean))].slice(0, 8);
  const chapters = local.chapters.map(entry => byId.get(entry.chapterId) || { ...entry, fromModel: false });
  const agentChapters = chapters.filter(entry => entry.fromModel).length;
  return {
    version: BOOK_GUIDE_VERSION,
    source: agentChapters > 0 ? 'agent' : 'local',
    agentChapters,
    ...(limited(model, 160) ? { model: limited(model, 160) } : {}),
    overview: limited(first.overview, 1600) || local.overview,
    promise: limited(first.promise, 700) || local.promise,
    level: ['beginner', 'intermediate', 'advanced', 'guided'].includes(clean(first.level)) ? clean(first.level) : local.level,
    goals: goals.length ? goals : local.goals,
    chapters,
    nextSteps: nextSteps.length ? nextSteps : local.nextSteps,
    createdAt: new Date().toISOString()
  };
}

/**
 * Build one guide from a model callback. The callback receives the messages and
 * the sub-book for one batch. Small batches keep each answer complete.
 */
export async function buildAgentGuide(book, ask, { batchSize = 3, model = '', onProgress = null } = {}) {
  if (typeof ask !== 'function') throw new Error('A guide model callback is required.');
  const batches = guideBatches(book, batchSize);
  const guides = [];
  const failures = [];
  let usedModel = model;
  for (const [index, chapters] of batches.entries()) {
    onProgress?.(index + 1, batches.length);
    const subBook = { ...book, chapters };
    const messages = [
      { role: 'system', content: GUIDE_SYSTEM_PROMPT },
      { role: 'user', content: buildGuideEvidence(subBook) }
    ];
    try {
      const result = await ask(messages, subBook);
      const answer = typeof result === 'string' ? result : result?.text;
      if (!answer || !String(answer).trim()) throw new Error('The guide model returned no text.');
      usedModel = usedModel || (typeof result === 'string' ? '' : result?.model || '');
      guides.push(parseAgentGuide(subBook, answer, { model: usedModel }));
    } catch (error) {
      failures.push({ batch: index + 1, error });
      guides.push(localGuideForBook(subBook));
    }
  }
  if (failures.length === batches.length) throw failures[0].error;
  const guide = mergeBookGuides(book, guides, { model: usedModel });
  if (failures.length) {
    guide.partial = true;
    guide.failedBatches = failures.length;
  }
  return guide;
}

function previewSection(section) {
  if (section.type === 'code') {
    const lines = String(section.code || '').split('\n').slice(0, 7).join('\n').slice(0, 380);
    return `CODE “${limited(section.caption || 'listing', 90)}” (${section.language || 'code'}${section.runnable ? ', runnable' : ''})\n${lines}`;
  }
  if (section.type === 'checkpoint') {
    const hints = Array.isArray(section.hints) && section.hints.length ? ` Hints: ${list(section.hints, 3, 120).join(' | ')}` : '';
    return `EXERCISE ${limited(section.prompt, 380)}${hints}`;
  }
  return `PROSE “${limited(section.title || 'note', 90)}” ${limited(section.text, 300)}`;
}

/**
 * Compact evidence for the book-plan task. It keeps chapter ids visible so the
 * model can return valid references, and stays inside the ambient AI limit.
 */
export function buildGuideEvidence(book, { chapterId = '' } = {}) {
  const chapters = chapterEntries(book);
  const wanted = chapterId ? chapters.filter(chapter => chapter.id === chapterId) : chapters;
  const lines = [
    `BOOK: ${clean(book?.title) || 'Untitled book'}`,
    `AUTHORS: ${list(book?.authors, 4, 120).join(', ') || 'Unknown'}`,
    `LANGUAGE: ${clean(book?.language) || 'unknown'}`,
    `STRUCTURE: ${chapters.length} chapters`,
    '',
    'CHAPTER IDS:'
  ];
  for (const chapter of chapters.slice(0, 40)) {
    lines.push(`- ${chapter.id} | ${limited(chapter.title, 150)} | ${chapter.sections?.length || 0} sections`);
  }
  lines.push('', 'EVIDENCE:');
  let total = lines.join('\n').length;
  for (const [index,chapter] of wanted.entries()) {
    const detail = [
      `[${chapter.id}] ${limited(chapter.title, 180)}`,
      chapter.summary ? `Summary: ${limited(chapter.summary, 500)}` : '',
      ...(Array.isArray(chapter.sections) ? chapter.sections.map(previewSection) : [])
    ].filter(Boolean).join('\n');
    // Reserve room for later chapters even when the first chapter is very long.
    const allowance = Math.floor((MAX_GUIDE_EVIDENCE - total - 2) / (wanted.length - index));
    if (allowance < 1) break;
    const excerpt = detail.slice(0, allowance);
    lines.push('', excerpt);
    total += excerpt.length + 2;
  }
  return lines.join('\n').slice(0, MAX_GUIDE_EVIDENCE);
}

export function guideForChapter(guide, chapterId) {
  return Array.isArray(guide?.chapters) ? guide.chapters.find(entry => entry.chapterId === chapterId) || null : null;
}

/** Deterministic fallback for guide buttons when no model or request is available. */
export function localGuideReply(guide, chapter, action = 'explain') {
  const entry = guideForChapter(guide, chapter?.id);
  if (!entry) return 'This chapter is not in the saved guide yet. Rebuild the guide to add it.';
  if (action === 'quiz') {
    return `**Check yourself**\n\n${entry.question}\n\nWrite your answer first. Then open **Show answer** in the chapter card.`;
  }
  if (action === 'next') {
    const next = entry.objectives[0] || guide.nextSteps?.[0] || 'Read the chapter once, then explain its main idea.';
    return `**Next step**\n\n${next}\n\n${entry.objectives[1] ? `Then: ${entry.objectives[1]}` : ''}`.trim();
  }
  return `**Chapter focus**\n\n${entry.focus}\n\n**Work through it**\n\n${entry.objectives.map(item => `- ${item}`).join('\n')}`;
}

// Guide exercises are explicit, editable additions. Never infer a test oracle from prose.
export function guideExercises(book){
  for(const chapter of book.chapters){
    const entry=guideForChapter(book.metadata?.guide,chapter.id);
    if(!entry||chapter.sections.some(section=>section.type==='checkpoint'))continue;
    const listing=chapter.sections.find(section=>section.type==='code'&&section.runnable);
    const change=listing?.code?.match(/\b(?:let|const|var|def|fn|func|class)\s+([a-zA-Z_]\w*)/)?.[1];
    const task=book.metadata.guide.source==='agent' && entry.question ? entry.question : listing?'Predict the result of the first runnable listing. Change one input'+(change?' affecting '+change:'')+' and run it again. Explain the difference.':entry.question;
    if(!task)continue;
    chapter.sections.push({
      type:'checkpoint',id:chapter.id+'-guide-check',verification:'manual',
      title:'Guided practice',language:listing?.language||book.language,
      starter:listing?.code || '',prompt:task,hints:[...(entry.objectives||[]).slice(0,2),entry.focus].filter(Boolean),
      answer:entry.answer||''
    });
  }
  return book;
}
