(()=>{
// The original Board keeps its own navigation, canvas, controls and storage.
function mountNav(nav){
  const row=nav.querySelector('.unified-links'),menu=nav.querySelector('.unified-more > div');
  if(!row||!menu||row.querySelector('.scene-link'))return;
  const scene=document.createElement('a');
  scene.href='./scene-lab.html';scene.className='scene-link';scene.textContent='Scene Lab';
  for(const link of row.querySelectorAll('a')){
    if(['Books','Web Lab','Program Board','Voice'].includes(link.textContent)&&!link.hasAttribute('aria-current')){
      menu.insertBefore(link,menu.querySelector('.unified-more-divider'));
    }
  }
  row.append(scene);menu.append(scene.cloneNode(true));
}
function setup(){
  const nav=document.querySelector('.unified-nav');
  if(nav)mountNav(nav);
  const panel=document.querySelector('.editor-area > .insights-panel, #practice-insights');
  const input=document.querySelector('#practice-editor .code-input,#editor .code-input');
  if(!panel||!input||panel.querySelector('.overview-pin'))return;
  const pin=document.createElement('section');
  pin.className='overview-pin';pin.setAttribute('aria-label','Overview');
  pin.innerHTML='<div class="pin-head"><strong>Overview</strong><small></small></div><div class="pin-graph" aria-label="Source line lengths"></div><div class="pin-key"><span>Assignments</span><span>Loops</span><span>Branches</span><span>Returns</span></div>';
  panel.append(pin);
  const graph=pin.querySelector('.pin-graph');
  let source,step,active;
  function update(){
    if(!pin.isConnected)return;
    if(source!==input.value){
      source=input.value;
      const lines=source.split('\n'), counts=[0,0,0,0];
      const max=lines.reduce((w,l)=>Math.max(w,l.length),1);
      const tests=[/(?:^|[^!<>=])=(?!=|>)|:=/,/\b(for|while|until|loop|foreach|each|map|filter|reduce)\b/,/\b(if|else|match|case|unless|switch)\b/,/\b(return|yield)\b/];
      const kinds=lines.map(line=>{
        const text=line.replace(/(["']).*?\1/g,'').replace(/^\s*(#|\/\/).*/,'');
        const type=tests.findIndex(r=>r.test(text));
        if(type>=0)counts[type]++;
        return type;
      });
      step=Math.ceil(lines.length/72);
      pin.querySelector('small').textContent=lines.length+' lines · select a bar to jump';
      [...pin.querySelectorAll('.pin-key span')].forEach((el,i)=>el.dataset.count=counts[i]);
      const rows=document.createDocumentFragment();
      let start=0;
      for(let i=0;i<lines.length;i+=step){
        const chunk=lines.slice(i,i+step),b=document.createElement('button');
        const peak=chunk.reduce((a,l,j)=>l.length>chunk[a].length?j:a,0);
        const at=start+chunk.slice(0,peak).reduce((a,v)=>a+v.length+1,0);
        b.title='Line '+(i+peak+1)+' · '+(chunk[peak].trim().slice(0,100)||'Blank');
        b.type='button';b.setAttribute('aria-label',b.title);b.dataset.kind=kinds[i+peak];
        b.style.setProperty('--pct',Math.max(8,Math.round(100*chunk[peak].length/max))+'%');
        b.onclick=()=>{
          input.focus({preventScroll:true});input.setSelectionRange(at,at+chunk[peak].length);
          input.scrollTop=Math.max(0,(i+peak)*parseFloat(getComputedStyle(input).lineHeight)-input.clientHeight/3);
          input.dispatchEvent(new Event('select',{bubbles:true}));update();
        };
        rows.append(b);
        start+=chunk.reduce((a,l)=>a+l.length+1,0);
      }
      graph.replaceChildren(rows);
    }
    active?.removeAttribute('aria-current');
    const index=source.slice(0,input.selectionStart).split('\n').length-1;
    active=graph.children[Math.floor(index/step)];
    active?.setAttribute('aria-current','true');
  }
  let frame;
  const schedule=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(update);};
  for(const name of ['input','keyup','select','pointerup','focus'])input.addEventListener(name,schedule);
  update();
  panel.querySelector('[id="insights-tab-x-ray"]')?.click();
}
let pending=false;
const observer=new MutationObserver(records=>{
  if(pending||!records.some(r=>[...r.addedNodes].some(n=>n.nodeType===1&&(n.matches('.unified-nav,.insights-panel,.code-editor,.editor-preview-layout')||n.querySelector('.unified-nav,.insights-panel,.code-editor')))))return;
  pending=true;requestAnimationFrame(()=>{pending=false;setup();});
});
observer.observe(document.body,{childList:true,subtree:true});setup();
})();
