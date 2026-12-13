var a={ruby:{add:{description:"Adds the given object to a Set if it is not already present and returns the Set. The Set is modified in place. Use add? when you need to know whether an element was newly added.",example:`require "set"
seen = Set.new
seen.add(3)
seen.include?(3) # => true`},"add?":{description:"Adds an object if absent and returns the Set. Returns nil when the object is already present.",example:`require "set"
seen = Set.new
seen.add?(3) # => #<Set: {3}>
seen.add?(3) # => nil`},chars:{description:"Turns a string into an array of its characters. The original string is unchanged. With a block, Ruby yields each character instead of returning the array.",example:`"hello".chars
# => ["h", "e", "l", "l", "o"]

"hi".chars.tally
# => {"h"=>1, "i"=>1}`},chomp:{description:"Returns a copy of the string with its trailing record separator removed. With no argument, it removes one trailing newline sequence; it does not change the original string.",example:`"hello\\n".chomp
# => "hello"

"hello!".chomp("!")
# => "hello"`},"chomp!":{description:"Removes the trailing record separator from the receiver itself. It returns the modified string, or nil when no change was needed.",example:`word = "hello\\n"
word.chomp! # => "hello"
word        # => "hello"`},chop:{description:"Returns a copy with its final character removed. A trailing carriage-return and newline pair is treated as a single line ending.",example:`"hello".chop
# => "hell"

"hello\\r\\n".chop
# => "hello"`},"chop!":{description:"Removes the final character from the receiver in place. Returns the modified string, or nil if the string was empty.",example:`word = "hello"
word.chop! # => "hell"
word       # => "hell"`},chr:{description:"Returns a new string containing the first character of the receiver. The original string remains unchanged.",example:`"hello".chr
# => "h"`},split:{description:"Divides a string into an array of pieces using a separator or pattern. The receiver is not modified. When no separator is supplied, Ruby splits on whitespace.",example:`"red blue red".split(" ")
# => ["red", "blue", "red"]

"a,b".split(",")
# => ["a", "b"]`},tally:{description:"Counts how often each element appears in an enumerable and returns a hash mapping each distinct element to its count. It can follow methods such as chars or split that produce arrays.",example:`["a", "b", "a"].tally
# => {"a"=>2, "b"=>1}

"hello".chars.tally
# => {"h"=>1, "e"=>1, "l"=>2, "o"=>1}`},first:{description:"Returns the first element, or nil for an empty array. Pass a count to get an array of up to that many elements.",example:`["a", "b", "c"].first    # => "a"
["a", "b", "c"].first(2) # => ["a", "b"]`},length:{description:"Returns the size of the receiver. For an Array or Hash it counts entries; for a String it counts characters according to the string encoding.",example:`[1, 2, 3].length # => 3
"hello".length   # => 5`},reverse:{description:"Returns a new array or string with the order reversed, leaving the original unchanged. The bang form modifies the receiver.",example:`[1, 2, 3].reverse # => [3, 2, 1]
"abc".reverse     # => "cba"`},uniq:{description:"Returns a new array with duplicate elements removed, keeping the first occurrence of each. A block can compute the comparison key.",example:"[1, 2, 1, 3].uniq # => [1, 2, 3]"},join:{description:"Returns one string formed by joining an array\u2019s elements. An optional separator is inserted between elements.",example:`["red", "blue"].join(" / ")
# => "red / blue"`},select:{description:"Calls the block for each element and retains the entries for which the block is truthy. It returns a new collection.",example:`[1, 2, 3, 4].select { |n| n.even? }
# => [2, 4]`},each:{description:"Visits each element and calls the block with it. Unlike map, its return value is usually the original receiver; without a block it returns an Enumerator.",example:`[1, 2, 3].each { |n| puts n }
# prints 1, 2 and 3 on separate lines`},each_cons:{description:"Visits consecutive overlapping groups of the requested size. Without a block it returns an Enumerator, which can be chained with methods such as map.",example:`["h", "e", "l", "l", "o"].each_cons(2).to_a
# => [["h", "e"], ["e", "l"], ["l", "l"], ["l", "o"]]

[1, 2, 3].each_cons(2).map { |a, b| a + b }
# => [3, 5]`},"empty?":{description:"Returns true if the collection or string contains no elements or characters; otherwise returns false.",example:`"".empty? # => true
[1].empty? # => false`},"include?":{description:"Tests whether the receiver contains the given value. For strings it searches for a substring; for arrays it checks for an element.",example:`"hello".include?("ell") # => true
[1, 2].include?(3)       # => false`},downcase:{description:"Returns a new lowercase string, leaving the original unchanged. The bang form modifies the receiver and can return nil when no change occurs.",example:'"Hello".downcase # => "hello"'},strip:{description:"Returns a new string with leading and trailing whitespace removed. It does not remove whitespace between words or modify the original string.",example:`"  hello world  ".strip
# => "hello world"`},last:{description:"Returns the final element of an array, or nil if it is empty. Supplying a count returns an array containing up to that many elements.",example:`["red", "blue"].last
# => "blue"

[1, 2, 3].last(2)
# => [2, 3]`},map:{description:"Calls the block once for each element and returns a new array of the block results. The original collection is not modified by map itself.",example:`[1, 2, 3].map { |n| n * 2 }
# => [2, 4, 6]`},upcase:{description:"Returns a new string with its characters converted to uppercase where possible. The original string is unchanged; upcase! is the mutating variant.",example:`word = "hello"
word.upcase # => "HELLO"
word        # => "hello"`}},rust:{len:{description:"Returns the length of this value. For a string slice, the length is measured in bytes, not necessarily characters; for a vector or slice it is the number of elements.",example:`let word = "hello";
assert_eq!(word.len(), 5);

// A character may use more than one UTF-8 byte.
assert_eq!("\xE9".len(), 2);`},chars:{description:"Produces an iterator over the Unicode scalar values in a string slice. It does not create a collection until you consume the iterator, for example with collect.",example:`let word = "hello";
let letters: Vec<char> = word.chars().collect();
assert_eq!(letters, vec!['h', 'e', 'l', 'l', 'o']);`},trim:{description:"Returns a string slice with leading and trailing whitespace removed. The slice borrows from the original string; no new string allocation is required.",example:`let word = "  hello  ";
assert_eq!(word.trim(), "hello");`},split:{description:"Returns an iterator over substrings separated by a pattern. Consume the iterator with collect or a loop to work with its pieces.",example:`let parts: Vec<&str> = "red blue".split(" ").collect();
assert_eq!(parts, vec!["red", "blue"]);`},collect:{description:"Consumes an iterator and builds a collection from its items. Rust often needs a type annotation to know which collection to build.",example:`let chars: Vec<char> = "hi".chars().collect();
assert_eq!(chars, vec!['h', 'i']);`}},javascript:{map:{description:"Creates a new array by calling a function once for each assigned element. The return values become the elements of the new array.",example:`[1, 2, 3].map(n => n * 2)
// [2, 4, 6]`},filter:{description:"Creates a new array containing only elements for which the callback returns a truthy value.",example:`[1, 2, 3, 4].filter(n => n > 2)
// [3, 4]`},reduce:{description:"Combines array elements by repeatedly calling a callback with an accumulator. An initial value makes the starting state explicit.",example:`[1, 2, 3].reduce((sum, n) => sum + n, 0)
// 6`},split:{description:"Returns an array of substrings divided by the given separator. The original string is not changed.",example:`"a,b,c".split(",")
// ["a", "b", "c"]`}},cpp:{size:{description:"Returns the number of elements in the string or container. For std::string, this counts stored char units, which are not always the number of Unicode characters.",example:`std::string word = "hello";
std::cout << word.size(); // 5`},substr:{description:"Creates a new string containing a portion of the original, starting at a position with an optional length.",example:`std::string word = "hello";
auto part = word.substr(1, 3); // "ell"`},push_back:{description:"Adds an element to the end of a vector or a character to a string, modifying that container.",example:`std::vector<int> values{1, 2};
values.push_back(3); // [1, 2, 3]`}}};function i(r,e,t){let n=a[r]?.[e];return{description:n?.description||t?.description||"Explore "+e+" in the official language reference for its behavior, arguments, and return value.",example:n?.example||t?.example||null}}export{i as a};
