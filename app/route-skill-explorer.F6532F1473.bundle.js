import{c as S}from"./route-chunk-DIQZKCKL.js";import"./route-chunk-66OJOXZR.js";import"./route-chunk-2J4GAKGX.js";import"./route-chunk-2DC4PHEO.js";import"./route-chunk-KVK4BI4M.js";import{f as C}from"./route-chunk-LE5TSC4N.js";import"./route-chunk-XF5TYO7P.js";import"./route-chunk-HW4RVHEU.js";import"./route-chunk-5OYKV3IA.js";import"./route-chunk-X5DPJEPD.js";import"./route-chunk-PNKQKP2Z.js";import"./route-chunk-M4OWZMGF.js";import"./route-chunk-2EDS3P3C.js";import{b as O}from"./route-chunk-QXEK7SRA.js";import"./route-chunk-BMTKM2IB.js";import"./route-chunk-LQQDWXT2.js";import"./route-chunk-OQ2RU2NT.js";import"./route-chunk-MA3NXKG3.js";import"./route-chunk-WY6D22UA.js";import"./route-chunk-BJ355XYV.js";import"./route-chunk-XJSYMS5B.js";import"./route-chunk-V3LI7QBN.js";import"./route-chunk-FNDCP3K7.js";import"./route-chunk-OUIS5XAM.js";import"./route-chunk-WYZ46D6I.js";import"./route-chunk-JWTYL473.js";import"./route-chunk-VTXNIECG.js";import"./route-chunk-C7LIGPNB.js";import"./route-chunk-OBAGAYEQ.js";import"./route-chunk-L6XF7KEB.js";import"./route-chunk-D5KL5I3X.js";import"./route-chunk-OOMBZ5QK.js";import"./route-chunk-M7GFFJDZ.js";import"./route-chunk-INQCH3BG.js";import"./route-chunk-UGI44BVU.js";function E(e,n,o){let t=document.createElement("div"),s=document.createElement("button"),i=document.createElement("pre"),r=["go","rust","c"].includes(n);s.type="button",s.textContent=r?"Run example online":"Run example",i.className="example-output",i.setAttribute("aria-label","Example output"),i.setAttribute("role","status"),i.textContent="Output";let h=document.createElement("section");h.className="example-output-area";let b=document.createElement("strong");b.textContent="Output",h.append(b,i),e.append(t,s,h);let c="codefield.explorer.draft."+n+"."+o.id,d=o.code[n];try{d=localStorage.getItem(c)??d}catch{}let u,g=O(t,{language:n,surface:"example",value:d,label:o.name+" example",autoIndent:!0,onChange(f){try{localStorage.setItem(c,f)}catch{}u?.abort()}});return s.onclick=async()=>{if(!(r&&!confirm("Send this example to the online "+n+" runner?"))){u=new AbortController,s.disabled=!0,g.clearErrorLine?.(),i.textContent="Running\u2026";try{let f=await C(n,g.getValue(),{signal:u.signal});S(i,f,{language:n,onBaseline:k=>{k?.line&&g.showErrorLine?.(k.line)}}),f.ok&&g.clearErrorLine?.()}catch(f){i.textContent=f.message}finally{s.disabled=!1}}},{getValue:g.getValue,destroy(){u?.abort(),g.destroy()}}}var v=[{id:"array",name:"Arrays and lists",kind:"Data structure",about:"Ordered values accessed by position. Use them for scans, indexed lookup, and sequences.",cost:"Index lookup O(1); insertion in the middle is generally O(n).",ops:"Read by index, iterate, update an element, add or remove items. Fixed-size arrays and resizable lists have different rules.",code:{javascript:`const values = [4, 7, 4];
console.log(values[1]);
values.push(9);`,python:`values = [4, 7, 4]
print(values[1])
values.append(9)`,ruby:`values = [4, 7, 4]
p values[1]
values.push(9)`,go:`package main
import "fmt"
func main() {
 values := []int{4, 7, 4}
 fmt.Println(values[1])
 values = append(values, 9)
}`,rust:`fn main() {
 let mut values = vec![4, 7, 4];
 println!("{}", values[1]);
 values.push(9);
}`}},{id:"hash-table",name:"Maps and dictionaries",kind:"Data structure",about:"Associate keys with values to remember counts, indexes, or other evidence.",cost:"Hash-based lookup and insertion are typically O(1) on average, with O(n) space.",ops:"Insert, retrieve, check membership, update counts, and remove keys. Handle a missing key explicitly.",code:{javascript:`const counts = new Map();
counts.set("a", 1);
console.log(counts.get("a"));`,python:`counts = {"a": 1}
print(counts.get("a"))`,ruby:`counts = {"a" => 1}
p counts["a"]`,go:`package main
import "fmt"
func main() {
 counts := map[string]int{"a": 1}
 value, ok := counts["a"]
 fmt.Println(value, ok)
}`,rust:`use std::collections::HashMap;
fn main() {
 let mut counts = HashMap::new();
 counts.insert("a", 1);
 println!("{:?}", counts.get("a"));
}`}},{id:"string",name:"Strings",kind:"Data structure",about:"Text is a sequence of characters or encoded units. Indexing and iteration depend on the language.",cost:"Scanning all text takes O(n); copying or transforming text can allocate O(n) space.",ops:"Search, split, join, compare and transform text. Check Unicode semantics before treating an index as a character position.",code:{javascript:`const word = "hello";
console.log(word.toUpperCase());`,python:`word = "hello"
print(word.upper())`,ruby:`word = "hello"
puts word.upcase`,go:`package main
import ("fmt"; "strings")
func main() {
 word := "hello"
 fmt.Println(strings.ToUpper(word))
}`,rust:`fn main() {
 let word = "hello";
 println!("{}", word.to_uppercase());
}`}},{id:"binary-search",name:"Binary search",kind:"Algorithm",about:"Find a target or boundary by repeatedly discarding half of a sorted search space.",cost:"O(log n) comparisons on a random-access sorted sequence.",ops:"Define the search interval, compare a midpoint, and ensure the interval shrinks. Test empty inputs and absent targets.",code:{javascript:`const a = [1, 3, 5, 7];
let lo = 0, hi = a.length;
while (lo < hi) {
  const mid = Math.floor((lo + hi) / 2);
  if (a[mid] < 5) lo = mid + 1; else hi = mid;
}
console.log(lo);`,python:`a = [1, 3, 5, 7]
lo, hi = 0, len(a)
while lo < hi:
    mid = (lo + hi) // 2
    if a[mid] < 5: lo = mid + 1
    else: hi = mid
print(lo)`,ruby:`a = [1, 3, 5, 7]
lo, hi = 0, a.length
while lo < hi
  mid = (lo + hi) / 2
  if a[mid] < 5 then lo = mid + 1 else hi = mid end
end
p lo`,go:`package main
import ("fmt"; "sort")
func main() {
 a := []int{1, 3, 5, 7}
 fmt.Println(sort.SearchInts(a, 5))
}`,rust:`fn main() {
 let a = [1, 3, 5, 7];
 let index = a.partition_point(|x| *x < 5);
 println!("{}", index);
}`}},{id:"sliding-window",name:"Sliding window",kind:"Algorithm",about:"Maintain a contiguous range while moving its boundaries and updating a compact summary.",cost:"Often O(n) when each boundary advances at most n times; state depends on the problem.",ops:"For fixed windows, add the incoming item and remove the outgoing item. For variable windows, define when to shrink.",code:{javascript:`const a = [2, 5, 1, 7];
let sum = a[0] + a[1];
for (let i = 2; i < a.length; i++) {
 sum += a[i] - a[i - 2];
 console.log(sum);
}`,python:`a = [2, 5, 1, 7]
total = a[0] + a[1]
for i in range(2, len(a)):
    total += a[i] - a[i - 2]
    print(total)`,ruby:`a = [2, 5, 1, 7]
total = a[0] + a[1]
(2...a.length).each do |i|
 total += a[i] - a[i - 2]
 p total
end`,go:`package main
import "fmt"
func main() {
 a := []int{2, 5, 1, 7}
 sum := a[0]+a[1]
 for i:=2;i<len(a);i++ { sum += a[i]-a[i-2]; fmt.Println(sum) }
}`,rust:`fn main() {
 let a = [2, 5, 1, 7];
 let mut sum = a[0] + a[1];
 for i in 2..a.len() { sum += a[i] - a[i-2]; println!("{}", sum); }
}`}}];var m=e=>document.getElementById(e);function a(e,n){let o=document.createElement(e);return n!==void 0&&(o.textContent=n),o}function I(e,n){try{return JSON.parse(localStorage.getItem(e))??n}catch{return n}}var j=I("codefield.practice.v1",{}).attempts||{},A=new URLSearchParams(location.search),l=v.find(e=>e.id===A.get("skill"))||v[0],p=I("codefield.skill.language","javascript");l.code[p]||(p="javascript");var w=[],x;function P(){let e=m("skills");e.replaceChildren();let n=m("filter").value.toLowerCase();for(let o of v.filter(t=>(t.name+" "+t.kind).toLowerCase().includes(n))){let t=a("button",o.name);t.className="skill-choice",t.setAttribute("aria-pressed",String(o===l)),t.onclick=()=>{l=o,y()},e.append(t)}}function y(){P(),x?.destroy();let e=m("detail");e.replaceChildren(),e.append(a("small",l.kind),a("h2",l.name),a("p",l.about),a("h3","What you can do"),a("p",l.ops),a("h3","Cost and tradeoffs"),a("p",l.cost));let n=a("label","Example language");n.htmlFor="example-language";let o=a("select");o.id="example-language";for(let[c,d]of Object.entries({javascript:"JavaScript",python:"Python",ruby:"Ruby",go:"Go",rust:"Rust"})){let u=a("option",d);u.value=c,o.append(u)}o.value=p,o.onchange=()=>{p=o.value;try{localStorage.setItem("codefield.skill.language",JSON.stringify(p))}catch{}y()},e.append(n,o),x=E(e,p,l);let t=a("div");t.className="skill-actions";let s=a("button","Open example in Playground");s.type="button",s.onclick=()=>{try{sessionStorage.setItem("codefield.blocks.transfer",JSON.stringify({language:p,code:x.getValue()})),window.top.location.href="index.html?from=blocks"}catch{s.textContent="Copy the example above into Playground"}};let i=a("a","Build with blocks");i.href="visualization.html?language="+encodeURIComponent(p),t.append(s,i),e.append(t);let r=a("a","Explore matching problems \u2192");r.className="action",r.href="problem-trails.html?browse=1&topic="+encodeURIComponent(l.id),e.append(r);let h=w.filter(c=>c.tags.some(d=>d.slug===l.id)),b=h.filter(c=>j[c.slug]?.passed).length;e.append(a("p",b+" of "+h.length+" catalog problems with this topic have passing examples on this device."))}m("filter").oninput=P;y();try{let e=await fetch("catalog.json");if(!e.ok)throw Error();w=(await e.json()).questions;let n=new Map;for(let t of w)if(j[t.slug]?.passed)for(let s of t.tags)n.set(s.name,(n.get(s.name)||0)+1);let o=[...n].sort((t,s)=>s[1]-t[1]);if(!o.length)m("progress").append(a("p","Pass a problem\u2019s examples to start your activity chart."));else for(let[t,s]of o){let i=a("div");i.className="skill-stat",i.append(a("strong",t),a("small",s+" problem"+(s===1?"":"s")));let r=a("progress");r.max=o[0][1],r.value=s,r.setAttribute("aria-label",t+" "+s+" examples passed"),i.append(r),m("progress").append(i)}y()}catch{m("progress").append(a("p","Catalog unavailable. Your examples remain available."))}
