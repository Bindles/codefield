import test from 'node:test';
import assert from 'node:assert/strict';
import {shouldShowFreeNudge} from '../app/free-ai-nudge.js';

test('a clean first visit shows the free AI nudge', () => {
  assert.equal(shouldShowFreeNudge(), true);
  assert.equal(shouldShowFreeNudge({online: true, serverReady: false}), true);
});

test('the nudge stays away after a dismissal or a saved choice', () => {
  assert.equal(shouldShowFreeNudge({dismissed: true}), false);
  assert.equal(shouldShowFreeNudge({hasSavedChoice: true}), false);
});

test('the nudge stays away offline or when a server model is ready', () => {
  assert.equal(shouldShowFreeNudge({online: false}), false);
  assert.equal(shouldShowFreeNudge({serverReady: true}), false);
});
