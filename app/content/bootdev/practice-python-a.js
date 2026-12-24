// Extra non-write practice items for Python lessons, group A.
// Contract: export one object keyed by lessonId. Each value is an array of
// practice items with this shape:
//   {id, kind, conceptId, language, prompt, starter, solution, hints, ...}
// predict: options (2+ unique strings) and answer (integer index).
// trace: answer (string). explain: answer (string) and rubric (1+ strings).
// debug/extend: language 'python', starter and solution strings (must differ),
// tests: 1-3 {args: [...], expected: ...}; the solution must pass and the
// starter must fail. starter/solution may be '' for predict/trace/explain.
// Item ids use `${lessonId}-practice-${kind}`.
export const practicePythonA = {
  'bd-py-variables': [
    {
      id: 'bd-py-variables-practice-trace',
      kind: 'trace',
      conceptId: 'variables-and-mutation',
      language: 'python',
      prompt: 'Trace this code by hand:\nx = 10\ny = x\nx = x + 1\nprint(x, y)\nWhat does it print?',
      answer: '11 10',
      starter: '',
      solution: '',
      hints: [
        '`x = x + 1` builds a new integer and moves the name `x` to it.',
        '`y` still points at the old integer 10.'
      ]
    },
    {
      id: 'bd-py-variables-practice-debug',
      kind: 'debug',
      conceptId: 'variables-and-mutation',
      language: 'python',
      prompt: 'Repair `separate(items, extra)` so it returns `[copy, original]`, where `copy` is a new list with `extra` appended and `original` still has only its first items.',
      starter: `def separate(items, extra):
    items.append(extra)
    return [items, items]
`,
      solution: `def separate(items, extra):
    copy = items[:]
    copy.append(extra)
    return [copy, items]
`,
      hints: [
        '`items[:]` makes a new list with the same items.',
        'Append to the copy so the original list stays unchanged.'
      ],
      tests: [
        { args: [[1, 2], 3], expected: [[1, 2, 3], [1, 2]] },
        { args: [[], 'a'], expected: [['a'], []] },
        { args: [['x'], 'y'], expected: [['x', 'y'], ['x']] }
      ]
    },
    {
      id: 'bd-py-variables-practice-explain',
      kind: 'explain',
      conceptId: 'variables-and-mutation',
      language: 'python',
      prompt: 'Explain the difference between reassigning a name to an integer and mutating a list through one of its names. Use `x = x + 1` and `items.append(3)` in your answer.',
      answer: '`x = x + 1` builds a new integer and points the name `x` at it, so the old value is unchanged. `items.append(3)` changes the list object in place, so every name that points at that list sees the new item.',
      starter: '',
      solution: '',
      hints: [
        'Integers are immutable; adding one makes a new value.',
        'A list is one object that names point at. An append changes that object.'
      ],
      rubric: [
        'Says `x = x + 1` creates a new integer and moves the name',
        'Says `items.append(3)` changes the list in place',
        'Mentions that other names on the same list see the change'
      ]
    },
    {
      id: 'bd-py-variables-practice-extend',
      kind: 'extend',
      conceptId: 'variables-and-mutation',
      language: 'python',
      prompt: 'Write `replace_copy(items, index, value)` that returns `[updated, original]`: `updated` is a new list with `value` at `index`, and `original` still has its old items.',
      starter: `def replace_copy(items, index, value):
    return [items, items]
`,
      solution: `def replace_copy(items, index, value):
    updated = items[:]
    updated[index] = value
    return [updated, items]
`,
      hints: [
        'Copy the list first with `items[:]`.',
        'Change the copy, then return `[updated, items]` so the old and new versions sit side by side.'
      ],
      tests: [
        { args: [[1, 2, 3], 0, 9], expected: [[9, 2, 3], [1, 2, 3]] },
        { args: [['a', 'b'], 1, 'z'], expected: [['a', 'z'], ['a', 'b']] },
        { args: [[5], 0, 0], expected: [[0], [5]] }
      ]
    }
  ],

  'bd-py-types': [
    {
      id: 'bd-py-types-practice-trace',
      kind: 'trace',
      conceptId: 'values-and-types',
      language: 'python',
      prompt: 'Trace this code:\na = 7 // 2\nb = 7 / 2\nc = 7 % 2\nprint(a, b, c)\nWhat does it print?',
      answer: '3 3.5 1',
      starter: '',
      solution: '',
      hints: [
        '`//` floors to a whole number, `/` gives a float, and `%` keeps the remainder.',
        'Seven divided by two is three remainder one.'
      ]
    },
    {
      id: 'bd-py-types-practice-debug',
      kind: 'debug',
      conceptId: 'values-and-types',
      language: 'python',
      prompt: 'A checkout reads a quantity from text. `quantity` is the string `"3"` and each item costs `price`. Repair `total_from_text(quantity, price)` so it converts the text once and returns the total as a number.',
      starter: `def total_from_text(quantity, price):
    return quantity * price
`,
      solution: `def total_from_text(quantity, price):
    return int(quantity) * price
`,
      hints: [
        'Text times a number repeats the text instead of multiplying.',
        'Convert `quantity` with `int()` before multiplying.'
      ],
      tests: [
        { args: ['3', 5], expected: 15 },
        { args: ['0', 5], expected: 0 },
        { args: ['12', 2], expected: 24 }
      ]
    },
    {
      id: 'bd-py-types-practice-explain',
      kind: 'explain',
      conceptId: 'values-and-types',
      language: 'python',
      prompt: 'Explain why `"4" * "2"` raises an error while `"4" * 2` gives `"44"`.',
      answer: '`*` on a string repeats the string by an integer count. `"2"` is text, so Python cannot use it as a repeat count. `2` is an integer, so `"4" * 2` builds `"44"`.',
      starter: '',
      solution: '',
      hints: [
        'Say what `*` does when the left side is a string.',
        'Name the type that a repeat count must have.'
      ],
      rubric: [
        'Says string `*` repeats the string',
        'Says the repeat count must be an integer',
        'Contrasts `"2"` as text with `2` as an integer'
      ]
    },
    {
      id: 'bd-py-types-practice-extend',
      kind: 'extend',
      conceptId: 'values-and-types',
      language: 'python',
      prompt: 'Write `parse_cents(text)` that turns a decimal price string with two decimal places into whole cents. For `"12.50"` return `1250`, and for `"0.05"` return `5`.',
      starter: `def parse_cents(text):
    return text
`,
      solution: `def parse_cents(text):
    whole, cents = text.split('.')
    return int(whole) * 100 + int(cents)
`,
      hints: [
        'Split the text on the decimal point.',
        'Convert both parts with `int()` and combine them as whole cents.'
      ],
      tests: [
        { args: ['12.50'], expected: 1250 },
        { args: ['0.05'], expected: 5 },
        { args: ['3.00'], expected: 300 }
      ]
    }
  ],

  'bd-py-bug-hunt-branch': [
    {
      id: 'bd-py-bug-hunt-branch-practice-explain',
      kind: 'explain',
      conceptId: 'python-control-flow',
      language: 'python',
      prompt: 'Why did the bug in `shipping(total)` with `if total > 50: return 0` pass a test that only checked 49 and 51? Use the word boundary in your answer.',
      answer: 'At 49 and 51 the rule and the code agree: 49 costs 5 and 51 costs 0. The error is exactly on the boundary value 50, where the code checks `50 > 50` and returns 5 instead of 0. A boundary test must include 50 itself.',
      starter: '',
      solution: '',
      hints: [
        'Compare the rule with the code for 49, 50, and 51.',
        'A boundary test checks the value exactly on the line.'
      ],
      rubric: [
        'Says 49 and 51 agree with the rule',
        'Identifies 50 as the boundary input',
        'Says a test must include the boundary value itself'
      ]
    }
  ],

  'bd-py-functions': [
    {
      id: 'bd-py-functions-practice-predict',
      kind: 'predict',
      conceptId: 'functions-and-scope',
      language: 'python',
      prompt: 'What does `maybe(-1)` print and return?\ndef maybe(n):\n    if n > 0:\n        return n\n    print("not positive")',
      options: [
        'It prints `not positive` and returns `None`.',
        'It prints `not positive` and returns `-1`.',
        'It prints nothing and returns `-1`.',
        'It raises an error because the function has no return.'
      ],
      answer: 0,
      starter: '',
      solution: '',
      hints: [
        'Follow the path for `-1`: the condition is false.',
        'A function that reaches its last line without `return` gives `None`.'
      ]
    },
    {
      id: 'bd-py-functions-practice-trace',
      kind: 'trace',
      conceptId: 'functions-and-scope',
      language: 'python',
      prompt: 'Trace these calls:\ndef add(a, b):\n    return a + b\nresult = add(2, 3)\nprint(result * 10)\nWhat does the program print?',
      answer: '50',
      starter: '',
      solution: '',
      hints: [
        '`add(2, 3)` returns 5 to the caller.',
        '`result` holds 5, then the print line multiplies it by 10.'
      ]
    },
    {
      id: 'bd-py-functions-practice-explain',
      kind: 'explain',
      conceptId: 'functions-and-scope',
      language: 'python',
      prompt: 'A function has `print(total)` on its last line but no `return`. Explain what the caller gets back and what happens on the caller line `answer = total_of(2, 3) + 1`.',
      answer: 'The caller gets `None` because the function ends without `return`. `print` only writes to the screen. The caller line then tries `None + 1`, which raises a TypeError.',
      starter: '',
      solution: '',
      hints: [
        'Name the value a function returns when it falls off the end.',
        'Say what Python does with `None + 1`.'
      ],
      rubric: [
        'Says the caller gets `None`',
        'Says `print` does not hand back a value',
        'Names the `TypeError` from using `None` as a number'
      ]
    },
    {
      id: 'bd-py-functions-practice-extend',
      kind: 'extend',
      conceptId: 'functions-and-scope',
      language: 'python',
      prompt: 'Write `describe_score(score)` that returns `"high"` for 10 or more, `"medium"` for 5 through 9, and `"low"` below 5. Every path must return a string.',
      starter: `def describe_score(score):
    if score >= 10:
        return 'high'
`,
      solution: `def describe_score(score):
    if score >= 10:
        return 'high'
    if score >= 5:
        return 'medium'
    return 'low'
`,
      hints: [
        'Check the highest band first, then the middle band.',
        'End the function with a final `return` for the low band so no path falls through.'
      ],
      tests: [
        { args: [10], expected: 'high' },
        { args: [5], expected: 'medium' },
        { args: [4], expected: 'low' }
      ]
    }
  ],

  'bd-py-strings': [
    {
      id: 'bd-py-strings-practice-predict',
      kind: 'predict',
      conceptId: 'strings-and-text',
      language: 'python',
      prompt: 'What does `"  whale  ".strip()` return?',
      options: [
        '"  whale  "',
        '"whale"',
        '"whale  "',
        '"  whale"'
      ],
      answer: 1,
      starter: '',
      solution: '',
      hints: [
        '`strip()` removes whitespace from both ends.',
        'It returns a new string and leaves the original unchanged.'
      ]
    },
    {
      id: 'bd-py-strings-practice-trace',
      kind: 'trace',
      conceptId: 'strings-and-text',
      language: 'python',
      prompt: 'Trace this code:\nwords = "the whale and the sea".split()\njoined = "-".join(words)\nprint(joined)\nWhat does it print?',
      answer: 'the-whale-and-the-sea',
      starter: '',
      solution: '',
      hints: [
        '`split()` makes a list of four words.',
        '`join` puts one hyphen between each pair of words.'
      ]
    },
    {
      id: 'bd-py-strings-practice-debug',
      kind: 'debug',
      conceptId: 'strings-and-text',
      language: 'python',
      prompt: 'Repair `shout(text)` so it returns the upper-case text. The starter calls `upper` but returns the original text.',
      starter: `def shout(text):
    text.upper()
    return text
`,
      solution: `def shout(text):
    return text.upper()
`,
      hints: [
        'Strings are immutable: `upper()` returns a new string.',
        'Return the result of `text.upper()` directly.'
      ],
      tests: [
        { args: ['book'], expected: 'BOOK' },
        { args: ['the sea'], expected: 'THE SEA' },
        { args: ['Go'], expected: 'GO' }
      ]
    },
    {
      id: 'bd-py-strings-practice-explain',
      kind: 'explain',
      conceptId: 'strings-and-text',
      language: 'python',
      prompt: 'Explain why `s[0] = "B"` raises an error for `s = "book"` while `items[0] = "B"` works for `items = ["book"]`.',
      answer: 'A string is immutable, so Python does not allow changing one character in place. A list is mutable, so assigning to `items[0]` replaces that item in the same list.',
      starter: '',
      solution: '',
      hints: [
        'Use the words immutable and mutable.',
        'Say whether a list item can be replaced in the same list object.'
      ],
      rubric: [
        'Says strings are immutable',
        'Says lists are mutable',
        'Explains that list item assignment changes the list in place'
      ]
    }
  ],

  'bd-py-lists': [
    {
      id: 'bd-py-lists-practice-trace',
      kind: 'trace',
      conceptId: 'arrays-and-loops',
      language: 'python',
      prompt: 'Trace this code:\nitems = ["a", "b", "c", "d"]\nprint(items[1], items[-1])\nprint(items[1:3])\nWhat are the two printed lines?',
      answer: "Line 1: b d\nLine 2: ['b', 'c']",
      starter: '',
      solution: '',
      hints: [
        'Index 1 is the second item; index -1 is the last item.',
        'The slice `[1:3]` starts at index 1 and stops before index 3.'
      ]
    },
    {
      id: 'bd-py-lists-practice-debug',
      kind: 'debug',
      conceptId: 'arrays-and-loops',
      language: 'python',
      prompt: 'Repair `add_item(items, value)` so it appends `value` to `items` and returns the list itself. The starter stores the result of `append`.',
      starter: `def add_item(items, value):
    items = items.append(value)
    return items
`,
      solution: `def add_item(items, value):
    items.append(value)
    return items
`,
      hints: [
        '`append` changes the list in place and returns `None`.',
        'Call `items.append(value)` on its own line, then return `items`.'
      ],
      tests: [
        { args: [[1, 2], 3], expected: [1, 2, 3] },
        { args: [[], 'a'], expected: ['a'] },
        { args: [['x'], 'y'], expected: ['x', 'y'] }
      ]
    },
    {
      id: 'bd-py-lists-practice-explain',
      kind: 'explain',
      conceptId: 'arrays-and-loops',
      language: 'python',
      prompt: 'Explain the difference between `items.append(9)` and `items = items + [9]`. Which one changes the existing list object?',
      answer: '`items.append(9)` changes the existing list object in place and returns `None`. `items + [9]` makes a new list, and assigning it to `items` moves the name to that new list; other names on the old list do not see item 9.',
      starter: '',
      solution: '',
      hints: [
        'Name which operation changes the list in place.',
        'Say what `append` returns and what `+` creates.'
      ],
      rubric: [
        'Says `append` changes the existing list in place',
        'Says `append` returns `None`',
        'Says `items + [9]` creates a new list and moves the name'
      ]
    },
    {
      id: 'bd-py-lists-practice-extend',
      kind: 'extend',
      conceptId: 'arrays-and-loops',
      language: 'python',
      prompt: 'Write `every_second(items)` that returns a new list of the items at indexes 0, 2, 4, and so on.',
      starter: `def every_second(items):
    return items
`,
      solution: `def every_second(items):
    return items[::2]
`,
      hints: [
        'A slice has a start, a stop, and a step: `[start:stop:step]`.',
        'Leave start and stop empty and use a step of 2.'
      ],
      tests: [
        { args: [[1, 2, 3, 4, 5]], expected: [1, 3, 5] },
        { args: [['a', 'b', 'c']], expected: ['a', 'c'] },
        { args: [[7]], expected: [7] }
      ]
    }
  ],

  'bd-py-dicts': [
    {
      id: 'bd-py-dicts-practice-predict',
      kind: 'predict',
      conceptId: 'objects-and-maps',
      language: 'python',
      prompt: 'For `counts = {"the": 2, "sea": 1}`, what does `counts.get("shark", 0)` return?',
      options: ['0', 'None', 'It raises KeyError', '"shark"'],
      answer: 0,
      starter: '',
      solution: '',
      hints: [
        'The second argument to `get` is the default for a missing key.',
        '`get` does not raise for a missing key.'
      ]
    },
    {
      id: 'bd-py-dicts-practice-debug',
      kind: 'debug',
      conceptId: 'objects-and-maps',
      language: 'python',
      prompt: 'A word report must print counts from high to low, then alphabetical for ties. Repair `sorted_counts(counts)` so it returns `(word, count)` pairs in that order. The starter sorts only by count.',
      starter: `def sorted_counts(counts):
    return sorted(counts.items(), key=lambda item: -item[1])
`,
      solution: `def sorted_counts(counts):
    return sorted(counts.items(), key=lambda item: (-item[1], item[0]))
`,
      hints: [
        'A sort key can be a tuple checked from left to right.',
        'Use `(-count, word)` so ties fall back to word order.'
      ],
      tests: [
        { args: [{ the: 2, sea: 1 }], expected: [['the', 2], ['sea', 1]] },
        { args: [{ b: 1, a: 1 }], expected: [['a', 1], ['b', 1]] },
        { args: [{ b: 1, a: 1, c: 0 }], expected: [['a', 1], ['b', 1], ['c', 0]] }
      ]
    },
    {
      id: 'bd-py-dicts-practice-explain',
      kind: 'explain',
      conceptId: 'objects-and-maps',
      language: 'python',
      prompt: 'Explain why a word-count report should sort a dictionary\'s items instead of printing the dictionary directly, even though Python dictionaries keep insertion order.',
      answer: 'Insertion order follows the order words first appear in the input, so the same words in a different order produce a different report. Sorting the items with an explicit key, such as count high to low then word A to Z, makes the output stable for any input order.',
      starter: '',
      solution: '',
      hints: [
        'Ask what insertion order depends on when the words arrive in a different order.',
        'Stable output needs an explicit sort key, including a tie-breaker.'
      ],
      rubric: [
        'Says insertion order depends on when keys first appear',
        'Says different input order can change the output',
        'Names an explicit sort key for stable order'
      ]
    },
    {
      id: 'bd-py-dicts-practice-extend',
      kind: 'extend',
      conceptId: 'objects-and-maps',
      language: 'python',
      prompt: 'Write `most_common(words)` that returns the word with the highest count. If two words tie, return the one that comes first alphabetically. For an empty list return `None`.',
      starter: `def most_common(words):
    return None
`,
      solution: `def most_common(words):
    if not words:
        return None
    counts = {}
    for word in words:
        counts[word] = counts.get(word, 0) + 1
    ordered = sorted(counts.items(), key=lambda item: (-item[1], item[0]))
    return ordered[0][0]
`,
      hints: [
        'Count the words with a dictionary and `counts.get(word, 0) + 1`.',
        'Sort by `(-count, word)` and return the first word.',
        'Check for an empty list before sorting.'
      ],
      tests: [
        { args: [['the', 'sea', 'the', 'whale']], expected: 'the' },
        { args: [['b', 'a', 'b', 'a']], expected: 'a' },
        { args: [[]], expected: null }
      ]
    }
  ]
};
