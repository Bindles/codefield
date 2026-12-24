import test from 'node:test';
import assert from 'node:assert/strict';
import { bootdevPack } from '../app/content/bootdev-path.js';
import { pythonDeeper } from '../app/content/bootdev/python-files.js';
import { pythonIntermediate } from '../app/content/bootdev/python-intermediate.js';
import { terminalDeeper } from '../app/content/bootdev/terminal-files.js';
import { modelDeeper } from '../app/content/bootdev/model-files.js';
import { gitDeeper } from '../app/content/bootdev/git-files.js';
import { reproDeeper } from '../app/content/bootdev/repro-files.js';
import { pythonRm1Lessons } from '../app/content/bootdev/python-rm1.js';
import { linuxRm1Lessons } from '../app/content/bootdev/linux-rm1.js';
import { gitRm1Lessons } from '../app/content/bootdev/git-rm1.js';
import { modelsRm1Lessons } from '../app/content/bootdev/models-rm1.js';
import { debugRm1Lessons } from '../app/content/bootdev/debug-rm1.js';
import { goRm1Lessons } from '../app/content/bootdev/go-rm1.js';
import { sqlRm1Lessons } from '../app/content/bootdev/sql-rm1.js';

const allowed = new Set(['read', 'predict', 'trace', 'debug', 'explain', 'build', 'quiz']);
const rawLessons = [
  ...pythonDeeper,
  ...pythonIntermediate,
  ...terminalDeeper,
  ...modelDeeper,
  ...gitDeeper,
  ...reproDeeper,
  ...pythonRm1Lessons,
  ...linuxRm1Lessons,
  ...gitRm1Lessons,
  ...modelsRm1Lessons,
  ...debugRm1Lessons,
  ...goRm1Lessons,
  ...sqlRm1Lessons
];

test('every Boot.dev Path lesson has valid 2.0 steps in raw data', () => {
  assert.equal(rawLessons.length, 60);
  for (const lesson of rawLessons) {
    assert.ok(Array.isArray(lesson.steps) && lesson.steps.length >= 3, `${lesson.id} has at least three steps`);
    const ids = new Set();
    for (const step of lesson.steps) {
      assert.ok(allowed.has(step.type), `${lesson.id} step type ${step.type} is allowed`);
      assert.ok(step.id && typeof step.id === 'string', `${lesson.id} step has an id`);
      assert.equal(ids.has(step.id), false, `${lesson.id} step id ${step.id} is unique`);
      ids.add(step.id);
      assert.ok(typeof step.title === 'string' && step.title.trim(), `${lesson.id} step ${step.id} has a title`);
      assert.ok(typeof step.prompt === 'string' && step.prompt.trim(), `${lesson.id} step ${step.id} has a prompt`);
    }
    const types = new Set(lesson.steps.map(step => step.type));
    assert.equal(types.has('predict'), true, `${lesson.id} has a predict step`);
    assert.equal(types.has('trace'), true, `${lesson.id} has a trace step`);
    assert.equal(['debug', 'build', 'quiz'].some(type => types.has(type)), true, `${lesson.id} has a debug, build, or quiz step`);
    assert.equal(types.has('prepare'), false, `${lesson.id} has no invalid prepare step`);
  }
});

test('defineContentPack preserves steps on all 60 lessons', () => {
  assert.equal(bootdevPack.tutorials.length, 60);
  const rawById = new Map(rawLessons.map(lesson => [lesson.id, lesson]));
  for (const tutorial of bootdevPack.tutorials) {
    const raw = rawById.get(tutorial.id);
    assert.ok(raw, `${tutorial.id} has raw lesson data`);
    assert.deepEqual(tutorial.steps, raw.steps, `${tutorial.id} keeps every authored step`);
    assert.equal(tutorial.steps.length, raw.steps.length, `${tutorial.id} step count matches raw data`);
  }
});
