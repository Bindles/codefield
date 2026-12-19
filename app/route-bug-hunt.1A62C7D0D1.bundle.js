import{G,k as Y,s as ce,y as le}from"./route-chunk-7M6ABJVV.js";import"./route-chunk-3IAAWG2Q.js";import{d as oe,f as ue}from"./route-chunk-KDJXALFX.js";import"./route-chunk-5OYKV3IA.js";import"./route-chunk-X5DPJEPD.js";import"./route-chunk-PNKQKP2Z.js";import"./route-chunk-XF5TYO7P.js";import"./route-chunk-HW4RVHEU.js";import"./route-chunk-M4OWZMGF.js";import"./route-chunk-VTXNIECG.js";import"./route-chunk-2EDS3P3C.js";import{b as de}from"./route-chunk-T7RYGLPU.js";import"./route-chunk-BMTKM2IB.js";import"./route-chunk-OQ2RU2NT.js";import"./route-chunk-LQQDWXT2.js";import"./route-chunk-62D6W2O6.js";import"./route-chunk-WY6D22UA.js";import"./route-chunk-BJ355XYV.js";import"./route-chunk-XJSYMS5B.js";import"./route-chunk-V3LI7QBN.js";import"./route-chunk-5ASCGKS3.js";import"./route-chunk-OBAGAYEQ.js";import"./route-chunk-OUIS5XAM.js";import"./route-chunk-WYZ46D6I.js";import"./route-chunk-JWTYL473.js";import"./route-chunk-C7LIGPNB.js";import"./route-chunk-L6XF7KEB.js";import"./route-chunk-OOMBZ5QK.js";import"./route-chunk-D5KL5I3X.js";import"./route-chunk-UGI44BVU.js";var x=[{id:"js-off-by-one-sum",title:"The loop that reads past the end",language:"javascript",level:"beginner",minutes:8,brief:"The program should add every number in the list. It prints NaN for a normal list and fails the single-value case too.",functionName:"sumAll",starter:`function sumAll(numbers) {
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
end`}];function K(e){return x.find(n=>n.id===e)||x[0]||null}var E="__CF_BUG__";function Be(e){return JSON.stringify((Array.isArray(e?.tests)?e.tests:[]).map(n=>({name:String(n.name||""),args:Array.isArray(n.args)?n.args:[]})))}function fe(e,n){if(!e?.functionName)throw new Error("A bug pack needs a function name.");let r=String(n??""),i=Be(e);return e.language==="python"?`${r}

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
print("${E}" + __cf_bug_json.dumps(__cf_bug_results))
`:e.language==="ruby"?`${r}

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
puts "${E}" + JSON.generate(__cf_bug_results)
`:`${r}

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
console.log('${E}' + JSON.stringify(__cfBugResults));
`}function je(e){if(!e||typeof e!="object"||Array.isArray(e))return e;if(e.__type==="undefined")return;let n=e.__type||e.type,r=e.text;if(n==="json")try{return JSON.parse(r)}catch{return r}return n==="number"?Number(r):n==="text"?r:e}function L(e){if(e===void 0)return"undefined";if(typeof e=="number"&&!Number.isFinite(e))return String(e);try{return JSON.stringify(e)??String(e)}catch{return String(e)}}function pe(e){let n=String(e??"").split(/\r?\n/);for(let r=n.length-1;r>=0;r-=1){let i=n[r].trim();if(i.startsWith(E))try{let o=JSON.parse(i.slice(E.length));return Array.isArray(o)?o.map(d=>({name:String(d?.name||""),actual:je(d?.actual),error:String(d?.error||"")})):null}catch{return null}}return null}function J(e){return e===void 0?"undefined":e===null?"null":Array.isArray(e)?"["+e.map(J).join(",")+"]":typeof e=="object"?"{"+Object.keys(e).sort().map(n=>JSON.stringify(n)+":"+J(e[n])).join(",")+"}":typeof e=="number"&&Number.isNaN(e)?"NaN":JSON.stringify(e)??String(e)}function Oe(e,n){return J(e)===J(n)}function ge(e,n){let i=(Array.isArray(e?.tests)?e.tests:[]).map((o,d)=>{let u=Array.isArray(n)?n[d]:null;return{name:o.name,args:o.args,expected:o.expected,actual:u?u.actual:void 0,error:u?.error||"",passed:!!u&&!u.error&&Oe(u.actual,o.expected)}});return{results:i,passed:i.length>0&&i.every(o=>o.passed),passedCount:i.filter(o=>o.passed).length,total:i.length}}function he(e){return String(e??"").toLowerCase().replace(/[’']/g,"").replace(/[^a-z0-9]+/g," ").replace(/\s+/g," ").trim()}function me(e,n){let r=(Array.isArray(e?.diagnosisTerms)?e.diagnosisTerms:[]).map(u=>({term:u,normalized:he(u)})).filter(u=>u.normalized),i=" "+he(n)+" ",o=r.filter(u=>i.includes(" "+u.normalized+" ")),d=Math.min(2,Math.max(1,r.length));return{matched:o.length>=d,matchedTerms:o.map(u=>u.term),totalTerms:r.length,needed:d,coverage:r.length?o.length/r.length:0}}var C=e=>document.querySelector(e),_e="codefield.bughunts.v1",Q=(()=>{try{return window.localStorage}catch{return null}})(),p={drafts:{},solved:{}};try{let e=JSON.parse(localStorage.getItem(_e)||"{}");p={...p,...e,drafts:e.drafts||{},solved:e.solved||{}}}catch{}function P(){try{localStorage.setItem(_e,JSON.stringify(p))}catch{}}var qe=new URLSearchParams(location.search),s=K(qe.get("pack"))||x[0],b=null,f=null,g=null,v="",k=!1;function t(e,n,r){let i=document.createElement(e);return n&&(i.className=n),r!==void 0&&(i.textContent=r),i}function T(e,n,r){let i=t("button",n,e);return i.type="button",i.addEventListener("click",r),i}function H(e,n=""){return t("span","bh-chip"+(n?" bh-chip--"+n:""),e)}function Re(){let e=ce(Q),n=le(e);return{count:n.length,due:n.filter(r=>e.cards?.[r.id]?.dueAt>0&&e.cards[r.id].dueAt<=Date.now()).length}}function be(){let e=C("#pack-list");e.replaceChildren();for(let r of x){let i=p.solved[r.id],o=t("button","bh-pack-choice");o.type="button",o.setAttribute("aria-current",String(r.id===s.id));let d=t("span","bh-pack-mark",i?"\u2713":"\u25CB");d.setAttribute("aria-hidden","true");let u=t("span","bh-pack-copy");u.append(t("strong",void 0,r.title),t("small",void 0,`${r.language} \xB7 ${r.minutes} min \xB7 ${i?"solved":r.level}`)),o.append(d,u),o.onclick=()=>ye(r.id),e.append(o)}let n=Re();C("#ledger-line").textContent=n.count?`${n.count} card${n.count===1?"":"s"} in your memory ledger${n.due?` \xB7 ${n.due} due`:""}.`:"Solved hunts and failed cases become recall cards here."}function ye(e){let n=K(e);if(!n)return;B(),s=n,f=null,g=null,v="",k=!1;let r=new URL(location.href);r.searchParams.set("pack",s.id),history.replaceState(null,"",r),xe()}function B(){!b||!s||(p.drafts[s.id]=b.getValue(),P())}function xe(){be(),document.title=`${s.title} \u2014 Bug Hunt`;let e=C("#hunt-main");b?.destroy(),b=null,e.replaceChildren();let n=t("header","bh-head"),r=t("div");r.append(t("p","bh-eyebrow","BUG HUNT \xB7 FIND THE CAUSE"),t("h1","bh-title",s.title));let i=t("div","bh-chips");i.append(H(s.language,"lang"),H(s.level),H(`${s.minutes} min`),...p.solved[s.id]?[H("solved","solved")]:[]),r.append(i),n.append(r),e.append(n);let o=t("section","bh-brief");o.append(t("p","bh-brief-label","THE REPORT"),t("p","bh-brief-text",s.brief),t("p","bh-brief-hint","Run the cases first. Read the failing input, not just the error. Then name the cause in one sentence.")),e.append(o);let d=t("section","bh-tests"),u=t("div","bh-section-head");u.append(t("h2",void 0,"Failing cases"),t("span","bh-test-status","Not run yet")),d.append(u);let A=t("div","bh-test-table");d.append(A);let _=t("pre","bh-output");_.hidden=!0,d.append(_),e.append(d);let j=t("section","bh-code"),X=t("div","bh-section-head");X.append(t("h2",void 0,"Broken code"),t("span","bh-code-note","Edit it, then run the cases")),j.append(X);let Z=t("div","bh-editor");j.append(Z);let ee=t("div","bh-actions"),I=T("Run cases","bh-primary",()=>Ae());I.id="bh-run";let ve=T("Reset the broken code","bh-quiet",()=>{b?.setValue(s.starter),B(),f=null,g=null,M()}),w=T("Show the reference fix","bh-quiet",()=>$e());w.hidden=!k,ee.append(I,ve,w),j.append(ee),e.append(j);let S=t("section","bh-diagnosis"),te=t("div","bh-section-head");te.append(t("h2",void 0,"Your diagnosis"),t("span","bh-diagnosis-required","one sentence \xB7 the root cause")),S.append(te),S.append(t("p","bh-diagnosis-prompt","Not what the output is. Why does the code produce it, and which line makes that happen?"));let U=t("label","bh-field");U.append(t("span",void 0,"What is actually wrong?"));let m=document.createElement("textarea");m.rows=3,m.maxLength=400,m.placeholder="The loop ... so ...",m.value=p.diagnosis?.[s.id]||"",m.setAttribute("aria-label","Your diagnosis for this bug pack"),U.append(m),S.append(U);let ne=t("div","bh-actions"),we=T("Submit diagnosis","bh-secondary",()=>ae()),$=t("p","bh-diagnosis-status");$.setAttribute("role","status"),ne.append(we),S.append(ne,$);let y=t("div","bh-diagnosis-result");y.hidden=!0,S.append(y),e.append(S);let O=document.createElement("details");O.className="bh-hints",O.append(t("summary",void 0,`Hints (${s.hints.length})`));for(let a of s.hints)O.append(t("p",void 0,a));e.append(O);let D=t("section","bh-fix");D.hidden=!0;let se=t("div","bh-section-head");se.append(t("h2",void 0,"One reference fix"),t("span","bh-code-note","there are other correct versions"));let Se=t("p","bh-fix-copy",s.diagnosis),Ne=t("pre","bh-fix-code",s.fixed),Te=T("Put this fix in the editor","bh-quiet",()=>{b?.setValue(s.fixed),B(),M(),C("#bh-run")?.focus()});D.append(se,Se,Ne,Te),e.append(D);let W=t("nav","bh-foot"),ke=x.findIndex(a=>a.id===s.id),q=x[ke+1]||x[0];if(q&&q.id!==s.id){let a=T(`Next: ${q.title} \u2192`,"bh-quiet",()=>ye(q.id));W.append(a)}let re=t("a","bh-quiet","Open your memory loop \u2192");re.href="./learn.html?recall=1",W.append(re),e.append(W),Ce(Z,m,$,y,w),M(),f&&V(f),m.addEventListener("input",()=>{p.diagnosis||={},p.diagnosis[s.id]=m.value,P()}),m.addEventListener("keydown",a=>{a.key==="Enter"&&(a.ctrlKey||a.metaKey)&&(a.preventDefault(),ae())});function Ce(a,l,c,h,N){b=de(a,{language:s.language,surface:"bug-hunt",value:p.drafts[s.id]??s.starter,label:`${s.title} bug hunt editor`,tokenize:oe[s.language],autoIndent:!0,onChange:()=>{B(),f=null,v="",c.textContent="",h.hidden=!0,N.hidden=!k,d.querySelector(".bh-test-status").textContent="Not run yet",d.querySelector(".bh-test-status").classList.remove("is-pass","is-fail"),R()}})}async function Ae(){if(!b)return;k=!0,w.hidden=!1;let a=I;a.disabled=!0,a.textContent="Running\u2026",C("#bh-status")?.remove();let l=d.querySelector(".bh-test-status");l.textContent="Running in a fresh worker\u2026";let c=b.getValue();B();let h;try{h=await ue(s.language,fe(s,c))}catch(z){h={ok:!1,error:z.message,output:""}}if(a.disabled=!1,a.textContent="Run cases",!b||b.getValue()!==c)return;if(!h.ok){f=null,v=`${h.error||"The program failed."}${h.output?`
${h.output}`:""}`.trim(),l.textContent="Program failed before the cases finished",_.hidden=!1,_.textContent=v,_.classList.add("is-error"),R();return}let N=pe(h.output);if(!N){f=null,v="The harness line was not printed. Check for an early return, an exit call, or a syntax error.",l.textContent="Cases did not report",_.hidden=!1,_.textContent=[h.output,v].filter(Boolean).join(`
`),_.classList.add("is-error"),R();return}f=ge(s,N),v="",_.hidden=!0,_.classList.remove("is-error"),V(f),G(Q,{packId:s.id,title:s.title,language:s.language,passed:f.passed,diagnosisMatched:!!g?.matched,diagnosis:m.value,reference:s.diagnosis})?.saved&&window.dispatchEvent(new Event(Y)),f.passed&&ie()}function V(a){let l=d.querySelector(".bh-test-status");l.textContent=a.passed?`All ${a.total} cases pass`:`${a.passedCount}/${a.total} cases pass`,l.classList.toggle("is-pass",a.passed),l.classList.toggle("is-fail",!a.passed),A.replaceChildren();for(let c of a.results){let h=t("div","bh-test-row"+(c.passed?" is-pass":" is-fail")),N=t("span","bh-test-mark",c.passed?"\u2713":"\xD7"),F=t("span","bh-test-copy");F.append(t("strong",void 0,c.name),t("small",void 0,`input ${JSON.stringify(c.args)}`));let z=t("code","bh-test-expected",`expected ${L(c.expected)}`),Ee=t("code","bh-test-actual",c.error?`error: ${c.error}`:`actual ${L(c.actual)}`);h.append(N,F,z,Ee),A.append(h)}}function R(){A.replaceChildren();for(let a of s.tests){let l=t("div","bh-test-row");l.append(t("span","bh-test-mark","\xB7"),(()=>{let c=t("span","bh-test-copy");return c.append(t("strong",void 0,a.name),t("small",void 0,`input ${JSON.stringify(a.args)}`)),c})(),t("code","bh-test-expected",`expected ${L(a.expected)}`),t("code","bh-test-actual","not run")),A.append(l)}}function M(){f?V(f):R()}function ae(){let a=m.value.trim();if(!a){$.textContent="Write one sentence about the cause first.";return}g=me(s,a),p.diagnosis||={},p.diagnosis[s.id]=a,P(),y.hidden=!1,y.replaceChildren();let l=g.matched?"Your diagnosis names the cause.":`Your diagnosis names ${g.matchedTerms.length} of the reference ideas.`;if(y.append(t("strong","bh-diagnosis-verdict"+(g.matched?" is-pass":""),l),t("p","bh-diagnosis-reference",s.diagnosis)),g.matchedTerms.length){let h=t("p","bh-diagnosis-terms","You named: "+g.matchedTerms.join(" \xB7 "));y.append(h)}$.textContent=g.matched?"Naming the cause is the part that transfers. It is now part of your memory ledger.":"Compare your sentence with the reference. The passing output alone is not the whole fix.",k=!0,w.hidden=!1,G(Q,{packId:s.id,title:s.title,language:s.language,passed:!!f?.passed,diagnosisMatched:g.matched,diagnosis:a,reference:s.diagnosis})?.saved&&window.dispatchEvent(new Event(Y)),g.matched&&f?.passed&&ie(),y.scrollIntoView({block:"nearest",behavior:"smooth"})}function ie(){let a=p.solved[s.id]||{};if(p.solved[s.id]={at:new Date().toISOString(),diagnosisMatched:!!(a.diagnosisMatched||g?.matched)},P(),be(),!e.querySelector(".bh-solved-note")){let l=t("p","bh-solved-note","\u2713 Solved. The card is in your memory ledger; it will ask you for the cause, not the output.");e.querySelector(".bh-diagnosis")?.after(l)}}function $e(){k=!0;let a=e.querySelector(".bh-fix");a&&(a.hidden=!a.hidden,w.textContent=a.hidden?"Show the reference fix":"Hide the reference fix")}}C("#pack-list")&&xe();
