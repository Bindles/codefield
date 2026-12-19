import {debugSource} from '../src/debug-print.js';
import {parse} from '../src/vendor/acorn.js';
import {traceJavaScript} from '../src/javascript-trace.js';

// Practice uses the same source-aware probes as the LeetCode extension.
// Incomplete code is sent unchanged so the runner can report the syntax error.
export function instrumentPracticeJavaScript(source, structured = false) {
  source = debugSource('javascript', source);
  try {
    const traced = traceJavaScript(String(source), parse, {frames: structured});
    const rootName = (String(source).match(/\bfunction\s+([A-Za-z_$][\w$]*)/) || [])[1] || 'solution';
    const helper = `
const ${traced.probe} = (() => {
  let count=0;
  let nextFrame=1;
  let rootUsed=false;
  const frames=[{id:'f1',name:${JSON.stringify(rootName)},depth:0,parentId:null,returned:false,threw:false,root:true}];
  function show(value,depth=0) {
    if(typeof value==='string')return JSON.stringify(value.slice(0,120));
    if(value===null || typeof value!=='object')return String(value).slice(0,120);
    if(depth>1)return '…';
    if(value instanceof Map || value instanceof Set) {
      const entries=[];
      for(const entry of value){entries.push(entry);if(entries.length===8)break;}
      return (value instanceof Map?'Map':'Set')+' ('+value.size+') '+show(entries,depth+1);
    }
    const array=Array.isArray(value),parts=[];
    for(const key in value){
      if(!Object.hasOwn(value,key))continue;
      if(parts.length===8){parts.push('…');break;}
      const field=Object.getOwnPropertyDescriptor(value,key);
      parts.push((array?'':key+': ')+(Object.hasOwn(field,'value')?show(field.value,depth+1):'[accessor]'));
    }
    return (array?'[':'{')+parts.join(', ')+(array?']':'}');
  }
  function values(reads) {
    const entries=[];
    for(const [name,read] of reads){try{const v=read();if(typeof v!=='function')entries.push([name,show(v)]);}catch{}}
    return entries;
  }
  function stack() {
    return frames.map(frame=>({id:frame.id,name:frame.name,depth:frame.depth,parentId:frame.parentId}));
  }
  function emit(line,event,reads,value,withResult) {
    if(count++>=120)return;
    rootUsed=true;
    const entries=values(reads);
    const result=withResult?' → '+show(value):'';
    if(!${structured}) {
      console.log('[step '+line+'] '+event+': '+entries.map(pair=>pair[0]+' = '+pair[1]).join(', ')+result);
      return;
    }
    const record={__event:event==='after'?'line':event,__stack:stack()};
    for(const [name,shown] of entries) record[name]=shown;
    if(withResult) {
      record.__result=show(value);
      record[event==='condition'?'Condition':event==='iteration'?'Iteration':'Return']=show(value);
    }
    console.log('[step '+line+'] '+JSON.stringify(record));
  }
  function observe(line,event,reads,value) {
    const withResult=arguments.length===4;
    if(withResult && event==='return') {
      const top=frames[frames.length-1];
      if(top) top.returned=true;
    }
    emit(line,event,reads,value,withResult);
  }
  observe.result=(line,reads,value)=>{observe(line,'return',reads,value);return value;};
  observe.test=(line,reads,value)=>{observe(line,'condition',reads,Boolean(value));return value;};
  observe.wrap=(line,names,outer,callback)=>function(...args){
    const reads=[...(Array.isArray(outer)?outer:[]),...names.map((name,index)=>[name,()=>args[index]])];
    const value=callback.apply(this,args);
    observe(line,'iteration',reads,value);
    return value;
  };
  observe.call=(line,name,reads)=>{
    let frame;
    if(!rootUsed && frames.length===1 && frames[0].root) {
      frame={id:'f1',name:String(name||${JSON.stringify(rootName)}),depth:0,parentId:null,returned:false,threw:false};
      frames[0]=frame;
    } else {
      const parent=frames[frames.length-1];
      frame={id:'f'+(++nextFrame),name:String(name||'function'),depth:frames.length,parentId:parent?parent.id:null,returned:false,threw:false};
      frames.push(frame);
    }
    emit(line,'call',Array.isArray(reads)?reads:[],undefined,false);
  };
  observe.fail=()=>{
    const top=frames[frames.length-1];
    if(top) top.threw=true;
  };
  observe.throwError=(line,error)=>{
    const top=frames[frames.length-1];
    if(top) top.threw=true;
    if(${structured} && count<120) {
      count++;
      rootUsed=true;
      const type=error && typeof error==='object' && error.name ? String(error.name) : 'Error';
      const message=error && typeof error==='object' && 'message' in error ? String(error.message) : String(error);
      console.log('[step '+line+'] '+JSON.stringify({__event:'exception',__stack:stack(),__error:{type,message}}));
    }
    return error;
  };
  observe.leave=(line=0)=>{
    if(frames.length<=1)return;
    const top=frames[frames.length-1];
    if(!top.returned && !top.threw) emit(Number.isInteger(line)&&line>0?line:null,'return',[],undefined,false);
    frames.pop();
  };
  return observe;
})();
`;
    return {code: helper + traced.code};
  } catch { return {code: String(source)}; }
}

export function instrumentJavaScript(code) {
  if (/[`]|\/\*/.test(String(code))) return {code:String(code), count:0};
  let count = 0;
  const lines = String(code).split('\n').map((line, index) => {
    // Restrict probes to simple, complete assignment expressions. Other code runs unchanged.
    const match = /^(\s*)(?:(const|let|var)\s+)?([A-Za-z_$][\w$]*)\s*=\s*([^;{}\x60]+);\s*$/.exec(line);
    if (!match || /\/\/|\/\*|\b(?:await|yield)\b|=>/.test(match[4])) return line;
    const [,indent,declaration,name,expression] = match;
    count++;
    return indent + (declaration ? declaration + ' ' : '') + name + ' = __codefieldTraceValue(' +
      (index + 1) + ', ' + JSON.stringify(name) + ', (' + expression + '));';
  });
  if (!count) return {code:String(code), count:0};
  const helper = `
let __codefieldTraceCount = 0;
function __codefieldTraceValue(line, name, value) {
  if (__codefieldTraceCount++ < 120) {
    let shown;
    try { shown = JSON.stringify(value); } catch { shown = '[unserializable]'; }
    console.log('[step ' + line + '] ' + name + ' = ' + (shown === undefined ? String(value) : shown));
  }
  return value;
}
`;
  return {code:helper + lines.join('\n'),count};
}

// Trace only frames belonging to the submitted solution. Bound output to keep
// tight loops from overwhelming the interface.
export function instrumentInterpreted(language, code, structured = false) {
  const source = JSON.stringify(String(code));
  if (language === 'python') return `import json as __cf_trace_json\nimport sys as __cf_sys\nimport itertools as __cf_itertools\n__cf_count = 0\ndef __cf_safe(value, depth=0):\n    if type(value) in (int,float,str,bool,type(None)): return repr(value)[:100]\n    if depth < 2 and type(value) in (list,tuple): return '[' + ', '.join(__cf_safe(v,depth+1) for v in value[:12]) + (', …' if len(value)>12 else '') + ']'\n    if depth < 2 and type(value) in (set,frozenset):
        items = sorted(__cf_safe(v,depth+1) for v in __cf_itertools.islice(value,200))
        return 'set(' + ', '.join(items[:12]) + (', …' if len(value)>12 else '') + ')'\n    if depth < 2 and type(value) is dict: return '{' + ', '.join(__cf_safe(k,depth+1)+': '+__cf_safe(v,depth+1) for k,v in __cf_itertools.islice(value.items(),12)) + (', …' if len(value)>12 else '') + '}'\n    return '<'+type(value).__name__+'>'\ndef __cf_trace(frame, event, arg):\n    global __cf_count\n    if event in ('line', 'return') and frame.f_code.co_filename == '<codefield-solution>' and __cf_count < 120:\n        __cf_count += 1\n        values = {k: __cf_safe(v) for k,v in list(frame.f_locals.items())[:50] if not k.startswith('__')}\n        print('[line %s] %s%s' % (frame.f_lineno, ${structured ? '__cf_trace_json.dumps(dict(values, Return=__cf_safe(arg)) if event == "return" else values)' : 'values'}, (' → ' + __cf_safe(arg)) if event == 'return'${structured ? ' and False' : ''} else ''))\n    return __cf_trace\n__cf_sys.settrace(__cf_trace)\nexec(compile(${source}, '<codefield-solution>', 'exec'), globals())\n`;
  if (language === 'ruby') return `def __cf_safe(value, depth=0)\n  return value.inspect[0,100] if value.nil? || value.equal?(true) || value.equal?(false) || value.instance_of?(Integer) || value.instance_of?(Float) || value.instance_of?(String)\n  if depth < 2 && value.instance_of?(Array)\n    return '[' + value.first(12).map { |v| __cf_safe(v,depth+1) }.join(', ') + (value.length > 12 ? ', …' : '') + ']'\n  end\n  if depth < 2 && defined?(Set) && value.instance_of?(Set)\n    return 'Set[' + value.each.take(12).map { |v| __cf_safe(v,depth+1) }.join(', ') + (value.length > 12 ? ', …' : '') + ']'\n  end\n  if depth < 2 && value.instance_of?(Hash)\n    return '{' + value.first(12).map { |k,v| __cf_safe(k,depth+1) + ' => ' + __cf_safe(v,depth+1) }.join(', ') + (value.length > 12 ? ', …' : '') + '}'\n  end\n  '<' + value.class.to_s + '>'\nend\n__cf_count = 0\n__cf_trace = TracePoint.new(:line, :return${structured ? ', :b_return' : ''}) do |event|\n  if event.path == '<codefield-solution>' && __cf_count < 120\n    __cf_count += 1\n    values = event.binding.local_variables.first(50).each_with_object({}) do |name, out|\n      out[name] = __cf_safe(event.binding.local_variable_get(name)) unless name.to_s.start_with?('__')\n    end\n    puts "[line #{event.lineno}] #{${structured ? 'JSON.generate(values)' : 'values'}}"\n  end\nend\n__cf_trace.enable\neval([${[...new TextEncoder().encode(String(code))].join(',')}].pack('C*').force_encoding('UTF-8'), TOPLEVEL_BINDING, '<codefield-solution>')\n`;
  return null;
}

// Python Playground tracer. sys.settrace line hooks run before the line, so
// each observation is held until the next event in the same frame. That event
// gives the post-line locals (and the next line, which reveals a simple
// condition's truth), keeping value changes on the line that caused them.
export function instrumentPythonStructured(code) {
  const text = String(code);
  const source = JSON.stringify(text);
  const sourceLines = JSON.stringify(text.replace(/\r\n?/g, '\n').split('\n'));
  return `import json as __cf_trace_json
import sys as __cf_sys
import itertools as __cf_itertools
__cf_source = ${sourceLines}
__cf_count = 0
__cf_pending = {}
__cf_raising = set()
__cf_frame_ids = {}
__cf_next_frame = 0
__cf_missing = object()
def __cf_safe(value, depth=0):
    if type(value) in (int,float,str,bool,type(None)): return repr(value)[:100]
    if depth < 2 and type(value) in (list,tuple): return '[' + ', '.join(__cf_safe(v,depth+1) for v in value[:12]) + (', …' if len(value)>12 else '') + ']'
    if depth < 2 and type(value) in (set,frozenset):
        items = sorted(__cf_safe(v,depth+1) for v in __cf_itertools.islice(value,200))
        return 'set(' + ', '.join(items[:12]) + (', …' if len(value)>12 else '') + ')'
    if depth < 2 and type(value) is dict: return '{' + ', '.join(__cf_safe(k,depth+1)+': '+__cf_safe(v,depth+1) for k,v in __cf_itertools.islice(value.items(),12)) + (', …' if len(value)>12 else '') + '}'
    return '<'+type(value).__name__+'>'
def __cf_stack_for(frame):
    global __cf_next_frame
    chain = []
    current = frame
    while current is not None and current.f_code.co_filename == '<codefield-solution>':
        chain.append(current)
        current = current.f_back
    chain.reverse()
    chain = [item for item in chain if item.f_code.co_name != '<module>']
    stack = []
    for depth, item in enumerate(chain):
        key = id(item)
        frame_id = __cf_frame_ids.get(key)
        if frame_id is None:
            __cf_next_frame += 1
            frame_id = 'f' + str(__cf_next_frame)
            __cf_frame_ids[key] = frame_id
        parent = stack[-1]['id'] if stack else None
        stack.append({'id': frame_id, 'name': item.f_code.co_name, 'depth': depth, 'parentId': parent})
    return stack
def __cf_emit(line, event, frame, result=__cf_missing):
    global __cf_count
    if __cf_count >= 120: return
    __cf_count += 1
    variables = []
    for k, v in list(frame.f_locals.items())[:50]:
        if not str(k).startswith('__'):
            variables.append({'name': str(k), 'value': __cf_safe(v)})
    record = {'line': int(line), 'event': event, 'variables': variables, 'stack': __cf_stack_for(frame)}
    if result is not __cf_missing: record['result'] = result
    print('__CODEFIELD_STEP__' + __cf_trace_json.dumps(record))
def __cf_condition_line(text):
    quote = None
    kept = []
    for char in text:
        if quote:
            kept.append(char)
            if char == quote: quote = None
        elif char in ('"', "'"):
            quote = char
            kept.append(char)
        elif char == '#':
            break
        else:
            kept.append(char)
    return ''.join(kept).rstrip()
def __cf_branch_between(prev_line, next_line, indent):
    if next_line <= prev_line: return False
    for line in __cf_source[prev_line:next_line - 1]:
        if not line.strip(): continue
        if len(line) - len(line.lstrip()) != indent: continue
        stripped = line.strip()
        if stripped == 'else' or stripped.startswith(('else:', 'else ', 'elif ', 'elif:', 'elsif', 'except', 'finally')): return True
    return False
def __cf_flush(frame, prev_line, next_line):
    if next_line is None:
        __cf_emit(prev_line, 'line', frame)
        return
    text = __cf_source[prev_line - 1] if 0 < prev_line <= len(__cf_source) else ''
    code = __cf_condition_line(text)
    stripped = code.strip()
    if stripped.startswith(('if ', 'if(', 'elif ', 'while ')) and stripped.endswith(':'):
        indent = len(text) - len(text.lstrip())
        next_text = __cf_source[next_line - 1] if 0 < next_line <= len(__cf_source) else ''
        next_stripped = next_text.strip()
        next_indent = len(next_text) - len(next_text.lstrip())
        exits = next_stripped.startswith(('elif ', 'else:', 'else ', 'except', 'finally')) or __cf_branch_between(prev_line, next_line, indent)
        __cf_emit(prev_line, 'condition', frame, (not exits) and next_indent > indent)
        return
    __cf_emit(prev_line, 'line', frame)
def __cf_trace(frame, event, arg):
    if frame.f_code.co_filename != '<codefield-solution>': return None
    module_frame = frame.f_code.co_name == '<module>'
    key = id(frame)
    if event == 'call':
        if module_frame: return __cf_trace
        __cf_pending[key] = None
        __cf_raising.discard(key)
        __cf_emit(frame.f_lineno, 'call', frame)
        return __cf_trace
    if module_frame: return __cf_trace
    if event == 'line':
        if key in __cf_pending:
            prev = __cf_pending[key]
            if prev is not None: __cf_flush(frame, prev, frame.f_lineno)
        __cf_pending[key] = frame.f_lineno
        return __cf_trace
    if event == 'exception':
        __cf_raising.add(key)
        return __cf_trace
    if event == 'return':
        prev = __cf_pending.pop(key, None)
        if prev is not None: __cf_flush(frame, prev, None)
        raising = key in __cf_raising
        __cf_raising.discard(key)
        if not (raising and arg is None):
            __cf_emit(frame.f_lineno, 'return', frame, __cf_safe(arg))
        __cf_frame_ids.pop(key, None)
        return __cf_trace
    return __cf_trace
__cf_globals = {'__name__': '__main__'}
__cf_sys.settrace(__cf_trace)
try:
    exec(compile(${source}, '<codefield-solution>', 'exec'), __cf_globals)
finally:
    __cf_sys.settrace(None)
`;
}

export function instrumentRubyStructured(code) {
  const bytes = [...new TextEncoder().encode(String(code))].join(',');
  return 'require "json"\n' + 'require "set"\n' + `def __cf_safe(value, depth=0)
  return value.inspect[0,100] if value.nil? || value.equal?(true) || value.equal?(false) || value.instance_of?(Integer) || value.instance_of?(Float) || value.instance_of?(String)
  if depth < 2 && value.instance_of?(Array)
    return '[' + value.first(12).map { |v| __cf_safe(v,depth+1) }.join(', ') + (value.length > 12 ? ', …' : '') + ']'
  end
  if depth < 2 && defined?(Set) && value.instance_of?(Set)
    return 'Set[' + value.each.take(12).map { |v| __cf_safe(v,depth+1) }.join(', ') + (value.length > 12 ? ', …' : '') + ']'
  end
  if depth < 2 && value.instance_of?(Hash)
    return '{' + value.first(12).map { |k,v| __cf_safe(k,depth+1) + ' => ' + __cf_safe(v,depth+1) }.join(', ') + (value.length > 12 ? ', …' : '') + '}'
  end
  '<' + value.class.to_s + '>'
end
__cf_count = 0
__cf_next_frame = 0
__cf_frames = []
__cf_stack_snapshot = lambda do
  __cf_frames.each_with_index.map do |frame, index|
    {id: frame[:id], name: frame[:name], depth: index, parentId: index > 0 ? __cf_frames[index - 1][:id] : nil}
  end
end
__cf_emit = lambda do |line, event_name, kind, binding_obj, result = nil, has_result = false, stack_obj = nil|
  next if __cf_count >= 120
  __cf_count += 1
  values = binding_obj ? binding_obj.local_variables.first(50).each_with_object({}) do |name, out|
    out[name] = __cf_safe(binding_obj.local_variable_get(name)) unless name.to_s.start_with?('__')
  end : {}
  record = {line: line, event: event_name, kind: kind, stack: stack_obj || __cf_stack_snapshot.call, variables: values.map { |name, value| {name: name.to_s, value: value} }}
  record[:result] = result if has_result
  puts "__CODEFIELD_STEP__" + JSON.generate(record)
end
__cf_flush_frame = lambda do |frame, binding_obj = nil, stack_obj = nil|
  if frame && frame[:line]
    line = frame[:line]
    frame[:line] = nil
    __cf_emit.call(line, 'line', nil, binding_obj || frame[:binding], nil, false, stack_obj || __cf_stack_snapshot.call)
  end
end
__cf_trace = TracePoint.new(:line, :call, :return, :b_call, :b_return, :raise) do |event|
  next unless event.path == '<codefield-solution>'
  case event.event
  when :call
    __cf_next_frame += 1
    frame = {id: 'f' + __cf_next_frame.to_s, name: (event.method_id || :call).to_s, line: nil, binding: event.binding, block: false, parent_pending: false, raised: false}
    __cf_frames.push(frame)
    __cf_emit.call(event.lineno, 'call', 'Method call', event.binding, nil, false)
  when :b_call
    __cf_next_frame += 1
    frame = {id: 'f' + __cf_next_frame.to_s, name: 'block', line: nil, binding: event.binding, block: true, parent_pending: true, raised: false}
    __cf_frames.push(frame)
    __cf_emit.call(event.lineno, 'call', 'Block call', event.binding, nil, false)
  when :raise
    __cf_frames.last[:raised] = true unless __cf_frames.empty?
  when :line
    next if __cf_frames.empty?
    frame = __cf_frames.last
    frame[:raised] = false
    if frame[:block] && frame[:parent_pending]
      __cf_flush_frame.call(__cf_frames[-2], event.binding, __cf_stack_snapshot.call) if __cf_frames.length > 1
      frame[:parent_pending] = false
    elsif frame[:line]
      __cf_flush_frame.call(frame, event.binding)
    end
    frame[:line] = event.lineno
    frame[:binding] = event.binding
  when :b_return
    stack_before = __cf_stack_snapshot.call
    frame = __cf_frames.pop
    __cf_flush_frame.call(frame, event.binding, stack_before) if frame
    result = __cf_safe(event.return_value)
    __cf_emit.call(event.lineno, 'iteration', 'Block result', event.binding, result, true, stack_before)
  when :return
    stack_before = __cf_stack_snapshot.call
    frame = __cf_frames.pop
    __cf_flush_frame.call(frame, event.binding, stack_before) if frame
    unless frame && frame[:raised]
      result = __cf_safe(event.return_value)
      __cf_emit.call(event.lineno, 'return', 'Method result', event.binding, result, true, stack_before)
    end
  end
end
__cf_trace.enable
begin
  eval([${bytes}].pack('C*').force_encoding('UTF-8'), TOPLEVEL_BINDING, '<codefield-solution>')
ensure
  __cf_frames.reverse_each { |frame| __cf_flush_frame.call(frame) }
  __cf_trace.disable
end
`;
}
