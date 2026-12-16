// Run node tools/check-files.mjs http://127.0.0.1:8765 against a local build.
import {checkWorkspace} from './workspace-browser.mjs';
await checkWorkspace(async({assert,base,goto,ev,page,until,clean,sleep})=>{

  await goto(base+'/app/projects.html');
  await until('!!document.querySelector(".editor-host textarea")');
  await ev(`
    window.confirm=()=>true;
    var q=x=>document.querySelector(x), click=x=>q(x).click(), transfer=new DataTransfer();
    for(const [name,path,code] of [['README.md','Study/README.md','# Study'],['solve.py','Study/src/solve.py','def solve(nums):\\n    return sum(nums)']]){
      const f=new File([code],name);
      Object.defineProperty(f,'webkitRelativePath',{value:path});
      transfer.items.add(f);
    }
    q('#folder-input').files=transfer.files;
    q('#folder-input').dispatchEvent(new Event('change'));
  `);
  await until("document.querySelector('#folder-preview')?.open === true");
  await ev("document.querySelector('#folder-preview-confirm').click();true");
  await until("q('#file-breadcrumb').textContent.includes('README.md')");
  const flow=await ev(`(()=>{
    click('#quick-open');
    const s=q('#finder-input');
    s.value='return sum';s.dispatchEvent(new Event('input'));
    s.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter'}));
    const input=q('.editor-host textarea');
    const line=input.value.slice(input.selectionStart,input.selectionEnd);
    click('#file-save-version');click('#file-pin');click('[data-view="pinned"]');
    const pinned=q('.file-tree').innerText;
    click('#file-delete');click('[data-view="trash"]');
    const trash=q('.file-tree').innerText;
    click('.trash-item button');
    const current=q('.editor-host textarea');
    current.value+='\\n# latest edit';current.dispatchEvent(new Event('input',{bubbles:true}));
    click('#file-duplicate');
    return {line,pinned,trash,copy:q('.editor-host textarea').value};
  })()`);
  assert.equal(flow.line.trim(),'return sum(nums)');
  assert.match(flow.pinned,/solve\.py/);
  assert.match(flow.trash,/Study\/src\/solve\.py/);
  assert.match(flow.copy,/latest edit/);
  await until("document.querySelectorAll('.type-actions').length===1");
  await sleep(450);
  assert.equal(await ev("document.querySelectorAll('.type-actions').length"),1);
  for(const [width,height] of [[1920,1080],[1440,900],[1280,720],[1024,768],[768,1024],[390,844],[360,780],[320,568],[780,360]]){
    await page('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
    await sleep(250);
    assert.equal(await ev('document.documentElement.scrollWidth<=document.documentElement.clientWidth+1'),true,'Overflow at '+width);
    assert.equal(await ev("document.querySelector('.editor-host textarea').clientWidth>60"),true,'Editor width at '+width);
  }
  clean();
  await goto(base+'/app/projects.html');
  assert.equal(await ev(`JSON.parse(localStorage.getItem('codefield.workspace.library.v2')).entries.some(e=>e.name==='solve.py'&&e.code.endsWith('latest edit')&&e.versions.length>0)`),true);
  clean();
  await goto(base+'/app/index.html');
  await until("!!document.querySelector('.file-manager-trigger')");
  const result=await ev(`(()=>{
    const trigger=document.querySelector('.file-manager-trigger');
    trigger.click();
    const dialog=document.querySelector('dialog[open]'),s=dialog.querySelector('[data-search]');
    dialog.querySelector('[data-scope]').value='all';
    s.value='latest edit';s.dispatchEvent(new Event('input'));
    return dialog.querySelector('[data-list]').innerText;
  })()`);
  assert.match(result,/solve\.py/);
  assert.match(result,/Line 3/);
  clean();
  await goto(base+'/app/index.html');
  await until("!!document.querySelector('.file-manager-trigger')");
  const loading=await ev(`(()=>{
    const trigger=document.querySelector('.file-manager-trigger');
    trigger.click();
    const dialog=document.querySelector('dialog[open]');
    const state={save:dialog.querySelector('[data-save]').disabled,import:dialog.querySelector('[data-import]').disabled,busy:dialog.getAttribute('aria-busy')};
    dialog.querySelector('[data-close]').click();
    return state;
  })()`);
  assert.equal(loading.save,true,'Save is disabled before hydration');
  assert.equal(loading.import,true,'Import is disabled before hydration');
  assert.equal(loading.busy,'true','The shell reports busy before hydration');
  await sleep(2500);
  assert.equal(await ev("document.querySelector('dialog.file-manager')?.open || false"),false,'Files stays closed after a close during load');
  await ev("document.querySelector('.file-manager-trigger').click();true");
  await sleep(150);
  assert.equal(await ev("document.querySelector('dialog.file-manager')?.open"),true,'Files reopens after hydration');
  assert.equal(await ev("document.querySelector('[data-save]').disabled"),false,'Save is enabled after hydration');
  clean();
  console.log('Files passed import, find, pin, trash, restore, immediate duplicate, reload, compact search, lazy close and nine viewport checks.');
});
