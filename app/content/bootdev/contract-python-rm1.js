// Boot.dev Path 2.0 lesson contracts for the RM1 next-chapter Python lessons.
const hint = (level, text, evidence) => ({ level, text, evidence });
const reviewed = '2026-12-21';

export const pythonRm1Contracts = {
  'bd-py-scope': {
    conceptId: 'functions-and-scope',
    prediction: {
      kind: 'choice',
      conceptId: 'functions-and-scope',
      prompt: 'After `def bump(count): count = count + 1; return count`, what does `total` print after `total = 5; result = bump(total)`?',
      options: ['6', '5', 'None', 'It raises NameError'],
      answer: 1,
      explanation: 'The parameter count is local to bump. Rebinding it changes only the local name; the caller total stays 5, and result receives the returned 6.'
    },
    traceFixtures: [{
      id: 'bd-py-scope-trace',
      conceptId: 'functions-and-scope',
      language: 'python',
      code: 'def bump(count):\n    count = count + 1\n    return count\n\ndef main():\n    total = 5\n    bumped = bump(total)\n    print(bumped)\n    print(total)\n\nmain()\n',
      expected: {
        output: '6\n5',
        minSteps: 4,
        facts: [
          'bump receives 5 in its local parameter count, changes that local name to 6, and returns 6',
          'the caller total remains 5 because the assignment inside bump never rebinds the caller name'
        ]
      }
    }],
    practice: [
      {
        id: 'bd-py-scope-practice-predict',
        kind: 'predict',
        conceptId: 'functions-and-scope',
        language: 'python',
        prompt: 'A helper runs `count = count + 1` and returns the new count. After `total = 5; result = bump(total)`, which value does `total` still hold?',
        options: ['5', '6', 'None', 'It is undefined'],
        answer: 0,
        starter: '',
        solution: '',
        hints: ['The assignment changes the local parameter, not the caller name.', 'The returned value goes into result; total is untouched.']
      },
      {
        id: 'bd-py-scope-practice-explain',
        kind: 'explain',
        conceptId: 'functions-and-scope',
        language: 'python',
        prompt: 'Explain why rebinding a parameter inside a function does not change the caller value, and how a return value can still pass the new value back.',
        answer: 'A function call has its own local namespace, and a parameter is a local name filled by the call. Assigning to it moves only that local name. The caller keeps its own name and value; the function sends the new value back with return, and the caller must assign it if it wants to keep it.',
        starter: '',
        solution: '',
        hints: ['Name the local name created by the parameter.', 'Connect the return value to an assignment in the caller.'],
        rubric: [
          'States that parameters and assigned names are local to the call',
          'Explains that rebinding a local name does not change the caller value',
          'Explains that a return value hands a value back to the caller'
        ]
      }
    ],
    hints: [
      hint(1, 'Ask which call owns the name count when bump runs.', 'Look at the parameter list `def bump(count)` and the caller name `total`.'),
      hint(2, 'The helper returns a new value; the caller only sees it if the caller assigns it.', '`print(bump(total))` prints 6, while `print(total)` still prints 5.'),
      hint(3, 'Print the returned value first, then print total after the call.', 'The expected checkpoint output is `3` followed by `2`.')
    ],
    misconception: 'Assigning to a parameter inside a function updates the variable the caller passed.',
    counterexample: 'With `total = 5; result = bump(total)` where bump increments its parameter, result is 6 but total stays 5.',
    source: { title: 'Python Execution Model: Binding of names', url: 'https://docs.python.org/3/reference/executionmodel.html#binding-of-names' },
    reviewed
  },
  'bd-py-early-return': {
    conceptId: 'python-control-flow',
    prediction: {
      kind: 'choice',
      conceptId: 'python-control-flow',
      prompt: 'When a guard clause runs `return "banned"`, what happens next in the function?',
      options: ['The rest of the function is skipped', 'Only the current if block is skipped', 'The next guard also runs', 'Python raises an error'],
      answer: 0,
      explanation: 'A return ends the function call immediately and hands the value to the caller. No later guard or normal-path line runs.'
    },
    traceFixtures: [{
      id: 'bd-py-early-return-trace',
      conceptId: 'python-control-flow',
      language: 'python',
      code: 'def access_level(age, banned):\n    if banned:\n        return "banned"\n    if age < 18:\n        return "minor"\n    return "adult"\n\ndef main():\n    first = access_level(20, True)\n    second = access_level(15, False)\n    third = access_level(18, False)\n    print(first)\n    print(second)\n    print(third)\n\nmain()\n',
      expected: {
        output: 'banned\nminor\nadult',
        minSteps: 4,
        facts: [
          'the banned guard returns banned for age 20 before the age check runs',
          'age 15 returns minor at the second guard, and age 18 reaches the final adult return'
        ]
      }
    }],
    practice: [
      {
        id: 'bd-py-early-return-practice-predict',
        kind: 'predict',
        conceptId: 'python-control-flow',
        language: 'python',
        prompt: 'A function returns "banned" at its first guard when banned is true, returns "minor" when age < 18, and returns "adult" last. What does it return for age 16 and banned true?',
        options: ['banned', 'minor', 'adult', 'None'],
        answer: 0,
        starter: '',
        solution: '',
        hints: ['The banned guard runs before the age guard.', 'A return stops the function at once.'],
      },
      {
        id: 'bd-py-early-return-practice-explain',
        kind: 'explain',
        conceptId: 'python-control-flow',
        language: 'python',
        prompt: 'Explain how guard clauses keep a function flat, and why the normal path still needs an explicit return.',
        answer: 'A guard checks a special or invalid case at the top and returns immediately, so the normal path does not sit inside an else block. Only one level of indentation is needed. The normal path still needs its own return because a branch that ends without a return hands back None, which is easy to miss.',
        starter: '',
        solution: '',
        hints: ['Mention how an early return avoids a nested else.', 'Name what a function returns when it falls off the end.'],
        rubric: [
          'Explains that a guard returns immediately for a special case',
          'Connects early returns to a lower nesting level for the normal path',
          'Explains that a missing return gives None'
        ]
      }
    ],
    hints: [
      hint(1, 'Check the banned input before the age input.', 'If banned is true, the function should return before it reads age.'),
      hint(2, 'A guard uses `return`, so later lines cannot overwrite its answer.', 'For age 20 with banned true, the first guard should return "banned".'),
      hint(3, 'Add the missing final return so the normal path does not fall through to None.', 'The checkpoint expects `negative` and then `ok`, one per line.')
    ],
    misconception: 'A return inside an if block only leaves that if block and the function keeps running.',
    counterexample: 'In `if banned: return "banned"`, the call ends immediately; the later age check and final return never execute.',
    source: { title: 'Python Tutorial: Defining Functions', url: 'https://docs.python.org/3/tutorial/controlflow.html#defining-functions' },
    reviewed
  }
};
