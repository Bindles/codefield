import {activeEditor} from '../src/active-editor.js';
import {lazyCoach} from './lazy-coach.js';
import {BRAIN_EVENT,brainActions,publishBrainState,proposalSource,changeSummary,applyReviewedProposal,nudgeEligible} from './brain-model.js';
import {ambientTaskForLabel} from './ai-ambient.js';

const style=document.createElement('link'); style.rel='stylesheet';
style.href=new URL('./brain.css?v=20261221-1',import.meta.url).href; document.head.append(style);
let evidence=null;
const mode=()=>location.pathname.includes('learn')?'lesson':location.pathname.includes('problem')||location.pathname.includes('practice')?'practice':'playground';
function pageContext() {
  const editor=activeEditor();
  const title=document.querySelector('#problem-title,.lesson-main h1,main h1')?.textContent || document.title.replace(/Codefield second display.*/,'Codefield second display');
  const headings=[...document.querySelectorAll('main h2,main h3')].filter(e=>e.getClientRects().length).slice(0,8).map(e=>e.textContent.trim()).join(' · ');
  const method=document.querySelector('.method-reader-title')?.textContent || '';
  const boardSummary=document.querySelector('main .board-status')?.textContent;
  const boardState=boardSummary?[...document.querySelectorAll('main p.sr-only')].map(node=>node.textContent).join('\n'):'';
  const boardControls=boardSummary?[...document.querySelectorAll('main input:not([type=password]):not([type=file]),main select')].map(node=>({control:node.getAttribute('aria-label') || node.labels?.[0]?.textContent?.trim() || node.name,value:node.type==='checkbox'?node.checked:node.value})).filter(row=>row.control).slice(0,24):[];
  const interfaceNote=boardSummary?'This is a VISUAL SCENE CONFIGURATION workspace. No source-code editor is required. Help with the selected script and its visible parameter controls. The output field contains observed UI values, not program execution. Suggest one concrete adjustment to an existing named control; do not ask the user to paste implementation source.':'';
  return {mode:mode(),title,language:editor?.getLanguage() || document.querySelector('#language')?.value || '',code:editor?.getValue() || '',selection:editor?.getSelection() || '',output:evidence?.output || (boardState?{scene:boardState,controls:boardControls}:'') || document.querySelector('#output')?.textContent?.slice(-6000) || '',details:`Current page: ${location.pathname.split('/').pop() || 'Playground'}\nVisible sections: ${headings}\nSelected reference: ${method}\n${interfaceNote}`};
}
function ensureCoach() {
  if (!window.codefieldCoach) lazyCoach({fallback:true,context:pageContext,insert:text=>activeEditor()?.insert(text)});
  return window.codefieldCoach;
}
// Brain loads on first use. If the learner already has a failed run on screen,
// read that visible result so opening Help still explains the actual mistake.
function domFailureEvidence() {
  const node = document.querySelector('.checkpoint-result.fail, .checkpoint-result.error, .practice-program-output.error, .practice-output-panel .error, #output.error, .result-panel.fail');
  if (!node) return null;
  const text = String(node.innerText || node.textContent || '').replace(/\r\n?/g, '\n').trim();
  if (!text || !/SyntaxError|Error|Exception|Traceback|panic:|error\[|unexpected|unterminated|missing|is not defined/i.test(text)) return null;
  const editor = activeEditor();
  const title = document.querySelector('#problem-title,.lesson-main h1,main h1')?.textContent?.trim() || document.title;
  return {kind: 'error', code: editor?.getValue() || '', output: {error: text}, title, host: node};
}
function focusContext(state=evidence) {
  const context=pageContext();
  if (!state) return context;
  const code = state.code ?? context.code;
  const stale=state.code!==undefined && state.code!==context.code;
  return {...context,code,output:state.output || context.output,details:[context.details,state.title || '',state.kind==='start'?'No run result is asserted. Help the learner get started.':stale?'The code was edited after this captured result. Treat the failure as previous evidence and compare it with the current source.':'Captured result is from this source.'].join('\n')};
}
async function askAction(action,goal='',state=evidence,options) {
  const coach=ensureCoach();
  await coach.open();
  return coach.ask(action.prompt+(goal.trim()?`\nMy goal: ${goal.trim().slice(0,2000)}`:''),action.label,focusContext(state),ambientTaskForLabel(action.label),options);
}

export async function explainBrainTrace(step) {
  const coach = ensureCoach();
  await coach.open();
  const context = {
    ...pageContext(), code: step.source, selection: step.codeLine,
    output: {values: step.values, output: step.output, condition: step.condition},
    details: `Recorded step ${step.index} on line ${step.line}. Event: ${step.event}.`
  };
  return coach.ask('Explain the selected execution step and why the observed values changed. Give me one thing to check on the next step. Treat unobserved behavior as unknown.',
    'Explain this trace step', context, 'explain', {offline: !coach.connection().includeCode});
}
function button(label,action,className='') {
  const node=document.createElement('button');node.type='button';node.textContent=label;node.className=className;node.onclick=action;return node;
}
function openBrain() {
  const existing=document.querySelector('#brain-menu');
  if(existing){existing.showModal();return;}
  const state = evidence || domFailureEvidence();
  if (state) evidence = state;
  const dialog=document.createElement('dialog');dialog.id='brain-menu';dialog.className='brain-dialog';
  dialog.setAttribute('aria-labelledby','brain-menu-title');
  const header=document.createElement('header');
  const title=document.createElement('h2');title.id='brain-menu-title';title.textContent='Let’s keep moving';
  header.append(title,button('Close · Esc',()=>dialog.close()));
  const subtitle=document.createElement('p');subtitle.textContent=`Brain · ${pageContext().title}`;
  const label=document.createElement('label');label.textContent='What are you trying to do? (optional)';
  const goal=document.createElement('textarea');goal.rows=2;goal.placeholder='Describe your goal or what feels confusing…';label.append(goal);
  const actions=document.createElement('div');actions.className='brain-action-grid';
  const choices=brainActions(mode(),state?.kind);
  for(const [index,action] of choices.entries()) {
    const item=button(action.label,async()=>{
      item.disabled=true;
      try{dialog.close();await askAction(action,goal.value,state);}catch(e){window.codefieldCoach?.notify?.(e.message,true);}finally{item.disabled=false;}
    },index===0?'brain-primary':'');
    actions.append(item);
  }
  const options=document.createElement('div');options.className='brain-connection-actions';
  options.append(button('◎ Use offline coach',async()=>{
    dialog.close();
    try { await askAction(choices[0],goal.value,state,{offline:true}); }
    catch (error) { window.codefieldCoach?.notify?.(error.message,true); }
  }),button('⚙ Choose model',async()=>{
    dialog.close();
    try { await ensureCoach().setup(); }
    catch (error) { window.codefieldCoach?.notify?.(error.message,true); }
  }));
  const note=document.createElement('small');note.textContent='The offline coach reads the workspace in your browser. Use Share code with provider to send that context to your selected model.';
  dialog.append(header,subtitle,label,actions,options,note);document.body.append(dialog);
  dialog.addEventListener('close',()=>dialog.remove(),{once:true});dialog.showModal();goal.focus();
}

// The help card is an offer, not an interruption. A failed run gets NUDGE_DELAY
// of quiet so the learner can read the message and think; writing in the editor
// cancels the offer entirely. The card is a fixed corner pill mounted on <body>:
// it takes no height from a rail, so it cannot shrink or cover the result it is
// about, and it cannot be born inside a hidden tab.
const NUDGE_DELAY = 12000;
let nudgeTimer = 0;
let nudgeState = null;
const liveNudges = () => document.querySelectorAll('.brain-nudge[data-brain-live]');
function cancelNudge() {
  clearTimeout(nudgeTimer);
  nudgeTimer = 0;
  nudgeState = null;
}
function clearNudges() {
  cancelNudge();
  for (const card of liveNudges()) card.remove();
}
function nudgeHost(state) {
  const host = state.host;
  return host instanceof HTMLElement && host.isConnected ? host : null;
}
function renderNudge(state) {
  if (!nudgeHost(state)) return;
  for (const old of liveNudges()) old.remove();
  const card = document.createElement('section');
  card.className = 'brain-nudge';
  card.setAttribute('aria-label', 'Brain next step');
  // Appears seconds after the last action: announce it instead of showing up
  // silently for a screen reader.
  card.setAttribute('role', 'status');
  card.dataset.brainLive = '1';
  card.dataset.brainKind = state.kind;
  card.brainCode = state.code;
  const title = document.createElement('strong');
  title.textContent = state.kind === 'error' ? '✦ Walk through this error?'
    : state.kind === 'mismatch' ? '✦ Compare expected and actual?'
      : '✦ Change applied. Check it next.';
  const copy = document.createElement('p');
  copy.textContent = state.kind === 'error' || state.kind === 'mismatch'
    ? 'Read the result first. The walkthrough can wait.'
    : 'Run it, then check the result.';
  const actions = document.createElement('div');
  if (state.kind === 'applied') actions.append(button('Run this change', () => { const run = [...document.querySelectorAll('#run,#test-run,[data-core-run]')].find(node => node.getClientRects().length && !node.disabled); if (run) run.click(); else copy.textContent = 'Use the Run action in your workspace when it is ready.'; }));
  if (typeof state.undo === 'function') {
    const undo = button('Undo AI change', () => { try { state.undo(); undo.disabled = true; title.textContent = '✦ AI change undone'; copy.textContent = 'Your previous code is restored. Run it whenever you’re ready.'; } catch (error) { copy.textContent = error.message; undo.disabled = true; } });
    actions.append(undo);
  }
  // One action. A 400px-tall offer with three buttons is another interruption.
  for (const action of (state.kind === 'applied' ? [] : brainActions(mode(), state.kind).slice(0, 1))) {
    const item = button(action.label, async () => { item.disabled = true; try { await askAction(action, '', state); } catch (e) { copy.textContent = e.message; } finally { item.disabled = false; } });
    actions.append(item);
  }
  const dismiss = button('Not now', () => card.remove(), 'brain-dismiss');
  card.append(title, copy, actions, dismiss);
  document.body.append(card);
}
function offerNudge(state) {
  cancelNudge();
  for (const old of liveNudges()) old.remove();
  // rustc already explains the failure. A timed offer to re-explain it would
  // sit on top of the diagnostic the learner is reading.
  if (!nudgeEligible(state) || !nudgeHost(state)) return;
  // A failure waits for a full read; a plan offer after opening a problem or
  // applying a change is a confirmation, so it comes sooner.
  // No unprompted card on opening a problem; the Brain button stays available.
  if (state.kind === 'start') return;
  const delay = state.kind === 'error' || state.kind === 'mismatch' ? NUDGE_DELAY : 900;
  nudgeState = state;
  nudgeTimer = setTimeout(() => {
    nudgeTimer = 0;
    if (nudgeState === state) renderNudge(state);
  }, delay);
}
// Typing is the learner working it out. Silence the pending offer instead of
// interrupting a thought that is already in progress.
document.addEventListener('input', event => {
  if (!event.target?.closest?.('.code-editor, textarea, input, [contenteditable]')) return;
  cancelNudge();
  // Also retract an offer that already appeared: writing is the learner taking
  // over, and the card must not sit on top of the result while they do.
  for (const card of liveNudges()) card.remove();
}, true);

document.addEventListener(BRAIN_EVENT,event=>{
  const state=event.detail;
  if(!state || !['error','mismatch','success','applied','start'].includes(state.kind))return;
  evidence=state;
  if(state.compilerFailure){clearNudges();return;}
  if(['success','error','mismatch'].includes(state.kind))for(const card of document.querySelectorAll('.brain-nudge[data-brain-kind="applied"]')){
    if(card.brainCode===state.code)card.querySelector('p').textContent=state.kind==='success'?'The latest run completed. Inspect the output and check edge cases.':'The latest check still reports a problem. Inspect the result or ask the Brain for the next step.';
  }
  // Success needs no help card; it just cleared the old one.
  if(state.kind==='success'){clearNudges();return;}
  offerNudge(state);
});

// Review uses the real editor API. A source change or editor switch invalidates
// the proposal; applying is one normal undoable edit and never executes it.
export function reviewBrainChange(suggestion) {
  const target=activeEditor();
  if(!target)throw Error('Open an editor before reviewing a code change.');
  const source=target.getValue(),range=target.getSelectionRange();
  const dialog=document.createElement('dialog');dialog.className='brain-dialog brain-review';
  // The panel holds a live textarea. A native modal dialog makes everything
  // outside inert, which kills the editor's focus (and its caret) before the
  // change is applied, so review is an open, aria-hidden dialog instead.
  dialog.setAttribute('aria-modal','false');
  dialog.setAttribute('aria-labelledby','brain-review-title');
  const header=document.createElement('header'),title=document.createElement('h2');title.id='brain-review-title';title.textContent='Review the proposed code';
  header.append(title,button('Close · Esc',()=>dialog.close()));
  const label=document.createElement('label');label.textContent='Apply to';
  const scope=document.createElement('select');scope.setAttribute('aria-label','Change scope');
  if(range.start===range.end){const choose=new Option('Choose where to apply this code','');choose.disabled=true;choose.selected=true;scope.append(choose);}
  scope.append(new Option(range.start===range.end?'Insert at caret':'Replace selected code','selection'),new Option('Replace the entire file','document'));
  label.append(scope);
  const summary=document.createElement('p'),columns=document.createElement('div');columns.className='brain-review-columns';
  const current=document.createElement('pre'),proposed=document.createElement('pre');current.setAttribute('aria-label','Current file');proposed.setAttribute('aria-label','Proposed file');current.textContent=source;
  proposed.id='brain-review-preview';scope.id='brain-review-scope';
  columns.append(current,proposed);
  let next='';const paint=()=>{if(!scope.value){proposed.textContent=suggestion;summary.textContent='Choose whether to insert this snippet or replace the file.';return;}next=proposalSource(source,range,suggestion,scope.value);proposed.textContent=next;const diff=changeSummary(source,next);summary.textContent=`${diff.removed} lines replaced · ${diff.added} proposed lines. Review the full file before applying.`;};
  paint();
  const status=document.createElement('p');status.setAttribute('role','status');
  const apply=button('Apply reviewed change',()=>{
    if(!scope.value)return;
    try{if(!applyReviewedProposal(target,activeEditor(),source,next)){status.textContent='This suggestion does not change the file.';return;}}
    catch(error){status.textContent=error.message;apply.disabled=true;return;}
    dialog.close();
    publishBrainState({kind:'applied',code:next,title:'A reviewed AI suggestion was applied. Run it to verify behavior.',host:document.querySelector('.core-tools') || document.querySelector('#editor')?.parentElement,undo:()=>applyReviewedProposal(target,activeEditor(),next,source)});
  },'brain-primary');
  apply.id='brain-review-apply';
  apply.disabled=!scope.value;scope.onchange=()=>{paint();apply.disabled=!scope.value;};
  const warning=document.createElement('small');warning.textContent='AI suggestions can be wrong. This applies code only; use Run or Run examples to check it. Undo restores your previous edit.';
  dialog.append(header,label,summary,columns,status,apply,warning);document.body.append(dialog);
  const closeReview=()=>{dialog.close();dialog.remove();};
  dialog.querySelector('header button').onclick=closeReview;
  dialog.addEventListener('keydown',event=>{if(event.key==='Escape'){event.stopPropagation();closeReview();}},true);
  dialog.addEventListener('close',()=>dialog.remove(),{once:true});
  dialog.show();scope.focus();
}

function mount() {
  if(location.pathname.endsWith('/demo.html') && new URLSearchParams(location.search).get('record')==='1')return;
  if(!document.querySelector('#brain-launch') && !document.querySelector('[data-ws-dock]')) {
    const launch=button('✦ Help me move forward',openBrain,'brain-launch');
    launch.id='brain-launch';launch.title='Brain actions · Alt + /';
    launch.setAttribute('aria-haspopup','dialog');document.body.append(launch);
  }
  const header=document.querySelector('body > header');
  const existingToggle=document.querySelector('#coach-toggle');if(existingToggle)existingToggle.textContent='✦ Brain';
  if(header && !document.querySelector('#coach-toggle')){const toggle=button('✦ Brain',()=>ensureCoach().open(),'coach-toggle');toggle.id='coach-toggle';header.append(toggle);}
  // Page-specific coaches keep their richer context; other routes get a shared
  // fallback after their synchronous initialization has completed.
  setTimeout(()=>ensureCoach(),0);
}
document.addEventListener('keydown',event=>{if(event.altKey && event.key==='/'){event.preventDefault();openBrain();}});
window.codefieldBrain=Object.freeze({open:openBrain,help:()=>{const state=evidence||domFailureEvidence();if(state)evidence=state;return askAction(brainActions(mode(),state?.kind)[0],'',state);},review:reviewBrainChange});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
