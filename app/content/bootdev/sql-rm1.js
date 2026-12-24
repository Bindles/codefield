import { p, sql, note, quiz, retrieval, dive, step } from './shared.js';

// RM1 next-chapter lessons for "SQL and Data Modelling" (bd-sql).
export const sqlRm1Lessons = [
  dive({
    id: 'bd-sql-constraints',
    number: 2,
    title: 'Constraints reject bad rows at the boundary',
    summary: 'NOT NULL, UNIQUE, CHECK, and keys are rules the database enforces on every write. A bad row never enters the table.',
    language: 'sql',
    level: 'intermediate',
    minutes: 30,
    tags: ['SQL', 'Constraints', 'Tables'],
    objectives: [
      'Name what NOT NULL, UNIQUE, and CHECK each reject.',
      'Explain why a constraint is stronger than an application check alone.',
      'Predict which rows a table accepts after a constraint is added.'
    ],
    body: [
      p('A constraint is a rule attached to a column or table. `NOT NULL` says a value must be present, `UNIQUE` says no two rows may share the value, and `CHECK` says an expression must be true for every row. A primary key is the combination of uniqueness and presence for the row identity.'),
      sql(`CREATE TABLE readings (
  id INTEGER PRIMARY KEY,
  sensor TEXT NOT NULL,
  celsius INTEGER NOT NULL CHECK (celsius >= -273)
);

INSERT INTO readings (id, sensor, celsius) VALUES (1, 'room', 21);
INSERT OR IGNORE INTO readings (id, sensor, celsius) VALUES (2, 'room', -300);
INSERT INTO readings (id, sensor, celsius) VALUES (3, 'roof', 14);

SELECT id, sensor, celsius FROM readings ORDER BY id;`, 'The -300 row breaks the CHECK. OR IGNORE keeps the script going and skips it; without OR IGNORE SQLite would raise an error.'),
      p('The database checks constraints on INSERT and UPDATE, from every client and every script. An application check can be skipped by a migration, a console session, or a second service. Put the rule next to the data so every writer must obey it.'),
      note('Deep dive · UNIQUE still allows NULL unless NOT NULL is set', 'In SQLite, multiple NULL values are allowed in a UNIQUE column because NULL means unknown. If every row needs a value, write both UNIQUE and NOT NULL, or make the column a primary key.'),
      quiz('Which constraint stops a row with a negative price when price must be 0 or more?', ['PRIMARY KEY', 'CHECK (price >= 0)', 'UNIQUE', 'DEFAULT 0'], 1, 'A CHECK constraint tests an expression for each row and rejects the write when it is false.'),
      retrieval('What do NOT NULL, UNIQUE, and CHECK each guarantee?', 'NOT NULL requires a value in every row. UNIQUE forbids duplicate values. CHECK requires a boolean expression to be true. The database rejects any write that breaks one of them.', 'One is about presence, one about duplicates, one about a condition.')
    ],
    rule: { title: 'Rules live on the table', text: 'Put invariants in NOT NULL, UNIQUE, CHECK, and keys. The database enforces them on every write, not only in one application path.' },
    trap: { title: 'Checking only in Python', text: 'A validation function can be bypassed by a direct SQL script or another service. If a value must never be negative, add a CHECK to the column as well.' },
    see: { title: 'the skipped row', text: 'Run the SQL example. The table has only ids 1 and 3; the -300 row was ignored by the CHECK. Remove OR IGNORE and run it again to see SQLite report the constraint error.' },
    ladder: ['Name one constraint for a users table with an email column.', 'Predict what happens when celsius is -300.', 'Write a CHECK that keeps quantity above zero.'],
    plan: ['Minutes 0–10: read what each constraint rejects.', 'Minutes 10–20: run the example and identify the skipped row.', 'Minutes 20–30: quiz, retrieval, checkpoint.'],
    checkpoint: { prompt: 'Print `reject` when price is -5 and `accept` otherwise, because the valid price must be 0 or more.', language: 'python', starter: 'price = -5\n', expect: { kind: 'output', value: 'reject' }, hints: ['Compare price with 0.', 'Print `reject` when `price < 0`.'], solution: 'price = -5\nprint("reject" if price < 0 else "accept")' },
    problem: 'bd-sql-check-positive',
    steps: [step('read', 'Constraint types', 'NOT NULL, UNIQUE, CHECK, and keys.'), step('predict', 'Bad row', 'Predict which row the CHECK rejects.'), step('trace', 'Rows after insert', 'Follow each statement and see which ids remain.'), step('quiz', 'Choose a constraint', 'Pick the rule that stops a negative price.')]
  }),
  dive({
    id: 'bd-sql-crud',
    number: 3,
    title: 'INSERT, UPDATE, and DELETE change rows',
    summary: 'INSERT adds rows, UPDATE changes existing rows, and DELETE removes them. WHERE chooses which rows change; without it the statement touches every row.',
    language: 'sql',
    level: 'intermediate',
    minutes: 30,
    tags: ['SQL', 'CRUD', 'WHERE'],
    objectives: [
      'Write INSERT, UPDATE, and DELETE for one table.',
      'Explain what WHERE protects in UPDATE and DELETE.',
      'Check a change by selecting the rows back.'
    ],
    body: [
      p('The three write statements have clear jobs. `INSERT INTO table (...) VALUES (...)` adds a new row. `UPDATE table SET column = value WHERE ...` changes rows that already exist. `DELETE FROM table WHERE ...` removes rows. The `WHERE` clause is the difference between changing one row and changing all of them.'),
      sql(`CREATE TABLE tasks (
  id INTEGER PRIMARY KEY,
  title TEXT NOT NULL,
  done INTEGER NOT NULL DEFAULT 0 CHECK (done IN (0, 1))
);

INSERT INTO tasks (id, title) VALUES (1, 'Read'), (2, 'Write');
UPDATE tasks SET done = 1 WHERE id = 1;
DELETE FROM tasks WHERE id = 2;

SELECT id, title, done FROM tasks ORDER BY id;`, 'The update marks task 1 done; the delete removes task 2; the SELECT proves what is left.'),
      p('Before running an UPDATE or DELETE, run a SELECT with the same WHERE clause and check the rows it returns. If the SELECT shows one row, the write touches one row. A statement without WHERE touches every row in the table, which is rarely what you mean on a real database.'),
      note('Deep dive · a write is a transaction', 'In SQLite and most databases, a statement runs inside a transaction. If the statement fails or you roll back, the change can be undone. A test run inside a transaction can be rolled back so the database stays clean.'),
      quiz('What does `UPDATE tasks SET done = 1` without a WHERE clause do?', ['Nothing', 'Updates the first task only', 'Updates every row in tasks', 'Deletes every row'], 2, 'With no WHERE, the UPDATE applies to every row in the table.'),
      retrieval('What clause picks the rows for UPDATE and DELETE, and what happens when it is missing?', 'WHERE picks the rows that match its condition. Without WHERE, the statement applies to every row in the table.', 'Think about the difference between one row and all rows.')
    ],
    rule: { title: 'WHERE chooses the rows', text: 'INSERT adds a row. UPDATE and DELETE change existing rows chosen by WHERE. Run a matching SELECT first and read the rows before you write.' },
    trap: { title: 'An UPDATE or DELETE with no WHERE', text: '`DELETE FROM tasks;` removes every row, and `UPDATE tasks SET done = 1;` marks every row. Check the WHERE with a SELECT first.' },
    see: { title: 'before and after the write', text: 'Run a SELECT before the UPDATE and DELETE, then run the final SELECT in the example. Compare the row set: task 1 changed, task 2 is gone.' },
    ladder: ['Write an INSERT for a third task.', 'Write an UPDATE that marks only task 1 done.', 'Write a SELECT that checks the WHERE before a DELETE.'],
    plan: ['Minutes 0–10: read the three write statements.', 'Minutes 10–20: run the example and compare the rows.', 'Minutes 20–30: quiz, retrieval, checkpoint.'],
    checkpoint: { prompt: 'A table has 3 rows. DELETE removes 1 row, and INSERT adds 2 rows. Print the final row count.', language: 'python', starter: 'rows = 3\n', expect: { kind: 'output', value: '4' }, hints: ['Subtract the deleted row, then add the inserted rows.', 'Print the final value of `rows`.'], solution: 'rows = 3\nrows = rows - 1\nrows = rows + 2\nprint(rows)' },
    problem: 'bd-sql-row-change',
    steps: [step('read', 'Three write statements', 'INSERT, UPDATE, DELETE, and WHERE.'), step('predict', 'Final rows', 'Predict the rows left after the update and delete.'), step('trace', 'Follow each statement', 'Watch the row count and values change at each step.'), step('quiz', 'Missing WHERE', 'Pick what an UPDATE without WHERE changes.')]
  })
];
