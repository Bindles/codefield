import { authoredProblem } from '../building-blocks.js';

// RM1 next-chapter slice graded problems for Debugging Lab (bd-debug).
export const debugRm1Problems = [
  authoredProblem({
    language: 'python',
    id: 'bd-debug-error-name',
    title: 'Name the conversion error',
    statement: 'Return `"ValueError"` when `int(text)` raises `ValueError`, otherwise return `"ok"`. Catch only `ValueError`.',
    difficulty: 'Easy',
    functionName: 'errorName',
    params: [{ name: 'text', type: 'string' }],
    returns: { type: 'string' },
    tags: ['Debugging', 'Errors', 'Exception types'],
    examples: [
      { input: 'text = "42"', output: '"ok"' },
      { input: 'text = "x"', output: '"ValueError"' }
    ],
    constraints: ['0 <= text.length <= 100'],
    hints: ['Put `int(text)` inside a `try` block.', 'Return `type(error).__name__` in the `except ValueError` block.'],
    explanation: '`int(text)` raises `ValueError` when the text is not a valid integer. Catching only `ValueError` keeps other bugs visible.',
    starter: 'def errorName(text):\n    return "ok"\n',
    solution: 'def errorName(text):\n    try:\n        int(text)\n        return "ok"\n    except ValueError:\n        return "ValueError"\n',
    tests: [
      { args: ['42'], expected: 'ok' },
      { args: ['x'], expected: 'ValueError' },
      { args: [''], expected: 'ValueError', hidden: true },
      { args: ['-3'], expected: 'ok', hidden: true }
    ]
  }),
  authoredProblem({
    language: 'python',
    id: 'bd-debug-call-path',
    title: 'Extract frame names in call order',
    statement: 'Each line is a traceback frame such as `File "app.py", line 5, in main`. Return the function names in the same order. Skip lines that contain no ` in ` marker.',
    difficulty: 'Easy',
    functionName: 'frameNames',
    params: [{ name: 'lines', type: 'string[]' }],
    returns: { type: 'string[]' },
    tags: ['Debugging', 'Traceback', 'Strings'],
    examples: [
      { input: 'lines = [\'File "app.py", line 5, in main\', \'File "app.py", line 2, in parse\']', output: '["main", "parse"]' },
      { input: 'lines = []', output: '[]' }
    ],
    constraints: ['0 <= lines.length <= 1000'],
    hints: ['Find the last ` in ` on each line with `rsplit(" in ", 1)`.', 'Keep lines that contain the marker and append the name after it, trimmed.'],
    explanation: 'Frames appear in call order, so reading the name after ` in ` on each line preserves the call path from caller to callee.',
    starter: 'def frameNames(lines):\n    return []\n',
    solution: 'def frameNames(lines):\n    names = []\n    for line in lines:\n        if " in " not in line:\n            continue\n        names.append(line.rsplit(" in ", 1)[1].strip())\n    return names\n',
    tests: [
      { args: [['File "app.py", line 5, in main', 'File "app.py", line 2, in parse']], expected: ['main', 'parse'] },
      { args: [['File "app.py", line 7, in <module>']], expected: ['<module>'] },
      { args: [[]], expected: [], hidden: true },
      { args: [['File "a.py", line 1, in run', 'File "a.py", line 9, in helper']], expected: ['run', 'helper'], hidden: true }
    ]
  }),
  authoredProblem({
    language: 'python',
    id: 'bd-debug-log-level',
    title: 'Keep events at or above a level',
    statement: 'Return the numeric levels that are at least `minimum`, keeping their original order.',
    difficulty: 'Easy',
    functionName: 'keepLevels',
    params: [{ name: 'levels', type: 'integer[]' }, { name: 'minimum', type: 'integer' }],
    returns: { type: 'integer[]' },
    tags: ['Debugging', 'Logging', 'Filter'],
    examples: [
      { input: 'levels = [10, 20, 30, 20], minimum = 20', output: '[20, 30, 20]' },
      { input: 'levels = [10, 30, 20], minimum = 25', output: '[30]' }
    ],
    constraints: ['0 <= levels.length <= 100000'],
    hints: ['Walk the levels in order and check `level >= minimum`.', 'Append every level that passes the check to a new list.'],
    explanation: 'A minimum log level keeps events at or above the threshold. Keeping the input order makes the filtered stream match the event order.',
    starter: 'def keepLevels(levels, minimum):\n    return []\n',
    solution: 'def keepLevels(levels, minimum):\n    return [level for level in levels if level >= minimum]\n',
    tests: [
      { args: [[10, 20, 30, 20], 20], expected: [20, 30, 20] },
      { args: [[10, 30, 20], 25], expected: [30] },
      { args: [[], 10], expected: [], hidden: true },
      { args: [[5, 4], 4], expected: [5, 4], hidden: true }
    ]
  }),
  authoredProblem({
    language: 'python',
    id: 'bd-debug-log-field',
    title: 'Read one field from a log line',
    statement: 'A structured log line has space-separated tokens such as `ms=12` and `user=7`. Return the value of the token that starts with `key + "="`, or an empty string when the key is missing.',
    difficulty: 'Easy',
    functionName: 'logField',
    params: [{ name: 'line', type: 'string' }, { name: 'key', type: 'string' }],
    returns: { type: 'string' },
    tags: ['Debugging', 'Logging', 'Parsing'],
    examples: [
      { input: 'line = "INFO request ms=12 user=7", key = "user"', output: '"7"' },
      { input: 'line = "INFO request ms=12", key = "path"', output: '""' }
    ],
    constraints: ['0 <= line.length <= 10000', 'key contains no spaces or equals sign'],
    hints: ['Build the prefix `key + "="` and check each token with `startswith`.', 'Cut off the prefix length to get the value.'],
    explanation: 'Each field has a stable name, so searching for the `key=` prefix finds the value without depending on the word position in the line.',
    starter: 'def logField(line, key):\n    return ""\n',
    solution: 'def logField(line, key):\n    prefix = key + "="\n    for token in line.split():\n        if token.startswith(prefix):\n            return token[len(prefix):]\n    return ""\n',
    tests: [
      { args: ['INFO request ms=12 user=7', 'user'], expected: '7' },
      { args: ['INFO request ms=12', 'path'], expected: '' },
      { args: ['ERROR request ms=40 user=7', 'ms'], expected: '40', hidden: true },
      { args: ['WARNING retry=1', 'retry'], expected: '1', hidden: true }
    ]
  }),
  authoredProblem({
    language: 'python',
    id: 'bd-debug-assert-check',
    title: 'Check that every value is positive',
    statement: 'Return `True` when every number in `values` is greater than zero, otherwise return `False`. An empty list returns `True`.',
    difficulty: 'Easy',
    functionName: 'allPositive',
    params: [{ name: 'values', type: 'integer[]' }],
    returns: { type: 'boolean' },
    tags: ['Debugging', 'Assertions', 'Guards'],
    examples: [
      { input: 'values = [1, 2, 3]', output: 'true' },
      { input: 'values = [1, 0, 3]', output: 'false' }
    ],
    constraints: ['0 <= values.length <= 100000'],
    hints: ['Return `False` as soon as you see a value `<= 0`.', 'If the loop finishes with no bad value, return `True`.'],
    explanation: 'An assertion-style invariant says every item must be positive. Checking each value and returning early stops as soon as the invariant breaks.',
    starter: 'def allPositive(values):\n    return True\n',
    solution: 'def allPositive(values):\n    for value in values:\n        if value <= 0:\n            return False\n    return True\n',
    tests: [
      { args: [[1, 2, 3]], expected: true },
      { args: [[1, 0, 3]], expected: false },
      { args: [[]], expected: true, hidden: true },
      { args: [[-1, 2]], expected: false, hidden: true }
    ]
  })
];
