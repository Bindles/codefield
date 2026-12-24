import { p, py, note, quiz, retrieval, dive, step } from './shared.js';

// RM1 next-chapter lessons for "Python: Build It Twice" (bd-python).
export const pythonRm1Lessons = [
  dive({
    id: 'bd-py-scope',
    number: 7,
    title: 'Scope: local names stay inside the call',
    summary: 'A parameter and any name first assigned in a function are local to that call. Return a value to hand a change back to the caller.',
    language: 'python',
    level: 'beginner',
    minutes: 30,
    tags: ['Python', 'Functions', 'Scope'],
    objectives: [
      'Explain why assigning to a parameter does not change the caller value.',
      'Name the local names created by a function call.',
      'Use a return value to hand a new value back to the caller.'
    ],
    body: [
      p('Every function call gets its own local namespace. A parameter such as `count` is a local name inside `bump`. Assigning `count = count + 1` moves that local name to a new integer. The caller still has its own name pointing at the original integer.'),
      py(`def bump(count):
    count = count + 1
    return count

total = 5
print(bump(total))
print(total)`, 'The helper returns 6, but total in the caller stays 5. The return value is the bridge between the two scopes.', { runnable: true }),
      p('Python decides a name is local when the function assigns to it anywhere in the body. Reading a name that is only assigned in another function is an error. A function can read a surrounding name, but rebinding it locally never changes the outer name unless the function returns the value and the caller assigns it.'),
      note('Deep dive · Parameters are local names', 'A parameter is a local variable filled by the call. Rebinding it changes only the local name. Mutating a list through a parameter is different: the list object itself changes, so the caller sees that mutation.'),
      quiz('After `total = 5; result = bump(total)`, what does `print(total)` show in the example?', ['6', '5', 'None', 'It raises NameError'], 1, 'The assignment inside bump changes the local parameter only. The caller total is still 5.'),
      retrieval('What happens to a name that a function assigns to, and how do you send its new value back?', 'The name is local to that call and disappears when the call returns. Return the value, then assign it in the caller if the caller needs it.', 'Think about the two boxes: one in the caller and one in the call.')
    ],
    rule: { title: 'Each call has its own local names', text: 'Parameters and names assigned inside a function belong to that call. Reassigning one does not change the caller. Return the value you want the caller to keep.' },
    trap: { title: 'Thinking `count += 1` edits the caller', text: 'For an integer or string, `count += 1` rebinds the local parameter to a new value. The caller name still points at the old value. Use the returned value.' },
    see: { title: 'two frames, two names', text: 'Open the trace and step into `bump`. The stack shows a frame for `main` and a frame for `bump`. `count` lives in the top frame; `total` stays in the lower frame with value 5.' },
    ladder: ['Predict both print lines before you run the example.', 'Change `total = 5` to `total = 10` and predict the two lines.', 'Write a helper that returns a doubled value without rebinding the caller name.'],
    plan: ['Minutes 0–10: read how a call gets its own local names.', 'Minutes 10–20: run the example and watch both frames in the trace.', 'Minutes 20–30: quiz, retrieval, checkpoint.'],
    checkpoint: { prompt: 'Print the helper result and the caller total: 3 on the first line and 2 on the second.', language: 'python', starter: 'def bump(count):\n    count = count + 1\n    return count\n\ntotal = 2\nprint(bump(total))\n', expect: { kind: 'output', value: '3\n2' }, hints: ['The helper already returns 3.', 'Print `total` after the call to show the caller value did not change.'], solution: 'def bump(count):\n    count = count + 1\n    return count\n\ntotal = 2\nprint(bump(total))\nprint(total)' },
    problem: 'bd-py-scope-local',
    steps: [step('read', 'Local names', 'Parameters and assignments live in the call.'), step('predict', 'Caller value', 'Predict what total prints after bump(total).'), step('trace', 'Two stack frames', 'Step into bump and compare count with total.'), step('quiz', 'Scope check', 'Pick the caller value after the helper returns.')]
  }),
  dive({
    id: 'bd-py-early-return',
    number: 8,
    title: 'Early returns keep branches flat',
    summary: 'Check the invalid or special cases first and return at once. The main path stays unindented and every case still returns a value.',
    language: 'python',
    level: 'beginner',
    minutes: 30,
    tags: ['Python', 'Control Flow', 'Returns'],
    objectives: [
      'Write a guard clause that returns before the main path runs.',
      'Explain why an early return removes a level of indentation.',
      'Make sure every path through a function returns a value.'
    ],
    body: [
      p('A guard clause checks a special case at the top of a function and returns at once. The rest of the function is then free to handle only the normal case. This keeps the happy path at one indentation level and makes the rule of the function easy to scan.'),
      py(`def shipping(total):
    if total < 0:
        return 0
    if total >= 50:
        return 0
    return 5

print(shipping(-1), shipping(50), shipping(49))`, 'The two guards handle the special cases. The last line is the only normal path and returns 5.', { runnable: true }),
      p('An early return stops the whole function, not just the current `if`. Put the most surprising or invalid case first. If the normal path is the last statement, add an explicit `return` there too: a branch without a return hands back `None`, which is easy to miss.'),
      note('Deep dive · a guard shows the contract', 'A guard clause turns an assumption into code. `if total < 0: return 0` says negative totals are not charged shipping. A reader sees that rule before reading the normal calculation.'),
      quiz('What happens after `return "banned"` runs inside `access_level`?', ['The function returns that value immediately', 'The next if still runs', 'The caller loop stops', 'Python raises an error'], 0, 'A return ends the function call at once and hands the value to the caller.'),
      retrieval('Why put the invalid case at the top of a function with an early return?', 'It handles the special case once and lets the normal path stay flat. Later code can assume the invalid case is gone, and the missing-return trap is easier to see.', 'Think about nesting and the shape of the happy path.')
    ],
    rule: { title: 'Handle special cases first', text: 'Return early for invalid or special inputs. Keep the normal path last and give it an explicit return so no path falls through to None.' },
    trap: { title: 'A branch with no return', text: 'If an early guard returns but the normal path has no return, the function hands back None. Add a final return or make the last branch return its value.' },
    see: { title: 'the cursor leaves the function', text: 'In the trace, call `access_level(20, True)` and step until it hits the first guard. The cursor jumps straight to the caller; later lines never run.' },
    ladder: ['Predict the three outputs of shipping before running.', 'Rewrite a nested if/else version as guard clauses.', 'Add a guard for an empty list and keep the normal path flat.'],
    plan: ['Minutes 0–10: read how guards flatten a function.', 'Minutes 10–20: run the example and trace the early return.', 'Minutes 20–30: quiz, retrieval, checkpoint.'],
    checkpoint: { prompt: 'Fix the helper so it prints `negative` for -1 and `ok` for 2, with no None on the second line.', language: 'python', starter: 'def label(n):\n    if n < 0:\n        return "negative"\n\nprint(label(-1))\nprint(label(2))\n', expect: { kind: 'output', value: 'negative\nok' }, hints: ['The normal path currently falls through and returns None.', 'Add `return "ok"` after the guard.'], solution: 'def label(n):\n    if n < 0:\n        return "negative"\n    return "ok"\n\nprint(label(-1))\nprint(label(2))' },
    problem: 'bd-py-guard-clauses',
    steps: [step('read', 'Guard clauses', 'Special cases return first.'), step('predict', 'Three inputs', 'Predict the output for -1, 50, and 49.'), step('trace', 'Leave at the guard', 'Watch the cursor return at the first guard.'), step('quiz', 'After return', 'Pick what happens after an early return runs.')]
  })
];
