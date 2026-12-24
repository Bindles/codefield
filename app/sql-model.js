// SQL statement / result-diff model (LD10, Stage 4).
//
// SQL is not traced line by line. This module compares two result sets from a
// statement and reports the first differing row and column, plus row counts.
// Pure: no DOM, no storage, no SQL engine.

function cell(value) {
  if (value === null) return 'NULL';
  if (value === undefined) return '';
  if (typeof value === 'number' && Number.isNaN(value)) return 'NULL';
  if (typeof value === 'object') {
    try { return JSON.stringify(value); } catch { return String(value); }
  }
  return String(value);
}

function normalizeRow(row) {
  if (Array.isArray(row)) return row.map(cell);
  if (row && typeof row === 'object') return Object.keys(row).sort().map(key => [key, cell(row[key])]);
  return [cell(row)];
}

function rowsOf(result) {
  if (Array.isArray(result)) return result;
  if (result && Array.isArray(result.rows)) return result.rows;
  return [];
}

/**
 * Compare an expected result with the actual result of a SQL statement.
 * Accepts an array of rows or `{columns, rows}`. Rows are compared in order
 * unless `orderInsensitive` is true.
 */
export function diffSqlResults(expected, actual, {orderInsensitive = false} = {}) {
  const left = rowsOf(expected).map(normalizeRow);
  const right = rowsOf(actual).map(normalizeRow);
  const columns = Array.isArray(expected?.columns)
    ? expected.columns.map(String)
    : left[0]?.length
      ? left[0].map((_, index) => `column ${index + 1}`)
      : [];
  if (orderInsensitive) {
    left.sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
    right.sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
  }
  const width = Math.max(left[0]?.length || 0, right[0]?.length || 0, columns.length);
  const limit = Math.min(left.length, right.length);
  for (let row = 0; row < limit; row += 1) {
    for (let col = 0; col < width; col += 1) {
      if ((left[row][col] ?? 'NULL') !== (right[row][col] ?? 'NULL')) {
        return {
          ok: false,
          reason: 'cell-diff',
          row,
          column: col,
          columnName: columns[col] || `column ${col + 1}`,
          expected: left[row][col] ?? 'NULL',
          actual: right[row][col] ?? 'NULL',
          expectedRows: left.length,
          actualRows: right.length,
          summary: `Row ${row + 1}, ${columns[col] || `column ${col + 1}`}: expected ${left[row][col] ?? 'NULL'}, got ${right[row][col] ?? 'NULL'}.`
        };
      }
    }
  }
  if (left.length !== right.length) {
    const longer = left.length > right.length ? 'missing' : 'extra';
    return {
      ok: false,
      reason: longer === 'missing' ? 'missing-rows' : 'extra-rows',
      row: limit,
      column: null,
      columnName: '',
      expected: left.length,
      actual: right.length,
      expectedRows: left.length,
      actualRows: right.length,
      summary: `Expected ${left.length} rows, got ${right.length} rows (${longer} rows from row ${limit + 1}).`
    };
  }
  return {
    ok: true,
    reason: 'match',
    row: null,
    column: null,
    columnName: '',
    expectedRows: left.length,
    actualRows: right.length,
    summary: `Both results have ${left.length} matching rows.`
  };
}

/**
 * A schema diagram for a small SQL project: tables, their columns and the
 * foreign-key edges between them.
 */
export function schemaGraph(schema = {}) {
  const tables = schema && typeof schema === 'object' ? schema : {};
  const nodes = [];
  const edges = [];
  for (const [table, columns] of Object.entries(tables)) {
    const list = Array.isArray(columns) ? columns : Object.keys(columns || {});
    nodes.push({id: table, columns: list.map(String)});
    for (const column of list) {
      const text = String(column);
      const match = /^(\w+)_id$/.exec(text);
      if (match && match[1] !== table && Object.hasOwn(tables, `${match[1]}s`)) {
        edges.push({from: table, column: text, to: `${match[1]}s`});
      }
    }
  }
  return {nodes, edges};
}
