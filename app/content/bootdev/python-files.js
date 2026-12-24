import { p, py, note, quiz, retrieval, drill, mission, dive, step } from './shared.js';

// Deeper lesson: "Python: Build It Twice" (bd-python), Stage 1.
// The chapter plan lives in src/bootdev-path.js.
export const pythonDeeper = [
  dive({
    id: 'bd-py-variables',
    number: 1,
    title: 'Variables are names on values',
    summary: 'Draw the name box and the value box. A variable does not hold the value; it points at it.',
    tags: ['Python', 'Variables', 'Types'],
    minutes: 35,
    objectives: [
      'Draw a variable as a name box with an arrow to a value box.',
      'Predict which values change when an item is appended to a list.',
      'Explain why two names can point at the same list.'
    ],
    body: [
      p('A variable in Python is a label on a value. `items = [1, 2]` makes a list in memory, then writes `items` on a sticky note on it. A second name with `other = items` creates a second sticky note on the same list. A value is changed through the list, not through the name.'),
      py(`items = [1, 2]
other = items
items.append(3)
print(items is other)
print(items)
print(other)`, 'The first line checks object identity. Compare the two lists after the append.'),
      p('Numbers and strings are immutable: you cannot change a value in place, so ``x = x + 1`` makes a new value and moves the name. Lists and dictionaries are mutable: their contents change in place, and every name on them sees the change.'),
      py(`x = 10
y = x
x = x + 1
print(x, y)
names = ['ann']
more = names
more.append('ben')
print(names)`, 'x and y hold different values; names and more point at the same list.'),
      quiz('After `a = [1]; b = a; a.append(2)`, what does `len(b)` return?', ['1', '2', '3', 'error'], 1, 'b points at the same list as a, so the append is visible through b.'),
      retrieval('Why does `b = a` not copy a list?', 'It copies the name (the reference), not the list. To copy the list, make a new list, for example with `a[:]` or `a.copy()`.', 'Think about sticky notes on one box.')
    ],
    rule: { title: 'Names point at values', text: 'A variable is a name that refers to a value. Assigning a name never copies a value. To copy a list, create a new list.' },
    trap: { title: 'Assignment copies data', text: '`b = a` does not copy. Changing a through one name changes what the other name sees. Use `a[:]` or `list(a)` when you need a separate list.' },
    see: { title: 'two names, one list', text: 'Open Trace example. Inspect `items` and `other` just before and after the append. Use the printed identity check as evidence that both names refer to the same object.' },
    ladder: ['Predict the three print lines before you run the example.', 'Replace the assignment with `other = items[:]` and predict what changes.', 'Explain the difference between a name and a value in one sentence.'],
    plan: ['Minutes 0–10: read the section and draw the two boxes for one variable.', 'Minutes 10–20: run both examples and write the output first.', 'Minutes 20–30: do the quiz and the retrieval prompt.', 'Minutes 30–35: finish the checkpoint and the problem.'],
    checkpoint: {
      prompt: 'Repair the assignment so both names refer to the same list. Print the identity check and the list you see through other after the append.',
      starter: 'items = [1, 2]\nother = items[:]\nitems.append(3)\nprint(items is other)\nprint(other)',
      expect: { kind: 'output', value: 'True\n[1, 2, 3]' },
      hints: ['The identity check asks whether the two names refer to the exact same object.', 'Assign the name items to other. Leave out the slice.'],
      solution: 'items = [1, 2]\nother = items\nitems.append(3)\nprint(items is other)\nprint(other)'
    },
    problem: 'bd-py-values',
    steps: [step('read', 'Names on values', 'Read how a name points at a value.'), step('predict', 'Predict the output', 'Predict both print lines before you run.'), step('trace', 'Follow both names', 'Step past the append and compare items and other in the heap.'), step('explain', 'Explain the name box', 'Why do items and other show the same list?'), step('debug', 'Copy instead of alias', 'Change the second name to a slice copy and explain why items is now False.')]
  }),
  dive({
    id: 'bd-py-types',
    number: 2,
    title: 'Types pick the operation',
    summary: 'The same operator does different work for different types. Know the type before you predict the result.',
    tags: ['Python', 'Types', 'Numbers'],
    minutes: 30,
    objectives: [
      'Name the type of a value with `type()`.',
      'Predict the result of `+` on numbers, strings, and lists.',
      'Avoid the silent bug in `3 + "4"` and in integer division.'
    ],
    body: [
      p('In Python a value carries its type. `+` adds two numbers, joins two strings, and joins two lists. The operation is chosen by the type of the values, not by the position in the line.'),
      py(`print(3 + 4)
print('3' + '4')
print([1] + [2])
print(type(7 // 2), 7 // 2, 7 / 2, 7 % 2)`, 'Two kinds of plus, and two kinds of division: // floors, / gives a float.'),
      p('Convert at a boundary: when text comes from a file or the keyboard, it is a string. Read it as text, validate it, then convert once with `int()` or `float()`. Keep the rest of the program in one type.'),
      note('Deep dive · what is wrong with `"4" * "2"`?', 'It is not a number at all: `*` repeats a string by an integer, and `*` cannot repeat by a string. The error message points at the type mismatch.', 'warn'),
      py(`count = 3
label = 'apples'
print(f'{count} {label}')
print('ab' * 3, [0] * 4)
print(isinstance(7, int), isinstance(True, int))`, 'f-strings put values into text; `*` repeats. `True` is an int in Python (1), a classic surprise.'),
      quiz('What does `7 / 2` return in Python 3?', ['3', '3.5', '4', '3 remainder 1'], 1, '`/` always returns a float. Use `//` for floor division.'),
      retrieval('Which function tells you the type of a value at run time?', '`type(value)` returns the class; its `. __name__` gives the name. Use `isinstance(value, int)` for checks that also accept subclasses.', 'It starts with "typ".')
    ],
    rule: { title: 'Type first, operator second', text: 'An operator does what the types of its operands say. Check the type before you predict the result.' },
    trap: { title: 'Division always gives a float', text: '`/` returns a float even for even numbers: `4 / 2` is `2.0`. Use `//` when you need a whole number, and `%` for the remainder.' },
    see: { title: 'types in the value table', text: 'Run the examples and look at the type of each result in the value panel. Note that `7 / 2` is a float and `7 // 2` is an int.' },
    ladder: ['Predict all five lines before you run the example.', 'Change `label` to a number and predict the new error.', 'Explain where a value must be converted: at the input boundary.'],
    plan: ['Minutes 0–10: read the two sections and write the four result types.', 'Minutes 10–20: run the example and compare with your answers.', 'Minutes 20–30: do the quiz, the retrieval prompt, and the checkpoint.'],
    checkpoint: { prompt: 'Print the total of the two numbers 21 and 21.', starter: 'a = 21\nb = 21\n', expect: { kind: 'output', value: '42' }, hints: ['`+` adds two numbers.', 'Print `a + b`, not `a` and `b`.'], solution: 'a = 21\nb = 21\nprint(a + b)' },
    problem: 'bd-py-arithmetic',
    steps: [step('read', 'Types and operators', 'Read how the type picks the operation.'), step('predict', 'Predict `7 / 2`', 'Whole number or float?'), step('trace', 'Values and types', 'Run the example and name the type of each printed value.'), step('quiz', 'Type check', 'Pick the type of the result.')]
  }),
  dive({
    id: 'bd-py-conditionals',
    number: 3,
    title: 'Conditionals are gates, not sets of rules',
    summary: 'Only the first true branch runs. Write the order so the first match is the one you want.',
    tags: ['Python', 'Conditionals', 'Boundaries'],
    minutes: 30,
    objectives: [
      'Predict which branch runs for a value exactly on the boundary.',
      'Order `if`/`elif` branches from the narrowest condition to the widest.',
      'Use `and`, `or`, and `not` without relying on evaluation of both sides.'
    ],
    body: [
      p('An `if`/`elif` chain is a list of gates. Python tests them from top to bottom and runs the first gate that is true. The rest of the chain is skipped, even if a later gate is also true.'),
      py(`def grade(score):
    if score >= 90:
        return 'A'
    elif score >= 80:
        return 'B'
    return 'C'

print(grade(90), grade(80), grade(79))`, 'A 90 hits the first gate. Put the first gate after `>= 80` and every A becomes a B.'),
      p('`and` and `or` stop as soon as the answer is known (short-circuit). That lets you guard a dangerous access: `if items and items[0] == 0:` never reads `items[0]` when the list is empty.'),
      py(`items = []
print(items and items[0])
items = [0, 1]
print(items and items[0])
print(len('abc') > 2 and 'long')`, 'The left side decides. An empty list is false, so the right side never runs.'),
      quiz('What does `grade(85)` return in the example?', ['A', 'B', 'C', 'A and B'], 1, '85 >= 90 is false, then 85 >= 80 is true. 85 >= 80 is the first true gate.'),
      retrieval('Why must the narrowest condition come first in an `if`/`elif` chain?', 'Because only the first true branch runs. A wide condition at the top catches every value that the narrow ones below were meant for.', 'Think about a value of 95 and a test of `>= 80` on the top line.')
    ],
    rule: { title: 'First true wins', text: 'An `if`/`elif` chain runs exactly one branch: the first one whose condition is true. Order the branches with that rule in mind.' },
    trap: { title: 'Two separate `if` lines both run', text: 'Two `if` statements with no `elif` are two independent tests. Both can run. Use `elif` when the branches are one choice.' },
    see: { title: 'the line cursor on the branch', text: 'Step through `grade(80)` in the trace and watch the cursor skip the first `if` and stop on the `elif`.' },
    ladder: ['Predict `grade(90)`, `grade(80)`, and `grade(79)`.', 'Swap the first two branches in an editor and predict the new output for 95.', 'Write a chain that returns a shipping cost of 0 at 50 or more and 5 below 50.'],
    plan: ['Minutes 0–10: read the gate idea and the example output.', 'Minutes 10–20: predict each branch for 90, 80, and 79 before running.', 'Minutes 20–30: do the quiz, retrieval, and checkpoint.'],
    checkpoint: { prompt: 'Print `big` when the number is 10 or more, otherwise `small`. The number is 10.', starter: 'n = 10\n', expect: { kind: 'output', value: 'big' }, hints: ['Use `if` and `else`.', 'The boundary 10 belongs to the `big` branch: use `>= 10`.'], solution: 'n = 10\nif n >= 10:\n    print("big")\nelse:\n    print("small")' },
    problem: 'bd-py-branch',
    steps: [step('read', 'Gates run top to bottom', 'Only the first true branch runs.'), step('predict', 'Boundary value', 'What does `grade(80)` return?'), step('trace', 'Follow the cursor', 'Step until the code stops on the second gate.'), step('quiz', 'Boundary check', 'Choose the grade for a score of 80 before you run.')]
  }),
  dive({
    id: 'bd-py-bug-hunt-branch',
    number: 12,
    title: 'Bug hunt: the boundary that falls through',
    summary: 'Find a comparison that is one side of the boundary. Predict the wrong output, then fix it.',
    tags: ['Python', 'Debugging', 'Bug hunt'],
    minutes: 30,
    objectives: [
      'Find a wrong comparison on the boundary with a single failing input.',
      'Predict the wrong output before you run the buggy program.',
      'Show that the fix passes 49, 50, and 51.'
    ],
    body: [
      p('A boundary bug hides because the code is right almost every time. The only failing input is the value exactly on the line: 50 when the rule says "50 or more".'),
      py(`def shipping(total):
    if total > 50:
        return 0
    return 5

print(shipping(50), shipping(49), shipping(51))`, 'Buggy: 50 costs 5. The rule says 50 or more is free.'),
      py(`def shipping(total):
    if total >= 50:
        return 0
    return 5

print(shipping(50), shipping(49), shipping(51))`, 'Fixed: 0, 5, 0. `>=` includes the boundary; `>` pushes it to the other branch.'),
      quiz('Which input shows that `shipping` is buggy?', ['49', '50', '51', '100'], 1, 'At exactly 50 the rule and the code disagree. The other values pass.'),
      retrieval('What are the three inputs you write first for any threshold test?', 'One below the line, the line itself, and one above it: 49, 50, and 51.', 'Think "below, on, above".')
    ],
    rule: { title: 'Test the line itself', text: 'For every threshold, test the value below, the value on the line, and the value above. The boundary is where wrong comparisons show.' },
    trap: { title: 'The fix is in the test, not the code', text: 'Changing the test so it expects 5 for 50 hides the bug. The test states the rule; the code must follow it.' },
    see: { title: 'two runs side by side', text: 'Run the buggy and the fixed program with 50. The only difference is the result of `50 > 50` versus `50 >= 50`.' },
    ladder: ['Predict the three numbers the buggy program prints.', 'Change `>` to `>=` and predict again.', 'Write the rule for choosing `>` or `>=` in one sentence.'],
    plan: ['Minutes 0–10: read the rule and predict the buggy output.', 'Minutes 10–20: fix the comparison and test 49, 50, 51.', 'Minutes 20–30: do the quiz, retrieval, and the checkpoint.'],
    checkpoint: { prompt: 'With the value 50, print `free` when it is 50 or more, else `paid`.', starter: 'total = 50\n', expect: { kind: 'output', value: 'free' }, hints: ['Use `>=` so 50 takes the free branch.', 'Print `paid` in the `else`.'], solution: 'total = 50\nif total >= 50:\n    print("free")\nelse:\n    print("paid")' },
    problem: 'bd-py-boundary',
    steps: [step('predict', 'Predict the bug', 'What does `shipping(50)` return?'), step('trace', 'Follow the boundary', 'Trace shipping(50) through each comparison.'), step('debug', 'Fix the comparison', 'Change the code so 50 is free.'), step('explain', 'Why the test passed', 'Why did the bug ship without a failing test?')]
  }),
  dive({
    id: 'bd-py-loops',
    number: 4,
    title: 'Loops visit a known set',
    summary: 'A `for` loop runs its body once per item. State the first item, the last item, and the count before you run it.',
    tags: ['Python', 'Loops', 'Iteration'],
    minutes: 35,
    objectives: [
      'Say how many times a loop body runs before you run it.',
      'Use an accumulator and initialize it to the right value.',
      'Choose `for` for a known set and `while` for an unknown count.'
    ],
    body: [
      p('`for item in items` reads one item at a time until the set is empty. The count is known up front: `len(items)`. A `while` loop repeats while a condition holds and is the better tool when you do not know the count.'),
      py(`total = 0
for n in [4, 9, 2]:
    total = total + n
print(total)`, 'Three passes: 0+4, 4+9, 9+2. The accumulator starts at 0.'),
      p('Every loop needs an invariant: a sentence that is true before and after each pass. For the sum above: "after each pass, total is the sum of the items seen so far". Write it down; it tells you which initial value is right.'),
      py(`count = 0
n = 5
while n > 0:
    count += 1
    n -= 1
print(count)`, 'The count is not known until the condition fails; a `while` loop fits.'),
      quiz('How many times does the body of `for n in [4, 9, 2]` run?', ['2', '3', '4', '5'], 1, 'One pass per item. The list has three items.'),
      retrieval('What is a loop invariant?', 'A statement that is true before the loop starts and stays true after every pass. It helps you pick the start value and prove the end value.', 'Think "true every pass".')
    ],
    rule: { title: 'Know the count', text: 'A `for` loop runs once per item. A `while` loop runs until its condition is false. Choose the one whose count you can state.' },
    trap: { title: 'Accumulator starts with the wrong value', text: 'A product loop starts at 1, not 0; a max loop starts at the first item, not 0. Test with negative numbers and with one item.' },
    see: { title: 'the accumulator column', text: 'In the trace, add a watch on `total` and watch it change once per pass. After the last pass it holds the final answer.' },
    ladder: ['Write the invariant before you run the example.', 'Predict the output of the `while` example.', 'Change the list to one item and predict again.'],
    plan: ['Minutes 0–10: read the sections and write the invariant.', 'Minutes 10–20: predict and run both examples.', 'Minutes 20–30: quiz, retrieval, and checkpoint.', 'Minutes 30–35: start the problem.'],
    checkpoint: { prompt: 'Print the sum of the numbers 1 through 5.', starter: 'total = 0\n', expect: { kind: 'output', value: '15' }, hints: ['Use `range(1, 6)` to get 1 through 5.', 'Add each number to `total`, then print after the loop.'], solution: 'total = 0\nfor n in range(1, 6):\n    total += n\nprint(total)' },
    problem: 'bd-py-sum-loop',
    steps: [step('read', 'State the count', 'Write how many passes a loop needs.'), step('predict', 'Accumulator value', 'Predict `total` after the last pass.'), step('trace', 'Watch the count', 'Step to see the loop run once per item.'), step('debug', 'Fix the loop bound', 'Change the range so every item is counted exactly once.')]
  }),
  dive({
    id: 'bd-py-functions',
    number: 5,
    title: 'Functions return one value',
    summary: 'A function is a small contract: given these inputs, return this value. Printing is not returning.',
    tags: ['Python', 'Functions', 'Return'],
    minutes: 35,
    objectives: [
      'Tell the difference between printing a value and returning it.',
      'Write a function with parameters and a return value.',
      'Explain why a function with no `return` gives `None`.'
    ],
    body: [
      p('A function takes inputs, does work, and returns a result to the line that called it. The caller can then use the result: print it, add it, pass it on. A `print` inside the function shows text on the screen, but the caller gets nothing.'),
      py(`def add(a, b):
    return a + b

result = add(2, 3)
print(result * 10)`, 'Return hands the value back. The caller multiplies it by 10.'),
      p('If a function ends without `return`, Python returns `None`. A function that sometimes returns a value and sometimes falls off the end is a bug factory: the caller gets `None` in a place where it expected a number.'),
      py(`def maybe(n):
    if n > 0:
        return n
    print('not positive')

print(maybe(3), maybe(-1))`, 'The second call prints and then returns None.'),
      quiz('What does `add(2, 3)` return?', ['5', 'None', 'It prints 5', '2 + 3'], 0, 'The function returns `a + b`, which is 5.'),
      retrieval('Why is `print` inside a function not a substitute for `return`?', 'Print sends text to the screen and returns `None`. Only `return` hands a value back to the caller so the caller can use it.', 'Ask: can the next line use the result?')
    ],
    rule: { title: 'Return the value', text: 'A function returns its result to the caller with `return`. Print only when the output itself is the goal.' },
    trap: { title: 'A function with no return gives None', text: 'Code after a missing `return` still runs, then the function returns `None`. Always end every path with a `return` (or an exception).' },
    see: { title: 'the call stack on return', text: 'Step through the trace: when `add` returns, the value 5 appears in the caller frame as the result of the call.' },
    ladder: ['Predict what `result * 10` prints.', 'Delete the `return` line in a scratch copy and predict the new error.', 'Write one sentence that explains the difference between return and print.'],
    plan: ['Minutes 0–10: read the contract idea.', 'Minutes 10–20: run both examples and explain the None.', 'Minutes 20–30: quiz, retrieval, checkpoint.', 'Minutes 30–35: the problem.'],
    checkpoint: { prompt: 'Print the result of `double(21)`, where `double` returns a number times two.', starter: 'def double(n):\n    pass\n\nprint(double(21))\n', expect: { kind: 'output', value: '42' }, hints: ['Replace `pass` with a `return` line.', 'Return `n * 2`.'], solution: 'def double(n):\n    return n * 2\n\nprint(double(21))' },
    problem: 'bd-py-double',
    steps: [step('read', 'Contract of a function', 'Inputs go in, one value comes back.'), step('predict', 'Return or print', 'Predict `result * 10`.'), step('trace', 'Return to the caller', 'Watch the return value arrive in the caller frame.'), step('debug', 'Add the return', 'Make `double` hand back its result.')]
  }),
  dive({
    id: 'bd-py-lists',
    number: 6,
    title: 'Lists are ordered and can change',
    summary: 'Index from zero, slice up to but not including the stop, and know whether a method changes the list or returns a new one.',
    tags: ['Python', 'Lists', 'Slicing'],
    minutes: 35,
    objectives: [
      'Predict the result of a slice with start and stop.',
      'Tell which list methods change the list and which return a new list.',
      'Find an item in a list and say the cost.'
    ],
    body: [
      p('A list keeps its items in order. The first item is at index 0. `items[start:stop]` is a new list from `start` up to but not including `stop`; it never copies the item at `stop`.'),
      py(`items = ['a', 'b', 'c', 'd']
print(items[1], items[-1])
print(items[1:3])
print(len(items), items[:2])`, 'Index 1 is b; index -1 is the last item. The slice stops before index 3.'),
      p('Some methods change the list in place and return `None`; others return a new list. `append`, `sort`, and `extend` change the list. `sorted(items)` and `items + [x]` return new lists. `items.append(x)` used as a value is a common bug: it gives `None`.'),
      py(`items = [3, 1, 2]
print(items.count(1), items.index(2))
items.sort()
print(items)
print(sorted(items, reverse=True))`, '`sort()` changes the list; `sorted()` returns a new list.'),
      quiz('What does `[10, 20, 30, 40][1:3]` return?', ['[10, 20]', '[20, 30]', '[20, 30, 40]', '[10, 20, 30]'], 1, 'Start at index 1 and stop before index 3: items 20 and 30.'),
      retrieval('What does a list method that sorts in place return?', '`None`. Use `sorted(items)` when you need the sorted list as a value.', 'Remember the bug with `items = items.append(x)`.')
    ],
    rule: { title: 'Stop is not included', text: 'A slice `[start:stop]` includes `start` and stops before `stop`. Say the index of the first item after the slice.' },
    trap: { title: 'A method that returns None', text: '`append`, `sort`, and `reverse` change the list and return `None`. Assigning `x = items.append(1)` sets `x` to `None`.' },
    see: { title: 'the list in the heap', text: 'In the trace, the list is one heap object. A slice makes a second list object; `append` changes the first one.' },
    ladder: ['Predict every print line.', 'Add `items.append(9)` and predict `len(items)`.', 'Explain the difference between `append` and `+ [x]`.'],
    plan: ['Minutes 0–10: read the two rules.', 'Minutes 10–20: predict and run the examples.', 'Minutes 20–30: quiz, retrieval, checkpoint.', 'Minutes 30–35: the problem.'],
    checkpoint: { prompt: 'Print the second item of the list `[5, 7, 9]`.', starter: 'items = [5, 7, 9]\n', expect: { kind: 'output', value: '7' }, hints: ['Indexes start at 0.', 'The second item is at index 1.'], solution: 'items = [5, 7, 9]\nprint(items[1])' },
    problem: 'bd-py-mid',
    steps: [step('predict', 'Slice result', 'What does `[1:3]` return?'), step('read', 'Stop is not included', 'Say the first index after the slice.'), step('trace', 'One list object', 'Watch the heap list change on append.'), step('debug', 'The None assignment', 'Fix the code that stores the result of append.')]
  }),
  dive({
    id: 'bd-py-dicts',
    number: 18,
    title: 'Dictionaries: average O(1), but an order',
    summary: 'A dictionary maps a key to a value in about one step. The order is not sorted order; sort the keys when the output must be stable.',
    tags: ['Python', 'Dictionaries', 'Big-O'],
    minutes: 35,
    objectives: [
      'Predict a lookup hit and a lookup miss with `get`.',
      'Explain why a dictionary lookup is O(1) on average.',
      'Sort the keys of a dictionary before printing a report.'
    ],
    body: [
      p('A list search compares each item: O(n). A dictionary hashes the key and jumps to the bucket: O(1) on average. That is why counting words with a dictionary is fast and counting with two nested loops is not.'),
      py(`words = 'the whale saw the sea'.split()
counts = {}
for word in words:
    counts[word] = counts.get(word, 0) + 1
print(counts['the'])
print(counts.get('shark', 0))`, '`get` with a default avoids a KeyError on a missing key.'),
      p('Python keeps insertion order, but that is not sorted order. If the report must be stable, choose the order: `sorted(counts.items(), key=lambda item: (-item[1], item[0]))` gives count high to low, then word A to Z.'),
      quiz('What is the average cost of `counts["the"]` in a dictionary with n keys?', ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'], 0, 'A hash table reaches the value in about one step, on average.'),
      retrieval('A word report must give the same output for the same text. What must you do to the dictionary before printing?', 'Sort its items with a clear key: count high to low, then word A to Z. Insertion order is not sorted order.', 'Choose the tie-breaker too.')
    ],
    rule: { title: 'Use a dictionary for lookup', text: 'Need to find a value by key many times? Use a dictionary. The cost is O(1) on average instead of O(n).' },
    trap: { title: 'Output depends on insertion order', text: 'Two runs with the same words in a different order print different lines. Sort the items before you print.' },
    see: { title: 'one bucket per word', text: 'In the trace, `counts` is one heap object with a key for each word. Its value changes on every repeat of that word.' },
    ladder: ['Predict `counts["the"]` and `counts.get("shark", 0)`.', 'Add the word "the" at the end and predict the new count.', 'Write the sort key for count high to low, then word A to Z.'],
    plan: ['Minutes 0–10: read the O(1) idea.', 'Minutes 10–20: run the example and the quiz.', 'Minutes 20–30: write the sort key and check the output.', 'Minutes 30–35: the problem.'],
    checkpoint: { prompt: 'Print the number of times `a` appears in the list of words.', starter: 'words = ["a", "b", "a"]\n', expect: { kind: 'output', value: '2' }, hints: ['Use `words.count("a")`.', 'Print the result.'], solution: 'words = ["a", "b", "a"]\nprint(words.count("a"))' },
    problem: 'bd-py-add-up',
    steps: [step('read', 'Average O(1)', 'Why a dictionary lookup is fast.'), step('predict', 'A missing key', 'What does `get` return?'), step('trace', 'Counts in the heap', 'Watch the count for the word the grow on each repeat.'), step('explain', 'Stable order', 'Why must the items be sorted before printing?'), step('debug', 'Stable report', 'Add a tie-breaker so equal counts print in word order.')]
  }),
  dive({
    id: 'bd-py-files',
    number: 24,
    title: 'Files are a boundary',
    summary: 'Open a file with an encoding, read it, and close it. When it is missing, say so instead of crashing.',
    tags: ['Python', 'Files', 'Errors'],
    minutes: 35,
    objectives: [
      'Read a text file with UTF-8 encoding using a `with` block.',
      'Handle a missing file with `FileNotFoundError`.',
      'Explain why a file is a boundary where you validate input.'
    ],
    body: [
      p('A file read crosses a boundary: the data comes from outside the program, so you cannot assume it exists or has the right shape. `with open(path, encoding="utf-8") as handle:` opens the file and closes it when the block ends, even if an error happens.'),
      py(`book_path = 'book.txt'
print('Reading:', book_path)
try:
    with open(book_path, encoding='utf-8') as handle:
        text = handle.read()
    print('words:', len(text.split()))
except FileNotFoundError:
    print(f'Book not found: {book_path}')
    print('words: 0')`, 'The missing file becomes a clear message, not a crash.'),
      p('The fixture above never creates a file. The browser runtime gives the lesson a safe way to show the missing-file path; in your own project the same code runs against real files on the computer or server.'),
      quiz('What does the `with` block do for you?', ['It counts the words', 'It closes the file when the block ends', 'It changes the encoding', 'It finds the file'], 1, '`with` closes the file on exit, including when an exception is raised.'),
      retrieval('Name the two facts you set when you open a text file, and the error you catch for a missing one.', 'The path and the encoding (`encoding="utf-8"`). A missing file raises `FileNotFoundError`.', 'One is a word that starts with "enc".')
    ],
    rule: { title: 'Open with a with block', text: 'Read text files with `with open(path, encoding="utf-8")`. The block closes the file for you.' },
    trap: { title: 'No encoding, no error on this machine', text: 'Without `encoding`, Python uses the platform default. The same file works on one computer and fails on another.' },
    see: { title: 'the missing-file path', text: 'Step the fixture to the open call. The exception appears; the next step runs inside the `except` block, not after `with`.' },
    ladder: ['Predict the two lines the fixture prints.', 'Remove the try/except and predict the traceback.', 'Write a short function `load(path)` that returns "" for a missing file.'],
    plan: ['Minutes 0–10: read the boundary idea.', 'Minutes 10–20: step the fixture and the exception.', 'Minutes 20–30: quiz, retrieval, and the checkpoint.', 'Minutes 30–35: the problem.'],
    checkpoint: { prompt: 'Print the number of words in the text `a b c`, split on spaces.', starter: 'text = "a b c"\n', expect: { kind: 'output', value: '3' }, hints: ['`split()` breaks text on spaces.', 'Print `len(text.split())`.'], solution: 'text = "a b c"\nprint(len(text.split()))' },
    problem: 'bd-py-count-lines',
    steps: [step('read', 'A boundary', 'Why a file is input you must validate.'), step('predict', 'Predict the branch', 'Does the missing file raise or take the except path?'), step('trace', 'The except path', 'Step to the exception and into except.'), step('debug', 'Read the missing file', 'Repair the file read so a missing path prints a clear message instead of crashing.')]
  }),
  dive({
    id: 'bd-py-oop-intro',
    number: 29,
    title: 'Classes hold state and behaviour',
    summary: 'A class is a blueprint. An object is one thing built from it, with its own data and its own methods.',
    tags: ['Python', 'Classes', 'Object-oriented'],
    minutes: 35,
    objectives: [
      'Create a class with `__init__`, attributes, and a method.',
      'Explain why two objects of the same class are separate.',
      'Replace a set of loose fields with one object.'
    ],
    body: [
      p('A list of loose variables works until two things need to travel together. A class groups data (attributes) and the functions that work on it (methods). `self` is the object the method belongs to.'),
      py(`class Counter:
    def __init__(self):
        self.count = 0
    def add(self, n=1):
        self.count += n

a = Counter()
b = Counter()
a.add(3)
print(a.count, b.count)`, 'Two counters, two independent counts. `a.add` changes only a.'),
      p('The class is not the object. `Counter` is the blueprint; `Counter()` builds an instance. Every `self` in a method refers to the object that received the call.'),
      quiz('What does the example print?', ['3 0', '3 3', '0 3', '3'], 0, 'a and b are two separate objects with their own count.'),
      retrieval('What is `self` inside a method?', 'The object the method was called on. `a.add(3)` runs `add` with `self` set to `a`.', 'Look at what is left of the dot.')
    ],
    rule: { title: 'State belongs to the object', text: 'Each object holds its own attributes. Methods work on `self`, the object that was called.' },
    trap: { title: 'A list attribute shared by every object', text: 'A list set on the class is shared by all objects. Create it in `__init__` so every object gets its own list.' },
    see: { title: 'two instances in the heap', text: 'Run the example and look at the value panel: `a` and `b` are two objects of class Counter, each with its own `count`.' },
    ladder: ['Predict the output of the example.', 'Call `b.add()` and predict both counts.', 'Add a `reset` method that sets `count` back to 0.'],
    plan: ['Minutes 0–10: read the blueprint idea.', 'Minutes 10–20: run the example and check the two objects.', 'Minutes 20–30: quiz, retrieval, checkpoint.', 'Minutes 30–35: the problem.'],
    checkpoint: { prompt: 'Print the sum of 3 and 4 using two variables.', starter: 'a = 3\nb = 4\n', expect: { kind: 'output', value: '7' }, hints: ['Add the two names.', 'Print `a + b`.'], solution: 'a = 3\nb = 4\nprint(a + b)' },
    problem: 'bd-py-oop-counter',
    steps: [step('read', 'Blueprint and object', 'One class, many objects.'), step('predict', 'Two counters', 'Predict the printed counts.'), step('trace', 'Two objects, two states', 'Step through both counters and compare their state.'), step('explain', 'What self means', 'Say what self refers to.'), step('quiz', 'Class or instance', 'Pick what self refers to inside a method.')]
  })
];
