import { p, go, note, quiz, retrieval, dive, step } from './shared.js';

// Next chapter for "Go: Build It Properly" (bd-go): types, variables,
// functions, and control flow. These five lessons extend the shipped Go slice.
export const goRm1Lessons = [
  dive({
    id: 'bd-go-variables',
    number: 2,
    title: 'Variables and types are declared together',
    summary: 'In Go a variable always has a type. Use `var` for a typed zero value, or `:=` inside a function when the value already tells the type.',
    language: 'go',
    level: 'beginner',
    minutes: 30,
    tags: ['Go', 'Variables', 'Types'],
    objectives: [
      'Declare a Go variable with `var` and with `:=`.',
      'Explain why a package-level name cannot use `:=`.',
      'Predict the type of a value declared from a literal or an expression.'
    ],
    body: [
      p('Every Go variable has one fixed type. `var rows int = 3` writes the type out. Inside a function, `name := "ledger"` declares a name and lets the compiler infer its type from the value on the right. Once declared, the type never changes.'),
      go(`package main

import "fmt"

func main() {
    var rows int = 3
    name := "ledger"
    active := true
    fmt.Println(rows, name, active)
}`, 'Prints: 3 ledger true. `rows` names an int; `name` is a string; `active` is a bool.', { label: 'Go' }),
      p('The short form `:=` is only allowed inside a function, because it both declares the name and infers the type. At package level the type must be explicit. A later assignment uses `=` and must keep the same type.'),
      note('Deep dive · zero value first', '`var total int` already has the value 0 before you assign anything. The type is part of the declaration, so Go never has an untyped name waiting to be filled in.'),
      quiz('Where is the short declaration `:=` allowed in Go?', ['Inside a function only', 'At package level only', 'Everywhere in a program', 'Only inside a struct'], 0, '`:=` declares a local name inside a function. Package-level variables need `var` with a type.'),
      retrieval('How do `var rows int = 3` and `rows := 3` differ?', 'Both declare an int named rows with value 3. `var` writes the type and works anywhere; `:=` infers the type and works only inside a function.', 'One spells the type, the other reads it from the value.')
    ],
    rule: { title: 'One name, one type', text: 'A Go variable is declared with a type and keeps that type. Use `var` when the type matters or the name is at package level; use `:=` for a typed local value.' },
    trap: { title: 'Redeclaring with := in the same scope', text: '`count := 1` followed by `count := 2` in the same block does not change the value; it is a compile error. Use `=` for a later assignment.' },
    see: { title: 'the declared values in the trace', text: 'Step through the example and read each name after its declaration: rows is 3, name is ledger, and active is true. The type on each value comes from its literal.' },
    ladder: ['Predict the print line before you run the example.', 'Change `rows` to a string and say why the print still works.', 'Rewrite the three declarations with explicit `var` types.' ],
    plan: ['Minutes 0–10: read `var` and `:=` rules.', 'Minutes 10–20: predict and run the example.', 'Minutes 20–30: quiz, retrieval, checkpoint.'],
    checkpoint: { prompt: 'Declare an int `rows` with value 4 and print it.', language: 'python', starter: 'rows = None\n', expect: { kind: 'output', value: '4' }, hints: ['Set rows to the integer 4.', 'Print the name.'], solution: 'rows = 4\nprint(rows)' },
    problem: 'bd-go-declare-sum',
    steps: [step('read', 'Declare with a type', 'How `var` and `:=` name a value.'), step('predict', 'What does it print?', 'Predict the values of rows, name, and active.'), step('trace', 'Values after declaration', 'Read each declared name in order.'), step('quiz', 'Where `:=` works', 'Pick the scope where the short form is allowed.')]
  }),
  dive({
    id: 'bd-go-functions',
    number: 3,
    title: 'Functions return values to the caller',
    summary: 'A Go function names its parameter types and its return type. The caller receives the returned value as an expression.',
    language: 'go',
    level: 'beginner',
    minutes: 30,
    tags: ['Go', 'Functions', 'Return'],
    objectives: [
      'Write a Go function with typed parameters and a return type.',
      'Explain what the caller receives from a return statement.',
      'Predict the value of an expression that calls a function.'
    ],
    body: [
      p('A Go function declaration lists the parameter names, their types, and the return type: `func add(a, b int) int`. The return statement sends one value back to the caller, and the call itself becomes that value in the expression.'),
      go(`package main

import "fmt"

func add(a, b int) int {
    return a + b
}

func main() {
    total := add(2, 5)
    fmt.Println(total)
}`, 'Prints: 7. `add(2, 5)` is replaced by its returned value before `total` is assigned.', { label: 'Go' }),
      p('Parameters are copies of the arguments. Inside the function, `a` and `b` are local names. When the function returns, those names disappear and only the returned value reaches the caller.'),
      note('Deep dive · no print, no return', 'A function that prints its answer and never returns gives the caller nothing. Go will not compile the call if the function promises a return value and reaches the end without one.'),
      quiz('What does `total := add(2, 5)` store when `add` returns `a + b`?', ['The function itself', '7', 'The text "add(2, 5)"', 'Nothing'], 1, 'The call returns 2 + 5, so total receives 7.'),
      retrieval('What are the two jobs of a Go function signature?', 'It names the parameter types and the return type, so the compiler and caller know what goes in and what comes back.', 'One side is inputs, the other is output.')
    ],
    rule: { title: 'Return hands a value back', text: 'A function declares its return type and uses `return` to send one value to the caller. The call expression evaluates to that value.' },
    trap: { title: 'Forgetting the return statement', text: 'A function with a return type must return on every path. Printing inside the function does not satisfy the compiler or give the caller a value.' },
    see: { title: 'the call and its result', text: 'Step into `add(2, 5)`: the arguments are copied to a and b, the return expression is 7, and control jumps back to main with 7 as the value of the call.' },
    ladder: ['Predict the print output before running.', 'Call `add(0, 9)` and predict total.', 'Add a second function `double(n int) int` and call it from main.' ],
    plan: ['Minutes 0–10: read the function signature.', 'Minutes 10–20: trace the call and return.', 'Minutes 20–30: quiz, retrieval, checkpoint.'],
    checkpoint: { prompt: 'Write a function `twice(n)` that returns n doubled, then print `twice(6)`.', language: 'python', starter: 'def twice(n):\n    pass\n\nprint(twice(6))\n', expect: { kind: 'output', value: '12' }, hints: ['Return `n * 2` from twice.', 'The print line already calls twice.'], solution: 'def twice(n):\n    return n * 2\n\nprint(twice(6))' },
    problem: 'bd-go-return-value',
    steps: [step('read', 'Typed inputs and output', 'What a Go signature promises.'), step('predict', 'Call result', 'Predict what add(2, 5) evaluates to.'), step('trace', 'Call and return', 'Follow arguments into add and the result back to main.'), step('quiz', 'Print or return', 'Pick what the caller receives when a function returns a value.')]
  }),
  dive({
    id: 'bd-go-if',
    number: 4,
    title: 'if statements keep the happy path shallow',
    summary: 'An `if` statement runs one block when its condition is true. Check the failure case early so the rest of the function stays easy to read.',
    language: 'go',
    level: 'beginner',
    minutes: 30,
    tags: ['Go', 'Control flow', 'If'],
    objectives: [
      'Write an `if` condition without parentheses around it.',
      'Choose an operator that puts the boundary value on the right side.',
      'Use an early return to keep the main path of a function flat.'
    ],
    body: [
      p('Go writes a condition without parentheses: `if score >= 60 { ... }`. The block runs only when the condition is true. A boundary value such as 60 belongs to whichever branch uses `>=` or `<=`.'),
      go(`package main

import "fmt"

func main() {
    score := 45
    if score >= 60 {
        fmt.Println("pass")
    } else {
        fmt.Println("retry")
    }
}`, 'Prints: retry. 45 fails the `>= 60` check, so the else block runs.', { label: 'Go' }),
      p('When a function has more work after a check, return early on failure. That keeps the success path straight: one check at the top, then the normal lines with no extra indentation.'),
      note('Deep dive · the boundary belongs to one side', 'Test the value on the line. With `score >= 60`, score 60 passes; with `score > 60`, score 60 fails. Write the comparison so the lesson rule and the boundary agree.'),
      quiz('Which condition makes score 60 pass when the rule is "60 or more"?', ['score > 60', 'score >= 60', 'score < 60', 'score == 60'], 1, '`>=` includes the boundary, so 60 passes.'),
      retrieval('Why put a failure check at the top of a function and return early?', 'It removes the failure case first, so the rest of the function handles the success path without a layer of `else` indentation.', 'Think about the shape of the code after the check.')
    ],
    rule: { title: 'One condition, one branch', text: 'An `if` runs its block only when the condition is true (or its `else` block when false). Put the boundary value in the branch that the rule names.' },
    trap: { title: 'The boundary falls through', text: 'With `if score > 60`, a score of 60 goes to the wrong branch. Always test the exact boundary value from the specification.' },
    see: { title: 'the chosen branch in the trace', text: 'Run the example with score 45: the condition is false and the else print runs. Change score to 60 and watch the condition become true.' },
    ladder: ['Predict the output for score 45 and score 60.', 'Change `>=` to `>` and say which score changes branch.', 'Rewrite the example as an early return.' ],
    plan: ['Minutes 0–10: read the condition and boundary.', 'Minutes 10–20: run the example at 45 and 60.', 'Minutes 20–30: quiz, retrieval, checkpoint.'],
    checkpoint: { prompt: 'Print `pass` when score is 60 or more, otherwise print `retry`. Use score 60.', language: 'python', starter: 'score = 60\n', expect: { kind: 'output', value: 'pass' }, hints: ['Use `if score >= 60:`.', 'Print pass inside the true branch and retry otherwise.'], solution: 'score = 60\nif score >= 60:\n    print("pass")\nelse:\n    print("retry")' },
    problem: 'bd-go-grade-branch',
    steps: [step('read', 'Conditions and boundaries', 'How an if chooses one block.'), step('predict', 'Score 45', 'Predict which branch runs.'), step('trace', 'Branch selected', 'Watch the condition decide the path.'), step('quiz', 'Boundary operator', 'Pick the check that includes 60.')]
  }),
  dive({
    id: 'bd-go-for',
    number: 5,
    title: 'for is the only loop you need',
    summary: 'Go has one loop statement, `for`. It can count with three clauses, repeat while a condition holds, or walk a range.',
    language: 'go',
    level: 'beginner',
    minutes: 30,
    tags: ['Go', 'Control flow', 'Loops'],
    objectives: [
      'Write a counting loop with an initialiser, condition, and step.',
      'Explain when the loop stops and what the counter holds after it.',
      'Use an accumulator to build a result one iteration at a time.'
    ],
    body: [
      p('A Go counting loop writes its three parts in one line: `for value := 1; value <= 3; value++`. The initialiser runs once, the condition is checked before each pass, and the step runs after each pass. There is no separate `while` keyword; a condition alone is a `for` loop.'),
      go(`package main

import "fmt"

func main() {
    total := 0
    for value := 1; value <= 3; value++ {
        total += value
    }
    fmt.Println(total)
}`, 'Prints: 6. The loop adds 1, then 2, then 3; when value becomes 4 the condition fails.', { label: 'Go' }),
      p('The accumulator starts at 0 before the loop. Each pass changes it, so after the last pass it holds the whole answer. Use `<=` when the last value belongs in the loop, as it does for 1 through 3.'),
      note('Deep dive · which value stops the loop?', 'After the pass with value 3, the step makes value 4. The condition `value <= 3` is false, so the loop ends with total 6. The stopping value is not added.'),
      quiz('What does the loop body do for `for value := 1; value <= 3; value++`?', ['Runs with value 1, 2, 3', 'Runs with value 1, 2', 'Runs with value 1, 2, 3, 4', 'Never runs'], 0, 'The condition fails when value reaches 4, so the passes use 1, 2, and 3.'),
      retrieval('What are the three parts of a counting `for` clause, and when does each run?', 'Initialiser once before the loop, condition before every pass, and step after every pass.', 'Set up, check, advance.')
    ],
    rule: { title: 'Set up, check, advance', text: 'A counted loop runs its initialiser once, checks the condition before each pass, and advances after each pass. Stop when the condition is false.' },
    trap: { title: 'Off by one at the stop', text: '`value < 3` runs only for 1 and 2, while `value <= 3` adds 3 too. Write the comparison from the last value you want.' },
    see: { title: 'the accumulator each pass', text: 'Run the example and watch total change from 0 to 1, then 3, then 6. After value becomes 4 the condition fails and the print sees 6.' },
    ladder: ['Predict total for 1 through 3 before running.', 'Change `<= 3` to `< 3` and predict the new total.', 'Write a loop that multiplies instead of adding, starting from 1.' ],
    plan: ['Minutes 0–10: read the three loop clauses.', 'Minutes 10–20: trace total on each pass.', 'Minutes 20–30: quiz, retrieval, checkpoint.'],
    checkpoint: { prompt: 'Sum the numbers 1 through 3 with a loop and print the total.', language: 'python', starter: 'total = 0\n', expect: { kind: 'output', value: '6' }, hints: ['Loop over `range(1, 4)`.', 'Add each number to total, then print total.'], solution: 'total = 0\nfor value in range(1, 4):\n    total += value\nprint(total)' },
    problem: 'bd-go-sum-range',
    steps: [step('read', 'The only loop', 'Initialiser, condition, and step.'), step('predict', 'Total after 1 to 3', 'Predict the final accumulator.'), step('trace', 'Each pass', 'Read total after every pass.'), step('quiz', 'Loop values', 'Pick the values the body sees.')]
  }),
  dive({
    id: 'bd-go-switch',
    number: 6,
    title: 'switch picks one branch',
    summary: 'A `switch` compares one value with cases in order. The matching case runs, and Go does not fall through to the next case.',
    language: 'go',
    level: 'beginner',
    minutes: 30,
    tags: ['Go', 'Control flow', 'Switch'],
    objectives: [
      'Write a `switch` with several cases and a default.',
      'Explain why a matching Go case does not run the next case.',
      'Predict which case runs for a value that matches none of the earlier cases.'
    ],
    body: [
      p('A `switch` takes one value and checks cases from top to bottom. The first matching case runs, and then the switch ends. Unlike C, Go does not fall through to the next case unless you explicitly ask for it.'),
      go(`package main

import "fmt"

func main() {
    day := 6
    switch day {
    case 6, 7:
        fmt.Println("weekend")
    default:
        fmt.Println("weekday")
    }
}`, 'Prints: weekend. The case list `6, 7` matches day 6, and no other case runs.', { label: 'Go' }),
      p('The `default` case runs only when no earlier case matches. A case can list several values separated by commas when they share one action. Order matters when cases overlap: only the first match runs.'),
      note('Deep dive · no accidental fallthrough', 'In Go the matching case stops at its closing line. If you truly need the next case to run, write `fallthrough`; for normal branches the switch is safer than a chain of if statements.'),
      quiz('What happens after a matching case body in Go?', ['The next case also runs', 'The switch ends', 'The program exits', 'The default case runs'], 1, 'Go does not fall through: after the matched case, control leaves the switch.'),
      retrieval('Why can a `switch` be easier to read than a long `if`/`else if` chain?', 'It compares one value against ordered cases, each case lists the values that share one action, and Go runs only the first match.', 'One value, several branches.')
    ],
    rule: { title: 'First match wins', text: 'A Go switch runs the first case that matches and then stops. Put shared values in one comma-separated case; use default for the rest.' },
    trap: { title: 'Missing default', text: 'A switch with no matching case and no default does nothing at all. Decide whether doing nothing is correct, or add a default that explains the unexpected value.' },
    see: { title: 'the matched case', text: 'Run the example with day 6: the `case 6, 7` line matches first, prints weekend, and skips default. Change day to 3 to see default run.' },
    ladder: ['Predict the output for day 6 and day 3.', 'Add day 1 to the weekend case and predict the new output.', 'Add a case for day 0 that prints unknown.' ],
    plan: ['Minutes 0–10: read how switch picks a case.', 'Minutes 10–20: run the example with a matching and non-matching day.', 'Minutes 20–30: quiz, retrieval, checkpoint.'],
    checkpoint: { prompt: 'Print `weekend` when day is 6 or 7, otherwise `weekday`. Use day 6.', language: 'python', starter: 'day = 6\n', expect: { kind: 'output', value: 'weekend' }, hints: ['Check `if day in (6, 7):`.', 'Print weekend in the true branch and weekday otherwise.'], solution: 'day = 6\nif day in (6, 7):\n    print("weekend")\nelse:\n    print("weekday")' },
    problem: 'bd-go-day-kind',
    steps: [step('read', 'Ordered cases', 'How switch picks the first match.'), step('predict', 'Day 6', 'Predict which case runs.'), step('trace', 'Case selected', 'Follow the value into the matching case.'), step('quiz', 'Fallthrough', 'Pick what happens after a case in Go.')]
  })
];
