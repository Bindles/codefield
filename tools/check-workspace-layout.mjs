// Usage: node tools/check-workspace-layout.mjs http://127.0.0.1:8765
import {checkWorkspace} from './workspace-browser.mjs';

await checkWorkspace(async({assert,base,goto,ev,page,until,clean,sleep})=>{
  async function resize(width,height){
    await page('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
    await sleep(280);
    assert.equal(await ev('document.documentElement.scrollWidth<=document.documentElement.clientWidth+1'),true,'Page overflow at '+width);
  }
  const hit=async selector=>{
    const pos=await ev("(()=>{const e=document.querySelector("+JSON.stringify(selector)+");e.scrollIntoView({block:'nearest',behavior:'instant'});const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()");
    assert.ok(Number.isFinite(pos?.x)&&pos.y>0,'No visible target '+selector);
    return pos;
  };
  const mouse=(type,pos)=>page('Input.dispatchMouseEvent',{type,...pos,button:'left',buttons:type==='mouseReleased'?0:1,clickCount:1});
  const click=async selector=>{
    const p=await hit(selector);
    await mouse('mousePressed',p);
    await mouse('mouseReleased',p);
  };
  // Practice has its own collapsible rail, covered by practice-rail-check.
  for(const [route,selector] of [['index','.editor-panel'],['projects','.files-explorer'],['learn','.lesson-pane'],['language-reference','.lr-reader']]){
    const url=base+'/app/'+route+'.html';
    await goto(url);
    await until("!!document.querySelector('.pane-grip:not([hidden])')");
    const width=()=>ev("document.querySelector('"+selector+"').getBoundingClientRect().width");
    const start=await width();
    const p=await hit('.pane-grip'),moved={...p,x:p.x+25};
    await mouse('mousePressed',p);await mouse('mouseMoved',moved);await mouse('mouseReleased',moved);
    await sleep(350);
    const changed=await width();
    assert.ok(changed>start+18,route+' drag '+start+' to '+changed);
    clean();
    await goto(url);
    if(route==='index'){await until("document.documentElement.dataset.cfHydrated==='1' && !!document.querySelector('.pane-grip:not([hidden])')");await sleep(500);}
    assert.ok(Math.abs(await width()-changed)<3,route+' restore');
    await ev("document.querySelector('.pane-grip').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter'}))");
    await sleep(200);
    assert.ok(Math.abs(await width()-start)<3,route+' reset');
    clean();
    console.log(route+' drag, reload and reset passed');
  }
  // Practice has its own collapsible rail (covered by practice-rail-check);
  // here check the editor/results split when the coding view is open.
  const practiceUrl=base+'/app/problems-v2.html?p=two-sum';
  const openPractice=async()=>{
    await goto(practiceUrl);
    if(!(await ev("document.body.classList.contains('practice-problem-open')"))){
      await until("!!document.querySelector('#quick-code')");
      await click('#quick-code');
    }
    await until("document.body.classList.contains('practice-problem-open')");
  };
  await openPractice();
  {
    const width=()=>ev("document.querySelector('.practice-pad-column').getBoundingClientRect().width");
    const start=await width();
    const p=await hit('.pane-grip'),moved={...p,x:p.x+25};
    await mouse('mousePressed',p);await mouse('mouseMoved',moved);await mouse('mouseReleased',moved);
    await sleep(350);
    const changed=await width();
    assert.ok(changed>start+18,'practice drag '+start+' to '+changed);
    clean();
    await openPractice();
    assert.ok(Math.abs(await width()-changed)<3,'practice restore');
    await ev("document.querySelector('.pane-grip').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter'}))");
    await sleep(200);
    assert.ok(Math.abs(await width()-start)<3,'practice reset');
    clean();
    console.log('practice drag, reload and reset passed');
  }

  // Shared pane hooks and surfaces on Learn and Practice.
  await resize(1440,900);
  await sleep(250);
  {
    const p=await ev(`(() => {
      const q=s=>document.querySelector(s), has=(s,...c)=>c.every(x=>q(s)?.classList.contains(x));
      const st=s=>{const el=q(s), c=getComputedStyle(el);return {top:c.borderTopWidth,topColor:c.borderTopColor,right:c.borderRightWidth,radius:c.borderRadius,position:c.position}};
      return {hooks:{list:has('.problem-list-panel','ws-pane'),statement:has('.statement','ws-pane'),workbench:has('.workbench','ws-pane'),body:has('.statement-body','ws-pane-body'),grid:has('.practice-display','ws-pane-grid'),rail:has('.practice-result-rail','ws-pane'),pad:has('.practice-pad-column','ws-pane','ws-pane--inset'),result:has('.practice-result-rail > .practice-result-pane:not([hidden])','ws-pane','ws-pane--inset')},list:st('.problem-list-panel'),statement:st('.statement'),workbench:st('.workbench'),rail:st('.practice-result-rail'),pad:st('.practice-pad-column'),result:st('.practice-result-rail > .practice-result-pane:not([hidden])')};
    })()`);
    assert.ok(Object.values(p.hooks).every(Boolean),'Practice panes use shared hooks: '+JSON.stringify(p.hooks));
    assert.deepEqual(p.list,{top:'2px',topColor:'rgb(152, 235, 209)',right:'1px',radius:'12px',position:'static'});
    assert.deepEqual(p.statement,{top:'2px',topColor:'rgb(212, 188, 255)',right:'1px',radius:'12px',position:'relative'});
    assert.deepEqual(p.workbench,{top:'2px',topColor:'rgb(255, 165, 114)',right:'1px',radius:'12px',position:'relative'});
    assert.deepEqual(p.rail,{top:'2px',topColor:'rgb(165, 210, 255)',right:'1px',radius:'12px',position:'relative'});
    assert.deepEqual(p.pad,{top:'1px',topColor:'rgb(43, 48, 56)',right:'1px',radius:'9px',position:'relative'});
    assert.deepEqual(p.result,{top:'1px',topColor:'rgb(43, 48, 56)',right:'1px',radius:'9px',position:'relative'});
  }
  await resize(390,844);
  await sleep(350);
  {
    const mobile=await ev(`(() => {
      const q=s=>document.querySelector(s);
      const st=s=>{const e=q(s), c=getComputedStyle(e); return {display:c.display,top:c.borderTopWidth,topColor:c.borderTopColor,radius:c.borderRadius,position:c.position}};
      return {workbench:st('.problem-grid > .workbench'),pad:st('.practice-pad-column')};
    })()`);
    assert.equal(mobile.workbench.display,'flex','Practice code view visible at 390: '+JSON.stringify(mobile));
    assert.equal(mobile.workbench.top,'2px','Practice phone workbench keeps the shared edge');
    assert.equal(mobile.workbench.topColor,'rgb(255, 165, 114)');
    assert.equal(mobile.workbench.radius,'12px');
    assert.equal(mobile.pad.top,'1px');
    assert.equal(mobile.pad.radius,'9px');
    await ev("document.querySelector('[data-practice-tab=study]').click()");
    await sleep(350);
    const study=await ev(`(() => { const e=document.querySelector('.statement'), c=getComputedStyle(e); return {display:c.display,top:c.borderTopWidth,topColor:c.borderTopColor,radius:c.borderRadius,position:c.position}; })()`);
    assert.equal(study.display,'flex','Practice study view visible at 390: '+JSON.stringify(study));
    assert.equal(study.top,'2px','Practice phone statement keeps the shared edge');
    assert.equal(study.topColor,'rgb(212, 188, 255)');
    assert.equal(study.radius,'12px');
    assert.equal(study.position,'static');
  }
  await resize(1440,900);
  await goto(base+'/app/learn.html');
  await until("document.readyState==='complete' && !!document.querySelector('.learn-shell.ws-frame .lesson-pane.ws-pane--flush')");
  await sleep(600);
  {
    const l=await ev(`(() => {
      const q=s=>document.querySelector(s), has=(s,...c)=>c.every(x=>q(s)?.classList.contains(x));
      const st=s=>{const el=q(s), c=getComputedStyle(el);return {top:c.borderTopWidth,right:c.borderRightWidth,radius:c.borderRadius,height:Math.round(el.getBoundingClientRect().height),pad:c.padding,gap:c.gap}};
      return {shell:has('.learn-shell','ws-frame'),pane:has('.lesson-pane','ws-pane','ws-pane--flush'),workbench:has('.learn-workbench','ws-pane','ws-pane--flush'),heads:document.querySelectorAll('.learn-shell .ws-pane-head').length,bodies:document.querySelectorAll('.learn-shell .ws-pane-body').length,lesson:st('.lesson-pane'),lessonHead:st('.lesson-pane-head'),workbenchHead:st('.workbench-head')};
    })()`);
    assert.ok(l.shell&&l.pane&&l.workbench,'Learn panes use shared hooks: '+JSON.stringify(l));
    assert.ok(l.heads>=2&&l.bodies>=2,'Learn pane heads and bodies use shared hooks: '+JSON.stringify(l));
    assert.equal(l.lesson.top,'0px','Learn flush pane has no own border: '+JSON.stringify(l.lesson));
    assert.equal(l.lesson.right,'1px','Learn split divider uses the shared border token: '+JSON.stringify(l.lesson));
    assert.equal(l.lesson.radius,'0px','Learn flush pane has no own radius: '+JSON.stringify(l.lesson));
    assert.equal(l.lessonHead.height,58,'Lesson header uses shared height token: '+JSON.stringify(l.lessonHead));
    assert.equal(l.lessonHead.pad,'0px 14px 0px 16px','Lesson header uses shared padding token: '+JSON.stringify(l.lessonHead));
    assert.equal(l.lessonHead.gap,'10px','Lesson header uses shared gap token: '+JSON.stringify(l.lessonHead));
    assert.equal(l.workbenchHead.height,58,'Workbench header uses shared height token: '+JSON.stringify(l.workbenchHead));
    assert.equal(l.workbenchHead.pad,'0px 54px 0px 16px','Workbench header uses shared padding token: '+JSON.stringify(l.workbenchHead));
    assert.equal(l.workbenchHead.gap,'8px','Workbench header uses shared gap token: '+JSON.stringify(l.workbenchHead));
  }
  await resize(390,844);
  await sleep(350);
  {
    const lesson=await ev(`(() => { const h=document.querySelector('.lesson-pane-head'), c=getComputedStyle(h), p=getComputedStyle(document.querySelector('.lesson-pane')); return {height:Math.round(h.getBoundingClientRect().height),pad:c.padding,gap:c.gap,paneTop:p.borderTopWidth,paneRadius:p.borderRadius}; })()`);
    assert.equal(lesson.paneTop,'0px','Learn phone lesson pane is flush: '+JSON.stringify(lesson));
    assert.equal(lesson.paneRadius,'0px');
    assert.equal(lesson.height,58);
    assert.equal(lesson.pad,'0px 12px 0px 10px','Learn phone lesson header uses compact padding token: '+JSON.stringify(lesson));
    assert.equal(lesson.gap,'8px');
    await ev("document.querySelector('[data-learn-tab=code]').click()");
    await sleep(350);
    const code=await ev(`(() => { const h=document.querySelector('.workbench-head'), c=getComputedStyle(h), p=getComputedStyle(document.querySelector('.learn-workbench')); return {height:Math.round(h.getBoundingClientRect().height),pad:c.padding,gap:c.gap,paneTop:p.borderTopWidth,paneRadius:p.borderRadius}; })()`);
    assert.equal(code.paneTop,'0px','Learn phone code pane is flush: '+JSON.stringify(code));
    assert.equal(code.paneRadius,'0px');
    assert.equal(code.height,58);
    assert.equal(code.pad,'0px 50px 0px 12px','Learn phone workbench header uses compact padding token: '+JSON.stringify(code));
    assert.equal(code.gap,'6px');
  }
  clean();
  console.log('Learn and Practice shared pane hooks passed (1440 and 390)');

  await resize(1440,900);
  await goto(base+'/app/language-reference.html');
  await until("!!document.querySelector('#lr-page-search')");
  await ev("var s=document.querySelector('#lr-page-search');s.value='Ruby core language';s.dispatchEvent(new Event('input'));s.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter'}))");
  await until("document.querySelector('#lr-language').value==='ruby'&&document.querySelector('#lr-jump').options.length>1");
  await ev("var j=document.querySelector('#lr-jump');j.selectedIndex=2;j.dispatchEvent(new Event('change'))");
  await until("document.querySelector('#lr-manual').scrollTop>0");
  for(const width of [1920,1366,1081,1024,820,760,390,360,320])await resize(width,800);
  await click('#lr-to-editor');
  await until("document.querySelector('#lr-to-editor').textContent.includes('Reader')");
  await click('#lr-to-editor');
  clean();
  console.log('Reference search, section jump and phone navigation passed');

  await resize(1440,900);
  await goto(base+'/app/index.html');
  await until("document.documentElement.dataset.cfHydrated==='1' && !!document.querySelector('.ws-pane-switch')");
  await sleep(500);
  {
    const shared=await ev(`(() => {
      const h=s=>{const el=document.querySelector(s);return el?Math.round(el.getBoundingClientRect().height):0};
      return {editorBar:h('.editor-panel > .panel-bar'),methodHead:h('.method-explorer-head'),tabs:h('.live-preview-tabs'),foot:h('.editor-foot'),sw:h('.ws-pane-switch'),panes:document.querySelectorAll('#playground-editor-area .ws-pane').length,splitter:document.querySelectorAll('.pane-grip.ws-splitter').length};
    })()`);
    assert.ok(shared.panes>=5,'Playground panes use shared .ws-pane: '+JSON.stringify(shared));
    assert.ok(shared.splitter>=2,'Playground splitters use shared .ws-splitter: '+JSON.stringify(shared));
    assert.equal(shared.editorBar,48,'Editor pane header is 48px at 1440: '+JSON.stringify(shared));
    assert.equal(shared.methodHead,48,'Method pane header is 48px at 1440: '+JSON.stringify(shared));
    assert.equal(shared.tabs,48,'Result pane header is 48px at 1440: '+JSON.stringify(shared));
    assert.equal(shared.foot,40,'Shared bottom row is 40px at 1440: '+JSON.stringify(shared));
    assert.equal(shared.sw,32,'Shared pane switch is 32px at 1440: '+JSON.stringify(shared));
    await ev("[...document.querySelectorAll('.ws-pane-switch button')].find(b=>b.textContent==='Write').click()");
    assert.equal(await ev("document.querySelector('#playground-editor-area').dataset.wsView"),'single','Write sets single-pane view');
    assert.equal(await ev("['.code-map','.method-rail','.live-preview','.insights-panel'].every(s=>getComputedStyle(document.querySelector(s)).display==='none')"),true,'Write hides analysis panes');
    assert.equal(await ev("getComputedStyle(document.querySelector('.output-panel')).display!=='none'"),true,'Write keeps output visible');
    await ev("[...document.querySelectorAll('.ws-pane-switch button')].find(b=>b.textContent==='Explore').click()");
    assert.equal(await ev("document.querySelector('#playground-editor-area').dataset.wsView"),'split','Explore sets split view');
    assert.equal(await ev("['.code-map','.method-rail','.live-preview','.insights-panel'].every(s=>getComputedStyle(document.querySelector(s)).display!=='none')"),true,'Explore restores analysis panes');
    assert.equal(await ev("document.querySelector('.output-panel').hidden"),true,'Explore restores resting output visibility');
  }
  for(const width of [1440,1100,1099,1024,844,760,759,390,320,1024,1440]){
    await resize(width,width===844?390:850);
    await until("document.querySelector('.live-preview').clientHeight>110");
    assert.equal(await ev("document.querySelector('.editor-tools').scrollWidth<=document.querySelector('.editor-tools').clientWidth+2"),true,'Toolbar clipped at '+width);
  }
  await resize(844,390);
  await click('[data-sig-target=methods]');
  await until("document.querySelector('.method-rail').clientHeight>110");
  await click('[data-sig-target=result]');
  await click('#run');
  await until("document.querySelector('#run-output-panel').clientHeight>110");
  clean();
  console.log('Split view, toolbar and landscape Run passed');

  await resize(1440,900);
  await goto(base+'/app/problems-v2.html?p=two-sum');
  await until("!!document.querySelector('#quick-code')");
  await click('#quick-code');
  await until("document.body.classList.contains('practice-problem-open')");
  await click('#test-run');
  await until("!!document.querySelector('.case-picker button')");
  await click('.case-picker button:nth-child(2)');
  await until("document.querySelector('.result-row[data-example=\"2\"]').offsetHeight>0");
  await click('.checkpoint-progress button');
  await until("document.querySelector('.result-row.fail').offsetHeight>0");
  await click('.practice-output-panel .core-expand');
  await until("!!document.querySelector('dialog[open] .practice-output-panel')");
  await ev("document.querySelector('dialog[open]').close()");
  await sleep(300);
  await page('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  await click('.practice-result-links [data-pane=output]');
  assert.equal(await ev("document.querySelectorAll('.tab-travel').length"),0);
  await click('.practice-result-links [data-pane=tests]');
  await resize(360,780);
  await until("document.querySelector('.case-select').offsetWidth>0&&document.querySelector('.practice-auto').offsetWidth>0");
  clean();
  console.log('Case selection, first mismatch, expanded results, reduced motion and phone Auto-run passed');
});
