// SQLite worker for the SQL cell (HV04).
//
// Classic worker: sql.js is a UMD build, so load it with importScripts from the
// local vendor folder. No CDN, no network, and no database persists after the
// worker is terminated.

const SQL_SCRIPT = './vendor/sql/sql-wasm.js';
const SQL_LOCATION = './vendor/sql/';
const ROW_LIMIT = 500;

let sqlPromise = null;

function formatValue(value) {
  if (value instanceof Uint8Array) return `BLOB (${value.byteLength} bytes)`;
  if (typeof value === 'bigint') return value.toString();
  return value;
}

function loadSql() {
  if (sqlPromise) return sqlPromise;
  sqlPromise = (async () => {
    importScripts(SQL_SCRIPT);
    const init = self.initSqlJs || (typeof initSqlJs === 'function' ? initSqlJs : null);
    if (typeof init !== 'function') {
      throw new Error('The local SQLite runtime did not load.');
    }
    return init({locateFile: file => SQL_LOCATION + file});
  })();
  return sqlPromise;
}

async function runScript(id, data) {
  const SQL = await loadSql();
  const db = new SQL.Database();
  try {
    db.exec('PRAGMA foreign_keys = ON;');
    const setup = String(data.setup ?? '');
    if (setup.trim()) db.exec(setup);
    const outcomes = [];
    for (const statement of Array.isArray(data.statements) ? data.statements : []) {
      try {
        outcomes.push({ok: true, exec: db.exec(String(statement.sql ?? ''))});
      } catch (error) {
        outcomes.push({ok: false, error: String(error?.message || error || 'The SQL statement failed.').slice(0, 500)});
      }
    }
    self.postMessage({type: 'result', id, ok: true, outcomes});
  } finally {
    db.close();
  }
}

self.onmessage = async event => {
  const data = event && typeof event === 'object' ? event.data : null;
  if (!data || (data.type !== 'run' && data.type !== 'run-script')) return;
  const id = data.id;
  try {
    if (data.type === 'run-script') {
      await runScript(id, data);
      return;
    }
    const sql = String(data.sql ?? '');
    const SQL = await loadSql();
    const db = new SQL.Database();
    try {
      const results = db.exec(sql);
      const last = Array.isArray(results) && results.length ? results[results.length - 1] : null;
      let columns = [];
      let rows = [];
      let rowCount = 0;
      let truncated = false;
      if (last) {
        columns = Array.isArray(last.columns) ? last.columns.map(String) : [];
        const values = Array.isArray(last.values) ? last.values : [];
        rowCount = values.length;
        truncated = values.length > ROW_LIMIT;
        rows = values.slice(0, ROW_LIMIT).map(row => row.map(formatValue));
      } else {
        rowCount = typeof db.getRowsModified === 'function' ? Math.max(0, db.getRowsModified()) : 0;
      }
      self.postMessage({type: 'result', id, ok: true, columns, rows, rowCount, truncated});
    } finally {
      db.close();
    }
  } catch (error) {
    const message = String(error?.message || error || 'The SQL query failed.').slice(0, 500);
    self.postMessage({type: 'error', id, error: message});
  }
};
