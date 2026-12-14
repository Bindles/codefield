import {debugSource} from '../src/debug-print.js';
let output=[],errors=[],outputBytes=0,errorBytes=0,outputLimited=false,errorLimited=false;
const outputLimit=200000;
const writeOut=line=>{
 const text=String(line);
 if(outputBytes>=outputLimit){outputLimited=true;return}
 const room=outputLimit-outputBytes,chunk=text.length>room?text.slice(0,room):text;
 output.push(chunk);outputBytes+=chunk.length;if(text.length>room)outputLimited=true;
};
const writeErr=line=>{
 const text=String(line);
 if(errorBytes>=outputLimit){errorLimited=true;return}
 const room=outputLimit-errorBytes,chunk=text.length>room?text.slice(0,room):text;
 errors.push(chunk);errorBytes+=chunk.length;if(text.length>room)errorLimited=true;
};
function errorDetails(error){
 const detail=String(error?.message||error||'');
 const frames=[...detail.matchAll(/File\s+["']([^"']+)["'],\s*line\s+(\d+)/g)].map(match=>({path:match[1],line:Number(match[2])}));
 const user=[...frames].reverse().find(frame=>/<exec>|<string>|main|REPL/i.test(frame.path))||frames[frames.length-1]||null;
 const last=detail.split('\n').map(line=>line.trim()).filter(Boolean).reverse().find(line=>/^[A-Za-z_]\w*(?:Error|Exception):/.test(line))||'';
 const classMatch=last.match(/^([A-Za-z_]\w*(?:Error|Exception)):/);
 const message=last.replace(/^[A-Za-z_]\w*(?:Error|Exception):\s*/,'')||detail.split('\n').map(line=>line.trim()).filter(Boolean).pop()||'Python stopped.';
 return {runtime:'python',className:error?.type||classMatch?.[1]||'PythonError',message,detail,line:user?.line,column:1,frames:frames.slice(0,16)};
}
try {
 let python, failure;
 for(const base of [new URL('./vendor/runtimes/',self.location.href).href,'https://cdn.jsdelivr.net/pyodide/v0.27.7/full/']){
   try{
     const {loadPyodide}=await import(base+'pyodide.mjs');
     python=await loadPyodide({indexURL:base,stdout:writeOut,stderr:writeErr});
     break;
   }catch(error){failure=error;}
 }
 if(!python)throw Error('Python could not start. Reconnect and run again, or rebuild the local runtime assets. '+failure?.message);
 python.runPython(`import ast, builtins, json

def __cf_docs(value):
    names = [name for name in dir(value) if not name.startswith('_')]
    docs = {}
    for name in names:
        try:
            docs[name] = getattr(value, name).__doc__ or ''
        except Exception:
            docs[name] = ''
    receiver = value.__name__ if isinstance(value, type) else type(value).__name__
    return {'methods': names, 'docs': docs, 'receiver_type': receiver}

def __cf_complete(receiver, chain_json):
    chain = json.loads(chain_json)
    value = None
    resolved = False
    try:
        value = ast.literal_eval(receiver)
        resolved = True
    except Exception:
        if receiver.isidentifier() and receiver in globals():
            value = globals()[receiver]
            resolved = True
    if not resolved:
        return json.dumps({})
    if chain:
        transitions = {
            'str': {'split': 'list', 'rsplit': 'list', 'splitlines': 'list', 'upper': 'str',
                'lower': 'str', 'strip': 'str', 'lstrip': 'str', 'rstrip': 'str',
                'replace': 'str', 'capitalize': 'str', 'title': 'str', 'swapcase': 'str',
                'casefold': 'str', 'format': 'str', 'join': 'str', 'center': 'str',
                'ljust': 'str', 'rjust': 'str', 'zfill': 'str', 'removeprefix': 'str',
                'removesuffix': 'str', 'encode': 'bytes'},
            'list': {'copy': 'list', 'reverse': 'list', 'sort': 'list'},
            'dict': {'keys': 'list', 'values': 'list', 'items': 'list', 'copy': 'dict'},
            'set': {'union': 'set', 'intersection': 'set', 'difference': 'set',
                'symmetric_difference': 'set', 'copy': 'set'},
            'bytes': {'decode': 'str', 'split': 'list', 'replace': 'bytes'},
            'tuple': {'count': 'int', 'index': 'int'}
        }
        kind = type(value).__name__
        for method in chain:
            kind = transitions.get(kind, {}).get(method)
            if not kind:
                return json.dumps({})
        cls = {'list': list, 'dict': dict, 'set': set, 'tuple': tuple, 'str': str,
            'bytes': bytes, 'int': int, 'float': float, 'bool': bool, 'range': range,
            'complex': complex, 'frozenset': frozenset}.get(kind) or getattr(builtins, kind, None)
        if cls is None:
            return json.dumps({})
        return json.dumps(__cf_docs(cls))
    return json.dumps(__cf_docs(value))
`);
 self.onmessage=async ({data})=>{
  if(data.type==='block-library'){
   const json=python.runPython(`import builtins, json
json.dumps({name: {m: ("method" if callable(getattr(t, m)) else "property") for m in dir(t) if not m.startswith("_")} for name, t in vars(builtins).items() if isinstance(t, type)})`);
   self.postMessage({type:'block-library',groups:JSON.parse(json)});return;
  }
  if(data.type==='complete'){
   try{
    python.globals.set('__cf_receiver', String(data.receiver||''));
    python.globals.set('__cf_chain', JSON.stringify(Array.isArray(data.chain)?data.chain:[]));
    const raw=python.runPython('__cf_complete(__cf_receiver, __cf_chain)').toString();
    const result=JSON.parse(raw);
    self.postMessage({type:'completion',id:data.id,methods:Array.isArray(result.methods)?result.methods:[],docs:result.docs||{},receiverType:result.receiver_type||null});
   }catch(error){
    self.postMessage({type:'completion',id:data.id,methods:[],docs:{}});
   }
   return;
  }
  output=[];errors=[];outputBytes=0;errorBytes=0;outputLimited=false;errorLimited=false;
  try {
   const value=await python.runPythonAsync(debugSource('python',data.code));
   // Keep the interactive `_` convention without dropping the last value.
   let remembered=false;
   // An assignment or print returns no value. Keep the previous `_` instead of
   // overwriting it with None, matching the interactive Python habit.
   try { if (value != null) { python.globals.set('_', value); remembered=true; } } catch {}
   let visualJson='', visualType='';
   if(value!=null){
    try{
     python.globals.set('__cf_visual', value);
     visualJson=python.runPython("import json\ntry:\n    __cf_json = json.dumps(__cf_visual, default=str)\nexcept Exception:\n    __cf_json = ''\n__cf_json").toString();
     visualType=python.runPython('type(__cf_visual).__name__').toString();
     python.runPython("del __cf_visual\ntry:\n    del __cf_json\nexcept Exception:\n    pass");
    }catch{}
   }
   self.postMessage({type:'result',id:data.id,result:{ok:true,output:output.join('\n'),outputLimited,stderr:errors.join('\n'),errorLimited,value:value==null?'':String(value).slice(0,200000),visualJson,visualType,methods:[]}});
   if(!remembered&&value?.destroy)value.destroy();
  }
  catch(error){self.postMessage({type:'result',id:data.id,result:{ok:false,output:output.join('\n'),outputLimited,stderr:errors.join('\n'),errorLimited,error:String(error.message||error),errorInfo:errorDetails(error)}})}
 };
 self.postMessage({type:'ready'});
} catch(error){self.postMessage({type:'failure',error:String(error)})}
