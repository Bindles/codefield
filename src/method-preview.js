// Bounded, pure previews. Never evaluates learner code or calls its methods.
import {liveBindings,evaluateLine,rubyBlockBindings} from './live-values.js';
import {hasArgumentPreview,previewKnownArgumentValue,previewMethodArgument} from './argument-preview.js';
const missing=Symbol('unknown');
function literal(text){
  text=text.trim();
  if(text==='true'||text==='True')return true;
  if(text==='false'||text==='False')return false;
  if(text==='nil'||text==='None'||text==='null')return null;
  if(text.length>4000||text.includes('#{'))return missing;
  if(/^"(?:[^"\\]|\\["\\nrt])*"$/.test(text)){try{return JSON.parse(text)}catch{return missing}}
  if(/^'[^'\\]*'$/.test(text))return text.slice(1,-1);
  if(/^-?\d+(?:\.\d+)?$/.test(text))return Number(text);
  if(text.startsWith('{') && text.endsWith('}')){try{const obj=JSON.parse(text);if(Object.keys(obj).length<=100)return obj}catch{}return missing}
  if(text.startsWith('[') && text.endsWith(']')){try{const normalized=text.replace(/'([^'\\]*)'/g,(_,value)=>JSON.stringify(value));const a=JSON.parse(normalized);return Array.isArray(a) && a.length<=200 && a.every(item=>typeof item==='string' || typeof item==='number' && Number.isFinite(item) || typeof item==='boolean' || item===null)?a:missing}catch{return missing}}
  return missing;
}
const names={c:{strlen:'length'},go:{len:'length',Clone:'copy'},elixir:{length:'length',count:'length',reverse:'reverse',sum:'sum'},ruby:{keys:'keys',values:'values',first:'first',last:'last',sum:'sum',min:'min',max:'max',sort:'sort',chars:'chars',bytes:'bytes',codepoints:'codepoints',lines:'lines',tally:'tally',join:'join',reverse:'reverse',uniq:'uniq',length:'length',size:'length',upcase:'upper',downcase:'lower',capitalize:'capitalize',swapcase:'swapcase',strip:'strip',lstrip:'lstrip',rstrip:'rstrip','empty?':'empty'},python:{len:'length',sorted:'sort',upper:'upper',lower:'lower',casefold:'lower',capitalize:'capitalize',swapcase:'swapcase',title:'title',copy:'copy',strip:'strip',lstrip:'lstrip',rstrip:'rstrip',split:'words',splitlines:'lines',__len__:'length'},javascript:{keys:'keys',values:'values',entries:'entries',length:'length',toReversed:'reverse',toSorted:'sort',toUpperCase:'upper',toLowerCase:'lower',toLocaleUpperCase:'upper',toLocaleLowerCase:'lower',slice:'copy',substring:'copy',trim:'strip',trimStart:'lstrip',trimEnd:'rstrip',charAt:'char_at',at:'at',join:'join'},rust:{to_uppercase:'upper',to_lowercase:'lower',to_ascii_uppercase:'upper',to_ascii_lowercase:'lower',clone:'copy',to_string:'copy',to_owned:'copy',as_str:'copy',as_slice:'copy',to_vec:'copy',as_bytes:'bytes',bytes:'bytes',into_bytes:'bytes',char_indices:'char_indices',chars:'chars',lines:'lines',split_whitespace:'words',split_ascii_whitespace:'words',len:'length',is_empty:'empty',is_ascii:'is_ascii',trim:'strip',trim_start:'lstrip',trim_end:'rstrip',first:'first',last:'last',sum:'sum',min:'min',max:'max',sort:'sort',reverse:'reverse',join:'join',count:'count'},cpp:{size:'length',length:'length',empty:'empty'},java:{toUpperCase:'upper',toLowerCase:'lower',length:'length',isEmpty:'empty',trim:'strip',strip:'strip',toCharArray:'chars',chars:'chars'},csharp:{ToUpperInvariant:'upper',ToLowerInvariant:'lower',ToUpper:'upper',ToLower:'lower',Length:'length',Count:'length',Trim:'strip',TrimStart:'lstrip',TrimEnd:'rstrip',ToCharArray:'chars'},crystal:{chars:'chars',reverse:'reverse',uniq:'uniq',size:'length',upcase:'upper',downcase:'lower',strip:'strip',empty:'empty',first:'first',last:'last',sum:'sum',join:'join',sort:'sort'}};
function transform(value,method,language){
  const op=names[language]?.[method];
  const str=typeof value==='string',arr=Array.isArray(value);
  if(str && ['rust','c','go'].includes(language) && op==='length'){
    const text=language==='c'?value.split('\0')[0]:value;
    return new TextEncoder().encode(text).length;
  }
  // Case mapping can differ by runtime and locale; slicing and counting are exact.
  if(str && /[^\x20-\x7e]/.test(value) && ['upper','lower','capitalize','swapcase','title'].includes(op))return missing;
  if(language==='java'&&str&&((op==='upper'&&value.includes('i'))||(op==='lower'&&value.includes('I'))))return missing;
  if(value!==null && typeof value==='object' && !arr){
    if(op==='keys')return Object.keys(value);
    if(op==='values')return Object.values(value);
    if(op==='entries')return Object.entries(value);
  }
  if(arr && value.every(Number.isFinite)){
    if(op==='sum')return value.reduce((a,b)=>a+b,0);
    if(op==='sort')return [...value].sort((a,b)=>a-b);
    if(op==='min')return value.length?Math.min(...value):null;
    if(op==='max')return value.length?Math.max(...value):null;
  }
  if(arr && op==='first')return value[0]??null;
  if(arr && op==='last')return value.at(-1)??null;
  if(op==='upper'&&str)return value.toUpperCase();
  if(op==='lower'&&str)return value.toLowerCase();
  if(op==='capitalize'&&str)return value.charAt(0).toUpperCase()+value.slice(1).toLowerCase();
  if(op==='swapcase'&&str)return [...value].map(ch=>ch===ch.toUpperCase()?ch.toLowerCase():ch.toUpperCase()).join('');
  if(op==='title'&&str)return value.replace(/\w\S*/g,word=>word.charAt(0).toUpperCase()+word.slice(1).toLowerCase());
  if(op==='strip'&&str)return value.replace(/^[ \t\r\n\f\v]+|[ \t\r\n\f\v]+$/g,'');
  if(op==='lstrip'&&str)return value.replace(/^[ \t\r\n\f\v]+/,'');
  if(op==='rstrip'&&str)return value.replace(/[ \t\r\n\f\v]+$/,'');
  if(op==='words'&&str){const trimmed=value.replace(/^[ \t\r\n\f\v]+|[ \t\r\n\f\v]+$/g,'');return trimmed?trimmed.split(/[ \t\r\n\f\v]+/):[];}
  if(op==='lines'&&str)return value.split(/\r?\n/);
  if(op==='chars'&&str)return [...value];
  if(op==='codepoints'&&str)return [...value].map(ch=>ch.codePointAt(0));
  if(op==='bytes'&&str)return [...new TextEncoder().encode(value)];
  if(op==='char_indices'&&str)return [...value].map((ch,index)=>[index,ch]);
  if(op==='is_ascii'&&str)return /^[\x00-\x7f]*$/.test(value);
  if(op==='char_at'&&str)return value.charAt(0);
  if(op==='at'&&(str||arr))return str?[...value][0]??null:value[0]??null;
  if(op==='count'&&(str||arr))return str?[...value].length:value.length;
  if(op==='join'&&arr&&value.every(item=>typeof item==='string'||Number.isSafeInteger(item)))return value.join(language==='javascript'?',':'');
  if(op==='reverse'&&(str||arr))return str?[...value].reverse().join(''):[...value].reverse();
  if(op==='length'&&(str||arr))return value.length;
  if(op==='empty'&&(str||arr))return value.length===0;
  if(op==='copy'&&(str||arr))return arr?[...value]:value;
  if(op==='uniq'&&arr)return [...new Set(value)];
  if(op==='tally'&&arr){const counts=Object.create(null);for(const item of value){if(typeof item!=='string')return missing;counts[item]=(counts[item]||0)+1;}return counts;}
  return missing;
}
export function previewKnownValue(value,method,language){
  if(hasArgumentPreview(language,method)){
    const result=previewKnownArgumentValue(value,method,language);
    if(result.available)return result;
  }
  const after=transform(value,method,language);
  return after===missing?{available:false}:{available:true,before:value,after,label:'Value preview'};
}
export function receiverValue({source,caret=source.length,language,receiver,chain=[],observed,allowCall=false}){
  if(!receiver||source.length>100000||chain.length>20)return null;
  const prefix=source.slice(0,caret),lineStart=prefix.lastIndexOf('\n')+1;
  // Do not infer through control flow, aliases, calls, or possible mutations.
  const vars=new Map();
  const hasObservation=observed && Object.hasOwn(observed.values || {},receiver);
  if(!hasObservation)for(const line of prefix.slice(0,lineStart).split('\n')){
    if(!line.trim()||/^\s*(?:#|\/\/)/.test(line))continue;
    const m=line.match(/^\s*(?:(?:let|const|var|auto|string|String)\s+(?:mut\s+)?)?([A-Za-z_]\w*)\s*=\s*(.*?)\s*;?\s*$/);
    // Calls on the receiver can mutate it, and control-flow lines make the
    // receiver's value branch-dependent. Refuse those; other wrapper/call
    // lines before the selection do not change a literal receiver, so skip
    // them instead of suppressing a useful preview.
    if(!m){
      if(/^\s*(?:if|else|elsif|while|for|until|unless|case|when|match|loop|begin|rescue|ensure|try|catch|switch|guard|with)\b/.test(line)) return null;
      if(new RegExp('^\\s*'+receiver.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\s*\\.').test(line)){
        // A multiline loop call opens on the line before its arguments; that
        // line is the call being previewed, not a mutation to refuse.
        if(!(allowCall && /\(\s*$/.test(line)))return null;
      }
      continue;
    }
    const value=literal(m[2]);if(value===missing)return null;vars.set(m[1],value);
  }
  const lineEnd=source.indexOf('\n',lineStart), current=source.slice(lineStart,lineEnd<0?source.length:lineEnd);
  const currentMatch=current.match(/^\s*(?:(?:let|const|var|auto|string|String)\s+(?:mut\s+)?)?([A-Za-z_]\w*)\s*=\s*(.*?)\s*;?\s*$/);
  const receiverCall='^\\s*'+receiver.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\s*\\.\\s*[A-Za-z_]\\w*[!?]?\\s*\\(';
  if(!allowCall && !currentMatch && new RegExp(receiverCall).test(current)) return null;
  if(!hasObservation && !vars.has(receiver) && currentMatch && currentMatch[1]===receiver){
    const value=literal(currentMatch[2]);if(value!==missing)vars.set(receiver,value)
  }
  let value=hasObservation?observed.values[receiver]:vars.has(receiver)?vars.get(receiver):literal(receiver);
  if(value===missing)return null;
  for(const step of chain){value=transform(value,step,language);if(value===missing)return null;}
  const label=hasObservation?(observed.label?'Observed value · '+observed.label:'Observed value'):'Value preview';
  return {value,label};
}
export function methodPreview({source,caret=source.length,language,receiver,chain=[],method,observed}){
  const unavailable={available:false,reason:'Preview needs a known literal value and a supported call without arguments.'};
  const argumentCall=hasArgumentPreview(language,method);
  const state=receiverValue({source,caret,language,receiver,chain,observed,allowCall:argumentCall});
  if(!state)return unavailable;
  if(argumentCall){
    const result=previewMethodArgument({source,caret,language,receiver,chain,method,value:state.value});
    if(result.available)return {...result,label:state.label};
    return {...unavailable,reason:result.reason||unavailable.reason};
  }
  const after=transform(state.value,method,language);
  return after===missing?unavailable:{available:true,before:state.value,after,label:state.label};
}
export function transformText(result){return result?.available?JSON.stringify(result.before)+' → '+JSON.stringify(result.after):'';}

export function previewText(result){
  if(!result.available)return result.reason;
  const text=result.label+'\n'+JSON.stringify(result.before)+' → '+JSON.stringify(result.after);
  if(result.argument===undefined)return text;
  return text+'\n'+(result.argumentExample?'Example argument (index 0): ':'Argument: ')+JSON.stringify(result.argument);
}

// Preview a complete standalone expression or method chain with the same
// bounded rules. The chain path keeps the richer before/after pair; everything
// else uses the live evaluator so arithmetic and callbacks also preview while
// the learner types. Neither path executes learner code.
export function expressionPreview(source,caret,language,observed){
  const prefix=source.slice(0,caret),line=prefix.slice(prefix.lastIndexOf('\n')+1).trim();
  if(!line)return null;
  if(/^[A-Za-z_]\w*(?:\.[A-Za-z_]\w*[!?]?(?:\(\))?)+$/.test(line)){
    const parts=line.replace(/\(\)/g,'').split('.'),receiver=parts.shift(),method=parts.pop();
    const result=methodPreview({source,caret,language,receiver,chain:parts,method,observed});
    if(result.available)return {...result,expression:line,assignment:false};
  }
  const live=evaluateLine(source,caret,language,observed?.values);
  if(!live)return null;
  return {available:true,assignment:live.assignment,expression:live.expression,after:live.value,label:live.label};
}
// Values in the program as written, evaluated with the bounded live evaluator.
// A runtime snapshot still wins, because observed values are the source of truth.
export function visibleBindings(source, language, observed, caret = source.length) {
  const bindings = liveBindings(source, language);
  // Block parameters are real bindings inside a Ruby block. A bounded sample
  // keeps the current-value strip useful at any depth without pretending the
  // sample is the final runtime value.
  if (language === 'ruby' && Number.isInteger(caret) && caret >= 0) {
    for (const [name, entry] of rubyBlockBindings(source, caret, language, bindings)) bindings.set(name, entry);
  }
  for (const [name,value] of Object.entries(observed?.values || {})) {
    bindings.set(name,{known:true,value,origin:observed.label || 'Observed'});
  }
  return bindings;
}
