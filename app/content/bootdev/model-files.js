import { p, py, go, bash, note, quiz, retrieval, drill, mission, dive, step } from './shared.js';

// Deeper lessons: "Programming Models" (bd-models), Stage 2, and the Go
// slice of the path (bd-go, Stage 4).
export const modelDeeper = [
  dive({
    id: 'bd-models-stack',
    number: 1,
    title: 'The stack stores the names',
    summary: 'A function call gets a frame on the stack. Local names live in the frame and disappear when the call returns.',
    language: 'go',
    level: 'intermediate',
    minutes: 35,
    tags: ['Go', 'Stack', 'Memory'],
    objectives: [
      'Describe the call stack as frames: one per active call.',
      'Explain why a local variable is not available after its function returns.',
      'Read `go build -gcflags=-m` to see where a value is placed.'
    ],
    body: [
      p('The stack is where the machine keeps the names of the running program. Each call gets a frame: the arguments, the local names, and the address to return to. A return pops the frame.'),
      go(`package main

func add(a, b int) int {
    sum := a + b
    return sum
}

func main() {
    total := add(2, 3)
    _ = total
}`, 'Three frames at most: main, then add, then main again. sum lives only while add runs.', { label: 'Go' }),
      p('The compiler decides where each value goes. `go build -gcflags=-m` prints "moved to heap" for a value that must outlive its frame, for example when a pointer to it escapes. The rule of thumb: a value stays on the stack unless something needs it after the function returns.'),
      note('Deep dive · a dangling name is impossible', 'In Go you can never return a name that points at a local slice header on a dead stack frame; the compiler moves the value to the heap first. The stack is fast, the heap is flexible.'),
      quiz('When does a function frame leave the stack?', ['When the function returns', 'When the program exits', 'When the garbage collector runs', 'When a goroutine starts'], 0, 'A frame is pushed on entry and popped on return.'),
      retrieval('Name the two places a Go value can live, and the rule that decides.', 'The stack or the heap. A value stays on the stack unless it escapes: something needs it after the function returns.', 'One is fast and short-lived, the other flexible and long-lived.')
    ],
    rule: { title: 'Frames are pushed and popped', text: 'A call pushes a frame with its local names; a return pops it. A name cannot outlive its frame by accident.' },
    trap: { title: 'The heap is automatic', text: 'You can return a pointer to a local value in Go. The compiler moves the value to the heap for you. This is not free; continuous "moved to heap" lines mean the design creates garbage.' },
    see: { title: 'the call stack in the trace', text: 'In the value panel, watch the frames grow on a call and shrink on a return. The finished frame is gone before the next line in the caller runs.' },
    ladder: ['Write the frames for `total := add(2, 3)` on paper.', 'Name one thing that forces a value to the heap.', 'Read the escape notes for `add` and say which values stay on the stack.'],
    plan: ['Minutes 0–10: read the stack and its frames.', 'Minutes 10–20: write the frames for the example.', 'Minutes 20–30: quiz, retrieval, checkpoint.'],
    checkpoint: { prompt: 'Print the result of adding 2 and 3 with a function `add` that returns a value.', language: 'python', starter: 'def add(a, b):\n    pass\n\nprint(add(2, 3))\n', expect: { kind: 'output', value: '5' }, hints: ['Return `a + b` from add.', 'The print line is already there.'], solution: 'def add(a, b):\n    return a + b\n\nprint(add(2, 3))' },
    problem: 'bd-models-frame-sum',
    steps: [step('read', 'Frames on the stack', 'What a call pushes and a return pops.'), step('predict', 'Return pops', 'Predict the value and frame left after the call returns.'), step('trace', 'Call and return', 'Watch the frames grow and shrink.'), step('explain', 'Stack or heap', 'Say the rule that sends a value to the heap.'), step('quiz', 'Stack or heap', 'Pick where the local value lives.')]
  }),
  dive({
    id: 'bd-models-references',
    number: 9,
    title: 'References: two names, one value',
    summary: 'A reference tells the machine where a value lives. Two references can name one value; changing it through one is seen through the other.',
    language: 'go',
    level: 'intermediate',
    minutes: 35,
    tags: ['Go', 'Pointers', 'References'],
    objectives: [
      'Draw a reference as an arrow to a value box.',
      'Predict when a change through one name shows through another.',
      'Use a slice header model: pointer, length, capacity.'
    ],
    body: [
      p('A Go slice is a small header: a pointer to the first element, a length, and a capacity. Copying the slice copies the header, so both slices point at the same array. `append` may keep the old array (if capacity allows) or build a new one.'),
      go(`package main

import "fmt"

func main() {
    a := []int{1, 2, 3}
    b := a
    b[0] = 9
    fmt.Println(a, b)
    b = append(b, 4)
    b[0] = 7
    fmt.Println(a, b, a[0])
}`, 'Print the last line before you run it. Does a see the 7? Why?', { label: 'Go' }),
      p('After `b[0] = 9`, both print the same first item: one array, two headers. `append(b, 4)` can allocate a new array for b; after that, `b[0] = 7` changes only the new array.'),
      py(`a = [1, 2, 3]
b = a
b[0] = 9
print(a, b)
b = b + [4]
b[0] = 7
print(a, b)`, 'The list version is the same idea: `b = a` puts two names on one list; `b + [4]` makes a new list.'),
      quiz('After `b := a` on a slice, what does copying the slice copy?', ['The array of items', 'Only the header: pointer, length, capacity', 'Nothing; it is a compile error', 'A deep copy of each item'], 1, 'Go copies the slice header. Both headers point at the same array.'),
      retrieval('What are the three fields of a Go slice header?', 'A pointer to the backing array, the length (items you can read), and the capacity (space before append must allocate).', 'They are the fields `len(s)`, `cap(s)`, and the address.')
    ],
    rule: { title: 'Copy the header, share the array', text: 'A slice copy shares the backing array. A change through one header is visible through the other until an append allocates a new array.' },
    trap: { title: 'append always copies', text: '`append` reuses the array when capacity allows, so two headers can still share it after an append. Use a copy (`append([]int(nil), s...)`) when you need a separate array.' },
    see: { title: 'two headers, one array', text: 'In the heap view, look for two slice headers with the same pointer. Change `b[0]` and watch the value change under the shared array.' },
    ladder: ['Predict the last line of the Go and Python examples.', 'Change `cap` with `make([]int, 3, 10)` and predict whether append allocates.', 'Draw two headers and one array.'],
    plan: ['Minutes 0–10: read the header idea.', 'Minutes 10–20: run the Python version and predict the Go version.', 'Minutes 20–30: quiz, retrieval, checkpoint.'],
    checkpoint: { prompt: 'Copy the list `[1, 2]` into a new list `b` and append 3 to b. Print both lists.', language: 'python', starter: 'a = [1, 2]\n', expect: { kind: 'output', value: '[1, 2] [1, 2, 3]' }, hints: ['Use `b = a + [3]` to build a new list.', 'Print `a` and `b`.'], solution: 'a = [1, 2]\nb = a + [3]\nprint(a, b)' },
    problem: 'bd-models-alias-detect',
    steps: [step('read', 'Header and array', 'What a slice copy shares.'), step('predict', 'Does a see 7?', 'Predict the last line of the Go example.'), step('trace', 'Two arrows', 'Watch two headers point at one array.'), step('debug', 'Make it a copy', 'Change the Go slice setup so the second header has its own backing array.')]
  }),
  dive({
    id: 'bd-go-basics',
    number: 1,
    title: 'Go: a value, a type, a zero value',
    summary: 'Go declares the type at the name. Every type has a zero value, so a value can never be uninitialised.',
    language: 'go',
    level: 'intermediate',
    minutes: 35,
    tags: ['Go', 'Types', 'Zero value'],
    objectives: [
      'Write a typed variable with `var` and a short declaration with `:=`.',
      'Name the zero value for int, string, bool, and a struct.',
      'Explain why `:=` inside a function is not the same as `var` at package level.'
    ],
    body: [
      p('Go puts the type first and uses the zero value to make "no value" impossible. `var count int` is 0, `var name string` is `""`, `var ready bool` is false. A struct is the zero value of each field.'),
      go(`package main

import "fmt"

type Ledger struct {
    Name string
    Rows int
}

func main() {
    var count int
    var name string
    var log Ledger
    fmt.Printf("%d %q %t %+v\\n", count, name, count > 0, log)
    total := 3
    total += 2
    fmt.Println(total)
}`, 'Prints: 0 "" false {Name: Rows:0}, then 5. Every value is ready to use.', { label: 'Go' }),
      p('Inside a function, `:=` declares a variable and infers its type from the value on the right. At package level the type is written out: `var count int = 3`. Use `var` when the zero value is what you want, and `:=` when you already have a value.'),
      quiz('What is the zero value of a Go `string`?', ['nil', '"" (the empty string)', '"0"', 'A compile error'], 1, 'The zero value of a string is the empty string. A pointer is nil; a string is not a pointer.'),
      retrieval('Why does Go give every type a zero value?', 'So every declared value can be used safely without an extra check for "uninitialised". The zero value should mean something useful (0, "", false, a ready mutex).', 'Think of "no undefined".')
    ],
    rule: { title: 'Every value starts at zero', text: 'A declared Go value has the zero value of its type until you assign another. A too-large number of zero values is the usual source of subtle bugs.' },
    trap: { title: 'nil map write panics', text: 'The zero value of a map is nil: reading is fine, writing panics. Create it with `make(map[string]int)` before you write.' },
    see: { title: 'values in the print', text: 'Run the example and read the four zero values aloud: 0, "", false, and the empty struct. Then find each one in the value panel.' },
    ladder: ['Predict the one print line before you run the example.', 'Add `var scores map[string]int` and predict what `scores["a"] = 1` does.', 'Write `var` and `:=` forms for the same variable.'],
    plan: ['Minutes 0–10: read the zero-value idea.', 'Minutes 10–20: predict and run the example.', 'Minutes 20–30: quiz, retrieval, checkpoint.'],
    checkpoint: { prompt: 'Print 0, the empty string in quotes, and false on one line separated by spaces.', language: 'python', starter: 'count = 0\nname = ""\nready = False\n', expect: { kind: 'output', value: '0 "" False' }, hints: ['In Python, print count, name, ready.', 'Add quotes around name with `f\'{name}\'` or a raw string.'], solution: 'count = 0\nname = ""\nready = False\nprint(count, f\'"{name}"\', ready)' },
    problem: 'bd-go-zero-value',
    steps: [step('read', 'Typed names and zero values', 'What a Go value is before you assign it.'), step('predict', 'Zero values', 'Predict the prints.'), step('trace', 'Zero values', 'Step through each declaration and read the value before assignment.'), step('explain', 'Why zero values', 'Say why Go does not allow undefined values.'), step('quiz', 'Unassigned value', 'Pick the zero value for a Go string.')]
  }),
  dive({
    id: 'bd-go-errors',
    number: 10,
    title: 'Go errors are values',
    summary: 'An error is a normal return value. Check it at the call, then add context and return it.',
    language: 'go',
    level: 'intermediate',
    minutes: 35,
    tags: ['Go', 'Errors', 'Return'],
    objectives: [
      'Write a function that returns `(value, error)`.',
      'Check `err != nil` and return early.',
      'Add context to an error with `fmt.Errorf("...: %w", err)`.'
    ],
    body: [
      p('Go has no exceptions for normal failures. A function that can fail returns the error as its last value; the caller checks it. The early return keeps the success path straight and the error path short.'),
      go(`package main

import (
    "errors"
    "fmt"
)

var ErrNotFound = errors.New("not found")

func find(names []string, name string) (int, error) {
    for index, item := range names {
        if item == name {
            return index, nil
        }
    }
    return -1, fmt.Errorf("find %q: %w", name, ErrNotFound)
}

func main() {
    index, err := find([]string{"ann", "ben"}, "cat")
    if err != nil {
        fmt.Println(index, err, errors.Is(err, ErrNotFound))
        return
    }
    fmt.Println(index)
}`, 'Prints: -1 find "cat": not found true. `%w` keeps the original error so errors.Is can find it.', { label: 'Go' }),
      p('Checking the error at the call site keeps each function honest: the caller decides whether a missing value is a failure or a normal case. `errors.Is` and `errors.As` ask questions about the error without matching on its text.'),
      quiz('What does `fmt.Errorf("find: %w", err)` keep that `%v` drops?', ['The message', 'The original error value', 'The stack trace', 'The exit code'], 1, '`%w` wraps the error, so `errors.Is(err, target)` still works.'),
      retrieval('When should `%w` replace `%v` in an error format?', 'When the caller may need to test the original error with errors.Is or errors.As. `%v` turns it into text and loses the link.', 'W means wrap.')
    ],
    rule: { title: 'Check at the call', text: 'Return the error as a value and check it at the call. Add context with `fmt.Errorf`, wrap with `%w`.' },
    trap: { title: 'Ignoring the error with _', text: '`index, _ := find(...)` hides a failure and uses -1 as if it were a real index. Only ignore an error when the failure is truly harmless, and write a comment.' },
    see: { title: 'the error path', text: 'Step the example: the loop ends, `find` returns -1 and an error, the caller takes the `if err != nil` branch and returns.' },
    ladder: ['Predict the one print line.', 'Change the name to "ann" and predict the new print.', 'Wrap the error with no `%w` and predict the result of errors.Is.'],
    plan: ['Minutes 0–10: read the value-error idea.', 'Minutes 10–20: predict and follow the error path.', 'Minutes 20–30: quiz, retrieval, checkpoint.'],
    checkpoint: { prompt: 'Print -1 and the word `not found` on separate lines.', language: 'python', starter: 'index = -1\n', expect: { kind: 'output', value: '-1\nnot found' }, hints: ['Print the index first.', 'Add a second print call.'], solution: 'index = -1\nprint(index)\nprint("not found")' },
    problem: 'bd-go-error-wrap',
    steps: [step('read', 'Errors are values', 'A return value checked by the caller.'), step('predict', 'Wrapped error', 'Predict whether errors.Is finds ErrNotFound after wrapping with %w.'), step('trace', 'The error path', 'Follow the early return.'), step('explain', 'Wrap or format', 'Say when to use %w instead of %v.'), step('debug', 'Use %w', 'Change the wrap from %v to %w so errors.Is matches.')]
  })
];
