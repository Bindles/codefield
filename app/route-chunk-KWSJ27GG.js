import{g as u}from"./route-chunk-E6BRWUD7.js";import{b as v}from"./route-chunk-QZLCOSGY.js";var e=r=>({type:"prose",text:r}),t=(r,p="",m={})=>({type:"code",language:"rust",code:r,caption:p,...m}),s=(r,p="")=>t(r,p,{runnable:!1,label:"Does not compile"}),g=(r,p="")=>t(r,p,{runnable:!1,label:"Shell"}),b=(r,p,m="",f="")=>({type:"code",language:r,code:p,caption:m,runnable:!1,...f?{label:f}:{}}),a=(r,p,m="tip")=>({type:"callout",title:r,text:p,tone:m}),n=(r,p,m,f)=>({type:"quiz",question:r,options:p,answer:m,explain:f}),i=(r,p,m="Say the rule in one sentence, then trace one tiny example by hand before revealing the answer.")=>({type:"retrieval",prompt:r,answer:p,hint:m}),x=r=>String(r).replace(/[&<>]/g,p=>({"&":"&amp;","<":"&lt;",">":"&gt;"})[p]),O=r=>x(r).replace(/`([^`]+)`/g,"<code>$1</code>"),o=(r,p="Practice ladder")=>({type:"callout",tone:"note",title:p,html:"<ol>"+r.map(m=>`<li>${O(m)}</li>`).join("")+"</ol>"}),l=r=>({type:"callout",tone:"note",title:"80-minute mission",html:"<ol>"+r.map(p=>`<li>${x(p)}</li>`).join("")+"</ol>"}),h=(r,p="")=>({type:"callout",tone:"note",title:"Book map",text:`Covers The Rust Programming Language, ${r}.${p?" "+p:""} Every explanation and exercise here is original; the Book and the standard library docs are the authority on compiler behaviour.`}),c=(r,p,m,f,w)=>({language:"rust",prompt:r,starter:p,expect:typeof m=="string"?{kind:"output",value:m}:m,hints:f,solution:w});var k=[{id:"rsm-01-toolchain",title:"Mission 01 \xB7 The toolchain is the classroom",summary:"Install the three programs that matter, learn the fast edit loop, and read your first diagnostic as a designed message rather than a rejection.",level:"beginner",minutes:80,language:"rust",tags:["Rust","Toolchain","Cargo","Diagnostics"],objectives:["Create, build, and run a package with cargo.","Choose cargo check, build, run, or test for the question you are asking.","Read a compiler diagnostic from the caret, the message, and the help line."],sections:[e("Rust has a reputation for a steep curve, and most of that curve is not syntax. It is the moment the compiler rejects a program that looks reasonable and asks you to explain who owns what. This course treats that moment as the lesson, not the obstacle. Before any of it, you need a toolchain that answers quickly, because the only way to learn a strict compiler is to ask it small questions often."),e("Three programs matter. `rustup` installs and selects toolchains. `rustc` compiles one file. `cargo` understands packages: it reads `Cargo.toml`, resolves dependencies, compiles crates in dependency order, runs tests, and keeps incremental work in `target/`. In daily work you will call `cargo` almost exclusively; `rustc` is what cargo invokes for you."),g(`# macOS and Linux: the official installer
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
# Windows: download and run rustup-init.exe from https://rustup.rs

rustup --version
cargo --version
cargo new hello_rust
cd hello_rust
cargo run`,"The official installer is rustup. On Windows, the MSVC toolchain also needs the Visual Studio C++ build tools; the installer links to them. `cargo new` creates a binary package with a working main and initializes a git repository when you are not already inside one. Add `--lib` for a library, or `--vcs none` to skip git."),e("A fresh package has a deliberately small shape. `Cargo.toml` is the manifest: package name, version, edition, dependencies, profiles. `src/main.rs` is the binary entry point. `Cargo.lock` records the exact dependency versions that were resolved. `target/` holds build artifacts and can always be deleted. The edition selects a language edition, not a compiler version; `cargo new` chooses a current one for you."),t(String.raw`fn main() {
    let language = "Rust";
    let year = 2015;
    println!("{} shipped 1.0 in {}", language, year);
}`,"The default `main.rs` is already a complete program: one function, one statement, one expression."),t(String.raw`fn main() {
    let name = std::env::args().nth(1).unwrap_or_else(|| String::from("world"));
    println!("Hello, {}!", name);
}`,"A binary is a function of its arguments. `cargo run -- Ada` passes Ada through to this program; with no argument it falls back to world."),e("The edit loop is the thing to optimize. `cargo check` type-checks the crate without producing a binary; it is usually much faster than a full build and it is the command worth binding to a key. `cargo build` compiles a debug binary. `cargo run` builds and executes it. `cargo test` builds and runs tests. `cargo clippy` adds a large set of lint opinions, and `cargo fmt` rewrites formatting so style never becomes an argument."),g(`cargo check
cargo build
cargo run -- Ada
cargo test
cargo clippy -- -D warnings
cargo fmt`,"Arguments after `--` go to your program, not to cargo. `-D warnings` turns every clippy warning into a failure, which is useful in CI."),e("Diagnostics are structured data rendered for humans. The first line names the error and often a code such as E0308. The caret shows the exact span. The message states what the compiler expected and what it found. The `help` line usually contains the edit that fixes it. Read those three parts in order before you change anything; guessing at the last line of a long error is how an edit loop becomes a random walk."),s(String.raw`fn main() {
    let total = 2 + 3
    println!("{}", total);
}`,"The first diagnostic is `expected `;`, found `println``, pointing at the end of the previous line. The caret is on the point where the grammar could no longer continue, which is often the next line rather than the line you forgot."),a("Under the hood","The debug profile uses optimization level 0, keeps debug assertions and integer overflow checks, and enables incremental compilation. The release profile optimizes aggressively and turns those checks off by default. `cargo check` runs the front end and the borrow checker and emits metadata, but skips LLVM code generation, which is why it can answer a type question in a fraction of a build. `target/` is a cache, not source: deleting it costs time, never correctness.","note"),a("From another language","In JavaScript, Python, or Ruby you install a runtime and execute a file. Rust compiles to a native binary for a target triple. Cargo is roughly npm, tsc, jest, and eslint in one tool, except the manifest is declarative and the lockfile is committed for binaries. A compile error is the normal inner loop, not a verdict on your ability. The first build of a dependency tree is the slow one; later builds reuse `target/`.","note"),n("Which command gives the fastest feedback while you are changing types and signatures?",["cargo run","cargo check","cargo build --release","cargo clean"],1,"`cargo check` runs type checking and borrow checking without code generation, so it answers correctness questions much faster than a build."),n("What is the `target/` directory?",["Hand-written source","Disposable build output and incremental caches","The dependency lockfile","The test suite"],1,"Cargo writes binaries, metadata, and incremental caches into `target/`. It can be deleted and regenerated at any time."),i("Explain the difference between `cargo check`, `cargo build`, and `cargo run`, and say which one you would use after changing a function signature.","`cargo check` type-checks and borrow-checks without producing a binary. `cargo build` produces a debug executable. `cargo run` builds and then executes it. After changing a signature, use `cargo check`: it finds every call site that no longer matches without paying for code generation.","Think about which stage of compilation each command stops at."),o(["Create a package with `cargo new drill_toolchain`, run it once, then run `cargo check` without changing anything.","Remove the semicolon from a `let` statement. Run `cargo check`, copy the first diagnostic into a note, then fix it with the help line only.","Build with `--release`, find both binaries under `target/`, and compare their sizes."]),l(["Minutes 0-10: create a package, run it, change the printed text, and run it again.","Minutes 10-25: run check, build, test, clippy, and fmt. Write one sentence describing what each command did or did not produce.","Minutes 25-40: break the program in three different ways. Record the first line of each diagnostic, then repair it using only the help line.","Minutes 40-60: solve the linked problem. Read the contract and the examples before writing code.","Minutes 60-80: answer the retrieval prompt from memory, then explain out loud why `cargo check` is the right edit-loop command."]),h("chapter 1 and appendix A","Appendix A covers installation and toolchain management.")],checkpoint:c("Print the word Rust, then the value of 6 * 7, each on its own line.",`println!("Rust");
println!("{}", 6 + 7);`,`Rust
42`,["Each println! writes one line.","The operator for multiplication is *."],`println!("Rust");
println!("{}", 6 * 7);`),problem:"rsm-greet"},{id:"rsm-02-bindings",title:"Mission 02 \xB7 Bindings, mutability, and the type that fits",summary:"Learn why let is immutable by default, when shadowing beats mut, how integer overflow actually behaves, and how to choose a type instead of letting one be chosen for you.",level:"beginner",minutes:80,language:"rust",tags:["Rust","Bindings","Types","Shadowing"],objectives:["Choose between mutation, shadowing, constants, and statics.","Predict integer overflow behaviour in debug and release builds.","Use tuples, arrays, and annotations deliberately."],sections:[e("`let` is not `var`. A Rust binding is immutable unless you opt into mutation, and that default is not bureaucracy: it tells every future reader that a name cannot change behind their back. When a value genuinely changes, `mut` is a local, visible admission. When a name changes meaning or type, shadowing is often the better tool, because it retires the old binding instead of mutating it."),t(String.raw`fn main() {
    let spaces = "   ";
    let spaces = spaces.len();

    let mut count = 0;
    count += 1;
    count += 1;

    println!("{} spaces, {} count", spaces, count);
}`,"The first `spaces` is a &str; the second is a usize. Shadowing creates a new binding, so even the type can change."),e('Shadowing is not assignment. The previous binding still exists until the end of the scope, but the name now refers to the new value. `mut` cannot change a binding\'s type, so `let mut spaces = "   "; spaces = spaces.len();` is a type error. Reach for `mut` when the same conceptual value changes; reach for shadowing when the representation changes. Both are local, and neither allocates by itself.'),e("Rust's scalar types are explicit about width. Signed integers are `i8`, `i16`, `i32`, `i64`, and `i128`; unsigned are `u8`, `u16`, `u32`, `u64`, and `u128`; `isize` and `usize` match the pointer width of the target. `i32` is the default integer type, but `usize` is the right type for lengths, indices, and capacities. Floats are `f32` and `f64`, with `f64` as the default. A `bool` is one byte. A `char` is a Unicode scalar value and occupies four bytes; it is written with single quotes, while strings use double quotes."),e("Integer overflow is not undefined behaviour, but it is profile-dependent. In a debug build, an overflowing arithmetic operation panics with a message naming the operation. In a release build, the same runtime operation wraps around using two's-complement arithmetic unless `overflow-checks` is enabled in the profile. Constants large enough to overflow can be rejected at compile time by the `arithmetic_overflow` lint, so the runtime distinction applies to values the compiler cannot see through."),t(String.raw`fn main() {
    let max = u8::MAX;
    println!("max = {}", max);
    println!("checked = {:?}", max.checked_add(1));
    println!("saturating = {}", max.saturating_add(1));
    println!("wrapping = {}", max.wrapping_add(1));
}`,"When overflow is a real possibility, make the policy explicit instead of depending on the build profile."),e("A tuple groups a fixed number of values of different types; an array holds a fixed number of values of one type. Tuple fields are reached with `.0`, `.1`, or a destructuring pattern. Array elements are reached with `values[0]`; indexing is bounds-checked and panics on an invalid index, while `values.get(0)` returns an `Option` you can handle. A `Vec` is the growable counterpart you will meet in Stage 2; an array is the right choice when the length is part of the problem."),t(String.raw`fn main() {
    let pair = (3, 7);
    let (left, right) = pair;
    let values = [10, 20, 30];
    let first = values[0];
    println!("{} {} {} {}", left, right, first, values.len());
}`,"A tuple may mix types; an array may not. Both have a fixed shape known at compile time."),e("`const` and `static` are not local variables. A `const` must have an explicit type, is inlined at each use, and can appear in contexts that need a compile-time value, such as an array length. A `static` has one fixed address for the whole program and a `'static` lifetime; a mutable static can only be accessed through `unsafe` because the compiler cannot reason about concurrent access. Prefer `const` for values, and reserve `static` for global state that genuinely needs an address."),t(String.raw`const MAX_RETRIES: u32 = 3;
static GREETING: &str = "hello";

fn main() {
    let buffer = [0u8; MAX_RETRIES as usize];
    println!("{} retries, {} bytes, {}", MAX_RETRIES, buffer.len(), GREETING);
}`,"A const can size an array. A static is a single global item with a fixed address."),e('Inference is a convenience, not a guess. The compiler solves for a type from the constraints in scope, and it asks you to annotate when several types would satisfy them. `"42".parse().unwrap()` needs an annotation because `parse` is generic over every type that implements `FromStr`; `let guess: u32 = ...` or `"42".parse::<u32>()` supplies the missing fact. Underscore patterns also matter: `let _ = value;` drops the value at the end of the statement because nothing is bound, while `let _unused = value;` keeps it alive until the end of the scope.'),s(String.raw`fn main() {
    let count = 1;
    count = 2;
    println!("{}", count);
}`,"E0384: cannot assign twice to immutable variable `count`. The help line says `consider making this binding mutable: `mut count``. The compiler is asking which of the two meanings you intended, not forbidding change."),a("Under the hood","Signed integers use two's complement, so the range of `i32` is -2,147,483,648 through 2,147,483,647. `usize` is 64 bits on a 64-bit target and 32 bits on a 32-bit target, which is why it is the type of `len()` and slice indices. Floating-point values follow IEEE 754, so `0.1 + 0.2 != 0.3` and `NaN != NaN`; compare with a tolerance when exact equality would be a lie. Tuple and struct layouts are not guaranteed by default, so do not infer field order from size.","note"),a("From another language","JavaScript has one numeric type, a double, and Python and Ruby integers grow without a fixed width. Rust makes width part of the type because the width is part of the machine contract. Go also has explicit widths, but gives every variable a zero value; Rust requires a binding to be initialized before it is read, so there is no undefined value to debug. Shadowing may look like reassignment if you come from Go or JavaScript, but it creates a new binding and can change the type.","note"),n("What can shadowing do that `mut` cannot?",["Change the binding to a different type","Mutate a value in place","Avoid a heap allocation","Make a constant"],0,"A shadowing `let` introduces a new binding with its own inferred type; `mut` only permits mutation of the existing binding and cannot change its type."),n("For runtime values in a release build, what does an overflowing `u8` addition do by default?",["Panics","Wraps around modulo 256","Saturates at 255","Fails to compile"],1,"Release builds disable overflow checks by default, so the operation wraps using two's-complement arithmetic. Use `checked_add`, `saturating_add`, or `wrapping_add` to state the policy."),i("Explain the difference between `let mut x`, shadowing with a second `let x`, and `const X`, including one situation where each is the right choice.","`let mut x` creates one binding whose value may change, which fits a running total. A second `let x` creates a new binding that may change type, which fits converting raw text into a parsed value. `const X` is a compile-time constant with an explicit type, which fits a limit or a fixed configuration value used in several places.","Ask whether the identity of the value changes, its type changes, or it is fixed for the whole program."),o(["Write a binding, shadow it with a different type, and prove the old value is unreachable by trying to print it (expect an error).","Compute `u8::MAX + 1` using a runtime variable in debug and release; record the difference.","Replace a `let mut total = 0` loop with a tuple that carries two accumulators, then destructure it."]),l(["Minutes 0-10: run the shadowing example, then change the second binding to a different type and predict the output first.","Minutes 10-25: work through the overflow example. Try `checked_add`, `saturating_add`, and `wrapping_add`, and write one sentence on when each is honest.","Minutes 25-40: write a tuple and an array example of your own. Index out of bounds once and read the panic message.","Minutes 40-60: solve the duration-formatting problem. Write the arithmetic on paper before coding it.","Minutes 60-80: answer the retrieval prompt without notes, then explain why `usize` is the type of `len()`."]),h("chapters 3.1\u20133.2","Chapter 3.2 covers scalar and compound types; the overflow discussion is in the same chapter.")],checkpoint:c("Start with x = 5, shadow it with double its value, then print x + 1.",`let x = 5;
let x = x + 1;
println!("{}", x);`,"11",["The first x is 5.","Double it with `x * 2`, then add one in the print."],`let x = 5;
let x = x * 2;
println!("{}", x + 1);`),problem:"rsm-duration-format"},{id:"rsm-03-functions",title:"Mission 03 \xB7 Functions are contracts, blocks are expressions",summary:"Read a signature as a promise, learn why a trailing semicolon changes a return type, and use if, loop, and early return as expressions instead of statements.",level:"beginner",minutes:80,language:"rust",tags:["Rust","Functions","Expressions","Control flow"],objectives:["Write and call functions whose parameter and return types form a contract.","Explain the difference between an expression and a statement.","Use early return and diverging expressions without fighting the type checker."],sections:[e("A function signature is the part of a program that other code is allowed to depend on. In Rust the parameter types and the return type are mandatory, which makes the contract explicit at every call site. That strictness is a gift when a program grows: changing a signature turns every incompatible caller into a compile error instead of a runtime surprise three layers away."),t(String.raw`fn add(left: i32, right: i32) -> i32 {
    left + right
}

fn main() {
    let total = add(2, 3);
    println!("{}", total);
}`,"Parameter names are local to the function; the types are part of its public shape."),e("A Rust function body is a block, and a block is an expression. Its value is the final expression with no trailing semicolon. Adding a semicolon turns that expression into a statement whose value is `()`, the unit type. This one rule explains a large share of beginner type errors: the compiler says it expected `i32` and found `()`, and the fix is to delete a semicolon."),e('Control flow is expression-oriented too. `if` produces a value, so both branches must have the same type and an `if` without an `else` produces `()`. `loop` can produce a value through `break value;`. `while` and `for` produce `()`, because their purpose is repetition rather than a result. You can therefore write `let label = if score >= 90 { "A" } else { "B" };` without a temporary mutable variable.'),t(String.raw`fn label(score: i32) -> &'static str {
    if score >= 90 {
        "A"
    } else if score >= 80 {
        "B"
    } else {
        "C"
    }
}

fn main() {
    println!("{}", label(85));
}`,"The if expression is the function's tail expression, so its value becomes the return value."),e("Early return is for the exceptional path that should leave before the main computation. A guard clause at the top of a function keeps the happy path unindented and makes the precondition impossible to miss. `return` is an expression of type `!`, the never type, which coerces to any type; that is why a `return None;` arm can sit beside an expression that produces `Some(value)`."),t(String.raw`fn safe_divide(left: i32, right: i32) -> Option<i32> {
    if right == 0 {
        return None;
    }
    Some(left / right)
}

fn main() {
    println!("{:?}", safe_divide(10, 2));
    println!("{:?}", safe_divide(10, 0));
}`,"The guard clause handles the invalid case once; the rest of the body can assume the precondition holds."),e('Functions that only perform a side effect return `()`. Printing, writing a file, and mutating through a reference all produce `()`, so `let value = println!("hi");` binds the unit value, not the printed text. Some functions are marked `#[must_use]` because ignoring their result is almost certainly a bug; the compiler will warn rather than silently discard it.'),e("Items can be declared inside a block. A `fn` declared inside another function is a real function item, not a closure: it can be called by name, it does not capture the surrounding variables, and it is visible for the rest of that block. That is useful for small helpers and for the Book Labs in this course, but most production code keeps functions at module level where they can be tested and reused."),t(String.raw`fn main() {
    let mut n = 0;
    let first_square_over_fifty = loop {
        n += 1;
        let square = n * n;
        if square > 50 {
            break square;
        }
    };
    println!("{}", first_square_over_fifty);
}`,"`loop` is an expression: the value after `break` becomes the value of the loop."),s(String.raw`fn double(n: i32) -> i32 {
    n * 2;
}

fn main() {
    println!("{}", double(4));
}`,"E0308: mismatched types. Expected `i32`, found `()`; the note points at the semicolon, and the help says `consider removing this semicolon`. The function promises an i32 and the block now produces unit."),a("Under the hood","A call allocates a stack frame for its locals and returns a value to its caller. Small functions are often inlined, and `#[inline]` is a hint rather than a command; the optimizer decides. Rust does not guarantee tail-call optimization, so a deeply recursive function can overflow the stack even when the recursion looks tail-shaped. A diverging expression such as `panic!`, `loop {}` without a break, or `std::process::exit` has type `!` and can stand in for any expected type.","note"),a("From another language","Ruby returns the last expression implicitly; Python returns None unless you write `return`; Rust requires the return type in the signature but still uses the tail expression as the value. JavaScript hoists function declarations; Rust items are order-independent within a module, so a function can call one declared later. Go returns multiple values; Rust returns one value, usually a tuple or a `Result`. The semicolon rule is the sharpest difference: in JavaScript it ends a statement, while in Rust it can silently discard the value you meant to return.","note"),n("What does a semicolon at the end of a function's final expression do?",["Returns the expression","Turns the block value into unit","Makes the function public","Clones the value"],1,"The semicolon makes the expression a statement, so the block evaluates to `()` instead of the expression's value."),n("Which function has a return type of `!`?",["`fn f() -> i32 { 0 }`","`fn f() { }`",'`fn f() -> ! { panic!("stop") }`',"`fn f() -> Option<i32> { None }`"],2,"`!` is the never type, used by expressions that do not return normally, such as `panic!` or an infinite loop."),i("Explain the difference between an expression and a statement, and use that difference to explain the E0308 error caused by a trailing semicolon.","An expression produces a value; a statement performs an action and produces unit. A function body is a block, so its final expression is the return value. Adding a semicolon turns that expression into a statement, the block now produces `()`, and a function that promised an `i32` fails with a mismatched-types error.","Trace what value the block has with and without the semicolon."),o(["Write a function with two parameters and one return type, then call it from main and print the result.","Remove the final semicolon from a helper, observe E0308, and restore it. Then move the semicolon to a non-final expression and observe the difference.","Rewrite an if/else that assigns a variable as a single `let label = if ...` expression."]),l(["Minutes 0-10: type the add function and call it twice with different arguments.","Minutes 10-25: write the label function with three branches. Change the score and predict the output before running.","Minutes 25-40: write a guard clause that returns `None` for invalid input. Then make the same function panic on purpose and read the message.","Minutes 40-60: solve the Collatz problem. Separate the step rule from the loop condition before coding.","Minutes 60-80: answer the retrieval prompt from memory, then rewrite one statement-based function as an expression-based one."]),h("chapter 3.3","Chapter 3.3 covers functions, statements, and expressions.")],checkpoint:c("Define `fn add_one(n: i32) -> i32` and print the result of add_one(5).",`fn add_one(n: i32) -> i32 {
    n + 2
}
println!("{}", add_one(5));`,"6",["The function adds one, not two.","No semicolon after the final expression."],`fn add_one(n: i32) -> i32 {
    n + 1
}
println!("{}", add_one(5));`),problem:"rsm-collatz"},{id:"rsm-04-ownership",title:"Mission 04 \xB7 Ownership: one owner, one drop",summary:"Follow a String from binding to function call, see exactly what a move copies, and learn why the compiler can promise no double free without a garbage collector.",level:"beginner",minutes:80,language:"rust",tags:["Rust","Ownership","Moves","Clone"],objectives:["State the three ownership rules and apply them to a String.","Distinguish a move from a Copy and from an explicit clone.","Predict drop order and explain why a moved-from binding is unusable."],sections:[e("Ownership is the rule that makes the rest of Rust possible. It is also the rule most often taught as a prohibition. A better framing is a resource plan: every heap allocation needs exactly one responsible party, and the compiler tracks that responsibility at compile time so no runtime bookkeeping is needed. Once you can see the plan, the borrow checker's questions become predictable."),e("The three rules are short. Every value has exactly one owner. There can be only one owner at a time. When the owner goes out of scope, the value is dropped. A `String` makes the plan visible: its stack representation is a pointer, a length, and a capacity; its bytes live on the heap. Moving the `String` copies those three words and transfers responsibility for the heap buffer. It does not copy the bytes, and it does not leave two owners pointing at the same allocation."),t(String.raw`fn main() {
    let first = String::from("Rust");
    let second = first;
    println!("{}", second);
}`,"The assignment moves ownership. `first` is still in scope, but it no longer owns a value and cannot be used."),e("Passing a `String` to a function moves it, and returning one moves it back. That makes the signature an ownership decision: a function that takes `String` consumes the caller's value, while a function that takes `&str` only borrows the text and leaves the caller in control. Neither is universally better. Consuming is right when the function needs to own, store, or transform the value; borrowing is right when it only needs to read."),t(String.raw`fn length(text: &str) -> usize {
    text.len()
}

fn main() {
    let text = String::from("ownership");
    let size = length(&text);
    println!("{} has {} bytes", text, size);
}`,"The & borrows the String as a string slice. `text` is still usable after the call."),e("Some types are `Copy`, which means assignment copies the bits and leaves both bindings usable. Integers, floats, booleans, characters, shared references, and tuples or arrays made entirely of `Copy` types qualify. `String`, `Vec<T>`, `Box<T>`, and other owning types are not `Copy`, because a bitwise copy would create two owners of one allocation. `Clone` is the explicit alternative: it runs type-specific code, allocates a new buffer for a `String`, and leaves the original untouched. The compiler never inserts a hidden clone for you, which is why clone is a visible cost in a profile."),t(String.raw`fn main() {
    let number = 5;
    let copy = number;
    println!("{} {}", number, copy);

    let original = String::from("hi");
    let cloned = original.clone();
    println!("{} {}", original, cloned);
}`,"Copy is implicit and cheap for small plain data. Clone is explicit and may allocate."),e("Drop order is deterministic. Local variables are dropped in reverse declaration order at the end of their scope, and struct fields are dropped in declaration order. `std::mem::drop(value)` moves a value into a function that does nothing, which ends its life early and makes the release point explicit. A `Drop` implementation runs when the owner goes away, including during unwinding after a panic, unless the build is configured to abort. That determinism is how Rust guarantees a file handle or lock is released without a `finally` block."),e("The payoff is a category of bugs removed at compile time. A move makes use-after-free impossible because the source binding is invalid. A single owner makes double free impossible because only one drop runs. No garbage collector is needed because the drop point is statically known. The cost is that ownership must be designed, not discovered: when a function needs data after passing it on, either borrow it, return it, or clone it deliberately."),s(String.raw`fn main() {
    let first = String::from("Rust");
    let second = first;
    println!("{}", first);
}`,"E0382: borrow of moved value: `first`. The note says `value moved here` at the assignment and `value borrowed here after move` at the print. The compiler is showing the exact two points in the resource plan that cannot both be true."),a("Under the hood","A move is usually a `memcpy` of the owning type's header: for a `String`, 24 bytes on a 64-bit target. The heap buffer stays at the same address, and the source binding is marked uninitialized. The optimizer is allowed to elide the copy entirely when it can prove the values do not overlap in a way you could observe. A clone of a `String` allocates a new buffer and copies every byte, so it is O(n) in the text length even though the call looks short.","note"),a("From another language","JavaScript, Python, Go, and Ruby hide ownership behind a garbage collector or reference counting. That makes aliasing easy and destruction unpredictable. C gives you manual `free` and lets a double free corrupt the heap. Rust makes the accounting explicit at compile time: one owner, one drop, and a move instead of a shared pointer. `Rc` and `Arc`, later in this course, are the deliberate opt-ins when one owner is genuinely not enough.","note"),n("Which type is `Copy`?",["String","Vec<i32>","i32","Box<i32>"],2,"`i32` is plain data with no heap allocation, so assignment copies it. `String`, `Vec`, and `Box` own an allocation and are moved instead."),n("What does `String::clone` do?",["Moves the original","Allocates a new buffer and copies the bytes","Returns a `&str`","Frees the original"],1,"`Clone` for `String` creates a new heap allocation and copies the text, leaving the original valid and independent."),i('Trace `let a = String::from("rust"); let b = a; let size = consume(b);`. Where is the heap buffer allocated, who owns it at each step, and when is it freed?',"The buffer is allocated by `String::from`. `a` owns it, then the assignment moves ownership to `b` and invalidates `a`. Passing `b` to `consume` moves ownership into the function; if `consume` does not return it, the buffer is freed when the function scope ends. No clone occurs and no double free is possible.","Name the owner after each line and the scope that drops it."),o(["Move a String into a function that returns it, then print the returned value. Change the function to take `&str` and compare the call sites.","Clone a String, modify the clone with `push_str`, and prove the original is unchanged.","Predict the drop order of three bindings, then add a `Drop` implementation to a small struct and confirm it."]),l(["Minutes 0-10: run the move example, then uncomment a print of the moved-from binding and read E0382 in full.","Minutes 10-25: write a function that consumes a String and one that borrows a &str. Call both and explain which binding survives.","Minutes 25-40: clone a String, mutate both copies, and write down which allocation each one owns.","Minutes 40-60: solve the unique-words problem. Consume the Vec with `into_iter` and decide where a clone is genuinely needed.","Minutes 60-80: answer the retrieval trace from memory, then explain why Rust needs no garbage collector."]),h("chapter 4.1","Chapter 4.1 introduces ownership, moves, and the stack versus the heap.")],checkpoint:c(`Create the String "Rust", move it into a second binding, and print the second binding's length.`,`let first = String::from("Rust");
let second = first;
println!("{}", first.len());`,"4",["After the move, `first` no longer owns the String.","Print the length of `second` instead."],`let first = String::from("Rust");
let second = first;
println!("{}", second.len());`),problem:"rsm-unique-words"},{id:"rsm-05-borrowing",title:"Mission 05 \xB7 Borrowing: share or mutate, never both",summary:"Learn the one aliasing rule behind most borrow-checker errors, watch a borrow end at its last use, and use slices to read data without taking ownership.",level:"beginner",minutes:80,language:"rust",tags:["Rust","Borrowing","Slices","References"],objectives:["Use shared and mutable references correctly.","Predict when a borrow ends under non-lexical lifetimes.","Read slice types and explain why a returned reference needs a lifetime."],sections:[e("Ownership without borrowing would be exhausting: every function that only wanted to read a string would take it away. Borrowing is the lending layer. A reference lets another part of the program use a value without becoming its owner, and the compiler checks that the loan never outlives the value or conflicts with a mutation. The whole rule fits in one sentence: at any moment, a value has either any number of shared references or exactly one mutable reference, never both."),e("A shared reference is written `&T`; a mutable reference is `&mut T`. Reading through a shared reference is always allowed. Writing requires a mutable reference and a mutable binding. The restriction is not about thread safety yet; it is about local reasoning. If a shared reference exists, the value cannot change underneath it. If a mutable reference exists, nobody else can read or write concurrently. That is the same aliasing discipline that prevents iterator invalidation, and it is enforced before the program runs."),t(String.raw`fn word_count(text: &str) -> usize {
    text.split_whitespace().count()
}

fn main() {
    let sentence = String::from("borrow the value");
    let count = word_count(&sentence);
    println!("{} words in {}", count, sentence);
}`,"`&sentence` coerces from `&String` to `&str`. The function reads the text and the caller keeps ownership."),e("A slice is a borrowed view into a sequence: `&str` is a view into UTF-8 text, and `&[T]` is a view into an array or vector. Slices carry a pointer and a length, so indexing them is bounds-checked. Prefer slice parameters in read-only functions because they accept more callers: `&str` accepts a `String`, a string literal, or a slice of either, while `&String` accepts only a `String`."),t(String.raw`fn add_one(value: &mut i32) {
    *value += 1;
}

fn main() {
    let mut number = 41;
    add_one(&mut number);
    println!("{}", number);
}`,"The `*` dereferences the mutable reference. The caller's binding must be `mut` because the callee writes through it."),e("Non-lexical lifetimes changed the ergonomics of borrowing. A borrow ends at its last use, not necessarily at the end of the enclosing block. That means you can take a shared reference, print it, and then mutate the original, because the shared borrow is dead by the time the mutation begins. The old lexical rule would have rejected this; the modern compiler reasons about liveness. When an error says a borrow is still active, look for a later use of the reference, not just the braces."),t(String.raw`fn main() {
    let mut values = vec![1, 2, 3];
    let first = &values[0];
    println!("{}", first);
    values.push(4);
    println!("{:?}", values);
}`,"The shared borrow of `values[0]` ends at the print. The push happens after the borrow is dead, so this compiles."),e("Reborrowing is how a mutable reference can be lent temporarily. Passing `&mut *reference` creates a new borrow with a shorter lifetime instead of moving the original reference. The compiler inserts many reborrows automatically at call sites, which is why a function taking `&mut T` can be called repeatedly with the same mutable reference. What it will not do is let two live mutable references alias, because then both could write and the optimizer could not reason about either."),e("Returning a reference requires a lifetime relationship. `fn first_word(text: &str) -> &str` compiles because lifetime elision assigns the output the same lifetime as the single input reference: the returned word cannot outlive the sentence. With two input references, elision cannot choose, and you must annotate which one the output borrows from. Returning a reference to a local is rejected outright because the local is dropped when the function returns; return an owned `String` when the value must outlive its source."),t(String.raw`fn second(values: &[i32]) -> Option<i32> {
    values.get(1).copied()
}

fn main() {
    let values = [3, 5, 8];
    println!("{:?}", second(&values));
}`,"`get` returns an `Option<&i32>`; `copied` turns that into an `Option<i32>` so the function does not borrow from the caller."),e("The borrow checker is also a concurrency design tool. Two threads writing through the same mutable reference would be a data race, and Rust's aliasing rule rules it out at the type level. Later, `Send` and `Sync` extend the same reasoning across threads, and `RefCell` and `Mutex` move the check to runtime when shared mutation is genuinely required. For now, the local rule is enough: share widely, mutate exclusively, and never both at once."),s(String.raw`fn main() {
    let mut values = vec![1, 2, 3];
    let first = &values[0];
    values.push(4);
    println!("{}", first);
}`,"E0502: cannot borrow `values` as mutable because it is also borrowed as immutable. The push may reallocate the buffer, which would leave `first` pointing at freed memory, so the compiler rejects the sequence."),a("Under the hood","A reference is a non-null, aligned pointer that the compiler knows is valid for its lifetime. A slice is a fat pointer: an address plus a length. Neither carries a runtime reference count in ordinary code, so borrowing is zero-cost at runtime; `RefCell` and `Rc` are the opt-ins that add counters. The borrow checker operates on MIR, the mid-level representation, and uses a liveness analysis rather than a simple lexical scope.","note"),a("From another language","JavaScript, Python, and Ruby let any number of names alias the same mutable object, so mutation through one name is visible through all of them. Go has pointers but no compile-time aliasing rule. C++ references are aliases with no exclusivity guarantee. Rust's `&mut` is the unusual part: it is a compile-time promise that no other live reference can observe the value, which is exactly what makes iterator invalidation and data races rejectable.","note"),n("How many mutable references to one value may be live at the same time?",["Any number","Exactly one","Two, one per thread","One per module"],1,"Exclusive mutation is the core aliasing rule. A second live mutable reference would allow two writers and make the optimizer's assumptions false."),n("Under non-lexical lifetimes, when does a borrow end?",["At the end of the enclosing block","At its last use","After the first statement","When it is explicitly dropped"],1,"The borrow's region extends to its last use; the compiler does not keep it alive until the closing brace if nothing later depends on it."),i('State the two borrowing rules and explain why `let first = &values[0]; values.push(4); println!("{}", first);` is rejected while the same code with the print before the push is accepted.',"A value may have many shared references or one mutable reference, never a shared and a mutable reference at the same time, and every reference must be valid. In the rejected order, `first` is still used after `push`, so the shared borrow is live when the vector is mutated and may be reallocated. Moving the print before the push ends the borrow at its last use, so the mutation is exclusive and safe.","Place the uses on a timeline and mark where each borrow starts and ends."),o(["Write a function that takes `&str`, call it with a String and with a literal, and explain why both work.","Take a mutable borrow, mutate through it, let the borrow end, then read the value in a separate statement.","Slice the middle of a vector with `&values[1..3]`, print it, then mutate the vector after the slice's last use."]),l(["Minutes 0-10: run the shared-borrow example, then change the parameter to `&String` and observe which call sites stop compiling.","Minutes 10-25: write a function that increments through `&mut i32`. Call it twice with the same binding and explain why that is allowed.","Minutes 25-40: reproduce E0502 deliberately, then fix it two ways: move the read earlier, and clone the value. Compare the costs.","Minutes 40-60: solve the common-prefix problem using slices. Avoid cloning the input words.","Minutes 60-80: answer the retrieval prompt from memory, then explain why a returned `&str` cannot outlive its source."]),h("chapters 4.2\u20134.3","Chapter 4.2 covers references and borrowing; 4.3 covers slices.")],checkpoint:c("Start with total = 0. Add 10 through a mutable borrow inside a scope, then print total.",`let mut total = 0;
{
    let add = &total;
    *add += 10;
}
println!("{}", total);`,"10",["A mutable borrow needs `&mut total`.","Dereference the borrow with `*add += 10`."],`let mut total = 0;
{
    let add = &mut total;
    *add += 10;
}
println!("{}", total);`),problem:"rsm-common-prefix"}];var S=[{id:"rsm-06-structs",title:"Mission 06 \xB7 Structs, methods, and honest data",summary:"Group values that belong together, attach behaviour without inheritance, and let the compiler keep every field honest.",level:"beginner",minutes:80,language:"rust",tags:["Rust","Structs","Methods","Derive"],objectives:["Model a record with a named-field, tuple, or unit struct.","Choose between self, &self, and &mut self at the receiver.","Use derive to get Debug, Clone, and equality without hand-written code."],sections:[e("A function with five parameters is a promise nobody can keep. The caller has to remember the order, the types are easy to mix up, and every new field changes every call site. A struct turns that loose collection into one named value. It is not a class and it does not inherit anything; it is a product type: a value that has every one of its fields at once."),e("Start with the data. Rust makes fields private to their module by default, so a struct declared and used in the same module is readable from `main`. That default is the beginning of encapsulation, not a limitation."),t(String.raw`struct Account {
    owner: String,
    balance: i32,
}

fn main() {
    let account = Account {
        owner: String::from("Ada"),
        balance: 120,
    };
    println!("{} has {} credits", account.owner, account.balance);
}`,"A named-field struct is a record: every field is present, and the type is the contract."),e("Field init shorthand lets `owner` stand for `owner: owner` when a local of the same name exists. Struct update syntax, `Account { balance: 0, ..account }`, fills the remaining fields from another value. Be careful: the update moves any non-Copy fields it takes, so the source may be partially moved afterwards."),t(String.raw`struct Meters(u32);
struct Marker;

fn main() {
    let distance = Meters(42);
    println!("{} metres", distance.0);

    let _flag = Marker;
}`,"A tuple struct names the whole value but not its fields; a unit struct carries no data at all."),a("Under the hood: layout is a promise only when you ask for one","By default Rust may reorder a struct\u2019s fields to reduce padding. `size_of::<T>()` is usually larger than the sum of the field sizes because of alignment. A `u8` followed by a `u64` needs padding so the `u64` starts on an 8-byte boundary. Use `#[repr(C)]` only when a C ABI or a file format demands the C layout; the default layout is free to change between compiler versions.","note"),e("Behaviour lives in an `impl` block. An associated function has no receiver and is called as `Rectangle::new(...)`; a method has a receiver and is called as `rectangle.area()`. The receiver is a deliberate ownership decision: `&self` reads, `&mut self` edits, and `self` consumes."),t(String.raw`struct Rectangle {
    width: u32,
    height: u32,
}

impl Rectangle {
    fn new(width: u32, height: u32) -> Self {
        Self { width, height }
    }

    fn area(&self) -> u32 {
        self.width * self.height
    }

    fn scale(&mut self, factor: u32) {
        self.width *= factor;
        self.height *= factor;
    }

    fn into_square(self) -> Rectangle {
        Rectangle {
            width: self.width,
            height: self.width,
        }
    }
}

fn main() {
    let mut rectangle = Rectangle::new(4, 5);
    println!("{}", rectangle.area());
    rectangle.scale(2);
    println!("{}", rectangle.area());
    let square = rectangle.into_square();
    println!("{}", square.area());
}`,"The same data supports three receiver shapes: read, edit, and consume."),e("`derive` is not magic and it is not inheritance. It asks the compiler to generate a trait implementation from the structure of the type. `Debug` gives you the programmer-facing `{:?}` form; `Display` must be written by hand because only you know what a human should see. `Clone`, `Copy`, `PartialEq`, `Eq`, `Hash`, and `Default` are the other common derives."),t(String.raw`#[derive(Debug, Clone, PartialEq)]
struct Point {
    x: i32,
    y: i32,
}

fn main() {
    let point = Point { x: 1, y: 2 };
    let copy = point.clone();
    println!("{:?}", copy);
    println!("equal: {}", point == copy);
    println!("sum: {}", point.x + point.y);
}`,"Derived Debug prints the type name and field names; derived equality compares every field."),n("Which receiver lets a method read a field without taking ownership?",["self","&self","&mut self","Box<Self>"],1,"&self borrows the value, so the caller keeps ownership after the call."),i("Why does a method that only reads fields take &self, and what changes at the call site when it takes self instead?","A `&self` method borrows the value, so the caller keeps ownership and can use the value again. A `self` method consumes the value; the caller cannot use it afterwards unless the type is `Copy`. Choosing `self` is a statement that the operation ends the value\u2019s useful life, such as converting it into another type.","Think about what the caller is allowed to do after the call, not what the method body does."),s(String.raw`struct Account {
    owner: String,
    balance: i32,
}

fn close(account: &Account) -> String {
    account.owner
}

fn main() {
    let account = Account { owner: String::from("Ada"), balance: 10 };
    println!("{}", close(&account));
}`,"rustc: error[E0507]: cannot move out of `account.owner` which is behind a shared reference."),e("The compiler offers `.clone()` here, and sometimes that is the right answer. The better first question is whether the function needs an owned `String` at all. Returning `&str` borrows the name and avoids an allocation: `fn owner_name(account: &Account) -> &str { &account.owner }`. Clone last, borrow first."),a("From another language: classes hide different things","In JavaScript, Python, and Ruby, an object usually bundles data with methods and often exposes mutable attributes. A Rust struct is passive data; methods are ordinary functions with a receiver; privacy is enforced per module, not per object; and there is no inheritance. Reuse comes from traits and composition. Coming from Go, the nearest analogue is a struct plus methods, but Rust\u2019s methods live in a separate `impl` block and the receiver is explicit about ownership.","note"),o(["Add a `label(&self) -> String` method to `Account` that returns `owner: balance`.","Change `scale` to take `&self` and return a new `Rectangle`; note what the caller must do differently.","Remove `#[derive(Clone)]` from `Point` and repair the call with an explicit copy of the two fields."]),l(["10 minutes: run every example and change one field or receiver in each.","15 minutes: write a struct for a real thing you own, with one constructor and two methods; make one method consume the value.","15 minutes: answer the retrieval prompt from memory, then do the drill without looking at the examples.","25 minutes: solve the bank-balance problem. Model the account with methods instead of a loose integer.","15 minutes: write down the difference between `self`, `&self`, and `&mut self`, and one case where consuming `self` is the honest choice."]),n("What does #[derive(Debug)] give a struct?",["A Display implementation for users","A programmer-facing {:?} representation","A default constructor","Automatic equality"],1,"Debug prints the structure for developers; Display is a separate, hand-written trait."),h("chapters 5.1\u20135.3")],checkpoint:c("Define a Rectangle with width and height, add an area method, and print the area for width 4 and height 5.",`struct Rectangle {
    width: u32,
    height: u32,
}
// Add an area method and print the area for 4 by 5.`,"20",["The method should take `&self`.","Construct the rectangle with `Rectangle { width: 4, height: 5 }`."],`struct Rectangle {
    width: u32,
    height: u32,
}

impl Rectangle {
    fn area(&self) -> u32 {
        self.width * self.height
    }
}

let rectangle = Rectangle { width: 4, height: 5 };
println!("{}", rectangle.area());`),problem:"rsm-bank-balance"},{id:"rsm-07-enums",title:"Mission 07 \xB7 Enums and Option: make absence explicit",summary:"Represent alternatives as data, replace null with a case the compiler makes you handle, and read Option as a value rather than a pointer.",level:"beginner",minutes:80,language:"rust",tags:["Rust","Enums","Option","Match"],objectives:["Define an enum whose variants carry different data.","Use match, if let, and let-else to handle Option without unwrapping blindly.","Explain why Option<&T> costs nothing at runtime."],sections:[e("A null value is a value that pretends to be every type. It travels through code that was not written to expect it, and the failure appears far from the decision that produced it. Rust removes the pretending: absence is a variant of `Option<T>`, and the compiler will not let you use the value until you have handled both cases."),e("An enum is a sum type: a value is exactly one variant. Variants may carry data, and each variant may carry a different shape. This is how Rust models alternatives that belong to one concept instead of scattering them across unrelated structs."),t(String.raw`enum Shape {
    Circle(f64),
    Rectangle { width: f64, height: f64 },
    Point,
}

fn area(shape: &Shape) -> f64 {
    match shape {
        Shape::Circle(radius) => 3.14159 * radius * radius,
        Shape::Rectangle { width, height } => width * height,
        Shape::Point => 0.0,
    }
}

fn main() {
    let shapes = [
        Shape::Circle(2.0),
        Shape::Rectangle { width: 3.0, height: 4.0 },
        Shape::Point,
    ];
    for shape in &shapes {
        println!("{:.2}", area(shape));
    }
}`,"Each variant is a constructor. Matching destructures the variant and proves the other cases are handled."),e("Variants are values, not subclasses. `Shape::Circle(2.0)` is a `Shape`; it does not have a radius field that exists on every shape. `match` is the only safe way to get at the payload, and that is the point: the data exists only when the variant guarantees it."),a("Under the hood: a tag plus the largest variant","An enum is usually a small integer tag plus enough space for the largest variant. `Option<T>` is the same pattern: `Some(value)` or `None`. The optimizer can sometimes remove the tag entirely when one bit pattern of `T` is unused, which is why `Option<&T>`, `Option<Box<T>>`, and `Option<NonZeroU32>` are the same size as their payload. `Option<u32>` is typically eight bytes: four for the number and four for the tag. \u201CZero-cost\u201D is a layout fact, not a slogan.","note"),e("`Option<T>` is an enum from the standard library: `Some(value)` or `None`. There is no implicit null and no truthiness conversion. You can match it, use `if let` for one case, `while let` for a loop that ends when the value disappears, `let ... else` for an early exit, or `?` to propagate `None` to a caller that returns `Option`."),t(String.raw`fn find_user(id: u32) -> Option<&'static str> {
    match id {
        1 => Some("Ada"),
        _ => None,
    }
}

fn main() {
    if let Some(name) = find_user(1) {
        println!("found {}", name);
    }

    match find_user(9) {
        Some(name) => println!("found {}", name),
        None => println!("missing"),
    }

    println!("{}", find_user(9).unwrap_or("guest"));
}`,"Three ways to consume the same Option: if let, match, and a fallback that keeps the value."),t(String.raw`fn first_char(text: &str) -> Option<char> {
    let Some(first) = text.chars().next() else {
        return None;
    };
    Some(first)
}

fn main() {
    println!("{:?}", first_char("rust"));
    println!("{:?}", first_char(""));
}`,"let-else unwraps the success case and gives the failure case a body that must diverge."),e("`unwrap` is a decision to panic. It is honest in a prototype or in a test where the value is structurally guaranteed, and dishonest in a library that cannot know whether its caller passed valid data. `expect` adds the reason to the panic message. Prefer `?`, `match`, `unwrap_or`, `unwrap_or_else`, or `ok_or` when the caller has a chance to recover."),n("Why is Option<&T> typically the same size as &T?",["Option always stores a pointer","The compiler uses a niche: a null pointer is not a valid reference","&T is copied into a global","Option is a macro"],1,"The unused null bit pattern of a reference represents None, so no separate tag is needed."),i("Why is Option<T> safer than a sentinel value such as -1 or an empty string, and what does the compiler force you to do at the point of use?","A sentinel borrows one value from the domain and quietly means \u201Cmissing\u201D, so every consumer must remember to check for it. `Option<T>` makes missing a separate variant: the value is either present with a valid `T` or absent, and the type system forces a match, `if let`, `?`, or an explicit fallback before the payload can be used.","Think about what happens when a new caller forgets the convention."),s(String.raw`enum Light {
    Red,
    Green,
    Blue,
}

fn action(light: Light) -> &'static str {
    match light {
        Light::Red => "stop",
        Light::Green => "go",
    }
}

fn main() {
    println!("{}", action(Light::Red));
}`,"rustc: error[E0004]: non-exhaustive patterns: `Light::Blue` not covered."),e("This error is a feature. Adding `Blue` to the enum turned every incomplete decision into a compile error, at the exact place where the new case needs a decision. In a language with nullable enums or open string constants, the same change would compile and fail later, in production."),a("From another language: None is not null","JavaScript has `null` and `undefined`, Python has `None`, Ruby has `nil`, and Go has zero values plus a separate `ok` boolean. Those values are compatible with every type, so the compiler cannot tell whether you checked. Rust\u2019s `Option` is a real enum, and `?` is not an exception: it is early return with a value the caller must still handle. Coming from TypeScript, `Option<T>` is closer to `T | undefined` with the check enforced everywhere.","note"),o(["Add a `Triangle { base, height }` variant and let the compiler list every match that must change.","Rewrite the `find_user` match as `if let`, then as `let-else` inside a function returning `Option`.",'Replace `unwrap_or("guest")` with `ok_or("missing")?` inside a function that returns `Result<&str, &str>`.']),l(["10 minutes: run the Shape example and add one variant with its own payload shape.","15 minutes: write a function that returns Option and call it three ways: match, if let, and a fallback.","15 minutes: answer the retrieval prompt from memory and complete the drill without notes.","25 minutes: solve the reverse-Polish evaluator. Use an enum or a match to make every operator case visible.","15 minutes: write a short rule for when you will use unwrap, and one situation where it would be a bug."]),n("What does `?` do in a function returning Option<T>?",["Panics on None","Returns None to the caller and continues only on Some","Converts None to zero","Ignores the missing value"],1,"? is early-return propagation; it works for Option and Result, and the function\u2019s return type must match."),h("chapters 6.1\u20136.2")],checkpoint:c('Match the value Some(7), print "found 7" for the Some case, and print "missing" for None.',`let found = Some(7);
// Match found and print the right line.`,"found 7",["Use `Some(value)` in the pattern.","Print the value inside the arm with println!."],`let found = Some(7);
match found {
    Some(value) => println!("found {}", value),
    None => println!("missing"),
}`),problem:"rsm-rpn"},{id:"rsm-08-patterns",title:"Mission 08 \xB7 Patterns that prove every case",summary:"Use destructuring, guards, ranges, and bindings to make the shape of your data visible in the shape of your code.",level:"beginner",minutes:80,language:"rust",tags:["Rust","Patterns","Match","Guards"],objectives:["Destructure tuples, structs, and enum variants in one step.","Use ranges, or-patterns, guards, and @ bindings without hiding a case.","Explain the difference between a refutable and an irrefutable pattern."],sections:[e("Construction builds a value; a pattern takes one apart. Patterns appear in more places than most beginners expect: `let`, `match`, `if let`, `while let`, `for`, function parameters, and closure parameters. Learning to read them is learning to read Rust."),t(String.raw`struct Point {
    x: i32,
    y: i32,
}

fn main() {
    let point = Point { x: 3, y: -2 };
    let Point { x, y } = point;
    println!("{x},{y}");

    let (left, right) = (1, 2);
    println!("{left}{right}");
}`,"A pattern mirrors the shape of the value: named fields, tuple positions, or both."),e("A `match` arm has a pattern, an optional guard, and a body. Arms are tried top to bottom, and the first match wins. That order is part of the program: a broad range above a specific literal makes the literal unreachable. The compiler warns about some unreachable arms, but it cannot know your intent, so order the specific cases first."),t(String.raw`fn classify(value: i32) -> &'static str {
    match value {
        0 => "zero",
        1 | 2 | 3 => "small",
        n @ 4..=9 => {
            println!("mid: {n}");
            "medium"
        }
        n if n < 0 => "negative",
        _ => "large",
    }
}

fn main() {
    for value in [-5, 0, 2, 7, 42].iter().copied() {
        println!("{}", classify(value));
    }
}`,"Range patterns, or-patterns, @ bindings, and guards can be combined, but their order still decides the result."),e("`n @ 4..=9` both tests the range and binds the matching value to `n`. Without `@`, you could write the range and then bind with `n`, but the binding would cover every value. A guard such as `if n < 0` adds a condition that the compiler does not use for exhaustiveness, so a guarded arm never counts as covering a case; you still need a fallback."),a("Under the hood: matches become decisions, not chains of ifs","The compiler lowers a match into a decision tree, sometimes a jump table, and sometimes a sequence of comparisons. It checks exhaustiveness by reasoning about the constructors of the type, which is why an enum match can be proven complete while a match on an integer needs a `_` arm. Match ergonomics automatically borrow through references in many patterns: matching `&Some(value)` can bind `value` as `&T` without an explicit `&`.","note"),e("Patterns are either irrefutable or refutable. An irrefutable pattern always matches: `let (a, b) = pair;` is fine because every pair has two elements. A refutable pattern can fail: `Some(value)` does not match `None`. `let` requires irrefutable patterns because there is no branch to take when the match fails. `match` and `if let` are designed for refutable patterns."),t(String.raw`fn main() {
    let values = [Some(1), None, Some(3)];
    for value in values.iter() {
        if let Some(number) = value {
            println!("{number}");
        }
    }

    let mut stack = vec![1, 2, 3];
    while let Some(top) = stack.pop() {
        println!("{top}");
    }
}`,"if let handles one case; while let repeats until the pattern stops matching."),n("What does `_` do in a pattern?",["Binds the value to a variable named underscore","Matches any value without binding it","Matches only zero","Makes the arm optional"],1,"_ is a wildcard: it matches without binding, so it does not move or borrow the value."),i("What makes a pattern refutable, and why does let reject a refutable pattern?","A refutable pattern can fail to match some values, such as `Some(x)` against `None`. A `let` binding has no failure branch: if the pattern does not match, there is nowhere to go. Rust therefore requires an irrefutable pattern in `let` and offers `let ... else`, `if let`, or `match` when the pattern can fail.","Ask what the program should do when the shape is different."),s(String.raw`fn main() {
    let Some(value) = Some(5);
    println!("{}", value);
}`,"rustc: error[E0005]: refutable pattern in local binding; pattern `None` not covered."),e('The repair is not to force the pattern. Decide what the missing case means. If it is a bug, `let Some(value) = Some(5) else { panic!("expected a value") };` documents that. If it is normal input, use `if let`, `match`, or `?` so the caller sees the absence.'),a("From another language: destructuring is familiar, exhaustiveness is not","JavaScript has object and array destructuring; Python has tuple unpacking and structural pattern matching; Ruby has multiple assignment and `case/in`. Rust\u2019s difference is that `match` must cover every constructor of the type, and bindings move values unless the type is `Copy`. That is why a match can consume an enum: each arm takes ownership of the payload it binds.","note"),o(["Add a `(0, 0)` arm before `(0, _)` in a tuple match and observe which arm becomes unreachable.","Rewrite `classify` so the negative guard comes first, then explain why the compiler still demands a fallback.","Destructure a nested tuple `((1, 2), 3)` in a single let binding."]),l(["10 minutes: run the Point and classify examples; add one value to the loop and predict its arm before running.","15 minutes: write a match on a tuple of two booleans that names all four cases explicitly.","15 minutes: answer the retrieval prompt from memory, then explain the E0005 error to an imaginary reader.","25 minutes: solve FizzBuzz with a match on `(n % 3, n % 5)` and no if-else chain.","15 minutes: list three places patterns appear besides match, with one example each."]),n("Why does a guarded arm not make a match exhaustive?",["Guards run after the match","The compiler does not evaluate arbitrary guard conditions when proving coverage","Guards only work with ranges","A guard always returns false"],1,"Exhaustiveness is proven from patterns; a guard is a runtime condition the compiler will not assume is true."),h("chapter 6.3 and chapter 18.1")],checkpoint:c("Use a match with inclusive ranges to label score 87: 90..=100 is A, 80..=89 is B, 70..=79 is C, anything else is F. Print the label.",`let score = 87;
// Match score and print the letter.`,"B",["Use `90..=100`, `80..=89`, `70..=79`, and `_`.","The match arm should evaluate to the label."],`let score = 87;
let label = match score {
    90..=100 => "A",
    80..=89 => "B",
    70..=79 => "C",
    _ => "F",
};
println!("{}", label);`),problem:"rsm-fizzbuzz"},{id:"rsm-09-modules",title:"Mission 09 \xB7 Modules, paths, and the price of pub",summary:"Build a module tree, choose what the world may depend on, and use re-exports to keep the public surface small.",level:"beginner",minutes:80,language:"rust",tags:["Rust","Modules","Visibility","API"],objectives:["Declare nested modules and call items through a path.","Choose between private, pub(crate), and pub visibility.","Use pub use to present one deliberate public API."],sections:[e("Privacy is not secrecy. It is a promise about what other code is allowed to depend on. A private function can be renamed, split, or deleted without breaking a caller; a public function is a contract. Rust makes that promise per item and per module, and the compiler enforces it before the program ever runs."),t(String.raw`mod math {
    pub fn add(a: i32, b: i32) -> i32 {
        a + b
    }

    fn helper() -> i32 {
        1
    }

    pub fn add_one(value: i32) -> i32 {
        value + helper()
    }
}

fn main() {
    println!("{}", math::add(3, 4));
    println!("{}", math::add_one(9));
}`,"Only the pub items are visible outside math; helper stays an implementation detail."),e("A module is a namespace and a visibility boundary. The crate root is the outermost module. `mod` declares a child module; by default the child and everything in it are private to the parent. Items inside the module can see their ancestors\u2019 private items, which is why a parent can share a helper with its children without exposing it to the world."),t(String.raw`mod store {
    pub mod cart {
        pub fn count() -> i32 {
            2
        }

        pub fn describe() -> String {
            format!("{} items at {}% tax", count(), super::tax::rate())
        }
    }

    mod tax {
        pub fn rate() -> i32 {
            7
        }
    }
}

fn main() {
    println!("{}", store::cart::count());
    println!("{}", store::cart::describe());
}`,"super reaches the parent module; tax is private to store but visible to its child cart."),e("`pub(crate)` is the most useful visibility level in application code: visible anywhere in this crate, invisible to downstream users. A library usually exposes a small `pub` surface and keeps everything else `pub(crate)` or private. `use` creates a path alias in the current scope; it does not change visibility and it has no runtime cost."),t(String.raw`mod text {
    pub fn slug(input: &str) -> String {
        input.trim().to_lowercase().replace(' ', "-")
    }
}

use text::slug;

fn main() {
    println!("{}", slug("  Rust Mastery  "));
}`,"use brings a path into scope so the call site can be short without making the module flat."),e("A re-export is a deliberate facade: `pub use text::slug;` makes `slug` available at the parent path even though it is implemented in a child module. This lets you reorganise the inside of a crate without changing the outside. It is also how many crates present a tidy root API while keeping deep modules for internals."),a("Under the hood: modules disappear","Modules, `use` statements, and most visibility checks exist only at compile time. They do not allocate, dispatch, or cost anything at runtime. Name resolution builds a path through the module tree; the compiler checks that every item on the path is visible from the current module. A `pub use` is an alias in that tree, not a copy of the function.","note"),n("What does pub(crate) expose?",["Only the current function","The whole crate, but not downstream users","Only the parent module","Nothing outside the standard library"],1,"pub(crate) is visible anywhere in the crate and stays private to external crates."),i("What can a child module see that a sibling cannot, and why does that make privacy a refactoring tool?","A child module can see private items of its ancestors, because privacy is \u201Cvisible in the declaring module and its descendants\u201D. A sibling module cannot see another sibling\u2019s private items. That means a parent can keep a helper private to its own subtree, change it freely, and still let its children use it, while unrelated modules cannot depend on the implementation detail.","Draw the module tree and ask which module \u201Cowns\u201D the name."),s(String.raw`mod payments {
    fn charge() {}
}

fn main() {
    payments::charge();
}`,"rustc: error[E0603]: function `charge` is private."),e("The error names the item and points at its definition. The repair is a decision, not a mechanical fix: make `charge` public if it is genuinely part of the contract, add a public wrapper that enforces an invariant, or move the call inside the module. Reaching for `pub` to silence the error is how a crate loses its ability to change."),a("From another language: files are not the module tree","JavaScript modules are files with exports; Python modules are files and packages; Ruby modules are mixins and namespaces. Rust lets you declare a whole tree inside one file or split it across files, and the tree is explicit: `mod foo;` looks for `foo.rs` or `foo/mod.rs`. Visibility is per item, and `pub use` lets the public API live at a different path from the implementation.","note"),o(["Move `helper` into a nested `mod internal` and make `add_one` call it through the new path.","Change `tax` to `pub(crate) mod tax` and explain what becomes legal outside `store`.","Add `pub use cart::count;` to `store` and call `store::count()` from main."]),l(["10 minutes: run the math example and make `helper` public, then private again; note the error.","15 minutes: build a three-module tree for a small domain (parse, model, report) with one public entry point.","15 minutes: answer the retrieval prompt from memory and complete the drill.","25 minutes: solve the slug problem by putting the implementation in a module and exposing one function.","15 minutes: write the public API of your module tree as a list of signatures, then mark what stays private."]),n("What is the difference between use and pub use?",["use is faster at runtime","use brings a path into scope; pub use also re-exports it to other modules","pub use only works in main","There is no difference"],1,"pub use changes the public path; use only changes what the current scope can name."),h("chapters 7.1\u20137.4")],checkpoint:c("Define a module `math` with a public `add` function and print math::add(3, 4).",`mod math {
    // Add a public add function.
}
// Print math::add(3, 4).`,"7",["The function must be marked `pub`.","Call it with the full path `math::add`."],`mod math {
    pub fn add(a: i32, b: i32) -> i32 {
        a + b
    }
}

println!("{}", math::add(3, 4));`),problem:"rsm-slugify"},{id:"rsm-10-collections",title:"Mission 10 \xB7 Collections: choose the shape of the answer",summary:"Pick a Vec, String, HashMap, BTreeMap, or HashSet from the access pattern, not from habit, and handle UTF-8 without slicing a character in half.",level:"beginner",minutes:80,language:"rust",tags:["Rust","Vec","String","HashMap"],objectives:["Grow a Vec and choose between indexing and get.","Explain why a String cannot be indexed by an integer.","Use the HashMap entry API and BTreeMap ordering deliberately."],sections:[e("A collection is a decision about how you will ask questions later. A `Vec` answers \u201Cwhat is at position i?\u201D and preserves order. A `HashMap` answers \u201Cwhat is the value for this key?\u201D. A `BTreeMap` answers the same question while keeping keys sorted. A `HashSet` answers \u201Chave I seen this?\u201D. Choosing the shape after you know the queries is most of the design work."),t(String.raw`fn main() {
    let mut values = Vec::with_capacity(3);
    values.push(10);
    values.push(20);
    values.push(30);

    println!("len={}", values.len());
    println!("{:?}", values.get(1));
    println!("{:?}", values.get(9));

    for value in &values {
        print!("{value} ");
    }
    println!();
}`,"get returns Option<&T>; indexing panics on a bad position, get lets you decide."),e("A `Vec<T>` owns a contiguous heap buffer and tracks three numbers: a pointer, a length, and a capacity. When the length would exceed the capacity, the vector allocates a larger buffer, moves every element, and frees the old one. That move invalidates outstanding references, which is why the borrow checker will not let you hold `&values[0]` across a `push`."),a("Under the hood: amortized growth and three words","A Vec is typically three machine words: pointer, length, capacity. Growth doubles the capacity in the common case, so a sequence of `push` calls costs O(1) amortized even though one call occasionally copies everything. `with_capacity` avoids the early reallocations when you know the final size. `shrink_to_fit` gives memory back, at the cost of a possible copy. None of this is visible in the type; it is the reason the type is cheap to move and expensive to grow.","note"),e("A `String` is a growable, UTF-8 encoded byte buffer. It is not a `Vec<char>` and it cannot be indexed by an integer, because a character may occupy one to four bytes. `len()` counts bytes; `chars().count()` counts Unicode scalar values. Slicing with a range is allowed only on character boundaries, and a bad boundary panics at runtime."),t(String.raw`fn main() {
    let mut text = String::from("Rust");
    text.push_str(" Mastery");

    println!("{}", text);
    println!("bytes={} chars={}", text.len(), text.chars().count());

    let first = text.chars().next().unwrap();
    println!("{first}");

    let word = &text[0..4];
    println!("{word}");
}`,"Use chars() when the unit is a character; use a byte slice only when you know the boundary."),e("For lookups, `HashMap<K, V>` gives average O(1) access and no ordering. `BTreeMap<K, V>` gives O(log n) access and sorted iteration, which is what you want for a report. `HashSet<T>` is a map with no values. `VecDeque<T>` is the queue when you need to push and pop at both ends."),t(String.raw`use std::collections::{BTreeMap, HashMap};

fn main() {
    let words = ["rust", "go", "rust", "ruby", "rust"];
    let mut counts = HashMap::new();
    for word in words {
        *counts.entry(word).or_insert(0) += 1;
    }
    println!("rust={}", counts["rust"]);

    let mut ordered = BTreeMap::new();
    for (word, count) in &counts {
        ordered.insert(word, count);
    }
    for (word, count) in &ordered {
        println!("{word}: {count}");
    }
}`,"The entry API counts in one lookup; BTreeMap turns the same data into a stable report."),e("The `entry` API is more than a convenience. `counts.entry(word).or_insert(0)` performs one lookup and returns a mutable slot, whether the key was present or not. The naive alternative, `if let Some(count) = counts.get_mut(word) { ... } else { counts.insert(...) }`, is two lookups and a branch that is easy to get wrong."),n("Which collection is the natural fit for a report that must print keys in alphabetical order?",["Vec, because it preserves insertion order","HashMap, because lookup is O(1)","BTreeMap, because iteration is sorted","HashSet, because duplicates are removed"],2,"BTreeMap keeps keys ordered, so iteration is deterministic and sorted."),i("Why does Rust refuse word[0] on a String, and what are the two correct questions to ask instead?","A `String` is UTF-8 bytes, so an integer index would name a byte, not a character, and a character can span several bytes. The two questions are: do I want a character (use `chars().nth(i)` or an iterator) or do I want a byte range (use `as_bytes()` and a valid boundary)? Slicing is allowed only when the range lands on character boundaries.","Think about what the number would mean if a character takes three bytes."),s(String.raw`fn main() {
    let word = String::from("rust");
    let first = word[0];
    println!("{}", first);
}`,"rustc: error[E0277]: the type `str` cannot be indexed by `{integer}`."),e("The error points at the real rule: string indices are ranges of `usize` that must land on character boundaries. Even `&word[0..2]` can panic if the second byte is inside a multi-byte character. Use `chars()` for characters, `bytes()` for bytes, and `get(..)` when a range might be invalid and you want an Option instead of a panic."),a("From another language: arrays are not all the same","JavaScript arrays are objects with numeric keys and can be sparse; Python lists and dicts are separate types; Ruby has Array and Hash; Go has slices and maps. A Rust `Vec` is a contiguous, bounds-checked buffer with an explicit length, and a `String` is always valid UTF-8. There is no negative indexing and no implicit conversion from a character to a byte offset. The extra friction is the price of not having a whole class of encoding and out-of-bounds bugs.","note"),o(["Replace `values.get(1)` with `values[1]`, then with `values[99]`, and explain the difference in failure mode.","Count the characters and bytes of a word containing \xE9, then slice only at a valid boundary.","Build a BTreeMap report of word counts and print it without sorting the map."]),l(["10 minutes: run the Vec and String examples; add a value that forces a reallocation and print len only.","15 minutes: write a function that returns the character at an index as Option<char>, with no panic.","15 minutes: answer the retrieval prompt from memory and complete the drill.","25 minutes: solve the top-k frequent words problem with a HashMap and deterministic tie-breaking.","15 minutes: write down which collection you would choose for a queue, a set, a sorted report, and an index-addressed list, and why."]),n("What happens when you index a Vec at an out-of-range position?",["It returns None","It panics","It wraps to the start","It grows the vector"],1,"The Index trait panics on an invalid position; get returns Option instead."),h("chapters 8.1\u20138.3")],checkpoint:c('Count the words ["rust", "go", "rust"] in a HashMap and print rust=2.',`use std::collections::HashMap;
let words = ["rust", "go", "rust"];
// Count the words and print rust=<count>.`,"rust=2",["Use `entry(word).or_insert(0)`.","Increment through the mutable reference with `*`."],`use std::collections::HashMap;
let words = ["rust", "go", "rust"];
let mut counts = HashMap::new();
for word in words {
    *counts.entry(word).or_insert(0) += 1;
}
println!("rust={}", counts["rust"]);`),problem:"rsm-top-k"}];var _=[{id:"rsm-11-iterators",title:"Mission 11 \xB7 Iterators: a plan, not a loop",summary:"Stop writing index arithmetic. Describe the transformation you want, let the compiler fuse it into one traversal, and learn exactly when the work happens.",level:"intermediate",minutes:80,language:"rust",tags:["Rust","Iterators","Laziness","Adapters"],objectives:["Read an iterator chain as a pipeline of adapters ending in one consumer.","Choose iter, iter_mut, or into_iter from the ownership you need.","Write a custom Iterator and return impl Iterator from a function.","Explain why a fused iterator chain is usually as fast as a hand-written loop."],sections:[e("A `for` loop tells the machine how to walk a collection. An iterator tells the reader what transformation happens to each item. That shift is not cosmetic: it removes the index variable, the off-by-one boundary, and the temporary vector between stages. The compiler sees the whole chain at once and can fuse it into a single loop with no allocation at all."),t(String.raw`fn main() {
    let numbers = vec![1, 2, 3, 4, 5, 6];
    let total: i32 = numbers
        .iter()
        .filter(|number| {
            println!("checking {}", number);
            **number % 2 == 0
        })
        .map(|number| number * number)
        .sum();
    println!("total {}", total);
}`,"The print statements appear only when sum asks for values, and each even number is visited exactly once."),e("`Iterator` has one required method: `next`, which returns `Some(item)` until the sequence ends and then `None`. Everything else, including `map`, `filter`, `take`, and `sum`, is a provided method built on top of `next`. An adapter such as `map` returns a new iterator value; it does not run your closure. A consumer such as `sum`, `collect`, `count`, `fold`, `find`, or `any` drives `next` until it has an answer. That separation is why the chain is lazy: nothing happens until a consumer asks."),a("Under the hood","Each adapter is a small generic struct holding the previous iterator and your closure, so a chain is a nested value, not a list of allocations. The compiler monomorphizes the whole chain for the concrete types involved and typically inlines every `next` call, producing the same machine code you would get from a hand-written loop. `collect` also consults `size_hint` to reserve the right capacity up front.","note"),n("When does the closure passed to map actually run?",["As soon as map is called","When the iterator is created","When a consumer such as sum or collect requests values","Only in release builds"],2,"Adapters build a plan. The consumer drives next, and only then does map apply its closure to each item."),e("Ownership decides what each item is. `iter()` borrows the collection and yields `&T`, `iter_mut()` borrows it mutably and yields `&mut T`, and `into_iter()` consumes the collection and yields `T`. That is why a `filter` closure over `iter()` receives `&&T`: the item is already a reference, and filter passes a reference to the item so it can inspect it without consuming it. Matching the method to the ownership you need removes most iterator type errors before they start."),t(String.raw`fn main() {
    let words = vec![String::from("rust"), String::from("go")];
    let lengths: Vec<usize> = words.iter().map(|word| word.len()).collect();
    println!("{:?}", lengths);

    let joined = words.into_iter().collect::<Vec<String>>().join("+");
    println!("{}", joined);
}`,"iter borrows for the first pass; into_iter consumes the vector for the second. Collecting to Vec is redundant here, but it shows that collect can rebuild any shape."),e("The adapter vocabulary is worth memorizing as verbs. `filter_map` keeps only the `Some` results of a fallible transformation. `flat_map` turns each item into an iterator and concatenates the results. `fold` carries an accumulator explicitly. `scan` is a stateful map that can stop early. `take_while` and `skip_while` cut on a predicate, `zip` pairs two iterators, `enumerate` adds indices, and `rev` reverses a double-ended iterator. For slices, `chunks` and `windows` give you fixed-size views without index arithmetic."),t(String.raw`fn main() {
    let text = "1,2,x,4";
    let total: i32 = text
        .split(',')
        .filter_map(|part| part.parse::<i32>().ok())
        .sum();
    println!("{}", total);

    let indexed: Vec<(usize, char)> = "rust".chars().enumerate().collect();
    println!("{:?}", indexed);
}`,"filter_map is the honest tool when a parse may fail and the failures should disappear rather than panic."),s(String.raw`fn main() {
    let squares = (1..=4).map(|number| number * number).collect();
    println!("{:?}", squares);
}`,"error[E0283]: type annotations needed: cannot infer the collection type for collect. Fix it with let squares: Vec<i32> or .collect::<Vec<_>>()."),e("A custom iterator is just a type with a cursor and a `next` implementation. This is the moment iterators stop feeling like library magic: the standard adapters are the same pattern you can write yourself. Returning `impl Iterator<Item = T>` from a function hides the concrete adapter type while preserving static dispatch, which is the usual choice for a library API. If the returned iterator borrows from an argument, add a lifetime bound tied to that input."),t(String.raw`struct Countdown {
    next: u32,
}

impl Countdown {
    fn new(start: u32) -> Self {
        Countdown { next: start }
    }
}

impl Iterator for Countdown {
    type Item = u32;

    fn next(&mut self) -> Option<u32> {
        if self.next == 0 {
            None
        } else {
            let value = self.next;
            self.next -= 1;
            Some(value)
        }
    }
}

fn main() {
    let values: Vec<u32> = Countdown::new(3).collect();
    println!("{:?}", values);
}`,"The cursor lives in the struct, so the iterator has no hidden global state and can be paused between calls."),a("From another language","JavaScript array methods such as map and filter run immediately and allocate a new array at every step. Python generators are lazy, but each stage is a dynamic object and type errors surface at runtime. Rust adapters are both lazy and statically typed, so the chain compiles to one traversal and a wrong closure type is a compile error, not a surprise in production.","note"),i("Explain why an iterator chain performs no work until a consumer runs, and what determines whether each item is T, &T, or &mut T.","Adapters only wrap the previous iterator in a new value; the consumer drives next, so no closure runs before then. The item type comes from the constructor: into_iter yields owned T, iter yields &T, and iter_mut yields &mut T. filter then passes a reference to that item, which is why an iter chain sees &&T inside its predicate.","Start with who calls next. Then name the three constructors and what each one borrows or moves."),o(["Rewrite a loop that sums the squares of the even values from 1 through 10 as one iterator chain, then remove every intermediate `collect`.","Write a function that returns `impl Iterator<Item = &str>` over the words of a borrowed sentence, and add the lifetime the compiler asks for.","Implement an iterator that yields every other value of a slice, then compare its assembly-free speed with the equivalent index loop."]),l(["0\u201310 min: run the lazy example, add a print to map, and predict the output order before running it again.","10\u201325 min: rewrite the same transformation with a for loop, then with iterators; keep both and compare clarity and line count.","25\u201345 min: complete the Book Lab on chunk sums, then the graded problem without looking at hints.","45\u201360 min: write the custom Countdown iterator from memory and make it work with take and rev.","60\u201375 min: answer the retrieval prompt aloud, then read the standard library page for Iterator::fold and Iterator::scan.","75\u201380 min: write three sentences on when a chain is clearer than a loop, and when it is not."]),n("For a Vec<String>, what does words.iter() yield on each step?",["String","&String","&mut String","Option<String>"],1,"iter borrows the vector, so each item is a shared reference to the element. into_iter would yield owned String values."),h("chapters 13.1\u201313.4","The custom iterator and the zero-cost claim are covered in 13.2\u201313.4.")],checkpoint:c("Use map and sum to total the squares of 1 through 4, then print the total.",`// Build the chain and print the total.
`,"30",["`(1..=4)` is an inclusive range.","`map(|n| n * n).sum::<i32>()` consumes the chain."],`let total: i32 = (1..=4).map(|n| n * n).sum();
println!("{}", total);`),problem:"rsm-chunk-sums"},{id:"rsm-12-closures",title:"Mission 12 \xB7 Closures: capture is a borrow decision",summary:"A closure is a function plus the environment it captured. Learn how Rust chooses that capture, why Fn, FnMut, and FnOnce are a ladder, and how to return a closure without lying about ownership.",level:"intermediate",minutes:80,language:"rust",tags:["Rust","Closures","Fn traits","Move"],objectives:["Predict whether a closure captures by shared borrow, mutable borrow, or move.","Choose Fn, FnMut, or FnOnce from what the closure does to its captures.","Return a closure with impl Fn and explain why move is usually required.","Use a move closure to send work to another thread safely."],sections:[e("A closure looks like a function with a hole in it: the hole is filled by whatever local variables it mentions. That is the whole idea, and most of the confusion comes from one question the compiler must answer before it can type-check the body: does this closure need to read the environment, change it, or take it away? Rust answers by choosing the smallest capture that works, then records the answer in one of three traits."),t(String.raw`fn main() {
    let label = String::from("score");
    let mut total = 0;
    let mut add = |value: i32| {
        total += value;
        println!("{}: {}", label, total);
    };
    add(3);
    add(4);
    println!("final {}", total);
}`,"label is captured by shared reference and total by mutable reference. The closure is callable repeatedly, so it implements FnMut."),e("Capture is inferred from use, not from syntax. If the body only reads a variable, the closure borrows it immutably. If the body assigns to it or calls a mutating method, the closure borrows it mutably, which means the closure binding itself must be `mut`. If the body moves a value out, the closure takes ownership. Writing `move` forces ownership capture for every variable the body uses, even ones it only reads. That is not a performance hint; it changes what the closure is allowed to outlive."),n("A closure consumes a captured String by returning it. Which trait must it implement?",["Fn","FnMut","FnOnce","Copy"],2,"Calling the closure moves the captured value out, so the closure can be called at most once, which is exactly FnOnce."),e("The three traits form a ladder. Every closure implements `FnOnce`, because every closure can be called at least once. A closure whose body does not consume a captured value also implements `FnMut`, and one that does not mutate its captures as well implements `Fn`. Generic code should ask for the weakest bound that its body needs: `FnOnce` for a callback called once, `FnMut` for a callback called repeatedly and allowed to mutate state, `Fn` when the callback may be called concurrently or through a shared reference. Asking for `Fn` when `FnMut` would do rejects useful closures for no reason."),t(String.raw`fn apply_twice<F: FnMut(i32) -> i32>(mut operation: F, value: i32) -> i32 {
    let once = operation(value);
    operation(once)
}

fn main() {
    let mut calls = 0;
    let result = apply_twice(
        |value| {
            calls += 1;
            value + 10
        },
        1,
    );
    println!("{} {}", result, calls);
}`,"The closure mutates its captured counter, so the parameter needs FnMut and the local binding needs mut."),e("Returning a closure is where ownership becomes visible. A closure that borrows a local cannot escape the function that owns that local, so the returned closure usually captures with `move`. The return type is `impl Fn(...) -> ...`, an opaque type that promises the capability without naming the anonymous closure type. If the closure borrows something that outlives the call, the return type needs an explicit lifetime bound tied to that borrow."),t(String.raw`fn adder(amount: i32) -> impl Fn(i32) -> i32 {
    move |value| value + amount
}

fn main() {
    let add_five = adder(5);
    println!("{}", add_five(7));
    println!("{}", add_five(-2));
}`,"The move keyword puts amount inside the closure, so the returned value owns everything it needs."),e("A closure that captures nothing can coerce to a plain function pointer, `fn(i32) -> i32`. Function pointers are useful for FFI and for tables of behaviour, but they cannot carry state. When you need state and a uniform type, box the closure as `Box<dyn Fn(i32) -> i32>`. That is also the escape hatch for storing different closures in one collection. For `thread::spawn`, `move` is mandatory: the spawned thread may outlive the stack frame that created the closure, and the compiler will not let it borrow that frame. `thread::scope` is the exception you will meet later: the scope guarantees every thread is joined before it ends, so a scoped closure may borrow."),s(String.raw`use std::thread;

fn main() {
    let greeting = String::from("hello");
    thread::spawn(|| {
        println!("{}", greeting);
    }).join().unwrap();
}`,"error[E0373]: closure may outlive the current function, but it borrows greeting, which is owned by the current function. The help line suggests the move keyword."),a("Under the hood","Every closure expression creates a unique anonymous struct whose fields are the captured variables, in the capture mode the compiler chose. The Fn traits are implemented for that struct, and a call desugars to a method on it. A non-capturing closure is a zero-sized type, and a capturing closure is as large as its captures. None of this allocates unless you explicitly box the closure or store it behind a trait object.","note"),a("From another language","JavaScript and Python closures capture variables by reference and keep them alive through garbage collection, so escaping the defining function is invisible. Rust closures have no hidden GC root: the closure owns or borrows exactly what it names, and the borrow checker rejects an escape that would dangle. Coming from Go, the difference is similar, except Rust also distinguishes mutation and one-shot consumption in the type system.","note"),i("A closure increments a local counter. Explain which capture mode it uses, which Fn trait it implements, and what changes if you add move.","It captures the counter by mutable reference, so the closure implements FnMut and its binding must be mut. Adding move makes the closure own the counter instead; it can still mutate its own field, but the original local is no longer usable and the closure can now outlive the frame.","Ask what the body does to the variable, then ask who owns it after the closure is created."),n("What does the move keyword change about a closure?",["It makes the closure run on another thread","It forces captured variables to be taken by value instead of borrowed","It makes the closure implement Copy","It changes the closure return type to ()"],1,"move changes the capture mode; it does not spawn anything or change the call signature."),o(["Write one closure that reads a local, one that mutates a local, and one that consumes a local; predict the Fn trait of each before compiling.","Return a closure that adds a captured base value, then call it from main and explain why move is required.","Pass a closure to a function bounded by FnMut, then change the bound to Fn and read the compiler error carefully."]),l(["0\u201310 min: run the capture example, then remove mut from the closure binding and read the exact error.","10\u201325 min: write the three closures from the drill and check your Fn-trait predictions with a generic helper.","25\u201345 min: complete the Book Lab on capturing a factor, then the graded discount problem.","45\u201360 min: return an adder closure from a function, then store two different closures in a Vec<Box<dyn Fn(i32) -> i32>>.","60\u201375 min: answer the retrieval prompt, then explain the E0373 error in your own words.","75\u201380 min: write one sentence on why move is about ownership rather than threads."]),h("chapter 13.1","The Fn trait hierarchy is also documented under std::ops::Fn.")],checkpoint:c("Create a mutable counter, define a closure that increments it and returns the new value, call the closure once, and print the result.",`let mut count = 0;
// Define the closure, call it once, and print the result.
`,"1",["The closure must be bound with `let mut`.","The last expression of the closure is the new count."],`let mut count = 0;
let mut increment = || {
    count += 1;
    count
};
println!("{}", increment());`),problem:"rsm-discount-total"},{id:"rsm-13-traits",title:"Mission 13 \xB7 Traits: capability as a contract",summary:"Model what a type can do, choose static or dynamic dispatch deliberately, and learn why trait objects are fat pointers with a vtable.",level:"intermediate",minutes:80,language:"rust",tags:["Rust","Traits","Dispatch","Object safety"],objectives:["Define a trait, provide a default method, and implement it for a local type.","Explain the difference between generic static dispatch and dyn dynamic dispatch.","Recognise the object-safety rules that make a trait usable as dyn Trait.","Apply the orphan rule and a blanket implementation without fighting coherence."],sections:[e('A trait is a vocabulary shared by types. It says what callers may ask for, not how a particular type answers. That separation is the reason a function can accept "anything that can compute an area" instead of accepting three concrete structs. Rust then offers two ways to use that vocabulary: compile a specialized copy for each concrete type, or carry a pointer to a vtable at runtime. Both are useful, and choosing between them is a design decision rather than a syntax detail.'),t(String.raw`trait Summary {
    fn title(&self) -> String;

    fn summary(&self) -> String {
        format!("{} (read more)", self.title())
    }
}

struct Article {
    title: String,
}

impl Summary for Article {
    fn title(&self) -> String {
        self.title.clone()
    }
}

fn main() {
    let article = Article {
        title: String::from("Rust"),
    };
    println!("{}", article.summary());
}`,"summary is a default method: it is written once in the trait and uses the required title method supplied by each implementor."),e("A trait may have required methods, provided methods, associated constants, and associated types. A default method can call required methods, which is how a small required surface supports a large convenience API. Implementing a trait for a type is a promise: the method signatures must match, and the behaviour must respect the trait documentation. Rust cannot check semantic promises, so the documentation is part of the contract."),e("Coherence keeps trait implementations unambiguous. The simplest permitted cases are your trait for a foreign type, or a foreign trait for your type. The orphan rule is a little broader: a foreign trait may also be implemented for a foreign type when a local type appears in the impl in a position the rule permits. `impl From<LocalError> for String` is allowed because `LocalError` is yours, even though `From` and `String` are both foreign. What is forbidden is an impl with no local type at all, such as `impl From<String> for Vec<u8>`: another crate could write the same impl and the two would conflict. A blanket implementation such as `impl<T: Display> Printable for T` is allowed for a local trait, but it occupies the whole space it covers, so a later specific impl for the same trait would overlap and be rejected."),n("When may you implement a foreign trait for a foreign type?",["Always, if the method signatures match","When a local type appears in the impl in a position the orphan rule permits","Only in a binary crate","Only when the type is generic"],1,"Coherence permits the impl only when a local type, such as LocalError, appears in it, so another crate cannot write the same impl."),e("Generic bounds use static dispatch. Each call site is monomorphized for the concrete type, so the compiler knows exactly which method runs and can inline it. A trait object uses dynamic dispatch: `&dyn Trait` or `Box<dyn Trait>` stores a data pointer and a vtable pointer, and the method is looked up at runtime. Static dispatch is faster per call and enables inlining; dynamic dispatch gives one compiled function that can accept many concrete types and allows a heterogeneous collection. Neither is universally better."),t(String.raw`trait Shape {
    fn area(&self) -> f64;
}

struct Rect {
    width: f64,
    height: f64,
}

struct Circle {
    radius: f64,
}

impl Shape for Rect {
    fn area(&self) -> f64 {
        self.width * self.height
    }
}

impl Shape for Circle {
    fn area(&self) -> f64 {
        3.0 * self.radius * self.radius
    }
}

fn main() {
    let shapes: Vec<Box<dyn Shape>> = vec![
        Box::new(Rect { width: 2.0, height: 3.0 }),
        Box::new(Circle { radius: 1.0 }),
    ];
    let total: f64 = shapes.iter().map(|shape| shape.area()).sum();
    println!("{}", total);
}`,"The vector holds different concrete types behind one trait object type. The vtable supplies the right area method for each element."),e("Not every trait can become a trait object. The rules exist because a vtable needs a fixed set of entries and a known size. A method that returns `Self` by value, a generic method, or an associated constant makes the trait not object-safe. You can keep such methods on the trait by adding `where Self: Sized`, which removes them from the vtable while leaving them callable on concrete types. If the compiler says a trait is not dyn-compatible, the usual fix is to split the object-safe part into its own trait or to make the offending method generic-free."),s(String.raw`trait Shape {
    fn area(&self) -> f64;
}

fn print_area(shape: dyn Shape) {
    println!("{}", shape.area());
}

fn main() {}`,"error[E0277]: the size for values of type dyn Shape cannot be known at compilation time. Use &dyn Shape to borrow a trait object, or Box<dyn Shape> to own one."),e("Associated types and generic parameters solve different problems. `Iterator` has one associated `Item`, because a type has exactly one item type and callers should not have to name it at every use. A generic parameter allows multiple implementations for different type arguments, as in `From<T>`. If a trait could reasonably be implemented for several type parameters at once, use a generic parameter; if there is one natural choice per implementor, use an associated type. Supertraits such as `trait Reader: Close` state that every implementor must also provide the supertrait capability, which lets default methods call both sets of methods."),a("Under the hood","A shared reference to a trait object is a fat pointer: one word for the data address and one for a static vtable. The vtable holds the size, alignment, drop glue, and one function pointer per object-safe method. `Box<dyn Trait>` is a fat pointer that also owns the allocation. A dynamic call cannot be inlined without devirtualization, which is why a hot loop over trait objects can be slower than the generic version even when the method bodies are trivial.","note"),a("From another language","Ruby and Python resolve method calls dynamically and duck-type at runtime; a missing method is a runtime error. Go interfaces are also dynamic, with an implicit implementation rule. Rust inverts the default: generic bounds give you static dispatch and compile-time checking, and dyn is an explicit opt-in when you need heterogeneity or a smaller binary.","note"),i("Explain the tradeoff between a generic T: Shape parameter and a &dyn Shape parameter, including what the compiler can and cannot do in each case.","A generic parameter is monomorphized per concrete type, so calls are direct, inlinable, and checked at compile time, but each type adds code. A dyn reference uses one function and a runtime vtable lookup, so it accepts a heterogeneous collection and reduces code size, at the cost of indirection and lost inlining.","Name what happens at the call site in each version, then name the collection each one can hold."),n("Which method prevents a trait from being used as dyn Trait?",["A method taking &self","A method returning Self by value","A method with a default body","A method taking an i32"],1,"Returning Self by value requires a statically known size, so the method cannot have a fixed vtable entry."),o(["Add a default `describe` method to a trait and override it for one implementor only; call both versions.","Put three different types in one `Vec<Box<dyn Trait>>` and call the same method on each.","Make a trait non-object-safe on purpose with a generic method, then fix it with `where Self: Sized` and explain what changed."]),l(["0\u201310 min: run the Summary example, then add a second implementor and a default method that uses both required methods.","10\u201325 min: convert a function from a generic bound to a dyn reference and back; write down what each version can accept.","25\u201345 min: complete the Book Lab on the Area trait, then the graded shape-area problem.","45\u201360 min: build the Box<dyn Shape> vector from memory and add a third shape.","60\u201375 min: answer the retrieval prompt, then trigger the object-safety error and repair it.","75\u201380 min: write one sentence about when you would accept the cost of dynamic dispatch."]),n("What does a &dyn Trait value physically contain?",["Only a data pointer","A data pointer and a vtable pointer","A copy of the concrete value","A closure and a length"],1,"A trait object reference is a fat pointer: data plus a static vtable describing the concrete type."),h("chapters 10.1\u201310.2 and the trait-object section of chapter 18","Object safety and the orphan rule are covered there; the vtable details are in the reference.")],checkpoint:c('Define a trait Greet with `fn greet(&self) -> String`, implement it for a Name struct holding "Ada", and print the greeting.',`// Define Greet and Name, implement the trait, then print name.greet().
`,"Hello, Ada",["`greet` takes `&self` and returns a String.","Use format! to build the sentence."],`trait Greet {
    fn greet(&self) -> String;
}

struct Name {
    value: String,
}

impl Greet for Name {
    fn greet(&self) -> String {
        format!("Hello, {}", self.value)
    }
}

let name = Name { value: String::from("Ada") };
println!("{}", name.greet());`),problem:"rsm-shape-areas"},{id:"rsm-14-generics",title:"Mission 14 \xB7 Generics: one algorithm, many types",summary:"Write the algorithm once, state the exact capabilities it needs, and understand what monomorphization buys and what it costs.",level:"intermediate",minutes:80,language:"rust",tags:["Rust","Generics","Bounds","Monomorphization"],objectives:["Write generic functions, structs, and impl blocks with the smallest useful bounds.","Use where clauses, impl Trait, and const generics appropriately.","Explain monomorphization and its effect on runtime speed and binary size.","Choose generics or dyn based on code size, heterogeneity, and inlining needs."],sections:[e("Without generics, the same algorithm is copied for every type it supports, and the copies drift. With generics, you write the algorithm once and state the capabilities it relies on. The compiler checks the body against those capabilities once, then generates a specialized version for each concrete type it sees. The first part is abstraction; the second part is why generic Rust has no runtime penalty by default."),t(String.raw`fn largest<T: PartialOrd + Copy>(values: &[T]) -> T {
    let mut best = values[0];
    for &value in values {
        if value > best {
            best = value;
        }
    }
    best
}

fn main() {
    println!("{}", largest(&[4, 9, 2]));
    println!("{}", largest(&["a", "z", "m"]));
}`,"The same function works for integers and string slices because both satisfy the two bounds the body needs."),e("A bound is a promise from the caller and a permission for the body. Inside a generic function, the compiler knows only what the bounds guarantee. It does not know that `T` is numeric, printable, or comparable unless you say so. That strictness is a feature: if the body compiles for an abstract `T`, it compiles for every type that satisfies the bounds, and a caller cannot hand you a type that breaks an assumption the body made. When the compiler rejects an operation on `T`, the fix is almost always to add the smallest trait that provides that operation, not to abandon generics."),n("What does monomorphization produce for a generic function?",["One version that boxes every value","A specialized copy for each concrete type used","A runtime lookup table for every method","A dynamically typed function"],1,"The compiler generates a concrete instantiation per type argument, which is why generic calls are direct and inlinable."),e("Long bound lists become unreadable in the signature. A `where` clause moves them below the parameter list and gives each one room to breathe. Multiple bounds use `+`, and a bound may itself mention a lifetime. `impl Trait` in argument position is shorthand for an anonymous generic parameter; in return position it is an opaque type that promises the capability while hiding the concrete type. Both are useful, but they are not interchangeable with `dyn Trait`: `impl Trait` still uses static dispatch."),t(String.raw`struct Pair<T> {
    left: T,
    right: T,
}

impl<T: std::fmt::Display> Pair<T> {
    fn show(&self) {
        println!("{} and {}", self.left, self.right);
    }
}

fn first<const N: usize>(values: [i32; N]) -> i32 {
    values[0]
}

fn main() {
    let pair = Pair {
        left: "rust",
        right: "go",
    };
    pair.show();
    println!("{}", first([7, 8, 9]));
}`,"The impl block only exists for Pair<T> when T is Display, and the const generic function accepts arrays of any length."),s(String.raw`fn largest<T>(values: &[T]) -> T {
    let mut best = values[0];
    for &value in values {
        if value > best {
            best = value;
        }
    }
    best
}

fn main() {
    println!("{}", largest(&[1, 2, 3]));
}`,"error[E0369]: binary operation > cannot be applied to type T. The note suggests restricting T with PartialOrd; the body also copies values out of the slice, so it needs Copy as well."),e("Generics and trait objects are two answers to the same question. Generics duplicate code per concrete type, allow inlining, and keep the call site fully typed. `dyn Trait` compiles one implementation, accepts different types in the same collection, and pays for a vtable lookup. A useful rule: start generic, because it is the simpler and faster default; switch to dyn when the code-size cost, compile time, or heterogeneity becomes the real constraint. Measuring is better than guessing, and `cargo bloat` shows where the bytes went."),e("Const generics extend the same idea to values. `fn first<const N: usize>(values: [i32; N]) -> i32` is generic over the array length, which lets the compiler check that the array is non-empty only if you encode that in the type. Const generics are most useful for fixed-size buffers, matrix dimensions, and APIs that must preserve length in the type. They are not a replacement for runtime validation when the length is genuinely dynamic."),a("Under the hood","Monomorphization happens after type checking and before code generation. Each instantiation gets its own symbol, which is why generic code can inline across the boundary and why a heavily generic crate can produce a large binary and slow builds. LLVM can merge identical instantiations in some cases, but it is not something to rely on. The standard library uses the same mechanism for Vec, Option, and Iterator adapters.","note"),a("From another language","Java generics are erased: the same bytecode runs for every type argument, and primitive types need boxing. C++ templates are closer to Rust, but unconstrained templates are checked only when instantiated, which produces famously long errors. Go generics use runtime dictionaries and an interface-based implementation. Rust checks the generic body once against explicit bounds and then specializes, which is why the errors are earlier and the runtime is direct.","note"),i("Why can a generic function call a method only when a bound promises it, and what are the two costs of monomorphization?","Inside a generic body the compiler knows only the declared bounds, so every operation must be justified by one of them; that is what makes the function valid for all satisfying types. Monomorphization duplicates code per concrete type, increasing binary size and compile time, in exchange for direct calls and inlining.","Separate what the compiler knows at definition time from what it generates at use time."),n("When is dyn Trait a better choice than a generic parameter?",["When every call must be inlined","When one collection must hold several concrete types","When the type is numeric","When the function has no bounds"],1,"A trait object erases the concrete type, which is exactly what a heterogeneous collection needs; the cost is a vtable lookup."),o(["Write a generic `largest` with the smallest bounds, then try calling it with a type that has no ordering and read the error.","Move a long bound list into a where clause and confirm the function still compiles.","Write a const-generic function that sums an array of any length, then call it with two different lengths."]),l(["0\u201310 min: run the generic largest example, then add a f64 slice and explain why it still works.","10\u201325 min: remove PartialOrd, read E0369, and restore the smallest fix.","25\u201345 min: complete the Book Lab on generic largest, then the graded min-max problem.","45\u201360 min: write a generic Pair struct with a bounded impl block and a method that only exists for printable types.","60\u201375 min: answer the retrieval prompt, then compare a generic and a dyn version of the same function.","75\u201380 min: write one sentence on what monomorphization costs your project."]),h("chapters 10.1\u201310.3","Const generics are documented in the reference under generic parameters.")],checkpoint:c("Write a generic `fn first<T: Copy>(values: &[T]) -> T` and print the first value of [3, 4, 5].",`// Define first, then print first(&[3, 4, 5]).
`,"3",["Index the slice at zero.","The Copy bound lets the value be returned by value."],`fn first<T: Copy>(values: &[T]) -> T {
    values[0]
}

println!("{}", first(&[3, 4, 5]));`),problem:"rsm-min-max"},{id:"rsm-15-lifetimes",title:"Mission 15 \xB7 Lifetimes: relationships, not stopwatches",summary:"A lifetime annotation records which input a borrow is tied to. Learn the elision rules, read the errors, and stop adding annotations you do not need.",level:"intermediate",minutes:80,language:"rust",tags:["Rust","Lifetimes","Borrowing","static"],objectives:["Explain a lifetime as a relationship between references, not a duration.","Apply the three elision rules and know when an annotation is required.","Store a reference in a struct and state the lifetime bound it needs.","Distinguish a reference with a static lifetime from a type that owns its data."],sections:[e('A lifetime is the region of code in which a reference is guaranteed to be valid. You never write a number of seconds or a scope name; the compiler infers the region from how the value is used. An annotation such as `\'a` does not extend anything. It records a relationship: this output borrow is valid wherever this input borrow is valid. Once you read lifetimes as "tied to", rather than "lives for", most of the syntax stops being mysterious.'),t(String.raw`fn first_word<'a>(text: &'a str) -> &'a str {
    text.split_whitespace().next().unwrap_or("")
}

fn main() {
    let sentence = String::from("borrow the value");
    let word = first_word(&sentence);
    println!("{}", word);
}`,"The annotation says the returned slice may be used for as long as the input borrow is valid. It does not copy the string or extend its life."),e("Most functions need no annotation because of three elision rules. First, each input reference gets its own lifetime parameter. Second, if there is exactly one input reference, the output reference gets that same lifetime. Third, if the function has a `&self` or `&mut self` parameter, the output reference gets the lifetime of self. When a function has several input references and returns a reference, none of the rules can choose, so the compiler asks you to state the relationship. That is the entire reason the annotation exists in ordinary application code."),n("Why does `fn longest(a: &str, b: &str) -> &str` require an explicit lifetime?",["Because strings always need one","Because the output could borrow from either input, so elision cannot choose","Because the function has two parameters","Because it returns a slice instead of a String"],1,"With two input references and an output reference, the elision rules have no unambiguous source, so you must say which input the output is tied to."),e("A struct that holds a reference needs a lifetime parameter too. The parameter is a bound on the struct: an `Excerpt<'a>` cannot outlive the data its `part` field borrows. That is not a restriction invented by the compiler; it is the condition under which reading the field is safe. Methods on such a struct usually use the same parameter, and elision often lets the method signature stay short because `&self` supplies the output lifetime."),t(String.raw`struct Excerpt<'a> {
    part: &'a str,
}

fn main() {
    let novel = String::from("Call me Ishmael. Some years ago...");
    let first_sentence = novel.split('.').next().unwrap_or("");
    let excerpt = Excerpt {
        part: first_sentence,
    };
    println!("{}", excerpt.part);
}`,"The excerpt borrows from novel. The compiler rejects any use of excerpt after novel would be dropped."),e("`'static` means the reference is valid for the whole program. String literals have it because they are stored in the binary. A type parameter bound such as `T: 'static` means something slightly different: T contains no borrows shorter than the program, so an owned type such as `String` or `Vec<u8>` satisfies it even though it is dropped at runtime. That is why thread spawn requires `T: 'static` for owned data: the thread must not borrow a stack frame that could disappear first. Do not read `'static` as \"this value lives forever\"; read it as \"this value does not borrow anything shorter-lived\"."),s(String.raw`fn longest(a: &str, b: &str) -> &str {
    if a.len() > b.len() {
        a
    } else {
        b
    }
}`,"error[E0106]: missing lifetime specifier. The signature returns a borrowed value but does not say whether it is borrowed from a or b. Fix it with <'a>(a: &'a str, b: &'a str) -> &'a str."),e("The other classic error is returning a reference to a local. A function cannot lend out data it owns on its stack, because that data dies when the function returns. The fix is to return an owned value, take an input reference and return a borrow tied to it, or return a smart pointer that owns the allocation. The compiler error names the local and tells you exactly which of these contracts the signature promised."),s(String.raw`fn make_greeting<'a>() -> &'a str {
    let greeting = String::from("hello");
    &greeting
}

fn main() {
    println!("{}", make_greeting());
}`,"error[E0515]: cannot return reference to local variable greeting. Return String instead, or accept a borrow from the caller and tie the output to it."),a("Under the hood","Lifetimes exist only in the type checker. They are erased before code generation, so an annotated function has exactly the same runtime cost as an unannotated one. The borrow checker works on the mid-level intermediate representation, where each borrow has a region inferred from its uses; non-lexical lifetimes let a borrow end at its last use rather than at the closing brace. Shared references are covariant in their lifetime; a mutable reference is covariant in the lifetime of the borrow but invariant in the pointed-to type, which is why some substitutions that look harmless are rejected.","note"),a("From another language","Garbage-collected languages do not expose lifetimes because the runtime keeps objects alive on demand; the cost is tracing and unpredictable pauses. C and C++ allow a pointer to outlive its allocation and call the result undefined behaviour. Rust moves that proof into the type system, so the annotation is not ceremony: it is the part of the safety argument that the compiler cannot infer from the body alone.","note"),i("State the three lifetime elision rules and explain what a lifetime annotation actually promises.","Each input reference gets its own lifetime; one input reference gives the output that lifetime; a self reference gives the output the lifetime of self. An annotation promises that the output borrow is valid only within the region of the input it is tied to; it never lengthens the underlying value.","Count the input references first, then ask which one the output could safely come from."),n("What does `T: 'static` require of a type parameter?",["That values of T are never dropped","That T contains no borrows shorter than the program","That T is a string literal","That T is Copy"],1,"The bound rules out short-lived borrows inside T. Owned types such as String satisfy it without living forever."),o(["Write `longest` without annotations, read E0106, then add the smallest annotation that compiles.","Store a borrowed sentence in a struct and try to use it after the String is dropped; read the borrow error.","Change a function from returning `&str` to returning `String` and explain which contract became simpler and which allocation appeared."]),l(["0\u201310 min: run the first_word example, then remove the annotation and see whether it still compiles; explain why.","10\u201325 min: write `longest` from scratch, trigger E0106, and fix it with one shared lifetime.","25\u201345 min: complete the Book Lab on returning a borrow, then the graded first-word problem.","45\u201360 min: build the Excerpt struct and make the compiler reject a use after the owner is dropped.","60\u201375 min: answer the retrieval prompt, then read the Reference section on lifetime elision at doc.rust-lang.org/reference/lifetime-elision.html.","75\u201380 min: write one sentence distinguishing a static string reference from `String`."]),n("When a method takes &self and returns &str, which lifetime does the output get?",["A new anonymous lifetime","The lifetime of self","Static","The lifetime of the first argument after self"],1,"The third elision rule ties the output to the self borrow, so the returned slice cannot outlive the receiver."),h("chapter 10.3","The reference has the formal rules for elision and variance.")],checkpoint:c("Write `fn first_word<'a>(text: &'a str) -> &'a str` and print the first word of \"borrow the value\".",`// Define first_word, then print its result.
`,"borrow",["`split_whitespace().next()` returns Option<&str>.",'Use unwrap_or("") for the empty case.'],`fn first_word<'a>(text: &'a str) -> &'a str {
    text.split_whitespace().next().unwrap_or("")
}

let sentence = String::from("borrow the value");
println!("{}", first_word(&sentence));`),problem:"rsm-first-word"}];var T=[{id:"rsm-16-errors",title:"Mission 16 \xB7 Errors are values, panics are decisions",summary:"Make failure part of the type, propagate it with ?, and keep panics for the bugs no caller can recover from.",level:"intermediate",minutes:80,language:"rust",tags:["Rust","Result","Error handling","?"],objectives:["Choose between Result and panic with a rule you can defend.","Use ? and From conversions to propagate errors without losing their cause.","Design a small custom error type and decide what belongs in its source chain."],sections:[e("A function signature is a promise. `fn parse_port(text: &str) -> u16` promises a port for every possible input, and that promise is false: the text may not be a number, and the number may not fit in sixteen bits. Most languages let the lie stand and throw something past the caller. Rust refuses. The return type becomes `Result<u16, ParseIntError>`, and every caller must either handle the failure or forward it with a visible decision. Errors stop being weather that happens to you and become data you own."),e("`Result<T, E>` is an ordinary enum with two variants: `Ok(T)` and `Err(E)`. That is the whole mechanism. `?` is not an exception system bolted on top; it is a match that returns early. On `Err(error)`, it evaluates `return Err(From::from(error))`. On `Ok(value)`, it continues with the value. Because `From` is involved, a function can accept several error types as long as one conversion exists into its own error type."),t(String.raw`fn parse_port(text: &str) -> Result<u16, std::num::ParseIntError> {
    let port: u16 = text.trim().parse()?;
    Ok(port)
}

fn main() {
    for input in ["443", " 8080 ", "70000", "nope"] {
        match parse_port(input) {
            Ok(port) => println!("{:?} -> {}", input, port),
            Err(error) => println!("{:?} -> {}", input, error),
        }
    }
}`,"The signature admits failure before the body is written. The `?` forwards the parse error unchanged, and `main` decides how to report it."),e("Notice what the caller did not have to do: guess whether the function can fail, inspect a sentinel value, or read documentation. The possibility is in the type. This is also why returning `Result<u16, String>` from a library is a smell: a string erases the cause, makes callers match on prose, and cannot be inspected by `Error::source`. Strings are acceptable at a binary edge where the only consumer is a human; typed errors belong in code that other code calls."),e("A custom error type earns its keep when callers need to distinguish causes. Implement `Display` for the human message and `std::error::Error` for the chain. Implement `From` for each source error so `?` converts automatically instead of forcing a `map_err` at every call site."),t(String.raw`#[derive(Debug)]
enum PortError {
    NotANumber(std::num::ParseIntError),
    OutOfRange(u32),
}

impl std::fmt::Display for PortError {
    fn fmt(&self, formatter: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            PortError::NotANumber(error) => write!(formatter, "not a number: {}", error),
            PortError::OutOfRange(value) => write!(formatter, "port {} is out of range", value),
        }
    }
}

impl std::error::Error for PortError {
    fn source(&self) -> Option<&(dyn std::error::Error + 'static)> {
        match self {
            PortError::NotANumber(error) => Some(error as &(dyn std::error::Error + 'static)),
            PortError::OutOfRange(_) => None,
        }
    }
}

impl From<std::num::ParseIntError> for PortError {
    fn from(error: std::num::ParseIntError) -> Self {
        PortError::NotANumber(error)
    }
}

fn parse_port(text: &str) -> Result<u16, PortError> {
    let value: u32 = text.trim().parse()?;
    if value == 0 || value > 65535 {
        return Err(PortError::OutOfRange(value));
    }
    Ok(value as u16)
}

fn main() {
    for input in ["443", "0", "70000", "x"] {
        println!("{:?} -> {:?}", input, parse_port(input));
    }
}`,"The `?` on parse works because `From<ParseIntError>` exists. The source method preserves the underlying cause for error reporters."),a("Under the hood","`?` is defined in terms of the `Try` trait: it matches the residual (the `Err` or `None` case), converts it with `From`, and returns early. There is no unwinding and no hidden allocation. `Box<dyn Error>` works with `?` because the standard library provides blanket conversions: any `E: Error + 'static` can become `Box<dyn Error>`, and any `E: Error + Send + Sync + 'static` can become `Box<dyn Error + Send + Sync>`; the box is the only allocation. A panic is a different mechanism: it unwinds the stack, runs destructors, and either aborts the process or is caught at a `catch_unwind` boundary. Panics are not part of a function type, which is exactly why they must not be used for expected failure."),n("What does the ? operator do when it receives an Err value?",["It panics with the error message","It converts the error with From and returns it to the caller","It logs the error and retries the expression","It turns the error into None"],1,"On Err, `?` evaluates `return Err(From::from(error))`. The enclosing function must be able to represent that error."),e("Panics are for violated invariants: an index that should have been checked, a match arm that should be unreachable, a configuration that makes continuing meaningless. They are a statement that the program has a bug, not that the input was unlucky. `unwrap` is a panic with no explanation; `expect` is a panic with a reason. Both are claims. A claim in a prototype is fine; a claim in a library is a contract you have not validated. `unwrap_or`, `unwrap_or_else`, `ok_or`, and `ok_or_else` are the non-panicking ways to leave the Result world when a fallback is genuinely acceptable."),s(String.raw`fn double(text: &str) -> i32 {
    let value: i32 = text.parse()?;
    value * 2
}

fn main() {
    println!("{}", double("21"));
}`,"rustc reports E0277: the `?` operator can only be used in a function that returns Result or Option. The return type, not the parse, is the problem."),e("The fix is not to wrap the expression in `unwrap`. It is to decide who owns the failure. Either `double` returns `Result<i32, ParseIntError>` and its caller decides, or the conversion belongs at the edge and `double` accepts an already-parsed integer. Pushing the decision upward keeps the failure visible; pulling the conversion downward keeps the core total. Both are honest; `unwrap` in the middle is usually neither."),t(String.raw`fn main() -> Result<(), Box<dyn std::error::Error>> {
    let value: i32 = "42".parse()?;
    println!("{}", value);
    Ok(())
}`,"A main that returns Result prints the Debug form of an error and exits with a non-zero status. The happy path stays linear."),e("`Box<dyn Error>` is the pragmatic choice for application glue: it accepts any error, keeps the chain, and costs one allocation. It is a poor choice for a library API because it erases the variants a caller might want to match. A useful rule: libraries expose a concrete error enum; applications compose with `Box<dyn Error>` or an ecosystem error crate."),n("When is a panic the right choice?",["When a file is missing","When user input fails to parse","When an internal invariant is broken and no caller can recover","When a network request times out"],2,"Recoverable, expected failures belong in Result. A panic signals a bug or an unrecoverable invariant violation."),a("From another language",'JavaScript and Python throw exceptions that can pass through any number of frames without appearing in a signature. Go returns `(value, error)` pairs, but nothing forces the caller to check the error. Rust makes the error part of the return type and marks Result as `#[must_use]`, so ignoring it is a warning at minimum. The mental shift is not "Rust has exceptions too"; it is "failure is a value, and `?` is the shortest honest way to pass it along."'),i("Why does `?` require a From conversion, and what does that requirement buy the author of a library?","Because `?` must turn the callee error into the caller error type, it requires `From<SourceError> for CallerError`. That gives the library author a single, explicit place to define how causes map into the public error enum. Callers get a typed error they can match, while the internal source error stays available through the Error source chain instead of being flattened into a string.","Think about two functions with different error types, and who decides how one becomes the other."),o(["Change the first example so `parse_port` returns a custom error with a distinct OutOfRange variant, and print the Debug form for each input.","Write a function that parses two integers and returns their sum as a Result with a String error; use `?` twice and a single `map_err` at each parse.","Replace one `unwrap` in your own code with `expect` plus a sentence that states the invariant, then decide whether the invariant is actually guaranteed."]),l(["Spend 10 minutes running every example and predicting each output before you run it.","Write the retrieval answer from memory, then compare it with the model answer and note the missing word.","Build the custom PortError version yourself without copying, including the Display and source impls.","Solve the linked problem with no hints. Test the empty and malformed inputs before you submit.","Finish with a three-sentence summary: what Result represents, what ? does, and when you would panic instead."]),h("chapter 9","The standard library documentation for std::error::Error is the reference for source chains and trait objects.")],checkpoint:c("Make `parse_number` return `Result<i32, String>` and use `?` after converting the parse error. Print the Ok value for the text 5.",`fn parse_number(text: &str) -> Result<i32, String> {
    let value: i32 = text.parse()?;
    Ok(value)
}`,"5",["The parse error is ParseIntError, not String, so `?` needs a conversion.","Use map_err to turn the parse error into a String before the ?."],`fn parse_number(text: &str) -> Result<i32, String> {
    let value: i32 = text.parse().map_err(|_| String::from("not a number"))?;
    Ok(value)
}

match parse_number("5") {
    Ok(value) => println!("{}", value),
    Err(error) => println!("{}", error),
}`),problem:"rsm-parse-total"},{id:"rsm-17-smart-pointers",title:"Mission 17 \xB7 Smart pointers: buy exactly the power you need",summary:"Use Box for indirection, Rc for shared ownership, RefCell for checked mutation, and Weak to break cycles without guessing.",level:"intermediate",minutes:80,language:"rust",tags:["Rust","Box","Rc","RefCell","Interior mutability"],objectives:["Choose Box, Rc, RefCell, or Weak from the ownership problem rather than from habit.","Explain what each smart pointer adds and what it costs.","Recognise a reference cycle and break it with Weak."],sections:[e("Ownership answers one question: who is responsible for freeing this value? Smart pointers answer four harder ones. Where does the value live when its size is not known at compile time, or when it refers to itself? Who shares it when one owner is not enough? Who may mutate it when sharing normally forbids mutation? And who points back without keeping the value alive? Rust has a separate tool for each question, and the craft is buying only the power the problem actually needs."),e("The ladder is worth memorising because every step upward costs clarity. Start with a plain owner, then a borrow, then `Box`, then `Rc`, then `Rc<RefCell<T>>`; use `Arc<Mutex<T>>` only when threads are genuinely involved. If a design needs the top of the ladder everywhere, the data model is usually fighting the problem rather than describing it."),t(String.raw`#[derive(Debug)]
enum Expr {
    Number(i32),
    Add(Box<Expr>, Box<Expr>),
}

fn evaluate(expr: &Expr) -> i32 {
    match expr {
        Expr::Number(value) => *value,
        Expr::Add(left, right) => evaluate(left) + evaluate(right),
    }
}

fn main() {
    let expr = Expr::Add(
        Box::new(Expr::Number(2)),
        Box::new(Expr::Add(
            Box::new(Expr::Number(3)),
            Box::new(Expr::Number(4)),
        )),
    );
    println!("{}", evaluate(&expr));
}`,"Without Box, Expr would contain itself and have infinite size. Box fixes the size at one pointer and owns the heap allocation."),e("`Box<T>` is the simplest smart pointer: a unique owner of a heap allocation. It is not a shared reference and it is not a garbage-collected handle. Moving a Box moves the pointer, not the value; dropping it frees the value. It implements `Deref<Target = T>`, so method calls and field access pass through, and `Drop` for the inner value runs exactly once. `Box<dyn Trait>` is the standard way to erase a concrete type while keeping ownership, which is why trait objects and recursive types both reach for it."),s(String.raw`enum List {
    Cons(i32, List),
    Nil,
}

fn main() {
    let list = List::Cons(1, List::Nil);
}`,"rustc reports E0072: recursive type List has infinite size, and suggests inserting indirection such as Box, Rc, or a reference."),e("The compiler is not being pedantic. A `List` value would need to contain a `List`, which would need to contain another, with no base case for the layout. A pointer breaks the recursion because its size is known. The same error appears in tree nodes, expression ASTs, and any enum whose variant contains the enum itself."),t(String.raw`use std::rc::Rc;

fn main() {
    let shared = Rc::new(String::from("config"));
    let first = Rc::clone(&shared);
    let second = Rc::clone(&shared);
    println!("{} {} {}", shared, first, second);
    println!("strong={}", Rc::strong_count(&shared));
}`,"Rc::clone increments a count; it does not copy the String. The last handle drops the value."),e("`Rc<T>` provides shared ownership on a single thread. Cloning is cheap and gives another immutable handle; the value lives until the last handle disappears. It does not let you mutate through the shared handle, because that would create aliased mutation, the exact thing the borrow checker exists to prevent. `Rc` is also not atomic: its counter is a plain integer, so sharing it across threads is a data race, and the compiler rejects it because `Rc<T>` is not `Send`."),e("When sharing and mutation are both genuinely required, `RefCell<T>` moves the borrow check from compile time to runtime. It hands out `Ref` and `RefMut` guards and keeps a borrow flag. The rules are the same: any number of shared borrows, or exactly one mutable borrow, never both. The difference is that a violation panics at the point of the second borrow instead of failing the build. That is a deliberate trade: more flexibility inside a single-threaded graph, less proof ahead of time."),t(String.raw`use std::cell::RefCell;

fn main() {
    let log = RefCell::new(Vec::new());
    log.borrow_mut().push("start");
    log.borrow_mut().push("stop");
    println!("{:?}", log.borrow());
}`,"Each borrow_mut guard is temporary. The flag returns to zero at the end of the statement, which is why the next borrow succeeds."),t(String.raw`use std::cell::RefCell;

fn main() {
    let value = RefCell::new(1);
    let first = value.borrow();
    let second = value.borrow_mut();
    println!("{} {}", first, second);
}`,"This compiles and then panics with BorrowMutError: the shared guard is still alive when the mutable borrow is requested.",{runnable:!1,label:"Panics at runtime"}),a("Under the hood","`RefCell` stores a borrow flag next to the value. `borrow` increments it, `borrow_mut` requires it to be zero, and each guard decrements it in Drop. The check is a small runtime cost, not an allocation, and the borrow flag is reset deterministically when the guard is dropped. `Cell<T>` is the lighter sibling for `Copy` values: it replaces the value and returns a copy, so there is no guard and no borrow error. Neither type is thread-safe; `Rc<RefCell<T>>` is a single-threaded construction, and moving it to another thread fails to compile because `Rc` is not Send."),e("`Rc<RefCell<T>>` is the combination people reach for when they want a mutable graph. It works, and it hides two hazards. First, a reentrant borrow can panic in the middle of an operation, leaving partial state; the borrow flag is not a transaction. Second, strong references can form cycles: a parent owns a child, the child owns the parent, and neither count ever reaches zero, so the memory leaks even though Rust has no garbage collector. The fix is to make one direction weak."),t(String.raw`use std::cell::RefCell;
use std::rc::{Rc, Weak};

struct Node {
    name: &'static str,
    parent: RefCell<Weak<Node>>,
    children: RefCell<Vec<Rc<Node>>>,
}

fn main() {
    let parent = Rc::new(Node {
        name: "root",
        parent: RefCell::new(Weak::new()),
        children: RefCell::new(Vec::new()),
    });
    let child = Rc::new(Node {
        name: "leaf",
        parent: RefCell::new(Rc::downgrade(&parent)),
        children: RefCell::new(Vec::new()),
    });
    parent.children.borrow_mut().push(Rc::clone(&child));
    println!("{} -> {}", child.name, child.parent.borrow().upgrade().unwrap().name);
    println!("children={}", parent.children.borrow().len());
}`,"The parent owns the child strongly; the child points back weakly. upgrade returns None once the parent is gone, instead of keeping it alive."),e("`Weak<T>` is a non-owning handle. It does not contribute to the strong count, and `upgrade` returns `Option<Rc<T>>`: Some while the value lives, None after it has been dropped. Use it for back-edges, caches that may be cleared, and observer lists where the observer should not extend the subject lifetime. A `Weak` that keeps returning None is a design signal: the owner is gone, and the back-edge should not pretend otherwise."),n("Which pair matches the job to the tool?",["Box shares ownership across threads; Rc frees automatically","Box provides unique heap ownership; Rc provides shared single-thread ownership","RefCell provides thread safety; Rc provides mutation","Weak keeps a value alive; Box breaks cycles"],1,"Box is one owner with indirection. Rc is shared ownership on one thread. Weak is non-owning, and RefCell is runtime-checked mutation."),n("What happens when a RefCell borrow is still alive and you request a mutable borrow?",["The compiler rejects the program","The mutable borrow waits until the shared borrow ends","The program panics with BorrowMutError","The value is cloned automatically"],2,"RefCell enforces the aliasing rule at runtime: a conflicting borrow panics immediately. The compiler cannot see the conflict because the borrows are dynamic."),a("From another language","JavaScript objects are shared mutable references managed by a garbage collector; there is no separate notion of who owns the object. Rust splits the two axes: `Rc` answers who shares it, `RefCell` answers who may mutate it. If you come from C++, Box is close to `std::unique_ptr`, Rc to `std::shared_ptr`, and Weak to `std::weak_ptr`; RefCell has no direct equivalent because C++ trusts you not to alias mutably. If you come from Go or Java, remember that Rc is not a tracing collector: cycles leak unless you break them."),i("You need two owners of one immutable configuration on a single thread, plus one place that appends to a shared log. Which smart pointers do you choose, and why not Arc<Mutex>?","Use `Rc<Config>` for the immutable configuration, because sharing read-only data only needs reference counting. Use `Rc<RefCell<Vec<String>>>` for the log if the appenders are in the same thread and need interior mutability. Arc and Mutex are for cross-thread sharing; paying atomic counting and locking on one thread adds cost and contention without adding a guarantee. If the log is only appended from one place, a plain owner with `&mut` is simpler still.","Separate the two axes: how many owners, and does anything mutate? Then ask whether threads are involved at all."),o(["Replace one Box in the expression tree with two Rc handles and observe what stops compiling; explain why the enum no longer has a unique owner.","Write a RefCell example that holds two shared borrows at once, then one that panics on a mutable borrow. Predict the panic message before running it.","Sketch a parent-child graph on paper, mark the strong and weak edges, and trace the counts when the parent is dropped."]),l(["Run the expression-tree example and add a Multiplication variant with two boxed children.","Explain the Rc count out loud after each clone, before printing strong_count.","Reproduce the BorrowMutError deliberately, read the message, and then fix it by shortening the first borrow.","Solve the linked problem; build the list by prepending in reverse and trace the boxes on paper.","Write one sentence for each pointer type that states the problem it solves and the price it charges."]),h("chapter 15","The standard library docs for Rc, RefCell, and Weak describe the exact runtime checks and counts.")],checkpoint:c("Create an Rc holding the text shared, clone it once, and print Rc::strong_count for the original. The answer is 2.",`use std::rc::Rc;

let label = Rc::new("shared");
// Clone the Rc, then print the strong count.`,"2",["Rc::clone takes a reference to the handle.","Rc::strong_count reads the number of strong handles."],`use std::rc::Rc;

let label = Rc::new("shared");
let another = Rc::clone(&label);
println!("{}", Rc::strong_count(&label));
let _ = another;`),problem:"rsm-boxed-sum"},{id:"rsm-18-testing",title:"Mission 18 \xB7 Tests as executable specifications",summary:"Write tests whose failures diagnose themselves, organise unit and integration tests, and treat a red test as a precise question.",level:"intermediate",minutes:80,language:"rust",tags:["Rust","Testing","Cargo","Assertions"],objectives:["Write focused unit tests and explain what each one claims.","Choose between assert, assert_eq, should_panic, and a Result-returning test.","Organise unit, integration, and documentation tests so each tests the right boundary."],sections:[e("A test is not proof. It is a claim that can fail, written in the same language and compiled by the same toolchain as the code it describes. That modesty is the point: a good test turns a vague belief about behaviour into a specific example the machine will re-check after every change. The failure message is the product. A test that fails without telling you which input broke, what you expected, and what you got has wasted the run."),t(String.raw`fn median(mut values: Vec<i32>) -> i32 {
    values.sort();
    values[values.len() / 2]
}

fn main() {
    assert_eq!(median(vec![3, 1, 2]), 2);
    assert_eq!(median(vec![4, 1, 3, 2]), 3);
    println!("ok");
}`,"A plain main can host assertions, which is enough to see the mechanism before Cargo is involved."),e("In a Cargo project, `#[test]` marks a function that the test harness runs. A test passes when it returns normally and fails when it panics. Assertions are the usual way to panic, but `panic!` and `unwrap` on an unexpected Err work too. Unit tests normally live in a `#[cfg(test)] mod tests` beside the code, so they can reach private helpers; that is the right boundary for testing an algorithm rather than a public contract."),t(String.raw`fn median(mut values: Vec<i32>) -> i32 {
    values.sort();
    values[values.len() / 2]
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn keeps_the_upper_median() {
        assert_eq!(median(vec![4, 1, 3, 2]), 3);
    }

    #[test]
    #[should_panic(expected = "index out of bounds")]
    fn rejects_an_empty_input() {
        median(Vec::new());
    }
}`,"The tests module is compiled only for tests. `use super::*` imports the parent module, including private items.",{runnable:!1,label:"Test module"}),g(String.raw`$ cargo test
running 2 tests
test tests::keeps_the_upper_median ... ok
test tests::rejects_an_empty_input ... ok

test result: ok. 2 passed; 0 failed; 0 ignored`,"Cargo compiles a separate test binary, runs each test, and reports the names that failed."),e('`assert_eq!` is usually better than `assert!` because it prints both sides and a diff. Add a message when the input is not obvious: `assert_eq!(actual, expected, "case {input:?}")`. `assert_ne!` is the same tool for difference. `#[should_panic]` specifies that a function must fail, but by itself it accepts any panic; `#[should_panic(expected = "...")]` narrows it to a message. That message is still coupled to wording, so use it for an invariant you genuinely want to pin, not for every failure path.'),e("A test can also return `Result<(), E>` and use `?`. That is convenient when setup is fallible, but the failure usually prints only the error, not the expected and actual values. Prefer explicit assertions for the interesting comparison and reserve Result-returning tests for plumbing that cannot be expressed without early returns."),s(String.raw`fn main() {
    let actual: i32 = 4;
    let expected: &str = "4";
    assert_eq!(actual, expected);
}`,'rustc reports E0308: expected &str, found i32. An assertion compares values, not their display forms, so 4 and "4" are different types.'),e("The error is useful because it points at the comparison, not at the formatting. If the value under test is a number, keep the expectation a number. If the public behaviour really is text, convert deliberately with `to_string` and assert on strings, accepting that the test now covers formatting as well as arithmetic."),t(String.raw`fn grade(score: i32) -> &'static str {
    match score {
        90..=100 => "A",
        80..=89 => "B",
        70..=79 => "C",
        _ => "F",
    }
}

fn main() {
    let cases = [(95, "A"), (85, "B"), (72, "C"), (50, "F")];
    for (score, expected) in cases {
        assert_eq!(grade(score), expected, "score {}", score);
    }
    println!("{} cases pass", cases.len());
}`,"A table of cases keeps the shape of the test visible and makes the failing input part of the message."),a("Under the hood","The built-in harness runs each test in its own thread by default, which is fast but means tests that share a file, an environment variable, or a global can race. `cargo test -- --test-threads=1` serialises them. `--nocapture` shows stdout from passing tests. Tests compile with `cfg(test)` enabled, so test-only imports and helpers do not bloat the release binary. Doc tests are extracted from documentation comments and compiled as separate crates that link against your library, which is why they catch examples that no longer type-check."),n("A test passes. What have you actually learned?",["The code is correct for every possible input","The specific checked example holds under the current build","The program has no bugs left","The compiler proved the function total"],1,"A passing test is evidence for one example, not a proof for all inputs. The value comes from choosing examples that represent the contract."),n("Where does an integration test normally live, and what can it call?",["In src/ next to the code; it can call private helpers","In tests/; it sees the crate as an external user and can call only the public API","In benches/; it runs only in release mode","In examples/; it is compiled as documentation"],1,"Each file in tests/ is a separate crate that links against your library, so it tests the public surface rather than internals."),a("From another language","RSpec, Jest, and Mocha bring their own runners, matchers, and file conventions. Rust ships a harness with the compiler, so a test dependency is optional rather than assumed. Python pytest fixtures have no direct equivalent; Rust tests are plain functions, and shared setup is usually a helper function that returns a value. Go table tests map almost one-to-one onto a slice of tuples and a loop. The biggest adjustment is that assertions are macros with type checking, so a mismatched expectation fails to compile before it fails at runtime."),i("Why is `assert_eq!(actual, expected)` more useful than `assert!(actual == expected)` when a test fails?","`assert_eq!` prints both values and a diff, so the failure states what was expected, what was produced, and often where they diverge. `assert!` prints only that the condition was false, which forces you to add a message or rerun with extra printing. The comparison macro also requires Debug, which keeps test values inspectable by construction.","Think about what you need to see at 2 a.m. when the test is red."),o(["Add a failing case to the grade table and read the exact assertion output before fixing it.","Write a should_panic test for a function that divides by zero, then narrow it with expected.","Move one assertion from main into a #[test] in a Cargo project and run cargo test with a name filter."]),l(["Run the assertion and table examples, predicting the output first.","Write the retrieval answer, then list the three pieces of information a good failure message contains.","Create a small Cargo project with one unit test and one integration test; make each fail once on purpose.","Solve the linked problem and add an empty-input case before trusting the median function.","Summarise the difference between testing a private helper and testing a public contract in two sentences."]),h("chapter 11","The Cargo Book chapters on cargo test and the test harness cover filters, ignored tests, and doc tests.")],checkpoint:c("Assert that 2 + 2 is 4, then print tests pass.",`// One assertion, then the success line.
`,"tests pass",["assert_eq! takes the expected value first and the actual value second.","The success line is a plain println!."],`assert_eq!(4, 2 + 2);
println!("tests pass");`),problem:"rsm-median"},{id:"rsm-19-crates",title:"Mission 19 \xB7 Crates, features, and the dependency you did not write",summary:"Read a manifest as a contract, a lockfile as evidence, and a feature flag as a promise about compatibility.",level:"intermediate",minutes:80,language:"rust",tags:["Rust","Cargo","Crates","Semver"],objectives:["Explain what a Cargo version requirement allows and what the lockfile fixes.","Reason about additive features, optional dependencies, and feature unification.","Review a dependency for compatibility, surface area, and supply-chain risk."],sections:[e("Every dependency is code you ship but did not write. Cargo makes adding one a single line in a manifest, which is convenient and a little dangerous: the line is a compatibility promise, a build-time contract, and a supply-chain decision at once. Reading it carefully is cheaper than debugging a resolution surprise later."),e("A `Cargo.toml` has a small vocabulary. `[package]` names the crate, its version, its edition, and optionally its minimum supported Rust version. `[dependencies]` lists what the crate needs at runtime. `[dev-dependencies]` are for tests, examples, and benchmarks. `[build-dependencies]` are for a build script. A dependency can be a path, a git revision, or a registry version, and it can enable features or opt out of defaults."),g(String.raw`cargo new inventory
cargo add serde --features derive
cargo tree
cargo tree -d
cargo update
cargo install cargo-audit
cargo audit`,"cargo add edits the manifest; cargo tree shows the resolved graph; cargo tree -d finds duplicate versions; cargo-audit is a separate binary, so install it once before checking the lockfile against the RustSec database."),t(String.raw`fn parse_version(text: &str) -> (u32, u32, u32) {
    let mut parts = text.split('.').map(|part| part.parse().unwrap_or(0));
    (
        parts.next().unwrap_or(0),
        parts.next().unwrap_or(0),
        parts.next().unwrap_or(0),
    )
}

fn main() {
    for version in ["1.4.2", "2.0", "1"] {
        let (major, minor, patch) = parse_version(version);
        println!("{} -> {}.{}.{}", version, major, minor, patch);
    }
}`,"A version is three numbers with a compatibility story attached. Parsing it is easy; deciding what compatibility means is the interesting part."),e('For a 1.x crate, semver says patch releases fix bugs, minor releases add compatible features, and a major release may break. For 0.x, the minor position is the compatibility boundary: 0.4 to 0.5 may break. Cargo reads a requirement such as `version = "1.2"` as a caret requirement: at least 1.2.0 and below 2.0.0. `=1.2.3` pins exactly, `~1.2` allows patch changes, and `*` opts out of compatibility checking entirely. The lockfile records the exact versions and checksums that were resolved. Commit it for applications so builds and CI agree; for libraries it does not constrain downstream users, but it still makes your own CI reproducible.'),t(String.raw`use std::cmp::Ordering;

fn compare(left: &str, right: &str) -> Ordering {
    fn parse(text: &str) -> (u32, u32, u32) {
        let mut parts = text.split('.').map(|part| part.parse().unwrap_or(0));
        (
            parts.next().unwrap_or(0),
            parts.next().unwrap_or(0),
            parts.next().unwrap_or(0),
        )
    }
    parse(left).cmp(&parse(right))
}

fn main() {
    println!("{:?}", compare("1.2.3", "1.2.4"));
    assert_eq!(compare("2.0.0", "1.9.9"), Ordering::Greater);
}`,"Tuple comparison compares fields left to right, which is exactly semver precedence for three numeric parts."),s(String.raw`use serde::Serialize;

fn main() {}`,"rustc reports E0432: unresolved import serde, with a help that the crate may be missing. A use path cannot fix a dependency that is not in the manifest."),e('The error is a build-graph error, not a syntax error. In a Cargo project the fix is a dependency entry, not a different module path. If the crate is present but the item is behind a feature, the error often changes to "no Serialize in the root" or mentions that the item is cfg-gated; then the fix is to enable the feature, not to add the crate twice. This is why the manifest and the source have to be read together.'),e("Features are additive sets of cfg flags. Enabling a feature must not remove API or change behaviour in a way that breaks another crate in the same build, because Cargo unifies features across the graph: if two dependencies ask for different subsets, the build gets the union. Optional dependencies create implicit features with the same name unless you use `dep:` syntax. `default-features = false` is useful for smaller builds or no_std support, but another crate in the graph may turn the defaults back on; feature unification is per build, not per dependent."),e("A workspace shares one lockfile and one target directory across member crates. That keeps versions aligned and builds incremental across packages, but it also means a dependency added by one member is resolved for everyone. Build scripts are compiled and run on the host before your crate is built; they can emit cfg flags, link native libraries, or generate code. They are powerful and they execute arbitrary code, so keep them small, deterministic, and reviewed like any other dependency."),a("Under the hood","Cargo resolves a version graph, unifies features, and writes fingerprints into target/ so unchanged units are not rebuilt. The registry cache lives under ~/.cargo; the lockfile is the record of the exact graph. Incremental compilation trades disk and some reproducibility for faster rebuilds. A build script is a separate crate compiled for the host, which is why cross-compilation sometimes fails there before it fails in your code. Proc macros are also host-compiled, so a macro crate must build for the machine doing the compiling, not the target."),e("Before adding a dependency, ask four questions. Does it solve a problem larger than the code you would write? Is its licence compatible with your distribution? Does its MSRV fit yours, and does it support the targets you ship? And is the maintained surface small enough to audit? `cargo tree` shows the transitive graph, `cargo tree -e features` shows why a feature is on, and `cargo audit` checks known advisories. Fewer features and fewer transitive crates are not purity; they are a smaller contract."),n('What does the requirement version = "1.2" allow Cargo to select?',["Exactly 1.2.0","Any version from 1.2.0 up to, but not including, 2.0.0","Any 1.x version, including 1.0.0","Only patch releases after 1.2"],1,"A bare requirement is a caret requirement: compatible updates from 1.2.0 up to, but not including, 2.0.0. That includes 1.9 and 1.10."),n("What is the lockfile for?",["It lists the features you intend to use","It records the exact resolved versions and checksums for reproducible builds","It replaces Cargo.toml for applications","It stores compiled artifacts for publishing"],1,"The manifest states intent and ranges; the lockfile records the exact graph that was resolved so another machine can reproduce it."),a("From another language","npm installs into a per-project node_modules and resolves semver ranges with its own algorithm; Cargo uses one shared registry cache and a single resolved graph per workspace. package-lock.json and Cargo.lock serve the same reproducibility role, but Cargo.lock is also used by `cargo install` and by binaries. Go modules use minimal version selection, which picks the lowest version that satisfies every requirement rather than the highest compatible one. Ruby Bundler is closer to Cargo: a Gemfile states ranges and Gemfile.lock records the resolution."),i("Why can enabling a feature on one dependency change the build of another dependency, even when no version changed?","Cargo unifies features across the whole dependency graph for a single build. If two crates depend on the same package, the build gets the union of the requested features, so a feature enabled by one path can activate code or dependencies for the other. Well-designed features are additive and composable for exactly this reason; mutually exclusive features or features that change public behaviour are a compatibility hazard.","Think about one package appearing twice in the graph with different feature sets, and what the compiler can build."),o(["Run cargo tree on a project with two dependencies and find one transitive crate you did not choose.","Change a requirement from 1.2 to =1.2.0, run cargo update, and observe what the lockfile does.","Add an optional dependency behind a feature, then build once with the feature and once without."]),l(["Read a real Cargo.toml line by line and say what each section controls.","Explain the difference between the manifest and the lockfile without looking at notes.","Break a build by removing a dependency while keeping the use statement, then fix it in the manifest.","Solve the linked problem, then compare its version parsing with Cargo caret semantics.","Write a short dependency review checklist you would actually use before adding a crate."]),h("chapter 14","The Cargo Book covers features, workspaces, build scripts, and publishing in more depth than the Book.")],checkpoint:c("Split the version 1.4.2 on dots and print major.minor as 1.4.",`let version = "1.4.2";
// Split the version and print the first two parts joined by a dot.`,"1.4",["split returns an iterator of string slices.","Collect the parts and index the first two."],`let version = "1.4.2";
let parts: Vec<&str> = version.split('.').collect();
println!("{}.{}", parts[0], parts[1]);`),problem:"rsm-version-compare"},{id:"rsm-20-io",title:"Mission 20 \xB7 Files, bytes, and the edge of the program",summary:"Put I/O at the edge, keep parsing pure, and make the UTF-8 and error decisions explicit instead of accidental.",level:"intermediate",minutes:80,language:"rust",tags:["Rust","I/O","Files","Paths"],objectives:["Choose between read_to_string, read, and buffered line reading.","Use Path and PathBuf without assuming a separator or valid UTF-8.","Separate fallible I/O from the pure transformation that deserves the tests."],sections:[e("Every program that touches the outside world has an edge. On one side are values with types the compiler can check; on the other are bytes, paths, permissions, and failures that no type can promise. Rust makes the edge visible with `io::Result`, `PathBuf`, and `BufRead`. The design skill is to keep that edge thin: read and write in one place, convert to ordinary data immediately, and test the transformation without a filesystem."),e("`fs::read_to_string` is the shortest path from a file to a `String`. It opens the file, reads all bytes, validates UTF-8, and returns `io::Result<String>`. That validation is a feature: invalid UTF-8 becomes `ErrorKind::InvalidData` instead of a String with replacement characters. If the data is not text, use `fs::read`, which returns `Vec<u8>` and makes no encoding claim. If the file is large or streamed, `File::open` plus `BufReader` avoids holding everything in memory."),t(String.raw`fn count_errors(text: &str) -> usize {
    text.lines()
        .filter(|line| line.starts_with("ERROR"))
        .count()
}

fn main() {
    let log = "INFO boot\nERROR disk\nWARN low\nERROR auth\n";
    println!("{}", count_errors(log));
}`,"The core is a pure function over &str. A test can pass a literal; main can pass a file without changing the rule."),e("That split is the whole architecture of a healthy command-line tool. `count_errors` knows nothing about files, permissions, or encodings, so its tests are fast and deterministic. The edge function decides how to open the file, how to report an error, and whether to exit. When the pure core is total, the number of interesting I/O failure paths shrinks to the handful at the edge."),e('Paths are not strings. `Path` is a borrowed, unsized view of an operating-system path, like `str` for text; `PathBuf` owns one, like `String`. `join` inserts the platform separator and handles absolute components correctly. Do not build paths with `format!("{}/{}", directory, name)`: the forward slash is a Unix assumption, and it breaks on Windows and in some archive formats. Use `file_name`, `extension`, `parent`, and `with_extension` for the components you actually mean.'),t(String.raw`use std::path::PathBuf;

fn main() {
    let mut path = PathBuf::from("logs");
    path.push("app.log");
    println!("{}", path.display());
    println!("{:?}", path.extension());
    println!("{:?}", path.file_stem());
}`,"display is for humans and is lossy; join and push are how paths are built. The separator follows the platform."),e("For line-oriented input, `BufRead::lines` is the idiomatic interface. It strips the trailing newline and an optional carriage return, and it yields `io::Result<String>` because reading can fail partway through. `BufReader` batches reads into an internal buffer, so you are not making one syscall per line. The same pattern works for a file, standard input, or an in-memory `Cursor`, which is what makes it testable without touching the disk."),t(String.raw`use std::io::{self, BufRead};

fn main() {
    let input = "alpha\nbeta\n";
    let reader = io::Cursor::new(input.as_bytes());
    for line in reader.lines() {
        match line {
            Ok(text) => println!("{}", text),
            Err(error) => eprintln!("{}", error),
        }
    }
}`,"Cursor implements BufRead over a byte slice, so the production loop and the test loop are the same code."),e("Standard input is a locked handle: `io::stdin().lock()` gives you a `BufRead` you can call `lines()` on. `read_line` keeps the newline, so trim it deliberately when the newline is not part of the value. For binary protocols, use `read_exact` into a buffer and parse fields explicitly; line reading is only appropriate when the format is line-delimited text."),s(String.raw`use std::fs;

fn main() -> Result<(), std::num::ParseIntError> {
    let text = fs::read_to_string("count.txt")?;
    let count: i32 = text.trim().parse()?;
    println!("{}", count);
    Ok(())
}`,"rustc reports E0277: ? could not convert io::Error to ParseIntError, because From<io::Error> is not implemented for ParseIntError."),e("One return type cannot represent both failures unless it can absorb both. The smallest honest fix is a custom enum with a variant for each source, plus `From` impls. For an application edge, `Box<dyn std::error::Error>` is often enough and keeps the source chain. Wrapping both in a String would compile with `map_err`, but it throws away the distinction between a missing file and a malformed number, which is exactly the distinction a caller needs."),e("`io::Error` carries an `ErrorKind`: `NotFound`, `PermissionDenied`, `AlreadyExists`, `InvalidData`, and so on. Match on the kind for recoverable policy, such as creating a default file when one is missing. Do not match on the formatted message; it is not stable across platforms or Rust versions. A missing file on Linux and a missing file on Windows share a kind but not always the same text."),a("Under the hood","`read_to_string` reads bytes and then validates UTF-8; invalid sequences produce `InvalidData` rather than a lossy conversion. `lines()` allocates a String per line and strips `\\n` and an optional `\\r`. `BufReader` uses an 8 KiB buffer by default and can be tuned. Paths are `OsStr`, not guaranteed UTF-8: on Unix they are arbitrary bytes, and on Windows they use a platform-specific encoding. `display()` is explicitly lossy, which is fine for messages and wrong for round-tripping a path. Standard output is line-buffered, so a loop of small writes pays a flush per line; a `BufWriter` batches them, and flushing at the end is part of the contract."),n("Which function should you use for a file whose encoding is unknown or binary?",["fs::read_to_string, because String is easier to handle","fs::read, because it returns bytes without a UTF-8 claim","File::open alone, because opening validates the encoding","std::io::stdin, because it handles binary automatically"],1,"fs::read returns Vec<u8> and makes no text assumption. read_to_string fails on invalid UTF-8, which is correct for text and wrong for binary."),n("Why wrap a File in a BufReader before reading lines?",["It decrypts the file","It reduces the number of syscalls by batching reads","It validates UTF-8 before every line","It makes the file seekable"],1,"BufReader reads a block at a time into memory and serves lines from that buffer, which is much cheaper than one syscall per line."),a("From another language","Node returns a Buffer or a string from fs.readFile and throws on failure; the encoding decision is an argument. Python distinguishes text and binary modes and raises UnicodeDecodeError for bad text; Rust makes the same distinction through `read_to_string` versus `read`. Ruby readlines returns an array and hides the file handle; Rust streams lines lazily. Go returns `(bytes, error)` and often wraps the file in a scanner whose Err must be checked after the loop. Rust keeps the error in every line Result, which is verbose but impossible to forget silently."),i("Why is read_to_string the wrong choice for a file of unknown encoding, and what should replace it?","read_to_string validates the entire file as UTF-8 and returns InvalidData if any byte sequence is not valid UTF-8. For unknown or binary data, use fs::read to get Vec<u8> and parse the bytes explicitly, or stream through a BufReader and handle chunks. Choosing the text API is a claim about the data; make the claim only when the format actually guarantees it.","Ask what the function promises about the bytes before it returns a String."),o(["Change count_errors to count WARN as well, and keep the function pure so it can still take a literal.","Build a PathBuf with a file stem and extension, then print parent, file_name, and extension for a nested path.","Read the same three lines from a Cursor and from standard input, and explain which code changed."]),l(["Run the pure counting example and add a case for an empty log.","Explain the difference between read_to_string and read without looking at the lesson.","Build the PathBuf example and observe the separator on your platform; then replace push with a format! string and explain why it is worse.","Solve the linked problem, then add a line that begins with ERROR but has leading spaces and decide whether it should count.","Write down the boundary of your next program: which functions touch the outside world, and which are pure."]),h("chapter 12.3","The std::io and std::fs documentation is the reference for ErrorKind, BufRead, and Path semantics.")],checkpoint:c("Count the non-empty lines in the text and print lines=2.",`let text = "one two\\n\\nthree\\n";
// Count non-empty lines and print lines=<count>.`,"lines=2",["lines() splits on newlines, including a trailing one.","Reject lines whose trimmed form is empty."],`let text = "one two\\n\\nthree\\n";
let count = text.lines().filter(|line| !line.trim().is_empty()).count();
println!("lines={}", count);`),problem:"rsm-log-counts"}];var R=[{id:"rsm-21-cli",title:"Mission 21 \xB7 Command-line tools that behave",summary:"Turn a Rust function into a real command-line program: arguments, streams, exit codes, a stable interface, and a core you can test without a terminal.",level:"intermediate",minutes:80,language:"rust",tags:["Rust","CLI","Exit codes","Structure"],objectives:["Read arguments with env::args and validate them once at the edge.","Send normal output to stdout, diagnostics to stderr, and a meaningful exit code to the shell.","Separate parsing, running, and reporting so the core is testable without a process.","Recognise when a parser such as clap earns its dependency."],sections:[e("A command-line tool is a contract with three parties: the person typing, the shell that starts the process, and whatever reads the output. Most beginner tools satisfy only the first. They print a friendly line, then exit 0 even after a failure, so a script that chains them together cannot tell success from disaster. The shape to aim for is always the same: **parse** raw strings into typed values at the edge, **run** a pure core that knows nothing about `ARGV`, then **report** through the right stream with the right exit code.\n\nEvery argument arrives as a string, even when it looks like a number. `env::args()` yields `String` and panics if an argument is not valid Unicode; `env::args_os()` yields `OsString` and lets you reject bad bytes with a message instead of a crash."),g(String.raw`cargo new wordcount
cd wordcount
cargo run -- --help
cargo run -- README.md
cargo run -- --missing.txt; echo "exit: $?"`,"`--` separates Cargo's own flags from the arguments your program receives. The final echo proves the shell can see the exit status."),t(String.raw`use std::env;

fn main() {
    let args: Vec<String> = env::args().skip(1).collect();
    println!("program: {}", env::args().next().unwrap_or_default());
    println!("arguments: {:?}", args);
    println!("count: {}", args.len());
}`,"`skip(1)` drops the executable path. Every remaining argument is a String, even when it looks like a number."),s(String.raw`use std::env;

fn main() {
    let first = env::args().nth(1).unwrap();
    let number: i32 = first.parse().unwrap();
    println!("{}", number + 1);
}`,'Both unwraps are promises you cannot keep. A missing argument panics with "called Option::unwrap() on a None value"; a non-numeric one panics with a ParseIntError. The shell sees exit code 101 and a backtrace instead of a diagnosis.'),e('Design the interface before the implementation. A good small tool answers four questions in its own help text: what does it do, what arguments does it take, what does it print, and what does it return on failure? `--help` prints usage to stdout and exits 0, so `tool --help | less` and shell completion work. `--version` prints the package version (Cargo exposes it as `env!("CARGO_PKG_VERSION")`) to stdout and also exits 0. Reserve stderr and a non-zero status for a genuinely malformed invocation.\n\nExit codes are part of the API. Pick a small, documented set: 0 success, 1 a runtime failure such as a missing file, 2 a usage error such as an unknown flag. Scripts branch on these numbers. A tool that returns 0 after failing is worse than one that crashes loudly, because automation will believe it.'),t(String.raw`use std::process;

#[derive(Debug)]
struct Options {
    path: String,
    upper: bool,
}

fn parse(args: &[String]) -> Result<Options, String> {
    let mut path = None;
    let mut upper = false;
    let mut index = 0;
    while index < args.len() {
        match args[index].as_str() {
            "--upper" => upper = true,
            flag if flag.starts_with("--") => {
                return Err(format!("unknown flag: {}", flag));
            }
            value => {
                if path.is_some() {
                    return Err(String::from("only one path is accepted"));
                }
                path = Some(value.to_string());
            }
        }
        index += 1;
    }
    match path {
        Some(path) => Ok(Options { path, upper }),
        None => Err(String::from("missing path")),
    }
}

fn main() {
    let args: Vec<String> = std::env::args().skip(1).collect();
    if args.iter().any(|argument| argument == "--help") {
        println!("usage: shout [--upper] <path>");
        return;
    }
    let options = match parse(&args) {
        Ok(options) => options,
        Err(message) => {
            eprintln!("error: {}", message);
            process::exit(2);
        }
    };
    println!("path={} upper={}", options.path, options.upper);
}`,"Parsing returns a typed Options value or an explanation. Nothing below this point has to inspect a raw string again.",{runnable:!1,label:"CLI"}),a("Under the hood","A process begins with three open streams: stdin (0), stdout (1), and stderr (2). `println!` writes to stdout, `eprintln!` writes to stderr. The shell reads the numeric exit status; by convention 0 means success and any non-zero value means failure. `std::process::exit(code)` ends the process immediately, so buffered stdout may not flush. Prefer returning a `Result` from `main` or printing before exiting.","note"),e('For anything larger than a toy, use the ecosystem rather than growing your own parser. `clap` derives an interface from a struct and provides `--help`, `--version`, value validation, and completions. That is a real dependency with real compile time, so the decision is a trade: hand-rolled parsing for a few positional arguments, clap once you have subcommands or more than a handful of flags. The shell removes quotes before your program starts, so `"two words"` arrives as one argument while `two words` arrives as two. Treat arguments as opaque strings from the operating system and never rebuild a command line by joining with spaces.'),t(String.raw`use std::fs;

fn count_words(text: &str) -> usize {
    text.split_whitespace().count()
}

fn main() {
    let path = match std::env::args().nth(1) {
        Some(path) => path,
        None => {
            eprintln!("usage: wordcount <path>");
            std::process::exit(2);
        }
    };
    match fs::read_to_string(&path) {
        Ok(text) => println!("{}", count_words(&text)),
        Err(error) => {
            eprintln!("could not read {}: {}", path, error);
            std::process::exit(1);
        }
    }
}`,"The pure core is `count_words`; the outer layer owns files, messages, and exit codes. That split is why the logic is easy to test.",{runnable:!1,label:"CLI"}),a("From another language","In JavaScript, `process.argv` includes the interpreter path and an unhandled rejection exits non-zero but often with a stack trace. In Python, `sys.argv[0]` is the script name and `argparse` handles the contract for you. In Go, `os.Args[0]` is the binary and flags live in `flag`. Rust gives you the raw vector and no framework in the standard library, which is deliberate: the language stays small, and the ecosystem supplies parsers.","note"),n("Why is printing an error with println! and then exiting 0 a bug?",["The message is too long","The shell and any script will treat the command as successful","stdout cannot hold error text","Rust forbids printing before exit"],1,"Exit status is the machine-readable result. A non-zero code is how the caller learns that the command failed."),n("What does env::args() do with an argument that is not valid Unicode?",["Replaces invalid bytes with question marks","Skips it silently","Panics, because the iterator yields String","Returns an empty String"],2,"args() must produce String values. Use args_os() when arbitrary bytes must be handled without a panic."),i("You are writing a small tool that reads a file and prints a count. Describe the parse, run, and report layers, including which stream each message belongs on and which exit codes you would choose.","Parse turns `env::args` into a typed options value and reports usage errors on stderr with exit code 2. Run is a pure function that takes the path or the loaded text and returns a Result with the count. Report prints the count to stdout on success and a human diagnosis to stderr with exit code 1 on a runtime failure, so scripts can branch on 0 versus non-zero.","Start at the edge: who converts strings, who does the work, who decides the exit status?"),o(["Run the word counter with no argument, a missing file, and a real file; record the exit code each time with `echo $?`.","Add a `--upper` flag that uppercases the output, and make the parser reject `--upper` twice with a usage error.","Move the counting logic into a function that accepts `&str` and prove it with three assertions, without starting a process."]),l(["Minutes 0\u201310: build and run a program that prints its arguments and the executable path.","Minutes 10\u201330: break the unwrap version with a missing and a non-numeric argument, then rewrite parsing to return Result and print usage on stderr.","Minutes 30\u201345: complete the Book Lab, then make the parser reject one malformed case it currently accepts.","Minutes 45\u201365: solve the flags problem without looking at the hints; test the empty vector and a missing value after the flag.","Minutes 65\u201380: answer the retrieval prompt from memory, then write the tool's interface in four lines: purpose, arguments, stdout, exit codes."]),h("chapters 12.1 and 12.3, the command-line and refactoring chapters")],checkpoint:c('Given args = ["--name", "Ada"], read the value after --name and print name=Ada.',`let args = ["--name", "Ada"];
// Read the value after --name and print name=<value>.
`,"name=Ada",["The flag is args[0]; its value is args[1].","Use `args.get(1)` to avoid indexing past the end."],String.raw`let args = ["--name", "Ada"];
let name = args.get(1).copied().unwrap_or("world");
println!("name={}", name);`),problem:"rsm-flags"},{id:"rsm-22-threads",title:"Mission 22 \xB7 Threads: ownership across a boundary",summary:"Spawn real operating-system threads, move values into them, receive results through joins and channels, and share state only when the ownership rules force you to.",level:"intermediate",minutes:80,language:"rust",tags:["Rust","Threads","Channels","Mutex"],objectives:["Spawn a thread and collect its result with join.","Explain why a spawned closure needs move or a scope.","Transfer values with an mpsc channel instead of sharing them.","Choose between scoped threads, channels, and Arc<Mutex<T>> for a given shape of work."],sections:[e("A thread is a second stream of execution inside one process. It has its own stack and shares the heap with every other thread. That sharing is the source of both the power and the danger: two threads can touch the same memory at the same time, and if either writes while the other reads, the result is a data race. Rust does not pretend threads are safe. It makes unsafe sharing impossible to express without a wrapper the compiler can check.\n\nStart with the simplest boundary: a thread that owns its work and returns one value. `thread::spawn` takes a closure, runs it on a new thread, and returns a `JoinHandle`. Calling `join` waits for that thread and returns a `Result` containing its value, or an error if the thread panicked."),t(String.raw`use std::thread;

fn main() {
    let worker = thread::spawn(|| {
        let mut total = 0;
        for number in 1..=5 {
            total += number;
        }
        total
    });

    let result = worker.join().expect("worker panicked");
    println!("sum: {}", result);
}`,"The closure owns its local total. join waits and hands the value back across the thread boundary."),s(String.raw`use std::thread;

fn main() {
    let numbers = vec![1, 2, 3, 4];
    let worker = thread::spawn(|| numbers.iter().sum::<i32>());
    println!("sum: {}", worker.join().unwrap());
}`,"error[E0373]: closure may outlive the current function, but it borrows `numbers`, which is owned by the current function. A spawned thread has an independent lifetime, so the compiler suggests `move`."),e("A channel is the other honest way to cross a boundary: instead of sharing the value, send it. `mpsc` means multi-producer, single-consumer. The sender can be cloned and moved into several threads; the receiver stays with one owner. Sending transfers ownership, so the compiler prevents the sender from using a value after handing it off. Dropping every sender is what ends a receiver loop cleanly."),t(String.raw`use std::sync::mpsc;
use std::thread;

fn main() {
    let (sender, receiver) = mpsc::channel();

    for worker in 0..3 {
        let sender = sender.clone();
        thread::spawn(move || {
            sender.send(worker * 10).unwrap();
        });
    }
    drop(sender);

    let mut values: Vec<i32> = receiver.iter().collect();
    values.sort();
    println!("{:?}", values);
}`,"Each thread owns a clone of the sender. Dropping the original lets the receiver finish once every clone is gone."),a("Under the hood","`thread::spawn` creates an OS thread, not a green task; each has a stack and is scheduled by the kernel. `join` blocks the calling thread and returns `Result<T, Box<dyn Any + Send>>` because a panicking thread reports its payload instead of its value. A channel is a queue: `recv` blocks until a message arrives or every sender is dropped. The default `channel()` is unbounded, so `send` only fails when the receiver is gone; `sync_channel(n)` bounds the queue and makes `send` block when it is full.","note"),e("Sharing mutable state is the last resort, not the first. When several threads genuinely need to update one value, wrap it in `Mutex` for exclusive access and `Arc` for shared ownership. `Arc` is an atomically reference-counted pointer: cloning it gives another owner, and the value lives until the last owner is gone. `Mutex::lock` returns a guard; the lock is released when the guard is dropped, even if the thread panics.\n\nA scoped thread is often cleaner for fork-join work. `thread::scope` guarantees every thread inside is joined before the scope returns, so the threads may borrow local data without `move`, `Arc`, or `'static`. Use it when the work is bounded by a function and the results are needed before that function returns."),a("From another language",'JavaScript has one thread and an event loop; Python has threads but a global interpreter lock for bytecode, so CPU-bound work usually needs processes. Go encourages channels with the slogan "share memory by communicating". Rust supports the same idea but makes the cost explicit: channels move ownership, while `Arc<Mutex<T>>` shares it. There is no runtime to hide which one you chose.',"note"),e("Deadlock is a runtime failure the type system does not prevent. It happens when threads wait on locks in a cycle: thread A holds the first lock and wants the second, thread B holds the second and wants the first. The durable fix is a global lock order, documented and followed everywhere. The other common mistake is holding a guard across a long operation or a channel send, which serialises work you meant to run in parallel."),n("Why does a spawned closure usually need move?",["Threads cannot read memory","The thread may outlive the function whose locals it would borrow","move makes the closure faster","Rust forbids borrowing in closures"],1,"A spawned thread has an independent lifetime, so borrowed locals would not be guaranteed to live long enough."),n("What ends a loop over receiver.iter()?",["Calling recv once","Dropping every sender","Joining the threads","Calling close on the receiver"],1,"The iterator ends when the channel is disconnected, which happens once all senders are dropped."),i("Explain the difference between a channel and Arc<Mutex<T>> in terms of ownership, and give one workload where each is the better fit.","A channel transfers ownership of each message to one receiver, so it fits pipelines and fan-in where work moves in one direction. Arc<Mutex<T>> shares ownership of one value and serialises access, so it fits a counter or cache that many workers must update. Channels avoid shared mutable state entirely; the mutex is the tool when the shared state is the point.","Ask who owns the data after the handoff, and whether several threads need to read the same value."),o(["Spawn four threads that each return their index squared, join them, and print the sorted results.","Build a channel fan-in where three producers send one message each and the main thread sums them.","Make two threads lock two mutexes in opposite orders and observe the deadlock with a timeout; then fix it with a documented lock order."]),a("When not to reach for threads","Threads pay off for CPU-bound work that can be split into independent chunks. For I/O-bound waiting, async usually scales with fewer OS threads. For a few milliseconds of work, the spawn and join cost can exceed the work itself. Measure before adding concurrency, and keep the single-threaded version as the reference implementation.","warn"),l(["Minutes 0\u201310: run the spawn example and change the range; predict the value before running it.","Minutes 10\u201325: cause the E0373 borrow error on purpose, read the full note, then fix it with move.","Minutes 25\u201340: build the channel fan-in and prove that dropping every sender ends the receiver loop.","Minutes 40\u201360: complete the Book Lab, then solve the threaded total problem and test the empty slice.","Minutes 60\u201380: answer the retrieval prompt from memory and write one sentence on when you would choose async instead."]),h("chapters 16.1 and 16.2, the threads and message-passing sections")],checkpoint:c("Use scoped threads to sum the two halves of [1, 2, 3, 4], then print the total.",`let values = vec![1, 2, 3, 4];
// Split the slice, sum each half in a scoped thread, then print the total.
`,"10",["Use `values.split_at(values.len() / 2)`.","`thread::scope` lets the threads borrow the two slices."],String.raw`let values = vec![1, 2, 3, 4];
let middle = values.len() / 2;
let (left, right) = values.split_at(middle);
let total = std::thread::scope(|scope| {
    let first = scope.spawn(|| left.iter().sum::<i32>());
    let second = scope.spawn(|| right.iter().sum::<i32>());
    first.join().unwrap() + second.join().unwrap()
});
println!("{}", total);`),problem:"rsm-threaded-total"},{id:"rsm-23-send-sync",title:"Mission 23 \xB7 Send, Sync, and shared state without races",summary:"Read the two marker traits that decide what may cross a thread boundary, then use Arc, Mutex, atomics, and channels with a clear reason for each.",level:"advanced",minutes:80,language:"rust",tags:["Rust","Send","Sync","Atomics"],objectives:["Explain Send and Sync as auto traits and predict which types implement them.","Diagnose the Rc versus Arc error and choose the right pointer for a thread boundary.","Use Mutex poisoning and atomic orderings deliberately rather than by habit.","Decide between messages, shared immutable data, and shared mutable state."],sections:[e("Two marker traits carry most of Rust's thread-safety story. A type is `Send` when ownership of a value may be transferred to another thread. A type is `Sync` when a shared reference to it may be used from several threads at once. Neither trait has methods; they are promises about behaviour, and the compiler uses them to reject code that would otherwise be a data race.\n\nMost types are both. The exceptions are the interesting ones. `Rc<T>` is neither, because its reference count is a plain integer that two threads could update simultaneously. `RefCell<T>` is `Send` when `T: Send`, but it is never `Sync`, because its runtime borrow flag is not atomic. Each restriction names the exact mechanism that would break under concurrent access."),s(String.raw`use std::rc::Rc;
use std::thread;

fn main() {
    let label = Rc::new(String::from("shared"));
    let copy = Rc::clone(&label);

    thread::spawn(move || {
        println!("{}", copy);
    });
}`,"error[E0277]: `Rc<String>` cannot be sent between threads safely. The note says the trait `Send` is not implemented for `Rc<String>`, and suggests Arc as the thread-safe alternative."),e("`Arc<T>` replaces the plain counter with an atomic one, so cloning and dropping are safe from several threads. But `Arc` only gives shared ownership, not shared mutation. `Arc<T>` hands out `&T`, and you cannot mutate through a shared reference unless the inner type allows it. That is why shared mutable state is written `Arc<Mutex<T>>`: the Arc makes the value reachable, and the Mutex makes each mutation exclusive.\n\nA mutex lock returns a `Result` because a thread may panic while holding the lock. The mutex is then **poisoned**: the protected value may be half-updated, so Rust refuses to hand it out silently. You can recover with `into_inner`, ignore the poison with `unwrap_or_else(|error| error.into_inner())`, or treat the panic as fatal. The important part is that the choice is explicit."),t(String.raw`use std::sync::{Arc, Mutex};
use std::thread;

fn main() {
    let counter = Arc::new(Mutex::new(0));
    let mut handles = Vec::new();

    for _ in 0..4 {
        let counter = Arc::clone(&counter);
        handles.push(thread::spawn(move || {
            let mut value = counter.lock().expect("lock poisoned");
            *value += 1;
        }));
    }

    for handle in handles {
        handle.join().unwrap();
    }
    println!("count: {}", *counter.lock().unwrap());
}`,"Four threads each take the lock, increment, and release it when the guard leaves scope. The total is always four."),a("Under the hood","`Send` and `Sync` are auto traits: the compiler implements them structurally unless a field opts out. `Arc<T>` is `Send` only when `T: Send + Sync`, because sharing the pointer across threads effectively shares `&T`. `Mutex<T>` is `Sync` when `T: Send`, because access is serialised. `AtomicUsize` is both. `Rc` and `RefCell` opt out through negative impls in the standard library, which is why the error messages are so specific.","note"),e("An atomic is a value with operations that cannot be interrupted by another thread. Use one when the shared state is a single integer or flag and a mutex would be disproportionate. The ordering argument is the subtle part: `Relaxed` gives atomicity but no synchronisation, `Acquire` and `Release` pair to publish data written before a store, and `SeqCst` gives one global order. A counter usually needs only `Relaxed`; a flag that guards initialisation usually needs `Acquire`/`Release`."),t(String.raw`use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::Arc;
use std::thread;

fn main() {
    let hits = Arc::new(AtomicUsize::new(0));
    let mut handles = Vec::new();

    for _ in 0..8 {
        let hits = Arc::clone(&hits);
        handles.push(thread::spawn(move || {
            hits.fetch_add(1, Ordering::Relaxed);
        }));
    }

    for handle in handles {
        handle.join().unwrap();
    }
    println!("hits: {}", hits.load(Ordering::Relaxed));
}`,"Relaxed is enough for a pure counter: the only guarantee needed is that no increment is lost."),a("From another language","Java has `volatile` and `synchronized`; C++ has `std::atomic` with the same ordering vocabulary. Rust's difference is that the safe subset cannot express a data race at all: you must choose `Mutex`, an atomic, or a channel, and each has a type-level consequence. If you come from Go, `sync.Mutex` is the direct analogue, but Rust will not let you forget to unlock, because the guard unlocks on drop.","note"),e("Choose the weakest tool that expresses the sharing. If threads only read, share an `Arc<T>` and hand out `&T`. If they hand work to one another, use a channel and avoid the shared state entirely. If they must update one value, use `Arc<Mutex<T>>`. Reach for atomics when the state is genuinely a single number and you can explain the ordering. Use `RwLock` when reads vastly outnumber writes and the read critical section is long enough to matter; it allows many readers or one writer, but not both, and can starve writers on some platforms.\n\nHold a lock for the smallest region that needs consistency. Do not hold a guard across a channel send, a file write, or a call that might block: you will serialise threads that had no reason to wait. If you need to return data from the critical section, clone it or move it out, then drop the guard before doing slow work."),n("Which statement about Send and Sync is correct?",["They are methods every type must implement","They are auto traits the compiler implements structurally","They can be enabled at runtime","Only Arc implements them"],1,"The compiler derives them from the fields of a type, and the standard library opts out where a mechanism is not thread-safe."),n("Why is Arc<RefCell<T>> rejected for sharing across threads?",["RefCell is slower than Mutex","RefCell borrows are tracked with a non-atomic flag, so it is not Sync","Arc cannot hold a RefCell","RefCell requires a lifetime"],1,"The runtime borrow flag would race. Mutex or RwLock provide the synchronisation that RefCell lacks."),i("Explain why Rc is rejected at a thread boundary while Arc is accepted, and why Arc alone is still not enough for mutation.","Rc keeps a non-atomic reference count, so two threads cloning or dropping it could lose an update and free the value twice; Arc uses atomic operations, which makes the count safe. Arc only provides shared ownership of an immutable reference, so mutation still needs interior mutability that is safe across threads, such as a Mutex or an atomic, which is why the idiom is Arc<Mutex<T>>.","Separate the ownership count from the value inside it."),o(["Change the Rc example to Arc and confirm it compiles; then try to mutate through Arc<String> and read the error.","Wrap the same String in Arc<Mutex<String>>, append from two threads, and print the result.","Replace the mutex counter with AtomicUsize, measure the difference in a loop, and explain which ordering you chose."]),l(["Minutes 0\u201310: read the Rc error in full and name the exact trait that is missing.","Minutes 10\u201325: convert the example to Arc, then add a Mutex and mutate from four threads.","Minutes 25\u201340: trigger a poisoned mutex with a panicking thread and recover the value explicitly.","Minutes 40\u201360: complete the Book Lab, then solve the shared total problem and test the empty slice.","Minutes 60\u201380: answer the retrieval prompt, then write a one-paragraph rule for choosing between a channel, a mutex, and an atomic."]),h("chapters 16.3 and 16.4, shared-state concurrency and extensible concurrency")],checkpoint:c("Share a Mutex<i32> behind an Arc, increment it from two scoped threads, and print the final value.",`use std::sync::{Arc, Mutex};
// Share the counter, increment it twice, then print it.
`,"2",["Clone the Arc for each thread.","Lock the mutex and increment through the guard."],String.raw`use std::sync::{Arc, Mutex};
let counter = Arc::new(Mutex::new(0));
std::thread::scope(|scope| {
    for _ in 0..2 {
        let counter = Arc::clone(&counter);
        scope.spawn(move || {
            *counter.lock().unwrap() += 1;
        });
    }
});
println!("{}", *counter.lock().unwrap());`),problem:"rsm-shared-total"},{id:"rsm-24-async",title:"Mission 24 \xB7 Async: waiting without blocking a thread",summary:"Understand futures as lazy state machines, see what a runtime actually does, and use async only where its trade-offs beat threads.",level:"advanced",minutes:80,language:"rust",tags:["Rust","Async","Futures","Tokio"],objectives:["Explain why an async function returns a future and why that future does nothing until polled.","Write async functions, await them, and read join! or select! well enough to run them in a Cargo project.","Recognise blocking work inside an async task and move it to a blocking thread.","Decide between async, threads, and a plain sequential program."],sections:[e("Async is a way to wait for many things without dedicating one operating-system thread to each wait. A network read spends almost all of its time idle. Async turns that idle time into an opportunity: one thread can drive thousands of pending operations, waking each one only when its data is ready. The cost is a programming model that splits functions at every await point.\n\nThe first surprise is that calling an async function runs nothing. It builds a future: a value that describes work and can be polled. The runtime polls it, and when it returns `Pending`, the runtime parks it and does something else. When the awaited resource is ready, the runtime polls again. This is why an unused future produces no output and why forgetting `.await` is a logic bug rather than a compile error."),t(String.raw`async fn fetch_label() -> String {
    String::from("ready")
}

fn main() {
    let future = fetch_label();
    println!("future built, but nothing ran");
    drop(future);
}`,"The async function is never awaited, so its body never executes. Building a future is cheap and effect-free.",{runnable:!1,label:"Async"}),t(String.raw`use std::future::Future;
use std::pin::Pin;
use std::task::{Context, Poll, Waker};

struct Ready(i32);

impl Future for Ready {
    type Output = i32;

    fn poll(self: Pin<&mut Self>, _context: &mut Context<'_>) -> Poll<i32> {
        Poll::Ready(self.0)
    }
}

fn main() {
    let mut future = Ready(42);
    let waker = Waker::noop();
    let mut context = Context::from_waker(waker);
    match Pin::new(&mut future).poll(&mut context) {
        Poll::Ready(value) => println!("{value}"),
        Poll::Pending => println!("pending"),
    }
}`,"A future is an ordinary trait with one required method. This hand-written future is immediately Ready, so polling it needs no runtime; real I/O futures return Pending and rely on a Waker."),s(String.raw`async fn fetch_label() -> String {
    String::from("ready")
}

fn main() {
    let label = fetch_label().await;
    println!("{}", label);
}`,"On the 2015 edition used by this runner, error[E0670]: `async fn` is not permitted in Rust 2015. In a 2021-or-later Cargo project the same line compiles the function, and the `.await` in non-async main then reports error[E0728]: `await` is only allowed inside `async` functions and blocks."),e("`async fn` desugars to a function returning `impl Future<Output = T>`. The compiler transforms the body into a state machine with one state per await point, storing locals that must survive across awaits. That is why futures can be large, why they are moved into the runtime, and why holding a non-`Send` value across an await can make the whole future non-`Send`.\n\nRust ships the `Future` trait and the `async`/`await` syntax, but not a runtime. A runtime supplies an executor, a reactor for I/O, and timers. Tokio is the most common choice; async-std and smol are alternatives. This separation is deliberate: embedded systems can use a tiny executor, and a program that does not need async pays nothing for it."),g(String.raw`cargo new async-demo
cd async-demo
cargo add tokio --features full`,"The browser runner has no async runtime, so the Tokio examples below are read-only here. Create this project locally to run them; cargo add writes the dependency and feature flags into Cargo.toml."),t(String.raw`use tokio::time::{sleep, Duration};

async fn work(id: u32) -> u32 {
    sleep(Duration::from_millis(100)).await;
    id * 10
}

#[tokio::main]
async fn main() {
    let first = work(1);
    let second = work(2);
    let (a, b) = tokio::join!(first, second);
    println!("{} {}", a, b);
}`,"join! polls both futures on one task, so the two sleeps overlap instead of running one after the other. Run this inside the async-demo project from the shell block above.",{runnable:!1,label:"Async"}),a("Under the hood","A future is a trait with one required method, `poll`, which takes a `Pin<&mut Self>` and a `Context`. `Pin` guarantees that a self-referential future will not move after it has been polled, because its states may hold pointers into itself. `Waker` is how a resource tells the executor that progress is possible. `await` is a loop that polls a future and yields to the executor on `Pending`. None of this requires a thread per future.","note"),e("`tokio::spawn` puts a future on the runtime as an independent task. The future must be `Send + 'static`, because it may be moved to another worker thread and may outlive the current function. That is the async analogue of `thread::spawn`'s `move` requirement. `join!` waits for a fixed set of futures in the same task; `select!` polls several branches and cancels the losers, which is how timeouts and first-response races are built.\n\nCancellation is cooperative and drop-based. Dropping a future stops it at its current await point; partially completed work is abandoned. That is usually right for a timed-out request, but a future must not leave shared state half-updated across an await. The cardinal sin is blocking inside async: `std::thread::sleep`, a synchronous file read, or a CPU-heavy loop occupies the executor thread and prevents every other task on it from progressing. Use the async version when one exists, or `spawn_blocking` for unavoidable blocking work."),t(String.raw`use tokio::time::{sleep, Duration};

async fn fetch(id: u32) -> u32 {
    sleep(Duration::from_millis(80)).await;
    id * 10
}

#[tokio::main]
async fn main() {
    let task = tokio::spawn(fetch(1));
    tokio::select! {
        result = task => println!("spawned: {:?}", result),
        _ = sleep(Duration::from_millis(100)) => println!("another branch won"),
    }
}`,"spawn returns a JoinHandle; select! polls several branches and cancels the losers. The spawned task keeps running if select! chooses another branch.",{runnable:!1,label:"Async"}),a("From another language","JavaScript's async functions are driven by the event loop and always start executing immediately until the first await. Rust futures do nothing until polled, and the runtime is a library you choose. Python's asyncio is closer to Rust in shape but ships a single event loop with the standard library. Go hides the scheduler behind goroutines and has no async syntax; Rust makes the state machine and the runtime visible, which is more ceremony and more control.","note"),e("Async is not faster than threads in general. It is more scalable when the workload is dominated by waiting and the number of concurrent operations is large. For a handful of CPU-bound tasks, threads are simpler and often faster. For a single sequential job, plain blocking code is clearer than either.\n\nAsync functions in traits were stabilised in Rust 1.75. They work for many designs, but a trait using `async fn` is not dyn-compatible without extra machinery, because each implementation returns a different future type. When you need `dyn Trait` with async methods, the ecosystem answer is usually an async-trait crate or a boxed future return type."),n("What happens when you call an async function without awaiting it?",["It runs on a background thread","It returns a future and the body does not execute","It panics","It runs until the first await"],1,"An async function is a future constructor. The body advances only when the future is polled."),n("Why is std::thread::sleep dangerous inside an async task?",["It uses too much memory","It blocks the executor thread, preventing other tasks from progressing","It cannot be cancelled","It requires a Mutex"],1,"The executor thread is shared by many tasks. A blocking sleep stalls all of them; use the runtime's async sleep instead."),i("Explain what a runtime adds to async Rust, and why the standard library does not include one.","The standard library defines the Future trait and async syntax but no executor, reactor, or timer, so a future is inert until something polls it. A runtime supplies the event loop, wakes tasks through Wakers, drives I/O and timers, and decides how work maps onto threads. Keeping it out of std lets embedded and specialised environments choose a minimal executor and lets programs that do not need async avoid the cost entirely.","Think about who calls poll, and who turns a readiness event into a wake."),o(["Write two async functions that each sleep and print, run them with join!, then run them sequentially and compare the elapsed time.","Replace a join! with select! and explain which branch wins and what happens to the loser.","Take a CPU-heavy synchronous function, call it inside an async task, observe the stall, then move it to spawn_blocking."]),a("Project exercise: race and time out two tasks",'In the async-demo project, write two async functions that sleep for 120 ms and 40 ms and return a label. Await both with tokio::join! and print the labels. Then wrap the slower future in tokio::time::timeout with a 60 ms limit and print "timed out" when it expires. Acceptance: both labels print in the first run; the timeout branch prints "timed out" in the second; the program exits 0 either way. Keep the delay policy in a plain function so cargo test can check it without sleeping.',"note"),a("A practical default",'If your program makes a few dozen requests and then does real work, threads or even sequential blocking code are easier to reason about. If it holds thousands of connections that are mostly idle, async is the right shape. The deciding question is not "is this modern?" but "how many things am I waiting on at once, and what should the waiting cost?"',"warn"),l(["Minutes 0\u201310: build a future without awaiting it and prove that nothing runs.","Minutes 10\u201325: run two async functions with join! and then sequentially; write down the difference.","Minutes 25\u201340: add a timeout, observe cancellation, and explain what happens to the dropped future.","Minutes 40\u201360: complete the Book Lab, solve the async-sum problem, then test the retry checkpoint at attempt zero and the cap.","Minutes 60\u201380: answer the retrieval prompt, then write three sentences on when you would choose threads instead."]),h("chapter 17, Async and Await, and the Async Rust book's chapters on futures and runtimes")],checkpoint:c("Sum the first three retry delays 100, 200, 400 and print 700.",`// Compute 100 + 200 + 400 without sleeping.
`,"700",["Keep a delay and a total.","Double the delay after each step."],String.raw`let mut delay = 100;
let mut total = 0;
for _ in 0..3 {
    total += delay;
    delay *= 2;
}
println!("{}", total);`),problem:"rsm-async-sum"},{id:"rsm-25-macros",title:"Mission 25 \xB7 Macros: code that writes code, carefully",summary:"Write declarative macros that match tokens and repeat patterns, understand hygiene, and know when a function or generic is the better answer.",level:"advanced",minutes:80,language:"rust",tags:["Rust","Macros","macro_rules","derive"],objectives:["Write a macro_rules! macro with expression fragments and repetition.","Explain macro hygiene and why it prevents accidental name capture.","Distinguish declarative, derive, attribute, and function-like procedural macros.","Choose a function, a generic, or a macro based on what the call site needs."],sections:[e("A macro is a compile-time transformation from tokens to tokens. It runs before type checking and before the borrow checker, which makes it powerful and a little dangerous: the errors a user sees are often reported in expanded code they never wrote. Most Rust programmers use macros far more than they define them, and that is the correct ratio.\n\n`macro_rules!` defines a declarative macro. It is a set of rules; each rule has a pattern on the left and an expansion on the right. The pattern matches syntax, not values, so `$value:expr` captures one expression as a syntax tree, and `$($item:expr),*` captures a comma-separated repetition."),t(String.raw`macro_rules! square {
    ($value:expr) => {
        $value * $value
    };
}

fn main() {
    println!("{}", square!(7));
    println!("{}", square!(2 + 3));
    println!("{}", square!(1.5));
}`,"The expr fragment keeps `2 + 3` together, so the expansion is `(2 + 3) * (2 + 3)` rather than `2 + 3 * 2 + 3`."),e("Repetition is where macros start to earn their keep. The pattern `$($value:expr),*` means zero or more expressions separated by commas. The expansion mirrors the repetition, and each `$value` inside it expands once per match. A trailing comma variant is conventional, because it lets callers format long invocations naturally. The double braces in the expansion make it a block that evaluates to its final expression."),t(String.raw`macro_rules! total {
    ($($value:expr),* $(,)?) => {{
        let mut sum = 0;
        $(sum += $value;)*
        sum
    }};
}

fn main() {
    println!("{}", total!(1, 2, 3));
    println!("{}", total!(10, 20,));
    println!("{}", total!());
}`,"The optional trailing comma is matched by `$(,)?`. The macro-local sum cannot collide with a caller variable of the same name."),a("Under the hood","Macro expansion happens during parsing, before name resolution and type checking. `macro_rules!` expands recursively and has a recursion limit to stop runaway expansion. Hygiene gives identifiers created inside the macro a different syntax context from identifiers at the call site, so a local named `sum` in the caller cannot collide with the macro's `sum`. Items and some kinds of identifiers are less hygienic than local variables, which is why macros sometimes accept an identifier from the caller.","note"),s(String.raw`macro_rules! double {
    ($value:expr) => {
        $value + $value
    };
}

fn main() {
    println!("{}", double!(2, 3));
}`,"error: no rules expected the token `,`. The single-pattern macro accepts one expression, and the call supplies two. Macro errors point at the invocation, not at a type, because the failure is syntactic."),e("Hygiene is the property that makes macros composable. Identifiers introduced by the macro are distinct from identifiers at the call site, even when they have the same spelling. That is why `total!` can use a local `sum` without stealing a caller's variable. It is not absolute: identifiers supplied as arguments deliberately come from the caller, and item names can still collide, so macros that define types or functions must choose names carefully.\n\nMost everyday macros are library-provided. `println!`, `format!`, `vec!`, `assert_eq!`, `write!`, and `matches!` cover most formatting and assertion needs. Derive macros such as `#[derive(Debug, Clone, PartialEq)]` generate impls from a type definition. Attribute macros transform the item they annotate, and function-like procedural macros are invoked with a `!`. Procedural macros require a separate crate with `proc-macro = true`."),a("From another language","Ruby and JavaScript have runtime metaprogramming: define_method, proxies, decorators that wrap a function at runtime. Rust macros run at compile time and produce syntax, not a dynamic object graph. C's preprocessor is textual and unhygienic; Rust's declarative macros match token trees and preserve hygiene. C++ templates are closer in spirit to Rust generics than to macros, though constexpr and reflection blur the line.","note"),e("Prefer a function when the operation can be a function. Prefer a generic when the operation works for many types through a trait. Reach for a macro only when the call site needs syntax a function cannot express: a variable number of arguments of different types, a new control-flow form, a compile-time assertion, or generated impls. A macro is harder to read, harder to debug, and harder to tool; the bar should be high.\n\nWhen debugging a macro, expand one rule at a time, keep the expansion minimal, and write the code you expect it to produce so you can compare. `cargo expand` prints the post-expansion source, which turns a mysterious type error into an ordinary one (install it once with `cargo install cargo-expand`). A macro is an API: changing a pattern can break callers in ways semver cannot see, so document the accepted forms with examples and keep the pattern narrow."),n("What does the expr fragment do for a macro argument?",["Evaluates it at compile time","Captures one expression as a syntax tree","Converts it to a string","Requires it to be a literal"],1,"The fragment parses one expression and keeps its structure, which is what makes precedence safe."),n("When is a function a better choice than a macro?",["When the call needs a variable number of differently typed arguments","When the operation can be expressed as an ordinary function call","When the code must run before type checking","When you need to generate an impl"],1,"Functions are easier to read, document, and debug. Macros are for syntax that functions cannot express."),i("Explain macro hygiene and give one bug it prevents, then name one situation where hygiene does not fully protect the caller.","Hygiene gives identifiers introduced inside the macro a distinct syntax context, so a macro-local variable cannot accidentally capture or shadow a variable at the call site with the same spelling. It prevents a macro like total! from overwriting the caller's sum. It does not protect identifiers passed in as arguments, and item names can still collide, so macros that define types or functions must choose names deliberately.","Think about which names are written by the macro author and which are supplied by the caller."),o(["Add a `min!` variant to the total macro that accepts one or more expressions and returns the smallest.",'Break the square macro by passing two expressions, read the "no rules expected" error, then add a second rule that accepts two.',"Write the expansion of total!(1, 2, 3) by hand, then compare it with the output of cargo expand."]),a("A macro is an API","Every macro you publish is a syntax contract. Changing a pattern can break callers in ways that semver cannot see, because macro expansion is not type-checked at the definition site. Keep the pattern narrow, prefer a function or generic when the syntax is not the point, and test the expansion directly.","warn"),l(["Minutes 0\u201310: write square! and confirm that square!(2 + 3) is 25, not 11.","Minutes 10\u201325: build total! with repetition and the optional trailing comma; test zero, one, and many arguments.","Minutes 25\u201340: demonstrate hygiene by renaming a caller variable to sum and proving the macro still works.","Minutes 40\u201360: complete the Book Lab, then solve the sum squares problem and test an empty vector.","Minutes 60\u201380: answer the retrieval prompt, then write a short rule for when you will and will not define a macro."]),h("the Advanced Features chapter, section on macros")],checkpoint:c("Define macro_rules! double so double!(7) expands to 7 + 7, then print the result.",`// Define double!, then print double!(7).
`,"14",["A macro arm is `($value:expr) => { ... };`.","Wrap the expansion in braces so it acts as one expression."],String.raw`macro_rules! double {
    ($value:expr) => {
        $value + $value
    };
}
println!("{}", double!(7));`),problem:"rsm-sum-squares"}];var A=[{id:"rsm-26-unsafe",title:"Mission 26 \xB7 Unsafe code and the safety argument",summary:"Use the five unsafe powers deliberately, write the invariant down, and keep every unsafe block small enough for one person to audit.",level:"advanced",minutes:80,language:"rust",tags:["Rust","Unsafe","FFI","Soundness"],objectives:["Name the five powers that unsafe unlocks, and name what it does not change.","Explain undefined behavior and write a safety comment that justifies one block.","Decide when a safe abstraction is worth building and when unsafe is the wrong tool."],sections:[e('Safe Rust is not a language with the sharp edges filed off. It is a language where every sharp edge has a proof attached. `unsafe` is how you write the proof yourself: it says "the compiler cannot check this, so I checked it, and here is the argument." The keyword is a promise, not a permission slip, and the compiler will hold you to the consequences without checking the reasoning.'),t(String.raw`fn main() {
    let value = 5;
    let pointer = &value as *const i32;
    // SAFETY: pointer comes from a live local, is aligned, and is in bounds.
    let read = unsafe { *pointer };
    println!("{read}");
}`,"A raw pointer carries no lifetime or aliasing guarantee. Reading through it is one of the operations that requires an unsafe block."),e("Unsafe unlocks exactly five powers. You can dereference a raw pointer. You can call an unsafe function or method. You can read or write a mutable static. You can implement an unsafe trait. You can access the fields of a union. Everything else stays checked: ownership, borrows, moves, and type safety still apply inside the block. That is why a small unsafe block inside a large safe function is meaningful; the block is a seam, not a second language."),a("Under the hood","A raw pointer is just an address. It can be null, dangling, misaligned, or aliased with a mutable reference, and the compiler will not warn you. `&T` and `&mut T` carry extra guarantees, which is why turning a reference into a pointer with `as` is safe but turning a pointer back into a reference is not. Creating the reference is where the invariant is checked, and that check is yours.","note"),s(String.raw`fn main() {
    let value = 5;
    let pointer = &value as *const i32;
    println!("{}", *pointer);
}`,"error[E0133]: dereference of raw pointer is unsafe and requires unsafe function or block. The compiler is not being pedantic: it has no way to know the address is still valid."),e('A safety comment is not decoration. It states the invariant, the evidence, and the scope. For a dereference: "the pointer was produced from this live local, the local is not moved for the rest of the block, and the pointer is aligned." If you cannot write that sentence without hedging, the unsafe block is not ready.'),t(String.raw`fn get_or_zero(values: &[i32], index: usize) -> i32 {
    if index < values.len() {
        // SAFETY: index is in bounds, so the unchecked read is valid.
        unsafe { *values.get_unchecked(index) }
    } else {
        0
    }
}

fn main() {
    let values = [10, 20, 30];
    println!("{} {}", get_or_zero(&values, 1), get_or_zero(&values, 9));
}`,"The unsafe block is two tokens wide. The bounds check carries the proof; the unchecked read is an optimization hidden behind a safe signature."),e('The dangerous operations are the ones that produce undefined behavior rather than a wrong answer: reading uninitialized memory, creating two mutable references to the same value, using a pointer after its allocation is freed, reading a `bool` that is not 0 or 1, or calling `transmute` between types with different validity rules. `MaybeUninit<T>` exists so you can hold uninitialized storage safely and call `assume_init` only once the value is fully initialized. Padding bytes may stay uninitialized; every byte that belongs to the value may not. `transmute` checks sizes, not validity, which is exactly the trap.\n\nFor C interop, `extern "C"` describes the calling convention and `#[repr(C)]` fixes a struct layout. The attribute spelling for exported symbols changed in the 2024 edition, so prefer the form your compiler suggests and keep the boundary in one module. Run Miri and sanitizers on unsafe-heavy code. Miri is a nightly component, so install it once with `rustup +nightly component add miri` and run `cargo +nightly miri test`; it catches aliasing and uninitialized reads that ordinary tests miss.'),t(String.raw`unsafe extern "C" {
    fn abs(input: i32) -> i32;
}

fn main() {
    let value = -7;
    // SAFETY: -7 is not i32::MIN, so the C abs result is representable in an i32.
    let magnitude = unsafe { abs(value) };
    println!("{magnitude}");
}`,"An extern block declares a function implemented outside Rust. Writing the declaration is safe; calling it is unsafe because the compiler cannot check the foreign contract. On a normal desktop toolchain this prints 7. The safety comment must exclude `i32::MIN`, where C `abs` cannot represent the result; a production wrapper uses `checked_abs` or rejects that input.",{label:"FFI"}),a("From another language",'If you come from C or C++, unsafe Rust will feel familiar but stricter: the optimizer assumes the same aliasing rules as safe Rust, so a violation is undefined behavior even when the machine happens to do what you wanted. If you come from JavaScript, Python, or Ruby, the useful translation is that unsafe is not "turn off the runtime checks"; it is a manual proof obligation in a language that otherwise has none.',"note"),n("Which operation requires an unsafe block?",["Calling a function that takes &mut T","Dereferencing a raw pointer","Cloning a String","Indexing a slice in bounds"],1,"Raw pointer dereference is one of the five unsafe powers. Ordinary borrows, clones, and checked indexing stay safe."),n("A safe function wraps an unsafe block. When is the wrapper sound?",["When the block compiles","When every safe call upholds the block's invariants","When the function is marked pub","When tests pass on one platform"],1,"Soundness is a claim about all safe callers, not about the calls you happened to test."),i("Explain the difference between `unsafe` and undefined behavior, and describe what a safety comment must contain.","`unsafe` is a compile-time permission to perform one of five operations the compiler cannot verify. Undefined behavior is a runtime property of a program whose invariants were violated; it can appear to work and still be wrong. A safety comment states the invariant, the evidence that it holds, and the scope in which it holds.","Separate the permission from the property. One is syntax; the other is a claim about every execution."),o(["Write a safety comment for the raw-pointer read, then delete one clause and explain which invariant is now unproven.","Wrap a checked slice access around `get_unchecked` and prove the wrapper is sound for every `usize`.","Install Miri with `rustup +nightly component add miri`, then run `cargo +nightly miri test` on a tiny program with one unsafe block and read the first diagnostic."]),l(["Minutes 0\u201310: run the raw-pointer example and the safe wrapper, then change the index to force the safe branch.","Minutes 10\u201325: write the five unsafe powers from memory, then check them against the lesson and the Reference.","Minutes 25\u201340: take the broken dereference, add the smallest possible unsafe block, and write the safety comment before compiling.","Minutes 40\u201365: solve `rsm-unchecked-read`, then rewrite it with checked indexing and compare the two signatures.","Minutes 65\u201380: write a three-sentence rule for when you will allow unsafe in your own code, and one case where you will refuse."]),h('the Advanced Features chapter, section "Unsafe Rust", and the Rustonomicon')],checkpoint:c("Create the value 5, take a raw pointer to it, read through the pointer inside one unsafe block, and print the value.",`let value = 5;
// Take a raw pointer, then read it inside unsafe.
`,"5",["`&value as *const i32` creates a raw pointer.","Dereferencing it requires an unsafe block."],`let value = 5;
let pointer = &value as *const i32;
// SAFETY: the pointer comes from a live local and stays in bounds.
let read = unsafe { *pointer };
println!("{}", read);`),problem:"rsm-unchecked-read"},{id:"rsm-27-performance",title:"Mission 27 \xB7 Performance you can measure",summary:"Replace guesses with measurements, then remove allocations and cache misses in the order that actually matters.",level:"advanced",minutes:80,language:"rust",tags:["Rust","Performance","Profiling","Allocations"],objectives:["Choose the right measurement before changing code.","Find the allocations and ownership transfers in a hot path.","Explain why an algorithmic improvement beats a micro-optimization."],sections:[e("Performance work has one rule that survives every language: measure before you change anything. The second rule is that the biggest wins are usually boring. A quadratic scan replaced by a hash map, a `clone()` removed from a loop, or a `Vec` given a capacity will beat a hand-unrolled arithmetic trick every time, and you will be able to prove it with a number instead of a feeling."),t(String.raw`fn main() {
    let mut squares = Vec::with_capacity(5);
    for number in 1..=5 {
        squares.push(number * number);
    }
    println!("{:?}", squares);
}`,"`with_capacity` reserves at least the storage the loop will need, so the vector never reallocates while growing."),e("Debug and release are different compilers for practical purposes. Debug builds keep overflow checks and skip most optimization, so a benchmark run with `cargo run` measures the debugging experience, not your program. Build with `cargo run --release` and keep `debug_assert!` for the checks you want in development. If a release build is slower than expected, check for accidental `clone()` calls, per-iteration allocation, and dynamic dispatch in the inner loop before reaching for compiler flags."),a("Under the hood","A `String` is a pointer, a length, and a capacity on the stack, pointing at bytes on the heap. A `&str` is just a pointer and a length. `Vec<T>` grows by reallocating and copying, usually doubling, which is why reserving capacity turns an amortized cost into no cost. Bounds checks are often eliminated when the optimizer can prove the index is in range, but not always; `get_unchecked` removes the check only when you can prove the same thing yourself.","note"),t(String.raw`fn main() {
    let values = vec![1, 2, 3, 4, 5];
    let mut total = 0;
    for value in &values {
        total += value;
    }
    let fused: i32 = values.iter().sum();
    println!("{} {}", total, fused);
}`,"The iterator version is not slower by construction. Adapters compile down to the same loop, and the `sum` consumer lets the optimizer see the whole traversal."),s(String.raw`fn first_word(text: &str) -> String {
    text.split_whitespace().next().unwrap_or("")
}

fn main() {
    println!("{}", first_word("borrow the value"));
}`,"error[E0308]: mismatched types: expected String, found &str. The suggested `.to_string()` fixes the compile error and adds an allocation; returning `&str` avoids it entirely."),e("That error is a performance decision disguised as a type error. A function that returns `&str` borrows from its input and allocates nothing. A function that returns `String` owns new memory and must copy. Choose by asking who needs to outlive whom, not by reaching for `.to_string()` because the compiler suggested it. The same question applies to `&[T]` versus `Vec<T>` parameters: accept the borrow unless you need to store or return the collection.\n\nData layout is the next lever. A `Vec<Point>` stores each point contiguously, which is excellent when you process points one at a time. Parallel arrays, or a struct of arrays, can be faster when a loop touches only one field across thousands of items, because it reads fewer cache lines. Measure both on your real data; the answer depends on the access pattern, not on a slogan.\n\nFor serious measurement, use a benchmark harness such as Criterion, run in release mode, and wrap inputs in `std::hint::black_box` so the optimizer cannot delete the work. On Linux, `perf` shows where cycles go; on macOS, Instruments does the same job. A profile tells you which function to fix. A micro-benchmark tells you whether the fix worked. Neither replaces an algorithmic argument."),a("From another language","JavaScript and Ruby hide allocation behind a garbage collector, so a hot loop that builds a new array every iteration is easy to miss. Go makes escape analysis visible in compiler output. Rust makes ownership visible in the source, which is an advantage: when you see `clone()`, `to_string()`, or `collect()`, you are looking at a decision with a cost.","note"),n("Which command gives a meaningful performance measurement?",["cargo run","cargo test","cargo run --release","cargo check"],2,"Debug builds skip optimization and keep extra checks. Release builds are the only useful baseline for speed."),n("A function only reads a string and returns a slice of it. What is the best signature?",["fn first(text: String) -> String","fn first(text: &str) -> &str","fn first(text: &String) -> String","fn first(text: Vec<u8>) -> Vec<u8>"],1,"Borrow the input and return a borrow tied to it. No allocation and no ownership transfer."),i("A loop calls `clone()` on a large String once per iteration. Explain why that can dominate the runtime, and name two ways to remove the cost.","Each clone allocates a new buffer and copies every byte, so the loop becomes quadratic in the size of the string times the number of iterations. Borrow the string as `&str` when the callee only reads it, or move the value once and reuse a single output buffer with `clear` and `push_str` instead of allocating fresh strings.","Count the allocations per iteration, then ask who really needs to own the bytes."),o(["Run the capacity example with and without `with_capacity`, and print `capacity()` after each push to see the growth pattern.","Change `first_word` to return `&str`, then call it from a scope that outlives the sentence and read the lifetime error.","Write a Criterion benchmark for a function that sums a million integers, and confirm the optimizer did not remove the work."]),l(["Minutes 0\u201310: run the capacity and iterator examples, then rebuild them with `--release`.","Minutes 10\u201325: explain the difference between `String`, `&str`, `Vec<T>`, and `&[T]` in terms of who owns the buffer.","Minutes 25\u201340: repair the `first_word` error twice, once with `.to_string()` and once with a borrowed return type, and compare the tradeoff.","Minutes 40\u201365: solve `rsm-pair-sum` and argue why the two-pointer scan is O(n) rather than O(n\xB2).","Minutes 65\u201380: write down one measurement you would take before optimizing your own project, including the command and the metric."]),h("the Advanced Features chapter and the std docs")],checkpoint:c('In the sorted list [2, 7, 11, 15], find two indices that sum to 9 and print "0 1".',`let numbers = [2, 7, 11, 15];
let target = 9;
// Walk from both ends and print the two indices.
`,"0 1",["Start left at 0 and right at len - 1.","If the sum is too small, move left; if too large, move right."],`let numbers = [2, 7, 11, 15];
let target = 9;
let (mut left, mut right) = (0, numbers.len() - 1);
while left < right {
    let sum = numbers[left] + numbers[right];
    if sum == target {
        println!("{} {}", left, right);
        break;
    }
    if sum < target {
        left += 1;
    } else {
        right -= 1;
    }
}`),problem:"rsm-pair-sum"},{id:"rsm-28-architecture",title:"Mission 28 \xB7 Architecture: make illegal states unrepresentable",summary:"Use newtypes, constructors, and type-state to move correctness out of comments and into the compiler.",level:"advanced",minutes:80,language:"rust",tags:["Rust","Architecture","Newtypes","API design"],objectives:["Replace a primitive with a newtype that documents its unit and invariants.","Parse untrusted input once at the boundary and pass only valid domain values inward.","Choose between an enum and a trait object for a closed or open set of cases."],sections:[e('Every large program contains a second, informal type system in its comments: "this integer is metres", "this string is already validated", "this user is authenticated". The architecture mission is about deleting that second system. Rust lets you express those facts as types, and a fact expressed as a type cannot be forgotten at the call site.'),t(String.raw`struct Meters(i32);

impl Meters {
    fn to_feet(&self) -> i32 {
        // Deliberately simplified for the exercise: 1 metre = 3 feet.
        self.0 * 3
    }
}

fn main() {
    let distance = Meters(2);
    println!("{}", distance.to_feet());
}`,"The tuple field is private outside this module. A caller can construct `Meters` only through the API you expose, so an invariant can be enforced at construction."),e("A newtype is the smallest architectural tool: one field, no runtime cost, a distinct type. It prevents the classic bug where metres and feet are both `i32` and a function receives the wrong one. It also gives you a place to hang a constructor, a parser, and a method, which is where validation belongs. When the invariant is real, keep the field private and expose `fn new(value: i32) -> Result<Self, Error>` or a narrower constructor. When it is not real, a bare integer is honest.\n\nParse, do not validate. A function that takes a raw string and checks it on every use spreads the same rule across the codebase. A function that takes a `Port` or an `Email` has one place where the rule lives. The boundary reads bytes, parses them into domain types, and reports a useful error. Everything inside the boundary can assume the invariant holds, which is what makes the rest of the code simple rather than suspicious."),s(String.raw`struct Meters(i32);
struct Feet(i32);

fn main() {
    let distance = Meters(2);
    let height: Feet = distance;
    println!("{}", height.0);
}`,"error[E0308]: mismatched types: expected `Feet`, found `Meters`. With bare integers this program would compile and quietly mix units."),t(String.raw`use std::marker::PhantomData;

struct Closed;
struct Open;

struct Door<State> {
    state: PhantomData<State>,
}

impl Door<Closed> {
    fn new() -> Self {
        Door { state: PhantomData }
    }

    fn open(self) -> Door<Open> {
        Door { state: PhantomData }
    }
}

impl Door<Open> {
    fn close(self) -> Door<Closed> {
        Door { state: PhantomData }
    }
}

fn main() {
    let door = Door::new();
    let door = door.open();
    let door = door.close();
    let _ = door;
    println!("door cycled");
}`,"The type-state pattern encodes a state machine in the type parameter. Calling `close` on a closed door is a compile error, not a runtime check."),e("The type-state pattern is the same idea applied to behaviour: `Door<Closed>` has an `open` method, `Door<Open>` has a `close` method, and the value changes type as it moves. It costs nothing at runtime and makes an invalid sequence unrepresentable. Use it for protocols, builders, and connection lifecycles where the order matters. Do not use it for a state that arrives from the network at runtime; that state must be a value you can match on, because the type is fixed at compile time."),a("Under the hood","A newtype adds no heap allocation and, with `#[repr(transparent)]`, is guaranteed the same layout as its field. A `PhantomData` field occupies zero bytes. The compiler erases both before code generation. The type-state parameter exists only in the type checker, so the runtime representation of `Door<Open>` and `Door<Closed>` is identical. That is why the pattern is free and why it cannot make a runtime decision for you.","note"),e("For a closed set of cases, prefer an enum: the compiler checks that every match is exhaustive, and adding a variant points you at every place that must change. For an open set that downstream crates may extend, prefer a trait object. Enums are usually faster and easier to debug; trait objects are usually more extensible. The question is who owns the list of cases, not which syntax looks more advanced.\n\nErrors deserve the same treatment. Define a domain error at the boundary, convert infrastructure errors into it with `From`, and render a user-facing message at the edge. Do not let a database error type leak into your business rules, and do not return `String` from every function just because it is easy. An error type is part of the API contract, exactly like a parameter type."),a("From another language","TypeScript developers will recognise branded types and discriminated unions. Python and Ruby developers have type hints and runtime checks, but the checks live at the edges rather than in the compiler. Go has named types with a similar newtype effect. Rust's advantage is that the invariant survives refactoring: if a function signature says `Meters`, no amount of renaming turns it into feet.","note"),n("What does a newtype buy you over a bare i32?",["Less memory","A distinct type that cannot be mixed with other integers accidentally","Automatic serialization","Faster arithmetic"],1,"The layout is the same; the benefit is type-level separation and a place to enforce invariants."),n("When is a trait object usually the better choice than an enum?",["When the set of cases is closed and known","When downstream code must add new implementations","When you need exhaustive matching","When the type must be Copy"],1,"Trait objects support open extension. Enums support closed, exhaustively checked sets."),i(`Explain "parse, don't validate" with a concrete boundary and a concrete domain type.`,"At the boundary, read the raw representation once, check every rule, and construct a domain type whose private fields guarantee the rule. Inside the program, functions accept that type and never re-check the raw form. For example, parse a string into a `Port` only when it is 1 through 65535; every later function takes `Port` and cannot receive 70000.","Name the raw input, the checked constructor, and the type that carries the proof."),o(["Add a private field and a fallible constructor to `Meters`, then try to construct an invalid value from another module.","Extend the type-state example with a `Locked` state and predict which method call stops compiling.","Rewrite a function that takes `(String, String)` as `(Email, DisplayName)` and list the errors the compiler now catches."]),l(["Minutes 0\u201310: run the newtype and type-state examples and change one type parameter by hand.","Minutes 10\u201325: write the invariants for a value in your own project as comments, then turn two of them into types.","Minutes 25\u201340: reproduce the `Meters`/`Feet` error and explain why bare integers would have hidden it.","Minutes 40\u201365: solve `rsm-order-total` by parsing each line into an `Order` before computing anything.","Minutes 65\u201380: sketch the module boundary for a small feature: public constructor, private fields, domain error, and one dependency direction."]),h("the Advanced Features chapter and the API guidelines")],checkpoint:c("Define `struct Meters(i32)` with `fn to_feet(&self) -> i32` returning metres * 3. Print the feet for 2 metres.",`// Define Meters with to_feet, then print the result for 2.
`,"6",["A tuple struct is constructed as `Meters(2)`.","Read the field with `self.0`."],`struct Meters(i32);

impl Meters {
    fn to_feet(&self) -> i32 {
        self.0 * 3
    }
}

let distance = Meters(2);
println!("{}", distance.to_feet());`),problem:"rsm-order-total"},{id:"rsm-29-capstone-parser",title:"Mission 29 \xB7 Capstone I: a recursive-descent expression parser",summary:"Turn text into a typed syntax tree one precedence level at a time, then prove the parser with cases that would break a regex.",level:"advanced",minutes:80,language:"rust",tags:["Rust","Capstone","Parser","Recursion"],objectives:["Separate tokenizing from parsing and explain why the split helps.","Write one function per precedence level and trace the recursive call stack.","Return a useful parse error instead of panicking on malformed input."],sections:[e("A parser is the smallest program that turns text into meaning. It is also the best capstone for this course, because it needs almost every idea you have practiced: enums for tokens, recursion for nesting, `Result` for failure, slices for input, and tests for confidence. By the end of the mission you will have a program that evaluates `(3 + 4) * 2` correctly and rejects `(3 + 4` with a message instead of a crash.\n\nThe grammar has three levels. An expression is a sequence of terms joined by `+` or `-`. A term is a sequence of factors joined by `*` or `/`. A factor is either a number or a parenthesized expression. Writing the grammar as levels is not red tape: each level is a function, and the shape of the calls encodes precedence. Multiplication binds tighter because `term` calls `factor` before `expression` ever sees the result."),t(String.raw`#[derive(Debug)]
enum Token {
    Number(i32),
    Plus,
    Minus,
    Star,
    Slash,
    Open,
    Close,
}

fn tokenize(input: &str) -> Vec<Token> {
    let mut tokens = Vec::new();
    let mut digits = String::new();
    for character in input.chars() {
        if character.is_ascii_digit() {
            digits.push(character);
            continue;
        }
        if !digits.is_empty() {
            tokens.push(Token::Number(digits.parse().unwrap()));
            digits.clear();
        }
        match character {
            '+' => tokens.push(Token::Plus),
            '-' => tokens.push(Token::Minus),
            '*' => tokens.push(Token::Star),
            '/' => tokens.push(Token::Slash),
            '(' => tokens.push(Token::Open),
            ')' => tokens.push(Token::Close),
            ' ' => {}
            _ => {}
        }
    }
    if !digits.is_empty() {
        tokens.push(Token::Number(digits.parse().unwrap()));
    }
    tokens
}

fn main() {
    println!("{:?}", tokenize("(3 + 4) * 2"));
}`,"A tokenizer groups characters into meaningful units. It knows nothing about precedence, which is what keeps it small."),e("The parser below works directly on characters instead of tokens, which keeps the capstone compact. The important structure is the same: `position` is the cursor, `peek` looks without consuming, `expression` and `term` loop over their operators, and `factor` handles the recursive case. Every function returns `Result<i32, String>` so a malformed expression travels back to the caller instead of panicking."),t(String.raw`struct Parser {
    tokens: Vec<char>,
    position: usize,
}

impl Parser {
    fn new(input: &str) -> Self {
        Parser { tokens: input.chars().collect(), position: 0 }
    }

    fn peek(&self) -> Option<char> {
        self.tokens.get(self.position).copied()
    }

    fn skip_spaces(&mut self) {
        while self.peek() == Some(' ') {
            self.position += 1;
        }
    }

    fn expression(&mut self) -> Result<i32, String> {
        let mut value = self.term()?;
        loop {
            self.skip_spaces();
            match self.peek() {
                Some('+') => {
                    self.position += 1;
                    value += self.term()?;
                }
                Some('-') => {
                    self.position += 1;
                    value -= self.term()?;
                }
                _ => return Ok(value),
            }
        }
    }

    fn term(&mut self) -> Result<i32, String> {
        let mut value = self.factor()?;
        loop {
            self.skip_spaces();
            match self.peek() {
                Some('*') => {
                    self.position += 1;
                    value *= self.factor()?;
                }
                Some('/') => {
                    self.position += 1;
                    let divisor = self.factor()?;
                    if divisor == 0 {
                        return Err(String::from("division by zero"));
                    }
                    value /= divisor;
                }
                _ => return Ok(value),
            }
        }
    }

    fn factor(&mut self) -> Result<i32, String> {
        self.skip_spaces();
        if self.peek() == Some('(') {
            self.position += 1;
            let value = self.expression()?;
            self.skip_spaces();
            if self.peek() != Some(')') {
                return Err(String::from("expected a closing parenthesis"));
            }
            self.position += 1;
            return Ok(value);
        }
        let start = self.position;
        let mut number = 0;
        let mut found = false;
        while let Some(character) = self.peek() {
            if let Some(digit) = character.to_digit(10) {
                number = number * 10 + digit as i32;
                self.position += 1;
                found = true;
            } else {
                break;
            }
        }
        if found {
            Ok(number)
        } else {
            Err(format!("expected a number at position {}", start))
        }
    }
}

fn evaluate(input: &str) -> Result<i32, String> {
    let mut parser = Parser::new(input);
    let value = parser.expression()?;
    parser.skip_spaces();
    if parser.position != parser.tokens.len() {
        return Err(format!("unexpected input at position {}", parser.position));
    }
    Ok(value)
}

fn main() {
    for expression in ["3 + 4 * 2", "(3 + 4) * 2", "10 / 2 - 3", "2 * (3 + (4 - 1))"] {
        match evaluate(expression) {
            Ok(value) => println!("{} = {}", expression, value),
            Err(error) => println!("{}: {}", expression, error),
        }
    }
}`,"The whole parser is four functions and a cursor. `expression` handles the loosest operators, `term` the tighter ones, and `factor` the atoms and parentheses."),e("Trace `(3 + 4) * 2` by hand. `expression` calls `term`; `term` calls `factor`; `factor` sees `(`, consumes it, and calls `expression` again. That inner `expression` parses `3 + 4`, returns 7, and the outer `factor` consumes the `)`. Control returns to the outer `term`, which sees `*`, consumes it, and calls `factor` for 2. The result is 14. The call stack is a picture of the grammar: each recursive descent into parentheses creates a new expression on top of the old one."),s(String.raw`struct Parser {
    position: usize,
}

impl Parser {
    fn advance(&self) {
        self.position += 1;
    }
}

fn main() {
    let mut parser = Parser { position: 0 };
    parser.advance();
}`,"error[E0594]: cannot assign to `self.position`, which is behind a `&` reference. A cursor method must take `&mut self`; the parser is a state machine, not a value you read."),a("Under the hood","Recursive descent uses the call stack as its nesting memory. A deeply nested expression can overflow the stack, which is why production parsers often impose a nesting limit or use an explicit stack. Left-associative operators are handled by looping inside one precedence level, not by recursing on the left, which keeps `1 - 2 - 3` equal to `-4` rather than attempting a left-recursive grammar that would never terminate.","note"),a("From another language","JavaScript developers may reach for `eval`, and Python developers for `ast.literal_eval`; both are the wrong tool for a language you are defining. Ruby's parser combinators and Go's hand-written parsers both follow the same precedence-level structure. If you have used a regular expression to validate arithmetic, you have already met the reason a grammar exists.","note"),e("Extend the parser in this order: unary minus, then variables resolved from a `HashMap`, then a `Token` enum for better errors, then a small AST so you can evaluate the same parse twice. Do not add features before the current tests pass. A parser is the kind of program where a passing test for `2 * (3 + (4 - 1))` is worth more than a page of design prose."),n("Why does each precedence level get its own function?",["It makes the file longer","The call order encodes which operators bind tighter","Rust requires one function per operator","It avoids using Result"],1,"`expression` calls `term`, which calls `factor`; the nesting of calls is the precedence."),n("What should `factor` do when it sees `(`?",["Skip it and continue","Call expression, then require a closing parenthesis","Return an error immediately","Multiply the next number by zero"],1,"Parentheses recurse into the loosest level and then consume the closing token."),i("Explain recursive descent and trace the call stack for `(3 + 4) * 2`.","Recursive descent writes one function per grammar rule. `expression` calls `term`, which calls `factor`. A parenthesized factor calls `expression` again, so the inner `3 + 4` is evaluated on a deeper stack frame and returns 7. The outer `term` then applies `* 2` and returns 14.","Follow the cursor, not the characters. Name each function as it is entered."),o(["Add unary minus to `factor` and write one test that distinguishes `-3 + 4` from `-(3 + 4)`.","Replace the `String` error with an enum carrying a position, then print a caret under the offending character.","Add a `tests` module with cases for empty input, a missing parenthesis, division by zero, and nested parentheses."]),l(["Minutes 0\u201310: run the tokenizer and read the token sequence for `(3 + 4) * 2`.","Minutes 10\u201325: write the grammar for expression, term, and factor from memory, then compare it with the code.","Minutes 25\u201345: trace the full parser on paper for `2 * (3 + (4 - 1))`, naming every function call.","Minutes 45\u201370: solve `rsm-evaluate`, then add one test the judge does not include: a malformed expression.","Minutes 70\u201380: extend the parser with unary minus or a variable lookup, and write down which function changed."]),h("the chapters on enums, pattern matching, and error handling")],checkpoint:c('Split the expression "12 + 30" into tokens, keep the integers, and print their sum.',`let expression = "12 + 30";
// Split, parse the numbers, and print the sum.
`,"42",["`filter_map` keeps only successful parses.","`sum::<i32>()` consumes the iterator."],`let expression = "12 + 30";
let total: i32 = expression
    .split_whitespace()
    .filter_map(|token| token.parse::<i32>().ok())
    .sum();
println!("{}", total);`),problem:"rsm-evaluate"},{id:"rsm-30-capstone-tool",title:"Mission 30 \xB7 Capstone II: ship a real command-line tool",summary:"Build a word-frequency tool from argument parsing to exit codes, then leave the course with a program you can run on your own files.",level:"advanced",minutes:80,language:"rust",tags:["Rust","Capstone","CLI","Project"],objectives:["Structure a CLI as parse, read, normalize, aggregate, order, format, and exit.","Keep every stage testable without a terminal, a file, or a network.","Build a release binary and explain the exit codes it returns."],sections:[e("The last mission is a program you can actually use. It reads text from a file or standard input, counts words, and prints the most frequent ones. The point is not the word count; it is the shape. A small CLI is the cleanest place to practice the whole arc of Rust: owned versus borrowed data, `Result` at the boundary, collections, sorting, modules, tests, and a release build you can hand to someone else."),t(String.raw`use std::collections::HashMap;

fn top_words(text: &str) -> Vec<(String, i32)> {
    let mut counts: HashMap<String, i32> = HashMap::new();
    for word in text.split_whitespace() {
        let clean = word
            .trim_matches(|character: char| !character.is_alphanumeric())
            .to_lowercase();
        if !clean.is_empty() {
            *counts.entry(clean).or_insert(0) += 1;
        }
    }
    let mut rows: Vec<(String, i32)> = counts.into_iter().collect();
    rows.sort_by(|left, right| right.1.cmp(&left.1).then(left.0.cmp(&right.0)));
    rows
}

fn main() {
    let text = "the cat and the dog";
    for (word, count) in top_words(text) {
        println!("{}:{}", word, count);
    }
}`,"The aggregation stage is a pure function from text to ranked pairs. It can be tested with a string literal, with no file and no terminal."),e("The pipeline has seven stages. Parse the arguments into a small options struct. Read the input from a path or stdin. Normalize each word. Aggregate with a `HashMap`. Order the entries. Format the report. Return an exit code. Each stage has one job, and only the first two touch the outside world. That separation is the whole architecture; it is not a framework."),t(String.raw`struct Options {
    path: Option<String>,
    top: usize,
    help: bool,
}

fn parse_args(args: &[String]) -> Result<Options, String> {
    let mut options = Options { path: None, top: 3, help: false };
    let mut index = 0;
    while index < args.len() {
        match args[index].as_str() {
            "--top" => {
                let value = args.get(index + 1).ok_or("--top needs a number")?;
                options.top = value.parse().map_err(|_| "--top needs a number")?;
                index += 1;
            }
            "--help" => options.help = true,
            other if other.starts_with("--") => {
                return Err(format!("unknown option: {}", other));
            }
            other => options.path = Some(other.to_string()),
        }
        index += 1;
    }
    Ok(options)
}

fn main() {
    let args = vec![String::from("--top"), String::from("2"), String::from("book.txt")];
    match parse_args(&args) {
        Ok(options) if options.help => println!("usage: wordcount [--top N] [FILE]"),
        Ok(options) => println!("top={} path={}", options.top, options.path.unwrap_or_default()),
        Err(error) => println!("{}", error),
    }
}`,"Argument parsing is a pure function from `&[String]` to `Result<Options, String>`. The `main` function only decides what to print and which exit code to use."),e("Here is the complete program. `read_input` owns the only I/O, `top_words` stays pure, and `main` is a thin shell that maps failures to exit codes. A missing file exits 1; a usage error exits 2; `--help` prints usage to stdout and exits 0; success exits 0. Those numbers let a shell script or CI job react without parsing English."),t(String.raw`use std::collections::HashMap;
use std::env;
use std::fs;
use std::io::{self, Read};
use std::process;

struct Options {
    path: Option<String>,
    top: usize,
    help: bool,
}

fn top_words(text: &str) -> Vec<(String, i32)> {
    let mut counts: HashMap<String, i32> = HashMap::new();
    for word in text.split_whitespace() {
        let clean = word
            .trim_matches(|character: char| !character.is_alphanumeric())
            .to_lowercase();
        if !clean.is_empty() {
            *counts.entry(clean).or_insert(0) += 1;
        }
    }
    let mut rows: Vec<(String, i32)> = counts.into_iter().collect();
    rows.sort_by(|left, right| right.1.cmp(&left.1).then(left.0.cmp(&right.0)));
    rows
}

fn read_input(path: Option<&str>) -> Result<String, String> {
    match path {
        Some(path) => fs::read_to_string(path)
            .map_err(|error| format!("cannot read {}: {}", path, error)),
        None => {
            let mut buffer = String::new();
            io::stdin()
                .read_to_string(&mut buffer)
                .map_err(|error| format!("cannot read stdin: {}", error))?;
            Ok(buffer)
        }
    }
}

fn parse_args(args: &[String]) -> Result<Options, String> {
    let mut options = Options { path: None, top: 3, help: false };
    let mut index = 0;
    while index < args.len() {
        match args[index].as_str() {
            "--top" => {
                let value = args.get(index + 1).ok_or("--top needs a number")?;
                options.top = value.parse().map_err(|_| "--top needs a number")?;
                index += 1;
            }
            "--help" => options.help = true,
            other if other.starts_with("--") => {
                return Err(format!("unknown option: {}", other));
            }
            other => options.path = Some(other.to_string()),
        }
        index += 1;
    }
    Ok(options)
}

fn main() {
    let args: Vec<String> = env::args().skip(1).collect();
    let options = match parse_args(&args) {
        Ok(options) => options,
        Err(message) => {
            eprintln!("{}", message);
            process::exit(2);
        }
    };
    if options.help {
        println!("usage: wordcount [--top N] [FILE]");
        return;
    }
    let text = match read_input(options.path.as_deref()) {
        Ok(text) => text,
        Err(message) => {
            eprintln!("{}", message);
            process::exit(1);
        }
    };
    for (word, count) in top_words(&text).into_iter().take(options.top) {
        println!("{}:{}", word, count);
    }
}`,"A complete tool in about eighty lines. Everything that can fail returns a message; everything that can be tested is a pure function.",{runnable:!1,label:"Complete program"}),s(String.raw`use std::fs;

fn main() -> Result<(), String> {
    let text = fs::read_to_string("input.txt")?;
    println!("{}", text);
    Ok(())
}`,"error[E0277]: `?` cannot convert the error to `String`; the trait `From<std::io::Error>` is not implemented for `String`. Return `Box<dyn Error>`, or map the I/O error to your own message explicitly."),a("Under the hood","Every `println!` locks standard output, writes, and releases the lock. That is fine for a short report and wasteful for a million lines; wrap stdout in a `BufWriter` when the volume grows. Standard input is a byte stream, not text, so `read_to_string` can fail on invalid UTF-8. Exit codes are a contract with the shell: 0 means success, nonzero means failure, and the specific nonzero value is yours to define and document.","note"),a("From another language","Ruby and JavaScript make a five-line CLI feel free, because the runtime does the argument parsing and the file reading for you. Go's `flag` package is the closest structural analogue to the `parse_args` function here. Rust asks you to make the error paths explicit, which is more code up front and far less guesswork when the tool is used in a pipeline at 3 a.m.","note"),e("Test the stages, not the terminal. A test for `top_words` passes a literal string and checks the ranked pairs. A test for `parse_args` passes a vector of strings and checks the options or the error. A single integration test runs the binary with `--help` and asserts exit code 0. You do not need to simulate a keyboard to trust the program."),n("Which exit code should a usage error return in this tool?",["0","1","2","255"],2,"The program reserves 2 for invalid arguments and 1 for runtime failures such as an unreadable file."),n("Why should diagnostics go to standard error instead of standard output?",["It is faster","So a pipeline can consume the report without the error text mixed in","Rust requires it","Standard output cannot print errors"],1,"Separating the data stream from the diagnostic stream makes the tool composable."),i("Describe the seven stages of the CLI and explain which ones need to be pure for the tool to be easy to test.","Parse arguments, read input, normalize words, aggregate counts, order results, format the report, and choose an exit code. Parsing, normalization, aggregation, ordering, and formatting can all be pure functions of their inputs. Only reading and the final process exit touch the outside world, so tests can cover the logic without a terminal or a file.","Put the I/O at the edges and the decisions in the middle."),o(["Add `--min-length N` to the argument parser and filter words before counting.","Replace the `String` errors with a small `Error` enum and map each variant to a distinct exit code.","Build with `cargo build --release`, run the binary on a real text file, and compare its output with `wc -w`."]),a("Project milestone: split the crate","A single main.rs is a program. A library, a binary, and an integration test make a package you can maintain. Build this shape once by hand; it is the layout of most Rust tools you will read.","note"),b("toml",`[package]
name = "wordcount"
version = "0.1.0"
edition = "2021"

[dependencies]`,"The manifest names the package, its edition, and its dependencies. There are none yet.","Cargo.toml"),b("rust",`use std::collections::HashMap;

pub fn top_words(text: &str, limit: usize) -> Vec<(String, i32)> {
    let mut counts: HashMap<String, i32> = HashMap::new();
    for word in text.split_whitespace() {
        let clean = word
            .trim_matches(|character: char| !character.is_alphanumeric())
            .to_lowercase();
        if !clean.is_empty() {
            *counts.entry(clean).or_insert(0) += 1;
        }
    }
    let mut rows: Vec<(String, i32)> = counts.into_iter().collect();
    rows.sort_by(|left, right| right.1.cmp(&left.1).then(left.0.cmp(&right.0)));
    rows.into_iter().take(limit).collect()
}`,"The library owns the pure logic and exposes only pub items. It has no main.","src/lib.rs"),b("rust",`use std::env;
use std::fs;
use std::process;
use wordcount::top_words;

fn main() {
    let path = match env::args().nth(1) {
        Some(path) => path,
        None => {
            eprintln!("usage: wordcount FILE");
            process::exit(2);
        }
    };
    let text = match fs::read_to_string(&path) {
        Ok(text) => text,
        Err(error) => {
            eprintln!("cannot read {}: {}", path, error);
            process::exit(1);
        }
    };
    for (word, count) in top_words(&text, 3) {
        println!("{}:{}", word, count);
    }
}`,"The binary parses one argument, reads the file, and maps failures to exit codes. It imports the library by crate name.","src/main.rs"),b("rust",`use std::process::Command;

#[test]
fn reports_the_top_words() {
    let path = std::env::temp_dir().join("wordcount-fixture.txt");
    std::fs::write(&path, "the cat the dog the").unwrap();
    let output = Command::new(env!("CARGO_BIN_EXE_wordcount"))
        .arg(&path)
        .output()
        .expect("run wordcount");
    assert!(output.status.success());
    assert_eq!(String::from_utf8_lossy(&output.stdout).lines().next(), Some("the:3"));
}`,"An integration test builds the binary and runs it as a user would. cargo sets CARGO_BIN_EXE_<name> for the test.","tests/cli.rs"),g(`cargo new wordcount
cd wordcount
# add src/lib.rs and tests/cli.rs, then:
cargo test
cargo run -- notes.txt
cargo build --release`,"cargo test runs unit tests and the integration test; the release binary lands in target/release."),e("The split is not ceremony. The library can be tested without a process, the binary can be replaced without touching the logic, and the integration test exercises the boundary a user actually sees. When the tool grows, `src/lib.rs` becomes a module tree with `mod report;` and `mod parse;`, while `main.rs` stays thin."),l(["Minutes 0\u201310: run the pure `top_words` example and the argument parser, then change the default top count.","Minutes 10\u201325: write the seven stages on paper and mark which ones are pure.","Minutes 25\u201345: reproduce the `?` conversion error and fix it twice, once with `Box<dyn Error>` and once with an explicit `map_err`.","Minutes 45\u201365: solve `rsm-top-words`, then run your solution against a paragraph from your own notes.","Minutes 65\u201380: build the release binary, write a three-line README with usage and exit codes, and choose the next Rust project you will start."]),e("If you step back, the course has a shape. Stage 1 taught you to read the compiler and respect ownership. Stage 2 taught you to describe data and behaviour with types. Stage 3 connected your programs to files, arguments, threads, and runtimes. Stage 4 showed you the seams where Rust asks for a proof: unsafe, performance, architecture, and a parser. The through-line is that every feature exists to make a class of bug impossible or visible."),a("After the course","Do not start another beginner tutorial. Rebuild the word-frequency tool from an empty `cargo new`, then build one program with a hard part you have not done before: a CSV summarizer with a custom error type, a tiny key-value store, an AST-based calculator, or a CLI that calls an HTTP API. For the first week, reread only the chapters your compiler errors point to. For the next three weeks, ship one small program per week and write down the error you fixed most often. That log is a better curriculum than any playlist.","tip"),h("the chapters on collections and error handling, plus the std docs for env, fs, and io")],checkpoint:c('Count the words in "the cat the dog the" and print the most frequent word as the:3.',`use std::collections::HashMap;
let text = "the cat the dog the";
// Count the words and print the most frequent one as word:count.
`,"the:3",["Count with the entry API.","Iterate the map to find the largest count."],`use std::collections::HashMap;
let text = "the cat the dog the";
let mut counts = HashMap::new();
for word in text.split_whitespace() {
    *counts.entry(word).or_insert(0) += 1;
}
let mut best = ("", 0);
for (word, count) in counts {
    if count > best.1 {
        best = (word, count);
    }
}
println!("{}:{}", best.0, best.1);`),problem:"rsm-top-words"}];var M=[u({language:"rust",id:"rsm-greet",title:"A first formatted greeting",statement:'Return a greeting in the form "Hello, {name}!" using the supplied name.',difficulty:"Easy",functionName:"greet",params:[{name:"name",type:"string"}],returns:{type:"string"},tags:["Rust","Strings","format!"],examples:[{input:'name = "Ada"',output:'"Hello, Ada!"'}],hints:["format! returns a String; println! only prints.","The exclamation mark is part of the greeting."],starter:`impl Solution {
    pub fn greet(name: String) -> String {
        todo!()
    }
}`,solution:`impl Solution {
    pub fn greet(name: String) -> String {
        format!("Hello, {}!", name)
    }
}`,tests:[{args:["Ada"],expected:"Hello, Ada!"},{args:[""],expected:"Hello, !"},{args:["Rust"],expected:"Hello, Rust!"}]}),u({language:"rust",id:"rsm-duration-format",title:"Format a duration",statement:'Convert a non-negative number of seconds into the form "Hh MMm SSs", where minutes and seconds are always two digits. Hours are not padded and may exceed 23.',difficulty:"Easy",functionName:"formatDuration",params:[{name:"seconds",type:"integer"}],returns:{type:"string"},tags:["Rust","Integers","format!"],examples:[{input:"seconds = 3661",output:'"1h 01m 01s"'}],hints:["Divide by 3600 for hours, then work on the remainder.","Use {:02} to pad a number to two digits."],starter:`impl Solution {
    pub fn format_duration(seconds: i32) -> String {
        todo!()
    }
}`,solution:String.raw`impl Solution {
    pub fn format_duration(seconds: i32) -> String {
        let hours = seconds / 3600;
        let minutes = (seconds % 3600) / 60;
        let secs = seconds % 60;
        format!("{}h {:02}m {:02}s", hours, minutes, secs)
    }
}`,tests:[{args:[3661],expected:"1h 01m 01s"},{args:[0],expected:"0h 00m 00s"},{args:[59],expected:"0h 00m 59s"},{args:[86399],expected:"23h 59m 59s"}]}),u({language:"rust",id:"rsm-collatz",title:"Collatz steps",statement:"For a positive integer n, repeatedly halve it when it is even and replace it with 3n + 1 when it is odd. Return how many steps it takes to reach 1.",difficulty:"Easy",functionName:"collatzSteps",params:[{name:"n",type:"integer"}],returns:{type:"integer"},tags:["Rust","Functions","Loops"],examples:[{input:"n = 6",output:"8"}],hints:["Keep a mutable counter and a mutable n.","An if expression can choose the next value in one assignment."],starter:`impl Solution {
    pub fn collatz_steps(n: i32) -> i32 {
        todo!()
    }
}`,solution:String.raw`impl Solution {
    pub fn collatz_steps(mut n: i32) -> i32 {
        let mut steps = 0;
        while n != 1 {
            n = if n % 2 == 0 { n / 2 } else { 3 * n + 1 };
            steps += 1;
        }
        steps
    }
}`,tests:[{args:[6],expected:8},{args:[1],expected:0},{args:[27],expected:111}]}),u({language:"rust",id:"rsm-unique-words",title:"Unique words in order",statement:"Return the words with duplicates removed, keeping the first occurrence of each word.",difficulty:"Easy",functionName:"uniqueWords",params:[{name:"words",type:"string[]"}],returns:{type:"string[]"},tags:["Rust","Ownership","HashSet"],examples:[{input:'words = ["rust", "go", "rust"]',output:'["rust", "go"]'}],hints:["Consume the Vec with into_iter so each word can be moved.","A HashSet can remember which words were already kept."],starter:`impl Solution {
    pub fn unique_words(words: Vec<String>) -> Vec<String> {
        todo!()
    }
}`,solution:String.raw`use std::collections::HashSet;

impl Solution {
    pub fn unique_words(words: Vec<String>) -> Vec<String> {
        let mut seen = HashSet::new();
        let mut result = Vec::new();
        for word in words {
            if seen.insert(word.clone()) {
                result.push(word);
            }
        }
        result
    }
}`,tests:[{args:[["rust","go","rust"]],expected:["rust","go"]},{args:[[]],expected:[]},{args:[["a","a","a"]],expected:["a"]}]}),u({language:"rust",id:"rsm-common-prefix",title:"Longest common prefix",statement:"Return the longest common prefix of a list of words. Return an empty string when there is no common prefix or the list is empty.",difficulty:"Medium",functionName:"longestCommonPrefix",params:[{name:"words",type:"string[]"}],returns:{type:"string"},tags:["Rust","Borrowing","Slices"],examples:[{input:'words = ["flower", "flow", "flight"]',output:'"fl"'}],hints:["Start from the first word and shrink a prefix length.","Compare bytes so multi-byte characters are never split."],starter:`impl Solution {
    pub fn longest_common_prefix(words: Vec<String>) -> String {
        todo!()
    }
}`,solution:String.raw`impl Solution {
    pub fn longest_common_prefix(words: Vec<String>) -> String {
        if words.is_empty() {
            return String::new();
        }
        let first = words[0].as_bytes();
        let mut end = first.len();
        for word in &words[1..] {
            let bytes = word.as_bytes();
            let mut index = 0;
            while index < end && index < bytes.len() && first[index] == bytes[index] {
                index += 1;
            }
            end = index;
            if end == 0 {
                break;
            }
        }
        String::from_utf8_lossy(&first[..end]).to_string()
    }
}`,tests:[{args:[["flower","flow","flight"]],expected:"fl"},{args:[["dog","racecar"]],expected:""},{args:[[]],expected:""},{args:[["rust"]],expected:"rust"}]}),u({language:"rust",id:"rsm-bank-balance",title:"Bank balance with methods",statement:'Operations are strings such as "deposit 50" and "withdraw 20". Apply them in order to an account that starts at zero. A withdrawal larger than the balance is ignored. Return the final balance.',difficulty:"Easy",functionName:"finalBalance",params:[{name:"operations",type:"string[]"}],returns:{type:"integer"},tags:["Rust","Structs","Methods"],examples:[{input:'operations = ["deposit 50", "withdraw 20"]',output:"30"}],hints:["Model the account as a struct with a balance field.","Give the struct deposit and withdraw methods that borrow it mutably."],starter:`impl Solution {
    pub fn final_balance(operations: Vec<String>) -> i32 {
        todo!()
    }
}`,solution:String.raw`struct Account {
    balance: i32,
}

impl Account {
    fn new() -> Self {
        Account { balance: 0 }
    }

    fn deposit(&mut self, amount: i32) {
        self.balance += amount;
    }

    fn withdraw(&mut self, amount: i32) {
        if self.balance >= amount {
            self.balance -= amount;
        }
    }
}

impl Solution {
    pub fn final_balance(operations: Vec<String>) -> i32 {
        let mut account = Account::new();
        for operation in operations {
            let mut parts = operation.split_whitespace();
            let kind = parts.next().unwrap_or("");
            let amount = parts.next().and_then(|value| value.parse().ok()).unwrap_or(0);
            match kind {
                "deposit" => account.deposit(amount),
                "withdraw" => account.withdraw(amount),
                _ => {}
            }
        }
        account.balance
    }
}`,tests:[{args:[["deposit 50","withdraw 20"]],expected:30},{args:[["withdraw 10","deposit 5"]],expected:5},{args:[[]],expected:0}]}),u({language:"rust",id:"rsm-rpn",title:"Evaluate reverse Polish notation",statement:"Evaluate an arithmetic expression written in reverse Polish notation. Tokens are integers, or one of + - * /. Division truncates toward zero. Return the final value on the stack.",difficulty:"Medium",functionName:"evalRpn",params:[{name:"tokens",type:"string[]"}],returns:{type:"integer"},tags:["Rust","Enums","Match","Stack"],examples:[{input:'tokens = ["2", "1", "+", "3", "*"]',output:"9"}],hints:["Push parsed numbers onto a Vec.","For an operator, pop the right operand first."],starter:`impl Solution {
    pub fn eval_rpn(tokens: Vec<String>) -> i32 {
        todo!()
    }
}`,solution:String.raw`impl Solution {
    pub fn eval_rpn(tokens: Vec<String>) -> i32 {
        let mut stack: Vec<i32> = Vec::new();
        for token in tokens {
            match token.as_str() {
                "+" | "-" | "*" | "/" => {
                    let right = stack.pop().unwrap_or(0);
                    let left = stack.pop().unwrap_or(0);
                    let value = match token.as_str() {
                        "+" => left + right,
                        "-" => left - right,
                        "*" => left * right,
                        _ => left / right,
                    };
                    stack.push(value);
                }
                _ => stack.push(token.parse().unwrap_or(0)),
            }
        }
        stack.pop().unwrap_or(0)
    }
}`,tests:[{args:[["2","1","+","3","*"]],expected:9},{args:[["4","13","5","/","+"]],expected:6},{args:[["5"]],expected:5}]}),u({language:"rust",id:"rsm-fizzbuzz",title:"FizzBuzz with tuple patterns",statement:'Return the numbers from 1 through n as strings, replacing multiples of 3 with "Fizz", multiples of 5 with "Buzz", and multiples of both with "FizzBuzz".',difficulty:"Easy",functionName:"fizzBuzz",params:[{name:"n",type:"integer"}],returns:{type:"string[]"},tags:["Rust","Patterns","Iterators"],examples:[{input:"n = 5",output:'["1", "2", "Fizz", "4", "Buzz"]'}],hints:["Match on the tuple (n % 3, n % 5).","The (0, 0) arm must come before the other zero arms."],starter:`impl Solution {
    pub fn fizz_buzz(n: i32) -> Vec<String> {
        todo!()
    }
}`,solution:String.raw`impl Solution {
    pub fn fizz_buzz(n: i32) -> Vec<String> {
        (1..=n)
            .map(|number| match (number % 3, number % 5) {
                (0, 0) => String::from("FizzBuzz"),
                (0, _) => String::from("Fizz"),
                (_, 0) => String::from("Buzz"),
                _ => number.to_string(),
            })
            .collect()
    }
}`,tests:[{args:[5],expected:["1","2","Fizz","4","Buzz"]},{args:[15],expected:["1","2","Fizz","4","Buzz","Fizz","7","8","Fizz","Buzz","11","Fizz","13","14","FizzBuzz"]},{args:[0],expected:[]}]}),u({language:"rust",id:"rsm-slugify",title:"Slugify a title",statement:"Lowercase ASCII letters and digits, replace every run of other characters with a single hyphen, and remove leading or trailing hyphens. Return the resulting slug.",difficulty:"Medium",functionName:"slugify",params:[{name:"text",type:"string"}],returns:{type:"string"},tags:["Rust","Modules","Strings"],examples:[{input:'text = "  Hello, Rust World! "',output:'"hello-rust-world"'}],hints:["Build the slug one character at a time.","Only add a hyphen when the result is non-empty and does not already end with one."],starter:`impl Solution {
    pub fn slugify(text: String) -> String {
        todo!()
    }
}`,solution:String.raw`mod text {
    pub fn slugify(input: &str) -> String {
        let mut result = String::new();
        for character in input.chars() {
            if character.is_ascii_alphanumeric() {
                result.push(character.to_ascii_lowercase());
            } else if !result.is_empty() && !result.ends_with('-') {
                result.push('-');
            }
        }
        while result.ends_with('-') {
            result.pop();
        }
        result
    }
}

impl Solution {
    pub fn slugify(text: String) -> String {
        text::slugify(&text)
    }
}`,tests:[{args:["  Hello, Rust World! "],expected:"hello-rust-world"},{args:["---"],expected:""},{args:["a__b"],expected:"a-b"},{args:["Rust 2024"],expected:"rust-2024"}]}),u({language:"rust",id:"rsm-top-k",title:"Top k frequent words",statement:"Return the k most frequent words. Break ties alphabetically, and return fewer than k words when there are not enough distinct words.",difficulty:"Medium",functionName:"topKFrequent",params:[{name:"words",type:"string[]"},{name:"k",type:"integer"}],returns:{type:"string[]"},tags:["Rust","HashMap","Sorting"],examples:[{input:'words = ["i", "love", "rust", "i", "rust"], k = 2',output:'["i", "rust"]'}],hints:["Count with a HashMap, then collect the entries into a Vec.","Sort by count descending, then by word ascending."],starter:`impl Solution {
    pub fn top_k_frequent(words: Vec<String>, k: i32) -> Vec<String> {
        todo!()
    }
}`,solution:String.raw`use std::collections::HashMap;

impl Solution {
    pub fn top_k_frequent(words: Vec<String>, k: i32) -> Vec<String> {
        let mut counts: HashMap<String, i32> = HashMap::new();
        for word in words {
            *counts.entry(word).or_insert(0) += 1;
        }
        let mut entries: Vec<(String, i32)> = counts.into_iter().collect();
        entries.sort_by(|left, right| right.1.cmp(&left.1).then(left.0.cmp(&right.0)));
        entries
            .into_iter()
            .take(k.max(0) as usize)
            .map(|(word, _)| word)
            .collect()
    }
}`,tests:[{args:[["i","love","rust","i","rust"],2],expected:["i","rust"]},{args:[["i","love","rust","i","rust"],1],expected:["i"]},{args:[["i","love","rust","i","rust"],10],expected:["i","rust","love"]}]}),u({language:"rust",id:"rsm-chunk-sums",title:"Chunk sums",statement:"Split the values into consecutive chunks of the given size and return the sum of each chunk. A size of zero or less returns an empty list.",difficulty:"Easy",functionName:"chunkSums",params:[{name:"values",type:"integer[]"},{name:"size",type:"integer"}],returns:{type:"integer[]"},tags:["Rust","Iterators","Slices"],examples:[{input:"values = [1, 2, 3, 4, 5], size = 2",output:"[3, 7, 5]"}],hints:["slice::chunks does the splitting.","The final chunk may be shorter than the requested size."],starter:`impl Solution {
    pub fn chunk_sums(values: Vec<i32>, size: i32) -> Vec<i32> {
        todo!()
    }
}`,solution:String.raw`impl Solution {
    pub fn chunk_sums(values: Vec<i32>, size: i32) -> Vec<i32> {
        if size <= 0 {
            return Vec::new();
        }
        values
            .chunks(size as usize)
            .map(|chunk| chunk.iter().sum())
            .collect()
    }
}`,tests:[{args:[[1,2,3,4,5],2],expected:[3,7,5]},{args:[[],3],expected:[]},{args:[[7],5],expected:[7]},{args:[[1,2],0],expected:[]}]}),u({language:"rust",id:"rsm-discount-total",title:"Closure discount",statement:"Apply a percentage discount to every price and return the total in whole units, truncating each discounted price. A percentage outside 0 through 100 is clamped into that range.",difficulty:"Easy",functionName:"discountedTotal",params:[{name:"prices",type:"integer[]"},{name:"percent",type:"integer"}],returns:{type:"integer"},tags:["Rust","Closures","Iterators"],examples:[{input:"prices = [100, 50], percent = 10",output:"135"}],hints:["Capture the clamped percentage in a closure.","Map each price through the closure, then sum."],starter:`impl Solution {
    pub fn discounted_total(prices: Vec<i32>, percent: i32) -> i32 {
        todo!()
    }
}`,solution:String.raw`impl Solution {
    pub fn discounted_total(prices: Vec<i32>, percent: i32) -> i32 {
        let rate = percent.max(0).min(100);
        let apply = |price: i32| price * (100 - rate) / 100;
        prices.iter().map(|price| apply(*price)).sum()
    }
}`,tests:[{args:[[100,50],10],expected:135},{args:[[],10],expected:0},{args:[[100],100],expected:0},{args:[[100],-5],expected:100}]}),u({language:"rust",id:"rsm-shape-areas",title:"Total area through a trait",statement:'Each shape is written as "rect W H" or "square S". Return the total area. Unknown shapes contribute nothing.',difficulty:"Medium",functionName:"totalArea",params:[{name:"shapes",type:"string[]"}],returns:{type:"integer"},tags:["Rust","Traits","Dynamic dispatch"],examples:[{input:'shapes = ["rect 3 4", "square 5"]',output:"37"}],hints:["Define a Shape trait with an area method.","Store each parsed shape as a Box<dyn Shape>."],starter:`impl Solution {
    pub fn total_area(shapes: Vec<String>) -> i32 {
        todo!()
    }
}`,solution:String.raw`trait Shape {
    fn area(&self) -> i32;
}

struct Rect {
    width: i32,
    height: i32,
}

struct Square {
    side: i32,
}

impl Shape for Rect {
    fn area(&self) -> i32 {
        self.width * self.height
    }
}

impl Shape for Square {
    fn area(&self) -> i32 {
        self.side * self.side
    }
}

impl Solution {
    pub fn total_area(shapes: Vec<String>) -> i32 {
        let mut total = 0;
        for spec in shapes {
            let parts: Vec<&str> = spec.split_whitespace().collect();
            let shape: Box<dyn Shape> = match parts.first().copied() {
                Some("rect") => Box::new(Rect {
                    width: parts.get(1).and_then(|value| value.parse().ok()).unwrap_or(0),
                    height: parts.get(2).and_then(|value| value.parse().ok()).unwrap_or(0),
                }),
                Some("square") => Box::new(Square {
                    side: parts.get(1).and_then(|value| value.parse().ok()).unwrap_or(0),
                }),
                _ => continue,
            };
            total += shape.area();
        }
        total
    }
}`,tests:[{args:[["rect 3 4","square 5"]],expected:37},{args:[[]],expected:0},{args:[["circle 3"]],expected:0}]}),u({language:"rust",id:"rsm-min-max",title:"Min and max together",statement:"Return [minimum, maximum] for a non-empty list. Return [0, 0] for an empty list.",difficulty:"Easy",functionName:"minMax",params:[{name:"values",type:"integer[]"}],returns:{type:"integer[]"},tags:["Rust","Generics","Iterators"],examples:[{input:"values = [4, 9, 2]",output:"[2, 9]"}],hints:["Write one generic helper bounded by Ord and Copy.","Seed both extremes with the first value."],starter:`impl Solution {
    pub fn min_max(values: Vec<i32>) -> Vec<i32> {
        todo!()
    }
}`,solution:String.raw`fn extremes<T: Ord + Copy>(values: &[T]) -> Option<(T, T)> {
    let mut iter = values.iter().copied();
    let first = iter.next()?;
    let mut low = first;
    let mut high = first;
    for value in iter {
        if value < low {
            low = value;
        }
        if value > high {
            high = value;
        }
    }
    Some((low, high))
}

impl Solution {
    pub fn min_max(values: Vec<i32>) -> Vec<i32> {
        match extremes(&values) {
            Some((low, high)) => vec![low, high],
            None => vec![0, 0],
        }
    }
}`,tests:[{args:[[4,9,2]],expected:[2,9]},{args:[[]],expected:[0,0]},{args:[[7]],expected:[7,7]},{args:[[-4,-1,-9]],expected:[-9,-1]}]}),u({language:"rust",id:"rsm-truncate",title:"Truncate by characters",statement:"Return at most the first limit characters of the text. A limit of zero or less returns an empty string. Never split a multi-byte character.",difficulty:"Easy",functionName:"truncateChars",params:[{name:"text",type:"string"},{name:"limit",type:"integer"}],returns:{type:"string"},tags:["Rust","UTF-8","Lifetimes"],examples:[{input:'text = "h\xE9llo", limit = 3',output:'"h\xE9l"'}],hints:["String lengths are bytes; chars() yields characters.","take(limit) plus collect builds the new String."],starter:`impl Solution {
    pub fn truncate_chars(text: String, limit: i32) -> String {
        todo!()
    }
}`,solution:String.raw`impl Solution {
    pub fn truncate_chars(text: String, limit: i32) -> String {
        if limit <= 0 {
            return String::new();
        }
        text.chars().take(limit as usize).collect()
    }
}`,tests:[{args:["h\xE9llo",3],expected:"h\xE9l"},{args:["rust",10],expected:"rust"},{args:["rust",0],expected:""}]}),u({language:"rust",id:"rsm-first-word",title:"Borrow the first word",statement:"Return the first whitespace-separated word of text, or an empty string when text is blank. Inside your solution, write a helper with an explicit lifetime that borrows from text and returns a &str; convert to String only at the public boundary.",difficulty:"Easy",functionName:"firstWord",params:[{name:"text",type:"string"}],returns:{type:"string"},tags:["Rust","Lifetimes","Borrowing"],examples:[{input:'text = "borrow the value"',output:'"borrow"'}],hints:["`split_whitespace().next()` yields an `Option<&str>`.","A helper `fn first<'a>(text: &'a str) -> &'a str` ties the output to the input."],starter:String.raw`impl Solution {
    pub fn first_word(text: String) -> String {
        todo!()
    }
}`,solution:String.raw`impl Solution {
    pub fn first_word(text: String) -> String {
        fn first<'a>(text: &'a str) -> &'a str {
            text.split_whitespace().next().unwrap_or("")
        }
        first(&text).to_string()
    }
}`,tests:[{args:["borrow the value"],expected:"borrow"},{args:["one"],expected:"one"},{args:["   "],expected:""},{args:["h\xE9llo world"],expected:"h\xE9llo"}]})];var C=[u({language:"rust",id:"rsm-parse-total",title:"Sum the valid settings",statement:'Each line has the form "key=value". Sum every value that parses as an integer, ignoring lines with no equals sign, an empty key, or a non-numeric value.',difficulty:"Medium",functionName:"parseTotal",params:[{name:"lines",type:"string[]"}],returns:{type:"integer"},tags:["Rust","Result","Option","filter_map"],examples:[{input:'lines = ["a=1", "b=x", "c=3"]',output:"4"}],hints:["filter_map is for a per-item parse that may fail.","The ? operator works inside a closure that returns Option."],starter:`impl Solution {
    pub fn parse_total(lines: Vec<String>) -> i32 {
        todo!()
    }
}`,solution:String.raw`impl Solution {
    pub fn parse_total(lines: Vec<String>) -> i32 {
        lines
            .iter()
            .filter_map(|line| {
                let mut parts = line.split('=');
                let key = parts.next().unwrap_or("");
                let value = parts.next()?;
                if key.trim().is_empty() {
                    return None;
                }
                value.trim().parse::<i32>().ok()
            })
            .sum()
    }
}`,tests:[{args:[["a=1","b=x","c=3"]],expected:4},{args:[["bad"]],expected:0},{args:[[]],expected:0},{args:[["=5","x= 7 "]],expected:7}]}),u({language:"rust",id:"rsm-boxed-sum",title:"Sum a boxed list",statement:"Build a singly linked list whose nodes are boxed, then return the sum of its values.",difficulty:"Medium",functionName:"boxedSum",params:[{name:"values",type:"integer[]"}],returns:{type:"integer"},tags:["Rust","Box","Recursive types"],examples:[{input:"values = [1, 2, 3]",output:"6"}],hints:["A recursive node needs an indirection: next: Option<Box<Node>>.","Build the list by prepending values in reverse."],starter:`impl Solution {
    pub fn boxed_sum(values: Vec<i32>) -> i32 {
        todo!()
    }
}`,solution:String.raw`struct Node {
    value: i32,
    next: Option<Box<Node>>,
}

impl Solution {
    pub fn boxed_sum(values: Vec<i32>) -> i32 {
        let mut head: Option<Box<Node>> = None;
        for value in values.into_iter().rev() {
            head = Some(Box::new(Node { value, next: head }));
        }
        let mut total = 0;
        let mut current = head;
        while let Some(node) = current {
            total += node.value;
            current = node.next;
        }
        total
    }
}`,tests:[{args:[[1,2,3]],expected:6},{args:[[]],expected:0},{args:[[-4,4]],expected:0}]}),u({language:"rust",id:"rsm-median",title:"Upper median",statement:"Return the middle value of the sorted list. For an even-length list return the upper of the two middle values. Return 0 for an empty list.",difficulty:"Easy",functionName:"median",params:[{name:"values",type:"integer[]"}],returns:{type:"integer"},tags:["Rust","Sorting","Tests"],examples:[{input:"values = [3, 1, 2]",output:"2"}],hints:["Sort a mutable copy of the vector.","Index at len / 2; guard the empty case first."],starter:`impl Solution {
    pub fn median(values: Vec<i32>) -> i32 {
        todo!()
    }
}`,solution:String.raw`impl Solution {
    pub fn median(values: Vec<i32>) -> i32 {
        if values.is_empty() {
            return 0;
        }
        let mut sorted = values;
        sorted.sort();
        sorted[sorted.len() / 2]
    }
}`,tests:[{args:[[3,1,2]],expected:2},{args:[[4,1,3,2]],expected:3},{args:[[]],expected:0},{args:[[7]],expected:7}]}),u({language:"rust",id:"rsm-version-compare",title:"Compare semantic versions",statement:"Compare two dotted numeric versions and return -1 when the first is lower, 1 when it is higher, and 0 when they are equal. Missing parts count as zero.",difficulty:"Medium",functionName:"compareVersions",params:[{name:"a",type:"string"},{name:"b",type:"string"}],returns:{type:"integer"},tags:["Rust","Crates","Parsing"],examples:[{input:'a = "1.2.3", b = "1.2.4"',output:"-1"}],hints:["Parse each part into a Vec<i32>.","Compare three positions and treat missing ones as zero."],starter:`impl Solution {
    pub fn compare_versions(a: String, b: String) -> i32 {
        todo!()
    }
}`,solution:String.raw`impl Solution {
    pub fn compare_versions(a: String, b: String) -> i32 {
        let parse = |text: &str| -> Vec<i32> {
            text.split('.').map(|part| part.parse().unwrap_or(0)).collect()
        };
        let left = parse(&a);
        let right = parse(&b);
        for index in 0..3 {
            let x = *left.get(index).unwrap_or(&0);
            let y = *right.get(index).unwrap_or(&0);
            if x < y {
                return -1;
            }
            if x > y {
                return 1;
            }
        }
        0
    }
}`,tests:[{args:["1.2.3","1.2.4"],expected:-1},{args:["2.0.0","1.9.9"],expected:1},{args:["1.0","1.0.0"],expected:0}]}),u({language:"rust",id:"rsm-log-counts",title:"Count log levels",statement:"Count lines whose first whitespace-separated token is INFO, WARN, or ERROR. Return the counts as [info, warn, error]. Other lines and other levels are ignored.",difficulty:"Easy",functionName:"countLevels",params:[{name:"lines",type:"string[]"}],returns:{type:"integer[]"},tags:["Rust","I/O","Match"],examples:[{input:'lines = ["INFO boot", "ERROR disk"]',output:"[1, 0, 1]"}],hints:["Read the first whitespace-separated token.","Use three mutable counters or a small array."],starter:`impl Solution {
    pub fn count_levels(lines: Vec<String>) -> Vec<i32> {
        todo!()
    }
}`,solution:String.raw`impl Solution {
    pub fn count_levels(lines: Vec<String>) -> Vec<i32> {
        let mut counts = vec![0, 0, 0];
        for line in lines {
            match line.split_whitespace().next().unwrap_or("") {
                "INFO" => counts[0] += 1,
                "WARN" => counts[1] += 1,
                "ERROR" => counts[2] += 1,
                _ => {}
            }
        }
        counts
    }
}`,tests:[{args:[["INFO boot","ERROR disk"]],expected:[1,0,1]},{args:[["INFO a","WARN b","ERROR c","ERROR d"]],expected:[1,1,2]},{args:[[" INFO boot","ERROR disk"," INFO again"]],expected:[2,0,1]},{args:[[]],expected:[0,0,0]}]}),u({language:"rust",id:"rsm-flags",title:"Parse a tiny command line",statement:'Read arguments in the form ["--name", value] and ["--verbose"]. Return "name=NAME verbose=BOOL", using "world" and false as defaults.',difficulty:"Medium",functionName:"parseFlags",params:[{name:"args",type:"string[]"}],returns:{type:"string"},tags:["Rust","CLI","Loops"],examples:[{input:'args = ["--name", "Ada", "--verbose"]',output:'"name=Ada verbose=true"'}],hints:["Walk the arguments with an index so you can consume a value.","Skip the value after --name by incrementing the index once more."],starter:`impl Solution {
    pub fn parse_flags(args: Vec<String>) -> String {
        todo!()
    }
}`,solution:String.raw`impl Solution {
    pub fn parse_flags(args: Vec<String>) -> String {
        let mut name = String::from("world");
        let mut verbose = false;
        let mut index = 0;
        while index < args.len() {
            match args[index].as_str() {
                "--name" => {
                    if let Some(value) = args.get(index + 1) {
                        name = value.clone();
                        index += 1;
                    }
                }
                "--verbose" => verbose = true,
                _ => {}
            }
            index += 1;
        }
        format!("name={} verbose={}", name, verbose)
    }
}`,tests:[{args:[[]],expected:"name=world verbose=false"},{args:[["--name","Ada"]],expected:"name=Ada verbose=false"},{args:[["--verbose"]],expected:"name=world verbose=true"},{args:[["--name","Ada","--verbose"]],expected:"name=Ada verbose=true"}]}),u({language:"rust",id:"rsm-threaded-total",title:"Sum in two threads",statement:"Split the values into two halves and sum each half in its own scoped thread. Return the combined total.",difficulty:"Medium",functionName:"threadedTotal",params:[{name:"values",type:"integer[]"}],returns:{type:"integer"},tags:["Rust","Threads","Scoped threads"],examples:[{input:"values = [1, 2, 3, 4]",output:"10"}],hints:["split_at gives two borrowed slices.","thread::scope guarantees both threads finish before it returns."],starter:`impl Solution {
    pub fn threaded_total(values: Vec<i32>) -> i32 {
        todo!()
    }
}`,solution:String.raw`impl Solution {
    pub fn threaded_total(values: Vec<i32>) -> i32 {
        let middle = values.len() / 2;
        let (left, right) = values.split_at(middle);
        std::thread::scope(|scope| {
            let first = scope.spawn(|| left.iter().sum::<i32>());
            let second = scope.spawn(|| right.iter().sum::<i32>());
            first.join().unwrap_or(0) + second.join().unwrap_or(0)
        })
    }
}`,tests:[{args:[[]],expected:0},{args:[[1,2,3,4]],expected:10},{args:[[-5,5,10]],expected:10}]}),u({language:"rust",id:"rsm-shared-total",title:"Share a total across threads",statement:"Share one counter behind Arc and Mutex. Add each value to it from scoped worker threads, then return the total.",difficulty:"Medium",functionName:"sharedTotal",params:[{name:"values",type:"integer[]"}],returns:{type:"integer"},tags:["Rust","Arc","Mutex","Send and Sync"],examples:[{input:"values = [1, 2, 3, 4]",output:"10"}],hints:["Clone the Arc for each worker.","Lock the mutex, then add through the guard."],starter:`impl Solution {
    pub fn shared_total(values: Vec<i32>) -> i32 {
        todo!()
    }
}`,solution:String.raw`use std::sync::{Arc, Mutex};

impl Solution {
    pub fn shared_total(values: Vec<i32>) -> i32 {
        if values.is_empty() {
            return 0;
        }
        let total = Arc::new(Mutex::new(0));
        let size = (values.len() + 1) / 2;
        std::thread::scope(|scope| {
            for chunk in values.chunks(size) {
                let total = Arc::clone(&total);
                scope.spawn(move || {
                    *total.lock().unwrap() += chunk.iter().sum::<i32>();
                });
            }
        });
        let result = *total.lock().unwrap();
        result
    }
}`,tests:[{args:[[]],expected:0},{args:[[1,2,3,4]],expected:10},{args:[[-1,1]],expected:0}]}),u({language:"rust",id:"rsm-retry-delay",title:"Retry backoff",statement:"A retry policy starts at 100 milliseconds and doubles after each attempt, capped at 5000. Return the delay used for the given attempt, where attempt 1 is the first retry. Zero attempts means no retry.",difficulty:"Easy",functionName:"retryDelay",params:[{name:"attempts",type:"integer"}],returns:{type:"integer"},tags:["Rust","Async","Policy"],examples:[{input:"attempts = 3",output:"400"}],hints:["Start at 100 and double attempts - 1 times.","Use min(5000) to cap the delay."],starter:`impl Solution {
    pub fn retry_delay(attempts: i32) -> i32 {
        todo!()
    }
}`,solution:String.raw`impl Solution {
    pub fn retry_delay(attempts: i32) -> i32 {
        if attempts <= 0 {
            return 0;
        }
        let mut delay = 100;
        for _ in 1..attempts {
            delay = (delay * 2).min(5000);
        }
        delay
    }
}`,tests:[{args:[0],expected:0},{args:[1],expected:100},{args:[3],expected:400},{args:[10],expected:5e3}]}),u({language:"rust",id:"rsm-async-sum",title:"Drive a future",statement:"Return the sum by wrapping it in `std::future::ready` and driving that future with the supplied block_on. The point is to see a future polled to completion without a runtime; do not replace the block_on call with a plain addition.",difficulty:"Medium",functionName:"asyncSum",params:[{name:"a",type:"integer"},{name:"b",type:"integer"}],returns:{type:"integer"},tags:["Rust","Async","Futures"],examples:[{input:"a = 2, b = 3",output:"5"}],hints:["`std::future::ready(value)` is a future that is immediately ready.","`block_on` polls the future until `Poll::Ready`."],starter:String.raw`use std::future::Future;
use std::sync::Arc;
use std::task::{Context, Poll, Wake, Waker};

struct Noop;
impl Wake for Noop {
    fn wake(self: Arc<Self>) {}
}

fn block_on<F: Future>(future: F) -> F::Output {
    let waker = Waker::from(Arc::new(Noop));
    let mut context = Context::from_waker(&waker);
    let mut future = Box::pin(future);
    loop {
        match future.as_mut().poll(&mut context) {
            Poll::Ready(value) => return value,
            Poll::Pending => std::thread::yield_now(),
        }
    }
}

impl Solution {
    pub fn async_sum(a: i32, b: i32) -> i32 {
        block_on(std::future::ready(a + b))
    }
}`,solution:String.raw`use std::future::Future;
use std::sync::Arc;
use std::task::{Context, Poll, Wake, Waker};

struct Noop;
impl Wake for Noop {
    fn wake(self: Arc<Self>) {}
}

fn block_on<F: Future>(future: F) -> F::Output {
    let waker = Waker::from(Arc::new(Noop));
    let mut context = Context::from_waker(&waker);
    let mut future = Box::pin(future);
    loop {
        match future.as_mut().poll(&mut context) {
            Poll::Ready(value) => return value,
            Poll::Pending => std::thread::yield_now(),
        }
    }
}

impl Solution {
    pub fn async_sum(a: i32, b: i32) -> i32 {
        block_on(std::future::ready(a + b))
    }
}`,tests:[{args:[2,3],expected:5},{args:[-4,1],expected:-3},{args:[0,0],expected:0}]}),u({language:"rust",id:"rsm-sum-squares",title:"Sum squares with a macro",statement:"Write a macro that squares an expression, then use it to return the sum of the squares of the values.",difficulty:"Easy",functionName:"sumSquares",params:[{name:"values",type:"integer[]"}],returns:{type:"integer"},tags:["Rust","Macros","Iterators"],examples:[{input:"values = [1, 2, 3]",output:"14"}],hints:["macro_rules! arms use ($value:expr) => { ... };","Apply the macro inside map, then sum."],starter:`impl Solution {
    pub fn sum_squares(values: Vec<i32>) -> i32 {
        todo!()
    }
}`,solution:String.raw`macro_rules! square {
    ($value:expr) => {
        $value * $value
    };
}

impl Solution {
    pub fn sum_squares(values: Vec<i32>) -> i32 {
        values.iter().map(|value| square!(*value)).sum()
    }
}`,tests:[{args:[[1,2,3]],expected:14},{args:[[]],expected:0},{args:[[-2,3]],expected:13}]}),u({language:"rust",id:"rsm-swap-pairs",title:"Swap adjacent pairs",statement:"Swap values in adjacent pairs, starting at index 0. If the list has an odd length, leave the final value in place.",difficulty:"Easy",functionName:"swapPairs",params:[{name:"values",type:"integer[]"}],returns:{type:"integer[]"},tags:["Rust","Slices","In place"],examples:[{input:"values = [1, 2, 3, 4]",output:"[2, 1, 4, 3]"}],hints:["Walk with an index that jumps by two.","Vec::swap exchanges two positions in place."],starter:`impl Solution {
    pub fn swap_pairs(values: Vec<i32>) -> Vec<i32> {
        todo!()
    }
}`,solution:String.raw`impl Solution {
    pub fn swap_pairs(mut values: Vec<i32>) -> Vec<i32> {
        let mut index = 0;
        while index + 1 < values.len() {
            values.swap(index, index + 1);
            index += 2;
        }
        values
    }
}`,tests:[{args:[[1,2,3,4]],expected:[2,1,4,3]},{args:[[1]],expected:[1]},{args:[[]],expected:[]}]}),u({language:"rust",id:"rsm-unchecked-read",title:"Unchecked read with a proof",statement:"Return the value at index in values, using a raw-pointer read or get_unchecked inside one unsafe block. Every in-range index must work, and index 0 of an empty list returns 0. Reject any out-of-range index with 0 so the wrapper is safe for every caller.",difficulty:"Medium",functionName:"readUnchecked",params:[{name:"values",type:"integer[]"},{name:"index",type:"integer"}],returns:{type:"integer"},tags:["Rust","Unsafe","Slices"],examples:[{input:"values = [10, 20, 30], index = 1",output:"20"}],hints:["Check `index < values.len()` before the unsafe block.","Use `*values.get_unchecked(index)` and write the safety comment above it."],starter:`impl Solution {
    pub fn read_unchecked(values: Vec<i32>, index: i32) -> i32 {
        todo!()
    }
}`,solution:String.raw`impl Solution {
    pub fn read_unchecked(values: Vec<i32>, index: i32) -> i32 {
        if index < 0 {
            return 0;
        }
        let index = index as usize;
        if index >= values.len() {
            return 0;
        }
        // SAFETY: the checks above prove index < values.len().
        unsafe { *values.get_unchecked(index) }
    }
}`,tests:[{args:[[10,20,30],1],expected:20},{args:[[7],0],expected:7},{args:[[1,2],2],expected:0},{args:[[1,2],-1],expected:0},{args:[[],0],expected:0}]}),u({language:"rust",id:"rsm-pair-sum",title:"Pair sum in a sorted list",statement:"Return the indices of two values that add up to the target, using a single pass from both ends. Return an empty list when no pair exists. Use [left, right] with left < right.",difficulty:"Medium",functionName:"pairSum",params:[{name:"numbers",type:"integer[]"},{name:"target",type:"integer"}],returns:{type:"integer[]"},tags:["Rust","Two pointers","Performance"],examples:[{input:"numbers = [2, 7, 11, 15], target = 9",output:"[0, 1]"}],hints:["Start one index at each end.","Move the left index when the sum is too small; move the right index when it is too large."],starter:`impl Solution {
    pub fn pair_sum(numbers: Vec<i32>, target: i32) -> Vec<i32> {
        todo!()
    }
}`,solution:String.raw`impl Solution {
    pub fn pair_sum(numbers: Vec<i32>, target: i32) -> Vec<i32> {
        let mut left = 0;
        let mut right = numbers.len().saturating_sub(1);
        while left < right {
            let sum = numbers[left] + numbers[right];
            if sum == target {
                return vec![left as i32, right as i32];
            }
            if sum < target {
                left += 1;
            } else {
                right -= 1;
            }
        }
        Vec::new()
    }
}`,tests:[{args:[[2,7,11,15],9],expected:[0,1]},{args:[[1,2],3],expected:[0,1]},{args:[[1,2],10],expected:[]}]}),u({language:"rust",id:"rsm-order-total",title:"Order total with a newtype mindset",statement:'Each order line is "name:quantity:unit_cents". Sum quantity times unit price for every valid line. A line is invalid when a field is missing, a number does not parse, or either number is negative.',difficulty:"Medium",functionName:"orderTotal",params:[{name:"lines",type:"string[]"}],returns:{type:"integer"},tags:["Rust","Architecture","Parse don't validate"],examples:[{input:'lines = ["widget:3:250", "gadget:1:999"]',output:"1749"}],hints:["Give Order a parse constructor that returns Option<Order>.","Once an Order exists, its total cannot be negative."],starter:`impl Solution {
    pub fn order_total(lines: Vec<String>) -> i32 {
        todo!()
    }
}`,solution:String.raw`struct Order {
    quantity: i32,
    unit_cents: i32,
}

impl Order {
    fn parse(line: &str) -> Option<Order> {
        let mut parts = line.split(':');
        let _name = parts.next()?;
        let quantity = parts.next()?.parse().ok()?;
        let unit_cents = parts.next()?.parse().ok()?;
        if quantity < 0 || unit_cents < 0 {
            return None;
        }
        Some(Order { quantity, unit_cents })
    }

    fn total(&self) -> i32 {
        self.quantity * self.unit_cents
    }
}

impl Solution {
    pub fn order_total(lines: Vec<String>) -> i32 {
        lines
            .iter()
            .filter_map(|line| Order::parse(line))
            .map(|order| order.total())
            .sum()
    }
}`,tests:[{args:[["widget:3:250","gadget:1:999"]],expected:1749},{args:[["bad"]],expected:0},{args:[[]],expected:0},{args:[["x:2:100","y:-1:500"]],expected:200}]}),u({language:"rust",id:"rsm-evaluate",title:"Evaluate an arithmetic expression",statement:"Evaluate an expression containing non-negative integers, +, -, *, /, parentheses, and spaces. Division truncates toward zero. Return 0 for an empty expression. Multiplication and division bind tighter than addition and subtraction.",difficulty:"Hard",functionName:"evaluate",params:[{name:"expression",type:"string"}],returns:{type:"integer"},tags:["Rust","Capstone","Parser"],examples:[{input:'expression = "(3 + 4) * 2"',output:"14"}],hints:["Write one function per precedence level: expression, term, factor.","A factor is either a parenthesized expression or a number."],starter:`impl Solution {
    pub fn evaluate(expression: String) -> i32 {
        todo!()
    }
}`,solution:String.raw`impl Solution {
    pub fn evaluate(expression: String) -> i32 {
        fn skip(tokens: &[char], position: &mut usize) {
            while tokens.get(*position) == Some(&' ') {
                *position += 1;
            }
        }

        fn parse_expression(tokens: &[char], position: &mut usize) -> i32 {
            let mut value = parse_term(tokens, position);
            loop {
                skip(tokens, position);
                match tokens.get(*position) {
                    Some('+') => {
                        *position += 1;
                        value += parse_term(tokens, position);
                    }
                    Some('-') => {
                        *position += 1;
                        value -= parse_term(tokens, position);
                    }
                    _ => break,
                }
            }
            value
        }

        fn parse_term(tokens: &[char], position: &mut usize) -> i32 {
            let mut value = parse_factor(tokens, position);
            loop {
                skip(tokens, position);
                match tokens.get(*position) {
                    Some('*') => {
                        *position += 1;
                        value *= parse_factor(tokens, position);
                    }
                    Some('/') => {
                        *position += 1;
                        let divisor = parse_factor(tokens, position);
                        if divisor != 0 {
                            value /= divisor;
                        }
                    }
                    _ => break,
                }
            }
            value
        }

        fn parse_factor(tokens: &[char], position: &mut usize) -> i32 {
            skip(tokens, position);
            if tokens.get(*position) == Some(&'(') {
                *position += 1;
                let value = parse_expression(tokens, position);
                skip(tokens, position);
                if tokens.get(*position) == Some(&')') {
                    *position += 1;
                }
                return value;
            }
            let mut number = 0;
            let mut found = false;
            while let Some(character) = tokens.get(*position) {
                if let Some(digit) = character.to_digit(10) {
                    number = number * 10 + digit as i32;
                    *position += 1;
                    found = true;
                } else {
                    break;
                }
            }
            if found { number } else { 0 }
        }

        let tokens: Vec<char> = expression.chars().collect();
        let mut position = 0;
        parse_expression(&tokens, &mut position)
    }
}`,tests:[{args:["3 + 4 * 2"],expected:11},{args:["(3 + 4) * 2"],expected:14},{args:["10 / 2 - 3"],expected:2},{args:[""],expected:0}]}),u({language:"rust",id:"rsm-top-words",title:"Top words report",statement:'Normalize words by lowercasing and trimming non-alphanumeric characters from both ends. Return up to three "word:count" strings ordered by count descending, then word ascending.',difficulty:"Medium",functionName:"topWords",params:[{name:"text",type:"string"}],returns:{type:"string[]"},tags:["Rust","Capstone","HashMap","Strings"],examples:[{input:'text = "the cat and the dog"',output:'["the:2", "and:1", "cat:1"]'}],hints:["Trim with a character predicate before counting.","Sort by count descending, then word ascending, before taking three."],starter:`impl Solution {
    pub fn top_words(text: String) -> Vec<String> {
        todo!()
    }
}`,solution:String.raw`use std::collections::HashMap;

impl Solution {
    pub fn top_words(text: String) -> Vec<String> {
        let mut counts: HashMap<String, i32> = HashMap::new();
        for word in text.split_whitespace() {
            let clean = word
                .trim_matches(|character: char| !character.is_alphanumeric())
                .to_lowercase();
            if !clean.is_empty() {
                *counts.entry(clean).or_insert(0) += 1;
            }
        }
        let mut rows: Vec<(String, i32)> = counts.into_iter().collect();
        rows.sort_by(|left, right| right.1.cmp(&left.1).then(left.0.cmp(&right.0)));
        rows.into_iter()
            .take(3)
            .map(|(word, count)| format!("{}:{}", word, count))
            .collect()
    }
}`,tests:[{args:["the cat and the dog"],expected:["the:2","and:1","cat:1"]},{args:["Rust, rust!"],expected:["rust:2"]},{args:[""],expected:[]}]})];var d=(r,p,m,f,w,z,P)=>({title:r,task:p,starter:m,expected:f,hints:w,solution:z,loot:P}),y={"rsm-01-toolchain":d("Book Lab \xB7 First cargo run","Print the word cargo, then the value of 7 * 6, each on its own line.",`// Two lines: the word, then the product.
`,`cargo
42`,["println! writes one line.","Expressions inside {} are evaluated before printing."],`println!("cargo");
println!("{}", 7 * 6);`,"`cargo new` creates a package; `cargo run` builds it and runs the binary. The `target/` directory is disposable build output, which is why it belongs in `.gitignore`."),"rsm-02-bindings":d("Book Lab \xB7 Shadow, do not mutate","Start with width = 4. Shadow it with double its value, then print width * 5. The answer is 40.",`let width = 4;
// Shadow width with double its value, then print width * 5.
`,"40",["A second `let width` is a new binding that hides the first.","The old binding is still 4; the new one is 8."],`let width = 4;
let width = width * 2;
println!("{}", width * 5);`,'Shadowing is not mutation: it creates a new binding and may even change the type. `let spaces = "   "; let spaces = spaces.len();` is legal and often clearer than a second name.'),"rsm-03-functions":d("Book Lab \xB7 A function returns an expression","Define `fn triple(n: i32) -> i32` and print triple(7). The last expression is the return value.",`// Define triple, then print triple(7).
`,"21",["No semicolon after `n * 3`.","A function item can be declared inside main for this lab."],`fn triple(n: i32) -> i32 {
    n * 3
}
println!("{}", triple(7));`,"A block evaluates to its final expression when that expression has no trailing semicolon. Adding one turns the value into `()` and produces a type error."),"rsm-04-ownership":d("Book Lab \xB7 Move a String",'Create the String "Rust", move it into a second binding, and print the second binding. Do not clone.',`let first = String::from("Rust");
// Move first into second, then print second.
`,"Rust",["Assignment of a String moves ownership.","After the move, the first binding is no longer usable."],`let first = String::from("Rust");
let second = first;
println!("{}", second);`,"A move transfers the heap buffer and invalidates the source binding. The compiler rejects later use of `first`, which is how Rust prevents a double free without a garbage collector."),"rsm-05-borrowing":d("Book Lab \xB7 Mutate through a borrow","Start with total = 0. Use a mutable borrow to add 5, end the borrow, then print total. The answer is 5.",`let mut total = 0;
// Borrow total mutably, add 5, then print it.
`,"5",["`&mut total` borrows the binding, so the binding must be mutable.","Dereference the borrow with `*add += 5`."],`let mut total = 0;
{
    let add = &mut total;
    *add += 5;
}
println!("{}", total);`,"A mutable borrow is exclusive while it is live. Here the borrow ends after its last use (`*add += 5`), before `println!`; the braces merely make that scope explicit. The shared borrow inside printing is allowed because the mutable borrow is no longer live."),"rsm-06-structs":d("Book Lab \xB7 A Point with a method","Define `Point { x: i32, y: i32 }` with a `sum(&self) -> i32` method. Print the sum of (2, 3).",`// Define Point and its sum method, then print the sum of (2, 3).
`,"5",["`&self` borrows the point; the caller keeps ownership.","Inside the method, read self.x and self.y."],`struct Point {
    x: i32,
    y: i32,
}

impl Point {
    fn sum(&self) -> i32 {
        self.x + self.y
    }
}

let point = Point { x: 2, y: 3 };
println!("{}", point.sum());`,"Methods are ordinary functions whose first parameter is some form of `self`. `&self` reads, `&mut self` edits, and `self` consumes the value."),"rsm-07-enums":d("Book Lab \xB7 Match an enum","Define `enum Light { Red, Green }`. Match a Green value to print go and Red to print stop. Print the Green result.",`// Define Light, then match Light::Green.
`,"go",["A match must cover every variant.","Use `Light::Red => ...` and `Light::Green => ...`."],`enum Light {
    Red,
    Green,
}

let light = Light::Green;
match light {
    Light::Red => println!("stop"),
    Light::Green => println!("go"),
}`,"An enum value is exactly one variant. Matching forces you to handle each case, so adding a variant later turns every incomplete match into a compile error instead of a runtime surprise."),"rsm-08-patterns":d("Book Lab \xB7 Destructure a tuple",'Match the point (0, 5). Print "origin" for (0, 0), "on the axis" when either coordinate is 0, and "elsewhere" otherwise.',`let point = (0, 5);
// Match point and print the right label.
`,"on the axis",["Use `(0, 0)`, `(0, _)`, `(_, 0)`, and `_` arms.","The first matching arm wins."],`let point = (0, 5);
match point {
    (0, 0) => println!("origin"),
    (0, _) => println!("on the axis"),
    (_, 0) => println!("on the axis"),
    _ => println!("elsewhere"),
}`,'Tuple patterns bind or ignore each position. `_` means "any value, do not bind it", while a name binds the value for use in the arm.'),"rsm-09-modules":d("Book Lab \xB7 A public module function",'Define `mod text` with `pub fn shout(value: &str) -> String` that uppercases its input. Print text::shout("rust").',`// Define the module and print the shouted word.
`,"RUST",["Only items marked `pub` are visible outside the module.","`to_uppercase` returns a new String."],`mod text {
    pub fn shout(value: &str) -> String {
        value.to_uppercase()
    }
}

println!("{}", text::shout("rust"));`,"A module is both a namespace and a privacy boundary. `pub` is a deliberate export decision, not a formality: everything else stays free to change."),"rsm-10-collections":d("Book Lab \xB7 Count with a HashMap",'Count the words ["go", "stop", "go"] in a HashMap and print go=2.',`use std::collections::HashMap;
let words = ["go", "stop", "go"];
// Count the words, then print go=<count>.
`,"go=2",["`entry(word).or_insert(0)` returns a mutable slot.","Increment through the mutable reference with `*`."],`use std::collections::HashMap;
let words = ["go", "stop", "go"];
let mut counts = HashMap::new();
for word in words {
    *counts.entry(word).or_insert(0) += 1;
}
println!("go={}", counts["go"]);`,'The entry API answers "give me the value for this key, inserting a default if it is absent" in one lookup. It is the idiomatic counting loop in Rust.'),"rsm-11-iterators":d("Book Lab \xB7 Fuse a pipeline","Sum the squares of 1 through 4 using map and sum. Print 30.",`// Build the pipeline and print the total.
`,"30",["`(1..=4)` is an inclusive range iterator.","`map(|n| n * n).sum::<i32>()` consumes the pipeline."],`let total: i32 = (1..=4).map(|n| n * n).sum();
println!("{}", total);`,"Adapters such as `map` are lazy. Nothing runs until a consumer such as `sum` asks for values, which lets the compiler fuse the whole pipeline into one loop."),"rsm-12-closures":d("Book Lab \xB7 Capture a factor","Capture factor = 3 in a closure, scale each value in [1, 2, 3], and print the vector [3, 6, 9].",`let factor = 3;
// Build a closure that multiplies by factor, then print the scaled values.
`,"[3, 6, 9]",["`let scale = |n: i32| n * factor;` borrows factor.","Use `{:?}` to print a Vec with brackets."],`let factor = 3;
let scale = |n: i32| n * factor;
let values: Vec<i32> = vec![1, 2, 3].iter().map(|n| scale(*n)).collect();
println!("{:?}", values);`,"The closure captures `factor` by shared reference because it only reads it. The compiler infers the smallest capture that satisfies the body, then checks it against `Fn`, `FnMut`, or `FnOnce`."),"rsm-13-traits":d("Book Lab \xB7 Share a trait","Define a trait Area with `fn area(&self) -> i32`, implement it for `Square { side: i32 }`, and print the area of side 4.",`// Define Area, implement it for Square, then print the area.
`,"16",["The method takes `&self`.","`self.side * self.side` is the area."],`trait Area {
    fn area(&self) -> i32;
}

struct Square {
    side: i32,
}

impl Area for Square {
    fn area(&self) -> i32 {
        self.side * self.side
    }
}

let square = Square { side: 4 };
println!("{}", square.area());`,"A trait names behaviour, and an impl supplies it. The caller depends on the capability (`Area`), not on the concrete type, which is the seam that makes code testable and extensible."),"rsm-14-generics":d("Book Lab \xB7 Write a generic largest","Write `fn largest<T: PartialOrd + Copy>(values: &[T]) -> T` and print the largest of [4, 9, 2].",`// Define largest, then print largest(&[4, 9, 2]).
`,"9",["Start with `values[0]`, then compare each remaining value.","The bounds allow `>` and copying values out of the slice."],`fn largest<T: PartialOrd + Copy>(values: &[T]) -> T {
    let mut best = values[0];
    for &value in values {
        if value > best {
            best = value;
        }
    }
    best
}

println!("{}", largest(&[4, 9, 2]));`,"Generic bounds describe exactly what the body needs. `PartialOrd + Copy` is the smallest contract that lets this function compare and return a value; asking for more would make it less reusable."),"rsm-15-lifetimes":d("Book Lab \xB7 Return a borrow","Write `fn first_word<'a>(text: &'a str) -> &'a str` and print the first word of \"borrow the value\".",`// Define first_word, then print its result.
`,"borrow",["`split_whitespace().next()` returns an Option<&str>.",'Use `unwrap_or("")` for the empty case.'],`fn first_word<'a>(text: &'a str) -> &'a str {
    text.split_whitespace().next().unwrap_or("")
}

let sentence = "borrow the value";
println!("{}", first_word(sentence));`,"The lifetime parameter does not lengthen anything. It records that the returned reference is tied to the input, so the compiler can reject a caller that keeps the word longer than the sentence."),"rsm-16-errors":d("Book Lab \xB7 Match a Result",'Parse the text "42" as an i32 and match the Result: print the number on Ok, or "invalid" on Err.',`let text = "42";
// Match text.parse::<i32>() and print the result.
`,"42",["`parse` returns `Result<i32, ParseIntError>`.","Use `Ok(value)` and `Err(_)` arms."],`let text = "42";
match text.parse::<i32>() {
    Ok(value) => println!("{}", value),
    Err(_) => println!("invalid"),
}`,"A `Result` is an ordinary enum, so `match` is a complete error strategy. `unwrap` is a decision to panic; `match`, `?`, and `unwrap_or` are the other three decisions you should make deliberately."),"rsm-17-smart-pointers":d("Book Lab \xB7 Share with Rc",'Wrap "shared" in an Rc, clone the Rc, then print Rc::strong_count. The answer is 2.',`use std::rc::Rc;
// Create an Rc, clone it, then print the strong count.
`,"2",["`Rc::clone(&label)` increments the count.","`Rc::strong_count(&label)` reads it."],`use std::rc::Rc;
let label = Rc::new("shared");
let another = Rc::clone(&label);
println!("{}", Rc::strong_count(&label));
let _ = another;`,"`Rc` shares immutable ownership on one thread and drops the value when the last handle goes away. It is not atomic, so it cannot cross a thread boundary; that job belongs to `Arc`."),"rsm-18-testing":d("Book Lab \xB7 Make an assertion",'Write `fn add(a: i32, b: i32) -> i32`, assert that add(2, 2) is 4, then print "1 test passed".',`// Define add, assert one case, then print the result line.
`,"1 test passed",["`assert_eq!(expected, actual)` panics on a mismatch.","A passing assertion prints nothing."],`fn add(a: i32, b: i32) -> i32 {
    a + b
}

assert_eq!(4, add(2, 2));
println!("1 test passed");`,"A test is a claim that can fail. If an assertion cannot fail, it is decoration; if it fails for the right reason, it is a specification you can refactor against."),"rsm-19-crates":d("Book Lab \xB7 Read a version",'Split "1.4.2" on dots and print major.minor as 1.4.',`let version = "1.4.2";
// Split the version and print the first two parts joined by a dot.
`,"1.4",["`split('.')` yields string slices.","Collect them or use `next()` twice."],`let version = "1.4.2";
let parts: Vec<&str> = version.split('.').collect();
println!("{}.{}", parts[0], parts[1]);`,"A crate version is semver: major, minor, patch. Cargo uses the same three numbers to decide which dependency versions are compatible with your manifest."),"rsm-20-io":d("Book Lab \xB7 Count real lines","Treat the text as file contents. Count the non-empty lines and print lines=2.",`let text = "one two\\n\\nthree\\n";
// Count non-empty lines and print lines=<count>.
`,"lines=2",["`lines()` splits on newlines.","Reject lines that are empty after `trim()`."],`let text = "one two\\n\\nthree\\n";
let count = text.lines().filter(|line| !line.trim().is_empty()).count();
println!("lines={}", count);`,"File processing is line processing at scale. Strip, reject blanks, then shape the data; the source of the lines should not leak into the rules that interpret them."),"rsm-21-cli":d("Book Lab \xB7 Read a flag",'Given args = ["--name", "Ada", "--verbose"], read the value after --name and print name=Ada verbose=true.',`let args = ["--name", "Ada", "--verbose"];
// Read the flag and its value, then print the summary.
`,"name=Ada verbose=true",["Walk the arguments with an index.","The value after --name is args[i + 1]."],`let args = ["--name", "Ada", "--verbose"];
let mut name = "world";
let mut verbose = false;
let mut index = 0;
while index < args.len() {
    match args[index] {
        "--name" => {
            if let Some(value) = args.get(index + 1) {
                name = value;
                index += 1;
            }
        }
        "--verbose" => verbose = true,
        _ => {}
    }
    index += 1;
}
println!("name={} verbose={}", name, verbose);`,"Parse the command line once at the edge and pass ordinary typed values inward. The core of the program should not know that `ARGV` exists."),"rsm-22-threads":d("Book Lab \xB7 Scoped threads","Use scoped threads to sum the two halves of [1, 2, 3, 4], then print the total 10.",`let values = vec![1, 2, 3, 4];
// Split the slice, sum each half in a thread, then print the total.
`,"10",["`values.split_at(values.len() / 2)` gives two slices.","`std::thread::scope` lets threads borrow the slices."],`let values = vec![1, 2, 3, 4];
let mid = values.len() / 2;
let (left, right) = values.split_at(mid);
let total = std::thread::scope(|scope| {
    let a = scope.spawn(|| left.iter().sum::<i32>());
    let b = scope.spawn(|| right.iter().sum::<i32>());
    a.join().unwrap() + b.join().unwrap()
});
println!("{}", total);`,"Scoped threads may borrow data because the scope guarantees every thread is joined before it returns. That removes the `Arc` boilerplate for fork-join work without weakening the safety guarantee."),"rsm-23-send-sync":d("Book Lab \xB7 Share a counter","Share a Mutex<i32> behind an Arc, increment it in two scoped threads, and print 2.",`use std::sync::{Arc, Mutex};
// Share the counter, increment it twice, then print it.
`,"2",["`Arc::clone(&counter)` is the handle each thread owns.","Lock, then increment through the guard."],`use std::sync::{Arc, Mutex};
let counter = Arc::new(Mutex::new(0));
std::thread::scope(|scope| {
    for _ in 0..2 {
        let counter = Arc::clone(&counter);
        scope.spawn(move || {
            *counter.lock().unwrap() += 1;
        });
    }
});
println!("{}", *counter.lock().unwrap());`,"`Arc` supplies shared ownership across threads; `Mutex` supplies exclusive access to the value. Together they turn a data race into a lock, and the type system makes the pairing mandatory."),"rsm-24-async":d("Book Lab \xB7 Model a retry policy","A retry starts at 100 ms and doubles. Sum the first three delays and print 700. This is the policy an async retry loop would await.",`// Compute 100 + 200 + 400 without sleep.
`,"700",["Keep a delay and a total.","Double the delay after each step."],`let mut delay = 100;
let mut total = 0;
for _ in 0..3 {
    total += delay;
    delay *= 2;
}
println!("{}", total);`,"Async changes how you wait, not what the policy is. Keeping the backoff calculation pure makes it testable without a runtime, a timer, or a network."),"rsm-25-macros":d("Book Lab \xB7 Write a macro","Define `macro_rules! square` so `square!(7)` expands to 7 * 7, then print the result.",`// Define square!, then print square!(7).
`,"49",["A macro arm is `($value:expr) => { ... };`.","Wrap the expansion in braces so it behaves as one expression."],`macro_rules! square {
    ($value:expr) => {
        $value * $value
    };
}
println!("{}", square!(7));`,"A declarative macro matches tokens and expands to code before type checking. `expr` fragments arrive as a single syntax tree, which prevents `square!(1 + 2)` from splitting at the plus."),"rsm-26-unsafe":d("Book Lab \xB7 One justified unsafe block","Create the value 5, take a raw pointer to it, and read through the pointer inside one unsafe block. Print 5.",`let value = 5;
// Take a raw pointer, then read it inside unsafe.
`,"5",["`&value as *const i32` creates the pointer.","Dereferencing a raw pointer requires `unsafe`."],`let value = 5;
let pointer = &value as *const i32;
unsafe {
    println!("{}", *pointer);
}`,"`unsafe` does not turn off the borrow checker; it grants five specific powers, including dereferencing raw pointers. The safety argument is yours to write down: here the pointer points at a live local."),"rsm-27-performance":d("Book Lab \xB7 Two pointers",'In the sorted list [2, 7, 11, 15], find two positions that sum to 9. Print "0 1".',`let numbers = [2, 7, 11, 15];
let target = 9;
// Walk from both ends and print the two indices.
`,"0 1",["Start left at 0 and right at len - 1.","If the sum is too small, move left; if too large, move right."],`let numbers = [2, 7, 11, 15];
let target = 9;
let (mut left, mut right) = (0, numbers.len() - 1);
while left < right {
    let sum = numbers[left] + numbers[right];
    if sum == target {
        println!("{} {}", left, right);
        break;
    }
    if sum < target {
        left += 1;
    } else {
        right -= 1;
    }
}`,"The two-pointer scan is O(n) because each step removes one candidate permanently. The sorted order is the invariant that makes the removal safe."),"rsm-28-architecture":d("Book Lab \xB7 A newtype","Define `struct Meters(i32)` with `fn to_feet(&self) -> i32` returning metres * 3. Print the feet for 2 metres. The answer is 6.",`// Define Meters with to_feet, then print the result for 2.
`,"6",["A tuple struct is constructed as `Meters(2)`.","Read the field with `self.0`."],`struct Meters(i32);

impl Meters {
    fn to_feet(&self) -> i32 {
        self.0 * 3
    }
}

let distance = Meters(2);
println!("{}", distance.to_feet());`,"A newtype costs nothing at runtime and prevents unit mix-ups at compile time. `Meters(2)` and `Feet(6)` are different types even though both wrap an i32."),"rsm-29-capstone-parser":d("Book Lab \xB7 Sum the tokens",'Split "12 + 30" into tokens, keep the integers, and sum them. Print 42.',`let expression = "12 + 30";
// Split, parse the numbers, and print the sum.
`,"42",["`filter_map` keeps only successful parses.","`sum::<i32>()` consumes the iterator."],`let expression = "12 + 30";
let total: i32 = expression
    .split_whitespace()
    .filter_map(|token| token.parse::<i32>().ok())
    .sum();
println!("{}", total);`,"A tokenizer turns text into a stream of meaningful pieces. Once the pieces are typed, the evaluator no longer has to think about whitespace or characters."),"rsm-30-capstone-tool":d("Book Lab \xB7 Top word",'Count the words in "the cat the dog the" and print the most frequent word as the:3.',`use std::collections::HashMap;
let text = "the cat the dog the";
// Count the words and print the most frequent one as word:count.
`,"the:3",["Count with the entry API.","Iterate the map to find the largest count."],`use std::collections::HashMap;
let text = "the cat the dog the";
let mut counts = HashMap::new();
for word in text.split_whitespace() {
    *counts.entry(word).or_insert(0) += 1;
}
let mut best = ("", 0);
for (word, count) in counts {
    if count > best.1 {
        best = (word, count);
    }
}
println!("{}:{}", best.0, best.1);`,"A useful CLI is a pipeline: input, normalize, aggregate, order, print. Every stage is a pure function you can test without a terminal, which is exactly how the capstone is structured.")};var I=[...k,...S,..._,...T,...R,...A],q=[...M,...C],F=new Set(I.map(r=>r.id)),E=Object.keys(y).filter(r=>!F.has(r));if(E.length)throw new Error(`Rust Mastery has Book Labs without a tutorial: ${E.join(", ")}`);var B=I.map(r=>{let p=y[r.id];if(!p)throw new Error(`Rust Mastery tutorial ${r.id} has no Book Lab.`);let m=[...r.sections],f=m.findIndex(w=>w?.type==="callout"&&w.title==="80-minute mission");if(f<0)throw new Error(`Rust Mastery tutorial ${r.id} has no "80-minute mission" section to place its lab before.`);return m.splice(f,0,{type:"lab",...p}),{...r,sections:m}}),de=v({id:"rust-mastery-path",title:"Rust Mastery: 40 hours to fearless",description:"A complete 40-hour Rust course: 30 eighty-minute missions from the first cargo new to a recursive-descent parser and a production-shaped CLI. Every mission pairs the mental model with the exact compiler error that tests it, an editable Book Lab, free-recall practice, a runnable checkpoint, and a graded problem. Original explanations and exercises throughout.",problems:q,tutorials:B,paths:[{id:"rust-mastery",title:"Rust Mastery",summary:"Thirty missions that make ownership, lifetimes, traits, concurrency, and unsafe code feel inevitable instead of mysterious. Built around the compiler as a collaborator, with a lab, a retrieval card, and a graded problem in every mission.",language:"rust",level:"beginner",stages:[{title:"Stage 1 \xB7 The compiler as a collaborator",summary:"Toolchain, bindings, functions, ownership, borrowing, structs, enums, patterns, and modules. Nine missions, 12 hours.",tutorials:["rsm-01-toolchain","rsm-02-bindings","rsm-03-functions","rsm-04-ownership","rsm-05-borrowing","rsm-06-structs","rsm-07-enums","rsm-08-patterns","rsm-09-modules"],problems:["rsm-greet","rsm-duration-format","rsm-collatz","rsm-unique-words","rsm-common-prefix","rsm-bank-balance","rsm-rpn","rsm-fizzbuzz","rsm-slugify"]},{title:"Stage 2 \xB7 Data and abstraction",summary:"Collections, iterators, closures, traits, generics, lifetimes, errors, smart pointers, and tests. Nine missions, 12 hours.",tutorials:["rsm-10-collections","rsm-11-iterators","rsm-12-closures","rsm-13-traits","rsm-14-generics","rsm-15-lifetimes","rsm-16-errors","rsm-17-smart-pointers","rsm-18-testing"],problems:["rsm-top-k","rsm-chunk-sums","rsm-discount-total","rsm-shape-areas","rsm-min-max","rsm-first-word","rsm-parse-total","rsm-boxed-sum","rsm-median"]},{title:"Stage 3 \xB7 Systems and engineering",summary:"Crates, files and I/O, command-line tools, threads, Send and Sync, and async. Six missions, 8 hours.",tutorials:["rsm-19-crates","rsm-20-io","rsm-21-cli","rsm-22-threads","rsm-23-send-sync","rsm-24-async"],problems:["rsm-version-compare","rsm-log-counts","rsm-flags","rsm-threaded-total","rsm-shared-total","rsm-async-sum"]},{title:"Stage 4 \xB7 Mastery and capstone",summary:"Macros, unsafe code and FFI, performance, API design, a parser capstone, and a complete CLI capstone. Six missions, 8 hours.",tutorials:["rsm-25-macros","rsm-26-unsafe","rsm-27-performance","rsm-28-architecture","rsm-29-capstone-parser","rsm-30-capstone-tool"],problems:["rsm-sum-squares","rsm-unchecked-read","rsm-pair-sum","rsm-order-total","rsm-evaluate","rsm-top-words"]}]}]});export{de as a};
