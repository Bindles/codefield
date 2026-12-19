# SQL cell (HV04)

The SQL cell runs SQLite in a browser worker with the local `sql.js` build. It
is a standalone editor tool; it does not add SQL to the 11-language run picker
and it never sends SQL text or query results over the network.

## Files

- `app/sql-cell.js` — pure result parsing, safe table rendering, worker client,
  and the small `mountSqlCell` UI.
- `app/sql-worker.js` — classic worker. It loads
  `./vendor/sql/sql-wasm.js` and `./vendor/sql/sql-wasm.wasm` with
  `importScripts` and runs one in-memory SQLite database per request.
- `app/vendor/sql/` — local `sql.js` 1.17.0 assets copied from the package.

## Result shape

`runSqlCell(sql, options)` resolves one object:

```js
{
  ok: true,
  columns: ['name', 'score'],
  rows: [['Ada', 42]],
  rowCount: 3,
  truncated: false,
  timedOut: false,
  durationMs: 12,
  error: '',
  message: ''
}
```

`parseSqlResult` normalises missing or malformed worker data. `rows` are always
arrays in column order; object rows are mapped through `columns`. The worker
caps returned rows at 500 and sets `truncated: true` when it drops extra rows.
`renderSqlResultTable(container, result, {document, maxRows = 200})` paints at
most `maxRows` rows and adds a note when the view is bounded.

## Timeout

`runSqlCell` starts a timer (default 2000 ms). When the timer fires it
terminates the worker and resolves:

```js
{ok: false, timedOut: true, error: 'Query stopped after 2000 ms.'}
```

A recursive CTE or other runaway query cannot keep consuming CPU after the
timeout because the worker is terminated. The next run starts a fresh worker
and a fresh in-memory database.

## Editor panel

The shared editor tools panel has a **Cells** button. It lazily imports the SQL
and TypeScript cells and opens one dialog with both tools. The SQL cell has a
textarea, a 44 px Run button, Ctrl/Cmd+Enter, a status line, and a scrollable
result table. All data cells use `textContent`; HTML in a query result is shown
as text.

## Limits

- SQLite runs in memory; data disappears when the worker terminates.
- Results are capped at 500 rows in the worker and 200 rows in the table.
- The table shows the last result set returned by a multi-statement script.
- A timeout stops the worker; it does not roll back statements already run.
- The cell needs a browser with module/worker support and local static assets.

## Tests

`node --test tests/sql-cell.test.js` covers result parsing, safe table
rendering, row bounds, success, error, timeout and worker termination, the
mounted UI, and checks that the worker uses only local vendored assets.
`tools/cells-check.mjs` runs the real worker in a browser.
