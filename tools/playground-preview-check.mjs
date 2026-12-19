// Usage: node tools/playground-preview-check.mjs http://127.0.0.1:8765
// Focused browser check for the Playground completion preview:
// - a highlighted row keeps its description and its transform;
// - arrow keys never leave a stale transform on the selected row;
// - loop methods show a bounded, animated loop preview;
// - reduced motion keeps the loop static;
// - the preview fits at 390 px.
import {checkWorkspace} from './workspace-browser.mjs';
import {methodLoopPreview} from '../src/loop-preview.js';

await checkWorkspace(async({assert,base,goto,ev,page,until,clean,sleep})=>{
  const motion=value=>page('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value}]});
  const press=async(key,code,vk)=>{
    await page('Input.dispatchKeyEvent',{type:'keyDown',key,code,windowsVirtualKeyCode:vk,nativeVirtualKeyCode:vk});
    await page('Input.dispatchKeyEvent',{type:'keyUp',key,code,windowsVirtualKeyCode:vk,nativeVirtualKeyCode:vk});
    await sleep(320);
  };
  const setCode=async text=>{
    await ev("document.querySelector('.code-input').focus()");
    await page('Input.dispatchKeyEvent',{type:'keyDown',key:'a',code:'KeyA',modifiers:2,windowsVirtualKeyCode:65,nativeVirtualKeyCode:65});
    await page('Input.dispatchKeyEvent',{type:'keyUp',key:'a',code:'KeyA',modifiers:2,windowsVirtualKeyCode:65,nativeVirtualKeyCode:65});
    await page('Input.insertText',{text});
    await sleep(650);
  };
  const append=async text=>{
    await ev("document.querySelector('.code-input').focus()");
    await page('Input.insertText',{text});
    await sleep(450);
  };
  const clickMethod=async name=>{
    await until(`!!document.querySelector('#selected-methods button[data-method=${JSON.stringify(name)}]')`);
    await ev(`document.querySelector('#selected-methods button[data-method=${JSON.stringify(name)}]')?.click()`);
    await sleep(500);
  };
  const openModalLoop=async name=>{
    await ev("document.querySelector('.method-browse-all')?.click()");
    await until("!!document.querySelector('.method-explorer-dialog[open]')");
    await until(`!!document.querySelector('.method-modal-row[data-method=${JSON.stringify(name)}]')`);
    await ev(`document.querySelector('.method-modal-row[data-method=${JSON.stringify(name)}]')?.click()`);
    await until(`!!document.querySelector('.method-explorer-dialog .method-modal-detail .method-loop-preview[data-loop-method=${JSON.stringify(name)}]')`);
    await sleep(220);
    return ev(`(()=>{const d=document.querySelector('.method-explorer-dialog .method-modal-detail');const l=d?.querySelector('.method-loop-preview');return {tokens:l?[...l.querySelectorAll('.method-loop-token')].map(t=>t.textContent):[],step:l?.querySelector('.method-loop-step')?.textContent||'',current:l?.querySelector('.method-loop-current')?.textContent||'',block:l?.querySelector('.method-loop-block')?.textContent||'',result:l?.querySelector('.method-loop-result')?.textContent||''};})()`);
  };
  const closeModal=async()=>{
    await press('Escape','Escape',27);
    await until("!document.querySelector('.method-explorer-dialog')");
  };
  const readCompact=()=>ev(`(()=>{const row=document.querySelector('.code-completions:not([hidden]) .code-completion.selected');const l=row?.querySelector('.completion-loop');const tokens=l?[...l.querySelectorAll('.method-loop-token')]:[];const cur=tokens.find(t=>t.classList.contains('is-current'));const other=tokens.find(t=>!t.classList.contains('is-current'));return {has:!!l,index:Number(l?.dataset.loopIndex??-1),tokens:tokens.map(t=>t.textContent),current:l?.querySelector('.completion-loop-current')?.textContent||'',currentColor:cur?getComputedStyle(cur).color:'',otherColor:other?getComputedStyle(other).color:''};})()`);
  const readRailLoop=()=>ev(`(()=>{const row=document.querySelector('#selected-methods .selected-method.is-active');const l=row?.querySelector('.completion-loop');const tokens=l?[...l.querySelectorAll('.method-loop-token')]:[];const cur=tokens.find(t=>t.classList.contains('is-current'));const other=tokens.find(t=>!t.classList.contains('is-current'));const r=l?.getBoundingClientRect();return {has:!!l,index:Number(l?.dataset.loopIndex??-1),tokens:tokens.map(t=>t.textContent),current:l?.querySelector('.completion-loop-current')?.textContent||'',inView:!!r&&r.width>20&&r.top<innerHeight&&r.bottom>0,currentColor:cur?getComputedStyle(cur).color:'',otherColor:other?getComputedStyle(other).color:''};})()`);
  const selected=async name=>{
    await until(`document.querySelector('.code-completions:not([hidden]) .code-completion.selected')?.dataset.method===${JSON.stringify(name)}`);
  };
  const loop=async name=>{
    await until(`!!document.querySelector('#selected-detail .method-loop-preview[data-loop-method=${JSON.stringify(name)}]')`);
  };
  const read=async()=>{
    await until(`(()=>{const row=document.querySelector('.code-completions:not([hidden]) .code-completion.selected');const active=document.querySelector('#selected-methods button.selected-method.is-active');return !row||!active||active.dataset.method===row.dataset.method;})()`);
    await sleep(180);
    return ev(`(()=>{
      const row=document.querySelector('.code-completions:not([hidden]) .code-completion.selected');
      const small=row?.querySelector('small');
      const detail=document.querySelector('#selected-detail');
      const reader=document.querySelector('.method-reader');
      const loop=detail?.querySelector('.method-loop-preview');
      const tokens=loop?[...loop.querySelectorAll('.method-loop-token')]:[];
      const current=tokens.find(token=>token.classList.contains('is-current'));
      const other=tokens.find(token=>!token.classList.contains('is-current'));
      return {
        method:row?.dataset.method||'',
        readerOpen:!!reader&&!reader.hidden&&detail?.hidden===false,
        transform:row?.dataset.transform||'',
        transformLabel:detail?.querySelector('.method-transform-label')?.textContent||'',
        description:small?{text:small.textContent||'',display:getComputedStyle(small).display,height:small.offsetHeight}:null,
        detailPreview:detail?.querySelector('.method-value-preview')?.textContent||'',
        note:detail?.querySelector('.method-transform-note')?.textContent||'',
        loop:loop?{
          method:loop.dataset.loopMethod,
          visible:loop.offsetParent!==null,
          index:Number(loop.dataset.loopIndex),
          tokens:tokens.map(token=>token.textContent),
          current:current?.textContent||'',
          step:loop.querySelector('.method-loop-step')?.textContent||'',
          readout:loop.querySelector('.method-loop-current')?.textContent||'',
          extra:loop.querySelector('.method-loop-extra')?.textContent||'',
          result:loop.querySelector('.method-loop-result')?.textContent||'',
          block:loop.querySelector('.method-loop-block')?.textContent||'',
          currentColor:current?getComputedStyle(current).color:'',
          otherColor:other?getComputedStyle(other).color:''
        }:null,
        overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth
      };
    })()`);
  };
  const descriptionVisible=(state,label)=>{
    assert.ok(state.description&&state.description.display!=='none'&&state.description.height>0&&state.description.text.trim().length>10,label+' keeps its description');
  };
  const transformMatches=(state,label)=>{
    if(state.transform){
      assert.ok(state.detailPreview===state.transform||(state.loop&&state.transform.startsWith('↻')),label+' transform matches the card');
    }else{
      assert.ok(!state.detailPreview&&!state.loop,label+' has no stale transform');
    }
  };

  // Comments must not supply loop arguments, and a multiline call still
  // finds its numeric arguments.
  let plan=methodLoopPreview({source:'n = 5\nn.step # step(3)',caret:22,language:'ruby',receiver:'n',method:'step'});
  assert.ok(!plan.available&&plan.reason.includes('limit'),'comment arguments never satisfy step');
  plan=methodLoopPreview({source:'word = "hello"\nword.chars.each_cons # each_cons(2)',caret:47,language:'ruby',receiver:'word',chain:['chars'],method:'each_cons'});
  assert.ok(!plan.available&&plan.reason.includes('size'),'comment arguments never satisfy each_cons');
  plan=methodLoopPreview({source:'word = "hello"\nword.chars.each_cons(\n2\n)',caret:40,language:'ruby',receiver:'word',chain:['chars'],method:'each_cons'});
  assert.ok(plan.available,'multiline each_cons finds its size');
  assert.deepEqual(plan.tokens.map(token=>token.display),['["h","e"]','["e","l"]','["l","l"]','["l","o"]'],'multiline each_cons groups');

  await motion('no-preference');
  await goto(base+'/app/');
  // The Playground boots lazily on first intent. This check drives the
  // hydrated preview surface, so trigger the same boot path here.
  await ev(`(() => { if (document.documentElement.dataset.cfHydrated !== '1') window.__cfHydrate?.(); return true; })()`);
  await until("document.documentElement.dataset.cfHydrated === '1' && !!document.querySelector('.code-editor .code-completions')");

  // A highlighted row keeps both its description and its transform.
  await setCode('word = "hello"\nword.c');
  await selected('chars');
  let state=await read();
  descriptionVisible(state,'highlighted chars');
  assert.ok(state.transform.includes('→'),'chars has a transform');
  transformMatches(state,'highlighted chars');
  await press('ArrowDown','ArrowDown',40);
  state=await read();
  descriptionVisible(state,'arrowed row');
  transformMatches(state,'arrowed row');
  let foundPlain=false;
  for(let step=0;step<4;step+=1){
    state=await read();
    descriptionVisible(state,'arrowed row '+step);
    transformMatches(state,'arrowed row '+step);
    if(!state.transform&&!state.detailPreview&&!state.loop){foundPlain=true;break;}
    await press('ArrowDown','ArrowDown',40);
  }
  assert.ok(foundPlain,'found a method without a value preview');
  await press('ArrowUp','ArrowUp',38);
  state=await read();
  descriptionVisible(state,'up-arrow row');
  transformMatches(state,'up-arrow row');

  // each: a static first step under reduced motion, then a moving loop.
  await motion('reduce');
  await setCode('word = "hello"\nword.chars.each');
  await selected('each');
  await loop('each');
  state=await read();
  descriptionVisible(state,'each');
  assert.equal(state.transform,'↻ 5 items','each badge');
  assert.deepEqual(state.loop.tokens,['"h"','"e"','"l"','"l"','"o"'],'each tokens');
  assert.equal(state.loop.current,'"h"','each starts at the first item');
  assert.equal(state.loop.readout,'"h"','each readout');
  assert.equal(state.loop.step,'1 / 5','each step');
  assert.ok(state.loop.result.includes('returns self'),'each result');
  assert.equal(state.loop.block,'with a block','each carries the block label');
  assert.notEqual(state.loop.currentColor,state.loop.otherColor,'current item has a different color');
  assert.equal(await ev("document.querySelectorAll('.completion-loop').length"),0,'desktop has no compact strip');
  await motion('no-preference');
  const firstIndex=state.loop.index;
  await until(`Number(document.querySelector('#selected-detail .method-loop-preview')?.dataset.loopIndex)!==${firstIndex}`);
  state=await read();
  assert.equal(state.loop.readout,state.loop.current,'loop readout follows the current token');

  // each_with_index exposes the index beside the item.
  await motion('reduce');
  await setCode('word = "hello"\nword.chars.each_with_index');
  await selected('each_with_index');
  await loop('each_with_index');
  state=await read();
  assert.ok(state.loop.extra.includes('index = 0'),'each_with_index extra index');
  assert.equal(state.loop.tokens.length,5,'each_with_index tokens');

  // map and reverse_each cover the wider loop family.
  await setCode('word = "hello"\nword.chars.map');
  await selected('map');
  await loop('map');
  state=await read();
  assert.ok(state.loop.result.includes('new array'),'map result note');
  await setCode('word = "hello"\nword.chars.reverse_each');
  await selected('reverse_each');
  await loop('reverse_each');
  state=await read();
  assert.equal(state.loop.current,'"o"','reverse_each starts at the last item');
  assert.equal(state.loop.step,'5 / 5','reverse_each first step');
  await motion('no-preference');
  await until(`Number(document.querySelector('#selected-detail .method-loop-preview')?.dataset.loopIndex)!==0`);
  state=await read();
  assert.equal(state.loop.current,'"l"','reverse_each moves left');
  assert.equal(state.loop.step,'4 / 5','reverse_each second step');

  // Large arrays keep the real total and start reverse_each at the last item.
  const twenty='[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19]';
  await motion('reduce');
  await setCode(`nums = ${twenty}\nnums.each`);
  await selected('each');
  await loop('each');
  state=await read();
  assert.equal(state.loop.tokens.length,12,'large each shows a bounded slice');
  assert.equal(state.loop.tokens[0],'0','large each first token');
  assert.equal(state.loop.step,'1 / 20','large each uses the real total');
  assert.equal(state.transform,'↻ 20 items','large each badge');
  await motion('no-preference');
  await until(`Number(document.querySelector('#selected-detail .method-loop-preview')?.dataset.loopIndex)!==0`);
  state=await read();
  assert.equal(state.loop.step,'2 / 20','large each second step');
  assert.equal(state.loop.current,'1','large each second token');
  await motion('reduce');
  await setCode(`nums = ${twenty}\nnums.reverse_each`);
  await selected('reverse_each');
  await loop('reverse_each');
  state=await read();
  assert.equal(state.loop.tokens.length,12,'large reverse_each shows a bounded slice');
  assert.equal(state.loop.tokens[0],'8','large reverse_each keeps the last slice');
  assert.equal(state.loop.current,'19','large reverse_each starts at the last item');
  assert.equal(state.loop.step,'20 / 20','large reverse_each first step');
  await motion('no-preference');
  await until(`Number(document.querySelector('#selected-detail .method-loop-preview')?.dataset.loopIndex)!==19`);
  state=await read();
  assert.equal(state.loop.current,'18','large reverse_each moves left');
  assert.equal(state.loop.step,'19 / 20','large reverse_each second step');

  // each_line drops the trailing empty line, and an empty string has no lines.
  await motion('reduce');
  await setCode('text = "a\\nb\\n"\ntext.each_line');
  await selected('each_line');
  await loop('each_line');
  state=await read();
  assert.deepEqual(state.loop.tokens,['"a"','"b"'],'each_line drops the trailing empty line');
  assert.equal(state.loop.step,'1 / 2','each_line step');
  assert.equal(state.transform,'↻ 2 items','each_line badge');
  await setCode('text = ""\ntext.each_line');
  await selected('each_line');
  await loop('each_line');
  state=await read();
  assert.equal(state.loop.tokens.length,0,'empty each_line has no tokens');
  assert.equal(state.loop.step,'0 / 0','empty each_line step');
  assert.equal(state.transform,'↻ 0 items','empty each_line badge');

  // Hiding and reopening the method pane (Inspector tab and back) must not
  // kill the loop timer. The Method explorer itself has no collapse state.
  await setCode('word = "hello"\nword.chars.each');
  await selected('each');
  await loop('each');
  state=await read();
  assert.equal(state.loop.index,0,'hide/show starts at the first item');
  await ev("document.querySelector('#method-tab-inspect')?.click()");
  await until("document.querySelector('#method-pane-methods')?.hidden === true");
  await sleep(900);
  state=await read();
  assert.equal(state.loop.index,0,'hidden loop does not advance');
  await motion('no-preference');
  await ev("document.querySelector('#method-tab-methods')?.click()");
  await until("document.querySelector('#method-pane-methods')?.hidden === false");
  await until(`Number(document.querySelector('#selected-detail .method-loop-preview')?.dataset.loopIndex)!==0`);
  state=await read();
  assert.ok(state.loop.index>0,'reopened loop resumes');

  // Argument iterators work in the main typing flow: the card stays open while
  // the learner types the argument and updates from the hint to the loop.
  const argumentLoops=[
    {method:'each_cons',setup:'word = "hello"\nword.chars.each_cons',hint:'size',arg:'(2)',tokens:['["h","e"]','["e","l"]','["l","l"]','["l","o"]'],step:'1 / 4'},
    {method:'each_slice',setup:'word = "hello"\nword.chars.each_slice',hint:'size',arg:'(2)',tokens:['["h","e"]','["l","l"]','["o"]'],step:'1 / 3'},
    {method:'upto',setup:'n = 5\nn.upto',hint:'limit',arg:'(8)',tokens:['5','6','7','8'],step:'1 / 4'},
    {method:'downto',setup:'n = 5\nn.downto',hint:'limit',arg:'(2)',tokens:['5','4','3','2'],step:'1 / 4'},
    {method:'step',setup:'n = 1\nn.step',hint:'limit',arg:'(7, 2)',tokens:['1','3','5','7'],step:'1 / 4'}
  ];
  await motion('reduce');
  for(const item of argumentLoops){
    await setCode(item.setup);
    await clickMethod(item.method);
    state=await read();
    assert.ok(state.note.includes(item.hint),item.method+' asks for a '+item.hint);
    assert.ok(!state.loop,item.method+' has no loop before its argument');
    await append(item.arg);
    await loop(item.method);
    state=await read();
    assert.ok(state.readerOpen,item.method+' keeps the method card open after typing arguments');
    assert.ok(state.loop.visible,item.method+' loop is visible in the method card');
    assert.deepEqual(state.loop.tokens,item.tokens,item.method+' groups');
    assert.equal(state.loop.step,item.step,item.method+' first step');
    assert.equal(state.loop.current,item.tokens[0],item.method+' first current item');
    assert.equal(state.loop.block,'with a block',item.method+' block label');
  }
  // Typing the completed call directly opens the same card without clicking.
  await setCode('word = "hello"\nword.chars.each_cons(2)');
  await loop('each_cons');
  state=await read();
  assert.ok(state.readerOpen&&state.loop.visible,'complete call opens the loop card directly');
  assert.deepEqual(state.loop.tokens,argumentLoops[0].tokens,'complete call groups');
  // The method explorer modal shows the same loop preview for the call.
  let modal=await openModalLoop('each_cons');
  assert.deepEqual(modal.tokens,argumentLoops[0].tokens,'modal each_cons groups');
  assert.equal(modal.step,'1 / 4','modal each_cons step');
  assert.equal(modal.block,'with a block','modal each_cons block label');
  await closeModal();

  // each_byte and times are not collections, but still loop.
  await motion('reduce');
  await setCode('word = "hello"\nword.each_byte');
  await selected('each_byte');
  await loop('each_byte');
  state=await read();
  assert.equal(state.loop.tokens[0],'104','each_byte first byte');
  await setCode('n = 5\nn.times');
  await selected('times');
  await loop('times');
  state=await read();
  assert.deepEqual(state.loop.tokens,['0','1','2','3','4'],'times tokens');
  assert.ok(state.loop.result.includes('returns self')&&state.loop.result.includes('5'),'times result');

  // String#count requires a selector. Its transform uses the receiver's
  // index-0 character as the example argument instead of showing a false loop.
  await setCode('word = "hello"\nword.count');
  await selected('count');
  state=await read();
  assert.ok(!state.loop,'String count has no loop preview');
  assert.equal(state.transform,'"hello" → 1','String count uses index 0 example');
  assert.equal(state.detailPreview,state.transform,'String count preview matches the card');
  assert.match(state.transformLabel,/ARG "h"/,'String count shows the index 0 argument');
  assert.ok(!state.note,'String count shows a transform, not a fallback note');

  // JavaScript array callbacks use the same loop surface.
  await ev("(()=>{const select=document.querySelector('#language');select.value='javascript';select.dispatchEvent(new Event('change',{bubbles:true}));return true})()");
  await until("!!document.querySelector('.code-input')");
  await sleep(700);
  await setCode('const nums = [1, 2, 3]\nnums.forEach');
  await selected('forEach');
  await loop('forEach');
  state=await read();
  assert.deepEqual(state.loop.tokens,['1','2','3'],'forEach tokens');
  assert.ok(state.loop.extra.includes('index = 0'),'forEach index');
  assert.ok(state.loop.result.includes('returns undefined'),'forEach result');
  assert.equal(state.loop.block,'with a callback','forEach callback label');

  // Reduced motion keeps the loop static.
  await ev("(()=>{const select=document.querySelector('#language');select.value='ruby';select.dispatchEvent(new Event('change',{bubbles:true}));return true})()");
  await until("!!document.querySelector('.code-input')");
  await sleep(700);
  await setCode('word = "hello"\nword.chars.each');
  await selected('each');
  await loop('each');
  state=await read();
  const stillIndex=state.loop.index;
  await sleep(1100);
  state=await read();
  assert.equal(state.loop.index,stillIndex,'reduced motion keeps the loop still');

  // The phone popup keeps a compact moving loop, and the layout stays inside
  // the viewport without sideways page scroll.
  await motion('no-preference');
  await page('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:false});
  await sleep(350);
  await setCode('word = "hello"\nword.chars.each');
  await selected('each');
  await loop('each');
  await until("!!document.querySelector('.code-completions:not([hidden]) .code-completion.selected .completion-loop')");
  const compact=await readCompact();
  assert.ok(compact.has,'phone popup has a compact loop');
  assert.deepEqual(compact.tokens,['"h"','"e"','"l"','"l"','"o"'],'phone compact tokens');
  assert.ok(compact.current.includes('element ='),'phone compact readout');
  assert.notEqual(compact.currentColor,compact.otherColor,'phone compact current has a different color');
  await until(`Number(document.querySelector('.code-completions:not([hidden]) .code-completion.selected .completion-loop')?.dataset.loopIndex)!==${compact.index}`);
  const compactAfter=await readCompact();
  assert.ok(compactAfter.index>compact.index,'phone compact loop advances');
  state=await read();
  assert.ok(state.overflow<=1,'phone has no sideways scroll');
  descriptionVisible(state,'phone each');
  assert.equal(state.transform,'↻ 5 items','phone each badge');

  // Argument loops on a phone: the popup shows the missing-argument hint,
  // then typing the argument opens the card with a visible loop.
  await setCode('word = "hello"\nword.chars.each_cons');
  await selected('each_cons');
  await until("!!document.querySelector('.code-completions:not([hidden]) .code-completion.selected .completion-loop-hint')");
  const hint=await ev("document.querySelector('.code-completions:not([hidden]) .code-completion.selected .completion-loop-hint')?.textContent||''");
  assert.ok(hint.includes('size'),'phone popup shows the missing size hint');
  await append('(2)');
  await loop('each_cons');
  state=await read();
  assert.ok(state.readerOpen,'phone keeps the loop card open after arguments');
  assert.deepEqual(state.loop.tokens,['["h","e"]','["e","l"]','["l","l"]','["l","o"]'],'phone each_cons groups');
  await until("!!document.querySelector('#selected-methods .selected-method.is-active .completion-loop')");
  const railLoop=await readRailLoop();
  assert.ok(railLoop.has&&railLoop.inView,'phone rail shows the compact loop after arguments');
  assert.deepEqual(railLoop.tokens,['["h","e"]','["e","l"]','["l","l"]','["l","o"]'],'phone rail each_cons tokens');
  assert.ok(railLoop.current.includes('group ='),'phone rail compact readout');
  assert.notEqual(railLoop.currentColor,railLoop.otherColor,'phone rail current has a different color');
  await until(`Number(document.querySelector('#selected-methods .selected-method.is-active .completion-loop')?.dataset.loopIndex)!==${railLoop.index}`);
  const railLoopAfter=await readRailLoop();
  assert.ok(railLoopAfter.index>railLoop.index,'phone rail compact loop advances');
  assert.ok(state.overflow<=1,'phone each_cons has no sideways scroll');

  clean();
  console.log('Checks: all passed');
});
