// Local-only state for the Learning Lab. Nothing here is sent anywhere.
// The state lives in the U03 learner ledger; old learning-lab values migrate
// once and stay read-only for rollback.

import { readLearnerState, writeLearnerState } from './learner-state.js';
import { migrateLearnerState } from './learner-state-migrate.js';

function safeStorage() {
  try { return globalThis.localStorage; } catch { return null; }
}

function ledgerState(storage) {
  if (!storage) return null;
  const migrated = migrateLearnerState(storage, { write: true });
  return migrated.changed && !migrated.saved ? migrated.state : readLearnerState(storage);
}

function plainState(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? JSON.parse(JSON.stringify(value)) : {};
}

export function readLearningLabState(storage = safeStorage()) {
  const ledger = ledgerState(storage);
  return plainState(ledger?.progress?.learningLab);
}

export function writeLearningLabState(next, storage = safeStorage()) {
  if (!storage || !next || typeof next !== 'object' || Array.isArray(next)) return false;
  const ledger = ledgerState(storage);
  if (!ledger) return false;
  ledger.progress.learningLab = plainState(next);
  return writeLearnerState(storage, ledger, { now: new Date().toISOString() });
}

export const state = readLearningLabState();
state.myth ||= {};
state.interleave ||= {};

let saveTimer = 0;
export function saveState() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    writeLearningLabState(state);
  }, 120);
}
