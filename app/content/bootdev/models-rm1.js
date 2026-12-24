import { p, go, note, quiz, retrieval, dive, step } from './shared.js';

// RM1 next-chapter lessons for "Programming Models" (bd-models), chapter 1:
// bits, types, and memory. Six new lessons complete the chapter count.
export const modelsRm1Lessons = [
  dive({
    id: 'bd-models-bits',
    number: 2,
    title: 'Bits are the alphabet of memory',
    summary: 'Memory stores bits: each one is 0 or 1. Group eight bits into a byte, and place values by powers of two.',
    language: 'go',
    level: 'intermediate',
    minutes: 30,
    tags: ['Go', 'Bits', 'Memory'],
    objectives: [
      'Explain why one byte has 256 possible values.',
      'Read a small binary number as powers of two.',
      'Use a left shift to multiply a whole number by two.'
    ],
    body: [
      p('Every value in memory is a pattern of bits. One bit has two states, 0 or 1. A byte holds eight bits, so it has 2^8 = 256 patterns. Everything else, from a small integer to a text character, is an agreement about how to read those bits.'),
      go(`package main

import "fmt"

func main() {
    value := 5
    fmt.Printf("%d in binary is %b\\n", value, value)
    fmt.Printf("1 << 3 = %d\\n", 1 << 3)
    fmt.Println(5&1, 5>>1)
}`, 'Binary 101 is 4 + 0 + 1. Shifting left by 3 turns 1 into 8; shifting right drops the low bit.', { label: 'Go' }),
      p('The position of a bit gives its weight: the rightmost bit is 1, the next is 2, then 4, 8, and so on. A left shift moves every bit toward a higher weight, so `x << 1` is the same as `x * 2` for non-negative whole numbers.'),
      note('Deep dive · bits are not numbers until you choose a type', 'The pattern 01000001 can mean the number 65 or the character A, depending on the type that reads it. The bits do not carry the meaning; the type supplies the rule.'),
      quiz('How many different values can one byte hold?', ['8', '16', '256', '1024'], 2, 'A byte has eight bits, and each bit has two states: 2^8 = 256 patterns.'),
      retrieval('What is the value of binary `101` and why?', '5, because the bits are 1*4 + 0*2 + 1*1 = 5.', 'Read from the right: 1, 2, 4, 8.')
    ],
    rule: { title: 'Bits are patterns with weights', text: 'A group of bits gets its value from the weights of its positions. Eight bits make a byte, which gives 256 patterns.' },
    trap: { title: 'Mixing up bits and bytes', text: 'A byte is eight bits, not one. When a size is written in bytes, the count of raw bit patterns is 256 times larger than the byte count.' },
    see: { title: 'binary beside decimal', text: 'Run the Go example and compare `value` with its `%b` output. The decimal 5 and binary 101 are two spellings of one bit pattern.' },
    ladder: ['Write the weights 1, 2, 4, 8 above the bits of `1011`.', 'Convert binary `101` to decimal without running code.', 'Predict the output of `5&1` and `5>>1` before you run the example.'],
    plan: ['Minutes 0–10: read how bit positions carry weights.', 'Minutes 10–20: predict and run the Go example.', 'Minutes 20–30: quiz, retrieval, checkpoint.'],
    checkpoint: { prompt: 'Print the decimal value of the binary string `101`.', language: 'python', starter: 'bits = "101"\n', expect: { kind: 'output', value: '5' }, hints: ['Python can convert a binary string with `int(bits, 2)`.', 'Print the result of `int(bits, 2)`.'], solution: 'bits = "101"\nprint(int(bits, 2))' },
    problem: 'bd-models-bit-mask',
    steps: [step('read', 'Bits and bytes', 'How eight bits make one byte.'), step('predict', 'Binary 101', 'Predict the decimal value before running.'), step('trace', 'Bit weights', 'Watch each arithmetic step build the value from bits.'), step('quiz', 'Byte values', 'Pick how many patterns fit in a byte.')]
  }),
  dive({
    id: 'bd-models-integers',
    number: 3,
    title: 'Integers have a width and a limit',
    summary: 'A fixed-width integer stores a limited range. Signed integers split the patterns between negative and positive values, and overflow wraps.',
    language: 'go',
    level: 'intermediate',
    minutes: 30,
    tags: ['Go', 'Integers', 'Overflow'],
    objectives: [
      'Name the range of a signed 8-bit integer.',
      'Explain why a wider integer costs more memory.',
      'Predict what happens when a signed integer passes its limit.'
    ],
    body: [
      p('An integer type fixes the number of bits each value uses. A signed 8-bit integer (`int8`) has 256 patterns: 128 for negative values and 128 for zero and positive values. Its range is -128 through 127. A wider type such as `int64` uses 64 bits and reaches much further, at the cost of eight bytes per value.'),
      go(`package main

import "fmt"

func main() {
    var small int8 = 126
    small = small + 1
    fmt.Println(small)
    small = small + 1
    fmt.Println(small)
}`, '126 + 1 is 127, the largest int8. One more addition wraps around to -128.', { label: 'Go' }),
      p('Signed integers usually use two\'s complement: the highest bit gives the sign, and adding one at the largest positive value wraps to the smallest negative value. The operation does not fail at run time; the width decides the result. Choose a type wide enough for the range you need.'),
      note('Deep dive · width is a trade-off, not a detail', 'A narrow integer saves space in memory and in files, but it clips values sooner. A wide integer holds more, but every value costs more bytes and more work to move.'),
      quiz('What is the range of a signed 8-bit integer?', ['0 to 255', '-127 to 127', '-128 to 127', '-256 to 255'], 2, 'The 256 patterns of a signed byte cover -128 through 127.'),
      retrieval('Why does an `int8` reach 127 but not 128?', 'It has eight bits and one pattern is used for each sign, so the largest signed value is 2^7 - 1 = 127.', 'Seven bits hold the magnitude; one bit holds the sign.')
    ],
    rule: { title: 'Width sets the range', text: 'A fixed-width integer can hold only the values its bits encode. Signed types give half their patterns to negative values.' },
    trap: { title: 'Assuming integers never wrap', text: 'Passing the maximum of a narrow integer wraps to the minimum instead of raising an error. Pick a width that fits the largest value the program can produce.' },
    see: { title: 'the limit in the output', text: 'Run the Go example: the first print is 127 and the second is -128. The width stayed the same; only the stored bits changed.' },
    ladder: ['Write the range for `int8` and for `int16`.', 'Predict the second print in the Go example.', 'Decide which Go type fits a count that can reach 50,000.'],
    plan: ['Minutes 0–10: read how width fixes the range.', 'Minutes 10–20: predict and run the overflow example.', 'Minutes 20–30: quiz, retrieval, checkpoint.'],
    checkpoint: { prompt: 'Print the largest signed 8-bit integer, which is 2^7 - 1.', language: 'python', starter: 'largest = 0\n', expect: { kind: 'output', value: '127' }, hints: ['Use the expression `2 ** 7 - 1`.', 'Print the value you compute.'], solution: 'largest = 2 ** 7 - 1\nprint(largest)' },
    problem: 'bd-models-int-range',
    steps: [step('read', 'Width and limits', 'How bits decide the range of an integer.'), step('predict', 'At the limit', 'Predict what follows 127 in an int8.'), step('trace', 'Reaching 127', 'Watch the value move from 126 to the limit and measure the gap.'), step('quiz', 'Signed ranges', 'Pick the range of int8.')]
  }),
  dive({
    id: 'bd-models-floats',
    number: 4,
    title: 'Floats trade exactness for range',
    summary: 'A float stores a sign, an exponent, and a fraction. That covers huge and tiny values, but most decimal fractions cannot be stored exactly.',
    language: 'go',
    level: 'intermediate',
    minutes: 30,
    tags: ['Go', 'Floats', 'Precision'],
    objectives: [
      'Explain why 0.1 + 0.2 is not exactly 0.3 in a float.',
      'Compare floats with a tolerance instead of equality.',
      'Choose a float when approximate magnitude is enough.'
    ],
    body: [
      p('A floating-point number stores a value like scientific notation in binary: a sign, an exponent, and a fraction. This makes very large and very small numbers fit in a fixed number of bits. The catch is that fractions such as one tenth have no exact binary spelling, just as one third has no exact decimal spelling.'),
      go(`package main

import "fmt"

func main() {
    var price float64 = 0.1
    var fee float64 = 0.2
    total := price + fee
    fmt.Println(total)
    fmt.Println(total == 0.3)
}`, 'The sum prints 0.30000000000000004 and the equality check is false.', { label: 'Go' }),
      p('A float64 gives about 15 to 17 significant decimal digits. That is plenty for measurements and graphics, and wrong for exact money. Compare floats by checking that their difference is small, or store money as an integer count of cents.'),
      note('Deep dive · equality is too strict for floats', 'Rounding makes two floats that mathematically should match differ in the last bit. A tolerance such as `math.Abs(a - b) < 1e-9` asks whether they are close enough for the job.'),
      quiz('What does `0.1 + 0.2 == 0.3` return for float64 values in Go?', ['true', 'false', 'A compile error', '0.3'], 1, '0.1 and 0.2 are rounded binary fractions, so their sum is a tiny bit larger than the nearest float to 0.3.'),
      retrieval('Why can two floats that should be equal compare as different?', 'Both values are rounded to the nearest representable binary fraction, and the rounded results can differ by a tiny amount.', 'Think about one third in decimal, then move to one tenth in binary.')
    ],
    rule: { title: 'Floats approximate real numbers', text: 'A float covers a wide range by storing a rounded fraction. Use tolerance comparison, and keep exact quantities in integers.' },
    trap: { title: 'Using floats for money', text: 'Cents are integers. Two float additions can drift away from an exact total, so store money as `int` cents and format the decimal only for display.' },
    see: { title: 'the tiny difference', text: 'Run the Go example and read the last digits of the sum. Then subtract 0.3 from the sum and see that the difference is small but not zero.' },
    ladder: ['Predict whether `0.1 + 0.2` is exactly `0.3`.', 'Change `0.1` and `0.2` to `0.5` and `0.25` and predict the comparison.', 'Write a comparison that accepts a small difference.'],
    plan: ['Minutes 0–10: read how a float stores a value.', 'Minutes 10–20: predict and run the rounding example.', 'Minutes 20–30: quiz, retrieval, checkpoint.'],
    checkpoint: { prompt: 'Print `True` when 0.1 + 0.2 and 0.3 differ by less than 1e-9.', language: 'python', starter: 'a = 0.1 + 0.2\nb = 0.3\n', expect: { kind: 'output', value: 'True' }, hints: ['Subtract one value from the other and take `abs(...)`.', 'Print `abs(a - b) < 1e-9`.'], solution: 'a = 0.1 + 0.2\nb = 0.3\nprint(abs(a - b) < 1e-9)' },
    problem: 'bd-models-close-enough',
    steps: [step('read', 'Sign, exponent, fraction', 'How a float spends its bits.'), step('predict', 'One tenth plus two tenths', 'Predict the equality result.'), step('trace', 'Rounding gap', 'Watch the sum exceed the expected value and print the comparison.'), step('quiz', 'Float equality', 'Pick what strict equality does for 0.1 + 0.2.')]
  }),
  dive({
    id: 'bd-models-text',
    number: 5,
    title: 'Text is bytes plus an encoding',
    summary: 'Text is stored as bytes. An encoding maps each character to one or more bytes; UTF-8 uses one byte for ASCII and more for other characters.',
    language: 'go',
    level: 'intermediate',
    minutes: 30,
    tags: ['Go', 'Strings', 'UTF-8'],
    objectives: [
      'Tell a byte count from a character count.',
      'Explain why UTF-8 needs more than one byte for some characters.',
      'Use a rune count when you need the number of characters.'
    ],
    body: [
      p('A string in memory is a sequence of bytes plus an encoding rule that says how to read them. UTF-8 reads one byte for the ASCII letters, digits, and punctuation. Characters outside ASCII, such as `é`, take two or more bytes. So one text string can have fewer characters than bytes.'),
      go(`package main

import (
    "fmt"
    "unicode/utf8"
)

func main() {
    word := "café"
    fmt.Println(len(word))
    fmt.Println(utf8.RuneCountInString(word))
}`, '`len` counts bytes and returns 5. `RuneCountInString` counts characters and returns 4.', { label: 'Go' }),
      p('Go strings are read-only byte slices; indexing a string gives a byte, not a character. Range over a string or use `utf8.RuneCountInString` when the unit is a character. If you only care about bytes on disk or on the network, `len` is the number you need.'),
      note('Deep dive · slicing a string can split a character', 'Because `é` takes two bytes, slicing a UTF-8 string at an arbitrary byte index can cut it in half. Slice bytes only at known boundaries, or work with runes.'),
      quiz('How many bytes does the string `"café"` use in UTF-8?', ['4', '5', '6', '8'], 1, 'The letters c, a, and f take one byte each; é takes two bytes, for five bytes total.'),
      retrieval('What is the difference between the length of a string in bytes and its length in characters?', 'Bytes are the storage units; characters (runes) are the decoded text units. In UTF-8, non-ASCII characters can take several bytes.', 'The encoding decides how many bytes one character uses.')
    ],
    rule: { title: 'Bytes store text, encoding reads it', text: 'A string is bytes plus an encoding. `len` counts bytes; a rune count tells you how many characters the bytes represent.' },
    trap: { title: 'Assuming one character is one byte', text: 'In UTF-8, characters such as `é` take two bytes. Code that checks length for a field limit must say whether the limit is bytes or characters.' },
    see: { title: 'two counts, one word', text: 'Run the Go example and compare `len(word)` with the rune count. The gap is the extra byte that `é` needs.' },
    ladder: ['Count the bytes and characters in `café` by hand.', 'Predict `len("é")` in Go.', 'Write a Go expression that counts the characters in a string.'],
    plan: ['Minutes 0–10: read bytes versus characters.', 'Minutes 10–20: predict and run the UTF-8 example.', 'Minutes 20–30: quiz, retrieval, checkpoint.'],
    checkpoint: { prompt: 'Print the number of UTF-8 bytes in `café`.', language: 'python', starter: 'word = "café"\n', expect: { kind: 'output', value: '5' }, hints: ['Encode the string as UTF-8 bytes first.', 'Use `len(word.encode("utf-8"))`.'], solution: 'word = "café"\nprint(len(word.encode("utf-8")))' },
    problem: 'bd-models-utf8-length',
    steps: [step('read', 'Bytes and encoding', 'How bytes become text.'), step('predict', 'Bytes in café', 'Predict the byte count before running.'), step('trace', 'Bytes vs runes', 'Compare the byte count with the character count.'), step('quiz', 'UTF-8 size', 'Pick the byte size of café.')]
  }),
  dive({
    id: 'bd-models-values',
    number: 6,
    title: 'Every value has a type and a size',
    summary: 'A type decides how many bytes a value uses and how those bytes are read. Fixed-width types keep memory sizes predictable across machines.',
    language: 'go',
    level: 'intermediate',
    minutes: 30,
    tags: ['Go', 'Types', 'Sizes'],
    objectives: [
      'Name the byte size of `byte`, `int32`, and `float64`.',
      'Explain why an array of values costs `count * size` bytes.',
      'Choose a fixed-width type when data is written to disk or sent over a network.'
    ],
    body: [
      p('A type is a contract for two things: how many bytes a value takes, and how those bytes are interpreted. A `byte` is one byte, an `int32` is four, and a `float64` is eight. The `int` type is the size of a machine word (usually eight bytes on a 64-bit machine), so use fixed-width types when the layout must not change between machines.'),
      go(`package main

import (
    "fmt"
    "unsafe"
)

func main() {
    fmt.Println(unsafe.Sizeof(int32(0)))
    fmt.Println(unsafe.Sizeof(float64(0)))
    fmt.Println(unsafe.Sizeof(byte(0)))
}`, 'Prints 4, 8, and 1: the sizes of int32, float64, and byte values.', { label: 'Go' }),
      p('The size of a value multiplies when values are stored together. Four int64 values need 4 * 8 = 32 bytes, plus any padding the layout adds for alignment. When you design a struct or a file format, count the bytes each field needs instead of guessing from the field name.'),
      note('Deep dive · alignment can add padding', 'The compiler often inserts unused bytes so each field starts at an address that matches its size. A struct can therefore be larger than the sum of its fields. Use `unsafe.Sizeof` to measure the real total.'),
      quiz('Which Go type is guaranteed to be exactly one byte?', ['int', 'byte', 'float64', 'string'], 1, '`byte` is an alias for `uint8`, so it is always one byte.'),
      retrieval('Why does a type need both a size and a meaning?', 'The size says how many bytes the value occupies; the meaning says how to read those bytes, such as a signed integer or a floating-point number.', 'One is the space, the other is the rule.')
    ],
    rule: { title: 'Type gives size and meaning', text: 'A type fixes the byte width and the interpretation of a value. Fixed-width types keep layouts stable across machines.' },
    trap: { title: 'Counting field names, not bytes', text: 'Four values of an 8-byte type take 32 bytes before padding, not four bytes. Add the widths of the fields when you estimate memory or a wire format.' },
    see: { title: 'measure the size', text: 'Run the Go example and match each printed size to its type. Then multiply 4 by the size of float64 to see four values take 32 bytes.' },
    ladder: ['List the sizes of `byte`, `int32`, and `float64`.', 'Calculate the bytes for five `int32` values.', 'Explain when `int` is a poor choice for a file format.'],
    plan: ['Minutes 0–10: read how types fix size and meaning.', 'Minutes 10–20: run the size example and multiply by counts.', 'Minutes 20–30: quiz, retrieval, checkpoint.'],
    checkpoint: { prompt: 'Print 8, the size of a float64 in bytes.', language: 'python', starter: 'sizes = {"int32": 4}\n', expect: { kind: 'output', value: '8' }, hints: ['Add `"float64": 8` to the size table.', 'Print `sizes["float64"]`.'], solution: 'sizes = {"int32": 4, "float64": 8}\nprint(sizes["float64"])' },
    problem: 'bd-models-size-table',
    steps: [step('read', 'Size and meaning', 'What a type promises about bytes.'), step('predict', 'Total bytes', 'Predict the bytes for four 8-byte values.'), step('trace', 'Count times width', 'Watch the count and width multiply into total bytes.'), step('quiz', 'One-byte type', 'Pick the Go type guaranteed to be one byte.')]
  }),
  dive({
    id: 'bd-models-memory',
    number: 7,
    title: 'Memory is a line of numbered bytes',
    summary: 'Memory is one long array of bytes, each with an address. An item\'s address is the base plus its index times its size.',
    language: 'go',
    level: 'intermediate',
    minutes: 30,
    tags: ['Go', 'Memory', 'Addresses'],
    objectives: [
      'Explain byte addressing with a base and an offset.',
      'Compute the offset of an indexed item from its width.',
      'Predict where fixed-width elements start in a slice or array.'
    ],
    body: [
      p('Memory is a flat line of bytes. Every byte has a numeric address, and an array or slice starts at some base address. The address of item `i` is `base + i * itemSize`. If each item is four bytes, item 3 starts 12 bytes after the base.'),
      go(`package main

import "fmt"

func main() {
    index := 3
    width := 4
    offset := index * width
    fmt.Println(offset)
    data := []byte{1, 2, 3, 4}
    fmt.Println(len(data), data[0], data[3])
}`, 'Item 3 starts at byte offset 12. The byte slice holds four values, and the first and last are 1 and 4.', { label: 'Go' }),
      p('The same arithmetic explains why an array lookup is fast: once the base and width are known, one multiply and one add give the address. It also explains bounds checks: the index must keep `index * width` inside the array.'),
      note('Deep dive · offsets are not addresses on their own', 'An offset is measured from a base. Two slices can have the same offset 12 and different addresses if their bases differ. Always keep track of which base an offset belongs to.'),
      quiz('If each item is 4 bytes, what is the byte offset of item index 3 from the base?', ['7', '12', '16', '3'], 1, 'Offset = index * size = 3 * 4 = 12 bytes.'),
      retrieval('How do you compute the address of item `i` in an array?', 'Start at the base address and add `i * itemSize`: `base + i * size`.', 'Index times width, then add the start.')
    ],
    rule: { title: 'Base plus index times size', text: 'Memory is byte-addressed. The offset of an indexed item is its index multiplied by the size of each item.' },
    trap: { title: 'Adding the index to the base', text: 'Adding an index directly skips the item width and lands inside another value when the width is more than one byte. Multiply by the width first.' },
    see: { title: 'offset arithmetic', text: 'Run the Go example and check that offset 12 equals 3 * 4. Draw four boxes of four bytes each and label the start of each box 0, 4, 8, 12.' },
    ladder: ['Compute the offset of item 5 when each item is 2 bytes.', 'Draw three 4-byte slots and label their starting offsets.', 'Explain why a bounds check must use the item count as well as the byte width.'],
    plan: ['Minutes 0–10: read byte addressing and offsets.', 'Minutes 10–20: predict and run the offset example.', 'Minutes 20–30: quiz, retrieval, checkpoint.'],
    checkpoint: { prompt: 'Print the byte offset of index 5 when each item is 2 bytes.', language: 'python', starter: 'index = 5\nwidth = 2\n', expect: { kind: 'output', value: '10' }, hints: ['Multiply index by width.', 'Print `index * width`.'], solution: 'index = 5\nwidth = 2\nprint(index * width)' },
    problem: 'bd-models-offset',
    steps: [step('read', 'Bytes with addresses', 'How base, index, and size define an offset.'), step('predict', 'Offset for index 3', 'Predict the offset before running.'), step('trace', 'Offset growth', 'Watch each index move add one item width.'), step('quiz', 'Offset formula', 'Pick the correct offset for index 3 with 4-byte items.')]
  })
];
