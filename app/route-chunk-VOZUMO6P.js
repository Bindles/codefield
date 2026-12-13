import{a as O}from"./route-chunk-OS6GHI4A.js";import{a as S}from"./route-chunk-YDNQJ4NQ.js";import{l as w,r as C}from"./route-chunk-NDQS77J6.js";import{a as E}from"./route-chunk-RLM37Q7M.js";var M={integer:["int","Int32"],double:["double","Float64"],string:["String","String"],boolean:["boolean","Bool"]};function y(e,t){if(!t)return"";if(t.endsWith("[]")){let n=y(e,t.slice(0,-2));return n&&(e==="java"?n+"[]":"Array("+n+")")}return M[t]?.[e==="java"?0:1]||""}var v=e=>e.replace(/[A-Z]/g,t=>"_"+t.toLowerCase());function N(e,t){if(!t?.functionName||!/^\w+$/.test(t.functionName)||[...t.params,t.returns].some(r=>!y(e,r.type)))return"";let n=t.params.map(r=>e==="java"?y(e,r.type)+" "+r.name:v(r.name)+" : "+y(e,r.type)).join(", ");return e==="java"?`class Solution {
    public `+y(e,t.returns.type)+" "+t.functionName+"("+n+`) {
        throw new UnsupportedOperationException();
    }
}`:"def "+v(t.functionName)+"("+n+") : "+y(e,t.returns.type)+`
  raise "Implement solution"
end`}function A(e,t,n){if(t.endsWith("[]")&&Array.isArray(n)){let r=t.slice(0,-2),s=n.map(u=>A(e,r,u)).join(",");return e==="java"?"new "+y(e,t)+"{"+s+"}":"["+s+"] of "+y(e,r)}if(t==="string"&&typeof n=="string"){let r=[...new TextEncoder().encode(n)];return e==="java"?"new String(new byte[]{"+r.map(s=>"(byte)"+s).join(",")+"},java.nio.charset.StandardCharsets.UTF_8)":"String.new(Bytes["+r.map(s=>s+"_u8").join(",")+"])"}if(t==="boolean"&&typeof n=="boolean"||t==="integer"&&Number.isInteger(n)||t==="double"&&Number.isFinite(n))return String(n);throw Error("Unsupported value")}function T(e,t,n,r){if(!N(e,n)||!n.tests?.length)return null;let s=e==="java",u=s?n.functionName:v(n.functionName);if(!new RegExp("\\b"+u+"\\b").test(t))return null;let i=t;r&&!/\/\*|"""|<<-/.test(i)&&(i=i.split(`
`).map((d,a)=>s?d.replace(/^(\s*(?:int|double|boolean) (\w+) = )([^;{}"']+);$/,(l,p,h,m)=>p+'CfTrace.value("L'+(a+1)+" "+h+'",'+m+");"):d.replace(/^(\s*)(\w+) = ([^;{}"'#]+)$/,(l,p,h,m)=>p+h+" = ("+m+').tap { |cf_v| cf_step("L'+(a+1)+" "+h+'",cf_v) }')).join(`
`));let c=[];try{for(let d of n.tests){let a=n.params.map((l,p)=>A(e,l.type,d.args[p])).join(",");c.push(s?'System.out.println("__CODEFIELD_CASE__"+CfTrace.json(new Solution().'+u+"("+a+")));":'puts "__CODEFIELD_CASE__" + '+u+"("+a+").to_json")}}catch{return null}if(!s)return`require "json"
module CfCounter
 class_property count = 0
end
def cf_step(label,value)
 if CfCounter.count < 120
  puts "[step] #{label} = #{value}"
  CfCounter.count += 1
 end
end
`+i+`
`+c.join(`
`);let o=(i.match(/^\s*import [^;]+;/gm)||[]).join(`
`);return i=i.replace(/^\s*import [^;]+;/gm,"").replace(/public\s+class\s+Solution\b/,"class Solution"),`import java.util.*;
`+o+`
class Main {public static void main(String[] args){`+c.join(`
`)+`}}
`+i+`
`+'class CfTrace {static int count;static <T>T value(String name,T v){if(count++<120)System.out.println("[step] "+name+" = "+v);return v;} static String json(Object v){if(v==null)return "null";if(v.getClass().isArray()){StringJoiner s=new StringJoiner(",","[","]");for(int i=0;i<java.lang.reflect.Array.getLength(v);i++)s.add(json(java.lang.reflect.Array.get(v,i)));return s.toString();}if(v instanceof String s){StringBuilder b=new StringBuilder().append((char)34);for(char c:s.toCharArray()){if(c<32)b.append(String.format("\\\\u%04x",(int)c));else{if(c==34||c==92)b.append((char)92);b.append(c);}}return b.append((char)34).toString();}return v.toString();}}'}var j={integer:"int",boolean:"bool",double:"double",string:"char *"},I=`#include <stdio.h>
#include <stdbool.h>
#include <string.h>
#include <stdlib.h>
#include <math.h>
`;function b(e){let t=e?.endsWith("[]"),n=t?e.slice(0,-2):e;return Object.hasOwn(j,n)?{base:n,array:t,type:j[n]+(t?" *":"")}:null}function J(e){if(!Array.isArray(e?.params)||!b(e.returns?.type))return"";let t=/^[A-Za-z_]\w*$/;if(!t.test(e.functionName)||e.params.some(r=>!t.test(r.name)||!b(r.type)))return"";let n=e.params.flatMap(r=>b(r.type).array?[b(r.type).type+" "+r.name,"int "+r.name+"Size"]:[b(r.type).type+" "+r.name]);return b(e.returns.type).array&&n.push("int *returnSize"),b(e.returns.type).type+" "+e.functionName+"("+(n.join(", ")||"void")+")"}function k(e){let t=J(e);return t?I+`
`+t+` {
    `+(b(e.returns.type).array?`*returnSize = 0;
    `:"")+`return 0;
}`:""}function B(e,t){return e==="integer"&&Number.isInteger(t)&&t>=-2147483648&&t<=2147483647||e==="double"&&Number.isFinite(t)||e==="boolean"&&typeof t=="boolean"?String(t):e==="string"&&typeof t=="string"&&!t.includes("\0")?'"'+Array.from(new TextEncoder().encode(t),n=>"\\"+n.toString(8).padStart(3,"0")).join("")+'"':null}var P=String.raw`static void cf_string(const char *s) {
    if (!s) { fputs("null", stdout); return; }
    putchar('"');
    for (const unsigned char *p=(const unsigned char *)s; *p; ++p) {
        if (*p < 32) printf("\\u%04x", (unsigned)*p);
        else { if (*p=='"' || *p=='\\') putchar('\\'); putchar(*p); }
    }
    putchar('"');
}`;function L(e,t){return e==="string"?"cf_string("+t+");":e==="boolean"?"fputs("+t+' ? "true" : "false",stdout);':'printf("'+(e==="double"?"%.17g":"%d")+'",'+t+");"}function D(e,t,n=!1){if(!J(t)||!t.tests?.length||!new RegExp("\\b"+t.functionName+"\\s*\\(").test(e))return null;let r=b(t.returns.type),s=[];for(let i of t.tests){if(i.args?.length!==t.params.length)return null;let c=[],o=[];for(let[f,d]of t.params.entries()){let{base:a,array:l}=b(d.type),p="arg"+f,h=i.args[f];if(l&&!Array.isArray(h))return null;let m=(l?h:[h]).map(g=>B(a,g));if(m.includes(null))return null;a==="string"&&(m.forEach((g,_)=>c.push("char "+p+"s"+_+"[] = "+g+";")),m.forEach((g,_)=>m[_]=p+"s"+_)),c.push(j[a]+" "+p+(l?"[] = {"+(m.join(",")||"0")+"}":" = "+m[0])+";"),o.push(p),l&&o.push(String(m.length))}r.array&&(c.push("int size=0;"),o.push("&size")),c.push(r.type+" result="+t.functionName+"("+o.join(",")+");",'puts("");','fputs("__CODEFIELD_CASE__",stdout);'),r.array?c.push("if(size<0 || (size && !result))return 1;","putchar(91); for(int j=0;j<size;++j){if(j)putchar(44);"+L(r.base,"result[j]")+"} putchar(93);"):c.push(L(r.base,"result")),s.push(`{
`+c.join(`
`)+`
puts("");
}`)}let u=n?O(e):e;return I+u+`
`+(r.base==="string"?P:"")+`
int main(void){
`+s.join(`
`)+`
}
`}function G(e){return e.includes("`")||e.includes("/*")||e.includes("codefieldObserve")?e:`import codefieldObserveAtomic "sync/atomic"
`+e.split(`
`).map((n,r)=>{let s=/^(\s*)([a-zA-Z_]\w*)\s*:=\s*([\w.\s+*/%<>=!&|()\[\]-]+)$/.exec(n);return!s||s[2]==="_"||!/[\w)\]]$/.test(s[3].trim())||s[3].includes("//")?n:n+`
`+s[1]+"codefieldObserve("+JSON.stringify("L"+(r+1)+" "+s[2])+", "+s[2]+")"}).join(`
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
}`}function $(e,t,n=!1){let r=u=>u?.endsWith("[]")?"[]"+r(u.slice(0,-2)):{integer:"int",double:"float64",boolean:"bool",string:"string"}[u]||"";if(!/^[A-Za-z_]\w*$/.test(t?.functionName||"")||!t.tests?.length||t.params.some(u=>!r(u.type))||!r(t.returns?.type)||/\b(?:package|import)\b/.test(e))return null;let s=t.tests.map(u=>{if(u.args.length!==t.params.length)throw Error("Example argument count does not match the signature.");return`{
${t.params.map((c,o)=>`var arg${o} ${r(c.type)}; if err := json.Unmarshal([]byte(${JSON.stringify(JSON.stringify(u.args[o]))}), &arg${o}); err != nil { panic(err) }`).join(`
`)}
value := ${t.functionName}(${t.params.map((c,o)=>"arg"+o).join(", ")})
encoded, err := json.Marshal(value); if err != nil { panic(err) }; fmt.Println("__CODEFIELD_CASE__"+string(encoded))
}`});return`package main
import ("encoding/json"; "fmt")
`+(n?G(e):e)+`
func main(){
`+s.join(`
`)+`
}`}function F(e){if(Array.isArray(e))return"["+e.map(F).join(", ")+"]";if(typeof e=="string")return"<<"+Array.from(new TextEncoder().encode(e)).join(", ")+">>";if(typeof e=="boolean"||Number.isFinite(e))return String(e);throw Error("Unsupported Elixir example input")}function z(e,t){if(!/^[a-zA-Z_]\w*$/.test(t?.functionName||"")||!t.tests?.length||[...t.params||[],t.returns].some(s=>!s||!/^(integer|string|double|boolean)(\[\])*$/.test(s.type)))return null;let n=t.functionName.replace(/[A-Z]/g,s=>"_"+s.toLowerCase()),r=`defmodule CodefieldJSON do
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
end`;try{let s=t.tests.map(u=>'IO.puts("__CODEFIELD_CASE__" <> CodefieldJSON.encode(Solution.'+n+"("+u.args.map(F).join(", ")+")))");return[e,r,...s].join(`
`)}catch{return null}}var W={rust:{integer:"i32",boolean:"bool",string:"String",double:"f64"},cpp:{integer:"int",boolean:"bool",string:"std::string",double:"double"},csharp:{integer:"int",boolean:"bool",string:"string",double:"double"}};function q(e,t){if(t.endsWith("[]")){let n=q(e,t.slice(0,-2));return e==="rust"?"Vec<"+n+">":e==="cpp"?"std::vector<"+n+">":n+"[]"}return W[e][t]}function Z(e,t,n){if(t.endsWith("[]")&&Array.isArray(n)){let r=n.map(s=>Z(e,t.slice(0,-2),s)).join(",");return e==="rust"?"vec!["+r+"]":(e==="cpp"?"":"new ")+q(e,t)+"{"+r+"}"}if(t==="boolean"&&typeof n=="boolean"||t==="integer"&&Number.isInteger(n)&&Math.abs(n)<=2147483647)return String(n);if(t==="double"&&Number.isFinite(n))return Number.isInteger(n)?n+".0":String(n);if(t==="string"&&typeof n=="string"){let r=[...new TextEncoder().encode(n)].join(",");return e==="rust"?"String::from_utf8(vec!["+r+"]).unwrap()":e==="csharp"?"System.Text.Encoding.UTF8.GetString(new byte[]{"+r+"})":'std::string("'+[...new TextEncoder().encode(n)].map(u=>"\\"+u.toString(8).padStart(3,"0")).join("")+'",'+new TextEncoder().encode(n).length+")"}throw new TypeError("Unsupported example value")}var K=["#include <bits/stdc++.h>","using namespace std;","template<class T> void cf_emit(const T& v){std::cout<<std::boolalpha<<std::setprecision(17)<<v;}",'void cf_emit(const string& s){cout<<char(34);for(unsigned char c:s){if(c<32) cout<<"\\\\u00"<<hex<<setw(2)<<setfill(char(48))<<int(c)<<dec;else {if(c==34 || c==92)cout<<char(92);cout<<c;}}cout<<char(34);}','template<class T> void cf_emit(const vector<T>& a){cout<<"[";bool first=true;for(const T& x:a){if(!first)cout<<",";cf_emit(x);first=false;}cout<<"]";}'].join(`
`),H=["struct Solution;","trait CfJson {fn cf_json(&self)->String;}","macro_rules! cf_scalar {($t:ty)=>{impl CfJson for $t {fn cf_json(&self)->String {self.to_string()}}};}","cf_scalar!(i32); cf_scalar!(bool); cf_scalar!(f64);",`impl CfJson for String {fn cf_json(&self)->String {let mut s=String::from("\\""); for c in self.chars(){match c {'"'|'\\\\'=>{s.push('\\\\');s.push(c)}, c if (c as u32)<32=>s.push_str(&format!("\\\\u{:04x}",c as u32)), _=>s.push(c)}} s.push('"');s}}`,'impl<T:CfJson> CfJson for Vec<T>{fn cf_json(&self)->String {format!("[{}]",self.iter().map(|x|x.cf_json()).collect::<Vec<_>>().join(","))}}'].join(`
`);function Q(e,t){if(/\/\*|\\\r?\n|R"|@"|"""|r#*"/.test(t))return t;let n=e==="rust"?/^(\s*let\s+(?:mut\s+)?)(\w+)(\s*(?::\s*(?:i32|usize|bool|f64))?\s*=\s*)([^;{}"']+);(\s*)$/:/^(\s*(?:int|double|bool)\s+)(\w+)(\s*=\s*)([^;{}"']+);(\s*)$/;return t.split(`
`).map((r,s)=>r.replace(n,(u,i,c,o,f,d)=>{let a="L"+(s+1)+" "+c;if(e==="rust"){let l=o.includes(":")||/^-?\d+(?:i32|usize)?$|^(true|false)$/.test(f.trim())?' = {}", cf_value':'"';return i+c+o+"{ let cf_value = "+f+'; if cf_tick() { println!("[step] '+a+l+"); } cf_value };"+d}return e==="csharp"?i+c+o+'CfTrace.Value("'+a+'", '+f+");"+d:i+c+o+'cf_value("'+a+'", ('+f+"));"+d})).join(`
`)}function R(e,t,n,r=!1){if(e==="c")return D(t,n,r);if(e==="go")return $(t,n,r);if(e==="elixir")return z(t,n);if(e==="java"||e==="crystal")return T(e,t,n,r);if(!Object.hasOwn(W,e)||!/^[A-Za-z_]\w*$/.test(n?.functionName||"")||!n.tests?.length)return null;let s=n.params||[];if([...s,n.returns].some(f=>!f||!/^(integer|string|double|boolean)(\[\])*$/.test(f.type)))return null;let u=n.functionName,i=e==="rust"?u.replace(/[A-Z]/g,f=>"_"+f.toLowerCase()):e==="csharp"?u[0].toUpperCase()+u.slice(1):u;if(!new RegExp("\\b"+i+"\\s*\\(").test(t))return null;let c=[];for(let f of n.tests){if(f.args?.length!==s.length)return null;let d;try{d=s.map((m,g)=>Z(e,m.type,f.args[g]))}catch{return null}let a=d.map((m,g)=>(e==="rust"?"let ":e==="cpp"?"auto ":"var ")+"arg"+g+" = "+m+";").join(`
`),l=s.map((m,g)=>"arg"+g).join(","),p=(e==="rust"?"Solution::":e==="cpp"?"Solution().":"new Solution().")+i+"("+l+")",h=e==="rust"?"let result="+p+'; println!("__CODEFIELD_CASE__{}",result.cf_json());':e==="cpp"?"auto result="+p+'; cout<<"__CODEFIELD_CASE__"; cf_emit(result);cout<<endl;':"var result="+p+';System.Console.WriteLine("__CODEFIELD_CASE__"+CfOutput.Json(result));';c.push(`{
`+a+`
`+h+`
}`)}let o=r?Q(e,t):t;return e==="cpp"?K+`
static int cf_count=0; template<class T> T cf_value(const char* label,T v){if(cf_count++<120)cout<<"[step] "<<label<<" = "<<v<<endl;return v;}
`+o+`
int main(){`+c.join(`
`)+"}":e==="rust"?H+`
fn cf_tick()->bool{use std::sync::atomic::{AtomicUsize,Ordering}; static N:AtomicUsize=AtomicUsize::new(0); N.fetch_add(1,Ordering::Relaxed)<120}
`+o+`
fn main(){`+c.join(`
`)+"}":`using System;
using System.Collections.Generic;
using System.Linq;
`+o+`
static class CfTrace {static int count;public static T Value<T>(string label,T value){if(count++<120)Console.WriteLine("[step] "+label+" = "+value);return value;}}
static class CfOutput {public static string Json(object v){if(v is string s)return ((char)34)+System.Text.Json.JsonEncodedText.Encode(s).ToString()+((char)34);if(v is System.Collections.IEnumerable seq)return "["+string.Join(",",seq.Cast<object>().Select(Json))+"]";if(v is bool b)return b?"true":"false";return System.Convert.ToString(v,System.Globalization.CultureInfo.InvariantCulture);}}
class CfProgram {static void Main(){`+c.join(`
`)+"}}"}var X=`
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
`,Y=`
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
`;function U(e,t,n,{trace:r=!0,instrument:s=null}={}){if(t=E(e,t),!["ruby","python"].includes(e)||!n?.tests?.length||!Array.isArray(n.params))return null;let u=e==="python",i=u?`from typing import *
from collections import *
`:"",c=r&&s?s(e,t):t,o=n.params.map(_=>_.type),f=n.returns?.type||"",d=_=>_==="TreeNode"||_==="ListNode",a=[...o,f].some(d);if([...o,f].some(_=>/Node|NestedInteger/.test(_)&&!d(_)))return null;let l=n.functionName;if(!/^[a-zA-Z_]\w*$/.test(l))return null;let p=JSON.stringify(n.tests.map(_=>_.args));if(u)return i+(a?X:"")+c+`
import json as __cf_json
__cf_call = getattr(Solution(), `+JSON.stringify(l)+') if "Solution" in globals() else globals()['+JSON.stringify(l)+`]
for __cf_case in __cf_json.loads(`+JSON.stringify(p)+`):
    __cf_args = `+(a?"[__cf_node_arg(v,t) for v,t in zip(__cf_case,"+JSON.stringify(o)+")]":"__cf_case")+`
    print("__CODEFIELD_CASE__" + __cf_json.dumps(`+(a?"__cf_node_result(__cf_call(*__cf_args),"+JSON.stringify(f)+")":"__cf_call(*__cf_args)")+"))";let m="JSON.parse(["+[...new TextEncoder().encode(p)].join(",")+'].pack("C*").force_encoding("UTF-8"))',g="method(:"+l.replace(/[A-Z]/g,_=>"_"+_.toLowerCase())+").call(*__cf_args)";return`require "json"
`+(a?Y:"")+c+`
`+m+`.each do |__cf_case|
  __cf_args = __cf_case`+(a?".zip("+JSON.stringify(o)+").map { |v,t| __cf_node_arg(v,t) }":"")+`
  puts "\\n__CODEFIELD_CASE__" + JSON.generate(`+(a?"__cf_node_result("+g+","+JSON.stringify(f)+")":g)+`)
end`}function je(e,t,n,r=!1){let s=(e.output||"").split(/\r?\n/),u=s.findIndex(o=>o.startsWith("__CODEFIELD_CASE__")),i=e.ok?"Example ran":"Execution failed",c="";if(u>=0)try{let o=JSON.parse(s[u].slice(18)),f=t.known===!1?null:S(o,t.expected,n,r);i=f===null?"Self-check":f?"Example passes \u2713":"Example does not pass",c="Returned  "+JSON.stringify(o)+(f===null?"":`
Expected  `+JSON.stringify(t.expected)),s.splice(u,1)}catch{i="Could not read the returned value"}return{verdict:i,text:["Input  "+JSON.stringify(t.args),s.join(`
`).trim(),c,e.error].filter(Boolean).join(`

`).slice(0,16e3)}}function xe(e,t,n,r=!1){let s=(e.output||"").split(/\r?\n/),u=[],i=[];for(let a of s){if(!a.startsWith("__CODEFIELD_CASE__")){a&&i.push(a);continue}let l=t[u.length];if(l)try{let p=JSON.parse(a.slice(18)),h=l.known===!1?null:S(p,l.expected,n,r);u.push({actual:p,passed:h,expected:l.expected,input:l.args})}catch{return{verdict:"Could not read example output",text:i.join(`
`)}}}let c=u.filter(a=>a.passed!==null),o=c.filter(a=>a.passed).length,f=e.ok?`${o}/${c.length} known examples pass${u.length<t.length?" \xB7 incomplete":""}`:"Execution failed",d=u.map((a,l)=>`Example ${l+1} \xB7 ${a.passed===null?"self-check":a.passed?"passes":"needs work"}
Input ${JSON.stringify(a.input)}
Returned ${JSON.stringify(a.actual)}${a.passed===null?"":`
Expected `+JSON.stringify(a.expected)}`).join(`

`);return{verdict:f,text:[d,i.join(`
`),e.error].filter(Boolean).join(`

`).slice(0,24e3),results:u}}function ee(e,t,n,r=!1){return["rust","c","cpp","csharp","java","crystal","go","elixir"].includes(e)?R(e,t,n,r):U(e,t,n,{trace:!1})}function te(e,t){if(!e||!t)return 0;let n=e.indexOf(t);if(n>=0)return e.slice(0,n).split(`
`).length-1;let r=t.split(`
`),s=/^\s*(?:import|from|#include|using|package|require|use)\b/;for(let u=r.length-1;u>=0;u-=1){let i=r[u].trim();if(i.length<12||s.test(i))continue;let c=e.indexOf(i);if(c<0||e.indexOf(i,c+i.length)>=0)continue;let o=e.slice(0,c).split(`
`).length-1;return Math.max(0,o-u)}return 0}function ne(e,t,n,r=!1){let s=ee(e,t,n,r);return s?{source:s,lineOffset:te(s,t)}:null}function x(e){return e?.officialRaw?{officialRaw:e.officialRaw,officialMapped:e.officialMapped,official:e.official}:{}}async function Ee(e,t,n,{signal:r}={}){let s=ne(e,t,n);if(!s)return null;let u=await C(e,s.source,{signal:r}),i=w(u,s.lineOffset,e);if(!i.ok)return{error:i.error||i.stderr||"Execution failed.",output:i.output||"",stderr:i.stderr||"",phase:i.phase||"",diagnostics:i.diagnostics,errorInfo:i.errorInfo,...x(i),results:[]};let c=(i.output||"").split(/\r?\n/).filter(o=>o.startsWith("__CODEFIELD_CASE__"));if(c.length!==n.tests.length)return{error:"The program did not return all example results.",output:(i.output||"").split(/\r?\n/).filter(o=>!o.startsWith("__CODEFIELD_CASE__")).join(`
`),stderr:i.stderr||"",phase:i.phase||"",diagnostics:i.diagnostics,errorInfo:i.errorInfo,...x(i),results:[]};try{return{output:(i.output||"").split(/\r?\n/).filter(o=>!o.startsWith("__CODEFIELD_CASE__")).join(`
`),stderr:i.stderr||"",phase:i.phase||"",diagnostics:i.diagnostics,errorInfo:i.errorInfo,...x(i),results:c.map((o,f)=>{let d=JSON.parse(o.slice(18)),a=n.tests[f];return{index:f,input:JSON.stringify(a.args),actual:d,expected:a.expected,passed:a.known===!1?null:S(d,a.expected,n.returns?.type,n.unordered===!0)}})}}catch(o){return{error:"Could not read example results: "+o.message,output:i.output||"",stderr:i.stderr||"",diagnostics:i.diagnostics,errorInfo:i.errorInfo,results:[]}}}function V(e,t){if(e==="c")return k(t);if(e==="java"||e==="crystal")return N(e,t);if(!["rust","cpp","csharp"].includes(e)||!t?.functionName)return"";let n={integer:["i32","int","int"],string:["String","string","string"],boolean:["bool","bool","bool"],double:["f64","double","double"]},r=["rust","cpp","csharp"].indexOf(e);function s(o){if(o.endsWith("[]")){let f=s(o.slice(0,-2));return f&&["Vec<"+f+">","vector<"+f+">",f+"[]"][r]}return n[o]?.[r]}if([...t.params,t.returns].some(o=>!s(o.type)))return"";let u=s(t.returns.type),i=t.functionName,c=t.params.map(o=>r===0?o.name+": "+s(o.type):s(o.type)+" "+o.name).join(", ");return r===0?`impl Solution {
    pub fn `+i.replace(/[A-Z]/g,o=>"_"+o.toLowerCase())+"("+c+") -> "+u+` {
        todo!()
    }
}`:r===1?`class Solution {
public:
    `+u+" "+i+"("+c+`) {
        return {};
    }
};`:`public class Solution {
    public `+u+" "+i[0].toUpperCase()+i.slice(1)+"("+c+`) {
        throw new NotImplementedException();
    }
}`}var re={javascript:["javascript"],ruby:["ruby"],python:["python","python3"],rust:["rust"],c:["c"],cpp:["cpp"],csharp:["csharp"],java:["java"],crystal:["crystal"],go:["go","golang"],elixir:["elixir"]},ie={rust:{integer:"0",double:"0.0",boolean:"false",string:"String::new()","integer[]":"Vec::new()","double[]":"Vec::new()","string[]":"Vec::new()"},java:{integer:"0",double:"0.0",boolean:"false",string:'""',"integer[]":"new int[0]","double[]":"new double[0]","string[]":"new String[0]"},csharp:{integer:"0",double:"0.0",boolean:"false",string:'""',"integer[]":"Array.Empty<int>()","double[]":"Array.Empty<double>()","string[]":"Array.Empty<string>()"},go:{integer:"0",double:"0.0",boolean:"false",string:'""',"integer[]":"nil","double[]":"nil","string[]":"nil"}};function se(e,t,n){let r=ie[t];if(!r||!/\{\s*\}/.test(e))return e;let s=r[n],u="return "+s+";";return s||(u=t==="rust"?"todo!()":t==="go"?'panic("todo")':'throw new Error("todo");'),e.replace(/\{\s*\}/,"{ "+u+" }")}function Le(e,t,n){let r=re[n]||[n],s=Object.keys(e.snippets||{}).length>0,u=r.map(c=>e.snippets?.[c]).find(Boolean)||(!s&&n==="javascript"?e.starter:"");if(u)return se(u,n,t?.returns?.type);if(!t?.functionName||!/^[A-Za-z_]\w*$/.test(t.functionName))return"";let i=(t.params||[]).map(c=>c.name);if(i.some(c=>!/^[A-Za-z_]\w*$/.test(c)))return"";if(n==="elixir")return`defmodule Solution do
  def `+t.functionName.replace(/[A-Z]/g,c=>"_"+c.toLowerCase())+"("+i.join(", ")+`) do
    raise "Implement solution"
  end
end`;if(n==="go"){let c=o=>o.endsWith("[]")?"[]"+c(o.slice(0,-2)):{integer:"int",double:"float64",boolean:"bool",string:"string"}[o]||"";return[...t.params,t.returns].some(o=>!c(o.type)||c(o.type).endsWith("[]"))?"":"func "+t.functionName+"("+t.params.map(o=>o.name+" "+c(o.type)).join(", ")+") "+c(t.returns.type)+` {
    panic("Implement solution")
}`}return n==="ruby"?"def "+t.functionName.replace(/[A-Z]/g,c=>"_"+c.toLowerCase())+"("+i.join(", ")+`)
  # Write your solution here
end`:n==="python"?`class Solution:
    def `+t.functionName+"(self"+(i.length?", "+i.join(", "):"")+`):
        # Write your solution here
        pass`:V(n,t)}export{R as a,U as b,je as c,xe as d,ee as e,ne as f,Ee as g,Le as h};
