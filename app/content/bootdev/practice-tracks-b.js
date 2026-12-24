// Extra non-write practice items for the SQL and Data Modelling track.
// Contract: export one object keyed by lessonId. Each value is an array of
// practice items with this shape:
//   {id, kind, conceptId, language, prompt, starter, solution, hints, ...}
// predict: options (2+ unique strings) and answer (integer index).
// trace/explain: answer (string); explain also has rubric (1+ strings).
// debug/extend: language 'python', differing starter and solution strings,
// tests: 1-3 {args, expected}; solution passes, starter fails.
// Every item carries starter and solution strings ('' is allowed for
// predict/trace/explain). Use language 'sql' for SQL self-checks and 'python'
// for runnable code items. Item ids use `${lessonId}-practice-${kind}`.
export const practiceTracksB = {
  'bd-sql-relations': [
    {
      id: 'bd-sql-relations-practice-trace',
      kind: 'trace',
      conceptId: 'sql-tables-and-keys',
      language: 'sql',
      prompt: 'The users table has ids [1, 2]. The orders table has user_id values [1, 2, 2, 7]. Under the foreign key rule, which orders are valid and which one is rejected?',
      answer: 'The three orders with user_id 1, 2, and 2 are valid because those users exist. The order with user_id 7 is rejected because no user has id 7.',
      starter: '',
      solution: '',
      hints: ['Check each orders.user_id against the users.id list.', 'A foreign key value must match an existing row in the referenced table.']
    },
    {
      id: 'bd-sql-relations-practice-explain',
      kind: 'explain',
      conceptId: 'sql-tables-and-keys',
      language: 'sql',
      prompt: 'Explain why copying the user email into every orders row breaks the one-source-of-truth rule.',
      answer: 'The same email is stored in many rows, so changing it means updating every copy. If one copy is missed, the rows disagree. Keep the email only in users and join to it when needed.',
      rubric: [
        'Names the repeated copy of the email in many order rows',
        'Explains an update problem or names the join from orders to users as the fix'
      ],
      starter: '',
      solution: '',
      hints: ['Think about what happens when the user changes their email.', 'Each fact belongs in one table; orders can point at users with user_id.']
    }
  ],
  'bd-sql-payments': [
    {
      id: 'bd-sql-payments-practice-debug',
      kind: 'debug',
      conceptId: 'sql-tables-and-keys',
      language: 'python',
      prompt: 'Fix daily_total(payments, day) so it returns the sum of amount_cents for only the payments on that day, or 0 when there are none.',
      starter: 'def daily_total(payments, day):\n    return sum(payment["amount_cents"] for payment in payments)\n',
      solution: 'def daily_total(payments, day):\n    return sum(payment["amount_cents"] for payment in payments if payment["day"] == day)\n',
      hints: ['The buggy version adds every payment and ignores the day.', 'Filter with if payment["day"] == day before summing.'],
      tests: [
        {
          args: [[{ day: '2026-12-18', amount_cents: 129900 }, { day: '2026-12-18', amount_cents: 5000 }, { day: '2026-12-19', amount_cents: 2500 }], '2026-12-18'],
          expected: 134900
        },
        {
          args: [[{ day: '2026-12-18', amount_cents: 129900 }, { day: '2026-12-19', amount_cents: 2500 }], '2026-12-19'],
          expected: 2500
        },
        {
          args: [[{ day: '2026-12-18', amount_cents: 129900 }], '2026-12-20'],
          expected: 0
        }
      ]
    }
  ],
  'bd-sql-where': [
    {
      id: 'bd-sql-where-practice-predict',
      kind: 'predict',
      conceptId: 'sql-select-filter-sort',
      language: 'sql',
      prompt: 'Which clause runs first in a SELECT query?',
      options: ['ORDER BY', 'WHERE', 'SELECT', 'LIMIT'],
      answer: 1,
      starter: '',
      solution: '',
      hints: ['The database starts at the table and filters before it names columns.', 'FROM runs first, then WHERE keeps rows.']
    },
    {
      id: 'bd-sql-where-practice-debug',
      kind: 'debug',
      conceptId: 'sql-select-filter-sort',
      language: 'python',
      prompt: 'Fix top_orders(rows, user_id, minimum) so it keeps rows for that user with total at least minimum and returns them sorted by total descending.',
      starter: 'def top_orders(rows, user_id, minimum):\n    return [row for row in rows if row[0] == user_id and row[1] > minimum]\n',
      solution: 'def top_orders(rows, user_id, minimum):\n    kept = [row for row in rows if row[0] == user_id and row[1] >= minimum]\n    return sorted(kept, key=lambda row: -row[1])\n',
      hints: ['The strict > drops a row whose total equals the minimum.', 'Filter with >=, then sort by row[1] in descending order.'],
      tests: [
        { args: [[[1, 3000], [1, 2500], [2, 5000], [1, 100]], 1, 2500], expected: [[1, 3000], [1, 2500]] },
        { args: [[[2, 500], [1, 100], [2, 2500]], 2, 2500], expected: [[2, 2500]] },
        { args: [[[1, 100], [2, 9000]], 1, 2500], expected: [] }
      ]
    },
    {
      id: 'bd-sql-where-practice-explain',
      kind: 'explain',
      conceptId: 'sql-select-filter-sort',
      language: 'sql',
      prompt: 'Explain why `SELECT total_cents AS big FROM orders WHERE big > 2500` fails, and name the correct clause.',
      answer: 'WHERE runs before SELECT, so the alias big does not exist yet. Repeat total_cents in WHERE, or use the alias later in ORDER BY where SELECT has already named it.',
      rubric: [
        'Says WHERE runs before SELECT',
        'Says the alias is unknown in WHERE and names ORDER BY or repeating total_cents as the fix'
      ],
      starter: '',
      solution: '',
      hints: ['The execution order is FROM, WHERE, SELECT, ORDER BY, LIMIT.', 'Aliases are created by SELECT, so they are visible only after it.']
    },
    {
      id: 'bd-sql-where-practice-extend',
      kind: 'extend',
      conceptId: 'sql-select-filter-sort',
      language: 'python',
      prompt: 'Write page_total(rows, minimum, limit) that keeps rows with total at least minimum, sorts them by total descending, then returns at most limit rows.',
      starter: 'def page_total(rows, minimum, limit):\n    return []\n',
      solution: 'def page_total(rows, minimum, limit):\n    kept = [row for row in rows if row[1] >= minimum]\n    return sorted(kept, key=lambda row: -row[1])[:limit]\n',
      hints: ['Run the steps in query order: filter, sort, then cut.', 'Use sorted(..., key=lambda row: -row[1])[:limit] after the filter.'],
      tests: [
        { args: [[[1, 3000], [1, 2500], [2, 5000], [1, 100]], 2500, 2], expected: [[2, 5000], [1, 3000]] },
        { args: [[[1, 3000], [1, 2500], [2, 5000], [1, 100]], 2500, 5], expected: [[2, 5000], [1, 3000], [1, 2500]] },
        { args: [[[1, 100], [2, 200]], 500, 3], expected: [] }
      ]
    }
  ],
  'bd-sql-join': [
    {
      id: 'bd-sql-join-practice-predict',
      kind: 'predict',
      conceptId: 'sql-joins-and-aggregation',
      language: 'sql',
      prompt: 'A user has no orders. Which join returns a row for that user with NULL in the order columns?',
      options: ['INNER JOIN', 'LEFT JOIN', 'CROSS JOIN', 'No join can keep that user'],
      answer: 1,
      starter: '',
      solution: '',
      hints: ['Inner join keeps only matching pairs.', 'Left join keeps every left row and fills missing right columns with NULL.']
    },
    {
      id: 'bd-sql-join-practice-trace',
      kind: 'trace',
      conceptId: 'sql-joins-and-aggregation',
      language: 'sql',
      prompt: 'users has two rows: ann (id 1) and ben (id 2). orders has one row for user_id 1. How many rows do an INNER JOIN and a LEFT JOIN return?',
      answer: 'INNER JOIN returns 1 row for ann. LEFT JOIN returns 2 rows: ann with the order columns, and ben with NULL order columns.',
      starter: '',
      solution: '',
      hints: ['Inner join drops rows with no match.', 'Left join keeps ben and uses NULL for the missing order columns.']
    },
    {
      id: 'bd-sql-join-practice-debug',
      kind: 'debug',
      conceptId: 'sql-joins-and-aggregation',
      language: 'python',
      prompt: 'Fix joined_totals(users, orders) so it returns one [email, total] pair for every user, using None as the total when a user has no orders.',
      starter: 'def joined_totals(users, orders):\n    return [[user["email"], order["total"]] for user in users for order in orders if order["user_id"] == user["id"]]\n',
      solution: 'def joined_totals(users, orders):\n    pairs = []\n    for user in users:\n        matches = [order["total"] for order in orders if order["user_id"] == user["id"]]\n        if matches:\n            pairs.extend([user["email"], total] for total in matches)\n        else:\n            pairs.append([user["email"], None])\n    return pairs\n',
      hints: ['The current code behaves like an inner join and drops users with no orders.', 'For each user, add one pair per matching order; if there are none, add a pair with None.'],
      tests: [
        {
          args: [[{ id: 1, email: 'ann' }, { id: 2, email: 'ben' }], [{ user_id: 1, total: 2500 }, { user_id: 1, total: 500 }]],
          expected: [['ann', 2500], ['ann', 500], ['ben', null]]
        },
        {
          args: [[{ id: 1, email: 'ann' }], []],
          expected: [['ann', null]]
        },
        {
          args: [[], [{ user_id: 1, total: 2500 }]],
          expected: []
        }
      ]
    },
    {
      id: 'bd-sql-join-practice-extend',
      kind: 'extend',
      conceptId: 'sql-joins-and-aggregation',
      language: 'python',
      prompt: 'Write order_counts(users, orders) that returns one count per user in the same order as users, counting 0 for a user with no orders.',
      starter: 'def order_counts(users, orders):\n    return [0 for user in users]\n',
      solution: 'def order_counts(users, orders):\n    return [sum(1 for order in orders if order["user_id"] == user["id"]) for user in users]\n',
      hints: ['Keep every user, even when the count is zero.', 'For each user, count the orders whose user_id equals that user id.'],
      tests: [
        {
          args: [[{ id: 1, email: 'ann' }, { id: 2, email: 'ben' }], [{ user_id: 1, total: 2500 }, { user_id: 1, total: 500 }]],
          expected: [2, 0]
        },
        {
          args: [[{ id: 1, email: 'ann' }], [{ user_id: 2, total: 900 }]],
          expected: [0]
        },
        {
          args: [[{ id: 1, email: 'ann' }, { id: 2, email: 'ben' }], []],
          expected: [0, 0]
        }
      ]
    }
  ],
  'bd-sql-indexes': [
    {
      id: 'bd-sql-indexes-practice-predict',
      kind: 'predict',
      conceptId: 'sql-null-cte-indexes',
      language: 'sql',
      prompt: 'There is a plain index on orders(user_id). Which WHERE clause can use it?',
      options: ['WHERE user_id = 1', 'WHERE user_id + 0 = 1', 'WHERE lower(user_id) = "1"', 'WHERE total_cents + 0 = 2500'],
      answer: 0,
      starter: '',
      solution: '',
      hints: ['A function or expression around the column hides the indexed value.', 'The index stores raw user_id values, so compare the column directly.']
    },
    {
      id: 'bd-sql-indexes-practice-trace',
      kind: 'trace',
      conceptId: 'sql-null-cte-indexes',
      language: 'sql',
      prompt: 'A table has 1,000 rows. EXPLAIN QUERY PLAN shows SCAN before an index and SEARCH ... USING INDEX after it. Which plan reads every row, and which plan uses the shortcut?',
      answer: 'SCAN reads every row in the table. SEARCH ... USING INDEX jumps to the matching rows through the index shortcut.',
      starter: '',
      solution: '',
      hints: ['SCAN means read the table from start to end.', 'USING INDEX means the planner can jump to the indexed key interval.']
    },
    {
      id: 'bd-sql-indexes-practice-explain',
      kind: 'explain',
      conceptId: 'sql-null-cte-indexes',
      language: 'sql',
      prompt: 'Explain why `WHERE total_cents + 0 = 2500` cannot use a plain index on total_cents.',
      answer: 'Wrapping the column in an expression hides the raw indexed value from the planner. The database must compute total_cents + 0 for every row, so it scans the table. Compare total_cents directly to use the index.',
      rubric: [
        'Says the expression or function hides the indexed column value',
        'Says the planner must evaluate every row or scan instead of searching the index'
      ],
      starter: '',
      solution: '',
      hints: ['The index stores total_cents values, not the result of total_cents + 0.', 'Rewriting the condition as total_cents = 2500 exposes the indexed value.']
    },
    {
      id: 'bd-sql-indexes-practice-extend',
      kind: 'extend',
      conceptId: 'sql-null-cte-indexes',
      language: 'python',
      prompt: 'Write rows_read(rows, wanted, indexed) that returns how many rows the query inspects: all rows when indexed is False, or only the rows whose user_id equals wanted when indexed is True.',
      starter: 'def rows_read(rows, wanted, indexed):\n    return len(rows)\n',
      solution: 'def rows_read(rows, wanted, indexed):\n    if not indexed:\n        return len(rows)\n    return sum(1 for row in rows if row["user_id"] == wanted)\n',
      hints: ['Without an index, the scan reads every row.', 'With an index, count only the rows that match wanted in the indexed column.'],
      tests: [
        {
          args: [[{ id: 10, user_id: 1 }, { id: 11, user_id: 2 }, { id: 12, user_id: 1 }], 1, false],
          expected: 3
        },
        {
          args: [[{ id: 10, user_id: 1 }, { id: 11, user_id: 2 }, { id: 12, user_id: 1 }], 1, true],
          expected: 2
        },
        {
          args: [[{ id: 10, user_id: 1 }, { id: 11, user_id: 2 }], 9, true],
          expected: 0
        }
      ]
    }
  ]
};
