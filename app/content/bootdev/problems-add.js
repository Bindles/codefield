import { authoredProblem } from '../building-blocks.js';

// Graded problems for the new Boot.dev Path tracks: Linux, Git, Programming
// Models, Debugging, Go, and SQL. The problem types (functionName, params,
// returns) are the shapes the practice runner can check today; the Go and SQL
// lessons show those languages in text blocks.
export const bootdevProblems = [
  // Linux
  authoredProblem({
    language: 'python',
    id: 'bd-linux-path-parts',
    title: 'Split a path into parts',
    statement: 'Return the parts of an absolute path, without the leading empty part. "/home/learner" gives ["home", "learner"]. "/" gives [].',
    difficulty: 'Easy',
    functionName: 'pathParts',
    params: [{ name: 'path', type: 'string' }],
    returns: { type: 'string[]' },
    tags: ['Linux', 'Paths', 'Strings'],
    examples: [
      { input: 'path = "/home/learner"', output: '["home", "learner"]' },
      { input: 'path = "/"', output: '[]' }
    ],
    constraints: ['path starts with "/"'],
    hints: ['Split the path on "/".', 'Drop the first part, which is empty before the leading slash.'],
    explanation: 'Splitting "/home/learner" on "/" gives ["", "home", "learner"]. The first part is empty because the path starts at the root; the rest are the names walked in order.',
    starter: 'def pathParts(path):\n    pass\n',
    solution: 'def pathParts(path):\n    return [part for part in path.split("/") if part]\n',
    tests: [
      { args: ['/home/learner'], expected: ['home', 'learner'] },
      { args: ['/'], expected: [] },
      { args: ['/etc'], expected: ['etc'], hidden: true },
      { args: ['/a/b/c'], expected: ['a', 'b', 'c'], hidden: true }
    ]
  }),
  authoredProblem({
    language: 'python',
    id: 'bd-linux-count-lines',
    title: 'Count matching lines',
    statement: 'Return how many lines contain the word `term`. A line may use upper or lower case.',
    difficulty: 'Easy',
    functionName: 'countMatching',
    params: [{ name: 'lines', type: 'string[]' }, { name: 'term', type: 'string' }],
    returns: { type: 'integer' },
    tags: ['Linux', 'Pipes', 'Strings'],
    examples: [
      { input: 'lines = ["the whale", "the sea", "a bird"], term = "the"', output: '2' },
      { input: 'lines = ["The whale"], term = "the"', output: '1' }
    ],
    constraints: ['0 <= lines.length <= 100000', 'term is lowercase'],
    hints: ['Convert each line to lowercase before the check.', 'Count lines where `term in line.lower()`.'],
    explanation: 'This is what `grep -i term | wc -l` does: keep matching lines, then count them. Lowercase both sides for a case-insensitive match.',
    starter: 'def countMatching(lines, term):\n    pass\n',
    solution: 'def countMatching(lines, term):\n    total = 0\n    for line in lines:\n        if term.lower() in line.lower():\n            total += 1\n    return total\n',
    tests: [
      { args: [['the whale', 'the sea', 'a bird'], 'the'], expected: 2 },
      { args: [['The whale'], 'the'], expected: 1 },
      { args: [[], 'the'], expected: 0, hidden: true },
      { args: [['a', 'b'], 'the'], expected: 0, hidden: true }
    ]
  }),
  authoredProblem({
    language: 'python',
    id: 'bd-linux-permission-bits',
    title: 'Count allowed actions',
    statement: 'A permission string has three sets of three characters (owner, group, other). Return how many of the nine characters allow the action `r`, `w`, or `x`.',
    difficulty: 'Easy',
    functionName: 'countBits',
    params: [{ name: 'mode', type: 'string' }, { name: 'action', type: 'string' }],
    returns: { type: 'integer' },
    tags: ['Linux', 'Permissions', 'Strings'],
    examples: [
      { input: 'mode = "rwxr-xr--", action = "x"', output: '2' },
      { input: 'mode = "r--r--r--", action = "w"', output: '0' }
    ],
    constraints: ['mode.length === 9'],
    hints: ['`mode.count(action)` counts every set at once.', 'Return that count.'],
    explanation: 'The nine characters are three rows of three bits. `count` tells you how many users (owner, group, other) get the action.',
    starter: 'def countBits(mode, action):\n    pass\n',
    solution: 'def countBits(mode, action):\n    return mode.count(action)\n',
    tests: [
      { args: ['rwxr-xr--', 'x'], expected: 2 },
      { args: ['r--r--r--', 'w'], expected: 0 },
      { args: ['rwxrwxrwx', 'w'], expected: 3, hidden: true },
      { args: ['---------', 'r'], expected: 0, hidden: true }
    ]
  }),
  // Git
  authoredProblem({
    language: 'python',
    id: 'bd-git-short-sha',
    title: 'Shorten a commit id',
    statement: 'A commit id is a string of hex digits. Return its first `length` characters. If length is larger than the id, return the id.',
    difficulty: 'Easy',
    functionName: 'shortSha',
    params: [{ name: 'sha', type: 'string' }, { name: 'length', type: 'integer' }],
    returns: { type: 'string' },
    tags: ['Git', 'Strings', 'Slice'],
    examples: [
      { input: 'sha = "3f2a1c9a", length = 7', output: '"3f2a1c9"' },
      { input: 'sha = "abc", length = 10', output: '"abc"' }
    ],
    constraints: ['0 <= length <= 40'],
    hints: ['A slice with no stop keeps the rest: `sha[:length]`.', 'Python slices already stop at the end of the string when length is too large.'],
    explanation: '`sha[:length]` returns the first `length` characters and stops at the end of the string when the string is shorter. Git shows the same seven-character prefix in `git log --oneline`.',
    starter: 'def shortSha(sha, length):\n    pass\n',
    solution: 'def shortSha(sha, length):\n    return sha[:length]\n',
    tests: [
      { args: ['3f2a1c9a', 7], expected: '3f2a1c9' },
      { args: ['abc', 10], expected: 'abc' },
      { args: ['9b1e4d2', 0], expected: '', hidden: true },
      { args: ['0123456789', 4], expected: '0123', hidden: true }
    ]
  }),
  authoredProblem({
    language: 'python',
    id: 'bd-git-merge-keys',
    title: 'Merge two key lists',
    statement: 'Join two lists so that every key from a comes first, then every key from b that is not already in the result. Keep the order of first appearance.',
    difficulty: 'Medium',
    functionName: 'mergeKeys',
    params: [{ name: 'a', type: 'string[]' }, { name: 'b', type: 'string[]' }],
    returns: { type: 'string[]' },
    tags: ['Git', 'Merge', 'Lists'],
    examples: [
      { input: 'a = ["price", "tax"], b = ["tax", "discount"]', output: '["price", "tax", "discount"]' },
      { input: 'a = [], b = ["x", "x"]', output: '["x"]' }
    ],
    constraints: ['0 <= a.length, b.length <= 100000'],
    hints: ['Keep a `seen` set of keys you added.', 'Walk a, then b, and add a key only when it is not in `seen`.'],
    explanation: 'A merge keeps one copy of each shared key. Ties are decided by the order of first appearance: a first, then the keys only b has.',
    starter: 'def mergeKeys(a, b):\n    pass\n',
    solution: 'def mergeKeys(a, b):\n    seen = set()\n    result = []\n    for key in a + b:\n        if key not in seen:\n            seen.add(key)\n            result.append(key)\n    return result\n',
    tests: [
      { args: [['price', 'tax'], ['tax', 'discount']], expected: ['price', 'tax', 'discount'] },
      { args: [[], ['x', 'x']], expected: ['x'] },
      { args: [['a', 'b'], []], expected: ['a', 'b'], hidden: true },
      { args: [['a', 'a'], ['b']], expected: ['a', 'b'], hidden: true }
    ]
  }),
  // Programming Models
  authoredProblem({
    language: 'python',
    id: 'bd-models-frame-sum',
    title: 'Sum two numbers through a helper',
    statement: 'Return the sum of a and b. Write it as one function that calls a second function `add` to do the addition.',
    difficulty: 'Easy',
    functionName: 'sumThrough',
    params: [{ name: 'a', type: 'integer' }, { name: 'b', type: 'integer' }],
    returns: { type: 'integer' },
    tags: ['Models', 'Stack', 'Functions'],
    examples: [
      { input: 'a = 2, b = 3', output: '5' },
      { input: 'a = -1, b = 1', output: '0' }
    ],
    constraints: ['-1000000 <= a, b <= 1000000'],
    hints: ['Define `add(x, y)` that returns `x + y`.', 'Have `sumThrough` return the call `add(a, b)`.'],
    explanation: 'Each call pushes a frame and each return pops one: `sumThrough` calls `add`, the answer comes back as the result of the call, and the caller returns it.',
    starter: 'def add(x, y):\n    pass\n\ndef sumThrough(a, b):\n    pass\n',
    solution: 'def add(x, y):\n    return x + y\n\ndef sumThrough(a, b):\n    return add(a, b)\n',
    tests: [
      { args: [2, 3], expected: 5 },
      { args: [-1, 1], expected: 0 },
      { args: [0, 0], expected: 0, hidden: true },
      { args: [100, 200], expected: 300, hidden: true }
    ]
  }),
  authoredProblem({
    language: 'python',
    id: 'bd-models-alias-detect',
    title: 'Did the change reach the copy?',
    statement: 'Given a list and the first value it had, return true when the other name still sees the original value. Model two names on one list.',
    difficulty: 'Easy',
    functionName: 'sameValue',
    params: [{ name: 'items', type: 'integer[]' }, { name: 'first', type: 'integer' }],
    returns: { type: 'boolean' },
    tags: ['Models', 'References', 'Aliasing'],
    examples: [
      { input: 'items = [1, 2], first = 1', output: 'true' },
      { input: 'items = [9, 2], first = 1', output: 'false' }
    ],
    constraints: ['items.length >= 1'],
    hints: ['Compare the first item with `first`.', 'Return the result of the comparison.'],
    explanation: 'Two names on one list always see the same first item. After `b = a` and `a[0] = 9`, the first item is 9 for both names; the check `items[0] == first` turns false.',
    starter: 'def sameValue(items, first):\n    pass\n',
    solution: 'def sameValue(items, first):\n    return items[0] == first\n',
    tests: [
      { args: [[1, 2], 1], expected: true },
      { args: [[9, 2], 1], expected: false },
      { args: [[0], 0], expected: true, hidden: true },
      { args: [[5], 4], expected: false, hidden: true }
    ]
  }),
  // Go
  authoredProblem({
    language: 'python',
    id: 'bd-go-zero-value',
    title: 'Zero values of a ledger',
    statement: 'Return the starting values of a ledger: what name it has before you assign one, and what the row count is. Return them as a dictionary with "name" and "rows".',
    difficulty: 'Easy',
    functionName: 'newLedger',
    params: [{ name: 'unused', type: 'boolean' }],
    returns: { type: 'object' },
    tags: ['Go', 'Zero value', 'Types'],
    examples: [
      { input: 'unused = true', output: '{"name": "", "rows": 0}' },
      { input: 'unused = false', output: '{"name": "", "rows": 0}' }
    ],
    constraints: ['unused is ignored; it is there to keep the same shape.'],
    hints: ['A string starts empty and an int starts at 0.', 'Return {"name": "", "rows": 0}.'],
    explanation: 'Go gives every declared value the zero value of its type before you assign: 0 for int, "" for string, false for bool. The ledger starts with empty name and zero rows.',
    starter: 'def newLedger(unused):\n    pass\n',
    solution: 'def newLedger(unused):\n    return {"name": "", "rows": 0}\n',
    tests: [
      { args: [true], expected: { name: '', rows: 0 } },
      { args: [false], expected: { name: '', rows: 0 } }
    ]
  }),
  authoredProblem({
    language: 'python',
    id: 'bd-go-error-wrap',
    title: 'Errors are values: message and not found',
    statement: 'Return the list of error messages for a lookup: "lookup <name>" when the name is missing from names, or "found <name>" when it is present.',
    difficulty: 'Easy',
    functionName: 'lookupMessage',
    params: [{ name: 'names', type: 'string[]' }, { name: 'name', type: 'string' }],
    returns: { type: 'string' },
    tags: ['Go', 'Errors', 'Return'],
    examples: [
      { input: 'names = ["ann", "ben"], name = "cat"', output: '"lookup cat"' },
      { input: 'names = ["ann"], name = "ann"', output: '"found ann"' }
    ],
    constraints: ['0 <= names.length <= 100000'],
    hints: ['Check `name in names` first.', 'Return the message that matches the result of the check.'],
    explanation: 'The lookup returns a value and an error in Go. The error message starts with the operation name (`lookup`) and names the value, so the caller can tell what failed.',
    starter: 'def lookupMessage(names, name):\n    pass\n',
    solution: 'def lookupMessage(names, name):\n    if name in names:\n        return "found " + name\n    return "lookup " + name\n',
    tests: [
      { args: [['ann', 'ben'], 'cat'], expected: 'lookup cat' },
      { args: [['ann'], 'ann'], expected: 'found ann' },
      { args: [[], 'cat'], expected: 'lookup cat', hidden: true },
      { args: [['ben'], 'ben'], expected: 'found ben', hidden: true }
    ]
  }),
  // Debugging
  authoredProblem({
    language: 'python',
    id: 'bd-debug-trace-lines',
    title: 'Find the failing line',
    statement: 'A traceback lists frame line numbers in call order and then the failing line. Return the number of frames before the failing line.',
    difficulty: 'Easy',
    functionName: 'framesBefore',
    params: [{ name: 'lines', type: 'integer[]' }],
    returns: { type: 'integer' },
    tags: ['Debugging', 'Traceback', 'Lists'],
    examples: [
      { input: 'lines = [7, 2]', output: '1' },
      { input: 'lines = [12]', output: '0' }
    ],
    constraints: ['1 <= lines.length <= 1000'],
    hints: ['The last item is the failing line.', 'The frames before it are all items except the last.'],
    explanation: 'The last entry is the line that failed; every entry before it is a caller. The count of frames above the failure is `len(lines) - 1`.',
    starter: 'def framesBefore(lines):\n    pass\n',
    solution: 'def framesBefore(lines):\n    return len(lines) - 1\n',
    tests: [
      { args: [[7, 2]], expected: 1 },
      { args: [[12]], expected: 0 },
      { args: [[1, 2, 3, 4]], expected: 3, hidden: true },
      { args: [[9, 8, 7]], expected: 2, hidden: true }
    ]
  }),
  authoredProblem({
    language: 'python',
    id: 'bd-debug-smallest-fail',
    title: 'Shrink to the smallest failing case',
    statement: 'The list holds test results, one boolean per item. Return the list up to and including the first failing item. If all pass, return the whole list.',
    difficulty: 'Easy',
    functionName: 'upToFirstFail',
    params: [{ name: 'results', type: 'boolean[]' }],
    returns: { type: 'boolean[]' },
    tags: ['Debugging', 'Lists', 'Search'],
    examples: [
      { input: 'results = [true, false, true]', output: '[true, false]' },
      { input: 'results = [true, true]', output: '[true, true]' }
    ],
    constraints: ['0 <= results.length <= 100000'],
    hints: ['Walk the list with an index.', 'Return `results[:index + 1]` at the first false.'],
    explanation: 'Reproduce first, then shrink: the first failing item ends the search. The slice includes it, like a cut that keeps the failing input.',
    starter: 'def upToFirstFail(results):\n    pass\n',
    solution: 'def upToFirstFail(results):\n    for index, result in enumerate(results):\n        if not result:\n            return results[:index + 1]\n    return results\n',
    tests: [
      { args: [[true, false, true]], expected: [true, false] },
      { args: [[true, true]], expected: [true, true] },
      { args: [[]], expected: [], hidden: true },
      { args: [[false]], expected: [false], hidden: true }
    ]
  }),
  // SQL
  authoredProblem({
    language: 'python',
    id: 'bd-sql-primary-key',
    title: 'All keys unique',
    statement: 'Return true when every id in the list is different, so the list could be a primary key.',
    difficulty: 'Easy',
    functionName: 'uniqueKeys',
    params: [{ name: 'ids', type: 'integer[]' }],
    returns: { type: 'boolean' },
    tags: ['SQL', 'Keys', 'Sets'],
    examples: [
      { input: 'ids = [1, 2, 3]', output: 'true' },
      { input: 'ids = [1, 2, 1]', output: 'false' }
    ],
    constraints: ['0 <= ids.length <= 100000'],
    hints: ['A set drops repeats.', 'Compare `len(set(ids))` with `len(ids)`.'],
    explanation: 'A primary key must be unique: no two rows share a value. Comparing the length of a set with the length of the list checks that in O(n).',
    starter: 'def uniqueKeys(ids):\n    pass\n',
    solution: 'def uniqueKeys(ids):\n    return len(set(ids)) == len(ids)\n',
    tests: [
      { args: [[1, 2, 3]], expected: true },
      { args: [[1, 2, 1]], expected: false },
      { args: [[]], expected: true, hidden: true },
      { args: [[7, 7]], expected: false, hidden: true }
    ]
  }),
  authoredProblem({
    language: 'python',
    id: 'bd-sql-join-count',
    title: 'Count orders per user',
    statement: 'Each order has a user id. Return how many orders belong to `user`, which is the number of joined rows for that user.',
    difficulty: 'Easy',
    functionName: 'ordersFor',
    params: [{ name: 'orders', type: 'integer[]' }, { name: 'user', type: 'integer' }],
    returns: { type: 'integer' },
    tags: ['SQL', 'Join', 'Counting'],
    examples: [
      { input: 'orders = [1, 2, 1, 3], user = 1', output: '2' },
      { input: 'orders = [2, 3], user = 1', output: '0' }
    ],
    constraints: ['0 <= orders.length <= 100000'],
    hints: ['A join produces one row per matching pair.', 'Count the items equal to `user`.'],
    explanation: 'An inner join of users and orders gives one row per matching pair. The number of rows for a user is the number of orders with that user id: O(n) in one pass.',
    starter: 'def ordersFor(orders, user):\n    pass\n',
    solution: 'def ordersFor(orders, user):\n    total = 0\n    for item in orders:\n        if item == user:\n            total += 1\n    return total\n',
    tests: [
      { args: [[1, 2, 1, 3], 1], expected: 2 },
      { args: [[2, 3], 1], expected: 0 },
      { args: [[1], 1], expected: 1, hidden: true },
      { args: [[], 1], expected: 0, hidden: true }
    ]
  }),
  authoredProblem({
    language: 'python',
    id: 'bd-sql-group-sum',
    title: 'Sum rows in a group',
    statement: 'Return the sum of the amounts whose key equals `group`. This is what SUM does after GROUP BY.',
    difficulty: 'Easy',
    functionName: 'groupSum',
    params: [{ name: 'keys', type: 'string[]' }, { name: 'amounts', type: 'integer[]' }, { name: 'group', type: 'string' }],
    returns: { type: 'integer' },
    tags: ['SQL', 'Group by', 'Aggregation'],
    examples: [
      { input: 'keys = ["a", "b", "a"], amounts = [5, 7, 3], group = "a"', output: '8' },
      { input: 'keys = ["b"], amounts = [9], group = "a"', output: '0' }
    ],
    constraints: ['keys.length === amounts.length'],
    hints: ['Walk both lists by index.', 'Add the amount when the key matches the group.'],
    explanation: 'GROUP BY puts rows with the same key in one group, then SUM adds the amount in that group. A missing group sums to 0.',
    starter: 'def groupSum(keys, amounts, group):\n    pass\n',
    solution: 'def groupSum(keys, amounts, group):\n    total = 0\n    for index, key in enumerate(keys):\n        if key == group:\n            total += amounts[index]\n    return total\n',
    tests: [
      { args: [['a', 'b', 'a'], [5, 7, 3], 'a'], expected: 8 },
      { args: [['b'], [9], 'a'], expected: 0 },
      { args: [[], [], 'a'], expected: 0, hidden: true },
      { args: [['a', 'a'], [-1, 1], 'a'], expected: 0, hidden: true }
    ]
  }),
  authoredProblem({
    language: 'python',
    id: 'bd-sql-index-column',
    title: 'Pick the column to index',
    statement: 'A WHERE clause names a column and a value. Return true when a plain index on that column can help the search. A function around the column hides it from an index.',
    difficulty: 'Easy',
    functionName: 'canUseIndex',
    params: [{ name: 'clause', type: 'string' }, { name: 'column', type: 'string' }],
    returns: { type: 'boolean' },
    tags: ['SQL', 'Index', 'Performance'],
    examples: [
      { input: 'clause = "user_id = 1", column = "user_id"', output: 'true' },
      { input: 'clause = "lower(email) = \'a\'", column = "email"', output: 'false' }
    ],
    constraints: ['clause.len <= 200'],
    hints: ['The clause starts with the column name when the index can be used.', 'Check `clause.startswith(column)`.'],
    explanation: 'An index on a column helps when the clause compares that column directly. If the column is inside a function (`lower(email)`), the stored indexed value is not used and the database scans instead.',
    starter: 'def canUseIndex(clause, column):\n    pass\n',
    solution: 'def canUseIndex(clause, column):\n    return clause.strip().startswith(column)\n',
    tests: [
      { args: ['user_id = 1', 'user_id'], expected: true },
      { args: ["lower(email) = 'a'", 'email'], expected: false },
      { args: ['total_cents + 0 = 2500', 'total_cents'], expected: true, hidden: true },
      { args: ["upper(name) = 'X'", 'name'], expected: false, hidden: true }
    ]
  })
];
