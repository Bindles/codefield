// Check the evidence behind every row of QUALITY_GATES in src/bootdev-roadmap.js
// against the shipped Boot.dev Path packs.
// Usage: node tools/bootdev-quality-check.mjs
// Exit code 0 when every claim matches the data. Exit code 1 lists the claims
// that fail. Every number in the check is the number the evidence states.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { bootdevTrackList, bootdevTrackPacks, bootdevLessonChapters } from '../app/content/bootdev-tracks.js';
import { bootdevTrackIds, bootdevTrack } from '../src/bootdev-path.js';
import { contentPaths } from '../app/content/path-index.js';
import { QUALITY_GATES } from '../src/bootdev-roadmap.js';
import { predictionForLesson } from '../app/prediction-lock.js';
import { conceptsForLesson } from '../app/learning-graph.js';
import { hintLadder } from '../app/practice-hints.js';
import { hasContentPack } from '../app/content/pack-loaders.js';
import { bundledCurriculum } from '../app/content/index.js';
import { PRACTICE_KINDS } from '../sdk/learning-pack/index.js';

const root = new URL('..', import.meta.url);
const read = name => fs.readFileSync(fileURLToPath(new URL(name, root)), 'utf8');
const exists = name => fs.existsSync(fileURLToPath(new URL(name, root)));

const CODE_TYPES = new Set(['code', 'example']);
const SIX_KINDS = ['predict', 'trace', 'write', 'debug', 'explain', 'extend'];

function sorted(values) {
  return values.slice().sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
}

function countBy(list, pick) {
  const result = {};
  for (const key of sorted(list.map(item => String(pick(item))))) result[key] = (result[key] || 0) + 1;
  return result;
}

function extent(numbers) {
  return [Math.min(...numbers), Math.max(...numbers)];
}

export function qualityFacts(packs = bootdevTrackPacks) {
  const tracks = bootdevTrackIds().filter(id => packs[id]);
  const lessons = tracks.flatMap(id => packs[id].tutorials || []);
  const problems = tracks.flatMap(id => packs[id].problems || []);
  const sections = lessons.flatMap(lesson => lesson.sections || []);
  const codeSections = sections.filter(section => CODE_TYPES.has(section.type));
  const runnable = codeSections.filter(section => section.runnable === true);
  const readOnly = codeSections.filter(section => section.runnable !== true);
  // Derive the languages exercised by tests/bootdev-path.test.js from its
  // assertions, so removing a language test makes this check fail too.
  const pathTestSource = read('tests/bootdev-path.test.js');
  const testedRunnableLanguages = [];
  if (/section\.language\s*!==\s*'python'/.test(pathTestSource) && /runnableSections,\s*36/.test(pathTestSource)) testedRunnableLanguages.push('python');
  if (/section\.language\s*!==\s*'bash'\s*&&\s*section\.language\s*!==\s*'sql'/.test(pathTestSource)) testedRunnableLanguages.push('bash', 'sql');
  if (/section\.language\s*!==\s*'go'/.test(pathTestSource) && /all 16 runnable Go sections execute/.test(pathTestSource)) testedRunnableLanguages.push('go');
  const testedLanguageSet = new Set(testedRunnableLanguages);
  const ranByTest = runnable.filter(section => testedLanguageSet.has(section.language));
  const traceFixtureList = lessons
    .flatMap(lesson => (Array.isArray(lesson.traceFixtures) ? lesson.traceFixtures : []))
    .filter(fixture => fixture && typeof fixture === 'object');
  const perLesson = pick => lessons.map(pick);
  const lessonCheckpoints = lessons.filter(lesson => lesson.checkpoint);

  const presentKinds = new Set();
  if (lessons.every(lesson => lesson.problem)) presentKinds.add('write');
  const practiceItems = lessons.flatMap(lesson => lesson.practice || []).filter(item => item && item.kind);
  for (const item of practiceItems) presentKinds.add(item.kind);
  const practiceKindCounts = countBy(practiceItems, item => item.kind);
  const conceptKinds = new Map();
  for (const lesson of lessons) {
    const id = lesson.conceptId;
    if (!id) continue;
    const set = conceptKinds.get(id) || new Set();
    if (lesson.problem) set.add('write');
    for (const item of lesson.practice || []) if (item?.kind) set.add(item.kind);
    conceptKinds.set(id, set);
  }
  const practiceConcepts = conceptKinds.size;
  const conceptPracticeGaps = sorted([...conceptKinds.entries()]
    .filter(([, kinds]) => SIX_KINDS.some(kind => !kinds.has(kind)))
    .map(([id, kinds]) => `${id}:${SIX_KINDS.filter(kind => !kinds.has(kind)).join(',')}`));

  const laddersOk = problems.filter(problem => {
    const ladder = hintLadder(problem, { prompt: problem.statement });
    return ladder.levels.length === 4
      && ladder.byLevel.point.text === problem.hints[0]
      && ladder.byLevel.plan.text === problem.hints[1];
  }).length;

  // Files of checks (tests and tools) that name a Boot.dev Path track id and an
  // access check. Zero means no recorded keyboard, screen reader, or 390 px run.
  const accessFiles = [];
  for (const folder of ['tests', 'tools']) {
    for (const file of fs.readdirSync(fileURLToPath(new URL(folder, root)))) {
      if (!/\.(js|mjs)$/.test(file)) continue;
      const text = read(folder + '/' + file);
      if (!bootdevTrackList.some(id => text.includes(id))) continue;
      if (!/openBrowser/.test(text) || !/bootdevTrackLessonIds/.test(text)) continue;
      if (/screen reader|390 px|\bkeyboard\b/i.test(text)) accessFiles.push(folder + '/' + file);
    }
  }

  // A track counts only when the generated path index carries the same stages
  // as the pack, each stage title names its chapter, every lesson sits in the
  // chapter named by bootdevLessonChapters, and every lesson appears once.
  // Recorded result from tools/bootdev-access-check.mjs. A missing or stale file
  // fails the access checks instead of letting a keyword match stand in for a run.
  let accessResult = null;
  try { accessResult = JSON.parse(read('tools/bootdev-access-results.json')); } catch { accessResult = null; }
  const expectedAccessLessons = bootdevTrackList.flatMap(id => (packs[id]?.tutorials || []).map(tutorial => tutorial.id));
  const recordedPassed = Array.isArray(accessResult?.lessons)
    ? accessResult.lessons.filter(item => item && item.passed === true && typeof item.lessonId === 'string').map(item => item.lessonId)
    : [];
  const accessResultLessons = recordedPassed.length;
  const accessResultMatches = expectedAccessLessons.length === 60
    && recordedPassed.length === expectedAccessLessons.length
    && sorted(recordedPassed).join('|') === sorted(expectedAccessLessons).join('|')
    && accessResult?.passed === expectedAccessLessons.length;

  const stripStage = title => String(title || '').replace(/^Stage\s+\d+\s*·\s*/, '').trim();
  const learningPathEntries = bootdevTrackList.filter(id => {
    const path = contentPaths.find(entry => entry.id === id);
    const pack = packs[id];
    const chapters = bootdevTrack(id)?.chapterPlan || [];
    const chapterByLesson = bootdevLessonChapters[id] || {};
    const stages = pack?.paths?.[0]?.stages || [];
    if (!path || !stages.length) return false;
    if ((path.stages || []).length !== stages.length || (path.stageLessons || []).length !== stages.length) return false;
    const chapterByTitle = new Map(chapters.map((chapter, index) => [stripStage(chapter.title), index]));
    const seen = [];
    for (const [index, stage] of stages.entries()) {
      const chapterIndex = chapterByTitle.get(path.stages[index]?.[0]);
      const lessonIds = stage.tutorials || [];
      if (chapterIndex === undefined || !lessonIds.length) return false;
      if (JSON.stringify(path.stageLessons[index]) !== JSON.stringify(lessonIds)) return false;
      if (!lessonIds.every(lessonId => chapterByLesson[lessonId] === chapterIndex)) return false;
      seen.push(...lessonIds);
    }
    const packIds = (pack.tutorials || []).map(lesson => lesson.id);
    return JSON.stringify([...seen].sort()) === JSON.stringify([...packIds].sort());
  }).length;

  return {
    tracks: tracks.length,
    lessons: lessons.length,
    problems: problems.length,
    sections: sections.length,
    sectionsRange: extent(perLesson(lesson => (lesson.sections || []).length)),
    quizzesRange: extent(perLesson(lesson => (lesson.sections || []).filter(section => section.type === 'quiz').length)),
    retrievalsRange: extent(perLesson(lesson => (lesson.sections || []).filter(section => section.type === 'retrieval').length)),
    calloutsRange: extent(perLesson(lesson => (lesson.sections || []).filter(section => section.type === 'callout').length)),
    objectivesRange: extent(perLesson(lesson => (lesson.objectives || []).length)),
    minutesRange: extent(perLesson(lesson => lesson.minutes)),
    checkpoints: lessonCheckpoints.length,
    checkpointHintsRange: extent(lessonCheckpoints.map(lesson => (lesson.checkpoint.hints || []).length)),
    checkpointHints: lessonCheckpoints.reduce((total, lesson) => total + (lesson.checkpoint.hints || []).length, 0),
    lessonsWithProblem: lessons.filter(lesson => lesson.problem).length,
    uniqueProblemsLinked: new Set(lessons.map(lesson => lesson.problem).filter(Boolean)).size,
    withStarter: problems.filter(problem => typeof problem.starter === 'string' && problem.starter.trim()).length,
    withSolution: problems.filter(problem => typeof problem.solution === 'string' && problem.solution.trim()).length,
    problemHintsRange: extent(problems.map(problem => (problem.hints || []).length)),
    problemHints: problems.reduce((total, problem) => total + (problem.hints || []).length, 0),
    problemTestsRange: extent(problems.map(problem => (problem.tests || []).length)),
    problemTests: problems.reduce((total, problem) => total + (problem.tests || []).length, 0),
    codeSections: codeSections.length,
    runnable: runnable.length,
    runnableLanguages: sorted([...new Set(runnable.map(section => section.language))]),
    readOnly: readOnly.length,
    readOnlyByLanguage: countBy(readOnly, section => section.language || 'unknown'),
    readOnlyLabels: sorted(readOnly.map(section => `${section.language}:${section.label || ''}`)),
    testedRunnableLanguages: sorted(testedRunnableLanguages),
    ranByTest: ranByTest.length,
    runnableNotRun: runnable.filter(section => !ranByTest.includes(section)).length,
    readOnlyNotRun: readOnly.filter(section => !ranByTest.includes(section)).length,
    testSkipsWithoutPython: /no Python runtime found/.test(pathTestSource),
    testSkipsWithoutGo: /no Go runtime found/.test(pathTestSource),
    traceFixtureLanguages: countBy(traceFixtureList, fixture => fixture.language || 'unknown'),
    traceNativeFixtures: traceFixtureList.filter(fixture => fixture.language !== 'python').length,
    traceNativeRunners: exists('app/bootdev-runners.js')
      && read('app/bootdev-runners.js').includes('runNativeCode')
      && read('app/record-trace.js').includes('runNativeCode')
      && read('app/bootdev-runners.js').includes('runSqlScript'),
    conceptLinks: lessons.filter(lesson => lesson.conceptId || (conceptsForLesson(lesson.id) || []).length).length,
    lessonsWithSteps: lessons.filter(lesson => Array.isArray(lesson.steps) && lesson.steps.length).length,
    predictSteps: lessons.flatMap(lesson => lesson.steps || []).filter(item => item.type === 'predict').length,
    predictionFields: lessons.filter(lesson => lesson.prediction !== undefined && lesson.prediction !== null).length,
    predictionLocks: lessons.filter(lesson => predictionForLesson(lesson)).length,
    predictionLockModule: exists('app/prediction-lock.js') && read('app/learn.js').includes('prediction-lock.js'),
    traceFixtures: lessons.filter(lesson => Array.isArray(lesson.traceFixtures) && lesson.traceFixtures.length).length,
    traceFieldAccepted: read('app/content-sdk.js').includes('traceFixtures'),
    lessonsWithPractice: lessons.filter(lesson => Array.isArray(lesson.practice) && lesson.practice.length).length,
    missingPracticeKinds: PRACTICE_KINDS.filter(kind => !presentKinds.has(kind)),
    lessonsWithHintsField: lessons.filter(lesson => Array.isArray(lesson.hints) && lesson.hints.length).length,
    hintEvidenceFields: lessons.filter(lesson => Array.isArray(lesson.hints) && lesson.hints.length && lesson.hints.every(hint => hint && typeof hint.evidence === 'string' && hint.evidence.trim())).length,
    laddersOk,
    trapCalloutsRange: extent(perLesson(lesson => (lesson.sections || []).filter(section => section.type === 'callout' && /^Trap\b/.test(section.title || '')).length)),
    misconceptionFields: lessons.filter(lesson => 'misconception' in lesson || 'counterexample' in lesson).length,
    counterexampleFields: lessons.filter(lesson => typeof lesson.counterexample === 'string' && lesson.counterexample.trim()).length,
    sourceFields: lessons.filter(lesson => 'source' in lesson || 'sources' in lesson || 'sourceUrl' in lesson).length,
    sourceLinks: lessons.filter(lesson => typeof lesson.source?.url === 'string' && /^https:\/\//.test(lesson.source.url)).length,
    reviewFields: lessons.filter(lesson => 'reviewed' in lesson || 'reviewedAt' in lesson || 'reviewDate' in lesson).length,
    reviewedDated: lessons.filter(lesson => ['2026-12-20', '2026-12-21'].includes(lesson.reviewed)).length,
    reviewedDates: countBy(lessons.map(lesson => lesson.reviewed ?? 'missing'), value => value),
    traceFixtureItems: lessons.reduce((total, lesson) => total + (Array.isArray(lesson.traceFixtures) ? lesson.traceFixtures.length : 0), 0),
    practiceItems: practiceItems.length,
    practiceKindCounts,
    practiceConcepts,
    conceptPracticeGaps,
    accessFiles,
    accessResultLessons,
    accessResultMatches,
    loadedTracks: bootdevTrackList.filter(id => hasContentPack(id)).length,
    catalogTracks: bootdevTrackList.filter(id => bundledCurriculum.tracks.some(track => track.id === id)).length,
    learningPathEntries
  };
}

export function gateChecks() {
  const facts = qualityFacts();
  const evidence = Object.fromEntries(QUALITY_GATES.map(gate => [gate.id, gate.evidence || '']));
  const checks = [];
  const same = (value, expected) => JSON.stringify(value) === JSON.stringify(expected);
  const check = (id, claim, actual, expected) => checks.push({ id, claim, actual, expected, ok: same(actual, expected) });
  const mentions = (id, fragments) => {
    for (const fragment of fragments) check(id, `evidence states "${fragment}"`, evidence[id].includes(fragment), true);
  };

  // 1. Lesson structure
  check('structure', 'lessons', facts.lessons, 60);
  check('structure', 'sections per lesson', facts.sectionsRange, [10, 12]);
  check('structure', 'quizzes per lesson', facts.quizzesRange, [1, 1]);
  check('structure', 'retrieval prompts per lesson', facts.retrievalsRange, [1, 1]);
  check('structure', 'callouts per lesson', facts.calloutsRange, [5, 6]);
  check('structure', 'objectives per lesson', facts.objectivesRange, [3, 3]);
  check('structure', 'checkpoints', facts.checkpoints, 60);
  check('structure', 'checkpoint hints per checkpoint', facts.checkpointHintsRange, [2, 2]);
  check('structure', 'minutes per lesson', facts.minutesRange, [30, 45]);
  mentions('structure', ['All 60 lessons', '10–12 sections', '1 quiz', '1 retrieval prompt', '5–6 callouts', '3 objectives', 'checkpoint with 2 hints', '30–45 minutes']);

  // 2. Graded problem per lesson
  check('problem', 'lessons with a problem', facts.lessonsWithProblem, 60);
  check('problem', 'unique problems linked', facts.uniqueProblemsLinked, 60);
  check('problem', 'problems', facts.problems, 60);
  check('problem', 'problems with a starter', facts.withStarter, 60);
  check('problem', 'problems with a solution', facts.withSolution, 60);
  check('problem', 'hints per problem', facts.problemHintsRange, [2, 2]);
  check('problem', 'hints in total', facts.problemHints, 120);
  check('problem', 'tests per problem', facts.problemTestsRange, [2, 4]);
  check('problem', 'tests in total', facts.problemTests, 238);
  mentions('problem', ['60 of 60 lessons', '2 hints', '2–4 test cases', '238 in total']);

  // 3. Runnable code in every lesson
  const readOnlyLabels = ['git:Commit graph', 'git:git log', 'python:Input that fails', 'sql:Counting', 'text:Conflict markers', 'text:Traceback'];
  check('runnable-code', 'code sections', facts.codeSections, 83);
  check('runnable-code', 'runnable sections', facts.runnable, 77);
  check('runnable-code', 'languages that run', facts.runnableLanguages, ['bash', 'go', 'python', 'sql']);
  check('runnable-code', 'read-only sections', facts.readOnly, 6);
  check('runnable-code', 'read-only sections by language', facts.readOnlyByLanguage, { git: 2, python: 1, sql: 1, text: 2 });
  check('runnable-code', 'read-only sections and labels', facts.readOnlyLabels, readOnlyLabels);
  mentions('runnable-code', ['77 of 83 code sections', '36 Python', '14 bash', '11 SQL', '16 Go', 'native runners', '6 sections are read-only', '2 git example outputs', '2 text transcripts', "1 SQL 'Counting' explanation note", '1 Python example that fails on purpose']);

  // 4. Every code block runs in the validator
  check('code-gate', 'runnable languages covered by tests', facts.testedRunnableLanguages, ['bash', 'go', 'python', 'sql']);
  check('code-gate', 'runnable sections the test runs', facts.ranByTest, 77);
  check('code-gate', 'runnable sections the test does not run', facts.runnableNotRun, 0);
  check('code-gate', 'read-only sections not run', facts.readOnlyNotRun, 6);
  check('code-gate', 'read-only sections and labels', facts.readOnlyLabels, readOnlyLabels);
  check('code-gate', 'test skips when Python is missing', facts.testSkipsWithoutPython, true);
  check('code-gate', 'test skips when Go is missing', facts.testSkipsWithoutGo, true);
  mentions('code-gate', ['tests/bootdev-path.test.js', 'all 77 runnable sections', '36 Python sections', '14 shell sections', '7 Linux and 7 Git blocks', '11 SQL sections', '16 Go sections', 'Two SQL sections are checked as intentional errors', '6 documented read-only sections stay skipped', 'Python and Go tests skip only when their runtime is missing']);

  // 5. Predict before reveal
  check('predict', 'lessons with steps', facts.lessonsWithSteps, 60);
  check('predict', 'predict steps', facts.predictSteps, 60);
  check('predict', 'lessons with a prediction field', facts.predictionFields, 60);
  check('predict', 'lessons with a concept link', facts.conceptLinks, 60);
  check('predict', 'lessons that show a prediction lock', facts.predictionLocks, 60);
  check('predict', 'prediction lock shipped in Learn', facts.predictionLockModule, true);
  mentions('predict', ['All 60 lessons', 'predict step', 'explicit prediction lock', 'concept link']);

  // 6. Trace fixture for each stateful example
  check('trace', 'lessons with a trace fixture', facts.traceFixtures, 60);
  check('trace', 'trace fixtures in total', facts.traceFixtureItems, 60);
  check('trace', 'v2 pack format accepts traceFixtures', facts.traceFieldAccepted, true);
  check('trace', 'trace fixture languages', facts.traceFixtureLanguages, { bash: 7, git: 7, go: 16, python: 23, sql: 7 });
  check('trace', 'native trace fixtures', facts.traceNativeFixtures, 37);
  check('trace', 'native trace runners wired into Learn trace recording', facts.traceNativeRunners, true);
  mentions('trace', ['All 60 lessons ship a trace fixture', '60 total', 'exact output', 'native languages', '23 Python, 7 shell, 7 Git, 7 SQL, and 16 Go', 'no Python models left', 'normalized Learn loop', 'native trace runners', '34 of 34', '60-lesson automated Edge access check']);

  // 7. Six practice kinds per concept
  check('practice-mix', 'lessons with a practice item', facts.lessonsWithPractice, 60);
  check('practice-mix', 'write problems', facts.lessonsWithProblem, 60);
  check('practice-mix', 'practice concepts', facts.practiceConcepts, 21);
  check('practice-mix', 'concepts with a gap in the six kinds', facts.conceptPracticeGaps, []);
  check('practice-mix', 'quizzes per lesson', facts.quizzesRange, [1, 1]);
  check('practice-mix', 'retrieval prompts per lesson', facts.retrievalsRange, [1, 1]);
  check('practice-mix', 'non-write practice items', facts.practiceItems, 157);
  check('practice-mix', 'practice kind counts', facts.practiceKindCounts, { debug: 21, explain: 47, extend: 21, predict: 47, trace: 21 });
  check('practice-mix', 'missing practice kinds', facts.missingPracticeKinds, []);
  mentions('practice-mix', ['Every concept has all six practice kinds', '157 non-write items', '47 predict, 47 explain, 21 trace, 21 debug, 21 extend', 'across 60 lessons', 'write comes from the linked graded problem', 'tests run every debug/extend solution and starter']);

  // 8. Graduated hints that name the evidence
  check('hints', 'problem hints per problem', facts.problemHintsRange, [2, 2]);
  check('hints', 'problem hints in total', facts.problemHints, 120);
  check('hints', 'checkpoint hints per checkpoint', facts.checkpointHintsRange, [2, 2]);
  check('hints', 'checkpoint hints in total', facts.checkpointHints, 120);
  check('hints', 'lessons with the v2 hints field', facts.lessonsWithHintsField, 60);
  check('hints', 'lessons whose hints name evidence', facts.hintEvidenceFields, 60);
  check('hints', 'problems whose 2 hints become the Point and Plan levels', facts.laddersOk, 60);
  mentions('hints', ['All 60 lessons', 'v2 hints field', 'three levels', 'evidence note', 'Point and Plan', '60 problems']);

  // 9. One named misconception and counterexample
  check('misconception', 'Trap callouts per lesson', facts.trapCalloutsRange, [1, 1]);
  check('misconception', 'lessons', facts.lessons, 60);
  check('misconception', 'lessons with a structured misconception field', facts.misconceptionFields, 60);
  check('misconception', 'lessons with a counterexample field', facts.counterexampleFields, 60);
  mentions('misconception', ['All 60 lessons', 'misconception and counterexample field', 'Trap callout', 'original 60 Trap callouts remain']);

  // 10. Source link and review date per lesson
  check('sources', 'lessons with a source link', facts.sourceFields, 60);
  check('sources', 'lessons with an HTTPS source link', facts.sourceLinks, 60);
  check('sources', 'lessons with a review date', facts.reviewFields, 60);
  check('sources', 'lessons reviewed on a valid date', facts.reviewedDated, 60);
  check('sources', 'review dates split', facts.reviewedDates, { '2026-12-20': 34, '2026-12-21': 26 });
  mentions('sources', ['All 60 lessons', 'HTTPS source link', 'reviewed date', '2026-12-20 for the first 34 lessons', '2026-12-21 for the 26 new lessons']);

  // 11. Keyboard, screen reader, phone at 390 px
  check('access', 'files with a track id and an access check', facts.accessFiles.length, 1);
  check('access', 'lessons in the recorded automated access result', facts.accessResultLessons, 60);
  check('access', 'recorded access result covers every current lesson', facts.accessResultMatches, true);
  mentions('access', ['Automated Edge check', 'all 60 lessons', '390 px', 'keyboard', 'ARIA', 'human screen-reader session']);

  // 12. Find the tracks in Learn
  check('locate', 'tracks that load in Learn', facts.loadedTracks, 7);
  check('locate', 'tracks in the Learn catalog', facts.catalogTracks, 7);
  check('locate', 'learning-paths page entries for these tracks', facts.learningPathEntries, 7);
  mentions('locate', ['The 7 tracks load in the Learn catalog', '7 catalog paths in the learning-paths page', 'chapter-based stages']);

  for (const gate of QUALITY_GATES) {
    if (!checks.some(check => check.id === gate.id)) {
      checks.push({ id: gate.id, claim: 'row has checks in tools/bootdev-quality-check.mjs', actual: false, expected: true, ok: false });
    }
  }
  return { facts, checks };
}

function main() {
  const { facts, checks } = gateChecks();
  console.log('Boot.dev Path quality gate evidence check');
  console.log(`Data: ${facts.lessons} lessons, ${facts.problems} problems, ${facts.sections} sections, ${facts.codeSections} code sections (${facts.runnable} runnable, ${facts.readOnly} read-only).`);
  console.log('');
  let failed = 0;
  for (const gate of QUALITY_GATES) {
    const own = checks.filter(check => check.id === gate.id);
    const bad = own.filter(check => !check.ok);
    failed += bad.length;
    const mark = bad.length ? 'FAIL' : 'ok';
    console.log(`${gate.id.padEnd(13)} ${String(gate.status).padEnd(7)} ${mark.padEnd(4)} ${own.length - bad.length}/${own.length}  ${gate.title}`);
    for (const check of bad) {
      console.log(`   FAIL ${check.claim}: got ${JSON.stringify(check.actual)}, expected ${JSON.stringify(check.expected)}`);
    }
  }
  console.log('');
  if (failed) {
    console.log(`${failed} of ${checks.length} claims do not match the data.`);
    process.exitCode = 1;
  } else {
    console.log(`All ${checks.length} claims match the data.`);
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
