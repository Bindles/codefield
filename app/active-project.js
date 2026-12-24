// Active project for the Learn Today card (LD09).
//
// A project is "active" only when there is a next step that comes from local
// evidence. The sources are:
//   - two shipped Stage 1 projects (BookBot, Fix-It Pack) mapped to concepts
//     through learning-graph.js (`projectIds`)
//   - the learner's last open lesson (`progress.lastId`) or saved draft
//     (`progress.drafts`) when it belongs to a project's lessons
//
// Nothing is invented: when no progress or draft exists, no project is
// returned. Pure module: no storage, no DOM.

import {CONCEPTS} from './learning-graph.js';

export const PROJECT_CATALOG = Object.freeze([
  Object.freeze({
    id: 'bookbot',
    title: 'BookBot',
    milestone: 'Count words in a text file',
    nextTest: 'handles a missing file',
    href: './learn.html?lesson=bookbot-guide&language=python',
    lessonIds: Object.freeze(['bookbot-guide']),
    conceptIds: Object.freeze(['files-and-errors', 'strings-and-text', 'problem-contract'])
  }),
  Object.freeze({
    id: 'fix-it-pack',
    title: 'Fix-It Pack',
    milestone: 'Fix the off-by-one bug',
    nextTest: 'handles an empty input',
    href: './learn.html?lesson=fix-off-by-one',
    lessonIds: Object.freeze(['fix-off-by-one']),
    conceptIds: Object.freeze(['debugging-with-tests'])
  })
]);

function clean(value, limit = 160) {
  return String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, limit);
}

function parsedTime(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim()) {
    const at = Date.parse(value);
    return Number.isFinite(at) ? at : 0;
  }
  return 0;
}

/** Lesson ids that belong to a project, from the catalog and the graph. */
export function projectLessonIds(projectId) {
  const project = PROJECT_CATALOG.find(item => item.id === projectId);
  if (!project) return [];
  const ids = new Set(project.lessonIds);
  for (const concept of CONCEPTS) {
    if (concept.projectIds?.includes(projectId)) {
      for (const lessonId of concept.lessonIds || []) ids.add(lessonId);
    }
  }
  return [...ids];
}

/** Map a lesson id (with optional `:language` suffix) to its project id. */
export function projectForLesson(lessonId) {
  const base = clean(lessonId, 160).split(':')[0];
  if (!base) return null;
  for (const project of PROJECT_CATALOG) {
    if (projectLessonIds(project.id).includes(base)) return project.id;
  }
  return null;
}

function progressEntries(progress) {
  const completed = progress && typeof progress.completed === 'object' && progress.completed ? progress.completed : {};
  const drafts = progress && typeof progress.drafts === 'object' && progress.drafts ? progress.drafts : {};
  const touched = progress && typeof progress.touchedAt === 'object' && progress.touchedAt ? progress.touchedAt : {};
  const entries = new Map();
  const touch = (key, at) => {
    const base = clean(key, 160).split(':')[0];
    if (!base) return;
    const time = parsedTime(at);
    const previous = entries.get(base);
    if (!previous || time > previous.at) entries.set(base, {at: time, key});
  };
  for (const [key, at] of Object.entries(completed)) touch(key, at);
  for (const [key, draft] of Object.entries(drafts)) {
    if (typeof draft === 'string' && draft.trim()) touch(key, touched[key]);
  }
  return entries;
}

/**
 * Pick the active project from local Learn progress.
 * Returns null when there is no progress or draft for a project.
 */
export function resolveActiveProject({progress = {}, now = Date.now()} = {}) {
  const entries = progressEntries(progress);
  if (!entries.size) return null;
  const candidates = [];
  for (const project of PROJECT_CATALOG) {
    const lessonIds = projectLessonIds(project.id);
    let latest = 0;
    for (const lessonId of lessonIds) {
      const entry = entries.get(lessonId);
      if (entry && entry.at > latest) latest = entry.at;
    }
    if (latest) candidates.push({project, at: latest});
  }
  if (!candidates.length) return null;
  candidates.sort((a, b) => b.at - a.at);
  const {project, at} = candidates[0];
  return {
    id: project.id,
    title: project.title,
    milestone: project.milestone,
    nextTest: project.nextTest,
    href: project.href,
    lastEditedAt: at ? new Date(Math.min(at, now)).toISOString() : ''
  };
}
