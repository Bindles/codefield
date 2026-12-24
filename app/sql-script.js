// Shared SQL script helpers for native Boot.dev SQL runner and worker.

function lineOfFirstToken(text, baseLine) {
  let line = baseLine;
  let index = 0;
  while (index < text.length) {
    const character = text[index];
    if (character === '\n') { line += 1; index += 1; continue; }
    if (/\s/.test(character)) { index += 1; continue; }
    if (character === '-' && text[index + 1] === '-') {
      const end = text.indexOf('\n', index + 2);
      if (end === -1) return line;
      index = end + 1;
      line += 1;
      continue;
    }
    if (character === '/' && text[index + 1] === '*') {
      const end = text.indexOf('*/', index + 2);
      if (end === -1) return line;
      line += (text.slice(index, end + 2).match(/\n/g) || []).length;
      index = end + 2;
      continue;
    }
    return line;
  }
  return line;
}

/**
 * Split a SQL script into single statements while respecting quotes and
 * comments. Each result carries the line of its first real token.
 */
export function splitSqlStatements(source) {
  const text = String(source ?? '');
  const statements = [];
  let start = 0;
  let line = 1;
  let startLine = 1;
  let single = false;
  let double = false;
  let lineComment = false;
  let blockComment = false;
  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    const next = text[index + 1];
    if (lineComment) {
      if (character === '\n') { lineComment = false; line += 1; }
      continue;
    }
    if (blockComment) {
      if (character === '\n') line += 1;
      if (character === '*' && next === '/') { blockComment = false; index += 1; }
      continue;
    }
    if (single) {
      if (character === '\n') line += 1;
      if (character === "'" && next === "'") { index += 1; continue; }
      if (character === "'") single = false;
      continue;
    }
    if (double) {
      if (character === '\n') line += 1;
      if (character === '"' && next === '"') { index += 1; continue; }
      if (character === '"') double = false;
      continue;
    }
    if (character === '-' && next === '-') { lineComment = true; index += 1; continue; }
    if (character === '/' && next === '*') { blockComment = true; index += 1; continue; }
    if (character === "'") { single = true; continue; }
    if (character === '"') { double = true; continue; }
    if (character === '\n') { line += 1; continue; }
    if (character === ';') {
      const segment = text.slice(start, index + 1);
      const sql = segment.trim();
      if (/[^\s;]/.test(sql.replace(/--[^\n]*/g, '').replace(/\/\*[\s\S]*?\*\//g, ''))) {
        statements.push({ sql, line: lineOfFirstToken(segment, startLine) });
      }
      start = index + 1;
      startLine = line;
    }
  }
  const tail = text.slice(start).trim();
  if (/[^\s;]/.test(tail.replace(/--[^\n]*/g, '').replace(/\/\*[\s\S]*?\*\//g, ''))) {
    statements.push({ sql: tail, line: lineOfFirstToken(text.slice(start), startLine) });
  }
  return statements;
}

export function formatSqlCell(value) {
  if (value === null || value === undefined) return 'NULL';
  if (value instanceof Uint8Array) return `BLOB (${value.byteLength} bytes)`;
  if (typeof value === 'bigint') return value.toString();
  if (typeof value === 'object') {
    try { return JSON.stringify(value); } catch { return String(value); }
  }
  return String(value);
}

/** Format the array returned by sql.js db.exec for one statement. */
export function formatSqlResult(exec, statement = '') {
  if (!Array.isArray(exec) || !exec.length) {
    return /^\s*(?:--[^\n]*\n\s*|\/\*[\s\S]*?\*\/\s*)*(?:SELECT|WITH|VALUES|PRAGMA|EXPLAIN)\b/i.test(String(statement || ''))
      ? '(0 rows)'
      : 'OK';
  }
  const last = exec[exec.length - 1];
  const columns = Array.isArray(last?.columns) ? last.columns.map(String) : [];
  const values = Array.isArray(last?.values) ? last.values : [];
  if (!columns.length) return 'OK';
  if (!values.length) return '(0 rows)';
  return values.slice(0, 200).map(row => row.map(formatSqlCell).join(' | ')).join('\n');
}

export function sqlErrorText(error) {
  return String(error?.message || error || 'The SQL statement failed.').replace(/\s+/g, ' ').trim().slice(0, 500);
}

/**
 * Execute already split statements with an exec(sql) function that returns
 * sql.js db.exec output. A statement error does not stop later statements.
 */
export function executeSqlStatements(exec, setup, statements) {
  const outcomes = [];
  try {
    exec('PRAGMA foreign_keys = ON;');
    if (String(setup || '').trim()) exec(setup);
  } catch (error) {
    const message = sqlErrorText(error);
    return [{ ok: false, error: message, statement: 'setup', line: 1 }];
  }
  for (const statement of statements) {
    try {
      outcomes.push({ ok: true, exec: exec(statement.sql), statement: statement.sql, line: statement.line });
    } catch (error) {
      outcomes.push({ ok: false, error: sqlErrorText(error), statement: statement.sql, line: statement.line });
    }
  }
  return outcomes;
}

/**
 * Turn raw statement outcomes into display text, a status, and trace steps.
 */
export function summarizeSqlOutcomes(outcomes, statements = []) {
  const results = [];
  const outputLines = [];
  let firstError = '';
  for (let index = 0; index < outcomes.length; index += 1) {
    const outcome = outcomes[index] || {};
    const statement = outcome.statement || statements[index]?.sql || '';
    const line = Number.isInteger(outcome.line) ? outcome.line : (statements[index]?.line || 1);
    if (outcome.ok) {
      const text = formatSqlResult(outcome.exec, statement);
      results.push({ ok: true, statement, line, output: text, error: '' });
      if (text) outputLines.push(text);
    } else {
      const error = outcome.error || 'The SQL statement failed.';
      if (!firstError) firstError = error;
      const text = `Error: ${error}`;
      results.push({ ok: false, statement, line, output: '', error });
      outputLines.push(text);
    }
  }
  return { ok: !firstError, error: firstError, output: outputLines.join('\n'), results };
}

export function sqlTraceSteps(summary) {
  return summary.results.map(result => {
    const statement = result.statement.replace(/\s+/g, ' ').trim();
    const clipped = statement.length > 80 ? `${statement.slice(0, 77)}...` : statement;
    return {
      line: result.line,
      event: 'line',
      variables: [
        { name: 'Statement', value: clipped },
        { name: 'Result', value: result.ok ? result.output : `Error: ${result.error}` }
      ]
    };
  });
}
