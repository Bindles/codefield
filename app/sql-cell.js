// SQL cell (HV04).
//
// Runs SQLite in a browser worker with the local vendored sql.js build. The
// module exports pure parsing and table rendering so Node tests can cover the
// result shape without a browser. No SQL text or result leaves the tab.

import { splitSqlStatements } from './sql-script.js';

export const SQL_CELL_DEFAULT_SQL = [
  'CREATE TABLE scores (name TEXT, score INTEGER);',
  "INSERT INTO scores VALUES ('Ada', 42), ('Lin', 38), ('Sam', 31);",
  'SELECT name, score FROM scores ORDER BY score DESC;'
].join('\n');

export const SQL_CELL_ROW_LIMIT = 200;
export const SQL_CELL_DEFAULT_TIMEOUT_MS = 2000;

let styleDocument = null;

/** Add the small shared cell layout once per document. */
export function ensureCellStyles(doc = globalThis.document) {
  if (!doc || !doc.createElement || !doc.head) return;
  if (styleDocument === doc || doc.getElementById?.('cf-cell-styles')) return;
  const style = doc.createElement('style');
  style.id = 'cf-cell-styles';
  style.textContent = [
    '.sql-cell,.typescript-preview{display:flex;flex-direction:column;gap:.55rem;min-width:0;box-sizing:border-box;max-width:100%}',
    '.sql-cell label,.typescript-preview label{font-size:.82rem;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:#b8cbc5}',
    '.sql-cell textarea,.typescript-preview textarea{box-sizing:border-box;width:100%;min-height:7.5rem;resize:vertical;border:1px solid #375155;border-radius:.6rem;background:#0f171d;color:#eef7f2;padding:.7rem;font:0.9rem/1.45 ui-monospace,SFMono-Regular,Consolas,monospace}',
    '.sql-cell textarea:focus-visible,.typescript-preview textarea:focus-visible{outline:2px solid #b8ffdf;outline-offset:2px}',
    '.cell-actions{display:flex;flex-wrap:wrap;align-items:center;gap:.6rem}',
    '.sql-cell-run,.typescript-run{min-height:44px;padding:.5rem 1rem;border:1px solid #5f9d8c;border-radius:.6rem;background:#17382f;color:#d9ffef;font-weight:700;cursor:pointer}',
    '.sql-cell-run:disabled,.typescript-run:disabled{opacity:.65;cursor:progress}',
    '.sql-cell-run:focus-visible,.typescript-run:focus-visible{outline:2px solid #b8ffdf;outline-offset:2px}',
    '.cell-status{margin:0;font-size:.84rem;color:#b8cbc5}',
    '.cell-status[data-tone="error"]{color:#ffb3a3}',
    '.sql-cell-table-wrap{overflow-x:auto;max-width:100%;border:1px solid #375155;border-radius:.6rem}',
    '.sql-cell-table{width:100%;border-collapse:collapse;font-size:.86rem}',
    '.sql-cell-table th,.sql-cell-table td{padding:.45rem .6rem;border-bottom:1px solid #2a3b42;text-align:left;vertical-align:top;white-space:nowrap;max-width:22rem;overflow:hidden;text-overflow:ellipsis}',
    '.sql-cell-table th{background:#15222b;color:#bde9da;font-weight:700}',
    '.sql-cell-table tr:last-child td{border-bottom:0}',
    '.sql-cell-note,.sql-cell-empty,.sql-cell-error,.typescript-error{margin:0;font-size:.84rem;color:#b8cbc5}',
    '.sql-cell-error,.typescript-error{color:#ffb3a3}',
    '.typescript-output{margin:0;min-height:3rem;max-height:14rem;overflow:auto;white-space:pre-wrap;border:1px solid #375155;border-radius:.6rem;background:#0f171d;padding:.7rem;font:0.86rem/1.45 ui-monospace,SFMono-Regular,Consolas,monospace;color:#eef7f2}',
    '.cell-lab-dialog{box-sizing:border-box;width:min(58rem,calc(100vw - 1.5rem));max-height:calc(100dvh - 1.5rem);overflow:auto;border:1px solid #375155;border-radius:.9rem;background:#15222b;color:#eef7f2;padding:1rem;box-shadow:0 24px 70px #000a}',
    '.cell-lab-dialog::backdrop{background:#05090ccc}',
    '.cell-lab-head{display:flex;align-items:center;justify-content:space-between;gap:1rem;margin-bottom:.8rem}',
    '.cell-lab-head h2{margin:0;font-size:1.15rem}',
    '.cell-lab-close{min-height:44px;min-width:44px;border:1px solid #375155;border-radius:.6rem;background:#0f171d;color:#eef7f2;cursor:pointer}',
    '.cell-lab-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1rem;align-items:start}',
    '.cell-lab-section{min-width:0;padding:1rem;border:1px solid #2a3b42;border-radius:.75rem;background:#101920}',
    '.cell-lab-section h3{margin:0 0 .6rem;font-size:1rem}',
    '@media(max-width:760px){.cell-lab-grid{grid-template-columns:minmax(0,1fr)}}',
    '@media(max-width:360px){.cell-lab-dialog{width:calc(100vw - .75rem);padding:.7rem}.cell-lab-section{padding:.7rem}.sql-cell-table th,.sql-cell-table td{max-width:12rem}}'
  ].join('\n');
  doc.head.append(style);
  styleDocument = doc;
}

export function formatSqlValue(value) {
  if (value === null || value === undefined) return 'NULL';
  if (value instanceof Uint8Array) return `BLOB (${value.byteLength} bytes)`;
  if (typeof value === 'bigint') return value.toString();
  if (typeof value === 'object') {
    try {
      return JSON.stringify(value);
    } catch {
      return String(value);
    }
  }
  return String(value);
}

/** Normalise the worker response into one stable result shape. */
export function parseSqlResult(input = {}) {
  const source = input && typeof input === 'object' ? input : {};
  const columns = Array.isArray(source.columns) ? source.columns.map(value => String(value)) : [];
  const rows = Array.isArray(source.rows)
    ? source.rows.map(row => {
      if (Array.isArray(row)) return row;
      if (row && typeof row === 'object') return columns.map(column => row[column]);
      return [];
    })
    : [];
  const rowCount = Number.isFinite(source.rowCount)
    ? Math.max(0, Math.trunc(source.rowCount))
    : rows.length;
  const durationMs = Number.isFinite(source.durationMs)
    ? Math.max(0, Math.round(source.durationMs))
    : 0;
  return {
    ok: source.ok !== false,
    columns,
    rows,
    rowCount,
    truncated: source.truncated === true,
    durationMs,
    timedOut: source.timedOut === true,
    error: typeof source.error === 'string' ? source.error : '',
    message: typeof source.message === 'string' ? source.message : ''
  };
}

function clearNode(node) {
  if (!node) return;
  if (typeof node.replaceChildren === 'function') node.replaceChildren();
  else if (Array.isArray(node.children)) node.children.length = 0;
  if (typeof node.textContent === 'string') node.textContent = '';
}

/**
 * Paint a SQL result as a safe table. Every value goes through textContent.
 */
export function renderSqlResultTable(container, result, options = {}) {
  if (!container) return null;
  const doc = options.document || container.ownerDocument || globalThis.document;
  if (!doc || typeof doc.createElement !== 'function') return container;
  const maxRows = Number.isFinite(options.maxRows)
    ? Math.max(1, Math.trunc(options.maxRows))
    : SQL_CELL_ROW_LIMIT;
  const parsed = parseSqlResult(result);
  clearNode(container);

  if (!parsed.ok) {
    const error = doc.createElement('p');
    error.className = 'sql-cell-error';
    error.setAttribute('role', 'alert');
    error.textContent = parsed.error || 'The SQL query failed.';
    container.append(error);
    if (container.dataset) container.dataset.state = 'error';
    return container;
  }

  if (!parsed.columns.length) {
    const empty = doc.createElement('p');
    empty.className = 'sql-cell-empty';
    empty.textContent = parsed.message || (parsed.rowCount
      ? `${parsed.rowCount} ${parsed.rowCount === 1 ? 'row' : 'rows'} changed.`
      : 'Query ran. No rows returned.');
    container.append(empty);
    if (container.dataset) {
      container.dataset.state = 'empty';
      container.dataset.rows = '0';
    }
    return container;
  }

  const wrap = doc.createElement('div');
  wrap.className = 'sql-cell-table-wrap';
  const table = doc.createElement('table');
  table.className = 'sql-cell-table';
  const head = doc.createElement('thead');
  const headRow = doc.createElement('tr');
  for (const column of parsed.columns) {
    const cell = doc.createElement('th');
    cell.setAttribute('scope', 'col');
    cell.textContent = column;
    headRow.append(cell);
  }
  head.append(headRow);
  const body = doc.createElement('tbody');
  const shown = parsed.rows.slice(0, maxRows);
  if (!shown.length) {
    const row = doc.createElement('tr');
    const cell = doc.createElement('td');
    cell.setAttribute('colspan', String(parsed.columns.length));
    cell.textContent = 'No rows returned.';
    row.append(cell);
    body.append(row);
  } else {
    for (const values of shown) {
      const row = doc.createElement('tr');
      for (let index = 0; index < parsed.columns.length; index += 1) {
        const cell = doc.createElement('td');
        cell.textContent = formatSqlValue(values[index]);
        row.append(cell);
      }
      body.append(row);
    }
  }
  table.append(head, body);
  wrap.append(table);
  container.append(wrap);

  const note = doc.createElement('p');
  note.className = 'sql-cell-note';
  const hidden = Math.max(0, parsed.rows.length - shown.length);
  const limited = parsed.truncated || hidden > 0;
  const base = `${parsed.rowCount} ${parsed.rowCount === 1 ? 'row' : 'rows'}`;
  note.textContent = limited
    ? `${base} · showing ${shown.length}${parsed.truncated ? ' (worker limit)' : ''}`
    : base;
  container.append(note);
  if (container.dataset) {
    container.dataset.state = 'table';
    container.dataset.rows = String(shown.length);
    container.dataset.rowCount = String(parsed.rowCount);
    container.dataset.truncated = String(limited);
  }
  return container;
}

function attachListener(worker, type, handler) {
  if (!worker || typeof handler !== 'function') return () => {};
  if (typeof worker.addEventListener === 'function') {
    worker.addEventListener(type, handler);
    return () => {
      try { worker.removeEventListener(type, handler); } catch {}
    };
  }
  const key = type === 'message' ? 'onmessage' : 'onerror';
  worker[key] = handler;
  return () => {
    if (worker[key] === handler) worker[key] = null;
  };
}

function clockNow(options) {
  if (typeof options.now === 'function') return Number(options.now()) || 0;
  if (typeof performance !== 'undefined' && typeof performance.now === 'function') return performance.now();
  return Date.now();
}

/**
 * Run one SQL script in a worker. The worker is terminated on success, error,
 * cancellation, or timeout, so a runaway query cannot keep consuming CPU.
 */
export function runSqlCell(sql, options = {}) {
  const text = String(sql ?? '');
  const timeoutMs = Number.isFinite(options.timeoutMs)
    ? Math.min(60_000, Math.max(50, Math.trunc(options.timeoutMs)))
    : SQL_CELL_DEFAULT_TIMEOUT_MS;
  const workerUrl = options.workerUrl || './sql-worker.js';
  const factory = typeof options.workerFactory === 'function'
    ? options.workerFactory
    : (typeof Worker !== 'undefined' ? (url, config) => new Worker(url, config) : null);
  if (!factory) {
    return Promise.resolve(parseSqlResult({ok: false, error: 'This browser cannot start a SQL worker.'}));
  }

  const id = `sql-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  const startedAt = clockNow(options);
  let worker = null;
  let settled = false;
  let timer = 0;
  let detachMessage = () => {};
  let detachError = () => {};

  return new Promise(resolve => {
    function finish(result) {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      detachMessage();
      detachError();
      try { worker?.terminate?.(); } catch {}
      const parsed = parseSqlResult({
        ...result,
        durationMs: Math.max(0, Math.round(clockNow(options) - startedAt))
      });
      resolve(parsed);
    }

    try {
      worker = factory(workerUrl, {name: 'codefield-sql-cell'});
    } catch (error) {
      finish({ok: false, error: String(error?.message || error || 'The SQL worker could not start.')});
      return;
    }
    if (!worker || typeof worker.postMessage !== 'function') {
      finish({ok: false, error: 'The SQL worker did not provide a message port.'});
      return;
    }

    detachMessage = attachListener(worker, 'message', event => {
      const data = event && typeof event === 'object' && 'data' in event ? event.data : event;
      if (!data || typeof data !== 'object') return;
      if (data.id && data.id !== id) return;
      if (data.type === 'error' || data.ok === false) {
        finish({ok: false, error: String(data.error || 'The SQL query failed.')});
        return;
      }
      finish(data);
    });
    detachError = attachListener(worker, 'error', event => {
      finish({ok: false, error: String(event?.message || 'The SQL worker failed to start.')});
    });

    timer = setTimeout(() => {
      finish({
        ok: false,
        timedOut: true,
        error: `Query stopped after ${timeoutMs} ms.`
      });
    }, timeoutMs);

    try {
      worker.postMessage({type: 'run', id, sql: text});
    } catch (error) {
      finish({ok: false, error: String(error?.message || error || 'The SQL query could not be sent.')});
    }
  });
}

/**
 * Run several SQL statements in one fresh worker database. Each statement
 * returns its raw sql.js db.exec result or its error so the caller can show
 * every statement's output, not only the last statement.
 */
export function runSqlScript(sql, options = {}) {
  const statements = splitSqlStatements(sql);
  const timeoutMs = Number.isFinite(options.timeoutMs)
    ? Math.min(60_000, Math.max(50, Math.trunc(options.timeoutMs)))
    : 5000;
  const workerUrl = options.workerUrl || './sql-worker.js';
  const factory = typeof options.workerFactory === 'function'
    ? options.workerFactory
    : (typeof Worker !== 'undefined' ? (url, config) => new Worker(url, config) : null);
  if (!factory) {
    return Promise.resolve({ ok: false, outcomes: [], error: 'This browser cannot start a SQL worker.' });
  }

  const id = `sql-script-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  let worker = null;
  let settled = false;
  let timer = 0;
  let detachMessage = () => {};
  let detachError = () => {};

  return new Promise(resolve => {
    function finish(result) {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      detachMessage();
      detachError();
      try { worker?.terminate?.(); } catch {}
      resolve({
        ok: result.ok !== false,
        outcomes: Array.isArray(result.outcomes) ? result.outcomes : [],
        error: typeof result.error === 'string' ? result.error : '',
        timedOut: result.timedOut === true
      });
    }

    try {
      worker = factory(workerUrl, {name: 'codefield-sql-cell'});
    } catch (error) {
      finish({ok: false, error: String(error?.message || error || 'The SQL worker could not start.')});
      return;
    }
    if (!worker || typeof worker.postMessage !== 'function') {
      finish({ok: false, error: 'The SQL worker did not provide a message port.'});
      return;
    }

    detachMessage = attachListener(worker, 'message', event => {
      const data = event && typeof event === 'object' && 'data' in event ? event.data : event;
      if (!data || typeof data !== 'object') return;
      if (data.id && data.id !== id) return;
      if (data.type === 'error' || data.ok === false) {
        finish({ok: false, error: String(data.error || 'The SQL script failed.')});
        return;
      }
      finish(data);
    });
    detachError = attachListener(worker, 'error', event => {
      finish({ok: false, error: String(event?.message || event || 'The SQL worker failed to start.')});
    });

    timer = setTimeout(() => {
      finish({ok: false, timedOut: true, error: `Query stopped after ${timeoutMs} ms.`});
    }, timeoutMs);

    try {
      worker.postMessage({ type: 'run-script', id, setup: String(options.setup ?? ''), statements });
    } catch (error) {
      finish({ok: false, error: String(error?.message || error || 'The SQL script could not be sent.')});
    }
  });
}

/** Build the small SQL cell UI used by the editor's lazily opened Cells panel. */
export function mountSqlCell(host, options = {}) {
  const doc = options.document || host?.ownerDocument || globalThis.document;
  const root = typeof host === 'string' && doc ? doc.querySelector(host) : host;
  if (!root || typeof root.appendChild !== 'function' || !doc) {
    throw new TypeError('mountSqlCell needs a host element and document.');
  }
  ensureCellStyles(doc);
  root.replaceChildren();

  const section = doc.createElement('section');
  section.className = 'sql-cell';
  section.setAttribute('aria-label', 'SQL cell');

  const label = doc.createElement('label');
  label.htmlFor = 'sql-cell-input';
  label.textContent = 'SQLite query · runs in this tab';

  const input = doc.createElement('textarea');
  input.id = 'sql-cell-input';
  input.spellcheck = false;
  input.value = typeof options.initialSql === 'string' ? options.initialSql : SQL_CELL_DEFAULT_SQL;
  input.setAttribute('aria-label', 'SQL query');

  const actions = doc.createElement('div');
  actions.className = 'cell-actions';
  const runButton = doc.createElement('button');
  runButton.type = 'button';
  runButton.className = 'sql-cell-run';
  runButton.textContent = 'Run SQL';
  const status = doc.createElement('p');
  status.className = 'cell-status';
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');
  status.textContent = 'Ready.';
  actions.append(runButton, status);

  const resultHost = doc.createElement('div');
  resultHost.className = 'sql-cell-result';
  const sampleResult = doc.createElement('p');
  sampleResult.className = 'sql-cell-empty';
  sampleResult.textContent = 'Run the query to see a result table.';
  resultHost.append(sampleResult);

  section.append(label, input, actions, resultHost);
  root.append(section);

  let lastResult = null;
  let destroyed = false;

  async function run() {
    if (destroyed || runButton.disabled) return null;
    runButton.disabled = true;
    status.dataset.tone = '';
    status.textContent = 'Running SQLite…';
    const result = await runSqlCell(input.value, {
      timeoutMs: options.timeoutMs ?? SQL_CELL_DEFAULT_TIMEOUT_MS,
      workerFactory: options.workerFactory,
      workerUrl: options.workerUrl || './sql-worker.js',
      now: options.now
    });
    if (destroyed) return result;
    lastResult = result;
    renderSqlResultTable(resultHost, result, {document: doc, maxRows: options.maxRows});
    if (result.ok) {
      status.dataset.tone = '';
      status.textContent = result.timedOut
        ? result.error
        : `${result.rowCount} ${result.rowCount === 1 ? 'row' : 'rows'} · ${result.durationMs} ms`;
    } else {
      status.dataset.tone = 'error';
      status.textContent = result.error || 'The SQL query failed.';
    }
    runButton.disabled = false;
    return result;
  }

  runButton.onclick = () => { void run(); };
  input.addEventListener('keydown', event => {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault();
      void run();
    }
  });

  return {
    element: section,
    input,
    run,
    getResult: () => lastResult,
    destroy() {
      destroyed = true;
      section.remove();
    }
  };
}
