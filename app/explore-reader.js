if (globalThis.__cfRouteStyles?.ensureLazy) await globalThis.__cfRouteStyles.ensureLazy();
import {manualFor} from './language-manuals.js';
import {REFERENCE_LANGUAGES} from './reference-docs.js';

const make=(tag,text='')=>Object.assign(document.createElement(tag),{textContent:text});
function button(label,handler){
  const b=make('button',label);b.type='button'; b.onclick=handler;return b;
}
function link(label,href){
  return Object.assign(make('a',label),{href,target:'_blank',rel:'noopener'});
}
function snapshot(){
  const language=document.querySelector('#language')?.value || 'javascript';
  const source=document.querySelector('#editor .code-input')?.value || '';
  const steps=[...document.querySelectorAll('.value-flow .flow-step')].map(n=>({
    name:n.querySelector('strong')?.textContent || '',value:n.querySelector('code')?.textContent || n.textContent
  }));
  const run=document.querySelector('#editor')?.exploreTrace;
  const trace=run?.source===source&&run.language===language?run.trace:null;
  return {language,source,steps,trace,manual:manualFor(language),ref:REFERENCE_LANGUAGES[language]};
}
function timeline(data){
  const steps=make('ol');steps.className='explore-path';
  for(const [i,step] of data.steps.entries()){
    const item=make('li');
    item.style.setProperty('--step',String(i));
    item.append(make('strong',step.name),make('code',step.value));
    let value;
    try{value=JSON.parse(step.value)}catch{}
    if(value && typeof value==='object'){
      const numbers=Object.entries(value).filter(([,n])=>Number.isFinite(n)).slice(0,32);
      const max=Math.max(1,...numbers.map(([,n])=>Math.abs(n)));
      for(const [key,n] of numbers){
        const row=make('div'),bar=make('meter');
        bar.min=0;bar.max=max;bar.value=Math.abs(n);bar.setAttribute('aria-label',key+' magnitude');
        row.append(make('span',key),bar,make('span',String(n)));item.append(row);
      }
    }
    steps.append(item);
  }
  if(!steps.childElementCount)steps.append(make('li','Place the caret on an expression for a value preview.'));
  return steps;
}
function openReader(data,section){
  const dialog=make('dialog');dialog.className='explore-dialog';
  const header=make('header'), search=make('input'),contents=make('nav'),reader=make('article');
  header.append(make('strong',data.ref.name+' explorer'),link('Full reference ↗','./language-reference.html?language='+data.language),button('Close',()=>dialog.close()));
  search.placeholder='Search topics and examples';search.type='search';search.setAttribute('aria-label',search.placeholder);
  const body=make('div');body.className='explore-columns';
  const sidebar=make('aside');sidebar.append(search,contents);body.append(sidebar,reader);
  dialog.append(header,body);document.body.append(dialog);
  const topics=[{title:'Current code',lead:data.manual.intro,code:data.source},...data.manual.sections];
  function show(item){
    reader.replaceChildren(make('h2',item.title));
    if(item===topics[0])reader.append(playback(data),timeline(data));
    reader.append(make('p',item.lead||''));
    for(const point of item.points||[])reader.append(make('p','• '+point));
    if(item.code)reader.append(make('pre',item.code));
    reader.append(make('h3','Official documentation'),link(data.ref.name+' manual ↗',data.ref.official));
    for(const group of data.ref.groups){
      const details=make('details');details.append(make('summary',group.title));
      for(const page of group.pages)details.append(link(page.title+' ↗',page.url));
      reader.append(details);
    }
    for(const b of contents.children)b.setAttribute('aria-pressed',String(b.textContent===item.title));
    reader.scrollTop=0;
  }
  function filter(){
    const term=search.value.trim().toLowerCase();
    contents.replaceChildren();
    for(const item of topics.filter(t=>JSON.stringify(t).toLowerCase().includes(term))){
      contents.append(button(item.title,()=>show(item)));
    }
    if(!contents.childElementCount)contents.append(make('p','No matching topics.'));
  }
  search.oninput=filter;filter();show(section||topics[0]);dialog.onclose=()=>dialog.remove();dialog.showModal();
}
export function drawExplorer(pane){
  const data=snapshot();
  const actions=make('div');
  actions.append(button('Expand',()=>openReader(snapshot())),button('Refresh',()=>drawExplorer(pane)));
  pane.replaceChildren(actions,timeline(data),make('h3',data.ref.name+' guide'));
  for(const topic of data.manual.sections)pane.append(button(topic.title,()=>openReader(data,topic)));
  pane.append(link('Open reference ↗','./language-reference.html?language='+data.language));
}


function playback(data){
  const steps=data.trace?.steps;
  if(!steps?.length)return make('p',['javascript','ruby'].includes(data.language)?'Run this version, then expand Explore to replay its trace.':'The preview follows the selected expression.');
  const panel=make('section'),toolbar=make('div'),position=make('output'),focus=make('pre'),state=make('div');
  panel.className='explore-replay';
  const slider=Object.assign(make('input'),{type:'range',min:0,max:steps.length-1,step:1});
  slider.setAttribute('aria-label','Recorded step');
  const lines=data.source.split('\n');
  const back=button('Previous',()=>show(Number(slider.value)-1));
  const next=button('Next',()=>show(Number(slider.value)+1));
  const hasChange=(s,i)=>s.changes?.length || s.snapshot?.vars.some(v=>steps[i-1]?.snapshot?.vars?.some(old=>old.name===v.name&&old.display!==v.display));
  const change=button('Next change',()=>{
    const target=steps.findIndex((s,i)=>i>Number(slider.value)&&hasChange(s,i));
    if(target>=0)show(target);
  });
  function show(index){
    const step=steps[index];
    if(!step)return;
    slider.value=index;
    position.textContent='Step '+(index+1)+' / '+steps.length+(step.event==='line'?'':' · '+step.event)+(step.line?' · line '+step.line:'');
    back.disabled=index===0;
    next.disabled=index===steps.length-1;
    change.disabled=!steps.some((s,i)=>i>index&&hasChange(s,i));
    focus.textContent=step.line?lines[step.line-1]||'':step.error?.message||'End of recording';
    state.replaceChildren();
    if(typeof step.story==='string')state.append(make('p',step.story));
    const vars=step.snapshot?.vars||[];
    const before=steps[index-1]?.snapshot?.vars||[];
    for(const v of vars){
      const row=make('div'),previous=before.find(item=>item.name===v.name);
      const changed=previous&&previous.display!==v.display;
      row.append(make('strong',v.name+' · '+v.type),make('code',(changed?previous.display+' → ':'')+v.display));
      row.className=changed?'changed':'';
      state.append(row);
    }
    if(step.outputDelta)state.append(make('pre',step.outputDelta));
    if(step.error?.message)state.append(make('p',step.error.message));
  }
  toolbar.append(back,next,change);
  panel.append(position,slider,toolbar,focus,state);
  slider.oninput=()=>show(Number(slider.value));
  show(Math.max(0,steps.findIndex(s=>s.snapshot?.vars?.length)));
  return panel;
}

