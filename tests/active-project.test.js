import test from 'node:test';
import assert from 'node:assert/strict';

import {
  PROJECT_CATALOG,
  projectForLesson,
  projectLessonIds,
  resolveActiveProject
} from '../app/active-project.js';

const NOW = new Date('2026-12-19T12:00:00.000Z').getTime();

test('the project catalog has ids, titles, next steps, and safe Learn links', () => {
  assert.ok(PROJECT_CATALOG.length >= 2);
  for (const project of PROJECT_CATALOG) {
    assert.match(project.id, /^[a-z][a-z0-9-]*$/);
    assert.ok(project.title && project.milestone && project.nextTest);
    assert.match(project.href, /^\.\/learn\.html\?/);
    assert.ok(projectLessonIds(project.id).length >= 1, `${project.id} has lessons`);
  }
  assert.deepEqual(projectLessonIds('bookbot').sort(), ['bd-py-files', 'bd-py-files-missing', 'bookbot-guide', 'ruby-files']);
  assert.deepEqual(projectLessonIds('fix-it-pack').sort(), ['bd-debug-reproduce', 'debugging-tests', 'fix-off-by-one']);
});

test('a lesson id maps to its project, with or without a language suffix', () => {
  assert.equal(projectForLesson('bookbot-guide'), 'bookbot');
  assert.equal(projectForLesson('bookbot-guide:python'), 'bookbot');
  assert.equal(projectForLesson('fix-off-by-one'), 'fix-it-pack');
  assert.equal(projectForLesson('arrays-loops'), null);
  assert.equal(projectForLesson(''), null);
  assert.equal(projectForLesson(null), null);
});

test('no progress or draft gives no active project', () => {
  assert.equal(resolveActiveProject({progress: {}, now: NOW}), null);
  assert.equal(resolveActiveProject({progress: {completed: {}, drafts: {}}, now: NOW}), null);
  assert.equal(resolveActiveProject({now: NOW}), null);
});

test('a completed project lesson becomes the active project with its next step', () => {
  const at = new Date(NOW - 2 * 3600 * 1000).toISOString();
  const project = resolveActiveProject({
    progress: {completed: {'bookbot-guide:python': at}},
    now: NOW
  });
  assert.equal(project.id, 'bookbot');
  assert.equal(project.title, 'BookBot');
  assert.equal(project.milestone, 'Count words in a text file');
  assert.equal(project.nextTest, 'handles a missing file');
  assert.equal(project.href, './learn.html?lesson=bookbot-guide&language=python');
  assert.equal(project.lastEditedAt, at);
});

test('a saved draft with a touch time becomes the active project', () => {
  const at = new Date(NOW - 60 * 1000).toISOString();
  const project = resolveActiveProject({
    progress: {drafts: {'fix-off-by-one': 'print(1)'}, touchedAt: {'fix-off-by-one': at}},
    now: NOW
  });
  assert.equal(project.id, 'fix-it-pack');
  assert.equal(project.title, 'Fix-It Pack');
  assert.equal(project.lastEditedAt, at);
});

test('an empty draft is not evidence, and the latest project wins', () => {
  const old = new Date(NOW - 24 * 3600 * 1000).toISOString();
  const recent = new Date(NOW - 5 * 60 * 1000).toISOString();
  assert.equal(resolveActiveProject({progress: {drafts: {'bookbot-guide': '   '}}, now: NOW}), null);
  const project = resolveActiveProject({
    progress: {
      completed: {'bookbot-guide:python': old},
      drafts: {'fix-off-by-one:python': 'x = 1'},
      touchedAt: {'fix-off-by-one:python': recent}
    },
    now: NOW
  });
  assert.equal(project.id, 'fix-it-pack');
  assert.equal(project.lastEditedAt, recent);
});

test('progress outside a project is ignored', () => {
  const at = new Date(NOW - 1000).toISOString();
  assert.equal(resolveActiveProject({
    progress: {completed: {'arrays-loops': at}, drafts: {'reading-code': 'code'}, touchedAt: {'reading-code': at}},
    now: NOW
  }), null);
});
