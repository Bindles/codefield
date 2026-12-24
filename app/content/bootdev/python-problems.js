import { authoredProblem } from '../building-blocks.js';

// Graded problems for "Python: Build It Twice" (bd-python).
export const pythonProblems = [
  authoredProblem({
    language: 'python',
    id: 'bd-py-values',
    title: 'Swap two values',
    statement: 'Return the pair [b, a]. Do not print; use the return value.',
    difficulty: 'Easy',
    functionName: 'swap',
    params: [{ name: 'a', type: 'integer' }, { name: 'b', type: 'integer' }],
    returns: { type: 'integer[]' },
    tags: ['Python', 'Variables', 'Return'],
    examples: [
      { input: 'a = 1, b = 2', output: '[2, 1]' },
      { input: 'a = 5, b = 5', output: '[5, 5]' }
    ],
    constraints: ['-1000000 <= a, b <= 1000000'],
    hints: ['Build a list that holds b first, then a.', 'Return [b, a].'],
    explanation: 'The names hold values. A new list [b, a] reads the two values in the other order; the originals do not change.',
    starter: 'def swap(a, b):\n    pass\n',
    solution: 'def swap(a, b):\n    return [b, a]\n',
    tests: [
      { args: [1, 2], expected: [2, 1] },
      { args: [5, 5], expected: [5, 5] },
      { args: [-3, 7], expected: [7, -3], hidden: true },
      { args: [0, 0], expected: [0, 0], hidden: true }
    ]
  }),
  authoredProblem({
    language: 'python',
    id: 'bd-py-arithmetic',
    title: 'Average of two whole numbers',
    statement: 'Return the arithmetic mean of a and b as a float.',
    difficulty: 'Easy',
    functionName: 'average',
    params: [{ name: 'a', type: 'number' }, { name: 'b', type: 'number' }],
    returns: { type: 'number' },
    tags: ['Python', 'Numbers', 'Division'],
    examples: [
      { input: 'a = 2, b = 4', output: '3.0' },
      { input: 'a = 1, b = 2', output: '1.5' }
    ],
    constraints: ['-1000000 <= a, b <= 1000000'],
    hints: ['Add the two numbers first.', 'Divide the sum by 2 using `/` so the result is a float.'],
    explanation: '`(a + b) / 2` uses true division, so the result is the exact mean as a float, not a floored whole number.',
    starter: 'def average(a, b):\n    pass\n',
    solution: 'def average(a, b):\n    return (a + b) / 2\n',
    tests: [
      { args: [2, 4], expected: 3.0 },
      { args: [1, 2], expected: 1.5 },
      { args: [-2, 2], expected: 0.0, hidden: true },
      { args: [10, 10], expected: 10.0, hidden: true }
    ]
  }),
  authoredProblem({
    language: 'python',
    id: 'bd-py-branch',
    title: 'Pass or fail',
    statement: 'Return "pass" when score is 50 or more, otherwise "fail".',
    difficulty: 'Easy',
    functionName: 'passOrFail',
    params: [{ name: 'score', type: 'integer' }],
    returns: { type: 'string' },
    tags: ['Python', 'Conditionals', 'Boundary'],
    examples: [
      { input: 'score = 50', output: '"pass"' },
      { input: 'score = 49', output: '"fail"' }
    ],
    constraints: ['0 <= score <= 100'],
    hints: ['The boundary 50 belongs to pass.', 'Use `>= 50`.'],
    explanation: 'The rule says 50 or more passes, so the condition is `score >= 50`. The value on the line takes the pass branch.',
    starter: 'def passOrFail(score):\n    pass\n',
    solution: 'def passOrFail(score):\n    if score >= 50:\n        return "pass"\n    return "fail"\n',
    tests: [
      { args: [50], expected: 'pass' },
      { args: [49], expected: 'fail' },
      { args: [100], expected: 'pass', hidden: true },
      { args: [0], expected: 'fail', hidden: true }
    ]
  }),
  authoredProblem({
    language: 'python',
    id: 'bd-py-boundary',
    title: 'Free shipping',
    statement: 'Return the shipping cost: 0 when total is 50 or more, otherwise 5.',
    difficulty: 'Easy',
    functionName: 'shipping',
    params: [{ name: 'total', type: 'integer' }],
    returns: { type: 'integer' },
    tags: ['Python', 'Conditionals', 'Boundary'],
    examples: [
      { input: 'total = 50', output: '0' },
      { input: 'total = 49', output: '5' }
    ],
    constraints: ['0 <= total <= 1000000'],
    hints: ['Test 50, the value on the line.', 'Use `>= 50`.'],
    explanation: 'Free shipping applies at 50 or more. `total >= 50` puts the boundary value in the free branch.',
    starter: 'def shipping(total):\n    pass\n',
    solution: 'def shipping(total):\n    if total >= 50:\n        return 0\n    return 5\n',
    tests: [
      { args: [50], expected: 0 },
      { args: [49], expected: 5 },
      { args: [51], expected: 0, hidden: true },
      { args: [0], expected: 5, hidden: true }
    ]
  }),
  authoredProblem({
    language: 'python',
    id: 'bd-py-sum-loop',
    title: 'Sum from 1 to n',
    statement: 'Return the sum of the whole numbers from 1 to n. Return 0 when n is 0 or less.',
    difficulty: 'Easy',
    functionName: 'sumTo',
    params: [{ name: 'n', type: 'integer' }],
    returns: { type: 'integer' },
    tags: ['Python', 'Loops', 'Accumulator'],
    examples: [
      { input: 'n = 5', output: '15' },
      { input: 'n = 0', output: '0' }
    ],
    constraints: ['-1000 <= n <= 100000'],
    hints: ['Start the total at 0.', 'Loop with `range(1, n + 1)` and add each number.'],
    explanation: 'The accumulator starts at 0. After each pass it holds the sum of the numbers seen so far; after the last pass it holds the answer.',
    starter: 'def sumTo(n):\n    pass\n',
    solution: 'def sumTo(n):\n    total = 0\n    for number in range(1, n + 1):\n        total += number\n    return total\n',
    tests: [
      { args: [5], expected: 15 },
      { args: [0], expected: 0 },
      { args: [-4], expected: 0, hidden: true },
      { args: [1], expected: 1, hidden: true }
    ]
  }),
  authoredProblem({
    language: 'python',
    id: 'bd-py-double',
    title: 'Double a number',
    statement: 'Return twice the input. Return the value; do not print it.',
    difficulty: 'Easy',
    functionName: 'double',
    params: [{ name: 'n', type: 'integer' }],
    returns: { type: 'integer' },
    tags: ['Python', 'Functions', 'Return'],
    examples: [
      { input: 'n = 2', output: '4' },
      { input: 'n = -3', output: '-6' }
    ],
    constraints: ['-1000000 <= n <= 1000000'],
    hints: ['Multiply by two.', 'Use `return`, not `print`.'],
    explanation: 'The function returns `n * 2`. A return hands the value to the caller; a print would return None.',
    starter: 'def double(n):\n    pass\n',
    solution: 'def double(n):\n    return n * 2\n',
    tests: [
      { args: [2], expected: 4 },
      { args: [-3], expected: -6 },
      { args: [0], expected: 0, hidden: true },
      { args: [21], expected: 42, hidden: true }
    ]
  }),
  authoredProblem({
    language: 'python',
    id: 'bd-py-mid',
    title: 'Middle item',
    statement: 'Return the middle item of a non-empty list. For an even-length list return the item before the middle.',
    difficulty: 'Easy',
    functionName: 'mid',
    params: [{ name: 'items', type: 'integer[]' }],
    returns: { type: 'integer' },
    tags: ['Python', 'Lists', 'Index'],
    examples: [
      { input: 'items = [1, 2, 3]', output: '2' },
      { input: 'items = [1, 2, 3, 4]', output: '2' }
    ],
    constraints: ['1 <= items.length <= 100000'],
    hints: ['The middle index is `len(items) // 2`.', 'Index the list with that number.'],
    explanation: 'For 3 items `len // 2` is 1 (the middle). For 4 items it is 2, which is one past the lower middle; the task asks for the lower middle, so use `(len(items) - 1) // 2`.',
    starter: 'def mid(items):\n    pass\n',
    solution: 'def mid(items):\n    return items[(len(items) - 1) // 2]\n',
    tests: [
      { args: [[1, 2, 3]], expected: 2 },
      { args: [[1, 2, 3, 4]], expected: 2 },
      { args: [[7]], expected: 7, hidden: true },
      { args: [[5, 6]], expected: 5, hidden: true }
    ]
  }),
  authoredProblem({
    language: 'python',
    id: 'bd-py-add-up',
    title: 'Count values in a list',
    statement: 'Return how many times value appears in items.',
    difficulty: 'Easy',
    functionName: 'countOf',
    params: [{ name: 'items', type: 'integer[]' }, { name: 'value', type: 'integer' }],
    returns: { type: 'integer' },
    tags: ['Python', 'Lists', 'Counting'],
    examples: [
      { input: 'items = [1, 2, 1], value = 1', output: '2' },
      { input: 'items = [4], value = 9', output: '0' }
    ],
    constraints: ['0 <= items.length <= 100000'],
    hints: ['One pass with an accumulator starts at 0.', 'Add 1 each time an item equals value.'],
    explanation: 'The loop visits each item once and adds 1 on a match: one pass, cost O(n).',
    starter: 'def countOf(items, value):\n    pass\n',
    solution: 'def countOf(items, value):\n    total = 0\n    for item in items:\n        if item == value:\n            total += 1\n    return total\n',
    tests: [
      { args: [[1, 2, 1], 1], expected: 2 },
      { args: [[4], 9], expected: 0 },
      { args: [[], 0], expected: 0, hidden: true },
      { args: [[3, 3, 3], 3], expected: 3, hidden: true }
    ]
  }),
  authoredProblem({
    language: 'python',
    id: 'bd-py-count-lines',
    title: 'Count non-empty lines',
    statement: 'Return the number of lines in text that are not empty after removing spaces. Lines end with "\\n".',
    difficulty: 'Easy',
    functionName: 'countLines',
    params: [{ name: 'text', type: 'string' }],
    returns: { type: 'integer' },
    tags: ['Python', 'Strings', 'Lines'],
    examples: [
      { input: 'text = "a\\n\\nb\\n"', output: '2' },
      { input: 'text = ""', output: '0' }
    ],
    constraints: ['0 <= text.length <= 100000'],
    hints: ['`text.split("\\n")` gives one string per line.', 'Skip lines where `line.strip()` is empty.'],
    explanation: '`split` turns text into lines, `strip` removes spaces, and the loop counts only the lines that still have content.',
    starter: 'def countLines(text):\n    pass\n',
    solution: 'def countLines(text):\n    total = 0\n    for line in text.split("\\n"):\n        if line.strip():\n            total += 1\n    return total\n',
    tests: [
      { args: ['a\n\nb\n'], expected: 2 },
      { args: [''], expected: 0 },
      { args: ['   \n  x  '], expected: 1, hidden: true },
      { args: ['one'], expected: 1, hidden: true }
    ]
  }),
  authoredProblem({
    language: 'python',
    id: 'bd-py-oop-counter',
    title: 'Counter object',
    statement: 'Return a small counter for the list start: a dictionary with keys "count" (number of items) and "sum" (their sum).',
    difficulty: 'Medium',
    functionName: 'counter',
    params: [{ name: 'start', type: 'integer[]' }],
    returns: { type: 'object' },
    tags: ['Python', 'Classes', 'State'],
    examples: [
      { input: 'start = [1, 2, 3]', output: '{"count": 3, "sum": 6}' },
      { input: 'start = []', output: '{"count": 0, "sum": 0}' }
    ],
    constraints: ['0 <= start.length <= 100000'],
    hints: ['Build the object first with zeros.', 'One pass: add 1 to count and the item to sum.'],
    explanation: 'The two fields travel together: count and sum are the state of one counter. A class with `__init__` would hold the same state with methods.',
    starter: 'def counter(start):\n    pass\n',
    solution: 'def counter(start):\n    state = {"count": 0, "sum": 0}\n    for item in start:\n        state["count"] += 1\n        state["sum"] += item\n    return state\n',
    tests: [
      { args: [[1, 2, 3]], expected: { count: 3, sum: 6 } },
      { args: [[]], expected: { count: 0, sum: 0 } },
      { args: [[-1, 1]], expected: { count: 2, sum: 0 }, hidden: true },
      { args: [[5]], expected: { count: 1, sum: 5 }, hidden: true }
    ]
  })
];
