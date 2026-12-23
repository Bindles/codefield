import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { problemStarter } from '../app/problem-starter.js';
import {
  checkFacts,
  docSection,
  loadFacts,
  renderCoverage,
  run,
  updateDoc
} from '../tools/language-content-check.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const facts = await loadFacts(root);

test('the language content audit passes on the real modules', () => {
  assert.deepEqual(checkFacts(facts), []);
  assert.equal(facts.languages.length, 11);
  assert.equal(facts.lessons.coreTopics.length, 17);
  assert.equal(facts.lessons.executed.checkpoints.total, 17);
  assert.equal(facts.lessons.executed.checkpoints.passed, 17);
  assert.equal(facts.lessons.executed.codeExamples.total, 33);
  assert.equal(facts.lessons.executed.codeExamples.passed, 33);
  assert.equal(facts.problems.javascriptBank.total, 10);
  assert.equal(facts.problems.javascriptBank.cases, 50);
  assert.equal(facts.problems.javascriptBank.passedCases, 50);
  assert.equal(facts.problems.bundledTotal, 324);
  assert.deepEqual(facts.problems.missing, []);
  assert.deepEqual(facts.problems.pathLanguageConflicts, []);
});

test('translated solution sets and C entry points are complete', () => {
  for (const language of ['ruby', 'python', 'c', 'cpp', 'csharp', 'go', 'java', 'rust']) {
    assert.equal(facts.lessons.allSolutionTopics[language].length, 17, language + ' has all topics');
    assert.deepEqual(facts.lessons.missingSolutions[language], [], language + ' has no missing topic');
    assert.deepEqual(facts.lessons.extraSolutions[language], [], language + ' has no extra topic');
  }
  assert.equal(facts.lessons.allSolutionTopics.crystal.length, 0);
  assert.equal(facts.lessons.allSolutionTopics.elixir.length, 0);
  assert.equal(facts.lessons.cEntryPoints.withMain, 17);
  assert.deepEqual(facts.lessons.cEntryPoints.missing, []);
});

test('problem starters cover every language, bundled problem, and JavaScript fallback', () => {
  const plan = {
    functionName: 'doubleIt',
    params: [{ name: 'n', type: 'integer' }],
    returns: { type: 'integer' }
  };
  const generated = problemStarter({}, plan, 'javascript');
  assert.match(generated, /^function doubleIt\(n\)/);
  for (const [language, matrix] of Object.entries(facts.problems.starterMatrix)) {
    assert.equal(matrix.total, 4, language + ' has four plan checks');
    assert.equal(matrix.covered, 4, language + ' covers all four plans');
    assert.deepEqual(matrix.missing, [], language + ' has no empty starter');
  }
  for (const [language, bucket] of Object.entries(facts.problems.bundledByLanguage)) {
    assert.equal(bucket.starters, bucket.count, language + ' starts every problem');
    assert.equal(bucket.solutions, bucket.count, language + ' has a solution for every problem');
    assert.equal(bucket.tests, bucket.count, language + ' has tests for every problem');
  }
});

test('tutorial coverage counts read-only sections and Learn labels them', () => {
  assert.equal(facts.tutorials.total, 313);
  assert.equal(facts.tutorials.codeSections, 707);
  assert.equal(facts.tutorials.runnable, 504);
  assert.equal(facts.tutorials.readOnly, 203);
  assert.equal(facts.tutorials.checkpointTotal, 308);
  assert.deepEqual(facts.tutorials.checkpointGaps, []);
  assert.equal(facts.tutorials.emptyCodeSections, 0);
  assert.equal(facts.tutorials.readOnlyLabel, true);
  assert.equal(facts.tutorials.checkpointsByLanguage.ruby, 60);
  assert.equal(facts.tutorials.checkpointsByLanguage.rust, 113);
  assert.equal(facts.tutorials.checkpointsByLanguage.go, 48);
  assert.equal(facts.tutorials.checkpointsByLanguage.javascript, 15);
  assert.equal(facts.tutorials.checkpointsByLanguage.python, 72);
  assert.equal(facts.warnings.some(warning => warning.code === 'language-path-options'), false, 'Language path now filters its picker with U02');
});

test('the generated coverage table matches U02 and the checked document', async () => {
  const section = renderCoverage(facts);
  assert.match(section, /\| Language \| Run \(U02\) \| Practice \(U02\) \| Lesson solutions \(U02\)/);
  for (const { id, label } of facts.languages) {
    const row = section.split('\n').find(line => line.startsWith('| ' + label + ' |'));
    assert.ok(row, label + ' has a coverage row');
    const cells = row.split('|').map(cell => cell.trim());
    assert.equal(cells[2], facts.capability[id].run, label + ' Run matches U02');
    assert.equal(cells[3], facts.capability[id].practice, label + ' Practice matches U02');
    assert.equal(cells[4], facts.capability[id].lessonExamples, label + ' Lesson solutions matches U02');
  }
  assert.match(section, /\| Crystal \| ready \| limited \| unavailable \| 0\/17 \| 4\/4 \|/);
  assert.match(section, /\| Elixir \| unavailable \| unavailable \| unavailable \| 0\/17 \| 4\/4 \|/);
  assert.match(section, /### What this check does not prove/);
  assert.match(section, /does not compile or run Ruby, Python, C, C\+\+, C#, Go, Java, Crystal, or Elixir/);
  assert.match(section, /Source-offer warnings recorded in this run: 0\./);
  assert.match(renderCoverage({ ...facts, warnings: [{ code: 'test', message: 'drift' }] }), /Source-offer warnings recorded in this run: 1\./);

  const doc = await readFile(join(root, 'docs/language-parity.md'), 'utf8');
  assert.equal(docSection(doc), section.trim(), 'run with --write after changing the registry or content');
  assert.match(doc, /app\/language-path\.js/);
});

test('the check command writes evidence and returns no errors', async () => {
  const result = await run({ root });
  assert.deepEqual(result.errors, []);
  assert.equal(result.report.summary.errors, 0);
  assert.equal(result.report.summary.languages, 11);
  assert.equal(result.report.summary.coreTopics, 17);
  assert.equal(result.report.summary.tutorials, 313);
  assert.equal(result.report.summary.bundledProblems, 324);
  assert.equal(result.section.trim(), renderCoverage(facts).trim());
});

test('drift checks reject missing starts, partial solutions, C gaps, and U02 mismatch', () => {
  const missingStarter = structuredClone(facts);
  missingStarter.problems.starterMatrix.crystal.covered = 3;
  missingStarter.problems.starterMatrix.crystal.missing = ['array'];
  assert.ok(checkFacts(missingStarter).some(error => error.includes('crystal starter generation covers 3/4')));

  const partial = structuredClone(facts);
  partial.lessons.allSolutionTopics.ruby = partial.lessons.allSolutionTopics.ruby.slice(1);
  partial.lessons.missingSolutions.ruby.push('welcome');
  assert.ok(checkFacts(partial).some(error => error.includes('ruby has a partial solution set (16/17)')));
  assert.ok(checkFacts(partial).some(error => error.includes('ruby is missing solution for welcome')));

  const noMain = structuredClone(facts);
  noMain.lessons.cEntryPoints.withMain = 16;
  noMain.lessons.cEntryPoints.missing = ['welcome'];
  assert.ok(checkFacts(noMain).some(error => error.includes('C solution for welcome has no int main entry point')));

  const capability = structuredClone(facts);
  capability.capability.crystal.lessonExamples = 'ready';
  assert.ok(checkFacts(capability).some(error => error.includes('crystal lessonExamples is ready, expected unavailable')));

  const unlabeled = structuredClone(facts);
  unlabeled.tutorials.readOnlyLabel = false;
  assert.ok(checkFacts(unlabeled).some(error => error.includes('does not label non-runnable code sections as Read only')));

  const badJs = structuredClone(facts);
  badJs.lessons.executed.checkpoints.failures = [{ id: 'welcome', error: 'boom' }];
  assert.ok(checkFacts(badJs).some(error => error.includes('JavaScript checkpoint welcome failed')));
  badJs.problems.javascriptBank.failures = [{ id: 'two-sum', case: 2, error: 'wrong' }];
  badJs.problems.javascriptBank.passedCases = 49;
  assert.ok(checkFacts(badJs).some(error => error.includes('JavaScript bank two-sum case 2 failed')));
});

test('updateDoc inserts and replaces only the generated section', () => {
  const section = '## Coverage\n\n| A | B |';
  const added = updateDoc('# Title\n\nIntro.', section);
  assert.match(added, /# Title\n\nIntro\.\n\n<!-- language-content:start -->/);
  assert.equal(docSection(added), section);
  const replaced = updateDoc(added + '\n\nFooter.', '## New coverage');
  assert.match(replaced, /# Title\n\nIntro\./);
  assert.match(replaced, /Footer\.$/);
  assert.equal(docSection(replaced), '## New coverage');
  assert.equal(docSection('# no markers'), '');
});
