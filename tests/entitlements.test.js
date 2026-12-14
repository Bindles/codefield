import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  FEATURES,
  PLANS,
  PRICING,
  assertMatrix,
  can,
  feature,
  featuresFor,
  proFeatures
} from '../app/entitlements.js';

test('the Playground and the share link stay free', () => {
  assert.equal(can('free', 'playground'), true);
  assert.equal(can('free', 'share-snapshot'), true);
  assert.equal(can('pro', 'playground'), true);
});

test('a free plan cannot open a Pro feature', () => {
  for (const item of proFeatures()) {
    assert.equal(can('free', item.id), false, item.id + ' must not be free');
    assert.equal(can('pro', item.id), true, item.id + ' must open for Pro');
  }
});

test('an unknown plan or feature is denied', () => {
  assert.equal(can('gold', 'playground'), false);
  assert.equal(can('free', 'does-not-exist'), false);
  assert.equal(feature('does-not-exist'), null);
});

test('featuresFor lists exactly the plan it is given', () => {
  assert.deepEqual(featuresFor('free').map(item => item.id), FEATURES.filter(item => item.plan === 'free').map(item => item.id));
  assert.equal(featuresFor('pro').length, FEATURES.length);
  assert.deepEqual(featuresFor('gold'), []);
  assert.ok(featuresFor('free').every(item => item.plan === 'free'));
});

test('the matrix is valid and every Pro feature has a card', () => {
  assert.equal(assertMatrix(), true);
  for (const item of proFeatures()) assert.equal(item.enforcement.kind, 'card', item.id);
});

test('every card reference exists in the current kanban', () => {
  const text = fs.readFileSync('docs/WORKSPACE-KANBAN.md', 'utf8');
  const ids = new Set([...text.matchAll(/^\| ([A-Z]+\d+) \|/gm)].map(match => match[1]));
  assert.equal(assertMatrix({cardIds: ids}), true);
});

test('a duplicate feature id is rejected', () => {
  const broken = [...FEATURES, {...FEATURES[0], label: 'copy'}];
  assert.throws(() => assertMatrix({features: broken}), /Duplicate feature id/);
});

test('a Pro feature that points at existing code is rejected', () => {
  const broken = FEATURES.map(item => item.id === 'track-full'
    ? {...item, enforcement: {kind: 'code', ref: 'app/app.js'}}
    : item);
  assert.throws(() => assertMatrix({features: broken}), /paid feature needs a card/i);
});

test('a missing card is rejected', () => {
  const cards = new Set(['HV02']);
  assert.throws(() => assertMatrix({cardIds: cards}), /missing card/);
});

test('every feature has a label, a plan and a check', () => {
  for (const item of FEATURES) {
    assert.ok(item.label.length > 3, item.id);
    assert.ok(PLANS[item.plan], item.id);
    assert.ok(item.check.length > 3, item.id);
    assert.ok(item.enforcement.ref.length > 2, item.id);
  }
});

test('the price is a hypothesis, not a live charge', () => {
  assert.equal(PRICING.status, 'hypothesis');
  assert.equal(PLANS.pro.price, null);
});
