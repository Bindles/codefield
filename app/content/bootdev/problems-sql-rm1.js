import { authoredProblem } from '../building-blocks.js';

// Graded problems for the RM1 next-chapter SQL lessons.
export const sqlRm1Problems = [
  authoredProblem({
    language: 'python',
    id: 'bd-sql-check-positive',
    title: 'Check a reading against its constraints',
    statement: 'A sensor reading needs a non-empty sensor name and a celsius value of -273 or more. Return a list of violated constraints: "sensor" when sensor is empty or None, and "celsius" when celsius is below -273. Return [] when the row is valid.',
    difficulty: 'Easy',
    functionName: 'checkReading',
    params: [{ name: 'sensor', type: 'string' }, { name: 'celsius', type: 'integer' }],
    returns: { type: 'string[]' },
    tags: ['SQL', 'Constraints', 'Validation'],
    examples: [
      { input: 'sensor = "room", celsius = 21', output: '[]' },
      { input: 'sensor = "", celsius = 21', output: '["sensor"]' }
    ],
    constraints: ['-1000 <= celsius <= 1000'],
    hints: ['Check the sensor first, then append "celsius" if the temperature is below -273.', 'Return the violations in the order sensor then celsius.'],
    explanation: 'This mirrors a NOT NULL and CHECK pair on a table. A missing sensor violates the presence rule, a temperature below absolute zero violates the range rule, and both can fail on the same row.',
    starter: 'def checkReading(sensor, celsius):\n    return []\n',
    solution: 'def checkReading(sensor, celsius):\n    problems = []\n    if sensor is None or sensor == "":\n        problems.append("sensor")\n    if celsius < -273:\n        problems.append("celsius")\n    return problems\n',
    tests: [
      { args: ['room', 21], expected: [] },
      { args: ['', 21], expected: ['sensor'] },
      { args: ['room', -300], expected: ['celsius'] },
      { args: [null, -500], expected: ['sensor', 'celsius'], hidden: true }
    ]
  }),
  authoredProblem({
    language: 'python',
    id: 'bd-sql-row-change',
    title: 'Apply inserts and deletes to a row count',
    statement: 'A table starts with `start` rows. Apply each operation in order: "insert" adds a row, and "delete" removes a row only when at least one row exists. Return the final row count.',
    difficulty: 'Easy',
    functionName: 'applyChanges',
    params: [{ name: 'start', type: 'integer' }, { name: 'operations', type: 'string[]' }],
    returns: { type: 'integer' },
    tags: ['SQL', 'CRUD', 'Rows'],
    examples: [
      { input: 'start = 3, operations = ["delete", "insert", "insert"]', output: '4' },
      { input: 'start = 0, operations = ["delete"]', output: '0' }
    ],
    constraints: ['0 <= start <= 100000', 'operations contains only "insert" and "delete"'],
    hints: ['Walk the operations in order and update a count variable.', 'A delete on an empty table changes nothing.'],
    explanation: 'INSERT adds one row and DELETE removes one matching row. A DELETE whose WHERE matches nothing removes zero rows, which is why the count never drops below zero.',
    starter: 'def applyChanges(start, operations):\n    count = start\n    for operation in operations:\n        if operation == "insert":\n            count += 1\n    return count\n',
    solution: 'def applyChanges(start, operations):\n    count = start\n    for operation in operations:\n        if operation == "insert":\n            count += 1\n        elif operation == "delete" and count > 0:\n            count -= 1\n    return count\n',
    tests: [
      { args: [3, ['delete', 'insert', 'insert']], expected: 4 },
      { args: [0, ['delete']], expected: 0 },
      { args: [2, ['delete', 'delete', 'delete']], expected: 0 },
      { args: [1, ['insert', 'delete', 'delete']], expected: 0, hidden: true }
    ]
  })
];
