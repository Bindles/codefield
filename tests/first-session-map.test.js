import test from 'node:test';
import assert from 'node:assert/strict';
import {JOURNEYS, STEP_LABELS, rankFriction, formatTable} from '../tools/first-session-map.mjs';

const step = (id, ms, ok = true) => ({id, label: STEP_LABELS[id], ms, ok, note: ''});
const run = (journey, steps) => ({journey, steps});

test('every journey step has a label and a known id', () => {
  for (const journey of Object.values(JOURNEYS)) {
    assert.ok(journey.id);
    assert.ok(journey.url.startsWith('/app/'));
    for (const id of journey.steps) {
      assert.ok(STEP_LABELS[id], 'Missing label for ' + id);
    }
  }
});

test('the practice journey drops the picker-only steps', () => {
  assert.ok(JOURNEYS.playground.steps.includes('find-problem'));
  assert.ok(JOURNEYS.playground.steps.includes('open-problem'));
  assert.ok(!JOURNEYS.practice.steps.includes('find-problem'));
  assert.deepEqual(JOURNEYS.practice.steps, ['start-app', 'run-example', 'provoke-error', 'recover-error']);
});

test('rankFriction orders by mean time and shares sum to one', () => {
  const rows = rankFriction([
    run('playground', [step('start-app', 1000), step('run-example', 300), step('recover-error', 200)]),
    run('practice', [step('start-app', 1400), step('run-example', 500)])
  ]);
  assert.deepEqual(rows.map(row => row.id), ['start-app', 'run-example', 'recover-error']);
  assert.equal(rows[0].meanMs, 1200);
  assert.equal(rows[0].medianMs, 1200);
  assert.equal(rows[0].maxMs, 1400);
  assert.equal(rows[0].samples, 2);
  const total = rows.reduce((sum, row) => sum + row.share, 0);
  assert.ok(Math.abs(total - 1) < 1e-9);
  assert.ok(rows[0].share > rows[1].share);
});

test('failed steps keep no invented time and sort last', () => {
  const rows = rankFriction([
    run('playground', [step('start-app', 900), step('recover-error', 0, false), step('recover-error', 0, false)]),
    run('practice', [step('start-app', 700), step('recover-error', 400)])
  ]);
  const failed = rows.at(-1);
  assert.equal(failed.id, 'recover-error');
  assert.equal(failed.meanMs, 400, 'one successful sample still counts');
  assert.equal(failed.medianMs, 400);
  assert.equal(failed.failed, 2);

  const allFailed = rankFriction([run('practice', [step('provoke-error', 0, false)])]);
  assert.equal(allFailed[0].meanMs, null);
  assert.equal(allFailed[0].maxMs, null);
  assert.equal(allFailed[0].failed, 1);
});

test('a step with no samples has no share', () => {
  const rows = rankFriction([run('practice', [step('start-app', 500), step('provoke-error', 0, false)])]);
  const failed = rows.find(row => row.id === 'provoke-error');
  assert.equal(failed.share, undefined);
});

test('formatTable prints a ranked, readable table', () => {
  const rows = rankFriction([
    run('playground', [step('start-app', 1000), step('run-example', 300)]),
    run('practice', [step('provoke-error', 0, false)])
  ]);
  const table = formatTable(rows);
  const lines = table.split('\n');
  assert.match(lines[0], /^# \| Step \| Median ms \| Mean ms/);
  assert.match(lines[1], /^---/);
  assert.equal(lines.length, 2 + rows.length);
  assert.match(lines[2], /^1 \| Open the app/);
  assert.match(table, /—/);
});
