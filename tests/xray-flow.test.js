import test from 'node:test';
import assert from 'node:assert/strict';
import {analyzeXrayFlow, xrayBindingNames} from '../app/xray-flow.js';

const names = list => list.map(name => ({name}));

test('JavaScript loop flow separates writes, reads, and causal sources', () => {
  const source = [
    'const prices = [12, 5, 20, 8];',
    'let total = 0;',
    'let count = 0;',
    'for (const price of prices) {',
    '  if (price > 10) {',
    '    total += price;',
    '    count += 1;',
    '  }',
    '}',
    'console.log(total, count);'
  ].join('\n');
  const {byName, edges} = analyzeXrayFlow(source, names(['prices', 'total', 'count', 'price']));

  assert.deepEqual(byName.prices.writes, [1]);
  assert.deepEqual(byName.prices.reads, [4]);
  assert.deepEqual(byName.price.writes, [4]);
  assert.deepEqual(byName.price.reads, [5, 6]);
  assert.deepEqual(byName.price.sources, ['prices']);
  assert.deepEqual(byName.price.dependents, ['total']);
  assert.deepEqual(byName.total.writes, [2, 6]);
  assert.deepEqual(byName.total.reads, [6, 10]);
  assert.deepEqual(byName.total.sources, ['price']);
  assert.deepEqual(byName.total.dependents, []);
  assert.deepEqual(byName.count.writes, [3, 7]);
  assert.deepEqual(byName.count.reads, [7, 10]);
  assert.deepEqual(byName.count.sources, []);
  assert.deepEqual(edges, [
    {from: 'prices', to: 'price', line: 4, kind: 'loop'},
    {from: 'price', to: 'total', line: 6, kind: 'update'}
  ]);
});

test('Ruby block loops connect the collection to the block variable', () => {
  const source = [
    'prices = [12, 5, 20]',
    'total = 0',
    'prices.each do |price|',
    '  total += price',
    'end',
    'puts total'
  ].join('\n');
  const {byName, edges} = analyzeXrayFlow(source, names(['prices', 'total', 'price']));

  assert.deepEqual(byName.price.writes, [3]);
  assert.deepEqual(byName.price.reads, [4]);
  assert.deepEqual(byName.price.sources, ['prices']);
  assert.deepEqual(byName.price.dependents, ['total']);
  assert.deepEqual(byName.prices.reads, [3]);
  assert.deepEqual(byName.total.reads, [4, 6]);
  assert.deepEqual(edges, [
    {from: 'prices', to: 'price', line: 3, kind: 'loop'},
    {from: 'price', to: 'total', line: 4, kind: 'update'}
  ]);
});

test('Python for-in and plain assignment flow use the same model', () => {
  const source = [
    'prices = [12, 5]',
    'total = 0',
    'for price in prices:',
    '    total = total + price'
  ].join('\n');
  const {byName, edges} = analyzeXrayFlow(source, names(['prices', 'total', 'price']));

  assert.deepEqual(byName.price.writes, [3]);
  assert.deepEqual(byName.price.reads, [4]);
  assert.deepEqual(byName.total.writes, [2, 4]);
  assert.deepEqual(byName.total.reads, [4]);
  assert.deepEqual(byName.total.sources, ['price']);
  assert.deepEqual(edges, [
    {from: 'prices', to: 'price', line: 3, kind: 'loop'},
    {from: 'price', to: 'total', line: 4, kind: 'assign'}
  ]);
});

test('Python tuple loops and f-string reads stay part of the causal flow', () => {
  const source = [
    'pairs = [(12, 1), (5, 2), (20, 1)]',
    'total = 0',
    'big = 0',
    'for price, qty in pairs:',
    '    if price > 10:',
    '        total += price * qty',
    '        big += 1',
    'print(f"total={total} big={big}")'
  ].join('\n');
  const {byName, edges} = analyzeXrayFlow(source, names(['pairs', 'total', 'big', 'price', 'qty']));

  assert.deepEqual(byName.pairs.writes, [1]);
  assert.deepEqual(byName.pairs.reads, [4]);
  assert.deepEqual(byName.price.writes, [4]);
  assert.deepEqual(byName.price.reads, [5, 6]);
  assert.deepEqual(byName.qty.writes, [4]);
  assert.deepEqual(byName.qty.reads, [6]);
  assert.deepEqual(byName.price.sources, ['pairs']);
  assert.deepEqual(byName.qty.sources, ['pairs']);
  assert.deepEqual(byName.total.reads, [6, 8]);
  assert.deepEqual(byName.big.reads, [7, 8]);
  assert.deepEqual(edges, [
    {from: 'pairs', to: 'price', line: 4, kind: 'loop'},
    {from: 'pairs', to: 'qty', line: 4, kind: 'loop'},
    {from: 'price', to: 'total', line: 6, kind: 'update'},
    {from: 'qty', to: 'total', line: 6, kind: 'update'}
  ]);
});

test('Python f-string format specs, conversions and escaped braces read tracked names', () => {
  const source = [
    'total = 1',
    'price = 2',
    'print(f"{{literal}} {total:.2f} {price!r} {total + price}")'
  ].join('\n');
  const {byName} = analyzeXrayFlow(source, names(['total', 'price']));
  assert.deepEqual(byName.total.reads, [3]);
  assert.deepEqual(byName.price.reads, [3]);
});

test('tuple and destructured bindings extract clean names', () => {
  assert.deepEqual(xrayBindingNames('price, qty'), ['price', 'qty']);
  assert.deepEqual(xrayBindingNames('[id, price]'), ['id', 'price']);
  assert.deepEqual(xrayBindingNames('{price: cost, qty}'), ['cost', 'qty']);
});

test('compound updates read the target without creating a self edge', () => {
  const source = ['total = 1', 'total += total + price'].join('\n');
  const {byName, edges} = analyzeXrayFlow(source, names(['total', 'price']));

  assert.deepEqual(byName.total.writes, [1, 2]);
  assert.deepEqual(byName.total.reads, [2]);
  assert.deepEqual(byName.total.sources, ['price']);
  assert.equal(edges.some(edge => edge.from === edge.to), false);
  assert.deepEqual(edges, [{from: 'price', to: 'total', line: 2, kind: 'update'}]);
});

test('comments and strings do not create reads or writes', () => {
  const source = [
    'total = 0',
    '# total = price',
    '// total += price',
    'note = "total price count"',
    '/* total = price */'
  ].join('\n');
  const {byName, edges} = analyzeXrayFlow(source, names(['total', 'price', 'count']));

  assert.deepEqual(byName.total.writes, [1]);
  assert.deepEqual(byName.total.reads, []);
  assert.deepEqual(byName.price.writes, []);
  assert.deepEqual(byName.price.reads, []);
  assert.deepEqual(byName.count.reads, []);
  assert.deepEqual(edges, []);
});

test('unknown identifiers stay out of the tracked flow', () => {
  const source = ['total = other + 1', 'other = 2'].join('\n');
  const {byName, edges} = analyzeXrayFlow(source, names(['total']));

  assert.deepEqual(Object.keys(byName), ['total']);
  assert.deepEqual(byName.total.writes, [1]);
  assert.deepEqual(byName.total.reads, []);
  assert.deepEqual(byName.total.sources, []);
  assert.deepEqual(edges, []);
});

test('names with dollar signs and function parameters are handled safely', () => {
  const source = [
    'function solve($total, items) {',
    '  $total = $total + $price;',
    '  return $total;',
    '}'
  ].join('\n');
  const {byName, edges} = analyzeXrayFlow(source, names(['$total', '$price', 'items']));

  assert.deepEqual(byName.$total.writes, [1, 2]);
  assert.deepEqual(byName.$total.reads, [2, 3]);
  assert.deepEqual(byName.$price.reads, [2]);
  assert.deepEqual(byName.items.writes, [1]);
  assert.deepEqual(byName.items.reads, []);
  assert.deepEqual(byName.$total.sources, ['$price']);
  assert.deepEqual(edges, [{from: '$price', to: '$total', line: 2, kind: 'assign'}]);
});

test('increments, member accesses, object keys, and interpolation stay truthful', () => {
  const source = [
    'let total = 0;',
    'let count = 0;',
    'total++;',
    '--count;',
    'obj.total = 5;',
    'const record = { total: 99 };',
    'console.log(obj.total, record.total);'
  ].join('\n');
  const {byName, edges} = analyzeXrayFlow(source, names(['total', 'count', 'obj']));

  assert.deepEqual(byName.total.writes, [1, 3]);
  assert.deepEqual(byName.total.reads, [3]);
  assert.deepEqual(byName.total.sources, []);
  assert.deepEqual(byName.total.dependents, []);
  assert.deepEqual(byName.count.writes, [2, 4]);
  assert.deepEqual(byName.count.reads, [4]);
  assert.deepEqual(byName.obj.reads, [5, 7]);
  assert.deepEqual(byName.obj.writes, []);
  assert.deepEqual(edges, []);

  const template = analyzeXrayFlow([
    'let total = 0;',
    'const label = `total ${total} of ${count}`;'
  ].join('\n'), names(['total', 'count']));
  assert.deepEqual(template.byName.total.writes, [1]);
  assert.deepEqual(template.byName.total.reads, [2]);
  assert.deepEqual(template.byName.count.reads, [2]);

  const ruby = analyzeXrayFlow('total = 0\nnote = "value #{total}"', names(['total']));
  assert.deepEqual(ruby.byName.total.writes, [1]);
  assert.deepEqual(ruby.byName.total.reads, [2]);
});

test('tuple loops and arrow parameters bind names without fake reads', () => {
  const flow = analyzeXrayFlow([
    'const pairs = [[1, 2], [3, 4]];',
    'let sum = 0;',
    'for (const [index, price] of pairs.entries()) {',
    '  sum += price + index;',
    '}'
  ].join('\n'), names(['pairs', 'sum', 'index', 'price']));
  assert.deepEqual(flow.byName.price.writes, [3]);
  assert.deepEqual(flow.byName.price.reads, [4]);
  assert.deepEqual(flow.byName.index.writes, [3]);
  assert.deepEqual(flow.byName.index.reads, [4]);
  assert.deepEqual(flow.byName.sum.writes, [2, 4]);
  assert.deepEqual(flow.byName.sum.reads, [4]);
  assert.deepEqual(flow.byName.sum.sources, ['index', 'price']);
  assert.ok(flow.edges.some(edge => edge.from === 'pairs' && edge.to === 'price' && edge.line === 3 && edge.kind === 'loop'));
  assert.ok(flow.edges.some(edge => edge.from === 'price' && edge.to === 'sum' && edge.line === 4 && edge.kind === 'update'));

  const py = analyzeXrayFlow([
    'prices = [12, 5]',
    'total = 0',
    'for index, price in enumerate(prices):',
    '    total += price'
  ].join('\n'), names(['prices', 'total', 'index', 'price']));
  assert.deepEqual(py.byName.price.writes, [3]);
  assert.deepEqual(py.byName.price.sources, ['prices']);
  assert.deepEqual(py.byName.index.writes, [3]);
  assert.deepEqual(py.byName.prices.reads, [3]);
  assert.deepEqual(py.byName.total.sources, ['price']);
  assert.ok(py.edges.some(edge => edge.from === 'prices' && edge.to === 'price' && edge.line === 3 && edge.kind === 'loop'));

  const arrow = analyzeXrayFlow([
    'const add = (total, price) => total + price;',
    'const double = total => total * 2;',
    'const copy = ({ total }) => total;'
  ].join('\n'), names(['total', 'price']));
  assert.deepEqual(arrow.byName.total.writes, [1, 2, 3]);
  assert.deepEqual(arrow.byName.total.reads, [1, 2, 3]);
  assert.deepEqual(arrow.byName.price.writes, [1]);
  assert.deepEqual(arrow.byName.price.reads, [1]);
});

test('empty source and empty variable lists return an empty flow', () => {
  assert.deepEqual(analyzeXrayFlow('', names(['total'])), {
    byName: {total: {writes: [], reads: [], sources: [], dependents: []}},
    edges: []
  });
  assert.deepEqual(analyzeXrayFlow('total = 1', []), {byName: {}, edges: []});
});
