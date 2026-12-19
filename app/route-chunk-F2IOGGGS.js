import{a as m}from"./route-chunk-2EDS3P3C.js";var c=Object.freeze({outputChars:2e5,runMs:1e4,startMs:6e4,practiceRunMs:8e3,compileMs:45e3});function h(t=c.outputChars){return`Output limit reached (${(Number.isFinite(t)&&t>0?Math.floor(t):c.outputChars).toLocaleString("en-US")} characters). Run stopped.`}function _(t=c.practiceRunMs){let e=Math.max(.1,(Number.isFinite(t)&&t>0?t:c.practiceRunMs)/1e3);return`Stopped after ${Number.isInteger(e)?String(e):e.toFixed(1)} seconds. Check for an infinite loop.`}function T(){return"Run stopped."}function M({hasOutput:t=!1}={}){return t?"STOPPED \xB7 PREVIOUS RESULT KEPT":""}var N=/^[A-Za-z_$][\w$]*$/;function y(t){if(!t)return null;try{let e=typeof t=="string"?JSON.parse(t):t;return!e||!N.test(e.name||"")||!Array.isArray(e.params)?null:{name:e.name,params:e.params.map(r=>({name:String(r.name||"arg"),type:String(r.type||"integer")})),returns:{type:String(e.return?.type||e.returns?.type||"integer")}}}catch{return null}}var p=t=>{let e=String(t).trim();return e.startsWith('"')&&e.endsWith('"')||e.startsWith("'")&&e.endsWith("'")?e.slice(1,-1).replace(/\\"/g,'"').replace(/\\'/g,"'").replace(/\\n/g,`
`).replace(/\\\\/g,"\\"):e};function b(t,e="integer"){let r=String(t??"").trim();if(!r)return null;if(e.endsWith("[]")||e==="ListNode"||e==="TreeNode")try{return JSON.parse(r.replace(/\bNone\b/g,"null").replace(/\btrue\b/g,"true").replace(/\bfalse\b/g,"false"))}catch{return null}switch(e){case"integer":return Number.parseInt(r,10);case"double":return Number.parseFloat(r);case"boolean":return r==="true";case"character":return p(r).slice(0,1);case"string":return p(r);default:return p(r)}}function S(t,e=[]){let r=String(t||"").split(`
`).map(o=>o.trim()).filter(Boolean);if(!e.length)return[];let u=[];for(let o=0;o+e.length<=r.length;o+=e.length)u.push(e.map((a,s)=>b(r[o+s],a.type)));return u}var x=t=>{let e=[...t];for(;e.length&&e.at(-1)===null;)e.pop();return e};function f(t,e,r="",u=!1){if(r==="TreeNode"&&Array.isArray(t)&&Array.isArray(e))return f(x(t),x(e),"");if(r==="double")return typeof t=="number"&&typeof e=="number"&&Number.isFinite(t)&&Number.isFinite(e)&&Math.abs(t-e)<=1e-5*Math.max(1,Math.abs(e));if(Array.isArray(e)){if(!Array.isArray(t)||t.length!==e.length)return!1;let o=r.replace(/\[\]$/,"");if(u){let a=new Set;return e.every(s=>{for(let n=0;n<t.length;n+=1)if(!a.has(n)&&f(t[n],s,o,!1))return a.add(n),!0;return!1})}return e.every((a,s)=>f(t[s],a,o,!1))}return e===null?t==null:typeof e=="number"?typeof t=="number"&&t===e:t===e}function v(t={}){if(t.unordered===!0)return!0;if(t.unordered===!1)return!1;let e=[t.content,t.statement,t.description,t.title].filter(r=>typeof r=="string").join(" ");return/\b(?:in\s+)?any\s+order\b/i.test(e)}function E(t){if(Array.isArray(t.tests)&&t.tests.length){let s=y(t.meta);return{tests:t.tests.map(n=>({args:n.args,expected:n.expected,known:!0})),functionName:t.functionName||s?.name||"",params:t.params||s?.params||[],returns:t.returns||s?.returns||{type:"integer"},unordered:v(t),note:""}}let e=y(t.meta);if(!e)return{tests:[],functionName:"",params:[],returns:{type:"integer"},unordered:!1,note:"This problem has no machine-readable signature, so there are no runnable examples."};let r=S(t.exampleTestcases,e.params),u=(t.examples||[]).map(s=>s.output),o=r.map((s,n)=>{let i=u[n];return{args:s,expected:i===void 0?void 0:b(i,e.returns.type),known:i!==void 0,printed:i===void 0?"":String(i)}}),a=o.length?u.length<o.length?`${o.length} examples found; ${o.length-u.length} have no published output and are shown for self-checking.`:"":"LeetCode did not publish runnable examples for this problem.";return{tests:o,functionName:e.name,params:e.params,returns:e.returns,unordered:v(t),note:a}}function w({code:t,functionName:e,params:r=[],returns:u={type:"integer"},tests:o=[],id:a=0,boundedLogs:s=!1,unordered:n=!1}){if(t=m("javascript",t),!N.test(e||""))throw new Error("This problem does not expose a callable function.");return`"use strict";
const __id = ${Number(a)||0};
const __tests = ${JSON.stringify(o)};
const __params = ${JSON.stringify(r)};
const __returnType = ${JSON.stringify(u.type||"integer")};
const __name = ${JSON.stringify(e)};
const __unordered = ${!!n};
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
  const __codefieldLog = { chars: 0, limited: false };
  for (let index = 0; index < __tests.length; index++) {
    const test = __tests[index];
    const logs = [];
    const original = console.log;
    console.log = (...args) => {
      const line=args.map(item => {
        if(typeof item==='string')return item;
        try{return JSON.stringify(item) ?? String(item);}catch{return String(item);}
      }).join(' ');
      ${s?`
      const limitError=()=>{const error=new Error(${JSON.stringify(h(c.outputChars))});error.name='OutputLimitError';return error;};
      if (__codefieldLog.limited) throw limitError();
      if (logs.length === 200) logs.push('Further console output omitted.');
      if (logs.length > 200) return;
      const room = ${c.outputChars} - __codefieldLog.chars;
      const text = line.slice(0, 2000);
      if (text.length > room) {
        if (room > 0) { logs.push(text.slice(0, room)); __codefieldLog.chars += room; }
        __codefieldLog.limited = true;
        throw limitError();
      }
      logs.push(text);
      __codefieldLog.chars += text.length;
      `:"logs.push(line);"}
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
}`}function k({timeoutMs:t=c.practiceRunMs}={}){let e=null,r=0,u=new Map,o=(s,{cancelled:n=!1}={})=>{for(let[i,l]of u)clearTimeout(l.timer),l.resolve({report:{ok:!1,loadError:s,...n?{cancelled:!0}:{}},results:[]}),u.delete(i);e?.terminate(),e=null},a=()=>e||(e=new Worker("./javascript-worker.js",{type:"module"}),e.onmessage=s=>{let n=s.data;if(n.type!=="judge")return;let i=u.get(n.id);u.delete(n.id),i&&(clearTimeout(i.timer),i.resolve({report:n.report,results:n.results||[]}))},e.onerror=()=>{e&&o("The JavaScript runtime could not load. Check your connection, then run again.")},e);return{run(s){let n=++r,i;try{i=w({...s,id:n})}catch(l){return Promise.resolve({report:{ok:!1,loadError:l.message},results:[]})}return new Promise(l=>{let g=setTimeout(()=>{if(!u.has(n))return;u.delete(n);let d=_(t);o(d),l({report:{ok:!1,loadError:d,timedOut:!0},results:[]})},t);u.set(n,{resolve:l,timer:g});try{a().postMessage({type:"judge",id:n,source:i})}catch(d){clearTimeout(g),u.delete(n),l({report:{ok:!1,loadError:d.message},results:[]})}})},cancel(s="Run stopped."){u.size&&o(s,{cancelled:!0})},dispose(){o("Runner closed.")}}}export{T as a,M as b,f as c,E as d,k as e};
