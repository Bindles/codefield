import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {
  PRIMARY_GROUPS,
  MORE_GROUPS,
  DESTINATION_SECTIONS,
  pageOfHref,
  isPrimaryPage,
  isMorePage
} from '../app/navigation-model.js';

const appDirectory = join(dirname(fileURLToPath(import.meta.url)), '..', 'app');

test('primary rail keeps the six shared workspaces in order', () => {
  assert.deepEqual(PRIMARY_GROUPS.map(group => group.name), [
    'Playground', 'Learn', 'Practice', 'Programs', 'Board', 'Scene Lab'
  ]);
  for (const group of PRIMARY_GROUPS) {
    assert.match(group.href, /^\.\/|^#/, `${group.name} keeps a local href`);
    assert.ok(group.pages.length > 0, `${group.name} maps to at least one page`);
  }
});

test('More workspace links keep their existing labels and routes', () => {
  assert.deepEqual(MORE_GROUPS.map(group => group.name), [
    'Books', 'Web Lab', 'Program Board', 'Voice'
  ]);
  assert.deepEqual(MORE_GROUPS.map(group => group.href), [
    './book-studio.html', './web-lab.html', './program-board.html', './voice.html'
  ]);
});

test('destination sections keep every old destination and add Scene project', () => {
  assert.deepEqual(DESTINATION_SECTIONS.map(section => section.title), [
    'Learn', 'Practice', 'Build', 'Reference'
  ]);
  const names = DESTINATION_SECTIONS.flatMap(section => section.links.map(link => link.name));
  for (const expected of [
    'Learning Lab', 'Bug Hunt', 'Rustlings, compared', 'Ruby Trail',
    'Original challenges', 'The Forge Line', 'Files', 'Problem Maker',
    'Content Pack Maker', 'Algorithm Studio', 'Visual Studio', 'Scene project',
    'Language reference', 'How it works', 'Languages & runtimes', 'UI history',
    'Delivery board', 'Phase One demo', 'Offline playground'
  ]) {
    assert.ok(names.includes(expected), `missing destination: ${expected}`);
  }
  assert.equal(names.length, 19, 'destination list has no duplicate labels');
  const scene = DESTINATION_SECTIONS.flatMap(section => section.links).find(link => link.name === 'Scene project');
  assert.equal(scene.href, './scene-project.html');
});

test('navigation hrefs are unique and every local target exists', () => {
  const hrefs = [
    ...PRIMARY_GROUPS.map(group => group.href),
    ...MORE_GROUPS.map(group => group.href),
    ...DESTINATION_SECTIONS.flatMap(section => section.links.map(link => link.href))
  ];
  assert.equal(new Set(hrefs).size, hrefs.length, 'navigation hrefs are unique');
  for (const href of hrefs) {
    if (href.startsWith('#')) continue;
    const page = pageOfHref(href);
    assert.ok(page, `local href has a page: ${href}`);
    assert.ok(existsSync(join(appDirectory, page)), `missing navigation target: ${page}`);
  }
});

test('page helpers distinguish primary surfaces from More destinations', () => {
  assert.equal(isPrimaryPage('learn.html'), true);
  assert.equal(isPrimaryPage('scene-lab.html'), true);
  assert.equal(isMorePage('projects.html'), true);
  assert.equal(isMorePage('scene-project.html'), true);
  assert.equal(isPrimaryPage('scene-project.html'), false);
  assert.equal(isMorePage('learn.html'), true, 'Forge Line shares the Learn page path');
  assert.equal(pageOfHref('./learn.html?lesson=forge-line-keeper-lamp'), 'learn.html');
});
