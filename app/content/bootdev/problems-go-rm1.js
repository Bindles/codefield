import { authoredProblem } from '../building-blocks.js';

// Graded problems for the next chapter of Go: Build It Properly (bd-go).
export const goRm1Problems = [
  authoredProblem({
    language: 'python',
    id: 'bd-go-declare-sum',
    title: 'Declare and add two values',
    statement: 'Return the sum of `a` and `b`, as if you declared `total := a + b` and returned it.',
    difficulty: 'Easy',
    functionName: 'declareSum',
    params: [{ name: 'a', type: 'integer' }, { name: 'b', type: 'integer' }],
    returns: { type: 'integer' },
    tags: ['Go', 'Variables', 'Types'],
    examples: [
      { input: 'a = 2, b = 3', output: '5' },
      { input: 'a = -4, b = 4', output: '0' }
    ],
    constraints: ['-1000000 <= a, b <= 1000000'],
    hints: ['Declare a total from the two inputs.', 'Return `a + b`.'],
    explanation: 'A Go short declaration `total := a + b` infers the int type from the values on the right and stores the sum. Returning that name gives the caller the value.',
    starter: 'def declareSum(a, b):\n    pass\n',
    solution: 'def declareSum(a, b):\n    total = a + b\n    return total\n',
    tests: [
      { args: [2, 3], expected: 5 },
      { args: [-4, 4], expected: 0 },
      { args: [0, 0], expected: 0, hidden: true },
      { args: [100, 200], expected: 300, hidden: true }
    ]
  }),
  authoredProblem({
    language: 'python',
    id: 'bd-go-return-value',
    title: 'Return a doubled value',
    statement: 'Write a function that returns twice the input `n`, as a Go function `double(n int) int` would.',
    difficulty: 'Easy',
    functionName: 'doubleValue',
    params: [{ name: 'n', type: 'integer' }],
    returns: { type: 'integer' },
    tags: ['Go', 'Functions', 'Return'],
    examples: [
      { input: 'n = 4', output: '8' },
      { input: 'n = 0', output: '0' }
    ],
    constraints: ['-1000000 <= n <= 1000000'],
    hints: ['Multiply `n` by 2.', 'Return the result instead of printing it.'],
    explanation: 'The function computes `n * 2` and returns it. The caller receives the returned value as the value of the call expression.',
    starter: 'def doubleValue(n):\n    pass\n',
    solution: 'def doubleValue(n):\n    return n * 2\n',
    tests: [
      { args: [4], expected: 8 },
      { args: [0], expected: 0 },
      { args: [-3], expected: -6, hidden: true },
      { args: [25], expected: 50, hidden: true }
    ]
  }),
  authoredProblem({
    language: 'python',
    id: 'bd-go-grade-branch',
    title: 'Pass or retry at the boundary',
    statement: 'Return "pass" when `score` is 60 or more, otherwise "retry". The value 60 belongs to pass.',
    difficulty: 'Easy',
    functionName: 'gradeBranch',
    params: [{ name: 'score', type: 'integer' }],
    returns: { type: 'string' },
    tags: ['Go', 'Control flow', 'Boundary'],
    examples: [
      { input: 'score = 60', output: '"pass"' },
      { input: 'score = 59', output: '"retry"' }
    ],
    constraints: ['0 <= score <= 100'],
    hints: ['Use `if score >= 60:`.', 'Return pass in the true branch and retry otherwise.'],
    explanation: 'The condition `score >= 60` includes the boundary 60 in the pass branch. A strict `>` would send 60 to retry, which breaks the rule.',
    starter: 'def gradeBranch(score):\n    pass\n',
    solution: 'def gradeBranch(score):\n    if score >= 60:\n        return "pass"\n    return "retry"\n',
    tests: [
      { args: [60], expected: 'pass' },
      { args: [59], expected: 'retry' },
      { args: [100], expected: 'pass', hidden: true },
      { args: [0], expected: 'retry', hidden: true }
    ]
  }),
  authoredProblem({
    language: 'python',
    id: 'bd-go-sum-range',
    title: 'Sum 1 through n with a loop',
    statement: 'Return the sum of the whole numbers from 1 through `n`. Return 0 when `n` is 0 or less.',
    difficulty: 'Easy',
    functionName: 'sumRange',
    params: [{ name: 'n', type: 'integer' }],
    returns: { type: 'integer' },
    tags: ['Go', 'Loops', 'Accumulator'],
    examples: [
      { input: 'n = 3', output: '6' },
      { input: 'n = 0', output: '0' }
    ],
    constraints: ['-1000 <= n <= 100000'],
    hints: ['Start a total at 0.', 'Loop with `range(1, n + 1)` and add each value.'],
    explanation: 'The loop visits 1 through n and adds each value to the accumulator. For n = 3 the total goes 0, 1, 3, 6 and the next condition stops the loop.',
    starter: 'def sumRange(n):\n    pass\n',
    solution: 'def sumRange(n):\n    total = 0\n    for value in range(1, n + 1):\n        total += value\n    return total\n',
    tests: [
      { args: [3], expected: 6 },
      { args: [0], expected: 0 },
      { args: [-2], expected: 0, hidden: true },
      { args: [5], expected: 15, hidden: true }
    ]
  }),
  authoredProblem({
    language: 'python',
    id: 'bd-go-day-kind',
    title: 'Classify a day with cases',
    statement: 'Return "weekend" for days 6 and 7, "weekday" for days 1 through 5, and "unknown" for any other integer.',
    difficulty: 'Easy',
    functionName: 'dayKind',
    params: [{ name: 'day', type: 'integer' }],
    returns: { type: 'string' },
    tags: ['Go', 'Switch', 'Branches'],
    examples: [
      { input: 'day = 3', output: '"weekday"' },
      { input: 'day = 6', output: '"weekend"' }
    ],
    constraints: ['-1000 <= day <= 1000'],
    hints: ['Test weekend values first with `day in (6, 7)`.', 'Use `day in range(1, 6)` for weekdays and return unknown at the end.'],
    explanation: 'A switch checks its matching cases and runs only the first match. Grouping 6 and 7 in one case handles both weekend days, and default covers every other value.',
    starter: 'def dayKind(day):\n    pass\n',
    solution: 'def dayKind(day):\n    if day in (6, 7):\n        return "weekend"\n    if day in range(1, 6):\n        return "weekday"\n    return "unknown"\n',
    tests: [
      { args: [3], expected: 'weekday' },
      { args: [6], expected: 'weekend' },
      { args: [7], expected: 'weekend', hidden: true },
      { args: [8], expected: 'unknown', hidden: true }
    ]
  })
];
