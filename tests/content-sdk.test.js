import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import {
  contentCurriculum,
  defineContentPack,
  defineTutorial,
  readContentPack,
  toHtml
} from '../app/content-sdk.js';
import { bundledContent, bundledCurriculum, contentPacks } from '../app/content/index.js';
import { problemIds } from '../app/content/problem-index.js';
import { curriculumIndex } from '../app/content/curriculum-index.js';
import { recallCards } from '../app/content/recall-index.js';
import { catalogDifficulty, catalogPathProblems } from '../app/catalog-summary.js';
import { contentPaths } from '../app/content/path-index.js';
import { contentPackTrackIds, hasContentPack } from '../app/content/pack-loaders.js';
import { buildRecallCards } from '../app/recall-model.js';
import { conceptKey } from '../app/learn-constellation.js';
import { concepts } from '../app/universal-concepts.js';
import { curriculum as coreCurriculum } from '../app/curriculum.js';
import { paths as originalPaths } from '../app/learning-paths-data.js';
import { extraPaths } from '../app/learning-paths-extra.js';
import { interpretedExample } from '../app/interpreted-examples.js';
import { compareValues } from '../app/judge.js';

const problem = {
  id: 'double-number',
  title: 'Double a number',
  statement: 'Return twice the input.',
  difficulty: 'Easy',
  functionName: 'double',
  params: [{ name: 'number', type: 'integer' }],
  returns: { type: 'integer' },
  tags: ['Numbers'],
  tests: [{ args: [2], expected: 4 }]
};

const tutorial = {
  id: 'first-lesson',
  title: 'First lesson',
  summary: 'One small idea.',
  objectives: ['Run a value.'],
  sections: [
    'Use `puts` to print.',
    { type: 'code', code: 'puts 2', caption: 'Prints 2.' },
    { type: 'quiz', question: 'What prints?', options: ['2', '3'], answer: 0, explain: 'The code prints 2.' }
  ],
  checkpoint: {
    prompt: 'Print 2.',
    starter: 'puts 0',
    expect: '2',
    hints: ['Use 2.'],
    solution: 'puts 2'
  },
  problem: 'double-number'
};

const path = {
  id: 'demo',
  title: 'Demo path',
  summary: 'A small path.',
  stages: [{ title: 'Start', tutorials: ['first-lesson'], problems: ['double-number'] }]
};

test('content packs validate, normalize shorthand, and compile to Learn lessons', () => {
  const pack = defineContentPack({
    id: 'demo-pack',
    title: 'Demo pack',
    problems: [problem],
    tutorials: [tutorial],
    paths: [path]
  });
  assert.equal(pack.format, 'codefield-content-pack');
  assert.equal(pack.tutorials[0].sections[0].html, '<p>Use <code>puts</code> to print.</p>');
  assert.equal(pack.tutorials[0].checkpoint.expect.value, '2');
  const curriculum = contentCurriculum(pack);
  assert.equal(curriculum.tracks[0].id, 'demo');
  assert.equal(curriculum.lessons[0].id, 'first-lesson');
  assert.equal(curriculum.lessons[0].problem, 'double-number');
  assert.equal(curriculum.lessons[0].track, 'demo');
});

test('readContentPack accepts normalized JSON and rejects other formats', () => {
  const pack = defineContentPack({
    id: 'demo-pack',
    title: 'Demo pack',
    problems: [problem],
    tutorials: [tutorial],
    paths: [path]
  });
  assert.equal(readContentPack(JSON.stringify(pack)).tutorials.length, 1);
  assert.throws(() => readContentPack({ format: 'something-else', version: 1 }), /content pack, version 1/);
  assert.throws(() => readContentPack('{not json'), /not valid JSON/);
});

test('bad references, duplicate ids, and quiz answers fail with actionable messages', () => {
  assert.throws(() => defineContentPack({
    id: 'broken',
    title: 'Broken',
    problems: [problem],
    tutorials: [tutorial],
    paths: [{ ...path, stages: [{ title: 'Start', tutorials: ['missing'] }] }]
  }), /missing tutorial "missing"/);

  assert.throws(() => defineContentPack({
    id: 'broken',
    title: 'Broken',
    problems: [problem, problem],
    tutorials: [tutorial],
    paths: [path]
  }), /Duplicate problem id/);

  assert.throws(() => defineTutorial({
    ...tutorial,
    sections: [{ type: 'quiz', question: 'Pick', options: ['one'], answer: 0 }]
  }), /at least two options/);

  assert.throws(() => defineTutorial({
    ...tutorial,
    sections: [{ type: 'quiz', question: 'Pick', options: ['one', 'two'], answer: 4 }]
  }), /quiz.answer/);
});

test('a tutorial can only belong to one path in a pack', () => {
  assert.throws(() => defineContentPack({
    id: 'broken',
    title: 'Broken',
    problems: [problem],
    tutorials: [tutorial],
    paths: [path, { ...path, id: 'second', title: 'Second', stages: [{ title: 'Again', tutorials: ['first-lesson'] }] }]
  }), /belongs to more than one path/);
});

test('shipped packs contain the language paths and the Learning to Learn path', () => {
  assert.equal(contentPacks.length, 22);
  assert.equal(bundledContent.paths.length, 23);
  assert.equal(bundledContent.tutorials.length, 313);
  assert.equal(bundledContent.problems.length, 324);
  assert.deepEqual(bundledContent.paths.map(item => item.id), ['ruby', 'ruby-mastery', 'rails', 'rust', 'rust-mastery', 'rust-deep', 'go', 'go-deep', 'learning-to-learn', 'forge-line', 'rustlings-rebuilt', 'rustlings-original', 'learning-loop-path', 'bookbot-path', 'fix-it-debug-path', 'backend-service-labs', 'bd-python', 'bd-linux', 'bd-git', 'bd-models', 'bd-debug', 'bd-go', 'bd-sql']);
  assert.deepEqual(bundledCurriculum.tracks.map(item => [item.id, item.lessonIds.length]), [['ruby', 19], ['ruby-mastery', 30], ['rails', 11], ['rust', 12], ['rust-mastery', 30], ['rust-deep', 30], ['go', 12], ['go-deep', 36], ['learning-to-learn', 10], ['forge-line', 5], ['rustlings-rebuilt', 16], ['rustlings-original', 25], ['learning-loop-path', 1], ['bookbot-path', 1], ['fix-it-debug-path', 5], ['backend-service-labs', 10], ['bd-python', 16], ['bd-linux', 7], ['bd-git', 7], ['bd-models', 8], ['bd-debug', 7], ['bd-go', 8], ['bd-sql', 7]]);
  assert.equal(bundledContent.paths[0].tutorialIds[0], 'ruby-hello');
  assert.equal(bundledContent.paths[1].tutorialIds[0], 'rm-01-repl');
  assert.equal(bundledContent.paths[2].tutorialIds[0], 'rails-request-lifecycle');
  assert.equal(bundledContent.paths[3].tutorialIds[0], 'rust-first-steps');
  assert.equal(bundledContent.paths[4].tutorialIds[0], 'rsm-01-toolchain');
  assert.equal(bundledContent.paths[5].tutorialIds[0], 'rsd-01-cargo');
  assert.equal(bundledContent.paths[6].tutorialIds[0], 'go-values');
  assert.equal(bundledContent.paths[7].tutorialIds[0], 'god-01-toolchain');
  assert.equal(bundledContent.paths[8].tutorialIds[0], 'ltl-01-loop');
  assert.equal(bundledContent.paths[9].tutorialIds[0], 'forge-line-keeper-lamp');
  assert.equal(bundledContent.paths[10].tutorialIds[0], 'rlm-01-first-contact');
  assert.equal(bundledContent.paths[11].tutorialIds[0], 'rlo-00-intro');
  assert.equal(bundledContent.paths[12].tutorialIds[0], 'py-predict-before-run');
  assert.equal(bundledContent.paths[13].tutorialIds[0], 'bookbot-guide');
  assert.equal(bundledContent.paths[14].tutorialIds[0], 'fix-off-by-one');
});

test('the v2 packs load as Learn tracks and keep their steps and trace fixtures', () => {
  const expected = [
    ['learning-loop-path', 'py-predict-before-run', ['read', 'predict', 'trace', 'explain', 'quiz'], 1],
    ['bookbot-path', 'bookbot-guide', ['read', 'predict', 'trace', 'debug', 'build', 'explain', 'quiz'], 2],
    ['fix-it-debug-path', 'fix-off-by-one', ['read', 'predict', 'trace', 'debug', 'explain', 'quiz'], 1]
  ];
  for (const [trackId, lessonId, stepTypes, fixtureCount] of expected) {
    const path = bundledContent.paths.find(item => item.id === trackId);
    assert.ok(path, trackId + ' is a shipped path');
    assert.equal(path.language, 'python');
    const tutorial = bundledContent.tutorials.find(item => item.id === lessonId);
    assert.deepEqual(tutorial.steps.map(step => step.type), stepTypes);
    assert.equal(tutorial.traceFixtures.length, fixtureCount);
    const lesson = bundledCurriculum.lessons.find(item => item.id === lessonId);
    assert.ok(lesson.sections.length > 0, lessonId + ' opens as a lesson with sections');
    assert.deepEqual(lesson.steps, tutorial.steps);
    assert.deepEqual(lesson.traceFixtures, tutorial.traceFixtures);
    assert.ok(curriculumIndex.lessons.some(item => item.id === lessonId), lessonId + ' is in the Learn sidebar index');
    assert.ok(recallCards.some(card => card.lessonId === lessonId), lessonId + ' has recall cards');
  }
  const fixIt = bundledContent.paths.find(item => item.id === 'fix-it-debug-path');
  assert.equal(fixIt.tutorialIds.length, 5);
  assert.ok(bundledContent.concepts.some(concept => concept.id === 'predict-before-run'), 'v2 concepts survive the merge');
  assert.ok(bundledContent.projects.some(project => project.id === 'bookbot'), 'v2 projects survive the merge');
  assert.ok(bundledContent.media.length > 0 && bundledContent.review.length > 0, 'v2 media and reviews survive the merge');
  for (const key of ['concepts', 'projects', 'media', 'review']) {
    const ids = bundledContent[key].map(item => item.id);
    assert.equal(new Set(ids).size, ids.length, key + ' ids stay unique after the merge');
  }
});

test('the lightweight problem index matches every shipped content problem', () => {
  assert.equal(problemIds.size, bundledContent.problems.length);
  assert.deepEqual([...problemIds].sort(), bundledContent.problems.map(problem => problem.id).sort());
});

test('the lightweight curriculum index matches the full Learn curriculum', () => {
  const full = bundledContent.paths.flatMap(path => path.tutorialIds);
  assert.deepEqual(curriculumIndex.lessons.map(lesson => lesson.id), full);
  assert.deepEqual(curriculumIndex.tracks.map(track => track.id), bundledContent.paths.map(path => path.id));
  assert.equal(curriculumIndex.lessons.length, bundledContent.tutorials.length);
  const cards = buildRecallCards(
    [...coreCurriculum.lessons, ...bundledCurriculum.lessons],
    [...coreCurriculum.tracks, ...bundledCurriculum.tracks]
  );
  assert.deepEqual(recallCards, cards);
  assert.ok(cards.some(card => card.lessonId === 'values-types'), 'core lesson cards are indexed');
  const fullById = new Map(bundledCurriculum.lessons.map(lesson => [lesson.id, lesson]));
  const learningTracks = new Set(bundledContent.paths.filter(path => path.language === 'learning').map(path => path.id));
  for (const lesson of curriculumIndex.lessons) {
    assert.ok(lesson.title && lesson.minutes > 0, lesson.id + ' keeps its sidebar metadata');
    assert.ok(lesson.summary && lesson.level, lesson.id + ' keeps summary and level');
    const expectedConcept = learningTracks.has(lesson.track) ? '' : conceptKey(fullById.get(lesson.id), concepts);
    assert.equal(lesson.concept, expectedConcept, lesson.id + ' keeps its derived concept');
  }
});

test('the generated catalog summary matches the bundled catalog', async () => {
  const catalog = JSON.parse(await readFile(new URL('../app/catalog.json', import.meta.url), 'utf8'));
  const bySlug = new Map(catalog.questions.map(question => [question.slug, question]));
  const extraSlugs = [...new Set(contentPaths.flatMap(path => path.stages.flatMap(stage => stage.slice(2))))].filter(slug => !bySlug.has(slug));
  assert.equal(Object.keys(catalogDifficulty).length, catalog.questions.length + extraSlugs.length);
  assert.equal(catalogDifficulty['forge-keeper-lamp'], 'Easy');
  const expectedSlugs = new Set([
    ...[...originalPaths, ...extraPaths].flatMap(path => path.stages.flatMap(stage => stage.slice(2))),
    ...contentPaths.flatMap(path => path.stages.flatMap(stage => stage.slice(2)))
  ]);
  assert.deepEqual(new Set(catalogPathProblems.map(([slug]) => slug)), expectedSlugs);
  const bundledBySlug = new Map(bundledContent.problems.map(item => [item.id, item]));
  for (const [slug, title, difficulty] of catalogPathProblems) {
    const question = bySlug.get(slug) || bundledBySlug.get(slug);
    assert.ok(question, slug + ' is in the catalog');
    assert.equal(title, question.title, slug + ' keeps its catalog title');
    assert.equal(difficulty, question.difficulty, slug + ' keeps its catalog difficulty');
  }
});

test('every content track has a lazy loader', () => {
  assert.equal(contentPackTrackIds.length, bundledCurriculum.tracks.length);
  for (const track of bundledCurriculum.tracks) {
    assert.ok(hasContentPack(track.id), track.id + ' has a pack loader');
  }
});

test('Ruby Mastery is a complete 40-hour course with retrieval, quizzes, checkpoints, and a problem in every mission', () => {
  const path = bundledContent.paths.find(item => item.id === 'ruby-mastery');
  assert.ok(path, 'Ruby Mastery path is registered');
  assert.equal(path.tutorialIds.length, 30);
  assert.equal(path.problemIds.length, 30);
  assert.equal(path.stages.length, 4);
  assert.equal(new Set(path.tutorialIds).size, 30);
  assert.equal(new Set(path.problemIds).size, 30);

  const track = bundledCurriculum.tracks.find(item => item.id === 'ruby-mastery');
  assert.equal(track.stages.length, 4);
  assert.deepEqual(track.stages.map(stage => stage.lessonIds.length), [9, 9, 6, 6]);
  assert.deepEqual(track.stages.map(stage => stage.problemSlugs.length), [9, 9, 6, 6]);
  assert.equal(track.stages[0].title, 'Stage 1 · First contact');

  const minutes = path.tutorialIds.reduce((total, id) => {
    const tutorial = bundledContent.tutorials.find(item => item.id === id);
    return total + tutorial.minutes;
  }, 0);
  assert.equal(minutes, 2400);

  for (const tutorialId of path.tutorialIds) {
    const tutorial = bundledContent.tutorials.find(item => item.id === tutorialId);
    const retrievalSections = tutorial.sections.filter(section => section.type === 'retrieval');
    const quizzes = tutorial.sections.filter(section => section.type === 'quiz');
    assert.equal(retrievalSections.length, 1, tutorialId + ' has one free-recall card');
    assert.ok(retrievalSections[0].prompt.length > 20, tutorialId + ' asks a real retrieval question');
    assert.ok(retrievalSections[0].answer.length > 20, tutorialId + ' has a model answer');
    assert.match(retrievalSections[0].answer, /^<p>/, tutorialId + ' answer stays normalized prose');
    assert.doesNotMatch(retrievalSections[0].answer, /&lt;p&gt;/, tutorialId + ' answer is not double-escaped');
    assert.ok(retrievalSections[0].hint.length > 0, tutorialId + ' has a retrieval hint');
    assert.ok(quizzes.length >= 2, tutorialId + ' has at least two quizzes');
    const labs = tutorial.sections.filter(section => section.type === 'lab');
    assert.equal(labs.length, 1, tutorialId + ' has one editable Book Lab');
    assert.ok(labs[0].expected.length > 0, tutorialId + ' lab has an expected result');
    assert.ok(labs[0].solution.length > 0, tutorialId + ' lab has a reference solution');
    assert.ok(labs[0].loot.length > 0, tutorialId + ' lab unlocks loot');
    assert.match(labs[0].task, /^<p>/, tutorialId + ' lab task stays normalized prose');
    assert.doesNotMatch(labs[0].task, /&lt;p&gt;/, tutorialId + ' lab task is not double-escaped');
    assert.doesNotMatch(labs[0].loot, /&lt;p&gt;/, tutorialId + ' lab loot is not double-escaped');
    assert.ok(tutorial.sections.some(section => section.type === 'callout' && section.title === '80-minute mission'), tutorialId + ' has an 80-minute agenda');
    assert.ok(tutorial.checkpoint?.solution, tutorialId + ' has a runnable checkpoint');
    assert.ok(tutorial.problem, tutorialId + ' has a graded problem');
  }
});

test('Learning to Learn is a complete evidence course with retrieval, quizzes, sources, and reflective checkpoints', () => {
  const path = bundledContent.paths.find(item => item.id === 'learning-to-learn');
  assert.ok(path, 'Learning to Learn path is registered');
  assert.equal(path.language, 'learning');
  assert.equal(path.tutorialIds.length, 10);
  assert.equal(path.problemIds.length, 0);
  assert.equal(path.stages.length, 4);
  assert.deepEqual(path.stages.map(stage => stage.tutorials.length), [3, 3, 2, 2]);
  assert.equal(new Set(path.tutorialIds).size, 10);

  const minutes = path.tutorialIds.reduce((total, id) => {
    const tutorial = bundledContent.tutorials.find(item => item.id === id);
    return total + tutorial.minutes;
  }, 0);
  assert.equal(minutes, 405);

  for (const tutorialId of path.tutorialIds) {
    const tutorial = bundledContent.tutorials.find(item => item.id === tutorialId);
    assert.ok(tutorial.objectives.length >= 3, tutorialId + ' has concrete objectives');
    const retrievalSections = tutorial.sections.filter(section => section.type === 'retrieval');
    assert.equal(retrievalSections.length, 1, tutorialId + ' has one free-recall card');
    assert.ok(retrievalSections[0].prompt.length > 20, tutorialId + ' asks a real retrieval question');
    assert.ok(retrievalSections[0].answer.length > 20, tutorialId + ' has a model answer');
    const quizzes = tutorial.sections.filter(section => section.type === 'quiz');
    assert.equal(quizzes.length, 2, tutorialId + ' has two evidence checks');
    for (const quiz of quizzes) {
      assert.ok(Number.isInteger(quiz.answer) && quiz.answer >= 0 && quiz.answer < quiz.options.length, tutorialId + ' quiz answer is valid');
      assert.ok(quiz.explain.length > 40, tutorialId + ' quiz explains the answer');
    }
    const externalLinks = tutorial.sections
      .flatMap(section => [...(section.html || '').matchAll(/href="(https:[^"]+)"/g)])
      .map(match => match[1]);
    assert.ok(new Set(externalLinks).size >= 2, tutorialId + ' cites at least two external sources');
    assert.equal(tutorial.checkpoint?.expect?.kind, 'self', tutorialId + ' has a reflective checkpoint');
    assert.ok(tutorial.checkpoint?.solution, tutorialId + ' models the reflection');
    assert.equal(tutorial.problem, null, tutorialId + ' is practice-only');
  }
});

test('retrieval sections stay a distinct open-response type and render their model answer safely', () => {
  const normalized = defineTutorial({
    ...tutorial,
    id: 'retrieval-tutorial',
    sections: [{
      type: 'retrieval',
      prompt: 'Explain the rule.',
      hint: 'Think about the receiver.',
      answer: 'Use `upcase` when you want a new string.'
    }]
  });
  const section = normalized.sections[0];
  assert.equal(section.type, 'retrieval');
  assert.equal(section.prompt, 'Explain the rule.');
  assert.equal(section.hint, 'Think about the receiver.');
  assert.equal(section.answer, '<p>Use <code>upcase</code> when you want a new string.</p>');
});

test('lab sections normalize into editable, expected-output challenges', () => {
  const normalized = defineTutorial({
    ...tutorial,
    id: 'lab-tutorial',
    sections: [{
      type: 'lab',
      title: 'Book Lab · Test it',
      task: 'Print `5`.',
      starter: 'puts 0',
      expected: '5',
      hints: ['Use 5.'],
      solution: 'puts 5',
      loot: '`puts` adds a newline.'
    }]
  });
  const lab = normalized.sections[0];
  assert.equal(lab.type, 'lab');
  assert.equal(lab.task, '<p>Print <code>5</code>.</p>');
  assert.equal(lab.expected, '5');
  assert.equal(lab.solution, 'puts 5');
  assert.equal(lab.loot, '<p><code>puts</code> adds a newline.</p>');

  const contains = defineTutorial({
    ...tutorial,
    id: 'lab-contains-tutorial',
    sections: [{
      type: 'lab',
      title: 'Book Lab · Marker',
      task: 'Make the upstream checks pass.',
      starter: 'broken',
      expected: '__PASS__',
      match: 'contains',
      hints: ['Fix the first check.'],
      solution: 'fixed'
    }]
  });
  assert.equal(contains.sections[0].match, 'contains');
  assert.equal(contains.sections[0].expected, '__PASS__');
});

test('every language path is a full staged curriculum with matching problems', () => {
  const expectedLanguages = { ruby: 'ruby', 'ruby-mastery': 'ruby', rails: 'ruby', rust: 'rust', 'rust-mastery': 'rust', 'rust-deep': 'rust', go: 'go', 'go-deep': 'go' };
  for (const [pathId, language] of Object.entries(expectedLanguages)) {
    const path = bundledContent.paths.find(item => item.id === pathId);
    assert.equal(path.language, language, pathId + ' path language');
    assert.ok(path.stages.length >= 3, pathId + ' has at least three stages');
    assert.ok(path.tutorialIds.length >= 11, pathId + ' has a full lesson sequence');
    for (const tutorialId of path.tutorialIds) {
      const tutorial = bundledContent.tutorials.find(item => item.id === tutorialId);
      assert.ok(tutorial, tutorialId + ' resolves');
      assert.ok(tutorial.objectives.length >= 2, tutorialId + ' has concrete objectives');
      assert.ok(tutorial.sections.length >= 4, tutorialId + ' has enough teaching material');
      assert.ok(tutorial.sections.some(section => section.type === 'quiz'), tutorialId + ' has a quiz');
      assert.ok(tutorial.checkpoint, tutorialId + ' has a checkpoint');
      assert.ok(tutorial.problem, tutorialId + ' has an application problem');
    }
    for (const problemId of path.problemIds) {
      const problem = bundledContent.problems.find(item => item.id === problemId);
      assert.ok(problem, problemId + ' resolves');
      if (problem.language) assert.equal(problem.language, language, problemId + ' language matches its path');
    }
  }
});

test('every shipped tutorial has a quiz and a runnable check', () => {
  for (const item of bundledContent.tutorials) {
    assert.ok(item.objectives.length > 0, item.id + ' needs objectives');
    assert.ok(item.sections.some(section => section.type === 'quiz'), item.id + ' needs a quiz');
    // A v2 debug pack (Fix-It) checks work with practice items and tests instead
    // of a checkpoint. Other tutorials still need the runnable checkpoint.
    const practice = Array.isArray(item.practice) ? item.practice : [];
    if (practice.length) {
      assert.ok(Array.isArray(item.steps) && item.steps.length > 0, item.id + ' needs steps for its practice items');
      for (const entry of practice) {
        assert.ok(entry.tests?.length > 0 || entry.answer || entry.options?.length > 0, item.id + ' practice item needs a check');
      }
    }
    if (!practice.length || item.checkpoint) {
      assert.ok(item.checkpoint?.starter, item.id + ' needs a checkpoint starter');
      assert.ok(item.checkpoint?.expect, item.id + ' needs a checkpoint expectation');
    }
    if (item.problem) {
      assert.ok(bundledContent.problems.some(candidate => candidate.id === item.problem), item.id + ' points at a missing problem');
    }
  }
});

test('the code snippet helper preserves backslashes and leaves text safe', () => {
  assert.equal(toHtml('a & b'), '<p>a &amp; b</p>');
  assert.equal(toHtml('Use `x`.\n\nThen stop.'), '<p>Use <code>x</code>.</p><p>Then stop.</p>');
});

test('every authored Ruby example runs and every checkpoint solution matches its output', async () => {
  const require = createRequire(new URL('../leetcode-extension/package.json', import.meta.url));
  const { DefaultRubyVM } = require('@ruby/wasm-wasi/dist/browser');
  const bytes = await readFile(new URL('../leetcode-extension/node_modules/@ruby/4.0-wasm-wasi/dist/ruby+stdlib.wasm', import.meta.url));
  const { vm } = await DefaultRubyVM(await WebAssembly.compile(bytes));
  const run = code => vm.eval(`require "stringio"
out = StringIO.new
$stdout = out
begin
${code}
ensure
$stdout = STDOUT
end
out.string`).toString();

  for (const tutorial of bundledContent.tutorials) {
    if (tutorial.language !== 'ruby') continue;
    for (const section of tutorial.sections) {
      if (section.type === 'lab') {
        const output = run(section.solution).trim();
        assert.equal(output, section.expected.trim(), tutorial.id + ' book lab output');
        continue;
      }
      if (section.type !== 'code' || section.runnable === false || (section.language && section.language !== 'ruby')) continue;
      assert.doesNotThrow(() => run(section.code), tutorial.id + ' code example');
    }
    const checkpoint = tutorial.checkpoint;
    if (!checkpoint) continue;
    if (checkpoint.language && checkpoint.language !== 'ruby') continue;
    const actual = run(checkpoint.solution).trim();
    if (checkpoint.expect.kind === 'output') {
      assert.equal(actual, checkpoint.expect.value.trim(), tutorial.id + ' checkpoint output');
    }
  }

  for (const problem of bundledContent.problems) {
    if (problem.language && problem.language !== 'ruby') continue;
    assert.ok(problem.solution, problem.id + ' needs a reference solution');
    const script = interpretedExample('ruby', problem.solution, {
      functionName: problem.functionName,
      params: problem.params,
      returns: problem.returns,
      tests: problem.tests
    }, { trace: false });
    const output = run(script);
    const results = output.split(/\r?\n/).filter(line => line.startsWith('__CODEFIELD_CASE__')).map(line => JSON.parse(line.slice('__CODEFIELD_CASE__'.length)));
    assert.equal(results.length, problem.tests.length, problem.id + ' returned every example');
    for (const [index, result] of results.entries()) {
      assert.ok(compareValues(result, problem.tests[index].expected, problem.returns.type), problem.id + ' example ' + (index + 1));
    }
  }
});
