import {localExecutionProviders} from './local-execution.js';
import {RUNTIMES} from './runtime-registry.js';

// The fallback name after "then" in providerDetail, without the host in
// brackets. Example: "rustc locally, then Rust Playground (play.rust-lang.org)"
// becomes "Rust Playground".
function remoteTarget(record){
  const after=String(record.providerDetail||'').split(/\bthen\b/).at(-1)||'';
  return after.replace(/\([^)]*\)/g,'').trim()||'hosted provider';
}

/**
 * One line under a language name. It says where the code runs and whether it
 * leaves this machine. `providers` is the answer from the local capability
 * probe; when it is null the local rows say that the check is still running.
 */
export function runtimeLine(record,providers=null){
  if(record.provider==='export-only')return 'Export only · '+record.providerDetail;
  if(record.provider==='hosted')return 'Remote · '+record.providerDetail+' · code leaves this machine';
  if(record.provider==='local-then-hosted'){
    if(!providers)return 'Checking local compiler…';
    const local=providers.some(item=>item.language===record.id);
    return local
      ?'Local compiler · fallback '+remoteTarget(record)
      :'Remote · '+remoteTarget(record)+' · code leaves this machine';
  }
  return 'Runs in this browser · '+record.providerDetail+' · code stays here';
}

/** The full reason and recovery, shown on hover and to assistive technology. */
export function providerNote(record){
  return record.availabilityReason+' Recovery: '+record.recovery;
}

export function showRuntimes(base='./'){
  if(document.querySelector('dialog.runtime-picker'))return;
  const make=(tag,text='')=>Object.assign(document.createElement(tag),{textContent:text});
  const dialog=make('dialog'), head=make('header'), close=make('button','Close');
  dialog.className='runtime-picker';
  dialog.setAttribute('aria-label','Languages and runtimes');
  head.append(make('strong','Languages & runtimes'),close);
  close.onclick=()=>dialog.close();
  dialog.onclose=()=>dialog.remove();
  const list=make('div');
  dialog.append(head,make('p','Every language names its provider, where it runs and its documentation. Remote runs send code to the named service. Opening a draft does not send it.'),list);
  document.body.append(dialog);
  const status=new Map();
  for(const record of RUNTIMES){
    const name=record.label;
    const row=make('section');
    row.dataset.runtime=record.id;
    row.dataset.availability=record.availability;
    row.title=providerNote(record);
    const editor=make('a',name), docs=make('a','Docs'), reference=make('a','Reference'), route=make('small');
    editor.href=base+'index.html?runtime='+encodeURIComponent(record.id);
    editor.setAttribute('aria-label','Open '+name+' in Playground');
    docs.href=record.docsUrl;
    docs.target='_blank';
    docs.rel='noopener';
    docs.setAttribute('aria-label',name+' documentation (opens a new tab)');
    reference.href=base+'language-reference.html?language='+encodeURIComponent(record.id);
    reference.setAttribute('aria-label',name+' reference');
    route.textContent=runtimeLine(record);
    row.append(editor,docs,reference,route);
    list.append(row);
    if(record.provider==='local-then-hosted')status.set(record.id,route);
  }
  dialog.showModal();
  localExecutionProviders().then(providers=>{
    if(!dialog.isConnected)return;
    for(const [id,node] of status){
      const record=RUNTIMES.find(item=>item.id===id);
      if(record)node.textContent=runtimeLine(record,providers);
    }
  }).catch(()=>{
    // A failed probe is the same as no local compiler: the fallback runs.
    if(!dialog.isConnected)return;
    for(const [id,node] of status){
      const record=RUNTIMES.find(item=>item.id===id);
      if(record)node.textContent=runtimeLine(record,[]);
    }
  });
}
