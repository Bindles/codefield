import { authoredProblem } from '../building-blocks.js';

// More graded problems for the new Boot.dev Path tracks.
export const bootdevProblems2 = [
  authoredProblem({
    language: 'python',
    id: 'bd-py-halving-steps',
    title: 'Halve until one',
    statement: 'Repeatedly divide the whole number n by 2 (floor) until it reaches 1 or less. Return how many steps that took. n = 10 needs 3 steps: 10 -> 5 -> 2 -> 1.',
    difficulty: 'Easy',
    functionName: 'halvingSteps',
    params: [{ name: 'n', type: 'integer' }],
    returns: { type: 'integer' },
    tags: ['Python', 'While', 'Loop'],
    examples: [
      { input: 'n = 10', output: '3' },
      { input: 'n = 1', output: '0' }
    ],
    constraints: ['1 <= n <= 1000000000'],
    hints: ['Use a `while n > 1:` loop.', 'Inside the loop: `n //= 2` and add 1 to the step count.'],
    explanation: 'Each pass moves n one step closer to 1, so the loop ends: the condition reads n and the body changes n.',
    starter: 'def halvingSteps(n):\n    pass\n',
    solution: 'def halvingSteps(n):\n    steps = 0\n    while n > 1:\n        n //= 2\n        steps += 1\n    return steps\n',
    tests: [
      { args: [10], expected: 3 },
      { args: [1], expected: 0 },
      { args: [16], expected: 4, hidden: true },
      { args: [5], expected: 2, hidden: true }
    ]
  }),
  authoredProblem({
    language: 'python',
    id: 'bd-py-first-last',
    title: 'First and last characters',
    statement: 'Return the first and last character of the text joined with a dash. For text shorter than 2 characters return the text as it is.',
    difficulty: 'Easy',
    functionName: 'ends',
    params: [{ name: 'text', type: 'string' }],
    returns: { type: 'string' },
    tags: ['Python', 'Strings', 'Slice'],
    examples: [
      { input: 'text = "book"', output: '"b-k"' },
      { input: 'text = "a"', output: '"a"' }
    ],
    constraints: ['0 <= text.length <= 100000'],
    hints: ['Check `len(text) < 2` first.', 'Otherwise return `text[0] + "-" + text[-1]`.'],
    explanation: 'Index 0 is the first character and -1 is the last. The short-text guard keeps the result the same as the input.',
    starter: 'def ends(text):\n    pass\n',
    solution: 'def ends(text):\n    if len(text) < 2:\n        return text\n    return text[0] + "-" + text[-1]\n',
    tests: [
      { args: ['book'], expected: 'b-k' },
      { args: ['a'], expected: 'a' },
      { args: [''], expected: '', hidden: true },
      { args: ['ab'], expected: 'a-b', hidden: true }
    ]
  }),
  authoredProblem({
    language: 'python',
    id: 'bd-py-count-lines-or-zero',
    title: 'Lines, or zero for an empty text',
    statement: 'Return the number of non-empty lines, or 0 when the text is empty or only spaces.',
    difficulty: 'Easy',
    functionName: 'nonEmptyLines',
    params: [{ name: 'text', type: 'string' }],
    returns: { type: 'integer' },
    tags: ['Python', 'Files', 'Strings'],
    examples: [
      { input: 'text = "a\\n\\nb\\n"', output: '2' },
      { input: 'text = "   "', output: '0' }
    ],
    constraints: ['0 <= text.length <= 100000'],
    hints: ['`text.strip()` is empty when there is no content.', 'Count lines with `line.strip()` that are not empty.'],
    explanation: 'The missing-file case returns an empty string; this function turns that empty text into 0 without a special case.',
    starter: 'def nonEmptyLines(text):\n    pass\n',
    solution: 'def nonEmptyLines(text):\n    total = 0\n    for line in text.split("\\n"):\n        if line.strip():\n            total += 1\n    return total\n',
    tests: [
      { args: ['a\n\nb\n'], expected: 2 },
      { args: ['   '], expected: 0 },
      { args: [''], expected: 0, hidden: true },
      { args: ['one two'], expected: 1, hidden: true }
    ]
  }),
  authoredProblem({
    language: 'python',
    id: 'bd-py-bookbot-class',
    title: 'BookBot top words',
    statement: 'Return the `limit` most common words in the text, each as "count word", ordered by count high to low then word A to Z.',
    difficulty: 'Medium',
    functionName: 'topWords',
    params: [{ name: 'text', type: 'string' }, { name: 'limit', type: 'integer' }],
    returns: { type: 'string[]' },
    tags: ['Python', 'BookBot', 'Dictionaries'],
    examples: [
      { input: 'text = "the whale and the the sea", limit = 2', output: '["3 the", "1 and"]' },
      { input: 'text = "", limit = 3', output: '[]' }
    ],
    constraints: ['0 <= text.length <= 100000', '0 <= limit <= 1000'],
    hints: ['Count words in a dictionary first.', 'Sort items by `(-count, word)` and format the first `limit`.'],
    explanation: 'The dictionary makes counting one pass; the sort key makes ties stable (A to Z); slicing keeps exactly `limit` items. This is the BookBot report in one function.',
    starter: 'def topWords(text, limit):\n    pass\n',
    solution: 'def topWords(text, limit):\n    counts = {}\n    for word in text.split():\n        counts[word] = counts.get(word, 0) + 1\n    ordered = sorted(counts.items(), key=lambda item: (-item[1], item[0]))\n    return [f"{count} {word}" for word, count in ordered[:limit]]\n',
    tests: [
      { args: ['the whale and the the sea', 2], expected: ['3 the', '1 and'] },
      { args: ['', 3], expected: [] },
      { args: ['b a', 2], expected: ['1 a', '1 b'], hidden: true },
      { args: ['the the the', 5], expected: ['3 the'], hidden: true }
    ]
  }),
  authoredProblem({
    language: 'python',
    id: 'bd-linux-txt-files',
    title: 'Paths that end with .txt',
    statement: 'Return only the paths that end with ".txt", in their original order.',
    difficulty: 'Easy',
    functionName: 'txtFiles',
    params: [{ name: 'paths', type: 'string[]' }],
    returns: { type: 'string[]' },
    tags: ['Linux', 'Files', 'Filter'],
    examples: [
      { input: 'paths = ["a.txt", "b.py", "c.txt"]', output: '["a.txt", "c.txt"]' },
      { input: 'paths = ["a.txt.bak"]', output: '[]' }
    ],
    constraints: ['0 <= paths.length <= 100000'],
    hints: ['Check `path.endswith(".txt")`.', 'Keep matching paths in a new list.'],
    explanation: '`endswith` checks the last four characters, the same test `find -name "*.txt"` applies to each path. The order of the input is kept.',
    starter: 'def txtFiles(paths):\n    pass\n',
    solution: 'def txtFiles(paths):\n    return [path for path in paths if path.endswith(".txt")]\n',
    tests: [
      { args: [['a.txt', 'b.py', 'c.txt']], expected: ['a.txt', 'c.txt'] },
      { args: [['a.txt.bak']], expected: [] },
      { args: [[]], expected: [], hidden: true },
      { args: [['.txt']], expected: ['.txt'], hidden: true }
    ]
  }),
  authoredProblem({
    language: 'python',
    id: 'bd-linux-first-on-path',
    title: 'First match on the PATH',
    statement: 'Return the directory where a command named `name` is found, searching PATH left to right. Each directory `dir` holds the command when `dir + "/" + name` is in `files`. Return "not found" when no directory holds it.',
    difficulty: 'Medium',
    functionName: 'which',
    params: [{ name: 'path', type: 'string[]' }, { name: 'files', type: 'string[]' }, { name: 'name', type: 'string' }],
    returns: { type: 'string' },
    tags: ['Linux', 'PATH', 'Search'],
    examples: [
      { input: 'path = ["/usr/local/bin", "/usr/bin"], files = ["/usr/bin/git"], name = "git"', output: '"/usr/bin"' },
      { input: 'path = ["/usr/local/bin", "/usr/bin"], files = [], name = "git"', output: '"not found"' }
    ],
    constraints: ['0 <= path.length <= 1000'],
    hints: ['Make a set of `files` so a lookup is O(1).', 'Walk `path` in order and return the first directory whose file exists.'],
    explanation: 'The shell searches PATH from left to right and runs the first match. A set makes each directory check one step, so the whole search is one pass over PATH.',
    starter: 'def which(path, files, name):\n    pass\n',
    solution: 'def which(path, files, name):\n    known = set(files)\n    for directory in path:\n        if directory + "/" + name in known:\n            return directory\n    return "not found"\n',
    tests: [
      { args: [['/usr/local/bin', '/usr/bin'], ['/usr/bin/git'], 'git'], expected: '/usr/bin' },
      { args: [['/usr/local/bin', '/usr/bin'], [], 'git'], expected: 'not found' },
      { args: [['/a', '/b'], ['/a/git', '/b/git'], 'git'], expected: '/a', hidden: true },
      { args: [['/a'], ['/a/ls'], 'git'], expected: 'not found', hidden: true }
    ]
  }),
  authoredProblem({
    language: 'python',
    id: 'bd-git-touches',
    title: 'Which files did a commit touch?',
    statement: 'A commit changed these paths. Return the paths that are new or changed, without duplicates, in order of first appearance.',
    difficulty: 'Easy',
    functionName: 'touched',
    params: [{ name: 'paths', type: 'string[]' }],
    returns: { type: 'string[]' },
    tags: ['Git', 'Lists', 'Set'],
    examples: [
      { input: 'paths = ["a.py", "b.py", "a.py"]', output: '["a.py", "b.py"]' },
      { input: 'paths = []', output: '[]' }
    ],
    constraints: ['0 <= paths.length <= 100000'],
    hints: ['Keep a set of names you have seen.', 'Append each new path to the result.'],
    explanation: 'A commit is one snapshot: each file appears once in it. A set removes repeats while the result list keeps the first-seen order.',
    starter: 'def touched(paths):\n    pass\n',
    solution: 'def touched(paths):\n    seen = set()\n    result = []\n    for path in paths:\n        if path not in seen:\n            seen.add(path)\n            result.append(path)\n    return result\n',
    tests: [
      { args: [['a.py', 'b.py', 'a.py']], expected: ['a.py', 'b.py'] },
      { args: [[]], expected: [] },
      { args: [['x', 'x', 'x']], expected: ['x'], hidden: true },
      { args: [['b', 'a', 'b']], expected: ['b', 'a'], hidden: true }
    ]
  }),
  authoredProblem({
    language: 'python',
    id: 'bd-go-parallel-squares',
    title: 'Squares of 0 to n - 1',
    statement: 'Return a list that holds the square of every whole number from 0 up to n - 1, in order. This is the result the workers fill in.',
    difficulty: 'Easy',
    functionName: 'squares',
    params: [{ name: 'n', type: 'integer' }],
    returns: { type: 'integer[]' },
    tags: ['Go', 'Concurrency', 'Lists'],
    examples: [
      { input: 'n = 3', output: '[0, 1, 4]' },
      { input: 'n = 0', output: '[]' }
    ],
    constraints: ['0 <= n <= 100000'],
    hints: ['Build the result list with `i * i` for each i.', '`range(n)` gives 0 to n - 1.'],
    explanation: 'Each worker writes a different index, so no lock is needed. The result has one slot per worker, in the input order.',
    starter: 'def squares(n):\n    pass\n',
    solution: 'def squares(n):\n    return [i * i for i in range(n)]\n',
    tests: [
      { args: [3], expected: [0, 1, 4] },
      { args: [0], expected: [] },
      { args: [1], expected: [0], hidden: true },
      { args: [4], expected: [0, 1, 4, 9], hidden: true }
    ]
  }),
  authoredProblem({
    language: 'python',
    id: 'bd-sql-filter-then-sort',
    title: 'Filter, then sort',
    statement: 'Rows have a name and a count. Return the names of rows whose count is at least `minCount`, ordered by count high to low then name A to Z.',
    difficulty: 'Easy',
    functionName: 'reportNames',
    params: [{ name: 'rows', type: 'string[][]' }, { name: 'minCount', type: 'integer' }],
    returns: { type: 'string[]' },
    tags: ['SQL', 'ORDER BY', 'Filter'],
    examples: [
      { input: 'rows = [["a", "3"], ["b", "1"], ["c", "3"]], minCount = 2', output: '["a", "c"]' },
      { input: 'rows = [["b", "1"]], minCount = 5', output: '[]' }
    ],
    constraints: ['Each row is [name, count] where count is digits.'],
    hints: ['Turn the count text into an integer first.', 'Filter by `count >= minCount`, sort, then keep the names.'],
    explanation: 'WHERE runs before ORDER BY: filter the matching rows first, then sort the matches by count high to low and name. The name column comes from a later SELECT.',
    starter: 'def reportNames(rows, minCount):\n    pass\n',
    solution: 'def reportNames(rows, minCount):\n    kept = [(name, int(count)) for name, count in rows if int(count) >= minCount]\n    kept.sort(key=lambda row: (-row[1], row[0]))\n    return [name for name, _ in kept]\n',
    tests: [
      { args: [[['a', '3'], ['b', '1'], ['c', '3']], 2], expected: ['a', 'c'] },
      { args: [[['b', '1']], 5], expected: [] },
      { args: [[['z', '5'], ['a', '5']], 5], expected: ['a', 'z'], hidden: true },
      { args: [[], 1], expected: [], hidden: true }
    ]
  })
];
