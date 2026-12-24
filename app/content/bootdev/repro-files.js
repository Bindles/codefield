import { p, py, sql, textCode, note, quiz, retrieval, drill, mission, dive, step } from './shared.js';

// Deeper lessons: "Debugging Lab" (bd-debug), Stage 2, and "SQL and Data
// Modelling" (bd-sql), Stage 4.
export const reproDeeper = [
  dive({
    id: 'bd-debug-errors',
    number: 1,
    title: 'Read a traceback from the bottom up',
    summary: 'The last line names the error. The line above it says where. The frame below it says who called whom.',
    language: 'python',
    level: 'beginner',
    minutes: 30,
    tags: ['Debugging', 'Traceback', 'Reading errors'],
    objectives: [
      'Read the error type and message on the last line of a traceback.',
      'Find the failing file and line number.',
      'Explain the call order from the frames, bottom to top.'
    ],
    body: [
      p('A Python traceback is a list of frames, oldest first. Read it from the top: the first frame is where the program started; the last frame is where the error happened. Then read the last line: the error type and the message.'),
      textCode('text', `Traceback (most recent call last):
  File "main.py", line 7, in <module>
    print(total / count)
  File "main.py", line 2, in average
    return total / count
ZeroDivisionError: division by zero`, 'Line 7 called average; the failing operation is on line 2. The error type is ZeroDivisionError.', 'Traceback'),
      py(`def average(total, count):
    return total / count

print(average(10, 0))`, 'The bug is not in average: it received a count of 0. The caller or the data is wrong first.', { runnable: false, label: 'Input that fails' }),
      note('Deep dive · error type before message', 'The error type (`ZeroDivisionError`, `KeyError`, `IndexError`, `TypeError`) tells you the kind of failure. The message tells you the value (the key, the index, the types). Read both out loud before you change a line.'),
      quiz('What is the first thing to read in a traceback?', ['The first line', 'The error type and message on the last line', 'The file name only', 'The line numbers from the top'], 1, 'The last line names the error type and the message; then find the failing line.'),
      retrieval('What are the three facts every traceback gives you?', 'The error type, the failing file and line, and the call path that led there.', 'One is the kind, one is the place, one is the route.')
    ],
    rule: { title: 'Last line first', text: 'Read the error type and message on the last line, then find the failing frame. The frames above show how the program got there.' },
    trap: { title: 'Fixing the line that raised', text: 'The failing line is often correct. `ZeroDivisionError` in average means the caller gave 0 as a count. Fix the data or the caller first.' },
    see: { title: 'each frame is a call', text: 'In the trace, step into the failing call. The stack entry disappears when the call returns or raises; the traceback is that stack printed at the raise.' },
    ladder: ['Predict the error type before you run the example.', 'Read the traceback and say which line called which.', 'Name a second input that shows the same error.'],
    plan: ['Minutes 0–10: read the traceback from the top and bottom.', 'Minutes 10–20: run the example and find the failing frame.', 'Minutes 20–30: quiz, retrieval, checkpoint.'],
    checkpoint: { prompt: 'Print the error type name `ZeroDivisionError` from a list of error names: the last one.', language: 'python', starter: 'errors = ["KeyError", "ZeroDivisionError"]\n', expect: { kind: 'output', value: 'ZeroDivisionError' }, hints: ['The last item is at index -1.', 'Print `errors[-1]`.'], solution: 'errors = ["KeyError", "ZeroDivisionError"]\nprint(errors[-1])' },
    problem: 'bd-debug-trace-lines',
    steps: [step('read', 'Traceback anatomy', 'Frames, then the error line.'), step('predict', 'Which error', 'Predict the error type before you run.'), step('trace', 'The stack at raise', 'Compare the traceback frames with the stack.'), step('quiz', 'First line to read', 'Pick the part of the traceback to read first.')]
  }),
  dive({
    id: 'bd-debug-reproduce',
    number: 8,
    title: 'Reproduce, isolate, fix, prevent',
    summary: 'A bug is not fixed until it fails on purpose in a test, then passes. The four steps keep you from guessing.',
    language: 'python',
    level: 'beginner',
    minutes: 30,
    tags: ['Debugging', 'Tests', 'Method'],
    objectives: [
      'Write a small failing case that shows the bug.',
      'Shrink the failing case to the smallest input.',
      'Add a test so the bug cannot return silently.'
    ],
    body: [
      p('Step one is reproduce: find the smallest input that shows the wrong result. A bug you cannot make happen on demand is a bug you are only guessing about. Step two is isolate: remove parts of the input and code until nothing else is left but the cause.'),
      py(`def total_price(prices):
    total = 0
    for price in prices:
        total += price
    return total - 1

print(total_price([10, 20]))`, 'Reproduce: 29 instead of 30. Shrink to one price: 9 instead of 10. The cause is the `- 1`.'),
      py(`def total_price(prices):
    total = 0
    for price in prices:
        total += price
    return total

assert_list = [[10, 20], [10], []]
for prices in assert_list:
    expected = sum(prices)
    print(prices, total_price(prices) == expected)`, 'Prevent: test the one-item, two-item, and empty cases as proof.'),
      quiz('What is the first step after you see a wrong result?', ['Change the code', 'Write a small input that shows the bug', 'Ask for help', 'Add a print everywhere'], 1, 'Reproduce first: a small, repeatable failing input points at the cause.'),
      retrieval('Name the four steps of a debugging method in order.', 'Reproduce, isolate, fix, and prevent (with a test).', 'The last one is a test.')
    ],
    rule: { title: 'A failing case first', text: 'Find the smallest input that fails, then change one thing at a time. End with a test that passes and would have failed before.' },
    trap: { title: 'A fix without a test', text: 'Changing code until the output looks right can hide two bugs that cancel out. The test records the correct answer and fails if the bug returns.' },
    see: { title: 'before and after the fix', text: 'Run the buggy and fixed versions on the same small input. The value of `total` differs on the return line before any output is printed.' },
    ladder: ['Shrink `[10, 20]` to the smallest failing input.', 'Name the one line that causes the bug.', 'Add the empty-list case to the test.'],
    plan: ['Minutes 0–10: read the four steps.', 'Minutes 10–20: reproduce and shrink the bug.', 'Minutes 20–30: quiz, retrieval, checkpoint.'],
    checkpoint: { prompt: 'Print the total of `[10, 20]` using a loop and an accumulator.', language: 'python', starter: 'prices = [10, 20]\ntotal = 0\n', expect: { kind: 'output', value: '30' }, hints: ['Add each price to total inside a loop.', 'Print total after the loop.'], solution: 'prices = [10, 20]\ntotal = 0\nfor price in prices:\n    total += price\nprint(total)' },
    problem: 'bd-debug-smallest-fail',
    steps: [step('read', 'Four steps', 'Reproduce, isolate, fix, prevent.'), step('predict', 'Small failing input', 'Predict the smallest input that shows the total is off by one.'), step('trace', 'One price at a time', 'Follow total through each loop pass on [10].'), step('debug', 'Find the cause', 'Shrink the input to one price.'), step('explain', 'Why a test', 'Say what the test prevents.')]
  }),
  dive({
    id: 'bd-sql-relations',
    number: 1,
    title: 'Tables hold facts; keys link them',
    summary: 'A relational table stores one kind of fact. Rows are identified by a key. A foreign key points at another row.',
    language: 'sql',
    level: 'intermediate',
    minutes: 35,
    tags: ['SQL', 'Modeling', 'Keys'],
    objectives: [
      'Name the primary key of a table.',
      'Explain what a foreign key guarantees.',
      'Spot a table that mixes two kinds of facts.'
    ],
    body: [
      p('A relational database stores data as tables. Each table has columns (attributes) and rows (one fact each). A primary key names each row uniquely. The classic mistake is one big table that describes two things at once: users and their orders in one row.'),
      sql(`CREATE TABLE users (
  id INTEGER PRIMARY KEY,
  email TEXT NOT NULL UNIQUE
);

CREATE TABLE orders (
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  total_cents INTEGER NOT NULL CHECK (total_cents >= 0)
);`, 'users and orders are two kinds of fact. The foreign key user_id must point at a real user.', 'Schema'),
      p('The foreign key is a rule, not a suggestion: the database rejects an order whose user_id does not exist. That rule is one of the reasons the relational model holds together. Your code cannot forget it.'),
      sql(`INSERT INTO users (id, email) VALUES (1, 'ann@example.com');
INSERT INTO orders (id, user_id, total_cents) VALUES (10, 1, 2500);
INSERT INTO orders (id, user_id, total_cents) VALUES (11, 99, 2500);
-- ERROR: foreign key constraint failed`, 'The second order points at user 99, which does not exist.', 'Run it'),
      quiz('What does the foreign key on orders.user_id guarantee?', ['The order total is positive', 'The user_id matches a real row in users', 'Users and orders are in one table', 'The order id is unique'], 1, 'A foreign key points at a referenced row; the database refuses a value that has no matching row.'),
      retrieval('Why split users and orders into two tables?', 'A user has facts that exist once (email), and an order has facts that exist many times per user. One table per kind of fact, linked by a key, removes repeats and lets the database enforce the link.', 'Think "one fact in one place".')
    ],
    rule: { title: 'One kind of fact per table', text: 'A table describes one kind of thing. Its primary key names each row; a foreign key in another table points at it.' },
    trap: { title: 'Storing the same fact twice', text: 'If the user email is copied into every order row, changing it means updating every copy. Keep it in users and join when you need it.' },
    see: { title: 'two tables, one link', text: 'Draw two boxes, users and orders. Draw an arrow from orders.user_id to users.id. Each order row has exactly one arrow.' },
    ladder: ['Write the two tables for a notes app: notes and tags.', 'Name the primary key and the foreign key.', 'Add one constraint that should always be true.'],
    plan: ['Minutes 0–10: read the two kinds of fact.', 'Minutes 10–20: run the schema and see the foreign key error.', 'Minutes 20–30: quiz, retrieval, checkpoint.'],
    checkpoint: { prompt: 'Print the number of rows: there are 3 users and 4 orders. Count only the users.', language: 'python', starter: 'users = 3\norders = 4\n', expect: { kind: 'output', value: '3' }, hints: ['Print the users count.', 'Do not add the orders.'], solution: 'users = 3\norders = 4\nprint(users)' },
    problem: 'bd-sql-primary-key',
    steps: [step('read', 'One fact per table', 'Rows, columns, keys.'), step('predict', 'Bad foreign key', 'Predict what happens when an order names user 99.'), step('trace', 'Insert a bad row', 'Watch the foreign key refuse user 99.'), step('explain', 'Why split', 'What goes wrong if email is copied into orders?'), step('debug', 'Split the facts', 'Move user email into users so orders do not repeat it.')]
  }),
  dive({
    id: 'bd-sql-join',
    number: 15,
    title: 'A join combines rows by a key',
    summary: 'An inner join keeps only the rows that match on both sides. A left join keeps every left row and fills empty right columns with NULL.',
    language: 'sql',
    level: 'intermediate',
    minutes: 35,
    tags: ['SQL', 'Join', 'NULL'],
    objectives: [
      'Predict how many rows an inner join and a left join return.',
      'Explain what NULL means in a joined column.',
      'Choose join type from the question you are answering.'
    ],
    body: [
      sql(`SELECT users.email, orders.total_cents
FROM users
JOIN orders ON orders.user_id = users.id;`, 'Inner join: only users who have at least one order appear.', 'Inner join'),
      sql(`SELECT users.email, orders.total_cents
FROM users
LEFT JOIN orders ON orders.user_id = users.id;`, 'Left join: every user appears. A user with no orders has NULL in total_cents.', 'Left join'),
      p('The join condition is a question: which pairs of rows are allowed together? An inner join keeps only allowed pairs. The row count can grow: two orders for one user give two rows for that user. A common wrong belief is that a join never changes the number of rows.'),
      textCode('sql', `COUNT(*) counts rows (2 for a user with 2 orders);
COUNT(orders.id) counts non-NULL matches (2);
COUNT(DISTINCT users.id) counts users (1).`, 'Ask what you are counting before you write COUNT.', 'Counting'),
      py(`users = [{"id": 1, "email": "ann"}, {"id": 2, "email": "ben"}]
orders = [{"id": 10, "user_id": 1, "total": 2500}, {"id": 11, "user_id": 1, "total": 500}]
inner = [(u["email"], o["total"]) for u in users for o in orders if o["user_id"] == u["id"]]
left = [(u["email"], next((o["total"] for o in orders if o["user_id"] == u["id"]), None)) for u in users]
print(inner)
print(left)`, 'The list version shows the same two rules: inner produces 2 rows; left produces 2 rows, one with None.'),
      quiz('A user has 3 orders. How many rows does an inner join of users and orders give for that user?', ['1', '3', '0', 'It depends on the column order'], 1, 'One row per matching pair: one per order.'),
      retrieval('When does a left join produce NULL, and why?', 'When a row on the left has no matching row on the right. The left row is kept and the right columns are filled with NULL to show the missing match.', 'Left rows never disappear.')
    ],
    rule: { title: 'Join by key, then choose what to keep', text: 'A join pairs rows where the key matches. Inner keeps matches only; left keeps every left row and fills missing right columns with NULL.' },
    trap: { title: 'A join multiplies rows', text: 'Joining one user to many orders gives many rows for that user. Any later sum over the result counts the user once per order unless you group or use DISTINCT correctly.' },
    see: { title: 'the two result tables', text: 'Run the Python example and read the two lists: the inner join drops ben; the left join keeps ben with None.' },
    ladder: ['Predict the row count of the inner join for the example.', 'Add a third user with no orders and predict the left join.', 'Write the SQL for the same two queries.'],
    plan: ['Minutes 0–10: read the two join rules.', 'Minutes 10–20: run the list version and predict both.', 'Minutes 20–30: quiz, retrieval, checkpoint.'],
    checkpoint: { prompt: 'Return the email of each user in the list, one per line: ann then ben.', language: 'python', starter: 'users = [{"id": 1, "email": "ann"}, {"id": 2, "email": "ben"}]\n', expect: { kind: 'output', value: 'ann\nben' }, hints: ['Loop over users and print `user["email"]`.', 'Each email goes on its own line.'], solution: 'users = [{"id": 1, "email": "ann"}, {"id": 2, "email": "ben"}]\nfor user in users:\n    print(user["email"])' },
    problem: 'bd-sql-join-count',
    steps: [step('read', 'Match on a key', 'What a join keeps.'), step('predict', 'Row count', 'How many rows for one user with 3 orders?'), step('trace', 'Match each order', 'Follow the join key for a user with three orders.'), step('explain', 'NULL means missing', 'Why does the left join show NULL?'), step('debug', 'Keep unmatched users', 'Change the join to a LEFT JOIN so a user with no orders still appears.')]
  }),
  dive({
    id: 'bd-sql-payments',
    number: 22,
    title: 'Payments: money is a count of cents',
    summary: 'Store money in whole cents, never as a float. Group payments by day and check the sum against the ledger.',
    language: 'sql',
    level: 'intermediate',
    minutes: 35,
    tags: ['SQL', 'Money', 'Aggregation'],
    objectives: [
      'Explain why 0.1 + 0.2 is not 0.3 in floating point.',
      'Store money as INTEGER cents.',
      'Group rows by day and sum them safely.'
    ],
    body: [
      py(`print(0.1 + 0.2)
print(0.1 + 0.2 == 0.3)
print(round(0.1 + 0.2, 2))`, 'Floating point cannot hold 0.1 exactly; the sum is 0.30000000000000004. For money this is a real bug.'),
      sql(`CREATE TABLE payments (
  id INTEGER PRIMARY KEY,
  paid_on TEXT NOT NULL,
  amount_cents INTEGER NOT NULL CHECK (amount_cents > 0)
);

INSERT INTO payments (id, paid_on, amount_cents) VALUES
  (1, '2026-12-18', 129900),
  (2, '2026-12-18', 5000),
  (3, '2026-12-19', 2500);

SELECT paid_on, SUM(amount_cents) AS total_cents
FROM payments
GROUP BY paid_on
ORDER BY paid_on;`, '2026-12-18 has 134900 cents; 2026-12-19 has 2500. Every number is exact.', 'SQL'),
      p('A report can then format cents as dollars only at the edge: divide at display time, not in the stored data. The ledger and the report then agree to the cent.'),
      quiz('Why store 12.99 as 1299 cents instead of 12.99 as a float?', ['It uses less space', 'Floating point cannot store 12.99 exactly', 'SQL has no float type', 'Cents sort faster'], 1, 'Floating point rounds decimal fractions like 0.1 and 0.2; whole cents are exact.'),
      retrieval('Where in a payments system do you convert cents to dollars?', 'At the edge, when you display the value or send it to a system that uses dollars. The stored value stays integer cents.', 'The last step, not the first.')
    ],
    rule: { title: 'Money is an integer count of cents', text: 'Store amounts as integer cents. Format them as dollars only when you display them.' },
    trap: { title: 'Comparing floats for equality', text: '`0.1 + 0.2 == 0.3` is false. Equity cheque totals with == and they will not match. Compare cents as integers.' },
    see: { title: 'the exact sum', text: 'Run the SQL GROUP BY and check the two rows by hand: 129900 + 5000 = 134900. Summing cents gives that exact number.' },
    ladder: ['Predict `0.1 + 0.2 == 0.3`.', 'Write the GROUP BY for a weekly total.', 'Format 134900 cents as a dollar string.'],
    plan: ['Minutes 0–10: read the float trap.', 'Minutes 10–20: run the Python and SQL examples.', 'Minutes 20–30: quiz, retrieval, checkpoint.'],
    checkpoint: { prompt: 'Print the total in cents: 129900 and 5000.', language: 'python', starter: 'a = 129900\nb = 5000\n', expect: { kind: 'output', value: '134900' }, hints: ['Add the two integers.', 'Print `a + b`.'], solution: 'a = 129900\nb = 5000\nprint(a + b)' },
    problem: 'bd-sql-group-sum',
    steps: [step('read', 'Cents, not floats', 'Why money is an integer.'), step('predict', 'Float equality', 'Is 0.1 + 0.2 equal to 0.3?'), step('trace', 'Group and sum', 'Follow the rows into two groups.'), step('quiz', 'Cents or floats', 'Pick the safe column type for money.')]
  }),
  dive({
    id: 'bd-sql-indexes',
    number: 27,
    title: 'An index is a shortcut to rows',
    summary: 'An index is a sorted copy of one column with pointers to the rows. It makes lookups fast and writes slower.',
    language: 'sql',
    level: 'intermediate',
    minutes: 35,
    tags: ['SQL', 'Index', 'Performance'],
    objectives: [
      'Explain what an index does for a WHERE on the indexed column.',
      'Say which queries cannot use an index.',
      'Read a query plan and find the scan.'
    ],
    body: [
      sql(`CREATE INDEX idx_orders_user ON orders (user_id);

EXPLAIN QUERY PLAN
SELECT id, total_cents FROM orders WHERE user_id = 1;`, 'With the index, the plan says SEARCH orders USING INDEX. Without it: SCAN orders.', 'Query plan'),
      p('Without an index, `WHERE user_id = 1` reads every row and checks it: O(n). With an index on user_id, the database jumps straight to the user interval: O(log n) to find it, then O(k) for the k matching rows.'),
      p('An index is not free. Every INSERT, UPDATE, and DELETE must also update each index on the table, and an index takes space. Add an index for a query you run often on a large table; do not add one to every column.'),
      sql(`-- Uses the index: equality on the leading column
SELECT * FROM orders WHERE user_id = 1;

-- Cannot use the index: function on the column
SELECT * FROM orders WHERE total_cents + 0 = 2500;

-- Uses the index: range on the leading column
SELECT * FROM orders WHERE user_id BETWEEN 10 AND 20;`, 'A function around the column hides the indexed value from the planner.', 'Index use'),
      quiz('What does an index cost?', ['Nothing; it is only a hint', 'Slower writes and more space', 'Slower reads', 'Loss of the primary key'], 1, 'Each write updates every index, and the index itself takes space.'),
      retrieval('Name one query shape that cannot use a plain index on a column, and why.', 'Wrapping the column in a function, for example `WHERE lower(email) = ...` when the index is on `email`. The indexed value is hidden. Or a leading wildcard in LIKE.', 'Think about the value the index actually stores.')
    ],
    rule: { title: 'Index the column you filter on', text: 'An index speeds up search on its leading column. It slows writes and uses space. Measure a query you actually run.' },
    trap: { title: 'An index on every column', text: 'More indexes mean slower writes and a larger database. A composite index `(user_id, created_at)` serves filters on `user_id` first, then both.' },
    see: { title: 'the plan line', text: 'Run `EXPLAIN QUERY PLAN` with and without the index. Compare `SCAN` (every row) with `SEARCH ... USING INDEX` (jump to the rows).' },
    ladder: ['Predict the plan line before and after the index.', 'Write a query that cannot use the index.', 'Choose one column in a notes table to index and say why.'],
    plan: ['Minutes 0–10: read the shortcut idea.', 'Minutes 10–20: compare the two plans.', 'Minutes 20–30: quiz, retrieval, checkpoint.'],
    checkpoint: { prompt: 'How many rows does a scan read: 1000 rows in the table, a search that finds 3. Print the number the scan reads.', language: 'python', starter: 'rows = 1000\nfound = 3\n', expect: { kind: 'output', value: '1000' }, hints: ['A scan reads every row, not only the matches.', 'Print `rows`.'], solution: 'rows = 1000\nfound = 3\nprint(rows)' },
    problem: 'bd-sql-index-column',
    steps: [step('read', 'Shortcut or scan', 'What the plan line says.'), step('predict', 'Scan or search', 'Which rows does a scan read?'), step('trace', 'Scan versus seek', 'Compare the query plan lines before and after the index.'), step('explain', 'Cost of an index', 'Say one cost of adding an index.'), step('debug', 'Add the missing index', 'Add an index on the filtered column and read the new plan.')]
  })
];
