// JavaScript sessions use a persistent worker. Use var or globalThis for persistent bindings.
function errorDetails(error) {
  const className = String(error?.name || 'Error');
  const message = String(error?.message || error || 'JavaScript stopped.');
  const detail = String(error?.stack || '');
  const frames = [];
  const seen = new Set();
  for (const row of detail.split('\n')) {
    const pairs = [...row.matchAll(/:(\d+):(\d+)/g)];
    if (!pairs.length) continue;
    const match = pairs[pairs.length - 1];
    const readLine = Number(match[1]);
    const column = Number(match[2]);
    if (!Number.isInteger(readLine) || readLine < 1) continue;
    let label = row.slice(0, match.index).replace(/^\s*at\s+/i, '').replace(/\($/, '').trim();
    // An indirect eval stack contains both the worker frame and a synthetic
    // `<anonymous>` frame. The synthetic frame's line is relative to the
    // learner's source, so keep it even though the worker path is on the row.
    const anonymous = /<anonymous>/.test(label);
    if (/javascript-worker\.js|^node:/i.test(label) && !anonymous) continue;
    if (anonymous) label = '<anonymous>';
    const key = readLine + ':' + column + ':' + label;
    if (seen.has(key)) continue;
    seen.add(key);
    frames.push({line: readLine, column, label: label || 'eval'});
    if (frames.length >= 16) break;
  }
  const own = frames[0] || null;
  return {runtime: 'javascript', className, message, detail, ...(own?.line ? {line: own.line} : {}), ...(own?.column ? {column: own.column} : {}), frames};
}
self.onmessage = async event => {
  if (event.data.type === 'judge') {
    try {
      (0, eval)(event.data.source);
    } catch (error) {
      self.postMessage({ type: 'judge', id: event.data.id, report: { ok: false, loadError: `${error.name}: ${error.message}` }, results: [] });
    }
    return;
  }
  if (event.data.type === 'complete') {
    const chain = Array.isArray(event.data.chain) ? event.data.chain : [];
    const receiver = event.data.receiver;
    let kind = event.data.staticType || '';
    let value;
    // Return types for the calls a learner is most likely to chain. Never run
    // the chain: completion must not cause side effects.
    const returns = {
      String: {split: 'Array', match: 'Array', toUpperCase: 'String', toLowerCase: 'String',
        trim: 'String', trimStart: 'String', trimEnd: 'String', slice: 'String',
        substring: 'String', replace: 'String', replaceAll: 'String', repeat: 'String',
        padStart: 'String', padEnd: 'String', concat: 'String', charAt: 'String', at: 'String'},
      Array: {map: 'Array', filter: 'Array', flat: 'Array', flatMap: 'Array', slice: 'Array',
        splice: 'Array', concat: 'Array', sort: 'Array', reverse: 'Array', fill: 'Array',
        toSorted: 'Array', toReversed: 'Array', toSpliced: 'Array', join: 'String', toString: 'String'},
      Object: {keys: 'Array', values: 'Array', entries: 'Array'}
    };
    if (!kind) {
      if (/^["']/.test(receiver)) kind = 'String';
      else if (receiver.startsWith('[')) kind = 'Array';
      else if (receiver.startsWith('{')) kind = 'Object';
      else {
        const descriptor = Object.getOwnPropertyDescriptor(self, receiver);
        if (descriptor && 'value' in descriptor) {
          value = descriptor.value;
          kind = Array.isArray(value) ? 'Array' : typeof value === 'string' ? 'String'
            : typeof value === 'number' ? 'Number' : typeof value === 'boolean' ? 'Boolean'
              : value === null ? 'null' : 'Object';
        }
      }
    }
    for (const method of chain) {
      const next = returns[kind]?.[method];
      if (!next) { self.postMessage({type:'completion',id:event.data.id,methods:[]}); return; }
      kind = next;
    }
    // A chain result is represented by its inferred type, not by the base
    // value it started from.
    if (chain.length) value = undefined;
    if (value === undefined) {
      if (kind === 'String') value = '';
      else if (kind === 'Array') value = [];
      else if (kind === 'Object') value = {};
      else if (kind === 'Number') value = 0;
      else if (kind === 'Boolean') value = false;
    }
    const methods = new Set();
    try { for (let current = value == null ? null : Object(value); current; current = Object.getPrototypeOf(current)) for (const key of Object.getOwnPropertyNames(current)) methods.add(key); } catch {}
    const receiverType = value == null ? kind || null : Array.isArray(value) ? 'Array' : typeof value === 'string' ? 'String' : kind || typeof value;
    self.postMessage({type:'completion',id:event.data.id,methods:[...methods].sort(),receiverType});
    return;
  }
  const lines=[];
  const outputLimit=200000;
  const outputLimitText='Output limit reached (200,000 characters). Run stopped.';
  let outputBytes=0,outputLimited=false;
  const limitError=()=>{const error=new Error(outputLimitText);error.name='OutputLimitError';return error};
  const write=message=>{
    const used=outputBytes+(lines.length?1:0);
    if(used>=outputLimit){outputLimited=true;throw limitError()}
    const room=outputLimit-used;const line=message.length>room?message.slice(0,room):message;
    lines.push(line);outputBytes=used+line.length;
    if(message.length>room){outputLimited=true;throw limitError()}
  };
  const format = v => {if(typeof v==='string') return v.slice(0,50000);if(v===undefined)return 'undefined';try{const text=JSON.stringify(v,null,2) ?? String(v);return text.length>50000?text.slice(0,50000)+'…':text}catch{return String(v).slice(0,50000)}};
  const outputText=()=>{const joined=lines.join('\n');if(joined.length>outputLimit){outputLimited=true;return joined.slice(0,outputLimit)}return joined};
  const code=/^\s*p[ \t]+\S/m.test(event.data.code) ? (await import('../src/debug-print.js')).debugSource('javascript',event.data.code) : event.data.code;
  const old=console.log; console.log=(...args)=>{write(args.map(format).join(' '))};
  const beforeKeys=new Set(Object.keys(self));
  try {
    const value=(0,eval)(code);
    // REPL conveniences: `_` is the last value, and new globals are listed.
    try { self.__codefieldLast=value; self._=value; } catch {}
    let vars=self.__codefieldVars||[];
    try {
      const added=Object.keys(self).filter(key=>!beforeKeys.has(key)&&key!=='_'&&!key.startsWith('__codefield')&&/^[A-Za-z_$][\w$]*$/.test(key));
      vars=[...new Set([...vars,...added])].slice(-40);
      self.__codefieldVars=vars;
    } catch {}
    self.postMessage({type:'result',id:event.data.id,result:{ok:true,value:format(value).slice(0,200000),type:value===null?'null':typeof value,output:outputText(),outputLimited,methods:value == null?[]:Object.getOwnPropertyNames(Object.getPrototypeOf(value)).sort().slice(0,400),vars}});
  }
  catch(error){self.postMessage({type:'result',id:event.data.id,result:{ok:false,error:error.name==='OutputLimitError'?error.message:`${error.name}: ${error.message}`,errorInfo:errorDetails(error),output:outputText(),outputLimited}})} finally {console.log=old}
};
self.postMessage({type:'ready'});
