// The Boot.dev Path: the 13 new Learn tracks that follow Boot.dev's Backend
// path (Python + Go) and go deeper. Each track is a small pack of lessons and
// one graded problem per lesson. Tracks that share one pack (Python) are
// split in app/content/pack-loaders.js so Learn can still load one track at
// a time. The full path plan (stages, chapter plans, projects) lives in
// src/bootdev-path.js.
import { defineContentPack } from '../content-sdk.js';
import { bootdevLingoCurriculum } from './bootdev-lingo-curriculum.js';
import { bootdevTrackIds } from '../../src/bootdev-path.js';
import { pythonDeeper } from './bootdev/python-files.js';
import { pythonIntermediate } from './bootdev/python-intermediate.js';
import { pythonProblems } from './bootdev/python-problems.js';
import { terminalDeeper } from './bootdev/terminal-files.js';
import { modelDeeper } from './bootdev/model-files.js';
import { gitDeeper } from './bootdev/git-files.js';
import { reproDeeper } from './bootdev/repro-files.js';
import { bootdevProblems } from './bootdev/problems-add.js';
import { bootdevProblems2 } from './bootdev/problems-add2.js';
import { pythonContracts } from './bootdev/contract-python.js';
import { trackContracts } from './bootdev/contract-tracks.js';
import { practicePythonA } from './bootdev/practice-python-a.js';
import { practicePythonB } from './bootdev/practice-python-b.js';
import { practiceTracksA } from './bootdev/practice-tracks-a.js';
import { practiceTracksB } from './bootdev/practice-tracks-b.js';
import { pythonRm1Lessons } from './bootdev/python-rm1.js';
import { linuxRm1Lessons } from './bootdev/linux-rm1.js';
import { gitRm1Lessons } from './bootdev/git-rm1.js';
import { modelsRm1Lessons } from './bootdev/models-rm1.js';
import { debugRm1Lessons } from './bootdev/debug-rm1.js';
import { goRm1Lessons } from './bootdev/go-rm1.js';
import { sqlRm1Lessons } from './bootdev/sql-rm1.js';
import { pythonRm1Problems } from './bootdev/problems-python-rm1.js';
import { linuxRm1Problems } from './bootdev/problems-linux-rm1.js';
import { gitRm1Problems } from './bootdev/problems-git-rm1.js';
import { modelsRm1Problems } from './bootdev/problems-models-rm1.js';
import { debugRm1Problems } from './bootdev/problems-debug-rm1.js';
import { goRm1Problems } from './bootdev/problems-go-rm1.js';
import { sqlRm1Problems } from './bootdev/problems-sql-rm1.js';
import { pythonRm1Contracts } from './bootdev/contract-python-rm1.js';
import { linuxRm1Contracts } from './bootdev/contract-linux-rm1.js';
import { gitRm1Contracts } from './bootdev/contract-git-rm1.js';
import { modelsRm1Contracts } from './bootdev/contract-models-rm1.js';
import { debugRm1Contracts } from './bootdev/contract-debug-rm1.js';
import { goRm1Contracts } from './bootdev/contract-go-rm1.js';
import { sqlRm1Contracts } from './bootdev/contract-sql-rm1.js';
import { CONCEPTS } from '../learning-graph.js';

const byId = ids => ids.map(id => {
  const all = [
    ...pythonDeeper, ...pythonIntermediate, ...terminalDeeper, ...modelDeeper, ...gitDeeper, ...reproDeeper,
    ...pythonRm1Lessons, ...linuxRm1Lessons, ...gitRm1Lessons, ...modelsRm1Lessons, ...debugRm1Lessons, ...goRm1Lessons, ...sqlRm1Lessons
  ];
  const lesson = all.find(item => item.id === id);
  if (!lesson) throw new Error(`Boot.dev Path lesson ${id} is missing from the lesson files.`);
  return lesson;
});

const lessonsByTrack = {
  'bd-python': byId(['bd-py-variables', 'bd-py-types', 'bd-py-conditionals', 'bd-py-while-until', 'bd-py-loops', 'bd-py-functions', 'bd-py-strings', 'bd-py-bug-hunt-branch', 'bd-py-lists', 'bd-py-dicts', 'bd-py-files', 'bd-py-files-missing', 'bd-py-oop-intro', 'bd-py-classes', 'bd-py-scope', 'bd-py-early-return']),
  'bd-linux': byId(['bd-linux-files', 'bd-linux-pipes', 'bd-linux-permissions', 'bd-linux-find', 'bd-linux-packages', 'bd-linux-ls', 'bd-linux-quotes']),
  'bd-git': byId(['bd-git-commit', 'bd-git-branch', 'bd-git-merge', 'bd-git-init', 'bd-git-stage', 'bd-git-message', 'bd-git-history']),
  'bd-models': byId(['bd-models-stack', 'bd-models-references', 'bd-models-bits', 'bd-models-integers', 'bd-models-floats', 'bd-models-text', 'bd-models-values', 'bd-models-memory']),
  'bd-debug': byId(['bd-debug-errors', 'bd-debug-reproduce', 'bd-debug-error-types', 'bd-debug-frames', 'bd-debug-logs', 'bd-debug-structured-logs', 'bd-debug-assertions']),
  'bd-go': byId(['bd-go-basics', 'bd-go-errors', 'bd-go-concurrency', 'bd-go-variables', 'bd-go-functions', 'bd-go-if', 'bd-go-for', 'bd-go-switch']),
  'bd-sql': byId(['bd-sql-relations', 'bd-sql-where', 'bd-sql-join', 'bd-sql-payments', 'bd-sql-indexes', 'bd-sql-constraints', 'bd-sql-crud'])
};

const tutorialOrder = bootdevLingoCurriculum.stages.flatMap(stage => stage.tracks.map(track => track.id));
const tutorialIdsFor = trackId => (lessonsByTrack[trackId] || []).map(lesson => lesson.id);
for (const trackId of tutorialOrder) {
  if (!tutorialIdsFor(trackId).length) throw new Error(`Boot.dev Path track ${trackId} lists no lessons.`);
}
for (const trackId of Object.keys(lessonsByTrack)) {
  if (!tutorialOrder.includes(trackId)) throw new Error(`Boot.dev Path track ${trackId} is in the lesson map but not in the curriculum order.`);
}

const contractById = {
  ...pythonContracts, ...trackContracts,
  ...pythonRm1Contracts, ...linuxRm1Contracts, ...gitRm1Contracts, ...modelsRm1Contracts, ...debugRm1Contracts, ...goRm1Contracts, ...sqlRm1Contracts
};
const practiceOverlay = { ...practicePythonA, ...practicePythonB, ...practiceTracksA, ...practiceTracksB };
const practiceIds = new Set(Object.values(contractById).flatMap(entry => entry.practice.map(item => item.id)));
for (const [lessonId, items] of Object.entries(practiceOverlay)) {
  if (!contractById[lessonId]) throw new Error(`Boot.dev Path practice overlay names unknown lesson ${lessonId}.`);
  if (!Array.isArray(items)) throw new Error(`Boot.dev Path practice overlay for ${lessonId} must be an array.`);
  for (const item of items) {
    if (!item?.id) throw new Error(`Boot.dev Path practice overlay for ${lessonId} has an item without an id.`);
    if (practiceIds.has(item.id)) throw new Error(`Boot.dev Path practice overlay duplicates practice id ${item.id}.`);
    practiceIds.add(item.id);
  }
}
const tutorials = [];
for (const trackId of tutorialOrder) {
  for (const lesson of lessonsByTrack[trackId]) {
    if (tutorials.some(item => item.id === lesson.id)) throw new Error(`Boot.dev Path lesson ${lesson.id} belongs to two tracks.`);
    const contract = contractById[lesson.id];
    if (!contract) throw new Error(`Boot.dev Path lesson ${lesson.id} has no 2.0 lesson contract.`);
    tutorials.push({
      ...lesson,
      conceptId: contract.conceptId,
      conceptIds: [contract.conceptId],
      prediction: { ...contract.prediction, conceptId: contract.conceptId },
      traceFixtures: contract.traceFixtures,
      practice: [...contract.practice, ...(practiceOverlay[lesson.id] || [])],
      hints: contract.hints,
      misconception: contract.misconception,
      counterexample: contract.counterexample,
      source: contract.source,
      reviewed: contract.reviewed
    });
  }
}
for (const lessonId of Object.keys(contractById)) {
  if (!tutorials.some(item => item.id === lessonId)) throw new Error(`Boot.dev Path contract ${lessonId} does not match a lesson.`);
}

const problems = [
  ...pythonProblems, ...bootdevProblems, ...bootdevProblems2,
  ...pythonRm1Problems, ...linuxRm1Problems, ...gitRm1Problems, ...modelsRm1Problems, ...debugRm1Problems, ...goRm1Problems, ...sqlRm1Problems
];
const problemIds = new Set(problems.map(problem => problem.id));
if (problemIds.size !== problems.length) throw new Error('Boot.dev Path problems have duplicate ids.');
for (const tutorial of tutorials) {
  if (!tutorial.problem || !problemIds.has(tutorial.problem)) {
    throw new Error(`Boot.dev Path lesson ${tutorial.id} needs a shipped problem.`);
  }
}

const stages = bootdevLingoCurriculum.stages.map(stage => {
  const ids = stage.tracks.flatMap(track => tutorialIdsFor(track.id));
  return {
    title: stage.title,
    summary: stage.summary,
    goal: stage.tracks.map(track => `${track.title}: ${track.summary}`).join(' '),
    tutorials: ids,
    problems: ids.map(id => tutorials.find(lesson => lesson.id === id).problem)
  };
});

// Concepts used by the lesson contracts plus the wider learning graph, so an
// exported v2 pack resolves every step, trace, practice, and prerequisite ref.
const packConcepts = CONCEPTS.map(concept => ({
  id: concept.id,
  title: concept.title,
  summary: `${concept.title}.`,
  stage: concept.stage,
  prerequisites: [...concept.prerequisites],
  languageNeutral: concept.languageNeutral,
  misconceptions: [...concept.misconceptions],
  resourceRefs: [...concept.resourceRefs]
}));

// One pack holds every new track. Learn opens a track by its first lesson;
// the stage list in bootdevLingoCurriculum keeps the track titles and order.
export const bootdevPack = defineContentPack({
  id: 'bootdev-path',
  title: 'The Boot.dev Path',
  description: 'A backend path that follows Boot.dev: Python, Linux, Git, programming models, debugging, Go, and SQL. Every lesson is a deep dive with a rule, a runnable example, a trap, a quiz, a retrieval prompt, and a tested checkpoint.',
  concepts: packConcepts,
  problems,
  tutorials,
  paths: [{
    id: 'bootdev-backend',
    title: 'The Boot.dev Path',
    summary: 'A deeper take on the Boot.dev Backend path: Python, Linux, Git, programming models, debugging, Go, and SQL.',
    language: 'python',
    level: 'beginner',
    stages
  }]
});

export const bootdevTrackLessonIds = trackId => tutorialIdsFor(trackId);

