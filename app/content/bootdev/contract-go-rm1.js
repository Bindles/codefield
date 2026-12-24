// Boot.dev Path 2.0 lesson contracts for the RM1 next chapter of bd-go.
// Five Go lessons: types, variables, functions, and control flow.
const hint = (level, text, evidence) => ({ level, text, evidence });
const reviewed = '2026-12-21';

export const goRm1Contracts = {
  'bd-go-variables': {
    conceptId: 'go-types-and-errors',
    prediction: {
      kind: 'choice',
      conceptId: 'go-types-and-errors',
      prompt: 'Where is the short declaration `name := "ledger"` allowed in Go?',
      options: ['Inside a function only', 'At package level only', 'Everywhere in a program', 'Only inside a struct'],
      answer: 0,
      explanation: 'The short form `:=` declares a local name and infers its type, so it is allowed only inside a function. Package-level names use `var` with a type.'
    },
    traceFixtures: [{
      id: 'bd-go-variables-trace',
      conceptId: 'go-types-and-errors',
      language: 'go',
      code: [
        'package main',
        '',
        'import "fmt"',
        '',
        'func main() {',
        '    count := 0',
        '    count = 4',
        '    label := count + 3',
        '    total := label * 2',
        '    fmt.Println(count, label, total)',
        '}'
      ].join('\n'),
      expected: {
        output: '4 7 14',
        minSteps: 6,
        facts: [
          'count starts at 0, then the assignment changes it to 4',
          'label becomes count + 3 = 7 and total becomes label * 2 = 14 before the print'
        ]
      }
    }],
    practice: [
      {
        id: 'bd-go-variables-practice-predict',
        kind: 'predict',
        conceptId: 'go-types-and-errors',
        language: 'go',
        prompt: 'What does this Go program print?\npackage main\nimport "fmt"\nfunc main() {\n    rows := 2\n    rows = 5\n    fmt.Println(rows)\n}',
        options: ['2', '5', '7', 'A compile error'],
        answer: 1,
        starter: '',
        solution: '',
        hints: ['`rows = 5` is a later assignment, not a new declaration.', 'The print reads the current value of rows.']
      },
      {
        id: 'bd-go-variables-practice-explain',
        kind: 'explain',
        conceptId: 'go-types-and-errors',
        language: 'go',
        prompt: 'Explain the difference between `var total int = 3` and `total := 3`, and say where each form can appear.',
        answer: '`var total int = 3` writes the type explicitly and can appear at package level or inside a function. `total := 3` infers the int type from the value and is allowed only inside a function, where it declares a new local name.',
        starter: '',
        solution: '',
        hints: ['One spells out the type; the other reads it from the right side.', 'Package-level declarations cannot use the short form.'],
        rubric: ['States that `var` writes the type and `:=` infers it', 'States that `:=` works only inside a function while `var` works at package level']
      }
    ],
    hints: [
      hint(1, 'Check whether the declaration uses `var` or `:=`.', '`var rows int = 3` names the type; `rows := 3` infers it from the value.'),
      hint(2, 'The short form only lives inside a function.', 'A package-level declaration needs `var` because there is no enclosing function block.'),
      hint(3, 'Use `:=` for the first local value and `=` for later assignments.', '`count := 0` declares count as an int; `count = 4` changes the same int.')
    ],
    misconception: 'Thinking `:=` creates a new name that can hold a different type later.',
    counterexample: 'After `count := 0`, writing `count = "four"` fails to compile because count is already an int; the type is fixed at the declaration.',
    source: { title: 'Go Tour: Short variable declarations', url: 'https://go.dev/tour/basics/10' },
    reviewed
  },
  'bd-go-functions': {
    conceptId: 'go-types-and-errors',
    prediction: {
      kind: 'choice',
      conceptId: 'go-types-and-errors',
      prompt: 'What does `total := add(2, 5)` store when `func add(a, b int) int { return a + b }` is called?',
      options: ['The function itself', '7', 'The text "add(2, 5)"', 'Nothing; the function returns no value'],
      answer: 1,
      explanation: 'Calling add evaluates the return expression 2 + 5, so the call becomes 7 and total receives that value.'
    },
    traceFixtures: [{
      id: 'bd-go-functions-trace',
      conceptId: 'go-types-and-errors',
      language: 'go',
      code: [
        'package main',
        '',
        'import "fmt"',
        '',
        'func double(value int) int {',
        '    doubled := value * 2',
        '    return doubled',
        '}',
        '',
        'func main() {',
        '    base := 4',
        '    result := double(base)',
        '    bonus := result + 1',
        '    fmt.Println(base, result, bonus)',
        '}'
      ].join('\n'),
      expected: {
        output: '4 8 9',
        minSteps: 6,
        facts: [
          'base is 4 and double receives a copy as value, then computes doubled = 8',
          'the call returns 8 into result, and bonus becomes 8 + 1 = 9'
        ]
      }
    }],
    practice: [
      {
        id: 'bd-go-functions-practice-predict',
        kind: 'predict',
        conceptId: 'go-types-and-errors',
        language: 'go',
        prompt: 'What does this Go program print?\npackage main\nimport "fmt"\nfunc square(n int) int {\n    return n * n\n}\nfunc main() {\n    fmt.Println(square(4))\n}',
        options: ['4', '8', '16', 'A compile error'],
        answer: 2,
        starter: '',
        solution: '',
        hints: ['The call square(4) becomes the returned value.', '4 * 4 is 16.']
      },
      {
        id: 'bd-go-functions-practice-explain',
        kind: 'explain',
        conceptId: 'go-types-and-errors',
        language: 'go',
        prompt: 'Explain why a Go function with a return type must return a value even if it prints the answer inside the function.',
        answer: 'The return type is part of the function contract: the caller uses the call as an expression and needs a value of that type. Printing only writes text to output, so the caller would still receive nothing and the compiler rejects a path that ends without a return.',
        starter: '',
        solution: '',
        hints: ['Think about what the call expression evaluates to at the call site.', 'Printing writes to the output stream; returning hands a value to the caller.'],
        rubric: ['Distinguishes printing output from returning a value to the caller', 'Explains that the declared return type requires a return on every path']
      }
    ],
    hints: [
      hint(1, 'Look at the return type after the parameter list.', '`func add(a, b int) int` promises an int back to the caller.'),
      hint(2, 'A call is an expression: `add(2, 5)` is replaced by its result.', 'Inside the function, `return a + b` sends 7 back to main.'),
      hint(3, 'Follow the values from the call to the print.', 'base is 4, double copies it as value, returns 8 into result, and bonus adds 1 to get 9.')
    ],
    misconception: 'Thinking a print inside a function is the same as returning a value.',
    counterexample: 'A function that only runs `fmt.Println(a + b)` and has return type int does not compile; the caller gets no value to assign or print.',
    source: { title: 'A Tour of Go: Functions', url: 'https://go.dev/tour/basics/4' },
    reviewed
  },
  'bd-go-if': {
    conceptId: 'go-types-and-errors',
    prediction: {
      kind: 'choice',
      conceptId: 'go-types-and-errors',
      prompt: 'Which condition sends score 60 to the pass branch when the rule is "60 or more"?',
      options: ['score > 60', 'score >= 60', 'score < 60', 'score == 60'],
      answer: 1,
      explanation: 'The `>=` operator includes the boundary value, so score 60 makes the condition true. `>` would skip 60 and send it to the retry branch.'
    },
    traceFixtures: [{
      id: 'bd-go-if-trace',
      conceptId: 'go-types-and-errors',
      language: 'go',
      code: [
        'package main',
        '',
        'import "fmt"',
        '',
        'func main() {',
        '    score := 72',
        '    status := 0',
        '    if score >= 60 {',
        '        status = 1',
        '    }',
        '    fmt.Println(score, status)',
        '}'
      ].join('\n'),
      expected: {
        output: '72 1',
        minSteps: 5,
        facts: [
          'score is 72 and starts above the 60 threshold',
          'the true branch runs and changes status from 0 to 1 before the print'
        ]
      }
    }],
    practice: [
      {
        id: 'bd-go-if-practice-predict',
        kind: 'predict',
        conceptId: 'go-types-and-errors',
        language: 'go',
        prompt: 'What does this Go program print?\npackage main\nimport "fmt"\nfunc main() {\n    score := 60\n    if score > 60 {\n        fmt.Println("pass")\n    } else {\n        fmt.Println("retry")\n    }\n}',
        options: ['pass', 'retry', '60', 'Nothing'],
        answer: 1,
        starter: '',
        solution: '',
        hints: ['`>` does not include 60.', 'The condition is false, so the else branch runs.']
      },
      {
        id: 'bd-go-if-practice-explain',
        kind: 'explain',
        conceptId: 'go-types-and-errors',
        language: 'go',
        prompt: 'Explain why an early return on a failed check keeps a Go function easier to read than wrapping the success path in an else block.',
        answer: 'The failed case leaves the function immediately, so the rest of the function only handles the success path at one indentation level. The reader sees the guard first and then the normal flow, with no nested else block to track.',
        starter: '',
        solution: '',
        hints: ['Count the indentation levels after the check.', 'Say where the failure path ends and where the success path starts.'],
        rubric: ['Names the early return on the failed check', 'Explains that the success path stays flat without an else wrapper']
      }
    ],
    hints: [
      hint(1, 'Check whether the boundary 60 belongs to the pass side.', '`>= 60` includes 60; `> 60` leaves 60 out.'),
      hint(2, 'Read the condition with the example value in place.', 'For score 72, `72 >= 60` is true, so the if block runs.'),
      hint(3, 'The true branch assigns `status = 1`, then the print reads both names.', 'After the branch, score is 72 and status is 1.')
    ],
    misconception: 'Thinking `>` and `>=` are interchangeable when a specification says "or more".',
    counterexample: 'With `score > 60`, score 60 prints retry even though the rule says 60 or more passes. `score >= 60` sends 60 to pass.',
    source: { title: 'A Tour of Go: If with a short statement', url: 'https://go.dev/tour/flowcontrol/6' },
    reviewed
  },
  'bd-go-for': {
    conceptId: 'go-types-and-errors',
    prediction: {
      kind: 'choice',
      conceptId: 'go-types-and-errors',
      prompt: 'Which values does the body see in `for value := 1; value <= 3; value++`?',
      options: ['1, 2, 3', '1, 2', '1, 2, 3, 4', '4'],
      answer: 0,
      explanation: 'The condition is checked before each pass. After value 3 the step makes value 4, the condition `value <= 3` becomes false, and the loop ends.'
    },
    traceFixtures: [{
      id: 'bd-go-for-trace',
      conceptId: 'go-types-and-errors',
      language: 'go',
      code: [
        'package main',
        '',
        'import "fmt"',
        '',
        'func main() {',
        '    total := 0',
        '    for value := 1; value <= 3; value++ {',
        '        total += value',
        '    }',
        '    result := total + 1',
        '    fmt.Println(total, result)',
        '}'
      ].join('\n'),
      expected: {
        output: '6 7',
        minSteps: 7,
        facts: [
          'total starts at 0 and the loop adds 1, 2, and 3 to reach 6',
          'the loop stops when value is 4, and result adds 1 to total to become 7'
        ]
      }
    }],
    practice: [
      {
        id: 'bd-go-for-practice-predict',
        kind: 'predict',
        conceptId: 'go-types-and-errors',
        language: 'go',
        prompt: 'What does this Go program print?\npackage main\nimport "fmt"\nfunc main() {\n    total := 0\n    for value := 1; value < 3; value++ {\n        total += value\n    }\n    fmt.Println(total)\n}',
        options: ['3', '6', '5', '0'],
        answer: 0,
        starter: '',
        solution: '',
        hints: ['`value < 3` stops before 3.', 'The body sees 1 and 2, so 1 + 2 is 3.']
      },
      {
        id: 'bd-go-for-practice-explain',
        kind: 'explain',
        conceptId: 'go-types-and-errors',
        language: 'go',
        prompt: 'Explain the order in which the three parts of a Go `for` clause run, and when the loop stops.',
        answer: 'The initialiser runs once before the first check. The condition runs before each pass: if false, the loop stops; if true, the body runs and then the step runs. After the step, the condition is checked again.',
        starter: '',
        solution: '',
        hints: ['There are three parts separated by semicolons.', 'The condition is the gate at the start of every pass.'],
        rubric: ['Names initialiser, condition, and step', 'Explains that the condition is checked before each pass and stops the loop when false']
      }
    ],
    hints: [
      hint(1, 'Write the values of value and total on each pass.', 'Start: value 1, total 0; after the pass total becomes 1, then value advances.'),
      hint(2, 'The condition is checked before adding, not after.', 'When value becomes 4, `4 <= 3` is false, so 4 is never added.'),
      hint(3, 'The final line adds one more to the loop total.', 'The loop adds 1 + 2 + 3 = 6, and result is total + 1 = 7.')
    ],
    misconception: 'Thinking the condition is checked after the body, so the stopping value is included.',
    counterexample: 'In `for value := 1; value <= 3; value++`, value 4 fails the check before the body, so the total is 6, not 10.',
    source: { title: 'A Tour of Go: For', url: 'https://go.dev/tour/flowcontrol/1' },
    reviewed
  },
  'bd-go-switch': {
    conceptId: 'go-types-and-errors',
    prediction: {
      kind: 'choice',
      conceptId: 'go-types-and-errors',
      prompt: 'What happens after a matching case body ends in a Go `switch` with no `fallthrough`?',
      options: ['The next case also runs', 'The switch ends', 'The program exits', 'The default case runs'],
      answer: 1,
      explanation: 'Go does not fall through between cases. After the first matching case runs, control leaves the switch unless the case explicitly uses `fallthrough`.'
    },
    traceFixtures: [{
      id: 'bd-go-switch-trace',
      conceptId: 'go-types-and-errors',
      language: 'go',
      code: [
        'package main',
        '',
        'import "fmt"',
        '',
        'func main() {',
        '    day := 3',
        '    kind := 0',
        '    switch day {',
        '    case 1, 2, 3, 4, 5:',
        '        kind = 1',
        '    default:',
        '        kind = 2',
        '    }',
        '    fmt.Println(day, kind)',
        '}'
      ].join('\n'),
      expected: {
        output: '3 1',
        minSteps: 5,
        facts: [
          'day is 3, so the first case list 1 through 5 matches it',
          'kind starts at 0 and becomes 1 in the matched case; default does not run'
        ]
      }
    }],
    practice: [
      {
        id: 'bd-go-switch-practice-predict',
        kind: 'predict',
        conceptId: 'go-types-and-errors',
        language: 'go',
        prompt: 'What does this Go program print?\npackage main\nimport "fmt"\nfunc main() {\n    day := 7\n    switch day {\n    case 6:\n        fmt.Println("saturday")\n    case 6, 7:\n        fmt.Println("weekend")\n    default:\n        fmt.Println("weekday")\n    }\n}',
        options: ['saturday', 'weekend', 'weekday', 'Nothing'],
        answer: 1,
        starter: '',
        solution: '',
        hints: ['Case 6 does not match day 7.', 'The second case lists both 6 and 7.']
      },
      {
        id: 'bd-go-switch-practice-explain',
        kind: 'explain',
        conceptId: 'go-types-and-errors',
        language: 'go',
        prompt: 'Explain why a Go `switch` needs a `default` case when some values have no explicit case, and what happens without one.',
        answer: 'A switch with no matching case runs nothing at all. Adding `default` handles every value that missed the earlier cases, so an unexpected input takes a known path instead of silently doing nothing.',
        starter: '',
        solution: '',
        hints: ['Think about a value that matches no case list.', 'Without `default`, no branch body runs.'],
        rubric: ['States that no case match means no branch runs when default is absent', 'Explains that default catches all remaining values']
      }
    ],
    hints: [
      hint(1, 'Compare the switched value with each case list in order.', 'day 3 appears in the first case list `1, 2, 3, 4, 5`.'),
      hint(2, 'Only the first matching case runs.', 'Once `case 1, 2, 3, 4, 5` matches, the default case is skipped.'),
      hint(3, 'The matching case assigns kind = 1, and the print reads day and kind.', 'After the switch, day is 3 and kind is 1.')
    ],
    misconception: 'Thinking a Go switch falls through to later cases by default.',
    counterexample: 'A switch with `case 6: print("saturday")` followed by `case 6, 7: print("weekend")` prints only saturday for day 6, because Go stops after the first match.',
    source: { title: 'A Tour of Go: Switch', url: 'https://go.dev/tour/flowcontrol/9' },
    reviewed
  }
};
