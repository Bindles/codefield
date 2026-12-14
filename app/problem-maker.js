import {defineProblem,makeProblemPack} from './problem-sdk.js';
import {exportLearningPack,fromProblemPack,readAnyLearningPack,toProblemPack} from './learning-pack.js';
import {createJudgeRunner} from './judge.js';
const key='codefield.authored.problems.v1',form=document.querySelector('#editor'),result=document.querySelector('#result');
let items=[];try{const stored=JSON.parse(localStorage.getItem(key)||'[]');if(Array.isArray(stored))items=stored}catch{}
let current=null;
function message(text){result.textContent=text}
function values(){
 const f=form.elements,parse=(field)=>{try{return JSON.parse(f[field].value)}catch{throw Error(field+' must be valid JSON')}};
 const tests=parse('tests');
 return defineProblem({id:f.id.value.trim(),title:f.title.value.trim(),statement:f.statement.value.trim(),difficulty:f.difficulty.value,functionName:f.functionName.value.trim(),params:parse('params'),returns:{type:f.returnType.value.trim()},tags:f.tags.value.split(',').map(t=>t.trim()).filter(Boolean),tests,examples:tests.slice(0,2).map(t=>({input:JSON.stringify(t.args),output:JSON.stringify(t.expected)})),hints:f.hints.value.split('\n').map(x=>x.trim()).filter(Boolean),starter:f.starter.value,solution:f.solution.value,language:'javascript'});
}
function persist(next){localStorage.setItem(key,JSON.stringify(next));items=next}
function render(){const host=document.querySelector('#library');host.replaceChildren();for(const item of items){const button=document.createElement('button');button.type='button';button.textContent=item.title;button.onclick=()=>load(item);host.append(button)}}
function load(p){current=p.id;const f=form.elements;for(const field of ['id','title','statement','difficulty','functionName','starter','solution'])f[field].value=p[field]||'';f.tags.value=p.tags.join(', ');f.params.value=JSON.stringify(p.params,null,2);f.returnType.value=p.returns.type;f.tests.value=JSON.stringify(p.tests,null,2);f.hints.value=(p.hints||[]).join('\n');message('Editing '+p.title)}
function save(){const p=values();if(current&&p.id!==current)throw Error('Create a new problem to use a different ID.');if(!current&&items.some(x=>x.id===p.id))throw Error('That ID already exists in your library.');const next=items.filter(x=>x.id!==p.id);next.push(p);persist(next);current=p.id;render();return p}
function download(pack,filename='codefield-problems.json'){const text=typeof pack==='string'?pack:JSON.stringify(pack,null,2),blob=new Blob([text],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function universalPack(){if(!items.length)throw Error('Add at least one problem first.');return fromProblemPack(makeProblemPack(items,{title:'My problems'}))}
form.onsubmit=e=>{e.preventDefault();try{const p=save();message('Saved '+p.title+' on this device.')}catch(error){message(error.message)}};
document.querySelector('#new').onclick=()=>{current=null;form.reset();message('New problem. Complete the fields, then save.')};
const languageNote=document.createElement('p');languageNote.className='maker-language-note';languageNote.style.cssText='margin:0 0 16px;padding:10px 12px;border:1px solid #42325e;border-radius:8px;background:#1a1230;color:#e9ddff;font-size:13px;line-height:1.45';languageNote.setAttribute('role','note');languageNote.innerHTML='<strong>JavaScript problem.</strong> The starter, reference solution, and reference check use JavaScript. Other languages are not checked for this problem yet.';form.prepend(languageNote);
document.querySelector('#validate').textContent='Check JavaScript reference';
document.querySelector('#try').textContent='Open JavaScript problem in practice';
document.querySelector('#try').onclick=()=>{try{const p=save();location.href='problems-v2.html?'+new URLSearchParams({p:p.id,mode:'problem',language:'javascript'})}catch(error){message(error.message)}};
document.querySelector('#export').onclick=()=>{try{download(makeProblemPack([values()]))}catch(error){message(error.message)}};
document.querySelector('#export-all').onclick=()=>{try{download(makeProblemPack(items))}catch(error){message(error.message)}};
document.querySelector('#export-universal').onclick=()=>{try{download(exportLearningPack(universalPack()),'my-problems.learning-pack.json')}catch(error){message(error.message)}};
document.querySelector('#import').onchange=async e=>{try{const file=e.target.files[0];if(!file)return;const pack=toProblemPack(readAnyLearningPack(await file.text()));const duplicate=pack.problems.find(p=>items.some(x=>x.id===p.id));if(duplicate)throw Error('ID already exists: '+duplicate.id+'. Rename it in the pack before importing.');persist([...items,...pack.problems]);render();document.querySelector('#library-status').textContent='Imported '+pack.problems.length+' problem'+(pack.problems.length===1?'':'s')+'.'}catch(error){document.querySelector('#library-status').textContent=error.message}finally{e.target.value=''}};
document.querySelector('#validate').onclick=async e=>{let runner;try{const p=values();if(!p.solution.trim())throw Error('Add a JavaScript reference solution first.');e.target.disabled=true;message('Running reference solution…');runner=createJudgeRunner({timeoutMs:3000});const {report,results}=await runner.run({code:p.solution,functionName:p.functionName,params:p.params,returns:p.returns,tests:p.tests});message(report.loadError||results.map((r,i)=>'Case '+(i+1)+' · '+(r.passed?'passed':'needs attention')+'\nExpected '+JSON.stringify(r.expected)+' · received '+JSON.stringify(r.actual)+(r.error?' · '+r.error:'')).join('\n\n'))}catch(error){message(error.message)}finally{runner?.dispose();e.target.disabled=false}};
render();
