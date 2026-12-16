// Deferred method examples. Loaded when a method detail or the explorer opens.
const METHOD_SNIPPETS=Object.freeze({
 charAt:'"hello".charAt(1)\n// "e"',
 charCodeAt:'"hello".charCodeAt(1)\n// 101',
 codePointAt:'"hello".codePointAt(1)\n// 101',
 includes:'"hello".includes("ell")\n// true',
 indexOf:'"hello".indexOf("l")\n// 2',
 lastIndexOf:'"hello".lastIndexOf("l")\n// 3',
 startsWith:'"hello".startsWith("he")\n// true',
 endsWith:'"hello".endsWith("lo")\n// true',
 slice:'"hello".slice(1, 4)\n// "ell"',
 substring:'"hello".substring(1, 4)\n// "ell"',
 toUpperCase:'"hello".toUpperCase()\n// "HELLO"',
 toLowerCase:'"HELLO".toLowerCase()\n// "hello"',
 trim:'"  hello  ".trim()\n// "hello"',
 trimStart:'"  hello".trimStart()\n// "hello"',
 trimEnd:'"hello  ".trimEnd()\n// "hello"',
 repeat:'"ha".repeat(3)\n// "hahaha"',
 replace:'"hello".replace("l", "L")\n// "heLlo"',
 replaceAll:'"hello".replaceAll("l", "L")\n// "heLLo"',
 padStart:'"7".padStart(3, "0")\n// "007"',
 padEnd:'"7".padEnd(3, "0")\n// "700"',
 split:'"a,b,c".split(",")\n// ["a", "b", "c"]',
 concat:'"hello".concat("!")\n// "hello!"',
 at:'[1, 2, 3].at(-1)\n// 3',
 join:'["red", "blue"].join(" / ")\n// "red / blue"',
 find:'[1, 2, 3].find(n => n > 1)\n// 2',
 findIndex:'[1, 2, 3].findIndex(n => n > 1)\n// 1',
 some:'[1, 2, 3].some(n => n > 2)\n// true',
 every:'[1, 2, 3].every(n => n > 0)\n// true',
 forEach:'[1, 2].forEach(n => console.log(n))\n// 1, then 2',
 flat:'[1, [2, 3]].flat()\n// [1, 2, 3]',
 flatMap:'[1, 2].flatMap(n => [n, n])\n// [1, 1, 2, 2]',
 push:'const list = [1];\nlist.push(2);\n// [1, 2]',
 pop:'const list = [1, 2];\nlist.pop();\n// 2',
 shift:'const list = [1, 2];\nlist.shift();\n// 1',
 unshift:'const list = [2];\nlist.unshift(1);\n// [1, 2]',
 reverse:'[1, 2, 3].reverse()\n// [3, 2, 1]',
 sort:'[3, 1, 2].sort()\n// [1, 2, 3]',
 length:'"hello".length\n// 5'
});
const RUBY_BLOCK_METHODS=new Set(['all?','any?','none?','one?','each','each_with_index','each_with_object','map','collect','select','filter','reject','find','detect','count','sum','min_by','max_by','sort_by','group_by','partition','take_while','drop_while','flat_map','reduce','inject']);
const RUBY_SNIPPETS=Object.freeze({
 take:'[1, 2, 3].take(2)\n# => [1, 2]',
 drop:'[1, 2, 3].drop(1)\n# => [2, 3]',
 first:'[1, 2, 3].first\n# => 1',
 last:'[1, 2, 3].last\n# => 3',
 'include?':'[1, 2, 3].include?(2)\n# => true',
 index:'[1, 2, 3].index(2)\n# => 1',
 join:'["red", "blue"].join(" / ")\n# => "red / blue"',
 sort:'[3, 1, 2].sort\n# => [1, 2, 3]',
 reverse:'[1, 2, 3].reverse\n# => [3, 2, 1]',
 compact:'[1, nil, 2].compact\n# => [1, 2]',
 uniq:'[1, 2, 1].uniq\n# => [1, 2]',
 'empty?':'[].empty?\n# => true',
 push:'list = [1]\nlist.push(2)\n# => [1, 2]',
 pop:'[1, 2].pop\n# => 2',
 shift:'[1, 2].shift\n# => 1',
 unshift:'[2].unshift(1)\n# => [1, 2]',
 append:'[1, 2].append(3)\n# => [1, 2, 3]',
 concat:'[1, 2].concat([3, 4])\n# => [1, 2, 3, 4]',
 delete:'[1, 2, 1].delete(1)\n# => 1',
 delete_at:'[1, 2, 3].delete_at(1)\n# => 2',
 prepend:'[2, 3].prepend(1)\n# => [1, 2, 3]',
 insert:'[1, 3].insert(1, 2)\n# => [1, 2, 3]',
 length:'"hello".length\n# => 5',
 size:'"hello".size\n# => 5'
});
export function methodExample(language,type,name,info,guide){
  if(info.example)return info.example;
  if(guide?.example)return guide.example;
  if(language==='ruby'){
   if(RUBY_SNIPPETS[name])return RUBY_SNIPPETS[name];
   if(!RUBY_BLOCK_METHODS.has(name))return '';
   const literal=type==='Hash'?'{a: 1, b: 2}':type==='String'?'"hello"':'[1, 2, 3]';
   if(name==='each_with_object')return `${literal}.each_with_object({}) { |item, memo| memo[item] = true }`;
   if(name==='each_with_index')return `${literal}.each_with_index { |item, index| p [item, index] }`;
   if(name==='reduce'||name==='inject')return `${literal}.reduce(0) { |sum, item| sum + item }`;
   return `${literal}.${name} { |item| item }`;
  }
  return language==='javascript'?METHOD_SNIPPETS[name]||'':'';
}
