import { authoredProblem } from '../building-blocks.js';

// Graded problems for the RM1 next-chapter Python lessons.
export const pythonRm1Problems = [
  authoredProblem({
    language: 'python',
    id: 'bd-py-scope-local',
    title: 'Return the bumped value and the caller value',
    statement: 'Simulate a helper that adds 1 to a local copy of start and returns it. Return [bumped, start], where the second item proves the caller value did not change.',
    difficulty: 'Easy',
    functionName: 'bumpPair',
    params: [{ name: 'start', type: 'integer' }],
    returns: { type: 'integer[]' },
    tags: ['Python', 'Functions', 'Scope'],
    examples: [
      { input: 'start = 2', output: '[3, 2]' },
      { input: 'start = 0', output: '[1, 0]' }
    ],
    constraints: ['-1000000 <= start <= 1000000'],
    hints: ['Make a new value for the bumped result instead of overwriting start.', 'Return a two-item list with the bumped value first and the original start second.'],
    explanation: 'The helper local name moves to start + 1, while the caller parameter start still holds the original value. Returning [bumped, start] keeps both facts visible.',
    starter: 'def bumpPair(start):\n    start = start + 1\n    return [start, start]\n',
    solution: 'def bumpPair(start):\n    bumped = start + 1\n    return [bumped, start]\n',
    tests: [
      { args: [2], expected: [3, 2] },
      { args: [0], expected: [1, 0] },
      { args: [-1], expected: [0, -1], hidden: true },
      { args: [100], expected: [101, 100], hidden: true }
    ]
  }),
  authoredProblem({
    language: 'python',
    id: 'bd-py-guard-clauses',
    title: 'Guard clauses for access',
    statement: 'Return "banned" when banned is true, "minor" when age is less than 18, and "adult" otherwise. Handle the banned case first with an early return.',
    difficulty: 'Easy',
    functionName: 'accessLevel',
    params: [{ name: 'age', type: 'integer' }, { name: 'banned', type: 'boolean' }],
    returns: { type: 'string' },
    tags: ['Python', 'Control Flow', 'Guard'],
    examples: [
      { input: 'age = 20, banned = true', output: '"banned"' },
      { input: 'age = 16, banned = false', output: '"minor"' }
    ],
    constraints: ['0 <= age <= 150'],
    hints: ['Check banned before age so a banned minor and a banned adult both return "banned".', 'Return at each guard; the final line is the adult case.'],
    explanation: 'The banned guard runs first and returns at once. Only inputs that pass it reach the age guard, so the final return handles every adult who is not banned.',
    starter: 'def accessLevel(age, banned):\n    if age < 18:\n        return "minor"\n    return "adult"\n',
    solution: 'def accessLevel(age, banned):\n    if banned:\n        return "banned"\n    if age < 18:\n        return "minor"\n    return "adult"\n',
    tests: [
      { args: [20, true], expected: 'banned' },
      { args: [15, false], expected: 'minor' },
      { args: [18, false], expected: 'adult' },
      { args: [16, true], expected: 'banned', hidden: true }
    ]
  })
];
