import { RUSTLINGS_MARKER, RUSTLINGS_TOPICS } from './original-data.js';
import { p, rust, note, quiz, retrieval, drill, lab, containsCheckpoint, checkpoint, hintChunks } from './shared.js';

// The official Rustlings information is intentionally kept in original-data.js.
// This module only adds the reading frame: one topic at a time, every upstream
// exercise as an editor lab, and one short retention check.
const deepDive = {
  intro: 'Rustlings begins with a deliberate act: run the file, read the result, and change one thing. That loop is the real prerequisite. The first two exercises teach you how to work, not what to memorize.',
  variables: 'A binding is a promise about a name. `let` creates it, `mut` says its value may change, and a second `let` shadows the first with a new promise. Rustlings makes each of those decisions visible with a compiler error.',
  functions: 'A function signature is a contract, and the body must produce the promised value on every returning path. Many of these exercises are fixed by noticing a missing call, a wrong argument, or a tail expression that ended with a semicolon.',
  if: 'An `if` in Rust is an expression. Both branches must produce the same type, and the chosen value can initialize a binding. The exercises move from conditional execution to conditional values.',
  'primitive-types': 'Scalars, tuples, and arrays make representation concrete. Tuple positions are reached with `.0`, arrays have a length in their type, and every index is checked at runtime. These exercises are small on purpose: the shape is the lesson.',
  vecs: 'A vector owns a growable heap buffer. Growing it requires `mut`; reading it through a slice borrows the buffer without taking ownership. The two exercises contrast those permissions.',
  'move-semantics': 'Assignment and function calls move owning values unless the type is `Copy`. A borrow lets a helper read or mutate without taking responsibility. Rustlings walks through the same value from several ownership positions so the rule becomes physical.',
  structs: 'A struct names a product of fields; an `impl` block attaches behavior. The receiver (`self`, `&self`, `&mut self`) states what the method does to the value, and derives supply only the traits the tests request.',
  enums: 'An enum names alternatives, and each variant can carry its own data. A `match` must cover every alternative, which turns a forgotten case into a compile error instead of a late-night bug. These exercises build and consume small enum models.',
  strings: '`String` owns UTF-8 bytes; `&str` borrows a view of them. A function that only reads should usually accept `&str`, because a String, a literal, and a slice all coerce to it. The exercises make the owned/borrowed boundary visible.',
  modules: 'A module is a namespace and a privacy boundary. `pub` exposes an item to the parent, and a path says where to find it. Rustlings shows how a small crate can hide its internals while leaving one intentional door open.',
  hashmaps: 'A hash map answers “what is the value for this key?” in expected constant time. The entry API lets you decide presence and mutation in one operation, which is why it appears in counting and grouping code. The exercises build those patterns by hand.',
  options: '`Option<T>` makes absence a value. `Some` carries a value; `None` is the honest answer when there is nothing. Matching, `if let`, and combinators each choose a different verb for handling it.',
  'error-handling': 'A `Result` carries success or a reason for failure. The `?` operator propagates with an automatic `From` conversion, while custom error types name the recovery paths a caller can distinguish. The final error exercises move from panics to typed failures.',
  generics: 'A generic function is one implementation for a family of types. The bound says which operations the body may use, and the caller gets a concrete monomorphized version. Rustlings starts with a type parameter and ends with a generic operation.',
  traits: 'A trait describes behavior independently of a concrete type. An implementation supplies the behavior, and a trait bound lets a function accept anything that satisfies it. The exercises include defining traits, implementing them, and using trait objects.',
  lifetimes: 'A lifetime is a relationship between references, not a duration on a clock. Elision gives the common cases names for free; when two inputs could supply an output reference, you must say which one. The exercises make that relationship explicit.',
  tests: 'A test is executable evidence. `assert_eq!` shows both values, a test module keeps helpers close to the code, and a failing test should fail for the reason you intended. Rustlings asks you to write and repair the evidence, not just the function.',
  iterators: 'An iterator is a state machine that yields values. Adapters such as `map` and `filter` are lazy; a consumer such as `collect` or `sum` drives the machine. Once the chain clicks, manual index loops start to look like extra state to maintain.',
  'smart-pointers': '`Box` owns a heap value, `Rc` shares ownership on one thread, and `RefCell` moves borrow checking to runtime. Each is an answer to a specific ownership problem, not a default. Rustlings uses them to build recursive and shared structures.',
  threads: 'A spawned thread takes ownership of what it captures with `move`. Joining waits for it, and a channel transfers values between threads. The compiler checks the sharing rules before the program runs; the exercises make those rules tangible.',
  macros: 'A declarative macro matches syntax and expands to ordinary Rust. It is useful when a function cannot express the call site, such as a variadic constructor or a custom assertion. The exercises range from fixing a macro to writing one.',
  clippy: 'Clippy is a second reader: it looks for idioms that compile but communicate less clearly. These three files are shown as source because this reader does not invoke Clippy. Read each lint, make the smaller repair, and compare the intent.',
  conversions: '`From` is a total conversion and gives `Into` for free. `TryFrom` is fallible and makes the validation explicit. `as` is a bit-level request, not a checked conversion. The final section connects the error and trait ideas from the whole course.',
  quizzes: 'The three upstream quizzes are integration tests in disguise. Each one combines variables, flow, collections, errors, and traits from the preceding sections. Treat them as a chance to read the whole file before changing a line.'
};

const quizBank = {
  intro: ['What is the core Rustlings loop?', ['Memorize every chapter first', 'Run, read the diagnostic, change one thing, run again', 'Copy the solution immediately', 'Only read the source'], 1, 'Rustlings is a practice loop: the compiler and tests give fast feedback, and you make one deliberate change at a time.'],
  variables: ['What is the difference between `mut` and shadowing?', ['They are identical', '`mut` changes one binding; shadowing creates a new binding', 'Shadowing requires a type annotation', '`mut` only works for numbers'], 1, 'A mutable binding keeps its type and identity. Shadowing introduces a new binding that may even have a different type.'],
  functions: ['What does a semicolon after a function’s final expression do?', ['Returns the value', 'Makes the block produce `()`', 'Clones the value', 'Marks the function public'], 1, 'A trailing semicolon turns the expression into a statement, so the block returns unit.'],
  if: ['What must be true of the two branches of an `if` expression used as a value?', ['They must print the same text', 'They must have the same type', 'They must both be empty', 'They must call a function'], 1, 'The result has one type, so both branches must produce a value of that type.'],
  'primitive-types': ['How do you access the second element of a tuple `pair`?', ['pair[1]', 'pair.1', 'pair.get(1)', 'pair.second'], 1, 'Tuple fields are accessed with dot notation and a zero-based position; `pair.1` is the second field.'],
  vecs: ['Which method returns `Option<&T>` instead of panicking on an invalid index?', ['values[index]', 'values.get(index)', 'values.pop()', 'values.first_mut()'], 1, '`get` returns `Option`, which lets the caller handle a missing position without a panic.'],
  'move-semantics': ['What happens to a `String` after it is passed by value to a function?', ['It is copied', 'It is moved and the caller cannot use it', 'It becomes a reference', 'It is leaked'], 1, 'A String owns a heap buffer; passing it by value transfers ownership, so the caller binding is invalid afterward.'],
  structs: ['Which receiver should a read-only method use?', ['self', '&self', '&mut self', 'static self'], 1, '`&self` borrows the value immutably, leaving the caller free to use it again after the call.'],
  enums: ['What does an exhaustive `match` guarantee?', ['Every arm prints output', 'Every possible variant is handled', 'The enum is Copy', 'The match returns unit'], 1, 'The compiler rejects a match that leaves a variant unhandled, so adding a variant reveals every place that needs a decision.'],
  strings: ['Which parameter type accepts both a `String` and a string literal without taking ownership?', ['String', '&String', '&str', 'Vec<u8>'], 2, 'A `&str` parameter accepts a borrowed String, a literal, and a slice; `&String` accepts only a String.'],
  modules: ['What does `pub` do on an item inside a module?', ['Makes it visible outside that module boundary', 'Runs it at startup', 'Makes it mutable', 'Imports it automatically'], 0, 'Privacy is per module; `pub` opens the item to the parent path, while private items remain internal.'],
  hashmaps: ['Why is the entry API useful for counting?', ['It sorts the keys', 'It lets presence and mutation share one lookup', 'It makes values Copy', 'It removes duplicates automatically'], 1, 'The entry API returns a handle for the key, so you can insert a default or update the existing value without a second lookup.'],
  options: ['What does `Option<T>` represent?', ['A value that may be absent', 'An error message', 'A heap allocation', 'A thread handle'], 0, '`Some(value)` carries a value and `None` represents absence; the caller must handle both.'],
  'error-handling': ['What conversion does the `?` operator apply to an error?', ['`Into`/`From`', '`Clone`', '`Display`', '`Eq`'], 0, '`?` returns `Err(From::from(error))`, which is why the function’s error type needs a matching `From` implementation.'],
  generics: ['What does a trait bound on a generic parameter allow?', ['Any operation at all', 'Only operations the bound guarantees', 'Implicit casting', 'Runtime reflection'], 1, 'The bound is the set of capabilities the body may use; without it, the compiler assumes almost nothing.'],
  traits: ['What does an `impl Trait for Type` block provide?', ['A new type', 'The trait’s behavior for that type', 'A module path', 'A lifetime'], 1, 'The implementation supplies the method bodies that make the type satisfy the trait.'],
  lifetimes: ['What is a lifetime annotation really describing?', ['A timer', 'A relationship between references', 'A heap allocation size', 'A thread’s duration'], 1, 'Lifetimes tell the compiler how long references must remain valid relative to one another.'],
  tests: ['Which assertion shows both values when it fails?', ['assert!(x)', 'assert_eq!(left, right)', 'panic!()', 'println!()'], 1, '`assert_eq!` prints both sides on failure, making the mismatch much easier to diagnose.'],
  iterators: ['When does a lazy iterator adapter such as `map` actually run?', ['Immediately on creation', 'When a consumer drives it', 'When the variable is dropped', 'At compile time'], 1, 'Adapters build a pipeline; a consumer such as `collect`, `sum`, or `for` pulls values through it.'],
  'smart-pointers': ['Which smart pointer provides shared ownership on a single thread?', ['Box', 'Rc', 'Arc', 'Cow'], 1, '`Rc<T>` keeps a reference count and shares ownership; `Arc` is the thread-safe counterpart.'],
  threads: ['Why does a thread closure often need `move`?', ['To make it faster', 'To take ownership of captured values instead of borrowing them', 'To make the thread async', 'To join automatically'], 1, 'A spawned thread may outlive the enclosing scope, so it cannot borrow short-lived locals; `move` transfers the captures.'],
  macros: ['What is `macro_rules!` used for?', ['Defining a declarative macro by matching syntax', 'Declaring a new crate', 'Running a test', 'Defining a lifetime'], 0, '`macro_rules!` matches token patterns and expands them into Rust code at compile time.'],
  clippy: ['Which is the idiomatic replacement for `text.len() > 0` on a string slice?', ['`text.length() != 0`', '`!text.is_empty()`', '`text != ""`', '`text.count() > 0`'], 1, '`is_empty` states the intent directly and avoids a comparison against a derived length.'],
  conversions: ['Which trait should a fallible conversion implement?', ['From', 'Into', 'TryFrom', 'AsRef'], 2, '`TryFrom` returns a `Result`, which makes the failure case part of the type. `From` is for total conversions.'],
  quizzes: ['What is the best first move on a quiz that does not compile?', ['Rewrite the whole file', 'Read the first error and identify the smallest broken promise', 'Delete the tests', 'Add `unwrap` everywhere'], 1, 'Quizzes combine ideas, but the compiler still reports one root cause first. Fix that before chasing later errors.']
};

const problemCycle = [
  'rlb-greet', 'rlb-clamp', 'rlb-running-total', 'rlb-longest-word',
  'rlb-shape-area', 'rlb-parse-port', 'rlb-normalize', 'rlb-word-count',
  'rlb-safe-divide', 'rlb-top-k', 'rlb-parallel-sum', 'rlb-capstone-report'
];

export const tutorials = RUSTLINGS_TOPICS.map((topic, index) => {
  const count = topic.exercises.length;
  const runnable = topic.exercises.filter(exercise => exercise.kind !== 'source');
  const sections = [
    p(`This is the complete **${topic.title}** section of the official Rustlings 6.5.0 course, represented in the Codefield editor. ${topic.blurb}`),
    note('How this port works', 'Every runnable lab keeps the upstream starter file and adds a small harness that runs its original tests (or its original `main`) and prints a success marker. Fix the starter until the marker appears. The upstream hint is available in the nudge panel, and the reference solution is hidden until you ask for it. Three Clippy exercises are shown as source because this reader does not invoke Clippy.', 'note'),
    p(deepDive[topic.id] || topic.blurb),
    p(`This section contains ${count} exercise${count === 1 ? '' : 's'}: ${topic.exercises.map(exercise => '`' + exercise.name + '`').join(', ')}. Work in order. When a file fails to compile, read only the first error before editing; most later errors are consequences of the first unresolved type or ownership fact.`)
  ];

  for (const exercise of runnable) {
    const testNote = exercise.kind === 'test'
      ? `The harness runs ${exercise.tests} upstream test${exercise.tests === 1 ? '' : 's'}.`
      : 'The harness runs the upstream `main` and prints a success marker when it returns.';
    sections.push(lab(
      `Exercise · ${exercise.name}`,
      exercise.name === 'intro1'
        ? `Run the completed welcome program. Upstream asks you to press \`n\` to continue; here the harness observes the same successful path. No edit is required.`
        : `Repair the official \`${exercise.file}\` starter. ${testNote} The starter already contains the harness, so edit the program logic, not the harness.`,
      exercise.starter,
      RUSTLINGS_MARKER,
      exercise.name === 'intro1'
        ? ['Run it once. The first exercise is a welcome, not a puzzle.', 'The next exercise contains the first real compiler error.']
        : [...hintChunks(exercise.hint), 'Run the starter once and read the first diagnostic; change one thing at a time.'],
      exercise.solution,
      exercise.name === 'intro1'
        ? 'You have completed the upstream welcome exercise. The loop starts with running, not editing.'
        : `You repaired upstream ${exercise.name}. Say which rule the compiler or test was enforcing before moving on.`,
      { match: 'contains' }
    ));
  }

  if (topic.id === 'clippy') {
    for (const exercise of topic.exercises) {
      sections.push(
        rust(exercise.starter, `Upstream ${exercise.name}.rs. This file compiles; the lint is a readability suggestion, so the reader does not run Clippy.`, { runnable: false, label: 'Upstream source' }),
        rust(exercise.solution, `The idiomatic repair for ${exercise.name}: use the standard library method that states the intent.`, { runnable: false, label: 'Reference' })
      );
    }
    sections.push(note('Why these are source-only', 'Clippy is a separate tool (`cargo clippy`), not the Rust compiler that powers this editor. The port keeps the exact files and their solutions visible, but it does not claim to run a lint it cannot observe. The checkpoint below is still runnable so the section has a hands-on finish.', 'warn'));
  }

  const [question, options, answer, explain] = quizBank[topic.id] || quizBank.intro;
  sections.push(
    quiz(question, options, answer, explain),
    retrieval(
      `Without looking back, name one exercise in ${topic.title.toLowerCase()} that produced a compiler error. State the error code or message, the smallest fix, and the rule it taught.`,
      'A strong answer names a specific exercise, quotes the first diagnostic, and connects it to a rule: a moved value, a missing type, a non-exhaustive match, a borrow conflict, or a failed conversion. The exact words matter less than the causal chain.',
      'Pick the exercise that took the longest. Reconstruct the first error before rereading the file.'
    ),
    drill([
      'Run one starter before editing and read the first diagnostic aloud.',
      'Write the smallest change that could fix it; run again before making a second change.',
      'Explain the rule in one sentence without naming the exercise.',
      'Come back tomorrow and re-solve the final exercise from a blank starter.'
    ], 'Rustlings practice loop')
  );

  let checkpointSection;
  if (topic.id === 'clippy') {
    checkpointSection = checkpoint(
      'Write `is_blank(text: &str) -> bool`, return true for whitespace-only text, and print `true` for the input "   ".',
      'fn is_blank(text: &str) -> bool {\n    text.len() > 0\n}\n\nfn main() {\n    println!("{}", is_blank("   "));\n}',
      'true',
      ['Trim the text before testing whether it is empty.', 'A string of spaces is not empty by length, but it is blank.'],
      'fn is_blank(text: &str) -> bool {\n    text.trim().is_empty()\n}\n\nfn main() {\n    println!("{}", is_blank("   "));\n}'
    );
  } else {
    const last = runnable[runnable.length - 1];
    checkpointSection = containsCheckpoint(
      `Re-solve the final ${topic.title} exercise, \`${last.name}\`, from memory. The checkpoint uses the same upstream harness.`,
      last.starter,
      RUSTLINGS_MARKER,
      [...hintChunks(last.hint), 'If you are stuck, name the first line that cannot type-check before changing it.'],
      last.solution
    );
  }

  return {
    id: `rlo-${String(index).padStart(2, '0')}-${topic.id}`,
    title: `Rustlings · ${topic.title}`,
    summary: `The official Rustlings 6.5.0 ${topic.title.toLowerCase()} section, ported exercise by exercise into the editor. ${count} upstream exercise${count === 1 ? '' : 's'}, a topic briefing, one retention card, and a replay checkpoint.`,
    level: 'beginner',
    minutes: 5 + count * 4,
    language: 'rust',
    tags: ['Rust', 'Rustlings', topic.title],
    objectives: [
      `Make every ${topic.title.toLowerCase()} exercise in the official Rustlings set compile and pass.`,
      'Read the first compiler diagnostic and make the smallest change that resolves it.',
      'Explain the ownership, type, or API rule each exercise is testing.'
    ],
    sections,
    checkpoint: checkpointSection,
    problem: problemCycle[index % problemCycle.length]
  };
});

