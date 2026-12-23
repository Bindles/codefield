import {createEditor} from './workspace-editor.js';
import {languages, languageOptions, tokenizers, runProgram} from './languages.js';
import {parseVoiceCommand, resolveVoiceSelection, findVoiceMatches} from '../src/voice-commands.js';
import {practiceData, catalogIndex} from './practice-data.js';
import {testsFromProblem} from './judge.js';
import {buildScript, describeExampleTrace, describeExamplesTrace} from './multilang-judge.js';
import {instrumentPracticeJavaScript,instrumentInterpreted} from './trace.js';
import {interpretedExample} from './interpreted-examples.js';
import {createJudgeRunner} from './judge.js';
import {textOf} from './sanitize.js';
import {completionContext} from '../src/completion.js';
import {completeWithRuntime} from './shared-completion.js';
import {content} from './content.js';
import {methodGuide} from './method-guides.js';
import {problemStarter} from './problem-starter.js';
import {planVoiceEdit} from '../src/voice-compose.js';
import {findSavedFile,saveNamedFile} from './file-manager.js';
import {chooseVoiceProvider,createBrowserVoiceProvider,createVoiceProviderRegistry,installVoiceProviderBridge,normalizeRecognitionError} from '../src/voice-recognition.js';
import {renderRunOutput} from './run-output.js';
import {withRunContract} from './run-result.js';
import {errorLinesFor} from './error-lines.js';
import {applyCompilerBaseline, clearCompilerBaseline, revealCompilerNode} from './compiler-baseline-view.js';
import {createRunLifecycle, createSelectionEmitter, bindSelectionEvents} from './run-lifecycle.js';
const $ = selector => document.querySelector(selector);
const voiceProviders=createVoiceProviderRegistry();
const browserVoiceProvider=createBrowserVoiceProvider(window);
if(browserVoiceProvider)voiceProviders.register(browserVoiceProvider);
installVoiceProviderBridge(voiceProviders,window);
const providerStorageKey='codefield.voice.provider';
const speechLocale='en-US';
let providerChoice=(()=>{try{return localStorage.getItem(providerStorageKey)||'auto';}catch{return 'auto';}})();
let voiceProvider=null;
let recognitionRevision=0;
const language = $('#language'), status = $('#status'), output = $('#output');
const manualLifecycle=createRunLifecycle({source:'manual',language:()=>language.value});
const autoLifecycle=createRunLifecycle({source:'auto',language:()=>language.value});
const selectionEmitter=createSelectionEmitter({language:()=>language.value});
const initialQuery=new URLSearchParams(location.search);
let savedVoiceLanguage = 'javascript';
try { savedVoiceLanguage = localStorage.getItem('codefield.voice.language') || 'javascript'; } catch {}
languageOptions(language, initialQuery.get('language') || savedVoiceLanguage);
let editor, recognition, listening = false, wantsListening = false, restartTimer, controller, pendingAction = null, pendingSnapshot = null;
let pendingMatches = null;
let suggestions=null;
let problem=null, plan=null, previewTimer, previewController, previewRunner, previewRevision=0, problemRevision=0;
const problemBox=document.createElement('section');
problemBox.className='voice-problem';
problemBox.hidden=true;
problemBox.innerHTML='<h2 id="voice-problem-title"></h2><p id="voice-problem-statement"></p><p id="voice-example"></p><a id="voice-return" href="./problems-v2.html">Open problem workspace</a>';
document.querySelector('.voice-grid aside').prepend(problemBox);
const practiceKey='codefield.practice.v1';
function problemDraftKey() { return language.value==='javascript'?problem.slug:problem.slug+':'+language.value; }
function practiceStore() { try{return JSON.parse(localStorage.getItem(practiceKey) || '{}');}catch{return {};} }
function saveDraft(value) {
  try {
    if(!problem) localStorage.setItem('codefield.voice.draft.'+language.value,value);
    else { const store=practiceStore(); store.drafts??={}; store.drafts[problemDraftKey()]=value;localStorage.setItem(practiceKey,JSON.stringify(store)); }
  } catch {status.textContent='Could not save the draft in this browser.';}
}
function cancelPreview() { autoLifecycle.cancel(); clearTimeout(previewTimer); previewRevision++; previewController?.abort(); previewController=null; previewRunner?.dispose(); previewRunner=null; }
async function loadProblem(slug) {
  cancelPreview();
  const revision=++problemRevision;
  status.textContent='Loading problem…';
  try {
    const loaded=await practiceData('problem',{slug});
    if(revision!==problemRevision)return;
    problem=loaded;plan=testsFromProblem(problem);
    $('#voice-problem-title').textContent=problem.title;
    $('#voice-problem-statement').textContent=textOf(problem.content || '').slice(0,6000);
    const example=problem.examples?.[0];
    $('#voice-example').textContent=example?'Example: '+example.input+' → '+example.output:'No published example available.';
    $('#voice-return').href='./problems-v2.html?mode=problem&p='+encodeURIComponent(problem.slug);
    problemBox.hidden=false;
    const url=new URL(location.href);url.searchParams.set('problem',problem.slug);url.searchParams.set('language',language.value);history.replaceState(null,'',url);
    mount();updateKeyboardMode();status.textContent='Problem loaded. Say read problem or start coding.';
  } catch(error){if(revision===problemRevision)status.textContent='Could not load the problem: '+error.message;}
}
const remoteConsent = new Set();
const confirmBox=document.createElement('div'); confirmBox.hidden=true;
confirmBox.innerHTML='<button type="button" id="voice-confirm">Confirm</button> <button type="button" id="voice-cancel">Cancel</button>';
status.after(confirmBox);
function askConfirmation(action,message) { pendingAction=action; pendingSnapshot={language:language.value,code:editor.getValue(),caret:editor.getCaret(),selection:editor.getSelection()}; confirmBox.hidden=false; status.textContent=message; }
function cancelConfirmation() { pendingAction=null; pendingSnapshot=null; confirmBox.hidden=true; status.textContent='Cancelled.'; }
function confirmAction() {
  const action=pendingAction, snapshot=pendingSnapshot; pendingAction=null; pendingSnapshot=null; confirmBox.hidden=true;
  if(!snapshot || snapshot.language!==language.value || snapshot.code!==editor.getValue() || ((action==='delete' || action?.type==='replace') && (snapshot.caret!==editor.getCaret() || snapshot.selection!==editor.getSelection()))) { status.textContent='The code or selection changed; please request the action again.'; return; }
  if(action==='delete') { editor.insert(''); status.textContent='Selection deleted. Say undo to restore it.'; }
  if(action?.type==='replace') { editor.insert(action.text); status.textContent='Selection replaced. Say undo to restore it.'; }
  if(action==='run-remote') { remoteConsent.add(language.value); run(); }
}
$('#voice-confirm').onclick=confirmAction; $('#voice-cancel').onclick=cancelConfirmation;
function mount() { cancelPreview(); manualLifecycle.cancel(); selectionEmitter.reset(); controller?.abort(); controller=null; pendingAction=null; pendingMatches=null; confirmBox.hidden=true;
  editor?.destroy();
  const initial=problem ? (practiceStore().drafts?.[problemDraftKey()] ?? problemStarter(problem,plan,language.value)) : (localStorage.getItem('codefield.voice.draft.'+language.value) || '');
  editor = createEditor('#editor', {language:language.value,surface:'voice',value:initial, label:'Voice workspace code', tokenize:tokenizers[language.value], autoIndent:true, onChange:value=>{if(controller)manualLifecycle.cancel();controller?.abort();controller=null;saveDraft(value);queuePreview();}});
  try { localStorage.setItem('codefield.voice.language',language.value); } catch {}
  queuePreview();
  placeExplorerBelowCode();
}
bindSelectionEvents($('#editor'), () => editor, selectionEmitter);
mount(); language.onchange = mount;
function placeExplorerBelowCode() {
  if (!window.matchMedia('(max-width: 700px)').matches) return;
  const host = document.querySelector('#editor');
  const actions = host?.querySelector(':scope > .type-actions');
  const layout = host?.querySelector(':scope > .editor-preview-layout');
  if (actions && layout) host.closest('.voice-editor')?.append(actions);
}
window.addEventListener('resize', placeExplorerBelowCode);
function updateKeyboardMode() {
  const input = $('#editor textarea');
  if (input) input.setAttribute('inputmode', wantsListening ? 'none' : 'text');
}
function markErrorLines(result, baseline) {
  if (!editor) return;
  const lines = errorLinesFor(result, baseline);
  if (lines.length) {
    if (editor.showErrorLines) editor.showErrorLines(lines);
    else editor.showErrorLine?.(lines[0]);
  } else if (baseline?.line) editor.showErrorLine?.(baseline.line);
}
function paintCompilerFailure(text, lang) {
  if (!text) return false;
  const baseline = applyCompilerBaseline(output, {ok: false, phase: 'compile', stderr: text, error: 'Compilation failed.', language: lang}, lang);
  if (baseline?.line) editor?.showErrorLine?.(baseline.line);
  if (baseline) revealCompilerNode(output);
  return Boolean(baseline);
}
function queuePreview() {
  cancelPreview();
  clearCompilerBaseline(output);
  const lang=language.value;
  if(!['ruby','python','javascript'].includes(lang) || !editor?.getValue().trim()) return;
  if(problem && !plan?.tests?.length){output.textContent='This problem has no runnable published examples.';return;}
  const revision=previewRevision, code=editor.getValue();
  const source=problem && lang!=='javascript'?interpretedExample(lang,code,plan,{instrument:(language,source)=>instrumentInterpreted(language,source)}):code;
  if(!source){output.textContent='This problem shape needs a custom test call.';return;}
  output.textContent='Waiting for you to pause…';
  previewTimer=setTimeout(async()=>{
    const lifecycleId=autoLifecycle.start({language:lang});
    output.textContent=problem?'Checking examples…':'Running preview…';
    if(problem && lang==='javascript'){
      const runner=createJudgeRunner({timeoutMs:5000});previewRunner=runner;
      let report,results;
      try{({report,results}=await runner.run({code:instrumentPracticeJavaScript(code).code,functionName:plan.functionName,params:plan.params,returns:plan.returns,tests:plan.tests.map(test=>({args:test.args,expected:test.known===false?undefined:test.expected})),unordered:plan.unordered===true}));}
      catch(error){runner.dispose();previewRunner=null;if(revision!==previewRevision){autoLifecycle.cancel(lifecycleId);return;}const message=String(error?.message||error);output.textContent=message;autoLifecycle.settle(withRunContract({ok:false,output:'',value:null,error:message},{language:lang,sourceText:code}),{id:lifecycleId,language:lang});return;}
      if(revision!==previewRevision){runner.dispose();previewRunner=null;autoLifecycle.cancel(lifecycleId);return;}
      runner.dispose();previewRunner=null;
      const known=results.filter(row=>row.passed!==null),passed=known.filter(row=>row.passed).length;
      const reportText=report.loadError || passed+'/'+known.length+' known examples pass\n\n'+results.map((row,i)=>'Example '+(i+1)+' · '+(row.passed===null?'self-check':row.passed?'passes':'needs work')+'\nInput '+row.input+'\n'+(row.logs||[]).join('\n')+'\n'+(row.error?'Error '+row.error:'Returned '+JSON.stringify(row.actual)+(row.passed===null?'':'\nExpected '+JSON.stringify(row.expected)))).join('\n\n');
      if (!paintCompilerFailure(report.loadError, 'javascript')) output.textContent=reportText;
      autoLifecycle.settle(withRunContract({ok:!report.loadError,output:reportText,value:null,error:String(report.loadError||'')},{language:lang,sourceText:code}),{id:lifecycleId,language:lang});
      return;
    }
    previewController=new AbortController();
    let result;
    try{result=await runProgram(lang,source,{signal:previewController.signal});}catch(error){if(revision!==previewRevision){autoLifecycle.cancel(lifecycleId);return;}const message=String(error?.message||error);output.textContent=message;autoLifecycle.settle(withRunContract({ok:false,output:'',value:null,error:message},{language:lang,sourceText:source||code}),{id:lifecycleId,language:lang});return;}
    if(revision!==previewRevision){autoLifecycle.cancel(lifecycleId);return;}
    result=withRunContract(result,{language:lang,sourceText:source||code});
        if (problem){const preview=describeExamplesTrace(result,plan.tests,plan.returns?.type,plan.unordered===true);output.textContent=preview.verdict+'\n\n'+preview.text;}
    else {
      renderRunOutput(output,result,{language:lang,onBaseline:baseline=>{
        markErrorLines(result,baseline);
      }});
      if(result.ok)editor?.clearErrorLine?.();
    }
    autoLifecycle.settle(withRunContract(result,{language:lang,sourceText:source||code}),{id:lifecycleId,language:lang});
  },1600);
}
language.addEventListener('change', updateKeyboardMode);
const spokenFeedback = $('#spoken-feedback');
spokenFeedback.disabled = !window.speechSynthesis;
function announce(message) {
  status.textContent = message;
  if (spokenFeedback.checked && window.speechSynthesis) {
    speechSynthesis.cancel();
    speechSynthesis.speak(new SpeechSynthesisUtterance(message));
  }
}
function speak(text) {
  if(window.speechSynthesis){speechSynthesis.cancel();speechSynthesis.speak(new SpeechSynthesisUtterance(text.slice(0,3000)));}
  else status.textContent='Speech playback is unavailable in this browser.';
}
async function suggestMethods() {
  const source=editor.getValue(),caret=editor.getCaret(),context=completionContext(source,caret);
  if(!context){status.textContent='Say dot after a receiver to explore its methods.';return;}
  status.textContent='Finding methods…';
  const items=await completeWithRuntime(language.value,source,caret,context);
  if(source!==editor.getValue() || caret!==editor.getCaret())return;
  suggestions={source,caret,prefix:context.prefix,items:items.slice(0,10)};
  const message=suggestions.items.length ? suggestions.items.map((item,i)=>(i+1)+' '+item.label).join(' · ') : 'No methods found for this expression.';
  status.textContent=message;
  if(spokenFeedback.checked) speak(message);
}
async function run() {
  if (['rust','c','cpp','csharp','java','crystal','go','elixir'].includes(language.value) && !remoteConsent.has(language.value)) { askConfirmation('run-remote','This sends your code to '+(language.value==='rust'?'Rust Playground':'Compiler Explorer')+'. Say “confirm” to run or “cancel”.'); return; }
  setVoiceTab('output');
  cancelPreview();controller?.abort(); controller = new AbortController();
  clearCompilerBaseline(output);
  const current = controller;
  const lifecycleId=manualLifecycle.start({language:language.value});
  output.textContent = 'Running…';
  if(problem && plan?.tests?.length && language.value==='javascript'){
    const runner=createJudgeRunner({timeoutMs:5000});
    previewRunner=runner;
    let report,results;
    try{({report,results}=await runner.run({code:instrumentPracticeJavaScript(editor.getValue()).code,functionName:plan.functionName,params:plan.params,returns:plan.returns,tests:plan.tests.map(test=>({args:test.args,expected:test.known===false?undefined:test.expected})),unordered:plan.unordered===true}));}
    catch(error){runner.dispose();previewRunner=null;if(controller!==current){manualLifecycle.cancel(lifecycleId);return;}const message=String(error?.message||error);output.textContent=message;manualLifecycle.settle(withRunContract({ok:false,output:'',value:null,error:message},{language:language.value,sourceText:editor.getValue()}),{id:lifecycleId});return;}
    if(controller!==current){manualLifecycle.cancel(lifecycleId);runner.dispose();return;}
    runner.dispose();previewRunner=null;
    const reportText=report.loadError || results.map(row=>'Input '+row.input+'\n'+(row.error?'Error '+row.error:'Returned '+JSON.stringify(row.actual)+(row.passed===null?' · self-check':row.passed?' · passes':' · expected '+JSON.stringify(row.expected)))).join('\n\n');
    if (!paintCompilerFailure(report.loadError, 'javascript')) output.textContent=reportText;
    manualLifecycle.settle(withRunContract({ok:!report.loadError,output:reportText,value:null,error:String(report.loadError||'')},{language:language.value,sourceText:editor.getValue()}),{id:lifecycleId});
    return;
  }
  const source=problem && plan?.tests?.length ? buildScript(language.value,editor.getValue(),plan) : null;
  let result;
  try{result = await runProgram(language.value, source || editor.getValue(), {signal:current.signal});}catch(error){if(controller!==current){manualLifecycle.cancel(lifecycleId);return;}const message=String(error?.message||error);output.textContent=message;manualLifecycle.settle(withRunContract({ok:false,output:'',value:null,error:message},{language:language.value,sourceText:source||editor.getValue()}),{id:lifecycleId});return;}
  if (controller !== current) { manualLifecycle.cancel(lifecycleId); return; }
  result=withRunContract(result,{language:language.value,sourceText:source||editor.getValue()});
  try{
  if(source && result.ok){
    const rows=(result.output || '').split(/\r?\n/).filter(line=>line.startsWith('__CODEFIELD_CASE__'));
    if(rows.length===plan.tests.length){
      const printed=(result.output || '').split(/\r?\n/).filter(line=>!line.startsWith('__CODEFIELD_CASE__')).join('\n').trim();
      output.textContent=[printed && 'Console output:\n'+printed,rows.map((line,i)=>describeExampleTrace({ok:true,output:line},plan.tests[i],plan.returns?.type,plan.unordered===true)).map(p=>p.verdict+'\n'+p.text).join('\n\n')].filter(Boolean).join('\n\n');
      return;
    }
  }
    renderRunOutput(output, result, {language: language.value, onBaseline: baseline => {
      markErrorLines(result, baseline);
    }});
    if (result.ok) editor?.clearErrorLine?.();
  } finally { manualLifecycle.settle(withRunContract(result,{language:language.value,sourceText:source||editor.getValue()}),{id:lifecycleId}); }
}$('#run').onclick=run;
if(initialQuery.get('problem')) loadProblem(initialQuery.get('problem'));
function commandPlan(text) {
  const start=editor.getCaret();
  return planVoiceEdit(text,language.value,editor.getValue(),start,start+editor.getSelection().length);
}
function dispatchCommand(text) {
  $('#transcript').textContent=text;
  const edit=commandPlan(text);
  if(edit){
    if(edit.message){status.textContent=edit.message;return;}
    editor.selectRange(edit.start,edit.end);
    editor.insert(edit.insert);
    editor.selectRange(edit.caret,edit.caret);
    status.textContent='Edited line '+editor.getValue().slice(0,edit.caret).split('\n').length+'. Say undo to reverse.';
    return;
  }
  if(/^read (problem|statement)[.!]?$/i.test(text)){if(problem)speak(problem.title+'. '+textOf(problem.content || ''));else status.textContent='Open a practice problem first.';return;}
  if(/^read example[.!]?$/i.test(text)){if(problem)speak($('#voice-example').textContent);else status.textContent='Open a practice problem first.';return;}
  if(/^read (code|current code)[.!]?$/i.test(text)){speak(editor.getValue());return;}
  if(/^read selection[.!]?$/i.test(text)){speak(editor.getSelection() || 'Nothing is selected.');return;}
  const showInsight=/^(?:show|open) (overview|dissect|chains|trace|skills|edit|appearance)(?: tab)?[.!]?$/i.exec(text);
  if(showInsight){const name=showInsight[1].toLowerCase(),tab=[...document.querySelectorAll('#editor .insights-tabs button')].find(item=>item.textContent.toLowerCase()===name);if(tab){tab.click();tab.scrollIntoView({block:'nearest'});status.textContent='Opened '+name+'.';}else status.textContent='That view is unavailable.';return;}
  if(/^read (current )?line[.!]?$/i.test(text)){const source=editor.getValue(),at=editor.getCaret(),start=source.lastIndexOf('\n',at-1)+1,end=source.indexOf('\n',at);speak(source.slice(start,end<0?source.length:end)||'Empty line');return;}
  if(/^go to (line start|start of line|line end|end of line)[.!]?$/i.test(text)){const source=editor.getValue(),at=editor.getCaret(),start=source.lastIndexOf('\n',at-1)+1,end=source.indexOf('\n',at),pos=/start/i.test(text)?start:end<0?source.length:end;editor.selectRange(pos,pos);status.textContent='Cursor moved to '+(/start/i.test(text)?'start':'end')+' of line.';return;}
  if(/^next problem[.!]?$/i.test(text)){
    const current=problem?.slug;
    catalogIndex().then(items=>{const candidates=items.filter(item=>!item.paidOnly && item.slug!==current && !practiceStore().attempts?.[item.slug]?.passed);if(candidates.length)loadProblem(candidates[0].slug);else status.textContent='No further problem found.';}).catch(error=>{status.textContent=error.message;});
    return;
  }
  if(/^(suggest|show) methods[.!]?$/i.test(text)){suggestMethods();return;}
  const useSuggestion=/^(?:use|insert) (?:suggestion )?(\d+|first|second|third|fourth|fifth)[.!]?$/i.exec(text);
  if(useSuggestion && suggestions){
    const n=({first:1,second:2,third:3,fourth:4,fifth:5}[useSuggestion[1].toLowerCase()] || Number(useSuggestion[1]))-1;
    const selected=suggestions.items[n];
    if(suggestions.source!==editor.getValue() || suggestions.caret!==editor.getCaret())status.textContent='Code or cursor changed. Ask for suggestions again.';
    else if(!selected)status.textContent='Choose a listed suggestion.';
    else {editor.selectRange(suggestions.caret-suggestions.prefix.length,suggestions.caret);editor.insert(selected.insert || selected.label);status.textContent='Inserted '+selected.label;}
    suggestions=null;return;
  }
  const explain=/^(?:explain|describe) (?:method )?([\w!?]+)[.!]?$/i.exec(text);
  if(explain){
    const method=explain[1],doc=(content[language.value]?.docs || []).find(d=>d.name.split(/[.#]/).at(-1)===method);
    const guide=methodGuide(language.value,method,doc);const message=method+'. '+guide.description+(guide.example?' Example: '+guide.example:'');
    status.textContent=message;if(spokenFeedback.checked)speak(message);return;
  }
  const choice=/^(?:choose|select) (\d+|first|second|third|fourth|fifth)[.!]?$/i.exec(text);
  if(choice && pendingMatches){
    const index=({first:1,second:2,third:3,fourth:4,fifth:5}[choice[1].toLowerCase()] || Number(choice[1]))-1;
    if(editor.getValue()!==pendingMatches.source){status.textContent='Code changed. Ask to highlight the name again.';pendingMatches=null;return;}
    const match=pendingMatches.matches[index];
    if(match){editor.selectRange(match.start,match.end);status.textContent='Selected match '+(index+1)+'.';pendingMatches=null;}
    else status.textContent='Choose a number from 1 to '+pendingMatches.matches.length+'.';
    return;
  }
  const fileCommand=/^(save|open) file ([\w -]{1,64})[.!]?$/i.exec(text);
  if(fileCommand){
    const name=fileCommand[2].trim();
    try {
      if(fileCommand[1].toLowerCase()==='save'){
        saveNamedFile(name,language.value,editor.getValue());
        status.textContent='Saved '+name+'.';
      } else {
        const file=findSavedFile(name,language.value);
        const legacy=localStorage.getItem('codefield.voice.file.'+language.value+'.'+name.toLowerCase());
        const value=file?.code ?? legacy;
        if(value===null)status.textContent='No file named '+name+'.';
        else{editor.selectRange(0,editor.getValue().length);editor.insert(value);status.textContent='Opened '+name+'. Say undo to return.';}
      }
    } catch {status.textContent='Could not access saved files in this browser.';}
    return;
  }
  const lineCommand=/^go to line (\d+)[.!]?$/i.exec(text);
  if(lineCommand){
    const lines=editor.getValue().split('\n'),n=Number(lineCommand[1]);
    if(n>0&&n<=lines.length){const at=lines.slice(0,n-1).reduce((a,l)=>a+l.length+1,0);editor.selectRange(at,at);status.textContent='Line '+n;}
    else status.textContent='Line outside this file.';
    return;
  }
  const occurrence=/^(?:next|find) ([\w$]+)[.!]?$/i.exec(text);
  if(occurrence){status.textContent=editor.find(occurrence[1])?'Selected '+occurrence[1]:'No matching text.';return;}
  if(/^new file[.!]?$/i.test(text)){editor.selectRange(0,editor.getValue().length);askConfirmation('delete','Start a blank file? Say confirm or cancel.');return;}
  if (/^cancel[.!]?$/i.test(text) && pendingAction) { cancelConfirmation(); return; }
  if (/^confirm[.!]?$/i.test(text) && pendingAction) { confirmAction(); return; }
  const replacement=/^replace selection with (.+)$/i.exec(text);
  if(replacement){
    if(!editor.getSelection())status.textContent='Select code before replacing it.';
    else askConfirmation({type:'replace',text:replacement[1]},'Replace the selection? Say confirm or cancel.');
    return;
  }
  const command=parseVoiceCommand(text), selection=resolveVoiceSelection(editor.getValue(),editor.getCaret(),command);
  if(selection) { editor.selectRange(selection.start,selection.end); status.textContent='Selected: '+editor.getSelection(); }
  else if(command.type === 'insert-method') { editor.insert('.'+command.name); status.textContent='Inserted method: '+command.name; }
  else if(command.type === 'insert-symbol') { editor.insert(command.text); status.textContent='Inserted '+text+'.'; }
  else if(command.type === 'highlight-name') {
    const matches=findVoiceMatches(editor.getValue(),command.name);
    if(matches.length>1){pendingMatches={matches,source:editor.getValue()};status.textContent=matches.length+' matches. Say “choose first” or “choose 2”, in file order.';}
    else status.textContent='No matching name found.';
  }
  else if(command.type === 'select-line') status.textContent='That line is not available.';
  else if(command.type === 'select-word') status.textContent='That word is not available.';
  else if(command.type !== 'unknown') status.textContent='Not enough previous words.';
  else if(/^run code[.!]?$/i.test(text)) run();
  else if(/^select all[.!]?$/i.test(text)) { editor.selectRange(0,editor.getValue().length); status.textContent='Selected all code.'; }
  else if(/^delete selection[.!]?$/i.test(text)) { if(!editor.getSelection()) status.textContent='Nothing is selected.'; else askConfirmation('delete','Say confirm to delete the selected text, or cancel.'); }
  else if(/^undo[.!]?$/i.test(text)) { editor.undo(); status.textContent='Undo requested.'; }
  else if(/^redo[.!]?$/i.test(text)) { editor.redo(); status.textContent='Redo requested.'; }
  else if(/^go to (start|end)[.!]?$/i.test(text)) { const at=/start/i.test(text)?0:editor.getValue().length; editor.selectRange(at,at); status.textContent='Cursor moved.'; }
  else if(/^read output[.!]?$/i.test(text) && window.speechSynthesis) { speechSynthesis.cancel(); speechSynthesis.speak(new SpeechSynthesisUtterance(output.textContent.slice(0,2000))); status.textContent='Reading output.'; }
  else if(/^stop (listening|microphone)[.!]?$/i.test(text)) { wantsListening=false; clearTimeout(restartTimer); recognition?.stop(); updateKeyboardMode(); announce('Microphone stopped.'); }
  else if(/^tab[.!]?$/i.test(text)) { editor.insert('  '); status.textContent='Inserted indentation.'; }
  else if(/^language (javascript|ruby|python|rust|c plus plus|c sharp|java|crystal|go|elixir)[.!]?$/i.test(text)) {
    const spoken = text.toLowerCase().replace(/[.!?]+$/,'').replace(/^language /,'');
    language.value = {'c plus plus':'cpp','c sharp':'csharp'}[spoken] || spoken;
    mount(); updateKeyboardMode(); announce('Language changed to '+languages[language.value]+'.');
  }
  else if(/^dot[.!]?$/i.test(text)) { editor.insert('.'); suggestMethods(); }
  else if(/^insert\s+/i.test(text)) { editor.insert(text.replace(/^insert\s+/i,'')); status.textContent='Inserted dictated text.'; }
  else status.textContent='Command not recognized. Say “insert” before literal text.';
}
const commandField=$('#command-text'), commandPreview=$('#command-preview');
const shortcuts=document.createElement('div');
shortcuts.className='voice-shortcuts';
shortcuts.setAttribute('aria-label','Example voice commands');
for(const phrase of ['suggest methods','undo','read output','run code']){
  const button=document.createElement('button');
  button.type='button';button.textContent=phrase;
  button.onclick=()=>{commandField.value=phrase;commandField.dispatchEvent(new Event('input',{bubbles:true}));commandField.focus();};
  shortcuts.append(button);
}
$('#command-form').after(shortcuts);

const voiceTabs = document.querySelector('.voice-mobile-tabs');
function setVoiceTab(tab) {
  const next = ['code', 'output', 'voice'].includes(tab) ? tab : 'code';
  document.body.dataset.voiceTab = next;
  placeExplorerBelowCode();
  voiceTabs?.querySelectorAll('[data-voice-tab]').forEach(button => {
    button.setAttribute('aria-selected', String(button.dataset.voiceTab === next));
    button.tabIndex = button.dataset.voiceTab === next ? 0 : -1;
  });
}
voiceTabs?.addEventListener('click', event => {
  const button = event.target.closest('[data-voice-tab]');
  if (button) setVoiceTab(button.dataset.voiceTab);
});
setVoiceTab('code');

function previewCommand(){
  const edit=commandPlan(commandField.value);
  commandPreview.textContent=edit?.message || (edit ? 'Insert '+JSON.stringify(edit.insert) : '');
}
commandField.oninput=previewCommand;
language.addEventListener('change',previewCommand);
$('#command-form').onsubmit=event=>{
  event.preventDefault();
  const text=commandField.value.trim();
  if(!text)return;
  dispatchCommand(text);
  commandField.value='';commandPreview.textContent='';
  commandField.focus();
};
const providerBar=document.createElement('div');
providerBar.className='voice-provider';
const providerLabel=document.createElement('label');
providerLabel.htmlFor='voice-provider';
providerLabel.textContent='Recognition';
const providerSelect=document.createElement('select');
providerSelect.id='voice-provider';
providerLabel.append(providerSelect);
const providerStatus=document.createElement('p');
providerStatus.id='voice-provider-status';
providerBar.append(providerLabel,providerStatus);
status.after(providerBar);

const microphone=$('#microphone');
function describeProvider(provider){
  const route={browser:'audio route chosen by the browser',local:'on-device audio',network:'network audio',unknown:'audio route not reported'}[provider.transport];
  return [provider.label+(provider.version?' '+provider.version:''),route,provider.privacy].filter(Boolean).join(' · ');
}
function renderProviderOptions(){
  const list=[...voiceProviders.list()].sort((a,b)=>b.priority-a.priority || a.label.localeCompare(b.label));
  providerSelect.replaceChildren();
  const automatic=document.createElement('option');
  automatic.value='auto';
  automatic.textContent='Auto (best available)';
  providerSelect.append(automatic);
  for(const provider of list){
    const option=document.createElement('option');
    option.value=provider.id;
    option.textContent=provider.label+(provider.version?' '+provider.version:'');
    providerSelect.append(option);
  }
  providerSelect.value=list.some(provider=>provider.id===providerChoice)?providerChoice:'auto';
  providerSelect.title='Choose which speech recognizer Codefield uses';
  providerStatus.textContent=voiceProvider
    ? 'Recognition: '+describeProvider(voiceProvider)
    : 'No speech provider is available. Load Lyra or use a browser with speech recognition.';
}
function setMicrophoneIdle(){
  microphone.textContent='Start microphone';
  microphone.setAttribute('aria-pressed','false');
}
function failStart(error,revision){
  if(revision!==recognitionRevision)return;
  wantsListening=false;
  listening=false;
  updateKeyboardMode();
  setMicrophoneIdle();
  status.textContent='Could not start microphone: '+(error?.message || error);
}
function buildRecognition(){
  const revision=++recognitionRevision;
  clearTimeout(restartTimer);
  try{recognition?.abort?.();}catch{}
  recognition=null;
  listening=false;
  if(!voiceProvider){
    microphone.disabled=true;
    setMicrophoneIdle();
    return;
  }
  let session;
  try{
    session=voiceProvider.createRecognizer({
      continuous:true,
      interimResults:true,
      language:speechLocale,
      onstart:()=>{
        if(revision!==recognitionRevision)return;
        if(!wantsListening){try{session?.stop();}catch{}return;}
        listening=true;
        microphone.textContent='Stop microphone';
        microphone.setAttribute('aria-pressed','true');
        updateKeyboardMode();
        status.textContent='Listening. '+voiceProvider.label+' is handling speech recognition.';
      },
      onpartial:text=>{
        if(revision!==recognitionRevision || !wantsListening)return;
        const plan=commandPlan(text);
        $('#transcript').textContent=plan?.insert ? text+' → '+plan.insert.trim() : text;
      },
      onfinal:text=>{
        if(revision!==recognitionRevision || !wantsListening)return;
        const literal=/^(insert|comment|replace selection with)\s|\btext\s/i.test(text);
        dispatchCommand(literal ? text : text.replace(/[.!?]$/,''));
      },
      onerror:error=>{
        if(revision!==recognitionRevision)return;
        const normalized=normalizeRecognitionError(error);
        if(normalized.fatal){
          wantsListening=false;
          listening=false;
          updateKeyboardMode();
          setMicrophoneIdle();
        }
        status.textContent='Microphone error: '+normalized.message;
      },
      onend:()=>{
        if(revision!==recognitionRevision)return;
        listening=false;
        if(wantsListening){
          status.textContent='Reconnecting microphone…';
          restartTimer=setTimeout(()=>{
            if(revision!==recognitionRevision || !wantsListening)return;
            status.textContent='Reconnecting '+voiceProvider.label+'…';
            try{
              const pending=session.start();
              if(pending && typeof pending.then==='function')pending.catch(error=>failStart(error,revision));
            }catch(error){failStart(error,revision);}
          },500);
          return;
        }
        setMicrophoneIdle();
        updateKeyboardMode();
      }
    });
  }catch(error){
    microphone.disabled=true;
    status.textContent='Could not initialize '+voiceProvider.label+': '+error.message;
    return;
  }
  recognition=session;
  microphone.disabled=false;
  microphone.title='Start microphone using '+voiceProvider.label;
}
function applyVoiceProvider({announce=false}={}){
  const next=chooseVoiceProvider(voiceProviders.list(),providerChoice) || null;
  if(next!==voiceProvider){
    const wasListening=wantsListening;
    wantsListening=false;
    clearTimeout(restartTimer);
    try{recognition?.abort?.();}catch{}
    voiceProvider=next;
    buildRecognition();
    if(wasListening){
      setMicrophoneIdle();
      status.textContent='Recognition source changed. Microphone stopped.';
    }
  }else if(!recognition && voiceProvider){
    buildRecognition();
  }
  renderProviderOptions();
  if(announce && voiceProvider)status.textContent='Recognition source: '+voiceProvider.label+'.';
}
function startListening(){
  if(!recognition){
    status.textContent=voiceProvider?'Speech recognition is not ready yet.':'Load Lyra or use a browser with speech recognition to start the microphone.';
    return;
  }
  wantsListening=true;
  microphone.textContent='Stop microphone';
  microphone.setAttribute('aria-pressed','true');
  updateKeyboardMode();
  status.textContent='Starting '+voiceProvider.label+'…';
  try{
    const pending=recognition.start();
    // Listening is claimed only by onstart. A synchronous fatal error must win.
    if(pending && typeof pending.then==='function')pending.catch(error=>failStart(error,recognitionRevision));
  }catch(error){failStart(error,recognitionRevision);}
}
function stopListening(){
  wantsListening=false;
  clearTimeout(restartTimer);
  const session=recognition;
  if(session){
    try{session.stop();}catch(error){status.textContent='Could not stop the microphone: '+error.message;}
  }
  listening=false;
  setMicrophoneIdle();
  updateKeyboardMode();
  status.textContent='Microphone stopped.';
}
providerSelect.onchange=()=>{
  providerChoice=providerSelect.value;
  try{localStorage.setItem(providerStorageKey,providerChoice);}catch{}
  applyVoiceProvider({announce:true});
};
voiceProviders.subscribe(()=>applyVoiceProvider());
applyVoiceProvider();
if(!voiceProvider)status.textContent='Speech recognition is unavailable in this browser. Load Lyra or use the editor and run code.';
microphone.onclick=()=>wantsListening?stopListening():startListening();
