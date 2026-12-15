// Usage: node tools/playground-preview-check.mjs http://127.0.0.1:8765
// Focused browser check for the Playground completion preview:
// - a highlighted row keeps its description and its transform;
// - arrow keys never leave a stale transform on the selected row;
// - loop methods show a bounded, animated loop preview;
// - reduced motion keeps the loop static;
// - the preview fits at 390 px.
import {checkWorkspace} from './workspace-browser.mjs';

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
      const loop=detail?.querySelector('.method-loop-preview');
      const tokens=loop?[...loop.querySelectorAll('.method-loop-token')]:[];
      const current=tokens.find(token=>token.classList.contains('is-current'));
      const other=tokens.find(token=>!token.classList.contains('is-current'));
      return {
        method:row?.dataset.method||'',
        transform:row?.dataset.transform||'',
        description:small?{text:small.textContent||'',display:getComputedStyle(small).display,height:small.offsetHeight}:null,
        detailPreview:detail?.querySelector('.method-value-preview')?.textContent||'',
        note:detail?.querySelector('.method-transform-note')?.textContent||'',
        loop:loop?{
          method:loop.dataset.loopMethod,
          index:Number(loop.dataset.loopIndex),
          tokens:tokens.map(token=>token.textContent),
          current:current?.textContent||'',
          step:loop.querySelector('.method-loop-step')?.textContent||'',
          readout:loop.querySelector('.method-loop-current')?.textContent||'',
          extra:loop.querySelector('.method-loop-extra')?.textContent||'',
          result:loop.querySelector('.method-loop-result')?.textContent||'',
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

  await motion('no-preference');
  await goto(base+'/app/');
  await until("!!document.querySelector('.code-input')");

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
  assert.notEqual(state.loop.currentColor,state.loop.otherColor,'current item has a different color');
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

  // Hiding and reopening the method card must not kill the loop timer.
  await setCode('word = "hello"\nword.chars.each');
  await selected('each');
  await loop('each');
  state=await read();
  assert.equal(state.loop.index,0,'hide/show starts at the first item');
  await ev("document.querySelector('.method-card-tab')?.click()");
  await until("!!document.querySelector('.method-reader.is-collapsed')");
  await sleep(900);
  state=await read();
  assert.equal(state.loop.index,0,'hidden loop does not advance');
  await motion('no-preference');
  await ev("document.querySelector('.method-card-tab')?.click()");
  await until("!document.querySelector('.method-reader')?.classList.contains('is-collapsed')");
  await until(`Number(document.querySelector('#selected-detail .method-loop-preview')?.dataset.loopIndex)!==0`);
  state=await read();
  assert.ok(state.loop.index>0,'reopened loop resumes');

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

  // String#count is not a block loop; it must not get a false loop preview.
  await setCode('word = "hello"\nword.count');
  await selected('count');
  state=await read();
  assert.ok(!state.loop,'String count has no loop preview');
  assert.ok(!state.transform,'String count has no transform');
  assert.ok(state.note.includes('No value preview'),'String count keeps the honest note');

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

  // The same preview fits a phone without sideways scroll.
  await page('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:false});
  await sleep(350);
  await setCode('word = "hello"\nword.chars.each');
  await selected('each');
  await loop('each');
  state=await read();
  assert.ok(state.overflow<=1,'phone has no sideways scroll');
  descriptionVisible(state,'phone each');
  assert.equal(state.transform,'↻ 5 items','phone each badge');

  clean();
  console.log('Checks: all passed');
});
