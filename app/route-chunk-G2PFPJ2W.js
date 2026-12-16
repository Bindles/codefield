import"./route-chunk-UGI44BVU.js";var e=[{name:"str#len",description:"Returns the length of the string slice in bytes.",example:`let word = "hello";
println!("{}", word.len()); // 5`,insert:`fn main() {
    let word = "hello";
    println!("{}", word.len());
}`},{name:"str#chars",description:"Returns an iterator over the characters of the string slice.",example:'"hi".chars()',insert:`fn main() {
    for c in "hello".chars() { println!("{}", c); }
}`},{name:"Vec#push",description:"Appends an element to the back of a vector.",example:`let mut items = vec![1, 2];
items.push(3);`,insert:`fn main() {
    let mut items = vec![1, 2];
    items.push(3);
    println!("{:?}", items);
}`},{name:"Vec#iter",description:"Iterates over references to the vector\u2019s elements without consuming it.",example:'for item in items.iter() { println!("{}", item); }',insert:`fn main() {
    let items = vec![1, 2, 3];
    for item in items.iter() { println!("{}", item); }
}`},{name:"String#push_str",description:"Appends a string slice to a growable String.",example:`let mut text = String::from("hello");
text.push_str(" world");`,insert:`fn main() {
    let mut text = String::from("hello");
    text.push_str(" world");
    println!("{}", text);
}`},{name:"HashMap#insert",description:"Inserts a key-value pair and returns the previous value when the key already existed.",example:'counts.insert("a", 1);',insert:`use std::collections::HashMap;

fn main() {
    let mut counts = HashMap::new();
    counts.insert("a", 1);
    println!("{:?}", counts);
}`},{name:"Option#unwrap_or",description:"Returns the contained value or a fallback when the option is None.",example:"Some(3).unwrap_or(0) // 3",insert:`fn main() {
    let value: Option<i32> = None;
    println!("{}", value.unwrap_or(0));
}`},{name:"Iterator#map",description:"Transforms each item lazily; collect or iterate to run the adapter.",example:"items.iter().map(|n| n * 2).collect::<Vec<_>>()",insert:`fn main() {
    let doubled: Vec<i32> = vec![1, 2, 3].iter().map(|n| n * 2).collect();
    println!("{:?}", doubled);
}`},{name:"Result#unwrap_or",description:"Returns the success value or a fallback when the result is an error.",example:"Ok(3).unwrap_or(0) // 3",insert:`fn main() {
    let parsed: Result<i32, _> = "oops".parse::<i32>();
    println!("{}", parsed.unwrap_or(0));
}`},{name:"str#split",description:"Splits a string slice around a pattern and returns an iterator.",example:'"a,b,c".split(",")',insert:`fn main() {
    for part in "a,b,c".split(",") { println!("{}", part); }
}`}];export{e as docs};
