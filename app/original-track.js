import {problemBench} from './lesson-bench.js';
import {readLearnerState,solvedProblemKeys} from './learner-state.js';
import {migrateLearnerState} from './learner-state-migrate.js';
import {nextLessonStep} from './learn-hub.js';
import {teach} from './trail-workshop.js';
import {lessons} from './trail-lessons.js';
import {originalProblems as collection} from './original-problems.js';
const sequence=['lantern-charge','first-return','safe-prefix','quiet-stretch','message-runs','repair-gaps','signal-balance','checkpoint-window','duplicate-beacon','parcel-pairs','trail-markers','supply-choice'];
const originalProblems=[...sequence.map(id=>collection.find(p=>p.id==='cf-'+id)),...collection.filter(p=>!sequence.includes(p.id.slice(3)))];
const $=id=>document.getElementById(id);
function el(tag,text){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n}
const storage=(()=>{try{return window.localStorage;}catch{return null;}})();
try{migrateLearnerState(storage,{write:true});}catch{}
let solved=new Set();
function loadSolved(){try{solved=new Set(solvedProblemKeys(readLearnerState(storage)));}catch{solved=new Set();}}
loadSolved();
const completed=p=>solved.has(p.id);
const requested=new URLSearchParams(location.search).get('problem');
let index=Math.max(0,originalProblems.findIndex(p=>p.id===requested));
if(!requested){const next=originalProblems.findIndex(p=>!completed(p));if(next>=0)index=next}
function draw(){
 const done=originalProblems.filter(completed).length,bar=el('progress');bar.max=originalProblems.length;bar.value=done;bar.setAttribute('aria-label',done+' of '+originalProblems.length+' challenges passed');
 $('progress').replaceChildren(el('span',done+' / '+originalProblems.length+' challenges passed'),bar);
 $('chapters').replaceChildren();
 originalProblems.forEach((p,i)=>{const unit=lessons[p.id.slice(3)][0];if(i===0||unit!==lessons[originalProblems[i-1].id.slice(3)][0])$('chapters').append(el('h3',unit));const b=el('button',(completed(p)?'✓ ':'')+(i+1)+' · '+p.title);b.setAttribute('aria-current',String(i===index));b.onclick=()=>{index=i;history.replaceState(null,'','?problem='+encodeURIComponent(p.id));draw()};$('chapters').append(b)});
 const p=originalProblems[index],host=$('lesson');teach(host,p);
 const hints=el('details'),summary=el('summary','Show hints');hints.append(summary);p.hints.forEach(h=>hints.append(el('p',h)));host.append(hints);
 const a=el('a',completed(p)?'Practice again →':'Open challenge →');a.className='action';a.href='problems-v2.html?'+new URLSearchParams({p:p.id,mode:'problem',original:'1'});a.textContent='Open full workspace ↗';host.append(a);problemBench($('coding'),a.href,p.title);
 const step=nextLessonStep({sequence:originalProblems,currentLessonId:p.id});const target=step?.lessonId?originalProblems.findIndex(item=>item.id===step.lessonId):-1;
 if(target>index){const next=el('button','Next guide →');next.onclick=()=>{index=target;history.replaceState(null,'','?problem='+originalProblems[index].id);draw();window.scrollTo(0,0)};host.append(document.createTextNode(' '),next)}
}
window.addEventListener('storage',event=>{
 if(event.key!=='codefield.learner.v1')return;
 const slug=originalProblems[index].id;
 const was=solved.has(slug);
 loadSolved();
 if(was!==solved.has(slug))draw();
});
draw();window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
