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
