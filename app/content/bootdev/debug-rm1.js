import { p, py, note, quiz, retrieval, dive, step } from './shared.js';

// RM1 next-chapter slice for "Debugging Lab" (bd-debug): reading errors, stack
// traces, and logs without panic. Chapter 0 lessons 2-6.
export const debugRm1Lessons = [
  dive({
    id: 'bd-debug-error-types',
    number: 2,
    title: 'Error types name the failure',
    summary: 'The type says what kind of failure happened. Read the type before the message so you know which rule broke.',
    language: 'python',
    level: 'beginner',
    minutes: 30,
    tags: ['Debugging', 'Errors', 'Exception types'],
    objectives: [
      'Name the Python error type for a failed conversion, lookup, or index.',
      'Tell the error type from the error message in a traceback.',
      'Catch one specific error instead of every exception.'
    ],
    body: [
      p('Every raised error has a type and a message. The type is the category: `ValueError` means a value had the wrong content, `TypeError` means a value had the wrong kind, `KeyError` means a dictionary key was missing, and `IndexError` means a list position was outside its bounds. The message tells you which value failed.'),
      py(`def parse_count(text):
    return int(text)

for raw in ["42", "x", ""]:
    try:
        print(raw, "->", parse_count(raw))
    except ValueError as error:
        print(raw, "->", type(error).__name__)`, 'The valid text prints an integer. Both bad inputs raise ValueError, and the except block prints only the stable error type name.', { runnable: true }),
      p('Catch the narrowest type you can handle. `except ValueError` handles bad text and lets unrelated bugs surface. A bare `except:` also catches `KeyboardInterrupt` and programming mistakes, which hides the real cause.'),
      note('Deep dive · type first, message second', 'The message can change between Python versions or locales; the type is stable. Say the type out loud first, then point at the value in the message.'),
      quiz('Which error type does `int("x")` raise?', ['TypeError', 'ValueError', 'KeyError', 'SyntaxError'], 1, 'The value is a string (the right kind) with the wrong content, so Python raises ValueError.'),
      retrieval('What does the error type tell you that the message does not?', 'The type names the category of failure and stays stable. The message names the specific value or operation that failed.', 'One is the kind; the other is the detail.')
    ],
    rule: { title: 'Read the type, then the value', text: 'The error type names the kind of failure. The message names the value that failed. Catch one specific type and let other failures surface.' },
    trap: { title: 'Catching every error', text: 'A bare `except:` catches `KeyError`, `ValueError`, and your own typos in the same block. Catch the specific type you know how to repair.' },
    see: { title: 'run the failing value in a try block', text: 'Run the bad input inside `try` and print `type(error).__name__`. The value panel shows the message; the printed name shows the stable type.' },
    ladder: ['Predict the type for `int("x")`, `10 / 0`, and `{}["k"]`.', 'Change one input in the example to add a third failing case.', 'Rewrite the handler to catch only ValueError and say what still escapes.'],
    plan: ['Minutes 0–10: read the error types and the example.', 'Minutes 10–20: predict each type and run the example.', 'Minutes 20–30: quiz, retrieval, checkpoint.'],
    checkpoint: {
      prompt: 'Print `ValueError` by catching the error from `int("x")`.',
      language: 'python',
      starter: 'text = "x"\n',
      expect: { kind: 'output', value: 'ValueError' },
      hints: ['Put `int(text)` in a `try` block.', 'Print `type(error).__name__` in the except block.'],
      solution: 'text = "x"\ntry:\n    int(text)\nexcept ValueError as error:\n    print(type(error).__name__)'
    },
    problem: 'bd-debug-error-name',
    steps: [
      step('read', 'Type and message', 'What each part of an error line tells you.'),
      step('predict', 'Predict the type', 'Choose the error type before running the failing input.'),
      step('trace', 'Catch one type', 'Follow the value into int() and watch ValueError print.'),
      step('quiz', 'Name the failure', 'Pick the type for a bad string conversion.')
    ]
  }),
  dive({
    id: 'bd-debug-frames',
    number: 3,
    title: 'Read the call stack, not just the line',
    summary: 'Frames show the route to the failure: who called whom, in order. Find the first frame that passed bad data.',
    language: 'python',
    level: 'beginner',
    minutes: 30,
    tags: ['Debugging', 'Traceback', 'Call stack'],
    objectives: [
      'List the frames of a traceback in call order.',
      'Name the caller and the failing callee from a frame list.',
      'Decide whether the bug is in the failing line or in the data passed to it.'
    ],
    body: [
      p('A traceback is a stack printed at the moment of the raise. Each frame names a function and a line. The earlier frame called the later frame. The last frame is where the operation failed, but the cause can sit higher up in the caller.'),
      py(`import traceback

def level_one():
    level_two()

def level_two():
    raise RuntimeError("stop")

try:
    level_one()
except RuntimeError as error:
    frames = traceback.extract_tb(error.__traceback__)[-2:]
    print([frame.name for frame in frames])`, 'The last two frames are level_one and level_two: level_one called level_two, where the error was raised.', { runnable: true }),
      p('Read frames from caller to callee. Ask two questions at every step: what value did this frame receive, and what did it pass on? The failing line is often correct; it simply received an impossible value from its caller.'),
      note('Deep dive · frames are the call stack at raise time', 'The first frame is where the program started, or where the traceback was captured. The last frame is the raise site. A missing guard in the caller is still the bug even if the callee raises.'),
      quiz('In a traceback, which frame called which?', ['The later frame called the earlier frame', 'The earlier frame called the later frame', 'Frames are in alphabetical order', 'Only the last frame is real'], 1, 'Frames appear in call order, oldest first, so an earlier frame called the one below it.'),
      retrieval('How do you tell a caller from the failing line in a traceback?', 'The caller is an earlier frame that passed a value or made the call. The failing line is the last frame, where the exception was raised.', 'Read the frames top to bottom in call order.')
    ],
    rule: { title: 'Frames show the route', text: 'Read the frames in call order. The last frame is where the error appeared; an earlier frame often supplied the bad input.' },
    trap: { title: 'Patching only the last line', text: 'Adding a guard in the callee can hide the caller bug and return a misleading value. Fix the caller that passed bad data, and keep the callee check if it is part of the contract.' },
    see: { title: 'print the frame names', text: 'Catch the error, extract `error.__traceback__`, and print each frame name in order. The names match the call path of the program.' },
    ladder: ['Write the call path for `level_one -> level_two`.', 'Add a third function and predict the frame order.', 'Point to the frame that supplied the bad value when the callee raises.'],
    plan: ['Minutes 0–10: read how frames are ordered.', 'Minutes 10–20: run the example and name each frame.', 'Minutes 20–30: quiz, retrieval, checkpoint.'],
    checkpoint: {
      prompt: 'Given the two traceback lines, print `level_one -> level_two`.',
      language: 'python',
      starter: 'lines = [\'File "app.py", line 5, in level_one\', \'File "app.py", line 2, in level_two\']\n',
      expect: { kind: 'output', value: 'level_one -> level_two' },
      hints: ['The function name follows ` in `.', 'Collect the names and join them with `" -> "`.'],
      solution: 'lines = [\'File "app.py", line 5, in level_one\', \'File "app.py", line 2, in level_two\']\nnames = [line.rsplit(" in ", 1)[1] for line in lines]\nprint(" -> ".join(names))'
    },
    problem: 'bd-debug-call-path',
    steps: [
      step('read', 'Call order', 'Why earlier frames call later frames.'),
      step('predict', 'Where is the bug', 'Decide whether the failing line or its caller holds the bug.'),
      step('trace', 'Walk the frames', 'Read each frame name and the value it hands on.'),
      step('quiz', 'Caller or callee', 'Pick which frame called the other.')
    ]
  }),
  dive({
    id: 'bd-debug-logs',
    number: 4,
    title: 'Logs record events with a level',
    summary: 'A log line is an event plus a level. The level lets you keep useful events and ignore noise without changing the code.',
    language: 'python',
    level: 'beginner',
    minutes: 30,
    tags: ['Debugging', 'Logging', 'Levels'],
    objectives: [
      'Order DEBUG, INFO, WARNING, and ERROR by severity.',
      'Filter log events by a minimum level.',
      'Choose a level that matches what the operator should do.'
    ],
    body: [
      p('A log records something that happened. The level says how much attention it needs: `DEBUG` for detail you need while investigating, `INFO` for normal milestones, `WARNING` for something recoverable, and `ERROR` for a failure. A threshold decides which levels are printed.'),
      py(`levels = {"DEBUG": 1, "INFO": 2, "WARNING": 3, "ERROR": 4}

def emit(events, minimum):
    for level, message in events:
        if levels[level] >= levels[minimum]:
            print(level, message)

emit([("DEBUG", "cache lookup"), ("INFO", "signed in"), ("WARNING", "retry 1"), ("ERROR", "payment failed")], "WARNING")`, 'The threshold WARNING hides DEBUG and INFO and prints the retry warning and the payment error.', { runnable: true }),
      p('A good level answers "who needs to act?". The payment failure is an error because the user did not get what they asked for. A retry that succeeds is a warning because it recovered. Normal requests stay at info, and per-field details stay at debug.'),
      note('Deep dive · levels are a filter, not a decoration', 'The message and the level are separate fields. Keep the level stable when you turn detail up or down; filtering by level should not change what the event means.'),
      quiz('Which level is the most severe?', ['DEBUG', 'INFO', 'WARNING', 'ERROR'], 3, 'ERROR marks a failure that needs action. DEBUG is the most detailed level.'),
      retrieval('What does a minimum log level do?', 'It prints only events at or above that severity. Events below the threshold are dropped without changing the code that emits them.', 'Think of a filter that keeps the top of the order.')
    ],
    rule: { title: 'Event plus level', text: 'Every log line names an event and a level. The level says who must act; a threshold filters the stream.' },
    trap: { title: 'Using ERROR for normal events', text: 'If every event is an error, the stream stops being an alarm. Reserve ERROR for failures and WARNING for recoverable trouble.' },
    see: { title: 'change the threshold', text: 'Run the same events at DEBUG and at WARNING. The code does not change; only the printed lines change, which shows that levels are a filter.' },
    ladder: ['Order DEBUG, INFO, WARNING, ERROR from least to most severe.', 'Predict which lines print at threshold INFO.', 'Assign a level to a failed login and a successful retry.'],
    plan: ['Minutes 0–10: read the four levels.', 'Minutes 10–20: run the example and change the threshold.', 'Minutes 20–30: quiz, retrieval, checkpoint.'],
    checkpoint: {
      prompt: 'Print `ERROR` when level 50 is at least threshold 30, otherwise print `INFO`.',
      language: 'python',
      starter: 'level = 50\nthreshold = 30\n',
      expect: { kind: 'output', value: 'ERROR' },
      hints: ['Use a comparison: `level >= threshold`.', 'Choose the string with a conditional expression or an if.'],
      solution: 'level = 50\nthreshold = 30\nprint("ERROR" if level >= threshold else "INFO")'
    },
    problem: 'bd-debug-log-level',
    steps: [
      step('read', 'Levels and thresholds', 'What each level means and how a filter works.'),
      step('predict', 'Which lines print', 'Predict the output at threshold WARNING.'),
      step('trace', 'Filter the stream', 'Compare each event level with the threshold.'),
      step('quiz', 'Pick the level', 'Choose the level for a failure that needs action.')
    ]
  }),
  dive({
    id: 'bd-debug-structured-logs',
    number: 5,
    title: 'Structured logs keep fields searchable',
    summary: '`key=value` fields beat prose. You can filter, sort, and compare fields without guessing where the value sits in a sentence.',
    language: 'python',
    level: 'beginner',
    minutes: 30,
    tags: ['Debugging', 'Logging', 'Structured logs'],
    objectives: [
      'Name the fields of a structured log event.',
      'Print fields in a stable key order.',
      'Extract one field from a log line without fragile word counts.'
    ],
    body: [
      p('A structured log line carries fields: an event name plus named values such as `user=7`, `ms=12`, and `path=/books`. The order of fields in a dictionary is not a contract; the key names are. A stable sorted order makes lines easy to compare.'),
      py(`def log_event(level, event, **fields):
    parts = [f"{key}={fields[key]}" for key in sorted(fields)]
    print(" ".join([level, event] + parts))

log_event("INFO", "request", user=7, ms=12, path="/books")
log_event("ERROR", "request", user=7, ms=40, path="/missing")`, 'Both lines put fields in sorted key order: ms, path, user. The event and values stay separate and easy to read.', { runnable: true }),
      p('Structured logs let a tool search one field, such as every event with `ms` above 20. Prose like "the request took a while" needs a human to guess what the number was. One event per line, one `key=value` per field, and stable quoting keep it parseable.'),
      note('Deep dive · event name first, fields after', 'The event name (`request`, `payment_failed`) names the kind of thing that happened. Fields carry the values for that event. Do not put changing values in the event name or grouping breaks.'),
      quiz('Why are `key=value` fields easier to search than prose?', ['They are shorter', 'Each field has a stable name a tool can match', 'They remove the need for levels', 'They always sort alphabetically'], 1, 'A stable key lets you query `ms` directly instead of parsing a sentence.'),
      retrieval('What makes one log line structured?', 'It has a fixed event name and named fields such as `key=value`, so each value can be searched without parsing prose.', 'Look for names attached to values.')
    ],
    rule: { title: 'Fields with stable names', text: 'A structured log keeps an event name and named fields. Sort fields for stable output and query by field name, not by word position.' },
    trap: { title: 'Splitting by spaces', text: 'A value such as a quoted message can contain spaces. Split only on the field boundary you wrote, or parse a real format instead of guessing.' },
    see: { title: 'sort the keys', text: 'Print the same event with fields in two orders using sorted keys. The output is identical, so the code can search a field by name.' },
    ladder: ['Write the fields for a failed request with user and ms.', 'Predict the sorted order of `user`, `ms`, and `path`.', 'Extract one field from a log line in your head.'],
    plan: ['Minutes 0–10: read the event and field shapes.', 'Minutes 10–20: run the example and sort the keys yourself.', 'Minutes 20–30: quiz, retrieval, checkpoint.'],
    checkpoint: {
      prompt: 'Print the fields of `{"user": 7, "ms": 12}` in sorted key order as `ms=12 user=7`.',
      language: 'python',
      starter: 'fields = {"user": 7, "ms": 12}\n',
      expect: { kind: 'output', value: 'ms=12 user=7' },
      hints: ['Loop over `sorted(fields)` to visit keys in order.', 'Build `key=value` strings and join them with one space.'],
      solution: 'fields = {"user": 7, "ms": 12}\nprint(" ".join(f"{key}={fields[key]}" for key in sorted(fields)))'
    },
    problem: 'bd-debug-log-field',
    steps: [
      step('read', 'Events and fields', 'How structured logs separate names from values.'),
      step('predict', 'Sorted output', 'Predict the field order after sorting keys.'),
      step('trace', 'Build a log line', 'Follow each field into a key=value pair.'),
      step('quiz', 'Why fields', 'Pick why a stable field name helps a search.')
    ]
  }),
  dive({
    id: 'bd-debug-assertions',
    number: 6,
    title: 'Assertions catch impossible states early',
    summary: 'An assertion states a condition the code believes is always true. When it fails, stop near the cause instead of letting bad data travel.',
    language: 'python',
    level: 'beginner',
    minutes: 30,
    tags: ['Debugging', 'Assertions', 'Invariants'],
    objectives: [
      'Write an assertion for an invariant that must hold.',
      'Explain why an assertion fails with AssertionError.',
      'Tell an assertion apart from input validation the user can trigger.'
    ],
    body: [
      p('An assertion checks a condition the program believes cannot be false at that point. `assert count > 0` raises `AssertionError` immediately when the belief is wrong. The failure points at the broken invariant, close to where the bad state appeared.'),
      py(`def average(total, count):
    assert count > 0, "count must be positive"
    return total / count

print(average(10, 2))
for count in [0, -1]:
    try:
        average(10, count)
    except AssertionError:
        print("rejected", count)`, 'The valid call prints 5.0. Both invalid counts stop at the assertion and print the rejected counts.', { runnable: true }),
      p('Use assertions for bugs and internal invariants, not for user input. A blank name from a form is a normal case to validate with an `if` and a clear error. A negative count inside a function that promised to receive only positive counts is an impossible state: an assertion makes the broken promise loud.'),
      note('Deep dive · assert is removed with -O', 'Python removes `assert` statements when it runs with `-O`. Never put required side effects or security checks in an assert; use an explicit `if` and `raise` for checks that must always run.'),
      quiz('Which exception does a failed `assert` raise?', ['ValueError', 'AssertionError', 'TypeError', 'RuntimeError'], 1, 'A failed assert raises AssertionError with the optional message.'),
      retrieval('When should a check be an assertion instead of input validation?', 'Use an assertion for an internal condition that must always be true. Validate user or file input explicitly with an `if` and a clear error.', 'One is a broken promise inside the program; the other is a normal bad input.')
    ],
    rule: { title: 'Assert the invariant', text: 'An assertion names a condition that must never be false. Put it near the step that relies on it so bad state stops early.' },
    trap: { title: 'Assertions for user input', text: 'A user can type an empty name or zero count. Validate that input with an explicit check; an assertion is for bugs in the program logic and disappears under `-O`.' },
    see: { title: 'watch the state at the assert', text: 'Step through the failing call in the trace and read the value in the assertion. The frame stops before the bad value reaches the next calculation.' },
    ladder: ['Predict whether `assert 0 > 0` passes or fails.', 'Add an assertion for a non-empty list before `items[0]`.', 'Rewrite a user-input check as an if and raise, not an assert.'],
    plan: ['Minutes 0–10: read what an assertion promises.', 'Minutes 10–20: run the example and inspect the rejected counts.', 'Minutes 20–30: quiz, retrieval, checkpoint.'],
    checkpoint: {
      prompt: 'With count 0, print `rejected` when the assertion `count > 0` fails.',
      language: 'python',
      starter: 'count = 0\n',
      expect: { kind: 'output', value: 'rejected' },
      hints: ['Place `assert count > 0` inside a try block.', 'Catch AssertionError and print the word rejected.'],
      solution: 'count = 0\ntry:\n    assert count > 0\n    print("passed")\nexcept AssertionError:\n    print("rejected")'
    },
    problem: 'bd-debug-assert-check',
    steps: [
      step('read', 'Invariants and assert', 'What an assertion states and when it fails.'),
      step('predict', 'Will it pass', 'Predict which counts pass the assertion.'),
      step('trace', 'Stop at the broken state', 'Watch the assertion reject zero and negative counts.'),
      step('quiz', 'Assert or validate', 'Choose the right tool for user input versus a broken invariant.')
    ]
  })
];
