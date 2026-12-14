import test from 'node:test';
import assert from 'node:assert/strict';
import {createRunJournal, sourceRevision} from '../app/run-journal.js';

function clockJournal(limit) {
  let time = 1000;
  const journal = createRunJournal({limit, now: () => time});
  return {journal, tick: (ms = 10) => { time += ms; return time; }};
}

test('sourceRevision is stable and changes with the source', () => {
  assert.equal(sourceRevision('puts 1'), sourceRevision('puts 1'));
  assert.notEqual(sourceRevision('puts 1'), sourceRevision('puts 2'));
  assert.equal(sourceRevision(undefined), sourceRevision(''));
  assert.match(sourceRevision('x'), /^rev-[0-9a-f]{8}$/);
});

test('begin gives a monotonic id per surface and trigger', () => {
  const {journal} = clockJournal();
  const first = journal.begin({surface: 'playground', revision: 'rev-a', language: 'ruby', trigger: 'manual'});
  const second = journal.begin({surface: 'playground', revision: 'rev-b', language: 'ruby', trigger: 'auto'});
  assert.match(first, /^playground-m\d+$/);
  assert.match(second, /^playground-a\d+$/);
  const snapshot = journal.snapshot();
  assert.equal(snapshot.entries.length, 2);
  assert.deepEqual(snapshot.pending, [first, second]);
  assert.deepEqual(snapshot.violations, []);
});

test('run ids count per surface and trigger', () => {
  const {journal} = clockJournal();
  assert.equal(journal.begin({surface: 'practice', trigger: 'manual'}), 'practice-m1');
  assert.equal(journal.begin({surface: 'practice', trigger: 'auto'}), 'practice-a1');
  assert.equal(journal.begin({surface: 'playground', trigger: 'auto'}), 'playground-a1');
  assert.equal(journal.begin({surface: 'practice', trigger: 'manual'}), 'practice-m2');
  journal.reset();
  assert.equal(journal.begin({surface: 'practice', trigger: 'manual'}), 'practice-m1');
});

test('release ends a dropped run so it is not left pending', () => {
  const {journal} = clockJournal();
  const id = journal.begin({surface: 'practice', revision: 'rev-a', trigger: 'manual'});
  journal.release(id, {status: 'superseded', revisionNow: 'rev-b'});
  const snapshot = journal.snapshot();
  assert.deepEqual(snapshot.pending, []);
  assert.equal(snapshot.entries[0].status, 'superseded');
  assert.equal(snapshot.entries[0].applied, false);
});

test('settle records the final output and the editor revision', () => {
  const {journal} = clockJournal();
  const id = journal.begin({surface: 'practice', revision: 'rev-a', language: 'python', trigger: 'manual'});
  journal.settle(id, {status: 'settle', output: '3', revisionNow: 'rev-a'});
  const [entry] = journal.snapshot().entries;
  assert.equal(entry.settled, true);
  assert.equal(entry.applied, true);
  assert.equal(entry.output, '3');
  assert.equal(entry.status, 'settle');
  assert.equal(entry.revisionNow, 'rev-a');
  assert.deepEqual(journal.snapshot().violations, []);
});

test('flags a stale apply when the editor changed during the run', () => {
  const {journal} = clockJournal();
  const id = journal.begin({surface: 'playground', revision: 'rev-old', language: 'ruby', trigger: 'manual'});
  journal.settle(id, {status: 'settle', output: 'old result', revisionNow: 'rev-new'});
  const [violation] = journal.snapshot().violations;
  assert.equal(violation.kind, 'stale-apply');
  assert.equal(violation.id, id);
  assert.equal(violation.startedRevision, 'rev-old');
  assert.equal(violation.editorRevisionAtApply, 'rev-new');
});

test('flags a duplicate apply when one run settles twice', () => {
  const {journal} = clockJournal();
  const id = journal.begin({surface: 'playground', revision: 'rev-a', trigger: 'manual'});
  journal.settle(id, {status: 'settle', output: 'first', revisionNow: 'rev-a'});
  journal.settle(id, {status: 'settle', output: 'second', revisionNow: 'rev-a'});
  const kinds = journal.snapshot().violations.map(item => item.kind);
  assert.equal(kinds.filter(kind => kind === 'duplicate-apply').length, 1);
  assert.equal(journal.snapshot().entries[0].applies, 2);
});

test('flags a late apply when a newer run lands first', () => {
  const {journal, tick} = clockJournal();
  const slow = journal.begin({surface: 'playground', revision: 'rev-a', trigger: 'manual'});
  tick(5);
  const fast = journal.begin({surface: 'playground', revision: 'rev-a', trigger: 'manual'});
  tick(5);
  journal.settle(fast, {status: 'settle', output: 'new', revisionNow: 'rev-a'});
  tick(5);
  journal.settle(slow, {status: 'settle', output: 'old', revisionNow: 'rev-a'});
  const late = journal.snapshot().violations.find(item => item.kind === 'late-apply');
  assert.equal(late.id, slow);
  assert.deepEqual(late.appliedAfter, [fast]);
});

test('flags an auto result that lands after a manual run started', () => {
  const {journal, tick} = clockJournal();
  const auto = journal.begin({surface: 'playground', revision: 'rev-a', trigger: 'auto'});
  tick(20);
  const manual = journal.begin({surface: 'playground', revision: 'rev-b', trigger: 'manual'});
  tick(20);
  journal.settle(auto, {status: 'settle', output: 'preview', revisionNow: 'rev-b'});
  tick(20);
  journal.settle(manual, {status: 'settle', output: 'run', revisionNow: 'rev-b'});
  const kinds = journal.snapshot().violations.map(item => item.kind);
  assert.ok(kinds.includes('auto-not-cancelled'));
});

test('release records a cancelled run without an output', () => {
  const {journal} = clockJournal();
  const id = journal.begin({surface: 'playground', revision: 'rev-a', trigger: 'manual'});
  journal.release(id, {status: 'cancelled', revisionNow: 'rev-b'});
  const [entry] = journal.snapshot().entries;
  assert.equal(entry.status, 'cancelled');
  assert.equal(entry.applied, false);
  assert.equal(entry.output, '');
  assert.deepEqual(journal.snapshot().violations, []);
});

test('the journal keeps a capped window and resets', () => {
  const {journal} = clockJournal(3);
  for (let index = 0; index < 5; index++) journal.begin({surface: 'practice', revision: 'rev-' + index, trigger: 'manual'});
  assert.equal(journal.snapshot().entries.length, 3);
  assert.equal(journal.snapshot().total, 3);
  journal.reset();
  assert.equal(journal.snapshot().entries.length, 0);
});

test('output is capped so a huge result cannot grow the journal', () => {
  const {journal} = clockJournal();
  const id = journal.begin({surface: 'practice', revision: 'rev-a', trigger: 'manual'});
  journal.settle(id, {status: 'settle', output: 'x'.repeat(2000), revisionNow: 'rev-a'});
  assert.ok(journal.snapshot().entries[0].output.length <= 401);
});
