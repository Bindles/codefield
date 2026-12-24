// Pure search index for the global search dialog. It combines the Learn
// catalog, Practice problems, learning paths and saved files into one ranked
// list. The index is built lazily when the dialog opens.
import { learnTracks, learnLessons, learnLessonHref } from './learn-catalog.js';
import { catalogPathProblems } from './catalog-path-problems.js';
import { structuredPaths } from './roadmaps.js';
import { paths as learningPaths } from './learning-paths-data.js';
import { extraPaths } from './learning-paths-extra.js';
import { PROJECT_CATALOG } from './active-project.js';
import { FLOW_CONTEXT_STORAGE_KEY, isLessonId } from './flow-context.js';

export const SEARCH_GROUPS = Object.freeze([
  { id: 'lessons', label: 'Lessons' },
  { id: 'problems', label: 'Problems' },
  { id: 'paths', label: 'Paths' },
  { id: 'projects', label: 'Projects' },
  { id: 'files', label: 'Files' }
]);

const GROUP_LABEL = new Map(SEARCH_GROUPS.map(group => [group.id, group.label]));

function fold(value) {
  return String(value ?? '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
}

function words(value) {
  return fold(value).split(/[^a-z0-9+#.]+/).filter(Boolean);
}

function scoreEntry(entry, rawQuery, terms) {
  const title = entry._title;
  if (!terms.every(term => entry._hay.includes(term))) return 0;
  let score = 10;
  const titleWords = words(title);
  for (const term of terms) {
    if (title === term) score += 420;
    else if (title.startsWith(term)) score += 220;
    else if (titleWords.some(word => word.startsWith(term))) score += 120;
    else if (title.includes(term)) score += 80;
    else score += 8;
  }
  if (title === rawQuery) score += 250;
  return score;
}

function makeEntry(kind, { id, title, subtitle = '', meta = '', href = '#', keywords = [] }) {
  const cleanTitle = String(title || '').trim() || 'Untitled';
  const hay = fold([cleanTitle, id, subtitle, meta, ...(Array.isArray(keywords) ? keywords : [keywords])].filter(Boolean).join(' '));
  return {
    kind,
    group: kind,
    id: String(id || cleanTitle),
    title: cleanTitle,
    subtitle: String(subtitle || ''),
    meta: String(meta || ''),
    href: String(href || '#'),
    _title: fold(cleanTitle),
    _hay: hay
  };
}

function lessonEntries(tracks, lessons) {
  const byId = new Map(lessons.map(lesson => [lesson.id, lesson]));
  const entries = [];
  for (const track of tracks) {
    for (const lessonId of track.lessonIds || []) {
      const lesson = byId.get(lessonId);
      if (!lesson) continue;
      entries.push(makeEntry('lessons', {
        id: lesson.id,
        title: lesson.title,
        subtitle: track.title,
        meta: `${lesson.minutes || 0} min · ${track.language || lesson.language || 'javascript'}`,
        href: learnLessonHref(lesson, track),
        keywords: [lesson.summary, ...(lesson.objectives || []), track.language, lesson.language]
      }));
    }
  }
  return entries;
}

function problemEntryFromQuestion(question, { authored = false } = {}) {
  const slug = String(question.slug || question.id || '');
  if (!slug) return null;
  const tags = (Array.isArray(question.tags) ? question.tags : [])
    .map(tag => typeof tag === 'string' ? tag : tag?.name || tag?.slug || '')
    .filter(Boolean);
  const difficulty = ['Easy', 'Medium', 'Hard'].includes(question.difficulty) ? question.difficulty : '';
  const number = question.number ?? null;
  const meta = [
    number != null ? `#${number}` : '',
    difficulty,
    authored || question.source === 'authored' ? 'Authored' : '',
    question.language || ''
  ].filter(Boolean).join(' · ');
  return makeEntry('problems', {
    id: slug,
    title: question.title || slug,
    subtitle: tags.slice(0, 3).join(', '),
    meta: meta || 'Practice problem',
    href: `./problems-v2.html?${new URLSearchParams({ p: slug, mode: 'learn' })}`,
    keywords: [slug, difficulty, ...tags, question.language]
  });
}

function pathEntriesFor({ tracks, structured, lessonPaths }) {
  const entries = [];
  for (const path of lessonPaths) {
    const stages = Array.isArray(path.stages) ? path.stages : [];
    entries.push(makeEntry('paths', {
      id: `lesson-path:${path.id}`,
      title: path.title,
      subtitle: path.intro || '',
      meta: `Lesson path · ${stages.length} stages`,
      href: './learning-paths.html?' + new URLSearchParams({ path: path.id }),
      keywords: [path.id, path.lesson, ...stages.flatMap(stage => Array.isArray(stage) ? stage : [])]
    }));
  }
  const lessonPathIds = new Set(lessonPaths.map(path => path.id));
  for (const path of structured) {
    const steps = Array.isArray(path.steps) ? path.steps : [];
    const first = steps[0]?.slug;
    const params = new URLSearchParams();
    if (first) {
      params.set('p', first);
      params.set('mode', 'learn');
    }
    if (lessonPathIds.has(path.id)) params.set('path', path.id);
    entries.push(makeEntry('paths', {
      id: `practice-path:${path.id}`,
      title: path.title,
      subtitle: path.summary || '',
      meta: `Practice path · ${path.level || 'All levels'} · ${steps.length} steps${path.estimate ? ` · ${path.estimate}` : ''}`,
      href: first ? `./problems-v2.html?${params}` : './problems-v2.html',
      keywords: [path.id, path.level, path.estimate, ...(path.tags || []), ...steps.flatMap(step => [step.slug, step.why])]
    }));
  }
  for (const track of tracks) {
    const firstLesson = (track.lessonIds || [])[0];
    const lesson = learnLessons.find(item => item.id === firstLesson);
    entries.push(makeEntry('paths', {
      id: `learn-path:${track.id}`,
      title: track.title,
      subtitle: track.blurb || '',
      meta: `Learn path · ${(track.lessonIds || []).length} lessons · ${track.language || 'javascript'}`,
      href: lesson ? learnLessonHref(lesson, track) : './learn.html',
      keywords: [track.id, track.language, track.capstone]
    }));
  }
  return entries;
}

function projectEntries(projects, tracks) {
  const entries = (projects || []).map(project => makeEntry('projects', {
    id: project.id,
    title: project.title,
    subtitle: project.milestone || '',
    meta: 'Active project',
    href: project.href || './projects.html',
    keywords: [project.milestone, project.nextTest, ...(project.lessonIds || []), ...(project.conceptIds || [])]
  }));
  for (const track of tracks || []) {
    if (!track.capstone) continue;
    const lastLessonId = (track.lessonIds || []).slice(-1)[0];
    const lesson = learnLessons.find(item => item.id === lastLessonId);
    entries.push(makeEntry('projects', {
      id: `capstone:${track.id}`,
      title: `${track.title} capstone`,
      subtitle: track.capstone,
      meta: `Capstone project · ${track.language || 'javascript'}`,
      href: lesson ? learnLessonHref(lesson, track) : './learn.html',
      keywords: [track.id, track.title, track.blurb]
    }));
  }
  entries.push(makeEntry('projects', {
    id: 'scene-project',
    title: 'Scene project map',
    subtitle: 'Inspect, edit and review the Scene Lab project source.',
    meta: 'Scene Lab project',
    href: './scene-project.html',
    keywords: ['scene', 'project map', 'source', 'review']
  }));
  return entries;
}

/** Convert workspace library files into search entries. */
export function fileEntriesFromLibrary(library) {
  const entries = library?.entries || [];
  const byId = new Map(entries.map(entry => [entry.id, entry]));
  const pathOf = entry => {
    const names = [];
    let current = entry;
    const guard = new Set();
    while (current && !guard.has(current.id)) {
      guard.add(current.id);
      names.unshift(current.name || '');
      current = current.parentId === 'root' ? null : byId.get(current.parentId);
    }
    return names.filter(Boolean).join('/');
  };
  return entries.filter(entry => entry.type === 'file').map(entry => {
    const path = pathOf(entry) || entry.name || '';
    const problem = entry.problem ? (entry.problem.title || entry.problem.slug || '') : '';
    const language = entry.language ? String(entry.language)[0].toUpperCase() + String(entry.language).slice(1) : '';
    return makeEntry('files', {
      id: entry.id,
      title: entry.name || path,
      subtitle: path,
      meta: ['File', language, problem ? `Problem: ${problem}` : ''].filter(Boolean).join(' · '),
      href: `./projects.html?${new URLSearchParams({ file: entry.id })}`,
      keywords: [entry.language, entry.problem?.slug, problem, entry.folder]
    });
  });
}

/** Read authored problems from local storage without loading the Practice bundle. */
export function authoredProblemEntriesFromStorage(storage = globalThis.localStorage) {
  try {
    const stored = JSON.parse(storage?.getItem?.('codefield.authored.problems.v1') || '[]');
    if (!Array.isArray(stored)) return [];
    return stored.filter(item => item && typeof item.id === 'string' && typeof item.title === 'string')
      .map(item => problemEntryFromQuestion({
        slug: item.id,
        title: item.title,
        difficulty: item.difficulty,
        tags: item.tags,
        language: item.language,
        source: 'authored'
      }, { authored: true }))
      .filter(Boolean);
  } catch { return []; }
}

/**
 * Build a search index. Tests can inject smaller data sets; the page uses
 * the real Learn, Practice, path and project catalogs by default.
 */
export function createSearchIndex({
  tracks = learnTracks,
  lessons = learnLessons,
  pathProblems = catalogPathProblems,
  structured = structuredPaths,
  lessonPaths = [...learningPaths, ...extraPaths],
  projects = PROJECT_CATALOG
} = {}) {
  const entries = new Map();
  const put = entry => { if (entry) entries.set(`${entry.kind}:${entry.id}`, entry); };

  for (const entry of lessonEntries(tracks, lessons)) put(entry);
  for (const row of pathProblems || []) {
    const [slug, title, difficulty] = Array.isArray(row) ? row : [row.slug, row.title, row.difficulty];
    put(problemEntryFromQuestion({ slug, title, difficulty }));
  }
  for (const entry of pathEntriesFor({ tracks, structured, lessonPaths })) put(entry);
  for (const entry of projectEntries(projects, tracks)) put(entry);

  let fileKeys = new Set();

  function addCatalog(catalog) {
    const questions = Array.isArray(catalog) ? catalog : catalog?.questions || [];
    for (const question of questions) put(problemEntryFromQuestion(question));
    return questions.length;
  }

  function addAuthored(problems) {
    const list = Array.isArray(problems) ? problems : [];
    for (const problem of list) {
      if (!problem || typeof problem !== 'object' || !problem.id || !problem.title) continue;
      put(problemEntryFromQuestion({
        slug: problem.id, title: problem.title, difficulty: problem.difficulty,
        tags: problem.tags, language: problem.language, source: 'authored'
      }, { authored: true }));
    }
    return list.length;
  }

  function setFiles(fileEntries) {
    for (const key of fileKeys) entries.delete(key);
    fileKeys = new Set();
    for (const entry of fileEntries || []) {
      put(entry);
      if (entry?.kind === 'files') fileKeys.add(`${entry.kind}:${entry.id}`);
    }
    return fileKeys.size;
  }

  function addEntries(list) {
    let count = 0;
    for (const entry of list || []) {
      if (!entry?.kind) continue;
      put(entry);
      count += 1;
    }
    return count;
  }

  function counts() {
    const totals = Object.fromEntries(SEARCH_GROUPS.map(group => [group.id, 0]));
    for (const entry of entries.values()) totals[entry.group] = (totals[entry.group] || 0) + 1;
    return totals;
  }

  function search(query, { category = 'all', limit = 8, limits = {} } = {}) {
    const raw = fold(String(query || '').trim()).replace(/\s+/g, ' ');
    if (!raw) return { query: '', groups: [], matched: 0, counts: counts() };
    const terms = raw.split(' ').filter(Boolean);
    const groupIds = category === 'all' ? SEARCH_GROUPS.map(group => group.id) : [category];
    const baseLimit = Number.isFinite(Number(limit)) ? Math.max(1, Math.floor(Number(limit))) : 8;
    const groups = [];
    let matched = 0;
    for (const groupId of groupIds) {
      if (!GROUP_LABEL.has(groupId)) continue;
      const scored = [];
      for (const entry of entries.values()) {
        if (entry.group !== groupId) continue;
        const score = scoreEntry(entry, raw, terms);
        if (score > 0) scored.push({ entry, score });
      }
      if (!scored.length) continue;
      scored.sort((a, b) => b.score - a.score || a.entry.title.localeCompare(b.entry.title));
      matched += scored.length;
      const override = Number(limits?.[groupId]);
      const groupLimit = Number.isFinite(override) && override > 0 ? Math.floor(override) : baseLimit;
      groups.push({
        id: groupId,
        label: GROUP_LABEL.get(groupId),
        total: scored.length,
        items: scored.slice(0, Math.max(1, groupLimit)).map(item => item.entry)
      });
    }
    groups.sort((a, b) => SEARCH_GROUPS.findIndex(g => g.id === a.id) - SEARCH_GROUPS.findIndex(g => g.id === b.id));
    return { query: raw, groups, matched, counts: counts() };
  }

  return { search, counts, addCatalog, addAuthored, addEntries, setFiles, entries };
}

/** Read the current lesson from the saved tab session without loading a bundle. */
export function lessonFromSessionContext(storage = undefined) {
  try {
    const target = storage === undefined ? globalThis.sessionStorage : storage;
    const raw = JSON.parse(target?.getItem?.(FLOW_CONTEXT_STORAGE_KEY) || 'null');
    const lesson = typeof raw?.context?.lesson === 'string' ? raw.context.lesson.trim() : '';
    return isLessonId(lesson) ? lesson : '';
  } catch {
    return '';
  }
}

/**
 * Keep the current lesson when a Practice result is opened from search.
 * Lesson order: current URL `fromLesson`, Learn URL `lesson`, then the saved
 * session lesson passed in by the dialog.
 */
export function resolveResultHref(entry, currentHref = '', { lesson: sessionLesson = '' } = {}) {
  const href = String(entry?.href || '#');
  try {
    const current = currentHref ? new URL(currentHref, 'https://codefield.local/app/learn.html') : null;
    const isLearn = Boolean(current && /\/learn\.html$/.test(current.pathname));
    const currentLesson = String(current?.searchParams.get('fromLesson') || '').trim()
      || (isLearn ? String(current.searchParams.get('lesson') || '').trim() : '')
      || String(sessionLesson || '').trim();
    if (!currentLesson) return href;
    const target = new URL(href, current || 'https://codefield.local/app/learn.html');
    if (!/\/problems-v2\.html$/.test(target.pathname) || !target.searchParams.get('p')) return href;
    if (!target.searchParams.get('fromLesson')) target.searchParams.set('fromLesson', currentLesson);
    return './' + target.pathname.split('/').pop() + target.search + target.hash;
  } catch {
    return href;
  }
}
