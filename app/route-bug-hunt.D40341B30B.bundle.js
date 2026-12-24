import{I as K,h as G,q as me,y as be}from"./route-chunk-C564X5XN.js";import"./route-chunk-H56GQ7ER.js";import{a as le,b as Y,c as he}from"./route-chunk-K4YYRSWG.js";import"./route-chunk-GMMDOGNW.js";import{d as z,l as ce}from"./route-chunk-BRJTCFJC.js";import"./route-chunk-KVK4BI4M.js";import{d as fe,f as pe}from"./route-chunk-LE5TSC4N.js";import"./route-chunk-XF5TYO7P.js";import"./route-chunk-HW4RVHEU.js";import"./route-chunk-5OYKV3IA.js";import"./route-chunk-X5DPJEPD.js";import"./route-chunk-PNKQKP2Z.js";import"./route-chunk-M4OWZMGF.js";import"./route-chunk-2EDS3P3C.js";import{b as ge}from"./route-chunk-QXEK7SRA.js";import"./route-chunk-BMTKM2IB.js";import"./route-chunk-LQQDWXT2.js";import"./route-chunk-OQ2RU2NT.js";import"./route-chunk-MA3NXKG3.js";import"./route-chunk-WY6D22UA.js";import"./route-chunk-BJ355XYV.js";import"./route-chunk-XJSYMS5B.js";import"./route-chunk-V3LI7QBN.js";import"./route-chunk-FNDCP3K7.js";import"./route-chunk-OUIS5XAM.js";import"./route-chunk-WYZ46D6I.js";import"./route-chunk-JWTYL473.js";import"./route-chunk-VTXNIECG.js";import"./route-chunk-C7LIGPNB.js";import"./route-chunk-OBAGAYEQ.js";import"./route-chunk-L6XF7KEB.js";import"./route-chunk-D5KL5I3X.js";import"./route-chunk-OOMBZ5QK.js";import"./route-chunk-M7GFFJDZ.js";import"./route-chunk-INQCH3BG.js";import"./route-chunk-UGI44BVU.js";var x=[{id:"js-off-by-one-sum",title:"The loop that reads past the end",language:"javascript",level:"beginner",minutes:8,brief:"The program should add every number in the list. It prints NaN for a normal list and fails the single-value case too.",functionName:"sumAll",starter:`function sumAll(numbers) {
  let total = 0;
  for (let i = 0; i <= numbers.length; i++) {
    total = total + numbers[i];
  }
  return total;
}`,tests:[{name:"three values",args:[[1,2,3]],expected:6},{name:"one value",args:[[5]],expected:5},{name:"empty list",args:[[]],expected:0}],hints:["Write down the valid indexes for [1, 2, 3]. Does the loop visit any index outside that list?","What is numbers[numbers.length]? Add a console.log for i and numbers[i] if you need to see it.","The condition should stop before the length, not at it."],diagnosis:"The loop uses <=, so the final pass reads numbers[numbers.length], which is one past the end and evaluates to undefined. Adding undefined turns the total into NaN. Use < so the loop visits 0 through length - 1.",diagnosisTerms:["off by one","past the end","length","bound","undefined","less than"],fixed:`function sumAll(numbers) {
  let total = 0;
  for (let i = 0; i < numbers.length; i++) {
    total = total + numbers[i];
  }
  return total;
}`},{id:"js-lexicographic-largest",title:"The largest number that sorts like a string",language:"javascript",level:"beginner",minutes:8,brief:"This should return the largest number. It returns 9 from [10, 9], and it returns strings instead of numbers.",functionName:"largest",starter:`function largest(numbers) {
  return numbers.sort().at(-1);
}`,tests:[{name:"two-digit versus one-digit",args:[[10,9]],expected:10},{name:"mixed magnitudes",args:[[2,100,25]],expected:100},{name:"negatives",args:[[-5,-2]],expected:-2}],hints:["Run [10, 9].sort() in the editor. What are the values and their types now?",'Default sort converts items to strings and compares character by character, so "9" beats "10".',"Pass a comparator: (a, b) => a - b."],diagnosis:'Array sort converts values to strings by default, so [10, 9] is compared as "10" and "9" and "9" wins. at(-1) then returns that string. Pass a numeric comparator, (a, b) => a - b, so the values are ordered as numbers and stay numbers.',diagnosisTerms:["lexicographic","string","comparator","a b","numeric","sort"],fixed:`function largest(numbers) {
  return numbers.sort((a, b) => a - b).at(-1);
}`},{id:"js-missing-return",title:"The answer that falls off the end",language:"javascript",level:"beginner",minutes:6,brief:"The duplicate check is right for lists that contain a duplicate, but unique lists return undefined.",functionName:"hasDuplicate",starter:`function hasDuplicate(numbers) {
  const seen = new Set();
  for (const number of numbers) {
    if (seen.has(number)) {
      return true;
    }
    seen.add(number);
  }
}`,tests:[{name:"all unique",args:[[1,2,3]],expected:!1},{name:"one repeat",args:[[1,2,1]],expected:!0},{name:"empty",args:[[]],expected:!1}],hints:["What does the function return when the loop finishes without finding a duplicate?","There is no explicit return after the loop, so JavaScript returns undefined.","Add return false after the loop. It is the answer for every unique list."],diagnosis:"The function only returns inside the loop. When every value is unique the loop ends and execution falls off the function, so JavaScript returns undefined. Add return false after the loop as the complete answer for the no-duplicate case.",diagnosisTerms:["return false","undefined","after the loop","falls off","missing return"],fixed:`function hasDuplicate(numbers) {
  const seen = new Set();
  for (const number of numbers) {
    if (seen.has(number)) {
      return true;
    }
    seen.add(number);
  }
  return false;
}`},{id:"py-stale-window",title:"The window that never forgets",language:"python",level:"intermediate",minutes:10,brief:"The function should return the length of the longest substring without repeating characters. Repeated text makes the window shrink to one character.",functionName:"longest_unique",starter:`def longest_unique(text):
    seen = set()
    left = 0
    best = 0
    for right, char in enumerate(text):
        while char in seen and left < right:
            left += 1
        seen.add(char)
        best = max(best, right - left + 1)
    return best`,tests:[{name:"a longer run after a repeat",args:["abcadefgh"],expected:8},{name:"pwwkew",args:["pwwkew"],expected:3},{name:"all repeated",args:["bbbbb"],expected:1},{name:"empty",args:[""],expected:0}],hints:["Print text[left] just before left += 1. What happens to that character in seen?","Moving left does not remove anything from the set. The set still contains the character that triggered the shrink.","Remove text[left] from seen before you advance left."],diagnosis:"The window moves left forward but never removes text[left] from seen. The set keeps stale characters, so every later check thinks the window still contains them. Remove text[left] from seen before incrementing left; then the set describes only the current window.",diagnosisTerms:["remove","seen","left","stale","window","set"],fixed:`def longest_unique(text):
    seen = set()
    left = 0
    best = 0
    for right, char in enumerate(text):
        while char in seen:
            seen.remove(text[left])
            left += 1
        seen.add(char)
        best = max(best, right - left + 1)
    return best`},{id:"rb-each-returns-receiver",title:"The block that changed a copy",language:"ruby",level:"beginner",minutes:8,brief:"The method should return a new array with every even number doubled. It returns the original array unchanged.",functionName:"double_evens",starter:`def double_evens(numbers)
  numbers.each do |number|
    number = number * 2 if number.even?
  end
end`,tests:[{name:"mixed values",args:[[1,2,3,4]],expected:[1,4,3,8]},{name:"empty",args:[[]],expected:[]},{name:"all even",args:[[2,2]],expected:[4,4]}],hints:["Open irb in your head: what does [1, 2].each { |n| n = n * 2 } return?","each returns its receiver. Assigning to the block variable changes a local copy, not the array.","Use map. The last expression in the block becomes the replacement value."],diagnosis:"each returns the original array, and assigning to the block variable only changes a local copy of that element. Use map and return its new array; the block value becomes the replacement for each item.",diagnosisTerms:["map","each","return","copy","new array","receiver"],fixed:`def double_evens(numbers)
  numbers.map do |number|
    number.even? ? number * 2 : number
  end
end`}];function Q(e){return x.find(r=>r.id===e)||x[0]||null}var B="__CF_BUG__";function Je(e){return JSON.stringify((Array.isArray(e?.tests)?e.tests:[]).map(r=>({name:String(r.name||""),args:Array.isArray(r.args)?r.args:[]})))}function ye(e,r){if(!e?.functionName)throw new Error("A bug pack needs a function name.");let s=String(r??""),i=Je(e);return e.language==="python"?`${s}

# Codefield bug-hunt harness
import json as __cf_bug_json

def __cf_bug_encode(value):
    if isinstance(value, float) and (value != value or value in (float('inf'), float('-inf'))):
        return {"type": "number", "text": str(value)}
    try:
        return {"type": "json", "text": __cf_bug_json.dumps(value)}
    except Exception:
        return {"type": "text", "text": str(value)}

__cf_bug_cases = __cf_bug_json.loads(${JSON.stringify(i)})
__cf_bug_results = []
for __cf_bug_item in __cf_bug_cases:
    try:
        __cf_bug_actual = ${e.functionName}(*__cf_bug_item["args"])
        __cf_bug_results.append({"name": __cf_bug_item["name"], "actual": __cf_bug_encode(__cf_bug_actual), "error": ""})
    except Exception as __cf_bug_error:
        __cf_bug_results.append({"name": __cf_bug_item["name"], "actual": None, "error": str(__cf_bug_error)})
print("${B}" + __cf_bug_json.dumps(__cf_bug_results))
`:e.language==="ruby"?`${s}

# Codefield bug-hunt harness
require 'json'
__cf_bug_cases = JSON.parse(${JSON.stringify(i)})
__cf_bug_results = __cf_bug_cases.map do |item|
  begin
    __cf_bug_actual = ${e.functionName}(*item['args'])
    __cf_bug_text = begin JSON.generate(__cf_bug_actual) rescue __cf_bug_actual.to_s end
    {name: item['name'], actual: {type: 'json', text: __cf_bug_text}, error: ''}
  rescue => error
    {name: item['name'], actual: nil, error: error.message}
  end
end
puts "${B}" + JSON.generate(__cf_bug_results)
`:`${s}

// Codefield bug-hunt harness
function __cfBugEncode(value) {
  if (typeof value === 'number' && !Number.isFinite(value)) {
    return {__type: 'number', text: String(value)};
  }
  try {
    const text = JSON.stringify(value);
    return text === undefined ? {__type: 'undefined'} : {__type: 'json', text};
  } catch {
    return {__type: 'text', text: String(value)};
  }
}
const __cfBugCases = ${i};
const __cfBugResults = __cfBugCases.map(item => {
  try {
    const actual = ${e.functionName}(...item.args);
    return {name: item.name, actual: __cfBugEncode(actual), error: ''};
  } catch (error) {
    return {name: item.name, actual: null, error: String(error && error.message || error)};
  }
});
console.log('${B}' + JSON.stringify(__cfBugResults));
`}function Pe(e){if(!e||typeof e!="object"||Array.isArray(e))return e;if(e.__type==="undefined")return;let r=e.__type||e.type,s=e.text;if(r==="json")try{return JSON.parse(s)}catch{return s}return r==="number"?Number(s):r==="text"?s:e}function D(e){if(e===void 0)return"undefined";if(typeof e=="number"&&!Number.isFinite(e))return String(e);try{return JSON.stringify(e)??String(e)}catch{return String(e)}}function xe(e){let r=String(e??"").split(/\r?\n/);for(let s=r.length-1;s>=0;s-=1){let i=r[s].trim();if(i.startsWith(B))try{let o=JSON.parse(i.slice(B.length));return Array.isArray(o)?o.map(d=>({name:String(d?.name||""),actual:Pe(d?.actual),error:String(d?.error||"")})):null}catch{return null}}return null}function L(e){return e===void 0?"undefined":e===null?"null":Array.isArray(e)?"["+e.map(L).join(",")+"]":typeof e=="object"?"{"+Object.keys(e).sort().map(r=>JSON.stringify(r)+":"+L(e[r])).join(",")+"}":typeof e=="number"&&Number.isNaN(e)?"NaN":JSON.stringify(e)??String(e)}function Ue(e,r){return L(e)===L(r)}function ve(e,r){let i=(Array.isArray(e?.tests)?e.tests:[]).map((o,d)=>{let u=Array.isArray(r)?r[d]:null;return{name:o.name,args:o.args,expected:o.expected,actual:u?u.actual:void 0,error:u?.error||"",passed:!!u&&!u.error&&Ue(u.actual,o.expected)}});return{results:i,passed:i.length>0&&i.every(o=>o.passed),passedCount:i.filter(o=>o.passed).length,total:i.length}}function _e(e){return String(e??"").toLowerCase().replace(/[’']/g,"").replace(/[^a-z0-9]+/g," ").replace(/\s+/g," ").trim()}function we(e,r){let s=(Array.isArray(e?.diagnosisTerms)?e.diagnosisTerms:[]).map(u=>({term:u,normalized:_e(u)})).filter(u=>u.normalized),i=" "+_e(r)+" ",o=s.filter(u=>i.includes(" "+u.normalized+" ")),d=Math.min(2,Math.max(1,s.length));return{matched:o.length>=d,matchedTerms:o.map(u=>u.term),totalTerms:s.length,needed:d,coverage:s.length?o.length/s.length:0}}var C=e=>document.querySelector(e),_=(()=>{try{return window.localStorage}catch{return null}})();le(_,{write:!0});var X=z(_),Te=e=>`bug-hunt:${e}`;function Z(){X=z(_)}function ee(e){return ce(X,Te(e))}function ke(e){return ee(e)?.meta?.diagnosis||""}function Ce(e){return!!X.progress.labs[Te(e)]?.passed}var We=new URLSearchParams(location.search),n=Q(We.get("pack"))||x[0],m=null,h=null,p=null,v="",k=!1;function t(e,r,s){let i=document.createElement(e);return r&&(i.className=r),s!==void 0&&(i.textContent=s),i}function T(e,r,s){let i=t("button",r,e);return i.type="button",i.addEventListener("click",s),i}function H(e,r=""){return t("span","bh-chip"+(r?" bh-chip--"+r:""),e)}function Ve(){let e=me(_),r=be(e);return{count:r.length,due:r.filter(s=>e.cards?.[s.id]?.dueAt>0&&e.cards[s.id].dueAt<=Date.now()).length}}function Se(){let e=C("#pack-list");e.replaceChildren();for(let s of x){let i=Ce(s.id),o=t("button","bh-pack-choice");o.type="button",o.setAttribute("aria-current",String(s.id===n.id));let d=t("span","bh-pack-mark",i?"\u2713":"\u25CB");d.setAttribute("aria-hidden","true");let u=t("span","bh-pack-copy");u.append(t("strong",void 0,s.title),t("small",void 0,`${s.language} \xB7 ${s.minutes} min \xB7 ${i?"solved":s.level}`)),o.append(d,u),o.onclick=()=>$e(s.id),e.append(o)}let r=Ve();C("#ledger-line").textContent=r.count?`${r.count} card${r.count===1?"":"s"} in your memory ledger${r.due?` \xB7 ${r.due} due`:""}.`:"Solved hunts and failed cases become recall cards here."}function $e(e){let r=Q(e);if(!r)return;E(),n=r,h=null,p=null,v="",k=!1;let s=new URL(location.href);s.searchParams.set("pack",n.id),history.replaceState(null,"",s),Ae()}function E(){!m||!n||(Y(_,{packId:n.id,title:n.title,language:n.language,code:m.getValue(),diagnosis:ke(n.id),now:new Date().toISOString()}),Z())}function Ne(e){n&&(Y(_,{packId:n.id,title:n.title,language:n.language,code:m?.getValue?.()??ee(n.id)?.code??"",diagnosis:e,now:new Date().toISOString()}),Z())}function Ae(){Se(),document.title=`${n.title} \u2014 Bug Hunt`;let e=C("#hunt-main");m?.destroy(),m=null,e.replaceChildren();let r=t("header","bh-head"),s=t("div");s.append(t("p","bh-eyebrow","BUG HUNT \xB7 FIND THE CAUSE"),t("h1","bh-title",n.title));let i=t("div","bh-chips");i.append(H(n.language,"lang"),H(n.level),H(`${n.minutes} min`),...Ce(n.id)?[H("solved","solved")]:[]),s.append(i),r.append(s),e.append(r);let o=t("section","bh-brief");o.append(t("p","bh-brief-label","THE REPORT"),t("p","bh-brief-text",n.brief),t("p","bh-brief-hint","Run the cases first. Read the failing input, not just the error. Then name the cause in one sentence.")),e.append(o);let d=t("section","bh-tests"),u=t("div","bh-section-head");u.append(t("h2",void 0,"Failing cases"),t("span","bh-test-status","Not run yet")),d.append(u);let $=t("div","bh-test-table");d.append($);let b=t("pre","bh-output");b.hidden=!0,d.append(b),e.append(d);let j=t("section","bh-code"),te=t("div","bh-section-head");te.append(t("h2",void 0,"Broken code"),t("span","bh-code-note","Edit it, then run the cases")),j.append(te);let ne=t("div","bh-editor");j.append(ne);let re=t("div","bh-actions"),I=T("Run cases","bh-primary",()=>De());I.id="bh-run";let Be=T("Reset the broken code","bh-quiet",()=>{m?.setValue(n.starter),E(),h=null,p=null,V()}),w=T("Show the reference fix","bh-quiet",()=>He());w.hidden=!k,re.append(I,Be,w),j.append(re),e.append(j);let S=t("section","bh-diagnosis"),se=t("div","bh-section-head");se.append(t("h2",void 0,"Your diagnosis"),t("span","bh-diagnosis-required","one sentence \xB7 the root cause")),S.append(se),S.append(t("p","bh-diagnosis-prompt","Not what the output is. Why does the code produce it, and which line makes that happen?"));let J=t("label","bh-field");J.append(t("span",void 0,"What is actually wrong?"));let g=document.createElement("textarea");g.rows=3,g.maxLength=400,g.placeholder="The loop ... so ...",g.value=ke(n.id),g.setAttribute("aria-label","Your diagnosis for this bug pack"),J.append(g),S.append(J);let ae=t("div","bh-actions"),Ee=T("Submit diagnosis","bh-secondary",()=>ue()),A=t("p","bh-diagnosis-status");A.setAttribute("role","status"),ae.append(Ee),S.append(ae,A);let y=t("div","bh-diagnosis-result");y.hidden=!0,S.append(y),e.append(S);let O=document.createElement("details");O.className="bh-hints",O.append(t("summary",void 0,`Hints (${n.hints.length})`));for(let a of n.hints)O.append(t("p",void 0,a));e.append(O);let P=t("section","bh-fix");P.hidden=!0;let ie=t("div","bh-section-head");ie.append(t("h2",void 0,"One reference fix"),t("span","bh-code-note","there are other correct versions"));let je=t("p","bh-fix-copy",n.diagnosis),Oe=t("pre","bh-fix-code",n.fixed),qe=T("Put this fix in the editor","bh-quiet",()=>{m?.setValue(n.fixed),E(),V(),C("#bh-run")?.focus()});P.append(ie,je,Oe,qe),e.append(P);let U=t("nav","bh-foot"),Re=x.findIndex(a=>a.id===n.id),q=x[Re+1]||x[0];if(q&&q.id!==n.id){let a=T(`Next: ${q.title} \u2192`,"bh-quiet",()=>$e(q.id));U.append(a)}let oe=t("a","bh-quiet","Open your memory loop \u2192");oe.href="./learn.html?recall=1",U.append(oe),e.append(U),Le(ne,g,A,y,w),V(),h&&W(h),g.addEventListener("input",()=>Ne(g.value)),g.addEventListener("keydown",a=>{a.key==="Enter"&&(a.ctrlKey||a.metaKey)&&(a.preventDefault(),ue())});function Le(a,f,c,l,N){m=ge(a,{language:n.language,surface:"bug-hunt",value:ee(n.id)?.code??n.starter,label:`${n.title} bug hunt editor`,tokenize:fe[n.language],autoIndent:!0,onChange:()=>{E(),h=null,v="",c.textContent="",l.hidden=!0,N.hidden=!k,d.querySelector(".bh-test-status").textContent="Not run yet",d.querySelector(".bh-test-status").classList.remove("is-pass","is-fail"),R()}})}async function De(){if(!m)return;k=!0,w.hidden=!1;let a=I;a.disabled=!0,a.textContent="Running\u2026",C("#bh-status")?.remove();let f=d.querySelector(".bh-test-status");f.textContent="Running in a fresh worker\u2026";let c=m.getValue();E();let l;try{l=await pe(n.language,ye(n,c))}catch(M){l={ok:!1,error:M.message,output:""}}if(a.disabled=!1,a.textContent="Run cases",!m||m.getValue()!==c)return;if(!l.ok){h=null,v=`${l.error||"The program failed."}${l.output?`
${l.output}`:""}`.trim(),f.textContent="Program failed before the cases finished",b.hidden=!1,b.textContent=v,b.classList.add("is-error"),R();return}let N=xe(l.output);if(!N){h=null,v="The harness line was not printed. Check for an early return, an exit call, or a syntax error.",f.textContent="Cases did not report",b.hidden=!1,b.textContent=[l.output,v].filter(Boolean).join(`
`),b.classList.add("is-error"),R();return}h=ve(n,N),v="",b.hidden=!0,b.classList.remove("is-error"),W(h),K(_,{packId:n.id,title:n.title,language:n.language,passed:h.passed,diagnosisMatched:!!p?.matched,diagnosis:g.value,reference:n.diagnosis})?.saved&&window.dispatchEvent(new Event(G)),h.passed&&de()}function W(a){let f=d.querySelector(".bh-test-status");f.textContent=a.passed?`All ${a.total} cases pass`:`${a.passedCount}/${a.total} cases pass`,f.classList.toggle("is-pass",a.passed),f.classList.toggle("is-fail",!a.passed),$.replaceChildren();for(let c of a.results){let l=t("div","bh-test-row"+(c.passed?" is-pass":" is-fail")),N=t("span","bh-test-mark",c.passed?"\u2713":"\xD7"),F=t("span","bh-test-copy");F.append(t("strong",void 0,c.name),t("small",void 0,`input ${JSON.stringify(c.args)}`));let M=t("code","bh-test-expected",`expected ${D(c.expected)}`),Ie=t("code","bh-test-actual",c.error?`error: ${c.error}`:`actual ${D(c.actual)}`);l.append(N,F,M,Ie),$.append(l)}}function R(){$.replaceChildren();for(let a of n.tests){let f=t("div","bh-test-row");f.append(t("span","bh-test-mark","\xB7"),(()=>{let c=t("span","bh-test-copy");return c.append(t("strong",void 0,a.name),t("small",void 0,`input ${JSON.stringify(a.args)}`)),c})(),t("code","bh-test-expected",`expected ${D(a.expected)}`),t("code","bh-test-actual","not run")),$.append(f)}}function V(){h?W(h):R()}function ue(){let a=g.value.trim();if(!a){A.textContent="Write one sentence about the cause first.";return}p=we(n,a),Ne(a),y.hidden=!1,y.replaceChildren();let f=p.matched?"Your diagnosis names the cause.":`Your diagnosis names ${p.matchedTerms.length} of the reference ideas.`;if(y.append(t("strong","bh-diagnosis-verdict"+(p.matched?" is-pass":""),f),t("p","bh-diagnosis-reference",n.diagnosis)),p.matchedTerms.length){let l=t("p","bh-diagnosis-terms","You named: "+p.matchedTerms.join(" \xB7 "));y.append(l)}A.textContent=p.matched?"Naming the cause is the part that transfers. It is now part of your memory ledger.":"Compare your sentence with the reference. The passing output alone is not the whole fix.",k=!0,w.hidden=!1,K(_,{packId:n.id,title:n.title,language:n.language,passed:!!h?.passed,diagnosisMatched:p.matched,diagnosis:a,reference:n.diagnosis})?.saved&&window.dispatchEvent(new Event(G)),p.matched&&h?.passed&&de(),y.scrollIntoView({block:"nearest",behavior:"smooth"})}function de(){if(he(_,{packId:n.id,title:n.title,language:n.language,diagnosisMatched:!!p?.matched,now:new Date().toISOString()}),Z(),Se(),!e.querySelector(".bh-solved-note")){let a=t("p","bh-solved-note","\u2713 Solved. The card is in your memory ledger; it will ask you for the cause, not the output.");e.querySelector(".bh-diagnosis")?.after(a)}}function He(){k=!0;let a=e.querySelector(".bh-fix");a&&(a.hidden=!a.hidden,w.textContent=a.hidden?"Show the reference fix":"Hide the reference fix")}}C("#pack-list")&&Ae();
