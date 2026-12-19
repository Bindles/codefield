import{a as t,b as o,c as e,d as r,e as n,f as s,g as a}from"./route-chunk-E6BRWUD7.js";import{b as i}from"./route-chunk-UFNJ6HEC.js";var l=[a({language:"rust",id:"rust-temperature",title:"Celsius to Fahrenheit",statement:"Given a temperature in degrees Celsius, return the equivalent temperature in degrees Fahrenheit.",difficulty:"Easy",functionName:"temperature",params:[{name:"celsius",type:"integer"}],returns:{type:"integer"},tags:["Rust","Functions","Numbers"],examples:[{input:"celsius = 0",output:"32"},{input:"celsius = -40",output:"-40"}],hints:["Use the formula celsius * 9 / 5 + 32.","Keep the calculation in integers, as the contract asks."],starter:`impl Solution {
    pub fn temperature(celsius: i32) -> i32 {
        todo!()
    }
}`,solution:`impl Solution {
    pub fn temperature(celsius: i32) -> i32 {
        celsius * 9 / 5 + 32
    }
}`,tests:[{args:[0],expected:32},{args:[100],expected:212},{args:[-40],expected:-40}]}),a({language:"rust",id:"rust-longest-word",title:"Longest word",statement:"Return the longest word in a sentence. If several words tie, return the first one.",difficulty:"Easy",functionName:"longest_word",params:[{name:"sentence",type:"string"}],returns:{type:"string"},tags:["Rust","Strings","Ownership"],examples:[{input:'sentence = "Rust makes ownership visible"',output:'"ownership"'}],hints:["split_whitespace borrows each word from the sentence.","Compare character counts and keep the first best word."],starter:`impl Solution {
    pub fn longest_word(sentence: String) -> String {
        todo!()
    }
}`,solution:String.raw`impl Solution {
    pub fn longest_word(sentence: String) -> String {
        let mut best = "";
        for word in sentence.split_whitespace() {
            if word.chars().count() > best.chars().count() {
                best = word;
            }
        }
        best.to_string()
    }
}`,tests:[{args:["Rust makes ownership visible"],expected:"ownership"},{args:["one two"],expected:"one"},{args:[""],expected:""}]}),a({language:"rust",id:"rust-rectangle-area",title:"Rectangle area",statement:"Return the area of a rectangle with the given width and height.",difficulty:"Easy",functionName:"rectangle_area",params:[{name:"width",type:"integer"},{name:"height",type:"integer"}],returns:{type:"integer"},tags:["Rust","Structs","Methods"],examples:[{input:"width = 4, height = 5",output:"20"}],hints:["A Rectangle can own its dimensions.","An impl block can expose a small area method."],starter:`impl Solution {
    pub fn rectangle_area(width: i32, height: i32) -> i32 {
        todo!()
    }
}`,solution:`impl Solution {
    pub fn rectangle_area(width: i32, height: i32) -> i32 {
        width * height
    }
}`,tests:[{args:[4,5],expected:20},{args:[1,1],expected:1},{args:[0,99],expected:0}]}),a({language:"rust",id:"rust-grade-label",title:"Grade label",statement:"Return the letter grade for a score: 90 through 100 is A, 80 through 89 is B, 70 through 79 is C, and anything lower is F.",difficulty:"Easy",functionName:"grade_label",params:[{name:"score",type:"integer"}],returns:{type:"string"},tags:["Rust","Match","Control flow"],examples:[{input:"score = 87",output:'"B"'}],hints:["Rust match arms can use inclusive ranges.","A wildcard arm handles every remaining score."],starter:`impl Solution {
    pub fn grade_label(score: i32) -> String {
        todo!()
    }
}`,solution:String.raw`impl Solution {
    pub fn grade_label(score: i32) -> String {
        let label = match score {
            90..=100 => "A",
            80..=89 => "B",
            70..=79 => "C",
            _ => "F",
        };
        label.to_string()
    }
}`,tests:[{args:[95],expected:"A"},{args:[85],expected:"B"},{args:[72],expected:"C"},{args:[50],expected:"F"}]}),a({language:"rust",id:"rust-running-sum",title:"Running sum",statement:"Return the running sum of a list of integers. Each result is the total of every value seen so far.",difficulty:"Easy",functionName:"running_sum",params:[{name:"numbers",type:"integer[]"}],returns:{type:"integer[]"},tags:["Rust","Vec","Collections"],examples:[{input:"numbers = [1, 2, 3]",output:"[1, 3, 6]"}],hints:["Keep a mutable total outside the loop or closure.","append each new total to a Vec."],starter:`impl Solution {
    pub fn running_sum(numbers: Vec<i32>) -> Vec<i32> {
        todo!()
    }
}`,solution:String.raw`impl Solution {
    pub fn running_sum(numbers: Vec<i32>) -> Vec<i32> {
        let mut total = 0;
        numbers
            .into_iter()
            .map(|number| {
                total += number;
                total
            })
            .collect()
    }
}`,tests:[{args:[[1,2,3]],expected:[1,3,6]},{args:[[10,-2,4]],expected:[10,8,12]},{args:[[]],expected:[]}]}),a({language:"rust",id:"rust-even-squares",title:"Even squares",statement:"Return the square of every even number, preserving the original order.",difficulty:"Easy",functionName:"even_squares",params:[{name:"numbers",type:"integer[]"}],returns:{type:"integer[]"},tags:["Rust","Iterators","Closures"],examples:[{input:"numbers = [1, 2, 3, 4]",output:"[4, 16]"}],hints:["filter accepts a closure over each element.","map transforms each surviving element."],starter:`impl Solution {
    pub fn even_squares(numbers: Vec<i32>) -> Vec<i32> {
        todo!()
    }
}`,solution:String.raw`impl Solution {
    pub fn even_squares(numbers: Vec<i32>) -> Vec<i32> {
        numbers
            .into_iter()
            .filter(|number| number % 2 == 0)
            .map(|number| number * number)
            .collect()
    }
}`,tests:[{args:[[1,2,3,4]],expected:[4,16]},{args:[[0,-2,5]],expected:[0,4]},{args:[[1,3]],expected:[]}]}),a({language:"rust",id:"rust-parse-port",title:"Parse a port",statement:"Parse a port number from text. Return 8080 when the text is not an integer from 1 through 65535.",difficulty:"Medium",functionName:"parse_port",params:[{name:"text",type:"string"}],returns:{type:"integer"},tags:["Rust","Result","Errors"],examples:[{input:'text = "3000"',output:"3000"},{input:'text = "nope"',output:"8080"}],hints:["parse returns a Result.","Use ok() to turn a Result into an Option before applying a range filter."],starter:`impl Solution {
    pub fn parse_port(text: String) -> i32 {
        todo!()
    }
}`,solution:String.raw`impl Solution {
    pub fn parse_port(text: String) -> i32 {
        text.trim()
            .parse::<i32>()
            .ok()
            .filter(|port| (1..=65_535).contains(port))
            .unwrap_or(8080)
    }
}`,tests:[{args:["3000"],expected:3e3},{args:[" 443 "],expected:443},{args:["nope"],expected:8080},{args:["70000"],expected:8080}]}),a({language:"rust",id:"rust-largest",title:"Largest value",statement:"Return the largest integer in a non-empty list.",difficulty:"Easy",functionName:"largest",params:[{name:"numbers",type:"integer[]"}],returns:{type:"integer"},tags:["Rust","Generics","Traits"],examples:[{input:"numbers = [4, 9, 2]",output:"9"}],hints:["Iterators expose max.","A slice parameter lets the caller keep ownership."],starter:`impl Solution {
    pub fn largest(numbers: Vec<i32>) -> i32 {
        todo!()
    }
}`,solution:String.raw`impl Solution {
    pub fn largest(numbers: Vec<i32>) -> i32 {
        numbers.iter().copied().max().unwrap_or(0)
    }
}`,tests:[{args:[[4,9,2]],expected:9},{args:[[-4,-1,-9]],expected:-1},{args:[[7]],expected:7}]}),a({language:"rust",id:"rust-first-word",title:"First word",statement:"Return the first word in a sentence, or an empty string when the sentence has no words.",difficulty:"Easy",functionName:"first_word",params:[{name:"text",type:"string"}],returns:{type:"string"},tags:["Rust","Lifetimes","Strings"],examples:[{input:'text = "borrow the value"',output:'"borrow"'}],hints:["split_whitespace borrows from the original string.","next returns an Option."],starter:`impl Solution {
    pub fn first_word(text: String) -> String {
        todo!()
    }
}`,solution:String.raw`impl Solution {
    pub fn first_word(text: String) -> String {
        text.split_whitespace()
            .next()
            .unwrap_or("")
            .to_string()
    }
}`,tests:[{args:["borrow the value"],expected:"borrow"},{args:["  spaced  "],expected:"spaced"},{args:[""],expected:""}]}),a({language:"rust",id:"rust-normalize-handle",title:"Normalize a handle",statement:"Trim the text, lowercase ASCII letters, replace each run of non-alphanumeric characters with one hyphen, and remove leading or trailing hyphens.",difficulty:"Medium",functionName:"normalize_handle",params:[{name:"text",type:"string"}],returns:{type:"string"},tags:["Rust","Modules","Strings"],examples:[{input:'text = "  Rust Rocks  "',output:'"rust-rocks"'}],hints:["Build the result one character at a time.","Only insert a hyphen after something has already been written."],starter:`impl Solution {
    pub fn normalize_handle(text: String) -> String {
        todo!()
    }
}`,solution:String.raw`impl Solution {
    pub fn normalize_handle(text: String) -> String {
        let mut result = String::new();
        let mut pending_dash = false;
        for character in text.trim().chars() {
            if character.is_ascii_alphanumeric() {
                if pending_dash && !result.is_empty() {
                    result.push('-');
                }
                result.push(character.to_ascii_lowercase());
                pending_dash = false;
            } else {
                pending_dash = !result.is_empty();
            }
        }
        result
    }
}`,tests:[{args:["  Rust Rocks  "],expected:"rust-rocks"},{args:["Hello,   World!"],expected:"hello-world"},{args:["---"],expected:""}]}),a({language:"rust",id:"rust-parallel-sum",title:"Sum a workload",statement:"Return the sum of a list of integers. The reference solution is sequential; a concurrent implementation is welcome.",difficulty:"Easy",functionName:"parallel_sum",params:[{name:"numbers",type:"integer[]"}],returns:{type:"integer"},tags:["Rust","Concurrency","Iterators"],examples:[{input:"numbers = [1, 2, 3]",output:"6"}],hints:["The sum can be computed with iter().sum().","If you split the work into threads, collect their partial sums before adding them."],starter:`impl Solution {
    pub fn parallel_sum(numbers: Vec<i32>) -> i32 {
        todo!()
    }
}`,solution:String.raw`impl Solution {
    pub fn parallel_sum(numbers: Vec<i32>) -> i32 {
        numbers.into_iter().sum()
    }
}`,tests:[{args:[[1,2,3]],expected:6},{args:[[-5,5,10]],expected:10},{args:[[]],expected:0}]}),a({language:"rust",id:"rust-count-errors",title:"Count error lines",statement:'Return how many log lines begin with the exact prefix "ERROR".',difficulty:"Easy",functionName:"count_errors",params:[{name:"lines",type:"string[]"}],returns:{type:"integer"},tags:["Rust","Capstone","Iterators"],examples:[{input:'lines = ["INFO boot", "ERROR disk"]',output:"1"}],hints:["A slice of String values still supports iter().","starts_with is a direct prefix check."],starter:`impl Solution {
    pub fn count_errors(lines: Vec<String>) -> i32 {
        todo!()
    }
}`,solution:String.raw`impl Solution {
    pub fn count_errors(lines: Vec<String>) -> i32 {
        lines.iter().filter(|line| line.starts_with("ERROR")).count() as i32
    }
}`,tests:[{args:[["INFO boot","ERROR disk"]],expected:1},{args:[["ERROR auth","ERROR disk","WARN low"]],expected:2},{args:[["INFO boot","WARN low"]],expected:0}]})],u=[{id:"rust-first-steps",title:"The first Rust program",summary:"Compile a program, change a variable, and learn why Rust cares about types.",language:"rust",level:"beginner",minutes:9,tags:["Rust","Cargo","Types"],objectives:["Run a small Rust program with cargo or rustc.","Use let, mut, and an explicit function return type.","Read a compiler error as a useful next step."],sections:[t("Rust is compiled before it runs. `cargo` builds a project, checks types, and then hands you a binary. The compiler is strict on purpose: many bugs that appear at runtime in other languages become errors before the program starts."),e("rust",String.raw`fn main() {
    let mut count = 3;
    count += 1;
    let label: &str = "steps";
    println!("{label}: {count}");
}`,"`mut` opts a binding into mutation. The final type of count is inferred as i32."),e("rust",String.raw`fn double(number: i32) -> i32 {
    number * 2
}

fn main() {
    println!("{}", double(7));
}`,"The last expression of a function is its return value. No semicolon on number * 2."),r("A compiler error is a clue","Read the first error, not the last one. Rust often explains both what it expected and why the current code cannot satisfy the contract."),n("What does mut change about a Rust binding?",["Its type","Whether it can be reassigned or mutated","Whether it is stored on the heap","Whether it can be borrowed"],1,"mut allows mutation of the binding; it does not change its type or ownership."),o('<p><strong>Primary sources.</strong> This path follows <a href="https://doc.rust-lang.org/book/">The Rust Programming Language</a> and the <a href="https://doc.rust-lang.org/std/">standard library documentation</a>. Examples are original; the book and reference are the authority on compiler behaviour.</p>')].filter(Boolean),checkpoint:s("rust","Print exactly: Rust is ready",'println!("Rust is not ready");',"Rust is ready",["Replace the text inside the string."],'println!("Rust is ready");'),problem:"rust-temperature"},{id:"rust-ownership",title:"Ownership, moves, and borrowing",summary:"Follow a String from owner to borrower without guessing where the memory lives.",language:"rust",level:"beginner",minutes:13,tags:["Rust","Ownership","Borrowing"],objectives:["Explain the difference between a move and a copy.","Borrow a String with &str instead of cloning it.","Predict when a value is still usable after a call."],sections:[t("Every Rust value has one owner. Assigning a heap value such as a `String` moves ownership instead of copying the buffer. A borrow is a temporary reference: the owner keeps responsibility for the value while another function reads it."),e("rust",String.raw`fn greet(name: &str) -> String {
    format!("Hello, {name}!")
}

fn main() {
    let name = String::from("Ada");
    let greeting = greet(&name);
    println!("{greeting}");
    println!("{name}");
}`,"`&name` lends the text to greet. The String is still owned by main afterwards."),e("rust",String.raw`fn main() {
    let first = String::from("ownership");
    let second = first;
    println!("{second}");
}`,"The assignment moves the String. Using first after this point would be a compiler error."),r("Clone last, borrow first","A clone is a real allocation and can hide an expensive copy. Prefer `&str` and slice parameters when a function only needs to read."),n("Why can `first` not be printed after `let second = first;`?",["String is always immutable","The assignment moved ownership to second","Rust automatically deletes String values","A String cannot be printed twice"],1,"A String owns heap memory; assigning it moves that ownership.")].filter(Boolean),checkpoint:s("rust","Print the length of the word ownership.",`let word = "ownership!";
println!("{}", word.len());`,"9",["Use ownership exactly, without the exclamation mark.","String length counts bytes here, and the word has nine ASCII letters."],`let word = "ownership";
println!("{}", word.len());`),problem:"rust-longest-word"},{id:"rust-structs-enums",title:"Structs, methods, and enums",summary:"Model a rectangle and a command with data that cannot be in an impossible state.",language:"rust",level:"beginner",minutes:12,tags:["Rust","Structs","Enums"],objectives:["Define a struct and attach behavior with impl.","Represent alternatives with an enum.","Use Option to make absence explicit."],sections:[t("A struct groups values that belong together. An impl block gives that type behavior. An enum is for alternatives: each variant can carry its own data, so an invalid combination is hard to represent."),e("rust",String.raw`struct Rectangle {
    width: u32,
    height: u32,
}

impl Rectangle {
    fn area(&self) -> u32 {
        self.width * self.height
    }
}

fn main() {
    let desk = Rectangle { width: 4, height: 5 };
    println!("{}", desk.area());
}`,"`&self` borrows the rectangle. Methods do not take ownership unless they need to."),e("rust",String.raw`enum Command {
    Quit,
    Echo(String),
    Move { x: i32, y: i32 },
}

fn main() {
    let command = Command::Echo(String::from("hello"));
    match command {
        Command::Quit => println!("bye"),
        Command::Echo(text) => println!("{text}"),
        Command::Move { x, y } => println!("{x},{y}"),
    }
}`,"Each enum variant carries exactly the data it needs."),r("Option is an enum too","`Option<T>` is `Some(value)` or `None`. It replaces a special null value with a case the compiler makes you handle."),n("What does `&self` mean in a method signature?",["The method owns self","The method borrows self for the call","Self must be a String","The method returns a reference"],1,"&self is a shared borrow of the receiver; the caller keeps ownership.")].filter(Boolean),checkpoint:s("rust","Print the area of a rectangle with width 4 and height 5.",`let width = 4;
let height = 0;
println!("{}", width * height);`,"20",["Multiply the two values."],`let width = 4;
let height = 5;
println!("{}", width * height);`),problem:"rust-rectangle-area"},{id:"rust-pattern-matching",title:"Pattern matching that earns its keep",summary:"Use match, guards, ranges, and if let to make every case visible.",language:"rust",level:"beginner",minutes:11,tags:["Rust","Match","Control flow"],objectives:["Match all enum variants without a fallback surprise.","Use guards and inclusive ranges in a match arm.","Destructure a tuple or struct in a let binding."],sections:[t("A `match` expression is exhaustive: the compiler checks that every possible value is handled. That makes it safer than a chain of conditionals that quietly forgets a case. Arms can bind data, apply guards, and return a value."),e("rust",String.raw`fn describe(value: Option<i32>) -> &'static str {
    match value {
        Some(0) => "zero",
        Some(number) if number > 0 => "positive",
        Some(_) => "negative",
        None => "missing",
    }
}

fn main() {
    println!("{}", describe(Some(42)));
    println!("{}", describe(None));
}`,"The guard `if number > 0` narrows the positive arm before the wildcard Some(_) arm."),e("rust",String.raw`fn main() {
    let pair = (3, 7);
    let (left, right) = pair;
    if let (1..=5, 1..=5) = pair {
        println!("inside: {left},{right}");
    }
}`,"Range patterns also work in if let when the shape and bounds reveal the useful case."),r("Wildcard last","Put the broadest arm at the bottom. If you add an enum variant later, a specific exhaustive match is more likely to point you at the new case."),n("What does an exhaustive match guarantee?",["It runs faster than if","Every possible value has a matching arm","It cannot contain a wildcard","It only works with enums"],1,"The compiler requires a match to cover every possible pattern.")].filter(Boolean),checkpoint:s("rust","Print the letter grade for score 87 using A, B, C, or F.",`let score = 87;
let label = "F";
println!("{label}");`,"B",["Use a match with inclusive ranges.","80 through 89 should produce B."],String.raw`let score = 87;
let label = match score {
    90..=100 => "A",
    80..=89 => "B",
    70..=79 => "C",
    _ => "F",
};
println!("{label}");`),problem:"rust-grade-label"},{id:"rust-collections",title:"Vectors and hash maps",summary:"Store ordered data and look it up by key without fighting the borrow checker.",language:"rust",level:"intermediate",minutes:13,tags:["Rust","Vec","HashMap"],objectives:["Grow a Vec with push and iterate over borrowed values.","Use a HashMap to count repeated keys.","Choose a collection based on how it will be queried."],sections:[t("`Vec<T>` is a contiguous growable array. It owns its elements, and `push` may reallocate. A `HashMap<K, V>` is for lookup by key. Both are in the standard library and both make their ownership rules visible."),e("rust",String.raw`fn main() {
    let mut values = vec![2, 4, 6];
    values.push(8);
    let total: i32 = values.iter().sum();
    println!("{total}");
}`,"`iter()` borrows each element. The vector remains available after the sum."),e("rust",String.raw`use std::collections::HashMap;

fn main() {
    let words = ["rust", "is", "rust"];
    let mut counts = HashMap::new();
    for word in words {
        *counts.entry(word).or_insert(0) += 1;
    }
    println!("{}", counts["rust"]);
}`,"`entry(...).or_insert(0)` gives a mutable slot for a new or existing key."),r("Borrowed iteration is a habit","Use `iter()` when you only need to read. Use `into_iter()` when the collection itself is finished and each value can be moved into its next use."),n("Which collection is the natural fit for counting each word?",["Vec, because order matters","HashMap, because words are lookup keys","String, because words are text","Option, because a word may be missing"],1,"A HashMap maps each word key to its count.")].filter(Boolean),checkpoint:s("rust","Print the sum of the values 2, 4, and 6.",`let values = vec![2, 4, 6];
println!("{}", values.iter().sum::<i32>() + 1);`,"12",["Add the three values without the extra 1."],`let values = vec![2, 4, 6];
println!("{}", values.iter().sum::<i32>());`),problem:"rust-running-sum"},{id:"rust-iterators-closures",title:"Iterators and closures",summary:"Build a filtering pipeline, understand laziness, and choose the right iterator adapter.",language:"rust",level:"intermediate",minutes:12,tags:["Rust","Iterators","Closures"],objectives:["Chain filter, map, and collect without an intermediate Vec.","Capture a local value in a closure.","Explain why an iterator does no work until it is consumed."],sections:[t("Iterator adapters describe work. They are lazy: `filter` and `map` do not run until a consumer such as `collect`, `sum`, or `count` asks for values. This lets the compiler fuse a pipeline into one traversal."),e("rust",String.raw`fn main() {
    let numbers = vec![1, 2, 3, 4, 5];
    let squares: Vec<i32> = numbers
        .iter()
        .filter(|number| **number % 2 == 0)
        .map(|number| number * number)
        .collect();
    println!("{squares:?}");
}`,"With iter(), each item is &i32, so the closure receives &&i32 after filter. The result is a fresh Vec."),e("rust",String.raw`fn main() {
    let offset = 10;
    let add = |value| value + offset;
    let total: i32 = (1..=3).map(add).sum();
    println!("{total}");
}`,"The closure captures offset by reference because it only reads it."),r("Do not collect too early","Every `collect` allocates. Keep a pipeline lazy until you need the final value, then collect only the shape the next consumer actually needs."),n("When does a lazy iterator perform its work?",["As soon as it is created","When an adapter is chained","When a consumer such as collect or sum asks for values","Only at program shutdown"],2,"Adapters build a plan; consuming the iterator runs the plan.")].filter(Boolean),checkpoint:s("rust","Print the sum of the squares of the even numbers from 1 through 5.",`let total: i32 = (1..=5).filter(|n| n % 2 == 0).map(|n| n * n).sum();
println!("{}", total + 1);`,"20",["The even values are 2 and 4.","Their squares are 4 and 16."],`let total: i32 = (1..=5).filter(|n| n % 2 == 0).map(|n| n * n).sum();
println!("{total}");`),problem:"rust-even-squares"},{id:"rust-result-errors",title:"Results instead of surprises",summary:"Return recoverable failures, propagate them with ?, and keep panics for broken invariants.",language:"rust",level:"intermediate",minutes:13,tags:["Rust","Result","Errors"],objectives:["Return Result from a function that can fail.","Use ? to propagate an error without hiding it.","Choose between a fallback and a panic."],sections:[t("A `Result<T, E>` is a value: it is either `Ok(T)` or `Err(E)`. Callers must decide what to do with the error. `panic!` is different: it is for a bug or a violated invariant that the program cannot continue past."),e("rust",String.raw`fn parse_positive(text: &str) -> Result<i32, String> {
    let value: i32 = text.parse().map_err(|_| "not a number".to_string())?;
    if value <= 0 {
        return Err("must be positive".to_string());
    }
    Ok(value)
}

fn main() {
    println!("{:?}", parse_positive("42"));
    println!("{:?}", parse_positive("0"));
}`,"The `?` operator returns early on Err and unwraps Ok for the rest of the function."),e("rust",String.raw`fn main() {
    let port = "not-a-port"
        .parse::<u16>()
        .unwrap_or(8080);
    println!("{port}");
}`,"unwrap_or supplies a fallback when parsing fails. Use it only when a fallback is genuinely acceptable."),r("Errors are part of the contract","If a function can fail for a normal reason, put that reason in its return type. Reserve panic for a caller who broke a documented precondition."),n("What does `?` do in a function returning Result?",["Panics on Err","Returns Err to the caller and continues only on Ok","Converts every error to None","Ignores the error"],1,"? is early-return propagation for Result (and Option) values.")].filter(Boolean),checkpoint:s("rust","Parse the text 8080 and print the number.",`let port: i32 = "not-a-port".parse().unwrap_or(0);
println!("{port}");`,"8080",["Change the input text to 8080.","The parsed value should be printed."],`let port: i32 = "8080".parse().unwrap();
println!("{port}");`),problem:"rust-parse-port"},{id:"rust-traits-generics",title:"Traits and generic code",summary:"Share behavior with a trait and write one function that works for several types.",language:"rust",level:"intermediate",minutes:14,tags:["Rust","Traits","Generics"],objectives:["Define a trait and implement it for a type.","Write a generic function with a trait bound.","Understand how monomorphization keeps generic code fast."],sections:[t("A trait names behavior. An impl says how a type provides that behavior. Generic functions accept any type that satisfies the bounds you state, and the compiler generates a specialized version for each concrete type."),e("rust",String.raw`trait Describable {
    fn describe(&self) -> String;
}

struct Course {
    title: String,
}

impl Describable for Course {
    fn describe(&self) -> String {
        format!("course: {}", self.title)
    }
}

fn main() {
    let course = Course { title: String::from("Rust") };
    println!("{}", course.describe());
}`,"The trait method is callable because Course implements Describable."),e("rust",String.raw`fn largest<T: PartialOrd + Copy>(values: &[T]) -> T {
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
}`,"PartialOrd gives comparison; Copy lets the loop move values out of the borrowed slice."),r("Bounds describe the contract","A generic function should ask for the smallest set of capabilities it needs. That keeps it reusable and makes the compiler error point at the missing behavior."),n("What does a trait bound such as `T: PartialOrd` promise?",["T owns heap memory","T can be compared with the ordering operators","T is always an integer","T implements Drop"],1,"The bound allows code in the generic function to use the comparison operations.")].filter(Boolean),checkpoint:s("rust","Print the largest value in [4, 9, 2].",`let values = [4, 9, 2];
println!("{}", values.iter().min().unwrap());`,"9",["Use max instead of min."],`let values = [4, 9, 2];
println!("{}", values.iter().max().unwrap());`),problem:"rust-largest"},{id:"rust-lifetimes-smart-pointers",title:"Lifetimes and smart pointers",summary:"Describe how long a reference is valid and choose ownership tools when a borrow is not enough.",language:"rust",level:"advanced",minutes:15,tags:["Rust","Lifetimes","Box","Rc"],objectives:["Read a lifetime annotation as a relationship, not a duration.","Return a borrowed slice tied to its input.","Choose Box, Rc, and RefCell for different ownership problems."],sections:[t("A lifetime annotation says how references relate. It does not change how long a value lives. The compiler uses the relationship to prove that a returned reference cannot outlive the data it points into."),e("rust",String.raw`fn first_word<'a>(text: &'a str) -> &'a str {
    text.split_whitespace().next().unwrap_or("")
}

fn main() {
    let sentence = String::from("borrow the value");
    let word = first_word(&sentence);
    println!("{word}");
}`,"The returned &str is tied to the input text. It remains valid as long as sentence does."),e("rust",String.raw`use std::rc::Rc;

fn main() {
    let label = Rc::new(String::from("shared"));
    let another = Rc::clone(&label);
    println!("{} {}", label, another);
}`,"Rc shares ownership on one thread. clone increases the reference count instead of copying the String."),r("Reach for Rc late","Prefer a plain owner, then a borrow, then Box, Rc, and RefCell. Each smart pointer solves a specific ownership problem and adds a cost or a rule."),n("What does the annotation `fn first_word<'a>(text: &'a str) -> &'a str` communicate?",["The function copies text","The returned reference is valid for the same region as the input reference","The string is stored on the heap","The function can return any static reference"],1,"The shared lifetime parameter ties the output borrow to the input borrow.")].filter(Boolean),checkpoint:s("rust",'Print the first word of "ownership matters".',`let text = "ownership matters";
println!("{}", text.split_whitespace().last().unwrap());`,"ownership",["Use next, not last."],`let text = "ownership matters";
println!("{}", text.split_whitespace().next().unwrap());`),problem:"rust-first-word"},{id:"rust-modules-testing",title:"Modules, visibility, and tests",summary:"Split code into honest boundaries and prove the public behavior with tests.",language:"rust",level:"advanced",minutes:13,tags:["Rust","Modules","Testing"],objectives:["Move a helper into a module and expose only the public API.","Write table-driven unit tests with assert_eq!.","Run cargo test as part of the edit loop."],sections:[t("A module is a namespace and a visibility boundary. Private items can change freely; public items become a contract. Tests usually live beside the code in a `#[cfg(test)]` module so they can inspect private helpers when needed."),e("rust",String.raw`mod text {
    pub fn normalize(input: &str) -> String {
        input.trim().to_lowercase()
    }
}

fn main() {
    println!("{}", text::normalize("  RUST  "));
}`,"Only `normalize` is public. The module name is the path used by callers."),e("rust",String.raw`#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn trims_and_lowercases() {
        assert_eq!(normalize("  RUST  "), "rust");
    }
}`,"This is a test module, not a standalone program. Run it with cargo test inside a Cargo project.",{runnable:!1,label:"Rust test"}),r("Test the contract, not the implementation","A test that explains a public rule survives a refactor. A test that copies every private detail becomes a second implementation to maintain."),n("What does `cargo test` run?",["Only the main function","Unit tests and integration tests in the current Cargo project","A production deploy","The Rust formatter"],1,"Cargo discovers test targets, including #[test] functions.")].filter(Boolean),checkpoint:s("rust",'Normalize "  Rust Rocks  " to a lowercase hyphenated handle and print it.',`let handle = "  Rust Rocks  ";
println!("{}", handle.trim().to_uppercase());`,"rust-rocks",["Lowercase the text.","Replace each space run with one hyphen."],`let handle = "  Rust Rocks  ";
println!("{}", handle.trim().to_lowercase().replace(' ', "-"));`),problem:"rust-normalize-handle"},{id:"rust-concurrency",title:"Threads, channels, and shared state",summary:"Split work across threads, send values through a channel, and know when a Mutex is necessary.",language:"rust",level:"advanced",minutes:15,tags:["Rust","Threads","Channels","Mutex"],objectives:["Spawn a thread and join it to receive its result.","Send messages through an mpsc channel.","Explain why shared mutation needs Arc<Mutex<T>>."],sections:[t("`std::thread` creates an operating-system thread. A `JoinHandle` lets the parent wait for the child. Ownership rules still apply across threads: values sent to another thread are moved, and shared values need an ownership wrapper."),e("rust",String.raw`use std::thread;

fn main() {
    let worker = thread::spawn(|| {
        let mut total = 0;
        for number in 1..=5 {
            total += number;
        }
        total
    });
    println!("{}", worker.join().unwrap());
}`,"The closure owns its local total. join returns a Result containing the child value."),e("rust",String.raw`use std::sync::mpsc;
use std::thread;

fn main() {
    let (sender, receiver) = mpsc::channel();
    thread::spawn(move || {
        sender.send(21 * 2).unwrap();
    });
    println!("{}", receiver.recv().unwrap());
}`,"The move closure takes ownership of sender. recv blocks until a message arrives."),r("Prefer messages to shared mutation","A channel makes ownership transfer explicit. Reach for Arc<Mutex<T>> when several threads genuinely need to update the same state."),n("Why is Arc<Mutex<T>> commonly used together?",["Arc makes the value immutable","Arc shares ownership across threads and Mutex allows one writer at a time","Mutex runs work in parallel","Arc prevents deadlocks"],1,"Arc handles cross-thread ownership; Mutex serializes access to the inner value.")].filter(Boolean),checkpoint:s("rust","Print the number of vowels in the word ownership.",`let text = "ownership";
println!("{}", text.chars().filter(|c| "aeiou".contains(*c)).count() + 1);`,"3",["The vowels are o, e, and i.","Remove the extra + 1."],`let text = "ownership";
println!("{}", text.chars().filter(|c| "aeiou".contains(*c)).count());`),problem:"rust-parallel-sum"},{id:"rust-capstone-log-analyzer",title:"Capstone: a log analyzer",summary:"Bring ownership, iterators, Result, and a small module boundary together in one useful program.",language:"rust",level:"advanced",minutes:18,tags:["Rust","Capstone","Project"],objectives:["Read a list of log lines and count useful prefixes.","Keep a small public function testable independently of file input.","Decide which examples need a real file or Cargo project."],sections:[t("The capstone is deliberately small: count error lines, keep the parsing rule in a function, and let the command-line wrapper handle input. That separation makes the core behavior easy to test without a file or a terminal."),e("rust",String.raw`fn count_errors(lines: &[String]) -> usize {
    lines
        .iter()
        .filter(|line| line.starts_with("ERROR"))
        .count()
}

fn main() {
    let lines = vec![
        String::from("INFO boot"),
        String::from("ERROR disk"),
        String::from("WARN low"),
    ];
    println!("{}", count_errors(&lines));
}`,"A slice lets the function inspect borrowed Strings without taking ownership of the log."),e("rust",String.raw`use std::fs;

fn main() -> Result<(), std::io::Error> {
    let text = fs::read_to_string("app.log")?;
    for line in text.lines().filter(|line| line.starts_with("ERROR")) {
        println!("{line}");
    }
    Ok(())
}`,"This reads a real file, so the browser example is read-only. Run it in a Cargo project with an app.log beside the binary.",{runnable:!1,label:"File I/O"}),r("Keep the core pure","A function that accepts a slice is easier to test than a function that opens a file. Let the outer layer own I/O and error reporting."),n("Why is `count_errors(lines: &[String])` easy to test?",["It reads the file itself","It only needs a borrowed slice and returns a value","It requires a network connection","It uses a global variable"],1,"The pure function has no I/O dependency, so a test can pass literal lines.")].filter(Boolean),checkpoint:s("rust","Count the lines that begin with ERROR and print the count.",`let lines = ["INFO boot", "ERROR disk", "WARN low", "ERROR auth"];
println!("{}", lines.len());`,"2",["Count only lines whose text begins with ERROR."],`let lines = ["INFO boot", "ERROR disk", "WARN low", "ERROR auth"];
println!("{}", lines.iter().filter(|line| line.starts_with("ERROR")).count());`),problem:"rust-count-errors"}],h=i({id:"rust-path",title:"Rust Quick Start: ownership to production",description:"A 12-lesson quick start from the first compiled program to ownership, traits, concurrency, and a small production-shaped capstone. For the full 40-hour course, continue with Rust Mastery. Every lesson has a runnable checkpoint and a matching problem.",problems:l,tutorials:u,paths:[{id:"rust",title:"Rust quick start",summary:"A 12-lesson tour of the essentials. If you want the full course, Rust Mastery goes from installation to async, unsafe code, and two capstones.",language:"rust",level:"beginner",stages:[{title:"Foundations and ownership",summary:"Compile code, follow moves, model data, and match every case.",tutorials:["rust-first-steps","rust-ownership","rust-structs-enums","rust-pattern-matching"],problems:["rust-temperature","rust-longest-word","rust-rectangle-area","rust-grade-label"]},{title:"Data and abstractions",summary:"Use collections, iterator pipelines, Result, and traits to build reusable logic.",tutorials:["rust-collections","rust-iterators-closures","rust-result-errors","rust-traits-generics"],problems:["rust-running-sum","rust-even-squares","rust-parse-port","rust-largest"]},{title:"Systems and shipping",summary:"Work with lifetimes, modules, threads, files, and a capstone that keeps the core testable.",tutorials:["rust-lifetimes-smart-pointers","rust-modules-testing","rust-concurrency","rust-capstone-log-analyzer"],problems:["rust-first-word","rust-normalize-handle","rust-parallel-sum","rust-count-errors"]}]}]});export{h as a};
