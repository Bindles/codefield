// One small pack per new Boot.dev Path track, so Learn can load one track at
// a time. Each track gets its own title from app/content/bootdev-lingo-curriculum.js
// and its own lesson list from app/content/bootdev-path.js.
import { defineContentPack } from '../content-sdk.js';
import { bootdevLingoCurriculum } from './bootdev-lingo-curriculum.js';
import { bootdevPack, bootdevTrackLessonIds } from './bootdev-path.js';
import { bootdevTrack } from '../../src/bootdev-path.js';

const tutorialById = new Map(bootdevPack.tutorials.map(tutorial => [tutorial.id, tutorial]));
const problemById = new Map(bootdevPack.problems.map(problem => [problem.id, problem]));
const trackMeta = new Map(bootdevLingoCurriculum.stages.flatMap(stage => stage.tracks.map(track => [track.id, { ...track, stage: stage.title }])));

export const bootdevTrackList = bootdevLingoCurriculum.stages.flatMap(stage => stage.tracks.map(track => track.id));

const stageTitle = title => String(title || '').replace(/^Stage\s+\d+\s*·\s*/, '').trim() || 'Lessons';

// Explicit chapter ownership for each shipped lesson. Shipped lessons skip
// chapters, so a count slice would put later lessons under the first chapter.
// A chapter index with no shipped lesson is omitted from the path stages.
export const bootdevLessonChapters = {
  'bd-python': {
    'bd-py-variables': 0,
    'bd-py-types': 0,
    'bd-py-conditionals': 1,
    'bd-py-while-until': 1,
    'bd-py-loops': 1,
    'bd-py-functions': 1,
    'bd-py-bug-hunt-branch': 1,
    'bd-py-lists': 2,
    'bd-py-dicts': 2,
    'bd-py-strings': 2,
    'bd-py-files': 3,
    'bd-py-files-missing': 3,
    'bd-py-oop-intro': 3,
    'bd-py-classes': 3,
    'bd-py-scope': 1,
    'bd-py-early-return': 1
  },
  'bd-linux': {
    'bd-linux-files': 0,
    'bd-linux-find': 0,
    'bd-linux-ls': 0,
    'bd-linux-quotes': 0,
    'bd-linux-pipes': 1,
    'bd-linux-permissions': 2,
    'bd-linux-packages': 3
  },
  'bd-git': {
    'bd-git-commit': 0,
    'bd-git-init': 0,
    'bd-git-stage': 0,
    'bd-git-message': 0,
    'bd-git-history': 0,
    'bd-git-branch': 2,
    'bd-git-merge': 2
  },
  'bd-models': {
    'bd-models-stack': 0,
    'bd-models-bits': 0,
    'bd-models-integers': 0,
    'bd-models-floats': 0,
    'bd-models-text': 0,
    'bd-models-values': 0,
    'bd-models-memory': 0,
    'bd-models-references': 1
  },
  'bd-debug': {
    'bd-debug-errors': 0,
    'bd-debug-error-types': 0,
    'bd-debug-frames': 0,
    'bd-debug-logs': 0,
    'bd-debug-structured-logs': 0,
    'bd-debug-assertions': 0,
    'bd-debug-reproduce': 1
  },
  'bd-go': {
    'bd-go-basics': 0,
    'bd-go-variables': 0,
    'bd-go-functions': 0,
    'bd-go-if': 0,
    'bd-go-for': 0,
    'bd-go-switch': 0,
    'bd-go-errors': 1,
    'bd-go-concurrency': 3
  },
  'bd-sql': {
    'bd-sql-relations': 0,
    'bd-sql-constraints': 0,
    'bd-sql-crud': 0,
    'bd-sql-where': 1,
    'bd-sql-join': 2,
    'bd-sql-payments': 3,
    'bd-sql-indexes': 3
  }
};

const stagesFor = (trackId, ids) => {
  const chapters = bootdevTrack(trackId)?.chapterPlan || [];
  const chapterByLesson = bootdevLessonChapters[trackId];
  if (!chapterByLesson) throw new Error(`Boot.dev Path track ${trackId} has no lesson chapter map.`);
  const groups = new Map();
  for (const id of ids) {
    const chapterIndex = chapterByLesson[id];
    if (!Number.isInteger(chapterIndex) || !chapters[chapterIndex]) {
      throw new Error(`Boot.dev Path lesson ${id} needs a valid chapter in ${trackId}.`);
    }
    if (!groups.has(chapterIndex)) groups.set(chapterIndex, []);
    groups.get(chapterIndex).push(id);
  }
  const stages = [];
  for (const [index, chapter] of chapters.entries()) {
    const slice = groups.get(index) || [];
    if (!slice.length) continue;
    const stageProblems = [...new Set(slice.map(id => tutorialById.get(id)?.problem).filter(Boolean))];
    stages.push({
      title: stageTitle(chapter.title),
      summary: chapter.summary,
      goal: chapter.summary,
      tutorials: slice,
      problems: stageProblems
    });
  }
  return stages;
};

const packFor = trackId => {
  const meta = trackMeta.get(trackId);
  const ids = bootdevTrackLessonIds(trackId);
  const tutorials = ids.map(id => tutorialById.get(id)).filter(Boolean);
  // Problems used by this track's lessons, in lesson order, each once.
  const problems = [...new Set(tutorials.map(tutorial => tutorial.problem).filter(Boolean))]
    .map(id => problemById.get(id))
    .filter(Boolean);
  const title = meta ? meta.title : trackId;
  const summary = meta ? meta.summary : '';
  return defineContentPack({
    id: trackId,
    title,
    description: summary,
    concepts: bootdevPack.concepts,
    problems,
    tutorials,
    paths: [{
      id: trackId,
      title,
      summary,
      language: 'python',
      level: 'beginner',
      catalog: true,
      stages: stagesFor(trackId, ids)
    }]
  });
};

export const bootdevTrackPacks = Object.fromEntries(bootdevTrackList.map(trackId => [trackId, packFor(trackId)]));
