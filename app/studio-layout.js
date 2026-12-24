(()=>{
let activePin=null;
function setup(){
  const panel=document.querySelector('.editor-area > .insights-panel, #practice-insights');
  const input=document.querySelector('#practice-editor .code-input,#editor .code-input');
  if(!panel||!input||panel.querySelector('.overview-pin'))return false;
  const pin=document.createElement('section');
  pin.className='overview-pin';pin.setAttribute('aria-label','Overview');
  pin.innerHTML='<div class="pin-head"><strong>Overview</strong><small></small></div><div class="pin-graph" aria-label="Source line lengths"></div><div class="pin-key"><span>Assignments</span><span>Loops</span><span>Branches</span><span>Returns</span></div>';
  panel.append(pin);
  activePin={panel,input,pin};
  const graph=pin.querySelector('.pin-graph');
  const label=pin.querySelector('small');
  const keyEls=[...pin.querySelectorAll('.pin-key span')];
  let source,step=0,paintedStep=0,active=null,bars=[];
  const tests=[/(?:^|[^!<>=])=(?!=|>)|:=/,/\b(for|while|until|loop|foreach|each|map|filter|reduce)\b/,/\b(if|else|match|case|unless|switch)\b/,/\b(return|yield)\b/];
  const lineAt=(text,position)=>{
    let line=0;
    for(let at=text.indexOf('\n');at!==-1&&at<position;at=text.indexOf('\n',at+1))line++;
    return line;
  };
  const bindClick=(button,index)=>{
    button.onclick=()=>{
      const item=bars[index];
      if(!item)return;
      input.focus({preventScroll:true});
      input.setSelectionRange(item.at,item.at+item.length);
      input.scrollTop=Math.max(0,item.line*parseFloat(getComputedStyle(input).lineHeight)-input.clientHeight/3);
      input.dispatchEvent(new Event('select',{bubbles:true}));
      update();
    };
  };
  const makeButton=(item,index)=>{
    const button=document.createElement('button');
    button.type='button';button.title=item.title;button.setAttribute('aria-label',item.title);
    button.dataset.kind=item.kind;button.style.setProperty('--pct',item.pct);
    bindClick(button,index);
    return {button,title:item.title,kind:item.kind,pct:item.pct,at:item.at,length:item.length,line:item.line};
  };
  function update(){
    if(!pin.isConnected)return;
    if(source!==input.value){
      source=input.value;
      const lines=source.split('\n'),counts=[0,0,0,0];
      const lengths=new Array(lines.length),starts=new Array(lines.length),kinds=new Array(lines.length);
      let max=1,offset=0;
      for(let i=0;i<lines.length;i++){
        const line=lines[i],length=line.length;
        lengths[i]=length;starts[i]=offset;offset+=length+1;
        if(length>max)max=length;
        const text=line.replace(/(["']).*?\1/g,'').replace(/^\s*(#|\/\/).*/,'');
        const type=tests.findIndex(r=>r.test(text));
        kinds[i]=type;
        if(type>=0)counts[type]++;
      }
      step=Math.ceil(lines.length/72);
      const labelText=lines.length+' lines · select a bar to jump';
      if(label.textContent!==labelText)label.textContent=labelText;
      for(let i=0;i<keyEls.length;i++){
        const value=String(counts[i]);
        if(keyEls[i].dataset.count!==value)keyEls[i].dataset.count=value;
      }
      const next=[];
      for(let i=0;i<lines.length;i+=step){
        const end=Math.min(i+step,lines.length);
        let peak=i;
        for(let j=i+1;j<end;j++)if(lengths[j]>lengths[peak])peak=j;
        const title='Line '+(peak+1)+' · '+(lines[peak].trim().slice(0,100)||'Blank');
        next.push({title,kind:String(kinds[peak]),pct:Math.max(8,Math.round(100*lengths[peak]/max))+'%',at:starts[peak],length:lengths[peak],line:peak});
      }
      if(step!==paintedStep){
        const fragment=document.createDocumentFragment();
        bars=next.map((item,index)=>{const bar=makeButton(item,index);fragment.append(bar.button);return bar;});
        graph.replaceChildren(fragment);active=null;paintedStep=step;
      }else{
        const shared=Math.min(next.length,bars.length);
        for(let index=0;index<shared;index++){
          const item=next[index],bar=bars[index],button=bar.button;
          if(bar.title!==item.title){bar.title=item.title;button.title=item.title;button.setAttribute('aria-label',item.title);}
          if(bar.kind!==item.kind){bar.kind=item.kind;button.dataset.kind=item.kind;}
          if(bar.pct!==item.pct){bar.pct=item.pct;button.style.setProperty('--pct',item.pct);}
          bar.at=item.at;bar.length=item.length;bar.line=item.line;
        }
        for(let index=shared;index<next.length;index++){const bar=makeButton(next[index],index);bars.push(bar);graph.append(bar.button);}
        if(bars.length>next.length){bars.splice(next.length).forEach(bar=>bar.button.remove());}
      }
    }
    const index=Math.floor(lineAt(source,input.selectionStart)/step);
    const nextActive=bars[index]?.button||null;
    if(active!==nextActive){
      active?.removeAttribute('aria-current');
      active=nextActive;
      active?.setAttribute('aria-current','true');
    }
  }
  let frame=0;
  const schedule=()=>{
    if(frame)return;
    frame=requestAnimationFrame(()=>{frame=0;update();});
  };
  for(const name of ['input','keyup','select','pointerup','focus'])input.addEventListener(name,schedule);
  update();
  if(!panel.classList.contains('is-shell-view') && !panel.querySelector('.cf-term')) panel.querySelector('[id="insights-tab-x-ray"]')?.click();
  return true;
}
let pending=false;
const observer=new MutationObserver(records=>{
  if(activePin&&activePin.pin.isConnected&&activePin.input.isConnected&&activePin.panel.isConnected)return;
  if(pending||!records.some(r=>[...r.addedNodes].some(n=>n.nodeType===1&&(n.matches('.unified-nav,.insights-panel,.code-editor,.editor-preview-layout')||n.querySelector('.unified-nav,.insights-panel,.code-editor')))))return;
  pending=true;requestAnimationFrame(()=>{pending=false;setup();});
});
observer.observe(document.body,{childList:true,subtree:true});setup();
})();
(()=>{
  const root=document.documentElement;
  const sync=()=>{
    const vv=window.visualViewport;
    const vh=Math.max(1,Math.round(vv?.height||window.innerHeight||root.clientHeight||1));
    const vw=Math.max(1,Math.round(vv?.width||window.innerWidth||root.clientWidth||1));
    root.style.setProperty('--cf-vv-height',vh+'px');
    const overlay=Boolean(vv && window.innerHeight-vv.height>120 && vw<=1024);
    const compact=vh<=520 || overlay || window.innerHeight<=520;
    root.classList.toggle('cf-compact-viewport',compact);
    root.dataset.cfViewport=compact?'compact':'full';
  };
  sync();
  addEventListener('resize',sync,{passive:true});
  addEventListener('orientationchange',sync,{passive:true});
  window.visualViewport?.addEventListener('resize',sync,{passive:true});
  window.visualViewport?.addEventListener('scroll',sync,{passive:true});
})();
