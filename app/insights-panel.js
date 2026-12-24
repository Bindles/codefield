if (globalThis.__cfRouteStyles?.ensureLazy) await globalThis.__cfRouteStyles.ensureLazy();
import {codeInsights} from './code-insights.js';
import {analyzeOverview,overviewDashboard,signalsView} from './insights-overview.js';
import {lineOverview} from './line-overview.js';
import {inferVariables} from '../src/inference.js';
import {expressionPreview} from '../src/method-preview.js';
import {createTraceView} from '../src/trace-view.js';
import {analyzeXrayFlow, xrayBindingNames} from './xray-flow.js';

// This panel never evaluates the learner's code. Trace data is supplied by its host.
export function mountInsights(host,language,getEditor,getObservation){
  const root=document.createElement('section');root.className='insights-panel';root.setAttribute('aria-label','Code insights');
  root.innerHTML='<div class="insights-heading"><strong>Code insights</strong><span class="insights-health" data-tone="good">—</span><span class="insights-summary"></span><span class="insights-position"></span></div><div class="insights-tabbar"><button type="button" class="insights-tab-scroll insights-tab-prev" aria-label="Previous insight views" hidden>‹</button><div class="insights-tabs" role="tablist" aria-label="Insight views"></div><button type="button" class="insights-tab-scroll insights-tab-next" aria-label="More insight views" hidden>›</button></div><div class="insights-body" role="tabpanel"></div>';
  const pad = host.querySelector('.editor-preview-layout') || host.querySelector('.code-editor');
  if (pad) pad.after(root);
  else host.append(root);
  // Skip the 180 ms input rebuild while the panel is detached, collapsed or
  // offscreen. The dirty flag replays the latest state when it returns.
  let panelVisible = true,
      panelDirty = false,
      visibilityObserver = null;
  const panelReady = () => !document.hidden && root.isConnected && root.getClientRects().length > 0;
  const flushInsights = () => {
    if (!panelDirty || !panelVisible || !panelReady()) return;
    panelDirty = false;
    render();
  };
  // Every rebuild goes through the same visibility gate, including trace
  // updates. A hidden or offscreen panel only records that it is stale.
  const requestRender = () => {
    if (!panelVisible || !panelReady()) { panelDirty = true; return; }
    panelDirty = false;
    render();
  };
  if ('IntersectionObserver' in window) {
    visibilityObserver = new IntersectionObserver(entries => {
      const entry = entries.find(candidate => candidate.target === root);
      if (!entry) return;
      panelVisible = entry.isIntersecting;
      if (panelVisible) flushInsights();
    }, {rootMargin: '120px'});
    visibilityObserver.observe(root);
  }
  const visibleAgain = () => { if (!document.hidden) flushInsights(); };
  document.addEventListener('visibilitychange', visibleAgain);
  const tabs=root.querySelector('.insights-tabs'),body=root.querySelector('.insights-body'),tabPrev=root.querySelector('.insights-tab-prev'),tabNext=root.querySelector('.insights-tab-next');
  const names=['Overview','X-Ray','Terminal','Signals','Execution','Code structure','Dissect','Chains','Trace','Skills','Edit','Appearance'];
  let active=names[0],steps=[],index=0,onStep=null,marker=0,timer,renderRevision=0,traceView=null,disposeView=()=>{},pinnedFlow=null,focusFlow=null;
  const terminalHost=document.createElement('div');terminalHost.className='insights-terminal';terminalHost.hidden=true;
  let terminalApi=null,terminalLoading=false,terminalFailed=false,focusTerminal=false,refocusTab=false;
  const slug=name=>name.toLowerCase().replace(/\s+/g,'-');
  const lineKinds=[
    ['comment',/^(?:\/\/|#|\/\*|\*|--)/],
    ['function',/\b(?:def|function|fn|class|struct|impl|module|interface)\b/],
    ['branch',/\b(?:if|elif|else|unless|match|case|when|switch|try|catch|rescue)\b/],
    ['loop',/\b(?:for|while|loop|each|map|filter|reduce|times)\b/],
    ['return',/\b(?:return|yield|break|next|continue)\b/],
    ['output',/^\s*(?:puts|print|console\.|printf|println|echo|p\s)/],
    ['assign',/(?<![=!<>])=(?!=|>)/],
    ['call',/\.[A-Za-z_]\w*/]
  ];
  const kindMarks={assign:'←',branch:'?',loop:'↻',function:'ƒ',return:'↩',output:'▸',comment:'#',call:'·',plain:'·'};
  const classify=text=>{const line=text.trim();if(!line)return 'gap';const found=lineKinds.find(([,pattern])=>pattern.test(line));return found?found[0]:'plain';};
  body.id='insights-view';
  const expand=document.createElement('button');
  expand.type='button';expand.className='insights-expand';expand.textContent='Expand';expand.setAttribute('aria-expanded','false');expand.setAttribute('aria-label','Expand Code insights');
  const syncExpandedSize=()=>{
    const area=root.closest('.editor-area'),open=root.classList.contains('insights-expanded'),wasExpanded=area?.classList.contains('is-insights-expanded');
    area?.classList.toggle('is-insights-expanded',open);
    area?.style.removeProperty('grid-template-rows');root.style.removeProperty('height');
    if(!open){
      /* Chrome keeps the old used grid sizes after an inline/class removal.
         A synchronous no-paint flush makes the compact layout take effect. */
      if(area&&wasExpanded){area.style.setProperty('grid-template-rows','none','important');void area.offsetHeight;area.style.removeProperty('grid-template-rows');}
      return;
    }
    // Desktop practice reserves the same CSS height in the shell and the dock.
    if(root.id==='practice-insights' && matchMedia('(min-width:761px)').matches){
      root.style.removeProperty('height');
      return;
    }
    // Playground tracks are sized in CSS, including the expanded state.
    if(area && document.body.classList.contains('playground-page'))return;
    if(matchMedia('(min-width:1200px)').matches&&area)area.style.setProperty('grid-template-rows','42px clamp(280px, 32dvh, 360px) minmax(440px, 56dvh) 0px','important');
    else root.style.setProperty('height','min(70dvh, 720px)','important');
  };
  window.addEventListener('resize',syncExpandedSize);
  function syncTerminalLaunchState(){
    for(const launch of document.querySelectorAll('#cf-term-launch')) launch.setAttribute('aria-expanded',String(active==='Terminal'));
    if(!document.body.classList.contains('playground-page'))return;
    const visible=active==='Terminal' && root.classList.contains('insights-expanded');
    document.querySelector('[data-ws-dock-action="terminal"]')?.setAttribute('aria-expanded',String(visible));
  }
  expand.onclick=()=>{
    const open=root.classList.toggle('insights-expanded');
    syncExpandedSize();
    expand.textContent=open?'Compact':'Expand';expand.setAttribute('aria-expanded',String(open));expand.setAttribute('aria-label',(open?'Compact':'Expand')+' Code insights');
    syncTerminalLaunchState();
    if(open)requestAnimationFrame(()=>root.scrollIntoView({block:'nearest'}));
  };
  root.querySelector('.insights-heading').append(expand);
  const historyPreference={};
  const replay={};
  let themes=null,themePromise=null,charts=null,chartsPromise=null;
  function loadThemes(){
    themePromise ??= import('./theme-editor.js').then(module=>{themes=module.themeEditor(host);return themes;}).catch(error=>{themePromise=null;throw error;});
    return themePromise;
  }
  function loadCharts(){
    chartsPromise ??= import('./value-charts.js').then(module=>{charts=module;return charts;}).catch(error=>{chartsPromise=null;throw error;});
    return chartsPromise;
  }
  const make=(tag,text,cls)=>{const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(cls)node.className=cls;return node;};
  function button(text,action){const node=make('button',text);node.type='button';node.onclick=action;return node;}
  function syncTabScroll(){
    const max=Math.max(0,tabs.scrollWidth-tabs.clientWidth),overflow=max>4;
    tabPrev.hidden=tabNext.hidden=!overflow;
    if(!overflow)return;
    tabPrev.disabled=tabs.scrollLeft<=1;
    tabNext.disabled=tabs.scrollLeft>=max-1;
  }
  function selectTab(name){if(name!=='Terminal')focusTerminal=false;active=name;refocusTab=tabs.contains(document.activeElement);render();}
  function tabbar(){tabs.replaceChildren();for(const name of names){const b=button(name,()=>selectTab(name));b.id='insights-tab-'+slug(name);b.setAttribute('role','tab');b.setAttribute('aria-controls','insights-view');b.setAttribute('aria-selected',String(name===active));b.tabIndex=name===active?0:-1;b.title=name+' view';tabs.append(b);if(name===active&&tabs.dataset.ready==='1')requestAnimationFrame(()=>{tabs.scrollTo({left:Math.max(0,b.offsetLeft-(tabs.clientWidth-b.offsetWidth)/2),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});syncTabScroll();});}tabs.dataset.ready='1';
    if(refocusTab){refocusTab=false;document.getElementById('insights-tab-'+slug(active))?.focus({preventScroll:true});}
    requestAnimationFrame(syncTabScroll);
  }
  tabs.addEventListener('scroll',syncTabScroll,{passive:true});
  window.addEventListener('resize',syncTabScroll);
  tabPrev.addEventListener('click',()=>tabs.scrollBy({left:-Math.max(150,tabs.clientWidth*.7),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'}));
  tabNext.addEventListener('click',()=>tabs.scrollBy({left:Math.max(150,tabs.clientWidth*.7),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'}));
  tabs.addEventListener('keydown',event=>{const buttons=[...tabs.querySelectorAll('[role=tab]')],at=buttons.indexOf(document.activeElement);if(at<0)return;let next=-1;if(event.key==='ArrowRight')next=(at+1)%buttons.length;else if(event.key==='ArrowLeft')next=(at-1+buttons.length)%buttons.length;else if(event.key==='Home')next=0;else if(event.key==='End')next=buttons.length-1;if(next<0)return;event.preventDefault();buttons[next].click();});
  function render(){
    disposeView();disposeView=()=>{};
    const revision=++renderRevision;tabbar();body.replaceChildren();const editor=getEditor();if(!editor)return;const source=editor.getValue();
    const inferred=[...inferVariables(source,source.length,language)];
    const overview=analyzeOverview(source,language,inferred);
    const health=root.querySelector('.insights-health');
    if(health){health.textContent=overview.score+' · '+overview.grade.label;health.dataset.tone=overview.grade.tone;}
    const summary=root.querySelector('.insights-summary');
    if(summary){const count=(n,word)=>n+' '+word+(n===1?'':'s');summary.textContent=count(overview.lines,'line')+' · '+count(overview.bindings,'name')+' · '+count(overview.functions,'def');summary.title=overview.codeLines+' code · '+overview.commentLines+' comments · '+overview.blankLines+' blank · '+overview.loops+' loops · '+overview.branches+' branches · '+overview.returns+' returns';}
    const caret=editor.getCaret();
    const before=source.slice(0,caret);
    root.querySelector('.insights-position').textContent='Ln '+before.split('\n').length+' · Col '+(caret-before.lastIndexOf('\n'));
    body.dataset.view=slug(active);
    body.classList.toggle('is-xray-view',active==='X-Ray');
    body.setAttribute('aria-labelledby','insights-tab-'+slug(active));
    root.classList.toggle('is-shell-view',active==='Terminal');
    root.classList.toggle('is-visual-view',active==='X-Ray');
    syncTerminalLaunchState();
    if(active==='Terminal'){renderTerminal();return;}
    if(active==='X-Ray'){renderXRay(source,inferred,overview);return;}
    if(active==='Execution'){
      if(language==='python')import('./python-replay.js').then(({pythonReplay})=>{if(active==='Execution' && revision===renderRevision)pythonReplay(body,editor,replay);});
      else import('./execution-explorer.js').then(({executionExplorer})=>{if(active==='Execution' && revision===renderRevision){const cleanup=executionExplorer(body,editor,replay,language);if(typeof cleanup==='function')disposeView=cleanup;}});
    }
    else if(active==='Overview'){
      const focus=lineOverview(editor,language,inferred,getObservation?.());
      body.append(overviewDashboard({editor,analysis:overview,focus}));
    } else if(active==='Signals'){
      body.append(signalsView({editor,analysis:overview}));
    } else if(active==='Code structure'){
      const analysis=codeInsights(source),entries=Object.entries(analysis.counts).filter(([,count])=>count>0);
      const chart=make('div',undefined,'insights-structure');
      const pie=make('div',undefined,'insights-donut');let offset=0;
      const colors=['var(--cf-a993ff,#a993ff)','var(--cf-e98fba,#e98fba)','var(--cf-69cbb7,#69cbb7)','var(--cf-f3bc76,#f3bc76)','var(--cf-78acf7,#78acf7)','var(--cf-8a96ab,#8a96ab)'];
      const segments=entries.map(([name,count],i)=>{const start=offset;offset+=100*count/analysis.total;return colors[i%colors.length]+' '+start+'% '+offset+'%';});
      pie.style.background=segments.length?'conic-gradient('+segments.join(',')+')':'var(--cf-293243,#293243)';
      pie.setAttribute('role','img');pie.setAttribute('aria-label',entries.map(([name,count])=>name+': '+count).join(', ') || 'No tokens');
      pie.append(make('span',analysis.total+' tokens'));chart.append(pie);
      const legend=make('div',undefined,'insights-legend');
      entries.forEach(([name,count],i)=>{const row=make('div'),dot=make('i');dot.style.background=colors[i%colors.length];row.append(dot,make('span',name),make('strong',String(count)));legend.append(row);});
      chart.append(legend);body.append(chart);
      body.append(make('p','Lexical estimate · counts are not measures of code quality.','insights-note'));
    } else if(active==='Dissect'){
      const vars=inferred;body.append(make('p',`${overview.lines} lines · ${vars.length} inferred bindings`,'insights-note'));
      const list=make('div',undefined,'insights-items');for(const [name,type] of vars.slice(0,30)){list.append(button(name+' · '+type,()=>editor.find(name)));}if(!vars.length)list.append(make('p','Add a simple assignment to see inferred names here.'));body.append(list,make('p','Types are inferred from source and can be uncertain. Select a name to find it in the editor.','insights-note'));
    } else if(active==='Chains'){
      const lines=source.split('\n'),at=source.slice(0,editor.getCaret()).split('\n').length-1,line=(lines[at] || '').trim();const chain=line.match(/\b[A-Za-z_]\w*(?:\.[A-Za-z_]\w*[!?]?(?:\(\))?)+/);
      if(chain){const flow=make('div',undefined,'insights-flow');for(const part of chain[0].split('.'))flow.append(make('span',part));body.append(flow);const offset=source.split('\n').slice(0,at).reduce((n,s)=>n+s.length+1,0)+lines[at].length;const predicted=expressionPreview(source,offset,language);body.append(make('p',predicted?'Predicted result: '+JSON.stringify(predicted.after):'Select a method in autocomplete for available descriptions and previews.','insights-note'));}
      else body.append(make('p','Place the cursor on a method chain, such as word.chars.tally, to see its steps.'));
      body.append(make('p','Chain order comes from source text; it is not an execution trace.','insights-note'));
    } else if(active==='Trace'){
      if(!steps.length){body.append(make('p','Trace snapshots appear here when this workspace provides them.'));return;}
      index=Math.max(0,Math.min(index,steps.length-1));if(traceView && steps[index]?.id)traceView.selectIndex(index);const step=(traceView && steps[index]?.id ? traceView.selectedStep() : null) || steps[index];body.append(make('strong',`Step ${index+1} of ${steps.length}${step.line?' · line '+step.line:''} · ${step.event}`));
      if(step.story)body.append(make('p',step.story,'insights-trace-story'));
      const controls=make('div',undefined,'insights-controls');controls.append(button('← Previous',()=>onStep?.(Math.max(0,index-1))),button('Next →',()=>onStep?.(Math.min(steps.length-1,index+1))));const input=make('input');input.type='number';input.min='1';input.placeholder='Line';input.value=marker || '';input.setAttribute('aria-label','Replay marker line');input.onchange=()=>{marker=Math.max(0,Number(input.value)||0);};controls.append(input,button('Next marker',()=>{const next=steps.findIndex((entry,i)=>i>index&&entry.line===marker);if(next>=0)onStep?.(next);else{const note=root.querySelector('.insights-marker');if(note)note.textContent='No later recorded step at that line.';}}));body.append(controls,make('p','Markers navigate recorded steps; they do not pause execution.','insights-note insights-marker'));
      const chartSteps=steps.map(item=>({line:item.line,variables:(item.snapshot?.vars || item.variables || []).map(value=>({name:value.name,value:value.display ?? value.value}))}));
      if(charts)body.append(charts.traceCharts(chartSteps,index,next=>onStep?.(next),historyPreference));
      else{body.append(make('p','Loading trace charts…','insights-note'));loadCharts().then(()=>{if(active==='Trace')render();}).catch(()=>{});}
      if(step.changes?.length){const changes=make('div',undefined,'insights-items');for(const change of step.changes.slice(0,6))changes.append(make('span',change.path+' '+((change.before?.display)??'—')+' → '+((change.after?.display)??'—')));body.append(changes);}
      const values=make('div',undefined,'insights-items');for(const value of step.snapshot?.vars || step.variables || [])values.append(make('span',value.name+' = '+(value.display ?? value.value)));body.append(values);
    } else if(active==='Skills') {
      body.append(make('p','Build your path · mark the concepts you have practiced on this device.','insights-note'));const topics=['Values & variables','Conditions','Loops','Collections','Functions','Problem solving'];const tree=make('div',undefined,'insights-skills');let saved=[];try{saved=JSON.parse(localStorage.getItem('codefield.insight.skills.'+language)||'[]');if(!Array.isArray(saved))saved=[];}catch{}
      topics.forEach((topic,i)=>{const label=make('label'),check=make('input');check.type='checkbox';check.checked=saved.includes(i);check.onchange=()=>{saved=check.checked?[...new Set([...saved,i])]:saved.filter(v=>v!==i);try{localStorage.setItem('codefield.insight.skills.'+language,JSON.stringify(saved));}catch{}};label.append(check,make('span',topic));tree.append(label);});body.append(tree,make('p','Self-reported progress · stored in this browser.','insights-note'));
    } else if(active==='Edit') {
      body.append(make('p','Find text, replace a selected match, or jump to a line.','insights-note'));
      const controls=make('div',undefined,'insights-edit'),find=make('input'),replacement=make('input'),line=make('input'),status=make('p','','insights-note');
      find.type='search';find.placeholder='Find';find.setAttribute('aria-label','Find code');replacement.type='text';replacement.placeholder='Replace with';replacement.setAttribute('aria-label','Replacement text');line.type='number';line.min='1';line.placeholder='Line';line.setAttribute('aria-label','Go to line');
      controls.append(find,button('Previous',()=>{status.textContent=find.value && editor.find(find.value,true)?'Match selected.':'No match found.';}),button('Next',()=>{status.textContent=find.value && editor.find(find.value)?'Match selected.':'No match found.';}),replacement,button('Replace',()=>{if(!find.value || editor.getSelection().toLocaleLowerCase()!==find.value.toLocaleLowerCase()){status.textContent='Find and select the match first.';return;}editor.insert(replacement.value);status.textContent='Replaced selection. Undo can restore it.';}),line,button('Go',()=>{const lines=editor.getValue().split('\n'),n=Number(line.value);if(!Number.isInteger(n)||n<1||n>lines.length){status.textContent='Enter a valid line number.';return;}const position=lines.slice(0,n-1).reduce((sum,item)=>sum+item.length+1,0);editor.selectRange(position,position);status.textContent='Moved to line '+n+'.';}));body.append(controls,status);
    } else {
      if(themes)themes.render(body);
      else{body.append(make('p','Loading appearance controls…','insights-note'));loadThemes().then(()=>{if(active==='Appearance')render();}).catch(()=>{});}

    }
  }
  function renderTerminal(){
    body.append(terminalHost);terminalHost.hidden=false;
    if(terminalApi){
      if(focusTerminal){focusTerminal=false;requestAnimationFrame(()=>{if(active==='Terminal'&&terminalHost.isConnected)terminalApi.focus();});}
      return;
    }
    if(terminalFailed){terminalHost.replaceChildren(make('p','The shell did not start. Reload the page and try again.','insights-note'));return;}
    if(terminalLoading){terminalHost.textContent='Starting the shell…';return;}
    terminalLoading=true;terminalHost.textContent='Starting the shell…';
    import('./code-terminal.js').then(({mountTerminal})=>{
      terminalLoading=false;terminalHost.replaceChildren();
      terminalApi=mountTerminal({host:terminalHost});
      if(focusTerminal&&active==='Terminal'&&terminalHost.isConnected){focusTerminal=false;terminalApi.focus();}
    }).catch(()=>{
      terminalLoading=false;terminalFailed=true;terminalHost.replaceChildren();
      terminalHost.append(make('p','The shell did not start. Reload the page and try again.','insights-note'));
    });
  }

  function openTerminalView(){
    const area=root.closest('.editor-area');
    // Write hides Code insights. Selecting Terminal from the shared dock or
    // Ctrl + ` leaves Write so the shell tab is visible in that single-pane view.
    if(area?.dataset.wsView==='single') area.querySelector('.ws-pane-switch [data-ws-view-action="split"]')?.click();
    if(root.closest('#playground-editor-area')){
      if(matchMedia('(min-width:1100px)').matches && document.documentElement.dataset.focus==='on')document.querySelector('.focus-toggle')?.click();
      // The compact panel hides its body, including the Terminal tab. Expand it
      // on every size so selecting Terminal always reveals the shell.
      if(!root.classList.contains('insights-expanded'))expand.click();
    }
    root.scrollIntoView({block:'nearest'});
    focusTerminal=true;
    if(active==='Terminal'&&terminalApi){terminalApi.focus();focusTerminal=false;return;}
    active='Terminal';render();
    requestAnimationFrame(()=>root.scrollIntoView({block:'nearest'}));
  }

  function escapeFlow(text){return String(text).replace(/[.*+?^${}()|[\]\\]/g,'\\$&');}
  function lineStartAt(text,line){return text.split('\n').slice(0,Math.max(0,line-1)).reduce((sum,row)=>sum+row.length+1,0);}
  function wordAt(text,caret){
    const left=(text.slice(0,caret).match(/[A-Za-z_$][\w$]*$/)||[''])[0];
    const right=(text.slice(caret).match(/^[\w$]*/)||[''])[0];
    return left+right;
  }
  function linePercent(line,total){return total<=1?50:3+((line-1)/(total-1))*94;}
  function loopNames(source){
    const names=[],add=raw=>names.push(...xrayBindingNames(raw));
    for(const match of source.matchAll(/\bfor\s*\(\s*(?:(?:const|let|var)\s+)?(\[[^\]]*\]|\{[^}]*\}|[A-Za-z_$][\w$]*)\s+(?:of|in)\b/g))add(match[1]);
    for(const match of source.matchAll(/\bfor\s+(?:(?:const|let|var)\s+)?([A-Za-z_$][\w$]*(?:\s*,\s*[A-Za-z_$][\w$]*)*)\s+in\b/g))add(match[1]);
    for(const match of source.matchAll(/\bfor\s*\(\s*(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=/g))add(match[1]);
    return [...new Set(names)];
  }
  function loopReceivers(source){
    const names=[];
    for(const match of source.matchAll(/\b([A-Za-z_$][\w$]*)\s*\.\s*(?:each(?:_with_index|_with_object|_char|_byte|_line|_index|_key|_value)?|map|flat_map|select|filter|reject|reduce|inject|times|upto|downto|step|forEach|collect)\b/g))names.push(match[1]);
    for(const match of source.matchAll(/\bfor\s+(?:\([^)]*\)|[^:;\n]+?)\s+(?:in|of)\s+([A-Za-z_$][\w$]*)\b/g))names.push(match[1]);
    return [...new Set(names)];
  }
  function parameterNames(source){
    const names=[],add=text=>names.push(...xrayBindingNames(text));
    for(const match of source.matchAll(/(?:\(([^()]*)\)|([A-Za-z_$][\w$]*))\s*=>/g))add(match[1]??match[2]??'');
    for(const match of source.matchAll(/\b(?:function|def|fn)\s+[A-Za-z_]\w*\s*\(([^)]*)\)/g))add(match[1]);
    for(const match of source.matchAll(/\|([^|\n]+)\|/g))add(match[1]);
    return [...new Set(names)];
  }
  function literalType(lines,name){
    const matcher=new RegExp('(?:^|[^A-Za-z0-9_$])'+escapeFlow(name)+'\\s*=(?!=|>)\\s*(.*)$');
    for(const line of lines){
      const hit=matcher.exec(line);if(!hit)continue;
      const value=hit[1].trim();
      if(/^\[/.test(value))return 'Array';
      if(/^\{/.test(value))return 'Hash';
      if(/^["'\u0060]/.test(value))return 'String';
      if(/^-?\d/.test(value))return 'Integer';
      if(/^(?:true|false)\b/.test(value))return 'Boolean';
      return '';
    }
    return '';
  }
  function buildFlow(source,inferred){
    const lines=source.split('\n'),vars=[],seen=new Set();
    const masked=source.replace(/(["'\u0060])(?:\\.|(?!\1)[^\\])*\1|\/\/[^\n]*|\/\*[\s\S]*?\*\/|#[^\n]*/g,match=>match.replace(/[^\n]/g,' '));
    const known=new Set(inferred.map(([name])=>name));
    const params=parameterNames(masked).filter(name=>!known.has(name));
    const loops=loopNames(masked).filter(name=>!known.has(name)&&!params.includes(name));
    const receivers=loopReceivers(masked).filter(name=>!known.has(name)&&!params.includes(name)&&!loops.includes(name));
    const candidates=[...inferred,...params.map(name=>[name,'param']),...loops.map(name=>[name,'loop']),...receivers.map(name=>[name,literalType(lines,name)])];
    for(const [name,type] of candidates){
      if(seen.has(name)||vars.length>=7)continue;seen.add(name);
      const pattern=new RegExp('(^|[^A-Za-z0-9_$])'+escapeFlow(name)+'(?![A-Za-z0-9_$])','g');
      const hits=[],counts=new Map();
      for(const match of masked.matchAll(pattern)){
        const position=match.index+(match[1]?match[1].length:0),line=source.slice(0,position).split('\n').length;
        hits.push({position,line});counts.set(line,(counts.get(line)||0)+1);
      }
      if(!hits.length)continue;
      const byLine=[...counts.keys()].sort((a,b)=>a-b);
      const definition=new RegExp('(?:^|[^A-Za-z0-9_$])(?:const|let|var|local|val|auto|def|fn)?\\s*'+escapeFlow(name)+'\\s*(?::[^=\\n]+)?=(?!=|>)');
      const defLine=byLine.find(line=>definition.test(lines[line-1]))||byLine[0];
      vars.push({name,type,color:['#9fe8cd','#c9b6ff','#f3bc76','#e98fba','#78acf7','#69cbb7','#ff9dae'][vars.length%7],hits,counts,byLine,defLine,param:type==='param',unused:hits.length===1&&defLine===byLine[0]});
    }
    return {lines,vars};
  }
  function describeFlow(lines,kinds,vars,methods){
    const parts=[],named=new Set(vars.map(value=>value.name)),known=methods.filter(name=>!named.has(name));
    if(kinds.has('function'))parts.push('builds a function');
    if(kinds.has('loop'))parts.push('walks through values');
    if(kinds.has('branch'))parts.push('chooses a path');
    if(known.length)parts.push('uses '+known.slice(0,2).join(' and '));
    if(kinds.has('output'))parts.push('prints a result');
    if(kinds.has('return'))parts.push('returns a result');
    if(!parts.length)parts.push(`works through ${lines.length} ${lines.length===1?'line':'lines'}`);
    return 'This code '+parts.slice(0,3).join(', then ')+'.';
  }
  function nextMove(source,lines,kinds,flow){
    const unused=flow.vars.find(value=>value.unused);
    if(unused)return {line:unused.defLine,text:unused.param?`${unused.name} is a parameter that is never used. Remove it or use it.`:`${unused.name} is set but never used. Remove it or use it.`};
    const seen=new Map();
    for(let i=0;i<lines.length;i++){
      const key=lines[i].trim();
      if(key.length<16||/^[{}()\[\],;]+$/.test(key)||/^(end|else|try|finally|do)$/.test(key))continue;
      if(seen.has(key))return {line:i+1,text:`Lines ${seen.get(key)} and ${i+1} repeat. Use a loop or a helper.`};
      seen.set(key,i+1);
    }
    const deep=lines.findIndex(line=>line.trim()&&line.match(/^\s*/)[0].replace(/\t/g,'  ').length>=6);
    if(deep>=0)return {line:deep+1,text:`Line ${deep+1} is nested deep. Pull one step out.`};
    const long=lines.findIndex(line=>line.length>96);
    if(long>=0)return {line:long+1,text:`Line ${long+1} is long. Split it into smaller steps.`};
    if(lines.length>4&&!kinds.has('return')&&!kinds.has('output')&&!kinds.has('branch'))return {line:lines.length,text:'No return yet. Name the result so the next step can use it.'};
    return null;
  }
  function renderXRay(source,inferred,overview){
    const editor=getEditor();if(!editor)return;
    const lines=source.split('\n'),kinds=lines.map(classify),flow=buildFlow(source,inferred),flowAnalysis=analyzeXrayFlow(source,flow.vars);
    const analysis=codeInsights(source);
    const roleInfo=name=>flowAnalysis.byName[name]||{writes:[],reads:[],sources:[],dependents:[]};
    const roleLines=value=>[...new Set([...roleInfo(value.name).writes,...roleInfo(value.name).reads])].sort((a,b)=>a-b);
    const visibleVars=flow.vars.filter(value=>roleLines(value).length>0);
    const trackedVars=visibleVars.length?visibleVars:flow.vars;
    const caret=editor.getCaret(),caretLine=source.slice(0,caret).split('\n').length;
    const cursorName=trackedVars.find(value=>value.name===wordAt(source,caret))?.name||null;
    const auto=trackedVars.slice().sort((a,b)=>roleLines(b).length-roleLines(a).length||b.hits.length-a.hits.length)[0]?.name||null;
    const selected=pinnedFlow&&trackedVars.some(value=>value.name===pinnedFlow)?pinnedFlow:(cursorName||auto);
    const active=trackedVars.find(value=>value.name===selected)||null;
    const status=pinnedFlow&&active?'locked on '+active.name:cursorName&&active?'following '+active.name:active?'showing '+active.name:'place the cursor on a name';
    const links=trackedVars.reduce((sum,value)=>sum+Math.max(0,roleLines(value).length-1),0);
    const jumpTo=(line,name)=>{
      const start=lineStartAt(source,line);
      const wanted=name?flow.vars.find(value=>value.name===name):null;
      const hit=wanted?.hits.find(item=>item.line===line) || flow.vars.flatMap(value=>value.hits).filter(item=>item.line===line).sort((a,b)=>a.position-b.position)[0];
      const at=hit?hit.position:start;
      pinnedFlow=null;editor.selectRange(at,at);editor.focus?.();render();
    };
    const wrap=make('div',undefined,'xray');
    const head=make('div',undefined,'xray-head'),copy=make('div',undefined,'xray-copy');
    const kicker=make('span',undefined,'xray-kicker');kicker.title='Updates as you type. Static map, not an execution trace.';kicker.append(make('i'),make('span','LIVE X-RAY'));
    copy.append(kicker,make('p',describeFlow(lines,new Set(kinds),flow.vars,analysis.methods),'xray-story'));
    const badge=make('div',undefined,'xray-badge');badge.append(make('strong',String(links)),make('span',links===1?'link':'links'));
    head.append(copy,badge);wrap.append(head);
    const facts=make('div',undefined,'xray-facts');
    for(const [value,label] of [[overview.lines,'line'], [trackedVars.length,'value'], [kinds.filter(kind=>kind==='loop').length,'loop'], [kinds.filter(kind=>kind==='branch').length,'branch']]){
      const fact=make('span',undefined,'xray-fact');fact.append(make('b',String(value)),label==='branch'?(value===1?'branch':'branches'):label+(value===1?'':'s'));facts.append(fact);
    }
    wrap.append(facts);
    if(trackedVars.length){
      const lanes=make('div',undefined,'xray-lanes');lanes.setAttribute('aria-label','Value paths. Each row is one value and each dot is a line where it appears.');
      const laneHead=make('div',undefined,'xray-lanes-head');const follow=make('span',status,'xray-follow');follow.setAttribute('aria-live','polite');laneHead.append(make('span','VALUE PATHS'),follow);
      lanes.append(laneHead);
      for(const value of trackedVars.slice(0,6)){
        const roles=roleInfo(value.name),distinct=roleLines(value);
        const lane=make('div',undefined,'xray-lane'+(value===active?' is-active':''));lane.style.setProperty('--flow',value.color);lane.title=`${distinct.length} ${distinct.length===1?'line':'lines'} · ${roles.writes.length} ${roles.writes.length===1?'write':'writes'} · ${roles.reads.length} ${roles.reads.length===1?'read':'reads'}`;
        const label=make('button',undefined,'xray-lane-label');label.type='button';label.setAttribute('aria-pressed',String(value===active));label.title='Follow '+value.name;
        label.append(make('i',undefined,'xray-lane-dot'),make('span',value.name),make('small',value.type));
        label.onclick=()=>{pinnedFlow=pinnedFlow===value.name?null:value.name;focusFlow=value.name;render();};
        const track=make('div',undefined,'xray-track'),rail=make('i',undefined,'xray-rail');
        const first=linePercent(distinct[0]??1,lines.length),last=linePercent(distinct.at(-1)??1,lines.length);
        rail.style.left=first+'%';rail.style.right=(100-last)+'%';if(first===last)rail.hidden=true;
        track.append(rail);
        for(const line of distinct){
          const count=value.counts.get(line)||1;
          const written=roles.writes.includes(line),read=roles.reads.includes(line);
          const dot=make('button',undefined,'xray-dot'+(line===value.defLine?' is-def':' is-use')+(written?' is-write':'')+(read?' is-read':'')+(written&&read?' is-both':''));
          dot.type='button';dot.style.left=linePercent(line,lines.length)+'%';
          const role=written&&read?'reads and writes':written?(line===value.defLine?'starts':'writes'):'reads';
          dot.title='Line '+line+' · '+role+' '+value.name+(count>1?' · '+count+' mentions':'');
          dot.setAttribute('aria-label',role[0].toUpperCase()+role.slice(1)+' '+value.name+' on line '+line+(count>1?', '+count+' mentions':'')+'. Jump to line.');
          dot.onclick=()=>jumpTo(line,value.name);
          track.append(dot);
        }
        lane.append(label,track,make('span',String(distinct.length),'xray-lane-count'));lanes.append(lane);
      }
      if(trackedVars.length>6)laneHead.append(make('span','+'+(trackedVars.length-6),'xray-more'));
      wrap.append(lanes);
    } else {
      const empty=make('div',undefined,'xray-empty');empty.append(make('strong','No named values yet.'),make('p','Add a value such as count = 0 to start a path.'));wrap.append(empty);
    }
    const activeInfo=active?(flowAnalysis.byName[active.name]||{writes:[],reads:[],sources:[],dependents:[]}):null;
    if(active&&activeInfo){
      const tracked=new Set(trackedVars.map(value=>value.name));
      const sources=activeInfo.sources.filter(name=>tracked.has(name));
      const dependents=activeInfo.dependents.filter(name=>tracked.has(name));
      const connections=make('section',undefined,'xray-connections');
      connections.setAttribute('aria-label','Value connections for '+active.name);
      const connHead=make('div',undefined,'xray-conn-head');
      connHead.append(make('span','CAUSAL FLOW'),make('span',sources.length+' '+(sources.length===1?'source':'sources')+' · '+dependents.length+' '+(dependents.length===1?'feed':'feeds'),'xray-conn-summary'));
      connections.append(connHead);
      const side=(title,names,emptyText,kind)=>{
        const sideNode=make('div',undefined,'xray-conn-side is-'+kind);
        sideNode.append(make('small',title));
        const chips=make('div',undefined,'xray-conn-chips');
        if(names.length){
          for(const name of names){
            const sourceVariable=flow.vars.find(value=>value.name===name);
            const chip=make('button',name,'xray-conn-chip');chip.type='button';
            chip.style.setProperty('--flow',sourceVariable?.color||'#c9b6ff');
            const relation=(flowAnalysis.edges||[]).find(edge=>kind==='sources'?(edge.from===name&&edge.to===active.name):(edge.from===active.name&&edge.to===name));
            chip.title=(kind==='sources'?'Follow '+name+', a source for '+active.name:'Follow '+name+', which '+active.name+' feeds')+(relation?' · line '+relation.line+' ('+relation.kind+')':'');
            chip.setAttribute('aria-label',chip.title);
            chip.onclick=()=>{pinnedFlow=name;focusFlow=name;render();};
            chips.append(chip);
          }
        } else chips.append(make('span',emptyText,'xray-conn-none'));
        sideNode.append(chips);
        return sideNode;
      };
      const center=make('div',undefined,'xray-conn-node');
      const centerMark=make('i',undefined,'xray-conn-mark');centerMark.style.setProperty('--flow',active.color);
      center.append(centerMark,make('code',active.name));
      center.setAttribute('aria-label','Active value '+active.name);
      const track=make('div',undefined,'xray-conn-track');
      const leftArrow=make('span','→','xray-conn-arrow'),rightArrow=make('span','→','xray-conn-arrow');
      leftArrow.setAttribute('aria-hidden','true');rightArrow.setAttribute('aria-hidden','true');
      track.append(side('BUILT FROM',sources,'starts here','sources'),leftArrow,center,rightArrow,side('FEEDS',dependents,'not used again','dependents'));
      connections.append(track);
      wrap.append(connections);
    }
    if(active&&activeInfo){
      const stops=roleLines(active).map(line=>active.hits.find(hit=>hit.line===line)||{line,position:lineStartAt(source,line)});
      const trail=make('div',undefined,'xray-trail');
      const trailHead=make('div',undefined,'xray-trail-head');
      const trailMeta=make('span',undefined,'xray-trail-meta');
      trailMeta.append(make('span',stops.length+(stops.length===1?' stop':' stops'),'xray-trail-count'),make('span',activeInfo.writes.length+' '+(activeInfo.writes.length===1?'write':'writes')+' · '+activeInfo.reads.length+' '+(activeInfo.reads.length===1?'read':'reads'),'xray-trail-roles'));
      trailHead.append(make('span','TRAIL · '+active.name),trailMeta);trail.append(trailHead);
      for(const hit of stops.slice(0,8)){
        const kind=kinds[hit.line-1],text=(lines[hit.line-1]||'').trim();
        const written=activeInfo.writes.includes(hit.line),read=activeInfo.reads.includes(hit.line);
        const label=kind==='return'?'returns':written?(hit.line===active.defLine?(kind==='loop'?'loops':'starts'):'updates'):read?(kind==='branch'?'checks':'reads'):kind==='loop'?'loops':kind==='branch'?'checks':'uses';
        const row=make('button',undefined,'xray-trail-row');row.type='button';row.setAttribute('aria-label','Line '+hit.line+', '+label+': '+text);
        row.append(make('span',String(hit.line),'xray-trail-line'),make('span',label,'xray-trail-kind'),make('code',text.slice(0,120)||' '),make('span',(active.counts.get(hit.line)||1)>1?'×'+active.counts.get(hit.line):'','xray-trail-times'));
        row.onclick=()=>jumpTo(hit.line,active.name);trail.append(row);
      }
      wrap.append(trail);
    }
    const map=make('div',undefined,'xray-map');map.setAttribute('role','group');map.setAttribute('aria-label','Code line map. Click a line to jump.');
    const activeLines=active?new Set(roleLines(active)):null;
    for(const [index,text] of lines.slice(0,120).entries()){
      const kind=kinds[index];
      if(kind==='gap'){map.append(make('div',undefined,'xray-line is-gap'));continue;}
      const cleaned=text.trim(),row=make('button',undefined,'xray-line');row.type='button';row.dataset.kind=kind;
      const onLine=Boolean(activeLines&&activeLines.has(index+1));
      if(active){row.classList.toggle('is-flow',onLine);row.classList.toggle('is-muted',!onLine);if(onLine)row.style.setProperty('--flow',active.color);}
      if(index+1===caretLine){row.classList.add('is-cursor');row.setAttribute('aria-current','true');}
      row.setAttribute('aria-label','Line '+(index+1)+', '+kind+': '+cleaned);
      row.append(make('span',String(index+1),'xray-line-no'),make('span',kindMarks[kind]||'·','xray-line-role'),make('code',cleaned.slice(0,180)||' '));
      const marks=make('span',undefined,'xray-line-marks');
      for(const value of trackedVars){
        const valueInfo=flowAnalysis.byName[value.name],writes=Boolean(valueInfo?.writes.includes(index+1)),reads=Boolean(valueInfo?.reads.includes(index+1));
        if(!writes&&!reads)continue;
        const mark=make('i',undefined,'xray-mark'+(writes?' is-write':'')+(reads?' is-read':''));mark.style.setProperty('--flow',value.color);mark.title=value.name+(writes&&reads?' · reads and writes':writes?' · writes':' · reads');mark.setAttribute('aria-hidden','true');marks.append(mark);if(marks.children.length>=4)break;
      }
      row.append(marks);
      row.onclick=()=>jumpTo(index+1);
      map.append(row);
    }
    if(lines.length>120)map.append(make('p','Showing the first 120 lines.','xray-more'));
    wrap.append(map);
    const move=nextMove(source,lines,new Set(kinds),flow);
    if(move){const action=make('button',undefined,'xray-move');action.type='button';action.append(make('span','NEXT','xray-move-key'),make('span',move.text),make('span','→','xray-move-arrow'));action.onclick=()=>jumpTo(move.line);wrap.append(action);}
    else{const clear=make('div',undefined,'xray-ok');clear.append(make('span','✓','xray-ok-mark'),make('span','Shape is clear. Follow a path to check every value.'));wrap.append(clear);}
    body.append(wrap);
    if(focusFlow){const target=[...wrap.querySelectorAll('.xray-lane-label')].find(node=>node.querySelector('span')?.textContent===focusFlow);focusFlow=null;if(target)target.focus({preventScroll:true});}
  }

  function ownsEvent(target){
    const area=root.closest('.editor-area');
    return area?target.closest('.editor-area')===area:host.contains(target);
  }
  function schedule(event){
    if(!ownsEvent(event.target))return;
    if(event.target.closest?.('#reset')){clearTimeout(timer);timer=setTimeout(()=>{if(!panelVisible||!panelReady()){panelDirty=true;return;}render();},60);return;}
    if(!event.target.matches('.code-input'))return;
    clearTimeout(timer);
    timer=setTimeout(()=>{
      if(!panelVisible||!panelReady()){
        panelDirty=true;
        return;
      }
      if(['X-Ray','Overview','Signals','Code structure','Dissect','Chains'].includes(active))render();
      else {
        const editor=getEditor();if(!editor)return;
        const before=editor.getValue().slice(0,editor.getCaret());
        root.querySelector('.insights-position').textContent='Ln '+before.split('\n').length+' · Col '+(editor.getCaret()-before.lastIndexOf('\n'));
      }
    },180);
  }
  document.addEventListener('input',schedule);document.addEventListener('keyup',schedule);document.addEventListener('click',schedule);
  if(document.body.classList.contains('playground-page'))window.__codefieldInsightsOpenTerminal=openTerminalView;
  render();
  return {element:root,setTrace(next,selected,handler){steps=next || [];index=selected || 0;onStep=handler || onStep;traceView=steps.length?createTraceView({steps},{selectedId:steps[index]?.id}):null;if(active==='Trace')requestRender();},selectTraceStep(next){index=Math.max(0,Math.min(steps.length-1,Number(next)||0));if(active==='Trace')requestRender();},destroy(){disposeView();clearTimeout(timer);visibilityObserver?.disconnect();document.removeEventListener('visibilitychange',visibleAgain);panelDirty=false;document.removeEventListener('input',schedule);document.removeEventListener('keyup',schedule);document.removeEventListener('click',schedule);window.removeEventListener('resize',syncTabScroll);window.removeEventListener('resize',syncExpandedSize);if(window.__codefieldInsightsOpenTerminal===openTerminalView)delete window.__codefieldInsightsOpenTerminal;const area=root.closest('.editor-area');area?.classList.remove('is-insights-expanded');area?.style.removeProperty('grid-template-rows');root.style.removeProperty('height');root.remove();}};
}
