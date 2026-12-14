import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PROFILE_NAMES,
  PROFILE_SPECS,
  QUOTA_STEPS,
  PADDING_KEY,
  PROBE_KEY,
  DRAFT_KEY,
  WORKSPACE_KEY,
  PRACTICE_KEY,
  buildSeedPlan,
  buildSeedScript,
  normalizeText,
  signatureOf,
  compareSignatures,
  checkExpectations
} from '../tools/qa-profiles.mjs';

test('defines exactly the three QA01 profiles', () => {
  assert.deepEqual(PROFILE_NAMES, ['clean', 'returning', 'quota-bound']);
  assert.equal(PROFILE_SPECS.clean.expect.storedDraft, false);
  assert.equal(PROFILE_SPECS.returning.expect.storedDraft, true);
  assert.equal(PROFILE_SPECS['quota-bound'].quota, true);
});

test('the seed plan is stable across two builds of the module', async () => {
  const first = JSON.stringify(buildSeedPlan('returning'));
  const second = JSON.stringify(buildSeedPlan('returning'));
  assert.equal(first, second);
  const fresh = await import(new URL('../tools/qa-profiles.mjs', import.meta.url).href + '?fresh=1');
  assert.equal(JSON.stringify(fresh.buildSeedPlan('returning')), first);
});

test('the returning fixture writes the keys the app reads', () => {
  const plan = buildSeedPlan('returning');
  assert.deepEqual(Object.keys(plan.keys).sort(), [PRACTICE_KEY, WORKSPACE_KEY, DRAFT_KEY].sort());
  const workspace = JSON.parse(plan.keys[WORKSPACE_KEY]);
  assert.equal(workspace.language, 'python');
  assert.equal(workspace.versions.length, 1);
  assert.equal(workspace.versions[0].name, 'Baseline');
  const draft = JSON.parse(plan.keys[DRAFT_KEY]);
  assert.equal(draft.language, 'python');
  assert.match(draft.code, /two-sum|nums/i);
  const practice = JSON.parse(plan.keys[PRACTICE_KEY]);
  assert.equal(practice.attempts['two-sum'].passed, true);
  assert.equal(practice.drafts['two-sum:python'], draft.code);
  assert.deepEqual(plan.library, {name: 'solve.py', language: 'python', code: draft.code});
});

test('the clean fixture writes no stored work', () => {
  const plan = buildSeedPlan('clean');
  assert.deepEqual(plan.keys, {});
  assert.equal(plan.library, null);
  assert.equal(plan.quota, false);
});

test('the quota fixture fills from large to small and ends under one probe', () => {
  assert.ok(QUOTA_STEPS.length >= 5);
  for (let index = 1; index < QUOTA_STEPS.length; index++) {
    assert.ok(QUOTA_STEPS[index] < QUOTA_STEPS[index - 1], 'steps must shrink');
  }
  assert.ok(QUOTA_STEPS.every(step => Number.isInteger(step) && step > 0));
  assert.ok(QUOTA_STEPS.at(-1) <= 4, 'the last gap must be smaller than the probe');
  const plan = buildSeedPlan('quota-bound');
  assert.equal(plan.quota, true);
  assert.equal(plan.paddingKey, PADDING_KEY);
  assert.equal(plan.probeKey, PROBE_KEY);
});

test('the seed script carries the plan and no outer variables', () => {
  const script = buildSeedScript('quota-bound');
  assert.match(script, /codefield\.qa\.padding/);
  assert.match(script, /codefield\.qa\.probe/);
  assert.match(script, /workspace-library\.js/);
  assert.doesNotThrow(() => new Function('return ' + script));
});

test('normalization removes volatile ids and timestamps only', () => {
  assert.equal(normalizeText('Saved 2026-12-01T09:05:00.000Z now'), 'Saved <iso> now');
  assert.equal(normalizeText('12/1/2026, 9:05:00 AM'), '<time>');
  assert.equal(normalizeText('id 57039877-4503-4d11-aebb-43ef152fb350 done'), 'id <id> done');
  assert.equal(normalizeText('two-sum 42'), 'two-sum 42');
  assert.equal(normalizeText('57039877-4503-4d11-aebb-43ef152fb350'), normalizeText('ecd436d9-4f8f-4762-817d-a776680e31ff'));
});

test('stored history entries carry the result the app restores', () => {
  const workspace = JSON.parse(buildSeedPlan('returning').keys[WORKSPACE_KEY]);
  assert.equal(workspace.history.length, 1);
  assert.equal(workspace.history[0].result.value, '[0,1]');
  assert.equal(workspace.history[0].result.ok, true);
});

function capture(overrides = {}) {
  return {
    title: 'Codefield — See your code think.',
    heading: 'Playground',
    language: 'python',
    fileName: 'playground.py',
    saveStatus: 'Saved locally',
    bodyText: 'nums = [2, 7, 11, 15]  target = 9',
    editorText: 'nums = [2, 7, 11, 15]',
    versionOptions: ['Choose a version', 'Baseline · python · 12/1/2026, 9:05:00 AM'],
    storage: [
      [WORKSPACE_KEY, '{"language":"python"}'],
      [DRAFT_KEY, '{"language":"python","code":"nums = [2, 7, 11, 15]"}']
    ],
    ...overrides
  };
}

test('the same capture gives the same signature', () => {
  const left = signatureOf(capture(), {consoleErrors: []});
  const right = signatureOf(capture(), {consoleErrors: []});
  assert.deepEqual(left, right);
  assert.equal(compareSignatures(left, right).identical, true);
});

test('a changed outcome gives a visible difference', () => {
  const left = signatureOf(capture());
  const right = signatureOf(capture({language: 'ruby', bodyText: 'p [0, 1]', editorText: 'values = [2, 7, 11, 15]'}));
  const result = compareSignatures(left, right);
  assert.equal(result.identical, false);
  assert.deepEqual(result.diffs.map(diff => diff.field).sort(), ['bodyHash', 'bodyLength', 'editorHash', 'editorLength', 'language']);
});

test('a missing capture is an error signature, not a silent pass', () => {
  const signature = signatureOf({__error: 'evaluate failed'});
  assert.match(signature.error, /evaluate failed/);
  assert.equal(compareSignatures(signature, signatureOf(capture())).identical, false);
});

test('fixture expectations catch a wrong language and a missing draft', () => {
  const good = signatureOf(capture());
  const seeded = {keys: [PRACTICE_KEY, WORKSPACE_KEY, DRAFT_KEY], quota: null};
  assert.ok(checkExpectations('returning', good, seeded).every(check => check.ok));
  const badLanguage = checkExpectations('returning', good, seeded).find(check => check.name === 'language');
  assert.equal(badLanguage.ok, true);
  const wrong = signaturish({language: 'ruby'});
  assert.equal(checkExpectations('returning', wrong, seeded).find(check => check.name === 'language').ok, false);
  const missing = checkExpectations('returning', good, {keys: [WORKSPACE_KEY], quota: null});
  assert.equal(missing.find(check => check.name === 'stored draft').ok, false);
});

function signaturish(overrides) {
  return {...signatureOf(capture()), ...overrides};
}
