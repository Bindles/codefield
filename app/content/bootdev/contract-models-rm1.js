// Boot.dev Path 2.0 lesson contracts for the RM1 next-chapter lessons in
// "Programming Models" (bd-models), chapter 1: bits, types, and memory.
// Shape matches app/content/bootdev/contract-tracks.js.
const hint = (level, text, evidence) => ({ level, text, evidence });
const reviewed = '2026-12-21';

export const modelsRm1Contracts = {
  'bd-models-bits': {
    conceptId: 'memory-and-ownership',
    prediction: {
      kind: 'choice',
      conceptId: 'memory-and-ownership',
      prompt: 'What does `5 << 1` evaluate to in Go?',
      options: ['10', '5', '6', '25'],
      answer: 0,
      explanation: 'A left shift moves every bit to the next higher weight, which multiplies the value by two: 5 << 1 = 10.'
    },
    traceFixtures: [{
      id: 'bd-models-bits-trace',
      conceptId: 'memory-and-ownership',
      language: 'go',
      code: `package main

import "fmt"

func shiftLeft(value int) int {
    return value << 1
}

func main() {
    value := 5
    doubled := value * 2
    shifted := shiftLeft(value)
    total := doubled + shifted
    fmt.Println(value, doubled, shifted, total)
}`,
      expected: {
        output: '5 10 10 20',
        minSteps: 6,
        facts: [
          'value is 5, which is binary 101; doubling it shifts the bits left to 10',
          'doubled is value * 2 and shifted is value << 1; both are 10, and total adds them to 20'
        ]
      }
    }],
    practice: [{
      id: 'bd-models-bits-practice-predict',
      kind: 'predict',
      conceptId: 'memory-and-ownership',
      language: 'go',
      prompt: 'What does `5 << 1` evaluate to in Go?',
      options: ['10', '5', '6', '25'],
      answer: 0,
      starter: '',
      solution: '',
      hints: ['A left shift moves each bit to the next weight, doubling the value.', '5 * 2 = 10.']
    }, {
      id: 'bd-models-bits-practice-explain',
      kind: 'explain',
      conceptId: 'memory-and-ownership',
      language: 'go',
      prompt: 'Explain why one byte has 256 possible values, and why the same eight bits can mean either a number or a character.',
      answer: 'A byte contains eight bits and each bit has two states, so it has 2^8 = 256 patterns. The bits alone do not say what they mean: a type and an encoding decide whether 01000001 is the number 65 or the character A.',
      starter: '',
      solution: '',
      hints: ['Count the patterns: 2 choices for each of 8 bits.', 'The type supplies the rule for reading the pattern.'],
      rubric: ['States that eight bits give 2^8 = 256 patterns', 'Explains that type or encoding gives the pattern its meaning']
    }],
    hints: [
      hint(1, 'Read binary by weights from the right: 1, 2, 4, 8.', 'The example prints 5 as binary 101.'),
      hint(2, 'The weights for 101 are 4, 2, and 1; add the weights whose bit is 1.', '4 + 0 + 1 = 5.'),
      hint(3, 'Use `5 << 1` for a left shift and compare it with `5 * 2`.', 'Both produce 10 because shifting left doubles the value.')
    ],
    misconception: 'Thinking bits carry a built-in meaning such as "number" or "letter" without a type or encoding.',
    counterexample: 'The byte 01000001 is 65 when read as an integer and "A" when read as an ASCII or UTF-8 character; the pattern is the same.',
    source: { title: 'Go Language Spec: Bitwise operators and shifts', url: 'https://go.dev/ref/spec#Bitwise_operators_and_shift_operators' },
    reviewed
  },
  'bd-models-integers': {
    conceptId: 'memory-and-ownership',
    prediction: {
      kind: 'choice',
      conceptId: 'memory-and-ownership',
      prompt: 'What happens when an `int8` variable holding 127 gets 1 added to it in Go?',
      options: ['It becomes 128 as an int', 'It wraps to -128', 'It raises an overflow error', 'It stays 127'],
      answer: 1,
      explanation: 'An int8 has eight bits; adding one to the largest positive value 127 wraps around to the smallest negative value -128.'
    },
    traceFixtures: [{
      id: 'bd-models-integers-trace',
      conceptId: 'memory-and-ownership',
      language: 'go',
      code: `package main

import "fmt"

func main() {
    start := 126
    step := 1
    limit := 127
    after := start + step
    gap := limit - after
    fmt.Println(after, gap)
}`,
      expected: {
        output: '127 0',
        minSteps: 7,
        facts: [
          'start is 126, step is 1, and limit is 127, the largest signed int8 value',
          'after is 127 and gap is 0, so incrementing start once reaches the limit'
        ]
      }
    }],
    practice: [{
      id: 'bd-models-integers-practice-predict',
      kind: 'predict',
      conceptId: 'memory-and-ownership',
      language: 'go',
      prompt: 'What happens when an `int8` variable holding 127 gets 1 added to it in Go?',
      options: ['It becomes 128 as an int', 'It wraps to -128', 'It raises an overflow error', 'It stays 127'],
      answer: 1,
      starter: '',
      solution: '',
      hints: ['An int8 has only eight bits and uses half its patterns for negative values.', 'The next pattern after 127 is the smallest signed value.']
    }, {
      id: 'bd-models-integers-practice-explain',
      kind: 'explain',
      conceptId: 'memory-and-ownership',
      language: 'go',
      prompt: 'Explain how the bit width of an integer decides both its range and its memory cost.',
      answer: 'A width of n bits gives a fixed set of patterns; for a signed integer, one sign bit leaves n - 1 bits for the magnitude, giving the range -2^(n-1) to 2^(n-1) - 1. A wider type reaches further values but uses more bytes for every stored value.',
      starter: '',
      solution: '',
      hints: ['Count the patterns first, then split them between negative and non-negative values.', 'More bits means a wider range and more bytes per value.'],
      rubric: ['Connects bit width to the number of available patterns', 'Gives the signed range formula or an example such as int8', 'Mentions the memory cost of wider types']
    }],
    hints: [
      hint(1, 'An int8 has eight bits and reaches 127 at the top.', 'Check the range -128 through 127.'),
      hint(2, 'One bit is reserved for the sign, so the largest positive value is 2^7 - 1.', '2^7 = 128, then subtract 1.'),
      hint(3, 'Add 126 and 1 to reach the limit, then subtract that result from 127.', 'The gap is 127 - 127 = 0.')
    ],
    misconception: 'Thinking an integer grows without limit or raises an error when it passes a narrow type\'s maximum.',
    counterexample: 'A Go `int8` at 127 plus 1 wraps to -128; it never becomes 128 because the type has only eight bits.',
    source: { title: 'Go Language Spec: Numeric types', url: 'https://go.dev/ref/spec#Numeric_types' },
    reviewed
  },
  'bd-models-floats': {
    conceptId: 'memory-and-ownership',
    prediction: {
      kind: 'choice',
      conceptId: 'memory-and-ownership',
      prompt: 'What does `0.1 + 0.2 == 0.3` evaluate to for float64 values in Go?',
      options: ['true', 'false', 'A compile error', '0.3'],
      answer: 1,
      explanation: '0.1 and 0.2 are rounded to binary fractions whose sum is slightly different from the nearest float to 0.3, so strict equality is false.'
    },
    traceFixtures: [{
      id: 'bd-models-floats-trace',
      conceptId: 'memory-and-ownership',
      language: 'go',
      code: `package main

import "fmt"

func main() {
    tenth := 0.1
    fifth := 0.2
    total := tenth + fifth
    expected := 0.3
    diff := total - expected
    fmt.Println(total)
    fmt.Println(total == expected)
    fmt.Println(diff > 0)
}`,
      expected: {
        output: '0.30000000000000004\nfalse\ntrue',
        minSteps: 7,
        facts: [
          'tenth and fifth are rounded binary fractions, so total prints 0.30000000000000004',
          'total == expected is false and diff is positive, showing the sum is slightly above 0.3'
        ]
      }
    }],
    practice: [{
      id: 'bd-models-floats-practice-predict',
      kind: 'predict',
      conceptId: 'memory-and-ownership',
      language: 'go',
      prompt: 'What does `0.1 + 0.2 == 0.3` evaluate to for float64 values in Go?',
      options: ['true', 'false', 'A compile error', '0.3'],
      answer: 1,
      starter: '',
      solution: '',
      hints: ['One tenth has no exact binary fraction.', 'The rounded sum is slightly larger than the nearest float to 0.3.']
    }, {
      id: 'bd-models-floats-practice-explain',
      kind: 'explain',
      conceptId: 'memory-and-ownership',
      language: 'go',
      prompt: 'Explain why floats are a poor choice for exact money, and what to use instead.',
      answer: 'Floats store rounded binary fractions, so additions and multiplications can drift by tiny amounts and strict equality fails. Money should be stored as an integer count of cents, then divided or formatted only for display.',
      starter: '',
      solution: '',
      hints: ['Think about rounding error after repeated additions.', 'Count the smallest unit as a whole number.'],
      rubric: ['Names rounding error in binary float representation', 'Recommends integer minor units such as cents']
    }],
    hints: [
      hint(1, 'Notice the last digits of `0.1 + 0.2`.', 'The Go example prints 0.30000000000000004.'),
      hint(2, 'Strict equality asks whether every bit matches, not whether the values are close.', 'The nearest float to 0.3 differs from the rounded sum.'),
      hint(3, 'Compare the absolute difference with a tolerance such as 1e-9.', 'Use `abs(a - b) <= epsilon` for approximate comparison.')
    ],
    misconception: 'Thinking decimal fractions such as 0.1 are stored exactly in a binary float.',
    counterexample: 'In Go, `float64(0.1) + float64(0.2)` prints 0.30000000000000004 and equals 0.3 is false.',
    source: { title: 'Go Language Spec: Floating-point literals', url: 'https://go.dev/ref/spec#Floating-point_literals' },
    reviewed
  },
  'bd-models-text': {
    conceptId: 'memory-and-ownership',
    prediction: {
      kind: 'choice',
      conceptId: 'memory-and-ownership',
      prompt: 'How many bytes does the string `"café"` use in UTF-8?',
      options: ['4', '5', '6', '8'],
      answer: 1,
      explanation: 'c, a, and f take one byte each; é takes two bytes in UTF-8, so the total is 5 bytes for 4 characters.'
    },
    traceFixtures: [{
      id: 'bd-models-text-trace',
      conceptId: 'memory-and-ownership',
      language: 'go',
      code: `package main

import (
    "fmt"
    "unicode/utf8"
)

func main() {
    text := "café"
    bytes := len(text)
    runes := utf8.RuneCountInString(text)
    extra := bytes - runes
    fmt.Println(text, bytes, runes, extra)
}`,
      expected: {
        output: 'café 5 4 1',
        minSteps: 5,
        facts: [
          'The four characters of café occupy len(text) = 5 UTF-8 bytes because é takes two bytes',
          'utf8.RuneCountInString(text) is 4, and extra is 1, the difference between bytes = 5 and runes = 4'
        ]
      }
    }],
    practice: [{
      id: 'bd-models-text-practice-predict',
      kind: 'predict',
      conceptId: 'memory-and-ownership',
      language: 'go',
      prompt: 'How many bytes does the string `"café"` use in UTF-8?',
      options: ['4', '5', '6', '8'],
      answer: 1,
      starter: '',
      solution: '',
      hints: ['ASCII letters use one byte each.', 'é is outside ASCII and uses two bytes.']
    }, {
      id: 'bd-models-text-practice-explain',
      kind: 'explain',
      conceptId: 'memory-and-ownership',
      language: 'go',
      prompt: 'Explain the difference between the byte length of a Go string and its rune count.',
      answer: 'A Go string is a sequence of bytes. `len(s)` returns the number of bytes, while `utf8.RuneCountInString(s)` decodes UTF-8 and returns the number of characters. For ASCII they match; for characters such as é the rune count is smaller because one rune uses two bytes.',
      starter: '',
      solution: '',
      hints: ['One counts storage units, the other counts decoded characters.', 'Think about how many bytes é needs.'],
      rubric: ['Identifies len as a byte count', 'Identifies rune count as a character count', 'Notes that UTF-8 characters can take multiple bytes']
    }],
    hints: [
      hint(1, 'Count the characters in `café` first.', 'There are four characters: c, a, f, and é.'),
      hint(2, 'The first three characters are ASCII and take one byte each.', 'The accented é takes two bytes in UTF-8.'),
      hint(3, 'Add the bytes: one for c, one for a, one for f, and two for é.', 'The total is 5 bytes.')
    ],
    misconception: 'Thinking a string length in Go always equals its number of characters.',
    counterexample: '`len("café")` is 5 in Go, but `utf8.RuneCountInString("café")` is 4 because é uses two UTF-8 bytes.',
    source: { title: 'Go Blog: Strings, bytes, runes and characters in Go', url: 'https://go.dev/blog/strings' },
    reviewed
  },
  'bd-models-values': {
    conceptId: 'memory-and-ownership',
    prediction: {
      kind: 'choice',
      conceptId: 'memory-and-ownership',
      prompt: 'How many bytes do four `float64` values take in a contiguous slice?',
      options: ['4', '8', '16', '32'],
      answer: 3,
      explanation: 'A float64 takes 8 bytes, so four values take 4 * 8 = 32 bytes.'
    },
    traceFixtures: [{
      id: 'bd-models-values-trace',
      conceptId: 'memory-and-ownership',
      language: 'go',
      code: `package main

import "fmt"

func main() {
    items := 4
    width := 8
    total := items * width
    extra := total + width
    fmt.Println(total, extra)
}`,
      expected: {
        output: '32 40',
        minSteps: 6,
        facts: [
          'items is 4 and width is 8 bytes, the size of a float64 or int64 value',
          'total is 4 * 8 = 32 bytes and extra adds one more 8-byte value to reach 40'
        ]
      }
    }],
    practice: [{
      id: 'bd-models-values-practice-predict',
      kind: 'predict',
      conceptId: 'memory-and-ownership',
      language: 'go',
      prompt: 'How many bytes do four `float64` values take in a contiguous slice?',
      options: ['4', '8', '16', '32'],
      answer: 3,
      starter: '',
      solution: '',
      hints: ['Find the size of one float64.', 'Multiply the size by four.']
    }, {
      id: 'bd-models-values-practice-explain',
      kind: 'explain',
      conceptId: 'memory-and-ownership',
      language: 'go',
      prompt: 'Explain why a type fixes both the size and the meaning of a value, and why fixed-width types matter for files and network formats.',
      answer: 'A type sets how many bytes a value occupies and how those bytes are decoded, such as a signed integer or a float. Fixed-width types such as int32 and float64 keep the same layout on every machine, so a file or network message written by one program can be read correctly by another.',
      starter: '',
      solution: '',
      hints: ['One part is how much space, the other is how to read it.', 'Machine-dependent int sizes break portable formats.'],
      rubric: ['States that a type defines byte width and interpretation', 'Explains why fixed-width types keep stored or transferred layouts stable']
    }],
    hints: [
      hint(1, 'Find the byte size of one `float64`.', 'A float64 is 8 bytes.'),
      hint(2, 'Multiply the item count by the width of one item.', '4 items * 8 bytes = 32 bytes.'),
      hint(3, 'For one more value, add another 8 bytes to the total.', '32 + 8 = 40 bytes.')
    ],
    misconception: 'Thinking a value\'s type only labels its kind and has no effect on how much memory it uses.',
    counterexample: 'One `byte` takes 1 byte and one `float64` takes 8 bytes; four float64 values need 32 bytes before any padding.',
    source: { title: 'Go Language Spec: Size and alignment guarantees', url: 'https://go.dev/ref/spec#Size_and_alignment_guarantees' },
    reviewed
  },
  'bd-models-memory': {
    conceptId: 'memory-and-ownership',
    prediction: {
      kind: 'choice',
      conceptId: 'memory-and-ownership',
      prompt: 'If each item is 4 bytes, what is the byte offset of item index 3 from the start of the array?',
      options: ['7', '12', '16', '3'],
      answer: 1,
      explanation: 'Item index 3 starts after three earlier 4-byte items: 3 * 4 = 12 bytes from the base.'
    },
    traceFixtures: [{
      id: 'bd-models-memory-trace',
      conceptId: 'memory-and-ownership',
      language: 'go',
      code: `package main

import "fmt"

func main() {
    index := 3
    width := 4
    offset := index * width
    next := offset + width
    fmt.Println(offset, next)
}`,
      expected: {
        output: '12 16',
        minSteps: 6,
        facts: [
          'Each item is width 4 bytes, so item index 3 begins at byte offset 12',
          'next adds one more 4-byte width, so the following item begins at offset 16'
        ]
      }
    }],
    practice: [{
      id: 'bd-models-memory-practice-predict',
      kind: 'predict',
      conceptId: 'memory-and-ownership',
      language: 'go',
      prompt: 'If each item is 4 bytes, what is the byte offset of item index 3 from the start of the array?',
      options: ['7', '12', '16', '3'],
      answer: 1,
      starter: '',
      solution: '',
      hints: ['Multiply the index by the item width.', '3 * 4 = 12.']
    }, {
      id: 'bd-models-memory-practice-explain',
      kind: 'explain',
      conceptId: 'memory-and-ownership',
      language: 'go',
      prompt: 'Explain how a byte-addressed memory finds item `i` of an array, using base, index, and item size.',
      answer: 'Memory is a line of numbered bytes. An array starts at a base address; each earlier item takes itemSize bytes, so item i is at base + i * itemSize. This multiply-and-add is why indexed access is fast, and why a bounds check must keep the computed address inside the array.',
      starter: '',
      solution: '',
      hints: ['Start from the base address and count the bytes for earlier items.', 'The formula is base + index * size.'],
      rubric: ['Mentions byte addresses and a base address', 'Gives the formula base + i * itemSize', 'Connects the formula to fast indexing or bounds checks']
    }],
    hints: [
      hint(1, 'Each item before index 3 occupies 4 bytes.', 'Count the bytes for items 0, 1, and 2.'),
      hint(2, 'Use offset = index * width.', '3 * 4 = 12.'),
      hint(3, 'After offset 12, the next item adds one more width of 4 bytes.', '12 + 4 = 16.')
    ],
    misconception: 'Thinking an item\'s address is the base plus its index without multiplying by the item size.',
    counterexample: 'With 4-byte items, index 3 starts at offset 12, not offset 3; offset 3 would point into the middle of item 0.',
    source: { title: 'Go Blog: Go Slices, usage and internals', url: 'https://go.dev/blog/slices-intro' },
    reviewed
  }
};
