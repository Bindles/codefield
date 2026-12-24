// Rare Playground actions load on demand: the run cheer and the backup panel
// stay out of the critical boot graph (PF02).
let cheerModule = null, cheerPromise = null;
function loadCheer() {
  if (!cheerPromise) cheerPromise = import('./playground-cheer.js').then(module => { cheerModule = module; return module; }).catch(error => { cheerPromise = null; throw error; });
  return cheerPromise;
}
function resetCheer() { cheerModule?.resetCheer(); }
function cheerRun(button, result) {
  if (cheerModule) return cheerModule.cheerRun(button, result);
  void loadCheer().then(module => module.cheerRun(button, result)).catch(() => {});
}
import { downloadBlob, downloadText } from './download.js';
import { copyText } from './clipboard.js';
import { newId } from './portable-id.js';
import {mountPaneWidths} from './pane-widths.js';
import {rememberWorkspaceLocation} from './navigation-model.js';
import {buildStatusNode} from './build-status.js';
import {errorLinesFor} from './error-lines.js';
import {createRunJournal,sourceRevision} from './run-journal.js';
import {createRuntimeRecovery,classifyRuntimeFailure,runtimeAssetUrl} from './runtime-loader.js';
import {createLivePreviewEngine,previewProgram} from '../src/live-preview.js';
import {mountResultLinks} from './result-links.js';
import {readBookHandoff} from './book-handoff.js';
import {activeEditor as findActiveEditor} from '../src/active-editor.js';
import {debugSource,probePreview} from '../src/debug-print.js';
import {previewVerdict} from '../src/preview-verdict.js';
import {previewText,visibleBindings,buildMethodPreview,previewKey,receiverForMethod,loopCallAtCaret,inferContext,inferCurrent,inferVariables,loadAnalysis,isAnalysisLoaded,onAnalysisReady} from './analysis-facade.js';
let loopPreviewModule=null,loopPreviewPromise=null;
function loadLoopPreviewModule(){
 if(loopPreviewModule)return Promise.resolve(loopPreviewModule);
 if(!loopPreviewPromise)loopPreviewPromise=import('./loop-preview-view.js').then(module=>{
  loopPreviewModule=module;
  try{const detail=document.querySelector('#selected-detail');if(detail)delete detail.dataset.previewKey;renderSelectedMethods();refreshMethodPreview()}catch{}
  return module;
 }).catch(error=>{loopPreviewPromise=null;throw error});
 return loopPreviewPromise;
}
function createLoopPreview(loop,name){
 if(loopPreviewModule)return loopPreviewModule.createLoopPreview(loop,name);
 void loadLoopPreviewModule().catch(()=>{});
 return null;
}
function syncCompactLoop(...args){
 if(loopPreviewModule)return loopPreviewModule.syncCompactLoop(...args);
 void loadLoopPreviewModule().catch(()=>{});
}
function syncRailLoop(...args){
 if(loopPreviewModule)return loopPreviewModule.syncRailLoop(...args);
}
import {loadCompletion} from './shared-completion-loader.js';
import {loadLanguageOperations} from './language-operations-loader.js';
import {tokenizers} from './tokenizers.js';
let programRunnerPromise=null;
async function runProgram(...args){
 programRunnerPromise ??= import('./languages.js').then(module=>module.runProgram).catch(error=>{programRunnerPromise=null;throw error});
 return (await programRunnerPromise)(...args);
}
import { createEditor } from './workspace-editor.js';
import { setRubyInferContext } from '../src/languages/ruby-inference.js';
import { selectionContext } from '../src/completion.js';
// The method dock and run stage mount after the editor's first frame. Their
// modules load in parallel then, keeping ~32 KiB out of the boot graph.
let buildMethodDockRecord = null;
let playgroundChromeModules = null, playgroundChromePromise = null;
function loadPlaygroundChromeModules() {
  if (playgroundChromeModules) return Promise.resolve(playgroundChromeModules);
  playgroundChromePromise ??= Promise.all([import('./run-stage-adapters.js'), import('./method-dock.js'), import('./method-record.js')])
    .then(([stage, dock, record]) => {
      playgroundChromeModules = {
        mountPlaygroundStage: stage.mountPlaygroundStage,
        mountMethodDock: dock.mountMethodDock,
        buildMethodDockRecord: record.buildMethodDockRecord
      };
      buildMethodDockRecord = playgroundChromeModules.buildMethodDockRecord;
      return playgroundChromeModules;
    })
    .catch(error => { playgroundChromePromise = null; throw error; });
  return playgroundChromePromise;
}
import { content } from './content-core.js';
import { loadDocs, loadedDocs, docsReady } from './content-docs.js';
import { documentationUrl } from './documentation.js';
import { cppProgram } from './cpp-snippet.js';
import { registerCoreCommand } from './core-commands.js';
import { rustProgram } from './rust-snippet.js';
import { plainCompilerMessages, setPlainCompilerMessages } from './compiler-preferences.js';
import { visibleMethodName } from './method-filter.js';
import { lazyCoach } from './lazy-coach.js';
import { renderStatus } from './status-view.js';
import {createRunOwner} from './run-owner.js';
import {withRunContract} from './run-result.js';
import {completionAnnouncement, outputStatusLabel, staleAnnouncement, STALE_RUN_NOTE, STALE_DRAFT_NOTE} from './run-stability.js';
import {RUN_LIMITS, timeoutMessage, stoppedNote, stoppedStatus, stoppedAnnouncement} from './resource-bound.js';
import {methodGuide,ensureMethodGuides} from './method-guides-lite.js';
import {loadMethodInfo} from './method-info-loader.js';
import {startPlaygroundSync, playgroundDraftChanged, playgroundVersionsChanged} from './account-sync-loader.js';
import {openDocReader} from './doc-reader-loader.js';
let methodDetailRevision=0;
let languageOperations=null;
let languageOperationsPromise=null;
function warmLanguageOperations(){
 if(languageOperations)return Promise.resolve(languageOperations);
 if(!languageOperationsPromise)languageOperationsPromise=loadLanguageOperations().then(module=>{languageOperations=module;return module}).catch(()=>{languageOperationsPromise=null;return null});
 return languageOperationsPromise;
}
function operationDocumentation(label,type,operations=languageOperations){
 if(!operations)return undefined;
 let operation=null;
 if(state.language==='c')operation=operations.cOperations(type,'value').find(item=>item.label===label);
 else if(state.language==='elixir')operation=operations.elixirOperations(type,'value').find(item=>item.label===label);
 else if(state.language==='go')operation=operations.goOperations(type,'value').find(item=>{
  const match=item.code.match(/^(?:[A-Za-z_]\w*\.)?([A-Za-z_]\w*)\(/);
  return match?.[1]===label;
 });
 return operation?{name:label,description:operation.description,url:operation.url}:undefined;
}
function localMethodInfo(language,type,name,doc,owner=''){
 const guide=methodGuide(language,name,doc);
 return {
  description: guide?.description || doc?.description || '',
  signature: guide?.signature || doc?.name || (type?`${type}.${name}()`:name),
  example: guide?.example || doc?.example || '',
  returns: '',
  owner,
  url: '',
  source: doc?.source || 'Local reference'
 };
}
let methodGuidesLoaded=false;
function warmMethodGuides(){
 if(methodGuidesLoaded)return;
 ensureMethodGuides().then(()=>{
  if(methodGuidesLoaded)return;
  methodGuidesLoaded=true;
  try{
   refreshMethodPreview();
   if($('#selected-methods')?.childElementCount)renderSelectedMethods();
   if(selectedMethodName && methodReaderBody?.isConnected && $('#selected-detail')?.hidden===false)void showMethodDetail(selectedMethodName,documentationFor(selectedMethodName,selectedType),false,selectedType);
  }catch{}
 }).catch(()=>{});
}
let traceRecorderPromise;
const recordExecution = async (...args) => {
  traceRecorderPromise ??= import('./record-trace.js');
  const module = await traceRecorderPromise;
  return module.recordExecution(...args);
};
let shareSnapshotPromise=null;
const loadShareSnapshot=()=>shareSnapshotPromise ??= import('./share-snapshot.js').catch(error=>{shareSnapshotPromise=null;throw error;});
let brainModelPromise=null;
function publishBrainState(state){
  (brainModelPromise ??= import('./brain-model.js').catch(error=>{brainModelPromise=null;throw error;})).then(module=>module.publishBrainState(state)).catch(()=>{});
}
let fastEstimate=null,fastEstimatePromise=null;
const loadFastEstimate=()=>fastEstimate?Promise.resolve(fastEstimate):(fastEstimatePromise ??= import('../src/fast-estimate.js').then(module=>{fastEstimate=module;return module;}).catch(error=>{fastEstimatePromise=null;throw error;}));
let runPipeline=null,runPipelinePromise=null;
const loadRunPipeline=()=>runPipeline?Promise.resolve(runPipeline):(runPipelinePromise ??= import('./run-pipeline.js').then(module=>{runPipeline=module;return module;}).catch(error=>{runPipelinePromise=null;throw error;}));
let compactErrorPromise=null;
const loadCompactError=()=>compactErrorPromise ??= import('./compact-error.js').catch(error=>{compactErrorPromise=null;throw error;});
let compilerBaselinePromise=null;
const loadCompilerBaseline=()=>compilerBaselinePromise ??= import('../src/compiler-baseline.js').catch(error=>{compilerBaselinePromise=null;throw error;});
const officialGuide=(...args)=>import('./official-guide.js').then(module=>module.officialGuide(...args));
const pythonDocs=(...args)=>import('./python-catalog.js').then(module=>module.pythonDocs(...args));
const $ = selector => document.querySelector(selector);
const storageKey = 'codefield.workspace.v2';
const draftKey = 'codefield.workspace.v2.draft';
// Clear the old method-card collapse state. The method explorer is not
// collapsible; a stale saved value must not hide the reader.
try { localStorage.removeItem('codefield.playground.method-card.v1'); } catch {}
let state = {language:'ruby',code:{},history:[],notes:''};
try { const saved=JSON.parse(localStorage.getItem(storageKey)); if(saved && content[saved.language] && saved.code && typeof saved.code==='object') state={...state,...saved}; } catch {}
state.history=Array.isArray(state.history)?state.history.slice(-50):[];
// Open where the learner left off. The small draft key keeps typing cheap;
// the full state with history and versions saves at meaningful actions.
state.versions=Array.isArray(state.versions)?state.versions:[];
try {
 const draft=JSON.parse(localStorage.getItem(draftKey));
 if(draft && content[draft.language] && typeof draft.code==='string'){
  state.code[draft.language]=draft.code;
  state.language=draft.language;
 }
} catch {}
const restoredDraft = typeof state.code[state.language]==='string' && state.code[state.language]!==content[state.language]?.starter;
if(new URLSearchParams(location.search).get('from')==='blocks'){
 try{
  const draft=JSON.parse(sessionStorage.getItem('codefield.blocks.transfer'));
  if(draft && Object.hasOwn(content,draft.language) && typeof draft.code==='string'){
   state.language=draft.language;state.code[draft.language]=draft.code;
  }
 }catch{}
}
let bookHandoff=null;
const entryParams=new URLSearchParams(location.search);
if(entryParams.get('from')==='book'){
 const token=entryParams.get('bookHandoff');
 try{
  const draft=readBookHandoff(token);
  if(draft && Object.hasOwn(content,draft.language) && typeof draft.code==='string'){
   state.language=draft.language;state.code[draft.language]=draft.code;bookHandoff=draft;
  }
 }catch{}
 // A handoff is one-shot. Drop the entry parameters so a reload edits the
 // Playground workspace rather than silently restoring an older listing.
 const clean=new URL(location.href);
 clean.searchParams.delete('from');
 clean.searchParams.delete('bookHandoff');
 history.replaceState({},'',clean.pathname+clean.search+clean.hash);
}
let editor, worker, timer, ready=false, pending=false, booting=false, currentMethods=[], submittedCode="", completionId=0, playgroundStage=null, playgroundTraceVersion=0, methodDock=null, methodModal=null;
let runtimeRetryAttempt=0,lastFailedRuntime=null,offlineReadiness=null,offlineNoteShowing=false;
const runtimeRecovery=createRuntimeRecovery();
let workspaceInitialized=false;
let applyingAccountSync=false, accountSyncReady=false;
const runButton = $('#run');
const stopButton = document.createElement('button');
stopButton.id = 'stop-run';
stopButton.type = 'button';
stopButton.className = 'text-button run-stop';
stopButton.textContent = 'Stop';
stopButton.hidden = true;
stopButton.setAttribute('aria-label', 'Stop running code');
stopButton.onclick = () => stopActiveRun();
if (runButton) runButton.before(stopButton);
let runGuardId=0,runGuardActive=false;
const runGuard={
 begin(){if(runGuardActive)return null;runGuardActive=true;runGuardId+=1;return runGuardId;},
 is(id){return runGuardActive&&id===runGuardId;},
 end(id){if(!runGuardActive||id!==runGuardId)return false;runGuardActive=false;runGuardId+=1;return true;},
 cancel(){runGuardActive=false;runGuardId+=1;},
 get running(){return runGuardActive;},
 get id(){return runGuardActive?runGuardId:null;}
};
const runOwner=createRunOwner();
const runJournal=createRunJournal();
const journalIds={manual:null,auto:null};
const runOwnerIds={manual:null,auto:null};
const journalRevision=()=>{try{return sourceRevision(editor?.getValue?.()??'')}catch{return ''}};
try{if(new URLSearchParams(location.search).get('debug')==='run'){window.__codefieldRuns=()=>runJournal.snapshot();window.__codefieldRunsReset=()=>runJournal.reset()}}catch{}
let queuedRun = null;
let activeRun = null;
let valueRunEpoch = 0;
let runButtonLabel = '';
let lastTraceStep = null;
let selectionId=0, selectedItems=null, selectedReceiver='', selectedType='', selectedOwners={}, selectedIsInferred=false, selectedMethodName='', acceptedCompletion=null, lastPreview=null, acceptedHold=null;
let methodReaderTitle=null, methodReaderMeta=null, methodReaderEmpty=null, methodReaderBody=null, methodReaderPrev=null, methodReaderNext=null;
let methodHoverPoint=null, suppressMethodPreview=false, suppressMethodScroll=false;
// Two independent facts own the transient method card, so a popup close, a
// pointer leave and a delayed selection pass cannot disagree about it.
// completion: the open popup owns the card.
// pointer: a pointer opened it, so leaving the rail or popup may close it.
// Both false means a click, focus or arrow key pinned the card.
const methodCard={completion:false,pointer:false,timer:0};
function clearMethodPreview(){
 clearTimeout(methodCard.timer);
 methodCard.timer=0;
 methodCard.completion=false;
 methodCard.pointer=false;
}
function completionOwnsPreview(){
 return methodCard.completion && document.querySelector('.code-completions')?.hidden===false;
}
let inferTimer, methodPreviewRefreshTimer=0, rustAbort;
let activeProblem=null, editingProblemId=null, problemControl;
let previewTimer, previewWorker, previewTimeout, explorationKey='', liveTraceToken=0, livePreviewEngine=null;
const learningPanel=document.createElement('section');
learningPanel.className='panel learning-panel';
learningPanel.setAttribute('aria-label','Method learning details');
learningPanel.innerHTML='<div id="parent-path" class="parent-path" aria-label="Expression parents"></div><div id="learning-detail"></div><p id="method-list-empty" class="method-list-empty">Select a value in your code to see its methods.</p>';
$('#reference .reference').after(learningPanel);
const learningDetail=learningPanel.querySelector('#learning-detail');
const selectedPanel=$('#selected-panel');
const selectedFilter=document.createElement('label');
selectedFilter.className='selected-filter';
selectedFilter.innerHTML='<span>Filter methods</span><input id="selected-search" type="search" placeholder="Filter these methods…" autocomplete="off" spellcheck="false">';
selectedPanel.querySelector('.selected-caption')?.replaceChildren(document.createTextNode('SELECTED VALUE'));
$('#selected-clear').textContent='Clear';
selectedPanel.insertBefore(selectedFilter,$('#selected-methods'));
const browseAllButton=document.createElement('button');
browseAllButton.type='button';
browseAllButton.className='method-browse-all';
browseAllButton.hidden=true;
browseAllButton.onclick=()=>openMethodExplorerModal(browseAllButton);
selectedPanel.append(browseAllButton);
learningPanel.insertBefore(selectedPanel,learningDetail);
selectedFilter.querySelector('#selected-search').addEventListener('input',()=>renderSelectedMethods());
selectedFilter.querySelector('#selected-search').addEventListener('keydown',event=>{
 if(event.key!=='ArrowDown')return;
 const first=$('#selected-methods .selected-method');
 if(!first)return;
 event.preventDefault();
 showMethodDetail(first.dataset.method,documentationFor(first.dataset.method,selectedType));
 first.focus({preventScroll:true});
});
const previewPanel=document.querySelector('.editor-area .live-preview') || document.createElement('section');
previewPanel.className='panel live-preview';
// Keep the live-result rail close to its original shape. The value focus is
// already rendered inside the live iteration card, so a second history card
// would only squeeze the auto-run output.
function mountRunAtlasAfterEditor(){
  const panel=document.querySelector('.editor-panel');
  const output=document.querySelector('.output-panel');
  if(panel && output && !output.closest('.execution-rail') && output.previousElementSibling!==panel) panel.after(output);
}
function mountInsightsInFlow(){
  const insights=document.querySelector('.editor-panel .insights-panel');
  if(insights && insights.parentElement!==editorArea) editorArea.append(insights);
}
const codeMap=document.querySelector('.editor-area > .code-map') || document.createElement('section');codeMap.className='panel code-map ws-pane';codeMap.setAttribute('aria-label','Code map');
if(!codeMap.childElementCount) codeMap.innerHTML='<div class="code-map-head"><div><span class="section-label">CODE MAP</span><p>Click a variable to explore methods or use ↗ to select its assignment. Types are inferred.</p></div><span class="code-map-badge">LIVE</span></div><div class="code-map-body"><div><span class="selected-caption">VARIABLES</span><div id="code-map-vars" class="code-map-chips"></div></div><div><span class="selected-caption">EXPRESSION PATH</span><div id="code-map-path" class="code-map-chips"></div></div></div>';
const editorArea=document.querySelector('.editor-area') || document.createElement('div');editorArea.className='editor-area ws-pane-grid';
const editorPanel=$('.editor-panel');
if(editorPanel && editorPanel.parentElement!==editorArea) editorArea.append(editorPanel);
const methodRail=document.querySelector('.editor-area .method-rail') || document.createElement('section');methodRail.className='method-rail ws-pane';methodRail.setAttribute('aria-label','Methods and documentation');
// Keep the execution-side panels together so tablet and phone layouts can
// stack them as one rail. On the wide layout display:contents lets the same
// panels sit in their three separate desktop columns.
const executionRail=document.querySelector('.editor-area .execution-rail') || document.createElement('div');executionRail.className='execution-rail';
const visualizerRail=document.querySelector('.editor-area .playground-visualizer') || document.createElement('div');visualizerRail.className='playground-visualizer ws-pane';
const outputPanel=$('.output-panel');
if(outputPanel){
  if(!editorArea.isConnected) $('.editor-panel').before(editorArea);
  if(codeMap.parentElement!==editorArea) editorArea.prepend(codeMap);
  if(executionRail.parentElement!==editorArea) editorArea.append(executionRail);
  if(methodRail.parentElement!==executionRail) executionRail.append(methodRail);
  if(visualizerRail.parentElement!==executionRail) executionRail.append(visualizerRail);
  if(previewPanel.parentElement!==visualizerRail) visualizerRail.append(previewPanel);
  if(outputPanel.parentElement!==visualizerRail) visualizerRail.append(outputPanel);
}
mountResultLinks($('.editor-panel'),$('#live-preview-output'),$('#output'));

mountPaneWidths(editorArea,[editorPanel,methodRail,visualizerRail],[425,225,255],['Resize code and methods','Resize methods and results'],'playground',1100);
let lastEditorHeight = 0;
let editorHeightFrame = 0;
const alignSidePanels = entries => {
  // The side column has a fixed 82px top from CSS. Re-deriving it from the
  // live-preview height moved the whole practice panel after first paint and
  // caused a large layout shift; keep the column top stable. Only the editor
  // height is dynamic.
  // Reading offsetHeight inside a ResizeObserver callback forced a second
  // layout on every notification. Use the entry size and write once per frame
  // so a height change settles in one pass instead of a resize loop.
  const entry = entries?.[0];
  const next = entry?.borderBoxSize?.[0]?.blockSize ?? entry?.contentRect?.height ?? document.querySelector('.editor-panel').offsetHeight;
  if (!next || Math.abs(next - lastEditorHeight) < 1) return;
  lastEditorHeight = next;
  if (editorHeightFrame) return;
  editorHeightFrame = requestAnimationFrame(() => {
    editorHeightFrame = 0;
    document.querySelector('.layout').style.setProperty('--editor-height', lastEditorHeight + 'px');
  });
};
const layoutObserver = new ResizeObserver(alignSidePanels);
layoutObserver.observe(document.querySelector('.editor-panel'));
alignSidePanels();
const outputView = $('#output');
// RUN03: one concise live region announces completion and stale results. The
// output log stays readable as a log, without reading every entry twice.
outputView.setAttribute('aria-live', 'off');
$('#output-status')?.setAttribute('aria-live', 'off');
const runAnnouncement = document.createElement('span');
runAnnouncement.id = 'run-announce';
runAnnouncement.className = 'cf-sr-only';
runAnnouncement.setAttribute('role', 'status');
runAnnouncement.setAttribute('aria-live', 'polite');
runAnnouncement.setAttribute('aria-atomic', 'true');
document.body.append(runAnnouncement);
function announceRun(text) {
  if (!text) return;
  runAnnouncement.textContent = '';
  runAnnouncement.textContent = String(text);
}
function hasRunOutput() {
  return Boolean(outputView.querySelector('.history-entry'));
}
function setOutputRunState({busy = false, stale = false} = {}) {
  const hasOutput = hasRunOutput();
  const showStale = Boolean(stale) && hasOutput;
  outputView.setAttribute('aria-busy', String(Boolean(busy)));
  if (showStale) outputView.dataset.stale = 'true';
  else delete outputView.dataset.stale;
  outputPanel?.classList.toggle('is-busy', Boolean(busy));
  outputPanel?.classList.toggle('is-stale', showStale);
  return {hasOutput, stale: showStale};
}
function markOutputEdited() {
  if (!hasRunOutput()) return;
  if (activeRun) {
    setOutputRunState({busy: true, stale: true});
    status(outputStatusLabel({busy: true, hasOutput: true}));
    return;
  }
  setOutputRunState({busy: false, stale: true});
  status('STALE');
  renderPlaygroundStatus('stale', {cause: STALE_DRAFT_NOTE});
  playgroundStage?.stale?.('Stale · draft changed');
}
function markRunStale({stopRuntime = false} = {}) {
  if (stopRuntime) stop();
  const staleResult = withRunContract({ok: false, output: '', error: STALE_RUN_NOTE}, {language: state.language, status: 'stale'});
  outputView.dataset.runStatus = staleResult.contract.status;
  setOutputRunState({busy: false, stale: true});
  status('STALE');
  renderPlaygroundStatus('stale', {cause: STALE_RUN_NOTE});
  playgroundStage?.stale?.('Stale · previous output');
  announceRun(staleAnnouncement('run'));
}
// Degraded Playground notes use the shared R02 status message. Normal start,
// finish, Clear and Reset notes stay short plain text.
function renderPlaygroundStatus(stateName, {cause = '', nextStep = ''} = {}) {
  const options = {
    surface: 'index.html',
    surfaceName: 'Playground',
    cause,
    nextStep,
    handlers: {
      retry: () => {
        const button = $('#run');
        if (button && !button.disabled) button.click();
        return {ok: true, keptInput: true};
      }
    }
  };
  if (stateName === 'offline') return renderStatus($('#execution-note'), {...options, state: 'offline'});
  if (stateName === 'stale') return renderStatus($('#execution-note'), {...options, state: 'stale'});
  return renderStatus($('#execution-note'), {...options, state: 'failed'});
}
// The execution note is shared by start, finish, Clear and Reset. Returning it
// to the fresh-session wording keeps a stale note from outliving a new run.
function freshExecutionNote(language = state.language) {
  if (language === 'ruby') return 'Ruby runs in your browser. State lasts until reset or reload.';
  if (language === 'python') return 'Python runs in your browser. State lasts until reset or reload.';
  if (language === 'javascript') return 'JavaScript runs in your browser. Use var or globalThis for names you want to reuse.';
  if (language === 'rust') return 'Rust runs as a fresh program. Codefield uses local rustc when it is installed, otherwise the public Rust Playground.';
  if (['c', 'cpp', 'go'].includes(language)) return 'Runs with a local toolchain when installed, otherwise Compiler Explorer. C++ snippets are wrapped in main().';
  return 'Runtime starts on your first Run or edit.';
}
const historyButton=document.createElement('button');
historyButton.type='button';
historyButton.className='text-button run-history-toggle';
historyButton.setAttribute('aria-controls','output');
function displayHistory(open=false){
 const count=outputView.childElementCount;
 historyButton.hidden=count<2;
 historyButton.textContent=open?'Latest only':'History · '+Math.max(0,count-1);
 historyButton.setAttribute('aria-expanded',String(open));
 outputView.classList.toggle('show-history',open);
 if(open)outputView.scrollTop=0;
}
historyButton.onclick=()=>displayHistory(!outputView.classList.contains('show-history'));
displayHistory();
$('.shortcut-help').onclick = () => $('#editor-shortcuts').showModal();
const padPosition = document.createElement('span');
padPosition.className = 'pad-position';
$('.editor-panel > .editor-foot').prepend(padPosition);
let positionFrame;
function updatePadPosition() {
 cancelAnimationFrame(positionFrame);
 positionFrame = requestAnimationFrame(() => {
   const input = $('#editor .code-input');
   if (!input) return;
   const caret = input.selectionStart;
   const prefix = input.value.slice(0, caret);
   padPosition.textContent = 'Ln ' + prefix.split('\n').length + ' · Col ' + (caret - prefix.lastIndexOf('\n'));
 });
}
$('#editor').addEventListener('input', updatePadPosition);
$('#editor').addEventListener('selectionchange', updatePadPosition, true);
$('#language').addEventListener('change', updatePadPosition);
updatePadPosition();
const latestButton = document.createElement('button');
latestButton.type = 'button';
latestButton.className = 'text-button';
latestButton.textContent = '↓ Latest';
latestButton.hidden = true;
$('#clear').before(latestButton);
let followOutput = true;
outputView.addEventListener('scroll', () => {
  followOutput = outputView.scrollHeight - outputView.scrollTop - outputView.clientHeight < 32;
  latestButton.hidden = followOutput;
});
latestButton.onclick = () => { followOutput = true; outputView.scrollTop = outputView.scrollHeight; latestButton.hidden = true; };
function liveTypeName(value){
 if(Array.isArray(value))return'Array';
 if(value===null)return'null';
 if(typeof value==='number')return['ruby','python'].includes(state.language)?(Number.isInteger(value)?'Integer':'Float'):'Number';
 if(typeof value==='string')return'String';
 if(typeof value==='boolean')return'Boolean';
 if(typeof value==='object')return state.language==='ruby'?'Hash':'Object';
 return'Unknown';
}
let renderValueFlow=()=>{};
let valueFlowPromise=null;
function ensureValueFlow(){
 return valueFlowPromise ??= import('./value-flow.js').then(({mountValueFlow})=>{
  renderValueFlow=mountValueFlow(methodRail,previewPanel.querySelector('.live-visualizer'),inspectSelection);
  const flow=methodRail.querySelector('.value-flow');
  if(flow)methodRail.prepend(flow);
  if(editor)updateCodeMap();
 }).catch(()=>{valueFlowPromise=null;});
}
let flowBindings;
$('#editor').addEventListener('selectionchange',()=>{
  if(editor && flowBindings)renderValueFlow(editor,state.language,flowBindings);
  try{
    document.dispatchEvent(new CustomEvent('codefield:selection-change',{detail:{text:editor?.getSelection?.()||'',range:editor?.getSelectionRange?.()||null,language:state.language}}));
  }catch{}
},true);
let codeMapFrame=0;
let codeMapRows=[], codeMapEmpty=null;
let codeMapData={editor:null,source:null,language:null,observed:undefined,vars:null,live:null};
function scheduleCodeMap(){
 // Coalesce typing updates into one map pass per frame so the input handler
 // stays short; direct calls below still refresh immediately.
 if(codeMapFrame)return;
 codeMapFrame=requestAnimationFrame(()=>{codeMapFrame=0;updateCodeMap();});
}
function createCodeMapRow(){
 const button=document.createElement('button');button.type='button';button.className='map-chip';
 const label=document.createElement('span');button.append(label);
 const jump=document.createElement('button');jump.type='button';jump.className='map-chip';jump.textContent='↗';
 return {name:'',button,label,jump,code:null};
}
function syncCodeMapRow(row,name,shownType,raw,showRaw){
 if(row.name!==name){
  row.name=name;
  row.button.onclick=()=>inspectSelection(name);
  row.jump.setAttribute('aria-label','Select assignment for '+name);
  // Variable names can contain `$`, which is a regex anchor unless escaped.
  const escaped=name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  const assignment=new RegExp('(?:^|\\n)\\s*(?:let\\s+(?:mut\\s+)?|const\\s+|var\\s+)?'+escaped+'\\s*(?::[^=]+)?=');
  row.jump.onclick=()=>{const source=editor.getValue();const match=source.match(assignment);if(!match)return;const pos=match.index+match[0].indexOf(name);editor.selectRange(pos,pos+name.length);inspectSelection(name)};
 }
 const labelText=`${name} · ${shownType}`;
 if(row.label.textContent!==labelText)row.label.textContent=labelText;
 if(row.button.dataset.type!==shownType)row.button.dataset.type=shownType;
 const title=raw!==null?`${name} = ${raw}`:`Inspect ${name}`;
 if(row.button.title!==title)row.button.title=title;
 if(showRaw&&raw!==null){
  const shown=raw.length>24?raw.slice(0,23)+'…':raw;
  if(!row.code){row.code=document.createElement('code');row.code.className='map-chip-live';row.button.append(row.code);}
  if(row.code.textContent!==shown)row.code.textContent=shown;
  if(row.code.title!==title)row.code.title=title;
 }else if(row.code){row.code.remove();row.code=null;}
}
function updateCodeMap(){
 if(codeMapFrame){cancelAnimationFrame(codeMapFrame);codeMapFrame=0;}
 // The map describes the program, not the caret position: reading bindings only
 // up to the caret left a freshly loaded starter showing "Variables appear as
 // you write" while the file already declared a variable.
 if(!editor)return;
 if(!isAnalysisLoaded()){
  if(workspaceInitialized)void Promise.all([loadAnalysis(),ensureValueFlow()]).then(()=>{if(editor)updateCodeMap();}).catch(()=>{});
  return;
 }
 void ensureValueFlow();
 const source=editor.getValue(),observed=editor.getObservedValues?.();
 if(codeMapData.editor!==editor||codeMapData.source!==source||codeMapData.language!==state.language||codeMapData.observed!==observed){
  codeMapData={editor,source,language:state.language,observed,vars:inferVariables(source,source.length,state.language),live:visibleBindings(source,state.language,observed)};
 }
 const vars=codeMapData.vars,live=codeMapData.live,mount=$('#code-map-vars');
 flowBindings=live;
 renderValueFlow(editor,state.language,live);
 const entries=new Map(vars);
 for(const [name,entry] of live)if(!entries.has(name)&&entry?.known)entries.set(name,liveTypeName(entry.value));
 const listed=[...entries.entries()].slice(-24);
 if(!listed.length){
  if(codeMapRows.length){for(const row of codeMapRows){row.button.remove();row.jump.remove();}codeMapRows=[];}
  if(!codeMapEmpty){codeMapEmpty=document.createElement('span');codeMapEmpty.className='map-empty';codeMapEmpty.textContent='Variables appear as you write.';}
  if(mount.childElementCount!==1||mount.firstElementChild!==codeMapEmpty)mount.replaceChildren(codeMapEmpty);
 }else{
  let rows=codeMapRows;
  if(rows.length!==listed.length||mount.childElementCount!==rows.length*2||rows.some((row,index)=>row.name!==listed[index][0])){
   const existing=new Map(rows.map(row=>[row.name,row]));
   const next=listed.map(([name])=>existing.get(name)||createCodeMapRow());
   const used=new Set(next);
   for(const row of rows)if(!used.has(row)){row.button.remove();row.jump.remove();}
   const fragment=document.createDocumentFragment();
   for(const row of next)fragment.append(row.button,row.jump);
   mount.replaceChildren(fragment);
   rows=codeMapRows=next;
  }
  for(let index=0;index<listed.length;index+=1){
   const [name,type]=listed[index];
   const known=live.get(name);
   const shownType=known?.known?liveTypeName(known.value):type;
   const raw=known?.known?(JSON.stringify(known.value)??String(known.value)):null;
   syncCodeMapRow(rows[index],name,shownType,raw,raw!==null&&(listed.length<=3||index===listed.length-1));
  }
 }
 syncExpressionPath();
}
// The code map is a live map, not a record of the last selection. Re-derive the
// expression path whenever the source/caret changes so a previous program's
// chain (for example `word.chars.tally`) cannot linger over new variables.
function syncExpressionPath(){
  if(!editor)return;
  // Completion owns the path while its list is open: it can show the
  // highlighted method before the source contains the full name.
  if(document.querySelector('.code-completions')?.hidden===false)return;
  const map=$('#code-map-path');if(!map)return;
  const source=editor.getValue(),caret=editor.getCaret(),language=state.language;
  const inferred=inferCurrent(source,caret,language);
  if(inferred?.label){const receiver=String(inferred.label).split('=')[0].trim();renderParents(selectionContext(receiver)||{receiver,chain:[]});return}
  const vars=inferVariables(source,caret,language);
  const last=[...vars.keys()].at(-1);
  if(last){renderParents(selectionContext(last));return}
  const path=$('#parent-path');if(path?.childNodes.length)path.replaceChildren();
  const hint='Move the caret over a value or type a method chain.';
  if(map.textContent!==hint)map.textContent=hint;
}
const wrapLabel=document.createElement('label');wrapLabel.className='rust-wrap-toggle';wrapLabel.innerHTML='<input id="rust-wrap-toggle" type="checkbox" checked> Wrap snippets in fn main()';$('.editor-tools').append(wrapLabel);
const wrapStart=document.createElement('pre'),wrapEnd=document.createElement('pre');wrapStart.className=wrapEnd.className='rust-wrapper';wrapStart.textContent='fn main() {';wrapEnd.textContent='}';$('#editor').before(wrapStart);$('#editor').after(wrapEnd);
function refreshRustWrapper(){const rust=state.language==='rust';wrapLabel.hidden=!rust;const wrapped=rust&&editor&&rustProgram(editor.getValue(),$('#rust-wrap-toggle').checked).wrapped;wrapStart.hidden=wrapEnd.hidden=!wrapped}
const floatButton = document.createElement('button');
floatButton.type = 'button';
floatButton.className = 'text-button float-launch';
floatButton.textContent = '↗ Second display';
floatButton.title = 'Open this code on a second monitor or phone · Alt + Shift + M configures it';
$('.editor-tools').prepend(floatButton);
// Warm the bridge on hover or focus, so the click can still open its window
// inside the browser's user-activation window.
floatButton.addEventListener('pointerenter',()=>{void editor?.warmDisplay?.()},{once:true});
floatButton.addEventListener('focus',()=>{void editor?.warmDisplay?.()},{once:true});
floatButton.onclick = () => {
  const opening = editor?.openDisplay?.();
  if (!opening) return;
  opening.then(opened => {
    if (!opened.ok) $('#execution-note').textContent = opened.error;
  }).catch(() => { $('#execution-note').textContent = 'Could not open the second display.'; });
};
$('#rust-wrap-toggle').onchange=()=>{refreshRustWrapper();queueLivePreview()};
const completionRequests = new Map();
let draftSaveTimer=0;
function persistDraft(){
 try{
  const code=typeof state.code[state.language]==='string'?state.code[state.language]:(editor?.getValue?.() || '');
  localStorage.setItem(draftKey,JSON.stringify({language:state.language,code}));
  return true;
 }catch{return false}
}
function save(){
 clearTimeout(draftSaveTimer);draftSaveTimer=0;
 try{
  localStorage.setItem(storageKey,JSON.stringify(state));
  persistDraft();
  rememberWorkspaceLocation(localStorage, location);
  $('#save-status').textContent='Saved locally';
  return true;
 }catch{
  $('#save-status').textContent='Local save unavailable';
  return false;
 }
}
function scheduleSave(){
 if(draftSaveTimer)return;
 $('#save-status').textContent='Saving…';
 draftSaveTimer=setTimeout(()=>{
  draftSaveTimer=0;
  const ok=persistDraft();
  $('#save-status').textContent=ok?'Draft saved':'Draft not saved';
 },350);
}
function flushDraft(){
 if(draftSaveTimer){clearTimeout(draftSaveTimer);draftSaveTimer=0;}
 persistDraft();
}
function setCodeSource(source, saved=true){
 const status=$('#save-status');
 if(status)status.textContent=saved?source:'Draft not saved';
}
addEventListener('pagehide',flushDraft);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')flushDraft()});
addEventListener('cf:flush-drafts',flushDraft);
addEventListener('cf:chunk-error',flushDraft);
window.codefieldFlushDrafts=flushDraft;
function setRunBusy(busy, label){
 if(stopButton){stopButton.hidden=!busy;stopButton.disabled=!busy}
 if(!runButton)return;
 if(!runButtonLabel)runButtonLabel=runButton.innerHTML;
 const blocked=Boolean(busy||runtimeBlocked());
 runButton.disabled=blocked;
 runButton.setAttribute('aria-disabled',String(blocked));
 runButton.setAttribute('aria-busy',String(busy));
 if(busy)runButton.textContent=label||'Running…';
 else runButton.innerHTML=runButtonLabel;
}
function clearRunTimers(){clearTimeout(timer);timer=null;clearTimeout(inferTimer);}
function finishRun(id){
 if(!runGuard.end(id))return false;
 activeRun=null;queuedRun=null;pending=false;clearRunTimers();setRunBusy(false);
 return true;
}
function stop(){
 runGuard.cancel();activeRun=null;queuedRun=null;
 dropOwnedRun('manual','cancelled');dropOwnedRun('auto','cancelled');
 if(worker)worker.terminate();if(rustAbort)rustAbort.abort();rustAbort=null;worker=null;
 clearRunTimers();selectionId++;
 for(const resolve of completionRequests.values())resolve({methods:[],receiverType:null});completionRequests.clear();
 ready=false;booting=false;pending=false;playgroundTraceVersion++;setRunBusy(false);
 setOutputRunState({busy:false,stale:outputView.dataset.stale==='true'});
}
function stopActiveRun(){
 const busy=runGuardActive||activeRun||queuedRun||pending||booting||rustAbort||previewController||previewWorker||previewTimer;
 if(!busy)return false;
 stop();stopLivePreview();
 clearRunValues('Run stopped',valueRunEpoch);
 status(stoppedStatus());$('#execution-note').textContent=stoppedNote();
 playgroundStage?.stopped?.('Run stopped');
 announceRun(stoppedAnnouncement());
 if(runButton&&!runButton.hidden)runButton.focus?.({preventScroll:true});
 return true;
}
async function requestMethods({receiver,chain,staticType}){
 const language=state.language;
 if(['go','elixir','c'].includes(language)){
  const c=await loadCompletion();
  const items=c.sharedCompletion(language,'value.',6,{receiver:'value',chain:[],prefix:''},{value:staticType||''});
  return {methods:[...new Set(items.map(item=>item.label))],receiverType:staticType||null};
 }
 if(['rust','cpp','csharp','java','crystal'].includes(language)){
  const c=await loadCompletion();
  return {methods:c.memberMethods(language,staticType),receiverType:staticType||null};
 }
 if(language==='python'){
  const c=await loadCompletion();
  return Promise.race([pythonDocs(staticType),new Promise(resolve=>setTimeout(()=>resolve(null),1000))]).then(docs=>({methods:docs?Object.keys(docs):c.memberMethods('python',staticType),receiverType:staticType||null})).catch(()=>({methods:c.memberMethods('python',staticType),receiverType:staticType||null}));
 }
 if(!worker || !ready || $('#run').disabled){
  const c=await loadCompletion();
  return {methods:c.memberMethods(language,staticType),receiverType:staticType||null};
 }
 const id=++completionId;
 return new Promise(resolve=>{completionRequests.set(id,resolve);worker.postMessage({type:'complete',id,receiver,chain,staticType});setTimeout(()=>{if(completionRequests.has(id)){completionRequests.delete(id);resolve({methods:[],receiverType:null})}},3000)});
}
// Runtime workers can take seconds to warm up. For the runtime-backed
// languages show the local catalogue after a short pause, then use the worker
// as soon as it answers.
async function requestMethodsSoon(args,inferred){
 if(!['javascript','ruby','python'].includes(state.language) || !inferred?.type)return requestMethods(args);
 const c=await loadCompletion();
 const fallback=c.memberMethods(state.language,inferred.type);
 if(!fallback.length)return requestMethods(args);
 return Promise.race([
  requestMethods(args),
  new Promise(resolve=>setTimeout(()=>resolve({methods:fallback,receiverType:inferred.type,staticFallback:true}),180))
 ]);
}
const BOOLEAN_METHODS=new Set(['all?','any?','none?','one?','include?','empty?','eql?','equal?','nil?','is_a?','kind_of?','instance_of?','match?','between?','start_with?','end_with?','casecmp?','valid_encoding?','ascii_only?','frozen?','respond_to?']);
let snippetsModule=null,snippetsPromise=null;
function loadSnippets(){return snippetsModule?Promise.resolve(snippetsModule):(snippetsPromise??=import('./lazy-app-snippets.js').then(module=>{snippetsModule=module;return module;}).catch(error=>{snippetsPromise=null;throw error;}))}
function documentationFor(label,type){
 const language=state.language;
 if(!docsReady(language)){
  void loadDocs(language).then(()=>{
   if(state.language!==language)return;
   try{
    if($('#selected-methods')?.childElementCount)renderSelectedMethods();
    refreshMethodPreview();
    if(selectedMethodName && methodReaderBody?.isConnected && $('#selected-detail')?.hidden===false)void showMethodDetail(selectedMethodName,documentationFor(selectedMethodName,selectedType),false,selectedType);
   }catch{}
  }).catch(()=>{});
 }
 const doc=loadedDocs(language).find(d=>{
  const parts=d.name.split(/[.#]/), owner=parts[0], method=parts.at(-1).replace(/\(\)$/,'');
  return method===label && !!type && (owner===type || (language==='rust' && owner==='str' && ['&str','String'].includes(type)) || (language==='ruby' && owner==='Enumerable' && ['Array','Hash','Range'].includes(type)));
 });
 if(doc || !type)return doc;
 if(!['c','elixir','go'].includes(language))return undefined;
 if(languageOperations)return operationDocumentation(label,type);
 // Warm the fallback for the method list; this render stays sync and shows
 // the local catalogue until the small language-operations chunk arrives.
 void warmLanguageOperations();
 return undefined;
}
async function complete(context){
 await loadAnalysis();
 const c=await loadCompletion();
 if(['go','elixir','c'].includes(state.language)){
  const items=c.sharedCompletion(state.language,editor.getValue(),editor.getCaret(),context);
  const inferred=inferContext(editor.getValue(),editor.getCaret(),state.language,context.receiver,context.chain);
  const result={methods:items.map(x=>x.label),receiverType:inferred?.type||context.receiver,owners:{}};
  return items.map(item=>({...item,explore:{context,result,inferred,language:state.language}}));
 }
 let inferred=inferContext(editor.getValue(),editor.getCaret(),state.language,context.receiver,context.chain);
 if(state.language==='ruby'&&context.blockResult&&['map','collect'].includes(context.blockMethod)&&context.chain.at(-1)===context.blockMethod){
  const receiver=inferContext(editor.getValue(),editor.getCaret(),state.language,context.receiver,context.chain.slice(0,-1));
  if(['Array','Enumerator','Hash'].includes(receiver?.type))inferred={...receiver,type:'Array',uncertain:true};
 }
 let result=await requestMethodsSoon({...context,staticType:inferred?.type},inferred).catch(()=>({methods:[],receiverType:inferred?.type,owners:{}}));
 // A warming runtime can return an empty list; the local catalogue still knows
 // this receiver, so never leave the user without suggestions.
 if(!result.methods.length && inferred?.type)result={...result,methods:c.memberMethods(state.language,inferred.type),receiverType:inferred.type};
 const local=c.sharedCompletion(state.language,editor.getValue(),editor.getCaret(),context);
 // Prefix forms like Rust `Some(...)` replace the receiver, so only offer them
 // when there is no receiver to replace; otherwise they read as broken methods.
 const builtins=result.methods.length?local.filter(item=>item.replaceReceiver && !context.receiver):local;
 const lookup=await loadMethodInfo().catch(()=>localMethodInfo);
 const orderedMethods=c.sortMethodNames(result.methods.filter(visibleMethod));
 return [...builtins.filter(visibleMethod),...orderedMethods.map(label=>{
  const call=c.methodInsert(state.language,result.receiverType,label);
  const documentation=documentationFor(label,result.receiverType);
  const owner=result.receiverType?`${result.receiverType}#${label}`:'';
  const info=lookup(state.language,result.receiverType,label,documentation,result.owners?.[label]);
  const description=info.description||info.signature;
  return {label,display:call?label+'()':label,insert:call?call.insert:label,cursorOffset:call?call.cursorOffset:undefined,description,signature:info.signature,returns:info.returns,receiverType:result.receiverType,detail:[description, owner, info.returns, inferred?.uncertain?'Tentative type':''].filter(Boolean).join(' · '),explore:{context,result,inferred,language:state.language}};
 })];
}
let parentSignature='', parentTitle=null, parentPathChips=[], parentMapChips=[];
const parentChipKey=item=>item.part+'\u0000'+item.dataType+'\u0000'+item.title+'\u0000'+(item.blockArray?'1':'0');
function syncParentChip(chip,item){
 if(chip.textContent!==item.part)chip.textContent=item.part;
 if(chip.dataset.type!==item.dataType)chip.dataset.type=item.dataType;
 if(chip.title!==item.title)chip.title=item.title;
 if(chip._parentKey!==item.key){chip.onclick=item.onclick;chip._parentKey=item.key;}
}
function syncParentTarget(target,chips,items,withTitle){
 const valid=withTitle
  ? Boolean(parentTitle&&target.firstElementChild===parentTitle&&target.childElementCount===chips.length+1&&chips.every((chip,index)=>target.children[index+1]===chip))
  : target.childElementCount===chips.length&&chips.every((chip,index)=>target.children[index]===chip);
 if(!valid){
  while(chips.length>items.length){const extra=chips.pop();if(extra.parentNode===target)extra.remove();}
  for(let index=0;index<items.length;index+=1){
   let chip=chips[index];
   if(!chip){chip=document.createElement('button');chip.type='button';chip.className='map-chip';chips[index]=chip;}
   syncParentChip(chip,items[index]);
  }
  if(withTitle){
   if(parentTitle.textContent!=='EXPRESSION PATH')parentTitle.textContent='EXPRESSION PATH';
   target.replaceChildren(parentTitle,...chips);
  }else target.replaceChildren(...chips);
  return;
 }
 while(chips.length>items.length)chips.pop().remove();
 for(let index=0;index<items.length;index+=1){
  let chip=chips[index];
  if(!chip){chip=document.createElement('button');chip.type='button';chip.className='map-chip';chips.push(chip);syncParentChip(chip,items[index]);target.append(chip);}
  else syncParentChip(chip,items[index]);
 }
}
function renderParents(context){
 const path=$('#parent-path'),map=$('#code-map-path');
 if(!path||!map)return;
 if(!context){
  if(parentTitle?.parentNode===path||path.childNodes.length||map.childNodes.length||map.textContent!=='Select a value or type a method chain.'){
   path.replaceChildren();map.replaceChildren();map.textContent='Select a value or type a method chain.';
  }
  parentSignature='';parentTitle=null;parentPathChips=[];parentMapChips=[];
  return;
 }
 const source=editor?.getValue?.()||'',caret=editor?.getCaret?.()||0,language=state.language;
 const parts=[context.receiver,...(context.chain||[])];
 const items=[];let expression='';
 for(let index=0;index<parts.length;index+=1){
  const part=parts[index];
  expression+=index?(part.startsWith('[')?part:'.'+part):part;
  const current=expression;
  const blockArray=Boolean(context.blockResult&&index===parts.length-1&&['map','collect'].includes(part)&&index===context.chain.indexOf(context.blockMethod)+1);
  const type=blockArray?null:inferContext(source,caret,language,context.receiver,context.chain.slice(0,index));
  const dataType=blockArray?'Array':type?.type||'';
  const title='Inspect '+current+(blockArray?' · Array (block)':type?.type?' · '+type.type:'');
  const item={part,dataType,title,blockArray,onclick:blockArray?()=>inspectSelection(current,null,'Array'):()=>inspectSelection(current)};
  item.key=parentChipKey(item);
  items.push(item);
 }
 const signature=items.map(item=>item.key).join('\u0001');
 if(signature===parentSignature&&parentTitle?.parentNode===path&&parentTitle.textContent==='EXPRESSION PATH'&&parentPathChips.length===items.length&&parentMapChips.length===items.length){
  const fieldOk=(chip,item)=>chip&&chip.parentNode&&chip._parentKey===item.key&&chip.textContent===item.part&&chip.dataset.type===item.dataType&&chip.title===item.title;
  if(path.childElementCount===parentPathChips.length+1&&map.childElementCount===parentMapChips.length&&parentPathChips.every((chip,index)=>path.children[index+1]===chip&&fieldOk(chip,items[index]))&&parentMapChips.every((chip,index)=>map.children[index]===chip&&fieldOk(chip,items[index])))return;
 }
 if(!parentTitle){
  parentTitle=document.createElement('span');parentTitle.className='parent-label';parentTitle.textContent='EXPRESSION PATH';
 }
 syncParentTarget(path,parentPathChips,items,true);
 syncParentTarget(map,parentMapChips,items,false);
 parentSignature=signature;
}
// The right rail has one visible pane at a time. Reveal Methods whenever an
// explicit inspection starts so deep-code exploration is never hidden behind
// a live-result pane or below the fold.
function revealRailPane(name){
 const rail=methodRail?.closest('.execution-rail');
 if(!rail)return;
 if(typeof rail.sigSetActive==='function')rail.sigSetActive(name);
 else{rail.dataset.sigActive=name;for(const tab of rail.querySelectorAll('.sig-rail-tab'))tab.setAttribute('aria-selected',String(tab.dataset.sigTarget===name))}
 // The desktop rail uses its own Auto-run / Run drawer inside the visualizer.
 // Keep it in step so revealing Run shows the output, not a hidden panel.
 const drawer=name==='run'?'run':name==='result'?'auto':name==='methods'&&rail.classList.contains('is-run-view')?'auto':'';
 if(drawer&&name!=='run')rail.querySelector(`.live-preview-tabs .live-preview-tab[data-drawer="${drawer}"]`)?.click();
 if(name==='methods')rail.querySelector('[data-sig-target="methods"]')?.classList.remove('has-update');
}
// Passive inference should not yank a learner away from a result they are
// reading, but it should still announce that Methods changed while hidden.
async function latestCompilerFailure(language=state.language){
 const entry=state.history.filter(item=>item.language===language).at(-1);
 // Only reveal the saved diagnostic when it belongs to the code in the editor.
 // Cross-tab storage or an abandoned draft can leave a newer valid program
 // above a failure from a different program.
 if(!entry?.result || entry.code!==editor?.getValue?.())return null;
 const {compilerBaseline}=await loadCompilerBaseline();
 return compilerBaseline(entry.result,language) ? entry : null;
}
// One reveal contract for compiler failures: select the outer Run pane, open
// the inner Run-output pane, then scroll the history only after it has layout.
// Selecting before measuring is what previously left the diagnostic off-screen.
async function revealCompilerOutput(result=null,language=state.language){
 const target=result || (await latestCompilerFailure(language))?.result;
 if(!target)return;
 const {compilerBaseline}=await loadCompilerBaseline();
 if(!compilerBaseline(target,language))return;
 revealRailPane('run');
 playgroundStage?.showOutput?.({reveal: false});
 const scroll=()=>{
  const entry=outputView.lastElementChild;if(!entry)return;
  // The output rail is a bounded scroller on wide screens but grows with its
  // content on compact ones. Scrolling a non-scrollable container is a no-op,
  // which used to leave the diagnostic thousands of pixels below the editor.
     const scrollable=outputView.scrollHeight>outputView.clientHeight+2;
   if(scrollable){
    outputView.scrollTop=Math.max(0,entry.offsetTop-outputView.offsetTop-2);
    // The output can scroll internally while its whole panel is still below
    // the fold on a phone. Bring the panel itself into view after the newest
    // entry is positioned at the top of the scroller.
    const pane=outputView.closest('.output-panel') || outputView;
    const box=pane.getBoundingClientRect();
    if(box.top<72 || box.bottom>innerHeight-12){
     window.scrollTo({top:Math.max(0,box.top+scrollY-76),behavior:'auto'});
    }
   }else{
    const box=entry.getBoundingClientRect();
    if(box.top<72 || box.bottom>innerHeight-12){
     window.scrollTo({top:Math.max(0,box.top+scrollY-76),behavior:'auto'});
    }
   }
  latestButton.hidden=true;
 };
 // The Run panes are selected synchronously above; measure once they have
 // layout, with a timer fallback for background tabs where rAF can pause.
 scroll();requestAnimationFrame(scroll);setTimeout(scroll,0);
}
function markMethodsUpdated(){
 const rail=methodRail?.closest('.execution-rail');
 const tab=rail?.querySelector('[data-sig-target="methods"]');
 if(!rail||!tab||rail.dataset.sigActive==='methods')return;
 tab.classList.add('has-update');
}
function keepMethodRowVisible(button, center=false){
 const pane=button?.closest('#selected-methods') || button?.closest('.method-dock-pane');
 if(!button||!pane)return;
 const row=button.getBoundingClientRect(),box=pane.getBoundingClientRect();
 if(center){
  const target=pane.scrollTop+(row.top-box.top)-(box.height-row.height)/2;
  pane.scrollTop=Math.max(0,Math.min(target,pane.scrollHeight-pane.clientHeight));
  return;
 }
 if(row.top<box.top)pane.scrollTop-=box.top-row.top+8;
 else if(row.bottom>box.bottom)pane.scrollTop+=row.bottom-box.bottom+8;
}
function syncCompletionRowTransform(name,text){
 const row=document.querySelector('.code-completions:not([hidden]) .code-completion.selected');
 if(!row)return;
 if(name && row.dataset.method && row.dataset.method!==name)return;
 for(const other of document.querySelectorAll('.code-completion[data-transform]'))if(other!==row)other.removeAttribute('data-transform');
 if(text)row.dataset.transform=text;else row.removeAttribute('data-transform');
}
function previewFor(name,receiverExpression,language=state.language){
 const parts=(receiverExpression||'').split('.').filter(Boolean);
 if(!parts.length)return {result:{available:false,reason:''},loop:{available:false},badge:''};
 return buildMethodPreview({source:editor.getValue(),caret:editor.getCaret(),language,receiver:parts[0],chain:parts.slice(1),method:name,observed:editor.getObservedValues?.()});
}
function activeLoopCall(value=editor?.getValue?.()||'',caret=editor?.getCaret?.()||0){
 const call=loopCallAtCaret(value,caret,state.language);
 return call&&call.receiver?call:null;
}
function createMethodPreviewNode(previewResult,previewLoop,name){
 if(previewResult.available){
  const transform=document.createElement('div');transform.className='method-transform-preview';transform.dataset.methodPreview='true';
  const label=document.createElement('span');label.className='method-transform-label';label.textContent=previewResult.argument===undefined?'TRANSFORM PREVIEW':'TRANSFORM PREVIEW · ARG '+JSON.stringify(previewResult.argument);label.title='A prediction from the literal values, not a run.'+(previewResult.argumentExample?' The example argument is the value at index 0.':'');
  const value=document.createElement('code');value.className='method-value-preview';value.textContent=JSON.stringify(previewResult.before)+' → '+JSON.stringify(previewResult.after);value.title=previewText(previewResult);
  transform.append(label,value);return transform;
 }
 if(previewLoop.available){
  const loop=createLoopPreview(previewLoop,name);
  if(loop){loop.dataset.methodPreview='true';return loop;}
  const loading=document.createElement('p');loading.className='method-transform-note';loading.dataset.methodPreview='true';
  loading.textContent=previewLoop.reason||'Loading loop preview…';return loading;
 }
 const note=document.createElement('p');note.className='method-transform-note';note.dataset.methodPreview='true';
 note.textContent=previewLoop.reason||'No value preview for this call. Run the completed call to see its result.';return note;
}
// Typing arguments after a method is chosen can change the preview (for
// example each_cons(2) or upto(8)). Refresh the preview block without
// rebuilding the whole card, so the learner sees the loop update live.
function scheduleMethodPreviewRefresh(){
 clearTimeout(methodPreviewRefreshTimer);
 methodPreviewRefreshTimer=window.setTimeout(refreshMethodPreview,220);
}
function refreshMethodPreview(){
 methodPreviewRefreshTimer=0;
 if(!selectedMethodName||!editor)return;
 const detail=$('#selected-detail');
 if(!detail||detail.hidden)return;
 const receiver=selectedReceiver;
 const methodReceiver=receiverForMethod(receiver,selectedMethodName);
 const {result,loop,badge}=previewFor(selectedMethodName,methodReceiver,state.language);
 syncCompletionRowTransform(selectedMethodName,badge);
 const key=previewKey(result,loop);
 if(detail.dataset.previewKey===key)return;
 detail.dataset.previewKey=key;
 const current=detail.querySelector('[data-method-preview]');
 if(current){current.stopLoop?.();current.replaceWith(createMethodPreviewNode(result,loop,selectedMethodName));}
 const selectedRow=document.querySelector('.code-completions:not([hidden]) .code-completion.selected');
 if(selectedRow&&(!selectedRow.dataset.method||selectedRow.dataset.method===selectedMethodName))syncCompactLoop(selectedRow,loop,selectedMethodName,loop.reason||'');
 else if(!selectedRow)syncRailLoop(loop,selectedMethodName);
}
function previewCompletion(item, options = {}){
 if(!item?.explore||item.explore.language!==state.language)return;
 clearTimeout(inferTimer);
 revealRailPane('methods');const {context,result,inferred}=item.explore;
 const chain=item.label && !(context.chain||[]).includes(item.label)?[...(context.chain||[]),item.label]:(context.chain||[]);
 const previewExpression=context.receiver+chain.map(step=>step.startsWith('[')?step:'.'+step).join('');
 const ownerType=result.receiverType||inferred?.type||'';
 const receiverExpression=context.receiver+(context.chain||[]).map(step=>step.startsWith('[')?step:'.'+step).join('');
 // Keep the explorer on the receiver the learner is browsing. `chars` belongs
 // to String even though it returns Array. Switching the list to Array here
 // removed the highlighted row while the completion popup still showed it.
 // The path chip carries the result type instead.
 const shownExpression=receiverExpression;
 const shownItems=result.methods;
 const shownType=ownerType;
 const key=JSON.stringify([state.language,shownExpression,shownType]);
 selectionId++;selectedIsInferred=false;selectedItems=shownItems;selectedOwners=result.owners||{};selectedType=shownType;
 selectedReceiver=shownExpression;item.previewExpression=previewExpression;
 if(key!==explorationKey){
  explorationKey=key;selectedMethodName='';setMethodReaderOpen(false);$('#selected-panel').hidden=false;$('#reference-list').hidden=false;$('#selected-expression').textContent=selectedReceiver;$('#selected-message').textContent=`${selectedReceiver} · ${inferred?.uncertain?'Tentative · ':''}${selectedType} · ${selectedItems.length} methods`;$('#search').value='';$('#selected-search').value='';renderSelectedMethods();
  // Show the highlighted method as the next transform in the path while the
  // prefix is still being typed. The chip remains clickable and resolves the
  // complete chain once the learner pauses.
 }
 const pathContext=item?.label && !(context.chain||[]).includes(item.label)?{...context,chain:[...(context.chain||[]),item.label]}:context;
 lastPreview={context,result,inferred,ownerType};
 renderParents(pathContext);
 // A highlighted suggestion updates the selected row and path. Typing or
 // arrowing through the completion list previews the highlighted method the
 // same way a pointer hover does; keyboard users must not have to move the
 // mouse to see the signature and transform. On narrow layouts the mouse
 // preview waits, but a keyboard highlight still opens the card because that
 // is the only way to read the method without leaving the editor.
 // Keyboard previews stay with the completion list; a stale pointer-close
 // timer from an earlier row hover must not close the card a moment later.
 clearTimeout(methodCard.timer);
 methodCard.timer=0;
 methodCard.completion=true;
 // The document pointer tracker closes a mouse preview when the pointer
 // leaves the popup or the explorer. Keyboard previews have no pointer owner.
 methodCard.pointer=options.hover === true;
 const {badge,loop}=previewFor(item.label,receiverExpression,item.explore.language);
 syncCompletionRowTransform(item.label,badge);
 showMethodDetail(item.label,documentationFor(item.label,ownerType),true,ownerType);
 // On a phone the completion popup covers the method card. Add a compact
 // moving strip (or the reason it cannot run yet) inside the selected row so
 // the loop is still on screen.
 const selectedRow=document.querySelector('.code-completions:not([hidden]) .code-completion.selected');
 const rowMatches=selectedRow && (!selectedRow.dataset.method || selectedRow.dataset.method===item.label);
 syncCompactLoop(rowMatches?selectedRow:null,loop,item.label,loop.reason||'');
 // Put the highlighted method in the middle of the list, not at its bottom
 // edge, so the learner can see it and the methods around it while typing.
 setTimeout(()=>keepMethodRowVisible($('#selected-methods .selected-method.is-active'),true),0);
}
function restorePreviewParent(){
 const preview=lastPreview;
 lastPreview=null;
 if(!preview)return;
 const {context,result,inferred}=preview;
 const parentExpression=context.receiver+(context.chain||[]).map(step=>step.startsWith('[')?step:'.'+step).join('');
 const parentType=result.receiverType||inferred?.type||'';
 selectionId++;
 selectedIsInferred=false;selectedMethodName='';selectedReceiver=parentExpression;selectedType=parentType;
 selectedItems=result.methods||[];selectedOwners=result.owners||{};explorationKey='';
 setMethodReaderOpen(false);
 $('#selected-panel').hidden=false;$('#reference-list').hidden=false;
 $('#selected-expression').textContent=parentExpression;
 $('#selected-message').textContent=`${parentExpression} · ${parentType} · ${selectedItems.length} methods`;
 $('#selected-detail').hidden=true;
 renderParents(context);
 renderSelectedMethods();
}
function visibleMethod(name){
 return visibleMethodName(name, $('#show-operators').checked);
}
function queueInference(value,caret,localOnly=false){
 const initialSelection=selectionId;
 clearTimeout(inferTimer);const language=state.language;
 inferTimer=setTimeout(async()=>{
  if(language!==state.language || (localOnly && (selectionId!==initialSelection || editor.getValue()!==value)))return;
  await loadAnalysis();
  if(language!==state.language || (localOnly && (selectionId!==initialSelection || editor.getValue()!==value)))return;
  // An explicit selection owns the explorer; do not let a pending edit update
  // cancel the inspection that selection just started.
  const range=editor?.getSelectionRange();
  if(range && range.start!==range.end)return;
  // A visible completion list is actively driving the explorer through
  // previewCompletion; passive inference must not replace its method path
  // with the bare receiver a moment later.
  if(document.querySelector('.code-completions')?.hidden===false)return;
  // Typing the arguments of a loop call keeps the method card on that receiver
  // and method. Without this, inference swaps to the call's result type and
  // hides the loop preview while the learner is still typing `each_cons(2)`.
  const forcedCall=activeLoopCall(value,caret);
  const reader=document.querySelector('.method-reader');
  if(forcedCall && selectedMethodName===forcedCall.method && selectedReceiver===forcedCall.receiver && $('#selected-detail')?.hidden===false && reader && !reader.hidden)return;
  let inferred=inferCurrent(value,caret,language);
  if(forcedCall){
   const parts=forcedCall.receiver.split('.').filter(Boolean);
   const base=parts.length?inferContext(value,caret,language,parts[0],parts.slice(1)):null;
   if(base && !base.unknown)inferred={...base,label:forcedCall.receiver};
  }
  const loopCall=forcedCall && inferred?.label===forcedCall.receiver ? forcedCall : null;
  const receiver=inferred?.label?String(inferred.label).split('=')[0].trim():'';
  const heldAccept=acceptedHold && performance.now()<acceptedHold.until;
  const acceptedExpression=acceptedCompletion?.previewExpression || (heldAccept?acceptedHold.expression:'');
  const acceptedText=value.slice(0,caret).trimEnd();
  // JavaScript and Python insert `method()` while Ruby inserts `method`.
  // Both forms should keep the accepted method open. The short hold also
  // covers a pending inference from the keystroke that opened the list.
  const keepAccepted=!!loopCall || (!!acceptedExpression && (acceptedText.endsWith(acceptedExpression)||acceptedText.endsWith(acceptedExpression+'()')||acceptedText.endsWith(acceptedExpression+'(')));
  const acceptedName=loopCall?loopCall.method:(keepAccepted?(acceptedCompletion?.label || (heldAccept?acceptedHold.label:'')):'');
  // `chars` belongs to String even though the accepted expression returns Array.
  // The explorer lists Array next, but the reader must keep the method's owner.
  const acceptedOwner=loopCall?(inferred?.type||''):(keepAccepted?(acceptedCompletion?.explore?.result?.receiverType || (heldAccept?acceptedHold.ownerType:'')):'');
  if(acceptedHold && !heldAccept)acceptedHold=null;
  acceptedCompletion=null;
  if(!inferred || inferred.unknown){
   selectedMethodName='';setMethodReaderOpen(false);
   if(selectedIsInferred){
    selectedReceiver='';selectedItems=[];
    $('#selected-message').textContent='No type can be determined here yet.';
    $('#selected-expression').textContent='';
    $('#selected-methods').replaceChildren();$('#selected-detail').hidden=true;
    renderParents(null);selectionId++;
   }
   return;
  }
  const id=++selectionId;
  const c=await loadCompletion();
  const result=localOnly
   ? {methods:c.memberMethods(language,inferred.type),receiverType:inferred.type}
   : await requestMethodsSoon({receiver:'',chain:[],staticType:inferred.type},inferred);
  if(id!==selectionId || language!==state.language)return;
  if(!result.methods.length){
   if(selectedIsInferred){
    selectedReceiver=receiver;selectedItems=[];selectedType=result.receiverType||inferred.type;
    if(!keepAccepted){selectedMethodName='';setMethodReaderOpen(false);}
    $('#selected-expression').textContent=selectedReceiver;
    $('#selected-message').textContent=`${receiver} · ${selectedType} · No methods found`;
    $('#selected-methods').replaceChildren();$('#selected-detail').hidden=true;
    renderParents(selectionContext(receiver)||{receiver,chain:[]});
   }
   return;
  }
  selectedIsInferred=true;selectedReceiver=receiver;selectedItems=result.methods;selectedOwners=result.owners||{};selectedType=result.receiverType||inferred.type;
  if(!keepAccepted){selectedMethodName='';setMethodReaderOpen(false);}
  renderParents(selectionContext(receiver)||{receiver,chain:[]});
  $('#selected-panel').hidden=false;$('#reference-list').hidden=false;$('#selected-expression').textContent=selectedReceiver;
  if(!keepAccepted)$('#selected-detail').hidden=true;
  $('#search').value='';$('#selected-search').value='';
  $('#selected-message').textContent=`${inferred.uncertain?'Tentative':'Inferred'} ${selectedReceiver} · ${selectedType} · ${selectedItems.length} methods`;
  if(localOnly)$('#selected-message').textContent=selectedReceiver+' · '+selectedType;
  renderSelectedMethods({localOnly});markMethodsUpdated();
  // An accepted call-style insertion (`word.charAt()`) moves the caret inside
  // the parentheses. Re-open the accepted method after the inference pass so
  // JavaScript and Python behave exactly like Ruby's `word.chars`.
  if(loopCall || (acceptedName && (!selectedMethodName || selectedMethodName===acceptedName))){
   showMethodDetail(acceptedName,documentationFor(acceptedName,acceptedOwner||selectedType),true,acceptedOwner||selectedType);
  }
 },220);
}
async function inspectSelection(value,parent=null,overrideType=null,{reveal=true}={}){
  // An open completion list already owns the method preview. A delayed
  // selection/inference pass must not close the card the learner is reading.
  if (completionOwnsPreview())return;
  warmMethodGuides();
  clearTimeout(inferTimer);
  await loadAnalysis();
  if (completionOwnsPreview())return;
  if (reveal) revealRailPane('methods');
 const context=parent || selectionContext(value), id=++selectionId;
 selectedIsInferred=false;selectedMethodName='';setMethodReaderOpen(false);selectedReceiver=parent ? parent.receiver + parent.chain.map(step=>step.startsWith('[')?step:'.'+step).join('') : value.trim();selectedItems=[];selectedType='';
 $('#selected-panel').hidden=false;$('#reference-list').hidden=false;$('#selected-expression').textContent=selectedReceiver;
 if(!context){$('#selected-message').textContent='Select a single variable, string, array, or supported method chain to inspect it.';$('#selected-methods').replaceChildren();$('#selected-detail').hidden=true;return}
 explorationKey='';renderParents(context);
 $('#selected-message').textContent='Finding methods…';
 $('#selected-methods').replaceChildren();$('#selected-detail').hidden=true;$('#search').value='';$('#selected-search').value='';
 const source=editor.getValue(), caret=editor.getCaret(), lineEnd=source.indexOf('\n',caret);
 let inferred=inferContext(source,lineEnd<0?source.length:lineEnd,state.language,context.receiver,context.chain);
 // Local catalogues are instant; show them while a runtime worker warms up.
 const c=await loadCompletion();
 const quick=inferred?.type && ['javascript','ruby','python'].includes(state.language)?c.memberMethods(state.language,inferred.type):[];
 if(quick.length){selectedItems=quick;selectedType=inferred.type;$('#selected-message').textContent=`Inferred · ${inferred.type} · ${quick.length} available methods.`;renderSelectedMethods()}
 if(overrideType)inferred={...inferred,type:overrideType,uncertain:true};
 // A C++ string literal is an array, not a std::string. In a std::string
 // initializer show the destination's methods and make that context explicit.
 let initializer=false;
 if(state.language==='cpp' && inferred?.type==='CppStringLiteral'){
  const lineStart=source.lastIndexOf('\n',Math.max(0,caret-1))+1;
  const line=source.slice(lineStart,lineEnd<0?source.length:lineEnd);
  if(/\b(?:std::)?string\s+\w+\s*=\s*["']/.test(line)){inferred={type:'CppString'};initializer=true}
 }
 const result=await requestMethodsSoon({...context,staticType:inferred?.type},inferred);
 if(id!==selectionId)return;
 selectedItems=result.methods;selectedOwners=result.owners||{};selectedType=result.receiverType||'';
 $('#selected-message').textContent=selectedItems.length ? `${selectedReceiver} · ${inferred?.uncertain?'Tentative · ':inferred?'Inferred · ':''}${selectedType ? selectedType+' · ' : ''}${selectedItems.length} methods` : 'Could not determine methods. Run an assignment first, or select a supported value.';
 if(initializer)$('#selected-message').textContent='This literal initializes a std::string. Showing methods of the destination variable.';
 renderSelectedMethods();
 if(parent && selectedItems.includes(value))showMethodDetail(value,documentationFor(value,selectedType));
}
function methodReaderIsOpen(){
 const reader=methodReaderBody?.closest('.method-reader');
 return !!reader&&!reader.hidden;
}
async function previewMethodRow(button,hover=false){
 if(!button||suppressMethodPreview)return;
 const name=button.dataset.method;
 if(name===selectedMethodName&&methodReaderIsOpen())return;
 // Hover and arrow previews update the row and the path. From 900 px up the
 // card opens beside the list, so the active row must scroll back into the
 // shorter pane. Below that the reader stays closed and the page must not jump.
 const openCard=innerWidth>=760;
 suppressMethodScroll=!openCard;
 try{await showMethodDetail(name,documentationFor(name,selectedType),openCard)}
 finally{suppressMethodScroll=false}
 // A pointer preview is temporary. Click, focus and arrow previews stay.
 if(hover)methodCard.pointer=methodReaderIsOpen();
 else {methodCard.pointer=false;clearTimeout(methodCard.timer);methodCard.timer=0}
}
function shortMethodSummary(text){
 const clean=String(text||'').replace(/\s+/g,' ').trim();
 if(!clean)return '';
 const sentence=clean.match(/^.*?[.!?](?=\s|$)/)?.[0]||clean;
 return sentence;
}
function isGenericMethodSummary(text){
 const clean=String(text||'').trim();
 return /^Performs the .+ operation on this /i.test(clean)||/^Performs the [A-Za-z_]\w*[!?]?\.?$/i.test(clean)||/^Returns the .+ form of this /i.test(clean);
}
// Short hints for the default example while full reference data is still deferred.
const starterHashHints = {
 'all?':'Check whether every pair passes a test.',
 'any?':'Check whether any pair passes a test.',
 count:'Count entries or matching pairs.',
 default:'Read the fallback for missing keys.',
 delete:'Remove a key and return its value.',
 dig:'Look up a value by nested keys.',
 each:'Visit every key and value.',
 'empty?':'Check for an empty hash.',
 fetch:'Read a key or use a fallback.',
 group_by:'Group entries by a shared property.',
 'has_key?':'Check whether a key exists.',
 'include?':'Check whether a key exists.',
 'key?':'Check whether a key exists.',
 keys:'List all keys in insertion order.',
 map:'Build an array from each pair.',
 merge:'Combine hashes into a new hash.',
 select:'Keep pairs that pass a test.',
 size:'Count all key-value pairs.',
 sort_by:'Order entries by a computed value.',
 to_a:'Convert pairs to an array.',
 transform_keys:'Apply a change to every key.',
 transform_values:'Apply a change to every value.',
 values:'List the values in insertion order.'
};
async function renderSelectedMethods({localOnly=false}={}){
 let methodInfo=null;
 if(!localOnly)try{methodInfo=await loadMethodInfo()}catch{}
 const list=$('#selected-methods');list.replaceChildren();methodHoverPoint=null;list.onpointerleave=()=>{methodHoverPoint=null};const query=$('#selected-search').value.trim().toLowerCase();
 const placeholder=$('#method-list-empty');if(placeholder)placeholder.hidden=true;
 const matches=(selectedItems||[]).filter(name=>name.toLowerCase().includes(query) && (visibleMethod(name)||!!query)).sort((a,b)=>Number(!/^[A-Za-z]/.test(a))-Number(!/^[A-Za-z]/.test(b))||a.localeCompare(b));
 // The inline rail is a shortlist, not a scrollable copy of the full list.
 // Keep only the rows that fit beside the reader; Browse all has the rest.
 const inlineLimit=methodReaderIsOpen()?(innerWidth>=1000?4:innerWidth<760?5:2):innerWidth>=1100?Math.max(6,Math.ceil((innerHeight-410)/50)):innerWidth>=1000?4:innerWidth<760?9:2;
 const shownMatches=matches.slice(0,inlineLimit);
 const activeIndex=matches.indexOf(selectedMethodName);
 if(activeIndex>=shownMatches.length)shownMatches[shownMatches.length-1]=matches[activeIndex];
 if(browseAllButton){
  browseAllButton.hidden=!matches.length;
  browseAllButton.textContent=`Browse all · ${matches.length}`;
  browseAllButton.setAttribute('aria-label',`Browse all ${matches.length} methods`);
 }
   if(!matches.length){const p=document.createElement('p');p.className='selected-empty';p.textContent=query?'No matching methods.':'No methods to show yet.';list.append(p);return}
  if(['c','elixir','go'].includes(state.language) && !languageOperations){
   const language=state.language;
   void warmLanguageOperations().then(operations=>{if(operations && state.language===language && matches.length)renderSelectedMethods({localOnly})});
  }
   if(!localOnly && (state.language==='ruby'||state.language==='python') && matches.length) hydrateSelectedMethodDescriptions();
  for(const name of shownMatches){
  const button=document.createElement('button');button.type='button';button.className='selected-method';button.dataset.method=name;
  const label=document.createElement('span');label.className='selected-method-name';label.textContent=name;label.title=name;button.append(label);
  const doc=documentationFor(name,selectedType);
  const info=methodInfo?.(state.language,selectedType,name,doc,selectedOwners[name]) || localMethodInfo(state.language,selectedType,name,doc,selectedOwners[name]);
  const hint=state.language==='ruby' && selectedType==='Hash' && !methodInfo && Object.hasOwn(starterHashHints,name) ? starterHashHints[name] : '';
  const fullSummary=hint||info.description||info.signature||'';
  const summary=fullSummary;
  const desc=document.createElement('small');desc.className='selected-method-description';desc.textContent=summary;if(fullSummary)desc.title=fullSummary;button.append(desc);
  const active=name===selectedMethodName;button.classList.toggle('is-active',active);button.setAttribute('aria-pressed',String(active));button.tabIndex=active?0:-1;button.onclick=()=>{clearMethodPreview();showMethodDetail(name,doc)};
  // Hovering the table is a preview, not an insert. It updates the same reader
  // as the autocomplete highlight, so mouse and arrow exploration stay in
  // sync. Touch waits for the tap, and narrow layouts keep the list visible.
  button.onpointerenter=event=>{
   if(event.pointerType==='touch'||innerWidth<760)return;
   if(methodHoverPoint&&Math.hypot(event.clientX-methodHoverPoint.x,event.clientY-methodHoverPoint.y)<3)return;
   methodHoverPoint={x:event.clientX,y:event.clientY};
   previewMethodRow(button,true);
  };
  button.onpointerdown=()=>{methodHoverPoint=null};
  button.onfocus=()=>{if(innerWidth>=760&&button.matches(':focus-visible'))previewMethodRow(button)};
  button.onkeydown=event=>{
   if(!['ArrowDown','ArrowUp','ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
   const buttons=[...list.querySelectorAll('button.selected-method')];
   if(!buttons.length)return;
   if(event.key==='ArrowLeft'||event.key==='ArrowRight')return;
   event.preventDefault();
   const i=buttons.indexOf(button);
   const step=event.key==='ArrowDown'?1:event.key==='ArrowUp'?-1:0;
   const next=event.key==='Home'?0:event.key==='End'?buttons.length-1:(i+step+buttons.length)%buttons.length;
   previewMethodRow(buttons[next]);
   buttons[next]?.focus({preventScroll:true});
  };list.append(button)
 }
 const first=list.querySelector('button.selected-method');
 if(first&&!list.querySelector('button.selected-method[tabindex="0"]'))first.tabIndex=0;
 if(browseAllButton)browseAllButton.dataset.count=String(matches.length);
 if(selectedMethodName){
  const completionOpen=document.querySelector('.code-completions')?.hidden===false;
  setTimeout(()=>keepMethodRowVisible(list.querySelector('.selected-method.is-active'),completionOpen),0);
 }
}
let methodModalPromise=null;
function methodModalContext(){
 return {
  get methodModal(){return methodModal},set methodModal(value){methodModal=value},
  get selectedItems(){return selectedItems},
  get selectedType(){return selectedType},
  get selectedReceiver(){return selectedReceiver},
  get selectedOwners(){return selectedOwners},
  get selectedMethodName(){return selectedMethodName},set selectedMethodName(value){selectedMethodName=value},
  get state(){return state},
  loadAnalysis,loadMethodInfo,visibleMethod,documentationFor,localMethodInfo,previewFor,receiverForMethod,createMethodPreviewNode,methodGuide,officialGuide,pythonDocs,pythonDescription,documentationUrl,openDocReader,renderSelectedMethods,shortMethodSummary
 };
}
async function openMethodExplorerModal(trigger=null){
 try{
  const module=methodModalPromise??=import('./lazy-app-method-modal.js').catch(error=>{methodModalPromise=null;throw error});
  const {openMethodExplorerModal:open}=await module;
  return await open(methodModalContext(),trigger);
 }catch{}
}
async function openDocsForCurrent() {
  const name=selectedMethodName || (selectedItems||[])[0] || '';
  let methodInfo=null;
  if(name){try{methodInfo=await loadMethodInfo()}catch{}}
  const doc=name?documentationFor(name,selectedType):null;
  const info=name?(methodInfo?.(state.language,selectedType,name,doc,selectedOwners[name]) || localMethodInfo(state.language,selectedType,name,doc,selectedOwners[name])):null;
  const url=name?documentationUrl(state.language,selectedType,name,selectedOwners[name]||doc?.name?.split('#')[0]):'';
  const languageLabel=state.language==='cpp'?'C++':state.language==='csharp'?'C#':state.language==='javascript'?'JavaScript':(state.language||'Language')[0].toUpperCase()+(state.language||'language').slice(1);
  openDocReader({title:name?doc?.name||(selectedType?`${selectedType}#${name}`:name):`${languageLabel} documentation`,subtitle:[languageLabel,selectedType].filter(Boolean).join(' · '),url,signature:info?.signature||'',summary:info?.description||'',example:info?.example||'',source:info?.source||'Official documentation'});
  return true;
}
document.addEventListener('codefield:open-docs', openDocsForCurrent);
function pythonDescription(value){
 const text=String(value||'').trim();
 if(!text)return '';
 const lines=text.split(/\n+/).map(line=>line.trim()).filter(Boolean);
 const first=lines[0]||'';
 if(lines.length>1 && /(?:->|\u2192)/.test(first) && /^[\w.]+\s*\(/.test(first)) return lines.slice(1).join(' ');
 return text.replace(/\s*\n\s*/g,' ');
}
async function hydrateSelectedMethodDescriptions(){
 const type=selectedType,language=state.language,id=selectionId;
 if(language!=='ruby'&&language!=='python')return;
 let descriptions=null;
 try{
  if(language==='ruby'){
   const {loadRubyOfficialIndex}=await import('./official-guide.js');
   descriptions=await loadRubyOfficialIndex();
  }else{
   const {pythonDocs}=await import('./python-catalog.js');
   descriptions=await pythonDocs(type);
  }
 }catch{return}
 if(id!==selectionId||language!==state.language||type!==selectedType)return;
 if(language==='ruby'&&descriptions&&selectedItems){
  const owners=type==='String'?['String','Enumerable']:[type], official=[];
  for(const owner of owners)for(const key of Object.keys(descriptions)){
   if(!key.startsWith(owner+'#'))continue;
   const name=key.slice(owner.length+1);
   if(/^[A-Za-z_]\w*[!?=]?$/.test(name)){official.push(name);selectedOwners[name]??=owner}
  }
  if(official.some(name=>!selectedItems.includes(name))){
   selectedItems=[...new Set([...selectedItems,...official])];
   const message=$('#selected-message'), visible=selectedItems.filter(visibleMethod).length;
   if(message)message.textContent=`${selectedIsInferred?'Inferred · ':''}${selectedReceiver?selectedReceiver+' · ':''}${type} · ${visible} methods`;
   renderSelectedMethods();
   methodModal?.refresh?.();
  }
 }
 for(const button of $('#selected-methods').querySelectorAll('.selected-method')){
  const name=button.dataset.method;
  let description=descriptions?.[name];
  if(!description&&language==='ruby'){
   const doc=documentationFor(name,type);
   const owner=selectedOwners[name]||doc?.name?.split('#')[0]||type;
   for(const key of [owner+'#'+name,type+'#'+name,'Enumerable#'+name,'Object#'+name,'Kernel#'+name]){
    if(descriptions?.[key]?.description){description=descriptions[key].description;break}
   }
  }
  if(!description)continue;
  const small=button.querySelector('.selected-method-description');
  if(!small)continue;
  const current=small.textContent.trim();
  if(current&&!isGenericMethodSummary(current))continue;
  const official=language==='python'?pythonDescription(description):String(description).split('\n')[0];
  small.textContent=official;
  if(official)small.title=official;
 }
}
function placeParentPath(open){
 const path=$('#parent-path');
 if(!path)return;
 const inReader=path.parentElement?.classList?.contains('method-reader');
 // On a phone the reading pane owns the rail, so keep the expression path
 // with the method. On wider layouts it belongs above the list, even while
 // a method is open.
 if(open && innerWidth<=759 && !inReader)methodReaderBody?.before(path);
 else if((!open || innerWidth>759) && inReader)$('#method-pane-methods .learning-panel')?.prepend(path);
}
function setMethodReaderOpen(open){
 // Accepting a completion must not be undone by a stale inference or a
 // completion request that was already in flight. Keep the accepted reader
 // open for a short hand-off window; the learner's Back click still works
 // after it, and any later edit is free to close it normally.
 if(!open && acceptedHold && performance.now()<acceptedHold.until)return;
 if(!open){
  clearMethodPreview();
  methodHoverPoint=null;
  for(const old of document.querySelectorAll('#selected-methods .completion-loop')){old.stopLoop?.();old.remove();}
 }
 const reader=methodReaderBody?.closest('.method-reader');
 if(reader){
  reader.hidden=!open;
  const rail=$('#method-rail');
  rail?.classList.toggle('is-reading',open);
  placeParentPath(open);
 }
 // The list is longer while browsing and shorter while the reader shares the
 // card. Re-render so the open state gets the rows that fit without a scrollbar.
 if($('#selected-methods')?.childElementCount)renderSelectedMethods();
}
window.addEventListener('resize',()=>{
 const reader=methodReaderBody?.closest('.method-reader');
 if(reader)placeParentPath(!reader.hidden);
});
// The release probe needs to close the keyboard-owned card without moving
// focus or closing the completion popup. The hook exists only on the probe URL.
if(new URLSearchParams(location.search).has('release-probe')){
 window.__codefieldReleaseProbe={
  closeCard(){setMethodReaderOpen(false)},
  isCardOpen(){return methodReaderIsOpen()}
 };
}
// A method row opens a preview on hover. Close that preview when the pointer
// leaves the explorer, but leave the card alone when the learner clicked or
// used the keyboard to open it.
document.addEventListener('pointermove',event=>{
 if(!methodCard.pointer)return;
 const target=event.target;
 const inside=target instanceof Element&&target.closest('#method-rail, .code-completions');
 clearTimeout(methodCard.timer);
 if(inside)return;
 methodCard.timer=window.setTimeout(()=>{
  if(methodCard.pointer)setMethodReaderOpen(false);
 },350);
},{passive:true});
// Moving into another window does not always send a final document pointermove.
document.documentElement.addEventListener('pointerleave',()=>{
 if(methodCard.pointer)setMethodReaderOpen(false);
});
async function showMethodDetail(name,doc,scroll=true,methodType=selectedType){
 warmMethodGuides();
 await loadAnalysis();
 await ensureMethodGuides().catch(()=>{});
 try{await mountMethodReaderOnce()}catch{}
 const revision=++methodDetailRevision;
 const skipScroll=suppressMethodScroll;
 const language=state.language;
 const owner=selectedOwners[name];
 const receiver=selectedReceiver;
 selectedMethodName=name;
 let methodInfo=null;
 try{methodInfo=await loadMethodInfo()}catch{}
 if(!doc && ['c','elixir','go'].includes(language)){
  try{const operations=await warmLanguageOperations();if(operations)doc=operationDocumentation(name,methodType,operations)}catch{}
 }
 if(revision!==methodDetailRevision || language!==state.language || selectedMethodName!==name)return;
 revealRailPane('methods');
 const detail=$('#selected-detail');detail.replaceChildren();detail.hidden=false;
 // Quick-reference entries open here too; make sure the compact selected-value
 // block is visible even when no editor selection has happened yet.
 $('#selected-panel').hidden=false;
 if(!$('#selected-expression').textContent.trim()){$('#selected-expression').textContent=methodType?`${methodType}#${name}`:name;$('#selected-message').textContent='Quick reference';}
 if(selectedItems?.includes(name) && ![...$('#selected-methods').children].some(row=>row.dataset.method===name))renderSelectedMethods();
 const methodButtons=[...$('#selected-methods').querySelectorAll('button')];
 for(const button of methodButtons){const active=button.dataset.method===name;button.classList.toggle('is-active',active);button.setAttribute('aria-pressed',String(active));button.tabIndex=active?0:-1}
 const activeButton=methodButtons.find(button=>button.dataset.method===name);
 if(!methodButtons.some(button=>button.tabIndex===0)){const first=methodButtons[0];if(first)first.tabIndex=0}
 if(scroll)setMethodReaderOpen(true);
 if(scroll && methodDock)methodDock.show('methods');
 if(scroll && methodReaderBody){
  // The method list stays put above; the reading window starts at the top of
  // the selected method instead of scrolling the whole page. Reset before the
  // example/snippets load so a late async completion cannot pull a reader who
  // already scrolled back to the top.
  methodReaderBody.scrollTop=0;
 }
 // The reader changes the dock height. Wait for that layout before keeping
 // the clicked or highlighted row inside the pane; scrolling the pane avoids
 // moving the whole page away from the editor.
 if(!skipScroll){
  const completionOpen=document.querySelector('.code-completions')?.hidden===false;
  setTimeout(()=>keepMethodRowVisible(activeButton,completionOpen),0);
 }
 const methodReceiver=receiverForMethod(receiver,name);
 const info=methodInfo?.(language,methodType,name,doc,owner) || localMethodInfo(language,methodType,name,doc,owner);
 const methods=(selectedItems||[]).filter(visibleMethod).sort((a,b)=>a.localeCompare(b));
 const index=methods.indexOf(name);
 if(methodReaderPrev){methodReaderPrev.disabled=index<=0;methodReaderPrev.onclick=index>0?()=>showMethodDetail(methods[index-1],documentationFor(methods[index-1],selectedType)):null}
 if(methodReaderNext){methodReaderNext.disabled=index<0||index>=methods.length-1;methodReaderNext.onclick=index>=0&&index<methods.length-1?()=>showMethodDetail(methods[index+1],documentationFor(methods[index+1],selectedType)):null}
 const docsTitle=doc?.name||(methodType?`${methodType}#${name}`:name);
 // Keep the selected method visible in the typed path even while the source
 // still ends in the prefix (`word.ch`). The chip is the next transform, not
 // just a label: clicking it inspects the complete chain.
 const pathParts=(methodReceiver||'').split('.').filter(Boolean);
 if(pathParts.length){
  const resultType=inferContext(editor.getValue(),editor.getCaret(),language,pathParts[0],[...pathParts.slice(1),name])?.type||'';
  const booleanReturn=BOOLEAN_METHODS.has(name)||/\b(?:true|false|boolean)\b/i.test([info.returns,info.signature,doc?.signature].filter(Boolean).join(' '));
  const chipType=booleanReturn?'Boolean':resultType;
  const chipText=name+(chipType?' · '+chipType:'');
  for(const target of [$('#parent-path'),$('#code-map-path')]){
   if(!target)continue;
   const last=target.querySelector('button:last-of-type');
   if(last?.dataset.method===name || last?.textContent?.split(' · ')[0]===name){
    if(chipType&&last){last.textContent=chipText;last.dataset.type=chipType;}
    continue;
   }
   target.querySelectorAll('button[data-method]').forEach(button=>button.remove());
   const chip=document.createElement('button');chip.type='button';chip.className='map-chip';chip.dataset.method=name;chip.dataset.type=chipType;chip.textContent=chipText;chip.title='Inspect '+methodReceiver+'.'+name;
   chip.onclick=()=>inspectSelection(methodReceiver+'.'+name);target.append(chip);
  }
 }
 if(methodReaderTitle)methodReaderTitle.textContent=docsTitle;
 if(methodReaderMeta)methodReaderMeta.textContent=[methodType,info.returns?`returns ${info.returns}`:''].filter(Boolean).join(' · ');
 if(methodReaderEmpty)methodReaderEmpty.hidden=true;
 const signature=document.createElement('code');signature.className='method-signature';signature.textContent=info.signature||'';signature.hidden=!signature.textContent;
 const kicker=document.createElement('span');kicker.className='method-kicker';kicker.textContent='METHOD';
 const {result:previewResult,loop:previewLoop,badge:previewBadge}=previewFor(name,methodReceiver,language);
 detail.dataset.previewKey=previewKey(previewResult,previewLoop);
 syncCompletionRowTransform(name,previewBadge);
 // The transform is the point of the card. Put it directly under the method
 // kicker, before the signature and example, so it stays visible in the
 // compact 60/40 split while the learner compares methods.
 detail.append(kicker);
 if(!methodInfo){const note=document.createElement('p');note.className='method-transform-note';note.textContent='Detailed method notes could not load. Showing the local reference.';detail.append(note);}
 detail.append(createMethodPreviewNode(previewResult,previewLoop,name));
 detail.append(signature);
 const text=document.createElement('p');text.className='method-description';text.textContent=info.description||'';text.hidden=!text.textContent;
 detail.append(text);
 const selectedLanguage=language,selectedOwner=owner,selectedReceiverType=methodType;
 officialGuide(selectedLanguage,selectedReceiverType,name,selectedOwner).then(reference=>{
  if(!reference || !signature.isConnected || state.language!==selectedLanguage || selectedMethodName!==name)return;
  if(reference.signature){signature.textContent=reference.signature;signature.hidden=false;}
  if(reference.description){text.textContent=reference.description;text.hidden=false;}
  if(methodReaderMeta){
   const result=reference.signature?.includes('→')?reference.signature.split('→').at(-1).trim():'';
   methodReaderMeta.textContent=[selectedReceiverType,result?`returns ${result}`:reference.owner].filter(Boolean).join(' · ');
  }
 });
 if(selectedLanguage==='python')pythonDocs(selectedReceiverType).then(docs=>{
  if(text.isConnected && state.language===selectedLanguage && selectedMethodName===name && docs[name]){
   text.textContent=pythonDescription(docs[name]);text.hidden=false;
  }
 }).catch(()=>{});
 let snippets=null;try{snippets=await loadSnippets()}catch{}
 const exampleText=snippets?snippets.methodExample(language,methodType,name,info,methodGuide(language,name,doc)):'';
 if(methodDock?.setRecord && buildMethodDockRecord){
  const topicUrl=info?.validation?.primaryUrl||info?.url||'';
  methodDock.setRecord(buildMethodDockRecord({
   name, methodType, methodReceiver, info, doc, example:exampleText, owner,
   topic:{title:docsTitle,url:topicUrl}
  }));
 }
 if(exampleText){const example=document.createElement('pre');example.className='method-example';example.setAttribute('aria-label','Example for '+name);example.textContent=exampleText;detail.append(example)}
 const actions=document.createElement('div');actions.className='method-reader-actions';
 if(doc){const use=document.createElement('button');use.className='text-button method-use';use.type='button';use.textContent='Use example';use.onclick=()=>{editor.setValue(doc.insert);state.code[state.language]=doc.insert;save();editor.focus()};actions.append(use)}
 const docsUrl=documentationUrl(language,methodType,name,owner||doc?.name?.split('#')[0]);
 if(docsUrl){const docs=document.createElement('button');docs.type='button';docs.className='method-docs-link';docs.textContent='Read here';docs.onclick=()=>openDocReader({title:docsTitle,subtitle:[selectedLanguage,selectedReceiverType].filter(Boolean).join(' · '),url:docsUrl,signature:info.signature||'',summary:info.description||'',example:exampleText,source:info.source||'Official documentation'});actions.append(docs)}
 const guideLink=document.createElement('a');guideLink.href='./language-reference.html?language='+language+'&doc=codefield%3A%2F%2Fmethods&method='+encodeURIComponent(name);guideLink.target='_blank';guideLink.rel='noopener';guideLink.textContent='All methods ↗';actions.append(guideLink);
 detail.append(actions);
}
function status(text){$('#output-status').textContent='/ '+text}
function emitRunState(state, detail={}){
 const trigger=detail.source==='auto'?'auto':'manual';
 try{
  if(state==='start'){
   const ownerId=runOwner.begin({trigger,revision:journalRevision()});
   if(ownerId===null){runOwnerIds[trigger]=null;journalIds[trigger]=null;return false}
   runOwnerIds[trigger]=ownerId;
   journalIds[trigger]=runJournal.begin({surface:'playground',revision:journalRevision(),language:String(detail.language||''),trigger});
  }else if(state==='settle'||state==='error'){
   const ownerId=runOwnerIds[trigger];
   if(ownerId!==null&&ownerId!==undefined){try{runOwner.settle(ownerId)}catch{}}
   runOwnerIds[trigger]=null;
   const id=journalIds[trigger];
   if(id){
    const outputEl=trigger==='auto'?$('#live-preview-output'):$('#output');
    runJournal.settle(id,{status:state,output:String(outputEl?.textContent??''),revisionNow:journalRevision()});
    journalIds[trigger]=null;
   }
  }
 }catch{}
 try{document.dispatchEvent(new CustomEvent('codefield:run-state',{detail:{state,...detail}}))}catch{}
 return true;
}
function dropOwnedRun(trigger,status='cancelled'){
 const ownerId=runOwnerIds[trigger];
 if(ownerId!==null&&ownerId!==undefined){try{runOwner.cancel(ownerId,status)}catch{}}
 runOwnerIds[trigger]=null;
 const id=journalIds[trigger];
 if(id){try{runJournal.release(id,{status,revisionNow:journalRevision()})}catch{}}
 journalIds[trigger]=null;
}
function runStillApplies(trigger){
 const ownerId=runOwnerIds[trigger];
 if(ownerId===null||ownerId===undefined)return true;
 try{
  if(runOwner.shouldApply(ownerId,{revisionNow:journalRevision()}))return true;
 }catch{return true}
 dropOwnedRun(trigger,'superseded');
 return false;
}
function emitRunComplete(result, detail={}){
 const payload={ok:Boolean(result?.ok),output:String(result?.output||''),value:result?.value??null,error:String(result?.error||''),...detail};
 if(Number.isFinite(payload.startedAt))payload.durationMs=Math.max(0,Math.round(performance.now()-payload.startedAt));
 delete payload.startedAt;
 try{document.dispatchEvent(new CustomEvent('codefield:run-complete',{detail:payload}))}catch{}
}
function observationsFromTrace(trace){
 const steps=Array.isArray(trace?.steps)?trace.steps:[];
 for(let index=steps.length-1;index>=0;index--){
  const vars=steps[index]?.snapshot?.vars;
  if(Array.isArray(vars)&&vars.length)return vars.filter(item=>item&&typeof item.name==='string'&&item.display!==undefined).map(item=>({name:item.name,value:String(item.display)}));
 }
 return [];
}
function valueFromTrace(trace){
 const steps=Array.isArray(trace?.steps)?trace.steps:[];
 for(let index=steps.length-1;index>=0;index--){
  const result=steps[index]?.result;
  if(result&&typeof result==='object'&&typeof result.display==='string')return result.display;
  if(typeof result==='string'||typeof result==='number')return String(result);
 }
 return '';
}
function goToErrorLine(line){
  if(!editor || !Number.isInteger(line))return;
  editor.revealLine?.(line);
  editor.focus?.();
}
function clearLiveRubyError(){
  const host=$('#live-preview-diagnostic');
  host.hidden=true;
  host.replaceChildren();
  host.closest('.live-output-wrap').classList.remove('has-error','no-output');
  previewPanel.classList.remove('has-error');
  $('#live-preview-output').hidden=false;
}
async function showLiveFailure(result,code,{reveal=true}={}){
  if(code!==editor?.getValue())return;
  let compact;
  try{compact=await loadCompactError();}catch{return;}
  if(code!==editor?.getValue())return;
  const {diagnostic,errorCard}=compact;
  const data=diagnostic(result,state.language,code);
  const host=$('#live-preview-diagnostic'),wrap=host.closest('.live-output-wrap');
  const output=$('#live-preview-output');
  delete output.dataset.verification;
  output.removeAttribute('aria-label');
  output.hidden=!result.output;
  output.textContent=result.output||'';
  host.replaceChildren(errorCard(data,goToErrorLine));
  wrap.insertBefore(host,output);
  host.hidden=false;
  wrap.classList.add('has-error');
  previewPanel.classList.add('has-error');
  $('#live-preview-status').textContent=data.line?'Error · Line '+data.line:'Error';
  const failedLines=errorLinesFor(result);
  if(failedLines.length){
    if(editor.showErrorLines)editor.showErrorLines(failedLines);
    else editor.showErrorLine?.(failedLines[0]);
  }else if(data.line)editor.showErrorLine?.(data.line);
  if(reveal)playgroundStage?.showAuto?.();
  wrap.scrollTop=0;
}
function markRunError(result,code){
  if(!editor || code!==editor.getValue())return;
  if(result?.rubyError?.line){editor.showErrorLine?.(result.rubyError.line);return;}
  if(result?.ok){editor.clearErrorLine?.();return;}
  const markIssue=()=>{
    if(!editor || code!==editor.getValue())return;
    const issue=(result.diagnostics||[]).find(item=>item?.severity==='error'&&Number.isInteger(item.line))
      || (result.official?.issues||[]).find(item=>item?.severity==='error'&&Number.isInteger(item.line));
    if(issue?.line)editor.showErrorLine?.(issue.line);
  };
  const mark=baseline=>{
    if(!editor || code!==editor.getValue())return;
    const lines=errorLinesFor(result,baseline);
    if(lines.length){
      if(editor.showErrorLines)editor.showErrorLines(lines);
      else editor.showErrorLine?.(lines[0]);
      return;
    }
    if(baseline?.line){editor.showErrorLine?.(baseline.line);return;}
    markIssue();
  };
  void loadCompilerBaseline().catch(()=>null).then(compiler=>{
    if(!editor || code!==editor.getValue())return;
    const baseline=compiler?.compilerBaseline?compiler.compilerBaseline(result,result.language||state.language):null;
    mark(baseline);
  });
}
// The Playground owns the page's bundled editor module. Exposing its factory
// lets tooling and the Brain open editors in the same registry the page uses.
window.codefieldEditors = {createEditor, activeEditor: findActiveEditor};

function uniqueTextParts(values){const seen=new Set();return values.filter(value=>{if(!value||seen.has(value))return false;seen.add(value);return true})}
function showLastRunInLive(code,result){
  if(code!==editor?.getValue())return;
  clearLiveRubyError();
  if(!result.ok){showLiveFailure(result,code,{reveal:false});return;}
  const shown=result.value && result.value!=='undefined'?result.value:'';
  $('#live-preview-output').textContent=uniqueTextParts([result.output,result.stderr,shown?'⇒ '+shown:'']).join('\n') || 'Program finished without output.';
  $('#live-preview-status').textContent='Last run';
}
function appendEntry(code,result,announce=true){
  // A history card belongs to the saved run, not whichever code is currently
  // in the editor. Open that run before revealing a line or starting strict
  // review, otherwise an old entry can inspect a newer program.
  const activateSaved=()=>{
    if(!editor || code===editor.getValue())return;
    editor.setValue(code);state.code[state.language]=code;save();
  };
  const goToSavedLine=line=>{activateSaved();goToErrorLine(line)};
  const div=document.createElement('article');div.className='history-entry';
  const command=document.createElement('pre');command.className='history-code';command.textContent=code;
  const submitted=document.createElement('details'),caption=document.createElement('summary');
  caption.textContent='View submitted code';submitted.append(caption,command);
  const shown=result.value && result.value!=='undefined'?result.value:'';
  const resultLanguage=result.language||state.language;
  const summary=shown?'⇒ '+shown:result.output||'';
  if(!result.ok){
    void loadCompactError().then(({diagnostic,errorCard})=>{
      const failure=diagnostic(result,resultLanguage,code);
      if(!failure)return;
      div.prepend(errorCard(failure,goToSavedLine));
      div.dataset.resultSummary=failure.message || summary;
    }).catch(()=>{});
  }
  const output=document.createElement('pre');
  output.className=result.ok?'history-result':'history-output';
  output.textContent=uniqueTextParts([result.output,result.ok&&result.stderr,result.ok&&shown?'⇒ '+shown:'']).join('\n');
  if(result.ok&&!output.textContent)output.textContent='Program finished without output.';
  const buildStatus=buildStatusNode(result);
  if(buildStatus)div.append(buildStatus);
  if(output.textContent)div.append(output);
  if(result.ok && shown && result.type && result.type!=='undefined'){const type=document.createElement('button');type.type='button';type.className='type-chip';type.textContent=result.type+' · inspect methods';type.onclick=()=>{inspect(result);revealRailPane('methods');methodDock?.show('inspect')};div.append(type)}
  div.append(submitted);
  div.dataset.resultSummary=summary;
  if(announce){
    markRunError(result,code);
    showLastRunInLive(code,result);
    cheerRun(runButton,{ok:result.ok});
  }
  const atEnd = followOutput;
  if(announce)setOutputRunState({busy:false,stale:false});
  outputView.append(div);
  while(outputView.childElementCount>50)outputView.firstElementChild.remove();
  displayHistory();
  if (atEnd) {
    // A diagnostic card or a compiler message is taller than the compact output
    // pane. Land on its heading, not its stack trace, so the first error is
    // visible before the rest of the output.
    const top = !result.ok ? Math.max(0, div.offsetTop - outputView.offsetTop - 2) : outputView.scrollHeight;
    outputView.scrollTop = top;
    requestAnimationFrame(() => { if (followOutput) outputView.scrollTop = !result.ok ? top : outputView.scrollHeight; });
  } else latestButton.hidden = false;
  if(announce){
    // The Brain card belongs beside the run, never inside the program's output:
    // outputView is the log itself and its text is what the learner reads.
    const brainState={kind:result.ok?'success':'error',code,language:state.language,output:result,title:result.ok?'Latest playground run completed':'Latest playground run failed',host:outputView.closest('.output-panel') || outputView.parentElement};
    if(result.ok)publishBrainState({...brainState,compilerFailure:false});
    else void loadCompilerBaseline().then(({compilerBaseline})=>compilerBaseline(result,resultLanguage)).catch(()=>null).then(failure=>publishBrainState({...brainState,compilerFailure:Boolean(failure)}));
    announceRun(completionAnnouncement({surface:'playground',ok:result.ok,error:result.error||result.stderr}));
  }
}
function inspect(result){currentMethods=result.methods||[];$('#inspection').hidden=false;$('#inspect-type').textContent=result.type;$('#inspect-value').textContent=result.value;renderMethods();}
function renderMethods(){const query=$('#method-search').value.toLowerCase();const methods=currentMethods.filter(m=>m.toLowerCase().includes(query));const list=$('#methods');list.replaceChildren();for(const name of methods){const button=document.createElement('button');button.type='button';button.className='method-pill';button.textContent=name;button.onclick=()=>inspectSelection(name);list.append(button)}if(!methods.length)list.textContent='No matching methods.'}
let referenceRevision=0;
function showReference(){
 const revision=++referenceRevision,language=state.language,list=$('#reference-list');
 const render=()=>{
  if(revision!==referenceRevision || language!==state.language)return;
  const query=$('#search').value.trim().toLowerCase();
  const docs=loadedDocs(language).filter(item=>`${item.name} ${item.description}`.toLowerCase().includes(query));
  list.replaceChildren();
  if(!docs.length){const p=document.createElement('p');p.className='empty';p.textContent='No matches. Try another search.';list.append(p);return}
  for(const doc of docs){const article=document.createElement('article');article.className='reference-card';const title=document.createElement('button');title.className='selected-method';title.type='button';title.textContent=doc.name;title.onclick=()=>{const parts=doc.name.split(/[.#]/);selectedType=parts.length>1?parts[0]:'';showMethodDetail(parts.at(-1).replace(/\(\)$/,''),doc)};article.append(title);list.append(article)}
 };
 if(docsReady(language)){render();return}
 if(!list.childElementCount){const p=document.createElement('p');p.className='empty';p.textContent='Loading reference…';list.append(p)}
 void loadDocs(language).then(render).catch(()=>{
  if(revision!==referenceRevision || language!==state.language)return;
  list.replaceChildren();
  const p=document.createElement('p');p.className='empty';p.textContent='Reference could not load.';list.append(p);
 });
}
function startQueuedRun(){
 if(!queuedRun)return;
 const queued=queuedRun;queuedRun=null;pending=false;
 if(queued.language!==state.language){setRunBusy(false);return}
 startRun(queued.code,queued.language);
  // A run clicked while the worker is still loading is queued. When it starts,
  // open the Run output just as a ready-session Run does; otherwise the first
  // run of a visit finishes behind the Auto-run tab.
  revealRailPane('run');
  playgroundStage?.showOutput?.({reveal:false});
}
function workerUrlFor(language,attempt=0){
 const base=(language==='ruby'?'./ruby-worker.js':language==='python'?'./python-worker.js':'./javascript-worker.js')+'?v=20261217-run04';
 return attempt>0?runtimeAssetUrl(base,attempt):base;
}
function retryLastRuntimeOnReconnect(){
 const last=lastFailedRuntime;
 if(!last || state.language!==last.runtime)return;
 const source=editor?.getValue?.() ?? state.code[state.language] ?? '';
 if(!String(source).trim())return;
 lastFailedRuntime=null;
 runtimeRetryAttempt=1;
 queuedRun={code:source,language:last.runtime};
 pending=true;
 setRunBusy(true,'Starting…');
 ensureWorker(1);
}
function handleRuntimeStartupFailure(error){
 const failure=classifyRuntimeFailure(error);
 const url=workerUrlFor(state.language,runtimeRetryAttempt);
 runtimeRecovery.recordFailure({runtime:state.language,url,error});
 const pendingRun=activeRun||queuedRun;
 lastFailedRuntime={runtime:state.language,url,code:pendingRun?.code||editor?.getValue?.()||state.code[state.language]||''};
 const offline=failure.kind==='offline' && typeof navigator!=='undefined' && navigator.onLine===false;
 if(failure.retryable && !offline && runtimeRetryAttempt<1){
  runtimeRetryAttempt+=1;
  stop();
  if(pendingRun){queuedRun={code:pendingRun.code,language:pendingRun.language};pending=true;setRunBusy(true,'Starting…');}
  status('STARTING');
  $('#execution-note').textContent=failure.message+' Retrying with a fresh copy…';
  ensureWorker(runtimeRetryAttempt);
  return;
 }
 void failRuntimeStartup(failure.message+' Run again to retry. Your draft is saved.');
}
addEventListener('online',()=>{runtimeRecovery.markOnline();retryLastRuntimeOnReconnect();});
async function failRuntimeStartup(noteText=null){
 const pendingRun=activeRun||queuedRun;
 if(!lastFailedRuntime)lastFailedRuntime={runtime:state.language,url:workerUrlFor(state.language,runtimeRetryAttempt),code:pendingRun?.code||editor?.getValue?.()||state.code[state.language]||''};
 clearLiveRubyError();editor?.clearErrorLine?.();
 const message=noteText||'Runtime unavailable. Run again to retry, or use the language menu to switch. Your draft is saved.';
 // Settle the active run as an error before stop() clears owners and journals.
 if(pendingRun)emitRunState('error',{language:pendingRun.language,source:'manual'});
 stop();status('ERROR');renderPlaygroundStatus(typeof navigator!=='undefined'&&navigator.onLine===false?'offline':'failed',{cause:message});
 playgroundStage?.fail?.('Could not load the runtime');
 if(!pendingRun)return;
 try{
  const pipeline=await loadRunPipeline();
  clearRunValues('This run has no values',pendingRun.valueEpoch??valueRunEpoch);
  const result=withRunContract(pipeline.normalizeRunResult({ok:false,error:'Could not load the runtime.'},{language:pendingRun.language||''}),{language:pendingRun.language||'',sourceText:pendingRun.code,startedAt:pendingRun.startedAt});
  appendEntry(pendingRun.code,result);state.history.push(pipeline.historyEntry({language:pendingRun.language,code:pendingRun.code,result}));state.history=state.history.slice(-50);save();
  emitRunComplete(result,{language:pendingRun.language,source:'manual',startedAt:pendingRun.startedAt});
  status('ERROR');$('#execution-note').textContent=message;
 }catch{}
}
function ensureWorker(attempt=0){
 if(worker || booting)return;
 if(runtimeBlocked()){syncRuntimeAvailabilityUI();return}
 if(['rust','c','cpp','csharp','java','crystal','go','elixir'].includes(state.language)){
  ready=true;status('READY');
  $('#execution-note').textContent=state.language==='rust'?'Rust runs as a fresh program. Codefield uses local rustc when it is installed, otherwise the public Rust Playground.':['c','cpp','go'].includes(state.language)?'Runs with a local toolchain when installed, otherwise Compiler Explorer. C++ snippets are wrapped in main().':'Run sends code to Compiler Explorer.';
  if(queuedRun)startQueuedRun();else setRunBusy(false);
  return;
 }
 booting=true;status('STARTING');$('#execution-note').textContent=state.language==='ruby'?'Loading Ruby into this browser. First load may take a moment.':state.language==='python'?'Loading Python into this browser…':'Starting JavaScript session…';
 try{worker=new Worker(workerUrlFor(state.language,attempt),{type:'module'})}catch(e){booting=false;handleRuntimeStartupFailure(e);return}
 const sessionWorker=worker;
 worker.onmessage=async event=>{
  if(worker!==sessionWorker)return;
  const message=event.data;
  if(message.type==='completion'){
   const resolve=completionRequests.get(message.id);completionRequests.delete(message.id);
   if(resolve)resolve({methods:message.methods,owners:message.owners||{},receiverType:message.receiverType});
   return;
  }
  if(message.type==='ready'){
   clearTimeout(timer);booting=false;ready=true;runtimeRetryAttempt=0;lastFailedRuntime=null;runtimeRecovery.clear(state.language);status('READY');
   $('#execution-note').textContent=state.language==='ruby'?'Ruby runs in your browser. State lasts until reset or reload.':state.language==='python'?'Python runs in your browser. State lasts until reset or reload.':'JavaScript runs in your browser. Use var or globalThis for names you want to reuse.';
   if(queuedRun)startQueuedRun();else{setRunBusy(false);queueInference(editor.getValue(),editor.getCaret())}
   return;
  }
  if(message.type==='result'){
   const run=activeRun;
   if(!run || !runGuard.is(run.id) || message.id!==run.id)return;
   const id=run.id,code=run.code,language=run.language;
   const pipeline=await loadRunPipeline();
   if(!runGuard.is(id) || message.id!==id)return;
   if(!finishRun(id))return;
   if(!runStillApplies('manual')){markRunStale();return}
   const result=withRunContract(pipeline.normalizeRunResult(message.result,{language}),{language,sourceText:code,startedAt:run.startedAt,finishedAt:performance.now(),status:message.result?.timedOut?'timeout':message.result?.stopped?'stopped':''});
   if(code===editor.getValue())showRunValues(result,run.valueEpoch);
   delete result.observations;delete result.observationsLimited;
   appendEntry(code,result);state.history.push(pipeline.historyEntry({language,code,result}));state.history=state.history.slice(-50);save();
   if(result.ok && result.value && result.value!=='undefined' && result.type && result.type!=='undefined')inspect(result);
   status(result.ok?'READY':'ERROR');
   if(playgroundStage?.isRunning())playgroundStage.settle(result.ok?'done':'fail',result.ok?'Program finished':'Execution failed');
   emitRunState(result.ok?'settle':'error',{language,source:'manual'});
   emitRunComplete(result,{language,source:'manual',startedAt:run.startedAt});
   mapPlaygroundRun(code,language,result.ok);
   if(selectedItems!==null){if(selectedIsInferred)queueInference(editor.getValue(),editor.getCaret());else inspectSelection(selectedReceiver,null,null,{reveal:false})}
   return;
  }
  if(message.type==='failure'){
   const run=activeRun;
   // A failure caused by runtime startup has no run id. A failure for a run
   // must carry the matching id, so a late worker error cannot fail a newer run.
   if(message.id != null && (!run || !runGuard.is(run.id) || message.id!==run.id))return;
   if(!run){handleRuntimeStartupFailure(new Error(message.error||'Runtime failed to start.'));return}
   const id=run.id,code=run.code,language=run.language;
   const pipeline=await loadRunPipeline();
   if(!runGuard.is(id))return;
   if(!finishRun(run.id))return;
   if(!runStillApplies('manual')){markRunStale({stopRuntime:true});return}
   const result=withRunContract(pipeline.normalizeRunResult({ok:false,error:'Runtime error: '+message.error},{language}),{language,sourceText:code,startedAt:run.startedAt,finishedAt:performance.now()});
   clearRunValues('This run has no values',run.valueEpoch);
   appendEntry(code,result);state.history.push(pipeline.historyEntry({language,code,result}));state.history=state.history.slice(-50);save();
   emitRunState('error',{language,source:'manual'});
   stop();status('ERROR');renderPlaygroundStatus('failed',{cause:'Runtime error: '+message.error+' Run again to retry.'});
   if(playgroundStage?.isRunning())playgroundStage.fail('Runtime error');
   emitRunComplete(result,{language,source:'manual',startedAt:run.startedAt});
  }
 };
 worker.onerror=event=>{
  if(worker!==sessionWorker)return;
  handleRuntimeStartupFailure(new Error(event?.message||'Runtime worker failed to load.'));
 };
 timer=setTimeout(()=>{
  if(worker!==sessionWorker)return;
  void failRuntimeStartup('Runtime startup timed out. Run again to retry.');
 },RUN_LIMITS.startMs);
 if(state.language==='ruby')worker.postMessage({type:'init'});
}
async function runStreamingLocal(language,code,signal){
 if(!['go','rust'].includes(language)||typeof fetch!=='function')return null;
 let streamModule,localModule;
 try{[streamModule,localModule]=await Promise.all([import('./trace-stream.js'),import('./local-execution.js')]);}catch{return null;}
 const host=$('#output');
 const basePainter=host?streamModule.createTraceDiffPainter({host,document,now:()=>Date.now()}):null;
 let started=false;
 const painter=basePainter?{
  onEvent(event){if(event.type==='compile.finished'&&!started){started=true;host.replaceChildren();host.dataset.streaming='true';}basePainter.onEvent(event);},
  paint(event){return basePainter.paint(event);},
  stats(){return basePainter.stats();}
 }:null;
 let streamed=null;
 try{streamed=await localModule.runLocalTraceStream({language,code,signal,painter});}catch{}
 if(host)delete host.dataset.streaming;
 if(!streamed)return null;
 const compile=streamed.compile||{};
 const finished=streamed.events.find(event=>event.type==='run.finished');
 const stdout=[],stderr=[];
 for(const event of streamed.events){
  if(event.type!=='trace.diff')continue;
  const line=streamModule.formatTraceDiff(event);
  if(!line)continue;
  if(event.stream==='stderr')stderr.push(line.replace(/^! /,''));
  else stdout.push(line);
 }
 const diagnostics=(Array.isArray(compile.diagnostics)?compile.diagnostics:[]).map(item=>item?.message||String(item||'')).filter(Boolean);
 const ok=Boolean(streamed.ok&&compile.ok&&finished?.ok);
 const output=stdout.join('\n');
 const stderrText=[...stderr,...diagnostics].filter(Boolean).join('\n');
 return {
  ok,output,stderr:stderrText,
  error:ok?'':(compile.error||finished?.error||diagnostics[0]||streamed.error||'Execution failed.'),
  value:ok?'Program finished':'',
  provider:'local',tool:language==='go'?'go':'rustc',phase:compile.ok?'run':'compile',
  ...(Number.isFinite(finished?.exitCode)?{exitCode:finished.exitCode}:{}),
  ...(Number.isFinite(finished?.durationMs)?{durationMs:finished.durationMs}:{}),
  ...(Number.isFinite(compile.compileMs)?{compileMs:compile.compileMs}:{})
 };
}
async function compileProgram(language,code,signal){
 const {mapResultWithOfficial}=await import('../src/official-error.js');
 if(language==='c'){
  const {observeCIntegers,splitCObservations}=await import('./c-observations.js');
  const instrumented=observeCIntegers(code);
  const traced=instrumented!==code;
  let r=await runProgram(language,instrumented,{signal});
  // The trace helper prepends two generated lines. If compilation fails,
  // retry the learner's own source so the compiler's line numbers match the
  // editor and the frame points at the real failing line.
  if(!r.ok && traced)r=await runProgram(language,code,{signal});
  return {...r,...(traced&&r.ok?splitCObservations(r.output||''):{observations:[]})};
 }
 if(language!=='rust'){
  if(language==='go'){
   const streamed=await runStreamingLocal('go',code,signal);
   if(streamed)return {...mapResultWithOfficial(streamed,0,language),value:streamed.value ?? (streamed.ok?'Program finished':'')};
  }
  const r=await runProgram(language,code,{signal});
  // Short C++ snippets get a generated main and includes. Map any diagnostic
  // coordinates back to the snippet the learner can actually edit.
  const offset=language==='cpp'&&cppProgram(code).wrapped?4:0;
  return {...mapResultWithOfficial(r,offset,language),value:r.value ?? (r.ok?'Program finished':'')};
 }
 if(language==='rust'){
  const {runLocalProgram}=await import('./local-execution.js');
  const program=rustProgram(debugSource(language,code),$('#rust-wrap-toggle').checked);
  const offset=program.wrapped?1:0;
  const streamed=await runStreamingLocal('rust',program.code,signal);
  if(streamed)return {...mapResultWithOfficial(streamed,offset,'rust'),value:streamed.value||(streamed.ok?'Program finished':'')};
  const local=await runLocalProgram('rust',program.code,{signal});
  if(local)return {...mapResultWithOfficial(local,offset,'rust'),value:local.value||(local.ok?'Program finished':'')};
  const response=await fetch('https://play.rust-lang.org/execute',{method:'POST',headers:{'Content-Type':'application/json'},signal:signal,body:JSON.stringify({channel:'stable',mode:'debug',edition:'2021',crateType:'bin',tests:false,code:program.code,backtrace:false})});
  if(!response.ok)throw new Error(`Rust service returned HTTP ${response.status}`);
  const data=await response.json();
  return mapResultWithOfficial({ok:!!data.success,output:data.stdout||'',stderr:data.stderr||'',value:data.success?'Program finished':'',error:data.success?'':(data.stderr||'Rust service reported a failure.'),provider:'play.rust-lang.org',tool:'rustc'},offset,'rust');
 }
  const isCsharp=language==='csharp';
  const response=await fetch('https://godbolt.org/api/compiler/'+(isCsharp?'dotnet100csharpcoreclr':'g132')+'/compile',{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},signal:signal,body:JSON.stringify({source:isCsharp?code:cppProgram(code).code,options:{userArguments:isCsharp?'':'-std=c++20',compilerOptions:{executorRequest:true},filters:{execute:true},tools:[],libraries:[]},lang:isCsharp?'csharp':'c++',allowStoreCodeDebug:false})});
  if(!response.ok)throw new Error(`Compiler Explorer returned HTTP ${response.status}`);
  const data=await response.json();
  const lines=items=>(items||[]).map(item=>item.text||'').join('\n').replace(/\x1b\[[0-9;]*[A-Za-z]/g,'');
  const ok=data.code===0 && (data.buildResult?.code??0)===0;
  const errors=[lines(data.buildResult?.stderr),lines(data.stderr)].filter(Boolean).join('\n');
  return {ok,output:lines(data.stdout),stderr:errors,value:ok?'Program finished':'',error:ok?'':'Compilation or execution failed.',provider:'godbolt.org',tool:isCsharp?'dotnet':'g++'};
}
async function runCompiled(code,language,runId,valueEpoch){
 if(!runGuard.is(runId))return;
 const pipeline=runPipeline;
 if(!pipeline)return;
 let compilerBaseline=null;
 const startedAt=activeRun?.startedAt||performance.now();
 emitRunState('start',{language,source:'manual'});
 const controller=new AbortController();
 rustAbort=controller;
 const deadline=setTimeout(()=>controller.abort(),RUN_LIMITS.compileMs);
 try{
  ({compilerBaseline}=await loadCompilerBaseline());
  const raw=await compileProgram(language,code,controller.signal);
  if(!runGuard.is(runId) || rustAbort!==controller)return;
  const result=withRunContract(pipeline.normalizeRunResult(raw,{language}),{language,sourceText:code,startedAt,finishedAt:performance.now(),status:raw?.timedOut?'timeout':raw?.stopped?'stopped':''});
  if(!finishRun(runId))return;
  if(!runStillApplies('manual')){markRunStale();return}
     const compilerFailure=!result.ok && Boolean(compilerBaseline(result,language));
   showRunValues(result,valueEpoch);
  appendEntry(code,result);state.history.push(pipeline.historyEntry({language,code,result}));state.history=state.history.slice(-50);save();
  status(result.ok?'READY':'ERROR');
  if(playgroundStage?.isRunning())playgroundStage.settle(result.ok?'done':'fail',result.ok?'Program finished':'Execution failed');
  emitRunState(result.ok?'settle':'error',{language,source:'manual'});
  emitRunComplete(result,{language,source:'manual',startedAt});
  playgroundStage?.clearAtlas?.('Run atlas supports Ruby and JavaScript runs.');
  // The compiler diagnostic is the result. Reveal its pane and scroll after
  // that pane has layout, otherwise the block is technically present but off
  // screen (or hidden behind the Result tab).
  if(compilerFailure)void revealCompilerOutput(result,language);
 }catch(error){
  if(runGuard.is(runId) && rustAbort===controller){
   if(!runStillApplies('manual')){markRunStale();return}
   const timed=controller.signal.aborted;
   const result=withRunContract(pipeline.normalizeRunResult({ok:false,error:timed?'Compiler request timed out.':String(error?.message||error)},{language}),{language,sourceText:code,startedAt,finishedAt:performance.now(),status:timed?'timeout':''});
   if(finishRun(runId)){
    clearRunValues('This run has no values',valueEpoch);
    appendEntry(code,result);state.history.push(pipeline.historyEntry({language,code,result}));state.history=state.history.slice(-50);save();
    status('ERROR');renderPlaygroundStatus('failed',{cause:timed?'Compiler request timed out. Press Run to retry.':String(error?.message||error)});
    if(playgroundStage?.isRunning())playgroundStage.fail(timed?'Compiler timed out':'Execution failed');
    emitRunState('error',{language,source:'manual'});
    emitRunComplete(result,{language,source:'manual',startedAt});
    if(compilerBaseline?.(result,language))void revealCompilerOutput(result,language);
   }
  }
 }finally{
  clearTimeout(deadline);
  if(rustAbort===controller)rustAbort=null;
  if(runGuard.is(runId))finishRun(runId);
 }
}
let previewController;
let lastAutoRun=null;
const recentPreviews=new Map();
function stopLivePreview(){liveTraceToken++;livePreviewEngine?.cancel();previewController?.abort();previewController=null;clearTimeout(previewTimer);clearTimeout(previewTimeout);if(previewWorker)previewWorker.terminate();previewWorker=null;if(runOwnerIds.auto!==null||journalIds.auto!==null)dropOwnedRun('auto','cancelled')}
livePreviewEngine=createLivePreviewEngine({apply:({language,code,preview})=>{
 if(!preview?.supported)return;
 if(state.language!==language||editor?.getValue?.()!==code)return;
 const output=$('#live-preview-output');
 if(!output)return;
 const valueEpoch=beginValueRun();
 clearRunValues('Preview updated',valueEpoch);
 output.dataset.verification='estimated';
 output.setAttribute('aria-label','Estimated output, waiting for runtime');
 output.textContent=preview.output||'No output';
 const previewStatus=$('#live-preview-status');
 if(previewStatus)previewStatus.textContent='Preview updated; full trace after you pause';
}});
function beginValueRun() {
  return ++valueRunEpoch;
}
function clearRunValues(message = 'This run has no values', epoch = valueRunEpoch, currentMessage = 'No values for this run') {
  // A late result from an older run must not clear or fill the new one.
  if (epoch !== valueRunEpoch) return false;
  editor?.valueHistory?.clear(message);
  editor?.setObservedValues([], currentMessage);
  updateCodeMap();
  clearLiveInsight($('#live-preview-insight'));
  return true;
}
function showRunValues(result, epoch = valueRunEpoch) {
 if (epoch !== valueRunEpoch) return false;
 const observations = Array.isArray(result.observations) ? result.observations : [];
 if (!observations.length) {
   // A new run with no observations must not leave the previous program's
   // values on screen. That is especially easy to miss when switching from
   // Ruby (which observes) to Python or a compiled language.
   clearRunValues('This run has no values', epoch);
   return true;
 }
 editor.valueHistory?.show(observations, result.observationsLimited);
 const latest = new Map();
 for (const entry of observations) {
   if (!['Result', 'Block result', 'Method result'].includes(entry.name)) latest.set(entry.name, entry);
 }
   editor.setObservedValues([...latest.values()], 'Last observed');
  updateCodeMap();
  // If the selected value came from an older program, move the method dock to
  // a value that exists in the new one. A still-valid explicit selection is
  // left alone, so browsing methods is not interrupted by an auto-run.
  const root=(selectedReceiver.match(/^[A-Za-z_$][\w$]*/)||[])[0];
  const stillThere=root && new RegExp('\\b'+root+'\\b').test(editor.getValue());
  const observed=[...latest.keys()];
  if(selectedReceiver && !stillThere && observed.length){
    const known=[...inferVariables(editor.getValue(),editor.getCaret(),state.language).keys()];
    inspectSelection(known.at(-1)||observed.at(-1));
  }
  return true;
}
let liveInsightOff = null, liveInsightModel = null;
let liveInsightPromise = null;
let liveInsightVersion = 0;
const loadLiveInsight = () => liveInsightPromise ??= import('./live-insight.js').catch(error => { liveInsightPromise = null; throw error; });
function renderLiveInsight(host, options) {
  // The module load is async. Only the newest render or clear may touch the
  // panel, or a late clear from an old run can wipe a new run's insight.
  const version = ++liveInsightVersion;
  void loadLiveInsight().then(module => {
    if (version !== liveInsightVersion) return;
    module.renderLiveInsight(host, options);
  }).catch(() => {});
}
function clearLiveInsight(host) {
  const version = ++liveInsightVersion;
  void loadLiveInsight().then(module => {
    if (version !== liveInsightVersion) return;
    module.clearLiveInsight(host);
  }).catch(() => {});
}
function bindLiveInsightSteps(model) {
  if (liveInsightModel === model && liveInsightOff) return;
  liveInsightOff?.();
  liveInsightOff = null;
  liveInsightModel = model || null;
  if (!model?.subscribe) return;
  liveInsightOff = model.subscribe(reason => {
    if (reason !== 'step') return;
    const host = $('#live-preview-insight');
    if (!host || host.hidden || !model.trace?.steps?.length) return;
    renderLiveInsight(host, {source: model.source || editor.getValue(), trace: model.trace, index: model.stepIndex});
  });
}
function showLiveTrace(trace, source) {
  renderLiveInsight($('#live-preview-insight'), {source, trace, index: editor?.model?.stepIndex});
  bindLiveInsightSteps(editor?.model);
  const status = $('#live-preview-status');
  if (status && trace?.steps?.length) status.textContent = $('#live-preview-toggle')?.checked ? 'Fresh trace after you pause' : 'Run trace';
}
function queueLivePreview(){
 stopLivePreview();const output=$('#live-preview-output');
 // After a manual Run, the first edit should return the reader to the live
 // preview. Otherwise Auto-run updates a hidden panel while Run output stays
 // on screen and looks stale.
 if($('#live-preview-toggle')?.checked && !playgroundStage?.isRunning())playgroundStage?.showAuto?.();
 editor?.clearErrorLine?.();
 clearLiveRubyError();
 clearLiveInsight($('#live-preview-insight'));
 const previewStatus=$('#live-preview-status');
 if(previewStatus)previewStatus.textContent='Fresh run after you pause';
 editor.valueHistory?.pending($('#live-preview-toggle').checked);
 delete output.dataset.verification;
 output.removeAttribute('aria-label');
 const hint=probePreview(editor.getValue());
 if(!$('#live-preview-toggle').checked){if(previewStatus)previewStatus.textContent='Auto-run is off';output.textContent=hint || 'Enable auto-run to preview your code as you type.';return}
 if(['rust','c','cpp','csharp','java','crystal','go','elixir'].includes(state.language)){
  const language=state.language,code=editor.getValue();
  if(!fastEstimate){
   output.textContent=hint || 'Waiting for you to pause…';
   void loadFastEstimate().then(()=>{if(editor?.getValue()===code && state.language===language)queueLivePreview();}).catch(()=>{});
   return;
  }
  const estimate=fastEstimate.estimateProgram(language,code);
  const key=JSON.stringify([language,code,$('#rust-wrap-toggle').checked]);
  if(recentPreviews.has(key)){
   const cached=recentPreviews.get(key);
   const valueEpoch=beginValueRun();
   showRunValues(cached,valueEpoch);
   output.textContent=cached.text;
   if(cached.verdict==='confirmed'){
    output.dataset.verification='confirmed';output.textContent+=' ✓';
    output.setAttribute('aria-label','Verified output from a previous run');
   }
   return;
  }
  if(estimate){output.dataset.verification='pending';output.setAttribute('aria-label','Estimated output, waiting for compiler');}
  output.textContent=estimate?.output || hint || 'Waiting for you to pause…';
  previewTimer=setTimeout(async()=>{
   const controller=new AbortController();
   previewController=controller;
   const valueEpoch=beginValueRun();
   const startedAt=performance.now();
   if(!emitRunState('start',{language,source:'auto'})){if(previewController===controller)previewController=null;return}
   previewTimeout=setTimeout(()=>controller.abort(),RUN_LIMITS.compileMs);
   if(!estimate)output.textContent='Running preview…';
   try{
    const result=await compileProgram(language,code,controller.signal);
    if(previewController===controller){
     if(!runStillApplies('auto'))return;
     lastAutoRun={language,code,result};
     showRunValues(result,valueEpoch);
     if(!result.ok){
      showLiveFailure(result,code);
      emitRunState('error',{language,source:'auto'});
      emitRunComplete(result,{language,source:'auto',startedAt});
      return;
     }
     const verdict=previewVerdict(estimate,result);
     const actual=uniqueTextParts([result.output,result.stderr,result.error]).join('\n')||'Program finished without output.';
     delete output.dataset.verification;output.removeAttribute('aria-label');output.textContent=actual;
     if(verdict==='confirmed'){
      output.dataset.verification='confirmed';output.textContent+=' ✓';
      output.setAttribute('aria-label','Compiler verified output');
     }else if(verdict==='changed')output.textContent='Compiler output\n'+actual;
     else if(verdict==='failed' && estimate)output.textContent='Unverified estimate\n'+estimate.output+'\n\n'+actual;
     if(result.ok && language!=='python'){
      recentPreviews.set(key,{text:actual,verdict,observations:result.observations,observationsLimited:result.observationsLimited});
      if(recentPreviews.size>12)recentPreviews.delete(recentPreviews.keys().next().value);
     }
     emitRunState('settle',{language,source:'auto'});
     emitRunComplete(result,{language,source:'auto',startedAt});
    }
   }catch(error){
    if(previewController===controller){
     const failure={ok:false,error:controller.signal.aborted?'Preview timed out.':error.message,output:''};
     clearRunValues('This run has no values',valueEpoch);
     delete output.dataset.verification;output.removeAttribute('aria-label');
     showLiveFailure(failure,code);
     emitRunState('error',{language,source:'auto'});
     emitRunComplete(failure,{language,source:'auto',startedAt});
    }
   }finally{if(previewController===controller){clearTimeout(previewTimeout);previewController=null;}}
  },1200);
  return;
 }
 if(!['ruby','javascript','python'].includes(state.language)){output.textContent='Use Run code for this language.';return}
 const language=state.language,code=editor.getValue();
 const fast=language==='ruby'?null:previewProgram(language,code);
 if(fast?.supported)livePreviewEngine.schedule(language,code);
 else output.textContent=hint || 'Waiting for you to pause…';
 previewTimer=setTimeout(async()=>{
  // Do not execute a half-typed member such as `word.ch` while the completion
  // list is open. Ruby would report an undefined method and replace the useful
  // preview with a red error card. Wait for the learner to accept or close it.
  const popup=document.querySelector('.code-completions:not([hidden])');
  const prefix=code.slice(0,editor.getCaret()).match(/\.([\w!?]*)$/)?.[1];
  if(popup && prefix!==undefined && ![...popup.children].some(row=>row.firstElementChild?.textContent===prefix)){
   if(previewStatus)previewStatus.textContent='Choose a method';
   output.textContent='Choose a method to finish this expression.';
   editor.valueHistory?.clear('Waiting for a method');
   return;
  }
  const controller=new AbortController();
  previewController=controller;
  const valueEpoch=beginValueRun();
  const startedAt=performance.now();
  if(!emitRunState('start',{language,source:'auto'})){if(previewController===controller)previewController=null;return}
  output.textContent=hint || (language==='ruby'?'Starting a fresh Ruby preview…':'Running preview…');
  try{
   // One instrumented execution serves both the live result and the Atlas.
   // The old path ran the program once in a preview worker and again in the
   // trace recorder, which doubled side effects and the pause cost.
   const recorded=await recordExecution(editor,language,code,{signal:controller.signal});
   if(previewController!==controller)return;
   if(!runStillApplies('auto'))return;
   const observations=observationsFromTrace(recorded.trace);
   const value=valueFromTrace(recorded.trace);
   const result={ok:!recorded.error && recorded.trace?.status!=='error',output:recorded.output,stderr:recorded.stderr||'',error:recorded.error||'',value,observations,observationsLimited:false};
   lastAutoRun={language,code,result};
   showRunValues(result,valueEpoch);
   if(!result.ok){
    showLiveFailure(result,code);
    emitRunState('error',{language,source:'auto'});
    emitRunComplete(result,{language,source:'auto',startedAt});
    return;
   }
   output.textContent=uniqueTextParts([result.output,result.stderr,value?'⇒ '+value:'']).join('\n')||'No output';
   await mapPlaygroundRun(code,language,true,recorded);
   emitRunState('settle',{language,source:'auto'});
   emitRunComplete(result,{language,source:'auto',startedAt});
  }catch(error){
   if(previewController!==controller)return;
   const result={ok:false,error:controller.signal.aborted?'Preview cancelled.':String(error?.message||error),output:''};
   clearRunValues('This run has no values',valueEpoch);
   showLiveFailure(result,code);
   emitRunState('error',{language,source:'auto'});
   emitRunComplete(result,{language,source:'auto',startedAt});
  }finally{
   if(previewController===controller)previewController=null;
  }
 },900);
}
try { const saved=localStorage.getItem('codefield.playground.autorun'); $('#live-preview-toggle').checked=saved===null?['ruby','python','javascript'].includes(state.language):saved==='1' && ['ruby','python','javascript'].includes(state.language); } catch {}
$('#live-preview-toggle').onchange=()=>{try{localStorage.setItem('codefield.playground.autorun',$('#live-preview-toggle').checked?'1':'0')}catch{} queueLivePreview();};
function execute(){
 if(runtimeBlocked()){syncRuntimeAvailabilityUI();return}
 if(runButton?.disabled)return;
 followOutput=true;latestButton.hidden=true;
 const language=state.language,code=editor.getValue();
 submittedCode=code;
 // A new run replaces whatever the last one said. Leaving the previous
 // diagnostic up points at lines this program may not even have.
 // An explicit Run also cancels a queued auto-run; otherwise a late live
 // preview could switch the rail back to Result after the compiler history
 // was revealed and leave the diagnostic hidden again.
 stopLivePreview();
 clearLiveRubyError();editor?.clearErrorLine?.();
 if(!ready){
  const hasOutput=hasRunOutput();
  setOutputRunState({busy:true,stale:hasOutput});
  playgroundStage?.showOutput?.({reveal:false});
  pending=true;queuedRun={code,language};setRunBusy(true,'Starting…');
  status(hasOutput?'STARTING · PREVIOUS OUTPUT STALE':'STARTING');
  $('#execution-note').textContent=freshExecutionNote(language);
  ensureWorker();return;
 }
 // Running again replaces the previous run's record, so its result can never
 // land on the new program or leave the rail spinning.
 if(activeRun?.id!==undefined && runGuard.is(activeRun.id))finishRun(activeRun.id);
 // A failed or timed-out run can leave the guard active with no record. Clear
 // that stale lock so the next explicit Run is not silently ignored.
 else if(!activeRun)runGuard.cancel();
 startRun(code,language);
 // An explicit Run answers in the Run pane. A language switch, a value
 // inspection or a restored session can leave Methods selected, and on a phone
 // that pane fills the rail, so the program output stayed out of sight.
 revealRailPane('run');
 // The Run pane has an Atlas tab and a Run output tab. Show the output tab
 // itself, or a phone shows the idle Atlas drawing instead of the result.
 playgroundStage?.showOutput?.({reveal: false});
}
function startRun(code,language){
 stopLivePreview();
 const id=runGuard.begin();
 if(id===null)return;
 playgroundTraceVersion++;
 const valueEpoch=beginValueRun();
 activeRun={id,code,language,valueEpoch,startedAt:performance.now()};
 // Clear the previous program's values at once. A long compile or a timeout
 // must not leave old Ruby names under the new program's output.
 clearRunValues('Running… values update when this run finishes',valueEpoch,'Running…');
 submittedCode=code;pending=false;
 const hasOutput=hasRunOutput();
 setOutputRunState({busy:true,stale:hasOutput});
 setRunBusy(true,'Running…');status(outputStatusLabel({busy:true,hasOutput}));playgroundStage?.begin();
 $('#execution-note').textContent=freshExecutionNote(language);
 const compiled=['rust','c','cpp','csharp','java','crystal','go','elixir'].includes(language);
 void loadRunPipeline().then(pipeline=>{
  if(!runGuard.is(id))return;
  if(compiled){runCompiled(code,language,id,valueEpoch);return}
  if(!worker || !ready){
   runtimeRetryAttempt=0;runGuard.cancel();activeRun=null;pending=true;queuedRun={code,language};setRunBusy(true,'Starting…');ensureWorker();return;
  }
  clearTimeout(timer);
  emitRunState('start',{language,source:'manual'});
  worker.postMessage({type:'run',id,code,observe:language==='ruby'});
  timer=setTimeout(()=>timeoutRun(id),RUN_LIMITS.runMs);
 }).catch(()=>{
  if(!finishRun(id))return;
  setOutputRunState({busy:false,stale:false});
  status('ERROR');renderPlaygroundStatus('failed',{cause:'The run could not start. Press Run to retry.'});
  playgroundStage?.fail?.('Could not start');
  announceRun(completionAnnouncement({surface:'playground',ok:false,error:'The run could not start.'}));
 });
}
function timeoutRun(id){
 const run=activeRun;
 if(!run || !runGuard.is(id))return;
 if(!finishRun(id))return;
 if(!runStillApplies('manual')){markRunStale();return}
 playgroundTraceVersion++;
 if(worker)worker.terminate();
 worker=null;ready=false;booting=false;
 clearRunValues('This run has no values',run.valueEpoch);
 if(!runPipeline)return;
 const result=withRunContract(runPipeline.normalizeRunResult({ok:false,timedOut:true,error:timeoutMessage(RUN_LIMITS.runMs)},{language:run.language}),{language:run.language,sourceText:run.code,startedAt:run.startedAt,finishedAt:performance.now(),status:'timeout'});
 appendEntry(run.code,result);state.history.push(runPipeline.historyEntry({language:run.language,code:run.code,result}));state.history=state.history.slice(-50);save();
 status('TIMEOUT');renderPlaygroundStatus('failed',{cause:`${timeoutMessage(RUN_LIMITS.runMs)} The runtime was reset; press Run to start a fresh session.`});
 if(playgroundStage?.isRunning())playgroundStage.fail('Execution timed out');
 emitRunState('error',{language:run.language,source:'manual'});
 emitRunComplete(result,{language:run.language,source:'manual',startedAt:run.startedAt});
}
function selectLanguage(language){delete document.querySelector('#editor').exploreTrace;if(['c','elixir','go'].includes(language))void warmLanguageOperations();if(language!==state.language){if(['rust','c','cpp','csharp','java','crystal','go','elixir'].includes(language))$('#live-preview-toggle').checked=false;else{try{$('#live-preview-toggle').checked=localStorage.getItem('codefield.playground.autorun')!=='0'}catch{$('#live-preview-toggle').checked=true}}}activeProblem=null;stop();runtimeRetryAttempt=0;lastFailedRuntime=null;runtimeRecovery.clear();resetCheer();stopLivePreview();clearLiveRubyError();playgroundStage?.reset();explorationKey='';selectedItems=null;selectedReceiver='';selectedType='';selectedOwners={};selectedIsInferred=false;$('#selected-panel').hidden=true;$('#reference-list').hidden=false;$('#selected-detail').hidden=true;selectedMethodName='';if(methodReaderTitle)methodReaderTitle.textContent='Method details';if(methodReaderMeta)methodReaderMeta.textContent='';if(methodReaderEmpty)methodReaderEmpty.hidden=false;setMethodReaderOpen(false);$('#method-list-empty').hidden=false;$('#parent-path').replaceChildren();state.language=language;showReference();methodDock?.setRecord?.(null);methodDock?.show('methods');$('#selected-expression').textContent='';$('#selected-message').textContent='';$('#selected-search').value='';problemControl?.onLanguageChange();const data=content[language];if(editor)editor.destroy();editor=createEditor('#editor',{language,surface:'playground',playground:true,onOptionalMount:()=>{mountInsightsInFlow();},ctrlEnter:'run',value:typeof state.code[language]==='string'?state.code[language]:data.starter,label:`${language} code editor`,tokenize:tokenizers[language],complete,onCompletionHighlight:previewCompletion,onCompletionAccept:item=>{clearMethodPreview();acceptedCompletion=item||null;acceptedHold=item?{label:item.label,expression:item.previewExpression,ownerType:item.explore?.result?.receiverType||'',until:performance.now()+1200}:null;lastPreview=null;},onCompletionClose:({accepted,reason}={})=>{if(accepted){clearMethodPreview();return}if(reason==='escape'){clearMethodPreview();restorePreviewParent()}else if(methodCard.completion){clearMethodPreview();if(!activeLoopCall())setMethodReaderOpen(false)}},onSelection:inspectSelection,onEscape:()=>restorePreviewParent(),onSetValue:()=>{problemControl?.onEdit();clearLiveRubyError();editor?.clearErrorLine?.();refreshRustWrapper();scheduleCodeMap();queueLivePreview();markOutputEdited();if(accountSyncReady&&!applyingAccountSync)playgroundDraftChanged(state.language,editor?.getValue()||'');},autoIndent:autoIndentEnabled(),formatOnEnter:formatOnEnterEnabled(),onChange:(value,info)=>{problemControl?.onEdit();editor?.clearErrorLine?.();state.code[state.language]=value;scheduleSave();if(accountSyncReady&&!applyingAccountSync)playgroundDraftChanged(state.language,value);refreshRustWrapper();scheduleCodeMap();queueInference(value,info.caret);scheduleMethodPreviewRefresh();queueLivePreview();markOutputEdited();}});mountRunAtlasAfterEditor();mountInsightsInFlow();playgroundStage?.attach?.();refreshRustWrapper();updateCodeMap();$('#language').value=language;$('#file-name').textContent=data.filename;$('#editor-hint').textContent=language==='ruby'?'Ruby · persistent session':language==='python'?'Python · browser worker':language==='javascript'?'JavaScript · persistent worker':language==='rust'?'Rust · local rustc when available':language==='elixir'?'Elixir · execution unavailable':['c','cpp','go'].includes(language)?data.filename+' · local compiler when available':data.filename+' · run sends code to Compiler Explorer';$('#challenge-title').textContent=data.exercise.title;$('#challenge-text').textContent=data.exercise.text;$('#hint-text').textContent=data.exercise.hint;$('#hint-text').hidden=true;$('#hint').textContent='Show hint';$('#search').value='';$('#selected-search').value='';$('#inspection').hidden=true;setOutputRunState({busy:false,stale:false});$('#output').replaceChildren();displayHistory();for(const item of state.history.filter(h=>h.language===language))appendEntry(item.code,item.result,false);showReference();const saved=save();setCodeSource((typeof state.code[language]==='string'&&state.code[language]!==data.starter)?'Draft restored':'Starter',saved);setTimeout(async()=>{if(await latestCompilerFailure(language))await revealCompilerOutput();},0);
 const previewHint=probePreview(editor.getValue());
 const previewOutput=$('#live-preview-output');
 if(previewOutput) {
  const prompt = document.createElement('span');
  prompt.className = 'output-prompt';
  prompt.textContent = previewHint || ($('#live-preview-toggle').checked ? 'Run code or start typing to see output.' : 'Auto-run is off');
  previewOutput.replaceChildren(prompt);
 }
 const previewStatus=$('#live-preview-status');if(previewStatus)previewStatus.textContent='Idle';
 status('IDLE');
 syncRuntimeAvailabilityUI();
 $('#execution-note').textContent='Runtime starts on your first Run or edit.';
 // Populate the starter at every width from the built-in catalogue without booting a worker.
 // The first pass waits for a gesture or a quiet fallback so the 85 KiB
 // completion graph does not compete with the first paint.
 if(editor.getValue()===data.starter && ['ruby','javascript','python'].includes(language)){
  if(workspaceInitialized)queueInference(data.starter,data.starter.length,true);
 }
}
$('#language').onchange=e=>selectLanguage(e.target.value);$('#search').oninput=showReference;$('#method-search').oninput=renderMethods;
$('#show-operators').onchange=()=>{renderSelectedMethods();editor?.focus?.()};
$('#selected-clear').onclick=()=>{selectionId++;selectedItems=null;selectedReceiver='';selectedType='';selectedMethodName='';$('#selected-panel').hidden=true;$('#reference-list').hidden=false;$('#selected-expression').textContent='';$('#selected-message').textContent='';$('#search').value='';$('#selected-search').value='';$('#method-list-empty').hidden=false;setMethodReaderOpen(false);showReference()};
$('#starter').onclick=()=>{const text=activeProblem?.language===state.language?activeProblem.starter:content[state.language].exercise.starter;editor.setValue(text);state.code[state.language]=text;const saved=save();setCodeSource(activeProblem?.language===state.language?'Problem starter':'Starter',saved);editor.focus()};
$('#hint').onclick=()=>{const el=$('#hint-text');el.hidden=!el.hidden;$('#hint').textContent=el.hidden?'Show hint':'Hide hint'};
$('#reset').onclick=()=>{if(editor.getValue()!==content[state.language].starter)captureVersion('Before reset');activeProblem=null;stop();resetCheer();playgroundStage?.reset();editor.setValue(content[state.language].starter);state.code[state.language]=content[state.language].starter;const saved=save();setCodeSource('Starter',saved);$('#inspection').hidden=true;status('IDLE');$('#execution-note').textContent='Session reset. Press Run to start a fresh runtime.'};
$('#clear').onclick=()=>{
 if (activeRun || queuedRun || pending || booting) stop();
 setOutputRunState({busy:false,stale:false});
 $('#output').replaceChildren();displayHistory();
 status('IDLE');
 $('#execution-note').textContent=freshExecutionNote();
 playgroundStage?.reset?.('Ready');
 state.history=state.history.filter(h=>h.language!==state.language);
 save();
};
$('#notes').value=state.notes||'';$('#notes').oninput=e=>{state.notes=e.target.value;save()};
$('#find-toggle').onclick=()=>{ $('#find-bar').hidden=false; $('#find-input').focus(); };
$('#find-close').onclick=()=>{ $('#find-bar').hidden=true; $('#find-message').textContent=''; editor.focus(); };
function find(backwards=false){const term=$('#find-input').value;$('#find-message').textContent=term ? (editor.find(term,backwards)?'Match selected':'No matches') : '';}
$('#find-next').onclick=()=>find(); $('#find-prev').onclick=()=>find(true);
$('#find-input').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();find(e.shiftKey)}else if(e.key==='Escape')$('#find-close').click()};
const autoIndentToggle=$('#auto-indent');
function autoIndentPreference(){try{return localStorage.getItem('codefield.autoindent')!=='0'}catch{return true}}
function autoIndentEnabled(){return autoIndentToggle?autoIndentToggle.checked:autoIndentPreference()}
if(autoIndentToggle){autoIndentToggle.checked=autoIndentPreference();autoIndentToggle.onchange=()=>{try{localStorage.setItem('codefield.autoindent',autoIndentToggle.checked?'1':'0')}catch{};editor?.setAutoIndent(autoIndentToggle.checked);editor?.focus()}}
const formatOnEnterToggle=$('#format-on-enter');
function formatOnEnterPreference(){try{return localStorage.getItem('codefield.formatonenter')!=='0'}catch{return true}}
function formatOnEnterEnabled(){return formatOnEnterToggle?formatOnEnterToggle.checked:formatOnEnterPreference()}
if(formatOnEnterToggle){formatOnEnterToggle.checked=formatOnEnterPreference();formatOnEnterToggle.onchange=()=>{try{localStorage.setItem('codefield.formatonenter',formatOnEnterToggle.checked?'1':'0')}catch{};editor?.setFormatOnEnter(formatOnEnterToggle.checked);editor?.focus()}}
$('#indent').onclick=()=>editor.insert('  ');
$('#format-code').onclick=()=>{editor?.format();editor?.focus()};
$('#download').title='Download source';$('#copy').title='Copy source';
$('#copy').onclick=async()=>{const ok=await copyText(editor.getValue());$('#copy').textContent=ok?'Copied':'Copy unavailable';setTimeout(()=>$('#copy').textContent='Copy',ok?1800:2200)};
$('#download').onclick=()=>{downloadText(editor.getValue(),content[state.language].filename)};
// Problems are local drafts. Checking compares printed output from the last run;
// it is deliberately not represented as a hidden-test judging system.
function refreshVersions(){const select=$('#version-select'),selected=select.value;select.replaceChildren(new Option('Choose a version',''));for(const v of state.versions)select.add(new Option(`${v.name} · ${v.language} · ${new Date(v.createdAt).toLocaleString()}`,v.id));select.value=selected}
function applyAccountSyncState({drafts={},versions}={}){
 applyingAccountSync=true;
 try{
  let currentDraft;
  for(const [language,code] of Object.entries(drafts)){
   if(!Object.hasOwn(content,language)||typeof code!=='string')continue;
   state.code[language]=code;
   if(language===state.language)currentDraft=code;
  }
  if(Array.isArray(versions)){
   state.versions=versions.filter(version=>version&&typeof version.id==='string'&&typeof version.name==='string'&&typeof version.code==='string'&&typeof version.createdAt==='string'&&Object.hasOwn(content,version.language)).slice(0,50);
   refreshVersions();
  }
  if(currentDraft!==undefined&&editor&&editor.getValue()!==currentDraft)editor.setValue(currentDraft);
  save();
 }finally{applyingAccountSync=false}
}
function captureVersion(name){const version={id:newId(),language:state.language,code:editor.getValue(),name,createdAt:new Date().toISOString()};state.versions.unshift(version);state.versions=state.versions.slice(0,50);save();refreshVersions();if(accountSyncReady&&!applyingAccountSync)playgroundVersionsChanged(state.versions);return version}
$('#version-save').onclick=()=>{const version=captureVersion($('#version-name').value.trim()||'Saved version');$('#version-select').value=version.id;$('#version-status').textContent='Version saved in this browser.'};
$('#version-restore').onclick=()=>{const version=state.versions.find(v=>v.id===$('#version-select').value);if(!version){$('#version-status').textContent='Choose a version first.';return}if(editor.getValue()!==version.code)captureVersion('Before restore');if(state.language!==version.language)selectLanguage(version.language);editor.setValue(version.code);state.code[state.language]=version.code;save();$('#version-status').textContent=`Restored ${version.name}.`;editor.focus()};
$('#version-delete').onclick=()=>{const id=$('#version-select').value;if(!id){$('#version-status').textContent='Choose a version first.';return}state.versions=state.versions.filter(v=>v.id!==id);save();refreshVersions();if(accountSyncReady&&!applyingAccountSync)playgroundVersionsChanged(state.versions);$('#version-status').textContent='Version deleted.'};
refreshVersions();
// One portable file for the learner's local work: drafts, versions, Learn
// progress, practice attempts, custom problems and preferences. The backup
// carries a checksum and an explicit list of excluded data. Import replaces
// only Codefield keys after an explicit confirmation, rolls back on a storage
// failure, then reloads once.
$('#backup-export').onclick=async()=>{
 try{
  const {buildBackup}=await import('./backup.js');
  const backup=buildBackup(localStorage);
  downloadBlob(new Blob([JSON.stringify(backup,null,2)],{type:'application/json'}),'codefield-backup-'+new Date().toISOString().slice(0,10)+'.json');
  $('#backup-status').textContent=`Backup exported: ${backup.counts.entries} items · checksum ${backup.checksum.slice(0,14)}…`;
 }catch(error){$('#backup-status').textContent='Could not export: '+String(error?.message||error)}
};
$('#backup-import').onclick=()=>$('#backup-file').click();
$('#backup-file').onchange=async()=>{
 const file=$('#backup-file').files?.[0];
 if(!file)return;
 try{
  const {parseBackup,applyBackup}=await import('./backup.js');
  const backup=parseBackup(await file.text());
  const count=backup.keys.length;
  const excluded=backup.excluded.length?`\n\nNot included: ${backup.excluded.join('; ')}.`:'';
  if(!confirm(`Replace this browser's Codefield work with the backup (${count} saved items)?${excluded}`))return;
  applyBackup(localStorage,backup.entries);
  $('#backup-status').textContent=`Backup imported (${count} items). Reloading…`;
  setTimeout(()=>location.reload(),400);
 }catch(error){$('#backup-status').textContent=String(error?.message||error)}
 finally{$('#backup-file').value=''}
};
const problemPicker=$('#problem-picker');
let pickerCatalog=null,pickerTimer=0;
function renderProblemPicker(items){
 const list=$('#problem-picker-results');list.replaceChildren();
 if(!items.length){const item=document.createElement('li');item.className='problem-picker-empty';item.textContent='No problem matches that search.';list.append(item);return}
 for(const problem of items){
  const item=document.createElement('li'),button=document.createElement('button');
  button.type='button';button.className='problem-picker-result';
  const title=document.createElement('strong');title.textContent=problem.title||problem.slug;
  const meta=document.createElement('span');meta.textContent=[problem.number?'#'+problem.number:'',problem.difficulty||'',problem.language||'',problem.source==='authored'?'My problem':''].filter(Boolean).join(' · ');
  button.append(title,meta);
  button.onclick=()=>{
   save();
   try{sessionStorage.setItem('codefield.playground.freeplay',JSON.stringify({language:state.language,code:editor.getValue()}))}catch{}
   const url=new URL(location.href);url.searchParams.set('problem',problem.slug||problem.id);url.searchParams.set('language',problem.language||state.language);location.href=url;
  };
  item.append(button);list.append(item);
 }
}
async function searchProblemPicker(query){
 $('#problem-picker-status').textContent=pickerCatalog?'Filtering…':'Loading the practice catalog…';
 try{
  if(!pickerCatalog){
   const module=await import('./practice-data.js');
   const bundled=await module.catalogIndex();
   const mine=module.authoredQuestions();
   const seen=new Set();
   pickerCatalog=[...mine,...bundled].filter(problem=>{const key=problem.slug||problem.id;if(!key||seen.has(key))return false;seen.add(key);return true});
  }
  const text=String(query||'').trim().toLowerCase();
  const matches=pickerCatalog.filter(problem=>!text||[problem.title,problem.slug,problem.number,...(problem.tags||[]).map(tag=>tag.name||tag)].join(' ').toLowerCase().includes(text)).slice(0,24);
  $('#problem-picker-status').textContent=matches.length===pickerCatalog.length?'Browse the full practice catalog. Your free-play draft is saved first.':matches.length+' matching problem'+(matches.length===1?'':'s')+'.';
  renderProblemPicker(matches);
 }catch(error){
  $('#problem-picker-status').textContent='Could not load the catalog: '+String(error?.message||error);
  $('#problem-picker-results').replaceChildren();
 }
}
$('#problem-picker-open').onclick=()=>{problemPicker.showModal();$('#problem-picker-search').focus();searchProblemPicker('')};
$('#problem-picker-search').oninput=event=>{clearTimeout(pickerTimer);pickerTimer=setTimeout(()=>searchProblemPicker(event.target.value),140)};
$('#problem-picker-close').onclick=()=>problemPicker.close();
problemPicker.addEventListener('click',event=>{if(event.target===problemPicker)problemPicker.close()});
function refreshProblemLanguages(){const select=$("#problem-language");if(!select||select.dataset.ready)return;select.dataset.ready="1";select.replaceChildren();for(const [key,data] of Object.entries(content))select.add(new Option(data.filename+" · "+key,key));select.value=state.language}
// A saved problem must carry the language its starter code is written in.
function problemLanguageFor(starter){const code=String(starter||"").trim();if(!code)return state.language;if(/^\s*(?:print\s*\(|def\s+\w+\s*\(|from\s+\w+\s+import|import\s+\w+)/m.test(code))return "python";if(/\bputs\b|\bdef\s+\w+|\bend\b|\bclass\s+\w+|\|\w+\|/.test(code))return "ruby";if(/\bconsole\.log\b|=>|\b(?:let|const|var)\s|\bfunction\b/.test(code))return "javascript";return state.language}
function refreshProblems(){const select=$('#problem-select'), selected=select.value;select.replaceChildren(new Option('Choose a problem',''));for(const problem of state.problems||[]){select.add(new Option(`${problem.title} · ${problem.language}`,problem.id))}select.value=selected}
refreshProblemLanguages();
$("#problem-starter").addEventListener("input",()=>{const select=$("#problem-language");if(!select||select.dataset.touched)return;const guessed=problemLanguageFor($("#problem-starter").value);if([...select.options].some(option=>option.value===guessed))select.value=guessed});
$('#problem-language').addEventListener('change',event=>{event.target.dataset.touched='1'});
$('#problem-save').onclick=()=>{const title=$('#problem-title').value.trim(),description=$('#problem-description').value.trim();if(!title||!description){$('#problem-status').textContent='Add a title and instructions first.';return}state.problems=Array.isArray(state.problems)?state.problems:[];const original=state.problems.find(p=>p.id===editingProblemId);const problem={id:original?.id||newId(),title,description,hint:$('#problem-hint').value.trim(),language:original?.language||(document.querySelector('#problem-language')?.value||state.language),starter:$('#problem-starter').value,expected:$('#problem-expected').value};const previous=state.problems;state.problems=original?previous.map(p=>p.id===problem.id?problem:p):[...previous,problem];if(!save()){state.problems=previous;$('#problem-status').textContent='Could not save this problem in browser storage.';return}if(activeProblem?.id===problem.id)activeProblem=null;editingProblemId=null;$('#problem-save').textContent='Save problem';refreshProblems();$('#problem-select').value=problem.id;$('#problem-status').textContent='Problem saved in this browser.'};
$('#problem-load').onclick=()=>{const problem=(state.problems||[]).find(p=>p.id===$('#problem-select').value);if(!problem){$('#problem-status').textContent='Choose a saved problem first.';return}if(state.language!==problem.language)selectLanguage(problem.language);activeProblem=problem;editor.setValue(problem.starter);state.code[state.language]=problem.starter;const saved=save();setCodeSource('Problem starter',saved);$('#challenge-title').textContent=problem.title;$('#challenge-text').textContent=problem.description;$('#hint-text').textContent=problem.hint||'No hint was provided for this task.';$('#hint-text').hidden=true;$('#hint').textContent='Show hint';$('#problem-status').textContent='Problem loaded. Run your solution, then check the last run.';editor.focus()};
$('#problem-check').onclick=()=>{
 const problem=(state.problems||[]).find(p=>p.id===$('#problem-select').value);
 const code=editor.getValue();
 const historyLast=state.history.filter(h=>h.language===state.language).at(-1);
 const autoLast=lastAutoRun && lastAutoRun.language===state.language && lastAutoRun.code===code ? lastAutoRun.result : null;
 const lastResult=historyLast?.code===code ? historyLast.result : autoLast;
 if(!problem||activeProblem?.id!==problem.id||problem.language!==state.language){$('#problem-status').textContent='Load the selected problem before checking.';return}
 if(!lastResult){$('#problem-status').textContent='Run the current code before checking.';return}
 const actual=String(lastResult.output||'').trimEnd(), expected=String(problem.expected||'').trimEnd();
 $('#problem-status').textContent=!lastResult.ok?'The last run failed. Check its error above.':actual===expected?'Passed: printed output matches.':'Not yet: printed output does not match the expected output.';
};
$('#problem-edit').onclick=()=>{const problem=(state.problems||[]).find(p=>p.id===$('#problem-select').value);if(!problem){$('#problem-status').textContent='Choose a saved problem first.';return}editingProblemId=problem.id;for(const field of ['title','description','hint','starter','expected'])$('#problem-'+field).value=problem[field]||'';$('#problem-title').closest('details').open=true;$('#problem-save').textContent='Save changes';$('#problem-status').textContent='Editing '+problem.title+' · '+problem.language;$('#problem-title').focus()};
$('#problem-delete').onclick=()=>{const problem=(state.problems||[]).find(p=>p.id===$('#problem-select').value);if(!problem){$('#problem-status').textContent='Choose a saved problem first.';return}if(!confirm('Delete “'+problem.title+'” from this browser?'))return;const previous=state.problems;state.problems=previous.filter(p=>p.id!==problem.id);if(!save()){state.problems=previous;$('#problem-status').textContent='Could not delete this problem from browser storage.';return}if(activeProblem?.id===problem.id)activeProblem=null;if(editingProblemId===problem.id){editingProblemId=null;$('#problem-save').textContent='Save problem'}refreshProblems();$('#problem-status').textContent='Problem deleted.'};
const aiContext=()=>({language:state.language,code:editor?.getValue?.() || '',selection:editor?.getSelection?.() || '',challenge:$('#challenge-text').textContent,lastRun:state.history.filter(h=>h.language===state.language).at(-1)||null});
// The header toggle and its keyboard shortcut need only the small lazy-coach
// facade. The AI studio controls and their model/offline imports load on the
// first click inside the studio.
lazyCoach({context:aiContext});
let aiInitPromise=null;
function ensureAI(){
 aiInitPromise ??= import('./ai-studio.js').then(({initAI})=>{
  initAI({
   context:aiContext,
   saveProblems: drafts=>{
    const previous=state.problems;
    const problems=drafts.map(d=>({...d,id:newId()}));
    state.problems=[...(previous||[]),...problems];
    if(!save()){state.problems=previous;return false}
    refreshProblems();$('#problem-select').value=problems[0].id;return true;
   }
  });
 }).catch(error=>{aiInitPromise=null;throw error});
 return aiInitPromise;
}
function aiIntent(event){
 const target=event.target instanceof Element?event.target:null;
 if(!target)return;
 const trigger=target.closest('#ai-studio,#editor-coach,#studio-connect');
 if(!trigger || aiInitPromise)return;
 const opener=target.closest('#editor-coach,#studio-connect');
 event.preventDefault();
 event.stopImmediatePropagation();
 ensureAI().then(()=>{
  if(opener)window.codefieldCoach?.open?.();
  else if(trigger.isConnected)trigger.click();
 }).catch(()=>{});
}
document.addEventListener('click',aiIntent,true);
refreshProblems();
async function copyShareLink(text){return copyText(text)}
async function shareSnapshotAction(){
 const button=$('#share-snapshot');if(!button||!editor)return;
 const note=$('#share-status'),field=$('#share-url');
 button.disabled=true;
 try{
  const language=$('#language').value;
  const {encodeSnapshot}=await loadShareSnapshot();
  const payload=await encodeSnapshot({v:1,language,code:editor.getValue()||'',step:lastTraceStep||undefined,at:new Date().toISOString()});
  const url=new URL('./snapshot.html',location.href);url.hash=payload;
  window.__codefieldLastShare=url.href;
  const copied=await copyShareLink(url.href);
  if(note){note.textContent=copied?'Link copied':'Link ready — copy it below';note.dataset.state='ok'}
  if(field){field.hidden=copied;if(!copied){field.value=url.href;field.focus();field.select()}}
 }catch(error){
  if(note){note.textContent=error.message;note.dataset.state='error'}
  if(field)field.hidden=true;
 }finally{button.disabled=false}
}
$('#share-snapshot').onclick=shareSnapshotAction;
$('#run').onclick=execute;document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();execute()}else if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='f'&&document.activeElement.closest('.code-editor')){e.preventDefault();$('#find-toggle').click()}});
function revealWorkspaceResults(){
  revealRailPane('run');
  playgroundStage?.showOutput?.({reveal:false});
  const reveal=()=>{
    const target=[...document.querySelectorAll('.output-panel:not([hidden]) #output, .output-panel:not([hidden]), .live-preview:not([hidden]) #live-preview-output, #live-preview-output')].find(element=>element&&element.getClientRects().length);
    if(!target)return;
    target.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
    if(!target.hasAttribute('tabindex'))target.setAttribute('tabindex','-1');
    target.focus?.({preventScroll:true});
  };
  reveal();requestAnimationFrame(reveal);setTimeout(reveal,60);
  return true;
}
window.codefieldWorkspaceActions={
  ...(window.codefieldWorkspaceActions||{}),
  run:()=>{
    if(!runButton||runButton.disabled)return false;
    execute();
    return true;
  },
  results:revealWorkspaceResults
};
function showMethods(){
  if(innerWidth>=1100 && document.documentElement.dataset.focus==='on')document.querySelector('.focus-toggle')?.click();
  if(document.querySelector('.layout.writing-focus-layout'))document.querySelector('.editor-view-switch button:last-child')?.click();
  const selected=editor?.getSelection?.()?.trim();
  let name=/^[A-Za-z_$][\w$]*$/.test(selected||'')?selected:'';
  if(!name){
    const values=editor?.model?.observation?.values;
    name=Array.isArray(values)?values.at(-1)?.name||'':'';
  }
  revealRailPane('methods');
  methodDock?.show('methods');
  if(name)editor.exploreValue?.(name);
  setTimeout(()=>{
    const rect=methodRail.getBoundingClientRect();
    if(rect.top<0||rect.bottom>innerHeight)methodRail.scrollIntoView({block:'nearest',behavior:'smooth'});
    $('#selected-search')?.focus({preventScroll:true});
  },0);
}

async function mapPlaygroundRun(code,language,ok=true,recordedData=null){
  if(!['ruby','javascript','python'].includes(language))return;
  const token=++playgroundTraceVersion;
  playgroundStage?.traceStarted?.();
  try{
    const recorded=recordedData || await recordExecution(editor,language,code);
    if(token!==playgroundTraceVersion || !editor || editor.getValue()!==code || state.language!==language)return;
    const steps=recorded.trace?.steps||[];
    let index=steps.length-1;
    while(index>0 && steps[index]?.event==='end')index--;
    const currentStep=steps[Math.max(0,index)];
    lastTraceStep={index:Math.max(0,index),total:steps.length,line:Number.isFinite(currentStep?.line)?currentStep.line:null};
    editor.setTrace(recorded.trace);
    editor.setTraceSteps(steps,Math.max(0,index),next=>editor.selectTraceStep?.(next));
    if(language==='python' && !recordedData){
      const observations=observationsFromTrace(recorded.trace);
      if(observations.length){
        editor.valueHistory?.show(observations,false);
        editor.setObservedValues(observations,'Last observed');
        updateCodeMap();
      }
    }
    document.querySelector('#editor').exploreTrace={language,source:code,trace:recorded.trace};
    showLiveTrace(recorded.trace, code);
    const traceOk = ok && recorded.trace?.status !== 'error';
    playgroundStage?.traceSettled?.('Run mapped', traceOk?'done':'fail');
  }catch(error){
    if(token===playgroundTraceVersion)playgroundStage?.traceFailed?.(error?.message||'Could not map this run.');
  }
}

const requestedRuntime = entryParams.get('runtime');
if(requestedRuntime && Object.hasOwn(content,requestedRuntime) && !entryParams.has('from') && !entryParams.has('problem')){
  state.language = requestedRuntime;
  const clean = new URL(location.href);
  clean.searchParams.delete('runtime');
  history.replaceState(history.state,'',clean);
}
let deferredCssPromise = null;
window.__cfLoadDeferredWorkspaceCss=loadDeferredWorkspaceCss;
onAnalysisReady(()=>{
 try{
  setRubyInferContext(inferContext);
  if(editor)updateCodeMap();
  if(selectedMethodName)refreshMethodPreview();
 }catch{}
});
selectLanguage(state.language);
workspaceInitialized=true;
try{
 const handoff=sessionStorage.getItem('codefield.snapshot.handoff');
 if(handoff){
  sessionStorage.removeItem('codefield.snapshot.handoff');
  loadShareSnapshot().then(module=>module.decodeSnapshot(handoff)).then(snapshot=>{
   if(!content[snapshot.language]||!editor)return;
   if(snapshot.language!==state.language){state.code[snapshot.language]=snapshot.code;selectLanguage(snapshot.language)}
   else{state.code[snapshot.language]=snapshot.code;editor.setValue(snapshot.code);save()}
   const note=$('#save-status');if(note)note.textContent='Snapshot opened as a copy';
  }).catch(()=>{});
 }
}catch{}
// The voice client and any external automation use this small command surface.
// The editor is the single source of truth, so a spoken replace or select is
// the same operation the learner gets, including undo and draft saving.
registerCoreCommand('run',()=>{execute();return {ok:true}});
registerCoreCommand('stop',()=>{stopActiveRun();return {ok:true}});
registerCoreCommand('snapshot',()=>({ok:true,language:state.language,code:editor?.getValue?.()||'',selection:editor?.getSelection?.()||'',range:editor?.getSelectionRange?.()||null}));
if($('#save-status'))$('#save-status').textContent=restoredDraft?'Draft restored':'Starter';
accountSyncReady=true;
startPlaygroundSync({
 versions:state.versions,
 draft:{language:state.language,code:state.code[state.language],starter:content[state.language]?.starter},
 apply:applyAccountSyncState
});
if(bookHandoff){
 const row=document.createElement('div');row.className='book-handoff-banner';
 row.setAttribute('role','status');
 const copy=document.createElement('div');const title=document.createElement('strong');title.textContent='From Book Studio';
 const detail=document.createElement('span');detail.textContent=[bookHandoff.title,bookHandoff.chapter,bookHandoff.section].filter(Boolean).join(' · ')||'A listing is open in the Playground.';
 copy.append(title,detail);
 const returnUrl=typeof bookHandoff.returnUrl==='string' && /^\.\/book-studio\.html(?:\?|$)/.test(bookHandoff.returnUrl)
   ? bookHandoff.returnUrl
   : './book-studio.html'+(bookHandoff.bookId?'?book='+encodeURIComponent(bookHandoff.bookId):'');
 const back=document.createElement('a');back.href=returnUrl;back.textContent='Back to Book Studio →';
 row.append(copy,back);
 const anchor=document.querySelector('.learning-shortcuts');
 if(anchor)anchor.after(row);else document.querySelector('.layout')?.prepend(row);
}
function mountPlaygroundChrome(){
function mountChromeModules(){
 const loaded=loadPlaygroundChromeModules().catch(()=>null);
 void loaded.then(modules=>{
  if(!modules)return;
  playgroundStage=modules.mountPlaygroundStage({getEditor:()=>editor,onRun:execute,onMethods:showMethods,onFullScene:()=>{editor.openScene?.().catch(()=>{});}});
  methodDock=modules.mountMethodDock({host:methodRail,methods:learningPanel,inspector:$('#inspection')});
 });
}
$('#clear').before(historyButton);
setTimeout(async()=>{if(await latestCompilerFailure())await revealCompilerOutput();},0);
const methodExplorerHead=document.createElement('header');
methodExplorerHead.className='method-explorer-head ws-pane-head';
methodExplorerHead.innerHTML='<p class="eyebrow">LEARN AS YOU TYPE</p><h2>Method explorer</h2><p>Type a dot. Hover or use arrows.</p>';
// Keep the explorer label to one line. The shared pane-header rule owns the
// row height, padding and alignment; only display stays inline so compact
// rules that hide the header can still win.
methodExplorerHead.style.cssText='display:flex;';
const methodExplorerEyebrow=methodExplorerHead.querySelector('.eyebrow');
const methodExplorerTitle=methodExplorerHead.querySelector('h2');
const methodExplorerHint=methodExplorerHead.querySelector('p:last-child');
if(methodExplorerEyebrow)methodExplorerEyebrow.style.display='none';
if(methodExplorerTitle)methodExplorerTitle.style.cssText='margin:0;font-size:14px;line-height:1.2;white-space:nowrap;';
if(methodExplorerHint)methodExplorerHint.style.cssText='margin:0;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:9.5px;line-height:1.2;color:#cbbbe6;';
function syncMethodExplorerHint(){
 if(methodExplorerHint)methodExplorerHint.textContent=innerWidth>=900?'Type a dot. Hover or use arrows.':'Type a dot. Click for details.';
}
syncMethodExplorerHint();
window.addEventListener('resize',syncMethodExplorerHint,{passive:true});
methodRail.prepend(methodExplorerHead);

const methodsToolbarButton=document.createElement('button');
methodsToolbarButton.type='button';
methodsToolbarButton.className='text-button methods-toggle';
methodsToolbarButton.textContent='Methods';
methodsToolbarButton.title='Open the method explorer for the selected value';
methodsToolbarButton.onclick=showMethods;
const editorTools=$('.editor-panel > .editor-tools');
if(editorTools)editorTools.insertBefore(methodsToolbarButton,editorTools.querySelector('.tool-spacer')||null);
 // Compiler failures show their exact output in the saved Run card. This
 // preference expands runtime failures as well.
if(editorTools){
 const compilerMode=document.createElement('label');
 compilerMode.className='compiler-mode-toggle';
 compilerMode.title='Expand runtime diagnostics by default';
 compilerMode.style.cssText='display:inline-flex;align-items:center;gap:4px;font-size:10px;white-space:nowrap;color:inherit;';
 const compilerModeInput=document.createElement('input');
 compilerModeInput.type='checkbox';
 compilerModeInput.id='exact-compiler-messages';
 compilerModeInput.setAttribute('aria-label','Expand runtime diagnostics');
 compilerModeInput.checked=plainCompilerMessages();
 const compilerModeText=document.createElement('span');
 compilerModeText.textContent='Expand diagnostics';
 compilerMode.append(compilerModeInput,compilerModeText);
 compilerModeInput.onchange=()=>{
  setPlainCompilerMessages(compilerModeInput.checked);
  queueLivePreview();
 };
 editorTools.append(compilerMode);
 // Move the actual controls so their handlers, state and keyboard access survive.
 const more=document.createElement('button');
 more.type='button';
 more.className='text-button pad-more';
 more.textContent='Tools ▾';
 const menu=document.createElement('div');
 menu.className='pad-menu';
 menu.popover='auto';
 menu.setAttribute('aria-label','Editing tools');
 more.popoverTargetElement=menu;
 editorTools.after(menu);
 editorTools.insertBefore(more,editorTools.querySelector('.tool-spacer'));
 menu.append(...editorTools.querySelectorAll('.float-launch,#find-toggle,#indent,#format-code,.auto-indent-toggle,.format-on-enter-toggle,#copy,#download,.rust-wrap-toggle,.compiler-mode-toggle'));
 const moreTools=document.createElement('button');
 moreTools.type='button';
 moreTools.className='phone-more-tools';
 moreTools.textContent='More tools';
 moreTools.setAttribute('aria-pressed','false');
 moreTools.onclick=()=>{
   const open=document.body.classList.toggle('phone-secondary-open');
   moreTools.textContent=open?'Hide extra tools':'More tools';
   moreTools.setAttribute('aria-pressed',String(open));
   if(open)document.querySelector('#playground-editor-area ~ .studio, #playground-editor-area ~ .toolkit')?.scrollIntoView({block:'start'});
 };
 menu.append(moreTools);
 menu.addEventListener('beforetoggle',event=>{
   if(event.newState!=='open')return;
   const rect=more.getBoundingClientRect();
   menu.style.left=Math.max(8,Math.min(rect.left,innerWidth-254))+'px';
   menu.style.top=Math.max(8,Math.min(rect.bottom+5,innerHeight-410))+'px';
 });
 menu.addEventListener('click',event=>{if(event.target.closest('button'))menu.hidePopover()});
 // Keep the primary tools visible. Rehome secondary actions when the
 // panel narrows, including after the asynchronous explorer has mounted.
 const slots=new Map();
 function arrangeTools(){
   const width=editorTools.clientWidth;
   if(!width)return;
   const compact=matchMedia('(max-width:759px)').matches;
   const rules=[['.strict-review-trigger',width<730],['.scene-launch',width<662||compact],
     ['.sig-docs-button',width<395&&!compact],['.editor-view-switch',width<565||compact]];
   for(const [selector,fold] of rules){
     if(!slots.has(selector)){
       const button=editorTools.querySelector(selector);
       if(!button)continue;
       const slot=document.createComment('tool');
       button.before(slot);
       slots.set(selector,{button,slot});
     }
     const {button,slot}=slots.get(selector);
     if(!button.isConnected){slots.delete(selector);continue}
     if(fold&&button.parentElement!==menu){
       button.classList.add('overflow-tool');
       menu.insertBefore(button,moreTools);
     }else if(!fold&&button.parentElement===menu){
       button.classList.remove('overflow-tool');
       slot.after(button);
     }
   }
 }
 new ResizeObserver(arrangeTools).observe(editorTools);
 new MutationObserver(arrangeTools).observe(editorTools,{childList:true});
 arrangeTools();
 // Wait for idle so the dock and run stage chunks do not compete with the
 // runtime startup that enables the editor.
 if('requestIdleCallback' in window)requestIdleCallback(mountChromeModules,{timeout:900});
 else setTimeout(mountChromeModules,120);
}
}
// The editor and its first value paint are the critical path. The surrounding
// chrome mounts in the next frame, after the browser has had a chance to paint.
if('requestAnimationFrame' in window)requestAnimationFrame(()=>setTimeout(mountPlaygroundChrome,0));
else setTimeout(mountPlaygroundChrome,0);
// The method list stays above; the reading window below it shows the selected
// method without covering the list or opening a separate browser window.
// Built by mountSecondaryWorkspace after the first paint, because the reader is
// hidden until a method is chosen and its nodes and styles are pure startup
// cost before that point.
async function mountMethodReader(){
const methodReader=document.createElement('section');methodReader.className='method-reader';methodReader.setAttribute('aria-label','Method learning material');
const methodReaderHead=document.createElement('div');methodReaderHead.className='method-reader-head';
methodReaderTitle=document.createElement('strong');methodReaderTitle.className='method-reader-title';methodReaderTitle.textContent='Method details';
methodReaderMeta=document.createElement('span');methodReaderMeta.className='method-reader-meta';
const methodReaderNav=document.createElement('div');methodReaderNav.className='method-reader-nav';
methodReaderPrev=document.createElement('button');methodReaderPrev.type='button';methodReaderPrev.textContent='‹';methodReaderPrev.setAttribute('aria-label','Previous method');
methodReaderNext=document.createElement('button');methodReaderNext.type='button';methodReaderNext.textContent='›';methodReaderNext.setAttribute('aria-label','Next method');
methodReaderPrev.title='Previous method';methodReaderNext.title='Next method';
methodReaderNav.append(methodReaderPrev,methodReaderNext);
methodReaderHead.append(methodReaderTitle,methodReaderNav,methodReaderMeta);
methodReaderBody=document.createElement('div');methodReaderBody.className='method-reader-body';methodReaderBody.id='method-reader-body';
methodReaderEmpty=document.createElement('p');methodReaderEmpty.className='method-reader-empty';methodReaderEmpty.textContent='Choose a method to see its signature, description, and example.';
methodReaderBody.append(methodReaderEmpty);
methodReader.append(methodReaderHead,methodReaderBody);
methodReader.hidden=true;
methodRail.id='method-rail';
methodRail.append(methodReader);
const valueFlow=methodRail.querySelector('.value-flow');
if(valueFlow)methodRail.prepend(valueFlow);
const methodDetail=$('#selected-detail');
if(methodDetail){methodDetail.classList.add('method-reader-detail');methodReaderBody.append(methodDetail);}
}
// The compact split is owned by field-playground.css at every width.
let problemInitPromise=null;
function ensureProblemControl(){
 problemInitPromise ??= import('./playground-problem.js').then(({initPlaygroundProblem})=>{
  problemControl=initPlaygroundProblem({editor:()=>editor,language:()=>state.language,changeLanguage:selectLanguage,backup:captureVersion,restore:save});
  return problemControl;
 }).catch(error=>{problemInitPromise=null;throw error});
 return problemInitPromise;
}
function problemIntent(event){
 const target=event.target instanceof Element?event.target:null;
 if(target?.closest('#practice,.toolkit,.playground-problem,#problem-select,#problem-load'))ensureProblemControl();
}
document.addEventListener('pointerdown',problemIntent,true);
document.addEventListener('focusin',problemIntent,true);
if(new URLSearchParams(location.search).has('problem'))ensureProblemControl();
// The method reader, the studio shelf and the reference drawer all sit below
// the first viewport, so build them at the first sign of intent. The normal
// cold load does not parse their modules until the learner acts.
let referenceDrawer = null;
let methodReaderMounted = false;
let methodReaderPromise = null;
let studioPromise;
let referenceMounted = false;
let referencePromise = null;
function loadDeferredWorkspaceCss(){
 const link=document.querySelector('link[data-deferred]');
 const late=window.__cfRouteStyles?.ensureLazy?.() || Promise.resolve();
 const both=promise=>Promise.all([promise,late]).then(()=>{});
 if(!link)return both(Promise.resolve());
 if(deferredCssPromise)return both(deferredCssPromise);
 if(!link.disabled)return both(Promise.resolve());
 deferredCssPromise=new Promise(resolve=>{
  const done=event=>{
   link.removeEventListener('load',done);
   link.removeEventListener('error',done);
   // A failed sheet must not block the panel forever; the next intent retries.
   if(event.type==='error'){deferredCssPromise=null;link.disabled=true;}
   resolve();
  };
  link.addEventListener('load',done);
  link.addEventListener('error',done);
  link.disabled=false;
 });
 return both(deferredCssPromise);
}
function mountMethodReaderOnce(){
 if(methodReaderMounted)return methodReaderPromise || Promise.resolve();
 methodReaderMounted=true;
 methodReaderPromise=loadDeferredWorkspaceCss().then(mountMethodReader).catch(error=>{methodReaderMounted=false;methodReaderPromise=null;throw error});
 return methodReaderPromise;
}
function mountStudioOnce(){
 return studioPromise ??= loadDeferredWorkspaceCss().then(()=>import('./studio.js')).then(({initStudio})=>initStudio({language:()=>state.language,code:()=>editor.getValue(),selection:()=>editor.getSelection(),insert:code=>editor.insert(code),open:(language,code)=>{if(language!==state.language)selectLanguage(language);editor.setValue(code);state.code[state.language]=code;save();editor.focus();}})).catch(()=>{});
}
function mountReferenceOnce(){
 if(referencePromise)return referencePromise;
 referenceMounted=true;
 referencePromise=loadDeferredWorkspaceCss().then(async()=>{
  const {mountPanelDrawer}=await import('./panel-drawer.js');
  referenceDrawer = mountPanelDrawer({
   panel: document.querySelector('.side-column'),
   trigger: '#reference-toggle',
   title: 'Reference and inspector',
   eyebrow: 'PLAYGROUND · REFERENCE',
   side: 'right',
   modal: 'auto',
   initialFocus: '#search'
  });
 });
 return referencePromise;
}
function mountSecondaryWorkspace(){
 mountMethodReaderOnce();
 mountStudioOnce();
 return mountReferenceOnce();
}
function scheduleSecondaryWorkspace(){
 // The method reader is lazy: hover, focus or activate a method row first.
 let readerPending=true;
 const cleanupReader=()=>{
  document.removeEventListener('pointerover',readerIntent,true);
  document.removeEventListener('click',readerIntent,true);
  document.removeEventListener('focusin',readerIntent,true);
  document.removeEventListener('keydown',readerIntent,true);
 };
 const readerIntent=event=>{
  if(!readerPending)return;
  const target=event.target instanceof Element?event.target:null;
  if(!target?.closest('.selected-method'))return;
  readerPending=false;
  cleanupReader();
  mountMethodReaderOnce();
 };
 document.addEventListener('pointerover',readerIntent,true);
 document.addEventListener('click',readerIntent,true);
 document.addEventListener('focusin',readerIntent,true);
 document.addEventListener('keydown',readerIntent,true);
 // The studio shelf and practice lab sit below the first viewport. Mount the
 // studio only when the learner interacts with them. In particular, a setup
 // tab click or a method click must not pull in the tutor/offline graph.
 let studioQueued=false;
 const cleanupStudio=()=>{
  document.removeEventListener('pointerdown',studioIntent,true);
  document.removeEventListener('click',studioIntent,true);
  document.removeEventListener('keydown',studioIntent,true);
  document.removeEventListener('focusin',studioIntent,true);
 };
 const studioIntent=event=>{
  if(studioQueued)return;
  const target=event.target instanceof Element?event.target:null;
  if(!target?.closest('.toolkit, #ai-studio, .studio-page, .rail a[href^="#"]'))return;
  studioQueued=true;
  cleanupStudio();
  void mountStudioOnce();
 };
 document.addEventListener('pointerdown',studioIntent,true);
 document.addEventListener('click',studioIntent,true);
 document.addEventListener('keydown',studioIntent,true);
 document.addEventListener('focusin',studioIntent,true);
}
scheduleSecondaryWorkspace();

// Activate the nearest section as the user moves through the tool shelf.
// Reference opens a drawer, so it does not take over the page location.
const shelfLinks = [...document.querySelectorAll('.rail a[href^="#"]:not([href="#reference"])')];
const shelfSections = shelfLinks.map(item => document.querySelector(item.hash));
for (const link of shelfLinks.slice(1)) {
  link.addEventListener('click', async event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    // The first click can mount the studio above the target and move the AI panel into a tab.
    await mountStudioOnce();
    if (link.hash === '#ai-studio') document.querySelector('.studio-tabs [data-tab="ai"]')?.click();
    if (location.hash !== link.hash) location.hash = link.hash;
    else document.querySelector(link.hash)?.scrollIntoView({block:'start'});
    updateShelfLocation();
  });
}
function updateShelfLocation() {
  let current = shelfLinks[0];
  shelfSections.forEach((section, index) => {
    if (!section?.getClientRects().length) return;
    const {top,bottom} = section.getBoundingClientRect();
    if (top < innerHeight * .35 && bottom > 56) current = shelfLinks[index];
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 2 &&
        location.hash === shelfLinks[index].hash && top < innerHeight && bottom > 56) current = shelfLinks[index];
  });
  for (const item of shelfLinks) {
    if (item.classList.contains('active') === (item === current)) continue;
    item.classList.toggle('active', item === current);
    if (item === current) item.setAttribute('aria-current', 'location');
    else item.removeAttribute('aria-current');
  }
}
window.addEventListener('scroll', updateShelfLocation, {passive:true});
window.addEventListener('hashchange', updateShelfLocation);
updateShelfLocation();
document.querySelector('.rail a[href="#reference"]')?.addEventListener('click', event => {
  event.preventDefault();
  loadDeferredWorkspaceCss().then(() => mountSecondaryWorkspace()).then(() => referenceDrawer?.open()).catch(()=>{});
});

// The page intentionally renders before paying for a runtime. Warm the session
// worker only when the learner focuses the editor or presses Run, not on every
// visit. A reader who only looks at the page should not download or keep a full
// language runtime in memory.
let runtimeWarmQueued = false;
function isRuntimeIntent(target){
 return target instanceof Element && Boolean(target.closest('#editor, #run, .code-editor, .code-input'));
}
function warmRuntimeAfterIntent(event){
 if(!isRuntimeIntent(event.target))return;
 if(runtimeWarmQueued)return;
 if(!['javascript','ruby'].includes(state.language))return;
 runtimeWarmQueued = true;
 if(worker || booting || activeRun || queuedRun)return;
 ensureWorker();
}
const warmWorkspace = document.querySelector('.workspace');
warmWorkspace?.addEventListener('keydown', warmRuntimeAfterIntent, {passive:true});
warmWorkspace?.addEventListener('focusin', warmRuntimeAfterIntent, {passive:true});

// OPS03: offline runtime availability. The Files workspace and Playground share
// the same readiness controller from pwa.js; the Playground uses it to gate Run
// so offline users never get a run control that cannot start.
function currentRuntimeAvailability(language=state.language){
 try{
  const controller=offlineReadiness||window.__cfOfflineReadiness||null;
  return controller?.availability?.(language)||null;
 }catch{return null}
}
function runtimeBlocked(){
 const info=currentRuntimeAvailability();
 return Boolean(info && info.available===false);
}
function syncRuntimeAvailabilityUI(){
 const info=currentRuntimeAvailability();
 if(!info || !runButton)return;
 const offline=typeof navigator!=='undefined' && navigator.onLine===false;
 const blocked=info.available===false;
 runButton.dataset.runtimeAvailable=String(info.available);
 runButton.dataset.availabilityMode=String(info.mode||'');
 runButton.dataset.offline=String(offline);
 if(blocked){
  runButton.disabled=true;
  runButton.setAttribute('aria-disabled','true');
  renderPlaygroundStatus(offline?'offline':'failed',{cause:info.reason||(offline?'This runtime is not available offline.':'This runtime is unavailable.')});
  offlineNoteShowing=true;
  return;
 }
 runButton.removeAttribute('aria-disabled');
 const busy=Boolean(activeRun||queuedRun||pending||booting);
 if(!busy)setRunBusy(false);
 if(info.reason && info.mode==='remote')runButton.title=info.reason;
 else runButton.removeAttribute('title');
 if(offline){
  $('#execution-note').textContent='Offline · '+(info.label||'Runtime')+(info.available?' is ready.':'');
  offlineNoteShowing=true;
 }else if(offlineNoteShowing){
  $('#execution-note').textContent=freshExecutionNote(state.language);
  offlineNoteShowing=false;
 }
}
function ensureOfflineReadiness(){
 if(offlineReadiness)return Promise.resolve(offlineReadiness);
 if(window.__cfOfflineReadiness){offlineReadiness=window.__cfOfflineReadiness;return Promise.resolve(offlineReadiness);}
 return import('./offline-readiness.js').then(({getOfflineReadiness})=>{
  if(!offlineReadiness){
   const fetchImpl=typeof fetch==='function'?fetch.bind(globalThis):null;
   offlineReadiness=window.__cfOfflineReadiness||getOfflineReadiness({window,document,navigator,fetchImpl});
   window.__cfOfflineReadiness=offlineReadiness;
   if(!offlineReadiness.state?.initialized)void offlineReadiness.refresh();
  }
  return offlineReadiness;
 }).catch(()=>null);
}
window.__cfRuntimeAvailability=language=>currentRuntimeAvailability(language);
addEventListener('cf:offline-readiness',()=>syncRuntimeAvailabilityUI());
addEventListener('online',()=>syncRuntimeAvailabilityUI());
addEventListener('offline',()=>syncRuntimeAvailabilityUI());
void ensureOfflineReadiness().then(()=>syncRuntimeAvailabilityUI());
syncRuntimeAvailabilityUI();
