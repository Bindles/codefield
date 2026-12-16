import { copyText } from './clipboard.js';
import {prefixOperations} from './prefix-operations.js';
import {transformationChart} from './value-charts.js';
import {textOperations} from './text-operations.js';
import {inferVariables} from '../src/inference.js';
import {blockLibrary} from './block-language.js';
import {rubyMethods} from './ruby-catalog.js';
import {pythonDocs} from './python-catalog.js';
import {documentationUrl} from './documentation.js';
import {methodPreview} from '../src/method-preview.js';
import {methodGuide} from './method-guides.js';
import {goOperations,goOperationPreview,nextGoOperations,applyGoOperation,pythonLiteralPreview,pythonNextOperations} from './go-explorer.js';

const libraries=new Map();
export function operations(language,type,name){
  if(language==='c')return prefixOperations(language,type,name);
  if(language==='go')return [...goOperations(type,name),{label:'Inspect value',code:'p '+name,description:'Prints the value in Codefield.'}];
  if(!libraries.has(language))libraries.set(language,blockLibrary(language));
  const array=/^(Array|Vec|CppVector|List|slice|\[\])/.test(type);
  const text=/^(string|CppString(Literal)?|&str)$/i.test(type);
  const map=/^(Hash$|Map|map|Dictionary)/.test(type);
  const number=/^(Integer|Int32|int|Number|Float|double|i32|usize|f64)$/i.test(type);
  const examples=[];
  const add=(label,code)=>examples.push({label,code});
  if(language==='go'){
    if(text||array||map)add('Count · length','len('+name+')');
    if(text){add('Split text','strings.Split('+name+', ",")');add('Make uppercase','strings.ToUpper('+name+')');}
    if(array){add('Check capacity','cap('+name+')');add('Append an item','append('+name+', item)');}
    if(map)add('Look up a key',name+'[key]');
    if(number)add('Convert to text','fmt.Sprint('+name+')');
  }else if(text || array || map || number){
    if(language==='ruby' && text){add('Characters',name+'.chars');add('Count characters',name+'.chars.tally');add('Make uppercase',name+'.upcase');}
    if(language==='python' && !number)add('Count · length','len('+name+')');
    if(language==='python' && (array||text)){add('Sort items','sorted('+name+')');add('Visit with indexes','enumerate('+name+')');}
    if(language==='python' && text)add('Make uppercase',name+'.upper()');
    if(language==='cpp' && (text||array))add('Count items',name+'.size()');
    if(language==='rust' && (text||array))add('Measure length',name+'.len()');
    if(language==='java' && text)add('Measure length',name+'.length()');
    if(language==='csharp' && text)add('Measure length',name+'.Length');
    if(array || text)add('Read first element',language==='elixir'?(text?'String.first('+name+')':'List.first('+name+')'):language==='java'?(text?name+'.charAt(0)':name+'.get(0)'):language==='rust'&&text?name+'.chars().next()':name+'[0]');
  }
  if(number){add('Double the value',name+' * 2');add('Compare with zero',name+' > 0');}
  const packages=language==='go'?(text?['strings']:array?['slices']:map?['maps']:[]):language==='elixir'?(array?['Enum']:map?['Map']:[]):[];
  const owner=text?({cpp:'CppString',rust:type,elixir:'String'}[language] || 'String'):type;
  for(const b of libraries.get(language)){
    if(b.group!==owner && !packages.includes(b.group))continue;
    if(language==='go' && b.group==='strings' && b.name==='Join')continue;
    const code=b.pattern.replace('{1}',b.inputs[0]==='arguments'?name+', …':name).replace('{2}',b.inputs.length>1?'…':'');
    add(b.name,code);
  }
  for(const operation of prefixOperations(language,type,name))if(!examples.some(item=>item.code===operation.code))add(operation.label,operation.code);
  add('Inspect value','p '+name);
  return examples;
}

export function mountTypeActions(host,lang,editor,getObserved){
  if(!libraries.has(lang))libraries.set(lang,blockLibrary(lang));
  const library=libraries.get(lang);
  const samples=library.filter(entry=>entry.group==='Values');
  const groups=[...new Set(library.map(entry=>entry.group))].filter(group=>group!=='Values');
  const panel=document.createElement('section');panel.className='type-actions';panel.hidden=true;
  panel.innerHTML='<div><strong>Explore</strong> <select aria-label="Variable to explore"></select> <button type="button" aria-expanded="false">All operations</button></div><div class="ta-choices"></div><div class="ta-more" hidden><input type="search" aria-label="Filter operations" placeholder="Find an operation"><div class="ta-list"></div></div><div class="ta-detail" hidden aria-live="polite"><code class="ta-example"></code><p class="ta-description"></p><div class="ta-visual"></div><div class="ta-next"></div><button class="ta-copy" type="button">Copy expression</button> <a class="ta-reference" target="_blank" rel="noopener">Reference ↗</a></div>';
  host.prepend(panel);
  panel.querySelector('strong').textContent='Expression explorer';
  panel.querySelector('select').setAttribute('aria-label','Explore a variable, sample type or expression group');
  const select=panel.querySelector('select'),search=panel.querySelector('input'),toggle=panel.querySelector('button'),more=panel.querySelector('.ta-more'),example=panel.querySelector('code');
  let vars=new Map(),items=[],last='',timer,revision=0,selected=null,selectedPrevious=null,hydrated=false;
  const detail=panel.querySelector('.ta-detail'),description=panel.querySelector('.ta-description'),visual=panel.querySelector('.ta-visual'),copy=panel.querySelector('.ta-copy');
  const insert=document.createElement('button');
  insert.type='button';insert.textContent='Insert at cursor';
  insert.onclick=()=>{if(selected && !insert.disabled)editor.insert(selected.code);};
  copy.before(insert);
  const tutor=document.createElement('button');
  tutor.type='button';tutor.textContent='Quiz me on this';
  tutor.onclick=()=>{
    if(!selected || !window.codefieldCoach)return;
    const coach=window.codefieldCoach;
    coach.open();
    const values=Array.from(visual.querySelectorAll('.ta-flow code'),node=>node.textContent.slice(0,500));
    coach.ask('Teach this '+lang+' expression: '+selected.code+'. '+(values.length?'The explorer preview goes from '+values[0]+' to '+values[1]+'. ':'')+'Give me a different input and ask me to predict the result. Wait for my answer.');
  };
  copy.after(tutor);
  function subject(){
    const sample=samples.find(entry=>select.value==='sample:'+entry.name);
    return sample?{name:sample.pattern,type:sample.name,sample:true}:{name:select.value,type:vars.get(select.value)};
  }
  function display(item,previous){
    const {name,type,sample}=subject();
    tutor.hidden=!window.codefieldCoach;
    insert.disabled=!!item.template || item.code.includes('…');
    selected=item;selectedPrevious=previous;detail.hidden=false;example.textContent=item.code;
    const match=item.code.match(/\.([A-Za-z_]\w*[!?]?)\s*(?:\(\s*\))?$/);
    const method=match?.[1];
    const guide=method ? methodGuide(lang,method) : null;
    description.textContent=item.description || guide?.description || 'Explore this operation in the language reference.';
    panel.querySelector('.ta-reference').href=item.url || documentationUrl(lang,type,method || '');
    visual.replaceChildren();
    const previousResult=previous && applyGoOperation(previous.after,item.preview);
    const source=sample?'sample '+(lang==='go'?':=':'=')+' '+name:editor.getValue();
    const receiver=sample?'sample':name;
    const observed=sample?undefined:getObserved?.();
    let result=previous ? (previousResult===null?null:{before:previous.after,after:previousResult,label:'Predicted from literal'}) : lang==='go'?goOperationPreview(source,receiver,item.preview):(lang==='python' && pythonLiteralPreview(source,receiver,method)) || (method && methodPreview({source:source+'\n',language:lang,receiver,observed,chain:item.code===name+'.chars.tally'?['chars']:[],method}));
    if(lang==='python' && item.code==='len('+name+')'){
      result=methodPreview({source:source+'\n',language:lang,receiver,observed,method:'__len__'});
    }
    if(item.previewMethod){
      // Only printable ASCII has identical casing and length across these operations.
      const valueSource=source.replace(/^sample = (?:std::string|String::from)\((".*")\)$/,'sample = $1').replace(/^(\s*\w+) := /gm,'$1 = ');
      const estimate=methodPreview({source:valueSource+'\n',language:'ruby',receiver,observed,method:item.previewMethod==='upper'?'upcase':'length'});
      result=estimate.available && typeof estimate.before==='string'?estimate:null;
    }
    const next=panel.querySelector('.ta-next');next.replaceChildren();
    if(result && (result.available||result.label==='Predicted from literal'||(lang==='go' && 'after' in result))){
      const row=document.createElement('div');row.className='ta-flow';
      for(const [label,value] of [['Before',result.before],['After',result.after]]){
        const part=document.createElement('div'),caption=document.createElement('small'),data=document.createElement('code');
        caption.textContent=label;data.textContent=JSON.stringify(value);part.append(caption,data);row.append(part);
      }
      visual.append(row);
      const chart=transformationChart(result.before,result.after);if(chart)visual.append(chart);
      const note=document.createElement('small');note.textContent=result.label;visual.append(note);
      if(lang==='go'||lang==='python'){
        const choices=lang==='go'?nextGoOperations(result.after,item.code):pythonNextOperations(result.after,item.code);
        if(choices.length){
          const heading=document.createElement('small');heading.textContent='Explore the result';next.append(heading);
          for(const choice of choices){const button=document.createElement('button');button.type='button';button.textContent=choice.label;button.onclick=()=>display(choice,result);next.append(button);}
        }
      }
    }else visual.textContent=item.template || item.code.includes('…')?'Choose arguments to test this call.':'Run this expression to inspect its result.';
  }
  copy.onclick=async()=>{if(!selected)return;const copied=await copyText(selected.code);copy.textContent=copied?'Copied':'Select expression to copy';setTimeout(()=>copy.textContent='Copy expression',1500);};
  function buttons(container,entries){
    container.replaceChildren(...entries.map(item=>{
      const b=document.createElement('button');b.type='button';b.textContent=item.label;
      b.onpointerenter=b.onfocus=b.onclick=()=>display(item);return b;
    }));
  }
  function filter(){buttons(panel.querySelector('.ta-list'),items.filter(i=>(i.label+' '+i.code).toLowerCase().includes(search.value.toLowerCase())));}
  async function choose(){
    const current=++revision,{name,type,sample}=subject();
    const group=select.value.startsWith('group:')?select.value.slice(6):null;
    if(group){
      items=library.filter(entry=>entry.group===group).map(entry=>({
        label:entry.name,description:entry.tip,template:entry.inputs.length>0,
        code:entry.pattern.replace(/\{([1-9])\}/g,(_,n)=>'‹'+entry.inputs[n-1]+'›')
      }));
    }else{
      items=operations(lang,type,name);
      if(/^(string|CppString(Literal)?|&str)$/i.test(type)){
        const extras=textOperations(lang,name);
        for(const item of extras){
          const existing=items.find(entry=>entry.code===item.code);
          if(existing)Object.assign(existing,{previewMethod:item.previewMethod});
          else items.unshift(item);
        }
      }
      if(sample)items.unshift({label:'Use sample',code:name,description:type+' sample value.'});
    }
    detail.hidden=true;selected=null;selectedPrevious=null;search.value='';
    buttons(panel.querySelector('.ta-choices'),items.slice(0,4));if(more.hidden)return;
    filter();
    if(hydrated && !group && (lang==='ruby'||lang==='python'))try{
      const names=lang==='ruby'?await rubyMethods(type):Object.keys(await pythonDocs(type));
      if(current!==revision || more.hidden)return;
      const seen=new Set(items.map(i=>i.label));
      for(const label of names)if(!seen.has(label))items.push({label,code:name+'.'+label+(lang==='python'?'(…)':'')});
      filter();
    }catch{}
  }
  function refresh(){
    const source=editor.getValue(),caret=editor.getCaret(),end=source.indexOf('\n',caret);
    vars=inferVariables(source,end<0?source.length:end,lang);
    panel.hidden=false;
    const key=JSON.stringify([...vars]);if(key===last){if(selected && !detail.hidden){if(selectedPrevious){detail.hidden=true;selected=null;selectedPrevious=null;}else display(selected);}return;}last=key;
    const previous=select.value;
    function optionGroup(label,options){
      const group=document.createElement('optgroup');group.label=label;group.append(...options);return group;
    }
    select.replaceChildren(
      ...(vars.size?[optionGroup('In your code',[...vars].map(([n,t])=>new Option(n+' · '+t,n)))]:[]),
      optionGroup('Explore a sample',samples.map(b=>new Option(b.name,'sample:'+b.name))),
      optionGroup('Expression catalog',groups.map(g=>new Option(g,'group:'+g)))
    );
    if((manual || vars.has(previous)) && [...select.options].some(o=>o.value===previous))select.value=previous;
    else if(vars.size)select.value=[...vars.keys()].at(-1);
    choose();
  }
  function schedule(){clearTimeout(timer);timer=setTimeout(refresh,100);}
  let manual=false;
  select.onchange=()=>{hydrated=true;manual=true;choose();};search.oninput=()=>{hydrated=true;filter();};toggle.onclick=()=>{hydrated=true;more.hidden=!more.hidden;toggle.setAttribute('aria-expanded',String(!more.hidden));choose();};
  const input=host.querySelector('textarea');
  const wake=()=>{hydrated=true;schedule();};
  input.addEventListener('keyup',wake);input.addEventListener('click',wake);schedule();
  return {schedule,destroy(){revision++;clearTimeout(timer);input.removeEventListener('keyup',wake);input.removeEventListener('click',wake);panel.remove();}};
}
