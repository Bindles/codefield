import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, existsSync} from 'node:fs';

const playbook = JSON.parse(readFileSync('docs/performance-playbook.json', 'utf8'));
const schema = JSON.parse(readFileSync('docs/performance-playbook.schema.json', 'utf8'));
const budget = JSON.parse(readFileSync('docs/perf-budget.json', 'utf8'));
const markdown = readFileSync('docs/performance-playbook.md', 'utf8');

const principleIds = new Set(playbook.principles.map(x => x.id));
const experimentIds = new Set(playbook.experiments.map(x => x.id));
const deadEndIds = new Set(playbook.dead_ends.map(x => x.id));
const surpriseIds = new Set(playbook.surprises.map(x => x.id));
const ruleIds = new Set(playbook.rules.map(x => x.id));

test('playbook JSON matches its schema contract', () => {
  assert.equal(playbook.schema_version, 1);
  assert.equal(playbook.id, 'codefield-performance-playbook');
  assert.match(playbook.updated, /^\d{4}-\d{2}-\d{2}$/);
  for (const key of schema.required) {
    assert.ok(key in playbook, 'missing required top-level key: ' + key);
  }
  assert.equal(playbook.campaign.schema, 'docs/performance-playbook.schema.json');
  assert.equal(playbook.campaign.test, 'tests/performance-playbook.test.js');
  assert.ok(existsSync(playbook.campaign.schema));
  assert.ok(existsSync(playbook.campaign.human_guide));
  assert.ok(existsSync(playbook.campaign.raw_notes));
  assert.ok(existsSync(playbook.campaign.budget));
});

test('all playbook IDs are unique and cross-references resolve', () => {
  const groups = [
    ['principle', playbook.principles],
    ['experiment', playbook.experiments],
    ['dead end', playbook.dead_ends],
    ['surprise', playbook.surprises],
    ['rule', playbook.rules]
  ];
  const seen = new Map();
  for (const [kind, items] of groups) {
    for (const item of items) {
      assert.ok(item.id, kind + ' missing id');
      assert.ok(!seen.has(item.id), 'duplicate id ' + item.id + ' in ' + kind + ' and ' + seen.get(item.id));
      seen.set(item.id, kind);
    }
  }
  const quickIds = new Set([...experimentIds, ...deadEndIds, ...surpriseIds]);
  for (const [group, ids] of Object.entries(playbook.quick_reference)) {
    assert.ok(Array.isArray(ids) && ids.length > 0, 'empty quick_reference.' + group);
    for (const id of ids) assert.ok(quickIds.has(id), 'quick_reference.' + group + ' has unknown id ' + id);
  }
  for (const rule of playbook.rules) {
    assert.ok(principleIds.has(rule.principle), rule.id + ' has unknown principle ' + rule.principle);
    assert.ok(rule.actions.length > 0 && rule.anti_patterns.length > 0, rule.id + ' needs actions and anti_patterns');
    for (const id of rule.evidence_ids) assert.ok(experimentIds.has(id), rule.id + ' has unknown evidence id ' + id);
  }
  assert.ok(ruleIds.size >= 10);
});

test('required fields are present on every playbook record', () => {
  const expFields = schema.properties.experiments.items.required;
  for (const exp of playbook.experiments) {
    for (const field of expFields) assert.ok(field in exp, exp.id + ' missing ' + field);
    assert.match(exp.date, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(['kept', 'reverted', 'rejected', 'analysis', 'partial'].includes(exp.verdict), exp.id + ' bad verdict');
  }
  for (const dead of playbook.dead_ends) {
    for (const field of schema.properties.dead_ends.items.required) assert.ok(field in dead, dead.id + ' missing ' + field);
  }
  for (const surprise of playbook.surprises) {
    for (const field of schema.properties.surprises.items.required) assert.ok(field in surprise, surprise.id + ' missing ' + field);
  }
  for (const rule of playbook.rules) {
    for (const field of schema.properties.rules.items.required) assert.ok(field in rule, rule.id + ' missing ' + field);
  }
  for (const key of schema.properties.checklists.required) {
    assert.ok(Array.isArray(playbook.checklists[key]) && playbook.checklists[key].length > 0, 'missing checklist ' + key);
  }
});

test('metric entries are structured and headline experiments carry them', () => {
  const headline = [
    'exp-static-shell-hydration',
    'exp-zero-request-shell',
    'exp-font-diet',
    'exp-deferred-template-late-css',
    'exp-editor-paint-rewrite',
    'exp-editor-sync-10x',
    'exp-startup-intent-split',
    'exp-boot-graph-split',
    'exp-deployed-repeat-cache',
    'exp-lazy-editor-files',
    'exp-runtime-lazy-workers',
    'exp-standalone-index-build'
  ];
  for (const id of headline) {
    const exp = playbook.experiments.find(x => x.id === id);
    assert.ok(exp && exp.metrics && Object.keys(exp.metrics).length > 0, id + ' needs metrics');
  }
  for (const exp of playbook.experiments) {
    if (!exp.metrics) continue;
    for (const [name, metric] of Object.entries(exp.metrics)) {
      assert.ok(metric && typeof metric === 'object', exp.id + '.' + name + ' is not an object');
      for (const field of ['before', 'after', 'unit', 'change']) {
        assert.ok(field in metric, exp.id + '.' + name + ' missing ' + field);
      }
      assert.ok(['number', 'string'].includes(typeof metric.before), exp.id + '.' + name + ' bad before');
      assert.ok(['number', 'string'].includes(typeof metric.after), exp.id + '.' + name + ' bad after');
    }
  }
});

test('headline scoreboard matches the budget record and labels the baseline transfer', () => {
  const final = playbook.scoreboard.final_first_paint;
  const measured = budget.measured;
  assert.equal(final.load_ms, measured.loadMs);
  assert.equal(final.lcp_ms, measured.lcpMs);
  assert.equal(final.heap_mb, measured.heapUsedMB);
  assert.equal(final.transfer_kib, measured.transferKiB);
  assert.equal(final.resources, measured.resources);
  assert.equal(final.longest_long_task_ms, measured.longTaskMs);
  assert.match(final.label, new RegExp(measured.build.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.equal(playbook.scoreboard.limits.load_ms, budget.limits.loadMs);
  assert.equal(playbook.scoreboard.limits.lcp_ms, budget.limits.lcpMs);
  assert.equal(playbook.scoreboard.limits.heap_mb, budget.limits.heapUsedMB);
  assert.equal(playbook.scoreboard.limits.transfer_kib, budget.limits.transferKiB);
  assert.equal(playbook.scoreboard.limits.resources, budget.limits.resources);
  assert.equal(playbook.scoreboard.limits.long_task_ms, budget.limits.longTaskMs);
  assert.equal(playbook.scoreboard.baseline.document_included, false);
  assert.equal(final.document_included, true);
  assert.equal(final.dom_nodes, undefined);
  assert.match(playbook.scoreboard.baseline.transfer_note, /resource-only/i);
  assert.match(playbook.scoreboard.improvement.transfer, /50x/);
  assert.equal(playbook.scoreboard.ladder[0].document_included, false);
  assert.ok(playbook.scoreboard.ladder.slice(1).every(row => row.document_included === true));
});

test('human guide contains the main answers and links the machine companion', () => {
  for (const heading of [
    '# Codefield performance playbook',
    '## The short version',
    '## The seven-rule speed ladder',
    '## Which were most impactful, and which would I use again?',
    '## Which surprised me?',
    '## Which did not yield the expected result?',
    '## The pinnacle of performance capability here',
    '## Apply this to the next app'
  ]) {
    assert.ok(markdown.includes(heading), 'markdown missing heading: ' + heading);
  }
  assert.ok(markdown.includes('[`docs/performance-playbook.json`](performance-playbook.json)'));
  assert.ok(markdown.includes('docs/performance-playbook.schema.json'));
  assert.ok(markdown.includes('tests/performance-playbook.test.js'));
});

test('human guide headline numbers match the JSON scoreboard', () => {
  for (const text of [
    '**437 ms to 63 ms**',
    '**400.7 KiB of subresources to a 7.8 KiB document**',
    '**58 requests to 0 subresources**',
    '**2.9 MB to 0.56 MB**',
    '| Transfer | 400.7 KiB (resources) | 7.8 KiB (document) |'
  ]) {
    assert.ok(markdown.includes(text), 'markdown headline drift: ' + text);
  }
  assert.match(markdown, /baseline transfer uses the older resource-only counter/i);
});
