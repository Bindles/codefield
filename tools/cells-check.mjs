// Usage: node tools/cells-check.mjs [http://127.0.0.1:8765]
//
// Focused browser check for the SQL and TypeScript cells (HV04/HV05):
// - the real SQL worker loads local sql.js assets and runs a query;
// - a runaway query is stopped at the timeout and its worker is terminated;
// - the real TypeScript worker strips types, runs JavaScript and reports a
//   type error line;
// - when the built editor includes the Cells button, opening the dialog and
//   running both cells works with 0 console errors.
//
// The direct worker checks need only the static files, so they work before a
// full route build. The editor-dialog checks run when the button is present.
import {writeFile, mkdir} from 'node:fs/promises';
import {openBrowser} from './lib/browser-session.mjs';

const base = (process.argv[2] || 'http://127.0.0.1:8765').replace(/\/+$/, '');
const problems = [];
const results = [];
const check = (ok, label, value = '') => {
  results.push({ok: Boolean(ok), label, value});
  if (!ok) problems.push(label);
};

const session = await openBrowser({url: base + '/app/', width: 1280, height: 900, settleMs: 400});
try {
  const direct = await session.evaluate(`(async () => {
    const sqlModule = await import('./sql-cell.js');
    const tsModule = await import('./typescript-preview.js');
    const sql = await sqlModule.runSqlCell("SELECT 1 AS answer, 'ok' AS label;", {timeoutMs: 4000});
    const runaway = await sqlModule.runSqlCell(
      'WITH RECURSIVE cnt(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM cnt WHERE x < 100000000) SELECT sum(x) FROM cnt;',
      {timeoutMs: 150}
    );
    const ts = await tsModule.runTypeScriptPreview('const total: number = 2 + 3;\\nconsole.log("sum " + total);', {timeoutMs: 4000});
    const typeError = await tsModule.runTypeScriptPreview('const total: number = "oops";\\nconsole.log(total);', {timeoutMs: 4000});
    return {
      sql,
      runaway,
      ts,
      typeError,
      resources: performance.getEntriesByType('resource').map(entry => entry.name)
    };
  })()`);
  check(direct.sql.ok === true && direct.sql.columns?.[0] === 'answer' && direct.sql.rows?.[0]?.[0] === 1, 'SQL worker runs a local SQLite query', JSON.stringify(direct.sql));
  check(direct.runaway.ok === false && direct.runaway.timedOut === true, 'SQL worker stops a runaway query at the timeout', JSON.stringify(direct.runaway));
  check(direct.ts.ok === true && direct.ts.output === 'sum 5', 'TypeScript worker strips types and runs JavaScript', JSON.stringify(direct.ts));
  check(direct.typeError.ok === false && direct.typeError.errorLine === 1, 'TypeScript worker reports a type error line', JSON.stringify(direct.typeError));
  const localAssets = await session.evaluate(`(async () => {
    const [js, wasm] = await Promise.all([
      fetch('./vendor/sql/sql-wasm.js', {method: 'HEAD'}),
      fetch('./vendor/sql/sql-wasm.wasm', {method: 'HEAD'})
    ]);
    return {js: js.ok, wasm: wasm.ok};
  })()`);
  check(localAssets.js === true && localAssets.wasm === true, 'SQL worker assets resolve locally', JSON.stringify(localAssets));
  const cellRequests = [...new Set(session.events
    .filter(event => event.method === 'Network.requestWillBeSent')
    .map(event => event.params.request.url))];
  const external = cellRequests.filter(url => {
    try {
      const parsed = new URL(url);
      return (parsed.protocol === 'http:' || parsed.protocol === 'https:') && !['127.0.0.1', 'localhost'].includes(parsed.hostname);
    } catch {
      return false;
    }
  });
  check(external.length === 0, 'No external requests from the cells', external.join(', '));

  const editor = await session.evaluate(`(async () => {
    const wait = async (probe, ms = 8000) => {
      const end = performance.now() + ms;
      while (performance.now() < end) {
        const value = probe();
        if (value) return value;
        await new Promise(resolve => setTimeout(resolve, 50));
      }
      return null;
    };
    const findButton = () => document.querySelector('.editor-tools .open-cells-toolbar, .open-cells');
    let button = findButton();
    if (!button) {
      // The Playground boots lazily on first intent. Trigger hydration so the
      // built route bundle mounts the shared editor before this check.
      try { window.__cfHydrate?.(); } catch {}
      button = await wait(findButton, 6000);
    }
    if (!button) return {built: false};
    const tools = document.querySelector('.shared-editor-tools');
    if (tools) tools.open = true;
    button.click();
    const dialog = await wait(() => document.querySelector('.cell-lab-dialog .sql-cell') && document.querySelector('.cell-lab-dialog'));
    if (!dialog) return {built: true, opened: false};
    dialog.querySelector('.sql-cell-run').click();
    const table = await wait(() => dialog.querySelector('.sql-cell-table tbody tr'));
    const tsInput = dialog.querySelector('#typescript-preview-input');
    tsInput.value = 'const total: number = "oops";\\nconsole.log(total);';
    dialog.querySelector('.typescript-run').click();
    const tsError = await wait(() => {
      const note = dialog.querySelector('.typescript-error');
      return note && !note.hidden && note.dataset.errorLine === '1' ? note : null;
    });
    const result = {
      built: true,
      opened: true,
      sqlRows: dialog.querySelectorAll('.sql-cell-table tbody tr').length,
      sqlText: table?.textContent || '',
      tsError: tsError?.textContent || '',
      tsErrorLine: tsError?.dataset.errorLine || '',
      width: Math.round(dialog.querySelector('.cell-lab-grid')?.getBoundingClientRect().width || 0)
    };
    dialog.querySelector('.cell-lab-close')?.click();
    result.closed = !document.querySelector('.cell-lab-dialog');
    return result;
  })()`);
  if (!editor.built) {
    // The route bundle may not be rebuilt yet. Import the shared editor source
    // directly so the lazy Cells dialog is still checked.
    const directEditor = await session.evaluate(`(async () => {
      const {createEditor} = await import('./workspace-editor.js');
      const host = document.createElement('div');
      document.body.append(host);
      let editor = null;
      try {
        editor = createEditor(host, {language: 'javascript', value: 'console.log(1);', surface: 'projects'});
        if (typeof editor.openCells !== 'function') return {hasOpen: false};
        await editor.openCells();
        const dialog = document.querySelector('.cell-lab-dialog');
        const result = {
          hasOpen: true,
          opened: Boolean(dialog?.querySelector('.sql-cell') && dialog?.querySelector('.typescript-preview'))
        };
        dialog?.querySelector('.cell-lab-close')?.click();
        result.closed = !document.querySelector('.cell-lab-dialog');
        return result;
      } catch (error) {
        return {hasOpen: false, error: String(error?.message || error)};
      } finally {
        editor?.destroy?.();
        host.remove();
      }
    })()`);
    check(directEditor.hasOpen === true, 'Editor exposes the lazy Cells tool', JSON.stringify(directEditor));
    check(directEditor.opened === true, 'Cells dialog mounts SQL and TypeScript cells', JSON.stringify(directEditor));
    check(directEditor.closed === true, 'Cells dialog closes cleanly', String(directEditor.closed));
    results.push({ok: true, label: 'Built route button check skipped (route build not present)', value: 'run npm run build, then rerun this check'});
    check(session.consoleErrors().length === 0, 'No console errors from the cells', session.consoleErrors().join(' | '));
  } else {
    check(editor.opened === true, 'Cells button opens the lazy editor dialog', JSON.stringify(editor));
    check(editor.sqlRows > 0, 'SQL cell renders a result table in the dialog', String(editor.sqlRows));
    check(editor.tsErrorLine === '1', 'TypeScript preview shows the type error line', editor.tsError || '');
    check(editor.closed === true, 'Cells dialog closes cleanly', String(editor.closed));
    check(session.consoleErrors().length === 0, 'No console errors from the cells', session.consoleErrors().join(' | '));
  }
  await mkdir('.cache/qa', {recursive: true});
  await writeFile('.cache/qa/cells.json', JSON.stringify({ok: problems.length === 0, results}, null, 2) + '\n');
  console.log(JSON.stringify({ok: problems.length === 0, results, problems}, null, 2));
  if (problems.length) process.exitCode = 1;
} finally {
  await session.close();
}
