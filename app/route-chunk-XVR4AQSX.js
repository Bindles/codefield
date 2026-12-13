import{a as B}from"./route-chunk-SJXOCBLV.js";import{a as x,b as P,c as S,d as E,e as C,k as N,l as U,m as F,n as M,o as V}from"./route-chunk-BXXCR7FI.js";import{a as q,d as W}from"./route-chunk-QTVYYLVT.js";import{a as H,c as $}from"./route-chunk-PM3FN3XD.js";function D(e,r,a){if(e==="c")return x(r,a);if(e==="elixir")return S(r,a);let t=/^(String|str|CppString|CppStringLiteral|&str)$/i.test(r),i=/^(Array|Vec|CppVector|List|\[\])/.test(r),s=/^(Hash|Map|Dictionary|map\[)/.test(r),l=/^(Integer|Float|Number|int|i32|i64|f64|double|Int32)$/i.test(r);return({python:[...t||i||s?[["len","len($)"],["sorted","sorted($)"],["list","list($)"],["tuple","tuple($)"],["enumerate","enumerate($)"]]:[],...l?[["abs","abs($)"],["round","round($)"],["str","str($)"]]:[]],javascript:[["String","String($)"],...t?[["parseInt","parseInt($)"],["Number","Number($)"]]:[],...i?[["from","Array.from($)"]]:[],...s?[["keys","Object.keys($)"],["values","Object.values($)"],["entries","Object.entries($)"]]:[],...l?[["abs","Math.abs($)"],["round","Math.round($)"]]:[]],ruby:[["puts","puts($)"],["String","String($)"]],cpp:[...t||i?[["size","std::size($)"]]:[],...l?[["abs","std::abs($)"]]:[]],rust:[["Some","Some($)"],["Ok","Ok($)"]],java:[...l?[["abs","Math.abs($)"]]:[],["valueOf","String.valueOf($)"]],csharp:[...l?[["Abs","Math.Abs($)"]]:[],["ToString","Convert.ToString($)"]],crystal:[["puts","puts($)"],["print","print($)"]]}[e]||[]).map(([u,c])=>({label:u,code:c.replace("$",()=>a)}))}var I=["as_bytes","bytes","char_indices","chars","contains","ends_with","find","is_ascii","is_char_boundary","is_empty","len","lines","match_indices","matches","parse","repeat","replace","replacen","rfind","rmatches","rposition","rsplit","rsplit_once","rsplitn","split","split_ascii_whitespace","split_at","split_inclusive","split_once","split_terminator","split_whitespace","splitn","starts_with","strip_prefix","strip_suffix","to_ascii_lowercase","to_ascii_uppercase","to_lowercase","to_owned","to_string","to_uppercase","trim","trim_end","trim_end_matches","trim_matches","trim_start","trim_start_matches"],oe=["as_mut_str","as_str","capacity","clear","clone","drain","insert","insert_str","into_bytes","pop","push","push_str","remove","reserve","reserve_exact","shrink_to_fit","split_off","truncate"],J=["binary_search","binary_search_by","chunks","chunks_exact","concat","contains","ends_with","first","get","is_empty","iter","iter_mut","join","last","len","repeat","rposition","sort","sort_by","sort_by_key","sort_unstable","split","split_at","split_first","split_last","starts_with","to_vec","windows"],le=["append","as_mut_slice","as_slice","capacity","clear","dedup","dedup_by","drain","extend","extend_from_slice","insert","into_iter","pop","push","remove","reserve","resize","retain","set_len","shrink_to_fit","sort_by_key","split_off","swap","swap_remove","truncate"],L=["abs","checked_add","checked_div","checked_mul","checked_sub","clamp","count_ones","count_zeros","div_euclid","is_negative","leading_zeros","max","min","pow","rem_euclid","saturating_add","saturating_mul","saturating_sub","to_string","trailing_zeros","wrapping_add","wrapping_sub"],G=L.filter(e=>e!=="abs"&&e!=="is_negative"),ce=["abs","ceil","clamp","exp","floor","fract","is_finite","is_infinite","is_nan","ln","log10","max","min","powf","powi","round","sqrt","to_string","trunc"],Z={"&str":I,str:I,String:[...new Set([...I,...oe])].sort(),Vec:[...new Set([...J,...le])].sort(),Array:J,Iterator:["all","any","chain","cloned","collect","count","cycle","enumerate","filter","filter_map","find","find_map","flat_map","flatten","fold","for_each","inspect","last","map","map_while","max","max_by","max_by_key","min","min_by","min_by_key","next","nth","partition","peekable","position","product","reduce","rev","scan","size_hint","skip","skip_while","step_by","sum","take","take_while","try_fold","zip"],Option:["and","and_then","as_deref","as_mut","as_ref","cloned","copied","expect","filter","flatten","get_or_insert","insert","is_none","is_some","is_some_and","iter","map","map_or","map_or_else","ok_or","ok_or_else","or","or_else","replace","take","transpose","unwrap","unwrap_or","unwrap_or_default","unwrap_or_else","xor","zip"],Result:["and","and_then","as_deref","as_mut","as_ref","err","expect","expect_err","is_err","is_err_and","is_ok","is_ok_and","iter","map","map_err","map_or","map_or_else","ok","or","or_else","unwrap","unwrap_err","unwrap_or","unwrap_or_default","unwrap_or_else"],HashMap:["capacity","clear","contains_key","drain","entry","extend","get","get_key_value","get_mut","hasher","insert","into_keys","into_values","is_empty","iter","iter_mut","keys","len","remove","remove_entry","reserve","retain","shrink_to_fit","try_reserve","values","values_mut"],HashSet:["capacity","clear","contains","difference","drain","get","insert","intersection","is_disjoint","is_empty","is_subset","is_superset","iter","len","remove","replace","reserve","retain","symmetric_difference","take","union"],char:["is_alphabetic","is_alphanumeric","is_ascii","is_ascii_alphabetic","is_ascii_digit","is_control","is_digit","is_lowercase","is_numeric","is_uppercase","is_whitespace","to_ascii_lowercase","to_ascii_uppercase","to_digit","to_lowercase","to_string","to_uppercase"],usize:G,u32:G,i32:L,i64:L,f64:ce,bool:["then","then_some","to_string"]};var K={CppString:["append","at","back","begin","c_str","capacity","clear","compare","empty","ends_with","erase","find","front","insert","length","push_back","replace","size","starts_with","substr"],CppVector:["at","back","begin","capacity","clear","empty","end","erase","front","insert","pop_back","push_back","reserve","resize","size"]};var Q=`#include <stdio.h>
#include <string.h>

int main(void) {
    char word[] = "hello";
    printf("%zu\\n", strlen(word));
}`,R={c:{filename:"main.c",starter:Q,exercise:{title:"Count the bytes",text:"Change hello to another word. Predict its byte count before running.",starter:Q,hint:"strlen stops at the first null byte."},docs:[{name:"strlen",description:"Counts bytes before the null terminator. The count excludes the terminator itself.",example:'strlen("hello") // 5',insert:`#include <stdio.h>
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
console.log(map.get("a"));`}]}};var O=new Map,b,_,pe=0,w=new Map;function me(){return _||(_=new Promise((e,r)=>{let a,t=i=>{clearTimeout(a),b?.terminate(),b=null,_=null;for(let s of w.values())s.reject(Error(i));w.clear(),r(Error(i))};try{b=new Worker(new URL("./ruby-worker.js",import.meta.url),{type:"module"})}catch(i){_=null,r(i);return}a=setTimeout(()=>t("Ruby method catalog timed out"),6e4),b.onerror=()=>t("Ruby method catalog could not start"),b.onmessage=({data:i})=>{if(i.type==="ready"){clearTimeout(a),e(b);return}if(i.type==="failure"){t(i.error||"Ruby method catalog failed");return}let s=w.get(i.id);s&&(w.delete(i.id),clearTimeout(s.timer),s.resolve(i.methods||[]))},b.postMessage({type:"init"})}),_)}async function Y(e){if(O.has(e))return O.get(e);let r=await me(),a=++pe,t=await new Promise((i,s)=>{let l=setTimeout(()=>{w.delete(a),s(Error("Ruby method lookup timed out"))},5e3);w.set(a,{resolve:i,reject:s,timer:l}),r.postMessage({type:"complete",id:a,staticType:e})});return O.set(e,t),t}var X={String:["charAt","chars","codePointAt","compareTo","compareToIgnoreCase","concat","contains","contentEquals","endsWith","equals","equalsIgnoreCase","formatted","getBytes","hashCode","indexOf","indent","intern","isBlank","isEmpty","lastIndexOf","length","lines","matches","repeat","replace","replaceAll","replaceFirst","split","startsWith","strip","stripLeading","stripTrailing","substring","toCharArray","toLowerCase","toString","toUpperCase","trim"],Array:["clone","equals","getClass","hashCode","length","toString"],List:["add","addAll","clear","contains","containsAll","get","indexOf","isEmpty","iterator","lastIndexOf","remove","removeAll","removeIf","replaceAll","retainAll","set","size","sort","subList","toArray"],Map:["clear","computeIfAbsent","containsKey","containsValue","entrySet","forEach","get","getOrDefault","isEmpty","keySet","merge","put","putAll","putIfAbsent","remove","replace","size","values"],Set:["add","addAll","clear","contains","containsAll","isEmpty","iterator","remove","removeAll","retainAll","size","stream","toArray"],Integer:["compare","compareTo","doubleValue","equals","hashCode","intValue","parseInt","toString","valueOf"],Double:["compare","compareTo","doubleValue","equals","hashCode","intValue","isNaN","parseDouble","toString","valueOf"],Boolean:["compare","equals","hashCode","parseBoolean","toString","valueOf"],Object:["equals","getClass","hashCode","toString"]},ee={String:"String",int:"Integer",Integer:"Integer",long:"Integer",Long:"Integer",double:"Double",Double:"Double",float:"Double",boolean:"Boolean",Boolean:"Boolean",List:"List",ArrayList:"List",LinkedList:"List",Map:"Map",HashMap:"Map",Set:"Set",HashSet:"Set",Object:"Object",Array:"Array"};var te={String:["bytes","chars","downcase","each_char","empty?","ends_with?","gsub","includes?","index","lines","reverse","rindex","size","split","starts_with?","strip","sub","to_f","to_i","to_s","upcase"],Array:["any?","each","each_with_index","empty?","first","includes?","join","last","map","max","min","pop","push","reverse","select","size","sort","sum","uniq"],Hash:["delete","each","empty?","fetch","has_key?","key?","keys","merge","size","to_a","values"],Set:["add","clear","delete","empty?","includes?","size","to_a","union"],Integer:["abs","ceil","clamp","divmod","floor","round","succ","times","to_f","to_i","to_s"],Float:["abs","ceil","clamp","floor","round","to_f","to_i","to_s"]},ne={String:"String",Array:"Array",Hash:"Hash",Set:"Set",Int32:"Integer",Int64:"Integer",Integer:"Integer",Float64:"Float",Float:"Float"};var re=e=>[...new Set(e.map(r=>r.label))],y=e=>re(x(e,"value")),f=e=>re(S(e,"value")),g=e=>[...new Set(C(e,"value").map(r=>r.code.match(/^(?:[A-Za-z_]\w*\.)?([A-Za-z_]\w*)\(/)).filter(Boolean).map(r=>r[1]))],ue={c:{String:y("String"),Array:y("Array"),int:y("int"),double:y("double"),float:y("float"),long:y("long"),size_t:y("size_t"),Character:y("Character"),bool:y("bool")},ruby:{String:["bytes","bytesize","capitalize","chars","chomp","chop","count","delete","downcase","each_char","empty?","end_with?","gsub","include?","index","length","lines","ljust","match?","next","ord","reverse","rindex","scan","size","slice","split","start_with?","strip","sub","succ","to_f","to_i","to_s","to_sym","upcase"],Array:["all?","any?","count","each","each_cons","each_with_index","each_with_object","empty?","filter","find","first","flatten","group_by","include?","join","last","length","map","max","min","none?","pop","push","reduce","reject","reverse","select","size","sort","sum","tally","take","uniq","zip"],Hash:["all?","any?","count","default","delete","dig","each","empty?","fetch","group_by","has_key?","include?","key?","keys","map","merge","select","size","sort_by","to_a","transform_keys","transform_values","values"],Set:["add","add?","clear","delete","delete?","difference","disjoint?","each","empty?","include?","intersection","member?","merge","size","subset?","subtract","superset?","to_a","to_set","union"],Integer:["abs","bit_length","ceil","clamp","coerce","digits","div","divmod","downto","even?","fdiv","floor","gcd","integer?","lcm","modulo","negative?","next","odd?","positive?","pow","pred","remainder","round","succ","times","to_f","to_i","to_s","truncate","upto","zero?"],Float:["abs","ceil","coerce","divmod","finite?","floor","infinite?","modulo","nan?","negative?","positive?","round","to_f","to_i","to_s","truncate","zero?"]},go:{string:g("string"),Array:g("Array"),"[]string":g("[]string"),"[]int":g("[]int"),"[]float64":g("[]float64"),"[]byte":g("[]byte"),"map[string]int":g("map[string]int"),int:g("int"),float64:g("float64"),uint64:g("uint64")},elixir:{String:f("String"),List:f("List"),Array:f("Array"),Range:f("Range"),Map:f("Map"),MapSet:f("MapSet"),Integer:f("Integer"),Float:f("Float"),Boolean:f("Boolean"),Tuple:f("Tuple")}},ie={rust:Z,cpp:K,python:N,csharp:F,java:X,crystal:te,...ue},de={csharp:V,java:ee,crystal:ne,rust:{str:"&str"}},he={csharp:M},se={csharp:{Array:new Set(["BinarySearch","Copy","IndexOf","LastIndexOf","Reverse","Sort"]),String:new Set(["Join"]),Integer:new Set(["TryParse"]),Double:new Set(["IsInfinity","IsNaN","TryParse"]),Boolean:new Set(["TryParse"])},java:{Integer:new Set(["compare","parseInt","valueOf"]),Double:new Set(["compare","parseDouble","valueOf"]),Boolean:new Set(["compare","parseBoolean","valueOf"])},rust:{usize:new Set(["abs","is_negative"]),u8:new Set(["abs","is_negative"]),u16:new Set(["abs","is_negative"]),u32:new Set(["abs","is_negative"]),u64:new Set(["abs","is_negative"])}},fe={python:{String:["String","str"],Array:["Array","list"],Hash:["Hash","dict"],Set:["Set"]},rust:{String:["String","str","&str"],Vec:["Vec","Array"]},ruby:{String:["String"],Array:["Array"],Hash:["Hash"]}},ge={string:"String",array:"Array",list:"List",hash:"Hash",map:"Map",dict:"Dictionary",integer:"Integer",int:"Integer",float:"Float",double:"Double",boolean:"Boolean",number:"Number",object:"Object"};function z(e,r){let a=ie[e]||{},t=de[e]||{};return t[r]?t[r]:a[r]?r:ge[r]||r}function ye(e){return[...e].filter(Boolean).sort((r,a)=>r.localeCompare(a))}function be(e,r,{docs:a=!0}={}){if(!r)return[];let t=ie[e]||{},i=z(e,r),s=new Set(t[i]||[]);if(e==="rust"&&i==="String")for(let l of t["&str"]||[])s.add(l);if(e==="rust"&&i==="Vec")for(let l of t.Array||[])s.add(l);for(let l of he[e]?.[i]||[])s.add(l);if(e==="javascript")for(let l of q[i]||[])s.add(l.name);if(a){let l=fe[e]?.[i]||[i];for(let o of R[e]?.docs||[]){if(o.static)continue;let u=o.name.split(/[.#]/)[0];if(!l.includes(u))continue;let c=o.name.split(/[.#]/).at(-1).replace(/\(\)$/,"");c&&s.add(c)}}return ye([...s])}function _e(e,r,a={}){let t=z(e,r),i=se[e]?.[t];return be(e,r,a).filter(s=>!i?.has(s))}var we=new Set(["rust","cpp","csharp","java","python","javascript"]),ve=new Set(["as_bytes","as_mut_str","as_slice","as_str","back","begin","bytes","c_str","capacity","chars","clear","clone","count","empty","end","enumerate","first","front","is_ascii","is_empty","iter","iter_mut","last","len","length","lines","next","pop","pop_back","reverse","rev","size","sort","shift","entries","valueOf","to_lowercase","to_owned","to_string","to_uppercase","trim","trim_end","trim_start","upper","lower","strip","lstrip","rstrip","capitalize","title","swapcase","casefold","isdigit","isalpha","isalnum","isspace","islower","isupper","keys","values","items","copy","popitem","toString","getClass","hashCode","toUpperCase","toLowerCase","ToUpper","ToLower","ToUpperInvariant","ToLowerInvariant","Trim","TrimStart","TrimEnd","ToCharArray","toCharArray","isBlank","isEmpty"]);function T(e,r,a){if(!we.has(e))return null;let t=z(e,r);return e==="csharp"&&(M[t]||[]).includes(a)||e==="java"&&t==="Array"&&a==="length"||e==="javascript"&&((t==="String"||t==="Array")&&a==="length"||(t==="Set"||t==="Map")&&a==="size")?null:{insert:`${a}()`,cursorOffset:a.length+(ve.has(a)?2:1)}}function j(e,r,a,t,i){let s=$(r,a,e,t.receiver,t.chain,i);if(s&&!s.unknown||!i[t.receiver])return s;let l=t.receiver+(t.chain||[]).map(o=>o.startsWith("[")?o:"."+o).join("");return H(l,new Map(Object.entries(i)),e)}function xe(e,r,a,t,i={}){let s={go:E,elixir:P};if(s[e]?.[t.receiver]){let n=!/^[ \t]*\(/.test(r.slice(a));return s[e][t.receiver].filter(m=>m.startsWith(t.prefix||"")).map(m=>({label:m,insert:m+(n?"()":""),cursorOffset:m.length+(n?1:0),detail:t.receiver+" function",receiverType:t.receiver}))}let l=j(e,r,a,t,i),o=l?.type||i[t.receiver];if(!o||l?.unknown){let n=(R[e]?.docs||[]).filter(p=>{let d=p.name.split(/[.#]/);return!(d.length>1&&se[e]?.[d.at(-2)]?.has(d.at(-1)))});if(["c","go","elixir"].includes(e)){let p=t.receiver||"value",d=n.map(h=>{let k=h.name.replace(/\(\)$/,"").split(/[.#]/),A=k.at(-1);return{label:A,insert:(k.length>1?k[0]+"."+A:A)+"("+p+")",replaceReceiver:!0,detail:"Reference suggestion \xB7 receiver type unknown"}});return e==="go"&&d.push({label:"len",insert:"len("+p+")",replaceReceiver:!0,detail:"Reference suggestion \xB7 receiver type unknown"},{label:"Println",insert:"fmt.Println("+p+")",replaceReceiver:!0,detail:"Reference suggestion \xB7 receiver type unknown"}),e==="elixir"&&d.push({label:"inspect",insert:"IO.inspect("+p+")",replaceReceiver:!0,detail:"Reference suggestion \xB7 receiver type unknown"},{label:"puts",insert:"IO.puts("+p+")",replaceReceiver:!0,detail:"Reference suggestion \xB7 receiver type unknown"}),e==="c"&&d.push({label:"sizeof",insert:"sizeof("+p+")",replaceReceiver:!0,detail:"Reference suggestion \xB7 receiver type unknown"}),[...new Map(d.filter(h=>h.label&&h.label.startsWith(t.prefix||"")).map(h=>[h.label,h])).values()]}let m=new Set(n.map(p=>p.name.split(/[.#]/).at(-1).replace(/\(\)$/,"")));if(e==="ruby")for(let p of["keys","values","fetch","key?","has_key?","merge","delete","each","map","select","size","empty?","include?","push","chars","split","tally"])m.add(p);let ae=new Map(n.map(p=>[p.name.split(/[.#]/).at(-1).replace(/\(\)$/,""),p]));return[...m].filter(p=>p&&p.startsWith(t.prefix||"")).sort().map(p=>{let d=ae.get(p)?.name.split(/[.#]/).at(-2)||"",h=T(e,d,p);return{label:p,insert:h?.insert||p,cursorOffset:h?.cursorOffset,detail:"Reference suggestion \xB7 receiver type unknown"}})}let u=(t.chain||[]).length?[]:D(e,o,t.receiver).filter(n=>n.label.toLowerCase().startsWith((t.prefix||"").toLowerCase())).map(n=>({label:n.label,insert:n.code,replaceReceiver:!0,detail:n.description?n.code+" \xB7 "+n.description:n.code+" \xB7 function",receiverType:o}));if(e==="javascript"){let n=[...u,...W({...t,source:r,caret:a,bindings:i})];return[...new Map(n.map(m=>[m.label,m])).values()]}if(e==="go"&&!(t.chain||[]).length)for(let n of C(o,t.receiver)){let m=n.code.match(/^(?:[A-Za-z_]\w*\.)?([A-Za-z_]\w*)\(/);m&&m[1].toLowerCase().startsWith((t.prefix||"").toLowerCase())&&u.push({label:m[1],insert:n.code,replaceReceiver:!0,detail:n.code+" \xB7 "+n.description,receiverType:o})}if(e==="elixir"||e==="go")return[...new Map(u.map(n=>[n.insert,n])).values()];if(e==="c")return[...new Map(u.map(n=>[n.label,n])).values()];let c=new Set(_e(e,o));if(e==="ruby"&&o==="Hash")for(let n of["keys","values","fetch","key?","has_key?","merge","delete","each","map","select","size","empty?","include?","default","default="])c.add(n);if(e==="ruby"&&o==="Set")for(let n of["add","add?","include?","member?","delete","delete?","merge","subtract","union","intersection","difference","to_a","to_set","size","empty?","each","clear"])c.add(n);if(e==="ruby"&&["Array","Hash","Set"].includes(o))for(let n of["tally","map","select","filter","find","count","each","reduce","group_by","any?","all?","none?"])c.add(n);let v=[...u,...[...c].filter(n=>n.startsWith(t.prefix||"")).sort().map(n=>{let m=T(e,o,n);return{label:n,insert:m?.insert||n,cursorOffset:m?.cursorOffset,detail:e==="python"?U(n,o).description:o+" method",receiverType:o}})];return[...new Map(v.map(n=>[n.label,n])).values()]}async function Ge(e,r,a,t,i={}){let s=xe(e,r,a,t,i);if(e==="python"){let u=j(e,r,a,t,i),c=u?.type||i[t.receiver];if(!c||u?.unknown)return s;try{let v=await Promise.race([B(c),new Promise(n=>setTimeout(()=>n(null),1e3))]);return v?[...s.filter(n=>n.replaceReceiver),...Object.keys(v).filter(n=>n.startsWith(t.prefix||"")).sort().map(n=>{let m=T("python",c,n);return{label:n,insert:m?.insert||n,cursorOffset:m?.cursorOffset,detail:v[n].split(`
`)[0]||c+" method",receiverType:c}})]:s}catch{return s}}if(e!=="ruby")return s;let l=j(e,r,a,t,i),o=l?.type||i[t.receiver];if(!o||l?.unknown)return s;try{let u=await Promise.race([Y(o),new Promise(c=>setTimeout(()=>c(null),1e3))]);return u?[...s.filter(c=>c.replaceReceiver),...u.filter(c=>c.startsWith(t.prefix||"")).map(c=>({label:c,insert:c,detail:o+" method",receiverType:o}))]:s}catch{return s}}export{D as a,Z as b,K as c,R as d,Y as e,ye as f,be as g,_e as h,T as i,xe as j,Ge as k};
