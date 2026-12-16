import test from 'node:test';
import assert from 'node:assert/strict';

class FakeClassList {
  constructor(node) { this.node = node; }
  add(...names) {
    const current = this.node.className.split(/\s+/).filter(Boolean);
    this.node.className = [...new Set([...current, ...names])].join(' ');
  }
  remove(...names) {
    const drop = new Set(names);
    this.node.className = this.node.className.split(/\s+/).filter(name => name && !drop.has(name)).join(' ');
  }
}

class FakeNode {
  constructor(tag) {
    this.tagName = tag.toUpperCase();
    this.className = '';
    this.textContent = '';
    this.dataset = {};
    this.attributes = new Map();
    this.children = [];
    this.parentNode = null;
    this.classList = new FakeClassList(this);
  }
  setAttribute(name, value) { this.attributes.set(name, String(value)); }
  getAttribute(name) { return this.attributes.get(name) ?? null; }
  removeAttribute(name) { this.attributes.delete(name); }
  append(...children) {
    for (const child of children) {
      child.parentNode = this;
      this.children.push(child);
    }
  }
  insertBefore(child, before) {
    const index = this.children.indexOf(before);
    if (index < 0) return this.append(child);
    child.parentNode = this;
    this.children.splice(index, 0, child);
    return child;
  }
  get previousElementSibling() {
    const siblings = this.parentNode?.children || [];
    const index = siblings.indexOf(this);
    return index > 0 ? siblings[index - 1] : null;
  }
  remove() {
    const siblings = this.parentNode?.children || [];
    const index = siblings.indexOf(this);
    if (index >= 0) siblings.splice(index, 1);
    this.parentNode = null;
  }
}

globalThis.document = {createElement: tag => new FakeNode(tag)};

const {applyCompilerBaseline, showCompilerBaseline} = await import('../app/compiler-baseline-view.js');

const diagnostic = {
  ok: false,
  language: 'rust',
  stderr: 'error[E0502]: cannot borrow `values` as mutable\n --> main.rs:6:5\nhelp: consider a new binding'
};

test('the shared view paints the compiler text and accessible provenance', () => {
  const output = new FakeNode('pre');
  output.setAttribute('aria-label', 'Practice output');
  output.setAttribute('title', 'Original output');
  const baseline = applyCompilerBaseline(output, diagnostic, 'rust');

  assert.ok(baseline);
  assert.equal(output.textContent, diagnostic.stderr);
  assert.equal(output.dataset.compiler, 'rustc');
  assert.match(output.className, /compiler-baseline/);
  // The exact text is the accessible content; a caller's own label survives.
  assert.equal(output.getAttribute('aria-label'), 'Practice output');
  assert.match(output.getAttribute('title'), /rustc · E0502/);
  assert.equal(baseline.code, 'E0502');
  assert.equal(baseline.line, 6);
  assert.equal(baseline.column, 5);
  assert.equal(baseline.location, 'main.rs:6:5');
  assert.equal(baseline.reference, 'https://doc.rust-lang.org/error_codes/E0502.html');
});

test('an attached output receives its provenance row and clears it with the baseline', () => {
  const host = new FakeNode('div');
  const output = new FakeNode('pre');
  host.append(output);

  applyCompilerBaseline(output, diagnostic, 'rust');
  assert.equal(host.children.length, 2);
  assert.equal(host.children[0].className, 'compiler-baseline-guide');
  assert.equal(host.children[1], output);

  applyCompilerBaseline(output, {ok: false, phase: 'run', language: 'rust', error: 'Runtime error'}, 'rust');
  assert.equal(host.children.length, 1);
  assert.equal(host.children[0], output);
});

test('a cached compiler failure shows its cache status in the provenance row', () => {
  const host = new FakeNode('div');
  const output = new FakeNode('pre');
  host.append(output);

  const baseline = applyCompilerBaseline(output, {...diagnostic, cached: true, compileMs: 0}, 'rust');
  assert.ok(baseline);
  assert.equal(host.children.length, 2);
  const guide = host.children[0];
  assert.equal(guide.className, 'compiler-baseline-guide');
  const status = guide.children[0].children.find(child => child.className === 'run-build-status');
  assert.ok(status);
  assert.equal(status.dataset.buildStatus, '1');
  assert.equal(status.textContent, 'Cached build · 0 ms');

  applyCompilerBaseline(output, {ok: false, phase: 'run', language: 'rust', error: 'Runtime error'}, 'rust');
  assert.equal(host.children.length, 1);
  assert.equal(host.children[0], output);
});

test('a compiler failure without build metadata adds no status text', () => {
  const host = new FakeNode('div');
  const output = new FakeNode('pre');
  host.append(output);

  applyCompilerBaseline(output, diagnostic, 'rust');
  const guide = host.children[0];
  assert.equal(guide.children[0].children.some(child => child.className === 'run-build-status'), false);
});

test('the shared view appends once and lets the caller reveal its pane', () => {
  const host = new FakeNode('div');
  let shown = null;
  const view = showCompilerBaseline(host, diagnostic, 'rust', {
    className: 'practice-compiler-output',
    onShown: (node, baseline) => { shown = {node, baseline}; }
  });

  assert.ok(view);
  assert.equal(host.children.length, 2);
  assert.equal(host.children[0], view.guide);
  assert.equal(host.children[0].className, 'compiler-baseline-guide');
  assert.equal(host.children[1], view.node);
  assert.match(view.node.className, /practice-compiler-output/);
  assert.equal(shown.node, view.node);
  assert.equal(shown.baseline.text, diagnostic.stderr);
});

test('a later non-baseline result clears stale compiler presentation', () => {
  const output = new FakeNode('pre');
  output.setAttribute('aria-label', 'Practice output');
  output.setAttribute('title', 'Original output');
  applyCompilerBaseline(output, diagnostic, 'rust');
  assert.match(output.className, /compiler-baseline/);

  const baseline = applyCompilerBaseline(output, {ok: false, language: 'rust', phase: 'run', stderr: 'error: user program failed'}, 'rust');

  assert.equal(baseline, null);
  assert.doesNotMatch(output.className, /compiler-baseline/);
  assert.equal(output.dataset.compiler, undefined);
  assert.equal(output.getAttribute('aria-label'), 'Practice output');
  assert.equal(output.getAttribute('title'), 'Original output');
});

test('a runtime panic does not become a compiler-baseline block', () => {
  const host = new FakeNode('div');
  const view = showCompilerBaseline(host, {
    ok: false,
    language: 'rust',
    phase: 'run',
    stderr: "thread 'main' panicked at src/main.rs:2:5"
  }, 'rust');

  assert.equal(view, null);
  assert.equal(host.children.length, 0);
});
