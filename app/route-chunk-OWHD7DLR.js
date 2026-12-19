import{g as h}from"./route-chunk-E6BRWUD7.js";import{b as f}from"./route-chunk-UFNJ6HEC.js";var e=d=>({type:"prose",text:d}),a=(d,u="",c={})=>({type:"code",language:"ruby",code:d,caption:u,...c}),m=(d,u="")=>a(d,u,{runnable:!1,label:"Shell"}),w=(d,u="")=>a(d,u,{runnable:!1,label:"ERB"}),g=(d,u="")=>a(d,u,{runnable:!1,label:"Ruby / Sinatra"}),n=(d,u,c="tip")=>({type:"callout",title:d,text:u,tone:c}),t=(d,u,c,p)=>({type:"quiz",question:d,options:u,answer:c,explain:p}),r=(d,u,c="Name the rule first, then give one concrete example. If you get stuck, run a tiny case and inspect the value before revealing the answer.")=>({type:"retrieval",prompt:d,answer:u,hint:c}),s=(d,u="Practice ladder")=>({type:"callout",tone:"note",title:u,html:"<ol>"+d.map(c=>`<li>${c.replace(/`([^`]+)`/g,"<code>$1</code>")}</li>`).join("")+"</ol>"}),o=d=>({type:"callout",tone:"note",title:"80-minute mission",html:"<ol>"+d.map(u=>`<li>${u}</li>`).join("")+"</ol>"}),i=(d,u="")=>({type:"callout",tone:"note",title:"Book map",text:`Covers ${d}.${u?" "+u:""} The explanations and exercises here are original.`}),l=(d,u,c,p,b)=>({language:"ruby",prompt:d,starter:u,expect:typeof c=="string"?{kind:"output",value:c}:c,hints:p,solution:b});var y=[{id:"rm-01-repl",title:"Start here: Ruby in the REPL",summary:"Run your first expressions, see Ruby as an object system, and learn the 80-minute loop that powers this path.",level:"beginner",minutes:80,language:"ruby",tags:["Ruby","REPL","Orientation"],objectives:["Use a REPL to test one expression at a time.","Predict the difference between integer and float division.","Explain why p is useful while learning."],sections:[e("Ruby is a language of small experiments. You type an expression, Ruby evaluates it, and the answer comes back. A REPL (read-eval-print loop) turns that exchange into a conversation. This path uses the same rhythm for all 30 missions: a quick win, a short explanation, a retrieval check, and one problem that makes the idea yours."),a(String.raw`puts RUBY_VERSION
p 7 + 5
p 7 / 2
p 7.0 / 2
p "Ruby".length
p nil`,"Integer division and float division are different operations. p shows the value Ruby actually produced."),e("Everything you just touched is an object: the number, the string, nil, even the result of an expression. Methods are messages sent to those objects. 7 / 2 asks the integer 7 for a quotient; 7.0 / 2 asks a float. The receiver decides the behaviour, which is the central mental model for the rest of Ruby."),t("Which expression produces a Float?",["7 / 2","7.0 / 2","7 + 2","nil"],1,"One operand is a Float, so Ruby uses floating-point division and returns 3.5."),r("In your own words, what does a REPL do, and why is p more useful than puts when you are checking a value?","A REPL reads an expression, evaluates it, prints the result, and waits for the next expression. `p` prints the programmer-facing representation: strings keep their quotes, nil is visible, and arrays show their structure. `puts` is for people reading output.","Think about the difference between a value and a display of that value."),a(String.raw`values = [1, 2, 3]
p values.map { |number| number * 10 }
p values`,"The original array is still [1, 2, 3]. A transformation returns a new object."),n("Common mistake: confusing a value with its display","`puts nil` prints a blank line, while `p nil` prints nil. When an answer looks empty, ask whether the value is missing or the display method is hiding it. In the REPL, use `p` for inspection and `puts` for the final human-facing output.","warn"),s(["Predict `p 7 / 2` and `p 7.0 / 2` before running either one.","Change the array to `[2, 4, 6]`, add one inside the block, and prove the receiver did not change.","Write three expressions that return nil, true, and a string; inspect each with `p`."]),o(["Spend 10 minutes: run every example in the REPL and change one value each time.","Write the retrieval answer from memory before revealing the model answer.","Solve the linked problem without looking at its hints. Say the input, output, and boundary aloud.","Break one expression on purpose, read the error, and repair it.","Finish with a three-sentence summary: what Ruby is, how it evaluates code, and what you will practice next."]),t("What does p return to the program after it prints?",["nil","true","the object it printed","the previous line"],2,"Printing is a side effect. p returns its argument, which makes it easy to insert into an expression while debugging."),n("Momentum without manipulation","This path uses quick wins, visible progress, variable challenge, and a clear next action. It does not use fake urgency, loss-framed streaks, or loot-box randomness. The goal is a durable habit, not a compulsion.","note"),n("Sparks, combo, and loot","Every Book Lab is an editor challenge: clear it for +25 sparks. Checkpoints are +50, and correct quizzes build a combo that makes the next spark bonus bigger. Loot is not random\u2014it is the one Ruby idea from the lab worth keeping. No timer, no punishment for leaving, no fake scarcity. The fun is in the next clear win.","tip"),i("sections 1.1\u20131.2","You are also learning the study loop used throughout the course.")],checkpoint:l("Print the word Ruby, then print the sum of 2 and 3.",`language = "Ruby"
# print the language, then the sum`,`Ruby
5`,["puts writes each value on its own line.","puts 2 + 3 evaluates the arithmetic before printing."],`language = "Ruby"
puts language
puts 2 + 3`),problem:"rm-introduction"},{id:"rm-02-files",title:"Files, scripts, and the command line",summary:"Move from a one-line experiment to a real Ruby file, then make it behave like a command-line tool.",level:"beginner",minutes:80,language:"ruby",tags:["Ruby","Files","Shell"],objectives:["Run a Ruby program from a file.","Read the first command-line argument safely.","Explain what a shebang and an executable bit do."],sections:[e("A REPL is excellent for a question. A file is better for a program you want to keep, test, and run again. The move is small: put Ruby expressions in a file, then ask the ruby command to execute the file from top to bottom."),m(String.raw`echo 'puts "Hello from a file"' > hello.rb
ruby hello.rb

chmod +x hello.rb
./hello.rb`,"The chmod line marks the file executable. A shebang inside the file would name the interpreter."),a(String.raw`name = "Ada"
greeting = "Hello, #{name}!"
puts greeting
puts "This file is #{__FILE__}"`,"A Ruby file is still Ruby: variables, interpolation, and method calls behave the same as in the REPL."),e("A shell script adds a contract with the operating system. The first line, #!/usr/bin/env ruby, tells the system which interpreter to use. Arguments arrive in ARGV. Read them as data: a missing argument should produce a useful fallback, not a stack trace."),t("What is ARGV?",["A Ruby gem","An array of command-line arguments","The current file name","A shell variable"],1,"ARGV is an array. ARGV.first is the first argument, and it is nil when no argument was supplied."),r("You have a file called greet.rb and want to run it with the argument Ada. What command do you type, and how does the program read that argument?",'Run `ruby greet.rb Ada`. Inside the program, `ARGV` is `["Ada"]`; `ARGV.first` returns `"Ada"`, or `nil` when the argument is absent. A guard such as `ARGV.first || "world"` supplies a fallback.'),a(String.raw`args = ["Ada", "--verbose"]
name = args.first || "world"
puts "Hello, #{name}!"
puts "You passed #{args.length} argument(s)."`,"An array stands in for ARGV here. The first element is a String, not a number."),n("Common mistake: treating ARGV like typed data",'Every command-line argument is a string. `ARGV.first + 1` raises a TypeError because Ruby will not guess that "41" means 41. Validate the shape, then convert deliberately with `Integer` or `to_i`; a failed conversion should produce a useful message.',"warn"),s(["Run the greeting with zero, one, and two arguments; write down what `args.first` returns each time.","Add a second positional argument and print both without using a loop.","Pass a numeric string, convert it with `Integer`, and handle a non-numeric value with a clear fallback."]),o(["Create a file, run it twice, and change one output line between runs.","Add an ARGV fallback and try zero, one, and two arguments.","Answer the retrieval prompt before revealing the model answer.","Solve the linked problem and test the blank-input case.","Write one sentence about why a file is easier to keep than a REPL session."]),t("A script starts with #!/usr/bin/env ruby. What is that line for?",["It prints a comment","It makes Ruby start faster","It tells the shell which interpreter to use","It imports the Ruby standard library"],2,"The shebang is read by the operating system when the file is executed directly."),i("sections 1.3\u20131.4")],checkpoint:l("Use an empty arguments array to choose a fallback name, then print Hello, world!.",`args = []
name = args.first || "world"
# print the greeting`,"Hello, world!",["args.first is nil because the array is empty.","Use interpolation inside double quotes."],`args = []
name = args.first || "world"
puts "Hello, #{name}!"`),problem:"rm-command-greeting"},{id:"rm-03-first-web",title:"Your first live web app",summary:"See the request/response contract under every web page, then build the smallest Sinatra app that answers a browser.",level:"beginner",minutes:80,language:"ruby",tags:["Ruby","Web","Sinatra"],objectives:["Describe a web request and response in plain language.","Read a minimal Sinatra route.","Recognise a Rack response triple."],sections:[e("A browser asks for a URL; a server answers with a status, headers, and a body. Ruby can sit on both sides of that exchange. Sinatra makes the server side small enough to read in one screen, while Rack shows the raw contract underneath."),g(String.raw`require "sinatra"

get "/" do
  "Hello, world!"
end

get "/hello/:name" do
  "Hello, #{params[:name]}!"
end`,"A route matches a method and a path. The block returns the response body."),m(String.raw`curl http://localhost:4567/
curl http://localhost:4567/hello/Ada`,"curl is a browser without a window: it sends a request and prints the response body."),a(String.raw`status = 200
headers = { "content-type" => "text/plain" }
body = ["Hello from Rack"]
response = [status, headers, body]

puts response[0]
puts response[1]["content-type"]
puts response[2].first`,"Rack describes a response as three values. Sinatra builds this triple for you."),e("Deployment is part of the first chapter because a web app is not real until another machine can reach it. The exact host matters less than the loop: install dependencies, start the server, check the URL, read the logs, and repeat. Never commit secrets; use the host\u2019s environment variables."),t("Which status code means a request succeeded?",["200","301","404","500"],0,"200 OK is the normal success status. 301 redirects, 404 is missing, and 500 is a server error."),r("Explain a web request and response as if you were describing a restaurant order. Where do the method, path, status, and body fit?","The method and path are the order: what you want and where you want it. The status says whether the kitchen could fulfil it. Headers are notes about the order, and the body is what comes back. A 200 with an HTML body is a normal successful response."),a(String.raw`status = 404
headers = { "content-type" => "text/plain" }
body = ["Not found"]
response = [status, headers, body]
p response`,"A Rack response is ordinary data: an integer, a hash, and an array of strings."),n("Common mistake: returning a full response from a route","A Sinatra route block returns the body, not `[status, headers, body]`. Sinatra builds the triple for you. If you return an array by accident, the browser receives a string representation of that array. Use `status`, `headers`, and `body` helpers inside the route when you need to change the defaults.","warn"),s(['Change the status to 201 and the body to "Created"; print all three parts.',"Write the route that would produce a 404 body for an unknown path, without starting a server.","Explain which part of the triple a browser renders and which parts it mostly hides."]),o(["Read the Sinatra app aloud: route, params, block, response.","Run the Rack triple and change the status and body.","Use the retrieval prompt to explain the request/response contract without notes.","Solve the query-string problem and test a missing key.","Write down one thing you would check before deploying any web app."]),t("What does the block in a Sinatra route return?",["A Ruby file","The response body","The HTTP method","A status code only"],1,"Sinatra uses the block\u2019s return value as the body, then wraps it in status and headers."),i("section 1.5, including deployment")],checkpoint:l("Build a Rack-style response with status 201 and body Created. Print the status, then the first body value.",`response = [201, { "content-type" => "text/plain" }, ["Created"]]
# print the status and the first body value`,`201
Created`,["The status is response[0].","The body is an array, so take its first element."],`response = [201, { "content-type" => "text/plain" }, ["Created"]]
puts response[0]
puts response[2].first`),problem:"rm-query-value"}];var v=[{id:"rm-04-strings",title:"Strings are objects",summary:"Interpolate, quote, inspect, and transform text without guessing what Ruby will do.",level:"beginner",minutes:80,language:"ruby",tags:["Ruby","Strings"],objectives:["Choose single or double quotes deliberately.","Use interpolation and common string methods.","Predict when a method returns a new string."],sections:[e("A string is not a special container; it is an object with methods. Quotes decide how Ruby reads the literal, and methods decide what you can ask the resulting object to do. The fastest way to stop guessing is to run a tiny example and inspect the result."),a(String.raw`name = "Ada"
puts "Hello, #{name}"
puts 'Hello, #{name}'

word = "  Ruby  "
puts word.strip.upcase
puts word.length
puts word.reverse`,"Double quotes interpolate; single quotes are literal. strip returns a cleaned copy; it does not change word."),e("Many methods come in pairs. upcase returns a new string, while upcase! changes the receiver when it can. The bang is a warning, not magic: read the method contract. Prefer the non-mutating version until you have a reason to change an object in place."),t("What does single-quoted Hello, #{name} print when name is Ada?",["Hello, Ada","Hello, #{name}","An error","Ada"],1,"Single quotes do not interpolate. The characters are printed literally."),r("Explain the difference between `upcase` and `upcase!`, and give one reason to prefer each.","`upcase` returns a new uppercase string and leaves the receiver unchanged, which is safer when other code still needs the original. `upcase!` mutates the receiver in place and returns nil when no change was needed; use it when the mutation is the point and the object is not shared."),a(String.raw`phrase = "  Ruby makes hard ideas simple  "
p phrase.strip.split
p phrase.include?("hard")
p phrase.strip.split.map(&:capitalize).join(" ")`,"Each line returns a new value. The original phrase still has its spaces and lowercase words."),n("Common mistake: expecting a non-bang method to mutate","`strip`, `upcase`, `gsub`, and `split` return new objects. If you ignore the return value, it looks as though nothing happened. Use the result, or use the bang version when mutation is genuinely what you want. A method name is a contract, not a hint.","warn"),s(["Print the original phrase after every transformation and point to the line where a new object was created.","Rewrite the capitalized sentence without `map`, then explain which version is easier to read.","Find a string where `strip` changes the value and one where it returns an equal string."]),o(["Run the example, then print the original word after strip to prove it was not changed.","Try interpolation inside single quotes and explain the result.","Answer the retrieval prompt from memory.","Solve the linked problem and test a value that already contains punctuation.","Write a two-line summary of when text is data and when it is display."]),t("Which method removes whitespace from both ends of a string?",["chomp","strip","trim","clean"],1,"strip removes leading and trailing whitespace. chomp removes a trailing record separator such as a newline."),n("Inspect, do not assume","When the display and the value differ, p is the honest window. A quoted string and a bare string look different for a reason. Run it, then explain the difference in one sentence.","note"),i("sections 2.1\u20132.2")],checkpoint:l("Print RUBY in uppercase, then the reverse of the same word.",`word = "Ruby"
# print uppercase, then the reverse`,`RUBY
ybuR`,["upcase and reverse both return new strings.","Use two puts calls."],`word = "Ruby"
puts word.upcase
puts word.reverse`),problem:"rm-shout"},{id:"rm-05-truth",title:"Printing, truth, and control flow",summary:"Choose the right output method, then make Ruby choose a branch using its very small definition of false.",level:"beginner",minutes:80,language:"ruby",tags:["Ruby","Booleans","Control flow"],objectives:["Choose puts, print, or p for a purpose.","Apply Ruby\u2019s truthiness rule.","Use if, unless, and guard clauses without extra nesting."],sections:[e("Output and logic are separate skills. puts is for a person reading a line, print avoids the newline, and p is for inspecting a value. Logic is separate again: Ruby treats only nil and false as falsey. Zero, the empty string, and an empty array are all true."),a(String.raw`puts "puts adds a newline"
print "print stays on "
print "the same line\n"
p "p keeps the quotes"

score = 72
if score >= 60
  puts "pass"
else
  puts "retry"
end

puts "zero is truthy" if 0`,"The final line runs because 0 is truthy in Ruby."),e("A guard clause removes the easy case before the main path. It keeps the happy path flat and makes the rule visible. Use unless when the condition is naturally negative, and avoid stacking negations that force the reader to decode the sentence."),t("Which values are falsey in Ruby?",["0 and the empty string","nil and false","false and 0","nil and the empty array"],1,"Only nil and false are falsey. Everything else, including empty collections and zero, is truthy."),r("What are the two falsey values in Ruby, and why does that make `if 0` surprising to programmers coming from other languages?","Only `nil` and `false` are falsey. In many languages 0 is false, so `if 0` feels wrong at first; in Ruby it is true, so the branch runs. The rule is small and consistent, which is why it is worth memorising."),a(String.raw`[0, "", [], nil, false].each do |value|
  puts "#{value.inspect} => #{!!value}"
end`,"inspect makes the value visible; !! converts truthiness into an explicit boolean."),n("Common mistake: using and/or for a value-producing condition","`and` and `or` have very low precedence, so `result = ready and valid` assigns `ready` to result and then evaluates `valid` separately. Use `&&` and `||` for expressions, and reserve the word forms for control flow. When in doubt, add parentheses or split the line.","warn"),s(["Predict the truthiness of every value in the array before running the example.","Rewrite `if !user` as `unless user`, then as a guard clause.","Write two conditions that differ only in precedence and explain the result of each."]),o(["Run the output example and mark which lines end with a newline.","Change score to 59 and predict both branches before running.","Answer the retrieval prompt without looking.","Solve the linked problem and test the exact age boundary.","Explain why a guard clause is easier to read than nested ifs."]),t('What does !!"false" return?',["false","true","nil","an error"],1,'The string "false" is truthy; ! turns it into false, and the second ! turns it back into true.'),n("Write the rule before the branch","A condition is easier to trust when you can name it. If the expression is longer than a short phrase, extract a predicate such as adult? or member?. The branch then reads like the policy.","note"),i("sections 2.3\u20132.4")],checkpoint:l("Set score to 72. Print pass when the score is at least 60, otherwise print retry.",`score = 72
# choose the branch`,"pass",["Use an if/else with score >= 60.","Only one branch should print."],`score = 72
if score >= 60
  puts "pass"
else
  puts "retry"
end`),problem:"rm-club-entry"},{id:"rm-06-string-iteration",title:"String methods and iteration",summary:"Read method names as contracts, walk a string one character at a time, and build a palindrome detector.",level:"beginner",minutes:80,language:"ruby",tags:["Ruby","Strings","Iteration"],objectives:["Use predicate and bang method names correctly.","Iterate over characters with each_char.","Combine normalization and comparison into a small method."],sections:[e("Ruby method names carry grammar. A question mark means the method answers a yes/no question; a bang signals a more dangerous or mutating variant; no punctuation usually means a normal transformation. That convention is not enforced by the parser, but good Ruby follows it because it lets the call site read like a sentence."),a(String.raw`word = "level"
puts word.include?("eve")
puts word.start_with?("lev")
puts word.chars.join("-")

word.each_char do |character|
  print character.upcase
end
puts`,"each_char hands you one character at a time. chars returns an array when you need array methods."),e("A palindrome is a useful small program because it combines several habits: normalize the input, define the comparison, and test the boundary. Remove case and non-letters first, then compare the normalized string with its reverse. The method is short because each step has one job."),t("Which call changes the receiver in place?",["word.upcase","word.upcase!",'word.include?("x")',"word.chars"],1,"The bang version may mutate the receiver. The others return a new value or a boolean."),r("Why can a method named `valid?` be easier to use than a method named `check`? What does the question mark promise?","The question mark promises a boolean answer, so the call site reads as a condition: `if valid?`. `check` could return a boolean, a string, or nothing. The name is part of the interface; consistency reduces the amount of code a reader must hold in working memory."),a(String.raw`word = "café"
p word.length
p word.bytesize
p word.chars
p word.each_char.to_a`,"length counts characters; bytesize counts UTF-8 bytes. chars and each_char.to_a both give you characters, but one is eager and one is an enumerator."),n("Common mistake: assuming one byte is one character","A UTF-8 character can use several bytes. Indexing a string gives you a byte, while `chars` gives you characters. For ASCII the difference is invisible, which is exactly why it surprises you later. Choose `each_char` or `chars` when the unit is a character.","warn"),s(["Add an emoji to the word and compare `length`, `bytesize`, and the number of characters.","Rewrite the uppercase walk with `chars.map` and join the result.","Write a method that returns the middle character of an odd-length string."]),o(["Run the character walk and then replace each_char with chars.map.","Predict what include? returns before running it.","Answer the retrieval prompt from memory.","Solve the linked palindrome problem and test an empty string.","Write a one-sentence rule for when you reach for chars instead of each_char."]),t("What does each_char return?",["An array of characters","The original string","nil","A boolean"],1,"Like each, each_char returns the receiver after yielding each character."),n("A method is a promise","The name should predict the return value. If a method sometimes returns a string and sometimes returns nil for the same kind of input, the caller has to remember a hidden story. Make the story explicit in the name or the documentation.","note"),i("sections 2.5\u20132.6")],checkpoint:l("Write a predicate that ignores case and punctuation, then print true for the phrase Never odd or even.",`def palindrome?(text)
  # normalize and compare
end

puts palindrome?("Never odd or even")`,"true",["downcase the text, remove characters that are not letters or digits, then compare with reverse.","A predicate method can end with a question mark in Ruby."],`def palindrome?(text)
  clean = text.downcase.gsub(/[^a-z0-9]/, "")
  clean == clean.reverse
end

puts palindrome?("Never odd or even")`),problem:"rm-palindrome"}];var k=[{id:"rm-07-arrays",title:"Arrays: split, index, slice",summary:"Turn text into an ordered list, address positions from both ends, and take exactly the slice you mean.",level:"beginner",minutes:80,language:"ruby",tags:["Ruby","Arrays"],objectives:["Split a string into an array of words.","Use positive and negative indexes.","Read a slice with a start and a length."],sections:[e("An array is an ordered collection with an index for every position. Ruby indexes from zero, and negative indexes count backward from the end. That one rule explains first, last, and most of the surprising answers you will meet while learning."),a(String.raw`words = "ruby makes hard ideas simple".split
p words
puts words[0]
puts words[-1]
p words[1, 2]
p words[1..3]
puts words.first
puts words.last`,"split without an argument splits on whitespace. A comma slice takes a start and a length; a range uses two endpoints."),e("A slice is a new array; it does not remove anything from the original. That distinction matters when you build a pipeline: words[1, 2] is data you can pass onward, while words still holds the whole sentence. Prefer named variables when a slice represents a meaningful part of the input."),t('What is ["a", "b", "c"][-1]?',['"a"','"b"','"c"',"nil"],2,"A negative index counts from the end, so -1 is the last element."),r("Explain the difference between `words[1]`, `words[1, 2]`, and `words[1..2]` without running them.","`words[1]` returns the single element at index 1. `words[1, 2]` starts at index 1 and takes two elements. `words[1..2]` is a range and includes both endpoints, also returning two elements here. The comma form uses a length; the range form uses an ending index."),a(String.raw`words = %w[alpha beta gamma delta]
p words[1..2]
p words[-2, 2]
words[1, 2] = ["B", "C"]
p words`,"A range uses two endpoints; a comma slice uses a start and a length. Slice assignment can replace a middle section."),n("Common mistake: reading a length as an ending index","`words[1, 2]` starts at 1 and takes two elements. `words[1..2]` starts at 1 and ends at 2, also two elements here. Change the numbers and the two forms diverge. Say \u201Cstart and length\u201D or \u201Cstart and end\u201D out loud before you type.","warn"),s(["Take three different slices of the same array and label each as index, length, or range.","Replace the middle two words with one word using slice assignment.","Try an out-of-range index and explain why nil is a value, not an empty string."]),o(["Split a sentence into words and print the first, last, and middle slice.","Try a start outside the array and explain the result.","Answer the retrieval prompt before revealing it.","Solve the linked slice problem and test a zero length.","Write one rule for choosing an index, a length, or a range."]),t("What does words[10] return when the array has four elements?",["An error","nil","the last element","an empty array"],1,"Out-of-range indexes return nil. You can choose a default or guard the access when nil would be a bug."),i("sections 3.1\u20133.3")],checkpoint:l("Split the sentence into words, then print the second word, the last word, and the first two words joined by a space.",`words = "one two three".split
# print second, last, and first two`,`two
three
one two`,["Remember that indexes start at zero.","slice(0, 2) returns the first two words."],`words = "one two three".split
puts words[1]
puts words[-1]
puts words[0, 2].join(" ")`),problem:"rm-word-slice"},{id:"rm-08-array-toolbox",title:"Sort, push, pop, join",summary:"Use the array methods that replace most hand-written loops, and learn which ones change the receiver.",level:"beginner",minutes:80,language:"ruby",tags:["Ruby","Arrays","Sorting"],objectives:["Sort and reverse a list.","Use push, pop, shift, and unshift correctly.","Join an array into display text."],sections:[e("Arrays ship with a toolbox. sort orders comparable values, sort_by orders by a computed key, reverse flips the order, and join turns a list into text. Learn the return value of each method: some mutate, some return a new array, and some return the removed element."),a(String.raw`scores = [72, 95, 88]
puts scores.sort.join(", ")
puts scores.sort.reverse.join(", ")

stack = ["first", "second"]
stack.push("third")
puts stack.pop
puts stack.join(" | ")

words = ["ruby", "rails", "ruby"]
p words.uniq
p words.compact`,"pop removes and returns the last element. uniq and compact return new arrays."),e("sort_by is usually clearer than sort when the ordering key is not the value itself. For a leaderboard, sort by negative score to put the highest first, then by name for stable ties. The block tells the whole story, and the original collection stays unchanged."),t("What does pop return?",["The whole array","The first element","The removed last element","nil always"],2,"pop removes the last element and returns it. shift does the same at the front."),r("When would you use `sort_by` instead of `sort`, and what does the block need to return?","Use `sort_by` when the ordering depends on a property or a computed key. The block returns the key to sort by; Ruby compares those keys. Returning an array such as `[-score, name]` gives you a primary and a tie-breaker ordering."),a(String.raw`scores = [72, 95, 88]
p scores.sort
p scores
scores.sort!
p scores`,"sort returns a new array; sort! changes the receiver. Print the original after each call to see the difference."),n("Common mistake: sorting in the wrong direction by accident","Ruby sorts ascending by default. For a leaderboard, `sort.reverse` is easy to read; `sort_by { |row| -row.score }` is better when the key is computed. Do not negate a string to reverse it; return an array of keys or use a comparison that states the rule.","warn"),s(["Sort the scores ascending and descending, then print the original after each version.","Sort words by length, then alphabetically for ties.","Use `push`, `pop`, and `join` to turn an array into a sentence."]),o(["Run the array toolbox and print the array after each mutating call.","Sort a list twice: once by value and once by length.","Answer the retrieval prompt from memory.","Solve the leaderboard problem and test a tie.","Write one sentence about why mutating and non-mutating methods need different names in your head."]),t("Which method adds an element to the end of an array?",["push","pop","shift","join"],0,"push appends one or more elements. The shovel operator << does the same job."),n("Prefer a key to a clever comparison","A sort block full of branches is hard to debug. Return a simple key and let Ruby compare it. If one key is not enough, return an array of keys in priority order.","note"),i("section 3.4")],checkpoint:l("Sort the scores from highest to lowest and print them separated by a comma and a space.",`scores = [72, 95, 88]
# sort, reverse, join`,"95, 88, 72",["sort ascending, then reverse.","join takes the separator as an argument."],`scores = [72, 95, 88]
puts scores.sort.reverse.join(", ")`),problem:"rm-leaderboard"},{id:"rm-09-array-iteration",title:"Array iteration and the first boss fight",summary:"Replace index bookkeeping with each, map, select, and reduce, then combine them into a readable pipeline.",level:"beginner",minutes:80,language:"ruby",tags:["Ruby","Arrays","Enumerable","Boss fight"],objectives:["Choose each, map, select, or reduce by intent.","Explain what each returns.","Read a short enumerable chain aloud."],sections:[e("Most loops are one of four ideas: visit every item, transform every item, keep some items, or fold the list into one value. Ruby gives each idea a name. When you can name the shape of the work, the loop almost writes itself and the reader does not have to track an index."),a(String.raw`numbers = [1, 2, 3, 4, 5, 6]
puts numbers.map { |n| n * n }.inspect
puts numbers.select(&:even?).inspect
puts numbers.reduce(0) { |sum, n| sum + n }

numbers.each_with_index do |number, index|
  puts "#{index + 1}: #{number}"
end`,"map transforms, select keeps, reduce folds. each_with_index adds position when the position is part of the answer."),e("A chain is readable when each step has one job: keep the valid items, transform them, then total them. If a chain becomes a puzzle, name an intermediate value. Readable Ruby is not about writing the shortest line; it is about making the data flow obvious."),t("What does each return?",["A new array of block results","The original collection","nil","The last block value"],1,"each returns its receiver. Use map when you need the transformed array."),r("Explain the difference between map, select, and reduce using a sentence for each. Include what the block receives and what the method returns.","`map` transforms every item and returns a new array of block results. `select` keeps items whose block result is truthy and returns a new array. `reduce` carries an accumulator through the collection and returns the final accumulator, such as a sum."),a(String.raw`numbers = [1, 2, 3, 4]
squares_of_evens = numbers.each_with_object([]) do |number, result|
  result << number * number if number.even?
end
p squares_of_evens
p numbers.sum`,"each_with_object carries an explicit result container. sum is the short form when the operation is addition."),n("Common mistake: using each when you wanted the results","`each` returns the original collection. If you build an array inside the block and forget to return it, the chain continues with the input, not the output. Use `map` for transformation, `select` for filtering, and `each_with_object` when you need a different container.","warn"),s(["Rewrite the squares-of-evens example with `select` and `map`, then compare the two versions.","Print the running total after each number with `each`.","Explain why `numbers.each { |n| n * 2 }` does not change numbers."]),o(["Run the four operations and change the numbers.","Rewrite the reduce as a sum and explain why the initial value matters.","Answer the retrieval prompt before revealing the answer.","Solve the numbered-list problem twice: once with each_with_index, once with map.with_index.","Complete the boss fight: explain the whole chain out loud without reading the code."]),t("Which method keeps only the values that satisfy a condition?",["map","select","reduce","each_with_index"],1,"select returns the items for which the block is truthy."),n("Boss fight \xB7 stage 1","You now have the core vocabulary: values, strings, arrays, iterations, conditions, methods, and a web boundary. Before moving on, solve one problem without hints and explain your solution in three sentences. That explanation is the real checkpoint.","warn"),i("section 3.5 and a stage-one review")],checkpoint:l("Print the running total after each number in [2, 4, 6]. Put each total on its own line.",`numbers = [2, 4, 6]
total = 0
# add each number and print the new total`,`2
6
12`,["Keep total outside the block.","Add first, then puts inside the block."],`numbers = [2, 4, 6]
total = 0
numbers.each do |number|
  total += number
  puts total
end`),problem:"rm-numbered-list"}];var x=[{id:"rm-10-math-time",title:"Math and Time",summary:"Use Ruby\u2019s numeric toolbox and make time concrete, testable, and readable.",level:"intermediate",minutes:80,language:"ruby",tags:["Ruby","Math","Time"],objectives:["Use Math module methods and rounding deliberately.","Create and format a Time value.","Measure a duration without relying on the wall clock in tests."],sections:[e("Ruby\u2019s numeric objects know more than arithmetic. Math adds square roots, trigonometry, and constants. Time turns an instant into a value you can compare, format, and subtract. Both are ordinary objects, which means you can inspect them in the REPL before you build a feature around them."),a(String.raw`puts Math.sqrt(81)
puts Math::PI.round(4)
puts 7.8.floor
puts 7.2.ceil
puts Time.at(0).utc.strftime("%Y-%m-%d %H:%M")
puts (Time.at(90) - Time.at(0)).to_i`,"Time.at(0) is a fixed instant, so this example is deterministic. The difference between two Times is measured in seconds."),e("A timestamp is data; a formatted date is display. Keep them separate. Store the instant, format only at the edge, and use UTC for tests and logs unless the user\u2019s time zone is part of the requirement. A fixed Time.at value makes a test reproducible; Time.now makes it depend on when the test runs."),t("Which call gives the largest integer less than or equal to 7.8?",["7.8.ceil","7.8.floor","7.8.round","Math.sqrt(7.8)"],1,"floor moves down; ceil moves up; round chooses the nearest integer."),r("Why should a test avoid calling Time.now directly when it checks a date calculation?","`Time.now` changes every time the test runs, so the expected value can drift across a second, minute, or day boundary. Pass a fixed time into the calculation, or build the value with `Time.at`, so the test has one known input and one stable output."),a(String.raw`seconds = 3663
hours, rest = seconds.divmod(3600)
minutes, secs = rest.divmod(60)
puts format("%02d:%02d:%02d", hours, minutes, secs)`,"divmod returns the quotient and remainder together, which keeps the unit conversion readable."),n("Common mistake: measuring with the wall clock in a test","A test that calls `Time.now` depends on the moment it runs. Pass a fixed instant into the method, or build it with `Time.at`. The production caller can still pass `Time.now`; the test passes a value it controls. The boundary is the input, not the clock.","warn"),s(["Convert 3663 seconds with divmod and with separate division and modulo; compare the results.","Print the same instant in UTC and in a fixed offset, then explain which one belongs in a log.","Write a method that accepts a Time and returns only its UTC date."]),o(["Run the math and time example, then print the same instant in UTC and local time.","Change the duration to 3663 seconds and predict the formatted result.","Answer the retrieval prompt from memory.","Solve the duration problem and test zero, one minute, and one hour.","Write one sentence about which values should be stored and which should be formatted."]),t("What does subtracting two Time objects return?",["A string","A number of seconds","A new Time zone","An error"],1,"Time subtraction returns a numeric difference in seconds, which you can round or format."),i("sections 4.1\u20134.2")],checkpoint:l("Print the UTC date for the Unix epoch in YYYY-MM-DD form.",`instant = Time.at(0)
# format the date in UTC`,"1970-01-01",["Call utc before strftime.",'strftime("%Y-%m-%d") formats year, month, and day.'],`instant = Time.at(0)
puts instant.utc.strftime("%Y-%m-%d")`),problem:"rm-duration"},{id:"rm-11-regex",title:"Regular expressions without fear",summary:"Describe a text pattern, capture the useful part, and replace text without writing a character-by-character parser.",level:"intermediate",minutes:80,language:"ruby",tags:["Ruby","Regular expressions","Text"],objectives:["Match and capture with a regular expression.","Use scan and gsub for repeated work.","Prefer anchors and explicit character classes over wishful patterns."],sections:[e("A regular expression is a small language for describing text. It is useful when the shape of the text is stable, such as a date, an email address, or a key/value line. It is dangerous when the shape is fuzzy: a clever pattern can look correct while quietly accepting the wrong input. Start with the smallest pattern that expresses the rule."),a(String.raw`line = "Ada: ada@example.com"
match = line.match(/(\w+):\s+(\S+)/)
p match[1]
p match[2]

p "a1 b22 c333".scan(/\d+/)
puts "  ruby   rails ".strip.split(/\s+/).join("-")

date = "2026-01-02"
puts date.gsub(/(\d{4})-(\d{2})-(\d{2})/, '\3/\2/\1')`,"Parentheses capture; \\d means a digit; \\s means whitespace; + means one or more."),e("Anchors make a pattern honest. Without \\A and \\z, a match can succeed on a fragment of a longer string. When validating input, anchor the whole value. When searching inside prose, do not anchor. Decide which job you are doing before writing the pattern."),t("What does \\d+ match?",["One optional digit","One or more digits","A decimal point","Any word character"],1,"\\d matches a digit and + requires at least one, so the pattern matches a run of digits."),r("When should you anchor a regular expression, and what bug does an anchor prevent?","Anchor with `\\A` and `\\z` when the whole string must match a format, such as a date or an identifier. Without anchors, a pattern can match a small valid fragment inside a larger invalid string. Use unanchored patterns only when a substring match is the actual requirement."),a(String.raw`html = '<a href="/docs">Docs</a><a href="/about">About</a>'
p html.scan(/href="([^"]+)"/).flatten
p html.match(/href="([^"]+)"/)[1]
p "a1 b22 c333".scan(/\d+/)`,"scan finds every match. match returns the first match object; [1] is its first capture. Characters inside a character class are not special in the same way."),n("Common mistake: letting a pattern match a fragment","Without `\\A` and `\\z`, a date pattern can match the valid prefix of an invalid string. Anchor when the whole value must have a shape. Leave the pattern unanchored only when a substring search is the requirement. State which one you mean before writing the regex.","warn"),s(["Write one anchored and one unanchored version of the same date check; find an input that distinguishes them.","Capture the key and value from a `key=value` line, then print both captures.","Replace every run of whitespace with one space using gsub."]),o(["Run the capture example and print the full match as well as the captures.","Change the date to an invalid value and explain why the pattern may still match.","Answer the retrieval prompt before revealing it.","Solve the email problem and test repeated addresses with different case.","Write a strict pattern for one format you use, and one sentence about what it rejects."]),t("Which method returns every non-overlapping match of a pattern?",["match","scan","gsub","split"],1,"scan collects all matches. gsub replaces them; match returns the first match object."),n("Readable beats clever","A pattern that needs a comment to explain it is still allowed, but it should be rare. Name the pattern, test the accepted and rejected examples, and keep the surrounding code simple.","note"),i("section 4.3, including splitting on regexes")],checkpoint:l("Normalize the whitespace in the phrase so the words are joined by single hyphens.",`phrase = "  ruby   makes   hard  ideas simple "
# strip, split on whitespace, join with hyphens`,"ruby-makes-hard-ideas-simple",["strip removes the edges before split.","split(/\\s+/) handles one or more whitespace characters."],`phrase = "  ruby   makes   hard  ideas simple "
puts phrase.strip.split(/\\s+/).join("-")`),problem:"rm-extract-emails"},{id:"rm-12-hashes",title:"Hashes, symbols, nested data",summary:"Store named values, choose a safe lookup, and turn a flat list into a useful index.",level:"intermediate",minutes:80,language:"ruby",tags:["Ruby","Hashes","Symbols"],objectives:["Use symbol keys and read with brackets or fetch.","Work with nested hashes without losing the shape.","Count and group data with tally and group_by."],sections:[e("A hash maps keys to values. Symbols such as :ruby are lightweight names, which makes them the usual choice for keys. A hash is not ordered by insertion in the way an array is indexed, but Ruby preserves insertion order when you iterate, which is useful for reports and predictable output."),a(String.raw`stock = { ruby: 3, rails: 2 }
puts stock[:ruby]
p stock.fetch(:git, 0)
p stock.transform_values { |count| count * 2 }

profile = {
  name: "Ada",
  skills: { ruby: "strong", sql: "working" }
}
puts profile[:skills][:ruby]

words = %w[to be or not to be]
p words.tally`,"fetch lets you choose a default. transform_values returns a new hash. tally counts repeated values."),e("Use brackets when missing data is normal, and fetch when missing data is a bug. The difference is not style; it is where the failure happens. A missing key at the boundary should produce a useful error or a deliberate fallback, not a nil that travels three methods before exploding."),t("Which lookup raises when the key is missing?",["hash[:missing]","hash.fetch(:missing)","hash.dig(:missing)","hash.key?(:missing)"],1,"fetch raises KeyError unless you provide a default. Brackets return nil."),r("Explain the difference between `[]`, `fetch`, and `fetch` with a default. When is each appropriate?","`[]` returns nil for a missing key, which is fine when absence is expected. `fetch` raises KeyError, which is useful when the key is required and a missing value is a bug. `fetch(key, default)` returns the default instead of raising, which is useful for optional configuration."),a(String.raw`profile = { name: "Ada", skills: ["ruby", "sql"] }
p profile.dig(:skills, 0)
p profile.fetch(:missing, "n/a")
p profile.key?(:name)
p profile.dig(:missing, :anything)`,"dig walks nested data and returns nil when a step is missing. fetch chooses its own fallback."),n("Common mistake: mixing string and symbol keys",'`{name: "Ada"}` uses the symbol `:name`, while `{"name" => "Ada"}` uses the string `"name"`. `profile[:name]` and `profile["name"]` are different lookups. Pick one convention at the boundary\u2014often strings for JSON and symbols for internal Ruby\u2014and convert deliberately.',"warn"),s(["Build the same profile with string keys and read it correctly.","Use dig to retrieve a nested value and to survive a missing branch.","Count words with tally, then sort the counts by frequency."]),o(["Build a three-key hash and read it with brackets and fetch.","Add a nested hash and print one inner value.","Answer the retrieval prompt from memory.","Solve the word-index problem and test an empty list.","Write one sentence about why a symbol is a good key name but a poor user-facing label."]),t("What does words.tally return?",["An array of words","A hash of value-to-count","A sorted array","The most common word"],1,"tally counts each distinct value and returns a hash."),i("sections 4.4\u20134.5 and the unique-words application")],checkpoint:l("Count the votes and print the count for ruby as ruby=2.",`votes = ["ruby", "rails", "ruby"]
# tally, then print ruby=count`,"ruby=2",["tally returns a hash.",'Read the count with the string key "ruby".'],`votes = ["ruby", "rails", "ruby"]
counts = votes.tally
puts "ruby=#{counts["ruby"]}"`),problem:"rm-word-index"}];var R=[{id:"rm-13-methods",title:"Methods with intent",summary:"Give a calculation a name, choose the right argument style, and fail at the boundary instead of three calls later.",level:"intermediate",minutes:80,language:"ruby",tags:["Ruby","Methods"],objectives:["Define methods with defaults, keyword arguments, and splats.","Use implicit return and early guards.","Validate input where it enters a method."],sections:[e("A method gives a name to a calculation and a boundary around it. Good methods have one job, a name that predicts the return value, and a small number of arguments. Ruby is permissive about argument styles, so the design work is choosing the style that makes the call site obvious."),a(String.raw`def greet(name = "friend")
  "Hello, #{name}!"
end

def area(width:, height: 1)
  width * height
end

def total(*numbers)
  numbers.sum
end

def half(number)
  raise ArgumentError, "number required" unless number.is_a?(Numeric)
  number / 2.0
end

puts greet
puts greet("Ada")
puts area(width: 3, height: 4)
p total(1, 2, 3)
puts half(9)`,"Keyword arguments make a call read like labelled data. A splat collects any number of positional arguments."),e("The last expression is returned automatically. A guard clause can leave early when the input cannot be handled. Raise a specific exception at the boundary, or return a deliberate sentinel when absence is part of the contract. Do not let a nil drift into arithmetic and become a confusing NoMethodError later."),t("What does a Ruby method return when it has no explicit return?",["nil","the last expression","the first argument","true"],1,"Ruby returns the value of the last expression evaluated."),r("Why use a keyword argument instead of a positional boolean in a method call such as `publish(true, false)`?","A keyword argument names the meaning at the call site: `publish(public: true, notify: false)`. Two bare booleans are easy to swap, and the reader has to look up the method signature. Keywords trade a little verbosity for a call that documents itself."),o(["Call each method with valid input, then break one argument and read the error.","Add a default to area and call it with only width.","Answer the retrieval prompt from memory.","Solve the grade problem and test every boundary.","Write a one-sentence rule for when an input deserves a raise."]),t("What does a guard clause do?",["Repeats the method","Leaves early when a condition is already decided","Rescues every exception","Creates a new object"],1,"A guard removes an easy or invalid case before the main path, keeping the main path flat."),n("Common mistake: a positional boolean at the call site","`publish(true, false)` is impossible to read without opening the method. Two booleans are also easy to swap. Prefer `publish(public: true, notify: false)` so the call documents itself. If a method needs three positional flags, it is usually two methods waiting to happen.","warn"),s(['Rewrite `greet("Ada", true)` as a keyword call and read both versions aloud.',"Call `area(width: 3)` and then `area(3)`; explain the error in one sentence.","Add a guard to `half` for a negative number and choose whether zero is valid.","Write a method with one required and two optional keywords; call it three ways."]),i("sections 5.1\u20135.2")],checkpoint:l("Write safe_divide so it returns nil when the divisor is zero. Print nil, then 2.5.",`def safe_divide(a, b)
  # return nil for zero, otherwise divide
end

p safe_divide(10, 0)
p safe_divide(10.0, 4)`,`nil
2.5`,["Check b before dividing.","Use a float for the second call so the result is 2.5."],`def safe_divide(a, b)
  return nil if b.zero?
  a.to_f / b
end

p safe_divide(10, 0)
p safe_divide(10.0, 4)`),problem:"rm-grade"},{id:"rm-14-chaining",title:"Method chaining and pipelines",summary:"Make a data transformation read from left to right, and know when a chain has become a puzzle.",level:"intermediate",minutes:80,language:"ruby",tags:["Ruby","Methods","Chaining"],objectives:["Build a short transformation pipeline.","Use then to name an intermediate value.","Recognise when to extract a method instead of adding another link."],sections:[e("Method chaining works because each method returns an object that can receive the next message. A good chain reads like a recipe: split, clean, remove duplicates, sort, join. A bad chain reads like a sentence with too many clauses. The goal is not the shortest chain; it is the clearest data flow."),a(String.raw`raw = " Ruby, rails ,ruby "
tags = raw.split(",")
           .map(&:strip)
           .reject(&:empty?)
           .uniq
           .sort
p tags

summary = tags.then { |list| list.join(" | ") }
puts summary

enriched = tags.tap { |list| puts "count=#{list.length}" }
p enriched`,"then passes the receiver into the block. tap runs a side effect and returns the receiver unchanged."),e("When a chain needs a comment to explain the middle, name the middle. A local variable or a small method turns hidden intermediate data into something a reader can inspect. That is also where you put a breakpoint or a test. Readable code is not a contest for the fewest lines."),t("What does `value.then { |v| v * 2 }` return?",["The original value","The block result","nil","A new proc"],1,"then yields the receiver and returns the block result."),r("How do you decide whether to keep a method chain or split it into named intermediate values?","Keep the chain when each step has one obvious job and the whole line reads as a single transformation. Split it when a step needs explanation, when two steps depend on the same intermediate, when you need to inspect or test the middle, or when the chain no longer fits on one screen. Naming the intermediate turns implicit data into a visible idea."),o(["Run the chain and then insert a tap in the middle to inspect the value.","Rewrite the chain with named variables and compare readability.","Answer the retrieval prompt before revealing it.","Solve the tag-cleaning problem and test blank and duplicate tags.","Write one sentence about the cost of an extra link in a chain."]),t("Which method is best for observing a value without changing it?",["then","tap","map","select"],1,"tap performs a side effect and returns the receiver unchanged."),n("Common mistake: using tap when you meant then","`tap` returns the receiver; `then` returns the block result. A chain that needs the transformed value but uses `tap` silently keeps passing the old object. If the next link receives the wrong shape, check which of these two methods is in the middle.","warn"),s(["Replace `then` with `tap` in the summary line and print the class of the result.","Insert a `tap` before and after `uniq`; predict both counts before running.","Rewrite the chain with three named variables, then shorten it again without losing a step.","Build a five-link chain that cleans a list of email addresses; stop when a step needs a comment."]),i("section 5.3")],checkpoint:l("Split, trim, lowercase, deduplicate, and sort the tags, then print them joined by a comma and a space.",`raw = " Ruby, rails, ,Ruby "
# build the clean tag list and print it`,"rails, ruby",["Split on commas before trimming.","reject(&:empty?) removes the blank tag."],`raw = " Ruby, rails, ,Ruby "
clean = raw.split(",").map { |tag| tag.strip.downcase }.reject(&:empty?).uniq.sort
puts clean.join(", ")`),problem:"rm-clean-tags"},{id:"rm-15-blocks",title:"Blocks and yield",summary:"Pass behaviour into a method, let the caller decide what happens, and use block_given? to keep an API honest.",level:"intermediate",minutes:80,language:"ruby",tags:["Ruby","Blocks","Methods"],objectives:["Write a method that yields to a block.","Use block_given? for an optional block.","Explain why each and map are block-based APIs."],sections:[e("A block is a chunk of code passed to a method. The method decides when to run it. That division of labour is the heart of Ruby style: the method owns the structure, and the caller owns the action. each, map, select, and reduce are all built on this idea."),a(String.raw`def twice
  yield
  yield
end

twice { puts "again" }

def with_total(items)
  total = items.sum
  yield total if block_given?
  total
end

result = with_total([2, 3, 5]) { |total| puts "total=#{total}" }
p result`,"yield runs the block. block_given? tells the method whether the caller supplied one."),e("A block can take parameters. The method sends values to the block with yield, and the block names them between vertical bars. This is how iteration feels like a language feature even though it is just a method call. When you write your own yield-based method, document what the block receives."),t("What does yield do inside a method?",["Defines a new method","Runs the block supplied by the caller","Returns from the method","Creates a new array"],1,"yield transfers control to the block, then returns to the method with the block result."),r("Explain the division of responsibility between a method that yields and the block it receives. Use `each` as an example.","The method owns the traversal and decides when to yield each element. The block owns what to do with each element. In `each`, the array method walks the collection and yields one item at a time; the caller\u2019s block prints, accumulates, or performs a side effect. The method returns the original collection, not the block results."),o(["Run the twice example, then make the block print something different each time.","Remove the block from with_total and predict the result.","Answer the retrieval prompt without notes.","Solve the batching problem and test a final partial group.","Write one sentence about what a block should not need to know."]),t("What does block_given? return?",["The block object","true when a block was supplied","The number of block arguments","nil always"],1,"block_given? returns a boolean, which lets a method make the block optional."),n("Common mistake: yielding when no block was given","A bare `yield` with no block raises `LocalJumpError`. If the block is optional, guard the yield with `block_given?` and define what the method returns without one. If the block is required, say so in the method name or documentation and let the error be immediate.","warn"),s(['Call `twice` without a block, read the error, then add `return "no block" unless block_given?`.',"Write `each_with_index` yourself using `each` and `yield(item, index)`.","Change `with_total` to yield the count as a second block argument.","Write a method that yields only when the block returns truthy; decide what it returns when the block says stop."]),i("section 5.4, including yield")],checkpoint:l("Write three_times so it yields to the caller three times. Use it to print ruby on three lines.",`def three_times
  # yield three times
end

three_times { puts "ruby" }`,`ruby
ruby
ruby`,["3.times runs a block three times.","Inside three_times, yield once per iteration."],`def three_times
  3.times { yield }
end

three_times { puts "ruby" }`),problem:"rm-batch-items"}];var A=[{id:"rm-16-map",title:"Map: transform every item",summary:"Replace hand-written result arrays with map, and use flat_map when one input becomes many outputs.",level:"intermediate",minutes:80,language:"ruby",tags:["Ruby","Map","Enumerable"],objectives:["Use map to transform each element.","Distinguish map from each.","Use flat_map to flatten one level of nested results."],sections:[e("map answers one question: what should each item become? It returns a new array with one result per input, in the same order. The original array is untouched. That predictability is why map is one of the safest and most useful methods in Ruby."),a(String.raw`numbers = [1, 2, 3]
p numbers.map { |number| number * 2 }
p numbers.map(&:to_s)

sentences = ["one two", "three"]
p sentences.map(&:split)
p sentences.flat_map(&:split)

p numbers.map { |number| number.even? ? "even" : "odd" }`,"map keeps one result per input. flat_map concatenates the arrays returned by the block, flattening one level."),e("When the block returns an array for every input, map gives you an array of arrays. Sometimes that is exactly the shape you need; sometimes you want a flat list. flat_map is not a more advanced map; it is a different contract. Choose by the shape of the result you want, not by which method looks cleverer."),t("What does map return?",["The original array","A new array with one block result per element","Only the truthy results","A single accumulated value"],1,"map returns a new array of block results in input order."),r("Explain the difference between map and each, including what each returns. Why does that difference matter in a chain?","`map` returns a new array of block results. `each` returns the original collection after yielding each item. In a chain, map lets the next method receive transformed data; each leaves you with the original collection, so a following map or select would operate on the old values. Use each for side effects, map for transformation."),o(["Run the map example and print the original numbers to prove they are unchanged.","Change the block to return strings and inspect the new array.","Answer the retrieval prompt from memory.","Solve the price-formatting problem and test an empty list.","Write one sentence about when flat_map is the honest name for the job."]),t("Which method should you use when each input can produce zero, one, or many outputs and you want one flat array?",["map","flat_map","select","reduce"],1,"flat_map flattens one level of the arrays returned by the block."),n("Name the shape","Before writing a loop, say the shape out loud: transform every item, keep some items, or fold to one value. The method name follows from the shape. This one habit removes most index bugs.","note"),n("Common mistake: map with a side effect","`map { |x| puts x }` returns an array of nils, one per item, because `puts` returns nil. If you only want the printing, use `each`. If you want the transformed values, make the block return them. The block result is the contract.","warn"),s(['Turn `["a", "b"].map { |s| puts s }` into an each, then into a map that returns upcased strings.',"Map numbers to their squares, then flat_map words to their letters. Say the output shape before running.","Take an array of hashes and map each to one formatted line; test an empty array.","Write a map that returns nil for every item, then decide whether filter_map is the better tool."]),i("section 6.1")],checkpoint:l("Format the cents as prices with two decimal places, one per line.",`cents = [125, 5]
# map to strings, then print each one`,`$1.25
$0.05`,['Divide by 100.0 and use format("%.2f", value).',"puts an array prints each element on its own line."],`cents = [125, 5]
prices = cents.map { |amount| format("$%.2f", amount / 100.0) }
puts prices`),problem:"rm-format-prices"},{id:"rm-17-select",title:"Select: keep what matters",summary:"Filter a collection by a predicate, reject the inverse, and use filter_map when filtering and transforming are one decision.",level:"intermediate",minutes:80,language:"ruby",tags:["Ruby","Select","Enumerable"],objectives:["Use select and reject with blocks and symbol predicates.","Split a collection into matching and non-matching parts.","Use filter_map to parse only the valid rows."],sections:[e("select keeps the items for which the block is truthy. reject keeps the items for which it is falsey. They are the same decision viewed from opposite sides, so choose the one that reads as the positive rule. A predicate should answer a question, not perform a side effect."),a(String.raw`numbers = [1, 2, 3, 4, 5]
p numbers.select(&:even?)
p numbers.reject(&:even?)
p numbers.partition(&:even?)

rows = ["2026-01-02:deploy", "not a row", "2026-02-03:review"]
events = rows.filter_map do |row|
  match = row.match(/\A\d{4}-\d{2}-\d{2}:([a-z_]+)\z/)
  match && match[1]
end
p events`,"partition returns two arrays. filter_map drops falsey block results and keeps the truthy transformed values."),e("A predicate can be a symbol when the method takes no arguments and returns a boolean: &:even? is shorthand for a block that calls even?. Use the long form when the condition needs context, and extract a named predicate when the same rule appears twice. Filtering is where unclear domain rules become scattered bugs."),t("What does reject(&:even?) return?",["Only even numbers","Only odd numbers","A boolean","Two arrays"],1,"reject keeps the items for which the predicate is false, so it keeps the odd numbers."),r("When is `filter_map` clearer than calling `select` and then `map`? What does it assume about the block?","`filter_map` is clearer when one parse produces either a useful value or nothing, such as a valid row or nil. It assumes the block returns nil or false for rejected items and the desired value for kept items. It avoids a two-pass pipeline and keeps the accept-and-transform decision in one place."),o(["Run the filtering example and add a case where the predicate is false for every item.","Rewrite a select plus map as filter_map and check the result.","Answer the retrieval prompt before revealing it.","Solve the event-filtering problem and test a malformed row.","Write one sentence about why a filter should not mutate the collection."]),t("What does partition return?",["One array of matches","Two arrays: matches and non-matches","A hash of counts","nil"],1,"partition returns a pair of arrays, one for truthy block results and one for falsey results."),n("Common mistake: filtering with a side effect","A predicate should answer a question. If the block pushes to another array, mutates the item, or prints, the filter becomes a hidden loop. Keep the block pure, then use `each` separately for the side effect. This is what makes `select` easy to test and safe to reorder.","warn"),s(["Rewrite `numbers.select { |n| n.even? }` with `reject` and prove both arrays partition the input.","Filter valid emails, then filter invalid ones with the same predicate. Use `partition` to get both in one pass.","Turn a select-then-map into filter_map and compare the intermediate shapes.","Write a predicate that rejects nil, empty strings, and whitespace-only strings; test each case."]),i("section 6.2")],checkpoint:l("Keep only the even numbers and print them separated by commas.",`numbers = [1, 2, 3, 4]
# select even, join with commas`,"2,4",["select(&:even?) keeps the evens.",'join(",") has no space.'],`numbers = [1, 2, 3, 4]
puts numbers.select(&:even?).join(",")`),problem:"rm-valid-events"},{id:"rm-18-reduce",title:"Reduce and the stage-two boss fight",summary:"Fold a collection into one value, choose an honest initial value, and combine the whole enumerable toolkit.",level:"intermediate",minutes:80,language:"ruby",tags:["Ruby","Reduce","Enumerable","Boss fight"],objectives:["Use reduce with and without an initial value.","Choose an initial value that matches the operation.","Read a pipeline that maps, filters, and folds."],sections:[e("reduce carries an accumulator through a collection and returns the final accumulator. A sum starts at zero, a product starts at one, and a hash of counts starts empty. The initial value is not decoration; it defines the identity of the operation and prevents an empty collection from returning nil."),a(String.raw`p [1, 2, 3, 4].reduce(0) { |sum, number| sum + number }
p [2, 3, 4].reduce(1) { |product, number| product * number }

counts = %w[a b a].reduce(Hash.new(0)) do |hash, word|
  hash[word] += 1
  hash
end
p counts

p [1, 2, 3].reduce(:+)`,"The block receives the accumulator and the current item, and must return the next accumulator."),e("You can now read a complete data pipeline: select the valid rows, map them into the shape you need, and reduce the result to a total. Each step has one job. If a step needs two jobs, split it and name the intermediate. The stage-two boss fight is not a new syntax trick; it is a clear chain you can explain."),t("What is the result of [].reduce(0) { |sum, n| sum + n }?",["nil","0","an error","1"],1,"With an initial value, an empty collection returns that value. Without one, reduce returns nil."),r("Why does the initial value of reduce matter? Give examples for sum, product, and counting.","The initial value is the identity for the operation: 0 for addition, 1 for multiplication, and an empty hash for counting. It also defines what an empty collection returns. Without an initial value, an empty reduce returns nil, which can break code that expects a number or a hash."),o(["Run the reduce examples and change the initial value to see the effect.","Build a hash of counts from an array of words.","Answer the retrieval prompt from memory.","Solve the line-total problem and test empty arrays.","Boss fight: explain a select-map-reduce pipeline in three sentences without reading the code."]),t("Which initial value is correct for a product?",["0","1","nil","an empty array"],1,"One is the multiplicative identity. Starting at zero would make every product zero."),n("Boss fight \xB7 stage 2","You can now shape data instead of merely visiting it. The win condition is explanation: pick one problem, solve it without hints, and narrate why each enumerable method is there. If you cannot name a step\u2019s job, remove or split it.","warn"),n("Common mistake: forgetting to return the accumulator","The reduce block must return the next accumulator. A block ending in `hash[word] += 1` returns the new count, not the hash, so the next iteration receives an integer. Add `hash` as the last line, or use `each_with_object` when mutation is the point.","warn"),s(["Run a reduce whose block ends in `sum + n`; then add a stray `puts` after it and watch the accumulator change.","Build word counts with reduce, then with each_with_object. Compare which reads better.","Reduce an empty array with and without an initial value; print both results.","Write a select-map-reduce pipeline for total revenue, then split it into named steps and test each one."]),i("section 6.3, including its TDD application, and a stage-two review")],checkpoint:l("Multiply the numbers together with reduce and print the product.",`numbers = [2, 3, 4]
# reduce with a product identity`,"24",["Use an initial value of 1.","The block returns accumulator * number."],`numbers = [2, 3, 4]
puts numbers.reduce(1) { |product, number| product * number }`),problem:"rm-line-total"}];var _=[{id:"rm-19-objects",title:"Objects with state",summary:"Bundle data and behaviour into one value, keep the state private, and make the object pleasant to print.",level:"intermediate",minutes:80,language:"ruby",tags:["Ruby","Objects","Classes"],objectives:["Define a class with initialize and instance variables.","Expose readers instead of raw state.","Give an object a useful to_s."],sections:[e("An object is a small package of state and behaviour. The class is the blueprint; each instance gets its own copy of the instance variables. A well-designed object hides the details that callers should not depend on and exposes a small vocabulary for the job."),a(String.raw`class Book
  attr_reader :title, :pages

  def initialize(title, pages)
    @title = title
    @pages = pages
  end

  def long?
    pages > 300
  end

  def to_s
    "#{title}: #{pages}"
  end
end

book = Book.new("Dune", 412)
puts book
puts book.long?`,"attr_reader creates reader methods. @title and @pages belong to this instance."),e("Prefer the reader inside the class too. Calling pages rather than @pages gives the class one door to its own state, so a future change to how pages are computed does not have to be repeated everywhere. Keep writers rare; every writer is another place state can change."),t("Where does an instance variable live?",["In every object of the class","In the class only","On one object instance","In a local scope"],2,"Each object has its own instance variables. Class variables are shared, which is usually not what you want."),r("Explain the difference between a class and an instance, and why `attr_reader` is safer than exposing `@title` directly.","A class is the blueprint; an instance is one object built from it. `@title` is private state, while `attr_reader :title` defines a public method that returns it. The method gives the class a stable interface: it can later validate, format, or compute the value without every caller reaching into the variable."),o(["Create two books and print both.","Call long? on a short book and a long book.","Answer the retrieval prompt from memory.","Solve the counter problem and test zero ticks.","Write one sentence about which state should be readable and which should stay hidden."]),t("What does to_s affect?",["The object\u2019s class","How the object appears in string interpolation and puts","The object\u2019s instance variables","Whether the object can be copied"],1,"to_s is the human-facing string representation used by interpolation and puts."),n("Small surface, clear object","An object with three well-named public methods is easier to trust than one with fifteen. Start with readers, add behaviour, and only add a writer when another object genuinely needs it.","note"),n("Common mistake: attr_accessor by reflex","`attr_accessor` creates both a reader and a writer. Most objects need only a reader. A public writer lets any caller change state without the object\u2019s rules, which makes invariants impossible to protect. Start with `attr_reader`; add a deliberate method such as `update_pages` only when the change is part of the object\u2019s job.","warn"),s(["Create two Book objects and prove their instance variables are independent.","Add a `short?` predicate and a `summary` method; keep every new method to one job.","Change `to_s` to include the first letter of the title; predict the interpolation before running.","Design a `Playlist` object with three readers and one behaviour; do not add a writer."]),i("section 7.1")],checkpoint:l("Create a book with the title Dune and 412 pages, then print it using interpolation.",`class Book
  # readers, initialize, to_s
end

book = Book.new("Dune", 412)
# print the book`,"Dune: 412",["Initialize should store @title and @pages.","Define to_s and interpolate the object."],`class Book
  attr_reader :title, :pages

  def initialize(title, pages)
    @title = title
    @pages = pages
  end

  def to_s
    "#{title}: #{pages}"
  end
end

book = Book.new("Dune", 412)
puts "#{book}"`),problem:"rm-counter"},{id:"rm-20-classes",title:"Classes, inheritance, and composition",summary:"Share behaviour with super and modules, then choose composition when inheritance would lie about the relationship.",level:"intermediate",minutes:80,language:"ruby",tags:["Ruby","Classes","Inheritance","Modules"],objectives:["Subclass a class and call super.","Mix in a module for shared behaviour.","Choose composition over inheritance when the is-a claim is false."],sections:[e("Inheritance says one thing is a specialised kind of another. A Dog is an Animal; a Report is not a CSV writer. When the is-a sentence sounds false, composition is usually the honest design: give the object a collaborator instead of forcing it into a family tree."),a(String.raw`class Animal
  def initialize(name)
    @name = name
  end

  def speak
    "..."
  end

  def to_s
    "#{@name}: #{speak}"
  end
end

class Dog < Animal
  def speak
    "Woof"
  end
end

class Cat < Animal
  def speak
    super + " meow"
  end
end

puts Dog.new("Rex")
puts Cat.new("Milo")`,"The subclass overrides speak. super calls the parent version."),e("A module shares behaviour without claiming a family relationship. Include it when several unrelated classes need the same method. Modules are also namespaces, which keeps helper classes from colliding in a large program."),e("Ruby also lets you reopen a class and add a method to it. This is how the book adds a `palindrome?` method to `String`: the class is open, so the new behaviour is available on every string. Reopening a native class is powerful and easy to overuse. Add a method when it belongs to the type\u2019s vocabulary, namespace it when it does not, and never silently replace an existing method."),a(String.raw`class String
  def shout
    upcase + "!"
  end
end

puts "ruby".shout`,"Reopening String adds shout to every string in the program. Keep the addition small and well named."),t("What does super do in an overridden method?",["Creates a new object","Calls the parent implementation","Skips the method","Raises an error"],1,"super calls the same method on the superclass, passing the original arguments unless you specify otherwise."),r("When would you choose a module mixin over inheritance? Give a concrete example.","Use a module when several classes share behaviour but are not specialised versions of one another. For example, `Greeting` can be included in `Person` and `Robot`; both can greet, but neither is a kind of the other. Inheritance is for a genuine is-a relationship, such as `Dog < Animal`."),o(["Run the animal example and add one more subclass.","Call super with an explicit argument and observe the difference.","Answer the retrieval prompt before revealing it.","Solve the todo-report problem and test a done command for a missing item.","Write one sentence about a class relationship that would be a lie if modelled with inheritance."]),t("Which keyword mixes a module into a class as instance methods?",["extend","include","require","inherit"],1,"include adds the module\u2019s instance methods to the class."),n("Common mistake: inheritance for shared code alone","If the only reason for `class Report < CsvWriter` is to reuse `write`, the relationship is a lie: a report is not a kind of CSV writer. Extract a `CsvWriter` collaborator and give the report one. Use inheritance only when the is-a sentence is true and the subclass can stand in for the parent.","warn"),s(["Add a `Bird < Animal` subclass and override `speak`; call `super` with an explicit string.","Mix the same module into two unrelated classes and prove both respond to the method.","Refactor one inheritance example into composition; name the collaborator and its one job.","Write the is-a sentence for three class pairs and mark the ones that sound false."]),i("sections 7.2\u20137.4")],checkpoint:l("Include the Greeting module in Person so the person can greet with Hello, Ada.",`module Greeting
  # define greet using name
end

class Person
  # include Greeting and provide name
end

puts Person.new("Ada").greet`,"Hello, Ada",["The module method can call name.","attr_reader :name plus initialize are enough."],`module Greeting
  def greet
    "Hello, #{name}"
  end
end

class Person
  include Greeting
  attr_reader :name

  def initialize(name)
    @name = name
  end
end

puts Person.new("Ada").greet`),problem:"rm-todo-report"},{id:"rm-21-modules-errors",title:"Modules and exceptions",summary:"Share behaviour without inheritance, raise at the boundary, and rescue only the error you can handle.",level:"intermediate",minutes:80,language:"ruby",tags:["Ruby","Modules","Errors"],objectives:["Mix a module into a class.","Raise a specific exception with a useful message.","Rescue a known error and let unexpected errors surface."],sections:[e("A module can hold methods that several classes share. It can also act as a namespace for constants and classes. When you include a module, its instance methods become available on the including class. That is a narrow, useful form of code sharing."),a(String.raw`module Greeting
  def greet
    "Hello, #{name}"
  end
end

class Person
  include Greeting
  attr_reader :name

  def initialize(name)
    @name = name
  end
end

puts Person.new("Ada").greet`,"The class supplies name; the module supplies greet."),e("An exception stops the current path and travels upward until something rescues it. Raise a specific class with a message that names the problem. Rescue the error you expect, close to the operation that can fail, and let everything else keep its stack trace. A blanket rescue hides bugs."),a(String.raw`def half(number)
  raise ArgumentError, "number required" unless number.is_a?(Numeric)
  number / 2.0
end

begin
  puts half(10)
  puts half(nil)
rescue ArgumentError => error
  puts "Error: #{error.message}"
end`,"The rescue names the error class and the variable that holds it."),t("Which keyword starts handling an exception?",["raise","rescue","ensure","catch"],1,"rescue handles an exception; ensure always runs."),r("Why is `rescue StandardError` by itself usually a bad idea in application code?","It catches almost every runtime error, including programming mistakes, and turns them into the same fallback path. The real bug is hidden, the stack trace is lost, and the program may continue with invalid state. Rescue the specific error you can recover from, and let unexpected errors surface."),o(["Run the greeting module and include it in a second class.","Call half with a string and read the error message.","Answer the retrieval prompt from memory.","Solve the integer-parsing problem and test decimals and words.","Write one sentence about where a rescue belongs relative to the failure."]),t("When does an ensure block run?",["Only on success","Only on failure","Always, whether the block succeeds or raises","Never"],2,"ensure runs on the way out, which makes it useful for cleanup."),n("Fail at the boundary","Validate input where it enters your code. A clear ArgumentError at the door is easier to debug than a NoMethodError deep in a calculation.","note"),n("Common mistake: rescuing everything","A bare `rescue` catches `StandardError`, including typos and nil errors you did not plan for. That turns a bug into a quiet fallback and throws away the stack trace. Rescue the narrow error you can actually recover from, and let the rest crash loudly.","warn"),s(["Call `half(nil)` inside and outside a begin/rescue; compare the error and the stack trace.","Add an `ensure` that prints `done` on both the success and failure paths.","Write a method that raises `ArgumentError` for a blank name; test blank, whitespace, and valid input.","Replace a blanket rescue with a specific one and write down which error remains unhandled."]),i("section 7.5, plus the error-handling habits that make a module safe to use")],checkpoint:l("Write safe_divide so it returns nil for a zero divisor. Print nil, then 2.5.",`def safe_divide(a, b)
  # rescue the specific division error
end

p safe_divide(10, 0)
p safe_divide(10.0, 4)`,`nil
2.5`,["Rescue ZeroDivisionError.","Use a float dividend for the second call."],`def safe_divide(a, b)
  a / b
rescue ZeroDivisionError
  nil
end

p safe_divide(10, 0)
p safe_divide(10.0, 4)`),problem:"rm-parse-integer"}];var T=[{id:"rm-22-files",title:"Files without fear",summary:"Read and write small files, stream large ones, and let a block close the resource for you.",level:"intermediate",minutes:80,language:"ruby",tags:["Ruby","Files","IO"],objectives:["Write and read a file with one call.","Stream a file one line at a time.","Use File.open with a block so cleanup is automatic."],sections:[e("Files are how a program survives a restart. For a small note or configuration, File.write and File.read handle the whole thing. For a file that might be large, stream it one line at a time. The block form of File.open closes the handle even when the block raises, which is why it is the default habit."),a(String.raw`File.write("notes.txt", "Ada,3\nGrace,5\n")

text = File.read("notes.txt")
puts text

File.open("notes.txt", "r") do |file|
  file.each_line do |line|
    puts line.strip
  end
end`,"Run this in a local terminal. The browser sandbox has no writable project folder.",{runnable:!1}),e("A path is data. Keep it relative inside a project, pass an absolute path only at the edge, and never put a secret in a filename. When a file is missing, decide whether that is an error or a normal empty state. File.exist? can answer the question before you read; rescue can handle the race."),a(String.raw`rows = ["Ada,3", "Grace,5"]
total = rows.sum { |row| row.split(",").last.to_i }
puts total`,"The parse is the same whether the rows came from a file, a request, or a test."),t("Which form guarantees a file handle is closed after the block?",["File.read","File.open with a block","File.write","File.exist?"],1,"File.open with a block closes the handle when the block exits, including on error."),r("When would you stream a file line by line instead of calling File.read? What does streaming protect?","Stream when the file may be large, when you only need one pass, or when the first useful line should be processed before the whole file arrives. File.read keeps the entire contents in memory; each_line keeps only the current line, so memory stays bounded."),o(["Run the file example locally and inspect the file with a text editor.","Rewrite the parse to use each_line and a running total.","Answer the retrieval prompt from memory.","Solve the log-filter problem and test a malformed row.","Write one sentence about the failure you want when a required file is missing."]),t("What does File.read return?",["A File object","The whole file contents as a string","An array of lines only","nil always"],1,"File.read returns the contents as one string. split or each_line can then shape it."),n("Common mistake: reading a growing file into memory","`File.read` is perfect for a small config and dangerous for a log that may be gigabytes. `each_line` keeps only the current line in memory. If the first useful line should appear before the file ends, streaming is also the only interface that feels alive.","warn"),s(["Write a file with three lines, read it, and print each line with its number.","Rewrite the reader to stream with `File.foreach` and keep a running total.","Delete the file and call the reader; decide whether missing means empty, nil, or an error.","Write a parser that skips malformed rows and reports how many it skipped."]),i("section 9.1, reading from files")],checkpoint:l("Each row is name,amount. Print the total amount.",`rows = ["Ada,3", "Grace,5"]
# parse the last field of each row and total it`,"8",["split each row and take the last field.","Convert with to_i before adding."],`rows = ["Ada,3", "Grace,5"]
total = rows.sum { |row| row.split(",").last.to_i }
puts total`),problem:"rm-filter-logs"},{id:"rm-23-gems",title:"Gems, Bundler, and the lock file",summary:"Use the standard library first, add a gem deliberately, and make installs reproducible.",level:"intermediate",minutes:80,language:"ruby",tags:["Ruby","Gems","Bundler"],objectives:["Install and require a gem for an experiment.","Read a Gemfile and explain the pessimistic operator.","Run a project with bundle exec and commit the lock file."],sections:[e("Ruby\u2019s standard library is generous. Reach for it before adding a dependency. When a gem earns its place, install it for a quick experiment or declare it in a Gemfile for a project. A dependency is code you did not write, so it deserves a reason and a maintenance plan."),m(String.raw`gem install colorize
ruby -r colorize -e 'puts "hello".red'`,"A one-off experiment can use gem install. A project should use Bundler."),e("Bundler resolves the gems in a Gemfile and records the exact versions in Gemfile.lock. Commit the lock file so every machine and every deploy gets the same set. The ~> operator allows patch updates inside a named minor version, which is a useful default for libraries that follow semantic versioning."),a(String.raw`source "https://rubygems.org"

gem "rails", "~> 8.0"
gem "pg", "~> 1.5"
gem "puma", "~> 6.4"`,"This is Gemfile syntax, not executable Ruby. Run bundle install to resolve it.",{runnable:!1,language:"ruby"}),t("Which command runs a project command with the gems from Gemfile.lock?",["ruby","gem run","bundle exec","bundle new"],2,"bundle exec selects the locked versions before running the command."),r("Why commit Gemfile.lock? What can go wrong when a project ignores it?","The lock file records the exact resolved versions, including transitive dependencies. Committing it makes installs reproducible across machines and deploys. Without it, two installs can resolve different patch versions and produce a bug that only appears on one machine."),o(["Read a real Gemfile and identify the direct dependencies.","Explain what ~> 8.0 allows and what it forbids.","Answer the retrieval prompt before revealing it.","Solve the Gemfile-parsing problem and test a commented gem line.","Write one sentence about the last dependency you added and why it earned its place."]),t("What does bundle install write?",["A new Gemfile","Gemfile.lock","A Ruby file","A database"],1,"Bundler writes the resolved dependency graph to Gemfile.lock."),n("Dependencies are a budget","Every gem adds install time, upgrade work, and a security surface. Prefer the standard library, read the gem\u2019s documentation, and pin deliberately.","note"),n("Common mistake: installing without locking","`gem install` puts a version on your machine; it does not make the project reproducible. A Gemfile plus Gemfile.lock records the exact graph, and `bundle exec` runs against it. Two developers without a lock file can run different patch versions of the same dependency and see different bugs.","warn"),s(["Read a Gemfile and list direct versus transitive dependencies.","Explain what `~> 1.5` allows, what it forbids, and why `>=` is a weaker default.","Add a test-only gem group and write the command that installs without production gems.","Break a version constraint on purpose and read Bundler\u2019s resolution error."]),i("section 8.1 and the Bundler workflow")],checkpoint:l("From these gem lines, print the names in alphabetical order on one line.",`gems = ["rails 8.0", "pg 1.5", "puma 6.4"]
# take the first field, sort, join with a comma and space`,"pg, puma, rails",["split each line and take the first field.","sort the names before joining."],`gems = ["rails 8.0", "pg 1.5", "puma 6.4"]
puts gems.map { |line| line.split.first }.sort.join(", ")`),problem:"rm-gem-names"},{id:"rm-24-testing",title:"Testing and the stage-three boss fight",summary:"Turn a claim into an executable check, test the boundary, and prove an object\u2019s behaviour instead of its internals.",level:"intermediate",minutes:80,language:"ruby",tags:["Ruby","Testing","TDD","Boss fight"],objectives:["Write a failing assertion and make it pass.","Test a boundary and an invalid input.","Explain why tests are executable documentation."],sections:[e("A test is a small program that states what should happen. If the claim is wrong, the test fails loudly. Start with the smallest assertion that would catch the bug you are about to fix. A test that passes before the code exists is not proving much; a test that fails for the right reason is a useful specification."),a(String.raw`def slug(text)
  text.downcase.strip.gsub(/[^a-z0-9]+/, "-").gsub(/^-|-$/, "")
end

def assert_equal(expected, actual)
  return if expected == actual
  raise "expected #{expected.inspect}, got #{actual.inspect}"
end

assert_equal("ruby-on-rails", slug("Ruby on Rails"))
assert_equal("", slug("!!!"))
puts "2 examples pass"`,"The tiny assertion helper makes the idea visible. Minitest gives you the same idea with better reporting."),e("Test behaviour through the public interface. A test that reaches into an instance variable is coupled to the implementation and will break when the object is improved. For a class, assert what a caller can observe: the return value, the changed state exposed by a reader, or the exception."),a(String.raw`require "minitest/autorun"

class CalculatorTest < Minitest::Test
  def test_adds_two_numbers
    assert_equal 4, 2 + 2
  end

  def test_rejects_a_non_number
    assert_raises(ArgumentError) { Integer("two") }
  end
end`,"Run with ruby calculator_test.rb. The test method name is the documentation.",{runnable:!1}),t("What should a test do when the code is wrong?",["Print a warning","Fail","Return nil","Skip the assertion"],1,"A failing test is the signal. A test that cannot fail is not protecting anything."),r("Why is a boundary test more valuable than a second happy-path example? What boundaries should you check for a numeric function?","A boundary is where one rule becomes another, and that is where implementations usually disagree with the specification. For a numeric function, check zero, negative values, the exact threshold, one step below it, empty input, and a non-numeric value if the interface accepts one. A second happy-path example often exercises the same branch."),o(["Run the slug assertions, then break the slug method and watch the test fail.","Add one boundary assertion and one invalid-input assertion.","Answer the retrieval prompt from memory.","Solve the average-temperature problem and test an empty list.","Boss fight: explain why each test exists, not just what it asserts."]),t("Which assertion checks that a block raises a specific error?",["assert_equal","assert_raises","assert_nil","refute"],1,"assert_raises checks the exception class raised by the block."),n("Boss fight \xB7 stage 3","You can model state, share behaviour, fail deliberately, read a file, manage a dependency, and prove a claim with a test. Pick one problem and write the smallest test that would have caught a mistake in your first attempt. That test is the real deliverable.","warn"),n("Common mistake: asserting the implementation","A test that checks an instance variable or a private method breaks when the object is improved, even if behaviour is unchanged. Assert what a caller can observe: the return value, a public reader, or the raised exception. Tests should survive refactoring; that is how they earn their maintenance cost.","warn"),s(["Write the smallest failing test for a slug method, then make it pass with one change.","Add a boundary test for an empty string and an invalid input test for a non-string.","Change a public method\u2019s internals without changing behaviour; confirm the tests still pass.","Write a test whose name states the rule, not the method name."]),i("sections 8.2\u20138.5 and a stage-three review")],checkpoint:l('Run the assertion. The slug method should turn "Ruby on Rails" into "ruby-on-rails". Print 1 example passes.',`def slug(text)
  # normalize the text
end

def assert_equal(expected, actual)
  raise "expected #{expected}, got #{actual}" unless expected == actual
end

assert_equal("ruby-on-rails", slug("Ruby on Rails"))
puts "1 example passes"`,"1 example passes",["downcase, strip, replace runs of non-letters with hyphens, then trim the edges."],`def slug(text)
  text.downcase.strip.gsub(/[^a-z0-9]+/, "-").gsub(/^-|-$/, "")
end

def assert_equal(expected, actual)
  raise "expected #{expected}, got #{actual}" unless expected == actual
end

assert_equal("ruby-on-rails", slug("Ruby on Rails"))
puts "1 example passes"`),problem:"rm-temperature-average"}];var S=[{id:"rm-25-shell",title:"Ruby as a shell tool",summary:"Read standard input, count lines and words, and use the shell as a composable interface.",level:"advanced",minutes:80,language:"ruby",tags:["Ruby","Shell","Files","CLI"],objectives:["Read a stream from standard input.","Count lines and words without loading a huge file.","Explain why a small program with a clean stdin/stdout contract composes well."],sections:[e("A Unix program is useful when it reads a stream, writes a stream, and says little else. Ruby can be that kind of program. Standard input arrives in $stdin; standard output is puts; standard error is $stderr. Keeping those separate lets a shell pipe the output into another tool while errors remain visible."),m(String.raw`printf "one two\nthree\n" | ruby -e 'lines = $stdin.readlines; puts "lines=#{lines.length} words=#{lines.join.split.length}"'
printf "a\nb\n" | ruby -ne 'BEGIN { n = 0 }; n += 1; END { puts n }'`,"The -n flag wraps the program in a read loop. The BEGIN and END blocks run once."),e("The first version reads every line into memory. The second processes one line at a time with -n. For a large log, the streaming version is the safer default. The contract is the same: text in, a compact summary out."),a(String.raw`text = "one two\nthree\n"
lines = text.lines.map(&:strip).reject(&:empty?)
puts "lines=#{lines.length} words=#{text.split.length}"`,"The same logic as a normal Ruby method, which is easier to test."),t("Where does a shell pipeline send the output of one program into the next?",["$stderr","Standard output, through a pipe","The clipboard","A temporary file always"],1,"The pipe connects the first program\u2019s stdout to the second program\u2019s stdin."),r("Why should a command-line tool send errors to stderr instead of stdout? What breaks when it does not?","Stdout is the data channel; stderr is the diagnostics channel. If errors go to stdout, a downstream program may treat an error message as valid input, and a pipe can silently produce corrupt output. Separating them lets the user redirect data and still see errors on the terminal."),o(["Run the shell examples and change the input.","Write a Ruby one-liner that counts only non-empty lines.","Answer the retrieval prompt from memory.","Solve the line-statistics problem and test an empty string.","Write one sentence about why stdin/stdout is a durable interface."]),t("Which stream is standard error?",["$stdin","$stdout","$stderr","ARGV"],2,"$stderr is for diagnostics; it stays visible when stdout is redirected."),n("Small tools compose","A program that does one transformation well can be chained with other small tools. That is often more flexible than one large program with many flags.","note"),n("Common mistake: reading the whole stream when one line will do","`$stdin.readlines` waits for the stream to end and keeps every line. `-n` processes one line at a time, so a huge log starts producing output immediately. Use `readlines` for a small deliberate payload, not as the default shape of a filter.","warn"),s(["Run the line counter with an empty stream and with a stream that has only blank lines.","Rewrite the one-liner with `-n` and a running counter; compare memory behaviour in words.","Send a warning to `$stderr` and confirm it stays visible when stdout goes to a file.","Build a three-command pipeline where each command does one transformation."]),i("sections 9.1\u20139.2")],checkpoint:l("Count the non-empty lines and the words, then print lines=2 words=3.",`text = "one two
three
"
# count non-empty lines and words`,"lines=2 words=3",["lines gives you each line.","Reject lines that are empty after strip."],`text = "one two
three
"
lines = text.lines.map(&:strip).reject(&:empty?)
puts "lines=#{lines.length} words=#{text.split.length}"`),problem:"rm-line-stats"},{id:"rm-26-urls",title:"URLs are structured data",summary:"Parse a URL instead of splitting it by hand, and keep the origin separate from the path and query.",level:"advanced",minutes:80,language:"ruby",tags:["Ruby","URLs","Web"],objectives:["Parse a URL with URI.parse.","Read scheme, host, port, path, and query separately.","Rebuild an origin without the path or query."],sections:[e("A URL looks like a string but behaves like a small data structure. Scheme, user info, host, port, path, query, and fragment each have rules. URI.parse gives you those parts without a fragile split on colons and slashes."),a(String.raw`require "uri"

url = "https://example.com:8443/docs?page=2#top"
uri = URI.parse(url)

puts uri.scheme
puts uri.host
puts uri.port
puts uri.path
puts uri.query
puts uri.fragment`,"The port is an integer. The path and query are separate fields."),e("An origin is the scheme, host, and port. Two URLs with the same origin can share cookies and browser storage; a different port is a different origin. Rebuilding the origin is a common job for redirects, allowlists, and API clients. Do not compare whole URLs when the question is whether the origin matches."),t("What does URI.parse return?",["A String","A URI object with named parts","A hash of query parameters only","An HTTP response"],1,"URI.parse returns a URI object whose methods expose the parts."),r("Why is comparing full URL strings a weak way to decide whether two requests share an origin?","Full URLs include paths, queries, and fragments that do not affect the origin. Two different pages on the same scheme, host, and port share an origin even though their URL strings differ. Comparing full strings would incorrectly treat them as different origins. Parse the URL and compare scheme, host, and port."),o(["Parse three URLs with different ports and paths.","Print the query string and then split it into key/value pairs.","Answer the retrieval prompt before revealing it.","Solve the URL-origin problem and test a default port.","Write one sentence about what an origin does not include."]),t("Which part identifies the protocol in https://example.com?",["host","scheme","path","query"],1,"The scheme is https; the host is example.com."),n("Common mistake: rebuilding a URL by hand",'Concatenating `scheme + "://" + host + path` loses user info, IPv6 brackets, default ports, and escaping rules. `URI.join` and the URI object handle those cases. Split only when you are reading a known field; rebuild with `URI` when the result must be a valid URL.',"warn"),s(["Parse URLs with a default port, an explicit port, a query, and a fragment; print every part.","Compare the origins of two paths on the same host and one URL on a different port.","Use `URI.join` to combine a base with a relative path and a query.","Decode a query string into key/value pairs, then rebuild it in a stable order."]),i("section 9.2, reading from URLs")],checkpoint:l("Parse the URL and print its origin without the path: https://example.com.",`require "uri"
url = "https://example.com/docs?page=2"
# print scheme://host`,"https://example.com",["URI.parse exposes scheme and host.","Interpolate both into a string."],`require "uri"
url = "https://example.com/docs?page=2"
uri = URI.parse(url)
puts "#{uri.scheme}://#{uri.host}"`),problem:"rm-url-origin"},{id:"rm-27-cli-html",title:"CLI options and HTML links",summary:"Give a script a small, predictable interface, then extract structured data from markup.",level:"advanced",minutes:80,language:"ruby",tags:["Ruby","CLI","HTML","Parsing"],objectives:["Parse a simple --key value interface.","Keep option parsing separate from the work.","Extract href values from HTML with a narrow pattern."],sections:[e("A command-line interface is an API for humans. Short flags are convenient; long flags are readable; defaults should be safe. Parse the arguments once at the edge, turn them into a configuration object or hash, and pass that into the work. The core method should not know where the values came from."),m(String.raw`ruby greet.rb --name Ada --shout
ruby greet.rb --name Ada`,"A missing optional flag should have a documented default, not a stack trace."),a(String.raw`def parse_options(args)
  options = {}
  index = 0
  while index < args.length
    token = args[index]
    if token.start_with?("--")
      key = token[2..]
      following = args[index + 1]
      if following && !following.start_with?("--")
        options[key] = following
        index += 1
      else
        options[key] = "true"
      end
    end
    index += 1
  end
  options.map { |key, value| "#{key}=#{value}" }.sort
end

p parse_options(["--name", "Ada", "--verbose"])`,"A flag with no value becomes true. A following token becomes the value."),e("HTML is not regular enough for a clever regex in general, but a narrow extraction can be honest when the input is controlled. Match the attribute you need, capture its value, and state the limitation. For arbitrary pages, use a real parser; for a known fragment, a small pattern is fine."),a(String.raw`html = '<a href="/docs">Docs</a><a href="/about">About</a>'
links = html.scan(/href=["']([^"']+)["']/).flatten.uniq.sort
p links`,"The capture group returns only the href value, not the whole tag."),n("The DOM tool the book uses","The book reaches for Nokogiri when it needs a real document tree: `Nokogiri::HTML(html)` lets you search nodes and change attributes without guessing at markup. This mission stays with a narrow string extraction so it runs with no gem, but the decision rule is the same: use a parser when the document is arbitrary, and a small pattern when the fragment is under your control.","note"),t("What does ARGV contain?",["The current file name","The command-line arguments after the script name","The environment variables","The Ruby version"],1,"ARGV is an array of the arguments passed after the script name."),r("Why should option parsing happen at the edge of a CLI program instead of inside the method that does the work?","The core method should accept ordinary values and stay easy to test and reuse. Parsing strings from ARGV is a boundary concern with its own failure modes. Keeping it at the edge means the work can be called from a test, a web request, or another script without pretending to be a command line."),o(["Run a script with zero, one, and two options.","Change the parser to treat a missing value as an error and compare the interface.","Answer the retrieval prompt from memory.","Solve the option-parsing problem and test a positional argument.","Write one sentence about when HTML needs a real parser instead of a regex."]),t("Which method returns every regex match in a string?",["match","scan","gsub","split"],1,"scan returns all matches; match returns only the first match object."),n("Common mistake: treating a flag value as another flag","A parser that assumes every token after `--name` is a value will swallow `--verbose` as the name. Check whether the next token starts with `--` before consuming it. This one boundary is where most tiny CLI parsers become surprising.","warn"),s(["Parse `--name Ada --verbose` and `--name --verbose`; print both option hashes.","Add a required `--name` check and return a clear error when it is missing.","Extract links from single-quoted, double-quoted, and unquoted hrefs; note which pattern fails.","Write a one-paragraph limitation note for using a regex on arbitrary HTML."]),i("section 9.3, DOM manipulation at the command line")],checkpoint:l("Parse the options and print them sorted as name=Ada and verbose=true, one per line.",`args = ["--name", "Ada", "--verbose"]
# parse and print each entry`,`name=Ada
verbose=true`,["Walk the array with an index.","A flag with no following value becomes true."],`args = ["--name", "Ada", "--verbose"]
options = {}
index = 0
while index < args.length
  token = args[index]
  if token.start_with?("--")
    key = token[2..]
    following = args[index + 1]
    if following && !following.start_with?("--")
      options[key] = following
      index += 1
    else
      options[key] = "true"
    end
  end
  index += 1
end
options.map { |key, value| "#{key}=#{value}" }.sort.each { |entry| puts entry }`),problem:"rm-parse-options"}];var q=[{id:"rm-28-sinatra",title:"A live web app with Sinatra",summary:"Read a route, understand params, and see the Rack request/response contract underneath the framework.",level:"advanced",minutes:80,language:"ruby",tags:["Ruby","Sinatra","Web","Rack"],objectives:["Read and write a minimal Sinatra route.","Use a named route parameter.","Map a route response onto a Rack status, headers, and body."],sections:[e("A web app is a loop: a request arrives, a route matches, a block returns a body, and the server writes a response. Sinatra makes the middle of that loop small enough to read in one screen. The framework is not magic; it is a layer over Rack, which standardises the request and response shapes."),g(String.raw`require "sinatra"

get "/" do
  "Hello, world!"
end

get "/health" do
  "ok"
end

get "/hello/:name" do
  "Hello, #{params[:name]}!"
end`,"The route block returns the body. params holds named segments and query values."),m(String.raw`ruby app.rb
curl http://localhost:4567/
curl http://localhost:4567/hello/Ada
curl -i http://localhost:4567/missing`,"curl -i shows the status line and headers as well as the body."),e("Rack describes a request as a hash-like environment and a response as a triple: status, headers, and a body that responds to each. Once you see the triple, every framework feature becomes a convenience rather than a mystery. A 404 is not a special object; it is a status with a body."),w(String.raw`<h1><%= @title %></h1>
<ul>
  <% @links.each do |link| %>
    <li><%= link %></li>
  <% end %>
</ul>`,"ERB is HTML with Ruby. <% %> runs code; <%= %> writes the result. A layout wraps a page with the shared header and footer."),g(String.raw`get "/palindrome" do
  erb :palindrome
end

post "/palindrome" do
  @phrase = params[:phrase].to_s
  normalized = @phrase.downcase.gsub(/[^a-z0-9]/, "")
  @palindrome = normalized == normalized.reverse
  erb :palindrome
end`,"The form posts a phrase. The route normalizes it, compares it with its reverse, and renders the same page with the result."),a(String.raw`def route_response(method, path)
  return "405" unless method == "GET"
  return "Hello, world!" if path == "/"
  return "ok" if path == "/health"

  match = path.match(%r{\A/hello/([A-Za-z0-9_-]+)\z})
  match ? "Hello, #{match[1]}!" : "404"
end

puts route_response("GET", "/hello/Ada")`,"This is the routing decision without a server, which makes it easy to test."),t("Which status code means the route does not exist?",["200","301","404","500"],2,"404 Not Found means no resource matched the request."),r("Explain how a named route such as `/hello/:name` turns a URL into a value inside the block.","Sinatra matches the path shape, captures the segment where `:name` appears, and stores it in `params[:name]`. The block can then read the value like a hash lookup. The route owns the shape; the block owns the response."),o(["Run the Sinatra app locally and request all three routes.","Request a missing route with curl -i and read the status line.","Answer the retrieval prompt from memory.","Solve the mini-router problem and test a POST request.","Write one sentence about what Rack adds under Sinatra."]),t("What does a Sinatra route block return?",["A status code only","The response body","A Rack server","A new route"],1,"The block\u2019s return value becomes the response body, which Sinatra wraps in status and headers."),n("Deploy is a loop, not a ceremony","Install, start, request, read the log, fix, repeat. Keep secrets in environment variables, never in the repository. A live URL is useful only after the request/response loop is understood.","note"),n("Common mistake: treating params as typed data",'Everything in `params` arrives as a string, including `"0"`, `"false"`, and `""`. `params[:page] + 1` raises, and `if params[:draft]` is true even for the string `"false"`. Convert at the boundary, then let the route work with real integers and booleans.',"warn"),s(["Run the app and request `/hello/Ada`, `/hello/`, and a POST to `/hello/Ada`. Read each status.","Add a route that reads an integer query parameter and returns 400 for a non-number.","Write the Rack triple for a 201 response with a JSON content type and a one-line body.","Test the mini router with a missing path, a trailing slash, and a bad method."]),i("chapter 10, sections 10.1\u201310.5")],checkpoint:l("Return the body for GET /hello/Ada using the mini router. Print Hello, Ada!.",`def route_response(method, path)
  # handle GET /hello/:name
end

puts route_response("GET", "/hello/Ada")`,"Hello, Ada!",["Return 405 for a non-GET method.","Match the path with a regular expression and capture the name."],`def route_response(method, path)
  return "405" unless method == "GET"
  match = path.match(%r{\\A/hello/([A-Za-z0-9_-]+)\\z})
  match ? "Hello, #{match[1]}!" : "404"
end

puts route_response("GET", "/hello/Ada")`),problem:"rm-route-response"},{id:"rm-29-web-audit",title:"Capstone: audit a web page",summary:"Treat HTML as input data, extract the links you need, and report on a page without pretending a regex is a browser.",level:"advanced",minutes:80,language:"ruby",tags:["Ruby","HTML","Web","Project"],objectives:["Extract href values from a known HTML fragment.","Deduplicate and sort the links.","State the limits of regex extraction and when to use a parser."],sections:[e("A web page is data, but it is data with a grammar. For a controlled fragment, a narrow pattern can pull out the links you need. For arbitrary pages, use an HTML parser: malformed markup, comments, scripts, and nested quotes will defeat a clever regex. Knowing which situation you are in is the real skill."),a(String.raw`html = '<a href="/docs">Docs</a><a href="/about">About</a>'
links = html.scan(/href=["']([^"']+)["']/).flatten.uniq.sort
p links`,"The capture group returns just the href value. uniq removes duplicates; sort makes the report stable."),e("A useful audit reports what it found and what it ignored. Count links, list unique destinations, and keep the source fragment or URL with the result. Do not fetch pages in a tight loop, ignore robots rules, or hammer a site. A polite tool is a tool someone will let you run twice."),a(String.raw`base = "https://example.com"
paths = ["/docs", "/about", "/docs"]
absolute = paths.uniq.map { |path| "#{base}#{path}" }
p absolute`,"A base URL plus a path is enough for a simple report. URI.join handles the general case."),t("What does scan return when the pattern has one capture group?",["A string","An array of arrays of captures","A boolean","A hash"],1,"scan returns an array with one entry per match; each entry is an array of the captured groups."),r("When is a regular expression an acceptable way to extract links, and when must you use an HTML parser?","A narrow regex is acceptable for a known, controlled fragment where the href format is stable. Use a parser for arbitrary or untrusted HTML, because comments, scripts, nested quotes, and malformed tags can create false or missed matches. The parser models the document; the regex only models your hope."),o(["Run the link extraction and add a duplicate and a single-quoted link.","Build absolute URLs from a base and the unique paths.","Answer the retrieval prompt before revealing it.","Solve the HTML-link problem and test a page with no links.","Write one sentence about a limit you would document for this tool."]),t("Which method removes duplicate array values?",["compact","uniq","flatten","sort"],1,"uniq returns a new array with duplicates removed."),n("Report the shape, not just the count","A count without the list is hard to trust. Return the unique links, sorted, so a reader can verify the result and spot an unexpected destination.","note"),n("Common mistake: trusting a regex on arbitrary HTML","A pattern that works on a hand-written fragment can miss links split across lines, inside comments, or in attributes with escaped quotes. For untrusted pages, parse the document and select anchors. For a controlled fragment, keep the regex narrow and write down what it ignores.","warn"),s(["Add a duplicate link, a single-quoted link, and a comment containing an href; see what the regex catches.","Count links and list unique destinations; make the output stable with sort.","Join each path to a base URL and explain what happens to an absolute href.","Write a paragraph that states the tool\u2019s input contract and one known limitation."]),i("section 9.3 and chapter 10's ERB context")],checkpoint:l("Extract the unique links, sort them, and print one per line.",`html = '<a href="/docs">Docs</a><a href="/about">About</a><a href="/docs">Again</a>'
# extract, deduplicate, sort, print`,`/about
/docs`,["scan with a capture group, then flatten.","uniq and sort before printing."],`html = '<a href="/docs">Docs</a><a href="/about">About</a><a href="/docs">Again</a>'
links = html.scan(/href=["']([^"']+)["']/).flatten.uniq.sort
puts links`),problem:"rm-html-links"},{id:"rm-30-final",title:"Final boss: ship a small Ruby program",summary:"Combine parsing, hashes, enumerable pipelines, sorting, and testing into one program you can explain and defend.",level:"advanced",minutes:80,language:"ruby",tags:["Ruby","Capstone","Review","Boss fight"],objectives:["Build a complete data pipeline from raw strings to a sorted report.","Explain every step and its failure mode.","Write a small test for the boundary that matters most."],sections:[e("The final mission is not a new chapter. It is a chance to use the whole language on one problem without hiding behind a framework. You will parse rows, total by customer, sort with a deliberate tie-breaker, and format a report. Every step is something you have already done; the work is keeping the whole pipeline clear."),a(String.raw`rows = ["Ada:2:125", "Grace:1:300", "Ada:1:50"]
totals = rows.each_with_object(Hash.new(0)) do |row, result|
  name, quantity, cents = row.split(":", 3)
  next unless name && quantity && cents
  next unless quantity.match?(/\A\d+\z/) && cents.match?(/\A\d+\z/)
  result[name] += quantity.to_i * cents.to_i
end

report = totals.sort_by { |name, total| [-total, name] }
               .map { |name, total| "#{name}:#{total}" }
p report`,"Malformed rows are skipped. The sort puts the largest total first, then breaks ties by name."),e("A complete program has three layers: input parsing, domain calculation, and presentation. Keep them separate enough to test. The parser should reject malformed input explicitly. The calculation should not know about strings from a file. The formatter should not decide what a valid row is."),t("Which structure is the best fit for totals keyed by customer name?",["An array of arrays only","A hash with a default value","A single string","A boolean"],1,"A hash maps each customer to a running total; a default of zero removes the missing-key special case."),r("Teach the whole pipeline back in under a minute: parsing, validation, aggregation, sorting, formatting. Name one failure mode for each step.","Parsing splits each row into name, quantity, and cents; a failure mode is a missing field. Validation rejects non-numeric quantities and prices; a failure mode is accepting a negative or blank value. Aggregation multiplies and adds into a hash; a failure mode is overwriting instead of accumulating. Sorting uses total descending and name ascending; a failure mode is an unstable tie. Formatting turns each pair into one line; a failure mode is inconsistent spacing."),o(["Run the final pipeline and add a malformed row.","Write one test for a zero quantity and one for a tie.","Answer the retrieval prompt out loud before revealing it.","Solve the order-summary problem and test empty input.","Write a three-sentence retrospective: what you can build, what you still need to look up, and what you will build next."]),t("What is the first thing to check when a pipeline returns an unexpected result?",["Rewrite the whole pipeline","Inspect the input and the first intermediate value","Add more gems","Change the sort order"],1,"Inspect the boundary and the first transformation; most bugs are visible there."),n("Final boss \xB7 the real win","You can read a Ruby program, change it, test it, and explain why it works. That is the durable outcome. The next step is to build something small that you actually want, then return to the path for spaced review.","warn"),n("Common mistake: letting to_i hide malformed input",'`"abc".to_i` is 0, so a malformed quantity can silently become a free item. Validate with a regex or `Integer(value, exception: false)` before conversion. A parser that skips bad rows is fine; a parser that converts them to zero is lying about the data.',"warn"),s(["Add a row with a non-numeric quantity and one with a missing field; decide whether to skip or raise.","Test the sort tie-breaker with two customers who have the same total.","Split the pipeline into `parse`, `total`, and `format` methods, then test each one alone.","Write a three-sentence README for the program: input, output, and one limitation."]),i("sections 10.5\u201310.6 and a full-course review")],checkpoint:l("Total each customer and print the report. Ada has 2 \xD7 125 plus 1 \xD7 50; Grace has 1 \xD7 300.",`rows = ["Ada:2:125", "Grace:1:300", "Ada:1:50"]
# parse, total, sort, format`,`Ada:300
Grace:300`,["Use a hash with a default of 0.","Sort by [-total, name] so ties are alphabetical."],`rows = ["Ada:2:125", "Grace:1:300", "Ada:1:50"]
totals = rows.each_with_object(Hash.new(0)) do |row, result|
  name, quantity, cents = row.split(":", 3)
  next unless name && quantity && cents
  result[name] += quantity.to_i * cents.to_i
end
report = totals.sort_by { |name, total| [-total, name] }.map { |name, total| "#{name}:#{total}" }
puts report`),problem:"rm-order-summary"}];var j=[h({id:"rm-introduction",title:"Self-introduction",statement:'Return a sentence in the form "Hello, Ada. You are learning Ruby." Trim the name and use "friend" when it is blank.',difficulty:"Easy",functionName:"introduction",params:[{name:"name",type:"string"}],returns:{type:"string"},tags:["Strings","Methods"],language:"ruby",examples:[{input:'name = "Ada"',output:'"Hello, Ada. You are learning Ruby."'}],hints:["Strip the input before testing whether it is empty.","Interpolation is shorter than concatenation here."],starter:`def introduction(name)
  # Return the greeting, using "friend" for a blank name.
end`,solution:`def introduction(name)
  clean = name.to_s.strip
  clean = "friend" if clean.empty?
  "Hello, #{clean}. You are learning Ruby."
end`,tests:[{args:["Ada"],expected:"Hello, Ada. You are learning Ruby."},{args:["  Grace "],expected:"Hello, Grace. You are learning Ruby."},{args:[""],expected:"Hello, friend. You are learning Ruby."}]}),h({id:"rm-command-greeting",title:"Command-line greeting",statement:'Return "Hello, world!" when name is empty, otherwise return "Hello, name!".',difficulty:"Easy",functionName:"command_greeting",params:[{name:"name",type:"string"}],returns:{type:"string"},tags:["Strings","Command line"],language:"ruby",examples:[{input:'name = "Ada"',output:'"Hello, Ada!"'}],hints:["A default value or an if/else both work.","The empty string is still an object, so compare it with empty?."],starter:`def command_greeting(name)
  # Handle the blank name before interpolating.
end`,solution:`def command_greeting(name)
  name = name.to_s.strip
  return "Hello, world!" if name.empty?
  "Hello, #{name}!"
end`,tests:[{args:["Ada"],expected:"Hello, Ada!"},{args:[""],expected:"Hello, world!"},{args:["  Ruby "],expected:"Hello, Ruby!"}]}),h({id:"rm-query-value",title:"Read a query parameter",statement:'Given a query string such as "name=Ada&lang=ruby" and a key, return the matching value. Return "missing" when the key is absent or has no value.',difficulty:"Easy",functionName:"query_value",params:[{name:"query",type:"string"},{name:"key",type:"string"}],returns:{type:"string"},tags:["Strings","Web"],language:"ruby",examples:[{input:'query = "name=Ada&lang=ruby", key = "lang"',output:'"ruby"'}],hints:["Split the query on &, then split each pair on the first = only.",'Use split("=", 2) so a value may contain an equals sign.'],starter:`def query_value(query, key)
  # Return the first matching value, or "missing".
end`,solution:`def query_value(query, key)
  query.to_s.split("&").each do |pair|
    name, value = pair.split("=", 2)
    return value if name == key && !value.to_s.empty?
  end
  "missing"
end`,tests:[{args:["name=Ada&lang=ruby","lang"],expected:"ruby"},{args:["name=Ada","lang"],expected:"missing"},{args:["token=a=b","token"],expected:"a=b"}]}),h({id:"rm-shout",title:"Shout it",statement:"Trim a phrase, convert it to uppercase, and add exactly one exclamation mark.",difficulty:"Easy",functionName:"shout",params:[{name:"text",type:"string"}],returns:{type:"string"},tags:["Strings"],language:"ruby",examples:[{input:'text = "  ready "',output:'"READY!"'}],hints:["String methods can be chained.","Remove an existing exclamation mark before adding one if you want the result to be stable."],starter:`def shout(text)
  # Normalize the phrase, then make it loud.
end`,solution:`def shout(text)
  text.to_s.strip.sub(/!+$/, "").upcase + "!"
end`,tests:[{args:["  ready "],expected:"READY!"},{args:["Already!"],expected:"ALREADY!"},{args:[""],expected:"!"}]}),h({id:"rm-club-entry",title:"Club entry",statement:'Return "welcome" when age is at least 18 and member is true. Return "join first" when age is at least 18 but member is false. Otherwise return "too young".',difficulty:"Easy",functionName:"entry_status",params:[{name:"age",type:"integer"},{name:"member",type:"boolean"}],returns:{type:"string"},tags:["Control flow","Booleans"],language:"ruby",examples:[{input:"age = 20, member = true",output:'"welcome"'}],hints:["Check the age boundary first.","Use && for the two conditions that must both be true."],starter:`def entry_status(age, member)
  # Return the three possible outcomes.
end`,solution:`def entry_status(age, member)
  return "too young" if age < 18
  member ? "welcome" : "join first"
end`,tests:[{args:[20,!0],expected:"welcome"},{args:[18,!1],expected:"join first"},{args:[17,!0],expected:"too young"}]}),h({id:"rm-palindrome",title:"Palindrome detector",statement:"Return true when a phrase reads the same forward and backward, ignoring case and characters that are not letters or digits.",difficulty:"Easy",functionName:"palindrome",params:[{name:"text",type:"string"}],returns:{type:"boolean"},tags:["Strings","Regular expressions"],language:"ruby",examples:[{input:'text = "A man, a plan, a canal: Panama"',output:"true"}],hints:["Normalize once, then compare the string with its reverse.","gsub can remove everything that is not a letter or digit."],starter:`def palindrome(text)
  # Normalize, then compare.
end`,solution:`def palindrome(text)
  clean = text.to_s.downcase.gsub(/[^a-z0-9]/, "")
  clean == clean.reverse
end`,tests:[{args:["A man, a plan, a canal: Panama"],expected:!0},{args:["Ruby"],expected:!1},{args:["Was it a car or a cat I saw?"],expected:!0}]}),h({id:"rm-word-slice",title:"Slice a list of words",statement:"Return length words starting at start. Return an empty array when the start is outside the list or length is zero.",difficulty:"Easy",functionName:"word_slice",params:[{name:"words",type:"string[]"},{name:"start",type:"integer"},{name:"length",type:"integer"}],returns:{type:"string[]"},tags:["Arrays","Slices"],language:"ruby",examples:[{input:'words = ["a", "b", "c", "d"], start = 1, length = 2',output:'["b", "c"]'}],hints:["Array#slice accepts a start and a length.","Guard a negative start or a zero length if the slice would surprise you."],starter:`def word_slice(words, start, length)
  # Return the requested slice, safely.
end`,solution:`def word_slice(words, start, length)
  return [] if length <= 0 || start < 0 || start >= words.length
  words.slice(start, length) || []
end`,tests:[{args:[["a","b","c","d"],1,2],expected:["b","c"]},{args:[["a","b"],4,2],expected:[]},{args:[["a","b"],0,0],expected:[]}]}),h({id:"rm-leaderboard",title:"Leaderboard",statement:"Pair each name with its score, then return the names sorted by score from highest to lowest. Break ties alphabetically.",difficulty:"Medium",functionName:"leaderboard",params:[{name:"names",type:"string[]"},{name:"scores",type:"integer[]"}],returns:{type:"string[]"},tags:["Arrays","Sorting"],language:"ruby",examples:[{input:'names = ["Ada", "Grace", "Linus"], scores = [90, 95, 90]',output:'["Grace", "Ada", "Linus"]'}],hints:["zip pairs the two arrays by position.","sort_by can return an array of keys: [-score, name]."],starter:`def leaderboard(names, scores)
  # Combine, order, then return only the names.
end`,solution:`def leaderboard(names, scores)
  names.zip(scores)
       .sort_by { |name, score| [-score, name] }
       .map(&:first)
end`,tests:[{args:[["Ada","Grace","Linus"],[90,95,90]],expected:["Grace","Ada","Linus"]},{args:[["zoe","Amy"],[10,10]],expected:["Amy","zoe"]},{args:[[],[]],expected:[]}]}),h({id:"rm-numbered-list",title:"Numbered list",statement:'Return each word prefixed with its one-based position, for example ["1. ruby", "2. rails"].',difficulty:"Easy",functionName:"numbered_list",params:[{name:"words",type:"string[]"}],returns:{type:"string[]"},tags:["Arrays","Iteration"],language:"ruby",examples:[{input:'words = ["ruby", "rails"]',output:'["1. ruby", "2. rails"]'}],hints:["each_with_index gives you the item and its zero-based position.","map transforms each pair into a string."],starter:`def numbered_list(words)
  # Build the numbered strings.
end`,solution:`def numbered_list(words)
  words.each_with_index.map { |word, index| "#{index + 1}. #{word}" }
end`,tests:[{args:[["ruby","rails"]],expected:["1. ruby","2. rails"]},{args:[[]],expected:[]},{args:[["one"]],expected:["1. one"]}]})];var W=[h({id:"rm-duration",title:"Human duration",statement:"Convert a number of seconds into a compact duration. Include hours when present, include minutes when hours or minutes are present, and always include seconds. Pad minutes and seconds to two digits.",difficulty:"Medium",functionName:"duration",params:[{name:"seconds",type:"integer"}],returns:{type:"string"},tags:["Numbers","Time","Formatting"],language:"ruby",examples:[{input:"seconds = 3663",output:'"1h 01m 03s"'}],hints:["Use integer division and modulo to split the total.",'format("%02d", value) pads a number to two digits.'],starter:`def duration(seconds)
  # Split into hours, minutes, and seconds, then format the result.
end`,solution:`def duration(seconds)
  seconds = [seconds.to_i, 0].max
  hours = seconds / 3600
  minutes = (seconds % 3600) / 60
  secs = seconds % 60
  parts = []
  parts << "#{hours}h" if hours.positive?
  parts << format("%02dm", minutes) if hours.positive? || minutes.positive?
  parts << format("%02ds", secs)
  parts.join(" ")
end`,tests:[{args:[3663],expected:"1h 01m 03s"},{args:[63],expected:"01m 03s"},{args:[5],expected:"05s"},{args:[0],expected:"00s"}]}),h({id:"rm-extract-emails",title:"Extract email addresses",statement:"Return every unique email address in the text, lowercased and sorted alphabetically.",difficulty:"Medium",functionName:"extract_emails",params:[{name:"text",type:"string"}],returns:{type:"string[]"},tags:["Regular expressions","Strings"],language:"ruby",examples:[{input:'text = "Ada@example.com and grace@example.com"',output:'["ada@example.com", "grace@example.com"]'}],hints:["scan returns every match of a regular expression.","downcase the matches, call uniq, then sort."],starter:`def extract_emails(text)
  # Find, normalize, deduplicate, and sort the addresses.
end`,solution:`def extract_emails(text)
  text.to_s.scan(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\\.[A-Z]{2,}/i)
      .map(&:downcase)
      .uniq
      .sort
end`,tests:[{args:["Ada@example.com and grace@example.com"],expected:["ada@example.com","grace@example.com"]},{args:["ADA@EXAMPLE.COM ada@example.com"],expected:["ada@example.com"]},{args:["no addresses here"],expected:[]}]}),h({id:"rm-word-index",title:"Word index",statement:'Group words by their first letter. Return one entry per letter in the form "a: ant, apple", with words sorted alphabetically and letters sorted alphabetically.',difficulty:"Medium",functionName:"word_index",params:[{name:"words",type:"string[]"}],returns:{type:"string[]"},tags:["Hashes","Grouping","Strings"],language:"ruby",examples:[{input:'words = ["ant", "apple", "bee"]',output:'["a: ant, apple", "b: bee"]'}],hints:["group_by returns a hash whose keys are the block results.","sort each group before you format it."],starter:`def word_index(words)
  # Group, sort each group, then format one line per letter.
end`,solution:`def word_index(words)
  words.group_by { |word| word[0].to_s.downcase }
       .sort_by { |letter, _group| letter }
       .map { |letter, group| "#{letter}: #{group.sort.join(", ")}" }
end`,tests:[{args:[["ant","apple","bee"]],expected:["a: ant, apple","b: bee"]},{args:[["Zoe","zebra","Ada"]],expected:["a: Ada","z: Zoe, zebra"]},{args:[[]],expected:[]}]}),h({id:"rm-grade",title:"Grade boundary",statement:"Return A for scores at least 90, B for at least 80, C for at least 70, D for at least 60, and F otherwise.",difficulty:"Easy",functionName:"grade",params:[{name:"score",type:"integer"}],returns:{type:"string"},tags:["Methods","Control flow"],language:"ruby",examples:[{input:"score = 90",output:'"A"'}],hints:["Guard clauses keep the boundaries visible.","Order the checks from highest to lowest or use a case expression."],starter:`def grade(score)
  # Return the letter for the score.
end`,solution:`def grade(score)
  return "A" if score >= 90
  return "B" if score >= 80
  return "C" if score >= 70
  return "D" if score >= 60
  "F"
end`,tests:[{args:[90],expected:"A"},{args:[89],expected:"B"},{args:[60],expected:"D"},{args:[59],expected:"F"}]}),h({id:"rm-clean-tags",title:"Clean a tag list",statement:"Split a comma-separated tag string, trim every tag, drop blanks and duplicates, then return the tags lowercased, sorted, and joined with a comma and a space.",difficulty:"Easy",functionName:"clean_tags",params:[{name:"text",type:"string"}],returns:{type:"string"},tags:["Strings","Chaining"],language:"ruby",examples:[{input:'text = " Ruby, rails, ,Ruby "',output:'"rails, ruby"'}],hints:["Split, map to strip and downcase, then reject empties.","uniq and sort can be chained in either order here."],starter:`def clean_tags(text)
  # Normalize and join the tags.
end`,solution:`def clean_tags(text)
  text.to_s.split(",")
      .map { |tag| tag.strip.downcase }
      .reject(&:empty?)
      .uniq
      .sort
      .join(", ")
end`,tests:[{args:[" Ruby, rails, ,Ruby "],expected:"rails, ruby"},{args:["one, two, three"],expected:"one, three, two"},{args:[""],expected:""}]}),h({id:"rm-batch-items",title:"Batch items",statement:"Split items into consecutive groups of at most size. The final group may be smaller. Return an empty array when size is zero or less.",difficulty:"Medium",functionName:"batch_items",params:[{name:"items",type:"integer[]"},{name:"size",type:"integer"}],returns:{type:"integer[][]"},tags:["Blocks","Enumerable"],language:"ruby",examples:[{input:"items = [1, 2, 3, 4, 5], size = 2",output:"[[1, 2], [3, 4], [5]]"}],hints:["each_slice yields each group to a block.","Convert the enumerator to an array with to_a."],starter:`def batch_items(items, size)
  # Use a block-based grouping method.
end`,solution:`def batch_items(items, size)
  return [] if size <= 0
  items.each_slice(size).to_a
end`,tests:[{args:[[1,2,3,4,5],2],expected:[[1,2],[3,4],[5]]},{args:[[1,2,3],3],expected:[[1,2,3]]},{args:[[1,2],0],expected:[]}]}),h({id:"rm-format-prices",title:"Format prices",statement:'Given prices in cents, return strings such as "$1.25". Keep two decimal places for every value.',difficulty:"Easy",functionName:"format_prices",params:[{name:"cents",type:"integer[]"}],returns:{type:"string[]"},tags:["Map","Numbers","Formatting"],language:"ruby",examples:[{input:"cents = [125, 5, 1000]",output:'["$1.25", "$0.05", "$10.00"]'}],hints:["map transforms every value.",'format("%.2f", cents / 100.0) fixes the decimal places.'],starter:`def format_prices(cents)
  # Transform each amount into display text.
end`,solution:`def format_prices(cents)
  cents.map { |amount| format("$%.2f", amount / 100.0) }
end`,tests:[{args:[[125,5,1e3]],expected:["$1.25","$0.05","$10.00"]},{args:[[]],expected:[]},{args:[[99]],expected:["$0.99"]}]}),h({id:"rm-valid-events",title:"Filter valid events",statement:"Each row should look like YYYY-MM-DD:name. Return the names of valid rows in their original order, ignoring malformed rows.",difficulty:"Medium",functionName:"valid_events",params:[{name:"rows",type:"string[]"}],returns:{type:"string[]"},tags:["Select","Regular expressions"],language:"ruby",examples:[{input:'rows = ["2026-01-02:deploy", "bad", "2026-02-03:review"]',output:'["deploy", "review"]'}],hints:["filter_map both selects and transforms in one pass.","A strict regex keeps the date and name in capture groups."],starter:`def valid_events(rows)
  # Keep valid rows and return only their event names.
end`,solution:`def valid_events(rows)
  rows.filter_map do |row|
    match = row.match(/\\A\\d{4}-\\d{2}-\\d{2}:([a-z_]+)\\z/)
    match && match[1]
  end
end`,tests:[{args:[["2026-01-02:deploy","bad","2026-02-03:review"]],expected:["deploy","review"]},{args:[["2026-01-02:deploy","2026-01-02:Deploy"]],expected:["deploy"]},{args:[[]],expected:[]}]}),h({id:"rm-line-total",title:"Line-item total",statement:"Multiply each price by its quantity and return the total. Both arrays have the same length.",difficulty:"Easy",functionName:"line_total",params:[{name:"prices",type:"integer[]"},{name:"quantities",type:"integer[]"}],returns:{type:"integer"},tags:["Reduce","Arrays"],language:"ruby",examples:[{input:"prices = [125, 300], quantities = [2, 1]",output:"550"}],hints:["zip pairs the arrays by position.","reduce with an initial value of 0 is a clear total."],starter:`def line_total(prices, quantities)
  # Pair, multiply, and fold into one number.
end`,solution:`def line_total(prices, quantities)
  prices.zip(quantities).reduce(0) { |total, (price, quantity)| total + price * quantity }
end`,tests:[{args:[[125,300],[2,1]],expected:550},{args:[[],[]],expected:0},{args:[[10,20,30],[1,2,3]],expected:140}]})];var C=[h({id:"rm-temperature-average",title:"Average temperature",statement:"Given Fahrenheit temperatures, return their average in Celsius, rounded to one decimal place.",difficulty:"Medium",functionName:"average_celsius",params:[{name:"temperatures",type:"integer[]"}],returns:{type:"double"},tags:["Math","Arrays","Rounding"],language:"ruby",examples:[{input:"temperatures = [32, 212]",output:"50.0"}],hints:["Convert each value with (f - 32) * 5.0 / 9.","Round after dividing by the count."],starter:`def average_celsius(temperatures)
  # Convert every temperature, average them, and round to one decimal.
end`,solution:`def average_celsius(temperatures)
  return 0.0 if temperatures.empty?
  average = temperatures.sum { |f| (f - 32) * 5.0 / 9 } / temperatures.length
  (average * 10).round / 10.0
end`,tests:[{args:[[32,212]],expected:50},{args:[[50]],expected:10},{args:[[32]],expected:0},{args:[[]],expected:0}]}),h({id:"rm-parse-integer",title:"Parse an integer",statement:"Return the integer represented by the text after trimming whitespace. Return nil when the text is not a valid integer. Do not accept decimal fractions.",difficulty:"Medium",functionName:"parse_integer",params:[{name:"text",type:"string"}],returns:{type:"integer"},tags:["Exceptions","Strings","Validation"],language:"ruby",examples:[{input:'text = " 42 "',output:"42"}],hints:["Integer(text, exception: false) returns nil instead of raising.","Strip the text first so surrounding spaces are allowed."],starter:`def parse_integer(text)
  # Return an integer or nil without letting the parse raise.
end`,solution:`def parse_integer(text)
  Integer(text.to_s.strip, exception: false)
end`,tests:[{args:[" 42 "],expected:42},{args:["-7"],expected:-7},{args:["3.5"],expected:null},{args:["nope"],expected:null}]}),h({id:"rm-counter",title:"A counter object",statement:"Define a Counter class with a count reader, an increment method, and an optional increment amount. Then count the tick events.",difficulty:"Medium",functionName:"count_events",params:[{name:"events",type:"string[]"}],returns:{type:"integer"},tags:["Classes","Objects","State"],language:"ruby",examples:[{input:'events = ["tick", "skip", "tick"]',output:"2"}],hints:["Store @count in initialize.","increment can take a default argument of 1."],starter:`class Counter
  # Add a reader, initialize, and increment.
end

def count_events(events)
  # Create a Counter, increment it for each tick, and return the count.
end`,solution:`class Counter
  attr_reader :count

  def initialize
    @count = 0
  end

  def increment(amount = 1)
    @count += amount
    self
  end
end

def count_events(events)
  counter = Counter.new
  events.each { |event| counter.increment if event == "tick" }
  counter.count
end`,tests:[{args:[["tick","skip","tick"]],expected:2},{args:[["skip"]],expected:0},{args:[[]],expected:0}]}),h({id:"rm-filter-logs",title:"Filter logs by level",statement:'Each row looks like "12:30 INFO started". Return rows at or above the given level in the original order. Levels from lowest to highest are debug, info, warn, error.',difficulty:"Medium",functionName:"filter_logs",params:[{name:"rows",type:"string[]"},{name:"level",type:"string"}],returns:{type:"string[]"},tags:["Hashes","Parsing","Objects"],language:"ruby",examples:[{input:'rows = ["12:30 INFO start", "12:31 DEBUG detail", "12:32 WARN slow"], level = "warn"',output:'["12:32 WARN slow"]'}],hints:["Turn the level names into a numeric rank.",'split(" ", 3) keeps the message as one field.'],starter:`def filter_logs(rows, level)
  # Keep rows whose level is at least as severe as the requested level.
end`,solution:`def filter_logs(rows, level)
  rank = { "debug" => 0, "info" => 1, "warn" => 2, "error" => 3 }
  minimum = rank[level.to_s.downcase] || 0
  rows.filter_map do |row|
    time, severity, message = row.split(" ", 3)
    next unless message
    value = rank[severity.to_s.downcase]
    "#{time} #{severity.upcase} #{message}" if value && value >= minimum
  end
end`,tests:[{args:[["12:30 INFO start","12:31 DEBUG detail","12:32 WARN slow"],"warn"],expected:["12:32 WARN slow"]},{args:[["12:30 INFO start","12:31 DEBUG detail"],"debug"],expected:["12:30 INFO start","12:31 DEBUG detail"]},{args:[["bad row"],"debug"],expected:[]}]}),h({id:"rm-gem-names",title:"Read a Gemfile",statement:"Return the names of direct gem declarations in a Gemfile-style string, in order. Ignore comments and lines that are not gem declarations.",difficulty:"Easy",functionName:"gem_names",params:[{name:"gemfile",type:"string"}],returns:{type:"string[]"},tags:["Gems","Text","Regular expressions"],language:"ruby",examples:[{input:`gemfile = "gem "rails", "~> 8.0"
gem "pg""`,output:'["rails", "pg"]'}],hints:["Process the string line by line.","Anchor the pattern to the start of the line so comments do not match."],starter:`def gem_names(gemfile)
  # Scan each line for a direct gem declaration.
end`,solution:`def gem_names(gemfile)
  gemfile.lines.filter_map do |line|
    match = line.match(/^\\s*gem\\s+["']([^"']+)["']/)
    match && match[1]
  end
end`,tests:[{args:[`source "https://rubygems.org"
gem "rails", "~> 8.0"
# gem "skip"
gem 'pg'`],expected:["rails","pg"]},{args:[`group :test do
  gem "rspec"
end`],expected:["rspec"]},{args:["# no gems here"],expected:[]}]}),h({id:"rm-todo-report",title:"Todo report",statement:'Process commands in order. "add:text" appends an incomplete item; "done:n" marks item n complete, where n starts at 1. Return one line per item in the form "1 [x] text" (or a space when incomplete).',difficulty:"Hard",functionName:"todo_report",params:[{name:"commands",type:"string[]"}],returns:{type:"string[]"},tags:["Classes","Objects","State","Projects"],language:"ruby",examples:[{input:'commands = ["add:write tests", "add:ship", "done:1"]',output:'["1 [x] write tests", "2 [ ] ship"]'}],hints:["Keep an array of hashes inside a TodoStore object.","A missing or bad index should not crash the report."],starter:`class TodoStore
  # Store items, add them, complete them by number, and format a report.
end

def todo_report(commands)
  # Apply each command and return the report lines.
end`,solution:`class TodoStore
  def initialize
    @items = []
  end

  def add(text)
    @items << { text: text, done: false }
  end

  def complete(number)
    item = @items[number - 1]
    item[:done] = true if item
  end

  def report
    @items.each_with_index.map do |item, index|
      mark = item[:done] ? "x" : " "
      "#{index + 1} [#{mark}] #{item[:text]}"
    end
  end
end

def todo_report(commands)
  store = TodoStore.new
  commands.each do |command|
    action, argument = command.split(":", 2)
    store.add(argument) if action == "add" && argument
    store.complete(argument.to_i) if action == "done"
  end
  store.report
end`,tests:[{args:[["add:write tests","add:ship","done:1"]],expected:["1 [x] write tests","2 [ ] ship"]},{args:[["add:one"]],expected:["1 [ ] one"]},{args:[["done:9","add:later"]],expected:["1 [ ] later"]}]})];var P=[h({id:"rm-line-stats",title:"Line statistics",statement:'Return a summary in the form "lines=<n> words=<n>" for the text. Count non-empty lines and whitespace-separated words.',difficulty:"Easy",functionName:"line_stats",params:[{name:"text",type:"string"}],returns:{type:"string"},tags:["Files","Shell","Strings"],language:"ruby",examples:[{input:`text = "one two
three
"`,output:'"lines=2 words=3"'}],hints:["split lines and reject blank ones.","split without an argument separates on whitespace."],starter:`def line_stats(text)
  # Count useful lines and words, then format the summary.
end`,solution:`def line_stats(text)
  lines = text.to_s.lines.map(&:strip).reject(&:empty?)
  "lines=#{lines.length} words=#{text.to_s.split.length}"
end`,tests:[{args:[`one two
three
`],expected:"lines=2 words=3"},{args:["single"],expected:"lines=1 words=1"},{args:[""],expected:"lines=0 words=0"}]}),h({id:"rm-url-origin",title:"URL origin",statement:"Return the scheme, host, and non-default port of a URL, without a path or query. Omit the port when it is the default for the scheme.",difficulty:"Medium",functionName:"url_origin",params:[{name:"url",type:"string"}],returns:{type:"string"},tags:["URLs","Parsing","Web"],language:"ruby",examples:[{input:'url = "https://example.com/docs?page=2"',output:'"https://example.com"'}],hints:["URI.parse gives you scheme, host, and port.","The default port is 443 for https and 80 for http."],starter:`require "uri"

def url_origin(url)
  # Parse the URL and rebuild the origin.
end`,solution:`require "uri"

def url_origin(url)
  uri = URI.parse(url)
  origin = "#{uri.scheme}://#{uri.host}"
  default = uri.scheme == "https" ? 443 : 80
  origin += ":#{uri.port}" unless uri.port == default
  origin
end`,tests:[{args:["https://example.com/docs?page=2"],expected:"https://example.com"},{args:["http://localhost:8080/a"],expected:"http://localhost:8080"},{args:["https://example.com:8443/"],expected:"https://example.com:8443"}]}),h({id:"rm-parse-options",title:"Parse command-line options",statement:'Parse an argument array into sorted "key=value" entries. A flag with no following value is true; a following token that does not start with -- is its value.',difficulty:"Medium",functionName:"parse_options",params:[{name:"args",type:"string[]"}],returns:{type:"string[]"},tags:["CLI","ARGV","Parsing"],language:"ruby",examples:[{input:'args = ["--name", "Ada", "--verbose"]',output:'["name=Ada", "verbose=true"]'}],hints:["Walk the array with an index so you can consume a value.","Skip tokens that do not start with --."],starter:`def parse_options(args)
  # Collect option names and values, then sort the entries.
end`,solution:`def parse_options(args)
  options = {}
  index = 0
  while index < args.length
    token = args[index]
    if token.start_with?("--")
      key = token[2..]
      following = args[index + 1]
      if following && !following.start_with?("--")
        options[key] = following
        index += 1
      else
        options[key] = "true"
      end
    end
    index += 1
  end
  options.map { |key, value| "#{key}=#{value}" }.sort
end`,tests:[{args:[["--name","Ada","--verbose"]],expected:["name=Ada","verbose=true"]},{args:[["--port","8080"]],expected:["port=8080"]},{args:[["file.txt"]],expected:[]}]}),h({id:"rm-html-links",title:"Extract HTML links",statement:"Return every unique href value in the HTML, sorted alphabetically. Handle both single and double quotes.",difficulty:"Medium",functionName:"html_links",params:[{name:"html",type:"string"}],returns:{type:"string[]"},tags:["HTML","Regular expressions","Web"],language:"ruby",examples:[{input:`html = '<a href="/docs">Docs</a><a href="/about">About</a>'`,output:'["/about", "/docs"]'}],hints:["scan with a capture group returns arrays of captures.","flatten, uniq, and sort the results."],starter:`def html_links(html)
  # Find href values, then deduplicate and sort them.
end`,solution:`def html_links(html)
  html.to_s.scan(/href=["']([^"']+)["']/).flatten.uniq.sort
end`,tests:[{args:['<a href="/docs">Docs</a><a href="/about">About</a>'],expected:["/about","/docs"]},{args:[`<a href='/docs'>Docs</a><a href="/docs">Again</a>`],expected:["/docs"]},{args:["<p>no links</p>"],expected:[]}]}),h({id:"rm-route-response",title:"Mini router",statement:'Return the response body for GET /, GET /health, or GET /hello/:name. Return "404" for an unknown path and "405" for a non-GET method.',difficulty:"Medium",functionName:"route_response",params:[{name:"method",type:"string"},{name:"path",type:"string"}],returns:{type:"string"},tags:["Web","Sinatra","Routing"],language:"ruby",examples:[{input:'method = "GET", path = "/hello/Ada"',output:'"Hello, Ada!"'}],hints:["Check the method first, then match the path shapes.","A path segment can be captured with a regular expression."],starter:`def route_response(method, path)
  # Match the method and path, then return the body.
end`,solution:`def route_response(method, path)
  return "405" unless method == "GET"
  return "Hello, world!" if path == "/"
  return "ok" if path == "/health"

  match = path.match(%r{\\A/hello/([A-Za-z0-9_-]+)\\z})
  match ? "Hello, #{match[1]}!" : "404"
end`,tests:[{args:["GET","/"],expected:"Hello, world!"},{args:["GET","/hello/Ada"],expected:"Hello, Ada!"},{args:["GET","/missing"],expected:"404"},{args:["POST","/"],expected:"405"}]}),h({id:"rm-order-summary",title:"Capstone: order summary",statement:'Each row is "name:quantity:unit_cents". Return one "name:total_cents" entry per customer, sorted by total descending and name ascending. Skip malformed rows.',difficulty:"Hard",functionName:"order_summary",params:[{name:"rows",type:"string[]"}],returns:{type:"string[]"},tags:["Capstone","Hashes","Parsing","Sorting"],language:"ruby",examples:[{input:'rows = ["Ada:2:125", "Grace:1:300", "Ada:1:50"]',output:'["Ada:300", "Grace:300"]'}],hints:["Parse all three fields and skip a row that does not have them.","Total by customer in a hash, then sort by [-total, name]."],starter:`def order_summary(rows)
  # Parse rows, total by customer, then format a sorted report.
end`,solution:`def order_summary(rows)
  totals = rows.each_with_object(Hash.new(0)) do |row, result|
    name, quantity, cents = row.split(":", 3)
    next unless name && quantity && cents
    next unless quantity.match?(/\\A\\d+\\z/) && cents.match?(/\\A\\d+\\z/)
    result[name] += quantity.to_i * cents.to_i
  end
  totals.sort_by { |name, total| [-total, name] }
        .map { |name, total| "#{name}:#{total}" }
end`,tests:[{args:[["Ada:2:125","Grace:1:300","Ada:1:50"]],expected:["Ada:300","Grace:300"]},{args:[["Ada:bad","Grace:2:100"]],expected:["Grace:200"]},{args:[[]],expected:[]}]})];var E={"rm-01-repl":{title:"Book Lab \xB7 Speak Ruby",task:"Print 12, then the integer quotient 7 / 2, then the float quotient 7.0 / 2. Three lines, in that order.",starter:`# Print the three values.
`,expected:`12
3
3.5`,hints:["Use three puts calls.","The decimal point changes the division."],solution:`puts 7 + 5
puts 7 / 2
puts 7.0 / 2
`,loot:"The receiver decides the operation: `7 / 2` is integer division, while `7.0 / 2` is float division."},"rm-02-files":{title:"Book Lab \xB7 The fallback argument",task:'Set args to an empty array, choose "world" when the first argument is missing, and print Hello, world!.',starter:`args = []
# The first argument is nil. Choose a fallback and print.
`,expected:"Hello, world!",hints:["`args.first` is nil.","Use `||` to choose the fallback."],solution:`args = []
name = args.first || "world"
puts "Hello, #{name}!"
`,loot:'`ARGV.first || "default"` is the smallest useful command-line contract: accept an argument, but never crash when it is absent.'},"rm-03-first-web":{title:"Book Lab \xB7 Build a Rack response",task:'Create a response with status 201, a content-type header, and the body "Created". Print the status, then the first body string.',starter:`response = [201, { "content-type" => "text/plain" }, ["Created"]]
# Print the status and the first body value.
`,expected:`201
Created`,hints:["The status is index 0.","The body is an array; take its first element."],solution:`response = [201, { "content-type" => "text/plain" }, ["Created"]]
puts response[0]
puts response[2].first
`,loot:"A Rack response is a triple: status, headers, body. Sinatra is a pleasant layer over that contract."},"rm-04-strings":{title:"Book Lab \xB7 Interpolate a sentence",task:'Set city to "New York" and state to "NY". Print I live in New York, NY. Use interpolation.',starter:`city = "New York"
state = "NY"
# Print the sentence with double-quoted interpolation.
`,expected:"I live in New York, NY.",hints:["Double quotes interpolate.","Put the comma after the city."],solution:`city = "New York"
state = "NY"
puts "I live in #{city}, #{state}."
`,loot:"Interpolation is not concatenation with nicer syntax: Ruby calls `to_s` on each expression, which keeps the sentence readable."},"rm-05-truth":{title:"Book Lab \xB7 The truthiness trap",task:'Print "zero is truthy" when 0 is truthy, and print "nil is falsey" when nil is falsey. The output must be exactly two lines.',starter:`# Use two guard clauses.
`,expected:`zero is truthy
nil is falsey`,hints:["In Ruby, only nil and false are falsey.",'`puts "..." if 0` is enough.'],solution:`puts "zero is truthy" if 0
puts "nil is falsey" unless nil
`,loot:"Ruby has exactly two falsey values: `nil` and `false`. Zero and the empty string are true, which makes guard clauses dependable."},"rm-06-string-iteration":{title:"Book Lab \xB7 Count the vowels",task:'Count the vowels in "Racecar" by walking its characters. Print just the number.',starter:`word = "Racecar"
count = 0
# Walk each character and count a, e, i, o, u.
`,expected:"3",hints:["Use `each_char`.",'Compare `"aeiou".include?(character.downcase)`.'],solution:`word = "Racecar"
count = 0
word.each_char do |character|
  count += 1 if "aeiou".include?(character.downcase)
end
puts count
`,loot:"`each_char` is the honest iterator when the unit is a character. It keeps the loop about text, not indexes."},"rm-07-arrays":{title:"Book Lab \xB7 Split a line",task:'Split "To be or not to be" into words. Print the word count, the first word, and the last word, each on its own line.',starter:`line = "To be or not to be"
# Split, then print count, first, last.
`,expected:`6
To
be`,hints:["`split` without an argument splits on whitespace.","Use `length`, `first`, and `last`."],solution:`line = "To be or not to be"
words = line.split
puts words.length
puts words.first
puts words.last
`,loot:"`split` turns text into an ordered collection. Once it is an array, `first`, `last`, and `length` replace index arithmetic."},"rm-08-array-toolbox":{title:"Book Lab \xB7 Deduplicate and sort",task:'Start with ["ruby", "rails", "ruby"]. Remove the duplicate, sort the result, and print rails, ruby.',starter:`words = ["ruby", "rails", "ruby"]
# uniq, sort, join with a comma and a space.
`,expected:"rails, ruby",hints:["`uniq` removes duplicates.","`sort` is alphabetical by default."],solution:`words = ["ruby", "rails", "ruby"]
puts words.uniq.sort.join(", ")
`,loot:"`uniq`, `sort`, and `join` are a complete little pipeline. Each returns a new array or string; none of them needs an index variable."},"rm-09-array-iteration":{title:"Book Lab \xB7 Squares of the evens",task:"For [1, 2, 3, 4], keep the even numbers, square each one, and print the total: 20.",starter:`numbers = [1, 2, 3, 4]
# select, map, then sum.
`,expected:"20",hints:["`select(&:even?)` keeps the evens.","`map` builds the squares; `sum` folds them."],solution:`numbers = [1, 2, 3, 4]
puts numbers.select(&:even?).map { |number| number * number }.sum
`,loot:"A readable enumerable chain names the shape of the work: keep, transform, total. The data flow is the documentation."},"rm-10-math-time":{title:"Book Lab \xB7 Human duration",task:"Convert 3661 seconds to 1h 01m 01s. Use divmod and format the minutes and seconds with two digits.",starter:`seconds = 3661
# Split into hours, minutes, and seconds, then format.
`,expected:"1h 01m 01s",hints:["`divmod(3600)` gives hours and the remainder.",'`format("%02d", value)` pads to two digits.'],solution:`seconds = 3661
hours, rest = seconds.divmod(3600)
minutes, secs = rest.divmod(60)
puts "#{hours}h #{format("%02dm", minutes)} #{format("%02ds", secs)}"
`,loot:"`divmod` returns the quotient and remainder together. It makes unit conversion a two-step story instead of a pile of modulo expressions."},"rm-11-regex":{title:"Book Lab \xB7 Pull the hashtags",task:'Extract every hashtag from "Ruby #ruby and #rails" and print each on its own line.',starter:`text = "Ruby #ruby and #rails"
# scan for # followed by word characters.
`,expected:`#ruby
#rails`,hints:["`scan` returns every match.","`\\w+` matches letters, digits, and underscores."],solution:`text = "Ruby #ruby and #rails"
puts text.scan(/#\\w+/)
`,loot:"`scan` is the right tool for every match. `match` is for the first match and its captures; choosing the right method keeps the data shape obvious."},"rm-12-hashes":{title:"Book Lab \xB7 Count the words",task:'Count the words in ["to", "be", "or", "not", "to", "be"]. Print be=2, then to=2.',starter:`words = ["to", "be", "or", "not", "to", "be"]
# tally, then print the two counts.
`,expected:`be=2
to=2`,hints:["`tally` returns a hash of word to count.",'Read with `counts["be"]`.'],solution:`words = ["to", "be", "or", "not", "to", "be"]
counts = words.tally
puts "be=#{counts["be"]}"
puts "to=#{counts["to"]}"
`,loot:"`tally` is a one-word frequency table. It is the shortest bridge from a list of things to a hash of facts."},"rm-13-methods":{title:"Book Lab \xB7 A palindrome predicate",task:'Write palindrome?(text) so it ignores case. Print true for "Racecar" and false for "Ruby".',starter:`def palindrome?(text)
  # Compare normalized text with its reverse.
end

puts palindrome?("Racecar")
puts palindrome?("Ruby")
`,expected:`true
false`,hints:["downcase before comparing.","`text.downcase == text.downcase.reverse`."],solution:`def palindrome?(text)
  normalized = text.downcase
  normalized == normalized.reverse
end

puts palindrome?("Racecar")
puts palindrome?("Ruby")
`,loot:"A predicate name ends with a question mark and returns a boolean. The call site then reads like the question you are asking."},"rm-14-chaining":{title:"Book Lab \xB7 Clean the tag pipeline",task:'Turn " Ruby, rails ,ruby " into rails, ruby. Split, trim, lowercase, drop blanks, deduplicate, sort, and join.',starter:`raw = " Ruby, rails ,ruby "
# Build the clean pipeline.
`,expected:"rails, ruby",hints:["Split before trimming.","`reject(&:empty?)` removes blank tags."],solution:`raw = " Ruby, rails ,ruby "
tags = raw.split(",").map { |tag| tag.strip.downcase }.reject(&:empty?).uniq.sort
puts tags.join(", ")
`,loot:"A chain is good when each link has one job. If a link needs a comment to explain it, name the intermediate value."},"rm-15-blocks":{title:"Book Lab \xB7 Yield three sparks",task:"Write three_times so it yields three times. Call it with a block that prints spark. The output is spark three times.",starter:`def three_times
  # yield three times
end

three_times { puts "spark" }
`,expected:`spark
spark
spark`,hints:["`3.times` runs a block three times.","Inside three_times, call `yield`."],solution:`def three_times
  3.times { yield }
end

three_times { puts "spark" }
`,loot:"A block is deferred behaviour. The method owns the repetition; the caller owns the action. That split is why Ruby iterators feel like syntax."},"rm-16-map":{title:"Book Lab \xB7 State name lengths",task:'For ["California", "New York"], print an array of the name lengths with p: [10, 8].',starter:`states = ["California", "New York"]
# map each state to its length, then p the result.
`,expected:"[10, 8]",hints:["`map(&:length)` is the short form.","Use `p`, not `puts`, to see the brackets."],solution:`states = ["California", "New York"]
p states.map(&:length)
`,loot:"`map` returns a new array with one result per input. It is the cleanest way to change the shape of every item without mutating the original."},"rm-17-select":{title:"Book Lab \xB7 Keep the palindromes",task:'From ["level", "ruby", "noon"], keep the words that read the same backward. Print them joined by a comma: level,noon.',starter:`words = ["level", "ruby", "noon"]
# select palindromes and join them.
`,expected:"level,noon",hints:["A word is a palindrome when it equals its reverse.","`select { |word| word == word.reverse }`."],solution:`words = ["level", "ruby", "noon"]
puts words.select { |word| word == word.reverse }.join(",")
`,loot:"`select` keeps the items for which the block is truthy. The original order survives, which is usually exactly what a report needs."},"rm-18-reduce":{title:"Book Lab \xB7 Fold the total",task:"Use reduce with an initial value to sum [1, 2, 3, 4]. Print the total: 10.",starter:`numbers = [1, 2, 3, 4]
# reduce with 0 as the starting accumulator.
`,expected:"10",hints:["The block receives the accumulator and the current number.","Return `sum + number`."],solution:`numbers = [1, 2, 3, 4]
puts numbers.reduce(0) { |sum, number| sum + number }
`,loot:"The initial value is the identity of the fold: 0 for a sum, 1 for a product, an empty hash for a report. It also defines the empty case."},"rm-19-objects":{title:"Book Lab \xB7 A Phrase object",task:'Define Phrase with initialize(text) and palindrome?. Print true for Phrase.new("Racecar").palindrome?.',starter:`class Phrase
  # Store the text and expose palindrome?.
end

puts Phrase.new("Racecar").palindrome?
`,expected:"true",hints:["Store `@text` in initialize.","Normalize with downcase before comparing."],solution:`class Phrase
  def initialize(text)
    @text = text
  end

  def palindrome?
    normalized = @text.downcase
    normalized == normalized.reverse
  end
end

puts Phrase.new("Racecar").palindrome?
`,loot:"An object bundles state with the behaviour that protects it. The caller asks a question; it does not reach into the object and reverse the string itself."},"rm-20-classes":{title:"Book Lab \xB7 A Word is a String",task:'Define Word < String with palindrome?. Print true for Word.new("level").palindrome?.',starter:`class Word < String
  # Add palindrome? using self.
end

puts Word.new("level").palindrome?
`,expected:"true",hints:["The receiver is already a String.","`self == reverse` is enough for a simple word."],solution:`class Word < String
  def palindrome?
    self == reverse
  end
end

puts Word.new("level").palindrome?
`,loot:"Inheritance is honest only when the is-a sentence is true. A Word is a String; a Report is not a CSV writer."},"rm-21-modules-errors":{title:"Book Lab \xB7 Mix in Palindrome",task:'Define a Palindrome module with palindrome?, include it in String, and print true for "Racecar".downcase.palindrome?.',starter:`module Palindrome
  # Define palindrome? using self.
end

class String
  # include the module
end

puts "Racecar".downcase.palindrome?
`,expected:"true",hints:["Inside the module, `self` is the String receiver.","`include Palindrome` adds the method to String."],solution:`module Palindrome
  def palindrome?
    self == reverse
  end
end

class String
  include Palindrome
end

puts "Racecar".downcase.palindrome?
`,loot:"A module is shared behaviour without a fake family tree. Include it when the capability is real, not when the inheritance diagram looks tidy."},"rm-22-files":{title:"Book Lab \xB7 Read like a file",task:"Treat the text as file contents. Split it into non-empty lines, deduplicate, sort, and print each color on its own line.",starter:`text = "red\\nblue\\nred\\n"
# Split into lines, strip, reject blanks, uniq, sort, print.
`,expected:`blue
red`,hints:["`lines` gives you each line.","Strip before rejecting blanks."],solution:`text = "red\\nblue\\nred\\n"
colors = text.lines.map(&:strip).reject(&:empty?).uniq.sort
puts colors
`,loot:"File processing is line processing at scale. Strip, reject blanks, then shape the data; the file source should not leak into the rules."},"rm-23-gems":{title:"Book Lab \xB7 A versioned namespace",task:'Define Palindrome::VERSION as "1.0.0" and print it. This is the seam a real gem exposes.',starter:`module Palindrome
  # Add VERSION.
end

# Print the version.
`,expected:"1.0.0",hints:["Constants start with an uppercase letter.","Read it with `Palindrome::VERSION`."],solution:`module Palindrome
  VERSION = "1.0.0"
end

puts Palindrome::VERSION
`,loot:"A gem needs a namespace and a version. The namespace prevents collisions; the version lets Bundler reason about compatibility."},"rm-24-testing":{title:"Book Lab \xB7 Make a test pass",task:'Write assert_equal so it raises on a mismatch. Use it to check 2 + 2 and "level".reverse, then print 2 examples pass.',starter:`def assert_equal(expected, actual)
  # Raise unless they match.
end

# Add two assertions.
puts "2 examples pass"
`,expected:"2 examples pass",hints:["Use `raise` with the expected and actual values.","A correct assertion prints nothing."],solution:`def assert_equal(expected, actual)
  return if expected == actual
  raise "expected #{expected.inspect}, got #{actual.inspect}"
end

assert_equal(4, 2 + 2)
assert_equal("level", "level".reverse)
puts "2 examples pass"
`,loot:"A test is a claim that can fail. If an assertion cannot fail, it is decoration; if it fails for the right reason, it is a specification."},"rm-25-shell":{title:"Book Lab \xB7 A command-line summary",task:"Count non-empty lines and words in the text, then print lines=2 words=3.",starter:`text = "one two\\nthree\\n"
# Count non-empty lines and words.
`,expected:"lines=2 words=3",hints:["`lines` returns each line.","`split` counts whitespace-separated words."],solution:`text = "one two\\nthree\\n"
lines = text.lines.map(&:strip).reject(&:empty?)
puts "lines=#{lines.length} words=#{text.split.length}"
`,loot:"A small stdin/stdout tool composes: data on stdout, diagnostics on stderr, one transformation per program. That is a durable interface."},"rm-26-urls":{title:"Book Lab \xB7 Parse an origin",task:"Parse https://example.com/docs?page=2 and print its origin: https://example.com.",starter:`require "uri"
url = "https://example.com/docs?page=2"
# Print scheme://host.
`,expected:"https://example.com",hints:["`URI.parse(url)` gives named parts.","Interpolate scheme and host."],solution:`require "uri"
url = "https://example.com/docs?page=2"
uri = URI.parse(url)
puts "#{uri.scheme}://#{uri.host}"
`,loot:"A URL is structured data. Parse it before comparing it; the origin is scheme, host, and port, not the whole string."},"rm-27-cli-html":{title:"Book Lab \xB7 Parse a flag",task:'Set args to ["--name", "Ada"]. Read the value after --name and print name=Ada.',starter:`args = ["--name", "Ada"]
# The flag is args[0], its value is args[1].
`,expected:"name=Ada",hints:["Remove the leading -- from the flag.","Use the following token as the value."],solution:`args = ["--name", "Ada"]
key = args[0].delete_prefix("--")
value = args[1]
puts "#{key}=#{value}"
`,loot:"Parse the command line once at the edge. The core method should accept ordinary values, not raw ARGV strings."},"rm-28-sinatra":{title:"Book Lab \xB7 The palindrome route",task:'Write route_response so GET /palindrome/racecar returns "true", /palindrome/ruby returns "false", and an unknown path returns "404". Print both results.',starter:`def route_response(method, path)
  # Match GET /palindrome/:word and test the word.
end

puts route_response("GET", "/palindrome/racecar")
puts route_response("GET", "/palindrome/ruby")
`,expected:`true
false`,hints:["Capture the word with a regex.","Compare the word with its reverse."],solution:`def route_response(method, path)
  return "404" unless method == "GET"
  match = path.match(%r{\\A/palindrome/([A-Za-z0-9]+)\\z})
  return "404" unless match
  word = match[1].downcase
  (word == word.reverse).to_s
end

puts route_response("GET", "/palindrome/racecar")
puts route_response("GET", "/palindrome/ruby")
`,loot:"A route is a small decision: match the shape, capture the value, return the body. The server is the wrapper, not the idea."},"rm-29-web-audit":{title:"Book Lab \xB7 Audit the links",task:"Extract the unique href values from the HTML, sort them, and print each on its own line.",starter:`html = '<a href="/docs">Docs</a><a href="/about">About</a><a href="/docs">Again</a>'
# scan, flatten, uniq, sort, print.
`,expected:`/about
/docs`,hints:["A capture group returns only the href.","`scan(...).flatten.uniq.sort`."],solution:`html = '<a href="/docs">Docs</a><a href="/about">About</a><a href="/docs">Again</a>'
links = html.scan(/href=["']([^"']+)["']/).flatten.uniq.sort
puts links
`,loot:"A narrow regex can audit a controlled fragment; arbitrary HTML needs a parser. Knowing the difference is the real web skill."},"rm-30-final":{title:"Book Lab \xB7 Final boss: palindrome report",task:'For ["racecar", "ruby", "level"], print one line per word in the form word: true or word: false. Use a method and a map.',starter:`words = ["racecar", "ruby", "level"]
# Write palindrome? and print the report.
`,expected:`racecar: true
ruby: false
level: true`,hints:["Define a predicate first.","Map each word to an interpolated line, then puts the array."],solution:`def palindrome?(word)
  word == word.reverse
end

words = ["racecar", "ruby", "level"]
report = words.map { |word| "#{word}: #{palindrome?(word)}" }
puts report
`,loot:"You can now take a raw list, apply a named rule, format the result, and prove it. That is the whole shape of a useful Ruby program."}};var I=[...y,...v,...k,...x,...R,...A,..._,...T,...S,...q],L=[...j,...W,...C,...P],z=I.map(d=>{let u=E[d.id];if(!u)return d;let c=[...d.sections],p=c.findIndex(b=>b?.type==="callout"&&b.title==="80-minute mission");return c.splice(p>=0?p:c.length,0,{type:"lab",...u}),{...d,sections:c}}),je=f({id:"ruby-mastery-path",title:"Ruby Mastery: 40 hours to dangerous",description:"A complete 40-hour Ruby learning path built around the full chapter arc of Learn Enough Ruby to Be Dangerous: 30 focused missions, 30 editable Book Labs, 30 graded problems, retrieval practice, quizzes, checkpoints, sparks, loot, and four boss fights. Original explanations and exercises throughout.",problems:L,tutorials:z,paths:[{id:"ruby-mastery",title:"Ruby Mastery",summary:"Thirty 80-minute missions from the REPL to a live Sinatra app, with an editable Book Lab, retrieval practice, and a graded problem in every mission.",language:"ruby",level:"beginner",stages:[{title:"Stage 1 \xB7 First contact",summary:"The REPL, files, the web, strings, truth, arrays, and enumeration. Nine missions, 12 hours.",tutorials:["rm-01-repl","rm-02-files","rm-03-first-web","rm-04-strings","rm-05-truth","rm-06-string-iteration","rm-07-arrays","rm-08-array-toolbox","rm-09-array-iteration"],problems:["rm-introduction","rm-command-greeting","rm-query-value","rm-shout","rm-club-entry","rm-palindrome","rm-word-slice","rm-leaderboard","rm-numbered-list"]},{title:"Stage 2 \xB7 Data and transformation",summary:"Math, time, regexes, hashes, methods, blocks, map, select, and reduce. Nine missions, 12 hours.",tutorials:["rm-10-math-time","rm-11-regex","rm-12-hashes","rm-13-methods","rm-14-chaining","rm-15-blocks","rm-16-map","rm-17-select","rm-18-reduce"],problems:["rm-duration","rm-extract-emails","rm-word-index","rm-grade","rm-clean-tags","rm-batch-items","rm-format-prices","rm-valid-events","rm-line-total"]},{title:"Stage 3 \xB7 Objects and engineering",summary:"Objects, classes, modules, exceptions, files, gems, tests, and a boss fight. Six missions, 8 hours.",tutorials:["rm-19-objects","rm-20-classes","rm-21-modules-errors","rm-22-files","rm-23-gems","rm-24-testing"],problems:["rm-counter","rm-todo-report","rm-parse-integer","rm-filter-logs","rm-gem-names","rm-temperature-average"]},{title:"Stage 4 \xB7 Web and capstone",summary:"Shell tools, URLs, CLI/HTML, Sinatra, a web audit, and the final boss. Six missions, 8 hours.",tutorials:["rm-25-shell","rm-26-urls","rm-27-cli-html","rm-28-sinatra","rm-29-web-audit","rm-30-final"],problems:["rm-line-stats","rm-url-origin","rm-parse-options","rm-route-response","rm-html-links","rm-order-summary"]}]}]});export{je as a};
