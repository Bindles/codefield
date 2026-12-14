var t={javascript:{name:"JavaScript",official:"https://developer.mozilla.org/en-US/docs/Web/JavaScript",blurb:"MDN is the reference for the language, the DOM, and the built-in objects.",groups:[{title:"Guide",pages:[{title:"Introduction",url:"https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Introduction"},{title:"Grammar and types",url:"https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Grammar_and_types"},{title:"Control flow and errors",url:"https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Control_flow_and_error_handling"},{title:"Functions",url:"https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Functions"},{title:"Working with objects",url:"https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Working_with_objects"},{title:"Indexed collections",url:"https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Indexed_collections"},{title:"Using classes",url:"https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Using_classes"},{title:"Modules",url:"https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Modules"},{title:"Asynchronous JavaScript",url:"https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Async_JS"}]},{title:"Built-ins",pages:[{title:"Array",url:"https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array"},{title:"String",url:"https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String"},{title:"Object",url:"https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object"},{title:"Map",url:"https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map"},{title:"Set",url:"https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set"},{title:"Promise",url:"https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise"},{title:"Regular expressions",url:"https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/RegExp"},{title:"JSON",url:"https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON"},{title:"Number",url:"https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number"},{title:"Math",url:"https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Math"},{title:"Date",url:"https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date"}]}],examples:[{title:"Map, filter, reduce",caption:"A pipeline is a sequence of small decisions. Change the threshold and predict the total.",code:`const prices = [12, 5, 8, 21];
const total = prices
  .filter(price => price >= 8)
  .map(price => price * 2)
  .reduce((sum, price) => sum + price, 0);
console.log(total);`},{title:"Count with a Map",caption:"The map stores one entry per distinct value. Order of first appearance is preserved.",code:`const words = ['pear', 'fig', 'pear', 'plum', 'fig', 'pear'];
const counts = new Map();
for (const word of words) {
  counts.set(word, (counts.get(word) || 0) + 1);
}
for (const [word, count] of counts) {
  console.log(word + ': ' + count);
}`},{title:"Group with reduce",caption:"An object can act as a small index. The accumulator is the same object on every pass.",code:`const words = ['apple', 'avocado', 'banana', 'blueberry'];
const groups = words.reduce((out, word) => {
  (out[word[0]] ||= []).push(word);
  return out;
}, {});
console.log(groups.a.join(', '));
console.log(groups.b.join(', '));`}]},python:{name:"Python",official:"https://docs.python.org/3/",blurb:"The official tutorial teaches the language; the library reference names every built-in.",groups:[{title:"Tutorial",pages:[{title:"An informal introduction",url:"https://docs.python.org/3/tutorial/introduction.html"},{title:"More control flow tools",url:"https://docs.python.org/3/tutorial/controlflow.html"},{title:"Data structures",url:"https://docs.python.org/3/tutorial/datastructures.html"},{title:"Modules",url:"https://docs.python.org/3/tutorial/modules.html"},{title:"Errors and exceptions",url:"https://docs.python.org/3/tutorial/errors.html"},{title:"Classes",url:"https://docs.python.org/3/tutorial/classes.html"},{title:"Functional programming",url:"https://docs.python.org/3/howto/functional.html"},{title:"Unicode text",url:"https://docs.python.org/3/howto/unicode.html"}]},{title:"Library",pages:[{title:"Built-in functions",url:"https://docs.python.org/3/library/functions.html"},{title:"Built-in types",url:"https://docs.python.org/3/library/stdtypes.html"},{title:"collections",url:"https://docs.python.org/3/library/collections.html"},{title:"itertools",url:"https://docs.python.org/3/library/itertools.html"},{title:"re \u2014 regular expressions",url:"https://docs.python.org/3/library/re.html"},{title:"datetime",url:"https://docs.python.org/3/library/datetime.html"},{title:"Built-in exceptions",url:"https://docs.python.org/3/library/exceptions.html"},{title:"pathlib",url:"https://docs.python.org/3/library/pathlib.html"},{title:"json",url:"https://docs.python.org/3/library/json.html"},{title:"math",url:"https://docs.python.org/3/library/math.html"},{title:"random",url:"https://docs.python.org/3/library/random.html"},{title:"collections.abc",url:"https://docs.python.org/3/library/collections.abc.html"}]}],examples:[{title:"Count with Counter",caption:"Counter is a dictionary with a useful most_common method.",code:`from collections import Counter

text = 'mississippi'
counts = Counter(text)
print(counts.most_common(2))`},{title:"Dictionary comprehension",caption:"Build a new mapping from an existing sequence in one expression.",code:`words = ['kiwi', 'fig', 'banana', 'plum']
long_words = {word: len(word) for word in words if len(word) > 4}
print(long_words)`},{title:"Slice with a step",caption:"Slices are half-open: the start is included, the stop is not.",code:`nums = list(range(10))
print(nums[2:8:2])
print(nums[::-1])`}]},ruby:{name:"Ruby",official:"https://docs.ruby-lang.org/en/master/",blurb:"The official API documents every core class, including the Enumerable methods.",groups:[{title:"Core classes",pages:[{title:"String",url:"https://docs.ruby-lang.org/en/master/String.html"},{title:"Array",url:"https://docs.ruby-lang.org/en/master/Array.html"},{title:"Hash",url:"https://docs.ruby-lang.org/en/master/Hash.html"},{title:"Integer",url:"https://docs.ruby-lang.org/en/master/Integer.html"},{title:"Enumerable",url:"https://docs.ruby-lang.org/en/master/Enumerable.html"},{title:"Kernel",url:"https://docs.ruby-lang.org/en/master/Kernel.html"},{title:"File",url:"https://docs.ruby-lang.org/en/master/File.html"},{title:"Comparable",url:"https://docs.ruby-lang.org/en/master/Comparable.html"},{title:"Struct",url:"https://docs.ruby-lang.org/en/master/Struct.html"},{title:"Proc",url:"https://docs.ruby-lang.org/en/master/Proc.html"},{title:"Regexp",url:"https://docs.ruby-lang.org/en/master/Regexp.html"},{title:"Symbol",url:"https://docs.ruby-lang.org/en/master/Symbol.html"},{title:"Time",url:"https://docs.ruby-lang.org/en/master/Time.html"},{title:"Set",url:"https://docs.ruby-lang.org/en/master/Set.html"},{title:"JSON",url:"https://docs.ruby-lang.org/en/master/JSON.html"}]},{title:"Language and syntax",pages:[{title:"Syntax",url:"https://docs.ruby-lang.org/en/master/syntax_rdoc.html"},{title:"Control expressions",url:"https://docs.ruby-lang.org/en/master/syntax/control_expressions_rdoc.html"},{title:"Methods",url:"https://docs.ruby-lang.org/en/master/syntax/methods_rdoc.html"},{title:"Modules and classes",url:"https://docs.ruby-lang.org/en/master/syntax/modules_and_classes_rdoc.html"},{title:"Exceptions",url:"https://docs.ruby-lang.org/en/master/syntax/exceptions_rdoc.html"},{title:"Pattern matching",url:"https://docs.ruby-lang.org/en/master/syntax/pattern_matching_rdoc.html"}]}],examples:[{title:"Tally",caption:"tally returns a new hash from each element to its count.",code:`words = %w[apple avocado banana apple]
puts words.tally`},{title:"each_with_object",caption:"The block receives the element and the object you carry through the loop.",code:`groups = %w[apple avocado banana blueberry].each_with_object(Hash.new { |h, k| h[k] = [] }) do |word, out|
  out[word[0]] << word
end
puts groups['a'].join(', ')
puts groups['b'].join(', ')`},{title:"Select, map, sum",caption:"Enumerable chains read left to right. Each call returns a new collection.",code:`prices = [12, 5, 8, 21]
puts prices.select { |price| price >= 8 }.map { |price| price * 2 }.sum`}]},go:{name:"Go",official:"https://go.dev/doc/",blurb:"A Tour of Go is the guided path; the package reference is the exact API.",groups:[{title:"Tour of Go",pages:[{title:"Basics",url:"https://go.dev/tour/basics/1"},{title:"Flow control",url:"https://go.dev/tour/flowcontrol/1"},{title:"More types",url:"https://go.dev/tour/moretypes/1"},{title:"Methods and interfaces",url:"https://go.dev/tour/methods/1"},{title:"Concurrency",url:"https://go.dev/tour/concurrency/1"},{title:"Effective Go",url:"https://go.dev/doc/effective_go"}]},{title:"Packages",pages:[{title:"fmt",url:"https://pkg.go.dev/fmt"},{title:"strings",url:"https://pkg.go.dev/strings"},{title:"slices",url:"https://pkg.go.dev/slices"},{title:"maps",url:"https://pkg.go.dev/maps"},{title:"sort",url:"https://pkg.go.dev/sort"},{title:"errors",url:"https://pkg.go.dev/errors"},{title:"context",url:"https://pkg.go.dev/context"},{title:"sync",url:"https://pkg.go.dev/sync"},{title:"time",url:"https://pkg.go.dev/time"},{title:"encoding/json",url:"https://pkg.go.dev/encoding/json"}]}],examples:[{title:"Slice, strings and fmt",caption:"Go\u2019s zero value and explicit error returns shape most of the standard library.",code:`package main

import (
	"fmt"
	"strings"
)

func main() {
	words := []string{"apple", "avocado", "banana"}
	fmt.Println(strings.Join(words, ", "))
	fmt.Println(len(words), words[0])
}`},{title:"Count words with a map",caption:"A map literal with make grows on demand. The zero value for int is 0, so += is safe.",code:`package main

import (
	"fmt"
	"strings"
)

func main() {
	counts := make(map[string]int)
	for _, word := range strings.Fields("go go gopher") {
		counts[word]++
	}
	fmt.Println(counts["go"], counts["gopher"])
}`}]},rust:{name:"Rust",official:"https://doc.rust-lang.org/",blurb:"The Book teaches ownership; the standard library documents the exact types.",groups:[{title:"The Book",pages:[{title:"Getting started",url:"https://doc.rust-lang.org/book/ch01-00-getting-started.html"},{title:"Guessing game",url:"https://doc.rust-lang.org/book/ch02-00-guessing-game-tutorial.html"},{title:"Common programming concepts",url:"https://doc.rust-lang.org/book/ch03-00-common-programming-concepts.html"},{title:"Understanding ownership",url:"https://doc.rust-lang.org/book/ch04-00-understanding-ownership.html"},{title:"Structs",url:"https://doc.rust-lang.org/book/ch05-00-structs.html"},{title:"Enums and matching",url:"https://doc.rust-lang.org/book/ch06-00-enums.html"},{title:"Common collections",url:"https://doc.rust-lang.org/book/ch08-00-common-collections.html"},{title:"Error handling",url:"https://doc.rust-lang.org/book/ch09-00-error-handling.html"},{title:"Traits",url:"https://doc.rust-lang.org/book/ch10-02-traits.html"},{title:"Iterators",url:"https://doc.rust-lang.org/book/ch13-02-iterators.html"},{title:"Smart pointers",url:"https://doc.rust-lang.org/book/ch15-00-smart-pointers.html"},{title:"Concurrency",url:"https://doc.rust-lang.org/book/ch16-00-concurrency.html"},{title:"Packages, crates and modules",url:"https://doc.rust-lang.org/book/ch07-00-managing-growing-projects-with-packages-crates-and-modules.html"},{title:"Generic types and traits",url:"https://doc.rust-lang.org/book/ch10-00-generics.html"},{title:"Lifetime syntax",url:"https://doc.rust-lang.org/book/ch10-03-lifetime-syntax.html"},{title:"Async and await",url:"https://doc.rust-lang.org/book/ch17-00-async-await.html"}]},{title:"Books and references",pages:[{title:"Rust by Example",url:"https://doc.rust-lang.org/rust-by-example/"},{title:"The Rustonomicon",url:"https://doc.rust-lang.org/nomicon/"},{title:"The Cargo Book",url:"https://doc.rust-lang.org/cargo/"},{title:"The rustc Book",url:"https://doc.rust-lang.org/rustc/"},{title:"The Rust Reference",url:"https://doc.rust-lang.org/reference/"},{title:"The Edition Guide",url:"https://doc.rust-lang.org/edition-guide/"},{title:"The Rustdoc Book",url:"https://doc.rust-lang.org/rustdoc/"},{title:"The Rust Style Guide",url:"https://doc.rust-lang.org/style-guide/"}]},{title:"Standard library",pages:[{title:"Vec",url:"https://doc.rust-lang.org/std/vec/struct.Vec.html"},{title:"HashMap",url:"https://doc.rust-lang.org/std/collections/struct.HashMap.html"},{title:"Iterator",url:"https://doc.rust-lang.org/std/iter/trait.Iterator.html"},{title:"Option",url:"https://doc.rust-lang.org/std/option/enum.Option.html"},{title:"Result",url:"https://doc.rust-lang.org/std/result/enum.Result.html"},{title:"String",url:"https://doc.rust-lang.org/std/string/struct.String.html"},{title:"BTreeMap",url:"https://doc.rust-lang.org/std/collections/struct.BTreeMap.html"},{title:"std",url:"https://doc.rust-lang.org/std/"},{title:"Collections overview",url:"https://doc.rust-lang.org/std/collections/"},{title:"VecDeque",url:"https://doc.rust-lang.org/std/collections/struct.VecDeque.html"},{title:"HashSet",url:"https://doc.rust-lang.org/std/collections/struct.HashSet.html"},{title:"BinaryHeap",url:"https://doc.rust-lang.org/std/collections/struct.BinaryHeap.html"},{title:"Rc",url:"https://doc.rust-lang.org/std/rc/struct.Rc.html"},{title:"RefCell",url:"https://doc.rust-lang.org/std/cell/struct.RefCell.html"},{title:"Cell",url:"https://doc.rust-lang.org/std/cell/struct.Cell.html"},{title:"Arc",url:"https://doc.rust-lang.org/std/sync/struct.Arc.html"},{title:"Mutex",url:"https://doc.rust-lang.org/std/sync/struct.Mutex.html"},{title:"Atomics",url:"https://doc.rust-lang.org/std/sync/atomic/"},{title:"Threads",url:"https://doc.rust-lang.org/std/thread/"},{title:"Future",url:"https://doc.rust-lang.org/std/future/trait.Future.html"},{title:"Pin",url:"https://doc.rust-lang.org/std/pin/struct.Pin.html"},{title:"Error",url:"https://doc.rust-lang.org/std/error/trait.Error.html"},{title:"FFI",url:"https://doc.rust-lang.org/std/ffi/"},{title:"Alloc",url:"https://doc.rust-lang.org/std/alloc/"}]}],examples:[{title:"Iterators and ownership",caption:"iter borrows each value; collect builds a new owned collection.",code:`fn main() {
    let prices = vec![12, 5, 8, 21];
    let doubled: Vec<i32> = prices
        .iter()
        .filter(|price| **price >= 8)
        .map(|price| price * 2)
        .collect();
    let total: i32 = doubled.iter().sum();
    println!("{:?}", doubled);
    println!("{}", total);
}`},{title:"Entry API",caption:"entry is the idiomatic way to insert or update a map value in one lookup.",code:`use std::collections::HashMap;

fn main() {
    let mut counts = HashMap::new();
    for word in ["rust", "rust", "crab"] {
        *counts.entry(word).or_insert(0) += 1;
    }
    println!("{} {}", counts["rust"], counts["crab"]);
}`},{title:"Ownership ledger",caption:"A move changes the owner; a borrow leaves it in place; clone makes a second owned value.",code:`#[derive(Clone, Debug)]
struct Ticket {
    id: u32,
    owner: String,
}

fn main() {
    let ticket = Ticket { id: 7, owner: String::from("ada") };
    let moved = ticket;
    let borrowed = &moved;
    let cloned = borrowed.clone();
    println!("{} {} {}", moved.id, borrowed.owner, cloned.owner);
}`},{title:"Trait objects and dispatch",caption:"A Box<dyn Shape> stores a value and its vtable. The call site stays open to new shapes.",code:`trait Shape {
    fn area(&self) -> f64;
    fn name(&self) -> &'static str;
}

struct Circle(f64);
struct Rect { width: f64, height: f64 }

impl Shape for Circle {
    fn area(&self) -> f64 { 3.141_592_6 * self.0 * self.0 }
    fn name(&self) -> &'static str { "circle" }
}

impl Shape for Rect {
    fn area(&self) -> f64 { self.width * self.height }
    fn name(&self) -> &'static str { "rectangle" }
}

fn main() {
    let shapes: Vec<Box<dyn Shape>> = vec![
        Box::new(Circle(1.5)),
        Box::new(Rect { width: 2.0, height: 3.0 }),
    ];
    for shape in &shapes {
        println!("{}: {:.2}", shape.name(), shape.area());
    }
    let total: f64 = shapes.iter().map(|shape| shape.area()).sum();
    println!("total: {:.2}", total);
}`},{title:"Threads and channels",caption:"Cloning the sender lets each worker report independently; dropping the original lets the receiver finish.",code:`use std::sync::mpsc;
use std::thread;

fn main() {
    let (sender, receiver) = mpsc::channel();
    for worker in 0..3 {
        let sender = sender.clone();
        thread::spawn(move || {
            sender.send((worker, worker * worker)).unwrap();
        });
    }
    drop(sender);
    let mut results: Vec<_> = receiver.iter().collect();
    results.sort_unstable();
    for (worker, square) in results {
        println!("{worker}: {square}");
    }
}`},{title:"Shared mutation with Rc<RefCell>",caption:"Rc shares ownership; RefCell moves the borrow check to run time. Both are single-threaded tools.",code:`use std::cell::RefCell;
use std::rc::Rc;

#[derive(Debug)]
struct Counter { hits: u32 }

fn main() {
    let counter = Rc::new(RefCell::new(Counter { hits: 0 }));
    let observers = vec![Rc::clone(&counter), Rc::clone(&counter)];
    for observer in &observers {
        observer.borrow_mut().hits += 1;
    }
    println!("hits: {}", counter.borrow().hits);
    println!("owners: {}", Rc::strong_count(&counter));
}`},{title:"Errors that compose",caption:"A domain error can preserve its source while still presenting a short message to the caller.",code:`use std::error::Error;
use std::fmt;
use std::num::ParseIntError;

#[derive(Debug)]
enum ConfigError {
    Missing(&'static str),
    BadPort(ParseIntError),
}

impl fmt::Display for ConfigError {
    fn fmt(&self, formatter: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::Missing(name) => write!(formatter, "missing {name}"),
            Self::BadPort(error) => write!(formatter, "invalid port: {error}"),
        }
    }
}

impl Error for ConfigError {
    fn source(&self) -> Option<&(dyn Error + 'static)> {
        match self {
            Self::BadPort(error) => Some(error),
            Self::Missing(_) => None,
        }
    }
}

fn port(raw: Option<&str>) -> Result<u16, ConfigError> {
    let raw = raw.ok_or(ConfigError::Missing("port"))?;
    raw.parse().map_err(ConfigError::BadPort)
}

fn main() {
    for raw in [Some("8080"), Some("nope"), None] {
        match port(raw) {
            Ok(port) => println!("port {port}"),
            Err(error) => println!("error: {error}"),
        }
    }
}`},{title:"Iterator state machine",caption:"scan carries state between items; windows exposes neighbors without manual indexing.",code:`fn main() {
    let values = [3, 1, 4, 1, 5, 9, 2, 6];
    let running: Vec<i32> = values
        .iter()
        .scan(0, |sum, value| {
            *sum += *value;
            Some(*sum)
        })
        .collect();
    let peaks: Vec<i32> = values
        .windows(3)
        .filter_map(|window| {
            (window[1] > window[0] && window[1] > window[2]).then_some(window[1])
        })
        .collect();
    println!("{running:?}");
    println!("{peaks:?}");
}`},{title:"Async from first principles",caption:"A future is polled by an executor. This tiny block_on supplies a no-op waker and drives one future to completion.",code:`use std::future::Future;
use std::sync::Arc;
use std::task::{Context, Poll, Wake, Waker};

struct NoopWaker;

impl Wake for NoopWaker {
    fn wake(self: Arc<Self>) {}
}

fn block_on<F: Future>(future: F) -> F::Output {
    let waker = Waker::from(Arc::new(NoopWaker));
    let mut context = Context::from_waker(&waker);
    let mut future = Box::pin(future);
    loop {
        match future.as_mut().poll(&mut context) {
            Poll::Ready(value) => return value,
            Poll::Pending => std::thread::yield_now(),
        }
    }
}

async fn add(left: i32, right: i32) -> i32 {
    left + right
}

fn main() {
    let answer = block_on(add(20, 22));
    println!("{answer}");
}`}]},cpp:{name:"C++",official:"https://en.cppreference.com/w/cpp",blurb:"cppreference documents the language and the standard library together.",groups:[{title:"Language",pages:[{title:"Language reference",url:"https://en.cppreference.com/w/cpp/language"},{title:"Statements",url:"https://en.cppreference.com/w/cpp/language/statements"},{title:"Classes",url:"https://en.cppreference.com/w/cpp/language/classes"},{title:"Templates",url:"https://en.cppreference.com/w/cpp/language/templates"},{title:"References",url:"https://en.cppreference.com/w/cpp/language/reference"},{title:"Pointers",url:"https://en.cppreference.com/w/cpp/language/pointer"},{title:"Exceptions",url:"https://en.cppreference.com/w/cpp/language/exceptions"}]},{title:"Standard library",pages:[{title:"std::vector",url:"https://en.cppreference.com/w/cpp/container/vector"},{title:"std::map",url:"https://en.cppreference.com/w/cpp/container/map"},{title:"std::string",url:"https://en.cppreference.com/w/cpp/string/basic_string"},{title:"Algorithms",url:"https://en.cppreference.com/w/cpp/algorithm"},{title:"std::unique_ptr",url:"https://en.cppreference.com/w/cpp/memory/unique_ptr"},{title:"std::move",url:"https://en.cppreference.com/w/cpp/utility/move"},{title:"Containers",url:"https://en.cppreference.com/w/cpp/container"},{title:"Iterators",url:"https://en.cppreference.com/w/cpp/iterator"},{title:"std::unordered_map",url:"https://en.cppreference.com/w/cpp/container/unordered_map"},{title:"std::string_view",url:"https://en.cppreference.com/w/cpp/string/basic_string_view"}]}],examples:[{title:"Range-for and vector",caption:"A reference in the loop avoids a copy. The total is an int because the values are ints.",code:`#include <iostream>
#include <vector>

int main() {
    std::vector<int> values{4, 8, 15};
    int total = 0;
    for (int value : values) total += value;
    std::cout << total << "\\n";
}`},{title:"Count with unordered_map",caption:"operator[] default-constructs the value, so ++ works without a separate insert.",code:`#include <iostream>
#include <string>
#include <unordered_map>

int main() {
    std::unordered_map<std::string, int> counts;
    for (const std::string& word : {"c++", "c++", "cpp"}) counts[word]++;
    std::cout << counts["c++"] << " " << counts["cpp"] << "\\n";
}`}]},csharp:{name:"C#",official:"https://learn.microsoft.com/en-us/dotnet/csharp/",blurb:"Microsoft Learn covers the language, the tour, and the .NET API.",groups:[{title:"Language",pages:[{title:"C# documentation",url:"https://learn.microsoft.com/en-us/dotnet/csharp/"},{title:"Tour of C#",url:"https://learn.microsoft.com/en-us/dotnet/csharp/tour-of-csharp/"},{title:"Language reference",url:"https://learn.microsoft.com/en-us/dotnet/csharp/language-reference/"},{title:"Collections",url:"https://learn.microsoft.com/en-us/dotnet/csharp/programming-guide/concepts/collections"},{title:"LINQ",url:"https://learn.microsoft.com/en-us/dotnet/csharp/linq/"},{title:"Asynchronous programming",url:"https://learn.microsoft.com/en-us/dotnet/csharp/asynchronous-programming/"},{title:"Nullable reference types",url:"https://learn.microsoft.com/en-us/dotnet/csharp/nullable-references"},{title:"Records",url:"https://learn.microsoft.com/en-us/dotnet/csharp/language-reference/builtin-types/record"},{title:"Pattern matching",url:"https://learn.microsoft.com/en-us/dotnet/csharp/fundamentals/functional/pattern-matching"},{title:"Generics",url:"https://learn.microsoft.com/en-us/dotnet/csharp/fundamentals/types/generics"},{title:"Exceptions",url:"https://learn.microsoft.com/en-us/dotnet/csharp/fundamentals/exceptions/"}]},{title:".NET API",pages:[{title:"List<T>",url:"https://learn.microsoft.com/en-us/dotnet/api/system.collections.generic.list-1"},{title:"Dictionary<TKey,TValue>",url:"https://learn.microsoft.com/en-us/dotnet/api/system.collections.generic.dictionary-2"},{title:"String",url:"https://learn.microsoft.com/en-us/dotnet/api/system.string"},{title:"Enumerable",url:"https://learn.microsoft.com/en-us/dotnet/api/system.linq.enumerable"},{title:"StringBuilder",url:"https://learn.microsoft.com/en-us/dotnet/api/system.text.stringbuilder"},{title:"Task",url:"https://learn.microsoft.com/en-us/dotnet/api/system.threading.tasks.task"},{title:"Span<T>",url:"https://learn.microsoft.com/en-us/dotnet/api/system.span-1"}]}],examples:[{title:"LINQ over an array",caption:"LINQ methods return sequences; ToArray decides when the work actually happens.",code:`using System;
using System.Linq;

class Program {
    static void Main() {
        int[] prices = {12, 5, 8, 21};
        int[] doubled = prices.Where(p => p >= 8).Select(p => p * 2).ToArray();
        Console.WriteLine(string.Join(", ", doubled));
        Console.WriteLine(doubled.Sum());
    }
}`},{title:"Dictionary and TryGetValue",caption:"TryGetValue avoids a second lookup and returns false instead of throwing for a missing key.",code:`using System;
using System.Collections.Generic;

class Program {
    static void Main() {
        var counts = new Dictionary<string, int>();
        foreach (var word in new[] {"c#", "c#", "dotnet"}) {
            counts[word] = counts.GetValueOrDefault(word) + 1;
        }
        Console.WriteLine(counts["c#"]);
        Console.WriteLine(counts.TryGetValue("java", out var missing) ? missing : 0);
    }
}`}]},java:{name:"Java",official:"https://dev.java/learn/",blurb:"dev.java is the official learning path; the Java API documents every class.",groups:[{title:"Learn Java",pages:[{title:"Learning path",url:"https://dev.java/learn/"},{title:"Language basics",url:"https://dev.java/learn/language-basics/"},{title:"Classes and objects",url:"https://dev.java/learn/classes-objects/"},{title:"Collections",url:"https://dev.java/learn/api/collections-framework/"},{title:"Streams",url:"https://dev.java/learn/api/streams/"},{title:"Interfaces",url:"https://dev.java/learn/interfaces/"},{title:"Records",url:"https://dev.java/learn/records/"},{title:"Generics",url:"https://dev.java/learn/generics/"},{title:"Exceptions",url:"https://dev.java/learn/exceptions/"},{title:"Virtual threads",url:"https://dev.java/learn/api/virtual-threads/"}]},{title:"API",pages:[{title:"String",url:"https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/String.html"},{title:"ArrayList",url:"https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/ArrayList.html"},{title:"HashMap",url:"https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/HashMap.html"},{title:"Stream",url:"https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/stream/Stream.html"},{title:"Optional",url:"https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Optional.html"},{title:"StringBuilder",url:"https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/StringBuilder.html"},{title:"Map",url:"https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Map.html"}]}],examples:[{title:"List and String.join",caption:"List.of is immutable. String.join does not add quotes around each element.",code:`import java.util.List;

public class Main {
    public static void main(String[] args) {
        List<String> words = List.of("apple", "avocado", "banana");
        System.out.println(String.join(", ", words));
        System.out.println(words.size());
    }
}`},{title:"HashMap counting",caption:"merge is a one-line insert-or-increment; getOrDefault is the explicit alternative.",code:`import java.util.HashMap;
import java.util.Map;

public class Main {
    public static void main(String[] args) {
        Map<String, Integer> counts = new HashMap<>();
        for (String word : new String[]{"java", "java", "jvm"}) {
            counts.merge(word, 1, Integer::sum);
        }
        System.out.println(counts.get("java"));
        System.out.println(counts.getOrDefault("kotlin", 0));
    }
}`}]},crystal:{name:"Crystal",official:"https://crystal-lang.org/reference/",blurb:"The reference explains the language; the API documents the standard library.",groups:[{title:"Reference",pages:[{title:"Language reference",url:"https://crystal-lang.org/reference/"},{title:"Syntax and semantics",url:"https://crystal-lang.org/reference/syntax_and_semantics/"},{title:"API index",url:"https://crystal-lang.org/api/"},{title:"Types and methods",url:"https://crystal-lang.org/reference/syntax_and_semantics/types_and_methods.html"},{title:"Blocks and procs",url:"https://crystal-lang.org/reference/syntax_and_semantics/blocks_and_procs.html"},{title:"Classes and methods",url:"https://crystal-lang.org/reference/syntax_and_semantics/classes_and_methods.html"},{title:"Modules",url:"https://crystal-lang.org/reference/syntax_and_semantics/modules.html"},{title:"Exception handling",url:"https://crystal-lang.org/reference/syntax_and_semantics/exception_handling.html"}]},{title:"API",pages:[{title:"Array",url:"https://crystal-lang.org/api/Array.html"},{title:"String",url:"https://crystal-lang.org/api/String.html"},{title:"Hash",url:"https://crystal-lang.org/api/Hash.html"},{title:"Enumerable",url:"https://crystal-lang.org/api/Enumerable.html"},{title:"JSON",url:"https://crystal-lang.org/api/JSON.html"},{title:"Set",url:"https://crystal-lang.org/api/Set.html"},{title:"Slice",url:"https://crystal-lang.org/api/Slice.html"},{title:"Iterator",url:"https://crystal-lang.org/api/Iterator.html"},{title:"NamedTuple",url:"https://crystal-lang.org/api/NamedTuple.html"}]}],examples:[{title:"Blocks and shorthand",caption:"&.upcase is shorthand for a block that calls upcase on each element.",code:`words = %w[apple avocado banana]
puts words.map(&.upcase).join(", ")`},{title:"Hash counting",caption:"A Hash with a default value keeps the counting loop free of nil checks.",code:`words = %w[crystal crystal shard]
counts = Hash(String, Int32).new(0)
words.each { |word| counts[word] += 1 }
puts counts["crystal"]
puts counts["ruby"]`}]},elixir:{name:"Elixir",official:"https://hexdocs.pm/elixir/",blurb:"HexDocs hosts the official Elixir documentation and the standard library.",groups:[{title:"Getting started",pages:[{title:"Introduction",url:"https://hexdocs.pm/elixir/introduction.html"},{title:"Basic types",url:"https://hexdocs.pm/elixir/basic-types.html"},{title:"Pattern matching",url:"https://hexdocs.pm/elixir/pattern-matching.html"},{title:"Modules and functions",url:"https://hexdocs.pm/elixir/modules-and-functions.html"},{title:"Recursion",url:"https://hexdocs.pm/elixir/recursion.html"},{title:"Processes",url:"https://hexdocs.pm/elixir/processes.html"},{title:"GenServer",url:"https://hexdocs.pm/elixir/GenServer.html"},{title:"Supervisor",url:"https://hexdocs.pm/elixir/Supervisor.html"}]},{title:"Standard library",pages:[{title:"Enum",url:"https://hexdocs.pm/elixir/Enum.html"},{title:"String",url:"https://hexdocs.pm/elixir/String.html"},{title:"Map",url:"https://hexdocs.pm/elixir/Map.html"},{title:"List",url:"https://hexdocs.pm/elixir/List.html"},{title:"Kernel",url:"https://hexdocs.pm/elixir/Kernel.html"},{title:"Task",url:"https://hexdocs.pm/elixir/Task.html"},{title:"Stream",url:"https://hexdocs.pm/elixir/Stream.html"},{title:"MapSet",url:"https://hexdocs.pm/elixir/MapSet.html"},{title:"IO",url:"https://hexdocs.pm/elixir/IO.html"}]}],examples:[{title:"Enum.map_join",caption:"Elixir data is immutable; Enum returns new values instead of editing in place.",code:`words = ~w(apple avocado banana)
IO.puts(Enum.map_join(words, ", ", &String.capitalize/1))`},{title:"Frequencies with Enum",caption:"Enum.frequencies returns a map from each value to the number of times it occurs.",code:`words = ~w(elixir elixir beam)
IO.inspect(Enum.frequencies(words))`}]},c:{name:"C",official:"https://en.cppreference.com/w/c",blurb:"cppreference documents the C language, the standard headers, and the library.",groups:[{title:"Language",pages:[{title:"C language reference",url:"https://en.cppreference.com/w/c/language"},{title:"Statements",url:"https://en.cppreference.com/w/c/language/statements"},{title:"Types",url:"https://en.cppreference.com/w/c/language/types"},{title:"Declarations",url:"https://en.cppreference.com/w/c/language/declarations"},{title:"Pointers",url:"https://en.cppreference.com/w/c/language/pointer"},{title:"Arrays",url:"https://en.cppreference.com/w/c/language/array"},{title:"Structures",url:"https://en.cppreference.com/w/c/language/struct"},{title:"Preprocessor",url:"https://en.cppreference.com/w/c/preprocessor"}]},{title:"Library",pages:[{title:"Input/output",url:"https://en.cppreference.com/w/c/io"},{title:"String handling",url:"https://en.cppreference.com/w/c/string/byte"},{title:"Memory management",url:"https://en.cppreference.com/w/c/memory"},{title:"Standard library headers",url:"https://en.cppreference.com/w/c/header"},{title:"Fixed-width integers",url:"https://en.cppreference.com/w/c/types/integer"},{title:"qsort",url:"https://en.cppreference.com/w/c/algorithm/qsort"},{title:"Error numbers",url:"https://en.cppreference.com/w/c/error/errno"},{title:"Time",url:"https://en.cppreference.com/w/c/chrono"}]}],examples:[{title:"Array and printf",caption:"sizeof gives bytes, not element count. Divide by sizeof one element when the array is in scope.",code:`#include <stdio.h>

int main(void) {
    int values[] = {4, 8, 15};
    int total = 0;
    for (int i = 0; i < 3; i++) total += values[i];
    printf("%d\\n", total);
    return 0;
}`},{title:"Strings and strlen",caption:"A C string ends at the first NUL byte; strlen scans until it finds that terminator.",code:`#include <stdio.h>
#include <string.h>

int main(void) {
    const char *name = "codefield";
    printf("%zu\\n", strlen(name));
    printf("%c\\n", name[0]);
    return 0;
}`}]}},r=["javascript","python","ruby","go","rust","cpp","csharp","java","crystal","elixir","c"];function o(e){return t[e]||t.javascript}export{t as a,r as b,o as c};
