// The loop preview view owns its DOM and its timer. The plan in
// src/loop-preview.js stays pure; this file only paints the current step.
const LOOP_INTERVAL=780;
const motionOn=()=>document.documentElement.dataset.motion!=='off'&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
function orderFor(loop,tokens){
  return loop.reverse?tokens.map((_,index)=>tokens.length-1-index):tokens.map((_,index)=>index);
}
function startLoop(wrap,tokens,{paint,order}){
  let stepIndex=0;
  paint(stepIndex);
  if(tokens.length<2)return;
  let timer=0;
  const stop=()=>{
    if(timer){clearInterval(timer);timer=0;}
    document.removeEventListener('visibilitychange',onVisibility);
    wrap.stopLoop=()=>{};
  };
  const tick=()=>{
    if(!wrap.isConnected){stop();return;}
    if(!motionOn()||wrap.closest('[hidden]')||!wrap.offsetParent)return;
    stepIndex=(stepIndex+1)%order.length;
    paint(stepIndex);
  };
  const onVisibility=()=>{
    if(!wrap.isConnected){stop();return;}
    if(document.hidden){if(timer){clearInterval(timer);timer=0;}return;}
    if(!timer)timer=setInterval(tick,LOOP_INTERVAL);
  };
  if(!document.hidden)timer=setInterval(tick,LOOP_INTERVAL);
  document.addEventListener('visibilitychange',onVisibility);
  wrap.stopLoop=stop;
}
function paintFull({loop,tokens,current,extra,step,wrap,order,stepIndex}){
  const arrayIndex=order[stepIndex];
  const token=loop.tokens[arrayIndex];
  const tokenIndex=token.index??arrayIndex;
  tokens.forEach((element,index)=>element.classList.toggle('is-current',index===arrayIndex));
  current.textContent=token.display;
  extra.textContent=token.extra||'';
  extra.hidden=!token.extra;
  step.textContent=(tokenIndex+1)+' / '+(loop.total??tokens.length);
  wrap.dataset.loopIndex=String(tokenIndex);
}
function paintCompact({loop,tokens,current,track,wrap,order,stepIndex}){
  const arrayIndex=order[stepIndex];
  const token=loop.tokens[arrayIndex];
  const tokenIndex=token.index??arrayIndex;
  tokens.forEach((element,index)=>element.classList.toggle('is-current',index===arrayIndex));
  current.textContent=(loop.variable||'item')+' = '+token.display+(token.extra?' · '+token.extra:'')+' · '+(tokenIndex+1)+' / '+(loop.total??tokens.length);
  wrap.dataset.loopIndex=String(tokenIndex);
  if(track.scrollWidth>track.clientWidth){
    const active=tokens[arrayIndex];
    active?.scrollIntoView?.({block:'nearest',inline:'center'});
  }
}
export function createLoopPreview(loop,name,{compact=false}={}){
  const wrap=document.createElement('div');
  wrap.className=compact?'completion-loop':'method-loop-preview';
  wrap.dataset.loopMethod=name;
  wrap.dataset.loopIndex='0';
  if(compact)wrap.setAttribute('aria-hidden','true');
  else{
    wrap.setAttribute('role','img');
    wrap.setAttribute('aria-label',loop.label||((name||'Method')+' loop preview'));
  }
  const track=document.createElement('div');
  track.className=compact?'completion-loop-track':'method-loop-track';
  if(!compact)track.setAttribute('aria-hidden','true');
  const tokens=loop.tokens.map(token=>{
    const element=document.createElement('span');
    element.className='method-loop-token';
    element.textContent=token.display;
    track.append(element);
    return element;
  });
  if(!compact&&loop.more>0){
    const more=document.createElement('span');
    more.className='method-loop-more';
    more.textContent='+'+loop.more+' more';
    track.append(more);
  }
  let current;
  let extra=null;
  let step=null;
  if(compact){
    const label=document.createElement('span');
    label.className='completion-loop-label';
    label.textContent='↻';
    current=document.createElement('span');
    current.className='completion-loop-current';
    wrap.append(label,track,current);
  }else{
    const head=document.createElement('div');head.className='method-loop-head';
    const title=document.createElement('span');title.className='method-loop-label';title.textContent='LOOP PREVIEW';
    const block=document.createElement('span');block.className='method-loop-block';block.textContent=loop.blockLabel||'with a block';
    const meta=document.createElement('span');meta.className='method-loop-meta';meta.textContent=loop.meta||'';
    head.append(title,block,meta);
    const readout=document.createElement('div');readout.className='method-loop-readout';readout.setAttribute('aria-hidden','true');
    const varLabel=document.createElement('span');varLabel.className='method-loop-var';varLabel.textContent=(loop.variable||'item')+' = ';
    current=document.createElement('code');current.className='method-loop-current';
    extra=document.createElement('span');extra.className='method-loop-extra';
    step=document.createElement('span');step.className='method-loop-step';
    readout.append(varLabel,current,extra,step);
    const result=document.createElement('div');result.className='method-loop-result';result.textContent=loop.resultNote||'';
    wrap.append(head,track,readout,result);
  }
  if(!tokens.length){
    current.textContent=compact?(loop.variable||'item')+' = — · 0 / 0':'—';
    if(step)step.textContent='0 / 0';
    return wrap;
  }
  const order=orderFor(loop,tokens);
  const paint=compact
    ?stepIndex=>paintCompact({loop,tokens,current,track,wrap,order,stepIndex})
    :stepIndex=>paintFull({loop,tokens,current,extra,step,wrap,order,stepIndex});
  startLoop(wrap,tokens,{paint,order});
  return wrap;
}
// Keep one compact loop (or the reason it cannot run yet) in the selected
// completion row at phone widths. Replaces any previous compact strip, and
// stops its timer instead of waiting for the next disconnected tick.
export function syncCompactLoop(row,loop,name,reason=''){
  for(const old of document.querySelectorAll('.completion-loop')){old.stopLoop?.();old.remove();}
  if(!row||innerWidth>760)return;
  if(loop?.available){row.append(createLoopPreview(loop,name,{compact:true}));return;}
  if(reason){
    const hint=document.createElement('div');
    hint.className='completion-loop completion-loop-hint';
    hint.dataset.loopMethod=name||'';
    hint.setAttribute('aria-hidden','true');
    hint.textContent='↻ '+reason;
    row.append(hint);
  }
}
// The phone method card is clipped by the narrow split rail. When the popup is
// closed after typing arguments, keep the same compact loop on the active
// method row so the animation stays on screen.
export function syncRailLoop(loop,name){
  for(const old of document.querySelectorAll('.completion-loop')){old.stopLoop?.();old.remove();}
  if(innerWidth>760||!loop?.available)return;
  const row=document.querySelector('#selected-methods .selected-method.is-active');
  if(row&&(!row.dataset.method||row.dataset.method===name))row.append(createLoopPreview(loop,name,{compact:true}));
}
