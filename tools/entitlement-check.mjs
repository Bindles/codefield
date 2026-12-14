// Check the free and Pro entitlement matrix against the repository.
//
// It fails when a feature has no plan, no enforcement, no check, or points at
// a card that does not exist. It also enforces two product rules: the
// Playground and the share link stay free.

import fs from 'node:fs';
import {FEATURES, PLANS, PRICING, assertMatrix, can} from '../app/entitlements.js';

const KANBAN = 'docs/WORKSPACE-KANBAN.md';

function cardIds() {
  const text = fs.readFileSync(KANBAN, 'utf8');
  const ids = new Set();
  for (const line of text.split(/\r?\n/)) {
    const match = line.match(/^\| ([A-Z]+\d+) \|/);
    if (match) ids.add(match[1]);
  }
  return ids;
}

const cards = cardIds();
const problems = [];

try {
  assertMatrix({cardIds: cards});
} catch (error) {
  problems.push(error.message);
}

for (const item of FEATURES) {
  if (item.enforcement.kind === 'code' && !fs.existsSync(item.enforcement.ref)) {
    problems.push(item.id + ' points at a missing file: ' + item.enforcement.ref);
  }
}

if (PRICING.status !== 'hypothesis') {
  problems.push('The price must stay a hypothesis until PA02. Status is ' + PRICING.status);
}
if (!can('free', 'playground') || !can('free', 'share-snapshot')) {
  problems.push('The Playground and the share link must stay free.');
}

const pro = FEATURES.filter(item => item.plan === 'pro');
const free = FEATURES.filter(item => item.plan === 'free');

console.log('Plans: ' + Object.values(PLANS).map(plan => plan.id).join(', '));
console.log('Features: ' + FEATURES.length + ' | free: ' + free.length + ' | Pro: ' + pro.length);
console.log('Price: ' + (PRICING.status === 'hypothesis' ? 'hypothesis, not live' : PRICING.status));
console.log('');
console.log('FEATURE'.padEnd(22) + 'PLAN'.padEnd(7) + 'ENFORCED BY');
for (const item of FEATURES) {
  const by = item.enforcement.kind === 'card' ? 'card ' + item.enforcement.ref : item.enforcement.ref;
  console.log(item.id.padEnd(22) + item.plan.padEnd(7) + by);
}

if (problems.length) {
  console.error('\nProblems: ' + problems.length);
  for (const problem of problems) console.error('  · ' + problem);
  process.exitCode = 1;
} else {
  console.log('\nEntitlement matrix is consistent: every feature names a plan, a gate and a check.');
}
