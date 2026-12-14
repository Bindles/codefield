import {showRuntimes} from './runtime-picker.js';
// Playground already owns its contextual rail. Share its preference and
// provide the same destinations when other workspaces or a small screen are active.
const links = [
  ['Editor','index.html','#ff995c','M8 6l-6 6 6 6M16 6l6 6-6 6M14 3l-4 18'],
  ['UP lab','iron-engine/index.html#showcase','#ffc888','M12 2l9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10'],
  ['Library','projects.html','#99cfff','M3 6a2 2 0 012-2h5l2 3h8v13H3zM3 10h17'],
  ['Reference','language-reference.html','#94eacb','M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14'],
  ['Books','book-studio.html','#cfb6ff','M4 4h4v16H4zM12 4v16M16 5l4 14'],
  ['Practice','problems-v2.html','#ffcd87','M7 3h10v6a5 5 0 01-10 0zM7 5H3q0 6 5 6M17 5h4q0 6-5 6M12 14v6M8 21h8'],
  ['Trails','problem-trails.html','#ffaecd','M5 5h10a4 4 0 0 1 0 8H8a3 3 0 0 0 0 6h11M16 16l3 3-3 3'],
  ['Runtimes','#runtimes','#9fe1c2','M4 5h16v14H4zM7 9l3 3-3 3M13 15h4'],
  ['Scene Lab','scene-lab.html','#91dfea','M12 3l10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5']
];
export function mountWorkspaceRail(header, base='./'){
  if(header.querySelector('.workspace-switch'))return;
  const local=document.querySelector('#playground-rail-tab');
  // Use the same vector artwork for contextual anchors and route links.
  if(local){
    const icons=new Map(links.map(([name,,color,d])=>[name,[color,d]]));
    icons.set('Challenge',icons.get('Practice'));
    icons.set('AI studio',['#d6b8ff','M10 3l2.4 7 6.6 2-6.6 2.4L10 21l-2.4-6.6L1 12l6.6-2zM19 2v6M16 5h6']);
    icons.set('Versions',['#ffafcf','M3 4v6h6M3 10a9 9 0 1 1 1.2 7M12 7v5l3 2']);
    for(const link of document.querySelectorAll('#playground-rail-menu .rail-item')){
      const icon=icons.get(link.textContent.trim());
      if(!icon||link.querySelector('svg'))continue;
      link.style.setProperty('--tint',icon[0]);
      link.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+icon[1]+'"/></svg>');
    }
  }
  const desktop=matchMedia(local?'(min-width:1100px)':'(min-width:1500px)');
  const key='codefield.playground.rail.v1';
  const toggle=document.createElement('button');
  toggle.id='workspace-switch';toggle.type='button';toggle.className='workspace-switch';
  toggle.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 5h18v14H3zM9 5v14"/></svg>';
  header.prepend(toggle);
  const drawer=document.createElement('nav');
  drawer.id='workspace-rail';
  drawer.setAttribute('aria-label','Workspace shortcuts');
  document.body.append(drawer);
  for(const [label,href,tint,d] of links){
    const a=document.createElement('a');
    a.href=href.startsWith('#')?href:base+href;
    a.style.setProperty('--tint',tint);
    a.innerHTML='<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+d+'"/></svg>';
    a.append(label);
    if(!href.startsWith('#')&&a.pathname===location.pathname)a.setAttribute('aria-current','page');
    drawer.append(a);
  }
  let floating=false;
  document.addEventListener('click',event=>{
    const link=event.target.closest?.('a[href="#runtimes"]');
    if(!link)return;
    event.preventDefault();
    if(floating){floating=false;render();toggle.focus()}
    const menu=link.closest('details');
    if(menu){menu.open=false;menu.querySelector('summary')?.focus()}
    showRuntimes(base);
  });
  function render(){
    let collapsed=false;
    try{collapsed=local?document.body.classList.contains('playground-rail-collapsed'):localStorage.getItem(key)==='1'}catch{}
    const open=desktop.matches?!collapsed:floating;
    toggle.setAttribute('aria-expanded',String(open));
    toggle.setAttribute('aria-controls',local&&desktop.matches?'playground-rail-menu':drawer.id);
    toggle.title=open?'Hide workspace menu':'Open workspace menu';
    toggle.setAttribute('aria-label',toggle.title);
    if(local && collapsed && desktop.matches && (document.activeElement===local || document.activeElement===document.body && document.body.classList.contains('playground-rail-calling')))toggle.focus({preventScroll:true});
    drawer.hidden=!open||Boolean(local&&desktop.matches);
    document.body.classList.toggle('workspace-pinned',!drawer.hidden);
  }
  toggle.onclick=()=>{
    if(!desktop.matches)floating=!floating;
    else if(local)local.click();
    else try{localStorage.setItem(key,toggle.ariaExpanded==='true'?'1':'0')}catch{}
    render();
    if(floating)drawer.querySelector('a').focus({preventScroll:true});
  };

  document.addEventListener('keydown',event=>{
    if(floating&&event.key==='Escape'){floating=false;render();toggle.focus()}
  });
  if(local)new MutationObserver(render).observe(local,{attributes:true,attributeFilter:['aria-expanded']});
  desktop.addEventListener('change',()=>{floating=false;render()});
  addEventListener('storage',e=>{if(e.key===key)render()});
  addEventListener('pageshow',render);
  render();
  // Animate direct navigation intent. Programmatic selection by an auto-run
  // must never cause a repeated flash or move the learner's focus.
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
  const allowed=()=>!reduced.matches&&document.documentElement.dataset.motion!=='off';
  const moving=new WeakMap();
  document.addEventListener('click',event=>{
    if(!event.isTrusted||!allowed())return;
    const next=event.target.closest?.('button');
    const group=next?.closest('.method-dock-tabs,.live-preview-tabs,.practice-result-links,.practice-mobile-tabs,.sig-rail-tabs,.case-picker,#file-views,.statement-tabs,.editor-view-switch');
    if(!group)return;
    const previous=group.querySelector('[aria-pressed=true],[aria-selected=true]');
    if(!previous||next===previous)return;
    const a=previous.getBoundingClientRect();
    const b=next.getBoundingClientRect();
    if(!a.width||!b.width)return;
    moving.get(group)?.cancel();
    const marker=document.createElement('span');
    marker.className='tab-travel';
    marker.setAttribute('aria-hidden','true');
    marker.style.cssText='left:'+b.left+'px;top:'+(b.bottom-3)+'px;width:'+b.width+'px';
    if(group.matches('.method-dock-tabs,.case-picker'))marker.style.background='#d6bcff';
    group.closest('dialog[open]')?.append(marker);
    if(!marker.isConnected)document.body.append(marker);
    const slide=marker.animate([
      {transform:'translate('+(a.left-b.left)+'px,'+(a.bottom-b.bottom)+'px) scaleX('+(a.width/b.width)+')',opacity:.35},
      {opacity:1,offset:.65},
      {transform:'none',opacity:0}
    ],{duration:240,easing:'cubic-bezier(.2,.7,.2,1)'});
    moving.set(group,slide);
    slide.onfinish=slide.oncancel=()=>marker.remove();
  },true);
  {
    document.addEventListener('click',event=>{
      if(!allowed())return;
      const control=event.target.closest?.('.workspace-switch,.collapsible-tab,.search-minimize,#problem-rail-tab,#statement-rail-tab,.practice-insight-toggle');
      if(!control||control.getAttribute('aria-expanded')==='false')return;
      const rect=control.getBoundingClientRect();
      const tab=document.createElement('span');
      tab.className='closing-tab';tab.setAttribute('aria-hidden','true');tab.textContent='›';
      tab.style.top=Math.min(innerHeight-65,Math.max(60,rect.top))+'px';
      tab.style.left=Math.max(0,rect.left)+'px';
      document.body.append(tab);
      const close=tab.animate([{opacity:1},{opacity:1,offset:.4},{opacity:0,transform:'translateX(-20px) scaleX(.2)'}],{duration:360,easing:'ease-out'});
      close.onfinish=close.oncancel=()=>tab.remove();
    },true);
  }
}
