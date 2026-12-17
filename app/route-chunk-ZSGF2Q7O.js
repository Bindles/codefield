import{a as be,b as j,c as xe}from"./route-chunk-CFGU34SW.js";import{a as ye}from"./route-chunk-ZIFMNE7Q.js";import{d as _e}from"./route-chunk-WZCSVQIW.js";import"./route-chunk-RUM6OZH3.js";import{a as he}from"./route-chunk-CFP7HAXN.js";import{d as H}from"./route-chunk-NG4SWIZW.js";import"./route-chunk-33OGA7ZB.js";import{a as ge}from"./route-chunk-GURLLE66.js";import{b as le,e as ce,g as G,h as fe,j as de,o as pe}from"./route-chunk-FZPPQDQA.js";import{c as me,g as K}from"./route-chunk-TZU2VURT.js";import"./route-chunk-5OYKV3IA.js";import"./route-chunk-X5DPJEPD.js";import"./route-chunk-IWZOBS7Y.js";import"./route-chunk-XF5TYO7P.js";import"./route-chunk-HW4RVHEU.js";import"./route-chunk-CJXNSUYR.js";import"./route-chunk-Y2I5AT52.js";import"./route-chunk-MCRQWYAN.js";import{a as R}from"./route-chunk-RLM37Q7M.js";import"./route-chunk-3CMIR2OB.js";import"./route-chunk-WYZ46D6I.js";import"./route-chunk-2DC4PHEO.js";import"./route-chunk-ZU6QNNFT.js";import"./route-chunk-TPDSPJFC.js";var we=/^[A-Za-z_$][\w$]*$/;function ve(t){if(!t)return null;try{let e=typeof t=="string"?JSON.parse(t):t;return!e||!we.test(e.name||"")||!Array.isArray(e.params)?null:{name:e.name,params:e.params.map(r=>({name:String(r.name||"arg"),type:String(r.type||"integer")})),returns:{type:String(e.return?.type||e.returns?.type||"integer")}}}catch{return null}}var Q=t=>{let e=String(t).trim();return e.startsWith('"')&&e.endsWith('"')||e.startsWith("'")&&e.endsWith("'")?e.slice(1,-1).replace(/\\"/g,'"').replace(/\\'/g,"'").replace(/\\n/g,`
`).replace(/\\\\/g,"\\"):e};function Ce(t,e="integer"){let r=String(t??"").trim();if(!r)return null;if(e.endsWith("[]")||e==="ListNode"||e==="TreeNode")try{return JSON.parse(r.replace(/\bNone\b/g,"null").replace(/\btrue\b/g,"true").replace(/\bfalse\b/g,"false"))}catch{return null}switch(e){case"integer":return Number.parseInt(r,10);case"double":return Number.parseFloat(r);case"boolean":return r==="true";case"character":return Q(r).slice(0,1);case"string":return Q(r);default:return Q(r)}}function nt(t,e=[]){let r=String(t||"").split(`
`).map(o=>o.trim()).filter(Boolean);if(!e.length)return[];let n=[];for(let o=0;o+e.length<=r.length;o+=e.length)n.push(e.map((s,a)=>Ce(r[o+a],s.type)));return n}var Se=t=>{let e=[...t];for(;e.length&&e.at(-1)===null;)e.pop();return e};function D(t,e,r="",n=!1){if(r==="TreeNode"&&Array.isArray(t)&&Array.isArray(e))return D(Se(t),Se(e),"");if(r==="double")return typeof t=="number"&&typeof e=="number"&&Number.isFinite(t)&&Number.isFinite(e)&&Math.abs(t-e)<=1e-5*Math.max(1,Math.abs(e));if(Array.isArray(e)){if(!Array.isArray(t)||t.length!==e.length)return!1;let o=r.replace(/\[\]$/,"");if(n){let s=new Set;return e.every(a=>{for(let i=0;i<t.length;i+=1)if(!s.has(i)&&D(t[i],a,o,!1))return s.add(i),!0;return!1})}return e.every((s,a)=>D(t[a],s,o,!1))}return e===null?t==null:typeof e=="number"?typeof t=="number"&&t===e:t===e}function Ne(t={}){if(t.unordered===!0)return!0;if(t.unordered===!1)return!1;let e=[t.content,t.statement,t.description,t.title].filter(r=>typeof r=="string").join(" ");return/\b(?:in\s+)?any\s+order\b/i.test(e)}function Ee(t){if(Array.isArray(t.tests)&&t.tests.length){let a=ve(t.meta);return{tests:t.tests.map(i=>({args:i.args,expected:i.expected,known:!0})),functionName:t.functionName||a?.name||"",params:t.params||a?.params||[],returns:t.returns||a?.returns||{type:"integer"},unordered:Ne(t),note:""}}let e=ve(t.meta);if(!e)return{tests:[],functionName:"",params:[],returns:{type:"integer"},unordered:!1,note:"This problem has no machine-readable signature, so there are no runnable examples."};let r=nt(t.exampleTestcases,e.params),n=(t.examples||[]).map(a=>a.output),o=r.map((a,i)=>{let u=n[i];return{args:a,expected:u===void 0?void 0:Ce(u,e.returns.type),known:u!==void 0,printed:u===void 0?"":String(u)}}),s=o.length?n.length<o.length?`${o.length} examples found; ${o.length-n.length} have no published output and are shown for self-checking.`:"":"LeetCode did not publish runnable examples for this problem.";return{tests:o,functionName:e.name,params:e.params,returns:e.returns,unordered:Ne(t),note:s}}function st({code:t,functionName:e,params:r=[],returns:n={type:"integer"},tests:o=[],id:s=0,boundedLogs:a=!1,unordered:i=!1}){if(t=R("javascript",t),!we.test(e||""))throw new Error("This problem does not expose a callable function.");return`"use strict";
const __id = ${Number(s)||0};
const __tests = ${JSON.stringify(o)};
const __params = ${JSON.stringify(r)};
const __returnType = ${JSON.stringify(n.type||"integer")};
const __name = ${JSON.stringify(e)};
const __unordered = ${!!i};
function ListNode(val, next) { this.val = (val === undefined ? 0 : val); this.next = (next === undefined ? null : next); }
function TreeNode(val, left, right) { this.val = (val === undefined ? 0 : val); this.left = (left === undefined ? null : left); this.right = (right === undefined ? null : right); }
function __fromList(values) { if (!values || !values.length) return null; const head = new ListNode(values[0]); let node = head; for (let i = 1; i < values.length; i++) { node.next = new ListNode(values[i]); node = node.next; } return head; }
function __toList(node) { const out = []; let guard = 0; while (node && guard++ < 10000) { out.push(node.val); node = node.next; } return out; }
function __fromTree(values) { if (!values || !values.length || values[0] === null) return null; const root = new TreeNode(values[0]); const queue = [root]; let i = 1; while (queue.length && i < values.length) { const node = queue.shift(); if (i < values.length && values[i] !== null) { node.left = new TreeNode(values[i]); queue.push(node.left); } i++; if (i < values.length && values[i] !== null) { node.right = new TreeNode(values[i]); queue.push(node.right); } i++; } return root; }
function __toTree(root) { if (!root) return []; const out = []; const queue = [root]; while (queue.length) { const node = queue.shift(); if (!node) { out.push(null); continue; } out.push(node.val); queue.push(node.left || null, node.right || null); } while (out.length && out.at(-1) === null) out.pop(); return out; }
function __convert(value, type) { if (type === 'ListNode') return __fromList(value); if (type === 'TreeNode') return __fromTree(value); return value; }
function __serialize(value) { if (value === undefined) return null; if (value && typeof value === 'object' && 'val' in value && 'next' in value) return __toList(value); if (value && typeof value === 'object' && 'val' in value && ('left' in value || 'right' in value)) return __toTree(value); return value; }
function __trim(value) { if (!Array.isArray(value)) return value; const copy = value.slice(); while (copy.length && copy.at(-1) === null) copy.pop(); return copy; }
function __equal(actual, expected, type, unordered) {
  if (type === 'double') return typeof actual === 'number' && typeof expected === 'number' && Number.isFinite(actual) && Number.isFinite(expected) && Math.abs(actual - expected) <= 1e-5 * Math.max(1, Math.abs(expected));
  if (Array.isArray(expected)) {
    if (!Array.isArray(actual) || actual.length !== expected.length) return false;
    const inner = type.replace(/\\[\\]$/, '');
    if (unordered) {
      const used = new Set();
      return expected.every(item => {
        for (let index = 0; index < actual.length; index++) {
          if (!used.has(index) && __equal(actual[index], item, inner, false)) { used.add(index); return true; }
        }
        return false;
      });
    }
    return expected.every((item, index) => __equal(actual[index], item, inner, false));
  }
  if (expected === null) return actual === null || actual === undefined;
  if (typeof expected === 'number') return typeof actual === 'number' && actual === expected;
  if (typeof expected === 'boolean') return actual === expected;
  return actual === expected;
}
function __clone(value) { if (value === null || value === undefined) return value; return JSON.parse(JSON.stringify(value)); }
const __results = [];
let __fn = null;
let __loadError = null;
try {
${t}
  __fn = typeof ${e} === 'function' ? ${e} : null;
} catch (error) {
  __loadError = error.name + ': ' + error.message;
}
if (!__fn) {
  self.postMessage({ type: 'judge', id: __id, report: { ok: false, loadError: __loadError || 'No function named ' + __name + ' was defined.' }, results: [] });
} else {
  for (let index = 0; index < __tests.length; index++) {
    const test = __tests[index];
    const logs = [];
    const original = console.log;
    console.log = (...args) => {
      ${a?"if (logs.length === 200) logs.push('Further console output omitted.'); if (logs.length > 200) return;":""}
      const line=args.map(item => {
        if(typeof item==='string')return item;
        try{return JSON.stringify(item) ?? String(item);}catch{return String(item);}
      }).join(' ');
      logs.push(${a?"line.slice(0,2000)":"line"});
    };
    const started = Date.now();
    try {
      const args = test.args.map((value, position) => __convert(__clone(value), __params[position]?.type || 'integer'));
      const value = __fn.apply(null, args);
      const actual = __serialize(value);
      console.log = original;
      const expected = test.expected === undefined ? undefined : (__returnType === 'TreeNode' ? __trim(__serialize(test.expected)) : __serialize(test.expected));
      const known = test.expected !== undefined;
      __results.push({
        index,
        passed: known ? __equal(__returnType === 'TreeNode' ? __trim(actual) : actual, expected, __returnType, __unordered) : null,
        input: __params.map((param, position) => param.name + ' = ' + JSON.stringify(test.args[position])).join(', '),
        expected: known ? test.expected : null,
        actual,
        logs,
        ms: Date.now() - started
      });
    } catch (error) {
      console.log = original;
      __results.push({ index, passed: false, input: '', expected: test.expected ?? null, error: error.name + ': ' + error.message, logs, ms: Date.now() - started });
    }
  }
  const passed = __results.filter(item => item.passed === true).length;
  const known = __results.filter(item => item.passed !== null).length;
  self.postMessage({ type: 'judge', id: __id, report: { ok: __results.every(item => item.passed !== false), passed, known, total: __results.length, loadError: null }, results: __results });
}`}function je({timeoutMs:t=8e3}={}){let e=null,r=0,n=new Map,o=()=>e||(e=new Worker("./javascript-worker.js",{type:"module"}),e.onmessage=s=>{let a=s.data;if(a.type!=="judge")return;let i=n.get(a.id);n.delete(a.id),i&&(clearTimeout(i.timer),i.resolve({report:a.report,results:a.results||[]}))},e.onerror=()=>{for(let[s,a]of n)clearTimeout(a.timer),a.resolve({report:{ok:!1,loadError:"The JavaScript worker crashed."},results:[]}),n.delete(s);e?.terminate(),e=null},e);return{run(s){let a=++r,i;try{i=st({...s,id:a})}catch(u){return Promise.resolve({report:{ok:!1,loadError:u.message},results:[]})}return new Promise(u=>{let d=setTimeout(()=>{n.delete(a),e?.terminate(),e=null,u({report:{ok:!1,loadError:"Stopped after 8 seconds. Check for an infinite loop."},results:[]})},t);n.set(a,{resolve:u,timer:d});try{o().postMessage({type:"judge",id:a,source:i})}catch(h){clearTimeout(d),n.delete(a),u({report:{ok:!1,loadError:h.message},results:[]})}})},dispose(){for(let[s,a]of n)clearTimeout(a.timer),a.resolve({report:{ok:!1,loadError:"Runner closed."},results:[]}),n.delete(s);e?.terminate(),e=null}}}var ot={integer:["int","Int32"],double:["double","Float64"],string:["String","String"],boolean:["boolean","Bool"]};function A(t,e){if(!e)return"";if(e.endsWith("[]")){let r=A(t,e.slice(0,-2));return r&&(t==="java"?r+"[]":"Array("+r+")")}return ot[e]?.[t==="java"?0:1]||""}var X=t=>t.replace(/[A-Z]/g,e=>"_"+e.toLowerCase());function Y(t,e){if(!e?.functionName||!/^\w+$/.test(e.functionName)||[...e.params,e.returns].some(n=>!A(t,n.type)))return"";let r=e.params.map(n=>t==="java"?A(t,n.type)+" "+n.name:X(n.name)+" : "+A(t,n.type)).join(", ");return t==="java"?`class Solution {
    public `+A(t,e.returns.type)+" "+e.functionName+"("+r+`) {
        throw new UnsupportedOperationException();
    }
}`:"def "+X(e.functionName)+"("+r+") : "+A(t,e.returns.type)+`
  raise "Implement solution"
end`}function Te(t,e,r){if(e.endsWith("[]")&&Array.isArray(r)){let n=e.slice(0,-2),o=r.map(s=>Te(t,n,s)).join(",");return t==="java"?"new "+A(t,e)+"{"+o+"}":"["+o+"] of "+A(t,n)}if(e==="string"&&typeof r=="string"){let n=[...new TextEncoder().encode(r)];return t==="java"?"new String(new byte[]{"+n.map(o=>"(byte)"+o).join(",")+"},java.nio.charset.StandardCharsets.UTF_8)":"String.new(Bytes["+n.map(o=>o+"_u8").join(",")+"])"}if(e==="boolean"&&typeof r=="boolean"||e==="integer"&&Number.isInteger(r)||e==="double"&&Number.isFinite(r))return String(r);throw Error("Unsupported value")}function ke(t,e,r,n){if(!Y(t,r)||!r.tests?.length)return null;let o=t==="java",s=o?r.functionName:X(r.functionName);if(!new RegExp("\\b"+s+"\\b").test(e))return null;let a=e;n&&!/\/\*|"""|<<-/.test(a)&&(a=a.split(`
`).map((h,c)=>o?h.replace(/^(\s*(?:int|double|boolean) (\w+) = )([^;{}"']+);$/,(g,f,b,y)=>f+'CfTrace.value("L'+(c+1)+" "+b+'",'+y+");"):h.replace(/^(\s*)(\w+) = ([^;{}"'#]+)$/,(g,f,b,y)=>f+b+" = ("+y+').tap { |cf_v| cf_step("L'+(c+1)+" "+b+'",cf_v) }')).join(`
`));let i=[];try{for(let h of r.tests){let c=r.params.map((g,f)=>Te(t,g.type,h.args[f])).join(",");i.push(o?'System.out.println("__CODEFIELD_CASE__"+CfTrace.json(new Solution().'+s+"("+c+")));":'puts "__CODEFIELD_CASE__" + '+s+"("+c+").to_json")}}catch{return null}if(!o)return`require "json"
module CfCounter
 class_property count = 0
end
def cf_step(label,value)
 if CfCounter.count < 120
  puts "[step] #{label} = #{value}"
  CfCounter.count += 1
 end
end
`+a+`
`+i.join(`
`);let u=(a.match(/^\s*import [^;]+;/gm)||[]).join(`
`);return a=a.replace(/^\s*import [^;]+;/gm,"").replace(/public\s+class\s+Solution\b/,"class Solution"),`import java.util.*;
`+u+`
class Main {public static void main(String[] args){`+i.join(`
`)+`}}
`+a+`
`+'class CfTrace {static int count;static <T>T value(String name,T v){if(count++<120)System.out.println("[step] "+name+" = "+v);return v;} static String json(Object v){if(v==null)return "null";if(v.getClass().isArray()){StringJoiner s=new StringJoiner(",","[","]");for(int i=0;i<java.lang.reflect.Array.getLength(v);i++)s.add(json(java.lang.reflect.Array.get(v,i)));return s.toString();}if(v instanceof String s){StringBuilder b=new StringBuilder().append((char)34);for(char c:s.toCharArray()){if(c<32)b.append(String.format("\\\\u%04x",(int)c));else{if(c==34||c==92)b.append((char)92);b.append(c);}}return b.append((char)34).toString();}return v.toString();}}'}var ee={integer:"int",boolean:"bool",double:"double",string:"char *"},Ae=`#include <stdio.h>
#include <stdbool.h>
#include <string.h>
#include <stdlib.h>
#include <math.h>
`;function T(t){let e=t?.endsWith("[]"),r=e?t.slice(0,-2):t;return Object.hasOwn(ee,r)?{base:r,array:e,type:ee[r]+(e?" *":"")}:null}function Le(t){if(!Array.isArray(t?.params)||!T(t.returns?.type))return"";let e=/^[A-Za-z_]\w*$/;if(!e.test(t.functionName)||t.params.some(n=>!e.test(n.name)||!T(n.type)))return"";let r=t.params.flatMap(n=>T(n.type).array?[T(n.type).type+" "+n.name,"int "+n.name+"Size"]:[T(n.type).type+" "+n.name]);return T(t.returns.type).array&&r.push("int *returnSize"),T(t.returns.type).type+" "+t.functionName+"("+(r.join(", ")||"void")+")"}function Ie(t){let e=Le(t);return e?Ae+`
`+e+` {
    `+(T(t.returns.type).array?`*returnSize = 0;
    `:"")+`return 0;
}`:""}function it(t,e){return t==="integer"&&Number.isInteger(e)&&e>=-2147483648&&e<=2147483647||t==="double"&&Number.isFinite(e)||t==="boolean"&&typeof e=="boolean"?String(e):t==="string"&&typeof e=="string"&&!e.includes("\0")?'"'+Array.from(new TextEncoder().encode(e),r=>"\\"+r.toString(8).padStart(3,"0")).join("")+'"':null}var at=String.raw`static void cf_string(const char *s) {
    if (!s) { fputs("null", stdout); return; }
    putchar('"');
    for (const unsigned char *p=(const unsigned char *)s; *p; ++p) {
        if (*p < 32) printf("\\u%04x", (unsigned)*p);
        else { if (*p=='"' || *p=='\\') putchar('\\'); putchar(*p); }
    }
    putchar('"');
}`;function Oe(t,e){return t==="string"?"cf_string("+e+");":t==="boolean"?"fputs("+e+' ? "true" : "false",stdout);':'printf("'+(t==="double"?"%.17g":"%d")+'",'+e+");"}function Je(t,e,r=!1){if(!Le(e)||!e.tests?.length||!new RegExp("\\b"+e.functionName+"\\s*\\(").test(t))return null;let n=T(e.returns.type),o=[];for(let a of e.tests){if(a.args?.length!==e.params.length)return null;let i=[],u=[];for(let[d,h]of e.params.entries()){let{base:c,array:g}=T(h.type),f="arg"+d,b=a.args[d];if(g&&!Array.isArray(b))return null;let y=(g?b:[b]).map(m=>it(c,m));if(y.includes(null))return null;c==="string"&&(y.forEach((m,v)=>i.push("char "+f+"s"+v+"[] = "+m+";")),y.forEach((m,v)=>y[v]=f+"s"+v)),i.push(ee[c]+" "+f+(g?"[] = {"+(y.join(",")||"0")+"}":" = "+y[0])+";"),u.push(f),g&&u.push(String(y.length))}n.array&&(i.push("int size=0;"),u.push("&size")),i.push(n.type+" result="+e.functionName+"("+u.join(",")+");",'puts("");','fputs("__CODEFIELD_CASE__",stdout);'),n.array?i.push("if(size<0 || (size && !result))return 1;","putchar(91); for(int j=0;j<size;++j){if(j)putchar(44);"+Oe(n.base,"result[j]")+"} putchar(93);"):i.push(Oe(n.base,"result")),o.push(`{
`+i.join(`
`)+`
puts("");
}`)}let s=r?ge(t):t;return Ae+s+`
`+(n.base==="string"?at:"")+`
int main(void){
`+o.join(`
`)+`
}
`}function ut(t){return t.includes("`")||t.includes("/*")||t.includes("codefieldObserve")?t:`import codefieldObserveAtomic "sync/atomic"
`+t.split(`
`).map((r,n)=>{let o=/^(\s*)([a-zA-Z_]\w*)\s*:=\s*([\w.\s+*/%<>=!&|()\[\]-]+)$/.exec(r);return!o||o[2]==="_"||!/[\w)\]]$/.test(o[3].trim())||o[3].includes("//")?r:r+`
`+o[1]+"codefieldObserve("+JSON.stringify("L"+(n+1)+" "+o[2])+", "+o[2]+")"}).join(`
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
}`}function qe(t,e,r=!1){let n=s=>s?.endsWith("[]")?"[]"+n(s.slice(0,-2)):{integer:"int",double:"float64",boolean:"bool",string:"string"}[s]||"";if(!/^[A-Za-z_]\w*$/.test(e?.functionName||"")||!e.tests?.length||e.params.some(s=>!n(s.type))||!n(e.returns?.type)||/\b(?:package|import)\b/.test(t))return null;let o=e.tests.map(s=>{if(s.args.length!==e.params.length)throw Error("Example argument count does not match the signature.");return`{
${e.params.map((i,u)=>`var arg${u} ${n(i.type)}; if err := json.Unmarshal([]byte(${JSON.stringify(JSON.stringify(s.args[u]))}), &arg${u}); err != nil { panic(err) }`).join(`
`)}
value := ${e.functionName}(${e.params.map((i,u)=>"arg"+u).join(", ")})
encoded, err := json.Marshal(value); if err != nil { panic(err) }; fmt.Println("__CODEFIELD_CASE__"+string(encoded))
}`});return`package main
import ("encoding/json"; "fmt")
`+(r?ut(t):t)+`
func main(){
`+o.join(`
`)+`
}`}function $e(t){if(Array.isArray(t))return"["+t.map($e).join(", ")+"]";if(typeof t=="string")return"<<"+Array.from(new TextEncoder().encode(t)).join(", ")+">>";if(typeof t=="boolean"||Number.isFinite(t))return String(t);throw Error("Unsupported Elixir example input")}function De(t,e){if(!/^[a-zA-Z_]\w*$/.test(e?.functionName||"")||!e.tests?.length||[...e.params||[],e.returns].some(o=>!o||!/^(integer|string|double|boolean)(\[\])*$/.test(o.type)))return null;let r=e.functionName.replace(/[A-Z]/g,o=>"_"+o.toLowerCase()),n=`defmodule CodefieldJSON do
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
end`;try{let o=e.tests.map(s=>'IO.puts("__CODEFIELD_CASE__" <> CodefieldJSON.encode(Solution.'+r+"("+s.args.map($e).join(", ")+")))");return[t,n,...o].join(`
`)}catch{return null}}var Fe={rust:{integer:"i32",boolean:"bool",string:"String",double:"f64"},cpp:{integer:"int",boolean:"bool",string:"std::string",double:"double"},csharp:{integer:"int",boolean:"bool",string:"string",double:"double"}};function ze(t,e){if(e.endsWith("[]")){let r=ze(t,e.slice(0,-2));return t==="rust"?"Vec<"+r+">":t==="cpp"?"std::vector<"+r+">":r+"[]"}return Fe[t][e]}function Pe(t,e,r){if(e.endsWith("[]")&&Array.isArray(r)){let n=r.map(o=>Pe(t,e.slice(0,-2),o)).join(",");return t==="rust"?"vec!["+n+"]":(t==="cpp"?"":"new ")+ze(t,e)+"{"+n+"}"}if(e==="boolean"&&typeof r=="boolean"||e==="integer"&&Number.isInteger(r)&&Math.abs(r)<=2147483647)return String(r);if(e==="double"&&Number.isFinite(r))return Number.isInteger(r)?r+".0":String(r);if(e==="string"&&typeof r=="string"){let n=[...new TextEncoder().encode(r)].join(",");return t==="rust"?"String::from_utf8(vec!["+n+"]).unwrap()":t==="csharp"?"System.Text.Encoding.UTF8.GetString(new byte[]{"+n+"})":'std::string("'+[...new TextEncoder().encode(r)].map(s=>"\\"+s.toString(8).padStart(3,"0")).join("")+'",'+new TextEncoder().encode(r).length+")"}throw new TypeError("Unsupported example value")}var lt=["#include <bits/stdc++.h>","using namespace std;","template<class T> void cf_emit(const T& v){std::cout<<std::boolalpha<<std::setprecision(17)<<v;}",'void cf_emit(const string& s){cout<<char(34);for(unsigned char c:s){if(c<32) cout<<"\\\\u00"<<hex<<setw(2)<<setfill(char(48))<<int(c)<<dec;else {if(c==34 || c==92)cout<<char(92);cout<<c;}}cout<<char(34);}','template<class T> void cf_emit(const vector<T>& a){cout<<"[";bool first=true;for(const T& x:a){if(!first)cout<<",";cf_emit(x);first=false;}cout<<"]";}'].join(`
`),ct=["struct Solution;","trait CfJson {fn cf_json(&self)->String;}","macro_rules! cf_scalar {($t:ty)=>{impl CfJson for $t {fn cf_json(&self)->String {self.to_string()}}};}","cf_scalar!(i32); cf_scalar!(bool); cf_scalar!(f64);",`impl CfJson for String {fn cf_json(&self)->String {let mut s=String::from("\\""); for c in self.chars(){match c {'"'|'\\\\'=>{s.push('\\\\');s.push(c)}, c if (c as u32)<32=>s.push_str(&format!("\\\\u{:04x}",c as u32)), _=>s.push(c)}} s.push('"');s}}`,'impl<T:CfJson> CfJson for Vec<T>{fn cf_json(&self)->String {format!("[{}]",self.iter().map(|x|x.cf_json()).collect::<Vec<_>>().join(","))}}'].join(`
`);function ft(t,e){if(/\/\*|\\\r?\n|R"|@"|"""|r#*"/.test(e))return e;let r=t==="rust"?/^(\s*let\s+(?:mut\s+)?)(\w+)(\s*(?::\s*(?:i32|usize|bool|f64))?\s*=\s*)([^;{}"']+);(\s*)$/:/^(\s*(?:int|double|bool)\s+)(\w+)(\s*=\s*)([^;{}"']+);(\s*)$/;return e.split(`
`).map((n,o)=>n.replace(r,(s,a,i,u,d,h)=>{let c="L"+(o+1)+" "+i;if(t==="rust"){let g=u.includes(":")||/^-?\d+(?:i32|usize)?$|^(true|false)$/.test(d.trim())?' = {}", cf_value':'"';return a+i+u+"{ let cf_value = "+d+'; if cf_tick() { println!("[step] '+c+g+"); } cf_value };"+h}return t==="csharp"?a+i+u+'CfTrace.Value("'+c+'", '+d+");"+h:a+i+u+'cf_value("'+c+'", ('+d+"));"+h})).join(`
`)}function M(t,e,r,n=!1){if(t==="c")return Je(e,r,n);if(t==="go")return qe(e,r,n);if(t==="elixir")return De(e,r);if(t==="java"||t==="crystal")return ke(t,e,r,n);if(!Object.hasOwn(Fe,t)||!/^[A-Za-z_]\w*$/.test(r?.functionName||"")||!r.tests?.length)return null;let o=r.params||[];if([...o,r.returns].some(d=>!d||!/^(integer|string|double|boolean)(\[\])*$/.test(d.type)))return null;let s=r.functionName,a=t==="rust"?s.replace(/[A-Z]/g,d=>"_"+d.toLowerCase()):t==="csharp"?s[0].toUpperCase()+s.slice(1):s;if(!new RegExp("\\b"+a+"\\s*\\(").test(e))return null;let i=[];for(let d of r.tests){if(d.args?.length!==o.length)return null;let h;try{h=o.map((y,m)=>Pe(t,y.type,d.args[m]))}catch{return null}let c=h.map((y,m)=>(t==="rust"?"let ":t==="cpp"?"auto ":"var ")+"arg"+m+" = "+y+";").join(`
`),g=o.map((y,m)=>"arg"+m).join(","),f=(t==="rust"?"Solution::":t==="cpp"?"Solution().":"new Solution().")+a+"("+g+")",b=t==="rust"?"let result="+f+'; println!("__CODEFIELD_CASE__{}",result.cf_json());':t==="cpp"?"auto result="+f+'; cout<<"__CODEFIELD_CASE__"; cf_emit(result);cout<<endl;':"var result="+f+';System.Console.WriteLine("__CODEFIELD_CASE__"+CfOutput.Json(result));';i.push(`{
`+c+`
`+b+`
}`)}let u=n?ft(t,e):e;return t==="cpp"?lt+`
static int cf_count=0; template<class T> T cf_value(const char* label,T v){if(cf_count++<120)cout<<"[step] "<<label<<" = "<<v<<endl;return v;}
`+u+`
int main(){`+i.join(`
`)+"}":t==="rust"?ct+`
fn cf_tick()->bool{use std::sync::atomic::{AtomicUsize,Ordering}; static N:AtomicUsize=AtomicUsize::new(0); N.fetch_add(1,Ordering::Relaxed)<120}
`+u+`
fn main(){`+i.join(`
`)+"}":`using System;
using System.Collections.Generic;
using System.Linq;
`+u+`
static class CfTrace {static int count;public static T Value<T>(string label,T value){if(count++<120)Console.WriteLine("[step] "+label+" = "+value);return value;}}
static class CfOutput {public static string Json(object v){if(v is string s)return ((char)34)+System.Text.Json.JsonEncodedText.Encode(s).ToString()+((char)34);if(v is System.Collections.IEnumerable seq)return "["+string.Join(",",seq.Cast<object>().Select(Json))+"]";if(v is bool b)return b?"true":"false";return System.Convert.ToString(v,System.Globalization.CultureInfo.InvariantCulture);}}
class CfProgram {static void Main(){`+i.join(`
`)+"}}"}var dt=`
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
`,pt=`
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
`;function W(t,e,r,{trace:n=!0,instrument:o=null}={}){if(e=R(t,e),!["ruby","python"].includes(t)||!r?.tests?.length||!Array.isArray(r.params))return null;let s=t==="python",a=s?`from typing import *
from collections import *
`:"",i=n&&o?o(t,e):e,u=r.params.map(v=>v.type),d=r.returns?.type||"",h=v=>v==="TreeNode"||v==="ListNode",c=[...u,d].some(h);if([...u,d].some(v=>/Node|NestedInteger/.test(v)&&!h(v)))return null;let g=r.functionName;if(!/^[a-zA-Z_]\w*$/.test(g))return null;let f=JSON.stringify(r.tests.map(v=>v.args));if(s)return a+(c?dt:"")+i+`
import json as __cf_json
__cf_call = getattr(Solution(), `+JSON.stringify(g)+') if "Solution" in globals() else globals()['+JSON.stringify(g)+`]
for __cf_case in __cf_json.loads(`+JSON.stringify(f)+`):
    __cf_args = `+(c?"[__cf_node_arg(v,t) for v,t in zip(__cf_case,"+JSON.stringify(u)+")]":"__cf_case")+`
    print("__CODEFIELD_CASE__" + __cf_json.dumps(`+(c?"__cf_node_result(__cf_call(*__cf_args),"+JSON.stringify(d)+")":"__cf_call(*__cf_args)")+"))";let y="JSON.parse(["+[...new TextEncoder().encode(f)].join(",")+'].pack("C*").force_encoding("UTF-8"))',m="method(:"+g.replace(/[A-Z]/g,v=>"_"+v.toLowerCase())+").call(*__cf_args)";return`require "json"
`+(c?pt:"")+i+`
`+y+`.each do |__cf_case|
  __cf_args = __cf_case`+(c?".zip("+JSON.stringify(u)+").map { |v,t| __cf_node_arg(v,t) }":"")+`
  puts "\\n__CODEFIELD_CASE__" + JSON.generate(`+(c?"__cf_node_result("+m+","+JSON.stringify(d)+")":m)+`)
end`}function Re(t,e,r,n=!1){let o=(t.output||"").split(/\r?\n/),s=[],a=[];for(let c of o){if(!c.startsWith("__CODEFIELD_CASE__")){c&&a.push(c);continue}let g=e[s.length];if(g)try{let f=JSON.parse(c.slice(18)),b=g.known===!1?null:D(f,g.expected,r,n);s.push({actual:f,passed:b,expected:g.expected,input:g.args})}catch{return{verdict:"Could not read example output",text:a.join(`
`)}}}let i=s.filter(c=>c.passed!==null),u=i.filter(c=>c.passed).length,d=t.ok?`${u}/${i.length} known examples pass${s.length<e.length?" \xB7 incomplete":""}`:"Execution failed",h=s.map((c,g)=>`Example ${g+1} \xB7 ${c.passed===null?"self-check":c.passed?"passes":"needs work"}
Input ${JSON.stringify(c.input)}
Returned ${JSON.stringify(c.actual)}${c.passed===null?"":`
Expected `+JSON.stringify(c.expected)}`).join(`

`);return{verdict:d,text:[h,a.join(`
`),t.error].filter(Boolean).join(`

`).slice(0,24e3),results:s}}function mt(t,e,r,n=!1){return["rust","c","cpp","csharp","java","crystal","go","elixir"].includes(t)?M(t,e,r,n):W(t,e,r,{trace:!1})}function gt(t,e){if(!t||!e)return 0;let r=t.indexOf(e);if(r>=0)return t.slice(0,r).split(`
`).length-1;let n=e.split(`
`),o=/^\s*(?:import|from|#include|using|package|require|use)\b/;for(let s=n.length-1;s>=0;s-=1){let a=n[s].trim();if(a.length<12||o.test(a))continue;let i=t.indexOf(a);if(i<0||t.indexOf(a,i+a.length)>=0)continue;let u=t.slice(0,i).split(`
`).length-1;return Math.max(0,u-s)}return 0}function Me(t,e,r,n=!1){let o=mt(t,e,r,n);return o?{source:o,lineOffset:gt(o,e)}:null}var ht=/^\[(?:step|line) (\d+)\] (.*)$/;function _t(t,e,r){let n=e[r];if(!n||n.event!=="line")return null;let o=String(t??"").replace(/\r\n?/g,`
`).split(`
`),s=o[n.line-1]||"",a=s.match(/^\s*(if|elsif|unless|while|until)\b(.*)$/);if(!a||/\bthen\b\s*\S/.test(a[2])||a[1]!=="elsif"&&/:\s*\S/.test(a[2]))return null;let i=null;for(let f=r+1;f<e.length;f+=1)if(e[f].line!==n.line){i=e[f];break}if(!i)return null;let u=o[i.line-1]||"",d=(s.match(/^\s*/)||[""])[0].length,h=(u.match(/^\s*/)||[""])[0].length;return{truth:!/^\s*(?:else|elsif|end|\})\b/.test(u)&&h>d,text:s.trim().replace(/\s+/g," ")}}function yt(t,e="",r=""){let n=Array.isArray(t)?t:String(t??"").split(/\r?\n/),o=[],s=null,a=e==="ruby";for(let i of n){if(String(i).startsWith("__CODEFIELD_CASE__"))break;let u=ht.exec(String(i));if(!u){let b=String(i);s&&b.trim()&&(s.outputDelta=(s.outputDelta||"")+b+`
`);continue}let d;try{d=JSON.parse(u[2])}catch{continue}if(!d||typeof d!="object"||Array.isArray(d))continue;let h=a?"line":"assignment",c,g=[];for(let[b,y]of Object.entries(d)){if(b==="Return"){h="return",c=y;continue}if(b==="Iteration"){h="iteration",c=y;continue}if(b==="Condition"){h="condition",c=y;continue}g.push({name:b,value:y})}let f={line:Number(u[1]),event:h,variables:g,...a&&h==="line"?{semantics:"before"}:{},...c===void 0?{}:{result:c}};if(o.push(f),s=f,o.length>=120)break}if(!a&&e!=="python")return o;for(let i=0;i<o.length;i+=1){let u=_t(r,o,i);u&&(o[i]={...o[i],event:"condition",result:u.truth})}return o}function We(t,e,r,n={}){let o=yt(t,e,r);return o.length?he({language:e,source:r,rawSteps:o,limits:{steps:120,...n.limits||{}}}):null}var F={"two-sum":{title:"Break ties",description:"Several pairs may work. Return the lexicographically smallest pair of increasing indices, or an empty array when none exists.",tests:[{args:[[1,3,4,6],7],expected:[0,3]},{args:[[2,2,2],4],expected:[0,1]},{args:[[1,2],8],expected:[]}]},"contains-duplicate":{title:"Nearby repeat",description:"Return true only if equal values occur at indices at most two places apart.",tests:[{args:[[1,2,3,1]],expected:!1},{args:[[1,2,1]],expected:!0},{args:[[1,2,3,1,1]],expected:!0},{args:[[]],expected:!1}]},"climbing-stairs":{title:"No consecutive doubles",description:"Count paths using steps of one or two, with no consecutive two-step jumps. There is one empty path at zero.",tests:[{args:[0],expected:1},{args:[3],expected:3},{args:[4],expected:4},{args:[5],expected:6}]},"maximum-subarray":{title:"Circular array",description:"A nonempty contiguous run may wrap once from the end to the beginning. Each position can be used at most once.",tests:[{args:[[5,-3,5]],expected:10},{args:[[-4,-2,-6]],expected:-2},{args:[[3,2,1]],expected:6}]},"best-time-to-buy-and-sell-stock":{title:"Two trades",description:"Maximize profit with at most two completed trades. Sell before buying again.",tests:[{args:[[3,3,5,0,0,3,1,4]],expected:6},{args:[[1,2,3,4]],expected:3},{args:[[5,4,3]],expected:0}]},"valid-parentheses":{title:"Quoted brackets",description:"Ignore brackets inside double quotes. Inputs contain brackets, letters and quotes without escapes. An unclosed quote is invalid.",tests:[{args:['("[")'],expected:!0},{args:['["}"]'],expected:!0},{args:['["'],expected:!1},{args:["(]"],expected:!1}]},"move-zeroes":{title:"Move nonpositives",description:"Return the positive values first and all zero or negative values last. Preserve the order within both groups.",tests:[{args:[[0,-2,3,0,-1,2]],expected:[3,2,0,-2,0,-1]},{args:[[-3,0]],expected:[-3,0]},{args:[[]],expected:[]}]},"product-of-array-except-self":{title:"Exclude neighbors",description:"For each index, return the product excluding that index and its immediate neighbors. The empty product is one.",tests:[{args:[[2,3,4,5]],expected:[20,5,2,6]},{args:[[7]],expected:[1]},{args:[[0,1,2]],expected:[2,1,0]}]},"binary-search":{title:"First occurrence",description:"The sorted input may contain duplicates. Return the first matching index, or -1 if absent.",tests:[{args:[[1,2,2,2,5],2],expected:1},{args:[[3,3,3],3],expected:0},{args:[[1,2,4,4],3],expected:-1},{args:[[],5],expected:-1},{args:[[-4,-4,0,9],9],expected:3}]},"valid-anagram":{title:"Unicode characters",description:"Strings can contain any Unicode characters, including emoji. Compare characters exactly, including case.",tests:[{args:["\xE9a","a\xE9"],expected:!0},{args:["\u{1F600}a\u{1F600}","\u{1F600}\u{1F600}a"],expected:!0},{args:["\u{1F600}a","\u{1F601}a"],expected:!1},{args:["aA","aa"],expected:!1},{args:["",""],expected:!0}]}};function Ve(t,e){if(t==="c")return Ie(e);if(t==="java"||t==="crystal")return Y(t,e);if(!["rust","cpp","csharp"].includes(t)||!e?.functionName)return"";let r={integer:["i32","int","int"],string:["String","string","string"],boolean:["bool","bool","bool"],double:["f64","double","double"]},n=["rust","cpp","csharp"].indexOf(t);function o(u){if(u.endsWith("[]")){let d=o(u.slice(0,-2));return d&&["Vec<"+d+">","vector<"+d+">",d+"[]"][n]}return r[u]?.[n]}if([...e.params,e.returns].some(u=>!o(u.type)))return"";let s=o(e.returns.type),a=e.functionName,i=e.params.map(u=>n===0?u.name+": "+o(u.type):o(u.type)+" "+u.name).join(", ");return n===0?`impl Solution {
    pub fn `+a.replace(/[A-Z]/g,u=>"_"+u.toLowerCase())+"("+i+") -> "+s+` {
        todo!()
    }
}`:n===1?`class Solution {
public:
    `+s+" "+a+"("+i+`) {
        return {};
    }
};`:`public class Solution {
    public `+s+" "+a[0].toUpperCase()+a.slice(1)+"("+i+`) {
        throw new NotImplementedException();
    }
}`}var bt={javascript:["javascript"],ruby:["ruby"],python:["python","python3"],rust:["rust"],c:["c"],cpp:["cpp"],csharp:["csharp"],java:["java"],crystal:["crystal"],go:["go","golang"],elixir:["elixir"]},xt={rust:{integer:"0",double:"0.0",boolean:"false",string:"String::new()","integer[]":"Vec::new()","double[]":"Vec::new()","string[]":"Vec::new()"},java:{integer:"0",double:"0.0",boolean:"false",string:'""',"integer[]":"new int[0]","double[]":"new double[0]","string[]":"new String[0]"},csharp:{integer:"0",double:"0.0",boolean:"false",string:'""',"integer[]":"Array.Empty<int>()","double[]":"Array.Empty<double>()","string[]":"Array.Empty<string>()"},go:{integer:"0",double:"0.0",boolean:"false",string:'""',"integer[]":"nil","double[]":"nil","string[]":"nil"}};function vt(t,e,r){let n=xt[e];if(!n||!/\{\s*\}/.test(t))return t;let o=n[r],s="return "+o+";";return o||(s=e==="rust"?"todo!()":e==="go"?'panic("todo")':'throw new Error("todo");'),t.replace(/\{\s*\}/,"{ "+s+" }")}function Ue(t,e,r){let n=bt[r]||[r],o=Object.keys(t.snippets||{}).length>0,s=n.map(i=>t.snippets?.[i]).find(Boolean)||(!o&&r==="javascript"?t.starter:"");if(s)return vt(s,r,e?.returns?.type);if(!e?.functionName||!/^[A-Za-z_]\w*$/.test(e.functionName))return"";let a=(e.params||[]).map(i=>i.name);if(a.some(i=>!/^[A-Za-z_]\w*$/.test(i)))return"";if(r==="elixir")return`defmodule Solution do
  def `+e.functionName.replace(/[A-Z]/g,i=>"_"+i.toLowerCase())+"("+a.join(", ")+`) do
    raise "Implement solution"
  end
end`;if(r==="go"){let i=u=>u.endsWith("[]")?"[]"+i(u.slice(0,-2)):{integer:"int",double:"float64",boolean:"bool",string:"string"}[u]||"";return[...e.params,e.returns].some(u=>!i(u.type)||i(u.type).endsWith("[]"))?"":"func "+e.functionName+"("+e.params.map(u=>u.name+" "+i(u.type)).join(", ")+") "+i(e.returns.type)+` {
    panic("Implement solution")
}`}return r==="ruby"?"def "+e.functionName.replace(/[A-Z]/g,i=>"_"+i.toLowerCase())+"("+a.join(", ")+`)
  # Write your solution here
end`:r==="python"?`class Solution:
    def `+e.functionName+"(self"+(a.length?", "+a.join(", "):"")+`):
        # Write your solution here
        pass`:Ve(r,e)}globalThis.__cfRouteStyles?.ensureLazy&&await globalThis.__cfRouteStyles.ensureLazy();var Ge="codefield.practice.v1";function Ze(t,e,r=!1){return t+(e==="javascript"?"":":"+e)+(r?":harder":"")}function Be(){try{return JSON.parse(localStorage.getItem(Ge)||"{}")}catch{return{}}}function St(t,e){return{slug:t.slug,title:t.title,number:t.number??t.questionFrontendId??null,difficulty:t.difficulty||"",variant:!!e}}function Nt(t,e,r){try{let n=G(),o=ce(n,t.slug,r);return o?de(n,o.id,"draft."+le(e))?.code??null:null}catch{return null}}function wt(t,e,r,n){try{let o=G();pe(o,St(t,r),e,n),fe(o)}catch{}}function pr({editor:t,language:e,changeLanguage:r,backup:n,restore:o}){let s=null,a=null,i=null,u=0,d=null,h=null,c=new Set,g=l=>["rust","cpp","csharp","java","crystal","go","elixir"].includes(l),f=document.createElement("section");f.className="playground-problem panel",f.hidden=!0,f.innerHTML='<div><strong></strong><p></p></div><div class="problem-handoff-actions"><button type="button" data-check>Check examples</button><button type="button" data-remote hidden>Enable remote auto-check</button><a data-return>Continue in practice \u2192</a><button type="button" data-close>Close problem</button></div><pre role="status"></pre><details data-trace hidden><summary>Live trace</summary><div class="trace-navigation"><button type="button" data-prev aria-label="Previous trace step">\u2190</button><span role="status"></span><button type="button" data-next aria-label="Next trace step">\u2192</button></div><pre></pre></details>',document.querySelector(".learning-shortcuts").after(f);let b=f.querySelector("strong"),y=f.querySelector("p"),m=f.querySelector("pre"),v=f.querySelector("[data-return]"),I=f.querySelector("[data-trace]"),te=I.querySelector("pre"),re=I.querySelector("span"),L=[],k=0;function Ke(l){let p=t();if(!p)return;let _=p.getValue().split(`
`);if(!Number.isInteger(l)||l<1||l>_.length)return;let w=_.slice(0,l-1).reduce((x,S)=>x+S.length+1,0);p.selectRange(w,w+_[l-1].length)}function ne(){L=[],k=0,I.hidden=!0,te.textContent="";let l=t();l?.setTrace?.(null),l?.setTraceSteps?.([],0)}function He(l,p){let _=t();if(!_?.setTraceSteps)return;let w=We(l,Qe(),p);_.setTrace(w),_.setTraceSteps(w?.steps||[],0,x=>{let S=w?.steps?.[x];S?.line&&Ke(S.line)})}function Qe(){return s?.language||e()}function Xe(l){te.textContent=l,L=l.split(`
`).flatMap(p=>{let _=/^\[(?:line (\d+)|step (\d+)\]|step\] L(\d+))/.exec(p);return _?[{line:Number(_[1]||_[2]||_[3]),text:p}]:[]}),k=0,I.hidden=!l.trim(),re.textContent=L.length?L.length+" observed steps":"Program output"}function se(){let l=L[k];if(!l)return;re.textContent=k+1+" / "+L.length+" \xB7 "+l.text;let p=t(),_=p.getValue().split(`
`);if(l.line<1||l.line>_.length)return;let w=_.slice(0,l.line-1).reduce((x,S)=>x+S.length+1,0);p.selectRange(w,w+_[l.line-1].length)}I.querySelector("[data-prev]").onclick=()=>{k=Math.max(0,k-1),se()},I.querySelector("[data-next]").onclick=()=>{k=Math.min(L.length-1,k+1),se()};function V(){if(!s||e()!==s.language)return!1;try{let l=t().getValue(),p=Be();return p.drafts??={},p.drafts[Ze(s.problem.slug,s.language,s.variant)]=l,localStorage.setItem(Ge,JSON.stringify(p)),wt(s.problem,s.language,s.variant,l),!0}catch{return m.textContent="Could not save this draft. Copy it before leaving.",!1}}function Ye(){if(!(h||s)){try{let l=JSON.parse(sessionStorage.getItem("codefield.playground.freeplay")||"null");if(l&&typeof l.code=="string"){h=l;return}}catch{}h={language:e(),code:t().getValue()}}}function et(){let l=h;h=null;try{sessionStorage.removeItem("codefield.playground.freeplay")}catch{}return!l||typeof l.code!="string"?!1:(e()!==l.language&&r(l.language),t().setValue(l.code),t().focus(),!0)}function tt(){V(),u++,clearTimeout(d),a?.dispose(),a=null,i?.abort(),i=null,s=null,f.hidden=!0;let l=new URL(location.href);l.searchParams.delete("problem"),l.searchParams.delete("language"),l.searchParams.delete("variant"),history.replaceState(null,"",l),et()&&(o?.(),m.textContent="Free-play draft restored.")}async function oe(l,p,_){Ye();let w=++u;clearTimeout(d),a?.dispose(),a=null,i?.abort(),i=null,ne(),f.querySelector("[data-check]").disabled=!1;try{let x=await _e("problem",{slug:l});if(w!==u)return;let S=Ee(x),J=Be();_=_&&!!F[x.slug],_&&(S.tests=F[x.slug].tests.map(B=>({...B,known:!0})));let $=J.drafts?.[Ze(x.slug,p,_)]??Nt(x,p,_)??Ue(x,S,p);n("Before opening "+x.title),s=null,e()!==p&&r(p),t().setValue($),s={problem:x,plan:S,language:p,variant:_},b.textContent=x.title+(_?" \xB7 "+F[x.slug].title:""),y.textContent=_?F[x.slug].description:ye(x.content||"").slice(0,1800),v.href="./problems-v2.html?mode=problem&p="+encodeURIComponent(x.slug)+"&language="+encodeURIComponent(p)+(_?"&variant=harder":""),f.querySelector("[data-check]").textContent=g(p)?"Check examples remotely":"Check examples",f.querySelector("[data-remote]").hidden=!g(p)||c.has(p),j(m),m.textContent=S.tests.length?g(p)&&!c.has(p)?"Enable remote auto-check to send your code to the compiler as you pause.":"Checking published examples after you pause\u2026":"Open the problem in practice to load supported examples.";let O=new URL(location.href);O.searchParams.set("problem",x.slug),O.searchParams.set("language",p),_?O.searchParams.set("variant","harder"):O.searchParams.delete("variant"),history.replaceState(null,"",O),f.hidden=!1,t().focus(),U()}catch(x){f.hidden=!1,b.textContent="Could not open problem",m.textContent=x.message}}function U(){if(clearTimeout(d),!s?.plan.tests.length)return;let l=g(s.language);l&&!c.has(s.language)||(d=setTimeout(ie,l?3500:1500))}async function ie(){if(!s)return;a?.dispose(),a=null,i?.abort(),i=null;let l=s,p=t().getValue(),_=++u;if(!l.plan.tests.length){j(m),m.textContent="No runnable published examples are available for this problem.";return}j(m),m.textContent="Checking published examples\u2026",f.querySelector("[data-check]").disabled=!0;try{let{instrumentPracticeJavaScript:w,instrumentInterpreted:x}=await import("./route-chunk-SEETZNGX.js"),S,J,z="",$=[];if(l.language==="javascript"){a?.dispose(),a=je();let N=await a.run({code:w(p,!0).code,functionName:l.plan.functionName,params:l.plan.params,returns:l.plan.returns,tests:l.plan.tests.map(C=>({args:C.args,expected:C.known===!1?void 0:C.expected})),unordered:l.plan.unordered===!0});J=N.report.loadError,S=N.results,z=S.flatMap((C,E)=>["Example "+(E+1),...C.logs||[]]).join(`
`),$=S?.[0]?.logs||[]}else{i=new AbortController;let N=g(l.language)?Me(l.language,p,l.plan,!0):null,C=N?.source||(g(l.language)?M(l.language,p,l.plan,!0):W(l.language,p,l.plan,{instrument:(q,rt)=>x(q,rt,!0)}));if(!C){m.textContent="This signature needs a custom test call. Continue in practice for more options.";return}let E=await H(l.language,C,{signal:i.signal});if(N?.lineOffset&&(E=K(E,N.lineOffset,l.language)),_!==u||s!==l||p!==t().getValue())return;if(!E.ok){let q=xe(m,E,l.language);q||(m.textContent=me(E)||E.error||"Execution failed."),q?.line&&t().showErrorLine?.(q.line),q&&be(m);return}j(m),t().clearErrorLine?.();let P=Re(E,l.plan.tests,l.plan.returns?.type,l.plan.unordered===!0);J=P.results?null:P.verdict,S=P.results,z=P.text,$=(E.output||"").split(/\r?\n/)}if(_!==u||s!==l||p!==t().getValue())return;if(J){j(m),m.textContent=J;return}Xe(z),He($,p),j(m),t().clearErrorLine?.();let O=S.filter(N=>N.passed!==null),B=O.filter(N=>N.passed).length;m.textContent=B+"/"+O.length+` published examples pass
`+S.map((N,C)=>"Example "+(C+1)+" \xB7 "+(N.passed===null?"self-check":N.passed?"passes":"needs work")+" \xB7 returned "+JSON.stringify(N.actual)+(N.passed===!1?" \xB7 expected "+JSON.stringify(N.expected):"")).join(`
`)}catch(w){_===u&&(j(m),m.textContent=w.message)}finally{_===u&&(f.querySelector("[data-check]").disabled=!1)}}f.querySelector("[data-check]").onclick=()=>{clearTimeout(d),ie()},f.querySelector("[data-remote]").onclick=()=>{s&&(c.add(s.language),f.querySelector("[data-remote]").hidden=!0,j(m),m.textContent="Remote auto-check enabled for "+s.language+".",U())},f.querySelector("[data-close]").onclick=tt,v.onclick=l=>{if(!V()){l.preventDefault();return}};let Z=new URLSearchParams(location.search),ae=Z.get("problem"),ue=Z.get("language");return ae&&["javascript","ruby","python","rust","cpp","csharp","java","crystal","go","elixir"].includes(ue)&&oe(ae,ue,Z.get("variant")==="harder"),{onEdit(){s&&(u++,a?.dispose(),a=null,i?.abort(),i=null,ne(),f.querySelector("[data-check]").disabled=!1,V(),j(m),m.textContent=g(s.language)&&!c.has(s.language)?"Draft saved. Enable remote auto-check to send code to the compiler as you pause.":"Draft saved. Checking examples after you pause\u2026",U())},onLanguageChange(){if(s&&e()!==s.language){let{problem:l,variant:p}=s,_=e();s=null,u++,clearTimeout(d),a?.dispose(),a=null,i?.abort(),i=null,queueMicrotask(()=>oe(l.slug,_,p))}}}}export{pr as initPlaygroundProblem};
