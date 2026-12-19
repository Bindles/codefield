import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  exportLearningPack,
  learningPackStats,
  readLearningPack
} from '../sdk/learning-pack/index.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const packPath = new URL('../examples/learning-packs/bookbot.learning-pack.json', import.meta.url);
const raw = JSON.parse(readFileSync(packPath, 'utf8'));
const pack = readLearningPack(raw);
const tutorial = pack.tutorials[0];

function findPython() {
  const candidates = process.platform === 'win32' ? ['python', 'py', 'python3'] : ['python3', 'python'];
  for (const candidate of candidates) {
    const probe = spawnSync(candidate, ['--version'], { encoding: 'utf8' });
    if (!probe.error && probe.status === 0) return candidate;
  }
  return '';
}

const python = findPython();

function normalizeOutput(value) {
  return String(value).replace(/\r\n?/g, '\n').trim();
}

function runPython(code, input = undefined) {
  const run = spawnSync(python, ['-c', code], { encoding: 'utf8', input });
  assert.equal(run.status, 0, run.stderr || 'python exited with an error');
  return run.stdout;
}

function runFunction(solution, tests) {
  const match = solution.match(/def\s+([A-Za-z_]\w*)\s*\(/);
  assert.ok(match, 'practice solution defines a function');
  const script = `${solution}\nimport json, sys\ncases = json.load(sys.stdin)\nprint(json.dumps([${match[1]}(*case) for case in cases]))\n`;
  const stdout = runPython(script, JSON.stringify(tests.map(item => item.args)));
  return JSON.parse(stdout.trim());
}

test('BookBot pack is a valid v2 Stage 1 project pack', () => {
  assert.equal(pack.format, 'open-learning-pack');
  assert.equal(pack.version, 2);
  assert.equal(pack.id, 'bookbot');
  assert.equal(pack.language, 'python');
  assert.equal(pack.concepts.length, 5);
  assert.deepEqual(pack.concepts.map(item => item.id), [
    'predict-before-run', 'functions-and-scope', 'strings-and-text', 'problem-contract', 'files-and-errors'
  ]);
  assert.equal(pack.tutorials.length, 1);
  assert.equal(tutorial.id, 'bookbot-guide');
  assert.equal(tutorial.conceptIds.length, 5);
  assert.deepEqual(tutorial.steps.map(step => step.type), ['read', 'predict', 'trace', 'debug', 'build', 'explain', 'quiz']);
  assert.equal(tutorial.hints.length, 3);
  assert.deepEqual(tutorial.hints.map(hint => hint.level), [1, 2, 3]);
  assert.equal(tutorial.traceFixtures.length, 2);
  assert.equal(tutorial.practice.length, 5);
  assert.deepEqual(tutorial.practice.map(item => item.kind), ['predict', 'trace', 'write', 'debug', 'explain']);
  assert.equal(pack.paths.length, 1);
  assert.deepEqual(pack.paths[0].tutorialIds, ['bookbot-guide']);
  assert.equal(pack.media.length, 2);
  assert.equal(pack.media[1].type, 'narration');
  assert.ok(pack.media[1].transcript.length > 40);
  assert.equal(pack.review.length, 3);
  assert.equal(pack.review.some(item => item.kind === 'quiz' && item.answer === 1), true);
  assert.equal(pack.projects.length, 1);
  const project = pack.projects[0];
  assert.equal(project.id, 'bookbot');
  assert.deepEqual(project.milestones.map(item => item.id), ['bookbot-parse', 'bookbot-count', 'bookbot-report']);
  assert.equal(project.milestones.every(item => item.doneWhen && item.tests.length > 0), true);
  assert.equal(project.tests.some(item => item.hidden === true), true);
  assert.equal(project.rubric.length >= 4, true);
  assert.equal(project.artifact.type, 'cli');
  assert.ok(project.artifact.description.length > 20);
  const roundTrip = readLearningPack(exportLearningPack(pack));
  assert.deepEqual(roundTrip, pack);
  const stats = learningPackStats(pack);
  assert.equal(stats.concepts, 5);
  assert.equal(stats.projects, 1);
  assert.equal(stats.traceFixtures, 2);
  assert.equal(stats.practice, 5);
  assert.equal(stats.reviews, 3);
  assert.equal(stats.tutorials, 1);
  assert.equal(stats.minutes, 25);
});

test('BookBot trace fixtures run in Python and print their expected output', t => {
  if (!python) {
    t.skip('No Python runtime is available; trace fixtures were not executed');
    return;
  }
  for (const fixture of tutorial.traceFixtures) {
    const output = normalizeOutput(runPython(fixture.code));
    assert.equal(output, normalizeOutput(fixture.expected.output), fixture.id);
    assert.ok(fixture.expected.facts.length >= 2, fixture.id);
  }
});

test('every runnable lesson code section executes without errors', t => {
  if (!python) {
    t.skip('No Python runtime is available; lesson code sections were not executed');
    return;
  }
  const sections = tutorial.sections.filter(section => section.type === 'code' && section.runnable !== false);
  assert.equal(sections.length >= 2, true);
  for (const section of sections) {
    const run = spawnSync(python, ['-c', section.code], { encoding: 'utf8' });
    assert.equal(run.status, 0, run.stderr || 'lesson code section failed');
  }
});

test('the checkpoint solution prints the expected report line', t => {
  assert.equal(tutorial.checkpoint.expect.kind, 'output');
  assert.equal(tutorial.checkpoint.expect.value, '2 red');
  if (!python) {
    t.skip('No Python runtime is available; checkpoint was not executed');
    return;
  }
  assert.equal(normalizeOutput(runPython(tutorial.checkpoint.solution)), '2 red');
});

test('practice solutions pass their tests and the debug starter fails at least one test', () => {
  const write = tutorial.practice.find(item => item.id === 'bookbot-practice-write-top-word');
  const debug = tutorial.practice.find(item => item.id === 'bookbot-practice-debug-top-word');
  assert.ok(write && debug);
  assert.ok(write.tests.length >= 3);
  assert.deepEqual(write.hints.length >= 2, true);
  if (!python) {
    t.skip('No Python runtime is available; practice solutions were not executed');
    return;
  }
  const expected = write.tests.map(item => item.expected);
  assert.deepEqual(runFunction(write.solution, write.tests), expected);
  assert.deepEqual(runFunction(debug.solution, debug.tests), debug.tests.map(item => item.expected));
  const buggy = runFunction(debug.starter, debug.tests);
  assert.equal(buggy.some((value, index) => value !== debug.tests[index].expected), true, 'debug starter must fail a test');
});

test('BookBot pack passes the learning-pack CLI and docs exist', () => {
  const output = execFileSync(process.execPath, ['tools/learning-pack.js', 'validate', 'examples/learning-packs/bookbot.learning-pack.json'], {
    cwd: root,
    encoding: 'utf8'
  });
  assert.match(output, /bookbot/i);
  assert.match(output, /1 tutorial/);
  assert.match(output, /1 project/);
  assert.match(output, /2 trace fixtures/);
  assert.equal(existsSync(new URL('../docs/learning-packs/bookbot.md', import.meta.url)), true);
});
