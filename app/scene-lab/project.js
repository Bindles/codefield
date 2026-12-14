import {mountWorkspaceRail} from '../workspace-rail.js';
mountWorkspaceRail(document.querySelector('body > header'), './');
import {createEditor} from '../workspace-editor.js';
import {compile,extensions} from '../iron-engine/core.js';
import {snapshot,restore} from './workspace.js';
import {base,ext,langs,analyze,impact,eligible,diff} from './project-model.js';
const $=id=>document.getElementById(id);
let files,index,active,editor,work,key,timer,all=false,project,loading=false;
const el=(tag,text)=>{const e=document.createElement(tag);e.textContent=text;return e;};
function button(text,fn,title=text){
  const b=el('button',text);b.onclick=fn;b.title=title;return b;
}
function download(name,s){
  const a=el('a','');a.href=URL.createObjectURL(new Blob([s],{type:'text/plain'}));a.download=name;a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),5000);
}
const changes=()=>[...files.keys()].filter(p=>files.get(p).source!==files.get(p).base);
const message=s=>$('feedback').textContent=s;
function redraw(){
  const changed=changes(),tree=$('files'),filter=$('filter').value.toLowerCase(),scope=$('scope').value;
  const affected=new Set(changed);
  if(scope==='affected'){
    const reverse=new Map();
    for(const [p,f] of index)for(const dep of f.links.keys()){
      if(!reverse.has(dep))reverse.set(dep,[]);reverse.get(dep).push(p);
    }
    for(const p of affected)for(const caller of reverse.get(p)||[])affected.add(caller);
  }
  tree.replaceChildren();
  for(const [p,f] of index){
    if(scope==='changes'&&!changed.includes(p)||scope==='affected'&&!affected.has(p)||scope==='tests'&&!/test|spec/i.test(p)||scope==='todo'&&!f.todos.length)continue;
    const symbol=filter&&f.symbols.find(s=>s.label.toLowerCase().includes(filter));
    if(!p.toLowerCase().includes(filter)&&!symbol)continue;
    const b=button((changed.includes(p)?'● ':'')+base(p),()=>open(p,symbol?.line),p);
    b.setAttribute('aria-pressed',p===active);
    b.append(el('small',symbol?symbol.label:p.slice(0,-base(p).length)||'Root'));tree.append(b);
  }
  if(!tree.childElementCount)tree.append(el('p','No matching files.'));
  $('summary').textContent=files.size+' files · '+changed.length+' edited';
  $('patch').disabled=!changed.length;$('reset').disabled=!changed.includes(active);
  const f=index.get(active),callers=impact(index,active),network=$('network');
  $('count').textContent=callers.size+' downstream';
  $('graph-mode').textContent=all?'Direct only':'All callers';
  $('loc').textContent=f.lines+' lines';
  const col=(name,paths,child=false)=>{
    const c=el('section','');c.append(el('strong',name+' · '+paths.length));
    for(const p of paths){
      const b=button(base(p),()=>open(p,child?1:index.get(p).links.get(active)),p);
      b.append(el('small',child?'Imported at L'+f.links.get(p):callers.get(p)+' hop'+(callers.get(p)>1?'s':'')+' · '+p));
      c.append(b);
    }
    return c;
  };
  const mid=el('section',''),here=button(base(active),()=>editor.focus(),active);
  here.append(el('small',f.symbols.length+' symbols · '+f.todos.length+' TODOs'));mid.append(here);
  network.replaceChildren(col('Used by →',[...callers.keys()].filter(p=>all||callers.get(p)===1)),mid,col('→ Uses',[...f.links.keys()],true));
  $('map-note').textContent='Static import hints · '+(f.missing.size?f.missing.size+' unresolved · ':'')+'Select a caller to inspect its import. Select a symbol to jump.';
  const outline=$('symbols');outline.replaceChildren();
  for(const [spec,line] of f.missing)outline.append(button('L'+line+' · Unresolved '+spec,()=>jump(line)));
  for(const {label,line} of f.todos)outline.append(button('＋ TODO · '+label,()=>add(label,line),'Create task at L'+line));
  for(const {label,line} of f.symbols)outline.append(button('L'+line+'   '+label,()=>jump(line)));
  if(!outline.childElementCount)outline.append(el('p','No named declarations found in this file.'));
}
function jump(line){
  const lines=editor.getValue().split('\n');
  const row=Math.max(0,Math.min(line-1,lines.length-1));
  const at=lines.slice(0,row).reduce((n,l)=>n+l.length+1,0);
  editor.selectRange(at,at+lines[row].length);editor.focus();
  const input=$('pad').querySelector('textarea');
  if(input)input.scrollTop=Math.max(0,row*parseFloat(getComputedStyle(input).lineHeight)-input.clientHeight/3);
}
function open(path,line){
  clearTimeout(timer);editor?.destroy();$('pad').replaceChildren();active=path;
  const f=files.get(path);
  $('filename').textContent=path;$('filename').title=path;
  $('try').hidden=!Object.hasOwn(extensions,ext(path));
  editor=createEditor('#pad',{surface:'studio',language:langs[ext(path)],layers:['language'],label:'Project source',value:f.source,autoIndent:true,
    onChange:s=>{
      if(active!==path)return;
      f.source=f.base.includes('\r\n')?s.replace(/\r?\n/g,'\r\n'):s;clearTimeout(timer);
      timer=setTimeout(()=>{index.set(path,analyze(path,s,files));redraw();},140);
      message('Draft in memory · Save patch or download before leaving.');
    }});
  for(const [p,v] of files)if(v.indexed!==v.source){index.set(p,analyze(p,v.source,files));v.indexed=v.source;}
  redraw();if(line)jump(line);
  message('Local draft · Originals stay on disk. Save a patch before leaving.');
}
function tasks(){
  const list=$('tasks'),done=work.filter(t=>t.status==='Done').length;
  $('status').textContent=done+' / '+work.length+' done';$('meter').max=work.length||1;$('meter').value=done;
  list.replaceChildren();
  for(const t of work){
    const row=el('article',''),select=el('select','');
    if(t.status==='Done')row.className='done';
    select.setAttribute('aria-label','Status for '+t.label);
    for(const s of ['To do','Doing','Done'])select.add(new Option(s,s,false,s===t.status));
    select.onchange=()=>{t.status=select.value;tasks();};
    const link=button(t.label,()=>open(t.file,t.line));link.disabled=!files.has(t.file);
    const remove=button('×',()=>{if(confirm('Remove this task?')){work.splice(work.indexOf(t),1);tasks();}},'Remove task');
    row.append(link,select,el('small',t.file+' · L'+t.line),remove);list.append(row);
  }
  if(!work.length)list.append(el('p','Place your cursor on a line and add a task. Select the task later to reopen that line.'));
  try{localStorage.setItem(key,JSON.stringify(work));}catch{message('Task storage unavailable. Use Report to save.');}
}
function add(label,line){
  if(!label.trim())return;
  work.unshift({label,file:active,line,status:'To do'});tasks();$('task').value='';
}
$('add-task').onsubmit=e=>{e.preventDefault();if(active)add($('task').value,editor.getValue().slice(0,editor.getCaret()).split('\n').length);};
$('report').onclick=()=>download('review.md','# '+project+'\n\n'+work.map(t=>'- ['+(t.status==='Done'?'x':' ')+'] '+t.status+' · '+t.label+' ('+t.file+':'+t.line+')').join('\n')+'\n\n## Edited files\n'+changes().map(p=>'- '+p+' · '+impact(index,p).size+' downstream').join('\n'));
$('filter').oninput=$('scope').onchange=()=>redraw();
$('graph-mode').onclick=()=>{all=!all;redraw();};
$('save').onclick=()=>download(base(active),files.get(active).source);
$('bundle').onclick=()=>{
  const json=JSON.stringify(snapshot(project,files,work));
  if(new Blob([json]).size>20000000)return message('Review exceeds 20 MB. Save a patch or select a smaller folder.');
  if(confirm('Include source for edited files and files with tasks in a local review file?'))download('scene-review.json',json);
};
$('merge').onclick=()=>$('review').click();
$('review').onchange=async e=>{
  const file=e.target.files[0],before=files;
  e.target.value='';
  if(!file)return;
  try{
    if(file.size>20000000)throw Error('Choose a review under 20 MB.');
    const data=JSON.parse(await file.text());
    if(before!==files||loading)throw Error('The project changed. Select the review again.');
    const {updates,tasks:next}=restore(data,project,files,work);
    if(!confirm('Merge '+updates.size+' reviewed files and '+(next.length-work.length)+' new tasks into local drafts? Originals stay on disk.'))return;
    for(const [p,value] of updates)files.get(p).source=value;
    work=next;open(active);tasks();message('Review merged. Inspect edits and save a patch to keep them.');
  }catch(error){message(error.message);}
};
$('reset').onclick=()=>{if(confirm('Revert this draft to the imported source?')){files.get(active).source=files.get(active).base;open(active);}};
$('patch').onclick=()=>{
  try{download('scene-changes.patch',changes().map(p=>diff(p,files.get(p).base,files.get(p).source)).join(''));}
  catch(e){message(e.message);}
};
$('try').onclick=async()=>{
  try{
    const source=files.get(active).source,language=extensions[ext(active)];compile(source,language);
    sessionStorage.setItem('iron.try',JSON.stringify({source,language,name:base(active)}));
    if(!window.open('./scene-lab.html#try','_blank'))message('Allow opening a new tab to try this script.');
    sessionStorage.removeItem('iron.try');
  }catch(e){
    if(e.detail?.line)jump(e.detail.line);
    message((e.detail?.line?'L'+e.detail.line+' · ':'')+(e.detail?.message||e.message));
  }
};
async function load(items,root,demo=false){
  if(loading||files&&changes().length&&!confirm('Replace drafts in memory? Save a patch first to keep edits.'))return;
  loading=true;
  try{
    const next=new Map();let bytes=0;
    message('Reading source locally…');
    for(const [p,f] of items){
      if(!eligible(p)||f.size>160000||bytes+f.size>8000000)continue;
      const source=await f.text();
      if(source.includes('\0'))continue;
      next.set(p,{source,base:source,indexed:source});bytes+=f.size;
      if(next.size===500)break;
    }
    if(!next.size)throw Error('No supported source found. Choose a smaller source folder.');
    const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(root+'\n'+[...next.keys()].sort().join('\n')));
    key='iron.tasks.'+Array.from(new Uint8Array(hash)).join('-');
    files=next;project=root;$('project').textContent=root;
    $('limits').textContent=next.size+' indexed · '+(items.length-next.size)+' skipped · local only';
    index=new Map([...files].map(([p,v])=>[p,analyze(p,v.source,files)]));
    $('filter').value='';$('scope').value='all';
    let previous;
    try{previous=JSON.parse(localStorage.getItem(key)||'null');}catch{}
    work=Array.isArray(previous)?previous:(demo?[{file:'scene-lab/model.js',line:6,label:'Tune the Hits threshold and inspect callers',status:'To do'},{file:'services/positive_total.rb',line:4,label:'Experiment with this service in Scene Lab',status:'To do'}]:[]);
    open(files.keys().next().value);tasks();
  }catch(e){message(e.message);}finally{loading=false;}
}
$('folder').onclick=()=>$('pick').click();
$('pick').onchange=e=>{
  const items=Array.from(e.target.files,f=>[f.webkitRelativePath.split('/').slice(1).join('/'),f]);
  if(items.length)load(items,e.target.files[0].webkitRelativePath.split('/')[0]);
  e.target.value='';
};
async function demo(){
  const paths=['scene-lab/model.js','scene-lab/script-board-model.js','scene-lab/script-board-scene.js','scene-lab/lab.js','scene-lab/project-model.js','scene-lab/project.js'];
  const items=await Promise.all(paths.map(async p=>[p,await (await fetch('./'+p)).blob()]));
  items.push(['services/positive_total.rb',new Blob(['def positive_total(nums)\n  total = 0\n  nums.each do |n|\n    if n > 0\n      total += n\n    end\n  end\n  total\nend\n'])]);
  items.push(['services/positive.up',new Blob(['fn positive(nums: [i32]) -> i32\n  return sum(nums)\nend\n'])]);
  await load(items,'Scene Lab demo',true);
}
$('sample').onclick=demo;
window.addEventListener('beforeunload',e=>{if(files&&changes().length){e.preventDefault();e.returnValue=true;}});
demo();
