import{g as s}from"./route-chunk-E6BRWUD7.js";import{b as A}from"./route-chunk-UFNJ6HEC.js";var e=r=>({type:"prose",text:r}),a=(r,i="",f={})=>({type:"code",language:"rust",code:r,caption:i,...f}),o=(r,i="")=>a(r,i,{runnable:!1,label:"Does not compile"}),S=(r,i="")=>a(r,i,{runnable:!1,label:"Shell"}),v=(r,i,f="",g="")=>({type:"code",language:r,code:i,caption:f,runnable:!1,...g?{label:g}:{}}),n=(r,i,f="tip")=>({type:"callout",title:r,text:i,tone:f}),t=(r,i,f,g)=>({type:"quiz",question:r,options:i,answer:f,explain:g}),l=(r,i,f="Say the rule in one sentence, then trace one tiny example by hand before revealing the answer.")=>({type:"retrieval",prompt:r,answer:i,hint:f}),C=r=>String(r).replace(/[&<>]/g,i=>({"&":"&amp;","<":"&lt;",">":"&gt;"})[i]),U=r=>C(r).replace(/`([^`]+)`/g,"<code>$1</code>"),c=(r,i="Practice ladder")=>({type:"callout",tone:"note",title:i,html:"<ol>"+r.map(f=>`<li>${U(f)}</li>`).join("")+"</ol>"}),h=(r,i="90-minute seminar")=>({type:"callout",tone:"note",title:i,html:"<ol>"+r.map(f=>`<li>${C(f)}</li>`).join("")+"</ol>"}),u=(r,i="")=>({type:"callout",tone:"note",title:"Book map",text:`Covers The Rust Programming Language, ${r}.${i?" "+i:""} Every explanation and exercise here is original; the Book and the standard library docs are the authority on compiler behaviour.`});function b(r){if(typeof r!="string"||!r.includes("\\n"))return r;let i="",f=!1,g=!1;for(let m=0;m<r.length;m+=1){let y=r[m];y==='"'&&!g&&(f=!f);let k=r[m-1]==="'"&&r[m+2]==="'";if(!f&&!k&&y==="\\"&&r[m+1]==="n"){i+=`
`,m+=1,g=!1;continue}i+=y,g=y==="\\"&&!g}return i}var d=(r,i,f,g,m,y,k)=>({type:"lab",title:r,task:i,language:"rust",starter:b(f),expected:b(g),hints:m,solution:b(y),loot:k}),p=(r,i,f,g,m)=>({language:"rust",prompt:r,starter:b(i),expect:typeof f=="string"?{kind:"output",value:b(f)}:f,hints:g,solution:b(m)});var I=[{id:"rsd-01-cargo",title:"Seminar 01 \xB7 Cargo is a laboratory, not a checkbox",summary:"Turn the toolchain into an instrument: understand every directory cargo creates, every profile it selects, and every command that can answer a question faster.",level:"beginner",minutes:110,language:"rust",tags:["Rust","Cargo","Toolchain","Diagnostics","Profiles"],objectives:["Explain what cargo new, check, build, run, test, tree, clippy, and fmt each produce.","Read Cargo.toml as a set of targets, dependencies, features, and profiles rather than boilerplate.","Choose debug or release behaviour deliberately and explain what target/ and Cargo.lock are for."],sections:[e("Cargo is often introduced as the thing that runs your program, which is like introducing a laboratory as the thing that has a door. Cargo is a build planner, dependency resolver, test runner, linter driver, documentation builder, and packaging tool. Each command answers a different question, and the first productivity win in Rust is knowing which question you are asking. `cargo check` asks whether the code type-checks and satisfies the borrow checker. `cargo build` asks for an executable. `cargo run` asks for an executable and then executes it. `cargo test` asks for a test harness and runs it. Learning the distinction turns a slow, anxious edit loop into a sequence of small, cheap experiments."),e("The toolchain has three layers. `rustup` installs and selects toolchains such as stable, beta, and nightly. `rustc` compiles one crate and knows nothing about package dependency graphs. `cargo` reads the manifest, resolves the graph, invokes rustc in the right order, and caches the result. You will almost always call cargo, but the error messages you read still come from rustc. `cargo --version`, `rustc --version`, and `rustup show` answer three different questions; keep them distinct when something behaves unexpectedly."),S(`rustup show
cargo --version
cargo new --bin deep_lab
cd deep_lab
cargo run
cargo check
cargo test
cargo clippy --all-targets -- -D warnings
cargo fmt --check`,"`cargo new` creates a binary package by default; `--lib` creates a library. Arguments after `--` go to your program or to the tool being driven, not to cargo. `--all-targets` makes clippy inspect tests and examples too."),e("A new package has four things worth naming. `Cargo.toml` is the manifest: package metadata, dependencies, build targets, features, and profile overrides. `src/main.rs` is the default binary target; `src/lib.rs` is the default library target. `Cargo.lock` records the exact resolved versions and checksums of every dependency, including transitive ones. `target/` is disposable build output and incremental cache. Commit the manifest and, for binaries, the lockfile; ignore `target/`. A library generally does not commit its lockfile because downstream applications resolve their own graph."),e("The manifest is declarative, but it is not magic. A target is a compilation unit with a source path and a kind: binary, library, example, test, or benchmark. The package name produces a crate name with hyphens replaced by underscores in code. The edition selects a language edition such as 2021 or 2024, not a compiler version. Dependencies can be optional and can enable features, which means the same crate can compile different code for different consumers. Profiles override optimization, debug information, panic strategy, and overflow checks without changing source code."),a(String.raw`fn main() {
    let package = "deep_lab";
    let edition = 2024;
    println!("{package} compiles under edition {edition}");
}`,"A binary target starts at a main function. The package name and edition are manifest facts, not values the compiler guesses."),a(String.raw`fn main() {
    let arguments: Vec<String> = std::env::args().skip(1).collect();
    println!("{} argument(s)", arguments.len());
    for argument in arguments {
        println!("- {argument}");
    }
}`,"Arguments after `cargo run --` arrive in std::env::args. The program owns its command-line contract; cargo only forwards the values."),e("The fastest question is usually `cargo check`. It runs the front end, name resolution, type checking, and the borrow checker, then emits metadata without LLVM code generation. `cargo build` adds code generation and linking. `cargo run` builds a debug binary and executes it. `cargo test` builds a separate test harness and runs every test target. `cargo tree` answers which versions of a dependency were selected and why. `cargo metadata` emits the resolved graph as JSON for tooling. `cargo doc --open` builds documentation from doc comments and opens it. `cargo clean` deletes `target/`; it is a cache reset, never a source operation."),S(`cargo tree -e features
cargo tree -i serde
cargo metadata --no-deps --format-version 1
cargo doc --open
cargo clean`,"`cargo tree -i` inverts the graph: it shows who depends on a crate. `cargo metadata` is the machine-readable view used by editors and build tools."),n("Under the hood: profiles and the build cache","The dev profile uses opt-level 0, debug assertions, overflow checks, and incremental compilation. The release profile uses opt-level 3, disables debug assertions and overflow checks by default, and turns off incremental compilation. Cargo keys cached artifacts by the compiler version, target triple, profile, features, and source fingerprints. Changing a feature or profile can therefore rebuild dependencies you thought were already built. `target/` can grow to gigabytes because it stores every profile and target; deleting it costs time, not correctness. The lockfile is a resolution record, not a build cache.","note"),n("From another language: what cargo replaces","In JavaScript, npm installs packages and a separate bundler or runtime runs the code; in Python, pip installs and the interpreter runs; in Go, the go command already combines modules, build, test, and formatting. Cargo is closest to Go\u2019s toolchain plus a declarative manifest and a lockfile, with rustc as the compiler underneath. The important difference is that Cargo does not hide the compiler: diagnostics, profiles, and target selection are first-class parts of the workflow. A Rust build error is data from a tool you are allowed to learn, not a failure of the package manager.","note"),o(String.raw`fn double(value: i32) -> i32 {
    value * 2;
}

fn main() {
    println!("{}", double(4));
}`,"E0308: mismatched types. The function promises i32, but the trailing semicolon makes the block produce (). The help line points at the semicolon, which is the actual bug."),e("Read diagnostics in layers. The first line gives the error class and, when available, a stable code such as E0308. The source span shows the smallest region the compiler can blame. The message states expected and found. The notes explain the chain of reasoning, and the help suggests a repair. Do not start at the bottom of a long diagnostic; start with the first error and the first span. Later errors are often consequences of the first unresolved type. `cargo check --message-format short` is useful when you want a compact list; the full render is better while learning."),e('A workspace is a Cargo.toml whose members are other packages. It gives one lockfile, one target directory, and one dependency resolution across related crates. `[workspace] members = ["core", "cli", "server"]` is enough to start. Shared dependencies and profile settings can live at the workspace root with `workspace = true` in member manifests. Workspaces matter because they make the boundary between crates explicit: a library can be tested independently, a binary can depend on it, and integration tests can live at the edge.'),t("Which command checks types and borrows without producing an executable?",["cargo run","cargo check","cargo build --release","cargo clean"],1,"cargo check stops before LLVM code generation, so it answers correctness questions much faster."),t("What is Cargo.lock for?",["Storing compiler flags","Recording exact resolved dependency versions","Caching test output","Listing source files"],1,"The lockfile pins the resolved graph so a binary build is reproducible across machines."),t("What does a profile override change?",["The package name","Compiler optimization and runtime checks","The crate\u2019s public API","The edition syntax"],1,"Profiles select optimization, debug info, panic strategy, and overflow checks without editing source."),l("You changed a function signature and want to find every broken caller in under a second. Which command do you run, what does it skip, and why is that safe?","Run `cargo check`. It type-checks and borrow-checks the whole graph but skips LLVM code generation and linking, so it finds signature mismatches without paying for a binary. It is safe because a type error is independent of machine code; if check passes, the same source can proceed to build.","Think about which stage of compilation produces a type error versus a binary."),c(["Create a package, run it, then run check without changing anything. Compare the output and the files under target/.","Add a second binary at src/bin/tool.rs and run it with cargo run --bin tool.","Break a return type on purpose, run cargo check, and identify the first span, the expected type, and the help line before fixing it.","Run cargo tree and find one transitive dependency; then invert the tree for that dependency."]),d("Book Lab \xB7 First cargo run","Print the word cargo, then the value of 7 * 6, each on its own line.",`// Two lines: the word, then the product.
`,`cargo
42`,["println! writes one line at a time.","Expressions inside braces are evaluated before printing."],`println!("cargo");
println!("{}", 7 * 6);`,"A package is a manifest plus one or more targets. The binary target is the one with a main function; cargo builds it and target/ holds the disposable result."),h(["Minutes 0-15: create the package, run it, and inspect Cargo.toml, Cargo.lock, src/main.rs, and target/.","Minutes 15-35: run check, build, test, clippy, and fmt. Write one sentence for what each command did or did not produce.","Minutes 35-55: add a second binary target and a small library module; call the module from the binary.","Minutes 55-80: solve the build-summary problem. Decide how to count errors and warnings before writing the loop.","Minutes 80-100: answer the retrieval prompt from memory and explain why check is the edit-loop command."]),u("chapter 1 and appendix A","Appendix A covers installation, rustup, and the cargo workflow.")],checkpoint:p("Print the word Rust, then the value of 6 * 7, each on its own line.",`println!("Rust");
println!("{}", 6 + 7);`,`Rust
42`,["Each println! writes one line.","Multiplication uses * and binds tighter than addition."],`println!("Rust");
println!("{}", 6 * 7);`),problem:"rsd-01-cargo-pipeline"},{id:"rsd-02-values",title:"Seminar 02 \xB7 Values, functions, and the shape of memory",summary:"Choose widths and representations deliberately, write functions and control flow as expressions, and understand overflow, casts, constants, and layout instead of memorizing a type table.",level:"beginner",minutes:120,language:"rust",tags:["Rust","Types","Integers","Expressions","Memory"],objectives:["Choose integer, float, char, tuple, and array types from the domain rather than from default habit.","Write functions with explicit parameters and returns, and use for, while, loop, break, and continue deliberately.","Predict expression values, match guards, semicolon effects, casts, and each integer-overflow policy.","Explain const versus static and why struct layout is not field-order by default."],sections:[e("A type is a claim about the set of values a program may contain and the operations that make sense on them. Rust makes the claim explicit at boundaries and infers it locally. That is why `let x = 5` is comfortable while `let x: u8 = 300` is a compile error: inference is allowed to fill in a type, but it is not allowed to silently discard a value that does not fit. The practical skill is not memorizing widths; it is asking what values are legal, how much range the domain needs, and where a conversion could fail."),e("Scalars are integers, floats, booleans, and characters. Signed integers are `i8`, `i16`, `i32`, `i64`, and `i128`; unsigned integers use `u`. `isize` and `usize` have the target pointer width and are the natural types for indices, lengths, and capacities. `i32` is the default integer, `f64` the default float. A `char` is a Unicode scalar value, written with single quotes, and occupies four bytes. A string literal is a `&str`, a borrowed view of UTF-8 bytes, written with double quotes. The distinction between `char` and `&str` is the difference between one scalar value and a sequence of bytes that may encode many characters."),a(String.raw`fn main() {
    let count: u32 = 7;
    let temperature: f64 = 21.5;
    let ready = true;
    let letter = 'R';
    let name: &str = "Rust";

    println!("{count} {temperature} {ready} {letter} {name}");
    println!("char bytes: {}", std::mem::size_of::<char>());
    println!("string bytes: {}", name.len());
}`,"A char is one Unicode scalar value; a &str is UTF-8 text and len() counts bytes, not characters."),e("Compound values group other values. A tuple has a fixed length and may mix types; an array has a fixed length and one element type. Tuple fields are reached with `.0` or destructuring. Arrays are indexed with `values[i]`, which is bounds-checked, or `values.get(i)`, which returns an `Option`. The length of an array is part of its type, so `[i32; 3]` and `[i32; 4]` are different types. A `Vec<T>` is the growable alternative and owns a heap allocation."),a(String.raw`fn main() {
    let pair = (3, 7);
    let (left, right) = pair;
    let values = [10, 20, 30];
    let first = values[0];
    let missing = values.get(9);

    println!("{left} {right} {first}");
    println!("missing: {missing:?}");
}`,"A tuple mixes types; an array repeats one type. Indexing panics on a bad position, while get returns None."),e("Rust is expression-oriented. A block is an expression whose value is its final expression without a semicolon. `if`, `match`, and `loop` can produce values. A semicolon turns an expression into a statement whose value is `()`. This one rule explains a large class of type errors: a function that promises `i32` but ends with `value * 2;` is promising a value and producing unit. `return` is an expression of type `!`, the never type, which can coerce to any expected type."),a(String.raw`fn label(score: i32) -> &'static str {
    if score >= 90 {
        "A"
    } else if score >= 80 {
        "B"
    } else {
        "C"
    }
}

fn main() {
    let label = label(85);
    let doubled = {
        let value = 21;
        value * 2
    };
    println!("{label} {doubled}");
}`,"The if expression is the function\u2019s tail expression; the block is an expression too."),e("A function is a typed contract: parameters name the inputs, the return type names the output, and the body has to produce that output on every path that returns. A function with no return arrow returns `()`. An early `return` exits immediately; a tail expression without a semicolon supplies the final value. The never type `!` describes an expression that does not return at all, such as `panic!` or an infinite loop, which is why it can be used where any type is expected. Keep functions small enough that the contract and the body can be checked against each other in one screen."),a(String.raw`fn sum_even(values: &[i32]) -> i32 {
    let mut total = 0;
    for &value in values {
        if value % 2 != 0 {
            continue;
        }
        total += value;
    }
    total
}

fn first_negative(values: &[i32]) -> Option<i32> {
    for &value in values {
        if value < 0 {
            return Some(value);
        }
    }
    None
}

fn main() {
    let values = [3, -4, 8, -1];
    println!("{} {:?}", sum_even(&values), first_negative(&values));
}`,"The loop body updates a mutable local; the early return leaves the function the moment it finds a negative. A slice parameter borrows the caller\u2019s array instead of taking ownership."),e("`for` is the default loop when you are visiting a sequence, because it obtains the iterator and stops at the end without an index to get wrong. `while` repeats while a condition is true, and `loop` repeats until an explicit `break`; a `break` can carry a value out of a `loop`, which makes it useful for \u201Csearch until found.\u201D `continue` skips to the next iteration. Labels such as `'outer:` let an inner loop break the outer one, and they are clearer than a boolean flag. Prefer the loop that states the stopping condition most directly."),a(String.raw`fn main() {
    let mut countdown = 3;
    while countdown > 0 {
        println!("tick {countdown}");
        countdown -= 1;
    }

    let mut items = [10, 20, 30].into_iter();
    let found = loop {
        match items.next() {
            Some(value) if value >= 20 => break value,
            Some(_) => continue,
            None => break -1,
        }
    };
    println!("found {found}");

    let name = Some("rust");
    if let Some(name) = name {
        println!("if let {name}");
    }

    let Some(valid) = name.filter(|text| !text.is_empty()) else {
        println!("empty");
        return;
    };
    println!("let-else {valid}");
}`,"while checks a condition; loop breaks with a value; if let handles one case; let-else exits when the pattern does not match."),e("`match` is exhaustive: every possible shape of the scrutinee must be handled, and the compiler rejects a missing case rather than letting it become a runtime surprise. Patterns can destructure tuples, arrays, structs, and enums; guards add a condition with `if`; ranges and alternatives reduce repetition. A binding inside a pattern moves or borrows according to the value, so pattern syntax and ownership are the same subject. `if let` and `while let` are match expressions for the one-case-is-interesting situation, and `let-else` makes the unhappy path exit early instead of nesting the happy path."),a(String.raw`fn describe(value: Option<i32>) -> String {
    match value {
        Some(n) if n < 0 => format!("negative {n}"),
        Some(0) => String::from("zero"),
        Some(n) => format!("positive {n}"),
        None => String::from("missing"),
    }
}

fn main() {
    for value in [Some(-2), Some(0), Some(7), None] {
        println!("{}", describe(value));
    }
}`,"The guard narrows the first arm; the remaining arms cover every value Option can hold. The compiler checks that nothing was forgotten."),e("Numeric casts use `as` and are deliberately explicit. An integer-to-integer cast truncates the high bits, so `300u16 as u8` is 44. A float-to-integer cast truncates toward zero and saturates at the integer bounds in modern Rust; it does not panic. An integer-to-float cast can lose precision for large values. `as` is a low-level tool, not a validation function. When values come from outside the program, use `TryFrom` or an explicit range check before casting."),e("Overflow is a policy, not a single behaviour. In debug builds, runtime overflow panics. In release builds, it wraps by default. Const evaluation rejects an overflow it can see. The standard library offers `checked_add` (returns `Option`), `saturating_add` (clamps), `wrapping_add` (wraps), and `overflowing_add` (returns the value and a bool). Choosing one is a design decision: a counter may saturate, a hash may wrap, and untrusted input should usually be checked. Never rely on the profile to express your intent."),a(String.raw`fn main() {
    let max = u8::MAX;
    println!("{}", max.checked_add(1).unwrap_or(0));
    println!("{}", max.saturating_add(1));
    println!("{}", max.wrapping_add(1));
    println!("{:?}", 300u16 as u8);
}`,"The same overflow has four reasonable outcomes. Make the policy visible in the method name."),n("Under the hood: padding, niches, and size","A struct\u2019s default layout may reorder fields to reduce padding. `size_of::<T>()` includes that padding and can be larger than the sum of the fields. A `u8` followed by a `u64` needs alignment padding so the `u64` starts at an eight-byte boundary. `Option<&T>` can use the null pointer bit pattern as `None`, so it is pointer-sized; that unused pattern is called a niche. `repr(C)` fixes field order for FFI, but it can make the type larger. Do not infer layout from declaration order unless you asked for that guarantee.","note"),n("From another language: types as contracts","JavaScript has one number type, a double, and Python and Ruby integers grow without a machine width. Go has explicit widths and zero values; Rust also requires initialization before use. C lets you cast freely and leaves overflow undefined for signed integers; Rust defines the profile-dependent behaviour and gives you explicit checked operations. The friction of choosing a width is the point: it forces you to say what the domain can contain before the program runs.","note"),o(String.raw`fn main() {
    let count: i32 = "three";
    println!("{}", count);
}`,"E0308: mismatched types. Expected i32, found &str. Rust will not parse a string into an integer implicitly; use parse with an explicit target type."),t("What does a semicolon at the end of a block\u2019s final expression do?",["Returns the expression","Turns the block value into unit","Clones the value","Makes the expression public"],1,"The semicolon converts the expression to a statement, so the block evaluates to ()."),t("Which op is the right choice when an untrusted value must never overflow?",["wrapping_add","saturating_add","checked_add","Ordinary + in release"],2,"checked_add returns Option and forces the caller to handle the out-of-range case."),t("Why can Option<&T> be the same size as &T?",["Option stores a length","A null pointer is an unused reference pattern","References are always boxed","Option is a compiler keyword"],1,"The optimizer uses the invalid null pointer bit pattern as the None variant, a niche optimization."),t("What does a loop with a value-carrying break expression produce?",["Unit, always","The value supplied to break","The number of iterations","A panic"],1,"A loop is an expression; break value leaves the loop and becomes its result, so the loop can initialize a binding."),l("Explain why `let x: u8 = 300` fails while `300u16 as u8` compiles, and what value the cast produces.","The literal 300 is outside u8\u2019s range, and const evaluation rejects a value that cannot inhabit the type. The cast explicitly asks for truncation: 300 is 0b1_0010_1100, and keeping the low eight bits gives 0b0010_1100, or 44. A cast is a bit-level request, not a range check.","Write 300 in binary and keep the low eight bits."),c(["Declare one value of each scalar kind and print its size with size_of.","Create a tuple with mixed types and destructure it in a let binding; then index an array out of bounds and read the panic.","Compute u8::MAX + 1 with checked_add, saturating_add, wrapping_add, and overflowing_add.","Shadow a &str binding with its character count and explain why the type may change."]),d("Book Lab \xB7 Shadow, do not mutate","Start with width = 4. Shadow it with double its value, then print width * 5. The answer is 40.",`let width = 4;
// Shadow width with double its value, then print width * 5.
`,"40",["A second `let width` is a new binding that hides the first.","The new binding is 8, so the print is 8 * 5."],`let width = 4;
let width = width * 2;
println!("{}", width * 5);`,"Shadowing creates a new binding and may change its type. `mut` changes the value of one binding; shadowing changes which binding a name refers to."),h(["Minutes 0-15: run the scalar and compound examples; change one width and predict the output first.","Minutes 15-35: write a small program that computes a total in u8, then make the overflow explicit with three policies.","Minutes 35-55: create a tuple and an array, index both, and read what happens when an index is invalid.","Minutes 55-80: solve the integer-bounds problem. Decide whether the result should clamp, check, or wrap before coding.","Minutes 80-100: answer the retrieval prompt from memory and explain why a cast is not validation."]),u("chapters 3.1\u20133.5","Chapter 3.2 covers scalar and compound types; 3.3 covers functions, 3.5 covers control flow, and overflow is described alongside the integer types.")],checkpoint:p("Start with x = 5, shadow it with double its value, then print x + 1.",`let x = 5;
let x = x + 1;
println!("{}", x);`,"11",["The second binding should be x * 2.","Add one only in the print."],`let x = 5;
let x = x * 2;
println!("{}", x + 1);`),problem:"rsd-02-integer-bounds"},{id:"rsd-03-ownership",title:"Seminar 03 \xB7 Ownership is a resource plan",summary:"Follow every allocation from owner to drop, distinguish moves from copies and clones, and design function signatures that say who is responsible for a value.",level:"beginner",minutes:110,language:"rust",tags:["Rust","Ownership","Moves","Drop","Clone"],objectives:["State and apply the three ownership rules to strings, vectors, and user types.","Distinguish a move from a Copy, a clone, and a partial move.","Use drop order, mem::take, and mem::replace to express resource transitions."],sections:[e("Ownership is usually taught as a list of prohibitions. A more useful model is a resource plan: every value that owns something outside the stack needs exactly one responsible party, and the compiler tracks that responsibility statically. For a `String`, the stack part is a pointer, length, and capacity; the bytes live on the heap. A move copies the three-word header and transfers responsibility for the bytes. It does not copy the bytes, and it does not leave two owners. When the new owner goes out of scope, exactly one drop frees the buffer."),e("The three rules are short. Every value has exactly one owner. There can be only one owner at a time. When the owner goes out of scope, the value is dropped. The rules are checked at compile time, so there is no runtime reference count and no garbage collector. The price is that ownership must be visible in function signatures: a function that takes `String` consumes the caller\u2019s value, while a function that takes `&str` only borrows it."),a(String.raw`fn main() {
    let first = String::from("Rust");
    let second = first;
    println!("{}", second);
    // println!("{}", first); // E0382: first was moved
}`,"The assignment moves the String header. The heap buffer stays at the same address; the source binding becomes invalid."),e("Some types are `Copy`: integers, floats, booleans, characters, shared references, and tuples or arrays made entirely of Copy types. Assignment copies the bits and both bindings remain usable. Owning types such as `String`, `Vec<T>`, and `Box<T>` are not Copy because a bitwise duplicate would create two owners of one allocation. `Clone` is the explicit alternative. For a String it allocates a new buffer and copies every byte; for a Vec it clones every element. The compiler never inserts a hidden clone, which is why clone is a visible cost."),a(String.raw`fn main() {
    let number = 5;
    let copy = number;
    println!("{} {}", number, copy);

    let original = String::from("hi");
    let cloned = original.clone();
    println!("{} {}", original, cloned);
}`,"Copy is implicit and cheap for plain data. Clone is explicit and may allocate."),e("Passing a value into a function moves it; returning it moves it back. That makes every signature an ownership decision. A function that consumes a String can store it, transform it, or return it. A function that borrows a String leaves the caller in control. A function that returns a reference needs a lifetime relationship to its input; a function that returns an owned value creates or transfers ownership. When an API forces callers to clone, the signature is often wrong, not the callers."),a(String.raw`fn shout(text: &str) -> String {
    text.to_uppercase()
}

fn keep(text: String) -> String {
    text
}

fn main() {
    let original = String::from("rust");
    let loud = shout(&original);
    let returned = keep(original);
    println!("{loud} {returned}");
}`,"Borrow when the function only reads; consume when it needs to own or return the value."),e("Drop order is deterministic. Local variables drop in reverse declaration order at the end of their scope. Struct fields drop in declaration order. `std::mem::drop(value)` moves a value into a function that does nothing, ending its life early. A custom `Drop` implementation runs when the owner goes away, including during unwinding after a panic unless the build aborts. This is how a file handle, lock guard, or temporary directory gets cleaned up without a `finally` block."),e("A partial move happens when a field is moved out of a struct. The remaining fields are still usable individually, but the whole struct is no longer usable because it is incomplete. `mem::take(&mut value)` replaces a value with its default and returns the old one; `mem::replace(&mut value, new)` swaps in a new value and returns the old one. These are the tools for state transitions without cloning: take the buffer out, pass it on, put a fresh one back."),a(String.raw`use std::mem;

fn main() {
    let mut buffer = String::from("draft");
    let taken = mem::take(&mut buffer);
    println!("taken={taken} buffer={buffer}");

    let old = mem::replace(&mut buffer, String::from("next"));
    println!("old={old} buffer={buffer}");
}`,"take uses Default to leave an empty value; replace supplies the replacement explicitly."),n("Under the hood: moves are memcpy plus a liveness fact","A move of a String copies its 24-byte header on a 64-bit target; the heap pointer does not change. The compiler marks the source place uninitialized and rejects any later read. The optimizer can often eliminate the copy entirely. A clone of a String allocates a new buffer and copies every byte, so its cost is O(n) in the text. `Box<T>` moves the pointer, not the T. `Rc<T>` is an explicit shared-ownership opt-in with a reference count; it is not the default because the count is runtime work.","note"),n("From another language: aliases and destruction","JavaScript, Python, and Ruby let many names point at one mutable object and rely on a garbage collector to decide when it dies. C gives you manual free and lets a double free corrupt the heap. Go has a garbage collector and no ownership annotations. Rust makes the resource plan part of the type system: a move makes the old name invalid, and one owner means one drop. When one owner is genuinely insufficient, Rc, Arc, and RefCell are deliberate escape hatches with visible costs.","note"),o(String.raw`fn main() {
    let first = String::from("Rust");
    let second = first;
    println!("{}", first);
}`,"E0382: borrow of moved value: `first`. The note points at the move and at the later borrow. The compiler is showing the two points in the resource plan that cannot both be true."),t("Which type is Copy?",["String","Vec<i32>","i32","Box<i32>"],2,"i32 is plain data with no allocation, so assignment copies it. The other types own a resource."),t("What does String::clone do?",["Moves the original","Allocates a new buffer and copies the bytes","Returns a &str","Frees the original"],1,"Clone for String creates an independent heap allocation, leaving the original valid."),t("What is a partial move?",["Moving half of a String","Moving one field out of a struct","Cloning a field","Dropping a value early"],1,"After a field is moved, the remaining fields are usable individually but the whole struct is not."),l('Trace `let a = String::from("rust"); let b = a; let c = b; drop(c);`. Who owns the buffer at each step, what is usable at the end, and when is the heap freed?',"String::from allocates and a owns it. Assigning b moves ownership to b and invalidates a. Assigning c moves ownership to c and invalidates b. drop(c) moves c into drop and frees the buffer immediately. At the end a and b are invalid; no double free is possible because only one owner ever existed.","Name the owner after each line, not every name in scope."),c(["Move a String into a function that returns it, then print the returned value.","Clone a String, mutate the clone, and prove the original is unchanged.","Create a struct with two String fields, move one field out, and observe which uses still compile.","Use mem::take to empty a String in a loop while keeping its allocation for reuse."]),d("Book Lab \xB7 Move a String",'Create the String "Rust", move it into a second binding, and print the second binding. Do not clone.',`let first = String::from("Rust");
// Move first into second, then print second.
`,"Rust",["Assignment of a String moves ownership.","After the move, the first binding cannot be used."],`let first = String::from("Rust");
let second = first;
println!("{}", second);`,"A move transfers the heap buffer and invalidates the source binding. One owner means one drop, which is how Rust prevents double free without a garbage collector."),h(["Minutes 0-15: run the move and clone examples; add a print of the moved-from binding and read E0382 in full.","Minutes 15-35: write one function that consumes a String and one that borrows a &str; explain which caller survives.","Minutes 35-55: add a Drop implementation to a small struct and record the drop order of three bindings.","Minutes 55-80: solve the move-ledger problem without cloning any token.","Minutes 80-100: answer the retrieval trace from memory and explain why the compiler never inserts a hidden clone."]),u("chapter 4.1","Chapter 4.1 introduces ownership, moves, and the stack versus the heap.")],checkpoint:p('Create the String "Rust", move it into a second binding, and print the second binding\u2019s length.',`let first = String::from("Rust");
let second = first;
println!("{}", first.len());`,"4",["After the move, first no longer owns the String.","Print second.len() instead."],`let first = String::from("Rust");
let second = first;
println!("{}", second.len());`),problem:"rsd-03-move-ledger"},{id:"rsd-04-borrowing",title:"Seminar 04 \xB7 Borrowing is a proof about aliasing",summary:"Learn the one aliasing rule behind the borrow checker, use slices and reborrows fluently, and predict exactly when a borrow ends under non-lexical lifetimes.",level:"beginner",minutes:110,language:"rust",tags:["Rust","Borrowing","Slices","References","NLL"],objectives:["Use shared and mutable references correctly and explain the exclusivity rule.","Predict borrow lifetimes with non-lexical lifetimes and reborrowing.","Choose &str, &String, &[T], and split_at deliberately in function signatures."],sections:[e("Ownership without borrowing would make every read-only function take the value away. Borrowing is the lending layer. A reference lets another part of the program use a value without becoming its owner, and the compiler proves that the loan never outlives the value or conflicts with a mutation. The whole rule fits in one sentence: at any moment, a value has either any number of shared references or exactly one mutable reference, never both."),e("A shared reference is `&T`; a mutable reference is `&mut T`. Reading through a shared reference is always allowed. Writing requires a mutable reference and a mutable binding. The restriction is not only about threads; it is about local reasoning. If a shared reference is live, the value cannot change underneath it. If a mutable reference is live, nobody else can read or write concurrently. That is the same discipline that prevents iterator invalidation, enforced before the program runs."),a(String.raw`fn word_count(text: &str) -> usize {
    text.split_whitespace().count()
}

fn main() {
    let sentence = String::from("borrow the value");
    let count = word_count(&sentence);
    println!("{count} words in {sentence}");
}`,"&sentence coerces from &String to &str. The function reads and the caller keeps ownership."),e("A slice is a borrowed view into a sequence. `&str` is a view into UTF-8 text; `&[T]` is a view into an array or vector. A slice carries a pointer and a length, so indexing is bounds-checked. Prefer slice parameters in read-only functions: `&str` accepts a String, a literal, or a slice, while `&String` accepts only a String. `&[T]` accepts an array, a Vec, or a subslice without forcing the caller to pass ownership."),a(String.raw`fn total(values: &[i32]) -> i32 {
    values.iter().sum()
}

fn main() {
    let array = [1, 2, 3];
    let vector = vec![4, 5, 6];
    println!("{}", total(&array));
    println!("{}", total(&vector));
}`,"A slice parameter accepts both arrays and vectors; the function never needs to own either."),e("Non-lexical lifetimes changed the ergonomics of borrowing. A borrow ends at its last use, not necessarily at the closing brace. You can take a shared reference, print it, and then mutate the original because the borrow is dead by the time the mutation begins. When an error says a borrow is still active, look for a later use of the reference, not just the braces. The borrow checker is doing a liveness analysis, not matching indentation."),a(String.raw`fn main() {
    let mut values = vec![1, 2, 3];
    let first = &values[0];
    println!("{}", first);
    values.push(4);
    println!("{:?}", values);
}`,"The shared borrow ends at the print, so the later push is an exclusive mutation with no live reader."),e("Reborrowing lets a mutable reference be lent temporarily. Passing `&mut *reference` creates a new borrow with a shorter lifetime instead of moving the original reference. The compiler inserts many reborrows automatically at call sites, which is why a function taking `&mut T` can be called repeatedly with the same mutable reference. What it will not do is let two live mutable references alias, because both could write and the optimizer could not reason about either."),e("Returning a reference requires a lifetime relationship. `fn first_word(text: &str) -> &str` compiles because lifetime elision assigns the output the lifetime of the single input reference. With two input references, elision cannot choose, and you must annotate which one the output borrows from. Returning a reference to a local is rejected because the local is dropped at the end of the function; return an owned String when the value must outlive its source. `split_at` is a useful example: it returns two slices borrowed from the same input, so both remain tied to the original."),a(String.raw`fn split_once(text: &str, at: usize) -> (&str, &str) {
    text.split_at(at)
}

fn main() {
    let text = "ownership";
    let (left, right) = split_once(text, 4);
    println!("{left}|{right}");
}`,"Both returned slices borrow from text; the caller must keep text alive while either slice is used."),n("Under the hood: references are pointers with a proof","A reference is a non-null, aligned pointer that the compiler knows is valid for its lifetime. A slice is a fat pointer: an address plus a length. Ordinary references carry no runtime reference count, so borrowing is zero-cost at runtime. `RefCell` and `Rc` are the opt-ins that add counters or runtime checks. The borrow checker operates on MIR, the mid-level IR, and uses a liveness analysis rather than a lexical scope. Optimization can then assume that `&mut T` is unique, which is a powerful aliasing fact.","note"),n("From another language: aliasing is the hidden variable","JavaScript, Python, and Ruby let any number of names alias one mutable object, so mutation through one name is visible through all. Go has pointers but no compile-time aliasing rule. C++ references are aliases with no exclusivity guarantee. Rust\u2019s `&mut` is unusual: it is a compile-time promise that no other live reference can observe the value. That promise is why iterator invalidation and data races can be rejected before runtime, and why the compiler can optimize through a mutable reference.","note"),o(String.raw`fn main() {
    let mut values = vec![1, 2, 3];
    let first = &values[0];
    values.push(4);
    println!("{}", first);
}`,"E0502: cannot borrow `values` as mutable because it is also borrowed as immutable. The push may reallocate the buffer and leave first dangling."),t("How many mutable references to one value may be live at once?",["Any number","Exactly one","Two, one per thread","One per module"],1,"Exclusive mutation is the core aliasing rule; a second live mutable reference would allow two writers."),t("When does a borrow end under non-lexical lifetimes?",["At the end of the block","At its last use","After the first statement","Only when dropped"],1,"The borrow region extends to its last use, not to the closing brace."),t("Why is &str usually a better parameter than &String?",["It is faster at runtime","It accepts more callers without taking ownership","It can be mutated","It avoids UTF-8 validation"],1,"&str accepts String, literals, and slices; &String unnecessarily narrows the contract."),l("State the borrowing rules and explain why moving the print before the push makes the vector example compile.","A value may have many shared references or exactly one mutable reference, never both at once, and every reference must be valid. In the rejected order, first is still used after push, so the shared borrow is live while the vector may reallocate. Moving the print before the push ends the borrow at its last use, leaving the mutation exclusive and safe.","Put the uses on a timeline and mark where each borrow starts and ends."),c(["Write a function that takes &str, call it with a String and a literal, and explain why both work.","Take a mutable borrow, mutate through it, end the borrow, then read the value in a separate statement.","Slice the middle of a vector with &values[1..3], print it, then mutate after the slice\u2019s last use.","Call split_at on a string at several boundaries and explain why an invalid UTF-8 boundary would panic."]),d("Book Lab \xB7 Mutate through a borrow","Start with total = 0. Use a mutable borrow to add 5, end the borrow, then print total. The answer is 5.",`let mut total = 0;
// Borrow total mutably, add 5, then print it.
`,"5",["Use `&mut total`; the binding must be mutable.","Dereference the borrow with `*add += 5`."],`let mut total = 0;
{
    let add = &mut total;
    *add += 5;
}
println!("{}", total);`,"A mutable borrow is exclusive while it is live. Here it ends after its last use, before the print; the braces merely make the scope explicit."),h(["Minutes 0-15: run the shared-borrow example; change the parameter to &String and note which call sites stop compiling.","Minutes 15-35: write a function that increments through &mut i32. Call it twice with the same binding.","Minutes 35-55: reproduce E0502, then fix it two ways: move the read earlier and clone the value. Compare costs.","Minutes 55-80: solve the borrow-window problem with a moving window and no unnecessary allocation.","Minutes 80-100: answer the retrieval prompt from memory and explain why a returned &str cannot outlive its source."]),u("chapters 4.2\u20134.3","Chapter 4.2 covers references and borrowing; 4.3 covers slices.")],checkpoint:p("Start with total = 0. Add 10 through a mutable borrow inside a scope, then print total.",`let mut total = 0;
{
    let add = &total;
    *add += 10;
}
println!("{}", total);`,"10",["A mutable borrow needs &mut total.","Dereference with *add += 10."],`let mut total = 0;
{
    let add = &mut total;
    *add += 10;
}
println!("{}", total);`),problem:"rsd-04-borrow-window"},{id:"rsd-05-shapes",title:"Seminar 05 \xB7 Structs, enums, and invariants you cannot forget",summary:"Model data with named fields and payload variants, attach behaviour through receivers, and use the type system to make invalid combinations hard to construct.",level:"beginner",minutes:110,language:"rust",tags:["Rust","Structs","Enums","Methods","Option"],objectives:["Choose named-field, tuple, and unit structs from the shape of the domain.","Use self, &self, and &mut self deliberately and derive only the traits that are honest.","Represent alternatives with enums, handle Option exhaustively, and encode invariants in constructors."],sections:[e("A struct is a product type: a value has every field at once. An enum is a sum type: a value is exactly one variant, and a variant may carry its own data. Most domain models are combinations of the two. A `Rectangle` is a product of width and height; a `Shape` is a sum of circle, rectangle, and point variants. Once you see data as products and sums, the compiler becomes a collaborator in keeping invalid combinations out."),e("A named-field struct documents each field at the use site. A tuple struct names the whole value but not its fields, which is useful for newtypes such as `Meters(u32)`. A unit struct carries no data and is useful as a marker or a stateless parser. Field order is not a public guarantee unless you use `repr(C)`; the default layout may reorder fields to reduce padding."),a(String.raw`struct Meters(u32);
struct Rectangle {
    width: u32,
    height: u32,
}
struct Marker;

fn main() {
    let distance = Meters(42);
    let rectangle = Rectangle { width: 4, height: 5 };
    let _marker = Marker;
    println!("{} {} {}", distance.0, rectangle.width, rectangle.height);
}`,"The tuple struct names the concept; the named struct names the fields; the unit struct carries only its type."),e("Methods live in an `impl` block. An associated function has no receiver and is called as `Rectangle::new(...)`. A method has a receiver: `&self` reads, `&mut self` edits, and `self` consumes. The receiver is an ownership decision, not a style choice. `&self` lets the caller use the value again; `self` says the operation ends the value\u2019s useful life, such as converting it into another type."),a(String.raw`struct Rectangle {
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
        Rectangle { width: self.width, height: self.width }
    }
}

fn main() {
    let mut rectangle = Rectangle::new(4, 5);
    println!("{}", rectangle.area());
    rectangle.scale(2);
    let square = rectangle.into_square();
    println!("{}", square.area());
}`,"The same data supports reading, editing, and consuming. Each receiver tells the caller what survives the call."),e("Derive asks the compiler to generate a trait implementation from the structure of the type. `Debug` gives the programmer-facing `{:?}` form; `Display` must be written by hand because only you know what a human should see. `Clone`, `Copy`, `PartialEq`, `Eq`, `Hash`, and `Default` are the common derives. Derive only what is semantically true: a type with a heap allocation should not be `Copy`, and a type with a secret should not derive `Debug` without thinking about what it prints."),e("Enums carry the data that only makes sense for a variant. `Shape::Circle(f64)` has a radius; `Shape::Rectangle { width, height }` has dimensions; `Shape::Point` has none. Matching destructures the variant and proves the other cases are handled. Adding a variant later turns every incomplete match into a compile error, which is the point: the compiler finds every decision that needs revisiting."),a(String.raw`enum Shape {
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
    let shapes = [Shape::Circle(2.0), Shape::Rectangle { width: 3.0, height: 4.0 }, Shape::Point];
    for shape in &shapes {
        println!("{:.2}", area(shape));
    }
}`,"Each variant is a constructor with its own payload shape. Matching is how the payload becomes usable."),e("`Option<T>` is an enum with `Some(value)` and `None`. It replaces null with a case the compiler makes you handle. Use `match` when both cases matter, `if let` for one case, `while let` for a loop that ends when the value disappears, `let ... else` for an early exit, and `?` to propagate absence to a caller that returns Option. `unwrap` is a decision to panic; `expect` adds the reason. Neither is wrong everywhere, but both should be deliberate."),e("A constructor is the right place to enforce an invariant. If a `Range` must have `start <= end`, make the fields private and expose `Range::new(start, end) -> Option<Range>` or `Result`. If every `Email` must contain one `@`, parse in `Email::parse` and return a `Result`. The type system cannot prove arbitrary business rules, but it can ensure that the only ways to create a value go through the check. This is the practical version of \u201Cmake illegal states unrepresentable\u201D."),n("Under the hood: tags, niches, and layout","An enum is usually a tag plus enough space for the largest variant. `Option<&T>` can use the null pointer bit pattern as None, so it is pointer-sized; that unused pattern is a niche. `Option<u32>` normally needs a separate tag because every u32 bit pattern is valid. Struct field order may be reordered for alignment; use size_of and align_of to measure rather than guessing. `#[repr(C)]` fixes layout for FFI, not for everyday domain modeling.","note"),n("Design review: a struct with six booleans","Six independent booleans encode 64 combinations, but your domain probably allows three. A better model is an enum whose variants carry exactly the data each state needs. If the states share data, put the shared data in a struct and the state in an enum field. If two fields must change together, make them one type with a constructor that validates the relationship. The compiler can then reject impossible combinations before a test ever runs.","note"),o(String.raw`enum Light {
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
}`,"E0004: non-exhaustive patterns: `Light::Blue` not covered. Adding a variant turned an incomplete decision into a compile error at the exact place that needs a new arm."),t("Which receiver consumes the value?",["&self","&mut self","self","Box<Self>"],2,"self takes ownership, so the caller cannot use the value afterward unless it is Copy."),t("What does derive(Debug) provide?",["A user-facing Display form","A programmer-facing {:?} representation","A default constructor","Automatic equality"],1,"Debug is the developer representation; Display is a separate, hand-written trait."),t("Why is Option<T> safer than a sentinel like -1?",["It is faster","The compiler forces the absence case to be handled","It uses less memory always","It converts to null automatically"],1,"Absence is a separate variant, so the payload cannot be used without handling None."),l("Why should a constructor validate an invariant, and what changes at the call site when it does?","The constructor is the only place that can guarantee every instance is valid. If fields are private and construction returns Option or Result, callers must handle the failure before they can obtain the value. That moves the check to the boundary and lets the rest of the program assume the invariant instead of rechecking it everywhere.","Think about who is allowed to create the value and what they must prove first."),c(["Add a Triangle variant to Shape and let the compiler list every match that must change.","Rewrite an Option match as if let, then as let-else inside a function returning Option.","Make a Range struct with private fields and a constructor that rejects start > end.","Remove a derive and repair the call sites one trait at a time."]),d("Book Lab \xB7 A Point with a method","Define Point { x: i32, y: i32 } with a sum(&self) -> i32 method. Print the sum of (2, 3).",`// Define Point and its sum method, then print the sum of (2, 3).
`,"5",["Use `&self` so the point is borrowed, not consumed.","Read self.x and self.y inside the method."],`struct Point {
    x: i32,
    y: i32,
}

impl Point {
    fn sum(&self) -> i32 {
        self.x + self.y
    }
}

let point = Point { x: 2, y: 3 };
println!("{}", point.sum());`,"Methods are ordinary functions with a receiver. &self reads, &mut self edits, and self consumes."),h(["Minutes 0-15: run the struct and enum examples; change one receiver and predict what the caller can do afterward.","Minutes 15-35: model a traffic light with data-carrying variants and match every state.","Minutes 35-55: write a constructor that rejects an invalid range and call it with both valid and invalid input.","Minutes 55-80: solve the shape-registry problem with an enum and a method, not a chain of string comparisons.","Minutes 80-100: answer the retrieval prompt and write one invariant your current project should encode in a type."]),u("chapters 5.1\u20135.3 and 6.1\u20136.2","Structs and methods are in chapter 5; enums and Option are in chapter 6.")],checkpoint:p("Define a Rectangle with width and height, add an area method, and print the area for width 4 and height 5.",`struct Rectangle {
    width: u32,
    height: u32,
}
// Add an area method and print the area for 4 by 5.`,"20",["The method should take &self.","Construct Rectangle { width: 4, height: 5 }."],`struct Rectangle {
    width: u32,
    height: u32,
}

impl Rectangle {
    fn area(&self) -> u32 {
        self.width * self.height
    }
}

let rectangle = Rectangle { width: 4, height: 5 };
println!("{}", rectangle.area());`),problem:"rsd-05-shape-registry"}];var E=[{id:"rsd-06-collections",title:"Seminar 06 \xB7 Collections are a choice about queries",summary:"Choose Vec, String, HashMap, BTreeMap, or VecDeque from the questions you will ask later, then make the answer deterministic and allocation-aware.",level:"intermediate",minutes:110,language:"rust",tags:["Rust","Collections","Vec","String","HashMap","BTreeMap"],objectives:["Choose a collection from its access and ordering guarantees.","Explain Vec growth, String UTF-8 boundaries, and HashMap entry lookup.","Produce deterministic output from unordered data without accidental extra passes."],sections:[e("A collection is not a bag of values. It is a promise about the questions you will ask later. A `Vec` promises index-addressed order. A `String` promises valid UTF-8. A `HashMap` promises average constant-time key lookup but no iteration order. A `BTreeMap` promises sorted keys. A `VecDeque` promises cheap work at both ends. Choosing the shape after you know the queries is most of the design work; choosing it by habit is how programs acquire accidental O(n) scans and nondeterministic output."),e("Start with the simplest shape that answers the query. If the query is \u201Cwhat is at position i?\u201D, use a slice or a `Vec`. If it is \u201Cwhat is the value for this key?\u201D, use a map. If it is \u201Cwhat are the keys in order?\u201D, use `BTreeMap`, or sort once at the boundary. Do not store a `HashMap` and then sort it on every read unless the report genuinely needs a fresh order."),a(String.raw`fn main() {
    let mut values = Vec::with_capacity(2);
    values.push(10);
    values.push(20);
    values.push(30);

    println!("len={} cap={}", values.len(), values.capacity());
    println!("{:?}", values.get(1));
    println!("{:?}", values.get(9));

    for value in &values {
        print!("{value} ");
    }
    println!();
}`,"Vec owns a contiguous buffer. `get` returns Option<&T>; indexing would panic instead."),e("A `Vec<T>` is three machine words: pointer, length, and capacity. Length is how many values are initialized; capacity is how many could fit before the next reallocation. When a push would exceed capacity, the vector allocates a larger buffer, moves every element, and frees the old one. Growth is usually doubling, so a sequence of pushes costs O(1) amortized even though individual pushes occasionally copy everything. That reallocation is also why the borrow checker refuses to keep a reference into the vector across a push."),e("A `String` is a growable UTF-8 byte buffer, not a `Vec<char>`. `len()` counts bytes; `chars().count()` counts Unicode scalar values. There is no integer indexing because one character can occupy one to four bytes. Slicing with a range is allowed only on character boundaries, and an invalid boundary panics at runtime. Use `chars()` for characters, `bytes()` for bytes, and `get(range)` when a range might be invalid and you want an Option instead of a panic."),a(String.raw`fn main() {
    let mut text = String::from("Rust");
    text.push_str(" Deep");
    println!("{}", text);
    println!("bytes={} chars={}", text.len(), text.chars().count());

    let first = text.chars().next().unwrap();
    println!("{first}");

    let word = &text[0..4];
    println!("{word}");
}`,"Byte length and character count agree for ASCII and diverge as soon as a multi-byte character appears."),e("Maps answer key questions. `HashMap<K, V>` has average O(1) lookup and no iteration order. `BTreeMap<K, V>` has O(log n) lookup and sorted iteration. `HashSet<T>` is a map with no values. The `entry` API is the important ergonomic and performance tool: `counts.entry(word).or_insert(0)` performs one lookup and gives a mutable slot whether or not the key existed. The naive `get_mut` plus `insert` branch is two lookups and easy to get wrong."),a(String.raw`use std::collections::{BTreeMap, HashMap};

fn main() {
    let words = ["rust", "go", "rust", "ruby", "rust"];
    let mut counts = HashMap::new();
    for word in words {
        *counts.entry(word).or_insert(0) += 1;
    }
    println!("rust={}", counts["rust"]);

    let ordered: BTreeMap<&str, i32> = counts
        .iter()
        .map(|(word, count)| (*word, *count))
        .collect();
    for (word, count) in &ordered {
        println!("{word}: {count}");
    }
}`,"The HashMap answers the count query; the BTreeMap answers the sorted-report query."),n("Under the hood \xB7 capacity, hashing, and UTF-8","A Vec stores a pointer, length, and capacity. `with_capacity(n)` avoids early reallocations when the final size is known; `shrink_to_fit` can return memory but may copy. A HashMap stores hashes and buckets; a poor `Hash` implementation or a hostile key can make lookup linear, which is why the standard hasher is not cryptographic and why DoS-resistant maps exist. A String is a Vec<u8> with a UTF-8 invariant checked when it is constructed or mutated through safe methods. `str` is the unsized slice type; `&str` is a fat pointer of address and length.","note"),e("The compiler prevents the most common collection bug: holding a reference while mutating the thing that owns it. The following program looks reasonable until you remember that pushing may reallocate the buffer and leave `first` pointing at freed memory. Rust rejects the sequence before it can happen."),o(String.raw`fn main() {
    let mut values = vec![1, 2, 3];
    let first = &values[0];
    values.push(4);
    println!("{}", first);
}`,"error[E0502]: cannot borrow `values` as mutable because it is also borrowed as immutable. The push can reallocate, so the shared reference cannot remain live."),e("The repair is a design decision, not a mechanical one. If you only need the value, copy it before the push. If you need the reference after the push, move the push before the reference or use an index as a stable handle. If you need stable addresses across growth, a `Vec` is the wrong container; use a structure designed for stable nodes, such as a boxed tree or an arena."),n("Design review \xB7 deterministic output","Hash maps are deliberately unordered and their iteration order can vary between runs. If a function returns a list derived from a HashMap, sort at the boundary: by key, by count, or by a documented tuple. Sorting inside the core algorithm may be wasted work; sorting once where the result becomes observable is easier to test. For reports, BTreeMap often removes the separate sort entirely.","note"),t("Which collection gives sorted key iteration without a separate sort?",["Vec","HashMap","BTreeMap","VecDeque"],2,"BTreeMap keeps its keys ordered, so iteration is sorted by key."),t("What does `counts.entry(word).or_insert(0)` return?",["A copy of the count","A mutable reference to the value slot","An Option<String>","The map key"],1,"The entry API returns an Entry; or_insert returns &mut V for the existing or newly inserted value."),t("Why can the same text have different `len()` and `chars().count()`?",["len counts bytes; chars counts Unicode scalar values","len is always wrong","chars counts words","Strings are stored as UTF-16"],0,"String is UTF-8, so a character can use multiple bytes."),l("You need to count words, then print them by descending count with alphabetical tie-breaking. Which collection do you start with, what do you do at the boundary, and why not sort on every insertion?","Start with a HashMap keyed by word because counting is a key lookup. At the boundary, collect the entries into a Vec and sort once by count descending, then word ascending. Sorting on every insertion would turn each update into extra work and would still not give a stable report until the final state is known.","Separate the counting query from the reporting query."),c(["Change `with_capacity(2)` to `Vec::new()` and print capacity after each push. Explain the jumps you see.","Count the bytes and characters in `h\xE9llo`; then try to slice `&text[0..2]` and explain the panic or the result.","Build a HashMap of counts, then produce a BTreeMap report without calling sort."]),d("Deep Lab \xB7 Bytes versus characters",'Print the byte length and character count of h\xE9llo in the exact form "h\xE9llo bytes=6 chars=5".',`let text = "h\xE9llo";
// Print the byte length and the character count in the requested format.
`,"h\xE9llo bytes=6 chars=5",["`text.len()` is the byte length.","`text.chars().count()` counts Unicode scalar values."],`let text = "h\xE9llo";
println!("h\xE9llo bytes={} chars={}", text.len(), text.chars().count());`,"A String is UTF-8 bytes with an invariant. Byte offsets are not character offsets; use chars() when the unit is a character and bytes() when the unit is a byte."),h(["Minutes 0-15: run the Vec example; predict capacity before each push, then verify.","Minutes 15-35: change the String example to a multi-byte word and find one valid and one invalid slice boundary.","Minutes 35-55: build the word-count map, then a deterministic BTreeMap report. Explain where the ordering comes from.","Minutes 55-80: solve the word-index problem. Keep first-occurrence order and use the entry API or a seen set deliberately.","Minutes 80-100: answer the retrieval prompt from memory, then write a one-page decision table for Vec, String, HashMap, BTreeMap, and VecDeque."]),u("chapters 8.1\u20138.3","The Book introduces vectors, strings, and hash maps; this seminar adds capacity, deterministic reporting, and UTF-8 boundary reasoning.")],checkpoint:p('Count the words ["rust", "go", "rust"] in a HashMap and print rust=2.',`use std::collections::HashMap;
let words = ["rust", "go", "rust"];
// Count the words and print rust=<count>.`,"rust=2",["Use `entry(word).or_insert(0)`.","Increment through the mutable reference with `*`."],`use std::collections::HashMap;
let words = ["rust", "go", "rust"];
let mut counts = HashMap::new();
for word in words {
    *counts.entry(word).or_insert(0) += 1;
}
println!("rust={}", counts["rust"]);`),problem:"rsd-06-word-index"},{id:"rsd-07-iterators",title:"Seminar 07 \xB7 Iterators are a lazy control-flow language",summary:"Read a pipeline as a sequence of transformations and one driving consumer, write a custom Iterator, and use short-circuiting without allocating a vector in the middle.",level:"intermediate",minutes:115,language:"rust",tags:["Rust","Iterators","Traits","Performance","Option"],objectives:["Distinguish adapters, which are lazy, from consumers, which drive the pipeline.","Implement the Iterator trait for a custom sequence.","Choose between map, filter, fold, try_fold, find, and collect based on the answer you need."],sections:[e("An iterator is a value that produces a sequence one item at a time. That sentence hides the important design: adapters such as `map`, `filter`, and `take` build a description of work, while consumers such as `sum`, `collect`, `find`, and `fold` drive that description. The separation is why a chain can be both expressive and efficient: the compiler can fuse the stages into one loop and stop early when the consumer stops asking."),e("`iter()` borrows each element, `iter_mut()` borrows each element mutably, and `into_iter()` consumes the collection and yields owned values. Choose based on what the next stage needs, not on what looks shortest. A pipeline that maps borrowed values and then clones them is often a sign that `into_iter()` should have been used at the start."),a(String.raw`fn main() {
    let values = vec![1, 2, 3, 4, 5, 6];
    let total: i32 = values
        .iter()
        .filter(|value| **value % 2 == 0)
        .map(|value| value * value)
        .sum();
    println!("{total}");
}`,"Adapters describe work; sum is the consumer that actually runs the loop."),e("The `Iterator` trait has one required method, `next`, plus dozens of provided methods. Implementing `next` gives you every adapter and consumer for free. A custom iterator is a small state machine: store the state needed to produce the next item, return `Some(item)`, and return `None` exactly once when the sequence is exhausted. Iterators are allowed to be fused after `None`, but callers should not rely on arbitrary behavior after exhaustion unless the iterator implements `FusedIterator`."),a(String.raw`struct Countdown {
    next: u32,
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
    for value in (Countdown { next: 3 }) {
        println!("{value}");
    }
}`,"A custom iterator is ordinary data plus a next method. For loops desugar to repeated calls."),e("Consumers change the shape of the answer. `collect` turns a sequence into a collection and often needs a type annotation. `find` returns the first matching item and short-circuits, which is cheaper than filtering and taking the first. `fold` carries an accumulator through every item. `try_fold` carries a `Result` or `Option` accumulator and stops at the first failure, which is the right tool for \u201Cparse every item, but abandon on the first error.\u201D"),a(String.raw`fn main() {
    let values = [1, 2, 3, 4, 5];

    let first_even = values.iter().find(|value| **value % 2 == 0);
    println!("{:?}", first_even);

    let total = values.iter().fold(0, |sum, value| sum + value);
    println!("{total}");

    let parsed = ["3", "4", "x", "6"]
        .iter()
        .try_fold(0, |sum, text| text.parse::<i32>().ok().map(|n| sum + n));
    println!("{:?}", parsed);
}`,"find stops at the first hit; fold visits everything; try_fold stops at the first failed parse."),n("Under the hood \xB7 one loop, no intermediate vectors","Iterator adapters are small wrapper values: `Map` stores the previous iterator and the closure, while `Filter` also stores a predicate. They are not generally zero-sized, though a closure with no captures is a zero-sized field. The compiler monomorphizes the chain and inlines the calls, so a filter-map-sum pipeline often compiles to the same loop you would write by hand. `collect::<Vec<_>>()` does allocate and grow a vector; that cost is real. `size_hint` lets collect reserve capacity, but it is a hint, not a promise. A chain that calls collect and then iterates again has introduced a materialized intermediate that may be avoidable.","note"),e("Laziness has a sharp edge: adapters do nothing until a consumer runs. A `map` with a side effect is not executed at the point where it is written. If the result is never consumed, the work never happens. That is a feature for pure transformations and a trap for logging or mutation. Keep side effects in the consumer or in an explicit `for` loop where the execution order is obvious."),e("The borrow checker sees the pipeline as a sequence of borrows. Consuming a vector with `into_iter()` moves it, so using the vector afterward is an error. Borrowing it with `iter()` keeps it alive, but the consumer must finish before you mutate it. The compiler is not being fussy; an iterator may hold a pointer into the collection, and a mutation could invalidate that pointer."),o(String.raw`fn main() {
    let values = vec![1, 2, 3];
    let iter = values.into_iter();
    println!("{}", values.len());
    for value in iter {
        println!("{value}");
    }
}`,"error[E0382]: borrow of moved value: `values`. into_iter consumed the vector; the iterator owns its elements now."),e("The repair is to decide who owns the sequence. If the loop needs owned values and the vector is no longer needed, drop the later `len()` call. If the length is still needed, compute it before the move or iterate by reference. A common production pattern is to compute metadata first, then consume the collection in one pass."),n("Design review \xB7 short-circuit before you collect","Ask what the caller does with the result. If it needs the first match, return `Option` and use `find`. If it needs every match, return a collection. If it needs a count, use `filter().count()` rather than collecting into a Vec just to call len. If it needs a fallible transformation, `try_fold` or `collect::<Result<Vec<_>, _>>()` expresses failure without a manual mutable vector and break.","note"),t("Which operation actually drives an iterator?",["map","filter","take","sum"],3,"sum is a consumer; the others are lazy adapters that only describe work."),t("What does `iter()` yield?",["Owned values","Shared references","Mutable references","Indices only"],1,"iter yields &T; iter_mut yields &mut T; into_iter yields T."),t("Why does `find` beat `filter(...).collect::<Vec<_>>().first()` for a first match?",["find allocates a vector","find stops after the first match and does not allocate a collection","find sorts the values","filter cannot be used with find"],1,"find short-circuits at the first hit; the collect version materializes every match first."),l("Explain why iterator adapters are lazy and why that matters for both performance and side effects.","Adapters return a new iterator that describes work; nothing runs until a consumer calls next repeatedly. That lets the compiler fuse stages into one loop and lets consumers such as find stop early, avoiding intermediate allocations. It also means a side effect inside map does not happen when the map is written, only when the chain is driven, so side effects belong in the consumer or an explicit loop.","Separate \u201Cdescribing the sequence\u201D from \u201Casking for an item.\u201D"),c(["Rewrite `filter(...).map(...).collect::<Vec<_>>()` as a single `for` loop, then compare readability and allocation.","Implement a `Countdown` that stops at zero; use it with `sum`, `take`, and `collect`.","Replace a `fold` that sums with `sum`, then replace a `find` with a `for` loop and explain which is clearer."]),d("Deep Lab \xB7 Fuse squares","Sum the squares of 1 through 4 with one iterator pipeline and print 30.",`// Build a lazy range pipeline and consume it with sum.
`,"30",["`(1..=4)` is an inclusive range iterator.","`map(|n| n * n).sum::<i32>()` is one consumer at the end."],`let total: i32 = (1..=4).map(|n| n * n).sum();
println!("{}", total);`,"Adapters are lazy and compose. The range, map, and sum form one loop; no intermediate vector exists."),h(["Minutes 0-15: run both iterator examples, then remove the consumer from the first and explain why nothing prints.","Minutes 15-35: implement Countdown and use it three ways: sum, take(2), and collect into a Vec.","Minutes 35-55: write a parser pipeline with try_fold and one with collect::<Result<Vec<_>, _>>(). Compare the failure behavior.","Minutes 55-80: solve run-length encoding with a single pass. Decide whether you need peekable, a state variable, or a fold.","Minutes 80-105: answer the retrieval prompt from memory, then replace one collect-and-iterate chain in your own code with a single consumer."]),u("chapter 13.2\u201313.3","The Book covers closures and iterators together; this seminar isolates the Iterator trait, laziness, and custom state machines.")],checkpoint:p("Use `filter` and `collect` to keep the even values from [1, 2, 3, 4, 5, 6] and print the vector.",`let values = vec![1, 2, 3, 4, 5, 6];
// filter the evens and collect them into a Vec.
`,"[2, 4, 6]",["Use `iter()` and a predicate that dereferences the item.","`collect::<Vec<_>>()` drives the pipeline."],`let values = vec![1, 2, 3, 4, 5, 6];
let evens: Vec<i32> = values.iter().copied().filter(|value| value % 2 == 0).collect();
println!("{:?}", evens);`),problem:"rsd-07-run-length"},{id:"rsd-08-closures",title:"Seminar 08 \xB7 Closures are functions with a captured environment",summary:"Understand Fn, FnMut, and FnOnce as capture contracts, return closures without borrowing locals, and design callback APIs that do not fight the borrow checker.",level:"intermediate",minutes:105,language:"rust",tags:["Rust","Closures","Fn traits","Callbacks","Borrowing"],objectives:["Choose Fn, FnMut, or FnOnce from what the closure does to its captures.","Predict whether a closure borrows, mutably borrows, or moves each captured variable.","Return a closure safely and recognize the borrow conflict that prevents it."],sections:[e("A closure is a function plus the variables it captures. The syntax is compact, but the type is doing real work: the compiler infers a unique anonymous struct whose fields are the captures, and it implements one or more of `Fn`, `FnMut`, and `FnOnce` based on how the body uses them. Reading a closure as \u201Ca callable struct with a capture list\u201D makes the borrow errors predictable."),e("`Fn` can be called through a shared reference and only reads its captures. `FnMut` can be called through a mutable reference and mutates captures. `FnOnce` consumes at least one capture and can therefore be called only once. Every closure that implements `Fn` also implements `FnMut` and `FnOnce`; every `FnMut` also implements `FnOnce`. The trait is a capability hierarchy: stronger guarantees imply weaker ones."),a(String.raw`fn main() {
    let factor = 3;
    let scale = |value: i32| value * factor;
    println!("{}", scale(4));

    let mut count = 0;
    let mut bump = || {
        count += 1;
        count
    };
    println!("{}", bump());
    println!("{}", bump());
}`,"scale reads factor and implements Fn; bump mutates count and implements FnMut."),e("Capture inference chooses the least powerful capture that satisfies the body. If the closure only reads `factor`, it captures `&factor`, not a copy. That is why a later mutation of `factor` can conflict with a live closure. If the closure mutates `count`, it captures `&mut count`; while the closure is live, nobody else may borrow `count`. If it moves a non-Copy value into its body, it captures by value and becomes `FnOnce` unless the body only reads the moved value."),a(String.raw`fn make_adder(amount: i32) -> impl Fn(i32) -> i32 {
    move |value| value + amount
}

fn apply_twice<F: Fn(i32) -> i32>(value: i32, transform: F) -> i32 {
    transform(transform(value))
}

fn main() {
    let add_four = make_adder(4);
    println!("{}", add_four(3));
    println!("{}", apply_twice(3, |value| value * 2));
}`,"move transfers amount into the closure, so the returned closure owns everything it needs. apply_twice accepts any Fn because it only calls it."),e("Returning a closure that borrows a local is impossible because the local dies when the function returns. `move` fixes the ownership problem for owned captures, but it also changes the closure from borrowing the original variable to owning a copy or move of it. If you need to share state with the caller after returning, return a handle such as `Rc<RefCell<T>>`, a channel, or a struct with methods, not a closure that pretends to borrow a dead stack frame."),e("Callback APIs should accept the weakest trait that works. A function that calls a closure once can take `FnOnce`; one that calls it repeatedly but does not mutate captures can take `Fn`; one that may call it repeatedly through a mutable state can take `FnMut`. Accepting `Fn` when `FnOnce` would do needlessly rejects closures that consume a captured value. Accepting a concrete closure type is impossible to name, so generic parameters or `impl Trait` are the normal choices."),n("Under the hood \xB7 each closure has a unique type","A closure expression creates an anonymous type whose fields are its captures. Two closures with identical bodies still have different types, which is why a function cannot return \u201Cthe closure\u201D by a nameable concrete type and uses `impl Fn` or a boxed trait object instead. `move` does not mean \u201Ccopy\u201D; it moves each captured value unless the value is Copy. A `move` closure that captures a String owns that String and can be called after the original binding is gone.","note"),e("Borrow conflicts around closures usually come from three places: the closure is still live when you mutate a captured variable, the closure captures a whole struct when it only needs one field, or the closure is stored in a struct that outlives the borrowed data. The first is fixed by ending the closure\u2019s last use earlier. The second is fixed by capturing a field into a local first. The third is fixed by `move`, an owned handle, or a shorter-lived callback."),o(String.raw`fn make() -> impl Fn() -> i32 {
    let value = 5;
    || value
}

fn main() {
    let closure = make();
    println!("{}", closure());
}`,"error[E0373]: closure may outlive the current function, but it borrows `value`, which is owned by the current function. The help suggests `move`, which makes the closure own the value."),e("Adding `move` is correct when the closure should own its captures. It is not a universal fix: if the caller must observe later changes to the original variable, moving it disconnects the closure from those changes. In that case, share the state explicitly with a reference-counted cell or pass the state as a parameter on every call."),n("Design review \xB7 callbacks that stay testable","A callback parameter is an abstraction boundary. Prefer a narrow function type over a large trait with many methods. Name what the callback is for: `on_item`, `map_error`, `should_retry`. If a callback captures mutable state, document when it runs and whether it can run more than once. A closure that returns a `Result` turns a callback into a fallible pipeline stage; a closure that returns `()` is usually a side effect and belongs at the edge.","note"),t("Which trait does a closure implement if it only reads a captured variable?",["FnOnce only","FnMut only","Fn","None; closures are not traits"],2,"A read-only closure can be called through a shared reference, so it implements Fn."),t("What does `move` do to a captured String?",["Copies the bytes","Moves the String into the closure","Borrows the String for the closure lifetime","Makes the closure FnOnce only"],1,"move captures by value; a String is moved, not copied. The closure may still implement Fn if it only reads the owned String."),t("Why can a function not return a closure that borrows a local without move?",["Closures cannot be returned","The local is dropped when the function returns, leaving a dangling reference","Fn traits forbid borrowing","The closure type is too large"],1,"The returned closure would outlive the stack frame that owns the borrowed local."),l('Given `let text = String::from("hi"); let show = || println!("{text}");`, what does show capture, which Fn trait does it implement, and what changes with `move`?',"Without move, show captures `text` by shared reference because it only reads it, and implements Fn. The original text remains owned by the outer binding and cannot be mutated while show is live. With move, show owns text; the outer binding is moved and unusable, but the closure can outlive the scope and still implements Fn because it only reads its owned capture.","Separate who owns the capture from how the body uses it."),c(["Write three closures over the same integer: one reads it, one mutates it, one consumes a String. Name the Fn trait each implements.","Return a move closure that adds a captured amount; call it after the original amount goes out of scope.","Reproduce E0373, fix it with move, then explain what the caller can no longer observe."]),d("Deep Lab \xB7 Capture a factor","Capture factor = 3 in a closure, scale [1, 2, 3], and print [3, 6, 9].",`let factor = 3;
// Build a closure that multiplies by factor, then print the scaled values.
`,"[3, 6, 9]",["`let scale = |n: i32| n * factor;` borrows factor.","Use `{:?}` to print a Vec with brackets."],`let factor = 3;
let scale = |n: i32| n * factor;
let values: Vec<i32> = vec![1, 2, 3].iter().map(|n| scale(*n)).collect();
println!("{:?}", values);`,"The closure captures factor by shared reference because it only reads it. The compiler infers the smallest capture that satisfies the body, then checks it against Fn, FnMut, or FnOnce."),h(["Minutes 0-15: run the capture example and print which Fn trait you believe each closure implements; verify by passing each to a helper with a bound.","Minutes 15-35: reproduce E0373, fix it with move, then change the closure to mutate a captured counter and observe FnMut.","Minutes 35-55: write `apply_twice` and a `retry` helper that takes a fallible closure. Decide whether each should accept Fn, FnMut, or FnOnce.","Minutes 55-80: solve the compose-pipeline problem with closures, keeping the pipeline lazy until the final collect.","Minutes 80-100: answer the retrieval prompt from memory, then write down one API where accepting Fn would be too strict."]),u("chapter 13.1","The Book introduces closures through the Fn traits; this seminar adds capture inference, returned closures, and API design constraints.")],checkpoint:p("Capture add = 10 in a closure and use it to turn [1, 2, 3] into [11, 12, 13]. Print the vector.",`let add = 10;
// Build the closure, map the values, and print the vector.
`,"[11, 12, 13]",["The closure can take an i32 and return i32.","Use `map` on the vector and `collect` into a Vec."],`let add = 10;
let bump = |value: i32| value + add;
let values: Vec<i32> = vec![1, 2, 3].iter().map(|value| bump(*value)).collect();
println!("{:?}", values);`),problem:"rsd-08-compose-pipeline"},{id:"rsd-09-generics",title:"Seminar 09 \xB7 Generics are a contract, not copy-paste",summary:"Write generic functions and types whose bounds are exactly the capabilities the body needs, then reason about monomorphization, const generics, and blanket implementations.",level:"intermediate",minutes:110,language:"rust",tags:["Rust","Generics","Trait bounds","Const generics","Monomorphization"],objectives:["Write generic functions and structs with the smallest sufficient trait bounds.","Use where clauses, associated bounds, and const generics deliberately.","Explain monomorphization and its code-size and performance trade-offs."],sections:[e("Generics are often introduced as \u201Cwrite once, use with many types.\u201D That is true but incomplete. A generic function is a contract: the caller supplies a type, and the body may use only the capabilities promised by the bounds. The compiler checks the body against the contract once, then checks every call site against the same contract. Good generic code is not vague code; it is code with a precise list of requirements."),e("Start with a concrete function, then replace the specific type with a parameter and add bounds only as the compiler demands them. A bound is a promise to the body and a requirement on the caller. `T: PartialOrd` promises comparison; `T: Copy` promises that values can be copied out of a slice; `T: Display` promises formatting. Asking for `T: Clone + Debug + Serialize` when the body only compares values makes the function less reusable for no reason."),a(String.raw`fn largest<T: PartialOrd + Copy>(values: &[T]) -> Option<T> {
    let mut best = *values.first()?;
    for &value in &values[1..] {
        if value > best {
            best = value;
        }
    }
    Some(best)
}

fn main() {
    println!("{:?}", largest(&[4, 9, 2]));
    println!("{:?}", largest(&['a', 'z', 'm']));
}`,"The same function works for any type that can be compared and copied. Option handles the empty slice honestly."),e("Generic structs store a type parameter in their fields. An impl block can be generic over the same parameter or introduce its own bounds. The type parameter is part of the type\u2019s identity: `Pair<i32>` and `Pair<String>` are different types, and methods only exist where their impl bounds are satisfied. This is why a method can require `T: Display` even though the struct itself does not."),a(String.raw`struct Pair<T> {
    left: T,
    right: T,
}

impl<T: std::fmt::Display> Pair<T> {
    fn show(&self) -> String {
        format!("{} and {}", self.left, self.right)
    }
}

fn main() {
    let numbers = Pair { left: 2, right: 3 };
    let words = Pair { left: "rust", right: "deep" };
    println!("{}", numbers.show());
    println!("{}", words.show());
}`,"The impl block, not the struct, requires Display. Pair can still exist for types that are not displayable."),e("A `where` clause is the same bound list with more room. It is particularly useful when a function has several parameters and the inline signature would become a wall of angle brackets. Bounds can also mention associated types, such as `I: Iterator<Item = u32>`, which says more than `I: Iterator` and lets the body use the item as a u32."),a(String.raw`fn sum_all<I>(values: I) -> u32
where
    I: IntoIterator<Item = u32>,
{
    values.into_iter().sum()
}

fn first<const N: usize>(values: [i32; N]) -> Option<i32> {
    values.first().copied()
}

fn main() {
    println!("{}", sum_all(vec![1, 2, 3]));
    println!("{:?}", first([7, 8, 9]));
    println!("{:?}", first::<0>([]));
}`,"IntoIterator accepts vectors, arrays, and many other sequences. The const parameter N keeps the array length in the type."),e("Const generics let the length of an array be a compile-time parameter. `fn first<const N: usize>(values: [i32; N])` accepts arrays of any length while preserving the length in the type. Monomorphization creates a separate version for each N, which is fast but can grow the binary. Use const generics when the length is genuinely part of the type and operations depend on it; do not use them to avoid writing a slice parameter."),n("Under the hood \xB7 monomorphization and code size","Rust generics are monomorphized: for each concrete set of type parameters, the compiler generates a specialized version of the function. This enables inlining and removes dynamic dispatch, but it can increase compile time and binary size. A generic function called with twenty types may become twenty functions. Trait objects (`dyn Trait`) do the opposite: one function, a vtable lookup at runtime. Neither is universally better; choose based on hot-path performance, code-size pressure, and whether the concrete type must be erased.","note"),e("Blanket implementations apply a trait to every type that satisfies a bound. They are powerful and dangerous: `impl<T: Display> MyTrait for T` claims every displayable type, including future types in downstream crates, and can prevent a more specific implementation. Coherence rules exist to keep that promise predictable. Prefer a blanket impl when the behavior is truly universal for the bound; prefer a local impl when the behavior is about your type."),e("The most common generic error is not a missing bound but an over-broad one. If the body compares values, ask for `PartialOrd`, not `Ord`; if it copies, ask for `Copy`, not `Clone`; if it only reads, take `&T`, not `T`. A smaller bound admits more callers and communicates more precisely what the function does. The compiler will tell you when you have asked for too little; it will rarely tell you when you have asked for too much."),o(String.raw`fn largest<T: PartialOrd>(values: &[T]) -> T {
    let mut best = values[0];
    for &value in &values[1..] {
        if value > best {
            best = value;
        }
    }
    best
}

fn main() {
    println!("{}", largest(&[4, 9, 2]));
}`,"error[E0508]: cannot move out of type `[T]`, a non-copy slice. The body wants to copy values out, but the bound only promises comparison."),e("The repair is to add `Copy` or to avoid copying by returning a reference or cloning explicitly. Which is better depends on the contract: a function that returns an owned value should require the type to be copyable or cloneable; a function that only needs to inspect values can return `&T` and require no ownership bound at all. Do not add `Copy` reflexively if a borrow would express the same result."),n("Design review \xB7 generic or concrete?","Generics are an implementation detail until they appear in a public signature. A public generic function is a promise to support every type that satisfies its bounds, including types you have never seen. If the set of supported types is small and closed, an enum or a trait object may communicate the API more honestly. If the function is a pure algorithm over a capability, generics are the right seam. Document the bounds in terms of behavior, not compiler syntax.","note"),t("Which bound is the smallest for a function that only compares values?",["T: Ord","T: PartialOrd","T: Eq","T: Copy"],1,"Comparison with > needs PartialOrd; Ord is a stronger total-order promise the body may not need."),t("What does monomorphization produce?",["One dynamic dispatch table for every type","A specialized copy of the generic code for each concrete type","A runtime type check","A macro expansion at the call site"],1,"The compiler generates concrete versions for each set of type parameters."),t("Why is a blanket impl risky?",["It is slower at runtime","It claims every type satisfying the bound, including future downstream types","It cannot use generics","It disables monomorphization"],1,"A blanket impl is a very broad promise and can conflict with more specific implementations."),l("Explain the difference between `T: PartialOrd + Copy`, `T: PartialOrd`, and a slice parameter `&[T]` in terms of what the caller must provide and what the body may do.","`PartialOrd + Copy` lets the body compare values and copy them out, so the caller must provide a copyable ordered type. `PartialOrd` alone allows comparison but not moving values out of the slice, so the body must borrow. A `&[T]` parameter is about borrowing the sequence, independent of T\u2019s traits; the body can read elements but cannot own them without an additional bound.","Separate the ownership of the sequence from the capabilities of the element."),c(["Write `largest` with the smallest bounds you can; add `Copy` only after the compiler proves it is needed.","Turn a concrete `sum_i32` into a generic `sum_all<I: IntoIterator<Item = i32>>`.","Use a const generic to write `first` for arrays of any length, then compare it with a slice version."]),d("Deep Lab \xB7 Largest, generically","Write `fn largest<T: PartialOrd + Copy>(values: &[T]) -> T` and print the largest of [4, 9, 2].",`// Define largest, then print largest(&[4, 9, 2]).
`,"9",["Start with `values[0]`, then compare each remaining value.","The bounds allow `>` and copying values out of the slice."],`fn largest<T: PartialOrd + Copy>(values: &[T]) -> T {
    let mut best = values[0];
    for &value in values {
        if value > best {
            best = value;
        }
    }
    best
}

println!("{}", largest(&[4, 9, 2]));`,"Generic bounds describe exactly what the body needs. PartialOrd + Copy is the smallest contract that lets this function compare and return a value."),h(["Minutes 0-15: run the largest example with integers and chars; then remove Copy and read the compiler error.","Minutes 15-35: write Pair and add a method that requires Display only on the impl block.","Minutes 35-55: implement a const-generic first and a slice-based first. Compare call sites and binary behavior.","Minutes 55-80: solve generic-median with a generic helper; keep the public problem signature concrete.","Minutes 80-100: answer the retrieval prompt from memory, then audit one generic function you have written for an unnecessarily strong bound."]),u("chapter 10.1\u201310.2","The Book covers generic data types and traits; this seminar adds const generics, blanket impls, and code-size trade-offs.")],checkpoint:p("Write `fn identity<T>(value: T) -> T` and print the result of identity(7).",`// Define identity and print identity(7).
`,"7",["The parameter and return type use the same T.","Return the value without a semicolon."],`fn identity<T>(value: T) -> T {
    value
}

println!("{}", identity(7));`),problem:"rsd-09-generic-median"},{id:"rsd-10-traits",title:"Seminar 10 \xB7 Traits are capabilities, not inheritance",summary:"Define behavior contracts, choose associated types or generic parameters, and decide between static dispatch with impl Trait and dynamic dispatch with trait objects.",level:"intermediate",minutes:115,language:"rust",tags:["Rust","Traits","Dynamic dispatch","Object safety","Coherence"],objectives:["Define and implement traits with required and default methods.","Choose between associated types, generic parameters, and trait objects.","Explain object safety and coherence well enough to diagnose common errors."],sections:[e("A trait is a capability: a set of methods a type promises to provide. It is not a base class and it does not create an is-a hierarchy. A `Square` can implement `Area` without inheriting fields or constructors; a function can accept `impl Area` without knowing whether the concrete value is a square, a circle, or a future type. This is composition at the level of behavior, and it is the main reuse mechanism in Rust."),e("A trait declaration lists required methods and may provide default method bodies. An impl supplies the required methods and may override defaults. Defaults are useful when one method can be defined in terms of another, but they are not a place to hide expensive work: a caller reading the trait should be able to predict what a default does."),a(String.raw`trait Area {
    fn area(&self) -> i32;

    fn describe(&self) -> String {
        format!("area={}", self.area())
    }
}

struct Square {
    side: i32,
}

impl Area for Square {
    fn area(&self) -> i32 {
        self.side * self.side
    }
}

fn main() {
    let square = Square { side: 4 };
    println!("{}", square.describe());
}`,"describe has a default body that calls the required area method. Square only supplies area."),e("An associated type is a type placeholder that belongs to the implementation. `Iterator` uses `type Item`; each iterator chooses its item type once, and the trait\u2019s methods can refer to it. A generic parameter on the trait, such as `trait Converter<T>`, allows one type to implement the trait many times with different parameters. Use an associated type when there is one natural output per implementor; use a generic parameter when multiple implementations with different inputs are meaningful."),a(String.raw`trait Container {
    type Item;

    fn first(&self) -> Option<&Self::Item>;
}

impl Container for Vec<i32> {
    type Item = i32;

    fn first(&self) -> Option<&Self::Item> {
        self.as_slice().first()
    }
}

fn main() {
    let values = vec![10, 20];
    println!("{:?}", values.first());
}`,"The associated type says a Vec<i32> container has one item type: i32."),e("There are two ways to accept a trait in a function. `impl Trait` is static dispatch: the compiler monomorphizes a version for each concrete type, which allows inlining and avoids a vtable. `&dyn Trait` or `Box<dyn Trait>` is dynamic dispatch: one function, a vtable lookup per call, and the concrete type erased. Use static dispatch for hot paths and small closed sets; use dynamic dispatch when the set of implementations is open, heterogeneous, or must be stored in one collection."),a(String.raw`trait Area {
    fn area(&self) -> i32;
}

struct Square {
    side: i32,
}

struct Rect {
    width: i32,
    height: i32,
}

impl Area for Square {
    fn area(&self) -> i32 {
        self.side * self.side
    }
}

impl Area for Rect {
    fn area(&self) -> i32 {
        self.width * self.height
    }
}

fn total_static<T: Area>(items: &[T]) -> i32 {
    items.iter().map(Area::area).sum()
}

fn total_dynamic(items: &[Box<dyn Area>]) -> i32 {
    items.iter().map(|item| item.area()).sum()
}

fn main() {
    let rectangles = [Rect { width: 2, height: 3 }];
    println!("{}", total_static(&rectangles));

    let shapes: Vec<Box<dyn Area>> = vec![
        Box::new(Square { side: 3 }),
        Box::new(Rect { width: 2, height: 4 }),
    ];
    println!("{}", total_dynamic(&shapes));
}`,"The static version accepts one concrete type per call; the dynamic version stores different concrete types together."),e("Object safety determines whether a trait can be used as `dyn Trait`. Methods that return `Self`, take `self` by value without a `where Self: Sized` escape, or use generic parameters make a trait non-object-safe by default, because the vtable cannot know the concrete return type or instantiate every generic combination. Associated types are allowed when specified in the object type, such as `dyn Iterator<Item = u8>`."),n("Under the hood \xB7 vtables and monomorphization","A `&dyn Trait` is a fat pointer: a data pointer plus a pointer to a vtable of function pointers and layout information. Each call goes through the vtable, which inhibits some inlining and costs an indirect branch. `impl Trait` parameters are monomorphized like generics, so the call is direct and inlineable but the binary may contain many copies. Neither cost is visible in the source; choose based on whether the type set is known at compile time and whether the call is hot.","note"),e("Coherence is the rule that prevents two crates from implementing the same trait for the same type in incompatible ways. You may implement a trait for your type, or your trait for a foreign type, but not a foreign trait for a foreign type. This is why you cannot add `Display` to `Vec<T>` in your crate. The orphan rule keeps every implementation globally unique, at the cost of needing a newtype wrapper when you want to extend a foreign type with a foreign trait."),o(String.raw`trait Cloneable {
    fn duplicate(&self) -> Self;
}

fn main() {
    let items: Vec<Box<dyn Cloneable>> = Vec::new();
    println!("{}", items.len());
}`,"error[E0038]: the trait `Cloneable` cannot be made into an object because method `duplicate` returns `Self`. The vtable cannot know the concrete return type."),e("The repair is to change the method so it does not mention `Self` in a way the vtable cannot support, or to keep the trait generic and use static dispatch. Returning `Box<dyn Cloneable>` is object-safe if the method is designed that way, but it also allocates. The deeper question is whether cloning through a trait object is the right abstraction; often a separate factory or an enum of concrete types is clearer."),n("Design review \xB7 extension traits","An extension trait adds methods to a type you do not own, such as `trait StrExt { fn shout(&self) -> String; } impl StrExt for str { ... }`. It keeps the method near your domain and avoids a free function with an awkward name. Keep extension traits small, give them a focused name, and avoid implementing them for every `T` with a blanket impl unless the method is genuinely universal. A newtype is often better when you need to change behavior, not just add a convenience.","note"),t("When should a trait use an associated type rather than a generic parameter?",["When one implementor has one natural output type","When every implementor must use the same type","When the trait has no methods","When dynamic dispatch is impossible"],0,"An associated type fixes one output per implementation; a generic parameter allows multiple implementations with different type arguments."),t("Which call is dynamically dispatched?",["`fn f<T: Area>(value: T)`","`fn f(value: &dyn Area)`","`fn f(value: impl Area)`","`fn f(value: &Square)`"],1,"&dyn Area goes through a vtable at runtime; the others are static or concrete."),t("Why can a trait method returning Self block object safety?",["Self is always Copy","The vtable cannot know the concrete return type","Self requires a heap allocation","Traits cannot return values"],1,"dyn Trait erases the concrete type, so a method that returns Self has no single return type the vtable can promise."),l("Explain the difference between `impl Trait`, a generic parameter, and `dyn Trait` at a call site, and give one reason to choose each.","`impl Trait` and a generic parameter are both static dispatch: the compiler generates a specialized function for the concrete type, allowing inlining and no vtable. `impl Trait` is convenient in argument and return position; a named generic parameter is useful when the type must be mentioned in bounds or stored. `dyn Trait` erases the concrete type behind a fat pointer and uses a vtable, which allows heterogeneous collections and smaller code at the cost of an indirect call and object-safety restrictions.","Ask whether the concrete type is known at the call site and whether the set of types is open."),c(["Add a Triangle variant to the Area example and implement the trait without changing the generic total function.","Convert total_static to total_dynamic and explain what changes at the call site and in the binary.","Write a small extension trait for str that adds a shout method; then explain why a newtype might be better."]),d("Deep Lab \xB7 Share a trait","Define a trait Area with `fn area(&self) -> i32`, implement it for `Square { side: i32 }`, and print the area of side 4.",`// Define Area, implement it for Square, then print the area.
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
println!("{}", square.area());`,"A trait names behavior, and an impl supplies it. The caller depends on the capability, not the concrete type, which is the seam that makes code testable and extensible."),h(["Minutes 0-15: run the Area example with a default method; add a second shape and print both descriptions.","Minutes 15-35: convert the static total to a dynamic collection of Box<dyn Area>; explain the trade-off.","Minutes 35-55: reproduce E0038 with a Self-returning method, then redesign the trait to be object-safe.","Minutes 55-80: solve trait-budget with a trait, a parser, and a total. Keep the public function signature concrete.","Minutes 80-105: answer the retrieval prompt from memory, then write a short API review of a trait you have designed."]),u("chapters 10.2\u201310.3 and 17.2","The Book covers traits, trait bounds, and trait objects; this seminar adds associated types, coherence, and object-safety diagnosis.")],checkpoint:p('Define a trait Shout with `fn shout(&self) -> String`, implement it for str, and print "rust".shout().',`// Define Shout for str and print "rust".shout().
`,"RUST",["The receiver is `&self`.","Use `to_uppercase` to build the String."],`trait Shout {
    fn shout(&self) -> String;
}

impl Shout for str {
    fn shout(&self) -> String {
        self.to_uppercase()
    }
}

println!("{}", "rust".shout());`),problem:"rsd-10-trait-budget"}];var q=[{id:"rsd-11-lifetimes",title:"Seminar 11 \xB7 Lifetimes are relationships, not durations",summary:"Read a lifetime as a promise about which input a borrow is tied to, apply elision, store borrows in structs, and know when the honest answer is to own the data.",level:"intermediate",minutes:110,language:"rust",tags:["Rust","Lifetimes","Borrowing","Cow"],objectives:["Explain a lifetime as a relationship between references rather than a wall-clock duration.","Apply the three elision rules and identify when an annotation is genuinely required.","Store a borrow in a struct and state the lifetime bound the struct needs.","Choose between returning a borrow, returning an owned value, and using Cow."],sections:[e("A lifetime is not a timer. It is a region of code in which the compiler can prove a reference is valid. The annotation `'a` does not extend a value or make it live longer; it records that two references are related. When a function returns `&'a str`, it promises that the returned borrow is valid wherever the input borrow it came from is valid. That is a proof obligation, and the body must satisfy it without borrowing anything shorter-lived."),e("The first useful question is not \u201Chow long does this live?\u201D but \u201Cwhat is this borrow tied to?\u201D A slice of a `String` is tied to that `String`. A reference returned from a function with one input reference is tied to that input. A struct field holding a reference is tied to whatever owns the referenced data. Once you can name the owner, the annotation usually writes itself."),a(String.raw`fn first_word<'a>(text: &'a str) -> &'a str {
    text.split_whitespace().next().unwrap_or("")
}

fn main() {
    let sentence = String::from("borrow the value");
    let word = first_word(&sentence);
    println!("{}", word);
}`,"The output borrow is tied to the input borrow. The annotation adds no runtime work; it only states the relationship the body already has."),e("Most functions need no annotation. Three elision rules do the bookkeeping. Each input reference gets its own lifetime parameter. If there is exactly one input reference, the output reference gets that lifetime. If there is a `&self` or `&mut self` receiver, the output reference gets the lifetime of self. When none of these rules can choose, the compiler asks you to state the relationship explicitly."),a(String.raw`struct Excerpt<'a> {
    part: &'a str,
}

impl<'a> Excerpt<'a> {
    fn announce(&self) -> &'a str {
        self.part
    }
}

fn main() {
    let novel = String::from("Call me Ishmael. Some years ago...");
    let first = novel.split('.').next().unwrap_or("");
    let excerpt = Excerpt { part: first };
    println!("{}", excerpt.announce());
}`,"The struct cannot outlive the text it borrows. The impl block repeats the parameter because the type itself is parameterized by it."),e("A struct with a reference is a borrowed view, not an owner. That is often exactly what you want: a parser can return an AST full of slices into the source, and a report can borrow names from a configuration map without cloning every one. The restriction is that the borrowed view cannot escape the owner. If the view must outlive the owner, or cross a thread boundary with no shared scope, own the data with `String`, `Vec<T>`, or `Cow`."),n("Under the hood: erasure and covariance","Lifetimes are erased before code generation, so annotations do not change the runtime representation of a reference. The borrow checker infers a region for every borrow from its uses; non-lexical lifetimes let that region end at the last use instead of the closing brace. Shared references are covariant in their lifetime: a longer shared borrow can be used where a shorter one is expected. Mutable references are covariant in the borrow but invariant in the pointed-to type, which is why some substitutions that look harmless are rejected. Variance is the formal reason a `&mut &'long str` cannot be treated as a `&mut &'short str`.","note"),e("`'static` is the most misunderstood lifetime. For a reference, it means the referent is valid for the whole program; string literals qualify because their bytes are in the binary. For a type parameter, `T: 'static` means T contains no borrows shorter than the program. `String`, `Vec<u8>`, and a struct of owned fields all satisfy it even though they are dropped at runtime. This is why `thread::spawn` requires `T: 'static`: the thread may outlive the stack frame that created its closure, so the closure cannot borrow that frame."),t("What does `fn longest(a: &str, b: &str) -> &str` need before it can compile?",["Nothing; elision always handles two inputs","A lifetime parameter tying the output to a or b","A static lifetime on both inputs","A Box around the return value"],1,"With two input references and one output reference, elision cannot choose a source, so the signature must state which input the output is tied to."),e("The classic failure is returning a reference to a local. A function cannot lend out data it owns on its stack, because the stack frame dies when the function returns. There are three honest repairs: return an owned value, take a reference from the caller and tie the output to it, or return an owning smart pointer. Reaching for `Box::leak` turns a lifetime question into a memory leak; it compiles, but it is rarely the design you want."),o(String.raw`fn longest(a: &str, b: &str) -> &str {
    if a.len() > b.len() { a } else { b }
}

fn main() {
    println!("{}", longest("rust", "go"));
}`,"error[E0106]: missing lifetime specifier. The help line shows the required shape: `<'a>(a: &'a str, b: &'a str) -> &'a str`."),e("`Cow<'a, str>` is the bridge between borrowed and owned text. It is an enum with `Borrowed(&'a str)` and `Owned(String)`, so a function can return the input unchanged without allocating, or allocate only when it must transform the text. This keeps the fast path allocation-free while giving the caller a value that can outlive the input when necessary. The cost is one extra branch when reading and a type that is slightly noisier at the boundary."),a(String.raw`use std::borrow::Cow;

fn normalize(text: &str) -> Cow<'_, str> {
    if text.contains(' ') {
        Cow::Owned(text.replace(' ', "-"))
    } else {
        Cow::Borrowed(text)
    }
}

fn main() {
    println!("{}", normalize("rust"));
    println!("{}", normalize("deep rust"));
}`,"The first call borrows the input; the second allocates because it changes the text. The caller does not need to know which branch ran."),n("From another language: proof instead of garbage collection","JavaScript, Python, and Ruby keep borrowed data alive through garbage collection, so a returned reference is just another object and no lifetime appears in the type. C and C++ let a pointer outlive its allocation and call the result undefined behaviour. Rust moves the proof into the type system. The annotation is the part of the safety argument the compiler cannot infer from the body alone, not ceremony added for its own sake.","note"),t("What does `T: 'static` mean for a generic type parameter?",["Values of T are never dropped","T contains no borrows shorter than the program","T must be a string literal","T must be Copy"],1,"The bound rules out short-lived borrows inside T. An owned String satisfies it without living forever."),l("State the three elision rules, then explain why `first_word` compiles without an annotation while `longest` does not.","Each input reference gets its own lifetime; one input reference gives the output that lifetime; a self receiver gives the output the lifetime of self. `first_word` has one input, so the second rule supplies the output lifetime. `longest` has two inputs and an output reference, so no rule can choose which input the output is tied to and an explicit annotation is required.","Count the input references first, then ask which input could safely own the output."),c(["Delete the annotation from `first_word`, run the compiler, and explain why it still compiles.","Write `longest` without annotations, read E0106, then add the smallest annotation that works.","Store a borrowed sentence in a struct, then try to use the struct after the String is dropped and read the error."]),d("Lifetime Lab \xB7 Borrow the first word","Define `fn first_word<'a>(text: &'a str) -> &'a str` and print the first word of \"borrow the value\". Do not allocate a new String.",`// Define first_word, then print its result.
`,"borrow",["`split_whitespace().next()` yields an `Option<&str>`.",'Use `unwrap_or("")` for the empty case.'],`fn first_word<'a>(text: &'a str) -> &'a str {
    text.split_whitespace().next().unwrap_or("")
}

let sentence = String::from("borrow the value");
println!("{}", first_word(&sentence));`,"The lifetime tells the compiler that the returned slice is a view into the input. The function allocates nothing, and the caller keeps ownership of the sentence."),h(["Minutes 0-15: run the first_word example, then remove the annotation and explain why it still compiles.","Minutes 15-35: write `longest`, trigger E0106, and repair it with one shared lifetime. Then write the version that returns String and compare the contracts.","Minutes 35-60: complete the Lifetime Lab and the graded borrowed-split problem. Test a multi-byte string so a byte index cannot silently split a character.","Minutes 60-85: build the Excerpt struct, drop the owner before the excerpt, and read the borrow error. Then rewrite the view with Cow and explain which call allocates.","Minutes 85-110: answer the retrieval prompt from memory, then read the Reference section on lifetime elision and write down one case where an annotation is still required."]),t("When a method takes `&self` and returns `&str`, which lifetime does the output receive?",["A fresh anonymous lifetime","The lifetime of self","Static","The lifetime of the first parameter after self"],1,"The third elision rule ties the output to the self borrow, so the returned slice cannot outlive the receiver."),u("chapter 10.3","The Reference has the formal rules for elision, variance, and higher-ranked lifetimes.")],checkpoint:p("Write `fn first_word<'a>(text: &'a str) -> &'a str` and print the first word of \"borrow the value\".",`// Define first_word, then print its result.
`,"borrow",["`split_whitespace().next()` returns Option<&str>.",'Use unwrap_or("") for the empty case.'],`fn first_word<'a>(text: &'a str) -> &'a str {
    text.split_whitespace().next().unwrap_or("")
}

let sentence = String::from("borrow the value");
println!("{}", first_word(&sentence));`),problem:"rsd-11-borrowed-split"},{id:"rsd-12-errors",title:"Seminar 12 \xB7 Errors are values with a recovery story",summary:"Design failures as data, use ? without losing the cause, choose panic or Result deliberately, and draw error boundaries that keep context intact.",level:"intermediate",minutes:110,language:"rust",tags:["Rust","Result","Option","Error design"],objectives:["Choose Option, Result, or panic from the caller recovery story.","Use ? with From conversions and preserve error context at boundaries.","Define a custom error enum and implement Display and Error.","Explain when Box<dyn Error> is the right boundary type and when it is too vague."],sections:[e("An error is not an apology printed at the end of a program. It is a value that says what went wrong and what the caller can do about it. Rust makes that value explicit: `Option` for absence, `Result` for an operation that can fail with a reason, and panic for a broken invariant. The first design question is not which type to use, but who can recover. If the caller can retry, choose a different input, or report a useful message, return a value. If continuing would violate an invariant the program depends on, panic."),e("`Option<T>` is the right type when the only interesting fact is presence. Looking up a key that may be absent does not need an error message. `Result<T, E>` is right when the caller needs to know why. Parsing a number can fail because the text is empty, contains a sign in the wrong place, or overflows the target type; those are different recovery stories. A function that returns `Result<T, ()>` has thrown away the story and forced the caller to guess."),a(String.raw`fn parse_port(text: &str) -> Result<u16, String> {
    let port = text
        .trim()
        .parse::<u16>()
        .map_err(|error| format!("invalid port {text:?}: {error}"))?;
    if port == 0 {
        return Err(String::from("port 0 is reserved"));
    }
    Ok(port)
}

fn main() {
    println!("{:?}", parse_port("8080"));
    println!("{:?}", parse_port("nope"));
}`,"The ? returns early on a parse error, and map_err adds the input that the low-level parse error does not know about."),e("The `?` operator is a typed early return. In a function returning `Result<T, E>`, `expr?` evaluates expr, returns `Err(error)` after converting the error with `From`, or produces the `Ok` value. That conversion is the seam that lets a function use several lower-level error types without writing a match at every call. It also means the function signature owns the error vocabulary: callers see one error type, not every implementation detail that happened to leak out."),a(String.raw`use std::num::ParseIntError;

#[derive(Debug)]
enum ConfigError {
    MissingValue(String),
    InvalidNumber { key: String, source: ParseIntError },
}

fn parse_line(line: &str) -> Result<(&str, i64), ConfigError> {
    let (key, value) = line
        .split_once('=')
        .ok_or_else(|| ConfigError::MissingValue(line.to_string()))?;
    let number = value
        .trim()
        .parse::<i64>()
        .map_err(|source| ConfigError::InvalidNumber {
            key: key.to_string(),
            source,
        })?;
    Ok((key.trim(), number))
}

fn main() {
    println!("{:?}", parse_line("workers=4"));
    println!("{:?}", parse_line("workers=four"));
}`,"The error enum keeps the key and the original ParseIntError. The caller can match the case without parsing a string."),e("A custom error enum is the right shape for a library with a small, stable set of failures. It gives callers exhaustive matching and lets the compiler warn when a new variant is added. Implement `Display` for humans and `std::error::Error` for interoperability. Keep the source error inside the variant when the cause matters; replacing it with a string loses the chain that tools like `source()` are designed to walk."),n("Under the hood: error enums are just enums","A `Result<T, E>` is an enum with `Ok(T)` and `Err(E)` variants. `Option<&T>` can use the null pointer bit pattern for `None`, and `Result<&T, ()>` can use it for `Err(())`; a larger error type such as `NonZeroU32` may prevent that reuse. The language does not promise a particular layout. `?` desugars to a match with a `From::from` call on the error path. There is no exception table and no hidden allocation; the error is returned through the normal ABI, and the happy path usually carries no runtime cost beyond the tag.","note"),e("A boundary is where a low-level error becomes a product-level message. Inside a parser, `ParseIntError` is useful. At the top of a CLI, the user needs the file, line, and field that failed. Map the error at the boundary, not at every layer: lower layers keep precise causes, and the boundary adds the context only it possesses. A library that returns `Box<dyn Error>` from every public function has erased the vocabulary callers need to recover. A binary that returns `Box<dyn Error>` from `main` is often fine, because the only remaining consumer is the operating system and the human reading stderr."),o(String.raw`fn main() {
    let value: i32 = "42".parse()?;
    println!("{}", value);
}`,"error[E0277]: the `?` operator can only be used in a function that returns Result or Option. main returns (). Either handle the error with match/unwrap_or, or return Result<(), Box<dyn Error>> from main."),e("`panic!` is for bugs and violated invariants, not for expected input. Indexing past the end of a slice, unwrapping a `None` that the type system could not rule out, and asserting an internal invariant are all panics. They unwind by default, running destructors, or abort immediately if the profile says so. A panic that crosses an FFI boundary is undefined behaviour unless it is caught, and a panic in a library that promised not to panic is a contract violation. Document panic conditions, and prefer `Result` at every boundary a caller can influence."),a(String.raw`fn average(values: &[i32]) -> Result<f64, String> {
    if values.is_empty() {
        return Err(String::from("average needs at least one value"));
    }
    let total: i32 = values.iter().sum();
    Ok(total as f64 / values.len() as f64)
}

fn main() {
    println!("{:?}", average(&[2, 4, 6]));
    println!("{:?}", average(&[]));
}`,"The empty slice is normal input, not a bug, so the function returns a recoverable error instead of panicking."),n("From another language: exceptions are not the only model","JavaScript, Python, and Ruby use exceptions for both expected and unexpected failures, and an uncaught exception unwinds to the top. Go returns an error value beside every result and relies on the caller to check it. Rust uses Result for recoverable failures, panic for bugs, and ? for concise propagation. The important difference is that a Result is visible in the type, so a caller cannot forget that a function can fail.","note"),t("When is panic the right choice?",["When a file is missing","When user input is malformed","When an internal invariant is violated and continuing would be unsound or meaningless","Whenever a function returns Option"],2,"Panic is for bugs and broken invariants. Expected failures such as missing files or bad input should be Result values the caller can handle."),l("Explain what ? does, including the From conversion, and why a boundary should add context rather than replace the cause.","? evaluates the expression, returns Err early after converting the error with From, and otherwise yields the Ok value. The From conversion lets a function use several lower-level error types while exposing one error vocabulary. A boundary should wrap the cause with information only it knows, such as the file and field, so callers and tools can still walk the source chain.","Trace the happy path and the error path separately, then ask who knows the missing context."),c(["Write a function returning Result<i32, ParseIntError>, call it with ?, then add a map_err that names the input.","Define a two-variant error enum, implement Display, and match it exhaustively at the call site.","Change a panicking unwrap into a Result and make main print the error and exit with a nonzero status."]),d("Error Lab \xB7 Recoverable parse",'Parse the text "42" as an i32, use match to print the number on Ok or "invalid" on Err, and print the result.',`let text = "42";
// Match text.parse::<i32>() and print the result.
`,"42",["`parse` returns `Result<i32, ParseIntError>`.","Use `Ok(value)` and `Err(_)` arms."],`let text = "42";
match text.parse::<i32>() {
    Ok(value) => println!("{}", value),
    Err(_) => println!("invalid"),
}`,"A Result is an ordinary enum. Matching it is a complete error strategy; every other choice, including unwrap, is a decision about what to do with the failure case."),h(["Minutes 0-15: run the parse_port example, then change the error type to a custom enum and print both variants.","Minutes 15-35: write parse_line and add a source field that keeps the ParseIntError. Implement Display and Error for the enum.","Minutes 35-60: complete the Error Lab and the graded config problem. Decide where the boundary adds the file or key context.","Minutes 60-85: deliberately trigger the ? in main error, then repair it by returning Result<(), Box<dyn Error>> and by matching locally. Compare the two messages.","Minutes 85-110: answer the retrieval prompt, then write a short policy for your own code: which failures are panics, which are Results, and where the boundary lives."]),t("What does Box<dyn Error> at a library boundary cost the caller?",["Nothing; it preserves every concrete error type","The caller loses the concrete error vocabulary and must downcast or print it","It makes errors Copy","It prevents ? from working"],1,"The box erases the concrete type. That is convenient at a binary boundary but too vague for a library whose callers need to match and recover."),t("Which error type should a library expose when callers need to match specific failures?",["A formatted String","A custom error enum with meaningful variants","Box<dyn Error> for every public function","() so the caller can ignore the cause"],1,"A custom enum preserves the concrete cases callers need to match, while still implementing Display and Error for reporting."),u("chapter 9","Chapter 9 covers recoverable errors, panic, and propagating with ?. The standard library Error trait is the interoperability contract.")],checkpoint:p('Parse the text "7" into an i32 and print the value, using match to handle the Result.',`let text = "7";
// Match text.parse::<i32>() and print the value.
`,"7",["Match Ok(value) and Err(_).","Print the value inside the Ok arm."],`let text = "7";
match text.parse::<i32>() {
    Ok(value) => println!("{}", value),
    Err(_) => println!("invalid"),
}`),problem:"rsd-12-config-errors"},{id:"rsd-13-smart-pointers",title:"Seminar 13 \xB7 Ownership has escape hatches, with receipts",summary:"Use Box, Rc, Arc, RefCell, Cell, and Weak deliberately; understand what each one adds, what it costs, and when shared ownership is the wrong design.",level:"intermediate",minutes:115,language:"rust",tags:["Rust","Box","Rc","RefCell","Interior mutability"],objectives:["Choose the cheapest smart pointer that satisfies an ownership requirement.","Explain Rc versus Arc and when atomic reference counting is necessary.","Use RefCell for checked interior mutability and describe its runtime failure mode.","Break reference cycles with Weak and explain why cycles leak under Rc."],sections:[e("Ownership is a default, not a religion. Some data genuinely needs an owner on the heap, several owners, or mutation through a shared handle. Rust gives you opt-in tools for each case, and every tool has a receipt: an allocation, a reference count, a runtime borrow check, or an atomic operation. The skill is to pick the cheapest receipt that tells the truth about your design."),e("`Box<T>` is the simplest escape hatch: one owner, heap allocation, fixed size on the stack. It is how a recursive type gets a known size, how a large value is moved without copying its bytes, and how a trait object is owned. Boxing does not add shared ownership or mutability. If a `Box` is the answer, the ownership story is still exactly one owner, just not on the stack."),a(String.raw`enum List {
    Cons(i32, Box<List>),
    Nil,
}

fn sum(list: &List) -> i32 {
    match list {
        List::Cons(value, next) => value + sum(next),
        List::Nil => 0,
    }
}

fn main() {
    let list = List::Cons(1, Box::new(List::Cons(2, Box::new(List::Nil))));
    println!("{}", sum(&list));
}`,"The recursive variant needs indirection: without Box, the compiler would need an infinitely large enum."),e("`Rc<T>` adds shared ownership on one thread. Cloning an Rc increments a non-atomic count; the last clone drops the value. It is cheap but not thread-safe, which is why Rc is not Send. `Arc<T>` is the atomic version: cloning is more expensive, but the handle can cross threads. Use Rc when sharing stays inside one thread; use Arc when it does not. Choosing Arc \u201Cto be safe\u201D buys atomic operations you do not need and still does not give you mutable access."),a(String.raw`use std::rc::Rc;

fn main() {
    let shared = Rc::new(String::from("shared"));
    let first = Rc::clone(&shared);
    let second = Rc::clone(&shared);
    println!("{} {} {}", shared, first, second);
    println!("strong count: {}", Rc::strong_count(&shared));
}`,"All three handles point at one allocation. The count reaches three, then drops as each handle leaves scope."),e("Rc and Arc give shared read access, not mutation. For mutation through a shared handle you need interior mutability. `Cell<T>` is the cheapest form for Copy values: get, set, replace, with no runtime borrow flag. `RefCell<T>` gives references and enforces the borrowing rules at runtime: any number of `borrow()` calls or one `borrow_mut()`, never both. Violating that rule panics; it does not corrupt memory. That panic is a design signal, not a normal error path."),a(String.raw`use std::cell::RefCell;
use std::rc::Rc;

fn main() {
    let value = Rc::new(RefCell::new(0));
    let first = Rc::clone(&value);
    let second = Rc::clone(&value);
    *first.borrow_mut() += 1;
    *second.borrow_mut() += 1;
    println!("{}", value.borrow());
}`,"Each borrow_mut ends at the semicolon, so the two mutations do not overlap. Holding both guards at once would panic at runtime."),e("A cycle of Rc handles leaks. If A owns an Rc to B and B owns an Rc to A, each strong count stays above zero after the external handles disappear, so neither value is dropped. `Weak<T>` is the non-owning edge: it does not increment the strong count, and upgrading it returns Option<Rc<T>>. Use Weak for parent or observer links, and keep the owning edges acyclic. This is also the shape of a doubly linked list or a tree with parent pointers in safe Rust."),a(String.raw`use std::rc::{Rc, Weak};
use std::cell::RefCell;

struct Node {
    value: i32,
    parent: RefCell<Weak<Node>>,
}

fn main() {
    let parent = Rc::new(Node { value: 1, parent: RefCell::new(Weak::new()) });
    let child = Rc::new(Node { value: 2, parent: RefCell::new(Rc::downgrade(&parent)) });
    if let Some(up) = child.parent.borrow().upgrade() {
        println!("parent value: {}", up.value);
    }
    println!("parent strong count: {}", Rc::strong_count(&parent));
}`,"The child points at the parent weakly, so the parent does not stay alive just because the child exists."),n("Under the hood: counts, flags, and atomics","Rc and Arc store two counts beside the value: strong and weak. Rc uses plain integers, so it is not thread-safe; Arc uses atomic operations, which cost more on contended cores. RefCell stores a borrow flag and panics when a conflicting borrow is created; Cell does not track borrows because it never hands out references. Weak keeps the allocation alive but not the value, which is why upgrading after the last strong handle fails. A cycle of strong handles is a leak by construction, not a bug in the implementation.","note"),o(String.raw`use std::rc::Rc;

fn main() {
    let value = Rc::new(5);
    *value += 1;
    println!("{}", value);
}`,"error[E0594]: cannot assign to data in an Rc. Rc provides shared access; use RefCell or Cell inside the Rc when mutation is genuinely required."),e("The right question is not \u201Cwhich pointer is fastest?\u201D but \u201Cwhat ownership does this design actually need?\u201D A tree with one parent per node needs Box and references, not Rc. A graph with shared nodes may need Rc plus Weak. A configuration read by many threads needs Arc, and if it is immutable, that is the end of the story. Reach for RefCell only when mutation through a shared handle is a real requirement; otherwise the compile-time borrow checker is cheaper and clearer than a runtime panic."),n("From another language: shared mutable state is the default elsewhere","JavaScript, Python, and Ruby objects are reference-counted or garbage-collected and mutable by default, so sharing and mutation need no type-level ceremony. Rust makes shared ownership and interior mutability explicit because they weaken the aliasing guarantees the optimizer and the thread checker rely on. Rc and RefCell are not \u201Cthe easy version\u201D of ownership; they are a documented trade with a runtime cost and a narrower safety promise.","note"),t("Which combination supports mutation through a shared handle on one thread?",["Rc<T> alone","Arc<T> alone","Rc<RefCell<T>>","Box<T> alone"],2,"Rc provides shared ownership and RefCell provides runtime-checked interior mutability. Rc and Arc alone only give shared read access."),l("Explain the cost and the safety promise of Rc<RefCell<T>>, then say when you would choose Arc<Mutex<T>> instead.","Rc adds a non-atomic reference count, and RefCell adds a runtime borrow flag that panics on conflicting borrows. Together they allow shared mutation on one thread at the cost of reference counting and runtime checks. Arc<Mutex<T>> replaces both with atomic counting and a lock so the handle can cross threads; it is necessary when sharing is concurrent, and more expensive because of the atomics and synchronization.","Separate the ownership question from the mutation question, then add the thread question."),c(["Build a three-node Rc graph, print the strong count after each clone, then drop one handle and print it again.","Replace an Rc with an Arc and try to send it to a thread; then try the same with Rc and read the Send error.","Create a parent-child pair with a Weak parent link, drop the parent, and observe that upgrade returns None."]),d("Pointer Lab \xB7 Shared counter","Use Rc<RefCell<i32>> to create two handles to one counter. Increment through each handle once, then print the value.",`use std::cell::RefCell;
use std::rc::Rc;

let value = Rc::new(RefCell::new(0));
// Clone the handle, increment through each, then print the value.
`,"2",["Clone with `Rc::clone(&value)`.","Dereference the RefCell guard with `*handle.borrow_mut() += 1`."],`use std::cell::RefCell;
use std::rc::Rc;

let value = Rc::new(RefCell::new(0));
let first = Rc::clone(&value);
let second = Rc::clone(&value);
*first.borrow_mut() += 1;
*second.borrow_mut() += 1;
println!("{}", value.borrow());`,"Rc owns the shared allocation; RefCell owns the runtime borrow flag. The increments are sequential, so the borrow guards never overlap."),h(["Minutes 0-15: run the Box list and explain why the recursive variant needs indirection.","Minutes 15-35: build the Rc counter, print the strong count at three points, then try the same code with Arc and a thread.","Minutes 35-60: complete the Pointer Lab and the graded shared-tree problem. Use Rc and RefCell only where the tree genuinely needs shared edges.","Minutes 60-85: build a parent-child cycle with strong links, observe the leak with Rc::strong_count, then break it with Weak.","Minutes 85-115: answer the retrieval prompt, trigger the RefCell double-borrow panic, and write a short decision table for Box, Rc, Arc, Cell, and RefCell."]),t("What happens when two live RefCell borrow_mut guards overlap?",["A compile error","The second borrow panics at runtime","The value is cloned","The first borrow is silently dropped"],1,"RefCell enforces the aliasing rule at runtime; a conflicting borrow panics rather than allowing undefined behaviour."),t("Which smart pointer can be sent across threads and shared safely?",["Box<T> alone","Rc<T>","Arc<T>","RefCell<T> alone"],2,"Arc uses atomic reference counting and is Send when T is Send + Sync; Rc is explicitly not thread-safe."),u("chapter 15","Chapter 15 covers Box, Rc, RefCell, and reference cycles; Arc and Mutex appear with concurrency in chapter 16.")],checkpoint:p("Create an Rc<RefCell<i32>> holding 1, clone the handle, increment through the clone, and print the original handle.",`use std::cell::RefCell;
use std::rc::Rc;

let value = Rc::new(RefCell::new(1));
// Clone the handle, increment through it, then print the original.
`,"2",["Use `Rc::clone(&value)`.","Increment through `*clone.borrow_mut() += 1`."],`use std::cell::RefCell;
use std::rc::Rc;

let value = Rc::new(RefCell::new(1));
let clone = Rc::clone(&value);
*clone.borrow_mut() += 1;
println!("{}", value.borrow());`),problem:"rsd-13-rc-tree"},{id:"rsd-14-modules",title:"Seminar 14 \xB7 Modules and crates are architecture",summary:"Turn a file tree into a module graph, choose visibility that keeps options open, and use workspaces, features, docs, and semver as design tools.",level:"intermediate",minutes:105,language:"rust",tags:["Rust","Modules","Crates","Workspaces","API"],objectives:["Build and navigate a module tree with explicit visibility.","Choose between private, pub(crate), and pub for an item.","Split a project into workspace crates and use feature flags without breaking semver.","Write a public API surface and documentation that another crate can depend on."],sections:[e("A Rust program is a tree of modules, and that tree is the first architecture diagram. Before traits, before generics, before async, you decide what is public and what is allowed to change. A private item is an implementation detail; a `pub(crate)` item is shared inside the crate but invisible to users; a `pub` item is a contract you will have to version. The compiler enforces the boundary, so the diagram cannot drift away from the code."),e("The crate root is the outermost module. `mod foo;` looks for `foo.rs` or `foo/mod.rs`, and the contents of that file become a child module. Items in a child can see private items of its ancestors, which is why a parent can share a helper with its descendants without exposing it. Siblings cannot see each other\u2019s private items, so the tree is also a privacy boundary between unrelated features."),a(String.raw`mod text {
    pub fn slug(input: &str) -> String {
        input.trim().to_lowercase().replace(' ', "-")
    }

    fn normalize(input: &str) -> String {
        input.trim().to_string()
    }

    pub fn title(input: &str) -> String {
        normalize(input).to_uppercase()
    }
}

fn main() {
    println!("{}", text::slug("  Deep Rust  "));
    println!("{}", text::title("  deep rust  "));
}`,"slug and title are public; normalize stays private but is visible to its sibling functions inside text."),n("Under the hood: modules vanish at runtime","Modules, paths, `use`, and visibility are compile-time constructs. They do not allocate, dispatch, or appear in the binary. The compiler resolves each path through the module tree and checks that every item on the path is visible from the current module. A `pub use` is an alias in that tree, not a copy of the function. This is why reorganising a private module is free as long as the public paths stay the same.","note"),e("`use` brings a path into scope; `pub use` also re-exports it. A re-export is a facade: the implementation can live deep in the tree while the public API stays at the root. That is how a crate keeps a tidy surface and still organises internals by concern. The rule of thumb is to export types and functions that form a coherent vocabulary, not every helper that happens to be `pub(crate)`."),v("text",`src/
  main.rs
  config.rs
  report/
    mod.rs
    render.rs
    totals.rs

// main.rs
mod config;
mod report;

fn main() {
    let settings = config::load();
    println!("{}", report::render(&settings));
}`,"A module can be a file or a directory with mod.rs. The tree in the source mirrors the tree in the program.","Project layout"),e("A workspace is a Cargo manifest with several member crates. It gives them one lockfile, one target directory, and a shared dependency graph, while keeping separate compilation units and public APIs. Split a workspace when a piece has an independent audience, a different release cadence, or a heavy dependency that most users should not compile. Keep it in one crate when the modules are only an internal organisation and no one needs to depend on them separately."),e("Feature flags are conditional compilation at the dependency level. They let a crate offer optional integrations without forcing every user to pay for them. A feature should be additive and documented: enabling a feature must not remove an API or change existing behaviour in a surprising way. Features are resolved across the whole dependency graph, so two crates enabling the same feature get the union. A feature named `default` is on unless the dependent opts out; keep the default small and make optional integrations explicit."),a(String.raw`#[cfg(feature = "serde")]
pub fn export_json(value: &str) -> String {
    format!("{{\"value\":\"{}\"}}", value)
}

#[cfg(not(feature = "serde"))]
pub fn export_json(_value: &str) -> String {
    String::from("{}")
}

fn main() {
    println!("{}", export_json("rust"));
}`,"The function exists with and without the feature, so callers do not have to conditionalise their own code. The feature changes the implementation, not the shape of the API."),o(String.raw`mod payments {
    fn charge() {}
}

fn main() {
    payments::charge();
}`,"error[E0603]: function `charge` is private. The repair is a design decision: make it public if it is part of the contract, add a public wrapper, or move the call inside the module."),e("Semver is a promise about compatibility. Adding a public item is usually a minor release; changing a signature, removing an item, or adding a variant to a public enum can be a breaking change. A non-exhaustive enum or struct tells downstream crates not to rely on exhaustive matching or exhaustive literals. A sealed trait prevents downstream implementations while still allowing the trait to appear in bounds. These are not tricks to avoid semver; they are ways to state which kinds of change you reserve."),n("From another language: files are not the architecture","JavaScript modules are files with exports; Python packages are directories with `__init__.py`; Ruby modules are mixins and namespaces. Rust makes the tree explicit and lets one file contain a whole subtree or one module live in its own file. Visibility is per item, and the public surface can be re-exported at a different path from the implementation. The compiler checks the architecture instead of relying on convention.","note"),t("What does `pub(crate)` expose?",["Only the current function","The whole crate, but not downstream users","Only the parent module","Nothing outside the standard library"],1,"pub(crate) is visible anywhere in the crate and stays private to external crates."),l("Explain the difference between `use`, `pub use`, and `pub`, and why a re-export is an architectural tool rather than a convenience.","`use` brings a path into the current scope without changing visibility. `pub` makes an item visible outside its module. `pub use` does both: it re-exports an item at a new public path. That lets a crate keep a small, stable public vocabulary while organising the implementation in deeper private modules, so internals can move without breaking callers.","Separate what the current file can name from what another crate can name."),c(["Move a helper into a nested module and make the public function call it through the new path.","Change a private item to pub(crate), then try to use it from a different crate and read the visibility error.","Add a `pub use` facade at the crate root and make an integration test import only that path."]),d("Module Lab \xB7 A public entry point","Define `mod math` with `pub fn add(a: i32, b: i32) -> i32`, call `math::add(3, 4)` from the snippet, and print the result.",`mod math {
    // Add a public add function.
}
// Print math::add(3, 4).
`,"7",["Only items marked `pub` are visible outside the module.","Call the function through the full path."],`mod math {
    pub fn add(a: i32, b: i32) -> i32 {
        a + b
    }
}

println!("{}", math::add(3, 4));`,"The module is both a namespace and a privacy boundary. `pub` is a deliberate export decision, not a formality; everything else stays free to change."),h(["Minutes 0-15: run the text module, move normalize into a nested module, and repair the visibility.","Minutes 15-35: create a workspace in a scratch directory with a library crate and a binary crate; make the binary depend on the library.","Minutes 35-60: complete the Module Lab and the graded feature-api problem. Write the public signatures before the implementation.","Minutes 60-80: add a feature flag that changes an implementation without changing the signature, then test both configurations.","Minutes 80-105: answer the retrieval prompt, read the Cargo Reference chapters on workspaces and features, and list three semver-breaking changes."]),t("Why should a feature be additive?",["So it always compiles faster","Because features are unified across the graph, and removing or changing an API under a feature surprises other dependents","Because Cargo forbids defaults","Because features are only for tests"],1,"Features are unioned across dependents. An additive feature can be enabled by anyone without breaking another user; a subtractive one makes the same dependency graph behave differently depending on who else opted in."),t("What is a Cargo workspace?",["A single crate with many modules","Several member crates sharing one lockfile and target directory","A feature flag that enables tests","A folder that cannot contain binaries"],1,"A workspace coordinates several crates in one build while keeping their public APIs and compilation units separate."),u("chapters 7 and 14","Chapter 14 covers Cargo, workspaces, publishing, and feature flags.")],checkpoint:p("Define a module `math` with a public `add` function and print math::add(3, 4).",`mod math {
    // Add a public add function.
}
// Print math::add(3, 4).
`,"7",["The function must be marked `pub`.","Call it with the full path `math::add`."],`mod math {
    pub fn add(a: i32, b: i32) -> i32 {
        a + b
    }
}

println!("{}", math::add(3, 4));`),problem:"rsd-14-feature-api"},{id:"rsd-15-testing",title:"Seminar 15 \xB7 Tests are executable specifications",summary:"Write tests that state behaviour, use table and property tests to cover the input space, and keep the suite fast, deterministic, and honest.",level:"intermediate",minutes:110,language:"rust",tags:["Rust","Testing","Property tests","Benchmarks"],objectives:["Separate unit, integration, and documentation tests by what they prove.","Use table-driven tests and property invariants to cover more input space.","Design a test double without hiding the real contract.","Recognise a flaky test and keep benchmarks separate from correctness tests."],sections:[e("A test is a specification with an executable proof. The proof is not that the code runs; it is that a specific behaviour holds for a specific input. A good test names the behaviour, chooses an input that could plausibly fail, and asserts the smallest observable result. If the assertion would still pass when the implementation is wrong, the test is documentation, not protection."),e("Rust has three useful test locations. Unit tests live beside the code in a `#[cfg(test)] mod tests` block and can reach private items. Integration tests live in `tests/`, link against the public API, and prove that the crate is usable from outside. Documentation tests live in doc comments and compile the examples a reader sees. Each has a different audience: the implementer, the consumer, and the reader."),a(String.raw`fn parse_port(text: &str) -> Result<u16, String> {
    let port = text.trim().parse::<u16>().map_err(|error| error.to_string())?;
    if port == 0 {
        return Err(String::from("port 0 is reserved"));
    }
    Ok(port)
}

fn main() {
    assert_eq!(parse_port("8080"), Ok(8080));
    assert_eq!(parse_port(" 80 "), Ok(80));
    assert!(parse_port("0").is_err());
    assert!(parse_port("http").is_err());
    println!("all examples passed");
}`,"A plain assert-based check is runnable in this environment; the same assertions belong in a #[test] function in a real crate."),e("A table test turns a list of cases into one test body. It keeps the examples visible, makes the failure message name the exact row, and avoids copy-pasting the same setup. The table should include the normal case, the boundary, and the case that breaks the most tempting wrong implementation. For a parser, that means empty input, a valid value, a value just outside the range, and a string with surrounding whitespace."),a(String.raw`fn classify(value: i32) -> &'static str {
    match value {
        0 => "zero",
        n if n < 0 => "negative",
        n if n < 10 => "small",
        _ => "large",
    }
}

fn main() {
    let cases = [
        (0, "zero"),
        (-1, "negative"),
        (9, "small"),
        (10, "large"),
    ];
    for (input, expected) in cases {
        assert_eq!(classify(input), expected, "input {input}");
    }
    println!("{} cases passed", cases.len());
}`,"The loop names the failing input in the assertion message, which is the whole advantage of a table over four separate tests."),e("Property tests state an invariant that must hold for every input, then generate many inputs to try to break it. A parser and its printer should round-trip: parsing the printed form yields the original value. A sort should preserve length and produce a non-decreasing sequence. A data structure should agree with a simple reference implementation. Property tests are not a replacement for example tests; they explore the space between the examples you thought to write."),n("Under the hood: tests are ordinary functions","The built-in test harness compiles the crate with `--test`, discovers functions marked `#[test]`, and runs them in parallel by default. Each test gets its own thread, and a panic in one is caught and reported as a failure. Tests that mutate shared global state, depend on wall-clock time, or bind a fixed port are therefore flaky unless they isolate that state. `cargo test -- --test-threads=1` is a diagnostic tool, not a fix for shared-state tests.","note"),o(String.raw`fn add(left: i32, right: i32) -> i32 {
    left + right
}

fn main() {
    assert_eq!(add(2, 3), "5");
}`,"error[E0308]: mismatched types: expected integer, found &str. The test is wrong, not the function; assertions compare values of the same type."),e("A test double replaces a dependency so the test can control the boundary. In Rust, the cleanest double is usually a trait: define the capability the code needs, implement it for the real service, and implement a fake for tests. A fake that records calls can prove an interaction, but asserting every call makes the test brittle. Prefer asserting the observable outcome unless the interaction itself is the contract. Avoid mocking types you do not own; wrap them behind your own trait so the test depends on your vocabulary."),e("A flaky test is a test whose result depends on something other than the code under test: scheduling, time, randomness, filesystem order, or a shared port. Fix the source of nondeterminism, do not retry the test. Inject a clock, pass a seed, use a temporary directory, bind port zero, or serialise the intentionally shared resource. A retry hides the bug and makes the suite slower. Benchmarks belong in a separate command, with warm-up and repeated measurement; a timing assertion in the correctness suite is a flake generator."),n("From another language: the vocabulary changes, the discipline does not","JavaScript has Jest and Vitest, Python has pytest, Ruby has RSpec, and Go has testing. Rust keeps tests in the language and the package manager: `#[test]`, `cargo test`, and doc tests that compile examples. The important difference is that integration tests only see the public API, so they double as a compile-time check that the public surface is usable. That makes the test layout part of the architecture, not an afterthought.","note"),t("Which test location proves that a crate is usable by another crate?",["A private unit test beside the implementation","An integration test in tests/ that links the public API","A benchmark","A doc comment with no code"],1,"Integration tests compile against the crate as an external consumer, so they exercise the public API and its visibility."),l("Explain the difference between an example test, a table test, and a property test, and name one thing each is best at proving.","An example test pins one concrete behaviour and documents the expected result. A table test runs many named examples through one body, covering boundaries without copy-paste. A property test generates many inputs and checks an invariant, which is best at finding gaps between the cases a human thought to write. They complement each other: examples teach, tables cover known edges, properties explore the space.","Ask what each test would catch that the other two would miss."),c(["Convert three copy-pasted assertions into a table with a failure message that names the input.","Write a round-trip property for a small parser and run it over a handful of generated strings.","Write an integration test that imports only the public API, then make an item private and watch the test fail to compile."]),d("Testing Lab \xB7 Assert the contract",'Define `fn add(a: i32, b: i32) -> i32`, assert that add(2, 3) is 5, then print "ok".',`// Define add, assert the result, then print ok.
`,"ok",["Use `assert_eq!(add(2, 3), 5)`.","Print after the assertion."],`fn add(a: i32, b: i32) -> i32 {
    a + b
}

assert_eq!(add(2, 3), 5);
println!("ok");`,"The assertion is the specification. If the function changes and the contract does not, the test should fail before a user does."),h(["Minutes 0-15: run the parse_port assertions, then move them into a table with a named failure message.","Minutes 15-35: write a unit test module for a small function and an integration test that imports the public API.","Minutes 35-60: complete the Testing Lab and the graded test-plan problem. Include empty, boundary, and wrong-type cases.","Minutes 60-85: write a round-trip property for a parser and a fake implementation of a trait boundary; assert the outcome, not every call.","Minutes 85-110: answer the retrieval prompt, then diagnose one intentionally flaky test and remove the source of nondeterminism."]),t("What makes a test flaky?",["It asserts too little","Its result depends on scheduling, time, randomness, or shared external state","It uses a table","It lives in tests/"],1,"A flaky test depends on something outside the code under test. Fix the nondeterminism; retries only hide it."),t("What is the right response to a flaky test?",["Retry it until it passes","Remove the assertion","Find and remove the source of nondeterminism","Run it only in release mode"],2,"A flaky test depends on scheduling, time, randomness, or shared external state. Retrying hides the bug; isolate or inject the nondeterministic dependency."),u("chapter 11","Chapter 11 covers unit tests, integration tests, and doc tests. Property testing and benchmarks use the same harness but add external crates.")],checkpoint:p('Define `fn double(n: i32) -> i32`, assert that double(4) is 8, and print "ok".',`// Define double, assert the result, then print ok.
`,"ok",["Use `assert_eq!(double(4), 8)`.","Print after the assertion."],`fn double(n: i32) -> i32 {
    n * 2
}

assert_eq!(double(4), 8);
println!("ok");`),problem:"rsd-15-test-plan"}];var M=[{id:"rsd-16-io",title:"Seminar 16 \xB7 I/O is a boundary you must design",summary:"Keep files, paths, encodings, and failures at a thin edge, and make the pure transformation the part you can test without a disk.",level:"advanced",minutes:110,language:"rust",tags:["Rust","I/O","Files","Paths","Errors"],objectives:["Separate a pure transformation from the fallible I/O that feeds it.","Choose between read_to_string, read, and buffered line reading.","Handle paths and UTF-8 without platform assumptions."],sections:[e("A program that touches the outside world has an edge. On one side are values the compiler can check; on the other are bytes, paths, permissions, clocks, and failures no type can promise in advance. Rust makes that edge unusually visible: `io::Result`, `PathBuf`, `BufRead`, and `ErrorKind` are all part of the design vocabulary. The skill is not memorising every API. It is keeping the boundary thin enough that the interesting logic stays ordinary Rust."),e("The first move is to separate the pure core from the edge. Parsing a log line and counting an ERROR is a function over `&str`; deciding whether a file exists is not. If the edge reads bytes and converts them into a value, the core can be tested with literals, fuzzed without a filesystem, and reused over standard input, a network buffer, or an in-memory `Cursor`."),a(String.raw`fn count_errors(text: &str) -> usize {
    text.lines()
        .filter(|line| line.split_whitespace().next() == Some("ERROR"))
        .count()
}

fn main() {
    let log = "INFO boot\nERROR disk\nWARN low\nERROR auth\n";
    println!("{}", count_errors(log));
}`,"The core has no file handle and no Result. It answers one question about text, so its tests need only text."),e("`fs::read_to_string` is the shortest path from a file to a `String`. It opens the file, reads every byte, and validates UTF-8. That last step is a feature: invalid text becomes `ErrorKind::InvalidData` rather than a string full of replacement characters that silently corrupts downstream logic. If the bytes are not text, use `fs::read` and keep a `Vec<u8>`; if the file is large or streamed, use `File::open` plus `BufReader` and never hold the whole thing at once."),e('Paths are not strings. `Path` is a borrowed, unsized view of an operating-system path, the way `str` is a view of text; `PathBuf` owns a path, the way `String` owns text. `join` and `push` understand absolute components and the platform separator. Do not build paths with `format!("{}/{}", directory, name)`: the slash is a Unix assumption, and it is wrong on Windows and inside some archive formats. Ask for the component you mean: `file_name`, `file_stem`, `extension`, `parent`, `with_extension`.'),a(String.raw`use std::path::PathBuf;

fn main() {
    let mut path = PathBuf::from("logs");
    path.push("app.log");
    println!("{}", path.display());
    println!("{:?}", path.extension());
    println!("{:?}", path.file_stem());
}`,"display is for humans and is lossy; push and join are how a real path is assembled."),e("`display()` is a convenience, not a round-trip. On Unix a path is arbitrary bytes, and on Windows it uses the platform encoding; neither is guaranteed to be valid UTF-8. Converting a path to a string for a message is fine. Converting it to a string so you can pass it back to the filesystem is a bug waiting for a filename the user did not choose."),e("Line-oriented input has its own idiom: `BufRead::lines` yields `io::Result<String>`, strips the newline and an optional carriage return, and reads through a buffer rather than making one syscall per line. `BufReader` is not an optimisation you add after profiling; it is the difference between a pleasant stream and a pathological one. `io::Cursor` implements the same traits over a byte slice, which lets tests exercise the exact production loop without touching the disk."),a(String.raw`use std::io::{self, BufRead};

fn main() {
    let input = "alpha\nbeta\n";
    let reader = io::Cursor::new(input.as_bytes());

    for line in reader.lines() {
        match line {
            Ok(text) => println!("{}", text),
            Err(error) => eprintln!("read failed: {}", error),
        }
    }
}`,"The loop is identical for a file, standard input, or a cursor. Only the constructor changes."),e("Reading can fail in the middle of a stream, so every line is a Result. `read_line` appends to a buffer and keeps the newline; trim it deliberately, not by habit. For binary protocols, use `read_exact` into a fixed buffer and parse fields explicitly. The format decides the reader: lines for line-delimited text, exact bytes for headers and frames."),e("What should a function return when it both reads a file and parses a number? Two different errors are now possible. A return type can absorb both only if it can represent both. The smallest honest design is a custom enum with one variant per source, plus `From` implementations so `?` converts each cause without a `map_err` at every call site."),o(String.raw`use std::fs;

fn main() -> Result<(), std::num::ParseIntError> {
    let text = fs::read_to_string("count.txt")?;
    let count: i32 = text.trim().parse()?;
    println!("{}", count);
    Ok(())
}`,"error[E0277]: the `?` operator cannot convert `std::io::Error` to `std::num::ParseIntError`. The return type cannot represent the missing-file case."),e("The compiler is asking a design question, not demanding a syntax trick. Either the function returns a type that can hold both errors, or the I/O is moved to a caller that can decide what a missing file means. At an application edge, `Box<dyn std::error::Error>` is often enough and preserves the source chain. In a library, a concrete enum lets callers distinguish `NotFound` from `InvalidData` without matching on prose."),e("`io::Error` carries an `ErrorKind`: `NotFound`, `PermissionDenied`, `AlreadyExists`, `InvalidData`, and others. Match the kind for recoverable policy, such as creating a default file only when the file is absent. Never match the formatted message; it is not stable across platforms or compiler versions. That distinction between kind and message is the difference between a program that behaves and a program that happens to pass on your laptop."),e("Writing has the same shape as reading, with one extra decision: when is the data actually on disk? `File::create` truncates; `OpenOptions` gives append and create-new semantics. A `BufWriter` batches writes, and its `flush` is part of the contract, not an optional cleanup. If the process exits before the buffer is flushed, the bytes may never reach the file. `write_all` is the loop you want, because a single `write` may accept fewer bytes than you supplied. At the edge, the order is: open with explicit options, write through a buffer, flush, then handle the error. The pure core should hand the edge a complete value, not a stream of half-formatted fragments. Tests can use a `Vec<u8>` as a writer and assert the exact bytes; the filesystem only needs one smoke test."),n("Under the hood","read_to_string reads bytes and then validates UTF-8; invalid sequences produce InvalidData instead of a lossy conversion. lines allocates one String per line and strips both newline forms. BufReader uses an 8 KiB buffer by default, which is why line reading does not issue a syscall per line. Paths are OsStr, not guaranteed UTF-8: Unix paths are bytes, Windows paths use UTF-16 internally. Standard output is line-buffered, so many small writes pay a flush each time; a BufWriter batches them, and forgetting to flush at the end is a real correctness bug."),t("Which reader is the right default for a large text file processed one line at a time?",["fs::read_to_string","File::open plus BufReader","fs::read into one Vec<u8>","std::io::stdin"],1,"BufReader plus lines streams the file and batches reads; read_to_string holds the entire file and duplicates it as a String."),t('Why is `format!("{}/{}", dir, name)` the wrong way to build a path?',["It allocates too much","It assumes a separator and can break on Windows or unusual names","It cannot handle absolute paths","It always produces invalid UTF-8"],1,"The separator is platform-specific, and a path component is not necessarily text. PathBuf::push and join understand the platform rules."),t("What does `ErrorKind::NotFound` let you do that the error message does not?",["Recover without allocating","Branch on a stable category across platforms","Turn the error into a panic","Read the file anyway"],1,"ErrorKind is part of the API and is stable; the Display text is for humans and may change."),n("From another language","Node returns a Buffer or a string and throws on failure, with the encoding chosen by an argument. Python distinguishes text and binary modes and raises UnicodeDecodeError for bad text. Ruby readlines returns an array and hides the handle. Go returns (bytes, error) and a scanner whose Err must be checked after the loop. Rust keeps the failure in every line Result and the encoding in the type, which is more verbose at the edge and much harder to forget in the middle."),l("Why should the pure transformation in a file-processing program be a separate function from the code that opens the file?","The pure function can be tested with literals, reused over stdin, a file, or a network buffer, and reasoned about without permissions or timing. The edge function is small and contains the policy decisions: which file, which encoding, what to do when it is missing, and what exit status to return. Separating them reduces the number of interesting failure paths and makes the core total over its input.","Ask which part of the program would still make sense if the input came from a String instead of a disk."),c(["Replace `read_to_string` with `File::open` plus `BufReader` in a small program and compare which errors are now possible.","Write a function that returns the extension of a path as an `Option<&str>`, with no allocation.","Build a custom error enum with `Io` and `Parse` variants, implement Display, and use `?` for both sources."]),d("Boundary Lab \xB7 Count error lines","Count the lines whose first word is ERROR. Print the count.",'let log = "INFO boot\\nERROR disk\\nERROR auth\\nWARN low\\n";\\n// Count lines whose first word is ERROR, then print the count.\\n',"2",["split_whitespace gives the first word.","lines() separates the input without keeping the newline."],'let log = "INFO boot\\nERROR disk\\nERROR auth\\nWARN low\\n";\\nlet count = log.lines().filter(|line| line.split_whitespace().next() == Some("ERROR")).count();\\nprintln!("{}", count);',"The boundary is where bytes become meaning. Once the log is a &str, counting is a pure question; the file handle never needs to appear in the test."),h(["Run the pure core and the Cursor example; change one line of input and predict the output before running.","Write a version that reads from a file, then move the counting back into a pure function and compare the tests you can write.","Reproduce the E0277 error by adding `?` to the file read, then fix it with a custom error enum.","Solve the path-report problem with a BTreeSet so the file count is deterministic.","Write three sentences: what belongs at the edge, what belongs in the core, and which error type you would expose."]),u("chapter 12 and chapter 9","The standard library docs for std::fs, std::io::BufRead, and std::path are the reference for platform behaviour.")],checkpoint:p("Count the ERROR lines in a log containing INFO boot, ERROR disk, and ERROR auth, then print the count.",'let log = "INFO boot\\nERROR disk\\nERROR auth";\\n// Print the number of lines whose first word is ERROR.\\n',"2",["Use lines() and split_whitespace().",'Compare the first token with Some("ERROR").'],'let log = "INFO boot\\nERROR disk\\nERROR auth";\\nlet count = log.lines().filter(|line| line.split_whitespace().next() == Some("ERROR")).count();\\nprintln!("{}", count);'),problem:"rsd-16-path-report"},{id:"rsd-17-threads",title:"Seminar 17 \xB7 Threads make ownership visible",summary:"Use spawn, scope, move closures, and channels to turn a sequential design into a parallel one without hiding who owns what.",level:"advanced",minutes:110,language:"rust",tags:["Rust","Threads","Channels","Concurrency"],objectives:["Choose between scoped threads and static threads from the lifetime of the data.","Move owned state into a thread and receive results through a channel.","Recognise when parallelism pays and when it only adds contention."],sections:[e("A thread is a function running somewhere else. Rust does not make that sentence vague: `thread::spawn` requires a closure that is `Send` and `'static`, because the new thread may outlive the stack frame that created it. That requirement is not ceremony. It is the compiler asking who owns every value the thread touches and whether that value can safely cross a thread boundary."),e("`thread::spawn` returns a `JoinHandle<T>`. Calling `join` waits for the thread and returns `Result<T, Box<dyn Any + Send>>`; the Err case carries a panic payload from the child. Dropping a handle detaches the thread rather than cancelling it, so a program can exit while a detached thread is still running. If the result matters, join it; if the work is genuinely fire-and-forget, make that decision explicit in a comment and a test that observes the effect."),a(String.raw`use std::thread;

fn main() {
    let values = vec![1, 2, 3, 4];
    let handle = thread::spawn(move || {
        values.iter().sum::<i32>()
    });

    let total = handle.join().unwrap();
    println!("{}", total);
}`,"The move closure takes ownership of values, so the thread has everything it needs and the compiler can prove there is no dangling borrow."),e("Moving a large value into a thread is a move of its header, not a deep copy. A `Vec` moves its pointer, length, and capacity; the allocation stays put. That is why `move` is often cheap, and why a cloned `Arc` is a better fit when several threads need the same data. The cost is in the synchronization, not in the spelling of the keyword."),e("Scoped threads solve the lifetime problem that spawn cannot. `thread::scope` creates a scope that waits for every thread inside it, which lets those threads borrow from the enclosing stack. The borrow checker accepts it because the scope proves the borrows end before the data does. Use scoped threads for a parallel loop over local slices; use spawn when the work is genuinely independent and may outlive the current function."),a(String.raw`use std::thread;

fn main() {
    let values = vec![1, 2, 3, 4];

    let total = thread::scope(|scope| {
        let left = scope.spawn(|| values[0] + values[1]);
        let right = scope.spawn(|| values[2] + values[3]);
        left.join().unwrap() + right.join().unwrap()
    });

    println!("{}", total);
}`,"The closures borrow values, and scope guarantees they finish before the vector is dropped. No Arc is needed for this shape."),e("Channels are the ownership-safe way to send results between threads. `mpsc::channel` is multi-producer, single-consumer: any number of senders can clone the transmitter, and the receiver is one handle. Sending moves the value into the channel; after the last sender drops, the receiver iterator ends. That last-sender rule is how a consumer knows the work is complete without a separate shutdown flag."),a(String.raw`use std::sync::mpsc;
use std::thread;

fn main() {
    let (sender, receiver) = mpsc::channel();

    let producer = thread::spawn(move || {
        for value in 1..=3 {
            sender.send(value).unwrap();
        }
    });

    let mut total = 0;
    for value in receiver {
        total += value;
    }
    producer.join().unwrap();
    println!("{}", total);
}`,"The receiver owns the loop until every sender is gone. The producer cannot send after it returns, so the channel closes deterministically."),e("A worker pool is a channel plus a fixed number of consumers. The producer sends jobs, each worker takes one, and a separate result channel carries answers back. The pattern limits concurrency to the number of workers, keeps CPU-bound work from spawning a thread per item, and makes shutdown a matter of dropping the job sender. It is not a scheduler: if one job blocks for a long time, one worker is unavailable, and the queue is the only backpressure."),e("Panics do not cross a thread boundary as exceptions. A panic in a child unwinds that child, runs its destructors, and is captured by the JoinHandle as an Err payload. The parent can choose to propagate it, convert it into a domain error, or continue. A panic in the main thread still terminates the process after unwinding. Because there is no shared exception object, a poisoned Mutex is the other visible trace of a panic that happened while a lock was held."),o(String.raw`use std::thread;

fn main() {
    let data = vec![1, 2, 3];
    let handle = thread::spawn(|| data.len());
    println!("{}", handle.join().unwrap());
}`,"error[E0373]: closure may outlive the current function, but it borrows `data`, which is owned by the current function. The help suggests moving the data or using a scoped thread."),e("The two repairs are different designs. `move || data.len()` transfers ownership and is correct when the thread should keep the data. `thread::scope` keeps the borrow and is correct when the data should stay on the parent stack. Reaching for `Arc` in either case adds reference counting without changing the lifetime answer, which is why it is the wrong first move."),e("Parallelism pays when the work is large enough to dominate the cost of spawning and joining, and when the work is independent enough that contention is low. A four-element sum is slower in two threads; a million-element transform is not. Measure with a release build, because debug builds make thread overhead and bounds checks look much worse than they are. The question is never whether threads are fast in the abstract, but whether this workload has enough independent work to amortise the coordination."),e("A worker pool is a small scheduler, and its design questions are the same as any scheduler. How many workers? One per CPU is a common default for CPU-bound work; I/O-bound work may want more, but only if the runtime can actually overlap. What happens when the queue is full? An unbounded queue hides overload; a bounded queue makes the producer block, drop work, or return an error. How does shutdown work? Dropping the sender ends the job stream, but workers may still be running; join them before the process exits. A `JoinHandle` is not a cancellation token. If one job panics, the worker thread dies and the pool silently loses capacity unless the pool catches the panic or replaces the worker. These are product decisions, not library details."),e("The channel perimeter is the part of the design that survives a refactor. If a worker owns a job, it should receive the whole job, not a shared reference to a queue that another thread might mutate. If it returns a result, the result should be a value that is safe to move. The type system checks that the message is `Send`; it does not check that the protocol is complete. Write down the message types, the shutdown condition, and the error path. A channel with three unrelated message shapes and no shutdown variant will eventually grow a fourth shape and a mysterious hang."),n("Under the hood","A spawned thread gets its own stack, typically 2 MiB on mainstream platforms, and the OS schedules it. Thread creation is cheap compared with a process but not free. A JoinHandle holds the thread ID and a packet for the return value; joining blocks on that packet. mpsc uses a linked queue with atomic operations and can block the receiver when the queue is empty. Scoped threads are built on the same primitives with a lifetime guarantee enforced by the borrow checker. Sending a value across a channel requires T: Send; sharing a reference across threads requires T: Sync."),t("Why does `thread::spawn` require a `'static` closure?",["Threads cannot borrow anything","The thread may outlive the stack frame that created it","The closure must be copied to the heap","The OS requires a static address"],1,"Spawn has no scope that waits for the thread, so any borrow could outlive its owner. Scoped threads exist to provide that guarantee."),t("What happens when the last sender of an mpsc channel is dropped?",["The receiver panics","The receiver iterator ends","The channel reopens on the next send","All queued values are discarded"],1,"Closing the last sender closes the channel; the receiver drains queued values and then ends."),t("When is a scoped thread the better default over spawn plus Arc?",["When the work is I/O-bound","When the thread only needs to borrow local data until the scope ends","When the result is not needed","When the thread must outlive main"],1,"Scope gives a compile-time guarantee that the borrow ends before the data, avoiding reference counting for a temporary parallel loop."),n("From another language","JavaScript runs one thread with an event loop; worker threads communicate by messages. Python has threads but the GIL makes CPU-bound parallelism unreliable; multiprocessing is the usual escape. Go starts goroutines cheaply and communicates over channels; Rust threads are OS threads by default, and the compiler checks Send and Sync. Java threads share mutable objects freely and rely on locks and the memory model. Rust makes the sharing rule part of the type, so a data race is a compile error rather than a runtime possibility."),l("Explain why a closure passed to `thread::spawn` usually needs `move`, and when a scoped thread lets you omit it without creating a dangling reference.","Spawn has no scope tying the child lifetime to the parent, so a borrowed local could outlive its stack frame; move transfers ownership and satisfies the required static lifetime. A scoped thread is guaranteed by thread::scope to finish before the scope exits, so borrowing a local is safe and the compiler can prove it. The choice is about lifetime, not about whether the closure happens to look nicer with move.","Ask who guarantees that the thread finishes before the borrowed value is dropped."),c(["Spawn a thread that returns a String, join it, and print the value. Then drop the handle without joining and explain what the program does.","Convert the scoped sum into a function that takes a slice and returns the sum, so the borrow relationships are visible in the signature.","Build a two-worker channel pipeline that squares numbers and sends the results to a collector; measure whether it beats the sequential version on ten million items."]),d("Thread Lab \xB7 Sum two halves","Use two scoped threads to sum [1, 2] and [3, 4], join both, and print the total.","use std::thread;\\nlet values = [1, 2, 3, 4];\\n// Spawn two scoped threads and print their combined total.\\n","10",["`thread::scope` lets the closures borrow values.","Join each handle before adding the results."],'use std::thread;\\nlet values = [1, 2, 3, 4];\\nlet total = thread::scope(|scope| {\\n    let left = scope.spawn(|| values[0] + values[1]);\\n    let right = scope.spawn(|| values[2] + values[3]);\\n    left.join().unwrap() + right.join().unwrap()\\n});\\nprintln!("{}", total);',"A scoped thread is a borrow with a deadline. The scope is the proof that the deadline is respected, which is why no Arc is needed for a parallel loop over local data."),h(["Run the spawn, scope, and channel examples; for each, write down who owns the data at the moment the thread starts.","Break the spawn example by removing move, read E0373, and repair it once with move and once with scope.","Answer the retrieval prompt from memory, then explain the difference between join and detach out loud.","Solve the chunk-maxima problem. Do the chunking sequentially first, then describe how you would distribute it.","Write a short rule for when you will reach for threads, and one workload where you will deliberately stay sequential."]),u("chapter 16","The standard library docs for std::thread, std::sync::mpsc, and scoped threads are the reference for the exact guarantees.")],checkpoint:p("Spawn a thread that prints 42, join it, and print done.","use std::thread;\\n// Spawn a thread that prints 42, join it, then print done.\\n","42\\ndone",["The closure can be a simple println!.","Call join on the handle before printing done."],'use std::thread;\\nlet handle = thread::spawn(|| println!("42"));\\nhandle.join().unwrap();\\nprintln!("done");'),problem:"rsd-17-thread-chunks"},{id:"rsd-18-sync",title:"Seminar 18 \xB7 Shared state is a lock design problem",summary:"Use Send, Sync, Arc, Mutex, RwLock, and atomics deliberately, and treat lock scope, ordering, and poisoning as part of the data model.",level:"advanced",minutes:120,language:"rust",tags:["Rust","Concurrency","Mutex","Atomics","Send","Sync"],objectives:["Explain Send and Sync and why Rc is rejected at a thread boundary.","Choose between Mutex, RwLock, and atomics from the access pattern.","Recognise deadlock, contention, and poisoning as design failures rather than random events."],sections:[e("Shared state is where concurrency stops being a scheduling detail and becomes a data-model question. Rust gives you three broad tools: atomics for small values with a defined memory ordering, locks for compound state that must be updated together, and message passing when ownership can move instead of being shared. The compiler enforces the first rule that makes all three safe: a value may be shared across threads only when its type is `Sync`, and moved across threads only when it is `Send`."),e("`Send` means a value can be transferred to another thread. `Sync` means a shared reference to the value can be used from another thread, which is equivalent to `&T: Send`. Most owned types are both. `Rc<T>` is neither, because its count is not atomic. `RefCell<T>` is `Send` if `T` is Send but not `Sync`, because its borrow flag is not atomic. `Arc<T>` is `Send` and `Sync` when `T` is Send and Sync; `Mutex<T>` is Sync when T is Send, because the lock serialises access."),a(String.raw`use std::sync::{Arc, Mutex};
use std::thread;

fn main() {
    let counter = Arc::new(Mutex::new(0));
    let mut handles = Vec::new();

    for _ in 0..4 {
        let shared = Arc::clone(&counter);
        handles.push(thread::spawn(move || {
            let mut guard = shared.lock().unwrap();
            *guard += 1;
        }));
    }

    for handle in handles {
        handle.join().unwrap();
    }
    println!("{}", *counter.lock().unwrap());
}`,"Arc makes the Mutex shareable; Mutex makes the inner value mutable through a shared reference. The guard is the exclusive borrow, enforced at runtime."),e("`Arc<Mutex<T>>` is the standard shared-mutable cell, but it is not a magic thread-safe object. The lock protects only while the guard is alive. If you clone the inner value out of the guard and mutate the clone, you have not mutated the shared state. If you hold the guard across a long computation or an I/O call, you have serialised every other thread for that entire duration. The right lock scope is as small as the invariant requires and as large as consistency requires; there is no universal size."),e("Deadlock is a cycle of waits. Two threads each hold one lock and ask for the other; neither can make progress. Rust cannot prevent it because the locks are values and the acquisition order is a runtime property. The practical defenses are a global lock order, one lock instead of two, or a message-passing design that removes the shared lock entirely. A timeout-aware lock API can turn a hang into a diagnosable error, but it does not fix the cycle."),e("A Mutex becomes poisoned when a thread panics while holding the guard. Subsequent `lock()` calls return `Err(PoisonError)` rather than pretending the protected invariant is intact. You can recover the guard with `into_inner()` if the data is still valid, but that is a claim you must justify. In many services, poisoning is a signal to fail the request and log the panic, not to silently continue with half-updated state."),a(String.raw`use std::sync::{Arc, RwLock};
use std::thread;

fn main() {
    let config = Arc::new(RwLock::new(String::from("v1")));

    let readers: Vec<_> = (0..3).map(|_| {
        let shared = Arc::clone(&config);
        thread::spawn(move || shared.read().unwrap().clone())
    }).collect();

    let writer = {
        let shared = Arc::clone(&config);
        thread::spawn(move || {
            *shared.write().unwrap() = String::from("v2");
        })
    };

    writer.join().unwrap();
    for reader in readers {
        println!("{}", reader.join().unwrap());
    }
}`,"RwLock allows concurrent readers or one writer. It is a good fit only when reads dominate and the read critical section is long enough to matter."),e("`RwLock` is not automatically faster than `Mutex`. Its bookkeeping is more complex, and on some platforms it can starve writers or readers under heavy contention. Use it when the workload is genuinely read-heavy and the protected section is large enough to amortise the extra cost. For a single integer, a lock of either kind is usually the wrong tool."),a(String.raw`use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::Arc;
use std::thread;

fn main() {
    let count = Arc::new(AtomicUsize::new(0));
    let mut handles = Vec::new();

    for _ in 0..4 {
        let shared = Arc::clone(&count);
        handles.push(thread::spawn(move || {
            shared.fetch_add(1, Ordering::SeqCst);
        }));
    }

    for handle in handles {
        handle.join().unwrap();
    }
    println!("{}", count.load(Ordering::SeqCst));
}`,"An atomic is a single value with indivisible operations. It avoids a lock, but it cannot protect a multi-field invariant."),e("Atomics are for single values, not compound state. `fetch_add` is indivisible, but two separate atomic updates are not a transaction. Memory ordering controls which other memory operations may be observed around the atomic operation. `SeqCst` is the easiest to reason about and the strongest; `Relaxed` is useful for counters where only the final value matters; `Acquire` and `Release` form the usual publish/subscribe pair. If you cannot explain why a weaker ordering is sufficient, use SeqCst and measure later."),e("Lock granularity is the design lever. One global lock is easy to reason about and terrible under contention. One lock per shard is faster and harder to keep consistent. A lock-free structure may be faster for a narrow workload and far harder to prove correct. The right answer depends on the invariant, not on a slogan about lock-free code. Start with the simplest correct lock, measure, and split only when the contention is real."),o(String.raw`use std::rc::Rc;
use std::thread;

fn main() {
    let value = Rc::new(5);
    let shared = Rc::clone(&value);
    thread::spawn(move || println!("{}", shared));
}`,"error[E0277]: `Rc<i32>` cannot be sent between threads safely. The compiler notes that `Rc<i32>` is not `Send` because its reference count is non-atomic."),e("The repair is not to force the compiler. Use `Arc` when the value must be shared across threads, and use `Rc` when it must not. If the shared state also needs mutation, add a lock or an atomic. The error is a design review in one line: the type told you that its ownership model is local to one thread."),e("The best lock is often no lock. If a value is only written during startup and read afterward, freeze it into an `Arc<[T]>` or a plain `Arc<T>` and remove the lock entirely. If each thread can own a shard, partition the data and sum the shards at the end; that is usually faster and easier to test than a fine-grained mutex. If a message can move ownership, a channel may replace shared state. Reach for `Arc<Mutex<_>>` when the invariant genuinely spans threads and cannot be partitioned. Then write the invariant down: what fields change together, which lock protects them, and in what order locks may be acquired. A lock without a documented invariant is a future deadlock or a future data corruption. Write the invariant before the lock, not after the bug."),n("Under the hood","A Mutex is a small lock word plus the protected value; uncontended acquisition is usually a compare-and-swap, and contention parks the thread. A guard is an RAII handle whose Drop unlocks. RwLock tracks readers and a writer with more state and can be slower for short sections. Atomics compile to machine instructions with ordering constraints that restrict compiler and CPU reordering. Arc uses two atomic counters, one strong and one weak; Rc uses plain integers, which is why it is faster and not Send. Poisoning is a flag set during unwinding when a guard is dropped after a panic."),t("Which type is Send but not Sync?",["Rc<i32>","RefCell<i32>","Mutex<i32>","Arc<i32>"],1,"RefCell can move to another thread if its contents can, but a shared reference to it is not safe because the borrow flag is not atomic."),t("When should you prefer a Mutex over an atomic?",["When the protected state is one integer","When several fields must change together as one invariant","When there are no threads","When you need a read-mostly configuration"],1,"Atomics protect one value at a time; a compound invariant needs a lock or a different design."),t("What does a poisoned Mutex mean?",["The lock is permanently locked","A thread panicked while holding the guard","The value was moved out","The lock is contended"],1,"Poisoning records that a panic occurred while the invariant may have been violated. Recovery is a deliberate claim that the data is still usable."),n("From another language","Java synchronized blocks and Go mutexes protect shared memory, but neither type system prevents sharing a non-thread-safe object. C++ has std::mutex and std::atomic with a memory model close to Rust, but the compiler does not stop you from sending a raw reference to another thread. Rust makes Send and Sync auto traits, so the rejection happens at the boundary. The cost is more type-level design; the benefit is that a data race is not a class of bug you can accidentally ship."),l("Why is `Arc<Mutex<T>>` not automatically a good design, and what two questions should you ask before choosing it?","It adds atomic reference counting and runtime locking to every access, and it centralises contention on one lock. The two questions are: does more than one thread genuinely need to own or mutate this value, and can the state be message-passed or split so the lock is unnecessary? If the answer is yes to sharing and no to a simpler ownership model, then Arc and Mutex are the honest cost. If not, they are complexity without a guarantee.","Separate ownership from mutation, then ask whether the contention is real."),c(["Remove the Arc from the counter example and explain the compiler error; then replace Arc with Rc and explain the different error.","Write a two-lock program that deadlocks, then fix it by imposing a global lock order.","Replace the Mutex counter with an AtomicUsize and explain which invariant is now impossible to protect."]),d("Lock Lab \xB7 Add ten from two threads","Share a Mutex-protected total across two threads. Each thread adds 10. Join both and print the total.","use std::sync::{Arc, Mutex};\\nuse std::thread;\\nlet total = Arc::new(Mutex::new(0));\\n// Spawn two threads that each add 10 through the lock.\\n","20",["Clone the Arc before moving it into each thread.","Lock, add through the guard, then let the guard drop."],'use std::sync::{Arc, Mutex};\\nuse std::thread;\\nlet total = Arc::new(Mutex::new(0));\\nlet mut handles = Vec::new();\\nfor _ in 0..2 {\\n    let shared = Arc::clone(&total);\\n    handles.push(thread::spawn(move || {\\n        *shared.lock().unwrap() += 10;\\n    }));\\n}\\nfor handle in handles {\\n    handle.join().unwrap();\\n}\\nprintln!("{}", *total.lock().unwrap());',"The lock buys correctness for the read-modify-write, not speed. Two threads adding ten is a correctness exercise; a benchmark would show the sequential version winning."),h(["Run the Mutex, RwLock, and atomic examples; for each, write down exactly what the synchronization protects.","Reproduce the Rc error, then fix it with Arc and explain why Arc alone is not enough for mutation.","Build a deliberate deadlock with two locks, observe it with a timeout, and fix the order.","Answer the retrieval prompt from memory, then solve the meter problem with a single mutable value.","Write a rule for choosing Mutex, RwLock, or atomic based on the invariant rather than the type name."]),u("chapter 16","The standard library docs for std::sync, std::sync::atomic, and the Nomicon chapter on Send and Sync go deeper into ordering.")],checkpoint:p("Create an AtomicUsize, add one with SeqCst, and print the value.","use std::sync::atomic::{AtomicUsize, Ordering};\\nlet count = AtomicUsize::new(0);\\n// Add one and print the value.\\n","1",["fetch_add returns the previous value.","load reads the current value with an ordering."],'use std::sync::atomic::{AtomicUsize, Ordering};\\nlet count = AtomicUsize::new(0);\\ncount.fetch_add(1, Ordering::SeqCst);\\nprintln!("{}", count.load(Ordering::SeqCst));'),problem:"rsd-18-atomic-meter"},{id:"rsd-19-async",title:"Seminar 19 \xB7 Async is a state machine you can reason about",summary:"See a Future as a suspendable state machine, separate the runtime from the syntax, and design cancellation and backpressure at the edges.",level:"advanced",minutes:120,language:"rust",tags:["Rust","Async","Futures","Tokio","Concurrency"],objectives:["Explain what an async function returns and who polls it.","Use await, select, and cancellation with an explicit ownership story.","Recognise blocking work, unbounded queues, and missing backpressure as design bugs."],sections:[e("An async function does not run when you call it. It returns a value that implements `Future`, and nothing happens until an executor polls that future. Each poll advances the state machine until it either produces a value or registers that it is waiting. That is the entire model. The syntax is convenient, but the semantics are a state machine plus a waker, and most async bugs come from forgetting who owns the machine and who is allowed to drive it."),e("A `Future` has one method: `poll(self: Pin<&mut Self>, context: &mut Context) -> Poll<Self::Output>`. `Poll::Ready(value)` finishes; `Poll::Pending` means the future cannot make progress now and has arranged for the waker in the context to be notified when it can. The executor is a loop that polls ready tasks, parks when none are ready, and wakes when a waker fires. The runtime is not part of the language; Tokio, async-std, and a hand-written executor all provide that loop."),a(String.raw`#[derive(Debug, PartialEq)]
enum Fetch {
    Start,
    Waiting(u32),
    Done(u32),
}

impl Fetch {
    fn step(self) -> Self {
        match self {
            Fetch::Start => Fetch::Waiting(1),
            Fetch::Waiting(attempt) if attempt < 3 => Fetch::Waiting(attempt + 1),
            Fetch::Waiting(attempt) => Fetch::Done(attempt),
            Fetch::Done(value) => Fetch::Done(value),
        }
    }
}

fn main() {
    let mut state = Fetch::Start;
    for _ in 0..4 {
        state = state.step();
    }
    println!("{:?}", state);
}`,"This is the shape an async function compiles into: a state enum, a step function, and a driver that keeps polling until Done."),e("`async fn` is sugar for a function returning `impl Future<Output = T>`. Each `.await` is a suspension point where the compiler stores the local state in the future. The future is lazy: creating it does no work. That is why an async function called without being awaited or spawned produces a warning in many runtimes and no side effect. The value is a recipe, not a running task."),e("Pinning is the other half of the model. A future can contain references to its own locals, so moving it after it has been polled could invalidate those references. `Pin<&mut F>` is the type-level promise that the future will not move again. Most application code never names Pin because `async` and `.await` hide it, but the constraint explains why a future is not always a plain value you can put in a Vec and reorder freely."),a(String.raw`fn retry_delay(attempt: u32) -> u64 {
    let exponent = attempt.min(6);
    (1u64 << exponent) * 100
}

fn main() {
    for attempt in 0..5 {
        println!("attempt {} waits {} ms", attempt, retry_delay(attempt));
    }
}`,"Retry policy is ordinary logic. Keeping the delay calculation synchronous and pure makes it testable without a runtime or a clock."),v("rust",String.raw`use tokio::time::{sleep, Duration};

async fn fetch_with_retry(url: &str, attempts: u32) -> Result<String, reqwest::Error> {
    let mut last_error = None;
    for attempt in 0..attempts {
        match reqwest::get(url).await {
            Ok(response) => return response.text().await,
            Err(error) => {
                last_error = Some(error);
                sleep(Duration::from_millis(100 * (1 << attempt))).await;
            }
        }
    }
    Err(last_error.expect("at least one attempt"))
}

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    println!("{}", fetch_with_retry("https://example.com", 3).await?);
    Ok(())
}`,"A production async sketch: the runtime drives the future, the retry loop owns the backoff, and each await is a cancellation point.","Async sketch"),e("Cancellation is cooperative. Dropping a future stops polling it, but the future does not get a special exception or a chance to finish its cleanup unless its Drop implementation does something. A `select!` that takes the first of two branches drops the other future; if that future was halfway through a file write, the write may be incomplete. Design operations so that being dropped at any await is safe, or move the critical section into a spawned task that owns its completion."),e("Blocking inside async is a common performance bug. A synchronous file read, a CPU-heavy loop, or a `std::thread::sleep` blocks the executor thread, which may be responsible for many other tasks. Use the runtime blocking pool or a dedicated thread for CPU work, and never hold a lock across an await unless the lock is designed for it. An async Mutex exists for the cases where the guard must survive a suspension; a std Mutex guard is not Send and cannot be held across await in a spawned task."),o(String.raw`fn main() {
    let value = std::future::ready(1);
    println!("{}", value);
}`,"error[E0277]: `Ready<i32>` does not implement `Display`. A future is a recipe, not the result. Formatting it cannot run it."),e("The fix is not to format the future, or to add `.await` in a non-async function and hope. Someone must drive the future. In an application that is a runtime attribute such as `#[tokio::main]`; in a test it is a runtime-specific block_on; in a library it is the caller. If you are writing a library, return futures and let the application choose the executor. If you are writing the application, choose one runtime and keep the boundary explicit."),e("Backpressure is the difference between a service that degrades and a service that dies. An unbounded channel accepts work faster than it can be processed, grows until memory is exhausted, and hides the overload until the failure is catastrophic. A bounded channel makes the producer wait or fail fast, which is a policy decision you can observe. The same choice appears in connection pools, request queues, and buffered streams. Capacity is an API surface, not an implementation detail."),e("Structured concurrency is the discipline that keeps async systems debuggable. A task should have an owner, a cancellation path, and a place where its failure is observed. Spawning a task and discarding the handle is the async equivalent of detaching a thread: it can outlive the request that created it and report nowhere. `select!` is useful precisely because it makes the ownership of the losing branch explicit; the loser is dropped, so its cleanup must be drop-safe. Timeouts are a policy layered on top of cancellation, not a property of the future. And every queue should have a bound, because an unbounded queue turns overload into a memory leak with a delay."),e("A runtime is not an abstraction you can swap after the fact. Tokio, async-std, and a hand-written executor differ in scheduling, I/O readiness, timers, and the traits a future must satisfy. A library that returns a plain `Future` keeps the choice open; an application that spawns tasks and uses a runtime-specific timer has already chosen. Make that choice in one place, keep the runtime out of the pure logic, and test the state machine without the runtime. When the runtime is wrong for the workload, the symptom is usually latency or memory growth, not a type error, so measure before assuming async is faster."),n("Under the hood","An async fn is compiled into an enum whose variants represent suspension points; locals that live across await are stored in the future. The executor owns a run queue and a waker registry. Tokio uses a work-stealing scheduler for tasks and a separate blocking pool for synchronous work. Polling is cooperative: a future that never returns Pending starves everything else on that worker. Pin exists because self-references would otherwise be invalidated by a move; most futures are !Unpin, and Box::pin is the escape hatch when you need a stable address."),t("What does calling an async function without awaiting or spawning it do?",["Runs it on the current thread","Returns a future and performs no work yet","Starts a background task","Blocks until completion"],1,"The future is lazy. An executor must poll it before any of the body runs."),t("Why can blocking a runtime worker be worse than blocking a dedicated thread?",["It uses more memory","It prevents other tasks scheduled on that worker from making progress","It disables the waker","It makes the future unpinned"],1,"Executors multiplex many tasks onto a small number of workers; a blocking call stalls all tasks assigned to that worker."),t("What does dropping a future do?",["Runs its cleanup to completion","Stops polling it and drops its stored state","Sends a cancellation exception","Waits for the next poll"],1,"Cancellation is cooperative and drop-based. Any cleanup must happen in Drop or in a separately owned task."),n("From another language","JavaScript async functions run on a single-threaded event loop and return Promises; Rust futures are lazy and need an executor. Python asyncio has a similar event loop and task model, but the GIL is still present for CPU work. Go hides the scheduler behind goroutines and channels; Rust exposes the runtime choice and makes blocking a visible risk. Kotlin coroutines are closer to Rust in the suspend/resume model, but cancellation is structured into scopes. The common mistake is treating async as \u201Cthreads but cheaper\u201D; it is a different execution model with cooperative scheduling."),l("Explain why an async function returns a future instead of running immediately, and what an executor contributes that the function itself does not.","The async function compiles into a state machine that can suspend at await points; calling it only constructs that machine. The executor owns the loop that polls the machine, parks when there is no work, and wakes it when an external event fires. The function describes the computation, while the executor supplies time, scheduling, and the waker plumbing. Without an executor, nothing drives the future and no side effect occurs.","Separate the recipe from the cook who keeps checking the oven."),c(["Write a three-state enum that models a request lifecycle and step it until completion; then mark where an await would suspend.","Write a synchronous retry policy with exponential backoff and test it at attempts 0, 3, and 10.","Take an async sketch and list every await point where dropping the future could lose an in-progress operation."]),d("Async Lab \xB7 Await a value","Define `async fn double(value: i32) -> i32`, await `double(21)` inside an async block, and print the result with a small `block_on`. Print 42.",String.raw`// Define async fn double, then block_on an async block that awaits it.`,"42",["An async function returns a Future; calling it does not run the body.","A ready future needs no waker notification, but `Box::pin` gives the executor a stable address."],String.raw`use std::future::Future;
use std::pin::Pin;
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
    match future.as_mut().poll(&mut context) {
        Poll::Ready(value) => value,
        Poll::Pending => panic!("this lab future must be ready on the first poll"),
    }
}

async fn double(value: i32) -> i32 {
    value * 2
}

let value = block_on(async { double(21).await });
println!("{}", value);`,"An async fn is a state machine; `.await` yields at suspension points. A runtime is just a loop that polls ready futures, parks when none are ready, and wakes on events. This lab uses an immediately-ready future, so a no-op waker is sufficient; the retry problem adds a real park-and-wake executor."),h(["Run the state machine and retry examples; for each, mark the exact point where an async version would yield.","Write the retrieval answer, then explain the difference between a future and a task in your own words.","Read the Tokio sketch and list every cancellation point; identify which operation would need a Drop guard.","Solve the retry-count problem, including the empty and all-failure cases.","Write a short design note: one place you would use async, one place you would use threads, and why."]),u("chapter 17 and chapter 20","The Async Book and the Tokio tutorial are the practical references for executors, pinning, and cancellation.")],checkpoint:p("Model a job as an enum Queued, Running, Done. Step Running once and print the next state.","#[derive(Debug)]\\nenum Job { Queued, Running, Done }\\nlet job = Job::Running;\\n// Compute the next state and print it.\\n","Done",["Match on the current job.","Queued goes to Running; Running goes to Done; Done stays Done."],'#[derive(Debug)]\\nenum Job { Queued, Running, Done }\\nlet job = Job::Running;\\nlet next = match job {\\n    Job::Queued => Job::Running,\\n    Job::Running => Job::Done,\\n    Job::Done => Job::Done,\\n};\\nprintln!("{:?}", next);'),problem:"rsd-19-async-retry"},{id:"rsd-20-unsafe",title:"Seminar 20 \xB7 Unsafe is a proof obligation",summary:"Use raw pointers, MaybeUninit, transmute, and FFI only with a stated invariant, a safe wrapper, and a test or tool that checks the claim.",level:"advanced",minutes:120,language:"rust",tags:["Rust","Unsafe","FFI","Miri","Soundness"],objectives:["State the exact invariant that makes an unsafe block sound.","Wrap unsafe operations behind a safe API that cannot be misused.","Use Miri and targeted tests to challenge aliasing and initialization claims."],sections:[e("`unsafe` does not turn off the borrow checker, the type checker, or the optimizer. It unlocks five capabilities: dereferencing a raw pointer, calling an unsafe function, accessing a mutable static, implementing an unsafe trait, and accessing a union field. Everything else is still checked. The keyword is a promise that you have verified a condition the compiler cannot express, and the compiler trusts that promise when it optimizes. A wrong promise is undefined behaviour, not a friendly runtime error."),e("The core skill is writing the invariant as a sentence before writing the block. For a raw pointer read: the pointer is non-null, aligned, points to an initialized value of the right type, and the value is alive for the duration of the read, with no conflicting mutation. If you cannot state all of that, the unsafe block is not ready. The sentence is also the beginning of the safety comment that every unsafe block should carry."),a(String.raw`fn main() {
    let values = [10, 20, 30];
    let pointer = values.as_ptr();

    // SAFETY: pointer came from values, index 1 is in bounds, and values
    // is not mutated while the reference is alive.
    let second = unsafe { *pointer.add(1) };
    println!("{}", second);
}`,"The pointer arithmetic is unsafe; the proof is local and small. The safe slice API would be better here, which is the point of the exercise."),e("Raw pointers are not references. They may be null, dangling, unaligned, or aliased, and the compiler does not track their lifetimes. Creating one is safe; dereferencing it is not. Pointer arithmetic is in units of the pointee type and must stay within the allocation (one past the end is allowed for comparison, not for a read). Provenance matters: a pointer derived from one allocation cannot be used to access another, even if the addresses happen to match."),e("`MaybeUninit<T>` represents a value that may not be initialized. It is the correct tool for building a buffer incrementally, because creating a `T` before it is valid would already be undefined behaviour for types with invariants. You write into the slot, then call `assume_init` only when every byte is valid. Dropping a MaybeUninit does not drop the inner value; if you initialized it, you must drop it yourself or transfer ownership out."),a(String.raw`use std::mem::MaybeUninit;

fn main() {
    let mut slot = MaybeUninit::<u32>::uninit();
    slot.write(7);

    // SAFETY: write initialized the value exactly once, and it has not
    // been moved or dropped since.
    let value = unsafe { slot.assume_init() };
    println!("{}", value);
}`,"MaybeUninit is how you say \u201Cnot yet a T\u201D without lying. The unsafe step is the proof that initialization has happened."),e("`transmute` is the most dangerous tool in the list because it asks the compiler to reinterpret bits with almost no checks. It can change a value into a different type of the same size, but size equality is not validity: a `u32` with an invalid bit pattern is not a valid `char`, and a `Vec` is not a `String` just because the layouts happen to match. Prefer `from_ne_bytes`, `to_ne_bytes`, `as` casts with explicit range checks, or a safe conversion trait. If transmute is genuinely necessary, write the layout and validity proof next to it."),v("rust",String.raw`use std::os::raw::c_int;

extern "C" {
    fn abs(input: c_int) -> c_int;
}

fn main() {
    // SAFETY: abs is a pure C function with the declared signature; the
    // argument is an i32 and the return value is used immediately.
    let value = unsafe { abs(-7) };
    println!("{}", value);
}`,"FFI is an unsafe boundary by definition: the Rust compiler cannot verify the C signature, the ABI, or the library version. Wrap it once, document the contract, and keep the unsafe block small.","FFI"),e("A build script can compile C code, emit linker flags, and generate Rust source. It runs on the host before your crate is built, which is why cross-compilation often fails there first. Keep build scripts deterministic and minimal; a build script that downloads arbitrary code at build time is a supply-chain risk, not a convenience. `bindgen` can generate FFI declarations, but the generated signatures still need review, especially around ownership and nullability."),o(String.raw`fn main() {
    let text: String = unsafe { std::mem::transmute(7u32) };
    println!("{}", text);
}`,"error[E0512]: cannot transmute between types of different sizes, or dependently-sized types. A u32 and a String do not have the same layout, so even forcing the sizes would not make this valid."),e("The compiler caught the size mismatch, but it cannot catch every invalid transmute. A `u32` to `char` of the same size can compile and still be undefined behaviour for a surrogate or out-of-range value. That is the difference between a type error and a soundness error: the first is caught before the program runs, the second is a promise you made and the optimizer will rely on."),e("Miri is the practical feedback loop for unsafe code. It interprets Rust at the MIR level and detects out-of-bounds access, use-after-free, invalid aliasing, uninitialized reads, and many invalid transmutes. It is not a proof and it is slower than native execution, but it catches the mistakes that ordinary tests miss. Run the unsafe module under Miri in CI, keep the unsafe surface small, and add tests for every invariant the safe wrapper promises."),e("The product of unsafe code is not the unsafe block; it is the safe abstraction around it. A good wrapper has a precondition it can state, a postcondition it can test, and an API that makes misuse impossible or at least explicit. `split_at_mut` is the canonical example: the raw pointer arithmetic is unsafe, but the slice API proves the two halves do not overlap and returns ordinary mutable slices. If your wrapper takes a raw pointer and a length, document who owns the allocation, how long it lives, and whether the caller may mutate through another alias. Then run Miri on the tests and add a test for every boundary the proof depends on. A sound unsafe block with no test is still a claim; a safe wrapper with a test is evidence."),e("One more test belongs in every unsafe module: a test that exercises the boundary the proof depends on. For a slice wrapper, test the empty slice, the one-element slice, and the split at every position. For an FFI wrapper, test null where the contract rejects it and a valid call where it accepts it. For a MaybeUninit buffer, test that a partial initialization is not read and that a full initialization is. These tests do not prove soundness, but they make the invariant executable. Pair them with Miri in CI and with a comment that names the exact validity condition, not a vague promise that the code is careful."),n("Under the hood","The aliasing model is Stacked Borrows or Tree Borrows, depending on the Miri flags; both track which pointer is allowed to access an allocation and when a mutation invalidates another pointer. A shared reference promises no mutation for its lifetime, and a mutable reference promises exclusivity. Violating either is undefined behaviour even if the resulting machine code appears to work. MaybeUninit avoids creating invalid values; assume_init is the assertion that the bytes now satisfy the type invariant. FFI calls follow the platform ABI, and the Rust compiler assumes the extern signature is accurate."),t("What does unsafe actually disable?",["The borrow checker and type checker entirely","Only the specific checks around the operation inside the block","All runtime bounds checks","The optimizer"],1,"Unsafe unlocks specific operations; the rest of the language and the surrounding checks still apply."),t("When is `assume_init` valid?",["Whenever the MaybeUninit was allocated","When every byte of the value has been initialized and the type invariant holds","Only for Copy types","After a transmute"],1,"assume_init is an assertion of full initialization and validity. Getting it wrong is undefined behaviour."),t("What is Miri best at catching?",["Logic errors in safe code","Undefined behaviour in unsafe code such as aliasing and uninitialized reads","Slow algorithms","Missing documentation"],1,"Miri interprets the MIR with an aliasing model and detects many UB patterns that native tests cannot see."),n("From another language","C and C++ trust the programmer with pointers and undefined behaviour everywhere; Rust confines the trust to explicit unsafe blocks and makes the safe surface auditable. Go has unsafe.Pointer but no borrow checker; Java has no pointer arithmetic but does have nulls and data races. The Rust difference is not that unsafe disappears; it is that the unsafe surface can be small, named, documented, and tested independently of the rest of the program."),l("Why is a safe wrapper around an unsafe operation more valuable than a large unsafe function, even when both are correct?","A safe wrapper defines the invariant once and exposes an API that cannot violate it; callers do not need to repeat the proof. A large unsafe function spreads the proof across unrelated logic, making review and testing harder. The wrapper also gives Miri and unit tests a narrow target: if the wrapper is sound, safe callers cannot trigger the underlying undefined behaviour through its API.","Think about how many places would need to be audited if the unsafe block were copied instead of wrapped."),c(["Rewrite the raw-pointer read with `get(1)` and compare the safety comments; explain what the safe version makes impossible.","Write a `MaybeUninit` array, initialize every element in a loop, then read it back only after the loop; run it under Miri if available.","Create a tiny C function, call it through FFI, and write a safe wrapper that documents the null and range preconditions."]),d("Unsafe Lab \xB7 Sum through a raw pointer","Sum the values [1, 2, 3, 4] using one raw pointer and pointer.add. Print the total.","let values = [1, 2, 3, 4];\\n// Sum the values through a raw pointer and print the total.\\n","10",["Start from values.as_ptr().","Use unsafe { *pointer.add(index) } inside the loop."],'let values = [1, 2, 3, 4];\\nlet pointer = values.as_ptr();\\nlet mut total = 0;\\nfor index in 0..values.len() {\\n    total += unsafe { *pointer.add(index) };\\n}\\nprintln!("{}", total);',"The safe slice would be shorter. The lab is not a recommendation; it is a small enough unsafe surface to state the proof and see how easily a bounds mistake would become undefined behaviour."),h(["Run the raw-pointer and MaybeUninit examples; write the safety invariant for each in one sentence before reading the comment.","Reproduce the transmute error, then explain why a same-size transmute can still be unsound.","Read the FFI sketch and list every assumption the Rust compiler cannot check.","Solve the guarded-window problem with a safe API; add a test for a start past the end and a negative length.","Summarise when you will allow unsafe in your own code and what evidence you will require before merging it."]),u("chapter 19 and chapter 20","The Nomicon and the Miri documentation are the authority on aliasing, validity, and undefined behaviour.")],checkpoint:p("Use MaybeUninit to initialize a u32 with 5, then print it with assume_init.","use std::mem::MaybeUninit;\\nlet mut slot = MaybeUninit::<u32>::uninit();\\n// Write 5, assume it is initialized, and print the value.\\n","5",["Call slot.write(5) before assume_init.","assume_init is unsafe because the compiler cannot know the slot was written."],'use std::mem::MaybeUninit;\\nlet mut slot = MaybeUninit::<u32>::uninit();\\nslot.write(5);\\nprintln!("{}", unsafe { slot.assume_init() });'),problem:"rsd-20-unsafe-slice"}];var P=[{id:"rsd-21-macros",title:"Seminar 21 \xB7 Macros generate code, not magic",summary:"Read macro_rules as a syntax-directed code generator, use fragments and repetition with confidence, and know when a function or generic is the better tool.",level:"advanced",minutes:110,language:"rust",tags:["Rust","Macros","macro_rules","Hygiene","Metaprogramming"],objectives:["Explain when a macro expands and why it sees syntax rather than runtime values.","Write macro_rules patterns with expression fragments, repetition, and recursion.","Use hygiene and fragment specifiers to avoid accidental capture.","Decide between a macro, a generic function, and a trait when all three could work."],sections:[e("A macro is a program that runs earlier than the program you think you are writing. It receives tokens, matches them against patterns, and produces new tokens that the compiler then type-checks. That timing is the whole story: a macro can accept syntax that a function cannot, generate repeated code without a loop, and create new items. It cannot inspect a runtime value, and it cannot make an invalid program valid."),e("`macro_rules!` is the declarative form. Each rule has a pattern on the left and a transcription on the right. The pattern is matched against the call site, and the transcription is inserted in place of the call. `$name:expr` captures one expression; `$name:ident` captures one identifier; `$name:ty` captures a type; `$name:tt` captures one token tree. The fragment matters because it decides how much syntax the macro swallows and how the captured piece may be used later."),a(String.raw`macro_rules! make_pair {
    ($left:expr, $right:expr) => {
        ($left, $right)
    };
}

fn main() {
    let pair = make_pair!(3 + 4, 5 * 6);
    println!("{} {}", pair.0, pair.1);
}`,"The macro does not evaluate 3 + 4. It captures the expression, then places it inside a tuple; evaluation happens in the generated code."),e("Repetition is where macros start to earn their keep. `$( ... ),*` means repeat the enclosed pattern zero or more times, separated by commas. The same syntax on the transcription side repeats the body for every captured element. A recursive macro can process one item and delegate the rest, which is how many small macros avoid writing a rule for every possible arity."),a(String.raw`macro_rules! sum_all {
    () => { 0 };
    ($head:expr $(, $tail:expr)*) => {
        $head + sum_all!($($tail),*)
    };
}

fn main() {
    let total = sum_all!(1, 2, 3, 4);
    println!("{}", total);
}`,"The first rule is the base case. The second consumes one expression and recursively expands the rest; the repetition syntax keeps the generated expression balanced."),e("A macro is not a textual find-and-replace. The compiler tracks the syntax context of every identifier, which is macro hygiene. An identifier introduced inside the macro is distinct from an identifier with the same spelling at the call site, so a local named `value` cannot accidentally capture the macro's internal `value`."),a(String.raw`macro_rules! double {
    ($value:expr) => {{
        let result = $value * 2;
        result
    }};
}

fn main() {
    let result = 100;
    let doubled = double!(21);
    println!("{} {}", result, doubled);
}`,"The macro's `result` and the caller's `result` are different bindings. Hygiene prevents the expansion from silently changing the caller's variable."),o(String.raw`macro_rules! one {
    ($value:expr) => { $value };
}

fn main() {
    let value = one!(1, 2);
    println!("{}", value);
}`,"The macro accepts exactly one expression, but the call supplies two. The diagnostic is a macro matching error (`no rules expected the token ','`), not a type error, because expansion fails before type checking begins."),n("Under the hood: expansion is a compiler phase","Macro expansion happens before name resolution and type checking. The compiler parses the invocation, matches rules in order, substitutes captured fragments, and then parses the result as ordinary Rust. `cargo expand` (or `rustc -Zunpretty=expanded` on nightly) shows the generated code. A macro can therefore generate items, impls, and even other macros; it cannot inspect a value that only exists at runtime. Expansion errors are reported at the invocation site, which is why macro diagnostics can feel disconnected from the code you wrote.","note"),e("Use a macro when the problem is syntactic. Repeating a field list across a struct and an impl, building a domain-specific literal, or accepting a variable number of typed arguments are macro-shaped problems. Use a generic function when the problem is about types and the body is ordinary code. Use a trait when the behavior must be implemented by many types. A macro that could have been a function is usually a liability: it is harder to debug, harder for an IDE to analyze, and it can produce worse error messages."),e("The ecosystem has two macro families. Declarative `macro_rules!` macros live in your crate and are ideal for small syntax conveniences. Procedural macros are separate crates that receive a token stream and return a token stream; they power `#[derive(...)]`, attribute macros, and function-like macros that need to inspect or generate complex code. Procedural macros are powerful, but they add a compile-time dependency and a second crate to maintain. Start declarative, and move to procedural only when the syntax cannot be expressed with pattern matching."),n("From another language: macros are not preprocessor text","C and C++ macros are token substitution with textual hazards; a macro parameter can be evaluated twice or captured by a name. Rust macros are parsed token trees with hygiene and explicit fragment types. Lisp macros are closer in spirit because they receive code as data, but Rust's macro system is deliberately restricted so that type checking still happens after expansion. Python decorators and Ruby metaprogramming change objects or classes at runtime; Rust macros change the program before it exists.","note"),t("When does a macro_rules macro run?",["At runtime, when the generated function is called","During compilation, before type checking","When the crate is linked","Only in debug builds"],1,"Expansion is a compile-time phase that produces tokens for the ordinary parser and type checker."),t("Which fragment should capture a single expression such as `3 + 4`?",["$value:ident","$value:tt","$value:expr","$value:item"],2,"The expr fragment captures a complete expression and allows it to be used where an expression is expected."),t("Why is a generic function often better than a macro for repeated behavior?",["Generics run faster in every case","Generics are type-checked, documented, and produce clearer errors","Macros cannot call functions","Macros are deprecated"],1,"A generic function participates in type checking and tooling; a macro only generates syntax and can fail in less obvious ways."),l("Explain the difference between a macro, a generic function, and a trait, and give one problem that genuinely needs a macro.","A macro transforms syntax before type checking and can accept forms a function cannot, such as a variable number of arguments or a new item declaration. A generic function is ordinary type-checked code parameterized over types, and a trait names behavior implemented by types. A macro is justified when the input is syntax itself, such as a `vec!`-style literal or a derive that generates an impl; if the input is a value and the output is a value, a function is usually clearer."),c(["Add a `make_triple!` macro that captures three expressions and returns a tuple.","Change `sum_all!` to use `;` as the separator instead of `,`, then update the call site.","Rewrite `double!` as a generic function and compare the call-site syntax and the diagnostic when you pass a string."]),d("Book Lab \xB7 A macro with a fragment","Define `square!` so that `square!(5)` expands to `5 * 5`, then print the result. The answer is 25.",`// Define square!, then print square!(5).
`,"25",["Use `($value:expr) => { $value * $value };`.","A macro invocation needs the exclamation mark."],`macro_rules! square {
    ($value:expr) => {
        $value * $value
    };
}

println!("{}", square!(5));`,"The macro captures a syntax fragment and expands it in place. Hygiene keeps the expansion from capturing names at the call site, and the fragment type decides how much syntax is accepted."),h(["Minutes 0-15: type both macro examples, run them, then use `cargo expand` or a small test to inspect the generated code.","Minutes 15-35: write `sum_all!` from memory, add a base case, and test the empty invocation.","Minutes 35-55: deliberately break a macro call and read the expansion error; then complete the Book Lab.","Minutes 55-80: solve the macro assertion problem without using `assert!` inside the public function; write the macro first.","Minutes 80-110: answer the retrieval prompt, then write a short decision rule for macro versus function. Apply it to two helpers in your own code."]),u("chapter 19.5, the macros section of the advanced features chapter","The Book introduces declarative macros and procedural macros; this seminar adds the expansion model and a decision procedure.")],checkpoint:p("Define `max!` as a macro that takes two expressions and evaluates to the larger one, then print max!(3, 7).",`// Define max!, then print max!(3, 7).
`,"7",["Use `$left:expr` and `$right:expr`.","An if expression can produce the value: `if $left > $right { $left } else { $right }`."],`macro_rules! max {
    ($left:expr, $right:expr) => {
        if $left > $right { $left } else { $right }
    };
}

println!("{}", max!(3, 7));`),problem:"rsd-21-macro-assert"},{id:"rsd-22-advanced-traits",title:"Seminar 22 \xB7 Advanced traits are API contracts",summary:"Use associated types, GATs, operator traits, sealed traits, and dispatch deliberately, so generic code stays expressive without becoming unreadable.",level:"advanced",minutes:120,language:"rust",tags:["Rust","Traits","GATs","Operators","Dispatch"],objectives:["Choose between an associated type and a generic parameter at the trait boundary.","Use a generic associated type to express a borrow tied to the receiver.","Implement an operator trait without hiding a non-obvious contract.","Recognise object safety and use static or dynamic dispatch on purpose."],sections:[e("A basic trait answers one question: what can this type do? An advanced trait answers a harder one: what does the caller need to know about the result? Associated types, generic associated types, associated constants, operator traits, and sealed traits are all ways of putting more of that answer into the signature. The payoff is a contract the compiler can check; the cost is a more demanding public API."),e("Start with an associated type when a trait has exactly one natural output for each implementation. `Iterator::Item` is the canonical example: a `Vec<i32>` iterator yields `i32`, not some arbitrary type chosen by the caller. A generic parameter would force every use site to name that output even when it is obvious, and it would allow multiple implementations for one type."),a(String.raw`trait First {
    type Item;
    fn first(&self) -> Option<&Self::Item>;
}

impl First for Vec<i32> {
    type Item = i32;

    fn first(&self) -> Option<&i32> {
        self.as_slice().first()
    }
}

fn main() {
    let values = vec![10, 20, 30];
    println!("{:?}", values.first());
}`,"The associated type says every Vec<i32> has one First::Item. The method can then return a reference without a type parameter at every call site."),e("A generic associated type, or GAT, lets the associated type itself be parameterized by a lifetime. That is how a lending iterator can return a borrow tied to the receiver: the value exists only as long as the call borrows from `self`. GATs are the right tool for traits that produce references, not for traits that merely produce owned values."),a(String.raw`trait Lender {
    type Item<'a> where Self: 'a;
    fn lend<'a>(&'a self) -> Self::Item<'a>;
}

struct Words(Vec<String>);

impl Lender for Words {
    type Item<'a> = &'a str;

    fn lend<'a>(&'a self) -> &'a str {
        self.0[0].as_str()
    }
}

fn main() {
    let words = Words(vec![String::from("borrow")]);
    println!("{}", words.lend());
}`,"The lifetime on Item says the returned &str cannot outlive the borrow of Words. That is the relationship a plain associated type cannot express."),e("Operator traits are ordinary traits with special syntax. Implementing `Add` for a type lets `a + b` call `add`; implementing `Index` lets `values[i]` call `index`. These are not decoration. `+` should behave like addition: if it opens a network connection or mutates global state, the operator is lying. Implement operators for local semantic types, not as a shortcut for every method with two arguments."),a(String.raw`use std::ops::Add;

#[derive(Debug, Copy, Clone)]
struct Point {
    x: i32,
    y: i32,
}

impl Add for Point {
    type Output = Point;

    fn add(self, other: Point) -> Point {
        Point {
            x: self.x + other.x,
            y: self.y + other.y,
        }
    }
}

fn main() {
    let sum = Point { x: 2, y: 3 } + Point { x: 4, y: 5 };
    println!("{} {}", sum.x, sum.y);
}`,"The Output associated type names what + returns. Taking self by value is a deliberate choice; a type that is cheap to copy can add without borrowing."),e("A sealed trait is a public trait that downstream crates cannot implement. The pattern is a private supertrait: `pub trait Close: private::Sealed`. Callers can use the trait as a bound, but only your crate can add implementations. That gives you the freedom to add variants or methods later without breaking downstream implementations. Use it when the set of implementors is part of your design, not when you merely want to discourage imitation."),e("Object safety decides whether a trait can be used behind `dyn Trait`. A trait is object-safe when its methods do not return `Self`, do not have generic parameters, and do not require `Self: Sized` in a way that prevents a vtable. `Clone` is the classic counterexample: it returns `Self`, so `dyn Clone` is not a legal type. When you need cloning through a trait object, write a `clone_box` method that returns `Box<dyn Trait>` and implement it for each concrete type."),o(String.raw`fn duplicate(value: &dyn Clone) -> Box<dyn Clone> {
    Box::new(value.clone())
}

fn main() {
    let value = String::from("rust");
    let copy = duplicate(&value);
    println!("{}", copy.len());
}`,"error[E0038]: the trait `Clone` cannot be made into an object. Clone::clone returns Self, so a vtable cannot know the concrete return type. The help suggests using a Sized bound or a different design."),n("Under the hood: vtables versus monomorphization","A generic function is monomorphized: the compiler generates a specialized copy for each concrete type, so calls are direct and can inline. A `dyn Trait` value is a fat pointer: one pointer to the data and one to a vtable of function pointers. The call is indirect, and the concrete type is erased. Static dispatch favors speed and inlining; dynamic dispatch favors binary size and runtime extensibility. Neither is automatically better; the boundary should be chosen from the extension point the program actually needs.","note"),e("Dispatch is an API decision, not an optimization afterthought. `impl Trait` in argument position accepts any one concrete type and monomorphizes; `&dyn Trait` accepts different concrete types at runtime. Returning `impl Trait` hides the concrete type and promises only the trait. Returning `Box<dyn Trait>` erases it and lets the caller store values of different types together. Choose based on whether the set of types is known at compile time and whether the caller needs to name it."),n("Design review: associated type or generic parameter?","Use an associated type when each implementation has exactly one natural output: Iterator::Item, Add::Output, First::Item. Use a generic parameter when the caller legitimately chooses the output type or when one type needs multiple implementations: `From<T>` can be implemented for many T on the same target. If a caller would have to write a turbofish at every use site to disambiguate, the parameter probably wants to be an associated type.","note"),t("What does an associated type express that a generic parameter often cannot?",["A runtime value","Exactly one natural output per implementation","A heap allocation","A lifetime that outlives the program"],1,"The associated type is part of the implementation; callers do not choose it independently for each call."),t("Why is Clone not object-safe?",["It has no methods","clone returns Self, so a vtable cannot know the concrete return type","It requires Copy","It is not in the standard library"],1,"Object safety requires a fixed return type; Self is erased behind dyn Trait."),t("What is the main runtime cost of dyn Trait compared with a generic bound?",["A garbage collector pause","An indirect call through a vtable","A heap allocation for every method call","A thread spawn"],1,"The vtable call is indirect and prevents some inlining; the data itself does not necessarily allocate."),l("Explain the difference between an associated type and a generic parameter on a trait, and say which one you would use for a trait that converts a value into a caller-chosen type.","An associated type is chosen by the implementation and is the same for every use of that implementation; a generic parameter is chosen at the use site and allows multiple implementations with different type arguments. A conversion into a caller-chosen type is generic, which is why `From<T>` is parameterized by T. An iterator's item is associated because each iterator has one natural item type.","Ask who chooses the type: the implementation or the caller."),c(["Add a second implementation of First for `[String; 2]` and notice that the associated type changes with the implementation.","Implement `Index<usize>` for a small Pair struct and print the second element with `pair[1]`.","Make a trait with a generic method and try to store it in a Box<dyn Trait>; read the object-safety error and explain it."]),d("Book Lab \xB7 Operator traits are contracts","Implement Add for Point so that adding (2, 3) and (4, 5) prints 6 8.",`use std::ops::Add;

#[derive(Debug, Copy, Clone)]
struct Point { x: i32, y: i32 }
// Implement Add for Point, then print the sum of (2, 3) and (4, 5).
`,"6 8",["Set `type Output = Point`.","Take self and other by value and return a new Point."],`use std::ops::Add;

#[derive(Debug, Copy, Clone)]
struct Point { x: i32, y: i32 }

impl Add for Point {
    type Output = Point;
    fn add(self, other: Point) -> Point {
        Point { x: self.x + other.x, y: self.y + other.y }
    }
}

let sum = Point { x: 2, y: 3 } + Point { x: 4, y: 5 };
println!("{} {}", sum.x, sum.y);`,"Operator traits are ordinary traits that the language gives special syntax. The Output associated type is the contract; if + returns something surprising, the operator is the wrong tool."),h(["Minutes 0-15: run the First and Lender examples, then add a method that returns a borrowed item from a struct.","Minutes 15-35: implement Add for a local Point and Index for a local Pair; predict the call syntax before compiling.","Minutes 35-55: reproduce the dyn Clone error, then replace it with a clone_box method and a Box<dyn Shape> collection.","Minutes 55-85: solve the matrix-ops problem using an Add impl; test mismatched dimensions before deciding whether to reject or pad.","Minutes 85-120: answer the retrieval prompt, then write a table comparing associated types, generic parameters, impl Trait, and dyn Trait for your own API."]),u("chapter 19.2 and 19.3, advanced traits and advanced types","The Book covers associated types, operator overloading, and object safety; this seminar adds GATs and a dispatch decision table.")],checkpoint:p("Implement Index<usize> for Pair { left: 10, right: 20 } and print pair[1].",`use std::ops::Index;
struct Pair { left: i32, right: i32 }
// Implement Index<usize>, then print pair[1].
`,"20",["Set `type Output = i32`.","The index method returns a reference: match 0 to &self.left and everything else to &self.right."],`use std::ops::Index;
struct Pair { left: i32, right: i32 }

impl Index<usize> for Pair {
    type Output = i32;
    fn index(&self, index: usize) -> &i32 {
        if index == 0 { &self.left } else { &self.right }
    }
}

let pair = Pair { left: 10, right: 20 };
println!("{}", pair[1]);`),problem:"rsd-22-matrix-ops"},{id:"rsd-23-api-design",title:"Seminar 23 \xB7 Make illegal states unrepresentable",summary:"Design types that carry their invariants: newtypes, phantom data, typestate builders, enums over booleans, and errors that tell the caller what to do.",level:"advanced",minutes:110,language:"rust",tags:["Rust","API design","Newtypes","Typestate","PhantomData"],objectives:["Use a newtype to give a primitive a domain meaning and a checked constructor.","Express a protocol as typestate so invalid call orders do not compile.","Choose an enum over a pair of booleans and a typed error over a string.","Keep a public API semver-friendly by hiding representation details."],sections:[e("Every public type is a promise about which values can exist. A `String` named `email` promises nothing; an `Email` with a private field and a `parse` constructor can promise that every value contains an `@` and a non-empty domain. The compiler cannot enforce a comment, but it can enforce a constructor. Designing with types means moving invariants out of documentation and into the only place a caller cannot bypass."),e("A newtype is a single-field wrapper that gives a primitive a new identity. It costs nothing at runtime in the common case, prevents accidental mixing of values with the same representation, and gives you one place to validate. The field should usually be private, with a constructor that returns `Result` or `Option`; a public tuple field is an invitation to bypass the check."),a(String.raw`#[derive(Debug, Clone, Copy, PartialEq)]
struct Meters(f64);

#[derive(Debug, Clone, Copy, PartialEq)]
struct Seconds(f64);

fn speed(distance: Meters, time: Seconds) -> f64 {
    distance.0 / time.0
}

fn main() {
    let distance = Meters(100.0);
    let time = Seconds(9.58);
    println!("{:.2}", speed(distance, time));
}`,"Meters and Seconds have the same representation, but the compiler will not let you pass one where the other is expected. The names document the unit at every call site."),e("A typestate builder encodes a protocol in the type parameter. `Builder<NoHost>` has no `build` method; calling `.host(...)` returns `Builder<HasHost>`, which does. The invalid call order is not a runtime error and not a documentation warning; it is a method that does not exist. This is useful for request builders, state machines, and APIs where a missing step would be a serious bug."),a(String.raw`use std::marker::PhantomData;

struct NoHost;
struct HasHost;

struct RequestBuilder<State> {
    host: Option<String>,
    path: String,
    state: PhantomData<State>,
}

impl RequestBuilder<NoHost> {
    fn new(path: &str) -> Self {
        Self { host: None, path: path.to_string(), state: PhantomData }
    }

    fn host(self, host: &str) -> RequestBuilder<HasHost> {
        RequestBuilder {
            host: Some(host.to_string()),
            path: self.path,
            state: PhantomData,
        }
    }
}

impl RequestBuilder<HasHost> {
    fn build(self) -> String {
        format!("{}{}", self.host.unwrap_or_default(), self.path)
    }
}

fn main() {
    let request = RequestBuilder::new("/v1/health").host("https://api.example").build();
    println!("{}", request);
}`,"PhantomData carries the state at the type level without storing a value. The only way to obtain a HasHost builder is to call host, so build cannot be reached too early."),e("A phantom type parameter is a type-level marker that does not own data. It is zero-sized, but it changes the type and therefore the methods available. Use it when the state matters to the API but has no runtime representation: units, permissions, protocol phases, or ownership markers. Do not use it to encode a value that can change at runtime; a normal field is clearer."),o(String.raw`use std::marker::PhantomData;

struct NoHost;
struct Builder<State> { state: PhantomData<State> }

impl Builder<NoHost> {
    fn new() -> Self { Self { state: PhantomData } }
}

fn main() {
    let builder = Builder::new();
    let request = builder.build();
    println!("{}", request);
}`,"error[E0599]: no method named `build` found for struct `Builder<NoHost>`. The method exists only on the HasHost state, so the protocol violation is a compile error rather than a runtime check."),e("Prefer an enum to a set of booleans when the combinations are not independent. `{ loading: bool, error: bool, data: Option<T> }` permits the impossible state `loading && error && data.is_some()`. `enum State<T> { Loading, Ready(T), Failed(String) }` permits exactly one. The enum also forces every consumer to handle every case, which is how a new state becomes a compile-time checklist instead of a production surprise."),e("Errors are part of the API. A `Result<T, String>` tells the caller that something failed but not what they can do about it. A typed error with variants for validation, not-found, and conflict lets the caller match and recover, while `Display` gives the human message. If the caller should never branch on the reason, an opaque error type is honest; if they should, expose the variants. Do not make every error public just because it exists."),n("Under the hood: zero-sized markers and niche layout","`PhantomData<T>` is a zero-sized type; it changes variance and drop-check behaviour but occupies no bytes. A newtype over `u64` usually has the same size and alignment as `u64`, and the compiler can optimize it away entirely. `Option<NonZeroU64>` is the same size as `u64` because zero is an unused niche. These are layout facts, not guarantees you should depend on unless the standard library documents them; measure with `size_of` when it matters.","note"),n("Design review: semver is a type-level promise","Adding a variant to a public enum is a breaking change for exhaustive matches; adding a method to a public trait is breaking for downstream implementors; changing a private field is not breaking at all. That asymmetry is why newtypes and sealed traits matter. Keep representation private, expose constructors with validation, and treat every public enum as a commitment about future variants.","note"),t("What does a newtype primarily add over the wrapped primitive?",["A heap allocation","A distinct type with one place to enforce an invariant","Faster arithmetic","Automatic serialization"],1,"The wrapper gives the value a domain identity and a constructor boundary; the representation may be identical."),t("Why does Builder<NoHost> fail to compile when you call build?",["build panics at runtime","The method is implemented only for Builder<HasHost>","PhantomData is private","Rust cannot infer the state"],1,"Typestate moves the protocol into method availability, so an invalid order has no method to call."),t("Why is an enum usually better than three independent booleans for a request state?",["It uses less memory in every case","It makes invalid combinations unrepresentable","It avoids pattern matching","It allows inheritance"],1,"A sum type has exactly one variant, while independent booleans can express combinations that make no sense."),l("Explain how a private-field newtype and a typestate builder each prevent an invalid state, and give one API where each is appropriate.","A newtype with a private field forces every caller through a constructor that validates the value, so an invalid Email or Meters cannot be constructed outside the module. A typestate builder makes methods available only after the required steps, so an incomplete request cannot call build. Use a newtype for a validated scalar; use typestate for a multi-step protocol with an order."),c(["Add a checked `Email::parse` that rejects strings without an @ and a non-empty domain; test three invalid inputs.","Add a `path` setter to the typestate builder before host and make the invalid order fail to compile.","Replace a pair of booleans in a small struct with an enum and rewrite every use site."]),d("Book Lab \xB7 A unit that cannot be confused","Define Celsius and Fahrenheit newtypes. Convert 100 degrees Celsius to Fahrenheit and print 212.",`#[derive(Debug, Clone, Copy)]
struct Celsius(f64);
#[derive(Debug, Clone, Copy)]
struct Fahrenheit(f64);
// Convert 100 C to F and print the result.
`,"212",["F = C * 9 / 5 + 32.","Construct Fahrenheit with the computed value."],`#[derive(Debug, Clone, Copy)]
struct Celsius(f64);
#[derive(Debug, Clone, Copy)]
struct Fahrenheit(f64);

let celsius = Celsius(100.0);
let fahrenheit = Fahrenheit(celsius.0 * 9.0 / 5.0 + 32.0);
println!("{}", fahrenheit.0);`,"The newtypes make the conversion direction explicit. A function taking Fahrenheit cannot accidentally receive a Celsius value, even though both wrap an f64."),h(["Minutes 0-15: implement the newtypes and typestate builder, then remove the host call and read the compile error.","Minutes 15-35: add a checked constructor for a domain value and test empty, malformed, and valid input.","Minutes 35-55: replace a boolean state pair in a small program with an enum; count how many match arms the compiler demands.","Minutes 55-85: solve the build-request problem with a typestate builder and validate the host and path before returning.","Minutes 85-110: answer the retrieval prompt, then write the public API of a module as signatures and mark every invariant a caller could violate."]),u("chapters 5, 6, 10, and 17, read as a design sequence","The Book teaches structs, enums, generics, and trait objects separately; this seminar combines them into an API-design method.")],checkpoint:p("Define a private-field UserId(u32) newtype with a `new` constructor and a `value` method, then print UserId::new(7).value().",`// Define UserId, then print the value for 7.
`,"7",["Keep the field private.","The constructor can be a const fn or a normal associated function."],`struct UserId(u32);

impl UserId {
    fn new(value: u32) -> Self { Self(value) }
    fn value(&self) -> u32 { self.0 }
}

println!("{}", UserId::new(7).value());`),problem:"rsd-23-typestate-builder"},{id:"rsd-24-performance",title:"Seminar 24 \xB7 Performance is a measurement, not a vibe",summary:"Profile before optimizing, reason about allocations and cache locality, and use iterators and release settings without trading clarity for imaginary speed.",level:"advanced",minutes:110,language:"rust",tags:["Rust","Performance","Allocation","Iterators","Benchmarking"],objectives:["Measure a baseline before changing code, and separate compile-time from runtime costs.","Reduce allocations with capacity planning, borrowing, and in-place algorithms.","Explain how layout and access order affect cache behaviour.","Recognise when an iterator is clearer and at least as fast as a manual loop."],sections:[e("Performance work starts with a question, not a rewrite. The question is: which operation is too slow for the user, on which input, and how do I know? A benchmark without a baseline is a number without a meaning. A profile without a workload is a story about the compiler. Measure the current program on a representative input, write the number down, make one change, and measure again. If the change does not move the number, revert it."),e("The first cost to examine is allocation. Every `String::from`, `to_string`, `Vec::new` that grows, and `Box::new` may call the allocator. Allocation is not slow in isolation, but it is a function call into shared state, it can move data, and it fragments the heap. Borrowing a `&str` instead of cloning a `String`, reserving capacity before a known number of pushes, and reusing a buffer across iterations often remove more time than a clever algorithm."),a(String.raw`fn main() {
    let mut values = Vec::with_capacity(5);
    for number in 1..=5 {
        values.push(number);
    }
    println!("len={} capacity={}", values.len(), values.capacity());
}`,"with_capacity reserves storage for five elements before the loop. The vector does not reallocate as it grows to that size."),e("The second cost is memory layout. A `Vec<Point>` stores every Point contiguously, so iterating it reads sequential cache lines. A `Vec<Box<Point>>` stores pointers contiguously but the points themselves wherever the allocator put them; every access is an extra indirection and a likely cache miss. The same data can be fast or slow depending on whether it is hot and contiguous. Do not chase this before measuring, but do notice when a hot loop walks a graph of pointers instead of a slice."),a(String.raw`fn main() {
    let mut values = vec![5, 1, 4, 2, 3];
    values.sort_unstable();
    let total: i32 = values.iter().sum();
    println!("{:?} {}", values, total);
}`,"sort_unstable does not preserve equal elements, which is often the right trade when order among equal keys is irrelevant. A slice iterator is contiguous and bounds-check-free in the loop."),e("Iterators are not a slower abstraction in Rust. Adapters such as `map` and `filter` are lazy, and the compiler typically fuses the chain into one loop with no intermediate collection. A manual index loop can be equally fast, but it often includes a bounds check the iterator can prove unnecessary. Write the clearer version first; inspect the assembly or benchmark only when the hot path matters."),e("Bounds checks are another measurable cost. Indexing a slice checks `index < len` on every access; iterating with `for value in &values` carries the length once and removes the per-element check. `get_unchecked` removes the check but moves the proof into an unsafe block, which is rarely worth it. The compiler often eliminates checks it can prove redundant, so do not replace clear indexing with unsafe code on the assumption that the check is the bottleneck."),o(String.raw`fn main() {
    let mut values = vec![1, 2, 3];
    let first = &values[0];
    values.push(4);
    println!("{}", first);
}`,"error[E0502]: cannot borrow `values` as mutable because it is also borrowed as immutable. The push may reallocate, invalidating the reference. This is both a correctness rule and a performance fact: growing a vector moves its elements."),n("Under the hood: profiles and code generation",'The debug profile compiles fast, keeps overflow checks, and disables most optimization. The release profile enables optimization, disables debug assertions and overflow checks by default, and may inline across functions. `lto = "thin"` or `"fat"` can improve cross-crate inlining at the cost of build time. `codegen-units = 1` gives the optimizer a larger view and can improve runtime at the cost of parallelism. `panic = "abort"` removes unwinding machinery but changes behaviour. Every one of these is a trade, not a free win.',"note"),e("A benchmark needs a stable workload and a way to prevent the optimizer from deleting the work. In a small program, `std::hint::black_box` hides a value from the optimizer. In a real project, use a benchmarking crate such as Criterion, which warms up, runs many samples, and reports a distribution rather than one number. Measure in release mode, pin the CPU if you need stable numbers, and separate setup from the measured loop."),a(String.raw`use std::hint::black_box;
use std::time::Instant;

fn main() {
    let values: Vec<i32> = (1..=1000).collect();
    let start = Instant::now();
    let mut total = 0;
    for _ in 0..1000 {
        total += black_box(&values).iter().sum::<i32>();
    }
    let elapsed = start.elapsed();
    println!("total={} elapsed_ms={}", total, elapsed.as_millis());
}`,"black_box prevents the optimizer from proving the loop has no observable effect. The elapsed time is illustrative, not a benchmark; use warmups and many samples for a real measurement."),n("From another language: no JIT, no garbage collector","Rust compiles ahead of time to native code. There is no JIT warmup and no garbage collector pause, but there is also no runtime profile feedback to guide optimization. The optimizer sees one crate at a time unless you enable LTO. In JavaScript or Java, the runtime can optimize a hot loop after observing it; in Rust, the release build decides once. That makes benchmark methodology and profile-guided optimization more valuable, not less.","note"),t("What is the first step of a performance investigation?",["Rewrite the hot loop with unsafe","Measure a baseline on a representative workload","Enable every release flag","Replace all Vecs with arrays"],1,"Without a baseline and a workload, you cannot tell whether a change helped or hurt."),t("Why can a slice iterator be faster than manual indexing?",["It uses the heap","It carries the length once and can eliminate repeated bounds checks","It bypasses the type system","It runs on another thread"],1,"The iterator has the slice length and can prove accesses are in bounds; indexing may check each time."),t("What does Vec::with_capacity change?",["The element type","The number of allocations needed before the vector grows beyond that capacity","The length","The drop order"],1,"It reserves storage up front; the length remains zero until elements are pushed."),l("Describe a measurement-first performance loop for a Rust function that processes a large Vec. Include the baseline, one likely allocation fix, and how you would verify the change.","Measure the current function on a representative input in release mode, recording time and allocations. Reserve capacity or borrow slices to remove avoidable allocations, then rerun the same workload and compare. Keep the change only if the number improves without hurting clarity or correctness; profile again to find the next bottleneck rather than stacking speculative optimizations."),c(["Run the capacity example and print the capacity before and after each push; explain every growth.","Replace a `Vec<String>` built from borrowed words with a `Vec<&str>` and measure both in release mode.","Sort a large vector with sort and sort_unstable, time both, and explain when the stability difference matters."]),d("Book Lab \xB7 Deduplicate in place","Remove adjacent duplicates from the sorted vector [1, 1, 2, 2, 3] in place, then print the resulting length. The answer is 3.",`let mut values = vec![1, 1, 2, 2, 3];
// Deduplicate in place, then print the new length.
`,"3",["Use a write index that starts at 1.","Compare each value with the last kept value, then truncate."],`let mut values = vec![1, 1, 2, 2, 3];
if !values.is_empty() {
    let mut write = 1;
    for read in 1..values.len() {
        if values[read] != values[write - 1] {
            values[write] = values[read];
            write += 1;
        }
    }
    values.truncate(write);
}
println!("{}", values.len());`,"The two-pointer pass keeps one write index and one read index. It never allocates and runs in O(n) time, which is the cache-friendly shape to look for in a hot path."),h(["Minutes 0-15: build the capacity example in debug and release; record whether overflow checks and optimization change the result.","Minutes 15-35: write a baseline for a function that builds a Vec<String>, then replace clones with borrows and measure.","Minutes 35-55: read the E0502 error, explain why push invalidates a reference, and fix it without unsafe.","Minutes 55-85: solve the deduplicate-sorted problem with an in-place two-pointer pass and test empty, single, and all-equal inputs.","Minutes 85-110: answer the retrieval prompt, then write a benchmark plan for one function you actually use, including input size and success criterion."]),u("chapter 13, iterators and performance, plus the release-profile material in appendix C")],checkpoint:p("Create a Vec with capacity 8, extend it with 1 through 5, and print whether its capacity is at least 8.",`// Build the vector and print true or false.
`,"true",["Use `Vec::with_capacity(8)`.","`extend(1..=5)` adds five elements without exceeding the reservation."],`let mut values = Vec::with_capacity(8);
values.extend(1..=5);
println!("{}", values.capacity() >= 8);`),problem:"rsd-24-cache-friendly"},{id:"rsd-25-lexer",title:"Seminar 25 \xB7 A lexer turns text into evidence",summary:"Build a real token stream with spans, handle whitespace and multi-character tokens, and see how recursive descent and Pratt parsing consume it.",level:"advanced",minutes:120,language:"rust",tags:["Rust","Parser","Lexer","Spans","Recursive descent"],objectives:["Design a token type that separates syntax kind from source location.","Write a lexer state machine that handles whitespace, numbers, identifiers, and operators.","Explain why spans belong in the token stream rather than in a later error message.","Trace a recursive-descent expression parser and recognise the Pratt alternative."],sections:[e("A compiler does not read characters one at a time and decide what the program means. It first turns the source into tokens: the smallest units that carry meaning. A number, an identifier, a keyword, an operator, and a parenthesis are different kinds. The lexer's job is to make that structure explicit and to remember where each token came from. Once tokens exist, the parser can reason about grammar instead of bytes."),e('A token has a kind, a piece of text or value, and a span. The span is the byte range in the original source, usually paired with a line and column for humans. Keeping the span on every token is what lets a later type error point at the exact expression that caused it. A parser that throws away locations produces diagnostics that say "invalid expression" without saying where.'),a(String.raw`#[derive(Debug, Clone, PartialEq)]
enum TokenKind {
    Number(i64),
    Ident(String),
    Plus,
    Star,
    LeftParen,
    RightParen,
}

#[derive(Debug, Clone, PartialEq)]
struct Token {
    kind: TokenKind,
    start: usize,
    end: usize,
}

fn main() {
    let token = Token { kind: TokenKind::Number(42), start: 0, end: 2 };
    println!("{:?} {}..{}", token.kind, token.start, token.end);
}`,"The kind carries the meaning; the span carries the evidence. The parser can match on kind and still report exactly where a token lives."),e("A hand-written lexer is a small state machine over bytes or characters. Skip whitespace, then inspect the next character: a digit starts a number, a letter or underscore starts an identifier, and a punctuation character maps to a fixed token. Numbers consume every following digit; identifiers consume letters, digits, and underscores. Multi-character operators require lookahead: `=` followed by `=` is a different token from `=` alone."),a(String.raw`#[derive(Debug, PartialEq)]
enum Token {
    Number(i64),
    Ident(String),
    Plus,
    Star,
    Unknown(char),
}

fn lex(source: &str) -> Vec<Token> {
    let mut tokens = Vec::new();
    let mut chars = source.chars().peekable();
    while let Some(character) = chars.next() {
        if character.is_whitespace() {
            continue;
        }
        if character.is_ascii_digit() {
            let mut value = character.to_digit(10).unwrap() as i64;
            while let Some(next) = chars.peek().copied().filter(|next| next.is_ascii_digit()) {
                chars.next();
                value = value * 10 + next.to_digit(10).unwrap() as i64;
            }
            tokens.push(Token::Number(value));
        } else if character.is_alphabetic() || character == '_' {
            let mut name = String::from(character);
            while let Some(next) = chars.peek().copied().filter(|next| next.is_alphanumeric() || *next == '_') {
                chars.next();
                name.push(next);
            }
            tokens.push(Token::Ident(name));
        } else {
            tokens.push(match character {
                '+' => Token::Plus,
                '*' => Token::Star,
                other => Token::Unknown(other),
            });
        }
    }
    tokens
}

fn main() {
    println!("{:?}", lex("12 + count * 3"));
}`,"The lexer uses one character of lookahead through Peekable. It consumes a whole number or identifier before emitting a token, so the parser never has to reassemble digits."),e("Unicode changes the unit of iteration. A Rust `char` is a Unicode scalar value, but a `String` is UTF-8 bytes; `chars()` handles the decoding for you. If identifiers may contain non-ASCII letters, use `char::is_alphabetic` rather than byte comparisons. If the language is ASCII-only, say so and reject the rest with a span. Either way, never slice a `String` at an arbitrary byte index; use char boundaries or track byte offsets from `char_indices`."),o(String.raw`fn first_word() -> &'static str {
    let text = String::from("borrow");
    &text[..3]
}

fn main() {
    println!("{}", first_word());
}`,"error[E0515]: cannot return reference to local variable `text`. The slice borrows a String that is dropped at the end of the function. A lexer that returns borrowed tokens must keep the source alive for the token stream's lifetime, or own the token text."),e('Spans turn a token stream into a diagnostic system. Store `start` and `end` as byte offsets; convert to line and column only when rendering. A span can cover one token, a whole expression, or the gap between two tokens for a "missing semicolon" error. The parser should carry the span of the construct it is building, not just the span of the last token it consumed.'),n("Under the hood: lexing is linear, parsing is structural","A lexer scans each character once, so its cost is O(n) in the source length. A recursive-descent parser consumes the token stream with one lookahead token and a function per grammar rule. A Pratt parser attaches a binding power to each operator and handles precedence with a loop; it is smaller than a separate precedence-climbing function for every level. Neither approach needs a parser generator, and both produce better errors when written by hand.","note"),e("A recursive-descent expression parser has one function per precedence level. `parse_expr` handles addition and subtraction, calling `parse_term` for each side. `parse_term` handles multiplication and division, calling `parse_factor` for numbers and parenthesised expressions. The call stack encodes precedence: a term is built before it becomes an operand of a sum. A Pratt parser encodes the same information as a table of binding powers and a loop, which scales more gracefully to many operators."),a(String.raw`struct Parser<'a> {
    bytes: &'a [u8],
    position: usize,
}

impl<'a> Parser<'a> {
    fn new(source: &'a str) -> Self {
        Self { bytes: source.as_bytes(), position: 0 }
    }

    fn skip_space(&mut self) {
        while self.position < self.bytes.len() && self.bytes[self.position].is_ascii_whitespace() {
            self.position += 1;
        }
    }

    fn number(&mut self) -> i64 {
        self.skip_space();
        let start = self.position;
        while self.position < self.bytes.len() && self.bytes[self.position].is_ascii_digit() {
            self.position += 1;
        }
        std::str::from_utf8(&self.bytes[start..self.position])
            .unwrap()
            .parse()
            .unwrap()
    }

    fn expr(&mut self) -> i64 {
        let mut value = self.number();
        loop {
            self.skip_space();
            match self.bytes.get(self.position) {
                Some(b'+') => {
                    self.position += 1;
                    value += self.number();
                }
                Some(b'*') => {
                    self.position += 1;
                    value *= self.number();
                }
                _ => break,
            }
        }
        value
    }
}

fn main() {
    let mut parser = Parser::new("2 + 3 * 4");
    println!("{}", parser.expr());
}`,"This miniature parser evaluates left-to-right, so it is not yet precedence-correct. It shows the shape: one cursor, one lookahead, and a loop that consumes operators until the expression ends."),n("From another language: regex is not a parser","A regular expression can recognize a token or a simple format, but it cannot balance parentheses or respect operator precedence without becoming a parser in disguise. JavaScript's lexers are often generated or hand-written state machines; Python's tokenizer is hand-written. Rust's ecosystem offers parser combinators such as nom and parser generators such as lalrpop, but a hand-written lexer plus recursive descent is the best way to learn what those tools generate.","note"),t("Why does a token carry a span?",["To make the token larger","To preserve source location for later diagnostics","To sort tokens by line","To avoid ownership"],1,"Spans let the parser and type checker point at the exact source range that caused an error."),t("What does a lexer do with `12 + count`?",["Evaluates it to 12","Emits number, plus, identifier tokens","Builds an AST","Checks types"],1,"The lexer classifies syntax; evaluation and type checking happen later."),t("Why can `&text[..3]` in a function returning &'static str not compile?",["Slicing is unsafe","It returns a reference to a local String that is dropped","3 is not a valid index","Strings are not UTF-8"],1,"The returned reference would outlive the owner, so the compiler rejects it with E0515."),l("Describe the lexer-parser pipeline for a small expression language, including what the token owns, what the span records, and how precedence is represented in a recursive-descent parser.","The lexer scans the source once and emits tokens, each with a kind, a value or text, and a byte span. The parser consumes the token stream with one lookahead and calls one function per precedence level; a sum calls a term for each operand, and a term calls a factor, so multiplication binds tighter by construction. Spans travel with the AST so later errors can point back to the source."),c(["Add `-` and `/` tokens and extend the lexer, then test `8 - 2 / 2`.","Record line and column for each token and print the span of the first identifier.","Fix the miniature parser to respect multiplication precedence, then add parentheses."]),d("Book Lab \xB7 Count tokens","Lex the source `12 + x` and print the number of tokens. The answer is 3.",`let source = "12 + x";
// Count the tokens produced by a lexer for numbers, identifiers, and +.
`,"3",["Skip whitespace.","A number and an identifier each consume more than one character."],`let source = "12 + x";
let mut count = 0;
let mut chars = source.chars().peekable();
while let Some(character) = chars.next() {
    if character.is_whitespace() { continue; }
    if character.is_ascii_digit() {
        while chars.peek().is_some_and(|next| next.is_ascii_digit()) { chars.next(); }
        count += 1;
    } else if character.is_alphabetic() {
        while chars.peek().is_some_and(|next| next.is_alphanumeric()) { chars.next(); }
        count += 1;
    } else {
        count += 1;
    }
}
println!("{}", count);`,"A lexer groups characters into meaningful units. Whitespace is skipped, while a run of digits or letters becomes one token."),h(["Minutes 0-20: build the token type and lexer, then add a `-` token and a test for `8 - 2`.","Minutes 20-45: add byte spans and print the span of every token in a short expression.","Minutes 45-70: fix the parser to respect multiplication precedence and add parentheses.","Minutes 70-95: solve the tokenize problem; decide whether to return token text or a tagged string and keep the output deterministic.","Minutes 95-120: answer the retrieval prompt, then sketch a Pratt parser table for +, *, and parentheses and explain where precedence lives."]),u("chapter 19.5","The Book covers macros and their limits but does not build a lexer or parser; this seminar adds that pipeline before the capstones.")],checkpoint:p("Lex the source `7*8` and print one token per line as num:7, *, num:8.",`let source = "7*8";
// Print num:7, then *, then num:8.
`,`num:7
*
num:8`,["Iterate over characters.","A digit starts a number; * is a single-character token."],`let source = "7*8";
for character in source.chars() {
    if character.is_ascii_digit() {
        println!("num:{}", character);
    } else {
        println!("{}", character);
    }
}`),problem:"rsd-25-tokenize"}];var O=[{id:"rsd-26-interpreter",title:"Seminar 26 \xB7 An interpreter makes semantics executable",summary:"Represent a program as data, give it an environment, and evaluate it with explicit errors instead of a pile of special cases.",level:"advanced",minutes:120,language:"rust",tags:["Rust","Interpreter","AST","Recursion"],objectives:["Separate syntax (an AST) from semantics (an evaluator).","Evaluate recursive expressions with owned and borrowed data.","Represent runtime failures as values and test the evaluator without a parser."],sections:[n("Capstone thread \xB7 the expression service","This evaluator is the core of the five-seminar capstone. Seminar 27 adds source spans and a diagnostic renderer; 28 puts the evaluator behind a request/response service; 29 bounds that service with timeouts and limits; 30 packages it as a binary with an operational contract. The runnable shared project is `examples/rust-deep-capstone`; its `src/expr.rs` is the full version of this tree and parser, and each later seminar adds a module rather than starting over. The snippets here are simplified excerpts so each idea fits on one screen.","note"),e("An interpreter is the clearest proof that a program is data. Once you can represent `2 + 3 * 4` as a tree, you can evaluate it, pretty-print it, optimise it, or send it over a network. The parser is only the front door. The durable idea is the separation between the shape of a program and what that shape means. A test can evaluate a tree without a parser, and a parser can be tested by comparing trees, which makes both halves easier to trust."),e("Start with an abstract syntax tree. Each enum variant is one kind of expression, and recursive variants hold `Box<Expr>` because a value cannot contain itself without an indirection. The evaluator is then a `match` over the tree. If you find yourself writing a long chain of string checks, you have skipped the AST and made the parser do the interpreter's job."),a(String.raw`#[derive(Debug)]
enum Expr {
    Number(i32),
    Add(Box<Expr>, Box<Expr>),
    Mul(Box<Expr>, Box<Expr>),
    Neg(Box<Expr>),
}

fn eval(expr: &Expr) -> Result<i32, String> {
    match expr {
        Expr::Number(value) => Ok(*value),
        Expr::Add(left, right) => {
            let left = eval(left)?;
            let right = eval(right)?;
            left.checked_add(right).ok_or_else(|| String::from("overflow"))
        }
        Expr::Mul(left, right) => {
            let left = eval(left)?;
            let right = eval(right)?;
            left.checked_mul(right).ok_or_else(|| String::from("overflow"))
        }
        Expr::Neg(inner) => {
            let value = eval(inner)?;
            value.checked_neg().ok_or_else(|| String::from("overflow"))
        }
    }
}

fn main() {
    let expr = Expr::Mul(
        Box::new(Expr::Add(Box::new(Expr::Number(2)), Box::new(Expr::Number(3)))),
        Box::new(Expr::Number(4)),
    );
    println!("{:?}", eval(&expr));
}`,"The AST owns its children through Box. Evaluation borrows the tree, so the same expression can be evaluated again or printed after evaluation."),e("A tree-walking evaluator is recursive by nature. Each call evaluates a subtree and returns its value or an error. That is the whole control flow: no instruction pointer, no bytecode, no VM loop. The recursion depth is the expression depth, which is why production interpreters eventually add a nesting limit or switch to an explicit stack."),e("Expressions alone are a calculator. A language needs names and an environment. The environment maps a name to a value, and lookup can fail. Notice how naturally the failure travels through `Result`: the evaluator does not panic, and the caller decides whether an unknown variable is a user error, a warning, or a bug."),a(String.raw`use std::collections::HashMap;

#[derive(Debug)]
enum Expr {
    Number(i32),
    Var(String),
    Add(Box<Expr>, Box<Expr>),
}

fn eval(expr: &Expr, env: &HashMap<String, i32>) -> Result<i32, String> {
    match expr {
        Expr::Number(value) => Ok(*value),
        Expr::Var(name) => env
            .get(name)
            .copied()
            .ok_or_else(|| format!("unknown variable {name}")),
        Expr::Add(left, right) => Ok(eval(left, env)? + eval(right, env)?),
    }
}

fn main() {
    let mut env = HashMap::new();
    env.insert(String::from("x"), 7);
    let expr = Expr::Add(
        Box::new(Expr::Var(String::from("x"))),
        Box::new(Expr::Number(5)),
    );
    println!("{:?}", eval(&expr, &env));
}`,"The environment is borrowed for the whole evaluation. Variables do not move out of it, and a missing name becomes an error the caller can render."),e("Once the evaluator can fail, the boundary between the interpreter and its caller becomes an API. A `Result` with a string is fine for a seminar, but a real interpreter wants a typed error that carries a span and a category: parse error, unknown name, type mismatch, division by zero. The caller can then decide whether to stop, recover, or show a diagnostic. Resist the urge to print inside the evaluator; a library that writes to stdout cannot be embedded in a test harness, a notebook, or a language server. Return the error, and let the outer shell own presentation. That single rule is the difference between a toy evaluator and a component you can reuse."),e("Test the evaluator as a pure function before you test the parser. A table of `(Expr, expected)` cases covers numbers, nesting, precedence already encoded in the tree, overflow, and unknown names without any tokenizer in the way. Then add one property: for every expression the parser accepts, evaluation either returns a value or a typed error, never a panic. Property tests are especially valuable here because the input space is recursive; a generator can build deeper trees than you would write by hand, and a failing seed becomes a regression test. Keep the parser and evaluator tests separate so a failure tells you which half lost the contract."),e("The recursive evaluator is also a performance cliff. Deeply nested input can exhaust the stack, so a public API should enforce a depth limit or an input-size limit before evaluation. The interpreter can then return a `TooDeep` error instead of aborting the process. If profiling shows the tree walk is the bottleneck, flatten the tree into bytecode and write a dispatch loop; do not add memoization to an evaluator with side effects unless you have defined what a repeated name lookup means. Start with the simple tree, measure, and only then pay for a more complex representation."),n("Under the hood","A tree-walking interpreter pays for pointer chasing and recursion. Each `Box` is a separate allocation, and each recursive call adds a stack frame. Real language runtimes often compile the tree to bytecode or a control-flow graph so the hot loop is one dispatch over a flat instruction array. Start with the tree; only flatten it after a profile proves the tree is the bottleneck.","note"),o(String.raw`#[derive(Debug)]
enum Expr { Number(i32) }

fn eval(expr: Expr) -> i32 {
    match expr {
        Expr::Number(value) => value,
    }
}

fn main() {
    let expr = Expr::Number(5);
    let value = eval(expr);
    println!("{} {:?}", value, expr);
}`,"error[E0382]: borrow of moved value: `expr`. Passing the tree by value consumes it. Either borrow it for evaluation or stop using it afterwards."),e("The ownership rule is a design question, not an obstacle. `fn eval(expr: &Expr)` lets the caller keep the tree for diagnostics and later evaluation. `fn eval(expr: Expr)` lets the evaluator consume the tree and reuse its allocations. An interpreter that runs once can consume; a REPL or a test harness usually borrows."),n("From another language","JavaScript has `eval`, Python has `compile` and `ast`, and Ruby has `eval`; all of them hide a parser and a runtime behind one call. Writing a small tree-walker makes the hidden stages visible: tokenize, parse, resolve names, evaluate. The same pipeline appears in compilers, query planners, and configuration languages.","note"),t("Why does a recursive expression enum need Box?",["Box makes the value Copy","A type cannot contain itself without indirection of known size","Box makes evaluation faster","Rust requires every enum variant to be boxed"],1,"The compiler needs a finite size for every variant. A Box is one pointer, so the recursion terminates in the type layout."),t("What does the environment add to a calculator?",["Precedence","Names whose values are resolved at evaluation time","A parser","Bytecode"],1,"The environment maps identifiers to values and makes variable lookup a fallible operation."),t("Why does eval borrow the expression instead of taking ownership?",["Borrowing is always faster","The caller may want to inspect or evaluate the tree again","Box cannot be moved","Result requires a borrow"],1,"Borrowing preserves the tree for diagnostics, tests, or a second evaluation. Consuming is valid when the tree is single-use."),l("Explain the separation between an AST and an evaluator, and say where a runtime error belongs.","The AST is data: an enum whose variants describe the program's structure. The evaluator is a function that matches on that structure and gives it meaning. Runtime failures such as an unknown variable or arithmetic overflow should be returned as values, usually `Result`, so the caller can render them or recover instead of the interpreter panicking.","Name the data, the function, and the value that represents failure."),c(["Add a `Div(Box<Expr>, Box<Expr>)` variant and define division by zero as 0, matching the shared evaluator; then name the typed error a production language would return instead.","Add a `Let { name, value, body }` variant and extend the environment for the body only.","Write a `Display` implementation that prints the AST back as parenthesized source, then parse it by eye."]),d("Book Lab \xB7 Evaluate a small tree","Build `2 + 3` as an Expr and print its value. Define the enum and an eval method; do not hard-code 5.",`// Define Expr with Number and Add, then evaluate 2 + 3.
`,"5",["`Add` holds two `Box<Expr>` values.","An `eval(&self)` method can match on `self`."],`enum Expr {
    Number(i32),
    Add(Box<Expr>, Box<Expr>),
}

impl Expr {
    fn eval(&self) -> i32 {
        match self {
            Expr::Number(value) => *value,
            Expr::Add(left, right) => left.eval() + right.eval(),
        }
    }
}

let expr = Expr::Add(Box::new(Expr::Number(2)), Box::new(Expr::Number(3)));
println!("{}", expr.eval());`,"The tree is the program. Evaluation is a recursive fold over its shape, and borrowing the tree keeps it available for a second pass."),h(["Minutes 0\u201315: run both examples and draw the AST for `(2 + 3) * 4` on paper.","Minutes 15\u201335: add a `Div` variant and make division by zero return 0, matching the shared evaluator. Predict the type of every match arm first.","Minutes 35\u201355: add a `Let` variant and an environment that is extended only for the body. Explain why the outer environment is unchanged.","Minutes 55\u201385: solve `rsd-26-parser-expr`. Separate tokenizing, parsing, and evaluation in your solution, even if the judge only sees one function.","Minutes 85\u2013105: write three evaluator tests that do not involve parsing: overflow, unknown variable, and a nested expression.","Minutes 105\u2013120: answer the retrieval prompt from memory, then explain why a tree-walker is a good first interpreter and a poor final one."]),u("the chapters on enums, pattern matching, and error handling, plus the Book's guessing-game project","The Book does not build an interpreter, so this seminar extends its data-modelling and error chapters into a capstone.")],checkpoint:p("Build `(2 + 3) * 4` as an Expr tree and print its value. Define `Number`, `Add`, and `Mul` variants with an `eval` method.",`// Define Expr, build (2 + 3) * 4, and print the result.
`,"20",["Wrap the addition in `Box::new` inside the multiplication.","Match on `&self` so evaluation borrows the tree."],`enum Expr {
    Number(i32),
    Add(Box<Expr>, Box<Expr>),
    Mul(Box<Expr>, Box<Expr>),
}

impl Expr {
    fn eval(&self) -> i32 {
        match self {
            Expr::Number(value) => *value,
            Expr::Add(left, right) => left.eval() + right.eval(),
            Expr::Mul(left, right) => left.eval() * right.eval(),
        }
    }
}

let expr = Expr::Mul(
    Box::new(Expr::Add(Box::new(Expr::Number(2)), Box::new(Expr::Number(3)))),
    Box::new(Expr::Number(4)),
);
println!("{}", expr.eval());`),problem:"rsd-26-parser-expr"},{id:"rsd-27-diagnostics",title:"Seminar 27 \xB7 Diagnostics are part of the language",summary:"Turn a byte offset into a line and column, render a caret that helps instead of scolds, and test error output like any other contract.",level:"advanced",minutes:120,language:"rust",tags:["Rust","Diagnostics","Spans","Compiler design"],objectives:["Model a source span and map byte offsets to one-based line and column positions.","Render a diagnostic with a message, a source line, a caret, and a help line.","Test diagnostic output with golden cases, including UTF-8 text."],sections:[n("Capstone thread \xB7 give the evaluator a voice","Return to the Expr tree from Seminar 26. Give each error variant a Span, render it with the caret function here, and keep the evaluator free of stdout. The shared crate's `src/expr.rs` carries `ParseError { column }`; the renderer is the layer above it. Seminar 28 will serve that rendered error as a response body, so the diagnostic becomes the service's user-facing contract.","note"),e("A compiler error is a user interface. The parser knows what went wrong and where; the diagnostic layer decides whether the user can fix it in ten seconds or spends ten minutes guessing. Rust's own errors are a high bar: a code, a span, a plain-language message, and a help line that names the edit. You can build the same shape in a small project."),e("Start with a span. A span is a byte range into the source, not a line number. Byte offsets survive edits and concatenation; line and column are a rendering detail. A source map stores the byte offset where each line starts, which makes the offset-to-position conversion a binary search instead of a scan."),a(String.raw`#[derive(Debug, Clone, Copy)]
struct Span {
    start: usize,
    end: usize,
}

struct SourceMap {
    line_starts: Vec<usize>,
}

impl SourceMap {
    fn new(source: &str) -> Self {
        let mut line_starts = vec![0];
        for (index, byte) in source.bytes().enumerate() {
            if byte == b'\n' {
                line_starts.push(index + 1);
            }
        }
        Self { line_starts }
    }

    fn line_col(&self, offset: usize) -> (usize, usize) {
        let line = self.line_starts.partition_point(|start| *start <= offset);
        let start = self.line_starts[line - 1];
        (line, offset - start + 1)
    }
}

fn main() {
    let source = "let x = ;\nprintln!(\"{}\", x);";
    let map = SourceMap::new(source);
    println!("{:?}", map.line_col(8));
}`,"The source map stores only line starts. `partition_point` finds the last line that begins at or before the offset in O(log n)."),e("The renderer should show the smallest useful context. One line of source, a caret under the span, and a help line is usually enough. Do not print the whole file. If the span is empty, use a caret at the insertion point. If the span crosses lines, show the first line and say how many more are involved."),a(String.raw`struct Diagnostic {
    message: String,
    column: usize,
    help: String,
}

fn render(line: &str, diagnostic: &Diagnostic) -> String {
    format!(
        "error: {}\n  |\n  | {}\n  | {}^\n  = help: {}",
        diagnostic.message,
        line,
        " ".repeat(diagnostic.column),
        diagnostic.help
    )
}

fn main() {
    let diagnostic = Diagnostic {
        message: String::from("expected an expression"),
        column: 8,
        help: String::from("add a value after ="),
    };
    println!("{}", render("let x = ;", &diagnostic));
}`,"The caret is positioned with spaces, not tabs. A renderer that assumes one byte per column will misplace it on non-ASCII input."),e("Error codes are for search and automation, not for decoration. Give each family a stable code, document it, and keep the message readable without the code. A test suite should assert the code and the line containing the caret, not the entire rendered block; otherwise a wording improvement breaks every test. For the full output, keep a small number of golden files and update them deliberately."),e("Recovery is what separates a compiler from a parser that gives up. After a syntax error, skip tokens until a semicolon or a closing brace, then keep parsing the rest of the file. One mistake should produce one clear diagnostic, not a cascade of errors caused by the parser losing its place. Keep an error budget: report the first few diagnostics in full, then summarise. A user can fix one problem at a time; a wall of noise hides the first, most useful one. The same discipline applies to configuration files and query languages, where a single typo should not invalidate every later line."),e("Test the source map at its boundaries: the first byte, the newline byte, the byte after the newline, the last byte, and an offset equal to the file length. Include `\r\n` input, an empty file, and a file that does not end in a newline. Those cases catch the common off-by-one where the newline belongs to the line it ends rather than the next line. If the renderer computes display columns, add a case with a tab and a case with a combining mark; a byte count will pass the ASCII tests and fail exactly where users notice."),e("A diagnostic format is an interface with consumers: editors, CI annotations, and log pipelines. If you emit JSON, version the schema and keep codes stable; if you emit human text, keep the caret line and the help line in fixed positions. Do not localize the machine-readable fields or put ANSI color into captured output. A `--message-format` flag that switches between human and JSON is a small feature with a large payoff, because it lets tests assert structure while humans keep the readable form. Treat the first line of the diagnostic as a headline, not a place to dump the entire cause chain."),n("Under the hood","Rust spans are byte offsets, and `char_indices` is how you translate between bytes and characters. Columns in an editor are often counted in characters or display cells, not bytes, so a diagnostic that prints a byte column can be wrong after a multi-byte character. Decide which unit your renderer promises and test with `\xE9`, an emoji, and a combining mark. Tabs are another lie: one tab may occupy eight columns visually, so a caret renderer must expand tabs or refuse them.","note"),o(String.raw`fn first_line(source: &str) -> &str {
    let owned = String::from(source);
    owned.lines().next().unwrap()
}

fn main() {
    println!("{}", first_line("hello"));
}`,"error[E0515]: cannot return value referencing local variable `owned`. The returned slice borrows a String that is dropped at the end of the function. Return an owned String, or borrow the input instead of creating a local."),e("That error is the lifetime rule in diagnostic clothing. A parser usually keeps the source alive for the whole compilation, so spans can be plain byte ranges and messages can borrow the original text. If a diagnostic must outlive the source, it needs to own the snippet or the relevant line. Choose deliberately; copying the whole file into every error is a memory leak with better manners."),n("Design review","A good diagnostic answers three questions: what was expected, what was found, and what should the user do next. A code such as `E0308` is useful only if it resolves to a stable explanation. The help line is not optional; it is the part that turns an error into a repair. If you cannot write a help line, you may not yet understand the failure.","note"),t("Why store byte offsets in a Span instead of line and column?",["Bytes are faster to print","Offsets survive edits and map cleanly to source text","Lines are not stable in Rust","Columns cannot represent Unicode"],1,"Byte offsets are the compact source of truth; line and column are derived for display."),t("What is the safest way to position a caret for a multi-byte character?",["Count bytes","Expand tabs and compute the display column from characters","Always add one space","Use the line number as the column"],1,"Display columns depend on characters and tab width, not raw byte counts."),t("Which assertion is least brittle for a diagnostic test?",["The exact full rendered string including wording","The error code and the line containing the caret","The process exit time","The compiler version"],1,"Codes and caret lines are stable contracts; full prose changes as the message improves."),l("Explain the pipeline from a byte offset to a rendered caret, including the Unicode trap.","The parser records a byte range. A source map finds the line whose start is the greatest start at or before the offset, then subtracts that start to get a byte column. For display, convert the line prefix to characters and expand tabs so the caret aligns with what the user sees. Counting bytes directly misplaces the caret after any multi-byte character.","Offset, line start, prefix, display width. Say where each step can be wrong."),c(["Add an `end` offset to the renderer and underline the whole span with `^` characters.","Render a diagnostic for `let caf\xE9 = ;` and check that the caret lands after the equals sign, not inside the \xE9 bytes.","Write a golden test that asserts the error code and the caret line, then change the wording and confirm the test still passes."]),d("Book Lab \xB7 Render a caret","Print the source line `let x = ;` and a caret under the semicolon. The caret is at column 8, zero-based.",`let source = "let x = ;";
// Print the line, then a caret under the semicolon.
`,`let x = ;
        ^`,["Print the source first.",'Use `" ".repeat(column)` for the spaces before the caret.'],`let source = "let x = ;";
let column = 8;
println!("{}", source);
println!("{}^", " ".repeat(column));`,"A caret is a coordinate. Compute the column from a span and expand tabs before printing; do not hard-code the spaces in a real diagnostic."),h(["Minutes 0\u201315: run the source-map and renderer examples; change the offset and predict the line and column before running.","Minutes 15\u201330: write the `line_col` algorithm from memory and explain why a binary search is enough after the line starts are built.","Minutes 30\u201350: reproduce the E0515 error, then fix it by borrowing the input. Write the lifetime relationship in one sentence.","Minutes 50\u201380: solve `rsd-27-diagnostic-span`; include an offset on the second line and a non-ASCII prefix in your own test.","Minutes 80\u2013100: add an error enum with two variants and a `render` function that includes a stable code for each.","Minutes 100\u2013120: write a golden test for one diagnostic and one test that only asserts the caret line. Explain when each is appropriate."]),u("chapter 9 (error handling) and the standard library formatting documentation","The Book teaches errors as values; this seminar extends that into rendered diagnostics.")],checkpoint:p('For source "let x = ;" and offset 8, print the one-based line and column as "1:9".',`let source = "let x = ;";
let offset = 8;
// Compute the line and column, then print them.
`,"1:9",["There is no newline before the offset, so the line is 1.","The column is the offset from the start of the line plus one."],`let source = "let x = ;";
let offset = 8;
let line = source[..offset].matches('\\n').count() + 1;
let line_start = source[..offset].rfind('\\n').map(|index| index + 1).unwrap_or(0);
let column = offset - line_start + 1;
println!("{}:{}", line, column);`),problem:"rsd-27-diagnostic-span"},{id:"rsd-28-async-service",title:"Seminar 28 \xB7 A service is a protocol plus state",summary:"Separate transport from routing and state, then design the shutdown path before the first request arrives.",level:"advanced",minutes:120,language:"rust",tags:["Rust","Service","Async","State"],objectives:["Model a request and response independently of the transport.","Keep shared state behind a synchronization boundary and explain the lock scope.","Design graceful shutdown and test the protocol without opening a socket."],sections:[n("Capstone thread \xB7 put the evaluator behind the protocol","Use the evaluator from Seminar 26 and the renderer from 27 as the service core. The shared crate's `src/service.rs` does exactly this: a transport-free `Request`/`Response` router with `POST /evaluate` that returns a value or a diagnostic. Seminar 29 adds a rate limit and deadline around that route; 30 ships the binary.","note"),e("A service is not a socket. A socket is one transport that happens to deliver bytes. The service is a protocol: requests with a method and a path, responses with a status and a body, and state that survives between requests. If you can test the protocol without opening a port, you can change the transport without rewriting the logic."),e("Start with plain data. A request and a response are enums or structs with no I/O in them. A router is a function from a request and the application state to a response. That function is synchronous even if the transport is asynchronous. Keeping the core synchronous makes it testable and keeps the async boundary at the edge, where it belongs."),a(String.raw`#[derive(Debug)]
struct Request {
    method: String,
    path: String,
    body: String,
}

#[derive(Debug)]
struct Response {
    status: u16,
    body: String,
}

fn route(request: &Request, evaluate: impl Fn(&str) -> Result<i32, usize>) -> Response {
    let known = matches!(request.path.as_str(), "/" | "/health" | "/evaluate");
    if !known {
        return Response { status: 404, body: String::from("not found") };
    }
    if request.path == "/evaluate" {
        if request.method != "POST" {
            return Response { status: 405, body: String::from("method not allowed") };
        }
        return match evaluate(&request.body) {
            Ok(value) => Response { status: 200, body: value.to_string() },
            Err(column) => Response { status: 400, body: format!("error@{}", column) },
        };
    }
    if request.method != "GET" {
        return Response { status: 405, body: String::from("method not allowed") };
    }
    match request.path.as_str() {
        "/health" => Response { status: 200, body: String::from("ok") },
        _ => Response { status: 200, body: String::from("home") },
    }
}

fn main() {
    let request = Request {
        method: String::from("POST"),
        path: String::from("/evaluate"),
        body: String::from("42"),
    };
    let response = route(&request, |input| input.parse::<i32>().map_err(|_| 0));
    println!("{} {}", response.status, response.body);
}`,"The router has no socket, no runtime, and no logging. The evaluator is a function parameter; the capstone passes the parser from Seminar 26."),e("State changes the shape. A visit counter, a cache, or a connection pool is shared across requests and must be synchronized. Put the state behind a narrow interface rather than letting every handler lock the same mutex. The lock scope should cover the smallest possible critical section; holding it across an `await` is a classic way to stall every other task."),a(String.raw`use std::sync::{Arc, Mutex};

#[derive(Default)]
struct State {
    visits: u64,
}

fn handle(state: &Arc<Mutex<State>>, path: &str) -> String {
    if path != "/visit" {
        return String::from("not found");
    }
    let mut state = state.lock().unwrap();
    state.visits += 1;
    format!("visits={}", state.visits)
}

fn main() {
    let state = Arc::new(Mutex::new(State::default()));
    println!("{}", handle(&state, "/visit"));
    println!("{}", handle(&state, "/visit"));
}`,"The lock is held for two lines: increment and format. The Arc lets the state be shared; the Mutex makes mutation exclusive."),e("A real transport does not deliver one request per read. TCP is a byte stream: a single read may contain half a request, three requests, or a fragment of a header. The protocol layer needs framing, a maximum request size, and a rule for what to do with malformed input. Length-prefixed framing is easy to test; newline-delimited JSON is human-readable and common for internal tools. Choose one, document it, and reject anything that exceeds the limit before allocating. The router should receive a complete request value, never a raw buffer that might be truncated."),e("An async service needs a runtime. Tokio is the common choice: it provides a reactor for I/O, a task scheduler, timers, and synchronization primitives. An async function returns a `Future`, which is a state machine that does nothing until it is polled by an executor. `await` yields control when the future is not ready, allowing other tasks to run. A blocking call inside an async task blocks the executor thread, so file I/O and CPU-heavy work belong on a blocking pool or a separate thread."),a(String.raw`use tokio::io::{AsyncReadExt, AsyncWriteExt};
use tokio::net::TcpListener;

#[tokio::main]
async fn main() -> std::io::Result<()> {
    let listener = TcpListener::bind("127.0.0.1:8080").await?;
    loop {
        let (mut socket, _) = listener.accept().await?;
        tokio::spawn(async move {
            let mut buffer = [0u8; 1024];
            let read = socket.read(&mut buffer).await.unwrap_or(0);
            let request = String::from_utf8_lossy(&buffer[..read]);
            let response = if request.starts_with("GET /health") {
                "HTTP/1.1 200 OK\r\ncontent-length: 2\r\n\r\nok"
            } else {
                "HTTP/1.1 404 Not Found\r\ncontent-length: 9\r\n\r\nnot found"
            };
            let _ = socket.write_all(response.as_bytes()).await;
        });
    }
}`,"A minimal Tokio listener. This example needs an external crate and a runtime, so it is read-only here; the protocol logic should still live in a synchronous function you can test.",{runnable:!1,label:"Tokio service"}),e("Shutdown is a protocol feature, not an afterthought. A service should stop accepting new work, let in-flight requests finish up to a deadline, and then abort what remains. In Tokio, a `CancellationToken` or a broadcast channel can signal shutdown; `select!` lets a task race the signal against its normal work. The important design decision is where cancellation is allowed: do not leave a database transaction half-written because a request was cancelled at the wrong await point."),e("Define the request lifecycle before writing the accept loop: read a bounded request, parse it, route it, execute the handler, write the response, and release per-connection state. Each stage should have an error type and a timeout. If a connection sends a partial request and then stalls, the read timeout closes it; if a handler takes too long, the request timeout returns a response instead of leaking a task. This lifecycle is testable with an in-memory transport, which is much faster and more deterministic than binding a port in every test. Use a real socket only for the small number of tests that verify framing."),e("State ownership is the next decision. Per-connection data belongs in the connection task; shared data belongs behind an `Arc` and a narrow synchronization type. Do not put a `Mutex` around the whole application state just because one counter needs updating. If a handler must await while holding a lock, the design is usually wrong: take a snapshot, release the lock, do the work, then reacquire to commit. This keeps the critical section small and makes shutdown easier, because a task cannot be stuck waiting for a lock that a cancelled task will never release."),n("Under the hood","An async runtime is a scheduler plus a reactor. The reactor watches file descriptors and timers; the scheduler polls ready tasks. A `Future` is a state machine with a `poll` method that returns `Ready(value)` or `Pending`. `.await` is syntax for polling and yielding. The runtime does not make blocking code concurrent: a task that calls `std::thread::sleep` blocks its executor thread and every task assigned to it.","note"),o(String.raw`use std::sync::{Arc, Mutex};

fn main() {
    let state = Arc::new(Mutex::new(0));
    let lock = *state;
    println!("{}", *lock.lock().unwrap());
}`,"error[E0507]: cannot move out of an `Arc`. The Arc owns the Mutex; dereferencing it attempts to move the Mutex out. Borrow through the Arc, or clone the Arc if another owner is needed."),n("From another language","Node.js has one event loop and callback-based I/O; Go has goroutines and a scheduler built into the runtime; Rust has no runtime in the standard library. Tokio is a library, and you choose it explicitly. That is more setup, but it also means a small CLI does not pay for an async runtime it never uses, and a service can choose a runtime that fits its workload.","note"),t("Why should the router be a synchronous function even in an async service?",["Async functions cannot return values","It can be tested without a runtime and the transport can change independently","Synchronous code is always faster","Rust forbids async routing"],1,"Keep the protocol core pure. The async boundary belongs at the transport and I/O edges."),t("What happens if a task blocks an executor thread with a long synchronous call?",["The runtime spawns a new thread automatically","Every task assigned to that thread stalls","The call becomes async","Tokio cancels the task"],1,"Executors multiplex many tasks onto a small pool. Blocking one thread prevents it from polling other ready tasks."),t("What is graceful shutdown?",["Killing the process immediately","Stopping new work, draining in-flight work, then exiting after a deadline","Closing the socket without waiting","Restarting the service"],1,"Graceful shutdown protects in-flight requests and gives the process a bounded drain period."),l("Describe the layers of an async service and say which layer owns the socket, the routing decision, and the shared state.","The transport layer owns the socket and turns bytes into requests. The routing layer is a pure function from request and state to response. The state layer owns shared data behind a narrow synchronization boundary. Keeping those layers separate makes the protocol testable without a runtime and makes the synchronization scope visible.","Transport, protocol, state. Name what each one is allowed to know."),c(["Add a `POST /visit` route that increments a counter and returns 405 for `GET`.","Move the lock acquisition below the path check in the state example and explain why the lock scope changed.","Write a test for the router that asserts a 404 without starting a runtime."]),d("Book Lab \xB7 Route an evaluation request",'Define Request and Response structs, then route POST /evaluate with body 42 to status 200 and body 42. Print "200 42".',`// Define Request, Response, and route; print the evaluation response.
`,"200 42",["Check the path first, then the method.","Pass a closure that parses the body as an i32; the real capstone passes the expression parser."],`struct Request {
    method: String,
    path: String,
    body: String,
}

struct Response {
    status: u16,
    body: String,
}

fn route(request: &Request, evaluate: impl Fn(&str) -> Result<i32, usize>) -> Response {
    if request.path != "/evaluate" {
        return Response { status: 404, body: String::from("not found") };
    }
    if request.method != "POST" {
        return Response { status: 405, body: String::from("method not allowed") };
    }
    match evaluate(&request.body) {
        Ok(value) => Response { status: 200, body: value.to_string() },
        Err(column) => Response { status: 400, body: format!("error@{}", column) },
    }
}

let request = Request {
    method: String::from("POST"),
    path: String::from("/evaluate"),
    body: String::from("42"),
};
let response = route(&request, |input| input.parse::<i32>().map_err(|_| 0));
println!("{} {}", response.status, response.body);`,"A service begins with a protocol you can test as data. The socket is an adapter; the router is the application."),h(["Minutes 0\u201315: run the router and the shared-state example; add a `/version` route.","Minutes 15\u201335: explain the difference between a Future, a task, and an executor in your own words.","Minutes 35\u201355: write a synchronous request/response test for three routes, including method-not-allowed.","Minutes 55\u201385: solve `rsd-28-router`, then add a route that returns a computed value from state.","Minutes 85\u2013105: design the shutdown sequence for a service with one in-flight request. Name the deadline and the cancellation point.","Minutes 105\u2013120: answer the retrieval prompt from memory, then list the parts of a real service you have not built yet (TLS, auth, metrics, persistence)."]),u("the chapters on concurrency and the Book's final project","The Book does not cover async runtimes or network services; those are the advanced extension in this seminar.")],checkpoint:p('Define Request and Response, route GET /health to "200 ok", and print the result.',`// Define the request/response types and route GET /health.
`,"200 ok",["Represent the status as a number and the body as a String.","Print them separated by a space."],`struct Request {
    method: String,
    path: String,
}

struct Response {
    status: u16,
    body: String,
}

fn route(request: &Request) -> Response {
    if request.method == "GET" && request.path == "/health" {
        Response { status: 200, body: String::from("ok") }
    } else {
        Response { status: 404, body: String::from("not found") }
    }
}

let request = Request { method: String::from("GET"), path: String::from("/health") };
let response = route(&request);
println!("{} {}", response.status, response.body);`),problem:"rsd-28-router"},{id:"rsd-29-resilience",title:"Seminar 29 \xB7 Resilience is designed at the boundary",summary:"Make failure a budget: bound time, bound work, make retries safe, and observe the system before it surprises you.",level:"advanced",minutes:120,language:"rust",tags:["Rust","Resilience","Timeouts","Rate limits"],objectives:["Choose timeouts, retry policies, and rate limits from failure modes rather than defaults.","Make a retry safe by separating idempotent operations from unsafe ones.","Explain backpressure and the metrics that reveal it."],sections:[n("Capstone thread \xB7 bound the expression service","The service from Seminar 28 is the system under protection. The shared crate's `src/resilience.rs` implements `TokenBucket`, `Deadline`, and `RetryPolicy`, and `Service` owns the bucket in front of `POST /evaluate`; the deadline and retry policy show how to bound the surrounding call. Make evaluation idempotent so retries are safe. Seminar 30 turns this bounded service into an operable binary.","note"),e("A resilient system is not one that never fails. It is one whose failures are bounded, observable, and recoverable. The boundary is where you decide how long a call may take, how many times it may be retried, how much work may queue, and what the caller sees when the budget is exhausted. Those decisions belong in code, not in an incident review."),e("Time is the first budget. Every network call needs a deadline, every queue needs a maximum depth, and every retry loop needs a maximum attempt count. A timeout that is longer than the caller's patience is not a timeout; it is a delayed failure. Propagate deadlines downward so a downstream service does not keep working for a response nobody will read."),a(String.raw`struct TokenBucket {
    tokens: u32,
    capacity: u32,
}

impl TokenBucket {
    fn new(capacity: u32) -> Self {
        Self { tokens: capacity, capacity }
    }

    fn allow(&mut self) -> bool {
        if self.tokens == 0 {
            false
        } else {
            self.tokens -= 1;
            true
        }
    }

    fn refill(&mut self, amount: u32) {
        self.tokens = self.tokens.saturating_add(amount).min(self.capacity);
    }
}

fn main() {
    let mut bucket = TokenBucket::new(2);
    for _ in 0..3 {
        println!("{}", bucket.allow());
    }
    bucket.refill(1);
    println!("{}", bucket.allow());
}`,"A token bucket smooths bursts. Capacity bounds the burst; refill rate bounds the sustained load. This example uses an explicit refill call so the policy is visible."),e("Retries are a multiplier on load. A retry policy needs a bound, a delay, and a jitter. Exponential backoff with full jitter prevents a fleet of clients from retrying in lockstep. The dangerous case is a non-idempotent operation: retrying a payment after a timeout may charge twice if the first request succeeded but the response was lost. Give the operation an idempotency key, or do not retry it."),a(String.raw`fn attempt(number: u32) -> Result<u32, String> {
    if number < 3 {
        Err(format!("transient failure {}", number))
    } else {
        Ok(number)
    }
}

fn with_retry(mut operation: impl FnMut() -> Result<u32, String>, attempts: u32) -> Result<u32, String> {
    let mut last_error = String::from("no attempts made");
    for _ in 0..attempts {
        match operation() {
            Ok(value) => return Ok(value),
            Err(error) => last_error = error,
        }
    }
    Err(last_error)
}

fn main() {
    let mut count = 0;
    let result = with_retry(|| {
        count += 1;
        attempt(count)
    }, 3);
    println!("{:?}", result);
}`,"The retry loop takes a closure and an attempt bound. The closure owns its own state; the policy does not know what the operation does."),e("Load shedding is the honest alternative to unbounded queueing. When the system is over capacity, it is better to reject a request quickly with a retryable error than to accept it, let it age in a queue, and fail it after the caller has given up. A circuit breaker does the same for a dependency that is already failing: stop sending traffic for a cool-down period, probe occasionally, and close the circuit when the dependency recovers. These patterns are not libraries you install and forget; they encode a policy about which work matters and how long a caller is willing to wait. Write that policy down before you choose the implementation."),e("Backpressure is the rule that a producer may not outrun a consumer forever. A bounded channel makes the limit explicit: when it is full, the producer waits, drops, or fails. An unbounded queue turns a temporary slowdown into an out-of-memory crash. The same reasoning applies to thread pools, database connections, and HTTP concurrency limits. Pick a bound and decide what happens at it."),e("A failure budget makes resilience testable. Count the requests that may fail, the retries they may consume, and the latency the caller will tolerate; then check that one dependency slowdown cannot exhaust the budget for unrelated traffic. Bulkheads isolate pools so a saturated dependency does not consume every worker. A timeout that is shorter than the dependency's p99 will fail healthy slow requests, while one longer than the caller's deadline wastes work on a response nobody will read. These are numerical decisions, not just library choices, and they belong in a configuration file with defaults you can defend."),e("Instrument the boundary, not every function. Record request count, error count by class, latency at p50/p95/p99, queue depth, and retry count. A rising retry rate with flat success is an early warning; a rising queue depth with flat throughput means the consumer is saturated. Logs should carry a request ID and the decision that was made, not the entire payload. Traces are useful when a request crosses several services, but they are not a substitute for a small set of dashboards that answer whether the service is healthy right now. Alert on symptoms users feel, not on every internal counter."),n("Under the hood","A timeout is usually a race between a future and a timer. When the timer wins, the future is dropped; dropping a future is cancellation, so cleanup must be cancellation-safe. Use a monotonic clock for deadlines and elapsed time; wall-clock time can jump backwards when the system clock is adjusted. Measure latency at the percentile that matches the user experience: p50 hides the pain, p99 explains the complaints, and p999 catches the tail that saturates a retry budget.","note"),o(String.raw`fn send(request: String) -> Result<(), String> {
    println!("{}", request);
    Ok(())
}

fn main() {
    let request = String::from("payload");
    for _ in 0..3 {
        send(request);
    }
}`,"error[E0382]: use of moved value: `request`. The first call consumes the String. Clone it if each attempt needs an owned copy, or change `send` to borrow `&str` if it only reads."),e("The ownership error is also a resilience lesson. A retry loop must decide what state is reused and what is rebuilt. Reusing an owned request across attempts is a move; cloning per attempt is a cost; borrowing is usually right. The same question applies to a database transaction: do you retry the whole transaction, one statement, or nothing at all?"),n("From another language","Node.js has `AbortController` and `setTimeout`; Go has `context.Context` with deadlines and cancellation; Python has `asyncio.timeout` and libraries such as Tenacity. Rust exposes the pieces rather than hiding them: futures are cancellable by dropping, and runtimes provide timers and select. That is more assembly, but the policy is visible in the type signatures and the call sites.","note"),t("Why is a retry without a bound dangerous?",["It makes the code longer","It can multiply load during an outage and amplify the failure","Rust retries are always slow","It disables timeouts"],1,"Retries add load exactly when the system is already struggling. Bound attempts and add jitter."),t("When is retrying a payment unsafe?",["When it uses HTTPS","When the operation is not idempotent and a lost response may hide a success","When the amount is small","When the client uses Rust"],1,"A lost success response can cause a duplicate charge unless an idempotency key makes the retry safe."),t("What does a bounded queue provide that an unbounded queue does not?",["More throughput","An explicit backpressure point and a memory bound","Automatic retries","Lower latency"],1,"The bound forces a policy when the consumer falls behind, instead of growing until memory runs out."),l("Design a retry policy for an idempotent read. Name four parameters and one thing you would measure.","Bound the attempts (for example three), use exponential backoff with full jitter, set a per-attempt timeout and an overall deadline, and cap the total time. Measure the retry rate and the p99 latency, because a rising retry rate often precedes a visible outage.","Attempts, delay, jitter, deadline. Then name the signal that tells you the policy is wrong."),c(["Change the token bucket to refill one token every second using a monotonic `Instant`, and test it with a fake clock.","Add a `max_elapsed` check to the retry loop and return the last error with an `attempts` count.","Write down one operation in your own project that must never be retried without an idempotency key."]),d("Book Lab \xB7 Spend a token budget","Create a token bucket with capacity 2. Print `allow()` three times, then refill one token and print `allow()` again.",`// Define TokenBucket with allow and refill, then spend the budget.
`,`true
true
false
true`,["Start with two tokens.","Refill clamps at the capacity."],`struct TokenBucket {
    tokens: u32,
    capacity: u32,
}

impl TokenBucket {
    fn new(capacity: u32) -> Self {
        Self { tokens: capacity, capacity }
    }

    fn allow(&mut self) -> bool {
        if self.tokens == 0 {
            false
        } else {
            self.tokens -= 1;
            true
        }
    }

    fn refill(&mut self, amount: u32) {
        self.tokens = self.tokens.saturating_add(amount).min(self.capacity);
    }
}

let mut bucket = TokenBucket::new(2);
for _ in 0..3 {
    println!("{}", bucket.allow());
}
bucket.refill(1);
println!("{}", bucket.allow());`,"A rate limit is a budget with a refill rule. The capacity controls bursts; the refill rate controls sustained load."),h(["Minutes 0\u201315: run the token bucket and retry examples; change the capacity and attempt bound.","Minutes 15\u201330: write the four parameters of a retry policy and one operation that must not be retried.","Minutes 30\u201350: reproduce the moved-request error and fix it by borrowing. Explain which retry attempts share state.","Minutes 50\u201380: solve `rsd-29-rate-limit`; test a rolling window boundary and an empty arrival list.","Minutes 80\u2013100: add p99 latency and retry-rate metrics to a service design on paper. Say what you would alert on.","Minutes 100\u2013120: answer the retrieval prompt, then write a one-page failure budget for a service you use."]),u("the chapters on error handling, threads, and the standard library's time APIs","The Book does not cover resilience engineering; this seminar applies its error and concurrency material to production boundaries.")],checkpoint:p("Create a token bucket with capacity 2, allow two requests, then print the result of a third request.",`// Define TokenBucket, spend two tokens, then print the third result.
`,"false",["The third call must see zero tokens.","Print the boolean returned by allow()."],`struct TokenBucket {
    tokens: u32,
}

impl TokenBucket {
    fn new(capacity: u32) -> Self {
        Self { tokens: capacity }
    }

    fn allow(&mut self) -> bool {
        if self.tokens == 0 {
            false
        } else {
            self.tokens -= 1;
            true
        }
    }
}

let mut bucket = TokenBucket::new(2);
bucket.allow();
bucket.allow();
println!("{}", bucket.allow());`),problem:"rsd-29-rate-limit"},{id:"rsd-30-production",title:"Seminar 30 \xB7 Ship a Rust program you can operate",summary:"Turn a working binary into a tool with a contract: arguments, exit codes, configuration, logging, tests, packaging, and a release plan.",level:"advanced",minutes:130,language:"rust",tags:["Rust","CLI","Production","Release"],objectives:["Design a command-line contract with stable arguments, output streams, and exit codes.","Separate configuration, I/O, pure logic, and diagnostics so each can be tested.","Evaluate an expression through the shared parser and format its result for a CLI.","Build and release a binary with an intentional profile and an operational checklist."],sections:[n("Capstone thread \xB7 ship the expression tool","The final capstone is one small expression tool built across Seminars 26\u201329: it can evaluate an expression from the command line, or serve the same evaluator over the protocol from Seminar 28. This seminar adds the CLI contract, configuration, diagnostics, tests, and release plan around that core. The runnable reference is `examples/rust-deep-capstone`: `src/expr.rs`, `src/service.rs`, and `src/cli.rs` are the same modules this seminar describes, with tests for every contract. Solve `rsd-s6-pipeline` to prove the router, evaluator, diagnostic positions, and admission limit compose in one end-to-end service, then ship that same core behind the CLI. If you build only one capstone, build this one end to end.","note"),e("A program becomes a tool when another person can operate it without reading the source. That means a usage message, predictable arguments, a clear separation between data and diagnostics, a stable exit code, and a build someone else can reproduce. None of this is glamorous. All of it is the difference between a demo and a program you trust in a pipeline."),e("Start with the command-line contract. Parse arguments into a small options struct and validate them before touching the filesystem. `--help` goes to stdout and exits 0; a usage error goes to stderr and exits 2; a runtime failure goes to stderr and exits 1. Those three paths are the public API of a CLI, and they deserve tests."),a(String.raw`#[derive(Debug, PartialEq)]
struct Options {
    expression: Option<String>,
    json: bool,
    help: bool,
    version: bool,
}

fn parse(args: &[String]) -> Result<Options, String> {
    let mut options = Options { expression: None, json: false, help: false, version: false };
    for argument in args {
        match argument.as_str() {
            "--json" => options.json = true,
            "--help" => options.help = true,
            "--version" => options.version = true,
            other if other.starts_with("--") => {
                return Err(format!("unknown option: {}", other));
            }
            other => {
                if options.expression.is_some() {
                    return Err(String::from("expected one expression"));
                }
                options.expression = Some(other.to_string());
            }
        }
    }
    Ok(options)
}

fn main() {
    let args = vec![String::from("--json"), String::from("2 + 3 * 4")];
    println!("{:?}", parse(&args));
}`,"Argument parsing is a pure function. It returns an Options value or a message; `main` decides which stream and which exit code to use."),e("Keep the pure core separate from the edge. The expression parser and evaluator are functions of their input. Reading arguments, writing stdout or stderr, and choosing an exit code are the edge. This is the same architecture as the capstone service, applied to a local tool. It makes the logic testable and keeps the number of places that can fail small."),a(String.raw`fn finish(result: Result<i32, usize>, json: bool) -> (String, String, i32) {
    match result {
        Ok(value) if json => (format!("{{\"value\":{}}}\n", value), String::new(), 0),
        Ok(value) => (format!("{}\n", value), String::new(), 0),
        Err(column) => (String::new(), format!("error: parse error at column {}\n", column), 1),
    }
}

fn main() {
    println!("{:?}", finish(Ok(14), true));
    println!("{:?}", finish(Err(3), false));
}`,"The edge chooses the stream and the exit code; it does not parse or evaluate. The same function can be unit-tested without spawning a process."),e("Configuration is not the same as arguments. Arguments belong to one invocation; configuration belongs to an environment and may come from a file, environment variables, or defaults. Resolve precedence explicitly and document it. A tool that silently reads three sources in an undocumented order is a debugging trap. Parse once, at startup, into a typed configuration, and pass it down."),e("Logging is an operational interface. Use `tracing` or `log` when you need structured events, levels, and spans; use `eprintln!` for a tiny tool. Never print progress to stdout if stdout is the report. A consumer piping your output into `jq` should not have to strip a banner. Make the diagnostic stream boring, stable, and safe to collect."),e("Versioning is part of the contract. A CLI's flags, output format, exit codes, and configuration keys are all public API. Removing a flag or changing the meaning of an exit code is a breaking change even if the binary still starts. Keep a changelog, use semantic versioning for the package, and give scripts a stable machine-readable output mode when humans and programs share the same command. For a library, `#[non_exhaustive]` and sealed traits can preserve room to grow; for a binary, a documented deprecation window is usually enough. The goal is not ceremony. It is that a user can upgrade without reading the entire source history."),e("Reproducibility is the difference between \u201Cit built on my machine\u201D and a release. Commit `Cargo.lock` for a binary, pin the toolchain in `rust-toolchain.toml`, and build in a clean CI environment with the same target triple. Record the compiler version and the commit hash in `--version` output. If you cross-compile, test the artifact on the target platform or in an emulator; a successful link is not a successful run. Keep the build cache out of the release artifact and make the archive contain the binary, the license, and a short README. A user should be able to verify what they downloaded without recreating your desktop."),e("Write the operational checklist before the launch: how to install, how to upgrade, where configuration lives, which exit codes mean what, how to read logs, and how to roll back. Exercise it on a clean machine or container. Ship a `--help` that fits on one screen and a `--version` that identifies the build. For a service, add a health endpoint and a shutdown signal; for a CLI, add a dry-run mode when the operation is destructive. The final review is not \u201Cdoes it compile?\u201D but \u201Ccan someone else operate this at 3 a.m. without me?\u201D That is the standard the rest of the path has been preparing you for."),n("Under the hood",'The release profile defaults to optimisation level 3, no debug assertions, and no overflow checks. `lto = "thin"` or `"fat"`, `codegen-units = 1`, and `panic = "abort"` change size and speed tradeoffs; measure before adopting them globally. A binary built on one machine may not be reproducible on another unless the toolchain, target, and dependency lockfile are pinned. Commit `Cargo.lock` for binaries, publish the toolchain file, and build in a clean environment for releases.',"note"),o(String.raw`use std::fs;

fn main() -> Result<(), String> {
    let text = fs::read_to_string("input.txt")?;
    println!("{}", text);
    Ok(())
}`,"error[E0277]: `?` cannot convert the error to `String`. Return `Box<dyn Error>` or map the I/O error explicitly. The compiler is asking you to choose a public error contract."),e("That error is an architecture question disguised as a type error. A tiny tool can return `Box<dyn Error>` and print it at the edge. A library should define a domain error and implement `Display` and `Error`. A CLI that scripts call should map each failure family to a documented exit code. Pick one and keep it consistent; mixed error strategies are how a tool becomes unpredictable."),n("From another language","Python and Ruby scripts often treat a traceback as the error report. Go returns errors explicitly and encourages `os.Exit` at the top. Rust is closest to Go in structure and closest to Python in the quality of the default diagnostics. The difference is that Rust makes you choose where ownership, errors, and I/O meet, which is exactly where production bugs hide.","note"),t("Where should a successful report go, and where should a diagnostic go?",["Both to stdout","Report to stdout, diagnostics to stderr","Report to stderr, diagnostics to stdout","Both to a log file"],1,"Separating streams lets a pipeline consume the report without mixing in error text."),t("What makes a release build reproducible?",["Running it twice on the same machine","Pinned toolchain, target, dependencies, and a clean build environment","Using debug mode","Disabling LTO"],1,"Reproducibility is a property of the inputs and the environment, not of repeated runs."),t("Why is `--help` a success case?",["It is faster than running","The user asked for usage and the program fulfilled the request","It bypasses argument validation","Rust requires exit code 0 for all flags"],1,"Requesting help is a valid invocation. It prints to stdout and exits 0."),l("Describe the command-line contract of a production tool: arguments, streams, exit codes, and configuration precedence.","Arguments are parsed once into a typed options value; unknown or missing values produce a usage error. The report goes to stdout, diagnostics to stderr. Exit 0 means success, 1 means a runtime failure, and 2 means a usage error. Configuration is resolved from explicit arguments, then documented environment variables, then a config file, then defaults, with the precedence written down.","Name the four channels: argv, stdout, stderr, exit status. Then add configuration."),c(["Add `--version` to the parser, then route it to stdout with exit code 0.","Map parse errors to stderr with exit code 1, and usage errors to exit code 2.","Create a `tests/cli.rs` integration test that runs `--help` and asserts exit code 0 and a stdout line."]),d("Book Lab \xB7 Parse an expression command",'Parse the arguments ["--json", "2 + 3"] and print `json=true expression=2 + 3`.',`// Parse --json and the expression, then print both values.
`,"json=true expression=2 + 3",["A flag changes an option; the remaining argument is the expression.","Reject a second expression as a usage error."],`struct Options { expression: String, json: bool }

fn parse(args: &[String]) -> Result<Options, String> {
    let mut json = false;
    let mut expression = None;
    for argument in args {
        if argument == "--json" {
            json = true;
        } else if expression.is_none() {
            expression = Some(argument.clone());
        } else {
            return Err(String::from("expected one expression"));
        }
    }
    Ok(Options { expression: expression.ok_or("expected an expression")?, json })
}

let args = vec![String::from("--json"), String::from("2 + 3")];
let options = parse(&args).unwrap();
println!("json={} expression={}", options.json, options.expression);`,"A flag is a small protocol. Parse it once, validate it at the boundary, and pass a typed value inward."),h(["Minutes 0\u201315: run the argument parser and the pure formatter; add a `--json` case.","Minutes 15\u201335: write the CLI contract on paper: args, streams, exit codes, configuration precedence.","Minutes 35\u201355: reproduce the `?` conversion error and repair it twice, once with `Box<dyn Error>` and once with an explicit map.","Minutes 55\u201385: solve `rsd-30-cli-flags`; test help, version, a usage error, a parse error, and both output modes.","Minutes 85\u2013100: solve `rsd-s6-pipeline`; compose the router, evaluator, diagnostic positions, and request limit in one function.","Minutes 100\u2013120: split a small tool into `src/lib.rs`, `src/main.rs`, and one integration test. Build with `--release`.","Minutes 120\u2013130: write a README with install, usage, exit codes, and one known limitation. That is the release."]),u("the Cargo chapters and the final-project chapters","The Book's final project is a multithreaded web server; this seminar applies the same shipping discipline to a command-line tool.")],checkpoint:p('Parse ["--help"] and print whether the help flag is set.',`// Parse --help and print true.
`,"true",["A help flag is a boolean option, not an expression.","Print the boolean from the parsed options."],`let args = vec![String::from("--help")];
let mut help = false;
for argument in &args {
    if argument == "--help" {
        help = true;
    }
}
println!("{}", help);`),problem:"rsd-30-cli-flags"}];var z=[s({language:"rust",id:"rsd-01-cargo-pipeline",title:"Summarize a cargo build log",statement:'A build log is a list of lines. Count the lines that begin with "error" and the lines that begin with "warning", ignoring leading whitespace. Return [errors, warnings].',difficulty:"Easy",functionName:"buildSummary",params:[{name:"lines",type:"string[]"}],returns:{type:"integer[]"},tags:["Rust","Cargo","Strings","Loops"],examples:[{input:'lines = ["error[E0308]: mismatched types", "warning: unused variable"]',output:"[1, 1]"},{input:'lines = ["Finished dev profile"]',output:"[0, 0]"}],constraints:["0 <= lines.length <= 10000","Each line has at most 2000 characters."],hints:["Trim leading whitespace before testing the prefix.","An error code such as error[E0308] still starts with error.","Use two counters and one pass."],explanation:"Each line contributes to at most one counter. A single scan is O(n) in the total text and uses constant extra space.",starter:String.raw`impl Solution {
    pub fn build_summary(lines: Vec<String>) -> Vec<i32> {
        todo!()
    }
}`,solution:String.raw`impl Solution {
    pub fn build_summary(lines: Vec<String>) -> Vec<i32> {
        let mut errors = 0;
        let mut warnings = 0;
        for line in lines {
            let line = line.trim_start();
            if line.starts_with("error") {
                errors += 1;
            } else if line.starts_with("warning") {
                warnings += 1;
            }
        }
        vec![errors, warnings]
    }
}`,tests:[{args:[["error[E0308]: mismatched types","warning: unused variable","Finished dev profile"]],expected:[1,1]},{args:[["warning: one","warning: two"]],expected:[0,2]},{args:[[]],expected:[0,0]},{args:[["  error: indented","error: again","warning: hmm"]],expected:[2,1]}]}),s({language:"rust",id:"rsd-02-integer-bounds",title:"Checked clamped addition",statement:"Add two signed 32-bit integers without overflowing, then clamp the mathematical result into the inclusive range [min, max]. Return the clamped value.",difficulty:"Easy",functionName:"clampAdd",params:[{name:"left",type:"integer"},{name:"right",type:"integer"},{name:"min",type:"integer"},{name:"max",type:"integer"}],returns:{type:"integer"},tags:["Rust","Integers","Overflow","i64"],examples:[{input:"left = 2, right = 3, min = 0, max = 10",output:"5"},{input:"left = i32::MAX, right = 1, min = 0, max = i32::MAX",output:"2147483647"}],constraints:["min <= max","Every input fits in i32."],hints:["Do the addition in i64 so the mathematical sum always fits.","Clamp with max then min, or compare explicitly.","Convert back to i32 only after clamping."],explanation:"The mathematical sum of two i32 values always fits in i64. Clamping in the wider type avoids the overflow that the original addition could produce.",starter:String.raw`impl Solution {
    pub fn clamp_add(left: i32, right: i32, min: i32, max: i32) -> i32 {
        todo!()
    }
}`,solution:String.raw`impl Solution {
    pub fn clamp_add(left: i32, right: i32, min: i32, max: i32) -> i32 {
        let sum = left as i64 + right as i64;
        let low = min as i64;
        let high = max as i64;
        sum.max(low).min(high) as i32
    }
}`,tests:[{args:[2,3,0,10],expected:5},{args:[2147483647,1,0,2147483647],expected:2147483647},{args:[-2147483647,-1,-2147483647,0],expected:-2147483647},{args:[9,9,0,10],expected:10}]}),s({language:"rust",id:"rsd-03-move-ledger",title:"Consume a token ledger",statement:"You are given a list of owned tokens. Return the total number of bytes in all tokens. Consume the list; do not clone any token.",difficulty:"Easy",functionName:"tokenBytes",params:[{name:"tokens",type:"string[]"}],returns:{type:"integer"},tags:["Rust","Ownership","Iterator","UTF-8"],examples:[{input:'tokens = ["rust", "go"]',output:"6"},{input:'tokens = ["\xE9"]',output:"2"}],constraints:["0 <= tokens.length <= 10000","Each token is valid UTF-8; len() counts its bytes."],hints:["into_iter consumes the Vec and yields owned Strings.","String::len counts bytes, not characters.","map then sum is enough; no mutable accumulator is required."],explanation:"Consuming the vector lets each String be dropped as it is processed. No clone is needed because only the length is read before the token is discarded.",starter:String.raw`impl Solution {
    pub fn token_bytes(tokens: Vec<String>) -> i32 {
        todo!()
    }
}`,solution:String.raw`impl Solution {
    pub fn token_bytes(tokens: Vec<String>) -> i32 {
        tokens.into_iter().map(|token| token.len() as i32).sum()
    }
}`,tests:[{args:[["rust","go"]],expected:6},{args:[[]],expected:0},{args:[["\xE9"]],expected:2},{args:[["a","bc","def"]],expected:6}]}),s({language:"rust",id:"rsd-04-borrow-window",title:"Longest affordable window",statement:"Values are non-negative costs. Return the length of the longest contiguous window whose sum is at most limit. Return 0 when no non-empty window fits.",difficulty:"Medium",functionName:"bestWindow",params:[{name:"values",type:"integer[]"},{name:"limit",type:"integer"}],returns:{type:"integer"},tags:["Rust","Borrowing","Slices","Sliding window"],examples:[{input:"values = [1, 1, 1, 1], limit = 3",output:"3"},{input:"values = [5, 1, 1], limit = 2",output:"2"}],constraints:["0 <= values.length <= 100000","values[i] >= 0","0 <= limit <= 1,000,000,000"],hints:["Keep a left edge and a running sum.","Grow the right edge, then shrink until the sum fits.","Use i64 for the running sum so many large values cannot overflow."],explanation:"With non-negative costs, the window sum only grows when the right edge advances and only shrinks when the left edge advances. Each index enters and leaves once, so the scan is O(n).",starter:String.raw`impl Solution {
    pub fn best_window(values: Vec<i32>, limit: i32) -> i32 {
        todo!()
    }
}`,solution:String.raw`impl Solution {
    pub fn best_window(values: Vec<i32>, limit: i32) -> i32 {
        let mut left = 0;
        let mut sum = 0i64;
        let mut best = 0;
        for right in 0..values.len() {
            sum += values[right] as i64;
            while left <= right && sum > limit as i64 {
                sum -= values[left] as i64;
                left += 1;
            }
            best = best.max(right + 1 - left);
        }
        best as i32
    }
}`,tests:[{args:[[1,1,1,1],3],expected:3},{args:[[5,1,1],2],expected:2},{args:[[0,0,0],0],expected:3},{args:[[],10],expected:0},{args:[[9],3],expected:0}]}),s({language:"rust",id:"rsd-05-shape-registry",title:"Area of a shape registry",statement:'Each shape is written as "circle R", "rect W H", or "square S". Return the total area. Use 3 * R * R for a circle, W * H for a rectangle, and S * S for a square. Ignore unknown or malformed entries.',difficulty:"Medium",functionName:"registryArea",params:[{name:"shapes",type:"string[]"}],returns:{type:"integer"},tags:["Rust","Enums","Methods","Parsing"],examples:[{input:'shapes = ["circle 2", "rect 3 4", "square 5"]',output:"49"},{input:'shapes = ["triangle 3 4"]',output:"0"}],constraints:["0 <= shapes.length <= 10000","Dimensions are non-negative integers that fit in i32."],hints:["Parse one shape into an enum with a payload.","Give the enum an area method and match every variant.","A malformed entry should be skipped, not treated as zero-sized."],explanation:"The enum makes each valid payload shape explicit. Parsing happens at the boundary, and the area method is total over the variants, so no string comparison is needed after construction.",starter:String.raw`impl Solution {
    pub fn registry_area(shapes: Vec<String>) -> i32 {
        todo!()
    }
}`,solution:String.raw`enum Shape {
    Circle(i32),
    Rect(i32, i32),
    Square(i32),
}

impl Shape {
    fn area(&self) -> i32 {
        match self {
            Shape::Circle(radius) => 3 * radius * radius,
            Shape::Rect(width, height) => width * height,
            Shape::Square(side) => side * side,
        }
    }
}

impl Solution {
    pub fn registry_area(shapes: Vec<String>) -> i32 {
        let mut total = 0;
        for spec in shapes {
            let parts: Vec<&str> = spec.split_whitespace().collect();
            let shape = match parts.as_slice() {
                ["circle", radius] => radius.parse().ok().map(Shape::Circle),
                ["rect", width, height] => {
                    let width = width.parse().ok();
                    let height = height.parse().ok();
                    match (width, height) {
                        (Some(width), Some(height)) => Some(Shape::Rect(width, height)),
                        _ => None,
                    }
                }
                ["square", side] => side.parse().ok().map(Shape::Square),
                _ => None,
            };
            if let Some(shape) = shape {
                total += shape.area();
            }
        }
        total
    }
}`,tests:[{args:[["circle 2","rect 3 4","square 5"]],expected:49},{args:[[]],expected:0},{args:[["triangle 3 4"]],expected:0},{args:[["rect 0 9","square 2"]],expected:4}]}),s({language:"rust",id:"rsd-s1-token-budget",title:"Sum token budgets",statement:'Lines have the form "tokens=N". Sum every non-negative integer N and ignore malformed lines. Return the total.',difficulty:"Easy",functionName:"tokenBudget",params:[{name:"lines",type:"string[]"}],returns:{type:"integer"},tags:["Rust","Parsing","Option","Strings"],examples:[{input:'lines = ["tokens=12", "tokens=x", "other=4", "tokens= 3 "]',output:"15"}],constraints:["0 <= lines.length <= 10000","N fits in i32; the sum also fits in i32."],hints:["split_once separates the key from the value.","parse returns a Result; only accept Ok values.","trim the value before parsing."],explanation:"filter_map is the natural composition: each line either produces one number or is skipped. The result is a sum with no mutable counter and no panic path.",starter:String.raw`impl Solution {
    pub fn token_budget(lines: Vec<String>) -> i32 {
        todo!()
    }
}`,solution:String.raw`impl Solution {
    pub fn token_budget(lines: Vec<String>) -> i32 {
        lines
            .iter()
            .filter_map(|line| {
                let (key, value) = line.split_once('=')?;
                if key.trim() != "tokens" {
                    return None;
                }
                value.trim().parse::<i32>().ok().filter(|number| *number >= 0)
            })
            .sum()
    }
}`,tests:[{args:[["tokens=12","tokens=x","other=4","tokens= 3 "]],expected:15},{args:[[]],expected:0},{args:[["tokens=-2","tokens=5"]],expected:5},{args:[["tokens=1","tokens=2","tokens=3"]],expected:6}]}),s({language:"rust",id:"rsd-s1-slice-rotate",title:"Rotate a slice left",statement:"Return the values rotated left by k positions. A negative k is treated as zero, and k may be larger than the length.",difficulty:"Easy",functionName:"rotateLeft",params:[{name:"values",type:"integer[]"},{name:"k",type:"integer"}],returns:{type:"integer[]"},tags:["Rust","Slices","Mutation","Modulo"],examples:[{input:"values = [1, 2, 3, 4, 5], k = 2",output:"[3, 4, 5, 1, 2]"},{input:"values = [], k = 3",output:"[]"}],constraints:["0 <= values.length <= 100000","-1,000,000,000 <= k <= 1,000,000,000"],hints:["Normalize k with modulo len.","Vec has rotate_left, or you can build from two slices.","Guard the empty vector before taking a remainder."],explanation:"Rotation is a cyclic shift. Reducing k modulo the length avoids repeated full rotations, and rotate_left performs the shift in place.",starter:String.raw`impl Solution {
    pub fn rotate_left(values: Vec<i32>, k: i32) -> Vec<i32> {
        todo!()
    }
}`,solution:String.raw`impl Solution {
    pub fn rotate_left(mut values: Vec<i32>, k: i32) -> Vec<i32> {
        if values.is_empty() || k <= 0 {
            return values;
        }
        let shift = k as usize % values.len();
        values.rotate_left(shift);
        values
    }
}`,tests:[{args:[[1,2,3,4,5],2],expected:[3,4,5,1,2]},{args:[[1,2],0],expected:[1,2]},{args:[[],3],expected:[]},{args:[[1,2,3],4],expected:[2,3,1]}]}),s({language:"rust",id:"rsd-s1-enum-command",title:"Run a tiny command language",statement:'Commands are "add N", "sub N", or "reset". Apply them in order to a counter that starts at zero. Ignore unknown or malformed commands. Return the final value.',difficulty:"Easy",functionName:"runCommands",params:[{name:"commands",type:"string[]"}],returns:{type:"integer"},tags:["Rust","Enums","Match","Parsing"],examples:[{input:'commands = ["add 5", "sub 2", "reset", "add 3"]',output:"3"},{input:'commands = ["sub 4"]',output:"-4"}],constraints:["0 <= commands.length <= 10000","N fits in i32; the counter also fits in i32."],hints:["Parse each command into an enum first.","A reset carries no number; add and sub do.","split_whitespace avoids accidental empty tokens."],explanation:"Parsing into a command enum separates syntax from execution. The execution loop only matches variants, so malformed input never reaches the state machine.",starter:String.raw`impl Solution {
    pub fn run_commands(commands: Vec<String>) -> i32 {
        todo!()
    }
}`,solution:String.raw`enum Command {
    Add(i32),
    Sub(i32),
    Reset,
}

impl Solution {
    pub fn run_commands(commands: Vec<String>) -> i32 {
        let mut value = 0;
        for spec in commands {
            let mut parts = spec.split_whitespace();
            let command = match parts.next() {
                Some("add") => parts.next().and_then(|n| n.parse().ok()).map(Command::Add),
                Some("sub") => parts.next().and_then(|n| n.parse().ok()).map(Command::Sub),
                Some("reset") => Some(Command::Reset),
                _ => None,
            };
            match command {
                Some(Command::Add(n)) => value += n,
                Some(Command::Sub(n)) => value -= n,
                Some(Command::Reset) => value = 0,
                None => {}
            }
        }
        value
    }
}`,tests:[{args:[["add 5","sub 2","reset","add 3"]],expected:3},{args:[[]],expected:0},{args:[["sub 4"]],expected:-4},{args:[["add x","mul 3","add 2"]],expected:2}]})];var B=[s({language:"rust",id:"rsd-06-word-index",title:"Word index in first-seen order",statement:'Return one entry for each distinct word, in the order the word first appears: "word:position", where position is one-based. Matching is case-sensitive. Return an empty list for empty input.',difficulty:"Easy",functionName:"wordIndex",params:[{name:"words",type:"string[]"}],returns:{type:"string[]"},tags:["Rust","Collections","HashSet","Strings"],examples:[{input:'words = ["rust", "go", "rust"]',output:'["rust:1", "go:2"]'}],constraints:["0 <= words.length <= 10000","each word is non-empty ASCII"],hints:["You need to remember which words you have already emitted.","A HashSet insert returns true only for a new value."],explanation:"A HashSet answers the \u201Chave I seen this?\u201D query in average O(1). Iterating in input order and pushing on the first insert preserves first-seen order without a second sort.",starter:`impl Solution {
    pub fn word_index(words: Vec<String>) -> Vec<String> {
        todo!()
    }
}`,solution:String.raw`use std::collections::HashSet;

impl Solution {
    pub fn word_index(words: Vec<String>) -> Vec<String> {
        let mut seen = HashSet::new();
        let mut result = Vec::new();
        for (index, word) in words.iter().enumerate() {
            if seen.insert(word.clone()) {
                result.push(format!("{}:{}", word, index + 1));
            }
        }
        result
    }
}`,tests:[{args:[["rust","go","rust"]],expected:["rust:1","go:2"]},{args:[[]],expected:[]},{args:[["a","A","a"]],expected:["a:1","A:2"]},{args:[["x"]],expected:["x:1"]}]}),s({language:"rust",id:"rsd-07-run-length",title:"Run-length encode characters",statement:'Encode each maximal run of identical characters as "character:count". Return the runs in order. An empty string returns an empty list.',difficulty:"Easy",functionName:"runLength",params:[{name:"text",type:"string"}],returns:{type:"string[]"},tags:["Rust","Iterators","Strings","UTF-8"],examples:[{input:'text = "aaabbc"',output:'["a:3", "b:2", "c:1"]'}],constraints:["0 <= text.chars().count() <= 10000"],hints:["Iterate over chars, not bytes.","A peekable iterator lets you inspect the next character before consuming it."],explanation:"One pass with a peekable character iterator groups consecutive equal characters. Each character is visited once, so the work is O(n) in the number of characters and the output preserves input order.",starter:`impl Solution {
    pub fn run_length(text: String) -> Vec<String> {
        todo!()
    }
}`,solution:String.raw`impl Solution {
    pub fn run_length(text: String) -> Vec<String> {
        let mut chars = text.chars().peekable();
        let mut result = Vec::new();
        while let Some(character) = chars.next() {
            let mut count = 1;
            while chars.peek() == Some(&character) {
                chars.next();
                count += 1;
            }
            result.push(format!("{}:{}", character, count));
        }
        result
    }
}`,tests:[{args:["aaabbc"],expected:["a:3","b:2","c:1"]},{args:[""],expected:[]},{args:["\xE9\xE9"],expected:["\xE9:2"]},{args:["abcd"],expected:["a:1","b:1","c:1","d:1"]}]}),s({language:"rust",id:"rsd-08-compose-pipeline",title:"Compose a lazy pipeline",statement:"Keep the non-negative values, add the supplied offset to each, then multiply by the supplied factor. Return the transformed values in their original order. Use a lazy iterator pipeline rather than a manual indexed loop.",difficulty:"Easy",functionName:"composePipeline",params:[{name:"values",type:"integer[]"},{name:"add",type:"integer"},{name:"factor",type:"integer"}],returns:{type:"integer[]"},tags:["Rust","Closures","Iterators","filter","map"],examples:[{input:"values = [1, -2, 3], add = 10, factor = 2",output:"[22, 26]"}],constraints:["0 <= values.length <= 10000","-1000 <= add, factor, values[i] <= 1000"],hints:["A closure can capture add and factor.","filter then map then collect keeps the pipeline lazy."],explanation:"The pipeline visits each value once. filter skips negatives, map applies the captured offset and factor, and collect materializes only the final results. No intermediate vector is created.",starter:`impl Solution {
    pub fn compose_pipeline(values: Vec<i32>, add: i32, factor: i32) -> Vec<i32> {
        todo!()
    }
}`,solution:String.raw`impl Solution {
    pub fn compose_pipeline(values: Vec<i32>, add: i32, factor: i32) -> Vec<i32> {
        values
            .into_iter()
            .filter(|value| *value >= 0)
            .map(|value| (value + add) * factor)
            .collect()
    }
}`,tests:[{args:[[1,-2,3],10,2],expected:[22,26]},{args:[[],10,2],expected:[]},{args:[[-1,-2],5,3],expected:[]},{args:[[0],-5,2],expected:[-10]}]}),s({language:"rust",id:"rsd-09-generic-median",title:"Upper median through a generic helper",statement:"Return the upper median of the list: sort it, then take the value at index len / 2. Return 0 for an empty list. Put the sorting logic in a generic helper bounded by the traits it actually needs.",difficulty:"Medium",functionName:"genericMedian",params:[{name:"values",type:"integer[]"}],returns:{type:"integer"},tags:["Rust","Generics","Trait bounds","Sorting"],examples:[{input:"values = [3, 1, 2]",output:"2"}],constraints:["0 <= values.length <= 10000","-1000000 <= values[i] <= 1000000"],hints:["The helper needs ordering to sort and Copy to return an element by value.","Return Option<T> for the empty case, or handle empty before calling."],explanation:"A generic helper `upper_median<T: Ord + Copy>` can sort a copy of any ordered, copyable slice. The public function decides that an empty list maps to zero. Bounds are exactly the capabilities the helper uses.",starter:`impl Solution {
    pub fn generic_median(values: Vec<i32>) -> i32 {
        todo!()
    }
}`,solution:String.raw`fn upper_median<T: Ord + Copy>(values: &[T]) -> Option<T> {
    if values.is_empty() {
        return None;
    }
    let mut sorted = values.to_vec();
    sorted.sort();
    Some(sorted[sorted.len() / 2])
}

impl Solution {
    pub fn generic_median(values: Vec<i32>) -> i32 {
        upper_median(&values).unwrap_or(0)
    }
}`,tests:[{args:[[3,1,2]],expected:2},{args:[[4,1,3,2]],expected:3},{args:[[]],expected:0},{args:[[7]],expected:7},{args:[[-3,-1,-2]],expected:-2}]}),s({language:"rust",id:"rsd-10-trait-budget",title:"Area budget through a trait",statement:'Each shape is "rect W H", "square S", or "tri B H". Return the total area. Rectangles and squares use width times height; triangles use base times height divided by two. Unknown or malformed shapes contribute zero.',difficulty:"Medium",functionName:"traitBudget",params:[{name:"shapes",type:"string[]"}],returns:{type:"integer"},tags:["Rust","Traits","Dynamic dispatch","Parsing"],examples:[{input:'shapes = ["rect 3 4", "square 5", "tri 4 5"]',output:"47"}],constraints:["0 <= shapes.length <= 10000","dimensions are non-negative integers that fit i32"],hints:["Define an Area trait with one method.","Store each parsed shape in a Box<dyn Area> before summing."],explanation:"The parser turns text into concrete shape values, the trait gives each a uniform area operation, and the total loop depends only on the capability. Invalid specs are filtered before they enter the collection.",starter:`impl Solution {
    pub fn trait_budget(shapes: Vec<String>) -> i32 {
        todo!()
    }
}`,solution:String.raw`trait Area {
    fn area(&self) -> i32;
}

struct Rect {
    width: i32,
    height: i32,
}

struct Square {
    side: i32,
}

struct Triangle {
    base: i32,
    height: i32,
}

impl Area for Rect {
    fn area(&self) -> i32 {
        self.width * self.height
    }
}

impl Area for Square {
    fn area(&self) -> i32 {
        self.side * self.side
    }
}

impl Area for Triangle {
    fn area(&self) -> i32 {
        self.base * self.height / 2
    }
}

impl Solution {
    pub fn trait_budget(shapes: Vec<String>) -> i32 {
        let mut parsed: Vec<Box<dyn Area>> = Vec::new();
        for spec in shapes {
            let parts: Vec<&str> = spec.split_whitespace().collect();
            let number = |index: usize| parts.get(index).and_then(|value| value.parse::<i32>().ok());
            let shape: Option<Box<dyn Area>> = match parts.first().copied() {
                Some("rect") => match (number(1), number(2)) {
                    (Some(width), Some(height)) if width >= 0 && height >= 0 => {
                        Some(Box::new(Rect { width, height }))
                    }
                    _ => None,
                },
                Some("square") => match number(1) {
                    Some(side) if side >= 0 => Some(Box::new(Square { side })),
                    _ => None,
                },
                Some("tri") => match (number(1), number(2)) {
                    (Some(base), Some(height)) if base >= 0 && height >= 0 => {
                        Some(Box::new(Triangle { base, height }))
                    }
                    _ => None,
                },
                _ => None,
            };
            if let Some(shape) = shape {
                parsed.push(shape);
            }
        }
        parsed.iter().map(|shape| shape.area()).sum()
    }
}`,tests:[{args:[["rect 3 4","square 5","tri 4 5"]],expected:47},{args:[[]],expected:0},{args:[["circle 3","rect x 4"]],expected:0},{args:[["rect 0 9","square 3"]],expected:9}]}),s({language:"rust",id:"rsd-s2-matrix-sums",title:"Matrix row and column sums",statement:"Return all row sums followed by all column sums. Rows may be ragged; a missing cell contributes zero to its column. Return an empty list for an empty matrix.",difficulty:"Medium",functionName:"matrixSums",params:[{name:"matrix",type:"integer[][]"}],returns:{type:"integer[]"},tags:["Rust","Collections","Vec","Indexing"],examples:[{input:"matrix = [[1, 2], [3, 4]]",output:"[3, 7, 4, 6]"}],constraints:["0 <= matrix.length <= 1000","0 <= row.length <= 1000"],hints:["Compute row sums while finding the widest row.","For columns, use get to treat a missing cell as zero."],explanation:"One pass over the matrix builds row sums and discovers the column count. A second pass over the column indices uses get for ragged rows. The output is deterministic because row and column order are fixed.",starter:`impl Solution {
    pub fn matrix_sums(matrix: Vec<Vec<i32>>) -> Vec<i32> {
        todo!()
    }
}`,solution:String.raw`impl Solution {
    pub fn matrix_sums(matrix: Vec<Vec<i32>>) -> Vec<i32> {
        if matrix.is_empty() {
            return Vec::new();
        }
        let mut result = Vec::new();
        let mut columns = 0;
        for row in &matrix {
            result.push(row.iter().sum());
            columns = columns.max(row.len());
        }
        for column in 0..columns {
            let total = matrix
                .iter()
                .filter_map(|row| row.get(column))
                .sum();
            result.push(total);
        }
        result
    }
}`,tests:[{args:[[[1,2],[3,4]]],expected:[3,7,4,6]},{args:[[]],expected:[]},{args:[[[1,2,3],[4]]],expected:[6,4,5,2,3]},{args:[[[0],[0]]],expected:[0,0,0]}]}),s({language:"rust",id:"rsd-s2-closure-cache",title:"Distinct values above a threshold",statement:"Return the sum of distinct values strictly greater than threshold. Keep a closure that captures the threshold, and use a HashSet to remember which values have already been counted.",difficulty:"Medium",functionName:"closureCache",params:[{name:"values",type:"integer[]"},{name:"threshold",type:"integer"}],returns:{type:"integer"},tags:["Rust","Closures","HashSet","Iterators"],examples:[{input:"values = [5, 5, 2, 8], threshold = 3",output:"13"}],constraints:["0 <= values.length <= 10000","-1000000 <= values[i], threshold <= 1000000"],hints:["A closure can capture threshold by shared reference.","HashSet::insert returns true only for a value not seen before."],explanation:"The predicate closure captures the threshold and reads it without mutation. The HashSet is mutable state outside the closure, so the filter chain stays simple while deduplicating as it goes.",starter:`impl Solution {
    pub fn closure_cache(values: Vec<i32>, threshold: i32) -> i32 {
        todo!()
    }
}`,solution:String.raw`use std::collections::HashSet;

impl Solution {
    pub fn closure_cache(values: Vec<i32>, threshold: i32) -> i32 {
        let is_kept = |value: i32| value > threshold;
        let mut seen = HashSet::new();
        values
            .into_iter()
            .filter(|value| is_kept(*value))
            .filter(|value| seen.insert(*value))
            .sum()
    }
}`,tests:[{args:[[5,5,2,8],3],expected:13},{args:[[1,2,3],5],expected:0},{args:[[],0],expected:0},{args:[[-1,-1,4],-2],expected:3}]}),s({language:"rust",id:"rsd-s2-dyn-registry",title:"Sort shapes through a trait object registry",statement:'Each shape is "rect W H", "square S", or "circle R". Return the areas sorted from largest to smallest. Use 3 for pi, so a circle contributes 3 * R * R. Unknown or malformed shapes are skipped. Return an empty list for no valid shapes.',difficulty:"Hard",functionName:"dynRegistry",params:[{name:"shapes",type:"string[]"}],returns:{type:"integer[]"},tags:["Rust","Traits","Trait objects","Sorting","Parsing"],examples:[{input:'shapes = ["rect 2 3", "square 2", "circle 2"]',output:"[12, 6, 4]"}],constraints:["0 <= shapes.length <= 10000","dimensions are non-negative integers"],hints:["A registry of Box<dyn Area> can hold different concrete shapes.","Sort the extracted areas, not the trait objects."],explanation:"The parser produces concrete shapes, the trait object erases their types into one registry, and the final sort makes the output deterministic. The vtable handles area dispatch without an enum.",starter:`impl Solution {
    pub fn dyn_registry(shapes: Vec<String>) -> Vec<i32> {
        todo!()
    }
}`,solution:String.raw`trait Area {
    fn area(&self) -> i32;
}

struct Rect {
    width: i32,
    height: i32,
}

struct Square {
    side: i32,
}

struct Circle {
    radius: i32,
}

impl Area for Rect {
    fn area(&self) -> i32 {
        self.width * self.height
    }
}

impl Area for Square {
    fn area(&self) -> i32 {
        self.side * self.side
    }
}

impl Area for Circle {
    fn area(&self) -> i32 {
        3 * self.radius * self.radius
    }
}

impl Solution {
    pub fn dyn_registry(shapes: Vec<String>) -> Vec<i32> {
        let mut registry: Vec<Box<dyn Area>> = Vec::new();
        for spec in shapes {
            let parts: Vec<&str> = spec.split_whitespace().collect();
            let number = |index: usize| parts.get(index).and_then(|value| value.parse::<i32>().ok());
            let shape: Option<Box<dyn Area>> = match parts.first().copied() {
                Some("rect") => match (number(1), number(2)) {
                    (Some(width), Some(height)) if width >= 0 && height >= 0 => {
                        Some(Box::new(Rect { width, height }))
                    }
                    _ => None,
                },
                Some("square") => match number(1) {
                    Some(side) if side >= 0 => Some(Box::new(Square { side })),
                    _ => None,
                },
                Some("circle") => match number(1) {
                    Some(radius) if radius >= 0 => Some(Box::new(Circle { radius })),
                    _ => None,
                },
                _ => None,
            };
            if let Some(shape) = shape {
                registry.push(shape);
            }
        }
        let mut areas: Vec<i32> = registry.iter().map(|shape| shape.area()).collect();
        areas.sort_unstable_by(|left, right| right.cmp(left));
        areas
    }
}`,tests:[{args:[["rect 2 3","square 2","circle 2"]],expected:[12,6,4]},{args:[[]],expected:[]},{args:[["rect x 2","circle 1"]],expected:[3]},{args:[["square 0","rect 1 5","circle 0"]],expected:[5,0,0]}]})];var V=[s({language:"rust",id:"rsd-11-borrowed-split",title:"Split a borrowed string at a character",statement:"Split text into two owned strings at a character index. Clamp the index into 0 through the number of characters, so the result always contains exactly two strings. Count characters, not bytes, so a multi-byte character is never split.",difficulty:"Medium",functionName:"borrowedSplit",params:[{name:"text",type:"string"},{name:"index",type:"integer"}],returns:{type:"string[]"},tags:["Rust","Lifetimes","UTF-8","Slicing"],examples:[{input:'text = "borrow", index = 2',output:'["bo", "rrow"]'},{input:'text = "h\xE9llo", index = 3',output:'["h\xE9l", "lo"]'}],hints:["Collect the characters first, or find the byte offset of the nth character.","Clamp the index before splitting so both boundary cases return two strings."],constraints:["0 <= text length <= 10000 characters","-100 <= index <= 100"],explanation:"Character positions are not byte offsets in UTF-8. Clamping the requested position and splitting on a character boundary gives a total function that never panics and never splits a code point.",starter:`impl Solution {
    pub fn borrowed_split(text: String, index: i32) -> Vec<String> {
        todo!()
    }
}`,solution:String.raw`impl Solution {
    pub fn borrowed_split(text: String, index: i32) -> Vec<String> {
        let chars: Vec<char> = text.chars().collect();
        let at = index.max(0).min(chars.len() as i32) as usize;
        let left: String = chars[..at].iter().collect();
        let right: String = chars[at..].iter().collect();
        vec![left, right]
    }
}`,tests:[{args:["borrow",2],expected:["bo","rrow"]},{args:["h\xE9llo",3],expected:["h\xE9l","lo"]},{args:["rust",0],expected:["","rust"]},{args:["rust",99],expected:["rust",""]},{args:["",3],expected:["",""]}]}),s({language:"rust",id:"rsd-12-config-errors",title:"Sum the valid configuration values",statement:"Each line is either key=value or text with no equals sign. Sum the values that parse as integers, ignoring lines with a missing or empty key and lines whose value is not an integer. Return 0 when nothing is valid.",difficulty:"Medium",functionName:"configTotal",params:[{name:"lines",type:"string[]"}],returns:{type:"integer"},tags:["Rust","Result","Option","Error boundaries"],examples:[{input:'lines = ["workers=4", "retries=x", "timeout=30"]',output:"34"}],hints:["split_once returns Option<(&str, &str)>.","Parse the value with i64 so a large valid value does not overflow the accumulator early."],constraints:["0 <= lines.length <= 1000","Each value fits in a signed 64-bit integer."],explanation:"Treating a malformed line as absent is a policy decision made at the boundary. The parser stays total: no line can panic, and the caller receives a sum that reflects only the settings it can trust.",starter:`impl Solution {
    pub fn config_total(lines: Vec<String>) -> i32 {
        todo!()
    }
}`,solution:String.raw`impl Solution {
    pub fn config_total(lines: Vec<String>) -> i32 {
        let mut total: i64 = 0;
        for line in lines {
            let Some((key, value)) = line.split_once('=') else {
                continue;
            };
            if key.trim().is_empty() {
                continue;
            }
            if let Ok(number) = value.trim().parse::<i64>() {
                total += number;
            }
        }
        total as i32
    }
}`,tests:[{args:[["workers=4","retries=x","timeout=30"]],expected:34},{args:[["=5","x=7"]],expected:7},{args:[["bad","a=1","b=2"]],expected:3},{args:[[]],expected:0},{args:[["a=-3","b= 10 "]],expected:7}]}),s({language:"rust",id:"rsd-13-rc-tree",title:"Sum a shared tree",statement:"Values and parents describe a rooted tree: parents[i] is the index of node i's parent, or -1 for the root. Build the tree with shared owning handles and return the sum of every value. Assume exactly one root and no cycles.",difficulty:"Hard",functionName:"rcTreeSum",params:[{name:"values",type:"integer[]"},{name:"parents",type:"integer[]"}],returns:{type:"integer"},tags:["Rust","Rc","RefCell","Trees"],examples:[{input:"values = [1, 2, 3], parents = [-1, 0, 0]",output:"6"}],hints:["Create every node first as Rc<RefCell<Node>>, then attach children.","A parent can own its children with Rc; the child does not need a back-edge for this problem."],constraints:["1 <= values.length == parents.length <= 1000","Exactly one parent is -1, and the parent graph is acyclic."],explanation:"Shared ownership is useful when several parts of a graph must keep a node alive. Building all nodes before linking them avoids holding a mutable borrow while creating the next node, and a recursive borrow of each child reads the structure without cloning it.",starter:`impl Solution {
    pub fn rc_tree_sum(values: Vec<i32>, parents: Vec<i32>) -> i32 {
        todo!()
    }
}`,solution:String.raw`use std::cell::RefCell;
use std::rc::Rc;

struct Node {
    value: i32,
    children: Vec<Rc<RefCell<Node>>>,
}

fn node_sum(node: &Rc<RefCell<Node>>) -> i32 {
    let current = node.borrow();
    current.value + current.children.iter().map(node_sum).sum::<i32>()
}

impl Solution {
    pub fn rc_tree_sum(values: Vec<i32>, parents: Vec<i32>) -> i32 {
        let nodes: Vec<Rc<RefCell<Node>>> = values
            .iter()
            .map(|&value| Rc::new(RefCell::new(Node { value, children: Vec::new() })))
            .collect();
        let mut root = None;
        for (index, &parent) in parents.iter().enumerate() {
            if parent < 0 {
                root = Some(Rc::clone(&nodes[index]));
            } else if let Some(parent_node) = nodes.get(parent as usize) {
                parent_node.borrow_mut().children.push(Rc::clone(&nodes[index]));
            }
        }
        root.map(|node| node_sum(&node)).unwrap_or(0)
    }
}`,tests:[{args:[[1,2,3],[-1,0,0]],expected:6},{args:[[5],[-1]],expected:5},{args:[[1,2,3,4],[-1,0,1,1]],expected:10},{args:[[-2,7,-1],[-1,0,0]],expected:4}]}),s({language:"rust",id:"rsd-14-feature-api",title:"Resolve requested features",statement:"Given the feature names a crate exposes and the names a caller requests, return the requested names that are available, preserving request order. Matching is case-insensitive, but the returned strings keep the caller's casing.",difficulty:"Easy",functionName:"enabledFeatures",params:[{name:"available",type:"string[]"},{name:"requested",type:"string[]"}],returns:{type:"string[]"},tags:["Rust","Modules","Features","HashSet"],examples:[{input:'available = ["serde", "cli"], requested = ["CLI", "missing"]',output:'["CLI"]'}],hints:["Normalize the available names once into a HashSet<String>.","Filter the requested vector instead of mutating it."],constraints:["0 <= available.length, requested.length <= 1000","Feature names contain no whitespace."],explanation:"A feature check is a membership query. Normalizing the available set once and filtering the request preserves caller order and casing while keeping the lookup independent of the number of features.",starter:`impl Solution {
    pub fn enabled_features(available: Vec<String>, requested: Vec<String>) -> Vec<String> {
        todo!()
    }
}`,solution:String.raw`use std::collections::HashSet;

impl Solution {
    pub fn enabled_features(available: Vec<String>, requested: Vec<String>) -> Vec<String> {
        let available: HashSet<String> = available
            .into_iter()
            .map(|name| name.to_lowercase())
            .collect();
        requested
            .into_iter()
            .filter(|name| available.contains(&name.to_lowercase()))
            .collect()
    }
}`,tests:[{args:[["serde","cli"],["CLI","missing"]],expected:["CLI"]},{args:[["serde"],["serde","serde"]],expected:["serde","serde"]},{args:[[],["cli"]],expected:[]},{args:[["CLI","serde"],["serde","cli"]],expected:["serde","cli"]}]}),s({language:"rust",id:"rsd-15-test-plan",title:"List the failing tests",statement:"Each result is a string of the form name:pass or name:fail. Return the names whose result is fail, in the original order. Ignore malformed results and results with an unknown status.",difficulty:"Easy",functionName:"failingTests",params:[{name:"results",type:"string[]"}],returns:{type:"string[]"},tags:["Rust","Testing","filter_map","Strings"],examples:[{input:'results = ["parse:pass", "empty:fail"]',output:'["empty"]'}],hints:["Use split_once(':') so a name containing a colon is not split twice.","Return the name as an owned String only after the status matches."],constraints:["0 <= results.length <= 10000","A name is non-empty and contains no colon."],explanation:"A test result is a tiny sum type encoded as text. The parser accepts only the two known statuses, so an unknown status is ignored rather than reported as a failure or a pass.",starter:`impl Solution {
    pub fn failing_tests(results: Vec<String>) -> Vec<String> {
        todo!()
    }
}`,solution:String.raw`impl Solution {
    pub fn failing_tests(results: Vec<String>) -> Vec<String> {
        results
            .into_iter()
            .filter_map(|result| {
                let (name, status) = result.split_once(':')?;
                (status == "fail").then(|| name.to_string())
            })
            .collect()
    }
}`,tests:[{args:[["parse:pass","empty:fail"]],expected:["empty"]},{args:[["a:fail","b:pass","c:fail"]],expected:["a","c"]},{args:[["bad","x:unknown"]],expected:[]},{args:[[]],expected:[]}]}),s({language:"rust",id:"rsd-s3-error-chain",title:"Find the first bad configuration key",statement:"Each line should be key=value with a non-empty key and an integer value. Return the key of the first invalid line. If the line has no equals sign, return the trimmed line instead. Return an empty string when every line is valid.",difficulty:"Medium",functionName:"firstBadKey",params:[{name:"lines",type:"string[]"}],returns:{type:"string"},tags:["Rust","Result","Option","Diagnostics"],examples:[{input:'lines = ["a=1", "=2"]',output:"=2"},{input:'lines = ["a=1", "b=x"]',output:"b"}],hints:["Handle the missing equals sign with split_once and ? in a helper.","Return early on the first invalid line; later lines cannot change the answer."],constraints:["0 <= lines.length <= 1000"],explanation:"A diagnostic should name the smallest useful source element. A valid key with a bad value reports the key, while a line with no structure reports the line itself, which is the only stable identifier it has.",starter:`impl Solution {
    pub fn first_bad_key(lines: Vec<String>) -> String {
        todo!()
    }
}`,solution:String.raw`impl Solution {
    pub fn first_bad_key(lines: Vec<String>) -> String {
        for line in lines {
            let Some((key, value)) = line.split_once('=') else {
                return line.trim().to_string();
            };
            let key = key.trim();
            if key.is_empty() || value.trim().parse::<i64>().is_err() {
                return if key.is_empty() {
                    line.trim().to_string()
                } else {
                    key.to_string()
                };
            }
        }
        String::new()
    }
}`,tests:[{args:[["a=1","=2"]],expected:"=2"},{args:[["a=1","b=x"]],expected:"b"},{args:[["a=1","bad"]],expected:"bad"},{args:[["a=1","b=-2"]],expected:""}]}),s({language:"rust",id:"rsd-s3-shared-cache",title:"Count shared cache hits",statement:"Build a cache containing the given keys with value 1. Then process the requests: count how many are present in the cache. Use shared ownership so the cache can be inspected through more than one handle.",difficulty:"Medium",functionName:"cacheHits",params:[{name:"keys",type:"string[]"},{name:"requests",type:"string[]"}],returns:{type:"integer"},tags:["Rust","Rc","RefCell","HashMap"],examples:[{input:'keys = ["a", "b"], requests = ["a", "c", "b"]',output:"2"}],hints:["Rc<RefCell<HashMap<String, i32>>> gives shared ownership plus interior mutability.","Clone the Rc handle before borrowing the map."],constraints:["0 <= keys.length, requests.length <= 1000","Keys are compared exactly."],explanation:"The cache is shared by ownership, while the map inside is mutated through a checked runtime borrow. Cloning the Rc changes only the reference count; it does not clone the map, which is the point of shared ownership.",starter:`impl Solution {
    pub fn cache_hits(keys: Vec<String>, requests: Vec<String>) -> i32 {
        todo!()
    }
}`,solution:String.raw`use std::cell::RefCell;
use std::collections::HashMap;
use std::rc::Rc;

impl Solution {
    pub fn cache_hits(keys: Vec<String>, requests: Vec<String>) -> i32 {
        let cache = Rc::new(RefCell::new(HashMap::new()));
        let writer = Rc::clone(&cache);
        for key in keys {
            writer.borrow_mut().insert(key, 1);
        }
        let reader = Rc::clone(&cache);
        requests
            .into_iter()
            .filter(|request| reader.borrow().contains_key(request))
            .count() as i32
    }
}`,tests:[{args:[["a","b"],["a","c","b"]],expected:2},{args:[[],["a"]],expected:0},{args:[["rust"],["rust","rust"]],expected:2},{args:[["a","a"],["a"]],expected:1}]}),s({language:"rust",id:"rsd-s3-doc-example",title:"Write a documentation assertion",statement:"Return a Rust assertion line of the form assert_eq!(name, value); with the supplied identifier and integer. The identifier is already valid; do not add quotes around it.",difficulty:"Easy",functionName:"docExample",params:[{name:"name",type:"string"},{name:"value",type:"integer"}],returns:{type:"string"},tags:["Rust","Documentation","format!"],examples:[{input:'name = "answer", value = 42',output:'"assert_eq!(answer, 42);"'}],hints:["format! returns a String.","The semicolon and parentheses are part of the output."],constraints:["name is a non-empty identifier","-1000000 <= value <= 1000000"],explanation:"A documentation example should be copyable and compile. Generating the assertion from the same name and value keeps the example tied to the value it documents instead of duplicating both by hand.",starter:`impl Solution {
    pub fn doc_example(name: String, value: i32) -> String {
        todo!()
    }
}`,solution:String.raw`impl Solution {
    pub fn doc_example(name: String, value: i32) -> String {
        format!("assert_eq!({}, {});", name, value)
    }
}`,tests:[{args:["answer",42],expected:"assert_eq!(answer, 42);"},{args:["total",0],expected:"assert_eq!(total, 0);"},{args:["x",-7],expected:"assert_eq!(x, -7);"}]})];var D=[s({language:"rust",id:"rsd-16-path-report",title:"Report the broken paths",statement:'Each log line starts with a level and may have a path after it. Count the lines whose first word is ERROR and the number of distinct non-empty paths on those lines. Return "errors=N files=M".',difficulty:"Medium",functionName:"pathReport",params:[{name:"lines",type:"string[]"}],returns:{type:"string"},tags:["Rust","I/O","BTreeSet","Parsing"],examples:[{input:'lines = ["ERROR /a", "INFO /b", "ERROR /a", "ERROR /c"]',output:'"errors=3 files=2"'}],hints:["Use split_whitespace so leading spaces do not matter.","BTreeSet gives distinct paths and deterministic counting."],starter:`impl Solution {
    pub fn path_report(lines: Vec<String>) -> String {
        todo!()
    }
}`,solution:String.raw`use std::collections::BTreeSet;

impl Solution {
    pub fn path_report(lines: Vec<String>) -> String {
        let mut errors = 0;
        let mut files = BTreeSet::new();
        for line in lines {
            let mut parts = line.split_whitespace();
            let level = parts.next().unwrap_or("");
            let path = parts.next().unwrap_or("");
            if level == "ERROR" {
                errors += 1;
                if !path.is_empty() {
                    files.insert(path.to_string());
                }
            }
        }
        format!("errors={} files={}", errors, files.len())
    }
}`,tests:[{args:[["ERROR /a","INFO /b","ERROR /a","ERROR /c"]],expected:"errors=3 files=2"},{args:[[]],expected:"errors=0 files=0"},{args:[[" ERROR /x ","WARN /y","ERROR"]],expected:"errors=2 files=1"}]}),s({language:"rust",id:"rsd-17-thread-chunks",title:"Chunk maxima",statement:"Split the values into consecutive chunks of the given size and compute each chunk maximum in a bounded worker pool. Start at most one worker per available core, hand out chunk indices through an AtomicUsize, and return the maxima in chunk order. A size of zero or less returns an empty list.",difficulty:"Medium",functionName:"chunkMaxima",params:[{name:"values",type:"integer[]"},{name:"size",type:"integer"}],returns:{type:"integer[]"},tags:["Rust","Threads","Worker pool","Atomics"],examples:[{input:"values = [4, 1, 7, 3, 9], size = 2",output:"[4, 7, 9]"}],hints:["Compute the chunk count first, then spawn no more workers than chunks or available cores.","Each worker claims the next chunk with an atomic fetch_add and writes its maximum into a shared results vector."],starter:`impl Solution {
    pub fn chunk_maxima(values: Vec<i32>, size: i32) -> Vec<i32> {
        todo!()
    }
}`,solution:String.raw`use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::{Arc, Mutex};

impl Solution {
    pub fn chunk_maxima(values: Vec<i32>, size: i32) -> Vec<i32> {
        if size <= 0 {
            return Vec::new();
        }
        let chunk_size = size as usize;
        let chunk_count = (values.len() + chunk_size - 1) / chunk_size;
        if chunk_count == 0 {
            return Vec::new();
        }
        let workers = std::thread::available_parallelism()
            .map(|count| count.get())
            .unwrap_or(1)
            .min(chunk_count);
        let data = Arc::new(values);
        let next = Arc::new(AtomicUsize::new(0));
        let maxima = Arc::new(Mutex::new(vec![0; chunk_count]));
        let mut handles = Vec::with_capacity(workers);
        for _ in 0..workers {
            let data = Arc::clone(&data);
            let next = Arc::clone(&next);
            let maxima = Arc::clone(&maxima);
            handles.push(std::thread::spawn(move || loop {
                let chunk = next.fetch_add(1, Ordering::Relaxed);
                if chunk >= chunk_count {
                    break;
                }
                let start = chunk * chunk_size;
                let end = (start + chunk_size).min(data.len());
                let maximum = *data[start..end].iter().max().unwrap();
                maxima.lock().unwrap()[chunk] = maximum;
            }));
        }
        for handle in handles {
            handle.join().unwrap();
        }
        let result = maxima.lock().unwrap().clone();
        result
    }
}`,tests:[{args:[[4,1,7,3,9],2],expected:[4,7,9]},{args:[[1,2,3],5],expected:[3]},{args:[[],2],expected:[]},{args:[[5,2],0],expected:[]}]}),s({language:"rust",id:"rsd-18-atomic-meter",title:"Meter with operations",statement:'A meter starts at zero and is stored in an AtomicI32. Apply operations in order: "add N" increases it, "sub N" decreases it, and "reset" returns it to zero. N must be a non-negative integer; ignore negative or malformed amounts. Clamp at zero after every operation using a compare-exchange loop. Return the final value.',difficulty:"Medium",functionName:"meterFinal",params:[{name:"operations",type:"string[]"}],returns:{type:"integer"},tags:["Rust","Atomics","State machine","Parsing"],examples:[{input:'operations = ["add 5", "sub 2", "reset", "add 3"]',output:"3"}],hints:["Split each operation once.","Use load and compare_exchange_weak in a loop; retry when another writer changed the value."],starter:`impl Solution {
    pub fn meter_final(operations: Vec<String>) -> i32 {
        todo!()
    }
}`,solution:String.raw`use std::sync::atomic::{AtomicI32, Ordering};

impl Solution {
    pub fn meter_final(operations: Vec<String>) -> i32 {
        let value = AtomicI32::new(0);
        for operation in operations {
            let mut parts = operation.split_whitespace();
            let kind = parts.next().unwrap_or("");
            let amount = parts.next().and_then(|part| part.parse::<i32>().ok()).unwrap_or(0);
            match kind {
                "add" | "sub" => {
                    let amount = amount.max(0);
                    let delta = if kind == "add" { amount } else { -amount };
                    loop {
                        let current = value.load(Ordering::Relaxed);
                        let next = (current.saturating_add(delta)).max(0);
                        if value.compare_exchange_weak(current, next, Ordering::Relaxed, Ordering::Relaxed).is_ok() {
                            break;
                        }
                    }
                }
                "reset" => value.store(0, Ordering::Relaxed),
                _ => {}
            }
        }
        value.load(Ordering::Relaxed)
    }
}`,tests:[{args:[["add 5","sub 2","reset","add 3"]],expected:3},{args:[["sub 10","add 4"]],expected:4},{args:[[]],expected:0},{args:[["add nope","add 7","reset"]],expected:0},{args:[["add 3","sub -5"]],expected:3}]}),s({language:"rust",id:"rsd-19-async-retry",title:"Retry attempts",statement:"The results list records whether each attempt succeeded. Write an `async fn` that awaits one yield per attempt and returns the number of attempts through the first success. Drive it with a minimal blocking executor whose waker parks and wakes correctly. If every attempt fails, return the length of the list. An empty list returns zero.",difficulty:"Medium",functionName:"retryCount",params:[{name:"results",type:"boolean[]"}],returns:{type:"integer"},tags:["Rust","Async","Future","Waker","Executor"],examples:[{input:"results = [false, false, true]",output:"3"}],hints:["An async fn returns a Future; `.await` yields at each yield point.","The waker should set a flag and notify a Condvar. The executor parks until that flag is set, then polls again."],starter:`impl Solution {
    pub fn retry_count(results: Vec<bool>) -> i32 {
        todo!()
    }
}`,solution:String.raw`use std::future::Future;
use std::pin::Pin;
use std::sync::{Arc, Condvar, Mutex};
use std::task::{Context, Poll, Wake, Waker};

struct YieldOnce(bool);

impl Future for YieldOnce {
    type Output = ();

    fn poll(mut self: Pin<&mut Self>, cx: &mut Context<'_>) -> Poll<()> {
        if self.0 {
            Poll::Ready(())
        } else {
            self.0 = true;
            cx.waker().wake_by_ref();
            Poll::Pending
        }
    }
}

struct Parker {
    ready: Mutex<bool>,
    condvar: Condvar,
}

impl Wake for Parker {
    fn wake(self: Arc<Self>) {
        *self.ready.lock().unwrap() = true;
        self.condvar.notify_one();
    }

    fn wake_by_ref(self: &Arc<Self>) {
        *self.ready.lock().unwrap() = true;
        self.condvar.notify_one();
    }
}

fn block_on<F: Future>(future: F) -> F::Output {
    let parker = Arc::new(Parker { ready: Mutex::new(false), condvar: Condvar::new() });
    let waker = Waker::from(Arc::clone(&parker));
    let mut context = Context::from_waker(&waker);
    let mut future = Box::pin(future);
    loop {
        if let Poll::Ready(value) = future.as_mut().poll(&mut context) {
            return value;
        }
        let mut ready = parker.ready.lock().unwrap();
        while !*ready {
            ready = parker.condvar.wait(ready).unwrap();
        }
        *ready = false;
    }
}

async fn retry_count_async(results: Vec<bool>) -> i32 {
    for (index, success) in results.iter().enumerate() {
        YieldOnce(false).await;
        if *success {
            return index as i32 + 1;
        }
    }
    results.len() as i32
}

impl Solution {
    pub fn retry_count(results: Vec<bool>) -> i32 {
        block_on(retry_count_async(results))
    }
}`,tests:[{args:[[!1,!1,!0]],expected:3},{args:[[!0]],expected:1},{args:[[!1,!1]],expected:2},{args:[[]],expected:0}]}),s({language:"rust",id:"rsd-20-unsafe-slice",title:"Guarded window",statement:"Return the values from start through the requested length, clamped to the bounds of the list. A negative start is treated as zero. A non-positive length or an out-of-range start returns an empty list. Implement the slice with one small unsafe block after the bounds checks, and state the invariant that makes it sound.",difficulty:"Medium",functionName:"readWindow",params:[{name:"values",type:"integer[]"},{name:"start",type:"integer"},{name:"length",type:"integer"}],returns:{type:"integer[]"},tags:["Rust","Unsafe","Slices","Bounds"],examples:[{input:"values = [10, 20, 30, 40], start = 1, length = 2",output:"[20, 30]"}],hints:["Clamp start before converting it to usize.","After proving start < end <= len, ptr.add(start) and from_raw_parts are sound."],starter:`impl Solution {
    pub fn read_window(values: Vec<i32>, start: i32, length: i32) -> Vec<i32> {
        todo!()
    }
}`,solution:String.raw`impl Solution {
    pub fn read_window(values: Vec<i32>, start: i32, length: i32) -> Vec<i32> {
        if length <= 0 || values.is_empty() {
            return Vec::new();
        }
        let start = start.max(0) as usize;
        if start >= values.len() {
            return Vec::new();
        }
        let end = (start + length as usize).min(values.len());
        // The checks above prove start < end <= values.len(), so the pointer
        // range points into the live allocation and is correctly aligned.
        let window = unsafe {
            std::slice::from_raw_parts(values.as_ptr().add(start), end - start)
        };
        window.to_vec()
    }
}`,tests:[{args:[[10,20,30,40],1,2],expected:[20,30]},{args:[[1,2,3],-2,2],expected:[1,2]},{args:[[1,2,3],5,2],expected:[]},{args:[[1,2,3],1,0],expected:[]}]}),s({language:"rust",id:"rsd-s4-channel-pipeline",title:"Partition work across workers",statement:"Assign jobs to workers in round-robin order and return each worker total. Start one thread per worker, give each thread its own mpsc receiver, and send every job through the matching channel. A worker count of zero or less returns an empty list.",difficulty:"Medium",functionName:"partitionWork",params:[{name:"jobs",type:"integer[]"},{name:"workers",type:"integer"}],returns:{type:"integer[]"},tags:["Rust","Channels","Threads","Worker pool"],examples:[{input:"jobs = [1, 2, 3, 4, 5], workers = 2",output:"[9, 6]"}],hints:["Create one mpsc channel per worker and move its receiver into the thread.","Drop every sender before joining, or the workers will wait forever."],starter:`impl Solution {
    pub fn partition_work(jobs: Vec<i32>, workers: i32) -> Vec<i32> {
        todo!()
    }
}`,solution:String.raw`use std::sync::mpsc;

impl Solution {
    pub fn partition_work(jobs: Vec<i32>, workers: i32) -> Vec<i32> {
        if workers <= 0 {
            return Vec::new();
        }
        let count = workers as usize;
        let mut senders = Vec::with_capacity(count);
        let mut handles = Vec::with_capacity(count);
        for _ in 0..count {
            let (sender, receiver) = mpsc::channel::<i32>();
            senders.push(sender);
            handles.push(std::thread::spawn(move || {
                let mut total = 0;
                while let Ok(job) = receiver.recv() {
                    total += job;
                }
                total
            }));
        }
        for (index, job) in jobs.into_iter().enumerate() {
            senders[index % count].send(job).unwrap();
        }
        drop(senders);
        handles.into_iter().map(|handle| handle.join().unwrap()).collect()
    }
}`,tests:[{args:[[1,2,3,4,5],2],expected:[9,6]},{args:[[],3],expected:[0,0,0]},{args:[[7],0],expected:[]},{args:[[4,8,12],3],expected:[4,8,12]}]}),s({language:"rust",id:"rsd-s4-ffi-layout",title:"C layout size",statement:"Given C field types in declaration order, compute the total size of a repr(C) struct. Each field is u8, u16, u32, or u64; unknown types count as u8. Each field starts at the next multiple of its alignment, and the total is rounded up to the largest alignment.",difficulty:"Hard",functionName:"layoutSize",params:[{name:"fields",type:"string[]"}],returns:{type:"integer"},tags:["Rust","FFI","Layout","Alignment"],examples:[{input:'fields = ["u8", "u32", "u8"]',output:"12"}],hints:["Track offset and the maximum alignment separately.","Round the final offset up to the maximum alignment."],starter:`impl Solution {
    pub fn layout_size(fields: Vec<String>) -> i32 {
        todo!()
    }
}`,solution:String.raw`impl Solution {
    pub fn layout_size(fields: Vec<String>) -> i32 {
        fn round_up(value: i32, alignment: i32) -> i32 {
            (value + alignment - 1) / alignment * alignment
        }

        let mut offset = 0;
        let mut max_alignment = 1;
        for field in fields {
            let (size, alignment) = match field.as_str() {
                "u16" => (2, 2),
                "u32" => (4, 4),
                "u64" => (8, 8),
                _ => (1, 1),
            };
            offset = round_up(offset, alignment) + size;
            max_alignment = max_alignment.max(alignment);
        }
        round_up(offset, max_alignment)
    }
}`,tests:[{args:[["u8","u32","u8"]],expected:12},{args:[[]],expected:0},{args:[["u64","u8"]],expected:16},{args:[["u8","u16","u8"]],expected:6}]}),s({language:"rust",id:"rsd-s4-perf-dedup",title:"Dedup without sorting",statement:"Remove duplicates while keeping the first occurrence of each value. The input may be unsorted. Return the values in their original order.",difficulty:"Medium",functionName:"dedupValues",params:[{name:"values",type:"integer[]"}],returns:{type:"integer[]"},tags:["Rust","Performance","HashSet","Ordering"],examples:[{input:"values = [3, 1, 3, 2, 1]",output:"[3, 1, 2]"}],hints:["A HashSet remembers what has been seen.","Push to the result only when insert returns true."],starter:`impl Solution {
    pub fn dedup_values(values: Vec<i32>) -> Vec<i32> {
        todo!()
    }
}`,solution:String.raw`use std::collections::HashSet;

impl Solution {
    pub fn dedup_values(values: Vec<i32>) -> Vec<i32> {
        let mut seen = HashSet::new();
        let mut result = Vec::new();
        for value in values {
            if seen.insert(value) {
                result.push(value);
            }
        }
        result
    }
}`,tests:[{args:[[3,1,3,2,1]],expected:[3,1,2]},{args:[[]],expected:[]},{args:[[5,5,5]],expected:[5]},{args:[[-1,0,-1,2]],expected:[-1,0,2]}]})];var F=[s({language:"rust",id:"rsd-21-macro-assert",title:"Assert positivity with a macro",statement:"Return true when every value is greater than zero. Implement the per-value check with a local `all_positive!` macro that expands to a boolean expression; an empty list is vacuously true.",difficulty:"Medium",functionName:"macroAllPositive",params:[{name:"values",type:"integer[]"}],returns:{type:"boolean"},tags:["Rust","Macros","macro_rules","Boolean"],examples:[{input:"values = [1, 2, 3]",output:"true"},{input:"values = [1, 0]",output:"false"}],constraints:["0 <= values.length <= 10000","-1000000000 <= values[i] <= 1000000000"],hints:["Define the macro outside the impl block, then invoke it inside the loop or closure.","A repetition with `$(&& $value > 0)*` produces a boolean conjunction."],explanation:"The macro turns each expression into a positive-value check joined by `&&`. The iterator short-circuits on the first false value, so the implementation is O(n) time and O(1) extra space.",starter:`macro_rules! all_positive {
    ($($value:expr),*) => {
        todo!()
    };
}

impl Solution {
    pub fn macro_all_positive(values: Vec<i32>) -> bool {
        todo!()
    }
}`,solution:String.raw`macro_rules! all_positive {
    ($($value:expr),*) => {
        true $(&& $value > 0)*
    };
}

impl Solution {
    pub fn macro_all_positive(values: Vec<i32>) -> bool {
        values.iter().all(|value| all_positive!(*value))
    }
}`,tests:[{args:[[1,2,3]],expected:!0},{args:[[]],expected:!0},{args:[[1,0]],expected:!1,hidden:!0},{args:[[-1]],expected:!1,hidden:!0}]}),s({language:"rust",id:"rsd-22-matrix-ops",title:"Add matrices through the Add trait",statement:"Add two rectangular matrices element by element. Return an empty matrix when either input is empty or when the dimensions differ.",difficulty:"Medium",functionName:"addMatrices",params:[{name:"a",type:"integer[][]"},{name:"b",type:"integer[][]"}],returns:{type:"integer[][]"},tags:["Rust","Traits","Operator overloading","Matrices"],examples:[{input:"a = [[1, 2], [3, 4]], b = [[5, 6], [7, 8]]",output:"[[6, 8], [10, 12]]"}],constraints:["0 <= rows, columns <= 200","-1000000 <= value <= 1000000","Both matrices must have the same shape to produce a result."],hints:["Define a Matrix newtype and implement `Add` for it with `type Output = Matrix`.","Check the row count and every row length before doing any arithmetic."],explanation:"The Add implementation owns both matrices, zips their rows, and zips each pair of rows. A shape check at the boundary turns incompatible inputs into an empty result instead of a partial matrix.",starter:`use std::ops::Add;

struct Matrix(Vec<Vec<i32>>);

impl Add for Matrix {
    type Output = Matrix;
    fn add(self, other: Matrix) -> Matrix {
        todo!()
    }
}

impl Solution {
    pub fn add_matrices(a: Vec<Vec<i32>>, b: Vec<Vec<i32>>) -> Vec<Vec<i32>> {
        todo!()
    }
}`,solution:String.raw`use std::ops::Add;

struct Matrix(Vec<Vec<i32>>);

impl Add for Matrix {
    type Output = Matrix;

    fn add(self, other: Matrix) -> Matrix {
        let rows = self.0.into_iter()
            .zip(other.0)
            .map(|(left, right)| {
                left.into_iter()
                    .zip(right)
                    .map(|(a, b)| a + b)
                    .collect()
            })
            .collect();
        Matrix(rows)
    }
}

impl Solution {
    pub fn add_matrices(a: Vec<Vec<i32>>, b: Vec<Vec<i32>>) -> Vec<Vec<i32>> {
        if a.is_empty() || b.is_empty() || a.len() != b.len() {
            return Vec::new();
        }
        let columns = a[0].len();
        if a.iter().any(|row| row.len() != columns) || b.iter().any(|row| row.len() != columns) {
            return Vec::new();
        }
        (Matrix(a) + Matrix(b)).0
    }
}`,tests:[{args:[[[1,2],[3,4]],[[5,6],[7,8]]],expected:[[6,8],[10,12]]},{args:[[],[]],expected:[]},{args:[[[1,2]],[[1,2],[3,4]]],expected:[],hidden:!0},{args:[[[1,2],[3,4]],[[1,2],[3]]],expected:[],hidden:!0}]}),s({language:"rust",id:"rsd-23-typestate-builder",title:"Build a request with a typestate builder",statement:'Combine a host and a path into one URL. Return "invalid" when the host is empty or the path does not start with a slash. Use a typestate builder so build is available only after host has been supplied.',difficulty:"Medium",functionName:"buildRequest",params:[{name:"host",type:"string"},{name:"path",type:"string"}],returns:{type:"string"},tags:["Rust","API design","Typestate","PhantomData"],examples:[{input:'host = "https://api.example", path = "/v1"',output:'"https://api.example/v1"'}],constraints:["0 <= host.length, path.length <= 2000"],hints:["Use separate `NoHost` and `HasHost` marker types with `PhantomData`.","Validate host and path before constructing the builder; typestate controls order, not content."],explanation:"The builder encodes the required order in the type system: only Builder<HasHost> has build. The public function validates the values first, then walks the typed builder path. The marker types are zero-sized.",starter:`use std::marker::PhantomData;

struct NoHost;
struct HasHost;

struct Builder<State> {
    host: Option<String>,
    path: String,
    state: PhantomData<State>,
}

impl Builder<NoHost> {
    fn new(path: &str) -> Self { todo!() }
    fn host(self, host: &str) -> Builder<HasHost> { todo!() }
}

impl Builder<HasHost> {
    fn build(self) -> String { todo!() }
}

impl Solution {
    pub fn build_request(host: String, path: String) -> String {
        todo!()
    }
}`,solution:String.raw`use std::marker::PhantomData;

struct NoHost;
struct HasHost;

struct Builder<State> {
    host: Option<String>,
    path: String,
    state: PhantomData<State>,
}

impl Builder<NoHost> {
    fn new(path: &str) -> Self {
        Self { host: None, path: path.to_string(), state: PhantomData }
    }

    fn host(self, host: &str) -> Builder<HasHost> {
        Builder { host: Some(host.to_string()), path: self.path, state: PhantomData }
    }
}

impl Builder<HasHost> {
    fn build(self) -> String {
        format!("{}{}", self.host.unwrap_or_default(), self.path)
    }
}

impl Solution {
    pub fn build_request(host: String, path: String) -> String {
        if host.is_empty() || !path.starts_with('/') {
            return String::from("invalid");
        }
        Builder::new(&path).host(&host).build()
    }
}`,tests:[{args:["https://api.example","/v1"],expected:"https://api.example/v1"},{args:["","/v1"],expected:"invalid"},{args:["https://api.example","v1"],expected:"invalid",hidden:!0},{args:["https://api.example","/"],expected:"https://api.example/",hidden:!0}]}),s({language:"rust",id:"rsd-24-cache-friendly",title:"Deduplicate a sorted vector in place",statement:"Remove duplicates from a sorted vector using an in-place two-pointer pass. Return the deduplicated vector without allocating a second output vector.",difficulty:"Easy",functionName:"dedupSorted",params:[{name:"values",type:"integer[]"}],returns:{type:"integer[]"},tags:["Rust","Performance","Two pointers","Vec"],examples:[{input:"values = [1, 1, 2, 2, 3]",output:"[1, 2, 3]"}],constraints:["0 <= values.length <= 100000","-1000000000 <= values[i] <= 1000000000","The input is sorted in non-decreasing order."],hints:["Keep a write index for the next unique position.","Compare each read value with the last value already kept, then truncate."],explanation:"The read pointer visits every element once, while the write pointer only advances on a new value. The vector is truncated at the end, so no second allocation is needed. Time is O(n) and extra space is O(1).",starter:`impl Solution {
    pub fn dedup_sorted(values: Vec<i32>) -> Vec<i32> {
        todo!()
    }
}`,solution:String.raw`impl Solution {
    pub fn dedup_sorted(mut values: Vec<i32>) -> Vec<i32> {
        if values.len() < 2 {
            return values;
        }
        let mut write = 1;
        for read in 1..values.len() {
            if values[read] != values[write - 1] {
                values[write] = values[read];
                write += 1;
            }
        }
        values.truncate(write);
        values
    }
}`,tests:[{args:[[1,1,2,2,3]],expected:[1,2,3]},{args:[[]],expected:[]},{args:[[5]],expected:[5],hidden:!0},{args:[[-2,-2,-1]],expected:[-2,-1],hidden:!0}]}),s({language:"rust",id:"rsd-25-tokenize",title:"Tokenize a small expression",statement:'Turn an expression into deterministic token strings. Integers become "num:&lt;value&gt;", identifiers become "id:&lt;text&gt;", and the operators + - * / ( ) are returned as themselves. Whitespace is skipped; any other character becomes "?".',difficulty:"Medium",functionName:"tokenize",params:[{name:"source",type:"string"}],returns:{type:"string[]"},tags:["Rust","Lexer","Parsing","Strings"],examples:[{input:'source = "12 + x"',output:'["num:12", "+", "id:x"]'}],constraints:["0 <= source.length <= 10000"],hints:["Use `chars().peekable()` and consume a whole number or identifier at a time.","A token is emitted only after its full text has been consumed."],explanation:"The lexer scans each character once. Numbers and identifiers consume their full runs, while punctuation is mapped directly. The output is a flat token stream that a later parser can consume without looking at raw characters.",starter:`impl Solution {
    pub fn tokenize(source: String) -> Vec<String> {
        todo!()
    }
}`,solution:String.raw`impl Solution {
    pub fn tokenize(source: String) -> Vec<String> {
        let mut tokens = Vec::new();
        let mut chars = source.chars().peekable();
        while let Some(character) = chars.next() {
            if character.is_whitespace() {
                continue;
            }
            if character.is_ascii_digit() {
                let mut number = String::from(character);
                while chars.peek().is_some_and(|next| next.is_ascii_digit()) {
                    number.push(chars.next().unwrap());
                }
                tokens.push(format!("num:{}", number));
            } else if character.is_alphabetic() || character == '_' {
                let mut name = String::from(character);
                while chars.peek().is_some_and(|next| next.is_alphanumeric() || *next == '_') {
                    name.push(chars.next().unwrap());
                }
                tokens.push(format!("id:{}", name));
            } else if "+-*/()".contains(character) {
                tokens.push(character.to_string());
            } else {
                tokens.push(String::from("?"));
            }
        }
        tokens
    }
}`,tests:[{args:["12 + x"],expected:["num:12","+","id:x"]},{args:["7*8"],expected:["num:7","*","num:8"]},{args:[""],expected:[]},{args:["a_b + 3"],expected:["id:a_b","+","num:3"],hidden:!0}]}),s({language:"rust",id:"rsd-s5-gat-lending",title:"Run lengths through a lending trait",statement:"Return the lengths of consecutive runs in a list. Use a trait with a generic associated type to lend a slice of the input before scanning it.",difficulty:"Medium",functionName:"runLengths",params:[{name:"values",type:"integer[]"}],returns:{type:"integer[]"},tags:["Rust","GATs","Traits","Runs"],examples:[{input:"values = [1, 1, 2, 3, 3, 3]",output:"[2, 1, 3]"}],constraints:["0 <= values.length <= 100000","-1000000000 <= values[i] <= 1000000000"],hints:["A GAT can express `type Item<'a> = &'a [i32]`.","Scan the borrowed slice and start a new run whenever the value changes."],explanation:"The lending trait ties the returned slice to the borrow of the wrapper, so no copy is needed. The scan keeps one current length and pushes it when the next value differs or the slice ends. Time is O(n) and extra space is O(number of runs).",starter:`trait Lender {
    type Item<'a> where Self: 'a;
    fn lend<'a>(&'a self) -> Self::Item<'a>;
}

struct Numbers(Vec<i32>);

impl Lender for Numbers {
    type Item<'a> = &'a [i32];
    fn lend<'a>(&'a self) -> &'a [i32] { todo!() }
}

impl Solution {
    pub fn run_lengths(values: Vec<i32>) -> Vec<i32> {
        todo!()
    }
}`,solution:String.raw`trait Lender {
    type Item<'a> where Self: 'a;
    fn lend<'a>(&'a self) -> Self::Item<'a>;
}

struct Numbers(Vec<i32>);

impl Lender for Numbers {
    type Item<'a> = &'a [i32];
    fn lend<'a>(&'a self) -> &'a [i32] {
        &self.0
    }
}

impl Solution {
    pub fn run_lengths(values: Vec<i32>) -> Vec<i32> {
        let numbers = Numbers(values);
        let values = numbers.lend();
        if values.is_empty() {
            return Vec::new();
        }
        let mut runs = Vec::new();
        let mut length = 1;
        for index in 1..values.len() {
            if values[index] == values[index - 1] {
                length += 1;
            } else {
                runs.push(length);
                length = 1;
            }
        }
        runs.push(length);
        runs
    }
}`,tests:[{args:[[1,1,2,3,3,3]],expected:[2,1,3]},{args:[[]],expected:[]},{args:[[7]],expected:[1],hidden:!0},{args:[[1,2,3]],expected:[1,1,1],hidden:!0}]}),s({language:"rust",id:"rsd-s5-small-vec",title:"Sum a small fixed-capacity buffer",statement:"Copy at most the first four values into a fixed-size array, then return their sum. An empty input returns zero.",difficulty:"Easy",functionName:"smallSum",params:[{name:"values",type:"integer[]"}],returns:{type:"integer"},tags:["Rust","Arrays","Slices","Performance"],examples:[{input:"values = [1, 2, 3, 4, 5]",output:"10"}],constraints:["0 <= values.length <= 10000","-1000000 <= values[i] <= 1000000"],hints:["Create `[0i32; 4]` and copy the prefix with `copy_from_slice`.","The number of copied elements is `values.len().min(4)`."],explanation:"The fixed array avoids a heap allocation for a deliberately small input. `copy_from_slice` copies the prefix in one operation, and the slice sum visits at most four elements. Time is O(1) in the input limit and extra space is O(1).",starter:`impl Solution {
    pub fn small_sum(values: Vec<i32>) -> i32 {
        todo!()
    }
}`,solution:String.raw`impl Solution {
    pub fn small_sum(values: Vec<i32>) -> i32 {
        let mut buffer = [0i32; 4];
        let take = values.len().min(4);
        buffer[..take].copy_from_slice(&values[..take]);
        buffer[..take].iter().sum()
    }
}`,tests:[{args:[[1,2,3,4,5]],expected:10},{args:[[]],expected:0},{args:[[7]],expected:7,hidden:!0},{args:[[-1,-2,-3,-4,-5]],expected:-10,hidden:!0}]}),s({language:"rust",id:"rsd-s5-parser-preview",title:"Evaluate an expression with precedence",statement:"Evaluate an expression made of non-negative integers, +, *, parentheses, and whitespace. Multiplication binds tighter than addition. The input is always a valid expression.",difficulty:"Hard",functionName:"evalExpr",params:[{name:"text",type:"string"}],returns:{type:"integer"},tags:["Rust","Parser","Recursive descent","Precedence"],examples:[{input:'text = "2 + 3 * 4"',output:"14"},{input:'text = "(2 + 3) * 4"',output:"20"}],constraints:["0 <= text.length <= 10000","Every intermediate value fits in i64."],hints:["Write one function for sums and one for products.","A factor is a number or a parenthesised sum; skip whitespace before every token."],explanation:"The parser has one function per precedence level. `expr` sums terms, `term` multiplies factors, and `factor` handles a number or a parenthesised expression. The call stack encodes precedence, so no explicit operator table is needed.",starter:`struct Parser<'a> {
    bytes: &'a [u8],
    position: usize,
}

impl Solution {
    pub fn eval_expr(text: String) -> i32 {
        todo!()
    }
}`,solution:String.raw`struct Parser<'a> {
    bytes: &'a [u8],
    position: usize,
}

impl<'a> Parser<'a> {
    fn skip_space(&mut self) {
        while self.position < self.bytes.len() && self.bytes[self.position].is_ascii_whitespace() {
            self.position += 1;
        }
    }

    fn number(&mut self) -> i64 {
        self.skip_space();
        let start = self.position;
        while self.position < self.bytes.len() && self.bytes[self.position].is_ascii_digit() {
            self.position += 1;
        }
        std::str::from_utf8(&self.bytes[start..self.position])
            .unwrap()
            .parse()
            .unwrap()
    }

    fn factor(&mut self) -> i64 {
        self.skip_space();
        if self.bytes.get(self.position) == Some(&b'(') {
            self.position += 1;
            let value = self.expr();
            self.skip_space();
            if self.bytes.get(self.position) == Some(&b')') {
                self.position += 1;
            }
            return value;
        }
        self.number()
    }

    fn term(&mut self) -> i64 {
        let mut value = self.factor();
        loop {
            self.skip_space();
            match self.bytes.get(self.position) {
                Some(b'*') => {
                    self.position += 1;
                    value *= self.factor();
                }
                _ => return value,
            }
        }
    }

    fn expr(&mut self) -> i64 {
        let mut value = self.term();
        loop {
            self.skip_space();
            match self.bytes.get(self.position) {
                Some(b'+') => {
                    self.position += 1;
                    value += self.term();
                }
                _ => return value,
            }
        }
    }
}

impl Solution {
    pub fn eval_expr(text: String) -> i32 {
        let mut parser = Parser { bytes: text.as_bytes(), position: 0 };
        parser.expr() as i32
    }
}`,tests:[{args:["2 + 3 * 4"],expected:14},{args:["(2 + 3) * 4"],expected:20},{args:[" 7 "],expected:7},{args:["10 + 2 * 3"],expected:16,hidden:!0}]})];var W=[s({language:"rust",id:"rsd-26-parser-expr",title:"Evaluate an arithmetic expression",statement:"Evaluate an integer expression containing +, -, *, /, parentheses, and unary minus. Operators have the usual precedence, division truncates toward zero, and division by zero returns 0. Assume the input is otherwise well formed.",difficulty:"Hard",functionName:"evalExpr",params:[{name:"expression",type:"string"}],returns:{type:"integer"},tags:["Rust","Parser","Recursion","Interpreter"],examples:[{input:'expression = "2 + 3 * 4"',output:"14"}],hints:["Write one function per precedence level: expression, term, factor.","A parenthesized factor calls expression recursively.","Handle unary minus inside factor before reading a number."],constraints:["0 <= expression length <= 1000","The expression is non-empty and otherwise valid","Intermediate and final values fit in an i32"],explanation:"Recursive descent encodes precedence in the call graph. expression handles + and -, term handles * and /, and factor handles numbers, unary minus, and parentheses. The cursor advances monotonically, so the parse is O(n).",starter:`impl Solution {
    pub fn eval_expr(expression: String) -> i32 {
        todo!()
    }
}`,solution:String.raw`struct Parser {
    chars: Vec<char>,
    position: usize,
}

impl Parser {
    fn new(input: &str) -> Self {
        Self { chars: input.chars().collect(), position: 0 }
    }

    fn peek(&self) -> Option<char> {
        self.chars.get(self.position).copied()
    }

    fn skip_spaces(&mut self) {
        while self.peek() == Some(' ') {
            self.position += 1;
        }
    }

    fn expression(&mut self) -> i32 {
        let mut value = self.term();
        loop {
            self.skip_spaces();
            match self.peek() {
                Some('+') => {
                    self.position += 1;
                    value += self.term();
                }
                Some('-') => {
                    self.position += 1;
                    value -= self.term();
                }
                _ => return value,
            }
        }
    }

    fn term(&mut self) -> i32 {
        let mut value = self.factor();
        loop {
            self.skip_spaces();
            match self.peek() {
                Some('*') => {
                    self.position += 1;
                    value *= self.factor();
                }
                Some('/') => {
                    self.position += 1;
                    let divisor = self.factor();
                    value = if divisor == 0 { 0 } else { value / divisor };
                }
                _ => return value,
            }
        }
    }

    fn factor(&mut self) -> i32 {
        self.skip_spaces();
        if self.peek() == Some('-') {
            self.position += 1;
            return -self.factor();
        }
        if self.peek() == Some('(') {
            self.position += 1;
            let value = self.expression();
            self.skip_spaces();
            if self.peek() == Some(')') {
                self.position += 1;
            }
            return value;
        }
        let mut number: i32 = 0;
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
        if found { number } else { 0 }
    }
}

impl Solution {
    pub fn eval_expr(expression: String) -> i32 {
        let mut parser = Parser::new(&expression);
        parser.expression()
    }
}`,tests:[{args:["2 + 3 * 4"],expected:14},{args:["(2 + 3) * 4"],expected:20},{args:["10 / 3"],expected:3},{args:["2 * (3 + 4) - 5"],expected:9},{args:["-(3 + 4)"],expected:-7},{args:["8 / 0"],expected:0}]}),s({language:"rust",id:"rsd-27-diagnostic-span",title:"Map an offset to a diagnostic position",statement:"Given source text and a byte offset, return [line, column] using one-based positions. Clamp an offset past the end to the end of the text. Columns count characters, not bytes, and an offset inside a multi-byte character is clamped back to that character boundary.",difficulty:"Medium",functionName:"lineColumn",params:[{name:"source",type:"string"},{name:"offset",type:"integer"}],returns:{type:"integer[]"},tags:["Rust","Diagnostics","Unicode","Source maps"],examples:[{input:'source = "let x = ;", offset = 8',output:"[1, 9]"}],hints:["Find the last newline before the offset.","Count characters, not bytes, in the line prefix.","Use is_char_boundary to avoid slicing inside a character."],constraints:["0 <= source length <= 10000","0 <= offset <= 100000"],explanation:"The line is one plus the number of newlines before the offset. The column is one plus the number of characters between the start of that line and the offset. Clamping to a character boundary keeps the slice valid for UTF-8.",starter:`impl Solution {
    pub fn line_column(source: String, offset: i32) -> Vec<i32> {
        todo!()
    }
}`,solution:String.raw`impl Solution {
    pub fn line_column(source: String, offset: i32) -> Vec<i32> {
        let mut end = (offset.max(0) as usize).min(source.len());
        while !source.is_char_boundary(end) {
            end -= 1;
        }
        let prefix = &source[..end];
        let line = prefix.matches('\n').count() as i32 + 1;
        let line_start = prefix.rfind('\n').map(|index| index + 1).unwrap_or(0);
        let column = prefix[line_start..].chars().count() as i32 + 1;
        vec![line, column]
    }
}`,tests:[{args:["let x = ;",8],expected:[1,9]},{args:[`a
bb
ccc`,5],expected:[3,1]},{args:["",0],expected:[1,1]},{args:["abc",100],expected:[1,4]},{args:["\xE9",1],expected:[1,1]},{args:["\xE9",2],expected:[1,2]}]}),s({language:"rust",id:"rsd-28-router",title:"Route a tiny HTTP-style request",statement:'Return the response for a request. GET /health returns "200 ok", GET / returns "200 home", an unknown path returns "404 not found", and a non-GET request to a known path returns "405 method not allowed". A non-GET request to an unknown path is also 404.',difficulty:"Medium",functionName:"route",params:[{name:"method",type:"string"},{name:"path",type:"string"}],returns:{type:"string"},tags:["Rust","Service","Routing","Protocol"],examples:[{input:'method = "GET", path = "/health"',output:'"200 ok"'}],hints:["Match on the pair (method, path).","Check whether the path is known before deciding 405 versus 404."],constraints:["method and path are non-empty","Comparisons are case-sensitive"],explanation:"The router is a pure function. It first classifies the path, then checks the method, so a known path with the wrong method is a 405 while an unknown path is always a 404.",starter:`impl Solution {
    pub fn route(method: String, path: String) -> String {
        todo!()
    }
}`,solution:String.raw`impl Solution {
    pub fn route(method: String, path: String) -> String {
        let known = path == "/" || path == "/health";
        if !known {
            return String::from("404 not found");
        }
        if method != "GET" {
            return String::from("405 method not allowed");
        }
        match path.as_str() {
            "/health" => String::from("200 ok"),
            "/" => String::from("200 home"),
            _ => String::from("404 not found"),
        }
    }
}`,tests:[{args:["GET","/health"],expected:"200 ok"},{args:["GET","/"],expected:"200 home"},{args:["POST","/health"],expected:"405 method not allowed"},{args:["GET","/missing"],expected:"404 not found"},{args:["POST","/missing"],expected:"404 not found"}]}),s({language:"rust",id:"rsd-29-rate-limit",title:"Rolling-window rate limit",statement:"A limiter allows at most capacity requests in any window of window seconds, inclusive of both ends. Given sorted arrival timestamps, return how many requests are allowed. A request is allowed when fewer than capacity accepted requests fall inside its window.",difficulty:"Hard",functionName:"allowedCount",params:[{name:"capacity",type:"integer"},{name:"window",type:"integer"},{name:"arrivals",type:"integer[]"}],returns:{type:"integer"},tags:["Rust","Rate limits","VecDeque","Sliding window"],examples:[{input:"capacity = 2, window = 3, arrivals = [0, 1, 2, 3]",output:"2"}],hints:["Keep the timestamps of allowed requests in a VecDeque.","Remove timestamps outside the window before checking the capacity.","Timestamps are sorted, so the queue is ordered."],constraints:["0 <= capacity <= 100000","1 <= window <= 100000","0 <= arrivals.length <= 100000","arrivals is sorted in non-decreasing order"],explanation:"The queue holds only accepted timestamps. Before each arrival, discard accepted requests older than t - window; if the remaining count is below capacity, accept and push. Each arrival is pushed and popped at most once, so the total cost is O(n).",starter:`impl Solution {
    pub fn allowed_count(capacity: i32, window: i32, arrivals: Vec<i32>) -> i32 {
        todo!()
    }
}`,solution:String.raw`use std::collections::VecDeque;

impl Solution {
    pub fn allowed_count(capacity: i32, window: i32, arrivals: Vec<i32>) -> i32 {
        if capacity <= 0 {
            return 0;
        }
        let capacity = capacity as usize;
        let window = window.max(1);
        let mut accepted: VecDeque<i32> = VecDeque::new();
        let mut allowed = 0;
        for time in arrivals {
            while let Some(front) = accepted.front().copied() {
                if front < time.saturating_sub(window) {
                    accepted.pop_front();
                } else {
                    break;
                }
            }
            if accepted.len() < capacity {
                accepted.push_back(time);
                allowed += 1;
            }
        }
        allowed
    }
}`,tests:[{args:[2,3,[0,1,2,3]],expected:2},{args:[3,2,[0,0,1,2]],expected:3},{args:[2,3,[]],expected:0},{args:[0,5,[1,2,3]],expected:0},{args:[1,1,[1,2,3]],expected:2},{args:[2,2,[5,6,7,8]],expected:3}]}),s({language:"rust",id:"rsd-30-cli-flags",title:"Implement the expression CLI contract",statement:'Run the expression command-line contract and return [stdout, stderr, exit_code] as three strings. `--help` prints "usage: expr [--json] &lt;expression&gt;" to stdout and exits 0; `--version` prints "expr 1.0.0" to stdout and exits 0. `--json` changes a successful result to {"value":N}. An unknown option, a missing expression, or more than one expression writes an error to stderr and exits 2. An expression parse error writes "error: parse error at column C" to stderr and exits 1. A successful expression writes its value to stdout and exits 0.',difficulty:"Hard",functionName:"runCli",params:[{name:"args",type:"string[]"}],returns:{type:"string[]"},tags:["Rust","CLI","Exit codes","Parser","Streams"],examples:[{input:'args = ["--json", "2 + 3 * 4"]',output:'["{\\"value\\":14}\\n", "", "0"]'}],hints:["Check --help and --version before parsing the remaining arguments.","Keep stdout and stderr separate, and return the exit code as a string.","The parser reports the zero-based character position where parsing failed."],constraints:["0 <= args.length <= 1000","Each argument is valid UTF-8","Intermediate values fit in an i32"],explanation:"A CLI is a data contract: arguments become options, the pure evaluator produces a value or a position, and the edge chooses the stream and exit code. Building the whole result as three strings makes the contract testable without spawning a process.",starter:`impl Solution {
    pub fn run_cli(args: Vec<String>) -> Vec<String> {
        todo!()
    }
}`,solution:String.raw`struct Parser {
    chars: Vec<char>,
    position: usize,
}

impl Parser {
    fn new(input: &str) -> Self {
        Self { chars: input.chars().collect(), position: 0 }
    }

    fn peek(&self) -> Option<char> {
        self.chars.get(self.position).copied()
    }

    fn skip_spaces(&mut self) {
        while self.peek().is_some_and(|character| character.is_whitespace()) {
            self.position += 1;
        }
    }

    fn expression(&mut self) -> Result<i32, usize> {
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

    fn term(&mut self) -> Result<i32, usize> {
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
                    value = if divisor == 0 { 0 } else { value / divisor };
                }
                _ => return Ok(value),
            }
        }
    }

    fn factor(&mut self) -> Result<i32, usize> {
        self.skip_spaces();
        match self.peek() {
            Some('-') => {
                self.position += 1;
                Ok(-self.factor()?)
            }
            Some('(') => {
                self.position += 1;
                let value = self.expression()?;
                self.skip_spaces();
                if self.peek() == Some(')') {
                    self.position += 1;
                    Ok(value)
                } else {
                    Err(self.position)
                }
            }
            Some(character) if character.is_ascii_digit() => {
                let mut number: i32 = 0;
                while let Some(character) = self.peek() {
                    if let Some(digit) = character.to_digit(10) {
                        number = number
                            .checked_mul(10)
                            .and_then(|value| value.checked_add(digit as i32))
                            .ok_or(self.position)?;
                        self.position += 1;
                    } else {
                        break;
                    }
                }
                Ok(number)
            }
            _ => Err(self.position),
        }
    }

    fn parse(&mut self) -> Result<i32, usize> {
        let value = self.expression()?;
        self.skip_spaces();
        if self.position == self.chars.len() {
            Ok(value)
        } else {
            Err(self.position)
        }
    }
}

fn run(args: &[String]) -> (String, String, i32) {
    if args.iter().any(|argument| argument == "--help") {
        return (String::from("usage: expr [--json] <expression>\n"), String::new(), 0);
    }
    if args.iter().any(|argument| argument == "--version") {
        return (String::from("expr 1.0.0\n"), String::new(), 0);
    }
    let mut json = false;
    let mut expression: Option<String> = None;
    for argument in args {
        match argument.as_str() {
            "--json" => json = true,
            other if other.starts_with("--") => {
                return (String::new(), format!("error: unknown option {}\n", other), 2);
            }
            other => {
                if expression.is_some() {
                    return (String::new(), String::from("error: expected one expression\n"), 2);
                }
                expression = Some(other.to_string());
            }
        }
    }
    let Some(expression) = expression else {
        return (String::new(), String::from("error: expected an expression\n"), 2);
    };
    match Parser::new(&expression).parse() {
        Ok(value) if json => (format!("{{\"value\":{}}}\n", value), String::new(), 0),
        Ok(value) => (format!("{}\n", value), String::new(), 0),
        Err(column) => (String::new(), format!("error: parse error at column {}\n", column), 1),
    }
}

impl Solution {
    pub fn run_cli(args: Vec<String>) -> Vec<String> {
        let (stdout, stderr, exit_code) = run(&args);
        vec![stdout, stderr, exit_code.to_string()]
    }
}`,tests:[{args:[["2 + 3 * 4"]],expected:[`14
`,"","0"]},{args:[["--json","2 + 3 * 4"]],expected:[`{"value":14}
`,"","0"]},{args:[["--help"]],expected:[`usage: expr [--json] <expression>
`,"","0"]},{args:[["--version"]],expected:[`expr 1.0.0
`,"","0"]},{args:[[]],expected:["",`error: expected an expression
`,"2"]},{args:[["--bogus","1"]],expected:["",`error: unknown option --bogus
`,"2"]},{args:[["1 +"]],expected:["",`error: parse error at column 3
`,"1"]},{args:[["--json"]],expected:["",`error: expected an expression
`,"2"]}]}),s({language:"rust",id:"rsd-s6-interpreter",title:"Evaluate postfix notation",statement:"Evaluate a reverse Polish expression. Tokens are integers or one of + - * /. Division truncates toward zero. Return 0 for an invalid expression, including division by zero or too few operands.",difficulty:"Hard",functionName:"evalPostfix",params:[{name:"tokens",type:"string[]"}],returns:{type:"integer"},tags:["Rust","Interpreter","Stack","Error handling"],examples:[{input:'tokens = ["2", "3", "+", "4", "*"]',output:"20"}],hints:["Push parsed integers onto a Vec<i32>.","For an operator, pop the right operand first.","Check that exactly one value remains at the end."],constraints:["0 <= tokens.length <= 10000","Every intermediate value fits in an i32"],explanation:"Postfix needs no precedence table. Numbers push; operators pop two values and push one. The stack depth is the expression depth, and a final stack with exactly one value proves the expression consumed all operands.",starter:`impl Solution {
    pub fn eval_postfix(tokens: Vec<String>) -> i32 {
        todo!()
    }
}`,solution:String.raw`impl Solution {
    pub fn eval_postfix(tokens: Vec<String>) -> i32 {
        if tokens.is_empty() {
            return 0;
        }
        let mut stack: Vec<i32> = Vec::new();
        for token in tokens {
            match token.as_str() {
                "+" | "-" | "*" | "/" => {
                    let Some(right) = stack.pop() else { return 0; };
                    let Some(left) = stack.pop() else { return 0; };
                    let value = match token.as_str() {
                        "+" => left + right,
                        "-" => left - right,
                        "*" => left * right,
                        _ => {
                            if right == 0 {
                                return 0;
                            }
                            left / right
                        }
                    };
                    stack.push(value);
                }
                _ => match token.parse::<i32>() {
                    Ok(value) => stack.push(value),
                    Err(_) => return 0,
                },
            }
        }
        if stack.len() == 1 { stack[0] } else { 0 }
    }
}`,tests:[{args:[["2","3","+","4","*"]],expected:20},{args:[["4","13","5","/","+"]],expected:6},{args:[["5"]],expected:5},{args:[["1","0","/"]],expected:0},{args:[[]],expected:0},{args:[["2","+"]],expected:0}]}),s({language:"rust",id:"rsd-s6-service-state",title:"Count service responses",statement:'Each request is "METHOD PATH". Count responses as [ok, not_found, method_not_allowed]. GET / and GET /health are ok; a non-GET request to a known path is method_not_allowed; every request to an unknown path is not_found.',difficulty:"Medium",functionName:"routeCounts",params:[{name:"requests",type:"string[]"}],returns:{type:"integer[]"},tags:["Rust","Service","State","Protocol"],examples:[{input:'requests = ["GET /health", "POST /"]',output:"[1, 0, 1]"}],hints:["Split each request once with split_whitespace.","Classify the path before the method.","Keep three counters."],constraints:["0 <= requests.length <= 10000","Each request has exactly two whitespace-separated parts"],explanation:"The protocol is a pure classifier. Path validity is checked first, then method validity, then the route table. Counting is independent of transport, which is what makes the service testable.",starter:`impl Solution {
    pub fn route_counts(requests: Vec<String>) -> Vec<i32> {
        todo!()
    }
}`,solution:String.raw`impl Solution {
    pub fn route_counts(requests: Vec<String>) -> Vec<i32> {
        let mut ok = 0;
        let mut not_found = 0;
        let mut method_not_allowed = 0;
        for request in requests {
            let mut parts = request.split_whitespace();
            let method = parts.next().unwrap_or("");
            let path = parts.next().unwrap_or("");
            let known = path == "/" || path == "/health";
            if !known {
                not_found += 1;
            } else if method != "GET" {
                method_not_allowed += 1;
            } else {
                ok += 1;
            }
        }
        vec![ok, not_found, method_not_allowed]
    }
}`,tests:[{args:[["GET /health","POST /"]],expected:[1,0,1]},{args:[["GET /","GET /health"]],expected:[2,0,0]},{args:[["POST /missing"]],expected:[0,1,0]},{args:[[]],expected:[0,0,0]},{args:[["DELETE /health","GET /missing"]],expected:[0,1,1]}]}),s({language:"rust",id:"rsd-s6-pipeline",title:"Integrated expression service",statement:'Process requests of the form "METHOD /evaluate EXPR" through the shared capstone service. Return "404" for an unknown path, "405" for a non-GET request to /evaluate, "429" after limit evaluations, "200 &lt;value&gt;" for a successful evaluation, or "400 error@&lt;column&gt;" with the zero-based character position where parsing failed. Only a valid GET /evaluate request consumes the limit; limit <= 0 means no request is evaluated. Division by zero evaluates to 0, and intermediate values fit in i32.',difficulty:"Hard",functionName:"runService",params:[{name:"requests",type:"string[]"},{name:"limit",type:"integer"}],returns:{type:"string[]"},tags:["Rust","Service","Interpreter","Diagnostics","Rate limit"],examples:[{input:'requests = ["GET /evaluate 2 + 3 * 4", "POST /evaluate 1 + 1", "GET /missing"], limit = 5',output:'["200 14", "405", "404"]'}],hints:["Classify the path, then the method, then the limit, then parse the expression.","Only a valid GET /evaluate request consumes the limit.","Check that the parser consumed the whole expression; a trailing token is an error at its position."],constraints:["0 <= requests.length <= 10000","Each request has a method, a path, and an optional expression","Expression length <= 1000","Intermediate values fit in an i32"],explanation:"This is the capstone in one function: the router owns path and method classification, the limiter owns admission, the parser owns precedence and positions, the evaluator owns arithmetic, and the formatter owns the response contract. Front-loading 404 and 405 means malformed routes never consume the evaluation budget, which is exactly the layering the service seminar describes.",starter:`impl Solution {
    pub fn run_service(requests: Vec<String>, limit: i32) -> Vec<String> {
        todo!()
    }
}`,solution:String.raw`struct Parser {
    chars: Vec<char>,
    position: usize,
}

impl Parser {
    fn new(input: &str) -> Self {
        Self { chars: input.chars().collect(), position: 0 }
    }

    fn peek(&self) -> Option<char> {
        self.chars.get(self.position).copied()
    }

    fn skip_spaces(&mut self) {
        while self.peek().is_some_and(|character| character.is_whitespace()) {
            self.position += 1;
        }
    }

    fn expression(&mut self) -> Result<i32, usize> {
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

    fn term(&mut self) -> Result<i32, usize> {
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
                    value = if divisor == 0 { 0 } else { value / divisor };
                }
                _ => return Ok(value),
            }
        }
    }

    fn factor(&mut self) -> Result<i32, usize> {
        self.skip_spaces();
        match self.peek() {
            Some('-') => {
                self.position += 1;
                Ok(-self.factor()?)
            }
            Some('(') => {
                self.position += 1;
                let value = self.expression()?;
                self.skip_spaces();
                if self.peek() == Some(')') {
                    self.position += 1;
                    Ok(value)
                } else {
                    Err(self.position)
                }
            }
            Some(character) if character.is_ascii_digit() => {
                let mut number: i32 = 0;
                while let Some(character) = self.peek() {
                    if let Some(digit) = character.to_digit(10) {
                        number = number
                            .checked_mul(10)
                            .and_then(|value| value.checked_add(digit as i32))
                            .ok_or(self.position)?;
                        self.position += 1;
                    } else {
                        break;
                    }
                }
                Ok(number)
            }
            _ => Err(self.position),
        }
    }

    fn parse(&mut self) -> Result<i32, usize> {
        let value = self.expression()?;
        self.skip_spaces();
        if self.position == self.chars.len() {
            Ok(value)
        } else {
            Err(self.position)
        }
    }
}

impl Solution {
    pub fn run_service(requests: Vec<String>, limit: i32) -> Vec<String> {
        let capacity = limit.max(0) as usize;
        let mut evaluated = 0;
        let mut output = Vec::with_capacity(requests.len());
        for request in requests {
            let mut parts = request.splitn(3, ' ');
            let method = parts.next().unwrap_or("");
            let path = parts.next().unwrap_or("");
            let expression = parts.next().unwrap_or("");
            if path != "/evaluate" {
                output.push("404".to_string());
                continue;
            }
            if method != "GET" {
                output.push("405".to_string());
                continue;
            }
            if evaluated >= capacity {
                output.push("429".to_string());
                continue;
            }
            evaluated += 1;
            let mut parser = Parser::new(expression);
            match parser.parse() {
                Ok(value) => output.push(format!("200 {value}")),
                Err(column) => output.push(format!("400 error@{column}")),
            }
        }
        output
    }
}
`,tests:[{args:[["GET /evaluate 2 + 3 * 4","POST /evaluate 1 + 1","GET /missing"],5],expected:["200 14","405","404"]},{args:[["GET /evaluate 1 +","GET /evaluate 9 / 0"],5],expected:["400 error@3","200 0"]},{args:[["GET /evaluate 1 + 1","GET /evaluate 2 + 2","GET /evaluate 3 + 3"],2],expected:["200 2","200 4","429"]},{args:[["GET /missing","GET /evaluate 1 + 1"],1],expected:["404","200 2"]},{args:[["GET /evaluate (1 + 2","GET /evaluate 4 @ 5"],5],expected:["400 error@6","400 error@2"]},{args:[["GET /evaluate 1 + 1"],0],expected:["429"]},{args:[[],5],expected:[]}]})];var w=[...I,...E,...q,...M,...P,...O],x=[...z,...B,...V,...D,...F,...W],j=new Set(w.map(r=>r.id)),_=new Set(x.map(r=>r.id)),L=new Map(w.map(r=>[r.id,r]));if(j.size!==w.length)throw new Error("Rust: The Deep Path has duplicate tutorial ids.");if(_.size!==x.length)throw new Error("Rust: The Deep Path has duplicate problem ids.");if(w.length!==30)throw new Error("Rust: The Deep Path needs exactly 30 seminars.");if(x.length!==48)throw new Error("Rust: The Deep Path needs exactly 48 problems.");for(let r of w)if(!_.has(r.problem))throw new Error(`Rust: The Deep Path tutorial ${r.id} links missing problem ${r.problem}.`);var N=[{title:"Stage 1 \xB7 The machine and the model",summary:"Cargo, values, functions, control flow, ownership, borrowing, structs, enums, and patterns. Five deep seminars that make the compiler\u2019s questions predictable.",tutorials:["rsd-01-cargo","rsd-02-values","rsd-03-ownership","rsd-04-borrowing","rsd-05-shapes"],problems:["rsd-01-cargo-pipeline","rsd-02-integer-bounds","rsd-03-move-ledger","rsd-04-borrow-window","rsd-05-shape-registry","rsd-s1-token-budget","rsd-s1-slice-rotate","rsd-s1-enum-command"]},{title:"Stage 2 \xB7 Data and abstraction",summary:"Collections, iterators, closures, generics, and traits. Learn to shape data first, then choose the abstraction that makes the shape obvious.",tutorials:["rsd-06-collections","rsd-07-iterators","rsd-08-closures","rsd-09-generics","rsd-10-traits"],problems:["rsd-06-word-index","rsd-07-run-length","rsd-08-compose-pipeline","rsd-09-generic-median","rsd-10-trait-budget","rsd-s2-matrix-sums","rsd-s2-closure-cache","rsd-s2-dyn-registry"]},{title:"Stage 3 \xB7 Errors, ownership, architecture",summary:"Lifetimes, error design, smart pointers, modules, workspaces, and testing. The seminar where a program becomes a maintainable system.",tutorials:["rsd-11-lifetimes","rsd-12-errors","rsd-13-smart-pointers","rsd-14-modules","rsd-15-testing"],problems:["rsd-11-borrowed-split","rsd-12-config-errors","rsd-13-rc-tree","rsd-14-feature-api","rsd-15-test-plan","rsd-s3-error-chain","rsd-s3-shared-cache","rsd-s3-doc-example"]},{title:"Stage 4 \xB7 Systems and concurrency",summary:"I/O boundaries, threads, shared state, async, unsafe, FFI, and performance. Learn what the machine is doing under the safe abstraction.",tutorials:["rsd-16-io","rsd-17-threads","rsd-18-sync","rsd-19-async","rsd-20-unsafe"],problems:["rsd-16-path-report","rsd-17-thread-chunks","rsd-18-atomic-meter","rsd-19-async-retry","rsd-20-unsafe-slice","rsd-s4-channel-pipeline","rsd-s4-ffi-layout","rsd-s4-perf-dedup"]},{title:"Stage 5 \xB7 Expert Rust",summary:"Macros, advanced traits, typestate APIs, measured performance, and a lexer. The tools that separate code that compiles from code that lasts.",tutorials:["rsd-21-macros","rsd-22-advanced-traits","rsd-23-api-design","rsd-24-performance","rsd-25-lexer"],problems:["rsd-21-macro-assert","rsd-22-matrix-ops","rsd-23-typestate-builder","rsd-24-cache-friendly","rsd-25-tokenize","rsd-s5-gat-lending","rsd-s5-small-vec","rsd-s5-parser-preview"]},{title:"Stage 6 \xB7 Capstones",summary:"One connected expression-service capstone, built across five seminars: an interpreter, a diagnostics renderer, a transport-free service with an async transport sketch, a resilience policy, and a production CLI. The shared crate at examples/rust-deep-capstone carries the runnable version, and the integrated service problem composes the evaluator, diagnostics, and request limit end to end.",tutorials:["rsd-26-interpreter","rsd-27-diagnostics","rsd-28-async-service","rsd-29-resilience","rsd-30-production"],problems:["rsd-26-parser-expr","rsd-27-diagnostic-span","rsd-28-router","rsd-29-rate-limit","rsd-30-cli-flags","rsd-s6-interpreter","rsd-s6-service-state","rsd-s6-pipeline"]}],T=new Set,R=new Set;for(let[r,i]of N.entries()){if(i.tutorials.length!==5)throw new Error(`Rust: The Deep Path stage ${r+1} needs five seminars.`);if(i.problems.length!==8)throw new Error(`Rust: The Deep Path stage ${r+1} needs eight problems.`);if(new Set(i.tutorials).size!==i.tutorials.length)throw new Error(`Rust: The Deep Path stage ${r+1} repeats a seminar.`);if(new Set(i.problems).size!==i.problems.length)throw new Error(`Rust: The Deep Path stage ${r+1} repeats a problem.`);for(let m of i.tutorials){if(!j.has(m))throw new Error(`Rust: The Deep Path stage ${r+1} references missing tutorial ${m}.`);if(T.has(m))throw new Error(`Rust: The Deep Path assigns tutorial ${m} to more than one stage.`);T.add(m)}for(let m of i.problems){if(!_.has(m))throw new Error(`Rust: The Deep Path stage ${r+1} references missing problem ${m}.`);if(R.has(m))throw new Error(`Rust: The Deep Path assigns problem ${m} to more than one stage.`);R.add(m)}let f=i.tutorials.map(m=>L.get(m).problem);if(new Set(f).size!==5)throw new Error(`Rust: The Deep Path stage ${r+1} must have one distinct primary problem per seminar.`);for(let m of f)if(!i.problems.includes(m))throw new Error(`Rust: The Deep Path stage ${r+1} omits primary problem ${m}.`);if(i.problems.filter(m=>!f.includes(m)).length!==3)throw new Error(`Rust: The Deep Path stage ${r+1} needs exactly three challenge problems.`)}if(T.size!==w.length)throw new Error("Rust: The Deep Path must assign every seminar to a stage.");if(R.size!==x.length)throw new Error("Rust: The Deep Path must assign every problem to a stage.");var Ie=A({id:"rust-deep-path",title:"Rust: The Deep Path",description:"A 30-seminar Rust course for people who want the language, not a tour: 57 hours of ownership, borrowing, abstraction, errors, concurrency, unsafe code, macros, parsers, services, and production engineering, with 48 graded problems, a Book Lab and compiler-error study in every seminar, and six capstone stages.",problems:x,tutorials:w,paths:[{id:"rust-deep",title:"Rust: The Deep Path",summary:"Thirty deep seminars from the first cargo command to a production-shaped interpreter and async service. Every seminar pairs a precise mental model with a runnable lab, a compiler error to read, free-recall practice, and a graded problem; every stage adds three challenge problems.",language:"rust",level:"beginner",catalog:!0,stages:N}]});export{Ie as a};
