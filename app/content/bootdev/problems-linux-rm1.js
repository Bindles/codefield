import { authoredProblem } from '../building-blocks.js';

// RM1 graded problems for "Linux 1: The Shell" (bd-linux).
export const linuxRm1Problems = [
  authoredProblem({
    language: 'python',
    id: 'bd-linux-list-names',
    title: 'List directory names from long output',
    statement: 'Each line is one entry from `ls -l`. Return the names (the last word on the line) of the entries that are directories, which start with `d`, in the order they appear.',
    difficulty: 'Easy',
    functionName: 'longListingNames',
    params: [{ name: 'lines', type: 'string[]' }],
    returns: { type: 'string[]' },
    tags: ['Linux', 'ls', 'Strings'],
    examples: [
      { input: 'lines = ["drwxr-xr-x 2 learner staff 4096 Dec 19 10:00 books", "-rw-r--r-- 1 learner staff 20 Dec 19 10:00 guide.txt"]', output: '["books"]' },
      { input: 'lines = []', output: '[]' }
    ],
    constraints: ['0 <= lines.length <= 1000', 'Each line has at least one whitespace-separated word'],
    hints: ['A directory line starts with `d`.', 'Split the line on whitespace and keep the last word.'],
    explanation: '`ls -l` marks a directory with `d` at the start of the line. The name is always the final column, so `line.split()[-1]` returns it.',
    starter: 'def longListingNames(lines):\n    pass\n',
    solution: 'def longListingNames(lines):\n    names = []\n    for line in lines:\n        parts = line.split()\n        if parts and parts[0].startswith("d"):\n            names.append(parts[-1])\n    return names\n',
    tests: [
      { args: [['drwxr-xr-x 2 learner staff 4096 Dec 19 10:00 books', '-rw-r--r-- 1 learner staff 20 Dec 19 10:00 guide.txt', 'drwxr-xr-x 2 learner staff 4096 Dec 19 10:00 notes']], expected: ['books', 'notes'] },
      { args: [[]], expected: [] },
      { args: [['-rw-r--r-- 1 learner staff 84 Dec 19 10:00 run.sh']], expected: [], hidden: true },
      { args: [['drwxr-xr-x 2 learner staff 4096 Dec 19 10:00 logs', 'drwxr-xr-x 2 learner staff 4096 Dec 19 10:00 deep']], expected: ['logs', 'deep'], hidden: true }
    ]
  }),
  authoredProblem({
    language: 'python',
    id: 'bd-linux-quoted-args',
    title: 'Split a quoted command line',
    statement: 'Split a simple command line into arguments the way a shell does. Spaces separate arguments unless they are inside single or double quotes. Remove the quote characters and keep the spaces inside quoted arguments. Inputs have matched quotes and no escape sequences.',
    difficulty: 'Easy',
    functionName: 'splitArgs',
    params: [{ name: 'line', type: 'string' }],
    returns: { type: 'string[]' },
    tags: ['Linux', 'Shell', 'Quoting'],
    examples: [
      { input: 'line = "echo hello world"', output: '["echo", "hello", "world"]' },
      { input: 'line = "echo \'hello   world\'"', output: '["echo", "hello   world"]' }
    ],
    constraints: ['0 <= line.length <= 10000', 'Single and double quotes are matched'],
    hints: ['Track whether you are inside a quote while walking the characters.', 'Only split on whitespace when no quote is open.'],
    explanation: 'The shell builds each argument character by character. Unquoted whitespace ends the current argument; a quote starts a run where spaces stay inside the argument, and the quote marks themselves are removed before the command runs.',
    starter: 'def splitArgs(line):\n    return line.split()\n',
    solution: 'def splitArgs(line):\n    args = []\n    current = ""\n    quote = ""\n    started = False\n    for ch in line:\n        if quote:\n            if ch == quote:\n                quote = ""\n            else:\n                current += ch\n            started = True\n        elif ch in ("\\"", "\'"):\n            quote = ch\n            started = True\n        elif ch.isspace():\n            if started:\n                args.append(current)\n                current = ""\n                started = False\n        else:\n            current += ch\n            started = True\n    if started:\n        args.append(current)\n    return args\n',
    tests: [
      { args: ['echo hello world'], expected: ['echo', 'hello', 'world'] },
      { args: ['echo "hello   world"'], expected: ['echo', 'hello   world'] },
      { args: ["cd 'my notes'"], expected: ['cd', 'my notes'], hidden: true },
      { args: ['echo one "two three" four'], expected: ['echo', 'one', 'two three', 'four'], hidden: true }
    ]
  })
];
