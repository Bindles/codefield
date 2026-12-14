var u=`#include <stdio.h>
#include <string.h>

int main(void) {
    char word[] = "hello";
    printf("%zu\\n", strlen(word));
}`,f={c:{filename:"main.c",starter:u,exercise:{title:"Count the bytes",text:"Change hello to another word. Predict its byte count before running.",starter:u,hint:"strlen stops at the first null byte."},docs:[{name:"strlen",description:"Counts bytes before the null terminator. The count excludes the terminator itself.",example:'strlen("hello") // 5',insert:`#include <stdio.h>
#include <string.h>

int main(void) {
    char word[] = "hello";
    printf("%zu\\n", strlen(word));
    return 0;
}`},{name:"strcpy",description:"Copies a string, including its null terminator, into a destination buffer that must be large enough.",example:`char dest[32];
strcpy(dest, "hello");`,insert:`#include <stdio.h>
#include <string.h>

int main(void) {
    char dest[32];
    strcpy(dest, "hello");
    printf("%s\\n", dest);
    return 0;
}`},{name:"strcmp",description:"Compares two strings byte by byte and returns 0 when they are equal.",example:'strcmp("apple", "apple") // 0',insert:`#include <stdio.h>
#include <string.h>

int main(void) {
    char word[] = "hello";
    if (strcmp(word, "hello") == 0) printf("match\\n");
    return 0;
}`},{name:"strcat",description:"Appends one string to another; the destination needs room for both strings and the terminator.",example:`char dest[32] = "hello";
strcat(dest, " world");`,insert:`#include <stdio.h>
#include <string.h>

int main(void) {
    char dest[32] = "hello";
    strcat(dest, " world");
    printf("%s\\n", dest);
    return 0;
}`},{name:"memcpy",description:"Copies a fixed number of bytes. The source and destination must not overlap; use memmove for overlap.",example:"memcpy(dest, source, n);",insert:`#include <stdio.h>
#include <string.h>

int main(void) {
    char word[] = "hello";
    char copy[32];
    memcpy(copy, word, strlen(word) + 1);
    printf("%s\\n", copy);
    return 0;
}`},{name:"printf",description:"Writes formatted text to standard output.",example:'printf("%d\\n", 42);',insert:`#include <stdio.h>
#include <string.h>

int main(void) {
    char word[] = "hello";
    printf("%s has %zu bytes\\n", word, strlen(word));
    return 0;
}`},{name:"malloc",description:"Allocates a block of bytes on the heap. Check for NULL and free the block when finished.",example:"char *copy = malloc(strlen(word) + 1);",insert:`#include <stdio.h>
#include <stdlib.h>
#include <string.h>

int main(void) {
    const char *word = "hello";
    char *copy = malloc(strlen(word) + 1);
    if (copy) { strcpy(copy, word); puts(copy); free(copy); }
    return 0;
}`},{name:"qsort",description:"Sorts an array in place using a comparison function that returns negative, zero or positive.",example:"qsort(values, count, sizeof(values[0]), compare);",insert:`#include <stdio.h>
#include <stdlib.h>

int compare(const void *a, const void *b) {
    return (*(int *)a > *(int *)b) - (*(int *)a < *(int *)b);
}

int main(void) {
    int values[] = {3, 1, 2};
    qsort(values, 3, sizeof(values[0]), compare);
    for (int i = 0; i < 3; i++) printf("%d ", values[i]);
    printf("\\n");
    return 0;
}`}]},go:{filename:"main.go",starter:`package main

import "fmt"

func main() {
    word := "hello"
    fmt.Println(word)
}`,exercise:{title:"Print a greeting",text:"Print your own greeting.",starter:`package main
import "fmt"
func main() { fmt.Println("Hello") }`,hint:"Use fmt.Println."},docs:[{name:"strings.ToUpper",description:"Returns a copy with Unicode letters mapped to uppercase.",example:'strings.ToUpper("hello")',insert:`package main
import ("fmt"; "strings")
func main() { fmt.Println(strings.ToUpper("hello")) }`},{name:"strings.Split",description:"Splits a string around a separator and returns a slice.",example:'strings.Split("a,b,c", ",") // [a b c]',insert:`package main

import (
    "fmt"
    "strings"
)

func main() {
    parts := strings.Split("a,b,c", ",")
    fmt.Println(parts)
}`},{name:"strings.Join",description:"Joins a slice of strings with a separator.",example:'strings.Join([]string{"a", "b"}, "-") // a-b',insert:`package main

import (
    "fmt"
    "strings"
)

func main() {
    fmt.Println(strings.Join([]string{"a", "b"}, "-"))
}`},{name:"strings.TrimSpace",description:"Returns a copy without leading or trailing whitespace.",example:'strings.TrimSpace("  hi  ") // hi',insert:`package main

import (
    "fmt"
    "strings"
)

func main() {
    fmt.Println(strings.TrimSpace("  hi  "))
}`},{name:"strconv.Itoa",description:"Formats an int as a base-10 string.",example:'strconv.Itoa(42) // "42"',insert:`package main

import (
    "fmt"
    "strconv"
)

func main() {
    fmt.Println(strconv.Itoa(42))
}`},{name:"fmt.Println",description:"Writes its arguments to standard output followed by a newline.",example:'fmt.Println("hello")',insert:`package main

import "fmt"

func main() {
    fmt.Println("hello")
}`},{name:"len",description:"Returns the length of a string, slice, array, map or channel. String length is in bytes.",example:"len([]int{1, 2, 3}) // 3",insert:`package main

import "fmt"

func main() {
    fmt.Println(len("hello"), len([]int{1, 2, 3}))
}`},{name:"append",description:"Returns a slice with one or more values appended. Assign the result back.",example:"items = append(items, 3)",insert:`package main

import "fmt"

func main() {
    items := []int{1, 2}
    items = append(items, 3)
    fmt.Println(items)
}`},{name:"sort.Ints",description:"Sorts a slice of ints in place in ascending order.",example:"sort.Ints(values)",insert:`package main

import (
    "fmt"
    "sort"
)

func main() {
    values := []int{3, 1, 2}
    sort.Ints(values)
    fmt.Println(values)
}`}]},elixir:{filename:"main.exs",starter:`word = "hello"
word |> String.graphemes() |> Enum.frequencies() |> IO.inspect()`,exercise:{title:"Count letters",text:"Count the letters in a string.",starter:'word = "hello"',hint:"Pipe String.graphemes() into Enum.frequencies()."},docs:[{name:"Enum.frequencies",description:"Counts each distinct element in an enumerable and returns a map.",example:`Enum.frequencies(["a", "b", "a"])
# => %{"a" => 2, "b" => 1}`,insert:'["a", "b", "a"] |> Enum.frequencies() |> IO.inspect()'},{name:"String.graphemes",description:"Splits a string into graphemes, the units users perceive as characters.",example:`String.graphemes("hello")
# => ["h", "e", "l", "l", "o"]`,insert:'"hello" |> String.graphemes() |> IO.inspect()'},{name:"Enum.map",description:"Builds a list by applying a function to every element.",example:`Enum.map([1, 2, 3], &(&1 * 2))
# => [2, 4, 6]`,insert:"[1, 2, 3] |> Enum.map(&(&1 * 2)) |> IO.inspect()"},{name:"Enum.filter",description:"Keeps only the elements for which the function returns a truthy value.",example:"Enum.filter([1, 2, 3, 4], &Integer.is_even/1)",insert:"[1, 2, 3, 4] |> Enum.filter(&Integer.is_even/1) |> IO.inspect()"},{name:"Enum.reduce",description:"Folds an enumerable into one value, carrying an accumulator through each element.",example:`Enum.reduce([1, 2, 3], 0, &(&1 + &2))
# => 6`,insert:"[1, 2, 3] |> Enum.reduce(0, &(&1 + &2)) |> IO.inspect()"},{name:"Enum.sort",description:"Returns a new sorted list. Pass a sorter for custom ordering.",example:`Enum.sort([3, 1, 2])
# => [1, 2, 3]`,insert:"[3, 1, 2] |> Enum.sort() |> IO.inspect()"},{name:"String.split",description:"Splits a string around a pattern and returns a list.",example:`String.split("a,b,c", ",")
# => ["a", "b", "c"]`,insert:'"a,b,c" |> String.split(",") |> IO.inspect()'},{name:"Map.get",description:"Reads a key from a map and returns a default when it is missing.",example:`Map.get(%{a: 1}, :b, 0)
# => 0`,insert:"Map.get(%{a: 1}, :b, 0) |> IO.inspect()"},{name:"Map.put",description:"Returns a new map with the key set to the value.",example:"Map.put(%{a: 1}, :b, 2)",insert:"%{a: 1} |> Map.put(:b, 2) |> IO.inspect()"},{name:"Task.async",description:"Starts a task in a linked process; await it with Task.await/1.",example:`task = Task.async(fn -> 42 end)
Task.await(task)`,insert:`task = Task.async(fn -> 42 end)
Task.await(task) |> IO.inspect()`}]},java:{filename:"Main.java",starter:'class Main { public static void main(String[] args) { System.out.println("Hello"); } }',exercise:{title:"String length",text:"Print the length of a greeting.",starter:"class Main { public static void main(String[] args) { } }",hint:"Use text.length()."},docs:[{name:"String.length",description:"Counts UTF-16 code units, not Unicode code points.",example:'"hello".length() // 5',insert:'class Main { public static void main(String[] args){System.out.println("hello".length());} }'},{name:"String.charAt",description:"Returns the char at an index. Indexes run from 0 to length() - 1.",example:'"hello".charAt(1) // e',insert:`public class Main {
    public static void main(String[] args) {
        System.out.println("hello".charAt(1));
    }
}`},{name:"String.equals",description:"Compares string contents. Use equals, not ==, for text.",example:'"hello".equals("hello") // true',insert:`public class Main {
    public static void main(String[] args) {
        System.out.println("hello".equals("hello"));
    }
}`},{name:"String.toUpperCase",description:"Returns a copy with letters converted to uppercase.",example:'"hello".toUpperCase() // HELLO',insert:`public class Main {
    public static void main(String[] args) {
        System.out.println("hello".toUpperCase());
    }
}`},{name:"List.add",description:"Appends an element to an ArrayList and returns true.",example:'items.add("third");',insert:`import java.util.ArrayList;
import java.util.List;

public class Main {
    public static void main(String[] args) {
        List<String> items = new ArrayList<>();
        items.add("first");
        System.out.println(items);
    }
}`},{name:"Map.put",description:"Associates a key with a value and returns the previous value, or null.",example:'counts.put("a", 1);',insert:`import java.util.HashMap;
import java.util.Map;

public class Main {
    public static void main(String[] args) {
        Map<String, Integer> counts = new HashMap<>();
        counts.put("a", 1);
        System.out.println(counts.get("a"));
    }
}`},{name:"Integer.parseInt",static:!0,description:"Parses a decimal string into an int and throws NumberFormatException when it is not numeric.",example:'Integer.parseInt("42") // 42',insert:`public class Main {
    public static void main(String[] args) {
        System.out.println(Integer.parseInt("42"));
    }
}`},{name:"StringBuilder.append",description:"Appends text to a mutable buffer and returns the same builder for chaining.",example:'new StringBuilder("hi").append("!").toString();',insert:`public class Main {
    public static void main(String[] args) {
        StringBuilder text = new StringBuilder();
        text.append("hello").append(" world");
        System.out.println(text);
    }
}`}]},crystal:{filename:"main.cr",starter:`word = "hello"
puts word.size`,exercise:{title:"Count characters",text:"Print the number of characters in a greeting.",starter:'word = "hello"',hint:"Try word.size."},docs:[{name:"String#size",description:"Returns the character count.",example:'"hello".size',insert:'puts "hello".size'},{name:"String#upcase",description:"Returns an uppercase copy.",example:'"hello".upcase # => "HELLO"',insert:'puts "hello".upcase'},{name:"String#split",description:"Splits a string into an array using a separator.",example:'"a,b,c".split(",")',insert:`parts = "a,b,c".split(",")
puts parts`},{name:"Array#map",description:"Returns a new array containing the block result for each element.",example:"[1, 2, 3].map { |n| n * 2 }",insert:"puts [1, 2, 3].map { |n| n * 2 }"},{name:"Array#sum",description:"Adds the elements of a numeric array.",example:"[1, 2, 3].sum # => 6",insert:"puts [1, 2, 3].sum"},{name:"Hash#[]",description:"Reads the value for a key, or nil when the key is absent.",example:'{"a" => 1}["a"] # => 1',insert:`counts = {"a" => 1}
puts counts["a"]`},{name:"Hash#[]=",description:"Stores a value for a key and returns that value.",example:'counts["b"] = 2',insert:`counts = {"a" => 1}
counts["b"] = 2
puts counts`},{name:"Set#add",description:"Adds a value to a set and returns the set.",example:`require "set"
set = Set{1, 2}
set.add(3)`,insert:`require "set"
set = Set{1, 2}
set.add(3)
puts set`}]},python:{filename:"playground.py",starter:`word = "hello"
print(word.upper())`,exercise:{title:"Count letters",text:"Print the number of characters in the word.",starter:`word = "hello"
# Print the length of word`,hint:"Try len(word)."},docs:[{name:"str.upper",description:"Returns an uppercase copy.",example:'"hello".upper()  # HELLO',insert:'print("hello".upper())'},{name:"list.append",description:"Adds an item to the end of a list in place.",example:`items = [1, 2]
items.append(3)  # [1, 2, 3]`,insert:`items = [1, 2]
items.append(3)
print(items)`},{name:"str.split",description:"Splits a string around a separator and returns a list.",example:'"a,b,c".split(",")  # ["a", "b", "c"]',insert:'print("a,b,c".split(","))'},{name:"str.join",description:"Joins an iterable of strings with this string as the separator.",example:'"-".join(["a", "b"])  # "a-b"',insert:'print("-".join(["a", "b"]))'},{name:"str.strip",description:"Returns a copy without leading and trailing whitespace.",example:'"  hi  ".strip()  # "hi"',insert:'print("  hi  ".strip())'},{name:"dict.get",description:"Returns the value for a key, or a default when the key is missing.",example:'counts.get("a", 0)',insert:`counts = {"a": 2}
print(counts.get("a", 0))
print(counts.get("b", 0))`},{name:"list.sort",description:"Sorts a list in place. Pass reverse=True for descending order.",example:"items.sort()",insert:`items = [3, 1, 2]
items.sort()
print(items)`},{name:"set.add",description:"Adds an element to a set. Adding an existing element has no effect.",example:'seen.add("a")',insert:`seen = set()
seen.add("a")
seen.add("a")
print(seen)`},{name:"enumerate",description:"Yields index and value pairs while iterating.",example:`for i, value in enumerate(["a", "b"]):
    print(i, value)`,insert:`for i, value in enumerate(["a", "b"]):
    print(i, value)`},{name:"zip",description:"Iterates over several iterables in parallel, stopping at the shortest one.",example:'list(zip([1, 2], ["a", "b"]))',insert:'print(list(zip([1, 2], ["a", "b"])))'}]},csharp:{filename:"Program.cs",starter:`using System;

Console.WriteLine("Hello, C#!");`,exercise:{title:"Explore a string",text:"Print the length of a greeting.",starter:`using System;

string word = "hello";
// Print word.Length`,hint:"Use Console.WriteLine(word.Length)."},docs:[{name:"String.ToUpper",description:"Returns an uppercase copy.",example:'"hello".ToUpper()',insert:`using System;
Console.WriteLine("hello".ToUpper());`},{name:"Console.WriteLine",static:!0,description:"Writes a line of output followed by a newline.",example:'Console.WriteLine("Hello");',insert:`using System;
Console.WriteLine("Hello");`},{name:"String.Length",description:"Gets the number of UTF-16 code units in the string. It is a property, not a method.",example:'"hello".Length // 5',insert:`using System;
Console.WriteLine("hello".Length);`},{name:"String.Substring",description:"Returns a substring starting at an index, optionally limited to a length.",example:'"hello".Substring(1, 3) // ell',insert:`using System;
Console.WriteLine("hello".Substring(1, 3));`},{name:"List.Add",description:"Appends an item to a List<T>, increasing Count. The method returns void.",example:'items.Add("third");',insert:`using System;
using System.Collections.Generic;

var items = new List<string> { "first" };
items.Add("second");
Console.WriteLine(string.Join(", ", items));`},{name:"Dictionary.Add",description:"Adds a key and value. Use the indexer or TryAdd when duplicate keys are possible.",example:'counts.Add("a", 1);',insert:`using System;
using System.Collections.Generic;

var counts = new Dictionary<string, int>();
counts.Add("a", 1);
Console.WriteLine(counts["a"]);`},{name:"Enumerable.Select",static:!0,description:"Projects each element through a selector. LINQ is lazy until enumerated.",example:"items.Select(item => item.Length)",insert:`using System;
using System.Linq;

var lengths = new[] { "a", "bb" }.Select(text => text.Length).ToArray();
Console.WriteLine(string.Join(", ", lengths));`},{name:"String.Join",static:!0,description:"Joins values with a separator between each pair.",example:'string.Join(", ", items)',insert:`using System;
Console.WriteLine(string.Join(", ", new[] { "a", "b" }));`},{name:"int.Parse",static:!0,description:"Parses a numeric string and throws FormatException when it is not valid.",example:'int.Parse("42") // 42',insert:`using System;
Console.WriteLine(int.Parse("42"));`},{name:"StringBuilder.Append",description:"Appends text to a mutable buffer and returns the builder for chaining.",example:'builder.Append("hi");',insert:`using System;
using System.Text;

var builder = new StringBuilder();
builder.Append("hello").Append(" world");
Console.WriteLine(builder);`}]},cpp:{filename:"playground.cpp",starter:`#include <iostream>
#include <string>

int main() {
    std::string greeting = "Hello, C++!";
    std::cout << greeting << "\\n";
}`,exercise:{title:"Explore a string",text:"Print a greeting and its length.",starter:`#include <iostream>
#include <string>

int main() {
    std::string greeting = "hello";
    // Print greeting.size()
}`,hint:"Try std::cout << greeting.size();"},docs:[{name:"CppString#size",description:"Returns the number of characters in the string.",example:`std::string word = "hello";
word.size(); // 5`,insert:`#include <iostream>
#include <string>
int main() {
    std::string word = "hello";
    std::cout << word.size();
}`},{name:"CppString#substr",description:"Returns a substring starting at a specified position.",example:`std::string word = "hello";
word.substr(1, 3); // "ell"`,insert:`#include <iostream>
#include <string>
int main() {
    std::string word = "hello";
    std::cout << word.substr(1, 3);
}`},{name:"CppVector#push_back",description:"Adds an element to the end of a vector.",example:`std::vector<int> items{1, 2};
items.push_back(3);`,insert:`#include <iostream>
#include <vector>
int main() {
    std::vector<int> items{1, 2};
    items.push_back(3);
    std::cout << items.size();
}`},{name:"CppString#find",description:"Returns the index of the first occurrence, or std::string::npos when absent.",example:'word.find("ll") // 2',insert:`#include <iostream>
#include <string>
int main() {
    std::string word = "hello";
    std::cout << word.find("ll");
}`},{name:"CppVector#at",description:"Returns a reference to an element with bounds checking; it throws std::out_of_range when the index is invalid.",example:"items.at(0)",insert:`#include <iostream>
#include <vector>
int main() {
    std::vector<int> items{4, 8};
    std::cout << items.at(0);
}`},{name:"std#sort",description:"Sorts a range in place. The default comparison is operator<.",example:"std::sort(items.begin(), items.end());",insert:`#include <algorithm>
#include <iostream>
#include <vector>
int main() {
    std::vector<int> items{3, 1, 2};
    std::sort(items.begin(), items.end());
    for (int item : items) std::cout << item << " ";
}`},{name:"CppMap#insert",description:"Inserts a key-value pair if the key is not already present.",example:'counts.insert({"a", 1});',insert:`#include <iostream>
#include <map>
int main() {
    std::map<std::string, int> counts;
    counts.insert({"a", 1});
    std::cout << counts["a"];
}`},{name:"CppString#c_str",description:"Returns a null-terminated C string pointer valid while the std::string is unchanged.",example:"word.c_str()",insert:`#include <iostream>
#include <string>
int main() {
    std::string word = "hello";
    std::cout << word.c_str();
}`},{name:"CppVector#clear",description:"Removes every element from the vector, leaving a size of zero.",example:"items.clear();",insert:`#include <iostream>
#include <vector>
int main() {
    std::vector<int> items{1, 2};
    items.clear();
    std::cout << items.size();
}`}]},rust:{filename:"playground.rs",starter:`let greeting = "Hello, Rust!";
println!("{}", greeting);`,exercise:{title:"Explore a string",text:"Create a greeting and print its length.",starter:`fn main() {
    let greeting = "hello";
    // Print the length of greeting
}`,hint:"Try greeting.len() inside println!."},docs:[{name:"str#len",description:"Returns the length of the string slice in bytes.",example:`let word = "hello";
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
}`}]},ruby:{filename:"playground.rb",starter:`word = "hello"
word.chars.tally`,exercise:{title:"Count the characters",text:"Turn a word into characters, then count how often each one appears.",starter:`word = "hello"
# Count the letters in word`,hint:"Try converting the string with chars, then look at tally."},docs:[{name:"String#chars",description:"Returns an array containing the characters in a string.",example:`"hello".chars
# => ["h", "e", "l", "l", "o"]`,insert:`word = "hello"
word.chars`},{name:"String#split",description:"Splits a string into an array using a separator.",example:`"jo hn a".split(" ")
# => ["jo", "hn", "a"]`,insert:'"jo hn a".split(" ")'},{name:"Array#last",description:"Returns the last element, or nil if the array is empty. Pass a count to return the last several elements.",example:`["jo", "hn", "a"].last
# => "a"`,insert:'"jo hn a".split(" ").last'},{name:"Array#first",description:"Returns the first element, or nil if the array is empty.",example:`["jo", "hn", "a"].first
# => "jo"`,insert:'["jo", "hn", "a"].first'},{name:"Array#length",description:"Returns the number of elements in the array.",example:`["jo", "hn", "a"].length
# => 3`,insert:'["jo", "hn", "a"].length'},{name:"Array#reverse",description:"Returns a new array with the elements in reverse order.",example:`[1, 2, 3].reverse
# => [3, 2, 1]`,insert:"[1, 2, 3].reverse"},{name:"Array#uniq",description:"Returns a new array with duplicate elements removed.",example:`[1, 1, 2].uniq
# => [1, 2]`,insert:"[1, 1, 2].uniq"},{name:"Array#join",description:"Returns a string made by joining the elements with an optional separator.",example:`["jo", "hn", "a"].join("-")
# => "jo-hn-a"`,insert:'["jo", "hn", "a"].join("-")'},{name:"String#upcase",description:"Returns a new string with lowercase characters converted to uppercase.",example:`"hello".upcase
# => "HELLO"`,insert:'"hello".upcase'},{name:"String#downcase",description:"Returns a new string with uppercase characters converted to lowercase.",example:`"HELLO".downcase
# => "hello"`,insert:'"HELLO".downcase'},{name:"String#strip",description:"Returns a new string with leading and trailing whitespace removed.",example:`"  hello  ".strip
# => "hello"`,insert:'"  hello  ".strip'},{name:"Enumerable#tally",description:"Counts the number of occurrences of each element.",example:`["a", "b", "a"].tally
# => {"a"=>2, "b"=>1}`,insert:'["a", "b", "a"].tally'},{name:"Array#take_while",description:"Takes elements until the block returns false or nil.",example:`[1, 2, 3, 1].take_while { |n| n < 3 }
# => [1, 2]`,insert:"[1, 2, 3, 1].take_while { |n| n < 3 }"},{name:"Enumerable#map",description:"Returns a new array containing the result of the block for each element.",example:`[1, 2, 3].map { |n| n * 2 }
# => [2, 4, 6]`,insert:"[1, 2, 3].map { |n| n * 2 }"},{name:"Hash#fetch",description:"Returns the value for a key. With a default it returns that default instead of nil when the key is absent.",example:`{"a" => 1}.fetch("b", 0)
# => 0`,insert:`counts = {"a" => 1}
puts counts.fetch("b", 0)`},{name:"Hash#merge",description:"Returns a new hash combining both hashes; values from the argument win on duplicate keys.",example:`{"a" => 1}.merge("b" => 2)
# => {"a"=>1, "b"=>2}`,insert:'puts({"a" => 1}.merge("b" => 2))'},{name:"String#gsub",description:"Returns a copy with every match of a pattern replaced.",example:`"hello".gsub("l", "L")
# => "heLLo"`,insert:'puts "hello".gsub("l", "L")'},{name:"Array#select",description:"Returns the elements for which the block is truthy.",example:`[1, 2, 3, 4].select { |n| n.even? }
# => [2, 4]`,insert:"puts [1, 2, 3, 4].select { |n| n.even? }"},{name:"Array#map",description:"Returns a new array containing the block result for each element.",example:`[1, 2, 3].map { |n| n * 2 }
# => [2, 4, 6]`,insert:"puts [1, 2, 3].map { |n| n * 2 }"},{name:"Set#add",description:"Adds an element to a set. Adding an existing element leaves the set unchanged.",example:`require "set"
Set.new([1]).add(2)`,insert:`require "set"
set = Set.new([1])
set.add(2)
puts set.to_a.inspect`}]},javascript:{filename:"playground.js",starter:`const word = "hello";
[...word].reduce((counts, letter) => {
  counts[letter] = (counts[letter] || 0) + 1;
  return counts;
}, {});`,exercise:{title:"Double the numbers",text:"Make a new array with every number doubled.",starter:`const numbers = [1, 2, 3, 4];
// Create a new array with each number doubled`,hint:"Try the map method with a function that multiplies each number by two."},docs:[{name:"Array.map()",description:"Creates a new array by calling a function for each element.",example:`[1, 2, 3].map(n => n * 2)
// [2, 4, 6]`,insert:"[1, 2, 3].map(n => n * 2)"},{name:"Array.filter()",description:"Creates a new array containing elements that pass a test.",example:`[1, 2, 3, 4].filter(n => n > 2)
// [3, 4]`,insert:"[1, 2, 3, 4].filter(n => n > 2)"},{name:"String.split()",description:"Splits a string into an array of substrings.",example:`"hello".split("")
// ["h", "e", "l", "l", "o"]`,insert:'"hello".split("")'},{name:"Array.reduce()",description:"Combines array values into a single result.",example:`[1, 2, 3].reduce((sum, n) => sum + n, 0)
// 6`,insert:"[1, 2, 3].reduce((sum, n) => sum + n, 0)"},{name:"String.toUpperCase()",description:"Returns a new string with letters converted to uppercase.",example:`"hello".toUpperCase()
// "HELLO"`,insert:'"hello".toUpperCase()'},{name:"Array.push()",description:"Adds one or more elements to the end of an array and returns the new length.",example:`const items = [1, 2];
items.push(3); // 3`,insert:`const items = [1, 2];
items.push(3);`},{name:"Array.slice()",description:"Returns a shallow copy of part of an array. The end index is not included.",example:`[1, 2, 3, 4].slice(1, 3)
// [2, 3]`,insert:"[1, 2, 3, 4].slice(1, 3)"},{name:"Object.keys()",static:!0,description:"Returns an array of a plain object\u2019s own enumerable string keys.",example:`Object.keys({a: 1, b: 2})
// ["a", "b"]`,insert:"Object.keys({a: 1, b: 2})"},{name:"JSON.stringify()",description:"Serialises a value to JSON text; functions and undefined values are omitted.",example:'JSON.stringify({name: "Ada", age: 36})',insert:'JSON.stringify({name: "Ada", age: 36})'},{name:"Number.parseInt()",static:!0,description:"Parses an integer from the start of a string in the given radix.",example:'Number.parseInt("42px", 10) // 42',insert:'Number.parseInt("42px", 10)'},{name:"Promise.all()",description:"Waits for every promise and resolves to an array of their results, or rejects on the first failure.",example:"Promise.all([Promise.resolve(1), Promise.resolve(2)]).then(console.log)",insert:"Promise.all([Promise.resolve(1), Promise.resolve(2)]).then(values => console.log(values))"},{name:"Map.set()",description:"Associates a key with a value in a Map and returns the map for chaining.",example:`const map = new Map();
map.set("a", 1);`,insert:`const map = new Map();
map.set("a", 1);
console.log(map.get("a"));`}]}};var p=new Map,n,r,h=0,c,s=new Map;function m(){clearTimeout(c),n&&(c=setTimeout(()=>{if(s.size){m();return}n.terminate(),n=null,r=null,p.clear()},6e4))}function g(){return r||(r=new Promise((a,l)=>{let i;function o(e){clearTimeout(i),n?.terminate(),n=null,r=null;for(let t of s.values())clearTimeout(t.timer),t.reject(Error(e));s.clear(),l(Error(e))}try{n=new Worker(new URL("./python-worker.js",import.meta.url),{type:"module"})}catch(e){n=null,r=null,l(e);return}i=setTimeout(()=>o("Python reference timed out"),6e4),n.onerror=()=>o("Python reference could not start"),n.onmessage=({data:e})=>{if(e.type==="ready"){clearTimeout(i),a(n);return}if(e.type==="failure"){o(e.error||"Python reference failed");return}let t=s.get(e.id);t&&(s.delete(e.id),clearTimeout(t.timer),t.resolve(e.docs||{}))}}),r)}async function w(a){if(clearTimeout(c),p.has(a))return m(),p.get(a);try{let l=await g(),i=++h,o=await new Promise((e,t)=>{let d=setTimeout(()=>{s.delete(i),t(Error("Python method lookup timed out"))},5e3);s.set(i,{resolve:e,reject:t,timer:d}),l.postMessage({type:"complete",id:i,staticType:a})});return p.set(a,o),o}finally{m()}}export{f as a,w as b};
