import{a as f}from"./route-chunk-UR33CDVL.js";var m=/^[A-Za-z_$][\w$]*$/;function p(t){if(!t)return null;try{let e=typeof t=="string"?JSON.parse(t):t;return!e||!m.test(e.name||"")||!Array.isArray(e.params)?null:{name:e.name,params:e.params.map(n=>({name:String(n.name||"arg"),type:String(n.type||"integer")})),returns:{type:String(e.return?.type||e.returns?.type||"integer")}}}catch{return null}}var a=t=>{let e=String(t).trim();return e.startsWith('"')&&e.endsWith('"')||e.startsWith("'")&&e.endsWith("'")?e.slice(1,-1).replace(/\\"/g,'"').replace(/\\'/g,"'").replace(/\\n/g,`
`).replace(/\\\\/g,"\\"):e};function h(t,e="integer"){let n=String(t??"").trim();if(!n)return null;if(e.endsWith("[]")||e==="ListNode"||e==="TreeNode")try{return JSON.parse(n.replace(/\bNone\b/g,"null").replace(/\btrue\b/g,"true").replace(/\bfalse\b/g,"false"))}catch{return null}switch(e){case"integer":return Number.parseInt(n,10);case"double":return Number.parseFloat(n);case"boolean":return n==="true";case"character":return a(n).slice(0,1);case"string":return a(n);default:return a(n)}}function v(t,e=[]){let n=String(t||"").split(`
`).map(o=>o.trim()).filter(Boolean);if(!e.length)return[];let s=[];for(let o=0;o+e.length<=n.length;o+=e.length)s.push(e.map((l,r)=>h(n[o+r],l.type)));return s}var g=t=>{let e=[...t];for(;e.length&&e.at(-1)===null;)e.pop();return e};function d(t,e,n="",s=!1){if(n==="TreeNode"&&Array.isArray(t)&&Array.isArray(e))return d(g(t),g(e),"");if(n==="double")return typeof t=="number"&&typeof e=="number"&&Number.isFinite(t)&&Number.isFinite(e)&&Math.abs(t-e)<=1e-5*Math.max(1,Math.abs(e));if(Array.isArray(e)){if(!Array.isArray(t)||t.length!==e.length)return!1;let o=n.replace(/\[\]$/,"");if(s){let l=new Set;return e.every(r=>{for(let u=0;u<t.length;u+=1)if(!l.has(u)&&d(t[u],r,o,!1))return l.add(u),!0;return!1})}return e.every((l,r)=>d(t[r],l,o,!1))}return e===null?t==null:typeof e=="number"?typeof t=="number"&&t===e:t===e}function _(t={}){if(t.unordered===!0)return!0;if(t.unordered===!1)return!1;let e=[t.content,t.statement,t.description,t.title].filter(n=>typeof n=="string").join(" ");return/\b(?:in\s+)?any\s+order\b/i.test(e)}function b(t){if(Array.isArray(t.tests)&&t.tests.length){let r=p(t.meta);return{tests:t.tests.map(u=>({args:u.args,expected:u.expected,known:!0})),functionName:t.functionName||r?.name||"",params:t.params||r?.params||[],returns:t.returns||r?.returns||{type:"integer"},unordered:_(t),note:""}}let e=p(t.meta);if(!e)return{tests:[],functionName:"",params:[],returns:{type:"integer"},unordered:!1,note:"This problem has no machine-readable signature, so there are no runnable examples."};let n=v(t.exampleTestcases,e.params),s=(t.examples||[]).map(r=>r.output),o=n.map((r,u)=>{let i=s[u];return{args:r,expected:i===void 0?void 0:h(i,e.returns.type),known:i!==void 0,printed:i===void 0?"":String(i)}}),l=o.length?s.length<o.length?`${o.length} examples found; ${o.length-s.length} have no published output and are shown for self-checking.`:"":"LeetCode did not publish runnable examples for this problem.";return{tests:o,functionName:e.name,params:e.params,returns:e.returns,unordered:_(t),note:l}}function x({code:t,functionName:e,params:n=[],returns:s={type:"integer"},tests:o=[],id:l=0,boundedLogs:r=!1,unordered:u=!1}){if(t=f("javascript",t),!m.test(e||""))throw new Error("This problem does not expose a callable function.");return`"use strict";
const __id = ${Number(l)||0};
const __tests = ${JSON.stringify(o)};
const __params = ${JSON.stringify(n)};
const __returnType = ${JSON.stringify(s.type||"integer")};
const __name = ${JSON.stringify(e)};
const __unordered = ${!!u};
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
      ${r?"if (logs.length === 200) logs.push('Further console output omitted.'); if (logs.length > 200) return;":""}
      const line=args.map(item => {
        if(typeof item==='string')return item;
        try{return JSON.stringify(item) ?? String(item);}catch{return String(item);}
      }).join(' ');
      logs.push(${r?"line.slice(0,2000)":"line"});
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
}`}function w({timeoutMs:t=8e3}={}){let e=null,n=0,s=new Map,o=()=>e||(e=new Worker("./javascript-worker.js",{type:"module"}),e.onmessage=l=>{let r=l.data;if(r.type!=="judge")return;let u=s.get(r.id);s.delete(r.id),u&&(clearTimeout(u.timer),u.resolve({report:r.report,results:r.results||[]}))},e.onerror=()=>{for(let[l,r]of s)clearTimeout(r.timer),r.resolve({report:{ok:!1,loadError:"The JavaScript worker crashed."},results:[]}),s.delete(l);e?.terminate(),e=null},e);return{run(l){let r=++n,u;try{u=x({...l,id:r})}catch(i){return Promise.resolve({report:{ok:!1,loadError:i.message},results:[]})}return new Promise(i=>{let c=setTimeout(()=>{s.delete(r),e?.terminate(),e=null,i({report:{ok:!1,loadError:"Stopped after 8 seconds. Check for an infinite loop."},results:[]})},t);s.set(r,{resolve:i,timer:c});try{o().postMessage({type:"judge",id:r,source:u})}catch(y){clearTimeout(c),s.delete(r),i({report:{ok:!1,loadError:y.message},results:[]})}})},dispose(){for(let[l,r]of s)clearTimeout(r.timer),r.resolve({report:{ok:!1,loadError:"Runner closed."},results:[]}),s.delete(l);e?.terminate(),e=null}}}export{d as a,b,w as c};
