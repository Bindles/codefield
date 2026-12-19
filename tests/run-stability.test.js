import test from 'node:test';
import assert from 'node:assert/strict';
import {
  STALE_DRAFT_NOTE,
  STALE_RUN_NOTE,
  completionAnnouncement,
  outputStatusLabel,
  practiceRunStatus,
  practiceStaleBanner,
  shortReason,
  staleAnnouncement
} from '../app/run-stability.js';

test('output status keeps old output marked stale while a rerun is busy', () => {
  assert.equal(outputStatusLabel({busy: true, hasOutput: true}), 'RUNNING · PREVIOUS OUTPUT STALE');
  assert.equal(outputStatusLabel({busy: true, hasOutput: false}), 'RUNNING');
  assert.equal(outputStatusLabel({busy: false, stale: true, hasOutput: true}), 'STALE');
  assert.equal(outputStatusLabel({busy: false, stale: false, hasOutput: true}), '');
});

test('practice busy status differs when there is no previous result', () => {
  assert.equal(practiceRunStatus({hasOutput: true}), 'Running · previous result is stale');
  assert.equal(practiceRunStatus({hasOutput: false}), 'Running…');
});

test('practice stale banner is only shown when old results exist', () => {
  assert.equal(practiceStaleBanner({busy: false, hasOutput: false}), '');
  assert.equal(practiceStaleBanner({busy: true, hasOutput: false}), '');
  assert.equal(practiceStaleBanner({busy: true, hasOutput: true}), 'RUNNING · PREVIOUS RESULT IS STALE');
  assert.equal(practiceStaleBanner({busy: false, hasOutput: true}), 'STALE · PREVIOUS RESULT IS FROM AN EARLIER DRAFT');
});

test('playground completion is one short message', () => {
  assert.equal(completionAnnouncement({surface: 'playground'}), 'Run complete. Program finished.');
});

test('practice completion includes the pass count once', () => {
  assert.equal(completionAnnouncement({surface: 'practice', passed: 3, total: 4}), 'Run complete. 3 of 4 examples passed.');
  assert.equal(completionAnnouncement({surface: 'practice', passed: 1, total: 1}), 'Run complete. 1 of 1 example passed.');
  assert.equal(completionAnnouncement({surface: 'practice'}), 'Run complete. Examples finished.');
});

test('failed completion uses the first meaningful error line', () => {
  assert.equal(
    completionAnnouncement({surface: 'practice', ok: false, error: '\n  SyntaxError: unexpected end\n  at line 2', passed: 0, total: 2}),
    'Run failed. SyntaxError: unexpected end'
  );
  assert.equal(completionAnnouncement({ok: false, error: ''}), 'Run failed.');
});

test('stale announcements name the dropped result and the old output', () => {
  assert.match(staleAnnouncement('run'), /dropped/);
  assert.match(staleAnnouncement('run'), /stale/);
  assert.equal(staleAnnouncement('draft'), 'Draft changed. The previous result is stale.');
  assert.ok(STALE_RUN_NOTE.length > 0);
  assert.ok(STALE_DRAFT_NOTE.length > 0);
});

test('shortReason trims, takes one line and bounds the length', () => {
  assert.equal(shortReason('\n\n  Boom  \nmore detail'), 'Boom');
  assert.equal(shortReason(null), '');
  const long = 'x'.repeat(200);
  const trimmed = shortReason(long, 40);
  assert.equal(trimmed.length, 40);
  assert.ok(trimmed.endsWith('…'));
  assert.equal(shortReason(long, 5).length, 20);
});
