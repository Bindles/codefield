import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {
  stripTypeScript,
  previewTypeScript,
  runTypeScriptPreview,
  mountTypeScriptPreview,
  TS_PREVIEW_DEFAULT_SOURCE
} from '../app/typescript-preview.js';

function matches(node, selector) {
  if (!node || typeof selector !== 'string') return false;
  if (selector.startsWith('.')) return String(node.className || '').split(/\s+/).includes(selector.slice(1));
  if (selector.startsWith('#')) return node.id === selector.slice(1);
  return String(node.tagName || '').toLowerCase() === selector.toLowerCase();
}

function findAll(node, selector, out = []) {
  for (const child of node?.children || []) {
    if (matches(child, selector)) out.push(child);
    findAll(child, selector, out);
  }
  return out;
}

function fakeDocument() {
  const make = tag => ({
    tagName: tag.toUpperCase(),
    children: [],
    dataset: {},
    attributes: {},
    className: '',
    id: '',
    textContent: '',
    value: '',
    hidden: false,
    disabled: false,
    spellcheck: true,
    listeners: {},
    parentNode: null,
    setAttribute(name, value) {
      this.attributes[name] = String(value);
      if (name === 'id') this.id = String(value);
      if (name === 'class') this.className = String(value);
    },
    append(...items) {
      for (const item of items) {
        if (item && typeof item === 'object') item.parentNode = this;
        this.children.push(item);
      }
    },
    appendChild(item) { this.append(item); return item; },
    replaceChildren(...items) {
      this.children = [];
      this.textContent = '';
      this.append(...items);
    },
    addEventListener(type, handler) { this.listeners[type] = handler; },
    removeEventListener() {},
    remove() {
      if (this.parentNode) this.parentNode.children = this.parentNode.children.filter(child => child !== this);
    }
  });
  const head = make('head');
  const body = make('body');
  const doc = {
    head,
    body,
    createElement: tag => make(tag),
    getElementById(id) {
      const inHead = findAll(head, '#' + id)[0];
      if (inHead) return inHead;
      return findAll(body, '#' + id)[0] || null;
    }
  };
  return doc;
}

test('stripTypeScript removes annotations while preserving line numbers', () => {
  const source = [
    'interface User {',
    '  name: string;',
    '}',
    'function add(a: number, b: number): number {',
    '  return a + b;',
    '}',
    'const total: number = add(2, 3);',
    'const user = { name: "Ada" } as User;',
    'console.log(`sum ${total} ${user.name}`);'
  ].join('\n');
  const result = stripTypeScript(source);
  assert.equal(result.ok, true);
  assert.equal(result.errorLine, null);
  assert.equal(result.code.split('\n').length, source.split('\n').length);
  assert.equal(result.code.includes('interface'), false);
  assert.equal(result.code.includes(': number'), false);
  assert.equal(result.code.includes(': string'), false);
  assert.equal(result.code.includes(' as User'), false);
  assert.match(result.code, /const total = add\(2, 3\);/);
  const logs = [];
  new Function('console', result.code)({log: (...args) => logs.push(args.join(' '))});
  assert.deepEqual(logs, ['sum 5 Ada']);
});

test('stripTypeScript handles multiple declarators, arrows and generics', () => {
  const source = [
    'let a: number = 1, b: string = "x";',
    'const double = (n: number): number => n * 2;',
    'const items: Array<number> = [1, 2, 3];',
    'console.log(double(a), b, items.length);'
  ].join('\n');
  const result = stripTypeScript(source);
  assert.equal(result.ok, true);
  const logs = [];
  new Function('console', result.code)({log: (...args) => logs.push(args.join(' '))});
  assert.equal(logs[0], '2 x 3');
  assert.equal(result.code.split('\n').length, 4);
});

test('a literal type mismatch reports its 1-based source line', () => {
  const source = [
    'const ok: number = 1;',
    'const bad: number = "oops";',
    'console.log(ok, bad);'
  ].join('\n');
  const result = stripTypeScript(source);
  assert.equal(result.ok, false);
  assert.equal(result.errorLine, 2);
  assert.match(result.error, /not assignable to type 'number'/);
  assert.equal(result.diagnostics[0].line, 2);
  assert.equal(result.diagnostics[0].column > 0, true);

  const shape = previewTypeScript(source);
  assert.equal(shape.ok, false);
  assert.equal(shape.errorLine, 2);
  assert.equal(shape.output, '');
  assert.equal(typeof shape.code, 'string');
  assert.match(shape.code, /const bad/);

  assert.equal(stripTypeScript('const ok: string = "yes";\nconst flag: boolean = false;').ok, true);
  assert.equal(stripTypeScript('const badFlag: boolean = 0;').errorLine, 1);
  assert.equal(stripTypeScript('const badString: string = 123;').errorLine, 1);
});

test('unbalanced syntax reports its source line', () => {
  const unbalanced = stripTypeScript('function broken() {\n  return 1;\n');
  assert.equal(unbalanced.ok, false);
  assert.equal(unbalanced.errorLine, 1);
  assert.match(unbalanced.error, /Unclosed '\{'/);

  const stray = stripTypeScript('const x = 1;\n}\n');
  assert.equal(stray.ok, false);
  assert.equal(stray.errorLine, 2);
  assert.match(stray.error, /Unexpected '\}'/);
});

class FakeWorker {
  constructor(behavior) {
    this.behavior = behavior;
    this.terminated = false;
    this.onmessage = null;
    this.onerror = null;
  }
  postMessage(message) {
    this.message = message;
    this.behavior(this, message);
  }
  terminate() {
    this.terminated = true;
  }
}

test('runTypeScriptPreview returns worker output and terminates on timeout', async () => {
  const worker = new FakeWorker((self, message) => {
    setTimeout(() => self.onmessage?.({
      data: {type: 'result', id: message.id, ok: true, output: 'sum 5', error: '', errorLine: null, code: ''}
    }), 0);
  });
  const result = await runTypeScriptPreview(TS_PREVIEW_DEFAULT_SOURCE, {workerFactory: () => worker});
  assert.equal(result.ok, true);
  assert.equal(result.output, 'sum 5');
  assert.equal(result.errorLine, null);
  assert.equal(worker.message.type, 'run');
  assert.equal(worker.message.source, TS_PREVIEW_DEFAULT_SOURCE);
  assert.equal(worker.terminated, true);

  const hanging = new FakeWorker(() => {});
  const stopped = await runTypeScriptPreview('const x = 1;', {
    timeoutMs: 50,
    workerFactory: () => hanging
  });
  assert.equal(stopped.ok, false);
  assert.equal(stopped.error, 'Preview stopped after 50 ms.');
  assert.equal(hanging.terminated, true);
});

test('runTypeScriptPreview returns type error line from the worker', async () => {
  const worker = new FakeWorker((self, message) => {
    self.onmessage?.({
      data: {
        type: 'result',
        id: message.id,
        ok: false,
        output: '',
        error: 'Line 2: Type \'string\' is not assignable to type \'number\'.',
        errorLine: 2,
        column: 18,
        code: ''
      }
    });
  });
  const result = await runTypeScriptPreview('const ok: number = 1;\nconst bad: number = "x";', {workerFactory: () => worker});
  assert.equal(result.ok, false);
  assert.equal(result.errorLine, 2);
  assert.equal(result.column, 18);
  assert.match(result.error, /Line 2/);
});

test('mountTypeScriptPreview shows output and the error line', async () => {
  const doc = fakeDocument();
  const host = doc.createElement('div');
  let next = {ok: true, output: 'hello 5', error: '', errorLine: null, code: ''};
  const worker = new FakeWorker((self, message) => {
    setTimeout(() => self.onmessage?.({data: {type: 'result', id: message.id, ...next}}), 0);
  });
  const preview = mountTypeScriptPreview(host, {document: doc, workerFactory: () => worker});
  assert.equal(preview.input.value, TS_PREVIEW_DEFAULT_SOURCE);
  let result = await preview.run();
  assert.equal(result.ok, true);
  assert.equal(findAll(host, '.typescript-output')[0].textContent, 'hello 5');
  next = {ok: false, output: '', error: 'bad type', errorLine: 2, code: ''};
  result = await preview.run();
  assert.equal(result.ok, false);
  const note = findAll(host, '.typescript-error')[0];
  assert.equal(note.textContent, 'Line 2: bad type');
  assert.equal(note.dataset.errorLine, '2');
  preview.destroy();
  assert.equal(host.children.length, 0);
});

test('the pure preview module does not evaluate user code and the worker does', () => {
  const pure = readFileSync(new URL('../app/typescript-preview.js', import.meta.url), 'utf8');
  assert.equal(/\bnew\s+Function\b/.test(pure), false);
  assert.equal(/\beval\s*\(/.test(pure), false);
  const worker = readFileSync(new URL('../app/typescript-worker.js', import.meta.url), 'utf8');
  assert.ok(worker.includes("from './typescript-preview.js'"));
  assert.ok(worker.includes('new Function'));
  assert.ok(worker.includes('console'));
  assert.ok(worker.includes('errorLine'));
});
