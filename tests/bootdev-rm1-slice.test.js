import test from 'node:test';
import assert from 'node:assert/strict';
import { bootdevTrackPacks, bootdevLessonChapters } from '../app/content/bootdev-tracks.js';
import { bootdevPack } from '../app/content/bootdev-path.js';

const slice = {
  'bd-python': {
    oldCount: 14,
    chapter: 1,
    ids: ['bd-py-scope', 'bd-py-early-return'],
    codeLanguage: 'python',
    traceLanguage: 'python'
  },
  'bd-linux': {
    oldCount: 5,
    chapter: 0,
    ids: ['bd-linux-ls', 'bd-linux-quotes'],
    codeLanguage: 'bash',
    traceLanguage: 'bash'
  },
  'bd-git': {
    oldCount: 3,
    chapter: 0,
    ids: ['bd-git-init', 'bd-git-stage', 'bd-git-message', 'bd-git-history'],
    codeLanguage: 'bash',
    traceLanguage: 'git'
  },
  'bd-models': {
    oldCount: 2,
    chapter: 0,
    ids: ['bd-models-bits', 'bd-models-integers', 'bd-models-floats', 'bd-models-text', 'bd-models-values', 'bd-models-memory'],
    codeLanguage: 'go',
    traceLanguage: 'go'
  },
  'bd-debug': {
    oldCount: 2,
    chapter: 0,
    ids: ['bd-debug-error-types', 'bd-debug-frames', 'bd-debug-logs', 'bd-debug-structured-logs', 'bd-debug-assertions'],
    codeLanguage: 'python',
    traceLanguage: 'python'
  },
  'bd-go': {
    oldCount: 3,
    chapter: 0,
    ids: ['bd-go-variables', 'bd-go-functions', 'bd-go-if', 'bd-go-for', 'bd-go-switch'],
    codeLanguage: 'go',
    traceLanguage: 'go'
  },
  'bd-sql': {
    oldCount: 5,
    chapter: 0,
    ids: ['bd-sql-constraints', 'bd-sql-crud'],
    codeLanguage: 'sql',
    traceLanguage: 'sql'
  }
};

test('RM1 adds 26 lessons that complete the next chapter of all seven shipped tracks', () => {
  const newIds = Object.values(slice).flatMap(entry => entry.ids);
  assert.equal(newIds.length, 26);
  assert.equal(new Set(newIds).size, 26, 'the RM1 lesson ids are unique');
  assert.equal(bootdevPack.tutorials.length, 60);
  assert.equal(bootdevPack.problems.length, 60);
  for (const [trackId, entry] of Object.entries(slice)) {
    const pack = bootdevTrackPacks[trackId];
    assert.equal(pack.tutorials.length, entry.oldCount + entry.ids.length, `${trackId} keeps its old lessons and adds the RM1 lessons`);
    assert.deepEqual(pack.tutorials.slice(entry.oldCount).map(lesson => lesson.id), entry.ids, `${trackId} appends its RM1 lessons in order`);
    for (const id of entry.ids) {
      assert.equal(bootdevLessonChapters[trackId][id], entry.chapter, `${id} sits in chapter ${entry.chapter + 1}`);
    }
  }
});

test('every RM1 lesson carries the complete 2.0 contract', () => {
  const tutorialById = new Map(bootdevPack.tutorials.map(lesson => [lesson.id, lesson]));
  const problemIds = new Set(bootdevPack.problems.map(problem => problem.id));
  const problems = new Map(bootdevPack.problems.map(problem => [problem.id, problem]));
  for (const [trackId, entry] of Object.entries(slice)) {
    for (const id of entry.ids) {
      const lesson = tutorialById.get(id);
      assert.ok(lesson, `${id} ships in the pack`);
      assert.equal(lesson.minutes, 30, `${id} takes 30 minutes`);
      assert.equal(lesson.objectives.length, 3, `${id} has 3 objectives`);
      assert.equal(lesson.sections.length, 11, `${id} has 11 sections`);
      assert.equal(lesson.sections.filter(section => section.type === 'quiz').length, 1, `${id} has one quiz`);
      assert.equal(lesson.sections.filter(section => section.type === 'retrieval').length, 1, `${id} has one retrieval`);
      assert.equal(lesson.sections.filter(section => section.type === 'callout').length, 6, `${id} has six callouts`);
      const code = lesson.sections.filter(section => section.type === 'code' && section.runnable === true);
      assert.equal(code.length, 1, `${id} has one runnable code section`);
      assert.equal(code[0].language, entry.codeLanguage, `${id} runnable code uses ${entry.codeLanguage}`);
      assert.ok(lesson.steps.length >= 4, `${id} has at least 4 steps`);
      for (const type of ['read', 'predict', 'trace', 'quiz']) {
        assert.ok(lesson.steps.some(step => step.type === type), `${id} has a ${type} step`);
      }
      assert.ok(lesson.problem && problemIds.has(lesson.problem), `${id} links a shipped problem`);
      const problem = problems.get(lesson.problem);
      assert.equal(problem.tests.length, 4, `${problem.id} has 4 tests`);
      assert.equal(problem.hints.length, 2, `${problem.id} has 2 hints`);
      assert.ok(problem.tests.some(item => item.hidden === true), `${problem.id} has hidden tests`);
      assert.ok(problem.tests.some(item => item.hidden !== true), `${problem.id} has visible tests`);
      assert.deepEqual(lesson.practice.map(item => item.kind).sort(), ['explain', 'predict'], `${id} adds predict and explain practice`);
      assert.deepEqual(lesson.practice.map(item => item.id).sort(), [`${id}-practice-explain`, `${id}-practice-predict`]);
      assert.deepEqual(lesson.hints.map(hint => hint.level), [1, 2, 3], `${id} has three hint levels`);
      assert.ok(lesson.hints.every(hint => hint.evidence && hint.evidence.trim()), `${id} hints name evidence`);
      assert.ok(lesson.misconception && lesson.counterexample, `${id} has a misconception and counterexample`);
      assert.match(lesson.source.url, /^https:\/\//, `${id} source uses HTTPS`);
      assert.equal(lesson.reviewed, '2026-12-21', `${id} review date`);
      assert.equal(lesson.traceFixtures.length, 1, `${id} has one trace fixture`);
      assert.equal(lesson.traceFixtures[0].language, entry.traceLanguage, `${id} trace uses ${entry.traceLanguage}`);
      assert.ok(lesson.traceFixtures[0].expected.minSteps >= 1, `${id} trace expects steps`);
    }
  }
});
