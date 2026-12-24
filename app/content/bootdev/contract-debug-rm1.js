// RM1 next-chapter slice: 2.0 lesson contracts for Debugging Lab (bd-debug),
// lessons 2-6. Each entry is keyed by lesson id and merged in bootdev-path.js.
const reviewed = '2026-12-21';
const hint = (level, text, evidence) => ({ level, text, evidence });

export const debugRm1Contracts = {
  'bd-debug-error-types': {
    conceptId: 'tracing-state',
    prediction: {
      kind: 'choice',
      conceptId: 'tracing-state',
      prompt: 'Which error type does `int("x")` raise?',
      options: ['ValueError', 'TypeError', 'KeyError', 'SyntaxError'],
      answer: 0,
      explanation: 'The value is a string of the right kind but with the wrong content, so Python raises ValueError.'
    },
    traceFixtures: [{
      id: 'bd-debug-error-types-trace',
      conceptId: 'tracing-state',
      language: 'python',
      code: [
        'def parse_count(text):',
        '    try:',
        '        return int(text)',
        '    except ValueError as error:',
        '        return type(error).__name__',
        '',
        'def main():',
        '    good = parse_count("42")',
        '    bad = parse_count("nope")',
        '    zero = parse_count("0")',
        '    print(good, bad, zero)',
        '',
        'main()'
      ].join('\n'),
      expected: {
        output: '42 ValueError 0',
        minSteps: 4,
        facts: [
          'parse_count("42") returns integer 42, while "nope" returns the string ValueError',
          'the printed line 42 ValueError 0 shows the stable error type name without the variable message'
        ]
      }
    }],
    practice: [
      {
        id: 'bd-debug-error-types-practice-predict',
        kind: 'predict',
        conceptId: 'tracing-state',
        language: 'python',
        prompt: 'Which error type does `int(None)` raise?',
        options: ['ValueError', 'TypeError', 'KeyError', 'SyntaxError'],
        answer: 1,
        starter: '',
        solution: '',
        hints: ['`None` is not a string or number at all.', 'The wrong kind of value raises TypeError.']
      },
      {
        id: 'bd-debug-error-types-practice-explain',
        kind: 'explain',
        conceptId: 'tracing-state',
        language: 'python',
        prompt: 'Explain why you should read the error type before the error message, and why catching a specific type is better than a bare except.',
        answer: 'The error type names the stable category of failure, such as ValueError for bad content or TypeError for the wrong kind of value, while the message can change with the value or Python version. Reading the type first tells you which rule broke. Catching that specific type lets the program repair the case it understands and keeps unrelated bugs visible instead of hiding them in a bare except.',
        starter: '',
        solution: '',
        hints: ['Say which part of the error line stays stable.', 'Connect a broad except to hiding unrelated failures.'],
        rubric: [
          'Names the error type as the stable failure category',
          'Explains that the message carries the specific failing value',
          'Explains that catching a specific type keeps unrelated bugs visible'
        ]
      }
    ],
    hints: [
      hint(1, 'Ask whether the value has the wrong kind or the wrong content.', 'Compare `int(None)` with `int("x")` in the example.'),
      hint(2, 'A string with non-digit content raises ValueError; a non-string raises TypeError.', 'Run both values and print `type(error).__name__`.'),
      hint(3, 'Put only the conversion in `try` and catch `ValueError`; let TypeError escape.', 'The expected checkpoint output is `ValueError`.')
    ],
    misconception: 'Every failed operation raises the same error, so the message alone tells you what happened.',
    counterexample: '`int("x")` raises ValueError while `int(None)` raises TypeError; the type separates wrong content from the wrong kind of value.',
    source: { title: 'Python Tutorial: Errors and Exceptions', url: 'https://docs.python.org/3/tutorial/errors.html' },
    reviewed
  },
  'bd-debug-frames': {
    conceptId: 'tracing-state',
    prediction: {
      kind: 'choice',
      conceptId: 'tracing-state',
      prompt: 'In a traceback, which frame called which?',
      options: [
        'The later frame called the earlier frame',
        'The earlier frame called the later frame',
        'Frames are in alphabetical order',
        'Only the last frame is real'
      ],
      answer: 1,
      explanation: 'Traceback frames appear in call order, oldest first, so an earlier frame called the one below it.'
    },
    traceFixtures: [{
      id: 'bd-debug-frames-trace',
      conceptId: 'tracing-state',
      language: 'python',
      code: [
        'def level_two(value):',
        '    return value + 1',
        '',
        'def level_one(value):',
        '    return level_two(value) * 2',
        '',
        'def main():',
        '    start = 3',
        '    mid = level_one(start)',
        '    end = mid + 1',
        '    print(start, mid, end)',
        '',
        'main()'
      ].join('\n'),
      expected: {
        output: '3 8 9',
        minSteps: 4,
        facts: [
          'main passes start = 3 into level_one, which calls level_two with the same value',
          'level_two returns 4 in its own frame, level_one doubles it to mid = 8, and main prints 3 8 9'
        ]
      }
    }],
    practice: [
      {
        id: 'bd-debug-frames-practice-predict',
        kind: 'predict',
        conceptId: 'tracing-state',
        language: 'python',
        prompt: 'A traceback lists frames `main`, then `load`, then `parse`. In which frame did the failing operation run?',
        options: ['main', 'load', 'parse', 'All three at once'],
        answer: 2,
        starter: '',
        solution: '',
        hints: ['The last frame is the raise site.', 'Call order runs from the first frame to the last.']
      },
      {
        id: 'bd-debug-frames-practice-explain',
        kind: 'explain',
        conceptId: 'tracing-state',
        language: 'python',
        prompt: 'Explain how to read a traceback from caller to failing line, and why the caller can hold the bug even when the last frame raises.',
        answer: 'Traceback frames are listed in call order: the first frame started the work, and each later frame was called by the one before it. The last frame is where the exception was raised, so start there to see the failing operation, then walk upward and check what value each caller passed. A caller that passes zero, a missing key, or the wrong shape can be the real cause even though the callee is the line that raises.',
        starter: '',
        solution: '',
        hints: ['Describe the order of frames.', 'Connect the value passed by a caller to the raise in the callee.'],
        rubric: [
          'States that frames appear in caller-to-callee order',
          'Identifies the last frame as the raise site',
          'Explains that an earlier caller may have supplied the bad value'
        ]
      }
    ],
    hints: [
      hint(1, 'Find the last frame to locate where the error was raised.', 'The last frame sits closest to the exception line.'),
      hint(2, 'Read one frame up and ask what value that caller passed.', 'Compare the arguments in each frame in the example.'),
      hint(3, 'Print the frame names in order and join them with ` -> `.', 'The expected checkpoint output is `level_one -> level_two`.')
    ],
    misconception: 'The last frame of a traceback is always the only place that needs a fix.',
    counterexample: 'If `parse` raises ValueError because `load` passed an empty string, the missing guard is in `load`, even though `parse` is the last frame.',
    source: { title: 'Python Documentation: traceback module', url: 'https://docs.python.org/3/library/traceback.html' },
    reviewed
  },
  'bd-debug-logs': {
    conceptId: 'tracing-state',
    prediction: {
      kind: 'choice',
      conceptId: 'tracing-state',
      prompt: 'Which log level is the most severe?',
      options: ['DEBUG', 'INFO', 'WARNING', 'ERROR'],
      answer: 3,
      explanation: 'ERROR marks a failure that needs action. DEBUG carries the most detailed diagnostic events.'
    },
    traceFixtures: [{
      id: 'bd-debug-logs-trace',
      conceptId: 'tracing-state',
      language: 'python',
      code: [
        'def should_log(level, threshold):',
        '    if level >= threshold:',
        '        return "yes"',
        '    return "no"',
        '',
        'def main():',
        '    debug = should_log(1, 2)',
        '    info = should_log(2, 2)',
        '    error = should_log(4, 2)',
        '    print(debug, info, error)',
        '',
        'main()'
      ].join('\n'),
      expected: {
        output: 'no yes yes',
        minSteps: 4,
        facts: [
          'level 1 is below threshold 2 and returns no',
          'levels 2 and 4 are at or above threshold 2 and return yes, so the line prints no yes yes'
        ]
      }
    }],
    practice: [
      {
        id: 'bd-debug-logs-practice-predict',
        kind: 'predict',
        conceptId: 'tracing-state',
        language: 'python',
        prompt: 'A logger has threshold WARNING. Does a DEBUG message print?',
        options: ['Yes, DEBUG is always printed', 'No, DEBUG is below WARNING', 'Only when an error occurs', 'Only on the first call'],
        answer: 1,
        starter: '',
        solution: '',
        hints: ['Lower levels are more detailed and less severe.', 'A threshold keeps events at or above its severity.']
      },
      {
        id: 'bd-debug-logs-practice-explain',
        kind: 'explain',
        conceptId: 'tracing-state',
        language: 'python',
        prompt: 'Explain what log levels are for, and how a minimum threshold changes what a running service prints without changing its code.',
        answer: 'A log level describes how much attention an event needs: DEBUG for detailed diagnostics, INFO for normal milestones, WARNING for recoverable trouble, and ERROR for failures. A minimum threshold filters the stream so the service prints only events at or above that severity. The same code can show detailed DEBUG lines during an investigation and only WARNING or ERROR lines in normal operation by changing the threshold.',
        starter: '',
        solution: '',
        hints: ['Order the four levels from detailed to severe.', 'Explain that the threshold is a filter, not a code change.'],
        rubric: [
          'Names the levels in severity order',
          'Explains that a threshold filters events at or above a level',
          'States that changing the threshold does not change the emitting code'
        ]
      }
    ],
    hints: [
      hint(1, 'Order the levels from least severe to most severe.', 'DEBUG, INFO, WARNING, ERROR.'),
      hint(2, 'A threshold keeps every event whose level is at or above it.', 'Compare 50 with threshold 30 in the checkpoint.'),
      hint(3, 'Use `level >= threshold` and print ERROR when it is true.', 'The expected checkpoint output is `ERROR`.')
    ],
    misconception: 'Log levels are only labels in the text and have no effect on what gets printed.',
    counterexample: 'With threshold WARNING, an INFO event is filtered out while an ERROR event prints, using the same emit function.',
    source: { title: 'Python Documentation: Logging HOWTO', url: 'https://docs.python.org/3/howto/logging.html' },
    reviewed
  },
  'bd-debug-structured-logs': {
    conceptId: 'tracing-state',
    prediction: {
      kind: 'choice',
      conceptId: 'tracing-state',
      prompt: 'Why are `key=value` log fields easier to search than prose?',
      options: [
        'They are always shorter',
        'Each field has a stable name a tool can match',
        'They remove the need for levels',
        'They sort themselves automatically'
      ],
      answer: 1,
      explanation: 'A stable field name lets a tool search `ms` or `user` directly instead of parsing a sentence.'
    },
    traceFixtures: [{
      id: 'bd-debug-structured-logs-trace',
      conceptId: 'tracing-state',
      language: 'python',
      code: [
        'def format_fields(fields):',
        '    parts = []',
        '    for key in sorted(fields):',
        '        parts.append(f"{key}={fields[key]}")',
        '    return " ".join(parts)',
        '',
        'def main():',
        '    event = "request"',
        '    first = format_fields({"user": 7, "ms": 12})',
        '    second = format_fields({"ms": 3})',
        '    print(event, first)',
        '    print(event, second)',
        '',
        'main()'
      ].join('\n'),
      expected: {
        output: 'request ms=12 user=7\nrequest ms=3',
        minSteps: 4,
        facts: [
          'sorted(fields) visits ms before user, so the first line prints request ms=12 user=7',
          'the second event has only the ms field and prints request ms=3'
        ]
      }
    }],
    practice: [
      {
        id: 'bd-debug-structured-logs-practice-predict',
        kind: 'predict',
        conceptId: 'tracing-state',
        language: 'python',
        prompt: 'Which log line is easiest for a tool to query for a slow request?',
        options: [
          'the request took a while',
          'slow request maybe 40',
          'ERROR request ms=40 user=7',
          'request /missing failed at 12'
        ],
        answer: 2,
        starter: '',
        solution: '',
        hints: ['Look for a stable event name and named fields.', 'A field such as `ms=40` can be searched by name.']
      },
      {
        id: 'bd-debug-structured-logs-practice-explain',
        kind: 'explain',
        conceptId: 'tracing-state',
        language: 'python',
        prompt: 'Explain what a structured log line contains and why sorting field keys makes events easier to compare.',
        answer: 'A structured log line has a stable event name and named fields such as user=7, ms=12, and path=/books, so each value can be queried by field name instead of parsing prose. Sorting the keys gives every event the same field order. Two lines for the same event then differ only in values, which makes them easy to compare by eye or with a diff.',
        starter: '',
        solution: '',
        hints: ['Name the event and fields as separate parts.', 'Connect stable key order to comparing two lines.'],
        rubric: [
          'Names the event plus key=value fields',
          'Explains that field names make values searchable',
          'Explains that sorted keys make lines comparable'
        ]
      }
    ],
    hints: [
      hint(1, 'Use `sorted(fields)` so keys always print in the same order.', 'Dictionary insertion order is not the contract; the sorted key order is.'),
      hint(2, 'Format each field as `key=value` and join the fields with one space.', 'The example builds a list of parts and joins them.'),
      hint(3, 'Loop over sorted keys and print `ms=12 user=7` for the checkpoint.', 'The expected checkpoint output is `ms=12 user=7`.')
    ],
    misconception: 'A dictionary always prints its keys in the order you expect, so sorting fields is unnecessary.',
    counterexample: 'Two requests built with different insertion orders print different field orders unless the code sorts keys; sorting makes both lines `ms=12 user=7`.',
    source: { title: 'The Twelve-Factor App: Logs', url: 'https://12factor.net/logs' },
    reviewed
  },
  'bd-debug-assertions': {
    conceptId: 'tracing-state',
    prediction: {
      kind: 'choice',
      conceptId: 'tracing-state',
      prompt: 'Which exception does a failed `assert` raise?',
      options: ['ValueError', 'AssertionError', 'TypeError', 'RuntimeError'],
      answer: 1,
      explanation: 'A failed assert raises AssertionError with the optional message from the assert.'
    },
    traceFixtures: [{
      id: 'bd-debug-assertions-trace',
      conceptId: 'tracing-state',
      language: 'python',
      code: [
        'def require_positive(value):',
        '    assert value > 0',
        '    return value + 1',
        '',
        'def main():',
        '    first = require_positive(2)',
        '    second = require_positive(4)',
        '    total = first + second',
        '    print(first, second, total)',
        '',
        'main()'
      ].join('\n'),
      expected: {
        output: '3 5 8',
        minSteps: 4,
        facts: [
          'both 2 and 4 satisfy the assertion value > 0 inside require_positive',
          'the calls return first = 3 and second = 5, and total prints 8 as 3 5 8'
        ]
      }
    }],
    practice: [
      {
        id: 'bd-debug-assertions-practice-predict',
        kind: 'predict',
        conceptId: 'tracing-state',
        language: 'python',
        prompt: 'What happens when `assert count > 0` runs with `count = 0`?',
        options: [
          'It prints a warning and continues',
          'It raises AssertionError',
          'It sets count to 1',
          'It returns False to the caller'
        ],
        answer: 1,
        starter: '',
        solution: '',
        hints: ['An assertion either passes silently or raises.', 'The exception type matches the keyword `assert`.']
      },
      {
        id: 'bd-debug-assertions-practice-explain',
        kind: 'explain',
        conceptId: 'tracing-state',
        language: 'python',
        prompt: 'Explain the difference between using an assertion and validating user input with an explicit `if` and `raise`.',
        answer: 'An assertion states an internal invariant that the program believes must always be true, such as a count being positive inside a helper that only receives positive counts. When it fails, that signals a bug in the calling logic. User input is different because bad values are expected and must be handled with an explicit if and a clear error, especially because Python removes assert statements when run with -O, so required validation must never live in an assert.',
        starter: '',
        solution: '',
        hints: ['One guards a broken promise inside the program.', 'The other handles a normal bad value from outside.'],
        rubric: [
          'States that an assertion checks an internal invariant',
          'Explains that user input needs explicit validation with a clear error',
          'Mentions that assert is removed under -O so required checks cannot rely on it'
        ]
      }
    ],
    hints: [
      hint(1, 'An assertion passes when the condition is true and raises when it is false.', 'Check `count > 0` for counts 2, 0, and -1.'),
      hint(2, 'Put the assertion in a `try` block when you want to handle its failure.', 'Catch `AssertionError` to print the rejected message.'),
      hint(3, 'Use the failing checkpoint count 0 to print `rejected`.', 'The expected checkpoint output is `rejected`.')
    ],
    misconception: 'Assertions are the right tool for validating every user input and request field.',
    counterexample: 'A zero count from a form is a normal bad input and needs an explicit if with a clear error; assert disappears under `python -O`.',
    source: { title: 'Python Documentation: The assert statement', url: 'https://docs.python.org/3/reference/simple_stmts.html#the-assert-statement' },
    reviewed
  }
};
