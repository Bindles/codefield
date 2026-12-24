import { downloadText } from './download.js';
import {createEditor as mountInput} from '../src/editor.js';
import {inferVariables,inferContext,previewText,expressionPreview,visibleBindings,previewKnownValue,transformText,buildMethodPreview,loadAnalysis,isAnalysisLoaded,onAnalysisReady} from './analysis-facade.js';
import {completeWithRuntimeLazy} from './shared-completion-loader.js';
import {content} from './content-core.js';
import {loadDocs,loadedDocs,docsReady} from './content-docs.js';
import {methodGuide,ensureMethodGuides} from './method-guides-lite.js';
import {loadMethodInfo, loadedMethodInfo} from './method-info-loader.js';

const genericMethodCopy = /^(?:Performs the .* operation on this .* value|Tests the .* value:|Returns the .* form of this .* value|Reads .* from this .* value|Updates this .* by |Removes .* from this .* value)/i;
const usefulMethodCopy = value => typeof value === 'string' && value.length > 4 && !genericMethodCopy.test(value) ? value : '';
import {tokenizers,playgroundTokenizers} from './tokenizers.js';
import {setRubyInferContext} from '../src/languages/ruby-inference.js';
import {officialGuide} from './official-guide.js';
import {documentationUrl} from './documentation.js';
import {openDocReader} from './doc-reader-loader.js';
import {completionContext,selectionContext} from '../src/completion.js';
import {visibleMethodName,showOperatorsNow} from './method-filter.js';
import {whenIdleAfterPaint} from './first-intent.js';
import {mountFileManagerTrigger} from './file-manager-trigger.js';
let valueHistoryFactoryPromise=null;
function loadValueHistoryFactory(){
  if(!valueHistoryFactoryPromise)valueHistoryFactoryPromise=(window.__cfRouteStyles?.ensureLazy?.() || Promise.resolve()).then(()=>import('./value-history-panel.js')).then(module=>module.createValueHistoryPanel).catch(error=>{valueHistoryFactoryPromise=null;throw error});
  return valueHistoryFactoryPromise;
}
let mobilePadPromise=null;
function loadMobilePad(){
  if(!mobilePadPromise)mobilePadPromise=import('./mobile-pad.js').then(module=>module.mobilePad).catch(error=>{mobilePadPromise=null;throw error});
  return mobilePadPromise;
}
let pythonGuidePromise=null;
function loadPythonGuide(){
  if(!pythonGuidePromise)pythonGuidePromise=import('./python-methods.js').then(module=>module.pythonGuide).catch(error=>{pythonGuidePromise=null;throw error});
  return pythonGuidePromise;
}
let pythonDocsPromise=null;
function loadPythonDocs(){
  if(!pythonDocsPromise)pythonDocsPromise=import('./python-catalog.js').then(module=>module.pythonDocs).catch(error=>{pythonDocsPromise=null;throw error});
  return pythonDocsPromise;
}
let focusForStepPromise=null;
function loadFocusForStep(){
 if(!focusForStepPromise)focusForStepPromise=(window.__cfRouteStyles?.ensureLazy?.() || Promise.resolve()).then(()=>import('./iteration-card.js')).then(module=>module.focusForStep).catch(error=>{focusForStepPromise=null;throw error});
 return focusForStepPromise;
}
import {createEditorModel} from './editor-model.js';
import {sourceRevision} from './run-journal.js';

export function syncSelectVisibility(select) {
  const hidden = !select || !select.options || select.options.length === 0;
  if (select) select.hidden = hidden;
  return hidden;
}

export function createEditor(target,options) {
  const host=typeof target==='string'?document.querySelector(target):target;
  const language=options.language;
  const session=createEditorModel({surface:options.surface,language,source:options.value,options});
  const plan=session.plan;
  const has=layer=>plan.has(layer);
  host.classList.add('editor-host');
  host.dataset.sourceRevision=sourceRevision(options.value);
  let docs=loadedDocs(language);
  const tools=document.createElement('details');
  tools.className='shared-editor-tools';
  tools.innerHTML='<summary>Editor tools</summary><div class="edit-actions"><input type="search" aria-label="Find code" placeholder="Find in code"><button type="button">Find next</button><button type="button">Indent</button><button type="button">Undo</button><button type="button">Redo</button><button type="button">Download</button><button type="button" class="format-code">Format</button><button type="button" class="open-cells" title="Open SQL and TypeScript cells">Cells</button></div><label class="auto-indent-toggle"><input type="checkbox"> Auto-indent</label><label class="format-on-enter-toggle"><input type="checkbox"> Format on Enter</label><p class="editor-symbols"></p><div class="editor-reference"><select aria-label="Quick reference"></select><pre aria-live="polite"></pre><a target="_blank" rel="noopener noreferrer">Official reference ↗</a></div>';
  const picker=tools.querySelector('select'), detail=tools.querySelector('pre');
  const autoIndentToggle=tools.querySelector('.auto-indent-toggle input');
  const formatOnEnterToggle=tools.querySelector('.format-on-enter-toggle input');
  const formatButton=tools.querySelector('.format-code');
  const cellsButton=tools.querySelector('.open-cells');
  const initialAutoIndent=options.autoIndent===false?false:(()=>{try{return localStorage.getItem('codefield.autoindent')!=='0'}catch{return true}})();
  const initialFormatOnEnter=options.formatOnEnter===false?false:(()=>{try{return localStorage.getItem('codefield.formatonenter')!=='0'}catch{return true}})();
  autoIndentToggle.checked=initialAutoIndent;
  formatOnEnterToggle.checked=initialFormatOnEnter;
  const preview=document.createElement('pre');preview.className='method-value-preview';preview.setAttribute('aria-live','polite');tools.append(preview);
  const peek=document.createElement('aside');
  peek.className='method-peek';
  peek.setAttribute('aria-label','Method explorer');
  const peekTitle=document.createElement('strong');
  const peekDescription=document.createElement('p');
  const peekPreview=document.createElement('small');
  const peekValues=document.createElement('div');peekValues.className='method-peek-values';
  const peekDocs=document.createElement('button');
  peekDocs.type='button';peekDocs.className='doc-peek-open';peekDocs.textContent='Read full docs';peekDocs.hidden=true;
  peekTitle.textContent='Method preview';
  peekDescription.textContent='Highlight a suggestion to explore its result.';
  const peekClose=document.createElement('button');
  peekClose.type='button';peekClose.className='method-peek-close';peekClose.textContent='×';peekClose.setAttribute('aria-label','Close method explorer');peekClose.style.setProperty('min-width','24px','important');peekClose.style.setProperty('min-height','24px','important');
  peekClose.hidden=true;
  peek.append(peekClose,peekTitle,peekDescription,peekDocs,peekValues,peekPreview);
  const valueName=document.createElement('select');
  valueName.setAttribute('aria-label','Inspect variable');
  const valueDisplay=document.createElement('div');
  valueDisplay.className='canvas-value';
  const valueCaption=document.createElement('small');
  const valueType=document.createElement('strong');
  valueType.className='canvas-type';
  const methodList=document.createElement('select');
  methodList.setAttribute('aria-label','Browse operations for this value');
  syncSelectVisibility(valueName);
  syncSelectVisibility(methodList);
  const allValues=document.createElement('section');
  allValues.className='editor-all-values';
  allValues.setAttribute('aria-label','Values in this code');
  const allHeading=document.createElement('strong');allHeading.textContent='Values';
  const allList=document.createElement('div');allList.className='editor-values-list';
  allValues.append(allHeading,allList);
  const valueArea=document.createElement('div');
  valueArea.className='canvas-binding';
  valueArea.append(valueName,valueType,valueCaption,valueDisplay,methodList);
  peek.prepend(allValues,valueArea);
  const currentValue=document.createElement('div');
  currentValue.className='editor-current-value';
  currentValue.setAttribute('aria-label','Current value');
  // The value for the caret is the one strip that must survive every mode,
  // including writing-focus CSS that historically hid this panel.
  currentValue.style.setProperty('display','flex','important');
  const currentLabel=document.createElement('span');
  currentLabel.textContent='CURRENT VALUE';
  const currentText=document.createElement('code');
  currentText.textContent='Select or define a value';
  const currentOrigin=document.createElement('small');
  currentValue.append(currentLabel,currentText,currentOrigin);
  let snapshot, latestBindings=new Map(), browseItems=[], browseContext=null, observedSnapshot;
  let lastMethodWord='', lastMethodType='', lastAllKey='', lastNamesKey='', lastBrowseKey='', browseLoadedKey='', browsePendingKey='';
  const valueRows=new Map(), shownValues=new WeakMap();
  const setText=(node,text)=>{if(node.textContent!==text)node.textContent=text;};
  function observation(){return options.getObservedValues?.() || observedSnapshot}
  function showValue(target,value){
    const cells=Array.isArray(value)?value:[value];
    const title=JSON.stringify(value)??'';
    const texts=cells.slice(0,32).map(item=>JSON.stringify(item) ?? String(item));
    const signature=title+'\u0000'+cells.length+'\u0000'+texts.join('\u0000');
    if(shownValues.get(target)===signature)return;
    shownValues.set(target,signature);
    target.replaceChildren();
    for(const text of texts){
      const chip=document.createElement('code');
      chip.textContent=text;
      target.append(chip);
    }
    if(!cells.length)target.textContent='[]';
    if(cells.length>32)target.append('… '+(cells.length-32)+' more');
    target.title=title;
  }
  let userEngaged=false, previewFrame=0;
  function schedulePreview(){
    if(previewFrame)return;
    previewFrame=requestAnimationFrame(()=>{previewFrame=0;updateExpression();});
  }
  const runObserves=['ruby','c'].includes(language);
  function valueTypeName(value){
    if(Array.isArray(value))return'Array';
    if(value===null)return'null';
    if(typeof value==='number')return['ruby','python'].includes(language)?(Number.isInteger(value)?'Integer':'Float'):'Number';
    if(typeof value==='string')return'String';
    if(typeof value==='boolean')return'Boolean';
    if(typeof value==='object')return language==='ruby'?'Hash':'Object';
    return'Unknown';
  }
  function syncObservedLabel(){
    // The strip always reports the value for the caret. A trace contributes a
    // last-observed value only as a fallback, never a different mode.
    setText(currentLabel,'CURRENT VALUE');
    if(currentValue.getAttribute('aria-label')!=='Current value')currentValue.setAttribute('aria-label','Current value');
  }
  function updateAllValues(all){
    if(!all.size){
      valueRows.clear();
      const text='Values appear as you write or run code.';
      if(allList.textContent!==text || allList.children.length)allList.textContent=text;
      return;
    }
    if(allList.firstChild && allList.firstChild.nodeType!==1)allList.replaceChildren();
    let index=0;
    for(const [itemName,item] of all){
      let entry=valueRows.get(itemName);
      if(!entry){
        const row=document.createElement('button');row.type='button';row.className='editor-value-row';
        const key=document.createElement('strong');
        const value=document.createElement('code');
        const origin=document.createElement('small');
        row.append(key,value,origin);
        row.onclick=()=>{editor.find(itemName);editor.exploreValue(itemName)};
        entry={row,key,value,origin};
        valueRows.set(itemName,entry);
      }
      setText(entry.key,itemName);
      setText(entry.value,item.known?(JSON.stringify(item.value) ?? String(item.value)):(item.inferredType?'unknown · '+item.inferredType:'Awaiting observation'));
      setText(entry.origin,item.known?item.origin:(item.inferredType?'Inferred from context':(runObserves?'Run to observe':'Typing preview only')));
      const current=allList.children[index];
      if(current!==entry.row)allList.insertBefore(entry.row,current||null);
      index+=1;
    }
    while(allList.children.length>index)allList.lastElementChild.remove();
    for(const itemName of valueRows.keys())if(!all.has(itemName))valueRows.delete(itemName);
  }
  function refreshBinding(force=false,linePreview,observedValues){
    if(!has('values'))return;
    if(!isAnalysisLoaded()){
      if(userEngaged) void loadAnalysis().then(()=>{if(!editorDestroyed){refreshBinding(true);updateExpression(false);}}).catch(()=>{});
      return;
    }
    syncObservedLabel();
    const observed=observedValues===undefined?observation():observedValues;
    const source=editor.getValue(), caret=editor.getCaret();
    const current=completionContext(source,caret);
    const prefix=caret>=source.length?source:source.slice(0,caret);
    const values=visibleBindings(prefix,language,observed);
    const all=prefix===source?new Map(values):visibleBindings(source,language,observed);
    const inferred=new Map(inferVariables(source,caret,language));
    for(const [itemName,itemType] of inferred){
      if(!values.has(itemName))values.set(itemName,{known:false,inferredType:itemType,origin:'Inferred from context'});
      if(!all.has(itemName))all.set(itemName,{known:false,inferredType:itemType,origin:'Inferred from context'});
    }
    const preview=linePreview===undefined?expressionPreview(source,caret,language,observed):linePreview;
    const barePreview=!force&&preview&&preview.assignment===false?preview:null;
    const names=[...values.keys()];
    const allKey=JSON.stringify([...all]);
    const namesKey=JSON.stringify(names);
    const lineStart=source.lastIndexOf('\n',Math.max(0,caret-1))+1,lineEnd=source.indexOf('\n',caret);
    const currentLine=source.slice(lineStart,lineEnd<0?source.length:lineEnd);
    // At the end of an assignment, show the variable being written even when
    // the caret still sits on a receiver in the right-hand side.
    const assignment=caret>=(lineEnd<0?source.length:lineEnd)?currentLine.match(/^\s*(?:(?:let|const|var|auto|final|int|long|short|byte|double|float|bool|boolean|string|String|char)\s+)?(?:mut\s+)?([A-Za-z_$][\w$]*)\b[^=]*?(?<![<>!])=(?!=|>)/)?.[1]:'';
    const bareWord=currentLine.match(/([A-Za-z_$][\w$]*)\s*$/)?.[1];
    const name=force && values.has(valueName.value)?valueName.value:assignment && values.has(assignment)?assignment:current?.receiver && values.has(current.receiver)?current.receiver:bareWord && values.has(bareWord)?bareWord:names.at(-1);
    const next=JSON.stringify([name,namesKey,allKey,values.get(name),current?.chain,currentLine,preview?.expression,preview?.after,preview?.assignment]);
    if(next===snapshot&&!force)return;
    snapshot=next;latestBindings=values;
    if(force || allKey!==lastAllKey){
      lastAllKey=allKey;
      updateAllValues(all);
    }
    detailRevision++;
    if(peekValues.firstChild)peekValues.replaceChildren();
    setText(peekPreview,'');
    setText(peekTitle,'Method preview');
    setText(peekDescription,'Browse an operation to inspect its effect.');
    if(peekDocs.hidden!==true)peekDocs.hidden=true;
    if(peekDocs.onclick!==null)peekDocs.onclick=null;
    if(force || namesKey!==lastNamesKey){
      lastNamesKey=namesKey;
      valueName.replaceChildren(...names.map(n=>new Option(n,n)));syncSelectVisibility(valueName);
    }
    if(peekClose.hidden!==false)peekClose.hidden=false;
    if(valueArea.hidden!==!name)valueArea.hidden=!name;
    if(!name){
      // No binding on this line, but the line itself may still produce a value.
      // Keeping it in the strip makes computed expressions visible while typing.
      const live=barePreview?'typing':'';
      if(currentValue.dataset.live!==live)currentValue.dataset.live=live;
      if(barePreview){const text=barePreview.expression+' → '+(JSON.stringify(barePreview.after)??String(barePreview.after));setText(currentText,text);if(currentText.title!==text)currentText.title=text;setText(currentOrigin,barePreview.label);}
      else if(currentLine.trim()){const text=currentLine.trim()+' → ?';setText(currentText,text);if(currentText.title!==text)currentText.title=text;setText(currentOrigin,'Type a complete expression');}
      else{setText(currentText,'No expression on this line');if(currentText.title!=='')currentText.title='';setText(currentOrigin,'Move the caret to a value');}
      return;
    }
    if(valueName.value!==name)valueName.value=name;
    const binding=values.get(name);
    const inferredType=inferred.get(name) || binding.inferredType;
    const type=binding.known?valueTypeName(binding.value):(inferredType || 'Unknown');
    setText(valueType,'Type · '+type);
    if(barePreview){
      const text=barePreview.expression+' → '+(JSON.stringify(barePreview.after)??String(barePreview.after));
      setText(currentText,text);if(currentText.title!==text)currentText.title=text;setText(currentOrigin,barePreview.label);
      if(currentValue.dataset.live!=='typing')currentValue.dataset.live='typing';
    }else{
      const text=name+' = '+(binding.known?(JSON.stringify(binding.value) ?? String(binding.value)):'unknown');
      setText(currentText,text);
      if(currentText.title!==text)currentText.title=text;
      setText(currentOrigin,(binding.known?binding.origin:(runObserves?'Run to observe':'Typing preview only'))+' · '+type);
      const live=binding.known&&binding.origin==='Typing preview'?'typing':'';
      if(currentValue.dataset.live!==live)currentValue.dataset.live=live;
    }
    setText(valueCaption,binding.known?binding.origin+(Array.isArray(binding.value)?' · '+binding.value.length+' items':''):(runObserves?'Value available after execution':'No certain value yet'));
    if(binding.known)showValue(valueDisplay,binding.value);
    else{shownValues.delete(valueDisplay);if(valueDisplay.firstChild)valueDisplay.replaceChildren();}
    browseContext=current?.receiver===name?current:{receiver:name,chain:[],prefix:''};
    if(userEngaged || force){
      const browseKey=`${language}\u0000${name}\u0000${browseContext.receiver}\u0000${(browseContext.chain||[]).join('.')}\u0000${type}\u0000${showOperatorsNow()?1:0}`;
      if(force || browseKey!==lastBrowseKey || (browseLoadedKey!==browseKey && browsePendingKey!==browseKey)){
        lastBrowseKey=browseKey;
        browsePendingKey=browseKey;
        browseLoadedKey='';
        methodList.replaceChildren(new Option('Loading operations…',''));syncSelectVisibility(methodList);
        listMethods(name,browseContext,browseKey);
      }
    }else{
      lastBrowseKey='';
      browseLoadedKey='';
      browsePendingKey='';
      if(methodList.options.length!==1 || methodList.options[0].textContent!=='Run or click to browse methods'){methodList.replaceChildren(new Option('Run or click to browse methods',''));syncSelectVisibility(methodList);}
    }
  }
  valueName.onchange=()=>{userEngaged=true;refreshBinding(true);};
  document.querySelector('#show-operators')?.addEventListener('change',()=>{if(userEngaged)refreshBinding(true);});
  methodList.onchange=()=>{const item=browseItems[Number(methodList.value)];if(methodList.value!==''&&item)inspect(item.label,item,browseContext)};
  const closePeek=()=>{peek.hidden=true;peek.style.removeProperty('display');peekClose.hidden=true;editor.focus();};
  peekClose.onclick=closePeek;
  peek.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();closePeek();}});
  let previewContext=null;
  function fillReferencePicker(){
    picker.replaceChildren(new Option('Method reference',''));
    for(const doc of docs) picker.add(new Option(doc.name,doc.name));
    picker.dataset.docsList='1';
  }
  let docsPromise=null;
  function ensureDocs(){
    if(docsReady(language)){
      docs=loadedDocs(language);
      if(picker.dataset.docsList==='1' && picker.options.length<=1) fillReferencePicker();
      return Promise.resolve(docs);
    }
    docsPromise ??= loadDocs(language).then(list=>{
      docs=list;
      if(picker.dataset.docsList==='1' && picker.options.length<=1) fillReferencePicker();
      return docs;
    }).catch(()=>{docsPromise=null;return docs});
    return docsPromise;
  }
  fillReferencePicker();
  void ensureDocs();
  let referenceType='';
  let detailRevision=0;
  async function inspect(name,completionItem,explicitContext) {
    if(typeof name!=='string' || /\s/.test(name) || name.length>80)return;
    await loadAnalysis();
    await ensureDocs();
    await ensureMethodGuides().catch(()=>{});
    const doc=docs.find(d=>d.name===name || d.name.split(/[.#]/).at(-1)===name);
    const method=doc?.name.split(/[.#]/).at(-1) || name;
    if(!method)return;
    let referenceOwner=doc?.name.split('#')[0] || '';
    const currentDetail=++detailRevision;
    const context=explicitContext || completionContext(editor.getValue(),editor.getCaret()) || previewContext;
    const previewMethod=completionItem?.replaceReceiver && language==='python' && method==='len'?'__len__':method;
    let {result,loop,badge}=buildMethodPreview({source:editor.getValue(),caret:editor.getCaret(),language,receiver:context?.receiver,chain:context?.chain || [],method:previewMethod,observed:observation()});
    const binding=latestBindings.get(context?.receiver);
    if(!result.available && binding?.known && !context?.chain?.length){
      const simulated=previewKnownValue(binding.value,method,language);
      if(simulated.available){result={...simulated,label:binding.origin+" value · preview"};loop={available:false};badge=transformText(result);}
    }
    preview.textContent=previewText(result);
    if(doc)picker.value=doc.name;
    const infoType=completionItem?.receiverType || (language === 'c' ? 'String' : referenceType || '');
    let guide=completionItem?.preview;
    if(!guide){
      if(language==='python'){
        try{const loadGuide=await loadPythonGuide();guide=loadGuide(method,infoType);}catch{}
      }else guide=methodGuide(language,method,doc);
    }
    let methodInfo=null;
    try{methodInfo=await loadMethodInfo()}catch{}
    if(currentDetail!==detailRevision)return;
    const info=methodInfo ? methodInfo(language,infoType,method,doc,referenceOwner) : {};
    const infoDescription=usefulMethodCopy(info.description);
    let signature=completionItem?.replaceReceiver ? completionItem.insert : guide?.signature || (infoDescription ? info.signature : '') || doc?.name || method;
    let description=usefulMethodCopy(guide?.description) || infoDescription || doc?.description || '';
    let example=guide?.example || (infoDescription ? info.example : '') || '';
    detail.textContent=[doc?.name || method,description,example].filter(Boolean).join('\n');
    const referenceUrl=(infoDescription ? info.url : '') || documentationUrl(language,referenceType,method,referenceOwner);
    tools.querySelector('.editor-reference a').href=referenceUrl;
    const publish=()=>{
      peekTitle.textContent=signature;
      peekDescription.textContent=description || 'Select the language reference for more details.';
      peekValues.replaceChildren();
      const selected=host.querySelector('.code-completion.selected');
      if(selected && (!selected.dataset.method || selected.dataset.method===(completionItem?.label || method))){
        if(badge)selected.dataset.transform=badge;else selected.removeAttribute('data-transform');
      }
      if(result.available){
        peek.scrollTop=0;
        for(const [label,value] of [['Before',result.before],['After',result.after]]){
          const cell=document.createElement('div'),caption=document.createElement('small'),text=document.createElement('code');
          caption.textContent=label;text.textContent=JSON.stringify(value);cell.append(caption,text);peekValues.append(cell);
        }
      }
      peekPreview.textContent=result.available?result.label:loop.available?loop.badge+' · '+loop.resultNote:(loop.reason||result.reason);
      peekDocs.hidden=false;
      peekDocs.onclick=()=>openDocReader({
        title: doc?.name || method,
        subtitle: [language.toUpperCase(), referenceOwner || referenceType].filter(Boolean).join(' · '),
        url: referenceUrl,
        signature: signature===method?'':signature,
        summary: description || guide?.description || '',
        example,
        source: (infoDescription ? info.source : '') || 'Official documentation'
      });
      options.onReferenceUpdate?.({method,type:referenceType,signature,description,example,preview:preview.textContent,url:tools.querySelector('.editor-reference a').href});
    };
    publish();
    officialGuide(language,referenceType,method).then(reference=>{
      if(reference && currentDetail===detailRevision && detail.isConnected){referenceOwner=reference.owner || referenceOwner;signature=reference.signature || signature;description=reference.description || description;detail.textContent=[signature,description,reference.source].filter(Boolean).join('\n');publish();}
    });
    if(language==='python' && referenceType)loadPythonDocs().then(loadDocs=>loadDocs(referenceType)).then(docs=>{if(docs[method] && currentDetail===detailRevision && detail.isConnected){description=docs[method];detail.textContent=method+'\n'+description+'\nPython built-in documentation';publish();}}).catch(()=>{});
  }
  let selectionRevision=0;
  async function listMethods(name,parent,requestKey=null) {
    const revision=++selectionRevision;
    await loadAnalysis();
    if(revision!==selectionRevision || editorDestroyed){
      if(revision===selectionRevision && requestKey && requestKey===browsePendingKey)browsePendingKey='';
      return;
    }
    const code=editor.getValue(),caret=editor.getCaret();
    const context=parent || selectionContext(name) || {receiver:name,chain:[]};
    const receiver=context.receiver;
    const inferred=inferContext(code,caret,language,receiver,context.chain || []);
    const bindings=options.getBindings?.() || {};
    try {
      const completions=await completeWithRuntimeLazy(language,code,caret,{receiver,chain:context.chain || [],prefix:''},bindings);
      const visible=completions.filter(item=>visibleMethodName(item.label,showOperatorsNow()));
      const methods=visible.map(item=>item.label);
      if(revision!==selectionRevision || editorDestroyed)return;
      if(requestKey && requestKey!==browsePendingKey)return;
      if(code!==editor.getValue() || !host.isConnected){
        if(requestKey && requestKey===browsePendingKey){
          browsePendingKey='';
          if(host.isConnected && !editorDestroyed)schedulePreview();
        }
        return;
      }
      if(requestKey){browsePendingKey='';browseLoadedKey=requestKey;}
      browseItems=visible;
      methodList.replaceChildren(new Option('Browse '+methods.length+' operations',''),...methods.map((n,i)=>new Option(n,String(i))));syncSelectVisibility(methodList);
      if(!methods.length){delete picker.dataset.docsList;picker.replaceChildren(new Option('No known methods',''));detail.textContent='No methods could be inferred for this selection. Try a known value or consult the language reference.';options.onReferenceMethods?.([],{receiver,chain:context.chain || []});return;}
      referenceType=visible[0]?.receiverType || inferred?.type || bindings[receiver] || '';
      delete picker.dataset.docsList;picker.replaceChildren(new Option((referenceType || 'Available')+' methods',''),...methods.filter(n=>/^[a-zA-Z_]/.test(n)).map(n=>new Option(n,n)));
      detail.textContent='Select a '+(referenceType || 'matching')+' method to explore it.';
      options.onReferenceMethods?.(visible,{receiver,chain:context.chain || []});
    } catch {
      /* Keep the local reference available if Ruby cannot load. */
      if(revision===selectionRevision && requestKey && requestKey===browsePendingKey){
        browsePendingKey='';
        browseLoadedKey=requestKey;
        methodList.replaceChildren(new Option('Run or click to browse methods',''));syncSelectVisibility(methodList);
      }
    }
  }
  picker.onchange=()=>inspect(picker.value);
  let model,typeActions,displayBridge=null,activateDisplay=null,displayOptions=null,displayPromise=null,displayModule=null;
  const languageTokenize=(options.playground?playgroundTokenizers:tokenizers)[language] || options.tokenize;
  const editor=mountInput(host,{...options,autoIndent:initialAutoIndent,formatOnEnter:initialFormatOnEnter,tokenize:languageTokenize,
    complete:options.complete || (async ctx=>{
      await loadAnalysis();
      const items=await completeWithRuntimeLazy(language,editor.getValue(),editor.getCaret(),ctx,options.getBindings?.() || {});
      if(options.completionOverlay === false)return items;
      let methodInfo=null;
      try{methodInfo=await loadMethodInfo()}catch{}
      const pythonGuideFn=language==='python'?await loadPythonGuide().catch(()=>null):null;
      await ensureDocs();
      return items.map(item=>{
        const doc=docs.find(entry=>entry.name.split(/[.#]/).at(-1)===item.label);
        const guide=language==='python'?pythonGuideFn?.(item.label,item.receiverType || referenceType || ''):methodGuide(language,item.label,doc);
        const info=methodInfo ? methodInfo(language,item.receiverType || (language === 'c' ? 'String' : referenceType || ''),item.label,doc) : {};
        return {...item,signature:info.signature,returns:info.returns,detail:item.preview?.description || usefulMethodCopy(info.description) || doc?.description || item.detail || guide?.description};
      });
    }),
    describeFunction:fn => {
      const doc=docs.find(entry=>entry.name.split(/[.#]/).at(-1)===fn.label);
      const info=loadedMethodInfo()?.(language,language === 'c' ? 'String' : '',fn.label,doc);
      return usefulMethodCopy(info?.description) || doc?.description || '';
    },
    onCompletionHighlight:(item,meta)=>{if(item?.label && has('values')){referenceType=item.receiverType || item.preview?.owner || referenceType;peek.hidden=false;inspect(item.label,item);}options.onCompletionHighlight?.(item,meta);},
    onCompletionClose:data=>{options.onCompletionClose?.(data);},
    onEscape:()=>{closePeek();options.onEscape?.();},
    onCaret:(value,caret)=>{
      userEngaged=true;if(has('values')||has('preview'))schedulePreview();
      // The persistent Methods pane follows the caret's live binding too. A
      // click already selects a word; this makes moving into a Ruby block (or
      // any other local) update the same pane without a second click.
      if(!options.onSelection || !Number.isInteger(caret))return;
      const source=editor.getValue();let start=caret,end=caret;
      while(start>0 && /[A-Za-z0-9_$]/.test(source[start-1]))start--;
      while(end<source.length && /[A-Za-z0-9_$!?]/.test(source[end]))end++;
      const word=source.slice(start,end),binding=word?latestBindings.get(word):null;
      const type=binding?.known?valueTypeName(binding.value):'';
      if(type && (word!==lastMethodWord || type!==lastMethodType)){
        lastMethodWord=word;lastMethodType=type;options.onSelection(word,null,type);
      }
    },
    onSelection:(name,parent)=>{const context=parent || selectionContext(name) || {receiver:name,chain:[]};previewContext=context;const selected=parent?name:(context.chain?.at(-1) || name);lastBrowseKey='';browseLoadedKey='';browsePendingKey='';inspect(selected);listMethods(name,context);model?.select(name);options.onSelection?.(name,parent);},
    onChange:(value,info)=>{session.setSource(value,info);observedSnapshot=null;model?.clearObserved();typeActions?.schedule();previewContext=null;preview.textContent='Highlight a method to preview the updated code.';options.onChange?.(value,info);model?.schedule();if(tools.open) renderMap();displayBridge?.sync();if(has('preview')||has('values')) schedulePreview();},
    onSetValue:value=>{session.setSource(value);observedSnapshot=null;model?.clearObserved();schedulePreview();typeActions?.schedule();previewContext=null;preview.textContent='Highlight a method to preview the updated code.';options.onSetValue?.(value);model?.schedule();displayBridge?.sync();}
  });
  if(options.surface!=='popout'){
    displayOptions={
      label:options.displayLabel || options.label || `${language} editor`,
      getState:()=>({language,code:editor.getValue()}),
      onEdit:({code})=>{
        if(typeof code!=='string' || code===editor.getValue())return;
        editor.setValue(code);
        options.onChange?.(code,{caret:editor.getCaret(),source:'second-display'});
      }
    };
  }
  async function ensureDisplayBridge(){
    if(displayBridge)return displayBridge;
    if(!displayOptions)return null;
    if(!displayPromise){
      displayPromise=import('./second-display.js').then(module=>{
        if(editorDestroyed){displayPromise=null;return null;}
        displayModule=module;
        displayBridge=module.connectDisplayHost(displayOptions);
        if(displayBridge){
          activateDisplay=()=>displayBridge?.activate();
          host.addEventListener('focusin',activateDisplay);
        }
        displayPromise=null;
        return displayBridge;
      }).catch(error=>{displayPromise=null;throw error});
    }
    return displayPromise;
  }
  editor.warmDisplay=()=>ensureDisplayBridge().catch(()=>{});
  editor.openDisplay=async()=>{
    const bridge=await ensureDisplayBridge();
    if(!bridge)return {ok:false,error:'Second display is unavailable for this editor.'};
    const module=displayModule || await import('./second-display.js');
    return module.requestOpenDisplay();
  };
  autoIndentToggle.onchange=()=>{editor.setAutoIndent(autoIndentToggle.checked);try{localStorage.setItem('codefield.autoindent',autoIndentToggle.checked?'1':'0')}catch{}};
  formatOnEnterToggle.onchange=()=>{editor.setFormatOnEnter(formatOnEnterToggle.checked);try{localStorage.setItem('codefield.formatonenter',formatOnEnterToggle.checked?'1':'0')}catch{}};
  formatButton.onclick=()=>{editor.format();editor.focus()};
  let previewLayout;
  if(has('values')){
    const codeArea=host.querySelector('.code-editor');
    if(codeArea){const focusedBeforeMove=codeArea.contains(document.activeElement)?document.activeElement:null;const selectionBeforeMove=focusedBeforeMove&&'selectionStart' in focusedBeforeMove?[focusedBeforeMove.selectionStart,focusedBeforeMove.selectionEnd]:null;previewLayout=document.createElement('div');previewLayout.className='editor-preview-layout';codeArea.before(previewLayout);previewLayout.append(currentValue,codeArea,peek);if(focusedBeforeMove?.isConnected){try{focusedBeforeMove.focus({preventScroll:true});if(selectionBeforeMove)focusedBeforeMove.setSelectionRange(selectionBeforeMove[0],selectionBeforeMove[1])}catch{}}}
  }
  let history=null;
  if(options.playground && ['ruby','c'].includes(language) && has('history') && previewLayout){
    let panelApi=null,historyDisposed=false,historyLoading=false;
    const queuedHistoryCalls=[];
    function syncHistoryFocus(){
      if(!panelApi)return;
      if(session.stale || !session.steps.length){panelApi.setFocus(null);return;}
      void loadFocusForStep().then(focusForStep=>{if(!historyDisposed && !session.stale && session.steps.length)panelApi.setFocus(focusForStep(session.source,session.steps,session.stepIndex))}).catch(()=>{});
    }
    function mountHistory(){
      if(panelApi || historyDisposed || historyLoading)return;
      historyLoading=true;
      loadValueHistoryFactory().then(factory=>{
        historyLoading=false;
        if(historyDisposed || editorDestroyed || !previewLayout)return;
        panelApi=factory();
        previewLayout.classList.add('with-value-history');
        const codeArea=previewLayout.querySelector('.code-editor');
        if(codeArea)previewLayout.insertBefore(panelApi.panel,codeArea);
        else previewLayout.append(panelApi.panel);
        for(const [name,args] of queuedHistoryCalls.splice(0))panelApi[name]?.(...args);
        session.subscribe(reason=>{
          if(reason==='source'||reason==='language'||reason==='trace'||reason==='steps'||reason==='step')syncHistoryFocus();
          if(reason==='source'||reason==='trace'||reason==='steps'||reason==='step')syncObservedLabel();
        });
        syncHistoryFocus();
        syncObservedLabel();
      }).catch(()=>{historyLoading=false;});
    }
    const callHistory=(name,args)=>{
      if(historyDisposed)return;
      if(panelApi){panelApi[name]?.(...args);return;}
      if(name==='show' || name==='pending')mountHistory();
      queuedHistoryCalls.push([name,args]);
      if(queuedHistoryCalls.length>24)queuedHistoryCalls.shift();
    };
    history={
      get panel(){return panelApi?.panel || null;},
      show:(...args)=>callHistory('show',args),
      setFocus:(...args)=>callHistory('setFocus',args),
      clear:(...args)=>callHistory('clear',args),
      pending:(...args)=>callHistory('pending',args),
      destroy(){historyDisposed=true;panelApi?.panel?.remove?.();panelApi=null;}
    };
    whenIdleAfterPaint(()=>mountHistory(),{delay:5000});
  }
  function renderMap() {
    if(!isAnalysisLoaded()){
      void loadAnalysis().then(()=>{if(!editorDestroyed)renderMap();}).catch(()=>{});
      return;
    }
    const symbols=tools.querySelector('.editor-symbols');
    symbols.replaceChildren();
    for(const [name,type] of inferVariables(editor.getValue(),editor.getValue().length,language)){
      const button=document.createElement('button'); button.type='button';button.textContent=name+' · '+type;
      button.onclick=()=>editor.find(name);symbols.append(button);
    }
  }
  let expressionCard, expressionCode, expressionValue;
  function updateExpression(allowLoad=true){
    if(!isAnalysisLoaded()){
      if(allowLoad) void loadAnalysis().then(()=>{if(!editorDestroyed){updateExpression(false);refreshBinding(true);}}).catch(()=>{});
      return;
    }
    const observed=observation();
    const result=expressionPreview(editor.getValue(),editor.getCaret(),language,observed);
    refreshBinding(false,result,observed);
    if(!expressionCard)return;
    if(expressionCard.hidden!==!result)expressionCard.hidden=!result;
    if(!result)return;
    if(!expressionValue){
      const live=document.createElement('span');live.className='xp-live';live.textContent='LIVE';
      expressionCode=document.createElement('code');expressionCode.className='xp-expression';
      const arrow=document.createElement('span');arrow.className='xp-arrow';arrow.textContent='→';
      expressionValue=document.createElement('span');expressionValue.className='xp-value';
      expressionCard.append(live,expressionCode,arrow,expressionValue);
    }
    setText(expressionCode,result.expression);
    showValue(expressionValue,result.after);
    const title=result.label+' · updates as you type';
    if(expressionCard.title!==title)expressionCard.title=title;
  }
  const wakeExpression=()=>{userEngaged=true;schedulePreview();};
  if(has('preview')||has('values')){
    if(has('preview')){
    expressionCard=document.createElement('div');expressionCard.className='expression-preview';expressionCard.setAttribute('aria-live','off');expressionCard.hidden=true;host.append(expressionCard);
    }
    host.addEventListener('input',wakeExpression);host.addEventListener('keyup',wakeExpression);host.addEventListener('click',wakeExpression);
    queueMicrotask(()=>updateExpression(false));
  }
  let insights=null, insightsShell=null, insightsPending=null, pendingTrace=null;
  function showInsightsShell(){
    if(!has('insights') || insights || insightsShell) return;
    const pad=host.querySelector('.editor-preview-layout') || host.querySelector('.code-editor');
    const root=document.createElement('section');
    root.className=options.playground?'insights-panel ws-pane':'insights-panel';
    root.setAttribute('aria-label','Code insights');
    root.innerHTML='<div class="insights-heading"><strong>Code insights</strong><span class="insights-health" data-tone="good">—</span><span class="insights-summary"></span><span class="insights-position"></span><button type="button" class="insights-expand" aria-expanded="false" aria-label="Expand Code insights">Expand</button></div><div class="insights-tabbar"><div class="insights-tabs" role="tablist" aria-label="Insight views"></div></div><div class="insights-body" role="tabpanel" id="insights-view"></div>';
    if(pad) pad.after(root); else host.append(root);
    insightsShell=root;
    // The full panel builds charts and code analysis. Keep the compact shell
    // on first paint and hydrate it only when the learner opens it.
    const hydrate=()=>{ void mountInsightsLazy(); };
    root.addEventListener('pointerdown',hydrate,{passive:true});
    root.addEventListener('click',hydrate);
    root.addEventListener('focusin',hydrate);
  }
  async function openPlaygroundTerminal(){
    const area=host.closest('.editor-area') || document.querySelector('#playground-editor-area');
    if(area?.dataset.wsView==='single'){
      const split=viewSwitch?.querySelector('[data-ws-view-action="split"]') || area.querySelector('.ws-pane-switch [data-ws-view-action="split"]');
      split?.click();
    }
    await mountOptional();
    if(!insights && !insightsShell) await mountOptional();
    if(!insights && insightsShell) await mountInsightsLazy();
    if(typeof window.__codefieldInsightsOpenTerminal==='function'){
      window.__codefieldInsightsOpenTerminal();
      return true;
    }
    return false;
  }
  function mountInsightsLazy(){
    if(editorDestroyed || !has('insights') || insights) return Promise.resolve(insights);
    if(insightsPending) return insightsPending;
    insightsPending=import('./insights-panel.js').then(module=>{
      insightsPending=null;
      if(editorDestroyed) return null;
      if(!host.isConnected){optionalMounted=false;armOptionalIntent();return null;}
      const shell=insightsShell;
      insights=module.mountInsights(host,language,()=>editor,observation);
      if(options.playground) insights.element?.classList.add('ws-pane');
      if(shell?.isConnected) shell.replaceWith(insights.element);
      insightsShell=null;
      if(pendingTrace){insights.setTrace?.(...pendingTrace);pendingTrace=null;}
      options.onOptionalMount?.();
      mountViewControls();
      return insights;
    }).catch(()=>{insightsPending=null;});
    return insightsPending;
  }
  let removeFiles=()=>{};
  let filesTriggered=false;
  if(has('workspace') && !options.playground) host.before(tools);
  let explorerDock;
  let removeValueExplorer = () => {};
  if(has('values') || has('insights')){
    explorerDock=document.createElement('div');
    explorerDock.className='editor-explorer-dock';
    explorerDock.setAttribute('aria-label','Code and value explorers');
    host.append(explorerDock);
  }
  let editorDestroyed=false;
  const optionalEvents=new AbortController();
  let optionalMounted=false, optionalPromise=null;
  function mountOptional(){
    if(editorDestroyed)return Promise.resolve(null);
    if(optionalMounted)return optionalPromise || Promise.resolve(insights);
    if(!host.isConnected){armOptionalIntent();return Promise.resolve(null);}
    optionalMounted=true;
    // The Playground hides its legacy explorer strips (the method rail and
    // insights panel replaced them), so do not download those modules or
    // their completion catalogues just to render hidden DOM.
    const playground = Boolean(options.playground);
    // Mount the small Files trigger now so it is in the first paint. The
    // dialog and library are imported only when the learner reaches it.
    if(has('workspace') && options.fileManager!==false && !filesTriggered){
      filesTriggered=true;
      removeFiles=mountFileManagerTrigger(host,language,()=>editor);
    }
    optionalPromise=Promise.all([
      !playground && has('values')?import('./type-actions.js'):null,
      has('insights')&&!playground?import('./insights-panel.js'):null,
      !playground && has('values')?import('./value-explorer.js'):null,
      !playground && has('insights')?import('./model-panel.js'):null
    ]).then(([typeModule,insightsModule,valueModule,modelModule])=>{
      optionalPromise=null;
      if(editorDestroyed)return null;
      if(!host.isConnected){optionalMounted=false;armOptionalIntent();return null;}
      if(typeModule){
        typeActions=typeModule.mountTypeActions(host,language,editor,observation);
        if(options.surface==='projects'||options.surface==='documentation'){
          const actions=host.parentElement.querySelector('.type-actions');
          if(actions)tools.append(actions);
        }
      }
      if(insightsModule)insights=insightsModule.mountInsights(host,language,()=>editor,observation);
      if(playground && has('insights'))showInsightsShell();
      if(valueModule&&explorerDock){removeValueExplorer=valueModule.mountValueExplorer(host,language,()=>editor);const valuePanel=host.previousElementSibling;if(valuePanel?.classList.contains('value-explorer'))explorerDock.append(valuePanel);}
      if(modelModule&&explorerDock){model=modelModule.modelPanel(host,language,()=>editor,name=>{inspect(name);if(!options.playground&&!options.onReferenceUpdate&&options.surface!=='documentation')tools.open=true;},!!options.modelOpen,!!options.compactModel);const codePanel=host.previousElementSibling;if(codePanel?.classList.contains('semantic-panel'))explorerDock.prepend(codePanel);}
      if(options.playground&&previewLayout){
        const toolbar=host.parentElement.querySelector('.editor-tools');
        const files=host.parentElement.querySelector('.file-manager-trigger');
        if(toolbar&&files)toolbar.prepend(files);
        const actions=host.querySelector('.type-actions');
        if(actions)host.querySelector('.insights-panel')?.after(actions);
      }
      options.onOptionalMount?.();
      mountViewControls();
      return insights;
    }).catch(()=>{optionalPromise=null;optionalMounted=false;armOptionalIntent();return null;});
    return optionalPromise;
  }
  function armOptionalIntent(){
    if(editorDestroyed)return;
    document.addEventListener('pointerdown',optionalIntent,{signal:optionalEvents.signal,capture:true,once:true});
    document.addEventListener('focusin',optionalIntent,{signal:optionalEvents.signal,capture:true,once:true});
    document.addEventListener('keydown',optionalIntent,{signal:optionalEvents.signal,capture:true,once:true});
    window.addEventListener('scroll',optionalIntent,{signal:optionalEvents.signal,capture:true,once:true,passive:true});
  }
  const optionalIntent=()=>mountOptional();
  // Mount at once so the Playground panels are not blank while the editor
  // settles. A failed import or a detached host arms the retry listeners.
  if(options.playground) window.__codefieldOpenPlaygroundTerminal=openPlaygroundTerminal;
  mountOptional();
  tools.ontoggle=()=>{if(tools.open) renderMap();};
  const [find,indent,undo,redo,download]=tools.querySelectorAll('.edit-actions button');
  find.onclick=()=>editor.find(tools.querySelector('input').value);
  indent.onclick=()=>editor.insert('  '); undo.onclick=()=>editor.undo();redo.onclick=()=>editor.redo();
  download.onclick=()=>{
    downloadText(editor.getValue(),content[language]?.filename||'solution.txt');
  };
  // The touch pad is phone UI. Mount it only at the phone breakpoint so a
  // desktop page does not build and lay out its hidden controls.
  const mobileQuery = matchMedia('(max-width: 759px), (pointer: coarse) and (max-width: 1024px)');
  let removeMobile = null;
  let mobilePending = false;
  const syncMobile = () => {
    if (editorDestroyed || !previewLayout) return;
    if (mobileQuery.matches) {
      if (removeMobile || mobilePending) return;
      mobilePending = true;
      loadMobilePad().then(mobilePad => {
        mobilePending = false;
        if (editorDestroyed || !mobileQuery.matches || !previewLayout || removeMobile) return;
        removeMobile = mobilePad(previewLayout, editor, language);
      }).catch(() => { mobilePending = false; });
    } else if (removeMobile) {
      removeMobile(); removeMobile = null;
    } else {
      mobilePending = false;
    }
  };
  syncMobile();
  mobileQuery.addEventListener?.('change', syncMobile);
  const destroy=editor.destroy;
  let atlas=null, atlasOff=null, scene=null, sceneOff=null, atlasLaunch=null, sceneLaunch=null, viewSwitch=null, removeViewSwitch=()=>{};
  let recorderPromise=null, atlasPromise=null, scenePromise=null;
  async function recordRun(){
    recorderPromise ??= import('./record-trace.js');
    const {recordExecution}=await recorderPromise;
    return recordExecution(editor,language);
  }
  async function ensureAtlas(open=false){
    if(editorDestroyed)return null;
    if(!atlas){
      if(!atlasPromise)atlasPromise=Promise.resolve(window.__cfLoadDeferredWorkspaceCss?.()).then(()=>import('./trace-atlas.js')).then(({mountTraceAtlas})=>{
        if(editorDestroyed)return null;
        atlas=mountTraceAtlas({
          language,
          getTrace:()=>session.trace,
          getSteps:()=>session.steps,
          getSource:()=>session.source,
          getStale:()=>session.stale,
          getIndex:()=>session.stepIndex,
          onRecord:async()=>{
            const recorded=await recordRun();
            editor.setTrace(recorded.trace);
            editor.setTraceSteps(recorded.trace.steps,0,next=>editor.selectTraceStep?.(next));
          },
          onSelect:next=>editor.selectTraceStep?.(next)
        });
        atlas.refresh();
        atlas.syncIndex(session.stepIndex);
        atlasOff=session.subscribe(reason=>{
          if(reason==='step')atlas?.syncIndex(session.stepIndex);
          else if(reason==='trace'||reason==='steps'||reason==='source')atlas?.refresh();
        });
        return atlas;
      }).catch(error=>{atlasPromise=null;throw error;});
      await atlasPromise;
    }
    if(open)atlas?.open();
    return atlas;
  }
  async function ensureScene(open=false){
    if(editorDestroyed || !options.playground)return null;
    if(!scene){
      if(!scenePromise)scenePromise=import('./execution-scene.js').then(({mountExecutionScene})=>{
        if(editorDestroyed)return null;
        scene=mountExecutionScene(document.body, {
          modal:true,
          title:'Execution scene',
          subtitle:'The source, its values, and the path this run took.',
          traceLabel:'Record a run',
          onSelect:index=>editor.selectTraceStep?.(index),
          onRecord:async()=>{
            try{
              scene?.setPending('Recording this run…', editor.getValue());
              const recorded=await recordRun();
              editor.setTrace(recorded.trace);
              editor.setTraceSteps(recorded.trace.steps,0,next=>editor.selectTraceStep?.(next));
              scene?.play({restart: true});
            }catch(error){
              scene?.clear(error?.message || 'Could not record this run.', editor.getValue());
            }
          }
        });
        if(session.stale)scene.clear('Source changed. Record a run to refresh the scene.',session.source);
        else if(session.steps.length)scene.setSteps(session.steps,session.source,session.stepIndex);
        else scene.clear(session.trace?'This trace has no steps.':'Record a run to wake the scene.',session.source);
        sceneOff=session.subscribe(reason=>{
          if(reason==='step')scene.syncIndex(session.stepIndex);
          else if(reason==='trace'||reason==='steps'){
            if(session.steps.length)scene.setSteps(session.steps,session.source,session.stepIndex);
            else scene.clear(session.trace?'This trace has no steps.':'Record a run to wake the scene.',session.source);
          }else if(reason==='source'){
            scene.clear(session.stale?'Source changed. Record a run to refresh the scene.':'Record a run to wake the scene.',session.source);
          }
        });
        return scene;
      }).catch(error=>{scenePromise=null;throw error;});
      await scenePromise;
    }
    if(open)scene?.open();
    return scene;
  }
  // The controls depend on the lazily mounted insights panel. Build them only
  // after that panel exists, otherwise the block is skipped for the whole visit
  // and the Playground loses both Write/Explore and the Atlas quick-launch.
  let viewControlsMounted=false;
  function mountViewControls(){
    const panel=insights?.element || insightsShell;
    if(viewControlsMounted || !has('execution') || !panel)return;
    viewControlsMounted=true;
    atlasLaunch=document.createElement('button');
    atlasLaunch.type='button';
    atlasLaunch.className='atlas-launch';
    atlasLaunch.innerHTML='<span class="atlas-spark" aria-hidden="true">✦</span><span class="atlas-launch-label">Atlas</span><small>run to map</small>';
    atlasLaunch.title='Open the execution atlas';
    atlasLaunch.onclick=()=>{ensureAtlas(true).catch(()=>{});};
    if(options.playground){
      sceneLaunch=document.createElement('button');
      sceneLaunch.type='button';
      sceneLaunch.className='atlas-launch scene-launch';
      sceneLaunch.innerHTML='<span class="atlas-spark" aria-hidden="true">✦</span><span class="atlas-launch-label">Scenes</span><small>full view</small>';
      sceneLaunch.title='Open the execution scene full view';
      sceneLaunch.onclick=()=>{ensureScene(true).catch(()=>{});};
    }
    // The toolbar lives on the editor panel, not inside the editor host.
    const toolbar=host.closest('.editor-panel')?.querySelector('.editor-tools');
    mountCellsToolbarButton();
    if(options.playground && toolbar){
      // Explore is the working default: it keeps the old analysis pipeline
      // (current value, value history, method peek, code map, insights) in
      // view. Write remains available as the deliberately clean reading mode.
      // Explore is the page's resting state. Write remains available for a
      // deliberate clean pass, but it must not survive a reload and silently
      // remove the method explorer from a learner's workspace.
      let writingFocus=false;
      viewSwitch=document.createElement('div');
      viewSwitch.className='editor-view-switch ws-pane-switch';
      viewSwitch.setAttribute('role','group');
      viewSwitch.setAttribute('aria-label','Editor view');
      const write=document.createElement('button'), explore=document.createElement('button');
      write.type='button';write.textContent='Write';write.dataset.wsViewAction='single';explore.type='button';explore.textContent='Explore';explore.dataset.wsViewAction='split';
      viewSwitch.append(write,explore);
      const applyWriting=()=>{
        write.setAttribute('aria-pressed',String(writingFocus));
        explore.setAttribute('aria-pressed',String(!writingFocus));
        const panel=host.closest('.panel');
        panel?.classList.toggle('writing-focus',writingFocus);
        host.closest('.layout')?.classList.toggle('writing-focus-layout',writingFocus);
        // The Playground shell uses layered !important display rules for its
        // analysis surfaces. Inline values keep Write deterministic across
        // those layers, and the exact old values are restored on Explore.
        // Keep the execution rail and its Output panel: Write hides analysis,
        // never the result of the run the learner just started.
        const area=host.closest('.editor-area');
        if(!area)return;
        area.dataset.wsView=writingFocus?'single':'split';
        if(writingFocus && !viewSwitch.outputPanel)viewSwitch.outputPanel=area.querySelector('.output-panel');
        if(viewSwitch.outputPanel && (writingFocus || viewSwitch.outputHidden !== undefined)) viewSwitch.outputPanel.hidden=writingFocus?false:viewSwitch.outputHidden;
        // Restore every surface hidden by the previous pass, then collect the
        // current surfaces. Insights can hydrate into a new element after the
        // first Write pass, so a cached element list would miss the new panel.
        for(const item of viewSwitch.hiddenSurfaces || []){
          if(item.display)item.el.style.setProperty('display',item.display,item.priority);
          else item.el.style.removeProperty('display');
        }
        viewSwitch.hiddenSurfaces=[];
        if(writingFocus){
          viewSwitch.hiddenSurfaces=[...area.querySelectorAll('.code-map,.insights-panel,.method-rail,.live-preview')]
            .map(el=>{
              const item={el,display:el.style.getPropertyValue('display'),priority:el.style.getPropertyPriority('display')};
              el.style.setProperty('display','none','important');
              return item;
            });
        }
        if(writingFocus){
          area.style.setProperty('grid-template-columns','minmax(0,1fr)','important');
          area.style.setProperty('grid-template-rows','auto auto','important');
          area.style.setProperty('height','auto','important');
          // The compact runner defaults to its Atlas tab. In Write the learner
          // needs the run result, so open the output pane with the editor.
          area.querySelector('.compact-runner-tabs [data-pane="output"]')?.click();
        }else{
          area.style.removeProperty('grid-template-columns');
          area.style.removeProperty('grid-template-rows');
          area.style.removeProperty('height');
        }
      };
      write.onclick=()=>{
        const output=host.closest('.editor-area')?.querySelector('.output-panel');
        if(output){viewSwitch.outputPanel=output;viewSwitch.outputHidden=output.hidden;}
        writingFocus=true;applyWriting();
      };
      explore.onclick=()=>{writingFocus=false;applyWriting();};
      applyWriting();
      const spacer=toolbar.querySelector('.tool-spacer');
      toolbar.insertBefore(viewSwitch,spacer || null);
      toolbar.insertBefore(atlasLaunch,spacer || null);
      if(sceneLaunch)toolbar.insertBefore(sceneLaunch,spacer || null);
      removeViewSwitch=()=>viewSwitch?.remove();
    }else{
      panel.querySelector('.insights-heading')?.append(atlasLaunch);
    }
  }
  editor.valueHistory = history;
  editor.inspectMethod=(name,type,item)=>{referenceType=type || referenceType;inspect(name,item);};
  editor.exploreValue=name=>{if(typeof name==='string' && /^[A-Za-z_$][\w$]*$/.test(name)){userEngaged=true;previewContext={receiver:name,chain:[]};lastBrowseKey='';browseLoadedKey='';browsePendingKey='';listMethods(name,previewContext);}};
  editor.getObservedValues=()=>observedSnapshot;
  editor.setObservedValues=(values,label)=>{
    session.observe(values,label);
    const parsed=Object.create(null);
    for(const item of Array.isArray(values)?values:[]){
      if(typeof item.name!=='string'||typeof item.value!=='string')continue;
      try{parsed[item.name]=JSON.parse(item.value)}catch{}
    }
    observedSnapshot={values:parsed,label};
    model?.setObservedValues(values,label);
    typeActions?.schedule();
    snapshot=null;
    updateExpression();
  };
  const stopAnalysisReady=onAnalysisReady(()=>{
    if(editorDestroyed)return;
    setRubyInferContext(inferContext);
    updateExpression(false);
    refreshBinding(true);
    if(tools.open)renderMap();
  });
  if(has('execution')){
    editor.setTraceSteps=(steps,index,onStep)=>{session.setSteps(steps,index,onStep);if(insights)insights.setTrace(steps,index,onStep);else pendingTrace=[steps,index,onStep];};
    editor.selectTraceStep=index=>{const step=session.selectStep(index);insights?.selectTraceStep?.(session.stepIndex);return step;};
    editor.setTrace=trace=>session.recordTrace(trace);
  }
  let cellLab=null;
  let cellsToolbarButton=null;
  async function openCells(){
    if(cellLab)return cellLab;
    const [sqlModule, tsModule] = await Promise.all([import('./sql-cell.js'), import('./typescript-preview.js')]);
    if(editorDestroyed)return null;
    sqlModule.ensureCellStyles(document);
    const dialog=document.createElement('dialog');
    dialog.className='cell-lab-dialog';
    dialog.setAttribute('aria-label','SQL and TypeScript cells');
    const head=document.createElement('div');head.className='cell-lab-head';
    const title=document.createElement('h2');title.textContent='SQL and TypeScript cells';
    const closeButton=document.createElement('button');closeButton.type='button';closeButton.className='cell-lab-close';closeButton.textContent='Close';closeButton.setAttribute('aria-label','Close cells');
    head.append(title,closeButton);
    const grid=document.createElement('div');grid.className='cell-lab-grid';
    const sqlSection=document.createElement('section');sqlSection.className='cell-lab-section';
    const sqlTitle=document.createElement('h3');sqlTitle.textContent='SQL cell';
    const sqlHost=document.createElement('div');
    sqlSection.append(sqlTitle,sqlHost);
    const tsSection=document.createElement('section');tsSection.className='cell-lab-section';
    const tsTitle=document.createElement('h3');tsTitle.textContent='TypeScript preview';
    const tsHost=document.createElement('div');
    tsSection.append(tsTitle,tsHost);
    grid.append(sqlSection,tsSection);
    dialog.append(head,grid);
    document.body.append(dialog);
    const base=typeof options.cellsBase==='string'?options.cellsBase.replace(/\/?$/,'/'):'./';
    const sqlCell=sqlModule.mountSqlCell(sqlHost,{document,workerUrl:base+'sql-worker.js'});
    const tsPreview=tsModule.mountTypeScriptPreview(tsHost,{document,workerUrl:base+'typescript-worker.js'});
    let closed=false;
    const closeCells=()=>{if(closed)return;closed=true;try{dialog.close?.()}catch{}sqlCell?.destroy?.();tsPreview?.destroy?.();dialog.remove();if(cellLab?.dialog===dialog)cellLab=null;};
    closeButton.onclick=closeCells;
    dialog.addEventListener('cancel',event=>{event.preventDefault();closeCells();});
    dialog.addEventListener('close',()=>{if(!closed)closeCells();});
    if(typeof dialog.showModal==='function')dialog.showModal();else dialog.setAttribute('open','');
    cellLab={dialog,sqlCell,tsPreview,close:closeCells};
    return cellLab;
  }
  editor.model=session;
  editor.sourceRevision=()=>sourceRevision(editor.getValue());
  editor.plan=plan;
  editor.openAtlas=()=>ensureAtlas(true);
  editor.openScene=()=>ensureScene(true);
  editor.getValueExplanation=()=>scene?.valueExplanation || null;
  editor.openCells=()=>openCells();
  cellsButton.onclick=()=>{void openCells().catch(()=>{});};
  function mountCellsToolbarButton(){
    if(cellsToolbarButton)return;
    const toolbar=host.closest('.editor-panel')?.querySelector('.editor-tools');
    if(!toolbar || toolbar.querySelector('.open-cells-toolbar'))return;
    const button=document.createElement('button');
    button.type='button';
    button.className='text-button open-cells-toolbar';
    button.title='Open SQL and TypeScript cells';
    button.textContent='Cells';
    button.onclick=()=>{void openCells().catch(()=>{});};
    toolbar.append(button);
    cellsToolbarButton=button;
  }
  mountCellsToolbarButton();
  editor.mountViewControls=mountViewControls;
  editor.destroy=()=>{editorDestroyed=true;if(window.__codefieldOpenPlaygroundTerminal===openPlaygroundTerminal)delete window.__codefieldOpenPlaygroundTerminal;cellLab?.close?.();cellLab=null;cancelAnimationFrame(previewFrame);previewFrame=0;stopAnalysisReady?.();pendingTrace=null;optionalEvents.abort();mobileQuery.removeEventListener?.('change', syncMobile);removeMobile?.();removeMobile=null;if(activateDisplay)host.removeEventListener('focusin',activateDisplay);displayBridge?.disconnect();atlasOff?.();atlas?.destroy();sceneOff?.();scene?.destroy();atlasLaunch?.remove();sceneLaunch?.remove();removeViewSwitch();cellsToolbarButton?.remove();cellsToolbarButton=null;typeActions?.destroy();history?.destroy?.();insightsShell?.remove();insightsShell=null;insights?.destroy();selectionRevision++;detailRevision++;removeValueExplorer();explorerDock?.remove();removeFiles();host.removeEventListener('input',wakeExpression);host.removeEventListener('keyup',wakeExpression);host.removeEventListener('click',wakeExpression);expressionCard?.remove();tools.remove();model?.destroy();session.destroy();destroy();previewLayout?.remove();};
  return editor;
}
