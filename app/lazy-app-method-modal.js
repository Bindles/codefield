if (globalThis.__cfRouteStyles?.ensureLazy) await globalThis.__cfRouteStyles.ensureLazy();
import { methodExample } from './lazy-app-snippets.js';

export async function openMethodExplorerModal(ctx, trigger=null){
 const {loadAnalysis,loadMethodInfo,visibleMethod,documentationFor,localMethodInfo,previewFor,receiverForMethod,createMethodPreviewNode,methodGuide,officialGuide,pythonDocs,pythonDescription,documentationUrl,openDocReader,renderSelectedMethods,shortMethodSummary}=ctx;
 if(ctx.methodModal?.dialog?.open){
  ctx.methodModal.close();
  return;
 }
 await loadAnalysis();
 let methodInfo=null;
 try{methodInfo=await loadMethodInfo()}catch{}
 let items=(ctx.selectedItems||[]).filter(visibleMethod).sort((a,b)=>a.localeCompare(b));
 if(!items.length)return;
 const dialog=document.createElement('dialog');
 dialog.className='method-explorer-dialog';
 dialog.setAttribute('aria-labelledby','method-explorer-title');
 const head=document.createElement('header');head.className='method-explorer-head';
 const heading=document.createElement('div');
 const kicker=document.createElement('span');kicker.className='section-label';kicker.textContent='METHOD EXPLORER';
 const title=document.createElement('h2');title.id='method-explorer-title';title.textContent='Methods';
 const count=document.createElement('p');count.className='method-explorer-count';count.textContent=`${items.length} methods for ${ctx.selectedType||ctx.selectedReceiver||'this value'}`;
 heading.append(kicker,title,count);
 const close=document.createElement('button');close.type='button';close.className='method-explorer-close';close.textContent='Close';close.setAttribute('aria-label','Close method explorer');
 head.append(heading,close);
 const body=document.createElement('div');body.className='method-explorer-dialog-body';
 const list=document.createElement('div');list.className='method-modal-list';list.setAttribute('role','listbox');list.setAttribute('aria-label','All methods');
 const detail=document.createElement('article');detail.className='method-modal-detail';
 body.append(list,detail);
 dialog.append(head,body);
 let current=items.includes(ctx.selectedMethodName)?ctx.selectedMethodName:items[0];
 let closed=false;
 const finishClose=()=>{
  if(closed)return;
  closed=true;
  if(dialog.open)dialog.close();
  dialog.remove();
  document.documentElement.classList.remove('method-modal-open');
  ctx.methodModal=null;
  renderSelectedMethods();
  trigger?.focus?.();
 };
 const renderDetail=name=>{
  current=name;
  ctx.selectedMethodName=name;
  for(const button of list.querySelectorAll('.method-modal-row')){
   const active=button.dataset.method===name;
   button.classList.toggle('is-active',active);
   button.setAttribute('aria-selected',String(active));
   button.tabIndex=active?0:-1;
  }
  detail.replaceChildren();
  const doc=documentationFor(name,ctx.selectedType);
  const info=methodInfo?.(ctx.state.language,ctx.selectedType,name,doc,ctx.selectedOwners[name]) || localMethodInfo(ctx.state.language,ctx.selectedType,name,doc,ctx.selectedOwners[name]);
  const heading=document.createElement('h3');heading.textContent=name;
  const meta=document.createElement('p');meta.className='method-modal-meta';meta.textContent=[ctx.selectedType,info.returns?`returns ${info.returns}`:''].filter(Boolean).join(' · ');
  const signature=document.createElement('code');signature.className='method-signature';signature.textContent=info.signature||'';signature.hidden=!signature.textContent;
  const description=document.createElement('p');description.className='method-modal-description';description.textContent=info.description||'';
  const {result:previewResult,loop:previewLoop}=previewFor(name,receiverForMethod(ctx.selectedReceiver,name),ctx.state.language);
  detail.append(heading,createMethodPreviewNode(previewResult,previewLoop,name));
  detail.append(meta,signature,description);
  const exampleText=methodExample(ctx.state.language,ctx.selectedType,name,info,methodGuide(ctx.state.language,name,doc));
  if(exampleText){const example=document.createElement('pre');example.className='method-example';example.textContent=exampleText;detail.append(example);}
  const docsUrl=documentationUrl(ctx.state.language,ctx.selectedType,name,ctx.selectedOwners[name]||doc?.name?.split('#')[0]);
  if(docsUrl){const read=document.createElement('button');read.type='button';read.className='method-docs-link';read.textContent='Read here';read.onclick=()=>openDocReader({title:doc?.name||name,subtitle:[ctx.state.language,ctx.selectedType].filter(Boolean).join(' · '),url:docsUrl,signature:signature.textContent,summary:description.textContent,example:exampleText,source:info.source||'Official documentation'});detail.append(read);}
  const language=ctx.state.language,type=ctx.selectedType,owner=ctx.selectedOwners[name];
  officialGuide(language,type,name,owner).then(reference=>{
   if(!reference||!dialog.open||current!==name||language!==ctx.state.language)return;
   if(reference.signature){signature.textContent=reference.signature;signature.hidden=false;}
   if(reference.description)description.textContent=reference.description;
  }).catch(()=>{});
  if(language==='python')pythonDocs(type).then(docs=>{
   if(dialog.open&&current===name&&docs[name])description.textContent=pythonDescription(docs[name]);
  }).catch(()=>{});
 };
 const renderList=()=>{
  list.replaceChildren();
  if(!items.includes(current))current=items[0];
  for(const name of items){
   const button=document.createElement('button');button.type='button';button.className='method-modal-row';button.dataset.method=name;button.setAttribute('role','option');
   const label=document.createElement('span');label.className='method-modal-name';label.textContent=name;
   const doc=documentationFor(name,ctx.selectedType);
   const info=methodInfo?.(ctx.state.language,ctx.selectedType,name,doc,ctx.selectedOwners[name]) || localMethodInfo(ctx.state.language,ctx.selectedType,name,doc,ctx.selectedOwners[name]);
   const summary=document.createElement('small');summary.textContent=shortMethodSummary(info.description||info.signature||'');
   button.append(label,summary);button.onclick=()=>renderDetail(name);list.append(button);
  }
  renderDetail(current);
 };
 list.addEventListener('keydown',event=>{
  if(!['ArrowDown','ArrowUp','Home','End'].includes(event.key))return;
  const rows=[...list.querySelectorAll('.method-modal-row')];
  const active=event.target.closest('.method-modal-row');
  if(!rows.length||!active)return;
  event.preventDefault();
  const index=rows.indexOf(active);
  const next=event.key==='Home'?0:event.key==='End'?rows.length-1:(index+(event.key==='ArrowDown'?1:-1)+rows.length)%rows.length;
  rows[next].focus();
 });
 renderList();
 close.onclick=finishClose;
 dialog.addEventListener('click',event=>{if(event.target===dialog)finishClose()});
 dialog.addEventListener('cancel',event=>{event.preventDefault();finishClose()});
 dialog.addEventListener('close',finishClose,{once:true});
 document.documentElement.classList.add('method-modal-open');
 document.body.append(dialog);
 ctx.methodModal={
  dialog,
  close:finishClose,
  refresh:()=>{
   if(!dialog.open)return;
   const next=(ctx.selectedItems||[]).filter(visibleMethod).sort((a,b)=>a.localeCompare(b));
   if(!next.length)return;
   items=next;
   count.textContent=`${items.length} methods for ${ctx.selectedType||ctx.selectedReceiver||'this value'}`;
   renderList();
  }
 };
 dialog.showModal();
 list.querySelector('.method-modal-row.is-active')?.focus();
}
