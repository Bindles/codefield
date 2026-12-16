import"./route-chunk-UGI44BVU.js";var e=[{name:"String#size",description:"Returns the character count.",example:'"hello".size',insert:'puts "hello".size'},{name:"String#upcase",description:"Returns an uppercase copy.",example:'"hello".upcase # => "HELLO"',insert:'puts "hello".upcase'},{name:"String#split",description:"Splits a string into an array using a separator.",example:'"a,b,c".split(",")',insert:`parts = "a,b,c".split(",")
puts parts`},{name:"Array#map",description:"Returns a new array containing the block result for each element.",example:"[1, 2, 3].map { |n| n * 2 }",insert:"puts [1, 2, 3].map { |n| n * 2 }"},{name:"Array#sum",description:"Adds the elements of a numeric array.",example:"[1, 2, 3].sum # => 6",insert:"puts [1, 2, 3].sum"},{name:"Hash#[]",description:"Reads the value for a key, or nil when the key is absent.",example:'{"a" => 1}["a"] # => 1',insert:`counts = {"a" => 1}
puts counts["a"]`},{name:"Hash#[]=",description:"Stores a value for a key and returns that value.",example:'counts["b"] = 2',insert:`counts = {"a" => 1}
counts["b"] = 2
puts counts`},{name:"Set#add",description:"Adds a value to a set and returns the set.",example:`require "set"
set = Set{1, 2}
set.add(3)`,insert:`require "set"
set = Set{1, 2}
set.add(3)
puts set`}];export{e as docs};
