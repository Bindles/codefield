// Extra non-write practice items for the Go, Models, and Debugging tracks.
// Contract: export one object keyed by lessonId. Each value is an array of
// practice items with this shape:
//   {id, kind, conceptId, language, prompt, starter, solution, hints, ...}
// predict (for SQL/Go can use language 'sql'/'go'): options (2+ unique strings)
// and answer (integer index). trace/explain: answer (string); explain also has
// rubric (1+ strings). debug/extend: language 'python', differing starter and
// solution strings, tests: 1-3 {args, expected}; solution passes, starter fails.
// Every item carries starter and solution strings ('' is allowed for
// predict/trace/explain). Item ids use `${lessonId}-practice-${kind}`.
export const practiceTracksA = {
  'bd-go-errors': [
    {
      id: 'bd-go-errors-practice-extend',
      kind: 'extend',
      conceptId: 'go-types-and-errors',
      language: 'python',
      prompt: 'Go\'s `find` returns `(-1, error)` instead of raising. Write `find_index(items, wanted)` that returns `[index, None]` when found and `[-1, "find <wanted>: not found"]` when missing.',
      starter: 'def find_index(items, wanted):\n    return [items.index(wanted), None]\n',
      solution: 'def find_index(items, wanted):\n    for index, item in enumerate(items):\n        if item == wanted:\n            return [index, None]\n    return [-1, f"find {wanted}: not found"]\n',
      hints: [
        'Do not call `.index()` because it raises when the item is missing.',
        'Walk the list with `enumerate`, return the index on a match, and return the error message after the loop.'
      ],
      tests: [
        { args: [['ann', 'ben'], 'ben'], expected: [1, null] },
        { args: [['ann', 'ben'], 'cat'], expected: [-1, 'find cat: not found'] },
        { args: [['ann'], 'ann'], expected: [0, null] }
      ]
    }
  ],
  'bd-go-concurrency': [
    {
      id: 'bd-go-concurrency-practice-predict',
      kind: 'predict',
      conceptId: 'concurrency-and-races',
      language: 'go',
      prompt: 'What happens if `main` returns before a goroutine that it started has finished?',
      options: [
        'Go waits for the goroutine automatically',
        'The program exits and the pending goroutine is lost',
        'The goroutine restarts main',
        'The compiler rejects the program'
      ],
      answer: 1,
      starter: '',
      solution: '',
      hints: [
        '`go f()` returns at once; it does not pause the caller.',
        'When main ends, the whole program ends, including unfinished goroutines.'
      ]
    },
    {
      id: 'bd-go-concurrency-practice-trace',
      kind: 'trace',
      conceptId: 'concurrency-and-races',
      language: 'go',
      prompt: 'Trace the WaitGroup in the lesson with 3 workers: `wg.Add(1)` runs 3 times and each goroutine calls `wg.Done()` once. When does `wg.Wait()` return, and when does `fmt.Println(results)` run?',
      answer: '`wg.Wait()` blocks until all three `Done()` calls bring the counter back to 0. Only after that does `fmt.Println(results)` run, so every `results[index]` write is already complete.',
      starter: '',
      solution: '',
      hints: [
        'The counter starts at 0, goes to 3 with the three `Add` calls, and drops by one per `Done`.',
        '`Wait()` unblocks when the counter reaches 0.'
      ]
    },
    {
      id: 'bd-go-concurrency-practice-debug',
      kind: 'debug',
      conceptId: 'concurrency-and-races',
      language: 'python',
      prompt: 'The Go example starts one worker per index and collects every result before printing. Repair `run_workers(count)` so it returns the squares for all indices `0` through `count - 1`.',
      starter: 'def run_workers(count):\n    return [index * index for index in range(count - 1)]\n',
      solution: 'def run_workers(count):\n    return [index * index for index in range(count)]\n',
      hints: [
        'Test `count = 1`: the example still starts one worker and returns `[0]`.',
        '`range(count)` includes index 0 through `count - 1`.'
      ],
      tests: [
        { args: [3], expected: [0, 1, 4] },
        { args: [1], expected: [0] },
        { args: [0], expected: [] }
      ]
    },
    {
      id: 'bd-go-concurrency-practice-explain',
      kind: 'explain',
      conceptId: 'concurrency-and-races',
      language: 'go',
      prompt: 'Explain the two things every goroutine needs, and what can go wrong when it has only one of them.',
      answer: 'Every goroutine needs an owner that waits for it and an exit path so it can finish. Without an owner, main can return first and the program exits before the work finishes, so the result is lost. Without an exit path, a goroutine that blocks forever, such as one waiting on a channel no one reads, stays in memory and leaks.',
      starter: '',
      solution: '',
      hints: [
        'One thing decides who waits; the other decides how the goroutine ends.',
        'Connect a missing owner to lost work and a missing exit to a leak.'
      ],
      rubric: [
        'Names an owner that waits for the goroutine',
        'Names an exit path that lets the goroutine finish',
        'Explains lost work when main exits early and a leak when a goroutine blocks forever'
      ]
    }
  ],
  'bd-models-stack': [
    {
      id: 'bd-models-stack-practice-trace',
      kind: 'trace',
      conceptId: 'memory-and-ownership',
      language: 'go',
      prompt: 'Trace `main` calling `value := add(2, 3)`, where `add` makes a local `total := a + b` and returns it. Which of `total` and `value` still exists after `add` returns?',
      answer: 'Only `value` still exists in `main`. The local `total` lived in the `add` frame, and that frame is popped when `add` returns.',
      starter: '',
      solution: '',
      hints: [
        'A function frame holds its arguments and local names.',
        'A return pops the frame and hands back only the returned value.'
      ]
    },
    {
      id: 'bd-models-stack-practice-extend',
      kind: 'extend',
      conceptId: 'memory-and-ownership',
      language: 'python',
      prompt: 'Write `frame_sum(a, b)` that stores the sum in a local name `total` inside the function and returns it. Only the returned value should reach the caller.',
      starter: 'def frame_sum(a, b):\n    pass\n',
      solution: 'def frame_sum(a, b):\n    total = a + b\n    return total\n',
      hints: [
        'Create `total` inside the function, not at module level.',
        'Return `total` so the caller receives the value without seeing the local name.'
      ],
      tests: [
        { args: [2, 3], expected: 5 },
        { args: [-1, 1], expected: 0 },
        { args: [10, 20], expected: 30 }
      ]
    }
  ],
  'bd-models-references': [
    {
      id: 'bd-models-references-practice-predict',
      kind: 'predict',
      conceptId: 'aliasing-and-references',
      language: 'go',
      prompt: 'Start with `a := []int{1, 2, 3}`, then `b := a; b[0] = 9; b = append(b, 4)`. If that append allocates a new array, what does `b[0] = 7` leave in `a[0]`?',
      options: ['7', '9', '4', 'It panics'],
      answer: 1,
      starter: '',
      solution: '',
      hints: [
        'After `b[0] = 9`, both headers pointed at the array whose first item was 9.',
        'Once append moves `b` to a new array, later writes through `b` no longer touch the old array.'
      ]
    },
    {
      id: 'bd-models-references-practice-debug',
      kind: 'debug',
      conceptId: 'aliasing-and-references',
      language: 'python',
      prompt: 'Repair `snapshot_then_change(items)` so it returns `[before, after]`: `before` is a copy of the list before appending `0`, and `after` is the list with `0` appended. The starter saves `before` as an alias, so both entries change.',
      starter: 'def snapshot_then_change(items):\n    before = items\n    items.append(0)\n    return [before, items]\n',
      solution: 'def snapshot_then_change(items):\n    before = items[:]\n    items.append(0)\n    return [before, items]\n',
      hints: [
        '`before = items` copies the name, so `before` and `items` point at one list.',
        'Save a real copy with `before = items[:]` before calling `append`.'
      ],
      tests: [
        { args: [[1, 2]], expected: [[1, 2], [1, 2, 0]] },
        { args: [[]], expected: [[], [0]] },
        { args: [[5]], expected: [[5], [5, 0]] }
      ]
    },
    {
      id: 'bd-models-references-practice-explain',
      kind: 'explain',
      conceptId: 'aliasing-and-references',
      language: 'go',
      prompt: 'Explain why `b := a` on a Go slice can show a change made through `b`, while `b = append(b, 4)` may stop sharing that array.',
      answer: 'A Go slice is a header with a pointer to a backing array, a length, and a capacity. `b := a` copies only that header, so both headers point at the same array and a write through `b` is visible through `a`. `append` reuses the array when there is spare capacity, but when capacity is too small it allocates a new array for `b`; after that, writes through `b` no longer touch the old array.',
      starter: '',
      solution: '',
      hints: [
        'Name the three fields in a slice header.',
        'Say when `append` reuses the backing array and when it allocates a new one.'
      ],
      rubric: [
        'Names the slice header fields: pointer, length, capacity',
        'Explains that copying the header makes both slices share the backing array',
        'Explains that append may allocate a new array when capacity is too small'
      ]
    }
  ],
  'bd-debug-errors': [
    {
      id: 'bd-debug-errors-practice-debug',
      kind: 'debug',
      conceptId: 'tracing-state',
      language: 'python',
      prompt: 'Read a traceback from the bottom up. Repair `error_type(lines)` so it returns the error name from the last line (the text before the colon), not the first line.',
      starter: 'def error_type(lines):\n    return lines[0].split(":", 1)[0]\n',
      solution: 'def error_type(lines):\n    return lines[-1].split(":", 1)[0].strip()\n',
      hints: [
        'The error type and message sit on the last line of the traceback.',
        'Use `lines[-1]` and split once on `:`.'
      ],
      tests: [
        { args: [['Traceback (most recent call last):', '  File "main.py", line 2, in average', 'ZeroDivisionError: division by zero']], expected: 'ZeroDivisionError' },
        { args: [['Traceback (most recent call last):', "KeyError: 'name'"]], expected: 'KeyError' }
      ]
    },
    {
      id: 'bd-debug-errors-practice-extend',
      kind: 'extend',
      conceptId: 'tracing-state',
      language: 'python',
      prompt: 'A traceback frame looks like `File "main.py", line 7, in average`. Write `frame_line(frame)` that returns the line number as an integer.',
      starter: 'def frame_line(frame):\n    return 0\n',
      solution: 'def frame_line(frame):\n    parts = frame.split()\n    return int(parts[parts.index("line") + 1].rstrip(","))\n',
      hints: [
        'Split the frame into words and find the word `line`.',
        'The next word is the number with a trailing comma; strip the comma before `int()`.'
      ],
      tests: [
        { args: ['File "main.py", line 7, in average'], expected: 7 },
        { args: ['File "app.py", line 120, in run'], expected: 120 },
        { args: ['File "x.py", line 2, in <module>'], expected: 2 }
      ]
    }
  ],
  'bd-debug-reproduce': [
    {
      id: 'bd-debug-reproduce-practice-predict',
      kind: 'predict',
      conceptId: 'debugging-with-tests',
      language: 'python',
      prompt: 'A fix makes the failing example pass, but you add no test for it. What is the main risk?',
      options: [
        'The code runs more slowly',
        'Two bugs can cancel out and the bug can return silently',
        'The traceback loses its line numbers',
        'The empty-list case becomes invalid'
      ],
      answer: 1,
      starter: '',
      solution: '',
      hints: [
        'The lesson trap says a fix without a test can hide two bugs that cancel out.',
        'A test records the correct answer so a later change fails loudly.'
      ]
    },
    {
      id: 'bd-debug-reproduce-practice-trace',
      kind: 'trace',
      conceptId: 'debugging-with-tests',
      language: 'python',
      prompt: 'Trace the buggy function `total = 0; for price in prices: total += price; return total - 1` on `[10]`. What value does it return, and what does `sum([10])` give?',
      answer: 'The buggy function returns `9`, while `sum([10])` gives `10`. The `- 1` on the return line causes the one-off error.',
      starter: '',
      solution: '',
      hints: [
        'Walk the loop once: `total` starts at 0 and adds 10.',
        'The return statement subtracts 1 after the loop finishes.'
      ]
    },
    {
      id: 'bd-debug-reproduce-practice-explain',
      kind: 'explain',
      conceptId: 'debugging-with-tests',
      language: 'python',
      prompt: 'Explain the four steps of this lesson\'s debugging method and why the last step needs a test.',
      answer: 'The steps are reproduce, isolate, fix, and prevent. Reproduce finds the smallest input that shows the wrong result, isolate removes everything not needed to cause it, and fix changes the cause. Prevent adds a test that records the correct answer and fails if the bug returns, so a later change cannot hide the problem silently.',
      starter: '',
      solution: '',
      hints: [
        'Name the steps in order: reproduce, isolate, fix, prevent.',
        'A test is proof: it passes now and would have failed before the fix.'
      ],
      rubric: [
        'Names reproduce, isolate, fix, and prevent in order',
        'Explains that the test records the correct answer',
        'Explains that the test catches the bug if it returns'
      ]
    }
  ]
};
