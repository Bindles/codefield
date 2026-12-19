import{g as b}from"./route-chunk-E6BRWUD7.js";import{b as I}from"./route-chunk-UFNJ6HEC.js";var e=n=>({type:"prose",text:n}),t=(n,r="",s={})=>({type:"code",language:"rust",code:n,caption:r,...s}),d=(n,r="")=>t(n,r,{runnable:!1,label:"Does not compile"}),u=(n,r,s="tip")=>({type:"callout",title:n,text:r,tone:s}),a=(n,r,s,c)=>({type:"quiz",question:n,options:r,answer:s,explain:c}),h=(n,r,s="Say the rule in one sentence, then trace one tiny example by hand before revealing the answer.")=>({type:"retrieval",prompt:n,answer:r,hint:s});function T(n,r=200){let s=String(n||"").trim().split(/\s+/).filter(Boolean),c=[],o="";for(let g of s)o?o.length+1+g.length<=r?o+=" "+g:(c.push(o),o=g):o=g;return o&&c.push(o),c.flatMap(g=>g.length<=r?[g]:g.match(new RegExp(`.{1,${r}}`,"g"))||[])}var C=n=>String(n).replace(/[&<>]/g,r=>({"&":"&amp;","<":"&lt;",">":"&gt;"})[r]),F=n=>C(n).replace(/`([^`]+)`/g,"<code>$1</code>"),p=(n,r="Practice ladder")=>({type:"callout",tone:"note",title:r,html:"<ol>"+n.map(s=>`<li>${F(s)}</li>`).join("")+"</ol>"}),_=(n,r="Studio session")=>({type:"callout",tone:"note",title:r,html:"<ol>"+n.map(s=>`<li>${C(s)}</li>`).join("")+"</ol>"}),f=(n,r="")=>({type:"callout",tone:"note",title:"Book map",text:`Covers The Rust Programming Language, ${n}.${r?" "+r:""} The explanations and exercises here are original; the Book and the standard library documentation remain the authority.`});function w(n){if(typeof n!="string"||!n.includes("\\n"))return n;let r="",s=!1,c=!1;for(let o=0;o<n.length;o+=1){let g=n[o];g==='"'&&!c&&(s=!s);let y=n[o-1]==="'"&&n[o+2]==="'";if(!s&&!y&&g==="\\"&&n[o+1]==="n"){r+=`
`,o+=1,c=!1;continue}r+=g,c=g==="\\"&&!c}return r}var i=(n,r,s,c,o,g,y,v={})=>({type:"lab",title:n,task:r,language:"rust",starter:w(s),expected:w(v.expected??c),match:v.match||"exact",hints:o,solution:w(g),loot:y}),m=(n,r,s,c,o)=>({language:"rust",prompt:n,starter:w(r),expect:typeof s=="string"?{kind:"output",value:w(s)}:s,hints:c,solution:w(o)}),O=(n,r,s,c,o)=>({language:"rust",prompt:n,starter:w(r),expect:{kind:"contains",values:[s]},hints:c,solution:w(o)});var D=[{id:"rlm-01-first-contact",title:"Mission 01 \xB7 First contact with a strict compiler",summary:"Meet the compiler as a collaborator: bindings, inference, mutability, shadowing, and the difference between a value that cannot change and a name that can point at a new value.",level:"beginner",minutes:45,language:"rust",tags:["Rust","Bindings","Mutability","Shadowing","Diagnostics"],objectives:["Create, annotate, and initialize a binding, and read the first compiler error when one is missing.","Choose `mut` or shadowing deliberately instead of treating either as a workaround.","Explain why Rust rejects a read before initialization and what that rule prevents."],sections:[e("Rustlings begins with small broken programs, and that is a useful place to begin because the compiler is the most patient teacher in the language. A binding is a promise that a name refers to a value of a particular type. `let x = 5;` creates the name, the value, and the inferred type in one line. The compiler checks the promise at every later use, so a mistake becomes a source location and an error code rather than a wrong answer at runtime."),e("Immutability is the default because most values in a correct program are written once and read many times. `let mut total = 0;` opts into mutation for one binding, not for the value\u2019s type. It is a local permission: passing `total` to another function does not grant that function permission to mutate the caller\u2019s binding. Shadowing is different again. A second `let x = ...` creates a new binding and may change its type; the old binding is simply hidden for the rest of the scope."),t(String.raw`fn main() {
    let count: u32 = 7;
    let mut total = 0;
    total += count;
    let total = total.to_string();
    println!("{total}");
}`,"The mutable binding accumulates an integer, then a new binding shadows it with an owned String. The second `let` does not mutate the first value; it replaces which name the rest of the scope sees."),e("The compiler rejects reads before initialization because an uninitialized value has no meaningful bit pattern to give you. This is not a restriction invented to be difficult: it eliminates a whole class of bugs that would otherwise depend on stack contents or allocation order. When a program says `let x;` and then uses `x`, the fix is not to silence the warning; it is to show the compiler which value should occupy that place and why."),t(String.raw`fn main() {
    let label: &str;
    let score = 91;
    if score >= 90 {
        label = "excellent";
    } else {
        label = "keep going";
    }
    println!("{label}");
}`,"Definite assignment is path-sensitive: both branches assign label, so the println is safe. Assign only one branch and the compiler will point at the missing path."),e("A type annotation is not a decoration. It tells the compiler what set of values the name may contain and gives inference a boundary to work from. `let x = 300` is inferred as an integer, but `let x: u8 = 300` fails because 300 cannot inhabit `u8`; `let x: u8 = 300u16 as u8` compiles because the cast explicitly requests truncation. Prefer the annotation that states the domain, then use an explicit checked conversion when the source may not fit."),d(String.raw`fn main() {
    let x: i32;
    println!("{x}");
}`,"E0381: used binding `x` is possibly-uninitialized. An annotation promises a type; it does not supply a value."),u("Under the hood: names are places, not boxes","A binding names a place in memory. `let x = 5` initializes that place; `x = 6` writes through a mutable place; `let x = 6` creates a different place. The compiler tracks whether each place is initialized on every path. In optimized code the place may live in a register, disappear entirely, or be shared with another value, but the source-level guarantee remains: you cannot read a place before it has a value.","note"),p(["Create an immutable binding and try to reassign it; read the E0384 help line, then add `mut` and run it again.","Shadow a `&str` binding with its parsed integer value and print both conceptual stages.","Declare a binding without a value, assign it in an `if`/`else`, and then print it.","Change a `u8` annotation to `u16` and explain which values became legal."]),i("Lab \xB7 Make the binding exist","Add the missing keyword so the program prints `x = 5`. Do not change the print.",String.raw`// Add the missing keyword.
x = 5;
println!("x = {x}");`,"x = 5",["Rust needs a keyword before a new binding.","The keyword is `let`."],String.raw`let x = 5;
println!("x = {x}");`,"A binding must be introduced before it can be used; the compiler will not infer a declaration from an assignment."),i("Lab \xB7 Shadow with a different type","Shadow `answer` with its parsed integer value, then print `answer + 1`. The result is 42.",String.raw`let answer = "41";
// Shadow answer with an integer here.
println!("{}", answer + 1);`,"42",["`str::parse::<i32>()` returns a Result.","A new `let answer: i32 = ...` may reuse the same name."],String.raw`let answer = "41";
let answer: i32 = answer.parse().unwrap();
println!("{}", answer + 1);`,"Shadowing can change the type of a name without mutating the original value; the old binding remains hidden, not destroyed."),a("Which statement creates a new binding rather than changing the existing one?",["x = 6;","let x = 6;","x += 1;","mut x = 6;"],1,"A second `let` introduces a new binding; assignment changes an existing mutable binding."),a("What does `let x: u8 = 300;` do?",["Wraps 300 to 44","Compiles because u8 is inferred","Fails because 300 cannot inhabit u8","Creates an i32"],2,"The annotation sets the type and const evaluation rejects a value outside that type\u2019s range."),h("Explain the difference between `mut` and shadowing, and give one case where shadowing is clearer than mutation.","`mut` permits new values to be written into the same binding and keeps one type; shadowing creates a new binding that may have a different type and leaves the old binding inaccessible for the rest of the scope. Shadowing is clearer when a value is transformed into a different representation, such as parsing a `&str` into an integer: the name should keep its meaning while its type changes.","Think about whether you need a new place or merely a new value in the old place."),_(["Minutes 0-10: run the binding and shadowing examples; change one annotation and predict the error before compiling.","Minutes 10-20: reproduce E0381 with an uninitialized binding, then repair it on both branches of an if.","Minutes 20-30: complete both labs without looking at the solutions.","Minutes 30-40: solve `rlb-greet`; decide where trimming belongs and whether the function needs ownership.","Minutes 40-45: answer the retrieval prompt aloud and write one sentence about what the compiler proved."]),f("chapter 3.1","Section 3.1 covers variables, mutability, shadowing, and the distinction between constants and bindings.")],checkpoint:m("Make `total` equal 5 and print `total + 6`. The expected output is 11.",String.raw`let total = 5;
println!("{}", total + 5);`,"11",["The binding already has the right value.","Change the expression in the print, not the binding."],String.raw`let total = 5;
println!("{}", total + 6);`),problem:"rlb-greet"},{id:"rlm-02-functions-flow",title:"Mission 02 \xB7 Functions, expressions, and decisions",summary:"Read a signature as a contract, use the final expression as the return value, and build conditional logic that produces a value instead of scattering mutable state.",level:"beginner",minutes:45,language:"rust",tags:["Rust","Functions","Expressions","If","Types"],objectives:["Write a function whose signature and tail expression agree, and recognize a semicolon that changes the return type.","Use `if` as an expression with branches that have compatible types.","Explain why an early return and a match arm can both satisfy a function contract."],sections:[e("A function signature is a small specification. `fn double(value: i32) -> i32` says that every call supplies one `i32` and receives one `i32`; the body must satisfy that promise on every path that returns. Rust is expression-oriented, so the usual way to satisfy it is to leave the final expression without a semicolon. The semicolon is not cosmetic: it turns the expression into a statement whose value is `()`, and a function that promised `i32` cannot return unit."),e("Parameters are patterns, not declarations copied from another language. A parameter can destructure a tuple, ignore a value with `_`, or take a reference. The receiver is not special in a free function; what matters is ownership. A function taking `String` consumes the caller\u2019s value, a function taking `&str` borrows it, and a function returning `String` creates or transfers an owned value. The signature should tell the caller what happens without requiring them to read the body."),t(String.raw`fn label(score: u32) -> &'static str {
    if score >= 90 {
        "excellent"
    } else if score >= 70 {
        "solid"
    } else {
        "keep going"
    }
}

fn main() {
    for score in [95, 80, 40] {
        println!("{score}: {}", label(score));
    }
}`,"The if/else chain is the function\u2019s tail expression. Every branch produces a &str with the same lifetime, so the function has one return type and no mutable accumulator."),e("Conditional expressions are useful because they compose. A `let` can bind the result of an `if`, a function can return it, and a `match` can choose among values rather than only among statements. The branches must agree on a type: one branch producing an integer and another producing a string is a type error even if both branches print something. When branches need to do work before producing a value, a block expression can contain statements and end with the value."),t(String.raw`fn shipping(weight: u32, express: bool) -> u32 {
    let base = if weight <= 1 { 5 } else { 5 + (weight - 1) * 2 };
    if express { base + 10 } else { base }
}

fn main() {
    println!("{}", shipping(1, false));
    println!("{}", shipping(4, true));
}`,"Each if is an expression used as a value. The second one is the function tail, so no temporary mutable variable is needed."),e("`return` is still useful for leaving early, especially when a guard rejects an invalid input before the main computation. It returns from the function immediately and has the never type `!`, which can coerce to whatever the function promises. The important habit is to keep the happy path visible: guard clauses at the top, then one clear final expression. A function that mixes early returns, a mutable accumulator, and a tail expression is harder to verify than one whose control flow has a single shape."),d(String.raw`fn double(value: i32) -> i32 {
    value * 2;
}

fn main() {
    println!("{}", double(4));
}`,"E0308: mismatched types. The function promises i32, but the semicolon makes the body produce (). Remove the semicolon or write `return value * 2;`."),u("From another language: statements versus expressions","In Python, `if` is a statement and a conditional expression uses a different syntax. In JavaScript, functions usually return explicitly and a missing return gives `undefined`; in Rust a missing tail expression gives `()`, which is a concrete type and a compile error when another type was promised. This is why Rust code often looks like a chain of expressions: the language is making the data flow visible instead of relying on an implicit return slot.","note"),p(["Write a function with an explicit `return` and an equivalent version with a tail expression. Compare the signatures.","Remove a semicolon from a function tail, predict the error, then restore it.","Write an if/else that binds to a `let`, then rewrite it as a match.","Add a guard clause that returns early for zero and keep the normal path unindented."]),i("Lab \xB7 Return the tail","Remove the one character that prevents `double(6)` from returning 12.",String.raw`fn double(value: i32) -> i32 {
    value * 2;
}
println!("{}", double(6));`,"12",["The function promises an i32.","A semicolon at the end of the body discards the expression\u2019s value."],String.raw`fn double(value: i32) -> i32 {
    value * 2
}
println!("{}", double(6));`,"The tail expression is the return value. A semicolon turns the value into `()` and changes the contract."),i("Lab \xB7 Fix the grade band","`band(85)` should return `B`, but the branch currently returns `C`. Change only the comparison or the branch value.",String.raw`fn band(score: i32) -> &'static str {
    if score >= 90 {
        "A"
    } else if score >= 85 {
        "C"
    } else {
        "D"
    }
}
println!("{}", band(85));`,"B",["The second branch is the one used at 85.",'Its value should be `"B"`.'],String.raw`fn band(score: i32) -> &'static str {
    if score >= 90 {
        "A"
    } else if score >= 85 {
        "B"
    } else {
        "D"
    }
}
println!("{}", band(85));`,"A branch value is data, not a label; changing it changes the function\u2019s output without changing the control flow."),a("What is the type of the expression `if ready { 1 } else { 2 }`?",["()","bool","i32","It depends on `ready`"],2,"Both branches produce integers, so the if expression has that integer type."),a("What does a semicolon after a block\u2019s final expression do?",["Returns the expression","Makes the block evaluate to unit","Clones the value","Makes the value public"],1,"The expression becomes a statement, so the block\u2019s value is ()."),h("A function promises `u32` and ends with `total;`. What is wrong, and what are two repairs?","The semicolon makes the tail expression a statement, so the body returns `()`. Remove the semicolon to leave `total` as the tail expression, or write `return total;` to return explicitly. Both make the body\u2019s value match the promised `u32`.","Ask what type the last expression has before and after the semicolon."),_(["Minutes 0-10: run both function examples; rewrite each condition without changing its output.","Minutes 10-20: create a function with a guard clause and one with a tail expression; compare their shapes.","Minutes 20-30: complete the two labs and explain why each starter fails or lies.","Minutes 30-40: solve `rlb-clamp`; decide whether to use branches or `max`/`min` and justify the choice.","Minutes 40-45: answer the retrieval prompt and name one place where an early return improves readability."]),f("chapter 3.3 and 3.5","Section 3.3 covers functions and expressions; 3.5 covers if expressions and loops.")],checkpoint:m("Make `triple(3)` print 9. The starter currently returns unit.",String.raw`fn triple(value: i32) -> i32 {
    value * 3;
}
println!("{}", triple(3));`,"9",["The semicolon discards the value.","Remove it so the multiplication is the function\u2019s tail expression."],String.raw`fn triple(value: i32) -> i32 {
    value * 3
}
println!("{}", triple(3));`),problem:"rlb-clamp"},{id:"rlm-03-types-vectors",title:"Mission 03 \xB7 Types, tuples, and vectors",summary:"Choose representations from the domain, read tuple and array shapes, and use Vec mutation and iteration without losing track of ownership.",level:"beginner",minutes:50,language:"rust",tags:["Rust","Types","Tuples","Arrays","Vectors"],objectives:["Choose integer widths and compound types from the values the program must represent.","Index and destructure tuples and arrays, and explain which operations can fail.","Build a vector incrementally and iterate it by value, reference, or mutable reference."],sections:[e("A type is a claim about which values are legal and which operations make sense. Rust asks for that claim at boundaries and infers it locally. `i32` is a sensible default for a small score, but a port number belongs in `u16`, an index belongs in `usize`, and a count that must never be negative belongs in an unsigned type. The goal is not to memorize widths; it is to make the domain visible in the signature so the compiler can reject values that do not belong."),e("Tuples group a fixed number of values that may have different types. Arrays group a fixed number of values of one type; the length is part of the type. Both are values, not references, and both can be destructured with a pattern. Tuple fields are reached with `.0`, array elements with `[index]`. Indexing an array panics if the index is out of bounds, while `.get(index)` returns an `Option` and lets the caller decide what absence means."),t(String.raw`fn main() {
    let point = (3, 4);
    let (x, y) = point;
    let readings = [10, 20, 30];
    let second = readings[1];
    let missing = readings.get(9);
    println!("{x} {y} {second} {missing:?}");
}`,"The tuple mixes types and is destructured; the array has one element type and a fixed length. `get` makes the out-of-range case explicit instead of panicking."),e("A vector is the growable collection. `Vec::new()` creates an empty one; `vec![1, 2, 3]` creates one with a known length; `with_capacity` reserves space when the final size is known. Pushing may reallocate, which changes where the elements live and invalidates outstanding references. That is why the borrow checker will not let you hold a reference to an element while pushing to the same vector. The rule is not arbitrary bookkeeping: it prevents a dangling pointer."),t(String.raw`fn main() {
    let mut values = Vec::with_capacity(4);
    values.push(2);
    values.push(3);
    values.push(5);
    let total: i32 = values.iter().sum();
    println!("{total}");
    for value in &mut values {
        *value *= 2;
    }
    println!("{values:?}");
}`,"Capacity is a performance hint, not a length. `iter()` borrows each element; `&mut values` yields mutable references and `*value` writes through one."),e("Iteration has three common forms. `for value in values` consumes the vector and yields owned elements. `for value in &values` borrows and yields `&T`. `for value in &mut values` borrows mutably and yields `&mut T`. Choose the least powerful form that does the job: if you only read, borrow; if you need to replace every element, borrow mutably; consume only when the collection itself is no longer needed. This one decision explains many borrow-checker errors that look mysterious at first."),d(String.raw`fn main() {
    let values = vec![1, 2, 3];
    let first = &values[0];
    values.push(4);
    println!("{first}");
}`,"E0502: cannot borrow `values` as mutable because it is also borrowed as immutable. The push may reallocate, so `first` could point at freed memory."),u("Under the hood: three words and a heap buffer","A `Vec<T>` is typically a pointer, a length, and a capacity. The elements live in a heap allocation; `len` is how many are initialized and `capacity` is how many fit before reallocation. Growing may allocate a larger buffer, copy or move the elements, and free the old one. A tuple or array is stored inline where it is declared. These facts explain why pushing can invalidate references and why `with_capacity` can reduce allocations without changing semantics.","note"),p(["Create a tuple with a string and two integers, destructure it, and print each part.","Index an array out of bounds, read the panic, then replace it with `.get()` and handle `None`.","Build a vector with `with_capacity`, push five values, and print `len()` and `capacity()`.","Iterate one vector three ways: by value, by reference, and by mutable reference."]),i("Lab \xB7 Print the whole tuple","Print both fields of `pair` separated by one space. The expected output is `3 4`.",String.raw`let pair = (3, 4);
println!("{}", pair.0);`,"3 4",["A tuple field is reached with `.0` and `.1`.","Use one println with two placeholders."],String.raw`let pair = (3, 4);
println!("{} {}", pair.0, pair.1);`,"A tuple\u2019s shape is part of its type; both fields exist independently and can be printed in one expression."),i("Lab \xB7 Sum the vector","Add every value in `values` and print the total. The expected output is 10.",String.raw`let values = vec![2, 3, 5];
let total = 0;
println!("{total}");`,"10",["The accumulator must change.","`iter().sum::<i32>()` or a mutable loop both work."],String.raw`let values = vec![2, 3, 5];
let total: i32 = values.iter().sum();
println!("{total}");`,"Summing with an iterator states the reduction directly; a mutable loop is equivalent but exposes the accumulator."),a("Which type is the best fit for a collection index?",["i8","u16","usize","f64"],2,"usize has the target\u2019s pointer width and is the type used by indexing and lengths."),a("What does `Vec::with_capacity(10)` guarantee?",["The vector has 10 elements","The vector can hold at least 10 without reallocating","The vector is immutable","The vector is sorted"],1,"Capacity is allocated space, not initialized length; length starts at zero unless elements are added."),h("Explain why holding `&values[0]` across `values.push(4)` is rejected, and what you can do instead.","The push may reallocate the vector\u2019s buffer, move the elements, and free the old allocation, leaving the reference dangling. The borrow checker rejects the mutation while a shared reference is live. Read or copy the value before the push, end the borrow\u2019s last use before mutating, or use an index instead of a long-lived reference.","Draw the vector\u2019s pointer, length, and capacity; then draw what reallocation does to the pointer."),_(["Minutes 0-10: run the tuple/array example; change one array length and read the type error.","Minutes 10-20: build a vector with capacity, push values, and observe len versus capacity.","Minutes 20-35: complete both labs; then rewrite the sum using a `for` loop and compare.","Minutes 35-45: solve `rlb-running-total`; reserve capacity and keep one accumulator.","Minutes 45-50: answer the retrieval prompt and explain why indexing can panic while `get` cannot."]),f("chapters 3.2 and 8.1","Section 3.2 covers scalar and compound types; 8.1 covers vectors, updating, and iteration.")],checkpoint:m("Print the sum of all three array values. The expected output is 6.",String.raw`let values = [1, 2, 3];
println!("{}", values[0] + values[1]);`,"6",["Add the third element or use an iterator.","`values.iter().sum::<i32>()` avoids index arithmetic."],String.raw`let values = [1, 2, 3];
println!("{}", values.iter().sum::<i32>());`),problem:"rlb-running-total"},{id:"rlm-04-ownership",title:"Mission 04 \xB7 Ownership is a resource plan",summary:"Follow a heap allocation from owner to drop, choose borrowing over cloning, and make mutation visible in the type of a reference.",level:"beginner",minutes:55,language:"rust",tags:["Rust","Ownership","Moves","Borrowing","Slices"],objectives:["Explain what a move copies and what it transfers for a String.","Choose `&T`, `&mut T`, or an owned value in a function signature.","Predict when a borrow ends and why a clone is sometimes the honest cost."],sections:[e("Ownership is a resource plan, not a list of prohibitions. A `String` owns a heap buffer; its stack header holds a pointer, a length, and a capacity. Assigning the String to another binding copies that small header and transfers responsibility for the buffer. The source binding becomes invalid, and exactly one owner will eventually free the allocation. A move does not copy the text, and it does not leave two owners. This is how Rust prevents double frees without a garbage collector."),e("Borrowing lets another part of the program use a value without taking responsibility for it. A shared reference `&T` permits many readers; a mutable reference `&mut T` permits exactly one writer and no simultaneous readers. The rule is about aliasing: if a mutable reference is live, the compiler assumes no other reference can observe the value, which lets it optimize and prevents iterator invalidation. A reference\u2019s lifetime is the region in which it may be used, not necessarily the whole block in which it was created."),t(String.raw`fn width(text: &str) -> usize {
    text.len()
}

fn main() {
    let owned = String::from("rust");
    let size = width(&owned);
    println!("{size} {owned}");
}`,"The function borrows a &str, so the caller keeps ownership and can still print the String afterward."),e("A function signature is an ownership decision. Taking `String` consumes the caller\u2019s value; taking `&str` borrows text and accepts a String, a literal, or a slice. Taking `&mut String` allows mutation but still leaves ownership with the caller. Returning `String` creates an owned value; returning `&str` requires a lifetime relationship to an input. When an API forces every caller to clone, the signature is often the real bug, not the callers."),t(String.raw`fn push_word(words: &mut Vec<String>, word: &str) {
    words.push(word.to_string());
}

fn main() {
    let mut words = vec![String::from("rust")];
    push_word(&mut words, "borrow");
    println!("{words:?}");
}`,"The vector is borrowed mutably while the new word is borrowed immutably. The push clones the word because the vector owns its own strings."),e("A slice is a borrowed view into a sequence. `&str` is a view into UTF-8 text; `&[T]` is a view into an array or vector. Slices carry a pointer and a length, so bounds checks still apply. A returned slice cannot outlive the value it points into: if a function returns a slice of a local String, the String is dropped at the end of the function and the slice would dangle. The compiler rejects this rather than letting the program read freed memory."),d(String.raw`fn main() {
    let first = String::from("rust");
    let second = first;
    println!("{first}");
}`,"E0382: borrow of moved value: `first`. The note points at the assignment that moved the String and at the later use that cannot be valid."),u("Under the hood: moves are cheap, clones are not","Moving a String copies its header, not its heap buffer; the optimizer can often remove even that copy. Cloning a String allocates a new buffer and copies every byte, so its cost is proportional to the text length. A `Copy` type such as `i32` is duplicated bit-for-bit and both bindings remain usable. `Rc<T>` and `Arc<T>` are deliberate shared-ownership opt-ins with reference counting; they are not the default because the count is runtime work.","note"),p(["Move a String into a function that returns it, then print the returned value.","Change a function parameter from `&str` to `String`, call it with a String, and explain what the caller loses.","Create a mutable vector, borrow it in a function, mutate through the borrow, and read it afterward.","Clone a String, mutate the clone, and prove the original is unchanged."]),i("Lab \xB7 Print what still owns the text","Fix the program so it prints the length 4 without cloning. The String was moved into `second`.",String.raw`let first = String::from("rust");
let second = first;
println!("{}", first.len());`,"4",["After the move, `first` is no longer a valid owner.","The length is available through `second`."],String.raw`let first = String::from("rust");
let second = first;
println!("{}", second.len());`,"A move transfers ownership; the new binding is the one that can use the value."),i("Lab \xB7 Mutate through a borrow","Use a mutable borrow to add 5 to `total`, then print `total`. The expected output is 5.",String.raw`let mut total = 0;
let add = &total;
*add += 5;
println!("{total}");`,"5",["A mutable borrow is written `&mut total`.","The binding being borrowed must be declared `mut`."],String.raw`let mut total = 0;
let add = &mut total;
*add += 5;
println!("{total}");`,"`&mut` grants exclusive mutation for the borrow\u2019s lifetime; the owner remains responsible for the value afterward."),a("What does assigning a String to another binding do?",["Copies every byte","Moves the heap buffer and invalidates the source","Creates a shared reference","Clones the pointer and keeps both owners"],1,"The header moves and the source binding becomes invalid; there is still exactly one owner."),a("Which parameter type accepts both `String` and `&str` without taking ownership?",["String","&String","&str","Vec<u8>"],2,"A &str coerces from &String and accepts literals and slices, while leaving ownership with the caller."),h('Trace ownership through `let a = String::from("x"); let b = a; let c = b; drop(c);`. What is usable at the end, and when is the buffer freed?',"The String is allocated for `a`, moved to `b`, then moved to `c`. `drop(c)` moves the String into drop and frees the buffer immediately. At the end, `a` and `b` are invalid because they no longer own a value; no double free is possible because there was never more than one owner.","Name the owner after each line rather than every name in scope."),_(["Minutes 0-10: run the move and borrow examples; add the invalid print and read E0382.","Minutes 10-25: write one function that borrows text and one that consumes it; explain what each caller can do afterward.","Minutes 25-40: complete both labs, then deliberately introduce a use-after-move and read the full diagnostic.","Minutes 40-50: solve `rlb-longest-word`; keep the winner as a borrowed slice.","Minutes 50-55: answer the retrieval trace and explain why a clone is a visible cost."]),f("sections 4.1\u20134.3","Section 4.1 covers ownership and moves; 4.2 covers references and borrowing; 4.3 covers slices.")],checkpoint:m("Move the String into `consume` and print only the returned length. The expected output is 4.",String.raw`fn consume(text: String) -> usize {
    text.len()
}
let text = String::from("rust");
println!("{}", consume(text));
println!("{text}");`,"4",["`consume` takes ownership of `text`.","The second print uses a value that has already moved."],String.raw`fn consume(text: String) -> usize {
    text.len()
}
let text = String::from("rust");
let length = consume(text);
println!("{length}");`),problem:"rlb-longest-word"},{id:"rlm-05-structs",title:"Mission 05 \xB7 Structs, methods, and invariants",summary:"Name a data shape, attach behavior with `impl`, choose receivers deliberately, and use derives only when the generated behavior is honest.",level:"beginner",minutes:55,language:"rust",tags:["Rust","Structs","Methods","Derive","Invariants"],objectives:["Create named-field and tuple structs and choose the form that documents the domain.","Write associated functions and methods with `self`, `&self`, and `&mut self` receivers.","Use `Debug`, `Clone`, and `PartialEq` derives without hiding a broken invariant."],sections:[e("A struct is a product type: every value has all of its fields at once. A named-field struct documents each field at the use site; a tuple struct names the concept but not the fields; a unit struct carries only its type. Most domain models need more than a bag of fields. A `Rectangle` with public width and height can be constructed with impossible dimensions, while a constructor can reject them. The type system cannot enforce every business rule, but it can force every construction through the checks you do write."),e("Methods live in an `impl` block. An associated function has no receiver and is called as `Type::new(...)`. A method has a receiver that decides what the call can do: `&self` reads, `&mut self` edits, and `self` consumes. The receiver is an API decision. A conversion that returns a different type usually takes `self`; a getter takes `&self`; a scale operation takes `&mut self`. Making the receiver too weak causes a compile error; making it too strong prevents callers from reusing the value."),t(String.raw`struct Rectangle {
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
}

fn main() {
    let mut rectangle = Rectangle::new(3, 4);
    rectangle.scale(2);
    println!("{}", rectangle.area());
}`,"The constructor is an associated function, area borrows, and scale borrows mutably. Each receiver states exactly what the caller must provide."),e("Field initialization shorthand is more than convenience: `Self { width, height }` records that the parameter and field have the same meaning. Struct update syntax `..other` fills remaining fields by moving them, which can surprise you when the source is used again. If a struct implements `Drop`, you cannot move a field out of it; the whole value must be dropped together. These rules are all consequences of one owner and one destruction point."),t(String.raw`#[derive(Debug, Clone, PartialEq)]
struct Point {
    x: i32,
    y: i32,
}

fn main() {
    let origin = Point { x: 0, y: 0 };
    let copy = origin.clone();
    println!("{origin:?}");
    println!("{}", origin == copy);
}`,"Derives generate structure-aware implementations. Clone is explicit at the call site; equality compares both fields."),e("Derive only what is semantically true. `Debug` is for programmers and should not be derived for a type whose fields contain a secret; `Display` should be written by hand because only you know the human-facing format. `Copy` is wrong for a type that owns a heap allocation. `PartialEq` and `Hash` should agree: if two values are equal, their hashes must be equal, or a HashMap will behave incoherently. A derive is a promise about behavior, not a free implementation."),d(String.raw`struct Point {
    x: i32,
    y: i32,
}

fn main() {
    let point = Point { x: 2, y: 3 };
    println!("{point:?}");
}`,"E0277: `Point` doesn\u2019t implement `Debug`. Add `#[derive(Debug)]` above the struct, or print the fields individually."),u("Under the hood: layout is not field order","Rust may reorder fields to reduce padding, so the in-memory layout is not guaranteed to match declaration order unless you use `repr(C)`. `size_of::<Rectangle>()` can be larger than the sum of its fields because of alignment. A tuple struct has the same layout rules as a named struct, but its fields are addressed by position. Derives inspect the fields\u2019 implementations, so deriving `Clone` on a struct containing a non-Clone field is itself a compile error.","note"),p(["Create a named struct and a tuple struct for the same concept; explain which use site is clearer.","Add an associated constructor that enforces a non-zero width and returns `Option`.","Write methods with all three receivers and call them in a sequence that the borrow checker accepts.","Derive Debug and PartialEq, then remove one derive and read the error at the use site."]),i("Lab \xB7 Make area multiply","`area` should return 12 for a 3 by 4 rectangle. It currently adds the dimensions.",String.raw`struct Rectangle {
    width: u32,
    height: u32,
}

impl Rectangle {
    fn area(&self) -> u32 {
        self.width + self.height
    }
}

let rectangle = Rectangle { width: 3, height: 4 };
println!("{}", rectangle.area());`,"12",["Area is a product, not a sum.","Change the operator in the method body."],String.raw`struct Rectangle {
    width: u32,
    height: u32,
}

impl Rectangle {
    fn area(&self) -> u32 {
        self.width * self.height
    }
}

let rectangle = Rectangle { width: 3, height: 4 };
println!("{}", rectangle.area());`,"A method body is ordinary code; the receiver only decides what the method may access and whether the caller keeps ownership."),i("Lab \xB7 Derive a printable shape",'Add the missing derive so `println!("{point:?}")` prints `Point { x: 2, y: 3 }`.',String.raw`struct Point {
    x: i32,
    y: i32,
}

let point = Point { x: 2, y: 3 };
println!("{point:?}");`,"Point { x: 2, y: 3 }",["The format specifier `:?` requires Debug.","A derive attribute sits directly above the struct."],String.raw`#[derive(Debug)]
struct Point {
    x: i32,
    y: i32,
}

let point = Point { x: 2, y: 3 };
println!("{point:?}");`,"A derive is a generated impl. Debug prints field names and values because the compiler knows the structure."),a("Which receiver should a method use when it only reads a field?",["self","&mut self","&self","mut self"],2,"A shared receiver lets the caller keep using the value and cannot mutate it."),a("Why is deriving Copy on a struct containing String wrong?",["Copy is not a trait","String owns a heap allocation and cannot be duplicated bitwise safely","Derives only work on enums","It makes fields private"],1,"A bitwise copy would create two owners of one buffer; Copy is only for types whose value can be duplicated trivially."),h("Given a struct with a private field, how do you prevent callers from constructing an invalid value?","Make the fields private and provide a constructor that validates the inputs before returning `Self`, or return `Option`/`Result` when validation can fail. Because code outside the module cannot name the private fields, every external construction must go through the checked constructor. Code inside the module can still construct the struct directly, so keep the invariant-preserving operations there.","Think about visibility: who is allowed to write the field?"),_(["Minutes 0-10: run the Rectangle example and change scale to take `&self`; read the error.","Minutes 10-25: add a constructor that rejects a zero width, returning Option, and exercise both paths.","Minutes 25-40: complete both labs and then derive Clone on Rectangle and clone before scaling.","Minutes 40-50: solve `rlb-shape-area`; parse entries before computing anything.","Minutes 50-55: answer the retrieval prompt and explain why private fields plus a constructor are stronger than comments."]),f("chapters 5.1 and 5.3","Section 5.1 covers defining and instantiating structs; 5.3 covers methods and associated functions.")],checkpoint:m("Make `scale(2)` double the rectangle and print the area 48.",String.raw`struct Rectangle {
    width: u32,
    height: u32,
}

impl Rectangle {
    fn area(&self) -> u32 {
        self.width * self.height
    }

    fn scale(&self, factor: u32) {
        self.width *= factor;
        self.height *= factor;
    }
}

let mut rectangle = Rectangle { width: 3, height: 4 };
rectangle.scale(2);
println!("{}", rectangle.area());`,"48",["A method that mutates fields needs a mutable receiver.","Change `&self` to `&mut self`."],String.raw`struct Rectangle {
    width: u32,
    height: u32,
}

impl Rectangle {
    fn area(&self) -> u32 {
        self.width * self.height
    }

    fn scale(&mut self, factor: u32) {
        self.width *= factor;
        self.height *= factor;
    }
}

let mut rectangle = Rectangle { width: 3, height: 4 };
rectangle.scale(2);
println!("{}", rectangle.area());`),problem:"rlb-shape-area"},{id:"rlm-06-enums-options",title:"Mission 06 \xB7 Enums, match, and absence",summary:"Model alternatives as data, make matches exhaustive, and use Option to force the missing case into the open instead of hiding it behind a sentinel.",level:"beginner",minutes:55,language:"rust",tags:["Rust","Enums","Match","Option","Exhaustiveness"],objectives:["Define an enum whose variants carry different data and match every variant.","Use `Option<T>` with match, if let, and combinators without unwrapping blindly.","Explain why an enum is a better model than a stringly-typed status field."],sections:[e("An enum is a sum type: a value is exactly one variant, and each variant may carry different data. This is the right tool when a value has a small set of meaningful shapes. A `Shape` is a circle, a rectangle, or a square, not a string plus optional dimensions. Once the alternatives are in the type, the compiler can check that every match handles them, and adding a new variant becomes a list of compile errors rather than a runtime surprise."),e("A match is exhaustive because the compiler knows the variants. Patterns can bind payloads, ignore them with `_`, add guards, or combine alternatives with `|`. A match arm is an expression, so the whole match can produce a value. The compiler will reject an arm with a different type from the others, which is a feature: it forces every alternative to answer the same question. `if let` and `while let` are the concise forms when only one variant is interesting and the rest can be ignored."),t(String.raw`enum Shape {
    Circle(u32),
    Rect(u32, u32),
    Square(u32),
}

fn area(shape: &Shape) -> u32 {
    match shape {
        Shape::Circle(radius) => 3 * radius * radius,
        Shape::Rect(width, height) => width * height,
        Shape::Square(side) => side * side,
    }
}

fn main() {
    for shape in [Shape::Circle(2), Shape::Rect(3, 4), Shape::Square(5)] {
        println!("{}", area(&shape));
    }
}`,"Each variant carries exactly the data its case needs. Matching by reference avoids moving the shapes out of the array."),e("`Option<T>` is the standard enum for a value that may be absent. `Some(value)` means present; `None` means absent. It is not a null pointer and it is not an error: absence is a normal outcome, and the type requires the caller to decide what to do. `match` is the explicit form; `if let` handles the present case; `unwrap_or`, `map`, and `and_then` compose without panicking. `unwrap` is a claim that absence is impossible; when that claim is wrong, the program panics."),t(String.raw`fn first_even(values: &[i32]) -> Option<i32> {
    values.iter().copied().find(|value| value % 2 == 0)
}

fn main() {
    let found = first_even(&[3, 5, 8, 10]);
    match found {
        Some(value) => println!("found {value}"),
        None => println!("none"),
    }
    println!("{}", found.unwrap_or(-1));
}`,"The function returns Option because an empty or odd-only slice has no answer. The caller chooses between explicit matching and a fallback."),e("A common beginner pattern is a sentinel value: `-1` means not found, an empty string means missing, or a status field holds one of several strings. Sentinels push the missing case into every caller\u2019s head and are easy to forget. `Option<T>` and enums move that knowledge into the type. The cost is a little more syntax at the boundary; the benefit is that the compiler will not let you forget the case where the value is absent."),d(String.raw`enum Light {
    Red,
    Green,
}

fn main() {
    let light = Light::Green;
    match light {
        Light::Red => println!("stop"),
    }
}`,"E0004: non-exhaustive patterns: `Light::Green` not covered. Add the missing arm; the compiler is listing a case the program has not decided about."),u("From another language: null, exceptions, and sum types","JavaScript and Python use `null`/`None` for absence and exceptions for failure, both of which can travel silently until the moment they are observed. Rust separates the two: `Option<T>` models absence, `Result<T, E>` models failure, and both are enums the caller must handle. Java\u2019s `Optional` is similar in spirit but is a library type with its own conventions. The advantage of a sum type is that the missing case is part of the function\u2019s return type, not a convention documented somewhere else.","note"),p(["Add a new variant to Shape and let the compiler list every match that needs updating.","Write a function returning Option and call it with empty, missing, and present inputs.","Replace an `unwrap` with `unwrap_or` and then with an explicit match; compare the failure behavior.","Model a traffic light with three variants and print a different action for each."]),i("Lab \xB7 Cover the green light","Make the match exhaustive so a green light prints `go`. The expected output is `go`.",String.raw`enum Light {
    Red,
    Green,
}

let light = Light::Green;
match light {
    Light::Red => println!("stop"),
}`,"go",["The compiler requires every variant to be handled.","Add an arm for `Light::Green`."],String.raw`enum Light {
    Red,
    Green,
}

let light = Light::Green;
match light {
    Light::Red => println!("stop"),
    Light::Green => println!("go"),
}`,"Exhaustiveness is checked at compile time; adding a variant turns every incomplete match into a precise list of missing cases."),i("Lab \xB7 Handle absence","Replace the panicking unwrap with a fallback so the program prints 0.",String.raw`let value: Option<i32> = None;
println!("{}", value.unwrap());`,"0",["`None` has no value to unwrap.","`unwrap_or(0)` supplies a default."],String.raw`let value: Option<i32> = None;
println!("{}", value.unwrap_or(0));`,"Option makes absence a normal branch. A fallback is a decision, while unwrap is a claim that can panic."),a("What does an enum variant with a payload represent?",["A global constant","One alternative carrying that data","A struct with every field at once","A trait object"],1,"An enum value is one variant; a payload belongs only to that alternative."),a("Which operation turns `None` into a panic?",["unwrap_or","map","unwrap","and_then"],2,"unwrap asserts that the value is Some; on None it panics."),h("Why is `Option<T>` better than using -1 to mean \u201Cnot found\u201D for a function returning an integer?","A sentinel overloads the integer domain: every caller must remember that -1 is special and must check for it, and a legitimate -1 result becomes ambiguous. `Option<i32>` makes absence a separate variant, so the type distinguishes a real -1 from no value and the compiler forces the caller to handle both cases.","Ask what happens when the valid domain already contains the sentinel."),_(["Minutes 0-10: run the Shape example and add a Triangle variant; follow the compiler\u2019s missing-arm errors.","Minutes 10-25: write an Option-returning lookup and exercise Some and None with both match and if let.","Minutes 25-40: complete both labs; then replace one unwrap in your own code with a match.","Minutes 40-50: solve `rlb-parse-port`; separate parsing failure from range failure.","Minutes 50-55: answer the retrieval prompt and name a sentinel you have seen in another language."]),f("chapters 6 and 10.1","Chapter 6 covers enums and pattern matching; 10.1 covers Option and its combinators.")],checkpoint:m("Make `area(Shape::Circle(2))` return 12. The starter returns the radius instead of the area.",String.raw`enum Shape {
    Circle(i32),
}

fn area(shape: Shape) -> i32 {
    match shape {
        Shape::Circle(radius) => radius,
    }
}

println!("{}", area(Shape::Circle(2)));`,"12",["The circle area formula is `3 * radius * radius`.","Keep the match arm and change its expression."],String.raw`enum Shape {
    Circle(i32),
}

fn area(shape: Shape) -> i32 {
    match shape {
        Shape::Circle(radius) => 3 * radius * radius,
    }
}

println!("{}", area(Shape::Circle(2)));`),problem:"rlb-parse-port"},{id:"rlm-07-strings-modules",title:"Mission 07 \xB7 Strings, modules, and API boundaries",summary:"Tell owned text from borrowed views, design functions that accept both, and use modules to expose a small public API instead of every internal helper.",level:"beginner",minutes:55,language:"rust",tags:["Rust","Strings","Modules","Visibility","APIs"],objectives:["Choose `String`, `&str`, or `&mut String` from the ownership needs of a function.","Explain UTF-8 byte length versus character count and why slicing can panic.","Organize code into modules and expose only the items callers need."],sections:[e("Rust has one string type for owned text and one for borrowed text. `String` owns a growable UTF-8 buffer; `&str` is a borrowed view into UTF-8 bytes, whether those bytes live in a String, a literal, or a slice. A string literal has type `&str` and a static lifetime. Passing `&String` where `&str` is expected works through deref coercion, but the reverse is not true: a `&str` does not know whether it owns its bytes, so it cannot be turned into a String without allocating."),e("The choice in a signature should follow the ownership need. If the function only reads text, take `&str`; it accepts the most callers and allocates nothing. If it must store the text beyond the call, take ownership or return a String. If it appends to an existing buffer, take `&mut String`. Cloning inside a helper is sometimes correct, but the signature should make the cost visible: a caller who sees `&str -> String` knows an allocation may occur, while a signature taking `String` tells them they must give up their value."),t(String.raw`fn shout(text: &str) -> String {
    text.to_uppercase()
}

fn main() {
    let owned = String::from("rust");
    let literal = "borrow";
    println!("{}", shout(&owned));
    println!("{}", shout(literal));
    println!("{}", owned);
}`,"The function borrows a view and returns owned text. The caller keeps the original String and can pass a literal without converting it first."),e("UTF-8 makes string indexing subtler than array indexing. `text.len()` counts bytes, while `text.chars().count()` counts Unicode scalar values. A byte index that falls inside a multi-byte character cannot be used to slice a `&str`; doing so panics. Prefer character-aware iteration, `split_whitespace`, or byte-boundary-aware APIs when working with user text. If a domain needs exact byte offsets, say so in the function\u2019s contract rather than assuming one byte equals one character."),t(String.raw`fn main() {
    let text = "café";
    println!("bytes: {}", text.len());
    println!("chars: {}", text.chars().count());
    for word in "one two three".split_whitespace() {
        println!("{word}");
    }
}`,"The accented character is multiple UTF-8 bytes but one scalar value. Splitting by whitespace borrows slices of the original text."),e("Modules are the file-system-shaped part of Rust\u2019s privacy system. `mod greeting { ... }` creates a namespace; items are private to the module by default. A parent can see a child module, but it cannot call the child\u2019s private functions. `pub` exposes an item to the parent and, with `pub(crate)`, to the rest of the crate without making it part of the public API. The module boundary is where you decide what callers may rely on, and a small public surface is easier to keep stable."),d(String.raw`mod greeting {
    fn hello() -> &'static str {
        "hello"
    }
}

fn main() {
    println!("{}", greeting::hello());
}`,"E0603: function `hello` is private. Add `pub` to the function or move the call inside the module."),u("Under the hood: UTF-8 is a byte encoding","A `String` is a `Vec<u8>` with an invariant: its bytes are valid UTF-8. `&str` is a slice of those bytes plus the UTF-8 guarantee. This is why `len()` is constant time and counts bytes, while `chars()` must decode the bytes and is linear. Slicing checks that both endpoints are character boundaries; an invalid boundary is a panic because the result would not be valid UTF-8. Unicode grapheme clusters, such as an emoji with a skin-tone modifier, can span multiple scalar values, so even `chars()` is not a user-perceived character count.","note"),p(["Write a function taking `&str`; call it with a String, a literal, and a slice.","Print the byte length and character count of a string containing an accent or emoji.","Create a module with one public function and one private helper; try calling the helper from outside.","Change a function from `&str` to `String` and list every call site that now must clone or move."]),i("Lab \xB7 Borrow the owned text","`count` expects a `&str`, but the call passes the String by value. Fix the call without changing the function. The expected output is 4.",String.raw`fn count(text: &str) -> usize {
    text.len()
}

let owned = String::from("rust");
println!("{}", count(owned));`,"4",["A String can coerce to a &str when borrowed.","Pass `&owned` instead of `owned`."],String.raw`fn count(text: &str) -> usize {
    text.len()
}

let owned = String::from("rust");
println!("{}", count(&owned));`,"Borrowing a String as &str leaves ownership with the caller while satisfying a read-only contract."),i("Lab \xB7 Make the helper public","The parent module cannot call `greeting::hello`. Add the smallest visibility change and print `hello`.",String.raw`mod greeting {
    fn hello() -> &'static str {
        "hello"
    }
}

println!("{}", greeting::hello());`,"hello",["Items are private to their module by default.","The function needs `pub` visibility for its parent to call it."],String.raw`mod greeting {
    pub fn hello() -> &'static str {
        "hello"
    }
}

println!("{}", greeting::hello());`,"A module boundary is an API boundary; `pub` is a deliberate decision about what callers may depend on."),a("Which parameter type accepts both a String and a string literal without taking ownership?",["String","&String","&str","Vec<u8>"],2,"&str accepts a borrowed String and a literal, and does not require ownership."),a('What does `"caf\xE9".len()` return?',["4","5","The number of grapheme clusters","A compile error"],1,"The \xE9 is two UTF-8 bytes, so the byte length is 5 while the character count is 4."),h("Why can slicing a String at an arbitrary byte index panic, and what should you use instead?","A `&str` must contain valid UTF-8, and many characters occupy more than one byte. Slicing at a byte index inside a character would produce invalid UTF-8, so the standard library checks the boundaries and panics. Iterate with `chars()`, split on delimiters, or use APIs that expose byte boundaries; if byte offsets are required, validate them before slicing.","Think about what a byte index means when one character is several bytes."),_(["Minutes 0-10: run both string examples and change one accent to an emoji; compare len and chars().","Minutes 10-25: write a function taking &str and call it from three different string sources.","Minutes 25-40: complete both labs; add a private helper to the module and confirm the access error.","Minutes 40-50: solve `rlb-normalize`; decide where lowercasing and filtering belong.","Minutes 50-55: answer the retrieval prompt and state one API reason to prefer &str."]),f("chapters 7 and 8.2","Chapter 7 covers modules and visibility; 8.2 covers String, &str, UTF-8, and string slicing.")],checkpoint:m("Make the function borrow the text and return its first word. The expected output is `rust`.",String.raw`fn first_word(text: String) -> &str {
    text.split_whitespace().next().unwrap_or("")
}

let text = String::from("rust is fast");
println!("{}", first_word(text));`,"rust",["The return value borrows from the input.","Take `&str` and pass `&text` at the call site."],String.raw`fn first_word(text: &str) -> &str {
    text.split_whitespace().next().unwrap_or("")
}

let text = String::from("rust is fast");
println!("{}", first_word(&text));`),problem:"rlb-normalize"},{id:"rlm-08-hashmaps",title:"Mission 08 \xB7 Hash maps and the entry API",summary:"Use keyed collections to count and update, choose HashMap or BTreeMap from the ordering requirement, and make presence plus mutation one deliberate step.",level:"beginner",minutes:60,language:"rust",tags:["Rust","HashMap","BTreeMap","Entry API","Counting"],objectives:["Insert, update, and look up values in a HashMap.","Use the entry API to avoid a separate contains_key lookup and insertion.","Choose BTreeMap when deterministic key order is part of the output contract."],sections:[e("A HashMap stores key-value pairs and uses a hash function to find a bucket. Lookup, insertion, and removal are average-case constant time, but the order of iteration is not specified and can change between runs. A BTreeMap stores keys in sorted order and gives logarithmic lookup with deterministic iteration. The choice is a contract decision: if the output is a report sorted by name, BTreeMap removes a separate sort; if the program only needs fast membership, HashMap is the natural default."),e("Keys must implement `Eq` and `Hash`. For a struct key, derive both, and make sure they agree: equal values must hash equally. A mutable key is a trap because changing a field after insertion changes its hash and makes the entry unreachable. Store keys that are stable for the map\u2019s lifetime, or use the key to look up a value that you mutate instead. The map owns its keys and values unless you store references, in which case the lifetimes must outlive the map."),t(String.raw`use std::collections::HashMap;

fn main() {
    let mut ages = HashMap::new();
    ages.insert("Ada", 36);
    ages.insert("Grace", 85);
    match ages.get("Ada") {
        Some(age) => println!("Ada is {age}"),
        None => println!("missing"),
    }
    for (name, age) in &ages {
        println!("{name}: {age}");
    }
}`,"get borrows the key and returns Option<&V>; iteration order is unspecified, so do not build output that depends on it."),e("The entry API expresses \u201Clook up this key, then either insert a default or update the existing value\u201D as one operation. `map.entry(key).or_insert(0)` returns a mutable reference to the value, inserting zero if the key was absent. This avoids the classic double lookup of `contains_key` followed by `get_mut` or `insert`, and it avoids a race in concurrent settings because the entry operation is atomic with respect to the map. Counting is the canonical example: `*counts.entry(word).or_insert(0) += 1`."),t(String.raw`use std::collections::BTreeMap;

fn main() {
    let mut counts = BTreeMap::new();
    for word in "rust rust borrow".split_whitespace() {
        *counts.entry(word).or_insert(0) += 1;
    }
    for (word, count) in counts {
        println!("{word}: {count}");
    }
}`,"BTreeMap iterates in sorted key order. The entry reference is mutable, so incrementing it updates the stored count in place."),e("A map is not a database and not a set. If you only need membership, use a HashSet; if you need values in insertion order, a Vec of pairs or an index map may be clearer than a HashMap plus a separate order vector. If you need deterministic serialization, sort before writing or use a BTreeMap. The data structure should make the important operation obvious: counting, ranking, grouping, or membership. Choosing a HashMap only because it is the default can hide an ordering requirement until a test becomes flaky."),d(String.raw`use std::collections::HashMap;

fn main() {
    let mut counts = HashMap::new();
    counts.insert("a", 1);
    counts.insert("a", 2);
    println!("{}", counts.get("a").unwrap() + 1);
}`,"This compiles, but it is a logic bug: insert replaces the old value instead of accumulating it. The output is 3, not 2. Use `entry(...).or_insert(0)` when the operation is an update."),u("From another language: dictionaries and order","Python\u2019s dict preserves insertion order as part of the language, JavaScript objects have their own ordering rules, and Ruby hashes preserve insertion order. Rust\u2019s HashMap deliberately does not promise order, which is why iteration is fast and why output must be sorted explicitly when order matters. BTreeMap is the sorted alternative. This is a useful example of a performance decision showing up in the API: the type tells you whether order is guaranteed.","note"),p(["Build a HashMap of names to scores, update one score, and look up a missing key with get.","Count words with entry().or_insert(0), then do it with contains_key and compare the number of lookups.","Change the map to BTreeMap and observe how iteration order changes.","Try to use a struct as a key without deriving Hash and read the trait-bound error."]),i("Lab \xB7 Accumulate, do not replace","The second insertion for `a` should add one to the existing count, not replace it. Print the final count, expected `2`.",String.raw`use std::collections::HashMap;

let mut counts = HashMap::new();
counts.insert("a", 1);
counts.insert("a", 1);
println!("{}", counts["a"]);`,"2",["`insert` replaces the previous value.",'Use `entry("a").or_insert(0)` and increment the reference.'],String.raw`use std::collections::HashMap;

let mut counts = HashMap::new();
counts.insert("a", 1);
*counts.entry("a").or_insert(0) += 1;
println!("{}", counts["a"]);`,"The entry API makes presence and update one operation; insert alone is a replacement, not an accumulation."),i("Lab \xB7 Make the report deterministic","The report is sorted backwards. Make it deterministic ascending (`a=1 b=2 `) by choosing the map whose iteration order is already sorted, and remove the reverse sort.",String.raw`use std::collections::HashMap;

let mut totals = HashMap::new();
totals.insert("b", 2);
totals.insert("a", 1);
let mut entries: Vec<_> = totals.into_iter().collect();
entries.sort_by(|left, right| right.0.cmp(left.0));
for (key, value) in entries {
    print!("{key}={value} ");
}`,"a=1 b=2 ",["HashMap iteration order is unspecified, and the Vec is explicitly reversed.","BTreeMap keeps keys sorted; iterate it directly instead of sorting."],String.raw`use std::collections::BTreeMap;

let mut totals = BTreeMap::new();
totals.insert("b", 2);
totals.insert("a", 1);
for (key, value) in totals {
    print!("{key}={value} ");
}`,"Choosing a map type is choosing an ordering guarantee; BTreeMap makes the report deterministic without a separate sort."),a("Which map should you choose when deterministic key order is part of the output?",["HashMap","BTreeMap","HashSet","VecDeque"],1,"BTreeMap iterates in sorted key order, so the output contract is guaranteed."),a("What does `entry(key).or_insert(0)` return?",["An owned value","A mutable reference to the stored value","A boolean","A new map"],1,"It inserts the default if needed and returns `&mut V` to the entry\u2019s value."),h("Why is `map.insert(key, map.get(key).unwrap_or(0) + 1)` worse than `*map.entry(key).or_insert(0) += 1`?","The first version performs a lookup to read, then a second insertion to write, and the two operations are not one atomic entry decision. The entry version looks up once, inserts a default if the key is absent, and returns a mutable reference that is incremented in place. It is shorter, avoids redundant hashing, and expresses the intent directly.","Count how many times each version hashes the key."),_(["Minutes 0-10: build a HashMap, update a value, and read a missing key with get.","Minutes 10-25: count words with the entry API, then rewrite with contains_key and compare the structure.","Minutes 25-40: complete both labs; switch the first one to BTreeMap and observe the output order.","Minutes 40-55: solve `rlb-word-count`; lowercase keys and decide whether to use BTreeMap or sort.","Minutes 55-60: answer the retrieval prompt and name one output that must never depend on HashMap order."]),f("chapter 8.3","Section 8.3 covers HashMap, ownership of keys and values, updating, and the entry API.")],checkpoint:m('Count the words in `"a a b"` and print `a 2 b 1`. The starter prints the wrong counts.',String.raw`use std::collections::BTreeMap;

let mut counts = BTreeMap::new();
counts.insert("a", 1);
counts.insert("b", 1);
println!("a 1 b 1");`,"a 2 b 1",["Build the map from the words instead of hard-coding counts.",'Iterate over `"a a b".split_whitespace()` and use entry.'],String.raw`use std::collections::BTreeMap;

let mut counts = BTreeMap::new();
for word in "a a b".split_whitespace() {
    *counts.entry(word).or_insert(0) += 1;
}
for (word, count) in counts {
    print!("{word} {count} ");
}`),problem:"rlb-word-count"}];var q=[{id:"rlm-09-errors-conversions",title:"Mission 09 \xB7 Errors are data, conversions are contracts",summary:"Treat failure as a value that a caller can inspect, propagate, or translate. Use Result, ?, custom errors, and From/TryFrom to make every boundary explicit.",level:"beginner",minutes:60,language:"rust",tags:["Rust","Result","Errors","From","TryFrom","APIs"],objectives:["Explain the difference between a recoverable Result and an unrecoverable panic.","Propagate an error with ? and describe the From conversion it performs.","Design a small custom error and a validated TryFrom conversion at a boundary."],sections:[e("A `Result<T, E>` is an enum with two variants. `Ok(T)` means the operation produced a value; `Err(E)` means it produced a reason it could not. That is the whole model. Unlike an exception, the error is part of the return type, so a caller cannot accidentally ignore it without writing `let _ =` or calling a method that explicitly discards it. The type signature tells the truth about the operation: this function may fail, and here is the kind of failure it reports."),e("Use a panic for a bug or an unrecoverable invariant, not for ordinary input. A missing configuration file, a malformed port, or a failed parse is expected at a program boundary and should travel back to a caller that can choose a policy. `unwrap` and `expect` are assertions that the value is present; they are appropriate in tests, examples, and genuinely impossible branches. In production code, every `unwrap` is a claim that needs a reason. The question is not \u201Chow do I avoid all unwraps?\u201D but \u201Cwho is allowed to decide what happens when this fails?\u201D"),e("The `?` operator is a compact early return. In a function returning `Result<T, E>`, `value?` evaluates to the success value or returns `Err(From::from(error))` immediately. That `From` detail is why a function can use `?` on a `ParseIntError` while returning a custom `ConfigError`: implementing `From<ParseIntError> for ConfigError` teaches the `?` operator how to translate. Without that conversion, the compiler rejects the question mark with E0277 and tells you exactly which `From` implementation is missing."),e("Design errors at the boundary where the caller can act. A library function often benefits from a small enum whose variants name distinct recovery paths. An application `main` may prefer `Box<dyn Error>` because it only needs to print and exit. A conversion has its own vocabulary: `From` is infallible and gives you `Into` for free; `TryFrom` is fallible and returns a `Result`. Prefer `TryFrom` over a constructor that silently clamps or a cast that silently truncates. The type system can then prove that an invalid value never entered the rest of the program."),t(String.raw`fn parse_port(text: &str) -> Result<u16, std::num::ParseIntError> {
    let value: u16 = text.trim().parse()?;
    Ok(value)
}

fn main() {
    for text in ["8080", "70000"] {
        match parse_port(text) {
            Ok(port) => println!("ok {port}"),
            Err(error) => println!("bad {error}"),
        }
    }
}`,"`?` returns the ParseIntError unchanged because the function already returns that concrete error type. 70000 overflows u16, so the second call reports an error instead of wrapping."),t(String.raw`#[derive(Debug)]
enum ConfigError {
    Missing,
    BadPort(std::num::ParseIntError),
}

impl From<std::num::ParseIntError> for ConfigError {
    fn from(error: std::num::ParseIntError) -> Self {
        Self::BadPort(error)
    }
}

fn port(text: Option<&str>) -> Result<u16, ConfigError> {
    let text = text.ok_or(ConfigError::Missing)?;
    let value: u16 = text.parse()?;
    Ok(value)
}

fn main() {
    println!("{:?}", port(Some("8080")));
    println!("{:?}", port(None));
}`,"Two different failures now share one error type. `ok_or` converts absence into ConfigError::Missing, while `?` uses the From impl to convert a parse failure."),d(String.raw`fn double(text: &str) -> Result<i32, ()> {
    let value: i32 = text.parse()?;
    Ok(value * 2)
}

fn main() {
    println!("{:?}", double("21"));
}`,"E0271 (often reported as E0277): the `?` operator cannot convert ParseIntError into (). The function must return ParseIntError, wrap it in a custom error with From, or map it explicitly."),u("Under the hood: ? is a match with a conversion","`value?` is approximately `match value { Ok(value) => value, Err(error) => return Err(From::from(error)) }`. The conversion happens only on the error path, and it is chosen by the function\u2019s declared error type. `Box<dyn Error>` works in application code because the standard library provides a blanket conversion from any error implementing Error into the boxed trait object. That flexibility costs one allocation and erases the concrete type, which is why libraries usually keep a named error and binaries erase it at the top."),p(["Write a function returning `Result<u16, ParseIntError>` and call it with a valid and an overflowing value.","Add a custom `ConfigError` enum and implement `From<ParseIntError>`; use `?` without `map_err`.","Replace one `unwrap` in a small program with a `match` that prints a useful message and continues.","Implement `TryFrom<i32>` for a `Score` newtype that accepts only 0 through 100, then test both edges."]),i("Lab \xB7 Return the tuple, not the Result","Finish parse_pair so it returns Ok((left, right)). The program prints 8x9 when the pair parses.",String.raw`fn parse_pair(text: &str) -> Result<(u32, u32), std::num::ParseIntError> {
    let (left, right) = text.split_once('x').unwrap();
    let left = left.parse()?;
    let right = right.parse()?;
    (left, right)
}

let pair = parse_pair("8x9").unwrap();
println!("{}x{}", pair.0, pair.1);`,"8x9",["The function promises a Result, not a bare tuple.","Wrap the tuple in Ok(...) as the final expression.","The ? operators already handle the parse failures."],String.raw`fn parse_pair(text: &str) -> Result<(u32, u32), std::num::ParseIntError> {
    let (left, right) = text.split_once('x').unwrap();
    let left = left.parse()?;
    let right = right.parse()?;
    Ok((left, right))
}

let pair = parse_pair("8x9").unwrap();
println!("{}x{}", pair.0, pair.1);`,"A function returning Result must wrap its success value. The two question marks only propagate errors; the final Ok is what makes the success path type-check."),i("Lab \xB7 Validate a score",'Make Score::try_from reject values outside 0 through 100. The program prints "87 true" only when 140 is rejected.',String.raw`#[derive(Debug)]
struct Score(i32);

impl TryFrom<i32> for Score {
    type Error = String;
    fn try_from(value: i32) -> Result<Self, Self::Error> {
        Ok(Self(value))
    }
}

let valid = Score::try_from(87).unwrap();
let invalid = Score::try_from(140).is_err();
println!("{} {}", valid.0, invalid);`,"87 true",["A TryFrom implementation must decide when to return Err.","The valid range is inclusive: 0..=100.",'Return Err(String::from("score out of range")) for anything else.'],String.raw`#[derive(Debug)]
struct Score(i32);

impl TryFrom<i32> for Score {
    type Error = String;
    fn try_from(value: i32) -> Result<Self, Self::Error> {
        if (0..=100).contains(&value) {
            Ok(Self(value))
        } else {
            Err(String::from("score out of range"))
        }
    }
}

let valid = Score::try_from(87).unwrap();
let invalid = Score::try_from(140).is_err();
println!("{} {}", valid.0, invalid);`,"TryFrom is the type-level place for a fallible conversion. Once Score exists, downstream code can assume the invariant instead of rechecking the range everywhere."),a("A function returns Result<i32, String> and uses `?` on a `parse::<i32>()`. What must exist for this to compile?",["A From<ParseIntError> for String implementation","A Display implementation for i32","A clone of the input string","A panic handler"],0,"The ? operator converts the error with From::from. Without From<ParseIntError> for String, the error types do not match."),a("When is Box<dyn Error> usually the right choice?",["Inside every library function","At an application boundary that only prints or exits","When the error must be matched by variant","When no allocation is allowed"],1,"A boxed trait object erases the concrete error type and allocates, which is acceptable at a top-level boundary but unhelpful when callers need to match variants."),h("Explain why `?` can return a ParseIntError from a function declared to return ConfigError, and what the compiler asks you to add when it cannot.","The ? operator translates the error with From::from into the function\u2019s declared error type. If no From<ParseIntError> for ConfigError exists, the compiler reports E0277 and suggests implementing that conversion (or using map_err). The success value passes through unchanged; only the error path is converted.","Trace the error path separately from the success path."),_(["Minutes 0-10: run both correct examples and change 8080 to a value that overflows u16.","Minutes 10-25: write a function that parses two integers and uses ? for both; call it with one bad input.","Minutes 25-40: implement the Score TryFrom lab and add a second invalid boundary value.","Minutes 40-50: answer the retrieval prompt from memory, then solve the safe-divide problem.","Minutes 50-60: explain in one sentence why a library error should not usually be Box<dyn Error>."]),f("chapter 9","Chapter 9 covers recoverable errors, propagation, and custom error types.")],checkpoint:m("Make double use ? instead of assigning a Result to an i32. The program should print 42.",String.raw`fn double(text: &str) -> Result<i32, std::num::ParseIntError> {
    let value: i32 = text.parse();
    Ok(value * 2)
}

match double("21") {
    Ok(value) => println!("{value}"),
    Err(error) => println!("error: {error}"),
}`,"42",["parse returns Result, not i32.","Use ? to return the parse error early.","The Ok branch should multiply by two."],String.raw`fn double(text: &str) -> Result<i32, std::num::ParseIntError> {
    let value: i32 = text.parse()?;
    Ok(value * 2)
}

match double("21") {
    Ok(value) => println!("{value}"),
    Err(error) => println!("error: {error}"),
}`),problem:"rlb-safe-divide"},{id:"rlm-10-generics-traits",title:"Mission 10 \xB7 Generic over the details, bound the behaviour",summary:"Write one implementation for a family of types, and use traits to state exactly what the implementation requires. Learn when generics compile to specialized code and when a trait object is the better boundary.",level:"beginner",minutes:60,language:"rust",tags:["Rust","Generics","Traits","Bounds","Dispatch"],objectives:["Write a generic function whose bounds state the operations it actually uses.","Define a trait, implement it for a concrete type, and use it as a bound.","Choose between static dispatch with generics and dynamic dispatch with dyn Trait."],sections:[e("A generic function is a promise about a family of types. `fn largest<T: PartialOrd + Copy>(values: &[T]) -> Option<T>` says: give me any type that can be compared and copied, and I can find the largest value. The bounds are not decoration; they are the exact vocabulary the body is allowed to use. If the body calls `clone`, the bound needs `Clone`. If it prints with `{}`, the bound needs `Display`. The compiler refuses to let the body assume more than the signature promised, which is why a missing bound feels like the compiler is being difficult and is actually the compiler keeping the API honest."),e("A trait names behaviour. It can declare required methods, provide default methods in terms of the required ones, and associate types or constants with an implementation. Implementing a trait for a type is a separate block from the type definition, which means you can add behaviour without editing the data and can implement your trait for a foreign type when coherence allows it. The orphan rule prevents two crates from both defining the same trait implementation for the same type, keeping trait resolution unambiguous across the ecosystem."),e("Generics are monomorphized: the compiler produces a specialized version of the function for each concrete type used. That specialization is the performance story\u2014there is no runtime lookup for `T`\u2014and also the code-size story. A generic function used with twenty types can produce twenty copies. Trait objects take the other route: `&dyn Area` or `Box<dyn Area>` stores a pointer to the value and a pointer to its vtable, so one compiled function serves every implementation, at the cost of indirection and dynamic dispatch. Choose static dispatch by default and reach for `dyn` when the set of types is open at runtime or when code size matters more than a predictable call."),e("Do not confuse a trait with a base class. A type can implement many traits, traits can have supertraits, and a generic function can require several bounds at once. Blanket implementations such as `impl<T: Display> ToString for T` create behaviour for every matching type, which is powerful and should be used carefully. The practical design question is: what is the smallest set of operations this algorithm needs? Put those in bounds, not the concrete type that happened to inspire the function."),t(String.raw`fn largest<T: PartialOrd + Copy>(values: &[T]) -> Option<T> {
    let mut best = *values.first()?;
    for &value in &values[1..] {
        if value > best {
            best = value;
        }
    }
    Some(best)
}

fn main() {
    println!("{:?}", largest(&[3, 9, 2]));
    println!("{:?}", largest::<i32>(&[]));
}`,"The same function works for any ordered, copyable type. Returning Option handles the empty slice without inventing a sentinel value."),t(String.raw`trait Area {
    fn area(&self) -> f64;
}

struct Circle {
    radius: f64,
}

impl Area for Circle {
    fn area(&self) -> f64 {
        3.0 * self.radius * self.radius
    }
}

fn describe<T: Area>(shape: &T) -> String {
    format!("{:.2}", shape.area())
}

fn main() {
    println!("{}", describe(&Circle { radius: 2.0 }));
}`,"describe only needs the Area behaviour. It does not know or care that the concrete type is Circle, and it pays no dispatch cost for that abstraction."),d(String.raw`fn largest<T: PartialOrd>(values: &[T]) -> T {
    if values.is_empty() {
        return 0;
    }
    let mut best = &values[0];
    for value in &values[1..] {
        if value > best {
            best = value;
        }
    }
    *best
}

fn main() {
    println!("{:?}", largest(&[3, 9, 2]));
}`,"E0308: expected type parameter T, found integer 0. A generic function cannot invent a value of an unknown type. Return Option<T> when absence is possible."),u("Under the hood: monomorphization and vtables","For each concrete `T`, the compiler instantiates a separate copy of a generic function and optimizes it with the concrete layout. `dyn Trait` instead stores a data pointer plus a vtable pointer; method calls load the function address from the vtable. The vtable is built once per concrete type, and the trait object is fat: two words on a 64-bit target. Neither approach is universally faster. Static dispatch enables inlining; dynamic dispatch reduces code duplication and permits heterogeneous collections such as `Vec<Box<dyn Area>>`."),p(["Write `largest<T: PartialOrd + Copy>` and call it with integers and with chars.","Remove the Copy bound and observe which operations stop compiling; then borrow instead of copying.","Implement Area for a Rectangle and store both shapes in a `Vec<Box<dyn Area>>`.","Add a default method to a trait and override it for only one implementor."]),i("Lab \xB7 A total generic maximum",'Fix max_of so it returns None for an empty slice instead of panicking. The program prints "9 true".',String.raw`fn max_of<T: PartialOrd + Copy>(values: &[T]) -> Option<T> {
    let mut best = values[0];
    for &value in &values[1..] {
        if value > best {
            best = value;
        }
    }
    Some(best)
}

let best = max_of(&[3, 9, 2]).unwrap();
let empty = max_of::<i32>(&[]);
println!("{} {}", best, empty.is_none());`,"9 true",["Indexing values[0] assumes at least one element.","Start from values.first() and return None with ? when it is absent.","The rest of the loop can iterate over every element."],String.raw`fn max_of<T: PartialOrd + Copy>(values: &[T]) -> Option<T> {
    let mut best = *values.first()?;
    for &value in values {
        if value > best {
            best = value;
        }
    }
    Some(best)
}

let best = max_of(&[3, 9, 2]).unwrap();
let empty = max_of::<i32>(&[]);
println!("{} {}", best, empty.is_none());`,"A generic function still has to respect every input. Option makes emptiness part of the contract instead of a panic that only appears at runtime."),i("Lab \xB7 Give the trait a unit","Temperature should describe itself as degrees Celsius. The program should print 21C.",String.raw`trait Label {
    fn label(&self) -> String;
}

struct Temperature(i32);

impl Label for Temperature {
    fn label(&self) -> String {
        format!("{}", self.0)
    }
}

println!("{}", Temperature(21).label());`,"21C",["The trait method is the only place that formats a Temperature.","Append a literal C after the number.","format! can interpolate self.0 and then add text."],String.raw`trait Label {
    fn label(&self) -> String;
}

struct Temperature(i32);

impl Label for Temperature {
    fn label(&self) -> String {
        format!("{}C", self.0)
    }
}

println!("{}", Temperature(21).label());`,"A trait method is a place to put the shared behaviour. The caller learns one method name and does not need to know how each implementor formats itself."),a("What does monomorphization mean for a generic function?",["It runs at runtime through a vtable","The compiler generates a specialized copy per concrete type","It boxes every argument","It erases all type information"],1,"Generic code is instantiated for each concrete type, which enables inlining but can increase code size."),a("Which bound is required if a generic body calls `value.clone()`?",["Copy","Clone","Display","Default"],1,"The body may only use operations promised by the bounds; clone requires Clone."),h("You have a function that accepts a slice and returns the largest item. Why is Option<T> a better return type than a sentinel value, and what bound does the comparison require?","An empty slice has no largest item, and a sentinel would have to be a valid T, which may not exist for an arbitrary type. Option<T> represents absence without inventing a value. Comparing elements requires PartialOrd; copying them out requires Copy, or the function can return a reference tied to the input lifetime.","Think about the empty input before thinking about the loop."),_(["Minutes 0-10: run the largest example, then remove Copy and read the first error.","Minutes 10-25: write a generic first_or that returns a fallback for an empty slice.","Minutes 25-40: implement the two labs; for each, say which bound the body actually uses.","Minutes 40-50: solve the top-k problem and decide whether sorting or a heap is clearer.","Minutes 50-60: answer the retrieval prompt and name one case where dyn Trait is the better boundary."]),f("chapter 10","Sections 10.1\u201310.2 cover generic functions, traits, and trait bounds.")],checkpoint:m("Fix first_or so it returns the first value when one exists. The program should print 7.",String.raw`fn first_or<T: Copy>(values: &[T], fallback: T) -> T {
    fallback
}

println!("{}", first_or(&[7, 8], 0));`,"7",["values.first() returns Option<&T>.","copied() turns Option<&T> into Option<T>.","unwrap_or supplies the fallback only for None."],String.raw`fn first_or<T: Copy>(values: &[T], fallback: T) -> T {
    values.first().copied().unwrap_or(fallback)
}

println!("{}", first_or(&[7, 8], 0));`),problem:"rlb-top-k"},{id:"rlm-11-lifetimes",title:"Mission 11 \xB7 Lifetimes are relationships",summary:"Read a lifetime as a proof that a reference remains valid, not as a duration you set with a timer. Use elision, annotate only when the relationship is ambiguous, and let borrowed structs stay borrowed.",level:"beginner",minutes:55,language:"rust",tags:["Rust","Lifetimes","Borrowing","Elision","Structs"],objectives:["State the three lifetime elision rules and apply them to function signatures.","Return a reference that is tied to the correct input.","Store a borrowed slice in a struct with an explicit lifetime parameter."],sections:[e("A lifetime parameter is a relationship between references. `fn first_word(text: &str) -> &str` does not mean \u201Cthis reference lives for some number of seconds.\u201D It means the returned reference is valid for no longer than the input it points into. The compiler can infer that relationship because there is one input reference and one output reference; the elision rules fill in the same lifetime on both sides. Once you read lifetimes as \u201Cthis borrow is valid while that borrow is valid,\u201D the annotation syntax becomes a way to name a proof rather than a mysterious extra type."),e("Elision has three practical rules. Each input reference gets its own distinct lifetime. If there is exactly one input lifetime, it is assigned to every output reference. If there is a `&self` or `&mut self` receiver, its lifetime is assigned to every output reference. When two input references could both feed the output, the compiler refuses to guess: `fn longest(left: &str, right: &str) -> &str` needs an explicit `'a` because the result may borrow from either argument. The annotation does not extend any value\u2019s life; it tells the compiler which input the output is allowed to depend on."),e("A struct that holds a reference needs a lifetime parameter because the struct cannot outlive the data it points at. `struct Excerpt<'a> { text: &'a str }` reads as: an Excerpt is valid only while the borrowed text is valid. An `impl` block must repeat the parameter: `impl<'a> Excerpt<'a>`. This is not extra ceremony for its own sake; it lets the compiler reject an Excerpt that escapes the String it borrows from. The alternative is to store an owned String, which trades the borrow for an allocation and removes the lifetime."),e("`'static` means the reference can live for the entire program, not that every value must. String literals are `'static` because they are embedded in the binary. A `Box::leak` also produces a `'static` reference, but leaking memory to satisfy a lifetime is usually a design smell. Most functions should be generic over a lifetime rather than require `'static`. Return owned data when the result must outlive its source; return a borrowed slice when the caller still owns the source and a view is the honest shape of the result."),t(String.raw`fn first_word(text: &str) -> &str {
    text.split_whitespace().next().unwrap_or("")
}

fn main() {
    let sentence = String::from("borrow the relationship");
    let word = first_word(&sentence);
    println!("{word}");
}`,"One input reference and one output reference: elision makes both the same lifetime. The returned slice points into sentence, so sentence must stay alive while word is used."),t(String.raw`struct Excerpt<'a> {
    text: &'a str,
}

impl<'a> Excerpt<'a> {
    fn first_line(&self) -> &str {
        self.text.lines().next().unwrap_or("")
    }
}

fn main() {
    let source = String::from("Rust\nborrowed");
    let excerpt = Excerpt { text: &source };
    println!("{}", excerpt.first_line());
}`,"The struct borrows source. It cannot outlive source, and the compiler enforces that without copying the text."),d(String.raw`fn greeting(prefix: &str) -> &str {
    let text = format!("{prefix} hello");
    text.as_str()
}

fn main() {
    println!("{}", greeting("say"));
}`,"E0515: cannot return value referencing local variable `text`. The String is dropped at the end of greeting, so the returned slice would point at freed memory. Return String, or return a slice borrowed from an input that outlives the call."),u("Under the hood: lifetimes are erased","Lifetimes exist in the type system and the borrow checker, but they have no runtime representation. A reference is a pointer; a lifetime is a proof obligation about that pointer. The compiler checks the obligation using a liveness analysis over MIR, then erases the lifetime before code generation. This is why adding a lifetime annotation cannot make a dangling pointer safe: it only lets you express the relationship the compiler must prove. `'static` is a particular lifetime that outlives every other; it is not a garbage collector and it does not keep anything alive."),p(["Write first_word and call it; then change the signature to two input references and add the lifetime annotation the compiler requests.","Create an Excerpt from a String, print it, then try to use the Excerpt after dropping the String and read E0597.","Store a `&str` in a struct without a lifetime parameter on purpose; read E0106 and add the parameter.","Return an owned String from one function and a borrowed slice from another; explain which caller can keep the result longer."]),i("Lab \xB7 Return the slice, not a temporary","Fix first_word so it returns a view into the input. The program should print hello.",String.raw`fn first_word(text: &str) -> &str {
    let word = text.split_whitespace().next().unwrap_or("");
    word.to_string().as_str()
}

println!("{}", first_word("hello borrowed world"));`,"hello",["to_string creates a temporary String that is dropped at the end of the expression.","The split_whitespace result already borrows from text.","Return word directly."],String.raw`fn first_word(text: &str) -> &str {
    let word = text.split_whitespace().next().unwrap_or("");
    word
}

println!("{}", first_word("hello borrowed world"));`,"A borrowed slice must point at data that outlives the function. Returning `word` keeps the pointer into the caller\u2019s string; allocating a temporary makes the pointer dangle."),i("Lab \xB7 A borrowed excerpt","Give Excerpt the lifetime it needs. The program should print Rust without copying the source text.",String.raw`struct Excerpt {
    text: &str,
}

impl Excerpt {
    fn first_line(&self) -> &str {
        self.text.lines().next().unwrap_or("")
    }
}

let source = String::from("Rust\nborrowed");
let excerpt = Excerpt { text: &source };
println!("{}", excerpt.first_line());`,"Rust",["A struct field that is a reference needs a lifetime parameter.","The impl block must mention the same parameter.","The compiler only needs to know that text lives at least as long as the Excerpt."],String.raw`struct Excerpt<'a> {
    text: &'a str,
}

impl<'a> Excerpt<'a> {
    fn first_line(&self) -> &str {
        self.text.lines().next().unwrap_or("")
    }
}

let source = String::from("Rust\nborrowed");
let excerpt = Excerpt { text: &source };
println!("{}", excerpt.first_line());`,"The lifetime parameter is the struct\u2019s way of saying \u201CI borrow this text.\u201D It prevents the Excerpt from being used after the source String is dropped."),a("How many input lifetimes does `fn longest(left: &str, right: &str) -> &str` have before elision?",["One shared lifetime","Two distinct lifetimes","None","One static lifetime"],1,"Each input reference gets its own lifetime. Because the output could borrow from either input, elision cannot choose and an explicit annotation is required."),a("What does `'static` actually promise?",["The value is immortal","The reference can be valid for the entire program if needed","The value is heap allocated","The compiler will never free it"],1,"It is a lifetime bound, not a memory-management strategy. String literals satisfy it; an ordinary local String does not."),h("Why does returning a reference to a local String fail, and what are the two honest repairs?","The local String is dropped when the function returns, so a reference to its buffer would dangle. Return an owned String, or accept a reference from the caller and return a slice tied to that input with an explicit lifetime relationship. The first allocates; the second borrows, and both communicate who owns the data.","Ask what owns the bytes after the function returns."),_(["Minutes 0-10: run both correct examples and identify which value each returned reference borrows from.","Minutes 10-25: write longest with two inputs and add the lifetime annotation; test equal and unequal words.","Minutes 25-35: complete the borrowed excerpt lab, then try to use the excerpt after dropping source.","Minutes 35-45: solve the borrowed first-word problem and explain why the helper can borrow while the judged wrapper returns String.","Minutes 45-55: answer the retrieval prompt and state why a lifetime annotation cannot extend a value\u2019s life."]),f("chapter 10.3","Section 10.3 covers lifetime annotations, elision, and borrowed structs.")],checkpoint:m("Fix longest so it returns the longer of the two words. The program should print hello.",String.raw`fn longest<'a>(left: &'a str, right: &'a str) -> &'a str {
    left
}

println!("{}", longest("hi", "hello"));`,"hello",["Both inputs share the same lifetime parameter.","Compare the byte lengths.","Return whichever reference is longer; both are valid for 'a."],String.raw`fn longest<'a>(left: &'a str, right: &'a str) -> &'a str {
    if left.len() >= right.len() {
        left
    } else {
        right
    }
}

println!("{}", longest("hi", "hello"));`),problem:"rlb-first-word"},{id:"rlm-12-tests-clippy",title:"Mission 12 \xB7 Evidence, lints, and idiomatic repairs",summary:"Turn a claim about behaviour into an executable test, and treat a lint as a smaller, clearer version of the same logic. Learn the test harness, assertion design, and the clippy habits that prevent whole classes of bugs.",level:"beginner",minutes:55,language:"rust",tags:["Rust","Testing","Clippy","Assertions","Idioms"],objectives:["Write a unit test module that exercises a function through its public behaviour.","Choose assertions that fail for the intended reason, including panic tests.","Recognize common clippy repairs such as is_empty, iterator sums, and needless indexing."],sections:[e("A test is a small, repeatable experiment. It names a behaviour, supplies a concrete input, and asserts the result. The value is not the green checkmark; the value is the failure message you get when the behaviour changes. A test that only calls a function without asserting anything is not evidence. A test whose assertion is `assert!(true)` cannot fail. The first design question is therefore not \u201Cwhat code should I write?\u201D but \u201Cwhat observation would prove this code wrong?\u201D Write that observation down in the most direct form the language allows."),e("Unit tests live next to the code they describe, usually in a `#[cfg(test)] mod tests` block. The module is compiled only for tests, so it costs nothing in a release binary. `#[test]` marks a function that the harness calls. `assert!`, `assert_eq!`, and `assert_ne!` panic on failure and print the values involved; `assert_eq!` is usually better than a bare `assert!(left == right)` because the failure message shows both sides. `#[should_panic]` asserts that a panic occurs, optionally matching an expected substring. A test returning `Result<(), E>` may use `?` and fails when the error is returned."),e("Test the contract at its boundaries: the empty input, the single element, the maximum, the malformed value, and the case that used to be a bug. Add a regression test for every real failure you fix. Tests are not a substitute for types: if an invalid state can be made unrepresentable, prefer the type. Tests are also not a substitute for reading the code; they are a second, independent description of what you believe. Keep each test focused enough that its name and its assertion tell you what broke without opening a debugger."),e("Clippy is a collection of lints about idiom, correctness, and performance. A lint such as `len() > 0` \u2192 `!is_empty()` is not cosmetic: it points at a condition that is always true or a method that expresses intent more precisely. `needless_range_loop` often reveals that an index is unnecessary and an iterator would be safer. `redundant_clone` exposes an ownership decision that can be removed. Not every lint is worth obeying, but each one is a question. Fix the code when the lint reveals a simpler truth; allow the lint locally with a comment when the alternative is genuinely clearer."),t(String.raw`fn clamp(value: i32, min: i32, max: i32) -> i32 {
    value.max(min).min(max)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn clamps_both_ends() {
        assert_eq!(clamp(12, 0, 10), 10);
        assert_eq!(clamp(-2, 0, 10), 0);
        assert_eq!(clamp(5, 0, 10), 5);
    }
}

fn main() {
    println!("{}", clamp(12, 0, 10));
}`,"The test module can see the parent scope through `use super::*`. Each assertion names one boundary; a failure identifies which end broke."),t(String.raw`fn total(values: &[i32]) -> i32 {
    values.iter().sum()
}

fn main() {
    let values = [3, 4, 5];
    println!("{}", total(&values));
}`,"The iterator sum is shorter than a manual index loop and cannot go out of bounds. This is the kind of repair clippy\u2019s needless_range_loop points toward."),d(String.raw`fn double(value: i32) -> i32 {
    value * 2
}

fn main() {
    assert_eq!(double("2"), 4);
}`,"E0308: a test assertion is ordinary type-checked code. A string literal is not an i32; parse it before asserting. The compiler catches the mistake before the test ever runs."),u("Under the hood: a separate test binary","`cargo test` builds a test harness crate with a generated main that discovers `#[test]` functions, runs them (in parallel by default), captures their output, and reports failures. `#[cfg(test)]` removes the module from non-test builds. Each integration test file under tests/ becomes its own crate that links your library as an external dependency. `cargo test --release` changes optimization and can expose timing or overflow differences; `cargo test -- --nocapture` shows output from passing tests. Clippy runs as a separate compiler driver and can inspect code that never runs."),p(["Write a test for a function that returns the larger of two integers; include an equal case.",'Add `#[should_panic(expected = "out of range")]` to a test and make the function panic with that message.',"Run the same test module after changing one expected value; read the assertion output before fixing it.","Take a manual index loop and rewrite it with iterators, then run clippy mentally: what would the lint say?"]),i("Lab \xB7 Repair the assertions","The clamp function is correct, but the first assertion expects the wrong result. Fix the assertion so the program prints ok.",String.raw`fn clamp(value: i32, min: i32, max: i32) -> i32 {
    value.max(min).min(max)
}

assert_eq!(clamp(12, 0, 10), 12);
assert_eq!(clamp(-2, 0, 10), 0);
assert_eq!(clamp(5, 0, 10), 5);
println!("ok");`,"ok",["clamp has three boundaries: above max, below min, and inside.","The upper bound for this call is 10.","The failing assertion should expect 10, not 12."],String.raw`fn clamp(value: i32, min: i32, max: i32) -> i32 {
    value.max(min).min(max)
}

assert_eq!(clamp(12, 0, 10), 10);
assert_eq!(clamp(-2, 0, 10), 0);
assert_eq!(clamp(5, 0, 10), 5);
println!("ok");`,"An assertion is a claim about a specific boundary. When the claim and the implementation disagree, decide which one expresses the intended contract before changing either."),i("Lab \xB7 Restore the empty branch","The condition len() >= 0 is always true, so this program indexes an empty vector and panics. Make it print empty.",String.raw`let values: Vec<i32> = vec![];
if values.len() >= 0 {
    println!("{}", values[0]);
} else {
    println!("empty");
}`,"empty",["A length cannot be negative, so the condition has no useful false branch.","Check emptiness directly with is_empty().","Only index after proving the vector has an element."],String.raw`let values: Vec<i32> = vec![];
if values.is_empty() {
    println!("empty");
} else {
    println!("{}", values[0]);
}`,"Idiomatic code often removes a whole class of bug. is_empty expresses the question you actually mean, and the branch order keeps the indexing on the proven path."),a("What does #[cfg(test)] do to a module?",["Runs it in release builds","Compiles it only for test builds","Makes every function public","Disables assertions"],1,"The module is omitted from normal builds but included in the test harness build."),a("Why is assert_eq! usually better than assert!(left == right)?",["It is faster","It prints both values on failure","It cannot panic","It works only with strings"],1,"The equality macro includes the left and right values in the failure message, which shortens debugging."),h("You are fixing a bug in a parser. What two tests should you add before and after the change, and why should one of them fail first?","Add a test for the reported failing input (the regression) and a nearby boundary or valid case that must keep working. Run the regression before the fix to prove the test can fail; a test that passes both before and after does not demonstrate the bug. After the fix, both should pass, and the regression remains as executable evidence.","A test that never failed has not proved it can detect the bug."),_(["Minutes 0-10: run the clamp test module and change one expected value to see the assertion output.","Minutes 10-25: write three tests for a small function, including an empty or boundary input.","Minutes 25-40: fix both labs and explain which lint or assertion clue led to each repair.","Minutes 40-50: solve the median problem, then add one boundary case to the model tests mentally.","Minutes 50-55: answer the retrieval prompt and name one lint you would allow with a comment."]),f("chapter 11 and appendix D","Chapter 11 covers tests; appendix D covers useful development tools including clippy.")],checkpoint:m("The sum helper is correct, but the assertion expects 7. Fix the expectation so the program prints tests pass.",String.raw`fn sum(values: &[i32]) -> i32 {
    values.iter().sum()
}

assert_eq!(sum(&[1, 2, 3]), 7);
println!("tests pass");`,"tests pass",["Add the three values by hand before trusting either number.","The correct total is 6.","The assertion should describe the contract, not the bug."],String.raw`fn sum(values: &[i32]) -> i32 {
    values.iter().sum()
}

assert_eq!(sum(&[1, 2, 3]), 6);
println!("tests pass");`),problem:"rlb-test-median"},{id:"rlm-13-iterators",title:"Mission 13 \xB7 Iterator pipelines",summary:"Build transformations as lazy adapter chains and choose the consumer that produces the result. Learn ownership at the iterator boundary, Result-aware collection, and when a pipeline is clearer than a loop.",level:"intermediate",minutes:60,language:"rust",tags:["Rust","Iterators","Closures","Collect","Result"],objectives:["Distinguish lazy adapters from consuming operations and predict when work happens.","Choose iter, iter_mut, or into_iter from the ownership the pipeline needs.","Use collect with Result to stop at the first error, and use filter_map for intentional skips."],sections:[e("An iterator is a state machine that produces a sequence of items. Adapters such as `map`, `filter`, `take`, and `zip` wrap one iterator in another and do no work when constructed. They are lazy descriptions. A consumer such as `sum`, `collect`, `count`, `find`, or `for` drives the state machine and requests items. This split is the core mental model: adapters are a plan, consumers execute it. A pipeline with no consumer compiles with a warning and produces nothing, which is exactly what laziness means. Once you can see where the driving happens, iterator chains become easier to debug than loops, not harder."),e("Ownership is decided at the start of the chain. `values.iter()` yields shared references, so the vector remains usable after the pipeline. `values.iter_mut()` yields mutable references and requires a mutable binding, allowing in-place edits. `values.into_iter()` consumes the collection and yields owned values, which is the right choice when the result should own each element or when the collection is no longer needed. Inside `map`, the closure receives the item type the iterator yields. If the item is `&String`, calling `to_uppercase()` produces a new String without moving the original; if the iterator yields `String`, the closure owns it and can move it into the result."),e("`collect` is generic over the target container, so the destination type must be known. `let squares: Vec<i32> = ...collect();` or turbofish `collect::<Vec<_>>()` supplies it. Collecting into a `Result<Vec<T>, E>` stops at the first `Err` and returns it; this is the iterator equivalent of `?` across a whole sequence. Collecting into `Option<Vec<T>>` behaves the same for `None`. `filter_map` is for cases where a missing item is not an error: return `Some(value)` to keep it or `None` to skip it. The distinction between \u201Cthis input is invalid\u201D and \u201Cthis input is irrelevant\u201D should be visible in the type."),e("Iterators are not automatically faster than loops, but they remove index bookkeeping and make the intent local. The standard library specializes many chains, and the compiler can inline closures. A manual index loop that pushes into a vector may allocate the same way `collect` does, while `with_capacity` can avoid reallocation when the length is known. Use a loop when the body needs complex control flow, early exits with multiple conditions, or mutation of several collections at once. Use an iterator when the operation is a sequence of transformations and one final reduction. The best style is the one whose shape matches the data flow."),t(String.raw`fn main() {
    let values = vec![1, 2, 3, 4, 5];
    let squares_of_evens: Vec<i32> = values
        .iter()
        .filter(|value| **value % 2 == 0)
        .map(|value| value * value)
        .collect();
    println!("{squares_of_evens:?}");
    println!("{values:?}");
}`,"filter yields references, so the closure sees &&i32 and the map closure sees &i32. iter borrows the vector, which is why values is still printable afterward."),t(String.raw`fn main() {
    let inputs = ["1", "x", "3"];
    let parsed: Result<Vec<i32>, _> = inputs
        .iter()
        .map(|text| text.parse::<i32>())
        .collect();
    match parsed {
        Ok(values) => println!("{values:?}"),
        Err(_) => println!("invalid"),
    }
}`,"Collecting into Result short-circuits at the first parse failure. The pipeline does not need a manual loop or a mutable error flag."),d(String.raw`fn main() {
    let values = vec![1, 2, 3];
    let doubled: Vec<i32> = values.into_iter().map(|value| value * 2).collect();
    println!("{values:?}");
}`,"E0382: borrow of moved value: `values`. into_iter consumes the vector, so the later print cannot use it. Use iter() and dereference, or print before the pipeline."),u("Under the hood: adapters are zero-sized descriptions","Most adapters are small structs holding the previous iterator and a closure. `map` stores a closure; `filter` stores a predicate; neither loops until a consumer calls `next`. The chain is a nested state machine, and each `next` call threads through the layers. The optimizer often inlines the whole chain, which is why iterator code can match a hand-written loop. `collect` uses size hints to reserve capacity when it can. Lazy does not mean free: a closure that allocates still allocates, and a chain with several passes still performs each pass."),p(["Take a vector and produce a Vec of squares with iter, map, and collect; then print the original to prove it was borrowed.","Rewrite a manual index loop that sums only odd values as filter plus sum.",'Collect `["1", "x", "3"]` into `Result<Vec<i32>, _>` and inspect which input stops the pipeline.',"Use filter_map to parse only the valid values and count them; explain why this is not the same as collecting a Result."]),i("Lab \xB7 Filter, then square","Turn the loop into an iterator pipeline that keeps even values and squares them. The program should print [4, 16].",String.raw`let values = vec![1, 2, 3, 4, 5];
let mut output = Vec::new();
for value in values {
    if value % 2 == 0 {
        output.push(value);
    }
}
println!("{output:?}");`,"[4, 16]",["A filter keeps only even values.","A map transforms each remaining value.","Collect the result into a Vec<i32>."],String.raw`let values = vec![1, 2, 3, 4, 5];
let output: Vec<i32> = values
    .iter()
    .filter(|value| **value % 2 == 0)
    .map(|value| value * value)
    .collect();
println!("{output:?}");`,"The pipeline preserves the order of the input and borrows values. Each stage describes one transformation, so the loop bookkeeping disappears."),i("Lab \xB7 Count the valid inputs","The program should count how many of the inputs parse successfully. It should print 2, not panic on x.",String.raw`let inputs = ["1", "x", "3"];
let mut total = 0;
for input in inputs {
    total += input.parse::<i32>().unwrap();
}
println!("{total}");`,"2",["Parsing returns a Result that can fail.","filter_map turns each item into Some(value) or None.","Count the remaining items with count()."],String.raw`let inputs = ["1", "x", "3"];
let valid = inputs
    .iter()
    .filter_map(|input| input.parse::<i32>().ok())
    .count();
println!("{valid}");`,"filter_map expresses \u201Cskip the irrelevant inputs\u201D without panicking. If the invalid input were an error instead, collecting into Result would be the honest choice."),a("When does a map adapter actually execute its closure?",["When map is called","When a consumer requests an item","When the program starts","When collect allocates its first byte"],1,"Adapters are lazy; the consumer drives next and therefore drives the closures."),a("What does collect::<Result<Vec<i32>, _>>() do with a failing parse?",["Skips the failure and keeps going","Returns the first error and stops collecting","Puts a zero in the vector","Panics"],1,"The Result collection short-circuits on the first Err, preserving the error type."),h("Explain the difference between `iter`, `iter_mut`, and `into_iter`, and which one a pipeline should use if it must return owned Strings.","iter yields shared references and leaves the collection usable. iter_mut yields exclusive references and allows mutation. into_iter consumes the collection and yields owned values. A pipeline that must return owned Strings should use into_iter when the source is no longer needed, or clone explicitly while borrowing if it is. The choice is an ownership decision at the start of the chain, not a detail inside map.","Name who owns the collection after the pipeline finishes."),_(["Minutes 0-10: run both correct examples and add a print after the borrowed pipeline to prove the vector survives.","Minutes 10-25: rewrite one loop from an earlier mission as adapters plus a consumer.","Minutes 25-40: complete both labs and explain why filter_map is not a Result collection.","Minutes 40-50: solve the even-squares problem with one iterator pipeline and no output buffer mutation.","Minutes 50-60: answer the retrieval prompt and name one case where a loop is clearer than a chain."]),f("chapter 13","Chapter 13 covers closures, iterators, and the performance of iterator chains.")],checkpoint:m("Make the pipeline sum the squares of odd values. The program should print 35.",String.raw`let total: i32 = [1, 2, 3, 4, 5]
    .iter()
    .filter(|value| **value % 2 == 0)
    .map(|value| value * value)
    .sum();
println!("{total}");`,"35",["Odd values have remainder 1 when divided by 2.","The filter predicate receives a reference to the item.","Squares are 1, 9, and 25."],String.raw`let total: i32 = [1, 2, 3, 4, 5]
    .iter()
    .filter(|value| **value % 2 == 1)
    .map(|value| value * value)
    .sum();
println!("{total}");`),problem:"rlb-even-squares"},{id:"rlm-14-smart-pointers",title:"Mission 14 \xB7 Smart pointers and shared state",summary:"Choose Box, Rc, RefCell, and Cow from the ownership problem rather than from the type name. Learn indirection, shared ownership, runtime borrow checks, and the cost of each escape hatch.",level:"intermediate",minutes:60,language:"rust",tags:["Rust","Box","Rc","RefCell","Cow","Ownership"],objectives:["Use Box to give a recursive type a finite size and to move large values behind a pointer.","Explain when Rc is appropriate, how Rc::clone differs from a deep clone, and why RefCell adds runtime checks.","Choose Cow or an owned value when a borrow cannot outlive its source."],sections:[e("A smart pointer is a value that owns another value and adds behaviour on top of the pointer. `Box<T>` owns a heap allocation, gives the pointee a stable address, and makes a recursive type finite: an enum variant that contains `Box<Tree>` stores a pointer instead of another Tree inline. `Rc<T>` adds shared ownership with a reference count, so several owners can keep the same allocation alive; the count is not atomic, so Rc is for single-threaded sharing. `Arc<T>` is the thread-safe counterpart. The pointer type is a statement about who may own the value and what the program is allowed to do with it."),e("Ownership and mutability are separate decisions. Rc lets you share ownership but does not let you mutate through a shared Rc. If shared mutation is genuinely required, `Rc<RefCell<T>>` combines shared ownership with a runtime borrow checker: `borrow()` returns a shared guard, `borrow_mut()` returns an exclusive guard, and trying to hold both at once panics. That panic is the trade: the compiler could not prove exclusivity, so the program checks at runtime. Reach for RefCell when the borrowing pattern is dynamic or interior mutability is required by an API; do not use it to silence a borrow error you have not understood."),e("A deep clone of a String copies its bytes. `Rc::clone` copies only the pointer and increments the count, which is O(1) and leaves both handles pointing at the same allocation. The `Rc` name is easy to misread: `value.clone()` on an `Rc<T>` is a shallow handle clone, not a clone of T. If you need a separate T, call `(*value).clone()` or `Rc::try_unwrap` when there is exactly one owner. Strong counts, weak counts, and cycles matter: two Rc values pointing at each other keep the count above zero forever. Weak references break cycles when the relationship is not ownership."),e("`Cow<'a, str>` means clone-on-write: it holds either a borrowed `&str` or an owned String, and `to_mut()` clones only when mutation is requested. It is useful when most inputs can be returned unchanged and only some need allocation. The lifetime parameter is the price: a Cow cannot outlive the borrowed data it may contain. When the result must be independent of the input, return an owned String and skip the complexity. Smart pointers are tools for specific ownership shapes, not a hierarchy of sophistication."),t(String.raw`enum Tree {
    Leaf(i32),
    Node(Box<Tree>, Box<Tree>),
}

fn total(tree: &Tree) -> i32 {
    match tree {
        Tree::Leaf(value) => *value,
        Tree::Node(left, right) => total(left) + total(right),
    }
}

fn main() {
    let tree = Tree::Node(
        Box::new(Tree::Leaf(2)),
        Box::new(Tree::Leaf(4)),
    );
    println!("{}", total(&tree));
}`,"Without Box, Node would contain two Trees inline and the type would have infinite size. Box breaks the recursion by storing a pointer."),t(String.raw`use std::cell::RefCell;
use std::rc::Rc;

fn main() {
    let value = Rc::new(RefCell::new(1));
    let shared = Rc::clone(&value);
    *shared.borrow_mut() += 1;
    println!("{} {}", value.borrow(), Rc::strong_count(&value));
}`,"Rc shares ownership; RefCell allows mutation through a shared handle. The runtime guard enforces the same exclusivity rule the compiler enforces for &mut."),d(String.raw`enum List {
    Cons(i32, List),
    Nil,
}

fn main() {
    let list = List::Cons(1, List::Nil);
    println!("{}", matches!(list, List::Cons(_, _)));
}`,"E0072: recursive type List has infinite size. A Cons stores another List directly, so the compiler cannot compute a finite layout. Use Box<List> in the recursive field."),u("Under the hood: counts, guards, and heap layout","Box is a single non-null pointer with ownership; dereferencing is a load. Rc stores strong and weak counts next to the value in a heap allocation; cloning increments the strong count, dropping decrements it, and the value is freed when both counts reach zero. RefCell stores a borrow flag and panics when a mutable borrow overlaps any other borrow. Arc uses atomic counters, which are correct across threads but more expensive than Rc\u2019s plain counters. Cow stores an enum of borrowed and owned variants and clones only on to_mut."),p(["Build a recursive Tree with and without Box; read E0072 before adding the indirection.","Clone an Rc and print Rc::strong_count before and after the clone; then drop the clone and print again.","Create an Rc<RefCell<Vec<i32>>>, push through one handle, and read through another.","Write a function returning Cow<str> that borrows a trimmed input when no change is needed and allocates only when it must."]),i("Lab \xB7 Give the tree a finite size","The recursive Tree does not compile. Add the indirection it needs while keeping the total correct. The program should print 6.",String.raw`enum Tree {
    Leaf(i32),
    Node(Tree, Tree),
}

fn total(tree: &Tree) -> i32 {
    match tree {
        Tree::Leaf(value) => *value,
        Tree::Node(left, right) => total(left) + total(right),
    }
}

let tree = Tree::Node(Tree::Leaf(2), Tree::Leaf(4));
println!("{}", total(&tree));`,"6",["A recursive enum variant cannot contain itself by value.","Box<Tree> stores a pointer and gives the enum a finite size.","Construct the children with Box::new."],String.raw`enum Tree {
    Leaf(i32),
    Node(Box<Tree>, Box<Tree>),
}

fn total(tree: &Tree) -> i32 {
    match tree {
        Tree::Leaf(value) => *value,
        Tree::Node(left, right) => total(left) + total(right),
    }
}

let tree = Tree::Node(Box::new(Tree::Leaf(2)), Box::new(Tree::Leaf(4)));
println!("{}", total(&tree));`,"Box is indirection with ownership. It makes recursive data possible because the recursive field is pointer-sized, and the allocation lives until the Box is dropped."),i("Lab \xB7 Share a mutable counter","The program needs shared ownership and mutation through a clone. Make it print 1.",String.raw`use std::rc::Rc;

let count = Rc::new(0);
let shared = Rc::clone(&count);
*shared += 1;
println!("{}", count);`,"1",["Rc<i32> allows shared ownership, not mutation.","Wrap the integer in RefCell to get interior mutability.","borrow_mut() gives a mutable guard; dereference it to add one."],String.raw`use std::cell::RefCell;
use std::rc::Rc;

let count = Rc::new(RefCell::new(0));
let shared = Rc::clone(&count);
*shared.borrow_mut() += 1;
println!("{}", count.borrow());`,"Rc answers \u201Cwho owns this?\u201D and RefCell answers \u201Cwho may borrow it now?\u201D Combining them is a deliberate runtime trade, not a default."),a("Why does a recursive enum need Box or another indirection?",["To make it thread-safe","To give the recursive field a finite size","To clone it faster","To allow pattern matching"],1,"A value cannot contain itself by value; a pointer-sized field breaks the infinite layout."),a("What is the difference between Rc::clone and cloning the inner value?",["Rc::clone copies the pointer and increments the count","Rc::clone deep-copies the allocation","They are identical","Rc::clone requires a mutable borrow"],0,"Rc::clone is a shallow handle clone, O(1), while cloning the inner value duplicates its data."),h("You need two parts of a single-threaded program to share a Vec and both may push to it. Which combination of smart pointers expresses that, and what runtime failure must you accept?","Use Rc<RefCell<Vec<T>>>: Rc provides shared ownership of one allocation, and RefCell permits mutation through shared handles with runtime borrow checking. The cost is that overlapping borrows panic instead of being rejected at compile time, and Rc is not thread-safe. If the sharing crosses threads, replace Rc with Arc and use Mutex or another synchronization primitive.","Separate ownership from mutability before choosing the types."),_(["Minutes 0-10: run the recursive tree and the Rc<RefCell> example; change one value and predict the count.","Minutes 10-25: add a third leaf to the tree and verify the total by hand.","Minutes 25-40: complete both labs and explain what each pointer type contributed.","Minutes 40-50: solve the shared-total problem and say where each RefCell borrow ends.","Minutes 50-60: answer the retrieval prompt and name one place where Cow would avoid an allocation."]),f("chapters 15 and 16.3","Chapter 15 covers Box, Rc, RefCell, and interior mutability; 16.3 covers shared-state concurrency with Arc and Mutex.")],checkpoint:m("Make the program print 2 by sharing ownership of the same Rc. Do not deep-clone the integer.",String.raw`use std::rc::Rc;

let value = Rc::new(5);
let shared = value;
println!("{}", Rc::strong_count(&value));`,"2",["Assigning an Rc moves it unless you clone the handle.","Rc::clone is the shallow clone that increments the strong count.","The original binding must remain usable for the final count."],String.raw`use std::rc::Rc;

let value = Rc::new(5);
let shared = Rc::clone(&value);
println!("{}", Rc::strong_count(&value));`),problem:"rlb-shared-total"},{id:"rlm-15-threads-macros",title:"Mission 15 \xB7 Threads, channels, and macros",summary:"Move owned work into threads, join it, and send values through channels without sharing unsafely. Then write a declarative macro that expands to ordinary Rust and know when a function is the better tool.",level:"intermediate",minutes:60,language:"rust",tags:["Rust","Threads","Channels","Macros","Concurrency"],objectives:["Spawn threads with move closures, join handles, and reason about ownership across thread boundaries.","Use mpsc channels for message passing and Arc<Mutex<T>> for shared mutable state.","Write a small macro_rules macro and explain why a function would be insufficient at that call site."],sections:[e("A thread is an independent stack of execution. `thread::spawn` takes a closure and returns a `JoinHandle<T>`; the handle\u2019s `join` waits for the thread to finish and returns the closure\u2019s result. Spawning often requires a `move` closure because the thread may outlive the function that created it; without the move, the closure would borrow a local that could be dropped first. The compiler enforces this with E0373. Moving a value into a thread transfers ownership, so the main thread can no longer use that value unless it cloned an Rc/Arc handle or sent a copy."),e("Message passing avoids shared mutable state. `mpsc::channel` creates a transmitter and a receiver; `send` moves a value into the channel, and `recv` blocks until a value arrives or every sender is dropped. Cloning the transmitter lets several producers feed one consumer. The receiver is not Sync, so it is usually owned by one thread. When the last sender goes out of scope, the channel closes and iteration over the receiver ends. This shutdown rule is a feature: the receiver does not need a separate \u201Cdone\u201D flag if the senders\u2019 lifetimes are designed correctly."),e("Shared state uses `Arc<Mutex<T>>` in the simplest cross-thread case. Arc is the atomic reference count that can cross threads; Mutex ensures only one thread accesses T at a time. `lock()` returns a guard that releases the mutex when dropped, including during unwinding. Keep the guard\u2019s scope as short as possible: holding a lock while doing I/O or calling arbitrary code serializes the whole program and invites deadlocks. If threads only need to send results, channels are usually simpler than a shared Mutex. Reach for shared state when many threads must observe and update the same structure, not merely report a result."),e("A declarative macro matches syntax and expands to Rust. `macro_rules!` patterns can bind expressions, types, identifiers, or token trees, and repetition such as `$( $item:expr ),*` builds a sequence. Macros are appropriate when the call site needs syntax a function cannot accept, when you are generating repeated implementations, or when a literal must be embedded in a way that preserves type information. A function is usually better: it has a type signature, participates in name resolution, can be documented normally, and produces better errors. Macros are compile-time code generation, not runtime magic, and they are harder to debug."),t(String.raw`use std::thread;

fn main() {
    let first = thread::spawn(|| 20);
    let second = thread::spawn(|| 22);
    let total = first.join().unwrap() + second.join().unwrap();
    println!("{total}");
}`,"Each closure returns an integer. join waits for the thread and unwraps its result; the two sums are combined on the main thread."),t(String.raw`use std::sync::mpsc;
use std::thread;

fn main() {
    let (sender, receiver) = mpsc::channel();
    thread::spawn(move || {
        sender.send(7).unwrap();
    });
    println!("{}", receiver.recv().unwrap());
}`,"The transmitter moves into the worker. When the worker ends, the sender is dropped, but the value was already sent and recv returns it."),d(String.raw`use std::thread;

fn main() {
    let name = String::from("rust");
    let worker = thread::spawn(|| println!("{name}"));
    worker.join().unwrap();
}`,"E0373: closure may outlive the current function, but it borrows name. Add move so the closure owns the String; otherwise the thread could outlive the binding."),u("Under the hood: stacks, channels, and expansion","Each spawned thread gets its own stack and is scheduled by the operating system. The closure and its captured values are moved into a heap-allocated context for the new thread. An mpsc channel is a queue with a sender count; recv blocks on an internal condition variable, and dropping the last sender wakes the receiver with a disconnect. Arc\u2019s count is atomic, so cloning and dropping are safe across threads but more expensive than Rc\u2019s non-atomic count. A macro expands before type checking: macro_rules matches token trees, then the generated tokens are parsed as ordinary Rust. Hygiene prevents most accidental name capture, but not all; keep expansions small and readable."),p(["Spawn two threads that return different integers, join both, and print their sum.","Create an mpsc channel, send three values from one worker, and receive them in a loop until the channel closes.","Wrap a counter in Arc<Mutex<i32>> and increment it from two threads; compare with sending partial sums through a channel.","Write a macro that builds a pair from two expressions; then write the same operation as a function and compare the call sites."]),i("Lab \xB7 Join both workers","The second worker is spawned but never joined. Make the program print 42.",String.raw`use std::thread;

let first = thread::spawn(|| 20);
let second = thread::spawn(|| 22);
println!("{}", first.join().unwrap());`,"42",["Each handle owns the result of one thread.","join returns a Result; unwrap gets the integer.","Add the two joined values before printing."],String.raw`use std::thread;

let first = thread::spawn(|| 20);
let second = thread::spawn(|| 22);
let total = first.join().unwrap() + second.join().unwrap();
println!("{total}");`,"Spawning is not the same as waiting. A JoinHandle is the proof that the thread exists; joining is how its result becomes available to the parent."),i("Lab \xB7 A pair macro","The macro expands to a sum, but the call site destructures a tuple. Make the program print 3 4.",String.raw`macro_rules! pair {
    ($left:expr, $right:expr) => {
        $left + $right
    };
}

let (left, right) = pair!(3, 4);
println!("{left} {right}");`,"3 4",["A tuple expression is written with parentheses and a comma.","The macro should preserve both expressions, not combine them.","The expansion must match the pattern on the left of the let."],String.raw`macro_rules! pair {
    ($left:expr, $right:expr) => {
        ($left, $right)
    };
}

let (left, right) = pair!(3, 4);
println!("{left} {right}");`,"A macro returns syntax, and that syntax has to fit the call site. Returning a tuple instead of a sum makes the destructuring pattern valid."),a("Why does a thread closure often need the move keyword?",["Threads cannot borrow values","The closure may outlive the function whose locals it captures","move makes the closure faster","It prevents panics"],1,"The thread may run after the creating function returns, so captured values must be owned rather than borrowed."),a("When does iteration over an mpsc receiver end?",["When the queue is empty","When every sender is dropped","When the receiver calls close","After ten seconds"],1,"The channel closes when the last sender is dropped, which lets a receiver loop terminate without a separate signal."),h("You need two worker threads to add their partial sums to one total. Compare a channel solution with an Arc<Mutex<i32>> solution and state one advantage of each.","A channel lets each worker own its partial sum and send it to the main thread; the main thread joins or receives and adds, so no lock is shared and the data flow is explicit. Arc<Mutex<i32>> lets both workers update one shared counter directly, which is convenient when many updates target the same structure but serializes those updates and risks lock contention or deadlock. Channels are usually better for reporting results; shared state is better for genuinely shared mutable data.","Ask whether the threads need to see the same value while running or only report a result."),_(["Minutes 0-10: run the thread and channel examples; add a second send and receive.","Minutes 10-25: write a worker that sums a chunk and sends the result; join the sender first, then receive.","Minutes 25-40: complete both labs and explain why the move keyword or tuple expansion was required.","Minutes 40-50: solve the parallel-sum problem and check that the result does not depend on join order.","Minutes 50-60: answer the retrieval prompt and name one task where a macro is genuinely better than a function."]),f("chapters 16 and 20.5","Chapter 16 covers threads, channels, and shared state; 20.5 covers macro_rules.")],checkpoint:m("The closure does not compile because it borrows the Arc. Make both threads increment the counter. The program should print 20.",String.raw`use std::sync::{Arc, Mutex};
use std::thread;

let counter = Arc::new(Mutex::new(0));
let mut handles = Vec::new();
for _ in 0..2 {
    let shared = Arc::clone(&counter);
    handles.push(thread::spawn(|| {
        *shared.lock().unwrap() += 10;
    }));
}
for handle in handles {
    handle.join().unwrap();
}
println!("{}", counter.lock().unwrap());`,"20",["The spawned closure may outlive the loop iteration.","Add move so shared is owned by the closure.","Each worker adds 10 through the mutex guard."],String.raw`use std::sync::{Arc, Mutex};
use std::thread;

let counter = Arc::new(Mutex::new(0));
let mut handles = Vec::new();
for _ in 0..2 {
    let shared = Arc::clone(&counter);
    handles.push(thread::spawn(move || {
        *shared.lock().unwrap() += 10;
    }));
}
for handle in handles {
    handle.join().unwrap();
}
println!("{}", counter.lock().unwrap());`),problem:"rlb-parallel-sum"},{id:"rlm-16-capstone",title:"Mission 16 \xB7 Capstone: a compiler-guided report",summary:"Build a small report pipeline that parses records, rejects malformed input, aggregates with a map, and emits deterministic output. Use errors, ownership, iterators, and tests as one design rather than separate topics.",level:"intermediate",minutes:75,language:"rust",tags:["Rust","Capstone","Parsing","BTreeMap","Errors","Tests"],objectives:["Design a small internal API whose error type names the ways parsing can fail.","Aggregate records with a BTreeMap and produce output that is stable regardless of input order.","Explain where ownership, borrowing, and allocation change as data crosses each boundary."],sections:[e("A capstone is where separate rules stop being separate. The report tool reads lines of the form `name:amount`, rejects malformed lines, sums amounts per name, and prints a deterministic result. Each requirement touches a different part of Rust: parsing returns a Result, the optional colon is an Option, the map owns its keys, the iterator pipeline consumes the map, and formatting allocates the output String. The design question is not \u201Cwhich syntax do I remember?\u201D but \u201Cwhat should each boundary own, and what should it refuse to accept?\u201D"),e("Start with the smallest internal contract. `parse_record(line: &str) -> Result<(&str, i32), RecordError>` borrows the name from the input and returns a small error enum for the two realistic failures: no colon and an invalid amount. The caller can decide whether a malformed line is fatal, skipped, or counted. If the whole report should fail on the first bad line, collect into `Result`; if malformed lines are noise, use `filter_map` or an explicit `continue`. Making that policy visible is more important than choosing the shortest implementation. A library should not silently discard errors the caller might care about."),e("Aggregate with a `BTreeMap<String, i32>` when output order is part of the contract. A HashMap is faster on average but iteration order is not guaranteed; sorting afterward restores determinism at the cost of an extra pass. The entry API expresses \u201Cinsert a default, then mutate\u201D in one lookup. Choosing `or_insert(0)` and adding avoids the classic bug of overwriting the first amount with the second. Own the key by converting `&str` to String because the map outlives the line buffer; borrow the amount only long enough to parse it. Every allocation in the map is justified by the lifetime of the data."),e("Test the pipeline at three levels. A parser test checks a valid record and each error variant. An aggregation test feeds several lines and asserts the exact formatted output. An integration-style test exercises the whole `run(lines) -> Result<String, ReportError>` function, including the decision to skip malformed records. The tests are the specification of the boundary: they make it hard to accidentally change duplicate handling or output order. Once those tests pass, the implementation can be refactored\u2014HashMap plus sort, BTreeMap, or a streaming writer\u2014without changing the contract. That is the difference between code that happens to work and a system that can be maintained."),t(String.raw`#[derive(Debug)]
enum RecordError {
    MissingColon,
    BadAmount,
}

fn parse_record(line: &str) -> Result<(&str, i32), RecordError> {
    let (name, amount) = line.split_once(':').ok_or(RecordError::MissingColon)?;
    let amount = amount.parse().map_err(|_| RecordError::BadAmount)?;
    Ok((name, amount))
}

fn main() {
    println!("{:?}", parse_record("ada:7"));
    println!("{:?}", parse_record("bad"));
}`,"The parser borrows the name from the input and returns a small error enum. The caller can choose whether to skip or propagate; the parser does not decide policy."),t(String.raw`use std::collections::BTreeMap;

fn report(lines: &[&str]) -> String {
    let mut totals = BTreeMap::new();
    for line in lines {
        if let Some((name, amount)) = line.split_once(':') {
            if let Ok(amount) = amount.parse::<i32>() {
                *totals.entry(name.to_string()).or_insert(0) += amount;
            }
        }
    }
    totals
        .into_iter()
        .map(|(name, total)| format!("{name}={total}"))
        .collect::<Vec<_>>()
        .join(";")
}

fn main() {
    println!("{}", report(&["ada:2", "rust:3", "ada:5"]));
}`,"The entry API accumulates instead of overwriting. BTreeMap makes the final order deterministic, and join builds the output once."),d(String.raw`fn main() {
    let value: i32 = "not a number".parse()?;
    println!("{value}");
}`,"E0277: the `?` operator cannot be used in a function returning (). main is a function like any other; return Result from it, or handle the error with match/unwrap."),u("Under the hood: boundaries, allocation, and determinism","A parsing boundary is where untrusted text becomes typed data. Returning borrowed names avoids allocation until the map needs an owned key. BTreeMap stores keys in sorted order and has O(log n) lookup; HashMap has O(1) average lookup but nondeterministic iteration. The formatted output allocates once for each entry and once for the final join. If the report were large, a streaming writer could avoid the intermediate Vec, but the contract would still need to define ordering. Determinism is a design property, not a formatting accident."),p(["Write parse_record and call it with a valid line, a missing colon, and a non-numeric amount.","Change the aggregation from BTreeMap to HashMap plus sort; verify the output is identical.","Add a test that feeds duplicate names and asserts that amounts are summed, not replaced.","Refactor run to return Result and decide whether one malformed line should fail the whole report or be skipped."]),i("Lab \xB7 Parse one record safely","parse_record should return an error for a missing colon or a bad amount instead of panicking. The program should print ada 7 true.",String.raw`fn parse_record(line: &str) -> Result<(&str, i32), String> {
    let (name, amount) = line.split_once(':').unwrap();
    let amount = amount.parse::<i32>().unwrap();
    Ok((name, amount))
}

let ok = parse_record("ada:7").unwrap();
let bad = parse_record("bad").is_err();
println!("{} {} {}", ok.0, ok.1, bad);`,"ada 7 true",["split_once returns Option<(&str, &str)>.","ok_or turns None into an error you choose.","map_err converts ParseIntError into your String error."],String.raw`fn parse_record(line: &str) -> Result<(&str, i32), String> {
    let (name, amount) = line
        .split_once(':')
        .ok_or_else(|| String::from("missing colon"))?;
    let amount = amount
        .parse::<i32>()
        .map_err(|_| String::from("bad amount"))?;
    Ok((name, amount))
}

let ok = parse_record("ada:7").unwrap();
let bad = parse_record("bad").is_err();
println!("{} {} {}", ok.0, ok.1, bad);`,"The parser now turns each failure into a value. The caller can skip, report, or propagate without the parser panicking on ordinary input."),i("Lab \xB7 Accumulate the report","The report currently overwrites ada\u2019s first amount. Make it sum duplicates and print ada=7;rust=3.",String.raw`use std::collections::BTreeMap;

let lines = ["ada:2", "rust:3", "ada:5", "bad"];
let mut totals = BTreeMap::new();
for line in lines {
    if let Some((name, amount)) = line.split_once(':') {
        if let Ok(amount) = amount.parse::<i32>() {
            totals.insert(name.to_string(), amount);
        }
    }
}
let report = totals
    .into_iter()
    .map(|(name, total)| format!("{name}={total}"))
    .collect::<Vec<_>>()
    .join(";");
println!("{report}");`,"ada=7;rust=3",["insert replaces an existing value.","entry gives you a mutable slot for the key.","Start the slot at zero and add the parsed amount."],String.raw`use std::collections::BTreeMap;

let lines = ["ada:2", "rust:3", "ada:5", "bad"];
let mut totals = BTreeMap::new();
for line in lines {
    if let Some((name, amount)) = line.split_once(':') {
        if let Ok(amount) = amount.parse::<i32>() {
            *totals.entry(name.to_string()).or_insert(0) += amount;
        }
    }
}
let report = totals
    .into_iter()
    .map(|(name, total)| format!("{name}={total}"))
    .collect::<Vec<_>>()
    .join(";");
println!("{report}");`,"Accumulation is not insertion. The entry API makes the default and the update one operation, so duplicate names add instead of replacing."),a("Why does the parser return a borrowed &str for the name rather than an owned String?",["Borrowing is always faster","The caller may not need to keep the name after parsing","String cannot be returned from a function","It makes the error type smaller"],1,"The parser does not decide storage policy. It can borrow while the input lives; the map converts to String only when it needs to outlive the line."),a("Why is BTreeMap a good fit for the report?",["It has O(1) lookup","Its iteration order is sorted and deterministic","It allows duplicate keys","It never allocates"],1,"Sorted iteration makes the output stable without a separate sort pass. HashMap would need sorting afterward."),h("Design the signature and error policy for a report function that reads lines. What should it own, what should it borrow, and when should one bad line stop the whole report?","A useful shape is `fn report(lines: &[String]) -> Result<String, ReportError>`, borrowing the input and owning the formatted output. The parser can return a small error enum; report decides whether a line error is fatal. If partial results are useful, skip malformed lines and document that policy; if data integrity matters, return the first error. Either way, duplicate handling and output ordering belong in the contract and in tests.","Decide the policy before choosing filter_map or collect::<Result<...>>."),_(["Minutes 0-15: write parse_record and exercise all three outcomes in a match.","Minutes 15-35: build the aggregation with BTreeMap and entry, then verify duplicate names.","Minutes 35-55: complete both labs and add one test for empty input and one for malformed input.","Minutes 55-70: solve the capstone-report problem and check that output order is stable.","Minutes 70-75: answer the retrieval prompt and state the one policy decision you would document first."]),f("chapters 8, 9, and 13","This capstone combines collections (8), error handling (9), and iterators (13).")],checkpoint:m("The accumulator starts each key at the current amount and never adds. Make it print 10.",String.raw`use std::collections::BTreeMap;

let lines = ["x:4", "x:6"];
let mut totals = BTreeMap::new();
for line in lines {
    let (name, amount) = line.split_once(':').unwrap();
    let amount = amount.parse::<i32>().unwrap();
    totals.insert(name, amount);
}
println!("{}", totals["x"]);`,"10",["insert replaces the previous value for a key.","entry returns a slot you can mutate.","Use or_insert(0) and add the amount to the slot."],String.raw`use std::collections::BTreeMap;

let lines = ["x:4", "x:6"];
let mut totals = BTreeMap::new();
for line in lines {
    let (name, amount) = line.split_once(':').unwrap();
    let amount = amount.parse::<i32>().unwrap();
    *totals.entry(name).or_insert(0) += amount;
}
println!("{}", totals["x"]);`),problem:"rlb-capstone-report"}];var E="__CODEFIELD_RUSTLINGS_PASS__",S=[{id:"intro",folder:"00_intro",title:"Welcome to Rustlings",book:"Introduction",blurb:"Meet the exercise loop and make a program print exactly what you intend.",exercises:[{name:"intro1",file:"00_intro/intro1.rs",kind:"main",tests:0,starter:`// TODO: We sometimes encourage you to keep trying things on a given exercise
// even after you already figured it out. If you got everything working and feel
// ready for the next exercise, enter \`n\` in the terminal.
//
// The exercise file will be reloaded when you change one of the lines below!
// Try adding a new \`println!\` and check the updated output in the terminal.

fn __cf_original_main() {
    println!(r#"       Welcome to...                      "#);
    println!(r#"                 _   _ _                  "#);
    println!(r#"  _ __ _   _ ___| |_| (_)_ __   __ _ ___  "#);
    println!(r#" | '__| | | / __| __| | | '_ \\ / _\` / __| "#);
    println!(r#" | |  | |_| \\__ \\ |_| | | | | | (_| \\__ \\ "#);
    println!(r#" |_|   \\__,_|___/\\__|_|_|_| |_|\\__, |___/ "#);
    println!(r#"                               |___/      "#);
    println!();
    println!("This exercise compiles successfully. The remaining exercises contain a compiler");
    println!("or logic error. The central concept behind Rustlings is to fix these errors and");
    println!("solve the exercises. Good luck!");
    println!();
    println!("The file of this exercise is \`exercises/00_intro/intro1.rs\`. Have a look!");
    println!("The current exercise path will be always shown under the progress bar.");
    println!("You can click on the path to open the exercise file in your editor.");
}

fn main() {
    __cf_original_main();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`fn __cf_original_main() {
    // Congratulations, you finished the first exercise \u{1F389}
    // As an introduction to Rustlings, the first exercise only required
    // entering \`n\` in the terminal to go to the next exercise.
}

fn main() {
    __cf_original_main();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:"Enter `n` to move on to the next exercise.\nYou might need to press ENTER after typing `n`."},{name:"intro2",file:"00_intro/intro2.rs",kind:"main",tests:0,starter:`fn __cf_original_main() {
    // TODO: Fix the code to print "Hello world!".
    printline!("Hello world!");
}

fn main() {
    __cf_original_main();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`fn __cf_original_main() {
    // \`println!\` instead of \`printline!\`.
    println!("Hello world!");
}

fn main() {
    __cf_original_main();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:`The compiler is informing us that we've got the name of the print macro wrong.
It also suggests an alternative.`}]},{id:"variables",folder:"01_variables",title:"Variables and mutability",book:"\xA73.1",blurb:"Bindings are immutable by default. Learn when to add `mut`, when to shadow, and when a type annotation is the missing information.",exercises:[{name:"variables1",file:"01_variables/variables1.rs",kind:"main",tests:0,starter:`fn __cf_original_main() {
    // TODO: Add the missing keyword.
    x = 5;

    println!("x has the value {x}");
}

fn main() {
    __cf_original_main();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`fn __cf_original_main() {
    // Declaring variables requires the \`let\` keyword.
    let x = 5;

    println!("x has the value {x}");
}

fn main() {
    __cf_original_main();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:"The declaration in the `main` function is missing a keyword that is needed\nin Rust to create a new variable binding."},{name:"variables2",file:"01_variables/variables2.rs",kind:"main",tests:0,starter:`fn __cf_original_main() {
    // TODO: Change the line below to fix the compiler error.
    let x;

    if x == 10 {
        println!("x is ten!");
    } else {
        println!("x is not ten!");
    }
}

fn main() {
    __cf_original_main();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`fn __cf_original_main() {
    // The easiest way to fix the compiler error is to initialize the
    // variable \`x\`. By setting its value to an integer, Rust infers its type
    // as \`i32\` which is the default type for integers.
    let x = 42;

    // But we can enforce a type different from the default \`i32\` by adding
    // a type annotation:
    // let x: u8 = 42;

    if x == 10 {
        println!("x is ten!");
    } else {
        println!("x is not ten!");
    }
}

fn main() {
    __cf_original_main();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:"The compiler message is saying that Rust can't infer the type that the\nvariable binding `x` has with what is given here.\n\nWhat happens if you annotate the first line in the `main` function with a type\nannotation?\n\nWhat if you give `x` a value?\n\nWhat if you do both?\n\nWhat type should `x` be, anyway?\n\nWhat if `x` is the same type as `10`? What if it's a different type?"},{name:"variables3",file:"01_variables/variables3.rs",kind:"main",tests:0,starter:`fn __cf_original_main() {
    // TODO: Change the line below to fix the compiler error.
    let x: i32;

    println!("Number {x}");
}

fn main() {
    __cf_original_main();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`#![allow(clippy::needless_late_init)]

fn __cf_original_main() {
    // Reading uninitialized variables isn't allowed in Rust!
    // Therefore, we need to assign a value first.
    let x: i32 = 42;

    println!("Number {x}");

    // It is possible to declare a variable and initialize it later.
    // But it can't be used before initialization.
    let y: i32;
    y = 42;
    println!("Number {y}");
}

fn main() {
    __cf_original_main();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:`In this exercise, we have a variable binding that we've created in the \`main\`
function, and we're trying to use it in the next line, but we haven't given it
a value.

We can't print out something that isn't there; try giving \`x\` a value!

This is an error that can cause bugs that's very easy to make in any
programming language -- thankfully the Rust compiler has caught this for us!`},{name:"variables4",file:"01_variables/variables4.rs",kind:"main",tests:0,starter:`// TODO: Fix the compiler error.
fn __cf_original_main() {
    let x = 3;
    println!("Number {x}");

    x = 5; // Don't change this line
    println!("Number {x}");
}

fn main() {
    __cf_original_main();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`fn __cf_original_main() {
    // In Rust, variables are immutable by default.
    // Adding the \`mut\` keyword after \`let\` makes the declared variable mutable.
    let mut x = 3;
    println!("Number {x}");

    x = 5;
    println!("Number {x}");
}

fn main() {
    __cf_original_main();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:"In Rust, variable bindings are immutable by default. But here, we're trying\nto reassign a different value to `x`! There's a keyword we can use to make\na variable binding mutable instead."},{name:"variables5",file:"01_variables/variables5.rs",kind:"main",tests:0,starter:`fn __cf_original_main() {
    let number = "T-H-R-E-E"; // Don't change this line
    println!("Spell a number: {number}");

    // TODO: Fix the compiler error by changing the line below without renaming the variable.
    number = 3;
    println!("Number plus two is: {}", number + 2);
}

fn main() {
    __cf_original_main();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`fn __cf_original_main() {
    let number = "T-H-R-E-E";
    println!("Spell a number: {number}");

    // Using variable shadowing
    // https://doc.rust-lang.org/book/ch03-01-variables-and-mutability.html#shadowing
    let number = 3;
    println!("Number plus two is: {}", number + 2);
}

fn main() {
    __cf_original_main();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:`In \`variables4\` we already learned how to make an immutable variable mutable
using a special keyword. Unfortunately this doesn't help us much in this
exercise because we want to assign a different typed value to an existing
variable. Sometimes you may also like to reuse existing variable names because
you are just converting values to different types like in this exercise.

Fortunately Rust has a powerful solution to this problem: 'Shadowing'!
You can read more about 'Shadowing' in the book's section 'Variables and
Mutability':
https://doc.rust-lang.org/book/ch03-01-variables-and-mutability.html#shadowing

Try to solve this exercise afterwards using this technique.`},{name:"variables6",file:"01_variables/variables6.rs",kind:"main",tests:0,starter:`// TODO: Change the line below to fix the compiler error.
const NUMBER = 3;

fn __cf_original_main() {
    println!("Number: {NUMBER}");
}

fn main() {
    __cf_original_main();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`// The type of constants must always be annotated.
const NUMBER: u64 = 3;

fn __cf_original_main() {
    println!("Number: {NUMBER}");
}

fn main() {
    __cf_original_main();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:`We know about variables and mutability, but there is another important type of
variable available: constants.

Constants are always immutable. They are declared with the keyword \`const\`
instead of \`let\`.

The type of Constants must always be annotated.

Read more about constants and the differences between variables and constants
under 'Constants' in the book's section 'Variables and Mutability':
https://doc.rust-lang.org/book/ch03-01-variables-and-mutability.html#constants`}]},{id:"functions",folder:"02_functions",title:"Functions and expressions",book:"\xA73.3",blurb:"A signature is a contract, a body is an expression, and the final line decides the return value.",exercises:[{name:"functions1",file:"02_functions/functions1.rs",kind:"main",tests:0,starter:`// TODO: Add some function with the name \`call_me\` without arguments or a return value.

fn __cf_original_main() {
    call_me(); // Don't change this line
}

fn main() {
    __cf_original_main();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`// Some function with the name \`call_me\` without arguments or a return value.
fn call_me() {
    println!("Hello world!");
}

fn __cf_original_main() {
    call_me();
}

fn main() {
    __cf_original_main();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:"This `main` function is calling a function that it expects to exist, but the\nfunction doesn't exist. It expects this function to have the name `call_me`.\nIt also expects this function to not take any arguments and not return a value.\nSounds a lot like `main`, doesn't it?"},{name:"functions2",file:"02_functions/functions2.rs",kind:"main",tests:0,starter:`// TODO: Add the missing type of the argument \`num\` after the colon \`:\`.
fn call_me(num:) {
    for i in 0..num {
        println!("Ring! Call number {}", i + 1);
    }
}

fn __cf_original_main() {
    call_me(3);
}

fn main() {
    __cf_original_main();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`// The type of function arguments must be annotated.
// Added the type annotation \`u64\`.
fn call_me(num: u64) {
    for i in 0..num {
        println!("Ring! Call number {}", i + 1);
    }
}

fn __cf_original_main() {
    call_me(3);
}

fn main() {
    __cf_original_main();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:"Rust requires that all parts of a function's signature have type annotations,\nbut `call_me` is missing the type annotation of `num`."},{name:"functions3",file:"02_functions/functions3.rs",kind:"main",tests:0,starter:`fn call_me(num: u8) {
    for i in 0..num {
        println!("Ring! Call number {}", i + 1);
    }
}

fn __cf_original_main() {
    // TODO: Fix the function call.
    call_me();
}

fn main() {
    __cf_original_main();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`fn call_me(num: u8) {
    for i in 0..num {
        println!("Ring! Call number {}", i + 1);
    }
}

fn __cf_original_main() {
    // \`call_me\` expects an argument.
    call_me(5);
}

fn main() {
    __cf_original_main();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:`This time, the function *declaration* is okay, but there's something wrong
with the place where we are calling the function.`},{name:"functions4",file:"02_functions/functions4.rs",kind:"main",tests:0,starter:`// This store is having a sale where if the price is an even number, you get 10
// Rustbucks off, but if it's an odd number, it's 3 Rustbucks off.
// Don't worry about the function bodies themselves, we are only interested in
// the signatures for now.

fn is_even(num: i64) -> bool {
    num % 2 == 0
}

// TODO: Fix the function signature.
fn sale_price(price: i64) -> {
    if is_even(price) {
        price - 10
    } else {
        price - 3
    }
}

fn __cf_original_main() {
    let original_price = 51;
    println!("Your sale price is {}", sale_price(original_price));
}

fn main() {
    __cf_original_main();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`fn is_even(num: i64) -> bool {
    num % 2 == 0
}

// The return type must always be annotated.
fn sale_price(price: i64) -> i64 {
    if is_even(price) {
        price - 10
    } else {
        price - 3
    }
}

fn __cf_original_main() {
    let original_price = 51;
    println!("Your sale price is {}", sale_price(original_price));
}

fn main() {
    __cf_original_main();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:"The error message points to the function `sale_price` and says it expects a type\nafter `->`. This is where the function's return type should be.\nTake a look at the `is_even` function for an example!"},{name:"functions5",file:"02_functions/functions5.rs",kind:"main",tests:0,starter:`// TODO: Fix the function body without changing the signature.
fn square(num: i32) -> i32 {
    num * num;
}

fn __cf_original_main() {
    let answer = square(3);
    println!("The square of 3 is {answer}");
}

fn main() {
    __cf_original_main();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`fn square(num: i32) -> i32 {
    // Removed the semicolon \`;\` at the end of the line below to implicitly return the result.
    num * num
}

fn __cf_original_main() {
    let answer = square(3);
    println!("The square of 3 is {answer}");
}

fn main() {
    __cf_original_main();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:"This is a really common error that can be fixed by removing one character.\nIt happens because Rust distinguishes between expressions and statements:\nExpressions return a value based on their operand(s), and statements simply\nreturn a `()` type which behaves just like `void` in C/C++.\n\nWe want to return a value with the type `i32` from the `square` function, but\nit is returning the type `()`.\n\nThere are two solutions:\n1. Add the `return` keyword before `num * num;`\n2. Remove the semicolon `;` after `num * num`"}]},{id:"if",folder:"03_if",title:"Conditional flow",book:"\xA73.5",blurb:"Use `if` as an expression, return a value from a branch, and avoid mixing types across arms.",exercises:[{name:"if1",file:"03_if/if1.rs",kind:"test",tests:3,starter:`fn bigger(a: i32, b: i32) -> i32 {
    // TODO: Complete this function to return the bigger number!
    // If both numbers are equal, any of them can be returned.
    // Do not use:
    // - another function call
    // - additional variables
}

fn __cf_original_main() {
    // You can optionally experiment here.
}

// Don't mind this for now :)
mod tests {
    pub fn __cf_run_all() {
        let _ = ten_is_bigger_than_eight();
        let _ = fortytwo_is_bigger_than_thirtytwo();
        let _ = equal_numbers();
    }

    use super::*;

    fn ten_is_bigger_than_eight() {
        assert_eq!(10, bigger(10, 8));
    }

    fn fortytwo_is_bigger_than_thirtytwo() {
        assert_eq!(42, bigger(32, 42));
    }

    fn equal_numbers() {
        assert_eq!(42, bigger(42, 42));
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`fn bigger(a: i32, b: i32) -> i32 {
    if a > b { a } else { b }
}

fn __cf_original_main() {
    // You can optionally experiment here.
}

// Don't mind this for now :)
mod tests {
    pub fn __cf_run_all() {
        let _ = ten_is_bigger_than_eight();
        let _ = fortytwo_is_bigger_than_thirtytwo();
        let _ = equal_numbers();
    }

    use super::*;

    fn ten_is_bigger_than_eight() {
        assert_eq!(10, bigger(10, 8));
    }

    fn fortytwo_is_bigger_than_thirtytwo() {
        assert_eq!(42, bigger(32, 42));
    }

    fn equal_numbers() {
        assert_eq!(42, bigger(42, 42));
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:"It's possible to do this in one line if you would like!\n\nSome similar examples from other languages:\n- In C(++) this would be: `a > b ? a : b`\n- In Python this would be:  `a if a > b else b`\n\nRemember in Rust that:\n- The `if` condition does not need to be surrounded by parentheses\n- `if`/`else` conditionals are expressions\n- Each condition is followed by a `{}` block"},{name:"if2",file:"03_if/if2.rs",kind:"test",tests:3,starter:`// TODO: Fix the compiler error on this function.
fn picky_eater(food: &str) -> &str {
    if food == "strawberry" {
        "Yummy!"
    } else {
        1
    }
}

fn __cf_original_main() {
    // You can optionally experiment here.
}

// TODO: Read the tests to understand the desired behavior.
// Make all tests pass without changing them.
mod tests {
    pub fn __cf_run_all() {
        let _ = yummy_food();
        let _ = neutral_food();
        let _ = default_disliked_food();
    }

    use super::*;

    fn yummy_food() {
        // This means that calling \`picky_eater\` with the argument "strawberry" should return "Yummy!".
        assert_eq!(picky_eater("strawberry"), "Yummy!");
    }

    fn neutral_food() {
        assert_eq!(picky_eater("potato"), "I guess I can eat that.");
    }

    fn default_disliked_food() {
        assert_eq!(picky_eater("broccoli"), "No thanks!");
        assert_eq!(picky_eater("gummy bears"), "No thanks!");
        assert_eq!(picky_eater("literally anything"), "No thanks!");
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`fn picky_eater(food: &str) -> &str {
    if food == "strawberry" {
        "Yummy!"
    } else if food == "potato" {
        "I guess I can eat that."
    } else {
        "No thanks!"
    }
}

fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = yummy_food();
        let _ = neutral_food();
        let _ = default_disliked_food();
    }

    use super::*;

    fn yummy_food() {
        assert_eq!(picky_eater("strawberry"), "Yummy!");
    }

    fn neutral_food() {
        assert_eq!(picky_eater("potato"), "I guess I can eat that.");
    }

    fn default_disliked_food() {
        assert_eq!(picky_eater("broccoli"), "No thanks!");
        assert_eq!(picky_eater("gummy bears"), "No thanks!");
        assert_eq!(picky_eater("literally anything"), "No thanks!");
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:`For that first compiler error, it's important in Rust that each conditional
block returns the same type!

To get the tests passing, you will need a couple conditions checking different
input values. Read the tests to find out what they expect.`},{name:"if3",file:"03_if/if3.rs",kind:"test",tests:4,starter:`fn animal_habitat(animal: &str) -> &str {
    // TODO: Fix the compiler error in the statement below.
    let identifier = if animal == "crab" {
        1
    } else if animal == "gopher" {
        2.0
    } else if animal == "snake" {
        3
    } else {
        "Unknown"
    };

    // Don't change the expression below!
    if identifier == 1 {
        "Beach"
    } else if identifier == 2 {
        "Burrow"
    } else if identifier == 3 {
        "Desert"
    } else {
        "Unknown"
    }
}

fn __cf_original_main() {
    // You can optionally experiment here.
}

// Don't change the tests!
mod tests {
    pub fn __cf_run_all() {
        let _ = gopher_lives_in_burrow();
        let _ = snake_lives_in_desert();
        let _ = crab_lives_on_beach();
        let _ = unknown_animal();
    }

    use super::*;

    fn gopher_lives_in_burrow() {
        assert_eq!(animal_habitat("gopher"), "Burrow")
    }

    fn snake_lives_in_desert() {
        assert_eq!(animal_habitat("snake"), "Desert")
    }

    fn crab_lives_on_beach() {
        assert_eq!(animal_habitat("crab"), "Beach")
    }

    fn unknown_animal() {
        assert_eq!(animal_habitat("dinosaur"), "Unknown")
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`fn animal_habitat(animal: &str) -> &str {
    let identifier = if animal == "crab" {
        1
    } else if animal == "gopher" {
        2
    } else if animal == "snake" {
        3
    } else {
        // Any unused identifier.
        4
    };

    // Instead of such an identifier, you would use an enum in Rust.
    // But we didn't get into enums yet.
    if identifier == 1 {
        "Beach"
    } else if identifier == 2 {
        "Burrow"
    } else if identifier == 3 {
        "Desert"
    } else {
        "Unknown"
    }
}

fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = gopher_lives_in_burrow();
        let _ = snake_lives_in_desert();
        let _ = crab_lives_on_beach();
        let _ = unknown_animal();
    }

    use super::*;

    fn gopher_lives_in_burrow() {
        assert_eq!(animal_habitat("gopher"), "Burrow")
    }

    fn snake_lives_in_desert() {
        assert_eq!(animal_habitat("snake"), "Desert")
    }

    fn crab_lives_on_beach() {
        assert_eq!(animal_habitat("crab"), "Beach")
    }

    fn unknown_animal() {
        assert_eq!(animal_habitat("dinosaur"), "Unknown")
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:"In Rust, every arm of an `if` expression has to return the same type of value.\nMake sure the type is consistent across all arms."}]},{id:"primitive-types",folder:"04_primitive_types",title:"Primitive types and tuples",book:"\xA73.2, \xA74.3",blurb:"Numbers, characters, arrays, and tuple indexing make the representation visible.",exercises:[{name:"primitive_types1",file:"04_primitive_types/primitive_types1.rs",kind:"main",tests:0,starter:`// Booleans (\`bool\`)

fn __cf_original_main() {
    let is_morning = true;
    if is_morning {
        println!("Good morning!");
    }

    // TODO: Define a boolean variable with the name \`is_evening\` before the \`if\` statement below.
    // The value of the variable should be the negation (opposite) of \`is_morning\`.
    // let \u2026
    if is_evening {
        println!("Good evening!");
    }
}

fn main() {
    __cf_original_main();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`fn __cf_original_main() {
    let is_morning = true;
    if is_morning {
        println!("Good morning!");
    }

    let is_evening = !is_morning;
    if is_evening {
        println!("Good evening!");
    }
}

fn main() {
    __cf_original_main();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:"In Rust, a boolean can be negated using the operator `!` before it.\nExample: `!true == false`\nThis also works with boolean variables."},{name:"primitive_types2",file:"04_primitive_types/primitive_types2.rs",kind:"main",tests:0,starter:`// Characters (\`char\`)

fn __cf_original_main() {
    // Note the _single_ quotes, these are different from the double quotes
    // you've been seeing around.
    let my_first_initial = 'C';
    if my_first_initial.is_alphabetic() {
        println!("Alphabetical!");
    } else if my_first_initial.is_numeric() {
        println!("Numerical!");
    } else {
        println!("Neither alphabetic nor numeric!");
    }

    // TODO: Analogous to the example before, declare a variable called \`your_character\`
    // below with your favorite character.
    // Try a letter, try a digit (in single quotes), try a special character, try a character
    // from a different language than your own, try an emoji \u{1F609}
    // let your_character = '';

    if your_character.is_alphabetic() {
        println!("Alphabetical!");
    } else if your_character.is_numeric() {
        println!("Numerical!");
    } else {
        println!("Neither alphabetic nor numeric!");
    }
}

fn main() {
    __cf_original_main();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`fn __cf_original_main() {
    let my_first_initial = 'C';
    if my_first_initial.is_alphabetic() {
        println!("Alphabetical!");
    } else if my_first_initial.is_numeric() {
        println!("Numerical!");
    } else {
        println!("Neither alphabetic nor numeric!");
    }

    // Example with an emoji.
    let your_character = '\u{1F980}';

    if your_character.is_alphabetic() {
        println!("Alphabetical!");
    } else if your_character.is_numeric() {
        println!("Numerical!");
    } else {
        println!("Neither alphabetic nor numeric!");
    }
}

fn main() {
    __cf_original_main();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:"No hints this time ;)"},{name:"primitive_types3",file:"04_primitive_types/primitive_types3.rs",kind:"main",tests:0,starter:`fn __cf_original_main() {
    // TODO: Create an array called \`a\` with at least 100 elements in it.
    // let a = ???

    if a.len() >= 100 {
        println!("Wow, that's a big array!");
    } else {
        println!("Meh, I eat arrays like that for breakfast.");
        panic!("Array not big enough, more elements needed");
    }
}

fn main() {
    __cf_original_main();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`fn __cf_original_main() {
    // An array with 100 elements of the value 42.
    let a = [42; 100];

    if a.len() >= 100 {
        println!("Wow, that's a big array!");
    } else {
        println!("Meh, I eat arrays like that for breakfast.");
        panic!("Array not big enough, more elements needed");
    }
}

fn main() {
    __cf_original_main();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:`There's a shorthand to initialize arrays with a certain size that doesn't
require you to type in 100 items (but you certainly can if you want!).

For example, you can do:
\`\`\`
let array = ["Are we there yet?"; 100];
\`\`\`

Bonus: what are some other things you could have that would return \`true\`
for \`a.len() >= 100\`?`},{name:"primitive_types4",file:"04_primitive_types/primitive_types4.rs",kind:"test",tests:1,starter:`fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = slice_out_of_array();
    }

    fn slice_out_of_array() {
        let a = [1, 2, 3, 4, 5];

        // TODO: Get a slice called \`nice_slice\` out of the array \`a\` so that the test passes.
        // let nice_slice = ???

        assert_eq!([2, 3, 4], nice_slice);
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = slice_out_of_array();
    }

    fn slice_out_of_array() {
        let a = [1, 2, 3, 4, 5];
        //       0  1  2  3  4  <- indices
        //          -------
        //             |
        //             +--- slice

        // Note that the upper index 4 is excluded.
        let nice_slice = &a[1..4];
        assert_eq!([2, 3, 4], nice_slice);

        // The upper index can be included by using the syntax \`..=\` (with \`=\` sign)
        let nice_slice = &a[1..=3];
        assert_eq!([2, 3, 4], nice_slice);
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:`Take a look at the 'Understanding Ownership -> The Slice Type -> Other Slices'
section of the book: https://doc.rust-lang.org/book/ch04-03-slices.html and use
the starting and ending (plus one) indices of the items in the array that you
want to end up in the slice.

If you're curious why the first argument of \`assert_eq!\` does not have an
ampersand for a reference since the second argument is a reference, take a look
at the coercion chapter of the nomicon:
https://doc.rust-lang.org/nomicon/coercions.html`},{name:"primitive_types5",file:"04_primitive_types/primitive_types5.rs",kind:"main",tests:0,starter:`fn __cf_original_main() {
    let cat = ("Furry McFurson", 3.5);

    // TODO: Destructure the \`cat\` tuple in one statement so that the println works.
    // let /* your pattern here */ = cat;

    println!("{name} is {age} years old");
}

fn main() {
    __cf_original_main();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`fn __cf_original_main() {
    let cat = ("Furry McFurson", 3.5);

    // Destructuring the tuple.
    let (name, age) = cat;

    println!("{name} is {age} years old");
}

fn main() {
    __cf_original_main();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:`Take a look at the 'Data Types -> The Tuple Type' section of the book:
https://doc.rust-lang.org/book/ch03-02-data-types.html#the-tuple-type
Particularly the part about destructuring (second to last example in the
section).

You'll need to make a pattern to bind \`name\` and \`age\` to the appropriate parts
of the tuple.`},{name:"primitive_types6",file:"04_primitive_types/primitive_types6.rs",kind:"test",tests:1,starter:`fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = indexing_tuple();
    }

    fn indexing_tuple() {
        let numbers = (1, 2, 3);

        // TODO: Use a tuple index to access the second element of \`numbers\`
        // and assign it to a variable called \`second\`.
        // let second = ???;

        assert_eq!(second, 2, "This is not the 2nd number in the tuple!");
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = indexing_tuple();
    }

    fn indexing_tuple() {
        let numbers = (1, 2, 3);

        // Tuple indexing syntax.
        let second = numbers.1;

        assert_eq!(second, 2, "This is not the 2nd number in the tuple!");
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:`While you could use a destructuring \`let\` for the tuple here, try
indexing into it instead, as explained in the last example of the
'Data Types -> The Tuple Type' section of the book:
https://doc.rust-lang.org/book/ch03-02-data-types.html#the-tuple-type
Now, you have another tool in your toolbox!`}]},{id:"vecs",folder:"05_vecs",title:"Vectors and mutation",book:"\xA78.1",blurb:"Grow a collection, iterate it, and decide where mutability is genuinely required.",exercises:[{name:"vecs1",file:"05_vecs/vecs1.rs",kind:"test",tests:1,starter:`fn array_and_vec() -> ([i32; 4], Vec<i32>) {
    let a = [10, 20, 30, 40]; // Array

    // TODO: Create a vector called \`v\` which contains the exact same elements as in the array \`a\`.
    // Use the vector macro.
    // let v = ???;

    (a, v)
}

fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = test_array_and_vec_similarity();
    }

    use super::*;

    fn test_array_and_vec_similarity() {
        let (a, v) = array_and_vec();
        assert_eq!(a, *v);
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`fn array_and_vec() -> ([i32; 4], Vec<i32>) {
    let a = [10, 20, 30, 40]; // Array

    // Used the \`vec!\` macro.
    let v = vec![10, 20, 30, 40];

    (a, v)
}

fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = test_array_and_vec_similarity();
    }

    use super::*;

    fn test_array_and_vec_similarity() {
        let (a, v) = array_and_vec();
        assert_eq!(a, *v);
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:`In Rust, there are two basic ways to define a Vector.
1. One way is to use the \`Vec::new()\` function to create a new vector
   and fill it with the \`push()\` method.
2. The second way is to use the \`vec![]\` macro and define your elements
   inside the square brackets. This way is simpler when you exactly know
   the initial values.

Check this chapter: https://doc.rust-lang.org/book/ch08-01-vectors.html
of the Rust book to learn more.`},{name:"vecs2",file:"05_vecs/vecs2.rs",kind:"test",tests:3,starter:`fn vec_loop(input: &[i32]) -> Vec<i32> {
    let mut output = Vec::new();

    for element in input {
        // TODO: Multiply each element in the \`input\` slice by 2 and push it to
        // the \`output\` vector.
    }

    output
}

fn vec_map_example(input: &[i32]) -> Vec<i32> {
    // An example of collecting a vector after mapping.
    // We map each element of the \`input\` slice to its value plus 1.
    // If the input is \`[1, 2, 3]\`, the output is \`[2, 3, 4]\`.
    input.iter().map(|element| element + 1).collect()
}

fn vec_map(input: &[i32]) -> Vec<i32> {
    // TODO: Here, we also want to multiply each element in the \`input\` slice
    // by 2, but with iterator mapping instead of manually pushing into an empty
    // vector.
    // See the example in the function \`vec_map_example\` above.
    input
        .iter()
        .map(|element| {
            // ???
        })
        .collect()
}

fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = test_vec_loop();
        let _ = test_vec_map_example();
        let _ = test_vec_map();
    }

    use super::*;

    fn test_vec_loop() {
        let input = [2, 4, 6, 8, 10];
        let ans = vec_loop(&input);
        assert_eq!(ans, [4, 8, 12, 16, 20]);
    }

    fn test_vec_map_example() {
        let input = [1, 2, 3];
        let ans = vec_map_example(&input);
        assert_eq!(ans, [2, 3, 4]);
    }

    fn test_vec_map() {
        let input = [2, 4, 6, 8, 10];
        let ans = vec_map(&input);
        assert_eq!(ans, [4, 8, 12, 16, 20]);
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`fn vec_loop(input: &[i32]) -> Vec<i32> {
    let mut output = Vec::new();

    for element in input {
        output.push(2 * element);
    }

    output
}

fn vec_map_example(input: &[i32]) -> Vec<i32> {
    // An example of collecting a vector after mapping.
    // We map each element of the \`input\` slice to its value plus 1.
    // If the input is \`[1, 2, 3]\`, the output is \`[2, 3, 4]\`.
    input.iter().map(|element| element + 1).collect()
}

fn vec_map(input: &[i32]) -> Vec<i32> {
    // We will dive deeper into iterators, but for now, this is all what you
    // had to do!
    // Advanced note: This method is more efficient because it automatically
    // preallocates enough capacity. This can be done manually in \`vec_loop\`
    // using \`Vec::with_capacity(input.len())\` instead of \`Vec::new()\`.
    input.iter().map(|element| 2 * element).collect()
}

fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = test_vec_loop();
        let _ = test_vec_map_example();
        let _ = test_vec_map();
    }

    use super::*;

    fn test_vec_loop() {
        let input = [2, 4, 6, 8, 10];
        let ans = vec_loop(&input);
        assert_eq!(ans, [4, 8, 12, 16, 20]);
    }

    fn test_vec_map_example() {
        let input = [1, 2, 3];
        let ans = vec_map_example(&input);
        assert_eq!(ans, [2, 3, 4]);
    }

    fn test_vec_map() {
        let input = [2, 4, 6, 8, 10];
        let ans = vec_map(&input);
        assert_eq!(ans, [4, 8, 12, 16, 20]);
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:"Use the `.push()` method on the vector to push new elements to it."}]},{id:"move-semantics",folder:"06_move_semantics",title:"Move semantics and borrowing",book:"\xA74.1\u20134.2",blurb:"Follow ownership through a call, choose a borrow instead of a move, and make mutation explicit.",exercises:[{name:"move_semantics1",file:"06_move_semantics/move_semantics1.rs",kind:"test",tests:1,starter:`// TODO: Fix the compiler error in this function.
fn fill_vec(vec: Vec<i32>) -> Vec<i32> {
    let vec = vec;

    vec.push(88);

    vec
}

fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = move_semantics1();
    }

    use super::*;

    fn move_semantics1() {
        let vec0 = vec![22, 44, 66];
        let vec1 = fill_vec(vec0);
        assert_eq!(vec1, vec![22, 44, 66, 88]);
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`fn fill_vec(vec: Vec<i32>) -> Vec<i32> {
    let mut vec = vec;
    //  ^^^ added

    vec.push(88);

    vec
}

fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = move_semantics1();
    }

    use super::*;

    fn move_semantics1() {
        let vec0 = vec![22, 44, 66];
        let vec1 = fill_vec(vec0);
        // \`vec0\` can't be accessed anymore because it is moved to \`fill_vec\`.
        assert_eq!(vec1, vec![22, 44, 66, 88]);
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:`So you've got the "cannot borrow \`vec\` as mutable, as it is not declared as
mutable" error on the line where we push an element to the vector, right?

The fix for this is going to be adding one keyword, and the addition is NOT on
the line where we push to the vector (where the error is).

Try accessing \`vec0\` after having called \`fill_vec()\`. See what happens!`},{name:"move_semantics2",file:"06_move_semantics/move_semantics2.rs",kind:"test",tests:1,starter:`fn fill_vec(vec: Vec<i32>) -> Vec<i32> {
    let mut vec = vec;

    vec.push(88);

    vec
}

fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = move_semantics2();
    }

    use super::*;

    // TODO: Make both vectors \`vec0\` and \`vec1\` accessible at the same time to
    // fix the compiler error in the test.
    fn move_semantics2() {
        let vec0 = vec![22, 44, 66];

        let vec1 = fill_vec(vec0);

        assert_eq!(vec0, [22, 44, 66]);
        assert_eq!(vec1, [22, 44, 66, 88]);
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`fn fill_vec(vec: Vec<i32>) -> Vec<i32> {
    let mut vec = vec;

    vec.push(88);

    vec
}

fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = move_semantics2();
    }

    use super::*;

    fn move_semantics2() {
        let vec0 = vec![22, 44, 66];

        // Cloning \`vec0\` so that the clone is moved into \`fill_vec\`, not \`vec0\`
        // itself.
        let vec1 = fill_vec(vec0.clone());

        assert_eq!(vec0, [22, 44, 66]);
        assert_eq!(vec1, [22, 44, 66, 88]);
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:`When running this exercise for the first time, you'll notice an error about
"borrow of moved value". In Rust, when an argument is passed to a function and
it's not explicitly returned, you can't use the original variable anymore.
We call this "moving" a variable. When we pass \`vec0\` into \`fill_vec\`, it's
being "moved" into \`vec1\`, meaning we can't access \`vec0\` anymore.

You could make another, separate version of the data that's in \`vec0\` and
pass it to \`fill_vec\` instead. This is called cloning in Rust.`},{name:"move_semantics3",file:"06_move_semantics/move_semantics3.rs",kind:"test",tests:1,starter:`// TODO: Fix the compiler error in the function without adding any new line.
fn fill_vec(vec: Vec<i32>) -> Vec<i32> {
    vec.push(88);

    vec
}

fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = move_semantics3();
    }

    use super::*;

    fn move_semantics3() {
        let vec0 = vec![22, 44, 66];
        let vec1 = fill_vec(vec0);
        assert_eq!(vec1, [22, 44, 66, 88]);
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`fn fill_vec(mut vec: Vec<i32>) -> Vec<i32> {
    //      ^^^ added
    vec.push(88);

    vec
}

fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = move_semantics3();
    }

    use super::*;

    fn move_semantics3() {
        let vec0 = vec![22, 44, 66];
        let vec1 = fill_vec(vec0);
        assert_eq!(vec1, [22, 44, 66, 88]);
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:"The difference between this one and the previous ones is that the first line\nof `fn fill_vec` that had `let mut vec = vec;` is no longer there. You can,\ninstead of adding that line back, add `mut` in one place that will change\nan existing binding to be a mutable binding instead of an immutable one :)"},{name:"move_semantics4",file:"06_move_semantics/move_semantics4.rs",kind:"test",tests:1,starter:`fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = move_semantics4();
    }

    // TODO: Fix the compiler errors only by reordering the lines in the test.
    // Don't add, change or remove any line.
    fn move_semantics4() {
        let mut x = Vec::new();
        let y = &mut x;
        let z = &mut x;
        y.push(42);
        z.push(13);
        assert_eq!(x, [42, 13]);
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = move_semantics4();
    }

    fn move_semantics4() {
        let mut x = Vec::new();
        let y = &mut x;
        // \`y\` used here.
        y.push(42);
        // The mutable reference \`y\` is not used anymore,
        // therefore a new reference can be created.
        let z = &mut x;
        z.push(13);
        assert_eq!(x, [42, 13]);
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:`Carefully reason about the range in which each mutable reference is in
scope. Does it help to update the value of \`x\` immediately after
the mutable reference is taken?
Read more about 'Mutable References' in the book's section 'References and
Borrowing':
https://doc.rust-lang.org/book/ch04-02-references-and-borrowing.html#mutable-references.`},{name:"move_semantics5",file:"06_move_semantics/move_semantics5.rs",kind:"main",tests:0,starter:`#![allow(clippy::ptr_arg)]

// TODO: Fix the compiler errors without changing anything except adding or
// removing references (the character \`&\`).

// Shouldn't take ownership
fn get_char(data: String) -> char {
    data.chars().last().unwrap()
}

// Should take ownership
fn string_uppercase(mut data: &String) {
    data = data.to_uppercase();

    println!("{data}");
}

fn __cf_original_main() {
    let data = "Rust is great!".to_string();

    get_char(data);

    string_uppercase(&data);
}

fn main() {
    __cf_original_main();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`#![allow(clippy::ptr_arg)]

// Borrows instead of taking ownership.
// It is recommended to use \`&str\` instead of \`&String\` here. But this is
// enough for now because we didn't handle strings yet.
fn get_char(data: &String) -> char {
    data.chars().last().unwrap()
}

// Takes ownership instead of borrowing.
fn string_uppercase(mut data: String) {
    data = data.to_uppercase();

    println!("{data}");
}

fn __cf_original_main() {
    let data = "Rust is great!".to_string();

    get_char(&data);

    string_uppercase(data);
}

fn main() {
    __cf_original_main();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:"To find the answer, you can consult the book section \"References and Borrowing\":\nhttps://doc.rust-lang.org/book/ch04-02-references-and-borrowing.html\n\nThe first problem is that `get_char` is taking ownership of the string. So\n`data` is moved and can't be used for `string_uppercase`. `data` is moved to\n`get_char` first, meaning that `string_uppercase` can't manipulate the data.\n\nOnce you've fixed that, `string_uppercase`'s function signature will also need\nto be adjusted."}]},{id:"structs",folder:"07_structs",title:"Structs and methods",book:"\xA75.1, \xA75.3",blurb:"Name a data shape, attach behaviour with `impl`, and derive the traits the tests require.",exercises:[{name:"structs1",file:"07_structs/structs1.rs",kind:"test",tests:3,starter:`struct ColorRegularStruct {
    // TODO: Add the fields that the test \`regular_structs\` expects.
    // What types should the fields have? What are the minimum and maximum values for RGB colors?
}

struct ColorTupleStruct(/* TODO: Add the fields that the test \`tuple_structs\` expects */);

#[derive(Debug)]
struct UnitStruct;

fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = regular_structs();
        let _ = tuple_structs();
        let _ = unit_structs();
    }

    use super::*;

    fn regular_structs() {
        // TODO: Instantiate a regular struct.
        // let green =

        assert_eq!(green.red, 0);
        assert_eq!(green.green, 255);
        assert_eq!(green.blue, 0);
    }

    fn tuple_structs() {
        // TODO: Instantiate a tuple struct.
        // let green =

        assert_eq!(green.0, 0);
        assert_eq!(green.1, 255);
        assert_eq!(green.2, 0);
    }

    fn unit_structs() {
        // TODO: Instantiate a unit struct.
        // let unit_struct =
        let message = format!("{unit_struct:?}s are fun!");

        assert_eq!(message, "UnitStructs are fun!");
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`struct ColorRegularStruct {
    red: u8,
    green: u8,
    blue: u8,
}

struct ColorTupleStruct(u8, u8, u8);

#[derive(Debug)]
struct UnitStruct;

fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = regular_structs();
        let _ = tuple_structs();
        let _ = unit_structs();
    }

    use super::*;

    fn regular_structs() {
        let green = ColorRegularStruct {
            red: 0,
            green: 255,
            blue: 0,
        };

        assert_eq!(green.red, 0);
        assert_eq!(green.green, 255);
        assert_eq!(green.blue, 0);
    }

    fn tuple_structs() {
        let green = ColorTupleStruct(0, 255, 0);

        assert_eq!(green.0, 0);
        assert_eq!(green.1, 255);
        assert_eq!(green.2, 0);
    }

    fn unit_structs() {
        let unit_struct = UnitStruct;
        let message = format!("{unit_struct:?}s are fun!");

        assert_eq!(message, "UnitStructs are fun!");
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:`Rust has more than one type of struct. Three actually, all variants are used to
package related data together.

There are regular structs. These are named collections of related data stored in
fields.

Tuple structs are basically just named tuples.

Finally, unit structs. These don't have any fields and are useful for generics.

In this exercise, you need to complete and implement one of each kind.
Read more about structs in The Book:
https://doc.rust-lang.org/book/ch05-01-defining-structs.html`},{name:"structs2",file:"07_structs/structs2.rs",kind:"test",tests:1,starter:`#[derive(Debug)]
struct Order {
    name: String,
    year: u32,
    made_by_phone: bool,
    made_by_mobile: bool,
    made_by_email: bool,
    item_number: u32,
    count: u32,
}

fn create_order_template() -> Order {
    Order {
        name: String::from("Bob"),
        year: 2019,
        made_by_phone: false,
        made_by_mobile: false,
        made_by_email: true,
        item_number: 123,
        count: 0,
    }
}

fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = your_order();
    }

    use super::*;

    fn your_order() {
        let order_template = create_order_template();

        // TODO: Create your own order using the update syntax and template above!
        // let your_order =

        assert_eq!(your_order.name, "Hacker in Rust");
        assert_eq!(your_order.year, order_template.year);
        assert_eq!(your_order.made_by_phone, order_template.made_by_phone);
        assert_eq!(your_order.made_by_mobile, order_template.made_by_mobile);
        assert_eq!(your_order.made_by_email, order_template.made_by_email);
        assert_eq!(your_order.item_number, order_template.item_number);
        assert_eq!(your_order.count, 1);
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`#[derive(Debug)]
struct Order {
    name: String,
    year: u32,
    made_by_phone: bool,
    made_by_mobile: bool,
    made_by_email: bool,
    item_number: u32,
    count: u32,
}

fn create_order_template() -> Order {
    Order {
        name: String::from("Bob"),
        year: 2019,
        made_by_phone: false,
        made_by_mobile: false,
        made_by_email: true,
        item_number: 123,
        count: 0,
    }
}

fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = your_order();
    }

    use super::*;

    fn your_order() {
        let order_template = create_order_template();

        let your_order = Order {
            name: String::from("Hacker in Rust"),
            count: 1,
            // Struct update syntax
            ..order_template
        };

        assert_eq!(your_order.name, "Hacker in Rust");
        assert_eq!(your_order.year, order_template.year);
        assert_eq!(your_order.made_by_phone, order_template.made_by_phone);
        assert_eq!(your_order.made_by_mobile, order_template.made_by_mobile);
        assert_eq!(your_order.made_by_email, order_template.made_by_email);
        assert_eq!(your_order.item_number, order_template.item_number);
        assert_eq!(your_order.count, 1);
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:`Creating instances of structs is easy, all you need to do is assign some values
to its fields.

There are however some shortcuts that can be taken when instantiating structs.
Have a look in The Book to find out more:
https://doc.rust-lang.org/book/ch05-01-defining-structs.html#creating-instances-from-other-instances-with-struct-update-syntax`},{name:"structs3",file:"07_structs/structs3.rs",kind:"test",tests:4,starter:`// Structs contain data, but can also have logic. In this exercise, we have
// defined the \`Package\` struct, and we want to test some logic attached to it.

#[derive(Debug)]
struct Package {
    sender_country: String,
    recipient_country: String,
    weight_in_grams: u32,
}

impl Package {
    fn new(sender_country: String, recipient_country: String, weight_in_grams: u32) -> Self {
        if weight_in_grams < 10 {
            // This isn't how you should handle errors in Rust, but we will
            // learn about error handling later.
            panic!("Can't ship a package with weight below 10 grams");
        }

        Self {
            sender_country,
            recipient_country,
            weight_in_grams,
        }
    }

    // TODO: Add the correct return type to the function signature.
    fn is_international(&self) {
        // TODO: Read the tests that use this method to find out when a package
        // is considered international.
    }

    // TODO: Add the correct return type to the function signature.
    fn get_fees(&self, cents_per_gram: u32) {
        // TODO: Calculate the package's fees.
    }
}

fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        assert!(std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| fail_creating_weightless_package())).is_err(), "fail_creating_weightless_package should panic");
        let _ = create_international_package();
        let _ = create_local_package();
        let _ = calculate_transport_fees();
    }

    use super::*;

    fn fail_creating_weightless_package() {
        let sender_country = String::from("Spain");
        let recipient_country = String::from("Austria");

        Package::new(sender_country, recipient_country, 5);
    }

    fn create_international_package() {
        let sender_country = String::from("Spain");
        let recipient_country = String::from("Russia");

        let package = Package::new(sender_country, recipient_country, 1200);

        assert!(package.is_international());
    }

    fn create_local_package() {
        let sender_country = String::from("Canada");
        let recipient_country = sender_country.clone();

        let package = Package::new(sender_country, recipient_country, 1200);

        assert!(!package.is_international());
    }

    fn calculate_transport_fees() {
        let sender_country = String::from("Spain");
        let recipient_country = String::from("Spain");

        let cents_per_gram = 3;

        let package = Package::new(sender_country, recipient_country, 1500);

        assert_eq!(package.get_fees(cents_per_gram), 4500);
        assert_eq!(package.get_fees(cents_per_gram * 2), 9000);
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`#[derive(Debug)]
struct Package {
    sender_country: String,
    recipient_country: String,
    weight_in_grams: u32,
}

impl Package {
    fn new(sender_country: String, recipient_country: String, weight_in_grams: u32) -> Self {
        if weight_in_grams < 10 {
            // This isn't how you should handle errors in Rust, but we will
            // learn about error handling later.
            panic!("Can't ship a package with weight below 10 grams");
        }

        Self {
            sender_country,
            recipient_country,
            weight_in_grams,
        }
    }

    fn is_international(&self) -> bool {
        //                     ^^^^^^^ added
        self.sender_country != self.recipient_country
    }

    fn get_fees(&self, cents_per_gram: u32) -> u32 {
        //                                  ^^^^^^ added
        self.weight_in_grams * cents_per_gram
    }
}

fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        assert!(std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| fail_creating_weightless_package())).is_err(), "fail_creating_weightless_package should panic");
        let _ = create_international_package();
        let _ = create_local_package();
        let _ = calculate_transport_fees();
    }

    use super::*;

    fn fail_creating_weightless_package() {
        let sender_country = String::from("Spain");
        let recipient_country = String::from("Austria");

        Package::new(sender_country, recipient_country, 5);
    }

    fn create_international_package() {
        let sender_country = String::from("Spain");
        let recipient_country = String::from("Russia");

        let package = Package::new(sender_country, recipient_country, 1200);

        assert!(package.is_international());
    }

    fn create_local_package() {
        let sender_country = String::from("Canada");
        let recipient_country = sender_country.clone();

        let package = Package::new(sender_country, recipient_country, 1200);

        assert!(!package.is_international());
    }

    fn calculate_transport_fees() {
        let sender_country = String::from("Spain");
        let recipient_country = String::from("Spain");

        let cents_per_gram = 3;

        let package = Package::new(sender_country, recipient_country, 1500);

        assert_eq!(package.get_fees(cents_per_gram), 4500);
        assert_eq!(package.get_fees(cents_per_gram * 2), 9000);
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:"Methods and associated functions are both declared in an `impl MyType {}`\nblock. Methods have a `self`, `&self` or `&mut self` parameter, where `self`\nimplicitly has the type of the impl block. Associated functions do not have\na `self` parameter.\n\nHave a look in The Book to find out more about method implementations:\nhttps://doc.rust-lang.org/book/ch05-03-method-syntax.html"}]},{id:"enums",folder:"08_enums",title:"Enums and matching",book:"\xA76, \xA719.3",blurb:"Model alternatives with an enum, define variants with data, and make every match exhaustive.",exercises:[{name:"enums1",file:"08_enums/enums1.rs",kind:"main",tests:0,starter:`#[derive(Debug)]
enum Message {
    // TODO: Define a few types of messages as used below.
}

fn __cf_original_main() {
    println!("{:?}", Message::Resize);
    println!("{:?}", Message::Move);
    println!("{:?}", Message::Echo);
    println!("{:?}", Message::ChangeColor);
    println!("{:?}", Message::Quit);
}

fn main() {
    __cf_original_main();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`#[derive(Debug)]
enum Message {
    Resize,
    Move,
    Echo,
    ChangeColor,
    Quit,
}

fn __cf_original_main() {
    println!("{:?}", Message::Resize);
    println!("{:?}", Message::Move);
    println!("{:?}", Message::Echo);
    println!("{:?}", Message::ChangeColor);
    println!("{:?}", Message::Quit);
}

fn main() {
    __cf_original_main();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:"No hints this time ;)"},{name:"enums2",file:"08_enums/enums2.rs",kind:"main",tests:0,starter:`#[derive(Debug)]
struct Point {
    x: u64,
    y: u64,
}

#[derive(Debug)]
enum Message {
    // TODO: Define the different variants used below.
}

impl Message {
    fn call(&self) {
        println!("{self:?}");
    }
}

fn __cf_original_main() {
    let messages = [
        Message::Resize {
            width: 10,
            height: 30,
        },
        Message::Move(Point { x: 10, y: 15 }),
        Message::Echo(String::from("hello world")),
        Message::ChangeColor(200, 255, 255),
        Message::Quit,
    ];

    for message in &messages {
        message.call();
    }
}

fn main() {
    __cf_original_main();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`#[derive(Debug)]
struct Point {
    x: u64,
    y: u64,
}

#[derive(Debug)]
enum Message {
    Resize { width: u64, height: u64 },
    Move(Point),
    Echo(String),
    ChangeColor(u8, u8, u8),
    Quit,
}

impl Message {
    fn call(&self) {
        println!("{self:?}");
    }
}

fn __cf_original_main() {
    let messages = [
        Message::Resize {
            width: 10,
            height: 30,
        },
        Message::Move(Point { x: 10, y: 15 }),
        Message::Echo(String::from("hello world")),
        Message::ChangeColor(200, 255, 255),
        Message::Quit,
    ];

    for message in &messages {
        message.call();
    }
}

fn main() {
    __cf_original_main();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:`Enum variants can be defined using three different forms: struct-, tuple- and
unit-like. Here's an example enum definition, which uses all three forms:

enum EnumUsingAllVariantForms {
    StructLike { named_field: bool },
    TupleLike(bool),
    UnitLike,
}`},{name:"enums3",file:"08_enums/enums3.rs",kind:"test",tests:1,starter:`struct Point {
    x: u64,
    y: u64,
}

enum Message {
    Resize { width: u64, height: u64 },
    Move(Point),
    Echo(String),
    ChangeColor(u8, u8, u8),
    Quit,
}

struct State {
    width: u64,
    height: u64,
    position: Point,
    message: String,
    // RGB color composed of red, green and blue.
    color: (u8, u8, u8),
    quit: bool,
}

impl State {
    fn resize(&mut self, width: u64, height: u64) {
        self.width = width;
        self.height = height;
    }

    fn move_position(&mut self, point: Point) {
        self.position = point;
    }

    fn echo(&mut self, s: String) {
        self.message = s;
    }

    fn change_color(&mut self, red: u8, green: u8, blue: u8) {
        self.color = (red, green, blue);
    }

    fn quit(&mut self) {
        self.quit = true;
    }

    fn process(&mut self, message: Message) {
        // TODO: Create a match expression to process the different message
        // variants using the methods defined above.
    }
}

fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = test_match_message_call();
    }

    use super::*;

    fn test_match_message_call() {
        let mut state = State {
            width: 0,
            height: 0,
            position: Point { x: 0, y: 0 },
            message: String::from("hello world"),
            color: (0, 0, 0),
            quit: false,
        };

        state.process(Message::Resize {
            width: 10,
            height: 30,
        });
        state.process(Message::Move(Point { x: 10, y: 15 }));
        state.process(Message::Echo(String::from("Hello world!")));
        state.process(Message::ChangeColor(255, 0, 255));
        state.process(Message::Quit);

        assert_eq!(state.width, 10);
        assert_eq!(state.height, 30);
        assert_eq!(state.position.x, 10);
        assert_eq!(state.position.y, 15);
        assert_eq!(state.message, "Hello world!");
        assert_eq!(state.color, (255, 0, 255));
        assert!(state.quit);
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`struct Point {
    x: u64,
    y: u64,
}

enum Message {
    Resize { width: u64, height: u64 },
    Move(Point),
    Echo(String),
    ChangeColor(u8, u8, u8),
    Quit,
}

struct State {
    width: u64,
    height: u64,
    position: Point,
    message: String,
    color: (u8, u8, u8),
    quit: bool,
}

impl State {
    fn resize(&mut self, width: u64, height: u64) {
        self.width = width;
        self.height = height;
    }

    fn move_position(&mut self, point: Point) {
        self.position = point;
    }

    fn echo(&mut self, s: String) {
        self.message = s;
    }

    fn change_color(&mut self, red: u8, green: u8, blue: u8) {
        self.color = (red, green, blue);
    }

    fn quit(&mut self) {
        self.quit = true;
    }

    fn process(&mut self, message: Message) {
        match message {
            Message::Resize { width, height } => self.resize(width, height),
            Message::Move(point) => self.move_position(point),
            Message::Echo(string) => self.echo(string),
            Message::ChangeColor(red, green, blue) => self.change_color(red, green, blue),
            Message::Quit => self.quit(),
        }
    }
}

fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = test_match_message_call();
    }

    use super::*;

    fn test_match_message_call() {
        let mut state = State {
            width: 0,
            height: 0,
            position: Point { x: 0, y: 0 },
            message: String::from("hello world"),
            color: (0, 0, 0),
            quit: false,
        };

        state.process(Message::Resize {
            width: 10,
            height: 30,
        });
        state.process(Message::Move(Point { x: 10, y: 15 }));
        state.process(Message::Echo(String::from("Hello world!")));
        state.process(Message::ChangeColor(255, 0, 255));
        state.process(Message::Quit);

        assert_eq!(state.width, 10);
        assert_eq!(state.height, 30);
        assert_eq!(state.position.x, 10);
        assert_eq!(state.position.y, 15);
        assert_eq!(state.message, "Hello world!");
        assert_eq!(state.color, (255, 0, 255));
        assert!(state.quit);
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:`As a first step, define enums to compile the code without errors.

Then, create a match expression in \`process()\`.

Note that you need to deconstruct some message variants in the match expression
to get the variant's values.`}]},{id:"strings",folder:"09_strings",title:"Strings and string slices",book:"\xA78.2",blurb:"Distinguish owned text from borrowed views and choose the parameter type that accepts both.",exercises:[{name:"strings1",file:"09_strings/strings1.rs",kind:"main",tests:0,starter:`// TODO: Fix the compiler error without changing the function signature.
fn current_favorite_color() -> String {
    "blue"
}

fn __cf_original_main() {
    let answer = current_favorite_color();
    println!("My current favorite color is {answer}");
}

fn main() {
    __cf_original_main();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`fn current_favorite_color() -> String {
    // Equivalent to \`String::from("blue")\`
    "blue".to_string()
}

fn __cf_original_main() {
    let answer = current_favorite_color();
    println!("My current favorite color is {answer}");
}

fn main() {
    __cf_original_main();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:"The `current_favorite_color` function is currently returning a string slice\nwith the `'static` lifetime. We know this because the data of the string lives\nin our code itself -- it doesn't come from a file or user input or another\nprogram -- so it will live as long as our program lives.\n\nBut it is still a string slice. There's one way to create a `String` by\nconverting a string slice covered in the Strings chapter of the book, and\nanother way that uses the `From` trait."},{name:"strings2",file:"09_strings/strings2.rs",kind:"main",tests:0,starter:`// TODO: Fix the compiler error in the \`main\` function without changing this function.
fn is_a_color_word(attempt: &str) -> bool {
    attempt == "green" || attempt == "blue" || attempt == "red"
}

fn __cf_original_main() {
    let word = String::from("green"); // Don't change this line.

    if is_a_color_word(word) {
        println!("That is a color word I know!");
    } else {
        println!("That is not a color word I know.");
    }
}

fn main() {
    __cf_original_main();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`fn is_a_color_word(attempt: &str) -> bool {
    attempt == "green" || attempt == "blue" || attempt == "red"
}

fn __cf_original_main() {
    let word = String::from("green");

    if is_a_color_word(&word) {
        //             ^ added to have \`&String\` which is automatically
        //               coerced to \`&str\` by the compiler.
        println!("That is a color word I know!");
    } else {
        println!("That is not a color word I know.");
    }
}

fn main() {
    __cf_original_main();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:"Yes, it would be really easy to fix this by just changing the value bound to\n`word` to be a string slice instead of a `String`, wouldn't it? There is a way\nto add one character to the `if` statement, though, that will coerce the\n`String` into a string slice.\n\nSide note: If you're interested in learning about how this kind of reference\nconversion works, you can jump ahead in the book and read this part in the\nsmart pointers chapter:\nhttps://doc.rust-lang.org/book/ch15-02-deref.html#implicit-deref-coercions-with-functions-and-methods"},{name:"strings3",file:"09_strings/strings3.rs",kind:"test",tests:3,starter:`fn trim_me(input: &str) -> &str {
    // TODO: Remove whitespace from both ends of a string.
}

fn compose_me(input: &str) -> String {
    // TODO: Add " world!" to the string! There are multiple ways to do this.
}

fn replace_me(input: &str) -> String {
    // TODO: Replace "cars" in the string with "balloons".
}

fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = trim_a_string();
        let _ = compose_a_string();
        let _ = replace_a_string();
    }

    use super::*;

    fn trim_a_string() {
        assert_eq!(trim_me("Hello!     "), "Hello!");
        assert_eq!(trim_me("  What's up!"), "What's up!");
        assert_eq!(trim_me("   Hola!  "), "Hola!");
        assert_eq!(trim_me("Hi!"), "Hi!");
    }

    fn compose_a_string() {
        assert_eq!(compose_me("Hello"), "Hello world!");
        assert_eq!(compose_me("Goodbye"), "Goodbye world!");
    }

    fn replace_a_string() {
        assert_eq!(
            replace_me("I think cars are cool"),
            "I think balloons are cool",
        );
        assert_eq!(
            replace_me("I love to look at cars"),
            "I love to look at balloons",
        );
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`fn trim_me(input: &str) -> &str {
    input.trim()
}

fn compose_me(input: &str) -> String {
    // The macro \`format!\` has the same syntax as \`println!\`, but it returns a
    // string instead of printing it to the terminal.
    // Equivalent to \`input.to_string() + " world!"\`
    format!("{input} world!")
}

fn replace_me(input: &str) -> String {
    input.replace("cars", "balloons")
}

fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = trim_a_string();
        let _ = compose_a_string();
        let _ = replace_a_string();
    }

    use super::*;

    fn trim_a_string() {
        assert_eq!(trim_me("Hello!     "), "Hello!");
        assert_eq!(trim_me("  What's up!"), "What's up!");
        assert_eq!(trim_me("   Hola!  "), "Hola!");
        assert_eq!(trim_me("Hi!"), "Hi!");
    }

    fn compose_a_string() {
        assert_eq!(compose_me("Hello"), "Hello world!");
        assert_eq!(compose_me("Goodbye"), "Goodbye world!");
    }

    fn replace_a_string() {
        assert_eq!(
            replace_me("I think cars are cool"),
            "I think balloons are cool",
        );
        assert_eq!(
            replace_me("I love to look at cars"),
            "I love to look at balloons",
        );
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:"There are many useful standard library functions for strings. Let's try and use\nsome of them:\nhttps://doc.rust-lang.org/std/string/struct.String.html#method.trim\n\nFor the `compose_me` method: You can either use the `format!` macro, or convert\nthe string slice into an owned string, which you can then freely extend.\n\nFor the `replace_me` method, you can check out the `replace` method:\nhttps://doc.rust-lang.org/std/string/struct.String.html#method.replace"},{name:"strings4",file:"09_strings/strings4.rs",kind:"main",tests:0,starter:`// Calls of this function should be replaced with calls of \`string_slice\` or \`string\`.
fn placeholder() {}

fn string_slice(arg: &str) {
    println!("{arg}");
}

fn string(arg: String) {
    println!("{arg}");
}

// TODO: Here are a bunch of values - some are \`String\`, some are \`&str\`.
// Your task is to replace \`placeholder(\u2026)\` with either \`string_slice(\u2026)\`
// or \`string(\u2026)\` depending on what you think each value is.
fn __cf_original_main() {
    placeholder("blue");

    placeholder("red".to_string());

    placeholder(String::from("hi"));

    placeholder("rust is fun!".to_owned());

    placeholder("nice weather".into());

    placeholder(format!("Interpolation {}", "Station"));

    // WARNING: This is byte indexing, not character indexing.
    // Character indexing can be done using \`s.chars().nth(INDEX)\`.
    placeholder(&String::from("abc")[0..1]);

    placeholder("  hello there ".trim());

    placeholder("Happy Monday!".replace("Mon", "Tues"));

    placeholder("mY sHiFt KeY iS sTiCkY".to_lowercase());
}

fn main() {
    __cf_original_main();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`fn string_slice(arg: &str) {
    println!("{arg}");
}

fn string(arg: String) {
    println!("{arg}");
}

fn __cf_original_main() {
    string_slice("blue");

    string("red".to_string());

    string(String::from("hi"));

    string("rust is fun!".to_owned());

    // Here, both answers work.
    // \`.into()\` converts a type into an expected type.
    // If it is called where \`String\` is expected, it will convert \`&str\` to \`String\`.
    string("nice weather".into());
    // But if it is called where \`&str\` is expected, then \`&str\` is kept \`&str\` since no conversion is needed.
    // If you remove the \`#[allow(\u2026)]\` line, then Clippy will tell you to remove \`.into()\` below since it is a useless conversion.
    #[allow(clippy::useless_conversion)]
    string_slice("nice weather".into());

    string(format!("Interpolation {}", "Station"));

    // WARNING: This is byte indexing, not character indexing.
    // Character indexing can be done using \`s.chars().nth(INDEX)\`.
    string_slice(&String::from("abc")[0..1]);

    string_slice("  hello there ".trim());

    string("Happy Monday!".replace("Mon", "Tues"));

    string("mY sHiFt KeY iS sTiCkY".to_lowercase());
}

fn main() {
    __cf_original_main();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:'Replace `placeholder` with either `string` or `string_slice` in the `main`\nfunction.\n\nExample:\n`placeholder("blue");`\nshould become\n`string_slice("blue");`\nbecause "blue" is `&str`, not `String`.'}]},{id:"modules",folder:"10_modules",title:"Modules and paths",book:"\xA77",blurb:"Organize items, expose the minimum API, and bring a path into scope without guessing.",exercises:[{name:"modules1",file:"10_modules/modules1.rs",kind:"main",tests:0,starter:`// TODO: Fix the compiler error about calling a private function.
mod sausage_factory {
    // Don't let anybody outside of this module see this!
    fn get_secret_recipe() -> String {
        String::from("Ginger")
    }

    fn make_sausage() {
        get_secret_recipe();
        println!("sausage!");
    }
}

fn __cf_original_main() {
    sausage_factory::make_sausage();
}

fn main() {
    __cf_original_main();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`mod sausage_factory {
    fn get_secret_recipe() -> String {
        String::from("Ginger")
    }

    // Added \`pub\` before \`fn\` to make the function accessible outside the module.
    pub fn make_sausage() {
        get_secret_recipe();
        println!("sausage!");
    }
}

fn __cf_original_main() {
    sausage_factory::make_sausage();
}

fn main() {
    __cf_original_main();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:`Everything is private in Rust by default. But there's a keyword we can use
to make something public!`},{name:"modules2",file:"10_modules/modules2.rs",kind:"main",tests:0,starter:`// You can bring module paths into scopes and provide new names for them with
// the \`use\` and \`as\` keywords.

mod delicious_snacks {
    // TODO: Add the following two \`use\` statements after fixing them.
    // use self::fruits::PEAR as ???;
    // use self::veggies::CUCUMBER as ???;

    mod fruits {
        pub const PEAR: &str = "Pear";
        pub const APPLE: &str = "Apple";
    }

    mod veggies {
        pub const CUCUMBER: &str = "Cucumber";
        pub const CARROT: &str = "Carrot";
    }
}

fn __cf_original_main() {
    println!(
        "favorite snacks: {} and {}",
        delicious_snacks::fruit,
        delicious_snacks::veggie,
    );
}

fn main() {
    __cf_original_main();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`mod delicious_snacks {
    // Added \`pub\` and used the expected alias after \`as\`.
    pub use self::fruits::PEAR as fruit;
    pub use self::veggies::CUCUMBER as veggie;

    mod fruits {
        pub const PEAR: &str = "Pear";
        pub const APPLE: &str = "Apple";
    }

    mod veggies {
        pub const CUCUMBER: &str = "Cucumber";
        pub const CARROT: &str = "Carrot";
    }
}

fn __cf_original_main() {
    println!(
        "favorite snacks: {} and {}",
        delicious_snacks::fruit,
        delicious_snacks::veggie,
    );
}

fn main() {
    __cf_original_main();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:"The `delicious_snacks` module is trying to present an external interface that\nis different than its internal structure (the `fruits` and `veggies` modules\nand associated constants). Complete the `use` statements to fit the uses in\n`main` and find the one keyword missing for both constants.\n\nLearn more in The Book:\nhttps://doc.rust-lang.org/book/ch07-04-bringing-paths-into-scope-with-the-use-keyword.html#re-exporting-names-with-pub-use"},{name:"modules3",file:"10_modules/modules3.rs",kind:"main",tests:0,starter:`// You can use the \`use\` keyword to bring module paths from modules from
// anywhere and especially from the standard library into your scope.

// TODO: Bring \`SystemTime\` and \`UNIX_EPOCH\` from the \`std::time\` module into
// your scope. Bonus style points if you can do it with one line!
// use ???;

fn __cf_original_main() {
    match SystemTime::now().duration_since(UNIX_EPOCH) {
        Ok(n) => println!("1970-01-01 00:00:00 UTC was {} seconds ago!", n.as_secs()),
        Err(_) => panic!("SystemTime before UNIX EPOCH!"),
    }
}

fn main() {
    __cf_original_main();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`use std::time::{SystemTime, UNIX_EPOCH};

fn __cf_original_main() {
    match SystemTime::now().duration_since(UNIX_EPOCH) {
        Ok(n) => println!("1970-01-01 00:00:00 UTC was {} seconds ago!", n.as_secs()),
        Err(_) => panic!("SystemTime before UNIX EPOCH!"),
    }
}

fn main() {
    __cf_original_main();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:"`UNIX_EPOCH` and `SystemTime` are declared in the `std::time` module. Add a\n`use` statement for these two to bring them into scope. You can use nested\npaths to bring these two in using only one line."}]},{id:"hashmaps",folder:"11_hashmaps",title:"Hash maps and entries",book:"\xA78.3",blurb:"Count, update, and aggregate keyed data. Use the entry API when presence and mutation are one decision.",exercises:[{name:"hashmaps1",file:"11_hashmaps/hashmaps1.rs",kind:"test",tests:2,starter:`// A basket of fruits in the form of a hash map needs to be defined. The key
// represents the name of the fruit and the value represents how many of that
// particular fruit is in the basket. You have to put at least 3 different
// types of fruits (e.g. apple, banana, mango) in the basket and the total count
// of all the fruits should be at least 5.

use std::collections::HashMap;

fn fruit_basket() -> HashMap<String, u32> {
    // TODO: Declare the hash map.
    // let mut basket =

    // Two bananas are already given for you :)
    basket.insert(String::from("banana"), 2);

    // TODO: Put more fruits in your basket.

    basket
}

fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = at_least_three_types_of_fruits();
        let _ = at_least_five_fruits();
    }

    use super::*;

    fn at_least_three_types_of_fruits() {
        let basket = fruit_basket();
        assert!(basket.len() >= 3);
    }

    fn at_least_five_fruits() {
        let basket = fruit_basket();
        assert!(basket.values().sum::<u32>() >= 5);
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`// A basket of fruits in the form of a hash map needs to be defined. The key
// represents the name of the fruit and the value represents how many of that
// particular fruit is in the basket. You have to put at least 3 different
// types of fruits (e.g apple, banana, mango) in the basket and the total count
// of all the fruits should be at least 5.

use std::collections::HashMap;

fn fruit_basket() -> HashMap<String, u32> {
    // Declare the hash map.
    let mut basket = HashMap::new();

    // Two bananas are already given for you :)
    basket.insert(String::from("banana"), 2);

    // Put more fruits in your basket.
    basket.insert(String::from("apple"), 3);
    basket.insert(String::from("mango"), 1);

    basket
}

fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = at_least_three_types_of_fruits();
        let _ = at_least_five_fruits();
    }

    use super::*;

    fn at_least_three_types_of_fruits() {
        let basket = fruit_basket();
        assert!(basket.len() >= 3);
    }

    fn at_least_five_fruits() {
        let basket = fruit_basket();
        assert!(basket.values().sum::<u32>() >= 5);
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:`The number of fruits should be at least 5 and you have to put at least 3
different types of fruits.`},{name:"hashmaps2",file:"11_hashmaps/hashmaps2.rs",kind:"test",tests:4,starter:`// We're collecting different fruits to bake a delicious fruit cake. For this,
// we have a basket, which we'll represent in the form of a hash map. The key
// represents the name of each fruit we collect and the value represents how
// many of that particular fruit we have collected. Three types of fruits -
// Apple (4), Mango (2) and Lychee (5) are already in the basket hash map. You
// must add fruit to the basket so that there is at least one of each kind and
// more than 11 in total - we have a lot of mouths to feed. You are not allowed
// to insert any more of the fruits that are already in the basket (Apple,
// Mango, and Lychee).

use std::collections::HashMap;

#[derive(Hash, PartialEq, Eq, Debug)]
enum Fruit {
    Apple,
    Banana,
    Mango,
    Lychee,
    Pineapple,
}

fn fruit_basket(basket: &mut HashMap<Fruit, u32>) {
    let fruit_kinds = [
        Fruit::Apple,
        Fruit::Banana,
        Fruit::Mango,
        Fruit::Lychee,
        Fruit::Pineapple,
    ];

    for fruit in fruit_kinds {
        // TODO: Insert new fruits if they are not already present in the
        // basket. Note that you are not allowed to put any type of fruit that's
        // already present!
    }
}

fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = test_given_fruits_are_not_modified();
        let _ = at_least_five_types_of_fruits();
        let _ = greater_than_eleven_fruits();
        let _ = all_fruit_types_in_basket();
    }

    use super::*;

    // Don't modify this function!
    fn get_fruit_basket() -> HashMap<Fruit, u32> {
        let content = [(Fruit::Apple, 4), (Fruit::Mango, 2), (Fruit::Lychee, 5)];
        HashMap::from_iter(content)
    }

    fn test_given_fruits_are_not_modified() {
        let mut basket = get_fruit_basket();
        fruit_basket(&mut basket);
        assert_eq!(*basket.get(&Fruit::Apple).unwrap(), 4);
        assert_eq!(*basket.get(&Fruit::Mango).unwrap(), 2);
        assert_eq!(*basket.get(&Fruit::Lychee).unwrap(), 5);
    }

    fn at_least_five_types_of_fruits() {
        let mut basket = get_fruit_basket();
        fruit_basket(&mut basket);
        let count_fruit_kinds = basket.len();
        assert!(count_fruit_kinds >= 5);
    }

    fn greater_than_eleven_fruits() {
        let mut basket = get_fruit_basket();
        fruit_basket(&mut basket);
        let count = basket.values().sum::<u32>();
        assert!(count > 11);
    }

    fn all_fruit_types_in_basket() {
        let fruit_kinds = [
            Fruit::Apple,
            Fruit::Banana,
            Fruit::Mango,
            Fruit::Lychee,
            Fruit::Pineapple,
        ];

        let mut basket = get_fruit_basket();
        fruit_basket(&mut basket);

        for fruit_kind in fruit_kinds {
            let Some(amount) = basket.get(&fruit_kind) else {
                panic!("Fruit kind {fruit_kind:?} was not found in basket");
            };
            assert!(*amount > 0);
        }
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`// We're collecting different fruits to bake a delicious fruit cake. For this,
// we have a basket, which we'll represent in the form of a hash map. The key
// represents the name of each fruit we collect and the value represents how
// many of that particular fruit we have collected. Three types of fruits -
// Apple (4), Mango (2) and Lychee (5) are already in the basket hash map. You
// must add fruit to the basket so that there is at least one of each kind and
// more than 11 in total - we have a lot of mouths to feed. You are not allowed
// to insert any more of the fruits that are already in the basket (Apple,
// Mango, and Lychee).

use std::collections::HashMap;

#[derive(Hash, PartialEq, Eq, Debug)]
enum Fruit {
    Apple,
    Banana,
    Mango,
    Lychee,
    Pineapple,
}

fn fruit_basket(basket: &mut HashMap<Fruit, u32>) {
    let fruit_kinds = [
        Fruit::Apple,
        Fruit::Banana,
        Fruit::Mango,
        Fruit::Lychee,
        Fruit::Pineapple,
    ];

    for fruit in fruit_kinds {
        // If fruit doesn't exist, insert it with some value.
        basket.entry(fruit).or_insert(5);
    }
}

fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = test_given_fruits_are_not_modified();
        let _ = at_least_five_types_of_fruits();
        let _ = greater_than_eleven_fruits();
        let _ = all_fruit_types_in_basket();
    }

    use super::*;

    // Don't modify this function!
    fn get_fruit_basket() -> HashMap<Fruit, u32> {
        let content = [(Fruit::Apple, 4), (Fruit::Mango, 2), (Fruit::Lychee, 5)];
        HashMap::from_iter(content)
    }

    fn test_given_fruits_are_not_modified() {
        let mut basket = get_fruit_basket();
        fruit_basket(&mut basket);
        assert_eq!(*basket.get(&Fruit::Apple).unwrap(), 4);
        assert_eq!(*basket.get(&Fruit::Mango).unwrap(), 2);
        assert_eq!(*basket.get(&Fruit::Lychee).unwrap(), 5);
    }

    fn at_least_five_types_of_fruits() {
        let mut basket = get_fruit_basket();
        fruit_basket(&mut basket);
        let count_fruit_kinds = basket.len();
        assert!(count_fruit_kinds >= 5);
    }

    fn greater_than_eleven_fruits() {
        let mut basket = get_fruit_basket();
        fruit_basket(&mut basket);
        let count = basket.values().sum::<u32>();
        assert!(count > 11);
    }

    fn all_fruit_types_in_basket() {
        let fruit_kinds = [
            Fruit::Apple,
            Fruit::Banana,
            Fruit::Mango,
            Fruit::Lychee,
            Fruit::Pineapple,
        ];

        let mut basket = get_fruit_basket();
        fruit_basket(&mut basket);

        for fruit_kind in fruit_kinds {
            let Some(amount) = basket.get(&fruit_kind) else {
                panic!("Fruit kind {fruit_kind:?} was not found in basket");
            };
            assert!(*amount > 0);
        }
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:"Use the `entry()` and `or_insert()` methods of `HashMap` to achieve this.\n\nLearn more in The Book:\nhttps://doc.rust-lang.org/book/ch08-03-hash-maps.html#only-inserting-a-value-if-the-key-has-no-value"},{name:"hashmaps3",file:"11_hashmaps/hashmaps3.rs",kind:"test",tests:3,starter:`// A list of scores (one per line) of a soccer match is given. Each line is of
// the form "<team_1_name>,<team_2_name>,<team_1_goals>,<team_2_goals>"
// Example: "England,France,4,2" (England scored 4 goals, France 2).
//
// You have to build a scores table containing the name of the team, the total
// number of goals the team scored, and the total number of goals the team
// conceded.

use std::collections::HashMap;

// A structure to store the goal details of a team.
#[derive(Default)]
struct TeamScores {
    goals_scored: u8,
    goals_conceded: u8,
}

fn build_scores_table(results: &str) -> HashMap<&str, TeamScores> {
    // The name of the team is the key and its associated struct is the value.
    let mut scores = HashMap::<&str, TeamScores>::new();

    for line in results.lines() {
        let mut split_iterator = line.split(',');
        // NOTE: We use \`unwrap\` because we didn't deal with error handling yet.
        let team_1_name = split_iterator.next().unwrap();
        let team_2_name = split_iterator.next().unwrap();
        let team_1_score: u8 = split_iterator.next().unwrap().parse().unwrap();
        let team_2_score: u8 = split_iterator.next().unwrap().parse().unwrap();

        // TODO: Populate the scores table with the extracted details.
        // Keep in mind that goals scored by team 1 will be the number of goals
        // conceded by team 2. Similarly, goals scored by team 2 will be the
        // number of goals conceded by team 1.
    }

    scores
}

fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = build_scores();
        let _ = validate_team_score_1();
        let _ = validate_team_score_2();
    }

    use super::*;

    const RESULTS: &str = "England,France,4,2
France,Italy,3,1
Poland,Spain,2,0
Germany,England,2,1
England,Spain,1,0";

    fn build_scores() {
        let scores = build_scores_table(RESULTS);

        assert!(["England", "France", "Germany", "Italy", "Poland", "Spain"]
            .into_iter()
            .all(|team_name| scores.contains_key(team_name)));
    }

    fn validate_team_score_1() {
        let scores = build_scores_table(RESULTS);
        let team = scores.get("England").unwrap();
        assert_eq!(team.goals_scored, 6);
        assert_eq!(team.goals_conceded, 4);
    }

    fn validate_team_score_2() {
        let scores = build_scores_table(RESULTS);
        let team = scores.get("Spain").unwrap();
        assert_eq!(team.goals_scored, 0);
        assert_eq!(team.goals_conceded, 3);
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`// A list of scores (one per line) of a soccer match is given. Each line is of
// the form "<team_1_name>,<team_2_name>,<team_1_goals>,<team_2_goals>"
// Example: "England,France,4,2" (England scored 4 goals, France 2).
//
// You have to build a scores table containing the name of the team, the total
// number of goals the team scored, and the total number of goals the team
// conceded.

use std::collections::HashMap;

// A structure to store the goal details of a team.
#[derive(Default)]
struct TeamScores {
    goals_scored: u8,
    goals_conceded: u8,
}

fn build_scores_table(results: &str) -> HashMap<&str, TeamScores> {
    // The name of the team is the key and its associated struct is the value.
    let mut scores = HashMap::<&str, TeamScores>::new();

    for line in results.lines() {
        let mut split_iterator = line.split(',');
        // NOTE: We use \`unwrap\` because we didn't deal with error handling yet.
        let team_1_name = split_iterator.next().unwrap();
        let team_2_name = split_iterator.next().unwrap();
        let team_1_score: u8 = split_iterator.next().unwrap().parse().unwrap();
        let team_2_score: u8 = split_iterator.next().unwrap().parse().unwrap();

        // Insert the default with zeros if a team doesn't exist yet.
        let team_1 = scores.entry(team_1_name).or_default();
        // Update the values.
        team_1.goals_scored += team_1_score;
        team_1.goals_conceded += team_2_score;

        // Similarly for the second team.
        let team_2 = scores.entry(team_2_name).or_default();
        team_2.goals_scored += team_2_score;
        team_2.goals_conceded += team_1_score;
    }

    scores
}

fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = build_scores();
        let _ = validate_team_score_1();
        let _ = validate_team_score_2();
    }

    use super::*;

    const RESULTS: &str = "England,France,4,2
France,Italy,3,1
Poland,Spain,2,0
Germany,England,2,1
England,Spain,1,0";

    fn build_scores() {
        let scores = build_scores_table(RESULTS);

        assert!(
            ["England", "France", "Germany", "Italy", "Poland", "Spain"]
                .into_iter()
                .all(|team_name| scores.contains_key(team_name))
        );
    }

    fn validate_team_score_1() {
        let scores = build_scores_table(RESULTS);
        let team = scores.get("England").unwrap();
        assert_eq!(team.goals_scored, 6);
        assert_eq!(team.goals_conceded, 4);
    }

    fn validate_team_score_2() {
        let scores = build_scores_table(RESULTS);
        let team = scores.get("Spain").unwrap();
        assert_eq!(team.goals_scored, 0);
        assert_eq!(team.goals_conceded, 3);
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:"Hint 1: Use the `entry()` and `or_default()` methods of `HashMap` to insert the\n        default value of `TeamScores` if a team doesn't exist in the table yet.\n\nHint 2: If there is already an entry for a given key, the value returned by\n        `entry()` can be updated based on the existing value.\n\nLearn more in The Book:\nhttps://doc.rust-lang.org/book/ch08-03-hash-maps.html#updating-a-value-based-on-the-old-value"}]},{id:"options",folder:"12_options",title:"Option and absence",book:"\xA710.1",blurb:"Represent missing data explicitly, then handle it with `match`, `if let`, or combinators.",exercises:[{name:"options1",file:"12_options/options1.rs",kind:"test",tests:2,starter:`// This function returns how much ice cream there is left in the fridge.
// If it's before 22:00 (24-hour system), then 5 scoops are left. At 22:00,
// someone eats it all, so no ice cream is left (value 0). Return \`None\` if
// \`hour_of_day\` is higher than 23.
fn maybe_ice_cream(hour_of_day: u16) -> Option<u16> {
    // TODO: Complete the function body.
}

fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = raw_value();
        let _ = check_ice_cream();
    }

    use super::*;

    fn raw_value() {
        // TODO: Fix this test. How do you get the value contained in the
        // Option?
        let ice_creams = maybe_ice_cream(12);

        assert_eq!(ice_creams, 5); // Don't change this line.
    }

    fn check_ice_cream() {
        assert_eq!(maybe_ice_cream(0), Some(5));
        assert_eq!(maybe_ice_cream(9), Some(5));
        assert_eq!(maybe_ice_cream(18), Some(5));
        assert_eq!(maybe_ice_cream(22), Some(0));
        assert_eq!(maybe_ice_cream(23), Some(0));
        assert_eq!(maybe_ice_cream(24), None);
        assert_eq!(maybe_ice_cream(25), None);
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`// This function returns how much icecream there is left in the fridge.
// If it's before 22:00 (24-hour system), then 5 scoops are left. At 22:00,
// someone eats it all, so no icecream is left (value 0). Return \`None\` if
// \`hour_of_day\` is higher than 23.
fn maybe_icecream(hour_of_day: u16) -> Option<u16> {
    match hour_of_day {
        0..=21 => Some(5),
        22..=23 => Some(0),
        _ => None,
    }
}

fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = raw_value();
        let _ = check_icecream();
    }

    use super::*;

    fn raw_value() {
        // Using \`unwrap\` is fine in a test.
        let icecreams = maybe_icecream(12).unwrap();

        assert_eq!(icecreams, 5);
    }

    fn check_icecream() {
        assert_eq!(maybe_icecream(0), Some(5));
        assert_eq!(maybe_icecream(9), Some(5));
        assert_eq!(maybe_icecream(18), Some(5));
        assert_eq!(maybe_icecream(22), Some(0));
        assert_eq!(maybe_icecream(23), Some(0));
        assert_eq!(maybe_icecream(24), None);
        assert_eq!(maybe_icecream(25), None);
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:"Options can have a `Some` value, with an inner value, or a `None` value,\nwithout an inner value.\n\nThere are multiple ways to get at the inner value, you can use `unwrap`, or\npattern match. Unwrapping is the easiest, but how do you do it safely so that\nit doesn't panic in your face later?"},{name:"options2",file:"12_options/options2.rs",kind:"test",tests:2,starter:`fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = simple_option();
        let _ = layered_option();
    }

    fn simple_option() {
        let target = "rustlings";
        let optional_target = Some(target);

        // TODO: Make this an if-let statement whose value is \`Some\`.
        word = optional_target {
            assert_eq!(word, target);
        }
    }

    fn layered_option() {
        let range = 10;
        let mut optional_integers: Vec<Option<i8>> = vec![None];

        for i in 1..=range {
            optional_integers.push(Some(i));
        }

        let mut cursor = range;

        // TODO: Make this a while-let statement. Remember that \`Vec::pop()\`
        // adds another layer of \`Option\`. You can do nested pattern matching
        // in if-let and while-let statements.
        integer = optional_integers.pop() {
            assert_eq!(integer, cursor);
            cursor -= 1;
        }

        assert_eq!(cursor, 0);
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = simple_option();
        let _ = layered_option();
    }

    fn simple_option() {
        let target = "rustlings";
        let optional_target = Some(target);

        // if-let
        if let Some(word) = optional_target {
            assert_eq!(word, target);
        }
    }

    fn layered_option() {
        let range = 10;
        let mut optional_integers: Vec<Option<i8>> = vec![None];

        for i in 1..=range {
            optional_integers.push(Some(i));
        }

        let mut cursor = range;

        // while-let with nested pattern matching
        while let Some(Some(integer)) = optional_integers.pop() {
            assert_eq!(integer, cursor);
            cursor -= 1;
        }

        assert_eq!(cursor, 0);
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:`Check out:

- https://doc.rust-lang.org/rust-by-example/flow_control/if_let.html
- https://doc.rust-lang.org/rust-by-example/flow_control/while_let.html

Remember that \`Option\`s can be nested in if-let and while-let statements.

For example: \`if let Some(Some(x)) = y\`

Also see \`Option::flatten\``},{name:"options3",file:"12_options/options3.rs",kind:"main",tests:0,starter:`#[derive(Debug)]
struct Point {
    x: i32,
    y: i32,
}

fn __cf_original_main() {
    let optional_point = Some(Point { x: 100, y: 200 });

    // TODO: Fix the compiler error by adding something to this match statement.
    match optional_point {
        Some(p) => println!("Coordinates are {},{}", p.x, p.y),
        _ => panic!("No match!"),
    }

    println!("{optional_point:?}"); // Don't change this line.
}

fn main() {
    __cf_original_main();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`#[derive(Debug)]
struct Point {
    x: i32,
    y: i32,
}

fn __cf_original_main() {
    let optional_point = Some(Point { x: 100, y: 200 });

    // Solution 1: Matching over the \`Option\` (not \`&Option\`) but without moving
    // out of the \`Some\` variant.
    match optional_point {
        Some(ref p) => println!("Coordinates are {},{}", p.x, p.y),
        //   ^^^ added
        _ => panic!("No match!"),
    }

    // Solution 2: Matching over a reference (\`&Option\`) by added \`&\` before
    // \`optional_point\`.
    match &optional_point {
        //^ added
        Some(p) => println!("Coordinates are {},{}", p.x, p.y),
        _ => panic!("No match!"),
    }

    println!("{optional_point:?}");
}

fn main() {
    __cf_original_main();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:`The compiler says a partial move happened in the \`match\` statement. How can
this be avoided? The compiler shows the correction needed.

After making the correction as suggested by the compiler, read the related docs
page:
https://doc.rust-lang.org/std/keyword.ref.html`}]},{id:"error-handling",folder:"13_error_handling",title:"Results and custom errors",book:"\xA79",blurb:"Make failure a value, propagate it with `?`, and define the error type callers actually need.",exercises:[{name:"errors1",file:"13_error_handling/errors1.rs",kind:"test",tests:2,starter:`// TODO: This function refuses to generate text to be printed on a nametag if
// you pass it an empty string. It'd be nicer if it explained what the problem
// was instead of just returning \`None\`. Thankfully, Rust has a similar
// construct to \`Option\` that can be used to express error conditions. Change
// the function signature and body to return \`Result<String, String>\` instead
// of \`Option<String>\`.
fn generate_nametag_text(name: String) -> Option<String> {
    if name.is_empty() {
        // Empty names aren't allowed
        None
    } else {
        Some(format!("Hi! My name is {name}"))
    }
}

fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = generates_nametag_text_for_a_nonempty_name();
        let _ = explains_why_generating_nametag_text_fails();
    }

    use super::*;

    fn generates_nametag_text_for_a_nonempty_name() {
        assert_eq!(
            generate_nametag_text("Beyonc\xE9".to_string()).as_deref(),
            Ok("Hi! My name is Beyonc\xE9"),
        );
    }

    fn explains_why_generating_nametag_text_fails() {
        assert_eq!(
            generate_nametag_text(String::new())
                .as_ref()
                .map_err(|e| e.as_str()),
            Err("Empty names aren't allowed"),
        );
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`fn generate_nametag_text(name: String) -> Result<String, String> {
    //                                    ^^^^^^         ^^^^^^
    if name.is_empty() {
        // \`Err(String)\` instead of \`None\`.
        Err("Empty names aren't allowed".to_string())
    } else {
        // \`Ok\` instead of \`Some\`.
        Ok(format!("Hi! My name is {name}"))
    }
}

fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = generates_nametag_text_for_a_nonempty_name();
        let _ = explains_why_generating_nametag_text_fails();
    }

    use super::*;

    fn generates_nametag_text_for_a_nonempty_name() {
        assert_eq!(
            generate_nametag_text("Beyonc\xE9".to_string()).as_deref(),
            Ok("Hi! My name is Beyonc\xE9"),
        );
    }

    fn explains_why_generating_nametag_text_fails() {
        assert_eq!(
            generate_nametag_text(String::new())
                .as_ref()
                .map_err(|e| e.as_str()),
            Err("Empty names aren't allowed"),
        );
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:"`Ok` and `Err` are the two variants of `Result`, so what the tests are saying\nis that `generate_nametag_text` should return a `Result` instead of an `Option`.\n\nTo make this change, you'll need to:\n  - update the return type in the function signature to be a `Result<String,\n    String>` that could be the variants `Ok(String)` and `Err(String)`\n  - change the body of the function to return `Ok(\u2026)` where it currently\n    returns `Some(\u2026)`\n  - change the body of the function to return `Err(error message)` where it\n    currently returns `None`"},{name:"errors2",file:"13_error_handling/errors2.rs",kind:"test",tests:2,starter:`// Say we're writing a game where you can buy items with tokens. All items cost
// 5 tokens, and whenever you purchase items there is a processing fee of 1
// token. A player of the game will type in how many items they want to buy, and
// the \`total_cost\` function will calculate the total cost of the items. Since
// the player typed in the quantity, we get it as a string. They might have
// typed anything, not just numbers!
//
// Right now, this function isn't handling the error case at all. What we want
// to do is: If we call the \`total_cost\` function on a string that is not a
// number, that function will return a \`ParseIntError\`. In that case, we want to
// immediately return that error from our function and not try to multiply and
// add.
//
// There are at least two ways to implement this that are both correct. But one
// is a lot shorter!

use std::num::ParseIntError;

fn total_cost(item_quantity: &str) -> Result<i32, ParseIntError> {
    let processing_fee = 1;
    let cost_per_item = 5;

    // TODO: Handle the error case as described above.
    let qty = item_quantity.parse::<i32>();

    Ok(qty * cost_per_item + processing_fee)
}

fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = item_quantity_is_a_valid_number();
        let _ = item_quantity_is_an_invalid_number();
    }

    use super::*;
    use std::num::IntErrorKind;

    fn item_quantity_is_a_valid_number() {
        assert_eq!(total_cost("34"), Ok(171));
    }

    fn item_quantity_is_an_invalid_number() {
        assert_eq!(
            total_cost("beep boop").unwrap_err().kind(),
            &IntErrorKind::InvalidDigit,
        );
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`// Say we're writing a game where you can buy items with tokens. All items cost
// 5 tokens, and whenever you purchase items there is a processing fee of 1
// token. A player of the game will type in how many items they want to buy, and
// the \`total_cost\` function will calculate the total cost of the items. Since
// the player typed in the quantity, we get it as a string. They might have
// typed anything, not just numbers!
//
// Right now, this function isn't handling the error case at all. What we want
// to do is: If we call the \`total_cost\` function on a string that is not a
// number, that function will return a \`ParseIntError\`. In that case, we want to
// immediately return that error from our function and not try to multiply and
// add.
//
// There are at least two ways to implement this that are both correct. But one
// is a lot shorter!

use std::num::ParseIntError;

#[allow(unused_variables, clippy::question_mark)]
fn total_cost(item_quantity: &str) -> Result<i32, ParseIntError> {
    let processing_fee = 1;
    let cost_per_item = 5;

    // Added \`?\` to propagate the error.
    let qty = item_quantity.parse::<i32>()?;
    //                                    ^ added

    // Equivalent to this verbose version:
    let qty = match item_quantity.parse::<i32>() {
        Ok(v) => v,
        Err(e) => return Err(e),
    };

    Ok(qty * cost_per_item + processing_fee)
}

fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = item_quantity_is_a_valid_number();
        let _ = item_quantity_is_an_invalid_number();
    }

    use super::*;
    use std::num::IntErrorKind;

    fn item_quantity_is_a_valid_number() {
        assert_eq!(total_cost("34"), Ok(171));
    }

    fn item_quantity_is_an_invalid_number() {
        assert_eq!(
            total_cost("beep boop").unwrap_err().kind(),
            &IntErrorKind::InvalidDigit,
        );
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:'One way to handle this is using a `match` statement on\n`item_quantity.parse::<i32>()` where the cases are `Ok(something)` and\n`Err(something)`.\n\nThis pattern is very common in Rust, though, so there\'s the `?` operator that\ndoes pretty much what you would make that match statement do for you!\n\nTake a look at this section of the "Error Handling" chapter:\nhttps://doc.rust-lang.org/book/ch09-02-recoverable-errors-with-result.html#a-shortcut-for-propagating-errors-the--operator'},{name:"errors3",file:"13_error_handling/errors3.rs",kind:"main",tests:0,starter:`// This is a program that is trying to use a completed version of the
// \`total_cost\` function from the previous exercise. It's not working though!
// Why not? What should we do to fix it?

use std::num::ParseIntError;

// Don't change this function.
fn total_cost(item_quantity: &str) -> Result<i32, ParseIntError> {
    let processing_fee = 1;
    let cost_per_item = 5;
    let qty = item_quantity.parse::<i32>()?;

    Ok(qty * cost_per_item + processing_fee)
}

// TODO: Fix the compiler error by changing the signature and body of the
// \`main\` function.
fn __cf_original_main() {
    let mut tokens = 100;
    let pretend_user_input = "8";

    // Don't change this line.
    let cost = total_cost(pretend_user_input)?;

    if cost > tokens {
        println!("You can't afford that many!");
    } else {
        tokens -= cost;
        println!("You now have {tokens} tokens.");
    }
}

fn main() {
    __cf_original_main();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`// This is a program that is trying to use a completed version of the
// \`total_cost\` function from the previous exercise. It's not working though!
// Why not? What should we do to fix it?

use std::num::ParseIntError;

// Don't change this function.
fn total_cost(item_quantity: &str) -> Result<i32, ParseIntError> {
    let processing_fee = 1;
    let cost_per_item = 5;
    let qty = item_quantity.parse::<i32>()?;

    Ok(qty * cost_per_item + processing_fee)
}

fn __cf_original_main() -> Result<(), ParseIntError> {
    //    ^^^^^^^^^^^^^^^^^^^^^^^^^^^^ added
    let mut tokens = 100;
    let pretend_user_input = "8";

    let cost = total_cost(pretend_user_input)?;

    if cost > tokens {
        println!("You can't afford that many!");
    } else {
        tokens -= cost;
        println!("You now have {tokens} tokens.");
    }

    // Added this line to return the \`Ok\` variant of the expected \`Result\`.
    Ok(())
}

fn main() {
    __cf_original_main();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:"If other functions can return a `Result`, why shouldn't `main`? It's a fairly\ncommon convention to return something like `Result<(), ErrorType>` from your\n`main` function.\n\nThe unit type `()` is there because nothing is really needed in terms of a\npositive result."},{name:"errors4",file:"13_error_handling/errors4.rs",kind:"test",tests:1,starter:`#[derive(PartialEq, Debug)]
enum CreationError {
    Negative,
    Zero,
}

#[derive(PartialEq, Debug)]
struct PositiveNonzeroInteger(u64);

impl PositiveNonzeroInteger {
    fn new(value: i64) -> Result<Self, CreationError> {
        // TODO: This function shouldn't always return an \`Ok\`.
        // Read the tests below to clarify what should be returned.
        Ok(Self(value as u64))
    }
}

fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = test_creation();
    }

    use super::*;

    fn test_creation() {
        assert_eq!(
            PositiveNonzeroInteger::new(10),
            Ok(PositiveNonzeroInteger(10)),
        );
        assert_eq!(
            PositiveNonzeroInteger::new(-10),
            Err(CreationError::Negative),
        );
        assert_eq!(PositiveNonzeroInteger::new(0), Err(CreationError::Zero));
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`use std::cmp::Ordering;

#[derive(PartialEq, Debug)]
enum CreationError {
    Negative,
    Zero,
}

#[derive(PartialEq, Debug)]
struct PositiveNonzeroInteger(u64);

impl PositiveNonzeroInteger {
    fn new(value: i64) -> Result<Self, CreationError> {
        match value.cmp(&0) {
            Ordering::Less => Err(CreationError::Negative),
            Ordering::Equal => Err(CreationError::Zero),
            Ordering::Greater => Ok(Self(value as u64)),
        }
    }
}

fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = test_creation();
    }

    use super::*;

    fn test_creation() {
        assert_eq!(
            PositiveNonzeroInteger::new(10),
            Ok(PositiveNonzeroInteger(10)),
        );
        assert_eq!(
            PositiveNonzeroInteger::new(-10),
            Err(CreationError::Negative),
        );
        assert_eq!(PositiveNonzeroInteger::new(0), Err(CreationError::Zero));
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:"`PositiveNonzeroInteger::new` is always creating a new instance and returning\nan `Ok` result. But it should be doing some checking, returning an `Err` if\nthose checks fail, and only returning an `Ok` if those checks determine that\neverything is\u2026 okay :)"},{name:"errors5",file:"13_error_handling/errors5.rs",kind:"main",tests:0,starter:`// This exercise is an altered version of the \`errors4\` exercise. It uses some
// concepts that we won't get to until later in the course, like \`Box\` and the
// \`From\` trait. It's not important to understand them in detail right now, but
// you can read ahead if you like. For now, think of the \`Box<dyn ???>\` type as
// an "I want anything that does ???" type.
//
// In short, this particular use case for boxes is for when you want to own a
// value and you care only that it is a type which implements a particular
// trait. To do so, the \`Box\` is declared as of type \`Box<dyn Trait>\` where
// \`Trait\` is the trait the compiler looks for on any value used in that
// context. For this exercise, that context is the potential errors which
// can be returned in a \`Result\`.

use std::error::Error;
use std::fmt;

#[derive(PartialEq, Debug)]
enum CreationError {
    Negative,
    Zero,
}

// This is required so that \`CreationError\` can implement \`Error\`.
impl fmt::Display for CreationError {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        let description = match *self {
            CreationError::Negative => "number is negative",
            CreationError::Zero => "number is zero",
        };
        f.write_str(description)
    }
}

impl Error for CreationError {}

#[derive(PartialEq, Debug)]
struct PositiveNonzeroInteger(u64);

impl PositiveNonzeroInteger {
    fn new(value: i64) -> Result<PositiveNonzeroInteger, CreationError> {
        match value {
            x if x < 0 => Err(CreationError::Negative),
            0 => Err(CreationError::Zero),
            x => Ok(PositiveNonzeroInteger(x as u64)),
        }
    }
}

// TODO: Add the correct return type \`Result<(), Box<dyn ???>>\`. What can we
// use to describe both errors? Is there a trait which both errors implement?
fn __cf_original_main() {
    let pretend_user_input = "42";
    let x: i64 = pretend_user_input.parse()?;
    println!("output={:?}", PositiveNonzeroInteger::new(x)?);
    Ok(())
}

fn main() {
    __cf_original_main();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`// This exercise is an altered version of the \`errors4\` exercise. It uses some
// concepts that we won't get to until later in the course, like \`Box\` and the
// \`From\` trait. It's not important to understand them in detail right now, but
// you can read ahead if you like. For now, think of the \`Box<dyn ???>\` type as
// an "I want anything that does ???" type.
//
// In short, this particular use case for boxes is for when you want to own a
// value and you care only that it is a type which implements a particular
// trait. To do so, The \`Box\` is declared as of type \`Box<dyn Trait>\` where
// \`Trait\` is the trait the compiler looks for on any value used in that
// context. For this exercise, that context is the potential errors which
// can be returned in a \`Result\`.

use std::error::Error;
use std::fmt;

#[derive(PartialEq, Debug)]
enum CreationError {
    Negative,
    Zero,
}

// This is required so that \`CreationError\` can implement \`Error\`.
impl fmt::Display for CreationError {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        let description = match *self {
            CreationError::Negative => "number is negative",
            CreationError::Zero => "number is zero",
        };
        f.write_str(description)
    }
}

impl Error for CreationError {}

#[derive(PartialEq, Debug)]
struct PositiveNonzeroInteger(u64);

impl PositiveNonzeroInteger {
    fn new(value: i64) -> Result<PositiveNonzeroInteger, CreationError> {
        match value {
            x if x < 0 => Err(CreationError::Negative),
            0 => Err(CreationError::Zero),
            x => Ok(PositiveNonzeroInteger(x as u64)),
        }
    }
}

fn __cf_original_main() -> Result<(), Box<dyn Error>> {
    let pretend_user_input = "42";
    let x: i64 = pretend_user_input.parse()?;
    println!("output={:?}", PositiveNonzeroInteger::new(x)?);
    Ok(())
}

fn main() {
    __cf_original_main();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:"There are two different possible `Result` types produced within the `main`\nfunction, which are propagated using the `?` operators. How do we declare a\nreturn type for the `main` function that allows both?\n\nUnder the hood, the `?` operator calls `From::from` on the error value to\nconvert it to a boxed trait object, a `Box<dyn Error>`. This boxed trait object\nis polymorphic, and since all errors implement the `Error` trait, we can capture\nlots of different errors in one `Box` object.\n\nCheck out this section of The Book:\nhttps://doc.rust-lang.org/book/ch09-02-recoverable-errors-with-result.html#a-shortcut-for-propagating-errors-the--operator\n\nRead more about boxing errors:\nhttps://doc.rust-lang.org/stable/rust-by-example/error/multiple_error_types/boxing_errors.html\n\nRead more about using the `?` operator with boxed errors:\nhttps://doc.rust-lang.org/stable/rust-by-example/error/multiple_error_types/reenter_question_mark.html"},{name:"errors6",file:"13_error_handling/errors6.rs",kind:"test",tests:4,starter:`// Using catch-all error types like \`Box<dyn Error>\` isn't recommended for
// library code where callers might want to make decisions based on the error
// content instead of printing it out or propagating it further. Here, we define
// a custom error type to make it possible for callers to decide what to do next
// when our function returns an error.

use std::num::ParseIntError;

#[derive(PartialEq, Debug)]
enum CreationError {
    Negative,
    Zero,
}

// A custom error type that we will be using in \`PositiveNonzeroInteger::parse\`.
#[derive(PartialEq, Debug)]
enum ParsePosNonzeroError {
    Creation(CreationError),
    ParseInt(ParseIntError),
}

impl ParsePosNonzeroError {
    fn from_creation(err: CreationError) -> Self {
        Self::Creation(err)
    }

    // TODO: Add another error conversion function here.
    // fn from_parse_int(???) -> Self { ??? }
}

#[derive(PartialEq, Debug)]
struct PositiveNonzeroInteger(u64);

impl PositiveNonzeroInteger {
    fn new(value: i64) -> Result<Self, CreationError> {
        match value {
            x if x < 0 => Err(CreationError::Negative),
            0 => Err(CreationError::Zero),
            x => Ok(Self(x as u64)),
        }
    }

    fn parse(s: &str) -> Result<Self, ParsePosNonzeroError> {
        // TODO: change this to return an appropriate error instead of panicking
        // when \`parse()\` returns an error.
        let x: i64 = s.parse().unwrap();
        Self::new(x).map_err(ParsePosNonzeroError::from_creation)
    }
}

fn __cf_original_main() {
    // You can optionally experiment here.
}

mod test {
    pub fn __cf_run_all() {
        let _ = test_parse_error();
        let _ = test_negative();
        let _ = test_zero();
        let _ = test_positive();
    }

    use super::*;

    fn test_parse_error() {
        assert!(matches!(
            PositiveNonzeroInteger::parse("not a number"),
            Err(ParsePosNonzeroError::ParseInt(_)),
        ));
    }

    fn test_negative() {
        assert_eq!(
            PositiveNonzeroInteger::parse("-555"),
            Err(ParsePosNonzeroError::Creation(CreationError::Negative)),
        );
    }

    fn test_zero() {
        assert_eq!(
            PositiveNonzeroInteger::parse("0"),
            Err(ParsePosNonzeroError::Creation(CreationError::Zero)),
        );
    }

    fn test_positive() {
        let x = PositiveNonzeroInteger::new(42).unwrap();
        assert_eq!(x.0, 42);
        assert_eq!(PositiveNonzeroInteger::parse("42"), Ok(x));
    }
}

fn main() {
    test::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`// Using catch-all error types like \`Box<dyn Error>\` isn't recommended for
// library code where callers might want to make decisions based on the error
// content instead of printing it out or propagating it further. Here, we define
// a custom error type to make it possible for callers to decide what to do next
// when our function returns an error.

use std::num::ParseIntError;

#[derive(PartialEq, Debug)]
enum CreationError {
    Negative,
    Zero,
}

// A custom error type that we will be using in \`PositiveNonzeroInteger::parse\`.
#[derive(PartialEq, Debug)]
enum ParsePosNonzeroError {
    Creation(CreationError),
    ParseInt(ParseIntError),
}

impl ParsePosNonzeroError {
    fn from_creation(err: CreationError) -> Self {
        Self::Creation(err)
    }

    fn from_parse_int(err: ParseIntError) -> Self {
        Self::ParseInt(err)
    }
}

// As an alternative solution, implementing the \`From\` trait allows for the
// automatic conversion from a \`ParseIntError\` into a \`ParsePosNonzeroError\`
// using the \`?\` operator, without the need to call \`map_err\`.
//
// \`\`\`
// let x: i64 = s.parse()?;
// \`\`\`
//
// Traits like \`From\` will be dealt with in later exercises.
impl From<ParseIntError> for ParsePosNonzeroError {
    fn from(err: ParseIntError) -> Self {
        ParsePosNonzeroError::ParseInt(err)
    }
}

#[derive(PartialEq, Debug)]
struct PositiveNonzeroInteger(u64);

impl PositiveNonzeroInteger {
    fn new(value: i64) -> Result<Self, CreationError> {
        match value {
            x if x < 0 => Err(CreationError::Negative),
            0 => Err(CreationError::Zero),
            x => Ok(Self(x as u64)),
        }
    }

    fn parse(s: &str) -> Result<Self, ParsePosNonzeroError> {
        // Return an appropriate error instead of panicking when \`parse()\`
        // returns an error.
        let x: i64 = s.parse().map_err(ParsePosNonzeroError::from_parse_int)?;
        //                    ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
        Self::new(x).map_err(ParsePosNonzeroError::from_creation)
    }
}

fn __cf_original_main() {
    // You can optionally experiment here.
}

mod test {
    pub fn __cf_run_all() {
        let _ = test_parse_error();
        let _ = test_negative();
        let _ = test_zero();
        let _ = test_positive();
    }

    use super::*;

    fn test_parse_error() {
        assert!(matches!(
            PositiveNonzeroInteger::parse("not a number"),
            Err(ParsePosNonzeroError::ParseInt(_)),
        ));
    }

    fn test_negative() {
        assert_eq!(
            PositiveNonzeroInteger::parse("-555"),
            Err(ParsePosNonzeroError::Creation(CreationError::Negative)),
        );
    }

    fn test_zero() {
        assert_eq!(
            PositiveNonzeroInteger::parse("0"),
            Err(ParsePosNonzeroError::Creation(CreationError::Zero)),
        );
    }

    fn test_positive() {
        let x = PositiveNonzeroInteger::new(42).unwrap();
        assert_eq!(x.0, 42);
        assert_eq!(PositiveNonzeroInteger::parse("42"), Ok(x));
    }
}

fn main() {
    test::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:"This exercise uses a completed version of `PositiveNonzeroInteger` from the\nprevious exercises.\n\nBelow the line that `TODO` asks you to change, there is an example of using\nthe `map_err()` method on a `Result` to transform one type of error into\nanother. Try using something similar on the `Result` from `parse()`. You\ncan then use the `?` operator to return early.\n\nRead more about `map_err()` in the `std::result` documentation:\nhttps://doc.rust-lang.org/std/result/enum.Result.html#method.map_err"}]},{id:"generics",folder:"14_generics",title:"Generic functions and types",book:"\xA710",blurb:"Write one implementation over a family of types, with enough bounds to make the operation meaningful.",exercises:[{name:"generics1",file:"14_generics/generics1.rs",kind:"main",tests:0,starter:`// \`Vec<T>\` is generic over the type \`T\`. In most cases, the compiler is able to
// infer \`T\`, for example after pushing a value with a concrete type to the vector.
// But in this exercise, the compiler needs some help through a type annotation.

fn __cf_original_main() {
    // TODO: Fix the compiler error by annotating the type of the vector
    // \`Vec<T>\`. Choose \`T\` as some integer type that can be created from
    // \`u8\` and \`i8\`.
    let mut numbers = Vec::new();

    // Don't change the lines below.
    let n1: u8 = 42;
    numbers.push(n1.into());
    let n2: i8 = -1;
    numbers.push(n2.into());

    println!("{numbers:?}");
}

fn main() {
    __cf_original_main();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`// \`Vec<T>\` is generic over the type \`T\`. In most cases, the compiler is able to
// infer \`T\`, for example after pushing a value with a concrete type to the vector.
// But in this exercise, the compiler needs some help through a type annotation.

fn __cf_original_main() {
    // \`u8\` and \`i8\` can both be converted to \`i16\`.
    let mut numbers: Vec<i16> = Vec::new();
    //             ^^^^^^^^^^ added

    // Don't change the lines below.
    let n1: u8 = 42;
    numbers.push(n1.into());
    let n2: i8 = -1;
    numbers.push(n2.into());

    println!("{numbers:?}");
}

fn main() {
    __cf_original_main();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:"Vectors in Rust make use of generics to create dynamically sized arrays of any\ntype.\nIf the vector `numbers` has the type `Vec<T>`, then we can only push values of\ntype `T` to it. By using `into()` before pushing, we ask the compiler to convert\n`n1` and `n2` to `T`. But the compiler doesn't know what `T` is yet and needs a\ntype annotation.\n\n`u8` and `i8` can both be converted to `i16`, `i32` and `i64`. Choose one for\nthe generic of the vector."},{name:"generics2",file:"14_generics/generics2.rs",kind:"test",tests:2,starter:`// This powerful wrapper provides the ability to store a positive integer value.
// TODO: Rewrite it using a generic so that it supports wrapping ANY type.
struct Wrapper {
    value: u32,
}

// TODO: Adapt the struct's implementation to be generic over the wrapped value.
impl Wrapper {
    fn new(value: u32) -> Self {
        Wrapper { value }
    }
}

fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = store_u32_in_wrapper();
        let _ = store_str_in_wrapper();
    }

    use super::*;

    fn store_u32_in_wrapper() {
        assert_eq!(Wrapper::new(42).value, 42);
    }

    fn store_str_in_wrapper() {
        assert_eq!(Wrapper::new("Foo").value, "Foo");
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`struct Wrapper<T> {
    value: T,
}

impl<T> Wrapper<T> {
    fn new(value: T) -> Self {
        Wrapper { value }
    }
}

fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = store_u32_in_wrapper();
        let _ = store_str_in_wrapper();
    }

    use super::*;

    fn store_u32_in_wrapper() {
        assert_eq!(Wrapper::new(42).value, 42);
    }

    fn store_str_in_wrapper() {
        assert_eq!(Wrapper::new("Foo").value, "Foo");
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:`Related section in The Book:
https://doc.rust-lang.org/book/ch10-01-syntax.html#in-method-definitions`}]},{id:"traits",folder:"15_traits",title:"Traits and shared behaviour",book:"\xA710.2",blurb:"Describe behaviour in a trait, implement it for a type, and use a bound instead of naming concrete types.",exercises:[{name:"traits1",file:"15_traits/traits1.rs",kind:"test",tests:2,starter:`// The trait \`AppendBar\` has only one function which appends "Bar" to any object
// implementing this trait.
trait AppendBar {
    fn append_bar(self) -> Self;
}

impl AppendBar for String {
    // TODO: Implement \`AppendBar\` for the type \`String\`.
}

fn __cf_original_main() {
    let s = String::from("Foo");
    let s = s.append_bar();
    println!("s: {s}");
}

mod tests {
    pub fn __cf_run_all() {
        let _ = is_foo_bar();
        let _ = is_bar_bar();
    }

    use super::*;

    fn is_foo_bar() {
        assert_eq!(String::from("Foo").append_bar(), "FooBar");
    }

    fn is_bar_bar() {
        assert_eq!(String::from("").append_bar().append_bar(), "BarBar");
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`// The trait \`AppendBar\` has only one function which appends "Bar" to any object
// implementing this trait.
trait AppendBar {
    fn append_bar(self) -> Self;
}

impl AppendBar for String {
    fn append_bar(self) -> Self {
        self + "Bar"
    }
}

fn __cf_original_main() {
    let s = String::from("Foo");
    let s = s.append_bar();
    println!("s: {s}");
}

mod tests {
    pub fn __cf_run_all() {
        let _ = is_foo_bar();
        let _ = is_bar_bar();
    }

    use super::*;

    fn is_foo_bar() {
        assert_eq!(String::from("Foo").append_bar(), "FooBar");
    }

    fn is_bar_bar() {
        assert_eq!(String::from("").append_bar().append_bar(), "BarBar");
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:"More about traits in The Book:\nhttps://doc.rust-lang.org/book/ch10-02-traits.html\n\nThe `+` operator can concatenate a `String` with a `&str`."},{name:"traits2",file:"15_traits/traits2.rs",kind:"test",tests:1,starter:`trait AppendBar {
    fn append_bar(self) -> Self;
}

// TODO: Implement the trait \`AppendBar\` for a vector of strings.
// \`append_bar\` should push the string "Bar" into the vector.

fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = is_vec_pop_eq_bar();
    }

    use super::*;

    fn is_vec_pop_eq_bar() {
        let mut foo = vec![String::from("Foo")].append_bar();
        assert_eq!(foo.pop().unwrap(), "Bar");
        assert_eq!(foo.pop().unwrap(), "Foo");
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`trait AppendBar {
    fn append_bar(self) -> Self;
}

impl AppendBar for Vec<String> {
    fn append_bar(mut self) -> Self {
        //        ^^^ this is important
        self.push(String::from("Bar"));
        self
    }
}

fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = is_vec_pop_eq_bar();
    }

    use super::*;

    fn is_vec_pop_eq_bar() {
        let mut foo = vec![String::from("Foo")].append_bar();
        assert_eq!(foo.pop().unwrap(), "Bar");
        assert_eq!(foo.pop().unwrap(), "Foo");
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:"Notice how the trait takes ownership of `self` and returns `Self`.\n\nAlthough the signature of `append_bar` in the trait takes `self` as argument,\nthe implementation can take `mut self` instead. This is possible because the\nvalue is owned anyway."},{name:"traits3",file:"15_traits/traits3.rs",kind:"test",tests:1,starter:`trait Licensed {
    // TODO: Add a default implementation for \`licensing_info\` so that
    // implementors like the two structs below can share that default behavior
    // without repeating the function.
    // The default license information should be the string "Default license".
    fn licensing_info(&self) -> String;
}

struct SomeSoftware {
    version_number: i32,
}

struct OtherSoftware {
    version_number: String,
}

impl Licensed for SomeSoftware {} // Don't edit this line.
impl Licensed for OtherSoftware {} // Don't edit this line.

fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = is_licensing_info_the_same();
    }

    use super::*;

    fn is_licensing_info_the_same() {
        let licensing_info = "Default license";
        let some_software = SomeSoftware { version_number: 1 };
        let other_software = OtherSoftware {
            version_number: "v2.0.0".to_string(),
        };
        assert_eq!(some_software.licensing_info(), licensing_info);
        assert_eq!(other_software.licensing_info(), licensing_info);
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`trait Licensed {
    fn licensing_info(&self) -> String {
        "Default license".to_string()
    }
}

struct SomeSoftware {
    version_number: i32,
}

struct OtherSoftware {
    version_number: String,
}

impl Licensed for SomeSoftware {}
impl Licensed for OtherSoftware {}

fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = is_licensing_info_the_same();
    }

    use super::*;

    fn is_licensing_info_the_same() {
        let licensing_info = "Default license";
        let some_software = SomeSoftware { version_number: 1 };
        let other_software = OtherSoftware {
            version_number: "v2.0.0".to_string(),
        };
        assert_eq!(some_software.licensing_info(), licensing_info);
        assert_eq!(other_software.licensing_info(), licensing_info);
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:`Traits can have a default implementation for functions. Data types that
implement the trait can then use the default version of these functions
if they choose not to implement the function themselves.

Related section in The Book:
https://doc.rust-lang.org/book/ch10-02-traits.html#default-implementations`},{name:"traits4",file:"15_traits/traits4.rs",kind:"test",tests:2,starter:`trait Licensed {
    fn licensing_info(&self) -> String {
        "Default license".to_string()
    }
}

struct SomeSoftware;
struct OtherSoftware;

impl Licensed for SomeSoftware {}
impl Licensed for OtherSoftware {}

// TODO: Fix the compiler error by only changing the signature of this function.
fn compare_license_types(software1: ???, software2: ???) -> bool {
    software1.licensing_info() == software2.licensing_info()
}

fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = compare_license_information();
        let _ = compare_license_information_backwards();
    }

    use super::*;

    fn compare_license_information() {
        assert!(compare_license_types(SomeSoftware, OtherSoftware));
    }

    fn compare_license_information_backwards() {
        assert!(compare_license_types(OtherSoftware, SomeSoftware));
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`trait Licensed {
    fn licensing_info(&self) -> String {
        "Default license".to_string()
    }
}

struct SomeSoftware;
struct OtherSoftware;

impl Licensed for SomeSoftware {}
impl Licensed for OtherSoftware {}

fn compare_license_types(software1: impl Licensed, software2: impl Licensed) -> bool {
    //                              ^^^^^^^^^^^^^             ^^^^^^^^^^^^^
    software1.licensing_info() == software2.licensing_info()
}

fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = compare_license_information();
        let _ = compare_license_information_backwards();
    }

    use super::*;

    fn compare_license_information() {
        assert!(compare_license_types(SomeSoftware, OtherSoftware));
    }

    fn compare_license_information_backwards() {
        assert!(compare_license_types(OtherSoftware, SomeSoftware));
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:"Instead of using concrete types as parameters you can use traits. Try replacing\n`???` with `impl [what goes here?]`.\n\nRelated section in The Book:\nhttps://doc.rust-lang.org/book/ch10-02-traits.html#traits-as-parameters"},{name:"traits5",file:"15_traits/traits5.rs",kind:"test",tests:1,starter:`trait SomeTrait {
    fn some_function(&self) -> bool {
        true
    }
}

trait OtherTrait {
    fn other_function(&self) -> bool {
        true
    }
}

struct SomeStruct;
impl SomeTrait for SomeStruct {}
impl OtherTrait for SomeStruct {}

struct OtherStruct;
impl SomeTrait for OtherStruct {}
impl OtherTrait for OtherStruct {}

// TODO: Fix the compiler error by only changing the signature of this function.
fn some_func(item: ???) -> bool {
    item.some_function() && item.other_function()
}

fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = test_some_func();
    }

    use super::*;

    fn test_some_func() {
        assert!(some_func(SomeStruct));
        assert!(some_func(OtherStruct));
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`trait SomeTrait {
    fn some_function(&self) -> bool {
        true
    }
}

trait OtherTrait {
    fn other_function(&self) -> bool {
        true
    }
}

struct SomeStruct;
impl SomeTrait for SomeStruct {}
impl OtherTrait for SomeStruct {}

struct OtherStruct;
impl SomeTrait for OtherStruct {}
impl OtherTrait for OtherStruct {}

fn some_func(item: impl SomeTrait + OtherTrait) -> bool {
    //             ^^^^^^^^^^^^^^^^^^^^^^^^^^^
    item.some_function() && item.other_function()
}

fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = test_some_func();
    }

    use super::*;

    fn test_some_func() {
        assert!(some_func(SomeStruct));
        assert!(some_func(OtherStruct));
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:`To ensure a parameter implements multiple traits use the '+ syntax'. Try
replacing \`???\` with 'impl [what goes here?] + [what goes here?]'.

Related section in The Book:
https://doc.rust-lang.org/book/ch10-02-traits.html#specifying-multiple-trait-bounds-with-the--syntax`}]},{id:"lifetimes",folder:"16_lifetimes",title:"Lifetime relationships",book:"\xA710.3",blurb:"Read a lifetime as a relationship between references, not a timer. Annotate only when the relationship needs naming.",exercises:[{name:"lifetimes1",file:"16_lifetimes/lifetimes1.rs",kind:"test",tests:1,starter:`// The Rust compiler needs to know how to check whether supplied references are
// valid, so that it can let the programmer know if a reference is at risk of
// going out of scope before it is used. Remember, references are borrows and do
// not own their own data. What if their owner goes out of scope?

// TODO: Fix the compiler error by updating the function signature.
fn longest(x: &str, y: &str) -> &str {
    if x.len() > y.len() {
        x
    } else {
        y
    }
}

fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = test_longest();
    }

    use super::*;

    fn test_longest() {
        assert_eq!(longest("abcd", "123"), "abcd");
        assert_eq!(longest("abc", "1234"), "1234");
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`// The Rust compiler needs to know how to check whether supplied references are
// valid, so that it can let the programmer know if a reference is at risk of
// going out of scope before it is used. Remember, references are borrows and do
// not own their own data. What if their owner goes out of scope?

fn longest<'a>(x: &'a str, y: &'a str) -> &'a str {
    //    ^^^^     ^^          ^^          ^^
    if x.len() > y.len() { x } else { y }
}

fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = test_longest();
    }

    use super::*;

    fn test_longest() {
        assert_eq!(longest("abcd", "123"), "abcd");
        assert_eq!(longest("abc", "1234"), "1234");
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:`Let the compiler guide you. Also take a look at The Book if you need help:
https://doc.rust-lang.org/book/ch10-03-lifetime-syntax.html`},{name:"lifetimes2",file:"16_lifetimes/lifetimes2.rs",kind:"main",tests:0,starter:`// Don't change this function.
fn longest<'a>(x: &'a str, y: &'a str) -> &'a str {
    if x.len() > y.len() {
        x
    } else {
        y
    }
}

fn __cf_original_main() {
    // TODO: Fix the compiler error by moving one line.

    let string1 = String::from("long string is long");
    let result;
    {
        let string2 = String::from("xyz");
        result = longest(&string1, &string2);
    }
    println!("The longest string is '{result}'");
}

fn main() {
    __cf_original_main();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`fn longest<'a>(x: &'a str, y: &'a str) -> &'a str {
    if x.len() > y.len() { x } else { y }
}

fn __cf_original_main() {
    let string1 = String::from("long string is long");
    // Solution1: You can move \`strings2\` out of the inner block so that it is
    // not dropped before the print statement.
    let string2 = String::from("xyz");
    let result;
    {
        result = longest(&string1, &string2);
    }
    println!("The longest string is '{result}'");
    // \`string2\` dropped at the end of the function.

    // =========================================================================

    let string1 = String::from("long string is long");
    let result;
    {
        let string2 = String::from("xyz");
        result = longest(&string1, &string2);
        // Solution2: You can move the print statement into the inner block so
        // that it is executed before \`string2\` is dropped.
        println!("The longest string is '{result}'");
        // \`string2\` dropped here (end of the inner scope).
    }
}

fn main() {
    __cf_original_main();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:"Remember that the generic lifetime `'a` will get the concrete lifetime that is\nequal to the smaller of the lifetimes of `x` and `y`.\n\nYou can take at least two paths to achieve the desired result while keeping the\ninner block:\n1. Move the `string2` declaration to make it live as long as `string1` (how is\n   `result` declared?)\n2. Move `println!` into the inner block"},{name:"lifetimes3",file:"16_lifetimes/lifetimes3.rs",kind:"main",tests:0,starter:`// Lifetimes are also needed when structs hold references.

// TODO: Fix the compiler errors about the struct.
struct Book {
    author: &str,
    title: &str,
}

fn __cf_original_main() {
    let book = Book {
        author: "George Orwell",
        title: "1984",
    };

    println!("{} by {}", book.title, book.author);
}

fn main() {
    __cf_original_main();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`// Lifetimes are also needed when structs hold references.

struct Book<'a> {
    //     ^^^^ added a lifetime annotation
    author: &'a str,
    //       ^^
    title: &'a str,
    //      ^^
}

fn __cf_original_main() {
    let book = Book {
        author: "George Orwell",
        title: "1984",
    };

    println!("{} by {}", book.title, book.author);
}

fn main() {
    __cf_original_main();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:"Let the compiler guide you :)"}]},{id:"tests",folder:"17_tests",title:"Tests as executable evidence",book:"\xA711.1",blurb:"Write assertions that fail for the right reason and keep test modules close to the code they describe.",exercises:[{name:"tests1",file:"17_tests/tests1.rs",kind:"test",tests:1,starter:`// Tests are important to ensure that your code does what you think it should
// do.

fn is_even(n: i64) -> bool {
    n % 2 == 0
}

fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = you_can_assert();
    }

    // TODO: Import \`is_even\`. You can use a wildcard to import everything in
    // the outer module.

    fn you_can_assert() {
        // TODO: Test the function \`is_even\` with some values.
        assert!();
        assert!();
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`// Tests are important to ensure that your code does what you think it should
// do.

fn is_even(n: i64) -> bool {
    n % 2 == 0
}

fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = you_can_assert();
    }

    // When writing unit tests, it is common to import everything from the outer
    // module (\`super\`) using a wildcard.
    use super::*;

    fn you_can_assert() {
        assert!(is_even(0));
        assert!(!is_even(-1));
        //      ^ You can assert \`false\` using the negation operator \`!\`.
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:"`assert!` is a macro that needs an argument. Depending on the value of the\nargument, `assert!` will do nothing (in which case the test will pass) or\n`assert!` will panic (in which case the test will fail).\n\nSo try giving different values to `assert!` and see which ones compile, which\nones pass, and which ones fail :)\n\nIf you want to check for `false`, you can negate the result of what you're\nchecking using `!`, like `assert!(!\u2026)`."},{name:"tests2",file:"17_tests/tests2.rs",kind:"test",tests:1,starter:`// Calculates the power of 2 using a bit shift.
// \`1 << n\` is equivalent to "2 to the power of n".
fn power_of_2(n: u8) -> u64 {
    1 << n
}

fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = you_can_assert_eq();
    }

    use super::*;

    fn you_can_assert_eq() {
        // TODO: Test the function \`power_of_2\` with some values.
        assert_eq!();
        assert_eq!();
        assert_eq!();
        assert_eq!();
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`// Calculates the power of 2 using a bit shift.
// \`1 << n\` is equivalent to "2 to the power of n".
fn power_of_2(n: u8) -> u64 {
    1 << n
}

fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = you_can_assert_eq();
    }

    use super::*;

    fn you_can_assert_eq() {
        assert_eq!(power_of_2(0), 1);
        assert_eq!(power_of_2(1), 2);
        assert_eq!(power_of_2(2), 4);
        assert_eq!(power_of_2(3), 8);
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:"`assert_eq!` is a macro that takes two arguments and compares them. Try giving\nit two values that are equal! Try giving it two arguments that are different!\nTry switching which argument comes first and which comes second!"},{name:"tests3",file:"17_tests/tests3.rs",kind:"test",tests:1,starter:`struct Rectangle {
    width: i32,
    height: i32,
}

impl Rectangle {
    // Don't change this function.
    fn new(width: i32, height: i32) -> Self {
        if width <= 0 || height <= 0 {
            // Returning a \`Result\` would be better here. But we want to learn
            // how to test functions that can panic.
            panic!("Rectangle width and height must be positive");
        }

        Rectangle { width, height }
    }
}

fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = correct_width_and_height();
        let _ = negative_width();
        let _ = negative_height();
    }

    use super::*;

    fn correct_width_and_height() {
        // TODO: This test should check if the rectangle has the size that we
        // pass to its constructor.
        let rect = Rectangle::new(10, 20);
        assert_eq!(todo!(), 10); // Check width
        assert_eq!(todo!(), 20); // Check height
    }

    // TODO: This test should check if the program panics when we try to create
    // a rectangle with negative width.
    fn negative_width() {
        let _rect = Rectangle::new(-10, 10);
    }

    // TODO: This test should check if the program panics when we try to create
    // a rectangle with negative height.
    fn negative_height() {
        let _rect = Rectangle::new(10, -10);
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`struct Rectangle {
    width: i32,
    height: i32,
}

impl Rectangle {
    // Don't change this function.
    fn new(width: i32, height: i32) -> Self {
        if width <= 0 || height <= 0 {
            // Returning a \`Result\` would be better here. But we want to learn
            // how to test functions that can panic.
            panic!("Rectangle width and height must be positive");
        }

        Rectangle { width, height }
    }
}

fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = correct_width_and_height();
    }

    use super::*;

    fn correct_width_and_height() {
        let rect = Rectangle::new(10, 20);
        assert_eq!(rect.width, 10); // Check width
        assert_eq!(rect.height, 20); // Check height
    }

    // Added this attribute to check that the test panics.
    fn negative_width() {
        let _rect = Rectangle::new(-10, 10);
    }

    // Added this attribute to check that the test panics.
    fn negative_height() {
        let _rect = Rectangle::new(10, -10);
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:`We expect the method \`Rectangle::new\` to panic for negative values.

To handle that, you need to add a special attribute to the test function.

You can refer to the docs:
https://doc.rust-lang.org/book/ch11-01-writing-tests.html#checking-for-panics-with-should_panic`}]},{id:"iterators",folder:"18_iterators",title:"Iterator chains",book:"\xA713.2\u20134",blurb:"Move from manual indexes to adapters and consumers, and let the type of the collection drive the chain.",exercises:[{name:"iterators1",file:"18_iterators/iterators1.rs",kind:"test",tests:1,starter:`// When performing operations on elements within a collection, iterators are
// essential. This module helps you get familiar with the structure of using an
// iterator and how to go through elements within an iterable collection.

fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = iterators();
    }

    fn iterators() {
        let my_fav_fruits = ["banana", "custard apple", "avocado", "peach", "raspberry"];

        // TODO: Create an iterator over the array.
        let mut fav_fruits_iterator = todo!();

        assert_eq!(fav_fruits_iterator.next(), Some(&"banana"));
        assert_eq!(fav_fruits_iterator.next(), todo!()); // TODO: Replace \`todo!()\`
        assert_eq!(fav_fruits_iterator.next(), Some(&"avocado"));
        assert_eq!(fav_fruits_iterator.next(), todo!()); // TODO: Replace \`todo!()\`
        assert_eq!(fav_fruits_iterator.next(), Some(&"raspberry"));
        assert_eq!(fav_fruits_iterator.next(), todo!()); // TODO: Replace \`todo!()\`
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`// When performing operations on elements within a collection, iterators are
// essential. This module helps you get familiar with the structure of using an
// iterator and how to go through elements within an iterable collection.

fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = iterators();
    }

    fn iterators() {
        let my_fav_fruits = ["banana", "custard apple", "avocado", "peach", "raspberry"];

        // Create an iterator over the array.
        let mut fav_fruits_iterator = my_fav_fruits.iter();

        assert_eq!(fav_fruits_iterator.next(), Some(&"banana"));
        assert_eq!(fav_fruits_iterator.next(), Some(&"custard apple"));
        assert_eq!(fav_fruits_iterator.next(), Some(&"avocado"));
        assert_eq!(fav_fruits_iterator.next(), Some(&"peach"));
        assert_eq!(fav_fruits_iterator.next(), Some(&"raspberry"));
        assert_eq!(fav_fruits_iterator.next(), None);
        //                                     ^^^^ reached the end
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:`An iterator goes through all elements in a collection, but what if we've run
out of elements? What should we expect here? If you're stuck, take a look at
https://doc.rust-lang.org/std/iter/trait.Iterator.html`},{name:"iterators2",file:"18_iterators/iterators2.rs",kind:"test",tests:4,starter:`// In this exercise, you'll learn some of the unique advantages that iterators
// can offer.

// TODO: Complete the \`capitalize_first\` function.
// "hello" -> "Hello"
fn capitalize_first(input: &str) -> String {
    let mut chars = input.chars();
    match chars.next() {
        None => String::new(),
        Some(first) => todo!(),
    }
}

// TODO: Apply the \`capitalize_first\` function to a slice of string slices.
// Return a vector of strings.
// ["hello", "world"] -> ["Hello", "World"]
fn capitalize_words_vector(words: &[&str]) -> Vec<String> {
    // ???
}

// TODO: Apply the \`capitalize_first\` function again to a slice of string
// slices. Return a single string.
// ["hello", " ", "world"] -> "Hello World"
fn capitalize_words_string(words: &[&str]) -> String {
    // ???
}

fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = test_success();
        let _ = test_empty();
        let _ = test_iterate_string_vec();
        let _ = test_iterate_into_string();
    }

    use super::*;

    fn test_success() {
        assert_eq!(capitalize_first("hello"), "Hello");
    }

    fn test_empty() {
        assert_eq!(capitalize_first(""), "");
    }

    fn test_iterate_string_vec() {
        let words = vec!["hello", "world"];
        assert_eq!(capitalize_words_vector(&words), ["Hello", "World"]);
    }

    fn test_iterate_into_string() {
        let words = vec!["hello", " ", "world"];
        assert_eq!(capitalize_words_string(&words), "Hello World");
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`// In this exercise, you'll learn some of the unique advantages that iterators
// can offer.

// "hello" -> "Hello"
fn capitalize_first(input: &str) -> String {
    let mut chars = input.chars();
    match chars.next() {
        None => String::new(),
        Some(first) => first.to_uppercase().to_string() + chars.as_str(),
    }
}

// Apply the \`capitalize_first\` function to a slice of string slices.
// Return a vector of strings.
// ["hello", "world"] -> ["Hello", "World"]
fn capitalize_words_vector(words: &[&str]) -> Vec<String> {
    words.iter().map(|word| capitalize_first(word)).collect()
}

// Apply the \`capitalize_first\` function again to a slice of string
// slices. Return a single string.
// ["hello", " ", "world"] -> "Hello World"
fn capitalize_words_string(words: &[&str]) -> String {
    words.iter().map(|word| capitalize_first(word)).collect()
}

fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = test_success();
        let _ = test_empty();
        let _ = test_iterate_string_vec();
        let _ = test_iterate_into_string();
    }

    use super::*;

    fn test_success() {
        assert_eq!(capitalize_first("hello"), "Hello");
    }

    fn test_empty() {
        assert_eq!(capitalize_first(""), "");
    }

    fn test_iterate_string_vec() {
        let words = vec!["hello", "world"];
        assert_eq!(capitalize_words_vector(&words), ["Hello", "World"]);
    }

    fn test_iterate_into_string() {
        let words = vec!["hello", " ", "world"];
        assert_eq!(capitalize_words_string(&words), "Hello World");
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:"`capitalize_first`:\n\nThe variable `first` is a `char`. It needs to be capitalized and added to the\nremaining characters in `chars` in order to return the correct `String`.\n\nThe remaining characters in `chars` can be viewed as a string slice using the\n`as_str` method.\n\nThe documentation for `char` contains many useful methods.\nhttps://doc.rust-lang.org/std/primitive.char.html\n\nUse `char::to_uppercase`. It returns an iterator that can be converted to a\n`String`.\n\n`capitalize_words_vector`:\n\nCreate an iterator from the slice. Transform the iterated values by applying\nthe `capitalize_first` function. Remember to `collect` the iterator.\n\n`capitalize_words_string`:\n\nThis is surprisingly similar to the previous solution. `collect` is very\npowerful and very general. Rust just needs to know the desired type."},{name:"iterators3",file:"18_iterators/iterators3.rs",kind:"test",tests:7,starter:`#[derive(Debug, PartialEq, Eq)]
enum DivisionError {
    // Example: 42 / 0
    DivideByZero,
    // Only case for \`i64\`: \`i64::MIN / -1\` because the result is \`i64::MAX + 1\`
    IntegerOverflow,
    // Example: 5 / 2 = 2.5
    NotDivisible,
}

// TODO: Calculate \`a\` divided by \`b\` if \`a\` is evenly divisible by \`b\`.
// Otherwise, return a suitable error.
fn divide(a: i64, b: i64) -> Result<i64, DivisionError> {
    todo!();
}

// TODO: Add the correct return type and complete the function body.
// Desired output: \`Ok([1, 11, 1426, 3])\`
fn result_with_list() {
    let numbers = [27, 297, 38502, 81];
    let division_results = numbers.into_iter().map(|n| divide(n, 27));
}

// TODO: Add the correct return type and complete the function body.
// Desired output: \`[Ok(1), Ok(11), Ok(1426), Ok(3)]\`
fn list_of_results() {
    let numbers = [27, 297, 38502, 81];
    let division_results = numbers.into_iter().map(|n| divide(n, 27));
}

fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = test_success();
        let _ = test_divide_by_0();
        let _ = test_integer_overflow();
        let _ = test_not_divisible();
        let _ = test_divide_0_by_something();
        let _ = test_result_with_list();
        let _ = test_list_of_results();
    }

    use super::*;

    fn test_success() {
        assert_eq!(divide(81, 9), Ok(9));
        assert_eq!(divide(81, -1), Ok(-81));
        assert_eq!(divide(i64::MIN, i64::MIN), Ok(1));
    }

    fn test_divide_by_0() {
        assert_eq!(divide(81, 0), Err(DivisionError::DivideByZero));
    }

    fn test_integer_overflow() {
        assert_eq!(divide(i64::MIN, -1), Err(DivisionError::IntegerOverflow));
    }

    fn test_not_divisible() {
        assert_eq!(divide(81, 6), Err(DivisionError::NotDivisible));
    }

    fn test_divide_0_by_something() {
        assert_eq!(divide(0, 81), Ok(0));
    }

    fn test_result_with_list() {
        assert_eq!(result_with_list().unwrap(), [1, 11, 1426, 3]);
    }

    fn test_list_of_results() {
        assert_eq!(list_of_results(), [Ok(1), Ok(11), Ok(1426), Ok(3)]);
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`#[derive(Debug, PartialEq, Eq)]
enum DivisionError {
    // Example: 42 / 0
    DivideByZero,
    // Only case for \`i64\`: \`i64::MIN / -1\` because the result is \`i64::MAX + 1\`
    IntegerOverflow,
    // Example: 5 / 2 = 2.5
    NotDivisible,
}

fn divide(a: i64, b: i64) -> Result<i64, DivisionError> {
    if b == 0 {
        return Err(DivisionError::DivideByZero);
    }

    if a == i64::MIN && b == -1 {
        return Err(DivisionError::IntegerOverflow);
    }

    if a % b != 0 {
        return Err(DivisionError::NotDivisible);
    }

    Ok(a / b)
}

fn result_with_list() -> Result<Vec<i64>, DivisionError> {
    //                ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
    let numbers = [27, 297, 38502, 81];
    let division_results = numbers.into_iter().map(|n| divide(n, 27));
    // Collects to the expected return type. Returns the first error in the
    // division results (if one exists).
    division_results.collect()
}

fn list_of_results() -> Vec<Result<i64, DivisionError>> {
    //               ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
    let numbers = [27, 297, 38502, 81];
    let division_results = numbers.into_iter().map(|n| divide(n, 27));
    // Collects to the expected return type.
    division_results.collect()
}

fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = test_success();
        let _ = test_divide_by_0();
        let _ = test_integer_overflow();
        let _ = test_not_divisible();
        let _ = test_divide_0_by_something();
        let _ = test_result_with_list();
        let _ = test_list_of_results();
    }

    use super::*;

    fn test_success() {
        assert_eq!(divide(81, 9), Ok(9));
        assert_eq!(divide(81, -1), Ok(-81));
        assert_eq!(divide(i64::MIN, i64::MIN), Ok(1));
    }

    fn test_divide_by_0() {
        assert_eq!(divide(81, 0), Err(DivisionError::DivideByZero));
    }

    fn test_integer_overflow() {
        assert_eq!(divide(i64::MIN, -1), Err(DivisionError::IntegerOverflow));
    }

    fn test_not_divisible() {
        assert_eq!(divide(81, 6), Err(DivisionError::NotDivisible));
    }

    fn test_divide_0_by_something() {
        assert_eq!(divide(0, 81), Ok(0));
    }

    fn test_result_with_list() {
        assert_eq!(result_with_list().unwrap(), [1, 11, 1426, 3]);
    }

    fn test_list_of_results() {
        assert_eq!(list_of_results(), [Ok(1), Ok(11), Ok(1426), Ok(3)]);
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:"The `divide` function needs to return the correct error when the divisor is 0 or\nwhen even division is not possible.\n\nThe `division_results` variable needs to be collected into a collection type.\n\nThe `result_with_list` function needs to return a single `Result` where the\nsuccess case is a vector of integers and the failure case is a `DivisionError`.\n\nThe `list_of_results` function needs to return a vector of results.\n\nSee https://doc.rust-lang.org/std/iter/trait.Iterator.html#method.collect for\nhow the `FromIterator` trait is used in `collect()`. This trait is REALLY\npowerful! It can make the solution to this exercise much easier."},{name:"iterators4",file:"18_iterators/iterators4.rs",kind:"test",tests:4,starter:`fn factorial(num: u64) -> u64 {
    // TODO: Complete this function to return the factorial of \`num\` which is
    // defined as \`1 * 2 * 3 * \u2026 * num\`.
    // https://en.wikipedia.org/wiki/Factorial
    //
    // Do not use:
    // - early returns (using the \`return\` keyword explicitly)
    // Try not to use:
    // - imperative style loops (for/while)
    // - additional variables
    // For an extra challenge, don't use:
    // - recursion
}

fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = factorial_of_0();
        let _ = factorial_of_1();
        let _ = factorial_of_2();
        let _ = factorial_of_4();
    }

    use super::*;

    fn factorial_of_0() {
        assert_eq!(factorial(0), 1);
    }

    fn factorial_of_1() {
        assert_eq!(factorial(1), 1);
    }
    fn factorial_of_2() {
        assert_eq!(factorial(2), 2);
    }

    fn factorial_of_4() {
        assert_eq!(factorial(4), 24);
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`// 3 possible solutions are presented.

// With \`for\` loop and a mutable variable.
fn factorial_for(num: u64) -> u64 {
    let mut result = 1;

    for x in 2..=num {
        result *= x;
    }

    result
}

// Equivalent to \`factorial_for\` but shorter and without a \`for\` loop and
// mutable variables.
fn factorial_fold(num: u64) -> u64 {
    // Case num==0: The iterator 2..=0 is empty
    //              -> The initial value of \`fold\` is returned which is 1.
    // Case num==1: The iterator 2..=1 is also empty
    //              -> The initial value 1 is returned.
    // Case num==2: The iterator 2..=2 contains one element
    //              -> The initial value 1 is multiplied by 2 and the result
    //                 is returned.
    // Case num==3: The iterator 2..=3 contains 2 elements
    //              -> 1 * 2 is calculated, then the result 2 is multiplied by
    //                 the second element 3 so the result 6 is returned.
    // And so on\u2026
    #[allow(clippy::unnecessary_fold)]
    (2..=num).fold(1, |acc, x| acc * x)
}

// Equivalent to \`factorial_fold\` but with a built-in method that is suggested
// by Clippy.
fn factorial_product(num: u64) -> u64 {
    (2..=num).product()
}

fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = factorial_of_0();
        let _ = factorial_of_1();
        let _ = factorial_of_2();
        let _ = factorial_of_4();
    }

    use super::*;

    fn factorial_of_0() {
        assert_eq!(factorial_for(0), 1);
        assert_eq!(factorial_fold(0), 1);
        assert_eq!(factorial_product(0), 1);
    }

    fn factorial_of_1() {
        assert_eq!(factorial_for(1), 1);
        assert_eq!(factorial_fold(1), 1);
        assert_eq!(factorial_product(1), 1);
    }
    fn factorial_of_2() {
        assert_eq!(factorial_for(2), 2);
        assert_eq!(factorial_fold(2), 2);
        assert_eq!(factorial_product(2), 2);
    }

    fn factorial_of_4() {
        assert_eq!(factorial_for(4), 24);
        assert_eq!(factorial_fold(4), 24);
        assert_eq!(factorial_product(4), 24);
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:"In an imperative language, you might write a `for` loop that updates a mutable\nvariable. Or, you might write code utilizing recursion and a match clause. In\nRust, you can take another functional approach, computing the factorial\nelegantly with ranges and iterators.\n\nCheck out the `fold` and `rfold` methods!"},{name:"iterators5",file:"18_iterators/iterators5.rs",kind:"test",tests:8,starter:`// Let's define a simple model to track Rustlings' exercise progress. Progress
// will be modelled using a hash map. The name of the exercise is the key and
// the progress is the value. Two counting functions were created to count the
// number of exercises with a given progress. Recreate this counting
// functionality using iterators. Try to not use imperative loops (for/while).

use std::collections::HashMap;

#[derive(Clone, Copy, PartialEq, Eq)]
enum Progress {
    None,
    Some,
    Complete,
}

fn count_for(map: &HashMap<String, Progress>, value: Progress) -> usize {
    let mut count = 0;
    for val in map.values() {
        if *val == value {
            count += 1;
        }
    }
    count
}

// TODO: Implement the functionality of \`count_for\` but with an iterator instead
// of a \`for\` loop.
fn count_iterator(map: &HashMap<String, Progress>, value: Progress) -> usize {
    // \`map\` is a hash map with \`String\` keys and \`Progress\` values.
    // map = { "variables1": Complete, "from_str": None, \u2026 }
}

fn count_collection_for(collection: &[HashMap<String, Progress>], value: Progress) -> usize {
    let mut count = 0;
    for map in collection {
        for val in map.values() {
            if *val == value {
                count += 1;
            }
        }
    }
    count
}

// TODO: Implement the functionality of \`count_collection_for\` but with an
// iterator instead of a \`for\` loop.
fn count_collection_iterator(collection: &[HashMap<String, Progress>], value: Progress) -> usize {
    // \`collection\` is a slice of hash maps.
    // collection = [{ "variables1": Complete, "from_str": None, \u2026 },
    //               { "variables2": Complete, \u2026 }, \u2026 ]
}

fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = count_complete();
        let _ = count_some();
        let _ = count_none();
        let _ = count_complete_equals_for();
        let _ = count_collection_complete();
        let _ = count_collection_some();
        let _ = count_collection_none();
        let _ = count_collection_equals_for();
    }

    use super::*;

    fn get_map() -> HashMap<String, Progress> {
        use Progress::*;

        let mut map = HashMap::new();
        map.insert(String::from("variables1"), Complete);
        map.insert(String::from("functions1"), Complete);
        map.insert(String::from("hashmap1"), Complete);
        map.insert(String::from("arc1"), Some);
        map.insert(String::from("as_ref_mut"), None);
        map.insert(String::from("from_str"), None);

        map
    }

    fn get_vec_map() -> Vec<HashMap<String, Progress>> {
        use Progress::*;

        let map = get_map();

        let mut other = HashMap::new();
        other.insert(String::from("variables2"), Complete);
        other.insert(String::from("functions2"), Complete);
        other.insert(String::from("if1"), Complete);
        other.insert(String::from("from_into"), None);
        other.insert(String::from("try_from_into"), None);

        vec![map, other]
    }

    fn count_complete() {
        let map = get_map();
        assert_eq!(count_iterator(&map, Progress::Complete), 3);
    }

    fn count_some() {
        let map = get_map();
        assert_eq!(count_iterator(&map, Progress::Some), 1);
    }

    fn count_none() {
        let map = get_map();
        assert_eq!(count_iterator(&map, Progress::None), 2);
    }

    fn count_complete_equals_for() {
        let map = get_map();
        let progress_states = [Progress::Complete, Progress::Some, Progress::None];
        for progress_state in progress_states {
            assert_eq!(
                count_for(&map, progress_state),
                count_iterator(&map, progress_state),
            );
        }
    }

    fn count_collection_complete() {
        let collection = get_vec_map();
        assert_eq!(
            count_collection_iterator(&collection, Progress::Complete),
            6,
        );
    }

    fn count_collection_some() {
        let collection = get_vec_map();
        assert_eq!(count_collection_iterator(&collection, Progress::Some), 1);
    }

    fn count_collection_none() {
        let collection = get_vec_map();
        assert_eq!(count_collection_iterator(&collection, Progress::None), 4);
    }

    fn count_collection_equals_for() {
        let collection = get_vec_map();
        let progress_states = [Progress::Complete, Progress::Some, Progress::None];

        for progress_state in progress_states {
            assert_eq!(
                count_collection_for(&collection, progress_state),
                count_collection_iterator(&collection, progress_state),
            );
        }
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`// Let's define a simple model to track Rustlings' exercise progress. Progress
// will be modelled using a hash map. The name of the exercise is the key and
// the progress is the value. Two counting functions were created to count the
// number of exercises with a given progress. Recreate this counting
// functionality using iterators. Try to not use imperative loops (for/while).

use std::collections::HashMap;

#[derive(Clone, Copy, PartialEq, Eq)]
enum Progress {
    None,
    Some,
    Complete,
}

fn count_for(map: &HashMap<String, Progress>, value: Progress) -> usize {
    let mut count = 0;
    for val in map.values() {
        if *val == value {
            count += 1;
        }
    }
    count
}

fn count_iterator(map: &HashMap<String, Progress>, value: Progress) -> usize {
    // \`map\` is a hash map with \`String\` keys and \`Progress\` values.
    // map = { "variables1": Complete, "from_str": None, \u2026 }
    map.values().filter(|val| **val == value).count()
}

fn count_collection_for(collection: &[HashMap<String, Progress>], value: Progress) -> usize {
    let mut count = 0;
    for map in collection {
        count += count_for(map, value);
    }
    count
}

fn count_collection_iterator(collection: &[HashMap<String, Progress>], value: Progress) -> usize {
    // \`collection\` is a slice of hash maps.
    // collection = [{ "variables1": Complete, "from_str": None, \u2026 },
    //               { "variables2": Complete, \u2026 }, \u2026 ]
    collection
        .iter()
        .map(|map| count_iterator(map, value))
        .sum()
}

// Equivalent to \`count_collection_iterator\` and \`count_iterator\`, iterating as
// if the collection was a single container instead of a container of containers
// (and more accurately, a single iterator instead of an iterator of iterators).
fn count_collection_iterator_flat(
    collection: &[HashMap<String, Progress>],
    value: Progress,
) -> usize {
    // \`collection\` is a slice of hash maps.
    // collection = [{ "variables1": Complete, "from_str": None, \u2026 },
    //               { "variables2": Complete, \u2026 }, \u2026 ]
    collection
        .iter()
        .flat_map(HashMap::values) // or just \`.flatten()\` when wanting the default iterator (\`HashMap::iter\`)
        .filter(|val| **val == value)
        .count()
}

fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = count_complete();
        let _ = count_some();
        let _ = count_none();
        let _ = count_complete_equals_for();
        let _ = count_collection_complete();
        let _ = count_collection_some();
        let _ = count_collection_none();
        let _ = count_collection_equals_for();
    }

    use super::*;
    use Progress::*;

    fn get_map() -> HashMap<String, Progress> {
        let mut map = HashMap::new();
        map.insert(String::from("variables1"), Complete);
        map.insert(String::from("functions1"), Complete);
        map.insert(String::from("hashmap1"), Complete);
        map.insert(String::from("arc1"), Some);
        map.insert(String::from("as_ref_mut"), None);
        map.insert(String::from("from_str"), None);

        map
    }

    fn get_vec_map() -> Vec<HashMap<String, Progress>> {
        let map = get_map();

        let mut other = HashMap::new();
        other.insert(String::from("variables2"), Complete);
        other.insert(String::from("functions2"), Complete);
        other.insert(String::from("if1"), Complete);
        other.insert(String::from("from_into"), None);
        other.insert(String::from("try_from_into"), None);

        vec![map, other]
    }

    fn count_complete() {
        let map = get_map();
        assert_eq!(count_iterator(&map, Complete), 3);
    }

    fn count_some() {
        let map = get_map();
        assert_eq!(count_iterator(&map, Some), 1);
    }

    fn count_none() {
        let map = get_map();
        assert_eq!(count_iterator(&map, None), 2);
    }

    fn count_complete_equals_for() {
        let map = get_map();
        let progress_states = [Complete, Some, None];
        for progress_state in progress_states {
            assert_eq!(
                count_for(&map, progress_state),
                count_iterator(&map, progress_state),
            );
        }
    }

    fn count_collection_complete() {
        let collection = get_vec_map();
        assert_eq!(count_collection_iterator(&collection, Complete), 6);
        assert_eq!(count_collection_iterator_flat(&collection, Complete), 6);
    }

    fn count_collection_some() {
        let collection = get_vec_map();
        assert_eq!(count_collection_iterator(&collection, Some), 1);
        assert_eq!(count_collection_iterator_flat(&collection, Some), 1);
    }

    fn count_collection_none() {
        let collection = get_vec_map();
        assert_eq!(count_collection_iterator(&collection, None), 4);
        assert_eq!(count_collection_iterator_flat(&collection, None), 4);
    }

    fn count_collection_equals_for() {
        let collection = get_vec_map();
        let progress_states = [Complete, Some, None];

        for progress_state in progress_states {
            assert_eq!(
                count_collection_for(&collection, progress_state),
                count_collection_iterator(&collection, progress_state),
            );
            assert_eq!(
                count_collection_for(&collection, progress_state),
                count_collection_iterator_flat(&collection, progress_state),
            );
        }
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:"The documentation for the `std::iter::Iterator` trait contains numerous methods\nthat would be helpful here.\n\nThe `collection` variable in `count_collection_iterator` is a slice of\n`HashMap`s. It needs to be converted into an iterator in order to use the\niterator methods.\n\nThe `fold` method can be useful in the `count_collection_iterator` function.\n\nFor a further challenge, consult the documentation for `Iterator` to find\na different method that could make your code more compact than using `fold`."}]},{id:"smart-pointers",folder:"19_smart_pointers",title:"Smart pointers and sharing",book:"\xA715, \xA716.3",blurb:"Choose `Box`, `Rc`, `Arc`, or `Cow` from the ownership problem rather than from the type name.",exercises:[{name:"arc1",file:"19_smart_pointers/arc1.rs",kind:"main",tests:0,starter:`// In this exercise, we are given a \`Vec\` of \`u32\` called \`numbers\` with values
// ranging from 0 to 99. We would like to use this set of numbers within 8
// different threads simultaneously. Each thread is going to get the sum of
// every eighth value with an offset.
//
// The first thread (offset 0), will sum 0, 8, 16, \u2026
// The second thread (offset 1), will sum 1, 9, 17, \u2026
// The third thread (offset 2), will sum 2, 10, 18, \u2026
// \u2026
// The eighth thread (offset 7), will sum 7, 15, 23, \u2026
//
// Each thread should own a reference-counting pointer to the vector of
// numbers. But \`Rc\` isn't thread-safe. Therefore, we need to use \`Arc\`.
//
// Don't get distracted by how threads are spawned and joined. We will practice
// that later in the exercises about threads.

// Don't change the lines below.
#![forbid(unused_imports)]
use std::{sync::Arc, thread};

fn __cf_original_main() {
    let numbers: Vec<_> = (0..100u32).collect();

    // TODO: Define \`shared_numbers\` by using \`Arc\`.
    // let shared_numbers = ???;

    let mut join_handles = Vec::new();

    for offset in 0..8 {
        // TODO: Define \`child_numbers\` using \`shared_numbers\`.
        // let child_numbers = ???;

        let handle = thread::spawn(move || {
            let sum: u32 = child_numbers.iter().filter(|&&n| n % 8 == offset).sum();
            println!("Sum of offset {offset} is {sum}");
        });

        join_handles.push(handle);
    }

    for handle in join_handles.into_iter() {
        handle.join().unwrap();
    }
}

fn main() {
    __cf_original_main();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`// In this exercise, we are given a \`Vec\` of \`u32\` called \`numbers\` with values
// ranging from 0 to 99. We would like to use this set of numbers within 8
// different threads simultaneously. Each thread is going to get the sum of
// every eighth value with an offset.
//
// The first thread (offset 0), will sum 0, 8, 16, \u2026
// The second thread (offset 1), will sum 1, 9, 17, \u2026
// The third thread (offset 2), will sum 2, 10, 18, \u2026
// \u2026
// The eighth thread (offset 7), will sum 7, 15, 23, \u2026
//
// Each thread should own a reference-counting pointer to the vector of
// numbers. But \`Rc\` isn't thread-safe. Therefore, we need to use \`Arc\`.
//
// Don't get distracted by how threads are spawned and joined. We will practice
// that later in the exercises about threads.

// Don't change the lines below.
#![forbid(unused_imports)]
use std::{sync::Arc, thread};

fn __cf_original_main() {
    let numbers: Vec<_> = (0..100u32).collect();

    let shared_numbers = Arc::new(numbers);
    //                   ^^^^^^^^^^^^^^^^^

    let mut join_handles = Vec::new();

    for offset in 0..8 {
        let child_numbers = Arc::clone(&shared_numbers);
        //                  ^^^^^^^^^^^^^^^^^^^^^^^^^^^

        let handle = thread::spawn(move || {
            let sum: u32 = child_numbers.iter().filter(|&&n| n % 8 == offset).sum();
            println!("Sum of offset {offset} is {sum}");
        });

        join_handles.push(handle);
    }

    for handle in join_handles.into_iter() {
        handle.join().unwrap();
    }
}

fn main() {
    __cf_original_main();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:"Make `shared_numbers` be an `Arc` from the `numbers` vector. Then, in order\nto avoid creating a copy of `numbers`, you'll need to create `child_numbers`\ninside the loop but still in the main thread.\n\n`child_numbers` should be a clone of the `Arc` of the numbers instead of a\nthread-local copy of the numbers.\n\nThis is a simple exercise if you understand the underlying concepts, but if this\nis too much of a struggle, consider reading through all of Chapter 16 in The\nBook:\nhttps://doc.rust-lang.org/book/ch16-00-concurrency.html"},{name:"box1",file:"19_smart_pointers/box1.rs",kind:"test",tests:2,starter:`// At compile time, Rust needs to know how much space a type takes up. This
// becomes problematic for recursive types, where a value can have as part of
// itself another value of the same type. To get around the issue, we can use a
// \`Box\` - a smart pointer used to store data on the heap, which also allows us
// to wrap a recursive type.
//
// The recursive type we're implementing in this exercise is the "cons list", a
// data structure frequently found in functional programming languages. Each
// item in a cons list contains two elements: The value of the current item and
// the next item. The last item is a value called \`Nil\`.

// TODO: Use a \`Box\` in the enum definition to make the code compile.
#[derive(PartialEq, Debug)]
enum List {
    Cons(i32, List),
    Nil,
}

// TODO: Create an empty cons list.
fn create_empty_list() -> List {
    todo!()
}

// TODO: Create a non-empty cons list.
fn create_non_empty_list() -> List {
    todo!()
}

fn __cf_original_main() {
    println!("This is an empty cons list: {:?}", create_empty_list());
    println!(
        "This is a non-empty cons list: {:?}",
        create_non_empty_list(),
    );
}

mod tests {
    pub fn __cf_run_all() {
        let _ = test_create_empty_list();
        let _ = test_create_non_empty_list();
    }

    use super::*;

    fn test_create_empty_list() {
        assert_eq!(create_empty_list(), List::Nil);
    }

    fn test_create_non_empty_list() {
        assert_ne!(create_empty_list(), create_non_empty_list());
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`// At compile time, Rust needs to know how much space a type takes up. This
// becomes problematic for recursive types, where a value can have as part of
// itself another value of the same type. To get around the issue, we can use a
// \`Box\` - a smart pointer used to store data on the heap, which also allows us
// to wrap a recursive type.
//
// The recursive type we're implementing in this exercise is the "cons list", a
// data structure frequently found in functional programming languages. Each
// item in a cons list contains two elements: The value of the current item and
// the next item. The last item is a value called \`Nil\`.

#[derive(PartialEq, Debug)]
enum List {
    Cons(i32, Box<List>),
    Nil,
}

fn create_empty_list() -> List {
    List::Nil
}

fn create_non_empty_list() -> List {
    List::Cons(42, Box::new(List::Nil))
}

fn __cf_original_main() {
    println!("This is an empty cons list: {:?}", create_empty_list());
    println!(
        "This is a non-empty cons list: {:?}",
        create_non_empty_list(),
    );
}

mod tests {
    pub fn __cf_run_all() {
        let _ = test_create_empty_list();
        let _ = test_create_non_empty_list();
    }

    use super::*;

    fn test_create_empty_list() {
        assert_eq!(create_empty_list(), List::Nil);
    }

    fn test_create_non_empty_list() {
        assert_ne!(create_empty_list(), create_non_empty_list());
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:`The compiler's message should help: Since we cannot store the value of the
actual type when working with recursive types, we need to store a reference
(pointer) to its value.

We should, therefore, place our \`List\` inside a \`Box\`. More details in The Book:
https://doc.rust-lang.org/book/ch15-01-box.html#enabling-recursive-types-with-boxes

Creating an empty list should be fairly straightforward (Hint: Read the tests).

For a non-empty list, keep in mind that we want to use our \`Cons\` list builder.
Although the current list is one of integers (\`i32\`), feel free to change the
definition and try other types!`},{name:"cow1",file:"19_smart_pointers/cow1.rs",kind:"test",tests:4,starter:`// This exercise explores the \`Cow\` (Clone-On-Write) smart pointer. It can
// enclose and provide immutable access to borrowed data and clone the data
// lazily when mutation or ownership is required. The type is designed to work
// with general borrowed data via the \`Borrow\` trait.

use std::borrow::Cow;

fn abs_all(input: &mut Cow<[i32]>) {
    for ind in 0..input.len() {
        let value = input[ind];
        if value < 0 {
            // Clones into a vector if not already owned.
            input.to_mut()[ind] = -value;
        }
    }
}

fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = reference_mutation();
        let _ = reference_no_mutation();
        let _ = owned_no_mutation();
        let _ = owned_mutation();
    }

    use super::*;

    fn reference_mutation() {
        // Clone occurs because \`input\` needs to be mutated.
        let vec = vec![-1, 0, 1];
        let mut input = Cow::from(&vec);
        abs_all(&mut input);
        assert!(matches!(input, Cow::Owned(_)));
    }

    fn reference_no_mutation() {
        // No clone occurs because \`input\` doesn't need to be mutated.
        let vec = vec![0, 1, 2];
        let mut input = Cow::from(&vec);
        abs_all(&mut input);
        // TODO: Replace \`todo!()\` with \`Cow::Owned(_)\` or \`Cow::Borrowed(_)\`.
        assert!(matches!(input, todo!()));
    }

    fn owned_no_mutation() {
        // We can also pass \`vec\` without \`&\` so \`Cow\` owns it directly. In this
        // case, no mutation occurs (all numbers are already absolute) and thus
        // also no clone. But the result is still owned because it was never
        // borrowed or mutated.
        let vec = vec![0, 1, 2];
        let mut input = Cow::from(vec);
        abs_all(&mut input);
        // TODO: Replace \`todo!()\` with \`Cow::Owned(_)\` or \`Cow::Borrowed(_)\`.
        assert!(matches!(input, todo!()));
    }

    fn owned_mutation() {
        // Of course this is also the case if a mutation does occur (not all
        // numbers are absolute). In this case, the call to \`to_mut()\` in the
        // \`abs_all\` function returns a reference to the same data as before.
        let vec = vec![-1, 0, 1];
        let mut input = Cow::from(vec);
        abs_all(&mut input);
        // TODO: Replace \`todo!()\` with \`Cow::Owned(_)\` or \`Cow::Borrowed(_)\`.
        assert!(matches!(input, todo!()));
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`// This exercise explores the \`Cow\` (Clone-On-Write) smart pointer. It can
// enclose and provide immutable access to borrowed data and clone the data
// lazily when mutation or ownership is required. The type is designed to work
// with general borrowed data via the \`Borrow\` trait.

use std::borrow::Cow;

fn abs_all(input: &mut Cow<[i32]>) {
    for ind in 0..input.len() {
        let value = input[ind];
        if value < 0 {
            // Clones into a vector if not already owned.
            input.to_mut()[ind] = -value;
        }
    }
}

fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = reference_mutation();
        let _ = reference_no_mutation();
        let _ = owned_no_mutation();
        let _ = owned_mutation();
    }

    use super::*;

    fn reference_mutation() {
        // Clone occurs because \`input\` needs to be mutated.
        let vec = vec![-1, 0, 1];
        let mut input = Cow::from(&vec);
        abs_all(&mut input);
        assert!(matches!(input, Cow::Owned(_)));
    }

    fn reference_no_mutation() {
        // No clone occurs because \`input\` doesn't need to be mutated.
        let vec = vec![0, 1, 2];
        let mut input = Cow::from(&vec);
        abs_all(&mut input);
        assert!(matches!(input, Cow::Borrowed(_)));
        //                      ^^^^^^^^^^^^^^^^
    }

    fn owned_no_mutation() {
        // We can also pass \`vec\` without \`&\` so \`Cow\` owns it directly. In this
        // case, no mutation occurs (all numbers are already absolute) and thus
        // also no clone. But the result is still owned because it was never
        // borrowed or mutated.
        let vec = vec![0, 1, 2];
        let mut input = Cow::from(vec);
        abs_all(&mut input);
        assert!(matches!(input, Cow::Owned(_)));
        //                      ^^^^^^^^^^^^^
    }

    fn owned_mutation() {
        // Of course this is also the case if a mutation does occur (not all
        // numbers are absolute). In this case, the call to \`to_mut()\` in the
        // \`abs_all\` function returns a reference to the same data as before.
        let vec = vec![-1, 0, 1];
        let mut input = Cow::from(vec);
        abs_all(&mut input);
        assert!(matches!(input, Cow::Owned(_)));
        //                      ^^^^^^^^^^^^^
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:"If `Cow` already owns the data, it doesn't need to clone it when `to_mut()` is\ncalled.\n\nCheck out the documentation of the `Cow` type:\nhttps://doc.rust-lang.org/std/borrow/enum.Cow.html"},{name:"rc1",file:"19_smart_pointers/rc1.rs",kind:"test",tests:1,starter:`// In this exercise, we want to express the concept of multiple owners via the
// \`Rc<T>\` type. This is a model of our solar system - there is a \`Sun\` type and
// multiple \`Planet\`s. The planets take ownership of the sun, indicating that
// they revolve around the sun.

use std::rc::Rc;

#[derive(Debug)]
struct Sun;

#[derive(Debug)]
enum Planet {
    Mercury(Rc<Sun>),
    Venus(Rc<Sun>),
    Earth(Rc<Sun>),
    Mars(Rc<Sun>),
    Jupiter(Rc<Sun>),
    Saturn(Rc<Sun>),
    Uranus(Rc<Sun>),
    Neptune(Rc<Sun>),
}

impl Planet {
    fn details(&self) {
        println!("Hi from {self:?}!");
    }
}

fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = rc1();
    }

    use super::*;

    fn rc1() {
        let sun = Rc::new(Sun);
        println!("reference count = {}", Rc::strong_count(&sun)); // 1 reference

        let mercury = Planet::Mercury(Rc::clone(&sun));
        println!("reference count = {}", Rc::strong_count(&sun)); // 2 references
        mercury.details();

        let venus = Planet::Venus(Rc::clone(&sun));
        println!("reference count = {}", Rc::strong_count(&sun)); // 3 references
        venus.details();

        let earth = Planet::Earth(Rc::clone(&sun));
        println!("reference count = {}", Rc::strong_count(&sun)); // 4 references
        earth.details();

        let mars = Planet::Mars(Rc::clone(&sun));
        println!("reference count = {}", Rc::strong_count(&sun)); // 5 references
        mars.details();

        let jupiter = Planet::Jupiter(Rc::clone(&sun));
        println!("reference count = {}", Rc::strong_count(&sun)); // 6 references
        jupiter.details();

        // TODO
        let saturn = Planet::Saturn(Rc::new(Sun));
        println!("reference count = {}", Rc::strong_count(&sun)); // 7 references
        saturn.details();

        // TODO
        let uranus = Planet::Uranus(Rc::new(Sun));
        println!("reference count = {}", Rc::strong_count(&sun)); // 8 references
        uranus.details();

        // TODO
        let neptune = Planet::Neptune(Rc::new(Sun));
        println!("reference count = {}", Rc::strong_count(&sun)); // 9 references
        neptune.details();

        assert_eq!(Rc::strong_count(&sun), 9);

        drop(neptune);
        println!("reference count = {}", Rc::strong_count(&sun)); // 8 references

        drop(uranus);
        println!("reference count = {}", Rc::strong_count(&sun)); // 7 references

        drop(saturn);
        println!("reference count = {}", Rc::strong_count(&sun)); // 6 references

        drop(jupiter);
        println!("reference count = {}", Rc::strong_count(&sun)); // 5 references

        drop(mars);
        println!("reference count = {}", Rc::strong_count(&sun)); // 4 references

        // TODO
        println!("reference count = {}", Rc::strong_count(&sun)); // 3 references

        // TODO
        println!("reference count = {}", Rc::strong_count(&sun)); // 2 references

        // TODO
        println!("reference count = {}", Rc::strong_count(&sun)); // 1 reference

        assert_eq!(Rc::strong_count(&sun), 1);
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`// In this exercise, we want to express the concept of multiple owners via the
// \`Rc<T>\` type. This is a model of our solar system - there is a \`Sun\` type and
// multiple \`Planet\`s. The planets take ownership of the sun, indicating that
// they revolve around the sun.

use std::rc::Rc;

#[derive(Debug)]
struct Sun;

#[derive(Debug)]
enum Planet {
    Mercury(Rc<Sun>),
    Venus(Rc<Sun>),
    Earth(Rc<Sun>),
    Mars(Rc<Sun>),
    Jupiter(Rc<Sun>),
    Saturn(Rc<Sun>),
    Uranus(Rc<Sun>),
    Neptune(Rc<Sun>),
}

impl Planet {
    fn details(&self) {
        println!("Hi from {self:?}!");
    }
}

fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = rc1();
    }

    use super::*;

    fn rc1() {
        let sun = Rc::new(Sun);
        println!("reference count = {}", Rc::strong_count(&sun)); // 1 reference

        let mercury = Planet::Mercury(Rc::clone(&sun));
        println!("reference count = {}", Rc::strong_count(&sun)); // 2 references
        mercury.details();

        let venus = Planet::Venus(Rc::clone(&sun));
        println!("reference count = {}", Rc::strong_count(&sun)); // 3 references
        venus.details();

        let earth = Planet::Earth(Rc::clone(&sun));
        println!("reference count = {}", Rc::strong_count(&sun)); // 4 references
        earth.details();

        let mars = Planet::Mars(Rc::clone(&sun));
        println!("reference count = {}", Rc::strong_count(&sun)); // 5 references
        mars.details();

        let jupiter = Planet::Jupiter(Rc::clone(&sun));
        println!("reference count = {}", Rc::strong_count(&sun)); // 6 references
        jupiter.details();

        let saturn = Planet::Saturn(Rc::clone(&sun));
        println!("reference count = {}", Rc::strong_count(&sun)); // 7 references
        saturn.details();

        let uranus = Planet::Uranus(Rc::clone(&sun));
        println!("reference count = {}", Rc::strong_count(&sun)); // 8 references
        uranus.details();

        let neptune = Planet::Neptune(Rc::clone(&sun));
        println!("reference count = {}", Rc::strong_count(&sun)); // 9 references
        neptune.details();

        assert_eq!(Rc::strong_count(&sun), 9);

        drop(neptune);
        println!("reference count = {}", Rc::strong_count(&sun)); // 8 references

        drop(uranus);
        println!("reference count = {}", Rc::strong_count(&sun)); // 7 references

        drop(saturn);
        println!("reference count = {}", Rc::strong_count(&sun)); // 6 references

        drop(jupiter);
        println!("reference count = {}", Rc::strong_count(&sun)); // 5 references

        drop(mars);
        println!("reference count = {}", Rc::strong_count(&sun)); // 4 references

        drop(earth);
        println!("reference count = {}", Rc::strong_count(&sun)); // 3 references

        drop(venus);
        println!("reference count = {}", Rc::strong_count(&sun)); // 2 references

        drop(mercury);
        println!("reference count = {}", Rc::strong_count(&sun)); // 1 reference

        assert_eq!(Rc::strong_count(&sun), 1);
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:"This is a straightforward exercise to use the `Rc<T>` type. Each `Planet` has\nownership of the `Sun`, and uses `Rc::clone()` to increment the reference count\nof the `Sun`.\n\nAfter using `drop()` to move the `Planet`s out of scope individually, the\nreference count goes down.\n\nIn the end, the `Sun` only has one reference again, to itself.\n\nSee more at: https://doc.rust-lang.org/book/ch15-04-rc.html\n\nUnfortunately, Pluto is no longer considered a planet :("}]},{id:"threads",folder:"20_threads",title:"Threads and channels",book:"\xA716.1\u20133",blurb:"Spawn work, join it, and send values between threads without fighting ownership.",exercises:[{name:"threads1",file:"20_threads/threads1.rs",kind:"main",tests:0,starter:`// This program spawns multiple threads that each runs for at least 250ms, and
// each thread returns how much time it took to complete. The program should
// wait until all the spawned threads have finished and should collect their
// return values into a vector.

use std::{
    thread,
    time::{Duration, Instant},
};

fn __cf_original_main() {
    let mut handles = Vec::new();
    for i in 0..10 {
        let handle = thread::spawn(move || {
            let start = Instant::now();
            thread::sleep(Duration::from_millis(250));
            println!("Thread {i} done");
            start.elapsed().as_millis()
        });
        handles.push(handle);
    }

    let mut results = Vec::new();
    for handle in handles {
        // TODO: Collect the results of all threads into the \`results\` vector.
        // Use the \`JoinHandle\` struct which is returned by \`thread::spawn\`.
    }

    if results.len() != 10 {
        panic!("Oh no! Some thread isn't done yet!");
    }

    println!();
    for (i, result) in results.into_iter().enumerate() {
        println!("Thread {i} took {result}ms");
    }
}

fn main() {
    __cf_original_main();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`// This program spawns multiple threads that each runs for at least 250ms, and
// each thread returns how much time it took to complete. The program should
// wait until all the spawned threads have finished and should collect their
// return values into a vector.

use std::{
    thread,
    time::{Duration, Instant},
};

fn __cf_original_main() {
    let mut handles = Vec::new();
    for i in 0..10 {
        let handle = thread::spawn(move || {
            let start = Instant::now();
            thread::sleep(Duration::from_millis(250));
            println!("Thread {i} done");
            start.elapsed().as_millis()
        });
        handles.push(handle);
    }

    let mut results = Vec::new();
    for handle in handles {
        // Collect the results of all threads into the \`results\` vector.
        results.push(handle.join().unwrap());
    }

    if results.len() != 10 {
        panic!("Oh no! Some thread isn't done yet!");
    }

    println!();
    for (i, result) in results.into_iter().enumerate() {
        println!("Thread {i} took {result}ms");
    }
}

fn main() {
    __cf_original_main();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:`\`JoinHandle\` is a struct that is returned from a spawned thread:
https://doc.rust-lang.org/std/thread/fn.spawn.html

A challenge with multi-threaded applications is that the main thread can
finish before the spawned threads are done.
https://doc.rust-lang.org/book/ch16-01-threads.html#waiting-for-all-threads-to-finish-using-join-handles

Use the \`JoinHandle\`s to wait for each thread to finish and collect their
results.

https://doc.rust-lang.org/std/thread/struct.JoinHandle.html`},{name:"threads2",file:"20_threads/threads2.rs",kind:"main",tests:0,starter:`// Building on the last exercise, we want all of the threads to complete their
// work. But this time, the spawned threads need to be in charge of updating a
// shared value: \`JobStatus.jobs_done\`

use std::{sync::Arc, thread, time::Duration};

struct JobStatus {
    jobs_done: u32,
}

fn __cf_original_main() {
    // TODO: \`Arc\` isn't enough if you want a **mutable** shared state.
    let status = Arc::new(JobStatus { jobs_done: 0 });

    let mut handles = Vec::new();
    for _ in 0..10 {
        let status_shared = Arc::clone(&status);
        let handle = thread::spawn(move || {
            thread::sleep(Duration::from_millis(250));

            // TODO: You must take an action before you update a shared value.
            status_shared.jobs_done += 1;
        });
        handles.push(handle);
    }

    // Waiting for all jobs to complete.
    for handle in handles {
        handle.join().unwrap();
    }

    // TODO: Print the value of \`JobStatus.jobs_done\`.
    println!("Jobs done: {}", todo!());
}

fn main() {
    __cf_original_main();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`// Building on the last exercise, we want all of the threads to complete their
// work. But this time, the spawned threads need to be in charge of updating a
// shared value: \`JobStatus.jobs_done\`

use std::{
    sync::{Arc, Mutex},
    thread,
    time::Duration,
};

struct JobStatus {
    jobs_done: u32,
}

fn __cf_original_main() {
    // \`Arc\` isn't enough if you want a **mutable** shared state.
    // We need to wrap the value with a \`Mutex\`.
    let status = Arc::new(Mutex::new(JobStatus { jobs_done: 0 }));
    //                    ^^^^^^^^^^^                          ^

    let mut handles = Vec::new();
    for _ in 0..10 {
        let status_shared = Arc::clone(&status);
        let handle = thread::spawn(move || {
            thread::sleep(Duration::from_millis(250));

            // Lock before you update a shared value.
            status_shared.lock().unwrap().jobs_done += 1;
            //           ^^^^^^^^^^^^^^^^
        });
        handles.push(handle);
    }

    // Waiting for all jobs to complete.
    for handle in handles {
        handle.join().unwrap();
    }

    println!("Jobs done: {}", status.lock().unwrap().jobs_done);
    //                        ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
}

fn main() {
    __cf_original_main();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:"`Arc` is an Atomic Reference Counted pointer that allows safe, shared access\nto **immutable** data. But we want to *change* the number of `jobs_done` so\nwe'll need to also use another type that will only allow one thread to mutate\nthe data at a time. Take a look at this section of the book:\nhttps://doc.rust-lang.org/book/ch16-03-shared-state.html#atomic-reference-counting-with-arct\n\nKeep reading if you'd like more hints :)\n\nDo you now have an `Arc<Mutex<JobStatus>>` at the beginning of `main`? Like:\n```\nlet status = Arc::new(Mutex::new(JobStatus { jobs_done: 0 }));\n```\n\nSimilar to the code in the following example in The Book:\nhttps://doc.rust-lang.org/book/ch16-03-shared-state.html#sharing-a-mutext-between-multiple-threads"},{name:"threads3",file:"20_threads/threads3.rs",kind:"test",tests:1,starter:`use std::{sync::mpsc, thread, time::Duration};

struct Queue {
    first_half: Vec<u32>,
    second_half: Vec<u32>,
}

impl Queue {
    fn new() -> Self {
        Self {
            first_half: vec![1, 2, 3, 4, 5],
            second_half: vec![6, 7, 8, 9, 10],
        }
    }
}

fn send_tx(q: Queue, tx: mpsc::Sender<u32>) {
    // TODO: We want to send \`tx\` to both threads. But currently, it is moved
    // into the first thread. How could you solve this problem?
    thread::spawn(move || {
        for val in q.first_half {
            println!("Sending {val:?}");
            tx.send(val).unwrap();
            thread::sleep(Duration::from_millis(250));
        }
    });

    thread::spawn(move || {
        for val in q.second_half {
            println!("Sending {val:?}");
            tx.send(val).unwrap();
            thread::sleep(Duration::from_millis(250));
        }
    });
}

fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = threads3();
    }

    use super::*;

    fn threads3() {
        let (tx, rx) = mpsc::channel();
        let queue = Queue::new();

        send_tx(queue, tx);

        let mut received = Vec::with_capacity(10);
        for value in rx {
            received.push(value);
        }

        received.sort();
        assert_eq!(received, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`use std::{sync::mpsc, thread, time::Duration};

struct Queue {
    first_half: Vec<u32>,
    second_half: Vec<u32>,
}

impl Queue {
    fn new() -> Self {
        Self {
            first_half: vec![1, 2, 3, 4, 5],
            second_half: vec![6, 7, 8, 9, 10],
        }
    }
}

fn send_tx(q: Queue, tx: mpsc::Sender<u32>) {
    // Clone the sender \`tx\` first.
    let tx_clone = tx.clone();
    thread::spawn(move || {
        for val in q.first_half {
            println!("Sending {val:?}");
            // Then use the clone in the first thread. This means that
            // \`tx_clone\` is moved to the first thread and \`tx\` to the second.
            tx_clone.send(val).unwrap();
            thread::sleep(Duration::from_millis(250));
        }
    });

    thread::spawn(move || {
        for val in q.second_half {
            println!("Sending {val:?}");
            tx.send(val).unwrap();
            thread::sleep(Duration::from_millis(250));
        }
    });
}

fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = threads3();
    }

    use super::*;

    fn threads3() {
        let (tx, rx) = mpsc::channel();
        let queue = Queue::new();

        send_tx(queue, tx);

        let mut received = Vec::with_capacity(10);
        for value in rx {
            received.push(value);
        }

        received.sort();
        assert_eq!(received, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:`An alternate way to handle concurrency between threads is to use an \`mpsc\`
(multiple producer, single consumer) channel to communicate.

With both a sending end and a receiving end, it's possible to send values in
one thread and receive them in another.

Multiple producers are possible by using \`clone()\` to create a duplicate of the
original sending end.

Related section in The Book:
https://doc.rust-lang.org/book/ch16-02-message-passing.html`}]},{id:"macros",folder:"21_macros",title:"Declarative macros",book:"\xA720.5",blurb:"Match syntax, expand to ordinary Rust, and create a macro only when a function cannot express the call site.",exercises:[{name:"macros1",file:"21_macros/macros1.rs",kind:"main",tests:0,starter:`macro_rules! my_macro {
    () => {
        println!("Check out my macro!");
    };
}

fn __cf_original_main() {
    // TODO: Fix the macro call.
    my_macro();
}

fn main() {
    __cf_original_main();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`macro_rules! my_macro {
    () => {
        println!("Check out my macro!");
    };
}

fn __cf_original_main() {
    my_macro!();
    //      ^
}

fn main() {
    __cf_original_main();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:`When you call a macro, you need to add something special compared to a regular
function call.`},{name:"macros2",file:"21_macros/macros2.rs",kind:"main",tests:0,starter:`fn __cf_original_main() {
    my_macro!();
}

// TODO: Fix the compiler error by moving the whole definition of this macro.
macro_rules! my_macro {
    () => {
        println!("Check out my macro!");
    };
}

fn main() {
    __cf_original_main();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`// Moved the macro definition to be before its call.
macro_rules! my_macro {
    () => {
        println!("Check out my macro!");
    };
}

fn __cf_original_main() {
    my_macro!();
}

fn main() {
    __cf_original_main();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:`Macros don't quite play by the same rules as the rest of Rust, in terms of
what's available where.

Unlike other things in Rust, the order of "where you define a macro" versus
"where you use it" actually matters.`},{name:"macros3",file:"21_macros/macros3.rs",kind:"main",tests:0,starter:`// TODO: Fix the compiler error without taking the macro definition out of this
// module.
mod macros {
    macro_rules! my_macro {
        () => {
            println!("Check out my macro!");
        };
    }
}

fn __cf_original_main() {
    my_macro!();
}

fn main() {
    __cf_original_main();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`// Added the attribute \`macro_use\` attribute.
#[macro_use]
mod macros {
    macro_rules! my_macro {
        () => {
            println!("Check out my macro!");
        };
    }
}

fn __cf_original_main() {
    my_macro!();
}

fn main() {
    __cf_original_main();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:`In order to use a macro outside of its module, you need to do something
special to the module to lift the macro out into its parent.`},{name:"macros4",file:"21_macros/macros4.rs",kind:"main",tests:0,starter:`// TODO: Fix the compiler error by adding one or two characters.
#[rustfmt::skip]
macro_rules! my_macro {
    () => {
        println!("Check out my macro!");
    }
    ($val:expr) => {
        println!("Look at this other macro: {}", $val);
    }
}

fn __cf_original_main() {
    my_macro!();
    my_macro!(7777);
}

fn main() {
    __cf_original_main();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`// Added semicolons to separate the macro arms.
#[rustfmt::skip]
macro_rules! my_macro {
    () => {
        println!("Check out my macro!");
    };
    ($val:expr) => {
        println!("Look at this other macro: {}", $val);
    };
}

fn __cf_original_main() {
    my_macro!();
    my_macro!(7777);
}

fn main() {
    __cf_original_main();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:`You only need to add a single character to make this compile.

The way macros are written, it wants to see something between each "macro arm",
so it can separate them.

That's all the macro exercises we have in here, but it's barely even scratching
the surface of what you can do with Rust's macros. For a more thorough
introduction, you can have a read through 'The Little Book of Rust Macros':
https://veykril.github.io/tlborm/`}]},{id:"clippy",folder:"22_clippy",title:"Clippy and idiomatic repairs",book:"Appendix D",blurb:"Read a lint as a smaller, clearer version of the same logic. The source is shown here; this reader does not invoke Clippy.",exercises:[{name:"clippy1",file:"22_clippy/clippy1.rs",kind:"source",tests:0,starter:`// The Clippy tool is a collection of lints to analyze your code so you can
// catch common mistakes and improve your Rust code.
//
// For these exercises, the code will fail to compile when there are Clippy
// warnings. Check Clippy's suggestions from the output to solve the exercise.

fn main() {
    // TODO: Fix the Clippy lint in this line.
    let pi = 3.14;
    let radius: f32 = 5.0;

    let area = pi * radius.powi(2);

    println!("The area of a circle with radius {radius:.2} is {area:.5}");
}
`,solution:`// The Clippy tool is a collection of lints to analyze your code so you can
// catch common mistakes and improve your Rust code.
//
// For these exercises, the code will fail to compile when there are Clippy
// warnings. Check Clippy's suggestions from the output to solve the exercise.

use std::f32::consts::PI;

fn main() {
    // Use the more accurate \`PI\` constant.
    let pi = PI;
    let radius: f32 = 5.0;

    let area = pi * radius.powi(2);

    println!("The area of a circle with radius {radius:.2} is {area:.5}");
}
`,hint:`Rust stores the highest precision version of some long or infinite precision
mathematical constants in the Rust standard library:
https://doc.rust-lang.org/stable/std/f32/consts/index.html

We may be tempted to use our own approximations for certain mathematical
constants, but clippy recognizes those imprecise mathematical constants as a
source of potential error.

See the suggestions of the Clippy warning in the compile output and use the
appropriate replacement constant from \`std::f32::consts\`.`},{name:"clippy2",file:"22_clippy/clippy2.rs",kind:"source",tests:0,starter:`fn main() {
    let mut res = 42;
    let option = Some(12);
    // TODO: Fix the Clippy lint.
    for x in option {
        res += x;
    }

    println!("{res}");
}
`,solution:`fn main() {
    let mut res = 42;
    let option = Some(12);
    // Use \`if-let\` instead of iteration.
    if let Some(x) = option {
        res += x;
    }

    println!("{res}");
}
`,hint:"`for` loops over `Option` values are more clearly expressed as an `if-let`\nstatement.\n\nNot required to solve this exercise, but if you are interested in when iterating\nover `Option` can be useful, read the following section in the documentation:\nhttps://doc.rust-lang.org/std/option/#iterating-over-option"},{name:"clippy3",file:"22_clippy/clippy3.rs",kind:"source",tests:0,starter:`// Here are some more easy Clippy fixes so you can see its utility \u{1F4CE}
// TODO: Fix all the Clippy lints.

#[rustfmt::skip]
#[allow(unused_variables, unused_assignments)]
fn main() {
    let my_option: Option<&str> = None;
    // Assume that you don't know the value of \`my_option\`.
    // In the case of \`Some\`, we want to print its value.
    if my_option.is_none() {
        println!("{}", my_option.unwrap());
    }

    let my_arr = &[
        -1, -2, -3
        -4, -5, -6
    ];
    println!("My array! Here it is: {my_arr:?}");

    let my_empty_vec = vec![1, 2, 3, 4, 5].resize(0, 5);
    println!("This Vec is empty, see? {my_empty_vec:?}");

    let mut value_a = 45;
    let mut value_b = 66;
    // Let's swap these two!
    value_a = value_b;
    value_b = value_a;
    println!("value a: {value_a}; value b: {value_b}");
}
`,solution:`use std::mem;

#[rustfmt::skip]
#[allow(unused_variables, unused_assignments)]
fn main() {
    let my_option: Option<&str> = None;
    // \`unwrap\` of an \`Option\` after checking if it is \`None\` will panic.
    // Use \`if-let\` instead.
    if let Some(value) = my_option {
        println!("{value}");
    }

    // A comma was missing.
    let my_arr = &[
        -1, -2, -3,
        -4, -5, -6,
    ];
    println!("My array! Here it is: {my_arr:?}");

    let mut my_empty_vec = vec![1, 2, 3, 4, 5];
    // \`resize\` mutates a vector instead of returning a new one.
    // \`resize(0, \u2026)\` clears a vector, so it is better to use \`clear\`.
    my_empty_vec.clear();
    println!("This Vec is empty, see? {my_empty_vec:?}");

    let mut value_a = 45;
    let mut value_b = 66;
    // Use \`mem::swap\` to correctly swap two values.
    mem::swap(&mut value_a, &mut value_b);
    println!("value a: {value_a}; value b: {value_b}");
}
`,hint:"No hints this time!"}]},{id:"conversions",folder:"23_conversions",title:"Conversions: From, Into, TryFrom",book:"n/a",blurb:"Make a conversion total with `From`, fallible with `TryFrom`, and explicit with `as` only when the loss is understood.",exercises:[{name:"as_ref_mut",file:"23_conversions/as_ref_mut.rs",kind:"test",tests:5,starter:`// AsRef and AsMut allow for cheap reference-to-reference conversions. Read more
// about them at https://doc.rust-lang.org/std/convert/trait.AsRef.html and
// https://doc.rust-lang.org/std/convert/trait.AsMut.html, respectively.

// Obtain the number of bytes (not characters) in the given argument
// (\`.len()\` returns the number of bytes in a string).
// TODO: Add the \`AsRef\` trait appropriately as a trait bound.
fn byte_counter<T>(arg: T) -> usize {
    arg.as_ref().len()
}

// Obtain the number of characters (not bytes) in the given argument.
// TODO: Add the \`AsRef\` trait appropriately as a trait bound.
fn char_counter<T>(arg: T) -> usize {
    arg.as_ref().chars().count()
}

// Squares a number using \`as_mut()\`.
// TODO: Add the appropriate trait bound.
fn num_sq<T>(arg: &mut T) {
    // TODO: Implement the function body.
}

fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = different_counts();
        let _ = same_counts();
        let _ = different_counts_using_string();
        let _ = same_counts_using_string();
        let _ = mut_box();
    }

    use super::*;

    fn different_counts() {
        let s = "Caf\xE9 au lait";
        assert_ne!(char_counter(s), byte_counter(s));
    }

    fn same_counts() {
        let s = "Cafe au lait";
        assert_eq!(char_counter(s), byte_counter(s));
    }

    fn different_counts_using_string() {
        let s = String::from("Caf\xE9 au lait");
        assert_ne!(char_counter(s.clone()), byte_counter(s));
    }

    fn same_counts_using_string() {
        let s = String::from("Cafe au lait");
        assert_eq!(char_counter(s.clone()), byte_counter(s));
    }

    fn mut_box() {
        let mut num: Box<u32> = Box::new(3);
        num_sq(&mut num);
        assert_eq!(*num, 9);
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`// AsRef and AsMut allow for cheap reference-to-reference conversions. Read more
// about them at https://doc.rust-lang.org/std/convert/trait.AsRef.html and
// https://doc.rust-lang.org/std/convert/trait.AsMut.html, respectively.

// Obtain the number of bytes (not characters) in the given argument
// (\`.len()\` returns the number of bytes in a string).
fn byte_counter<T: AsRef<str>>(arg: T) -> usize {
    arg.as_ref().len()
}

// Obtain the number of characters (not bytes) in the given argument.
fn char_counter<T: AsRef<str>>(arg: T) -> usize {
    arg.as_ref().chars().count()
}

// Squares a number using \`as_mut()\`.
fn num_sq<T: AsMut<u32>>(arg: &mut T) {
    let arg = arg.as_mut();
    *arg *= *arg;
}

fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = different_counts();
        let _ = same_counts();
        let _ = different_counts_using_string();
        let _ = same_counts_using_string();
        let _ = mut_box();
    }

    use super::*;

    fn different_counts() {
        let s = "Caf\xE9 au lait";
        assert_ne!(char_counter(s), byte_counter(s));
    }

    fn same_counts() {
        let s = "Cafe au lait";
        assert_eq!(char_counter(s), byte_counter(s));
    }

    fn different_counts_using_string() {
        let s = String::from("Caf\xE9 au lait");
        assert_ne!(char_counter(s.clone()), byte_counter(s));
    }

    fn same_counts_using_string() {
        let s = String::from("Cafe au lait");
        assert_eq!(char_counter(s.clone()), byte_counter(s));
    }

    fn mut_box() {
        let mut num: Box<u32> = Box::new(3);
        num_sq(&mut num);
        assert_eq!(*num, 9);
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:"Add `AsRef<str>` or `AsMut<u32>` as a trait bound to the functions."},{name:"from_into",file:"23_conversions/from_into.rs",kind:"test",tests:11,starter:`// The \`From\` trait is used for value-to-value conversions. If \`From\` is
// implemented, an implementation of \`Into\` is automatically provided.
// You can read more about it in the documentation:
// https://doc.rust-lang.org/std/convert/trait.From.html

#[derive(Debug)]
struct Person {
    name: String,
    age: u8,
}

// We implement the Default trait to use it as a fallback when the provided
// string is not convertible into a \`Person\` object.
impl Default for Person {
    fn default() -> Self {
        Self {
            name: String::from("John"),
            age: 30,
        }
    }
}

// TODO: Complete this \`From\` implementation to be able to parse a \`Person\`
// out of a string in the form of "Mark,20".
// Note that you'll need to parse the age component into a \`u8\` with something
// like \`"4".parse::<u8>()\`.
//
// Steps:
// 1. Split the given string on the commas present in it.
// 2. If the split operation returns less or more than 2 elements, return the
//    default of \`Person\`.
// 3. Use the first element from the split operation as the name.
// 4. If the name is empty, return the default of \`Person\`.
// 5. Parse the second element from the split operation into a \`u8\` as the age.
// 6. If parsing the age fails, return the default of \`Person\`.
impl From<&str> for Person {
    fn from(s: &str) -> Self {}
}

fn __cf_original_main() {
    // Use the \`from\` function.
    let p1 = Person::from("Mark,20");
    println!("{p1:?}");

    // Since \`From\` is implemented for Person, we are able to use \`Into\`.
    let p2: Person = "Gerald,70".into();
    println!("{p2:?}");
}

mod tests {
    pub fn __cf_run_all() {
        let _ = test_default();
        let _ = test_bad_convert();
        let _ = test_good_convert();
        let _ = test_bad_age();
        let _ = test_missing_comma_and_age();
        let _ = test_missing_age();
        let _ = test_missing_name();
        let _ = test_missing_name_and_age();
        let _ = test_missing_name_and_invalid_age();
        let _ = test_trailing_comma();
        let _ = test_trailing_comma_and_some_string();
    }

    use super::*;

    fn test_default() {
        let dp = Person::default();
        assert_eq!(dp.name, "John");
        assert_eq!(dp.age, 30);
    }

    fn test_bad_convert() {
        let p = Person::from("");
        assert_eq!(p.name, "John");
        assert_eq!(p.age, 30);
    }

    fn test_good_convert() {
        let p = Person::from("Mark,20");
        assert_eq!(p.name, "Mark");
        assert_eq!(p.age, 20);
    }

    fn test_bad_age() {
        let p = Person::from("Mark,twenty");
        assert_eq!(p.name, "John");
        assert_eq!(p.age, 30);
    }

    fn test_missing_comma_and_age() {
        let p: Person = Person::from("Mark");
        assert_eq!(p.name, "John");
        assert_eq!(p.age, 30);
    }

    fn test_missing_age() {
        let p: Person = Person::from("Mark,");
        assert_eq!(p.name, "John");
        assert_eq!(p.age, 30);
    }

    fn test_missing_name() {
        let p: Person = Person::from(",1");
        assert_eq!(p.name, "John");
        assert_eq!(p.age, 30);
    }

    fn test_missing_name_and_age() {
        let p: Person = Person::from(",");
        assert_eq!(p.name, "John");
        assert_eq!(p.age, 30);
    }

    fn test_missing_name_and_invalid_age() {
        let p: Person = Person::from(",one");
        assert_eq!(p.name, "John");
        assert_eq!(p.age, 30);
    }

    fn test_trailing_comma() {
        let p: Person = Person::from("Mike,32,");
        assert_eq!(p.name, "John");
        assert_eq!(p.age, 30);
    }

    fn test_trailing_comma_and_some_string() {
        let p: Person = Person::from("Mike,32,dog");
        assert_eq!(p.name, "John");
        assert_eq!(p.age, 30);
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`// The \`From\` trait is used for value-to-value conversions. If \`From\` is
// implemented, an implementation of \`Into\` is automatically provided.
// You can read more about it in the documentation:
// https://doc.rust-lang.org/std/convert/trait.From.html

#[derive(Debug)]
struct Person {
    name: String,
    age: u8,
}

// We implement the Default trait to use it as a fallback when the provided
// string is not convertible into a \`Person\` object.
impl Default for Person {
    fn default() -> Self {
        Self {
            name: String::from("John"),
            age: 30,
        }
    }
}

impl From<&str> for Person {
    fn from(s: &str) -> Self {
        let mut split = s.split(',');
        let (Some(name), Some(age), None) = (split.next(), split.next(), split.next()) else {
            //                      ^^^^ there should be no third element
            return Self::default();
        };

        if name.is_empty() {
            return Self::default();
        }

        let Ok(age) = age.parse() else {
            return Self::default();
        };

        Self {
            name: name.into(),
            age,
        }
    }
}

fn __cf_original_main() {
    // Use the \`from\` function.
    let p1 = Person::from("Mark,20");
    println!("{p1:?}");

    // Since \`From\` is implemented for Person, we are able to use \`Into\`.
    let p2: Person = "Gerald,70".into();
    println!("{p2:?}");
}

mod tests {
    pub fn __cf_run_all() {
        let _ = test_default();
        let _ = test_bad_convert();
        let _ = test_good_convert();
        let _ = test_bad_age();
        let _ = test_missing_comma_and_age();
        let _ = test_missing_age();
        let _ = test_missing_name();
        let _ = test_missing_name_and_age();
        let _ = test_missing_name_and_invalid_age();
        let _ = test_trailing_comma();
        let _ = test_trailing_comma_and_some_string();
    }

    use super::*;

    fn test_default() {
        let dp = Person::default();
        assert_eq!(dp.name, "John");
        assert_eq!(dp.age, 30);
    }

    fn test_bad_convert() {
        let p = Person::from("");
        assert_eq!(p.name, "John");
        assert_eq!(p.age, 30);
    }

    fn test_good_convert() {
        let p = Person::from("Mark,20");
        assert_eq!(p.name, "Mark");
        assert_eq!(p.age, 20);
    }

    fn test_bad_age() {
        let p = Person::from("Mark,twenty");
        assert_eq!(p.name, "John");
        assert_eq!(p.age, 30);
    }

    fn test_missing_comma_and_age() {
        let p: Person = Person::from("Mark");
        assert_eq!(p.name, "John");
        assert_eq!(p.age, 30);
    }

    fn test_missing_age() {
        let p: Person = Person::from("Mark,");
        assert_eq!(p.name, "John");
        assert_eq!(p.age, 30);
    }

    fn test_missing_name() {
        let p: Person = Person::from(",1");
        assert_eq!(p.name, "John");
        assert_eq!(p.age, 30);
    }

    fn test_missing_name_and_age() {
        let p: Person = Person::from(",");
        assert_eq!(p.name, "John");
        assert_eq!(p.age, 30);
    }

    fn test_missing_name_and_invalid_age() {
        let p: Person = Person::from(",one");
        assert_eq!(p.name, "John");
        assert_eq!(p.age, 30);
    }

    fn test_trailing_comma() {
        let p: Person = Person::from("Mike,32,");
        assert_eq!(p.name, "John");
        assert_eq!(p.age, 30);
    }

    fn test_trailing_comma_and_some_string() {
        let p: Person = Person::from("Mike,32,dog");
        assert_eq!(p.name, "John");
        assert_eq!(p.age, 30);
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:"Split the input on commas, require exactly a name and an age, reject an empty name or extra fields, and fall back to Person::default() when the age is not a u8."},{name:"from_str",file:"23_conversions/from_str.rs",kind:"test",tests:10,starter:`// This is similar to the previous \`from_into\` exercise. But this time, we'll
// implement \`FromStr\` and return errors instead of falling back to a default
// value. Additionally, upon implementing \`FromStr\`, you can use the \`parse\`
// method on strings to generate an object of the implementor type. You can read
// more about it in the documentation:
// https://doc.rust-lang.org/std/str/trait.FromStr.html

use std::num::ParseIntError;
use std::str::FromStr;

#[derive(Debug, PartialEq)]
struct Person {
    name: String,
    age: u8,
}

// We will use this error type for the \`FromStr\` implementation.
#[derive(Debug, PartialEq)]
enum ParsePersonError {
    // Incorrect number of fields
    BadLen,
    // Empty name field
    NoName,
    // Wrapped error from parse::<u8>()
    ParseInt(ParseIntError),
}

// TODO: Complete this \`FromStr\` implementation to be able to parse a \`Person\`
// out of a string in the form of "Mark,20".
// Note that you'll need to parse the age component into a \`u8\` with something
// like \`"4".parse::<u8>()\`.
//
// Steps:
// 1. Split the given string on the commas present in it.
// 2. If the split operation returns less or more than 2 elements, return the
//    error \`ParsePersonError::BadLen\`.
// 3. Use the first element from the split operation as the name.
// 4. If the name is empty, return the error \`ParsePersonError::NoName\`.
// 5. Parse the second element from the split operation into a \`u8\` as the age.
// 6. If parsing the age fails, return the error \`ParsePersonError::ParseInt\`.
impl FromStr for Person {
    type Err = ParsePersonError;

    fn from_str(s: &str) -> Result<Self, Self::Err> {}
}

fn __cf_original_main() {
    let p = "Mark,20".parse::<Person>();
    println!("{p:?}");
}

mod tests {
    pub fn __cf_run_all() {
        let _ = empty_input();
        let _ = good_input();
        let _ = missing_age();
        let _ = invalid_age();
        let _ = missing_comma_and_age();
        let _ = missing_name();
        let _ = missing_name_and_age();
        let _ = missing_name_and_invalid_age();
        let _ = trailing_comma();
        let _ = trailing_comma_and_some_string();
    }

    use super::*;
    use ParsePersonError::*;

    fn empty_input() {
        assert_eq!("".parse::<Person>(), Err(BadLen));
    }

    fn good_input() {
        let p = "John,32".parse::<Person>();
        assert!(p.is_ok());
        let p = p.unwrap();
        assert_eq!(p.name, "John");
        assert_eq!(p.age, 32);
    }

    fn missing_age() {
        assert!(matches!("John,".parse::<Person>(), Err(ParseInt(_))));
    }

    fn invalid_age() {
        assert!(matches!("John,twenty".parse::<Person>(), Err(ParseInt(_))));
    }

    fn missing_comma_and_age() {
        assert_eq!("John".parse::<Person>(), Err(BadLen));
    }

    fn missing_name() {
        assert_eq!(",1".parse::<Person>(), Err(NoName));
    }

    fn missing_name_and_age() {
        assert!(matches!(",".parse::<Person>(), Err(NoName | ParseInt(_))));
    }

    fn missing_name_and_invalid_age() {
        assert!(matches!(
            ",one".parse::<Person>(),
            Err(NoName | ParseInt(_)),
        ));
    }

    fn trailing_comma() {
        assert_eq!("John,32,".parse::<Person>(), Err(BadLen));
    }

    fn trailing_comma_and_some_string() {
        assert_eq!("John,32,man".parse::<Person>(), Err(BadLen));
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`// This is similar to the previous \`from_into\` exercise. But this time, we'll
// implement \`FromStr\` and return errors instead of falling back to a default
// value. Additionally, upon implementing \`FromStr\`, you can use the \`parse\`
// method on strings to generate an object of the implementor type. You can read
// more about it in the documentation:
// https://doc.rust-lang.org/std/str/trait.FromStr.html

use std::num::ParseIntError;
use std::str::FromStr;

#[derive(Debug, PartialEq)]
struct Person {
    name: String,
    age: u8,
}

// We will use this error type for the \`FromStr\` implementation.
#[derive(Debug, PartialEq)]
enum ParsePersonError {
    // Incorrect number of fields
    BadLen,
    // Empty name field
    NoName,
    // Wrapped error from parse::<u8>()
    ParseInt(ParseIntError),
}

impl FromStr for Person {
    type Err = ParsePersonError;

    fn from_str(s: &str) -> Result<Self, Self::Err> {
        let mut split = s.split(',');
        let (Some(name), Some(age), None) = (split.next(), split.next(), split.next()) else {
            //                      ^^^^ there should be no third element
            return Err(ParsePersonError::BadLen);
        };

        if name.is_empty() {
            return Err(ParsePersonError::NoName);
        }

        let age = age.parse().map_err(ParsePersonError::ParseInt)?;

        Ok(Self {
            name: name.into(),
            age,
        })
    }
}

fn __cf_original_main() {
    let p = "Mark,20".parse::<Person>();
    println!("{p:?}");
}

mod tests {
    pub fn __cf_run_all() {
        let _ = empty_input();
        let _ = good_input();
        let _ = missing_age();
        let _ = invalid_age();
        let _ = missing_comma_and_age();
        let _ = missing_name();
        let _ = missing_name_and_age();
        let _ = missing_name_and_invalid_age();
        let _ = trailing_comma();
        let _ = trailing_comma_and_some_string();
    }

    use super::*;
    use ParsePersonError::*;

    fn empty_input() {
        assert_eq!("".parse::<Person>(), Err(BadLen));
    }

    fn good_input() {
        let p = "John,32".parse::<Person>();
        assert!(p.is_ok());
        let p = p.unwrap();
        assert_eq!(p.name, "John");
        assert_eq!(p.age, 32);
    }

    fn missing_age() {
        assert!(matches!("John,".parse::<Person>(), Err(ParseInt(_))));
    }

    fn invalid_age() {
        assert!(matches!("John,twenty".parse::<Person>(), Err(ParseInt(_))));
    }

    fn missing_comma_and_age() {
        assert_eq!("John".parse::<Person>(), Err(BadLen));
    }

    fn missing_name() {
        assert_eq!(",1".parse::<Person>(), Err(NoName));
    }

    fn missing_name_and_age() {
        assert!(matches!(",".parse::<Person>(), Err(NoName | ParseInt(_))));
    }

    fn missing_name_and_invalid_age() {
        assert!(matches!(
            ",one".parse::<Person>(),
            Err(NoName | ParseInt(_)),
        ));
    }

    fn trailing_comma() {
        assert_eq!("John,32,".parse::<Person>(), Err(BadLen));
    }

    fn trailing_comma_and_some_string() {
        assert_eq!("John,32,man".parse::<Person>(), Err(BadLen));
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:"The implementation of `FromStr` should return an `Ok` with a `Person` object,\nor an `Err` with an error if the string is not valid.\n\nAnother hint: You can use the `map_err` method of `Result` with a function or a\nclosure to wrap the error from `parse::<u8>`.\n\nYet another hint: If you would like to propagate errors by using the `?`\noperator in your solution, you might want to look at\nhttps://doc.rust-lang.org/stable/rust-by-example/error/multiple_error_types/reenter_question_mark.html"},{name:"try_from_into",file:"23_conversions/try_from_into.rs",kind:"test",tests:14,starter:`// \`TryFrom\` is a simple and safe type conversion that may fail in a controlled
// way under some circumstances. Basically, this is the same as \`From\`. The main
// difference is that this should return a \`Result\` type instead of the target
// type itself. You can read more about it in the documentation:
// https://doc.rust-lang.org/std/convert/trait.TryFrom.html

#![allow(clippy::useless_vec)]
use std::convert::{TryFrom, TryInto};

#[derive(Debug, PartialEq)]
struct Color {
    red: u8,
    green: u8,
    blue: u8,
}

// We will use this error type for the \`TryFrom\` conversions.
#[derive(Debug, PartialEq)]
enum IntoColorError {
    // Incorrect length of slice
    BadLen,
    // Integer conversion error
    IntConversion,
}

// TODO: Tuple implementation.
// Correct RGB color values must be integers in the 0..=255 range.
impl TryFrom<(i16, i16, i16)> for Color {
    type Error = IntoColorError;

    fn try_from(tuple: (i16, i16, i16)) -> Result<Self, Self::Error> {}
}

// TODO: Array implementation.
impl TryFrom<[i16; 3]> for Color {
    type Error = IntoColorError;

    fn try_from(arr: [i16; 3]) -> Result<Self, Self::Error> {}
}

// TODO: Slice implementation.
// This implementation needs to check the slice length.
impl TryFrom<&[i16]> for Color {
    type Error = IntoColorError;

    fn try_from(slice: &[i16]) -> Result<Self, Self::Error> {}
}

fn __cf_original_main() {
    // Using the \`try_from\` function.
    let c1 = Color::try_from((183, 65, 14));
    println!("{c1:?}");

    // Since \`TryFrom\` is implemented for \`Color\`, we can use \`TryInto\`.
    let c2: Result<Color, _> = [183, 65, 14].try_into();
    println!("{c2:?}");

    let v = vec![183, 65, 14];
    // With slice we should use the \`try_from\` function
    let c3 = Color::try_from(&v[..]);
    println!("{c3:?}");
    // or put the slice within round brackets and use \`try_into\`.
    let c4: Result<Color, _> = (&v[..]).try_into();
    println!("{c4:?}");
}

mod tests {
    pub fn __cf_run_all() {
        let _ = test_tuple_out_of_range_positive();
        let _ = test_tuple_out_of_range_negative();
        let _ = test_tuple_sum();
        let _ = test_tuple_correct();
        let _ = test_array_out_of_range_positive();
        let _ = test_array_out_of_range_negative();
        let _ = test_array_sum();
        let _ = test_array_correct();
        let _ = test_slice_out_of_range_positive();
        let _ = test_slice_out_of_range_negative();
        let _ = test_slice_sum();
        let _ = test_slice_correct();
        let _ = test_slice_excess_length();
        let _ = test_slice_insufficient_length();
    }

    use super::*;
    use IntoColorError::*;

    fn test_tuple_out_of_range_positive() {
        assert_eq!(Color::try_from((256, 1000, 10000)), Err(IntConversion));
    }

    fn test_tuple_out_of_range_negative() {
        assert_eq!(Color::try_from((-1, -10, -256)), Err(IntConversion));
    }

    fn test_tuple_sum() {
        assert_eq!(Color::try_from((-1, 255, 255)), Err(IntConversion));
    }

    fn test_tuple_correct() {
        let c: Result<Color, _> = (183, 65, 14).try_into();
        assert!(c.is_ok());
        assert_eq!(
            c.unwrap(),
            Color {
                red: 183,
                green: 65,
                blue: 14,
            }
        );
    }

    fn test_array_out_of_range_positive() {
        let c: Result<Color, _> = [1000, 10000, 256].try_into();
        assert_eq!(c, Err(IntConversion));
    }

    fn test_array_out_of_range_negative() {
        let c: Result<Color, _> = [-10, -256, -1].try_into();
        assert_eq!(c, Err(IntConversion));
    }

    fn test_array_sum() {
        let c: Result<Color, _> = [-1, 255, 255].try_into();
        assert_eq!(c, Err(IntConversion));
    }

    fn test_array_correct() {
        let c: Result<Color, _> = [183, 65, 14].try_into();
        assert!(c.is_ok());
        assert_eq!(
            c.unwrap(),
            Color {
                red: 183,
                green: 65,
                blue: 14
            }
        );
    }

    fn test_slice_out_of_range_positive() {
        let arr = [10000, 256, 1000];
        assert_eq!(Color::try_from(&arr[..]), Err(IntConversion));
    }

    fn test_slice_out_of_range_negative() {
        let arr = [-256, -1, -10];
        assert_eq!(Color::try_from(&arr[..]), Err(IntConversion));
    }

    fn test_slice_sum() {
        let arr = [-1, 255, 255];
        assert_eq!(Color::try_from(&arr[..]), Err(IntConversion));
    }

    fn test_slice_correct() {
        let v = vec![183, 65, 14];
        let c: Result<Color, _> = Color::try_from(&v[..]);
        assert!(c.is_ok());
        assert_eq!(
            c.unwrap(),
            Color {
                red: 183,
                green: 65,
                blue: 14,
            }
        );
    }

    fn test_slice_excess_length() {
        let v = vec![0, 0, 0, 0];
        assert_eq!(Color::try_from(&v[..]), Err(BadLen));
    }

    fn test_slice_insufficient_length() {
        let v = vec![0, 0];
        assert_eq!(Color::try_from(&v[..]), Err(BadLen));
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`// \`TryFrom\` is a simple and safe type conversion that may fail in a controlled
// way under some circumstances. Basically, this is the same as \`From\`. The main
// difference is that this should return a \`Result\` type instead of the target
// type itself. You can read more about it in the documentation:
// https://doc.rust-lang.org/std/convert/trait.TryFrom.html

#![allow(clippy::useless_vec)]
use std::convert::{TryFrom, TryInto};

#[derive(Debug, PartialEq)]
struct Color {
    red: u8,
    green: u8,
    blue: u8,
}

// We will use this error type for the \`TryFrom\` conversions.
#[derive(Debug, PartialEq)]
enum IntoColorError {
    // Incorrect length of slice
    BadLen,
    // Integer conversion error
    IntConversion,
}

impl TryFrom<(i16, i16, i16)> for Color {
    type Error = IntoColorError;

    fn try_from(tuple: (i16, i16, i16)) -> Result<Self, Self::Error> {
        let (Ok(red), Ok(green), Ok(blue)) = (
            u8::try_from(tuple.0),
            u8::try_from(tuple.1),
            u8::try_from(tuple.2),
        ) else {
            return Err(IntoColorError::IntConversion);
        };

        Ok(Self { red, green, blue })
    }
}

impl TryFrom<[i16; 3]> for Color {
    type Error = IntoColorError;

    fn try_from(arr: [i16; 3]) -> Result<Self, Self::Error> {
        // Reuse the implementation for a tuple.
        Self::try_from((arr[0], arr[1], arr[2]))
    }
}

impl TryFrom<&[i16]> for Color {
    type Error = IntoColorError;

    fn try_from(slice: &[i16]) -> Result<Self, Self::Error> {
        // Check the length.
        if slice.len() != 3 {
            return Err(IntoColorError::BadLen);
        }

        // Reuse the implementation for a tuple.
        Self::try_from((slice[0], slice[1], slice[2]))
    }
}

fn __cf_original_main() {
    // Using the \`try_from\` function.
    let c1 = Color::try_from((183, 65, 14));
    println!("{c1:?}");

    // Since \`TryFrom\` is implemented for \`Color\`, we can use \`TryInto\`.
    let c2: Result<Color, _> = [183, 65, 14].try_into();
    println!("{c2:?}");

    let v = vec![183, 65, 14];
    // With slice we should use the \`try_from\` function
    let c3 = Color::try_from(&v[..]);
    println!("{c3:?}");
    // or put the slice within round brackets and use \`try_into\`.
    let c4: Result<Color, _> = (&v[..]).try_into();
    println!("{c4:?}");
}

mod tests {
    pub fn __cf_run_all() {
        let _ = test_tuple_out_of_range_positive();
        let _ = test_tuple_out_of_range_negative();
        let _ = test_tuple_sum();
        let _ = test_tuple_correct();
        let _ = test_array_out_of_range_positive();
        let _ = test_array_out_of_range_negative();
        let _ = test_array_sum();
        let _ = test_array_correct();
        let _ = test_slice_out_of_range_positive();
        let _ = test_slice_out_of_range_negative();
        let _ = test_slice_sum();
        let _ = test_slice_correct();
        let _ = test_slice_excess_length();
        let _ = test_slice_insufficient_length();
    }

    use super::*;
    use IntoColorError::*;

    fn test_tuple_out_of_range_positive() {
        assert_eq!(Color::try_from((256, 1000, 10000)), Err(IntConversion));
    }

    fn test_tuple_out_of_range_negative() {
        assert_eq!(Color::try_from((-1, -10, -256)), Err(IntConversion));
    }

    fn test_tuple_sum() {
        assert_eq!(Color::try_from((-1, 255, 255)), Err(IntConversion));
    }

    fn test_tuple_correct() {
        let c: Result<Color, _> = (183, 65, 14).try_into();
        assert!(c.is_ok());
        assert_eq!(
            c.unwrap(),
            Color {
                red: 183,
                green: 65,
                blue: 14,
            }
        );
    }

    fn test_array_out_of_range_positive() {
        let c: Result<Color, _> = [1000, 10000, 256].try_into();
        assert_eq!(c, Err(IntConversion));
    }

    fn test_array_out_of_range_negative() {
        let c: Result<Color, _> = [-10, -256, -1].try_into();
        assert_eq!(c, Err(IntConversion));
    }

    fn test_array_sum() {
        let c: Result<Color, _> = [-1, 255, 255].try_into();
        assert_eq!(c, Err(IntConversion));
    }

    fn test_array_correct() {
        let c: Result<Color, _> = [183, 65, 14].try_into();
        assert!(c.is_ok());
        assert_eq!(
            c.unwrap(),
            Color {
                red: 183,
                green: 65,
                blue: 14
            }
        );
    }

    fn test_slice_out_of_range_positive() {
        let arr = [10000, 256, 1000];
        assert_eq!(Color::try_from(&arr[..]), Err(IntConversion));
    }

    fn test_slice_out_of_range_negative() {
        let arr = [-256, -1, -10];
        assert_eq!(Color::try_from(&arr[..]), Err(IntConversion));
    }

    fn test_slice_sum() {
        let arr = [-1, 255, 255];
        assert_eq!(Color::try_from(&arr[..]), Err(IntConversion));
    }

    fn test_slice_correct() {
        let v = vec![183, 65, 14];
        let c: Result<Color, _> = Color::try_from(&v[..]);
        assert!(c.is_ok());
        assert_eq!(
            c.unwrap(),
            Color {
                red: 183,
                green: 65,
                blue: 14,
            }
        );
    }

    fn test_slice_excess_length() {
        let v = vec![0, 0, 0, 0];
        assert_eq!(Color::try_from(&v[..]), Err(BadLen));
    }

    fn test_slice_insufficient_length() {
        let v = vec![0, 0];
        assert_eq!(Color::try_from(&v[..]), Err(BadLen));
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:"Is there an implementation of `TryFrom` in the standard library that can both do\nthe required integer conversion and check the range of the input?\n\nChallenge: Can you make the `TryFrom` implementations generic over many integer\ntypes?"},{name:"using_as",file:"23_conversions/using_as.rs",kind:"test",tests:1,starter:`// Type casting in Rust is done via the usage of the \`as\` operator.
// Note that the \`as\` operator is not only used when type casting. It also helps
// with renaming imports.

fn average(values: &[f64]) -> f64 {
    let total = values.iter().sum::<f64>();
    // TODO: Make a conversion before dividing.
    total / values.len()
}

fn __cf_original_main() {
    let values = [3.5, 0.3, 13.0, 11.7];
    println!("{}", average(&values));
}

mod tests {
    pub fn __cf_run_all() {
        let _ = returns_proper_type_and_value();
    }

    use super::*;

    fn returns_proper_type_and_value() {
        assert_eq!(average(&[3.5, 0.3, 13.0, 11.7]), 7.125);
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`// Type casting in Rust is done via the usage of the \`as\` operator.
// Note that the \`as\` operator is not only used when type casting. It also helps
// with renaming imports.

fn average(values: &[f64]) -> f64 {
    let total = values.iter().sum::<f64>();
    total / values.len() as f64
    //                   ^^^^^^
}

fn __cf_original_main() {
    let values = [3.5, 0.3, 13.0, 11.7];
    println!("{}", average(&values));
}

mod tests {
    pub fn __cf_run_all() {
        let _ = returns_proper_type_and_value();
    }

    use super::*;

    fn returns_proper_type_and_value() {
        assert_eq!(average(&[3.5, 0.3, 13.0, 11.7]), 7.125);
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:"Use the `as` operator to cast one of the operands in the last line of the\n`average` function into the expected return type."}]},{id:"quizzes",folder:"quizzes",title:"Rustlings quizzes",book:"Chapters 3\u201310",blurb:"The three upstream quizzes, ported as editor labs. Each one combines ideas from the preceding sections.",exercises:[{name:"quiz1",file:"quizzes/quiz1.rs",kind:"test",tests:1,starter:`// This is a quiz for the following sections:
// - Variables
// - Functions
// - If
//
// Mary is buying apples. The price of an apple is calculated as follows:
// - An apple costs 2 rustbucks.
// - However, if Mary buys more than 40 apples, the price of each apple in the
// entire order is reduced to only 1 rustbuck!

// TODO: Write a function that calculates the price of an order of apples given
// the quantity bought.
// fn calculate_price_of_apples(???) -> ??? { ??? }

fn __cf_original_main() {
    // You can optionally experiment here.
}

// Don't change the tests!
mod tests {
    pub fn __cf_run_all() {
        let _ = verify_test();
    }

    use super::*;

    fn verify_test() {
        assert_eq!(calculate_price_of_apples(35), 70);
        assert_eq!(calculate_price_of_apples(40), 80);
        assert_eq!(calculate_price_of_apples(41), 41);
        assert_eq!(calculate_price_of_apples(65), 65);
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`// Mary is buying apples. The price of an apple is calculated as follows:
// - An apple costs 2 rustbucks.
// - However, if Mary buys more than 40 apples, the price of each apple in the
// entire order is reduced to only 1 rustbuck!

fn calculate_price_of_apples(n_apples: u64) -> u64 {
    if n_apples > 40 {
        n_apples
    } else {
        2 * n_apples
    }
}

fn __cf_original_main() {
    // You can optionally experiment here.
}

// Don't change the tests!
mod tests {
    pub fn __cf_run_all() {
        let _ = verify_test();
    }

    use super::*;

    fn verify_test() {
        assert_eq!(calculate_price_of_apples(35), 70);
        assert_eq!(calculate_price_of_apples(40), 80);
        assert_eq!(calculate_price_of_apples(41), 41);
        assert_eq!(calculate_price_of_apples(65), 65);
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:"No hints this time ;)"},{name:"quiz2",file:"quizzes/quiz2.rs",kind:"test",tests:1,starter:`// This is a quiz for the following sections:
// - Strings
// - Vecs
// - Move semantics
// - Modules
// - Enums
//
// Let's build a little machine in the form of a function. As input, we're going
// to give a list of strings and commands. These commands determine what action
// is going to be applied to the string. It can either be:
// - Uppercase the string
// - Trim the string
// - Append "bar" to the string a specified amount of times
//
// The exact form of this will be:
// - The input is going to be a Vector of 2-length tuples,
//   the first element is the string, the second one is the command.
// - The output element is going to be a vector of strings.

enum Command {
    Uppercase,
    Trim,
    Append(usize),
}

mod my_module {
    use super::Command;

    // TODO: Complete the function as described above.
    // pub fn transformer(input: ???) -> ??? { ??? }
}

fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = it_works();
    }

    // TODO: What do we need to import to have \`transformer\` in scope?
    // use ???;
    use super::Command;

    fn it_works() {
        let input = vec![
            ("hello".to_string(), Command::Uppercase),
            (" all roads lead to rome! ".to_string(), Command::Trim),
            ("foo".to_string(), Command::Append(1)),
            ("bar".to_string(), Command::Append(5)),
        ];
        let output = transformer(input);

        assert_eq!(
            output,
            [
                "HELLO",
                "all roads lead to rome!",
                "foobar",
                "barbarbarbarbarbar",
            ]
        );
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`// Let's build a little machine in the form of a function. As input, we're going
// to give a list of strings and commands. These commands determine what action
// is going to be applied to the string. It can either be:
// - Uppercase the string
// - Trim the string
// - Append "bar" to the string a specified amount of times
//
// The exact form of this will be:
// - The input is going to be a vector of 2-length tuples,
//   the first element is the string, the second one is the command.
// - The output element is going to be a vector of strings.

enum Command {
    Uppercase,
    Trim,
    Append(usize),
}

mod my_module {
    use super::Command;

    // The solution with a loop. Check out \`transformer_iter\` for a version
    // with iterators.
    pub fn transformer(input: Vec<(String, Command)>) -> Vec<String> {
        let mut output = Vec::new();

        for (string, command) in input {
            // Create the new string.
            let new_string = match command {
                Command::Uppercase => string.to_uppercase(),
                Command::Trim => string.trim().to_string(),
                Command::Append(n) => string + &"bar".repeat(n),
            };

            // Push the new string to the output vector.
            output.push(new_string);
        }

        output
    }

    // Equivalent to \`transform\` but uses an iterator instead of a loop for
    // comparison. Don't worry, we will practice iterators later ;)
    pub fn transformer_iter(input: Vec<(String, Command)>) -> Vec<String> {
        input
            .into_iter()
            .map(|(string, command)| match command {
                Command::Uppercase => string.to_uppercase(),
                Command::Trim => string.trim().to_string(),
                Command::Append(n) => string + &"bar".repeat(n),
            })
            .collect()
    }
}

fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = it_works();
    }

    // Import \`transformer\`.
    use super::my_module::transformer;

    use super::Command;
    use super::my_module::transformer_iter;

    fn it_works() {
        for transformer in [transformer, transformer_iter] {
            let input = vec![
                ("hello".to_string(), Command::Uppercase),
                (" all roads lead to rome! ".to_string(), Command::Trim),
                ("foo".to_string(), Command::Append(1)),
                ("bar".to_string(), Command::Append(5)),
            ];
            let output = transformer(input);

            assert_eq!(
                output,
                [
                    "HELLO",
                    "all roads lead to rome!",
                    "foobar",
                    "barbarbarbarbarbar",
                ]
            );
        }
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:"The `+` operator can concatenate a `String` with a `&str`."},{name:"quiz3",file:"quizzes/quiz3.rs",kind:"test",tests:2,starter:`// This quiz tests:
// - Generics
// - Traits
//
// An imaginary magical school has a new report card generation system written
// in Rust! Currently, the system only supports creating report cards where the
// student's grade is represented numerically (e.g. 1.0 -> 5.5). However, the
// school also issues alphabetical grades (A+ -> F-) and needs to be able to
// print both types of report card!
//
// Make the necessary code changes in the struct \`ReportCard\` and the impl
// block to support alphabetical report cards in addition to numerical ones.

// TODO: Adjust the struct as described above.
struct ReportCard {
    grade: f32,
    student_name: String,
    student_age: u8,
}

// TODO: Adjust the impl block as described above.
impl ReportCard {
    fn print(&self) -> String {
        format!(
            "{} ({}) - achieved a grade of {}",
            &self.student_name, &self.student_age, &self.grade,
        )
    }
}

fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = generate_numeric_report_card();
        let _ = generate_alphabetic_report_card();
    }

    use super::*;

    fn generate_numeric_report_card() {
        let report_card = ReportCard {
            grade: 2.1,
            student_name: "Tom Wriggle".to_string(),
            student_age: 12,
        };
        assert_eq!(
            report_card.print(),
            "Tom Wriggle (12) - achieved a grade of 2.1",
        );
    }

    fn generate_alphabetic_report_card() {
        let report_card = ReportCard {
            grade: "A+",
            student_name: "Gary Plotter".to_string(),
            student_age: 11,
        };
        assert_eq!(
            report_card.print(),
            "Gary Plotter (11) - achieved a grade of A+",
        );
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,solution:`// An imaginary magical school has a new report card generation system written
// in Rust! Currently, the system only supports creating report cards where the
// student's grade is represented numerically (e.g. 1.0 -> 5.5). However, the
// school also issues alphabetical grades (A+ -> F-) and needs to be able to
// print both types of report card!
//
// Make the necessary code changes in the struct \`ReportCard\` and the impl
// block to support alphabetical report cards in addition to numerical ones.

use std::fmt::Display;

// Make the struct generic over \`T\`.
struct ReportCard<T> {
    //           ^^^
    grade: T,
    //     ^
    student_name: String,
    student_age: u8,
}

// To be able to print the grade, it has to implement the \`Display\` trait.
impl<T: Display> ReportCard<T> {
    //  ^^^^^^^ require that \`T\` implements \`Display\`.
    fn print(&self) -> String {
        format!(
            "{} ({}) - achieved a grade of {}",
            &self.student_name, &self.student_age, &self.grade,
        )
    }
}

fn __cf_original_main() {
    // You can optionally experiment here.
}

mod tests {
    pub fn __cf_run_all() {
        let _ = generate_numeric_report_card();
        let _ = generate_alphabetic_report_card();
    }

    use super::*;

    fn generate_numeric_report_card() {
        let report_card = ReportCard {
            grade: 2.1,
            student_name: "Tom Wriggle".to_string(),
            student_age: 12,
        };
        assert_eq!(
            report_card.print(),
            "Tom Wriggle (12) - achieved a grade of 2.1",
        );
    }

    fn generate_alphabetic_report_card() {
        let report_card = ReportCard {
            grade: "A+",
            student_name: "Gary Plotter".to_string(),
            student_age: 11,
        };
        assert_eq!(
            report_card.print(),
            "Gary Plotter (11) - achieved a grade of A+",
        );
    }
}

fn main() {
    tests::__cf_run_all();
    println!("__CODEFIELD_RUSTLINGS_PASS__");
}
`,hint:`To find the best solution to this challenge, you need to recall your knowledge
of traits, specifically "Trait Bound Syntax":
https://doc.rust-lang.org/book/ch10-02-traits.html#trait-bound-syntax

Here is how to specify a trait bound for an implementation block:
\`impl<T: Trait1 + Trait2 + \u2026> for Foo<T> { \u2026 }\`

You may need this:
\`use std::fmt::Display;\``}]}];var U={intro:"Rustlings begins with a deliberate act: run the file, read the result, and change one thing. That loop is the real prerequisite. The first two exercises teach you how to work, not what to memorize.",variables:"A binding is a promise about a name. `let` creates it, `mut` says its value may change, and a second `let` shadows the first with a new promise. Rustlings makes each of those decisions visible with a compiler error.",functions:"A function signature is a contract, and the body must produce the promised value on every returning path. Many of these exercises are fixed by noticing a missing call, a wrong argument, or a tail expression that ended with a semicolon.",if:"An `if` in Rust is an expression. Both branches must produce the same type, and the chosen value can initialize a binding. The exercises move from conditional execution to conditional values.","primitive-types":"Scalars, tuples, and arrays make representation concrete. Tuple positions are reached with `.0`, arrays have a length in their type, and every index is checked at runtime. These exercises are small on purpose: the shape is the lesson.",vecs:"A vector owns a growable heap buffer. Growing it requires `mut`; reading it through a slice borrows the buffer without taking ownership. The two exercises contrast those permissions.","move-semantics":"Assignment and function calls move owning values unless the type is `Copy`. A borrow lets a helper read or mutate without taking responsibility. Rustlings walks through the same value from several ownership positions so the rule becomes physical.",structs:"A struct names a product of fields; an `impl` block attaches behavior. The receiver (`self`, `&self`, `&mut self`) states what the method does to the value, and derives supply only the traits the tests request.",enums:"An enum names alternatives, and each variant can carry its own data. A `match` must cover every alternative, which turns a forgotten case into a compile error instead of a late-night bug. These exercises build and consume small enum models.",strings:"`String` owns UTF-8 bytes; `&str` borrows a view of them. A function that only reads should usually accept `&str`, because a String, a literal, and a slice all coerce to it. The exercises make the owned/borrowed boundary visible.",modules:"A module is a namespace and a privacy boundary. `pub` exposes an item to the parent, and a path says where to find it. Rustlings shows how a small crate can hide its internals while leaving one intentional door open.",hashmaps:"A hash map answers \u201Cwhat is the value for this key?\u201D in expected constant time. The entry API lets you decide presence and mutation in one operation, which is why it appears in counting and grouping code. The exercises build those patterns by hand.",options:"`Option<T>` makes absence a value. `Some` carries a value; `None` is the honest answer when there is nothing. Matching, `if let`, and combinators each choose a different verb for handling it.","error-handling":"A `Result` carries success or a reason for failure. The `?` operator propagates with an automatic `From` conversion, while custom error types name the recovery paths a caller can distinguish. The final error exercises move from panics to typed failures.",generics:"A generic function is one implementation for a family of types. The bound says which operations the body may use, and the caller gets a concrete monomorphized version. Rustlings starts with a type parameter and ends with a generic operation.",traits:"A trait describes behavior independently of a concrete type. An implementation supplies the behavior, and a trait bound lets a function accept anything that satisfies it. The exercises include defining traits, implementing them, and using trait objects.",lifetimes:"A lifetime is a relationship between references, not a duration on a clock. Elision gives the common cases names for free; when two inputs could supply an output reference, you must say which one. The exercises make that relationship explicit.",tests:"A test is executable evidence. `assert_eq!` shows both values, a test module keeps helpers close to the code, and a failing test should fail for the reason you intended. Rustlings asks you to write and repair the evidence, not just the function.",iterators:"An iterator is a state machine that yields values. Adapters such as `map` and `filter` are lazy; a consumer such as `collect` or `sum` drives the machine. Once the chain clicks, manual index loops start to look like extra state to maintain.","smart-pointers":"`Box` owns a heap value, `Rc` shares ownership on one thread, and `RefCell` moves borrow checking to runtime. Each is an answer to a specific ownership problem, not a default. Rustlings uses them to build recursive and shared structures.",threads:"A spawned thread takes ownership of what it captures with `move`. Joining waits for it, and a channel transfers values between threads. The compiler checks the sharing rules before the program runs; the exercises make those rules tangible.",macros:"A declarative macro matches syntax and expands to ordinary Rust. It is useful when a function cannot express the call site, such as a variadic constructor or a custom assertion. The exercises range from fixing a macro to writing one.",clippy:"Clippy is a second reader: it looks for idioms that compile but communicate less clearly. These three files are shown as source because this reader does not invoke Clippy. Read each lint, make the smaller repair, and compare the intent.",conversions:"`From` is a total conversion and gives `Into` for free. `TryFrom` is fallible and makes the validation explicit. `as` is a bit-level request, not a checked conversion. The final section connects the error and trait ideas from the whole course.",quizzes:"The three upstream quizzes are integration tests in disguise. Each one combines variables, flow, collections, errors, and traits from the preceding sections. Treat them as a chance to read the whole file before changing a line."},A={intro:["What is the core Rustlings loop?",["Memorize every chapter first","Run, read the diagnostic, change one thing, run again","Copy the solution immediately","Only read the source"],1,"Rustlings is a practice loop: the compiler and tests give fast feedback, and you make one deliberate change at a time."],variables:["What is the difference between `mut` and shadowing?",["They are identical","`mut` changes one binding; shadowing creates a new binding","Shadowing requires a type annotation","`mut` only works for numbers"],1,"A mutable binding keeps its type and identity. Shadowing introduces a new binding that may even have a different type."],functions:["What does a semicolon after a function\u2019s final expression do?",["Returns the value","Makes the block produce `()`","Clones the value","Marks the function public"],1,"A trailing semicolon turns the expression into a statement, so the block returns unit."],if:["What must be true of the two branches of an `if` expression used as a value?",["They must print the same text","They must have the same type","They must both be empty","They must call a function"],1,"The result has one type, so both branches must produce a value of that type."],"primitive-types":["How do you access the second element of a tuple `pair`?",["pair[1]","pair.1","pair.get(1)","pair.second"],1,"Tuple fields are accessed with dot notation and a zero-based position; `pair.1` is the second field."],vecs:["Which method returns `Option<&T>` instead of panicking on an invalid index?",["values[index]","values.get(index)","values.pop()","values.first_mut()"],1,"`get` returns `Option`, which lets the caller handle a missing position without a panic."],"move-semantics":["What happens to a `String` after it is passed by value to a function?",["It is copied","It is moved and the caller cannot use it","It becomes a reference","It is leaked"],1,"A String owns a heap buffer; passing it by value transfers ownership, so the caller binding is invalid afterward."],structs:["Which receiver should a read-only method use?",["self","&self","&mut self","static self"],1,"`&self` borrows the value immutably, leaving the caller free to use it again after the call."],enums:["What does an exhaustive `match` guarantee?",["Every arm prints output","Every possible variant is handled","The enum is Copy","The match returns unit"],1,"The compiler rejects a match that leaves a variant unhandled, so adding a variant reveals every place that needs a decision."],strings:["Which parameter type accepts both a `String` and a string literal without taking ownership?",["String","&String","&str","Vec<u8>"],2,"A `&str` parameter accepts a borrowed String, a literal, and a slice; `&String` accepts only a String."],modules:["What does `pub` do on an item inside a module?",["Makes it visible outside that module boundary","Runs it at startup","Makes it mutable","Imports it automatically"],0,"Privacy is per module; `pub` opens the item to the parent path, while private items remain internal."],hashmaps:["Why is the entry API useful for counting?",["It sorts the keys","It lets presence and mutation share one lookup","It makes values Copy","It removes duplicates automatically"],1,"The entry API returns a handle for the key, so you can insert a default or update the existing value without a second lookup."],options:["What does `Option<T>` represent?",["A value that may be absent","An error message","A heap allocation","A thread handle"],0,"`Some(value)` carries a value and `None` represents absence; the caller must handle both."],"error-handling":["What conversion does the `?` operator apply to an error?",["`Into`/`From`","`Clone`","`Display`","`Eq`"],0,"`?` returns `Err(From::from(error))`, which is why the function\u2019s error type needs a matching `From` implementation."],generics:["What does a trait bound on a generic parameter allow?",["Any operation at all","Only operations the bound guarantees","Implicit casting","Runtime reflection"],1,"The bound is the set of capabilities the body may use; without it, the compiler assumes almost nothing."],traits:["What does an `impl Trait for Type` block provide?",["A new type","The trait\u2019s behavior for that type","A module path","A lifetime"],1,"The implementation supplies the method bodies that make the type satisfy the trait."],lifetimes:["What is a lifetime annotation really describing?",["A timer","A relationship between references","A heap allocation size","A thread\u2019s duration"],1,"Lifetimes tell the compiler how long references must remain valid relative to one another."],tests:["Which assertion shows both values when it fails?",["assert!(x)","assert_eq!(left, right)","panic!()","println!()"],1,"`assert_eq!` prints both sides on failure, making the mismatch much easier to diagnose."],iterators:["When does a lazy iterator adapter such as `map` actually run?",["Immediately on creation","When a consumer drives it","When the variable is dropped","At compile time"],1,"Adapters build a pipeline; a consumer such as `collect`, `sum`, or `for` pulls values through it."],"smart-pointers":["Which smart pointer provides shared ownership on a single thread?",["Box","Rc","Arc","Cow"],1,"`Rc<T>` keeps a reference count and shares ownership; `Arc` is the thread-safe counterpart."],threads:["Why does a thread closure often need `move`?",["To make it faster","To take ownership of captured values instead of borrowing them","To make the thread async","To join automatically"],1,"A spawned thread may outlive the enclosing scope, so it cannot borrow short-lived locals; `move` transfers the captures."],macros:["What is `macro_rules!` used for?",["Defining a declarative macro by matching syntax","Declaring a new crate","Running a test","Defining a lifetime"],0,"`macro_rules!` matches token patterns and expands them into Rust code at compile time."],clippy:["Which is the idiomatic replacement for `text.len() > 0` on a string slice?",["`text.length() != 0`","`!text.is_empty()`",'`text != ""`',"`text.count() > 0`"],1,"`is_empty` states the intent directly and avoids a comparison against a derived length."],conversions:["Which trait should a fallible conversion implement?",["From","Into","TryFrom","AsRef"],2,"`TryFrom` returns a `Result`, which makes the failure case part of the type. `From` is for total conversions."],quizzes:["What is the best first move on a quiz that does not compile?",["Rewrite the whole file","Read the first error and identify the smallest broken promise","Delete the tests","Add `unwrap` everywhere"],1,"Quizzes combine ideas, but the compiler still reports one root cause first. Fix that before chasing later errors."]},P=["rlb-greet","rlb-clamp","rlb-running-total","rlb-longest-word","rlb-shape-area","rlb-parse-port","rlb-normalize","rlb-word-count","rlb-safe-divide","rlb-top-k","rlb-parallel-sum","rlb-capstone-report"],x=S.map((n,r)=>{let s=n.exercises.length,c=n.exercises.filter(l=>l.kind!=="source"),o=[e(`This is the complete **${n.title}** section of the official Rustlings 6.5.0 course, represented in the Codefield editor. ${n.blurb}`),u("How this port works","Every runnable lab keeps the upstream starter file and adds a small harness that runs its original tests (or its original `main`) and prints a success marker. Fix the starter until the marker appears. The upstream hint is available in the nudge panel, and the reference solution is hidden until you ask for it. Three Clippy exercises are shown as source because this reader does not invoke Clippy.","note"),e(U[n.id]||n.blurb),e(`This section contains ${s} exercise${s===1?"":"s"}: ${n.exercises.map(l=>"`"+l.name+"`").join(", ")}. Work in order. When a file fails to compile, read only the first error before editing; most later errors are consequences of the first unresolved type or ownership fact.`)];for(let l of c){let N=l.kind==="test"?`The harness runs ${l.tests} upstream test${l.tests===1?"":"s"}.`:"The harness runs the upstream `main` and prints a success marker when it returns.";o.push(i(`Exercise \xB7 ${l.name}`,l.name==="intro1"?"Run the completed welcome program. Upstream asks you to press `n` to continue; here the harness observes the same successful path. No edit is required.":`Repair the official \`${l.file}\` starter. ${N} The starter already contains the harness, so edit the program logic, not the harness.`,l.starter,E,l.name==="intro1"?["Run it once. The first exercise is a welcome, not a puzzle.","The next exercise contains the first real compiler error."]:[...T(l.hint),"Run the starter once and read the first diagnostic; change one thing at a time."],l.solution,l.name==="intro1"?"You have completed the upstream welcome exercise. The loop starts with running, not editing.":`You repaired upstream ${l.name}. Say which rule the compiler or test was enforcing before moving on.`,{match:"contains"}))}if(n.id==="clippy"){for(let l of n.exercises)o.push(t(l.starter,`Upstream ${l.name}.rs. This file compiles; the lint is a readability suggestion, so the reader does not run Clippy.`,{runnable:!1,label:"Upstream source"}),t(l.solution,`The idiomatic repair for ${l.name}: use the standard library method that states the intent.`,{runnable:!1,label:"Reference"}));o.push(u("Why these are source-only","Clippy is a separate tool (`cargo clippy`), not the Rust compiler that powers this editor. The port keeps the exact files and their solutions visible, but it does not claim to run a lint it cannot observe. The checkpoint below is still runnable so the section has a hands-on finish.","warn"))}let[g,y,v,M]=A[n.id]||A.intro;o.push(a(g,y,v,M),h(`Without looking back, name one exercise in ${n.title.toLowerCase()} that produced a compiler error. State the error code or message, the smallest fix, and the rule it taught.`,"A strong answer names a specific exercise, quotes the first diagnostic, and connects it to a rule: a moved value, a missing type, a non-exhaustive match, a borrow conflict, or a failed conversion. The exact words matter less than the causal chain.","Pick the exercise that took the longest. Reconstruct the first error before rereading the file."),p(["Run one starter before editing and read the first diagnostic aloud.","Write the smallest change that could fix it; run again before making a second change.","Explain the rule in one sentence without naming the exercise.","Come back tomorrow and re-solve the final exercise from a blank starter."],"Rustlings practice loop"));let k;if(n.id==="clippy")k=m('Write `is_blank(text: &str) -> bool`, return true for whitespace-only text, and print `true` for the input "   ".',`fn is_blank(text: &str) -> bool {
    text.len() > 0
}

fn main() {
    println!("{}", is_blank("   "));
}`,"true",["Trim the text before testing whether it is empty.","A string of spaces is not empty by length, but it is blank."],`fn is_blank(text: &str) -> bool {
    text.trim().is_empty()
}

fn main() {
    println!("{}", is_blank("   "));
}`);else{let l=c[c.length-1];k=O(`Re-solve the final ${n.title} exercise, \`${l.name}\`, from memory. The checkpoint uses the same upstream harness.`,l.starter,E,[...T(l.hint),"If you are stuck, name the first line that cannot type-check before changing it."],l.solution)}return{id:`rlo-${String(r).padStart(2,"0")}-${n.id}`,title:`Rustlings \xB7 ${n.title}`,summary:`The official Rustlings 6.5.0 ${n.title.toLowerCase()} section, ported exercise by exercise into the editor. ${s} upstream exercise${s===1?"":"s"}, a topic briefing, one retention card, and a replay checkpoint.`,level:"beginner",minutes:5+s*4,language:"rust",tags:["Rust","Rustlings",n.title],objectives:[`Make every ${n.title.toLowerCase()} exercise in the official Rustlings set compile and pass.`,"Read the first compiler diagnostic and make the smallest change that resolves it.","Explain the ownership, type, or API rule each exercise is testing."],sections:o,checkpoint:k,problem:P[r%P.length]}});var L=[b({language:"rust",id:"rlb-greet",title:"A greeting with a contract",statement:'Return a greeting in the form "Hello, NAME!" after trimming surrounding whitespace from NAME. An empty name becomes "friend".',difficulty:"Easy",functionName:"greet",params:[{name:"name",type:"string"}],returns:{type:"string"},tags:["Rust","Strings","Functions"],examples:[{input:'name = "Ada"',output:'"Hello, Ada!"'},{input:'name = "  "',output:'"Hello, friend!"'}],constraints:["0 <= name.length <= 200"],hints:["Trim first, then test whether the result is empty.","format! can interpolate a trimmed &str."],explanation:"The function owns a String parameter but only reads it. Trimming returns a slice; format! builds the owned result.",starter:String.raw`impl Solution {
    pub fn greet(name: String) -> String {
        todo!()
    }
}`,solution:String.raw`impl Solution {
    pub fn greet(name: String) -> String {
        let name = name.trim();
        if name.is_empty() {
            String::from("Hello, friend!")
        } else {
            format!("Hello, {name}!")
        }
    }
}`,tests:[{args:["Ada"],expected:"Hello, Ada!"},{args:["  Rust  "],expected:"Hello, Rust!"},{args:[""],expected:"Hello, friend!"},{args:["   "],expected:"Hello, friend!"}]}),b({language:"rust",id:"rlb-clamp",title:"Clamp a score",statement:"Return value clamped into the inclusive range [min, max]. You may assume min <= max.",difficulty:"Easy",functionName:"clampScore",params:[{name:"value",type:"integer"},{name:"min",type:"integer"},{name:"max",type:"integer"}],returns:{type:"integer"},tags:["Rust","Control flow","i32"],examples:[{input:"value = 12, min = 0, max = 10",output:"10"},{input:"value = -3, min = 0, max = 10",output:"0"}],constraints:["min <= max","All values fit in i32."],hints:["Compare against max first, then min.","i32 has max and min methods, but explicit branches are clearer for a first pass."],explanation:"Clamping is an order-sensitive operation: apply the upper bound and the lower bound, and the result is unchanged when the value already fits.",starter:String.raw`impl Solution {
    pub fn clamp_score(value: i32, min: i32, max: i32) -> i32 {
        todo!()
    }
}`,solution:String.raw`impl Solution {
    pub fn clamp_score(value: i32, min: i32, max: i32) -> i32 {
        value.max(min).min(max)
    }
}`,tests:[{args:[12,0,10],expected:10},{args:[-3,0,10],expected:0},{args:[5,0,10],expected:5},{args:[10,10,10],expected:10}]}),b({language:"rust",id:"rlb-running-total",title:"A running total",statement:"Return a new vector where each position contains the sum of the input values up to and including that position. Return an empty vector for empty input.",difficulty:"Easy",functionName:"runningTotal",params:[{name:"values",type:"integer[]"}],returns:{type:"integer[]"},tags:["Rust","Vectors","Loops","Mutation"],examples:[{input:"values = [1, 2, 3]",output:"[1, 3, 6]"},{input:"values = []",output:"[]"}],constraints:["0 <= values.length <= 10000","Each partial sum fits in i32."],hints:["Create a mutable Vec with the same capacity as values.","Keep one mutable total and push it after each addition."],explanation:"A single pass with one accumulator is O(n) time. Reserving capacity avoids repeated reallocations without changing the result.",starter:String.raw`impl Solution {
    pub fn running_total(values: Vec<i32>) -> Vec<i32> {
        todo!()
    }
}`,solution:String.raw`impl Solution {
    pub fn running_total(values: Vec<i32>) -> Vec<i32> {
        let mut total = 0;
        let mut output = Vec::with_capacity(values.len());
        for value in values {
            total += value;
            output.push(total);
        }
        output
    }
}`,tests:[{args:[[1,2,3]],expected:[1,3,6]},{args:[[]],expected:[]},{args:[[5]],expected:[5]},{args:[[-1,1,-1]],expected:[-1,0,-1]}]}),b({language:"rust",id:"rlb-longest-word",title:"The longest word",statement:"Return the longest whitespace-separated word in the text. If several words tie, return the first one. Return an empty string when there are no words.",difficulty:"Easy",functionName:"longestWord",params:[{name:"text",type:"string"}],returns:{type:"string"},tags:["Rust","Strings","Iterators","Borrowing"],examples:[{input:'text = "the quick brown fox"',output:'"quick"'},{input:'text = "a bb cc"',output:'"bb"'}],constraints:["0 <= text.length <= 10000","Words are separated by whitespace.","Compare by byte length."],hints:["split_whitespace gives you borrowed words.","Keep the current winner as a &str; do not clone every word."],explanation:"The winner is a slice of the input, so borrowing it avoids allocation. Ties keep the earlier word because the replacement is strictly longer.",starter:String.raw`impl Solution {
    pub fn longest_word(text: String) -> String {
        todo!()
    }
}`,solution:String.raw`impl Solution {
    pub fn longest_word(text: String) -> String {
        let mut best = "";
        for word in text.split_whitespace() {
            if word.len() > best.len() {
                best = word;
            }
        }
        best.to_string()
    }
}`,tests:[{args:["the quick brown fox"],expected:"quick"},{args:["a bb cc"],expected:"bb"},{args:["   "],expected:""},{args:["rust"],expected:"rust"}]}),b({language:"rust",id:"rlb-word-count",title:"Count words in order",statement:'Count whitespace-separated words, ignoring case. Return entries formatted "word:count" sorted by word in ascending order.',difficulty:"Medium",functionName:"wordCounts",params:[{name:"text",type:"string"}],returns:{type:"string[]"},tags:["Rust","HashMap","BTreeMap","Strings"],examples:[{input:'text = "Rust rust Go"',output:'["go:1", "rust:2"]'},{input:'text = ""',output:"[]"}],constraints:["0 <= text.length <= 10000","Words contain no whitespace."],hints:["Use a BTreeMap so iteration is already sorted.","to_lowercase creates an owned key for the map.","format! each key/value pair into the required string."],explanation:"The map owns its keys because the lowercase form may allocate. A BTreeMap trades the average-case speed of a HashMap for deterministic ordered output without a separate sort.",starter:String.raw`impl Solution {
    pub fn word_counts(text: String) -> Vec<String> {
        todo!()
    }
}`,solution:String.raw`impl Solution {
    pub fn word_counts(text: String) -> Vec<String> {
        let mut counts = std::collections::BTreeMap::new();
        for word in text.split_whitespace() {
            *counts.entry(word.to_lowercase()).or_insert(0) += 1;
        }
        counts.into_iter().map(|(word, count)| format!("{word}:{count}")).collect()
    }
}`,tests:[{args:["Rust rust Go"],expected:["go:1","rust:2"]},{args:[""],expected:[]},{args:["b a b"],expected:["a:1","b:2"]}]}),b({language:"rust",id:"rlb-parse-port",title:"Validate a port",statement:"Parse text as an integer. Return the port when it is in the inclusive range 1..=65535; otherwise return -1. Return -1 when parsing fails.",difficulty:"Easy",functionName:"parsePort",params:[{name:"text",type:"string"}],returns:{type:"integer"},tags:["Rust","Result","Option","Parsing"],examples:[{input:'text = "8080"',output:"8080"},{input:'text = "70000"',output:"-1"}],constraints:["0 <= text.length <= 20","The port range is 1 through 65535 inclusive."],hints:["parse::<u32>() returns a Result.","Use .ok()? to turn a parse failure into None, then validate the range.","Return i32 at the boundary with an explicit invalid sentinel."],explanation:"Parsing and validation are separate steps: the parser proves the text is a number, and the range check proves the number is a legal port. Returning an Option internally makes the invalid path explicit.",starter:String.raw`impl Solution {
    pub fn parse_port(text: String) -> i32 {
        todo!()
    }
}`,solution:String.raw`impl Solution {
    pub fn parse_port(text: String) -> i32 {
        let port = text.trim().parse::<u32>().ok();
        match port {
            Some(value) if (1..=65535).contains(&value) => value as i32,
            _ => -1,
        }
    }
}`,tests:[{args:["8080"],expected:8080},{args:["70000"],expected:-1},{args:["0"],expected:-1},{args:["nope"],expected:-1},{args:[" 443 "],expected:443}]}),b({language:"rust",id:"rlb-safe-divide",title:"Errors as data",statement:'Return an encoded Result: "Ok(<quotient>)" when right is nonzero, or "Err(division by zero)" otherwise. Implement checked_divide with a real Result and format its two variants at the boundary.',difficulty:"Easy",functionName:"safeDivide",params:[{name:"left",type:"integer"},{name:"right",type:"integer"}],returns:{type:"string"},tags:["Rust","Result","Errors","Control flow"],examples:[{input:"left = 7, right = 2",output:'"Ok(3)"'},{input:"left = 7, right = 0",output:'"Err(division by zero)"'}],constraints:["left and right fit in i32.","Integer division truncates toward zero."],hints:["checked_divide returns Result<i32, String>.","A guard before dividing keeps the panic unreachable.","Match the Result to format Ok(value) or Err(message)."],explanation:"The helper returns a real Result, so the failure is part of its signature instead of a sentinel. The judged boundary formats that Result as a string because the harness compares JSON values, but the implementation still has to construct and match both variants.",starter:String.raw`impl Solution {
    fn checked_divide(left: i32, right: i32) -> Result<i32, String> {
        todo!()
    }

    pub fn safe_divide(left: i32, right: i32) -> String {
        todo!()
    }
}`,solution:String.raw`impl Solution {
    fn checked_divide(left: i32, right: i32) -> Result<i32, String> {
        if right == 0 {
            Err("division by zero".to_string())
        } else {
            Ok(left / right)
        }
    }

    pub fn safe_divide(left: i32, right: i32) -> String {
        match Self::checked_divide(left, right) {
            Ok(value) => format!("Ok({value})"),
            Err(error) => format!("Err({error})"),
        }
    }
}`,tests:[{args:[7,2],expected:"Ok(3)"},{args:[7,0],expected:"Err(division by zero)"},{args:[-7,2],expected:"Ok(-3)"},{args:[0,5],expected:"Ok(0)"}]}),b({language:"rust",id:"rlb-shape-area",title:"A shape registry",statement:'Each shape is "circle R", "rect W H", or "square S". Return the total area using 3 * R * R, W * H, and S * S. Ignore malformed entries and unknown kinds.',difficulty:"Medium",functionName:"shapeArea",params:[{name:"shapes",type:"string[]"}],returns:{type:"integer"},tags:["Rust","Enums","Parsing","Methods"],examples:[{input:'shapes = ["circle 2", "rect 3 4", "square 5"]',output:"49"},{input:'shapes = ["triangle 3 4"]',output:"0"}],constraints:["0 <= shapes.length <= 10000","Dimensions are non-negative integers that fit in i32."],hints:["Parse every entry into an enum before computing anything.","split_whitespace plus next() and parse() gives each field.","A malformed entry should return None, not a zero shape."],explanation:"Parsing at the boundary into an enum removes repeated string matching from the area calculation. Each temporary parse failure becomes a skipped entry rather than a panic.",starter:String.raw`impl Solution {
    pub fn shape_area(shapes: Vec<String>) -> i32 {
        todo!()
    }
}`,solution:String.raw`enum Shape {
    Circle(i32),
    Rect(i32, i32),
    Square(i32),
}

impl Shape {
    fn parse(text: &str) -> Option<Self> {
        let mut parts = text.split_whitespace();
        let kind = parts.next()?;
        let shape = match kind {
            "circle" => Self::Circle(parts.next()?.parse().ok()?),
            "rect" => Self::Rect(parts.next()?.parse().ok()?, parts.next()?.parse().ok()?),
            "square" => Self::Square(parts.next()?.parse().ok()?),
            _ => return None,
        };
        if parts.next().is_some() {
            return None;
        }
        Some(shape)
    }

    fn area(&self) -> i32 {
        match self {
            Self::Circle(radius) => 3 * radius * radius,
            Self::Rect(width, height) => width * height,
            Self::Square(side) => side * side,
        }
    }
}

impl Solution {
    pub fn shape_area(shapes: Vec<String>) -> i32 {
        shapes.iter()
            .filter_map(|shape| Shape::parse(shape))
            .map(|shape| shape.area())
            .sum()
    }
}`,tests:[{args:[["circle 2","rect 3 4","square 5"]],expected:49},{args:[["triangle 3 4"]],expected:0},{args:[[]],expected:0},{args:[["rect 2 3","rect 4 5"]],expected:26},{args:[["circle 2 junk","rect 3 4 extra","square 4 9"]],expected:0}]}),b({language:"rust",id:"rlb-top-k",title:"Generic top-k",statement:"Implement top_k_generic<T: Ord + Clone>(values: &[T], k: i32), then wrap it for Vec<i32>. Return the k largest values in descending order, including duplicates. For k <= 0 return empty; if k exceeds the length return all values.",difficulty:"Medium",functionName:"topK",params:[{name:"values",type:"integer[]"},{name:"k",type:"integer"}],returns:{type:"integer[]"},tags:["Rust","Generics","Trait bounds","Sorting"],examples:[{input:"values = [3, 1, 4, 1, 5], k = 3",output:"[5, 4, 3]"},{input:"values = [2, 2], k = 5",output:"[2, 2]"}],constraints:["0 <= values.length <= 10000","values[i] fits in i32."],hints:["The helper needs T: Ord + Clone; the wrapper passes &[i32].","Sort a cloned Vec in descending order, then truncate.","Compare k against the length before taking a slice."],explanation:"The generic helper is the reusable part: Ord supplies the comparison and Clone supplies the owned copy. The public wrapper only adapts the judged i32 boundary, so the same code shape would work for strings or custom types that implement those bounds.",starter:String.raw`impl Solution {
    fn top_k_generic<T: Ord + Clone>(values: &[T], k: i32) -> Vec<T> {
        todo!()
    }

    pub fn top_k(values: Vec<i32>, k: i32) -> Vec<i32> {
        todo!()
    }
}`,solution:String.raw`impl Solution {
    fn top_k_generic<T: Ord + Clone>(values: &[T], k: i32) -> Vec<T> {
        if k <= 0 {
            return Vec::new();
        }
        let mut sorted = values.to_vec();
        sorted.sort_unstable_by(|left, right| right.cmp(left));
        sorted.truncate(k as usize);
        sorted
    }

    pub fn top_k(values: Vec<i32>, k: i32) -> Vec<i32> {
        Self::top_k_generic(&values, k)
    }
}`,tests:[{args:[[3,1,4,1,5],3],expected:[5,4,3]},{args:[[2,2],5],expected:[2,2]},{args:[[1,2,3],0],expected:[]},{args:[[1,2,3],-2],expected:[]}]}),b({language:"rust",id:"rlb-normalize",title:"Normalize a slug",statement:"Trim the text, lowercase it, replace every run of whitespace with one hyphen, and keep only ASCII letters, digits, and hyphens. Remove leading and trailing hyphens.",difficulty:"Medium",functionName:"normalize",params:[{name:"text",type:"string"}],returns:{type:"string"},tags:["Rust","Strings","Iterators","Text"],examples:[{input:'text = "  Hello, Rust World!  "',output:'"hello-rust-world"'},{input:'text = "---"',output:'""'}],constraints:["0 <= text.length <= 10000"],hints:["Convert to lowercase first so filtering is predictable.","Build the output by hand: track whether the last emitted character was a hyphen.","Only emit a hyphen when the output already has content."],explanation:"The filter runs after lowercasing, and the hyphen guard prevents runs from becoming multiple separators. Trimming the final string removes both boundaries without a second regex pass.",starter:String.raw`impl Solution {
    pub fn normalize(text: String) -> String {
        todo!()
    }
}`,solution:String.raw`impl Solution {
    pub fn normalize(text: String) -> String {
        let mut output = String::new();
        let mut pending_hyphen = false;
        for character in text.trim().to_lowercase().chars() {
            if character.is_ascii_alphanumeric() {
                if pending_hyphen && !output.is_empty() {
                    output.push('-');
                }
                pending_hyphen = false;
                output.push(character);
            } else if character == '-' || character.is_whitespace() {
                pending_hyphen = true;
            }
        }
        output
    }
}`,tests:[{args:["  Hello, Rust World!  "],expected:"hello-rust-world"},{args:["---"],expected:""},{args:["Rust   ~~~~  OS"],expected:"rust-os"},{args:[""],expected:""}]}),b({language:"rust",id:"rlb-parallel-sum",title:"Sum in parallel",statement:"Return the sum of the values using at least two worker threads. The result must be independent of completion order.",difficulty:"Medium",functionName:"parallelSum",params:[{name:"values",type:"integer[]"}],returns:{type:"integer"},tags:["Rust","Threads","Channels","Ownership"],examples:[{input:"values = [1, 2, 3, 4]",output:"10"},{input:"values = []",output:"0"}],constraints:["0 <= values.length <= 10000","The total fits in i32."],hints:["Split the vector into chunks and give each chunk to a thread.","Move the chunk into the worker closure; the vector is consumed.","Join every handle and add the partial sums on the main thread."],explanation:"Each worker owns its chunk, so no shared mutable state is needed. Joining the handles establishes a happens-before edge before the main thread reads the totals.",starter:String.raw`impl Solution {
    pub fn parallel_sum(values: Vec<i32>) -> i32 {
        todo!()
    }
}`,solution:String.raw`use std::thread;

impl Solution {
    pub fn parallel_sum(values: Vec<i32>) -> i32 {
        if values.is_empty() {
            return 0;
        }
        let chunk_size = (values.len() + 1) / 2;
        let mut chunks = values.chunks(chunk_size).map(|chunk| chunk.to_vec());
        let first = chunks.next().unwrap_or_default();
        let second = chunks.next().unwrap_or_default();
        let a = thread::spawn(move || first.iter().sum::<i32>());
        let b = thread::spawn(move || second.iter().sum::<i32>());
        a.join().unwrap_or(0) + b.join().unwrap_or(0)
    }
}`,tests:[{args:[[1,2,3,4]],expected:10},{args:[[]],expected:0},{args:[[7]],expected:7},{args:[[-1,1,-2,2]],expected:0}]}),b({language:"rust",id:"rlb-capstone-report",title:"The capstone report",statement:'Each line is "name:amount"; skip malformed lines. Sum amounts per name and return "name=total" entries sorted by name, joined by semicolons. Return an empty string when nothing valid remains.',difficulty:"Hard",functionName:"report",params:[{name:"lines",type:"string[]"}],returns:{type:"string"},tags:["Rust","HashMap","Result","Capstone"],examples:[{input:'lines = ["ada:2", "rust:3", "ada:5"]',output:'"ada=7;rust=3"'},{input:'lines = ["bad", "x:nope"]',output:'""'}],constraints:["0 <= lines.length <= 10000","Amounts fit in i32."],hints:["Split once with split_once(':') so a name may contain other characters.","Parse the amount and use the entry API to accumulate.","A BTreeMap makes the final order automatic."],explanation:"This is the whole course in miniature: parse a boundary, represent absence with Option, own map keys, accumulate through the entry API, and format a deterministic result.",starter:String.raw`impl Solution {
    pub fn report(lines: Vec<String>) -> String {
        todo!()
    }
}`,solution:String.raw`impl Solution {
    pub fn report(lines: Vec<String>) -> String {
        let mut totals = std::collections::BTreeMap::new();
        for line in lines {
            let Some((name, amount)) = line.split_once(':') else { continue };
            let Ok(amount) = amount.parse::<i32>() else { continue };
            *totals.entry(name.to_string()).or_insert(0) += amount;
        }
        totals.into_iter()
            .map(|(name, total)| format!("{name}={total}"))
            .collect::<Vec<_>>()
            .join(";")
    }
}`,tests:[{args:[["ada:2","rust:3","ada:5"]],expected:"ada=7;rust=3"},{args:[["bad","x:nope"]],expected:""},{args:[[]],expected:""},{args:[["b:1","a:2","b:3"]],expected:"a=2;b=4"}]}),b({language:"rust",id:"rlb-first-word",title:"A borrowed first word",statement:"Implement first_word_ref<'a>(text: &'a str) -> &'a str, then wrap it for an owned String. Return the first whitespace-separated word, or an empty borrow when there is none.",difficulty:"Easy",functionName:"firstWord",params:[{name:"text",type:"string"}],returns:{type:"string"},tags:["Rust","Lifetimes","Strings","Iterators"],examples:[{input:'text = "  ownership borrows  "',output:'"ownership"'},{input:'text = "   "',output:'""'}],constraints:["0 <= text.length <= 10000"],hints:["`split_whitespace` already ignores leading and trailing gaps.","The returned &str must live no longer than &'a str; name that relationship once.",'`unwrap_or("")` states the empty case.'],explanation:"The helper returns a slice borrowed from its input, so the lifetime parameter says the result cannot outlive the text. The public wrapper returns String only because the judged boundary owns its JSON output; the lifetime relationship is still exercised in the helper.",starter:String.raw`impl Solution {
    fn first_word_ref<'a>(text: &'a str) -> &'a str {
        todo!()
    }

    pub fn first_word(text: String) -> String {
        todo!()
    }
}`,solution:String.raw`impl Solution {
    fn first_word_ref<'a>(text: &'a str) -> &'a str {
        text.split_whitespace()
            .next()
            .unwrap_or("")
    }

    pub fn first_word(text: String) -> String {
        Self::first_word_ref(&text).to_string()
    }
}`,tests:[{args:["  ownership borrows  "],expected:"ownership"},{args:["   "],expected:""},{args:["one"],expected:"one"},{args:[`  first
second`],expected:"first"}]}),b({language:"rust",id:"rlb-test-median",title:"Test-first median",statement:"Return the median of a non-empty slice. Sort a copy; for an even length choose the lower of the two middle values. The starter includes model tests for the odd and even-length contract; the judge supplies independent cases, so use those tests as a model when you add your own in the lab.",difficulty:"Medium",functionName:"median",params:[{name:"values",type:"integer[]"}],returns:{type:"integer"},tags:["Rust","Tests","Sorting","Slices"],examples:[{input:"values = [7, 1, 5]",output:"5"},{input:"values = [4, 1, 9, 2]",output:"2"}],constraints:["1 <= values.length <= 10000","values[i] fits in i32."],hints:["Sort a clone so the caller keeps its order.","The lower middle index is (length - 1) / 2.","Test one odd length, one even length, duplicates, and the smallest input."],explanation:"The implementation is short; the exercise is the contract. Even-length medians have two defensible answers, so the tests must choose one. Sorting a copy also preserves the caller\u2019s slice, which is cheaper to reason about than an in-place API here. The included `#[cfg(test)]` module is a model of the contract, not a claim that this button runs cargo test; the judge\u2019s independent cases are what the Check path observes.",starter:String.raw`impl Solution {
    pub fn median(values: Vec<i32>) -> i32 {
        todo!()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn odd_length() {
        assert_eq!(Solution::median(vec![7, 1, 5]), 5);
    }

    #[test]
    fn even_length_uses_lower_middle() {
        assert_eq!(Solution::median(vec![4, 1, 9, 2]), 2);
    }
}`,solution:String.raw`impl Solution {
    pub fn median(values: Vec<i32>) -> i32 {
        let mut sorted = values;
        sorted.sort_unstable();
        sorted[(sorted.len() - 1) / 2]
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn odd_length() {
        assert_eq!(Solution::median(vec![7, 1, 5]), 5);
    }

    #[test]
    fn even_length_uses_lower_middle() {
        assert_eq!(Solution::median(vec![4, 1, 9, 2]), 2);
    }

    #[test]
    fn duplicates_and_single() {
        assert_eq!(Solution::median(vec![3, 3, 3]), 3);
        assert_eq!(Solution::median(vec![-4]), -4);
    }
}`,tests:[{args:[[7,1,5]],expected:5},{args:[[4,1,9,2]],expected:2},{args:[[3,3,3]],expected:3},{args:[[-4]],expected:-4}]}),b({language:"rust",id:"rlb-even-squares",title:"Even squares pipeline",statement:"Return the squares of the even values, preserving input order. Build the result with an iterator pipeline; do not mutate a vector in a loop.",difficulty:"Easy",functionName:"evenSquares",params:[{name:"values",type:"integer[]"}],returns:{type:"integer[]"},tags:["Rust","Iterators","map","filter"],examples:[{input:"values = [1, 2, 3, 4]",output:"[4, 16]"},{input:"values = [-2, 0, 5]",output:"[4, 0]"}],constraints:["0 <= values.length <= 10000","Squared values fit in i32."],hints:["Chain filter and map, then collect.","The closure receives &i32 when iterating a slice; dereference before squaring.","Keep the input order: no sort is needed."],explanation:"The pipeline separates three decisions: which values qualify, what each becomes, and how the results are collected. That is easier to test and change than one loop that mixes the filter, the transform, and the output buffer.",starter:String.raw`impl Solution {
    pub fn even_squares(values: Vec<i32>) -> Vec<i32> {
        todo!()
    }
}`,solution:String.raw`impl Solution {
    pub fn even_squares(values: Vec<i32>) -> Vec<i32> {
        values.iter()
            .filter(|value| *value % 2 == 0)
            .map(|value| value * value)
            .collect()
    }
}`,tests:[{args:[[1,2,3,4]],expected:[4,16]},{args:[[-2,0,5]],expected:[4,0]},{args:[[]],expected:[]},{args:[[2,4,6]],expected:[4,16,36]}]}),b({language:"rust",id:"rlb-shared-total",title:"A shared running total",statement:"Accumulate the values into a single counter shared through Rc<RefCell<i32>>. Return the final total; refactor the borrow, not the result.",difficulty:"Medium",functionName:"sharedTotal",params:[{name:"values",type:"integer[]"}],returns:{type:"integer"},tags:["Rust","Rc","RefCell","Interior mutability"],examples:[{input:"values = [1, 2, 3]",output:"6"},{input:"values = []",output:"0"}],constraints:["0 <= values.length <= 10000","The total fits in i32."],hints:["Create Rc<RefCell<i32>> and clone the Rc for each helper.","Borrow mutably only for the moment of the addition.","Drop the borrow before the next iteration; a held borrow across a call is a common panic."],explanation:"Rc shares ownership and RefCell moves the borrow check to runtime. That combination is useful for a small graph of owners that need to update one value, but it is not a thread-safe substitute for Arc<Mutex<_>>. The borrow should be as short as possible.",starter:String.raw`use std::cell::RefCell;
use std::rc::Rc;

impl Solution {
    pub fn shared_total(values: Vec<i32>) -> i32 {
        todo!()
    }
}`,solution:String.raw`use std::cell::RefCell;
use std::rc::Rc;

impl Solution {
    pub fn shared_total(values: Vec<i32>) -> i32 {
        let total = Rc::new(RefCell::new(0));
        for value in values {
            let mirror = Rc::clone(&total);
            *mirror.borrow_mut() += value;
        }
        let result = *total.borrow();
        result
    }
}`,tests:[{args:[[1,2,3]],expected:6},{args:[[]],expected:0},{args:[[-5,5]],expected:0},{args:[[10]],expected:10}]})];var R=[...D,...q],B=[...R,...x];if(R.length!==16)throw new Error(`Rustlings Rebuilt needs 16 missions, found ${R.length}.`);if(x.length!==25)throw new Error(`The Rustlings port needs 25 topics, found ${x.length}.`);if(S.reduce((n,r)=>n+r.exercises.length,0)!==94)throw new Error("The Rustlings port must account for all 94 upstream exercises.");var ae=I({id:"rustlings-paths",title:"Rustlings, rebuilt and preserved",description:"Two ways to learn Rust from the same exercise tradition: Rustlings Rebuilt, a 16-mission modern course with 32 concept labs, compiler-error studies, retrieval practice, checkpoints and graded problems; and the complete official Rustlings 6.5.0 port, with all 94 exercises represented in Learn, 91 runnable editor labs and 3 Clippy files shown as source. A dedicated comparison marks what the modern path adds.",problems:L,tutorials:B,paths:[{id:"rustlings-rebuilt",title:"Rustlings Rebuilt",summary:"The modern take: 16 missions, 32 runnable labs, a compiler-error study and retrieval card in every mission, and a graded problem that applies the mission\u2019s mechanics on a fresh surface (the judge checks observable behavior). It covers variables through threads, macros, smart pointers, and a capstone without treating any topic as a one-line exercise.",language:"rust",level:"beginner",catalog:!0,capstone:"Finish with a compiler-guided report tool: parse lines, reject malformed input, aggregate with maps, order the output, and prove the behavior with tests. The capstone is a composition of the whole path, not a new syntax lesson.",stages:[{title:"Stage 1 \xB7 Fluency with the compiler",summary:"Bindings, functions, control flow, types, vectors, ownership, and borrowing. Four missions that turn diagnostics into a feedback loop.",goal:"Read a first diagnostic, make a small repair, and explain the type or ownership rule behind it.",tutorials:["rlm-01-first-contact","rlm-02-functions-flow","rlm-03-types-vectors","rlm-04-ownership"],problems:["rlb-greet","rlb-clamp","rlb-running-total","rlb-longest-word"]},{title:"Stage 2 \xB7 Shape the data",summary:"Structs, enums, Option, strings, modules, and hash maps. Learn to model a domain before choosing the algorithm.",goal:"Represent alternatives and absence explicitly, keep APIs small, and choose the collection that fits the question.",tutorials:["rlm-05-structs","rlm-06-enums-options","rlm-07-strings-modules","rlm-08-hashmaps"],problems:["rlb-shape-area","rlb-parse-port","rlb-normalize","rlb-word-count"]},{title:"Stage 3 \xB7 Failure and abstraction",summary:"Results, conversions, generics, traits, and lifetimes. Make failure part of the contract and abstraction part of the design.",goal:"Propagate a typed error, write one implementation for a family of types, and explain a borrowed return value.",tutorials:["rlm-09-errors-conversions","rlm-10-generics-traits","rlm-11-lifetimes"],problems:["rlb-safe-divide","rlb-top-k","rlb-first-word"]},{title:"Stage 4 \xB7 Proof, systems, and shipping",summary:"Tests, Clippy habits, iterators, smart pointers, threads, macros, and the capstone. Move from code that compiles to code that can be trusted.",goal:"Prove behavior with tests, use a pipeline instead of manual state, and compose the whole path into a small tool.",tutorials:["rlm-12-tests-clippy","rlm-13-iterators","rlm-14-smart-pointers","rlm-15-threads-macros","rlm-16-capstone"],problems:["rlb-test-median","rlb-even-squares","rlb-shared-total","rlb-parallel-sum","rlb-capstone-report"]}]},{id:"rustlings-original",title:"Rustlings 6.5.0 \xB7 the official port",summary:"The official Rustlings course, preserved: 25 topics, 94 upstream exercises, original hints, and a runnable editor lab for every test-based or program-based exercise. Three Clippy files are shown as source because this reader does not invoke Clippy.",language:"rust",level:"beginner",catalog:!1,capstone:"The three upstream quizzes are the original capstone. Re-solve them after the modern path and compare how much of the code you can now explain before changing it.",stages:[{title:"Stage 1 \xB7 Foundations",summary:"Intro, variables, functions, if, primitive types, and vectors. The original 24 exercises that establish the loop.",tutorials:["rlo-00-intro","rlo-01-variables","rlo-02-functions","rlo-03-if","rlo-04-primitive-types","rlo-05-vecs"],problems:["rlb-greet","rlb-clamp","rlb-running-total"]},{title:"Stage 2 \xB7 Ownership and data",summary:"Move semantics, structs, enums, strings, and modules. Eighteen exercises about who owns what and how a value is shaped.",tutorials:["rlo-06-move-semantics","rlo-07-structs","rlo-08-enums","rlo-09-strings","rlo-10-modules"],problems:["rlb-longest-word","rlb-shape-area","rlb-parse-port"]},{title:"Stage 3 \xB7 Collections and failure",summary:"Hash maps, Option, and error handling. Twelve exercises that make presence, absence, and failure explicit.",tutorials:["rlo-11-hashmaps","rlo-12-options","rlo-13-error-handling"],problems:["rlb-normalize","rlb-word-count","rlb-safe-divide"]},{title:"Stage 4 \xB7 Abstraction and evidence",summary:"Generics, traits, lifetimes, tests, and iterators. Eighteen exercises on reusable contracts and executable evidence.",tutorials:["rlo-14-generics","rlo-15-traits","rlo-16-lifetimes","rlo-17-tests","rlo-18-iterators"],problems:["rlb-top-k","rlb-parallel-sum","rlb-capstone-report"]},{title:"Stage 5 \xB7 Systems and synthesis",summary:"Smart pointers, threads, macros, Clippy, conversions, and the quizzes. The final 22 exercises connect the machinery to the rest of the language.",tutorials:["rlo-19-smart-pointers","rlo-20-threads","rlo-21-macros","rlo-22-clippy","rlo-23-conversions","rlo-24-quizzes"],problems:["rlb-greet","rlb-clamp","rlb-running-total","rlb-top-k","rlb-capstone-report"]}]}]});export{ae as a};
