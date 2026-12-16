import"./route-chunk-UGI44BVU.js";var e=[{name:"Array.map()",description:"Creates a new array by calling a function for each element.",example:`[1, 2, 3].map(n => n * 2)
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
console.log(map.get("a"));`}];export{e as docs};
