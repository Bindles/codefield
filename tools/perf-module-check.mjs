// Performance evidence for the new card modules.
// Run: node tools/perf-module-check.mjs
//
// This is a model and source check. It does not claim browser timings.

import { performance } from 'node:perf_hooks';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { LEARNER_STATE_KEY, emptyLearnerState, recordLessonCompletion, updateLearnerState } from '../app/learner-state.js';
import { migrateLearnerState } from '../app/learner-state-migrate.js';
import { readHubLessonCompletions } from '../app/learn-hub.js';
import { pageFlow } from '../app/next-step.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const APP = resolve(ROOT, 'app');

function staticSourceClosure(entry) {
  const seen = new Set();
  let total = 0;
  const walk = file => {
    if (seen.has(file)) return;
    seen.add(file);
    total += statSync(file).size;
    const source = readFileSync(file, 'utf8');
    for (const match of source.matchAll(/from\s*['"](\.[^'"]+)['"]/g)) {
      const target = resolve(dirname(file), match[1]);
      try { if (statSync(target).isFile()) walk(target); } catch {}
    }
  };
  walk(resolve(ROOT, entry));
  return {
    total,
    files: [...seen].map(file => relative(ROOT, file).replaceAll('\\', '/')).sort()
  };
}

function memoryStorage(initial = {}) {
  const data = new Map(Object.entries(initial));
  return {
    get length() { return data.size; },
    key: index => [...data.keys()][index] ?? null,
    getItem: key => data.has(key) ? data.get(key) : null,
    setItem: (key, value) => data.set(key, String(value)),
    removeItem: key => data.delete(key)
  };
}

function ledgerWith(count) {
  let state = emptyLearnerState();
  for (let i = 0; i < count; i += 1) {
    state = recordLessonCompletion(state, {
      lessonId: `lesson-${i}`,
      language: 'javascript',
      surface: 'learn',
      at: new Date(2026, 0, 1, 0, i).toISOString()
    }).state;
  }
  return state;
}

function legacyLearn(count) {
  const completed = {};
  for (let i = 0; i < count; i += 1) {
    completed[`legacy-lesson-${i}:javascript`] = new Date(2026, 0, 2, 0, i).toISOString();
  }
  return JSON.stringify({
    completed, drafts: {}, labs: {}, retrievals: {}, awards: {},
    xp: 120, combo: 3, bestCombo: 9, lastId: 'legacy-lesson-0:javascript'
  });
}

function heavyStorage() {
  return memoryStorage({
    [LEARNER_STATE_KEY]: JSON.stringify(ledgerWith(120)),
    'codefield.learn.v1': legacyLearn(160),
    'codefield.practice.v1': JSON.stringify({
      attempts: Object.fromEntries(Array.from({ length: 120 }, (_, i) => [
        `slug-${i}`, { passed: i % 2 === 0, at: '2026-01-03T00:00:00.000Z', runs: 2 }
      ]))
    })
  });
}

function average(label, rounds, fn) {
  const started = performance.now();
  for (let i = 0; i < rounds; i += 1) fn(i);
  const ms = performance.now() - started;
  console.log(`${label}: ${(ms / rounds).toFixed(3)} ms/round`);
}

const closure = staticSourceClosure('app/next-step.js');
const badImports = ['app/learn-hub.js', 'app/learner-state-migrate.js'].filter(file => closure.files.includes(file));
console.log(`next-step static closure: ${closure.total} bytes in ${closure.files.length} files`);
if (badImports.length) {
  console.error(`next-step imports heavy Learn modules: ${badImports.join(', ')}`);
  process.exitCode = 1;
}

const statusClosure = staticSourceClosure('app/status-message.js');
console.log(`status-message static closure: ${statusClosure.total} bytes in ${statusClosure.files.length} files`);
const statusBad = ['app/capability-registry.js', 'app/runtime-registry.js']
  .filter(file => statusClosure.files.includes(file));
if (statusBad.length) {
  console.error(`status-message imports frozen or unused modules: ${statusBad.join(', ')}`);
  process.exitCode = 1;
}

const outputClosure = staticSourceClosure('app/run-output.js');
console.log(`run-output static closure: ${outputClosure.total} bytes in ${outputClosure.files.length} files`);
const outputBad = ['app/status-message.js', 'app/status-view.js']
  .filter(file => outputClosure.files.includes(file));
if (outputBad.length) {
  console.error(`run-output imports a status layer: ${outputBad.join(', ')}`);
  process.exitCode = 1;
}

const routeBytes = readdirSync(APP)
  .filter(name => /^route-.*\.(?:js)$/.test(name))
  .reduce((sum, name) => sum + statSync(resolve(APP, name)).size, 0);
console.log(`built route JS total: ${routeBytes} bytes`);

const empty = memoryStorage({ [LEARNER_STATE_KEY]: JSON.stringify(ledgerWith(120)) });
average('migrate ledger only (no legacy keys)', 200, () => migrateLearnerState(empty, { write: false }));

const heavy = heavyStorage();
average('migrate ledger + legacy learn/practice', 30, () => migrateLearnerState(heavy, { write: false }));

const hub = heavyStorage();
average('readHubLessonCompletions with ledger + legacy', 30, () => readHubLessonCompletions(hub));

const fresh = memoryStorage({ 'codefield.learn.v1': legacyLearn(160) });
average('first migration of fresh legacy profile', 30, () => migrateLearnerState(fresh, { write: false }));

const updates = memoryStorage({ [LEARNER_STATE_KEY]: JSON.stringify(ledgerWith(120)) });
average('updateLearnerState on 120-lesson ledger', 100, index => updateLearnerState(updates, {
  id: `bench:${index}`,
  kind: 'visit',
  surface: 'app',
  targetId: 'bench',
  at: '2026-02-01T00:00:00.000Z'
}, { now: '2026-02-01T00:00:00.000Z' }));

const flowState = ledgerWith(120);
average('pageFlow on 120-lesson ledger', 100, () => pageFlow({
  state: flowState,
  surface: 'playground',
  context: { language: 'javascript' }
}));
