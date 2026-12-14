import {mountWorkspaceRail} from '../workspace-rail.js';
mountWorkspaceRail(document.querySelector('body > header'), './');
import {createEditor} from '../workspace-editor.js';
import {compile,execute,emit,languages,switchSource} from '../iron-engine/core.js';
import {scripts,renderers,fields,object,attach,normalize,scene} from './model.js';
import {scriptById} from './script-board-model.js';
import {createSceneRenderer} from './script-board-scene.js';

const $=id=>document.getElementById(id);
const store='codefield.iron.scene.v1';
const modes=['up','pseudo',...languages];
const label=lang=>({up:'UP Lang',pseudo:'Pseudocode',cpp:'C++',csharp:'C#',javascript:'JavaScript',typescript:'TypeScript'})[lang]||lang[0].toUpperCase()+lang.slice(1);
for(const mode of modes){
  $('edit-mode').add(new Option(label(mode),mode));
  if(![...$('view').options].some(option=>option.value===mode))$('view').add(new Option(label(mode),mode));
}
let objects=[object('orbit','Satellite'),object('pulse','Beacon',3),object('particles','Stardust',2)];
try{if(localStorage.getItem(store))objects=normalize(JSON.parse(localStorage.getItem(store)),modes);}catch{}
let selected=0,index=0,editor,components=[],current,step=0,timer,revision=0,task=0,editing=false;
const owner=()=>objects[selected], active=()=>owner().scripts[index];
const cache=new WeakMap();
const visual=createSceneRenderer($('screen').querySelector('canvas'),{
  getComponents:()=>components,reduceMotion:matchMedia('(prefers-reduced-motion:reduce)').matches,
  getSoloId:()=>$('solo').ariaPressed==='true'?'object-'+selected:null
});
function node(tag,text){const el=document.createElement(tag);el.textContent=text;return el;}
function button(text,action,pressed){
  const b=node('button',text);b.type='button';b.onclick=action;
  if(pressed!==undefined)b.setAttribute('aria-pressed',String(pressed));return b;
}
function say(text,bad=false){$('feedback').textContent=text;$('feedback').classList.toggle('bad',bad);}
let serving,deploying=false;
async function reloadGuest(action){
  if(deploying)return;
  deploying=true;
  const panel=$('server-state'),base=serving,ticket=revision;
  $('refresh').disabled=$('undo-guest').disabled=$('apply-guest').disabled=true;
  panel.textContent=action==='status'?'Checking running revision…':'Verifying and waiting for Iron to serve the change…';
  try{
    const payload={action,base};
    if(action==='apply')Object.assign(payload,{source:active().source,language:active().language,values:owner().values});
    const [{verifyRust},{lockProgram}]=await Promise.all([import('../iron-engine/verify-rust.js'),import('../iron-engine/core.js')]);
    const native=await verifyRust(lockProgram(active().source,active().language),owner().values,AbortSignal.timeout(30000));
    if(id!==revision)return;
    if(native!==null){
      if(native!==current.result)throw Error('Interpreter and compiled Rust disagree.');
      say('✓ Local Rust matched the scene · '+native);return;
    }
    const response=await fetch('/api/iron/verify',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
    if(response.status===429)throw Error('Another check is running. Refresh in a moment.');
    if(![200,422].includes(response.status))throw Error('Open Scene Lab using node serve.mjs --guest on port 8789.');
    const data=await response.json();
    if(data.error){
      if(data.line&&ticket===revision){$('deploy').close();goLine(data.line);say('Line '+data.line+' · '+data.error,true);}
      throw Error(data.error);
    }
    serving=data.serving;
    panel.textContent=(data.rolledBack?'Rolled back to '+serving+'\n':data.unchanged?'Already current\n':data.staged?'Staged '+data.staged+'\n':'')+
      'Serving '+serving+(data.previous?'\nPrevious '+data.previous:'');
    $('undo-guest').disabled=!data.previous;
    $('apply-guest').disabled=$('verify').disabled;
    if(action!=='status'&&ticket===revision)say((data.rolledBack?'Rolled back':'Serving')+' · '+serving);
  }catch(e){panel.textContent=e.message;}
  finally{$('refresh').disabled=false;deploying=false;}
}
$('guest').onclick=()=>{$('deploy').showModal();reloadGuest('status');};
$('close-guest').onclick=()=>$('deploy').close();
$('refresh').onclick=()=>reloadGuest('status');
$('apply-guest').onclick=()=>reloadGuest('apply');
$('undo-guest').onclick=()=>reloadGuest('undo');
function save(){
  try{localStorage.setItem(store,JSON.stringify(objects));$('saved').textContent='Saved locally';}
  catch{$('saved').textContent='Export to save';}
}
function getRun(s,o){
  const old=cache.get(s);
  if(old?.source===s.source&&old.values===o.values&&old.language===s.language)return old;
  let run={source:s.source,values:o.values,language:s.language};
  try{run.ir=compile(s.source,s.language);Object.assign(run,execute(run.ir,o.values));}
  catch(err){run.error=err.detail||{message:err.message};}
  cache.set(s,run);return run;
}
function stop(){clearInterval(timer);timer=null;$('play').textContent='Play';}
function goLine(line){
  if(!line)return;
  const lines=editor.getValue().split('\n'),at=lines.slice(0,line-1).reduce((a,s)=>a+s.length+1,0);
  editor.selectRange(at,at+(lines[line-1]?.length||0));editor.focus();
}
function draw(){
  const s=active(),o=owner(),event=current.trace?.[step];
  const frame=event&&step<current.trace.length-1;
  components=scene(objects,(a,b)=>{
    if(frame&&s===a)return Number(event.value);
    return getRun(a,b).result;
  });
  const field=fields(o.type).find(f=>f.key===s.key);
  const actual=components[selected+1].values[s.key];
  $('target').textContent=field.label+(s.enabled?'':' · disabled');
  $('out').textContent=actual+(field.unit||'');
  $('result').textContent=current.result??'—';
  $('binding').textContent=o.name+' / '+field.label;
  const value=frame?Number(event.value):current.result;
  const shadowed=o.scripts.slice(index+1).some(a=>a.enabled&&a.key===s.key&&!getRun(a,o).error);
  $('overlay').textContent=(!s.enabled?'Script off':shadowed?'Later script controls '+field.label:current.error?'Source needs attention':
    (frame?'L'+event.line+'  ·  ':'')+value+' × '+s.scale+' → '+actual+(field.unit||'')+
    (Math.abs(value*s.scale-actual)>.0001?' (range '+field.min+'–'+field.max+')':''));
  visual.render();
}
function inspect(j,jump=false){
  const list=current.trace||[];
  step=Math.max(0,Math.min(j,list.length-1));
  const event=list[step],position=$('position');
  $('step').value=step;
  position.textContent=event?(step+1)+' / '+list.length:'—';
  $('back').disabled=!step;$('forward').disabled=step>=list.length-1;
  $('play').disabled=!event;
  for(const bar of $('chart').children)bar.ariaPressed=String(step>=+bar.dataset.start&&step<+bar.dataset.end);
  const box=$('details');box.replaceChildren();
  if(event){
    const mode=$('view').value;
    if(mode==='trace'){
      const action=event.op==='if'?(event.value?'Branch taken':'Branch skipped'):event.name||event.op;
      box.append(button('L'+event.line+'   '+action+'  →  '+event.value,()=>goLine(event.line),true));
      box.append(node('div',current.ir.input+' = ['+owner().values.join(', ')+']'));
      for(const [key,v] of Object.entries(event.locals))box.append(node('div',key+' = '+v));
      if(current.truncated)box.append(node('small','First 512 of '+current.steps+' observations. Result includes all steps.'));
    }else if(mode==='ir')box.textContent=JSON.stringify(current.ir,null,2);
    else{
      const target=emit(current.ir,mode);
      target.mapping.forEach(({line,source,id})=>{
        const b=button(target.code.split('\n')[line-1],()=>goLine(source),event.id===id);
        b.title='Source line '+source;box.append(b);
      });
      const row=box.querySelector('[aria-pressed=true]');
      if(row)box.scrollTop+=row.getBoundingClientRect().top-box.getBoundingClientRect().top-box.clientHeight*.4;
    }
    if(jump)goLine(event.line);
  }else box.textContent=current.error?.message||'No observed values.';
  draw();
}
function update(){
  stop();revision++;
  const s=active();
  current=getRun(s,owner());
  $('verify').disabled=!!current.error;
  const list=current.trace||[],chart=$('chart');
  chart.replaceChildren();$('step').max=Math.max(0,list.length-1);
  const stride=Math.max(1,Math.ceil(list.length/48));
  const max=Math.max(1,...list.map(e=>Math.abs(e.value)));
  for(let i=0;i<list.length;i+=stride){
    const e=list[i],b=button('',()=>{stop();inspect(i,true);});
    b.title='Step '+(i+1)+' · line '+e.line+' · '+(e.name||e.op)+' → '+e.value;
    b.setAttribute('aria-label',b.title);b.dataset.start=i;b.dataset.end=i+stride;
    b.style.height=(12+88*Math.abs(e.value)/max)+'%';chart.append(b);
  }
  if(current.error){
    const {line,message}=current.error;say((line?'Line '+line+' · ':'')+message,true);
    if(line){
      editor.setErrorLine?.(line);
      $('feedback').replaceChildren(button('L'+line+' · '+message,()=>goLine(line)));
    }
  }else{
    editor.clearErrorLine?.();
    say('Interpreted · '+current.steps+' steps   /   '+current.ir.signature+'   /   Select a bar to replay the source.');
  }
  inspect(list.length-1);save();
}
function load(){
  stop();editing=true;
  const s=active();
  editor?.destroy();$('pad').replaceChildren();
  const syntax=['ruby','rust','go','javascript','c','cpp','csharp','java','crystal','python','elixir'].includes(s.language)?s.language:'pseudocode';
  editor=createEditor('#pad',{surface:'studio',language:syntax,
    layers:['language'],label:'Scene script editor',value:s.source,autoIndent:true,
    onChange:source=>{if(editing||active()!==s)return;s.source=source;update();}});
  editing=false;
  $('script-title').textContent=label(s.language)+' · '+s.label;
  $('edit-mode').value=s.language;
  $('name').value=owner().name;$('values').value=JSON.stringify(owner().values);
  $('renderer').value=owner().type;
  $('prop').replaceChildren(...fields(owner().type).map(f=>new Option(f.label,f.key)));
  $('prop').value=s.key;$('factor').value=s.scale;
  $('delete').disabled=objects.length===1;$('add').disabled=$('fork').disabled=objects.length>=9;
  hierarchy();stack();update();
}
function choose(i,j=0){selected=i;index=j;load();}
function addScript(i,j){
  const o=objects[i];
  if(o.scripts.length>=8)return say('Each object can hold eight scripts.',true);
  attach(o,j);choose(i,o.scripts.length-1);
}
function hierarchy(){
  $('objects').replaceChildren(...objects.map((o,i)=>{
    const b=button('',()=>choose(i),i===selected);
    b.append(node('b',scriptById(o.type).glyph),node('strong',o.name),node('small',scriptById(o.type).name+' · '+o.scripts.length+' attached'));
    b.ondragover=event=>{if(event.dataTransfer.types.includes('Files'))event.preventDefault()};
    b.ondrop=async event=>{
      event.preventDefault();
      const file=event.dataTransfer.files[0];
      if(!file||file.size>65536||o.scripts.length>=8)return say('Choose one small source file and an object with a free slot.',true);
      try{
        const ext=file.name.split('.').pop().toLowerCase();
        const language=({rb:'ruby',py:'python',js:'javascript',rs:'rust',ts:'typescript',cs:'csharp',kt:'kotlin',ex:'elixir',cr:'crystal'})[ext]||ext;
        if(!modes.includes(language))throw Error('Unsupported script extension.');
        const source=await file.text();
        if(source.length>16384||objects[i]!==o||o.scripts.length>=8)throw Error('Check file length and object selection.');
        compile(source,language);
        attach(o,0);Object.assign(o.scripts.at(-1),{label:file.name.slice(0,40),language,source});
        choose(i,o.scripts.length-1);save();say('Attached '+file.name+'. Choose the field and scale to control.');
      }catch(error){say(error.message,true)}
    };
    b.title='Drop a supported source file to drive a property';
    return b;
  }));
}
function stack(){
  const items=owner().scripts;
  $('components').replaceChildren(...items.map((s,i)=>{
    const row=node('div','');row.className='component';
    const check=node('input','');check.type='checkbox';check.checked=s.enabled;
    check.setAttribute('aria-label','Enable '+s.label);check.onchange=()=>{s.enabled=check.checked;update();};
    const remove=button('×',()=>{items.splice(i,1);choose(selected,Math.max(0,i-1));});
    remove.disabled=items.length===1;remove.title='Remove script';
    const up=button('↑',()=>{items.splice(i,1);items.splice(i-1,0,s);choose(selected,i-1);});
    up.disabled=!i;up.title='Run earlier';
    row.append(check,button(s.label+' → '+s.key,()=>choose(selected,i),i===index),up,remove);return row;
  }));
}
const sendToUp=button('Translate in UP ↗',()=>{
  try{
    sessionStorage.setItem('iron.fromScene',JSON.stringify({...active(),values:owner().values}));
    location.href='./iron-engine/index.html#from-scene';
  }catch{say('Session storage is unavailable. Export the scene to keep your work.',true)}
});
$('verify').after(sendToUp);
scripts.forEach(([name,desc],j)=>{
  let dragging=false;
  const b=button('',()=>{if(!dragging)addScript(selected,j);});
  b.onpointerdown=e=>{
    if(e.button!==0)return;
    dragging=false;
    const x=e.clientX,y=e.clientY;
    b.setPointerCapture(e.pointerId);
    let target;
    b.onpointermove=event=>{
      if(!dragging&&Math.hypot(event.clientX-x,event.clientY-y)<6)return;
      dragging=true;
      b.style.transform='translate('+(event.clientX-x)+'px,'+(event.clientY-y)+'px)';
      b.style.pointerEvents='none';b.style.zIndex='3';b.style.position='relative';
      target?.classList.remove('over');
      target=document.elementFromPoint(event.clientX,event.clientY)?.closest('#objects button');
      target?.classList.add('over');
    };
    b.onpointerup=b.onpointercancel=event=>{
      const to=[...$('objects').children].indexOf(target);
      target?.classList.remove('over');b.removeAttribute('style');
      b.onpointermove=b.onpointerup=b.onpointercancel=null;
      if(event.type==='pointerup'&&dragging&&to>=0)addScript(to,j);
      setTimeout(()=>{dragging=false;},0);
    };
  };
  b.append(node('b','ƒ'),node('strong',name),node('small',desc));$('library').append(b);
});
for(const type of renderers){
  const script=scriptById(type);$('renderer').add(new Option(script.name,type));
  const b=button('',()=>{$('create').close();objects.push(object(type,script.name+' '+(objects.length+1)));choose(objects.length-1);});
  b.append(node('b',script.glyph),node('strong',script.name),node('small',script.blurb));$('choices').append(b);
}
$('name').oninput=e=>{owner().name=e.target.value;hierarchy();draw();save();};
$('renderer').onchange=e=>{
  owner().type=e.target.value;const choices=fields(owner().type);
  owner().scripts.forEach((s,i)=>s.key=choices[i%choices.length].key);
  load();
};
$('values').oninput=e=>{
  try{
    const xs=JSON.parse(e.target.value);
    if(!Array.isArray(xs)||xs.length>1024||xs.some(n=>!Number.isInteger(n)||n< -2147483648||n>2147483647))throw Error();
    owner().values=xs;update();
  }catch{stop();revision++;$('verify').disabled=true;say('Enter a JSON array of 32-bit integers. Showing last valid input.',true);}
};
$('prop').onchange=e=>{active().key=e.target.value;stack();update();};
$('factor').oninput=e=>{if(e.target.value!==''&&e.target.validity.valid){active().scale=Number(e.target.value);update();}};
$('add').onclick=()=>$('create').showModal();$('cancel').onclick=()=>$('create').close();
$('delete').onclick=()=>{objects.splice(selected,1);choose(0);};
$('fork').onclick=()=>{const copy=structuredClone(owner());copy.name+=' copy';objects.push(copy);choose(objects.length-1,index);};
$('solo').onclick=()=>{$('solo').ariaPressed=String($('solo').ariaPressed!=='true');draw();};
const pause=()=>$('pause').textContent=visual.isPaused()?'Resume':'Pause';
$('pause').onclick=()=>{visual.setPaused(!visual.isPaused());pause();};pause();
$('restart').onclick=()=>visual.reset();
$('step').oninput=e=>{stop();inspect(Number(e.target.value));};
$('back').onclick=()=>{stop();inspect(step-1,true);};
$('forward').onclick=()=>{stop();inspect(step+1,true);};
$('view').onchange=()=>inspect(step);
$('play').onclick=()=>{
  if(timer)return stop();
  if(step>=current.trace.length-1)inspect(0);
  $('play').textContent='Stop';
  timer=setInterval(()=>{if(step>=current.trace.length-1)return stop();inspect(step+1);},450);
};
$('edit-mode').onchange=()=>{
  const s=active(),next=$('edit-mode').value,position=step;
  try{
    if(current.error)throw Error('Resolve the current error before converting.');
    const generated=switchSource(current.ir,next,s.drafts?.[next]);
    s.drafts??={};
    s.drafts[s.language]=s.source;
    s.source=generated;s.language=next;
    load();inspect(position);
  }catch(e){$('edit-mode').value=s.language;say(e.message,true);}
};
$('verify').onclick=async()=>{
  const id=revision;
  $('verify').disabled=true;say('Checking this input with rustc…');
  try{
    const response=await fetch('/api/iron/verify',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({source:active().source,language:active().language,values:owner().values})});
    const data=await response.json();
    if(id!==revision)return;
    if(!response.ok||typeof data.result!=='number')throw Error(response.status===422?data.error:'Open the Iron launcher on port 8789 for native verification.');
    if(data.result!==current.result)throw Error('Interpreter and compiled Rust disagree.');
    say('✓ Rust matched the interpreter on this input · '+data.result);
  }catch(e){if(id===revision)say(e.message.includes('JSON')?'Use the Iron launcher on port 8789.':e.message,true);}
  finally{if(id===revision)$('verify').disabled=!!current.error;}
};
$('export').onclick=()=>{
  const a=node('a','');a.download='iron-scene.json';
  a.href=URL.createObjectURL(new Blob([JSON.stringify(objects,null,2)],{type:'application/json'}));a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),1500);
};
$('import').onclick=()=>$('file').click();
$('file').onchange=async e=>{
  const file=e.target.files[0];if(!file)return;
  try{
    if(file.size>1500000)throw Error('Choose a smaller scene.');
    const next=normalize(JSON.parse(await file.text()),modes);
    if(confirm('Replace the current scene with the imported scene?')){objects=next;choose(0);}
  }catch(err){say(err.message,true);}finally{e.target.value='';}
};
const tasks=[['Predict the radius','Select Satellite. Add 5 to the input array. How far does the orbit move with a multiplier of 6?'],['Find a skipped branch','In Positive total, scrub to the negative input. Which source line skips it?'],['Build a beat','Add Pulse, attach Hits to tempo and multiply by 30. Change the threshold inside the script.'],['Compare two algorithms','Duplicate a satellite and attach Energy to radius. Try a smaller scale. Which grows faster?']];
function lesson(){[$('mission').textContent,$('hint').textContent]=tasks[task];}
$('next').onclick=()=>{task=(task+1)%tasks.length;lesson();};lesson();
if(location.hash==='#try'&&sessionStorage.getItem('iron.try')){
  const {source,name,language,values}=JSON.parse(sessionStorage.getItem('iron.try'));
  sessionStorage.removeItem('iron.try');
  if(objects.length<9&&typeof source==='string'&&typeof name==='string'){
    const preview=object('orbit',name);
    if(Array.isArray(values)&&values.length<=1024&&values.every(Number.isSafeInteger))preview.values=values;
    preview.scripts[0].source=source;
    if(!modes.includes(language))throw Error('Unknown source language.');
    preview.scripts[0].language=language;
    preview.scripts[0].label=name;
    selected=objects.push(preview)-1;
  }else alert('The scene is full. Remove an object first.');
}
load();
