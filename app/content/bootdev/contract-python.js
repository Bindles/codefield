// Boot.dev Path 2.0 lesson contracts for bd-python (14 lessons).
// Each entry is keyed by lesson id and merged in app/content/bootdev-path.js.
// Shape per lesson:
// {
//   conceptId: string,                 // one of the learning-graph concept ids
//   prediction: {kind, prompt, options?, answer, explanation},
//   traceFixtures: [{id, conceptId, language, code, expected: {output, minSteps, facts}}],
//   practice: [{id, kind, prompt, conceptId, language, starter, solution, hints, tests?, answer?, options?, rubric?}],
//   hints: [{level, text, evidence}],
//   misconception: string,
//   counterexample: string,
//   source: {title, url},
//   reviewed: '2026-12-20'
// }

const reviewed = '2026-12-20';

export const pythonContracts = {
  'bd-py-variables': {
    conceptId: 'variables-and-mutation',
    prediction: {
      kind: 'choice',
      prompt: 'After `a = [1]; b = a; a.append(2)`, what does `len(b)` return?',
      options: ['1', '2', '3', 'error'],
      answer: 1,
      explanation: '`b = a` copies the name, not the list, so the append is visible through `b` and its length is 2.'
    },
    traceFixtures: [{
      id: 'bd-py-variables-trace',
      conceptId: 'variables-and-mutation',
      language: 'python',
      code: "def main():\n    items = [1, 2]\n    other = items\n    items.append(3)\n    print(items is other)\n    print(other)\n\nmain()\n",
      expected: {
        output: 'True\n[1, 2, 3]',
        minSteps: 4,
        facts: [
          'other and items point at the same list object, so items is other prints True',
          'appending 3 changes the shared list and prints [1, 2, 3] through other'
        ]
      }
    }],
    practice: [{
      id: 'bd-py-variables-practice-predict',
      kind: 'predict',
      prompt: 'After `a = [1]; b = a; a.append(2)`, what does `len(b)` return?',
      conceptId: 'variables-and-mutation',
      language: 'python',
      options: ['1', '2', '3', 'error'],
      answer: 1,
      hints: ['Decide whether `b = a` copies the list or the name.', 'The append changes the one list both names point at.']
    }],
    hints: [
      { level: 1, text: 'Ask whether the two names point at one list or two lists.', evidence: 'Compare the starter slice `items[:]` with the fixed assignment `other = items`.' },
      { level: 2, text: 'A slice makes a new list; plain assignment gives the same list a second name.', evidence: '`items is other` is False with the slice and True with plain assignment.' },
      { level: 3, text: 'Set `other = items`, append `3`, then print `items is other` and `other`.', evidence: 'The expected output is `True` followed by `[1, 2, 3]`.' }
    ],
    misconception: '`b = a` copies the list into an independent value.',
    counterexample: 'With `a = [1]; b = a; a.append(2)`, `b` becomes `[1, 2]`, so both names share one list.',
    source: { title: 'Python Data Model', url: 'https://docs.python.org/3/reference/datamodel.html' },
    reviewed
  },

  'bd-py-types': {
    conceptId: 'values-and-types',
    prediction: {
      kind: 'choice',
      prompt: 'What does `7 / 2` return in Python 3?',
      options: ['3', '3.5', '4', 'error'],
      answer: 1,
      explanation: '`/` always returns a float, so `7 / 2` is `3.5`; use `//` for floor division.'
    },
    traceFixtures: [{
      id: 'bd-py-types-trace',
      conceptId: 'values-and-types',
      language: 'python',
      code: "def main():\n    print(7 // 2, 7 / 2)\n    print(type('3' + '4').__name__, '3' + '4')\n\nmain()\n",
      expected: {
        output: '3 3.5\nstr 34',
        minSteps: 3,
        facts: [
          'floor division 7 // 2 gives 3 while 7 / 2 gives the float 3.5',
          'the plus sign joins two strings as text, so 3 + 4 becomes the string 34'
        ]
      }
    }],
    practice: [{
      id: 'bd-py-types-practice-predict',
      kind: 'predict',
      prompt: 'What does `7 / 2` return in Python 3?',
      conceptId: 'values-and-types',
      language: 'python',
      options: ['3', '3.5', '4', 'error'],
      answer: 1,
      hints: ['`/` is true division in Python 3.', '`//` is the floor division operator.']
    }],
    hints: [
      { level: 1, text: 'Name the type of each operand before choosing the operator result.', evidence: 'Check whether `+` has numbers or strings on both sides.' },
      { level: 2, text: '`/` returns a float even for even results; `//` floors and `%` gives the remainder.', evidence: '`4 / 2` is `2.0`, while `7 // 2` is `3`.' },
      { level: 3, text: 'Print `a + b` for the checkpoint values 21 and 21, then print `7 // 2` and `7 / 2`.', evidence: 'The checkpoint output is `42`; the division pair prints `3 3.5`.' }
    ],
    misconception: '`/` returns an integer when the division comes out even.',
    counterexample: '`4 / 2` is `2.0`, a float; use `//` when you need a whole number.',
    source: { title: 'Python Built-in Types', url: 'https://docs.python.org/3/library/stdtypes.html' },
    reviewed
  },

  'bd-py-conditionals': {
    conceptId: 'python-control-flow',
    prediction: {
      kind: 'choice',
      prompt: 'In the `grade` example, what does `grade(80)` return?',
      options: ['A', 'B', 'C', 'A and B'],
      answer: 1,
      explanation: '`80 >= 90` is false and `80 >= 80` is true, so the second gate returns `B` and the chain stops.'
    },
    traceFixtures: [{
      id: 'bd-py-conditionals-trace',
      conceptId: 'python-control-flow',
      language: 'python',
      code: "def grade(score):\n    if score >= 90:\n        return 'A'\n    elif score >= 80:\n        return 'B'\n    return 'C'\n\nprint(grade(90), grade(80), grade(79))\n",
      expected: {
        output: 'A B C',
        minSteps: 4,
        facts: [
          '90 hits the first gate and returns A without testing the elif',
          '80 skips the first gate, hits the second gate, and returns B; 79 falls through to C'
        ]
      }
    }],
    practice: [{
      id: 'bd-py-conditionals-practice-predict',
      kind: 'predict',
      prompt: 'In the `grade` example, what does `grade(80)` return?',
      conceptId: 'python-control-flow',
      language: 'python',
      options: ['A', 'B', 'C', 'A and B'],
      answer: 1,
      hints: ['Check `80 >= 90` first.', 'The first true gate returns and stops the chain.']
    }],
    hints: [
      { level: 1, text: 'Test the gates from top to bottom and stop at the first true one.', evidence: 'Ask whether `80 >= 90` is true before reading the `elif`.' },
      { level: 2, text: 'The boundary 10 belongs to the `>= 10` branch, not the `else` branch.', evidence: '`n = 10` satisfies `n >= 10`, so the checkpoint prints `big`.' },
      { level: 3, text: 'Write `if n >= 10: print("big")` and `else: print("small")`.', evidence: 'Use `>=` so the boundary value 10 takes the big branch.' }
    ],
    misconception: 'Every true test in an `if`/`elif` chain runs.',
    counterexample: 'With `grade(90)`, the first gate returns `A`; the later `>= 80` gate never runs.',
    source: { title: 'Python More Control Flow Tools', url: 'https://docs.python.org/3/tutorial/controlflow.html' },
    reviewed
  },

  'bd-py-bug-hunt-branch': {
    conceptId: 'python-control-flow',
    prediction: {
      kind: 'choice',
      prompt: 'Which input exposes the boundary bug in `shipping(total)` when free shipping starts at 50?',
      options: ['49', '50', '51', '100'],
      answer: 1,
      explanation: 'The buggy test uses `total > 50`, so exactly 50 returns 5 instead of 0; 49 and 51 match the rule.'
    },
    traceFixtures: [{
      id: 'bd-py-bug-hunt-branch-trace',
      conceptId: 'python-control-flow',
      language: 'python',
      code: "def shipping(total):\n    if total > 50:\n        return 0\n    return 5\n\nprint(shipping(50), shipping(49), shipping(51))\n",
      expected: {
        output: '5 5 0',
        minSteps: 4,
        facts: [
          'the buggy strict comparison total > 50 makes the boundary value 50 return 5',
          '49 also returns 5 while 51 returns 0, so 50 is the input that exposes the bug'
        ]
      }
    }],
    practice: [{
      id: 'bd-py-bug-hunt-branch-practice-debug',
      kind: 'debug',
      prompt: 'Free shipping starts at 50. Repair `shipping(total)` so 50 and larger totals return 0, while smaller totals return 5.',
      conceptId: 'python-control-flow',
      language: 'python',
      starter: "def shipping(total):\n    if total > 50:\n        return 0\n    return 5\n",
      solution: "def shipping(total):\n    if total >= 50:\n        return 0\n    return 5\n",
      hints: ['Test the value on the boundary, not only one side of it.', 'Change `>` to `>=` so 50 is free.'],
      tests: [
        { args: [49], expected: 5 },
        { args: [50], expected: 0 },
        { args: [51], expected: 0 }
      ]
    }],
    hints: [
      { level: 1, text: 'Write down the three threshold values before touching the code.', evidence: 'For a threshold at 50, test 49, 50, and 51.' },
      { level: 2, text: 'The rule says 50 is free, but the buggy comparison rejects 50.', evidence: '`shipping(50)` should return 0, while the starter returns 5.' },
      { level: 3, text: 'Change the condition to `total >= 50` and rerun all three boundary tests.', evidence: '49 still returns 5, and both 50 and 51 return 0.' }
    ],
    misconception: 'Changing the test to expect 5 for 50 fixes the bug.',
    counterexample: 'The rule says 50 is free; fixing `> 50` to `>= 50` returns 0 and still passes 49 and 51.',
    source: { title: 'Python Comparisons', url: 'https://docs.python.org/3/reference/expressions.html#comparisons' },
    reviewed
  },

  'bd-py-loops': {
    conceptId: 'python-control-flow',
    prediction: {
      kind: 'output',
      prompt: 'What number does `total = 0; for n in [4, 9, 2]: total += n; print(total)` print?',
      answer: '15',
      explanation: 'The loop adds every item once: 4 + 9 + 2 = 15.'
    },
    traceFixtures: [{
      id: 'bd-py-loops-trace',
      conceptId: 'python-control-flow',
      language: 'python',
      code: "def main():\n    total = 0\n    for n in [4, 9, 2]:\n        total = total + n\n    print(total)\n\nmain()\n",
      expected: {
        output: '15',
        minSteps: 4,
        facts: [
          'the for loop runs once per list item for 4, 9, and 2',
          'total accumulates 4, then 13, then 15 and prints 15 after the loop'
        ]
      }
    }],
    practice: [{
      id: 'bd-py-loops-practice-trace',
      kind: 'trace',
      prompt: 'Trace the loop by hand: `total = 0` then `for n in [4, 9, 2]: total += n`. What does `print(total)` show?',
      conceptId: 'python-control-flow',
      language: 'python',
      answer: '15',
      hints: ['Write the value of `total` after each pass.', 'The passes add 4, then 9, then 2.']
    }],
    hints: [
      { level: 1, text: 'State how many times the loop body runs before adding anything.', evidence: 'The list `[4, 9, 2]` has three items, so there are three passes.' },
      { level: 2, text: 'Use `range(1, 6)` to visit 1 through 5, and add each value to `total`.', evidence: '`range` stops before its upper bound, so 6 is not included.' },
      { level: 3, text: 'Print `total` after the loop and check that it matches 15.', evidence: '1 + 2 + 3 + 4 + 5 = 15.' }
    ],
    misconception: 'A sum loop can start from any value, so 1 is fine for every accumulator.',
    counterexample: 'A sum starts at 0, but a product must start at 1; starting a product at 0 makes every result 0.',
    source: { title: 'Python For Statements', url: 'https://docs.python.org/3/tutorial/controlflow.html#for-statements' },
    reviewed
  },

  'bd-py-functions': {
    conceptId: 'functions-and-scope',
    prediction: {
      kind: 'choice',
      prompt: 'When `def add(a, b): return a + b`, what does `add(2, 3)` return?',
      options: ['None', '5', 'It prints 5', '2 + 3'],
      answer: 1,
      explanation: '`return a + b` hands the value 5 back to the caller.'
    },
    traceFixtures: [{
      id: 'bd-py-functions-trace',
      conceptId: 'functions-and-scope',
      language: 'python',
      code: "def add(a, b):\n    return a + b\n\nresult = add(2, 3)\nprint(result * 10)\n",
      expected: {
        output: '50',
        minSteps: 4,
        facts: [
          'add receives 2 and 3 and returns 5 to the caller',
          'the caller multiplies the returned value by 10 and prints 50'
        ]
      }
    }],
    practice: [{
      id: 'bd-py-functions-practice-debug',
      kind: 'debug',
      prompt: 'Repair `double(n)` so it returns a number times two instead of returning nothing.',
      conceptId: 'functions-and-scope',
      language: 'python',
      starter: "def double(n):\n    pass\n",
      solution: "def double(n):\n    return n * 2\n",
      hints: ['Replace `pass` with a `return` statement.', 'Hand back `n * 2` so the caller can use it.'],
      tests: [
        { args: [21], expected: 42 },
        { args: [0], expected: 0 },
        { args: [-3], expected: -6 }
      ]
    }],
    hints: [
      { level: 1, text: 'Separate what a function shows on screen from what it hands back.', evidence: 'Look at what the caller does with `double(21)` in the checkpoint.' },
      { level: 2, text: 'A function without `return` gives `None`; print is not a return value.', evidence: 'The starter\'s `pass` returns `None`, so the checkpoint cannot print 42.' },
      { level: 3, text: 'Replace `pass` with `return n * 2` and print `double(21)`.', evidence: 'The checkpoint output should be `42`.' }
    ],
    misconception: 'A function that prints its result returns that value to the caller.',
    counterexample: '`def add(a, b): print(a + b)` returns `None`; the caller cannot multiply the result.',
    source: { title: 'Python Defining Functions', url: 'https://docs.python.org/3/tutorial/controlflow.html#defining-functions' },
    reviewed
  },

  'bd-py-lists': {
    conceptId: 'arrays-and-loops',
    prediction: {
      kind: 'choice',
      prompt: 'What does `[10, 20, 30, 40][1:3]` return?',
      options: ['[10, 20]', '[20, 30]', '[20, 30, 40]', '[10, 20, 30]'],
      answer: 1,
      explanation: 'A slice includes the start index 1 and stops before index 3, so it returns `[20, 30]`.'
    },
    traceFixtures: [{
      id: 'bd-py-lists-trace',
      conceptId: 'arrays-and-loops',
      language: 'python',
      code: "def main():\n    items = [10, 20, 30, 40]\n    print(items[1:3])\n    print(len(items))\n\nmain()\n",
      expected: {
        output: '[20, 30]\n4',
        minSteps: 3,
        facts: [
          'the slice starts at index 1 and stops before index 3, printing [20, 30]',
          'the slice does not change the original list, whose length is still 4'
        ]
      }
    }],
    practice: [{
      id: 'bd-py-lists-practice-predict',
      kind: 'predict',
      prompt: 'What does `[10, 20, 30, 40][1:3]` return?',
      conceptId: 'arrays-and-loops',
      language: 'python',
      options: ['[10, 20]', '[20, 30]', '[20, 30, 40]', '[10, 20, 30]'],
      answer: 1,
      hints: ['Index 1 is 20; the stop index 3 is not included.', 'Count two items: indexes 1 and 2.']
    }],
    hints: [
      { level: 1, text: 'Say the index of the first item and the first item left out.', evidence: 'For `[1:3]`, start at index 1 and stop before index 3.' },
      { level: 2, text: 'Indexes start at 0, so the second item is at index 1.', evidence: 'In `[5, 7, 9]`, `items[1]` is 7.' },
      { level: 3, text: 'Print `items[1]` for the checkpoint list `[5, 7, 9]`.', evidence: 'The expected output is `7`.' }
    ],
    misconception: '`items.sort()` returns the sorted list as its value.',
    counterexample: '`items.sort()` returns `None` and changes `items` in place; `sorted(items)` returns a new list.',
    source: { title: 'Python Lists', url: 'https://docs.python.org/3/library/stdtypes.html#lists' },
    reviewed
  },

  'bd-py-dicts': {
    conceptId: 'objects-and-maps',
    prediction: {
      kind: 'choice',
      prompt: 'What is the average cost of looking up a key in a dictionary with n keys?',
      options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
      answer: 0,
      explanation: 'A hash table reaches the value in about one step on average, so lookup is O(1) on average.'
    },
    traceFixtures: [{
      id: 'bd-py-dicts-trace',
      conceptId: 'objects-and-maps',
      language: 'python',
      code: "def main():\n    words = 'the whale saw the sea'.split()\n    counts = {}\n    for word in words:\n        counts[word] = counts.get(word, 0) + 1\n    print(counts['the'], counts.get('shark', 0))\n\nmain()\n",
      expected: {
        output: '2 0',
        minSteps: 5,
        facts: [
          'the word the appears twice, so counts[the] is 2',
          'get returns the default 0 for the missing key shark without raising KeyError'
        ]
      }
    }],
    practice: [{
      id: 'bd-py-dicts-practice-trace',
      kind: 'trace',
      prompt: 'Trace the count loop on `the whale the sea`: what does `print(counts["the"])` show?',
      conceptId: 'objects-and-maps',
      language: 'python',
      answer: '2',
      hints: ['Walk the words in order and add one to the matching key.', 'The word `the` appears at the start and in the middle.']
    }],
    hints: [
      { level: 1, text: 'Ask what order the report must have, not what order the words arrived.', evidence: 'The same words in a different order must still print the same report.' },
      { level: 2, text: 'Insertion order is not sorted order; sort the items with an explicit key.', evidence: 'Sort by count high to low, then word A to Z.' },
      { level: 3, text: 'Count `"a"` in `["a", "b", "a"]` with `words.count("a")`.', evidence: 'The checkpoint prints `2`.' }
    ],
    misconception: 'Insertion order gives a stable sorted word report.',
    counterexample: 'The same words in a different input order change insertion order, so sort `counts.items()` by count then word.',
    source: { title: 'Python Mapping Types — dict', url: 'https://docs.python.org/3/library/stdtypes.html#mapping-types-dict' },
    reviewed
  },

  'bd-py-files': {
    conceptId: 'files-and-errors',
    prediction: {
      kind: 'choice',
      prompt: 'What does the `with open(path, encoding="utf-8")` block do when the block ends?',
      options: ['It counts the words', 'It closes the file', 'It changes the encoding', 'It finds the file'],
      answer: 1,
      explanation: 'A `with` block closes the file on exit, including when an exception is raised.'
    },
    traceFixtures: [{
      id: 'bd-py-files-trace',
      conceptId: 'files-and-errors',
      language: 'python',
      code: "from pathlib import Path\n\ndef load(path):\n    try:\n        return Path(path).read_text(encoding='utf-8')\n    except FileNotFoundError:\n        print(f'Book not found: {path}')\n        return ''\n\ntext = load('missing-book.txt')\nprint('words:', len(text.split()))\n",
      expected: {
        output: 'Book not found: missing-book.txt\nwords: 0',
        minSteps: 5,
        facts: [
          'reading missing-book.txt raises FileNotFoundError',
          'the except branch prints the path and returns an empty string, so words is 0'
        ]
      }
    }],
    practice: [{
      id: 'bd-py-files-practice-explain',
      kind: 'explain',
      prompt: 'Explain why the lesson opens text files with `encoding="utf-8"` instead of leaving the encoding out.',
      conceptId: 'files-and-errors',
      language: 'python',
      answer: 'Without `encoding`, Python uses the platform default, which can differ between computers. Setting `encoding="utf-8"` makes the same file decode the same way everywhere.',
      hints: ['Name what Python uses when the encoding argument is missing.', 'Explain why a platform default makes a file behave differently on another machine.'],
      rubric: ['Names the platform default encoding', 'Explains portability of the same file across computers']
    }],
    hints: [
      { level: 1, text: 'Name the two details you must set when you open a text file.', evidence: 'The path and the encoding.' },
      { level: 2, text: 'Use a `with` block with `encoding="utf-8"` and catch `FileNotFoundError`.', evidence: 'The with block closes the file, and the except branch prints a clear message.' },
      { level: 3, text: 'Print `len(text.split())` for the checkpoint text `a b c`.', evidence: 'The checkpoint expected output is `3`.' }
    ],
    misconception: 'Omitting `encoding` is safe because text files decode the same on every computer.',
    counterexample: 'Without `encoding="utf-8"`, Python uses the platform default, so the same file can fail on another computer.',
    source: { title: 'Python Reading and Writing Files', url: 'https://docs.python.org/3/tutorial/inputoutput.html#reading-and-writing-files' },
    reviewed
  },

  'bd-py-oop-intro': {
    conceptId: 'python-classes-and-objects',
    prediction: {
      kind: 'choice',
      prompt: 'In the Counter example, what does `print(a.count, b.count)` output after `a.add(3)`?',
      options: ['0 3', '3 0', '3 3', '3'],
      answer: 1,
      explanation: '`a` and `b` are separate objects; `a.add(3)` changes only `a.count`, so the output is `3 0`.'
    },
    traceFixtures: [{
      id: 'bd-py-oop-intro-trace',
      conceptId: 'python-classes-and-objects',
      language: 'python',
      code: "class Counter:\n    def __init__(self):\n        self.count = 0\n    def add(self, n=1):\n        self.count += n\n\na = Counter()\nb = Counter()\na.add(3)\nprint(a.count, b.count)\n",
      expected: {
        output: '3 0',
        minSteps: 5,
        facts: [
          'a and b are two objects with their own count attribute, both starting at 0',
          'a.add(3) changes only a.count, so printing a.count and b.count shows 3 0'
        ]
      }
    }],
    practice: [{
      id: 'bd-py-oop-intro-practice-predict',
      kind: 'predict',
      prompt: 'In the Counter example, what does `print(a.count, b.count)` output after `a.add(3)`?',
      conceptId: 'python-classes-and-objects',
      language: 'python',
      options: ['0 3', '3 0', '3 3', '3'],
      answer: 1,
      hints: ['Ask whether `a` and `b` share one count or have separate attributes.', '`self` is the object the method was called on.']
    }],
    hints: [
      { level: 1, text: 'Ask which object `self` refers to inside `add`.', evidence: '`a.add(3)` sets `self` to `a`, not to `b`.' },
      { level: 2, text: 'Each object gets its own attributes from `__init__`; a class-level mutable is shared.', evidence: '`a.count` becomes 3 while `b.count` stays 0.' },
      { level: 3, text: 'Add the two checkpoint values in variables and print their sum.', evidence: '`3 + 4` prints `7`.' }
    ],
    misconception: 'A list defined on the class is separate for every object.',
    counterexample: 'A class-level list is shared by all objects; define `self.items = []` in `__init__` so each object gets its own list.',
    source: { title: 'Python Classes', url: 'https://docs.python.org/3/tutorial/classes.html' },
    reviewed
  },

  'bd-py-while-until': {
    conceptId: 'python-control-flow',
    prediction: {
      kind: 'output',
      prompt: 'How many halving steps does `x = 10` take to reach 1 using `x //= 2`?',
      answer: '3',
      explanation: '10 becomes 5, then 2, then 1: three divisions by 2 using floor division.'
    },
    traceFixtures: [{
      id: 'bd-py-while-until-trace',
      conceptId: 'python-control-flow',
      language: 'python',
      code: "def main():\n    n = 5\n    count = 0\n    while n > 0:\n        count += 1\n        n -= 1\n    print(count, n)\n\nmain()\n",
      expected: {
        output: '5 0',
        minSteps: 5,
        facts: [
          'the while loop runs while n is greater than 0 and n -= 1 moves n toward false',
          'the loop runs 5 times and leaves n at 0, so the print shows 5 0'
        ]
      }
    }],
    practice: [{
      id: 'bd-py-while-until-practice-extend',
      kind: 'extend',
      prompt: 'Write `halving_steps(x)` that returns how many times you can divide x by 2 using `//` before x is 1. For x = 10 the answer is 3.',
      conceptId: 'python-control-flow',
      language: 'python',
      starter: "def halving_steps(x):\n    pass\n",
      solution: "def halving_steps(x):\n    steps = 0\n    while x > 1:\n        x //= 2\n        steps += 1\n    return steps\n",
      hints: ['Use a `while x > 1:` loop so the loop stops at 1.', 'Divide `x //= 2` and add one to a step counter each pass.'],
      tests: [
        { args: [10], expected: 3 },
        { args: [1], expected: 0 },
        { args: [8], expected: 3 }
      ]
    }],
    hints: [
      { level: 1, text: 'Name the line that moves the loop condition toward false.', evidence: 'In `while n > 0`, the line `n -= 1` changes the value the condition reads.' },
      { level: 2, text: 'Use `while x > 1:` with `x //= 2` and count each pass.', evidence: 'For 10, floor division gives 5, then 2, then 1.' },
      { level: 3, text: 'Add 1 to `steps` inside the loop and print `steps` after it ends.', evidence: 'The checkpoint output for 10 is `3`.' }
    ],
    misconception: 'A `while` loop always ends after a fixed number of passes.',
    counterexample: 'If no line in the body changes the value in the condition, `while n > 0` runs forever; `n -= 1` makes it terminate.',
    source: { title: 'Python The while Statement', url: 'https://docs.python.org/3/reference/compound_stmts.html#the-while-statement' },
    reviewed
  },

  'bd-py-strings': {
    conceptId: 'strings-and-text',
    prediction: {
      kind: 'choice',
      prompt: 'After `s = "book"; t = s.upper()`, what is `s`?',
      options: ['BOOK', 'book', 'empty', 'error'],
      answer: 1,
      explanation: 'Strings are immutable: `upper()` returns a new string, so `s` stays `"book"`.'
    },
    traceFixtures: [{
      id: 'bd-py-strings-trace',
      conceptId: 'strings-and-text',
      language: 'python',
      code: "def main():\n    s = 'book'\n    print(s[0], s[-1], s[1:3])\n    print(s.upper(), s)\n\nmain()\n",
      expected: {
        output: 'b k oo\nBOOK book',
        minSteps: 4,
        facts: [
          'index 0 is b, index -1 is k, and the slice 1:3 gives oo',
          'upper returns a new string BOOK while the original s remains book'
        ]
      }
    }],
    practice: [{
      id: 'bd-py-strings-practice-extend',
      kind: 'extend',
      prompt: 'Write `first_last(text)` that returns the first and last character of a non-empty text separated by one space, so "book" gives "b k".',
      conceptId: 'strings-and-text',
      language: 'python',
      starter: "def first_last(text):\n    pass\n",
      solution: "def first_last(text):\n    return text[0] + ' ' + text[-1]\n",
      hints: ['`text[0]` is the first character and `text[-1]` is the last.', 'Join the two characters with a space string.'],
      tests: [
        { args: ['book'], expected: 'b k' },
        { args: ['a'], expected: 'a a' },
        { args: ['whale'], expected: 'w e' }
      ]
    }],
    hints: [
      { level: 1, text: 'Remember that indexing and slicing a string returns new strings.', evidence: '`s[0]` and `s[-1]` read the endpoints without changing `s`.' },
      { level: 2, text: 'A string method such as `upper()` never changes the original string.', evidence: '`t = s.upper()` leaves `s` as `"book"`.' },
      { level: 3, text: 'Print `s[0]` and `s[-1]` separated by a space for the checkpoint word `book`.', evidence: 'The expected output is `b k`.' }
    ],
    misconception: '`s.upper()` changes `s` in place.',
    counterexample: 'After `s = "book"; t = s.upper()`, `s` is still `"book"`; assign `s = s.upper()` to replace the name\'s value.',
    source: { title: 'Python Text Sequence Type — str', url: 'https://docs.python.org/3/library/stdtypes.html#text-sequence-type-str' },
    reviewed
  },

  'bd-py-files-missing': {
    conceptId: 'files-and-errors',
    prediction: {
      kind: 'choice',
      prompt: 'What does the lesson\'s safe `load(path)` return when the file is missing?',
      options: ['An empty string', 'The path', 'None', 'It raises FileNotFoundError'],
      answer: 2,
      explanation: 'The function catches `FileNotFoundError` and returns `None`; the caller turns that into a clear message with the path.'
    },
    traceFixtures: [{
      id: 'bd-py-files-missing-trace',
      conceptId: 'files-and-errors',
      language: 'python',
      code: "def load(path):\n    try:\n        with open(path, encoding='utf-8') as handle:\n            return handle.read()\n    except FileNotFoundError:\n        return None\n\ntext = load('missing-book.txt')\nprint(text is None)\n",
      expected: {
        output: 'True',
        minSteps: 4,
        facts: [
          'open raises FileNotFoundError for missing-book.txt',
          'the narrow except catches that error and returns None, so text is None prints True'
        ]
      }
    }],
    practice: [{
      id: 'bd-py-files-missing-practice-predict',
      kind: 'predict',
      prompt: 'What does the lesson\'s safe `load(path)` return when the file is missing?',
      conceptId: 'files-and-errors',
      language: 'python',
      options: ['An empty string', 'The path', 'None', 'It raises FileNotFoundError'],
      answer: 2,
      hints: ['Read the `except FileNotFoundError` branch.', '`None` tells the caller that nothing loaded.']
    }],
    hints: [
      { level: 1, text: 'Ask which error you expect at the open call, and which errors you do not.', evidence: 'A wrong path raises `FileNotFoundError`; a typo inside the block raises a different error.' },
      { level: 2, text: 'Catch only `FileNotFoundError` and return `None` for the caller to handle.', evidence: 'The narrow catch lets `NameError` and `TypeError` surface.' },
      { level: 3, text: 'Print `"words:"` and `len(text.split())` for the empty checkpoint text.', evidence: 'The expected output is `words: 0`.' }
    ],
    misconception: 'Catching `Exception` is safer than catching a specific error.',
    counterexample: '`except Exception` around `open` also hides a `NameError` or `TypeError`; catch `FileNotFoundError` so real bugs surface.',
    source: { title: 'Python FileNotFoundError', url: 'https://docs.python.org/3/library/exceptions.html#FileNotFoundError' },
    reviewed
  },

  'bd-py-classes': {
    conceptId: 'python-classes-and-objects',
    prediction: {
      kind: 'choice',
      prompt: 'In the BookBot capstone, what does a class keep in `__init__`?',
      options: ['Only constants', 'The data each object needs', 'The print output', 'The test cases'],
      answer: 1,
      explanation: '`__init__` stores the state each object needs, such as the title and words, so later methods can work on `self`.'
    },
    traceFixtures: [{
      id: 'bd-py-classes-trace',
      conceptId: 'python-classes-and-objects',
      language: 'python',
      code: "class BookBot:\n    def __init__(self, text):\n        self.words = text.split()\n    def count(self, word):\n        return self.words.count(word)\n\nbot = BookBot('the whale and the sea')\nprint(bot.count('the'))\n",
      expected: {
        output: '2',
        minSteps: 4,
        facts: [
          '__init__ stores the split words on self.words for the bot object',
          'bot.count(the) counts the stored words and returns 2'
        ]
      }
    }],
    practice: [{
      id: 'bd-py-classes-practice-extend',
      kind: 'extend',
      prompt: 'BookBot needs a reusable counting helper. Write `count_word(text, word)` that returns how many times `word` appears as a whole word in `text.split()`.',
      conceptId: 'python-classes-and-objects',
      language: 'python',
      starter: "def count_word(text, word):\n    pass\n",
      solution: "def count_word(text, word):\n    return text.split().count(word)\n",
      hints: ['Split the text into words first.', 'Use the list method `.count(word)` on the split words.'],
      tests: [
        { args: ['the whale and the sea', 'the'], expected: 2 },
        { args: ['book', 'book'], expected: 1 },
        { args: ['a b c', 'd'], expected: 0 }
      ]
    }],
    hints: [
      { level: 1, text: 'Ask whether the state belongs on the object or can be passed as a parameter.', evidence: 'BookBot stores `self.words` so methods can reuse it.' },
      { level: 2, text: 'Split the checkpoint text into words, then count the word `the`.', evidence: '`texts.count("the")` returns 2 for `"the whale and the sea"`.' },
      { level: 3, text: 'Print the label and the count on the same line.', evidence: 'The expected checkpoint output is `the: 2`.' }
    ],
    misconception: 'A class is always better than plain functions.',
    counterexample: 'With one value used once, a function is simpler and clearer; use a class when several functions share state over time.',
    source: { title: 'Python Classes', url: 'https://docs.python.org/3/tutorial/classes.html' },
    reviewed
  }
};
