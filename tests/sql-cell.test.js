import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {
  parseSqlResult,
  renderSqlResultTable,
  runSqlCell,
  runSqlScript,
  mountSqlCell,
  SQL_CELL_DEFAULT_SQL
} from '../app/sql-cell.js';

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

function findFirst(node, selector) {
  for (const child of node?.children || []) {
    if (matches(child, selector)) return child;
    const nested = findFirst(child, selector);
    if (nested) return nested;
  }
  return null;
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
      return findFirst(head, '#' + id) || findFirst(body, '#' + id);
    }
  };
  return doc;
}

test('parseSqlResult normalizes rows, counts and error flags', () => {
  const rowsOnly = parseSqlResult({ok: true, columns: ['name', 'score'], rows: [['Ada', 42]], rowCount: 7});
  assert.equal(rowsOnly.ok, true);
  assert.deepEqual(rowsOnly.columns, ['name', 'score']);
  assert.deepEqual(rowsOnly.rows, [['Ada', 42]]);
  assert.equal(rowsOnly.rowCount, 7);
  assert.equal(rowsOnly.truncated, false);
  assert.equal(rowsOnly.timedOut, false);

  const objects = parseSqlResult({columns: ['a', 'b'], rows: [{a: 1, b: 2}]});
  assert.deepEqual(objects.rows, [[1, 2]]);
  assert.equal(objects.rowCount, 1);

  const failed = parseSqlResult(null);
  assert.equal(failed.ok, true);
  assert.deepEqual(failed.columns, []);
  const error = parseSqlResult({ok: false, error: 'near "x": syntax error', timedOut: true});
  assert.equal(error.ok, false);
  assert.equal(error.timedOut, true);
  assert.match(error.error, /syntax error/);
});

test('renderSqlResultTable paints a safe table and empty/error states', () => {
  const doc = fakeDocument();
  const host = doc.createElement('div');
  const text = '<img src=x onerror=alert(1)>';
  renderSqlResultTable(host, {
    ok: true,
    columns: ['name', 'score', 'note'],
    rows: [[text, 42, null]],
    rowCount: 1
  }, {document: doc});
  assert.equal(host.dataset.state, 'table');
  assert.equal(host.dataset.rows, '1');
  const table = findAll(host, 'table')[0];
  assert.ok(table);
  assert.deepEqual(findAll(table, 'th').map(node => node.textContent), ['name', 'score', 'note']);
  const cells = findAll(table, 'td').map(node => node.textContent);
  assert.equal(cells[0], text);
  assert.equal(cells[1], '42');
  assert.equal(cells[2], 'NULL');
  assert.equal(cells.join('|').includes('<img'), true);
  assert.equal(findAll(host, '.sql-cell-table-wrap').length, 1);

  const emptyHost = doc.createElement('div');
  renderSqlResultTable(emptyHost, {ok: true, columns: [], rows: [], rowCount: 3}, {document: doc});
  assert.equal(emptyHost.dataset.state, 'empty');
  assert.match(findAll(emptyHost, '.sql-cell-empty')[0].textContent, /3 rows changed/);

  const errorHost = doc.createElement('div');
  renderSqlResultTable(errorHost, {ok: false, error: 'syntax error'}, {document: doc});
  assert.equal(errorHost.dataset.state, 'error');
  assert.equal(findAll(errorHost, '.sql-cell-error')[0].textContent, 'syntax error');
});

test('renderSqlResultTable bounds rows and marks truncation', () => {
  const doc = fakeDocument();
  const host = doc.createElement('div');
  renderSqlResultTable(host, {
    ok: true,
    columns: ['n'],
    rows: [[1], [2], [3]],
    rowCount: 3,
    truncated: true
  }, {document: doc, maxRows: 2});
  const bodyRows = findAll(findAll(host, 'tbody')[0], 'tr');
  assert.equal(bodyRows[0].children.length, 1);
  assert.equal(bodyRows.length, 2);
  assert.match(findAll(host, '.sql-cell-note')[0].textContent, /showing 2/);
  assert.equal(host.dataset.truncated, 'true');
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

test('runSqlCell runs a worker query and terminates the worker', async () => {
  const worker = new FakeWorker((self, message) => {
    setTimeout(() => self.onmessage?.({
      data: {type: 'result', id: message.id, columns: ['answer'], rows: [[42]], rowCount: 1}
    }), 0);
  });
  const result = await runSqlCell('SELECT 42 AS answer;', {
    workerFactory: () => worker,
    now: (() => { let tick = 0; return () => (tick += 5); })()
  });
  assert.equal(result.ok, true);
  assert.deepEqual(result.columns, ['answer']);
  assert.deepEqual(result.rows, [[42]]);
  assert.equal(result.rowCount, 1);
  assert.equal(worker.message.type, 'run');
  assert.equal(worker.message.sql, 'SELECT 42 AS answer;');
  assert.equal(worker.terminated, true);
});

test('runSqlCell stops a runaway query at the timeout and terminates its worker', async () => {
  const worker = new FakeWorker(() => {});
  const result = await runSqlCell('WITH RECURSIVE x(n) AS (SELECT 1 UNION ALL SELECT n+1 FROM x) SELECT * FROM x;', {
    timeoutMs: 50,
    workerFactory: () => worker,
    now: () => 0
  });
  assert.equal(result.ok, false);
  assert.equal(result.timedOut, true);
  assert.equal(result.error, 'Query stopped after 50 ms.');
  assert.equal(worker.terminated, true);
});

test('runSqlCell reports worker errors without throwing', async () => {
  const worker = new FakeWorker((self, message) => {
    self.onmessage?.({data: {type: 'error', id: message.id, error: 'near "bad": syntax error'}});
  });
  const result = await runSqlCell('bad sql', {workerFactory: () => worker});
  assert.equal(result.ok, false);
  assert.match(result.error, /syntax error/);
  assert.equal(worker.terminated, true);
});

test('runSqlScript sends setup and statements, then terminates the worker', async () => {
  const worker = new FakeWorker((self, message) => {
    setTimeout(() => self.onmessage?.({
      data: {
        type: 'result', id: message.id, ok: true,
        outcomes: [{ ok: true, columns: ['answer'], rows: [[1]], rowCount: 1 }, { ok: true, columns: [], rows: [], rowCount: 0 }]
      }
    }), 0);
  });
  const result = await runSqlScript('SELECT 1 AS answer;\nCREATE TABLE t(x);', {
    setup: 'CREATE TABLE seed(x);',
    workerFactory: () => worker
  });
  assert.equal(worker.message.type, 'run-script');
  assert.equal(worker.message.setup, 'CREATE TABLE seed(x);');
  assert.deepEqual(worker.message.statements.map(statement => statement.sql), ['SELECT 1 AS answer;', 'CREATE TABLE t(x);']);
  assert.deepEqual(worker.message.statements.map(statement => statement.line), [1, 2]);
  assert.equal(result.ok, true);
  assert.equal(result.outcomes.length, 2);
  assert.equal(worker.terminated, true);
});

test('runSqlScript reports worker errors and timeouts without throwing', async () => {
  const errorWorker = new FakeWorker((self, message) => {
    self.onmessage?.({data: {type: 'error', id: message.id, error: 'near "bad": syntax error'}});
  });
  const failed = await runSqlScript('bad sql', {workerFactory: () => errorWorker});
  assert.equal(failed.ok, false);
  assert.match(failed.error, /syntax error/);
  assert.equal(errorWorker.terminated, true);

  const timeoutWorker = new FakeWorker(() => {});
  const timedOut = await runSqlScript('WITH RECURSIVE x(n) AS (SELECT 1 UNION ALL SELECT n+1 FROM x) SELECT * FROM x;', {
    timeoutMs: 50,
    workerFactory: () => timeoutWorker,
    now: () => 0
  });
  assert.equal(timedOut.ok, false);
  assert.equal(timedOut.timedOut, true);
  assert.equal(timeoutWorker.terminated, true);
});

test('mountSqlCell renders a working UI and keeps data as text', async () => {
  const doc = fakeDocument();
  const host = doc.createElement('div');
  const worker = new FakeWorker((self, message) => {
    setTimeout(() => self.onmessage?.({
      data: {type: 'result', id: message.id, columns: ['name'], rows: [['<b>Ada</b>']], rowCount: 1}
    }), 0);
  });
  const cell = mountSqlCell(host, {document: doc, workerFactory: () => worker});
  assert.equal(cell.input.value, SQL_CELL_DEFAULT_SQL);
  const result = await cell.run();
  assert.equal(result.ok, true);
  const cellText = findAll(host, 'td')[0].textContent;
  assert.equal(cellText, '<b>Ada</b>');
  assert.match(findAll(host, '.cell-status')[0].textContent, /^1 row · \d+ ms$/);
  cell.destroy();
  assert.equal(host.children.length, 0);
});

test('the SQL worker loads only the local vendored sql.js assets', () => {
  const source = readFileSync(new URL('../app/sql-worker.js', import.meta.url), 'utf8');
  assert.ok(source.includes('./vendor/sql/sql-wasm.js'));
  assert.ok(source.includes('./vendor/sql/'));
  assert.equal(/\b(?:https?:)?\/\//i.test(source), false, 'worker source must not reference a CDN');
  assert.ok(source.includes('new SQL.Database'));
  assert.ok(source.includes('db.exec(sql)'));
});
