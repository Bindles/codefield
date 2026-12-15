// Pure previews for methods that need one argument. When no argument is
// present, the example argument is the receiver's value at index 0: the first
// character of a string or the first element of an array. A complete literal
// argument, once typed, replaces that example. These previews never run code.
import {callAtCaret,parseArgsText,UNKNOWN_ARG} from './call-args.js';

const missing=Symbol('unknown');

// Only pure one-argument methods belong here. `types` narrows a method that is
// valid on only one receiver shape. `missingIndex` is the language's not-found
// result (for example -1, null, or unavailable when omitted).
const ARGUMENT_METHODS={
  ruby:{
    count:{op:'count',optionalArray:true},
    'include?':{op:'includes'},
    'member?':{op:'includes',types:'array'},
    index:{op:'index',missingIndex:null},
    rindex:{op:'last_index',missingIndex:null},
    find_index:{op:'index',missingIndex:null,types:'array'},
    'start_with?':{op:'starts_with'},
    'end_with?':{op:'ends_with'},
    delete_prefix:{op:'drop_prefix'},
    delete_suffix:{op:'drop_suffix'},
    partition:{op:'partition',types:'string'},
    rpartition:{op:'rpartition',types:'string'}
  },
  python:{
    count:{op:'count'},
    index:{op:'index'},
    find:{op:'index',missingIndex:-1,types:'string'},
    rfind:{op:'last_index',missingIndex:-1,types:'string'},
    rindex:{op:'last_index',types:'string'},
    startswith:{op:'starts_with'},
    endswith:{op:'ends_with'},
    removeprefix:{op:'drop_prefix'},
    removesuffix:{op:'drop_suffix'},
    partition:{op:'partition',types:'string'},
    rpartition:{op:'rpartition',types:'string'}
  },
  javascript:{
    includes:{op:'includes'},
    indexOf:{op:'index',missingIndex:-1},
    lastIndexOf:{op:'last_index',missingIndex:-1},
    startsWith:{op:'starts_with'},
    endsWith:{op:'ends_with'}
  },
  rust:{
    contains:{op:'includes'},
    find:{op:'index',missingIndex:null,types:'string'},
    rfind:{op:'last_index',missingIndex:null,types:'string'},
    starts_with:{op:'starts_with'},
    ends_with:{op:'ends_with'},
    strip_prefix:{op:'strip_prefix',types:'string'},
    strip_suffix:{op:'strip_suffix',types:'string'}
  },
  cpp:{
    contains:{op:'includes',types:'string'},
    find:{op:'index',missingIndex:undefined,types:'string'},
    rfind:{op:'last_index',missingIndex:undefined,types:'string'},
    find_first_of:{op:'find_any',missingIndex:undefined,types:'string'},
    find_last_of:{op:'last_find_any',missingIndex:undefined,types:'string'},
    starts_with:{op:'starts_with',types:'string'},
    ends_with:{op:'ends_with',types:'string'}
  },
  java:{
    contains:{op:'includes'},
    indexOf:{op:'index',missingIndex:-1},
    lastIndexOf:{op:'last_index',missingIndex:-1},
    startsWith:{op:'starts_with'},
    endsWith:{op:'ends_with'}
  },
  csharp:{
    Contains:{op:'includes'},
    IndexOf:{op:'index',missingIndex:-1},
    LastIndexOf:{op:'last_index',missingIndex:-1},
    StartsWith:{op:'starts_with'},
    EndsWith:{op:'ends_with'}
  },
  crystal:{
    'includes?':{op:'includes'},
    index:{op:'index',missingIndex:null},
    rindex:{op:'last_index',missingIndex:null},
    'starts_with?':{op:'starts_with'},
    'ends_with?':{op:'ends_with'}
  }
};

function primitive(value){
  return value===null||['string','number','boolean'].includes(typeof value);
}
function same(a,b,language){
  // Python treats bool as an int subclass: True == 1 and False == 0.
  if(language==='python'){
    if(typeof a==='boolean'&&typeof b==='number')return Number(a)===b;
    if(typeof b==='boolean'&&typeof a==='number')return Number(b)===a;
  }
  return a===b||(Number.isNaN(a)&&Number.isNaN(b));
}
function exampleArgument(value){
  if(typeof value==='string')return [...value][0]??missing;
  if(Array.isArray(value))return value.length?value[0]:missing;
  return missing;
}
function rubyCountSelector(value,selector){
  if(typeof selector!=='string')return missing;
  let negate=false,text=selector;
  if(text.startsWith('^')){negate=true;text=text.slice(1);}
  const chars=[...text],set=new Set();
  for(let i=0;i<chars.length;i++){
    const ch=chars[i];
    if(ch==='\\'&&i+1<chars.length){set.add(chars[++i]);continue;}
    if(i+2<chars.length&&chars[i+1]==='-'){
      const from=chars[i].codePointAt(0),to=chars[i+2].codePointAt(0);
      if(from>to||to-from>4096)return missing;
      for(let code=from;code<=to;code++)set.add(String.fromCodePoint(code));
      i+=2;continue;
    }
    set.add(ch);
  }
  return [...value].filter(ch=>negate?!set.has(ch):set.has(ch)).length;
}
function pythonCountString(value,needle){
  if(typeof needle!=='string')return missing;
  if(needle==='')return [...value].length+1;
  let count=0,from=0;
  while(from<=value.length){
    const at=value.indexOf(needle,from);
    if(at<0)break;
    count++;from=at+needle.length;
  }
  return count;
}
function utf8Length(value){
  return new TextEncoder().encode(value).length;
}
// Find a substring and return its offset in the language's index unit.
// JS/Java/C# count UTF-16 code units, Ruby/Python/Crystal characters, and
// Rust/C++ bytes. The one-character example argument is covered by all.
function stringIndex(value,needle,last,language){
  if(!needle)return missing;
  if(language==='javascript'||language==='java'||language==='csharp')return last?value.lastIndexOf(needle):value.indexOf(needle);
  const hay=[...value],parts=[...needle];
  if(parts.length>hay.length)return -1;
  let found=-1;
  for(let i=0;i<=hay.length-parts.length;i++){
    let match=true;
    for(let j=0;j<parts.length;j++)if(hay[i+j]!==parts[j]){match=false;break;}
    if(match){if(!last)return language==='rust'||language==='cpp'?utf8Length(hay.slice(0,i).join('')):i;found=i;}
  }
  if(found<0)return -1;
  return language==='rust'||language==='cpp'?utf8Length(hay.slice(0,found).join('')):found;
}
function findAnyIndex(value,needle,last,language){
  if(typeof needle!=='string'||!needle)return missing;
  const hay=[...value],chars=new Set([...needle]);
  let found=-1;
  for(let i=0;i<hay.length;i++){
    if(!chars.has(hay[i]))continue;
    if(!last)return language==='rust'||language==='cpp'?utf8Length(hay.slice(0,i).join('')):i;
    found=i;
  }
  if(found<0)return -1;
  return language==='rust'||language==='cpp'?utf8Length(hay.slice(0,found).join('')):found;
}
function applyArgument(value,spec,language,argument){
  const op=spec.op,str=typeof value==='string',arr=Array.isArray(value);
  if(op==='count'){
    if(str){
      if(language==='ruby')return rubyCountSelector(value,argument);
      if(language==='python')return pythonCountString(value,argument);
      return missing;
    }
    if(arr&&(language==='ruby'||language==='python')){
      if(!primitive(argument))return missing;
      return value.filter(item=>same(item,argument,language)).length;
    }
    return missing;
  }
  if(op==='includes'){
    if(str){
      if(typeof argument!=='string')return missing;
      return value.includes(argument);
    }
    if(arr){
      if(!primitive(argument))return missing;
      return value.some(item=>same(item,argument,language));
    }
    return missing;
  }
  if(op==='starts_with'){
    if(!str||typeof argument!=='string')return missing;
    return value.startsWith(argument);
  }
  if(op==='ends_with'){
    if(!str||typeof argument!=='string')return missing;
    return value.endsWith(argument);
  }
  if(op==='drop_prefix'){
    if(!str||typeof argument!=='string')return missing;
    return value.startsWith(argument)?value.slice(argument.length):value;
  }
  if(op==='drop_suffix'){
    if(!str||typeof argument!=='string')return missing;
    return value.endsWith(argument)?value.slice(0,value.length-argument.length):value;
  }
  if(op==='strip_prefix'){
    if(!str||typeof argument!=='string')return missing;
    return value.startsWith(argument)?value.slice(argument.length):null;
  }
  if(op==='strip_suffix'){
    if(!str||typeof argument!=='string')return missing;
    return value.endsWith(argument)?value.slice(0,value.length-argument.length):null;
  }
  if(op==='partition'||op==='rpartition'){
    if(!str||typeof argument!=='string'||!argument)return missing;
    const at=op==='partition'?value.indexOf(argument):value.lastIndexOf(argument);
    if(at<0)return op==='partition'?[value,'','']:['','',value];
    return [value.slice(0,at),argument,value.slice(at+argument.length)];
  }
  if(op==='index'||op==='last_index'){
    let found=-1;
    if(str){
      if(typeof argument!=='string')return missing;
      found=stringIndex(value,argument,op==='last_index',language);
      if(found===missing)return missing;
    }else if(arr){
      if(!primitive(argument))return missing;
      if(op==='index')found=value.findIndex(item=>same(item,argument,language));
      else{for(let i=value.length-1;i>=0;i--)if(same(value[i],argument,language)){found=i;break;}}
    }else return missing;
    if(found<0){
      if(spec.missingIndex===undefined)return missing;
      return spec.missingIndex;
    }
    return found;
  }
  if(op==='find_any'||op==='last_find_any'){
    if(!str||typeof argument!=='string')return missing;
    const found=findAnyIndex(value,argument,op==='last_find_any',language);
    if(found===missing||found<0){
      if(found===missing||spec.missingIndex===undefined)return missing;
      return spec.missingIndex;
    }
    return found;
  }
  return missing;
}

export function hasArgumentPreview(language,method){
  return Boolean(ARGUMENT_METHODS[language]?.[method]);
}

function buildArgumentPreview(value,method,language,args,hasTyped){
  const spec=ARGUMENT_METHODS[language]?.[method];
  if(!spec)return {available:false};
  if(spec.types==='string'&&typeof value!=='string')return {available:false};
  if(spec.types==='array'&&!Array.isArray(value))return {available:false};
  // Ruby Array#count is valid with no argument; use its real length result.
  if(spec.optionalArray&&Array.isArray(value)&&!hasTyped){
    return {available:true,before:value,after:value.length,label:'Value preview'};
  }
  let argument,argumentExample=false;
  if(hasTyped){
    if(args.length!==1)return {available:false,reason:'Preview supports one argument for this method.'};
    if(args[0]===UNKNOWN_ARG)return {available:false,reason:'Preview needs a literal argument for this method.'};
    argument=args[0];
  }else{
    argument=exampleArgument(value);
    argumentExample=true;
    if(argument===missing)return {available:false,reason:'The receiver is empty, so there is no index 0 value for an example argument.'};
  }
  const after=applyArgument(value,spec,language,argument);
  if(after===missing){
    return {available:false,reason:argumentExample?'Preview could not apply the index 0 example argument to this call.':'Preview could not apply this argument to this call.'};
  }
  return {available:true,before:value,after,label:'Value preview',argument,argumentExample};
}

export function previewKnownArgumentValue(value,method,language){
  const preview=buildArgumentPreview(value,method,language,[],false);
  return preview.available?preview:{available:false};
}

export function previewMethodArgument({source,caret,language,receiver,chain=[],method,value}){
  const spec=ARGUMENT_METHODS[language]?.[method];
  if(!spec)return {available:false};
  const call=callAtCaret(source,caret,method,language);
  const expected=receiver+chain.map(step=>step.startsWith('[')?step:'.'+step).join('');
  const sameReceiver=Boolean(call&&call.receiver&&call.receiver.replace(/\s+/g,'')===expected.replace(/\s+/g,''));
  // Read a complete typed call only. While the argument is still being typed,
  // keep the index-0 example preview instead of guessing at half a literal.
  const args=sameReceiver&&call.closed?parseArgsText(call.argsText,language):[];
  const hasTyped=sameReceiver&&call.closed&&args.length>0;
  return buildArgumentPreview(value,method,language,args,hasTyped);
}
