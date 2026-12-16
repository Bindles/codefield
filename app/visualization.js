import { copyText } from './clipboard.js';
import { newId } from './portable-id.js';
import {blockLibrary,compileBlocks,instantiate} from './block-language.js';
import {languages,languageOptions,runProgram} from './languages.js';
import {renderRunOutput} from './run-output.js';
import {clearStudioBridge,countBridgeBlocks,readStudioBridge,saveStudioBridge} from './studio-bridge.js';
import {nodesToBasePlan} from './blocks-to-plan.js';

const $=id=>document.getElementById(id);
const picker=$('language'),mode=$('mode');
let initial='ruby';
try{initial=JSON.parse(localStorage.getItem('codefield.workspace.v2'))?.language || initial;}catch{}
initial=new URLSearchParams(location.search).get('language') || initial;
languageOptions(picker,Object.hasOwn(languages,initial)?initial:'ruby');
const tasks={
  length:{text:'Print the length of "hello". Nest Length inside Print, then place a text value in Length.',expected:'5',method:'Length'},
  math:{text:'Print (2 + 3) × 4. Nest Add inside Multiply, then connect Multiply to Print.',expected:'20',method:'Multiply'}
};
let catalog=[],nodes=[],target=null,history=[],docs={},runner,drag=null;
let custom=[];
const PROGRAM_KEY='codefield.blocks.programs.v1';
let programs=[];
const runtimeLibraries=new Map();
const discover=button('Explore runtime types',()=>{
  const lang=picker.value;
  const worker=new Worker(new URL('./'+lang+'-worker.js',import.meta.url),{type:'module'});
  discover.disabled=true;say('Reading types and methods from the '+languages[lang]+' runtime…');
  const timer=setTimeout(()=>finish('Runtime lookup timed out. The bundled library is available.'),60000);
  function finish(message){clearTimeout(timer);worker.terminate();discover.disabled=false;if(lang===picker.value){library();say(message);}}
  worker.onerror=()=>finish('Runtime lookup failed. The bundled library is available.');
  worker.onmessage=({data})=>{
    if(data.type==='ready')worker.postMessage({type:'block-library'});
    if(data.type==='failure')finish(data.error);
    if(data.type==='block-library'){runtimeLibraries.set(lang,data.groups);finish('Loaded runtime types and methods.');}
  };
  if(lang==='ruby')worker.postMessage({type:'init'});
});
$('group').after(discover);
const key=()=>'codefield.blocks.v1.'+picker.value+'.'+mode.value;
const say=message=>$('status').textContent=message;
function element(tag,text){const el=document.createElement(tag);if(text!==undefined)el.textContent=text;return el;}
function button(text,action){const b=element('button',text);b.type='button';b.onclick=action;return b;}
function snapshot(){history.push(JSON.stringify(nodes));if(history.length>50)history.shift();}
function updateProgramSummary(){
  const blocks=countBridgeBlocks(nodes),steps=nodes.length;
  const summary=$('program-summary');
  if(summary)summary.textContent=blocks+' block'+(blocks===1?'':'s')+' · '+steps+' step'+(steps===1?'':'s');
}
function save(){
  try{localStorage.setItem(key(),JSON.stringify(nodes));}catch{say('Browser storage is full. Open the generated code in Playground to keep a copy.');}
  runner?.abort();runner=null;
  $('code').textContent=compileBlocks(nodes,picker.value);
  $('result').textContent='Ready to run.';$('undo').disabled=!history.length;
  updateProgramSummary();
}
function dropZone(el,action){
  el.ondragover=e=>{if(drag){e.preventDefault();e.stopPropagation();}};
  el.ondrop=e=>{e.preventDefault();e.stopPropagation();if(drag)action(drag);drag=null;};
}
function slotTarget(node,index){return {kind:'slot',node,index,label:node.name+' · '+node.inputs[index]};}
function listTarget(list,label){return {kind:'list',list,label};}
function firstTarget(node){return node.slots.length?slotTarget(node,0):null;}
// A program that is one function has nothing to print on its own. Run shows
// the sample result so the blocks can be checked without extra setup.
function add(spec,place=target){
  if(!place)return;
  if(place.kind==='slot'){
    const label=place.node.inputs[place.index];
    const stepList=label==='body'||label==='otherwise';
    if(spec.group==='Program' && spec.name!=='Custom expression' && !stepList){
      say('Place instructions inside a body socket, or choose Add program step.');return;
    }
    snapshot();
    const node=instantiate(spec);
    const slot=place.node.slots[place.index];
    if(stepList){
      // A body keeps a list, so several steps can live inside one socket.
      if(!Array.isArray(slot))place.node.slots[place.index]=slot&&typeof slot==='object'?[slot,node]:[node];
      else slot.push(node);
      target=listTarget(place.node.slots[place.index],place.node.name+' · '+label);
    }else if(Array.isArray(slot))slot.push(node);else place.node.slots[place.index]=node;
    if(!stepList)target=firstTarget(node);
    draw();say('Added '+spec.name+'.');
    return;
  }
  if(place.kind==='list'){
    snapshot();
    const node=instantiate(spec);
    place.list.push(node);
    target=firstTarget(node);
    draw();say('Added '+spec.name+'.');
  }
}
function showLibrary(){
  const group=$('group').value,query=$('search').value.trim().toLowerCase();
  const matches=catalog.filter(b=>(group==='All blocks'||group===b.group)&&(!query||(b.group+' '+b.name).toLowerCase().includes(query)));
  const host=$('palette');host.replaceChildren();
  const libraryCount=$('library-count');
  if(libraryCount)libraryCount.textContent=String(matches.length);
  function page(start){
    for(const spec of matches.slice(start,start+60)){
      const b=button(spec.name,()=>add(spec));b.append(element('small',spec.group));b.dataset.group=spec.group;
      b.title=spec.tip || spec.pattern;b.draggable=true;b.ondragstart=e=>{drag=spec;e.dataTransfer.setData('text/plain',spec.name);};b.ondragend=()=>drag=null;host.append(b);
    }
    if(matches.length>start+60){const more=button('More blocks',()=>{more.remove();page(start+60);});host.append(more);}
  }
  page(0);if(!matches.length)host.append(element('p','No matching blocks.'));
}
function library(){
  const previous=$('group').value;
  discover.hidden=!['ruby','python'].includes(picker.value) || runtimeLibraries.has(picker.value);
  catalog=[...blockLibrary(picker.value,docs,runtimeLibraries.get(picker.value)),...custom];
  const groups=['All blocks','Values','Transform','Program',...new Set(catalog.map(x=>x.group).filter(x=>!['Values','Transform','Program'].includes(x)).sort())];
  $('group').replaceChildren(...groups.map(g=>new Option(g,g)));
  if(groups.includes(previous))$('group').value=previous;showLibrary();
}
function field(value,label,commit){
  const input=element('input');input.value=value;input.setAttribute('aria-label',label);
  input.onfocus=snapshot;input.oninput=()=>{commit(input.value);save();};return input;
}
function card(node,{list=null,index=-1,remove=null}={}){
  const el=element('div');el.className='node';const bar=element('div');bar.className='bar';
  const title=element('strong',node.name);title.append(element('small',node.group));bar.append(title);
  const controls=element('div');
  if(list && list.length>1)for(const [icon,delta] of [['↑',-1],['↓',1]]){
    const next=index+delta,b=button(icon,()=>{snapshot();[list[next],list[index]]=[list[index],list[next]];target=null;draw();});
    b.disabled=next<0||next>=list.length;b.setAttribute('aria-label','Move '+node.name+(delta<0?' up':' down'));controls.append(b);
  }
  const removeButton=button('×',()=>{snapshot();if(remove)remove();else if(list)list.splice(index,1);target=null;draw();});
  removeButton.setAttribute('aria-label','Remove '+node.name);controls.append(removeButton);bar.append(controls);el.append(bar);
  if(node.tip)el.title=node.tip;
  if(!node.inputs.length)el.append(field(node.pattern,node.name+' source',value=>node.pattern=value));
  node.slots.forEach((raw,i)=>{
    const wrap=element('div');wrap.className='socket';
    let slot=raw;
    // Old saved programs can hold body text in this socket. Keep that text
    // editable; only an empty body becomes a step list.
    const listInput=node.inputs[i]==='body'||(node.name==='If'&&node.inputs[i]==='otherwise');
    const isList=Array.isArray(slot)||(listInput&&(slot===''||slot==null));
    if(isList&&!Array.isArray(slot)){slot=[];node.slots[i]=slot;}
    const isNode=slot&&typeof slot==='object'&&!isList;
    const active=target && ((target.kind==='slot'&&target.node===node&&target.index===i)||(target.kind==='list'&&target.list===slot));
    if(active)wrap.classList.add('active');
    const label=element('button',node.inputs[i]+' ↙');label.className='slot-name';
    if(isNode){
      label.disabled=true;label.title='Remove the nested block to change this socket.';
    }else{
      label.onclick=()=>{target=isList?listTarget(slot,node.name+' · '+node.inputs[i]):slotTarget(node,i);paint();say('Choose a library block for '+node.name+' · '+node.inputs[i]+'.');};
    }
    wrap.append(label);
    if(isList){
      if(!slot.length)wrap.append(element('p','Empty step list. Add a block here.'));
      slot.forEach((child,childIndex)=>wrap.append(card(child,{list:slot,index:childIndex})));
      dropZone(wrap,spec=>add(spec,listTarget(slot,node.name+' · '+node.inputs[i])));
    }else if(isNode){
      wrap.append(card(slot,{remove:()=>{node.slots[i]='';}}));
    }else{
      wrap.append(field(slot,node.name+' '+node.inputs[i],value=>node.slots[i]=value));
      dropZone(wrap,spec=>add(spec,slotTarget(node,i)));
    }
    el.append(wrap);
  });
  return el;
}
function destinationText(){
  if(!target)return 'Choose a block to add a step. Select a socket to nest a block inside it.';
  if(target.kind==='list')return target.label==='Program'?'Adding a program step. Click a library block or drop it here.':'Adding steps to '+target.label+'. Click a library block or drop it here.';
  return 'Adding to '+target.node.name+' · '+target.node.inputs[target.index]+'. Click a library block or drop it onto the socket.';
}
function paint(){
  $('tree').replaceChildren(...nodes.map((node,index)=>card(node,{list:nodes,index})));
  $('destination').textContent=destinationText();
}
function draw(){paint();save();}
function refreshPrograms(){
  const select=$('program-list');if(!select)return;
  const previous=select.value;
  select.replaceChildren(new Option('Choose a saved program',''));
  for(const item of programs)select.add(new Option(item.name+' · '+(languages[item.language]||item.language),item.id));
  if(programs.some(item=>item.id===previous))select.value=previous;
}
function loadPrograms(){
  try{programs=JSON.parse(localStorage.getItem(PROGRAM_KEY))||[];}catch{programs=[];}
  if(!Array.isArray(programs))programs=[];
  refreshPrograms();
}
function persistPrograms(){
  try{localStorage.setItem(PROGRAM_KEY,JSON.stringify(programs.slice(0,40)));return true;}
  catch{say('Browser storage is full. Delete an old program and try again.');return false;}
}
function saveProgram(name){
  const label=String(name||'').trim();
  if(!label){say('Name the program before saving.');return;}
  const item={id:newId(),name:label,language:picker.value,mode:mode.value,nodes:JSON.parse(JSON.stringify(nodes)),updatedAt:new Date().toISOString()};
  programs=programs.filter(entry=>entry.name!==label);
  programs.unshift(item);
  if(!persistPrograms())return;
  refreshPrograms();
  const select=$('program-list');if(select)select.value=item.id;
  say('Program saved in this browser. Open it from the library.');
}
function openProgram(){
  const select=$('program-list'),id=select?.value;
  const item=programs.find(entry=>entry.id===id);
  if(!item){say('Choose a saved program first.');return;}
  if(Object.hasOwn(languages,item.language))picker.value=item.language;
  if(['free','length','math'].includes(item.mode))mode.value=item.mode;
  nodes=JSON.parse(JSON.stringify(item.nodes||[]));
  if(!Array.isArray(nodes)||!nodes.length)nodes=[instantiate(blockLibrary(picker.value).find(spec=>spec.name==='Print'))];
  const note=$('bridge-note');if(note)note.hidden=true;
  $('task').hidden=!tasks[mode.value];$('task').textContent=tasks[mode.value]?.text || '';
  $('run').textContent=['javascript','ruby','python'].includes(picker.value)?'Run':picker.value==='elixir'?'Export to run':'Run online';
  history=[];target=null;library();draw();
  say('Opened '+item.name+'.');
}
function deleteProgram(){
  const select=$('program-list'),id=select?.value;
  if(!id){say('Choose a saved program first.');return;}
  programs=programs.filter(entry=>entry.id!==id);
  persistPrograms();refreshPrograms();say('Saved program removed.');
}
function load(){
  try{custom=JSON.parse(localStorage.getItem('codefield.blockLibrary.'+picker.value)) || [];}catch{custom=[];}
  history=[];target=null;library();
  try{nodes=JSON.parse(localStorage.getItem(key()));}catch{nodes=null;}
  if(!Array.isArray(nodes)){nodes=[instantiate(catalog.find(b=>b.name==='Print'))];nodes[0].slots[0]='"hello"';target=slotTarget(nodes[0],0);}
  $('task').hidden=!tasks[mode.value];$('task').textContent=tasks[mode.value]?.text || '';
  $('run').textContent=['javascript','ruby','python'].includes(picker.value)?'Run':picker.value==='elixir'?'Export to run':'Run online';
  say('');draw();
}
function bridgeFrom(){
  return new URLSearchParams(location.search).get('from');
}
function showBridge(payload){
  const note=$('bridge-note');if(!note||!payload)return;
  note.hidden=false;
  const blocks=countBridgeBlocks(payload.nodes);
  const imported=Array.isArray(payload.nodes)&&payload.nodes.length===1&&payload.nodes[0]?.raw;
  $('bridge-text').textContent='Loaded from '+ (payload.origin==='algorithm'?'Algorithm Studio':'Visual Studio') +' · '+(languages[payload.language]||payload.language)+(blocks?' · '+blocks+' block'+(blocks===1?'':'s'):'')+'. '+(imported?'This plan uses steps that are not blocks yet, so the code arrived as one block. Edit it in the code box, then send it back.':'Edit the blocks, then send the program back.');
}
function applyIncomingBridge(){
  if(bridgeFrom()!=='algorithm')return false;
  const payload=readStudioBridge();
  if(!payload||payload.origin!=='algorithm')return false;
  if(Object.hasOwn(languages,payload.language))picker.value=payload.language;
  mode.value='free';
  nodes=Array.isArray(payload.nodes)&&payload.nodes.length?payload.nodes:[{group:'Program',name:'Imported code',pattern:payload.code,inputs:[],slots:[],raw:true,tip:'Code imported from Algorithm Studio. Edit it here and send it back.'}];
  history=[];target=null;library();$('task').hidden=true;$('run').textContent=['javascript','ruby','python'].includes(picker.value)?'Run':picker.value==='elixir'?'Export to run':'Run online';
  draw();showBridge(payload);
  // The handoff is consumed once. A reload must not overwrite work that was
  // opened or saved after this point.
  try{localStorage.setItem(key(),JSON.stringify(nodes));}catch{}
  clearStudioBridge();
  const url=new URL(location.href);url.searchParams.delete('from');window.history.replaceState(null,'',url);
  say('Blocks loaded from Algorithm Studio.');
  return true;
}
$('append').onclick=()=>{target=listTarget(nodes,'Program');paint();say('Choose a library block to append a step.');};
dropZone($('append'),spec=>add(spec,listTarget(nodes,'Program')));
$('undo').onclick=()=>{if(history.length){nodes=JSON.parse(history.pop());target=null;draw();}};
$('search').oninput=showLibrary;$('group').onchange=showLibrary;
picker.onchange=()=>{const note=$('bridge-note');if(note)note.hidden=true;load();};
mode.onchange=()=>{const note=$('bridge-note');if(note)note.hidden=true;load();};
$('open').onclick=()=>{try{sessionStorage.setItem('codefield.blocks.transfer',JSON.stringify({language:picker.value,code:$('code').textContent}));location.assign('./index.html?from=blocks');}catch{say('Browser storage is unavailable. Copy the generated code into Playground.');}};
function sendToAlgorithm(){
  try{
    const plan=nodesToBasePlan(nodes,picker.value);
    saveStudioBridge({origin:'blocks',language:picker.value,code:$('code').textContent,plan:plan.errors.length?'':plan.source,nodes,name:programs.find(item=>item.id===$('program-list')?.value)?.name||''});
    location.assign('./algorithm.html?from=blocks');
  }catch(error){say(error.message);}
}
$('to-algorithm')?.addEventListener('click',sendToAlgorithm);
$('to-plan-top')?.addEventListener('click',sendToAlgorithm);
$('bridge-note-open')?.addEventListener('click',event=>{event.preventDefault();sendToAlgorithm();});
$('run').onclick=async()=>{
  showPanel('output');
  const lang=picker.value;
  if(lang==='elixir'){say('Open the generated program in Playground and download the .exs file to run with Elixir.');return;}
  if(!['ruby','javascript','python'].includes(lang)&&!confirm('Send this program to '+(lang==='rust'?'Rust Playground':'Compiler Explorer')+' to run it?'))return;
  runner?.abort();const current=runner=new AbortController();$('result').textContent='Running…';
  try{
    const res=await runProgram(lang,$('code').textContent,{signal:current.signal});
    if(runner!==current)return;
    const output=(res.output || '').trim();
    renderRunOutput($('result'),{...res,output},{language:lang});
    const task=tasks[mode.value];if(task){
      const has=(ns,name)=>ns.some(n=>n.name===name || has((n.slots||[]).flatMap(slot=>Array.isArray(slot)?slot:slot&&typeof slot==='object'?[slot]:[]),name));
      say(res.ok && output===task.expected && has(nodes,task.method) ? 'Exercise complete ✓' : 'Aim for output '+task.expected+' using '+task.method+'.');
    }
  }catch(error){if(runner===current)$('result').textContent=error.message;}
};
loadPrograms();
load();
applyIncomingBridge();
const form=$('custom-form');
form.onsubmit=event=>{
  event.preventDefault();
  const name=form.elements.blockName.value.trim(),pattern=form.elements.pattern.value.trim();
  if(!name||!pattern)return;
  const numbered=[...pattern.matchAll(/\{([1-9])\}/g)].map(m=>Number(m[1]));
  const inputs=Array.from({length:Math.max(0,...numbered)},(_,i)=>'input '+(i+1));
  if(inputs.some((_,i)=>!numbered.includes(i+1))){say('Number the sockets consecutively from {1}.');return;}
  const spec={group:'My blocks',name,pattern,inputs,tip:pattern};
  custom=custom.filter(b=>b.name!==name);custom.push(spec);
  try{localStorage.setItem('codefield.blockLibrary.'+picker.value,JSON.stringify(custom));}catch{say('Custom block available for this visit. Browser storage is unavailable.');}
  library();$('group').value='My blocks';$('search').value='';showLibrary();form.reset();form.closest('details').open=false;
};
const programForm=$('program-form');
programForm?.addEventListener('submit',event=>{event.preventDefault();saveProgram(programForm.elements.programName.value);programForm.reset();programForm.closest('details').open=false;});
$('program-open')?.addEventListener('click',openProgram);
$('program-delete')?.addEventListener('click',deleteProgram);
$('bridge-dismiss')?.addEventListener('click',()=>{const note=$('bridge-note');if(note)note.hidden=true;clearStudioBridge();});
fetch('./ruby-official-docs.json').then(r=>r.ok?r.json():{}).then(data=>{docs=data;if(picker.value==='ruby')library();}).catch(()=>{});

$('show-blocks').onclick=()=>{ $('block-studio').hidden=false; $('explorer-view').hidden=true; $('show-blocks').setAttribute('aria-pressed','true'); $('show-explorer').setAttribute('aria-pressed','false'); };
$('show-explorer').onclick=()=>{ $('block-studio').hidden=true; $('explorer-view').hidden=false; $('show-blocks').setAttribute('aria-pressed','false'); $('show-explorer').setAttribute('aria-pressed','true'); };
dropZone($('tree'),spec=>add(spec,listTarget(nodes,'Program')));

function showPanel(name){
  const codeTab=$('code-tab'),outputTab=$('output-tab'),codePanel=$('code-panel'),outputPanel=$('output-panel');
  if(!codeTab||!outputTab)return;
  const code=name==='code';
  codeTab.setAttribute('aria-selected',String(code));outputTab.setAttribute('aria-selected',String(!code));
  codePanel.hidden=!code;outputPanel.hidden=code;
}
for(const [tab,name] of [[$('code-tab'),'code'],[$('output-tab'),'output']]){
  tab?.addEventListener('click',()=>showPanel(name));
  tab?.addEventListener('keydown',event=>{if(event.key!=='ArrowLeft'&&event.key!=='ArrowRight')return;event.preventDefault();showPanel(name==='code'?'output':'code');(name==='code'?$('output-tab'):$('code-tab')).focus();});
}
$('copy-code')?.addEventListener('click',async()=>{
  const text=$('code').textContent;
  if(await copyText(text))say('Generated code copied.');
  else say('Copy is unavailable in this browser. Select the code and copy it manually.');
});
showPanel('code');
updateProgramSummary();
