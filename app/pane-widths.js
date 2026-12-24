// Ratios follow the workspace, never the physical screen. Minima are enforced
// again on resize without losing the user's preferred split on larger displays.
export function fitWidths(ratios,minima,total){
  if(total<minima.reduce((a,b)=>a+b,0))return null;
  const widths=minima.map(()=>0);
  let pending=ratios.map((_,i)=>i);
  while(pending.length){
    const weight=pending.reduce((sum,i)=>sum+ratios[i],0);
    const small=pending.filter(i=>total*ratios[i]/weight<minima[i]);
    if(!small.length){
      for(const i of pending)widths[i]=total*ratios[i]/weight;
      break;
    }
    for(const i of small){widths[i]=minima[i];total-=minima[i]}
    pending=pending.filter(i=>!small.includes(i));
  }
  return widths;
}

export function mountPaneWidths(grid,panes,minima,labels,key,minViewport){
  if(!grid?.isConnected||panes.some(pane=>!pane)||grid.hasAttribute('data-resizable'))return;
  const storageKey='codefield.widths.v1.'+key;
  const desktop=matchMedia('(min-width:'+minViewport+'px)');
  let ratios=null,drag=null,frame=0,active=false;
  try{
    const value=JSON.parse(localStorage.getItem(storageKey));
    if(Array.isArray(value)&&value.length===panes.length&&value.every(x=>Number.isFinite(x)&&x>0&&x<1))ratios=value;
  }catch{}
  grid.dataset.resizable=key;
  const widths=()=>panes.map(p=>p.getBoundingClientRect().width);
  const clear=()=>{if(grid.style.gridTemplateColumns)grid.style.removeProperty('grid-template-columns')};
  function store(){
    try{
      if(ratios)localStorage.setItem(storageKey,JSON.stringify(ratios));
      else localStorage.removeItem(storageKey);
    }catch{}
  }
  function display(values){
    grid.style.setProperty('grid-template-columns',values.map(x=>x+'fr').join(' '),'important');
  }
  function move(i,start,delta){
    const change=Math.min(start[i+1]-minima[i+1],Math.max(minima[i]-start[i],delta));
    const values=start.slice();
    values[i]+=change;
    values[i+1]-=change;
    const total=values.reduce((a,b)=>a+b,0);
    ratios=values.map(x=>x/total);
    display(values);
    sync(values);
  }
  function sync(values){
    for(const [i,handle] of handles.entries()){
      const max=Math.floor(values[i]+values[i+1]-minima[i+1]);
      const now=Math.round(values[i]);
      handle.setAttribute('aria-valuemin',minima[i]);
      handle.setAttribute('aria-valuemax',Math.max(now,max));
      handle.setAttribute('aria-valuenow',now);
      handle.setAttribute('aria-valuetext',now+' pixels');
    }
  }
  function refresh(){
    frame=0;
    if(drag)return;
    const style=getComputedStyle(grid);
    const gap=parseFloat(style.columnGap)||0;
    grid.style.setProperty('--split-gap',gap+'px');
    const total=grid.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight)-(parseFloat(style.columnGap)||0)*(panes.length-1);
    const visible=desktop.matches&&style.display==='grid'&&panes.every(p=>p.offsetWidth>0&&!p.classList.contains('core-expanded-panel'));
    const values=visible&&ratios&&fitWidths(ratios,minima,total);
    if(values)display(values);else clear();
    const sizes=widths();
    active=visible&&sizes.every((size,i)=>size>=minima[i]-1)&&panes.every((p,i)=>!i||p.getBoundingClientRect().left>=panes[i-1].getBoundingClientRect().right);
    if(!active&&values)clear();
    for(const handle of handles)handle.hidden=!active;
    if(active)sync(sizes);
  }
  function schedule(){if(!frame)frame=requestAnimationFrame(refresh)}
  function reset(){ratios=null;clear();store();refresh()}
  const handles=labels.map((label,i)=>{
    const handle=document.createElement('div');
    handle.className='pane-grip ws-splitter';
    handle.hidden=true;
    handle.tabIndex=0;
    handle.style.gridColumn=(i+1)+' / '+(i+2);
    handle.setAttribute('role','separator');
    handle.setAttribute('aria-label',label);
    handle.setAttribute('aria-orientation','vertical');
    handle.title=label+' · Drag or use arrow keys · Double-click or press Enter to reset';
    handle.addEventListener('dblclick',reset);
    handle.onkeydown=e=>{
      if(e.key==='Enter'){e.preventDefault();reset();return}
      const amount=e.shiftKey?40:12;
      const delta={ArrowRight:amount,ArrowLeft:-amount,Home:-Infinity,End:Infinity}[e.key];
      if(delta===undefined)return;
      e.preventDefault();
      move(i,widths(),delta);
      store();
    };
    handle.onpointerdown=e=>{
      if(!active||drag||e.button!==0)return;
      drag={start:widths(),x:e.clientX,id:e.pointerId};
      handle.setPointerCapture(e.pointerId);
      handle.classList.add('dragging');
    };
    handle.onpointermove=e=>{
      if(drag?.id===e.pointerId&&handle.hasPointerCapture(e.pointerId))move(i,drag.start,e.clientX-drag.x);
    };
    handle.onlostpointercapture=e=>{
      if(drag?.id!==e.pointerId)return;
      drag=null;
      handle.classList.remove('dragging');
      store();
      schedule();
    };
    grid.append(handle);
    return handle;
  });
  const observer=new ResizeObserver(schedule);
  for(const el of [grid,...panes])observer.observe(el);
  desktop.addEventListener('change',schedule);
  refresh();
}
