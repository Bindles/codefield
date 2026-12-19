# Method description validation

Checked on 2026-12-17. Every runtime in `app/runtime-registry.js` has 25 high-use operations. Each entry records a primary reference URL, the reference version, the checked date and a short example. JavaScript and Python examples also run in `node tools/method-validation.mjs`.

| Language | Version | Operations | Example runner | Primary hosts |
|---|---|---:|---|---|
| ruby | Ruby 4.0 | 25 | browser-worker | docs.ruby-lang.org |
| python | Python 3.14 | 25 | python-c | docs.python.org |
| javascript | ECMAScript 2025 | 25 | node-vm | developer.mozilla.org |
| rust | Rust 1.100 | 25 | local-or-hosted | doc.rust-lang.org |
| c | C17 | 25 | local-or-hosted | en.cppreference.com |
| cpp | C++20 | 25 | local-or-hosted | en.cppreference.com |
| go | Go 1.27 | 25 | local-or-hosted | pkg.go.dev, go.dev |
| csharp | C# 14 / .NET 10 | 25 | hosted | learn.microsoft.com |
| java | Java 21 LTS | 25 | hosted | docs.oracle.com |
| crystal | Crystal 1.19 | 25 | hosted | crystal-lang.org |
| elixir | Elixir 1.19 | 25 | export-only | hexdocs.pm |

Totals: 11 languages, 275 operations, 275 with a primary URL, 275 with a matching version, 275 with an example.

## ruby · Ruby 4.0

| Operation | Primary reference | Example |
|---|---|---|
| `String.length` | [https://docs.ruby-lang.org/en/4.0/String.html#method-i-length](https://docs.ruby-lang.org/en/4.0/String.html#method-i-length) | `"hello".length` |
| `String.upcase` | [https://docs.ruby-lang.org/en/4.0/String.html#method-i-upcase](https://docs.ruby-lang.org/en/4.0/String.html#method-i-upcase) | `"hi".upcase` |
| `String.downcase` | [https://docs.ruby-lang.org/en/4.0/String.html#method-i-downcase](https://docs.ruby-lang.org/en/4.0/String.html#method-i-downcase) | `"HI".downcase` |
| `String.strip` | [https://docs.ruby-lang.org/en/4.0/String.html#method-i-strip](https://docs.ruby-lang.org/en/4.0/String.html#method-i-strip) | `" hi ".strip` |
| `String.split` | [https://docs.ruby-lang.org/en/4.0/String.html#method-i-split](https://docs.ruby-lang.org/en/4.0/String.html#method-i-split) | `"a,b".split(",")` |
| `String.include?` | [https://docs.ruby-lang.org/en/4.0/String.html#method-i-include-3F](https://docs.ruby-lang.org/en/4.0/String.html#method-i-include-3F) | `"hello".include?("ell")` |
| `String.start_with?` | [https://docs.ruby-lang.org/en/4.0/String.html#method-i-start_with-3F](https://docs.ruby-lang.org/en/4.0/String.html#method-i-start_with-3F) | `"hello".start_with?("he")` |
| `String.end_with?` | [https://docs.ruby-lang.org/en/4.0/String.html#method-i-end_with-3F](https://docs.ruby-lang.org/en/4.0/String.html#method-i-end_with-3F) | `"hello".end_with?("lo")` |
| `String.gsub` | [https://docs.ruby-lang.org/en/4.0/String.html#method-i-gsub](https://docs.ruby-lang.org/en/4.0/String.html#method-i-gsub) | `"aba".gsub("a", "x")` |
| `String.sub` | [https://docs.ruby-lang.org/en/4.0/String.html#method-i-sub](https://docs.ruby-lang.org/en/4.0/String.html#method-i-sub) | `"aba".sub("a", "x")` |
| `String.slice` | [https://docs.ruby-lang.org/en/4.0/String.html#method-i-slice](https://docs.ruby-lang.org/en/4.0/String.html#method-i-slice) | `"hello".slice(1, 3)` |
| `String.chars` | [https://docs.ruby-lang.org/en/4.0/String.html#method-i-chars](https://docs.ruby-lang.org/en/4.0/String.html#method-i-chars) | `"hi".chars` |
| `Array.map` | [https://docs.ruby-lang.org/en/4.0/Array.html#method-i-map](https://docs.ruby-lang.org/en/4.0/Array.html#method-i-map) | `[1, 2].map { \|n\| n * 2 }` |
| `Array.select` | [https://docs.ruby-lang.org/en/4.0/Array.html#method-i-select](https://docs.ruby-lang.org/en/4.0/Array.html#method-i-select) | `[1, 2, 3].select { \|n\| n > 1 }` |
| `Array.reject` | [https://docs.ruby-lang.org/en/4.0/Array.html#method-i-reject](https://docs.ruby-lang.org/en/4.0/Array.html#method-i-reject) | `[1, 2, 3].reject { \|n\| n > 1 }` |
| `Array.sort` | [https://docs.ruby-lang.org/en/4.0/Array.html#method-i-sort](https://docs.ruby-lang.org/en/4.0/Array.html#method-i-sort) | `[3, 1, 2].sort` |
| `Array.sort_by` | [https://docs.ruby-lang.org/en/4.0/Array.html#method-i-sort_by](https://docs.ruby-lang.org/en/4.0/Array.html#method-i-sort_by) | `["bb", "a"].sort_by { \|s\| s.length }` |
| `Array.each` | [https://docs.ruby-lang.org/en/4.0/Array.html#method-i-each](https://docs.ruby-lang.org/en/4.0/Array.html#method-i-each) | `[1, 2].each { \|n\| n }` |
| `Array.join` | [https://docs.ruby-lang.org/en/4.0/Array.html#method-i-join](https://docs.ruby-lang.org/en/4.0/Array.html#method-i-join) | `[1, 2].join("-")` |
| `Array.include?` | [https://docs.ruby-lang.org/en/4.0/Array.html#method-i-include-3F](https://docs.ruby-lang.org/en/4.0/Array.html#method-i-include-3F) | `[1, 2].include?(2)` |
| `Array.uniq` | [https://docs.ruby-lang.org/en/4.0/Array.html#method-i-uniq](https://docs.ruby-lang.org/en/4.0/Array.html#method-i-uniq) | `[1, 1, 2].uniq` |
| `Array.push` | [https://docs.ruby-lang.org/en/4.0/Array.html#method-i-push](https://docs.ruby-lang.org/en/4.0/Array.html#method-i-push) | `[1, 2].push(3)` |
| `Array.pop` | [https://docs.ruby-lang.org/en/4.0/Array.html#method-i-pop](https://docs.ruby-lang.org/en/4.0/Array.html#method-i-pop) | `[1, 2].pop` |
| `Hash.keys` | [https://docs.ruby-lang.org/en/4.0/Hash.html#method-i-keys](https://docs.ruby-lang.org/en/4.0/Hash.html#method-i-keys) | `{a: 1}.keys` |
| `Hash.fetch` | [https://docs.ruby-lang.org/en/4.0/Hash.html#method-i-fetch](https://docs.ruby-lang.org/en/4.0/Hash.html#method-i-fetch) | `{a: 1}.fetch(:a)` |

## python · Python 3.14

| Operation | Primary reference | Example |
|---|---|---|
| `String.split` | [https://docs.python.org/3/library/stdtypes.html#str.split](https://docs.python.org/3/library/stdtypes.html#str.split) | `"a b".split()` |
| `String.join` | [https://docs.python.org/3/library/stdtypes.html#str.join](https://docs.python.org/3/library/stdtypes.html#str.join) | `"-".join(["a", "b"])` |
| `String.strip` | [https://docs.python.org/3/library/stdtypes.html#str.strip](https://docs.python.org/3/library/stdtypes.html#str.strip) | `" hi ".strip()` |
| `String.lower` | [https://docs.python.org/3/library/stdtypes.html#str.lower](https://docs.python.org/3/library/stdtypes.html#str.lower) | `"HI".lower()` |
| `String.upper` | [https://docs.python.org/3/library/stdtypes.html#str.upper](https://docs.python.org/3/library/stdtypes.html#str.upper) | `"hi".upper()` |
| `String.replace` | [https://docs.python.org/3/library/stdtypes.html#str.replace](https://docs.python.org/3/library/stdtypes.html#str.replace) | `"aba".replace("a", "x")` |
| `String.startswith` | [https://docs.python.org/3/library/stdtypes.html#str.startswith](https://docs.python.org/3/library/stdtypes.html#str.startswith) | `"hello".startswith("he")` |
| `String.endswith` | [https://docs.python.org/3/library/stdtypes.html#str.endswith](https://docs.python.org/3/library/stdtypes.html#str.endswith) | `"hello".endswith("lo")` |
| `String.find` | [https://docs.python.org/3/library/stdtypes.html#str.find](https://docs.python.org/3/library/stdtypes.html#str.find) | `"hello".find("l")` |
| `String.count` | [https://docs.python.org/3/library/stdtypes.html#str.count](https://docs.python.org/3/library/stdtypes.html#str.count) | `"banana".count("a")` |
| `String.format` | [https://docs.python.org/3/library/stdtypes.html#str.format](https://docs.python.org/3/library/stdtypes.html#str.format) | `"{}!".format("hi")` |
| `String.isdigit` | [https://docs.python.org/3/library/stdtypes.html#str.isdigit](https://docs.python.org/3/library/stdtypes.html#str.isdigit) | `"123".isdigit()` |
| `String.zfill` | [https://docs.python.org/3/library/stdtypes.html#str.zfill](https://docs.python.org/3/library/stdtypes.html#str.zfill) | `"7".zfill(3)` |
| `Array.append` | [https://docs.python.org/3/library/stdtypes.html#list.append](https://docs.python.org/3/library/stdtypes.html#list.append) | `[1, 2].append(3)` |
| `Array.extend` | [https://docs.python.org/3/library/stdtypes.html#list.extend](https://docs.python.org/3/library/stdtypes.html#list.extend) | `[1].extend([2, 3])` |
| `Array.pop` | [https://docs.python.org/3/library/stdtypes.html#list.pop](https://docs.python.org/3/library/stdtypes.html#list.pop) | `[1, 2].pop()` |
| `Array.sort` | [https://docs.python.org/3/library/stdtypes.html#list.sort](https://docs.python.org/3/library/stdtypes.html#list.sort) | `[3, 1, 2].sort()` |
| `Array.index` | [https://docs.python.org/3/library/stdtypes.html#list.index](https://docs.python.org/3/library/stdtypes.html#list.index) | `[1, 2].index(2)` |
| `Hash.get` | [https://docs.python.org/3/library/stdtypes.html#dict.get](https://docs.python.org/3/library/stdtypes.html#dict.get) | `{"a": 1}.get("a")` |
| `Hash.keys` | [https://docs.python.org/3/library/stdtypes.html#dict.keys](https://docs.python.org/3/library/stdtypes.html#dict.keys) | `list({"a": 1}.keys())` |
| `Hash.values` | [https://docs.python.org/3/library/stdtypes.html#dict.values](https://docs.python.org/3/library/stdtypes.html#dict.values) | `list({"a": 1}.values())` |
| `Hash.items` | [https://docs.python.org/3/library/stdtypes.html#dict.items](https://docs.python.org/3/library/stdtypes.html#dict.items) | `list({"a": 1}.items())` |
| `Set.add` | [https://docs.python.org/3/library/stdtypes.html#set.add](https://docs.python.org/3/library/stdtypes.html#set.add) | `{1}.add(2)` |
| `Set.union` | [https://docs.python.org/3/library/stdtypes.html#set.union](https://docs.python.org/3/library/stdtypes.html#set.union) | `{1}.union({2})` |
| `Set.intersection` | [https://docs.python.org/3/library/stdtypes.html#set.intersection](https://docs.python.org/3/library/stdtypes.html#set.intersection) | `{1, 2}.intersection({2})` |

## javascript · ECMAScript 2025

| Operation | Primary reference | Example |
|---|---|---|
| `Array.map` | [https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/map](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/map) | `[1, 2, 3].map(x => x * 2)` |
| `Array.filter` | [https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/filter](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/filter) | `[1, 2, 3].filter(x => x > 1)` |
| `Array.reduce` | [https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/reduce](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/reduce) | `[1, 2, 3].reduce((a, b) => a + b, 0)` |
| `Array.slice` | [https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/slice](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/slice) | `[1, 2, 3].slice(1)` |
| `Array.includes` | [https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/includes](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/includes) | `[1, 2, 3].includes(2)` |
| `Array.find` | [https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/find](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/find) | `[1, 2, 3].find(x => x > 1)` |
| `Array.sort` | [https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/sort](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/sort) | `[3, 1, 2].sort((a, b) => a - b)` |
| `Array.join` | [https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/join](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/join) | `[1, 2, 3].join("-")` |
| `String.slice` | [https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/slice](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/slice) | `"hello".slice(1, 4)` |
| `String.split` | [https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/split](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/split) | `"a,b".split(",")` |
| `String.trim` | [https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/trim](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/trim) | `" hi ".trim()` |
| `String.replace` | [https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/replace](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/replace) | `"abc".replace("b", "x")` |
| `String.replaceAll` | [https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/replaceAll](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/replaceAll) | `"aba".replaceAll("a", "x")` |
| `String.startsWith` | [https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/startsWith](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/startsWith) | `"hello".startsWith("he")` |
| `String.includes` | [https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/includes](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/includes) | `"hello".includes("ell")` |
| `String.toUpperCase` | [https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/toUpperCase](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/toUpperCase) | `"hi".toUpperCase()` |
| `String.charAt` | [https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/charAt](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/charAt) | `"hi".charAt(0)` |
| `String.padStart` | [https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/padStart](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/padStart) | `"7".padStart(3, "0")` |
| `Number.isInteger` | [https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isInteger](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isInteger) | `Number.isInteger(3)` |
| `Number.parseInt` | [https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/parseInt](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/parseInt) | `Number.parseInt("42", 10)` |
| `Object.keys` | [https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/keys](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/keys) | `Object.keys({a: 1})` |
| `Object.entries` | [https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/entries](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/entries) | `Object.entries({a: 1})` |
| `JSON.stringify` | [https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/stringify](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/stringify) | `JSON.stringify({a: 1})` |
| `JSON.parse` | [https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/parse](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/parse) | `JSON.parse('{"a":1}').a` |
| `Math.max` | [https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Math/max](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Math/max) | `Math.max(1, 5, 3)` |

## rust · Rust 1.100

| Operation | Primary reference | Example |
|---|---|---|
| `String.push_str` | [https://doc.rust-lang.org/std/string/struct.String.html#method.push_str](https://doc.rust-lang.org/std/string/struct.String.html#method.push_str) | `let mut s = String::from("a"); s.push_str("b");` |
| `String.push` | [https://doc.rust-lang.org/std/string/struct.String.html#method.push](https://doc.rust-lang.org/std/string/struct.String.html#method.push) | `let mut s = String::from("a"); s.push('b');` |
| `String.pop` | [https://doc.rust-lang.org/std/string/struct.String.html#method.pop](https://doc.rust-lang.org/std/string/struct.String.html#method.pop) | `let mut s = String::from("hi"); s.pop();` |
| `String.clear` | [https://doc.rust-lang.org/std/string/struct.String.html#method.clear](https://doc.rust-lang.org/std/string/struct.String.html#method.clear) | `let mut s = String::from("hi"); s.clear();` |
| `String.as_str` | [https://doc.rust-lang.org/std/string/struct.String.html#method.as_str](https://doc.rust-lang.org/std/string/struct.String.html#method.as_str) | `String::from("hi").as_str()` |
| `String.as_bytes` | [https://doc.rust-lang.org/std/string/struct.String.html#method.as_bytes](https://doc.rust-lang.org/std/string/struct.String.html#method.as_bytes) | `String::from("hi").as_bytes()` |
| `&str.split` | [https://doc.rust-lang.org/std/primitive.str.html#method.split](https://doc.rust-lang.org/std/primitive.str.html#method.split) | `"a,b".split(',')` |
| `&str.trim` | [https://doc.rust-lang.org/std/primitive.str.html#method.trim](https://doc.rust-lang.org/std/primitive.str.html#method.trim) | `" hi ".trim()` |
| `&str.contains` | [https://doc.rust-lang.org/std/primitive.str.html#method.contains](https://doc.rust-lang.org/std/primitive.str.html#method.contains) | `"hello".contains("ell")` |
| `&str.starts_with` | [https://doc.rust-lang.org/std/primitive.str.html#method.starts_with](https://doc.rust-lang.org/std/primitive.str.html#method.starts_with) | `"hello".starts_with("he")` |
| `&str.ends_with` | [https://doc.rust-lang.org/std/primitive.str.html#method.ends_with](https://doc.rust-lang.org/std/primitive.str.html#method.ends_with) | `"hello".ends_with("lo")` |
| `&str.parse` | [https://doc.rust-lang.org/std/primitive.str.html#method.parse](https://doc.rust-lang.org/std/primitive.str.html#method.parse) | `"42".parse::<i32>()` |
| `&str.chars` | [https://doc.rust-lang.org/std/primitive.str.html#method.chars](https://doc.rust-lang.org/std/primitive.str.html#method.chars) | `"hi".chars()` |
| `&str.lines` | [https://doc.rust-lang.org/std/primitive.str.html#method.lines](https://doc.rust-lang.org/std/primitive.str.html#method.lines) | `"a\nb".lines()` |
| `Vec.push` | [https://doc.rust-lang.org/std/vec/struct.Vec.html#method.push](https://doc.rust-lang.org/std/vec/struct.Vec.html#method.push) | `let mut v = vec![1]; v.push(2);` |
| `Vec.pop` | [https://doc.rust-lang.org/std/vec/struct.Vec.html#method.pop](https://doc.rust-lang.org/std/vec/struct.Vec.html#method.pop) | `let mut v = vec![1]; v.pop();` |
| `Vec.len` | [https://doc.rust-lang.org/std/vec/struct.Vec.html#method.len](https://doc.rust-lang.org/std/vec/struct.Vec.html#method.len) | `vec![1, 2].len()` |
| `Vec.iter` | [https://doc.rust-lang.org/std/vec/struct.Vec.html#method.iter](https://doc.rust-lang.org/std/vec/struct.Vec.html#method.iter) | `vec![1, 2].iter()` |
| `Vec.sort` | [https://doc.rust-lang.org/std/primitive.slice.html#method.sort](https://doc.rust-lang.org/std/primitive.slice.html#method.sort) | `let mut v = vec![2, 1]; v.sort();` |
| `Vec.contains` | [https://doc.rust-lang.org/std/primitive.slice.html#method.contains](https://doc.rust-lang.org/std/primitive.slice.html#method.contains) | `vec![1, 2].contains(&2)` |
| `Iterator.map` | [https://doc.rust-lang.org/std/iter/trait.Iterator.html#method.map](https://doc.rust-lang.org/std/iter/trait.Iterator.html#method.map) | `vec![1, 2].into_iter().map(\|x\| x * 2)` |
| `Iterator.filter` | [https://doc.rust-lang.org/std/iter/trait.Iterator.html#method.filter](https://doc.rust-lang.org/std/iter/trait.Iterator.html#method.filter) | `vec![1, 2].into_iter().filter(\|x\| *x > 1)` |
| `Iterator.collect` | [https://doc.rust-lang.org/std/iter/trait.Iterator.html#method.collect](https://doc.rust-lang.org/std/iter/trait.Iterator.html#method.collect) | `vec![1, 2].into_iter().collect::<Vec<_>>()` |
| `Iterator.fold` | [https://doc.rust-lang.org/std/iter/trait.Iterator.html#method.fold](https://doc.rust-lang.org/std/iter/trait.Iterator.html#method.fold) | `vec![1, 2].into_iter().fold(0, \|a, b\| a + b)` |
| `HashMap.insert` | [https://doc.rust-lang.org/std/collections/struct.HashMap.html#method.insert](https://doc.rust-lang.org/std/collections/struct.HashMap.html#method.insert) | `let mut m = HashMap::new(); m.insert("a", 1);` |

## c · C17

| Operation | Primary reference | Example |
|---|---|---|
| `String.strlen` | [https://en.cppreference.com/w/c/string/byte/strlen](https://en.cppreference.com/w/c/string/byte/strlen) | `strlen("hi")` |
| `String.strcmp` | [https://en.cppreference.com/w/c/string/byte/strcmp](https://en.cppreference.com/w/c/string/byte/strcmp) | `strcmp("a", "b")` |
| `String.strcpy` | [https://en.cppreference.com/w/c/string/byte/strcpy](https://en.cppreference.com/w/c/string/byte/strcpy) | `strcpy(dest, "hi")` |
| `String.strncpy` | [https://en.cppreference.com/w/c/string/byte/strncpy](https://en.cppreference.com/w/c/string/byte/strncpy) | `strncpy(dest, "hi", 2)` |
| `String.strcat` | [https://en.cppreference.com/w/c/string/byte/strcat](https://en.cppreference.com/w/c/string/byte/strcat) | `strcat(dest, "hi")` |
| `String.strchr` | [https://en.cppreference.com/w/c/string/byte/strchr](https://en.cppreference.com/w/c/string/byte/strchr) | `strchr("hi", 'h')` |
| `String.strstr` | [https://en.cppreference.com/w/c/string/byte/strstr](https://en.cppreference.com/w/c/string/byte/strstr) | `strstr("hello", "ell")` |
| `String.atoi` | [https://en.cppreference.com/w/c/string/byte/atoi](https://en.cppreference.com/w/c/string/byte/atoi) | `atoi("42")` |
| `Array.memset` | [https://en.cppreference.com/w/c/string/byte/memset](https://en.cppreference.com/w/c/string/byte/memset) | `memset(buf, 0, 4)` |
| `Array.memcpy` | [https://en.cppreference.com/w/c/string/byte/memcpy](https://en.cppreference.com/w/c/string/byte/memcpy) | `memcpy(dst, src, 4)` |
| `Array.memmove` | [https://en.cppreference.com/w/c/string/byte/memmove](https://en.cppreference.com/w/c/string/byte/memmove) | `memmove(dst, src, 4)` |
| `Array.qsort` | [https://en.cppreference.com/w/c/algorithm/qsort](https://en.cppreference.com/w/c/algorithm/qsort) | `qsort(values, n, sizeof values[0], cmp)` |
| `Array.bsearch` | [https://en.cppreference.com/w/c/algorithm/bsearch](https://en.cppreference.com/w/c/algorithm/bsearch) | `bsearch(key, values, n, sizeof values[0], cmp)` |
| `int.abs` | [https://en.cppreference.com/w/c/numeric/math/abs](https://en.cppreference.com/w/c/numeric/math/abs) | `abs(-3)` |
| `int.printf` | [https://en.cppreference.com/w/c/io/printf](https://en.cppreference.com/w/c/io/printf) | `printf("%d", 3)` |
| `int.sprintf` | [https://en.cppreference.com/w/c/io/printf](https://en.cppreference.com/w/c/io/printf) | `sprintf(buf, "%d", 3)` |
| `int.snprintf` | [https://en.cppreference.com/w/c/io/printf](https://en.cppreference.com/w/c/io/printf) | `snprintf(buf, sizeof buf, "%d", 3)` |
| `float.fabs` | [https://en.cppreference.com/w/c/numeric/math/fabs](https://en.cppreference.com/w/c/numeric/math/fabs) | `fabs(-1.5f)` |
| `float.sqrt` | [https://en.cppreference.com/w/c/numeric/math/sqrt](https://en.cppreference.com/w/c/numeric/math/sqrt) | `sqrt(9.0f)` |
| `float.pow` | [https://en.cppreference.com/w/c/numeric/math/pow](https://en.cppreference.com/w/c/numeric/math/pow) | `pow(2.0f, 3.0f)` |
| `float.floor` | [https://en.cppreference.com/w/c/numeric/math/floor](https://en.cppreference.com/w/c/numeric/math/floor) | `floor(1.8f)` |
| `float.ceil` | [https://en.cppreference.com/w/c/numeric/math/ceil](https://en.cppreference.com/w/c/numeric/math/ceil) | `ceil(1.2f)` |
| `Character.toupper` | [https://en.cppreference.com/w/c/string/byte/toupper](https://en.cppreference.com/w/c/string/byte/toupper) | `toupper('a')` |
| `Character.isdigit` | [https://en.cppreference.com/w/c/string/byte/isdigit](https://en.cppreference.com/w/c/string/byte/isdigit) | `isdigit('7')` |
| `Array.malloc` | [https://en.cppreference.com/w/c/memory/malloc](https://en.cppreference.com/w/c/memory/malloc) | `int *p = malloc(sizeof *p);` |

## cpp · C++20

| Operation | Primary reference | Example |
|---|---|---|
| `CppString.size` | [https://en.cppreference.com/w/cpp/string/basic_string/size](https://en.cppreference.com/w/cpp/string/basic_string/size) | `std::string("hi").size()` |
| `CppString.empty` | [https://en.cppreference.com/w/cpp/string/basic_string/empty](https://en.cppreference.com/w/cpp/string/basic_string/empty) | `std::string().empty()` |
| `CppString.substr` | [https://en.cppreference.com/w/cpp/string/basic_string/substr](https://en.cppreference.com/w/cpp/string/basic_string/substr) | `std::string("hello").substr(1, 3)` |
| `CppString.find` | [https://en.cppreference.com/w/cpp/string/basic_string/find](https://en.cppreference.com/w/cpp/string/basic_string/find) | `std::string("hello").find("ll")` |
| `CppString.append` | [https://en.cppreference.com/w/cpp/string/basic_string/append](https://en.cppreference.com/w/cpp/string/basic_string/append) | `std::string("a").append("b")` |
| `CppString.c_str` | [https://en.cppreference.com/w/cpp/string/basic_string/c_str](https://en.cppreference.com/w/cpp/string/basic_string/c_str) | `std::string("hi").c_str()` |
| `CppString.getline` | [https://en.cppreference.com/w/cpp/string/basic_string/getline](https://en.cppreference.com/w/cpp/string/basic_string/getline) | `std::getline(std::cin, line)` |
| `CppVector.push_back` | [https://en.cppreference.com/w/cpp/container/vector/push_back](https://en.cppreference.com/w/cpp/container/vector/push_back) | `values.push_back(1)` |
| `CppVector.pop_back` | [https://en.cppreference.com/w/cpp/container/vector/pop_back](https://en.cppreference.com/w/cpp/container/vector/pop_back) | `values.pop_back()` |
| `CppVector.size` | [https://en.cppreference.com/w/cpp/container/vector/size](https://en.cppreference.com/w/cpp/container/vector/size) | `values.size()` |
| `CppVector.empty` | [https://en.cppreference.com/w/cpp/container/vector/empty](https://en.cppreference.com/w/cpp/container/vector/empty) | `values.empty()` |
| `CppVector.at` | [https://en.cppreference.com/w/cpp/container/vector/at](https://en.cppreference.com/w/cpp/container/vector/at) | `values.at(0)` |
| `CppVector.resize` | [https://en.cppreference.com/w/cpp/container/vector/resize](https://en.cppreference.com/w/cpp/container/vector/resize) | `values.resize(4)` |
| `CppVector.reserve` | [https://en.cppreference.com/w/cpp/container/vector/reserve](https://en.cppreference.com/w/cpp/container/vector/reserve) | `values.reserve(8)` |
| `CppVector.insert` | [https://en.cppreference.com/w/cpp/container/vector/insert](https://en.cppreference.com/w/cpp/container/vector/insert) | `values.insert(values.begin(), 1)` |
| `CppVector.erase` | [https://en.cppreference.com/w/cpp/container/vector/erase](https://en.cppreference.com/w/cpp/container/vector/erase) | `values.erase(values.begin())` |
| `CppVector.sort` | [https://en.cppreference.com/w/cpp/algorithm/sort](https://en.cppreference.com/w/cpp/algorithm/sort) | `std::sort(values.begin(), values.end())` |
| `CppVector.find` | [https://en.cppreference.com/w/cpp/algorithm/find](https://en.cppreference.com/w/cpp/algorithm/find) | `std::find(values.begin(), values.end(), 1)` |
| `CppVector.count` | [https://en.cppreference.com/w/cpp/algorithm/count](https://en.cppreference.com/w/cpp/algorithm/count) | `std::count(values.begin(), values.end(), 1)` |
| `CppVector.reverse` | [https://en.cppreference.com/w/cpp/algorithm/reverse](https://en.cppreference.com/w/cpp/algorithm/reverse) | `std::reverse(values.begin(), values.end())` |
| `CppVector.unique` | [https://en.cppreference.com/w/cpp/algorithm/unique](https://en.cppreference.com/w/cpp/algorithm/unique) | `std::unique(values.begin(), values.end())` |
| `CppVector.max` | [https://en.cppreference.com/w/cpp/algorithm/max](https://en.cppreference.com/w/cpp/algorithm/max) | `std::max(1, 2)` |
| `CppVector.min` | [https://en.cppreference.com/w/cpp/algorithm/min](https://en.cppreference.com/w/cpp/algorithm/min) | `std::min(1, 2)` |
| `CppVector.accumulate` | [https://en.cppreference.com/w/cpp/numeric/accumulate](https://en.cppreference.com/w/cpp/numeric/accumulate) | `std::accumulate(values.begin(), values.end(), 0)` |
| `CppVector.make_pair` | [https://en.cppreference.com/w/cpp/utility/pair/make_pair](https://en.cppreference.com/w/cpp/utility/pair/make_pair) | `std::make_pair(1, "a")` |

## go · Go 1.27

| Operation | Primary reference | Example |
|---|---|---|
| `string.len` | [https://pkg.go.dev/builtin#len](https://pkg.go.dev/builtin#len) | `len("hi")` |
| `string.Split` | [https://pkg.go.dev/strings#Split](https://pkg.go.dev/strings#Split) | `strings.Split("a,b", ",")` |
| `string.Join` | [https://pkg.go.dev/strings#Join](https://pkg.go.dev/strings#Join) | `strings.Join(words, ",")` |
| `string.Fields` | [https://pkg.go.dev/strings#Fields](https://pkg.go.dev/strings#Fields) | `strings.Fields("a b")` |
| `string.TrimSpace` | [https://pkg.go.dev/strings#TrimSpace](https://pkg.go.dev/strings#TrimSpace) | `strings.TrimSpace(" hi ")` |
| `string.HasPrefix` | [https://pkg.go.dev/strings#HasPrefix](https://pkg.go.dev/strings#HasPrefix) | `strings.HasPrefix("hello", "he")` |
| `string.HasSuffix` | [https://pkg.go.dev/strings#HasSuffix](https://pkg.go.dev/strings#HasSuffix) | `strings.HasSuffix("hello", "lo")` |
| `string.ReplaceAll` | [https://pkg.go.dev/strings#ReplaceAll](https://pkg.go.dev/strings#ReplaceAll) | `strings.ReplaceAll("aba", "a", "x")` |
| `string.Contains` | [https://pkg.go.dev/strings#Contains](https://pkg.go.dev/strings#Contains) | `strings.Contains("hello", "ell")` |
| `string.ToLower` | [https://pkg.go.dev/strings#ToLower](https://pkg.go.dev/strings#ToLower) | `strings.ToLower("HI")` |
| `string.ToUpper` | [https://pkg.go.dev/strings#ToUpper](https://pkg.go.dev/strings#ToUpper) | `strings.ToUpper("hi")` |
| `string.Count` | [https://pkg.go.dev/strings#Count](https://pkg.go.dev/strings#Count) | `strings.Count("banana", "a")` |
| `[]string.Sort` | [https://pkg.go.dev/slices#Sort](https://pkg.go.dev/slices#Sort) | `slices.Sort(words)` |
| `[]string.Contains` | [https://pkg.go.dev/slices#Contains](https://pkg.go.dev/slices#Contains) | `slices.Contains(words, "a")` |
| `[]string.Index` | [https://pkg.go.dev/slices#Index](https://pkg.go.dev/slices#Index) | `slices.Index(words, "a")` |
| `[]string.Clone` | [https://pkg.go.dev/slices#Clone](https://pkg.go.dev/slices#Clone) | `slices.Clone(words)` |
| `[]string.Reverse` | [https://pkg.go.dev/slices#Reverse](https://pkg.go.dev/slices#Reverse) | `slices.Reverse(words)` |
| `[]int.Sort` | [https://pkg.go.dev/slices#Sort](https://pkg.go.dev/slices#Sort) | `slices.Sort(nums)` |
| `[]int.Contains` | [https://pkg.go.dev/slices#Contains](https://pkg.go.dev/slices#Contains) | `slices.Contains(nums, 1)` |
| `map[string]int.delete` | [https://pkg.go.dev/builtin#delete](https://pkg.go.dev/builtin#delete) | `delete(counts, "a")` |
| `map[string]int.Keys` | [https://pkg.go.dev/maps#Keys](https://pkg.go.dev/maps#Keys) | `maps.Keys(counts)` |
| `map[string]int.Values` | [https://pkg.go.dev/maps#Values](https://pkg.go.dev/maps#Values) | `maps.Values(counts)` |
| `map[string]int.Clone` | [https://pkg.go.dev/maps#Clone](https://pkg.go.dev/maps#Clone) | `maps.Clone(counts)` |
| `int.Itoa` | [https://pkg.go.dev/strconv#Itoa](https://pkg.go.dev/strconv#Itoa) | `strconv.Itoa(42)` |
| `float64.Sqrt` | [https://pkg.go.dev/math#Sqrt](https://pkg.go.dev/math#Sqrt) | `math.Sqrt(9)` |

## csharp · C# 14 / .NET 10

| Operation | Primary reference | Example |
|---|---|---|
| `String.Substring` | [https://learn.microsoft.com/en-us/dotnet/api/system.string.substring](https://learn.microsoft.com/en-us/dotnet/api/system.string.substring) | `"hello".Substring(1, 3)` |
| `String.Split` | [https://learn.microsoft.com/en-us/dotnet/api/system.string.split](https://learn.microsoft.com/en-us/dotnet/api/system.string.split) | `"a,b".Split(',')` |
| `String.Trim` | [https://learn.microsoft.com/en-us/dotnet/api/system.string.trim](https://learn.microsoft.com/en-us/dotnet/api/system.string.trim) | `" hi ".Trim()` |
| `String.ToUpper` | [https://learn.microsoft.com/en-us/dotnet/api/system.string.toupper](https://learn.microsoft.com/en-us/dotnet/api/system.string.toupper) | `"hi".ToUpper()` |
| `String.ToLower` | [https://learn.microsoft.com/en-us/dotnet/api/system.string.tolower](https://learn.microsoft.com/en-us/dotnet/api/system.string.tolower) | `"HI".ToLower()` |
| `String.Contains` | [https://learn.microsoft.com/en-us/dotnet/api/system.string.contains](https://learn.microsoft.com/en-us/dotnet/api/system.string.contains) | `"hello".Contains("ell")` |
| `String.Replace` | [https://learn.microsoft.com/en-us/dotnet/api/system.string.replace](https://learn.microsoft.com/en-us/dotnet/api/system.string.replace) | `"aba".Replace("a", "x")` |
| `String.StartsWith` | [https://learn.microsoft.com/en-us/dotnet/api/system.string.startswith](https://learn.microsoft.com/en-us/dotnet/api/system.string.startswith) | `"hello".StartsWith("he")` |
| `String.EndsWith` | [https://learn.microsoft.com/en-us/dotnet/api/system.string.endswith](https://learn.microsoft.com/en-us/dotnet/api/system.string.endswith) | `"hello".EndsWith("lo")` |
| `String.IndexOf` | [https://learn.microsoft.com/en-us/dotnet/api/system.string.indexof](https://learn.microsoft.com/en-us/dotnet/api/system.string.indexof) | `"hello".IndexOf("l")` |
| `String.Join` | [https://learn.microsoft.com/en-us/dotnet/api/system.string.join](https://learn.microsoft.com/en-us/dotnet/api/system.string.join) | `string.Join(",", new[] {"a", "b"})` |
| `String.IsNullOrEmpty` | [https://learn.microsoft.com/en-us/dotnet/api/system.string.isnullorempty](https://learn.microsoft.com/en-us/dotnet/api/system.string.isnullorempty) | `string.IsNullOrEmpty("")` |
| `List.Add` | [https://learn.microsoft.com/en-us/dotnet/api/system.collections.generic.list-1.add](https://learn.microsoft.com/en-us/dotnet/api/system.collections.generic.list-1.add) | `list.Add(1)` |
| `List.Remove` | [https://learn.microsoft.com/en-us/dotnet/api/system.collections.generic.list-1.remove](https://learn.microsoft.com/en-us/dotnet/api/system.collections.generic.list-1.remove) | `list.Remove(1)` |
| `List.Sort` | [https://learn.microsoft.com/en-us/dotnet/api/system.collections.generic.list-1.sort](https://learn.microsoft.com/en-us/dotnet/api/system.collections.generic.list-1.sort) | `list.Sort()` |
| `List.Contains` | [https://learn.microsoft.com/en-us/dotnet/api/system.collections.generic.list-1.contains](https://learn.microsoft.com/en-us/dotnet/api/system.collections.generic.list-1.contains) | `list.Contains(1)` |
| `List.Count` | [https://learn.microsoft.com/en-us/dotnet/api/system.collections.generic.list-1.count](https://learn.microsoft.com/en-us/dotnet/api/system.collections.generic.list-1.count) | `list.Count` |
| `List.Find` | [https://learn.microsoft.com/en-us/dotnet/api/system.collections.generic.list-1.find](https://learn.microsoft.com/en-us/dotnet/api/system.collections.generic.list-1.find) | `list.Find(x => x > 1)` |
| `Dictionary.TryGetValue` | [https://learn.microsoft.com/en-us/dotnet/api/system.collections.generic.dictionary-2.trygetvalue](https://learn.microsoft.com/en-us/dotnet/api/system.collections.generic.dictionary-2.trygetvalue) | `dict.TryGetValue("a", out var value)` |
| `Dictionary.Add` | [https://learn.microsoft.com/en-us/dotnet/api/system.collections.generic.dictionary-2.add](https://learn.microsoft.com/en-us/dotnet/api/system.collections.generic.dictionary-2.add) | `dict.Add("a", 1)` |
| `Dictionary.ContainsKey` | [https://learn.microsoft.com/en-us/dotnet/api/system.collections.generic.dictionary-2.containskey](https://learn.microsoft.com/en-us/dotnet/api/system.collections.generic.dictionary-2.containskey) | `dict.ContainsKey("a")` |
| `Enumerable.Where` | [https://learn.microsoft.com/en-us/dotnet/api/system.linq.enumerable.where](https://learn.microsoft.com/en-us/dotnet/api/system.linq.enumerable.where) | `values.Where(x => x > 1)` |
| `Enumerable.Select` | [https://learn.microsoft.com/en-us/dotnet/api/system.linq.enumerable.select](https://learn.microsoft.com/en-us/dotnet/api/system.linq.enumerable.select) | `values.Select(x => x * 2)` |
| `Enumerable.OrderBy` | [https://learn.microsoft.com/en-us/dotnet/api/system.linq.enumerable.orderby](https://learn.microsoft.com/en-us/dotnet/api/system.linq.enumerable.orderby) | `values.OrderBy(x => x)` |
| `Enumerable.ToList` | [https://learn.microsoft.com/en-us/dotnet/api/system.linq.enumerable.tolist](https://learn.microsoft.com/en-us/dotnet/api/system.linq.enumerable.tolist) | `values.ToList()` |

## java · Java 21 LTS

| Operation | Primary reference | Example |
|---|---|---|
| `String.substring` | [https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/String.html#substring(int,int)](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/String.html#substring(int,int)) | `"hello".substring(1, 4)` |
| `String.split` | [https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/String.html#split(java.lang.String)](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/String.html#split(java.lang.String)) | `"a,b".split(",")` |
| `String.trim` | [https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/String.html#trim()](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/String.html#trim()) | `" hi ".trim()` |
| `String.strip` | [https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/String.html#strip()](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/String.html#strip()) | `" hi ".strip()` |
| `String.toUpperCase` | [https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/String.html#toUpperCase()](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/String.html#toUpperCase()) | `"hi".toUpperCase()` |
| `String.toLowerCase` | [https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/String.html#toLowerCase()](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/String.html#toLowerCase()) | `"HI".toLowerCase()` |
| `String.contains` | [https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/String.html#contains(java.lang.CharSequence)](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/String.html#contains(java.lang.CharSequence)) | `"hello".contains("ell")` |
| `String.replace` | [https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/String.html#replace(char,char)](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/String.html#replace(char,char)) | `"aba".replace('a', 'x')` |
| `String.startsWith` | [https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/String.html#startsWith(java.lang.String)](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/String.html#startsWith(java.lang.String)) | `"hello".startsWith("he")` |
| `String.endsWith` | [https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/String.html#endsWith(java.lang.String)](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/String.html#endsWith(java.lang.String)) | `"hello".endsWith("lo")` |
| `String.indexOf` | [https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/String.html#indexOf(int)](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/String.html#indexOf(int)) | `"hello".indexOf('l')` |
| `String.join` | [https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/String.html#join(java.lang.CharSequence,java.lang.CharSequence...)](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/String.html#join(java.lang.CharSequence,java.lang.CharSequence...)) | `String.join(",", "a", "b")` |
| `String.isEmpty` | [https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/String.html#isEmpty()](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/String.html#isEmpty()) | `"".isEmpty()` |
| `List.add` | [https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/List.html#add(E)](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/List.html#add(E)) | `list.add(1)` |
| `List.remove` | [https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/List.html#remove(int)](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/List.html#remove(int)) | `list.remove(0)` |
| `List.sort` | [https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/List.html#sort(java.util.Comparator)](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/List.html#sort(java.util.Comparator)) | `list.sort(null)` |
| `List.contains` | [https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/List.html#contains(java.lang.Object)](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/List.html#contains(java.lang.Object)) | `list.contains(1)` |
| `List.size` | [https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/List.html#size()](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/List.html#size()) | `list.size()` |
| `Map.get` | [https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Map.html#get(java.lang.Object)](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Map.html#get(java.lang.Object)) | `map.get("a")` |
| `Map.put` | [https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Map.html#put(K,V)](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Map.html#put(K,V)) | `map.put("a", 1)` |
| `Map.getOrDefault` | [https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Map.html#getOrDefault(java.lang.Object,V)](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Map.html#getOrDefault(java.lang.Object,V)) | `map.getOrDefault("a", 0)` |
| `Set.add` | [https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Set.html#add(E)](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Set.html#add(E)) | `set.add(1)` |
| `Stream.map` | [https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/stream/Stream.html#map(java.util.function.Function)](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/stream/Stream.html#map(java.util.function.Function)) | `stream.map(x -> x * 2)` |
| `Stream.filter` | [https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/stream/Stream.html#filter(java.util.function.Predicate)](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/stream/Stream.html#filter(java.util.function.Predicate)) | `stream.filter(x -> x > 1)` |
| `Stream.collect` | [https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/stream/Stream.html#collect(java.util.stream.Collector)](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/stream/Stream.html#collect(java.util.stream.Collector)) | `stream.collect(java.util.stream.Collectors.toList())` |

## crystal · Crystal 1.19

| Operation | Primary reference | Example |
|---|---|---|
| `String.size` | [https://crystal-lang.org/api/String.html](https://crystal-lang.org/api/String.html) | `"hello".size` |
| `String.upcase` | [https://crystal-lang.org/api/String.html](https://crystal-lang.org/api/String.html) | `"hi".upcase` |
| `String.downcase` | [https://crystal-lang.org/api/String.html](https://crystal-lang.org/api/String.html) | `"HI".downcase` |
| `String.strip` | [https://crystal-lang.org/api/String.html](https://crystal-lang.org/api/String.html) | `" hi ".strip` |
| `String.split` | [https://crystal-lang.org/api/String.html](https://crystal-lang.org/api/String.html) | `"a,b".split(",")` |
| `String.includes?` | [https://crystal-lang.org/api/String.html](https://crystal-lang.org/api/String.html) | `"hello".includes?("ell")` |
| `String.starts_with?` | [https://crystal-lang.org/api/String.html](https://crystal-lang.org/api/String.html) | `"hello".starts_with?("he")` |
| `String.ends_with?` | [https://crystal-lang.org/api/String.html](https://crystal-lang.org/api/String.html) | `"hello".ends_with?("lo")` |
| `String.gsub` | [https://crystal-lang.org/api/String.html](https://crystal-lang.org/api/String.html) | `"aba".gsub("a", "x")` |
| `String.sub` | [https://crystal-lang.org/api/String.html](https://crystal-lang.org/api/String.html) | `"aba".sub("a", "x")` |
| `String.chars` | [https://crystal-lang.org/api/String.html](https://crystal-lang.org/api/String.html) | `"hi".chars` |
| `String.to_i` | [https://crystal-lang.org/api/String.html](https://crystal-lang.org/api/String.html) | `"42".to_i` |
| `Array.push` | [https://crystal-lang.org/api/Array.html](https://crystal-lang.org/api/Array.html) | `[1, 2].push(3)` |
| `Array.pop` | [https://crystal-lang.org/api/Array.html](https://crystal-lang.org/api/Array.html) | `[1, 2].pop` |
| `Array.map` | [https://crystal-lang.org/api/Array.html](https://crystal-lang.org/api/Array.html) | `[1, 2].map { \|n\| n * 2 }` |
| `Array.select` | [https://crystal-lang.org/api/Array.html](https://crystal-lang.org/api/Array.html) | `[1, 2, 3].select { \|n\| n > 1 }` |
| `Array.reject` | [https://crystal-lang.org/api/Array.html](https://crystal-lang.org/api/Array.html) | `[1, 2, 3].reject { \|n\| n > 1 }` |
| `Array.sort` | [https://crystal-lang.org/api/Array.html](https://crystal-lang.org/api/Array.html) | `[3, 1, 2].sort` |
| `Array.each` | [https://crystal-lang.org/api/Array.html](https://crystal-lang.org/api/Array.html) | `[1, 2].each { \|n\| n }` |
| `Array.join` | [https://crystal-lang.org/api/Array.html](https://crystal-lang.org/api/Array.html) | `[1, 2].join("-")` |
| `Array.includes?` | [https://crystal-lang.org/api/Array.html](https://crystal-lang.org/api/Array.html) | `[1, 2].includes?(2)` |
| `Array.uniq` | [https://crystal-lang.org/api/Array.html](https://crystal-lang.org/api/Array.html) | `[1, 1, 2].uniq` |
| `Hash.fetch` | [https://crystal-lang.org/api/Hash.html](https://crystal-lang.org/api/Hash.html) | `{"a" => 1}.fetch("a")` |
| `Hash.keys` | [https://crystal-lang.org/api/Hash.html](https://crystal-lang.org/api/Hash.html) | `{"a" => 1}.keys` |
| `Hash.has_key?` | [https://crystal-lang.org/api/Hash.html](https://crystal-lang.org/api/Hash.html) | `{"a" => 1}.has_key?("a")` |

## elixir · Elixir 1.19

| Operation | Primary reference | Example |
|---|---|---|
| `String.length` | [https://hexdocs.pm/elixir/String.html#length/1](https://hexdocs.pm/elixir/String.html#length/1) | `String.length("hi")` |
| `String.upcase` | [https://hexdocs.pm/elixir/String.html#upcase/1](https://hexdocs.pm/elixir/String.html#upcase/1) | `String.upcase("hi")` |
| `String.downcase` | [https://hexdocs.pm/elixir/String.html#downcase/1](https://hexdocs.pm/elixir/String.html#downcase/1) | `String.downcase("HI")` |
| `String.capitalize` | [https://hexdocs.pm/elixir/String.html#capitalize/1](https://hexdocs.pm/elixir/String.html#capitalize/1) | `String.capitalize("hi")` |
| `String.trim` | [https://hexdocs.pm/elixir/String.html#trim/1](https://hexdocs.pm/elixir/String.html#trim/1) | `String.trim(" hi ")` |
| `String.split` | [https://hexdocs.pm/elixir/String.html#split/2](https://hexdocs.pm/elixir/String.html#split/2) | `String.split("a,b", ",")` |
| `String.replace` | [https://hexdocs.pm/elixir/String.html#replace/3](https://hexdocs.pm/elixir/String.html#replace/3) | `String.replace("aba", "a", "x")` |
| `String.starts_with?` | [https://hexdocs.pm/elixir/String.html#starts_with?/2](https://hexdocs.pm/elixir/String.html#starts_with?/2) | `String.starts_with?("hello", "he")` |
| `String.ends_with?` | [https://hexdocs.pm/elixir/String.html#ends_with?/2](https://hexdocs.pm/elixir/String.html#ends_with?/2) | `String.ends_with?("hello", "lo")` |
| `String.contains?` | [https://hexdocs.pm/elixir/String.html#contains?/2](https://hexdocs.pm/elixir/String.html#contains?/2) | `String.contains?("hello", "ell")` |
| `List.count` | [https://hexdocs.pm/elixir/Enum.html#count/1](https://hexdocs.pm/elixir/Enum.html#count/1) | `Enum.count([1, 2])` |
| `List.map` | [https://hexdocs.pm/elixir/Enum.html#map/2](https://hexdocs.pm/elixir/Enum.html#map/2) | `Enum.map([1, 2], &(&1 * 2))` |
| `List.filter` | [https://hexdocs.pm/elixir/Enum.html#filter/2](https://hexdocs.pm/elixir/Enum.html#filter/2) | `Enum.filter([1, 2], &(&1 > 1))` |
| `List.reject` | [https://hexdocs.pm/elixir/Enum.html#reject/2](https://hexdocs.pm/elixir/Enum.html#reject/2) | `Enum.reject([1, 2], &(&1 > 1))` |
| `List.find` | [https://hexdocs.pm/elixir/Enum.html#find/2](https://hexdocs.pm/elixir/Enum.html#find/2) | `Enum.find([1, 2], &(&1 > 1))` |
| `List.join` | [https://hexdocs.pm/elixir/Enum.html#join/2](https://hexdocs.pm/elixir/Enum.html#join/2) | `Enum.join(["a", "b"], ",")` |
| `List.sort` | [https://hexdocs.pm/elixir/Enum.html#sort/1](https://hexdocs.pm/elixir/Enum.html#sort/1) | `Enum.sort([3, 1, 2])` |
| `Map.get` | [https://hexdocs.pm/elixir/Map.html#get/3](https://hexdocs.pm/elixir/Map.html#get/3) | `Map.get(%{a: 1}, :a)` |
| `Map.put` | [https://hexdocs.pm/elixir/Map.html#put/3](https://hexdocs.pm/elixir/Map.html#put/3) | `Map.put(%{a: 1}, :b, 2)` |
| `Map.keys` | [https://hexdocs.pm/elixir/Map.html#keys/1](https://hexdocs.pm/elixir/Map.html#keys/1) | `Map.keys(%{a: 1})` |
| `Map.values` | [https://hexdocs.pm/elixir/Map.html#values/1](https://hexdocs.pm/elixir/Map.html#values/1) | `Map.values(%{a: 1})` |
| `Map.merge` | [https://hexdocs.pm/elixir/Map.html#merge/2](https://hexdocs.pm/elixir/Map.html#merge/2) | `Map.merge(%{a: 1}, %{b: 2})` |
| `Map.has_key?` | [https://hexdocs.pm/elixir/Map.html#has_key?/2](https://hexdocs.pm/elixir/Map.html#has_key?/2) | `Map.has_key?(%{a: 1}, :a)` |
| `MapSet.put` | [https://hexdocs.pm/elixir/MapSet.html#put/2](https://hexdocs.pm/elixir/MapSet.html#put/2) | `MapSet.put(MapSet.new(), 1)` |
| `Integer.to_string` | [https://hexdocs.pm/elixir/Integer.html#to_string/1](https://hexdocs.pm/elixir/Integer.html#to_string/1) | `Integer.to_string(42)` |

Run `node tools/method-validation.mjs` to check metadata and execute the 25 JavaScript and 25 Python examples. The other 225 examples (including Ruby browser-worker, compiled-language and hosted examples) are checked for shape and provenance only; this offline tool does not start those runtimes. Run `node tools/reference-audit.mjs --live` to check official pages over the network.
