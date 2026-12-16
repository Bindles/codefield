var s=Object.freeze({charAt:`"hello".charAt(1)
// "e"`,charCodeAt:`"hello".charCodeAt(1)
// 101`,codePointAt:`"hello".codePointAt(1)
// 101`,includes:`"hello".includes("ell")
// true`,indexOf:`"hello".indexOf("l")
// 2`,lastIndexOf:`"hello".lastIndexOf("l")
// 3`,startsWith:`"hello".startsWith("he")
// true`,endsWith:`"hello".endsWith("lo")
// true`,slice:`"hello".slice(1, 4)
// "ell"`,substring:`"hello".substring(1, 4)
// "ell"`,toUpperCase:`"hello".toUpperCase()
// "HELLO"`,toLowerCase:`"HELLO".toLowerCase()
// "hello"`,trim:`"  hello  ".trim()
// "hello"`,trimStart:`"  hello".trimStart()
// "hello"`,trimEnd:`"hello  ".trimEnd()
// "hello"`,repeat:`"ha".repeat(3)
// "hahaha"`,replace:`"hello".replace("l", "L")
// "heLlo"`,replaceAll:`"hello".replaceAll("l", "L")
// "heLLo"`,padStart:`"7".padStart(3, "0")
// "007"`,padEnd:`"7".padEnd(3, "0")
// "700"`,split:`"a,b,c".split(",")
// ["a", "b", "c"]`,concat:`"hello".concat("!")
// "hello!"`,at:`[1, 2, 3].at(-1)
// 3`,join:`["red", "blue"].join(" / ")
// "red / blue"`,find:`[1, 2, 3].find(n => n > 1)
// 2`,findIndex:`[1, 2, 3].findIndex(n => n > 1)
// 1`,some:`[1, 2, 3].some(n => n > 2)
// true`,every:`[1, 2, 3].every(n => n > 0)
// true`,forEach:`[1, 2].forEach(n => console.log(n))
// 1, then 2`,flat:`[1, [2, 3]].flat()
// [1, 2, 3]`,flatMap:`[1, 2].flatMap(n => [n, n])
// [1, 1, 2, 2]`,push:`const list = [1];
list.push(2);
// [1, 2]`,pop:`const list = [1, 2];
list.pop();
// 2`,shift:`const list = [1, 2];
list.shift();
// 1`,unshift:`const list = [2];
list.unshift(1);
// [1, 2]`,reverse:`[1, 2, 3].reverse()
// [3, 2, 1]`,sort:`[3, 1, 2].sort()
// [1, 2, 3]`,length:`"hello".length
// 5`}),h=new Set(["all?","any?","none?","one?","each","each_with_index","each_with_object","map","collect","select","filter","reject","find","detect","count","sum","min_by","max_by","sort_by","group_by","partition","take_while","drop_while","flat_map","reduce","inject"]),o=Object.freeze({take:`[1, 2, 3].take(2)
# => [1, 2]`,drop:`[1, 2, 3].drop(1)
# => [2, 3]`,first:`[1, 2, 3].first
# => 1`,last:`[1, 2, 3].last
# => 3`,"include?":`[1, 2, 3].include?(2)
# => true`,index:`[1, 2, 3].index(2)
# => 1`,join:`["red", "blue"].join(" / ")
# => "red / blue"`,sort:`[3, 1, 2].sort
# => [1, 2, 3]`,reverse:`[1, 2, 3].reverse
# => [3, 2, 1]`,compact:`[1, nil, 2].compact
# => [1, 2]`,uniq:`[1, 2, 1].uniq
# => [1, 2]`,"empty?":`[].empty?
# => true`,push:`list = [1]
list.push(2)
# => [1, 2]`,pop:`[1, 2].pop
# => 2`,shift:`[1, 2].shift
# => 1`,unshift:`[2].unshift(1)
# => [1, 2]`,append:`[1, 2].append(3)
# => [1, 2, 3]`,concat:`[1, 2].concat([3, 4])
# => [1, 2, 3, 4]`,delete:`[1, 2, 1].delete(1)
# => 1`,delete_at:`[1, 2, 3].delete_at(1)
# => 2`,prepend:`[2, 3].prepend(1)
# => [1, 2, 3]`,insert:`[1, 3].insert(1, 2)
# => [1, 2, 3]`,length:`"hello".length
# => 5`,size:`"hello".size
# => 5`});function a(n,l,e,i,r){if(i.example)return i.example;if(r?.example)return r.example;if(n==="ruby"){if(o[e])return o[e];if(!h.has(e))return"";let t=l==="Hash"?"{a: 1, b: 2}":l==="String"?'"hello"':"[1, 2, 3]";return e==="each_with_object"?`${t}.each_with_object({}) { |item, memo| memo[item] = true }`:e==="each_with_index"?`${t}.each_with_index { |item, index| p [item, index] }`:e==="reduce"||e==="inject"?`${t}.reduce(0) { |sum, item| sum + item }`:`${t}.${e} { |item| item }`}return n==="javascript"&&s[e]||""}export{a};
