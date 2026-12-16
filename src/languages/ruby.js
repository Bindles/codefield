// Lightweight, best-effort highlighting; never evaluates the user's code.
import {completionContext} from '../completion.js';
let rubyInferContext=null;
let rubyInferPromise=null;
const rubyInferListeners=new Set();
// Registered by the workspace once the lazy analysis graph is available, or
// by this tokenizer's own on-demand import on surfaces outside the Playground.
export function setRubyInferContext(infer){
  if(typeof infer!=='function')return;
  rubyInferContext=infer;
  methodColourCache.clear();
  for(const listener of [...rubyInferListeners]){try{listener()}catch{}}
  rubyInferListeners.clear();
}
export function onRubyInferenceReady(listener){
  if(typeof listener!=='function')return ()=>{};
  if(rubyInferContext){queueMicrotask(listener);return ()=>{};}
  rubyInferListeners.add(listener);
  return ()=>rubyInferListeners.delete(listener);
}
function requestRubyInference(){
  if(rubyInferContext||rubyInferPromise)return;
  rubyInferPromise=import('../inference.js').then(module=>setRubyInferContext(module.inferContext)).catch(()=>{rubyInferPromise=null;});
}
const tokenPattern = /#[^\n]*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b(?:class|module|def|end|do|if|else|elsif|unless|while|until|for|in|return|yield|require|begin|rescue|ensure|case|when|then|true|false|nil|self|and|or|not)\b|\b\d+(?:\.\d+)?\b|:[a-zA-Z_]\w*[!?]?|\.[a-zA-Z_]\w*[!?]?/g;
// Method colours are a pure function of the source prefix before the dot and
// the receiver/chain shape. Reuse them across keystrokes when that prefix is
// unchanged instead of running full inference for every dot in the file on
// each key. Two independent 32-bit rolling hashes fingerprint the prefix.
const methodColourCache=new Map();
const METHOD_COLOUR_LIMIT=512;
const assignmentIdentifier=/[A-Za-z_]\w*/g;
const assignmentTail=/\s*(?:(?:[+\-*/%]|\|\||&&)?=)(?!=)/y;
const RUBY_METHOD_TYPES={String:'string',Array:'array',Hash:'hash',Integer:'integer',Float:'integer',Enumerator:'enumerator'};

function lineStartsOf(source){
  const starts=[0];
  for(let at=source.indexOf('\n');at!==-1;at=source.indexOf('\n',at+1))starts.push(at+1);
  return starts;
}
// One pass over the file records, for each receiver name, the lines where an
// assignment to it can start. The old scan tested every line up to 80 lines
// above the dot; a direct lookup makes each dot constant-time instead.
function indexAssignments(source,starts){
  const index=new Map();
  for(let line=0;line<starts.length;line+=1){
    const start=starts[line];
    const end=line+1<starts.length?starts[line+1]-1:source.length;
    const text=source.slice(start,end);
    assignmentIdentifier.lastIndex=0;
    for(let match=assignmentIdentifier.exec(text);match;match=assignmentIdentifier.exec(text)){
      const at=match.index;
      if(at>0 && /[A-Za-z0-9_]/.test(text[at-1]))continue;
      assignmentTail.lastIndex=at+match[0].length;
      if(!assignmentTail.test(text))continue;
      const name=match[0];
      let list=index.get(name);
      if(!list){list=[];index.set(name,list);}
      list.push({line,index:at});
    }
  }
  return index;
}
function lineIndexAt(starts,position){
  let low=0,high=starts.length-1;
  while(low<high){
    const middle=(low+high+1)>>1;
    if(starts[middle]<=position)low=middle;
    else high=middle-1;
  }
  return low;
}
function receiverContext(source,caret,receiver,starts,assignments){
  const name=receiver?.trim();
  if(!/^[A-Za-z_]\w*$/.test(name)||caret<=0)return '';
  const line=lineIndexAt(starts,caret);
  const entries=assignments.get(name);
  if(!entries||!entries.length)return '';
  const columnInLine=caret-starts[line];
  let low=0,high=entries.length-1,found=-1;
  while(low<=high){
    const middle=(low+high)>>1;
    const entry=entries[middle];
    const beforeDot=entry.line<line || (entry.line===line && entry.index<columnInLine);
    if(beforeDot){found=middle;low=middle+1;}
    else high=middle-1;
  }
  if(found<0)return '';
  const match=entries[found];
  if(line-match.line>79)return '';
  const start=starts[match.line];
  const end=match.line===line?caret:(match.line+1<starts.length?starts[match.line+1]-1:source.length);
  return source.slice(start,end).trim();
}
export function tokenizeRuby(source,{autoInfer=true}={}) {
  const tokens = [];
  // Keep one colour per receiver/chain inside this call too, so repeated
  // chains on one line do not run the same inference twice.
  const callerKinds = new Map();
  let starts=null, assignments=null;
  let hashedTo=0, hashA=0x811c9dc5, hashB=5381;
  const hashPrefixTo=limit=>{
    for(let index=hashedTo;index<limit;index+=1){
      const code=source.charCodeAt(index);
      hashA=Math.imul(hashA^code,0x01000193);
      hashB=(Math.imul(hashB,33)^code)>>>0;
    }
    hashedTo=limit;
  };
  let cursor = 0;
  if(!rubyInferContext && autoInfer && source.includes('.'))requestRubyInference();
  for (const match of source.matchAll(tokenPattern)) {
    if (match.index > cursor) tokens.push({ text: source.slice(cursor, match.index) });
    const text = match[0];
    if(text[0]==='.'){
      const context=completionContext(source,match.index+1);
      let kind='generic';
      if(context){
        if(!starts){starts=lineStartsOf(source);assignments=indexAssignments(source,starts);}
        if(rubyInferContext)hashPrefixTo(match.index);
        const receiver=context.receiver;
        const shapeKey=`${context.blockResult?1:0}:${receiver}:${context.chain?.join('.')||''}`;
        const contextText=receiverContext(source,match.index,receiver,starts,assignments);
        const cached=callerKinds.get(shapeKey);
        if(cached&&cached.context===contextText){
          kind=cached.kind;
        }else{
          let lookupKey=null, reused=false;
          if(rubyInferContext){
            lookupKey=`${hashA.toString(36)}.${hashB.toString(36)}:${shapeKey}:${contextText}`;
            const remembered=methodColourCache.get(lookupKey);
            if(remembered!==undefined){
              kind=remembered;reused=true;
              methodColourCache.delete(lookupKey);
              methodColourCache.set(lookupKey,remembered);
            }
          }
          if(!reused){
            const inferred=rubyInferContext?rubyInferContext(source,match.index,'ruby',receiver,context.chain):null;
            kind=inferred?(context.blockResult?'array':(RUBY_METHOD_TYPES[inferred.type]||'generic')):'generic';
            if(lookupKey){
              if(methodColourCache.size>=METHOD_COLOUR_LIMIT)methodColourCache.delete(methodColourCache.keys().next().value);
              methodColourCache.set(lookupKey,kind);
            }
          }
          callerKinds.set(shapeKey,{context:contextText,kind});
        }
      }
      tokens.push({text:'.'},{text:text.slice(1),type:`method-${kind}`});cursor=match.index+text.length;continue;
    }
    const type = text[0] === '#' ? 'comment' : /["']/.test(text[0]) ? 'string' : /\d/.test(text[0]) ? 'number' : text[0] === ':' ? 'symbol' : 'keyword';
    tokens.push({ text, type });
    cursor = match.index + text.length;
  }
  if (cursor < source.length) tokens.push({ text: source.slice(cursor) });
  return tokens;
}
