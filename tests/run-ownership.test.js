import test from 'node:test';
import assert from 'node:assert/strict';
import {createRunOwner} from '../app/run-owner.js';

function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

test('a manual run cancels the pending auto run', () => {
  const owner = createRunOwner();
  const auto = owner.begin({trigger: 'auto', revision: 'rev-a'});
  const manual = owner.begin({trigger: 'manual', revision: 'rev-b'});
  assert.equal(owner.shouldApply(auto, {revisionNow: 'rev-a'}), false);
  assert.equal(owner.shouldApply(manual, {revisionNow: 'rev-b'}), true);
  assert.equal(owner.log().find(item => item.id === auto).cancelled, 'manual');
});

test('an auto run does not start while a manual run is pending', () => {
  const owner = createRunOwner();
  const manual = owner.begin({trigger: 'manual', revision: 'rev-a'});
  assert.equal(owner.begin({trigger: 'auto', revision: 'rev-a'}), null);
  assert.equal(owner.isCurrent(manual), true);
});

test('a newer run supersedes the older one', () => {
  const owner = createRunOwner();
  const first = owner.begin({trigger: 'manual', revision: 'rev-a'});
  const second = owner.begin({trigger: 'manual', revision: 'rev-b'});
  assert.equal(owner.shouldApply(first, {revisionNow: 'rev-a'}), false);
  assert.equal(owner.shouldApply(second, {revisionNow: 'rev-b'}), true);
});

test('a result from an older revision never applies', () => {
  const owner = createRunOwner();
  const id = owner.begin({trigger: 'manual', revision: 'rev-old'});
  assert.equal(owner.shouldApply(id, {revisionNow: 'rev-new'}), false);
  assert.equal(owner.shouldApply(id, {revisionNow: 'rev-old'}), true);
});

test('a cancelled run cannot apply even when it settles last', () => {
  const owner = createRunOwner();
  const id = owner.begin({trigger: 'auto', revision: 'rev-a'});
  owner.cancel(id, 'cancelled');
  assert.equal(owner.shouldApply(id, {revisionNow: 'rev-a'}), false);
  assert.equal(owner.settle(id), true);
  assert.equal(owner.snapshot().applied, false);
});

test('a settled run cannot apply twice', () => {
  const owner = createRunOwner();
  const id = owner.begin({trigger: 'manual', revision: 'rev-a'});
  assert.equal(owner.settle(id), true);
  assert.equal(owner.shouldApply(id, {revisionNow: 'rev-a'}), false);
  assert.equal(owner.settle(id), false);
});

test('cancel refuses a settled run and accepts a pending one', () => {
  const owner = createRunOwner();
  const done = owner.begin({trigger: 'manual', revision: 'rev-a'});
  owner.settle(done);
  assert.equal(owner.cancel(done), false);
  const pending = owner.begin({trigger: 'manual', revision: 'rev-b'});
  assert.equal(owner.cancel(pending), true);
  assert.equal(owner.isCurrent(pending), false);
});

test('the log is capped so a long session cannot grow it', () => {
  const owner = createRunOwner();
  for (let index = 0; index < 120; index++) owner.begin({trigger: 'manual', revision: 'rev-' + index});
  assert.equal(owner.log().length, 100);
});

test('100 reordered completions apply exactly one current result each', () => {
  const random = seeded(20261214);
  let applied = 0;
  let stale = 0;
  let cancelled = 0;
  for (let round = 0; round < 100; round++) {
    const owner = createRunOwner();
    const b = owner.begin({trigger: 'auto', revision: 'rev-b'});
    const a = owner.begin({trigger: 'manual', revision: 'rev-a'});
    const c = owner.begin({trigger: 'manual', revision: 'rev-c'});
    const runs = [
      {id: a, revision: 'rev-a'},
      {id: b, revision: 'rev-b'},
      {id: c, revision: 'rev-c'}
    ];
    // A deterministic shuffle of the completion order.
    for (let index = runs.length - 1; index > 0; index--) {
      const swap = Math.floor(random() * (index + 1));
      [runs[index], runs[swap]] = [runs[swap], runs[index]];
    }
    let applies = 0;
    for (const run of runs) {
      if (run.id === null) continue;
      const revisionNow = run.revision === 'rev-a' && random() < 0.5 ? 'rev-c' : run.revision;
      if (owner.shouldApply(run.id, {revisionNow})) {
        applies += 1;
        applied += 1;
        assert.equal(run.id, c, 'only the newest manual run may apply');
      } else if (run.id === a) {
        stale += 1;
      } else if (run.id === b) {
        cancelled += 1;
      }
      owner.settle(run.id);
    }
    assert.equal(applies, 1, 'round ' + round + ' applied ' + applies + ' results');
  }
  assert.equal(applied, 100);
  assert.equal(stale, 100);
  assert.equal(cancelled, 100);
});
