// Bounded loop plans for methods that visit each item. Pure: these plans never
// execute learner code. They use the same literal/observed receiver rules as
// methodPreview, then describe one loop step at a time for the visualizer.
import {receiverValue} from './method-preview.js';
import {scanCalls,callArgs} from './call-args.js';
const MAX_TOKENS=12;
const LOOP_METHODS={
  ruby:{
    each:{returnsSelf:true},
    each_char:{kind:'chars',returnsSelf:true},
    each_byte:{kind:'bytes',returnsSelf:true},
    each_line:{kind:'lines',returnsSelf:true},
    each_index:{kind:'indices',returnsSelf:true},
    each_key:{kind:'keys',returnsSelf:true},
    each_value:{kind:'values',returnsSelf:true},
    each_pair:{kind:'pairs',returnsSelf:true},
    each_entry:{kind:'entries',returnsSelf:true},
    each_cons:{kind:'cons',returnsSelf:true,needsSize:true},
    each_slice:{kind:'slice',returnsSelf:true,needsSize:true},
    each_with_index:{returnsSelf:true,index:true},
    each_with_object:{note:'passes each item and a memo to the block'},
    reverse_each:{returnsSelf:true,reverse:true},
    times:{kind:'times',returnsSelf:true},
    upto:{kind:'upto',returnsSelf:true,needsLimit:true},
    downto:{kind:'downto',returnsSelf:true,needsLimit:true},
    step:{kind:'step',returnsSelf:true,needsLimit:true},
    map:{note:'builds a new array from the block'},
    collect:{note:'builds a new array from the block'},
    flat_map:{note:'builds a new array from the block'},
    collect_concat:{note:'builds a new array from the block'},
    select:{note:'keeps items that pass the block'},
    filter:{note:'keeps items that pass the block'},
    reject:{note:'drops items that pass the block'},
    find:{note:'stops at the first match'},
    detect:{note:'stops at the first match'},
    find_index:{note:'returns the matching index'},
    'any?':{note:'checks whether any item passes'},
    'all?':{note:'checks whether every item passes'},
    'none?':{note:'checks whether no item passes'},
    'one?':{note:'checks whether exactly one item passes'},
    count:{note:'counts items that pass the block',noString:true},
    sum:{note:'adds the block values'},
    min:{note:'finds the smallest block value'},
    max:{note:'finds the largest block value'},
    minmax:{note:'finds the smallest and largest'},
    sort:{note:'orders items with the block'},
    sort_by:{note:'orders items by the block'},
    group_by:{note:'groups items by the block'},
    partition:{note:'splits items into two arrays'},
    reduce:{note:'combines items with an accumulator'},
    inject:{note:'combines items with an accumulator'},
    take_while:{note:'takes items while the block passes'},
    drop_while:{note:'skips items while the block passes'},

  },
  javascript:{
    forEach:{index:true,note:'returns undefined'},
    map:{index:true,note:'builds a new array from the callback'},
    filter:{index:true,note:'keeps items that pass the callback'},
    find:{index:true,note:'stops at the first match'},
    findIndex:{index:true,note:'returns the matching index'},
    some:{index:true,note:'checks whether any item passes'},
    every:{index:true,note:'checks whether every item passes'},
    flatMap:{index:true,note:'builds a new array from the callback'},
    reduce:{note:'combines items with an accumulator'},
    reduceRight:{reverse:true,note:'combines items from right to left'}
  }
};
function shortJson(value,max=36){
  let text;
  try{text=JSON.stringify(value);}catch{text=String(value);}
  if(text===undefined)text=String(value);
  return text.length>max?text.slice(0,max-1)+'…':text;
}
export function loopMethodNeedsArgs(language,method){
  const spec=LOOP_METHODS[language]?.[method];
  return Boolean(spec&&(spec.needsSize||spec.needsLimit||spec.kind==='step'));
}
// Return the argument-taking loop call the caret is inside or at the end of.
// Used to keep the method card open while the learner types `each_cons(2)`.
export function loopCallAtCaret(source,caret=source?.length??0,language){
  const end=Math.max(0,Math.min(caret,source?.length??0));
  const calls=scanCalls(source,end,language).filter(call=>call.receiver&&loopMethodNeedsArgs(language,call.method));
  if(!calls.length)return null;
  const open=calls.filter(call=>!call.closed).sort((a,b)=>b.open-a.open);
  if(open.length)return open[0];
  const trimmed=source.slice(0,end).replace(/\s+$/,'');
  return calls.filter(call=>call.closed&&call.close===trimmed.length-1).sort((a,b)=>b.open-a.open)[0]||null;
}
// Return the ordered values and the block-variable label for a loop method.
function loopInput(spec,value,args=[]){
  const array=Array.isArray(value),str=typeof value==='string';
  const object=value!==null&&typeof value==='object'&&!array;
  const kind=spec.kind||'visit';
  if(kind==='chars'){
    if(str)return {raw:[...value],variable:'character'};
    if(array)return {raw:value,variable:'element'};
    return null;
  }
  if(kind==='bytes'){
    if(str)return {raw:[...new TextEncoder().encode(value)],variable:'byte'};
    if(array&&value.every(item=>Number.isFinite(item)))return {raw:value,variable:'byte'};
    return null;
  }
  if(kind==='lines'){
    if(str){
      const raw=value?value.split(/\r?\n/):[];
      if(value.endsWith('\n'))raw.pop();
      return {raw,variable:'line'};
    }
    if(array)return {raw:value,variable:'line'};
    return null;
  }
  if(kind==='indices'){
    const size=str?[...value].length:array?value.length:0;
    if(!str&&!array)return null;
    return {raw:Array.from({length:size},(_,index)=>index),variable:'index'};
  }
  if(kind==='keys')return object?{raw:Object.keys(value),variable:'key'}:null;
  if(kind==='values')return object?{raw:Object.values(value),variable:'value'}:null;
  if(kind==='pairs'||kind==='entries'){
    if(object)return {raw:Object.entries(value),variable:kind==='pairs'?'pair':'entry',pairs:true};
    if(array)return {raw:value,variable:'element'};
    return null;
  }
  if(kind==='times'){
    if(!Number.isInteger(value)||value<0||value>100000)return null;
    return {raw:Array.from({length:Math.min(value,MAX_TOKENS)},(_,index)=>index),variable:'number',total:value};
  }
  if(kind==='cons'||kind==='slice'){
    const size=args[0];
    if(!Number.isInteger(size)||size<1)return null;
    const items=array?value:str?[...value]:null;
    if(!items)return null;
    const total=kind==='cons'?Math.max(0,items.length-size+1):Math.ceil(items.length/size);
    const raw=[];
    for(let count=0;count<Math.min(total,MAX_TOKENS);count+=1){
      if(kind==='cons')raw.push(items.slice(count,count+size));
      else raw.push(items.slice(count*size,(count+1)*size));
    }
    return {raw,variable:kind==='cons'?'group':'slice',total};
  }
  if(kind==='upto'||kind==='downto'||kind==='step'){
    if(!Number.isInteger(value))return null;
    const limit=args[0];
    const stride=kind==='step'?(args[1]??1):kind==='upto'?1:-1;
    if(!Number.isInteger(limit)||!Number.isInteger(stride)||stride===0)return null;
    const raw=[];
    const inRange=number=>kind==='upto'?number<=limit:kind==='downto'?number>=limit:stride>0?number<=limit:number>=limit;
    for(let number=value;inRange(number);number+=stride){
      raw.push(number);
      if(raw.length>10000)return null;
    }
    return {raw,variable:'number'};
  }
  if(array)return {raw:value,variable:'element'};
  if(str)return {raw:[...value],variable:'character'};
  if(object)return {raw:Object.entries(value),variable:'pair',pairs:true};
  return null;
}
export function methodLoopPreview({source,caret=source.length,language,receiver,chain=[],method,observed}){
  const spec=LOOP_METHODS[language]?.[method];
  if(!spec)return {available:false};
  const args=callArgs(source,caret,method,language);
  if(spec.needsSize&&(!Number.isInteger(args[0])||args[0]<1))return {available:false,reason:'Add a positive size, for example '+method+'(2).'};
  if(spec.needsLimit&&!Number.isInteger(args[0]))return {available:false,reason:'Add a limit, for example '+method+'(10).'};
  if(spec.kind==='step'&&args[1]!==undefined&&(!Number.isInteger(args[1])||args[1]===0))return {available:false,reason:'Use a non-zero integer step, for example step(10, 2).'};
  const state=receiverValue({source,caret,language,receiver,chain,observed,allowCall:true});
  if(!state)return {available:false};
  if(spec.noString&&typeof state.value==='string')return {available:false};
  const input=loopInput(spec,state.value,args);
  if(!input)return {available:false};
  const total=input.total??input.raw.length;
  const offset=spec.reverse?Math.max(0,input.raw.length-MAX_TOKENS):0;
  const shown=spec.reverse?input.raw.slice(offset):input.raw.slice(0,MAX_TOKENS);
  const more=Math.max(0,total-shown.length);
  const tokens=shown.map((item,index)=>({
    display:input.pairs&&Array.isArray(item)?shortJson(item[0],18)+' => '+shortJson(item[1],24):shortJson(item),
    extra:spec.index&&!spec.kind?'index = '+(offset+index):'',
    index:offset+index
  }));
  const noun=total===1?'item':'items';
  const resultNote=spec.returnsSelf
    ?'returns self  '+shortJson(state.value,64)
    :spec.note||'passes each item to the block';
  const previewTokens=(spec.reverse?tokens.slice(-6).reverse():tokens.slice(0,6)).map(token=>token.display).join(', ');
  const remaining=Math.max(0,total-Math.min(6,tokens.length));
  const blockLabel=language==='javascript'?'with a callback':'with a block';
  const label=tokens.length?`${method} loops over ${total} ${noun} ${blockLabel}: ${previewTokens}${remaining?', and '+remaining+' more':''}. ${resultNote}.`:`${method} loops over 0 ${noun} ${blockLabel}. ${resultNote}.`;
  return {
    available:true,
    method,
    variable:input.variable,
    tokens,
    total,
    more,
    reverse:Boolean(spec.reverse),
    blockLabel,
    meta:method+' · '+total+' '+noun,
    resultNote,
    badge:'↻ '+total+' '+(total===1?'item':'items'),
    label
  };
}
export function loopBadge(loop){return loop?.available?loop.badge:'';}
