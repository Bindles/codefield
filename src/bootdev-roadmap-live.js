// Read the shipped Boot.dev Path packs and return the roadmap for today.
// Used by the build tool and the tests, so the board and the checks read the
// same numbers as Learn.
import { bootdevTrackPacks } from '../app/content/bootdev-tracks.js';
import { bootdevTrackIds } from './bootdev-path.js';
import { bootdevRoadmap } from './bootdev-roadmap.js';

const CODE_SECTION_TYPES = new Set(['code', 'example']);

export function shippedFacts(packs = bootdevTrackPacks) {
  const byTrack = {};
  const facts = { lessons: 0, problems: 0, tests: 0, hints: 0, checkpoints: 0, runnableCode: 0, textCode: 0, textCodeTracks: [], minutes: 0, chaptersDone: 0 };
  for (const id of bootdevTrackIds()) {
    const pack = packs[id];
    const tutorials = pack?.tutorials || [];
    const problems = pack?.problems || [];
    const sections = tutorials.flatMap(tutorial => tutorial.sections || []);
    const code = sections.filter(section => CODE_SECTION_TYPES.has(section.type));
    const runnable = code.filter(section => section.runnable === true).length;
    const tests = problems.reduce((total, problem) => total + (problem.tests?.length || 0), 0);
    const hints = problems.reduce((total, problem) => total + (problem.hints?.length || 0), 0);
    const minutes = tutorials.reduce((total, tutorial) => total + (tutorial.minutes || 0), 0);
    byTrack[id] = { lessons: tutorials.length, problems: problems.length, tests, hints, runnableCode: runnable, textCode: code.length - runnable, minutes };
    facts.minutes += minutes;
    facts.lessons += tutorials.length;
    facts.problems += problems.length;
    facts.tests += tests;
    facts.hints += hints;
    facts.checkpoints += tutorials.filter(tutorial => tutorial.checkpoint).length;
    facts.runnableCode += runnable;
    facts.textCode += code.length - runnable;
    if (code.length - runnable > 0) facts.textCodeTracks.push(id);
  }
  facts.textCodeTracks.sort();
  return { byTrack, facts };
}

export function bootdevRoadmapLive(packs = bootdevTrackPacks) {
  const { byTrack, facts } = shippedFacts(packs);
  const lessonTitles = {};
  for (const id of Object.keys(packs)) lessonTitles[id] = (packs[id]?.tutorials || []).map(tutorial => tutorial.title);
  const shipped = Object.fromEntries(Object.entries(byTrack).map(([id, row]) => [id, { lessons: row.lessons, problems: row.problems }]));
  return bootdevRoadmap({ lessonTitles, shipped, facts });
}
