import{b as j,c as x,i as M}from"./route-chunk-2M3GLCBG.js";import{a as A}from"./route-chunk-RIGHLBSA.js";import{a as v,b as S}from"./route-chunk-PCQJPXL7.js";import{a as w}from"./route-chunk-ANHMNFML.js";import{a as b}from"./route-chunk-V3LI7QBN.js";var P={javascript:{String:'"hello"',Number:"2",Boolean:"true",Array:"[1, 2, 3]",Object:'({name: "Ada"})',Set:"new Set([1, 2])",Map:"new Map()",BigInt:"2n",Symbol:'Symbol("tag")',Null:"null",Undefined:"undefined",Date:"new Date()",RegExp:"/a/",Function:"(x => x * 2)"},ruby:{String:'"hello"',Integer:"2",Float:"2.5",Array:"[1, 2, 3]",Hash:'{name: "Ada"}',Set:"Set[1, 2]",Boolean:"true",Symbol:":name",Range:"(1..3)",Regexp:"/a/",NilClass:"nil",Proc:"->(x) { x * 2 }",Time:"Time.now"},python:{String:'"hello"',Integer:"2",Float:"2.5",Boolean:"True",Array:"[1, 2, 3]",Hash:'{"name": "Ada"}',Set:"{1, 2}",Tuple:"(1, 2)",Range:"range(3)",Bytes:'b"abc"',NoneType:"None",Complex:"2j",FrozenSet:"frozenset([1, 2])"},cpp:{CppString:'std::string("hello")',CppVector:"std::vector<int>{1, 2, 3}",int:"2",double:"2.5",bool:"true",char:"'a'",map:"std::map<int,int>{{1, 2}}",set:"std::set<int>{1, 2}"},c:{String:'"hello"',int:"2",double:"2.5"},rust:{"&str":'"hello"',String:'String::from("hello")',Vec:"vec![1, 2, 3]",HashSet:"std::collections::HashSet::from([1, 2])",HashMap:"std::collections::HashMap::from([(1, 2)])",i32:"2_i32",f64:"2.5_f64",bool:"true",char:"'a'",Option:"Some(2)",Tuple:"(1, 2)"},csharp:{String:'"hello"',Int32:"2",Double:"2.5",Boolean:"true",Array:"new int[]{1, 2, 3}",List:"new List<int>{1, 2}",HashSet:"new HashSet<int>{1, 2}",Dictionary:"new Dictionary<string,int>()"},java:{String:'"hello"',Integer:"2",Double:"2.5",Boolean:"true",Array:"new int[]{1, 2, 3}",List:"List.of(1, 2)",Set:"Set.of(1, 2)",Map:'Map.of("x", 2)'},go:{string:'"hello"',int:"2",float64:"2.5",bool:"true",slice:"[]int{1, 2, 3}",array:"[2]int{1, 2}",map:'map[string]int{"x": 2}',rune:"'a'"},crystal:{String:'"hello"',Int32:"2",Float64:"2.5",Bool:"true",Array:"[1, 2, 3]",Hash:'{"x" => 2}',Tuple:"{1, 2}",Symbol:":name",Range:"(1..3)",Nil:"nil"},elixir:{String:'"hello"',Integer:"2",Float:"2.5",List:"[1, 2, 3]",Map:'%{name: "Ada"}',MapSet:"MapSet.new([1, 2])",Tuple:"{1, 2}",Atom:":name",Boolean:"true",Range:"1..3",Nil:"nil"}},T={c:"p {1}",javascript:"console.log({1});",python:"print({1})",ruby:"p {1}",rust:'println!("{:?}", {1});',cpp:'std::cout << {1} << "\\n";',java:"System.out.println({1});",csharp:"Console.WriteLine({1});",crystal:"p {1}",go:"fmt.Println({1})",elixir:"IO.inspect({1})"},F={c:"strlen({1})",javascript:"({1}).length",python:"len({1})",ruby:"({1}).length",rust:"({1}).len()",cpp:"({1}).size()",java:"({1}).length()",csharp:"({1}).Length",crystal:"({1}).size",go:"len({1})",elixir:"String.length({1})"},L={c:"int {1} = {2};",javascript:"let {1} = {2};",rust:"let mut {1} = {2};",cpp:"auto {1} = {2};",java:"var {1} = {2};",csharp:"var {1} = {2};",go:"{1} := {2}"},C={javascript:`function {1}({2}) {
  {3}
}`,python:`def {1}({2}):
  {3}`,ruby:`def {1}({2})
  {3}
end`},B={javascript:`for (const {1} of {2}) {
  {3}
}`,python:`for {1} in {2}:
  {3}`,ruby:`{2}.each do |{1}|
  {3}
end`,crystal:`{2}.each do |{1}|
  {3}
end`,rust:`for {1} in {2} {
  {3}
}`,cpp:`for (auto {1} : {2}) {
  {3}
}`,java:`for (var {1} : {2}) {
  {3}
}`,csharp:`foreach (var {1} in {2}) {
  {3}
}`,go:`for _, {1} := range {2} {
  {3}
}`,elixir:`Enum.each({2}, fn {1} ->
  {3}
end)`},O={javascript:"{1} = {2};",python:"{1} = {2}",ruby:"{1} = {2}",crystal:"{1} = {2}",elixir:"{1} = {2}",rust:"{1} = {2};",cpp:"{1} = {2};",java:"{1} = {2};",csharp:"{1} = {2};",go:"{1} = {2}"},k={javascript:"return {1};",python:"return {1}",ruby:"return {1}",crystal:"return {1}",elixir:"return {1}",rust:"return {1};",cpp:"return {1};",java:"return {1};",csharp:"return {1};",go:"return {1}"};function s(t,c,m,i=[],o=""){return{group:t,name:c,pattern:m,inputs:i,tip:o}}function _(t,c={},m={}){let i=new Map,o=e=>i.set(e.group+" / "+e.name,e);o(s("Program","Print",T[t],["value"])),o(s("Program","Variable",L[t]||"{1} = {2}",["name","value"]));let l={python:`if {1}:
  {2}`,ruby:`if {1}
  {2}
end`,crystal:`if {1}
  {2}
end`,elixir:`if {1} do
  {2}
end`,go:`if {1} {
  {2}
}`,rust:`if {1} {
  {2}
}`},f={python:`if {1}:
  {2}
else:
  {3}`,ruby:`if {1}
  {2}
else
  {3}
end`,crystal:`if {1}
  {2}
else
  {3}
end`,elixir:`if {1} do
  {2}
else
  {3}
end`,go:`if {1} {
  {2}
} else {
  {3}
}`,rust:`if {1} {
  {2}
} else {
  {3}
}`},d=s("Program","If",l[t]||`if ({1}) {
  {2}
}`,["condition","body","otherwise"],"Optional otherwise steps run when the condition is false.");d.elsePattern=f[t]||`if ({1}) {
  {2}
} else {
  {3}
}`,o(d),C[t]&&o(s("Program","Function",C[t],["name","parameters","body"],"Name a function and put its steps in the body socket.")),B[t]&&o(s("Program","For each",B[t],["item","collection","body"],"Repeat the body once for every item.")),k[t]&&o(s("Program","Return",k[t],["value"],"Return a value from the function.")),O[t]&&o(s("Program","Set variable",O[t],["name","value"],"Change a variable that already exists.")),o(s("Transform","Compare","({1} > {2})",["left","right"])),o(s("Transform","Length",F[t],["value"],"Measure the length of a text value.")),o(s("Transform","Add","({1} + {2})",["left","right"])),o(s("Transform","Multiply","({1} * {2})",["left","right"])),o(s("Program","Custom expression","value")),o(s("Functions","Call a function","{1}({2})",["function name","arguments"],"Use a built-in, imported or user-defined function. Nest another call in the arguments socket."));for(let{name:e,inputs:r,signature:n}of b(t)){let a=e+"("+r.map((u,h)=>"{"+(h+1)+"}").join(", ")+")";o(s("Functions",e,a,r,n))}for(let[e,r]of Object.entries(P[t]))o(s("Values",e,r));function p(e,r,n={},a=!1){let u=a?["arguments"]:["receiver","arguments"],h=a?e+"."+r+"({1})":"({1})."+r+"({2})";n.kind==="property"&&(u=["receiver"],h="({1})."+r),t==="ruby"&&a&&(h=e+'.public_send("'+r+'"{1})',u=[", argument(s)"]),t==="ruby"&&!/^[a-z_]\w*[!?=]?$/i.test(r)&&(h='({1}).public_send("'+r+'"{2})',u=["receiver",", argument(s)"]),o(s(e,r,h,u,n.description||n.signature||""))}let g={javascript:v,rust:j,cpp:x,python:A}[t]||{};for(let[e,r]of Object.entries(g))for(let n of r)p(e,n.name||n,n);if(t==="javascript"){for(let[e,r]of Object.entries(S))for(let n of r){let a=s(e+" static",n.name,e+"."+n.name+"({1})",["arguments"],n.description);o(a)}for(let e of["String","Array","Number","Map","Set","Object","Date","RegExp","Boolean","BigInt","Symbol","Promise","Function","ArrayBuffer","DataView","Uint8Array"])for(let[r,n]of Object.entries(Object.getOwnPropertyDescriptors(globalThis[e].prototype)))r==="constructor"||i.has(e+" / "+r)||p(e,r,{kind:typeof n.value=="function"?"method":"property"})}for(let e of w[t].docs){let[r,n]=e.name.replace(/\(\)$/,"").split(/[.#]/);n&&!i.has(r+" / "+n)&&p(r,n,e,["elixir","go"].includes(t)||r==="Console")}if(t==="ruby")for(let[e,r]of Object.entries(c)){let[n,a]=e.split("#");a&&p(n,a.replace(/^3D/,"="),r)}for(let e of{go:["fmt","strings","slices","maps","strconv"],elixir:["String","Enum","Map","MapSet","IO"]}[t]||[])for(let r of M(t,"",0,{receiver:e,chain:[],prefix:""}))p(e,r.label,{},!0);for(let[e,r]of Object.entries({java:{String:"substring toUpperCase toLowerCase trim split contains",List:"size get contains indexOf",Set:"size contains",Map:"size get containsKey"},csharp:{String:"Substring ToLower Trim Contains Split",List:"Add Contains IndexOf Clear",HashSet:"Add Contains Remove",Dictionary:"ContainsKey Clear"},crystal:{String:"upcase downcase chars split reverse strip",Array:"size reverse sum first last",Hash:"keys values size"}}[t]||{}))for(let n of r.split(" "))p(e,n);for(let[e,r]of Object.entries(m)){let n=e.replace(/ static$/,"");i.has("Values / "+n)||o(s("Values",n,n,[],"Type or module reference"));for(let[a,u]of Object.entries(r))i.has(e+" / "+a)||(u==="static"?o(s(e,a,n+'.public_send("'+a+'"{1})',[", argument(s)"])):p(n,a,{kind:u}))}return[...i.values()]}function V(t,c){function m(l){let f=l.slots?.[2],p=l.elsePattern&&(Array.isArray(f)?f.length:String(f??"").trim())?l.elsePattern:l.pattern;return p.replace(/\{([1-9])\}/g,(g,e,r)=>{let n=l.slots[Number(e)-1],a=Array.isArray(n)?n.map(m).join(`
`):n&&typeof n=="object"?m(n):n??g,u=p.slice(0,r).split(`
`).at(-1);return/^\s+$/.test(u)?a.replace(/\n/g,`
`+u):a})}let i=t.map(m).join(`
`);if(t.some(l=>l.raw))return i;let o=t.some(l=>l.name==="Function");if(c==="c")return`#include <stdio.h>
#include <stdlib.h>
#include <string.h>
`+(o?i:`int main(void) {
`+y(i)+`
}`);if(c==="rust")return o?i:`fn main() {
`+y(i)+`
}`;if(c==="cpp")return`#include <iostream>
#include <string>
#include <vector>
#include <map>
#include <set>
`+(o?i:`int main() {
`+y(i)+`
}`);if(c==="java")return o?`import java.util.*;
`+i:`import java.util.*;
class Main {
  public static void main(String[] args) {
`+y(y(i))+`
  }
}`;if(c==="csharp")return`using System;
using System.Collections.Generic;
`+i;if(c==="go"){let l=["fmt","strings","maps","slices","strconv"].filter(f=>new RegExp("\\b"+f+"\\.").test(i));return`package main
`+(l.length?"import ("+l.map(f=>'"'+f+'"').join("; ")+`)
`:"")+(o?i:`func main() {
`+y(i)+`
}`)}return c==="ruby"&&/\bSet\b/.test(i)?`require "set"
`+i:i}function y(t){return t.split(`
`).map(c=>"  "+c).join(`
`)}function U(t){return{...t,slots:t.inputs.map(c=>({value:"2",receiver:'"hello"',left:"2",right:"3",name:"result",parameters:"nums",collection:"nums",item:"number",body:[],otherwise:[]})[c]||"")}}export{_ as a,V as b,U as c};
