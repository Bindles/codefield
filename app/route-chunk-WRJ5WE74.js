import"./route-chunk-UGI44BVU.js";var e=[{name:"String#chars",description:"Returns an array containing the characters in a string.",example:`"hello".chars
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
puts set.to_a.inspect`}];export{e as docs};
