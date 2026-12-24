// Extra non-write practice items for Python lessons, group B (files and classes).
// Contract: export one object keyed by lessonId. Each value is an array of
// practice items with the same shape as practice-python-a.js:
//   {id, kind, conceptId, language, prompt, starter, solution, hints, ...}
// predict: options + answer index. trace/explain: answer text (explain also has
// a rubric array). debug/extend: language 'python', differing starter/solution,
// and 1-3 tests {args, expected} that the solution passes and starter fails.
export const practicePythonB = {
  'bd-py-files': [
    {
      id: 'bd-py-files-practice-debug',
      kind: 'debug',
      conceptId: 'files-and-errors',
      language: 'python',
      prompt: 'Repair `load_text(path)` so a missing file returns `None` instead of crashing. Keep `encoding="utf-8"`.',
      starter: 'def load_text(path):\n    with open(path, encoding="utf-8") as handle:\n        return handle.read()\n',
      solution: 'def load_text(path):\n    try:\n        with open(path, encoding="utf-8") as handle:\n            return handle.read()\n    except FileNotFoundError:\n        return None\n',
      hints: [
        'The lesson wraps the open call in `try` and catches only `FileNotFoundError`.',
        'Return `None` inside the `except FileNotFoundError` branch.'
      ],
      tests: [
        { args: ['__codefield_missing_book__.txt'], expected: null }
      ]
    },
    {
      id: 'bd-py-files-practice-extend',
      kind: 'extend',
      conceptId: 'files-and-errors',
      language: 'python',
      prompt: 'BookBot prints `words: 0` when `load` returns `None`. Write `count_words(text)` that returns 0 for `None` and the number of split words otherwise.',
      starter: 'def count_words(text):\n    return len(text.split())\n',
      solution: 'def count_words(text):\n    if text is None:\n        return 0\n    return len(text.split())\n',
      hints: [
        'Check for `None` before calling `.split()`.',
        'An empty string also has zero split words.'
      ],
      tests: [
        { args: [null], expected: 0 },
        { args: ['the whale'], expected: 2 },
        { args: [''], expected: 0 }
      ]
    }
  ],
  'bd-py-files-missing': [
    {
      id: 'bd-py-files-missing-practice-trace',
      kind: 'trace',
      conceptId: 'files-and-errors',
      language: 'python',
      prompt: 'Trace `load("missing-book.txt")` when the `except FileNotFoundError` branch returns `None`. What does `text` hold, and what does `print(text is None)` show?',
      answer: '`text` holds `None`, so `print(text is None)` prints `True`. The caller can check for `None` and print a clear missing-file message.',
      starter: '',
      solution: '',
      hints: [
        'The open call raises `FileNotFoundError`, so control jumps to the `except` line.',
        '`None` is the value returned when the file is missing.'
      ]
    }
  ],
  'bd-py-oop-intro': [
    {
      id: 'bd-py-oop-intro-practice-trace',
      kind: 'trace',
      conceptId: 'python-classes-and-objects',
      language: 'python',
      prompt: 'Trace `a = Counter(); a.add(2); b = a; b.add(4)`. What does `print(a.count, b.count)` show, and why?',
      answer: '`6 6`. `b = a` copies the reference to the same `Counter` object, so both names see one `count` attribute after the two adds.',
      starter: '',
      solution: '',
      hints: [
        '`b = a` does not build a second Counter object.',
        '`a.add(2)` makes the shared count 2, then `b.add(4)` adds 4 to that same attribute.'
      ]
    },
    {
      id: 'bd-py-oop-intro-practice-explain',
      kind: 'explain',
      conceptId: 'python-classes-and-objects',
      language: 'python',
      prompt: 'Explain the difference between the class `Counter` and an instance such as `a = Counter()`, and say what `self` means inside `add`.',
      answer: '`Counter` is the blueprint that defines the attributes and methods. `a = Counter()` builds one object from that blueprint with its own `count`. Inside `add`, `self` is the object that received the method call, so `self.count` reads and writes that object\'s attribute.',
      starter: '',
      solution: '',
      hints: [
        'One is the definition; the other is a value built from it.',
        '`self` is whatever sits to the left of the dot when the method runs.'
      ],
      rubric: [
        'Separates the class blueprint from an instance object',
        'Explains that each instance has its own attributes',
        'Explains that self refers to the object that received the call'
      ]
    }
  ],
  'bd-py-classes': [
    {
      id: 'bd-py-classes-practice-debug',
      kind: 'debug',
      conceptId: 'python-classes-and-objects',
      language: 'python',
      prompt: 'BookBot\'s `top()` breaks equal counts with `(-count, word)`. Repair `top_words(counts)` so higher counts come first and equal counts sort A to Z.',
      starter: 'def top_words(counts):\n    return sorted(counts.items(), key=lambda item: -item[1])\n',
      solution: 'def top_words(counts):\n    return sorted(counts.items(), key=lambda item: (-item[1], item[0]))\n',
      hints: [
        'A key that only uses the negative count keeps equal counts in insertion order.',
        'Return a tuple from the key: first `-item[1]`, then `item[0]` for the tie-breaker.'
      ],
      tests: [
        { args: [{ the: 2, sea: 2 }], expected: [['sea', 2], ['the', 2]] },
        { args: [{ a: 1, b: 3 }], expected: [['b', 3], ['a', 1]] },
        { args: [{ whale: 1, and: 1, sea: 1 }], expected: [['and', 1], ['sea', 1], ['whale', 1]] }
      ]
    }
  ]
};
