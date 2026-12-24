import{a as F}from"./route-chunk-B6OK5P7P.js";import{d as M,f as C}from"./route-chunk-UJTOI5N4.js";import{c as W}from"./route-chunk-SIFTVWZD.js";import{c as x}from"./route-chunk-F2IOGGGS.js";import{a as j,b as E,c as I}from"./route-chunk-CJXNSUYR.js";import{a as R}from"./route-chunk-HK3IG34S.js";import{f as $}from"./route-chunk-LE5TSC4N.js";import{a as D}from"./route-chunk-2EDS3P3C.js";import{d as J}from"./route-chunk-VTXNIECG.js";var he=`
class ListNode:
    def __init__(self, val=0, next=None):
        self.val, self.next = val, next
class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val, self.left, self.right = val, left, right

def __cf_node_arg(value, kind):
    if kind not in ('TreeNode', 'ListNode'):
        return value
    if kind == 'ListNode':
        head = None
        for item in reversed(value or []):
            head = ListNode(item, head)
        return head
    values = iter(value or [])
    first = next(values, None)
    if first is None:
        return None
    root = TreeNode(first)
    queue = deque([root])
    while queue:
        parent = queue.popleft()
        for field in ('left', 'right'):
            item = next(values, None)
            if item is not None:
                child = TreeNode(item)
                setattr(parent, field, child)
                queue.append(child)
    return root

def __cf_node_result(root, kind):
    if kind not in ('TreeNode', 'ListNode'):
        return root
    out, seen, queue = [], set(), deque([root])
    while queue:
        node = queue.popleft()
        if node is None:
            if kind == 'TreeNode':
                out.append(None)
            continue
        if id(node) in seen:
            raise ValueError('Returned structure contains a cycle or repeated node')
        seen.add(id(node))
        out.append(node.val)
        queue.extend((node.left,node.right) if kind == 'TreeNode' else (node.next,))
    while out and out[-1] is None:
        out.pop()
    return out
`,be=`
class ListNode
  attr_accessor :val, :next
  def initialize(val=0, tail=nil)
    @val, @next = val, tail
  end
end
class TreeNode
  attr_accessor :val, :left, :right
  def initialize(val=0, left=nil, right=nil)
    @val, @left, @right = val, left, right
  end
end
def __cf_node_arg(values, kind)
  return values unless %w[ListNode TreeNode].include?(kind)
  return Array(values).reverse_each.reduce(nil) { |tail, v| ListNode.new(v,tail) } if kind == 'ListNode'
  return nil if values.nil? || values[0].nil?
  root = TreeNode.new(values[0])
  queue = [root]
  index = 1
  queue.each do |parent|
    [:left=, :right=].each do |field|
      value = values[index]
      index += 1
      unless value.nil?
        child = TreeNode.new(value)
        parent.public_send(field, child)
        queue << child
      end
    end
  end
  root
end
def __cf_node_result(root, kind)
  return root unless %w[ListNode TreeNode].include?(kind)
  out, queue, seen = [], [root], {}
  queue.each do |node|
    if node.nil?
      out << nil if kind == 'TreeNode'
      next
    end
    raise 'Returned structure contains a cycle or repeated node' if seen[node.object_id]
    seen[node.object_id] = true
    out << node.val
    queue.concat(kind == 'TreeNode' ? [node.left, node.right] : [node.next])
  end
  out.pop while !out.empty? && out.last.nil?
  out
end
`;function P(e,t,r,{trace:n=!0,instrument:i=null}={}){if(t=D(e,t),!["ruby","python"].includes(e)||!r?.tests?.length||!Array.isArray(r.params))return null;let u=e==="python",s=u?`from typing import *
from collections import *
`:"",a=n&&i?i(e,t):t,o=r.params.map(b=>b.type),d=r.returns?.type||"",l=b=>b==="TreeNode"||b==="ListNode",c=[...o,d].some(l);if([...o,d].some(b=>/Node|NestedInteger/.test(b)&&!l(b)))return null;let p=r.functionName;if(!/^[a-zA-Z_]\w*$/.test(p))return null;let m=JSON.stringify(r.tests.map(b=>b.args));if(u)return s+(c?he:"")+a+`
import json as __cf_json
__cf_call = getattr(Solution(), `+JSON.stringify(p)+') if "Solution" in globals() else globals()['+JSON.stringify(p)+`]
for __cf_case in __cf_json.loads(`+JSON.stringify(m)+`):
    __cf_args = `+(c?"[__cf_node_arg(v,t) for v,t in zip(__cf_case,"+JSON.stringify(o)+")]":"__cf_case")+`
    print("__CODEFIELD_CASE__" + __cf_json.dumps(`+(c?"__cf_node_result(__cf_call(*__cf_args),"+JSON.stringify(d)+")":"__cf_call(*__cf_args)")+"))";let g="JSON.parse(["+[...new TextEncoder().encode(m)].join(",")+'].pack("C*").force_encoding("UTF-8"))',f="method(:"+p.replace(/[A-Z]/g,b=>"_"+b.toLowerCase())+").call(*__cf_args)";return`require "json"
`+(c?be:"")+a+`
`+g+`.each do |__cf_case|
  __cf_args = __cf_case`+(c?".zip("+JSON.stringify(o)+").map { |v,t| __cf_node_arg(v,t) }":"")+`
  puts "\\n__CODEFIELD_CASE__" + JSON.generate(`+(c?"__cf_node_result("+f+","+JSON.stringify(d)+")":f)+`)
end`}var ye={integer:["int","Int32"],double:["double","Float64"],string:["String","String"],boolean:["boolean","Bool"]};function v(e,t){if(!t)return"";if(t.endsWith("[]")){let r=v(e,t.slice(0,-2));return r&&(e==="java"?r+"[]":"Array("+r+")")}return ye[t]?.[e==="java"?0:1]||""}var k=e=>e.replace(/[A-Z]/g,t=>"_"+t.toLowerCase());function A(e,t){if(!t?.functionName||!/^\w+$/.test(t.functionName)||[...t.params,t.returns].some(n=>!v(e,n.type)))return"";let r=t.params.map(n=>e==="java"?v(e,n.type)+" "+n.name:k(n.name)+" : "+v(e,n.type)).join(", ");return e==="java"?`class Solution {
    public `+v(e,t.returns.type)+" "+t.functionName+"("+r+`) {
        throw new UnsupportedOperationException();
    }
}`:"def "+k(t.functionName)+"("+r+") : "+v(e,t.returns.type)+`
  raise "Implement solution"
end`}function Z(e,t,r){if(t.endsWith("[]")&&Array.isArray(r)){let n=t.slice(0,-2),i=r.map(u=>Z(e,n,u)).join(",");return e==="java"?"new "+v(e,t)+"{"+i+"}":"["+i+"] of "+v(e,n)}if(t==="string"&&typeof r=="string"){let n=[...new TextEncoder().encode(r)];return e==="java"?"new String(new byte[]{"+n.map(i=>"(byte)"+i).join(",")+"},java.nio.charset.StandardCharsets.UTF_8)":"String.new(Bytes["+n.map(i=>i+"_u8").join(",")+"])"}if(t==="boolean"&&typeof r=="boolean"||t==="integer"&&Number.isInteger(r)||t==="double"&&Number.isFinite(r))return String(r);throw Error("Unsupported value")}function V(e,t,r,n){if(!A(e,r)||!r.tests?.length)return null;let i=e==="java",u=i?r.functionName:k(r.functionName);if(!new RegExp("\\b"+u+"\\b").test(t))return null;let s=t;n&&!/\/\*|"""|<<-/.test(s)&&(s=s.split(`
`).map((l,c)=>i?l.replace(/^(\s*(?:int|double|boolean) (\w+) = )([^;{}"']+);$/,(p,m,h,g)=>m+'CfTrace.value("L'+(c+1)+" "+h+'",'+g+");"):l.replace(/^(\s*)(\w+) = ([^;{}"'#]+)$/,(p,m,h,g)=>m+h+" = ("+g+').tap { |cf_v| cf_step("L'+(c+1)+" "+h+'",cf_v) }')).join(`
`));let a=[];try{for(let l of r.tests){let c=r.params.map((p,m)=>Z(e,p.type,l.args[m])).join(",");a.push(i?'System.out.println("__CODEFIELD_CASE__"+CfTrace.json(new Solution().'+u+"("+c+")));":'puts "__CODEFIELD_CASE__" + '+u+"("+c+").to_json")}}catch{return null}if(!i)return`require "json"
module CfCounter
 class_property count = 0
end
def cf_step(label,value)
 if CfCounter.count < 120
  puts "[step] #{label} = #{value}"
  CfCounter.count += 1
 end
end
`+s+`
`+a.join(`
`);let o=(s.match(/^\s*import [^;]+;/gm)||[]).join(`
`);return s=s.replace(/^\s*import [^;]+;/gm,"").replace(/public\s+class\s+Solution\b/,"class Solution"),`import java.util.*;
`+o+`
class Main {public static void main(String[] args){`+a.join(`
`)+`}}
`+s+`
`+'class CfTrace {static int count;static <T>T value(String name,T v){if(count++<120)System.out.println("[step] "+name+" = "+v);return v;} static String json(Object v){if(v==null)return "null";if(v.getClass().isArray()){StringJoiner s=new StringJoiner(",","[","]");for(int i=0;i<java.lang.reflect.Array.getLength(v);i++)s.add(json(java.lang.reflect.Array.get(v,i)));return s.toString();}if(v instanceof String s){StringBuilder b=new StringBuilder().append((char)34);for(char c:s.toCharArray()){if(c<32)b.append(String.format("\\\\u%04x",(int)c));else{if(c==34||c==92)b.append((char)92);b.append(c);}}return b.append((char)34).toString();}return v.toString();}}'}var O={integer:"int",boolean:"bool",double:"double",string:"char *"},B=`#include <stdio.h>
#include <stdbool.h>
#include <string.h>
#include <stdlib.h>
#include <math.h>
`;function y(e){let t=e?.endsWith("[]"),r=t?e.slice(0,-2):e;return Object.hasOwn(O,r)?{base:r,array:t,type:O[r]+(t?" *":"")}:null}function G(e){if(!Array.isArray(e?.params)||!y(e.returns?.type))return"";let t=/^[A-Za-z_]\w*$/;if(!t.test(e.functionName)||e.params.some(n=>!t.test(n.name)||!y(n.type)))return"";let r=e.params.flatMap(n=>y(n.type).array?[y(n.type).type+" "+n.name,"int "+n.name+"Size"]:[y(n.type).type+" "+n.name]);return y(e.returns.type).array&&r.push("int *returnSize"),y(e.returns.type).type+" "+e.functionName+"("+(r.join(", ")||"void")+")"}function K(e){let t=G(e);return t?B+`
`+t+` {
    `+(y(e.returns.type).array?`*returnSize = 0;
    `:"")+`return 0;
}`:""}function ve(e,t){return e==="integer"&&Number.isInteger(t)&&t>=-2147483648&&t<=2147483647||e==="double"&&Number.isFinite(t)||e==="boolean"&&typeof t=="boolean"?String(t):e==="string"&&typeof t=="string"&&!t.includes("\0")?'"'+Array.from(new TextEncoder().encode(t),r=>"\\"+r.toString(8).padStart(3,"0")).join("")+'"':null}var _e=String.raw`static void cf_string(const char *s) {
    if (!s) { fputs("null", stdout); return; }
    putchar('"');
    for (const unsigned char *p=(const unsigned char *)s; *p; ++p) {
        if (*p < 32) printf("\\u%04x", (unsigned)*p);
        else { if (*p=='"' || *p=='\\') putchar('\\'); putchar(*p); }
    }
    putchar('"');
}`;function U(e,t){return e==="string"?"cf_string("+t+");":e==="boolean"?"fputs("+t+' ? "true" : "false",stdout);':'printf("'+(e==="double"?"%.17g":"%d")+'",'+t+");"}function H(e,t,r=!1){if(!G(t)||!t.tests?.length||!new RegExp("\\b"+t.functionName+"\\s*\\(").test(e))return null;let n=y(t.returns.type),i=[];for(let s of t.tests){if(s.args?.length!==t.params.length)return null;let a=[],o=[];for(let[d,l]of t.params.entries()){let{base:c,array:p}=y(l.type),m="arg"+d,h=s.args[d];if(p&&!Array.isArray(h))return null;let g=(p?h:[h]).map(f=>ve(c,f));if(g.includes(null))return null;c==="string"&&(g.forEach((f,b)=>a.push("char "+m+"s"+b+"[] = "+f+";")),g.forEach((f,b)=>g[b]=m+"s"+b)),a.push(O[c]+" "+m+(p?"[] = {"+(g.join(",")||"0")+"}":" = "+g[0])+";"),o.push(m),p&&o.push(String(g.length))}n.array&&(a.push("int size=0;"),o.push("&size")),a.push(n.type+" result="+t.functionName+"("+o.join(",")+");",'puts("");','fputs("__CODEFIELD_CASE__",stdout);'),n.array?a.push("if(size<0 || (size && !result))return 1;","putchar(91); for(int j=0;j<size;++j){if(j)putchar(44);"+U(n.base,"result[j]")+"} putchar(93);"):a.push(U(n.base,"result")),i.push(`{
`+a.join(`
`)+`
puts("");
}`)}let u=r?F(e):e;return B+u+`
`+(n.base==="string"?_e:"")+`
int main(void){
`+i.join(`
`)+`
}
`}function we(e){return e.includes("`")||e.includes("/*")||e.includes("codefieldObserve")?e:`import codefieldObserveAtomic "sync/atomic"
`+e.split(`
`).map((r,n)=>{let i=/^(\s*)([a-zA-Z_]\w*)\s*:=\s*([\w.\s+*/%<>=!&|()\[\]-]+)$/.exec(r);return!i||i[2]==="_"||!/[\w)\]]$/.test(i[3].trim())||i[3].includes("//")?r:r+`
`+i[1]+"codefieldObserve("+JSON.stringify("L"+(n+1)+" "+i[2])+", "+i[2]+")"}).join(`
`)+`
var codefieldObserveCount int64
func codefieldObserve(label string, value any) {
    if codefieldObserveAtomic.AddInt64(&codefieldObserveCount,1) > 120 { return }
    switch v := value.(type) {
    case int, float64, bool, string:
        fmt.Printf("[step] %s = %v\\n", label, v)
    default:
        fmt.Printf("[step] %s (%T)\\n", label, value)
    }
}`}function Q(e,t,r=!1){let n=u=>u?.endsWith("[]")?"[]"+n(u.slice(0,-2)):{integer:"int",double:"float64",boolean:"bool",string:"string"}[u]||"";if(!/^[A-Za-z_]\w*$/.test(t?.functionName||"")||!t.tests?.length||t.params.some(u=>!n(u.type))||!n(t.returns?.type)||/\b(?:package|import)\b/.test(e))return null;let i=t.tests.map(u=>{if(u.args.length!==t.params.length)throw Error("Example argument count does not match the signature.");return`{
${t.params.map((a,o)=>`var arg${o} ${n(a.type)}; if err := json.Unmarshal([]byte(${JSON.stringify(JSON.stringify(u.args[o]))}), &arg${o}); err != nil { panic(err) }`).join(`
`)}
value := ${t.functionName}(${t.params.map((a,o)=>"arg"+o).join(", ")})
encoded, err := json.Marshal(value); if err != nil { panic(err) }; fmt.Println("__CODEFIELD_CASE__"+string(encoded))
}`});return`package main
import ("encoding/json"; "fmt")
`+(r?we(e):e)+`
func main(){
`+i.join(`
`)+`
}`}function Y(e){if(Array.isArray(e))return"["+e.map(Y).join(", ")+"]";if(typeof e=="string")return"<<"+Array.from(new TextEncoder().encode(e)).join(", ")+">>";if(typeof e=="boolean"||Number.isFinite(e))return String(e);throw Error("Unsupported Elixir example input")}function X(e,t){if(!/^[a-zA-Z_]\w*$/.test(t?.functionName||"")||!t.tests?.length||[...t.params||[],t.returns].some(i=>!i||!/^(integer|string|double|boolean)(\[\])*$/.test(i.type)))return null;let r=t.functionName.replace(/[A-Z]/g,i=>"_"+i.toLowerCase()),n=`defmodule CodefieldJSON do
  def encode(v) when is_list(v), do: "[" <> Enum.map_join(v, ",", &encode/1) <> "]"
  def encode(v) when is_binary(v) do
    escaped = for <<c::utf8 <- v>>, into: "", do: escape(c)
    <<34>> <> escaped <> <<34>>
  end
  def encode(nil), do: "null"
  def encode(v) when is_number(v) or is_boolean(v), do: to_string(v)
  defp escape(c) when c in [34, 92], do: <<92, c>>
  defp escape(c) when c < 32, do: <<92, 117>> <> String.pad_leading(Integer.to_string(c, 16), 4, "0")
  defp escape(c), do: <<c::utf8>>
end`;try{let i=t.tests.map(u=>'IO.puts("__CODEFIELD_CASE__" <> CodefieldJSON.encode(Solution.'+r+"("+u.args.map(Y).join(", ")+")))");return[e,n,...i].join(`
`)}catch{return null}}var ee={rust:{integer:"i32",boolean:"bool",string:"String",double:"f64"},cpp:{integer:"int",boolean:"bool",string:"std::string",double:"double"},csharp:{integer:"int",boolean:"bool",string:"string",double:"double"}};function te(e,t){if(t.endsWith("[]")){let r=te(e,t.slice(0,-2));return e==="rust"?"Vec<"+r+">":e==="cpp"?"std::vector<"+r+">":r+"[]"}return ee[e][t]}function re(e,t,r){if(t.endsWith("[]")&&Array.isArray(r)){let n=r.map(i=>re(e,t.slice(0,-2),i)).join(",");return e==="rust"?"vec!["+n+"]":(e==="cpp"?"":"new ")+te(e,t)+"{"+n+"}"}if(t==="boolean"&&typeof r=="boolean"||t==="integer"&&Number.isInteger(r)&&Math.abs(r)<=2147483647)return String(r);if(t==="double"&&Number.isFinite(r))return Number.isInteger(r)?r+".0":String(r);if(t==="string"&&typeof r=="string"){let n=[...new TextEncoder().encode(r)].join(",");return e==="rust"?"String::from_utf8(vec!["+n+"]).unwrap()":e==="csharp"?"System.Text.Encoding.UTF8.GetString(new byte[]{"+n+"})":'std::string("'+[...new TextEncoder().encode(r)].map(u=>"\\"+u.toString(8).padStart(3,"0")).join("")+'",'+new TextEncoder().encode(r).length+")"}throw new TypeError("Unsupported example value")}var xe=["#include <bits/stdc++.h>","using namespace std;","template<class T> void cf_emit(const T& v){std::cout<<std::boolalpha<<std::setprecision(17)<<v;}",'void cf_emit(const string& s){cout<<char(34);for(unsigned char c:s){if(c<32) cout<<"\\\\u00"<<hex<<setw(2)<<setfill(char(48))<<int(c)<<dec;else {if(c==34 || c==92)cout<<char(92);cout<<c;}}cout<<char(34);}','template<class T> void cf_emit(const vector<T>& a){cout<<"[";bool first=true;for(const T& x:a){if(!first)cout<<",";cf_emit(x);first=false;}cout<<"]";}'].join(`
`),Se=["struct Solution;","trait CfJson {fn cf_json(&self)->String;}","macro_rules! cf_scalar {($t:ty)=>{impl CfJson for $t {fn cf_json(&self)->String {self.to_string()}}};}","cf_scalar!(i32); cf_scalar!(bool); cf_scalar!(f64);",`impl CfJson for String {fn cf_json(&self)->String {let mut s=String::from("\\""); for c in self.chars(){match c {'"'|'\\\\'=>{s.push('\\\\');s.push(c)}, c if (c as u32)<32=>s.push_str(&format!("\\\\u{:04x}",c as u32)), _=>s.push(c)}} s.push('"');s}}`,'impl<T:CfJson> CfJson for Vec<T>{fn cf_json(&self)->String {format!("[{}]",self.iter().map(|x|x.cf_json()).collect::<Vec<_>>().join(","))}}'].join(`
`);function Ne(e,t){if(/\/\*|\\\r?\n|R"|@"|"""|r#*"/.test(t))return t;let r=e==="rust"?/^(\s*let\s+(?:mut\s+)?)(\w+)(\s*(?::\s*(?:i32|usize|bool|f64))?\s*=\s*)([^;{}"']+);(\s*)$/:/^(\s*(?:int|double|bool)\s+)(\w+)(\s*=\s*)([^;{}"']+);(\s*)$/;return t.split(`
`).map((n,i)=>n.replace(r,(u,s,a,o,d,l)=>{let c="L"+(i+1)+" "+a;if(e==="rust"){let p=o.includes(":")||/^-?\d+(?:i32|usize)?$|^(true|false)$/.test(d.trim())?' = {}", cf_value':'"';return s+a+o+"{ let cf_value = "+d+'; if cf_tick() { println!("[step] '+c+p+"); } cf_value };"+l}return e==="csharp"?s+a+o+'CfTrace.Value("'+c+'", '+d+");"+l:s+a+o+'cf_value("'+c+'", ('+d+"));"+l})).join(`
`)}function ne(e,t,r,n=!1){if(e==="c")return H(t,r,n);if(e==="go")return Q(t,r,n);if(e==="elixir")return X(t,r);if(e==="java"||e==="crystal")return V(e,t,r,n);if(!Object.hasOwn(ee,e)||!/^[A-Za-z_]\w*$/.test(r?.functionName||"")||!r.tests?.length)return null;let i=r.params||[];if([...i,r.returns].some(d=>!d||!/^(integer|string|double|boolean)(\[\])*$/.test(d.type)))return null;let u=r.functionName,s=e==="rust"?u.replace(/[A-Z]/g,d=>"_"+d.toLowerCase()):e==="csharp"?u[0].toUpperCase()+u.slice(1):u;if(!new RegExp("\\b"+s+"\\s*\\(").test(t))return null;let a=[];for(let d of r.tests){if(d.args?.length!==i.length)return null;let l;try{l=i.map((g,f)=>re(e,g.type,d.args[f]))}catch{return null}let c=l.map((g,f)=>(e==="rust"?"let ":e==="cpp"?"auto ":"var ")+"arg"+f+" = "+g+";").join(`
`),p=i.map((g,f)=>"arg"+f).join(","),m=(e==="rust"?"Solution::":e==="cpp"?"Solution().":"new Solution().")+s+"("+p+")",h=e==="rust"?"let result="+m+'; println!("__CODEFIELD_CASE__{}",result.cf_json());':e==="cpp"?"auto result="+m+'; cout<<"__CODEFIELD_CASE__"; cf_emit(result);cout<<endl;':"var result="+m+';System.Console.WriteLine("__CODEFIELD_CASE__"+CfOutput.Json(result));';a.push(`{
`+c+`
`+h+`
}`)}let o=n?Ne(e,t):t;return e==="cpp"?xe+`
static int cf_count=0; template<class T> T cf_value(const char* label,T v){if(cf_count++<120)cout<<"[step] "<<label<<" = "<<v<<endl;return v;}
`+o+`
int main(){`+a.join(`
`)+"}":e==="rust"?Se+`
fn cf_tick()->bool{use std::sync::atomic::{AtomicUsize,Ordering}; static N:AtomicUsize=AtomicUsize::new(0); N.fetch_add(1,Ordering::Relaxed)<120}
`+o+`
fn main(){`+a.join(`
`)+"}":`using System;
using System.Collections.Generic;
using System.Linq;
`+o+`
static class CfTrace {static int count;public static T Value<T>(string label,T value){if(count++<120)Console.WriteLine("[step] "+label+" = "+value);return value;}}
static class CfOutput {public static string Json(object v){if(v is string s)return ((char)34)+System.Text.Json.JsonEncodedText.Encode(s).ToString()+((char)34);if(v is System.Collections.IEnumerable seq)return "["+string.Join(",",seq.Cast<object>().Select(Json))+"]";if(v is bool b)return b?"true":"false";return System.Convert.ToString(v,System.Globalization.CultureInfo.InvariantCulture);}}
class CfProgram {static void Main(){`+a.join(`
`)+"}}"}function Xe(e,t,r,n=!1){let i=(e.output||"").split(/\r?\n/),u=i.findIndex(o=>o.startsWith("__CODEFIELD_CASE__")),s=e.ok?"Example ran":"Execution failed",a="";if(u>=0)try{let o=JSON.parse(i[u].slice(18)),d=t.known===!1?null:x(o,t.expected,r,n);s=d===null?"Self-check":d?"Example passes \u2713":"Example does not pass",a="Returned  "+JSON.stringify(o)+(d===null?"":`
Expected  `+JSON.stringify(t.expected)),i.splice(u,1)}catch{s="Could not read the returned value"}return{verdict:s,text:["Input  "+JSON.stringify(t.args),i.join(`
`).trim(),a,e.error].filter(Boolean).join(`

`).slice(0,16e3)}}function et(e,t,r,n=!1){let i=(e.output||"").split(/\r?\n/),u=[],s=[];for(let c of i){if(!c.startsWith("__CODEFIELD_CASE__")){c&&s.push(c);continue}let p=t[u.length];if(p)try{let m=JSON.parse(c.slice(18)),h=p.known===!1?null:x(m,p.expected,r,n);u.push({actual:m,passed:h,expected:p.expected,input:p.args})}catch{return{verdict:"Could not read example output",text:s.join(`
`)}}}let a=u.filter(c=>c.passed!==null),o=a.filter(c=>c.passed).length,d=e.ok?`${o}/${a.length} known examples pass${u.length<t.length?" \xB7 incomplete":""}`:"Execution failed",l=u.map((c,p)=>`Example ${p+1} \xB7 ${c.passed===null?"self-check":c.passed?"passes":"needs work"}
Input ${JSON.stringify(c.input)}
Returned ${JSON.stringify(c.actual)}${c.passed===null?"":`
Expected `+JSON.stringify(c.expected)}`).join(`

`);return{verdict:d,text:[l,s.join(`
`),e.error].filter(Boolean).join(`

`).slice(0,24e3),results:u}}function je(e,t,r,n=!1){return["rust","c","cpp","csharp","java","crystal","go","elixir"].includes(e)?ne(e,t,r,n):P(e,t,r,{trace:!1})}function Ee(e,t){if(!e||!t)return 0;let r=e.indexOf(t);if(r>=0)return e.slice(0,r).split(`
`).length-1;let n=t.split(`
`),i=/^\s*(?:import|from|#include|using|package|require|use)\b/;for(let u=n.length-1;u>=0;u-=1){let s=n[u].trim();if(s.length<12||i.test(s))continue;let a=e.indexOf(s);if(a<0||e.indexOf(s,a+s.length)>=0)continue;let o=e.slice(0,a).split(`
`).length-1;return Math.max(0,o-u)}return 0}function Ce(e,t,r,n=!1){let i=je(e,t,r,n);return i?{source:i,lineOffset:Ee(i,t)}:null}function T(e){return e?.officialRaw?{officialRaw:e.officialRaw,officialMapped:e.officialMapped,official:e.official}:{}}async function tt(e,t,r,{signal:n}={}){let i=Ce(e,t,r);if(!i)return null;let u=await $(e,i.source,{signal:n}),s=J(u,i.lineOffset,e);if(!s.ok)return{error:s.error||s.stderr||"Execution failed.",output:s.output||"",stderr:s.stderr||"",phase:s.phase||"",diagnostics:s.diagnostics,errorInfo:s.errorInfo,...T(s),results:[]};let a=(s.output||"").split(/\r?\n/).filter(o=>o.startsWith("__CODEFIELD_CASE__"));if(a.length!==r.tests.length)return{error:"The program did not return all example results.",output:(s.output||"").split(/\r?\n/).filter(o=>!o.startsWith("__CODEFIELD_CASE__")).join(`
`),stderr:s.stderr||"",phase:s.phase||"",diagnostics:s.diagnostics,errorInfo:s.errorInfo,...T(s),results:[]};try{return{output:(s.output||"").split(/\r?\n/).filter(o=>!o.startsWith("__CODEFIELD_CASE__")).join(`
`),stderr:s.stderr||"",phase:s.phase||"",diagnostics:s.diagnostics,errorInfo:s.errorInfo,...T(s),results:a.map((o,d)=>{let l=JSON.parse(o.slice(18)),c=r.tests[d];return{index:d,input:JSON.stringify(c.args),actual:l,expected:c.expected,passed:c.known===!1?null:x(l,c.expected,r.returns?.type,r.unordered===!0)}})}}catch(o){return{error:"Could not read example results: "+o.message,output:s.output||"",stderr:s.stderr||"",diagnostics:s.diagnostics,errorInfo:s.errorInfo,results:[]}}}function S(e){let t=e.params||[],r={javascript:e.starter||"",ruby:"",python:"",python3:"",rust:"",c:"",cpp:"",csharp:"",java:"",crystal:"",go:"",elixir:"",...e.snippets||{}};return{id:String(e.number),number:e.number,title:e.title,slug:e.id,difficulty:e.difficulty,paidOnly:!1,content:`<p>${e.statement}</p>`,examples:e.examples||[],hints:e.hints||[],tags:(e.tags||[]).map(n=>({name:n,slug:n.toLowerCase().replace(/\s+/g,"-")})),snippets:r,meta:JSON.stringify({name:e.functionName,params:t,return:e.returns}),exampleTestcases:"",tests:e.tests,functionName:e.functionName,params:t,returns:e.returns,starter:e.starter,solution:e.solution,solutions:e.solutions||{},language:e.language,categoryTitle:"Codefield practice",url:e.url,source:"seed"}}var se=new WeakMap,ie=j(128),oe=new WeakMap;function ae(e){let t=e&&typeof e=="object"?e:{},r=Array.isArray(t.tags)?t.tags:[],n=[],i=[],u=new Set;for(let s of r){if(!s)continue;let a=String(s.slug||"").toLowerCase(),o=E(s.name||"");a&&(n.push(a),u.add(a)),o&&(i.push(o),u.add(o))}return{title:t.title,difficulty:t.difficulty,slug:t.slug,id:t.id,tags:r,tagsLength:r.length,idValue:t.id,slugKey:String(t.slug||""),titleKey:E(t.title||""),difficultyKey:String(t.difficulty||"").toLowerCase(),tagSet:u,tagText:n.length||i.length?[...n,...i].join(`
`):""}}function ke(e){if(!e||typeof e!="object")return ae(e);let t=se.get(e);if(t&&t.title===e.title&&t.difficulty===e.difficulty&&t.slug===e.slug&&t.id===e.id&&t.tags===e.tags&&t.tagsLength===(Array.isArray(e.tags)?e.tags.length:0))return t;let r=ae(e);return se.set(e,r),r}function Ae(e){if(!e||typeof e!="object")return null;let t=oe.get(e);return t||(t=j(16),oe.set(e,t)),t}function w(e,{query:t="",difficulty:r="",tag:n="",skip:i=0,limit:u=60}){let s=String(t??""),a=ie.get(s);a===void 0&&(a=ie.set(s,I(s)));let o=String(n||"").trim().toLowerCase(),d=String(r??"").toLowerCase(),l=`${a}\0${d}\0${o}`,c=Ae(e),p=e.length,m=e[0],h=e[p-1],g=c?.get(l),f;g&&g.length===p&&g.first===m&&g.last===h?f=g.matches:(f=e.filter(pe=>{let _=ke(pe),fe=!d||_.difficultyKey===d,me=!o||_.tagSet.has(o),ge=!a||_.idValue===a||_.slugKey.includes(a)||_.titleKey.includes(a)||_.tagText.includes(a);return fe&&me&&ge}),c?.set(l,{length:p,first:m,last:h,matches:f}));let b=Number(i);return{total:f.length,questions:f.slice(b,b+Number(u)),source:"snapshot"}}var ue=[{id:"two-sum",number:1,title:"Two Sum",difficulty:"Easy",tags:["Array","Hash Table"],url:"https://leetcode.com/problems/two-sum/",statement:"Given an array of integers nums and an integer target, return the indices of the two numbers that add up to target. Each input has exactly one valid pair, you may not use the same element twice, and the pair should be returned in increasing index order.",examples:[{input:"nums = [2,7,11,15], target = 9",output:"[0,1]"},{input:"nums = [3,2,4], target = 6",output:"[1,2]"}],functionName:"twoSum",params:[{name:"nums",type:"integer[]"},{name:"target",type:"integer"}],returns:{type:"integer[]"},starter:`var twoSum = function(nums, target) {
  // Return the two indices.
};`,tests:[{args:[[2,7,11,15],9],expected:[0,1]},{args:[[3,2,4],6],expected:[1,2]},{args:[[3,3],6],expected:[0,1]},{args:[[-1,-2,-3,-4],-6],expected:[1,3]},{args:[[0,4,3,0],0],expected:[0,3]}],hints:["Checking every pair works but costs O(n^2). Can you answer in one pass by remembering what you have already seen?","For each number, the value you still need is target - nums[i]. A hash map can tell you whether that value appeared earlier.","Store each value with its index as you scan, and look up the needed value before inserting the current one so a single element is never reused."],solution:`var twoSum = function(nums, target) {
  const seen = new Map();
  for (let i = 0; i < nums.length; i++) {
    const need = target - nums[i];
    if (seen.has(need)) return [seen.get(need), i];
    seen.set(nums[i], i);
  }
  return [];
};`},{id:"valid-parentheses",number:20,title:"Valid Parentheses",difficulty:"Easy",tags:["Stack","String"],url:"https://leetcode.com/problems/valid-parentheses/",statement:"Given a string s made up of round (), curly {} and square [] brackets, determine whether the brackets are valid. Brackets are valid when every opening bracket is closed by the same type, closing brackets appear in the correct order, and nothing is left open.",examples:[{input:'s = "()"',output:"true"},{input:'s = "()[]{}"',output:"true"}],functionName:"isValid",params:[{name:"s",type:"string"}],returns:{type:"boolean"},starter:`var isValid = function(s) {
  // Return true when every bracket is closed in order.
};`,tests:[{args:["()"],expected:!0},{args:["()[]{}"],expected:!0},{args:["(]"],expected:!1},{args:["([)]"],expected:!1},{args:["]"],expected:!1}],hints:["You need to remember opening brackets that are still waiting for a closer.","A stack fits: push every opening bracket and pop when a closing bracket appears.","The popped bracket must match the closer, and the stack must be empty once the string ends."],solution:`var isValid = function(s) {
  const pairs = { ')': '(', ']': '[', '}': '{' };
  const stack = [];
  for (const ch of s) {
    if (ch === '(' || ch === '[' || ch === '{') {
      stack.push(ch);
    } else if (stack.pop() !== pairs[ch]) {
      return false;
    }
  }
  return stack.length === 0;
};`},{id:"contains-duplicate",number:217,title:"Contains Duplicate",difficulty:"Easy",tags:["Array","Hash Table"],url:"https://leetcode.com/problems/contains-duplicate/",statement:"Given an array of integers nums, return true if any value appears at least twice and false if every element is distinct. An empty array has no duplicates.",examples:[{input:"nums = [1,2,3,1]",output:"true"},{input:"nums = [1,2,3,4]",output:"false"}],functionName:"containsDuplicate",params:[{name:"nums",type:"integer[]"}],returns:{type:"boolean"},starter:`var containsDuplicate = function(nums) {
  // Return true if a value repeats.
};`,tests:[{args:[[1,2,3,1]],expected:!0},{args:[[1,2,3,4]],expected:!1},{args:[[1,1,1,3,3,4,3,2,4,2]],expected:!0},{args:[[]],expected:!1},{args:[[-1,-2,-3,-1]],expected:!0}],hints:["Sorting first would put equal values next to each other. What does that cost?","A set of values seen so far answers the question in a single pass.","Return true as soon as a value is already in the set, and false after the loop ends."],solution:`var containsDuplicate = function(nums) {
  const seen = new Set();
  for (const num of nums) {
    if (seen.has(num)) return true;
    seen.add(num);
  }
  return false;
};`},{id:"best-time-to-buy-and-sell-stock",number:121,title:"Best Time to Buy and Sell Stock",difficulty:"Easy",tags:["Array","Greedy"],url:"https://leetcode.com/problems/best-time-to-buy-and-sell-stock/",statement:"You are given an array prices where prices[i] is the price of a stock on day i. Choose one day to buy and a later day to sell. Return the maximum profit you can make, or 0 when no profitable trade is possible.",examples:[{input:"prices = [7,1,5,3,6,4]",output:"5",note:"Buy at price 1 and sell at price 6."},{input:"prices = [7,6,4,3,1]",output:"0",note:"Prices only fall, so no profit is possible."}],functionName:"maxProfit",params:[{name:"prices",type:"integer[]"}],returns:{type:"integer"},starter:`var maxProfit = function(prices) {
  // Return the best profit from one buy and one later sell.
};`,tests:[{args:[[7,1,5,3,6,4]],expected:5},{args:[[7,6,4,3,1]],expected:0},{args:[[2,4,1]],expected:2},{args:[[1]],expected:0},{args:[[2,1,2,1,0,1,2]],expected:2}],hints:["Scan the days left to right and track the lowest price seen so far.","On each day the best sale today is today's price minus that running minimum.","Keep a running minimum and a running best profit, and return 0 if prices never rise."],solution:`var maxProfit = function(prices) {
  let lowest = Infinity;
  let best = 0;
  for (const price of prices) {
    if (price < lowest) {
      lowest = price;
    } else if (price - lowest > best) {
      best = price - lowest;
    }
  }
  return best;
};`},{id:"valid-anagram",number:242,title:"Valid Anagram",difficulty:"Easy",tags:["String","Hash Table"],url:"https://leetcode.com/problems/valid-anagram/",statement:"Given two strings s and t, return true if t is an anagram of s, meaning t uses exactly the same characters the same number of times, and false otherwise.",examples:[{input:'s = "anagram", t = "nagaram"',output:"true"},{input:'s = "rat", t = "car"',output:"false"}],functionName:"isAnagram",params:[{name:"s",type:"string"},{name:"t",type:"string"}],returns:{type:"boolean"},starter:`var isAnagram = function(s, t) {
  // Return true when both strings use the same letters.
};`,tests:[{args:["anagram","nagaram"],expected:!0},{args:["rat","car"],expected:!1},{args:["a","a"],expected:!0},{args:["ab","a"],expected:!1},{args:["",""],expected:!0}],hints:["If the two strings have different lengths, they cannot be anagrams.","Count how many times each character appears in the first string.","Walk the second string and decrement those counts; a missing or exhausted count means false."],solution:`var isAnagram = function(s, t) {
  if (s.length !== t.length) return false;
  const counts = new Map();
  for (const ch of s) {
    counts.set(ch, (counts.get(ch) || 0) + 1);
  }
  for (const ch of t) {
    const left = counts.get(ch) || 0;
    if (left === 0) return false;
    counts.set(ch, left - 1);
  }
  return true;
};`},{id:"maximum-subarray",number:53,title:"Maximum Subarray",difficulty:"Medium",tags:["Array","Dynamic Programming"],url:"https://leetcode.com/problems/maximum-subarray/",statement:"Given an integer array nums, find the contiguous subarray with the largest sum and return that sum. The subarray must contain at least one element, and nums may contain negative numbers.",examples:[{input:"nums = [-2,1,-3,4,-1,2,1,-5,4]",output:"6",note:"The subarray [4,-1,2,1] sums to 6."},{input:"nums = [1]",output:"1"}],functionName:"maxSubArray",params:[{name:"nums",type:"integer[]"}],returns:{type:"integer"},starter:`var maxSubArray = function(nums) {
  // Return the largest sum of a contiguous subarray.
};`,tests:[{args:[[-2,1,-3,4,-1,2,1,-5,4]],expected:6},{args:[[1]],expected:1},{args:[[5,4,-1,7,8]],expected:23},{args:[[-3,-1,-2]],expected:-1},{args:[[2,-1,2]],expected:3}],hints:["Think about the best subarray ending at each position instead of every possible start and end.","At index i the best sum ending there is either nums[i] alone or the previous best ending sum plus nums[i].","Track the largest value seen across all positions, and initialise from the first element because all values may be negative."],solution:`var maxSubArray = function(nums) {
  let best = nums[0];
  let current = nums[0];
  for (let i = 1; i < nums.length; i++) {
    current = Math.max(nums[i], current + nums[i]);
    best = Math.max(best, current);
  }
  return best;
};`},{id:"climbing-stairs",number:70,title:"Climbing Stairs",difficulty:"Easy",tags:["Math","Dynamic Programming"],url:"https://leetcode.com/problems/climbing-stairs/",statement:"You are climbing a staircase with n steps. Each move you climb either 1 or 2 steps. Return the number of distinct ways to reach the top.",examples:[{input:"n = 2",output:"2",note:"1+1 or a single 2-step move."},{input:"n = 3",output:"3"}],functionName:"climbStairs",params:[{name:"n",type:"integer"}],returns:{type:"integer"},starter:`var climbStairs = function(n) {
  // Return the number of distinct ways to reach step n.
};`,tests:[{args:[2],expected:2},{args:[3],expected:3},{args:[1],expected:1},{args:[5],expected:8},{args:[10],expected:89}],hints:["Start with the smallest cases: one step has one way, two steps have two ways.","To reach step n you arrive from step n-1 or step n-2, so the counts add together.","Only the last two counts matter, so keep two variables and loop upward instead of storing every value."],solution:`var climbStairs = function(n) {
  let previous = 1;
  let current = 1;
  for (let step = 2; step <= n; step++) {
    const next = previous + current;
    previous = current;
    current = next;
  }
  return current;
};`},{id:"binary-search",number:704,title:"Binary Search",difficulty:"Easy",tags:["Array","Binary Search"],url:"https://leetcode.com/problems/binary-search/",statement:"Given an array of integers nums sorted in ascending order and an integer target, return the index of target if it exists, otherwise return -1. Aim for O(log n) time.",examples:[{input:"nums = [-1,0,3,5,9,12], target = 9",output:"4"},{input:"nums = [-1,0,3,5,9,12], target = 2",output:"-1"}],functionName:"search",params:[{name:"nums",type:"integer[]"},{name:"target",type:"integer"}],returns:{type:"integer"},starter:`var search = function(nums, target) {
  // Return the index of target, or -1.
};`,tests:[{args:[[-1,0,3,5,9,12],9],expected:4},{args:[[-1,0,3,5,9,12],2],expected:-1},{args:[[5],5],expected:0},{args:[[5],-5],expected:-1},{args:[[1,3,5,7,9,11],11],expected:5}],hints:["Keep low and high indices that bound the part of the array still worth searching.","Compare the middle element with the target and throw away the half that cannot contain it.","Continue while low is not past high, and return -1 once the range is empty."],solution:`var search = function(nums, target) {
  let low = 0;
  let high = nums.length - 1;
  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    if (nums[mid] === target) return mid;
    if (nums[mid] < target) {
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }
  return -1;
};`},{id:"move-zeroes",number:283,title:"Move Zeroes",difficulty:"Easy",tags:["Array","Two Pointers"],url:"https://leetcode.com/problems/move-zeroes/",statement:"Given an integer array nums, move all zeroes to the end while keeping the relative order of the non-zero elements. Modify nums in place and return it; the tests compare the returned array.",examples:[{input:"nums = [0,1,0,3,12]",output:"[1,3,12,0,0]"},{input:"nums = [0]",output:"[0]"}],functionName:"moveZeroes",params:[{name:"nums",type:"integer[]"}],returns:{type:"integer[]"},starter:`var moveZeroes = function(nums) {
  // Move the zeroes to the end and return nums.
};`,tests:[{args:[[0,1,0,3,12]],expected:[1,3,12,0,0]},{args:[[0]],expected:[0]},{args:[[1,2,3]],expected:[1,2,3]},{args:[[0,0,1]],expected:[1,0,0]},{args:[[-1,0,-2,0,3]],expected:[-1,-2,3,0,0]}],hints:["Use two positions: one to read every value and one to write the non-zero values.","Copy each non-zero value to the write position and advance that position.","After the pass, fill the remaining slots from the write position to the end with zeroes, then return nums."],solution:`var moveZeroes = function(nums) {
  let write = 0;
  for (let read = 0; read < nums.length; read++) {
    if (nums[read] !== 0) {
      nums[write] = nums[read];
      write++;
    }
  }
  for (let i = write; i < nums.length; i++) {
    nums[i] = 0;
  }
  return nums;
};`},{id:"product-of-array-except-self",number:238,title:"Product of Array Except Self",difficulty:"Medium",tags:["Array","Prefix Sum"],url:"https://leetcode.com/problems/product-of-array-except-self/",statement:"Given an integer array nums, return an array answer where answer[i] is the product of every element of nums except nums[i]. Do not use division, and solve it in O(n) time.",examples:[{input:"nums = [1,2,3,4]",output:"[24,12,8,6]"},{input:"nums = [-1,1,0,-3,3]",output:"[0,0,9,0,0]"}],functionName:"productExceptSelf",params:[{name:"nums",type:"integer[]"}],returns:{type:"integer[]"},starter:`var productExceptSelf = function(nums) {
  // Return the product of all other elements for each index.
};`,tests:[{args:[[1,2,3,4]],expected:[24,12,8,6]},{args:[[-1,1,0,-3,3]],expected:[0,0,9,0,0]},{args:[[2,3]],expected:[3,2]},{args:[[1,0]],expected:[0,1]},{args:[[-1,-2,-3]],expected:[6,3,2]}],hints:["For each index, the answer is the product of everything to its left times the product of everything to its right.","Build the left-hand products in one forward pass and store them directly in the result array.","Add the right-hand products with a backward pass and a single running variable, without dividing."],solution:`var productExceptSelf = function(nums) {
  const answer = new Array(nums.length).fill(1);
  let left = 1;
  for (let i = 0; i < nums.length; i++) {
    answer[i] = left;
    left *= nums[i];
  }
  let right = 1;
  for (let i = nums.length - 1; i >= 0; i--) {
    answer[i] = answer[i] * right;
    right *= nums[i];
  }
  // Normalise negative zero so results compare cleanly with 0.
  return answer.map((value) => (value === 0 ? 0 : value));
};`}];var ce=new Set(["backend-practice-acknowledge-work","backend-practice-first-submissions","backend-practice-job-ownership","backend-practice-queue-ownership","backend-practice-ready-jobs","backend-practice-recover-delivery","backend-practice-release-gate","backend-practice-request-routing","backend-practice-retry-budget","backend-practice-slow-stage","bd-debug-assert-check","bd-debug-call-path","bd-debug-error-name","bd-debug-log-field","bd-debug-log-level","bd-debug-smallest-fail","bd-debug-trace-lines","bd-git-commit-subject","bd-git-history-messages","bd-git-merge-keys","bd-git-short-sha","bd-git-staged-names","bd-git-status-lines","bd-git-touches","bd-go-day-kind","bd-go-declare-sum","bd-go-error-wrap","bd-go-grade-branch","bd-go-parallel-squares","bd-go-return-value","bd-go-sum-range","bd-go-zero-value","bd-linux-count-lines","bd-linux-first-on-path","bd-linux-list-names","bd-linux-path-parts","bd-linux-permission-bits","bd-linux-quoted-args","bd-linux-txt-files","bd-models-alias-detect","bd-models-bit-mask","bd-models-close-enough","bd-models-frame-sum","bd-models-int-range","bd-models-offset","bd-models-size-table","bd-models-utf8-length","bd-py-add-up","bd-py-arithmetic","bd-py-bookbot-class","bd-py-boundary","bd-py-branch","bd-py-count-lines","bd-py-count-lines-or-zero","bd-py-double","bd-py-first-last","bd-py-guard-clauses","bd-py-halving-steps","bd-py-mid","bd-py-oop-counter","bd-py-scope-local","bd-py-sum-loop","bd-py-values","bd-sql-check-positive","bd-sql-filter-then-sort","bd-sql-group-sum","bd-sql-index-column","bd-sql-join-count","bd-sql-primary-key","bd-sql-row-change","forge-echo-window","forge-ferry-capacity","forge-keeper-lamp","forge-ring-beacon","forge-sunroom-span","go-count-errors","go-count-positive","go-label-score","go-max-value","go-normalize-handle","go-parse-port","go-rectangle-area","go-running-sum","go-safe-divide","go-sum-values","go-temperature","go-title-case","god-byte-sum","god-canonical-import","god-channel-sum","god-clamp-byte","god-classify-error","god-compact-zeros","god-constant-equal","god-deadline-class","god-dedupe-sorted","god-describe-embedded","god-first-unique","god-fizz-count","god-flag-value","god-iterator-sum","god-json-kind","god-line-count","god-log-level","god-max-of","god-module-path","god-pass-rate","god-pipeline-sum","god-platform-tag","god-qualified-symbol","god-rect-area","god-repeat-text","god-route-status","god-rune-length","god-s1-binary-gap","god-s1-gcd","god-s1-isbn","god-s1-rotate-left","god-s1-score-bucket","god-s1-token-budget","god-s2-caesar","god-s2-chunk","god-s2-compress","god-s2-matrix-diagonal","god-s2-mode","god-s2-pair-sum","god-s3-dedupe","god-s3-error-code","god-s3-merge-intervals","god-s3-quote","god-s3-semver-compare","god-s3-validate-field","god-s4-bounded-sum","god-s4-cancel-count","god-s4-fan-in","god-s4-merge-results","god-s4-retry-budget","god-s4-round-robin","god-s5-bytes-human","god-s5-csv-fields","god-s5-env-lookup","god-s5-header","god-s5-parse-duration","god-s5-retry-after","god-s6-field-mask","god-s6-json-escape","god-s6-retry-plan","god-s6-safe-path","god-s6-shutdown-order","god-s6-token-bucket","god-safe-index","god-select-first","god-shape-area","god-sql-placeholders","god-status-class","god-swap-ends","god-tag-name","god-transfer","god-worker-chunks","rails-pagination","rails-param-value","rails-render-status","rails-retry-delay","rails-slug","rails-total-cents","rails-valid-status","rlb-capstone-report","rlb-clamp","rlb-even-squares","rlb-first-word","rlb-greet","rlb-longest-word","rlb-normalize","rlb-parallel-sum","rlb-parse-port","rlb-running-total","rlb-safe-divide","rlb-shape-area","rlb-shared-total","rlb-test-median","rlb-top-k","rlb-word-count","rm-batch-items","rm-clean-tags","rm-club-entry","rm-command-greeting","rm-counter","rm-duration","rm-extract-emails","rm-filter-logs","rm-format-prices","rm-gem-names","rm-grade","rm-html-links","rm-introduction","rm-leaderboard","rm-line-stats","rm-line-total","rm-numbered-list","rm-order-summary","rm-palindrome","rm-parse-integer","rm-parse-options","rm-query-value","rm-route-response","rm-shout","rm-temperature-average","rm-todo-report","rm-url-origin","rm-valid-events","rm-word-index","rm-word-slice","rsd-01-cargo-pipeline","rsd-02-integer-bounds","rsd-03-move-ledger","rsd-04-borrow-window","rsd-05-shape-registry","rsd-06-word-index","rsd-07-run-length","rsd-08-compose-pipeline","rsd-09-generic-median","rsd-10-trait-budget","rsd-11-borrowed-split","rsd-12-config-errors","rsd-13-rc-tree","rsd-14-feature-api","rsd-15-test-plan","rsd-16-path-report","rsd-17-thread-chunks","rsd-18-atomic-meter","rsd-19-async-retry","rsd-20-unsafe-slice","rsd-21-macro-assert","rsd-22-matrix-ops","rsd-23-typestate-builder","rsd-24-cache-friendly","rsd-25-tokenize","rsd-26-parser-expr","rsd-27-diagnostic-span","rsd-28-router","rsd-29-rate-limit","rsd-30-cli-flags","rsd-s1-enum-command","rsd-s1-slice-rotate","rsd-s1-token-budget","rsd-s2-closure-cache","rsd-s2-dyn-registry","rsd-s2-matrix-sums","rsd-s3-doc-example","rsd-s3-error-chain","rsd-s3-shared-cache","rsd-s4-channel-pipeline","rsd-s4-ffi-layout","rsd-s4-perf-dedup","rsd-s5-gat-lending","rsd-s5-parser-preview","rsd-s5-small-vec","rsd-s6-interpreter","rsd-s6-pipeline","rsd-s6-service-state","rsm-async-sum","rsm-bank-balance","rsm-boxed-sum","rsm-chunk-sums","rsm-collatz","rsm-common-prefix","rsm-discount-total","rsm-duration-format","rsm-evaluate","rsm-first-word","rsm-fizzbuzz","rsm-flags","rsm-greet","rsm-log-counts","rsm-median","rsm-min-max","rsm-order-total","rsm-pair-sum","rsm-parse-total","rsm-retry-delay","rsm-rpn","rsm-shape-areas","rsm-shared-total","rsm-slugify","rsm-sum-squares","rsm-swap-pairs","rsm-threaded-total","rsm-top-k","rsm-top-words","rsm-truncate","rsm-unchecked-read","rsm-unique-words","rsm-version-compare","ruby-account-ledger","ruby-csv-total","ruby-dynamic-config","ruby-even-squares","ruby-gem-names","ruby-greeting","ruby-group-anagrams","ruby-json-metrics","ruby-longest-word","ruby-normalize-tag","ruby-query-params","ruby-queue-total","ruby-running-balance","ruby-safe-divide","ruby-shipping-fee","ruby-titleize","ruby-valid-price-total","ruby-word-frequency","ruby-word-report","rust-count-errors","rust-even-squares","rust-first-word","rust-grade-label","rust-largest","rust-longest-word","rust-normalize-handle","rust-parallel-sum","rust-parse-port","rust-rectangle-area","rust-running-sum","rust-temperature"]);var Oe="codefield.authored.problems.v1";function q(){try{let e=JSON.parse(localStorage.getItem(Oe)||"[]");return Array.isArray(e)?e.filter(t=>t&&typeof t.id=="string"&&typeof t.title=="string"):[]}catch{return[]}}function Te(e){return(Array.isArray(e)?e:[]).filter(t=>typeof t=="string"&&t.trim()).map(t=>({name:t,slug:t.toLowerCase().replace(/\s+/g,"-")}))}function z(){return q().map(e=>({id:e.id,slug:e.id,title:e.title,number:null,difficulty:["Easy","Medium","Hard"].includes(e.difficulty)?e.difficulty:"Easy",acceptance:null,tags:Te(e.tags),paidOnly:!1,language:e.language||"javascript",source:"authored"}))}function le(e){let t=R(e),r=S(t),n="<p>"+String(t.statement||"").replace(/[&<>\"]/g,i=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"})[i]).replace(/\n/g,"<br>")+"</p>";return{...r,id:t.id,slug:t.id,source:"authored",userAuthored:!0,language:t.language||"javascript",content:n}}function Le(e,t,r){if((t.get("source")||"all")==="catalog")return e;let n={query:t.get("query")||"",difficulty:t.get("difficulty")||"",tag:t.get("tag")||"",skip:0,limit:1e3},i=w(z(),n).questions;if(t.get("source")==="mine")return{...e,total:i.length,questions:i,source:"authored"};if(r)return e;let s=[...w(C(),n).questions,...i],a=new Set(s.map(d=>d.slug)),o=Array.isArray(e.questions)?e.questions:[];return{...e,total:(Number(e.total)||o.length)+s.length,questions:[...s,...o.filter(d=>!a.has(d.slug))],source:e.source||"live"}}var N;async function L(){return N||(N=fetch(new URL("./catalog.json",import.meta.url)).then(async e=>{if(!e.ok)throw Error("Could not read the bundled catalog.");return(await e.json()).questions}).catch(e=>{throw N=null,e})),N}async function mt(e,t,r){let n=new URLSearchParams(t);if(e!=="problems"){let l=(n.get("slug")||n.get("q")||"").trim(),c=W.find(f=>f.id===l),p=M.find(f=>f.id===l),m=[];if(!c&&!p&&ce.has(l))try{m=(await import("./route-chunk-JSRHDBHD.js")).bundledProblems}catch{m=[]}let h=c||p||m.find(f=>f.id===l);if(h)return{...S(h),id:h.id,slug:h.id,source:c?"original":p?"independent":"sdk"};let g=q().find(f=>f.id===l);if(g)return le(g)}if(e==="resolve"){let l=(n.get("q")||"").trim().toLowerCase(),c=q().find(p=>p.id.toLowerCase()===l||p.title.toLowerCase()===l);if(c)return le(c)}try{let l=await fetch("/api/leetcode/"+e+"?"+n,{signal:r});if(l.ok&&l.headers.get("content-type")?.includes("application/json")){let c=await l.json();return e==="problems"?Le(c,n,Number(n.get("skip")||0)>0):c}}catch(l){if(r?.aborted)throw l}if(e==="problems"){if(n.get("source")==="mine")return{...w(z(),Object.fromEntries(n)),source:"authored"};let l=n.get("source")==="catalog"?await L():[...z(),...C(),...await L()];return w(l,Object.fromEntries(n))}let i=await L(),u=(n.get("slug")||n.get("q")||"").trim().toLowerCase(),s=u.match(/^https?:\/\/(?:www\.)?leetcode\.com\/problems\/([\w-]+)/)?.[1]||u,a=i.find(l=>l.slug===s||l.id===s);if(!a)throw Error("No matching problem. Try its number, slug or LeetCode URL.");let o=ue.find(l=>l.id===a.slug);if(o)return S(o);let d=a.paidOnly?"Open this problem on LeetCode with your Premium account.":"Open on LeetCode to read the statement. Run the Codefield workspace server for live statement imports.";return{...a,source:"snapshot",content:d,url:"https://leetcode.com/problems/"+a.slug+"/"}}function de(e,t){if(e==="c")return K(t);if(e==="java"||e==="crystal")return A(e,t);if(!["rust","cpp","csharp"].includes(e)||!t?.functionName)return"";let r={integer:["i32","int","int"],string:["String","string","string"],boolean:["bool","bool","bool"],double:["f64","double","double"]},n=["rust","cpp","csharp"].indexOf(e);function i(o){if(o.endsWith("[]")){let d=i(o.slice(0,-2));return d&&["Vec<"+d+">","vector<"+d+">",d+"[]"][n]}return r[o]?.[n]}if([...t.params,t.returns].some(o=>!i(o.type)))return"";let u=i(t.returns.type),s=t.functionName,a=t.params.map(o=>n===0?o.name+": "+i(o.type):i(o.type)+" "+o.name).join(", ");return n===0?`impl Solution {
    pub fn `+s.replace(/[A-Z]/g,o=>"_"+o.toLowerCase())+"("+a+") -> "+u+` {
        todo!()
    }
}`:n===1?`class Solution {
public:
    `+u+" "+s+"("+a+`) {
        return {};
    }
};`:`public class Solution {
    public `+u+" "+s[0].toUpperCase()+s.slice(1)+"("+a+`) {
        throw new NotImplementedException();
    }
}`}var qe={javascript:["javascript"],ruby:["ruby"],python:["python","python3"],rust:["rust"],c:["c"],cpp:["cpp"],csharp:["csharp"],java:["java"],crystal:["crystal"],go:["go","golang"],elixir:["elixir"]},ze={rust:{integer:"0",double:"0.0",boolean:"false",string:"String::new()","integer[]":"Vec::new()","double[]":"Vec::new()","string[]":"Vec::new()"},java:{integer:"0",double:"0.0",boolean:"false",string:'""',"integer[]":"new int[0]","double[]":"new double[0]","string[]":"new String[0]"},csharp:{integer:"0",double:"0.0",boolean:"false",string:'""',"integer[]":"Array.Empty<int>()","double[]":"Array.Empty<double>()","string[]":"Array.Empty<string>()"},go:{integer:"0",double:"0.0",boolean:"false",string:'""',"integer[]":"nil","double[]":"nil","string[]":"nil"}};function Ie(e,t,r){let n=ze[t];if(!n||!/\{\s*\}/.test(e))return e;let i=n[r],u="return "+i+";";return i||(u=t==="rust"?"todo!()":t==="go"?'panic("todo")':'throw new Error("todo");'),e.replace(/\{\s*\}/,"{ "+u+" }")}function _t(e,t,r){let n=qe[r]||[r],i=Object.keys(e.snippets||{}).length>0,u=n.map(a=>e.snippets?.[a]).find(Boolean)||(!i&&r==="javascript"?e.starter:"");if(u)return Ie(u,r,t?.returns?.type);if(!t?.functionName||!/^[A-Za-z_]\w*$/.test(t.functionName))return"";let s=(t.params||[]).map(a=>a.name);if(s.some(a=>!/^[A-Za-z_]\w*$/.test(a)))return"";if(r==="elixir")return`defmodule Solution do
  def `+t.functionName.replace(/[A-Z]/g,a=>"_"+a.toLowerCase())+"("+s.join(", ")+`) do
    raise "Implement solution"
  end
end`;if(r==="go"){let a=o=>o.endsWith("[]")?"[]"+a(o.slice(0,-2)):{integer:"int",double:"float64",boolean:"bool",string:"string"}[o]||"";return[...t.params,t.returns].some(o=>!a(o.type)||a(o.type).endsWith("[]"))?"":"func "+t.functionName+"("+t.params.map(o=>o.name+" "+a(o.type)).join(", ")+") "+a(t.returns.type)+` {
    panic("Implement solution")
}`}return r==="javascript"?"function "+t.functionName+"("+s.join(", ")+`) {
  // Write your solution here
}`:r==="ruby"?"def "+t.functionName.replace(/[A-Z]/g,a=>"_"+a.toLowerCase())+"("+s.join(", ")+`)
  # Write your solution here
end`:r==="python"?`class Solution:
    def `+t.functionName+"(self"+(s.length?", "+s.join(", "):"")+`):
        # Write your solution here
        pass`:de(r,t)}export{P as a,ne as b,Xe as c,et as d,je as e,tt as f,w as g,z as h,L as i,mt as j,_t as k};
