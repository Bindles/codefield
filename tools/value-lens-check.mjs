// Usage: node tools/value-lens-check.mjs http://127.0.0.1:8765
// Focused model + browser check for the Playground value lens:
// - ordered cells for strings and arrays, repeated-value accents and stats;
// - object entry bars and the numeric log gauge;
// - the settled trace card keeps typed tokens, counts and a compact phone strip;
// - accessibility labels, reduced motion and no overflow in the preview rail.
import {checkWorkspace} from './workspace-browser.mjs';
import {buildValueLens, buildTokenLens, parseArrayTokens, MAX_LENS_CELLS} from '../src/value-lens.js';

const lens = buildValueLens('hello');
if (lens.kind !== 'string' || lens.kindLabel !== 'String') throw Error('string kind');
if (lens.cells.map(cell => cell.display).join('') !== 'hello') throw Error('string cells');
if (!lens.cells[2].repeat || lens.cells[2].count !== 2 || lens.cells[2].tone !== lens.cells[3].tone) throw Error('string repeat');
if (lens.stats.join('|') !== '5 chars|4 unique|1 repeat') throw Error('string stats: ' + lens.stats.join('|'));
if (lens.bars.length !== 4 || lens.bars.find(bar => bar.key === '"l"').width !== 100) throw Error('string bars');

const nums = buildValueLens([3, 1, 4, 1, 5]);
if (nums.cells.map(cell => cell.display).join('') !== '31415') throw Error('array cells');
if (nums.stats.join('|') !== '5 items|4 unique|1 repeat|min 1|max 5') throw Error('array stats: ' + nums.stats.join('|'));
if (nums.bars.find(bar => bar.key === '1').display !== '2') throw Error('array repeat bar');

const long = buildValueLens(Array.from({length: 20}, (_, index) => index + 1));
if (long.cells.length !== MAX_LENS_CELLS || long.more !== 4) throw Error('long array limit');
const bounded = buildValueLens('abcdef', {maxCells: 4});
if (bounded.cells.length !== 4 || bounded.more !== 2) throw Error('maxCells option');

const object = buildValueLens({a: 2, b: 5, c: 'hi'});
if (object.kind !== 'object' || object.bars.length !== 3 || object.stats.join('|') !== '3 entries') throw Error('object model');
if (object.bars[0].width !== 40 || object.bars[1].width !== 100 || object.bars[2].numeric !== false) throw Error('object bars');
if (object.bars[2].display !== '"hi"') throw Error('object text display');
if (!object.bars[2].title.includes('"hi"')) throw Error('object full-value tooltip');

const positive = buildValueLens(42);
if (positive.kindLabel !== 'Integer' || positive.sign !== 'positive' || positive.magnitudePercent !== 41) throw Error('positive number');
if (positive.stats.join('|') !== 'Positive' || positive.display !== '42') throw Error('positive stats');
const negative = buildValueLens(-3.5);
if (negative.kindLabel !== 'Decimal' || negative.sign !== 'negative' || negative.display !== '-3.5') throw Error('negative number');
const zero = buildValueLens(0);
if (zero.sign !== 'zero' || zero.magnitudePercent !== 2) throw Error('zero number');

const empty = buildValueLens([]);
if (empty.kind !== 'array' || empty.cells.length !== 0 || empty.bars.length !== 0 || empty.stats[0] !== '0 items') throw Error('empty array');
const single = buildValueLens(['solo']);
if (single.stats.join('|') !== '1 item|1 unique' || single.barNote !== 'Frequency · 1 item') throw Error('singular item labels');
const oneChar = buildValueLens('a');
if (oneChar.stats.join('|') !== '1 char|1 unique' || oneChar.barNote !== 'Frequency · 1 char') throw Error('singular char labels');

const tokenArray = buildTokenLens(['3', '1', '4', '1', '5'], {kind: 'array', total: 5});
if (tokenArray.cells.map(cell => cell.display).join('') !== '31415') throw Error('token array cells');
if (!tokenArray.cells[1].repeat || tokenArray.cells[1].count !== 2 || tokenArray.cells[1].tone !== tokenArray.cells[3].tone) throw Error('token array repeat');
if (tokenArray.stats.join('|') !== '5 items|4 unique|1 repeat') throw Error('token array stats: ' + tokenArray.stats.join('|'));
const tokenChars = buildTokenLens(['h', 'e', 'l', 'l', 'o'], {kind: 'string', total: 5});
if (tokenChars.cells.map(cell => cell.display).join('') !== 'hello' || tokenChars.stats.join('|') !== '5 chars|4 unique|1 repeat') throw Error('token string lens');
if (tokenChars.cells[2].title !== '"l"') throw Error('token string title');
const tokenSpace = buildTokenLens(['a', ' ', '\n'], {kind: 'string', total: 3});
if (tokenSpace.cells.map(cell => cell.display).join('') !== 'a␠↵') throw Error('token whitespace glyphs');
const tokenLong = buildTokenLens(Array.from({length: 14}, (_, index) => String((index + 1) * 10)), {kind: 'array', total: 20, maxCells: 10});
if (tokenLong.cells.length !== 10 || tokenLong.more !== 10) throw Error('token bounds');
if (tokenLong.stats.join('|') !== '20 items|first 10 shown') throw Error('token truncated stats: ' + tokenLong.stats.join('|'));
const tokenBounded = buildTokenLens(['10', '20', '30'], {kind: 'array', total: 3, maxCells: 2});
if (tokenBounded.cells.length !== 2 || tokenBounded.more !== 1 || tokenBounded.stats.join('|') !== '3 items|3 unique') throw Error('token maxCells keeps full stats');
const parsedMixed = parseArrayTokens('[1, "1", 1]');
if (parsedMixed?.length !== 3 || parsedMixed[0].key !== '1' || parsedMixed[1].key !== '"1"') throw Error('typed parse keeps quotes');
const mixed = buildTokenLens(parsedMixed, {kind: 'array', total: 3});
if (mixed.cells.map(cell => cell.display).join('|') !== '1|"1"|1') throw Error('mixed cells: ' + mixed.cells.map(cell => cell.display).join('|'));
if (mixed.cells[0].count !== 2 || mixed.cells[1].repeat || mixed.cells[2].count !== 2) throw Error('mixed repeat counts');
if (mixed.stats.join('|') !== '3 items|2 unique|1 repeat') throw Error('mixed stats: ' + mixed.stats.join('|'));
if (parseArrayTokens('[[1, 2], 3]')?.length !== 2 || parseArrayTokens('[1, "x]') !== null) throw Error('typed parser bounds');
const noTokens = buildTokenLens();
if (noTokens.cells.length !== 0 || noTokens.stats.join('|') !== '0 items|0 unique') throw Error('empty token lens');
const big = buildValueLens(Array(4100).fill('x'));
if (big.cells[0].count !== 4100 || big.stats.join('|') !== '4100 items|1 unique|4099 repeats') throw Error('large counts stay exact: ' + big.stats.join('|'));
const special = buildValueLens('a b\n');
if (special.cells.map(cell => cell.display).join('') !== 'a␠b↵') throw Error('visible whitespace cells');
const quoted = buildValueLens(['', 'x']);
if (quoted.cells[0].display !== '""' || quoted.cells[1].display !== 'x') throw Error('string cells display');
const nested = buildValueLens([[1, 2], {a: 1}, [1, 2]]);
if (nested.cells[0].display !== '[1,2]' || !nested.cells[0].repeat || nested.bars.length !== 2) throw Error('nested array cells');
const circular = {a: 1}; circular.self = circular;
if (buildValueLens(circular).bars.length !== 2) throw Error('circular object model');
if (buildValueLens(12n).display !== '12n' || buildValueLens(undefined).display !== 'undefined') throw Error('scalar displays');
if (buildValueLens(true).kindLabel !== 'Boolean' || buildValueLens(null).kindLabel !== 'Null') throw Error('scalar labels');

await checkWorkspace(async({assert,base,goto,ev,page,until,clean,sleep})=>{
  const motion=value=>page('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value}]});
  const setCode=async text=>{
    await ev("document.querySelector('.code-input').focus()");
    await page('Input.dispatchKeyEvent',{type:'keyDown',key:'a',code:'KeyA',modifiers:2,windowsVirtualKeyCode:65,nativeVirtualKeyCode:65});
    await page('Input.dispatchKeyEvent',{type:'keyUp',key:'a',code:'KeyA',modifiers:2,windowsVirtualKeyCode:65,nativeVirtualKeyCode:65});
    await page('Input.insertText',{text});
    await sleep(700);
  };
  const waitLens=async(kind,label)=>{
    await until(`(()=>{const b=document.querySelector('.live-preview .flow-sample');return b?.dataset.kind===${JSON.stringify(kind)}&&b.querySelector('.flow-caption')?.textContent===${JSON.stringify('Preview · '+label)};})()`);
  };
  const readLens=()=>ev(`(()=>{
    const box=document.querySelector('.live-preview .flow-sample');
    if(!box)return null;
    const sample=box.getBoundingClientRect();
    const cells=[...box.querySelectorAll('.flow-cell')];
    const visual=box.closest('.live-visualizer');
    const strip=box.querySelector('.flow-strip');
    const numberCard=box.querySelector('.flow-number-card');
    const fill=box.querySelector('.flow-gauge-fill');
    const fits=(elements)=>elements.every(element=>{const r=element.getBoundingClientRect();return r.width===0||(r.left>=sample.left-1&&r.right<=sample.right+1);});
    return {
      kind:box.dataset.kind,
      caption:box.querySelector('.flow-caption')?.textContent||'',
      kindLabel:box.querySelector('.flow-kind')?.textContent||'',
      stats:[...box.querySelectorAll('.flow-stat')].map(stat=>stat.textContent),
      cells:cells.map(cell=>({
        value:cell.querySelector('.flow-cell-value')?.textContent||'',
        tone:cell.dataset.tone||'',
        count:cell.dataset.count||'',
        repeat:cell.classList.contains('is-repeat'),
        role:cell.getAttribute('role'),
        label:cell.getAttribute('aria-label')||'',
        animation:getComputedStyle(cell).animationName,
        delay:getComputedStyle(cell).animationDelay
      })),
      more:box.querySelector('.flow-cell-more')?.textContent||'',
      strip:{role:strip?.getAttribute('role')||'',label:strip?.getAttribute('aria-label')||'',items:strip?.children.length||0},
      bars:[...box.querySelectorAll('.flow-bar')].map(row=>({key:row.children[0]?.textContent||'',value:row.children[2]?.textContent||'',width:row.querySelector('i')?.style.width||'',text:row.classList.contains('is-text')})),
      notes:[...box.querySelectorAll('.flow-note')].map(note=>note.textContent),
      number:numberCard?{sign:numberCard.dataset.sign||'',display:numberCard.querySelector('.flow-number')?.textContent||'',fill:fill?.style.width||'',fillPx:Math.round(fill?.getBoundingClientRect().width||0),ticks:[...box.querySelectorAll('.flow-gauge-scale span')].map(tick=>tick.textContent)}:null,
      overflow:{horizontal:box.scrollWidth-box.clientWidth,visualHorizontal:visual.scrollWidth-visual.clientWidth,cellsFit:fits(cells),barsFit:fits([...box.querySelectorAll('.flow-bar')])},
      size:{width:Math.round(sample.width),height:Math.round(sample.height),scrollHeight:box.scrollHeight,clientHeight:box.clientHeight}
    };
  })()`);

  await motion('no-preference');
  await goto(base+'/app/');
  await until("!!document.querySelector('.code-input')");

  // A string becomes an ordered strip with duplicate accents and stats.
  await setCode('word = "hello"\nword');
  await waitLens('string','word');
  let state=await readLens();
  assert.equal(state.kindLabel,'String','string kind pill');
  assert.deepEqual(state.cells.map(cell=>cell.value),['h','e','l','l','o'],'string cells stay in order');
  assert.deepEqual(state.cells.filter(cell=>cell.repeat).map(cell=>cell.count),['×2','×2'],'both l cells show their repeat count');
  assert.equal(state.cells[2].tone,state.cells[3].tone,'repeated values share a tone');
  assert.ok(new Set(state.cells.map(cell=>cell.tone)).size>=2,'the strip uses more than one tone');
  assert.deepEqual(state.stats,['5 chars','4 unique','1 repeat'],'string stats');
  assert.equal(state.strip.role,'list','strip is a list');
  assert.equal(state.strip.items,5,'strip has five list items');
  assert.equal(state.cells[2].role,'listitem','cell is a list item');
  assert.ok(state.cells[2].label.includes('Index 2')&&state.cells[2].label.includes('appears 2 times'),'cell label describes its repeat');
  assert.equal(state.bars.length,4,'string keeps frequency bars');
  assert.deepEqual(state.bars.find(bar=>bar.key==='"l"'),{key:'"l"',value:'2',width:'100%',text:false},'repeated-letter bar');

  // An array gets the same strip, numeric min/max and scalar cells.
  await setCode('nums = [3, 1, 4, 1, 5]\nnums');
  await waitLens('array','nums');
  state=await readLens();
  assert.equal(state.kindLabel,'Array','array kind pill');
  assert.deepEqual(state.cells.map(cell=>cell.value),['3','1','4','1','5'],'array cells stay in order');
  assert.deepEqual(state.stats,['5 items','4 unique','1 repeat','min 1','max 5'],'array stats include min and max');
  assert.ok(state.cells[1].repeat&&state.cells[3].repeat&&state.cells[1].tone===state.cells[3].tone,'repeated array values share a tone');
  assert.ok(state.bars.some(bar=>bar.key==='1'&&bar.value==='2'),'array frequency bar');
  assert.ok(state.overflow.horizontal<=1&&state.overflow.visualHorizontal<=1,'array lens has no sideways overflow');
  assert.ok(state.overflow.cellsFit&&state.overflow.barsFit,'array cells and bars stay inside the preview');
  assert.ok(state.size.scrollHeight<=state.size.clientHeight+1,'five-item array fits without scrolling');

  // Long values are bounded and keep the rest behind a +N cell.
  await setCode('values = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120, 130, 140, 150, 160, 170, 180]\nvalues');
  await waitLens('array','values');
  state=await readLens();
  assert.equal(state.cells.length,16,'long array stops at 16 cells');
  assert.equal(state.more,'+2','long array shows the remaining count');
  assert.equal(state.strip.items,17,'long strip includes the +N item');
  assert.ok(state.overflow.horizontal<=1&&state.overflow.cellsFit,'long array wraps inside the preview');
  assert.ok(state.size.scrollHeight>state.size.clientHeight,'long array scrolls vertically');

  // A number gets a sign tone and a log-scale gauge.
  await setCode('n = -375\nn');
  await waitLens('number','n');
  state=await readLens();
  assert.equal(state.kindLabel,'Integer','number kind pill');
  assert.deepEqual(state.stats,['Negative'],'negative number stat');
  assert.equal(state.number.sign,'negative','number card sign');
  assert.equal(state.number.display,'-375','number display');
  assert.deepEqual(state.number.ticks,['0','10','100','1k','10k+'],'gauge ticks');
  assert.ok(state.number.fillPx>0&&state.number.fill.endsWith('%'),'gauge fill has width');
  assert.ok(state.notes.includes('Magnitude on a log scale'),'gauge note');

  // Ruby hashes stay entry bars and expose their kind.
  await setCode('h = {a: 2, b: 5, c: 1}\nh');
  await waitLens('object','h');
  state=await readLens();
  assert.equal(state.kindLabel,'Object','object kind pill');
  assert.deepEqual(state.stats,['3 entries'],'object entry count');
  assert.deepEqual(state.bars.map(bar=>bar.key),['a','b','c'],'object keys');
  assert.deepEqual(state.bars.map(bar=>bar.width),['40%','100%','20%'],'object proportional bars');
  assert.ok(state.notes.includes('Entries · 3'),'object entry note');

  // Reduced motion turns the entry animation off; normal motion staggers cells.
  await motion('reduce');
  await setCode('word = "hello"\nword');
  await waitLens('string','word');
  state=await readLens();
  assert.ok(state.cells.every(cell=>cell.animation==='none'),'reduced motion keeps cells static');
  await motion('no-preference');
  await setCode('nums = [3, 1, 4, 1, 5]\nnums');
  await waitLens('array','nums');
  state=await readLens();
  assert.ok(state.cells.every(cell=>cell.animation==='flow-cell-in'),'normal motion animates cells in');
  assert.ok(parseFloat(state.cells[3].delay)>parseFloat(state.cells[0].delay),'cells stagger in order');

  // The trace card reuses the lens once auto-run settles: ordered cells for
  // strings and arrays, and a slim gauge for numbers.
  await motion('reduce');
  await setCode('word = "hello"\nword');
  await until("(()=>{const h=document.querySelector('#live-preview-insight');return !!(h&&!h.hidden&&h.querySelector('.live-value-lens[data-kind=string] .flow-cell'));})()");
  const trace=await ev(`(()=>{
    const host=document.querySelector('#live-preview-insight');
    const flow=document.querySelector('.live-preview .flow-sample');
    const wrap=host.querySelector('.live-value-lens');
    const card=host.querySelector('.live-values').getBoundingClientRect();
    const cells=wrap?[...wrap.querySelectorAll('.flow-cell')]:[];
    return {
      lensKind:wrap?.dataset.kind||'',
      cells:cells.map(cell=>({value:cell.querySelector('.flow-cell-value')?.textContent||'',repeat:cell.classList.contains('is-repeat'),count:cell.dataset.count||'',role:cell.getAttribute('role'),label:cell.getAttribute('aria-label')||''})),
      stats:wrap?.querySelector('.live-value-stats')?.textContent||'',
      flowHidden:flow?getComputedStyle(flow).display==='none':false,
      fits:cells.every(cell=>{const r=cell.getBoundingClientRect();return r.width===0||(r.left>=card.left-1&&r.right<=card.right+1);}),
      host:{scrollHeight:host.scrollHeight,clientHeight:host.clientHeight}
    };
  })()`);
  assert.equal(trace.lensKind,'string','trace shows a string lens');
  assert.deepEqual(trace.cells.map(cell=>cell.value),['h','e','l','l','o'],'trace string cells stay in order');
  assert.deepEqual(trace.cells.filter(cell=>cell.repeat).map(cell=>cell.count),['×2','×2'],'trace string repeat badges');
  assert.equal(trace.stats,'5 chars · 4 unique · 1 repeat','trace string stats');
  assert.equal(trace.cells[2].role,'listitem','trace cell is a list item');
  assert.ok(trace.cells[2].label.includes('appears 2 times'),'trace cell label describes repeats');
  assert.ok(trace.flowHidden,'trace card takes over from the pending preview card');
  assert.ok(trace.fits,'trace cells stay inside the values card');
  assert.ok(trace.host.scrollHeight<=trace.host.clientHeight+1,'trace string card fits without scrolling');

  await setCode('nums = [3, 1, 4, 1, 5]\ntotal = 0\nnums.each do |n|\n  total += n\nend\ntotal');
  await until("(()=>{const h=document.querySelector('#live-preview-insight');return !!h&&!h.hidden&&[...h.querySelectorAll('.live-value-name')].some(n=>n.textContent==='nums')&&[...h.querySelectorAll('.live-value-name')].some(n=>n.textContent==='total');})()");
  const loopTrace=await ev(`(()=>{
    const host=document.querySelector('#live-preview-insight');
    const lens=host.querySelector('.live-value-lens[data-kind=array]');
    const number=host.querySelector('.live-value-lens[data-kind=number]');
    const card=host.querySelector('.live-values').getBoundingClientRect();
    const cells=lens?[...lens.querySelectorAll('.flow-cell')]:[];
    const fill=number?.querySelector('.live-value-gauge .flow-gauge-fill');
    return {
      cells:cells.map(cell=>cell.querySelector('.flow-cell-value')?.textContent||''),
      repeats:cells.filter(cell=>cell.classList.contains('is-repeat')).length,
      stats:lens?.querySelector('.live-value-stats')?.textContent||'',
      names:[...host.querySelectorAll('.live-value-name')].map(n=>n.textContent),
      rows:[...host.querySelectorAll('.live-value-row')].length,
      number:{sign:number?.dataset.sign||'',width:fill?.style.width||'',px:Math.round(fill?.getBoundingClientRect().width||0)},
      fits:cells.every(cell=>{const r=cell.getBoundingClientRect();return r.left>=card.left-1&&r.right<=card.right+1;}),
      host:{scrollHeight:host.scrollHeight,clientHeight:host.clientHeight}
    };
  })()`);
  assert.deepEqual(loopTrace.names,['nums','total'],'trace lists the settled loop values');
  assert.equal(loopTrace.rows,2,'each trace value has a row');
  assert.deepEqual(loopTrace.cells,['3','1','4','1','5'],'trace array lens cells');
  assert.equal(loopTrace.repeats,2,'trace array marks both repeated values');
  assert.equal(loopTrace.stats,'5 items · 4 unique · 1 repeat','trace array stats stay on one line');
  assert.equal(loopTrace.number.sign,'positive','trace number gauge sign');
  assert.ok(loopTrace.number.px>0&&loopTrace.number.width.endsWith('%'),'trace number gauge has width');
  assert.ok(loopTrace.fits,'trace array cells stay inside the values card');
  assert.ok(loopTrace.host.scrollHeight<=loopTrace.host.clientHeight+1,'trace loop card fits without scrolling');

  // Mixed typed values in a trace keep their quotes, counts and stats.
  await setCode('arr = [1, "1", 1]\narr');
  await until("(()=>{const h=document.querySelector('#live-preview-insight');const lens=h?.querySelector('.live-value-lens[data-kind=array]');return !!(h&&!h.hidden&&lens&&lens.querySelectorAll('.flow-cell').length===3);})()");
  const mixedTrace=await ev(`(()=>{
    const host=document.querySelector('#live-preview-insight');
    const lens=host.querySelector('.live-value-lens[data-kind=array]');
    const cells=[...lens.querySelectorAll('.flow-cell')];
    const card=host.querySelector('.live-values').getBoundingClientRect();
    return {
      values:cells.map(cell=>cell.querySelector('.flow-cell-value')?.textContent||''),
      repeats:cells.map(cell=>cell.classList.contains('is-repeat')),
      counts:cells.map(cell=>cell.dataset.count||''),
      stats:lens.querySelector('.live-value-stats')?.textContent||'',
      fits:cells.every(cell=>{const r=cell.getBoundingClientRect();return r.left>=card.left-1&&r.right<=card.right+1;}),
      host:{scrollHeight:host.scrollHeight,clientHeight:host.clientHeight}
    };
  })()`);
  assert.deepEqual(mixedTrace.values,['1','"1"','1'],'mixed trace cells keep typed quotes');
  assert.deepEqual(mixedTrace.repeats,[true,false,true],'only the repeated numeric 1 is marked');
  assert.deepEqual(mixedTrace.counts,['×2','','×2'],'mixed trace badges match typed counts');
  assert.equal(mixedTrace.stats,'3 items · 2 unique · 1 repeat','mixed trace stats count types separately');
  assert.ok(mixedTrace.fits,'mixed trace cells stay inside the card');
  assert.ok(mixedTrace.host.scrollHeight<=mixedTrace.host.clientHeight+1,'mixed trace card fits without scrolling');

  // Narrow phone rail: the trace strip stays one row and scrolls sideways.
  await page('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:false});
  await sleep(500);
  await setCode('nums = [3, 1, 4, 1, 5]\nnums');
  await until("(()=>{const h=document.querySelector('#live-preview-insight');const lens=h?.querySelector('.live-value-lens[data-kind=array]');return !!(h&&!h.hidden&&lens&&lens.querySelectorAll('.flow-cell').length===5);})()");
  // Typing focuses Methods on the phone split; open Result to show the trace.
  await ev("document.querySelector('.sig-rail-tab[data-sig-target=result]')?.click()");
  await until("(()=>{const lens=document.querySelector('#live-preview-insight .live-value-lens[data-kind=array]');return !!(lens&&lens.getBoundingClientRect().width>0);})()");
  await sleep(200);
  const phone=await ev(`(()=>{
    const host=document.querySelector('#live-preview-insight');
    const lens=host.querySelector('.live-value-lens[data-kind=array]');
    const strip=lens.querySelector('.flow-strip');
    const stats=lens.querySelector('.live-value-stats');
    const cells=[...strip.querySelectorAll('.flow-cell')];
    const sr=strip.getBoundingClientRect();
    const hr=host.getBoundingClientRect();
    return {
      visible:hr.width>0&&hr.height>0,
      cells:cells.length,
      wrap:getComputedStyle(strip).flexWrap,
      overflowX:getComputedStyle(strip).overflowX,
      rowHeight:Math.round(sr.height),
      topSpread:Math.round(Math.max(...cells.map(c=>c.getBoundingClientRect().top))-Math.min(...cells.map(c=>c.getBoundingClientRect().top))),
      scrollable:strip.scrollWidth>strip.clientWidth,
      statsHeight:Math.round(stats.getBoundingClientRect().height),
      statsOverflow:stats.scrollWidth-stats.clientWidth,
      host:{scrollHeight:host.scrollHeight,clientHeight:host.clientHeight},
      pageOverflow:document.documentElement.scrollWidth-document.documentElement.clientWidth
    };
  })()`);
  assert.ok(phone.visible,'phone trace card is visible');
  assert.equal(phone.cells,5,'phone trace keeps all five cells');
  assert.equal(phone.wrap,'nowrap','phone trace strip stays on one row');
  assert.equal(phone.overflowX,'auto','phone trace strip scrolls sideways');
  assert.ok(phone.scrollable,'phone trace strip overflows sideways instead of stacking');
  assert.ok(phone.topSpread<=1,'phone trace cells share one row');
  assert.ok(phone.rowHeight<=40,'phone trace strip keeps a single-row height');
  assert.ok(phone.statsHeight<=20,'phone trace stats stay one compact line');
  assert.ok(phone.host.scrollHeight<=phone.host.clientHeight+2,'phone trace card fits without scrolling');
  assert.ok(phone.pageOverflow<=1,'phone trace has no sideways page scroll');

  clean();
  console.log('Checks: all passed');
});
