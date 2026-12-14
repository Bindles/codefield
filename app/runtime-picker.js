import {CODE_LANGUAGES} from './code-languages.js';
import {localExecutionProviders} from './local-execution.js';

export function showRuntimes(base='./'){
  const make=(tag,text='')=>Object.assign(document.createElement(tag),{textContent:text});
  const dialog=make('dialog'), head=make('header'), close=make('button','Close');
  dialog.className='runtime-picker';
  dialog.setAttribute('aria-label','Languages and runtimes');
  head.append(make('strong','Languages & runtimes'),close);
  close.onclick=()=>dialog.close();
  dialog.onclose=()=>dialog.remove();
  const list=make('div');
  dialog.append(head,make('p','Choose a language to open its Playground draft. Remote runs send code to the named service. Opening a draft does not send it.'),list);
  document.body.append(dialog);
  const status=new Map();
  for(const [id,name] of Object.entries(CODE_LANGUAGES)){
    const row=make('section'), editor=make('a',name), docs=make('a','Docs'), route=make('small');
    docs.href=base+'language-reference.html?language='+id;
    docs.setAttribute('aria-label',name+' documentation');
    editor.href=base+'index.html?runtime='+id;
    editor.setAttribute('aria-label','Open '+name+' in Playground');
    row.append(editor,docs,route);
    list.append(row);
    if(['ruby','python','javascript'].includes(id))route.textContent='Runs in this browser';
    else if(id==='elixir')route.textContent='Edit here. Run an exported .exs with Elixir.';
    else if(['c','cpp','rust','go'].includes(id)){
      route.textContent='Checking local compiler…';
      status.set(id,route);
    }else route.textContent='Remote · Compiler Explorer';
  }
  dialog.showModal();
  localExecutionProviders().then(providers=>{
    for(const [id,node] of status){
      const remote=id==='rust'?'Rust Playground':'Compiler Explorer';
      node.textContent=providers.some(p=>p.language===id)?'Local compiler · fallback to '+remote:'Remote · '+remote;
    }
  });
}
