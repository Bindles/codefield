import { authoredProblem } from '../building-blocks.js';

// RM1 graded problems for the new chapter 1 lessons in "Programming Models".
export const modelsRm1Problems = [
  authoredProblem({
    language: 'python',
    id: 'bd-models-bit-mask',
    title: 'Read one bit by position',
    statement: 'Return the value of the bit at `position` in `number`, where position 0 is the least significant bit. Return 0 or 1.',
    difficulty: 'Easy',
    functionName: 'bitAt',
    params: [{ name: 'number', type: 'integer' }, { name: 'position', type: 'integer' }],
    returns: { type: 'integer' },
    tags: ['Models', 'Bits', 'Shift'],
    examples: [
      { input: 'number = 5, position = 0', output: '1' },
      { input: 'number = 5, position = 1', output: '0' }
    ],
    constraints: ['0 <= number <= 1000000', '0 <= position <= 30'],
    hints: ['Shift `number` right by `position` so the wanted bit moves to the rightmost place.', 'Mask the result with `& 1`.'],
    explanation: '`number >> position` moves the chosen bit to position 0. `& 1` keeps only that bit, so the result is always 0 or 1.',
    starter: 'def bitAt(number, position):\n    return 0\n',
    solution: 'def bitAt(number, position):\n    return (number >> position) & 1\n',
    tests: [
      { args: [5, 0], expected: 1 },
      { args: [5, 1], expected: 0 },
      { args: [5, 2], expected: 1, hidden: true },
      { args: [8, 3], expected: 1, hidden: true }
    ]
  }),
  authoredProblem({
    language: 'python',
    id: 'bd-models-int-range',
    title: 'Range of a signed integer',
    statement: 'Return the smallest and largest values a signed two\'s-complement integer of `bits` bits can hold, as `[minimum, maximum]`.',
    difficulty: 'Easy',
    functionName: 'signedRange',
    params: [{ name: 'bits', type: 'integer' }],
    returns: { type: 'integer[]' },
    tags: ['Models', 'Integers', 'Range'],
    examples: [
      { input: 'bits = 8', output: '[-128, 127]' },
      { input: 'bits = 4', output: '[-8, 7]' }
    ],
    constraints: ['1 <= bits <= 63'],
    hints: ['One pattern represents zero and the positive side uses one bit for the sign.', 'The maximum is `2 ** (bits - 1) - 1` and the minimum is its negative minus one.'],
    explanation: 'A signed `bits`-bit integer has one sign bit and `bits - 1` magnitude bits. The range is `-(2^(bits-1))` through `2^(bits-1) - 1`; for 8 bits that is -128 through 127.',
    starter: 'def signedRange(bits):\n    return [0, 0]\n',
    solution: 'def signedRange(bits):\n    limit = 2 ** (bits - 1)\n    return [-limit, limit - 1]\n',
    tests: [
      { args: [8], expected: [-128, 127] },
      { args: [4], expected: [-8, 7] },
      { args: [1], expected: [-1, 0], hidden: true },
      { args: [16], expected: [-32768, 32767], hidden: true }
    ]
  }),
  authoredProblem({
    language: 'python',
    id: 'bd-models-close-enough',
    title: 'Compare floats with a tolerance',
    statement: 'Return true when `a` and `b` differ by at most `epsilon`. Use an absolute difference so the order of the inputs does not matter.',
    difficulty: 'Easy',
    functionName: 'closeEnough',
    params: [{ name: 'a', type: 'number' }, { name: 'b', type: 'number' }, { name: 'epsilon', type: 'number' }],
    returns: { type: 'boolean' },
    tags: ['Models', 'Floats', 'Precision'],
    examples: [
      { input: 'a = 0.1 + 0.2, b = 0.3, epsilon = 1e-9', output: 'true' },
      { input: 'a = 1.0, b = 1.1, epsilon = 0.01', output: 'false' }
    ],
    constraints: ['epsilon >= 0'],
    hints: ['Subtract the two values and take the absolute value.', 'Compare `abs(a - b) <= epsilon`.'],
    explanation: 'Floating-point operations round, so `0.1 + 0.2` is close to but not exactly `0.3`. `abs(a - b) <= epsilon` accepts tiny rounding differences while still rejecting real gaps.',
    starter: 'def closeEnough(a, b, epsilon):\n    return False\n',
    solution: 'def closeEnough(a, b, epsilon):\n    return abs(a - b) <= epsilon\n',
    tests: [
      { args: [0.1 + 0.2, 0.3, 1e-9], expected: true },
      { args: [1.0, 1.1, 0.01], expected: false },
      { args: [5.0, 5.0, 0.0], expected: true, hidden: true },
      { args: [2.0, 2.0001, 0.001], expected: true, hidden: true }
    ]
  }),
  authoredProblem({
    language: 'python',
    id: 'bd-models-utf8-length',
    title: 'Count UTF-8 bytes',
    statement: 'Return how many bytes `text` uses when encoded as UTF-8. Non-ASCII characters can take more than one byte.',
    difficulty: 'Easy',
    functionName: 'utf8Length',
    params: [{ name: 'text', type: 'string' }],
    returns: { type: 'integer' },
    tags: ['Models', 'Text', 'UTF-8'],
    examples: [
      { input: 'text = "café"', output: '5' },
      { input: 'text = "cat"', output: '3' }
    ],
    constraints: ['0 <= len(text) <= 10000'],
    hints: ['Encode the string with `text.encode("utf-8")`.', 'Return the length of the encoded bytes.'],
    explanation: 'UTF-8 uses one byte for ASCII letters and two bytes for `é`. `len(text.encode("utf-8"))` counts the stored bytes, so `"café"` needs 5 bytes for its 4 characters.',
    starter: 'def utf8Length(text):\n    return 0\n',
    solution: 'def utf8Length(text):\n    return len(text.encode("utf-8"))\n',
    tests: [
      { args: ['café'], expected: 5 },
      { args: ['cat'], expected: 3 },
      { args: [''], expected: 0, hidden: true },
      { args: ['é'], expected: 2, hidden: true }
    ]
  }),
  authoredProblem({
    language: 'python',
    id: 'bd-models-size-table',
    title: 'Look up a type size in bytes',
    statement: 'Return the size in bytes for these Go type names: `byte` and `bool` are 1, `int32` and `float32` are 4, `int64` and `float64` are 8. Return 0 for an unknown name.',
    difficulty: 'Easy',
    functionName: 'sizeOf',
    params: [{ name: 'typeName', type: 'string' }],
    returns: { type: 'integer' },
    tags: ['Models', 'Types', 'Sizes'],
    examples: [
      { input: 'typeName = "float64"', output: '8' },
      { input: 'typeName = "int32"', output: '4' }
    ],
    constraints: ['typeName is a lowercase identifier'],
    hints: ['Use a dictionary that maps each type name to its byte size.', 'Return `sizes.get(typeName, 0)` so an unknown name gives 0.'],
    explanation: 'A fixed-width type has a known size: `byte` and `bool` take 1 byte, 32-bit types take 4, and 64-bit types take 8. A lookup table turns those names into sizes.',
    starter: 'def sizeOf(typeName):\n    return 0\n',
    solution: 'def sizeOf(typeName):\n    sizes = {"byte": 1, "bool": 1, "int32": 4, "float32": 4, "int64": 8, "float64": 8}\n    return sizes.get(typeName, 0)\n',
    tests: [
      { args: ['byte'], expected: 1 },
      { args: ['float64'], expected: 8 },
      { args: ['int32'], expected: 4, hidden: true },
      { args: ['bool'], expected: 1, hidden: true }
    ]
  }),
  authoredProblem({
    language: 'python',
    id: 'bd-models-offset',
    title: 'Compute a byte offset',
    statement: 'Each item in a contiguous array takes `width` bytes. Return the byte offset of item `index` from the start of the array.',
    difficulty: 'Easy',
    functionName: 'byteOffset',
    params: [{ name: 'index', type: 'integer' }, { name: 'width', type: 'integer' }],
    returns: { type: 'integer' },
    tags: ['Models', 'Memory', 'Addresses'],
    examples: [
      { input: 'index = 3, width = 4', output: '12' },
      { input: 'index = 0, width = 8', output: '0' }
    ],
    constraints: ['0 <= index <= 100000', '1 <= width <= 64'],
    hints: ['Each earlier item takes one full `width` of bytes.', 'Multiply `index` by `width`.'],
    explanation: 'Item 0 starts at offset 0, item 1 at `width`, and item `i` at `i * width`. For index 3 and width 4, the offset is 12 bytes.',
    starter: 'def byteOffset(index, width):\n    return 0\n',
    solution: 'def byteOffset(index, width):\n    return index * width\n',
    tests: [
      { args: [3, 4], expected: 12 },
      { args: [0, 8], expected: 0 },
      { args: [5, 2], expected: 10, hidden: true },
      { args: [10, 1], expected: 10, hidden: true }
    ]
  })
];
