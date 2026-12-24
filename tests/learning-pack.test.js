import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  LearningPackError,
  createLearningPackDraft,
  defineLearningPack,
  exportLearningPack,
  isLearningPack,
  learningPackOutline,
  learningPackStats,
  mergeLearningPacks,
  readLearningPack,
  toSlug,
  validateLearningPack
} from '../sdk/learning-pack/index.js';
import {
  fromContentPack,
  fromProblemPack,
  readAnyLearningPack,
  toContentPack,
  toProblemPack
} from '../app/learning-pack.js';
import { contentCurriculum, defineContentPack } from '../app/content-sdk.js';
import { bundledContent, contentPacks } from '../app/content/index.js';
import { makeProblemPack } from '../app/problem-sdk.js';
import { parseContentPackDraft, STARTER_CONTENT_PACK } from '../app/content-pack-editor.js';

const examplePath = new URL('../examples/learning-packs/python-arrays.learning-pack.json', import.meta.url);
const example = JSON.parse(readFileSync(examplePath, 'utf8'));
const v2ExamplePath = new URL('../examples/learning-packs/learning-loop-2.0.learning-pack.json', import.meta.url);
const v2Example = JSON.parse(readFileSync(v2ExamplePath, 'utf8'));
const bookbotExample = JSON.parse(readFileSync(new URL('../examples/learning-packs/bookbot.learning-pack.json', import.meta.url), 'utf8'));
const fixItExample = JSON.parse(readFileSync(new URL('../examples/learning-packs/fix-it-pack.learning-pack.json', import.meta.url), 'utf8'));
const clone = value => JSON.parse(JSON.stringify(value));

function v2Issues(mutator) {
  const draft = clone(v2Example);
  mutator(draft);
  const result = validateLearningPack(draft);
  assert.equal(result.ok, false, 'expected the mutated v2 pack to fail');
  return result.issues;
}

function minimalProblem(overrides = {}) {
  return {
    id: 'double-number',
    title: 'Double a number',
    statement: 'Return twice the input.',
    difficulty: 'Easy',
    functionName: 'double',
    params: [{ name: 'number', type: 'integer' }],
    returns: { type: 'integer' },
    tags: ['Numbers'],
    tests: [{ args: [2], expected: 4 }],
    ...overrides
  };
}

function minimalTutorial(overrides = {}) {
  return {
    id: 'first-lesson',
    title: 'First lesson',
    summary: 'One small idea.',
    objectives: ['Run one value.'],
    sections: ['Use `print` to show a value.'],
    checkpoint: false,
    ...overrides
  };
}

function minimalPack(overrides = {}) {
  return {
    id: 'mini-pack',
    title: 'Mini pack',
    tutorials: [minimalTutorial()],
    problems: [minimalProblem()],
    paths: [],
    ...overrides
  };
}

test('the example pack validates, normalizes, and round-trips through JSON', () => {
  const pack = readLearningPack(example);
  assert.equal(pack.format, 'open-learning-pack');
  assert.equal(pack.version, 1);
  assert.equal(pack.id, 'python-arrays');
  assert.equal(pack.tutorials.length, 2);
  assert.equal(pack.problems.length, 3);
  assert.equal(pack.problemSets.length, 2);
  assert.equal(pack.glossary.length, 3);
  assert.equal(pack.paths[0].stages.length, 2);
  assert.deepEqual(pack.paths[0].problemIds, ['py-index-of', 'py-running-sum', 'py-max-subarray']);
  assert.equal(pack.tutorials[0].sections[1].type, 'code');
  assert.equal(pack.tutorials[0].sections[4].answer.startsWith('A list of length'), true);
  assert.equal(pack.tutorials[0].sections[5].type, 'lab');
  assert.equal(pack.tutorials[0].sections[5].task, 'Print the first element when the list is not empty, otherwise print `empty`.');

  const stats = learningPackStats(pack);
  assert.deepEqual(stats.languages, ['python']);
  assert.equal(stats.minutes, 55);
  assert.equal(stats.tests, 18);
  assert.equal(stats.problemSets, 2);

  const roundTrip = readLearningPack(exportLearningPack(pack));
  assert.deepEqual(roundTrip, pack);
});

test('tutorial sections normalize text, letter answers, retrieval, and labs', () => {
  const pack = defineLearningPack({
    id: 'sections-pack',
    title: 'Sections',
    tutorials: [minimalTutorial({
      sections: [
        { type: 'prose', text: 'First `value`.' },
        { type: 'code', code: 'print(2)', caption: 'Prints 2.' },
        { type: 'quiz', question: 'Pick two.', options: ['one', 'two'], answer: 'B', explain: 'Two is correct.' },
        { type: 'retrieval', prompt: 'Why?', hint: 'Think.', answer: 'Because `2` is printed.' },
        { type: 'lab', title: 'Lab', task: 'Print 5.', starter: 'print(0)', expected: '5', hints: ['Use 5.'], solution: 'print(5)' }
      ]
    })],
    problems: [minimalProblem()]
  });
  const sections = pack.tutorials[0].sections;
  assert.equal(sections[0].text, 'First `value`.');
  assert.equal(sections[1].language, 'ruby');
  assert.equal(sections[1].runnable, true);
  assert.equal(sections[2].answer, 1);
  assert.equal(sections[3].answer, 'Because `2` is printed.');
  assert.equal(sections[4].task, 'Print 5.');
  assert.equal(sections[4].loot, 'You cleared it. Explain the key line before moving on.');
  assert.equal(sections[4].expected, '5');
});

test('quiz options keep case-distinct choices and reject exact duplicates', () => {
  const pack = defineLearningPack({
    id: 'quiz-pack',
    title: 'Quiz pack',
    tutorials: [minimalTutorial({
      sections: [{ type: 'quiz', question: 'Which is the literal?', options: ['True', 'true'], answer: 0 }]
    })],
    problems: [minimalProblem()]
  });
  assert.deepEqual(pack.tutorials[0].sections[0].options, ['True', 'true']);
  assert.equal(pack.tutorials[0].sections[0].answer, 0);

  const duplicate = validateLearningPack({
    id: 'quiz-pack',
    title: 'Quiz pack',
    tutorials: [minimalTutorial({
      sections: [{ type: 'quiz', question: 'Pick one.', options: ['A', 'A'], answer: 0 }]
    })],
    problems: [minimalProblem()]
  });
  assert.equal(duplicate.ok, false);
  assert.ok(duplicate.issues.some(issue => /duplicates option/.test(issue.message)));
});

test('an empty problem language stays empty and export is idempotent', () => {
  const pack = defineLearningPack({
    id: 'language-pack',
    title: 'Language pack',
    language: 'python',
    tutorials: [minimalTutorial()],
    problems: [minimalProblem({ language: undefined })]
  });
  assert.equal(pack.problems[0].language, '');
  const roundTrip = readLearningPack(exportLearningPack(pack));
  assert.equal(roundTrip.problems[0].language, '');
  assert.deepEqual(roundTrip, pack);
});

test('path problem ids include problems linked from their tutorials', () => {
  const pack = defineLearningPack({
    id: 'tutorial-problem-path',
    title: 'Tutorial problem path',
    tutorials: [minimalTutorial({ problems: ['double-number'] })],
    problems: [minimalProblem()],
    paths: [{
      id: 'path',
      title: 'Path',
      stages: [{ title: 'Stage', tutorials: ['first-lesson'], problems: [], problemSets: [] }]
    }]
  });
  assert.deepEqual(pack.paths[0].problemIds, ['double-number']);
});

test('problems keep examples, constraints, follow-ups, hidden tests, and language solutions', () => {
  const pack = defineLearningPack({
    id: 'problem-pack',
    title: 'Problem pack',
    tutorials: [],
    problems: [minimalProblem({
      language: 'python',
      examples: [{ input: 'number = 2', output: '4', explanation: 'Twice two.' }],
      constraints: ['-1000 <= number <= 1000'],
      hints: ['Multiply by two.'],
      followUps: ['What if the number is a float?'],
      explanation: 'Multiplication distributes over addition.',
      solutions: { python: 'def double(number):\n    return number * 2\n' },
      tests: [
        { args: [2], expected: 4 },
        { args: [-3], expected: -6, hidden: true, name: 'negative' }
      ]
    })],
    problemSets: [{
      id: 'warmup',
      title: 'Warm-up',
      problemIds: ['double-number'],
      timeLimitMinutes: 15,
      passingScore: 70
    }]
  });
  const problem = pack.problems[0];
  assert.equal(problem.difficulty, 'Easy');
  assert.equal(problem.language, 'python');
  assert.equal(problem.examples[0].explanation, 'Twice two.');
  assert.deepEqual(problem.constraints, ['-1000 <= number <= 1000']);
  assert.equal(problem.tests[1].hidden, true);
  assert.equal(problem.tests[1].name, 'negative');
  assert.equal(problem.solutions.python, 'def double(number):\n    return number * 2\n');
  assert.equal(pack.problemSets[0].passingScore, 70);
});

test('bad references, duplicate ids, quizzes, and test arity report useful paths', () => {
  const bad = {
    id: 'broken-pack',
    title: 'Broken pack',
    tutorials: [minimalTutorial({
      id: 'lesson',
      problems: ['missing-problem'],
      prerequisites: ['missing-tutorial'],
      sections: [
        'A paragraph.',
        { type: 'quiz', question: 'Pick', options: ['one', 'two'], answer: 9 }
      ]
    })],
    problems: [minimalProblem({
      id: 'lesson',
      tests: [{ args: [1, 2], expected: 2 }]
    })],
    problemSets: [{ id: 'set', title: 'Set', problemIds: ['missing-set-problem'] }],
    paths: [{
      id: 'path',
      title: 'Path',
      stages: [{ title: 'Stage', tutorials: ['missing-path-tutorial'], problems: [], problemSets: ['missing-set'] }]
    }]
  };
  const result = validateLearningPack(bad);
  assert.equal(result.ok, false);
  assert.ok(result.issues.length >= 6);
  const paths = result.issues.map(issue => issue.path);
  assert.ok(paths.includes('tutorials[0].problems[0]'));
  assert.ok(paths.includes('tutorials[0].prerequisites[0]'));
  assert.ok(paths.includes('tutorials[0].sections[1].answer'));
  assert.ok(paths.includes('problems[0].tests[0].args'));
  assert.ok(paths.includes('problemSets[0].problemIds[0]'));
  assert.ok(paths.some(path => path.startsWith('paths[0].stages')));
  assert.ok(result.issues.some(issue => /duplicates problem id/.test(issue.message)));
});

test('non-JSON test values, duplicate parameters, and text/html ambiguity fail closed', () => {
  const result = validateLearningPack({
    id: 'json-pack',
    title: 'JSON pack',
    tutorials: [minimalTutorial({
      sections: [{ type: 'prose', text: 'One', html: '<p>Two</p>' }]
    })],
    problems: [minimalProblem({
      params: [{ name: 'value', type: 'integer' }, { name: 'value', type: 'integer' }],
      tests: [{ args: [1], expected: () => 1 }]
    })]
  });
  assert.equal(result.ok, false);
  const messages = result.issues.map(issue => `${issue.path}: ${issue.message}`);
  assert.ok(messages.some(message => /either text or html/.test(message)));
  assert.ok(messages.some(message => /duplicates parameter/.test(message)));
  assert.ok(messages.some(message => /JSON-serializable/.test(message)));
});

test('a pack with paths cannot leave a tutorial outside every path', () => {
  const result = validateLearningPack({
    id: 'orphan-pack',
    title: 'Orphan pack',
    tutorials: [minimalTutorial()],
    problems: [minimalProblem()],
    paths: [{
      id: 'practice-only',
      title: 'Practice only',
      stages: [{ title: 'Practice', tutorials: [], problems: ['double-number'], problemSets: [] }]
    }]
  });
  assert.equal(result.ok, false);
  assert.ok(result.issues.some(issue => /is not in any path/.test(issue.message)));
});

test('glossary see-also errors use an indexed path', () => {
  const result = validateLearningPack({
    id: 'glossary-path',
    title: 'Glossary path',
    tutorials: [],
    problems: [],
    glossary: [{ term: 'index', definition: 'A position in a sequence.', seeAlso: ['missing'] }]
  });
  assert.equal(result.ok, false);
  assert.ok(result.issues.some(issue => issue.path === 'glossary[0].seeAlso[0]'));
});

test('prerequisite cycles are rejected instead of becoming an infinite path', () => {
  const result = validateLearningPack({
    id: 'cycle-pack',
    title: 'Cycle pack',
    tutorials: [
      minimalTutorial({ id: 'a', prerequisites: ['b'] }),
      minimalTutorial({ id: 'b', prerequisites: ['a'] })
    ],
    problems: [minimalProblem()]
  });
  assert.equal(result.ok, false);
  assert.ok(result.issues.some(issue => /creates a cycle/.test(issue.message)));
});

test('the Codefield adapter converts a universal pack into a usable Learn curriculum and back', () => {
  const universal = readLearningPack(example);
  const content = toContentPack(universal);
  assert.equal(content.format, 'codefield-content-pack');
  assert.equal(content.version, 1);
  assert.equal(content.problems.length, 3);
  assert.equal(content.tutorials.length, 2);
  assert.equal(
    content.tutorials[0].sections[0].html,
    '<p>A list is ordered. The index is the distance from the front, so <code>values[0]</code> is the first element. When an index is not a valid position, Python raises <code>IndexError</code> instead of returning a default.</p>'
  );
  assert.equal(content.paths[0].stages[0].problems.length, 2);
  assert.equal(content.paths[0].stages[1].problems.length, 3);

  const curriculum = contentCurriculum(content);
  assert.equal(curriculum.tracks[0].id, 'py-arrays');
  assert.deepEqual(curriculum.tracks[0].stages.map(stage => stage.problemSlugs.length), [2, 3]);
  assert.deepEqual(curriculum.lessons.map(lesson => lesson.id), ['py-array-basics', 'py-array-invariants']);

  const back = fromContentPack(content);
  assert.equal(back.tutorials.length, 2);
  assert.equal(back.problems.length, 3);
  assert.equal(back.problemSets.length, 2);
  assert.deepEqual(back.paths[0].problemIds, ['py-index-of', 'py-running-sum', 'py-max-subarray']);
});

test('the Codefield adapter keeps v2 steps, trace fixtures, and pack-level 2.0 data', () => {
  for (const [id, draft] of [['learning-loop-v2', v2Example], ['bookbot', bookbotExample], ['fix-it-pack', fixItExample]]) {
    const original = readLearningPack(draft);
    const content = toContentPack(original);
    assert.equal(content.tutorials.length, original.tutorials.length, id + ' keeps its tutorials');
    for (const [index, tutorial] of original.tutorials.entries()) {
      const native = content.tutorials[index];
      assert.deepEqual(native.steps, tutorial.steps, id + ' keeps steps for ' + tutorial.id);
      assert.deepEqual(native.traceFixtures, tutorial.traceFixtures, id + ' keeps trace fixtures for ' + tutorial.id);
      assert.deepEqual(native.practice || [], tutorial.practice, id + ' keeps practice for ' + tutorial.id);
      assert.deepEqual(native.hints || [], tutorial.hints, id + ' keeps hints for ' + tutorial.id);
      assert.deepEqual(native.conceptIds || [], tutorial.conceptIds, id + ' keeps concept ids for ' + tutorial.id);
    }
    assert.deepEqual(content.concepts || [], original.concepts, id + ' keeps concepts');
    assert.deepEqual(content.projects || [], original.projects, id + ' keeps projects');
    assert.deepEqual(content.media || [], original.media, id + ' keeps media');
    assert.deepEqual(content.review || [], original.review, id + ' keeps reviews');

    const back = fromContentPack(content);
    assert.deepEqual(back.tutorials[0].steps, original.tutorials[0].steps, id + ' round-trips steps');
    assert.deepEqual(back.tutorials[0].traceFixtures, original.tutorials[0].traceFixtures, id + ' round-trips trace fixtures');
    assert.deepEqual(back.tutorials[0].practice, original.tutorials[0].practice, id + ' round-trips practice');
    assert.deepEqual(back.tutorials[0].hints, original.tutorials[0].hints, id + ' round-trips hints');
    assert.deepEqual(back.tutorials[0].variants, original.tutorials[0].variants, id + ' round-trips variants');
    assert.deepEqual(back.tutorials[0].prerequisites, original.tutorials[0].prerequisites, id + ' round-trips prerequisites');
    assert.deepEqual(back.concepts, original.concepts, id + ' round-trips concepts');
    assert.deepEqual(back.projects, original.projects, id + ' round-trips projects');
    assert.deepEqual(back.media, original.media, id + ' round-trips media');
    assert.deepEqual(back.review, original.review, id + ' round-trips reviews');
  }
  const v1Native = toContentPack(readLearningPack(example));
  for (const key of ['steps', 'traceFixtures', 'practice', 'hints', 'conceptIds', 'prerequisites', 'variants']) {
    assert.equal(Object.hasOwn(v1Native.tutorials[0], key), false, 'v1 native tutorial has no ' + key);
  }
  for (const key of ['concepts', 'projects', 'media', 'review']) {
    assert.equal(Object.hasOwn(v1Native, key), false, 'v1 native pack has no ' + key);
  }
});

test('the merged Learn catalog keeps one entry per v2 id and converts back to a v2 pack', () => {
  for (const key of ['concepts', 'projects', 'media', 'review']) {
    const ids = (bundledContent[key] || []).map(item => item.id);
    assert.equal(new Set(ids).size, ids.length, key + ' ids are unique in the merged catalog');
  }
  assert.equal(bundledContent.projects.length, 1);
  assert.equal(bundledContent.concepts.length, 51);
  const back = fromContentPack(bundledContent);
  assert.equal(back.tutorials.length, bundledContent.tutorials.length);
  assert.equal(back.concepts.length, bundledContent.concepts.length);
  assert.equal(back.projects.length, 1);
  const bookbotLesson = back.tutorials.find(tutorial => tutorial.id === 'bookbot-guide');
  assert.equal(bookbotLesson.steps.length, 7);
  assert.equal(bookbotLesson.traceFixtures.length, 2);
  assert.equal(bookbotLesson.practice.length, 5);
});

test('the Content Pack Maker accepts a universal pack and the legacy starter still works', () => {
  const content = toContentPack(readLearningPack(example));
  const parsedLegacy = parseContentPackDraft(JSON.stringify(content));
  assert.equal(parsedLegacy.tutorials.length, 2);

  const parsedUniversal = parseContentPackDraft(JSON.stringify(example));
  assert.equal(parsedUniversal.format, 'codefield-content-pack');
  assert.equal(parsedUniversal.paths[0].id, 'py-arrays');
  assert.equal(parsedUniversal.tutorials[0].problem, 'py-index-of');

  const rawUniversal = clone(example);
  delete rawUniversal.format;
  delete rawUniversal.version;
  const parsedRaw = parseContentPackDraft(JSON.stringify(rawUniversal));
  assert.equal(parsedRaw.tutorials.length, 2);

  const starter = parseContentPackDraft(JSON.stringify(STARTER_CONTENT_PACK));
  assert.equal(starter.paths[0].id, 'mini');
});

test('a native content stage with duplicate problems still imports as one set', () => {
  const content = defineContentPack({
    id: 'duplicate-stage-pack',
    title: 'Duplicate stage pack',
    problems: [minimalProblem()],
    tutorials: [minimalTutorial({ problem: 'double-number' })],
    paths: [{
      id: 'duplicate-stage',
      title: 'Duplicate stage',
      summary: 'A path with a repeated problem id.',
      stages: [{ title: 'Stage', tutorials: ['first-lesson'], problems: ['double-number', 'double-number'] }]
    }]
  });
  const universal = fromContentPack(content);
  assert.deepEqual(universal.problemSets[0].problemIds, ['double-number']);
  const back = toContentPack(universal);
  assert.deepEqual(back.paths[0].stages[0].problems, ['double-number']);
});

test('practice-only paths stay out of the native content pack instead of crashing it', () => {
  const pack = defineLearningPack({
    id: 'practice-only',
    title: 'Practice only',
    tutorials: [],
    problems: [minimalProblem()],
    problemSets: [{ id: 'set', title: 'Set', problemIds: ['double-number'] }],
    paths: [{
      id: 'practice-path',
      title: 'Practice path',
      stages: [{ title: 'Practice', tutorials: [], problems: ['double-number'], problemSets: ['set'] }]
    }]
  });
  assert.throws(() => toContentPack(pack), /needs at least one tutorial/);
  assert.equal(toProblemPack(pack).problems.length, 1);

  const withTutorial = defineLearningPack({
    id: 'mixed-paths',
    title: 'Mixed paths',
    tutorials: [minimalTutorial()],
    problems: [minimalProblem()],
    paths: [
      {
        id: 'lesson-path',
        title: 'Lesson path',
        stages: [{ title: 'Lesson', tutorials: ['first-lesson'], problems: [], problemSets: [] }]
      },
      {
        id: 'practice-path',
        title: 'Practice path',
        stages: [{ title: 'Practice', tutorials: [], problems: ['double-number'], problemSets: [] }]
      }
    ]
  });
  const content = toContentPack(withTutorial);
  assert.deepEqual(content.paths.map(path => path.id), ['lesson-path']);
  assert.equal(content.problems.length, 1);
});

test('every shipped content pack preserves its stage problem lists through the adapter', () => {
  for (const source of contentPacks) {
    const universal = fromContentPack(source);
    const back = toContentPack(universal);
    const expected = source.paths.map(path => path.stages.map(stage => stage.problems));
    const actual = back.paths.map(path => path.stages.map(stage => stage.problems));
    assert.deepEqual(actual, expected, source.id);
  }
});

test('adapter-generated ids and titles stay inside the format limits', () => {
  const longPath = 'a'.repeat(80);
  const longProblem = 'b'.repeat(80);
  const content = defineContentPack({
    id: longPath,
    title: 'Long ids',
    problems: [minimalProblem({ id: longProblem })],
    tutorials: [minimalTutorial({ id: 'long-tutorial', problem: longProblem })],
    paths: [{
      id: longPath,
      title: 'Long path',
      summary: 'A path with maximum-length ids.',
      stages: [{ title: 'Stage', tutorials: ['long-tutorial'], problems: [longProblem] }]
    }]
  });
  const universal = fromContentPack(content);
  assert.ok(universal.problemSets[0].id.length <= 80);
  const back = toContentPack(universal);
  assert.ok(back.paths[0].id.length <= 80);

  const longTitle = 'T'.repeat(200);
  const problemPack = makeProblemPack([minimalProblem()], { title: longTitle });
  const fromProblems = fromProblemPack(problemPack);
  assert.ok(fromProblems.problemSets[0].title.length <= 200);
  assert.ok(fromProblems.problemSets[0].id.length <= 80);

  const longPack = defineLearningPack({
    id: 'c'.repeat(80),
    title: 'Long pack',
    tutorials: [minimalTutorial()],
    problems: [minimalProblem()]
  });
  const synthesized = toContentPack(longPack);
  assert.ok(synthesized.paths[0].id.length <= 80);
  assert.equal(fromContentPack(synthesized).paths.length, 1);
});

test('native packs outside universal limits get a contextual adapter error', () => {
  const content = defineContentPack({
    id: 'a'.repeat(100),
    title: 'Long native id',
    problems: [minimalProblem()],
    tutorials: [minimalTutorial()],
    paths: [{
      id: 'long-native-path',
      title: 'Long native path',
      summary: 'A native pack with an id outside the universal limit.',
      stages: [{ title: 'Stage', tutorials: ['first-lesson'], problems: ['double-number'] }]
    }]
  });
  assert.throws(
    () => fromContentPack(content),
    /cannot be represented as an Open Learning Pack.*Shorten ids to 80 characters/s
  );

  const problemPack = makeProblemPack([minimalProblem({ id: 'b'.repeat(100) })], { title: 'Long native problem' });
  assert.throws(
    () => fromProblemPack(problemPack),
    /cannot be represented as an Open Learning Pack.*Shorten ids to 80 characters/s
  );
});

test('legacy problem packs become a one-set practice pack and convert back', () => {
  const pack = makeProblemPack([minimalProblem()], { title: 'Warm-ups', description: 'Small problems.' });
  const universal = readAnyLearningPack(pack);
  assert.equal(universal.tutorials.length, 0);
  assert.equal(universal.paths.length, 0);
  assert.equal(universal.problems.length, 1);
  assert.equal(universal.problemSets.length, 1);
  assert.deepEqual(universal.problemSets[0].problemIds, ['double-number']);

  const back = toProblemPack(universal);
  assert.equal(back.format, 'codefield-problem-pack');
  assert.equal(back.title, 'Warm-ups');
  assert.equal(back.problems[0].id, 'double-number');

  const direct = fromProblemPack(pack);
  assert.equal(direct.problemSets.length, 1);
});

test('readAnyLearningPack reports a version mismatch as a version issue', () => {
  assert.throws(
    () => readAnyLearningPack({ ...example, version: 3 }),
    error => error instanceof LearningPackError && error.issues.some(issue => issue.path === 'version')
  );
  assert.throws(
    () => readLearningPack({ ...example, version: 3 }),
    error => error instanceof LearningPackError && error.issues.some(issue => issue.path === 'version')
  );
});

test('readAnyLearningPack accepts legacy content packs and rejects unknown formats', () => {
  const content = toContentPack(readLearningPack(example));
  const universal = readAnyLearningPack(JSON.stringify(content));
  assert.equal(universal.id, 'python-arrays');
  assert.equal(universal.tutorials.length, 2);
  assert.throws(
    () => readAnyLearningPack({ format: 'something-else', version: 1 }),
    /unsupported pack format/
  );
});

test('merge rejects duplicate ids and combines disjoint packs', () => {
  const first = defineLearningPack(minimalPack({ id: 'first-pack', title: 'First' }));
  const second = defineLearningPack(minimalPack({
    id: 'second-pack',
    title: 'Second',
    tutorials: [minimalTutorial({ id: 'second-lesson' })],
    problems: [minimalProblem({ id: 'second-problem' })]
  }));
  const merged = mergeLearningPacks([first, second], { id: 'combined', title: 'Combined' });
  assert.equal(merged.tutorials.length, 2);
  assert.equal(merged.problems.length, 2);
  assert.equal(merged.id, 'combined');

  assert.throws(() => mergeLearningPacks([first, first]), /duplicates tutorial id/);
});

test('drafts, slugs, outline, and readable errors are available to authoring tools', () => {
  const draft = createLearningPackDraft({ title: 'A New Pack', language: 'python' });
  assert.equal(draft.id, 'a-new-pack');
  assert.equal(draft.format, 'open-learning-pack');
  assert.throws(() => defineLearningPack(draft), /needs at least one tutorial/);

  assert.equal(toSlug('Hello, World!'), 'hello-world');
  assert.equal(toSlug('3D arrays'), 'item-3d-arrays');
  assert.match(toSlug(''), /^item-/);
  assert.match(toSlug('', 'Bad Fallback'), /^item-bad-fallback$/);
  assert.throws(() => createLearningPackDraft({ title: 'Bad language', language: 'C++' }), /language must be a lowercase/);

  const outline = learningPackOutline(readLearningPack(example));
  assert.equal(outline.paths[0].stages[0].tutorials[0].id, 'py-array-basics');
  assert.equal(outline.paths[0].stages[0].problemSets[0].problems, 2);

  try {
    defineLearningPack({ id: 'bad pack', title: '' });
    assert.fail('expected a LearningPackError');
  } catch (error) {
    assert.ok(error instanceof LearningPackError);
    assert.ok(error.issues.length >= 2);
    assert.match(error.message, /id: must be a lowercase slug/);
  }
});

test('the CLI help flag exits successfully and prints usage', () => {
  const cli = fileURLToPath(new URL('../tools/learning-pack.js', import.meta.url));
  const output = execFileSync(process.execPath, [cli, '--help'], { encoding: 'utf8' });
  assert.match(output, /Usage:/);
  assert.match(output, /open-learning-pack/);
});

test('the CLI validates a real pack file', () => {
  const cli = fileURLToPath(new URL('../tools/learning-pack.js', import.meta.url));
  const output = execFileSync(process.execPath, [cli, 'validate', fileURLToPath(examplePath)], { encoding: 'utf8' });
  assert.match(output, /Python Arrays/);
  assert.match(output, /18 tests/);
});

test('the JSON Schema is valid JSON and describes the six section types', () => {
  const schema = JSON.parse(readFileSync(new URL('../sdk/learning-pack/learning-pack.schema.json', import.meta.url), 'utf8'));
  assert.equal(schema.properties.format.const, 'open-learning-pack');
  assert.equal(schema.$defs.section.oneOf.length, 6);
  assert.equal(schema.$defs.problem.required.includes('tests'), true);
  assert.equal(schema.$defs.path.required.includes('stages'), true);
  for (const section of ['prose', 'callout']) {
    assert.equal(schema.$defs[section].oneOf.length, 2);
    assert.equal(schema.$defs[section].oneOf.every(branch => branch.not?.required?.length === 1), true);
  }
});

test('the v2 reference pack validates, preserves every field, and reports v2 stats', () => {
  const pack = readLearningPack(v2Example);
  assert.equal(pack.version, 2);
  assert.equal(pack.id, 'learning-loop-v2');
  assert.equal(pack.concepts.length, 2);
  assert.equal(pack.concepts[0].id, 'predict-before-run');
  assert.equal(pack.concepts[1].prerequisites[0], 'predict-before-run');
  assert.equal(pack.tutorials.length, 1);
  assert.equal(pack.tutorials[0].conceptIds[0], 'predict-before-run');
  assert.deepEqual(pack.tutorials[0].steps.map(step => step.type), ['read', 'predict', 'trace', 'explain', 'quiz']);
  assert.equal(pack.tutorials[0].traceFixtures.length, 1);
  assert.equal(pack.tutorials[0].traceFixtures[0].expected.output, '6');
  assert.equal(pack.tutorials[0].traceFixtures[0].expected.minSteps, 5);
  assert.equal(pack.tutorials[0].practice.length, 3);
  assert.equal(pack.tutorials[0].hints.length, 3);
  assert.equal(pack.tutorials[0].variants.length, 1);
  assert.equal(pack.tutorials[0].variants[0].language, 'javascript');
  assert.equal(pack.projects.length, 1);
  assert.equal(pack.projects[0].id, 'bookbot');
  assert.equal(pack.projects[0].milestones.length, 3);
  assert.equal(pack.projects[0].milestones[0].tests[0].name, 'reads sample book');
  assert.equal(pack.projects[0].tests[1].hidden, true);
  assert.equal(pack.projects[0].artifact.type, 'cli');
  assert.equal(pack.media.length, 2);
  assert.equal(pack.media[0].type, 'narration');
  assert.equal(pack.media[0].transcript.startsWith('First predict'), true);
  assert.equal(pack.media[1].alt.startsWith('A loop passes'), true);
  assert.equal(pack.review.length, 2);
  assert.equal(pack.review[0].kind, 'quiz');
  assert.equal(pack.review[0].answer, 1);
  assert.equal(pack.review[1].kind, 'explain');
  assert.equal(pack.review[1].answer.startsWith('The loop adds'), true);

  const roundTrip = readLearningPack(exportLearningPack(pack));
  assert.deepEqual(roundTrip, pack);

  const stats = learningPackStats(pack);
  assert.equal(stats.version, undefined);
  assert.equal(stats.concepts, 2);
  assert.equal(stats.projects, 1);
  assert.equal(stats.traceFixtures, 1);
  assert.equal(stats.practice, 3);
  assert.equal(stats.reviews, 2);
  assert.equal(stats.tutorials, 1);
  assert.equal(stats.minutes, 10);
});

test('the v2 reference pack fixture runs in the host Python runtime and prints expected output', t => {
  const pack = readLearningPack(v2Example);
  const fixture = pack.tutorials[0].traceFixtures[0];
  const candidates = process.platform === 'win32' ? ['python', 'py', 'python3'] : ['python3', 'python'];
  let python = '';
  for (const candidate of candidates) {
    const probe = spawnSync(candidate, ['--version'], {encoding: 'utf8'});
    if (!probe.error && probe.status === 0) { python = candidate; break; }
  }
  if (!python) {
    t.skip('No Python runtime is available; the fixture was not executed');
    return;
  }
  const run = spawnSync(python, ['-c', fixture.code], {encoding: 'utf8'});
  assert.equal(run.status, 0, run.stderr || 'python exited with an error');
  assert.equal(run.stdout.trim(), fixture.expected.output.trim());
});

test('v1 packs keep version 1, new drafts default to version 2, and versions outside 1 and 2 fail', () => {
  const v1 = readLearningPack(example);
  assert.equal(v1.version, 1);
  assert.deepEqual(v1.concepts, []);
  assert.deepEqual(v1.projects, []);
  assert.deepEqual(v1.media, []);
  assert.deepEqual(v1.review, []);
  assert.equal(exportLearningPack(v1).includes('"version": 1'), true);

  const draft = createLearningPackDraft({ id: 'version-check', title: 'Version check' });
  assert.equal(draft.version, 2);
  for (const key of ['concepts', 'projects', 'media', 'review']) assert.deepEqual(draft[key], []);
  const missingVersion = defineLearningPack(minimalPack());
  assert.equal(missingVersion.version, 2);
  assert.equal(readLearningPack(missingVersion).version, 2);
  assert.equal(isLearningPack({ format: 'open-learning-pack', version: 1 }), true);
  assert.equal(isLearningPack({ format: 'open-learning-pack', version: 2 }), true);
  assert.equal(isLearningPack({ format: 'open-learning-pack', version: 3 }), false);

  const bad = validateLearningPack({ ...clone(v2Example), version: 3 });
  assert.equal(bad.ok, false);
  assert.equal(bad.issues.some(issue => issue.path === 'version'), true);
  assert.equal(v2Issues(pack => { pack.version = 3; }).some(issue => issue.path === 'version'), true);
});

test('the CLI validates the v2 reference pack and reports v2 counts', () => {
  const cli = fileURLToPath(new URL('../tools/learning-pack.js', import.meta.url));
  const output = execFileSync(process.execPath, [cli, 'validate', fileURLToPath(v2ExamplePath)], { encoding: 'utf8' });
  assert.match(output, /learning-loop-v2/);
  assert.match(output, /2 concepts/);
  assert.match(output, /1 project/);
  assert.match(output, /1 trace fixture/);
  assert.match(output, /3 practice items/);
  assert.match(output, /2 reviews/);
});

test('v2 concept references and concept cycles fail with indexed paths', () => {
  const issues = v2Issues(pack => {
    pack.tutorials[0].conceptIds.push('missing-concept');
    pack.tutorials[0].steps[1].conceptId = 'missing-step-concept';
    pack.projects[0].conceptIds.push('missing-project-concept');
    pack.review[0].conceptId = 'missing-review-concept';
    pack.concepts[0].prerequisites.push('ghost-prerequisite');
  });
  const has = (path, pattern) => issues.some(issue => issue.path === path && pattern.test(issue.message));
  assert.equal(has('tutorials[0].conceptIds[1]', /missing concept "missing-concept"/), true);
  assert.equal(has('tutorials[0].steps[1].conceptId', /missing concept "missing-step-concept"/), true);
  assert.equal(has('projects[0].conceptIds[2]', /missing concept "missing-project-concept"/), true);
  assert.equal(has('review[0].conceptId', /missing concept "missing-review-concept"/), true);
  assert.equal(has('concepts[0].prerequisites[0]', /missing concept "ghost-prerequisite"/), true);

  const cycle = v2Issues(pack => { pack.concepts[0].prerequisites = ['files-and-errors']; });
  assert.equal(cycle.some(issue => /creates a cycle/.test(issue.message)), true);

  const shared = v2Issues(pack => { pack.concepts[0].id = 'py-predict-before-run'; });
  assert.equal(shared.some(issue => /duplicates/.test(issue.message)), true);
});

test('v2 lesson steps require predict, trace, and practice steps with unique ids and prompts', () => {
  const readOnly = v2Issues(pack => {
    pack.tutorials[0].steps = [{ id: 'read-only', type: 'read', prompt: 'Read it.', required: true }];
  });
  const stepIssues = readOnly.filter(issue => issue.path === 'tutorials[0].steps').map(issue => issue.message).join(' | ');
  assert.match(stepIssues, /predict step/);
  assert.match(stepIssues, /trace step/);
  assert.match(stepIssues, /debug, build, or quiz step/);

  const duplicate = v2Issues(pack => { pack.tutorials[0].steps[1].id = pack.tutorials[0].steps[0].id; });
  assert.equal(duplicate.some(issue => issue.path === 'tutorials[0].steps[1].id' && /duplicates step id/.test(issue.message)), true);

  const missingPrompt = v2Issues(pack => { delete pack.tutorials[0].steps[1].prompt; });
  assert.equal(missingPrompt.some(issue => issue.path === 'tutorials[0].steps[1].prompt' && /is required/.test(issue.message)), true);

  const unknownType = v2Issues(pack => { pack.tutorials[0].steps[0].type = 'watch'; });
  assert.equal(unknownType.some(issue => issue.path === 'tutorials[0].steps[0].type' && /must be one of/.test(issue.message)), true);
});

test('v2 trace fixtures reject hand-written traces and need real expected facts', () => {
  const handWritten = v2Issues(pack => {
    const expected = pack.tutorials[0].traceFixtures[0].expected;
    delete expected.output;
    delete expected.minSteps;
    expected.steps = ['line 1: total = 0', 'line 2: total = 1'];
  });
  const path = 'tutorials[0].traceFixtures[0].expected';
  assert.equal(handWritten.some(issue => issue.path === path && /hand-written steps or trace/.test(issue.message)), true);
  assert.equal(handWritten.some(issue => issue.path === path && /output or expected.minSteps/.test(issue.message)), true);

  const traceObject = v2Issues(pack => {
    pack.tutorials[0].traceFixtures[0].expected.trace = { steps: [] };
  });
  assert.equal(traceObject.some(issue => issue.path === path && /hand-written steps or trace/.test(issue.message)), true);

  const oneFact = v2Issues(pack => { pack.tutorials[0].traceFixtures[0].expected.facts = ['only one fact']; });
  assert.equal(oneFact.some(issue => issue.path === 'tutorials[0].traceFixtures[0].expected.facts' && /at least two facts/.test(issue.message)), true);
});

test('v2 hints need two distinct levels and a hint below reveal for step lessons', () => {
  const oneHint = v2Issues(pack => { pack.tutorials[0].hints = [{ level: 1, text: 'Only one hint.' }]; });
  assert.equal(oneHint.some(issue => issue.path === 'tutorials[0].hints' && /at least two hints with distinct levels/.test(issue.message)), true);

  const allReveal = v2Issues(pack => {
    pack.tutorials[0].hints = [
      { level: 4, text: 'Reveal one.' },
      { level: 4, text: 'Reveal two.' }
    ];
  });
  assert.equal(allReveal.some(issue => issue.path === 'tutorials[0].hints' && /below level 4/.test(issue.message)), true);

  const badLevel = v2Issues(pack => { pack.tutorials[0].hints[0].level = 9; });
  assert.equal(badLevel.some(issue => issue.path === 'tutorials[0].hints[0].level' && /at most 4/.test(issue.message)), true);
});

test('v2 practice requires tests for write/debug/extend and an answer for predict/trace/explain', () => {
  const noTests = v2Issues(pack => { pack.tutorials[0].practice[1].tests = []; });
  assert.equal(noTests.some(issue => issue.path === 'tutorials[0].practice[1].tests' && /needs at least one test/.test(issue.message)), true);

  const noAnswer = v2Issues(pack => {
    pack.tutorials[0].practice[0].answer = '';
    pack.tutorials[0].practice[0].options = [];
  });
  assert.equal(noAnswer.some(issue => issue.path === 'tutorials[0].practice[0].answer' && /needs answer text or at least two options/.test(issue.message)), true);

  const missingExpected = v2Issues(pack => { pack.tutorials[0].practice[1].tests[0] = { args: [[]] }; });
  assert.equal(missingExpected.some(issue => issue.path === 'tutorials[0].practice[1].tests[0].expected' && /is required/.test(issue.message)), true);

  const debugPractice = clone(v2Example);
  debugPractice.tutorials[0].practice = [{
    id: 'debug-one', kind: 'debug', prompt: 'Fix the loop.', tests: [{ args: [3], expected: 6 }]
  }];
  debugPractice.tutorials[0].steps = clone(v2Example.tutorials[0].steps);
  assert.equal(validateLearningPack(debugPractice).ok, true);
});

test('v2 media needs alt text or a narration transcript and a real tutorial reference', () => {
  const noAlt = v2Issues(pack => { delete pack.media[1].alt; });
  assert.equal(noAlt.some(issue => issue.path === 'media[1].alt' && /is required/.test(issue.message)), true);

  const noTranscript = v2Issues(pack => { delete pack.media[0].transcript; });
  assert.equal(noTranscript.some(issue => issue.path === 'media[0].transcript' && /is required/.test(issue.message)), true);

  const missingTutorial = v2Issues(pack => { pack.media[0].tutorialId = 'ghost-lesson'; });
  assert.equal(missingTutorial.some(issue => issue.path === 'media[0].tutorialId' && /missing tutorial "ghost-lesson"/.test(issue.message)), true);
});

test('v2 project validation checks milestones, rubric, artifact, and references', () => {
  const noMilestones = v2Issues(pack => { pack.projects[0].milestones = []; });
  assert.equal(noMilestones.some(issue => issue.path === 'projects[0].milestones' && /needs at least one milestone/.test(issue.message)), true);

  const duplicate = v2Issues(pack => { pack.projects[0].milestones[1].id = pack.projects[0].milestones[0].id; });
  assert.equal(duplicate.some(issue => issue.path === 'projects[0].milestones[1].id' && /duplicates milestone id/.test(issue.message)), true);

  const noRubric = v2Issues(pack => {
    pack.projects[0].rubric = [];
    pack.projects[0].artifact.description = '';
    pack.projects[0].milestones[0].doneWhen = '';
    pack.projects[0].conceptIds.push('ghost-project-concept');
  });
  assert.equal(noRubric.some(issue => issue.path === 'projects[0].rubric' && /needs at least one rubric item/.test(issue.message)), true);
  assert.equal(noRubric.some(issue => issue.path === 'projects[0].artifact.description' && /is required/.test(issue.message)), true);
  assert.equal(noRubric.some(issue => issue.path === 'projects[0].milestones[0].doneWhen' && /is required/.test(issue.message)), true);
  assert.equal(noRubric.some(issue => issue.path === 'projects[0].conceptIds[2]' && /missing concept "ghost-project-concept"/.test(issue.message)), true);
});

test('v2 review validation checks quiz options, answers, kinds, and links', () => {
  const badQuiz = v2Issues(pack => {
    pack.review[0].options = ['only one'];
    pack.review[0].answer = 5;
    pack.review[1].kind = 'essay';
    delete pack.review[1].answer;
    pack.review[0].tutorialId = 'ghost-review-lesson';
  });
  assert.equal(badQuiz.some(issue => issue.path === 'review[0].options' && /at least two options/.test(issue.message)), true);
  assert.equal(badQuiz.some(issue => issue.path === 'review[0].answer' && /zero-based index/.test(issue.message)), true);
  assert.equal(badQuiz.some(issue => issue.path === 'review[1].kind' && /must be one of/.test(issue.message)), true);
  assert.equal(badQuiz.some(issue => issue.path === 'review[1].answer' && /is required/.test(issue.message)), true);
  assert.equal(badQuiz.some(issue => issue.path === 'review[0].tutorialId' && /missing tutorial "ghost-review-lesson"/.test(issue.message)), true);
});

test('the v2 JSON Schema accepts versions 1 and 2 and describes v2 fields', () => {
  const schema = JSON.parse(readFileSync(new URL('../sdk/learning-pack/learning-pack.schema.json', import.meta.url), 'utf8'));
  assert.deepEqual(schema.properties.version.enum, [1, 2]);
  for (const field of ['concepts', 'projects', 'media', 'review']) {
    assert.equal(schema.properties[field].type, 'array');
  }
  for (const def of ['concept', 'step', 'traceFixture', 'practice', 'hint', 'variant', 'project', 'media', 'review']) {
    assert.ok(schema.$defs[def], `schema defines ${def}`);
  }
  for (const field of ['conceptIds', 'steps', 'traceFixtures', 'practice', 'hints', 'variants']) {
    assert.ok(schema.$defs.tutorial.properties[field], `tutorial schema defines ${field}`);
  }
  assert.equal(schema.$defs.traceFixture.properties.expected.not.anyOf.length, 2);
});

test('v2 fields on a version 1 pack are validated and v2 packs merge with version 2', () => {
  const badV1 = validateLearningPack({ ...clone(example), media: [{ id: 'diagram', type: 'diagram' }] });
  assert.equal(badV1.ok, false);
  assert.equal(badV1.issues.some(issue => issue.path === 'media[0].alt'), true);

  const merged = mergeLearningPacks([readLearningPack(example), readLearningPack(v2Example)], { id: 'merged-v2', title: 'Merged v2' });
  assert.equal(merged.version, 2);
  assert.equal(merged.concepts.length, 2);
  assert.equal(merged.projects.length, 1);
  assert.equal(merged.media.length, 2);
  assert.equal(merged.review.length, 2);
  assert.equal(merged.tutorials.length, 3);
});

test('the CLI runs v2 trace fixtures and rejects an unverified expected output', () => {
  const cli = fileURLToPath(new URL('../tools/learning-pack.js', import.meta.url));
  const dir = mkdtempSync(join(tmpdir(), 'codefield-pack-v2-'));
  try {
    const good = clone(v2Example);
    good.tutorials[0].traceFixtures[0].language = 'javascript';
    good.tutorials[0].traceFixtures[0].code = 'console.log(6);';
    good.tutorials[0].traceFixtures[0].expected.output = '6';
    const goodFile = join(dir, 'good.learning-pack.json');
    writeFileSync(goodFile, JSON.stringify(good));
    const goodRun = execFileSync(process.execPath, [cli, 'validate', goodFile], { encoding: 'utf8' });
    assert.match(goodRun, /trace fixtures: 1 passed/);

    const bad = clone(good);
    bad.tutorials[0].traceFixtures[0].expected.output = 'definitely-wrong-output';
    const badFile = join(dir, 'bad.learning-pack.json');
    writeFileSync(badFile, JSON.stringify(bad));
    const badRun = spawnSync(process.execPath, [cli, 'validate', badFile], { encoding: 'utf8' });
    assert.equal(badRun.status, 1);
    assert.match(badRun.stderr, /trace fixture check failed/);
  } finally {
    rmSync(dir, {recursive: true, force: true});
  }
});
