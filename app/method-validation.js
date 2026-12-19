// Top-operation validation data (DOC03).
//
// Each runtime gets 25 high-use operations with a primary reference URL, the
// reference version that URL documents, the date the entry was checked and a
// small example. The data is plain and deterministic so the method catalogue,
// the reference index and the validation tool all read the same source.

import {RUNTIMES} from './runtime-registry.js';

export const METHOD_VALIDATION_CHECKED_AT = '2026-12-17';
export const TOP_OPERATION_COUNT = 25;

export const REFERENCE_VERSIONS = Object.freeze({
  ruby: 'Ruby 4.0',
  python: 'Python 3.14',
  javascript: 'ECMAScript 2025',
  rust: 'Rust 1.100',
  c: 'C17',
  cpp: 'C++20',
  go: 'Go 1.27',
  csharp: 'C# 14 / .NET 10',
  java: 'Java 21 LTS',
  crystal: 'Crystal 1.19',
  elixir: 'Elixir 1.19'
});

const PRIMARY_HOSTS = Object.freeze({
  ruby: ['docs.ruby-lang.org'],
  python: ['docs.python.org'],
  javascript: ['developer.mozilla.org'],
  rust: ['doc.rust-lang.org'],
  c: ['en.cppreference.com'],
  cpp: ['en.cppreference.com'],
  go: ['pkg.go.dev', 'go.dev'],
  csharp: ['learn.microsoft.com'],
  java: ['docs.oracle.com'],
  crystal: ['crystal-lang.org'],
  elixir: ['hexdocs.pm']
});

const EXAMPLE_RUNTIMES = new Set([
  'node-vm', 'python-c', 'browser-worker', 'local-or-hosted', 'hosted', 'export-only'
]);

const mdn = slug => `https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/${slug}`;
const pythonUrl = (type, name) => `https://docs.python.org/3/library/stdtypes.html#${({String: 'str', Array: 'list', Hash: 'dict', Set: 'set'})[type]}.${name}`;
const rubyAnchor = name => [...String(name)].map(ch => /[A-Za-z0-9_]/.test(ch) ? ch : `-${ch.codePointAt(0).toString(16).toUpperCase()}`).join('');
const ruby = (type, name, example) => [type, name, `https://docs.ruby-lang.org/en/4.0/${type}.html#method-i-${rubyAnchor(name)}`, example];
const rust = (type, path, name, example) => [type, name, `https://doc.rust-lang.org/std/${path}#method.${name}`, example];
const cpp = (type, path, name, example) => [type, name, `https://en.cppreference.com/w/cpp/${path}`, example];
const c = (type, path, name, example) => [type, name, `https://en.cppreference.com/w/c/${path}`, example];
const go = (type, pkg, name, example) => [type, name, `https://pkg.go.dev/${pkg}#${name}`, example];
const csharp = (type, path, name, example) => [type, name, `https://learn.microsoft.com/en-us/dotnet/api/system.${path}`, example];
const java = (type, path, name, example) => [type, name, `https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/${path}`, example];
const crystal = (type, name, example) => [type, name, `https://crystal-lang.org/api/${type}.html`, example];
const elixir = (type, path, name, example) => [type, name, `https://hexdocs.pm/elixir/${path}`, example];

const DEFINITIONS = {
  javascript: ['node-vm', [
    ['Array', 'map', mdn('Array/map'), '[1, 2, 3].map(x => x * 2)'],
    ['Array', 'filter', mdn('Array/filter'), '[1, 2, 3].filter(x => x > 1)'],
    ['Array', 'reduce', mdn('Array/reduce'), '[1, 2, 3].reduce((a, b) => a + b, 0)'],
    ['Array', 'slice', mdn('Array/slice'), '[1, 2, 3].slice(1)'],
    ['Array', 'includes', mdn('Array/includes'), '[1, 2, 3].includes(2)'],
    ['Array', 'find', mdn('Array/find'), '[1, 2, 3].find(x => x > 1)'],
    ['Array', 'sort', mdn('Array/sort'), '[3, 1, 2].sort((a, b) => a - b)'],
    ['Array', 'join', mdn('Array/join'), '[1, 2, 3].join("-")'],
    ['String', 'slice', mdn('String/slice'), '"hello".slice(1, 4)'],
    ['String', 'split', mdn('String/split'), '"a,b".split(",")'],
    ['String', 'trim', mdn('String/trim'), '" hi ".trim()'],
    ['String', 'replace', mdn('String/replace'), '"abc".replace("b", "x")'],
    ['String', 'replaceAll', mdn('String/replaceAll'), '"aba".replaceAll("a", "x")'],
    ['String', 'startsWith', mdn('String/startsWith'), '"hello".startsWith("he")'],
    ['String', 'includes', mdn('String/includes'), '"hello".includes("ell")'],
    ['String', 'toUpperCase', mdn('String/toUpperCase'), '"hi".toUpperCase()'],
    ['String', 'charAt', mdn('String/charAt'), '"hi".charAt(0)'],
    ['String', 'padStart', mdn('String/padStart'), '"7".padStart(3, "0")'],
    ['Number', 'isInteger', mdn('Number/isInteger'), 'Number.isInteger(3)'],
    ['Number', 'parseInt', mdn('Number/parseInt'), 'Number.parseInt("42", 10)'],
    ['Object', 'keys', mdn('Object/keys'), 'Object.keys({a: 1})'],
    ['Object', 'entries', mdn('Object/entries'), 'Object.entries({a: 1})'],
    ['JSON', 'stringify', mdn('JSON/stringify'), 'JSON.stringify({a: 1})'],
    ['JSON', 'parse', mdn('JSON/parse'), 'JSON.parse(\'{"a":1}\').a'],
    ['Math', 'max', mdn('Math/max'), 'Math.max(1, 5, 3)']
  ]],
  python: ['python-c', [
    ['String', 'split', pythonUrl('String', 'split'), '"a b".split()'],
    ['String', 'join', pythonUrl('String', 'join'), '"-".join(["a", "b"])'],
    ['String', 'strip', pythonUrl('String', 'strip'), '" hi ".strip()'],
    ['String', 'lower', pythonUrl('String', 'lower'), '"HI".lower()'],
    ['String', 'upper', pythonUrl('String', 'upper'), '"hi".upper()'],
    ['String', 'replace', pythonUrl('String', 'replace'), '"aba".replace("a", "x")'],
    ['String', 'startswith', pythonUrl('String', 'startswith'), '"hello".startswith("he")'],
    ['String', 'endswith', pythonUrl('String', 'endswith'), '"hello".endswith("lo")'],
    ['String', 'find', pythonUrl('String', 'find'), '"hello".find("l")'],
    ['String', 'count', pythonUrl('String', 'count'), '"banana".count("a")'],
    ['String', 'format', pythonUrl('String', 'format'), '"{}!".format("hi")'],
    ['String', 'isdigit', pythonUrl('String', 'isdigit'), '"123".isdigit()'],
    ['String', 'zfill', pythonUrl('String', 'zfill'), '"7".zfill(3)'],
    ['Array', 'append', pythonUrl('Array', 'append'), '[1, 2].append(3)'],
    ['Array', 'extend', pythonUrl('Array', 'extend'), '[1].extend([2, 3])'],
    ['Array', 'pop', pythonUrl('Array', 'pop'), '[1, 2].pop()'],
    ['Array', 'sort', pythonUrl('Array', 'sort'), '[3, 1, 2].sort()'],
    ['Array', 'index', pythonUrl('Array', 'index'), '[1, 2].index(2)'],
    ['Hash', 'get', pythonUrl('Hash', 'get'), '{"a": 1}.get("a")'],
    ['Hash', 'keys', pythonUrl('Hash', 'keys'), 'list({"a": 1}.keys())'],
    ['Hash', 'values', pythonUrl('Hash', 'values'), 'list({"a": 1}.values())'],
    ['Hash', 'items', pythonUrl('Hash', 'items'), 'list({"a": 1}.items())'],
    ['Set', 'add', pythonUrl('Set', 'add'), '{1}.add(2)'],
    ['Set', 'union', pythonUrl('Set', 'union'), '{1}.union({2})'],
    ['Set', 'intersection', pythonUrl('Set', 'intersection'), '{1, 2}.intersection({2})']
  ]],
  ruby: ['browser-worker', [
    ruby('String', 'length', '"hello".length'),
    ruby('String', 'upcase', '"hi".upcase'),
    ruby('String', 'downcase', '"HI".downcase'),
    ruby('String', 'strip', '" hi ".strip'),
    ruby('String', 'split', '"a,b".split(",")'),
    ruby('String', 'include?', '"hello".include?("ell")'),
    ruby('String', 'start_with?', '"hello".start_with?("he")'),
    ruby('String', 'end_with?', '"hello".end_with?("lo")'),
    ruby('String', 'gsub', '"aba".gsub("a", "x")'),
    ruby('String', 'sub', '"aba".sub("a", "x")'),
    ruby('String', 'slice', '"hello".slice(1, 3)'),
    ruby('String', 'chars', '"hi".chars'),
    ruby('Array', 'map', '[1, 2].map { |n| n * 2 }'),
    ruby('Array', 'select', '[1, 2, 3].select { |n| n > 1 }'),
    ruby('Array', 'reject', '[1, 2, 3].reject { |n| n > 1 }'),
    ruby('Array', 'sort', '[3, 1, 2].sort'),
    ruby('Array', 'sort_by', '["bb", "a"].sort_by { |s| s.length }'),
    ruby('Array', 'each', '[1, 2].each { |n| n }'),
    ruby('Array', 'join', '[1, 2].join("-")'),
    ruby('Array', 'include?', '[1, 2].include?(2)'),
    ruby('Array', 'uniq', '[1, 1, 2].uniq'),
    ruby('Array', 'push', '[1, 2].push(3)'),
    ruby('Array', 'pop', '[1, 2].pop'),
    ruby('Hash', 'keys', '{a: 1}.keys'),
    ruby('Hash', 'fetch', '{a: 1}.fetch(:a)')
  ]],
  rust: ['local-or-hosted', [
    rust('String', 'string/struct.String.html', 'push_str', 'let mut s = String::from("a"); s.push_str("b");'),
    rust('String', 'string/struct.String.html', 'push', 'let mut s = String::from("a"); s.push(\'b\');'),
    rust('String', 'string/struct.String.html', 'pop', 'let mut s = String::from("hi"); s.pop();'),
    rust('String', 'string/struct.String.html', 'clear', 'let mut s = String::from("hi"); s.clear();'),
    rust('String', 'string/struct.String.html', 'as_str', 'String::from("hi").as_str()'),
    rust('String', 'string/struct.String.html', 'as_bytes', 'String::from("hi").as_bytes()'),
    rust('&str', 'primitive.str.html', 'split', '"a,b".split(\',\')'),
    rust('&str', 'primitive.str.html', 'trim', '" hi ".trim()'),
    rust('&str', 'primitive.str.html', 'contains', '"hello".contains("ell")'),
    rust('&str', 'primitive.str.html', 'starts_with', '"hello".starts_with("he")'),
    rust('&str', 'primitive.str.html', 'ends_with', '"hello".ends_with("lo")'),
    rust('&str', 'primitive.str.html', 'parse', '"42".parse::<i32>()'),
    rust('&str', 'primitive.str.html', 'chars', '"hi".chars()'),
    rust('&str', 'primitive.str.html', 'lines', '"a\\nb".lines()'),
    rust('Vec', 'vec/struct.Vec.html', 'push', 'let mut v = vec![1]; v.push(2);'),
    rust('Vec', 'vec/struct.Vec.html', 'pop', 'let mut v = vec![1]; v.pop();'),
    rust('Vec', 'vec/struct.Vec.html', 'len', 'vec![1, 2].len()'),
    rust('Vec', 'vec/struct.Vec.html', 'iter', 'vec![1, 2].iter()'),
    rust('Vec', 'primitive.slice.html', 'sort', 'let mut v = vec![2, 1]; v.sort();'),
    rust('Vec', 'primitive.slice.html', 'contains', 'vec![1, 2].contains(&2)'),
    rust('Iterator', 'iter/trait.Iterator.html', 'map', 'vec![1, 2].into_iter().map(|x| x * 2)'),
    rust('Iterator', 'iter/trait.Iterator.html', 'filter', 'vec![1, 2].into_iter().filter(|x| *x > 1)'),
    rust('Iterator', 'iter/trait.Iterator.html', 'collect', 'vec![1, 2].into_iter().collect::<Vec<_>>()'),
    rust('Iterator', 'iter/trait.Iterator.html', 'fold', 'vec![1, 2].into_iter().fold(0, |a, b| a + b)'),
    rust('HashMap', 'collections/struct.HashMap.html', 'insert', 'let mut m = HashMap::new(); m.insert("a", 1);')
  ]],
  c: ['local-or-hosted', [
    c('String', 'string/byte/strlen', 'strlen', 'strlen("hi")'),
    c('String', 'string/byte/strcmp', 'strcmp', 'strcmp("a", "b")'),
    c('String', 'string/byte/strcpy', 'strcpy', 'strcpy(dest, "hi")'),
    c('String', 'string/byte/strncpy', 'strncpy', 'strncpy(dest, "hi", 2)'),
    c('String', 'string/byte/strcat', 'strcat', 'strcat(dest, "hi")'),
    c('String', 'string/byte/strchr', 'strchr', 'strchr("hi", \'h\')'),
    c('String', 'string/byte/strstr', 'strstr', 'strstr("hello", "ell")'),
    c('String', 'string/byte/atoi', 'atoi', 'atoi("42")'),
    c('Array', 'string/byte/memset', 'memset', 'memset(buf, 0, 4)'),
    c('Array', 'string/byte/memcpy', 'memcpy', 'memcpy(dst, src, 4)'),
    c('Array', 'string/byte/memmove', 'memmove', 'memmove(dst, src, 4)'),
    c('Array', 'algorithm/qsort', 'qsort', 'qsort(values, n, sizeof values[0], cmp)'),
    c('Array', 'algorithm/bsearch', 'bsearch', 'bsearch(key, values, n, sizeof values[0], cmp)'),
    c('int', 'numeric/math/abs', 'abs', 'abs(-3)'),
    c('int', 'io/printf', 'printf', 'printf("%d", 3)'),
    c('int', 'io/printf', 'sprintf', 'sprintf(buf, "%d", 3)'),
    c('int', 'io/printf', 'snprintf', 'snprintf(buf, sizeof buf, "%d", 3)'),
    c('float', 'numeric/math/fabs', 'fabs', 'fabs(-1.5f)'),
    c('float', 'numeric/math/sqrt', 'sqrt', 'sqrt(9.0f)'),
    c('float', 'numeric/math/pow', 'pow', 'pow(2.0f, 3.0f)'),
    c('float', 'numeric/math/floor', 'floor', 'floor(1.8f)'),
    c('float', 'numeric/math/ceil', 'ceil', 'ceil(1.2f)'),
    c('Character', 'string/byte/toupper', 'toupper', 'toupper(\'a\')'),
    c('Character', 'string/byte/isdigit', 'isdigit', 'isdigit(\'7\')'),
    c('Array', 'memory/malloc', 'malloc', 'int *p = malloc(sizeof *p);')
  ]],
  cpp: ['local-or-hosted', [
    cpp('CppString', 'string/basic_string/size', 'size', 'std::string("hi").size()'),
    cpp('CppString', 'string/basic_string/empty', 'empty', 'std::string().empty()'),
    cpp('CppString', 'string/basic_string/substr', 'substr', 'std::string("hello").substr(1, 3)'),
    cpp('CppString', 'string/basic_string/find', 'find', 'std::string("hello").find("ll")'),
    cpp('CppString', 'string/basic_string/append', 'append', 'std::string("a").append("b")'),
    cpp('CppString', 'string/basic_string/c_str', 'c_str', 'std::string("hi").c_str()'),
    cpp('CppString', 'string/basic_string/getline', 'getline', 'std::getline(std::cin, line)'),
    cpp('CppVector', 'container/vector/push_back', 'push_back', 'values.push_back(1)'),
    cpp('CppVector', 'container/vector/pop_back', 'pop_back', 'values.pop_back()'),
    cpp('CppVector', 'container/vector/size', 'size', 'values.size()'),
    cpp('CppVector', 'container/vector/empty', 'empty', 'values.empty()'),
    cpp('CppVector', 'container/vector/at', 'at', 'values.at(0)'),
    cpp('CppVector', 'container/vector/resize', 'resize', 'values.resize(4)'),
    cpp('CppVector', 'container/vector/reserve', 'reserve', 'values.reserve(8)'),
    cpp('CppVector', 'container/vector/insert', 'insert', 'values.insert(values.begin(), 1)'),
    cpp('CppVector', 'container/vector/erase', 'erase', 'values.erase(values.begin())'),
    cpp('CppVector', 'algorithm/sort', 'sort', 'std::sort(values.begin(), values.end())'),
    cpp('CppVector', 'algorithm/find', 'find', 'std::find(values.begin(), values.end(), 1)'),
    cpp('CppVector', 'algorithm/count', 'count', 'std::count(values.begin(), values.end(), 1)'),
    cpp('CppVector', 'algorithm/reverse', 'reverse', 'std::reverse(values.begin(), values.end())'),
    cpp('CppVector', 'algorithm/unique', 'unique', 'std::unique(values.begin(), values.end())'),
    cpp('CppVector', 'algorithm/max', 'max', 'std::max(1, 2)'),
    cpp('CppVector', 'algorithm/min', 'min', 'std::min(1, 2)'),
    cpp('CppVector', 'numeric/accumulate', 'accumulate', 'std::accumulate(values.begin(), values.end(), 0)'),
    cpp('CppVector', 'utility/pair/make_pair', 'make_pair', 'std::make_pair(1, "a")')
  ]],
  go: ['local-or-hosted', [
    go('string', 'builtin', 'len', 'len("hi")'),
    go('string', 'strings', 'Split', 'strings.Split("a,b", ",")'),
    go('string', 'strings', 'Join', 'strings.Join(words, ",")'),
    go('string', 'strings', 'Fields', 'strings.Fields("a b")'),
    go('string', 'strings', 'TrimSpace', 'strings.TrimSpace(" hi ")'),
    go('string', 'strings', 'HasPrefix', 'strings.HasPrefix("hello", "he")'),
    go('string', 'strings', 'HasSuffix', 'strings.HasSuffix("hello", "lo")'),
    go('string', 'strings', 'ReplaceAll', 'strings.ReplaceAll("aba", "a", "x")'),
    go('string', 'strings', 'Contains', 'strings.Contains("hello", "ell")'),
    go('string', 'strings', 'ToLower', 'strings.ToLower("HI")'),
    go('string', 'strings', 'ToUpper', 'strings.ToUpper("hi")'),
    go('string', 'strings', 'Count', 'strings.Count("banana", "a")'),
    go('[]string', 'slices', 'Sort', 'slices.Sort(words)'),
    go('[]string', 'slices', 'Contains', 'slices.Contains(words, "a")'),
    go('[]string', 'slices', 'Index', 'slices.Index(words, "a")'),
    go('[]string', 'slices', 'Clone', 'slices.Clone(words)'),
    go('[]string', 'slices', 'Reverse', 'slices.Reverse(words)'),
    go('[]int', 'slices', 'Sort', 'slices.Sort(nums)'),
    go('[]int', 'slices', 'Contains', 'slices.Contains(nums, 1)'),
    go('map[string]int', 'builtin', 'delete', 'delete(counts, "a")'),
    go('map[string]int', 'maps', 'Keys', 'maps.Keys(counts)'),
    go('map[string]int', 'maps', 'Values', 'maps.Values(counts)'),
    go('map[string]int', 'maps', 'Clone', 'maps.Clone(counts)'),
    go('int', 'strconv', 'Itoa', 'strconv.Itoa(42)'),
    go('float64', 'math', 'Sqrt', 'math.Sqrt(9)')
  ]],
  csharp: ['hosted', [
    csharp('String', 'string.substring', 'Substring', '"hello".Substring(1, 3)'),
    csharp('String', 'string.split', 'Split', '"a,b".Split(\',\')'),
    csharp('String', 'string.trim', 'Trim', '" hi ".Trim()'),
    csharp('String', 'string.toupper', 'ToUpper', '"hi".ToUpper()'),
    csharp('String', 'string.tolower', 'ToLower', '"HI".ToLower()'),
    csharp('String', 'string.contains', 'Contains', '"hello".Contains("ell")'),
    csharp('String', 'string.replace', 'Replace', '"aba".Replace("a", "x")'),
    csharp('String', 'string.startswith', 'StartsWith', '"hello".StartsWith("he")'),
    csharp('String', 'string.endswith', 'EndsWith', '"hello".EndsWith("lo")'),
    csharp('String', 'string.indexof', 'IndexOf', '"hello".IndexOf("l")'),
    csharp('String', 'string.join', 'Join', 'string.Join(",", new[] {"a", "b"})'),
    csharp('String', 'string.isnullorempty', 'IsNullOrEmpty', 'string.IsNullOrEmpty("")'),
    csharp('List', 'collections.generic.list-1.add', 'Add', 'list.Add(1)'),
    csharp('List', 'collections.generic.list-1.remove', 'Remove', 'list.Remove(1)'),
    csharp('List', 'collections.generic.list-1.sort', 'Sort', 'list.Sort()'),
    csharp('List', 'collections.generic.list-1.contains', 'Contains', 'list.Contains(1)'),
    csharp('List', 'collections.generic.list-1.count', 'Count', 'list.Count'),
    csharp('List', 'collections.generic.list-1.find', 'Find', 'list.Find(x => x > 1)'),
    csharp('Dictionary', 'collections.generic.dictionary-2.trygetvalue', 'TryGetValue', 'dict.TryGetValue("a", out var value)'),
    csharp('Dictionary', 'collections.generic.dictionary-2.add', 'Add', 'dict.Add("a", 1)'),
    csharp('Dictionary', 'collections.generic.dictionary-2.containskey', 'ContainsKey', 'dict.ContainsKey("a")'),
    csharp('Enumerable', 'linq.enumerable.where', 'Where', 'values.Where(x => x > 1)'),
    csharp('Enumerable', 'linq.enumerable.select', 'Select', 'values.Select(x => x * 2)'),
    csharp('Enumerable', 'linq.enumerable.orderby', 'OrderBy', 'values.OrderBy(x => x)'),
    csharp('Enumerable', 'linq.enumerable.tolist', 'ToList', 'values.ToList()')
  ]],
  java: ['hosted', [
    java('String', 'lang/String.html#substring(int,int)', 'substring', '"hello".substring(1, 4)'),
    java('String', 'lang/String.html#split(java.lang.String)', 'split', '"a,b".split(",")'),
    java('String', 'lang/String.html#trim()', 'trim', '" hi ".trim()'),
    java('String', 'lang/String.html#strip()', 'strip', '" hi ".strip()'),
    java('String', 'lang/String.html#toUpperCase()', 'toUpperCase', '"hi".toUpperCase()'),
    java('String', 'lang/String.html#toLowerCase()', 'toLowerCase', '"HI".toLowerCase()'),
    java('String', 'lang/String.html#contains(java.lang.CharSequence)', 'contains', '"hello".contains("ell")'),
    java('String', 'lang/String.html#replace(char,char)', 'replace', '"aba".replace(\'a\', \'x\')'),
    java('String', 'lang/String.html#startsWith(java.lang.String)', 'startsWith', '"hello".startsWith("he")'),
    java('String', 'lang/String.html#endsWith(java.lang.String)', 'endsWith', '"hello".endsWith("lo")'),
    java('String', 'lang/String.html#indexOf(int)', 'indexOf', '"hello".indexOf(\'l\')'),
    java('String', 'lang/String.html#join(java.lang.CharSequence,java.lang.CharSequence...)', 'join', 'String.join(",", "a", "b")'),
    java('String', 'lang/String.html#isEmpty()', 'isEmpty', '"".isEmpty()'),
    java('List', 'util/List.html#add(E)', 'add', 'list.add(1)'),
    java('List', 'util/List.html#remove(int)', 'remove', 'list.remove(0)'),
    java('List', 'util/List.html#sort(java.util.Comparator)', 'sort', 'list.sort(null)'),
    java('List', 'util/List.html#contains(java.lang.Object)', 'contains', 'list.contains(1)'),
    java('List', 'util/List.html#size()', 'size', 'list.size()'),
    java('Map', 'util/Map.html#get(java.lang.Object)', 'get', 'map.get("a")'),
    java('Map', 'util/Map.html#put(K,V)', 'put', 'map.put("a", 1)'),
    java('Map', 'util/Map.html#getOrDefault(java.lang.Object,V)', 'getOrDefault', 'map.getOrDefault("a", 0)'),
    java('Set', 'util/Set.html#add(E)', 'add', 'set.add(1)'),
    java('Stream', 'util/stream/Stream.html#map(java.util.function.Function)', 'map', 'stream.map(x -> x * 2)'),
    java('Stream', 'util/stream/Stream.html#filter(java.util.function.Predicate)', 'filter', 'stream.filter(x -> x > 1)'),
    java('Stream', 'util/stream/Stream.html#collect(java.util.stream.Collector)', 'collect', 'stream.collect(java.util.stream.Collectors.toList())')
  ]],
  crystal: ['hosted', [
    crystal('String', 'size', '"hello".size'),
    crystal('String', 'upcase', '"hi".upcase'),
    crystal('String', 'downcase', '"HI".downcase'),
    crystal('String', 'strip', '" hi ".strip'),
    crystal('String', 'split', '"a,b".split(",")'),
    crystal('String', 'includes?', '"hello".includes?("ell")'),
    crystal('String', 'starts_with?', '"hello".starts_with?("he")'),
    crystal('String', 'ends_with?', '"hello".ends_with?("lo")'),
    crystal('String', 'gsub', '"aba".gsub("a", "x")'),
    crystal('String', 'sub', '"aba".sub("a", "x")'),
    crystal('String', 'chars', '"hi".chars'),
    crystal('String', 'to_i', '"42".to_i'),
    crystal('Array', 'push', '[1, 2].push(3)'),
    crystal('Array', 'pop', '[1, 2].pop'),
    crystal('Array', 'map', '[1, 2].map { |n| n * 2 }'),
    crystal('Array', 'select', '[1, 2, 3].select { |n| n > 1 }'),
    crystal('Array', 'reject', '[1, 2, 3].reject { |n| n > 1 }'),
    crystal('Array', 'sort', '[3, 1, 2].sort'),
    crystal('Array', 'each', '[1, 2].each { |n| n }'),
    crystal('Array', 'join', '[1, 2].join("-")'),
    crystal('Array', 'includes?', '[1, 2].includes?(2)'),
    crystal('Array', 'uniq', '[1, 1, 2].uniq'),
    crystal('Hash', 'fetch', '{"a" => 1}.fetch("a")'),
    crystal('Hash', 'keys', '{"a" => 1}.keys'),
    crystal('Hash', 'has_key?', '{"a" => 1}.has_key?("a")')
  ]],
  elixir: ['export-only', [
    elixir('String', 'String.html#length/1', 'length', 'String.length("hi")'),
    elixir('String', 'String.html#upcase/1', 'upcase', 'String.upcase("hi")'),
    elixir('String', 'String.html#downcase/1', 'downcase', 'String.downcase("HI")'),
    elixir('String', 'String.html#capitalize/1', 'capitalize', 'String.capitalize("hi")'),
    elixir('String', 'String.html#trim/1', 'trim', 'String.trim(" hi ")'),
    elixir('String', 'String.html#split/2', 'split', 'String.split("a,b", ",")'),
    elixir('String', 'String.html#replace/3', 'replace', 'String.replace("aba", "a", "x")'),
    elixir('String', 'String.html#starts_with?/2', 'starts_with?', 'String.starts_with?("hello", "he")'),
    elixir('String', 'String.html#ends_with?/2', 'ends_with?', 'String.ends_with?("hello", "lo")'),
    elixir('String', 'String.html#contains?/2', 'contains?', 'String.contains?("hello", "ell")'),
    elixir('List', 'Enum.html#count/1', 'count', 'Enum.count([1, 2])'),
    elixir('List', 'Enum.html#map/2', 'map', 'Enum.map([1, 2], &(&1 * 2))'),
    elixir('List', 'Enum.html#filter/2', 'filter', 'Enum.filter([1, 2], &(&1 > 1))'),
    elixir('List', 'Enum.html#reject/2', 'reject', 'Enum.reject([1, 2], &(&1 > 1))'),
    elixir('List', 'Enum.html#find/2', 'find', 'Enum.find([1, 2], &(&1 > 1))'),
    elixir('List', 'Enum.html#join/2', 'join', 'Enum.join(["a", "b"], ",")'),
    elixir('List', 'Enum.html#sort/1', 'sort', 'Enum.sort([3, 1, 2])'),
    elixir('Map', 'Map.html#get/3', 'get', 'Map.get(%{a: 1}, :a)'),
    elixir('Map', 'Map.html#put/3', 'put', 'Map.put(%{a: 1}, :b, 2)'),
    elixir('Map', 'Map.html#keys/1', 'keys', 'Map.keys(%{a: 1})'),
    elixir('Map', 'Map.html#values/1', 'values', 'Map.values(%{a: 1})'),
    elixir('Map', 'Map.html#merge/2', 'merge', 'Map.merge(%{a: 1}, %{b: 2})'),
    elixir('Map', 'Map.html#has_key?/2', 'has_key?', 'Map.has_key?(%{a: 1}, :a)'),
    elixir('MapSet', 'MapSet.html#put/2', 'put', 'MapSet.put(MapSet.new(), 1)'),
    elixir('Integer', 'Integer.html#to_string/1', 'to_string', 'Integer.to_string(42)')
  ]]
};

function buildEntries() {
  const entries = [];
  for (const language of RUNTIMES.map(runtime => runtime.id)) {
    const [exampleRuntime, rows] = DEFINITIONS[language] || [];
    for (const [type, name, primaryUrl, example] of rows || []) {
      entries.push(Object.freeze({
        id: `${language}:${type}#${name}`,
        language,
        type,
        name,
        primaryUrl,
        referenceVersion: REFERENCE_VERSIONS[language],
        checkedAt: METHOD_VALIDATION_CHECKED_AT,
        example,
        exampleRuntime
      }));
    }
  }
  return Object.freeze(entries);
}

export const TOP_OPERATIONS = buildEntries();

const normalized = value => String(value ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
const normalizedType = value => String(value ?? '').toLowerCase().replace(/\[\]/g, 'array').replace(/[^a-z0-9]/g, '');
const entryKey = entry => `${entry.language}|${normalizedType(entry.type)}|${normalized(entry.name)}`;

const byKey = new Map();
const byLanguageName = new Map();
for (const entry of TOP_OPERATIONS) {
  byKey.set(entryKey(entry), entry);
  const nameKey = `${entry.language}|${normalized(entry.name)}`;
  if (!byLanguageName.has(nameKey)) byLanguageName.set(nameKey, []);
  byLanguageName.get(nameKey).push(entry);
}

export function validationFor(language, type, name) {
  const lang = normalized(language);
  const exact = byKey.get(`${lang}|${normalizedType(type)}|${normalized(name)}`);
  if (exact) return exact;
  const candidates = byLanguageName.get(`${lang}|${normalized(name)}`) || [];
  return candidates.length === 1 ? candidates[0] : null;
}

function validDate(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || ''));
  if (!match) return false;
  const calendar = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  return calendar.toISOString().slice(0, 10) === value;
}

function hostAllowed(language, url) {
  try {
    const host = new URL(url).hostname.toLowerCase();
    return (PRIMARY_HOSTS[language] || []).some(allowed => host === allowed || host.endsWith('.' + allowed));
  } catch {
    return false;
  }
}

export function validateTopOperations({languages = RUNTIMES.map(runtime => runtime.id)} = {}) {
  const requested = Array.isArray(languages) ? languages.map(String) : [];
  const known = new Set(RUNTIMES.map(runtime => runtime.id));
  const selected = new Set(requested.filter(id => known.has(id)));
  const problems = [];
  for (const id of requested) if (!known.has(id)) problems.push(`Unknown runtime language: ${id}`);
  if (!selected.size) problems.push('No runtime languages selected.');

  const summaries = [];
  let unique = 0;
  let withPrimaryUrl = 0;
  let withVersion = 0;
  let withExample = 0;

  for (const language of requested) {
    if (!selected.has(language)) continue;
    const entries = TOP_OPERATIONS.filter(entry => entry.language === language);
    const keys = new Set();
    const urls = new Set();
    const runtimeKinds = new Set();
    for (const entry of entries) {
      if (!entry.type) problems.push(`${entry.id}: missing type`);
      if (!entry.name) problems.push(`${entry.id}: missing name`);
      if (!entry.primaryUrl || !/^https:\/\//.test(entry.primaryUrl) || !hostAllowed(language, entry.primaryUrl)) {
        problems.push(`${entry.id}: primary URL is not from an allowed reference host`);
      } else withPrimaryUrl += 1;
      if (!entry.referenceVersion || entry.referenceVersion !== REFERENCE_VERSIONS[language]) {
        problems.push(`${entry.id}: missing or mismatched reference version`);
      } else withVersion += 1;
      if (!validDate(entry.checkedAt)) problems.push(`${entry.id}: invalid checked date`);
      if (!entry.example || !String(entry.example).trim()) problems.push(`${entry.id}: missing example`);
      else withExample += 1;
      if (!EXAMPLE_RUNTIMES.has(entry.exampleRuntime)) problems.push(`${entry.id}: unknown example runtime`);
      const key = `${normalizedType(entry.type)}|${normalized(entry.name)}`;
      if (keys.has(key)) problems.push(`${entry.id}: duplicate operation`);
      else { keys.add(key); unique += 1; }
      urls.add(entry.primaryUrl);
      runtimeKinds.add(entry.exampleRuntime);
    }
    if (entries.length !== TOP_OPERATION_COUNT) {
      problems.push(`${language}: expected ${TOP_OPERATION_COUNT} operations, found ${entries.length}`);
    }
    if (runtimeKinds.size > 1) problems.push(`${language}: mixed example runtimes`);
    summaries.push({
      language,
      count: entries.length,
      version: REFERENCE_VERSIONS[language],
      checkedAt: METHOD_VALIDATION_CHECKED_AT,
      primaryHosts: [...PRIMARY_HOSTS[language]],
      uniqueUrls: urls.size,
      exampleRuntime: entries[0]?.exampleRuntime || ''
    });
  }

  const expectedEntries = selected.size * TOP_OPERATION_COUNT;
  const actualEntries = summaries.reduce((sum, item) => sum + item.count, 0);
  if (actualEntries !== expectedEntries) problems.push(`Expected ${expectedEntries} total operations, found ${actualEntries}`);

  return {
    ok: problems.length === 0,
    totals: {
      languages: summaries.length,
      operations: actualEntries,
      unique,
      withPrimaryUrl,
      withVersion,
      withExample,
      checkedAt: METHOD_VALIDATION_CHECKED_AT
    },
    languages: summaries,
    problems
  };
}
