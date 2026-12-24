import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

import {DOCK_ACTIONS} from '../app/workspace-dock.js';
import {
  PRIMARY_GROUPS,
  WORKSPACE_CONTEXT_KEY,
  readWorkspaceContext,
  rememberWorkspaceLocation,
  workspaceHrefFor
} from '../app/navigation-model.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = path => readFileSync(join(root, path), 'utf8');

function memoryStorage() {
  const values = new Map();
  return {
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    setItem(key, value) { values.set(key, String(value)); }
  };
}

test('shared dock contract lists Help, Run, Results and Terminal in one order', () => {
  assert.deepEqual(DOCK_ACTIONS.map(item => item.action), ['help', 'run', 'results', 'terminal']);
  assert.deepEqual(DOCK_ACTIONS.map(item => item.label), ['Help', 'Run', 'Results', 'Terminal']);
  assert.deepEqual(DOCK_ACTIONS.map(item => item.ariaLabel), ['Help', 'Run', 'Results', 'Terminal']);
  assert.ok(DOCK_ACTIONS.every(item => item.glyph && item.className && item.title));
  const dock = read('app/workspace-dock.js');
  assert.ok(dock.includes('data-ws-dock-action'));
  assert.ok(dock.includes("performPageAction('run'"));
  assert.ok(dock.includes("performPageAction('results'"));
  assert.ok(dock.includes('window.codefieldWorkspaceActions'));
  assert.ok(dock.includes('__codefieldOpenPlaygroundTerminal'));
});

test('each workspace registers Run and Results page actions', () => {
  for (const file of ['app/app.js', 'app/learn.js', 'app/practice.js']) {
    const source = read(file);
    assert.ok(source.includes('window.codefieldWorkspaceActions'), `${file} registers workspace actions`);
    assert.match(source, /\brun\s*:/, `${file} registers run`);
    assert.match(source, /\bresults\s*:/, `${file} registers results`);
  }
  const learn = read('app/learn.js');
  assert.ok(learn.includes('setLearnTab(\'code\')'));
  assert.ok(learn.includes('flushLearnDraft'));
  assert.ok(learn.includes("addEventListener('cf:flush-drafts', flushLearnDraft)"));
  const practice = read('app/practice.js');
  assert.ok(practice.includes('syncPracticeWorkspaceLocation'));
  assert.ok(practice.includes("addEventListener('cf:flush-drafts', flushPracticeDraft)"));
  const app = read('app/app.js');
  assert.ok(app.includes('revealWorkspaceResults'));
  assert.ok(app.includes('rememberWorkspaceLocation(localStorage, location)'));
});

test('shared nav remembers and reuses the last task URL for each primary workspace', () => {
  const storage = memoryStorage();
  const learnHref = rememberWorkspaceLocation(storage, {
    href: 'https://codefield.local/app/learn.html?lesson=welcome&language=javascript'
  });
  assert.equal(learnHref, './learn.html?lesson=welcome&language=javascript');
  assert.equal(workspaceHrefFor(PRIMARY_GROUPS[1], storage), learnHref);

  const practiceHref = rememberWorkspaceLocation(storage, {
    href: 'https://codefield.local/app/problems-v2.html?p=two-sum&language=python'
  });
  assert.equal(practiceHref, './problems-v2.html?p=two-sum&language=python');
  assert.equal(workspaceHrefFor(PRIMARY_GROUPS[2], storage), practiceHref);

  const playgroundHref = rememberWorkspaceLocation(storage, {
    href: 'https://codefield.local/app/index.html'
  });
  assert.equal(playgroundHref, './index.html');
  assert.equal(workspaceHrefFor(PRIMARY_GROUPS[0], storage), playgroundHref);

  assert.equal(workspaceHrefFor(PRIMARY_GROUPS[3], storage), './problem-trails.html');
  assert.deepEqual(readWorkspaceContext(storage), {
    'learn.html': learnHref,
    'problems-v2.html': practiceHref,
    'index.html': playgroundHref
  });
  const saved = JSON.parse(storage.getItem(WORKSPACE_CONTEXT_KEY));
  assert.equal(saved['learn.html'], learnHref);
});

test('workspace context ignores other pages and unsafe URLs', () => {
  const storage = memoryStorage();
  assert.equal(rememberWorkspaceLocation(storage, {href: 'https://codefield.local/app/voice.html?x=1'}), '');
  storage.setItem(WORKSPACE_CONTEXT_KEY, JSON.stringify({
    'learn.html': './learn.html?lesson=welcome&language=javascript',
    'problems-v2.html': 'javascript:alert(1)',
    'index.html': 'https://evil.example/index.html',
    'voice.html': './voice.html',
    'practice.html': './practice.html?p=two-sum'
  }));
  assert.deepEqual(readWorkspaceContext(storage), {
    'learn.html': './learn.html?lesson=welcome&language=javascript',
    'practice.html': './practice.html?p=two-sum'
  });
  assert.equal(workspaceHrefFor(PRIMARY_GROUPS[2], storage), './practice.html?p=two-sum');
  assert.equal(rememberWorkspaceLocation(storage, {href: 'https://codefield.local/app/index.html?x=1%0Aevil'}), '');
});

test('shared navigation wiring uses remembered hrefs and flushes drafts', () => {
  const nav = read('app/unified-nav.js');
  assert.ok(nav.includes('workspaceHrefFor(group, pageStorage())'));
  assert.ok(nav.includes('rememberWorkspaceLocation(pageStorage(), location)'));
  assert.ok(nav.includes("window.dispatchEvent(new Event('cf:flush-drafts'))"));
  assert.ok(nav.includes("anchor.closest('.unified-header')"));
  const css = read('app/workspace-shell.css');
  for (const selector of ['.ws-dock-glyph-run', '.ws-dock-glyph-results', '@media (max-width: 600px)', '.ws-dock-run[data-state="unavailable"]']) {
    assert.ok(css.includes(selector), `missing ${selector}`);
  }
  assert.ok(read('app/practice-frame.css').includes('.practice-status-strip > .ws-dock'));
  assert.ok(read('app/learn-redesign.css').includes('body.learn-page .learn-shell-foot > .ws-dock .ws-dock-actions'));
});
