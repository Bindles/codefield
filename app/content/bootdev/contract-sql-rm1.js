// Boot.dev Path 2.0 lesson contracts for the RM1 next-chapter SQL lessons.
const hint = (level, text, evidence) => ({ level, text, evidence });
const reviewed = '2026-12-21';

export const sqlRm1Contracts = {
  'bd-sql-constraints': {
    conceptId: 'sql-tables-and-keys',
    prediction: {
      kind: 'choice',
      conceptId: 'sql-tables-and-keys',
      prompt: 'Which column constraint should stop a row whose `celsius` value is below -273?',
      options: ['PRIMARY KEY', 'UNIQUE', 'CHECK (celsius >= -273)', 'DEFAULT -273'],
      answer: 2,
      explanation: 'A CHECK constraint evaluates a condition for every row and rejects a write that makes it false. A default only fills a missing value.'
    },
    traceFixtures: [{
      id: 'bd-sql-constraints-trace',
      conceptId: 'sql-tables-and-keys',
      language: 'sql',
      code: "CREATE TABLE readings (\n  id INTEGER PRIMARY KEY,\n  sensor TEXT NOT NULL,\n  celsius INTEGER NOT NULL CHECK (celsius >= -273)\n);\nINSERT INTO readings (id, sensor, celsius) VALUES (1, 'room', 21);\nINSERT OR IGNORE INTO readings (id, sensor, celsius) VALUES (2, 'room', -300);\nINSERT INTO readings (id, sensor, celsius) VALUES (3, 'roof', 14);\nSELECT id, sensor, celsius FROM readings ORDER BY id;",
      expected: {
        output: 'OK\nOK\nOK\nOK\n1 | room | 21\n3 | roof | 14',
        minSteps: 5,
        facts: [
          'the CHECK (celsius >= -273) constraint rejects the -300 row, so OR IGNORE skips it',
          'rows 1 and 3 satisfy NOT NULL and CHECK, so the final SELECT prints both and omits id 2'
        ]
      }
    }],
    practice: [
      {
        id: 'bd-sql-constraints-practice-predict',
        kind: 'predict',
        conceptId: 'sql-tables-and-keys',
        language: 'sql',
        prompt: 'A table has `sensor TEXT NOT NULL` and `celsius INTEGER CHECK (celsius >= -273)`. Which constraint stops a row with `sensor = NULL`?',
        options: ['NOT NULL', 'CHECK', 'PRIMARY KEY only', 'No constraint'],
        answer: 0,
        starter: '',
        solution: '',
        hints: ['NOT NULL is about whether a value is present.', 'CHECK tests a condition on a non-NULL value; it does not replace presence.']
      },
      {
        id: 'bd-sql-constraints-practice-explain',
        kind: 'explain',
        conceptId: 'sql-tables-and-keys',
        language: 'sql',
        prompt: 'Explain why a CHECK constraint on the table is stronger than validating a value only in application code.',
        answer: 'A table constraint is checked by the database on every INSERT and UPDATE, no matter which script or service writes the row. Validation in one application function can be skipped by a migration, a console session, or a second client, so the rule belongs next to the data.',
        starter: '',
        solution: '',
        hints: ['Mention who enforces the rule and when.', 'Name a path that can bypass application validation.'],
        rubric: [
          'States that the database enforces the constraint on every write',
          'Names a path that can bypass an application-only check'
        ]
      }
    ],
    hints: [
      hint(1, 'Decide whether the rule is about presence or about a condition on the value.', 'NOT NULL checks presence; CHECK tests an expression such as `celsius >= -273`.'),
      hint(2, 'A CHECK constraint rejects the whole write when its expression is false.', 'The -300 row fails `celsius >= -273`, so OR IGNORE skips it.'),
      hint(3, 'Print `reject` when the price is below zero; the valid range starts at 0.', 'The checkpoint price is -5, so the CHECK `price >= 0` fails.')
    ],
    misconception: 'A DEFAULT value enforces a rule about which values are allowed.',
    counterexample: 'A column with `DEFAULT 0` still accepts an explicit -5 unless a CHECK (price >= 0) constraint rejects it.',
    source: { title: 'SQLite: CREATE TABLE and constraints', url: 'https://sqlite.org/lang_createtable.html' },
    reviewed
  },
  'bd-sql-crud': {
    conceptId: 'sql-tables-and-keys',
    prediction: {
      kind: 'choice',
      conceptId: 'sql-tables-and-keys',
      prompt: 'What does `UPDATE tasks SET done = 1` without a WHERE clause do?',
      options: ['Updates the first row only', 'Updates every row in tasks', 'Changes the column default', 'Fails with a syntax error'],
      answer: 1,
      explanation: 'An UPDATE with no WHERE applies its SET clause to every row in the table. A WHERE clause is what limits the write to matching rows.'
    },
    traceFixtures: [{
      id: 'bd-sql-crud-trace',
      conceptId: 'sql-tables-and-keys',
      language: 'sql',
      code: "CREATE TABLE tasks (\n  id INTEGER PRIMARY KEY,\n  title TEXT NOT NULL,\n  done INTEGER NOT NULL DEFAULT 0 CHECK (done IN (0, 1))\n);\nINSERT INTO tasks (id, title) VALUES (1, 'Read'), (2, 'Write');\nUPDATE tasks SET done = 1 WHERE id = 1;\nDELETE FROM tasks WHERE id = 2;\nSELECT id, title, done FROM tasks ORDER BY id;",
      expected: {
        output: 'OK\nOK\nOK\nOK\n1 | Read | 1',
        minSteps: 5,
        facts: [
          'INSERT adds tasks 1 and 2, then UPDATE sets done = 1 only on the row where id = 1',
          'DELETE removes the row where id = 2, so the final SELECT returns only 1 | Read | 1'
        ]
      }
    }],
    practice: [
      {
        id: 'bd-sql-crud-practice-predict',
        kind: 'predict',
        conceptId: 'sql-tables-and-keys',
        language: 'sql',
        prompt: 'A tasks table has rows with ids 1, 2, and 3. What does `DELETE FROM tasks WHERE id = 2;` leave?',
        options: ['All three rows', 'Rows 1 and 3', 'Row 2 only', 'No rows'],
        answer: 1,
        starter: '',
        solution: '',
        hints: ['WHERE picks exactly the row whose id matches 2.', 'DELETE removes the matching row and keeps the rest.']
      },
      {
        id: 'bd-sql-crud-practice-explain',
        kind: 'explain',
        conceptId: 'sql-tables-and-keys',
        language: 'sql',
        prompt: 'Explain what WHERE does in UPDATE and DELETE, and why you run a SELECT with the same WHERE first.',
        answer: 'WHERE chooses which rows the write applies to. Without it, UPDATE or DELETE touches every row in the table. Running a SELECT with the same WHERE shows the exact rows before changing anything, so a missing or too-wide condition is caught first.',
        starter: '',
        solution: '',
        hints: ['Compare one matching row with every row.', 'Explain what the preview SELECT proves.'],
        rubric: [
          'States that WHERE selects the rows changed by UPDATE or DELETE',
          'States that a missing WHERE affects every row',
          'Explains why a preview SELECT with the same WHERE is useful'
        ]
      }
    ],
    hints: [
      hint(1, 'Look at the WHERE clause after each write statement.', '`WHERE id = 1` limits the UPDATE to task 1; `WHERE id = 2` limits the DELETE to task 2.'),
      hint(2, 'Without WHERE, UPDATE and DELETE apply to the whole table.', 'The example has WHERE clauses on both writes, so only one row changes and one row is removed.'),
      hint(3, 'Start at 3 rows, subtract 1 for the delete, then add 2 for the inserts.', 'The final count is 3 - 1 + 2 = 4.')
    ],
    misconception: 'An UPDATE or DELETE without WHERE changes only the first row.',
    counterexample: '`UPDATE tasks SET done = 1;` has no WHERE, so every task becomes done = 1, not only the first row.',
    source: { title: 'SQLite: SQL language syntax', url: 'https://sqlite.org/lang.html' },
    reviewed
  }
};
