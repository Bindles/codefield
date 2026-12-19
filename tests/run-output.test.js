import test from 'node:test';
import assert from 'node:assert/strict';
import {buildStatusText} from '../app/build-status.js';
import {runOutputParts, runOutputText, renderRunOutput} from '../app/run-output.js';

const diagnostic = 'error[E0502]: cannot borrow `values` as mutable\n --> main.rs:3:5';

test('a compiler failure appears once when error mirrors stderr', () => {
  const parts = runOutputParts({
    ok: false,
    output: 'before\n',
    stderr: diagnostic,
    error: `${diagnostic}\n`
  });

  assert.deepEqual(parts, ['before\n', diagnostic]);
  assert.equal(runOutputText({ok: false, stderr: diagnostic, error: diagnostic}), diagnostic);
});

test('a longer copy of the same diagnostic replaces the shorter copy', () => {
  const longer = `${diagnostic}\nhelp: consider a new binding`;
  assert.deepEqual(runOutputParts({ok: false, stderr: diagnostic, error: longer}), [longer]);
});

test('distinct output, stderr and fallback errors all survive', () => {
  const parts = runOutputParts({ok: false, output: 'printed', stderr: 'warning: x', error: 'Execution failed.'});
  assert.deepEqual(parts, ['printed', 'warning: x', 'Execution failed.']);
});

test('a successful value is included once and an empty result has a fallback', () => {
  assert.deepEqual(runOutputParts({ok: true, output: '5', value: '5'}), ['5']);
  assert.deepEqual(runOutputParts({ok: true, output: 'printed', value: '5'}), ['printed', '5']);
  assert.equal(runOutputText({ok: true}), '(no output)');
});

class FakeNode {
  constructor(tag) {
    this.tagName = tag.toUpperCase();
    this.className = '';
    this.textContent = '';
    this.dataset = {};
    this.attributes = new Map();
    this.children = [];
    this.parentNode = null;
    this.classList = {add: (...names) => { this.className = [...new Set(this.className.split(/\s+/).filter(Boolean).concat(names))].join(' '); }, remove: (...names) => { const drop = new Set(names); this.className = this.className.split(/\s+/).filter(name => name && !drop.has(name)).join(' '); }};
  }
  setAttribute(name, value) { this.attributes.set(name, String(value)); }
  removeAttribute(name) { this.attributes.delete(name); }
  append(...children) { for (const child of children) { child.parentNode = this; this.children.push(child); } }
  insertBefore(child, before) { const index = this.children.indexOf(before); child.parentNode = this; this.children.splice(index < 0 ? this.children.length : index, 0, child); }
  get previousElementSibling() { const siblings = this.parentNode?.children || []; const index = siblings.indexOf(this); return index > 0 ? siblings[index - 1] : null; }
  remove() { const siblings = this.parentNode?.children || []; const index = siblings.indexOf(this); if (index >= 0) siblings.splice(index, 1); this.parentNode = null; }
}

test('the shared renderer hands a compiler failure to the surface for line focus', () => {
  globalThis.document = {createElement: tag => new FakeNode(tag)};
  const host = new FakeNode('div');
  const output = new FakeNode('pre');
  host.append(output);
  let focused = null;

  const baseline = renderRunOutput(output, {ok: false, phase: 'compile', language: 'rust', stderr: diagnostic}, {
    language: 'rust',
    onBaseline: (value, node) => { focused = {value, node}; }
  });

  assert.equal(focused.value, baseline);
  assert.equal(focused.node, output);
  assert.equal(focused.value.line, 3);
  assert.equal(output.textContent, diagnostic);
});

test('build status names cache hits and compile time', () => {
  assert.equal(buildStatusText(null), '');
  assert.equal(buildStatusText({ok: true}), '');
  assert.equal(buildStatusText({cached: false}), '');
  assert.equal(buildStatusText({cached: true}), 'Cached build');
  assert.equal(buildStatusText({cached: true, compileMs: 13}), 'Cached build · 13 ms');
  assert.equal(buildStatusText({cached: true, compileMs: 0}), 'Cached build · 0 ms');
  assert.equal(buildStatusText({compileMs: 312}), 'Compiled · 312 ms');
  assert.equal(buildStatusText({compileMs: 312.6}), 'Compiled · 313 ms');
  assert.equal(buildStatusText({cached: true, compileMs: Number.NaN}), 'Cached build');
  assert.equal(buildStatusText({cached: 'yes', compileMs: 12}), 'Compiled · 12 ms');
});

test('the shared renderer shows build status beside a successful compiled result and removes it later', () => {
  globalThis.document = {createElement: tag => new FakeNode(tag)};
  const host = new FakeNode('div');
  const output = new FakeNode('pre');
  host.append(output);

  const baseline = renderRunOutput(output, {ok: true, output: 'ok', cached: true, compileMs: 13}, {language: 'rust'});
  assert.equal(baseline, null);
  assert.equal(output.textContent, 'ok');
  assert.equal(host.children.length, 2);
  assert.equal(host.children[0].className, 'run-build-status');
  assert.equal(host.children[0].textContent, 'Cached build · 13 ms');
  assert.equal(host.children[0].dataset.buildStatus, '1');
  assert.equal(host.children[1], output);

  renderRunOutput(output, {ok: true, output: 'no status'}, {language: 'rust'});
  assert.equal(host.children.length, 1);
  assert.equal(host.children[0], output);
  assert.equal(output.textContent, 'no status');
});

test('a baseline failure keeps its build status in the companion row, not beside the output', () => {
  globalThis.document = {createElement: tag => new FakeNode(tag)};
  const host = new FakeNode('div');
  const output = new FakeNode('pre');
  host.append(output);

  renderRunOutput(output, {ok: true, output: 'ok', cached: true}, {language: 'rust'});
  assert.equal(host.children.length, 2);
  assert.equal(host.children[0].className, 'run-build-status');

  renderRunOutput(output, {ok: false, phase: 'compile', language: 'rust', stderr: diagnostic, cached: false, compileMs: 41}, {language: 'rust'});
  assert.equal(host.children.length, 2);
  const guide = host.children[0];
  assert.equal(guide.className, 'compiler-baseline-guide');
  assert.equal(host.children[1], output);
  const status = guide.children[0].children.find(child => child.className === 'run-build-status');
  assert.ok(status);
  assert.equal(status.textContent, 'Compiled · 41 ms');

  renderRunOutput(output, {ok: true, output: 'clean'}, {language: 'rust'});
  assert.equal(host.children.length, 1);
  assert.equal(host.children[0], output);
});

test('the shared renderer keeps rustc first and clears its presentation on the next success', () => {
  globalThis.document = {createElement: tag => new FakeNode(tag)};
  const host = new FakeNode('div');
  const output = new FakeNode('pre');
  host.append(output);

  const baseline = renderRunOutput(output, {ok: false, phase: 'compile', language: 'rust', stderr: diagnostic}, {language: 'rust'});
  assert.equal(baseline.text, diagnostic);
  assert.equal(output.textContent, diagnostic);
  assert.equal(host.children.length, 2);
  assert.equal(host.children[0].className, 'compiler-baseline-guide');

  assert.equal(renderRunOutput(output, {ok: true, output: 'ok'}, {language: 'rust'}), null);
  assert.equal(output.textContent, 'ok');
  assert.equal(host.children.length, 1);
  assert.doesNotMatch(output.className, /compiler-baseline/);
});
