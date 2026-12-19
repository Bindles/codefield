import{g as o}from"./route-chunk-E6BRWUD7.js";import{b as u}from"./route-chunk-UFNJ6HEC.js";var t=r=>({type:"prose",html:r}),e=(r,i,l={})=>({type:"code",code:r,caption:i,...l}),s=(r,i,l="tip")=>({type:"callout",title:r,html:i,tone:l}),a=(r,i,l,d)=>({type:"quiz",question:r,options:i,answer:l,explain:d}),n=(r,i,l,d,c)=>({prompt:r,starter:i,expect:{kind:"output",value:l},hints:d,solution:c}),p=[{id:"ruby-greeting",title:"Say hello",statement:'Return a greeting in the form "Hello, name!".',difficulty:"Easy",functionName:"greeting",params:[{name:"name",type:"string"}],returns:{type:"string"},tags:["Strings"],examples:[{input:'name = "Ada"',output:'"Hello, Ada!"'}],hints:["Use string interpolation inside double quotes."],solution:`def greeting(name)
  "Hello, #{name}!"
end`,tests:[{args:["Ada"],expected:"Hello, Ada!"},{args:["Ruby"],expected:"Hello, Ruby!"}]},{id:"ruby-titleize",title:"Titleize",statement:"Return the words in title case. Strip extra spaces and capitalize the first letter of every word.",difficulty:"Easy",functionName:"titleize",params:[{name:"text",type:"string"}],returns:{type:"string"},tags:["Strings","Blocks"],examples:[{input:'text = "the RAILS way"',output:'"The Rails Way"'}],hints:["split, then map with capitalize, then join with one space."],solution:`def titleize(text)
  text.split.map(&:capitalize).join(" ")
end`,tests:[{args:["the RAILS way"],expected:"The Rails Way"},{args:["  hello   world "],expected:"Hello World"},{args:["ruby on rails"],expected:"Ruby On Rails"}]},{id:"ruby-shipping-fee",title:"Shipping fee",statement:"Return 0 when the order total is at least 50. Otherwise return 5.",difficulty:"Easy",functionName:"shipping_fee",params:[{name:"total",type:"integer"}],returns:{type:"integer"},tags:["Numbers","Conditionals"],examples:[{input:"total = 50",output:"0"}],hints:["A ternary expression keeps this to one line."],solution:`def shipping_fee(total)
  total >= 50 ? 0 : 5
end`,tests:[{args:[50],expected:0},{args:[49],expected:5},{args:[120],expected:0}]},{id:"ruby-running-balance",title:"Running balance",statement:"Given a list of changes, return the balance after each change. The balance starts at zero.",difficulty:"Easy",functionName:"running_balance",params:[{name:"changes",type:"integer[]"}],returns:{type:"integer[]"},tags:["Arrays","Blocks"],examples:[{input:"changes = [10, -3, 5]",output:"[10, 7, 12]"}],hints:["Keep a total outside the block, then map each change to the new total."],solution:`def running_balance(changes)
  total = 0
  changes.map { |change| total += change }
end`,tests:[{args:[[10,-3,5]],expected:[10,7,12]},{args:[[-5,5]],expected:[-5,0]},{args:[[]],expected:[]}]},{id:"ruby-word-frequency",title:"Top three words",statement:"Count lowercase words in the text and return the three most common. Break ties alphabetically.",difficulty:"Medium",functionName:"top_words",params:[{name:"text",type:"string"}],returns:{type:"string[]"},tags:["Hashes","Blocks"],examples:[{input:'text = "the cat and the dog and the bird"',output:'["the", "and", "bird"]'}],hints:["downcase and scan for words, then tally and sort by [-count, word]."],solution:`def top_words(text)
  words = text.downcase.scan(/[a-z]+/)
  words.tally.sort_by { |word, count| [-count, word] }.first(3).map(&:first)
end`,tests:[{args:["the cat and the dog and the bird"],expected:["the","and","bird"]},{args:["Ruby ruby RAILS"],expected:["ruby","rails"]},{args:[""],expected:[]}]},{id:"ruby-even-squares",title:"Even squares",statement:"Return the square of every even number, in the original order.",difficulty:"Easy",functionName:"even_squares",params:[{name:"numbers",type:"integer[]"}],returns:{type:"integer[]"},tags:["Arrays","Blocks"],examples:[{input:"numbers = [1, 2, 3, 4]",output:"[4, 16]"}],hints:["select first, then map; or use one map with a conditional."],solution:`def even_squares(numbers)
  numbers.select(&:even?).map { |number| number * number }
end`,tests:[{args:[[1,2,3,4]],expected:[4,16]},{args:[[0,-2,5]],expected:[0,4]},{args:[[1,3]],expected:[]}]},{id:"ruby-longest-word",title:"Longest word",statement:"Return the longest word in a sentence. If two words tie, return the first one.",difficulty:"Easy",functionName:"longest_word",params:[{name:"sentence",type:"string"}],returns:{type:"string"},tags:["Strings","Enumerable"],examples:[{input:'sentence = "Ruby makes hard ideas simple"',output:'"simple"'}],hints:["split the sentence, then max_by length."],solution:`def longest_word(sentence)
  sentence.split.max_by(&:length) || ""
end`,tests:[{args:["Ruby makes hard ideas simple"],expected:"simple"},{args:["one two"],expected:"one"},{args:[""],expected:""}]},{id:"ruby-safe-divide",title:"Safe divide",statement:"Divide a by b. Return 0.0 when b is zero.",difficulty:"Easy",functionName:"safe_divide",params:[{name:"a",type:"double"},{name:"b",type:"double"}],returns:{type:"double"},tags:["Exceptions","Numbers"],examples:[{input:"a = 10.0, b = 4.0",output:"2.5"}],hints:["Guard zero before dividing. Float division by zero gives Infinity, not an exception."],solution:`def safe_divide(a, b)
  return 0.0 if b.to_f.zero?
  a.to_f / b
end`,tests:[{args:[10,4],expected:2.5},{args:[9,3],expected:3},{args:[1,0],expected:0}]},{id:"ruby-csv-total",title:"CSV total",statement:'Each row is "name,amount". Return the integer sum of all amounts.',difficulty:"Easy",functionName:"csv_total",params:[{name:"rows",type:"string[]"}],returns:{type:"integer"},tags:["Strings","Arrays"],examples:[{input:'rows = ["Ada,3", "Grace,5"]',output:"8"}],hints:["split each row on the comma and take the last field."],solution:`def csv_total(rows)
  rows.sum { |row| row.split(",").last.to_i }
end`,tests:[{args:[["Ada,3","Grace,5"]],expected:8},{args:[["one,10","two,20","three,30"]],expected:60},{args:[[]],expected:0}]},{id:"ruby-normalize-tag",title:"Normalize a tag",statement:"Lowercase the text, trim it, replace runs of non-letters and non-digits with one hyphen, and remove leading or trailing hyphens.",difficulty:"Medium",functionName:"normalize_tag",params:[{name:"text",type:"string"}],returns:{type:"string"},tags:["Strings","Testing"],examples:[{input:'text = "Ruby on Rails!"',output:'"ruby-on-rails"'}],hints:["gsub is your friend. Run it twice: once for the middle, once for the edges."],solution:`def normalize_tag(text)
  text.downcase.strip.gsub(/[^a-z0-9]+/, "-").gsub(/^-|-$/, "")
end`,tests:[{args:["  Ruby on Rails! "],expected:"ruby-on-rails"},{args:["SQL & You"],expected:"sql-you"},{args:["!!!"],expected:""}]},{id:"ruby-query-params",title:"Sort query parameters",statement:'Given a query string such as "q=ruby&page=2", return the pairs sorted by key, each as "key=value".',difficulty:"Medium",functionName:"sorted_params",params:[{name:"query",type:"string"}],returns:{type:"string[]"},tags:["Strings","Hashes"],examples:[{input:'query = "q=ruby&page=2"',output:'["page=2", "q=ruby"]'}],hints:["split on &, then sort the strings; the key is the part before =."],solution:`def sorted_params(query)
  query.split("&").reject(&:empty?).sort
end`,tests:[{args:["q=ruby&page=2"],expected:["page=2","q=ruby"]},{args:["b=2&a=1"],expected:["a=1","b=2"]},{args:[""],expected:[]}]},o({id:"ruby-word-report",title:"Word report",statement:'Given words and a minimum length, return one "word:length" entry for every word at least that long. Sort longest first, then alphabetically.',difficulty:"Medium",functionName:"word_report",params:[{name:"words",type:"string[]"},{name:"min_length",type:"integer"}],returns:{type:"string[]"},tags:["Blocks","Strings","Sorting"],language:"ruby",examples:[{input:'words = ["ruby", "rails", "go", "rust"], min_length = 3',output:'["rails:5", "ruby:4", "rust:4"]'}],hints:["Select by length, then sort by [-length, word].","Build the final string with interpolation inside map."],starter:`def word_report(words, min_length)
  # Keep the words that are long enough, order them, then format each one.
end`,solution:`def word_report(words, min_length)
  words.select { |word| word.length >= min_length }
       .sort_by { |word| [-word.length, word] }
       .map { |word| "#{word}:#{word.length}" }
end`,tests:[{args:[["ruby","rails","go","rust"],3],expected:["rails:5","ruby:4","rust:4"]},{args:[["one","two","three"],4],expected:["three:5"]},{args:[[],1],expected:[]}]}),o({id:"ruby-group-anagrams",title:"Group anagrams",statement:"Group words that are anagrams of one another. Sort each group alphabetically and sort the groups by their first word.",difficulty:"Medium",functionName:"group_anagrams",params:[{name:"words",type:"string[]"}],returns:{type:"string[][]"},tags:["Enumerable","Hashes","Strings"],language:"ruby",examples:[{input:'words = ["listen", "silent", "enlist", "google", "gooegl"]',output:'[["enlist", "listen", "silent"], ["gooegl", "google"]]'}],hints:["Two anagrams have the same sorted letters.","group_by gives you a hash; transform its values before sorting."],starter:`def group_anagrams(words)
  # Build a key from each word, group the words, then sort the result.
end`,solution:`def group_anagrams(words)
  words.group_by { |word| word.downcase.chars.sort.join }
       .values
       .map { |group| group.sort }
       .sort_by { |group| group.first.downcase }
end`,tests:[{args:[["listen","silent","enlist","google","gooegl"]],expected:[["enlist","listen","silent"],["gooegl","google"]]},{args:[["a","b","a"]],expected:[["a","a"],["b"]]},{args:[[]],expected:[]}]}),o({id:"ruby-valid-price-total",title:"Valid price total",statement:'Each row is "name:price". Return the total in cents, skipping malformed and negative prices.',difficulty:"Medium",functionName:"valid_price_total",params:[{name:"rows",type:"string[]"}],returns:{type:"integer"},tags:["Exceptions","Strings","Numbers"],language:"ruby",examples:[{input:'rows = ["book:12.50", "bad", "tea:3.25"]',output:"1575"}],hints:["Parse the price as a Float inside the block.","Use next to skip a bad row and rescue ArgumentError near the parse."],starter:`def valid_price_total(rows)
  rows.sum do |row|
    # Parse the amount and convert it to cents; return 0 for a bad row.
  end
end`,solution:`def valid_price_total(rows)
  rows.sum do |row|
    _name, raw = row.split(":", 2)
    next 0 if raw.nil?
    cents = (Float(raw) * 100).round
    cents.negative? ? 0 : cents
  rescue ArgumentError
    0
  end
end`,tests:[{args:[["book:12.50","bad","tea:3.25"]],expected:1575},{args:[["item:0.10","item:0.20"]],expected:30},{args:[[]],expected:0}]}),o({id:"ruby-json-metrics",title:"JSON metrics",statement:'Parse a JSON object with an events array. Sum the ms values by event name, then return "name:total" entries sorted by total descending and name ascending.',difficulty:"Medium",functionName:"json_metrics",params:[{name:"json",type:"string"}],returns:{type:"string[]"},tags:["JSON","Hashes","Sorting"],language:"ruby",examples:[{input:'json = {"events":[{"name":"api","ms":12},{"name":"render","ms":7},{"name":"api","ms":8}]}',output:'["api:20", "render:7"]'}],hints:['require "json" and use JSON.parse.',"each_with_object(Hash.new(0)) keeps the totals compact."],starter:`require "json"

def json_metrics(json)
  # Parse the events, total each name, then sort and format the result.
end`,solution:`require "json"

def json_metrics(json)
  events = Array(JSON.parse(json)["events"])
  totals = events.each_with_object(Hash.new(0)) do |event, result|
    result[event["name"].to_s] += event["ms"].to_i
  end
  totals.sort_by { |name, total| [-total, name] }
        .map { |name, total| "#{name}:#{total}" }
rescue JSON::ParserError, TypeError
  []
end`,tests:[{args:['{"events":[{"name":"api","ms":12},{"name":"render","ms":7},{"name":"api","ms":8}]}'],expected:["api:20","render:7"]},{args:['{"events":[]}'],expected:[]},{args:["not json"],expected:[]}]}),o({id:"ruby-dynamic-config",title:"Dynamic configuration",statement:'Given "key=value" pairs and a key, return the matching value. Return "missing" when the key is absent.',difficulty:"Medium",functionName:"dynamic_value",params:[{name:"pairs",type:"string[]"},{name:"key",type:"string"}],returns:{type:"string"},tags:["Metaprogramming","Objects"],language:"ruby",examples:[{input:'pairs = ["theme=dark", "lang=ruby"], key = "lang"',output:'"ruby"'}],hints:["Turn the pair strings into a hash first.","A method_missing reader can look up the key and call super when it is absent."],starter:`class DynamicConfig
  # Build a reader that responds to configured keys.
end

def dynamic_value(pairs, key)
  # Return the configured value or "missing".
end`,solution:`class DynamicConfig
  def initialize(values)
    @values = values
  end

  def method_missing(name, *args)
    return @values[name.to_s] if args.empty? && @values.key?(name.to_s)
    super
  end

  def respond_to_missing?(name, include_private = false)
    @values.key?(name.to_s) || super
  end
end

def dynamic_value(pairs, key)
  values = pairs.each_with_object({}) do |pair, result|
    name, value = pair.split("=", 2)
    result[name] = value if name && value
  end
  DynamicConfig.new(values).public_send(key)
rescue NoMethodError
  "missing"
end`,tests:[{args:[["theme=dark","lang=ruby"],"lang"],expected:"ruby"},{args:[["theme=dark"],"port"],expected:"missing"},{args:[[],"anything"],expected:"missing"}]}),o({id:"ruby-queue-total",title:"Queue total",statement:"Push every number onto a Queue, then pop until it is empty. Return the sum.",difficulty:"Easy",functionName:"queue_total",params:[{name:"numbers",type:"integer[]"}],returns:{type:"integer"},tags:["Queue","Concurrency","Blocks"],language:"ruby",examples:[{input:"numbers = [1, 2, 3]",output:"6"}],hints:["Queue#<< adds an item and Queue#pop removes one.","Stop when queue.empty? is true."],starter:`def queue_total(numbers)
  queue = Queue.new
  # Fill the queue, then drain it into a total.
end`,solution:`def queue_total(numbers)
  queue = Queue.new
  numbers.each { |number| queue << number }
  total = 0
  total += queue.pop until queue.empty?
  total
end`,tests:[{args:[[1,2,3]],expected:6},{args:[[-5,10]],expected:5},{args:[[]],expected:0}]}),o({id:"ruby-account-ledger",title:"Account ledger",statement:"Apply deposit and withdrawal operations in order. Start at 0 and ignore a withdrawal that would make the balance negative. Return the final balance.",difficulty:"Easy",functionName:"account_balance",params:[{name:"operations",type:"string[]"}],returns:{type:"integer"},tags:["Objects","Classes"],language:"ruby",examples:[{input:'operations = ["deposit:20", "withdraw:5"]',output:"15"}],hints:["Split each operation on the colon.","Keep the balance on a Ledger object and expose a reader."],starter:`class Ledger
  attr_reader :balance

  def initialize
    @balance = 0
  end

  def apply(operation)
    # Parse "deposit:20" or "withdraw:5" and update @balance.
    # Ignore a withdrawal that would make the balance negative.
  end
end

def account_balance(operations)
  # Apply every operation and return the final balance.
end`,solution:`class Ledger
  attr_reader :balance

  def initialize
    @balance = 0
  end

  def apply(operation)
    kind, amount = operation.split(":", 2)
    value = amount.to_i
    if kind == "deposit"
      @balance += value
    elsif kind == "withdraw" && value <= @balance
      @balance -= value
    end
  end
end

def account_balance(operations)
  ledger = Ledger.new
  operations.each { |operation| ledger.apply(operation) }
  ledger.balance
end`,tests:[{args:[["deposit:20","withdraw:5"]],expected:15},{args:[["withdraw:10"]],expected:0},{args:[["deposit:5","withdraw:10","deposit:3"]],expected:8},{args:[[]],expected:0}]}),o({id:"ruby-gem-names",title:"Read the Gemfile",statement:"Return the names of direct gem declarations in a Gemfile-style string, in order. Ignore comments and lines that do not declare a gem.",difficulty:"Easy",functionName:"gem_names",params:[{name:"gemfile",type:"string"}],returns:{type:"string[]"},tags:["Gems","Bundler","Text"],language:"ruby",examples:[{input:`gemfile = 'gem "rails", "~> 8.0"
gem "pg"'`,output:'["rails", "pg"]'}],hints:["Process the Gemfile line by line.","A capture group around the quoted name keeps the parsing small."],starter:`def gem_names(gemfile)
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
end`],expected:["rspec"]},{args:["# no gems here"],expected:[]}]})],h=[{id:"ruby-hello",title:"Hello, Ruby",summary:"Print values, see what Ruby sees, and learn the two output methods you will use all day.",level:"beginner",minutes:8,tags:["Ruby","Basics"],objectives:["Run a Ruby program from top to bottom.","Choose between puts and p.","Recognise strings, numbers, booleans, and nil."],sections:[t("<p>Ruby reads a file from top to bottom. There is no ceremony: an expression is a value, and a method call is a message to an object. Two output methods cover most of your early work: <code>puts</code> writes a value for a person, while <code>p</code> writes the value as Ruby sees it.</p>"),e(String.raw`puts "Hello, Ruby"
p "Hello, Ruby"
p 2 + 3
puts 2 + 3`,"puts removes the quotes. p keeps them, which is often exactly what you need while debugging."),t("<p>Everything in Ruby is an object. <code>nil</code> is the object that means \u201Cno value\u201D. <code>true</code> and <code>false</code> are objects too. A comment begins with <code>#</code> and is ignored by the interpreter.</p>"),e(String.raw`name = "Ada"
puts "Hello, #{name}"

p nil
p 3 * 4
# This line is a note for humans`,"Interpolation inside double quotes calls to_s and inserts the result."),a('Which call is best when you need to see that a value is the string "42" rather than the number 42?',["puts","p","print","inspect"],1,"p shows the programmer-facing representation, including quotes around strings."),s("Read the output, not just the code","<p>When an example surprises you, run it. Ruby is quick to answer, and the answer is more trustworthy than a guess.</p>"),s("Primary sources",'<p>This path follows the official <a href="https://docs.ruby-lang.org/en/master/">Ruby documentation</a> and the <a href="https://docs.ruby-lang.org/en/master/syntax/methods_rdoc.html">methods reference</a>. Examples are original; when a shortcut and the reference disagree, the reference wins.</p>',"note")],checkpoint:n("Print Hello, Ruby! on one line, then the sum of 3 and 4 on the next.",`puts "Hello, Ruby!"
# print 3 + 4 below`,`Hello, Ruby!
7`,["puts adds a newline.","puts 3 + 4 prints 7."],`puts "Hello, Ruby!"
puts 3 + 4`),problem:"ruby-greeting"},{id:"ruby-strings",title:"Strings that do work",summary:"Interpolation, quoting, and the handful of string methods that remove most busywork.",level:"beginner",minutes:10,tags:["Ruby","Strings"],objectives:["Interpolate only where Ruby allows it.","Clean user input with strip.","Split, join, and change case without a loop."],sections:[t("<p>Double quotes allow interpolation and escape sequences. Single quotes are literal. That difference matters when you build a sentence from a variable.</p>"),e(String.raw`name = "Ada"
puts "Hello, #{name}"
puts 'Hello, #{name}'`,"The single-quoted string prints the interpolation characters literally."),t("<p>Strings are objects, so methods travel with the value. <code>strip</code> removes surrounding whitespace, <code>upcase</code> changes case, <code>split</code> turns words into an array, and <code>join</code> puts them back together.</p>"),e(String.raw`raw = "  grace hopper  "
clean = raw.strip
puts clean.upcase
puts clean.split.map(&:capitalize).join(" ")`,"map(&:capitalize) is shorthand for map { |word| word.capitalize }."),a('What does "Hello, #{name}" print when it uses single quotes and name is "Ada"?',["Hello, Ada","Hello, #{name}","An error","Ada"],1,"Single quotes do not interpolate."),s("Prefer a method to a loop","<p>If you are writing an index variable to clean up a string, check the String methods first. Ruby usually has a shorter answer.</p>")],checkpoint:n("Clean the name, then print it in uppercase and in title case.",`name = "  grace hopper  "
# your code here`,`GRACE HOPPER
Grace Hopper`,["strip returns a new string.","split and capitalize, then join with a space."],`name = "  grace hopper  "
clean = name.strip
puts clean.upcase
puts clean.split.map(&:capitalize).join(" ")`),problem:"ruby-titleize"},{id:"ruby-numbers",title:"Numbers and decisions",summary:"Integer division, floats, comparison, truthiness, and the if that chooses a shipping fee.",level:"beginner",minutes:9,tags:["Ruby","Numbers","Logic"],objectives:["Predict integer and float division.","Use comparison and boolean operators.","Treat only nil and false as falsey."],sections:[t("<p>Ruby distinguishes integers from floats. <code>7 / 2</code> is integer division, so the answer is 3. Make either side a float and the answer becomes 3.5. Use <code>round</code> when money or display needs a fixed precision.</p>"),e(String.raw`price = 19
tax_rate = 0.08
total = price + price * tax_rate

puts total
puts total.round(2)
puts 7 / 2
puts 7.0 / 2`,"Ruby does not silently turn an integer into a float."),t('<p>Comparisons return true or false. <code>&amp;&amp;</code> means \u201Cand\u201D, <code>||</code> means \u201Cor\u201D, and <code>!</code> negates. In a condition, only <code>nil</code> and <code>false</code> count as false; <code>0</code> and <code>""</code> are true.</p>'),e(String.raw`total = 42
shipping = total >= 50 ? 0 : 5

if shipping.zero?
  puts "Free shipping"
else
  puts "Shipping: #{shipping}"
end`,"The ternary is a compact if/else. Use it when both branches are short."),a("Which value is falsey in Ruby?",["0",'""',"nil","[]"],2,"Only nil and false are falsey. Empty strings, arrays, and zero are true."),s("Name the decision","<p>When a condition grows past one line, move it into a method with a name such as <code>free_shipping?</code>. The call site then reads like the rule.</p>")],checkpoint:n("Set total to 42. Add five to it only when the total is under 50, then print the result.",`total = 42
# your code here`,"47",["Compare first, then add only on the true branch."],`total = 42
total += 5 if total < 50
puts total`),problem:"ruby-shipping-fee"},{id:"ruby-arrays",title:"Arrays, in order",summary:"Index, append, join, and walk a list with each.",level:"beginner",minutes:9,tags:["Ruby","Arrays"],objectives:["Read and change an array by index.","Use push, shovel, join, and length.","Iterate with each instead of managing an index."],sections:[t("<p>An array is an ordered list. Indexes start at zero. <code>first</code>, <code>last</code>, and <code>length</code> answer common questions without arithmetic.</p>"),e(String.raw`tools = ["ruby", "rails", "git"]
puts tools.length
puts tools[0]
puts tools.last

tools << "sql"
tools.push("docker")
puts tools.join(", ")`,"The shovel operator << appends. push does the same job."),t("<p><code>each</code> hands you one item at a time. Reach for it when the job is \u201Cdo something with every item\u201D. Reach for <code>map</code> when the job is \u201Cbuild a new array from every item\u201D.</p>"),e(String.raw`tools.each do |tool|
  puts tool.upcase
end

lengths = tools.map { |tool| tool.length }
p lengths`,"Blocks are the idiomatic loop in Ruby."),a('What is tools[1] after tools = ["ruby", "rails"]?',['"ruby"','"rails"',"nil","2"],1,"Index 0 is the first item, so index 1 is the second."),s("Block style","<p>Use <code>{ }</code> for a one-line block and <code>do \u2026 end</code> for a block that needs room. Consistency makes the shape of the code easy to scan.</p>")],checkpoint:n("Print the average of the scores. Use a float division so the answer is 80.0.",`scores = [70, 80, 90]
# your code here`,"80.0",["sum adds the list. length counts it.","Divide by length.to_f."],`scores = [70, 80, 90]
puts scores.sum / scores.length.to_f`),problem:"ruby-running-balance"},{id:"ruby-hashes",title:"Hashes and symbols",summary:"Store named values, read them safely, and count with tally.",level:"beginner",minutes:10,tags:["Ruby","Hashes"],objectives:["Write a hash with symbol keys.","Read with [], fetch, and a default.","Count repeated values with tally."],sections:[t("<p>A hash is a collection of key/value pairs. Symbols such as <code>:ruby</code> are lightweight, immutable names, which makes them the usual choice for keys.</p>"),e(String.raw`stock = { ruby: 3, rails: 2 }
puts stock[:ruby]
stock[:git] = 5

stock.each do |name, count|
  puts "#{name}: #{count}"
end`,"The symbol key syntax is name: value, not :name => value."),t("<p><code>[]</code> returns <code>nil</code> for a missing key. <code>fetch</code> lets you choose a default or raise. <code>tally</code> is the shortest way to count repeated values in an array.</p>"),e(String.raw`words = %w[to be or not to be]
p words.tally

votes = ["ruby", "rails", "ruby"]
p votes.tally["ruby"]`,"%w builds an array of words without quotes and commas."),a("Which lookup returns nil when :sql is missing?",["stock.fetch(:sql)","stock[:sql]","stock.values(:sql)","stock.key?(:sql)"],1,"[] returns nil. fetch raises unless you pass a default."),s("Choose fetch when missing is a bug","<p>Use <code>[]</code> for optional data and <code>fetch</code> when the key must exist. The failure then happens at the source, not three methods later.</p>")],checkpoint:n("Count the votes and print how many times ruby appears as ruby=2.",`votes = ["ruby", "rails", "ruby"]
# your code here`,"ruby=2",["tally returns a hash.","Read the :ruby key."],`votes = ["ruby", "rails", "ruby"]
counts = votes.tally
puts "ruby=#{counts["ruby"]}"`),problem:"ruby-word-frequency"},{id:"ruby-methods-blocks",title:"Methods and blocks",summary:"Name a piece of behaviour, pass values in, and yield control back to the caller.",level:"intermediate",minutes:11,tags:["Ruby","Methods","Blocks"],objectives:["Define methods with default arguments.","Rely on Ruby\u2019s implicit return.","Write and use a method that yields to a block."],sections:[t("<p>A method gives a name to a calculation. The last expression is returned automatically, so an explicit <code>return</code> is only needed when you leave early.</p>"),e(String.raw`def greet(name = "friend")
  "Hello, #{name}!"
end

puts greet
puts greet("Ada")`,"Default arguments keep the simple case simple."),t("<p>A block is a chunk of code passed to a method. <code>yield</code> runs it. This is how <code>each</code>, <code>map</code>, and many Ruby libraries give you a place to put your own logic.</p>"),e(String.raw`def twice
  yield
  yield
end

twice { puts "again" }

def with_total(items)
  total = items.sum
  yield total
end

with_total([2, 3, 5]) { |total| puts total }`,"The method owns the repetition; the caller owns the action."),a("What does a Ruby method return when it has no explicit return?",["nil","the last expression","the first argument","true"],1,"Ruby returns the value of the last expression evaluated."),s("Small methods, clear names","<p>A method should fit on one screen and have a name that predicts its return value. If the name needs \u201Cand\u201D, split it.</p>")],checkpoint:n("Write a method that doubles every number and print the result with p.",`def double_all(numbers)
  # your code here
end

p double_all([1, 2, 3])`,"[2, 4, 6]",["map returns a new array.","The block receives one number at a time."],`def double_all(numbers)
  numbers.map { |number| number * 2 }
end

p double_all([1, 2, 3])`),problem:"ruby-even-squares"},{id:"ruby-enumerables",title:"The enumerable toolbox",summary:"Select, map, reduce, and sort by intent instead of by loop.",level:"intermediate",minutes:10,tags:["Ruby","Enumerable"],objectives:["Choose select, map, or reduce for the job.","Sort by a computed key.","Use each_with_index when position matters."],sections:[t("<p>Most Ruby collections include <code>Enumerable</code>. Its methods describe the shape of the work: <code>select</code> keeps matching items, <code>map</code> transforms each item, and <code>reduce</code> folds the list into one value.</p>"),e(String.raw`numbers = [1, 2, 3, 4, 5, 6]
evens = numbers.select { |n| n.even? }
squares = evens.map { |n| n * n }
total = numbers.reduce(0) { |sum, n| sum + n }

p evens
p squares
p total`,"The initial value 0 in reduce is the starting sum."),t("<p><code>sort_by</code> is usually clearer than <code>sort</code> with a comparison block. <code>each_with_index</code> is the right tool when the position itself matters.</p>"),e(String.raw`words = ["rails", "ruby", "sql"]
by_length = words.sort_by { |word| word.length }
p by_length

words.each_with_index do |word, index|
  puts "#{index + 1}. #{word}"
end`,"sort_by returns a new array; the original is unchanged."),a("Which method keeps only the values that satisfy a condition?",["map","select","reduce","sort_by"],1,"select returns the items for which the block is true."),s("Read the chain aloud","<p><code>numbers.select { \u2026 }.map { \u2026 }.reduce(0) { \u2026 }</code> reads as \u201Ckeep, transform, total\u201D. If a chain stops reading like a sentence, name an intermediate value.</p>")],checkpoint:n("Find the longest word and print it.",`words = ["ruby", "rails", "sql"]
# your code here`,"rails",["max_by takes a block that returns the value to compare."],`words = ["ruby", "rails", "sql"]
puts words.max_by { |word| word.length }`),problem:"ruby-longest-word"},{id:"ruby-classes",title:"Classes and objects",summary:"Bundle state and behaviour, then keep the state private.",level:"intermediate",minutes:12,tags:["Ruby","Objects"],objectives:["Define a class with initialize.","Use instance variables and attr_reader.","Give an object a useful to_s."],sections:[t("<p>A class is a blueprint for objects. <code>initialize</code> runs when you call <code>new</code>. Instance variables begin with <code>@</code> and belong to one object.</p>"),e(String.raw`class Book
  attr_reader :title, :pages

  def initialize(title, pages)
    @title = title
    @pages = pages
  end

  def long?
    pages > 300
  end

  def to_s
    "#{title} (#{pages} pages)"
  end
end

book = Book.new("The Pragmatic Programmer", 352)
puts book
puts book.long?`,"attr_reader creates the title and pages readers. The state stays private."),t("<p>Methods inside the class can call other methods without a receiver. <code>pages</code> is the reader; <code>@pages</code> is the variable. Prefer the reader so the class has one door to its own state.</p>"),e(String.raw`class Counter
  attr_reader :value

  def initialize
    @value = 0
  end

  def increment
    @value += 1
  end
end

counter = Counter.new
counter.increment
puts counter.value`,"A small object with a clear job is easier to test than a pile of loose variables."),a("What does attr_reader :title create?",["A class variable","A writable title","A title reader method","A new instance"],2,"attr_reader defines a method that returns the instance variable. Use attr_accessor when you also need a writer."),s("Protect the state","<p>Start with <code>attr_reader</code>. Add a writer only when another object genuinely needs to change the value. Small surfaces are easier to keep correct.</p>")],checkpoint:n("Build a counter, increment it twice, and print its value.",`class Counter
  # your code here
end

counter = Counter.new
# your code here`,"2",["initialize should set @value to 0.","increment should add one to @value."],`class Counter
  attr_reader :value

  def initialize
    @value = 0
  end

  def increment
    @value += 1
  end
end

counter = Counter.new
counter.increment
counter.increment
puts counter.value`),problem:"ruby-account-ledger"},{id:"ruby-modules-errors",title:"Modules and exceptions",summary:"Share behaviour without inheritance, and fail with a message someone can act on.",level:"intermediate",minutes:12,tags:["Ruby","Modules","Errors"],objectives:["Mix a module into a class.","Raise and rescue a specific exception.","Avoid rescuing everything by reflex."],sections:[t("<p>A module can hold methods that several classes share. <code>include</code> mixes the module into a class as instance methods. Modules also act as namespaces, which keeps similarly named classes apart.</p>"),e(String.raw`module Greeting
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

puts Person.new("Ada").greet`,"The class supplies name; the module supplies greet."),t("<p><code>raise</code> stops the current path with an exception. <code>rescue</code> handles the exception you expect. Catch a specific class, and let unexpected errors keep their stack trace.</p>"),e(String.raw`def half(number)
  raise ArgumentError, "number required" unless number.is_a?(Numeric)
  number / 2.0
end

begin
  puts half(10)
  puts half(nil)
rescue ArgumentError => error
  puts "Error: #{error.message}"
end`,"The rescue names the error class and the variable that holds it."),a("Which keyword starts handling an exception?",["raise","rescue","ensure","catch"],1,"rescue handles an exception; ensure always runs."),s("Fail loudly, fail early","<p>A clear <code>ArgumentError</code> at the boundary is kinder than a <code>NoMethodError</code> ten calls later. Validate where the value enters.</p>")],checkpoint:n("Write safe_divide. It should return nil when the divisor is zero. Print nil, then 2.5.",`def safe_divide(a, b)
  # your code here
end

p safe_divide(10, 0)
p safe_divide(10.0, 4)`,`nil
2.5`,["Rescue ZeroDivisionError.","Use 10.0 for the second call so the answer is a float."],`def safe_divide(a, b)
  a / b
rescue ZeroDivisionError
  nil
end

p safe_divide(10, 0)
p safe_divide(10.0, 4)`),problem:"ruby-safe-divide"},{id:"ruby-files",title:"Files without fear",summary:"Read, write, and stream a file one line at a time.",level:"intermediate",minutes:9,tags:["Ruby","Files"],objectives:["Write and read a small file.","Process a file one line at a time.","Close resources with a block."],sections:[t("<p><code>File.write</code> and <code>File.read</code> handle the whole file at once. They are perfect for small configuration or notes. The block form of <code>File.open</code> closes the file for you, even when the block raises.</p>"),e(String.raw`File.write("notes.txt", "Ada,3\nGrace,5\n")

text = File.read("notes.txt")
puts text

File.open("notes.txt", "r") do |file|
  file.each_line do |line|
    puts line.strip
  end
end`,"Run this one in a local terminal. The browser sandbox has no writable project folder.",{runnable:!1}),t("<p>When the file is large, stream it. <code>each_line</code> keeps only one line in memory at a time. When the file is small, read it whole and keep the code direct.</p>"),e(String.raw`rows = ["Ada,3", "Grace,5"]
total = rows.sum { |row| row.split(",").last.to_i }
puts total`,"The same parse, with the file contents represented as an array for this lesson."),a("Which form guarantees the file is closed after the block?",["File.read","File.open with a block","File.write","File.exist?"],1,"File.open with a block closes the file when the block finishes, even on error."),s("Keep paths boring","<p>Prefer relative paths inside a project and pass absolute paths only at the edge. A path is configuration, not a secret.</p>")],checkpoint:n("Each row is name,amount. Print the total amount.",`rows = ["Ada,3", "Grace,5"]
# your code here`,"8",["split each row and take the last field.","Convert it with to_i before adding."],`rows = ["Ada,3", "Grace,5"]
total = rows.sum { |row| row.split(",").last.to_i }
puts total`),problem:"ruby-csv-total"},{id:"ruby-gems",title:"Gems and Bundler",summary:"Use the standard library first, add a gem when it earns its place, and lock the result.",level:"beginner",minutes:8,tags:["Ruby","Gems"],objectives:["Install and require a gem.","Read a Gemfile.","Run a project with bundle exec."],sections:[t("<p>Ruby ships with a generous standard library. Reach for it before adding a dependency. When a gem does earn its place, install it with <code>gem install</code> for a quick experiment or declare it in a Gemfile for a project.</p>"),e(String.raw`gem install colorize
ruby -r colorize -e 'puts "hello".red'`,"A one-off experiment can use gem install. A project should use Bundler.",{runnable:!1,label:"Shell"}),t("<p>A Gemfile records direct dependencies. <code>bundle install</code> resolves them and writes the exact versions to <code>Gemfile.lock</code>. Commit the lock file so every machine gets the same set.</p>"),e(String.raw`source "https://rubygems.org"

gem "rails", "~> 8.0"
gem "pg", "~> 1.5"
gem "puma", "~> 6.4"`,"The ~> operator allows patch updates inside the named minor version.",{runnable:!1,language:"ruby"}),a("Which command runs a project command with the locked gems?",["ruby","gem run","bundle exec","bundle new"],2,"bundle exec uses the versions in Gemfile.lock."),s("Fewer gems, fewer surprises","<p>Every dependency is code you did not write and must keep updated. Add one when it saves more than it costs, and read its README before adopting it.</p>")],checkpoint:n("From these Gemfile-style lines, print the gem names in alphabetical order on one line.",`gems = ["rails 8.0", "pg 1.5", "puma 6.4"]
# your code here`,"pg, puma, rails",["split each line and take the first field.","sort the names, then join with a comma and space."],`gems = ["rails 8.0", "pg 1.5", "puma 6.4"]
puts gems.map { |line| line.split.first }.sort.join(", ")`),problem:"ruby-gem-names"},{id:"ruby-testing",title:"Tests are executable examples",summary:"Turn a claim about your code into a check that runs every time.",level:"intermediate",minutes:10,tags:["Ruby","Testing"],objectives:["Write a failing assertion.","Test the boundary, not only the happy path.","Keep test names focused on behaviour."],sections:[t("<p>A test is a small program that states what should happen. If the claim is wrong, the test fails loudly. Start with the smallest assertion that would catch the bug you are about to fix.</p>"),e(String.raw`def add(a, b)
  a + b
end

def assert_equal(expected, actual)
  return if expected == actual
  raise "expected #{expected.inspect}, got #{actual.inspect}"
end

assert_equal(4, add(2, 2))
assert_equal(0, add(-1, 1))
puts "2 examples pass"`,"The assertion helper is deliberately tiny. Minitest gives you the same idea with better reporting."),t("<p>Minitest is part of the Ruby ecosystem and ships with Rails. A test class names the behaviour and each method makes one claim.</p>"),e(String.raw`require "minitest/autorun"

class CalculatorTest < Minitest::Test
  def test_adds_two_numbers
    assert_equal 4, add(2, 2)
  end

  def test_rejects_a_non_number
    assert_raises(ArgumentError) { add("2", 2) }
  end
end`,"Run with ruby calculator_test.rb. The test method name is the documentation.",{runnable:!1}),a("What should a test do when the code is wrong?",["Print a warning","Fail","Return nil","Skip the assertion"],1,"A test should fail so the problem is visible immediately."),s("Test the edges","<p>Zero, empty, missing, and too large are where bugs live. One boundary test is worth several more examples of the happy path.</p>")],checkpoint:n('Run the two assertions. The slug method should turn "Ruby on Rails" into "ruby-on-rails". Print 1 example passes.',`def slug(text)
  # your code here
end

def assert_equal(expected, actual)
  raise "expected #{expected}, got #{actual}" unless expected == actual
end

assert_equal("ruby-on-rails", slug("Ruby on Rails"))
puts "1 example passes"`,"1 example passes",["downcase, strip, replace non-letters with hyphens, then trim the edges."],`def slug(text)
  text.downcase.strip.gsub(/[^a-z0-9]+/, "-").gsub(/^-|-$/, "")
end

def assert_equal(expected, actual)
  raise "expected #{expected}, got #{actual}" unless expected == actual
end

assert_equal("ruby-on-rails", slug("Ruby on Rails"))
puts "1 example passes"`),problem:"ruby-normalize-tag"},{id:"ruby-capstone-web",title:"Capstone: a small Ruby program",summary:"Combine strings, hashes, blocks, and sorting into a word report, then meet the web at the Rack boundary.",level:"advanced",minutes:14,tags:["Ruby","Project","Web"],objectives:["Turn raw text into a sorted report.","Explain a request as a hash and a response as a triple.","Know when Ruby ends and Rails begins."],sections:[t("<p>Here is a complete small program. It normalises text, counts words, sorts by count and then alphabetically, and prints the top two. Every part is something you have already met.</p>"),e(String.raw`text = "Ruby is small. Ruby is clear."
counts = text.downcase.scan(/[a-z]+/).tally
top = counts.sort_by { |word, count| [-count, word] }.first(2)

top.each do |word, count|
  puts "#{word}: #{count}"
end`,"Sort by negative count to get the largest counts first, then by word for stable ties."),t("<p>At the web boundary, Rack describes a request as a hash and a response as three values: status, headers, body. Rails builds on this idea, but you can see the whole contract in a few lines.</p>"),e(String.raw`env = { "REQUEST_METHOD" => "GET", "PATH_INFO" => "/" }
status = 200
headers = { "content-type" => "text/plain" }
body = ["Hello from Ruby"]

response = [status, headers, body]
p response`,"A Rack response is just an array. Rails hides the plumbing, not the idea."),a("What are the three parts of a Rack response?",["method, path, params","status, headers, body","model, view, controller","id, title, body"],1,"Rack returns status, headers, and a body that responds to each."),s("The bridge to Rails","<p>Rails adds routing, controllers, views, and a database on top of the request/response idea. The next path opens that toolbox one layer at a time.</p>")],checkpoint:n("Print the top two words as word: count, one per line.",`text = "Ruby is small. Ruby is clear."
# your code here`,`is: 2
ruby: 2`,["downcase and scan for letters.","tally, then sort_by [-count, word]."],`text = "Ruby is small. Ruby is clear."
counts = text.downcase.scan(/[a-z]+/).tally
top = counts.sort_by { |word, count| [-count, word] }.first(2)
top.each { |word, count| puts "#{word}: #{count}" }`),problem:"ruby-query-params"},{id:"ruby-blocks-procs",title:"Closures, procs, and lambdas",summary:"Use blocks as deferred code, capture local state, and choose the callable whose return rules fit the job.",language:"ruby",level:"advanced",minutes:15,tags:["Ruby","Blocks","Procs","Lambdas"],objectives:["Explain what a closure captures and when it sees a changed local.","Choose between a proc and a lambda from arity and return behaviour.","Use yield to wrap code in a method, and return a callable when the block is needed later."],sections:[t("<p>A block is not just a loop body. It is deferred code that can remember the local variables around it. A method can turn that code into a <code>Proc</code> or a lambda and keep it for later. The captured variables stay alive with the callable.</p>"),e(String.raw`def make_multiplier(factor)
  ->(number) { number * factor }
end

double = make_multiplier(2)
p double.call(21)
p double.call(50)`,"The lambda closes over factor. Each multiplier keeps its own captured value."),t("<p>A proc and a lambda are both callable objects, but they disagree on two important rules. A lambda enforces its parameter count and returns from itself. A proc is relaxed about missing arguments and, inside a method, a bare return returns from the surrounding method. Prefer a lambda unless you specifically need proc semantics.</p>"),e(String.raw`loose = proc { |a, b| [a, b] }
strict = lambda { |a, b| [a, b] }

p loose.call(1)
p loose.arity
p strict.arity
p strict.lambda?`,"The proc fills a missing argument with nil; the lambda would raise ArgumentError for that call."),e(String.raw`def with_logging
  yield
rescue => error
  puts "failed: #{error.class}"
end

with_logging { puts "working" }
with_logging { raise "boom" }`,"The method wraps the block in one error boundary instead of repeating rescue at every call site."),a("Which callable enforces its parameter list at call time?",["proc","lambda","block","yield"],1,"A lambda checks arity and returns from itself, like a tiny method.")],checkpoint:n("Build a multiplier with make_multiplier(3), then print triple.call(7), triple.lambda?, and triple.call(2).",`def make_multiplier(factor)
  # return a lambda that multiplies by factor
end

triple = make_multiplier(3)
# print the three values`,`21
true
6`,["Use the arrow lambda syntax.","A lambda responds true to lambda?."],`def make_multiplier(factor)
  ->(number) { number * factor }
end

triple = make_multiplier(3)
puts triple.call(7)
puts triple.lambda?
puts triple.call(2)`),problem:"ruby-word-report"},{id:"ruby-lazy-enumerables",title:"Lazy pipelines and grouping",summary:"Build Enumerable chains that stop early, carry an accumulator, and group data by a computed key.",language:"ruby",level:"advanced",minutes:14,tags:["Ruby","Enumerable","Lazy"],objectives:["Use lazy to avoid building intermediate arrays.","Combine group_by with sort_by for deterministic reports.","Use each_with_object when the result is a different shape."],sections:[t("<p>An eager chain runs every step over the whole collection. <code>lazy</code> turns the chain into a pipeline: each element travels through the steps only as far as needed. That matters when the source is large, infinite, or expensive to read.</p>"),e(String.raw`numbers = (1..Float::INFINITY).lazy
                         .select(&:even?)
                         .map { |number| number * number }

p numbers.first(3)`,"first(3) asks for three results, so the infinite source is never exhausted."),t("<p><code>group_by</code> creates a hash whose values are arrays. The key is whatever the block returns, so the quality of the grouping depends on choosing a stable key. Sort each group and the groups themselves when the output must be repeatable.</p>"),e(String.raw`words = %w[listen silent enlist ruby]
groups = words.group_by { |word| word.chars.sort.join }

p groups.values.map { |group| group.sort }
p groups.keys`,"Anagrams share the same sorted-letter key."),e(String.raw`totals = ["ruby", "rails", "ruby"].each_with_object(Hash.new(0)) do |word, result|
  result[word] += 1
end

p totals`,"Hash.new(0) makes the first increment work without a nil check."),a("What does lazy change about a chain such as select.map?",["It makes the result sorted","It defers work until a value is demanded","It runs the block in a thread","It mutates the source array"],1,"A lazy enumerator evaluates elements only when a terminal method asks for them.")],checkpoint:n("Group the words by length, then print one line per length in ascending order as length:count.",`words = %w[ant bear cat deer]
# group, sort, and print`,`3:2
4:2`,["group_by(&:length) creates the buckets.","Sort the keys before printing."],`words = %w[ant bear cat deer]
groups = words.group_by(&:length)
groups.keys.sort.each { |length| puts "#{length}:#{groups[length].length}" }`),problem:"ruby-group-anagrams"},{id:"ruby-error-boundaries",title:"Error boundaries that hold",summary:"Name domain failures, guarantee cleanup with ensure, and retry only the operation that can recover.",language:"ruby",level:"advanced",minutes:14,tags:["Ruby","Errors","Resilience"],objectives:["Wrap a low-level exception in a domain-specific error.","Use ensure for cleanup even when the happy path fails.","Retry a bounded operation without hiding the final failure."],sections:[t("<p>An error class is part of an API. A caller should be able to rescue a name that describes the domain, not a <code>RuntimeError</code> assembled from string matching. Wrap the low-level exception, keep the original as the cause, and make the message actionable.</p>"),e(String.raw`class InvalidPort < StandardError; end

def parse_port(value)
  port = Integer(value)
  raise InvalidPort, "port must be between 1 and 65535" unless port.between?(1, 65_535)
  port
rescue ArgumentError
  raise InvalidPort, "port must be a number"
end

begin
  parse_port("http")
rescue InvalidPort => error
  puts error.message
end`,"The public failure is InvalidPort; the parse detail stays inside the boundary."),e(String.raw`def with_trace
  puts "start"
  yield
ensure
  puts "cleanup"
end

with_trace { puts "work" }`,"The ensure line runs after the yielded block, even if that block raises."),t("<p>A retry is a policy, not a loop with no exit. Bound the attempts, retry only known transient failures, and re-raise the last error when the budget is spent. Sleeping between attempts is often better than retrying immediately.</p>"),e(String.raw`attempts = 0
begin
  attempts += 1
  raise "flaky" if attempts < 3
  puts "connected after #{attempts}"
rescue RuntimeError
  retry if attempts < 3
  raise
end`,"The retry re-enters the begin block. The final attempt re-raises instead of looping forever."),a("When should an ensure block run?",["Only on success","Only when rescue matches","Always, including after an error","Only when retry is used"],2,"ensure is for cleanup that must happen on every exit path.")],checkpoint:n("Write total_cents so malformed rows contribute 0. Print the total for the three rows.",`def total_cents(rows)
  # parse name:price rows and return cents
end

p total_cents(["book:12.50", "bad", "tea:3.25"])`,"1575",["A malformed row may not contain a colon.","Rescue ArgumentError around Float(raw)."],`def total_cents(rows)
  rows.sum do |row|
    _name, raw = row.split(":", 2)
    next 0 if raw.nil?
    (Float(raw) * 100).round
  rescue ArgumentError
    0
  end
end

p total_cents(["book:12.50", "bad", "tea:3.25"])`),problem:"ruby-valid-price-total"},{id:"ruby-json-pathname",title:"JSON, files, and Pathname",summary:"Treat serialized data and files as boundaries: parse deliberately, build paths safely, and write in a way that cannot half-finish.",language:"ruby",level:"advanced",minutes:14,tags:["Ruby","JSON","Files","Pathname"],objectives:["Inspect a path with Pathname instead of string splitting.","Parse and generate JSON without losing the data contract.","Write a file through a temporary path and rename it atomically."],sections:[t("<p>A path is more than a string with slashes. <code>Pathname</code> gives you a small object that knows how to ask for the basename, directory, extension, and joined child path without hand-written string work.</p>"),e(String.raw`require "pathname"

path = Pathname.new("reports/2026/july.json")
puts path.basename
puts path.dirname
puts path.extname
puts path.dirname.join("august.json")`,"Pathname keeps the shape of a path explicit and avoids brittle split calls."),e(String.raw`require "json"

payload = '{"name":"Ada","scores":[3,5]}'
data = JSON.parse(payload)
puts data["name"]
p data["scores"].sum

puts JSON.generate({ name: "Ada", scores: [3, 5] })`,"JSON.parse returns ordinary Ruby hashes and arrays; JSON.generate turns them back into text."),t("<p>For a small file, <code>File.write</code> and <code>File.read</code> are clear. For a durable update, write a temporary file in the same directory and rename it over the destination. A rename on the same filesystem is the small atomic step that prevents readers from seeing a half-written document.</p>"),e(String.raw`require "json"

path = Pathname.new("report.json")
temporary = path.dirname.join(".#{path.basename}.tmp")
temporary.write(JSON.generate({ total: 8 }))
temporary.rename(path)
puts path.read`,"Run this in a local terminal. The browser sandbox cannot write project files.",{runnable:!1}),a("Which call gives the file name without its directory?",["path.dirname","path.basename","path.extname","path.join"],1,"basename returns the final path component, including its extension.")],checkpoint:n("Parse the JSON and print the sum of its values.",`require "json"
json = %q({"ruby":3,"rails":5})
# print the sum`,"8",["JSON.parse returns a hash.","Hash#values returns the numbers; sum adds them."],`require "json"
json = %q({"ruby":3,"rails":5})
data = JSON.parse(json)
puts data.values.sum`),problem:"ruby-json-metrics"},{id:"ruby-metaprogramming",title:"Metaprogramming with a boundary",summary:"Generate methods when the pattern is repetitive, and use method_missing only when a normal method cannot express the API.",language:"ruby",level:"advanced",minutes:15,tags:["Ruby","Metaprogramming","Objects"],objectives:["Generate repetitive methods with define_method.","Implement method_missing together with respond_to_missing?.","Recognise when explicit methods are the safer design."],sections:[t("<p><code>define_method</code> creates a method from a block. Use it when a family of methods has the same body and only a name or key changes. The block closes over its locals, just like any other block.</p>"),e(String.raw`class Greeter
  [:hello, :goodbye].each do |name|
    define_method(name) do
      "#{name.to_s.capitalize}, Ada"
    end
  end
end

greeter = Greeter.new
puts greeter.hello
puts greeter.goodbye`,"The loop runs once while the class is being defined; each generated method closes over its own name."),t("<p><code>method_missing</code> catches messages that have no method. It is powerful, and easy to make invisible. Always implement <code>respond_to_missing?</code> too, call <code>super</code> for messages you do not own, and keep the dynamic surface narrow.</p>"),e(String.raw`class Settings
  def initialize(values)
    @values = values
  end

  def method_missing(name, *args)
    return @values[name.to_s] if args.empty? && @values.key?(name.to_s)
    super
  end

  def respond_to_missing?(name, include_private = false)
    @values.key?(name.to_s) || super
  end
end

settings = Settings.new("theme" => "dark")
puts settings.theme
p settings.respond_to?(:theme)
p settings.respond_to?(:port)`,"Missing keys call super, so a typo still raises a normal NoMethodError."),t("<p>Prefer explicit methods for a stable public API. Metaprogramming is a good fit for adapters, generated readers, and test doubles; it is a poor fit for hiding business rules that a reader needs to discover.</p>"),a("What should accompany method_missing in a well-behaved object?",["A global variable","respond_to_missing?","A monkey patch","A new Thread"],1,"respond_to? and tools built on it need to agree with the dynamic methods the object accepts.")],checkpoint:n("Build a Config whose values become singleton reader methods, then print theme and the fallback for port.",`class Config
  def initialize(values)
    # define one reader per pair
  end
end

config = Config.new("theme" => "dark")
puts config.theme
puts config.respond_to?(:port) ? config.port : "missing"`,`dark
missing`,["define_singleton_method(key) creates a method on this object.","respond_to? is false when no port key was configured."],`class Config
  def initialize(values)
    @values = values
    @values.each do |key, value|
      define_singleton_method(key) { value }
    end
  end
end

config = Config.new("theme" => "dark")
puts config.theme
puts config.respond_to?(:port) ? config.port : "missing"`),problem:"ruby-dynamic-config"},{id:"ruby-threads-queue",title:"Threads, queues, and shared state",summary:"Coordinate work through a Queue, protect shared state with a Mutex, and know what the browser runtime cannot execute.",language:"ruby",level:"advanced",minutes:15,tags:["Ruby","Concurrency","Threads","Queue"],objectives:["Explain why a Queue is safer than a shared array for handoff.","Use Mutex#synchronize around a read-modify-write.","Recognise the limits of threads in the browser-based Ruby runtime."],sections:[t("<p>Threads let several Ruby call stacks make progress in one process. They are useful for waiting on I/O, but they also make shared mutable state dangerous: two threads can read the same value before either writes the update. A <code>Queue</code> is a thread-safe handoff; a <code>Mutex</code> protects a critical section.</p>"),e(String.raw`queue = Queue.new
[2, 3, 5].each { |number| queue << number }

total = 0
total += queue.pop until queue.empty?
puts total`,"The Queue owns the transfer. Empty? lets this single-threaded example drain it safely."),e(String.raw`mutex = Mutex.new
total = 0

mutex.synchronize do
  3.times { total += 1 }
end

puts total`,"Only one holder can execute the synchronized block at a time."),t("<p>The browser Ruby runtime used by these lessons does not implement Thread.new. The regular Ruby interpreter does. The example below is therefore read-only here; run it in a local terminal to see the workers coordinate through the Queue.</p>"),e(String.raw`queue = Queue.new
workers = 2.times.map do
  Thread.new do
    while (value = queue.pop)
      puts "worker got #{value}"
      break if value == :stop
    end
  end
end

3.times { |value| queue << value }
workers.length.times { queue << :stop }
workers.each(&:join)`,"Local Ruby only: the browser Ruby runtime cannot start OS threads.",{runnable:!1}),a("Which structure is designed for safe handoff between threads?",["A global array","Queue","A class variable","A string"],1,"Queue#push and Queue#pop are synchronized for producer and consumer threads.")],checkpoint:n("Fill a Queue with 10 and 20, drain it inside a mutex, and print the total.",`queue = Queue.new
[10, 20].each { |number| queue << number }
total = 0
mutex = Mutex.new
# drain inside mutex.synchronize
puts total`,"30",["Call queue.pop until queue.empty?.","Keep the read-modify-write inside mutex.synchronize."],`queue = Queue.new
[10, 20].each { |number| queue << number }
total = 0
mutex = Mutex.new
mutex.synchronize do
  total += queue.pop until queue.empty?
end
puts total`),problem:"ruby-queue-total"}],b=u({id:"ruby-path",title:"Ruby, from first principles",description:"An original Codefield path through the Ruby language, inspired by the topics in Learn Enough Ruby to be Dangerous. Read a little, run it, then make one small thing work.",problems:p,tutorials:h,paths:[{id:"ruby",title:"The Ruby path",summary:"From the first puts to a small program with objects, modules, tests, and a web-shaped response.",language:"ruby",level:"beginner",stages:[{title:"First values",summary:"Output, strings, numbers, arrays, and hashes.",tutorials:["ruby-hello","ruby-strings","ruby-numbers","ruby-arrays","ruby-hashes"],problems:["ruby-greeting","ruby-titleize","ruby-shipping-fee","ruby-running-balance","ruby-word-frequency"]},{title:"Objects and blocks",summary:"Methods, enumerables, classes, modules, and exceptions.",tutorials:["ruby-methods-blocks","ruby-enumerables","ruby-classes","ruby-modules-errors"],problems:["ruby-even-squares","ruby-longest-word","ruby-account-ledger","ruby-safe-divide"]},{title:"Working like a Rubyist",summary:"Files, gems, tests, and a capstone.",tutorials:["ruby-files","ruby-gems","ruby-testing","ruby-capstone-web"],problems:["ruby-csv-total","ruby-gem-names","ruby-normalize-tag","ruby-query-params"]},{title:"Production Ruby",summary:"Closures, lazy pipelines, error boundaries, JSON and file boundaries, metaprogramming, and queues.",tutorials:["ruby-blocks-procs","ruby-lazy-enumerables","ruby-error-boundaries","ruby-json-pathname","ruby-metaprogramming","ruby-threads-queue"],problems:["ruby-word-report","ruby-group-anagrams","ruby-valid-price-total","ruby-json-metrics","ruby-dynamic-config","ruby-queue-total"]}]}]});export{b as a};
