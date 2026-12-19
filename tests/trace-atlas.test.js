import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildAtlasModel,
  atlasBlocks,
  atlasPointPath,
  atlasStepSummary,
  eventTone,
  atlasValueHistory,
  ATLAS_EVENT_GROUPS,
  atlasEventCounts,
  nextAtlasEventIndex
} from '../app/trace-atlas-model.js';

const source = `function solve(nums) {
  let total = 0;
  for (const n of nums) {
    if (n > 0) {
      total += n;
    }
  }
  return total;
}`;

test('atlas lanes keep execution order and repeated line visits', () => {
  const steps = [
    { event: 'start', line: null, story: 'Started solve.' },
    { event: 'assignment', line: 2, story: 'total = 0', snapshot: { vars: [{ name: 'total', type: 'Integer', display: '0' }] } },
    { event: 'assignment', line: 5, story: 'total = 1', changes: [{ path: 'total', before: { display: '0' }, after: { display: '1' } }] },
    { event: 'assignment', line: 5, story: 'total = 3', changes: [{ path: 'total', before: { display: '1' }, after: { display: '3' } }] },
    { event: 'return', line: 8, story: 'returned 3', result: { type: 'Integer', display: '3' } },
    { event: 'end', line: null, story: 'Recording ended.' }
  ];
  const model = buildAtlasModel({ source, steps });
  assert.equal(model.points.length, 6);
  assert.deepEqual(model.points.map(point => point.line), [1, 2, 5, 5, 8, 8]);
  assert.equal(new Set(model.points.map(point => point.x)).size, 6);
  assert.equal(model.points[2].y, model.points[3].y);
  assert.equal(model.points[2].changed, true);
  assert.equal(model.stats.steps, 6);
  assert.equal(model.stats.lines, 3);
  assert.equal(model.points[0].line, 1);
  assert.equal(model.points[0].observedLine, null);
  assert.equal(model.stats.changes, 2);
  assert.ok(model.width > 600);
});

test('atlas regions nest from indentation without inventing a call tree', () => {
  const blocks = atlasBlocks(source.split('\n'));
  assert.equal(blocks.length, 3);
  assert.deepEqual(blocks.map(block => block.kind), ['scope', 'loop', 'branch']);
  assert.deepEqual(blocks.map(block => block.depth), [0, 1, 2]);
  assert.match(blocks[0].label, /function solve/);
  assert.match(blocks[1].label, /for/);
  assert.match(blocks[2].label, /if/);
  assert.ok(blocks[0].yStart < blocks[1].yStart);
  assert.ok(blocks[1].yEnd <= blocks[0].yEnd);
  assert.ok(blocks[2].yEnd <= blocks[1].yEnd);
});

test('atlas marks loop regions with their visit count', () => {
  const steps = Array.from({ length: 6 }, (_, index) => ({ event: 'assignment', line: index % 2 ? 4 : 5 }));
  const model = buildAtlasModel({ source, steps });
  const loop = model.blocks.find(block => block.kind === 'loop');
  assert.ok(loop);
  assert.equal(loop.visits, 6);
  assert.equal(model.stats.loopPasses, 6);
});

test('atlas paths are deterministic and curved through every beat', () => {
  const model = buildAtlasModel({
    source,
    steps: [
      { event: 'start', line: 1 },
      { event: 'assignment', line: 2 },
      { event: 'assignment', line: 5 }
    ]
  });
  const path = atlasPointPath(model.points);
  assert.match(path, /^M /);
  assert.equal((path.match(/ C /g) || []).length, 2);
  assert.equal(atlasPointPath([]), '');
});

test('atlas summaries and event tones are stable for focus and labels', () => {
  assert.equal(eventTone('condition'), 'gold');
  assert.equal(eventTone('exception'), 'coral');
  assert.equal(eventTone('assignment'), 'mint');
  assert.equal(eventTone('not-real'), 'slate');
  assert.equal(atlasStepSummary({ event: 'assignment', changes: [{ path: 'x', before: { display: '1' }, after: { display: '2' } }] }), 'x  1 → 2');
  assert.equal(atlasStepSummary({ event: 'exception', error: { type: 'ValueError' } }), 'ValueError');
  assert.equal(atlasStepSummary({ event: 'return', result: { display: '3' } }), 'result 3');
});

test('empty traces still produce an honest empty scene', () => {
  const model = buildAtlasModel({ source: '', steps: [] });
  assert.equal(model.points.length, 0);
  assert.equal(model.lines.length, 1);
  assert.equal(model.stats.steps, 0);
  assert.equal(model.stats.lines, 0);
  assert.deepEqual(model.lineStats, []);
  assert.ok(model.width >= 620);
});

test('atlas lineStats list beat counts and step indexes per visited line', () => {
  const steps = [
    { event: 'start', line: null },
    { event: 'assignment', line: 2 },
    { event: 'assignment', line: 5 },
    { event: 'assignment', line: 5 },
    { event: 'return', line: 8 },
    { event: 'end', line: null }
  ];
  const model = buildAtlasModel({ source, steps });
  assert.deepEqual(model.lineStats, [
    { line: 2, visits: 1, firstIndex: 1, indexes: [1] },
    { line: 5, visits: 2, firstIndex: 2, indexes: [2, 3] },
    { line: 8, visits: 1, firstIndex: 4, indexes: [4] }
  ]);
});

test('atlasValueHistory keeps changing numeric series and skips other values', () => {
  const points = [
    { line: 1, snapshot: { vars: [
      { name: 'total', type: 'Integer', display: '0' },
      { name: 'label', display: '"a"' },
      { name: '__hidden', display: '1' }
    ] } },
    { line: 2, snapshot: { vars: [
      { name: 'total', type: 'Integer', display: '5' },
      { name: 'score', type: 'Float', display: '1.5' },
      { name: 'flat', type: 'Integer', display: '2' }
    ] } },
    { line: 3, variables: [
      { name: 'total', type: 'Integer', display: '5' },
      { name: 'score', display: 'NaN' },
      { name: 'flag', type: 'Boolean', display: '1' },
      { name: 'flat', type: 'Integer', display: '2' }
    ] },
    { line: 4, snapshot: { vars: [
      { name: 'total', type: 'Integer', display: '-2.5' },
      { name: 'score', type: 'Float', display: '3e2' }
    ] } }
  ];
  const histories = atlasValueHistory(points);
  assert.deepEqual(histories.map(item => item.name), ['total', 'score']);
  const total = histories[0];
  assert.equal(total.min, -2.5);
  assert.equal(total.max, 5);
  assert.deepEqual(total.points.map(point => [point.index, point.line, point.value]), [
    [0, 1, 0],
    [1, 2, 5],
    [2, 3, 5],
    [3, 4, -2.5]
  ]);
  assert.equal(total.points[0].display, '0');
  const score = histories[1];
  assert.deepEqual(score.points.map(point => point.value), [1.5, 300]);
  assert.equal(score.min, 1.5);
  assert.equal(score.max, 300);
  assert.deepEqual(atlasValueHistory([]), []);
  assert.deepEqual(atlasValueHistory([{ line: 1, variables: [{ name: 'x', display: '1' }] }]), []);
});

test('atlasValueHistory limits to four deterministic series', () => {
  const names = ['d', 'c', 'b', 'a', 'e'];
  const points = [0, 1].map(value => ({
    line: value + 1,
    variables: names.map((name, index) => ({ name, display: value === 0 ? '0' : String(index + 1) }))
  }));
  const histories = atlasValueHistory(points);
  assert.deepEqual(histories.map(item => item.name), ['d', 'c', 'b', 'a']);
});

test('synthetic start and end beats never inflate line visits or jump targets', () => {
  const steps = [
    { event: 'start', line: 1 },
    { event: 'assignment', line: 1 },
    { event: 'assignment', line: 2 },
    { event: 'end', line: null }
  ];
  const model = buildAtlasModel({ source, steps });
  assert.equal(model.points[0].line, 1);
  assert.equal(model.points[0].observedLine, null);
  assert.equal(model.points[3].observedLine, null);
  assert.deepEqual(model.lineStats, [
    { line: 1, visits: 1, firstIndex: 1, indexes: [1] },
    { line: 2, visits: 1, firstIndex: 2, indexes: [2] }
  ]);
  assert.equal(atlasEventCounts(model.points).loop, 0);
});

test('Ruby block loops are recognized as loop regions and header beats', () => {
  const ruby = [
    'total = 0',
    'prices.each do |price|',
    '  total += price',
    'end'
  ].join('\n');
  const blocks = atlasBlocks(ruby.split('\n'));
  const loop = blocks.find(block => block.kind === 'loop');
  assert.ok(loop);
  assert.match(loop.label, /prices\.each/);
  const model = buildAtlasModel({ source: ruby, steps: [
    { event: 'assignment', line: 1 },
    { event: 'line', line: 2 },
    { event: 'line', line: 2 },
    { event: 'line', line: 3 }
  ] });
  assert.equal(model.points[1].loopHeader, true);
  assert.equal(model.points[3].loopHeader, false);
  assert.equal(atlasEventCounts(model.points).loop, 2);
});

test('loop header beats become loop landmarks when no iteration event is recorded', () => {
  const steps = [
    { event: 'line', line: 3 },
    { event: 'assignment', line: 5 },
    { event: 'line', line: 3 }
  ];
  const model = buildAtlasModel({ source, steps });
  assert.equal(model.points[0].loopHeader, true);
  assert.equal(model.points[1].loopHeader, false);
  assert.equal(atlasEventCounts(model.points).loop, 2);
  assert.equal(nextAtlasEventIndex(model.points, 0, 'loop'), 2);
  assert.equal(nextAtlasEventIndex(model.points, 2, 'loop'), 0);
});

test('atlas landmark groups count and jump with wrapping', () => {
  const points = [
    { event: 'start', line: 1 },
    { event: 'assignment', line: 2, changed: true },
    { event: 'condition', line: 3, result: true },
    { event: 'iteration', line: 4 },
    { event: 'assignment', line: 5, changes: [{ path: 'x' }] },
    { event: 'call', line: 6 },
    { event: 'return', line: 7 },
    { event: 'exception', line: 8, error: { type: 'Error' } }
  ];
  assert.deepEqual(ATLAS_EVENT_GROUPS.map(group => group.id), ['changes', 'branch', 'loop', 'calls', 'error']);
  assert.deepEqual(atlasEventCounts(points), { changes: 2, branch: 1, loop: 1, calls: 2, error: 1 });
  assert.deepEqual(atlasEventCounts([]), { changes: 0, branch: 0, loop: 0, calls: 0, error: 0 });
  assert.equal(nextAtlasEventIndex(points, 1, 'changes'), 4);
  assert.equal(nextAtlasEventIndex(points, 4, 'changes'), 1);
  assert.equal(nextAtlasEventIndex(points, 0, 'branch'), 2);
  assert.equal(nextAtlasEventIndex(points, 6, 'calls'), 5);
  assert.equal(nextAtlasEventIndex(points, 7, 'loop'), 3);
  assert.equal(nextAtlasEventIndex(points, 3, 'error'), 7);
  assert.equal(nextAtlasEventIndex(points, 0, 'error'), 7);
  assert.equal(nextAtlasEventIndex(points, 0, 'unknown'), -1);
  assert.equal(nextAtlasEventIndex([], 0, 'changes'), -1);
  assert.equal(nextAtlasEventIndex(points, 0, 'changes'), 1);
  assert.equal(nextAtlasEventIndex([{ event: 'start' }], 0, 'branch'), -1);
});
