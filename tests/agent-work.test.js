import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, rm, mkdir, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {
  claimPaths,
  releasePaths,
  checkWork,
  normalisePath,
  activeCards
} from '../tools/agent-work.mjs';

async function room(t) {
  const root = await mkdtemp(join(tmpdir(), 'codefield-agents-'));
  t.after(() => rm(root, {recursive: true, force: true}));
  return root;
}

test('normalisePath keeps repository-relative paths and rejects escapes', () => {
  assert.equal(normalisePath('./app\\run.js'), 'app/run.js');
  assert.equal(normalisePath('docs/'), 'docs');
  assert.throws(() => normalisePath('../outside.js'), /repository-relative/);
  assert.throws(() => normalisePath('/etc/passwd'), /repository-relative/);
  assert.throws(() => normalisePath('C:/Windows'), /repository-relative/);
  assert.throws(() => normalisePath(''), /repository-relative/);
});

test('one owner can claim a set of paths and release it', async t => {
  const root = await room(t);
  const result = claimPaths(root, {card: 'QA02', owner: 'alex', paths: ['tools/a.mjs', 'tests/a.test.js']});
  assert.equal(result.ok, true);
  assert.deepEqual(result.paths, ['tools/a.mjs', 'tests/a.test.js']);
  assert.equal(checkWork(root).problems.length, 0);
  releasePaths(root, {card: 'QA02', owner: 'alex'});
  assert.equal(checkWork(root).claims.length, 0);
});

test('a second owner cannot claim the same path', async t => {
  const root = await room(t);
  claimPaths(root, {card: 'QA02', owner: 'alex', paths: ['app/app.js']});
  const second = claimPaths(root, {card: 'RUN02', owner: 'sam', paths: ['app/app.js']});
  assert.equal(second.ok, false);
  assert.equal(second.conflicts[0].owner, 'alex');
  // The failed claim must not keep the other path it tried.
  const third = claimPaths(root, {card: 'RUN02', owner: 'sam', paths: ['app/practice.js']});
  assert.equal(third.ok, true);
  assert.equal(checkWork(root).problems.length, 0);
});

test('the same owner and card can re-claim the same path', async t => {
  const root = await room(t);
  claimPaths(root, {card: 'QA02', owner: 'alex', paths: ['app/app.js']});
  const again = claimPaths(root, {card: 'QA02', owner: 'alex', paths: ['app/app.js', 'app/practice.js']});
  assert.equal(again.ok, true);
  assert.equal(checkWork(root).claims[0].paths.length, 2);
});

test('a stale claim can be taken over', async t => {
  const root = await room(t);
  const long = 4 * 60 * 60 * 1000;
  await mkdir(join(root, '.agents', 'claims'), {recursive: true});
  await mkdir(join(root, '.agents', 'locks'), {recursive: true});
  const startedAt = Date.now() - long - 1000;
  claimPaths(root, {card: 'QA02', owner: 'alex', paths: ['app/app.js'], now: startedAt});
  const taken = claimPaths(root, {card: 'RUN02', owner: 'sam', paths: ['app/app.js'], now: Date.now()});
  assert.equal(taken.ok, true);
  assert.equal(checkWork(root).problems.length, 0);
  releasePaths(root, {card: 'RUN02', owner: 'sam'});
});

test('release refuses a different owner and keeps the locks', async t => {
  const root = await room(t);
  claimPaths(root, {card: 'QA02', owner: 'alex', paths: ['app/app.js']});
  const refused = releasePaths(root, {card: 'QA02', owner: 'stranger'});
  assert.equal(refused.ok, false);
  assert.equal(refused.reason, 'owner-mismatch');
  assert.equal(checkWork(root).claims.length, 1);
  assert.equal(checkWork(root).problems.length, 0);
  releasePaths(root, {card: 'QA02', owner: 'alex'});
});

test('a card held by another owner cannot be rewritten', async t => {
  const root = await room(t);
  claimPaths(root, {card: 'AAA1', owner: 'alex', paths: ['app/a.js']});
  const hijack = claimPaths(root, {card: 'AAA1', owner: 'sam', paths: ['app/b.js']});
  assert.equal(hijack.ok, false);
  assert.equal(hijack.conflicts[0].kind, 'card-owner');
  const claims = checkWork(root).claims;
  assert.equal(claims.length, 1);
  assert.equal(claims[0].owner, 'alex');
  assert.deepEqual(claims[0].paths, ['app/a.js']);
});

test('a failed re-claim keeps the paths that were already held', async t => {
  const root = await room(t);
  claimPaths(root, {card: 'QA02', owner: 'alex', paths: ['app/a.js']});
  claimPaths(root, {card: 'RUN02', owner: 'sam', paths: ['app/c.js']});
  const failed = claimPaths(root, {card: 'QA02', owner: 'alex', paths: ['app/b.js', 'app/c.js']});
  assert.equal(failed.ok, false);
  const claim = checkWork(root).claims.find(item => item.card === 'QA02');
  assert.deepEqual(claim.paths, ['app/a.js']);
  // The failed call must not leave the new lock for app/b.js behind.
  assert.equal(checkWork(root).problems.length, 0);
  releasePaths(root, {card: 'RUN02', owner: 'sam'});
  releasePaths(root, {card: 'QA02', owner: 'alex'});
});

test('check reports an orphan lock', async t => {
  const root = await room(t);
  claimPaths(root, {card: 'QA02', owner: 'alex', paths: ['app/app.js']});
  const claimFile = join(root, '.agents', 'claims', 'QA02.json');
  await writeFile(claimFile, JSON.stringify({card: 'QA02', owner: 'alex', paths: []}));
  const {problems} = checkWork(root);
  assert.ok(problems.some(problem => problem.kind === 'orphan-lock'));
});

test('activeCards reads Active rows from the kanban', async t => {
  const root = await room(t);
  await mkdir(join(root, 'docs'), {recursive: true});
  await writeFile(join(root, 'docs', 'WORKSPACE-KANBAN.md'), [
    '## M1 / Dec / Thing / app/x.js',
    '| ID | Priority | Role | Needs | Outcome | Acceptance | State | Owner | Evidence |',
    '|---|---|---|---|---|---|---|---|---|',
    '| AA01 | P0 | QA | - | One | Check | Active | alex | note |',
    '| AA02 | P0 | QA | - | Two | Check | Ready | | |'
  ].join('\n'));
  assert.deepEqual(activeCards(root), [{id: 'AA01', owner: 'alex'}]);
});
