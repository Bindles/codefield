import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { freshMomentum } from '../app/rustlings-momentum.js';
import { LEARNER_STATE_KEY, readLearnerState } from '../app/learner-state.js';
import { migrateLearnerState, rustlingsLabSnapshot, updateRustlingsLabState } from '../app/learner-state-migrate.js';
import {
  bossEntry,
  bossExit,
  failureTransition,
  recordTriage,
  restoreInterruptedBoss,
  scoutAriaPressed,
  scoutOptionView
} from '../app/rustlings-lab-state.js';

const day = new Date(2026, 0, 15, 12, 0, 0);

test('a failed repair logs an attempt and refreshes momentum only when the state changes', () => {
  const first = failureTransition({
    repairLab: true,
    passed: false,
    attempts: 0,
    momentum: {...freshMomentum(day), streak: 3}
  });
  assert.equal(first.logged, true);
  assert.equal(first.attempts, 1);
  assert.equal(first.momentum.streak, 0);
  assert.equal(first.refreshPanel, true);

  const repeated = failureTransition({
    repairLab: true,
    passed: false,
    attempts: first.attempts,
    momentum: first.momentum
  });
  assert.equal(repeated.logged, true);
  assert.equal(repeated.attempts, 2);
  assert.equal(repeated.refreshPanel, false);
});

test('cleared and non-repair failures never log momentum attempts', () => {
  const cleared = failureTransition({
    repairLab: true,
    passed: true,
    attempts: 2,
    momentum: {...freshMomentum(day), streak: 4}
  });
  assert.deepEqual(cleared, {
    logged: false,
    attempts: 2,
    momentum: {...freshMomentum(day), streak: 4},
    refreshPanel: false
  });

  const plain = failureTransition({repairLab: false, passed: false, attempts: 0});
  assert.equal(plain.logged, false);
  assert.equal(plain.refreshPanel, false);
});

test('a boss failure logs attempts but does not reset the cleared momentum panel', () => {
  const momentum = {...freshMomentum(day), streak: 4, dailyReps: 2};
  const transition = failureTransition({
    repairLab: true,
    passed: true,
    bossMode: true,
    attempts: 1,
    momentum
  });
  assert.equal(transition.logged, true);
  assert.equal(transition.attempts, 2);
  assert.equal(transition.momentum, momentum);
  assert.equal(transition.refreshPanel, false);
});

test('boss entry captures the editor and attempt state before hiding hints and scouting', () => {
  const saved = {passed: true, bossCleared: false, attempts: 2, hintUsed: true, confidence: 'likely', code: 'old'};
  const entry = bossEntry({
    code: 'fn double() {}',
    attempts: 2,
    hintUsed: true,
    confidence: 'likely',
    hintOpen: true,
    saved
  });

  assert.deepEqual(entry.snapshot, {
    code: 'fn double() {}',
    attempts: 2,
    hintUsed: true,
    confidence: 'likely',
    hintOpen: true,
    saved
  });
  assert.deepEqual(entry.backup, {
    code: 'fn double() {}',
    attempts: 2,
    hintUsed: true,
    confidence: 'likely',
    hintOpen: true
  });
  assert.equal(entry.attempts, 0);
  assert.equal(entry.hintUsed, false);
  assert.equal(entry.confidence, '');
});

test('leaving a boss clears the backup and restores code, attempts, hints and confidence', () => {
  const saved = {
    passed: true,
    bossCleared: true,
    bossBackup: {code: 'old'},
    attempts: 0,
    hintUsed: false,
    confidence: '',
    code: 'boss solution'
  };
  const snapshot = {
    code: 'previous solution',
    attempts: 2,
    hintUsed: true,
    confidence: 'likely',
    hintOpen: true,
    saved: {passed: true, bossCleared: false, attempts: 2, hintUsed: true, confidence: 'likely', code: 'previous solution'}
  };
  const restored = bossExit(saved, snapshot);
  assert.equal(restored.code, 'previous solution');
  assert.equal(restored.attempts, 2);
  assert.equal(restored.hintUsed, true);
  assert.equal(restored.confidence, 'likely');
  assert.equal(restored.hintOpen, true);
  assert.equal(restored.saved.bossCleared, true, 'the earned boss clear survives the restore');
  assert.equal('bossBackup' in restored.saved, false);
});

test('an interrupted boss restore brings back the visible hint state and removes the backup', () => {
  const saved = {
    passed: true,
    bossCleared: false,
    code: 'starter',
    attempts: 0,
    hintUsed: false,
    confidence: '',
    bossBackup: {code: 'previous solution', attempts: 3, hintUsed: true, confidence: 'certain', hintOpen: true}
  };
  const restored = restoreInterruptedBoss(saved);
  assert.equal(restored.saved.code, 'previous solution');
  assert.equal(restored.saved.attempts, 3);
  assert.equal(restored.saved.hintUsed, true);
  assert.equal(restored.saved.confidence, 'certain');
  assert.equal('bossBackup' in restored.saved, false);
  assert.equal(restored.hintOpen, true);
  assert.equal(restoreInterruptedBoss({}), null);
});

test('triage persistence is once-only and survives a serialized reload', () => {
  const original = {passed: false, attempts: 1};
  const result = recordTriage(original, day);
  assert.equal(result.awarded, true);
  assert.equal(result.saved.triage, true);
  assert.equal(result.saved.triageAt, day.toISOString());
  assert.equal('triage' in original, false, 'the helper does not mutate its input');

  const reloaded = JSON.parse(JSON.stringify(result.saved));
  assert.equal(reloaded.triage, true);
  assert.equal(reloaded.triageAt, day.toISOString());

  const again = recordTriage(reloaded, day);
  assert.equal(again.awarded, false);
  assert.equal(again.saved, reloaded);
});

test('scout aria-pressed is true only for the correct option after a prediction', () => {
  assert.deepEqual(scoutOptionView(1, 1, false), {pressed: false, disabled: false, correct: true});
  assert.deepEqual(scoutOptionView(2, 1, false), {pressed: false, disabled: false, correct: false});
  assert.deepEqual(scoutOptionView(1, 1, true), {pressed: true, disabled: true, correct: true});
  assert.deepEqual(scoutOptionView(2, 1, true), {pressed: false, disabled: true, correct: false});
  assert.equal(scoutAriaPressed(1, 1, true), 'true');
  assert.equal(scoutAriaPressed(2, 1, true), 'false');
  assert.equal(scoutAriaPressed(1, 1, false), 'false');
});

function memoryStorage(initial = {}) {
  const values = new Map(Object.entries(initial));
  return {
    get length() { return values.size; },
    key: index => [...values.keys()][index] ?? null,
    getItem: key => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: key => values.delete(key),
    dump: () => Object.fromEntries(values)
  };
}

const app = join(dirname(fileURLToPath(import.meta.url)), '..', 'app');

test('Rustlings lab state migrates once from the old Learn key into the shared ledger', () => {
  const oldLearn = JSON.stringify({
    completed: { 'rl-intro': '2026-12-20T10:00:00.000Z' },
    drafts: { 'rl-intro': 'fn main() {}' },
    momentum: { ...freshMomentum(day), streak: 4, dailyReps: 2 },
    labs: { 'rl-intro': { passed: true, attempts: 1 } },
    retrievals: { 'rl-intro::q0': '42', 'rl-intro::q0:grade': 'good' },
    awards: { 'checkpoint:rl-intro': '2026-12-20T10:00:00.000Z' },
    xp: 120,
    combo: 3,
    bestCombo: 5,
    lastId: 'rl-intro'
  });
  const storage = memoryStorage({ 'codefield.learn.v1': oldLearn });

  const snapshot = rustlingsLabSnapshot(storage, { now: '2026-12-23T10:00:00.000Z' });
  assert.equal(snapshot.momentum.streak, 4);
  assert.equal(snapshot.momentum.dailyReps, 2);
  assert.deepEqual(snapshot.labs, { 'rl-intro': { passed: true, attempts: 1 } });
  assert.deepEqual(snapshot.retrievals, { 'rl-intro::q0': '42', 'rl-intro::q0:grade': 'good' });
  assert.deepEqual(snapshot.awards, { 'checkpoint:rl-intro': '2026-12-20T10:00:00.000Z' });
  assert.equal(snapshot.xp, 120);
  assert.equal(snapshot.combo, 3);
  assert.equal(snapshot.bestCombo, 5);
  assert.ok(storage.getItem(LEARNER_STATE_KEY), 'Rustlings state moves into the shared ledger');
  assert.equal(storage.getItem('codefield.learn.v1'), oldLearn, 'old Learn key stays read-only');
  assert.equal(readLearnerState(storage).progress.momentum.streak, 4);

  const saved = updateRustlingsLabState(storage, {
    momentum: { ...freshMomentum(day), streak: 5, dailyReps: 3 },
    labs: { 'rl-intro': { passed: true, attempts: 2 }, 'rl-match': { passed: true } },
    retrievals: { 'rl-intro::q0': '43' },
    awards: { 'checkpoint:rl-intro': '2026-12-20T10:00:00.000Z', 'checkpoint:rl-match': '2026-12-23T10:00:00.000Z' },
    xp: 170,
    combo: 0,
    bestCombo: 5
  }, { now: '2026-12-23T11:00:00.000Z' });
  assert.equal(saved, true);
  assert.equal(storage.getItem('codefield.learn.v1'), oldLearn, 'ledger writes do not touch the old Learn key');
  const after = rustlingsLabSnapshot(storage, { now: '2026-12-23T12:00:00.000Z' });
  assert.equal(after.momentum.streak, 5);
  assert.equal(after.momentum.dailyReps, 3);
  assert.equal(after.labs['rl-intro'].attempts, 2);
  assert.equal(after.labs['rl-match'].passed, true);
  assert.equal(after.retrievals['rl-intro::q0'], '43');
  assert.equal(after.awards['checkpoint:rl-match'], '2026-12-23T10:00:00.000Z');
  assert.equal(after.xp, 170);
  assert.equal(after.combo, 0);
  assert.equal(migrateLearnerState(storage, { write: true }).changed, false, 'further migration does not undo ledger writes');
});

test('Learn reads and writes Rustlings lab state through the ledger helpers', async () => {
  const learn = await readFile(join(app, 'learn.js'), 'utf8');
  assert.match(learn, /from '\.\/learner-state-migrate\.js'/);
  assert.match(learn, /import \{[^}]*rustlingsLabSnapshot[^}]*updateRustlingsLabState[^}]*\} from '\.\/learner-state-migrate\.js'/);
  assert.match(learn, /rustlingsLabSnapshot\(/);
  assert.match(learn, /updateRustlingsLabState\(/);
  assert.match(learn, /writeLearnProgress\(legacy\)/, 'the old Learn key keeps only the fields not moved to the ledger');
  const progress = await readFile(join(app, 'learn-progress.js'), 'utf8');
  assert.match(progress, /codefield\.learn\.v1/);
});
