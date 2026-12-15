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
function receiverContext(source, caret, receiver, patterns) {
  const name = receiver?.trim();
  if (!/^[A-Za-z_]\w*$/.test(name)) return '';
  let pattern = patterns.get(name);
  if (!pattern) {
    pattern = new RegExp(`(?:^|[^A-Za-z0-9_])${name}\\s*(?:(?:[+\\-*/%]|\\|\\||&&)?=)(?!=)`);
    patterns.set(name, pattern);
  }
  let end = caret;
  for (let scanned = 0; scanned < 80 && end > 0; scanned += 1) {
    const start = source.lastIndexOf('\n', end - 1) + 1;
    const line = source.slice(start, end);
    if (pattern.test(line)) return line.trim();
    if (start === 0) break;
    end = start - 1;
  }
  return '';
}
export function tokenizeRuby(source,{autoInfer=true}={}) {
  const tokens = [];
  // A highlight does not need a full inference pass for every method token.
  // Reuse the first colour for a repeated receiver chain.
  const methodKinds = new Map();
  const receiverPatterns = new Map();
  let cursor = 0;
  if(!rubyInferContext && autoInfer && source.includes('.'))requestRubyInference();
  for (const match of source.matchAll(tokenPattern)) {
    if (match.index > cursor) tokens.push({ text: source.slice(cursor, match.index) });
    const text = match[0];
    if(text[0]==='.'){
      const context=completionContext(source,match.index+1);
      let kind='generic';
      if(context){
        const key=`${context.blockResult?1:0}:${context.receiver}:${context.chain?.join('.')||''}`;
        const contextText=receiverContext(source,match.index,context.receiver,receiverPatterns);
        const cached=methodKinds.get(key);
        if(!cached||cached.context!==contextText){
          const inferred=rubyInferContext?rubyInferContext(source,match.index,'ruby',context.receiver,context.chain):null;
          kind=inferred?(context.blockResult?'array':({String:'string',Array:'array',Hash:'hash',Integer:'integer',Float:'integer',Enumerator:'enumerator'})[inferred.type]||'generic'):'generic';
          methodKinds.set(key,{context:contextText,kind});
        }else kind=cached.kind;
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
